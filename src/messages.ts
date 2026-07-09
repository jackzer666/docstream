// CLI 命令名称。
const CLI_COMMAND_NAME = "docstream-ai"

// CLI 命令简介。
const CLI_COMMAND_DESCRIPTION = "Stream local text and markdown files in an AI-style terminal interface."

// CLI 文件参数说明。
const CLI_FILE_ARGUMENT_DESCRIPTION = "path to a .txt or .md file"

// CLI 多文件输入错误提示。
const CLI_SINGLE_FILE_ONLY_ERROR = "Only one file is supported in the first version."

// 成功读取文件后展示的状态前缀。
const CLI_FILE_LOADED_PREFIX = "Loaded"

// 读取文件不存在错误前缀。
const READER_FILE_NOT_FOUND_PREFIX = "File not found"

// 读取目标不是普通文件错误前缀。
const READER_NOT_REGULAR_FILE_PREFIX = "Target is not a regular file"

// 不支持文件扩展名错误前缀。
const READER_UNSUPPORTED_EXTENSION_PREFIX = "Unsupported file extension"

export {
  CLI_COMMAND_DESCRIPTION,
  CLI_COMMAND_NAME,
  CLI_FILE_ARGUMENT_DESCRIPTION,
  CLI_FILE_LOADED_PREFIX,
  CLI_SINGLE_FILE_ONLY_ERROR,
  READER_FILE_NOT_FOUND_PREFIX,
  READER_NOT_REGULAR_FILE_PREFIX,
  READER_UNSUPPORTED_EXTENSION_PREFIX,
}
