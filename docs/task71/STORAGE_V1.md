# Task71 → Task72 · storage.v1

Aeris 服务端 functions/_lib/task71-storage.mjs 导出 storageV1(db, subject)，subject 是已核实的 task12_users.id。await storageV1(db, subject) 返回 { version:"storage.v1", baseBytes, extraBytes, capacityBytes, usedBytes, reservedBytes, remainingBytes, overBytes, activeUploads, unlimited }。整数逻辑原件字节，1 GB = 1,000,000,000 B。usedBytes 仅已保存，remainingBytes = max(0, capacityBytes − usedBytes − reservedBytes)，overBytes 只看已保存。无限时 baseBytes、capacityBytes、remainingBytes 为 null。管理员仍计量，保留技术限制。

扩容接入点为 Aeris D1 task71_grants(grant_id TEXT PRIMARY KEY, subject TEXT, bytes INTEGER, starts_at INTEGER, expires_at INTEGER)。时间为 epoch ms，左闭右开。Task72 在可信业务事务按不可复用的订单键写入、核实重放参数及互斥关系，更新后即时生效。legacy-ds: 命名空间保留给存量授权。Task71 不写钱包、不自动续费、不授予按量无限权限、不依据超额删除。

task71_inventory 是只读逻辑文件视图，列 subject、domain、item_id、bytes、reserved（0 已保存，1 预占）。用 subject 过滤。domain 取 knowledge、transfer、chat、media、library、original、legacy。DS 的 item_id 为跨库操作号，通过 ds_storage_operations.operation_id 回查业务文件。快传会话预占总量，发布后按文件计。知识库与其快传原件只算一次。资料空间聊天引用不复制容量。文件访问、导出、删除必须继续走各业务所有权验证和清理流程。请勿直接删除视图源表或 R2 对象。

两端只在迁移对账后联合启用。Dot 负责集成与发布。
