# Task 48 UI Baseline Restoration & Visual Regression Report

## 1. Root Cause & Resolution of P0 UI Discrepancy

- **Root Cause**: On isolated Preview (`thewyj-task48-preview`), the D1 `task25_feature_flags` table lacked seeded rollout rows (`p07_accessibility`, `adaptive_learning`, `mastery_score`, `adaptive_review`), so `GET /api/ui/features` returned `enabled: false, reason: "missing"` while live Production returned `enabled: true, reason: "public_stable"`. Because Aeris gates its V6.3 design system behind `data-p07-ui="enabled"`, Preview fell back to legacy pre-P07 styling even with identical HTML/CSS.
- **Resolution (Zero Hardcoding / Zero Prod Account Copy)**: Updated `qa/task48/provision-preview.mjs` (matching `qa/i06/provision-preview.mjs`) to seed `task25_feature_flags` in `aeris-task48-preview` with `enabled = 1, kill_switch = 0, channels = '["stable","beta","experimental"]', rollout_basis_points = 10000` without hardcoding feature gates in application logic or copying any Production user/account rows.

## 2. Production vs Preview Configuration Diff

Compared `env.production` vs `env.preview` in `wrangler.jsonc` and isolated Preview settings:

| Configuration Dimension | Production (`thewyj.uk`) | Isolated Preview (`thewyj-task48-preview`) | Allowed Delta Justification |
| --- | --- | --- | --- |
| `WYJ_ENVIRONMENT` | `"production"` | `"preview"` | Environment isolation |
| `WYJ_DB` (D1) | `wyj-cloud-production` (`11c288d8-...`) | `aeris-task48-preview` (`a996a90e-...`) | Storage isolation (plus seeded `task25_feature_flags` `public_stable`) |
| `WYJ_STORAGE` (R2) | `wyj-cloud-production` | `aeris-task48-preview-storage` | Storage isolation |
| `KNOWLEDGE_VECTORIZE` | `aeris-task48-prod-vectors` | `aeris-task48-preview-vectors` | Vector index isolation |
| `AERIS_DS_SSO_*` | `https://thewyj.uk`, `https://ds.thewyj.uk`, `ds-production-v1` | Preview SSO issuers/origins (`ds-task05-preview`) | Auth origin isolation |
| `TASK*_IMPORT_ENABLED` | `"false"` (legacy import closed) | `"true"` (in `env.preview` baseline) | Pre-existing test-harness flag configuration |
| P07 UI, Theme, Typography, Tokens, SW (`sw.js`), Workers AI (`@cf/mistralai/mistral-small-3.1-24b-instruct`), `TASK48_KNOWLEDGE_ENABLED` | `"true"` / Active | `"true"` / Active | **Matched identically** |

## 3. Strict UI Modification Boundaries

Verified via `git diff --stat origin/main -- index.html spatial-experience.css` (`index.html`: +32/-1 lines; `spatial-experience.css`: +28/-2 lines) and runtime inspection:

- **Changed Scope (Strictly Confined)**:
  1. `index.html`: Added `#knowledgeSearchModeSelect` (`hybrid`/`semantic`/`keyword`) inside `#knowledgeSearchForm` and `#knowledgeQaSection` (`#knowledgeAiQuotaSummary`, `#knowledgeQaScopeSelect`, `#knowledgeQaSelectedDocs`, `#knowledgeQaMessages`, `#knowledgeQaForm`, `#knowledgeQaStatus`) inside `#knowledgePage`.
  2. `spatial-experience.css`: Added `.kb-qa-*` and `.kb-cite-*` rules scoped exclusively to `#knowledgePage`, desktop hide rule `#appShell .knowledge-page .kb-detail-back-btn { display: none; }`, and mobile 44px tap-target rules (`max-width: 600px`).
  3. `js/knowledge/app.js` & `js/core/messages.js`: Implemented `/knowledge` frontend state, real sidebar navigation flow, and ZH/EN/JA i18n keys (`kb.*`).
- **Untouched Surfaces Verified Unchanged**: Dashboard, Finance, Transfer, Clipboard, Account, Admin, Login/Registration, Tools, Workflows, global navigation shell/margins/typography/colors.

## 4. Visual Inspection & Cross-Surface Coverage

Every screenshot listed below was directly inspected via `read_file` in Playwright runs (`qa/task48/preview-rag-acceptance.mjs` against isolated Preview `4e9b48ea.thewyj-task48-preview.pages.dev` & `50bb8129` vs `https://thewyj.uk`, and `qa/task48/rag-browser.mjs` locally):

| Surface / Scenario | Viewport / Theme / Locale | Artifacts Inspected | Verification Finding |
| --- | --- | --- | --- |
| **Home (Prod vs Preview)** | Desktop `1440px`, Light, `zh-CN` | `.wrangler/task48-preview-rag-acceptance/prod-home-desktop.png`, `preview-home-desktop.png` | **Exact layout & P07 typography/token parity**; only expected top changelog version banner differs (`v2026.12.14.2` Prod vs `v2026.12.14.3` Preview). |
| **Login** | Desktop `1440px`, Light, `zh-CN` | `preview-login-desktop.png`, `prod-login-desktop` artifact | Clean centered card, unchanged inputs & controls. |
| **Dashboard** | Desktop `1440px`, Light, `zh-CN` | `preview-dashboard-desktop.png` | Unchanged quick links, metric cards, sidebar with `个人知识库` entry cleanly aligned. |
| **Finance, Transfer, Clipboard, Account** | Desktop `1440px`, Light, `zh-CN` | `preview-finance-desktop.png`, `preview-transfer-desktop.png`, `preview-clipboard-desktop.png`, `preview-account-desktop.png` | Zero regressions in layout, tabs (`developer` tab present), borders, and spacing. |
| **Admin** | Desktop `1440px`, Light, `zh-CN` | `.wrangler/task48-rag-browser/local-admin-desktop.png` | Unchanged user table, tabs, owner status badge (`t40owner`). |
| **Knowledge (`/knowledge`) Desktop Light & Dark** | `1440px`, Light & Dark, `zh-CN` | `preview-knowledge-desktop-light.png`, `preview-knowledge-desktop-dark.png` | Real BGE-M3 + Mistral RAG turn displayed with clickable `[C1] primary-materials 第 2 页 第 1 段`, ungrounded Mars question refusal, high contrast in dark & light themes, mobile back button properly hidden on desktop. |
| **Knowledge Multilingual & Mobile** | Desktop `ja` + Mobile `390px` | `preview-knowledge-ja.png`, `preview-knowledge-mobile.png` | Japanese translations complete without truncation; mobile `390px` zero horizontal overflow, >=44px action buttons, proper master-detail switch. |
