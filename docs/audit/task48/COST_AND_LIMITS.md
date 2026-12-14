# Task 48 Cost Modeling, Quotas & Service Limits

## 1. Authoritative Tiered Knowledge Base Capacity Matrix

Strictly enforced on the server via `resolveKnowledgeQuotas` (`functions/_lib/task48-knowledge-service.mjs`) backed by `task48_quota_config` (`0065`) and authoritative Task 13 memberships/roles (`task13_user_memberships`, `all_features_access`, `is_lifetime`, `role`):

| Quota Dimension | Free / Specialist Plans (`finance_monthly`, `notification_archive_access`, `tools_monthly`, `dual_language_monthly`, `trial_single_language`) | Full & Permanent Members (`all_features_access` / `all_access_*` / active lifetime plans) | Administrators (`admin` / `super_admin`) | Dynamic Admin Override (`POST /api/admin/knowledge/quotas`) |
| --- | ---: | ---: | ---: | --- |
| **Total Storage Capacity** | **500 MiB** (`524,288,000 B`) | **5 GiB** (`5,368,709,120 B`) | **20 GiB** (`21,474,836,480 B`) | Configurable `1 MiB – 100 GiB` |
| **Maximum Document Count** | **100** | **1,000** | **5,000** | Configurable `1 – 50,000` |
| **Max Single File Size** | **50 MiB** (`52,428,800 B`) | **100 MiB** (`104,857,600 B`) | **200 MiB** (`209,715,200 B`) | Configurable `1 KB – 500 MiB` (`<= total`) |
| **Max PDF Page Count** | **500** pages | **1,000** pages | **2,000** pages | Configurable `1 – 10,000` |

## 2. Strict Isolation Between Storage, Embedding, RAG & File Transfer Quotas

1. **Storage Quota vs File Transfer Quota**: Task 48 knowledge shares & upload reservations (`task48_knowledge_upload_reservations`, `task48_knowledge_documents`) are excluded from Task 22 `transferBytesSql` and `quotaBytes`, ensuring `500 MiB / 5 GiB / 20 GiB` knowledge libraries neither consume nor are blocked by Task 22 File Transfer quotas (`500 MB / 2 GB / 5 GB`).
2. **Storage Quota vs AI Embedding Quota**: Uploading and full-text FTS5 indexing never consume `embed_chunks`, and reaching the daily embedding chunk limit (`400` standard / `1,500` privileged chunks/day) marks remaining vector chunks `'deferred'`/`'partial'` while allowing **100% of FTS5 full-text indexing to succeed**.
3. **AI Embedding Quota vs RAG Q&A Quota**: Metered in separate columns (`embed_calls`, `embed_chunks` vs `rag_calls`, `input_tokens`, `output_tokens`) within `task48_knowledge_ai_budgets` with separate daily caps (`400`/`1,500` chunks vs `30`/`80` Q&A calls/day) and hard token ceilings (`3,600` max input, `680` max output tokens per turn).

## 3. Authorized Workers AI Models & Pricing Basis (`functions/_lib/task32-model.mjs`)

| Role | Model Identifier | Pricing Basis (`USD / 1M tokens`) | Estimated Neurons / Call | Version Tag |
| --- | --- | --- | --- | --- |
| **Multilingual Embedding** | `@cf/baai/bge-m3` | `$0.012` input / `$0.000` output | `2.5` neurons/call | `bge-m3-v1` (1024-dim cosine) |
| **Grounded RAG Generation** | `@cf/mistralai/mistral-small-3.1-24b-instruct` | `$0.351` input / `$0.555` output | `22.0` neurons/call | Strict JSON schema output |

*Note*: Cloudflare Workers AI includes a `10,000` free-tier daily neuron allowance (`PRICING_CATALOG.services.workers_ai.free_tier_daily_neurons`). No membership price rules were modified and no new paid plans or third-party AI vendors were added.

## 4. Platform Limits & Engineering Cost Safeguards

- **Cloudflare Workers RAM / CPU Protection**: Large uploads use `16 MiB` R2 multipart slicing (`PART_SIZE_BYTES`); large TXT/MD/PDF files stream via R2 `range` reads in `192 KiB` / `25`-page resumable batches (`/index-step`), preventing isolate OOM and single-request timeouts without imposing artificial `800k` char or `400`-chunk cutoffs.
- **D1 Batch Write Optimization**: `insertParsedChunksBatch` packs `7` chunk rows (`91` bound params) and `16` FTS rows (`80` params) per `INSERT`, staying safely within D1's `100`-param query bound while minimizing D1 write operations per large document.
- **Content-Hash Embedding Reuse & Kill Switch**: Unchanged chunk SHA-256 hashes skip duplicate `@cf/baai/bge-m3` calls; `TASK48_RAG_KILL_SWITCH="true"` disables Workers AI spend in seconds while preserving full-text search.
