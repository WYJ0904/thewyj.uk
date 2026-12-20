# Task74 — UI Integration Contract (For Codex Frontend Implementation)

No UI, HTML, CSS, client JS, `sw.js`, or Android files were modified in this backend PR. Codex can wire the admin console directly to `/api/admin/v74/*` and `/api/account/support-access*` while preserving the existing Aeris design system, trilingual i18n, and `GET /api/admin/operations`.

## Recommended Navigation-to-API Mapping

| Admin Tab / Panel | Primary API Endpoints | Key UI States |
|---|---|---|
| Overview (74-B1) | `GET /api/admin/v74/overview?days=&product=` (plus existing `GET /api/admin/operations`) | Show `dsStatus === 'unavailable'` banner without hiding Aeris data; show `—` for `null` (never `0`); suppress ratios when `status === 'suppressed_small_sample'`. |
| Users & Memberships (74-B2) | `GET /api/admin/v74/users`, `GET /api/admin/v74/users/:id`, `POST /api/admin/v74/users/:id/action` | Disable ban/delete/demote controls on `isRootOwner: true`; never render an "impersonate/login as user" button; prompt Task27 2FA for destructive actions. |
| Wallet & Orders (74-B3) | `GET /api/admin/v74/wallet/overview`, `orders`, `ledger`, `reconciliation`, `adjustments`, `POST .../orders/review`, `.../reconciliation/resolve`, `.../adjustments/preview`, `.../adjustments`, `.../adjustments/:id/reverse` | Two-step confirmation modal for manual adjustment: render `preview` (balance before/after, holds, gift lots), require explicit confirm checkbox + Task27 2FA grant (`wallet_adjust:<operationId>`). On timeout/`reconcile_required`, lock `operationId` and show "Reconcile" rather than retry with a new ID. |
| Business Analytics (74-B4) | `GET /api/admin/v74/finance/analytics`, `GET /api/admin/v74/finance/export?format=csv\|json`, `GET/POST/PATCH /api/admin/v74/finance/expenses`, `POST .../archive` | Clearly separate **Cashflow**, **Wallet Liability**, **Realized Revenue**, **Gift Face Value**, **Direct Costs (Actual vs Estimated vs Missing)**, **Fixed Expenses**, **Gross/Net Profit**, and **Break-even**. Show `completeness` badge (`complete` / `partial_estimated` / `incomplete_unknown`) and `breakEvenPayingUsers: null` as unavailable. |
| AI Resources (74-B5) | `GET /api/admin/v74/ai/overview`, `POST /api/admin/v74/ai/models/policy` | Display `guardrails.openaiGrantHardCapUsd` ($100) and `allowCashBackfillForOpenAiGrant: false`. |
| Storage (74-B6) | `GET /api/admin/v74/storage/overview`, `GET /api/admin/v74/storage/subjects/:id`, `POST /api/admin/v74/storage/actions` | Never offer a "Skip 30-day protection" or arbitrary delete control; expose dry-run gate check only. |
| Growth & Funnel (74-B7) | `GET /api/admin/v74/growth/overview` | Show metric version, UTC+8 timezone, denominator labels, and sample-size suppression badge when `< 10`. |
| Public Moderation (74-B8) | `GET /api/admin/v74/moderation/queue`, `POST /api/admin/v74/moderation/action` | Display scope notice that only public/reported content is shown; never link to private knowledge bases. |
| Ops & Alerts (74-B9/B10) | `GET /api/admin/v74/ops/overview`, `GET /api/admin/v74/alerts`, `GET/PUT /api/admin/v74/alerts/channels/:channel`, `POST /api/admin/v74/alerts/evaluate`, `POST /api/admin/v74/alerts/:id/action`, `POST /api/admin/v74/alerts/deliveries/retry` | Display `skipped_unconfigured` honestly (distinct from `sent` and `failed`); allow claim/escalate/resolve and manual delivery retry. |
| Dynamic Config & Audit (74-A3) | `GET /api/admin/v74/config`, `POST /api/admin/v74/config/drafts`, `POST .../preview`, `POST .../publish`, `POST .../rollback`, `GET /api/admin/v74/audit`, `GET /api/admin/v74/audit/verify` | Two-step diff + impact preview before publish with optional `effectiveAt` scheduler; show fail-safe error if DS sync fails; show audit chain verification badge. |
| User Settings Consent Panel (74-A4) | `GET /api/account/support-access`, `POST .../approve`, `POST .../reject`, `POST .../revoke` | Show exact purpose, allowed scopes, expiry countdown, instant revoke button, and full access audit history (timestamps, admin ID, scope, outcome, redaction summary). |

## Error Handling Conventions

- `401` → prompt re-login.
- `403 root_protected` / `impersonation_forbidden` / `e2ee_decryption_forbidden` / `storage_guardrail_violation` → hard block toast with localized explanation.
- `403 stepup_required` / `stepup_invalid` → launch existing Task27 2FA step-up modal with exact `scope`.
- `409 confirmation_token_stale` → invalidate preview and require admin to re-preview.
- `502 ds_config_sync_failed` → inform admin that previous active config version remains live.
