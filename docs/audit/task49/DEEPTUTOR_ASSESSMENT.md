# DeepTutor Technical & Licensing Evaluation Report (Task 49 Phase 5)

## 1. Inspected Repository & Provenance

- **Repository**: `https://github.com/HKUDS/DeepTutor` (HKU Data Intelligence Lab)
- **Default Branch**: `main`
- **Inspected Release**: `v1.7.7` (published `2026-12-13T00:31:37Z`)
- **Inspected HEAD Commit**: `1961fbe95a16f03c9e0b79834c4b9344454e42a0` (`2026-12-13T00:31:01Z`)
- **Declared License**: `Apache-2.0` (`LICENSE`, `Copyright 2025 Data Intelligence Lab, The University of Hong Kong`)

## 2. Licensing & Commercial Use Conditions

1. **Core Repository (`Apache-2.0`)**:
   - Permits commercial use, modification, distribution, and patent grant subject to preserving copyright/license notices and `NOTICE` attributions (`Apache-2.0` Sections 2–4), and prohibits unauthorized trademark use (Section 6).
2. **Third-Party Notices (`THIRD_PARTY_NOTICES.md`)**:
   - Documents MIT-licensed adapted/vendored modules (`SuperJJ007/CSSwitch`, `NousResearch/hermes-agent`, `Jakubantalik/Libraries` `thinking-orbs`).
3. **Transitive Python Dependency Stack (`pyproject.toml`)**:
   - Core dependencies (`PyYAML`, `jinja2`, `openai`, `tiktoken`, `pydantic`, `aiosqlite`, `python-docx`, `defusedxml`, etc.) are mostly MIT/BSD/Apache-2.0/PSF.
   - Optional parser and RAG extras introduce heterogeneous licenses and heavy native footprints (`docling`, `pymupdf4llm` — note PyMuPDF is AGPL-3.0 unless commercially licensed, `lightrag-hku`, `graphrag`, `sentence-transformers`, `edge-tts`, `manim`). Any production adoption of optional extras would require per-package license auditing (especially avoiding AGPL contamination).

## 3. Architecture & Capabilities Assessment

Inspected modules in `deeptutor/learning/` and `deeptutor/knowledge/`:
- **Learning Core (`deeptutor/learning/`)**: `mastery.py`, `scheduler.py`, `review_strategy.py`, `lesson_evidence.py`, `objective_relations.py`, `question_card.py`, `assessment.py`, `grading.py`, `semantic_assessment.py`, `event_hub.py`, `policy.py`, `topic_generation.py`.
- **Knowledge Core (`deeptutor/knowledge/`)**: `add_documents.py`, `indexing_run.py`, `manager.py`, `manifest.py`, `progress_events.py`, `progress_tracker.py`, `staging.py`.
- **Strengths**:
  - Clean separation between `lesson_evidence`, `objective_relations`, `mastery`, and `review_strategy` (learner model evolves from actual evidence rather than naive chat history).
  - Multi-stage knowledge indexing with explicit `progress_events` and `progress_tracker`.
  - Structured `question_card` and dual-track objective + semantic assessment abstractions.

## 4. Compatibility with Aeris & Cloudflare Edge Stack

| Dimension | DeepTutor Requirement | Aeris Production Stack | Verdict |
| --- | --- | --- | --- |
| Runtime | Python 3.11–3.14 (`FastAPI`, `asyncio`, `aiosqlite`), Next.js 16 frontend, Docker | Cloudflare Pages (static ES modules + Pages Functions V8 isolates, JS/ESM only, ~128 MB RAM) | **Incompatible for direct hosting** |
| Database / Vector | Local `aiosqlite` / FAISS / LightRAG / GraphRAG | Cloudflare D1 (SQLite FTS5) + Vectorize (1024-dim BGE-M3) + R2 | **Incompatible without VPS/Containers** |
| Cost & Ops | Requires persistent Python/Docker VPS + external LLM API keys + Redis/storage | Serverless Cloudflare Pages Functions + D1 + R2 + Workers AI (pay-per-use, zero idle VPS cost) | **High operational & cost overhead if deployed** |
| Privacy & Isolation | Designed primarily for single-user / local workspace with optional multi-user mode | Strict Aeris D1 `user_id` isolation, Task 27 security center, Task 30 erasure, Vectorize user filtering | **Custom adaptation required** |

## 5. Integration Conclusion & Reusable Concepts

- **Decision**: **Do NOT deploy, host on VPS, or port DeepTutor code directly.** Direct porting violates Aeris's serverless Cloudflare Pages architecture and zero-VPS cost constraints, and Python dependencies (`pymupdf4llm`, etc.) cannot run inside Cloudflare Pages Functions isolates.
- **Adopted Architectural Concepts (Implemented Natively in Aeris Task 49 + Task 48)**:
  1. **Evidence-Driven Mastery (`lesson_evidence.py` → Task 49 + Task 26)**: Course lesson completion and knowledge mastery only advance on server-verified exercise evidence (`task49_user_exercise_attempts` → `task26_learning_events` → `task26_mastery_states`).
  2. **Explicit Objective & Prerequisite Graph (`objective_relations.py` → `task49_lessons`)**: Lessons declare learning objectives, prerequisite lesson IDs, and linked Task 26 `knowledge_id`s.
  3. **Knowledge-Backed Grounded Assessment (`deeptutor/knowledge` → Task 48)**: Aeris already runs native D1 FTS5 + BGE-M3 Vectorize + Mistral Grounded RAG with strict `user_id` isolation and Task 48 batch/Word parsing; future optional study-pack generation from a user's personal knowledge base can sit directly on Task 48's `/api/knowledge/search` and `/api/knowledge/qa/ask` without introducing external Python services.
