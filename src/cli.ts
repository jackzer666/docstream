import { pathToFileURL } from "node:url"

import chalk from "chalk"
import { Command } from "commander"

import { getNextChunk } from "./chunker.js"
import {
  CLEAR_COMMAND_NAME,
  EXIT_COMMAND_NAME,
  getCommandName,
  handleLocaleCommand,
  handleSpeedCommand,
  LOCALE_COMMAND_NAME,
  NEXT_COMMAND_NAME,
  QUIT_COMMAND_NAME,
  SPEED_COMMAND_NAME,
} from "./commands.js"
import { DEFAULT_CONFIG, loadConfig, saveConfig } from "./config.js"
import { CLI_COMMAND_NAME } from "./messages.js"
import { configureI18n, getErrorMessage, t } from "./i18n/index.js"
import type { TranslationValues } from "./i18n/types.js"
import { generateFileId, loadProgress, saveProgress } from "./progress.js"
import { readDocumentFile } from "./reader.js"
import { streamText } from "./streamer.js"
import { clearScreen, runInputLoop } from "./terminal.js"
import { claudeTheme } from "./theme/claude.js"
import type { CliRuntimeContext, DocstreamConfig } from "./types.js"

type ExitProcess = (code: number) => void

// CLI 正常退出时使用的进程状态码。
const SUCCESS_EXIT_CODE = 0

// CLI 异常退出时使用的进程状态码。
const FAILURE_EXIT_CODE = 1

// 创建基础 CLI 命令并声明必需文件参数。
const createCliProgram = () => {
  return new Command()
    .name(CLI_COMMAND_NAME)
    .description(t("cli.commandDescription"))
    .allowExcessArguments(true)
    .argument("<file>", t("cli.fileArgumentDescription"))
}

// 校验当前版本只接收一个文件路径参数。
const assertSingleFileInput = (program: Command) => {
  const [, ...extraFilePaths] = program.args

  if (extraFilePaths.length > 0) {
    program.error(t("cli.singleFileOnly"))
  }
}

// 创建包含完整合并配置的 CLI 运行时上下文。
const createRuntimeContext = async (
  filePath: string,
  config?: DocstreamConfig,
): Promise<CliRuntimeContext> => {
  const runtimeConfig = config ?? (await loadConfig())
  configureI18n(runtimeConfig.locale)
  const progress = await loadProgress()
  const fileId = generateFileId(filePath)
  const offset = progress.files[fileId]?.offset ?? 0

  return {
    config: runtimeConfig,
    filePath,
    fileId,
    offset,
    hasDisplayedCompletion: false,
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

// 输出并保存文件读取完成状态。
const completeDocumentReading = async (
  runtimeContext: CliRuntimeContext,
  content: string,
) => {
  if (runtimeContext.hasDisplayedCompletion) {
    return
  }

  runtimeContext.offset = content.length
  await saveCurrentProgress(runtimeContext)
  console.log(claudeTheme.renderCompletion(runtimeContext.config))
  runtimeContext.hasDisplayedCompletion = true
}

// 输出当前位置对应的下一段文档内容。
const outputNextChunk = async (runtimeContext: CliRuntimeContext, content: string) => {
  if (runtimeContext.offset >= content.length) {
    await completeDocumentReading(runtimeContext, content)
    return
  }

  const { config, offset } = runtimeContext
  const { chunk, nextOffset } = getNextChunk(content, offset, config)
  const runtimeState = {
    offset: nextOffset,
    totalLength: content.length,
  }

  console.log(claudeTheme.renderThinking(config))
  await streamText(claudeTheme.decorateChunk(chunk, config, runtimeState), config)

  runtimeContext.offset = nextOffset

  if (nextOffset === content.length) {
    await completeDocumentReading(runtimeContext, content)
  }
}

// 输出低调的本地化命令处理通知。
const renderCommandNotice = (
  key: string,
  values: TranslationValues = {},
) => {
  const message = t(key, values)

  console.log(chalk.dim(t("cli.notice", { message })))
}

// 输出低调的本地化命令错误通知。
const renderCommandError = (error: unknown) => {
  const message = getErrorMessage(error)

  console.log(chalk.dim(t("cli.notice", { message })))
}

// 使用主题样式渲染启动阶段的安全错误信息。
const renderFatalError = (error: unknown, config: DocstreamConfig = DEFAULT_CONFIG) => {
  console.error(claudeTheme.renderError(error, config))
}

// 保存当前文件的阅读进度。
const saveCurrentProgress = async (runtimeContext: CliRuntimeContext) => {
  await saveProgress(runtimeContext.fileId, {
    path: runtimeContext.filePath,
    offset: runtimeContext.offset,
  })
}

// 保存最近完成段落的进度并响应 Ctrl+C 中断。
const handleSigint = async (
  runtimeContext: CliRuntimeContext,
  exitProcess: ExitProcess = process.exit,
) => {
  try {
    await saveCurrentProgress(runtimeContext)
    renderCommandNotice("command.progressSaved")
  } catch (error) {
    renderCommandError(error)
  }

  exitProcess(SUCCESS_EXIT_CODE)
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
      const {
        speedMaxMs: previousSpeedMaxMs,
        speedMinMs: previousSpeedMinMs,
      } = runtimeContext.config
      const { speedMaxMs, speedMinMs } = handleSpeedCommand(input, runtimeContext.config)

      try {
        await saveConfig(runtimeContext.config)
      } catch (error) {
        runtimeContext.config.speedMaxMs = previousSpeedMaxMs
        runtimeContext.config.speedMinMs = previousSpeedMinMs
        throw error
      }

      renderCommandNotice("command.speedUpdated", {
        maximum: runtimeContext.config.speedMaxMs,
        minimum: runtimeContext.config.speedMinMs,
      })
    } catch (error) {
      renderCommandError(error)
    }

    return false
  }

  if (commandName === LOCALE_COMMAND_NAME) {
    try {
      const locale = handleLocaleCommand(input)
      const previousLocale = runtimeContext.config.locale

      runtimeContext.config.locale = locale

      try {
        await saveConfig(runtimeContext.config)
      } catch (error) {
        runtimeContext.config.locale = previousLocale
        throw error
      }

      configureI18n(locale)
      renderCommandNotice("command.localeUpdated", { locale })
    } catch (error) {
      renderCommandError(error)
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
    renderCommandNotice("command.progressSaved")
    return true
  }

  renderCommandNotice("command.notRecognized", {
    command: commandName || input,
  })
  return false
}

// 进入交互式输入循环，并在普通输入后输出下一段内容。
const startInputLoop = async (runtimeContext: CliRuntimeContext, content: string) => {
  const handleInterrupt = () => {
    void handleSigint(runtimeContext)
  }

  process.once("SIGINT", handleInterrupt)

  try {
    await runInputLoop(
      runtimeContext.config,
      () => outputNextChunk(runtimeContext, content),
      (input) => handleCommandInput(input, runtimeContext, content),
    )
  } finally {
    process.off("SIGINT", handleInterrupt)
  }
}

// 启动 CLI 并读取用户传入的目标文件。
const main = async (argv = process.argv) => {
  const config = await loadConfig()
  configureI18n(config.locale)
  const program = createCliProgram()

  program.parse(argv)
  assertSingleFileInput(program)

  const [filePath] = program.args

  const runtimeContext = await createRuntimeContext(filePath, config)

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
    renderFatalError(error, DEFAULT_CONFIG)
    process.exit(FAILURE_EXIT_CODE)
  })
}

export {
  assertSingleFileInput,
  createCliProgram,
  createRuntimeContext,
  completeDocumentReading,
  handleCommandInput,
  handleSigint,
  isDirectExecution,
  main,
  outputNextChunk,
  renderStartupHeader,
  renderCommandNotice,
  renderCommandError,
  renderFatalError,
  saveCurrentProgress,
  startInputLoop,
}
export default main
