import assert from "node:assert/strict"
import { after, beforeEach, test } from "node:test"
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"

// 创建本次测试使用的独立临时目录。
const TEST_DIRECTORY_PATH = await mkdtemp(join(tmpdir(), "docstream-ai-test-"))

// 测试运行期间使用的固定配置目录。
const TEST_CONFIG_DIRECTORY_PATH = join(TEST_DIRECTORY_PATH, "config")

process.env.DOCSTREAM_CONFIG_DIRECTORY = TEST_CONFIG_DIRECTORY_PATH

const { getNextChunk } = await import("../src/document/chunker.js")
const {
  DEFAULT_CONFIG,
  CONFIG_FILE_PATH,
  loadConfig,
} = await import("../src/storage/config.js")
const {
  generateFileId,
  getProgress,
  loadProgress,
  saveProgress,
} = await import("../src/storage/progress.js")
const { readDocumentFile } = await import("../src/document/reader.js")
const {
  getCommandName,
  handleLocaleCommand,
  handleSpeedCommand,
} = await import("../src/commands.js")

// 清理配置和进度文件，确保测试之间互不影响。
const resetStorage = async () => {
  await rm(TEST_CONFIG_DIRECTORY_PATH, {
    force: true,
    recursive: true,
  })
}

// 在每个测试前重置持久化状态。
beforeEach(async () => {
  await resetStorage()
})

// 在全部测试完成后删除临时目录。
after(async () => {
  await rm(TEST_DIRECTORY_PATH, { force: true, recursive: true })
})

// 验证缺失配置文件会自动生成完整默认配置。
test("creates the default configuration file", async () => {
  const config = await loadConfig()
  const content = await readFile(CONFIG_FILE_PATH, "utf8")

  assert.deepEqual(config, DEFAULT_CONFIG)
  assert.deepEqual(JSON.parse(content), DEFAULT_CONFIG)
})

// 验证用户配置会与默认配置合并。
test("merges user configuration with defaults", async () => {
  await mkdir(dirname(CONFIG_FILE_PATH), { recursive: true })
  await writeFile(CONFIG_FILE_PATH, '{"chunkSize":24,"locale":"zh-CN"}', "utf8")

  const config = await loadConfig()

  assert.equal(config.chunkSize, 24)
  assert.equal(config.locale, "zh-CN")
  assert.equal(config.modelName, DEFAULT_CONFIG.modelName)
  assert.equal(config.speedMinMs, DEFAULT_CONFIG.speedMinMs)
})

// 验证文本与 Markdown 文件可以被完整读取。
test("reads text and markdown documents", async () => {
  const documentDirectoryPath = join(TEST_DIRECTORY_PATH, "documents")
  const textFilePath = join(documentDirectoryPath, "sample.txt")
  const markdownFilePath = join(documentDirectoryPath, "sample.md")

  await mkdir(documentDirectoryPath, { recursive: true })
  await writeFile(textFilePath, "plain text", "utf8")
  await writeFile(markdownFilePath, "# heading", "utf8")

  assert.equal(await readDocumentFile(textFilePath), "plain text")
  assert.equal(await readDocumentFile(markdownFilePath), "# heading")
})

// 验证不受支持的扩展名返回明确的业务错误。
test("rejects unsupported document extensions", async () => {
  const documentFilePath = join(TEST_DIRECTORY_PATH, "unsupported.pdf")

  await writeFile(documentFilePath, "content", "utf8")

  await assert.rejects(readDocumentFile(documentFilePath), {
    code: "file.unsupportedExtension",
  })
})

// 验证分段会在最近的句子边界推进 offset。
test("splits document chunks at sentence boundaries", () => {
  const content = "第一句。第二句。第三句。"
  const config = { ...DEFAULT_CONFIG, chunkSize: 4 }
  const firstChunk = getNextChunk(content, 0, config)
  const secondChunk = getNextChunk(content, firstChunk.nextOffset, config)

  assert.deepEqual(firstChunk, {
    chunk: "第一句。",
    done: false,
    nextOffset: 4,
  })
  assert.deepEqual(secondChunk, {
    chunk: "第二句。",
    done: false,
    nextOffset: 8,
  })
})

// 验证进度会保存并在后续读取时恢复。
test("saves and restores document progress", async () => {
  const documentFilePath = join(TEST_DIRECTORY_PATH, "progress.txt")
  const fileId = generateFileId(documentFilePath)

  await saveProgress(fileId, { offset: 12, path: documentFilePath })

  const progress = await getProgress(fileId)
  const progressStore = await loadProgress()

  assert.equal(progress?.offset, 12)
  assert.equal(progress?.path, resolve(documentFilePath))
  assert.equal(progressStore.files[fileId]?.offset, 12)
})

// 验证命令名称、速度和语言参数可以被正确解析。
test("parses commands and applies runtime speed", () => {
  const config = { ...DEFAULT_CONFIG }
  const speed = handleSpeedCommand("/speed 20", config)

  assert.equal(getCommandName("  /speed 20"), "/speed")
  assert.deepEqual(speed, { speedMaxMs: 32, speedMinMs: 8 })
  assert.equal(config.speedMaxMs, 32)
  assert.equal(config.speedMinMs, 8)
  assert.equal(handleLocaleCommand("/locale zh-CN"), "zh-CN")
  assert.throws(() => handleSpeedCommand("/speed 0", config), {
    code: "command.speedInvalidValue",
  })
})
