# AGENT.md — AI 开发规范

本文是本项目的统一开发规范。`AGENTS.md`、`CLAUDE.md` 只作为入口。动代码前先阅读本文和[项目维护主文档](docs/maintenance/README.md)，按第 8 节记录本轮改动。

## 0. 项目事实

- Kerala Results 是独立客户端脚手架。Expo SDK 58、React Native 0.88、React 19.3、TypeScript strict、Expo Router 文件路由。
- 统一使用 Node 24 或更新版本和 pnpm 12.18.0。使用 `pnpm install`、`pnpm add` 和 `pnpm exec`，维护 `pnpm-lock.yaml`，不产生 npm 或 Yarn 锁文件。
- 当前只保留四个 Tab 和一个详情占位页。首屏无需鉴权、网络请求或本地业务数据。开发和测试暂借测试网关，未接入具体接口。
- `app/` 存放路由，`src/components/` 存放复用组件，`src/theme.ts` 管理设计变量，`src/lib/` 放通用能力，`src/types/` 放通用类型。
- `src/api/client.ts` 是统一请求入口。业务端点按模块放在 `src/api/`，请求和响应 DTO 放在 `src/api/ts/`。跨页流程按需放在 `src/features/`。

## 1. 设计与接口依据

- 实现界面时以用户确认的设计稿、产品说明、本文和现有代码为依据，按此顺序处理视觉冲突。业务行为以已确认的需求为准。
- 有设计稿时先核对页面节点、字体、间距、颜色和素材，再对照实际渲染结果。素材落入 `assets/`，禁止硬编码临时资源地址。记录已核对的节点和剩余偏差。
- UI 还原与验收统一使用项目内 `.agents/skills/figma-ui-fidelity/SKILL.md`。提供 Figma 链接时按该 skill 读取目标 Frame DSL、记录 `design.json`/`render.json`、取得实际页面截图并运行 skill 内的 `scripts/check.py`；用户明确只验收时保持只读。
- 新增接口先核对本项目的接口契约。确认方法、路径、参数、业务码和响应类型后再接入。缺失的业务字段不得凭参考项目补造。

## 2. TypeScript 与 React Native

- 保持严格类型，外部输入从 `unknown` 收窄。业务代码使用 `@/` 别名，分组导入 React、React Native、Expo、第三方库和项目模块。
- 页面负责交互和状态处理，组件不直接发 HTTP 请求。端点函数只组装请求并调用 `request<T>`。成功码为字符串 `'0'`，业务失败与传输异常分开处理。取消请求保持静默。
- 页面局部状态优先用 React 内置 Hook，服务器状态按需使用共享 React Query 客户端。启动不因缺少网关地址而阻塞。
- 路由使用类型检查和 Expo Router 的导航 API。保留深链和浏览器刷新能力，Web 静态渲染期间避免直接访问浏览器全局对象。
- 样式使用 `StyleSheet.create`。可复用颜色、字号和间距由主题提供。Android 全屏 Modal 按实际覆盖范围处理状态栏、导航栏和安全区。

## 3. 格式化

2 空格、单引号、保留分号、行宽 120、LF 行尾。以项目 Prettier 与 ESLint 配置为准，避免无关的全仓格式化。移除临时日志、调试探针和一次性验证代码。

## 4. 命名

| 对象             | 约定                                            |
| ---------------- | ----------------------------------------------- |
| 路由页面         | kebab-case，保留 Expo Router 的特殊文件名       |
| 组件、类型、接口 | PascalCase，组件文件名与导出名一致              |
| 变量、函数、样式 | camelCase，使用可读名称                         |
| 布尔值、事件     | 优先使用 is / has / can 和 on 前缀              |
| 模块常量         | UPPER_SNAKE_CASE                                |
| 请求函数         | 单次 HTTP 请求使用 Api 后缀，DTO 按业务模块组织 |

## 5. Git 协作

- 仓库初始化 Git 后使用 `feature/*` 分支和 Conventional Commits。提交示例为 `fix(router): 修复详情页直接访问`。类型和范围见 `commitlint.config.js`，中文描述不超过 50 字。
- 每笔提交只包含本次改动，保留他人的工作。不要跳过校验钩子。未初始化 Git 时不自动建仓。
- 不提交 `node_modules/`、`.expo/`、`dist/`、生成的原生工程、本机环境文件、签名和密钥。

## 6. 验证与交付

- 基础检查运行 `pnpm typecheck`、`pnpm lint`、`pnpm format:check`。依赖变更另跑 `pnpm install --frozen-lockfile` 和 `pnpm peers check`。
- 影响启动、路由或构建时运行 `pnpm build:test:web`、`pnpm build:prod:web` 和 Android、iOS 的 Expo export。原生导出指定独立输出目录，避免清理已有 Web 包和 APK。
- 在浏览器验证首屏、标签切换、详情直达与刷新。请求层用受控服务覆盖环境选择、响应、超时和取消。涉及原生打包时验证 `pnpm build:test:local:android`。
- 分别说明静态检查、浏览器、模拟器、真机、真实网关和发布的验证范围。注明未完成项及具体原因。

## 7. 安全与交付边界

- 客户端和 `EXPO_PUBLIC_*` 变量只放公开配置，日志中不记录凭据或敏感输入。不得把开发网关设为预发或生产的默认值。
- vConsole 仅随本地 Android 测试 APK 启用。保留 Metro 和原生自动链接两处控制，避免调试模块进入其他包。
- 保持独立的应用标识和部署目标。EAS 构建会写版本并提交云任务，Pages 命令会发布文件。常规验证只在本机完成。

## 8. 维护文档

[项目维护主文档](docs/maintenance/README.md) 统一维护文件职责、修改边界、风险与变更历史。修改前先读相关源码和需求依据，记录目标、影响范围、验收方式和风险。完成后按实际路径补充变更、检查结果和遗留问题。普通问答无需新增记录。
