# Task 48 Architecture & System Design

## 1. End-to-End Architecture

Task 48 runs as a cloud-native personal knowledge subsystem on Cloudflare Pages Functions backed by Cloudflare D1 (`WYJ_DB`), Cloudflare R2 (`WYJ_STORAGE`), Cloudflare Workers AI (`AI`), and Cloudflare Vectorize (`KNOWLEDGE_VECTORIZE`):

1. **Ingress, Auth & Dynamic Config (`functions/api/[[path]].js`, `functions/_lib/task48-knowledge-api.mjs`)**
   - Every `/api/knowledge/*` route and `/api/admin/knowledge/quotas` is registered in `KNOWLEDGE_API_ROUTES`, enforcing authenticated session resolution (`account.id`), CSRF same-origin verification on state-changing requests, feature flags (`TASK48_KNOWLEDGE_ENABLED`), `Cache-Control: private, no-store, no-transform`, and `X-Robots-Tag: noindex, nofollow, noarchive, nosnippet`.
   - Admin quota updates (`POST /api/admin/knowledge/quotas`) are recorded via `SENSITIVE_ADMIN_ACTIONS` audit logging.
2. **Tiered Quotas & Concurrent Atomic Reservation (`0065_task48_capacity_and_batch_index.sql`, `task48-knowledge-service.mjs`)**
   - **Authoritative Server-Side Tier Resolution (`resolveAccountQuotaTier`)**:
     - `admin`: `is_super_admin` or `role IN ('admin', 'super_admin')` -> `20 GiB` storage, `5,000` docs, `200 MiB`/file, `2,000` PDF pages.
     - `member_full`: `hasAccountEntitlement(account, "all_features_access")` or active permanent/lifetime membership (`is_lifetime`, `all_access_*`, `legacy_all_*`) -> `5 GiB` storage, `1,000` docs, `100 MiB`/file, `1,000` PDF pages.
     - `free`: Free users and specialist single-module plans (`finance_monthly`, `notification_archive_access`, `tools_monthly`, `dual_language_monthly`, `trial_single_language`) -> `500 MiB` storage, `100` docs, `50 MiB`/file, `500` PDF pages.
   - **Runtime Admin Config**: `task48_quota_config` in D1 stores mutable limits per tier editable via `/api/admin/knowledge/quotas` without code deployments.
   - **Concurrent Upload Reservation**: `POST /api/knowledge/uploads/init` executes an atomic single-statement conditional `INSERT INTO task48_knowledge_upload_reservations ... SELECT ... WHERE (docs + active_res + 1 <= max_docs) AND (bytes + active_res_bytes + size <= max_total_bytes)`. On commit (`POST /api/knowledge/documents`), one `db.batch` marks the reservation `'completed'` and inserts `task48_knowledge_documents`, preventing double counting and concurrent over-booking.
   - **Transfer Quota Isolation**: When `task48_knowledge_documents` and `task48_knowledge_upload_reservations` are present, Task 22 (`task22-service.mjs`) excludes knowledge shares/sessions from `transferBytesSql` and `quotaBytes`, and honors server-internal `internalQuotaBypass` so `5 GiB`/`20 GiB` knowledge quotas and high document counts (`1,000`/`5,000`) neither consume nor are blocked by File Transfer limits (`500 MB / 2 GB / 5 GB`).
3. **Multipart Streaming Upload (`js/knowledge/app.js`, `secure-file-service.mjs`, `task22-service.mjs`)**
   - Client slices selected files (`File.slice`) into `16 MiB` (`PART_SIZE_BYTES`) segments (`100 MiB` = 7 parts, `200 MiB` = 13 parts), hashing and `PUT`ting each part individually directly into R2 Multipart Upload (`upload.uploadPart`), so neither browser nor Worker ever buffers an entire `50–200 MiB` file during upload.
   - Failed/cancelled uploads trigger `POST /api/knowledge/uploads/:id/abort`, immediately freeing reserved quota and R2 parts.
4. **Cloudflare Platform Limits Handling: Streaming R2 Range Parsing & Async Batched Indexing (`task48-parser.mjs`, `task48-knowledge-service.mjs`)**
   - **Platform Constraints Addressed**: Cloudflare Workers/Pages Functions impose `~128 MB` isolate memory ceilings, subrequest/CPU budgets per invocation, and D1 `100` bound parameters per SQL query. Naive `arrayBuffer()` + full-file JS string conversion on `50–200 MiB` files or synchronous parsing/embedding of `500–2,000` page PDFs in a single request risks isolate OOM or HTTP timeout.
   - **Solution Implemented (Without Reducing User Quotas)**:
     - **TXT / Markdown**: `parseTxtMdRangeBatchFromStorage` reads `192 KiB` (`TASK48_PARSE_BATCH_BYTES`) byte ranges from R2 via `storage.get(key, { range })`, trims trailing partial UTF-8 multibyte bytes and steps back to clean newline breaks, splits every paragraph without silent chunk/char cutoff, and saves the byte cursor in `task48_knowledge_jobs.cursor_json`.
     - **PDF (`<= 200 MiB`, `<= 2,000` pages)**: `initPdfRangeCatalogFromStorage` streams `R2ObjectBody.body` in `1 MiB` `Uint8Array` windows (no full-file `latin1` string copy) to catalog object byte spans `[startByte, endByte]`, validates `/Encrypt` and exact page tree count `<= maxPdfPages`, and `parsePdfPageBatchFromStorage` fetches only the current batch's `25` pages (`TASK48_PARSE_BATCH_PAGES`) and referenced font CMaps / streams via R2 `range` reads.
     - **Zero Silent Truncation & D1 Batch Packing**: Old `400`-chunk / `800,000`-char silent truncation cutoffs are eliminated (`maxChars=0`, `maxChunks=0` by default). `insertParsedChunksBatch` packs multi-row `VALUES` statements (`7` chunk rows = `91` params, `16` FTS rows = `80` params per `INSERT`) cleanly under D1's `100`-parameter cap.
     - **Resumable Step Execution**: Documents larger than 1 batch transition cleanly to `status = 'parsing'` after Batch 1 and advance through `POST /api/knowledge/documents/:id/index-step` until `has_more === false` (`status = 'indexed'`), displaying live progress in the frontend.
5. **Phase 2 & 3 Semantic Embedding, Hybrid Retrieval & Grounded RAG (`task48-rag-service.mjs`)**
   - **Incremental Batch Vectorization**: As each parsed batch commits to D1 (`task48_knowledge_chunks` & `task48_knowledge_fts`), `embedDocumentChunks(..., { chunkIndexFrom, chunkIndexTo, allowQuotaDeferral: true })` embeds new chunks via `@cf/baai/bge-m3` (`1024`-dim) and upserts into `KNOWLEDGE_VECTORIZE`.
   - **Strict AI vs Storage Quota Independence**: If daily AI embedding chunk budgets fill up mid-large-document, remaining chunks mark `vector_status = 'partial'/'deferred'` while **100% of storage & FTS5 full-text indexing completes without error or truncation**.
   - **Hybrid Retrieval & Citation-Verified RAG**: Combines FTS5 BM25 + Vectorize/180s-D1 cosine recall via RRF (`semanticMinScore = 0.34`), enforces `detectQueryPromptInjection` & `sanitizeChunkForPrompt`, calls `@cf/mistralai/mistral-small-3.1-24b-instruct` with strict JSON schema output, verifies every citation against active non-deleted D1 rows + quote text, and refuses ungrounded queries cleanly.

## 2. Downgrade & Data Lifecycle Model

- **Downgrade Retention**: Expiry of `all_features_access` drops effective quota tier back to `free` without deleting any stored documents. All read, search, Q&A, download, rebuild, and delete APIs remain permitted; new uploads (`uploads/init`, `documents`) return `403 knowledge_quota_exceeded_downgraded` until usage falls within active tier limits.
- **Deletion & Account Closure**: Document delete purges `task48_knowledge_chunks`, `task48_knowledge_fts`, and Vectorize IDs synchronously and queues R2 cleanup in `task48_knowledge_cleanup`; user closure (`task12_users.deleted = 1`) triggers both `task48_mark_docs_deleted_on_user_delete` and `task48_clear_upload_reservations_on_user_delete` plus Task 30 `runPrivacyRetentionCleanup`.
- **Disaster Recovery**: Verified in `qa/task48/recovery-drill.mjs` — restore ordinary D1 tables + R2 objects, then deterministically rebuild FTS5 and Vectorize via `POST /api/knowledge/documents/:id/rebuild`.

## 3. Cloudflare Resource Topology

| Resource | Preview Environment | Production Environment |
| --- | --- | --- |
| **Pages Host** | `4e9b48ea.thewyj-task48-preview.pages.dev` (`thewyj-task48-preview`) | `thewyj.uk` |
| **D1 (`WYJ_DB`)** | `aeris-task48-preview` (`a996a90e-985c-447b-bc27-6bb1d808fa05`, `65` migrations) | `wyj-cloud-production` (`11c288d8-c584-409f-bb1f-7e7af11793e5`) |
| **R2 (`WYJ_STORAGE`)** | `aeris-task48-preview-storage` | `wyj-cloud-production` |
| **Vectorize (`KNOWLEDGE_VECTORIZE`)** | `aeris-task48-preview-vectors` (`1024`-dim cosine) | `aeris-task48-prod-vectors` (`1024`-dim cosine) |
| **Workers AI (`AI`)** | `@cf/baai/bge-m3`, `@cf/mistralai/mistral-small-3.1-24b-instruct` | `@cf/baai/bge-m3`, `@cf/mistralai/mistral-small-3.1-24b-instruct` |
