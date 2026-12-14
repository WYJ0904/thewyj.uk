# Task 48 Deployment, Migration & Rollback Report

## 1. Staged Release History

| Stage | PR & Head SHA | CI Run ID | Main Merge SHA | Deployment ID / Host | Changelog Version | Verified Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| **Phase 1 (Flag OFF)** | PR #233 (`99e01351`) | `49259715547` (8 pass, 2 Android skipped) | `ff4c88b7` | `caacc8fb-16aa-4dc9-b0aa-dd0f33de3949` (`thewyj.uk`) | `2026.12.14.2` | `0063` applied; verified fail-closed `503`, `sitemap.xml` = 10 URLs, `/knowledge` `noindex` |
| **Phase 1 (Flag ON)** | PR #234 (`76ce5a33`) | `49265429474` (8 pass, 2 Android skipped) | `ecffbf0a` | `5046435a-f0e1-40f3-b3fb-443f97d90f92` (`thewyj.uk`) | `2026.12.14.2` | Verified `401` unauth; authenticated synthetic smoke upload, PDF page 2 search & delete **PASS** |
| **Phase 2+3 Semantic RAG** | PR #235 (`349de549`) | `49274257787` (8 pass, 2 Android skipped) | `8c8375d3` (`8c8375d3a2387e9d3f3b6cd62b580d23bff35292`) | `16b5c8ff-e7a4-4373-bc1a-4b710fd5ba32` (`thewyj.uk`) | `2026.12.14.3` | `0064` applied to `wyj-cloud-production`; `aeris-task48-prod-vectors` active; live `semantic_enabled: true`, `rag_enabled: true`, MD & PDF BGE-M3 indexed |
| **Capacity + Streaming + Batching Preview** | PR #236 pre-merge (`antigravity/task48-semantic-rag`) | Local static + 9 Miniflare suites + Playwright **PASS** | Pre-merge Preview | `4e9b48ea` (`https://4e9b48ea.thewyj-task48-preview.pages.dev`) | `2026.12.14.3` | `0065` applied to `aeris-task48-preview`; all 4 real Workers AI + Vectorize acceptance checks **PASS** (`6488 / 887 / 880 / 3197 ms`) |
| **Final Full Production Release** | PR #236 (`6038c2470e1e9222cde4bc7814ac15a548dd1ed1`) | `49288851214` (8/8 applicable pass, 2 Android skipped) + Cloudflare Pages `78492811` | `139a2bbd` (`139a2bbd7abfb8e63e1cb7dcb4580247c9cb2d42`) | `85158f7f-3c77-45bc-b32b-dc57dbd1c026` (`https://thewyj.uk` / `https://85158f7f.thewyj-uk.pages.dev`) | `2026.12.14.3` | `0065` applied to `wyj-cloud-production` (`191.92ms`); public gates (`401`, `sitemap.xml` = 10, `/knowledge` `noindex`) & authenticated live RAG+capacity smoke **PASS** (`free` `500 MiB`/`100`, non-admin `403`, BGE-M3 + Mistral Q1 `420 度` Page 2, Q2 refusal, Q3 `refused_injection`, delete quota restore, Task 30 cleanup) |

## 2. Cloudflare D1 Migrations & Vectorize Bindings

- **Production Vectorize**: `aeris-task48-prod-vectors` (`1024` dims, `cosine`, metadata indexes `user_id` String, `doc_id` String) live and bound to `KNOWLEDGE_VECTORIZE`.
- **Production D1 (`wyj-cloud-production`, `11c288d8-c584-409f-bb1f-7e7af11793e5`)**:
  - `0063_task48_private_knowledge.sql`: Applied.
  - `0064_task48_semantic_rag.sql`: Applied (`Executed 26 commands in 183.36ms`).
  - `0065_task48_capacity_and_batch_index.sql`: Applied to `aeris-task48-preview` AND `wyj-cloud-production` (`Executed 11 commands in 191.92ms`, `No migrations to apply!` verified via `wrangler d1 migrations list`). Strictly additive (`CREATE TABLE IF NOT EXISTS`, `ALTER TABLE ADD COLUMN`).

## 3. Instant Downgrade & Rollback Plan

1. **AI/RAG Kill Switch**: `TASK48_RAG_KILL_SWITCH="true"` disables embedding/RAG while keeping full-text search and document operations online.
2. **Knowledge Base Disable**: `TASK48_KNOWLEDGE_ENABLED="false"` disables `/api/knowledge/*` (`503`) without deleting user data.
3. **Code Rollback**: Roll Cloudflare Pages Production deployment back to `16b5c8ff-e7a4-4373-bc1a-4b710fd5ba32` (`8c8375d3`) or `5046435a` (`ecffbf0a`); additive `0064`/`0065` columns require zero destructive `DROP` down-migrations.
