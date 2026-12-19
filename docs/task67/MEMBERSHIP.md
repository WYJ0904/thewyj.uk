# Task67 会员、赠送与兑换码

本分支供 Dot 集成，保持 Draft。Aeris 基线 fe5afc31f1bff243e76d1c07193057c28c4b1613。直接依赖 [Aeris #265](https://github.com/WYJ0904/thewyj.uk/pull/265) 的 1ecd65f48229fa1e6c2423d511d313ddd36a87ec，配套 [DS #92](https://github.com/WYJ0904/ds.thewyj.uk/pull/92) 的 0db570ab7edd9a5a03765a9e178aa2e80a928b81。对接 [Task69 #267](https://github.com/WYJ0904/thewyj.uk/pull/267)。[Hotfix-66 #266](https://github.com/WYJ0904/thewyj.uk/pull/266) 尚未在该基线。未启用真实钱包、迁移远程数据、发布或修改 Android。

## 依据与边界

核对 2026-12-15《最新新任务》170–177 行及《最新完整》114–120、193、854–862 行。源清单 SHA-256 82378ebef51f8e23671ceec96f2bb3d8676b2e8d04075ffa74ad55b991809537 与 [路线索引](../ROADMAP_STATUS.md) 一致。未找到提示中的英文同名文件。保留工作区历史暂停和既有豁免。本次范围为在线 Pages 和 D1，local-backend 的历史 Python 服务器仅用于旧合同测试，不可作为线上交易后备。

- [Stripe Billing](https://docs.stripe.com/billing/subscriptions/prorations) 的未使用时段与新周期分别核算。[幂等请求](https://docs.stripe.com/api/idempotent_requests) 用于固定操作参数与重放。金额取实际订单，按秒计算，逐笔向下取整至微元。全功能购买完整收取 30,000,000 微元。没有调用 Stripe、引入 SDK 或照搬其计费策略。
- 参考 [Kill Bill 0.25.7](https://github.com/killbill/killbill/releases/tag/killbill-0.25.7)（[Apache-2.0](https://github.com/killbill/killbill)）的 [Payment Plugin 状态](https://docs.killbill.io/latest/payment_plugin)。明确拒绝、确认完成、结果未知分开处理。复用 Task13、Task27、Task32、Task34 和 Task68，无新运行依赖。

## 业务合同

当前目录每 30×24 小时一周期。英/日单语言、财务、Android 通知各 8 元，双语言与工具箱各 20 元，全功能 30 元。专项价格读 Task13 目录。各方案独立，单语言按语言区分。同方案续购从最近到期点顺延。旧订单沿用原快照，无追溯续费。下架三类永久方案，已有永久和 legacy 保留。旧双语言永久不等于全功能永久。管理员沿用 Task13 原授权层级授予全功能永久。只拦截会员购买和续订，不改变其他消费路径。

- 服务端 `membershipForBilling(db, userId)` 位于 `functions/_lib/task67-entitlements.mjs`。仅接受可信 Task12 主体。返回 `{version:"membership.v1", userId, asOf, paidMember, allAccess, lifetime, plans, entitlements}`。有效会员身份包括历史、赠送、兑换和单语言体验。单项权限覆盖或管理员角色本身不产生会员身份。仅全功能永久令 lifetime 为真。全功能期内 plans 只给最高档，底层专项记录保留。Task69 决定折扣。禁用、删除、未知主体或 D1 故障不得视为有效会员。
- GET /api/membership/plans 提供 duration_days 和 wallet_enabled。GET /api/recharge/mine 仅返回本人旧订单、续费、最近 30 个资金操作和最近 50 条领取历史。微信/支付宝仍走 /api/recharge/request、confirm、管理员 process。新单 auto_renew 默认 true。POST /api/membership/purchase 只接收 plan、trial_language、auto_renew 和客户端稳定 key。POST /api/membership/renewal 使用 membership_id、enabled，账户及状态由 SQL 限定。
- 管理员账户编辑器沿用 Task13 赠送，另有 POST /api/admin/membership/issue、revoke 及 GET /api/admin/membership/codes。写操作使用 admin_entitlements 二次验证。默认指定账户一次，非定向码限 1–10000 次，每账户一次，授予天数和有效窗口各 1–3650 天。明码仅签发时返回，库中仅存摘要。/api/membership/gift-preview 和 /api/membership/redeem 只接受 code，限速并在写入时重新核验。核销、授权、审计同批提交。撤销阻止后续领取，回收已授权益仍走权限管理。赠送不生成资金凭据、自动扣款或升级退款。
- 公开购买页与订单页复用 Aeris 的主题、分段切换、FLIP、减少动效和语言目录。支付协议保留简体中文原文，购买摘要、费用和续费规则三语展示。

## 资金与异常恢复

先写 task67_operations，同一账户最多一个 pending，参数与本地快照冻结。使用 [wallet.v1](../task68/WALLET_V1.md)，operationId=orderId=本地操作 UUID，quoteId=membership.v1:UUID。原专项 sourceId 是 direct:原 Task13 订单 ID 或 wallet:原操作 ID。仅有实付凭据的剩余时长可退。跨专项互购不退，全功能已有覆盖时购买专项不增加资源。DS 在会员操作中退回实付并扣完整价。直接核销已收款，仅传 0 与非空退款列表。Task68 单次上限 24 个来源，超限需人工核对，禁止拆批部分入账。

钱包确认后在一次 Aeris D1 batch 中完成本地状态、原权益终止、退款凭据、新权益、续费和直接支付履约。Task32 重复退款由接口和数据库共同拦截。钱包调用与 D1 不共享事务。45 秒租约过后先按相同主体与操作号查 status。仅 NOT_FOUND 可原参数重试。余额不足终止本次，自动续费不足时关闭续费，不延长权益。回执丢失、冲突和其他未知结果保持 pending，不创建新键。直接核销中断后，由有权管理员复核原单并再次批准。钱包购买和续费由现有 task30-retention-worker 定时重试，每轮最多 10 个待核对和 10 个到期周期。禁止用管理员授权代替付款履约。

对账时检查以下只读查询。按 id 查询钱包 status，核对主体、业务、订单、报价、完整价、giftMicros=0、creditMicros 与 snapshot。先恢复可重放履约。若已确认无法履约，由 Dot 按 Task68 手册人工复核原号补偿，涉及直接支付时须同时核对原始收款。冲正失败、回执不匹配或已补偿但本地未结清时保持隔离，禁止再次扣款或直接删除状态。

~~~sql
SELECT id, user_id, request_key, kind, plan, amount, state, created, updated
FROM task67_operations WHERE state='pending' ORDER BY updated;
SELECT o.id, o.kind, o.amount, json_extract(o.receipt,'$.creditMicros') AS confirmed,
       COALESCE(SUM(c.micros),0) AS recorded, m.status
FROM task67_operations o LEFT JOIN task67_credits c ON c.operation_id=o.id
LEFT JOIN task13_user_memberships m ON m.id=o.id
WHERE o.state='applied' GROUP BY o.id
HAVING m.id IS NULL OR COALESCE(confirmed,0)<>recorded;
~~~

## 集成与回滚

1. 由 Dot 核对 Hotfix-66 后的新 main，保留新资产版本，合并 app.js、index.html、会员及管理模块、三语文件和 spatial-experience.css。与 Task68、69 合并 CI 测试步骤。最后运行 node scripts/update_task27_publication.mjs 重新生成 sw.js，不覆盖热修的版本或摘要。
2. 联合迁移前备份并隔离恢复双库。先验证 DS 0093 与签名客户端，再执行 Aeris 0068_task67_membership.sql 和 0069。0068 更新目录，增加意图、退款凭据、订阅、直接支付偏好、兑换及审计关联，不回填或删除旧权益。迁移前检查未结订单和重复权益。Git Preview 不自动执行 D1 迁移。
3. 同步核对 Pages 和定时 Worker 的 Task68 SSO、共享钱包和密钥配置。TASK67_WALLET_ENABLED、DS_SHARED_WALLET_ENABLED 必须同时为 true，DS 另有收费开关。此分支未配置开关。依次验证隔离 Preview、签名、计费、核销和对账。真实开关仅由 Dot 联合验收后操作。
4. 回滚先停止新购买与续费并保留对账路径，按原号清点在途操作，完成履约或确认补偿。恢复前一个已验证 Pages 与定时 Worker 版本，保留新增表、已付款权益、审计和永久方案停售设置。不得直接回灌整库或撤销历史支付。旧版本不识别新订单和赠送规则，切换前隔离旧写入口。

## 本地复验

~~~powershell
node local-backend/test_task13_d1_js.mjs
node local-backend/test_task17_d1_js.mjs
node local-backend/test_task21_payment_js.mjs
node local-backend/test_task32_cost_and_membership_js.mjs
node qa/task67/commerce.mjs
node qa/task67/dual-d1.mjs <DS-Task68-checkout>
node qa/task67/browser.mjs
node qa/task67/admin.mjs
node qa/task45/checkout.mjs
node --test qa/task45/messages.test.mjs qa/task45/locale.test.mjs qa/task54/contracts.test.mjs qa/task68-wallet.test.mjs
npm run cf:check
npm run build
node qa/aeris-release/ci-pages-build.mjs artifacts/aeris-release/pages67.json
~~~

均为合成数据。双库用实际 DS 路由和签名，浏览器使用本地签名回执夹具，非真实支付。Hosted CI、Git Preview、实体机和生产证据须按候选 SHA 分开记录。
