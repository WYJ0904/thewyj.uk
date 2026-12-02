# Aeris V6.3 Phase 9 — 全站统一与最终综合验收报告

## 1. 基线、分支与部署资产

- **仓库**：`WYJ0904/thewyj.uk`
- **工作分支**：`hydrogen/v63-phase9-final-integration`（基于同步后的 P8 HEAD `1ba96ebac427a10064a0dfe2d8ea33afae087c1f` 及合并 `origin/main` `a458c847`）
- **Stacked Draft PR**：以 `hydrogen/v63-phase8-admin-redesign` 为目标基分支（PR #190 之上叠层）。
- **隔离 Hosted Preview**：
  - 项目：`thewyj-v63-p6p9-preview` · 分支别名：`v63-phase9`
  - 线上访问地址：https://v63-phase9.thewyj-v63-p6p9-preview.pages.dev · 部署快照：https://9fb523b4.thewyj-v63-p6p9-preview.pages.dev
  - 绑定隔离 D1：`aeris-v63-p6p9-preview`（`a1550b63-acd2-42bb-9358-b44bedd88d68`，已应用 `0046_ds_grant_renewal.sql`，测试后账户数维持原 `7` 个） · 隔离 R2：`aeris-v63-p6p9-storage` · AI 禁用 / 外发邮件禁用
  - 保留别名状态：`v63-phase6` / `v63-phase7` / `v63-phase8` / `v63-phase9` 全部 `HTTP 200`
  - `ASSET_RELEASE`：`20261201-aeris-p9-final-v1` · `publication_hash`：`c2de0888aa552449f83897c8e39a1923404155e39999bf812800365b22c1fadd`

## 2. Phase 9 核心改造摘要（最小必要原则）

1. **性能与架构级查询优化（闭环 P8 遗留 `1085 ms` / `7014 ms`）**：
   - D1 批量化鉴权与会员查询（`task13-service.mjs`、`task12-api.mjs`、`task12-service.mjs`、`task12-auth.mjs`、`task27-store.mjs`、`task27-policy.mjs`）：`readTask12AuthContext` 以单条 SQLite `_root LEFT JOIN` 子查询一次性返回元数据开关、会话与角色/安全行（规避 `Promise.all` 并发 D1 RPC 在浏览器断连重连风暴下的 `Network connection lost.`，并保持兼容 `test_task27_js.mjs` `guardedDb.batch` 桩）。
   - `/admin` 首屏分离优先拉取与次要请求（`app.js` `loadAdminData`），实测本机站内 `/admin` p50 达 **`271 ms`**（max `409 ms`）、线上站内 `/admin` **`51–59 ms`**（数据就绪 **`54–61 ms`**）；同时于 [PERFORMANCE_ACCESSIBILITY_REPORT.md](PERFORMANCE_ACCESSIBILITY_REPORT.md) 拆解线上冷加载（`4148–4808 ms` / P8 `7014 ms` 档）的公网 ES 模块与串行引导 API 成因。
   - 修复 `js/core/feature-flags.js` 后台 TTL 自动刷新与手动保存通道按钮间的 `sequence` 竞争锁死漏洞。
2. **全站设计一致性、动效与无障碍收口**：
   - `.ds-toast-region` 与 `js/core/motion.js` 普通轻提示统一为相对主画布顶部居中；保留持续任务状态在底部（`design-system.css`、`spatial-experience.css`）。
   - 修复 `.version-notice-close` 44px 触控尺寸、右抽屉与顶部横幅防重叠、双栏结账网格、`#workflowWorkspace` 工具栏防折行、`14` 处 `transition: all`、`var(--ds-logo-badge-bg)` 令牌、`<dd class="admin-kpi-scope">` 语义与样式优先级覆盖、`#workflowList` 空态 `role="list"` axe 缺陷。
   - 完整保留 P1 256px↔64px 折叠侧边栏、P5 自由画布、P6 传输工作台、P7 GPT 3↔4 同排套餐与 8 SKU、P8 十管理模块与真实 RBAC 边界。

## 3. P8 遗留事项逐项收尾状态

| P8 遗留项 | Phase 9 处理与验证结果 | 状态 |
| --- | --- | --- |
| 1. `/admin` 本地样本 `1085 ms`、线上样本 `7014 ms` | 已完成服务端鉴权单查询合并 + 分页 `db.batch` + 首屏次要请求延后。本机站内 `/admin` p50 降至 **`271 ms`**（max `409 ms`）；线上站内 **`51–59 ms`**，并完成线上冷启动网络/API/渲染全拆解。 | 已收尾 |
| 2. Hallmark 全项快照扫描仍有历史发现 | 抽样剥离 `<script>` 避免二次启动冲突，以同源 `<base>` 复测全 9 条已认证路由实时 DOM：`sloplint --render` 全部 **0 FAIL**；320px~2560px **81 个视口/主题矩阵** 0 溢出。 | 已收尾（附同源说明） |
| 3. copy-lint 邮件模板语法既有发现 | `index.html`、`plans.js`、`recharge.js` **0 FAIL / 0 WARN**；`js/admin/formatters.js` 的 `{{subject}}` / `{{body}}` 经核对为邮件模板必需占位符，属功能代码合理豁免。 | 已收尾（保留合理豁免） |
| 4. 旧 I05 全量浏览器套件缺完整回执 | 区分过期选择器后按 P1/P7/P8 实际 DOM 更新 `qa/i05/browser-proofs.mjs`、`qa/i05/browser-acceptance.mjs`、`qa/i09/browser-acceptance.mjs`、`qa/task27/web-notification-browser.mjs`：I05 **13/13 场景（90 格、22 截图、axe 全清）**、I09 **4/4**、Web Notice 全部通过。 | 已收尾 |
| 5. P8 线上隔离库缺少真实工具统计记录 | 本地严格 `style-src 'self'` CSP + 真实多用户 `task15_tool_recent_usage` 种子数据验证 `.admin-tool-bar-fill` 比例条宽 `317px > 158px > 79px`（CSP 违规 **0**，截图见 [admin-tool-stats-csp-1440.png](evidence/admin-tool-stats-csp-1440.png)）；线上隔离库为保护既有用户数据未灌入人工历史统计（标示 `NOT_TESTED_NO_LIVE_STATS`）。 | 已收尾（本地严格 CSP+CI 双证） |

## 4. 证据索引与未覆盖说明

- 交付子报告：[main 兼容性清单](MAIN_COMPATIBILITY_CHECKLIST.md) · [全站功能回归矩阵](FEATURE_INVENTORY_MATRIX.md) · [五项技能审计报告](FIVE_SKILLS_AUDIT.md) · [性能与无障碍报告](PERFORMANCE_ACCESSIBILITY_REPORT.md) · [SW 发布与回滚报告](SW_RELEASE_ROLLBACK_REPORT.md)
- 关键实证产物：[1.0x Walkthrough 录屏](evidence/phase9-walkthrough-1x.mp4) · [本地全量验证 JSON](evidence/phase9-local-verification.json) · [Hosted Preview 回执](evidence/hosted-preview.json) · [Hosted 部署信息](evidence/hosted-preview-deploy.json)
- 明确限制与未覆盖项：
  - 本机无真实 `adb` Android 设备与物理 iOS/认证器，故真实手机 WebView 与真机推送/邮件通道记为 `NOT_TESTED`；Android Debug 单测、Lint 与 APK 构建均在本机通过。
  - 本机 Python 3.15 环境未安装 `cv2`（`opencv-python`），故 `local-backend/test_tools_browser.mjs` 104 款工具全部执行通过后在 `qa/verify_tool_artifacts.py` 产物图形二次校验步退出；该步将在 GitHub Core CI Linux runner (`qa/requirements.txt`) 上完成最终复核。
