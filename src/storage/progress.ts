import { createHash } from "node:crypto"
import { resolve } from "node:path"

import { AppError } from "../core/errors.js"
import { PROGRESS_FILE_PATH } from "../utils/app-paths.js"
import type { ProgressFileEntry, ProgressStore } from "../core/types.js"
import { isFileNotFoundError } from "../utils/filesystem.js"
import { isRecord, readJsonFile, writeJsonFile } from "../utils/json-file.js"

type ProgressData = Pick<ProgressFileEntry, "path" | "offset">

// 默认进度文件内容。
const DEFAULT_PROGRESS_STORE: ProgressStore = {
  files: {},
}

// 根据绝对路径生成稳定的 SHA-256 文件 ID。
const generateFileId = (filePath: string) => {
  const absoluteFilePath = resolve(filePath)

  return createHash("sha256").update(absoluteFilePath).digest("hex")
}

// 校验 offset 是有效的 JavaScript string index。
const assertValidOffset = (offset: number) => {
  if (!Number.isInteger(offset) || offset < 0) {
    throw new AppError("progress.invalidOffset")
  }
}

// 写入进度文件并确保目录存在。
const writeProgressStore = async (progressStore: ProgressStore) => {
  await writeJsonFile(PROGRESS_FILE_PATH, progressStore)
}

// 解析进度结构，并确保存在 files 对象。
const parseProgressStore = (value: unknown): ProgressStore => {
  if (!isRecord(value)) {
    throw new AppError("progress.invalidContent")
  }

  if (!isRecord(value.files)) {
    throw new AppError("progress.missingFiles")
  }

  return {
    files: value.files as ProgressStore["files"],
  }
}

// 加载进度文件，不存在时创建默认进度文件。
const loadProgress = async (): Promise<ProgressStore> => {
  try {
    return await readJsonFile(PROGRESS_FILE_PATH, parseProgressStore)
  } catch (error) {
    if (!isFileNotFoundError(error)) {
      throw error
    }

    await writeProgressStore(DEFAULT_PROGRESS_STORE)
    return DEFAULT_PROGRESS_STORE
  }
}

// 根据文件 ID 读取已保存的进度。
const getProgress = async (fileId: string) => {
  const progressStore = await loadProgress()

  return progressStore.files[fileId]
}

// 保存文件进度并保留其他文件的进度记录。
const saveProgress = async (fileId: string, data: ProgressData) => {
  assertValidOffset(data.offset)

  const progressStore = await loadProgress()
  const absoluteFilePath = resolve(data.path)
  const progressFileEntry: ProgressFileEntry = {
    path: absoluteFilePath,
    offset: data.offset,
    updatedAt: new Date().toISOString(),
  }

  const nextProgressStore: ProgressStore = {
    files: {
      ...progressStore.files,
      [fileId]: progressFileEntry,
    },
  }

  await writeProgressStore(nextProgressStore)
}

export { generateFileId, getProgress, PROGRESS_FILE_PATH, loadProgress, saveProgress }
