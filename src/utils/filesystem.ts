// 文件不存在时使用的 Node.js 错误码。
const FILE_NOT_FOUND_ERROR_CODE = "ENOENT"

// 判断错误是否表示文件不存在。
const isFileNotFoundError = (error: unknown) => {
  return (
    error instanceof Error &&
    "code" in error &&
    error.code === FILE_NOT_FOUND_ERROR_CODE
  )
}

export { isFileNotFoundError }
