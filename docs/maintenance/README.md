# 项目维护

### 2026-12-30 修复单彩种历史页 pill 文字 Android 下沉

**目标与风险**

用户反馈合并后 lottery-history 页「1st Prize」徽章与「Copy」胶囊内文字垂直偏下，与设计稿 40:3993 不一致。排查各分支样式常量一致（`feature_release`/`scf` 分支 diff 为空），根因是 Android 字体度量：项目既定口径为「固定高 24 pill 内垂直居中须关 `includeFontPadding`」（`TodayDrawCard.tsx:213`、`PrizeTierCard.tsx:427` 注释同款），lottery-history 两个 pill 文字漏加。

**实际改动**

- `app/lottery-history.tsx`：`trophyPillText`、`copyPillText` 增加 `includeFontPadding: false`（仅 Android 生效，Web 忽略），与 `TodayDrawCard`/`PrizeTierCard` 既有口径对齐。
- `app/lottery-history.tsx` 金色概览卡：按 40:4080 DSL 原始字段补 `lineHeight`（kicker 14 / 金额 14 / 时间 11 / 票价 14，金额 fs20 而 lineHeight 仅 14，不能按文字框高 20 估），并加 `includeFontPadding: false`；两列挂 `goldCol`（46 高 + space-between），左列 kicker 顶/金额 底、右列 时间 顶/票价 底，与设计稿内容区 17..63 逐字段对齐（此前无显式行高，Web 上 20 号字 normal 行高 ~24 把列撑高、金额溢出内容区贴卡底）。
- `app/(tabs)/history.tsx`：Lotteries 标签「Draws today」绿胶囊 `todayText` 与灰时间胶囊 `timeText` 增加 `includeFontPadding: false`（用户红框圈出 DL 卡同症状；`weekBadgeText` 本就有该属性，按个例漏修）。

**验证结果**

- `pnpm typecheck` 通过；`pnpm lint` 仅 2 个既有 warning（均在 `LanguageBubble.tsx`，与本次无关）。
- Web 8096 实测（DHANALEKSHMI，84 Draws 有开奖数据）：金色卡四文字 80 高卡内 `1st Prize top=17`、`₹1 Crore bottom=63`、`3:00 PM IST top=17`、`Ticket ₹50 bottom=63`，与 40:4080 内容区 17..63 逐字段吻合；Lotteries「Draws today」胶囊 `topGap=7/bottomGap=7` 居中；结果卡 1st Prize / Copy pill `topGap=5/bottomGap=5` 对称。
- Android 端：`includeFontPadding` 为 Android 专有度量，Web 忽略，浏览器无法实质验证该属性效果；按用户口径本轮不打包 APK，装机截图复核留待需要时执行。
- 用户 Android 截图中仅首卡（BT-86）pill 文字贴底、后续卡片居中；若装机复核仍偏，需按「首卡数据态布局差异」排查。

**遗留问题**

- Android 装机截图复核未执行（用户口径先不打包 APK）；金色概览卡与 Lotteries 胶囊文字是否随修复居中待装机确认。

### 2026-12-30 `/lottery-history` 概览卡使用最新开奖结果

**目标与风险**

`/lottery-history` 顶部金色概览卡的一等奖金额此前直接读取 `/lotteries` 彩种配置，页面历史列表虽然已经请求 `/api/v1/draws`，但最新开奖结果不会覆盖概览金额。这样当最新开奖的一等奖金额变化时，概览卡会继续显示旧配置。开奖时间和票价不属于 `/api/v1/draws` 的 `items` DTO，不能从该响应补造。

**实际改动**

- `app/lottery-history.tsx`：概览卡使用历史查询 `items[0]` 映射出的 `latest.firstPrize`，保证金额来自 `/api/v1/draws` 第一条数据的 `firstPrizes[0].amount`。开奖时间和票价均只读取 `latest`，接口缺少字段时保留标题并显示 `-` 占位符。
- `src/api/lotteries.ts`、`src/api/results.ts`、`src/hooks/useLotteries.ts`、`app/(tabs)/history.tsx`：历史彩种目录按接口文档传 `includeHistory=true`，查询缓存键同时区分历史目录和默认目录。
- `src/api/ts/api.ts`、`src/api/ts/result.ts`、`src/api/mock.ts`：彩票响应 DTO 对齐 API 1.7.0，移除旧的独立译名字段并加入可为空的 `drawMonth`。

**验证结果**

- `pnpm typecheck`、`pnpm lint` 和 `pnpm format:check` 通过。
- 使用测试网关请求 `GET /api/v1/draws?gameKey=BHAGYATHARA&statusGroup=FULL&includeFirstPrizes=true&page=1&pageSize=5`，确认第一条 `BT-86` 的 `firstPrizes[0].amount` 为 `10000000.00`，概览金额由 `latest.firstPrize` 读取。
- 额外请求 `gameKey=XMASNEWYEARBUMPER`，确认第一条 `BR-107` 的一等奖金额为 `200000000.00`，而 `/lotteries` 配置为 `250000000.00`，证明概览卡已使用开奖结果而不是配置金额。

**遗留问题**

- `/api/v1/draws` 第一条数据的 `scheduledAt` 为 `null`，因此概览卡右上角显示 `-`。`/draws` 响应不包含票价，因此票价显示为 `Ticket -`。真实设备和生产环境未在本轮验证。

### 2026-12-30 首页摘要响应缺少一等奖数组

**目标与风险**

测试网关的 `/api/v1/home` 会在首页 `today` 和 `recent` 摘要中省略 `firstPrizes`。首页将摘要交给结果适配器时，直接读取缺失数组的第一个元素会使 `HomeScreen` 崩溃。

**实际改动**

- `src/api/ts/api.ts`：将 `DrawResponse.firstPrizes` 标记为可选，记录首页和列表摘要允许省略该字段。
- `src/api/results.ts`：映射结果摘要前把缺失或非数组的 `firstPrizes` 归一为空数组，并使用归一后的长度计算完整度。

**验证结果**

- 直接请求测试网关 `GET /api/v1/home`，确认 HTTP 200、业务码 `0000`，`today` 和 `recent` 的 draw 对象均未返回 `firstPrizes`。
- `pnpm typecheck`、`pnpm lint` 和 `pnpm format:check` 通过。
- `pnpm build:test:web` 通过，13 个静态路由成功导出。

**遗留问题**

- 本轮未验证真实 Android/iOS 设备和生产网关。

### 2026-12-30 单彩种历史页滚动体验对齐 orders

**目标与风险**

单彩种历史页的刷新动画和底部加载反馈需要与 remittance-app orders 页使用相同的滚动视口结构。页面头部坐标、刷新指示器裁剪和图片渲染方式会直接影响下拉跟手效果。

**实际改动**

- `src/components/PullRefreshIndicator.tsx`、`src/components/RefreshScrollView.tsx`：使用 Kerala Results 主色系绘制清晰的矢量下拉刷新指示器，恢复根节点 `flex: 1`，移除会裁剪负位移刷新图标的 `overflow: hidden`。
- `src/components/GlobalLoading.tsx`、`app/lottery-history.tsx`：首次结果请求使用全屏居中的加载层。下拉刷新继续使用滚动容器顶部指示器，触底加载下一页继续使用列表底部的小型指示器。
- `app/lottery-history.tsx`：将 `PageNavBar` 改为绝对定位覆盖层，滚动视口使用 `marginTop` 和 Web `paddingTop` 对齐 orders 的 toolbar 结构，并传入 `scrollOffset`。底部加载指示器改为居中显示和 `marginVertical: 8`。
- `src/api/ts/result.ts`、`src/api/results.ts`、`app/lottery-history.tsx`：单彩种历史查询固定传 `statusGroup=FULL` 与 `includeFirstPrizes=true`，每页继续请求 5 条。
- `scripts/build-test-local-android.sh`：测试 APK 改为使用测试网关并设置 `EXPO_PUBLIC_USE_MOCK=0`。

**验证结果**

- `pnpm typecheck`、`pnpm lint`、`pnpm format:check` 通过。
- `pnpm build:test:web` 通过，13 个静态路由成功导出。
- `pnpm build:test:local:android` 通过，生成 `dist/keralaLotteryTest.apk`。
- CUA Web 受控浏览器确认 `/lottery-history?code=AKSHAYA&from=history` 使用覆盖式顶部导航，触底后仍能追加下一页，滚动视口和列表内容没有出现布局错误。
- Android 模拟器 `Medium_Phone_API_37.0` 已安装最新 APK。设备上使用 `BT` 彩种页加载真实历史卡片，执行下拉手势时抓到刷新图标位于顶部内容区并跟随下拉，列表和页头没有被裁剪。`AKSHAYA` 在当前测试网关返回 0 条数据，因此该参数只验证了空状态。
- 测试网关 curl 验证 `gameKey=BHAGYATHARA&statusGroup=FULL&includeFirstPrizes=true&pageSize=5` 返回完整开奖结果。
- 最新 Android APK 使用真实测试网关加载 `BHAGYATHARA`，设备截图确认主色系矢量刷新图标清晰、尺寸收敛在刷新窗口内。

**遗留问题**

- 尚未在 Android 设备上通过真实网关的长列表完整触发下一页底部加载指示器。
- 真实设备和生产发布仍需单独验证。

### 2026-12-30 历史列表公共刷新与分页加载

**目标与风险**

将单彩种历史页和彩种中心统一到可配置的刷新滚动容器。单彩种历史需要按 `/draws` 分页追加，彩种中心继续使用一次返回全量配置的 `/lotteries` 接口。分页请求、刷新重置和触底重复触发会影响历史卡片的完整性与请求并发状态。

**实际改动**

- `src/components/RefreshScrollView.tsx`：新增必填的 `enablePullToRefresh` 与 `enableLoadMore` 外层开关。原生和 Web 下拉手势、触底检测分别受开关控制。
- `src/hooks/useResults.ts`、`src/api/results.ts`、`src/api/ts/result.ts`：结果查询改为 `useInfiniteQuery`，按 1-based 页码请求并合并去重结果，保留 `page`、`pageSize` 和 `total` 元数据。刷新会重置并重新请求第一页。
- `app/lottery-history.tsx`：改用 `RefreshScrollView`，开启下拉刷新和上拉加载，每页请求 5 条结果，增加触底分页、加载中指示器和下一页失败重试。
- `app/(tabs)/history.tsx`：显式开启下拉刷新并关闭上拉加载，保持 `/lotteries` 全量配置行为。

**验证结果**

- `pnpm typecheck` 通过。
- `pnpm lint` 通过。
- `pnpm format:check` 通过。
- `pnpm build:test:web` 通过，13 个静态路由成功导出。
- `pnpm build:test:local:android` 通过，生成 `dist/keralaLotteryTest.apk`。
- CUA Web 受控浏览器打开 `/lottery-history?code=AKSHAYA&from=history`，首屏显示 5 条结果，滚动接近底部后可以追加下一页。打开 `/history` 后触底滚动保持全量彩种列表，没有触发追加页。

**遗留问题**

- 尚未在受控浏览器中模拟下一页网络失败并验证底部 Retry 文案。
- 当前没有连接 Android 设备，未完成原生下拉手势和触底加载手势验证。
- 真实网关分页数据、真实设备和生产发布仍需单独验证。

### 2026-12-30 Apifox v1.6 接口接入与四语切换

**目标与风险**

按照 `/Users/a1234/Downloads/apifox.json` 接入 Kerala Lottery mobile API v1.6，并使用用户提供的测试网关 `https://test-lt-gw.dream22.dev`。接口字段、业务码和结果可用性会影响首页、历史、详情和查票流程。真实 OCR、真实设备和生产环境仍需单独验证。

**实际改动**

- `src/api/client.ts` 统一处理请求地址、`Accept-Language`、Apifox `{ code, success, msg, data }` envelope、业务错误、HTTP 错误、超时、取消、请求追踪信息和 multipart 上传。
- `src/api/` 和 `src/api/ts/` 新增 config、home、lotteries、draws、results 和 tickets/recognize 端点及 DTO。页面通过 hooks 使用接口，未直接发起 HTTP 请求。
- 刷新逻辑参考 remittance-app 的 query client 模式。hooks 暴露 `refresh`，内部调用 `queryClient.invalidateQueries`，页面没有使用 `results.refetch()` 或其他 `.refetch()`。
- `src/i18n/en.ts`、`src/i18n/hi.ts`、`src/i18n/ta.ts` 和 `src/i18n/ml.ts` 分别维护 English、Hindi、Tamil 和 Malayalam 词条，组织方式参考 remittance-app。`src/i18n/index.tsx` 只负责资源注册、Provider 和语言切换。默认语言为 English，选择结果使用 AsyncStorage 持久化，并同步请求语言、查询缓存和 Web 文档语言。
- 首页、查票、历史、搜索、设置、详情和共享组件接入多语言。设置页使用 `/config` 返回的官方入口，查票页接入 `/tickets/recognize` 图片选择和识别结果回填。
- `.env.development` 和 `eas.json` 的 test profile 使用 `https://test-lt-gw.dream22.dev`，mock 只在 `EXPO_PUBLIC_USE_MOCK=1` 时启用。
- `app/_layout.tsx`、`app/+not-found.tsx` 和占位错误页的兜底文案也接入语言资源。

**验证结果**

- `pnpm typecheck`、`pnpm lint`、`pnpm format:check` 通过。
- `pnpm build:test:web` 通过，13 个静态路由导出到 `dist/web/test`。
- `pnpm build:test:local:android` 通过，生成 `dist/keralaLotteryTest.apk`，文件约 48 MB。
- 真实网关的 `/api/v1/config`、`/api/v1/home`、`/api/v1/lotteries`、`/api/v1/draws` 和 `/api/v1/draws/today` 使用 curl 返回 HTTP 200、业务码 `0000` 和 `success=true`。四个 `Accept-Language` 值 `en`、`hi`、`ta`、`ml` 均可发送并得到成功响应。当前网关对 `en`、`hi`、`ta` 返回英文消息，对 `ml` 返回 Malayalam 消息，客户端文案仍按本地资源切换。
- `rg` 复核未发现页面或 hooks 中的 `.refetch(` 调用，也未发现旧的 `test-rt-gw.dream22.dev` 配置。

**遗留问题**

- 尚未用真实照片验证 OCR 服务的识别成功、识别失败和异常网络流程。
- 尚未在 Android 或 iOS 真机验证本轮接口、语言切换和图片上传，也未执行生产发布验证。
- 真实网关当前首页的 `today` 可能为空，页面会按空数据状态展示，这是服务端数据状态，不使用 mock 结果替代。

### 2026-12-29 Android 吸顶分段栏点击修正

**目标与风险**

真机复核发现 history 上滑后分段栏可以显示，但点击事件被滚动手势层抢走。orders 在 Android 吸顶筛选栏使用 Gesture Handler 的 `Pressable`，普通 React Native `Pressable` 在同样的外置吸顶结构下无法稳定接收点击。

**实际改动**

- `app/(tabs)/history.tsx`：Android 分段按钮改用 `react-native-gesture-handler` 的 `Pressable`，iOS 和 Web 继续使用 React Native `Pressable`。页头、RefreshScrollView 和 Android 外置吸顶栏统一放进同一个 `GestureHandlerRootView`，吸顶外壳使用 `pointerEvents="box-none"`，由内部分段栏接收点击，文字层在 Android 关闭命中，保持与 orders 相同的事件穿透结构。

**验证结果**

- `pnpm typecheck`、`pnpm lint` 通过。
- 最新 APK 已安装到 CPH2719 真机。
- 真机上滑到吸顶状态后点击 Weekly 和 Bumper 均可切换，切换后的列表内容和吸顶选中态同步更新。

**遗留问题**

- 本轮继续沿用测试 APK 的 vConsole 浮动入口。iOS 真机吸顶点击仍需单独复核。

### 2026-12-29 真机 Bumper 分段栏文字裁切修正

**目标与风险**

在 CPH2719 真机复核 Bumper Draws。Android 字体实际宽度叠加分段按钮左右内边距后，`Bumper Draws(6)` 在 44px 分段栏内换成两行，第二行被裁切，页面看起来像 Bumper 数据没有完整展示。

**实际改动**

- `app/(tabs)/history.tsx`：分段按钮改为占满各自列宽，移除会压缩文字可用宽度的水平内边距，并给两个分段文案设置单行显示。

**验证结果**

- `pnpm typecheck`、`pnpm lint` 通过。
- `pnpm build:test:local:android` 成功。
- 最新 APK 已重新安装到 CPH2719 真机。Bumper 分段栏完整显示 `Bumper Draws(6)`，切换后 XN、SB、VB 等卡片正常展示，上滑后吸顶栏继续完整显示。

**遗留问题**

- 本轮继续沿用测试 APK 的 vConsole 浮动入口。iOS 真机字体布局仍需单独复核。

### 2026-12-29 `/history` 刷新容器与滚动层对齐 orders

**目标与风险**

复核用户反馈的两个问题。原 history 使用原生 `ScrollView + RefreshControl`，与 remittance-app orders 使用的 `RefreshScrollView` 不一致。Android 吸顶栏叠在带系统滚动条的滚动层上，导致滚动条被视觉切开。刷新指示器也以页面滚动视口为起点，位置和 orders 的下拉区域不同。

**实际改动**

- `src/components/RefreshScrollView.tsx`：移植 orders 使用的自定义刷新容器，包含 Gesture Handler 下拉手势、Reanimated 滚动状态、独立刷新指示器、`bounces={false}`、`overScrollMode="never"`、Web overscroll 限制和统一滚动事件。
- `app/(tabs)/history.tsx`：移除原生 `RefreshControl`，改用 `RefreshScrollView`，传入同一份 `scrollY` 和聚焦状态，并设置 `showsVerticalScrollIndicator={false}`。
- `app/(tabs)/history.tsx`：将 `PageHeader` 改为屏幕顶层覆盖层。Web 使用页头高度作为 sticky top，原生滚动视口使用页头高度作为 `marginTop`，使刷新指示器、滚动视口和吸顶栏使用与 orders 相同的坐标结构。
- `src/assets/images.ts`、`assets/images/home-refresh.png`：加入与 orders 刷新区域一致的 84×84 刷新图标资源。
- `package.json`、`pnpm-lock.yaml`：加入 `react-native-gesture-handler`、`react-native-reanimated` 和 `react-native-worklets`，用于复用 orders 的刷新手势和滚动动画能力。

**验证结果**

- `pnpm typecheck`、`pnpm lint`、`pnpm format:check` 通过。
- `pnpm build:test:web` 和 `pnpm build:test:local:android` 通过。
- Android APK 已安装到配对真机 `Android-2.local:42481`。真机下拉截图确认刷新图标位于公共页头下方，滚动到列表中部后 Weekly/Bumper 分段栏停在公共页头下方，右侧没有系统滚动条。
- 用户提供的 `172.19.0.1:45905` 端口本身显示 offline。通过设备主机名 `Android_SAKLA2T4.local:45905` 配对并连接到 `Android-2.local:42481`。

**遗留问题**

- 本轮完成 Android 真机验证。iOS 真机和 Web 下拉手势仍需分别验证原生手势差异。

### 2026-12-29 原型页面跳转与 Search 结果流程修正

**目标与风险**

按用户提供的《彩票结果App_高保真交互原型_V1.1.html》修正页面返回和核验后的页面流转。原实现把详情页返回固定到 `/draw-list`，从首页和单彩种历史进入详情后会丢失来源页面。Search 核验完成后原实现只显示 Toast，没有进入原型中的结果视图。路由栈调整需要保持来源页筛选、滚动位置和深链直达兜底，Search 结果需要继续区分完整结果与暂不可确认状态。

**实际改动**

- `app/(tabs)/index.tsx`、`app/(tabs)/history.tsx`、`app/draw-list.tsx`、`app/lottery-history.tsx`：详情和单彩种历史入口改用 `router.navigate`，并携带来源参数，确保返回时保留原页面实例、筛选条件和滚动位置。
- `app/draw-detail.tsx`、`app/draw-list.tsx`、`app/lottery-history.tsx`：恢复 `useCanGoBack()`。有导航栈时执行 `router.back()`，直接深链时分别兜底到 `/draw-list`、`/` 和 `/history`。
- `src/hooks/useRouteBack.ts`：对没有来源参数的 Android 深链注册系统返回键拦截，使用与页面返回按钮相同的 fallback，避免冷启动深链先回到错误的初始 Tab。
- `app/(tabs)/check.tsx`：新增内联核验结果视图。完整结果显示中奖或未命中，PENDING、PARTIAL、UNAVAILABLE、PARSE_FAILED 显示 `Unconfirmed`。`Check Another Ticket` 回到表单，`View Full Result` 进入详情，`Back to Home` 清除当前结果后回首页。完整票号作为单个 ticket 发送给核验接口。

**验证结果**

- `pnpm typecheck` 通过。
- `pnpm lint` 通过。
- `pnpm format:check` 通过。
- `pnpm build:test:web` 通过，13 个静态路由导出成功。
- `pnpm build:prod:web` 通过，13 个静态路由导出成功。
- CUA Web 受控浏览器验证：首页 Today's Draw → 详情 → 首页；首页 See all → `/draw-list` → 首页；Lotteries 彩种卡 → `/lottery-history` → `/history`；单彩种历史结果 → 详情 → 单彩种历史，页面 URL 和可见内容均符合预期。
- `pnpm build:test:local:android` 通过，生成 `dist/keralaLotteryTest.apk`，包含本地 mock 和本轮路由代码。
- Android 模拟器 `Medium_Phone_API_37.0` 已安装最新 APK 并执行原生点击和系统返回键验收：首页详情返回首页、Results 列表详情返回列表、Search 结果详情返回 Search 结果视图、彩种中心逐级返回，以及 `draw-detail`、`draw-list`、`lottery-history?code=BT` 三个冷启动深链 fallback 均通过。

**遗留问题**

- 当前 `adb devices` 只检测到本机 Android 模拟器，没有连接 Android/iOS 物理真机，因此仍未执行真机安装和点击验收。iOS 模拟器也未作为真机证据使用。
- 当前证据覆盖静态检查、Web 受控浏览器和 Android 原生 release 构建，不覆盖真实网关、真实设备系统返回键、状态栏/安全区和真实推送环境。连接真机后应安装 `dist/keralaLotteryTest.apk`，至少复核首页详情返回、Results 返回、彩种历史层级返回和 Search 结果详情返回。

### 2026-12-29 历史页搜索输入框聚焦样式修正

**目标与风险**

修正 `/lottery-history` 搜索框聚焦时浏览器默认高亮轮廓与设计不一致的问题。外层搜索卡片的 1px 浅灰描边属于页面设计，需要继续保留。改动范围限定在截图对应的 `Filter by date, draw or ticket` 输入框，避免影响其他页面输入行为。

**实际改动**

- `app/lottery-history.tsx`：为 `searchText` 增加 `outlineWidth: 0` 与透明 `outlineColor`，移除 Web 聚焦时的默认高亮轮廓，同时保留搜索卡片原有边框。

**验证结果**

- `pnpm exec prettier --check app/lottery-history.tsx` 通过。
- `pnpm exec eslint app/lottery-history.tsx` 通过。
- `pnpm typecheck` 通过。
- CUA Web 打开 `/lottery-history?code=SB` 并聚焦 `Filter draws`，输入元素计算样式为 `outlineWidth: 0px`、透明轮廓，截图中未再出现高亮边框，外层搜索卡片描边仍保留。

**遗留问题**

- 本轮仅验证 Web 受控浏览器，未在 Android/iOS 真机验证原生输入框的聚焦表现。

### 2026-12-29 Figma 40:3992 历史页横幅与图标还原

**目标与风险**

按用户提供的 Figma 节点 `40:3992` 复核 `/lottery-history?code=BT`。原页面的左对齐导航标题块宽度为 0，标题和副标题被裁掉，横幅继续引用项目内的旧尺寸素材，历史卡的奖杯、复制和右箭头也没有使用本轮提供的 SVG。复杂渐变与纹理区域直接采用用户提供的原始 PNG，Web 截图不覆盖原生系统状态栏和安全区。

**实际改动**

- `assets/images/history-gold-banner.png`：保存用户提供的 `Group 1000006430.png` 351×80 横幅原图。
- `assets/images/uploaded-trophy.svg`、`uploaded-copy.svg`、`uploaded-chevron-right-green.svg`：保存用户提供的三个 14×14 SVG。
- `src/components/UploadedHistoryIcons.tsx`：直接 `require` 三个上传 SVG。Web 使用打包后的 SVG URL 渲染 `<img>`，原生使用同一资源 URL 交给 `SvgUri`。
- `src/assets/images.ts`：历史页 `historyGoldBg` 改用用户提供的横幅原图。
- `app/lottery-history.tsx`：横幅切换为原图，历史卡三个图标切换为上传素材，内容区顶部间距调整为 14px，使原生安全区计入后横幅、搜索框和首卡分别落在设计稿的 103px、195px、251px。
- `src/components/PageNavBar.tsx`：左对齐标题块改为可伸展布局并从返回按钮右侧 14px 开始，恢复标题和副标题的可见性。
- `app/lottery-history.tsx`、`app/draw-detail.tsx`、`app/draw-list.tsx`：返回操作改为显式替换到各自的父级入口，避免深链或浏览器历史栈导致点击后停留在当前页面。
- `.figma-acceptance/2026-12-29-lottery-history-40-3992/`：新增设计核对、Web 实测、参考截图和 `check.py` 结果。

**验证结果**

- `pnpm typecheck`、`pnpm lint`、`pnpm format:check` 通过。
- `pnpm build:test:web` 通过，`/lottery-history` 静态路由导出成功。
- CUA Web 375×937 实测导航标题 x=50，横幅 351×80，横幅右侧文案 x=281.5，搜索行 351×44，历史卡 351×216.5，奖项块 329×88，三个上传 SVG 文件均以 14×14 URL 参与实际渲染，页面无 error/warn 日志。
- `.figma-acceptance/2026-12-29-lottery-history-40-3992/check-result.json` 经 `scripts/check.py` 判定 100 分。原生平台仍需真机复核状态栏和底部安全区。

**遗留问题**

- 设计稿原型使用静态 `Karunya Plus · KN-18 / Monday · 20 Draws` 和多张示例卡，`/lottery-history?code=BT` 继续按 DTO 和本地 BT mock 动态展示 `Bhagyathara · BT-85 / 1 Draws` 及当前可用结果数量，未擅自硬编码设计占位数据。
- 当前证据来自 Web 受控浏览器，未在 Android/iOS 真机验证系统状态栏、安全区和原生 SVG 渲染。

### 2026-12-29 `/history` 分类分段栏吸顶

**目标与风险**

参考 remittance-app 的 orders 页面，让彩种中心的 Weekly/Bumper 分类分段栏在标题区滚出后停留在页头，保持列表筛选入口可用。页面仍由 `PageHeader` 负责顶部安全区，吸顶层需要避开页头并覆盖滚动卡片，Android 额外依赖原生滚动事件同步位移。

**实际改动**

- `app/(tabs)/history.tsx`：将标题、副标题和分类分段栏拆成独立滚动节点。iOS 使用 `stickyHeaderIndices`，Web 使用 `position: sticky`，Android 使用 `NativeAnimated.attachNativeEvent` 驱动绝对定位的分段栏，并保留同高占位避免列表跳动。
- `app/(tabs)/history.tsx`：吸顶外壳铺满页面背景，分类卡继续保留原有 44px 高度、水平边距和交互状态。Android 吸顶层按实际 `PageHeader` 高度定位，避免覆盖公共页头。

**验证结果**

- `pnpm typecheck`、`pnpm lint`、`pnpm format:check` 和 `pnpm build:test:web` 通过。
- Web 受控浏览器滚动确认标题区离开视口后，分段栏停留在公共页头下方，列表卡片继续滚动。
- Android/iOS 真机滚动行为仍待复核。

**遗留问题**

- 本轮未重新打包 Android/iOS，也未在真机确认系统安全区、快速滚动和回顶过程中的吸顶帧表现。

### 2026-12-29 Figma 40:4150 卡片内容区修正

**目标与风险**

按用户提供的 Figma 节点 `40:4150` 复核 `/history` 首张彩种卡。节点外框是 351×170，卡片顶行 `40:4153` 的内容宽度是 331px。原实现外层带 1px 描边仍使用 10px `margin`，运行时内容区只有 329px，四周内容额外缩进 1px，并且内容区会溢出卡片高度。

**实际改动**

- `app/(tabs)/history.tsx`：将 `cardInfo` 的内缩从 10px 改为 9px，保留 150px 内容高度，使 351×170 卡片在计入 1px 描边后得到 331×150 的设计尺寸。卡片顺序、文案、状态胶囊、奖金额胶囊、票面价胶囊和底部信息行均保持原设计值。
- `.figma-acceptance/2026-12-29-fidelity/history-card-40-4150/`：新增节点级 `design.json`、`render.json`、截图和 `check-result.json`。

**验证结果**

- Web 375×812 实测卡片外框 351×170，信息区 331×150，顶行 331×24。
- `python3 .agents/skills/figma-ui-fidelity/scripts/check.py` 无设计差异，结果仅因 Web 未包含原生状态栏而标记 `unverified`。
- `pnpm typecheck`、`pnpm lint`、`pnpm format:check` 和 `pnpm build:test:web` 通过。

**遗留问题**

- 本轮仍未在 Android/iOS 真机验证原生安全区和系统导航栏，Web 截图不替代原生平台证据。

### 2026-12-29 使用用户上传的箭头素材

**目标与风险**

用户指出语言胶囊和卡片右侧没有使用其提供的箭头。两张 PNG 附件是带页面背景的截图裁片，不能直接作为透明图标使用。本轮改用用户提供的两个原始 SVG，保留路径、尺寸、描边颜色和圆角端点。

**实际改动**

- `assets/images/uploaded-arrow-down.svg`：保存用户提供的 14×14 语言下拉箭头。
- `assets/images/uploaded-arrow-right-muted.svg`：保存用户提供的 16×16 灰色右箭头。
- `src/components/UploadedArrows.tsx`：使用 `react-native-svg` 按 SVG 原始路径渲染两个箭头。
- `src/components/PageHeader.tsx`：语言胶囊切换到上传的下箭头。
- `app/(tabs)/settings.tsx`、`app/(tabs)/index.tsx`：官网、隐私和 See all 的灰色右箭头切换到上传的右箭头。

**验证结果**

- Expo Web Settings 截图确认语言下箭头、Official Kerala Lottery website 和 Privacy policy 右箭头均已使用新组件。
- `pnpm typecheck`、`pnpm lint`、`pnpm format:check` 通过。

**遗留问题**

- `View Details` 和详情页的绿色箭头仍保留各自设计稿颜色，因为用户上传的右箭头是灰色 `#5E6662`，直接替换会改变这些绿色操作链接的设计颜色。

### 2026-12-29 Figma 三屏几何复核

**目标与风险**

按 Figma 节点 `40:4138`、`40:3398` 和 `40:3790` 对彩种中心与设置页进行逐项复核。页面继续保留原生安全区由 `PageHeader` 和 `TabBar` 处理，Web 证据不代替 iOS/Android 状态栏验证。设计稿免责声明中的连写内容属于原始图层文案，本轮按设计稿保留。

**实际改动**

- `app/(tabs)/history.tsx`：分段控件外框调整为设计稿的 44px，高度变化后将卡片列表间距调整为 15px，使原生安全区下首张卡片坐标与 `40:4138` 对齐。
- `app/(tabs)/history.tsx`：本地 mock 路径复现 `40:4138` 的固定样例状态，前三张及后续 weekly 卡统一展示 `Bhagyathara / ഭാഗ്യതാര`，周一显示 `Draws today`；真实网关仍使用服务端彩种名称和 Asia/Kolkata 当日星期。
- `app/(tabs)/settings.tsx`：设置页卡片行的上下内边距调整为 11px，使白卡总高为设计稿的 56px，页头改用与 Figma 相同的 0/1/2 黑色阴影。保留 `40:3398` 的 System + Draw alerts 开启默认态、`40:3790` 的 Light + alerts 关闭交互态和设计稿原始免责声明文案。

**验证结果**

- Expo Web 375×812：`/history` 首张卡片在原生安全区补偿后为 351×170，分段容器为 351×44；`/settings` Draw alerts、官网和 Privacy 白卡为 351×56。
- 截图证据与核对清单存放在 `.figma-acceptance/2026-12-29-fidelity/`，并执行 `scripts/check.py` 汇总几何、文字、效果、素材和状态项。
- `pnpm typecheck`、`pnpm lint`、`pnpm format:check` 通过。

**遗留问题**

- 本轮使用 Web 受控浏览器截图，未在 Android/iOS 真机验证安全区、系统导航栏和原生开关动画。Figma 彩种中心是静态样例，Web 当前按 Asia/Kolkata 当日星期显示 `Draws today`，与设计截图的 Monday 样例状态可能不同。

### 2026-12-29 Figma 三屏数据与设置默认态对齐

**目标与风险**

按用户提供的 Figma 节点 `40:4138`、`40:3398` 和 `40:3790` 复核彩种中心与设置页。页面几何和设计变量已经在前序实现中对齐，本轮修正首屏可见的示例数据数量、顺序和设置初始态。mock 数据只用于本地开发和测试包，正式网关返回的数据仍由服务端配置决定。

**实际改动**

- `src/api/mock.ts`：将本地彩种 fixture 扩为 7 个 weekly 和 6 个 bumper，weekly 顺序调整为 BT、SS、DL、KN、SK、KR、SM，并补齐设计稿中使用的彩种名称、Malayalam 副名、奖金和票价示例。
- `app/(tabs)/settings.tsx`：默认设置状态对齐 `40:3398` 的 System + Draw alerts 开启，读取已保存的 `0`/`1` 时均正确恢复。Draw alerts 辅助文案按设计稿固定为 `Off`，保留开关交互和本地持久化。

**验证结果**

- `pnpm typecheck`、`pnpm lint`、`pnpm format:check` 通过。
- Expo Web `http://localhost:8081/history` 的可访问性树显示 `Weekly Draws(7)`、`Bumper Draws(6)`，首屏卡片依次为 BT、SS、DL，卡片结构与 Figma 节点一致。
- Expo Web `http://localhost:8081/settings` 显示 System 选中、Draw alerts 绿色开启、辅助文案 `Off`，官网与 Privacy 卡片和免责声明均正常渲染。

**遗留问题**

- 本轮只做 Web 受控浏览器验证，未重新打包或在 Android/iOS 真机验证状态栏、底部安全区和开关原生动画。

## 文件职责

| 入口                                                                                                                                              | 职责和修改边界                                                                                                                                                                                                            |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app/_layout.tsx`、`app/(tabs)/_layout.tsx`                                                                                                       | 根 Stack、错误恢复、SafeArea、QueryClientProvider、ToastHost、四个 Tab（自定义 TabBar 渲染）和独立详情页。保留 `(tabs)` 返回锚点。                                                                                        |
| `app/+html.tsx`、`app/+not-found.tsx`                                                                                                             | Web 文档、滚动重置、页面标题和找不到页面时的返回入口。                                                                                                                                                                    |
| `app/(tabs)/index.tsx`、`check.tsx`、`history.tsx`、`settings.tsx`                                                                                | 首页（今日开奖 + Explore）、号码核验、彩种中心、设置。数据全部走 React Query 实时请求，无写死业务数据。                                                                                                                   |
| `app/draw-detail.tsx`、`draw-list.tsx`、`lottery-history.tsx`                                                                                     | 开奖详情（奖级卡 + Find your number 本地过滤 + 来源追溯 + 官方核验）、Result 筛选列表（彩种 chips + 搜索 + 日期范围 + 状态 tabs + 双列卡网格）与单彩种历史。                                                              |
| `src/components/TabBar.tsx`、`PageHeader.tsx`、`PageNavBar.tsx`、`LotteryCard.tsx`、`StatusBadge.tsx`                                             | 四个 tab 公用的底部标签栏、顶部 Logo 头（含状态栏避让）、二级页顶部导航 `PageNavBar`（状态栏避让 + 44 高返回/标题/副标题/右侧插槽，`align` 控制标题居中或左对齐）、开奖卡片、结果状态标签（文案随 A4 状态枚举定稿调整）。 |
| `src/components/Popup.tsx`、`src/lib/toast.tsx`、`Skeleton.tsx`、`EmptyState.tsx`、`FilterChips.tsx`、`TimeFilterPicker.tsx`、`PrizeTierCard.tsx` | 通用弹框（移植 remittance）、全局 Toast 单例（Toast.show/loading/hide）、骨架屏、空态/错误态、筛选 chips、时间筛选单月日历弹框（45:1037 日视图 + 45:1708 年月手风琴视图）、奖级卡与号码搜索。                             |
| `src/components/PlaceholderScreen.tsx`、`src/theme.ts`                                                                                            | 占位页（现由 ErrorBoundary 使用）和全部设计变量（色值/字号/圆角/间距取自 Figma DSL 节点 22:174）。                                                                                                                        |
| `src/assets/images.ts`                                                                                                                            | 图片资源唯一出口（require 常量枚举，按功能命名）。切换图片只改此文件，页面不动。素材在 `assets/images/`。                                                                                                                 |
| `src/api/client.ts`、`src/api/ts/common.ts`、`src/types/index.ts`                                                                                 | Axios 请求、网关响应归一化、公共类型。                                                                                                                                                                                    |
| `src/api/ts/result.ts`、`src/api/results.ts`                                                                                                      | 结果业务 DTO（ResultStatus 六态）与端点函数（lotteries/results/detail/source/ticket-check）。                                                                                                                             |
| `src/hooks/useLotteries.ts`、`useResults.ts`、`useResultDetail.ts`                                                                                | 服务端状态查询/核验 mutation，staleTime 分层（30min/60s/5min/10min）。                                                                                                                                                    |
| `src/lib/query-client.ts`                                                                                                                         | 共享查询客户端，30 秒内数据保持新鲜，失败默认重试一次，窗口聚焦不自动请求。                                                                                                                                               |
| `src/utils/format.ts`                                                                                                                             | 日期（Asia/Kolkata、DD/MM/YYYY 展示）、印度数字金额、星期、号码标准化等纯函数。                                                                                                                                           |
| `metro.config.js`、`scripts/metro-gateway-proxy.js`                                                                                               | 本机 Web 开发同源代理。只接收回环地址访问，只转发约定请求头。静态站点和原生客户端直连网关。                                                                                                                               |
| `.env.development`、`eas.json`、`app.config.js`                                                                                                   | 分环境的公开配置和 Web 部署前缀。开发和 test 共用临时网关，pre 和 prod 无默认网关。                                                                                                                                       |
| `scripts/run-expo.sh`、`scripts/build-web.sh`、`scripts/build-test-local-android.sh`、`scripts/deploy-pages-test.sh`                              | 版本更新、原生云构建、Web 静态导出、本地 APK 和独立的测试站点发布。命令见[项目说明](../../README.md)。                                                                                                                    |
| `react-native.config.js`、`src/components/VConsoleStub.tsx`、`patches/`                                                                           | 与 Metro、pnpm 工作区共同控制 Android 调试模块的 JS 解析和原生自动链接。升级 vConsole 时需复核补丁。                                                                                                                      |

## 注意事项

- Web 启动白屏先看首页和实际入口脚本各自的 HTTP 状态，再查看 Chrome 控制台。仅有 HTML 200 无法证明脚本正常。保持 React 与 React DOM 精确同版。
- Web SSR（static output）会把 `ScrollView.refreshControl` 的**纯对象**形式当组件渲染并报 "Element type is invalid"；必须传 `RefreshControl` 元素。
- `EXPO_PUBLIC_API_BASE_URL` 只在调用请求时校验，缺失时抛出配置异常。测试网关对 `/api/v1/*` 返回 401，属于环境限制，UI 应落入错误/空态而非白屏。
- `pnpm build:test:local:android` 会生成 `android/` 并重新生成自动链接和 release bundle。默认 Android 与 iOS 导出、Web 构建和 EAS 配置均关闭 vConsole。
- 当前原生包标识为开发占位值，本地 APK 使用 Android Debug 证书。正式发布前需确认应用标识、签名、EAS 项目及环境网关。不要把其他项目的部署目标直接复制到这里。

## 维护记录

### 2026-12-30 奖级卡光晕图跨端铺满 + StyleSheet375 屏幕适配层

**目标与风险**
奖级卡（`PrizeTierCard`）顶部不规则光晕矢量图在 Web 端正常铺满整卡宽，但在 Android 模拟器/真机上"没撑开、没到右缘"。根因：卡壳 `card` 自带 `padding`，原生 Yoga 下 absolute 子元素的 `width:'100%'+left:0` 相对内容盒解析（被 padding 内缩），而 Web CSS 相对 padding 盒（铺满）。另外尺寸写死 px，窄屏/宽屏下比例漂移。

**实际改动**

- `src/lib/style-sheet-375.ts`（新增）：375pt 设计稿屏幕适配层。`StyleSheet375.create(styles)` 与 `useStyleSheet375(styles)`（随 `useWindowDimensions` 宽度实时更新）按 `screenWidth/375` 缩放所有"尺寸"数值键（width/height/min/max、top/right/bottom/left、margin*/padding*、borderWidth 及四边、borderRadius 及四角、fontSize/lineHeight/letterSpacing），颜色/flex/opacity/transform/百分比字符串保持不变；factor===1 时原样返回。
- `src/components/PrizeTierCard.tsx`：全部样式改用 `StyleSheet375.create`，尺寸按设计稿 375 尺寸书写。光晕 `cardGlow`（absolute, top0/left0/width:100%）按 tier 取设计稿高度键（1st 132 / 2nd 97 / 3rd 97），`styles[glow.height]`；一奖金色带改为直接铺 `history-gold-bg` 整图（published），pending 仍用 `#FBC64E→#FBB40A` 渐变。padding 与光晕壳分离：`card` 壳无 padding（光晕直接挂壳上铺满），新增 `cardInner: { padding: 12 }` 承载内容。
- `src/components/Skeleton.tsx`：详情页骨架同几何（`detailCard` 壳去 padding、新增 `detailCardInner: { padding: 12 }`，各奖级卡内容包进 inner），光晕 `detailGlow*` 同高度键，保证加载→出数据零漂移。

**验证结果**

- `pnpm typecheck` / Prettier / ESLint 三个文件全绿。
- OnePlus 真机（`host.exp.exponent`）：1st 金带与 2nd/3rd 光晕均铺满到卡右缘，与设计稿一致；一奖金带显示 `history-gold-bg` 整图。

**待跟进**

- 无。用户已确认验收通过。

### 2026-12-30 时间筛选弹框支持 min/max 越界置灰 + onDisable 回调；draw-list 日期选完即关弹框

**目标与风险**

- `src/components/TimeFilterPicker.tsx`：新增可选 `minDate` / `maxDate`（ISO 下限/上限，字典序比较）。越界日在日历网格置灰（`cellTextDisabled`：#8A918D + 0.45 透明度，跨月占位日同口径叠加），点击不触发 `onSelect`，改走新增 `onDisable(iso)` 回调（提示文案由宿主决定，组件内置 toast）；Today 按钮越界时同样走 `onDisable`。未传 min/max 时行为与改动前一致（check 页不传，无影响）。
- `app/draw-list.tsx`：双日期 chip 联动——左侧弹框传 `maxDate=toDate`、右侧弹框传 `minDate=fromDate`，`onDisable` 内 `Toast.show`（on/after on/ before 口径文案）；两个弹框 `onSelect` 选完即 `setPicker(null)` 关闭（与 check 页同口径）。
- 顺手修：footer Today `Pressable` 里遗留的 `{' '}` 显式空格在 RN Web 渲染为 `<Pressable>` 直接子文本，触发 "Unexpected text node" 报错，删除（Today 视觉无 gap 依赖，无变化）。

**验证结果**

- `pnpm typecheck` / `pnpm lint` 0 新增 error；`prettier --check` 两个改动文件通过。
- Web 8099 实测 /draw-list：选 16/12/2026 为 from 后弹框关闭、chip 回显；打开右侧弹框 1–15 置灰、点击弹 toast 且选中态不变、16 起可正常选并关闭；对称地选了 to 后左侧 maxDate 生效。

### 2026-12-30 Search 页 OR 分割线改渐隐线（13:1632/13:1631 渐变描边）+ Select Draw 滚到底去尾空隙

**目标与风险**

1. OR 分割线两侧原为普通 hairline 灰线（`Colors.borderSoft` 实色 1px）。对照 Figma DSL 13:1633：两条 Line（Line 351/Line 350，各 145×1）均为 1px 渐变描边，色值 #5E6662 不透明 → 同色透明；左线 180° 旋转，故实色端都朝 OR、外侧渐隐（对称）。改 `app/(tabs)/check.tsx`：两条线由 `View` 换为 `LinearGradient`（复用 `src/components/LinearGradient.tsx`，色 `#5E6662`→`#5E666200`，`start=[0,0.5] end=[1,0.5]`，左线反转），`orLine` 去掉 `backgroundColor`、保留 `flex:1 + hairlineWidth`。
2. Select Draw 横滑行滚到末尾多出一截空隙：末卡 `drawItem.marginRight`（10）与容器 `drawRow.paddingRight`（8）在末卡之后仍占宽。间距只保留在「卡与卡之间」：`marginRight` 改为仅加在非末卡（内联条件样式），`drawRow` 清空；末卡贴齐内容右缘，与首卡贴左对称，`snapToInterval` 口径（卡宽+间距）不变。

**验证结果**

- Web 8098 实测 /check：OR 行计算样式为 `linear-gradient(90deg, rgba(94,102,98,0), rgb(94,102,98))`（左）与 `linear-gradient(90deg, rgb(94,102,98), rgba(94,102,98,0))`（右），h=1；Select Draw 行 7 张卡（内容宽 956 = 7×151 + 6×10），末卡右缘=内容右缘、滚到底（maxScroll 437）空隙 0。
- 未验证：原生端 snap 行为未回归（`snapToInterval` 逻辑未动，间距口径一致，预期无影响）。

### 2026-12-30 页头/导航行底投影改为「设计导出像素 PNG 条」（修 box-shadow 上缘渗色 + 观感太重）

**目标与风险**
延续上一条「页头/导航投影口径统一」：用户先反馈 box-shadow 在标题栏**顶缘**有渗色，再反馈阴影条**太粗太重**，最后要求「把设计稿的阴影导出成背景图片放上去」。方案收敛为：从 Figma 40:4095 节点导出像素（@4x，含 4pt 阴影溢出区），在左侧空白列定位行底真实边界（y=179 以下才是纯阴影，176..179 是行自身不透明像素），提取阴影 alpha 曲线重采样为 1125×9 @3x 黑+alpha PNG（`assets/images/header-shadow-strip.png`，显示 375×3pt）；再整体减淡 50%（峰值 8.6%→4.3%）以匹配用户「比设计略轻」的观感口径。`PageHeader`/`PageNavBar` 的 `LinearGradient` 渐变条全部替换为 `<Image source={Images.headerShadowStrip} resizeMode="stretch">`（整宽贴行底、顶缘零阴影、物理上不可能上渗），删除 `Gradients.headerBottomShadow` token 与两处 LinearGradient 引用。

**验证结果**

- `pnpm typecheck`、改动文件 ESLint/Prettier 全通过；两组件无残留 LinearGradient/boxShadow/elevation。
- Web 8091 热更新实测（/check）：阴影条为 `header-shadow-strip.png` 图片（h=3pt、整宽 stretch），DOM 无 linear-gradient 残留；页头顶缘 0 阴影、底缘一条 3pt 淡影（峰值 4.3%）。未验证：原生端图片 stretch 在不同 DPR 下的表现（3x 素材在 1x/2x 屏会下采样，预期观感不变）。

### 2026-12-30 奖级卡光晕图改「外层 View 100% 宽 + aspectRatio、图片铺满」（修 Android「背景图没撑开/消失」）

**目标与风险**
用户反馈：详情页奖级卡顶部不规则光晕（`prize-card-glow-1st/2nd/3rd`，设计 Rectangle 34625180 矢量 @3x 导出，1047×396 / 1047×291）在 Web 端正常、Android 端位置不对、没有撑开。

- 旧写法：`position:absolute; width:'100%'; height:132/97(写死)` + `cover`。卡宽随屏变化（Web 375 屏 ≈325pt、模拟器 411dp ≈361pt、真机 412dp ≈385pt）与写死高度组合后 `cover` 裁切方向两端不同，光晕落点错位。
- **踩坑（本轮中途误判，已纠偏）**：第一版改为「绝对定位 Image 直接 `width:'100%' + aspectRatio`」，原生 Yoga 对绝对定位项的百分比宽解不出高度，`aspectRatio` 塌 0 → 光晕在 Android 上整张消失（比原状更糟，Web 不受影响）。真机量像素（金色带上方区域全纯白）确认。
- 最终口径（用户指定）：外层 View `width:'100%' + aspectRatio`（高度随宽自适应、不写死），图片 `width/height:100%` 铺满外层——图片本身始终有明确宽高；绝对定位在外层 View 上（宽高均为实值语义，原生可解）。

**实际改动**

- `src/components/PrizeTierCard.tsx`：`GLOW` 表 `{img, h:132/97}` → `{img, ratio: 1047/396 或 1047/291}`；光晕由裸 `<Image>` 改为外层 `<View style={[cardGlow, { aspectRatio: glow.ratio }]}>` + 内层 `<Image style={cardGlowImage}>`（100%×100%）。`cardGlow` 保持 `absolute; top:0; left:0; width:'100%'`。
- `src/components/Skeleton.tsx`（`DetailSkeleton`）：1st/2nd/3rd 三处 `detailGlow` 同口径改外层 View + aspectRatio + 图片 100%/100%（骨架与真实卡同铺法，加载→出数据零跳动不变）。

**验证结果**

- `pnpm typecheck`、ESLint 改动文件 0 报错通过；Prettier `PrizeTierCard.tsx` 通过（`Skeleton.tsx` 的 2 处违规为既有行，非本次改动，未整文件重排）。
- OnePlus 真机（CPH2719，3× 密度，无线 adb，Expo dev client）：Reload 拉新 bundle 后逐卡像素量取——1st 卡金色斜切光带、2nd/3rd 卡 swoosh 光晕均正常渲染，金色带上方区域由全白变为与 Web 同量的着色像素；三卡滚动核对无塌高/缺图。
- 过程勘误：本轮一度把「奖杯位置对上」误报为验证通过（未核对光晕本体像素），后经真机像素量取发现光晕实际塌 0，已按用户口径重做并真机确认。
- 未验证：iOS 端（同源布局，理论上等价）；Web 端未回归（外层 View 包一层不改渲染几何，Web 上 100%+aspectRatio 与原绝对定位 Image 等效）。

### 2026-12-30 页头/导航投影口径统一：首页无投影、其余 tab 页 + 二级页带下缘投影

**目标与风险**
用户口径（设计稿为准，但首页按用户单独要求去投影）：标题栏只在下缘有投影、上缘不要。改动 `PageHeader`（`showShadow = !withBand`，首页不带、Search/Lotteries/Settings 带）与 `PageNavBar`（二级页导航常带投影）；投影规格由 `0 1px 2px` 改为 `0 1px 2px -1px`（负 spread 把上缘渗色裁掉，顶部零、底部 ~2px），web `box-shadow` 与原生 `shadowOffset/radius/elevation` 同步。二级页 `PageNavBar` 投影从 `row` 上移到 `wrap`（含状态栏避让区），`row` 仅保留页底色底。删除旧的 `withDivider`/`withHeaderShadow` props 与 `divider`/`navDivider` 灰线样式，四个 tab 页 `<PageHeader>` 统一无参调用。顺带把语言弹框从 `PageHeader` 内部挪到 `app/(tabs)/_layout.tsx` tab 根层渲染（修掉第三行被页面内容盖住的问题），并加 `useEffect` 在切 tab 时自动收起弹框。

**验证结果**

- `pnpm typecheck`、改动文件 ESLint/Prettier 全通过。
- Web 8091 逐页实测（box-shadow `rgba(0,0,0,0.1) 0px 1px 2px -1px` 探测）：首页 `/` 页头无投影；`/check`、`/history`、`/settings` 页头及 `/draw-list` 二级页导航均带下缘投影、无 1px 灰线。像素采样确认下缘外 3px 有阴影（236<底色 239）、8px 外回归底色，上缘数学零扩展。弹框三行（Chinese/English/ഭാഗ്യതാര）在 /check、/history 均齐全，第 3 行中心命中弹框自身（不再被 Bumper 卡盖住）。未验证：原生端 elevation 上缘表现。

### 2026-12-29 首页语言选择气泡（设计 66:5083）+ 页头语言状态抽 App 级共享

**目标与风险**
对照 Figma 66:5083 完成语言选择气泡：点击页头语言胶囊弹出 3 行（Chinese/English/ഭാഗ്യതാര，顺序按 DSL），选中行浅绿底 #E8F3EB r6 + 绿对勾 14×14（素材 66:5092 @4x，`assets/images/ic-check-green.png`），卡片 131×122 白底 r10 投影 (-1,2) r1.4 #000@10%，顶边=安全区 top+54、右缘距屏 12（与胶囊同列）；蒙层点击关闭；选择持久化到 AsyncStorage（key `@kerala-lottery:language`，默认 english）。用户指出四个 tab 页头是同一组件后，进一步重构：语言选项文案/持久化收敛到 `src/lib/app-language.ts`，`LanguageProvider`+`useAppLanguage`（`src/lib/language-provider.tsx`）在 `app/_layout.tsx` 挂载为 App 级单一数据源，`PageHeader` 内置胶囊点击、气泡与蒙层（删掉原 `language`/`onLanguagePress` props），四个 tab 页 `<PageHeader>` 零接线、共享同一份语言与气泡状态；`app/(tabs)/index.tsx` 清掉页内语言 state。

**验证结果**

- `pnpm typecheck`、改动文件 ESLint/Prettier 通过（仓内 `Skeleton.tsx` 既有 `withIcon` 类型错误与本次无关，未改）。
- Web 8091 浏览器实测：气泡几何（131×122 / r10 / 右距 12 / 行 34 间距 4 / 顶距胶囊 9）与设计一致；选 Chinese 后胶囊文案同步、选中行背景 #E8F3EB+绿对勾、reload 后保持；Settings 页胶囊跨 tab 同步为 Chinese 且气泡可开；蒙层点击关闭。figma-ui-fidelity 脚本验收 100 分（`.ui-verify/language-bubble/`）。未验证：原生端气泡（蒙层高度用 `useWindowDimensions`，原生行为未实机核对）。

### 2026-12-29 时间筛选弹框 Clear 改为同时关闭弹框

**目标与风险**
用户口径：点 Clear 不只清选中态，同时收起弹框。改动仅在 `TimeFilterPicker` footer 的 Clear 按钮回调追加 `onClose()`，宿主无需变更；Today 行为不变（选今天后保持打开）。

**验证结果**

- `pnpm typecheck`、`pnpm lint` 通过。未验证：浏览器实机（同目录 dev server 被他会话占用，改动为单次回调调用，风险低）。

### 2026-12-29 时间筛选弹框箭头按最近 3 年窗口边界禁用

**目标与风险**
用户口径：年窗口固定为最近 3 年（2026 → 2024–2026），日视图左右箭头不能再越出窗口（此前 2026年12月点右会翻到 2027，2024年1月点左翻到 2023）。风险：宿主 `value` 可能落在窗口外（如 2023 的日期），初始视图需夹回窗口内，否则禁用判断失效。

**实际改动**

- `src/components/TimeFilterPicker.tsx`：
  - 年窗口 `years` 提升到组件顶部（按 Asia/Kolkata 当前年 `[cur-2, cur-1, cur]`），新增 `inWindow` 判定；`value` 落在窗口外时初始 month/year 回落当前年月。
  - `canGoPrev`/`canGoNext`：窗口最早月（如 2024年1月）禁左、最晚月（2026年12月）禁右；`changeMonth` 内同步加硬守卫（越界直接 return）。
  - 两个 chevron 按钮加 `disabled` + `accessibilityState.disabled`；`MonthChevron` 折线禁用态描边由启用色 `#008365`（accent）改为 tinycolor 派生浅灰 `CHEVRON_DISABLED = new TinyColor(muted #5E6662).mix(white, 55)` → `#B7BAB8`（保持 muted 灰调不漂色）。依赖新增 `@ctrl/tinycolor`（v4 为命名导出 `TinyColor` 类，无默认导出）。
  - `expandYearOf` 改用 `inWindow`（年月面板展开回落逻辑不变）。

**验证结果**

- `pnpm typecheck`、`pnpm lint` 通过；`pnpm format:check` 仅报既有 `src/components/Skeleton.tsx`（非本次改动文件）。
- 未验证：浏览器/模拟器实际渲染（本会话连不到他会话在跑的同目录 dev server）。

### 2026-12-29 时间筛选弹框年列表改为最近 3 年（按当前时间固定推导）

**目标与风险**
用户口径：年月手风琴的年份要「最近 3 年、固定根据当前时间」（当前年 2026 → 2024/2025/2026），不能再随面板查看年漂移成 2026~2029。风险：日视图仍可翻月越过 3 年窗口（如停在 2023 或 2027），此时查看年不在年列表内，进入年月面板需有回落展开逻辑，不能展开到不存在的年块。

**实际改动**

- `src/components/TimeFilterPicker.tsx`：
  - 年列表 `years` 改为按 `todayInBusinessTz()` 当前年（Asia/Kolkata）推导 `[cur-2, cur-1, cur]`，与面板内查看年无关。
  - 新增 `expandYearOf()`：进年月面板展开当前查看年块；查看年不在最近 3 年列表内时回落到最后一块（当前年）。`visible` 渲染期同步块与 `toggleView` 两处统一走该函数。

**验证结果**

- `pnpm typecheck` 通过；`pnpm lint` 通过；`pnpm format:check` 仅报既有的 `src/components/Skeleton.tsx`（非本次改动文件）。
- 未验证：浏览器/模拟器实际渲染（本会话连不到他会话在跑的同目录 dev server；改动为纯列表数据源，风险低）。

### 2026-12-29 时间筛选弹框按交互原型简化：去左右滑切月，仅按钮切换 + 按钮切换才有动画

**目标与风险**
交互原型口径：时间筛选弹框不做滑动切月，只保留左右 chevron 按钮，且「切换的时候才有动画」。此前工作区存在一份未完成的多会话 WIP（引用未定义的 `regionY`/`MAX_GRID_H`/`shiftRestOf`/`REGION_SETTLE_MS`/`lerpHeight`，typecheck/Metro 导出失败），一并清除。风险：切月入口收敛到按钮后，Today/年月选月等非按钮路径需保持直接就位（不播切月动画），且动画期间连按不抖。

**实际改动**

- `src/components/TimeFilterPicker.tsx`（以 304f850 已提交版本为基线整体重写）：
  - 删除整套左右滑切月机制（`PanResponder` 轨道、上/当/下月三联轮播 `maskW`/`swipeX`/`renderPage`、100ms 待切换窗、`useLayoutEffect` 复位等全部移除），日期网格恢复单月重建。
  - 新增按钮切月动画 `flipMonth`：换月后整月网格（星期表头 + 日期）从目标月方向平移 ±32px 并 260ms 淡入（`Animated.timing`，translateX/opacity 均原生驱动，真机丝滑）；「上一月→右入 / 下一月→左入」方向随切换方向取反。
  - `flipLockRef` 锁：动画进行中的按压直接忽略，避免中途改向导致双动画叠加。
  - 月份/年份状态在组件内持久：标题切换面板（日视图 ↔ 年月手风琴）不重置 month/year，进来仍是上次停的月份（如停在 2027年10月，再次打开还是 2027年10月）；进年月面板时展开「当前查看月份所属年」的年块（`toggleView` 进面板前 `setExpanded(year)`）。
  - `pickMonth` 补传年份（年月面板选「2027 块的 Oct」→ 日视图直接停在 2027年10月，不再停在原年份的同月）。
  - 非按钮路径（Today、年月选月、首次进入）直接就位，不播动画，符合「切换的时候才有动画」。
  - 手风琴展开/收起（年行点击）同步去掉 height/rotate 动画，改本地直切：展开年的月份网格整块挂载/卸载（固定高 `MONTH_GRID_OPEN_H`），年行折线用静态 `transform: rotate(180deg)` 区分朝向，互斥逻辑（同时只展开一个）保留。
  - 抓手条/下拖关闭：重写时误把抓手改回组件内自绘 `Pressable`（不可下拖）；现接回 Popup `renderHandle` + `dragToDismiss`, 且按用户口径把下拖手势从「仅抓手」挪到**整个面板容器**（`content` Animated.View 挂 `panHandlers`, 不含背景遮罩）：面板空白区（星期表头/分割线/footer/边距）向下拖过 120px 或速度 >0.8 即跟手滑出关闭；抓手恢复为独立 `Pressable`（点按即关, 原有行为保留）；面板内轻点/小位移一律回弹（防止点日期误关弹框）。
  - 保留：年月手风琴视图、选中态以宿主 `value` 为唯一来源、Clear/Today footer、设计稿色值与几何（45:1037/45:1708 DSL 不变）。

**验证结果**

- `pnpm typecheck`、`pnpm lint`、`pnpm format:check` 全部通过（重写前工作区该文件 typecheck 失败，现已恢复）。
- 未验证：浏览器/模拟器逐帧观感（本会话 Browser 预览连不到另一会话在跑的同目录 dev server；动画为纯 transform/opacity 原生管线，与既有手风琴动画同源，风险低）。

### 2026-12-29 底部标签栏对齐 Figma 11:176（去灰色上边线，确认为纯平无阴影）

**目标与风险**
用户要求标签栏对齐设计稿 `Kerala Lottery` 11:176：去掉顶部灰色横线，并确认是否需要阴影。共享组件改动影响四个 tab 页，风险低但需整体验证。

**实际改动**

- `src/components/TabBar.tsx`：`styles.bar` 删除 `borderTopWidth: StyleSheet.hairlineWidth` 与 `borderTopColor: Colors.border`，仅保留白底 + 上下 8pt padding。
- 设计依据：Figma REST 取 11:176 节点数据，根 frame 白底，`strokes: []`、`effects: []`（无阴影/无描边），导出参考图（`tmp/ref-tabbar-11-176.png`）确认为纯平白底。选中态品牌绿 #075B49（r=0.0274/g=0.3569/b=0.2863），未选中灰绿 #5E6662。

**验证结果**

- Web 8090 实测标签栏容器计算样式：`border-top-width: 0px`、`box-shadow: none`、白底、高 60px，与设计稿一致。
- 四 tab 截图检查：无灰线、无阴影，选中/未选中态图标与文案颜色不变。

### 2026-12-29 首页局部骨架屏（仅接口数据区占位，静态卡面/广告/标题不动，数据到位零抖动）

**目标与风险**
首页原先 `today.isLoading` 时整段 Explore 区被 `ListSkeleton`（灰块列表）替换，与真实卡片结构不一致，数据到位瞬间布局跳动。要求：骨架只覆盖需要接口的数据位，底部卡面图、广告卡、标题、底部 Tab 全部保持不动。风险：骨架卡宽高比与真实 `LotteryCard`（170:125）不一致会导致替换时仍抖动；Today 卡数据区（彩种名/状态 pill/meta 行/白卡文案/source 行）分散绝对定位，灰块需逐位对齐。

**实际改动**

- `src/components/Skeleton.tsx` 新增 `LotteryCardSkeleton`：外层与 `LotteryCard` 完全同口径（`width:'100%'` + `aspectRatio:170/125` + 同 `exploreCardFace` 卡面整图 + `overflow:hidden`），仅在数据文字位叠灰块——顶行状态灰条/徽章（同 topRow 6.4%）、中部三行灰块（对齐 name/week/drawNo 百分比基线）、票条日期灰块（对齐 stripRow 84%，白色半透明叠绿票条上）。
- `src/components/TodayDrawCard.tsx` 新增 `loading` prop：`true` 时静态层（金底图/白卡底板/票券插画/图标/"Today's Draw" 文案）照旧渲染，数据位（彩种名/状态 pill/meta 行/白卡文案/source 行）替换为同位灰块；文案默认值不变。
- `app/(tabs)/index.tsx`：Explore 区 loading 分支由 `ListSkeleton rows=3` 换为「`styles.grid` 双列 × 3 行 `LotteryCardSkeleton`」（与真实卡片同一套网格样式，行距列距列宽完全一致，替换无位移）；`TodayDrawCard` 传 `loading={today.isLoading}`；广告区 loading 时整卡换 `AdCardSkeleton`（351:80 同宽高比 + 左上 AD 角标保留），错误/空态分支不动。
- 骨架细节三轮反馈收敛：①Explore 中部灰块 Android 上被顶左（auto 宽度父容器上 Android Yoga 解析不了子块百分比宽）→ 改「整行 absolute 容器 + 显式宽度（left 5.88% + width 88.24%）+ justifyContent:center」；②Today 白卡补第二行（副标题位）灰块；③扫光动画按 antd 式「光线划过」实现：灰底块内叠「透明→浅白→透明」光带循环平移。动画循环踩坑：`Animated.loop` + 手动 `setValue(0)+start` 重启在 native driver 下有竞态，跑一轮后冻结——改为 `Animated.loop(Animated.sequence[0→1, 零时长复位到 0])`，Web 实测 10 采样 7 个不同位移值持续循环；光带宽度随块 onLayout 实测（块宽 35%），峰值 0.08、周期 2000ms（antd 式克制），色统一默认浅灰（`Colors.surfaceAlt`），无自造色值。
- draw-list/draw-detail 同口径处理：draw-list 加载分支换 `LotteryCardSkeleton` 双列 4 行（同一套 grid 样式），`scrollEnabled={!results.isLoading}`；draw-detail 内容区恒为 ScrollView（骨架/错误/数据同容器不跳动）+ 加载期禁滚，骨架用 `DetailSkeleton` 按状态分变体（full 全量奖级卡 / partial 无 Find your number+单卡 pending / pending 无奖级卡+空态区 / unknown 兜底）；首页/draw-list/lottery-history 三处跳转统一带 `status/name/drawNo` 路由参数，详情页导航栏标题与骨架标题加载期直接出真实文字（不再占位）；`+html.tsx` 全站隐藏滚动条（scrollbar-width:none + ::-webkit-scrollbar）。

**验证结果**

- `pnpm typecheck` / `eslint`（改动文件）/ `prettier --check` 全部通过。
- Web 端（8098 dev server，mock 延迟窗口内采样）：45 个骨架块（Explore 6 卡 × 顶行/名称/星期/期号/票条 + Today 7 位 + 广告 1 卡）；Explore 中部三行灰块左右 gap 逐卡对称（如名称行 lg=105/rg=105、星期行 149/149、期号行 114/114），Android Yoga 贴左问题确认修复；扫光带 transform 8 次采样 8 个不同值，确认循环移动；AD 角标在广告骨架上正常展示；Today 金底/白卡/票券插画、标题、Tab 均不动；加载完成后数据原位替换，无整页结构跳动。
- 未验证：Android/真机端未复跑（布局为同源百分比定位 + native driver transform，Web 已等效验证；原生端按惯例以 Android 模拟器抽查为准，待提交前补查）。

### 2026-12-29 详情页骨架尺寸逐卡核对（参考首页口径，draw-detail 为主）

**目标与风险**
用户反馈「骨架屏好多尺寸和原页面元素对不上，要参考首页那种（灰块紧贴真实文字位、尺寸贴近真实内容）改其他页面，主要改 draw-detail」。首页 Today/Explore/广告骨架保持用户已确认版本不动（本轮一度误改 TodayDrawCard/Explore 骨架 top 与宽度，已还原）。风险：详情页 `DetailSkeleton` full 变体按「9 档补足」拍脑袋写卡数/行数，与 mock `res_bt_85` 真实数据（Consolation 在 2nd/3rd 前、4th=15 号 4 行、5th=6 号 2 行、6th=24 号 6 行、7th=10 号 3 行、9th=1 号）不一致，且芯片首行缺 headToRow(12) 上边距，数据到位后整卡高度跳 15~30px。

**实际改动**（仅 `src/components/Skeleton.tsx` 的 `DetailSkeleton` 及其辅助组件）

- 奖级卡区按 mock 真实数据逐卡重写：1st（图标头+金带内大号号占位+地区）→ Consolation（2/行系列号 2+1）→ 2nd/3rd（图标+地区长号行）→ 4th（4/行×4 末行 3）→ 5th（4/行×2 末行 2）→ 6th（4/行×6）→ 7th（4/行×3 末行 2）→ 9th（4/行×1 末行 1）；新增 `ChipsRow4`（4/行，行距 6、首行距头 12）与 `ChipsRow2`（2/行，行距 10、首行距头 12），`DetailCardHead` 支持 `labelW/amountW` 按各档真实档位名/金额宽度取值。
- meta 行改整段占位（真实 `metaLine` 为单行 "21/12/2026 · BT-85 · 3:00 PM IST"：drawNo 已知出真实文字 + 日期/时间合段灰块 140px）；Find 区输入框占位 180px、hint 170px（真实 hint 为单行 10 号灰字，marginTop 14）。
- About 区由灰块 4 行改为直接渲染 draw-detail 同款真实文案（静态文案不依赖接口，出数据后零变化）；新增 `detailAboutBody` 样式（12/muted/行高 16）。
- 首页边界：`src/components/TodayDrawCard.tsx` 曾被误整体 `git checkout` 还原到 HEAD（丢失 loading 功能），已按用户确认版本重建；`LotteryCardSkeleton` 中部三行 top（33.6/48.8/64%）与宽度（52/32/48%）保持用户确认版。

**验证结果**

- `pnpm typecheck` / `eslint`（Skeleton.tsx、TodayDrawCard.tsx）通过；mock 延迟已还原 350ms。
- Web 端（8098 dev server，mock 延迟拉长到 20s 窗口采样）：详情页 full 变体 9 张骨架卡高度 `[141,134,99,99,214,130,298,172,88]` vs 数据态真实卡 `[143,137,99,99,217,133,301,175,91]`，逐卡差 0~3px（此前差 15~30px），加载→出数据基本无纵向跳动；首页 Today 卡 8 个灰块位置/尺寸与确认版一致（name 506×24、pill 4+56、meta 54/44、白卡 433/279、source 402）。
- 未验证：partial/pending 变体未单独跑浏览器（结构同源，风险低）；Android/真机未复跑。

### 2026-12-30 详情页骨架收敛终稿（静态层原位 + 数据位灰块，逐卡高度 diff=0；Consolation 11 项）

**目标与风险**
用户多次反馈「骨架不在原有位置、数据出来必然抖动」「每个奖级卡高度对不上、按钮跑位」「Consolation 设计稿是 11 个、骨架也要 11 个」。此前 `DetailSkeleton` 逐卡照抄但**内部尺寸靠估**（金额灰块贴标签、Find 输入框多 8px 上距、`styles.detail` 与 ScrollView `contentContainerStyle` 叠加 padding、Consolation 只有 3 项）→ 累积纵向漂移 16~56px。风险：改为「静态层原位 + 数据位灰块」口径后需保证每个静态元素（光晕/奖杯/奖牌/档位名/金带奖杯/输入框）与 `PrizeTierCard`/`draw-detail` 逐像素同素材同定位，否则仍是另一种错位。

**实际改动**

- `src/components/Skeleton.tsx`（`DetailSkeleton` 及其 helpers 全部重写）：
  - 口径对齐首页 Today 卡——**静态层原位真实渲染**：奖级卡白卡+光晕（1st h132 / 2nd·3rd h97，同 `PrizeTierCard` cardGlow）、1st/2nd/3rd 奖杯/奖牌图标、档位名真实文字、1st 金色带用真实素材（`firstBand` 奖杯/光弧 或 pending 态 `detailBanner` 三件）、Find 区真实标签+白输入框+放大镜+占位文字；**数据位灰块**：金额（头行右缘）、金带内大号号码、地区、芯片。
  - 头行 `detailHead` 加 `space-between`（与真实 `PrizeTierCard head` 一致），金额灰块 `flex:1` 容器内 `flex-end` 右对齐 → 贴卡右缘（实测 right gap 13px = 12 内边距 + 1 边框）。
  - 副标题（meta 行）整行单一灰块（宽 190 高 14，与真实 metaLine 同位同高，出数据后原位替换）。
  - 按钮改灰块（partial 描边 h46 / 其余 h44，marginTop 23 同 `draw-detail verifyBtn`）。
  - Find 输入框去掉误加的 `marginTop: 8`（真实 `finderInput` 紧跟 label mb7、无上距）；hint 灰块 h12 对齐真实行高。
  - `styles.detail` 根节点 padding 清空（外层 ScrollView `contentContainerStyle` 已提供 12/16/24，叠加一遍会让整块下偏 16px、内缩 12px——这是之前「整列漂移」的主根因）。
- `src/api/mock.ts`：Consolation 号码 3 → **11**（5 组 BL/BM + 末行 1 个 BL，对齐设计稿 11:2241 红框）；`Skeleton.tsx` 骨架 Consolation 同改 11 个芯片（`ChipsRow2` ×5 + `short={1}`），骨架与数据态同行数。

**验证结果**

- `pnpm typecheck` / `eslint`（改动文件）通过；mock 延迟已还原 350ms。
- Web 端（8098 dev server，20s mock 窗口 A/B 实测，res_bt_85 full 态）：9 张卡骨架态高度 `[143,321,99,99,217,133,301,175,91]` = 数据态同序 9 张卡高度，**逐卡 diff 全 0**；Consolation 骨架 11 芯片 = 数据 11 芯片。锚点 name/finder/meta 骨架与数据 top 一致（diff 0），卡后按钮/About 自然落位。
- 未验证：partial/pending 变体本轮未单独 A/B（partial 态 1st 卡 pending 头/金带素材同 `PrizeTierCard` 同源）；真机未复跑。

### 2026-12-29 首页/Result 双列卡布局修 Android（Yoga 换行 + 字体下移 + 卡面图铺满 + 撕票缺口真透明）

**目标与风险**
Android（Expo dev client 连本地 Metro）三处偏差：①Explore 双列卡原生 Yoga 不解析 `calc()`/不信任 `flexWrap+flex:1`，卡片在 Android 上不可见或挤成一行；②固定高容器内居中文字被 Android `includeFontPadding` 默认度量边距顶偏下（Web 无此度量）；③Today 白卡缺口与 Explore 绿票条原先代码拼（白圆/虚线叠层），背景变化时穿帮。风险：卡面烘焙图（Figma 导出）宽高比与卡片容器不一致时 `cover` 裁切/`stretch` 变形，需逐元素对照设计 DSL 调位。

**实际改动**

- 网格：`src/utils/format.ts` 新增 `chunkPairs`（每 2 个一组分行），`app/(tabs)/index.tsx` 与 `app/draw-list.tsx` 改用「行容器 `flexDirection:row` + `columnGap` + 列 `flex:1`」渲染双列，宽度随屏宽自适应（左右外边距 10、列距 8、行距 10），末项不足 2 个留同宽占位列。
- 卡组件：`LotteryCard`/`TodayDrawCard` 宽度自适应（`width:'100%'`）+ `aspectRatio`（170:125 / 351:174）等高比，子元素百分比定位、字号固定 pt；卡面整图（`explore-card-face.png` = Figma 13:513，白身+绿票条+虚线+水印）与白卡底板（`today-card-whitecard.png` = 12:387）宽高 100% 铺满、`resizeMode=cover`；`AdCard`/`PrizeTierCard` 等固定高居中文字补 `includeFontPadding:false`。
- 素材：`explore-card-strip.png` 换 Figma 13:522 导出（当前卡面已整图烘焙，strip 图仅 draw-detail 等旧引用）；`explore-card-face.png` 按用户口径后处理——撕线两端浅灰圆（设计 13:440/441 的 #D9D9D9 圆点）置为透明，缺口透出页面背景；两图 PNG 重编码（去 Figma 导出附带的 gAMA/tEXt chunk）。
- `LotteryCard` 卡片容器去掉 `backgroundColor`，缺口处直接透页面背景。

**验证结果**

- `pnpm typecheck` / `prettier` / `eslint` 通过（工作区另有另一会话未完成的 TimeFilterPicker/Popup 报错，非本次文件）。
- Android 模拟器（pixel7_android35，本地 Metro `exp://` 直连）逐卡核对：双列一行两卡、Today 白卡缺口/竖虚线/奖杯位、Explore 绿票条+撕线缺口+票条日期均渲染；缺口区像素确认透出页面背景（非白）。
- 未验证：真机（用户 OnePlus 无线调试未接入 adb，按用户口径以模拟器等效）；Web 端未回归双列网格（改动为原生 Yoga 兜底，Web 布局同源应等价，待提交前抽查）。

### 2026-12-29 时间筛选弹框真机 6 点反馈修复（自然行数/选中不迁移/快滑闪动/选即关/底部避让/手柄下拖）

**目标与风险**
OnePlus 真机（无线 adb，Expo dev build）反馈 6 点：①网格被固定补满 6 行，要求按自然行数（4/5/6 行）展示并保留切月高度动画；②切月时溢出格（前后月占位）误高亮/可选中，且切到无 29 日的月后无法点选；③快速滑动切月仍闪旧月；④选中日期后弹框应直接关闭并回显；⑤Popup 未避让 Android 系统导航栏；⑥带手柄的弹框需支持下拖关闭。风险：③涉及「换月重渲染」与「轨道复位」的帧序竞态；⑤嵌套 SafeAreaProvider 在 Modal 内的 insets 在 Android 上不可靠。

**实际改动**

- `src/components/TimeFilterPicker.tsx`：
  - ①`buildCells` 补满条件由「7 的倍数且 ≥35 格」改回「仅 7 的倍数」，各月按自然行数渲染；切月高度动画（`dayGridH` 220ms）保留。
  - ②溢出格（`out=true`）只渲染灰字、不可点、永不套选中态（选中态 = 宿主 `value` 精确匹配当月真实 ISO），切月不再「迁移」选中；无该日的月份任意日均可点选。
  - ③`onMoveShouldSetPanResponder` 加 `!swipeBusyRef.current` 门控：翻月动画期间新手势不再被 `grant→swipeX.setValue(0)` 打回旧月居中（此前二指/快速连滑 Dec→Nov 会闪 12 月一帧）；翻转保持原生驱动（translateX 走 UI 线程）+ `useLayoutEffect` 复位 `swipePendingRef` 的组合不变。
  - ④`selectDate` 行为不变（回调宿主），关闭改由宿主 `onSelect` 一并关弹框（见下）。
  - 抓手条（54×4 #C5C4C5，容器 paddingTop 10）从组件内自绘迁到 Popup 的 `renderHandle` + `handleStyle`/`handleWrapStyle` 覆盖口，并开 `dragToDismiss`。
- `src/components/Popup.tsx`：
  - ⑤底部避让改为三路取最大：嵌套 Provider 实时 `insets.bottom`（`safeBottom`）+ 启动 `initialWindowMetrics.insets.bottom`（`sysBottom`，Android = 系统导航栏高）+ 下限 16。真机 logcat 实测：手势导航机 `safeBottom=16/sysBottom=16`，footer 不再贴住/被系统栏压住。
  - ⑥`dragToDismiss` 真正接线完成：内容 `transform` 追加 `translateY: dragY`（跟手），手柄加 `dragResponder.panHandlers`；同时手柄改 `Pressable`（`onPress=closePopup`）保留点按关闭。新增 `handleStyle`/`handleWrapStyle` 两个外观覆盖 prop。
- `app/(tabs)/check.tsx`：④`onSelect` 改 `(iso) => { setDrawDate(iso); setDatePickerOpen(false); }`——选中即关弹框回显。

**验证结果**

- `pnpm typecheck` / eslint 两文件 0 报错 / prettier 通过（临时调试 log 已移除）。
- OnePlus 真机（Expo dev build 热更）逐项实测：①December 2026 渲染 5 行自然网格（非 6 行）；②溢出格 1/2/3（1 月）灰色不可选、仅 9 号高亮，切月后无迁移选中；③连续 3 次快速左滑 Dec→Mar 2027 落定稳定、无旧月闪帧；④点 16 → 弹框立即关闭、页面 Draw Date 回显 2026/12/16；⑤footer（Clear/Today）抬到系统手势条上方；⑥从手柄向下滑 → 弹框下移跟手并关闭回 Search 页。

**待跟进**

- ③的「无闪帧」为快速连滑目视结论（静态截图无法证明逐帧），若后续仍偶现，优先查 `useLayoutEffect` 复位与原生驱动完成回调的帧序。
- 3 键导航机型的 `insets.bottom`（≈48）未实测，当前三路取最大公式理论上覆盖；有 3 键机型时抽查一次即可。

### 2026-12-29 Search 页票号 OCR：拍照上传后端识别（撤销端侧方案）

**目标与风险**
用户要求 Search 页 Ticket Number 输入框旁相机按钮：拍照识别票号回填。口径经历两轮调整——先做端侧免费方案（Web tesseract.js + 原生 ML Kit），随后用户撤销端侧实现，**统一改为拍照把照片传给后端识别**。当前 `POST /api/v1/ocr/ticket` 为客户端侧按网关规范预定义的端点（契约 v1.3.0 尚无此端点），后端实现前 test 包走 mock 占位票号。

**实际改动**

- 依赖：保留 `expo-image-picker`（取图）；移除端侧识别依赖 `tesseract.js`、`@infinitered/react-native-mlkit-text-recognition`。
- 新增 `src/services/ticket-ocr.ts`：`pickTicketImage`（`launchCameraAsync`，Web `<input capture>` / 原生系统相机相册，`base64: true` 供 Web FormData 构造 Blob）；`scanTicketNumber`（取图 → 组装 `FormData(file)` → `fetchTicketOcrApi` → 返回识别票号/候选；取消取图静默，失败/无结果 Toast 兜底）。
- `src/api/results.ts` 新增 `fetchTicketOcrApi(formData)`：`POST /api/v1/ocr/ticket`，multipart/form-data（`client.ts` 已有 `data instanceof FormData` 分支，无需改动）；`src/api/ts/result.ts` 新增 `TicketOcrResponse`（`ticket`/`candidates`/`rawText`）；`src/api/mock.ts` 新增 `/ocr/ticket` 命中分支（固定票号 `BT 236935` 占位，便于 test 包验证回填链路）。
- `app/(tabs)/check.tsx`：相机钮 `onScan` 调 `scanTicketNumber`，识别成功回填输入框并提示"请核对"；多候选弹 `Popup` 选择（`ocrCandidates` 状态 + 候选列表样式）。识别结果**始终可编辑**，用户核对后手动点 Check，避免识别错读导致查奖假阴性。

**验证结果**

- 本文件相关改动（`src/services/ticket-ocr.ts`、`src/api/results.ts`、`src/api/ts/result.ts`、`src/api/mock.ts`、`app/(tabs)/check.tsx`）：`pnpm typecheck` 无新增报错、`npx prettier --check` 通过。
- 遗留（非本次引入）：工作区存在其他并行改动的未提交文件（`TimeFilterPicker.tsx` 处于编辑中状态，`swipePendingRef` 未定义导致 typecheck/Metro 静态导出失败；`Popup.tsx` 有 Prettier 风格差异），未改动、未修复。
- 未验证项：后端 `POST /api/v1/ocr/ticket` 尚未实现，真实识别链路（照片上传 → 后端 OCR → 回填）待后端就绪后联调；字段口径（`file` 表单名、响应 `ticket`/`candidates`）需与后端确认。

### 2026-12-29 test Android 包启用本地 mock，修复 Explore 数据 401 缺失

**目标与风险**
用户在手机（Expo Android 包）上看不到首页 Explore 卡片，而 Web 加载正常。根因：本地 Web 开发经 `.env.development` 注入 `EXPO_PUBLIC_USE_MOCK=1`，数据走 `src/api/mock.ts` 本地 mock；而 EAS test 与本地 test APK 构建（`eas.json`、`build-test-local-android.sh`）只注入了 `EXPO_PUBLIC_API_BASE_URL`，包内走真实请求，测试网关对 `/api/v1/results`、`/api/v1/lotteries` 返回 401（session invalid，接口尚未接入），首页落入错误态。本次让 test 原生包与 Web/本地开发口径一致启用 mock。

**实际改动**

- `eas.json`：`build.test.env` 增加 `EXPO_PUBLIC_USE_MOCK=1`（pre/prod 不加，联调真实接口时由网关提供数据）。
- `scripts/build-test-local-android.sh`：导出 `EXPO_PUBLIC_USE_MOCK=1` 后再 prebuild 打包。

**验证结果**

- 本地：`eas.json` 为 JSON 且通过 `node -p 'JSON.parse(...)'` 校验；脚本语法 `bash -n` 通过。
- 原生包：需重新执行 `pnpm build:test:local:android`（或 EAS test 云构建）安装后，Explore 卡片与 Today's Draw 走本地 mock 数据展示。
- 风险：mock 数据日期为固定 fixture（2026-12-21），非实时开奖结果；正式接口接入后按 `client.ts` 注释删除 `USE_MOCK` 开关与 mock 注入。

### 2026-12-29 二级页顶部导航抽为 `PageNavBar` 公共组件（状态栏避让）

**目标与风险**
用户反馈「所有页面的标题栏都应该避让顶部状态栏」。此前 tab 页 Logo 头 `PageHeader` 内部用 `useSafeAreaInsets` 避让状态栏，但三个二级页（`draw-list` / `draw-detail` / `lottery-history`）各自手写 `<View style={styles.nav}>` 导航（44 高 + chevron + 标题），**未做状态栏避让**，原生 Android 上（edge-to-edge / 非 edge-to-edge 表现不同）导航条会贴住或压住状态栏。本次将二级页导航统一抽成 `PageNavBar`（与 `PageHeader` 同口径的 `insets.top` 避让），三个页面改用该组件，样式取值不变（44 高、chevron 24 @x12、标题 16/600、1px 灰线、lottery-history 副标题 12 号 + 星标插槽）。

**实际改动**

- 新增 `src/components/PageNavBar.tsx`：`{ title?, subtitle?, align?: 'center' | 'left', right?, onBack }`；`align` 默认居中（draw-list/draw-detail），`'left'` 贴返回按钮后 14（lottery-history 40:4095）；`right` 为绝对定位插槽（lottery-history 星标 32×32 @right12 top6）。
- `app/draw-list.tsx`、`app/draw-detail.tsx`、`app/lottery-history.tsx`：删除各自 `nav/navBack/navBackIcon/navTitle(/navSubtitle/navTitleBlock/navStarBox)` 内联 JSX 与样式，改用 `<PageNavBar onBack={() => (canGoBack ? router.back() : navigate 兜底)} />`；draw-detail 标题 `Name · CODE` 加载中不传（原实现一致）；lottery-history 标题/副标题拼接逻辑不变。返回行为、`useCanGoBack` 兜底均保持原样。
- 文件职责表同步：`app/draw-detail.tsx`、`draw-list.tsx`、`lottery-history.tsx` 一行补齐；`PageNavBar.tsx` 并入 `PageHeader.tsx` 行。

**验证结果**

- `pnpm typecheck` / `pnpm lint` / `pnpm format:check` 通过（lint 仅 TimeFilterPicker 既有 4 条 console 警告）。
- Expo Web 8097（375×812 mobile 视口，本会话独立 server）：`/draw-list`（标题 Result 居中）、`/lottery-history?code=KR`（左对齐 "Karunya · KR-638" + 副标题 + 星标）、`/draw-detail?id=1`（加载中无标题 / 载后 "Karunya · KR-638"）三页均正常渲染，返回按钮/底部灰线在，无 console 报错。
- 待跟进：原生端（Android/iOS 真机）状态栏避让效果未验证（Web 无 insets.top）；需按 AGENT.md §6 在 Android 包上抽查三个二级页。

### 2026-12-29 Search 页对齐设计 26:1454（报错提示一致 + 日期/边距按 DSL 修正）

**目标与风险**
用户要求 Search 页（`/(tabs)/check`）对齐 Figma 26:1454（`Search_提示`），报错提示与设计稿一致。设计值经 Figma REST（figma-rest-token）逐节点核对（`/tmp/kl-search-accept/tree.txt` + 参考图 ref-1454/1650）。此前输入框无红描边、报错文案单行、日期行/票卡日期格式与 DSL 不一致、白大卡/Notice/广告边距 16 与设计 12 不符。

**实际改动**

- `app/(tabs)/check.tsx`：① 输入框校验不通过时加红描边（设计 26:1497：#F2F2F2 底 + 1px #EB3E3E），新增 `inputError` 样式；② 报错卡文案改两行（26:1641："Please enter at least 4 digits to search(e.g.\n6935,BT 236935)"），Notice 行高 14→20、上下边距 14→9（26:1650 文字框 40 上下各 9 → 卡高 58）；③ 日期行与票卡日期改 `formatYearSlashMonthSlashDay`（YYYY/MM/DD，26:1510 "2026/12/21"；票卡 26:1558 "21/12/2026" 仍 DD/MM/YYYY）；④ 选中票卡日期文字改纯白（26:1558）；⑤ 撕票虚线定位微调（26:1554 白 30% 1.08px 虚线 4.3/4.3，x≈114.4、y≈6.5 高 50.2）；⑥ 白大卡/Notice/标题/广告边距 `Space.x8`(16)→`Space.x6`(12)（设计 351 宽 @x12）。
- `src/utils/format.ts`：新增 `formatYearSlashMonthSlashDay`（Asia/Kolkata `YYYY/MM/DD`）。

**验证结果**

- `pnpm typecheck` 通过。
- Expo Web 8090（375×812 @2x，无头 CDP 输入 YUU 触发错误态）：CDP 量取 input 红描边 rgb(235,62,62) 1px、底 rgb(242,242,242)（=26:1497）、Notice 卡 w351 h60（r12，设计 58 差 2px 内）、票卡 w151 h62 渐变 108.8deg #087D51→#075B49（=26:1551）、日期 "2026/12/29"（YYYY/MM/DD）、票卡日期 "29/12/2026"（DD/MM/YYYY）。截图 `/tmp/kl-search-accept/actual/` 与参考图 ref-1454 逐区对照一致。
- 脚本验收：`/tmp/kl-search-accept/design.json`（20 项，5 类）+ `render.json` 跑 `scripts/check.py` → **pass / 100 分，0 差异**。
- 待跟进：原生端（iOS/Android）未验证，仅 Web；红描边为 web 聚焦态无聚焦圈遮挡，原生端聚焦表现需抽查。

### 2026-12-29 Search 页 Select Draw 默认选中首卡（呈现设计 26:1548 选中态）

**目标与风险**
用户反馈"数据里缺少这种状态的卡片"：Select Draw 行进页全是灰色未选态，看不到设计稿首卡绿色选中态（渐变底 + 金色 BT 圆片 + 白字）。非 mock 数据缺字段，而是初始无选中。改动为交互默认值，需不覆盖用户手动选择。

**实际改动**

- `app/(tabs)/check.tsx`：`useRef` 标记仅初始化一次——lotteries 首次加载完成时把 `selectedLotteryCode` 设为 `lotteries[0].code`（与设计稿一致），之后用户点选/Reset 均不被 effect 覆盖。

**验证结果**

- `pnpm typecheck` / `lint` / 该文件 prettier 全绿。
- Expo Web 8096 375×812 `/check`：首卡 Bhagyathara 渲染为选中态（DOM 实测 backgroundImage = 108.8deg #087D51→#075B49 渐变、名称白字、BT 圆片金色），与设计 26:1548 一致；点其他卡切换正常。

### 2026-12-28 Search 页三处设计偏差修正（缺口 / 广告边距 / Notice 报错卡，设计 26:1454）

**目标与风险**
用户对照 Figma 26:1454（`Search_提示`）标出三处偏差：① Select Draw 票卡缺设计稿的"缺口"（撕票半圆）；② 广告区应距页面左右有间距；③ 报错提示与设计不一致。设计值经 Figma REST（figma-rest-token）逐节点核对（`/tmp/kl-261454/`：node.json + 26:1521/26:1548/26:1561/26:1650 DSL + 3x 导出图 + 缺口像素采样）。

**实际改动**

- `app/(tabs)/check.tsx` 票卡缺口：设计稿 26:1548 为整卡 Subtract（9.6×9.6 圆跨卡上下边缘各半，左 x=110.1，缺口透明露出父级白卡），旧实现 `top/bottom: -5` 让半圆被 `overflow:hidden` 全裁掉且用 #D9D9D9 实心。改为 `tearHoleTop/Bottom`（top/bottom: -4.8、`backgroundColor: Colors.surface`），与白大卡底色一致即视觉"挖洞"。
- `app/(tabs)/check.tsx` 广告边距：APNIC 广告卡包一层 `adSlot`（`marginHorizontal: Space.x8` = 12，与首页 adSlot 同口径；375 屏内 351 宽 = 左右各 12，对应设计 x=4447/4435）。`AdCard` 组件本身不加 inset，首页不受影响（实测首页广告仍 12/12、351 宽）。
- `app/(tabs)/check.tsx` Notice 报错卡（26:1650）：旧实现是白卡内 10px 棕字 `hint`；设计为独立红卡——351×58 r12、底 #EB3E3E@13%、描边 #EB3E3E 0.5、16×16 警告图标（左 10、垂直居中）+ Inter/Medium 14 #EB3E3E（左 38、两行）。文案对齐设计原字 "Please enter at least 4 digits to search(e.g. 6935,BT 236935)"。
- `src/assets/images.ts` + `assets/images/ic-warning.png`：新增 `icWarning`（设计 26:1647 "Attention (注意)" @4x 导出，#EB3E3E 红三角）。

**验证结果**

- `pnpm typecheck` / `pnpm lint` / `pnpm format:check` 全绿。
- Expo Web 8096（375×812）：`/check` 输入 2 位数字 → Notice 红卡渲染（left 16 / 宽 343，含 0.5 描边；与设计 12+12 内容边距一致，误差在描边线宽内）；Select Draw 票卡上下各露出白色半圆缺口（x≈110）；APNIC 广告卡 left/right 各 16（12 边距 + 卡片自身在 ScrollView 内）。首页 `/` 回归：广告卡仍 12/12、351 宽，无回归。

**待跟进**

- 缺口在原生端的"透出白卡"依赖票卡父级白大卡底色恒为白（Colors.surface）；若未来主题换色需同步。

### 2026-12-28 Lotteries tab（彩种中心 `/history`）按设计 40:4138 还原 + TabBar/PageHeader 共享组件对齐

**目标与风险**
Lotteries tab（`app/(tabs)/history.tsx`）按 Figma 40:4138（彩种中心页）整页高还原；设计值经 Figma REST（figma-rest-token）逐节点核对（`tmp/figma-404138/`：node.json + props.txt + 参考图）。改动涉及 4 个共享组件/工具，除本页外会波及其余 3 个 tab，需逐页复验无回归。

**实际改动**

- `app/(tabs)/history.tsx`：整页重写——标题区（Kerala State Lotteries 20/700 + 副题 12/400 #5E6662，页头底→标题 15）；Weekly/Bumper 分类分段卡（351×44 白底 r12 1px 描边，选中列 14/600 主色 + 底部 116×2 `#075B49` 指示线贴列内 left 27）；彩种卡列表（351×170 r12 白底 1px #000@10%，卡间距 12）。卡内结构按 DSL 40:4152/40:4162：顶行(星期徽章 24×24 r4 #FBC64E + 星期 12/400 左 / 时间或"Draws today"胶囊右) → 名称 20/700 + 马拉雅拉姆副名 12/400(间距 8) + 奖金额(#FEF3C7 r6 #92460D)/票面价(#F2F2F2 r6 #5E6662)双胶囊(间距 6/8) → 分割线 1px #000@10% → 底行"Weekly Draw · 3:00 PM" 12/400 左 + "View Details ›" 12/600 主色 右。时间展示层 `15:00`→`3:00 PM`（`formatDrawTime` 12 小时制）。"Draws today" 判定用 Asia/Kolkata 当日星期（`todayWeekdayInBusinessTz`），命中当日彩种卡右端渲染绿胶囊（#E8F3EB，4×4 点 + 12/400 主色），其余卡渲染灰时间胶囊（#5F5F5F@9%）。
- `src/utils/format.ts`：新增 `todayWeekdayInBusinessTz()`（Asia/Kolkata 当日 1=周一…7=周日）。
- `src/components/PageHeader.tsx`：新增 `withHeaderShadow` prop（页头行投影 0/1 r2 #000@10%，web boxShadow / 原生 shadow*）；logo 圆角改 6（40:4269）、字标图改 134×12（40:4291）、Results 行距 8 + 14/600。Lotteries 页改用 `withHeaderShadow`（设计 40:4266 页头为投影、无 1px 灰线）。
- `src/components/TabBar.tsx`：按 40:4231 标签栏 DSL 对齐——整栏 60 高（上下各 8 内边距）、图标 24→28×28、标签 12/lh11 固定 16 高（12:235 区段）。4 个 tab 共用，选中态仍为 12/600 主色 + 选中图标素材。
- `src/components/AdCard.tsx`：修复未提交的坏行（`inset ? styles.cardInset : null` 的 `inset`/`cardInset` 均不存在，挡全仓 typecheck），改为 `[styles.card, h ? { height: h } : null]`。

**验证结果**

- `pnpm typecheck` / `pnpm lint` / 5 个改动文件 `prettier --check` 全通过。
- Expo Web 8095（375×812 mobile 视口）渲染 `/history`：Weekly 与 Bumper 两态逐节点量取（标题 y75、副题 y105、分段卡 133、卡 189/371、指示线 x40 116×2、胶囊底色、TabBar 28 图标 60 高、页头投影）与 40:4138 DSL 一致；横向无溢出；长名（Suvarna Keralam 等 5 个）不截断。
- 脚本验收：`tmp/figma-404138/design.json`（36 项，5 类）+ `render.json` 跑 `scripts/check.py` → **pass / 100 分，0 差异**。
- 其余 3 个 tab（首页/搜索/设置）共享 PageHeader/TabBar，改动均为尺寸/圆角/行距微调，方向与设计一致；整页回归截图本次未逐张重做。

**待跟进**

- 原生（iOS/Android）端 shadow/elevation 与 web boxShadow 表现可能略有差异，真机需抽查页头投影与 TabBar。
- `tmp/figma-404138/` 为本次验收临时目录（参考图 + DSL 快照 + design/render.json），可随下次验收覆盖。

### 2026-12-28 首页顶部今日卡（12:392）对齐 + Explore 卡间距/半圆修订（用户标注稿）

**目标与风险**
用户逐条标注修订首页：① 今日卡（12:392）对齐设计稿；② Explore 卡左右外边距 10、卡间距 8（此前 12/11 使卡偏窄）；③ 票条小半圆须贴卡片左右边缘、做成"透明裁穿"（透出页面背景 #EFF5F1），此前灰色实心圆且随固定 186 宽票条定位在卡变宽后跑到卡内；④ 两行卡间距按标注 40。

**实际改动**

- `src/components/TodayDrawCard.tsx`：全部文本/区块改按 12:392 DSL 绝对定位——"Today's Draw" 12/600 @0.7 (10,10)、名称 24/700 (10,31)、状态 pill（白 r12 h24，4×4 #075B49 点 + 12/400 黑字）(276,10) 贴右上、meta 行 (11,64)（票券 14 + 期号 12/600 左 / 时钟 14 + 时间 12/400 @0.7 右）、白内卡 (10,93) 331×50（插画 35×34 @ 内(10,9)、标题 16/700 @ x87 y10、副 12/400 灰 y33）、source 行 12/400 @0.5 (11,153)。
- `app/(tabs)/index.tsx`：Explore 网格 `marginHorizontal 12→10`、`columnGap 11→8`、`rowGap→40`（用户标注），`gridCol` 宽度 `calc((100% − 8px)/2)`。
- `src/components/LotteryCard.tsx`：票条/虚线改随卡宽铺满（`stripWrap` 左右贴边、虚线 left/right 7）；两个小半圆改贴卡左右边缘（圆心 `left:-5` / `right:-5`，10×10 下半咬进绿条）、填充改 `Colors.background`（#EFF5F1）= 透明裁穿透出背景；中部三行文本按 66:4322 设计坐标（y36/55/74）绝对定位、`includeFontPadding:false`。

**验证结果**

- `pnpm typecheck` / `pnpm lint` / `pnpm format:check` 全绿。
- 本机 8082（375×812）：今日卡各区块位置与设计 12:392 一致；Explore 卡左右 10 间距、卡宽自适应变宽；半圆实测背景色 rgb(239,245,241)=#EFF5F1、圆心贴卡左右边缘（left -5 / 右贴边）；绿虚线 #37A77D 与绿票条顶边紧贴（虚线 y=96 / 绿条 y=97）、绿不盖线、无白缝。

**待跟进**
行间距 40 为按用户标注稿取值（设计 DSL 原值约 10），若后续以 DSL 为准需回调。

### 2026-12-28 设置页 UI 按新设计稿还原（40:3398 / 40:3987）+ Switch 抽公共组件

**目标与风险**
设置页设计稿已更新为 40:3398（开关 ON + System 选中整页态）与 40:3987（开关 OFF 组件态），整页 Light 选中态在 40:3790。新版设计移除了 Language 行与展开式隐私说明，Alerts/官网/Privacy 各为独立卡片（351 宽 r12 白底 1px `#000@10%` 描边），Appearance 分段卡选中列底部加 74×2 `#075B49` 指示线。开关需抽成可复用组件，RN 原生 `Switch` 不支持 iOS 双态配色，须自绘。

**实际改动**

- `src/components/Switch.tsx`（新增公共组件）：iOS 风格开关。轨道 40×24 r12；开 = `#00A361` 轨 + 白钮居右（偏移 3）；关 = `#DFE4DE` 轨（1px `#727872` 描边）+ 灰钮居左。圆钮横移用 `Animated.spring`（useNativeDriver，只给 tension/friction 一组，避免与 bounciness 同时传触发 invariant）。`accessibilityRole="switch"` + `checked` 状态。
- `src/theme.ts`：新增 `switchOn #00A361` / `switchOff #DFE4DE` / `switchOffKnob #727872`（取自 40:3512/40:3790 DSL fills）。
- `app/(tabs)/settings.tsx`：按新设计重写布局——标题 20/700；Draw alerts 单行独立卡（铃铛 16×20 渐变素材）；Appearance 组标题 14/600 + 三列分段卡（选中 14/600 `#075B49` + 列内居中 74×2 绿线）；官网卡与 Privacy 卡各自独立；版本行 12/400 lh14 + 免责段落 12/400 lh16（文案含设计稿自带连排字符）。移除旧版 Language 行、展开式隐私说明、组卡内分隔线。卡片统一 r12 + 1px `strokeSoft` 描边。复验补间距：分段卡与官网卡间按 DSL 补 14（`officialCard`），实测各区块间距 14/12/14/12/14 与 40:3398 一致。

**验证结果**

- `pnpm typecheck` / `pnpm lint` 通过；三个改动文件 `prettier --check` 通过（format:check 报的 `index.tsx`/`draw-list.tsx` 为既有问题，未触碰）。
- Expo Web 8091 本机 375×812 视口渲染 `(tabs)/settings`，ON+System 与 OFF+Light 两态截图对照 40:3398/40:3790；`tmp/figma-settings/check.py`（design.json 31 项）跑通 **pass / 100 分**。
- 踩坑：`Animated.spring` 同时传 `bounciness` 与 `tension/friction` 会触发 invariant 崩页，只保留一组。

**待跟进**
`tmp/figma-settings/` 为本次验收临时目录（参考图 + DSL 快照 + design/render.json），可随下次验收覆盖；深色模式 token 映射（Appearance 实际切肤）仍为占位，选中仅持久化偏好。

### 2026-12-28 首页/搜索/设置页 UI 高还原（广告卡等比 + Explore 卡结构票条）

**目标与风险**
用户逐项指出首页偏差：广告栏要按 351:80 等比缩放（AD 角标左上、左上+右下双圆角）、Explore 小卡不写死宽度（随屏宽一行两个）、每张卡要有白虚线与两个 #D9D9D9 小半圆、语言胶囊箭头朝下。票条几何从 DSL 节点 13:444/13:443/13:440/441、66:4305 逐字核对，避免目测近似。

**实际改动**

- `src/components/AdCard.tsx`：`height` 改 `ratio`（默认 351/80，搜索页 351/50、设置页 351/56），onLayout 量宽等高比算高，广告图不再拉伸；AD 角标 35×20 #EAEAEA，左上贴卡片（`borderTopLeftRadius` r12 + 对角 r8），`badgeAlign="right"` 时镜像贴右上；文字 #38B1C9 12/500。
- `src/components/LotteryCard.tsx`：弃用整卡背景图改纯结构——白卡 + 水波水印（89.7×89.7 @ 卡相对 -27,24）+ 状态点/字（10/400 主色）+ 金色徽章（30×16 r5.3）+ 名称 14/700 / 星期 12/400 居中 / 期号·时间 12/400 左（66:4322 精确坐标）+ 底部票条（`exploreCardStrip` 186×33 @ -5,96 超卡裁切）；新增票条顶 4,4 白虚线（13:443 @ 条内 y=1）与左右两个 10×10 #D9D9D9 小圆（13:440/441，跨条顶上下各半）。`LotteryBadge` 改按 size 等比，`history.tsx` size=24 调用不破。
  - 用户两轮反馈修订：① 虚线按设计稿改为**绿色 #37A77D**（取票条顶色），绿背景不得上探盖线；② 绿票条顶边须**紧贴虚线下沿、无白缝**（stripBg top:0，虚线 top:-1，实测定稿虚线 y=96 / 绿条 y=97）。
- `app/(tabs)/index.tsx`：Explore 网格 `gridCol` 由写死 `width:170` 改 `width:'50%' + 内边距 5.5`，两列随屏宽自适应；广告卡调用去掉 height 传参。
- `app/(tabs)/check.tsx`：广告卡换 `searchAdApnic` 351:50、AD 角标右上（搜索页设计 13:1737 确有广告卡）。
- `src/components/PageHeader.tsx`：语言胶囊箭头 `chevronRight` → `chevronDown`（用户确认朝下）。

**验证结果**

- `pnpm typecheck` 通过；`pnpm lint` 0 error（余 1 个 TimeFilterPicker 既有 effect warning，与本次无关）。
- 本机 8082（375×812）：首页广告卡 351:80 等比、AD 角标左上双圆角、Explore 两列卡等宽自适应，票条虚线+两个小半圆与设计图一致；Search 页广告卡 351:50、AD 角标右上；语言胶囊箭头朝下。

**勘误（见下条）**
设置页（40:3398）设计里**没有广告卡**（40:3526 实为官网行卡片），本条"设置页广告卡 351:56"为误记，下一条已移除该 AdCard。

### 2026-12-28 Search/Settings 整页 UI 高还原（13:1192 / 40:3398）

**目标与风险**
Search 页（13:1192）与 Settings 页（40:3398）按 DSL 逐项还原；两处此前按旧布局实现（行序错位、Select Draw 灰卡、Settings 误加广告卡、官网行未横排）。票卡/开关/分段控件色值均取 DSL 原值。

**实际改动**

- `app/(tabs)/check.tsx`：行序改为 票号输入 → 日期行（右端日历图标 + **Reset 14/700 主色**）→ **Check 按钮行（#008365 绿钮 273×44 + 刷新钮 44×44 #E8F3EB）**→ OR 分割线 → Select Draw；Select Draw 卡改 `DrawCard` 结构：151×62 r11，选中态绿渐变 #087D51→#075B49（expo-linear-gradient），未选 #C7D1D1 灰底，右侧撕票竖虚线（白 30% 4,4）+ 上下两个 9.6×9.6 #D9D9D9 小圆，code 圆片 26×26（选中金底 / 未选白底）。
- `app/(tabs)/settings.tsx`：移除误加的 AdCard（设计无广告位）；Draw alerts 行换**铃铛图标**（32×32 r8 #E8F3EB）；Appearance 分段卡=白卡 h44 三列均分，选中=14/600 主色 + 底部 74 宽 2px 绿线（45:1960，无圆角背景块，与设计原稿一致）；官网行改独立白卡（351×56，globe-web 图标）并修 `flexDirection:'row'` 横排；行标签 12/600 黑 + 副文案 12/400 #5E6662；开关 40×24（#00A361 轨道）；Privacy 说明文案按 40:3568 原文。

**验证结果**

- `pnpm typecheck` / `lint` / `format:check` 全绿。
- 本机 8082（375×812）：Search 行序、Reset、绿票卡撕票细节与参考图一致；Settings 铃铛/分段绿线/官网横排行与参考图一致；Lotteries（/history）、draw-detail、lottery-history 复核渲染正常。

**待跟进**
A4 状态枚举映射、正式接口联调、OCR 相机、FCM/APNs 推送、深色模式 token 仍待后续；Settings 推送开关目前仅本地持久化用户意愿。

### 2026-12-28 首页卡片详情（21:2762 Partial 态）UI 还原

**目标与风险**
按 Figma `RjfahQTpUYjVirfXygD0NL` 节点 21:2762「首页卡片详情」还原 `/draw-detail` 的 Partial（Prize pending）态：白卡+金描边 #F9B91B、金色带（#FBC64E→#FBB40A r12 裁切）内三件奖杯装饰与 24/700 号码、verify 按钮改描边样式、隐藏 Find your number。风险：该页同时承载已公布态（23:184），须保持已公布态金色带与实心按钮不受影响。

**实际改动**

- `src/assets/images.ts`：新增 3 个素材出口 detail-banner-cup / -trophy / -trophy-small（69:5147/49/50 Figma REST 导出 @3x，节点自带透明度 0.17/0.6/0.2 已烘焙进 PNG）；`assets/images/` 落盘对应 PNG。
- `src/theme.ts`：新增 `goldBorder` #F9B91B、`verify` #008365（均取 21:2762 DSL，非截图取色）。
- `src/components/PrizeTierCard.tsx`：`isFirst && !amount` 判定待发布态——头行仅 "Partial · Prize pending"（14/600 lh14），卡片描边切金色，金色带内改用三件奖杯装饰（裁切在 r12 容器内，小奖杯顶部裁切与 DSL clipsContent 一致）；已公布态金色带结构与实心奖杯不变。
- `app/draw-detail.tsx`：Partial 态（status===PARTIAL）隐藏 NumberFinder；verify 按钮 Partial 态用描边样式（透明底 + #008365 描边/文字 r10 h46，设计 21:2810），已公布态保留实心；meta→卡 14、卡→按钮 23、按钮→about 22、about 标题 12/600，页边距 12；about 正文保留设计原文（含 "awinning" typo，21:2966）。
- `src/api/mock.ts`：`MOCK_DETAIL` 补 `res_kr_638`（Karunya · KR-638 · PARTIAL，一等奖仅号码 KA 814615，无金额/地区，对齐 21:2762 数据）。

**验证结果**

- 静态：`pnpm typecheck` / `lint` 通过（另一会话并发改动 LotteryCard.tsx 存在 1 个待其自修的 cardBg 类型错误，非本次范围）；Prettier 已格式化。
- 浏览器（本会话 8095，375×812 逻辑视口）：逐属性 DOM 测量与 21:2762 DSL 核对（金色带 327×60 r12 渐变端点、卡 351×112 金描边、按钮 351×46 r10 透明底、号码 24/700 ls3.6、装饰图坐标 69:5147/49/50），`.ui-verify/21-2762/design.json` + `render.json` 经 `check.py` 判定 pass（100/100，无未核对差异项；几何容差内 L2 金色带 325 vs 327）。
- 与参考图（REST 导出 750×1624）逐区对照：卡片、金色带奖杯、verify 按钮、About 区一致；卡顶无多余光晕（21:2801 DSL 为纯白底，另一会话按 23:184 加的顶光晕层已在待发布态关闭）。

**待跟进**

- 设计 21:2762 的 "About Results" 正文原文含 "awinning" typo，按设计保留；若产品要求修正需另行确认。
- 金色带宽实测 325（band 容器随卡片 p12 + 1px 描边收缩 2px），视觉无差，未单独补偿。

### 2026-12-28 时间筛选弹框（45:1037 单月日历 sheet）替换 check 页日期选择

**目标与风险**
按设计稿节点 45:1037「时间筛选-模态」实现底部单月日历弹框，替换 check 页旧的 `DateRangePicker`（区间选择 UI，非设计稿样式）。风险：旧组件被删除，需确认无其他使用方（全仓 grep 仅 check.tsx 一处）。

**实际改动**

- 新增 `src/components/TimeFilterPicker.tsx`：底部 sheet 单月日历（遮罩 + sheet 底 #F2F2F2、抓手 54×4、月份标题 Inter 700/16 + 下拉三角、左右 chevron #008365、星期表头/日期 Inter 14、选中日 30×30 圆 #075B49 白字、分割线 #000@0.10、footer 垃圾桶+Clear / Today）。色值与几何全部取自 45:1037 子节点 DSL（证据存 `.figma-acceptance/time-picker/`）。
- `src/theme.ts` 新增 token：`Colors.sheet`（#F2F2F2）、`Colors.handle`（#C5C4C5）、`Colors.accent`（#008365）。
- `app/(tabs)/check.tsx`：日期改可清空（`string | null`），接入 `TimeFilterPicker`；清空后 Draw Date 行与 Select Draw 卡显示 "Select a date"，Check 按钮禁用。
- 删除 `src/components/DateRangePicker.tsx`。

**验证结果**

- pnpm typecheck / lint / format:check 全绿。
- Web 预览 check 页打开时间筛选弹框，与 45:1037 参考图逐项比对（月份行/表头/网格/选中圆/footer 位置与色值），截图存 `.figma-acceptance/time-picker/`。

**待跟进**

- 弹框月份下拉三角（45:1212）的展开态（年份选择）已在「时间筛选弹框补年月手风琴视图（45:1708）」条目实现。
- 原生端（iOS/Android）弹框行为未验证，仅 Web 验证。

### 2026-12-28 时间筛选弹框补年月手风琴视图（45:1708）

**目标与风险**
用户指出：点标题「December 2026 ▼」下面面板要切换成年月选择。设计依据 45:1708（与 45:1037 同 375×395 弹框的第二态）：标题右侧 X 关闭、年列表 2026–2029（展开年显示 4×3 月份网格）。风险：年列表范围设计稿只给了 4 行，按「当前年 ~ +3」实现；Clear 后宿主与弹框选中态须同步（改用 `key` 重挂载替代 effect setState，消掉既有 lint warning）。

**实际改动**

- `src/components/TimeFilterPicker.tsx`：弹框壳改套 `Popup`（遮罩 fade + 内容底部 slide-up 动画，原自绘 absolute 遮罩/sheet 壳移除；`contentBg` 取 Colors.sheet #F2F2F2、`maxHeight 520`、contentScroll 取消 Popup 默认 20px 水平 padding 按设计坐标布局）；选中态改直接读宿主 `value`（删内部 selDate state 与 key 重挂载 hack，Clear 后自动取消选中）；删 `useSafeAreaInsets`（Popup 自带底部安全区 padding）。新增 `view: 'day' | 'year'` 切换——日视图点标题进年月视图；年月视图标题右侧 X（#5E6662 w2，45:1949）关闭弹框，再点标题回日视图。年行 Inter 600/16 #075B49 + 上/下折线（#075B49 w2，45:1897）；展开年 4×3 月份网格 87×30（行距 36，Jan..Dec Inter 500/14 #000，选中月 r8 #075B49 白字 700，45:1923）；标题下与年块间 1px 分割线 #000@0.10（45:1895/1929/1934）；年月视图按 45:1708 无 Clear/Today footer。选月份回日视图。
- `app/(tabs)/check.tsx`：Draw Date 行（13:1605）重构为外层 View + 两个平级 Pressable（左侧日期+日历钮、右侧 Reset），消除 RN Web 下 `<button>` 嵌套（原 Reset 嵌在整行 Pressable 内，web 报 "button cannot contain a nested button"）；移除 `TimeFilterPicker` 的 `key`（不再需要重挂载同步）。

**验证结果**

- `pnpm typecheck` / `eslint`（本组件 + check.tsx）0 error 0 warning。
- Web 8093 无头 CDP：开合动画实测内容容器 translateY 365→208→149→68→22→4→0（200ms，Popup 曲线）；日视图点标题 → 年月手风琴（2026 展开 4×3 月网格 Dec 绿选中、2027/2028/2029 收起、块间分割线、无 footer）与 45:1708 一致；点 Mar → 回日视图「March 2026」；X/遮罩/抓手关闭弹框；Clear 后重开无选中圈、宿主显 "Select a date"。DOM 实测年月视图 4 列月份网格 Dec 格右缘 360（sheet 右缘 375，取消 Popup 默认 20px 水平 padding 后无溢出）。`design.json`/`design-year.json` + `render.json`/`render-year.json` 经 `check.py` 均 pass（100 分，证据存 `.figma-acceptance/time-picker/`）。

**待跟进**

- 原生端未验证（年月视图与日视图均仅 Web 验证）。

### 2026-12-29 时间筛选弹框：左右滑切月 + 手风琴互斥/展开收起动画

**目标与风险**
用户要求：日视图面板除顶部左右 chevron 外，支持左右滑动切月；年月手风琴互斥（同时只展开一个年），展开/收起加动画。风险：项目无 gesture-handler/reanimated 依赖，只能用 RN 内置 `PanResponder` + `Animated`；`height`/`rotate` 不支持 native driver（须 `useNativeDriver: false`）。

**实际改动**

- `src/components/TimeFilterPicker.tsx`：
  - 互斥手风琴：`expanded` 状态改 `number | null`（默认当前年），点已展开年收起（置 null），点其他年切换，任一时刻最多一个年块展开。
  - 手风琴动画：每块独立 `Animated.Value` 高度（0↔`MONTH_GRID_OPEN_H` 112）+ 箭头 `rotate`（0↔180°，朝下路径旋转成朝上），`Animated.timing` 220ms `Easing.out(cubic)`，`useNativeDriver: false`（height/rotate 不支持原生驱动）；首次进入年月视图直接就位不播动画（`animsInitRef`），切回日视图复位标记。
  - 左右滑切月：日视图日历区套 `PanResponder`（横向位移 >12 且 >纵向 1.5 倍时接管），拖拽中日历区 `translateX = dx*0.6` 跟手；松手按位移 >40px 或速度 >0.5 切月（左滑下月/右滑上月，`changeMonth` 越界换年，与 chevron 共用）。
  - `YearChevron` 去掉 `up` prop，只渲染朝下路径，展开态由父级 Animated 旋转 180°。

**验证结果**

- `pnpm typecheck` 通过；eslint 本组件 0 error 0 warning（`useCallback` 稳定 `changeMonth` + panResponder deps 补齐）。
- Web 8093 无头 CDP（`Input.dispatchMouseEvent` 真鼠标手势，证据脚本在 `/tmp`）：
  - 右滑屏内实测：Dec 2026 → Nov 2026 → Oct 2026（上一版右滑不翻月为测试端点移出 375px 视口后 move 事件丢失的测试假象，非代码 bug；起终点保持在屏内即正常）。
  - 手风琴：2026 默认展开（网格 h=112），点 2027 时 2026 收起（h→0）、2027 高度逐帧 0→2→44→86→101→111→112（220ms 动画）；再点 2027 收起（互斥）。

**待跟进**

- 原生端（iOS/Android）滑动手势与手风琴动画未验证，仅 Web。

### 2026-12-29 启动页与应用图标换新（K 徽标主题，Agnes 生图）

**目标与风险**
应用图标直接用首页左上角 K 徽标（绿底圆角方块 + 白 K 票根齿边 + 金黄斜杠 + KERALA 字标），启动页基于同一徽标生成，图形语言与首页品牌统一。风险：①Expo 单一 `splash.image` 会按平台导出各尺寸，素材需足够大且背景与 `backgroundColor` 一致，避免原生启动闪白；②Android 自适应图标此前写死橙色 `#F56A32`，与新图标不搭，需一并换成品牌深绿。改动只动 `app.json` 与两张素材，不触 JS 逻辑（原生 prebuild 资源不走 `images.ts` 出口）。

**实际改动**

- `assets/images/icon.png` 换为 K 徽标版（1024×1024，Agnes image-2.5-flash 以首页 logo 裁切图为参考 i2i 生成，深绿满幅圆角方块 + 白 K + KERALA）；`assets/images/splash.png` 换为 K 徽标启动页（1472×2624 @9:16，竖版浅绿→深绿渐变 + 居中 K 徽标 + 柔金光晕）。
- `app.json`：`expo.icon` 指向新图标；新增 `expo.splash`（`image` + `backgroundColor:#075B49` + `resizeMode:contain`）；`android.adaptiveIcon` 背景色由 `#F56A32` 改为品牌深绿 `#075B49`，并加 `foregroundImage` 指向新图标（避免 Android 裁切徽标）。
- 品牌色取 `src/theme.ts` 的 `primary #075B49`，与徽标绿底一致。

**验证结果**

- `expo config` 已解析到 `icon` / `splash` / `adaptiveIcon.foregroundImage`。
- `pnpm lint` 0 error（4 条既有 warning）。`pnpm typecheck` 报 `TimeFilterPicker.tsx` 的 `gridH` 未定义，属既有问题，与本次改动无关（本次未改任何 TS）。
- 原生 prebuild 导出未在本机执行；图标/启动页的视觉效果需在 Android/iOS 冷启动或 EAS 构建后确认。

**待跟进**

- 如需更贴合各设备像素（iPhone X 1125×2436、Android 各密度），可再按平台出 `@1x/@2x/@3x` 版本；当前用单张大图 + `contain` 已够用。
- Android 自适应图标会把 `icon.png` 当圆角安全区裁切，圆角方块徽标可能被裁角，EAS 构建后检查；如需完美可单独出一版去圆角的 adaptive foreground。

### 2026-12-29 Search 页票号校验改失焦触发（聚焦中不打扰）

**目标与风险**
原校验提示（Notice 红卡 + 输入框红描边）随输入实时触发，边打字边弹提示打扰。改为：输入框失焦（blur）后才做校验并显示提示，聚焦编辑过程中不显示。

**实际改动**

- `app/(tabs)/check.tsx`：新增 `ticketFocused` 状态（`onFocus`/`onBlur` 维护）；`showHint` 由 `非空 && 非法` 改为 `!ticketFocused && 非空 && 非法`。

**验证结果**

- `pnpm typecheck` / eslint / `prettier --check` 全部通过。
- Web 8092 实测：聚焦中输入非法值 YU → 提示隐藏、无红描边；失焦后（值仍 YU）→ 提示显示 + 红描边 `#EB3E3E`；合法值失焦无提示。
- 坑：Web 端 `document.body.click()` 不会转移焦点（RNW 下 body 不可聚焦），验证失焦需真实点其他可聚焦元素或 `blur()`。

**待跟进**

- 原生端 `onBlur` 触发时机（键盘收起、切页）未真机验证。

### 2026-12-29 Search 页 Select Draw 票卡改吸附轮播（点选高亮 + 该卡滚到最左）

**目标与风险**
Select Draw 区原为普通横向 ScrollView。按参考交互改为「非循环、不自动播放、滑动吸附；点击对应卡高亮，并把该卡滚到视图最左侧」。风险：RNW 0.21 的 ScrollView 不透传 `snapToInterval`（原生才生效），且 `StyleSheet.create` 会剥掉 `scrollSnapType` 这类非 RN 属性，Web 端吸附需另走 CSS scroll-snap；路由文件具名 `export const` 会触发 Expo Router SSR loader 执行报 `is not defined`。

**实际改动**

- `app/(tabs)/check.tsx`：
  - 新增模块常量 `DRAW_CARD_WIDTH = 151`、`DRAW_CARD_GAP = 10`（**不导出**——路由文件具名导出会被服务端 loader 特殊处理导致 SSR 报 `DRAW_CARD_GAP is not defined`）。
  - 票卡行 `ScrollView` 加 `snapToInterval={DRAW_CARD_WIDTH + DRAW_CARD_GAP}`（原生端滑动吸附）；Web 端 `style` 内联传 `scrollSnapType: 'x mandatory'`、每个卡项内联 `scrollSnapAlign: 'start'`（RNW 会把内联对象原样落到 CSS，`StyleSheet.create` 则不会）。
  - 票卡间距由 `drawRow.gap` 改为 `drawItem.marginRight`（snap 间隔以「卡宽 + 间距」计算，margin 口径更稳）。
  - 点选逻辑：`onPress` 除切换 `selectedLotteryCode` 外，`drawScrollRef.scrollTo({ x: index * (卡宽+间距), animated: true })` 把被点卡滚到最左侧（末张卡受内容边界钳制停在最大 scrollLeft，正常轮播行为）。
- 票卡项由直接渲染 `DrawCard` 改为外包一层 `View`（承载 web 端 snap-align 与间距）。

**验证结果**

- `pnpm typecheck` / eslint / `prettier --check` 全部通过。
- Web 8092 实测：容器 `scroll-snap-type: x mandatory`、6 个卡项均带 `scroll-snap-align: start`；点第 3 张（index 2）后 `scrollLeft = 322`（= 2×161，精确对齐）；程序化滚到非吸附点 100 → 自动吸附回 161（卡边界）；点末张卡停在可滚末端 455（内容边界钳制，符合预期）。

**待跟进**

- 原生（iOS/Android）`snapToInterval` 吸附与点选滚动未真机验证，仅静态检查通过。

### 2026-12-29 时间筛选弹框：日期网格改平分宽 + 默认展开当前年 + 三联滑切月 + Popup 避让系统导航栏

**目标与风险**
真机（Android）反馈 4 点：①日期网格写死 `width: 50`，窄于 375 的机型 7 列放不下变成 6+1 错行，要求改为平分容器宽；②每次打开面板默认展开当前选中年的年份块；③左右滑切月拖动时相邻月是空白，要求能看到上月/下月数据；④Popup 内容统一避让 Android 系统导航栏（全屏 Modal 下底部被导航栏遮挡）。风险：`useWindowInsets` 在本仓 RN 0.88.1 构建中类型与运行时均未导出（查证 `types_generated/index.d.ts` 无此 API），改从 `react-native-safe-area-context` 的 `initialWindowMetrics`（启动时系统窗口 insets）兜底。

**实际改动**

- `src/components/TimeFilterPicker.tsx`：
  - 布局平分：`weekday`/`cell` 由 `width: 50` 改 `flexGrow: 1 + flexShrink: 0 + flexBasis: '14.28%'`（每行恰好 7 列等宽撑满容器）；`monthCell` 由 `width: 87` 改 `flexBasis: '25%'`（每行 4 列平分）。注：纯 `flex: 1`（basis 0）在 wrap 容器里 35 格会挤成一行，必须用百分比 basis。
  - 默认展开当前年：`visible` 变 true 时同步 `expanded = year`，用渲染期状态调整（`lastVisible` 对比 setState，React 官方推荐模式）而非 effect（避免 `set-state-in-effect` 级联渲染告警）。
  - 三联滑切月：日视图改为「上一月/当月/下一月」三页并排轨道（`swipeMask` overflow hidden 裁剪 + 内层 `marginLeft: -maskW` 使当月居中），`swipeX` 1:1 跟手；松手按 25% 页宽/速度判向，先 `Animated.timing` 滑到相邻页再 `changeMonth` 换月并复位回当月居中。拖动全程相邻月数据可见，消除翻月空白。
  - `panResponder` 去掉手动 `useMemo`（项目启用 React Compiler，手动 memo 的 deps 无法被编译器保留报 `preserve-manual-memoization`，改由编译器自动优化）。
- `src/components/Popup.tsx`：底部 padding 改 `Math.max(useSafeAreaInsets().bottom, initialWindowMetrics?.insets.bottom ?? 0, 16)`——safe-area 实时 insets 与启动时系统窗口 insets（Android edge-to-edge 下含导航栏高度，Modal 内 safe-area 取不到时兜底）取最大，统一避让系统导航栏。

**验证结果**

- `pnpm typecheck` / eslint 两文件 0 error 0 warning。
- Web 8093 无头 CDP：375 与 360 两种视口下日期网格均 7 列 5 行（W=375 列宽 50.1×7、W=360 列宽 48×7，`flexBasis` 平分）；年月视图月份行 4 列（W=375 列宽 87.8，右缘 363 不溢出）；打开面板进年月视图当前选中年 2026 默认展开（网格 h=112，2027/2028/2029 收起）；日视图轨道 DOM 实测 3 页并排（p0=上月 26–31 开头、p1=当月 1 号、p2=下月，各页 375 宽）；Popup 内容区 `paddingBottom` Web 下 16（无系统导航栏，取兜底值，Android 实机将取导航栏高度）。

**待跟进**

- 第④点（Android 系统导航栏避让）与真机手势未验证，仅 Web 验证。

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
