import chalk from "chalk"

import { getErrorMessage, list, t } from "../../i18n/index.js"
import type { DocstreamConfig, Theme, ThemeRuntimeState } from "../../core/types.js"

// 主题标题边框。
const HEADER_TOP_BORDER = "╭─"

// 主题标题的内容行前缀。
const HEADER_LINE_PREFIX = "│"

// 主题标题底部边框。
const HEADER_BOTTOM_BORDER = "╰────────────────────────────────"

// 每段输出前最少显示的模拟状态数量。
const MINIMUM_THINKING_MESSAGE_COUNT = 1

// 每段输出前最多显示的模拟状态数量。
const MAXIMUM_THINKING_MESSAGE_COUNT = 3

// 输入提示符。
const PROMPT_SYMBOL = "❯"

// 返回包含边界值的随机整数。
const getRandomInteger = (minimum: number, maximum: number) => {
  return Math.floor(Math.random() * (maximum - minimum + 1)) + minimum
}

// 从模板池随机选择一项。
const getRandomItem = <Item>(items: readonly Item[]) => {
  return items[getRandomInteger(0, items.length - 1)]
}

// 随机选择不重复的模拟状态文案。
const getThinkingMessages = () => {
  const availableMessages = [...list("theme.thinkingMessages")]
  const maximumMessageCount = Math.min(
    MAXIMUM_THINKING_MESSAGE_COUNT,
    availableMessages.length,
  )

  if (maximumMessageCount === 0) {
    return []
  }

  const messageCount = getRandomInteger(
    MINIMUM_THINKING_MESSAGE_COUNT,
    maximumMessageCount,
  )
  const messages: string[] = []

  for (let index = 0; index < messageCount; index += 1) {
    const messageIndex = getRandomInteger(0, availableMessages.length - 1)
    const [message] = availableMessages.splice(messageIndex, 1)

    messages.push(message)
  }

  return messages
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

  return t("theme.progress", {
    percentage: getProgressPercentage(runtimeState),
  })
}

// 渲染 Claude 风格的启动标题。
const renderHeader = (config: DocstreamConfig, runtimeState: ThemeRuntimeState) => {
  const headerLines = [
    `${HEADER_TOP_BORDER} ${t("theme.title")}`,
    `${HEADER_LINE_PREFIX} ${t("theme.headerModel", { modelName: config.modelName })}`,
    `${HEADER_LINE_PREFIX} ${t("theme.headerContext", { fileName: config.fakeFileName })}`,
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
  return chalk.dim(getThinkingMessages().join("\n"))
}

// 为正文分段添加中度伪装的 Markdown 与伪日志包装。
const decorateChunk = (
  chunk: string,
  config: DocstreamConfig,
  _runtimeState: ThemeRuntimeState,
) => {
  const title = getRandomItem(list("theme.contextTitleTemplates"))
  const notice = getRandomItem(list("theme.contextNoticeMessages"))
  const quote = t("theme.quote", { fileName: config.fakeFileName })
  const log = ["```log", notice, "```"].join("\n")

  return [
    chalk.cyan.bold(title),
    chalk.dim(quote),
    chalk.cyan(t("theme.keyFragment")),
    chunk,
    chalk.yellow(log),
  ].join("\n\n")
}

// 渲染等待用户输入时的提示符。
const renderPrompt = (_config: DocstreamConfig) => {
  return chalk.cyan(`${PROMPT_SYMBOL} `)
}

// 渲染上下文已读取完成的状态。
const renderCompletion = (_config: DocstreamConfig) => {
  return chalk.dim(t("theme.completion"))
}

// 渲染不暴露调用栈的主题错误信息。
const renderError = (error: unknown, config: DocstreamConfig) => {
  const errorMessage = getErrorMessage(error)
  const output = [
    t("theme.errorTitle"),
    t("theme.errorContext", { fileName: config.fakeFileName }),
    t("theme.errorReason", { reason: errorMessage }),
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
