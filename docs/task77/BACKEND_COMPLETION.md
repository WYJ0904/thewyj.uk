# Task77 邀请奖励后端补全报告

> **状态**：`CROSS_REPO_LOCAL_PASS`（Aeris 接收端已与 Codex Astra `#290` `a36d117c` 对齐，修复 `#288` 循环依赖回归；DS 侧基于 `#102` `1f1e3f9f` 的独立分支 `antigravity/task77-refund-events` 已补齐只读状态查询、财务管理员受控重放与真实双 D1 跨仓 E2E 验证。**生产未启用，商业规则与独立密钥隔离仍待 Astra 最终核定**）
> **分支**：Aeris `antigravity/v70-course-growth`（PR #288）/ DS `antigravity/task77-refund-events`（配对 Draft PR）
> **原则**：保留 Aeris `0077_task77_invites.sql`、`0086_task77_invite_events.sql` 与 DS `0097_ds_invite_refund_delivery.sql`，**零新增数据库迁移**；不建立第二套资金账本；未修改任何 UI/UX/CSS/动效/Android 代码；未操作生产库、真实资金、生产密钥或付费云资源。

---

## 一、10 项需求覆盖矩阵

| # | 需求项 | 状态 | 实现位置与说明 |
| --- | --- | --- | --- |
| 1 | 可信首次实际付费会员事件 | PASS（双 D1） | 复用 `0077` 触发器（Task13 审批履约 / Task67 纯实付钱包凭证），注册/充值/兑换/赠款/续订不触发；DS 端仅筛选 `business='membership' AND gift=0 AND amount=maximum AND amount>0 AND state='refunded'` |
| 2 | DS↔Aeris 跨站签名及事件回执 | PASS（双 D1） | **Aeris 接收端**拆分至独立模块 `functions/_lib/task77-event-api.mjs`（`POST /api/internal/ds-invites/v1`，复用 `ds-native-crypto.mjs` HMAC-SHA256、`reserveNonce` 防重放、独立密钥 `DS_INVITE_EVENTS_SECRET`、拒绝 `Origin`/`Cookie`/查询串/过期时间戳）。**DS 发送端**（`server/ds-wallet/invite-refunds.ts`）使用 `redirect: "manual"`、8s 超时、每次新 nonce、严格回执校验，并新增 `GET /api/admin/wallet/invite-refunds` 与 `POST /api/admin/wallet/invite-refunds/replay` |
| 3 | 首购双方各 3 天全功能会员 | PASS（双 D1） | 沿用 `0077` 原子状态机与触发器，专项会员（如 `finance_monthly`）独立保留 |
| 4 | 邀请人每月最多 3 次 / 共 9 天 | PASS（双 D1） | `inviteSummary` 与 `#290` 对齐（返回 `remaining`、`cap_reached`、`permanent_all_access`、`waiting`、`awaitingPurchase`），新增个人分页函数 `inviteHistory`（不暴露全局 `sale_seq`/对方 ID/邮箱/支付凭证） |
| 5 | 并发、回执丢失与事件重放防护 | PASS（双 D1） | Aeris 在撤权前原子写入 `task77_signed_events` 决策锁（`decision`），同 `eventId` 丢回执后换新 nonce 重试返回 `idempotent: true` 原回执；同 `eventId` 不同参数返回 `409 CONFLICT`；重复 nonce 返回 `409 REPLAY`；Task67 待定租约返回 `503`；DS `0097` 触发器保护终态回执不可篡改 |
| 6 | 会员退款撤销双方未使用奖励（已用不追缴） | PASS（双 D1） | 区分 `queued`（整段 3 天取消）、`active`（截断 `expires_at = reversed`，保留已消耗时段，零追缴/零负余额）、`used`（保留不取消）；未确认忽略（`ignored_unconfirmed`）；部分退款记 `partial_refund_review`；无对应邀请记录返回 `not_found` 且 `reconcileRequired: true` |
| 7 | 到期、历史永久权益及专项会员兼容 | PASS（双 D1） | `all_access_lifetime` 永久权益在发奖与撤权全过程均不受损、无现金/余额返还；`inviteSummary` 返回 `permanent_all_access` |
| 8 | 邀请奖励导致的容量与 AI 权益变化 | PASS（双 D1） | 复用既有 20 GB / 15 次月度 AI 规则且不重置已用额度；撤权后若超额对双方调用 `observeProtection` 进入 Task72 30 天保护期，不立即删文件 |
| 9 | 首购反复退款、重购及多账号滥用防护 | PASS（双 D1） | `task77_sales.buyer` 唯一约束阻断退款后重购再刷奖；同月同邀请人撤销 ≥ 2 次时写入非指纹 `abuse_review_flagged` 人工复核信号（不引入设备指纹） |
| 10 | Task74 可读取的非敏感审计事件 | PASS（双 D1） | `readInviteOperations` 挂载于 `readOperations().aeris.invites`（按北京时间完整自然日统计，且剔除 `id`/`sale_seq`/`meta`/`eventId`）；DS `readInviteRefundDeliveries` 同样不返回 `subject`/`user_id`/邮箱/凭证 |

---

## 二、#288 原 CI 失败排查结论

1. **`JavaScript and static site checks` → `qa/ds-sso/merge-policy.test.mjs`**：
   - 根因：#288 此前在 `functions/_lib/task77-invites.mjs` 内直接导入 `ds-native-api.mjs`，引发 `ds-account-merge.mjs:29:45` ESM 循环依赖（`ReferenceError: Cannot access 'mergeFinanceQueries' before initialization`）。
   - 修复：按 `#290`（`a36d117c`）方案将 `inviteEventRequest` 拆分到独立模块 `functions/_lib/task77-event-api.mjs`，由 `functions/api/[[path]].js` 引入。`qa/ds-sso/merge-policy.test.mjs`（3/3）与 `npm run test:task27`（33/33）均已本地通过。
2. **`Cloud-only browser, canonical session and toolbox` → `local-backend/test_interaction_feedback_browser.mjs`**：
   - 原日志（CI run `50586024005`）：`timeout waiting for replacement document and local test bindings`。
   - 核查：#288 未修改任何前端 UI/UX/CSS/动效或浏览器测试文件。修复后端模块循环依赖后，在原生 GitHub Actions CI 上复验；不放宽任何断言。

---

## 三、迁移清单与回滚方案

- **Aeris 新增迁移（已保留，未改写）**：`cloudflare/migrations/0086_task77_invite_events.sql`（纯增量表 `task77_signed_events`、`task77_audit_events` 及索引，无触发器）。
- **DS 已有迁移（#102 `1f1e3f9f` 已提供，未改写）**：`migrations/0097_ds_invite_refund_delivery.sql`（`ds_wallet_invite_deliveries` 表、索引及 3 条不可变触发器）。
- **本次零新增迁移**；不修改任何已应用迁移。
- **双端密钥合同**：`DS_INVITE_EVENTS_SECRET` 须为独立 43 位 opaque base64url 密钥，双端均强制拒绝与 `AERIS_DS_SSO_CLIENT_SECRET` / `DS_SHARED_WALLET_SECRET` / `DS_SHARED_STORAGE_SECRET` / `DS_ACCOUNT_ERASURE_SECRET` / `DS_OPERATIONS_SECRET` 复用。
- **回滚方案**：
  - 停用 Aeris `TASK77_INVITES=1` 与 DS `DS_INVITE_EVENTS_ENABLED=true` 即可立即暂停新发码、绑定、结算及派发。
  - 保留 `0086`、`0097` 两张增量表与所有原始账本/回执；不删表、不改写钱包流水或重发退款。

---

## 四、待 Codex Astra 核实事项（不擅自决策）

1. **自然月与名额口径**：当前暂按北京时间（UTC+8）自然月履约顺序计入，退款或风控拦截后**不补位**（待所有者与 Astra 确认）。
2. **部分退款政策**：当前部分退款返回 `partial_refund_review` 并置 `reconcileRequired: true`，默认转人工对账而非自动全撤。
3. **DS 计费 Worker 密钥隔离与调度频率**：`cloudflare/ds-billing-worker.ts` 复用既有每日 cron（`0 16 * * *`），60s 为最小重试退避而非实时轮询间隔；生产启用前须完成独立 Worker 密钥隔离复核。
4. **统一集成边界**：`#290`（后端评审分支，基于 `#287`）与 `#288`（含 Task79 课程）已对齐同一 Task77 线协议合同；最终合并及生产发布由 Codex Astra 统一执行。

---

## 五、本地串行验证证据（Aeris Resource Guard）

- **Aeris**（严格串行）：
  - `node --test qa/ds-sso/merge-policy.test.mjs` → PASS（3/3，485ms）
  - `npm run test:task27` → PASS（33/33 组，4m16s）
  - `node --test --test-concurrency=1 qa/task77-invites.mjs qa/task77-backend-complete.test.mjs qa/task74-retention.test.mjs` → PASS（3/3，65s）
  - `npm run cf:check` → PASS（Wrangler 4.118.0）
  - `node --test --test-concurrency=1 qa/task78/public.test.mjs qa/task78/backend-complete.test.mjs` → PASS（4/4，49.7s）
- **DS**（`antigravity/task77-refund-events`，严格串行）：
  - `npm run check:db-schema` → PASS（`0001`–`0097`）
  - `npm run typecheck` → PASS
  - `npm run lint` → PASS（0 warnings / 0 errors，630 files）
  - `npm run build:api` → PASS（Wrangler 4.164.0）
  - `node --test scripts/db/task77-invite-delivery.test.mjs` → PASS（2/2，18.2s）
  - `node --test --test-concurrency=1 scripts/db/task68-wallet.test.mjs scripts/db/migrations.test.mjs` → PASS（25/25，13m49s）
  - `TASK77_AERIS=... node --test scripts/db/task77-joint-e2e.mjs` → PASS（1/1，16.7s，真实双 D1 合成资金全链路）
- **并发与指标说明**：全部重型测试严格**串行执行**，无并发重叠；未采集且未编造任何 CPU/内存数据。
