# Task83 网页剪藏与财务智能导入 — API 与前端接入合同

> 状态：后端候选已实现（分支 `antigravity/task83-import-completion`），基于最新 `origin/main`（`f1b073e1`），新增迁移 `cloudflare/migrations/0095_task83_import_completion.sql`。未合并 `main`，未改动生产数据库，未开启真实付费供应商。所有 UI / HTML / CSS / 动效 / 前端交互 / Android 原生代码均由 Codex 负责。

## 1. 通用约定与开关

- **鉴权与同源**：
  - Task83-A 沿用 `handleTask48KnowledgeRequest`（同源校验、Task12 登录态、D1 限流、私有 `no-store` / `noindex` 响应头）。
  - Task83-B 沿用 `handleTask16Request`（同源校验、Task12 登录态、Task13 财务权益校验 `finance_access`、货币能力校验 `moneyCapability`）。
- **功能开关与迁移**：
  - 必须先应用 `0084_task83_clip_notes.sql` 与 `0095_task83_import_completion.sql`。
  - Task83-A：`TASK83_CLIP=1`（笔记同步另需 `TASK83_NOTES=1`）。
  - Task83-B：`TASK83B_IMPORT=1`。
  - 截图识别：另需 `TASK83B_VISION_REVIEWED=1`、`TASK70_AI_ENABLED=true`、`FINANCE_AI_ENABLED=true`、`env.AI` 绑定以及 `task69-catalog.mjs` 对视觉模型的已核价条目。**当前未核准 Cloudflare 视觉模型（403/5016 许可限制且未核价），真实截图识别保持关闭。**
- **迁移编号协调**：
  - `0090`：`0090_task72_interval_sources.sql`（`origin/main`）
  - `0091`：`0091_v70_admin_backend_completion.sql`（`origin/main`）
  - `0092`：`0092_v70_protection_terms.sql`（`origin/main`）
  - `0093`：`0093_task81_listening_speaking.sql`（Codex PR #307 联合集成）
  - `0094`：`0094_task82_diagnosis_completion.sql`（Codex PR #307 联合集成）
  - `0095`：`0095_task83_import_completion.sql`（本任务 PR #306 新增，纯增量，无历史迁移覆盖）
- **Task72 存储保护期**：
  - Task83-A **禁止**（`403 storage_protected`）：`POST /clips`、`POST /clips/:id/attach`、`PATCH /clips/:id`、`POST /clips/sync`、`POST /clips/:id/annotations`、`PATCH /clips/:id/annotations/:annId`、`POST /clip-note`。
  - Task83-A **保留允许**：全部 `GET`（列表、详情、版本、搜索、导出、同步拉取）、`DELETE` / `POST .../delete`、`POST .../abort`。
  - Task83-B **禁止**（`403 storage_protected`）：`POST /batches`、`PATCH /batches/:id/rows/:rowIndex`、`POST /batches/:id/commit`、`POST /batches/:id/classify-ai`、`POST /rules`、`PATCH /rules/:id`、`POST /ai/receipt`。
  - Task83-B **保留允许**：全部 `GET`（能力、批次、详情、导出、规则、合并建议、识别状态）、`POST .../cancel`、`POST .../undo`、`DELETE /rules/:id`、`POST /ai/receipt/recover`。
- **隐私与边界**：
  - 后端不抓取私人网页或登录页，不持久化原始 CSV 账单，不持久化原始截图，不在日志中记录私人正文/账单明细/图片。
  - **离线撤权说明**：离线设备无法实时感知异机撤权；删除墓碑将在下次联网增量同步（`GET /api/knowledge/clips/sync`）时下发。

---

## 2. Task83-A 接口与状态机（网页剪藏）

### 2.1 状态机

- `task83_clips.status`：`pending_upload` → `active` → `deleted`（或 `pending_upload` → `deleted` via `abort`）
- 版本链：同账户、同 `canonical_url`、不同 `content_sha256` 自动分配递增 `version_number` 并通过 `parent_clip_id` 关联，**绝不覆盖旧版本**。
- 跨设备去重：同账户、`url_hash` 与 `content_sha256` 完全一致且已处于 `active` 时，唯一索引阻止重复入库与重复扣减 Task71/Task48 容量，返回 `{ created: false, duplicate: true, clip }`。

### 2.2 接口清单

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `POST` | `/api/knowledge/clips` | 创建剪藏意图（幂等 `idempotency_key`，支持直连已有 `doc_id` 或 `pending_upload`） |
| `POST` | `/api/knowledge/clips/:id/attach` | 上传并完成 Task48 文档创建后绑定 `doc_id`，转为 `active` |
| `POST` | `/api/knowledge/clips/:id/abort` | 取消失败/中断的 `pending_upload`，释放 Task48/Task71 预占 |
| `GET` | `/api/knowledge/clips` | 列表查询（支持 `status`/`tag`/`category`/`favorite`/`archived`/`include_deleted`） |
| `GET` | `/api/knowledge/clips/:id` | 详情（含关联 Task48 文档元数据、私人笔记、标注、版本数） |
| `GET` | `/api/knowledge/clips/:id/versions` | 同 URL 全部活跃版本链 |
| `PATCH` | `/api/knowledge/clips/:id` | 乐观锁（必传 `expected_revision`）更新标题、标签、分类、收藏、归档、阅读进度（0–100）及 `last_chunk_id` |
| `DELETE` / `POST` | `/api/knowledge/clips/:id` (`/delete`) | 删除剪藏并写入同步墓碑；可选 `delete_document: true` 同步删除 Task48 原文 |
| `GET` | `/api/knowledge/clips/:id/export?format=json\|md` | 导出剪藏元数据、选区摘要、笔记与标注 |
| `GET` | `/api/knowledge/clips/search?q=&tag=&category=&favorite=&archived=` | 复用 Task48 FTS5 + 标签/分类/收藏/归档/笔记联合搜索 |
| `POST` | `/api/knowledge/clips/:id/annotations` | 新增高亮/批注 |
| `PATCH` | `/api/knowledge/clips/:id/annotations/:annId` | 乐观锁（必传 `expected_revision`）修改批注 |
| `DELETE` / `POST` | `/api/knowledge/clips/:id/annotations/:annId` (`/delete`) | 删除批注并写入墓碑 |
| `POST` | `/api/knowledge/clip-note` | 兼容现有 `0084` 私人笔记同步，同时写入 `task83_clip_sync_changes` |
| `GET` | `/api/knowledge/clips/sync?since=&limit=` | 增量同步拉取（游标落后返回变更与墓碑；游标超前返回 `409 sync_cursor_ahead`） |
| `POST` | `/api/knowledge/clips/sync` | 离线修改批量安全重放（单批最多 50 条；支持 `note.upsert`、`clip.meta`、`clip.delete`、`annotation.upsert`、`annotation.delete`；逐项幂等 + 冲突返回服务端当前态） |

---

## 3. Task83-B 接口与状态机（财务导入与截图识别）

### 3.1 批次状态机

- `task83b_import_batches.status`：`preview` → `committed` | `partial` | `cancelled`；`committed` / `partial` → `undone`（支持单行或整批撤销）
- **确认前绝不写入正式账本**：`POST /batches`、`PATCH /rows/:rowIndex`、`POST /classify-ai` 仅操作暂存表 `task83b_import_*`。
- **复用 Task16**：`POST /batches/:id/commit` 仅将 `confirm: true`、`validation_status='valid'`、`selected=true`、非 `confirmed_duplicate` 的记录写入 `task16_finance_transactions`（`import_source_key = batch_id`），递增 `task16_finance_user_versions` 并写入 `task16_finance_changes`。
- **撤销保护**：`POST /batches/:id/undo` 仅软删除 `import_source_key = batch_id` 的本批次记录，**绝不删除历史非本批次记录**。

### 3.2 重复判断语义

- `confirmed_duplicate`：命中同一账户下可验证来源订单 ID（`bill_<sha256([user_id, source_key])>`）或先前已提交批次相同 `source_key_hash`。默认不勾选，提交时跳过。
- `suspected_duplicate`：无匹配来源订单 ID，但在时间窗（±5 分钟同金额方向，或 ±24 小时同规范化商户+金额方向）内存在相似账目，附 `similarity_score` 和 `dedup_reason`。**默认不勾选**，必须人工确认后才入账；绝不自动合并或删除。
- `independent`：无匹配。默认勾选。

### 3.3 接口清单

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `GET` | `/api/finance/imports/capabilities` | 能力开关（诚实返回 `vision.enabled` 与 `vision.reason`、`ai_classify_enabled`、限额、保护期状态） |
| `GET` | `/api/finance/imports/batches` | 导入批次历史列表 |
| `POST` | `/api/finance/imports/batches` | 创建预览批次（保留浏览器本地 CSV 解析，提交结构化候选行，幂等 `idempotency_key`，上限 500 行） |
| `GET` | `/api/finance/imports/batches/:id` | 查询批次与逐行状态（支持 `filter=suspected\|invalid\|duplicate\|failed` 及丢失回执恢复） |
| `PATCH` | `/api/finance/imports/batches/:id/rows/:rowIndex` | 乐观锁（必传 `expected_revision`）单行修复、改分类、勾选/取消、可选 `save_rule: true` 存为用户规则 |
| `POST` | `/api/finance/imports/batches/:id/commit` | 必须 `confirm: true` + `operation_id`；支持 `retry_failed: true` 仅重试失败项 |
| `POST` | `/api/finance/imports/batches/:id/cancel` | 取消未提交的预览批次 |
| `POST` | `/api/finance/imports/batches/:id/undo` | 必须 `confirm: true`；支持可选 `row_indices` 单行撤销或整批撤销 |
| `POST` | `/api/finance/imports/batches/:id/classify-ai` | 必须 `confirm: true`；严格复用 Task70 `metered()` 仅对未分类项建议（上限 25 行），结果须人工确认 |
| `GET` | `/api/finance/imports/batches/:id/export?format=json\|csv` | 导出批次（CSV 强制公式注入中和 `'`） |
| `GET` | `/api/finance/imports/rules` | 查询本账户商户规范化与分类规则 |
| `POST` | `/api/finance/imports/rules` | 新建/更新规则（`match_type`: `exact\|prefix\|contains`） |
| `PATCH` | `/api/finance/imports/rules/:id` | 修改规则 |
| `DELETE` | `/api/finance/imports/rules/:id` | 删除规则 |
| `GET` | `/api/finance/imports/rules/suggestions` | 基于本人账本的商户归并建议 |
| `POST` | `/api/finance/ai/receipt` | 截图识别（支持 JPEG/PNG 严格校验，私有按用户缓存，返回 `confidence`、`unrecognized_fields`、`warnings` 与重复提示；当前默认关闭） |
| `GET` | `/api/finance/ai/receipt/status?key=` | 查询识别任务状态（复用 Task70 `task70_ai`） |
| `POST` | `/api/finance/ai/receipt/recover` | 复用 Task70 `recoverAi` 恢复未知结果（绝不盲目重派供应商） |

---

## 4. 错误码与三语推荐提示

| HTTP | `code` | zh-CN | en | ja |
| --- | --- | --- | --- | --- |
| 400 | `clip_idempotency_key_required` | 请重试提交以生成有效请求标识。 | Please retry with a valid request ID. | 有効なリクエスト ID で再試行してください。 |
| 400 | `clip_url_invalid` | 仅支持不含凭据的 HTTP(S) 链接。 | Only HTTP(S) links without credentials are allowed. | 認証情報を含まない HTTP(S) リンクのみ対応します。 |
| 409 | `clip_idempotency_conflict` | 同一请求标识对应了不同内容。 | This request ID was used for different content. | 同じリクエスト ID が別の内容に使用されています。 |
| 409 | `clip_version_conflict` | 剪藏已在其他设备更新，请刷新核对。 | This clip was updated on another device. Refresh to compare. | 別の端末で更新されました。再読み込みして確認してください。 |
| 409 | `clip_annotation_conflict` | 标注已在其他设备更新，请刷新核对。 | This highlight was updated on another device. | 注釈が別の端末で更新されました。 |
| 409 | `sync_cursor_ahead` | 同步游标领先服务端，请重新拉取。 | Sync cursor is ahead of server. Pull again. | 同期カーソルがサーバーより進んでいます。再取得してください。 |
| 400 | `confirmation_required` | 请先明确确认后再执行此操作。 | Please confirm explicitly before continuing. | 続行する前に明示的に確認してください。 |
| 409 | `import_version_conflict` | 批次已在其他设备更新，请刷新后重试。 | This batch changed on another device. Refresh and retry. | バッチが別の端末で更新されました。再読み込みしてください。 |
| 400 | `formula_injection_blocked` | 检测到不安全的公式字符，请修改后再确认。 | Unsafe formula characters detected. Edit before confirming. | 安全でない数式文字が含まれています。修正してください。 |
| 400 | `category_direction_mismatch` | 所选分类与收支方向不匹配。 | Category does not match transaction direction. | カテゴリが入出金区分と一致しません。 |
| 403 | `storage_protected` | 容量超限保护期内，仅支持读取、导出、取消和删除。 | Over storage limit. Only read, export, cancel and delete are allowed. | 容量超過の保護期間中は閲覧・書出・取消・削除のみ可能です。 |
| 422 | `receipt_invalid` | 截图格式或识别结果无效，未写入账本。 | Invalid screenshot or result. No entry was booked. | 画像または認識結果が無効です。記帳されていません。 |
| 503 | `receipt_disabled` | 截图识别暂未启用。 | Receipt recognition is currently unavailable. | 画像認識は現在利用できません。 |
| 503 | `ai_classify_disabled` | 付费 AI 分类暂未启用，已优先使用免费规则。 | Paid AI categorization is unavailable. Free rules are active. | 有料 AI 分類は無効です。無料ルールを優先しています。 |

---

## 5. 迁移与回滚顺序

1. **升级顺序**：确认 `0084_task83_clip_notes.sql`（以及 `0093` Task81、`0094` Task82）已应用 → 应用 `0095_task83_import_completion.sql` → 部署代码（保持 `TASK83_CLIP` / `TASK83_NOTES` / `TASK83B_IMPORT` 按需开启，`TASK83B_VISION_REVIEWED` 保持关闭）。
2. **回滚策略**：关闭环境变量 `TASK83_CLIP`、`TASK83_NOTES`、`TASK83B_IMPORT` 即可即时停用全部新入口，存量 Task48 文档与 Task16 账本记录保留不受影响；无需执行破坏性 `DROP TABLE`。

---

## 6. 交由 Codex 接入的前端事项（本轮未标为用户端已验收）

1. Task83-A：在 `js/knowledge/clip.js` 接入 `/api/knowledge/clips` 意图创建、绑定、版本链展示、标签/分类/收藏/归档/阅读进度、标注高亮、离线队列重放与冲突合并弹窗、导出下载及删除确认。
2. Task83-A：离线冷启动加密容器与系统分享菜单（Android/iOS PWA 实机）。
3. Task83-B：在 `js/finance/bill-dialog.js` 与 `js/finance/bill-import.js` 接入 `/api/finance/imports/batches` 预览暂存、单行修复与 `save_rule`、疑似重复人工复核筛选、显式确认提交与 `retry_failed`、历史批次列表与单行/整批撤销。
4. Task83-B：接入规则管理、商户归并建议、`GET /capabilities` 能力开关展示、付费 AI 分类报价与确认流程。
5. 三语 UI 文案与视觉/响应式/动效验收。
6. 联合发布时统一重算 `sw.js` 静态资源完整性哈希。

## 联合集成增补

- 沿用网页账本的钱币能力头。批次创建时 selected=false 保留本地取消选择，疑似重复只能逐行确认。批次与明细原子暂存。暂存中断使用原幂等键，收到已存在的预览时重新展示，不自动入账。
- 提交通过数据库版本检查进入 committing。单次最多处理 40 笔，more=true 时必须携带同一个 operation_id 继续。回执遗失后从历史重新拉取，committing 状态只允许沿用批次记录的操作号。partial 经明确确认后仅重试 failed 行。撤销按不超过 40 个行号分段，来源不符或入账后修改过的交易保留。传入空行号集合会明确拒绝。
- 分类仍使用 classify-ai。先传 quote_only=true 和 expected_revision 只询价。正式请求须提供原批次版本、模型、授权版本、最高金额、行号、操作键及确认。派发前重新检查授权和保护状态。建议只更新 suggested_category_id。截图回执恢复只接受 key，不接受客户端提供的供应商费用证明。
- 剪藏在 Task48 初始化上传后登记意图，上传完成后绑定。失联可从云端列表核对并恢复匹配原件或取消未完成项。已明确保存的离线修改在当前登录标签内排队，下次联网按原操作号重放。冷启动副本保持独立口令与只读，不承诺离线实时撤权。保护期保留导出、撤销和清理入口。
- 验证入口包括 qa/task83/routes.test.mjs、qa/task83/backend-completion.test.mjs、qa/task83/protection.mjs、qa/task83a/browser.mjs、qa/task83a/share.mjs 和 qa/task83b-browser.mjs。模拟 AI 回执不构成供应商生产授权。
