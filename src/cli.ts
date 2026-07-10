import { pathToFileURL } from "node:url"

import chalk from "chalk"
import { Command } from "commander"

import { getNextChunk } from "./chunker.js"
import {
  CLEAR_COMMAND_NAME,
  EXIT_COMMAND_NAME,
  getCommandName,
  handleSpeedCommand,
  NEXT_COMMAND_NAME,
  QUIT_COMMAND_NAME,
  SPEED_COMMAND_NAME,
} from "./commands.js"
import { loadConfig, saveConfig } from "./config.js"
import {
  CLI_COMMAND_DESCRIPTION,
  CLI_COMMAND_NAME,
  CLI_FILE_ARGUMENT_DESCRIPTION,
  CLI_SINGLE_FILE_ONLY_ERROR,
} from "./messages.js"
import { generateFileId, loadProgress, saveProgress } from "./progress.js"
import { readDocumentFile } from "./reader.js"
import { streamText } from "./streamer.js"
import { clearScreen, runInputLoop } from "./terminal.js"
import { claudeTheme } from "./theme/claude.js"
import type { CliRuntimeContext } from "./types.js"

// 命令处理中的低调通知前缀。
const COMMAND_NOTICE_PREFIX = "Notice"

// 创建基础 CLI 命令并声明必需文件参数。
const createCliProgram = () => {
  return new Command()
    .name(CLI_COMMAND_NAME)
    .description(CLI_COMMAND_DESCRIPTION)
    .allowExcessArguments(true)
    .argument("<file>", CLI_FILE_ARGUMENT_DESCRIPTION)
}

// 校验当前版本只接收一个文件路径参数。
const assertSingleFileInput = (program: Command) => {
  const [, ...extraFilePaths] = program.args

  if (extraFilePaths.length > 0) {
    program.error(CLI_SINGLE_FILE_ONLY_ERROR)
  }
}

// 创建包含完整合并配置的 CLI 运行时上下文。
const createRuntimeContext = async (filePath: string): Promise<CliRuntimeContext> => {
  const config = await loadConfig()
  const progress = await loadProgress()
  const fileId = generateFileId(filePath)
  const offset = progress.files[fileId]?.offset ?? 0

  return {
    config,
    filePath,
    fileId,
    offset,
    progress,
  }
}

// 使用运行时上下文读取目标文件。
const readTargetFile = async (runtimeContext: CliRuntimeContext) => {
  return readDocumentFile(runtimeContext.filePath)
}

// 渲染启动后的主题标题。
const renderStartupHeader = (runtimeContext: CliRuntimeContext, content: string) => {
  const { config, offset } = runtimeContext
  const header = claudeTheme.renderHeader(config, {
    offset,
    totalLength: content.length,
  })

  console.log(header)
}

// 输出当前位置对应的下一段文档内容。
const outputNextChunk = async (runtimeContext: CliRuntimeContext, content: string) => {
  const { config, offset } = runtimeContext
  const { chunk, nextOffset } = getNextChunk(content, offset, config)
  const runtimeState = {
    offset: nextOffset,
    totalLength: content.length,
  }

  console.log(claudeTheme.renderThinking(config))
  await streamText(claudeTheme.decorateChunk(chunk, config, runtimeState), config)

  runtimeContext.offset = nextOffset
}

// 输出低调的命令处理通知。
const renderCommandNotice = (message: string) => {
  console.log(chalk.dim(`${COMMAND_NOTICE_PREFIX}: ${message}`))
}

// 保存当前文件的阅读进度。
const saveCurrentProgress = async (runtimeContext: CliRuntimeContext) => {
  await saveProgress(runtimeContext.fileId, {
    path: runtimeContext.filePath,
    offset: runtimeContext.offset,
  })
}

// 处理斜杠命令，并在需要退出时返回 true。
const handleCommandInput = async (
  input: string,
  runtimeContext: CliRuntimeContext,
  content: string,
) => {
  const commandName = getCommandName(input)

  if (commandName === NEXT_COMMAND_NAME) {
    await outputNextChunk(runtimeContext, content)
    return false
  }

  if (commandName === SPEED_COMMAND_NAME) {
    try {
      const { speedMaxMs, speedMinMs } = handleSpeedCommand(input, runtimeContext.config)

      await saveConfig(runtimeContext.config)
      renderCommandNotice(`stream delay set to ${speedMinMs}-${speedMaxMs}ms`)
    } catch (error) {
      renderCommandNotice(error instanceof Error ? error.message : String(error))
    }

    return false
  }

  if (commandName === CLEAR_COMMAND_NAME) {
    clearScreen()
    renderStartupHeader(runtimeContext, content)
    return false
  }

  if (commandName === QUIT_COMMAND_NAME || commandName === EXIT_COMMAND_NAME) {
    await saveCurrentProgress(runtimeContext)
    renderCommandNotice("progress saved")
    return true
  }

  renderCommandNotice(`command not recognized: ${commandName || input}`)
  return false
}

// 进入交互式输入循环，并在普通输入后输出下一段内容。
const startInputLoop = async (runtimeContext: CliRuntimeContext, content: string) => {
  await runInputLoop(
    runtimeContext.config,
    () => outputNextChunk(runtimeContext, content),
    (input) => handleCommandInput(input, runtimeContext, content),
  )
}

// 启动 CLI 并读取用户传入的目标文件。
const main = async (argv = process.argv) => {
  const program = createCliProgram()

  program.parse(argv)
  assertSingleFileInput(program)

  const [filePath] = program.args

  const runtimeContext = await createRuntimeContext(filePath)

  const content = await readTargetFile(runtimeContext)

  renderStartupHeader(runtimeContext, content)
  await startInputLoop(runtimeContext, content)
}

// 判断当前模块是否作为 CLI 入口直接执行。
const isDirectExecution = () => {
  const entryPath = process.argv[1]

  return entryPath !== undefined && import.meta.url === pathToFileURL(entryPath).href
}

if (isDirectExecution()) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error))
    process.exit(1)
  })
}

export {
  assertSingleFileInput,
  createCliProgram,
  createRuntimeContext,
  handleCommandInput,
  isDirectExecution,
  main,
  outputNextChunk,
  renderStartupHeader,
  renderCommandNotice,
  saveCurrentProgress,
  startInputLoop,
}
export default main
