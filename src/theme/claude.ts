import chalk from "chalk"

import type { DocstreamConfig, Theme, ThemeRuntimeState } from "../types.js"

// 主题顶部显示的 CLI 名称。
const THEME_TITLE = "Assistant CLI"

// 主题标题边框。
const HEADER_TOP_BORDER = "╭─"

// 主题标题的内容行前缀。
const HEADER_LINE_PREFIX = "│"

// 主题标题底部边框。
const HEADER_BOTTOM_BORDER = "╰────────────────────────────────"

// 模拟处理状态文案。
const THINKING_MESSAGE = "Thinking..."

// 输入提示符。
const PROMPT_SYMBOL = "❯"

// 已读取全部上下文时的提示。
const COMPLETION_MESSAGE = "Task completed: no additional context available."

// 将错误转换为适合终端展示的说明。
const getErrorMessage = (error: unknown) => {
  return error instanceof Error ? error.message : String(error)
}

// 根据当前偏移量计算已索引上下文的百分比。
const getProgressPercentage = (runtimeState: ThemeRuntimeState) => {
  const { offset, totalLength } = runtimeState

  if (totalLength <= 0) {
    return 100
  }

  const percentage = Math.floor((offset / totalLength) * 100)

  return Math.min(100, Math.max(0, percentage))
}

// 渲染可选的上下文索引进度。
const renderProgress = (config: DocstreamConfig, runtimeState: ThemeRuntimeState) => {
  if (!config.showRealProgress) {
    return ""
  }

  return `Context indexed: ${getProgressPercentage(runtimeState)}%`
}

// 渲染 Claude 风格的启动标题。
const renderHeader = (config: DocstreamConfig, runtimeState: ThemeRuntimeState) => {
  const headerLines = [
    `${HEADER_TOP_BORDER} ${THEME_TITLE}`,
    `${HEADER_LINE_PREFIX} Model: ${config.modelName}`,
    `${HEADER_LINE_PREFIX} Context: ${config.fakeFileName}`,
  ]
  const progress = renderProgress(config, runtimeState)

  if (progress !== "") {
    headerLines.push(`${HEADER_LINE_PREFIX} ${progress}`)
  }

  headerLines.push(HEADER_BOTTOM_BORDER)

  return chalk.cyan(headerLines.join("\n"))
}

// 渲染正文输出前的模拟处理状态。
const renderThinking = (_config: DocstreamConfig) => {
  return chalk.dim(THINKING_MESSAGE)
}

// 为正文分段预留主题包装入口。
const decorateChunk = (
  chunk: string,
  _config: DocstreamConfig,
  _runtimeState: ThemeRuntimeState,
) => {
  return chunk
}

// 渲染等待用户输入时的提示符。
const renderPrompt = (_config: DocstreamConfig) => {
  return chalk.cyan(`${PROMPT_SYMBOL} `)
}

// 渲染上下文已读取完成的状态。
const renderCompletion = (_config: DocstreamConfig) => {
  return chalk.dim(COMPLETION_MESSAGE)
}

// 渲染不暴露调用栈的主题错误信息。
const renderError = (error: unknown, config: DocstreamConfig) => {
  const errorMessage = getErrorMessage(error)
  const output = [
    "Error: failed to load workspace context",
    `Context: ${config.fakeFileName}`,
    `Reason: ${errorMessage}`,
  ].join("\n")

  return chalk.red(output)
}

// 提供 Claude 主题的完整渲染接口。
const claudeTheme: Theme = {
  renderHeader,
  renderThinking,
  decorateChunk,
  renderProgress,
  renderPrompt,
  renderCompletion,
  renderError,
}

export {
  claudeTheme,
  decorateChunk,
  renderCompletion,
  renderError,
  renderHeader,
  renderProgress,
  renderPrompt,
  renderThinking,
}
