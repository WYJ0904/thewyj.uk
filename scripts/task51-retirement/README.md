# Windows dependency retirement review (dry run only)

Use this review for **one exact, trusted, retired linked Git worktree** and only its root `node_modules` directory. This tool does not remove, move, repair, install, fetch, change processes, or write a receipt file. It is not a general disk cleanup tool. Start with the [development storage and evidence policy](../../docs/audit/task51/phase2/LONG_TERM_STORAGE_POLICY.md).

## Run

Requires Windows, Python 3.10+ and Git for Windows on `PATH`. Supply a full local drive path to the registered worktree root, not to `node_modules`; the tool rejects relative, UNC, traversal, device and alternate data stream spellings. Run from trusted installed tools against a worktree you own or have been authorized to inspect. The two expected digests must come from a trusted prior owner-approved record, not from whatever the candidate contains at review time. Record the exact owner, worktree, reason, scope, commit and lock SHA-256 privately. Do not attest to ownership or prior approval if you cannot establish it.

From the directory containing this README:

```powershell
py -3 -B .\review.py --worktree $approvedWorktree `
  --expected-head $recordedCommit --expected-lock-sha256 $recordedLockSha256 `
  --owner-attested --approval-recorded
```

Omit the attestation flags if there is no prior approval record; the review cannot return `CONSISTENT_ONLY` without them. The flags are operator statements only; the tool does not independently authenticate the owner, validate the approval record or grant permission to delete. Save any output only to an existing private evidence location outside version control, not to release artifacts or CI logs. The JSON does not include absolute paths, account details, Git stderr, command lines, registry URLs or file contents. Treat the lockfile digest and checkout-derived metadata as private even so.

| Exit | Meaning |
| --- | --- |
| `0` | `CONSISTENT_ONLY`: the narrow metadata checks passed. Activity, installed content and worktree-wide source state remain unverified. **Not authorization or a safe-to-delete label.** |
| `1` | `BLOCKED`: a required check failed or the tool could not finish it. Keep the checkout and dependency directory. |
| `2` | Invalid invocation. There is no `--apply` or other mutation mode. |

## What the tool checks

- The exact linked worktree is registered on a branch, its HEAD matches the pinned full commit, and that commit is an ancestor of **the locally available** `origin/main`. Locked, prunable, detached, unregistered and primary worktrees are excluded. Common Git operation/lock markers block review. No network refresh is done.
- `node_modules` is ignored by Git independently of the index, and the index has **zero tracked entries** under it. `package.json` and `package-lock.json` must each be regular stage-zero tracked files, match HEAD and the index, and have exact working file bytes. The lockfile SHA-256 must also match the independently recorded value. Deliberately no newline normalization or Git clean filters; investigate a byte mismatch rather than bypassing it.
- The scanner checks the exact path and known ancestors for reparse points, then enumerates only its dependency descendants without following any reparse point it observes. It blocks on a descendant reparse point, nonregular file, hardlink, metadata error or scan limit (20,000 entries / 48 directory levels). It does not read installed package contents; it reads only the project manifest, project npm lock and installed npm hidden lock. This is not a race-free filesystem sandbox; use trusted Git metadata and do not run while paths or checkout metadata are changing. Stop and retain on anomalies.
- The npm indicators are intentionally narrow: standalone npm, lockfile version 2 or 3, matching root specifications, pinned public npm dependency indicators, and no detected local/shared links or hidden-lock extra keys/version disagreements. Custom `.npmrc`, shrinkwrap or other package manager markers are outside the scope; their contents are not read. Install hooks are counted, not run. The hidden lock is only an indicator; it says nothing definitive about locally patched payloads, missing optional dependencies or full runtime recovery.
- `volume_free_bytes_before` is an observed current volume snapshot for a completed review, **not** a prediction. No sizes are summed and this dry run reclaims zero bytes.

## Separate human review before any future action

1. **Prove ownership, confirm the checkout is retired, and obtain explicit owner approval for the exact operation.** Protect other agents’ worktrees, canonical checkouts, global installs, credentials, caches and `.git` metadata. Worktree-specific ownership and approvals are never inferred from age, branch names, reachability or an exit code.
2. **Establish inactivity separately.** The tool does not look at process command lines, PIDs, CWDs, or handles, and cannot verify that workers, agents, editors, watchers, builds or tests are idle. Arrange an owner-confirmed quiet window and verify relevant live consumers before any separate operation. A missing command-line path, no matching process name, a clean Git view or an old timestamp is not proof of inactivity. Do not kill processes to create a quiet window.
3. **Keep unique source and evidence.** Review the full tracked, untracked, ignored and branch state separately. Preserve every unique commit, source change, fixture, ignored artifact and local dependency patch. Keep the checkout, branch, manifest and lockfile. Linked or shared installed dependency trees are out of scope. If the scope, activity, or local content is uncertain, retain it.
4. **Plan and verify recovery.** Use the pinned npm/Node toolchain and the existing shared **download** cache, never a shared mutable `node_modules` or a cache-root purge. Phase II documented `npm ci --ignore-scripts --no-audit --no-fund` in the retained checkout for deterministic lockfile-based restoration. Validate required platform/native components and install hooks separately; the command intentionally suppresses hooks and this review does not execute npm or prove runtime parity.
5. **Measure, do not estimate savings.** Only after any separately approved operation, take immediate same-volume free-space readings before and after. Record both values, the UTC window and concurrent activity; report the observed volume delta separately from logical bytes and do not assign unrelated disk changes to cleanup. This tool does not perform that operation or enable any automated cleanup.

## Fixture tests

```powershell
py -3 -B -m unittest -v test_review
```

Tests create and remove only tiny synthetic local Git repositories under an OS temporary directory. They do not use project repos or dependencies, remote services, real working processes or Android. They exercise no mutation on a consistent review, required attestations, exact lock-byte and expected digest checks, indexed dependencies, locked worktrees, junctions, hardlinks, the scan cap, and refusal of an apply mode.
