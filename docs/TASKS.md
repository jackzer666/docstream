# Docstream AI 任务步骤文档

## 1. 文档目的

本文档用于指导 Docstream AI 第一版 MVP 的开发执行。任务顺序基于 `docs/PRD.md` 和 `docs/TECH_DESIGN.md`，目标是先完成一个可本地安装、可在 macOS 终端中使用的 TypeScript Node.js CLI 工具。

## 2. MVP 交付目标

第一版完成后应支持：

- 命令名：`docstream-ai`
- 支持本地 `.txt` 和 `.md` 文件
- 支持类 Claude 风格 AI CLI 界面
- 支持普通输入继续下一段
- 支持 `/next`、`/speed`、`/clear`、`/quit`、`/exit`
- 支持随机逐字输出
- 支持中度伪装内容和颜色输出
- 支持自动保存并恢复每个文件的阅读进度
- 使用 TypeScript 开发，编译为 JavaScript 后支持本地 `npm link` 安装，并为后续 npm 发布做好结构准备

## 3. 开发阶段总览

建议按以下阶段推进：

1. 项目初始化
2. 配置系统
3. 文件读取
4. 进度系统
5. 内容分段
6. 终端输出引擎
7. Claude 风格主题
8. 交互循环与命令处理
9. 结束、异常和退出处理
10. 测试与本地验收
11. 文档和发布准备

## 4. 阶段一：项目初始化

### 4.1 创建 TypeScript Node.js 包结构

任务：

- [x] 创建 `package.json`
- [x] 设置 `"type": "module"`
- [x] 设置包名为 `docstream-ai`
- [x] 设置 Node.js 版本要求为 `>=20`
- [x] 创建 `bin/docstream-ai.js`
- [x] 创建 `src/` 目录
- [x] 创建 `tsconfig.json`
- [x] 创建 `tsup.config.ts` 或在 npm script 中配置 `tsup`
- [x] 创建基础模块文件

建议目录：

```text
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
  commands.ts
dist/
  cli.js
```

验收标准：

- [x] `npm run dev -- samples/sample.txt` 可以执行开发入口
- [x] `npm run build` 可以生成 `dist/cli.js`
- [x] `node bin/docstream-ai.js samples/sample.txt` 可以执行编译产物
- [x] CLI 入口包含 `#!/usr/bin/env node`
- [x] `package.json` 中声明 `bin.docstream-ai`

### 4.2 安装基础依赖

任务：

- [x] 安装 `commander`
- [x] 安装 `chalk`
- [x] 评估是否需要 `ora`：MVP 当前没有长耗时加载状态，暂不安装
- [x] 安装开发依赖 `typescript`
- [x] 安装开发依赖 `tsx`
- [x] 安装开发依赖 `tsup`
- [x] 安装开发依赖 `@types/node`

建议优先：

```bash
npm install commander chalk
npm install -D typescript tsx tsup @types/node
```

验收标准：

- [x] 可以解析基础命令参数
- [x] 可以输出带颜色的文本
- [x] 可以执行 `npm run typecheck`
- [x] 可以执行 `npm run build`

## 5. 阶段二：配置系统

### 5.1 实现默认配置

任务：

- [x] 在 `src/storage/config.ts` 定义默认配置
- [x] 在 `src/core/types.ts` 定义 `DocstreamConfig` 类型
- [x] 配置路径固定为 `~/.config/docstream-ai/config.json`
- [x] 不存在时自动创建配置文件
- [x] 缺少字段时使用默认值补齐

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

验收标准：

- [x] 首次运行自动创建配置文件
- [x] 配置文件缺字段时运行不报错
- [x] JSON 损坏时能给出明确错误提示

### 5.2 运行时配置合并

任务：

- [x] 实现 `loadConfig()`
- [x] 返回完整配置对象
- [x] 暂不实现 CLI 参数覆盖配置

验收标准：

- [x] 所有模块只使用合并后的配置对象

## 6. 阶段三：文件读取

### 6.1 文件参数解析

任务：

- [x] 使用 `commander` 获取单个文件路径
- [x] 未传文件时显示帮助或错误
- [x] 多文件输入时提示第一版仅支持单文件

验收标准：

- [x] `docstream-ai novel.txt` 可识别目标文件
- [x] `docstream-ai` 能提示缺少文件

### 6.2 文件校验和读取

任务：

- [x] 在 `src/document/reader.ts` 实现文件存在校验
- [x] 校验目标必须是普通文件
- [x] 只允许 `.txt` 和 `.md`
- [x] 使用 UTF-8 读取全文

验收标准：

- [x] `.txt` 文件可读取
- [x] `.md` 文件可读取
- [x] 不支持的扩展名会报错
- [x] 文件不存在会报错

## 7. 阶段四：进度系统

### 7.1 进度文件初始化

任务：

- [x] 进度路径固定为 `~/.config/docstream-ai/progress.json`
- [x] 不存在时自动创建
- [x] 结构使用 `files` 对象

建议结构：

```json
{
  "files": {}
}
```

验收标准：

- [x] 首次运行自动创建进度文件
- [x] 进度文件可被正常读取

### 7.2 文件 ID 生成

任务：

- [x] 使用绝对路径生成文件 ID
- [x] 使用 SHA-256 哈希
- [x] 不基于文件内容生成 ID
- [x] 明确 offset 使用 JavaScript string index

验收标准：

- [x] 同一路径每次生成相同 ID
- [x] 不同路径生成不同 ID

### 7.3 保存和恢复 offset

任务：

- [x] 实现 `getProgress(fileId)`
- [x] 实现 `saveProgress(fileId, data)`
- [x] 每段输出完成后保存 offset
- [x] 启动时自动从 offset 继续

验收标准：

- [x] 退出后再次打开同一文件会自动续读
- [x] 每个文件进度互不影响

## 8. 阶段五：内容分段

### 8.1 基础 chunk 切分

任务：

- [x] 在 `src/document/chunker.ts` 实现 `getNextChunk(content, offset, config)`
- [x] 默认按 `chunkSize` 字符切分
- [x] 返回 `{ chunk, nextOffset, done }`

验收标准：

- [x] 每次输出约 1000 字
- [x] offset 能正确前进
- [x] 到达文件末尾时 `done` 为 true

### 8.2 句子边界优化

任务：

- [x] 在 chunkSize 附近查找断点
- [x] 支持 `。！？.!?` 和换行
- [x] 找不到断点时按固定长度截断

验收标准：

- [x] 大多数情况下不截断句子
- [x] 长段落没有断点时仍能正常输出

## 9. 阶段六：终端输出引擎

### 9.1 实现随机逐字输出

任务：

- [x] 在 `src/ui/streamer.ts` 实现 `streamText(text, config)`
- [x] 使用 `process.stdout.write()`
- [x] 每个字符使用随机延迟
- [x] 标点符号增加额外停顿

验收标准：

- [x] 输出不是一次性打印
- [x] 输出速度有随机变化
- [x] 中文标点和英文标点停顿明显

### 9.2 支持运行时速度调整

任务：

- [x] 允许命令处理器修改运行时 `speedMinMs` 和 `speedMaxMs`
- [x] `/speed` 调整会写回配置文件

验收标准：

- [x] `/speed 20` 后后续输出速度变化，并在下次启动时保留

## 10. 阶段七：Claude 风格主题

### 10.1 实现主题接口

任务：

- [x] 创建 `src/ui/theme/claude.ts`
- [x] 在 `src/core/types.ts` 定义主题接口
- [x] 实现 `renderHeader()`
- [x] 实现 `renderThinking()`
- [x] 实现 `decorateChunk()`
- [x] 实现 `renderProgress()`
- [x] 实现 `renderPrompt()`
- [x] 实现 `renderCompletion()`
- [x] 实现 `renderError()`

验收标准：

- [x] 主流程不直接拼接主题细节
- [x] 后续可以扩展其他主题

### 10.2 顶部界面

任务：

- [x] 显示 AI CLI 风格标题
- [x] 显示 `config.modelName`
- [x] 显示 `config.fakeFileName`
- [x] 不显示真实文件名
- [x] 如果显示进度，使用 `Context indexed: 42%` 这类伪装文案

验收标准：

- [x] 启动后界面看起来像 AI CLI
- [x] 真实文件名不会出现在头部

### 10.3 中度伪装内容

任务：

- [x] 输出前展示模拟思考
- [x] 随机插入英文警告或通知提示
- [x] 使用 Markdown 标题、列表、引用块
- [x] 使用代码块或伪日志块
- [x] 使用颜色区分不同内容
- [x] 不输出明确推理过程
- [x] 伪装内容中尽量避免使用容易误解为真实故障的 `Error`

验收标准：

- [x] 输出看起来不是单纯展示小说原文
- [x] 警告等信息有颜色区分
- [x] 正文仍可顺畅读

## 11. 阶段八：交互循环与命令处理

### 11.1 输入循环

任务：

- [x] 使用 `readline/promises` 实现输入循环
- [x] 普通文本输入触发下一段输出
- [x] 空输入可以按普通输入处理，继续下一段
- [x] 输入以 `/` 开头时进入命令处理

验收标准：

- [x] 用户每次输入后才继续输出
- [x] 普通文本不会影响文档读取逻辑

### 11.2 命令实现

任务：

- [x] `/next`：继续下一段
- [x] `/speed <value>`：调整当前会话速度
- [x] `/clear`：清屏并重绘头部
- [x] `/quit`：保存并退出
- [x] `/exit`：保存并退出
- [x] `/locale <locale>`：切换并保存界面语言

验收标准：

- [x] 所有第一版命令可用
- [x] 未知命令给出低调错误提示，并继续等待输入

## 12. 阶段九：结束、异常和退出处理

### 12.1 文件读完

任务：

- [x] offset 到达文件长度时显示伪装完成消息
- [x] 保存 offset 为文件长度
- [x] 保持在输入界面
- [x] 用户继续输入时不重复输出正文

验收标准：

- [x] 文件读完后不会崩溃
- [x] 文件读完后仍可 `/quit` 或 `/exit`

### 12.2 Ctrl+C 处理

任务：

- [x] 监听 `SIGINT`
- [x] 保存最近一次完整段落 offset
- [x] 输出低调保存提示
- [x] 正常退出进程

验收标准：

- [x] 按 `Ctrl+C` 不丢失已完成段落进度

### 12.3 错误处理

任务：

- [x] 文件错误用主题错误样式输出
- [x] 配置错误给出明确提示
- [x] 不输出完整堆栈
- [x] 保留后续增加 `--debug` 的空间

验收标准：

- [x] 常见错误可读、可定位
- [x] 错误输出仍符合 AI CLI 风格

## 13. 阶段十：测试与本地验收

### 13.1 单元测试

建议使用 Node.js 内置测试框架，并通过 `node --import tsx --test` 直接运行 TypeScript 测试文件：

```bash
npm run typecheck
npm test
```

任务：

- [x] 测试配置默认值合并
- [x] 测试配置文件自动创建
- [x] 测试 `.txt` 和 `.md` 文件读取
- [x] 测试不支持扩展名
- [x] 测试 chunk 切分
- [x] 测试进度保存和恢复
- [x] 测试命令解析

验收标准：

- [x] 核心纯函数和文件状态逻辑有测试覆盖
- [x] 测试不依赖真实用户目录，使用临时目录

### 13.2 手工验收

准备测试文件：

```text
samples/sample.txt
samples/sample.md
```

执行：

```bash
npm install
npm run typecheck
npm run build
npm link
docstream-ai ./samples/sample.txt
```

检查：

- [ ] 启动界面正常
- [ ] 普通输入能继续输出
- [ ] `/next` 能继续输出
- [ ] `/speed 20` 能调整速度
- [ ] `/clear` 能清屏回到界面
- [ ] `/quit` 能保存退出
- [ ] `/exit` 能保存退出
- [ ] 再次打开能自动续读
- [ ] 文件读完后显示完成消息并停留输入界面

## 14. 阶段十一：文档和发布准备

### 14.1 README

任务：

- [ ] 编写项目简介
- [ ] 编写安装方式
- [ ] 编写基础使用示例
- [ ] 说明支持文件类型
- [ ] 说明配置文件路径
- [ ] 说明进度文件路径
- [ ] 说明命令列表

验收标准：

- [ ] 新用户能根据 README 完成本地运行

### 14.2 npm 发布准备

任务：

- [ ] 确认 `package.json` 元信息
- [ ] 确认 `bin` 路径正确
- [ ] 确认 `dist/` 由 `npm run build` 生成
- [ ] 确认入口文件有执行权限
- [ ] 添加 `.npmignore` 或检查发布文件列表
- [ ] 执行 `npm pack --dry-run`

验收标准：

- [ ] npm 包内容只包含必要文件
- [ ] 全局安装后可运行 `docstream-ai`

## 15. 推荐实施顺序

建议不要一次性做完整 UI。优先跑通核心链路：

1. CLI 能启动并读取文件。
2. 能按 chunk 输出纯文本。
3. 能保存和恢复进度。
4. 能进入输入循环。
5. 再加入随机逐字效果。
6. 再加入主题和伪装内容。
7. 最后补齐命令、测试和 README。

这样可以尽早得到可运行版本，后续每一步都有明确可验证结果。

## 16. 第一版完成定义

当以下条件全部满足时，可以认为 MVP 完成：

- [ ] `docstream-ai <file>` 可正常启动
- [ ] 支持 `.txt` 和 `.md`
- [ ] 普通输入和 `/next` 都能继续输出
- [ ] 输出采用随机逐字效果
- [ ] 输出包含 Claude 风格中度伪装
- [ ] `/speed`、`/clear`、`/quit`、`/exit` 可用
- [ ] 自动保存并恢复每个文件进度
- [ ] 文件读完后显示伪装完成消息并留在输入界面
- [ ] macOS Terminal 或 iTerm2 手工验收通过
- [ ] README 可以指导本地安装和使用

## 17. 后续改造：终端提示语多语言支持

目标：

- 默认向用户显示英文提示语。
- 将用户可见文案与业务逻辑分离，为后续增加 `zh-CN` 等语言保留扩展点。
- 保持命令名称、配置键、文件扩展名和路径等技术标识不翻译。

### 17.1 建立本地化基础设施

任务：

- [x] 新建 `src/i18n/`，包含 locale 类型、翻译器和语言包。
- [x] 创建完整的英文语言包 `en`，作为默认及回退语言。
- [x] 定义 `t(key, values)`，支持带参数的提示语插值。
- [x] 配置新增 `locale` 字段，默认值为 `en`。
- [x] locale 缺失或不受支持时安全回退到 `en`。

建议结构：

```text
src/
  i18n/
    index.ts
    types.ts
    en.ts
    zh-CN.ts
  errors.ts
```

### 17.2 统一错误与通知模型

任务：

- [x] 为用户可见的业务错误定义错误代码与参数，而不是直接抛出展示文本。
- [x] 使用 `AppError` 或等价结构传递错误代码和插值参数。
- [x] 在 CLI 或主题渲染层将错误代码翻译为当前 locale 的文本。
- [x] 命令通知统一通过翻译器生成，不再在 `cli.ts` 中直接拼接英文。
- [x] 保留底层系统错误的原始细节，仅在本地化提示中安全展示。

### 17.3 迁移现有用户可见文案

任务：

- [x] 迁移 `src/core/messages.ts` 中的 CLI 与文件读取提示。
- [x] 迁移 `src/commands.ts` 中 `/speed` 的格式、范围和参数错误提示。
- [x] 迁移 `config.ts`、`progress.ts`、`chunker.ts`、`streamer.ts` 与 JSON 工具中的校验错误。
- [x] 迁移 `src/app/command-handler.ts` 中的命令通知，例如速度保存、进度保存和未知命令。
- [x] 迁移 `src/ui/theme/claude.ts` 中的标题、进度、完成、错误、思考词和伪装词池。
- [x] 删除或收缩分散的提示语常量，确保每个用户可见文案只有一个语言包来源。

### 17.4 后续语言与配置入口

任务：

- [x] 增加 `zh-CN` 语言包时不修改命令、读取、配置或主题业务逻辑。
- [x] 暂不提供 `--locale <locale>`，当前以配置文件中的 locale 为准。
- [ ] 在 README 说明默认英文、支持的 locale 与配置方式。

验收标准：

- [x] 默认运行时所有用户可见提示均为英文。
- [x] 英文语言包覆盖 CLI、命令、主题、文件、配置、进度和校验错误。
- [x] 不支持的 locale 可安全回退到英文。
- [x] 增加第二种语言只需添加语言包与测试，不需修改业务逻辑。
- [ ] 测试覆盖翻译键完整性、参数插值、locale 回退和关键错误输出。
