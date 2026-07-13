# docstream-ai

`docstream-ai` 是一个 Node.js CLI：以 AI 终端风格分段、逐字输出本地文本或 Markdown 文档，并自动保存阅读进度。

当前支持 `.txt` 与 `.md` 文件。每次完整输出一段后都会保存进度；再次打开同一文件时会从上次位置继续。

## 环境要求

- Node.js 20 或更高版本
- npm

## 本地安装

克隆项目后执行：

```bash
npm install
npm run typecheck
npm test
npm run build
npm link
```

随后可在任意目录运行：

```bash
docstream-ai ./samples/sample.txt
```

开发时无需构建，可直接运行：

```bash
npm run dev -- ./samples/sample.md
```

发布到 npm 后，可使用：

```bash
npm install -g docstream-ai
docstream-ai ./document.md
```

## 基础使用

CLI 仅接受一个文件路径：

```bash
docstream-ai ./novel.txt
```

启动后，输入任意普通文本或直接按回车会继续输出下一段内容。文件读完时会显示完成提示，但仍停留在输入界面，可继续使用退出命令。

## 命令

| 命令 | 说明 |
| --- | --- |
| 任意普通输入或空输入 | 输出下一段内容。 |
| `/next` | 输出下一段内容。 |
| `/speed <毫秒>` | 设置逐字输出速度，范围为 `1-1000`。例如 `/speed 20`。 |
| `/locale <语言>` | 切换界面语言并保存。支持 `en`、`zh-CN`。 |
| `/clear` | 清屏并重新显示头部。 |
| `/quit` | 保存进度并退出。 |
| `/exit` | 保存进度并退出。 |

按 `Ctrl+C` 也会保存最近一次完整段落的进度后退出。

## 配置

首次运行时会自动创建配置文件：

```text
~/.config/docstream-ai/config.json
```

默认配置如下：

```json
{
  "locale": "en",
  "theme": "claude",
  "modelName": "assistant-code-v1",
  "chunkSize": 1000,
  "speedMinMs": 8,
  "speedMaxMs": 45,
  "punctuationPauseMs": 180,
  "stealthLevel": "medium",
  "fakeFileName": "workspace-analysis.md",
  "showRealProgress": true
}
```

`locale` 控制界面语言，默认英文；`chunkSize` 控制每段目标长度；`speedMinMs`、`speedMaxMs` 和 `punctuationPauseMs` 控制逐字输出延迟；`showRealProgress` 控制是否显示进度百分比。

当前 `theme` 与 `stealthLevel` 会被保存在配置中，作为后续主题和伪装等级扩展的预留字段。

## 阅读进度

进度文件位于：

```text
~/.config/docstream-ai/progress.json
```

进度以文件绝对路径生成的稳定 ID 保存。删除该文件会重置所有文档的阅读进度。

## 验证项目

```bash
npm run typecheck
npm test
npm run build
```
