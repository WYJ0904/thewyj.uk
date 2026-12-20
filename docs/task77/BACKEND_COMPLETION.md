# Task77 邀请奖励后端补全报告

> **状态**：`PARTIAL`（Aeris 侧后端契约、新增迁移 `0086`、签名事件接收端点、未用奖励精准撤销、Task72 存储保护、无指纹滥用告警、去标识化 Task74 审计及全部隔离 D1 测试均已通过；**DS 侧真实钱包退款事件发送器尚未修改/联调**，需由 Codex Astra 跨仓协调并确认商业策略假设后方可启用生产）
> **分支**：`antigravity/v70-course-growth`
> **原则**：保留全部既有 `0077_task77_invites.sql` 迁移、价格、3 天全功能奖励金额、每月 3 次/9 天上限及原业务合同，未修改任何 UI/CSS/Android 代码，未动生产余额或生产开关。

---

## 一、10 项需求覆盖矩阵

| # | 需求项 | 状态 | 实现位置与说明 |
| --- | --- | --- | --- |
| 1 | 可信首次实际付费会员事件 | PASS（隔离 D1） | 复用 `0077` 触发器（Task13 审批履约 / Task67 纯实付钱包凭证），注册/充值/兑换/赠款/续订不触发 |
| 2 | DS↔Aeris 跨站签名及事件回执 | PARTIAL | **Aeris 接收端已实现**：`POST /api/internal/ds-invites/v1`（复用 `ds-native-crypto.mjs` HMAC-SHA256、`reserveNonce` 防重放、独立密钥 `DS_INVITE_EVENTS_SECRET`、拒绝 `Origin`/`Cookie`/查询串/过期时间戳）。**DS 侧退款事件发送端待 Astra 跨仓协调** |
| 3 | 首购双方各 3 天全功能会员 | PASS（隔离 D1） | 沿用 `0077` 原子状态机与触发器，专项会员（如 `finance_monthly`）独立保留 |
| 4 | 邀请人每月最多 3 次 / 共 9 天 | PASS（隔离 D1） | `inviteSummary` 保留 `remaining`，补充 `cap_reached`，明细沿用个人分页接口（严格去标识化，不暴露对方 ID/邮箱/支付凭证）；触发 `cap_reached` 审计 |
| 5 | 并发、回执丢失与事件重放防护 | PASS（隔离 D1） | `task77_signed_events` 以 `event_id` 幂等：新 nonce 重试同 `eventId` 返回 `idempotent: true` 原回执；同 `eventId` 不同参数返回 `409 CONFLICT`；重复 nonce 返回 `409 REPLAY` |
| 6 | 会员退款撤销双方未使用奖励（已用不追缴） | PASS（隔离 D1） | 区分 `queued`（整段 3 天撤销）、`active`（截断 `expires_at = reversed`，保留已消耗时段，零追缴/零负余额）、`used`（保留）；未确认/未知退款忽略不扣权益；部分退款记 `partial_refund_review` 待对账 |
| 7 | 到期、历史永久权益及专项会员兼容 | PASS（隔离 D1） | `all_access_lifetime` 永久权益在发奖与撤权全过程均不受损、无现金/余额返还；`inviteSummary` 新增 `permanent_all_access` |
| 8 | 邀请奖励导致的容量与 AI 权益变化 | PASS（隔离 D1） | 复用既有 20 GB / 15 元月等效 AI 成本规则且不重置已用额度；撤权后若超额触发 `observeProtection` 进入 Task72 30 天保护期，不立即删文件 |
| 9 | 首购反复退款、重购及多账号滥用防护 | PASS（隔离 D1） | `task77_sales.buyer` 唯一约束阻断退款后重购再刷奖；同月同邀请人撤销 ≥ 2 次时写入非指纹 `abuse_review_flagged` 人工复核信号（不引入设备指纹） |
| 10 | Task74 可读取的非敏感审计事件 | PASS（隔离 D1） | 新增 `readInviteOperations(db, ...)` 并挂载于 `readOperations()` 返回的 `aeris.invites`；审计 ID 与载荷均不包含用户 ID、邮箱或支付凭证 |

---

## 二、新增迁移与回退方案

- **新增迁移**：`cloudflare/migrations/0086_task77_invite_events.sql`（纯增表与索引，无触发器，不修改 `0001`–`0085`）。
  - `task77_signed_events`：跨站签名事件幂等账本。
  - `task77_audit_events`：非敏感运营审计事件表。
- **回退方案**：
  - 应用层关闭 `TASK77_INVITES=1` 即暂停新发码/绑定/结算及签名退款接口（返回 `503 UNAVAILABLE`）。
  - `0086` 为纯增量表，回退应用代码时保留两张新表不影响旧代码运行；不执行删表或抹除历史奖励记录。

---

## 三、待 Codex Astra 协调事项

1. **DS 侧钱包退款事件发射器**：本仓库不包含 DS 钱包写端代码，已冻结 `invites.v1` JSON 与 HMAC 契约（见 `functions/_lib/task77-invites.mjs`），需由 Astra 在 `ds.thewyj.uk` 接入发送与重试逻辑。
2. **独立密钥配置**：启用前需在双端注入独立 43 位 opaque 密钥 `DS_INVITE_EVENTS_SECRET`（严禁复用 `DS_SHARED_WALLET_SECRET` / `DS_SHARED_STORAGE_SECRET` / `DS_ACCOUNT_ERASURE_SECRET` / `DS_OPERATIONS_SECRET` / `AERIS_DS_SSO_CLIENT_SECRET`）。
3. **商业假设确认**：自然月 UTC+8 口径、退款后名额不补位、部分退款默认转人工对账而非自动全撤，仍按 `docs/task77/INVITATIONS.md` 待 Astra 与所有者最终确认后方可开启生产。

---

## 四、隔离测试证据

- `node --test qa/task77-invites.mjs` → PASS（原有回归全通过）
- `node --test qa/task77-backend-complete.test.mjs` → PASS（覆盖 HMAC 验签、密钥复用拦截、nonce 重放、丢回执幂等重试、参数冲突 409、未确认忽略、部分退款人工复核、全额退款截断未用时段并保留已用窗口、Task72 超额保护不删文件、永久会员兼容、退款重购防刷、同月二次撤销无指纹滥用告警、Task74 零 PII 审计读出）
- `node --test qa/task74-retention.test.mjs` → PASS（原有 D7/D30 留存测试全通过）
- 注：实测期间发现以下问题：① `settleInvites` 中 `SELECT` 误复用 `?2` 起始占位符；② `abuse_review_flagged` 审计 ID 曾拼接 `row.inviter`，已去标识化为 `t77a:abuse:<month>:<seq>`；③ 集成时按运营总览的北京时间完整自然日统计，查询后复核管理员权限。


## 联合分支复核边界

保留上方来源记录。当前接收器位于 task77-event-api.mjs，避免会员模型静态依赖整个认证路由。按本地已履约的 Task67 钱包订单核对主体及原额，未确认和部分退款不撤权。完整请求决定在撤权前固定，重试须更换 nonce 并保持同一事件语义。会员操作占用时返回 503，待原事件重试，不虚报撤销完成。运营摘要不返回事件编号、流水序号或原始元数据。上游事件发送、异常对账、账户清除范围和生产授权仍待复核。未开放签名接口或生产奖励。
