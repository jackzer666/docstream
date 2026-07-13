import { pathToFileURL } from "node:url"

import { Command } from "commander"

import {
  handleCommandInput,
  renderCommandError,
  renderCommandNotice,
} from "./command-handler.js"
import { DEFAULT_CONFIG, loadConfig } from "../storage/config.js"
import { CLI_COMMAND_NAME } from "../core/messages.js"
import { configureI18n, t } from "../i18n/index.js"
import {
  completeDocumentReading,
  createRuntimeContext,
  outputNextChunk,
  readTargetFile,
  renderStartupHeader,
  saveCurrentProgress,
} from "./runtime.js"
import { runInputLoop } from "../ui/terminal.js"
import { claudeTheme } from "../ui/theme/claude.js"
import type { CliRuntimeContext, DocstreamConfig } from "../core/types.js"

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

// 使用主题样式渲染启动阶段的安全错误信息。
const renderFatalError = (error: unknown, config: DocstreamConfig = DEFAULT_CONFIG) => {
  console.error(claudeTheme.renderError(error, config))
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
    renderFatalError(error)
    process.exit(FAILURE_EXIT_CODE)
  })
}

export {
  assertSingleFileInput,
  completeDocumentReading,
  createCliProgram,
  createRuntimeContext,
  handleCommandInput,
  handleSigint,
  isDirectExecution,
  main,
  outputNextChunk,
  readTargetFile,
  renderCommandError,
  renderCommandNotice,
  renderFatalError,
  renderStartupHeader,
  saveCurrentProgress,
  startInputLoop,
}
export default main
