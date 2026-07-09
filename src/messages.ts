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

export {
  CLI_COMMAND_DESCRIPTION,
  CLI_COMMAND_NAME,
  CLI_FILE_ARGUMENT_DESCRIPTION,
  CLI_FILE_LOADED_PREFIX,
  CLI_SINGLE_FILE_ONLY_ERROR,
}
