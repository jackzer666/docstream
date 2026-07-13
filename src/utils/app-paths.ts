import { homedir } from "node:os"
import { join } from "node:path"

// 测试或嵌入式运行时可覆盖的应用配置目录环境变量。
const APP_CONFIG_DIRECTORY_ENVIRONMENT_VARIABLE = "DOCSTREAM_CONFIG_DIRECTORY"

// 应用配置目录路径。
const APP_CONFIG_DIRECTORY_PATH =
  process.env[APP_CONFIG_DIRECTORY_ENVIRONMENT_VARIABLE] ??
  join(homedir(), ".config", "docstream-ai")

// 用户配置文件路径。
const CONFIG_FILE_PATH = join(APP_CONFIG_DIRECTORY_PATH, "config.json")

// 用户进度文件路径。
const PROGRESS_FILE_PATH = join(APP_CONFIG_DIRECTORY_PATH, "progress.json")

export { APP_CONFIG_DIRECTORY_PATH, CONFIG_FILE_PATH, PROGRESS_FILE_PATH }
