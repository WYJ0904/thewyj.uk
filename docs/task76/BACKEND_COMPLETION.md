# Task76 · Backend Completion Report

- **Branch**: `antigravity/task76-guest-completion`
- **Base commit**: `0321d932e700b9dbd1ed66bb66023ed0c3b3af5b` (`origin/codex/v70-1216-growth-review`, includes `6be43584`)
- **Database migrations**: **None added** (no conflict with `0087` or other candidate migrations; reuses `0076_guest_trial.sql`)
- **Frontend contract**: [FRONTEND_CONTRACT.md](FRONTEND_CONTRACT.md)
- **Scope boundary**: Backend & contracts only. No UI/HTML/CSS/Android changes. No `#288` merge. No Task74/75/77/79 duplication. No production DB/flag/credential modifications.

## 1. Summary of Changes

1. **Shared Workers AI output normalization** (`functions/_lib/task70-providers.mjs`, `functions/_lib/task76-api.mjs`):
   - Extracted `normalizeCloudflareOutput` from `invoke` so Task76 properly reads both legacy `{ response, usage }` and OpenAI-compatible `chat.completion` envelopes returned by `@cf/ibm-granite/granite-4.0-h-micro` (closing the gap introduced after `0321d932`).
2. **Hardened Guest AI Budget & Idempotency** (`functions/_lib/task76-api.mjs`):
   - Added `askGuestDetailed` (keeping `askGuest` string/error contract backward-compatible).
   - Rejects any non-basic/external/paid `model` with `403 trial_model_forbidden`.
   - Enforces dual per-IP daily limits (10 calls AND 20,000 micros / ¥0.02) and site-wide guest pool (5,000,000 micros / ¥5 daily, 150,000,000 micros / ¥150 monthly) with exact diagnostic codes (`trial_budget_ip_calls`, `trial_budget_ip_cost`, `trial_budget_site_daily`, `trial_budget_site_monthly`).
   - Releases held row on pre-dispatch abort (`AbortSignal`) or confirmed non-billed error (`error.billed === false`); retains ceiling as `status='review'` on post-dispatch failure, timeout, missing usage, or `cost > ceiling`.
   - Distinguishes idempotency replay (`replayed: true, costMicros: 0`), conflict (`409 trial_idempotency_conflict`), in-flight (`409 trial_ai_in_progress`), and review-pending (`503 trial_ai_review_pending`).
   - Supports explicit opt-in session-scoped caching (`useCache: true`) without changing direct `askGuest` dispatch semantics.
   - Exposes `POST /api/trial76/budget` returning per-IP remaining quota and boolean site availability (no raw site spend leak to guests).
3. **Unified Workspace Permissions** (`functions/_lib/task76-permissions.mjs`, `functions/_lib/task76-api.mjs`):
   - Added `buildWorkspacePermissions` (`task76.permissions.v1`) covering `public`, `guest`, `registered`, and `member` features across learning & tools workspaces with real runtime status, `reasonCode`, `nextAction`, and retention contract.
   - Exposed via `POST /api/trial76/permissions` (also safe when `TASK76_GUEST` is off).
4. **Guest Lessons Catalog & Continuity** (`functions/_lib/task76-lessons.mjs`):
   - Added `trialLessonCatalog` reporting status for all 6 pinned first-lesson slots (`available` / `unpublished` / `disabled` / `review_required`), `freeAfterSignupLevels`, and `memberOnlyLevels`.
   - Enriched answers and lesson reload with `duplicate`, `recordedCorrect`, `answered`, `summary.wrongExercises`, and `summary.status` without ever leaking answers or explanations prior to submission.
5. **24h Retention, Explicit Clear & Capacity-Safe Registration Inheritance** (`functions/_lib/task76-guest.mjs`, `functions/_lib/task22-service.mjs`, `functions/_lib/task76-api.mjs`):
   - Added `POST /api/trial76/preferences` (updates locale/language without extending 24h `expires`).
   - Added `POST /api/trial76/clear` (`clearGuestData`) deleting the guest session (anonymizing AI Q&A via existing trigger while retaining monthly counters), revoking active guest shares & download grants, aborting active uploads, and clearing cookie so cleared data cannot resurrect on signup.
   - Added Task71 capacity guard to `registrationClaim` so inherited shares never exceed a new account's 1GB shared base when `task71_control.enabled = 1`, never duplicate files, and never extend original `expires_at`.
   - Added `retryGuestShareClaim` + `POST /api/trial76/claim` (owner-only recovery when shares were deferred by `trial_capacity_insufficient`; rejects cross-account claims with `404 trial_not_claimed` and never steals unclaimed sessions).
   - Made `acknowledgeTrial` idempotent on duplicate receipts (`duplicate: true`) and self-healing for `delete_pending` R2 cleanup failures.
   - Enriched `archive` with `summary` and `inheritance` (`inheritedShares`, `pendingShares`, `skippedShares`).
6. **Cleanup Receipt & Task74 Admin Integration** (`functions/_lib/task76-guest.mjs`, `functions/_lib/task76-operations.mjs`, `functions/_lib/task74-operations.mjs`, `cloudflare/task22-cleanup-worker.mjs`):
   - `sweepTrial` now flags stale `held` AI reservations (> 5 min) as `review` (retaining `cost=ceiling`), revokes lingering grants on expired/acknowledged guest shares, and returns a structured receipt.
   - `cloudflare/task22-cleanup-worker.mjs` isolates guest sweep errors and returns `guestCleanup` in its run result.
   - Added `readGuestOperations` returning strictly non-PII aggregates (zero raw IPs, tags, IDs, prompts, answers, or chat plaintext) and wired it into `readOperations` as `aeris.guest` with explicit `insufficient_data` / `no_data` / `schema_missing` states and `inheritRate: null` below 10 retained sessions.

## 2. Requirement Completion Matrix

| Area | Status | Notes |
| --- | --- | --- |
| 1. Workspace permissions matrix & route bypass prevention | **实际完成** (Backend) / **仍缺代码** (Frontend UI by Codex) | `POST /api/trial76/permissions` + formal Task49 401 bypass verified locally |
| 2. Guest lessons (6 pinned free first lessons, free-after-signup vs member) | **实际完成** (Backend) / **外部条件受限** (Task79 full packs) | `jp-starter-u1-l1` verified locally; other 5 slots honestly report `unpublished` until Task79 packs are approved & imported |
| 3. Guest AI budget (10 calls/¥0.02 per IP, ¥5/¥150 site, envelope, cache, release, review) | **实际完成** (Backend) / **仅缺真实验收** (Live Workers AI call) | Verified with isolated mock Workers AI envelopes & synthetic pricing; real Cloudflare AI inference/billing not executed |
| 4. Guest temp transfer (100MB, 30min, duplicate receipt, cleanup retry, Task71 inheritance) | **实际完成** (Backend) / **仅缺真实验收** (Live R2 cleanup schedule) | Verified with Miniflare R2, including simulated transient delete failure + duplicate receipt recovery |
| 5. E2E encrypted temp rooms (openpgp-v1, free messages, 100MB/30min, no plaintext) | **实际完成** (Backend) | Reused existing room protocol & owner rules; `qa/task76-room.mjs` passed |
| 6. 24h retention, clear, anti-resurrection, capacity-safe claim & retry recovery | **实际完成** (Backend) / **仍缺代码** (Frontend UI by Codex) | `clear`, `preferences`, `claim`, `archive` inheritance & cross-account isolation verified |
| 7. Scheduled cleanup receipt & Task74 admin stats | **实际完成** (Backend) / **仅缺真实验收** (Live cron & admin UI render by Codex) | `sweepTrial` receipt, stale `held` → `review`, and `aeris.guest` zero-PII aggregates verified |
| 8. Frontend contract & Draft PR | **实际完成** | See `docs/task76/FRONTEND_CONTRACT.md` |

## 3. Local Verification Evidence (Strictly Serial)

All test suites ran **one at a time** on isolated Miniflare D1/R2 fixtures:

| Command | Result | Duration |
| --- | --- | --- |
| `node --test qa/task76-guest.mjs` | **PASS (7/7)** | 39.3s |
| `node --test qa/task76-backend-complete.test.mjs` | **PASS (7/7)** | 33.5s |
| `node qa/task76-room.mjs` | **PASS** | ~11s |
| `node --test qa/task74-retention.test.mjs` | **PASS (4/4)** | 0.5s |
| `node --test local-backend/test_task69_billing.mjs` | **PASS (20/20)** | 69.6s |
| `npm run cf:check` | **PASS** (`Compiled Worker successfully`, wrangler 4.118.0) | — |

## 4. Migration & Rollback Plan

- **Migrations**: Zero new SQL migrations. Uses existing `0076_guest_trial.sql` tables and existing `CHECK` constraints (`held`, `done`, `review`).
- **Feature flags**: `TASK76_GUEST` remains default-off. Keep `TASK76_CLEANUP=1` enabled after disabling `TASK76_GUEST` until pending guest records drain.
- **Rollback**: Disable `TASK76_GUEST` (leaves cleanup active for existing expired sessions/shares) and revert the Task76 commits on this branch. Existing `task12_users`, `task22_shares`, `task69_usage`, `task71_grants`, and `task74` operations continue unaffected.
- **Not verified**: Real Workers AI inference & invoice reconciliation, production cron execution, real device cross-site registration, hosted preview/CI, and Codex frontend UI integration.
