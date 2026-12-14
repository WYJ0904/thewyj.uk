# Task 48（第一阶段）存储绑定、恢复演练与回滚说明

## 1. 隔离 Preview 真实绑定清单

- **Pages 项目**：`thewyj-task48-preview`（隔离 Preview 分支：`antigravity-task48-preview`；`production_branch` 锁定为 `release-held`）
- **绑定 D1（`WYJ_DB`）**：`aeris-task48-preview`（UUID：`a996a90e-985c-447b-bc27-6bb1d808fa05`）
  - **FTS5 全文索引表位置**：`task48_knowledge_fts`（`CREATE VIRTUAL TABLE ... USING fts5(...)`）直接位于**当前绑定的共享 D1 数据库 `WYJ_DB` 内**（Preview 为 `aeris-task48-preview`，与 `task48_knowledge_documents`、`task48_knowledge_chunks`、`task48_knowledge_jobs`、`task48_knowledge_cleanup` 同库）。未引入外置独立搜索引擎或额外付费数据库。
- **绑定 R2（`WYJ_STORAGE`）**：`aeris-task48-preview-storage`（经 Task 28 通道读写原件）
- **UI 基线配置**：Preview D1 的 `task25_feature_flags` 已按 `qa/i06/provision-preview.mjs` 同款脚本初始化 `p07_accessibility`、`adaptive_learning`、`mastery_score`、`adaptive_review`（`enabled = 1, kill_switch = 0, channels = ["stable","beta","experimental"], rollout_basis_points = 10000`），未拷贝生产账户数据、未硬编码开关。
- **生产隔离开关**：`wrangler.jsonc` 中 `env.production.vars.TASK48_KNOWLEDGE_ENABLED` 保持 `"false"`，生产库 `wyj-cloud-production` 与线上站点 `thewyj.uk` 本轮均未改动、未部署。

## 2. 为什么不能把 SQLite CLI 导出当作 D1 回滚方案

- Cloudflare D1 中的 FTS5 虚拟表（`task48_knowledge_fts`）由 SQLite 内部 shadow tables（`*_data`、`*_idx`、`*_docsize`、`*_config`）维护。若仅按 SQLite CLI `.dump` 或直接覆盖 shadow tables，容易在 D1 REST/Time Travel/部分表恢复场景下与 D1 托管快照或主表 rowid 脱节，也无法在没有 SQLite CLI 的线上 Cloudflare 环境作为标准回滚步骤执行。
- 因此 Task 48 采用**可重建设计**：**权威事实源（Source of Truth）**为普通 D1 表（`task48_knowledge_documents` + `task22_shares` / `task22_share_files`）与 **R2 原件**；`task48_knowledge_chunks` 与 `task48_knowledge_fts` 均属于**可幂等清理并从 R2 原件全量重建的衍生索引**。

## 3. 隔离环境恢复与索引重建演练步骤（由 `qa/task48/recovery-drill.mjs` 自动化验证）

1. **D1 普通表恢复 + 索引重建 + 搜索复验**：
   - 将普通 D1 表（`task12_users`、`task12_sessions`、`task27_policy_consents`、`task22_upload_sessions`、`task22_upload_files`、`task22_shares`、`task22_share_files`、`task22_download_grants`、`task28_file_events`、`task48_metadata`、`task48_knowledge_documents`、`task48_knowledge_chunks`、`task48_knowledge_jobs`、`task48_knowledge_cleanup`）恢复至目标库（**不包含** FTS5 虚拟表或 shadow tables）。
   - 验证恢复瞬间 `task48_knowledge_fts` 为空、检索返回 0 命中。
   - 通过应用受支持的重建接口 `POST /api/knowledge/documents/:id/rebuild` 对恢复后的有效文档逐一重建（服务端先按 `doc_id` + `user_id` 清空旧 chunks 与 FTS 行，再解析 R2 原件并原子批量写入，不产生重复条目）。
   - 重新验证中文双字词（如「材料」「物理」）、英文关键词检索及 PDF 第 2 页定位通过。
2. **R2 原件单独恢复验证**：
   - 模拟 R2 原件丢失后，`POST /api/knowledge/documents/:id/rebuild` 明确报错 `404 knowledge_source_missing`。
   - 仅从 R2 备份桶恢复对应 `object_key` 原件（校验 SHA-256 一致）后，复验 `/rebuild` 成功重建索引且 `POST /api/knowledge/documents/:id/download` 恢复可用。

## 4. 紧急关闭与发布回滚预案（后续正式上线前门禁）

1. **立即降级关停（秒级）**：将 `TASK48_KNOWLEDGE_ENABLED` 设为 `"false"`；`/api/knowledge/*` 立即统一返回 `503 knowledge_base_disabled`，`/knowledge` 前端展示功能未开放横幅；零数据破坏，已存 D1/R2 记录保持静默隔离。
2. **部署回滚**：按现有 Cloudflare Pages 回滚流程切回上一已验证部署，不做破坏性 `DROP TABLE` 逆迁移。
3. **数据回收**：日常由 Task 30 `runPrivacyRetentionCleanup` 定时扫尾 `task48_knowledge_cleanup` 异步清理已删除文档关联的 Task 28/R2 存储对象与过期墓碑。
