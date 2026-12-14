# Task 48 Deployment, Migration & Rollback Report

## 1. Staged Release History

| Stage | PR & Head SHA | CI Run ID | Main Merge SHA | Production Deployment ID | Changelog Version | Live Production Result |
| --- | --- | --- | --- | --- | --- | --- |
| **Phase 1 (Flag OFF)** | PR #233 (`99e013517d4a2789b49916e352e5903fcc856543`) | `49259715547` (8 pass, 2 Task 25 Android skipped) | `ff4c88b7` | `caacc8fb-16aa-4dc9-b0aa-dd0f33de3949` | `2026.12.14.2` | Applied D1 `0063`; verified `503 knowledge_base_disabled` fail-closed, `sitemap.xml` = 10 URLs, `/knowledge` `noindex` |
| **Phase 1 (Flag ON)** | PR #234 (`76ce5a33c2f23b16fb67fe6218405096287a8865`) | `49265429474` (8 pass, 2 Task 25 Android skipped) | `ecffbf0a` (`ecffbf0aca470acfd804a26a25c80ccc397d9d9e`) | `5046435a-f0e1-40f3-b3fb-443f97d90f92` | `2026.12.14.2` | Verified `401` unauth; authenticated synthetic smoke (`p1smk_*`) upload, PDF page 2 FTS5 search (`材料`), download grant & delete **PASS** |
| **Phase 2+3 Isolated Preview** | Branch `antigravity/task48-semantic-rag` (`thewyj-task48-preview`) | Local full suites + `preview-rag-acceptance.mjs` | N/A (isolated) | `50bb8129` (`https://50bb8129.thewyj-task48-preview.pages.dev`) | `2026.12.14.3` | Applied `0064`; bound `aeris-task48-preview-vectors`; all 4 real Workers AI + Vectorize acceptance checks **PASS** |
| **Final Full Task 48 Release (Phase 1+2+3)** | *Pending PR #235 creation* | *Pending Core CI* | *Pending merge* | *Pending Production Pages deploy* | `2026.12.14.3` | *Pending `0064` Production migration, merge, deploy & live RAG smoke* |

## 2. Cloudflare Vectorize & D1 Migration Status

- **Production Vectorize Index**: `aeris-task48-prod-vectors` already provisioned (`1024` dimensions, `cosine` metric, metadata indexes `user_id` string + `doc_id` string) and declared in `wrangler.jsonc` (`env.production.vectorize` binding `KNOWLEDGE_VECTORIZE`).
- **Production D1 Migrations (`wyj-cloud-production`, `11c288d8-c584-409f-bb1f-7e7af11793e5`)**:
  - `0063_task48_private_knowledge.sql`: **Applied** during Phase 1 rollout (`No migrations to apply!` confirmed).
  - `0064_task48_semantic_rag.sql`: **Ready & tested on Preview (`aeris-task48-preview`) and Miniflare**, to be applied to `wyj-cloud-production` immediately prior to merging Final PR #235 (`npx wrangler d1 migrations apply WYJ_DB --env production --remote`). Schema `0064` consists strictly of additive `ALTER TABLE` / `CREATE TABLE IF NOT EXISTS` statements, keeping `ecffbf0a` (Phase 1 runtime) 100% backward-compatible during rollout.

## 3. Feature Flags Target State (Final Production)

- `TASK48_KNOWLEDGE_ENABLED`: `"true"`
- `WORKERS_AI_ENABLED`: `"true"`
- `TASK48_RAG_KILL_SWITCH`: unset / `"false"` (ready for instant emergency downgrade)
- `TASK47_DEVELOPER_API_ENABLED`: `"true"` (unchanged)
- `p07_accessibility` (D1 `task25_feature_flags`): `public_stable` (`enabled=1`)

## 4. Instant Downgrade & Rollback Runbook

1. **AI/RAG-Only Degradation (<1 min)**: Set `TASK48_RAG_KILL_SWITCH="true"` in Cloudflare Pages Production env vars and re-publish (or redeploy). All document management and D1 FTS5 full-text search remain live while embedding & RAG Q&A cleanly disable.
2. **Full Knowledge Base Isolation (<1 min)**: Set `TASK48_KNOWLEDGE_ENABLED="false"` in Cloudflare Pages Production env vars; all `/api/knowledge/*` endpoints immediately return `503 knowledge_base_disabled` without touching stored D1/R2/Vectorize data.
3. **Code Rollback**: Roll Cloudflare Pages Production deployment back to verified Phase 1 deployment `5046435a-f0e1-40f3-b3fb-443f97d90f92` (`ecffbf0a`). Because `0064` only adds nullable/defaulted columns and new tables, no destructive `DROP TABLE` down-migration is needed or permitted.
4. **Data Index Recovery**: Verified in `qa/task48/recovery-drill.mjs` — restoring ordinary D1 tables (`task48_knowledge_documents`, `task22_shares`, etc.) + R2 objects enables deterministic recreation of `task48_knowledge_fts` and `KNOWLEDGE_VECTORIZE` via `POST /api/knowledge/documents/:id/rebuild`.
