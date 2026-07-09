import { mkdir, readFile, writeFile } from "node:fs/promises"
import { homedir } from "node:os"
import { dirname, join } from "node:path"

import type { DocstreamConfig } from "./types.js"

// 默认用户配置。
const DEFAULT_CONFIG: DocstreamConfig = {
  theme: "claude",
  modelName: "assistant-code-v1",
  chunkSize: 1000,
  speedMinMs: 8,
  speedMaxMs: 45,
  punctuationPauseMs: 180,
  stealthLevel: "medium",
  fakeFileName: "workspace-analysis.md",
  showRealProgress: true,
}

// 用户配置文件路径。
const CONFIG_FILE_PATH = join(homedir(), ".config", "docstream-ai", "config.json")

// JSON 文件缩进空格数。
const JSON_INDENT_SPACES = 2

// 配置文件缺失时使用的 Node.js 错误码。
const FILE_NOT_FOUND_ERROR_CODE = "ENOENT"

// 判断错误是否表示文件不存在。
const isFileNotFoundError = (error: unknown) => {
  return (
    error instanceof Error &&
    "code" in error &&
    error.code === FILE_NOT_FOUND_ERROR_CODE
  )
}

// 判断读取出的配置是否是普通对象。
const isConfigRecord = (value: unknown): value is Partial<DocstreamConfig> => {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

// 格式化配置文件内容。
const formatConfig = (config: DocstreamConfig) => {
  return `${JSON.stringify(config, null, JSON_INDENT_SPACES)}\n`
}

// 写入完整配置文件并确保目录存在。
const writeConfig = async (config: DocstreamConfig) => {
  await mkdir(dirname(CONFIG_FILE_PATH), { recursive: true })
  await writeFile(CONFIG_FILE_PATH, formatConfig(config), "utf8")
}

// 合并用户配置和默认配置。
const mergeConfig = (config: Partial<DocstreamConfig>): DocstreamConfig => {
  return {
    ...DEFAULT_CONFIG,
    ...config,
  }
}

// 判断用户配置是否缺少默认字段。
const isMissingDefaultConfigField = (config: Partial<DocstreamConfig>) => {
  return Object.keys(DEFAULT_CONFIG).some((key) => {
    return !(key in config)
  })
}

// 解析配置 JSON，并为损坏内容提供明确错误。
const parseConfig = (content: string): Partial<DocstreamConfig> => {
  try {
    const parsedConfig: unknown = JSON.parse(content)

    if (!isConfigRecord(parsedConfig)) {
      throw new Error("配置内容必须是 JSON 对象")
    }

    return parsedConfig
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    throw new Error(`配置文件 JSON 损坏：${CONFIG_FILE_PATH}。${detail}`)
  }
}

// 加载用户配置，不存在时创建默认配置，缺字段时补齐。
const loadConfig = async (): Promise<DocstreamConfig> => {
  try {
    const content = await readFile(CONFIG_FILE_PATH, "utf8")
    const userConfig = parseConfig(content)
    const config = mergeConfig(userConfig)

    if (isMissingDefaultConfigField(userConfig)) {
      await writeConfig(config)
    }

    return config
  } catch (error) {
    if (!isFileNotFoundError(error)) {
      throw error
    }

    await writeConfig(DEFAULT_CONFIG)
    return DEFAULT_CONFIG
  }
}

export { CONFIG_FILE_PATH, loadConfig }
