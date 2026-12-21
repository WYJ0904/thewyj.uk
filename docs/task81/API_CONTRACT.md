# Task81 — AI 听读、口语训练与语音评估后端 API 合同与交接文档

## 1. 交付范围与边界

- **分支**: `antigravity/task81-listening-speaking`（基于 `origin/main` `aa915968`）
- **新增迁移**: `cloudflare/migrations/0090_task81_listening_speaking.sql`（保留 `0087` Task74 已执行、`0088` Task78 候选、`0089` Task80 候选编号不冲突）
- **新增后端模块**:
  - `functions/_lib/task81-audio.mjs` — 音频魔数/容器校验、WAV 精确时长解析、逐句/段落拆分（含 UTF-16 偏移与 240 码点 TTS 上限）、基于真实转写的文本对齐（漏读/替换/插入/重复/语速）及英日定向建议
  - `functions/_lib/task81-speech-providers.mjs` — 真实供应商能力探测（Azure F0 免费 TTS 保留、STT 与声学发音评估严格分离）、诚实评分构造、Azure Short Audio REST 适配器（默认未启用付费）
  - `functions/_lib/task81-service.mjs` — 核心领域服务（来源解析、会话与跨设备进度、授权管理、录音状态机、Task22/71/72 私有存储集成、账户隔离缓存、Task70 统一计费 AI 辅导、Task26/82 聚合数据接口、Task30 清理接口）
  - `functions/_lib/task81-api.mjs` — `/api/listening/*` 路由处理器（Task12 鉴权、Origin CSRF、限流、`Cache-Control: private, no-store`、大小限制、统一错误码）
- **最小改动接入点**:
  - `functions/api/[[path]].js` — 挂载 `handleTask81Request`
  - `functions/_lib/task30-privacy-catalog.mjs` / `functions/_lib/task30-privacy-service.mjs` — 接入 `learning` 分类统计、`learning_ai_explanation` 撤权清缓存、`eraseLearningCategory` 与账户注销级联清理（含 Task22 私有录音分享吊销）
  - `functions/_lib/task81.mjs` — 保持 `withListening(account, env)` 原有返回结构 100% 兼容
- **不涉及**: 前端 UI/CSS/播放器重写、Android 原生改动、生产数据库变更、Azure S1 升级、已暂缓的 Azure 到期专项、GPT 赠额现金补足、Task82 开发。

## 2. 开关、权限与会员矩阵

### 环境变量开关

| 变量 | 默认 | 作用 |
| --- | --- | --- |
| `TASK81_SHADOWING` | 未开启（关闭） | 必须设为 `"1"` 才开放 `/api/listening/*` 与前端入口 |
| `TASK81_CLOUD_SAVE` | 未开启（关闭） | 设为 `"1"` 且同时满足 `TASK72_STORAGE="1"` 与 `task71_control.enabled=1` 才允许私密云保存 |
| `TASK70_AI_ENABLED` | `"false"` | 启用统一 AI 与 Task70 额度/计费 |
| `TASK70_PAID_ENABLED` | `"false"` | 启用非基础付费模型/语音 |
| `TASK70_SPEECH_PHASE` | 未设置 | `"existing-f0"` 保留现有 `eastasia` Azure F0 免费 TTS 路径（受原有 20 次/分限流保护） |
| `TASK81_STT_PROVIDER` | `"none"` | 显式启用 STT（`"azure"` 或 `"workers_ai"`）；默认诚实返回 `unavailable` |
| `TASK81_ASSESSMENT_PROVIDER` | `"none"` | 显式启用声学发音评估（`"azure"`）；默认诚实返回 `unavailable` / `unsupported` |

### 权限与会员矩阵

| 能力 | 未登录 | 无对应语言权益 | 有 EN/JA 权益（普通） | 有 EN/JA 权益（付费会员） | 管理员 |
| --- | --- | --- | --- | --- | --- |
| 听读会话、进度、历史、Task26 汇总 | 401 | 403 `entitlement_required` | 免费 | 免费 | 免费 |
| Azure F0 云朗读（`/api/tts`） | 401 | 复用原 TTS 鉴权 | `existing-f0` 免费限流 | `existing-f0` 免费限流 | `existing-f0` 免费限流 |
| STT 语音转文字 | 401 | 403 | 需授权 `external_speech_stt`；无核价/供应商时返回 `unavailable` | 同左 | 同左 |
| 声学发音评分 | 401 | 403 | 需授权 `pronunciation_assessment`；普通 STT 不得冒充，缺能力返回 `unsupported`/`unavailable` | 同左 | 同左 |
| AI 口语辅导（Task70 `learning`） | 401 | 403 | 走 Task70 统一额度；超额按 ×2 | 走 Task70 统一额度；超额按 ×1.6 | 钱包豁免，照记用量与技术限额 |
| 录音私密云保存 | 401 | 403 | 需 `cloud_recording_save` 授权 + Task71 容量 + Task72 非超额保护 | 同左（按更高基础容量） | 仍受 8 个并发上传槽限制 |

## 3. API 合同（全部前缀 `/api/listening`，私有 `private, no-store`）

所有写请求须携带同源 `Origin`（浏览器自动附带）和 Task12 会话；除特别说明外均为 `application/json`。

### 3.1 能力与报价

- `GET /api/listening/capabilities?language=english|japanese`
  - 返回 `entitled`, `feature_enabled`, `cloud_save`（含 `storage_summary`, `storage_protected`）, `limits`, `providers`（区分 `tts` / `stt` / `pronunciation_assessment` / `text_alignment` / `ai_coaching`）, `consents`, `billing`, `membership_matrix`。
- `POST /api/listening/quote`
  - 请求: `{ language, action: "listening_progress"|"text_alignment"|"tts"|"stt"|"pronunciation_assessment"|"ai_coaching", text? }`
  - 响应: `{ ok, action, language, billable, billing_mode, estimated_micros, currency: "CNY", multiplier, paid_member, requires_confirmation, reason }`
  - 核价缺失时绝不返回伪造价格，固定返回 `billing_mode: "unavailable" | "blocked"`, `estimated_micros: null`, `reason: "price_unverified" | "provider_not_configured"`。

### 3.2 授权管理（Privacy Consent）

- `GET /api/listening/consents`
- `POST /api/listening/consents`
  - 请求: `{ scope: "cloud_recording_save"|"external_speech_stt"|"pronunciation_assessment", granted: boolean }`
  - 撤回 `cloud_recording_save`：立即停止新保存，吊销该用户名下 Task81 关联的 Task22 私有分享与下载授权，将 `storage_mode` 置为 `deleted`。
  - 撤回 `external_speech_stt` 或 `pronunciation_assessment`：立即清空该用户名下 `task81_assessment_cache`。

### 3.3 听读/跟读会话与跨设备进度

- `POST /api/listening/sessions`
  - 请求: `{ language, mode: "listening"|"shadowing"|"free_speaking", source_type: "course_lesson"|"word"|"example"|"article"|"knowledge_doc"|"free_text", source_id?, source_chunk_id?, script_text?, title?, audio_origin?, audio_url?, playback_rate?, loop_mode?, blind_mode? }`
  - 音频来源诚实规则：`recorded_original` 必须具备真实合法 `https://` 音轨，否则强制降级为 `audio_origin: "none"`, `audio_playable: false`, `audio_meta.downgraded_from: "recorded_original"`。仅当云端 TTS 可用时标为 `synthesized_tts`。
  - `knowledge_doc` 严格校验 `user_id = currentUser`、`status = 'indexed'`、`deleted_at IS NULL`。
  - `course_lesson` 严格校验课程处于 `active` 且语言一致。
  - 返回 `segments[]` 包含 `index`, `paragraph_index`, `start_offset`, `end_offset`, `text`, `code_points`（≤240）, `source_locator`, `audio_origin`, `audio_playable`。
- `GET /api/listening/sessions?language=&status=&limit=&offset=`
- `GET /api/listening/sessions/:id`
- `POST /api/listening/sessions/:id/progress`（支持 `X-Idempotency-Key`）
  - 请求: `{ current_segment_index?, position_ms?, playback_rate?, loop_mode?, blind_mode?, duration_ms?, completed_segment?, completed_session?, status?, expected_revision?, idempotency_key? }`
  - 跨设备并发保护：`expected_revision` 与数据库不一致时返回 `409 revision_conflict` 与 `details.current_revision`。
  - 重复 `X-Idempotency-Key` 返回 `200 { replayed: true, session }`，不重复累加时长。
- `DELETE /api/listening/sessions/:id`

### 3.4 录音提交、任务状态机与评估

#### 状态机

```mermaid
stateDiagram-v2
  [*] --> uploaded
  uploaded --> validated: 格式/头/大小/时长校验通过
  validated --> completed: 仅保存/本地记录
  validated --> cancelled: 取消信号
  validated --> partial_unavailable: 缺授权/缺供应商/缺核价(无虚假评分)
  validated --> queued: 进入识别队列
  queued --> transcribing
  transcribing --> assessing: 具备声学评估能力
  transcribing --> completed: 仅 STT 完成(声学标 unsupported)
  assessing --> completed: 声学+STT 完成
  transcribing --> partial_unavailable: STT 成功但声学不支持
  transcribing --> failed: 超时/供应商明确拒绝
  transcribing --> cancelled: AbortSignal/cancel
  transcribing --> review_required: 派发后异常/结算不明
  completed --> deleted: 用户主动删除/撤权/注销
  partial_unavailable --> deleted
  failed --> deleted
  cancelled --> deleted
  review_required --> deleted
```

- `POST /api/listening/attempts`
  - 必须携带 `X-Idempotency-Key`（8–128 字符）；相同键但不同请求指纹返回 `409 idempotency_conflict`。
  - 支持两种请求体：
    1. `application/json`: `{ language, practice_mode: "word"|"sentence"|"paragraph"|"free_speaking", source_type?, source_id?, source_chunk_id?, session_id?, segment_index?, target_text?, audio_base64?, transfer_share_id?, transfer_file_id?, mime_type?, duration_ms?, cloud_save_consent?, storage_action?: "ephemeral"|"save", request_stt?, request_assessment?, billing_confirmed? }`
    2. 二进制音频流（`audio/wav`, `audio/webm`, `audio/ogg`, `audio/mp4`, `audio/mpeg`），元数据经 query/header 传入（`X-Task81-Language`, `X-Task81-Mode`, `X-Task81-Target-Text`, `X-Task81-Cloud-Save-Consent`, `X-Task81-Billing-Confirmed`, `duration_ms`, `storage_action`, `request_stt`, `request_assessment`）。
  - **默认不保存原始录音**（`storage_mode: "ephemeral"`, `audio_persisted: false`）。
  - **云端保存**：仅当 `cloud_save_consent=true` 且用户已授予 `cloud_recording_save` 时，原子写入 **Task22 私有分享**（`access_scope='private'`, 7 天过期），复用 Task71 `admitSql` 计入 `task71_inventory` 并受 Task72 `protectedStorage` 超额保护限制。
  - **诚实评分结构 (`assessment.scores`)**：
    - `pronunciation_accuracy`, `fluency_acoustic`, `completeness_acoustic`, `prosody`: 无真实声学供应商时返回 `{ status: "unsupported"|"unavailable", value: null, source: "none", reason }`。
    - `text_completeness`: `{ status: "supported", value, source: "text_alignment", note }`（仅文本对齐比例，绝非声学发音分）。
    - `speech_rate`: `{ status: "supported", value, unit: "words_per_min"|"chars_per_min", source: "transcript_duration_estimate" }`。
- `GET /api/listening/attempts?language=&practice_mode=&source_type=&source_id=&limit=&offset=`
- `GET /api/listening/attempts/:id`
- `GET /api/listening/attempts/compare?base=:id1&current=:id2`
- `POST /api/listening/attempts/:id/cancel`
- `POST /api/listening/attempts/:id/reconcile` — 仅按原 `operation_id` 查询 Task70 `recoverAi`，**禁止自动重新派发外部请求**
- `POST /api/listening/attempts/:id/coaching` — 走 Task70 `learning` 统一计费与账户隔离缓存；需已有真实转写或声学结果
- `DELETE /api/listening/attempts/:id/recording` — 仅删除云端录音（吊销 Task22 私有分享、释放 Task71 容量、清缓存），保留训练元数据
- `DELETE /api/listening/attempts/:id` — 删除整条训练记录、云端录音及对应评估缓存

### 3.5 学习汇总与 Task82 诊断接入合同

- `GET /api/listening/summary?language=english|japanese&days=30&source_id=&skill=`
  - 返回 `schema_version: "task81.summary.v1"`，含 `listening`、`speaking`（严格区分 `text_completeness` 与 `verified_acoustic_avg`）、`breakdowns`（`by_date`, `by_source`, `by_training_type`）、`weak_items`（`tokens`, `sentences`）及只读 `task26_mastery`。
  - **绝对不修改 `task26_learning_events` 或 `task26_mastery_states`**。
- `GET /api/listening/diagnosis-feed?language=english|japanese&days=30`
  - 返回标准化只读合同 `contract: "task81-to-task82.v1"`, `graded_mastery_mutated: false`, `metrics`, `weak_tokens`, `weak_sentences`, `task26_ref`。

## 4. 错误码清单

| HTTP | code | 含义与恢复建议 |
| --- | --- | --- |
| 400 | `audio_empty` / `audio_invalid_format` / `audio_unsupported_format` / `audio_mime_mismatch` / `audio_duration_exceeded` | 录音校验失败；客户端提示重新录制（≤60s、受支持容器） |
| 400 | `idempotency_key_required` / `target_text_required` / `source_language_mismatch` | 请求参数缺失或不合法 |
| 401 | `authentication_required` | 未登录或会话失效 |
| 402 | `billing_confirmation_required` / `coaching_rejected` | 需用户确认收费报价或钱包/个人额度不足 |
| 403 | `task81_disabled` / `entitlement_required` / `cloud_save_consent_required` / `origin_mismatch` | 功能未开启、缺语言权益、缺隐私授权或 CSRF 拒绝 |
| 404 | `session_not_found` / `attempt_not_found` / `source_not_found` / `recording_file_not_found` | 不存在或属于其他账户 |
| 409 | `revision_conflict` / `idempotency_conflict` / `storage_over_quota_protected` / `storage_quota_exceeded` / `attempt_already_terminal` / `price_unverified` / `model_unavailable` | 并发冲突、超额保护或未核价拒绝无保障计费 |
| 410 | `source_deleted` | 关联的知识库文档已删除 |
| 413 | `audio_too_large` / `script_too_long` / `recording_too_large_for_direct_save` | 文件/文本超限 |
| 502 | `coaching_review_required` | Task70 派发后结算状态不明，必须走 `/reconcile` 人工/只读核查 |

## 5. 隐私与生命周期联动

- **Task48 来源删除**：`0090` 触发器 `task81_mark_doc_deleted` 自动将关联会话置 `source_deleted=1`、清空原文与分段、置 `audio_playable=0`、清空对应 `task81_assessment_cache` 与未删除记录的 `target_text`/`transcript_text`/`diff_json`。
- **Task30 隐私中心**：`learning` 分类统计新增 `listening_speaking`；撤回 `learning_ai_explanation` 清空 `task81_assessment_cache`；执行 `learning` 清理或账户注销会调用 `eraseTask81UserData` 吊销关联 Task22 私有录音分享并删除全部 `task81_*` 记录。
- **账户软删除**：`0090` 触发器 `task81_clear_cache_on_user_delete` 立即清空评估缓存并撤回全部 Task81 授权。

## 6. Codex 前端接入要点

1. 先调用 `GET /api/listening/capabilities?language=...` 渲染真实可用功能与收费提示；若 `stt.available === false` 或 `pronunciation_assessment.available === false`，明确提示“暂不支持/不可用”，禁止显示模拟分数。
2. 沿用现有播放器与 `js/language/listening.js` 暂停、续播、单句循环逻辑，新增会话创建与 `POST /sessions/:id/progress`（携 `expected_revision` 与 `X-Idempotency-Key`）即可获得跨设备续播。
3. 录音默认不上传云端；用户明确勾选保存后先调用 `POST /consents { scope: "cloud_recording_save", granted: true }`，再提交 `storage_action: "save"` 或绑定已有 Task22 私有快传文件。
4. 收费操作（AI 辅导或未来已核价语音评估）前必须先调 `POST /quote`，展示报价并由用户确认后再传 `billing_confirmed: true`。
5. 遇 `409 revision_conflict` 刷新会话；遇 `502 coaching_review_required` 禁止自动重试，提示稍后调用 `/reconcile`。

## 7. 实现与验证状态区分

| 项 | 状态 |
| --- | --- |
| 0090 迁移、来源解析、会话/跨设备进度、音频校验、对齐 diff、隐私授权/撤权/删除、Task71/72 存储、Task26/82 只读汇总 | **已实现 + 隔离 D1/R2 模拟验证** |
| Azure F0 免费 TTS 能力探测与报价区分 | **已实现 + 本地模拟验证（未改动线上 F0 密钥）** |
| Task70 AI 辅导统一计费、缓存复用、状态恢复 | **已实现 + 本地模拟 Workers AI 验证** |
| 真实 Azure STT / Azure 发音评估 / Workers AI Whisper 线上调用 | **未配置/待核价（诚实返回 `unavailable`/`unsupported`）** |
| 真实麦克风、真机、Hosted Preview、生产数据库迁移与放量 | **待生产启用 / 未验证** |
| 迁移清单 | `cloudflare/migrations/0090_task81_listening_speaking.sql`（未对远端/生产执行） |
