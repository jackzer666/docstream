import { AppError } from "../core/errors.js"
import type { DocstreamConfig } from "../core/types.js"

type ChunkResult = {
  chunk: string
  nextOffset: number
  done: boolean
}

// 断点搜索允许在目标长度后额外扩展的最大长度。
const BOUNDARY_SEARCH_LENGTH = 200

// 可作为段落结尾的句末标点和换行符。
const CHUNK_BOUNDARY_CHARACTERS = new Set(["。", "！", "？", ".", "!", "?", "\n"])

// 校验 chunk 长度为可推进的 JavaScript string index 数量。
const assertValidChunkSize = (chunkSize: number) => {
  if (!Number.isInteger(chunkSize) || chunkSize < 1) {
    throw new AppError("chunk.invalidSize")
  }
}

// 校验起始位置为有效的 JavaScript string index。
const assertValidOffset = (offset: number) => {
  if (!Number.isInteger(offset) || offset < 0) {
    throw new AppError("chunk.invalidOffset")
  }
}

// 查找目标长度附近的下一个句子边界。
const findBoundaryOffset = (content: string, chunkEndOffset: number) => {
  const maximumOffset = Math.min(
    chunkEndOffset + BOUNDARY_SEARCH_LENGTH,
    content.length,
  )

  for (let index = chunkEndOffset - 1; index < maximumOffset; index += 1) {
    if (CHUNK_BOUNDARY_CHARACTERS.has(content[index])) {
      return index + 1
    }
  }

  return chunkEndOffset
}

// 按配置长度从当前 offset 获取下一段文本。
const getNextChunk = (
  content: string,
  offset: number,
  config: DocstreamConfig,
): ChunkResult => {
  assertValidOffset(offset)
  assertValidChunkSize(config.chunkSize)

  const startOffset = Math.min(offset, content.length)
  const chunkEndOffset = Math.min(startOffset + config.chunkSize, content.length)
  const nextOffset = findBoundaryOffset(content, chunkEndOffset)
  const chunk = content.slice(startOffset, nextOffset)

  return {
    chunk,
    nextOffset,
    done: nextOffset === content.length,
  }
}

export { getNextChunk }
