# Task74 — Permissions, Security & Audit Contract

## 1. Role Parity & Root Owner Protection

- All Aeris admins (`role='admin'` via `task18_admin_roles` or `super_admin`) hold **equal business permissions** across `/api/admin/v74/*`.
- Live admin status is re-verified (`recheckTask74Admin`) **before returning** data from cross-site queries so mid-flight revocation returns `403`.
- Root owner (`role='super_admin'`) is strictly protected: cannot be banned, deleted, demoted, session-revoked by another admin, or targeted for manual wallet adjustment (`403 root_protected`).
- Admin self-adjustment is rejected on both Aeris and DS (`403 self_adjustment_denied`).
- User impersonation / "login as user" endpoints do not exist; attempting `action: "impersonate"` returns `403 impersonation_forbidden`.

## 2. Two-Factor Step-Up (Single-Use Task27 Grants)

Every high-risk mutation requires a valid, unconsumed Task27 step-up grant (`task27_challenges`, `kind='grant'`), bound to the exact session, user version, security version, and scope. `requireTask74StepUp` atomically consumes the grant via `atomic(db, guards)` so replaying a consumed grant always returns `403`.

| Action | Step-Up Scope |
|---|---|
| Manual wallet adjustment | `wallet_adjust:<operationId>` |
| Adjustment reversal | `wallet_reverse:<adjustmentId>` |
| Dynamic config publish | `config_publish:<draftId>` |
| Dynamic config rollback | `config_rollback:<targetVersionNumber>` |
| Recharge order review | `recharge_review:<orderId>` |
| Unknown hold resolution | `reconcile:<holdId>` |
| Model policy switch | `model_policy:<modelId>` |
| Alert channel config update | `alert_channel:<channel>` |
| User ban/unban/revoke/restrict/code/membership | `user_action:<action>:<targetUserId>` |

## 3. Single-Use Preview Confirmation Tokens

Manual wallet adjustments and dynamic config publishes additionally require:
1. Calling `/preview` to obtain a 5-minute single-use `confirmationToken` bound to `(actor_user_id, session_digest, action_kind, payload_sha256)`.
2. Passing `{ confirm: true, confirmationToken }` on execute. Any parameter mismatch or reuse returns `409 confirmation_token_stale`.

## 4. Cross-Site Secret Isolation & Replay Protection

- `DS_ADMIN_CONTROL_SECRET` (43-char base64url) is strictly isolated from:
  - `AERIS_DS_SSO_CLIENT_SECRET`
  - `DS_SHARED_WALLET_SECRET`
  - `DS_SHARED_STORAGE_SECRET`
  - `DS_ACCOUNT_ERASURE_SECRET`
  - `DS_OPERATIONS_SECRET`
- Reusing any secret across purposes causes immediate rejection on both Aeris and DS.
- Every signed request includes `X-DS-Nonce` in the HMAC string `[purpose, issuer, origin, clientId, timestamp, nonce, rawBody].join("\n")`. DS persists nonces atomically in `ds_task74_request_nonces`; replays return `403`.
- Browser `Origin` headers and HTTP redirects (`redirect: 'manual'` / `noFollow`) are rejected.

## 5. Temporary Support Access & E2EE Hard Block

- Allowed allowlist scopes: `learning_summary`, `finance_diagnostics`, `file_metadata`, `clipboard_metadata`, `ds_session_diagnostics`.
- Hard-blocked scopes: `e2ee_chat`, `e2ee_keys`, `raw_passwords`, `totp_secrets`, `impersonation`, `full_private_content`, and any scope containing `e2ee` or `decrypt` — always rejected (`403 e2ee_decryption_forbidden`), even if an active grant exists.
- Grants bind to the requesting admin (`granted_to_admin_id`) and cannot be transferred (`403 grant_not_transferable`).
- Duration bounded to 15–1440 minutes; immediate revocation clears `token_digest` and flips status to `revoked`.
- Both allowed and denied inspection attempts are written to append-only `task74_support_access_audit` with metadata only (zero private bodies or keys).

## 6. Append-Only Tamper-Evident Audit Chain

- Aeris `task74_audit_chain` chains every entry via SHA-256 (`entry_hash = sha256(prev_hash + fields)`), protected by `BEFORE UPDATE/DELETE` abort triggers. Verify integrity anytime via `GET /api/admin/v74/audit/verify`.
- DS `ds_task74_wallet_adjustments`, `ds_task74_gift_lot_terms`, and `ds_task74_admin_audit` are likewise protected by `BEFORE UPDATE/DELETE` abort triggers.
- Alert outbound text passes through `sanitizeAlertText`, redacting `Bearer ...` tokens and 32+ char token-like strings before Telegram or Email delivery.
