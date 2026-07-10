import { pathToFileURL } from "node:url"

import { Command } from "commander"

import { getNextChunk } from "./chunker.js"
import { loadConfig } from "./config.js"
import {
  CLI_COMMAND_DESCRIPTION,
  CLI_COMMAND_NAME,
  CLI_FILE_ARGUMENT_DESCRIPTION,
  CLI_SINGLE_FILE_ONLY_ERROR,
} from "./messages.js"
import { generateFileId, loadProgress } from "./progress.js"
import { readDocumentFile } from "./reader.js"
import { streamText } from "./streamer.js"
import { runInputLoop } from "./terminal.js"
import { claudeTheme } from "./theme/claude.js"
import type { CliRuntimeContext } from "./types.js"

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

// 将斜杠输入预留给后续的命令处理器。
const handleCommandInput = (_input: string) => undefined

// 进入交互式输入循环，并在普通输入后输出下一段内容。
const startInputLoop = async (runtimeContext: CliRuntimeContext, content: string) => {
  await runInputLoop(
    runtimeContext.config,
    () => outputNextChunk(runtimeContext, content),
    handleCommandInput,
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

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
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
  main,
  outputNextChunk,
  renderStartupHeader,
  startInputLoop,
}
export default main
