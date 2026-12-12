# Task38 服务端预检

检查基线为 `0e6ad204`。以下为源码审计，数据库行数、线上权限与实际性能均需独立验证。只读取公开代码与仓库合同，不打开真实消息、密钥或凭据。

## 旧房间

| 范围 | 基线事实 |
| --- | --- |
| 数据 | [0007](../../cloudflare/migrations/0007_temporary_sharing.sql) 在 `task14_shares` 存房主、可选口令摘要、状态、过期时间与滚动容量。`task14_room_messages` 按房间外键级联，作者和消息均为明文。未见独立成员、撤销、邀请、设备、公钥、举报或房间附件字段。 |
| 创建 | [Task14 服务](../../functions/_lib/task14-service.mjs) 要求已登录且有 `temporary_share_access`，与其他临时分享合计每天 100 次。限时 1–10080 分钟，默认 60 分钟。滚动保留 1–200 条，默认 50 条。 |
| 阅读与发送 | [路由](../../functions/_lib/task14-api.mjs) 允许掌握房间 ID 和可选口令的访客直接读写。密码上限 128 字符，独立于账号密码。昵称至多 30 字符，默认「访客」，没有身份验证。消息限 4096 个 UTF-8 字节。没有显式人数上限。登录房主或站点超级管理员可清空。 |
| 限流 | 每分钟创建 20 次、清空 30 次、读取 120 次、发帖 60 次。基础设施默认启用 D1 限流。已登录操作按账户，公开接口按来源地址。 |
| 客户端 | [tools.js](../../tools.js) 的工具页和分享页每 4 秒拉取全部在窗消息，页面隐藏暂停网络请求，失败退避至 30 秒。发帖也返回全量。前端按标识去重，按时间及原顺序展示。没有持久化游标或受保护的离线待发箱。未发草稿可保留 24 小时。 |
| 文件 | 独立的 Task14 文件分享和 [Task28 文件服务](../task28/SERVICE_CONTRACT.md) 不属于房间消息。未发现原房间支持二进制或 R2 附件。 |

## 需处理的具体问题

1. [旧发帖路径](../../functions/_lib/task14-service.mjs) 在带幂等键时，将包含整房明文的读取结果返回给 [Task33](../../functions/_lib/task33-idempotency.mjs)。后者将结果序列化至 `task33_idempotency_records.response_json`，范围为 `share_room_post`，归属键为房间 ID。即使重放时重新查房间，原副本仍可能在清空、滚动淘汰、过期或删除后保留。[0053](../../cloudflare/migrations/0053_task36_minimize_idempotency_responses.sql) 只处理剪贴板。需要先停止制造新副本，再清除历史副本。保留去重所需的最小标记，隔离其他业务。
2. [Task30](../../functions/_lib/task30-privacy-service.mjs) 的 `gatherCategorySummary` 在基线上读取的顺序为分享、剪贴板、房间消息、授权，变量却依次是分享、房间消息、授权、剪贴板。需要用数量互异的数据验证隐私目录。现有受管表已有 98 项，追加表时需注意单次 SQL 参数量及表发现失败的处理。
3. [留存 Worker](../../cloudflare/task30-retention-worker.mjs) 调用 `runPrivacyRetentionCleanup` 时传入 `includeLegacyShareSweep: false`。加密房间不能只挂在旧分享分支下。须覆盖即时拒绝、主动关闭、撤销全部分享、临时数据分类删除、账户注销及定时物理清理。Task29 备份继续排除房间内容。
4. [Task27](../TASK27_FUNCTION_AND_DATA_CONTRACT.md) 沿用 Task12 Web 与 Task20 Android 身份。入口 [Pages API](../../functions/api/[[path]].js) 校验会话上下文，[认证服务](../../functions/_lib/task12-auth.mjs) 校验有效会话和政策接受状态。访客邀请不能同时成为持续成员授权。验证成员资格、权限和有效期时需覆盖重试路径与并发删除。路由固定，私密值不放 URL 查询、不入遥测。
5. [Task33](../TASK33_PWA_OFFLINE_RECOVERY_REPORT.md) 仅允许用户明确确认后排队，账号切换中断同步。新协议的重试不得依赖旧房间草稿，需测试断网、持久化后丢应答、乱序返回、过期停止及切换账户。

## 验证基础

- `local-backend/test_task14_d1_js.mjs` 覆盖原分享门槛、访客口令、滚动和清空权限。升级测试需区分旧历史读取与禁止降级。
- `local-backend/test_task33_offline_recovery_js.mjs` 覆盖原幂等发帖。新测试要检查真实 D1 数据及回执，并覆盖同 ID 异载荷和清空后重放。
- `qa/task30/privacy-erasure.mjs`、`qa/task30/workerd.mjs` 和 `qa/task36` 提供相关删除、留存与回归用例。测试使用独立合成数据，重型测试按资源协调串行运行。
- 生产只使用聚合数量和状态判断旧房间留存、口令及幂等副本，不输出 ID、昵称、内容、会话和授权材料。

## 新协议前后端约定

固定同源 JSON POST 到 `/api/temporary/room/` 下列操作，禁止使用查询参数。所有请求携带 `protocol: "openpgp-v1"`、`id`（`r38_` 加 32 位小写十六进制）、`member_id`（32 位小写十六进制）、`token`（64 位小写十六进制的独立随机设备凭据）。每次都按初次加入时的身份发送登录上下文或访客请求。访客不需要会员。管理权限绑定创建时的账户和设备。仅关闭房间允许丢失设备密钥的房主使用已登录账户和 `{protocol,id,action:"close"}` 执行，不能借此读取消息或修改其他成员。

| 操作 | 其他字段 | 成功响应 |
| --- | --- | --- |
| create | `name`（昵称，最多 30 字符）、`public_key`（OpenPGP 公钥包小写 hex）、`password`（可空）、`invite`（64 位小写 hex 随机邀请码）、`minutes`、`max_messages`、`title`（最多 60 字符）、`secure`（布尔值） | 201，`{ok:true}` |
| join | `name`、`public_key`、`password`、`invite`、`proof`（OpenPGP 签名小写 hex，至多 6000 字符） | 200，`{ok:true}` |
| sync | `after` 和 `epoch` 初次均为 0，后续使用最后收到的连续序号和当前成员版本 | 200，`{ok:true,room}` |
| send | `message_id`（32 位小写 hex）、`epoch`（正整数）、`ciphertext`（OpenPGP 多接收者密文标准 base64） | 200，`{ok:true,seq,created_at}`，确认已保存 |
| manage | `action` 取 `remove` 加 `target`、`leave`、`close`、`clear`、`revoke`、`invite` 加 `invite` 或 `secure` 加布尔 `secure` | 200，`{ok:true}` |
| report | `target` 为其他成员 ID，`reason` 取 `spam`、`abuse`、`other`。不接收消息文本和明文证据 | 200，`{ok:true}` |

`room` 包含 `id,title,expires_at,max_messages,secure,epoch,owner_id,invite_active,messages,floor,more`。时间均为 ISO 8601 UTC。仅在 epoch 不同或首次请求时返回 `members`，其条目为 `member_id,name,public_key,proof,last_seen,removed`。其余请求返回简要在线心跳 `presence`，每项为 `member_id,last_seen`。在线状态只表示近期成功联系服务端。每条消息含 `seq,message_id,member_id,epoch,ciphertext,created_at`。成员仅获取加入后的在窗消息。客户端丢弃小于 `floor` 的旧消息，按 `seq` 升序处理，`more` 为真时继续拉取。若其他成员清理个人数据，版本变化时 `purged` 会列出当前保留窗口内已同步且后来清除的序号，最多 200 项，应一并移除。

| 错误码 | 行为 |
| --- | --- |
| `room_not_found`、`room_closed`、`room_expired` | 404 或 410，停止重试。已清理的过期记录可能显示找不到。 |
| `invite_revoked`、`invite_invalid`、`share_password_invalid` | 403，提示更换邀请或重新输入密码。 |
| `member_removed`、`member_invalid`、`room_owner_required` | 403，已撤销或凭据错误时停止重试。 |
| `epoch_changed` | 409，成员发生变化。重新同步并验证成员后才可继续。 |
| `message_removed`、`idempotency_conflict` | 410 或 409，已清除或同标识不同内容，不再原样重试。 |
| `room_upgrade_required`、`room_schema_not_ready` | 426 或 503，更新应用或等待数据结构就绪。禁止回退到明文。 |
| `share_rate_limited` | 429，按 Retry-After 退避。 |

## 服务端实现和边界

- [API](../../functions/_lib/task14-api.mjs) 沿用同源、会话、临时分享开关及速率窗口。创建仍复用原会员权限与每日创建额度。每分钟创建 20、加入 30、同步 120、发送 60、管理 30、举报 10 次。会话失败不能回退成访客。未登录者用独立设备凭据加入。服务端看不到通过匿名邀请加入者的现实身份，同一人换一台新设备并掌握新的有效邀请时，服务无法仅凭匿名身份认出对方。
- [服务](../../functions/_lib/task38-room-service.mjs) 区分消息 ID、房间内递增序号和成员版本。成员加入时记录最后一个已有序号。每次同步最多 25 条，超过容量或清空时清除密文并只保留去重用的序号和消息元数据。每个成员的心跳更新间隔超过 30 秒。关闭时级联清理密文、成员、邀请和举报，保留去标识的房间状态至到期清理。已删除的房间不再能从明文 API 读取。
- [消息校验](../../functions/_lib/task38-envelope.mjs) 识别 OpenPGP.js 当前输出的公钥和签名包类型，拒绝私钥包。密文必须有 v6 多接收者密钥包和 v2 加密数据包，支持大消息的分段长度。只做格式与目标设备集合校验，终端负责密码学验证。请求上限 128 KiB，封装消息体上限 32 KiB 以容纳 4096 字节文本的 JSON 转义和签名开销。加入人数没有产品配额，但每台设备都会增加接收者包，极端大群受 HTTP 体积和 D1 资源约束。
- [发帖写入](../../functions/_lib/task38-room-service.mjs) 在同一 SQL 语句内核对成员、账户、令牌摘要、有效期、版本和接收者集合。每条消息只提交一次有效密文，使用 `RETURNING` 生成回执。重复标识要求相同作者、内容和版本。删除后的重放被拒绝，回执没有消息正文。清空改变版本，旧客户端不能凭旧目录投递待发消息。
- 旧幂等响应的冗余副本与正文摘要在迁移时一并擦除，保留退休的请求标识。新旧分表且写端通过 `task14_metadata.encrypted_room_protocol` 区分升级前后。旧版创建与发帖在升级后返回 426，旧客户端尝试用旧读写路径操作加密房间时也收到升级提示。新接口在尚未迁移时返回 503。退回应用版本仍需保留拒绝明文写入和加密房间授权代码。
- [隐私目录](../../functions/_lib/task30-privacy-catalog.mjs) 纳入密文、成员和举报信息。账号分类清理会关闭本人房间、退出本人参加的其他房间、清除本人发送的密文并解除账户关联。其他成员保留的签名验证公钥及最小去重标记随房间过期清理。定时任务不依赖旧 R2 扫描选项。已过期访问立即拒绝，批量物理清理有延迟。备份限制见[安全报告](SECURITY.md)。
