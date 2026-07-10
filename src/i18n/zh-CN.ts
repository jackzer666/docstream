import type { MessageCatalog } from "./types.js"

const zhCnMessages: MessageCatalog = {
  chunk: {
    invalidOffset: "offset 必须是非负整数。",
    invalidSize: "分段长度必须是正整数。",
  },
  cli: {
    commandDescription: "以 AI 风格终端界面流式输出本地文本和 Markdown 文件。",
    fileArgumentDescription: ".txt 或 .md 文件路径",
    notice: "提示：{message}",
    singleFileOnly: "第一版仅支持一个文件。",
  },
  command: {
    notRecognized: "无法识别命令：{command}。",
    progressSaved: "进度已保存。",
    localeInvalidFormat: "用法：/locale <语言>。可用语言：{available}。",
    localeUnsupported: "不支持的语言：{locale}。可用语言：{available}。",
    localeUpdated: "语言已切换为 {locale}。",
    speedInvalidFormat: "用法：/speed <毫秒值>。可用范围：{minimum}-{maximum}。例如：{example}（每字符约 {delayMinimum}-{delayMaximum}ms）。",
    speedInvalidValue: "速度值必须在 {minimum} 到 {maximum} 毫秒之间。例如：{example}",
    speedUpdated: "流式延迟已设为 {minimum}-{maximum}ms。",
  },
  config: {
    invalidContent: "配置内容必须是 JSON 对象。",
  },
  error: {
    unexpected: "发生未知错误。",
  },
  file: {
    notFound: "未找到文件：{path}",
    notRegular: "目标不是普通文件：{path}",
    unsupportedExtension: "不支持的文件扩展名：{extension}",
  },
  json: {
    damaged: "无法读取 JSON 配置：{path}。",
  },
  progress: {
    invalidContent: "进度内容必须是 JSON 对象。",
    invalidOffset: "进度 offset 必须是非负整数。",
    missingFiles: "进度内容必须包含 files 对象。",
  },
  stream: {
    invalidDelay: "{name} 必须是非负整数。",
    invalidRange: "speedMinMs 不能大于 speedMaxMs。",
  },
  theme: {
    completion: "任务完成：没有更多上下文可用。",
    contextNoticeMessages: ["通知：上下文片段已准备", "警告：上下文窗口接近限制", "正在重试局部渲染..."],
    contextTitleTemplates: ["## 上下文摘要", "## 已获取上下文", "## 工作笔记"],
    errorContext: "上下文：{fileName}",
    errorReason: "原因：{reason}",
    errorTitle: "错误：无法加载工作区上下文",
    headerContext: "上下文：{fileName}",
    headerModel: "模型：{modelName}",
    keyFragment: "- 关键片段：",
    progress: "上下文已索引：{percentage}%",
    quote: "> 已从 {fileName} 获取相关片段",
    thinkingMessages: ["正在思考...", "正在读取上下文...", "正在整理响应..."],
    title: "助手 CLI",
  },
}

export { zhCnMessages }
