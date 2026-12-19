# Task72 联调验收与交接

本候选供 Astra 统一核验。Aeris main ddb89470、DS main 0ccb1b6，Aeris 联调 ed096add、DS 联调 5b25982。两仓 codex/task72-integration 已包含 [Aeris #273](https://github.com/WYJ0904/thewyj.uk/pull/273) 和 [DS #97](https://github.com/WYJ0904/ds.thewyj.uk/pull/97)，配对 [DS #98](https://github.com/WYJ0904/ds.thewyj.uk/pull/98) 的 4da9b47。不要重复集成底层提交或重复执行迁移。未发现英文同名路线图，按 docs/ROADMAP_STATUS.md 的 SHA-256 82378ebef51f8e23671ceec96f2bb3d8676b2e8d04075ffa74ad55b991809537 核对 2026-12-15《最新新任务》Task67–72，交叉核对《最新完整》133–134 行。保留 Task26 豁免和原有暂停事项。

## 合同与启用边界

- [迁移与开关](ROLLOUT.md) 依赖 Task67 权益、Task68 签名钱包、Task69 价格和汇率、Task70 原 AI 权限及 Task71 库存。Task72 不维护余额和第二套容量。沿用前置候选的 0072 与 0095，编号由 Astra 最终确认。0072 仍是未发布候选，新增检查点与私有文件保护触发器，若已在别处执行旧候选，先比对 schema 和校验和，再由 Astra 安排增量，不能用同号覆盖。
- 账户 GET /api/transfer/capabilities 仅对启用保护的有限容量账户返回 expansion。包含 overBytes、deadline、current、currentBytes、next、nextBytes、meterEnabled、paidUntil、revision、pending、renewalFailed、offers、selections、retained 和最近 20 笔非报价 history。history 来自本人 resource.v1 的上限、实收和退款，未决与已扣分开显示。未提交财务文本或资金凭证。DS 通过注册签名通道读取 storage.v1 的 protectionDeadline 和 metered，使用原站点 /transfer 管理。原鉴权、角色、单文件及下载限制不变。
- POST /api/transfer/expansion 的 quote 接受 code、revision、locale，confirm 只收原 id，schedule 用 code 或 null 和 revision。固定容量报价和预约必须另传 fixedGB，表示扩容总量，取正整数且为 10 的倍数。按量不接受此字段。报价返回服务端 multiplierTenths、amountMicros 与增量 bytes。retain 使用私有快传 id 和 revision。下单前确认金额和自动续费。续费失败不会重扣同周期第二笔报价，须主动重新购买。未知交易只能按原操作号恢复。保留权不延长公开链接，不覆盖一次性销毁。
- Task22 原 Worker 的 TASK72_MAINTENANCE 和 TASK72_PERIOD_SYNC 默认关闭。受信任 Worker 配置 TASK72_CF_ACCOUNT、TASK72_R2_SUBSCRIPTION、TASK72_R2_RATE_PLAN，专用 Billing Read 密钥仅进 TASK72_SUBSCRIPTION_READ_TOKEN Secret。必须核实该账户、订阅及价格计划确实对应当前 R2 服务。固定官方地址、拒绝重定向，核验状态、开始与结束时间，将原响应 SHA-256 与周期绑定。存在重叠、边界改变、缺失或过期须停新交易并人工核查。上游暂不可用时继续扫描保护，延后定时续费。未给定任何生产价目档位或周期。通过插件只读查询订阅时缺少权限，真实周期仍待核验。
- 订单引用真实周期，容量和时间以十进制字节与毫秒计。固定与周期包一律 ×2，快传单次沿用原 ×2。按量普通用户 ×2，付费会员 ×1.6，服务端在每次预占时取 Task67 快照。开通按量无需选择上限。仅预占已有授权不能覆盖的新增需求，按核实的实际字节时间结算。保护期超额费用由平台承担，不产生欠款，恢复容量不追收。缺少独立区间证据则保持未决，禁止开启生产按量。已付私有快传的到期保护缓冲不额外发放容量。
- 保护始于首次权威观察，未扫描到的时间不倒推。仅允许在独占冻结下核实连续超限、无上传、无购买、无在途权限变更、完整库存和活动对象版本后调用 cleanupPage。每件按大小、可信创建时间和稳定键排序，撤销业务引用后核验物理对象、向量、缩略图、缓存和分享回执。无法证明跨站冻结、计量连续性或业务清单完整时暂停删除。不存在公开删除端点。未接生产冻结、跨站清理传输和 CDN 失效回执。

## 可复验结果

运行方式见 [ROLLOUT](ROLLOUT.md)。本地临时 Miniflare D1、R2 和合成账户覆盖下列路径。

| 路径 | 核验内容 |
| --- | --- |
| task72-demand | 120 GB 自选、按量零预占开通、会员和普通用户费率、钱包不足、消费上限、并发增长、预占分段不重叠、保护与未观测超额免计费、关闭续费后继续使用 |
| task72-period | 只读订阅响应夹具、闰年二月至三月、时区、最后 1 ms、微元一次上取整、错订阅与周期冲突 |
| task72-renewals | 拒绝未核验周期、并发升级、钱包丢回执、同周期失败续费、限额、互斥、按量证据、私有保留、临界时间、总量相同但缺大文件、恢复时撤销旧任务 |
| task72-objects | 两处注入 D1 失败，分别中断公开下载授权撤销和后续文件移除。验证事务回滚、原件未删、重试撤权和同分享其他文件保留。另覆盖媒体、房间、知识库、向量失败、同键版本切换与缓存回执恢复 |
| Task69 和 Task71 | 已有会员、签名 DS 钱包、预占、外键、跨产品提交与存量对账。未使用真实资金 |
| DS 联调 | 最大 DS 文件与 125 条较小快传元数据，回执丢失、重放与恢复至 1 GB。自动清理全部仅限合成文件 |
| Web | 本地真实登录和三语超额提示，隔离模拟下单、价格错误、焦点、消费明细和关闭自动续费。390 与 1366 宽度。未做真机验收 |

[超额手机界面](zh-CN-390.png)、[日文消费明细](history-390.png)、[英文桌面界面](en-1366.png)均使用隔离账户。Aeris 专项包含 6 项，依赖回归包含 24 项。DS 双库联调和 18 项迁移检查通过。

本地通过 allowlist Pages 暂存、Functions 编译、维护 Worker dry run、模块图与存储合同检查。Git Preview、原生 CI 和联合验收以对应提交的独立回执为准。

## 参考与回退

[Cloudflare 账单](https://developers.cloudflare.com/billing/understand/how-billing-works/) 和 [订阅查询](https://developers.cloudflare.com/api/resources/accounts/subresources/subscriptions/methods/get/) 用于区分服务起止与发票日期。[R2 定价](https://developers.cloudflare.com/r2/pricing/) 提供 GB-month 单位和供应商对账依据。客户字节时间计量单独留证。[R2 一致性](https://developers.cloudflare.com/r2/reference/consistency/) 支持删除后查询原桶，缓存另行核销。[生命周期规则](https://developers.cloudflare.com/r2/buckets/object-lifecycles/) 无法按账户跨桶排序，因此未添加桶删除策略。[Kill Bill](https://docs.killbill.io/latest/userguide_subscription) 的即时和期末变更策略用于拆分升级与降级。[Nextcloud 配额](https://docs.nextcloud.com/server/latest/user_manual/en/files/quota.html) 用于区分文件所有者与分享使用者。未引入其代码或新服务。

回退先关闭新报价、维护派发及自动删除，保留下载导出和所有收据。按原号恢复未决账本，核对实付与赠额、权益、两站逐件库存和对象版本。只回退到能读取新增表并保留保护的版本，不启动旧容量淘汰。删除不可由回退代码逆转。恢复前核验加密备份、撤销与删除清单，在隔离副本演练，禁止复活已注销主体或已撤销分享。生产迁移、资金、自动删除和发布只由 Astra 联合验收后执行。
