# Task82 学习诊断与个性化补弱 — API 与前端接入合同

> 状态：后端已在独立分支 `antigravity/task82-diagnosis-completion` 实现并完成隔离 D1/Miniflare 与模拟 AI/钱包验证；未开启生产开关、未执行远端迁移、未修改 UI/CSS/前端交互/动效或 Android 原生代码。Codex 可据此文档直接完成前端接入与正式交付。

## 1. 通用约定与开关

- **基础路径**：`/api/learning/diagnosis`（既有兼容接口完整保留）及 `/api/learning/diagnosis/*`（V7.0 完整 REST 接口）。
- **鉴权与同源**：全部接口要求 Task12 有效会话；所有写操作（`POST`/`PATCH`/`DELETE`）严格校验 `Origin === url.origin` 与 `task11CloudWrites`。
- **响应头**：`Cache-Control: private, no-store`；导出接口额外返回 `X-Content-Type-Options: nosniff` 与 `Content-Disposition: attachment`。
- **限流**：
  - 既有 `/api/learning/diagnosis`：读 90/min、写 8/min。
  - 扩展 `/api/learning/diagnosis/*`：读 120/min、写 30/min（按 `user_id` 维度 D1 限流）。
- **数据库迁移**：在 `0082_learning_diagnosis.sql` 与 `0085_task82_actions.sql` 之后应用 `0092_task82_diagnosis_completion.sql`（已避开 `origin/main` 的 `0090_task72_interval_sources.sql` 与 PR #302/#303 的 `0091_v70_admin_backend_completion.sql`）。
- **功能开关与上线顺序**：
  1. 先执行 `0092_task82_diagnosis_completion.sql`（纯增量，不影响老表）。
  2. 确保基础依赖：`task12CloudAccounts`、`task25FeatureFlags`、`task11CloudReads`、`task11CloudWrites`、`task26AdaptiveLearning`，以及账户级 `adaptive_learning`、`mastery_score` 与对应语言权益（`language_english_access` / `language_japanese_access` / `language_all_access`）。
  3. 开启 `TASK82_DIAGNOSIS_ENABLED=true` 开放统一免费诊断、报告历史/导出/删除及补弱计划。
  4. 如需兼容旧版 `GET /api/learning/review` 的 `diagnosis_tasks` 队列，同时开启 `TASK82_ACTIONS_ENABLED=true` 与 `adaptive_review`。
  5. 如需付费/AI 报告生成，再按 Task70 合同开启 `TASK70_AI_ENABLED=true` 与（核价及授权通过后的）`TASK70_PAID_ENABLED=true`。
- **回滚**：关闭 `TASK82_DIAGNOSIS_ENABLED`（及 `TASK82_ACTIONS_ENABLED`）即可立即撤下新入口，保留所有表、历史报告与原账本。严禁手动清空 `task82_reports` 或 `task70_ai` 占位重扣。

## 2. 权限矩阵

| 角色 / 状态 | 免费统计 (`/overview`) | 报告列表/详情/比较/导出/删除 | AI 报价/生成 (`/quote`, `/generate`) | 补弱计划读写/采纳 |
| --- | :---: | :---: | :---: | :---: |
| 未登录 / 游客 | 401 | 401 | 401 | 401 |
| 无目标语言权益 | 403 `diagnosis_language_forbidden` | 403 | 403 | 403 |
| 有语言权益（免费/普通） | ✅ | ✅（仅本人+同语言） | ✅（基础模型免费额度内 / 付费按 2.0×） | ✅ |
| 付费会员 / 全功能 | ✅ | ✅ | ✅（按 1.6×，解锁对应会员模型） | ✅ |
| 管理员 | ✅ | ✅ | ✅（钱包豁免，仍受限额与核价约束） | ✅ |
| Task72 存储保护期 | ✅ | ✅（读/导出/删除/恢复保留） | 403 `storage_protected` | 读取/取消保留；新建计划 403 `storage_protected` |
| 跨账户访问他人资源 | — | 404（不泄漏存在性） | 404 `quote_not_found` | 404 `plan_not_found` |

## 3. 接口清单与数据结构

| 方法 | 路径 | 费用 | 核心参数 | 核心返回 |
| --- | --- | --- | --- | --- |
| `GET` | `/api/learning/diagnosis` | 免费 | `language`, `days?`, `skill?`, `before?`, `report?` | 既有兼容结构（保留不动） |
| `POST` | `/api/learning/diagnosis` | 兼容 | 既有 `adopt`/`remove`/legacy `generate` | 既有兼容结构（保留不动） |
| `GET` | `/api/learning/diagnosis/overview` | 免费 | `language`, `days?` (`1..366`), `from?`+`to?`, `skill?`, `target_level?` | `{ enabled, free_statistics:true, ai_enabled, paid_enabled, data_digest, diagnosis }` |
| `GET` | `/api/learning/diagnosis/retention` | 免费 | `language?` | `{ retention_days:365, storage_model, task72_storage_protected, allowed_in_protection, report_count }` |
| `POST` | `/api/learning/diagnosis/quote` | 免费 | `{ language, locale?, days?, from?, to?, skill?, target_level?, model? }` | `{ quote, data_digest, confidence }` |
| `POST` | `/api/learning/diagnosis/generate` | 计费 (`resource.v1`) | `{ language, quote_id, operation_id, confirm:true, locale?, compare_with? }` | `{ replayed, cache_hit, report }` |
| `GET` | `/api/learning/diagnosis/reports` | 免费 | `language`, `before?`, `limit?` (`1..50`), `status?` | `{ items[], more, next_before }` |
| `GET` | `/api/learning/diagnosis/reports/:id` | 免费 | 路径 `:id` | `{ report }`（含 `structured`、`snapshot`、`billing`、`revoked_sources`） |
| `DELETE` / `POST` | `/api/learning/diagnosis/reports/:id` (`/delete`) | 免费 | 路径 `:id` | `{ deleted:true, report_id }`（级联 meta/sources/actions，保留账本与已完成计划） |
| `GET` | `/api/learning/diagnosis/reports/:id/compare` | 免费 | `with?` | `{ report_id, compared_with, comparison }` |
| `GET` | `/api/learning/diagnosis/reports/:id/export` | 免费 | `format=json\|csv\|md` | 文件流（CSV 防公式注入，MD 缩进纯文本） |
| `POST` | `/api/learning/diagnosis/reports/:id/recover` | 免费 | 路径 `:id` | 通过 Task70 `recoverAi` 核对（绝不自动重派供应商） |
| `GET` | `/api/learning/diagnosis/plans` | 免费 | `language`, `status?`, `limit?` (`1..50`) | `{ plans[] }` |
| `POST` | `/api/learning/diagnosis/plans/preview` | 免费 | `{ language, report_id?, days?, target_level? }` | `{ preview }`（`requires_confirmation:true`） |
| `POST` | `/api/learning/diagnosis/plans` | 免费 | `{ language, confirm:true, operation_id, items[], report_id?, title?, target_level? }` | `{ replayed, deduplicated, plan }` |
| `GET` | `/api/learning/diagnosis/plans/:id` | 免费 | 路径 `:id` (`t82p_...`) | `{ plan }`（含 `items[]`、`progress`、`baseline_snapshot`） |
| `PATCH` | `/api/learning/diagnosis/plans/:id` | 免费 | `{ expected_revision, action, confirm?, title?, notes?, items?[] }` | `{ plan }` |
| `GET` | `/api/learning/diagnosis/plans/:id/compare` | 免费 | 路径 `:id` | `{ comparison }`（补弱前后指标对比） |

### 3.1 统一诊断 `diagnosis` 关键字段 (`task82.snapshot.v2`)

- `window`: `{ mode: "all"|"7d"|"30d"|"90d"|"custom_days"|"custom", days, from, to }`
- `activity`: `{ active_days, total_graded_attempts, total_graded_errors, overall_accuracy (null if 0), total_reviews, self_rated_samples, acoustic_samples, daily_goal, first, last }`
- `skills`: 固定六项 `vocabulary | grammar | reading | listening | speaking | writing`，每项含：
  - `status`: `"no_data" | "insufficient_samples" | "sufficient"`
  - `attempts`, `correct` (null when no_data), `errors` (null when no_data), `accuracy` (null when no_data), `reviews`
  - `acoustic_sample_count`, `acoustic_score` (null when no acoustic evidence)
  - `sources[]`, `evidence_kinds[]` (`"server_graded" | "self_rated" | "text_alignment" | "acoustic_assessment"`)
- `sources`: `{ task26, task49, vocabulary_sync, task80, task81, wrong_review }`
  - `task81.status` 在 PR #298 尚未迁移时诚实返回 `"module_not_migrated"`。
- `level_gap`: `{ status: "insufficient_data"|"current_level_unknown"|"target_not_set"|"uncomparable_levels"|"target_reached"|"gap_exists", current_level, target_level, gap_steps, reason }`
- `confidence`: `{ level: "none"|"low"|"medium"|"high", score, sample_count, distinct_days, active_sources, reasons[] }`
- `missing_data_reasons[]`: 明确列出数据不足原因，绝不将缺失数据当作 0 分。

## 4. 报价与确认流程 (`resource.v1`)

1. 前端调用 `GET /overview` 展示免费统计、各技能证据类型、置信度与缺失原因（不调用 AI）。
2. 用户点击“生成 AI 诊断报告”后，先调用 `POST /quote` 获取冻结报价（有效期 ≤ 15 分钟）：
   - `version`: `"resource.v1"`
   - `model`, `model_name`, `provider`, `is_basic_model`
   - `membership_tier`: `"free" | "paid_member" | "all_access"`
   - `multiplier_tenths`: `0` (管理员豁免) / `16` (会员 1.6×) / `20` (普通 2.0×)
   - `cache_hit`: `true` 表示命中本人隔离缓存（本次 0 供应商费用，不重复扣费）
   - `estimated_max_cost_micros`, `estimated_max_receivable_micros`, `estimated_free_covered_micros`, `estimated_paid_max_micros`
   - `can_proceed`, `blocked_reason` (`"PAID_DISABLED" | "AUTOMATIC_OFF" | "SPENDING_LIMIT" | null`)
   - `quota`: `{ weekly_limit, rolling_limit }`
3. 用户明确确认后，前端生成唯一 UUID `operation_id` 并携带 `confirm: true` 调用 `POST /generate`。
4. 若响应丢失或超时：使用相同 `operation_id` 重试可幂等取回原报告；若报告处于 `review`，引导用户调用 `POST /reports/:id/recover` 核对原账本，绝不自动重派供应商。

## 5. 状态机

### 5.1 报告状态机 (`task82_reports.status`)
- `processing` → `ready`（校验与结算成功）
- `processing` → `declined`（派发前明确失败且零扣费，可重新申请报价生成）
- `processing` → `review`（派发后异常、超 3 分钟未完成、输出未通过结构/幻觉校验或回执不明，禁止自动重试）

### 5.2 补弱计划状态机 (`task82_plans.status`)
- `active`（仅在用户 `confirm: true` 采纳预览后创建）
- `active` → `completed`（所有非删除/非跳过任务完成时自动流转，或显式 `action: "complete"`）
- `active` → `cancelled`（需 `confirm: true`）
- `active` → `rejected`（需 `confirm: true`）
- `plan_items.status`: `pending` | `in_progress` | `completed` | `skipped` | `source_deleted` | `access_revoked`
- 跨设备并发保护：`PATCH /plans/:id` 必传 `expected_revision`；版本过期返回 `409 plan_version_conflict` 并在响应顶层附带 `current_revision`（沿用 `apiError` 展平规范）。

## 6. 幂等键、保留期限与 Task71/72 边界

- **幂等键**：`operation_id`（或 `X-Idempotency-Key`），正则 `/^[A-Za-z0-9._:-]{8,96}$/`。
- **报告保留期**：默认 `365` 天（`expires_at` 返回毫秒时间戳）。
- **存储边界**：D1 学习诊断报告元信息与 JSON 不重复计入 Task71/72 共享文件容量配额（`storage_model: "d1_metadata_excluded_from_task71_shared_quota"`）。
- **源删除联动**：删除 Task48 文档时触发器自动将关联 `task82_report_sources` 标记 `revoked_at`、清空依赖缓存 `task82_ai_cache`、将未完成的文档闪卡补弱项标记 `source_deleted` 并清空 `source_ref_json`，同时保留历史诊断与已完成记录。

## 7. 错误码与三语推荐文案

| HTTP | `code` | 中文 (`zh-CN`) | English (`en`) | 日本語 (`ja`) |
| --- | --- | --- | --- | --- |
| 400 | `confirmation_required` | 请先确认后再执行此操作 | Please confirm before proceeding | 続行する前に確認してください |
| 400 | `operation_id_required` | 缺少有效的请求幂等标识 | Missing valid idempotency key | 有効な冪等キーがありません |
| 400 | `plan_revision_required` | 缺少计划版本号，请刷新后重试 | Plan revision required; please refresh | プランのバージョンが必要です。更新してください |
| 400 | `invalid_export_format` | 不支持的导出格式 | Unsupported export format | サポートされていない出力形式です |
| 400 | `plan_item_unavailable_or_unauthorized` | 所选补弱内容已失效或无权访问 | Selected remediation item is unavailable or unauthorized | 選択した補弱項目は無効または権限がありません |
| 403 | `diagnosis_language_forbidden` | 当前账户暂无该语言的学习权益 | Your account lacks entitlement for this language | この言語の学習権限がありません |
| 403 | `storage_protected` | 账户处于存储保护期，仍可读取、导出、删除和取消 | Storage protection active; read, export, delete, and cancel remain available | ストレージ保護期間中です。閲覧・出力・削除・取消は可能です |
| 403 | `model_membership_required` | 所选模型仅对付费会员开放 | Selected model requires a paid membership | 選択したモデルは有料会員限定です |
| 404 | `report_not_found` / `quote_not_found` / `plan_not_found` | 未找到对应记录或无权访问 | Record not found or access denied | 該当する記録が見つかりません |
| 409 | `insufficient_data_for_ai` | 当前时间范围内暂无服务端判分数据，无法生成 AI 报告 | No server-graded data in this window for AI analysis | この期間に採点済みデータがありません |
| 409 | `quote_expired` | 报价已过期，请重新获取报价 | Quote expired; please request a new quote | 見積りの有効期限が切れました。再取得してください |
| 409 | `plan_version_conflict` | 计划已在其他设备更新，请刷新后重试 | Plan was updated on another device; please refresh | 他の端末でプランが更新されました。再読込してください |
| 409 | `report_cursor_model_exists` | 该进度游标与模型已有不同筛选条件的报告 | A report already exists for this cursor and model | この進捗位置とモデルのレポートは既に存在します |
| 202 | `report_pending_review` | 报告生成结果待核对，不会自动重扣 | Report is pending verification; no automatic retry | レポートは確認待ちです（自動再課金なし） |
| 503 | `ai_disabled` / `model_unavailable` | AI 服务或所选模型暂不可用 | AI service or selected model is currently unavailable | AI サービスまたはモデルは現在利用できません |

### 7.1 三语关键 UI 标签建议

| Key | `zh-CN` | `en` | `ja` |
| --- | --- | --- | --- |
| `diag.noData` | 暂无数据（不计为零分） | No data yet (not counted as zero) | データなし（0点扱いしません） |
| `diag.evidence.graded` | 服务端判分 | Server-graded | サーバー採点 |
| `diag.evidence.self` | 自评/本地测验 | Self-rated / Local quiz | 自己評価・ローカル演習 |
| `diag.evidence.align` | 文本对齐（非声学评分） | Text alignment (non-acoustic) | テキスト照合（音響評価なし） |
| `diag.evidence.acoustic` | 真实声学评估 | Acoustic assessment | 音響発音評価 |
| `diag.cacheHit` | 命中本人缓存 · 0 费用 | Personal cache hit · No charge | 個人キャッシュ適用・追加課金なし |
| `diag.sourceDeleted` | 原文档已删除，已保留学习记录 | Source document deleted; history preserved | 元文書は削除済み（学習履歴は保持） |
| `diag.planPreviewNote` | 仅预览，需你确认后才会加入计划 | Preview only; requires your confirmation | プレビューのみ（確認後に追加） |
