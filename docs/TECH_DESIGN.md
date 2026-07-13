# Docstream AI 技术实现方案

## 1. 技术选型

Docstream AI 第一版采用 TypeScript 编写 Node.js CLI 包，发布时编译为 JavaScript。

推荐运行时依赖：

- `commander`：CLI 参数解析。
- `chalk`：终端颜色输出。
- `ora` 或自定义 spinner：模拟思考状态。
- `readline/promises`：终端输入循环。
- Node.js 内置 `fs/promises`：文件和配置读写。

推荐开发依赖：

- `typescript`：类型检查。
- `tsx`：开发阶段直接运行 TypeScript。
- `tsup`：打包生成发布用 JavaScript。
- `@types/node`：Node.js 类型定义。

第一版可以优先使用 Node.js 内置模块加 `commander`、`chalk`，避免运行时依赖过多。TypeScript 只作为开发和构建工具，用户安装 npm 包后运行的是编译后的 JavaScript。

推荐 Node.js 版本：

```text
Node.js >= 20
```

## 2. 包结构

建议目录结构：

```text
docstream-ai/
  bin/
    docstream-ai.js
  src/
    app/
      cli.ts
      command-handler.ts
      runtime.ts
    core/
      errors.ts
      messages.ts
      types.ts
    document/
      chunker.ts
      reader.ts
    storage/
      config.ts
      progress.ts
    ui/
      streamer.ts
      terminal.ts
      theme/
        claude.ts
    i18n/
      en.ts
      index.ts
      types.ts
      zh-CN.ts
    utils/
      app-paths.ts
      filesystem.ts
      json-file.ts
    commands.ts
  dist/
    cli.js
  docs/
    PRD.md
    TECH_DESIGN.md
  package.json
  tsconfig.json
  tsup.config.ts
  README.md
```

模块职责：

- `bin/docstream-ai.js`：命令入口，加载编译后的 `dist/cli.js`。
- `src/app/cli.ts`：解析命令参数，启动主流程。
- `src/app/command-handler.ts`：处理斜杠命令及配置更新回滚。
- `src/app/runtime.ts`：管理读取上下文、分段输出和进度保存。
- `src/storage/config.ts`：加载、合并、初始化用户配置。
- `src/storage/progress.ts`：读取和保存文件进度。
- `src/document/reader.ts`：读取本地 `.txt` 和 `.md` 文件。
- `src/document/chunker.ts`：根据配置切分下一段内容。
- `src/ui/streamer.ts`：随机逐字输出。
- `src/ui/theme/claude.ts`：Claude 风格伪装输出模板。
- `src/commands.ts`：解析斜杠命令参数。
- `src/ui/terminal.ts`：清屏、光标、输入框等终端能力封装。
- `src/core/types.ts`：共享类型定义，例如配置、进度、主题接口和运行时状态。

## 3. package.json 设计

`package.json` 需要声明 CLI bin：

```json
{
  "name": "docstream-ai",
  "version": "0.1.0",
  "type": "module",
  "bin": {
    "docstream-ai": "./bin/docstream-ai.js"
  },
  "files": [
    "bin",
    "dist",
    "README.md"
  ],
  "scripts": {
    "dev": "tsx src/app/cli.ts",
    "build": "tsup src/app/cli.ts --format esm --dts --clean",
    "typecheck": "tsc --noEmit",
    "test": "node --import tsx --test test/**/*.test.ts"
  },
  "engines": {
    "node": ">=20"
  }
}
```

`bin/docstream-ai.js` 需要包含 shebang：

```js
#!/usr/bin/env node
import { main, renderFatalError } from "../dist/cli.js"

const FAILURE_EXIT_CODE = 1

main().catch((error) => {
  renderFatalError(error)
  process.exit(FAILURE_EXIT_CODE)
})
```

对应地，`src/app/cli.ts` 应导出 `main()`，不依赖 import 副作用启动主流程。这样开发入口、测试和发布入口都更容易控制。

开发阶段可以直接运行：

```bash
npm run dev -- novel.txt
```

发布或本地全局安装前需要构建：

```bash
npm run build
```

本地开发安装：

```bash
npm install
npm run build
npm link
docstream-ai novel.txt
```

后续发布后安装：

```bash
npm install -g docstream-ai
```

## 4. 启动流程

主流程：

1. 解析 CLI 参数，获取目标文件路径。
2. 加载用户配置，不存在则创建默认配置。
3. 校验文件是否存在，扩展名是否为 `.txt` 或 `.md`。
4. 读取文件内容。
5. 根据文件路径生成稳定文件 ID。
6. 从 `progress.json` 读取上次位置。
7. 渲染 AI CLI 风格头部和输入界面。
8. 进入交互循环。
9. 用户输入普通文本或 `/next` 后，读取下一段并输出。
10. 每次输出完成后保存进度。
11. 用户输入 `/quit`、`/exit` 或按 `Ctrl+C` 时保存并退出。

## 5. 配置文件

配置文件路径：

```bash
~/.config/docstream-ai/config.json
```

默认配置：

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

加载策略：

- 如果配置文件不存在，自动创建。
- 如果配置文件缺少字段，使用默认值补齐。
- 如果配置文件 JSON 解析失败，提示用户配置损坏并退出。

后续可加入 CLI 参数覆盖配置，但第一版不强制要求。

## 6. 进度存储

进度文件路径：

```bash
~/.config/docstream-ai/progress.json
```

建议数据结构：

```json
{
  "files": {
    "sha256:absolute-file-path": {
      "path": "/Users/example/novel.txt",
      "offset": 12000,
      "updatedAt": "2026-07-08T12:00:00.000Z"
    }
  }
}
```

文件 ID 生成：

- 使用绝对路径作为输入。
- 通过 SHA-256 生成稳定 ID。
- 第一版不用根据文件内容生成 ID，避免大文件哈希成本。

offset 语义：

- 第一版 offset 使用 JavaScript string index，也就是 UTF-16 code unit 下标。
- 普通中文、英文和常见标点可以正常工作。
- emoji、生僻字或组合字符可能被切开，第一版不做 grapheme-aware 切分。
- 后续如需更精确的用户感知字符切分，可引入 `Intl.Segmenter` 或专门的 grapheme 库。

保存策略：

- 每次输出一段完成后保存。
- 收到 `/quit`、`/exit`、`Ctrl+C` 时保存。
- 如果文件已读完，保存 offset 为文件长度。

注意事项：

- 如果文件路径改变，会被视为新文件。
- 如果原文件内容被修改，第一版不做复杂校验。

## 7. 文件读取

第一版支持：

- `.txt`
- `.md`

读取策略：

- 使用 UTF-8 读取。
- 文件内容整体读入内存。
- 对于超大文件，后续可改为流式读取或索引读取。

基础校验：

- 文件必须存在。
- 必须是普通文件。
- 扩展名必须在白名单内。
- 读取失败时显示伪装风格错误，同时退出。

## 8. 分段策略

第一版按字符数分段。

基础算法：

1. 从当前 offset 开始。
2. 读取 `chunkSize` 个字符。
3. 尽量向后扩展到最近的句号、问号、感叹号或换行，避免截断句子。
4. 返回 chunk 和新的 offset。

可识别的断点：

```text
。！？.!?
\n
```

如果附近没有断点，则直接按 `chunkSize` 截断。

## 9. 输出引擎

### 9.1 随机逐字输出

`streamer` 负责逐字输出：

- 每个字符延迟在 `speedMinMs` 和 `speedMaxMs` 之间随机。
- 遇到标点符号时额外等待 `punctuationPauseMs`。
- 每次输出使用 `process.stdout.write()`，避免 `console.log()` 自动换行。

伪代码：

```ts
async function streamText(text: string, config: DocstreamConfig): Promise<void> {
  for (const char of text) {
    process.stdout.write(char);
    await sleep(randomInt(config.speedMinMs, config.speedMaxMs));

    if (isPunctuation(char)) {
      await sleep(config.punctuationPauseMs);
    }
  }
  process.stdout.write("\n");
}
```

### 9.2 颜色输出

颜色建议：

- 普通正文：默认终端颜色。
- 模拟思考：灰色。
- 警告：红色或黄色。
- 标题：青色或加粗。
- 引用块：灰色。
- 代码块/伪日志：暗灰或绿色。
- 输入提示：绿色或青色。

使用 `chalk` 封装在主题模块内，避免业务逻辑直接依赖具体颜色。

## 10. Claude 风格主题

第一版只实现 `claude` 主题。主题名称用于配置和代码组织，默认界面文案不直接显示真实产品名称。

主题模块应提供：

```ts
export function renderHeader(config, runtimeState) {}
export function renderThinking(config) {}
export function decorateChunk(chunk, config, runtimeState) {}
export function renderProgress(config, runtimeState) {}
export function renderPrompt(config) {}
export function renderCompletion(config) {}
export function renderError(error, config) {}
```

### 10.1 顶部标题

示例：

```text
╭─ Assistant CLI
│ Model: assistant-code-v1
│ Context: workspace-analysis.md
│ Context indexed: 42%
╰────────────────────────────────
```

其中：

- `Model` 使用 `config.modelName`。
- `Context` 使用 `config.fakeFileName`。
- `Context indexed` 仅在 `config.showRealProgress` 为 `true` 时显示，数值来自真实 offset 百分比，但文案必须保持工作上下文语义。
- 不显示真实文件名。

### 10.2 模拟思考

每次输出前随机展示 1 到 3 条：

```text
Thinking...
Reading context...
Synthesizing response...
```

这些内容只作为视觉伪装，不表示真实推理。

### 10.3 中度伪装包装

每段内容可包装为：

````text
## Context Summary

> Retrieved relevant section from workspace-analysis.md

- Key fragment:
  正文内容...

```log
Warning: context window nearing limit
Retrying partial render...
```
````

实际实现时不要每次都完全相同，避免显得机械。

建议采用模板池：

- 标题模板池
- warning/notice 模板池
- quote 模板池
- log 模板池

第一版可以用简单随机选择。

伪装日志应优先使用 `Warning`、`Notice`、`Retrying` 等词。`Error` 只用于真实错误或极少量可明显识别为伪日志的内容，避免用户误以为程序故障。

## 11. 输入循环

使用 `readline/promises`：

```ts
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});
```

循环逻辑：

1. 渲染输入提示。
2. 等待用户输入。
3. 如果输入为空或普通文本，执行下一段输出。
4. 如果输入以 `/` 开头，进入命令处理。
5. 处理完成后继续循环。

普通输入不影响实际读取逻辑。

## 12. 命令处理

第一版命令：

```text
/next
/speed <value>
/clear
/quit
/exit
/locale <locale>
```

行为：

- `/next`：输出下一段。
- `/speed <value>`：调整当前运行时速度并保存配置。
- `/clear`：清屏，重新渲染头部和输入界面。
- `/quit`：保存进度并退出。
- `/exit`：保存进度并退出。
- `/locale <locale>`：切换并保存界面语言。

`/speed` 建议格式：

```text
/speed 20
```

含义：

- 将 `speedMinMs` 设置为 `max(1, value * 0.4)`。
- 将 `speedMaxMs` 设置为 `value * 1.6`。
- 写回配置文件，并在下次启动时继续使用。

后续可以支持：

```text
/speed 8 45
```

## 13. 清屏行为

`/clear` 第一版只做：

1. 清空终端。
2. 重新显示 Claude 风格头部。
3. 回到底部输入提示。

不展示额外工作内容。

实现方式：

```ts
process.stdout.write("\x1Bc");
```

或：

```ts
console.clear();
```

macOS Terminal 和 iTerm2 优先保证效果。

## 14. 结束行为

当 offset 到达文件长度：

1. 显示伪装任务完成消息。
2. 保存进度。
3. 留在输入界面。

示例：

```text
Task completed: no additional context available.
```

用户可继续输入，但不会再输出正文内容。后续可加入 `/restart`。

## 15. 错误处理

错误分为真实错误和伪装输出。

真实错误：

- 文件不存在。
- 文件不可读。
- 配置文件 JSON 损坏。
- 不支持的文件类型。

显示策略：

- 对用户显示 AI CLI 风格错误。
- 不泄露过多内部堆栈。
- 开发调试可后续加入 `--debug`。

示例：

```text
Error: failed to load workspace context
Reason: unsupported file type
```

## 16. Ctrl+C 处理

监听 `SIGINT`：

```ts
process.on("SIGINT", async () => {
  await saveProgress();
  process.stdout.write("\nSession saved.\n");
  process.exit(0);
});
```

如果正在逐字输出，第一版可以直接中断并保存当前段开始前或当前已更新的 offset。更严谨的做法是输出完成后再更新 offset。

推荐第一版策略：

- 只有整段输出完成后才推进 offset。
- 如果中途 `Ctrl+C`，保存上一次完整段落的 offset。

这样可以避免下次打开丢失未读内容。

## 17. 测试策略

第一版建议覆盖：

- 配置文件不存在时自动创建。
- 配置文件缺字段时自动补齐。
- `.txt` 和 `.md` 文件读取。
- 不支持扩展名时报错。
- chunk 按字符数切分。
- progress 保存和恢复。
- `/next`、`/speed`、`/clear`、`/quit`、`/exit` 命令解析。

可采用 Node.js 内置测试框架，并通过 `node --import tsx --test` 直接运行 TypeScript 测试文件：

```bash
npm run typecheck
npm test
```

或后续引入 Vitest。

## 18. 安全与边界

第一版不执行文档中的任何代码。

注意事项：

- 读取本地文件时只读取用户显式传入路径。
- 不访问网络。
- 不调用真实 AI。
- 不解析和执行 Markdown 中的 HTML 或脚本。
- 不在日志中输出真实文件路径，除非用户开启调试模式。

## 19. 后续扩展设计

### 19.1 输入源扩展

后续可新增：

- `docxReader`
- `epubReader`
- `pdfReader`
- `webNovelReader`

统一接口：

```ts
export interface SourceContent {
  id: string;
  displayName: string;
  content: string;
}

export async function readSource(source: string): Promise<SourceContent> {
  return {
    id,
    displayName,
    content
  };
}
```

### 19.2 主题扩展

后续可新增：

- `codex`
- `minimal`
- `build-log`

统一主题接口保持不变。

### 19.3 伪装强度扩展

`stealthLevel` 可扩展为：

```text
low
medium
high
```

第一版实现 `medium`，但保留字段。

## 20. 第一版开发顺序

推荐实现顺序：

1. 初始化 TypeScript Node.js CLI 包和 `bin` 命令。
2. 配置 `tsconfig.json`、`tsx`、`tsup` 和 npm scripts。
3. 实现配置文件创建和加载。
4. 实现本地文件读取。
5. 实现进度保存和恢复。
6. 实现 chunk 切分。
7. 实现随机逐字输出。
8. 实现 Claude 风格主题包装。
9. 实现输入循环。
10. 实现 `/next`、`/speed`、`/clear`、`/quit`、`/exit`。
11. 加入基础测试和类型检查。
12. 执行构建并本地 `npm link` 验证。

## 21. MVP 验证命令

开发完成后应能执行：

```bash
npm install
npm run typecheck
npm run build
npm link
docstream-ai ./samples/sample.txt
```

验证点：

- 能启动。
- 能显示伪装 AI CLI 界面。
- 输入普通文本后继续输出。
- `/next` 可继续输出。
- `/speed 20` 可调整速度。
- `/clear` 可清屏回到输入界面。
- `/quit` 和 `/exit` 可保存退出。
- 再次打开同一文件时自动续读。
