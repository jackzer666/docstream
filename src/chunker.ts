import type { DocstreamConfig } from "./types.js"

type ChunkResult = {
  chunk: string
  nextOffset: number
  done: boolean
}

// 校验 chunk 长度为可推进的 JavaScript string index 数量。
const assertValidChunkSize = (chunkSize: number) => {
  if (!Number.isInteger(chunkSize) || chunkSize < 1) {
    throw new Error("chunkSize 必须是正整数")
  }
}

// 校验起始位置为有效的 JavaScript string index。
const assertValidOffset = (offset: number) => {
  if (!Number.isInteger(offset) || offset < 0) {
    throw new Error("offset 必须是非负整数")
  }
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
  const nextOffset = Math.min(startOffset + config.chunkSize, content.length)
  const chunk = content.slice(startOffset, nextOffset)

  return {
    chunk,
    nextOffset,
    done: nextOffset === content.length,
  }
}

export { getNextChunk }
