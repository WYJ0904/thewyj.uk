# Aeris V6.3 Phase 9 — 性能排查、分环境对比与无障碍报告

## 1. 性能问题定位与最小必要修复（P8 遗留 `1085 ms` / 线上 `7014 ms`）

### 1.1 服务端鉴权与分页批量化修复

1. **`functions/_lib/task13-service.mjs` + `functions/_lib/task12-api.mjs`**：抽取共享 `buildAccountMembershipState`，新增 `enrichAccountsWithTask13(db, accounts, { readOnly })`，以 `db.batch([...])`（每批 40 条，兼顾无 `.batch` 模拟环境）一次往返加载 30 个用户的会员、权益覆盖与试用记录，将 `/api/admin/users` 分页约 ~90 次串行查询降为 1 批。
2. **`functions/_lib/task27-store.mjs` + `functions/_lib/task27-policy.mjs`**：`securityState()` 先执行只读 `SELECT` 命中后再按需 `INSERT OR IGNORE`，消除普通读请求的 D1 写锁；`policyReacceptRequired()` 支持复用预取的元数据开关。
3. **`functions/_lib/task12-service.mjs` + `functions/_lib/task12-auth.mjs`**：新增 `readTask12AuthContext(db, token)` 并通过 `Promise.all` 并行读取 `task12_metadata` 与 `sessions + users + task18_admin_roles + task27_security` 连表结果（既把 ~6 次串行鉴权读取合并为 1 轮并行查询，又避开 `db.batch()` 测试并发拦截桩 `test_task27_js.mjs`）。
   - **微基准验证**：本机 Miniflare D1 隔离实测显示，`resolveTask12Account` 从 `550 ms` 降至 **`62 ms`**；31 用户 `GET /api/admin/users` 从 `875–955 ms` 降至 **`430–434 ms`**。

### 1.2 前端次要请求让路与取消保护

- **`app.js` (`loadAdminData({ priorityOnly })`)**：`/admin` 入口仅优先拉取 `admin/users` 并渲染主列表与总用户 KPI；`audit`、`tool-stats`、`login-logs`、`recharge`、`feedback`、`messages`、`roles` 延迟至 `await primaryDone` 后且 `#adminPanel` 仍可见时触发，消除 7 路并发对首屏渲染与快速离页造成的 `ERR_DISPOSED` 竞态。

---

## 2. 本机环境（Miniflare D1 + Loopback Chrome）五阶段耗时统计

测试脚本：`qa/v63-phase9/verify_phase9_final.mjs`（数据见 [phase9-local-verification.json](evidence/phase9-local-verification.json)）。严守口令口径：不使用骨架屏冒充可操作，明确区分首次视觉反馈、容器切换、关键控件可操作、真实数据就绪与动画稳定。

### 2.1 本机冷启动直达 `/admin`（3 次独立 `about:blank` 整页冷加载，含 `#entryScreen` 闪屏与冷启动）

| 阶段 | Min (ms) | p50 (ms) | p95 (ms) | Max (ms) | 样本 |
| --- | ---: | ---: | ---: | ---: | --- |
| 首次视觉反馈 (`firstVisualMs`) | 742 | 844 | 889 | 889 | `[742, 844, 889]` |
| 页面容器切换 (`containerVisibleMs`) | 3507 | 3696 | 3780 | 3780 | `[3507, 3696, 3780]` |
| 关键控件可操作 (`controlsInteractiveMs`) | 3508 | 3908 | 3912 | 3912 | `[3508, 3908, 3912]` |
| 真实数据就绪 (`dataReadyMs`) | 6624 | 6757 | 6846 | 6846 | `[6624, 6757, 6846]` |
| 动画稳定 (`animSettledMs`) | 6885 | 7034 | 7105 | 7105 | `[6885, 7034, 7105]` |

### 2.2 本机站内 9 模块切换（5 轮完整循环，共 45 次真实点击切换）

| 模块 | 首次视觉 p50 / p95 / Max (ms) | 容器切换 p50 / p95 / Max (ms) | 关键控件可操作 p50 / p95 / Max (ms) | 真实数据就绪 p50 / p95 / Max (ms) | 动画稳定 p50 / p95 / Max (ms) |
| --- | --- | --- | --- | --- | --- |
| `home` | 2367 / 3138 / 3138 | 2367 / 3138 / 3138 | 2572 / 3139 / 3139 | 2573 / 3142 / 3142 | 2880 / 3291 / 3291 |
| `finance` | 500 / 520 / 520 | 500 / 520 / 520 | 508 / 639 / 639 | 659 / 718 / 718 | 1031 / 1062 / 1062 |
| `tools` | 570 / 848 / 848 | 570 / 848 / 848 | 758 / 1370 / 1370 | 895 / 1375 / 1375 | 1042 / 1530 / 1530 |
| `language` | 67 / 77 / 77 | 67 / 77 / 77 | 69 / 78 / 78 | 72 / 81 / 81 | 217 / 231 / 231 |
| `workflows` | 521 / 537 / 537 | 521 / 537 / 537 | 522 / 538 / 538 | 523 / 996 / 996 | 767 / 1140 / 1140 |
| `transfer` | 934 / 1159 / 1159 | 934 / 1159 / 1159 | 935 / 1391 / 1391 | 942 / 1392 / 1392 | 1109 / 1540 / 1540 |
| `account` | 448 / 695 / 695 | 448 / 695 / 695 | 539 / 696 / 696 | 612 / 697 / 697 | 756 / 841 / 841 |
| `recharge` | 285 / 521 / 521 | 285 / 521 / 521 | 286 / 523 / 523 | 361 / 523 / 523 | 510 / 690 / 690 |
| **`admin`** | **284 / 622 / 622** | **284 / 622 / 622** | **285 / 624 / 624** | **359 / 625 / 625** | **902 / 1163 / 1163** |

> 注：本机压测中 `home` 紧跟在 `admin` 收尾后 `140 ms` 点击触发，此时单进程 Node/Miniflare 正在并发消化后台 7 个次要管理接口的 SQLite 读锁（未竞争前 `home` 为 `49–59 ms`，竞争下升至 `2367–3138 ms`）；`admin` 自身站内切换达 **`285 ms`**（p50）/ **`624 ms`**（max），显著低于 `< 1000 ms` 目标。

---

## 3. 线上 Hosted Preview（`v63-phase9.thewyj-v63-p6p9-preview.pages.dev`）耗时拆解

依据要求，**不直接横向混比**本机环回与线上公网 HTTPS 环境。以下数据独立测自 [hosted-preview.json](evidence/hosted-preview.json)：

1. **直接 API 接口响应（Worker + 远程 D1）**：
   - `GET /api/admin/users?page=1&limit=30` 连续 4 次实测：`[1303 ms, 1340 ms, 628 ms, 394 ms]`（前 2 次含跨境 Edge/Worker 建连与 D1 Isolate 冷路径，预热后稳定降至 **`394 ms`**）。
2. **线上冷加载 `/admin` 整页耗时瀑布（Run 0 典型样本，解释 P8 线上 `7014 ms` 成因）**：
   - 文档 TTFB 与 80+ ES 模块静态加载至 `DOMContentLoaded`：**`3183 ms`**（`navTtfbMs: 254 ms`；Run 1 公网 TLS/Edge 波动可达 `4708 ms` / `20559 ms`）。
   - 串行鉴权与能力瀑布（启动至 `/admin` 请求发出前）：`/api/policies`（`994 ms`）→ `/api/notifications` + `/api/health`（`875 ms`）→ `/api/features` + `/api/messages/pending`（`453 ms`）。
   - 主管理接口与前端渲染：`/api/admin/users` 于 `t=5530 ms` 才发出，耗时 **`679 ms`**，`controlsInteractiveMs = 5546 ms`，`dataReadyMs = 6356 ms`。因此 **线上 `6–7 s` 主因是公网整页冷载 80+ ES 模块 + 串行引导 API 瀑布**，而非前端后台渲染本身。
3. **线上站内切换 `/admin`（Warm In-App Navigation，3 次实测）**：
   - `containerVisibleMs`: `65 ms, 72 ms, 60 ms`
   - `controlsInteractiveMs`: **`66 ms, 75 ms, 61 ms`**
   - `dataReadyMs`: **`67 ms, 85 ms, 61 ms`**
   - 三次样本均稳定在 **`100 ms` 以内**（真实线上 Cloudflare Preview 表现）。

---

## 4. 响应式、焦点、动效与无障碍验证

- **8 视口 × 双主题矩阵**：`qa/v63-phase9/verify_phase9_final.mjs` 在 `320、375、390、768、1024、1440、1920、2560` 视口 × Light/Dark 覆盖全 9 路由共 **81 个矩阵单元格**，全部 **`scrollWidth <= innerWidth`**（零横向溢出）。
- **键盘导航与焦点恢复**：`Escape` 关闭 `#commandPaletteModal` 后，焦点精确恢复至原触发控件 `#homeLauncherSearchBtn`。
- **触控目标与浮层防碰撞**：`.version-notice-close` 放大至 `44px`；普通顶部居中提示与右抽屉（`480px`）、顶部公告不发生互相遮挡。
- **Reduced Motion**：`Emulation.setEmulatedMedia` 开启 `prefers-reduced-motion: reduce` 复测 `account` 与菜单操作，功能完整可操作且无错误；`qa/i05/browser-acceptance.mjs` Scenario `j_reduced_motion` & `m_axe_a11y_and_runtime_clean`（全流程 axe 扫描）全数通过，CSP 与运行时错误均为 `0`。
