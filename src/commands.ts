import type { DocstreamConfig } from "./types.js"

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

// 运行时最小逐字延迟。
const MINIMUM_SPEED_DELAY_MS = 1

// /speed 可接受的最大延迟值。
const MAXIMUM_SPEED_DELAY_MS = 1000

// /speed 输入值的可用范围描述。
const SPEED_INPUT_RANGE_DESCRIPTION = `${MINIMUM_SPEED_DELAY_MS}-${MAXIMUM_SPEED_DELAY_MS}`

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
    throw new Error(
      `速度值必须在 ${SPEED_INPUT_RANGE_DESCRIPTION} 毫秒之间，例如 ${SPEED_COMMAND_EXAMPLE}`,
    )
  }
}

// 从命令输入中提取标准化命令名称。
const getCommandName = (input: string) => {
  const [commandName] = input.trim().split(/\s+/, 1)

  return commandName
}

// 解析并校验 /speed 输入值。
const parseSpeedCommand = (input: string) => {
  const commandParts = input.trim().split(/\s+/)
  const [commandName, speedValue] = commandParts

  if (commandName !== SPEED_COMMAND_NAME || commandParts.length !== 2) {
    throw new Error(
      `速度命令格式应为 /speed <毫秒值>，可用范围为 ${SPEED_INPUT_RANGE_DESCRIPTION}，例如 ${SPEED_COMMAND_EXAMPLE}（每字符随机延迟约 8-32ms）`,
    )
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

export {
  CLEAR_COMMAND_NAME,
  EXIT_COMMAND_NAME,
  getCommandName,
  handleSpeedCommand,
  NEXT_COMMAND_NAME,
  QUIT_COMMAND_NAME,
  setRuntimeSpeed,
  SPEED_COMMAND_NAME,
}
