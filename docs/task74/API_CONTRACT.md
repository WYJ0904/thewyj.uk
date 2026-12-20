# Task74 — Complete Dual-Site Admin Operations API Contract

**Baseline**: Aeris `codex/v70-1216-growth-review` (`b7066d12`), DS `codex/joint-task72-75-20261219` (`0fc12b07`).
**Existing Read-Only Endpoint Preserved**: `GET /api/admin/operations` (`functions/_lib/task74-operations.mjs`, `POST /api/internal/aeris-operations/v1`) remains untouched and fully compatible.
**All new admin routes**: `/api/admin/v74/*` (require authenticated Aeris admin or root owner, same-origin check, rate limiting, `Cache-Control: private, no-store`).
**All user consent routes**: `/api/account/support-access*` (require authenticated target user).

## Response Envelope

- Success: `200 { ok: true, ...data }` (or CSV download for `GET /api/admin/v74/finance/export?format=csv`).
- Error: `4xx/5xx { ok: false, code: string, error: string, retryable?: boolean, request_id?: string }`.
- Missing DS connectivity never fails Aeris reads: responses include `dsStatus: "available" | "unavailable" | "skipped"` and `ds: null` when degraded.

## 1. Unified Overview & Cross-Site Deduplication

| Method | Path | Query / Body | Description |
|---|---|---|---|
| `GET` | `/api/admin/v74/overview` | `?days=7\|30\|90\|365&product=all\|aeris\|ds` | Unified KPIs with zero-PII HMAC subject digest deduplication (`dedup.deduplicatedActiveUsers`, `sharedActiveUsers`, `exactCrossSiteDedup`), Aeris/DS metrics, risk counters, `smallSampleFloor: 10`. |

## 2. Unified Users & Memberships

| Method | Path | Query / Body | Description |
|---|---|---|---|
| `GET` | `/api/admin/v74/users` | `?q=&page=1&limit=25&product=all\|aeris\|ds` | Paginated minimal metadata for Aeris + DS users. |
| `GET` | `/api/admin/v74/users/:id` | — | Combined Aeris + DS user metadata, memberships, orders, active sessions, support grants. `impersonationAvailable: false`. |
| `POST` | `/api/admin/v74/users/:id/action` | `{ action, reason, grant?, includeDs?, operationId?, codeId?, membershipId? }` | Actions: `ban`, `unban`, `revoke_sessions`, `ds_restrict`, `ds_unrestrict`, `gift_code_revoke`, `membership_revoke`. `impersonate`/`login_as` hard-blocked (`403 impersonation_forbidden`). Root owner hard-protected (`403 root_protected`). |

## 3. Unified Wallet, Orders, Reconciliation & Manual Adjustments

| Method | Path | Query / Body | Description |
|---|---|---|---|
| `GET` | `/api/admin/v74/wallet/overview` | `?page=1&limit=25` | Aeris orders/pending ops + DS split balances/pending recharges/unknown holds + adjustments. |
| `GET` | `/api/admin/v74/wallet/orders` | `?product=all\|aeris\|ds&page=1&limit=25` | Paginated Aeris payment orders, refunds, and DS recharge orders. |
| `POST` | `/api/admin/v74/wallet/orders/review` | `{ orderId, decision: "resolve_dispute"\|"refund_required"\|"cancel", note, grant }` | 2FA-gated DS recharge order review/cancellation. |
| `GET` | `/api/admin/v74/wallet/ledger` | `?page=1&limit=25&subject=` | Paginated unified authoritative DS journal (`ds_wallet_journal`). |
| `GET` | `/api/admin/v74/wallet/reconciliation` | — | Aeris pending usage/membership ops + DS unknown holds and balance/journal mismatches. |
| `POST` | `/api/admin/v74/wallet/reconciliation/resolve` | `{ holdId, resolution: "release_no_charge", evidenceDigest, reason?, grant }` | 2FA-gated resolution of unknown DS holds with 64-hex evidence digest. |
| `GET` | `/api/admin/v74/wallet/adjustments` | `?page=1&limit=25` | Paginated immutable manual adjustment records. |
| `POST` | `/api/admin/v74/wallet/adjustments/preview` | `{ targetUserId, product, fundType: "paid"\|"gift", direction: "credit"\|"debit", amountMicros, currency: "CNY", giftExpiresAt?, sourceRef?, reason }` | Pre-validates against live DS ledger/holds/eligibility and returns single-use `confirmationToken` (5 min TTL). |
| `POST` | `/api/admin/v74/wallet/adjustments` | Same payload + `{ operationId, confirm: true, confirmationToken, grant }` | Executes signed double-entry adjustment on DS ledger. Strict idempotency by `operationId`; conflicting replay returns `409`; timeout marks `reconcile_required`. |
| `POST` | `/api/admin/v74/wallet/adjustments/:id/reverse` | `{ operationId, reason, grant }` | Appends balanced `reversal` entry referencing original posting (never mutates/deletes original). |

## 4. Dynamic Commercial Configuration

| Method | Path | Body | Description |
|---|---|---|---|
| `GET` | `/api/admin/v74/config` | — | Returns active config, version history, and audit log. |
| `POST` | `/api/admin/v74/config/drafts` | `{ draftId?, scope: "aeris"\|"ds"\|"both", patch?, config?, reason }` | Creates/updates validated draft with diff & impact preview. |
| `POST` | `/api/admin/v74/config/drafts/:id/preview` | `{ effectiveAt? }` | Returns diff, impact, and single-use `confirmationToken`. |
| `POST` | `/api/admin/v74/config/publish` | `{ draftId, reason, effectiveAt?, confirm: true, confirmationToken, grant }` | 2FA + confirmation publish (immediate or scheduled) with two-phase signed DS sync. Fail-safe keeps last trusted active version and emits a `critical` alert on DS sync failure. |
| `POST` | `/api/admin/v74/config/apply-scheduled` | — | Activates due scheduled config versions on both Aeris and DS. |
| `POST` | `/api/admin/v74/config/rollback` | `{ targetVersionNumber, reason, grant }` | Rolls back to any historical version (or `0` for baseline) by creating a **new monotonically higher** version number. |

## 5. User-Authorized Temporary Support Access

| Method | Path | Body | Description |
|---|---|---|---|
| `POST` | `/api/admin/v74/support-access/request` | `{ userId, scopes[], durationMinutes (15..1440), purpose, targetResources? }` | Admin requests scoped temporary access. Forbidden/E2EE scopes return `403 e2ee_forbidden`. |
| `GET` | `/api/admin/v74/support-access` | `?userId=&status=all\|requested\|active\|revoked\|expired\|rejected` | Lists support grant requests. |
| `POST` | `/api/admin/v74/support-access/:id/inspect` | `{ scope }` | Scoped read-only redacted metadata inspection. Checks active status, expiry, non-transferability, exact scope. Every allowed & denied call is append-only audited. |
| `POST` | `/api/admin/v74/support-access/:id/revoke` | `{ reason? }` | Admin early revocation. |
| `GET` | `/api/account/support-access` | — | User views requests, active grants, and full access audit history. |
| `POST` | `/api/account/support-access/:id/approve` | `{ confirm: true, scopes?, durationMinutes? }` | User explicitly approves (may narrow scope/duration, never widen). |
| `POST` | `/api/account/support-access/:id/reject` | `{ reason? }` | User rejects request. |
| `POST` | `/api/account/support-access/:id/revoke` | `{ reason? }` | User revokes active grant immediately. |

## 6. Complete Business Analytics, Operating Expenses & Export

| Method | Path | Query / Body | Description |
|---|---|---|---|
| `GET` | `/api/admin/v74/finance/analytics` | `?days=7\|30\|90\|365` or `?from=&to=` | Separates cashflow deposits, paid/gift wallet liability, realized membership & usage revenue (excluding pending & double-counted holds), refunds, gift face value, actual/estimated/missing AI & storage costs, platform-borne protection storage, amortized fixed expenses, gross/net profit, break-even (null when denominator 0 or margin <= 0), completeness status. |
| `GET` | `/api/admin/v74/finance/export` | `?format=json\|csv&days=...` | Audited export with CSV formula-injection neutralization (`'`, quoting). |
| `GET` | `/api/admin/v74/finance/expenses` | `?status=all\|active\|archived` | Lists fixed operating expenses. |
| `POST` | `/api/admin/v74/finance/expenses` | `{ name, category, amountMinor, currency, fxRateToCny?, fxSource?, fxObservedAt?, billingCycle, allocationStart, allocationEnd, evidenceRef?, note? }` | Creates operating expense entry with append-only audit. |
| `PATCH` | `/api/admin/v74/finance/expenses/:id` | Partial fields + `{ reason? }` | Updates active operating expense. |
| `POST` | `/api/admin/v74/finance/expenses/:id/archive` | `{ reason? }` | Archives operating expense (no destructive delete). |

## 7. AI, Storage, Growth, Public Moderation & Ops

| Method | Path | Query / Body | Description |
|---|---|---|---|
| `GET` | `/api/admin/v74/ai/overview` | `?days=7\|30\|90\|365` | Aeris Task70/76 + DS generations/supplier calls/OpenAI USD 100 grant budget. |
| `POST` | `/api/admin/v74/ai/models/policy` | `{ modelId, enabled, reason, grant }` | 2FA-gated DS model switch. Hard-blocks `allowCashBackfill: true`. |
| `GET` | `/api/admin/v74/storage/overview` | — | Aeris Task71/72 + DS storage summary and guardrails. |
| `GET` | `/api/admin/v74/storage/subjects/:id` | — | Minimized per-subject storage counts/bytes & protection state (no file bodies). |
| `POST` | `/api/admin/v74/storage/actions` | `{ action: "dry_run_cleanup_check", reason? }` | Hard-blocks `skip_protection`, `bypass_30d`, `arbitrary_delete`, `force_delete` (`403 storage_guardrail_violation`). |
| `GET` | `/api/admin/v74/growth/overview` | `?days=7\|30\|90\|365` | Anonymous aggregates, funnel ratios (`<10` suppressed), guest trial hashed counts, Task77 invites, DS growth counts. |
| `GET` | `/api/admin/v74/moderation/queue` | `?status=open\|resolved\|dismissed\|all&page=1&limit=25` | Public Task50/78 reports + DS `ds_abuse_reports`. Zero private KB exposure. |
| `POST` | `/api/admin/v74/moderation/action` | `{ source: "aeris"\|"ds", reportId, decision?, note? }` | Resolves or dismisses public reports with audit. |
| `GET` | `/api/admin/v74/ops/overview` | — | Task31 incidents, Task25 flags/kill switches, pending ops, Task74 alerts, channel configuration flags (zero secrets). |

## 8. Alert Center & Audit Chain

| Method | Path | Query / Body | Description |
|---|---|---|---|
| `GET` | `/api/admin/v74/alerts` | `?status=&severity=&page=1&limit=25` | Alert events with delivery history and channel configs. |
| `GET` | `/api/admin/v74/alerts/channels` | — | Channel config list (`in_app`, `telegram`, `email`). |
| `PUT` | `/api/admin/v74/alerts/channels/:channel` | `{ enabled, minSeverity, mode, escalationMinutes, throttleMinutes, recipients[], grant }` | 2FA-gated channel config update. |
| `POST` | `/api/admin/v74/alerts/evaluate` | — | Evaluates real telemetry (Task31, failed config syncs, pending adjustments, DS wallet mismatches/unknown holds/unpriced calls), deduplicates/merges, escalates, auto-resolves recovered alerts, and delivers. |
| `POST` | `/api/admin/v74/alerts/:id/action` | `{ action: "claim"\|"acknowledge"\|"escalate"\|"resolve", note? }` | Lifecycle transition with audit & recovery notifications. |
| `POST` | `/api/admin/v74/alerts/deliveries/retry` | `{ eventId? }` | Retries failed deliveries (up to 4 attempts with exponential backoff). |
| `GET` | `/api/admin/v74/audit` | `?domain=&page=1&limit=25` | Paginated tamper-evident hash-chained audit entries. |
| `GET` | `/api/admin/v74/audit/verify` | — | Verifies sequential SHA-256 hash chain integrity. |

## 9. DS Internal Control Endpoint

- `POST /api/internal/aeris-admin/v1` (gated by `DS_ADMIN_CONTROL_ENABLED === "true"`, no browser `Origin`, max 64 KiB body).
- Required headers: `X-DS-Client`, `X-DS-Time` (±300s), `X-DS-Nonce` (22–64 base64url chars, single-use stored in `ds_task74_request_nonces`), `X-DS-Purpose`, `X-DS-Proof` (HMAC-SHA256 base64url using `DS_ADMIN_CONTROL_SECRET`).
- Purposes: `aeris-admin-read-v1`, `aeris-admin-write-v1`, `aeris-admin-wallet-adjust-v1`, `aeris-admin-config-v1`.
