import { mkdir, readFile, writeFile } from "node:fs/promises"
import { dirname } from "node:path"

// JSON 文件缩进空格数。
const JSON_INDENT_SPACES = 2

// 判断值是否是普通 JSON 对象。
const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

// 格式化 JSON 文件内容并在末尾补换行。
const formatJsonFile = (value: unknown) => {
  return `${JSON.stringify(value, null, JSON_INDENT_SPACES)}\n`
}

// 写入 JSON 文件并确保父目录存在。
const writeJsonFile = async (filePath: string, value: unknown) => {
  await mkdir(dirname(filePath), { recursive: true })
  await writeFile(filePath, formatJsonFile(value), "utf8")
}

// 读取 JSON 文件并通过调用方提供的解析器转换结构。
const readJsonFile = async <T>(
  filePath: string,
  parseValue: (value: unknown) => T,
  damagedFileMessagePrefix: string,
): Promise<T> => {
  const content = await readFile(filePath, "utf8")

  try {
    const parsedValue: unknown = JSON.parse(content)

    return parseValue(parsedValue)
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    throw new Error(`${damagedFileMessagePrefix}：${filePath}。${detail}`)
  }
}

export { isRecord, readJsonFile, writeJsonFile }
