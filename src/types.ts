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
  offset: number
  updatedAt: string
}

type ProgressStore = {
  files: Record<string, ProgressFileEntry>
}

type CliRuntimeContext = {
  config: DocstreamConfig
  filePath: string
  progress: ProgressStore
}

export type { CliRuntimeContext, DocstreamConfig, ProgressFileEntry, ProgressStore }
