# Task 51 Phase II — audit and delivery checkpoint

Phase I remains merged and green at `b2e41e61b19e023dfa41f42a73cf3843c7283805`; its #245, benchmark, production artifact proof, archived objects and release hooks are intact. Phase II starts from that verified main in a new worktree; DS starts from `c0675fb43072988601bfab3d89241a34cc39e50d` in a separate checkout and [DS PR #88](https://github.com/WYJ0904/ds.thewyj.uk/pull/88). No Task 52 changes.

## Verified changes

- Aeris: two identical Functions SSR implementations (`escapeJsonLd`, `removeHiddenClass`) now share a dependency-free module; no rewriter selector, frontend JS, SW, user-facing text, headers, Android runtime, pricing, authorization or request behavior edited. Local Task 50 integration, Functions bundle and staged build passed; 38 existing staging/release/binary tests passed. The Functions bundle is a runtime artifact: this change cannot claim `NO_RUNTIME_DEPLOYMENT_REQUIRED` from the Phase I receipt. Requires isolated Preview, exact PR CI and applicable release checks.
- DS: three memory persistence paths now share exact NFKC/whitespace/lowercase/UTF-8/SHA-256 fingerprint; no changes to caller validation/trim, SQL, ownership, memory policy, billing, search or SDK selection. Frontend/API builds, lint and typecheck passed. One combined local suite encountered Wrangler `bad port` during migrations (not a pass); independent CI is pending as of this commit. Obsolete-looking public monogram remains due direct URL and fixture compatibility.
- Private R2: [125 media files](ARCHIVE_INDEX.md), 24,009,829 original bytes, independently downloaded and restored with per-entry SHA-256; working-tree duplicates removed only after verification. Retained historical JSON, Markdown, audit records, explicit QA input fixtures, unverified candidates and Git history.
- The owner-supplied Dot Word report clarified Android 16 had already been migrated. Independently found two additional Android 11 AVDs outside the default directory in Task 38; no Phase II savings credited to Dot. Standard AVD `Aeris_Android16_Test` passed cold boot, API 36/ADB, existing QA debug APK reinstall without data clear, activity start/restart, WebView provider, image picker, capture and instrumentation (`OK (1 test)`). Remaining full functionality and old-AVD data/usage protection gates must precede deletion.

## Safety and measurement

Use the filesystem inventory and Git audit; do not substitute Dot estimates for measured storage. `storage_audit.py` in the restricted local evidence directory measures logical bytes and an approximate per-file allocation (NTFS compressed/sparse query, cluster rounding for normal files, hardlinks counted once, reparse points skipped). Volume free-space is separately sampled; don't double-count repository reduction and local free-space. DS fetch/automatic maintenance reported Permission denied for pre-existing worktree metadata; neither reset nor force removal is appropriate. No personal, credential, production data or shared cache removal approved by a single basename check.

| Gate | State at this checkpoint |
| --- | --- |
| P2-01–03 | Filesystem and Git audit started; detailed storage baseline and deletion ledger must be separate from the tracked review. |
| P2-04–06 | PARTIAL: API 36 baseline passed; two out-of-tree API 30 AVDs retained while full gates are incomplete. SDK, signing, and auth preserved. |
| P2-07–12 | Clean/dirty/ancestor/lock inventory performed; only measured and revalidated regeneratable objects may be cleaned. No inferred savings. |
| P2-13–15 | Git tree inventory and conservative dependency/media classification in progress; no lower-bound or statics proof inferred. |
| P2-16 | PASS for selected 125-file private restore; unreviewed cohorts retained. |
| P2-17–19 | Narrow real code dedup in each repo; production and coverage contracts untouched; Phase I CI paths and binary checks retained. |
| P2-20–21 | Exact native CI, current runtime artifact and Preview receipts must be verified before merge/release. |
| P2-22–23 | [Storage policy](LONG_TERM_STORAGE_POLICY.md). This report is a checkpoint; live PR status is authoritative. |
| P2-24 | PASS: Task 52 not started. |
