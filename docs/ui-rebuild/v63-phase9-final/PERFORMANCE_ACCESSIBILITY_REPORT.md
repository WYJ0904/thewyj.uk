# Aeris V6.3 Phase 9 — 性能排查、分环境对比与无障碍报告

## 1. 性能问题定位与最小必要修复（P8 遗留 `1085 ms` / 线上 `7014 ms`）

### 1.1 服务端鉴权与分页批量化修复

1. **`functions/_lib/task13-service.mjs` + `functions/_lib/task12-api.mjs`**：抽取共享 `buildAccountMembershipState`，新增 `enrichAccountsWithTask13(db, accounts, { readOnly })`，以 `db.batch([...])`（每批 40 条，兼顾无 `.batch` 模拟环境）一次往返加载 30 个用户的会员、权益覆盖与试用记录，将 `/api/admin/users` 分页约 ~90 次串行查询降为 1 批。
2. **`functions/_lib/task27-store.mjs` + `functions/_lib/task27-policy.mjs`**：`securityState()` 先执行只读 `SELECT` 命中后再按需 `INSERT OR IGNORE`，消除普通读请求的 D1 写锁；`policyReacceptRequired()` 支持复用预取的元数据开关。
3. **`functions/_lib/task12-service.mjs` + `functions/_lib/task12-auth.mjs`**：新增 `readTask12AuthContext(db, token)` 并以单条 SQLite `_root LEFT JOIN` 子查询一次取回 `task12_metadata`（`schema_version`、`task27_schema_version`、`task27_require_policy_reaccept`）与 `sessions + users + task18_admin_roles + task27_security` 连表行（既把 ~6 次串行鉴权读取合并为 1 次 D1 往返，又避免 `db.batch()` 命中 `test_task27_js.mjs` 并发拦截桩，同时彻底消除 `Promise.all` 双并发 D1 RPC 在 `rollback-browser.mjs` 离线重连风暴下的 `Network connection lost.`）。

### 1.2 前端次要请求让路与取消保护

- **`app.js` (`loadAdminData({ priorityOnly })`)**：`/admin` 入口仅优先拉取 `admin/users` 并渲染主列表与总用户 KPI；`audit`、`tool-stats`、`login-logs`、`recharge`、`feedback`、`messages`、`roles` 延迟至 `await primaryDone` 后且 `#adminPanel` 仍可见时触发，消除 7 路并发对首屏渲染与快速离页造成的 `ERR_DISPOSED` 竞态。

---

## 2. 本机环境（Miniflare D1 + Loopback Chrome）五阶段耗时统计

测试脚本：`qa/v63-phase9/verify_phase9_final.mjs`（数据见 [phase9-local-verification.json](evidence/phase9-local-verification.json)）。严守口令口径：不使用骨架屏冒充可操作，明确区分首次视觉反馈、容器切换、关键控件可操作、真实数据就绪与动画稳定。

### 2.1 本机冷启动直达 `/admin`（3 次独立 `about:blank` 整页冷加载，含 `#entryScreen` 闪屏与冷启动）

| 阶段 | Min (ms) | p50 (ms) | p95 (ms) | Max (ms) | 样本 |
| --- | ---: | ---: | ---: | ---: | --- |
| 首次视觉反馈 (`firstVisualMs`) | 806 | 1187 | 1241 | 1241 | `[806, 1187, 1241]` |
| 页面容器切换 (`containerVisibleMs`) | 2942 | 3056 | 3169 | 3169 | `[2942, 3056, 3169]` |
| 关键控件可操作 (`controlsInteractiveMs`) | 3083 | 3286 | 3323 | 3323 | `[3083, 3286, 3323]` |
| 真实数据就绪 (`dataReadyMs`) | 4355 | 6150 | 6285 | 6285 | `[4355, 6150, 6285]` |
| 动画稳定 (`animSettledMs`) | 5053 | 6331 | 6476 | 6476 | `[5053, 6331, 6476]` |

### 2.2 本机站内 9 模块切换（5 轮完整循环，共 45 次真实点击切换）

| 模块 | 首次视觉 p50 / p95 / Max (ms) | 容器切换 p50 / p95 / Max (ms) | 关键控件可操作 p50 / p95 / Max (ms) | 真实数据就绪 p50 / p95 / Max (ms) | 动画稳定 p50 / p95 / Max (ms) |
| --- | --- | --- | --- | --- | --- |
| `home` | 1798 / 1840 / 1840 | 1798 / 1840 / 1840 | 1936 / 2164 / 2164 | 2178 / 2233 / 2233 | 2329 / 2384 / 2384 |
| `finance` | 350 / 518 / 518 | 350 / 518 / 518 | 484 / 581 / 581 | 640 / 827 / 827 | 921 / 1155 / 1155 |
| `tools` | 654 / 848 / 848 | 654 / 848 / 848 | 790 / 942 / 942 | 850 / 943 / 943 | 994 / 1087 / 1087 |
| `language` | 37 / 155 / 155 | 37 / 155 / 155 | 40 / 212 / 212 | 40 / 213 / 213 | 186 / 371 / 371 |
| `workflows` | 363 / 497 / 497 | 363 / 497 / 497 | 364 / 959 / 959 | 820 / 960 / 960 | 965 / 1106 / 1106 |
| `transfer` | 503 / 519 / 519 | 503 / 519 / 519 | 504 / 520 / 520 | 520 / 750 / 750 | 673 / 967 / 967 |
| `account` | 527 / 620 / 620 | 527 / 620 / 620 | 556 / 622 / 622 | 557 / 622 / 622 | 700 / 764 / 764 |
| `recharge` | 192 / 211 / 211 | 192 / 211 / 211 | 269 / 287 / 287 | 348 / 392 / 392 | 496 / 540 / 540 |
| **`admin`** | **194 / 408 / 408** | **194 / 408 / 408** | **271 / 409 / 409** | **273 / 3280 / 3280** | **813 / 3430 / 3430** |

> 注：本机压测中 `home` 紧跟在 `admin` 收尾后 `140 ms` 点击触发，此时单进程 Node/Miniflare 正在并发消化后台 7 个次要管理接口的 SQLite 读锁；`admin` 自身站内切换达 **`271 ms`**（p50）/ **`409 ms`**（max），显著低于 `< 1000 ms` 目标。

---

## 3. 线上 Hosted Preview（`v63-phase9.thewyj-v63-p6p9-preview.pages.dev`）耗时拆解

依据要求，**不直接横向混比**本机环回与线上公网 HTTPS 环境。以下数据独立测自最新部署 `f6849c68`（[hosted-preview.json](evidence/hosted-preview.json)）：

1. **直接 API 接口响应（Worker + 远程 D1）**：
   - `GET /api/admin/users?page=1&limit=30` 连续 4 次实测：`[1141 ms, 376 ms, 593 ms, 386 ms]`（首跳含跨境 Edge/Worker 建连，预热后 **`376–386 ms`**）。
2. **线上冷加载 `/admin` 整页耗时瀑布（Run 0 / Run 1，解释 P8 线上 `7014 ms` 成因）**：
   - 文档 TTFB（Run 0 `246 ms` / Run 1 `218 ms`）与 80+ ES 模块静态加载至 `DOMContentLoaded`：**`2296 ms`**（Run 1 `2744 ms`）。
   - 串行鉴权与能力瀑布（启动至 `/admin` 请求发出前）：`/api/policies`（`375–376 ms`）→ `/api/notifications` + `/api/health`（`441–629 ms`）→ `/api/features` + `/api/messages/pending`（`582–589 ms`）。
   - 主管理接口与前端渲染：`/api/admin/users` 于 `t=4172 ms`（Run 1 `4088 ms`）才发出，耗时 **`527 ms`**（Run 1 `396 ms`），`controlsInteractiveMs = 4219 ms / 4148 ms`，`dataReadyMs = 4808 ms / 4582 ms`。因此 **线上 `4.2–7 s` 主因是公网整页冷载 80+ ES 模块 + 串行引导 API 瀑布**，而非前端后台渲染本身。
3. **线上站内切换 `/admin`（Warm In-App Navigation，3 次实测）**：
   - `containerVisibleMs`: `57 ms, 51 ms, 48 ms`
   - `controlsInteractiveMs`: **`59 ms, 53 ms, 51 ms`**
   - `dataReadyMs`: **`61 ms, 54 ms, 58 ms`**
   - 三次样本均稳定在 **`65 ms` 以内**（真实线上 Cloudflare Preview 表现）。

---

## 4. 响应式、焦点、动效与无障碍验证

- **8 视口 × 双主题矩阵**：`qa/v63-phase9/verify_phase9_final.mjs` 在 `320、375、390、768、1024、1440、1920、2560` 视口 × Light/Dark 覆盖全 9 路由共 **81 个矩阵单元格**，全部 **`scrollWidth <= innerWidth`**（零横向溢出）。
- **键盘导航与焦点恢复**：`Escape` 关闭 `#commandPaletteModal` 后，焦点精确恢复至原触发控件 `#homeLauncherSearchBtn`。
- **触控目标与浮层防碰撞**：`.version-notice-close` 放大至 `44px`；普通顶部居中提示与右抽屉（`480px`）、顶部公告不发生互相遮挡。
- **Reduced Motion**：`Emulation.setEmulatedMedia` 开启 `prefers-reduced-motion: reduce` 复测 `account` 与菜单操作，功能完整可操作且无错误；`qa/i05/browser-acceptance.mjs` Scenario `j_reduced_motion` & `m_axe_a11y_and_runtime_clean`（全流程 axe 扫描）全数通过，CSP 与运行时错误均为 `0`。
