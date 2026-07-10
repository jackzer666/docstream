import { PROGRESS_FILE_PATH } from "./utils/app-paths.js"
import type { ProgressStore } from "./types.js"
import { isFileNotFoundError } from "./utils/filesystem.js"
import { isRecord, readJsonFile, writeJsonFile } from "./utils/json-file.js"

// 默认进度文件内容。
const DEFAULT_PROGRESS_STORE: ProgressStore = {
  files: {},
}

// 写入进度文件并确保目录存在。
const writeProgressStore = async (progressStore: ProgressStore) => {
  await writeJsonFile(PROGRESS_FILE_PATH, progressStore)
}

// 解析进度结构，并确保存在 files 对象。
const parseProgressStore = (value: unknown): ProgressStore => {
  if (!isRecord(value)) {
    throw new Error("进度内容必须是 JSON 对象")
  }

  if (!isRecord(value.files)) {
    throw new Error("进度内容必须包含 files 对象")
  }

  return {
    files: value.files as ProgressStore["files"],
  }
}

// 加载进度文件，不存在时创建默认进度文件。
const loadProgress = async (): Promise<ProgressStore> => {
  try {
    return await readJsonFile(PROGRESS_FILE_PATH, parseProgressStore, "进度文件 JSON 损坏")
  } catch (error) {
    if (!isFileNotFoundError(error)) {
      throw error
    }

    await writeProgressStore(DEFAULT_PROGRESS_STORE)
    return DEFAULT_PROGRESS_STORE
  }
}

export { PROGRESS_FILE_PATH, loadProgress }
