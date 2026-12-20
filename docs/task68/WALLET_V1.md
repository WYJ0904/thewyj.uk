# Task68 · wallet.v1

Aeris functions/_lib/task68-wallet.mjs 导出 async walletV1(env, input)，仅受信服务端。input={subject:task12_users.id,action:'balance'|'reserve'|'dispatch'|'settle'|'release'|'refund'|'status'|'membership',operationId,orderId,business:'membership'|'resource'|'expansion'|'model',amountMicros,quoteId,modelId?,thinking?,expiresAt?,credits?}。金额 JS 安全整数 CNY 微元，时间 epoch ms，ID /^[A-Za-z0-9._:/-]{1,128}$/。balance 仅 subject+action；status/dispatch/release/refund 另带原 operationId；settle 另带原 operationId+amountMicros（≤预占，余量释放）；refund 全额原池补偿。reserve 需 orderId,business,amountMicros,quoteId,expiresAt(未来≤24h)，model 需 modelId,thinking 字符串；发起供应商前 dispatch，未知结果保留；membership 直接实付扣款，传 orderId,business:'membership',amountMicros(完整价),quoteId，升级可带 credits:[{sourceId,amountMicros}] 各原专项唯一已付凭据原子退实付再扣款。返回 {ok:true,operationId,state:'reserved'|'dispatched'|'settled'|'released'|'refunded'|'expired',amountMicros,paidMicros,giftMicros,orderId,business,quoteId} 或余额 {ok:true,paidMicros,giftMicros,reservedMicros,availableMicros,paidAvailableMicros,giftAvailableMicros} 或 {ok:false,error:'INSUFFICIENT_FUNDS'|'CONFLICT'|'NOT_FOUND'|'INVALID'|'UNAVAILABLE'|'FORBIDDEN',retryable:boolean}。超时按原 operationId 查状态，同键同参重试。请持久化本地意图，勿把跨D1当原子事务。DS 既有扣款继续原渠道。

- Aeris 只允许后端从当前认证主体或已授权续费意图派生 subject。DS 根据已登记 issuer、subject → aeris_identities → ds_wallet_owners 定位有效 owner。无关联时先完成既有 SSO，禁止通过邮箱猜测、合并或自动开通。未授权、注销、冻结及测试充值账户拒绝。
- POST /api/internal/aeris-wallet/v1，复用 SSO 注册的 audience，独立 DS_SHARED_WALLET_SECRET（32 随机字节 base64url，隔离环境），两端 DS_SHARED_WALLET_ENABLED=true 方可开通。请求只由适配器签名。新扣款受 DS_WALLET_CHARGING_ENABLED 约束。生产保持关闭。
- 操作号全局唯一，同键必须保持初始合同，orderId 防止换键重复扣款。quoteId 指向调用方冻结证据。普通资源、扩容可用赠额，模型只开放 deepseek-flash/off。会员只用实付。升级 credits 仅允许从服务端已付凭据按比例计算，sourceId 用 direct:订单号 或 wallet:原操作号。直接支付已核销的升级可传 0 加非空 credits。creditMicros 单列，金额字段为毛额。
- 预占先到期先用，dispatch 成功才可产生外部成本，未发出到期自动失效。已发出超时保留，确认无成本才 release，部分 settle 自动解冻差额。退款 refund 为整笔补偿，保留原赠额效期。升级补偿同时冲回已退金额。退款仅钱包入账。
- 调用前持久化意图及唯一键，8 秒超时、非预期响应、5xx 均为未知，按原键 status，NOT_FOUND 时只重发原请求，退避 1/2/4 秒后转对账。未确认前不发权益、不二次履约、不换键、不可凭超时放款。settled 后本地事务确认权益/成本/通知，失败可重放本地事务，确定不能履约再补偿。终态冲突或不足以冲回转人工。跨库无共同事务。
- 充值沿用 DS /api/account/recharge 和 /api/admin/recharge，DS 会话与原 CSRF、财务授权及最近验证。1/6/30/68/128/328/648/888 元，最高档新单赠 112 元。按 operationKey 创建与重放，orderId 查询和核销，必须匹配实际收款方、渠道、金额、时间及交易流水。订单和渠道流水唯一，截图不能单独入账。历史 122 元订单保留。
- DS 原生消费继续使用 ds_wallet_holds、供应商证明及原限制。Aeris 不授权调用方直接写账本，也不暴露客户端资金变更路由。Dot 排序 DS 0093，Aeris 本任务无迁移。

### Task68/70/72/74 Worker 请求回归

旧候选在 Node 可用的 redirect error 会被本地 Workerd 在发出请求前拒绝。先用无网络的 Request 构造探测支持，Workerd 使用 manual，所有入口只解析未重定向的成功响应。禁止跟随位置、转发签名、重发扣款或把失败当作结算。未知结果仍需按原操作 ID 对账。

node --test qa/task68-wallet.test.mjs 运行原签名测试及 qa/task68-workerd.test.mjs。按仓库 Pages 兼容日期运行真实 Workerd，出站仅连接本地模拟服务。对钱包、AI 签名、运营、订阅和供应商请求分别验证 307 与 200；每次只到达预期地址一次，307 不写入存储账期。测试不含生产凭据、真实扣款或付费调用。
