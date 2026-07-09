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

type CliRuntimeContext = {
  config: DocstreamConfig
  filePath: string
}

export type { CliRuntimeContext, DocstreamConfig }
