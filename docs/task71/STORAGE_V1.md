# Task71 → Task72 · storage.v1

Aeris 服务端 functions/_lib/task71-storage.mjs 导出 storageV1(db, subject)，subject 是已核实的 task12_users.id。await storageV1(db, subject) 返回 { version:"storage.v1", baseBytes, extraBytes, capacityBytes, usedBytes, reservedBytes, remainingBytes, overBytes, activeUploads, unlimited }。整数逻辑原件字节，1 GB = 1,000,000,000 B。usedBytes 仅已保存，remainingBytes = max(0, capacityBytes − usedBytes − reservedBytes)，overBytes 只看已保存。无限时 baseBytes、capacityBytes、remainingBytes 为 null。管理员仍计量，保留技术限制。

扩容接入点为 Aeris D1 task71_grants(grant_id TEXT PRIMARY KEY, subject TEXT, bytes INTEGER, starts_at INTEGER, expires_at INTEGER)。时间为 epoch ms，左闭右开。Task72 在可信业务事务按不可复用的订单键写入、核实重放参数及互斥关系，更新后即时生效。legacy-ds: 命名空间保留给存量授权。Task71 不写钱包、不自动续费、不授予按量无限权限、不依据超额删除。

Task72 的签名 summary 可增量返回 metered 和 protectionDeadline。按量模式的 capacityBytes 为当前已获保障的字节数，前端不将它作为用户自选上限。新申请可在钱包和产品限额允许时先为差额预占，再通过原始 admitSql 执行原子校验。仍使用 Task71 的唯一容量与占用，禁止为按量用户设置 unlimited。已存字节超过有效容量时停写，保护期间平台承担超额费用，补足容量或删除文件后重新读取即时生效。重放已存在的 DS operationId 不触发新预占。参见 [Task72 迁移与计量](../task72/ROLLOUT.md)。

task71_inventory 是只读逻辑文件视图，列 subject、domain、item_id、bytes、reserved（0 已保存，1 预占）。用 subject 过滤。domain 取 knowledge、transfer、chat、media、library、original、legacy。DS 的 item_id 为跨库操作号，通过 ds_storage_operations.operation_id 回查业务文件。快传会话预占总量，发布后按文件计。知识库与其快传原件只算一次。资料空间聊天引用不复制容量。文件访问、导出、删除必须继续走各业务所有权验证和清理流程。请勿直接删除视图源表或 R2 对象。

两端只在迁移对账后联合启用。Dot 负责集成与发布。

## Dot 联合上线前

- 原始路线图为 2026-12-15《最新新任务》Task71–72，SHA256 82378ebef51f8e23671ceec96f2bb3d8676b2e8d04075ffa74ad55b991809537。已核对 Task67 membership.v1、Task68 wallet.v1、Task69 resource.v1。Aeris 基线 ddb89470，DS [#95](https://github.com/WYJ0904/ds.thewyj.uk/pull/95) 依赖 #92。Aeris 用与 Task67 相同的只读 Task13 授权源，英日、财务、通知及工具箱按实际权益去重，工具子权限不重复计档，三项以上封顶 7.5 GB。全功能月及永久优先。DS 管理员仅镜像商业豁免，角色不跨站授予。普通和管理员均保留同时 8 个上传会话的技术保护，以及业务文件数、类型、分片、房间、解析及防滥用限制。游客按原路径处理。
- Aeris D1 的条件写入同时检查已用、预占、活跃会话和有效扩容。Task22 与 48 的 R2 原件共享一条来源，Task38 按房主计，Task50 用 15 分钟写入意图，过期对象由原快传清理任务限量回收。DS 预占必须由 DS 发出终态，网络超时不释放。单个分片可重试，取消或原有会话到期才结束预占。物理副本、缩略图、索引、运营成本另按原业务统计。
- 暂停写入、合并、角色变动、后台维护和旧容量淘汰，排空上传与导入。保存两个 D1 和独立 R2 的一致恢复点、版本及完整清单，核对对象 key、大小、etag、内容散列与已有引用。先在隔离恢复库演练。按集成顺序应用 Aeris 0071 和 DS 0094，默认关闭。新建表及视图不搬迁、不改名、不删除原文件。冻结期间不得运行旧版 DS 淘汰。
- 在受控目录使用 Node 24 对迁移后的离线副本运行 node scripts/task71-reconcile.mjs aeris.sqlite ds.sqlite https://thewyj.uk private-output。使用对应环境已注册的 issuer。脚本只读，输出含敏感标识的两份 SQL，严禁入库。复核后分别对同一截止点的对应隔离库执行 aeris.sql 与 ds.sql，重新导出恢复副本，用 --verify 替换输出路径。比对每个主体、文件、字节、DS 增量、历史授权和管理员，比较前后业务表与 R2 清单，并抽样下载复核。未知主体、残缺记录、差异、在途或恢复失败均停止切换，禁止自动修删。合成库测试不能代替实际备份验收。
- 两端及既有 DS 维护 Worker 分环境配置专用随机 32 字节 base64url 的 DS_SHARED_STORAGE_SECRET，复用原注册 SSO 主体、域名和防重放存储，绝不复用 SSO、钱包或擦除密钥。仅签名服务可调用 POST /api/internal/ds-storage/v1。联调双方回执、角色撤销和过期后，在冻结窗口为 task71_control 与 ds_storage_control 的 id=1 设置 enabled=1，确认 DS issuer 匹配才恢复写入。正式变更由 Dot 执行。回退先停写与旧清理，排空提交和释放，对账后保留新表与记录。已有新写入不得回灌旧快照或恢复旧容量淘汰。
- 复验使用 node --test qa/task71-storage.mjs，设置 TASK71_DS 后执行 node --test qa/task71-migration.mjs，在 DS 设置 TASK71_AERIS 并执行 node --test scripts/db/task71-joint.mjs。再跑 Task22/48/50 回归、构建、CI。浏览器本地用合成响应在 1366×820 和 390×844 检查快传容量文字和 DS 设置对话框。未在正式数据运行迁移或删除。Git Preview 仅证明部署结果。
