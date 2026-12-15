# Task 49 Curriculum Content Licensing & Provenance Manifest

## 1. Licensing Policy

All Task 49 curriculum content deployed to Aeris (`thewyj.uk`) must satisfy one of the following:
1. **Original Aeris-Authored Content**: Created specifically for Aeris in this project (`CC0-1.0` / Aeris First-Party Content).
2. **Permissive Open-Licensed Content**: Explicitly verified compatible open license (e.g. `CC0-1.0`, `CC-BY-4.0` with required attribution recorded).
3. **Public Domain Content**: Verified public domain works.

Strictly prohibited:
- Copying commercial textbooks (e.g., *Minna no Nihongo*, *Genki*, *Try!*).
- Scraping copyrighted JLPT or commercial test banks.
- Mislabeling original practice exercises as official JLPT past exam questions.
- Mislabeling AI-generated or unreviewed drafts as human-expert-reviewed material.
- Unverified audio files (all listening/pronunciation audio uses Aeris's licensed server-side Azure Speech Neural TTS endpoint `/api/tts` or explicitly verified browser speech synthesis fallback metadata, with exact Japanese transcript displayed after submission).

## 2. Active Content Pack Manifest

| Pack ID | Pack Key | Version | Language | Level Code | Author / Provider | Source | License Type | Commercial Use | Attribution Required | Redistribution Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `jp-starter-v2` | `jp-starter` | `1.1.0` | `japanese` | `starter` (pre-N5 foundations; JLPT N5–N1 and CEFR A1–C1 taxonomy reserved) | Aeris Curriculum Team (Original) | `https://thewyj.uk/curriculum` (First-party original authoring) | `Aeris Original Content (First-Party)` | Yes | No | Upgraded from `jp-starter-v1` (v1.0.0) cleanly with R04 instructional & anti-spoiler fixes while preserving all course/unit/lesson/exercise IDs and learner progress. |

## 3. Content Scope & Honesty Statement

- **Actual Scope**: `jp-starter-v2` (v1.1.0, upgrading `jp-starter-v1` v1.0.0) is a complete **Introductory Japanese Starter Course** (`starter` level: 4 Units, 8 Lessons, 32 Exercises), covering the full 15-seion あ/か/さ hiragana-katakana table, voiced/semi-voiced/sokuon/long-vowel/nasal pronunciation, survival vocabulary & greetings, self-introduction (`は` / `です`), demonstratives & nouns (`これ`/`それ`/`この`/`の`), basic verbs & object particle (`を`), location particle (`で` vs `に`), short reading comprehension, and listening comprehension without pre-submit answer leaks or spoiler placeholders.
- **Level Labeling Honesty**: Although the curriculum catalog taxonomy reserves `jlpt_n5`–`jlpt_n1` and `cefr_a1`–`cefr_c1` for future validated packs, `jp-starter-v2` is explicitly labeled **`入门基础 (Starter)`** and NOT falsely labeled as a complete JLPT N5 course.
- **Quality Verification & Limitations**:
  - All kana tables, grammar explanations, example sentences, distractors, and grading rules were authored and checked deterministically against Japanese orthography and Task 26 normalization rules (`normalizeKana`, `normalizeWord`, `normalizeMeaning`).
  - Listening exercises use Aeris's existing `/api/tts` (`ja-JP-NanamiNeural`) synthesis of verified natural Japanese sentences and provide transcript inspection upon submission; no unverified third-party MP3 recordings are bundled.
  - Authored and verified through automated schema, grading, and content-integrity tests; not claimed to have undergone external academic publisher certification.
