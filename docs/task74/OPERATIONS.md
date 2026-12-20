# Task74 · 双站运营总览

本地候选基于 Aeris ae7c2183、DS 3783c7b9，按 2026-12-15 开发书第 74 项实现。无新增迁移，无生产操作。保留 Task26 CLOSED_WITH_OWNER_WAIVER、Task50 真机及 WebView 等验收限制、Task51 和历史 DS 路由例外及 Task52–66 原回执边界。Android、真实资金和正式发布另行验收。

## 入口与权限

管理员登录后进入「管理后台 → 双站运营总览」，选择双站、Aeris 或 DS，选择 7、30、90 个完整自然日。趋势图支持点选及键盘滑杆。下钻复用用户会员、充值申请、Task32 成本、公开治理、Task31 可观测、功能开关和审计视图。配置修改、角色、财务和逐用户高风险操作继续走原有校验及强化认证。总览不授予角色，不提供写余额、改权或清理接口。根所有者降权、删除保护不变。管理员资源豁免沿用 Task70/71，豁免调用与实际成本分别展示。

GET /api/admin/operations?days=30 复用 Task12 会话、Task32 管理员鉴权与 12 次/分钟限制。普通管理员和所有者同一汇总口径。窗口以外参数、重复参数拒绝。每次读取在返回前复查当前用户角色，并写 Task18 operations.read，包含窗口、结束时刻、DS 可用性和请求号。复核失败不返回汇总，写审计失败也不放行。响应 private, no-store。接口不接受用户、分群或自由查询条件，组织内不汇出身份或原始事件。退出、切换账号和离开面板清空数据。单个站点管理员应避免把小样本汇总导出用于辨识个人。

## 指标定义

- 东八区当天零时为不含端点。区间包含起点，不含终点。环比采用前一等长窗口，同比向前移动 365 天。跨闰年不承诺月日一致。各产品独立去重，不相加为全站人数。
- Aeris 活跃按 Task26 已提交答题和 Task70 已完成调用的用户并集，DS 按生成请求的用户。仅计数据库内保留记录。重复事件在账户/日及账户/窗口内去重，DS 生成请求数按独立事件 ID。留存率为前一等长窗口的活跃用户中，本窗口仍活跃的比例。
- 注册按当前保留账户的注册时间统计，不构成会员漏斗的分母。会员漏斗以窗口内直接支付申请和 Task67 钱包主动购买的去重账户为分母，至少一次成功为分子。依当前审批结果，历史值可能变化。排除续费、赠送和重复直接支付记录。分母 1–9 户隐藏比例，零分母和缺失数据用横线，人数任一侧小于 10 不报增幅。
- 费用按 Task69 Aeris 终态记录最近更新日，按操作 ID 关联真实对账凭据，已对账凭据覆盖同操作早期估算，未补证估算单列。它们不代表所有供应商发票总额。DS 未定价按供应商调用成本缺失计数。实付与赠额、预占、未决及余额异常取 DS 同一读批次，参照 Task68 reconcile.sql 首项检查。充值现金流仅取 funding；按产品扣款仅取 usage，未扣除退款及冲正，均不可直接作净收入。货币存储为整数微元。共享存储按 Task71 逻辑原件字节，十进制 GB，未启用不显示为零。
- 读取时刻是汇总生成时间，最新活动是来源表最后记录时间。告警、举报、待核销、余额、开关和存储均为当前快照，不随选择窗口改变。无有效活动事件计 0，缺少历史保留证据时不能据此推断当时无人使用。总览只对现有表做聚合，生产大规模扫描性能未验，放量前核对查表成本和历史覆盖。

## 联调与回退

两端需有相应的 Task67–72 兼容表和签名接收器。沿用 SSO 环境、来源、目标和客户标识校验，两端分别配置同一环境专用 DS_OPERATIONS_SECRET（随机 32 字节，base64url 无填充，勿复用钱包、SSO、存储或擦除密钥）和 DS_OPERATIONS_ENABLED=true。钱包开关无需开启。DS 端点 POST /api/internal/aeris-operations/v1 只返回数字白名单聚合，签名有效期五分钟，固定服务主体 operations。请求仅可读，不承担扣款或其他状态变更；签名窗口内同请求可重读。DS 错误、时钟错位、响应过期或未配置时明确降级，仍可看 Aeris。回退先关闭两端 DS_OPERATIONS_ENABLED，必要时成对退回代码，保留现有账本和审计。

## 隔离复验

1. 在各仓 npm ci，使用本地 Miniflare 与合成账户，不导出线上数据。Aeris 执行 npm run build、npm run cf:check、node --test qa/task68-wallet.test.mjs qa/task45/locale.test.mjs local-backend/test_task18_d1_js.mjs local-backend/test_task32_cost_and_membership_js.mjs。
2. DS 设置 TASK74_AERIS 与 AERIS_WALLET_SOURCE 为本 Aeris 绝对路径。执行 npm run typecheck、npm run lint、npm run build、node --test scripts/db/task74-joint.mjs scripts/db/task68-wallet.test.mjs scripts/db/task11-openai-budget.test.mjs。
3. Aeris 执行 node qa/task74-browser.mjs 测单站降级，再设置 TASK74_DS 为本 DS 根目录重跑，使用实际签名和隔离的 DS 数据库。Edge 在 1366 和 390 宽度验证普通管理员从账户菜单、所有者从 /admin 进入；检查语言切换、趋势键盘和点击、筛选、权限撤销和成本跳转。截图位于 .wrangler/task74。此处不代表 Hosted CI、Preview、实体设备、真实账单或真实资金验收。

## Aeris 注册日留存

D7 与 D30 分别统计注册后第 7 或第 30 个 UTC+8 自然日落在所选完整期间的账户，当日答题或完成 AI 调用的去重账户为分子。注册日是第 0 天。一次答题和多次调用不重复计人。统计仅覆盖仍有可用历史记录的账户，数据删除可能影响历史比较。沿用少于 10 人不显示比率、分母为零显示缺失的规则，不外推为 DS 或跨站留存。未采集私人内容。

边界测试为 node --test qa/task74-retention.test.mjs，联合浏览器使用 TASK74_DS 对接隔离签名夹具。30 天范围内较早注册者也达到过第 7 天，故同一测试的 D7 分母在 30 天窗口为 2，在 7 天窗口为 1。

## 74-B1、B4、B5 续费与成本分项（Aeris 汇总增量）

只扩展受审计的 aeris.periods 三个窗口。DS 签名合同不变。沿用东八区完整日，计数按操作，金额按人民币微元。指标定义版本 2026-12-20。

- renewalOrders 按 Task67 创建时间归集自动续费订单。renewalApplied、renewalPending、renewalDeclined 按当前履约状态拆分，同一操作重试只计一笔。待处理不能视为成功或失败。历史结果会随履约恢复变化。零笔表示窗口内没有留存的续费操作，无法推断应续费人数或续费率。主动购买漏斗口径不变。
- aiActual、aiEstimated 按 Task69 锁价的 ai 类型统计。waivedActual、waivedEstimated 只包含操作号和主体均匹配、已完成且豁免的 Task70 子集，禁止再次加总。waived 调用次数仍按创建日归集，和成本的终态更新日可能不同。
- storageActual、storageEstimated 汇总 storage、capacity、expansion。未归类资源只入总额。已核销凭据优先于估算，缺少成本金额或类别计入 missing。各项金额没有对应证据时返回 null，明确为零时返回 0。部分凭据的合计不能当作完整供应商发票、保护期成本、平台收入或利润。
- 不读取业务正文。仅返回汇总，无账户、订单或供应商凭证明细。参考 [SQLite 聚合函数](https://www.sqlite.org/lang_aggfunc.html) 和 [Metabase](https://github.com/metabase/metabase)，未引入依赖。

隔离验证通过。Aeris 的 node --test qa/task74-retention.test.mjs 3 项覆盖留存、续费、时区边界、对账去重、跨主体错配、零值与缺失。DS d48a200b 设置 TASK74_AERIS 后运行 node --test scripts/db/task74-joint.mjs 1 项通过，含签名、角色撤销、审计。Node 模块类型警告保留。页面接入、真实成本凭据、真实续费、生产性能、Hosted CI 和部署均未在本增量验收。

### 页面联调增量

管理后台「注册与会员转化」显示自动续费订单及三项处理结果，「AI 与资源成本」按凭据和估算拆分 AI、其中管理员豁免、存储。说明区给出归类及包含关系。三语复验覆盖已有 7/30 日流程，7 日窗口单独断言待处理 1、无续费记录 0、明确豁免成本 0 元、存储无估算显示破折号，无可比基数不计算增幅。

npm run cf:check 和 npm run build 通过，node --test qa/task45/locale.test.mjs 28/28。node qa/task74-browser.mjs 在 Edge 1366 和 390 视口用隔离 D1 合成数据通过中英日三语、普通管理员与所有者、撤权 403、切换筛选和离开面板清空。本次浏览器验证使用 DS 不可用路径，签名双站接口验证单独记录。保留 Node 模块类型和 npm 安装脚本策略警告。未变更 SW，联合发布时仍需刷新摘要并验证，未执行真机或生产操作。
