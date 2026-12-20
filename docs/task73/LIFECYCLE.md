# Task73 · account lifecycle

This isolated candidate extends Task30 on Task72 integration 0929d207 (includes ae7c2183) and the original Task73 implementation a90c49db. Apply 0073 only once after its prerequisites, paired with DS 0096. Automatic processing additionally requires TASK73_AUTOMATIC=1 on Aeris and DS_TASK73_AUTOMATIC=1 for linked preparations, plus TASK73_LIFECYCLE=1, task73_control.enabled=1, both Task30 gates and a signed peer with DS_TASK73_LIFECYCLE=1. Tombstone protection and suppression of session renewal for deleted accounts persist independently of the automation switch. Keep cleanup and signed delivery running through rollback.

Use actual login history including DS activity and fresh grants. Session refresh cannot postpone closure. Historical highest entitlement sets the threshold in days, with 180 for never subscribed, 240 for legacy_all_monthly (historical bilingual) and 365 for all_access_monthly. Administrators and historical lifetime members are protected. Missing identity, unverified mail, ambiguous history and unresolved money require review. Only delivered notices qualify after seven full days. Deduplicate by subject, deadline and policy revision. Recheck eligibility and prepare the DS fence before committing closure. Reconcile orphaned remote pins against signed evidence manually. Never release by timer.

Keep restored databases isolated. Load a verified independent deletion manifest with stageRestoredClosures(db, records) from scripts/task73-restore.mjs. Each record contains subject, deleted_at and events containing issuer, client_id, audience_origin, subject, event_id and deleted_at. Resume cleanup and outbox delivery. Require verifyRestoredSubjects(db, tombstones) against independent subject and deleted_at pairs before traffic. Any uncertainty blocks restoration. Production snapshots, fund reconciliation, sender and receiver configuration and live schedules remain unverified.

Run node --test qa/task73-lifecycle.mjs, node qa/task73-browser.mjs and node qa/task30/privacy-erasure.mjs locally. From the companion DS tree set TASK73_AERIS to this absolute path and run node --test scripts/db/task73-joint.mjs. Browser checks use a synthetic wallet preview. The paired D1 fixture exercises the authenticated receiver.

## Astra 联合验收与回滚

基线为 main ddb89470、0ccb1b6 及联调 0929d207、7b05fd3。沿用隔离工作区的候选文件 0073、0096，最终编号由协调线程确认。不要与早期 Task73 重复应用。这版 0073 增加策略修订与重试列，如已试装早期版本请重建隔离库，禁止直接覆盖账本。核对开发书《最新完整.txt》第一部分 2026-12-15 Task51–84 第 136–138 行及《最新新任务.txt》第 198–201 行。未找到指定英文文件名，无法验证逐字节一致。

1. 经授权后先隔离备份和恢复、核对余额与三笔未知预占样例，按 Task72 顺序应用至 0072/0095。确认 0072 含 next_bytes 列。先部署 DS 接收端与 0096，再部署 Aeris 0073 和一致的 Pages、Worker。所有新开关默认关。只在隔离库用 previewLifecycle(db,now,after) 按最后一个 subject 翻页，每页最多 100 条，仅 SELECT。due 仅表示理论到期，不能作为执行授权。用合成数据运行联调脚本预演实际注销。
2. 受信后台 changeRetention(db,actor,{revision,standard,specialty,fullMonth,reason}) 只接受已核实的所有者身份。读取 task73_policy 最高修订号，冲突返回空。8 至 36500 天且分档非递减。回退也须新增审计修订。没有开放浏览器传入 actor 的路由。初始无登录记录用注册日计时，界面单列无记录。身份、权益历史和有效登录时间须与独立历史核对后才允许上线。
3. 仅明确可重试且确认未送达的失败允许间隔至少 15 分钟重试，最多四次。排队、未知、进程中断及重试耗尽转人工复核，禁止推断送达或直接注销。登录变化使原计划失效。无法收回已交给供应商的邮件。自动处理复用 Task30 UTC 调度，不创建新资源。只有 Astra 完成联合验收后才能决定生产开关。先核实 Task30 Worker 的现有邮件服务绑定或发送配置、EMAIL_SENDING_ENABLED、环境白名单和签名对端，不能假设 Pages 变量自动传给 Worker。
4. 先关两端 AUTOMATIC，再停新准备。已提交的媒体重试仍需保留生命周期和 Task30 基础开关。保留已撤销状态、墓碑、账本、签名接收端与未完成任务。核对 task73_closures、task30_erasure_requests、task73_media_cleanup、DS pins、跨站回执。旧客户端和 Worker 一起回退至兼容构建。不可还原旧库复活账户。余额走人工退款，不释放未知资金锁。恢复必须通过 Task75 新鲜独立清单、过期对象和撤销授权检查，单独 verifyRestoredSubjects 不足以放行。
5. Task72 的容量淘汰与整户注销共用已有文件和知识库清理能力。整户注销由 Task30 执行，Task72 有 pending 任务时阻止注销，墓碑写入后禁止派发新的超额淘汰。联合验收需核验跨站冻结、版本与回执、停写排空、对象与向量最终清单。未证明在线并发淘汰安全。

本地 Miniflare 通过 180/240/365 天边界、历史权益、自动续期、策略授权与不可改写审计、失败重试、迟到登录和并发提权、Task30 十组、DS Task31 三组、签名双库丢回执重放、Task75 离线八组。外部邮件为模拟。线上备份、真实资金、投递和生产均未验。另查固定提交 GitHub 检查与 Git Preview，静态构建不证明线上双站已接通。

采用 [Cloudflare Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/) 的 scheduled 入口与 UTC 时间基准，按 [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/) 核查认证、会话、授权及审计。参考 [Nextcloud user_retention](https://github.com/nextcloud/user_retention/blob/main/README.md) 的分组豁免、期限和提前提醒，未引入依赖。

Local Edge settings checks passed in zh-CN, en and ja, light and dark, at 390 and 1366 CSS pixels. Synthetic API balance, missing acknowledgement and overflow checked.

## 已缺失用户行的历史注销

0083 在 0073 后仅为通过验证、已撤销访问、主体行已不存在的正式账户注销补写墓碑。保留原请求和已有墓碑，不核销重试，不创建用户。预览、未验证、分类清理都不能作为注销依据。回放时仍须独立核对后续注销、跨站记录与 R2 清理结果。

清理重试只为仍存在的用户行维护财务版本。合成用例见 qa/task30/absent-closure.mjs，覆盖迁移前遗留的中断请求、恢复拒绝、未验证和预览排除，以及正常清理后无用户或版本行重建。部署前应同时核对 Pages 和 Task30 定时 Worker，回退须保留墓碑与受保护的重试路径。
