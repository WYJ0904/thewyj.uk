# Task80 迁移、回退与需求完成矩阵

## 1. 迁移方案

- **新增迁移文件**：`cloudflare/migrations/0089_task80_flashcard_pipeline.sql`
  - **编号协调**：`origin/main` 最新迁移为 `0087_task74_admin_console.sql`。为避免与 Task78 Draft PR（原 `0087_task78_public_completion.sql`，合入时顺延至 `0088`）冲突，Task80 使用 `0089`。
  - **SQL 兼容性**：全文件无 `--` 行注释、无触发器内嵌套 `CASE ... END`；已通过 `wrangler.unstable_splitSqlQuery` 验证精确拆分为 25 条独立语句（7 张表、14 个索引、4 个触发器）。
  - **向后兼容**：不修改 `0001`–`0087` 任何现有迁移，不改动 `0080_task80_document_review.sql` 的表结构与触发器。
- **新增表**：
  - `task80_jobs` / `task80_job_batches`：生成任务与批次计费/质量状态（不存原文与提示词正文）。
  - `task80_drafts` / `task80_draft_cards`：服务端持久化草稿（支持乐观锁 `revision`、软删撤销、跨页查重、TTL 30 天、容量 20 份/200 张）。
  - `task80_commit_ops`：正式确认幂等回执与部分失败重试记录。
  - `task80_generation_cache` / `task80_cache_docs`：按账户/模型/源版本/选项隔离的缓存及文档联动失效表。
  - `task80_learning_history`：独立学习进度汇总（删源时置 `source_available=0, doc_id=NULL`，保留进度不留原文）。
- **隐私与清理触发器**：
  - `task80_scrub_draft_on_doc_delete`：文档删源/撤权时立即清空草稿 `source_quote` / `section_title`、标记 `deleted`、清除对应缓存并解绑学习历史 `doc_id`。
  - `task80_scrub_draft_on_chunk_delete`：片段删除/重建时立即清空 `source_quote`、标记 `stale_version`（不覆盖已 `deleted` 状态）并清除缓存。
  - `task80_scrub_draft_on_doc_update`：文档内容哈希或索引任务变更时清除缓存。
  - `task80_purge_on_user_delete`：账户注销（`task12_users.deleted=1`）时彻底清除全部 `task80_*` 数据；并已同步接入 `task30-privacy-service.mjs`。

## 2. 回退方案

1. **紧急止损（无需删表）**：
   - 将 `TASK80_CARDS` 设为 `0`（或移除）即可立即关闭全部 Task80 接口与复习队列注入。
   - **保留** `0080` 与 `0089` 的表与删除触发器，确保文档删除、重建与账户注销的隐私清理持续生效。
2. **仅关闭 AI 生成、保留规则制卡与已有草稿**：
   - 将 `TASK70_AI_ENABLED=false` 或 `TASK70_PAID_ENABLED=false`，本地规则草稿、草稿编辑、导出与复习不受影响。
3. **代码回退**：
   - 本 PR 新增文件与接口均受 `TASK80_CARDS=1` 门控，回退代码不会破坏已有 `0080` 数据与触发器；**禁止**通过清空用户学习记录实现回退。
4. **数据库回退（仅未正式启用阶段在隔离库执行）**：
   - 依次删除 4 个 `0089` 触发器与 8 张新表即可完全还原至 `0087` 状态（不影响 `task80_review`）。

## 3. 逐项需求完成矩阵

| 需求域 | 实现状态 | 本地验收 | 真实供应商 | 正式启用 | 说明 |
| --- | --- | --- | --- | --- | --- |
| 1. 四类文档选择、范围与编码解析 | 已实现 | 已通过 | 不适用（本地免费） | 未启用（等合入/开关） | 复用 Task48；新增 `GET /sources`、页/章节/片段范围、UTF-16 BOM 及显式 `shift_jis`/`gb18030`/`gbk`/`euc-jp`、扫描 PDF 无 OCR 提示 |
| 2. AI 生成任务与提示注入防护 | 已实现 | 已通过（模拟供应商） | 未测 | 未启用 | `word`/`concept`/`qa`/`exercise`/`grammar`/`example`；`confirm:true` 门控、分批限流、注入行清洗、逐条原文引用强校验、去重与异常过滤 |
| 3. 统一计费 (`resource.v1` / Task70 / Task68) | 已实现 | 已通过（合成钱包） | 未测 | 未启用 | 报价、预占、结算、免费抵扣、会员倍率（2.0x/1.6x/0x豁免）、消费上限、自动扣费开关、缓存零成本、取消、部分失败、未知成本恢复、幂等防重扣 |
| 4. 持久化草稿与跨设备恢复 | 已实现 | 已通过 | 不适用 | 未启用 | 服务端草稿、`expected_revision` 乐观锁、编辑、移除、撤销移除、排序、单/批量勾选、跨页查重、相似提示、容量/TTL 管理 |
| 5. 正式确认、幂等与 Task26 复习联动 | 已实现 | 已通过 | 不适用 | 未启用 | 确认前 `task80_review` 零写入；支持逐张/批量确认、幂等重放、丢失回执查询、部分失败仅重试失败项、接入 `documentQueue` 与 `review` |
| 6. 文档替换、删除、撤权与 Task72 保护 | 已实现 | 已通过 | 不适用 | 未启用 | `doc_version` 防旧任务回填、删源立即清空草稿原文并失效缓存、导出脱敏、保留独立学习历史；Task72 禁写/禁 AI、放行读/导出/删/取消 |
| 7. 隐私隔离与 Task30 注销 | 已实现 | 已通过 | 不适用 | 未启用 | 主体隔离、防猜测 404、任务不存正文、缓存按账户/模型/源版本隔离、Task30 显式擦除 + SQLite 注销触发器、运维统计零私密正文 |
| 8. API 与前端接入合同 | 已完成 | 不适用 | 不适用 | 待 Codex 集成 | 见 `docs/task80/API_AND_FRONTEND_CONTRACT.md`；未改任何 UI/CSS/动效/Android 代码 |

## 4. 已知边界与非本轮范围

- 未执行真实 OpenAI / Gemini / DeepSeek / Workers AI 线上调用与真实资金扣费（GPT 赠额及 Azure 到期专项保持暂缓）。
- 未实现 OCR，扫描版 PDF 明确返回 `knowledge_pdf_no_text_layer` 与 `ocr_supported: false`。
- 未改动 UI、CSS、动效与 Android 原生代码；交由 Codex 依据合同集成。
- 未操作生产 D1/R2、未合并 `main`、未部署生产。
- `wrangler d1 migrations apply` 本地 CLI 在与 Task80 无关的 `0042_ds_native_identity.sql` 处遇到 Wrangler 4.118 `bad port`；已改用 Miniflare D1 完整应用 `0001..0089` 通过测试，并使用 `wrangler.unstable_splitSqlQuery` 验证 `0089` 精确拆分 25 条语句。
