# Task80 AI 文档制卡 — API 与前端接入合同

> 状态：后端已实现并完成隔离 D1/R2、合成钱包及模拟供应商本地验收；未开启真实付费供应商，未部署生产。所有 UI / HTML / CSS / 动效 / Android 原生代码由 Codex 负责。

## 1. 通用约定

- **鉴权与同源**：所有接口沿用 `handleTask48KnowledgeRequest` 的同源校验、Task12 登录态校验、D1 限流（读 240/min，写 120/min）及 `Cache-Control: private, no-store, no-transform`、`X-Robots-Tag: noindex, nofollow, noarchive, nosnippet`。
- **功能开关**：需先应用 `0080_task80_document_review.sql` 与 `0089_task80_flashcard_pipeline.sql`，再显式设置 `TASK80_CARDS=1`。AI 报价与生成另外依赖 `TASK70_AI_ENABLED=true` 及 Task48 RAG 配置就绪；付费模型需 `TASK70_PAID_ENABLED=true`。
- **权益门禁**：目标语言 `english` / `japanese` 须具备对应学习权益；否则返回 `403 cards_language_forbidden`。
- **Task72 存储保护期**：
  - **禁止**（返回 `403 storage_protected`）：`POST /quote`、`POST /generate`、`POST /drafts`、`PATCH /drafts/:id`、`POST /drafts/:id/commit`、`POST /api/knowledge/cards`。
  - **保留允许**：`GET /sources`、`GET /jobs`、`GET /jobs/:id`、`POST /jobs/:id/cancel`、`GET /drafts`、`GET /drafts/:id`、`GET /drafts/:id/export`、`DELETE /drafts/:id`、`POST /drafts/:id/delete`、`GET /commits/:id`、`GET /history`。
- **零重复扣费承诺**：查看任务/草稿、翻页、编辑、删除/撤销、排序、勾选、跨页查重、导出及正式确认均**不调用 AI、不产生费用**。
- **跨账户隔离**：所有资源按 `user_id` 强隔离；访问他人文档/任务/草稿/确认回执一律返回 `404`（不泄漏存在性）。

## 2. 接口清单

| 方法 | 路径 | 费用 | 说明 |
| --- | --- | --- | --- |
| `GET` | `/api/knowledge/cards/sources` | 免费 | 列出本人 Task48 文档、可制卡状态、版本、页码/章节列表；明确标注扫描 PDF（无 OCR） |
| `POST` | `/api/knowledge/cards/quote` | 免费 | 生成前报价（`mode: "ai" \| "rule"`），校验范围、模型、会员倍率、免费额度与缓存命中，**不调用 AI** |
| `POST` | `/api/knowledge/cards/generate` | 计费（按 `resource.v1`） | 必须 `confirm: true` + `quote_id` + `operation_id` 才派发；支持幂等重放、分批、缓存零成本、取消、部分失败与未知成本挂起 |
| `GET` | `/api/knowledge/cards/jobs` | 免费 | 查询本人任务列表 |
| `GET` | `/api/knowledge/cards/jobs/:id` | 免费 | 按 `job_id` 或 `operation_id` 查询任务进度、批次明细、计费回执与质量报告 |
| `POST` | `/api/knowledge/cards/jobs/:id/cancel` | 免费 | 取消待执行/运行中任务，停止后续批次，保留已完成批次草稿 |
| `POST` | `/api/knowledge/cards/jobs/:id/recover` | 免费 | 仅通过 Task70 `recoverAi` 核对 `needs_reconcile` 批次，**绝不自动重派供应商** |
| `GET` | `/api/knowledge/cards/drafts` | 免费 | 列出活跃/已提交草稿（含容量 `active_count / max_active_drafts` 与 TTL） |
| `POST` | `/api/knowledge/cards/drafts` | 免费 | 规则模式直接创建持久化草稿（不调用 AI） |
| `GET` | `/api/knowledge/cards/drafts/:id` | 免费 | 读取草稿（支持 `limit`/`offset`/`kind`/`include_removed=1`），实时校验源状态并剥离已删源引用 |
| `PATCH` | `/api/knowledge/cards/drafts/:id` | 免费 | 乐观锁（`expected_revision`）逐卡编辑、移除、撤销移除、排序、单/批量勾选、跨页查重 |
| `DELETE` / `POST` | `/api/knowledge/cards/drafts/:id` (`/delete`) | 免费 | 主动删除草稿 |
| `GET` | `/api/knowledge/cards/drafts/:id/export` | 免费 | 导出草稿 JSON，自动清除已删/撤权/过期版本来源的原文与标题 |
| `POST` | `/api/knowledge/cards/drafts/:id/commit` | 免费 | 必须 `confirm: true` + `operation_id`，逐张/批量写入 `task80_review`（Task26 复习队列） |
| `GET` | `/api/knowledge/cards/commits/:id` | 免费 | 按 `operation_id` 查询正式入库回执（丢失回执恢复） |
| `GET` | `/api/knowledge/cards/history?language=...` | 免费 | 查询独立学习历史（源删除后保留已获得的学习进度统计，`source_available: false`） |
| `POST` | `/api/knowledge/cards` | 兼容保留 | 既有 `preview` / `save` / `rank` / `queue` / `review` 接口完整保留；`review` 与 `GET /api/learning/review` 兼容 AI 卡片 |

## 3. 核心数据结构与状态机

### 3.1 任务状态机 (`task80_jobs.status`)

`quoted` -> `running` -> `completed` | `partial` | `failed` | `cancelling` -> `cancelled` | `needs_reconcile` | `expired`

- **报价有效期**：默认 15 分钟（同时受汇率/价格快照到期时间约束）。
- **分批上限**：最多 6 份文档、最多 8 批、每批最多 4 个片段 / 4000 字符、单任务最多 40 张卡片。
- **质量报告 (`quality`)**：`received`, `accepted`, `rejected_ungrounded`, `rejected_invalid`, `rejected_duplicate`, `rejected_injection`, `redacted_lines`。

### 3.2 草稿卡片来源状态 (`source_status`)

- `available`：源文档活跃、已索引且版本匹配，返回 `source_quote`、`doc_title`、`page_number`、`section_title`。
- `stale_version`：源文档原地替换/重建或片段变更，`source_quote` 与定位字段置 `null`，禁止直接回填或入库。
- `deleted`：源文档已删除或撤权，触发器已清空 DB 中的 `source_quote` 与 `section_title`，响应中 `doc_id`、`chunk_id`、`doc_title`、`source_quote` 全置 `null`。
- `unavailable`：源文档处于解析中/失败/不可用状态，不伪造原文。

### 3.3 草稿并发与容量

- `max_active_drafts`: 20；`max_draft_cards`: 200；默认草稿有效期（TTL）：30 天；缓存有效期：24 小时（按 `user_id + model + source_version_hash + options_hash + language` 隔离）。
- `PATCH /drafts/:id` 必传整数 `expected_revision`；若版本落后返回 `409 draft_version_conflict` 并附带 `details.current_revision`。
- `op` 支持：
  - `edit`: `{ card_id, front?, back?, kind? }`
  - `remove`: `{ card_ids: [...] }`（软删除，保留 `removed_at`）
  - `restore`: `{ card_ids: [...] }`（撤销移除）
  - `reorder`: `{ order: [card_id, ...] }`
  - `select`: `{ card_ids: [...], selected: boolean }`
  - `bulk_select`: `{ selected: boolean, kind? }`
  - `check_duplicates`: `{}`（全草稿跨页精确去重 + 相似提示，不自动合并不同语义）

### 3.4 正式入库 (`POST /drafts/:id/commit`)

- 单次最多 40 张；必须 `confirm: true` 与 `operation_id`（或 `X-Idempotency-Key`）。
- 未确认前**绝不写入** `task80_review` 或 Task26 队列。
- `results[]` 逐项返回 `committed` / `skipped_duplicate` / `already_committed` / `failed`（附 `error_code` 如 `source_deleted`、`source_version_conflict`）。
- 若响应丢失，调用 `GET /commits/:operation_id` 查询原回执；若状态为 `partial`，可带同一 `operation_id` 与 `retry_failed: true` 仅重试失败项。

## 4. 计费合同 (`resource.v1`)

`POST /quote` 返回：
- `version`: `"resource.v1"`
- `model`, `model_name`, `provider`, `is_basic_model`
- `membership_tier`: `"free" | "paid_member" | "all_access"`
- `multiplier_tenths`: 管理员豁免 `0` / 付费会员 `16` (1.6x) / 免费用户 `20` (2.0x)
- `waived`: boolean
- `estimated_max_micros`, `estimated_free_covered_micros`, `estimated_paid_max_micros`
- `paid_enabled`: boolean
- `policy`: `{ automatic, limitMicros, committedMicros, revision }`
- `weekly_used`, `weekly_limit`, `rolling_used`, `rolling_limit`
- `cache_hit_batches`: 命中用户隔离缓存的批次数（0 供应商成本）

## 5. 错误码

| HTTP | `code` | 含义与前端建议 |
| --- | --- | --- |
| 400 | `confirmation_required` | 缺少 `confirm: true`，提示用户主动确认 |
| 400 | `operation_id_required` | 缺少有效幂等键 |
| 400 | `draft_revision_required` | 缺少 `expected_revision` |
| 400 | `cards_invalid_docs` / `cards_invalid_kinds` / `cards_invalid_range` | 参数校验失败 |
| 403 | `cards_language_forbidden` | 无目标语言学习权益 |
| 403 | `storage_protected` | Task72 存储保护期，仅开放读/导出/删除/取消 |
| 403 | `PAID_DISABLED` / `AUTOMATIC_OFF` / `SPENDING_LIMIT` / `model_membership_required` | 计费策略拒绝 |
| 404 | `knowledge_document_not_found` / `job_not_found` / `draft_not_found` / `commit_op_not_found` | 不存在或无权访问 |
| 409 | `document_version_mismatch` | 源文档已更新，提示重新选择并确认范围 |
| 409 | `draft_version_conflict` | 跨设备/页面版本冲突，刷新后合并 |
| 409 | `quote_expired` | 报价过期，重新报价 |
| 409 | `draft_capacity_exceeded` | 活跃草稿已达 20 份上限 |
| 422 | `knowledge_pdf_no_text_layer` | 扫描 PDF 无文字层（未支持 OCR） |
| 422 | `knowledge_encoding_unsupported` | 文本编码无法按 UTF-8 解析（支持 UTF-16 BOM 及显式 `shift_jis`/`gb18030`/`gbk`/`euc-jp`） |
| 503 | `ai_unavailable` / `model_unavailable` | AI 服务或模型不可用 |

## 6. Codex 前端接入清单

1. **文档与范围选择**：调用 `GET /sources`，展示四类格式与扫描 PDF 无 OCR 提示，支持多选文档及页码/章节/片段范围勾选。
2. **模型与费用确认**：先调 `POST /quote` 展示免费抵扣、付费预估、会员倍率、缓存命中与消费上限；用户点击确认后再带 `confirm: true` 与 UUID `operation_id` 调 `POST /generate`。
3. **进度、取消与恢复**：轮询 `GET /jobs/:id`，展示批次进度与质量过滤计数；支持 `POST /jobs/:id/cancel`；遇 `needs_reconcile` 提示用户通过 `POST /jobs/:id/recover` 核对而非重复提交。
4. **草稿持久化与跨设备编辑**：使用 `GET /drafts` 与 `GET /drafts/:id` 实现刷新/跨设备恢复；所有写操作携带 `expected_revision`，遇 `409 draft_version_conflict` 刷新提示；提供撤销移除（`restore`）、拖拽排序（`reorder`）及批量勾选（`bulk_select`）。
5. **来源定位、查重与版本冲突**：按 `source_status` 呈现正常原文跳转或“源已删除/版本已更新”状态；展示 `duplicate_of`、`existing_card_id` 和 `similar` 提示，不自动合并不同语义。
6. **正式确认、失败恢复与复习联动**：调用 `POST /drafts/:id/commit`；丢失回执时查 `GET /commits/:operation_id`；`partial` 时提供“仅重试失败项”（`retry_failed: true`）；完成后引导进入现有 Task26 复习队列（`GET /api/learning/review` + `POST /api/knowledge/cards` `action: "review"`）。
