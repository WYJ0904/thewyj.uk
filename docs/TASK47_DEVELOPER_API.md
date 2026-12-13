# Aeris Task 47 — Read-Only Developer API (`v1`) & Developer Center

## 1. Phase 1 Scope & Endpoint Selection

Phase 1 exposes **two low-sensitivity, read-only endpoints** under `/api/v1/`:

1. **`GET /api/v1/tools`** (Scope: `tools:read`)
   - **Purpose**: Publicly discoverable online tool directory metadata (103 active catalog tools across `text`, `file`, `image`, `random`, and `temporary`, excluding retired entries such as `temporary-file`).
   - **Whitelisted Fields**:
     - `id` (stable public slug, e.g. `json-format`)
     - `category` (`text` | `file` | `image` | `random` | `temporary`)
     - `category_name` (localized category label)
     - `name` (localized tool title)
     - `description` (localized summary)
     - `web_path` (`/tools/<id>` or `/transfer`)
     - `execution_mode` (`local` | `cloud`)
   - **Query Parameters**: `lang` (`zh-CN` | `en` | `ja`), `category`, `q` (max 80 chars), `limit` (`1..200`). Unknown or duplicate query parameters return `400 invalid_query_parameter`.
   - **Entitlement**: Active non-deleted, non-banned, non-restricted account.

2. **`GET /api/v1/favorites`** (Scope: `favorites:read`)
   - **Purpose**: Read the token owner's active pinned and favorited tool IDs (excluding retired tools).
   - **Whitelisted Fields** (strictly two fields per item; `tool_name`, `category`, `web_path`, `favorited_at`, and `updated_at` are intentionally omitted):
     - `tool_id` (string)
     - `pinned` (boolean)
   - **Query Parameters**: `lang` (`zh-CN` | `en` | `ja`), `pinned_only` (`true` | `false`).
   - **Entitlement**: Requires `tools_access` entitlement (evaluated live from Task 13 memberships/overrides on every request).

### Excluded Data Categories (Intentionally Not Exposed in Phase 1)
- **Saved Tool Configs & Workflows (`task15_saved_tool_configs`)**: May include user-supplied strings (such as watermark text or workflow definitions) and internal record IDs.
- **Recent Tool Usage & Learning History (`task15_tool_recent_usage`, `task11_*`, `task26_*`)**: Behavioral and learning privacy data.
- **Finance, Payment Notifications, Clipboard, Shares, Encrypted Rooms, Security/Sessions, Admin (`task16_*`, `task21_*`, `task36_*`, `task14_*`, `task22_*`, `task38_*`, `task12_*`, `task27_*`, `task18_*`, `task31_*`, `task32_*`)**: High-sensitivity personal, financial, authentication, or operational records.
- **Write APIs, OAuth Provider, Webhooks, SDKs, Plugin Store**: Explicitly deferred until external integration demand is validated.

---

## 2. Authentication, Token Lifecycle & Isolation

- **Bearer-Only External Auth**: `/api/v1/*` accepts **only** `Authorization: Bearer aeris_pat_<token>`.
  - Requests relying on Cookies (even valid `wyj_web_download` / `__Host-wyj_app_access` cookies) are rejected with `401 cookie_auth_not_accepted`.
  - Requests passing credentials in URL query parameters (`token`, `access_token`, `api_key`, `apikey`, `key`, `auth`, `session`, `bearer`, `secret`) are rejected with `400 query_token_forbidden`.
- **Irreversible Storage & One-Time Display**:
  - Tokens are generated with 256-bit CSPRNG entropy (`aeris_pat_` + base64url).
  - Plaintext is returned **once** upon creation (`POST /api/developer/tokens`) and never stored or logged.
  - D1 stores only an irreversible `sha256$<hex>` verifier (`sha256(aeris_pat_v1:<token>)`) and a masked display prefix (`aeris_pat_xxxxxx...xxxx`).
- **Immediate Revocation & Live Verification**:
  - Every `/api/v1/*` request queries D1 directly for token status (`active` vs `revoked`), `expires_at`, account `deleted`/`banned` flags, Task 44 `restriction_until`, scope inclusion, and live Task 13 entitlements.
  - Revoking a token in the Developer Center (`/account#developer` or `/developer`) takes effect immediately.
- **Portal Auth Isolation**:
  - Management endpoints (`/api/developer/*`) use Aeris in-app session authentication (`resolveTask12Account`), `sameOriginResult`, and `X-Aeris-Session-Context`, never Bearer PATs.

---

## 3. Rate Limits, Daily Quotas & Retention

- **Account-Level & Token-Level Enforcement**:
  - Default limits (configurable via environment variables):
    - Account rate limit: `30` requests / `60s` (`TASK47_API_ACCOUNT_RATE_LIMIT`)
    - Per-token rate limit: `20` requests / `60s` (`TASK47_API_TOKEN_RATE_LIMIT`)
    - Account daily quota: `500` requests / UTC day (`TASK47_API_ACCOUNT_DAILY_QUOTA`)
    - Per-token daily quota: `300` requests / UTC day (`TASK47_API_TOKEN_DAILY_QUOTA`)
    - Active token limit: `10` active tokens / account (`TASK47_API_TOKEN_LIMIT_PER_USER`)
  - Account limits are checked **before** per-token limits, so creating multiple tokens cannot bypass the account ceiling.
  - Exceeding any limit returns HTTP `429` with `Retry-After` and `X-RateLimit-*` / `X-Quota-*` headers.
- **Privacy & Log Retention**:
  - `task47_api_call_logs` stores only timestamp, normalized endpoint path, HTTP method, checked scope, status code, outcome/error code, latency (ms), redacted `request_id`, and masked `token_prefix`. Never stores raw tokens, query values, request bodies, or response bodies.
  - Task 30 retention cleanup purges `task47_api_call_logs` after **14 days** and daily usage counters after **35 days**.
  - Account deletion (`task12_users.deleted = 1` or Task 30 account erasure) immediately revokes all tokens and deletes call logs and daily counters.

---

## 4. Versioning & Error Codes

- **Versioning**:
  - Endpoints are path-versioned under `/api/v1/`.
  - Clients may optionally send `X-Aeris-API-Version: 1` (or `v1`). Unsupported versions return `400 unsupported_api_version`.
  - Responses include `X-API-Version: 1` and `X-API-Deprecated: false`.
  - Additive fields within `v1` are backward-compatible; breaking schema removals or type changes require a new `/api/v2/` prefix and deprecation window.

| HTTP | Code | Meaning |
| --- | --- | --- |
| `400` | `invalid_query_parameter` | Unknown, duplicate, or invalid query parameter |
| `400` | `query_token_forbidden` | Token passed in URL query parameter |
| `400` | `unsupported_api_version` | Unsupported `X-Aeris-API-Version` header |
| `401` | `bearer_token_required` | Missing `Authorization: Bearer` header |
| `401` | `cookie_auth_not_accepted` | Cookie sent without Bearer token |
| `401` | `api_token_invalid` | Malformed or unknown Bearer token |
| `401` | `api_token_revoked` | Token has been revoked |
| `401` | `api_token_expired` | Token has passed `expires_at` |
| `403` | `api_scope_denied` | Token lacks required scope (`tools:read` / `favorites:read`) |
| `403` | `membership_required` | Account lacks `tools_access` entitlement |
| `403` | `account_restricted` / `account_banned` | Account is restricted or banned |
| `405` | `method_not_allowed` | Non-GET/HEAD request to read-only endpoint |
| `429` | `api_account_rate_limited` / `api_token_rate_limited` | Minute window rate limit exceeded (`Retry-After`) |
| `429` | `api_account_quota_exceeded` / `api_token_quota_exceeded` | Daily UTC quota exceeded (`Retry-After`) |
| `503` | `developer_api_disabled` | Feature flag or kill switch disabled |

---

## 5. Runnable `curl` Examples & OpenAPI

- **OpenAPI 3.1.0 Spec**: `GET /api/v1/openapi.json` (static reference copy: `docs/task47-openapi.json`).
- **Synthetic Sandbox**: `GET /api/developer/sandbox?endpoint=tools&lang=en` (returns synthetic payloads only).

```bash
# 1. Read public tool directory
curl -sS \
  -H "Authorization: Bearer aeris_pat_YOUR_TOKEN_HERE" \
  -H "X-Aeris-API-Version: 1" \
  "https://thewyj.uk/api/v1/tools?lang=en&category=text&limit=5"

# 2. Read personal tool favorites
curl -sS \
  -H "Authorization: Bearer aeris_pat_YOUR_TOKEN_HERE" \
  -H "X-Aeris-API-Version: 1" \
  "https://thewyj.uk/api/v1/favorites?lang=en&pinned_only=true"

# 3. Fetch OpenAPI 3.1 specification
curl -sS "https://thewyj.uk/api/v1/openapi.json"
```

---

## 6. Migration & Rollback Plan

- **Forward Migration**:
  - Apply `cloudflare/migrations/0062_task47_api_tokens.sql` (`CREATE TABLE IF NOT EXISTS` / `CREATE TRIGGER IF NOT EXISTS` only; zero alterations to `task12_users` or existing tables).
  - Feature flag `TASK47_DEVELOPER_API_ENABLED` remains `"false"` in `wrangler.jsonc` `env.production.vars` until formal release approval.
- **Immediate Runtime Rollback**:
  1. Set `TASK47_DEVELOPER_API_ENABLED = "false"` or toggle Task 25 flag `developer_api_read` kill switch (`kill_switch = 1`) — immediately blocks all `/api/v1/*` requests with `503 developer_api_disabled`.
  2. No existing tables or routes are mutated by Task 47; reverting the commit cleanly removes `/api/v1/*`, `/api/developer/*`, and the Developer Center UI tab without impacting existing web login, tools, finance, or Android clients.
