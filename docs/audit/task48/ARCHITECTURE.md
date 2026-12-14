# Task 48 Architecture & System Design

## 1. End-to-End Architecture

Task 48 extends the Aeris Cloudflare Pages application with an isolated personal knowledge subsystem backed by Cloudflare D1 (`WYJ_DB`), Cloudflare R2 (`WYJ_STORAGE`), Cloudflare Workers AI (`AI`), and Cloudflare Vectorize (`KNOWLEDGE_VECTORIZE`):

1. **Ingress & Auth (`functions/api/[[path]].js`, `functions/_lib/task48-knowledge-api.mjs`)**
   - Every `/api/knowledge/*` route is declared in `KNOWLEDGE_API_ROUTES` and enforces authenticated session resolution (`account.id`), CSRF origin verification on state-changing methods (`POST`, `PUT`, `DELETE`, `PATCH`), `TASK48_KNOWLEDGE_ENABLED`, `Cache-Control: private, no-store`, and `X-Robots-Tag: noindex, nofollow, noarchive, nosnippet`.
   - Routes never expose credentials, cross-account rows, public search (`/api/search`), `sitemap.xml`, or `/api/v1/*` Developer API endpoints.
2. **Document Storage & Parsing (`functions/_lib/task48-knowledge-service.mjs`, `functions/_lib/task48-parser.mjs`)**
   - **Upload Pipeline**: Reuses Task 28 multipart staging (`POST /api/knowledge/uploads/init` -> `PUT /api/transfer/uploads/:session_id/parts/:part_number` -> `POST /api/knowledge/documents`), storing original bytes privately in R2 (`WYJ_STORAGE`).
   - **Limits Enforced**: Max file size `5 MB` (`TASK48_MAX_FILE_BYTES`), max PDF pages `120` (`TASK48_MAX_PDF_PAGES`), max extracted characters `800,000`, max chunks `400`, parse timeout `8,000 ms`; per-account document & storage quotas (`20 docs / 30 MB` free; `100 docs / 200 MB` with `tools_access` or admin role).
   - **Deterministic Parsing & Overlapping Chunking**:
     - Extracts UTF-8 TXT, Markdown (heading-aware sections), and extractable text-layer PDFs with page number, paragraph index, line range, and section title mapping.
     - Rejects corrupted, encrypted/password-protected, image-only (no text layer), and over-page PDFs with structured retryable/non-retryable error codes (`knowledge_pdf_corrupted`, `knowledge_pdf_encrypted`, `knowledge_pdf_no_text`, etc.).
     - `splitTextWithOverlap` creates overlapping chunks (`TASK48_CHUNK_SIZE=550`, `TASK48_CHUNK_OVERLAP=90`) and writes deterministic content SHA-256 digests (`text_sha256`).
3. **Full-Text Index (Phase 1 — `0063_task48_private_knowledge.sql`)**
   - Ordinary D1 tables: `task48_metadata`, `task48_knowledge_documents`, `task48_knowledge_chunks`, `task48_knowledge_jobs`, `task48_knowledge_cleanup`.
   - FTS5 Virtual Table (`task48_knowledge_fts` using `unicode61` tokenizer) resides in shared D1 alongside ordinary tables, storing `tokenizeForFts` bigrams/terms for CJK/EN/JA.
   - `buildFtsMatchQuery` first runs strict `AND` matching and automatically falls back to stopword-filtered `OR` matching when natural-language questions return fewer than 2 hits.
4. **Vector Embedding Pipeline (Phase 2 — `0064_task48_semantic_rag.sql`, `functions/_lib/task48-rag-service.mjs`)**
   - Model: `@cf/baai/bge-m3` (`1024`-dimensional cosine vectors, model version `bge-m3-v1`).
   - Vector Store: Cloudflare Vectorize V2 (`aeris-task48-prod-vectors` in Production, `aeris-task48-preview-vectors` in Preview), configured with `1024` dimensions, `cosine` metric, and metadata indexes on `user_id` (string) and `doc_id` (string).
   - **Idempotency & Incremental Re-Embedding**: Skips chunks whose `(text_sha256, embed_model, embed_version)` already succeeded; supports clean full rebuild (`POST /api/knowledge/documents/:id/rebuild`) or embedding model/version bumps (`reembed`).
   - **Eventual Consistency Bridge**: Upserted vectors in Vectorize V2 can take several seconds to appear in `query()`. Each chunk persists its compact float32 base64 vector in `task48_knowledge_chunks.embedding_b64`, allowing exact D1-scoped cosine scoring for documents embedded within the previous 180 seconds alongside Vectorize recall, while checking `deleted_at IS NULL` before surfacing any candidate.
5. **Hybrid Retrieval & Grounded RAG Q&A (Phase 3)**
   - **Hybrid Fusion**: Combines D1 FTS5 BM25 hits and Vectorize/recent-D1 cosine hits filtered by `semanticMinScore` (`0.34`) using Reciprocal Rank Fusion (RRF), deduplicating by `chunk_id` and scoping to `[user_id, deleted_at IS NULL, selected doc_ids]`.
   - **RAG Chain**:
     1. Rejects obvious user-prompt injection (`detectQueryPromptInjection`).
     2. Checks feature flags (`WORKERS_AI_ENABLED`, `TASK48_RAG_KILL_SWITCH`), Task 32 `checkAiCostPolicy`, and daily per-user / global call budgets in `task48_knowledge_ai_budgets`.
     3. Retrieves top hybrid candidates within the input token budget (`TASK48_RAG_MAX_INPUT_TOKENS=3600`), strips injection directives from chunk text (`sanitizeChunkForPrompt`), wraps excerpts in `<untrusted_source>` delimiters, and sends conversation turns + question to `@cf/mistralai/mistral-small-3.1-24b-instruct` with strict JSON Schema output (`insufficient_evidence`, `answer`, `citations`).
     4. **Server-Side Citation Verifier**: Drops/rejects any citation whose `source_ref` does not map to a retrieved non-deleted chunk owned by `account.id`, or whose quote fails verification against the stored chunk excerpt. If no valid citation remains or `insufficient_evidence: true`, clears `citations` and returns a localized insufficient-evidence notice rather than fabricating sources.
     5. Persists conversation state (`task48_knowledge_qa_sessions`, `task48_knowledge_qa_messages`) and atomic budget counters, reporting metrics to Task 32 via `computeCurrentMonthMetrics`.

## 2. Account Isolation Model

- **Authentication**: Only server-verified `account.id` from the session cookie/token is ever used; client-supplied user IDs are ignored.
- **Namespace + Metadata Defense-in-Depth**: Vectorize queries pass BOTH per-user namespace (`u_<sha256(userId).slice(0,32)>`) AND `filter: { user_id: account.id }`.
- **D1 Second-Check Gate**: Every Vectorize match is joined back against `task48_knowledge_chunks` and `task48_knowledge_documents` with `WHERE d.user_id = ? AND d.deleted_at IS NULL`. Deleted or foreign chunks are unconditionally discarded before retrieval scoring or RAG prompt assembly.

## 3. Data Lifecycle & Recovery

- **Immediate Soft-Delete & Index Purge**: `POST /api/knowledge/documents/:id/delete` immediately sets `deleted_at` and `status = 'deleted'`, deletes rows from `task48_knowledge_fts` and `task48_knowledge_chunks`, marks QA citations stale/inaccessible, attempts synchronous Vectorize `deleteByIds`, and queues an idempotent cleanup record in `task48_knowledge_cleanup`.
- **Delete-During-Embed Race Protection**: Before and after embedding batches inside `indexKnowledgeDocument`, the worker re-checks `deleted_at IS NULL`. If deleted mid-flight, freshly generated vector IDs are immediately purged (`deleteByIds`) and no active chunks/FTS rows remain.
- **Account Closure Integration (`functions/_lib/task30-privacy-service.mjs`)**: Database trigger `task48_mark_docs_deleted_on_user_delete` plus `executeAccountErasure` and `runPrivacyRetentionCleanup` remove QA sessions/messages, R2 files (`task22_shares` / `task28`), and Vectorize vectors by `vector_ids_json` with automatic `retry_pending` recovery.
- **Backup & Restore (`qa/task48/recovery-drill.mjs`)**: Because D1 virtual FTS5 tables (`*_data`, `*_idx`, `*_docsize`, `*_config`) cannot safely be imported via raw SQLite CLI dumps into managed D1, `task48_knowledge_documents` and R2 objects remain the source of truth; FTS5 and Vectorize indexes are deterministically rebuilt from R2 via `POST /api/knowledge/documents/:id/rebuild`.

## 4. Cloudflare Resource Topology

| Resource | Preview Environment | Production Environment |
| --- | --- | --- |
| **Pages Host** | `thewyj-task48-preview.pages.dev` | `thewyj.uk` |
| **D1 (`WYJ_DB`)** | `aeris-task48-preview` (`a996a90e-985c-447b-bc27-6bb1d808fa05`) / `wyj-cloud-preview` (`a3e6253b-...`) | `wyj-cloud-production` (`11c288d8-c584-409f-bb1f-7e7af11793e5`) |
| **R2 (`WYJ_STORAGE`)** | `aeris-task48-preview-storage` | `wyj-cloud-production` |
| **Vectorize (`KNOWLEDGE_VECTORIZE`)** | `aeris-task48-preview-vectors` (1024-dim cosine) | `aeris-task48-prod-vectors` (1024-dim cosine) |
| **Workers AI (`AI`)** | `@cf/baai/bge-m3`, `@cf/mistralai/mistral-small-3.1-24b-instruct` | `@cf/baai/bge-m3`, `@cf/mistralai/mistral-small-3.1-24b-instruct` |
