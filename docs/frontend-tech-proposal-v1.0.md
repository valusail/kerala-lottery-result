# Kerala Lottery Results 前端技术方案

**文档版本** v1\.0　**编写日期** 2026\-12\-25

**输入依据** Kerala Lottery Results PRD、产品设计稿、官方结果页结构和后端采集约束

**适用端** Expo React Native App，兼容 iOS、Android、Web

**责任边界** 前端只调用自有后端 API，负责查询、展示、号码核验和来源追溯。前端不直连 Kerala 官网，不处理 HTML，不下载或解析 PDF，也不调用爬虫管理接口。

## 1\. 目标与范围

首版形成“查看开奖结果—选择历史期次—核验号码—追溯来源”的查询闭环。用户无需登录、付费或授权通知即可查看已经入库的结果。

- 首页展示最近结果和数据状态

- 历史页按彩票类型和日期筛选期次

- 详情页展示奖级号码、版本、更新时间和完整性

- 核验页支持单个或批量号码核验

- 来源页展示官方来源、抓取时间、解析版本和校验摘要

- 提醒属于用户主动授权能力，前端只消费后端订阅状态

## 2\. 产品目标与前端体现

## 3\. 技术栈与工程结构

- Expo SDK 58、React Native、TypeScript、Expo Router

- TanStack Query 管理服务端状态，Axios 统一 HTTP 客户端

- React Hook Form 或受控表单承载号码核验输入

- 设计稿颜色、字号、间距、圆角和阴影集中在 `src/theme`

```Plain Text
app/(tabs)/index.tsx       最近结果
app/(tabs)/history.tsx     历史期次
app/(tabs)/check.tsx       号码核验
app/(tabs)/settings.tsx    设置及提醒入口
app/draw-detail.tsx        结果详情
src/api/client.ts
src/api/results.ts
src/components/results/
src/components/check/
src/hooks/useResults.ts
src/hooks/useResultDetail.ts
src/hooks/useTicketCheck.ts
src/models/result.ts
src/theme/
src/utils/ticket.ts
```

API 层只返回 DTO，页面通过 selector 转为展示模型，避免页面依赖后端字段命名。

## 4\. 功能模块

## 5\. 页面、路由和深链

路由守卫只处理参数合法性和资源状态。公开查询无需登录。缺少 resultId 时回到历史页并显示恢复提示，资源不存在时显示 404 空态，资源不可展示时显示状态页。深链参数需要 URL 解码、长度限制和字符白名单校验。

## 6\. API 接口契约

```Plain Text
GET /api/v1/config
GET /api/v1/home
GET /api/v1/lotteries
GET /api/v1/lotteries/{gameKey}
GET /api/v1/draws?page=1&pageSize=20&gameKey=ONAM&fromDate=2026-01-01&toDate=2026-12-31&statusGroup=FULL
GET /api/v1/draws/calendar?fromDate=2026-01-01&toDate=2026-12-31
GET /api/v1/draws/recent?limit=10
GET /api/v1/draws/today
GET /api/v1/draws/upcoming?gameKey=ONAM&limit=20
GET /api/v1/draws/{drawId}
GET /api/v1/draws/{drawId}/results?expectedRevision=3
POST /api/v1/tickets/recognize
```

通用响应为 `{code, success, msg, data}`，成功码是字符串 `0000`。请求通过 `Accept-Language` 选择英文 `en`、印地语 `hi`、泰米尔语 `ta` 或 Malayalam `ml`，默认使用英文。日期使用 ISO 8601，号码按字符串传输。分页使用 `page` 和 `pageSize`。

**号码核验行为**

服务端配置 `serverTicketCheck=false` 时，前端读取 `/draws/{drawId}/results` 的 `entries`，分别按 `FULL` 或 `SUFFIX` 规则在设备端完成号码匹配。`available=false` 时显示未确认状态，不判定为未中奖。票面识别通过 multipart 字段 `image` 调用 `/tickets/recognize`，识别结果需要用户确认。

**错误响应**

```Plain Text
{"code":"0001","success":false,"msg":"Invalid request parameters","data":null}
```

前端按 code 做稳定映射，message 只作为兜底文案，不直接展示内部堆栈。

## 7\. TypeScript DTO 与展示模型

```Plain Text
export type ResultStatus =
  | 'PENDING' | 'PARTIAL' | 'PROVISIONAL' | 'COMPLETE' | 'CORRECTED'
  | 'PARSE_FAILED' | 'UNAVAILABLE' | 'REVIEWING';

export interface ResultSummary {
  id: string;
  lotteryCode: string;
  lotteryName: string;
  drawNo: string;
  drawDate: string;
  status: ResultStatus;
  version: number;
  updatedAt: string | null;
  completeness: { expected: number | null; actual: number; isComplete: boolean };
}

export interface PrizeGroup {
  tier: string;
  label: string;
  amount: string | null;
  numbers: string[];
}

export interface ResultDetail extends ResultSummary {
  prizes: PrizeGroup[];
  notes: string[];
  source: { provider: string; resultUrl: string | null; pdfSha256: string | null; fetchedAt: string | null; parserVersion: string | null };
}

export interface TicketCheckItem {
  ticketNumber: string;
  matched: boolean;
  prizeTier: string | null;
  prizeAmount: string | null;
}
```

## 8\. React Query 缓存与请求策略

- lotteries 的 staleTime 为 30 分钟，结果列表为 60 秒，详情为 5 分钟，来源信息为 10 分钟

- 不做无上限轮询。PENDING 或 PARTIAL 只按后端 nextPollAfter 最多轮询 3 次

- 页面离开后停止轮询，查询 key 使用 results、result 和 result\-source

- 下拉刷新调用 invalidateQueries，号码核验不写入结果详情缓存

- 网络错误保留旧数据并提示“数据可能不是最新”，首屏无缓存时显示重试态

## 9\. 状态机与状态映射

状态标签同时使用文字、图标和颜色，不能只依赖颜色表达。

## 10\. 号码核验交互

- 输入框允许数字、空格、逗号和换行，提交前统一转为纯数字字符串

- 按彩票配置校验号码长度和字符集，超长、空值、重复项在本地拦截

- 单次最多 100 个号码，超过时分批请求或提示减少数量

- 提交时按钮进入 loading，防止重复提交。失败时保留输入并显示重试

- 结果分为中奖、未匹配、无法判断三组。PARTIAL、PENDING 和 UNAVAILABLE 禁止显示“未中奖”结论

- 分享只包含公开结果，不带内部 PDF 地址或请求标识

## 11\. Loading、空态、错误和重试

- 首次加载使用骨架屏，避免整页闪烁

- 历史无数据显示筛选条件和清除筛选按钮

- 404 显示“期次不存在”，解析失败显示“官方数据暂不可用”，网络失败显示重试按钮

- 分页底部区分加载更多、已到底和加载失败

- 全局错误边界提供返回首页操作，日志上报 requestId、路由和版本，不上报完整号码

## 12\. 设计系统与无障碍

- 以设计稿颜色、排版、卡片层级、按钮状态和间距为单一来源，抽取 tokens\.ts

- 支持 Dynamic Type、屏幕阅读器 label、焦点顺序和至少 44x44pt 的点击区域

- 号码列表使用清晰分组，提供复制按钮和无障碍读法

- 支持浅色和深色主题，状态标签提供文字、图标和颜色三重信息

- Web 端支持键盘操作，弹层支持 Escape 关闭和焦点回收

## 13\. 多环境配置

```Plain Text
EXPO_PUBLIC_API_BASE_URL
EXPO_PUBLIC_APP_ENV=local|test|staging|production
EXPO_PUBLIC_SENTRY_DSN
```

配置通过 Expo environment variables 注入，生产包禁止回退到测试地址。Axios 设置超时、取消请求、统一 requestId，并处理 401、429 和网络不可达。前端不保存官网凭据和 CAPTCHA 信息。

## 14\. 测试方案

- 单元测试覆盖日期格式化、号码标准化、状态映射、分页合并和错误映射

- 组件测试覆盖列表、详情、部分结果提示、号码核验分组、空态和重试

- Mock Service Worker 或 Axios mock 覆盖成功、超时、429、PENDING、PARTIAL、PARSE\_FAILED

- Expo Router 深链测试覆盖合法参数、缺参、非法字符和返回恢复

- Android、iOS、Web 验证首页、历史筛选、详情、核验和来源追溯

- 验收记录区分静态检查、模拟接口和真实环境，不以 Mock 结果替代真实后端联调

## 15\. 构建发布

- CI 执行 TypeScript、ESLint、格式化、单元测试和 Expo export

- 通过 EAS 分别构建测试和生产 profile，环境变量和 API 地址由 profile 管理

- 发布前验证深链、版本号、崩溃上报、缓存清理和接口兼容性

- 生产发布采用灰度或分阶段更新，保留上一版本回滚包

## 16\. 风险与假设

1. 后端 DTO 字段和状态枚举需要向后兼容，新增状态时前端显示通用“处理中”

2. 官方页面和 PDF 版式变化由后端解析器吸收，前端只依赖标准化结果

3. 号码长度和奖项规则由后端彩票配置下发，前端不硬编码业务规则

4. 本方案不包含验证码处理、爬虫执行、PDF 存储和数据库写入

5. 设计稿未提供的交互采用系统默认返回、重试和无障碍行为，联调时以最终设计稿补齐视觉细节
