import type { Locale } from "../i18n/types.js"

type DocstreamConfig = {
  locale: Locale
  theme: string
  modelName: string
  chunkSize: number
  speedMinMs: number
  speedMaxMs: number
  punctuationPauseMs: number
  stealthLevel: string
  fakeFileName: string
  showRealProgress: boolean
}

type ProgressFileEntry = {
  path: string
  // 使用 JavaScript string index，即 UTF-16 code unit 下标。
  offset: number
  updatedAt: string
}

type ProgressStore = {
  files: Record<string, ProgressFileEntry>
}

type CliRuntimeContext = {
  config: DocstreamConfig
  filePath: string
  fileId: string
  // 当前段落开始位置，使用 JavaScript string index。
  offset: number
  // 当前会话是否已显示文件读取完成提示。
  hasDisplayedCompletion: boolean
  progress: ProgressStore
}

type ThemeRuntimeState = {
  offset: number
  totalLength: number
}

type Theme = {
  renderHeader: (config: DocstreamConfig, runtimeState: ThemeRuntimeState) => string
  renderThinking: (config: DocstreamConfig) => string
  decorateChunk: (
    chunk: string,
    config: DocstreamConfig,
    runtimeState: ThemeRuntimeState,
  ) => string
  renderProgress: (config: DocstreamConfig, runtimeState: ThemeRuntimeState) => string
  renderPrompt: (config: DocstreamConfig) => string
  renderCompletion: (config: DocstreamConfig) => string
  renderError: (error: unknown, config: DocstreamConfig) => string
}

export type {
  CliRuntimeContext,
  DocstreamConfig,
  ProgressFileEntry,
  ProgressStore,
  Theme,
  ThemeRuntimeState,
}
