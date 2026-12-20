# Task78 — Public Study Content, Independent Copy & Report Governance (Backend Completion Contract)

Branch: `antigravity/task78-public-completion`
Base commit: `0321d932e700b9dbd1ed66bb66023ed0c3b3af5b` (`origin/codex/v70-1216-growth-review`)
Scope: Backend completion only. Zero UI/HTML/CSS/motion/Android edits. `#288` was **not** merged. Task79 curriculum packs were **not** modified.

## 1. Status Separation

- **Implemented & locally verified (isolated Miniflare D1/R2)**:
  - Default-private post creation (`visibility: "private"`, `allow_search_index: false` when omitted)
  - Opaque `version_token` (`v1_<sha256[0..20]>`) bound to published snapshot (never leaks unpublished draft edits)
  - Revision history snapshots (`task78_post_revisions`) for `create`, `update`, `publish`, `withdraw`, `delete`, `restore`, `takedown`, `admin_restore`
  - Copy preview / preflight (`POST /api/profile/copy-preview`) with version check, per-media ownership/public-auth inspection, Task71 shared capacity, Task72 protection check, and study item count
  - Independent copy (`POST /api/profile/posts` with `copy_public`) with `updated_at` and `version_token` race/staleness guards (`409 study_source_changed`), idempotency replay, persistent `source_attribution` (`task78_post_attributions`), and default media-stripping
  - Opt-in lawful persistent media copy (`copy_public.copy_media: true`) with per-object source ownership verification, Task50 quota + Task71 `reserveMedia` + Task72 `fundStorageGrowth` metering, R2 copy to recipient namespace, single-pass reference rewriting, and full rollback on partial failure or source race
  - Reference-safe permanent post deletion and D1-first `deleteProfileMedia` with shared `r2_key` guard
  - Read-only Task26 study preview (`GET /api/profile/posts/:id/study-items`), never writing duplicate `task26_learning_events`
  - Report-triggered lightweight screening (`screenPublicationDetail` / `screenPublication`, zero paid AI, never scans private data): flags `malicious_link`, `uncertain`, `contact`, `repeat`, `media`, `evidence`, `claim`; keeps political criticism, vulgar vocabulary, anatomical terms, and general JP/EN teaching terms `clear`
  - Report version binding & metadata (`task78_report_meta`), signed-in empty-detail 10-min dedup, anti-flood caps (signed-in 5/hour/target, anonymous IP 5/10min/target without leaking prior report IDs)
  - Task74-aligned admin governance (`GET /api/admin/public-content/reports` with `status`, `reason`, `target_type`, `verdict`, `q`, `limit` filters + `appeals` feed; `POST /api/admin/public-content/moderate` with private-draft takedown guard, fixed audit `target_user_id`, `approve_appeal` / `reject_appeal`, revision snapshots, index events, and Task34 in-app notifications)
  - Signed-in reporter feedback (`GET /api/profile/reports`, strictly isolated to caller)
  - Author appeals & corrections (`GET /api/profile/appeals`, `POST /api/profile/appeals`, exempted from Task72 write freeze so over-quota authors can still appeal)
  - Cross-author public search (`GET /api/public/search`) reusing `normalizeSearchText` from Task35, indexing strictly `is_public=1 AND allow_search_index=1 AND takedown_status='none'` + `status='published' AND visibility='public' AND allow_search_index=1 AND moderation_status='active'`
  - Index revocation event ledger (`task78_public_index_events`) and immediate revalidation media cache header (`public, no-cache, must-revalidate, no-transform`)
  - Account erasure cleanup in `eraseUserTask50Data` for `task78_appeals`, `task78_post_attributions`, and `task78_post_revisions` + revocation event
- **Pending Codex integration / external conditions**:
  - Candidate migration number coordination: `cloudflare/migrations/0088_task78_public_completion.sql` must be confirmed with Codex before merging into shared branches (zero `--` comments, strictly additive, does not touch existing tables)
  - Frontend UI, CSS, copy confirmation dialogs, public search UI, reporter status view, appeal submission UI, and Task74 admin panel wiring (Codex scope)
  - Hosted Preview, real Cloudflare CDN purge verification, production D1/R2 migration, live Task34 notification delivery, and Android native/WebView acceptance were **not** run in this task
- **Feature enablement status**:
  - `TASK78_PUBLIC_STUDY` remains **OFF by default** in production until Codex integration and commercial/release gates pass

## 2. API Reference & Permissions Matrix

All non-GET routes enforce `sameOriginResult` (`403 cross_origin_rejected`). All private/admin/report routes emit `Cache-Control: private, no-store, no-transform` and `X-Robots-Tag: noindex, nofollow, noarchive, nosnippet`. Public GET endpoints emit `Cache-Control: no-cache, no-store, must-revalidate, no-transform`.

| Method & Path | Auth | Storage Freeze Gate | Purpose |
| --- | --- | --- | --- |
| `GET /api/public/search` | Public | N/A | Cross-author search over public, indexable, active publications (`q`, `category`, `tag`, `limit` 1..40). |
| `GET /api/public/u/:handle` | Public | N/A | Author profile & public post listing (supports `category`, `tag`, `q`). |
| `GET /api/public/u/:handle/posts/:slug` | Public | N/A | Public or unlisted post detail (includes opaque `version_token`). |
| `GET /api/public-media/:id` | Public / Owner (`?preview=1`) | N/A | Serves media only if publicly linked to active public/unlisted post (or owner preview). |
| `POST /api/public/reports` | Public / Signed-in | N/A | Submits report on accessible public/unlisted content; triggers lightweight rule screening when `TASK78_PUBLIC_STUDY=1`. |
| `POST /api/profile/copy-preview` | Signed-in | **Exempt** (read-only) | Preflight copy check: validates `version_token`/`updated_at`, lists copyable/blocked media, checks Task50/71/72 limits. |
| `POST /api/profile/posts` | Signed-in | Enforced | Creates draft (defaults `visibility: "private"`, `allow_search_index: false`). With `copy_public`, creates independent private copy (strips media unless `copy_media: true`). Supports `X-Idempotency-Key`. |
| `GET /api/profile/posts` | Signed-in (Owner) | N/A | Lists caller's posts including persisted `source_attribution` when copied. |
| `GET /api/profile/posts/:id` | Signed-in (Owner) | N/A | Reads caller's post detail including `source_attribution`. |
| `PUT /api/profile/posts/:id` | Signed-in (Owner) | Enforced | Optimistic-lock draft update (`expected_revision`). Records revision snapshot & index revocation if visibility/noindex changes. |
| `POST /api/profile/posts/:id/publish` | Signed-in (Owner) | Enforced | Publishes snapshot (`expected_revision`, `visibility`, `allow_search_index`). Records revision & index event. |
| `POST /api/profile/posts/:id/withdraw` | Signed-in (Owner) | Enforced | Withdraws publication; revokes public access & index without affecting recipients' independent copies. |
| `DELETE /api/profile/posts/:id` | Signed-in (Owner) | **Exempt** | Soft delete, or `?permanent=1` purge with reference-safe media retention. |
| `POST /api/profile/posts/:id/restore` | Signed-in (Owner) | Enforced | Restores soft-deleted post to `draft`. |
| `GET /api/profile/posts/:id/revisions` | Signed-in (Owner) | N/A | Owner-only revision history (latest 50). |
| `GET /api/profile/posts/:id/study-items` | Signed-in (Owner) | N/A | Read-only extraction (`word_list` or `markdown_note`) for Task26 reuse without writing duplicate `task26_learning_events`. |
| `GET /api/profile/reports` | Signed-in | N/A | Caller's own submitted reports with generic `review_outcome` (`under_review`, `no_violation_or_closed`, `action_taken_or_resolved`). Never exposes admin notes or IP hashes. |
| `GET /api/profile/appeals` | Signed-in (Owner) | N/A | Lists caller's moderation appeals (`?status=open|approved|rejected`). |
| `POST /api/profile/appeals` | Signed-in (Owner) | **Exempt** | Submits appeal/correction on a taken-down post or restricted profile. |
| `GET /api/admin/public-content/reports` | Admin | N/A | Unified Task74 governance queue (`status`, `reason`, `target_type`, `verdict`, `q`, `limit`), `task78_report_meta` screening fields, `appeals`, and `audits`. Never exposes private drafts/files. |
| `POST /api/admin/public-content/moderate` | Admin | N/A | Actions: `takedown_post`, `restore_post`, `takedown_profile`, `restore_profile`, `resolve_report`, `dismiss_report`, `reopen_report`, `approve_appeal`, `reject_appeal` (all require `reason`). |

## 3. Data Schema (`0088_task78_public_completion.sql`)

Strictly additive, zero `--` comments (compatible with flattened single-line SQLite runners):
- `task78_metadata` — schema version marker (`'1'`).
- `task78_post_revisions` — owner-only immutable lifecycle snapshots.
- `task78_post_attributions` — recipient copy provenance (`source_post_id` intentionally has no FK so source deletion never deletes recipient copies).
- `task78_report_meta` — report version binding (`target_revision`, `target_updated_at`, `target_content_sha256`), `screen_verdict`, `screen_rule`, `screen_version`, `reporter_bucket_hash`.
- `task78_appeals` — author appeal/correction records (`open | approved | rejected`).
- `task78_public_index_events` — public index change/revocation log (`indexed | updated | revoked`).

## 4. State Machines

### Publication Lifecycle (`task50_posts`)
- `draft` -> (`publish`) -> `published` (`public` / `unlisted` / `private`)
- `published` -> (`withdraw`) -> `withdrawn` (revokes public access & search index; existing independent copies unaffected)
- `draft | published | withdrawn` -> (`DELETE`) -> `deleted` -> (`restore`) -> `draft`
- `deleted` -> (`DELETE ?permanent=1`) -> purged (media still referenced by profile or other active posts is re-homed instead of deleted)
- Moderation overlay: `active` <-> `takedown` (admin cannot take down strictly `private` never-moderated drafts)

### Report & Screening Flow
1. `POST /api/public/reports` passes rate limit, same-origin check, and public/unlisted target verification.
2. Signed-in empty-detail duplicate within 10 min returns prior receipt (`duplicate: true`).
3. Anti-flood limits return `429 report_flood_limited` (never exposing anonymous prior IDs).
4. `screenPublicationDetail` runs locally against published fields only (never private data, never paid AI):
   - `clear` -> `status: "dismissed"`, `review: "closed"`, keeps content public.
   - `claim | evidence | media | malicious_link | contact | repeat | uncertain` -> `status: "open"`, `review: "manual"`, queued for human review.
5. Admin resolves, dismisses, reopens, takes down, restores, or reviews appeals; emits audit log (`task50_audit_logs`), index event, and Task34 in-app notifications.

### Appeal Lifecycle (`task78_appeals`)
- Only the owner of a `moderation_status='takedown'` post or `takedown_status='restricted'` profile can submit `open` appeal (duplicate open blocked with `409 appeal_already_open`).
- Admin `approve_appeal` sets `approved` and automatically restores target (`active` / `none`) + records revision snapshot, index event, audit log, and notification.
- Admin `reject_appeal` sets `rejected`, preserves restriction, records audit log and notification.

## 5. Error Codes (New / Key Task78 Codes)

| Code | HTTP | Meaning |
| --- | --- | --- |
| `study_source_changed` | 409 | Source `updated_at` or `version_token` changed during confirmation; re-preview and re-confirm. |
| `storage_protected` | 403 | Recipient account is in Task72 over-quota protection (writes blocked; export, delete, `copy-preview`, and `appeals` allowed). |
| `profile_media_missing` | 409 | Referenced source media missing in R2 during `copy_media`; entire media copy rolled back. |
| `profile_media_storage_exceeded` | 413 | Insufficient recipient quota or Task71 shared capacity for media copy. |
| `profile_media_count_exceeded` | 429 | Copying media would exceed recipient `maxMediaCount`. |
| `profile_media_too_large` | 413 | Source media file exceeds recipient `maxFileBytes`. |
| `report_flood_limited` | 429 | Too many reports submitted against the same target in window. |
| `blog_post_not_public` | 404 | Admin attempted to take down a strictly private draft. |
| `appeal_not_required` | 409 | Target is not currently moderated/restricted. |
| `appeal_already_open` | 409 | An open appeal already exists for this target. |
| `appeal_not_found` | 404 | Appeal ID not found. |
| `appeal_already_reviewed` | 409 | Appeal already approved or rejected. |
| `task78_schema_not_ready` | 503 | Candidate migration `0088_task78_public_completion.sql` has not been applied. |

## 6. Codex Frontend Integration Checklist

1. **Publishing UI**: default form controls to `private` and `allow_search_index: false`; require explicit user opt-in for `public` and search indexing; show revision history from `GET /api/profile/posts/:id/revisions`.
2. **Public Browse & Search**: wire `/api/public/search?q=&category=&tag=` and preserve Task50 `/u/:handle` / `/blog` / `/rss.xml` SSR links.
3. **Copy Preview & Attribution**: call `POST /api/profile/copy-preview` before confirming copy; display source attribution, study item count, copyable/blocked media, required bytes, and Task72 `storage_protected` state; send `version_token` + `copy_media` + `X-Idempotency-Key` on confirm; handle `409 study_source_changed` by refreshing preview.
4. **My Publications & Learning Reuse**: show `post.source_attribution` badge/link on copied drafts; optionally pass `GET /api/profile/posts/:id/study-items` into Task26 study flow without duplicating progress events.
5. **Reporter Status & Author Appeals**: wire `GET /api/profile/reports` (generic status only), `GET /api/profile/appeals`, and `POST /api/profile/appeals` for moderated posts/profiles.
6. **Task74 Governance Panel**: add query filters (`status`, `reason`, `target_type`, `verdict`, `q`) to `GET /api/admin/public-content/reports`; display `screen_verdict`, `screen_rule`, `target_revision`, and `appeals` queue; wire `approve_appeal` / `reject_appeal` / `reopen_report` actions with mandatory `reason`.

## 7. Verification Evidence (Strictly Serial)

All heavy runs ran **one at a time** on isolated Miniflare D1/R2 fixtures:

1. `node --test qa/task78/completion.test.mjs` — **PASS (2/2, 48.0s)** (`task-138`; earlier runs caught real `rewritePublicMediaRefs` double-pass bug and verified default-private `allow_search_index=false` behavior)
2. `node --test qa/task78/backend-complete.test.mjs` — **PASS (2/2, 29.4s)** (`task-142`)
3. `node --test qa/task78/public.test.mjs` — **PASS (2/2, 26.3s)** (`task-146`)
4. `node local-backend/test_task50_profile_js.mjs` — **PASS (6/6 groups, 52s)** (`task-150`)
5. `npm run cf:check` — **PASS** (`wrangler 4.118.0`, `Compiled Worker successfully`)

## 8. Migration & Rollback Plan

- **Candidate migration**: `cloudflare/migrations/0088_task78_public_completion.sql` (confirm final numeric prefix with Codex before merge/deploy).
- **Safe rollout**: apply `0088` after `0087`, deploy backend code with `TASK78_PUBLIC_STUDY=0` (default OFF), run smoke checks, then enable `TASK78_PUBLIC_STUDY=1` only after Codex UI integration and owner release gates pass.
- **Rollback**: set `TASK78_PUBLIC_STUDY=0` to immediately disable study copy/preview/screening extensions while keeping Task50 profiles, existing independent copies, and media intact. Because `0088` only adds new `task78_*` tables and alters zero existing tables, reverting the code commit requires no destructive rollback.

## 9. Requirement Coverage Matrix

| Area | Requirement | Status |
| --- | --- | --- |
| 1. Publishing | Default private, explicit public opt-in, word lists/notes, public/unlisted/private, history snapshots, stable IDs/version tokens, no private leak, Task50 SEO reuse | DONE (backend) |
| 2. Independent Copy | Copy preview, version/stale rejection (`409`), independent ownership/ID/attribution, no author learning history copied, withdrawal independence, idempotency, read-only Task26 study preview | DONE (backend) |
| 3. Media & Storage | Per-object ownership/public-auth check, opt-in persistent R2 copy metered via Task71, no dangling cross-owner URLs, Task72 freeze/quota handling, partial copy rollback, ref-safe permanent delete | DONE (backend) |
| 4. Report Screening | Post-publish report-triggered local rules only, zero paid AI, clear/refer split, political/vulgar/anatomy/teaching neutrality, XSS/malicious link check, dedup, anti-flood, version binding, anonymous isolation | DONE (backend) |
| 5. Governance & Feedback | Task74-aligned filtered queue, screening verdict/rule display, takedown/restore/reopen/appeals, real audit targets, Task34 notifications, reporter status isolation, private-draft admin guard | DONE (backend) |
| 6. Search & Revocation | Task35-normalized cross-author public search, private/unlisted/noindex excluded, index revocation events, `no-cache`/`no-store` headers, SW bypass (`/api/`, `/u/`), independent copies retained | DONE (backend) |
| 7. Contract & Docs | Full API, permissions matrix, schema, state machines, error codes, Codex UI checklist, migration & rollback plan | DONE |
| Pending External | Migration number confirmation, Codex UI/CSS/Android integration, Hosted Preview/CDN purge check, production rollout, CI on Draft PR | PENDING |
