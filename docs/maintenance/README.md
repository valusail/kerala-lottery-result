# 项目维护

## 文件职责

| 入口                                                                                                                 | 职责和修改边界                                                                                         |
| -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `app/_layout.tsx`、`app/(tabs)/_layout.tsx`                                                                          | 根 Stack、错误恢复、SafeArea、QueryClientProvider、四个 Tab 和独立详情页。保留 `(tabs)` 返回锚点。     |
| `app/+html.tsx`、`app/+not-found.tsx`                                                                                | Web 文档、滚动重置、页面标题和找不到页面时的返回入口。                                                 |
| `src/components/PlaceholderScreen.tsx`、`src/theme.ts`                                                               | 占位页文字、导航链接和基础视觉变量。首页点击文字打开详情，详情文字可回首页。                           |
| `src/api/client.ts`、`src/api/ts/common.ts`、`src/types/index.ts`                                                    | Axios 请求、网关响应归一化、公共类型。当前没有任何业务端点。                                           |
| `src/lib/query-client.ts`                                                                                            | 共享查询客户端，30 秒内数据保持新鲜，失败默认重试一次，窗口聚焦不自动请求。                            |
| `metro.config.js`、`scripts/metro-gateway-proxy.js`                                                                  | 本机 Web 开发同源代理。只接收回环地址访问，只转发约定请求头。静态站点和原生客户端直连网关。            |
| `.env.development`、`eas.json`、`app.config.js`                                                                      | 分环境的公开配置和 Web 部署前缀。开发和 test 共用临时网关，pre 和 prod 无默认网关。                    |
| `scripts/run-expo.sh`、`scripts/build-web.sh`、`scripts/build-test-local-android.sh`、`scripts/deploy-pages-test.sh` | 版本更新、原生云构建、Web 静态导出、本地 APK 和独立的测试站点发布。命令见[项目说明](../../README.md)。 |
| `react-native.config.js`、`src/components/VConsoleStub.tsx`、`patches/`                                              | 与 Metro、pnpm 工作区共同控制 Android 调试模块的 JS 解析和原生自动链接。升级 vConsole 时需复核补丁。   |

## 注意事项

- Web 启动白屏先看首页和实际入口脚本各自的 HTTP 状态，再查看 Chrome 控制台。仅有 HTML 200 无法证明脚本正常。保持 React 与 React DOM 精确同版。
- `EXPO_PUBLIC_API_BASE_URL` 只在调用请求时校验，缺失时抛出配置异常。测试网关不提供本项目业务契约。启用正式接口前需要确认地址、请求头、响应结构及静态 Web 跨域策略。
- `pnpm build:test:local:android` 会生成 `android/` 并重新生成自动链接和 release bundle。默认 Android 与 iOS 导出、Web 构建和 EAS 配置均关闭 vConsole。
- 当前原生包标识为开发占位值，本地 APK 使用 Android Debug 证书。正式发布前需确认应用标识、签名、EAS 项目及环境网关。不要把其他项目的部署目标直接复制到这里。

## 维护记录

### 2026-12-23 修复 Web 白屏并重整脚手架

**目标与风险**  
保留原有五个页面入口，移除旧业务，按参考工程统一通用配置。实施前核对旧业务目录和文件依赖，在项目外备份并逐文件校验。重点检查 Web 依赖版本、环境隔离和原生调试模块的打包范围。

**实际改动**

- `package.json` 和 `pnpm-lock.yaml` 显式加入 `react-native-web` 与 `react-dom@19.3.0`，修复入口脚本找不到 `react-native-web/dist/index` 和传递依赖解析到 `react-dom@19.3.1` 的冲突。Metro 原生配置与 React Native 同为 0.88.1。
- `app/(tabs)/` 和 `app/draw-detail.tsx` 改为 `test-*` 占位页。清理旧业务组件、数据、Hook、采集模块、服务端样本、解析脚本和分析文档。同级项目不在本次修改范围内。
- 增加上表列出的请求、路由、环境和构建能力。`AGENT.md` 统一开发规范，`AGENTS.md` 与 `CLAUDE.md` 转发到同一入口。补齐 Node、格式化、代码检查、提交校验和本机文件忽略配置。

**验证结果**

- 冻结锁安装、pnpm 同级依赖检查、TypeScript、ESLint、Prettier、提交消息样例和 Shell 语法检查通过。
- 本机 Chrome 访问 8082，HTML 和入口脚本均为 200。原标签刷新可见首页，自动化输入超时。独立标签验证四个标签切换、五页直达和刷新、详情返回通过，未见控制台错误。
- 受控本机 HTTP 服务配合 Axios 覆盖两套响应格式、错误分类、主动取消、10 秒超时及代理请求头隔离，未连接真实网关。
- test、prod Web 静态导出与 Android、iOS Expo 导出通过。检查五页的正文与资源路径。终端中预置测试网关后执行生产构建，确认脚本选择生产配置，产物未发现测试网关地址。默认原生导出与生产 Web 均未发现实际 vConsole 模块。
- EAS 配置解析覆盖三个环境、两种平台。版本更新在临时副本中验证，Pages 缺少目标时按预期退出。实际项目版本保留 0.1.0，未提交云构建或执行部署。
- 本地 `dist/keralaLotteryTest.apk` 构建和签名校验通过。Android 17 API 37 模拟器安装后验证冷启动、四个标签切换、详情往返、`keralaresults://draw-detail` 及打开 vConsole 面板。未验证真机和 iOS 运行时。

**待跟进**  
`pnpm exec expo install --check` 提示 Expo、expo-linking、expo-router、React Native 和 react-native-screens 有更新建议。按本次工程基线保留 React Native 0.88.1 和现有 SDK 58 版本范围，升级时与参考工程一起回归。Gradle 9.4.1 构建通过，日志含面向 Gradle 10 的弃用提示。
