# Task44 管理员自动化、限制与私人申诉

开工时 Hotfix #224 已发布。main 8e5bbe64bcda45d3798d0413b3f90fabf419e252，Web 2026.12.12.10，D1 0059，Stable 1.3.47 / 60。新迁移仅 0060_task44_moderation.sql。候选 Web 2026.12.13.1。不改 Android、DS 或财务计算。依据原始 V6.3 路线图 563–572 行。独立 PR 和部署回执记录最终验收。

## 权限与执行

- 用 Task12 会话解析、Task18 的 super_admin / admin 和 Task27 的安全版本、会话版本、MFA、单次授权、批量原子守卫。现有权限中没有单独审核员角色。管理员可核实、复核、处理申诉、配置规则和手动限制。站点所有者独占总开关与 Telegram 绑定。写入时检查当前角色和会话，二次验证的 scope 含整个操作参数的 SHA-256，约五分钟内单次使用。操作、规则版本、对象或参数更改会令原授权失效。后台操作同时记入 Task18 和独立时间线。
- 唯一自动源为管理员核实过的 Task41 对战事件。必须在 24 小时内核对对战、双方身份和独立证据，管理员写入核实依据。服务器由对战双方计算被举报一方。普通举报、登录失败、IP 和监控告警均不能直接触发。核实本身依赖管理员判断，不做自动作弊鉴定。每个对战和对象仅核实一次。规则按邀请滥用、异常答题、其他违规分类，24 小时 2–10 个不同已核实事件，限普通账户，每次 1–1440 分钟。每类同时最多一条启用规则。草稿试运行只显示近 24 小时命中和预期动作，不回放产生限制。启用规则和全局开关缺一不可。只在核实新事件时执行。单次审批模式先进入待复核。站点所有者及管理员不自动限制，转安全复核。永久封禁沿用现有人工确认与 Task27 验证，Task44 拒绝永久和批量动作。
- 每个限制独立记录，数据库触发器原子维护仍生效的最晚到期时间。会话检查直接比较实际时钟，未到期的其他限制和永久封禁保持生效。限制不删除申诉所需的登录会话。登录状态、健康检查、政策确认、账户安全概要、申诉、消息与退出保留受限入口。常规业务 API 被拒，原有公开访客权限不变。既有 Task42 后台授权执行和写入前均复查限制，普通工作流没有管理节点。Task30 维护 Worker 每 15 分钟收敛过期、通知和留存，不扫描所有账户。
- 账户概览可私密提交一次申诉，处理状态按待复核和已回复展示。沿用 Task43 的私有回复语义、Task18 审计与 Task34 系统通知。内容与公开建议、路线图、管理备注分离，数据库不把申诉正文复制到通知和 Telegram。Task34 按回执序号去重，短时失败可重试。软删和硬删清理限制与绑定。已结束案件一般保留 90 天，未答复最多 180 天，核实证据与本功能日志 90 天，投递记录 30 天，Update 去重 2 天。过期原始对战事件不能重新核实。原有审计例外保持。
- 每页最多 100 条限制与操作历史、40 条待核实举报、40 条规则、50 条近期核实依据，账户展示最近 30 条。管理端按需加载。后台以明确的提交中提示和服务端回执为准。

## Telegram · PARTIAL，默认禁用

核对 Pages Preview、Production 环境变量名称及两个 Task30 Worker 的 Secret 名称，未见对应配置。未注册真实 Webhook、未向 Telegram 发送真实告警。信任边界与轮换见[运行说明](RUNBOOK.md)。

选型参考 [Telegram Bot API](https://core.telegram.org/bots/api)、[命令和私聊](https://core.telegram.org/bots/features) 与 [grammY Webhook 实现](https://github.com/grammyjs/grammY/blob/main/src/convenience/webhook.ts)。Webhook Secret Token 为配置的共享秘密，Telegram 没有据此给每条消息做数字签名。HTTPS、POST、8 KiB 有界 JSON、允许的 Update 类型和时间窗、数字用户与私聊 ID、一次性配对、实时管理权限和 Update 去重分别校验。拒绝群聊、转发、自然语言、未登记命令和所有 Callback Query。无内联状态修改，无旧确认复用。只提供 /help、/status、/health、/alerts、/reviews、/rules、/operations 的限量摘要。所有账户、规则、告警处置返回 Aeris 后台确认。

Task31 提供服务状态及告警。只映射允许的类别、严重度、发生时间、时长及状态。不转发原始事件、账本、消息或附件。按事件 ID、状态和操作员绑定去重，恢复独立通知，审核和管理异常使用回执号。每分钟每个已授权身份 12 次，最多 10 个操作员，投递租约、超时、429 退避、最多四次尝试，维护任务每轮最多处理十个待送项目。服务端接收成功而回包丢失时，外部消息存在重复送达可能。监控只覆盖 Task31 实际产生的事件及本模块的管理信号，不虚构独立 Worker 心跳。

采用 [Cloudflare Fetch](https://developers.cloudflare.com/workers/runtime-apis/handlers/fetch/)、[Secrets](https://developers.cloudflare.com/workers/configuration/secrets/)、[Cron](https://developers.cloudflare.com/workers/configuration/cron-triggers/)、[D1 batch](https://developers.cloudflare.com/d1/worker-api/d1-database/)、[限流](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) 和[日志](https://developers.cloudflare.com/workers/observability/logs/workers-logs/)的资料。复用项目既有 D1 限流，无第三方 Bot 运行时。

## 工程与体验验收

参考 [GitHub 审计](https://docs.github.com/en/organizations/keeping-your-organization-secure/managing-security-settings-for-your-organization/reviewing-the-audit-log-for-your-organization)、[Cloudflare Security Events](https://developers.cloudflare.com/waf/analytics/security-events/)、[Discord 限时处理](https://support.discord.com/hc/en-us/articles/4413305239191-Time-Out-FAQ) 和 [Linear 处理历史](https://linear.app/docs/assigning-issues)。管理动作显示操作者、来源、对象、结果与时间。

1. 业务正确性。qa/task44/contracts.mjs 用隔离 D1、真实登录和 Step-up 验证越权、篡改、重复授权、保护管理员、规则核实、暂停、拒绝批量和永久操作、重放、独立限制、失效、人工审批、恢复、私人申诉与通知。Telegram 使用真实请求处理器和模拟出站传输，验证认证、畸形和超长请求、回调拒绝、过期配对、私聊白名单、撤权、命令、重复更新、限流、去重、恢复和网络失败。首次限流测试跨分钟，复测固定同一个限流窗口并等待投递完成。
2. 布局与触控。qa/task44/browser.mjs 使用 Chrome 1440×920、390×844 和 740×360。[规则（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)、[手机账户申诉（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)、[回复（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)、[短屏（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)。检查根节点与文档横向溢出、按钮和折叠入口触控高度。首次受限启动被 /api/health 拦截，修复后验证真实会话恢复。
3. 视觉。复用 A+ 明暗主题、分隔线、原有后台标签和账户容器。[复核（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)、[Telegram 配置（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)、[手机配置（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)、[历史（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)。首次手机检查命令被拆行，已改为整条换行和两列窄屏导航。未声称本人视觉验收。
4. 动效和性能。[管理员录屏（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)、[账户录屏（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)、[本地实测](metrics.json)。切换分类用下一次 rAF 观测，提交时间包括密码验证、D1、刷新和自动化等待，两种计时不可互换。减少动效模式不启用等待透明度过渡。最终四次分类切换的下一帧回调为 8.9–23.9ms，七次二次验证至完整回读为 3.90–4.75 秒。窄屏检查先发现悬停抬升影响坐标，指针移出后复测两个按钮一排，顶部坐标为 209.78、209.78、259.78、259.78px，未放宽相等断言。

回归通过 Task18 D1 八组、Task30 D1 十组、Task42 自动化授权与撤销、Task44 留存及软删、构建白名单 28 项、模块图及存储合同。实际接入仍以独立发布回执为准。

## 复验记录

首版 683bb8b6 在隔离 Preview 完成限制、账号页申诉、回复与提前解除。第一次合成管理员直接使用旧格式密码样本，二次验证返回 503。改为先从正常登录接口完成密码格式升级，确认现行 310000 次派生凭据后，三次实际 Step-up 和操作均返回 200。没有调整验证算法。引用 Task18 审计的 Preview 测试管理员按 Task30 注销，保留不可登录的审计主体。初始 Core CI 发现额外模块改变了离线安装清单。将私人申诉放到已有安全中心模块后，原 104 项资源和 95 份摘要断言全部保留，24 项安装测试和浏览器申诉流程重测通过。管理员控制台只在有权限者进入管理区时在线加载，管理数据与身份验证不支持离线缓存或排队重放。

> 历史录屏及图片已移入[私有归档索引](../audit/task51/phase2/ARCHIVE_INDEX.md)，原始路径和哈希可用于恢复。
