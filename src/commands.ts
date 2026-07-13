import { AppError } from "./core/errors.js"
import { getSupportedLocales, isSupportedLocale } from "./i18n/index.js"
import type { Locale } from "./i18n/types.js"
import type { DocstreamConfig } from "./core/types.js"

type RuntimeSpeed = Pick<DocstreamConfig, "speedMinMs" | "speedMaxMs">

// /speed 命令名称。
const SPEED_COMMAND_NAME = "/speed"

// /next 命令名称。
const NEXT_COMMAND_NAME = "/next"

// /clear 命令名称。
const CLEAR_COMMAND_NAME = "/clear"

// /quit 命令名称。
const QUIT_COMMAND_NAME = "/quit"

// /exit 命令名称。
const EXIT_COMMAND_NAME = "/exit"

// /locale 命令名称。
const LOCALE_COMMAND_NAME = "/locale"

// 运行时最小逐字延迟。
const MINIMUM_SPEED_DELAY_MS = 1

// /speed 可接受的最大延迟值。
const MAXIMUM_SPEED_DELAY_MS = 1000

// /speed 命令示例。
const SPEED_COMMAND_EXAMPLE = "/speed 20"

// /speed 单值对应的最小速度比例。
const SPEED_MINIMUM_RATIO = 0.4

// /speed 单值对应的最大速度比例。
const SPEED_MAXIMUM_RATIO = 1.6

// 校验速度值在允许的延迟范围内。
const assertValidSpeed = (speed: number) => {
  if (
    !Number.isFinite(speed) ||
    speed < MINIMUM_SPEED_DELAY_MS ||
    speed > MAXIMUM_SPEED_DELAY_MS
  ) {
    throw new AppError("command.speedInvalidValue", {
      example: SPEED_COMMAND_EXAMPLE,
      maximum: MAXIMUM_SPEED_DELAY_MS,
      minimum: MINIMUM_SPEED_DELAY_MS,
    })
  }
}

// 从命令输入中提取标准化命令名称。
const getCommandName = (input: string) => {
  const [commandName] = input.trim().split(/\s+/, 1)

  return commandName
}

// 解析并校验 /locale 输入值。
const parseLocaleCommand = (input: string): Locale => {
  const commandParts = input.trim().split(/\s+/)
  const [commandName, locale] = commandParts
  const available = getSupportedLocales().join(", ")

  if (commandName !== LOCALE_COMMAND_NAME || commandParts.length !== 2) {
    throw new AppError("command.localeInvalidFormat", { available })
  }

  if (!isSupportedLocale(locale)) {
    throw new AppError("command.localeUnsupported", { available, locale })
  }

  return locale
}

// 解析并校验 /speed 输入值。
const parseSpeedCommand = (input: string) => {
  const commandParts = input.trim().split(/\s+/)
  const [commandName, speedValue] = commandParts

  if (commandName !== SPEED_COMMAND_NAME || commandParts.length !== 2) {
    throw new AppError("command.speedInvalidFormat", {
      delayMaximum: Math.round(20 * SPEED_MAXIMUM_RATIO),
      delayMinimum: Math.round(20 * SPEED_MINIMUM_RATIO),
      example: SPEED_COMMAND_EXAMPLE,
      maximum: MAXIMUM_SPEED_DELAY_MS,
      minimum: MINIMUM_SPEED_DELAY_MS,
    })
  }

  const speed = Number(speedValue)

  assertValidSpeed(speed)

  return speed
}

// 根据单个速度值更新当前会话的速度范围。
const setRuntimeSpeed = (config: DocstreamConfig, speed: number): RuntimeSpeed => {
  assertValidSpeed(speed)

  const speedMinMs = Math.max(
    MINIMUM_SPEED_DELAY_MS,
    Math.round(speed * SPEED_MINIMUM_RATIO),
  )
  const speedMaxMs = Math.max(speedMinMs, Math.round(speed * SPEED_MAXIMUM_RATIO))

  config.speedMinMs = speedMinMs
  config.speedMaxMs = speedMaxMs

  return {
    speedMinMs,
    speedMaxMs,
  }
}

// 处理 /speed 命令并更新当前会话配置。
const handleSpeedCommand = (input: string, config: DocstreamConfig): RuntimeSpeed => {
  const speed = parseSpeedCommand(input)

  return setRuntimeSpeed(config, speed)
}

// 处理 /locale 命令并返回目标语言。
const handleLocaleCommand = (input: string) => {
  return parseLocaleCommand(input)
}

export {
  CLEAR_COMMAND_NAME,
  EXIT_COMMAND_NAME,
  getCommandName,
  handleLocaleCommand,
  handleSpeedCommand,
  LOCALE_COMMAND_NAME,
  NEXT_COMMAND_NAME,
  QUIT_COMMAND_NAME,
  setRuntimeSpeed,
  SPEED_COMMAND_NAME,
}
