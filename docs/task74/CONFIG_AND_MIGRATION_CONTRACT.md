# Task74 — Dynamic Config, Migration & Activation Contract

## 1. Dynamic Commercial Config Schema (`task74.config.v1`)

Baseline defaults (version `0`, inherited V7.0 commercial contracts):
- `membership`: `specialtyMonthlyCents: 800`, `dualLanguageMonthlyCents: 2000`, `allAccessMonthlyCents: 3000`, `lifetimePublicSaleEnabled: false`
- `recharge`: `standardBonus888Micros: 112_000_000`, `memberBonus888Micros: 112_000_000`, `defaultGiftExpiryDays: 90`
- `ai`: `billingMultiplier: 1.0`, `memberDiscountMultiplier: 0.8`, `openaiGrantHardCapUsd: 100`, `allowCashBackfillForOpenAiGrant: false`, `guestDailyIpLimit: 10`, `guestDailyIpCostCents: 2`, `guestPlatformDailyBudgetCents: 500`, `guestPlatformMonthlyBudgetCents: 15000`
- `storage`: `expansionStepGb: 10`, `minExpansionGb: 10`, `maxExpansionGb: 1000`, `fixedPackageMultiplier: 2.0`, `memberMeteredMultiplier: 1.6`, `protectionDays: 30`
- `retention`: `freeDays: 180`, `specialtyDays: 240`, `fullMonthlyDays: 365`, `warningDaysBeforeDeletion: 7`, `backupGeneralDays: 30`, `backupFinanceDays: 180`
- `security`: `allowRootDemotion: false`, `allowRootDeletion: false`, `minPasswordLength: 8`
- `privacy`: `allowPrivateToPublicByConfig: false`, `allowE2eeDecryptionByAdmin: false`

### Immutable Guardrails (Enforced on Both Aeris & DS)
- OpenAI grant hard cap cannot exceed `100` USD; cash backfill forbidden.
- Storage expansion step fixed at `10` GB; protection period cannot be `< 30` days.
- Retention floors: `180 / 240 / 365` days.
- Lifetime public sale, root demotion/deletion, password `< 8` chars, private-to-public exposure, and admin E2EE decryption are strictly rejected.
- Historical orders retain original commitments; in-flight quotes remain locked; config changes never trigger destructive deletion.

### Two-Phase Sync, Scheduled Activation & Monotonic Rollback
1. Drafts are created/edited in `task74_config_versions` (`status='draft'`).
2. Publishing syncs canonical JSON + SHA-256 to DS (`aeris-admin-config-v1`) BEFORE activating on Aeris. If DS sync fails, Aeris marks the draft `publish_failed`, retains the last trusted active version, and emits a `critical` alert.
3. DS enforces monotonic `version_number` via trigger `ds_task74_config_monotonic`, preventing downgrade or replay.
4. Rollback NEVER deletes history or decrements versions — it publishes a **new monotonically higher** version carrying the target snapshot.

## 2. Coordinated Migration Numbers

| Repo | Migration | Preceding Head | Notes |
|---|---|---|---|
| Aeris (`thewyj.uk`) | `cloudflare/migrations/0087_task74_admin_console.sql` | `0086_task77_invite_events.sql` | New tables + append-only triggers only; zero edits to `0001`–`0086`. |
| DS (`ds.thewyj.uk`) | `migrations/0098_ds_task74_admin_console.sql` | `0097_ds_invite_refund_delivery.sql` | New `STRICT` tables + recreates `ds_wallet_lot_post` trigger to honor optional `ds_task74_gift_lot_terms` while keeping the exact 90-day default. |

Apply both migrations in isolated preview **before** enabling `DS_ADMIN_CONTROL_ENABLED=true`. Never apply to Production without backup, isolated restore drill, and Astra release coordination.

## 3. Production Activation & External Credential Prerequisites

All new channels and external integrations fail safe when unconfigured:

| Integration | Required Env / Binding | Current Behavior Without Creds |
|---|---|---|
| Dual-site admin control channel | Both repos: `DS_ADMIN_CONTROL_ENABLED="true"`, identical unique `DS_ADMIN_CONTROL_SECRET` (43-char base64url) | Returns `404` on DS; Aeris degrades gracefully (`dsStatus: "unavailable"`). |
| Telegram alert delivery | Aeris: `TASK44_TELEGRAM_BOT_TOKEN` + enabled `telegram` channel config + authorized chat ID | Records `skipped_unconfigured`; never fabricates `sent`. |
| Email alert delivery | Aeris: `EMAIL_SEND` binding + `WYJ_EMAIL_FROM` + enabled `email` channel config + authorized recipient | Records `skipped_unconfigured`; never fabricates `sent`. |
| Real R2 protection storage cost | Cloudflare Billing / R2 pricing interval evidence | `protectionPlatformBorne.costMicros` stays `null` (no invented cost). |
| Scheduled config / alert automation | Hook `applyDueScheduledConfigs(env)` and `evaluateTask74Alerts(env)` into existing scheduled Worker/Cron once enabled | Callable via `POST /api/admin/v74/config/apply-scheduled` and `POST /api/admin/v74/alerts/evaluate`. |
