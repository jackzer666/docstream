import { createInterface } from "node:readline/promises"
import type { Readable, Writable } from "node:stream"

import { claudeTheme } from "./theme/claude.js"
import type { DocstreamConfig } from "../core/types.js"

type InputHandler = (input: string) => Promise<boolean | void> | boolean | void

// 判断输入是否应交由斜杠命令处理。
const isCommandInput = (input: string) => {
  return input.startsWith("/")
}

// 清屏并将光标重置至终端顶部。
const clearScreen = (output: Writable = process.stdout) => {
  output.write("\u001Bc")
}

// 在终端中持续等待输入，并将普通输入和命令输入分别分发。
const runInputLoop = async (
  config: DocstreamConfig,
  handleTextInput: InputHandler,
  handleCommandInput: InputHandler,
  input: Readable = process.stdin,
  output: Writable = process.stdout,
) => {
  const readline = createInterface({ input, output })

  try {
    while (true) {
      const userInput = await readline.question(claudeTheme.renderPrompt(config))

      if (isCommandInput(userInput)) {
        const shouldExit = await handleCommandInput(userInput)

        if (shouldExit) {
          break
        }

        continue
      }

      await handleTextInput(userInput)
    }
  } finally {
    readline.close()
  }
}

export { clearScreen, isCommandInput, runInputLoop }
