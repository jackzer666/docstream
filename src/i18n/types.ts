type Locale = "en" | "zh-CN"

type TranslationValues = Record<string, number | string>

interface MessageCatalog {
  [key: string]: MessageCatalog | readonly string[] | string
}

export type {
  Locale,
  MessageCatalog,
  TranslationValues,
}
