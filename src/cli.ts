import { readFile } from "node:fs/promises"
import { pathToFileURL } from "node:url"

import { CLI_USAGE_MESSAGE } from "./messages.js"

// 启动 CLI 并读取用户传入的目标文件。
const main = async () => {
  const [filePath] = process.argv.slice(2)

  if (!filePath) {
    throw new Error(CLI_USAGE_MESSAGE)
  }

  await readFile(filePath, "utf8")
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error))
    process.exit(1)
  })
}

export { main }
export default main
