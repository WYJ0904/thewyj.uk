# Task40 集成预检

2026-12-12，以 `0e6ad204a9ed3b2a9dd8ee71b6f124c43ac20bb3` 为基线。下列行号指这个版本，另标注的两个并行分支为当时的只读工作树快照，包括未提交改动。本文记录开发前发现与建议。证据为本地源码、迁移定义和一次内存函数验证，未据此判定线上服务、跨设备同步或通知投递通过。

## 学习同步与 Task33 恢复

- [app.js L572–615、732–804、834–964](../../app.js) 按账号、学习档案和语言存储目标。学习偏好按账号、语言保存判卷和练习模式。目标用 `daily_goal`，每次只写 `{goal}`，取值 1–500。没有显式记录时页面默认的 20 题只是建议值。普通客户端修改这个字段会丢弃额外属性，因此不宜把整份计划塞进旧目标记录。
- [learning-sync.js L18–33、77–108、715–780](../../learning-sync.js) 已有单组件 `config` 类型、离线脏记录、响应期间再次修改的保护和删除处理。[Task11 迁移 L99–142](../../cloudflare/migrations/0002_low_risk_cloud_services.sql) 的记录表和变更表都接受 `learning_config`，主键由账号、类型、记录 ID 组成。现有应用仅消费 `active_profile` 配置。可新增明确命名的配置项，按档案、语言隔离，账户级学习时区单独共享。只保存配置及其生效变更，继续由学习模块管理学习事件。若需定时索引，再针对实际查询设计。避免把同一变更同时交给两个队列。
- [Task11 模型 L218–283、414–469](../../functions/_lib/task11-model.mjs) 对通用载荷只检查结构、体积等。普通配置冲突按客户端更新时间和设备标识处理，旧版本不保证被拒绝。[Task11 服务 L385–491、540–595](../../functions/_lib/task11-service.mjs) 的原子版本检查只能保护本次读写。**本地复现**用 `makeRecordId("config", ["study-planner:profile1:japanese"])` 生成标识，客户端回读与服务端 `validateLearningSyncRequest` 均接受。已有另一设备版本 2，目标 7，时间 2026-01-02 12:00 UTC。设备持版本 1 提交目标 9，时间 13:00 UTC。`mergeLearningRecord` 返回目标 9、`changed=true`、`merged=true`。计划写入需校验字段、比较基准版本，保留本地冲突并提示用户。相同结果的丢响应重试应幂等。只限定计划，保留错题和成就的合并规则。
- [Task33 存储 L136–148、176–264、462–526、611–744](../../js/core/storage.js) 有分账号草稿、IndexedDB 队列、本地降级、白名单、重试及稳定操作 ID。白名单尚无学习计划。若采用独立计划写入路由，复用该队列并显式注册操作，用版本和幂等识别重放。普通草稿只恢复编辑态。[app.js L1525–1565、1814–1868、12322–12348](../../app.js) 负责在线、恢复页面、SW 同步触发及分账号回调。原学习数据仍走 Task11 和 Task26 专用同步。
- [app.js L1190–1240、6223–6259](../../app.js) 在退出、跨标签切换时停止同步并清空当前显示，删除账号时才清理对应本地数据。计划缓存和延迟响应也要匹配当前账号、档案并隔离旧会话。[API 客户端 L130–171](../../js/core/api.js) 检查请求所属会话，[Pages 入口 L98–125](../../functions/api/%5B%5Bpath%5D%5D.js) 校验 Web 会话上下文。沿用认证接口，服务端按当前登录账号取数。新表若存在，要纳入 [Task30 数据目录 L309–327](../../functions/_lib/task30-privacy-catalog.mjs) 与 [学习分类及账户擦除 L540–606、1741–1764](../../functions/_lib/task30-privacy-service.mjs)。
- [sw.js L89–103、296、355](../../sw.js) 保持 81 项基础壳、增量必需资源及完整性表，跳过私有 API。新增静态依赖需进入同一离线发布与回滚验证。网络失败优先展示同一用户最后有效摘要及同步状态。

## 时区和统计边界

[学习历史 L3–40、53–81](../../js/language/history.js) 按设备本地日期统计，今日没有记录时允许从昨天往前数连续天数。展示列表截取最近 500 条，不能据此宣称覆盖全量历史。[业务时区](../../js/core/config.js#L13) 为 `Asia/Hong_Kong`，[通知时间标签](../../functions/_lib/task34-notifications.mjs#L80) 使用 `Asia/Shanghai`。未找到统一的账户学习时区字段。建议明确并同步 IANA 学习时区，沿用现有业务时区作可解释的初始值。旅行时保持既定时区，修改按生效时间保留历史口径。按日历日期算周界和连续天数，避免按固定 24 小时递推本地午夜。用同一事件时间计算日历、首页和提醒，区分本地待同步与已确认数据，回归夏令时跳时和重复小时。

## Task34 消息与提醒

- [通知中心 L17–55、576–707](../../functions/_lib/task34-notifications.mjs) 提供 `emitSystemNotification`，支持类别、动作、过期和可选偏好。现有偏好不含学习提醒，未知事件默认强制且保留 90 天。计划应显式选择启用和场景，设置普通系统消息、合理过期时间和确定的周期事件键。[0035 L75](../../cloudflare/migrations/0035_task27_security_center.sql#L75) 和 [0051 L40–58](../../cloudflare/migrations/0051_task34_notification_center.sql#L40) 均按用户和事件键去重。同一账号、同一学习日的同一提醒周期应合并语言，重试不能用设备 ID 或随机数生成新键。
- [既有 Worker L55–72](../../cloudflare/task30-retention-worker.mjs) 已维护通知；[配置 L22–23、47–48](../../wrangler.task30-retention.jsonc) 中 Preview 与 Production 均为每 15 分钟。可按到期时间分批复核，不新增高频任务。界面说明按下一个调度窗口处理，未保证整点到账。[普通收件箱 L102–126](../../functions/_lib/task27-notifications.mjs) 也触发补偿，摘要和指定类型查询除外。
- **补偿风险**。[失败入队及重试 L708–837](../../functions/_lib/task34-notifications.mjs) 保存消息快照，普通重试只复查账号状态，直接插入通知。学习提醒在实际投递前需重新验证版本、开关、当日适用性、到期时间、用户完成状态与剩余复习。禁用、取消、达标或过期后，排队重试也必须停止。首发与补偿都要覆盖并发关闭及跨设备达标。离线尚未同步的设置无法立即影响服务端任务。
- [通知路由 L8240–8255](../../app.js) 已识别 `/language`，仅到语言入口。[通知设置 L1117](../../js/account/security-center.js#L1117) 明示 Web Push 未启用。Android [ThewyjApiClient.kt L361–368](../../android/app/src/main/java/uk/thewyj/app/core/network/ThewyjApiClient.kt#L361) 与 [RechargeReviewInbox.kt L34](../../android/app/src/main/java/uk/thewyj/app/core/network/RechargeReviewInbox.kt#L34) 读取指定充值审核类型。未发现通用学习系统通知投递。可复用站内消息，不承诺 Android 系统通知、浏览器推送或本机闹钟，不借用充值、支付或上传通知渠道。

## Task37 与 Task38 并行改动

两个工作树 HEAD 都是本次基线。未修改它们，以下文件随并行开发会变化。

| 范围 | 实际观察与衔接建议 |
| --- | --- |
| Task37 `codex/task37-personal-dashboard` | 工作树 `functions/_lib/task37-dashboard.mjs` L15–33、76–138 的 `GET /api/dashboard` 仅接受 finance、account、messages、clipboard，未知模块会返回 400。不要自行请求 `modules=learning`。其 `task37-home-preferences.mjs` L7–50 管首页布局、快捷项、模式和隐私，不接收学习计划。已有未提交 `0054_task37_home_preferences.sql`。 |
| 首页学习卡 | 基线 [dashboard.js L348–370、408–412](../../js/core/dashboard.js) 本地汇总英语、日语。预检期间 Task37 已在 `app.js` L2335–2342 及 `js/core/home-widget-data.js` L15 加入 `configured`。其 `js/core/dashboard.js` L481–482、528–529 仍调用 `dashboardGoal` 和 `calculateStudyStreak`。旧逻辑直接合计含跳过的 `total`，且 [首页投影 L11–15](../../js/core/home-widget-data.js) 自行按设备日期重算今日值。 |
| 建议最小接口 | 由 Task40 导出纯学习摘要，保留 `goals[]` 中的 `language, completed, goal, configured`，提供当日有效量、达标或休息状态、连续天数、到期数和同步状态。不可用值和真实零分开。Task37 可选消费同一摘要，保留旧模式和历史入口。首页不需按日期重新聚合、读取整份历史或调用新首页路由。此处为建议，尚非双方已联调合同。 |
| Task38 `codex/task38-temporary-chat` | 已见前端工具、依赖锁、Android WebView 与路由改动、独立 `cloudflare/task38/encrypted_rooms.sql`。预检时未见正式迁移编号。其 `docs/task38/SERVER.md` L18–21 涉及旧幂等响应清理、Task30 定时维护与共享 API 入口，发布时应复核。 |

发布前重新核对远端主线、真实 D1 迁移账本、共用 Worker、Pages 路由、Task30 擦除、消息代码、应用入口、版本和 SW 资源哈希。数据库和正式部署串行，不能依据未提交文件预占编号。本预检未修改生产数据、运行重型测试或进行发布。
