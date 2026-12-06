# Aeris V6.3 — Task33 全站 PWA 离线队列与通用恢复交付报告

- **任务编号**：Task33（Aeris V6.3）
- **开发分支**：`hydrogen/task33-pwa-offline-recovery`
- **基线提交（`main`）**：`b65d99dc113f002934b0f19222afc7b0b3e8c2c8`（Web Production `v2026.12.06.3`，Android Stable `1.3.44 / 57`）
- **本次发布版本**：`v2026.12.06.4`（`ASSET_RELEASE = "20261206-aeris-task33"`，Build `2026-12-06-aeris-task33-pwa-offline-recovery`）
- **数据库迁移**：`cloudflare/migrations/0050_task33_offline_idempotency.sql`（`task33_idempotency_records`）

---

## 一、Part A — 全站非财务模块离线能力审计矩阵

| 业务模块 | 原有离线支持 | 本机草稿（未提交） | 通用/专项恢复机制 | 安全自动重放策略 | 本轮处理与复用决策 |
| --- | --- | --- | --- | --- | --- |
| **个人首页与工作台（Bento）** | Shell + 本机配置缓存 | `aerisOfflineDrafts:v1`（`workspace:bento`） | N/A（本机偏好） | 仅还原未保存编辑态，不自动提交 | **补齐草稿**：在 `js/core/home-widgets.js` 补齐账号隔离的未保存 Bento 草稿持久化与保存/丢弃清理 |
| **学习与日语模块（Task7 / Task26）** | 离线可用、本地优先 | `vocabWords:*`、`wrongBook:*`、`wrong_rejudge:*` | 复用 Task7 `learning-sync.js` 与 Task26 `mastery.js` / `wrong-review-sync.js` | **禁止迁移**：继续沿用原专项引擎 | **保持原引擎 + 补齐重判草稿**：`app.js` 补齐错题重判输入框本机草稿；在恢复中心展示专项同步状态 |
| **工具箱与临时分享** | 部分工具纯本地离线运行 | 工具输入草稿（文本/JSON 等）与临时分享/房间非密码草稿 | 通用队列 `tool_favorite`、`tool_recent`、`tool_history_clear`、`tool_config_save`、`tool_config_delete` | 仅安全偏好/预设配置/最近记录自动同步；**临时分享创建与房间留言禁入无确认自动重放** | **补齐草稿+白名单队列+幂等**：`tools.js` 剥离分享密码草稿；临时分享/房间发帖追加稳定 `X-Idempotency-Key` 防止超时或丢失响应重复创建 |
| **工作流与私人配置** | 仅 `localStorage` | `wyjToolWorkflows:v*` | 通用队列 `tool_config_save` / `tool_config_delete` | 支持断网保存/修改/删除有序依赖重放及“离线新建再删除”相互抵消 | **补齐队列与顺序依赖**：`workflows.js` 持久映射 `wyjWorkflowCloudIds:v1:*`，断网编辑/删除自动依赖前序新建返回的云端 `id` |
| **产品反馈与功能投票** | 无草稿，断网即报错 | `feedback:submit`（不自动提交） | 通用队列 `feedback_submit` / `feedback_vote` | **草稿不自动提交**；仅用户明确点击提交后进入队列并带 `X-Idempotency-Key` | **补齐草稿+队列+幂等**：`app.js` 新增 `#feedbackDraftBar` 与稳定提交幂等键 |
| **站内重要通知回执** | 仅内存暂存 | N/A | 通用队列 `message_receipt` | 明确关闭/确认动作后联网补发已读回执 | **补齐队列**：`app.js` `saveSiteMessageDismissal` 与 `acknowledgeActiveSiteMessage` 接入队列 |
| **文件传输（Task22）** | 分片校验 + 本地控制态 | N/A | 复用 `js/transfer/app.js` | **禁止盲目重放二进制分片上传** | **原样复用**并在状态面板展示当前传输摘要 |
| **个人财务账本（Task16 / Task21）** | 专项权威账本 + Android Outbox | 复用已有机制 | 复用 `js/finance/*` | **不介入非财务队列** | **严格隔离保留**，仅在状态面板只读汇总待同步数量 |
| **账户安全 / 充值 / 管理员 / AI** | 在线强校验 | **严禁保存密码/Token/凭据** | Step-up 与强认证链路 | **明确禁止纳入自动重放** | 保持在线即时鉴权，不进离线草稿或通用队列 |

---

## 二、Part B–F — 架构设计与边界实现清单

### 1. 白名单与禁止自动重放列表
- **允许进入通用 Outbox 自动重放的白名单（`ALLOWED_OUTBOX_KINDS` in `js/core/storage.js`）**：
  1. `feedback_submit`（`POST /api/feedback`）
  2. `feedback_vote`（`POST /api/feedback/vote`）
  3. `message_receipt`（`POST /api/messages/receipt`）
  4. `tool_favorite`（`POST /api/tools/favorite`）
  5. `tool_recent`（`POST /api/tools/recent`）
  6. `tool_history_clear`（`POST /api/tools/history/clear`）
  7. `tool_config_save`（`POST /api/tools/config/save`）
  8. `tool_config_delete`（`POST /api/tools/config/delete`）
- **明确禁止无人确认自动重放的操作**：
  - 支付、充值订单、退款处理（Task13 / Task21）。
  - 登录、注册、密码/口令修改、MFA 绑定、设备会话管理、账户注销（Task12 / Task27 / PR #200）。
  - 管理员授权、系统开关、公告发送、用户封禁/强退（Task18 / Task25）。
  - Workers AI 判卷、出题、词表联想与财务 AI 辅助建议。
  - 文件传输二进制分片上传（Task22）、有时效性的临时文字/剪贴板/二维码/房间创建及房间即时留言（Task14，仅保留非密码草稿 + 主动提交单次防重 `X-Idempotency-Key`）。

### 2. 存储、去重与 D1 幂等保护
- **客户端持久化**：
  - 草稿存储：`aerisOfflineDrafts:v1:<accountId>`（`localStorage`，单账号容量/条目上限保护，自动剥离 `password/passwd/secret/token/cookie/grant/credential/passphrase/authorization` 字段）。
  - 队列存储：主存储 `IndexedDB`（`aeris-offline-outbox-v1`，`durability: "strict"`）+ 降级 `localStorage`（`aerisOfflineOutbox:v1:<accountId>`），登记于 [qa/frontend-storage-contract.json](../qa/frontend-storage-contract.json)（36 个存储家族全量通过审计）。
  - 跨标签防重：`navigator.locks` 锁 + `BroadcastChannel` + `flush` 内互斥，避免多标签同时提交同一任务。
- **服务端 D1 原子幂等（`functions/_lib/task33-idempotency.mjs` + `0050_task33_offline_idempotency.sql`）**：
  - 表 `task33_idempotency_records` 主键 `(scope, owner_key, idempotency_key)`，通过 `INSERT ... ON CONFLICT DO NOTHING` 占位、载荷 SHA-256 摘要校验（载荷篡改返回 `409 idempotency_conflict`）、处理中并发返回 `409 idempotency_in_progress`、完成后缓存并按原 HTTP 状态码重放结果（含 `idempotent_replay: true`）。
  - 已覆盖路由：`POST /api/feedback`、`POST /api/temporary/text`、`POST /api/temporary/qr`、`POST /api/temporary/clipboard`、`POST /api/share/room/post`、`POST /api/tools/recent`、`POST /api/tools/config/save`；`favorite`/`vote`/`receipt`/`config/delete` 等均天然幂等并附带 `X-Idempotency-Key`。

### 3. 网络分层、恢复生命周期与安全隔离
- `js/core/api.js` 导出 `classifyNetworkFailure` / `isTransientNetworkError` / `isPermanentBusinessError`：区分 `offline`、`timeout`、`server_transient`、`unreachable`、`auth_invalid`、`entitlement_denied`、`business_rejected`、`account_changed`、`aborted`。
- 恢复触发时机：`online`、`pageshow`、`visibilitychange`、`navigator.connection.change`、`/api/health` 恢复健康、用户手动重试及 Service Worker 渐进式 `sync` 事件（`aeris-offline-sync` -> `AERIS_OFFLINE_SYNC_TRIGGER`）。
- 永久性业务错误（`400`/`422`）、会员权益失效（`403` / `membership_required`）或超过最大重试次数（`MAX_AUTO_RETRY_ATTEMPTS = 8`）立即停止自动重试并置为 `failed`（UI 显示「需要你处理」）。
- 账号切换、退出、`auth_invalid`（规范会话失效）立即终止当前 `flush`，不同账号队列与草稿物理隔离；`clearAccountLocalData` 同步清理所属账号草稿、队列与工作流云端映射。
- Service Worker 维持原有 `CORE_SHELL = 81` / `REQUIRED_SHELL = 89` 契约，不缓存 `/api/*` 私有接口，版本升级保留客户端草稿与 IndexedDB 队列。

### 4. 产品级离线与恢复 UI/UX 与 Task31 可观测性
- 顶栏集成 `.offline-sync-pill`（`#offlineSyncStatusPill`），账户「同步」页新增 `#accountOfflineRecoverySection`，点击打开统一弹窗 `#offlineRecoveryModal`（支持桌面/移动端浅色与深色主题，展示在线/离线状态、待提交队列单条重试/放弃、专项模块同步概览、本机未提交草稿管理）；反馈表单增加 `#feedbackDraftBar`。
- `app.js` 通过 `observability.js` 上报脱敏同步事件（`domain: "frontend_runtime"`, `stage: "offline_recovery"`），不含用户原文、Token、邮箱或密钥。

---

## 三、本地与端到端测试实测结果

| 检查项 / 套件 | 命令 | 结果 |
| --- | --- | --- |
| Task33 单元 + Miniflare D1 幂等/安全测试 | `node local-backend/test_task33_offline_recovery_js.mjs` | **PASS**（7 组全通过） |
| Task33 Chromium 端到端 + 9 视口深浅色截图 + SW 跨版本升级 | `node qa/task33/offline-recovery-browser.mjs` | **PASS**（8 项端到端场景 + 9 张截图零横向溢出零运行时错误） |
| P0 登录持久化与 Via 兼容性回归（PR #200） | `node qa/p0-login-persistence/browser.mjs` | **PASS**（12/12 通过） |
| Service Worker 安装与完整性合约 | `node --test qa/p07-release/sw-install.test.mjs` | **PASS**（20/20 通过） |
| Task26 学习与错题系统回归 | `npm run test:task26` | **PASS**（全 12 个子套件通过） |
| Task11 / Task14 / Task15 / Task31 / Task32 D1 套件 | `test_task11/14/15/31/32` | **PASS**（10 + 13 + 19 + 8 + 9 全通过） |
| 学习同步 / 工具箱 / 工作流 / Core JS 自检 | `test_learning_sync_js / test_tools_js / test_workflows_js / test_core_js` | **PASS**（全通过） |
| Cloudflare Worker 编译与静态审计门禁 | `npm run cf:check`、`check_js_module_graph.mjs`、`check_storage_contract.mjs`、`check_task15_cloud_only.mjs`、`audit_async_interactions.mjs`、`functional_audit_gate.py`、`repository_audit.py`、`local-backend/test_static.py` | **PASS**（31 项静态单测 + 全站 2774 文件门禁通过） |

- **真机 Via / Android WebView 未实测说明**：按本次任务范围不执行实体 Android 设备 ADB 实测及 APK 构建（Android 维持 `1.3.44 / 57`），Android WebView 行为以 Chromium Mobile UA 持久上下文自动化 12 项 + Task33 8 项验证结果为准，真机体验待人工最终复核。

---

## 四、回滚方案

1. **Web 回滚**：通过 Cloudflare Pages 回滚至 `main` 前一发布版本（`v2026.12.06.3` / 提交 `b65d99dc113f002934b0f19222afc7b0b3e8c2c8`），或在 GitHub 还原本次合并提交并重新部署。
2. **D1 迁移安全性**：`0050_task33_offline_idempotency.sql` 仅新增独立幂等记录表 `task33_idempotency_records` 及索引，不修改任何现有业务表结构或字段；若代码回滚至上一版本，现有 `task33_idempotency_records` 表保持惰性兼容、不阻塞旧版本运行，无需执行破坏性 `DROP TABLE`。
3. **客户端存储兼容性**：`aerisOfflineDrafts:v1:*` 与 `aeris-offline-outbox-v1` 独立存储，不覆盖或污染既有学习、错题与财务存储结构，回滚页面代码后原有模块读写不受影响。

---

## 五、资源调度与进程清理报告（Aeris Resource Guard）

- **重型测试执行列表**：`qa/task33/offline-recovery-browser.mjs`（Chromium + Miniflare D1/R2）、`qa/p0-login-persistence/browser.mjs`（Chromium + Miniflare D1/R2）、Task11/14/15/26/31/32/33 Node + Miniflare 集成测试。
- **并发配置**：严格按串行顺序逐一执行重型浏览器与 Miniflare 套件，无任何重型套件并发重叠运行。
- **进程与后台任务清理**：所有浏览器测试脚本退出前均经 CDP `Browser.close` 与 `mf.dispose()` 清理；任务完成后核查工作区无任何由本次任务遗留的 `workerd`、`node` 或测试启动的 `chrome` 子进程。
- **性能指标**：不编造或估算未实测 CPU/内存数值。
