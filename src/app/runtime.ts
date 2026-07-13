import { getNextChunk } from "../document/chunker.js"
import { loadConfig } from "../storage/config.js"
import { configureI18n } from "../i18n/index.js"
import { generateFileId, loadProgress, saveProgress } from "../storage/progress.js"
import { readDocumentFile } from "../document/reader.js"
import { streamText } from "../ui/streamer.js"
import { claudeTheme } from "../ui/theme/claude.js"
import type { CliRuntimeContext, DocstreamConfig } from "../core/types.js"

// 创建包含配置和阅读进度的运行时上下文。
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

// 保存当前文件的阅读进度。
const saveCurrentProgress = async (runtimeContext: CliRuntimeContext) => {
  await saveProgress(runtimeContext.fileId, {
    path: runtimeContext.filePath,
    offset: runtimeContext.offset,
  })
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

export {
  completeDocumentReading,
  createRuntimeContext,
  outputNextChunk,
  readTargetFile,
  renderStartupHeader,
  saveCurrentProgress,
}
