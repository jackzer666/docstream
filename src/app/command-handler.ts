import chalk from "chalk"

import {
  CLEAR_COMMAND_NAME,
  EXIT_COMMAND_NAME,
  getCommandName,
  handleLocaleCommand,
  handleSpeedCommand,
  LOCALE_COMMAND_NAME,
  NEXT_COMMAND_NAME,
  QUIT_COMMAND_NAME,
  SPEED_COMMAND_NAME,
} from "../commands.js"
import { saveConfig } from "../storage/config.js"
import { configureI18n, getErrorMessage, t } from "../i18n/index.js"
import type { TranslationValues } from "../i18n/types.js"
import {
  outputNextChunk,
  renderStartupHeader,
  saveCurrentProgress,
} from "./runtime.js"
import { clearScreen } from "../ui/terminal.js"
import type { CliRuntimeContext } from "../core/types.js"

// 输出低调的本地化命令处理通知。
const renderCommandNotice = (
  key: string,
  values: TranslationValues = {},
) => {
  const message = t(key, values)

  console.log(chalk.dim(t("cli.notice", { message })))
}

// 输出低调的本地化命令错误通知。
const renderCommandError = (error: unknown) => {
  const message = getErrorMessage(error)

  console.log(chalk.dim(t("cli.notice", { message })))
}

// 保存修改后的配置，失败时恢复原有配置字段。
const saveUpdatedConfig = async <Value>(
  config: CliRuntimeContext["config"],
  updateConfig: () => Value,
  restoreConfig: () => void,
) => {
  const value = updateConfig()

  try {
    await saveConfig(config)
  } catch (error) {
    restoreConfig()
    throw error
  }

  return value
}

// 处理速度配置更新。
const handleSpeedUpdate = async (input: string, runtimeContext: CliRuntimeContext) => {
  const {
    speedMaxMs: previousSpeedMaxMs,
    speedMinMs: previousSpeedMinMs,
  } = runtimeContext.config
  const { speedMaxMs, speedMinMs } = await saveUpdatedConfig(
    runtimeContext.config,
    () => handleSpeedCommand(input, runtimeContext.config),
    () => {
      runtimeContext.config.speedMaxMs = previousSpeedMaxMs
      runtimeContext.config.speedMinMs = previousSpeedMinMs
    },
  )

  renderCommandNotice("command.speedUpdated", {
    maximum: speedMaxMs,
    minimum: speedMinMs,
  })
}

// 处理界面语言配置更新。
const handleLocaleUpdate = async (input: string, runtimeContext: CliRuntimeContext) => {
  const locale = handleLocaleCommand(input)
  const previousLocale = runtimeContext.config.locale
  const savedLocale = await saveUpdatedConfig(
    runtimeContext.config,
    () => {
      runtimeContext.config.locale = locale
      return locale
    },
    () => {
      runtimeContext.config.locale = previousLocale
    },
  )

  configureI18n(savedLocale)
  renderCommandNotice("command.localeUpdated", { locale: savedLocale })
}

// 处理斜杠命令，并在需要退出时返回 true。
const handleCommandInput = async (
  input: string,
  runtimeContext: CliRuntimeContext,
  content: string,
) => {
  const commandName = getCommandName(input)

  if (commandName === NEXT_COMMAND_NAME) {
    await outputNextChunk(runtimeContext, content)
    return false
  }

  if (commandName === SPEED_COMMAND_NAME) {
    try {
      await handleSpeedUpdate(input, runtimeContext)
    } catch (error) {
      renderCommandError(error)
    }

    return false
  }

  if (commandName === LOCALE_COMMAND_NAME) {
    try {
      await handleLocaleUpdate(input, runtimeContext)
    } catch (error) {
      renderCommandError(error)
    }

    return false
  }

  if (commandName === CLEAR_COMMAND_NAME) {
    clearScreen()
    renderStartupHeader(runtimeContext, content)
    return false
  }

  if (commandName === QUIT_COMMAND_NAME || commandName === EXIT_COMMAND_NAME) {
    await saveCurrentProgress(runtimeContext)
    renderCommandNotice("command.progressSaved")
    return true
  }

  renderCommandNotice("command.notRecognized", {
    command: commandName || input,
  })
  return false
}

export {
  handleCommandInput,
  renderCommandError,
  renderCommandNotice,
}
