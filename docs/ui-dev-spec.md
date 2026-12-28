# Kerala Lottery Results — 前端 UI 开发规范（基于 Figma 设计稿整理）

**用途**：开发时不再频繁读取 Figma，直接按本文档 + 附件实现；也可据此直接建 Expo 项目还原。
**数据来源**：Figma `RjfahQTpUYjVirfXygD0NL` 节点 `22:174`（Kerala section，已确认 2026-12-28 12:45 UTC 后无变更）：

- 完整 DSL 不进仓（约 4MB），需要精确色值/布局时用以下命令拉取到 `figma/section.dsl.json` 本地文件：
  `curl -H "X-Figma-Token: <PAT>" "https://api.figma.com/v1/files/RjfahQTpUYjVirfXygD0NL/nodes?ids=22:174"`
- 布局树转储脚本见 `~/Downloads/Kerala Lottery - v1.0/figma/layout-trees.txt`（本地留档，含色值/字号/圆角）

> ⚠️ 本文档标注 `[待确认]` 的项对应《设计稿疑问清单.md》中的 A/B 级问题，实现时先按建议值做，对齐后替换。

---

## 1. 全局 Design Tokens（从 DSL 统计提取，勿目测）

### 1.1 颜色

| Token              | 色值                              | 用途（DSL 中出现频次）                               |
| ------------------ | --------------------------------- | ---------------------------------------------------- |
| `bg-app`           | `#EFF5F1`                         | 页面底色（所有屏幕 fill）                            |
| `bg-card`          | `#FFFFFF`                         | 卡片/标签栏背景                                      |
| `bg-card-alt`      | `#EEF1F0`                         | 次级卡片/分组头                                      |
| `bg-tint`          | `#E8F3EB`                         | 选中态/强调底                                        |
| `brand-primary`    | `#075B49`                         | 主绿（Logo、tab 选中文字、主按钮）                   |
| `brand-primary-5`  | `#075F4A @ 5%`                    | 图标容器底色（alpha 0.05 渐变）                      |
| `brand-success`    | `#008365`                         | 成功/发布状态                                        |
| `brand-deep`       | `#097A62`                         | 深青强调                                             |
| `text-primary`     | `#000000`                         | 标题正文                                             |
| `text-secondary`   | `#5E6662`                         | 次级文字（未选中 tab、副标签）                       |
| `text-hint`        | `#5F5F5F @ 9%`                    | 占位/提示                                            |
| `border`           | `#D9D9D9`                         | 分割线                                               |
| `border-soft`      | `#EAEAEA` / `#C7D1D1`             | 浅分割                                               |
| `gold`             | `#FBC64E` / `#FEC042` / `#FBB620` | 奖金/奖杯（三个近似值并存，**需设计师统一到 1 个**） |
| `amber-bg`         | `#FEF3C7`                         | 提示底色（配套文字 `#92470D`）                       |
| `status-published` | `#038A01`                         | 已发布                                               |
| `status-corrected` | `#38B1C9`                         | 已更正                                               |
| `status-pending`   | `#0050A9`                         | 待发布                                               |
| `error`            | `#EB3E3E` / `#FD5805`             | 错误（两值并存，**需统一**）                         |
| `white-18`         | `#FFFFFF @ 18%`                   | 毛玻璃/浮层                                          |

### 1.2 字体（Inter 为主；状态栏文字为 SF Pro Text）

| Token            | 规格                                    | 用途                       |
| ---------------- | --------------------------------------- | -------------------------- |
| `t-title`        | Inter 20/24 Bold, lh 同字号             | 页面大标题                 |
| `t-card-title`   | Inter 16 SemiBold (600), lh 14–19       | 卡片标题、按钮文字         |
| `t-body`         | Inter 14 Medium/SemiBold, lh 11–20      | 正文、强调值               |
| `t-body-regular` | Inter 14 Regular, lh 14                 | 号码值、普通正文           |
| `t-caption`      | Inter 12 Regular/Medium/SemiBold, lh 11 | 副标签、tab 文字、日期     |
| `t-tag`          | Inter 10–11.13 SemiBold                 | 状态小标签（Published 等） |
| `t-number`       | Inter 24 Bold, ls +3.6                  | 号码高亮展示               |
| `status-bar`     | SF Pro Text 15 Semibold, ls -0.3        | 仅系统栏，不用管           |

字号阶梯实测值：10 / 11 / 12 / 14 / 16 / 20 / 24。

### 1.3 圆角（DSL 高频值）

- 卡片：`10`（143 处，最高频）与 `12`（57 处）
- 小组件/标签：`6`（141 处）
- 输入框：`14`
- 胶囊/图标容器：`100` / 自适应（如 `158` = 半圆）
- 统一建议：`radius-sm: 6`、`radius-md: 10`、`radius-lg: 12`、`radius-full: 999`

### 1.4 间距与描边

- 卡片间距 10–11（列表 gap=10/11）
- 卡片内 padding 常见 12/14/16
- 描边：常规 `1`，卡片细描边 `0.5`，选中强调 `1.5`

---

## 2. 屏幕清单（Kerala section 实际帧）

| 帧                    | 名称                 | 说明                                                      |
| --------------------- | -------------------- | --------------------------------------------------------- |
| `11:35` / `66:4264`   | Home                 | 今日开奖卡 + Explore 列表（66:4264 为含语言切换弹层版本） |
| `13:1192` / `26:1454` | Search               | 号码核验；26:1454 为输入提示态                            |
| `40:4138`             | Lottery（彩种中心）  | Weekly(7)/Bumper(6) 分类 + 彩种介绍卡                     |
| `40:3992`             | Lottery（彩种历史）  | 单彩种历史结果列表 + 筛选                                 |
| `23:890`              | Lottery（Draw list） | 全局开奖列表 + 状态筛选 chips                             |
| `45:670` / `45:1341`  | 时间模态             | 日历弹窗（月视图）/ 年视图                                |
| `40:3398` / `40:3790` | Settings             | 设置页（两帧内容相同，取一份即可）                        |
| `13:766` / `13:682`   | 未选中/选中          | Tab bar 两种状态参考                                      |
| `21:2762` / `26:1412` | 首页卡片详情         | 开奖详情（Partial 态 / 完整态）                           |
| `23:184`              | 彩票中奖详情         | 奖级列表完整态                                            |
| `27:2080` / `27:2510` | 奖等页搜索结果       | Find Your Number 命中 / 未命中                            |
| `31:2949` 等 5 个     | icon                 | 图标导出件                                                |

---

## 3. 逐屏规格

### 3.1 Tab Bar（所有屏幕共用）

- 4 项：`Home / Search / Lotteries / Settings`，白底 `#FFFFFF`，细分割线 `0.5`
- 图标 24pt（stroke），标签 Inter 12
- 选中：图标 + 文字 `#075B49`（600）；未选中 `#5E6662`（500）
- 选中图标为填充绿色款（参考 `13:682`），未选中为线性灰（`13:766`）

### 3.2 Home（`11:35`）

- 页头：Logo（绿方块 K + KERALA LOTTERY Results 双行文字 Inter 14 SemiBold）+ 右侧语言切换胶囊（地球图标 + "English" + 下拉箭头，白底圆角 6）
- **Today's Draw 卡**（白底 r10）：
  - 彩种名（Inter 16–20 Bold）+ 副行 `21/12/2026 · KR-638 · 3:00 PM IST`（Inter 12，次级色）
  - 状态标签：`Published`（绿 `#038A01` 底 `#E8F3EB` r6）/ `Partial`（黄底 `#FEF3C7` 文字 `#92470D`）/ `Corrected`（青 `#38B1C9`）/ `Pending`（蓝 `#0050A9`）
  - Partial 态副文案 "Prize pending / Partial number available"
  - 底部来源行 "Source status · … · updated 15:12 IST"（Inter 10–12，弱色）
- **Explore 区**：标题 + "See all"；两列卡片区，每卡：左上彩色缩写方块（BT/SM/KR/SK/KN/DL，各彩种一个主色）、彩种名（Inter 14–16 SemiBold）、星期 "Monday"（Inter 12）、"BT-85 · 3:00 PM IST"（Inter 12）、日期 `21/12/2026`（Inter 12，卡底固定）
- 卡间距 10–11；长名换行不挤压其他字段
- **广告位** `[待确认 B1]`：Explore 流中 AD 角标卡（ET Money），首版建议组件化但内容位不接

### 3.3 Search（`13:1192`）

- 副标题 "Check a single ticket against Kerala lottery results by date"（Inter 14）
- 输入区：
  - Ticket Number：字母系列 + 数字，如 `BJ 834015`；**输入框右侧相机按钮 = OCR 扫描入口（F08，已决 A1）**；提示态 "Please enter at least 4 digits to search(e.g. 6935, BT 236935)"
  - 输入规则：自动大写、去首尾空格、保留前导零、不清歧义字符（O/0）
  - Draw Date（Mandatory）：默认当天 IST，`DD/MM/YYYY` 展示，点按弹日历模态
  - "Reset" 文字按钮 + 主按钮 "Check Winning Ticket"（Inter 16 SemiBold，主绿底白字 r10）
  - "OR / Select Draw" 分选路径：列出当日可核彩种（缩写方块 + 名 + 日期）
- 结果三分组：命中 / 未匹配 / 无法判定；PARTIAL/PENDING/UNAVAILABLE 禁止展示"未中奖"
- `[待确认 B9]`：设计稿是详情页内 Find Your Number；技术方案是 Search tab + API。二选一后交互才有定论

### 3.4 Lottery — 彩种中心（`40:4138`）

- 页头 "Kerala State Lotteries" + 副 "Browse weekly draws and annual bumpers"
- Tab：`Weekly Draws(7)` / `Bumper Draws(6)`，数量动态
- 彩种卡：星期分组（Monday/Tuesday…，当日组带 "Draws today" 角标）、缩写方块 + 名（含 Malayalam 副名，如 ഭാഗ്യതാര）、`1st Prize · ₹1 Crore`、`Ticket ₹50`、`Weekly Draw · 3:00 PM`、"View Details" 文字按钮
- 进入历史列表（`40:3992`）：筛选行 "Filter by date, draw or ticket"、`1st Prize / ₹1 Crore / 3:00 PM IST / Ticket ₹50` 概览

### 3.5 Lottery — Draw list（`23:890`）

- 顶部搜索框 "Search lottery, period or date"
- 日期双框（起/止 `2026-12-24`）+ "Selected draws · 11/08-24/12/2026" 摘要
- 状态 chips：`All / Full / Flash / Corrected / Pending` `[待确认 A4]`
- 彩种 chips：`All / BT / SS / SM / KR / SK / KN`
- 状态列表项 = Home 卡片规格（缩写 + 名 + 星期 + 期号时间 + 日期 + 状态标签）
- `[待确认 B7]`：时间模态年视图 2026–2029，范围应由后端数据覆盖期决定

### 3.6 日历模态（`45:670` / `45:1341`）

- 月视图：`December 2026` + Mon–Sat 表头 + 日期格；年视图：`2026 2027…` 竖列 + 月份选择
- 选中日主绿填充

### 3.7 开奖详情（`21:2762` / `26:1412` / `23:184`）

- 页头：彩种名（Inter 20 Bold）+ `21/12/2026 · KR-638 · 3:00 PM IST` + 状态标签
- 奖级卡（每个奖级独立卡，白底 r10，纵向排列）：
  - 标题 "Consolation prize / 4rd Prize / 6th / 7th…" `[待确认 B11]`（设计稿 typo "4rd" 应为 "4th"）
  - 金额 `₹5,000`（金色 `#FBC64E` 系，Inter 14–16 Bold）
  - 号码组：`BL 834015 / BM 834015`（系列+号码，两系列并排展示）；低奖级为 4 位数字流式排布（`1788 1856 1880 2895`，Inter 12，每行 4 个换行）
  - 地区行如 "Palakkad · ₹1,00,00,000"（一等奖带地区+金额）
  - 号码可点击 → "Tap to copy"
  - "View Full Results & Breakdown" 展开更多
- 底部：
  - "Find Your Number" 输入（详情页内搜索模式，`27:2080/27:2510`：命中 "1 results · Tap to copy"、未命中 "No entries found. Check or clear your search"）
  - "Verify on official website" 按钮（主绿）
  - "About Results" 折叠（数据来源说明 + "not affiliated… verify with official gazette" 免责声明）

### 3.8 Settings（`40:3398`）

- 分组卡片（白底 r10，分组标题 Inter 14–16 Bold）：
  1. **通用组**：
     - Draw alerts（铃铛图标 + 开关，副文案 "Off"）`[待确认 B3]`
     - Language（地球图标 + "Chinese · English · Malayalam" + 右 chevron）`[待确认 B4]`
  2. **Appearance**：Segmented control `System / Light / Dark`（选中下划线 + 主绿文字）
  3. **外部链接**：Official Kerala Lottery website（副 "Verify any result before claiming a prize"）
  4. **About**：Privacy policy（可折叠，展开文案：本地存储说明 + 免责）
  - 底部版本行 "Kerala Lottery Results · Prototype V1.1" `[待确认 B12]`
  - 缺 Feedback 入口 `[待确认 B5]`

---

## 4. 状态与交互规则（与技术方案对齐）

| 场景       | 规则                                                                                                           |
| ---------- | -------------------------------------------------------------------------------------------------------------- |
| 加载       | 卡片骨架屏（灰 `#EEF1F0` 块，r10），避免整页闪烁                                                               |
| 网络失败   | 保留缓存旧数据 + "数据可能不是最新" 提示 + 重试按钮；首屏无缓存 → 错误态 + 重试                                |
| 404/未收录 | "期次不存在 / 官方数据暂不可用" 空态                                                                           |
| 轮询       | PENDING/PARTIAL 按 `nextPollAfter` 最多 3 次，离开页即停                                                       |
| 状态标签   | 文字 + 图标 + 颜色三重表达，不能只靠颜色                                                                       |
| 号码输入   | 允许 数字/空格/逗号/换行，提交前转纯数字；长度与字符集按后端彩种配置校验；单次 ≤100                            |
| 点击区域   | ≥ 44×44pt                                                                                                      |
| 深色模式   | 设计稿无深色稿 `[待确认 B10]`；建议 `bg-app→#0E1512`、`bg-card→#1C2420`、文字反转，先出 token 映射表给设计确认 |

---

## 5. 直接开发建议（Expo）

```
src/theme/tokens.ts        ← 本文档第 1 节色值/字号/圆角
src/components/
  LotteryCard/            ← 3.2 Explore 卡（彩种卡通用）
  StatusBadge/            ← 3 态标签
  PrizeTierCard/          ← 3.7 奖级卡
  TicketInput/            ← 3.3 输入规则实现
  FilterChips/ + DateRangePicker/ ← 3.5
src/screens/(tabs)
  Home / Search / Lotteries / Settings   ← 先按 4 tab 做，A1 定稿后再调整
```

- 色值/圆角/字号全部取 Figma DSL（拉取方式见本文档头部），禁止截图取色（项目既有纪律）
- 图标 5 个 icon 帧（`31:2949` 等）用 Figma REST 导出 SVG/PNG：
  `GET /v1/images/RjfahQTpUYjVirfXygD0NL?ids=31:2949,38:3115,31:2976,40:3172,37:3025&format=svg`
- 彩种缩写方块颜色映射（BT/SM/KR/SK/KN/DL）在 DSL 的 `28:2948 COMPONENT Color` 组件里，实现前先读该组件
