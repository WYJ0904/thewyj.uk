# Task 49 Architecture & System Design (plus Task 48 Word & Batch Supplement)

## 1. Existing System Audit & Reuse Strategy

| Capability | Existing Aeris Module | Reuse / Extension Strategy |
| --- | --- | --- |
| Auth, Sessions & CSRF | `task12-auth.mjs`, `cloudflare-foundation.mjs` | Reuse `resolveTask12Account`, `sameOriginResult`, `enforceD1RateLimit` |
| Membership & Entitlements | `task13-service.mjs`, `task15-model.mjs` (`hasLanguageEntitlement`) | Reuse `enrichAccountWithTask13` and existing membership checks without altering pricing/plans |
| Adaptive Mastery & SRS | `task26-mastery.mjs`, `task26-service.mjs` | Reuse `updateMastery`, `reconcilePoint`, `task26_question_tickets`, `task26_learning_events`, `task26_mastery_states` |
| Wrong Book & Review | `task26-wrong-review.mjs`, `task11-service.mjs`, `js/language/wrong-book.js` | Reuse `task11_learning_sync_records` (`data_type = 'wrong_book'`) with deterministic `@wr1` keys + `curriculum` backlink metadata |
| Study Plan & Reminders | `js/language/study-plan.js`, `task40-reminders.mjs` | Integrate curriculum recommendations & due review summaries into the learning hub and `/curriculum` |
| Offline Idempotency | `task33-idempotency.mjs`, `js/language/mastery-state.js` | Reuse server-side `attempt_idempotency_key` + `task33_idempotency_records` + IndexedDB/localStorage offline outbox |
| Cloud TTS Audio | `tts-api.mjs` (`/api/tts`), `js/language/speech.js` | Reuse Azure Neural TTS (`ja-JP-NanamiNeural`, `en-US-JennyNeural`, `zh-CN-XiaoxiaoNeural`) cached in R2 for listening & pronunciation blocks |
| Privacy & Erasure | `task30-privacy-service.mjs` | Cascade delete `task49_*` user rows on `task12_users` deletion + explicit cleanup in `executeAccountClosureSteps` |
| Personal Knowledge Base | `task48-knowledge-api.mjs`, `task48-knowledge-service.mjs`, `task48-parser.mjs`, `task48-rag-service.mjs` | Reuse `task48_quota_config`, `task48_knowledge_upload_reservations`, R2 16 MiB multipart, `/index-step`, FTS5 + BGE-M3 + Vectorize + Mistral RAG; extend with `.docx`/`.doc` parsing & multi-file batch queue |

## 2. Task 49 Data Model (`0066_task49_and_task48_word.sql`)

- **Content Pack & Versioning**:
  - `task49_content_packs`: pack metadata, semantic version + monotonic `version_num`, language, level code, author/provider/source/license metadata, `commercial_allowed`, `attribution_required`, `content_sha256`, `status` (`active`/`disabled`/`archived`), snapshot `pack_json`.
  - `task49_pack_audit_logs`: immutable audit trail of pack `import`, `update`, `disable`, `enable`, and `rollback`.
- **Curriculum Hierarchy**:
  - `task49_courses` → `task49_units` → `task49_lessons` → `task49_exercises`.
  - Preserves stable IDs across pack updates so user progress (`task49_user_enrollments`, `task49_user_lesson_progress`, `task49_user_exercise_attempts`) and Task 26 mastery (`task26_mastery_states`) survive content pack updates and rollbacks without data loss.
  - Supports JLPT level taxonomy (`starter`, `jlpt_n5`, `jlpt_n4`, `jlpt_n3`, `jlpt_n2`, `jlpt_n1`) and CEFR/general levels (`cefr_a1`..`cefr_c1`) while strictly marking the initial pack as `starter` (Introductory Japanese Foundations, never falsely labelled as complete N5).
- **Progress, Attempts & Integrity**:
  - `task49_user_enrollments`: tracks `completion_rate` (`completed_lessons_count / total_lessons_snapshot`) and `practice_accuracy` separately from Task 26 `mastery_score`.
  - `task49_user_lesson_progress`: `status` (`not_started` / `in_progress` / `completed`), `study_read_at`, `attempted_exercises`, `correct_exercises`, `best_accuracy`, `last_accuracy`, `completed_at`. Completion requires server-verified exercise attempts meeting `min_pass_accuracy` (cannot be forged via page visit or bare button click).
  - `task49_user_exercise_attempts`: idempotent (`UNIQUE(user_id, attempt_idempotency_key)`) server-graded attempts linked to `task26_event_id` and `wrong_record_id`.

## 3. Task 49 API Surface (`/api/curriculum/*` & `/api/admin/curriculum/*`)

- `GET /api/curriculum/courses` — Catalog with language, category, level filter, user enrollment & progress summary, licensing summary.
- `GET /api/curriculum/courses/:id` — Course detail, units, lessons, prerequisites, licensing/provenance, user mastery & review summary, next recommended lesson.
- `GET /api/curriculum/lessons/:id` — Lesson study content blocks, sanitized exercises (server strips `answer_spec_json` before sending), user's attempt state, Task 26 mastery states for lesson knowledge points.
- `POST /api/curriculum/lessons/:id/study` — Records lesson study start/read (`last_lesson_id`, cross-device resume position) without falsely marking completed.
- `POST /api/curriculum/exercises/:id/submit` — Idempotent server-side grading across all 8 exercise types (`single_choice`, `multi_choice`, `fill_blank`, `vocab_match`, `sentence_order`, `grammar`, `reading`, `listening`), updates `task49_user_exercise_attempts`, `task49_user_lesson_progress`, `task49_user_enrollments`, `task26_learning_events` + `task26_mastery_states`, and on wrong answers upserts deduplicated `wrong_book` entry in `task11_learning_sync_records`.
- `POST /api/curriculum/lessons/:id/complete` — Server-verified completion check (verifies prerequisites & exercise accuracy threshold from DB, rejects unearned completion with `409`).
- `GET /api/curriculum/overview` — Cross-device learning dashboard: enrolled courses, completion vs mastery separation, due review queue, study-plan integration.
- `GET /api/admin/curriculum/packs`, `POST /api/admin/curriculum/packs/import`, `POST /api/admin/curriculum/packs/:id/status`, `POST /api/admin/curriculum/packs/:id/rollback` — Super-admin-only pack lifecycle management with strict schema & script-injection validation.

## 4. Task 48 Batch Upload & Word Support Architecture

- **Migration (`0066_task49_and_task48_word.sql`)**: Safely rebuilds `task48_knowledge_documents` (copying `chunks`/`jobs` to temporary backup tables first so `ON DELETE CASCADE` never fires on existing rows) to expand `CHECK (doc_type IN ('txt', 'md', 'pdf', 'docx', 'doc'))`.
- **DOCX Parser (`parseDocxFromStorage` in `task48-parser.mjs`)**:
  - Reads ZIP End-of-Central-Directory (`PK\x05\x06`) and Central Directory (`PK\x01\x02`), rejects encrypted entries, path-traversal entry names, macro payloads (`vbaProject.bin` ignored), ZIP bombs (max entry count, max uncompressed size `100 MiB`, max compression ratio `100:1`).
  - Decompresses only needed OOXML XML parts (`word/document.xml`, `word/_rels/document.xml.rels`, `word/footnotes.xml`, `word/endnotes.xml`, `word/header*.xml`, `word/footer*.xml`) via Web Streams `DecompressionStream("deflate-raw")`.
  - Strips `<!DOCTYPE>` / `<!ENTITY>` (XXE defense), extracts headings (`w:pStyle`), paragraphs, ordered/unordered lists (`w:numPr`), tables (`w:tbl`/`w:tr`/`w:tc`), hyperlinks (`w:hyperlink` + rels target), and preserves Chinese/English/Japanese UTF-8 reading order.
- **Legacy DOC Parser (`parseDocBinaryFromStorage` in `task48-parser.mjs`)**:
  - Strictly distinct from `.docx`: verifies OLE2 magic `D0 CF 11 E0 A1 B1 1A E1`, traverses bounded FAT/MiniFAT chains (cycle/bounds guarded), rejects encrypted `.doc` (`FIB.fEncrypted`), rejects Word 6.0/95 (`nFib < 0x00C1`), ignores VBA/Macro storages, and extracts Word 97–2003 `PlcPcd` piece-table text (`cp1252` compressed & `UTF-16LE` Unicode) with bounded memory (`<= 32 MiB` safety cap).
- **Batch Upload Queue (`js/knowledge/app.js`)**:
  - Multi-select `<input multiple>` and multi-file drag-and-drop into an independent queue (`concurrency = 2`), per-item status (`queued`, `uploading`, `parsing`, `indexed`, `failed`, `cancelled`), per-item cancel/remove/retry, overall progress summary, and strict reuse of `/api/knowledge/uploads/init` atomic reservations + 16 MiB multipart R2 + `/index-step`.
