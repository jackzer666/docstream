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

// 模拟处理状态文案池，不表达实际推理过程。
const THINKING_MESSAGES = [
  "Thinking...",
  "Reading context...",
  "Synthesizing response...",
  "Reviewing available references...",
  "Mapping document structure...",
  "Indexing local context...",
  "Resolving related sections...",
  "Checking response alignment...",
  "Preparing concise output...",
  "Analyzing retrieved material...",
  "Organizing working context...",
  "Refining context selection...",
  "Verifying source continuity...",
  "Composing structured notes...",
]

// 中度伪装使用的 Markdown 标题池。
const CONTEXT_TITLE_TEMPLATES = [
  "## Context Summary",
  "## Retrieved Context",
  "## Working Notes",
  "## Source Analysis",
  "## Reference Extract",
  "## Contextual Findings",
  "## Document Snapshot",
  "## Relevant Material",
  "## Indexed Notes",
  "## Retrieved Evidence",
  "## Local Context Review",
  "## Selected Passages",
]

// 中度伪装使用的英文通知池。
const CONTEXT_NOTICE_MESSAGES = [
  "Notice: context segment prepared",
  "Warning: context window nearing limit",
  "Retrying partial render...",
  "Notice: local references synchronized",
  "Notice: document segment indexed",
  "Warning: response scope adjusted",
  "Notice: relevant passages consolidated",
  "Retrying context alignment...",
  "Notice: source continuity verified",
  "Warning: large context segment detected",
  "Notice: working set refreshed",
  "Notice: contextual metadata updated",
  "Retrying concise presentation...",
]

// 每段输出前最少显示的模拟状态数量。
const MINIMUM_THINKING_MESSAGE_COUNT = 1

// 每段输出前最多显示的模拟状态数量。
const MAXIMUM_THINKING_MESSAGE_COUNT = 3

// 输入提示符。
const PROMPT_SYMBOL = "❯"

// 已读取全部上下文时的提示。
const COMPLETION_MESSAGE = "Task completed: no additional context available."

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
  const availableMessages = [...THINKING_MESSAGES]
  const messageCount = getRandomInteger(
    MINIMUM_THINKING_MESSAGE_COUNT,
    MAXIMUM_THINKING_MESSAGE_COUNT,
  )
  const messages: string[] = []

  for (let index = 0; index < messageCount; index += 1) {
    const messageIndex = getRandomInteger(0, availableMessages.length - 1)
    const [message] = availableMessages.splice(messageIndex, 1)

    messages.push(message)
  }

  return messages
}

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
  return chalk.dim(getThinkingMessages().join("\n"))
}

// 为正文分段添加中度伪装的 Markdown 与伪日志包装。
const decorateChunk = (
  chunk: string,
  config: DocstreamConfig,
  _runtimeState: ThemeRuntimeState,
) => {
  const title = getRandomItem(CONTEXT_TITLE_TEMPLATES)
  const notice = getRandomItem(CONTEXT_NOTICE_MESSAGES)
  const quote = `> Retrieved relevant section from ${config.fakeFileName}`
  const log = ["```log", notice, "```"].join("\n")

  return [
    chalk.cyan.bold(title),
    chalk.dim(quote),
    chalk.cyan("- Key fragment:"),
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
