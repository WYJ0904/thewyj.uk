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
