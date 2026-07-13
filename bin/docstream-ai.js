#!/usr/bin/env node
import { main, renderFatalError } from "../dist/cli.js"

// CLI 异常退出时使用的进程状态码。
const FAILURE_EXIT_CODE = 1

main().catch((error) => {
  renderFatalError(error)
  process.exit(FAILURE_EXIT_CODE)
})
