type DocstreamConfig = {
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
  progress: ProgressStore
}

export type { CliRuntimeContext, DocstreamConfig, ProgressFileEntry, ProgressStore }
