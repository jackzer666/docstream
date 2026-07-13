import { enMessages } from "./en.js"
import { zhCnMessages } from "./zh-CN.js"
import { AppError } from "../core/errors.js"
import type {
  Locale,
  MessageCatalog,
  TranslationValues,
} from "./types.js"

const DEFAULT_LOCALE: Locale = "en"

const MESSAGE_CATALOGS: Record<Locale, MessageCatalog> = {
  en: enMessages,
  "zh-CN": zhCnMessages,
}

let currentLocale: Locale = DEFAULT_LOCALE
let currentCatalog = MESSAGE_CATALOGS[DEFAULT_LOCALE]

// 根据点分路径从嵌套语言包中读取消息。
const getMessageByPath = (catalog: MessageCatalog, key: string) => {
  return key.split(".").reduce<unknown>((value, pathSegment) => {
    if (typeof value !== "object" || value === null || !(pathSegment in value)) {
      return undefined
    }

    return (value as Record<string, unknown>)[pathSegment]
  }, catalog)
}

// 将未知 locale 规范化为默认语言。
const normalizeLocale = (locale: unknown): Locale => {
  return isSupportedLocale(locale) ? locale : DEFAULT_LOCALE
}

// 判断 locale 是否受当前语言包支持。
const isSupportedLocale = (locale: unknown): locale is Locale => {
  return typeof locale === "string" && Object.hasOwn(MESSAGE_CATALOGS, locale)
}

// 返回受支持的 locale 列表。
const getSupportedLocales = () => {
  return Object.keys(MESSAGE_CATALOGS)
}

// 将参数替换为翻译模板中的占位符值。
const interpolateMessage = (template: string, values: TranslationValues) => {
  return template.replace(/\{(\w+)\}/g, (placeholder, name: string) => {
    return name in values ? String(values[name]) : placeholder
  })
}

// 使用指定 locale 初始化进程级翻译配置。
const configureI18n = (locale: unknown) => {
  currentLocale = normalizeLocale(locale)
  currentCatalog = MESSAGE_CATALOGS[currentLocale]
}

// 返回当前进程正在使用的 locale。
const getLocale = () => {
  return currentLocale
}

// 从当前语言包读取列表文案。
const list = (key: string) => {
  const message = getMessageByPath(currentCatalog, key)

  if (Array.isArray(message)) {
    return message
  }

  const fallbackMessage = getMessageByPath(MESSAGE_CATALOGS[DEFAULT_LOCALE], key)

  return Array.isArray(fallbackMessage) ? fallbackMessage : []
}

// 从当前语言包读取并插值文本。
const t = (key: string, values: TranslationValues = {}) => {
  const message = getMessageByPath(currentCatalog, key)

  if (typeof message === "string") {
    return interpolateMessage(message, values)
  }

  const fallbackMessage = getMessageByPath(MESSAGE_CATALOGS[DEFAULT_LOCALE], key)

  return typeof fallbackMessage === "string"
    ? interpolateMessage(fallbackMessage, values)
    : key
}

// 将业务错误转换为当前语言的安全展示文本。
const getErrorMessage = (error: unknown) => {
  if (error instanceof AppError) {
    return t(error.code, error.values)
  }

  return t("error.unexpected")
}

export {
  configureI18n,
  DEFAULT_LOCALE,
  getErrorMessage,
  getLocale,
  getSupportedLocales,
  isSupportedLocale,
  list,
  normalizeLocale,
  t,
}
