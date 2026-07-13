import { AppError } from "../core/errors.js"
import { DEFAULT_LOCALE, normalizeLocale } from "../i18n/index.js"
import { CONFIG_FILE_PATH } from "../utils/app-paths.js"
import { isFileNotFoundError } from "../utils/filesystem.js"
import { isRecord, readJsonFile, writeJsonFile } from "../utils/json-file.js"
import type { DocstreamConfig } from "../core/types.js"

// 默认用户配置。
const DEFAULT_CONFIG: DocstreamConfig = {
  locale: DEFAULT_LOCALE,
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

// 保存完整配置文件并确保目录存在。
const saveConfig = async (config: DocstreamConfig) => {
  await writeJsonFile(CONFIG_FILE_PATH, config)
}

// 合并用户配置和默认配置。
const mergeConfig = (config: Partial<DocstreamConfig>): DocstreamConfig => {
  return {
    ...DEFAULT_CONFIG,
    ...config,
    locale: normalizeLocale(config.locale),
  }
}

// 判断用户配置是否缺少默认字段。
const isMissingDefaultConfigField = (config: Partial<DocstreamConfig>) => {
  return Object.keys(DEFAULT_CONFIG).some((key) => {
    return !(key in config)
  })
}

// 解析配置结构。
const parseConfig = (value: unknown): Partial<DocstreamConfig> => {
  if (!isRecord(value)) {
    throw new AppError("config.invalidContent")
  }

  return value
}

// 加载用户配置，不存在时创建默认配置，缺字段时补齐。
const loadConfig = async (): Promise<DocstreamConfig> => {
  try {
    const userConfig = await readJsonFile(CONFIG_FILE_PATH, parseConfig)
    const config = mergeConfig(userConfig)

    if (isMissingDefaultConfigField(userConfig)) {
      await saveConfig(config)
    }

    return config
  } catch (error) {
    if (!isFileNotFoundError(error)) {
      throw error
    }

    await saveConfig(DEFAULT_CONFIG)
    return DEFAULT_CONFIG
  }
}

export { CONFIG_FILE_PATH, DEFAULT_CONFIG, loadConfig, saveConfig }
