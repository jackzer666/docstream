import { AppError } from "../core/errors.js"
import type { DocstreamConfig } from "../core/types.js"

// 需要增加额外停顿的中英文标点符号。
const PUNCTUATION_CHARACTERS = new Set([
  "。",
  "！",
  "？",
  "，",
  "、",
  "；",
  "：",
  ".",
  "!",
  "?",
  ",",
  ";",
  ":",
])

// 校验延迟时间为非负整数。
const assertValidDelay = (delay: number, name: string) => {
  if (!Number.isInteger(delay) || delay < 0) {
    throw new AppError("stream.invalidDelay", { name })
  }
}

// 校验随机速度范围有效。
const assertValidSpeedRange = (speedMinMs: number, speedMaxMs: number) => {
  assertValidDelay(speedMinMs, "speedMinMs")
  assertValidDelay(speedMaxMs, "speedMaxMs")

  if (speedMinMs > speedMaxMs) {
    throw new AppError("stream.invalidRange")
  }
}

// 等待指定毫秒数后继续执行。
const sleep = async (delay: number) => {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, delay)
  })
}

// 返回包含边界值的随机整数。
const getRandomInteger = (minimum: number, maximum: number) => {
  return Math.floor(Math.random() * (maximum - minimum + 1)) + minimum
}

// 判断字符是否需要额外的标点停顿。
const isPunctuation = (character: string) => {
  return PUNCTUATION_CHARACTERS.has(character)
}

// 按随机速度逐字符输出文本。
const streamText = async (text: string, config: DocstreamConfig): Promise<void> => {
  const { punctuationPauseMs, speedMaxMs, speedMinMs } = config

  assertValidSpeedRange(speedMinMs, speedMaxMs)
  assertValidDelay(punctuationPauseMs, "punctuationPauseMs")

  for (const character of text) {
    process.stdout.write(character)
    await sleep(getRandomInteger(speedMinMs, speedMaxMs))

    if (isPunctuation(character)) {
      await sleep(punctuationPauseMs)
    }
  }

  process.stdout.write("\n")
}

export { streamText }
