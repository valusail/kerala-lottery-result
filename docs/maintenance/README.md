# 项目维护

## 文件职责

| 入口                                                                                                                                             | 职责和修改边界                                                                                                                             |
| ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `app/_layout.tsx`、`app/(tabs)/_layout.tsx`                                                                                                      | 根 Stack、错误恢复、SafeArea、QueryClientProvider、ToastHost、四个 Tab（自定义 TabBar 渲染）和独立详情页。保留 `(tabs)` 返回锚点。         |
| `app/+html.tsx`、`app/+not-found.tsx`                                                                                                            | Web 文档、滚动重置、页面标题和找不到页面时的返回入口。                                                                                     |
| `app/(tabs)/index.tsx`、`check.tsx`、`history.tsx`、`settings.tsx`                                                                               | 首页（今日开奖 + Explore）、号码核验、彩种中心、设置。数据全部走 React Query 实时请求，无写死业务数据。                                    |
| `app/draw-detail.tsx`、`app/lottery-history.tsx`                                                                                                 | 开奖详情（奖级卡 + Find your number 本地过滤 + 来源追溯 + 官方核验）与单彩种历史。                                                         |
| `src/components/TabBar.tsx`、`PageHeader.tsx`、`LotteryCard.tsx`、`StatusBadge.tsx`                                                              | 四个 tab 公用的底部标签栏、顶部 Logo 头、开奖卡片、结果状态标签（文案随 A4 状态枚举定稿调整）。                                            |
| `src/components/Popup.tsx`、`src/lib/toast.tsx`、`Skeleton.tsx`、`EmptyState.tsx`、`FilterChips.tsx`、`DateRangePicker.tsx`、`PrizeTierCard.tsx` | 通用弹框（移植 remittance）、全局 Toast 单例（Toast.show/loading/hide）、骨架屏、空态/错误态、筛选 chips、日历区间选择、奖级卡与号码搜索。 |
| `src/components/PlaceholderScreen.tsx`、`src/theme.ts`                                                                                           | 占位页（现由 ErrorBoundary 使用）和全部设计变量（色值/字号/圆角/间距取自 Figma DSL 节点 22:174）。                                         |
| `src/assets/images.ts`                                                                                                                           | 图片资源唯一出口（require 常量枚举，按功能命名）。切换图片只改此文件，页面不动。素材在 `assets/images/`。                                  |
| `src/api/client.ts`、`src/api/ts/common.ts`、`src/types/index.ts`                                                                                | Axios 请求、网关响应归一化、公共类型。                                                                                                     |
| `src/api/ts/result.ts`、`src/api/results.ts`                                                                                                     | 结果业务 DTO（ResultStatus 六态）与端点函数（lotteries/results/detail/source/ticket-check）。                                              |
| `src/hooks/useLotteries.ts`、`useResults.ts`、`useResultDetail.ts`                                                                               | 服务端状态查询/核验 mutation，staleTime 分层（30min/60s/5min/10min）。                                                                     |
| `src/lib/query-client.ts`                                                                                                                        | 共享查询客户端，30 秒内数据保持新鲜，失败默认重试一次，窗口聚焦不自动请求。                                                                |
| `src/utils/format.ts`                                                                                                                            | 日期（Asia/Kolkata、DD/MM/YYYY 展示）、印度数字金额、星期、号码标准化等纯函数。                                                            |
| `metro.config.js`、`scripts/metro-gateway-proxy.js`                                                                                              | 本机 Web 开发同源代理。只接收回环地址访问，只转发约定请求头。静态站点和原生客户端直连网关。                                                |
| `.env.development`、`eas.json`、`app.config.js`                                                                                                  | 分环境的公开配置和 Web 部署前缀。开发和 test 共用临时网关，pre 和 prod 无默认网关。                                                        |
| `scripts/run-expo.sh`、`scripts/build-web.sh`、`scripts/build-test-local-android.sh`、`scripts/deploy-pages-test.sh`                             | 版本更新、原生云构建、Web 静态导出、本地 APK 和独立的测试站点发布。命令见[项目说明](../../README.md)。                                     |
| `react-native.config.js`、`src/components/VConsoleStub.tsx`、`patches/`                                                                          | 与 Metro、pnpm 工作区共同控制 Android 调试模块的 JS 解析和原生自动链接。升级 vConsole 时需复核补丁。                                       |

## 注意事项

- Web 启动白屏先看首页和实际入口脚本各自的 HTTP 状态，再查看 Chrome 控制台。仅有 HTML 200 无法证明脚本正常。保持 React 与 React DOM 精确同版。
- Web SSR（static output）会把 `ScrollView.refreshControl` 的**纯对象**形式当组件渲染并报 "Element type is invalid"；必须传 `RefreshControl` 元素。
- `EXPO_PUBLIC_API_BASE_URL` 只在调用请求时校验，缺失时抛出配置异常。测试网关对 `/api/v1/*` 返回 401，属于环境限制，UI 应落入错误/空态而非白屏。
- `pnpm build:test:local:android` 会生成 `android/` 并重新生成自动链接和 release bundle。默认 Android 与 iOS 导出、Web 构建和 EAS 配置均关闭 vConsole。
- 当前原生包标识为开发占位值，本地 APK 使用 Android Debug 证书。正式发布前需确认应用标识、签名、EAS 项目及环境网关。不要把其他项目的部署目标直接复制到这里。

## 维护记录

### 2026-12-28 首版页面开发（类型/公共组件/四 tab 与详情页，全量实时数据）

**目标与风险**
在既有脚手架上完成定稿级页面：先定义数据类型与 API 层，再抽公共组件，最后做页面。业务数据全部实时请求（React Query），无写死数据。风险：测试网关对 /api/v1/* 无授权（401），无法在本地验证真实数据流，只能验证 UI 骨架与错误/空态分支。

**实际改动**

- 类型与 API：`src/api/ts/result.ts`（ResultStatus 六态 DTO，A4 未定前按技术方案定义）、`src/api/results.ts`（lotteries/results/detail/source/ticket-check 端点）、`src/hooks/useLotteries.ts`、`useResults.ts`、`useResultDetail.ts`（详情 5min / 来源 10min staleTime，核验走 mutation 不写详情缓存）。
- 公共组件：`TabBar`（四 tab 图标+文字，选中=品牌绿）、`PageHeader`（Logo+语言胶囊）、`Popup`（移植 remittance，遮罩 fade + 底部 slide + 键盘避让）、`src/lib/toast.tsx`（全局单例 Toast.show/loading/hide + ToastHost）、`Skeleton`、`EmptyState`（含 ErrorState 重试）、`FilterChips`、`DateRangePicker`（Popup 内日历+年选择）、`PrizeTierCard`（奖级卡+号码网格+Find your number 本地过滤）、`LotteryCard`（卡片+彩种徽章，色值取 DSL 金色 #FBC64E）、`StatusBadge`（六态映射表）。
- 图片资源：`src/assets/images.ts` 为唯一 require 出口，按功能命名（logo/tab-_/ic-_），Figma REST 导出 3x PNG；tab 灰绿双态各一套。
- 页面：`(tabs)/index` 今日开奖+Explore 两列卡、`check` 单号核验+日期+Select Draw（OCR 相机按 P1 占位提示）、`history` 彩种中心 Weekly/Bumper、`settings` Draw alerts+Appearance(AsyncStorage 持久化)+官方链接+隐私说明；`draw-detail` 奖级+Find your number+来源折叠+官方核验；`lottery-history` 单彩种历史。根布局挂 ToastHost，新增 lottery-history 路由。
- `src/theme.ts` 全部色值/字号/圆角/间距按 Figma DSL 统计值重写。

**验证结果**

- pnpm typecheck / lint / format:check 全绿。
- 本机 8082 Web：/ /check /history /settings /draw-detail /lottery-history 均 200；首页、Search、Lotteries、Settings 四 tab 与详情、历史页截图渲染正常；测试网关 401 时各页正确落入空态/错误态（非白屏）。
- 踩坑修复：`refreshControl` 传纯对象在 Web SSR 下被当组件渲染触发 "Element type is invalid"，改回 `RefreshControl` 元素形式后 /history 恢复 200（已在注意事项登记）。

**待跟进**
A4 状态枚举（Full/Flash 与后端六态映射）定稿后更新 StatusBadge 文案与筛选 chips；正式接口联调后回填真实数据路径；OCR 相机、Draw alerts 推送（FCM/APNs）、深色模式 token 映射待后续。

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
