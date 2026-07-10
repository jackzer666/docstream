import type { DocstreamConfig } from "./types.js"

type RuntimeSpeed = Pick<DocstreamConfig, "speedMinMs" | "speedMaxMs">

// /speed 命令名称。
const SPEED_COMMAND_NAME = "/speed"

// 运行时最小逐字延迟。
const MINIMUM_SPEED_DELAY_MS = 1

// /speed 单值对应的最小速度比例。
const SPEED_MINIMUM_RATIO = 0.4

// /speed 单值对应的最大速度比例。
const SPEED_MAXIMUM_RATIO = 1.6

// 校验速度值为正数。
const assertValidSpeed = (speed: number) => {
  if (!Number.isFinite(speed) || speed <= 0) {
    throw new Error("速度值必须是正数")
  }
}

// 解析并校验 /speed 输入值。
const parseSpeedCommand = (input: string) => {
  const commandParts = input.trim().split(/\s+/)
  const [commandName, speedValue] = commandParts

  if (commandName !== SPEED_COMMAND_NAME || commandParts.length !== 2) {
    throw new Error("速度命令格式应为 /speed <value>")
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

export { handleSpeedCommand, setRuntimeSpeed }
