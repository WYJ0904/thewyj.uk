# Task76 · Frontend Integration Contract (for Codex)

Version: `task76.permissions.v1`
Branch: `antigravity/task76-guest-completion`
Base: `origin/codex/v70-1216-growth-review` (`0321d932`)
Migrations: **None added** (reuses `0076_guest_trial.sql` + existing Task12/13/22/38/49/69/70/71/74 schemas)

> All UI, HTML, CSS, motion, copy, and Android native integration remain owned by Codex.

## 1. Common Headers & Security Rules

All `/api/trial76/*` endpoints:
- Method: `POST` only (no query string allowed)
- Headers:
  - `Origin: <same-origin>`
  - `X-Trial: 1`
  - `Content-Type: application/json`
- Response caching: `Cache-Control: private, no-store`
- Guest session cookie: `__Host-aeris-guest` (`Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=86400`)
- Never send client-supplied owner IDs, permissions, AI costs, or grading booleans as trusted input.
- When `TASK76_GUEST !== '1'` or `TASK76_SECRET.length < 32`:
  - `POST /api/trial76/session` → `200 { ok: true, enabled: false }`
  - `POST /api/trial76/archive` → `200 { ok: true, enabled: false }`
  - `POST /api/trial76/permissions` → `200 { ok: true, enabled: false, permissions: { mode: "anonymous", ... } }`
  - All other `/api/trial76/*` → `404 trial_disabled`

## 2. Endpoints Reference

| Endpoint | Auth | Request Body | Success Response | Key Error Codes |
| --- | --- | --- | --- | --- |
| `POST /api/trial76/session` | Guest / Anon | `{}` | `{ ok, enabled, ai, expiresAt, remainingMs, serverTime, budget }` + `Set-Cookie` | `403 trial_guest_only`, `429 trial_throttled` |
| `POST /api/trial76/permissions` | Any (anon/guest/user) | `{}` | `{ ok, enabled, permissions }` | `403 trial_origin` |
| `POST /api/trial76/budget` | Guest cookie | `{}` | `{ ok, budget, expiresAt, remainingMs, serverTime }` | `401 trial_expired`, `403 trial_guest_only` |
| `POST /api/trial76/profile` | Guest cookie | `{}` | `{ ok, serverTime, expiresAt, remainingMs, profile: { locale, language, quiz, history } }` | `401 trial_expired`, `403 trial_guest_only` |
| `POST /api/trial76/preferences` | Guest cookie | `{ locale, language? }` | `{ ok, locale, expiresAt, remainingMs }` (never extends `expiresAt`) | `400 trial_locale`/`trial_input`, `401 trial_expired` |
| `POST /api/trial76/study` | Guest cookie | `{ locale, language, count, correct, items? }` | `{ ok: true }` | `400 trial_input`/`trial_locale`, `401 trial_expired` |
| `POST /api/trial76/lessons` | Guest cookie | `{}` | `{ ok, lessons: [...], catalog: { freeAfterSignupLevels, memberOnlyLevels, slots } }` | `401 trial_expired`, `429 trial_throttled` |
| `POST /api/trial76/answer` | Guest cookie | `{ lesson, exercise, answer }` | `{ ok, progress, summary, explanation, recordedCorrect, duplicate }` | `401 trial_expired`, `409 trial_answer` |
| `POST /api/trial76/ask` | Guest cookie | `{ id: uuid, locale, question, model?, useCache? }` | `{ ok, answer, cached, replayed, model, costMicros, budget }` | See Section 4 |
| `POST /api/trial76/clear` | Guest cookie | `{}` | `{ ok, cleared, sharesRevoked, grantsRevoked, uploadsAborted }` + clears cookie | `403 trial_guest_only`, `429 trial_throttled` |
| `POST /api/trial76/received` | Public (grant token) | `{ grant }` | `{ ok, duplicate, cleanupPending }` | `400 trial_input`, `409 trial_receipt` |
| `POST /api/trial76/archive` | Signed-in user | `{}` | `{ ok, serverTime, claimedAt, profile, summary, inheritance }` | `401 trial_auth` |
| `POST /api/trial76/claim` | Signed-in owner only | `{}` | `{ ok, transferredIds?, alreadyClaimed?, claimedAt, inheritedShares, pendingShares, skippedShares }` | `401 trial_auth`, `404 trial_not_claimed`, `413 trial_capacity_insufficient` |
| `POST /api/register` | Anon + guest cookie | Standard Task12 fields | Atomically claims valid guest session + eligible unacknowledged shares inside Task12 registration batch | Standard Task12 errors |
| `GET /api/admin/operations?days=7\|30\|90` | Admin (Task74) | Query `days` | Adds `aeris.guest` (anonymous aggregates only) | `403`, `429` |

### Existing Reused Endpoints (Unchanged Contracts)
- **Temporary File Transfer (`task22`)**: `/api/transfer/capabilities`, `/api/transfer/uploads`, `/api/transfer/uploads/files`, `/api/transfer/uploads/:sid/files/:fid/parts/:n`, `/api/transfer/uploads/:sid/complete`, `/api/transfer/shares/:id/authorize`, `/api/transfer/shares/:id/download` (max `100,000,000` bytes, 1 file, max 30 min, one-time download, receipt via `POST /api/trial76/received`).
- **Temporary E2E Encrypted Rooms (`task38`)**: `/api/temporary/room/{create,join,sync,publish,file,part,download,manage}` (protocol `openpgp-v1`, max 4 concurrent per day-tag, 30 min, attachment ciphertext max `100,000,000` bytes, messages free, zero server plaintext/keys, receipt via `file` action `'received'`).
- **Formal Courses (`task49`)**: `/api/curriculum/*` remains strictly authenticated (guests get `401`). Free levels (`starter`, `jlpt_n5`, `jlpt_n4`, `cefr_a1`, `cefr_a2`) unlock immediately upon registration; member levels (`jlpt_n3..n1`, `cefr_b1..c2`) require active Task13 language entitlement.

## 3. Workspace Permission Matrix (`permissions.features`)

Each entry has `{ id, area, tier, route, apis, allowed, reasonCode, nextAction, ... }`:

| `id` | `tier` | `route` | Unlocked When | `nextAction` when locked |
| --- | --- | --- | --- | --- |
| `public_home` | `public` | `/` | Always (`seoIndexable: true`) | `none` |
| `public_legal` | `public` | `/privacy` | Always (`seoIndexable: true`) | `none` |
| `public_study_read` | `public` | `/u/:handle` | Always (`seoIndexable: true`) | `none` |
| `local_quiz_tools` | `public` | `/trial` | Always (`freeLocal: true`, `countsAi: false`) | `none` |
| `guest_trial_session` | `guest` | `/trial` | Unauthenticated & `TASK76_GUEST=1` | `retry_later` / `none` |
| `guest_trial_lessons` | `guest` | `/trial` | Valid guest session | `open_trial` |
| `guest_trial_ai` | `guest` | `/trial` | Valid guest session + AI enabled + budget remaining | `open_trial` / `retry_later` / `wait_reset` |
| `guest_temp_transfer` | `guest` | `/transfer` | Valid guest session + Task22 enabled | `open_trial` / `retry_later` |
| `guest_temp_room` | `guest` | `/tools/rooms` | Valid guest session + Task14 enabled | `open_trial` / `retry_later` |
| `curriculum_free` | `registered` | `/learning` | Signed-in + Task49 enabled | `register` |
| `trial_archive` | `registered` | `/trial` | Signed-in + `TASK76_GUEST=1` | `register` |
| `account_transfer` | `registered` | `/transfer` | Signed-in + Task22 enabled | `register` |
| `account_knowledge` | `registered` | `/knowledge` | Signed-in | `register` |
| `account_finance` | `registered` | `/finance` | Signed-in | `register` |
| `public_study_copy` | `registered` | `/u/:handle` | Signed-in | `register` |
| `curriculum_member_jp` | `member` | `/learning` | Signed-in + JP entitlement (or admin) | `register` / `upgrade_member` |
| `curriculum_member_en` | `member` | `/learning` | Signed-in + EN entitlement (or admin) | `register` / `upgrade_member` |
| `paid_external_ai` | `member` | `/ai/settings` | Signed-in + language entitlement (or admin) | `register` / `upgrade_member` |
| `member_room_create` | `member` | `/tools/rooms` | Signed-in + Task14 enabled (existing owner rule preserved) | `register` |

## 4. Guest AI Budget State Machine & Error Codes

- Only model allowed: `@cf/ibm-granite/granite-4.0-h-micro` (Workers AI basic). Passing any other `model` → `403 trial_model_forbidden`.
- Dual per-IP daily caps (Beijing UTC+8 day, HMAC-SHA256 daily-rotated tag, no raw IP stored):
  - `maxCallsPerDay = 10`
  - `maxCostMicrosPerDay = 20,000` (¥0.02)
- Site-wide independent guest pool (no wallet, no debt):
  - Daily: `5,000,000` micros (¥5)
  - Monthly: `150,000,000` micros (¥150)
- Exact transitions in `task76_ai`:
  1. `admitGuest` atomically inserts `status='held'`, `cost=ceiling`.
  2. Pre-dispatch abort or confirmed non-billed error (`error.billed === false`) → `DELETE` row (releases call slot + held micros).
  3. Supplier success (supports both legacy `{ response, usage }` and OpenAI-compatible `chat.completion` envelopes) with valid `prompt_tokens > 0`, `completion_tokens > 0`, and `0 <= cost <= ceiling` → `UPDATE status='done', cost=<actual>`.
  4. Post-dispatch error, timeout, missing usage, or `cost > ceiling` → `UPDATE status='review'` (retains `cost=ceiling`; never auto-released).
  5. Stale `held` (> 5 minutes) is promoted to `status='review'` by `sweepTrial`.

| HTTP | Error Code | Retryable | Frontend Action |
| --- | --- | --- | --- |
| `401` | `trial_expired` | No | Prompt to start a new trial session or register |
| `403` | `trial_model_forbidden` | No | Force basic model; show upgrade-for-external-models copy |
| `403` | `trial_guest_only` | No | Switch to authenticated workspace / `/api/trial76/archive` |
| `409` | `trial_idempotency_conflict` | No | Generate a new UUID for the new question |
| `409` | `trial_ai_in_progress` | Yes | Show pending state; retry later with the **same** UUID |
| `429` | `trial_budget_ip_calls` | No | Show `0/10 calls remaining today`, reset at `budget.resetsAt` |
| `429` | `trial_budget_ip_cost` | No | Show daily ¥0.02 cap reached, reset at `budget.resetsAt` |
| `429` | `trial_budget_site_daily` | No | Show guest trial pool paused until tomorrow (`budget.resetsAt`) |
| `429` | `trial_budget_site_monthly` | No | Show guest trial pool paused until next month |
| `503` | `trial_ai_review_pending` | No | Do **not** re-dispatch with same UUID; explain previous result unconfirmed |
| `503` | `trial_ai_cancelled` / `trial_ai_rejected` | Yes | Safe to retry (slot & hold were released) |
| `503` | `trial_pricing_unavailable` | Yes | Pricing/FX verification unavailable; try again later |
| `503` | `ai_unavailable` | Yes | Workers AI disabled/unbound; local tools still usable |

> Note: Guests receive boolean `siteDailyAvailable`/`siteMonthlyAvailable` and `siteStatus`, **never** raw site-wide spend totals. Exact spend/remaining micros are restricted to `GET /api/admin/operations` (`aeris.guest`).

## 5. Codex UI Integration Checklist

1. **Guest Navigation**: Fetch `POST /api/trial76/permissions` on entry, account switch, or tab focus. Route locked items with `reasonCode` + `nextAction` (`open_trial` / `register` / `upgrade_member` / `wait_reset`).
2. **Lesson Trial Panel**: Use `POST /api/trial76/lessons` to show `lessons` plus `catalog.slots` status (`available` / `unpublished` / `disabled` / `review_required`). On submit, reuse `duplicate`, `recordedCorrect`, `summary.wrongExercises`, and `explanation`.
3. **AI Budget Display**: Render `budget.ipUsage.callsRemaining / 10`, remaining cost from `20,000` micros, `budget.resetsAt` (UTC→local), and `budget.siteStatus`. Keep reusing the same request UUID on interrupted calls (already implemented in `6be43584`); handle `409 trial_ai_in_progress` and `503 trial_ai_review_pending` without generating a new UUID automatically. Pass `useCache: true` only when the user intentionally re-asks an identical question.
4. **Clear Guest Data**: Offer an explicit confirmation dialog calling `POST /api/trial76/clear`, then clear local drafts/caches. Explain that cleared data cannot be recovered on signup.
5. **Registration & Inheritance Flow**:
   - After signup via `POST /api/register`, call `POST /api/trial76/archive` to display `summary` (trial quiz + lessons + wrong items) and `inheritance` (`inheritedShares`, `pendingShares`, `skippedShares` with reasons `expired` / `acknowledged` / `revoked`).
   - If `inheritance.pendingShares.length > 0`, show a retry button calling `POST /api/trial76/claim`. On `413 trial_capacity_insufficient`, show `details.requiredBytes` vs `details.remainingBytes` and link to storage management.
6. **Multi-Tab & Shared Computer Isolation**: Compare `serverTime`/`expiresAt` across tabs; clear in-memory trial state immediately on `trial_guest_only`, account login/logout, or `clear`.
7. **Task74 Admin Dashboard**: Render `aeris.guest` (when non-null): active/expired/claimed sessions, daily/monthly budget used & remaining, quote-calculated cost vs review anomalies, cleanup failure counters, and explicit `insufficient_data` / `no_data` / `schema_missing` states (do not render `null` `inheritRate` as `0%`).
