# Task78 Backend Completion — Public Study Content Governance

Branch: `antigravity/v70-course-growth`
Base candidate: `9d46189e` (`origin/codex/v70-joint-review`) + merged `7ebdd852` (`43a9729c`, `91122818`)

## Scope & Boundaries

- Reuses the existing Task50 public profile, blog, private draft, media, RSS/sitemap, and report governance backend (`functions/_lib/task50-profile-service.mjs`, `functions/_lib/task50-profile-api.mjs`, `functions/_lib/task78-public.mjs`).
- **Post-publish, report-triggered screening only**: never proactively scans private knowledge bases, chats, uploaded files, or private drafts.
- **No social network features**: no follows, likes, comments, or feeds were added.
- **Zero UI/UX/CSS/Android changes** and **zero new D1 migrations** (`0086_task77_invite_events.sql` belongs exclusively to Task77).

## Requirement Coverage (11/11)

| # | Requirement | Status | Implementation & Verification |
| --- | --- | --- | --- |
| 1 | Public word lists, study notes & legal content lookup | DONE | `getPublicProfileBundle(env, handle, { category, q })` filters `aeris-word-list` / `aeris-study-note` and search terms (`qa/task78/backend-complete.test.mjs`). |
| 2 | Independent copy & source attribution | DONE | `createMyPost({ copy_public })` creates a separate private draft (`visibility: "private"`, `status: "draft"`, `allow_search_index: false`), returns `source_attribution` (`{ handle, slug, post_id, title, copied_at }`), and writes `task50_audit_logs` entry `action: "post_copied_from_public"`. |
| 3 | Target account quota & Task72 storage protection | DONE | `runCreate` in `task50-profile-service.mjs` enforces `getTask50QuotaConfig` (`maxPosts`, `maxPostsPerDay`) **and** `protectedStorage(env, account.id)` (`403 storage_protected`) directly at the service layer (not only API layer). Fail-closed (`STORAGE_UNAVAILABLE`) when `TASK72_STORAGE === "1"` and `task71_control.enabled !== 1`. |
| 4 | Attachment/media stripping & object access auth | DONE | Copy strips Markdown images (`![alt](...)`), Markdown links pointing to `/api/public-media/...`, and bare `/api/public-media/[A-Za-z0-9_-]{8,96}` references so media ownership is never transferred. `servePublicMedia` allows public access only while the owning post is published and returns `null` (404) after withdrawal. |
| 5 | Duplicate-request idempotency | DONE | `createMyPost({ copy_public }, { idempotencyKey })` replays the existing copy (`idempotent_replay: true`) for matching source and rejects conflicting source reuse with `409`. |
| 6 | Author withdrawal/deletion vs independent copy | DONE | `withdrawMyPost` and `deleteMyPost` (`permanent: false` and `permanent: true`) revoke public post and media access (`404`) while the recipient's copied private draft stays intact and editable. |
| 7 | Report-triggered lightweight script screening & neutrality | DONE | `screenPublication` runs only on submitted reports against accessible public/unlisted content. Political criticism, vulgar vocabulary, anatomical terminology, and general JP/EN teaching terms return `"clear"`. **Caveat documented**: literal scam-conduct phrases such as `"transfer money"` still trigger `"contact"` per the intentional fraud-conduct regex — `"contact"` only refers the report to manual human review, **never** auto-deletion. |
| 8 | Malicious/duplicate report flood suppression | DONE | `recordScreening` in `task78-public.mjs` suppresses identical duplicate reports (`target_type`, `target_id`, `reason`) from the same signed-in reporter with matching empty details within 10 minutes when `!details`, returning `{ ..., duplicate: true }` without inserting spam rows. Anonymous users never receive a previous report identifier based on a shared IP. Supplementary `details` or a different `reason` creates a fresh report for manual review. |
| 9 | Human review, takedown, restore, reopen & audit | DONE | `moderatePublicContentAdmin` supports `takedown_post`, `restore_post`, and newly added `reopen_report` (requires mandatory `reason`, sets `status = 'open'`, `resolved_at = ''`, audits `admin_reopen_report`). `listPublicReportsAdmin` surfaces `admin_reopen_report` in the audit feed. |
| 10 | Public / unlisted / private isolation, cache & index consistency | DONE | Unlisted and private posts are excluded from public profile listings, `listIndexableSitemapEntries`, and `buildAuthorRssXml`. Copying unlisted or private posts fails with `404`. Public GET API returns `Cache-Control: no-store`. |
| 11 | XSS, CSRF & privilege boundary protection | DONE | Cross-origin non-GET requests (e.g., `POST /api/public/reports` with foreign `Origin`) are rejected with `403` and top-level `code: "cross_origin_rejected"`. Unauthenticated copy and non-admin moderation remain denied. |

## Verification Evidence (Strictly Serial)

All verification commands ran sequentially on isolated Miniflare D1/R2 fixtures:

1. `node --test qa/task78/public.test.mjs` — **PASS (2/2, 22.09s)** (`task-517`, after removing leading `--` comment lines from `0086_task77_invite_events.sql` for `qa/task40/browser-local.mjs`'s single-line `db.exec()` runner).
2. `node --test qa/task78/backend-complete.test.mjs` — **PASS (2/2, 24.07s)** (`task-569`). Note: test fixture enables `task71_control` before `seedStudy(on)` and inserts a matching `task71_media_pending` reservation row so the real Task71 trigger and fail-closed `protectedStorage` guard remain exercised intact.
3. `npm run cf:check` — **PASS** (`wrangler 4.118.0`, `Compiled Worker successfully`).

### Known Limits / Pending Integration

- UI controls for `source_attribution` display, `reopen_report` staff action, and browser E2E checks remain Codex Astra's scope.
- `screenPublication` literal scam-conduct heuristic (`"transfer money"`) refers to human review only; no external ML/LLM moderation API was added.
- Live production D1/R2, feature flags, and search engine caches were not modified.

## Migration & Rollback Plan

- **New D1 migrations**: None (Task78 reuses existing Task50/Task71/Task72 tables).
- **Rollback**: Set `TASK78_PUBLIC_STUDY=0` (disables public study copy/discovery extensions while keeping existing Task50 profiles and user-owned private drafts untouched). Reverting the Task78 commit restores prior behavior cleanly with zero schema changes.
