# Task 48 Cost Modeling, Quotas & Service Limits

## 1. Authorized Workers AI Models & Pricing Basis (`functions/_lib/task32-model.mjs`)

Task 48 strictly reuses Cloudflare Workers AI (`env.AI`) with zero external paid SaaS APIs, adhering to Task 32 (`PRICING_CATALOG` in `task32-model.mjs`):

| Role | Model Identifier | Pricing Basis (`USD / 1M tokens`) | Estimated Neurons / Call | Version Tag |
| --- | --- | --- | --- | --- |
| **Multilingual Embedding** | `@cf/baai/bge-m3` | `$0.012` input / `$0.000` output | `2.5` neurons/call | `bge-m3-v1` (1024-dim cosine) |
| **Grounded RAG Generation** | `@cf/mistralai/mistral-small-3.1-24b-instruct` | `$0.351` input / `$0.555` output | `22.0` neurons/call | Strict JSON schema output |

*Note*: Cloudflare Workers AI provides a `10,000` free-tier daily neuron allowance (`PRICING_CATALOG.services.workers_ai.free_tier_daily_neurons`); `task32-service.mjs` aggregates Knowledge AI embedding and RAG counters cleanly from `task48_knowledge_ai_budgets` and `task48_knowledge_qa_messages` alongside Finance AI usage without altering legacy pricing or billing rules.

## 2. Observed Preview Usage & Telemetry (`aeris-task48-preview`)

Measured across synthetic acceptance runs on isolated Preview (`50bb8129.thewyj-task48-preview.pages.dev`, period `2026-12-14`):

- **RAG QA Messages (`task48_knowledge_qa_messages`, 8 real messages)**:
  - Prompt tokens: `2,811`
  - Completion tokens: `356`
  - Average server search latency: `510.6 ms`
  - Average server generation latency: `942.6 ms`
- **Embedding & Budget Totals (`task48_knowledge_ai_budgets`, 5 scoped rows)**:
  - Total embed chunks metered: `54` (`30` embed calls)
  - Total RAG calls metered: `10`
  - Total metered input tokens: `7,200` | output tokens: `712`
  - **Estimated Preview Token Cost (Catalog Rates)**: Under `\$0.004 USD` cumulative across all synthetic acceptance test runs (`(7200 / 1e6 * 0.351) + (712 / 1e6 * 0.555) + negligible BGE-M3 tokens`), covered within Workers AI daily free-tier neurons.

## 3. Enforced Quotas, Guardrails & Resource Limits

| Limit Parameter | Free / Standard User | Privileged (`tools_access` / Admin) | Environment Override Variable | Enforcement Code |
| --- | --- | --- | --- | --- |
| **Max File Size** | `5 MB` (`5,242,880 B`) | `5 MB` (configurable up to 25 MB) | `TASK48_MAX_FILE_BYTES` | `413 knowledge_file_too_large` |
| **Max PDF Pages** | `120` pages | `120` pages (max 500) | `TASK48_MAX_PDF_PAGES` | Structured parse error |
| **Max Extracted Chars / Chunks** | `800,000` chars / `400` chunks per doc | Same | `TASK48_MAX_CHARS` / `TASK48_MAX_CHUNKS` | Truncated / rejected deterministically |
| **Parser Timeout** | `8,000 ms` | `8,000 ms` | `TASK48_PARSE_TIMEOUT_MS` | Retryable parse failure |
| **Document Count Quota** | `20` docs | `100` docs | `TASK48_MAX_DOCS_PER_USER` | `403 knowledge_doc_quota_exceeded` |
| **Total Knowledge Storage** | `30 MB` | `200 MB` | `TASK48_MAX_BYTES_PER_USER` | `403 knowledge_storage_quota_exceeded` |
| **Chunking Parameters** | `550` chars size / `90` chars overlap | Same | `TASK48_CHUNK_SIZE` / `TASK48_CHUNK_OVERLAP` | Deterministic SHA-256 skip on re-embed |
| **RAG Token Budgets** | `3,600` max input / `680` max output | Same (clamped `800–8000` / `128–1400`) | `TASK48_RAG_MAX_INPUT_TOKENS` / `TASK48_RAG_MAX_OUTPUT_TOKENS` | Truncates retrieved context before LLM call |
| **RAG Model Timeout** | `22,000 ms` | `22,000 ms` | `TASK48_RAG_TIMEOUT_MS` | Abortable / retryable HTTP error |
| **Daily Embed Chunk Cap** | `400` chunks/day | `1,500` chunks/day (`10,000` global) | `TASK48_EMBED_DAILY_USER_CHUNKS` / `..._GLOBAL_CHUNKS` | Atomic budget table check (`task48_knowledge_ai_budgets`) |
| **Daily RAG Call Cap** | `30` calls/day | `80` calls/day (`500` global) | `TASK48_RAG_DAILY_USER_CALLS` / `..._GLOBAL_CALLS` | HTTP `429` budget rejection (prevents unbounded cost) |
| **Semantic Min Cosine Score** | `0.34` | `0.34` | `TASK48_SEMANTIC_MIN_SCORE` | Filters weak semantic noise |

## 4. Cost & Resource Efficiency Protections

1. **Zero Redundant Document Re-Embedding**: Incremental check skips chunks matching existing `(text_sha256, embed_model, embed_version)` so retries or unchanged uploads incur zero duplicate Workers AI embedding cost.
2. **Scoped Global & User Daily Caps**: `task48_knowledge_ai_budgets` prevents runaway cost even under automated abuse or concurrent retries, integrated into Task 32 `checkAiCostPolicy` (`finance` + `knowledge` unified visibility).
3. **Kill Switch Isolation**: `TASK48_RAG_KILL_SWITCH="true"` disables Workers AI embedding/RAG spending while leaving document storage and D1 FTS5 full-text search online.
