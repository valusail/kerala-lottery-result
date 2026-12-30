# Kerala Lottery Results — Figma 设计稿 vs 产品文档 vs 前端技术方案 疑问清单

**日期** 2026-12-28　**设计稿** Figma `RjfahQTpUYjVirfXygD0NL` node 22:174（Kerala section）
**对照文档** PRD v1.0、前端技术方案 v1.0（Expo RN 三端）

> **已决（2026-12-28 用户拍板）：**
>
> - A1 扫描入口：OCR 扫描在 Search 页 Ticket Number 输入框右侧的相机按钮，**不占 tab**；tab 结构以设计稿 4 tab（Home / Search / Lotteries / Settings）为准
> - A2 彩种体系：由后端配置下发，设计稿彩种仅为示例数据，**不再是疑问**
> - A3 日期格式：**以设计稿为准**，展示层 `DD/MM/YYYY`（Asia/Kolkata），接口层 ISO 8601
> - 提醒渠道：确认走 App 后台推送（Android FCM / iOS APNs）。不上架也可做：EAS dev build + Android FCM 凭据 + iOS EAS 临时开发证书即可真机收推送，上架时换生产证书代码不变

## A. 阻塞级（不确认无法开工）

### ~~A1. 底部导航~~ ✅ 已决（2026-12-28）

- 结论：4 tab = Home / Search / Lotteries / Settings；OCR 扫描是 Search 页内的相机按钮（F08），不进导航
- 技术方案映射：`index.tsx`=Home、`check.tsx`=Search、`history.tsx`=Lotteries(Draw list)、`settings.tsx`=Settings；PRD「扫描、结果」入口作废
- 原记录（保留）：设计稿 4 tab vs PRD「首页、扫描、结果、设置」 vs 技术方案 `index|history|check|settings`

### ~~A2. 彩票名称与期号体系~~ ✅ 已决（2026-12-28）

- 结论：彩种/期号由后端配置下发（技术方案 16.3 不硬编码），设计稿中 Bhagyathara/Karunya Plus/APNIC 等为示例或占位数据，开发时全部取后端 DTO
- 原记录（保留）：设计稿 6 彩种 vs PRD ISTANBULA 等 7 种 vs 技术方案 ONAM 示例，三方不一致

### ~~A3. 日期格式~~ ✅ 已决（2026-12-28）

- 结论：展示层统一 `DD/MM/YYYY`（Asia/Kolkata 业务时区），接口层 ISO 8601，前端负责格式化；Search 页 `2026-12-21` 样式文案改为 `21/12/2026`

### A4. 结果状态枚举对不上【仍阻塞】

- 技术方案 `ResultStatus`：`PENDING / PARTIAL / COMPLETE / CORRECTED / PARSE_FAILED / UNAVAILABLE`
- 设计稿筛选项：`All / Full / Flash / Corrected / Pending`
- PRD：`Published / Pending / Corrected`
- "Full" 和 "Flash" 是什么？（Flash 可能是快速结果/即时公布？）三个枚举体系需要映射表。**要问谁**：后端 + PM。

## B. 需要产品确认的设计稿细节

| #   | 问题                             | 现状                                                                                                                                                                                                                                                                                  | 建议                                                                                                                                                  |
| --- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| B1  | 设计稿混入广告位                 | 首页 Explore 列表里有 "ET Money Mutual Fund,SIP" 卡片带 AD 角标、Search 页有 "APNIC" 测量卡片                                                                                                                                                                                         | PRD 说广告 P2 且"不置于结果区域内"，但设计稿把它放在结果卡片列表流中间。需确认首版是否预留广告卡片组件，还是纯示意                                    |
| B2  | 设计稿混入印度其它邦彩票         | 首页卡片里出现 **APNIC**（APNIC 是互联网测量机构，明显是示例误用）；Search 页 "All states" 筛选                                                                                                                                                                                       | 本产品定位 Kerala 单省，"All states" 筛选与定位冲突。确认 Kerala-only                                                                                 |
| B3  | "Draw alerts" 开关无下钻         | 技术方案 settings.tsx 是"设置及提醒入口"，但设计稿设置页只有总开关，没有 PRD 要求的"更正通知单独授权"、静默时段等                                                                                                                                                                     | PRD「开奖提醒」章节本来就是空的，需补规则后设计稿才能加二级页                                                                                         |
| B4  | 语言列表                         | 产品已确认首发支持 English（默认）、Hindi、Tamil、Malayalam，请求头分别为 `en`、`hi`、`ta`、`ml`                                                                                                                                                                                      | 已确认，设置页展示四种语言，中文不在首发语言集合                                                                                                      |
| B5  | 设置页缺反馈入口                 | PRD：设置承载"提醒、来源说明、隐私、**反馈**与版本信息"；设计稿设置页无 Feedback 项                                                                                                                                                                                                   | 补 Feedback 入口（PRD 已有"反馈默认不附号码/票面"规则）                                                                                               |
| B6  | "Lottery" tab 双重含义           | 设计稿 40:4138 是彩种介绍页（Weekly/Bumper 分类），40:3992 是彩种历史列表页，23:890 是 Draw list 筛选页——三屏共用 "Lottery" 名                                                                                                                                                        | 需要理清 tab 默认落哪一屏、其余两屏的入口路径                                                                                                         |
| B7  | 时间模态（45:670/45:1341）       | 日历弹窗 + 年份选择（2026-2029）                                                                                                                                                                                                                                                      | 年份可选到 2029 不合理（数据只有 2026），确认范围由后端覆盖期下发                                                                                     |
| B8  | 首页"Today's Draw"卡             | 状态为 Partial + "Prize pending"，副文案 "Source status · demo fixture · updated 15:12 IST"                                                                                                                                                                                           | "demo fixture" 字样说明设计稿数据是占位，需与后端 F06 的来源状态字段对齐                                                                              |
| B9  | Find Your Number（详情页内搜索） | 设计稿 27:2080/27:2510 有 "Find your number" 输入 + 结果高亮，PRD 对应 F03 单期核验                                                                                                                                                                                                   | 技术方案核验是独立 tab + API `POST /results/{id}/ticket-check`，设计稿是在详情页内前端本地过滤（"1 results · Tap to copy"）。**两种交互矛盾**，需定夺 |
| B10 | 深色模式                         | 设计稿只有浅色一套                                                                                                                                                                                                                                                                    | PRD/技术方案都承诺 Light/Dark/System，深色需设计师出稿或由前端按 token 生成                                                                           |
| B11 | 中奖详情奖级                     | 设计稿有 "4rd Prize"（typo，应为 4th）且 4rd 显示在 6th 之上；PRD 说"安慰奖默认在一二等之间"                                                                                                                                                                                          | 确认奖级顺序与安慰奖位置的最终规则                                                                                                                    |
| B12 | 版本号                           | 设置页 "Prototype V1.1" 文案、首页无版本号                                                                                                                                                                                                                                            | 发版前替换为动态 `versionName`                                                                                                                        |
| B13 | 推送渠道                         | ✅ 已决（2026-12-28）：App 后台推送。Android=FCM（Firebase 项目即可，无需 Play 上架）；iOS=APNs 开发证书（不上架用 EAS 临时 dev 证书，有效期短、设备受限，上架后换生产证书代码不变）。设置页 "Draw alerts" 开关注册 token 到自有后端；未上架阶段 Web 端用浏览器 Notification API 兜底 |

## C. 技术方案与 PRD 的偏差（与 UI 开发强相关）

1. ~~**OCR 扫描入口**~~ ✅ 已决（2026-12-28）：入口在 Search 页 Ticket Number 输入框右侧相机按钮，不进 tab；PRD「扫描」一级入口作废
2. **批量核验**：技术方案 `tickets` 数组单次最多 100 个，PRD 把"批量核验"列 P1 → 首版输入框是否支持多行/逗号分隔（技术方案第 10 节允许），设计稿 Search 页只画了单号输入
3. **来源追溯**：技术方案有独立"来源页"（`GET /results/{id}/source`），设计稿没有来源页，只在详情页底部 "About Results" 折叠 + "Verify on official website" 按钮 → 来源信息是折进详情页还是独立页？
4. **轮询规则**：技术方案 PENDING/PARTIAL 最多轮询 3 次（`nextPollAfter`）——设计稿 Partial 卡片上没有任何"自动刷新"提示，交互上是否展示倒计时/重试按钮需补设计
5. **深链**：技术方案第 5 节深链规则，设计稿无体现，需确认分享深链的视觉落点（404/404 空态样式缺失）
6. **骨架屏/空态**：技术方案第 11 节要求，设计稿只有数据态，**所有 loading/空态/错误态视觉缺失**，开发时按系统默认还是需设计补？
