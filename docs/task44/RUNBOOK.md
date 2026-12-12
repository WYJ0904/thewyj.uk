# Task44 运维与回滚

## 独立开关

站点所有者在「管理后台 → 限制与复核」分别控制自动限制、Webhook、私聊命令和告警。新库全部关闭。管理员可暂停单条规则。只有全局开启且规则启用，核实新事件时才会匹配。关闭后保留已有临时限制、复核、申诉、正常登录及人工管理。提前解除和确认均须二次验证。

## 独立联调与开通

1. Preview 与 Production 使用不同 Bot、Token、Webhook Secret、管理员绑定和数据库。先核实 Pages 部署、Task30 维护 Worker、数据库与 R2 的环境。仅通过 Cloudflare Secrets 安全输入 TASK44_TELEGRAM_BOT_TOKEN（相应 Pages 环境和维护 Worker），另将随机生成的 32–256 位字母、数字、下划线或连字符配置为 Pages 的 TASK44_WEBHOOK_SECRET。密钥变更后核实对应部署已生效。不要把实际值放入工单、Git、命令历史、示例 URL、录屏或日志。
2. 用安全的部署环境调用官方 [setWebhook](https://core.telegram.org/bots/api#setwebhook)。HTTPS 地址为已核实的隔离域名或正式域名下的 /api/telegram/webhook，设置 secret_token、allowed_updates 只含 message。不能让 Preview 与正式指向同一 Bot。使用 [getWebhookInfo](https://core.telegram.org/bots/api#getwebhookinfo) 查看状态，只记录失败类别与时间，不记录含凭据的请求。
3. 由所有者核对现有 Aeris 管理员 ID、稳定 Telegram 数字用户 ID 和相同的私聊 ID。完成二次验证后，仅向该操作员私下交付一次性配对码。开启接收和命令，五分钟内由指定私聊发送 /bind 加配对码。过期或身份错误时撤销并重新绑定。不能凭昵称、用户名、群角色增加权限。
4. 检查 /help、/status、/alerts 等摘要，未授权身份必须被拒。仅在隔离环境制造告警和恢复样本，验证脱敏、退避、去重和安全入口。按环境决定是否打开告警。管理面板的配置状态仅指当前 Pages 可见的密钥，维护 Worker 的密钥需独立核对。最后通过真实送达验证，两者缺一时保持 PARTIAL。
5. 对 Telegram 失联，检查任务送达状态、最近认证时间、Task31 来源和 Cron，不关闭原监控。投递失效不影响核心业务。测试后关闭四项开关，撤销临时绑定，移除测试数据，保留必要审计。

## 撤销与轮换

先关闭受影响的开关。解绑将撤销当前绑定及其待送请求。收回管理员权限会同时失效。重大泄露时停止推送、接收和命令，用 [deleteWebhook](https://core.telegram.org/bots/api#deletewebhook) 撤回注册，撤销旧 Bot Token，重新生成独立 Webhook Secret，更新两端 Secrets 并部署，检查旧值失效。不要在收到新授权前恢复真实推送。已交付给 Telegram 的消息无法通过本地开关收回。

## 发布顺序

核对 main 与 CI、预览证明和最新迁移。串行执行 D1 0060、Web/API 与原 Task30 Worker 更新，保留既有 Cron、绑定、密钥和环境变量。先在隔离环境验收。生产禁用测试规则，不对正式用户施加测试限制。检查到期权限、申诉入口、Worker 部署、告警开关、审计和主线 CI。

## 回滚顺序

优先独立关闭自动化、Webhook、命令和推送并撤销操作员，保留现有 Task44 权限检查、人工复核与申诉。暂停规则不会清除过往核实记录，不将历史记录当作新事件处理。维护 Worker 可回到已核实的上一版本，定时收敛期间以会话实时时钟为准。若须回滚页面，保留 0060 及兼容临时限制的服务端和申诉入口。直接回到旧版 API 将失去新限制的检查，存在未到期记录时禁止这样处理。保留已生效迁移、幂等键与审计，恢复后核对剩余有效时间及各开关再按需开启。
