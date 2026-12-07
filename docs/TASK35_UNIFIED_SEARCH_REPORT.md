# Task 35 — 跨模块业务搜索与快捷查找工程报告

**分支**：`hydrogen/task35-unified-search`  
**基线**：`main`（`c069eea53270e1a42045d946787b02b78a90444f`，`v2026.12.07.2`）  
**版本目标**：`v2026.12.07.3`（`2026-12-07-aeris-task35-unified-search` / `20261207-aeris-task35`）

---

## 1. 交付范围与架构总览

本轮在不重构既有各模块独立搜索系统的前提下，完成 Aeris 全站统一跨模块业务检索后端、统一 Command Palette 前端交互与安全跳转闭环：

1. **后端统一聚合检索引擎**：
   - [task35-search.mjs](file:///C:/Users/78252/.gemini/antigravity/worktrees/thewyj.uk/task34_ui_ux_hotfix/functions/_lib/task35-search.mjs)：实现 `normalizeSearchText`（Unicode NFKC + 全角半角/日文平片假名/大小写归一化）、`parseQuerySemantics`（CNY/USD/JPY/HKD/EUR/GBP 金额与币种符号识别、HKT 日期/年月解析）、`hktDateInfo`、`withinTimeRange` 与 `searchUserBusinessData`。
   - [task35-search-api.mjs](file:///C:/Users/78252/.gemini/antigravity/worktrees/thewyj.uk/task34_ui_ux_hotfix/functions/_lib/task35-search-api.mjs)：提供只读 `GET /api/search`，复用 `resolveTask12Account` 会话鉴权与 D1 限流（`120` 次 / `60s`），并接入 [functions/api/[[path]].js](file:///C:/Users/78252/.gemini/antigravity/worktrees/thewyj.uk/task34_ui_ux_hotfix/functions/api/%5B%5Bpath%5D%5D.js)。
   - 数据域与隔离约束：
     - **财务**：检索 `task16_finance_transactions` 与 `task16_finance_categories`，且在用户具备 `finance_access` 时通过 `listNotificationCandidates` 检索结构化待核实记录（绝不上传或检索 Android 本机原始通知正文）。
     - **通知**：检索 Task34 `task27_notifications`（含收件箱与已归档通知，自动排除已删除及已过期项），严格隔离 `task31_alert_incidents` 管理员内部运营告警。
     - **错题**：检索 Task11 `wrong_book` 记录，覆盖多 `profile` 与英语 / 日语 / 当前 / 历史轮次，保留未脱敏用户孤立边界。
2. **前端 Command Palette 与跨模块安全跳转**：
   - [unified-search.js](file:///C:/Users/78252/.gemini/antigravity/worktrees/thewyj.uk/task34_ui_ux_hotfix/js/core/unified-search.js)：实现 `createUnifiedSearchController`，支持 `Ctrl+K` / `Cmd+K` / `/` 全局快捷键、`f / n / w / t / g` 作用域前缀芯片与 `Backspace` 弹出、类型筛选（全部 / 财务 / 通知 / 错题 / 工具 / 导航）、时间范围筛选（全部时间 / 今天 / 近 7 天 / 近 30 天）、相关性 / 最近时间排序、安全 DOM `<mark class="v3-cmd-mark">` 关键词高亮、单并发 `AbortController` 请求取消、45 秒按账户 TTL 会话缓存以及离线降级提示。
   - **模块集成**：
     - [app.js](file:///C:/Users/78252/.gemini/antigravity/worktrees/thewyj.uk/task34_ui_ux_hotfix/app.js)：接入统一搜索控制器，修复原工具搜索传参缺陷，完善从任意路由经由统一搜索跳转至财务记录/待核实、通知详情及语言学习错题（跨 `profile` / 日语历史自动触发工作区激活与同步）。
     - [js/finance/app.js](file:///C:/Users/78252/.gemini/antigravity/worktrees/thewyj.uk/task34_ui_ux_hotfix/js/finance/app.js) 与 [js/finance/candidates.js](file:///C:/Users/78252/.gemini/antigravity/worktrees/thewyj.uk/task34_ui_ux_hotfix/js/finance/candidates.js)：提供本机账目与待核实快照供 `0ms` 与离线模式即时检索，并支持 `focusRecord` 高亮定位。
     - [js/account/security-center.js](file:///C:/Users/78252/.gemini/antigravity/worktrees/thewyj.uk/task34_ui_ux_hotfix/js/account/security-center.js)：支持 `openInbox({ selectId, selectSource })` 从统一搜索直达目标站内或归档消息。
   - **PWA 预缓存兼容性**：在 [sw.js](file:///C:/Users/78252/.gemini/antigravity/worktrees/thewyj.uk/task34_ui_ux_hotfix/sw.js) 通过独立 `TASK35_SHELL` 纳入 `./js/core/unified-search.js`，完整保持既定 `CORE_SHELL` 81 项与 `REQUIRED_SHELL` 89 项不可变契约。

---

## 2. 设计参考与视觉交互重构

实际在真实浏览器研究 Apple HIG、Raycast、Linear Command Menu、shadcn/ui `cmdk` 与 GitHub / Cloudflare Docs 搜索交互（记录于 [OPEN_SOURCE_REFERENCES.md](file:///C:/Users/78252/.gemini/antigravity/worktrees/thewyj.uk/task34_ui_ux_hotfix/docs/OPEN_SOURCE_REFERENCES.md)），重构 [index.html](file:///C:/Users/78252/.gemini/antigravity/worktrees/thewyj.uk/task34_ui_ux_hotfix/index.html) 与 [spatial-experience.css](file:///C:/Users/78252/.gemini/antigravity/worktrees/thewyj.uk/task34_ui_ux_hotfix/spatial-experience.css)：

- 上方三分之一悬浮定位、非模态干扰顶栏进度条与统一无原生双 `×` 的清空操作栏。
- 分组三栏紧凑列表行（模块图标 + 主标题/徽章/单行摘要 + 右侧时间），去除高噪声嵌套边框。
- 底部键盘提示条（`↑↓` 选择、`↵` 打开、`Tab` 切换范围、`Esc` 关闭），支持 `prefers-reduced-motion` 自动降级及快速键入可打断 WAAPI 列表切换。

---

## 3. 优化前后真实浏览器交互对比（实测数据）

**优化前基线（v2026.12.07.2 原 `#commandPaletteModal`）**：
- 仅支持本机工具目录与有限页面导航（且因传参缺陷存在工具搜索异常），**不支持**财务流水、待核实交易、Task34 通知归档、Task11 错题本、NFKC 全半角、多币种金额及时间范围过滤。
- 无会话缓存、无单并发 `AbortController`、无离线缓存降级提示，且无法跳转定位具体业务记录。

**优化后实测（[browser-acceptance.json](file:///C:/Users/78252/.gemini/antigravity/worktrees/thewyj.uk/task34_ui_ux_hotfix/docs/task35/browser-acceptance.json)，Chromium + Miniflare D1 真实端到端）**：
- 面板开启耗时：`openMs = 25.9 ms`
- 本机索引过滤耗时：`localFilterMs = 1.5 ms`（端到端工具查询 `localToolFilterMs = 30 ms`）
- 首次跨模块远端检索（全角 `"Ｓｔａｒｂｕｃｋｓ"`）：`starbucksQueryMs = 1757 ms`（触发 1 次 `GET /api/search`）
- 45s TTL 同账号复用重复检索：耗时降至 `176 ms`（约 **10x 提速**，`cachedRepeatExtraApiCalls = 0`，零额外网络请求）
- 全视角零水平溢出（`1440x900`、`1280x760`、`768x1024`、`390x844`、`320x568`），视觉截图与 269 帧操作录屏已留存于 `docs/task35/evidence/`。

---

## 4. 安全与权限边界校验

- 游客打开搜索仅检索本机工具与公开安全路由，不发送 `/api/search`（`0` 次 `401` 请求）。
- 已认证 `GET /api/search` 严格按当前会话 `account.id` 与权限位过滤；登出立即清空前端搜索缓存，且多账户切换验证（`t35usera` -> `t35userb`）零跨账号数据与管理员运维告警泄露。
- 严禁经搜索或命令面板直接执行支付确认、账目删除、退款、权限修改或安全设置变更，均仅支持导航/预览定位。
