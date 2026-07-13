import type { TranslationValues } from "../i18n/types.js"

class AppError extends Error {
  code: string
  values: TranslationValues

  // 创建包含本地化键和插值参数的业务错误。
  constructor(code: string, values: TranslationValues = {}) {
    super(code)
    this.code = code
    this.values = values
  }
}

export { AppError }
