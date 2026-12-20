# Task69 资源计费合同 resource.v1

交付给 Dot、Task70、71、72。仅服务端模块、增量迁移和隔离测试。未接通生产调用点、收费开关、公开 HTTP、UI、Cron 或真实账本。基线 fe5afc31f1bff243e76d1c07193057c28c4b1613，配套 [DS #91](https://github.com/WYJ0904/ds.thewyj.uk/pull/91) 5c242df50b9ed850437bda229fc3d1ecf6510fc5。

2026-12-15 原清单《最新新任务》SHA-256 为 82378ebef51f8e23671ceec96f2bb3d8676b2e8d04075ffa74ad55b991809537，与 docs/ROADMAP_STATUS.md 和《最新完整》核对。第 184 行明确产品上限独立。余额由 Task68 管理。Task32 继续记录平台运营用量、预算和免费池，Task69 不改写这些统计。DS 现有供应商账单服务仍负责周期对账，供应商余额变化不能证明单次成本。

## 受信任的调用链

在集成分支导入 functions/_lib 下 task69-billing.mjs 的 resourceBilling，task67-entitlements.mjs 的 membershipForBilling 和 task68-wallet.mjs 的 walletV1。后两项由对应 PR 提供。只在服务端构造 ports、task12_users.id、业务订单、模型权限、免费配额、用量证据、报价和结果。用户可选择策略与语言。客户端不得提交计价对象、会员标记、免费量、订单主体、退款授权或账单。

~~~js
const api = resourceBilling({ db, env, membershipForBilling, walletV1 }, subject, 'aeris');
const row = await api.quote({
  operationId, orderId, locale: 'zh', resource: 'ai', thinking: 'off',
  lines: [{ provider: 'cloudflare', service: 'workers_ai', model: '@cf/baai/bge-m3',
    meter: 'uncached_input', unit: 'token', maxUnits, freeUnits }]
});
const held = await api.reserve(row.operation_id);
if (held.state === 'reserved') {
  const permission = await api.dispatch(row.operation_id);
  if (permission.canSend) {
    // 供应商请求也须按 operationId 去重。独立持久化调用及回执。
    const evidence = await runMeteredOperation(operationId);
    await api.settle(operationId, evidence);
  }
}
~~~

- quote 返回持久化记录，quote.id、version、at、expiresAt、rates、estimate、membershipAt、multiplierTenths 冻结。时间为 epoch ms，会员时间为 ISO。报价最多 15 分钟，取目录及 FX 更早的截止时间。已锁定交易结算重放原价。operationId 全局唯一，orderId 在主体和产品内唯一，字符集及 128 长度沿用 wallet.v1。换键复扣拒绝。同键返回当前状态。不要将内部行或供应商凭证返回浏览器。
- 一个操作含 1–32 个不重叠的计量项，按顺序提供 usage。Task70 在服务端先预占免费权益及供应商预算，输入、缓存、输出分别计量，缓存不得重复计入输入。模型使用受信目录 ID，Cloudflare 的 @cf/ 前缀映射到钱包 cf/。Task71 负责容量、共享配额和实际计量。Task72 根据固定或周期购买分别用 capacity 或 expansion，使用独立 orderId。两者 model 均为 null，单位 GB-month 的计量和计费周期由资源模块确定。此处不分配权益、不执行续费。
- policy()、setPolicy({automatic,limitMicros,revision}) 采用版本检查。初始自动开启，null 表示不限，0 禁止新付费预占，关闭自动扣费也拒绝新付费预占。免费操作无需钱包。上限为产品内累计净收加未决预占，不自动重置，退款归还额度。调整只影响新预占。降低上限不会抹除原有承诺。旧 DS 接口以 0 表示不限额，迁移时显式读取 unlimited_budget 标记并映射到 null，不能复制展示值。
- read(id) 返回内部状态。history(locale,limit) 提供最近 1–100 条用户记录，含价格版本、用量、成本、折扣和实收。task69-messages.mjs 导出 billingHelp、billingError 和 describeCharge，支持 zh/en/ja。收费确认与 Task27/34 普通站内消息同库批处理，同一 event_key 只写一次，不发弹窗。退款为原池全退，原扣费记录保留，净额为 collected 减 refunded。
- DS 仅在联合接入时传入 product='ds'、受信 catalog 回调和 DS 原生钱包适配器 dsWallet。后者与 walletV1 使用相同动作及回执结构，禁止回退到 Aeris 通道。DS #91 的 dsResourceCatalog(db, scopes, at) 返回已核验最高档加价前费率，沿用 DS 现有 FX 和价格日检。原 DS 消费链路保持不变，未接双扣，也未改变赠额限制、同意或用户权限。

## 金额和异常处理

金额为非负安全整数，1 CNY = 1,000,000 微元，钱包单笔上限 10^15。每项费率是源币微单位/单位的正有理数。BigInt 先精确乘用量、汇率、付费比例和 20/10 或 16/10，跨行求和后分别对总成本、总应收向上取整一次，折扣取两个应收之差。应收以锁价为上限，超额拒绝自动结算并保留预占转核对。DS 与缓存使用标准等效用量。其余 Aeris 项有实据时按实际供应商成本、无实据成功时按估算成本。部分免费按用量比例扣除。固定容量、周期包及 DS 一律两倍。Task72 的按量存储仍通过 expansion 走原钱包。仅受信目录标记的 Cloudflare R2 standard_storage 按量单使用 membership.v1 付费身份选择 16/10 或 20/10。保护期间的字节时间不进入应收，历史报价不重算。

settle 的输入为 {outcome, usage}，outcome 取 success、failed、cancelled。usage 每项含 units，可附冻结源币的 actualMicros 和 receiptId，二者必须同时提供。失败或取消每一行都需要成本凭证，确认零成本走 release。成功的缓存按标准用量，明确凭证为零时不扣。无证据的失败维持 dispatched。reconcile(id, evidence) 独立保存事后实际账单，比较同量成本、应收差异及权威钱包实付/赠额回执，不自动追扣或退款。供应商实际账单与估算记录均保留。

预占前 D1 条件更新串行检查总上限，余额检查交给 Task68。只有 dispatch 返回 canSend=true 一次时可发起成本。release 只接受未发出的预占。expire(id) 处理到期报价和未发出预占，已发出不自行释放。refund(id) 仅在确认实收后使用。发生进程退出或丢回执，按原主体与 ID 扫描 task69_usage 的 reserving、dispatching、settling、releasing、refunding，用 recover(id) 先查询 status，仅原操作重试。dispatching 由调用方重入 dispatch。已发出未取回结果先从供应商查证。调度方按钱包合同退避 1/2/4 秒后转人工，禁止超时换单。保持本地意图和通知可恢复。跨 D1 无共同事务。

## 核价与参考

- 2026-12-19 核查 [Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/index.md)、[R2](https://developers.cloudflare.com/r2/pricing/index.md)、[D1](https://developers.cloudflare.com/d1/platform/pricing/index.md) 原文。task69-catalog.mjs 保存各自抓取时间、文档摘要、单位、美元小数、复核期及 Task32 字段。老目录变化、没有复核的型号、Azure、未知邮件价均拒绝。R2 Standard 过渡期按当前档，保守设置所有 Cloudflare 快照于 2027-01-01 00:00 UTC 失效，重新核价并核对订阅适用日期后再续期。此为本地复核期限。
- [OpenAI](https://developers.openai.com/api/docs/pricing.md)、[Gemini](https://aistudio.google.com/docs/pricing.md)、[DeepSeek](https://api-docs.deepseek.com/zh-cn/quick_start/pricing.md) 区分档位、缓存与计量单位，沿用 DS 已审核版本，禁止把优惠价或充值变化当峰值。未初始化其他 Aeris 供应商价。Aeris USD 复用 finance-fx.mjs 的 Frankfurter 每日参考汇率、六小时缓存和完整性检查，冻结十进制原值。CNY 同币 1:1 无外汇。DS 复用 Bank of Canada 同日交叉汇率。两者均非逐笔银行成交价。
- 参考 [TigerBeetle 两阶段转账](https://docs.tigerbeetle.com/coding/two-phase-transfers/) 和 [状态机](https://github.com/tigerbeetle/tigerbeetle/blob/main/src/state_machine.zig)（查阅发布页 0.18.1，Apache-2.0）。采用预占、部分确认、撤销和到期互斥原则。已发出但成本不明的调用保留待查。使用现有 D1 和 Task68，未引入其他账本、服务、许可证代码或依赖。

## Dot 集成与回退

1. 先备份与隔离恢复，对账 Task68 资金，确认双方身份和收费开关关闭。协调 DS 0093 和 Aeris 0068 后执行 Aeris 0069_task69_resource_billing.sql，仅新增策略、消费与供应商证据表及索引，无余额复制。Task69 不执行远程迁移。
2. 分别跑 node --test local-backend/test_task69_billing.mjs、node local-backend/test_task32_cost_and_membership_js.mjs、npm run build、npm run cf:check。已安装锁定依赖的工作树根目录通过 TASK67_AERIS、TASK68_AERIS、TASK68_DS、TASK69_DS 指定后执行 node --test local-backend/test_task69_joint.mjs。两项联调分别覆盖真实签名链路及 DS 峰值价格互操作，只用内存 D1、随机密钥、合成余额及本地签名请求。未提供目录时跳过，基础 CI 不代表跨仓验收。
3. 校验实付、赠额、预占、通知及失败恢复。与 Task70 及后续资源接入点按计划联合切换，保持单一资金路径。Git Preview 仅验证构建与部署。真实供应商、真实扣费和生产发布由 Dot 统一验收。
4. 回退先禁止新预占，保留 status、结算、释放、退款、通知恢复及对账能力，处理所有在途记录后回退调用方。保留新增表及财务证据，不删账、不恢复旧余额覆盖新账。

- 2026-12-20 19:47 UTC 重新取回并核对上述三份官方价目，SHA-256 均与上一版一致。当前绑定 R2 Paid 的实读周期从 2026-12-05 起，现有订阅的 Standard 存储单价在 2027-03-15 之前仍为每 GB 月 0.015 美元。若重订或更换订阅必须重新核价。新快照复核截至 2027-02-01 00:00 UTC，之前的报价按原版本保留，未核价范围保持关闭。
