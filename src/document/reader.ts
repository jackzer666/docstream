import { readFile, stat } from "node:fs/promises"
import { extname } from "node:path"

import { AppError } from "../core/errors.js"
import { isFileNotFoundError } from "../utils/filesystem.js"

// 当前版本允许读取的文件扩展名。
const SUPPORTED_FILE_EXTENSIONS = new Set([".txt", ".md"])

// 校验目标文件存在且是普通文件。
const assertRegularFile = async (filePath: string) => {
  try {
    const fileStat = await stat(filePath)

    if (!fileStat.isFile()) {
      throw new AppError("file.notRegular", { path: filePath })
    }
  } catch (error) {
    if (isFileNotFoundError(error)) {
      throw new AppError("file.notFound", { path: filePath })
    }

    throw error
  }
}

// 校验目标文件扩展名是否受支持。
const assertSupportedFileExtension = (filePath: string) => {
  const fileExtension = extname(filePath).toLowerCase()

  if (!SUPPORTED_FILE_EXTENSIONS.has(fileExtension)) {
    throw new AppError("file.unsupportedExtension", {
      extension: fileExtension || filePath,
    })
  }
}

// 校验并使用 UTF-8 读取本地文档全文。
const readDocumentFile = async (filePath: string) => {
  await assertRegularFile(filePath)
  assertSupportedFileExtension(filePath)

  return readFile(filePath, "utf8")
}

export { readDocumentFile }
