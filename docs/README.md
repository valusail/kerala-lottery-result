# 项目文档索引

| 文件                                                             | 说明                                                                                     | 更新       |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ---------- |
| [prd-v1.0.md](prd-v1.0.md)                                       | 产品需求文档 v1.0（产品定位、用户价值与版本范围 P0/P1/P2、功能架构、各页需求、埋点口径） | 2026-12    |
| [frontend-tech-proposal-v1.0.md](frontend-tech-proposal-v1.0.md) | 前端技术方案 v1.0（Expo 58 三端、TanStack Query、API 契约、DTO、缓存与状态机、构建发布） | 2026-12-25 |
| [ui-dev-spec.md](ui-dev-spec.md)                                 | 前端 UI 开发规范（从 Figma 设计稿整理：design tokens、逐屏规格、状态交互规则）           | 2026-12-28 |
| [design-open-questions.md](design-open-questions.md)             | 设计稿 vs PRD vs 技术方案 疑问清单（A 级阻塞 / B 级细节，含 2026-12-28 拍板结论）        | 2026-12-28 |
| [prototype-high-fi-v1.1.html](prototype-high-fi-v1.1.html)       | 高保真交互原型 V1.1（可直接浏览器打开）                                                  | 2026-12    |
| [maintenance/README.md](maintenance/README.md)                   | 项目维护主文档（AGENTS/CLAUDE 入口要求先读）                                             | 随代码     |

**设计稿**：[Figma Kerala-Lottery](https://www.figma.com/design/RjfahQTpUYjVirfXygD0NL/Kerala-Lottery?node-id=22-174&m=dev)（节点 `22:174`）。确认 2026-12-28 无变更后，以 `ui-dev-spec.md` 为开发基准，不频繁读 Figma。

## 使用顺序建议

1. 新成员：`maintenance/README.md` → 本索引 → `prd-v1.0.md` 扫读
2. 开发某页面：先查 `design-open-questions.md` 确认该页是否有未决疑问，再按 `ui-dev-spec.md` 对应屏规格 + `frontend-tech-proposal-v1.0.md` 的接口/缓存策略实现
3. 设计稿若有更新：重新拉 DSL diff 后增量修订 `ui-dev-spec.md`，并在本表登记更新
