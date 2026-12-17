# Historical evidence index and restore verification

[ARCHIVE_MANIFEST.json](ARCHIVE_MANIFEST.json) records the 17 large binary objects selected from the frozen main snapshot, their paths, Git blob IDs, last known path commit, SHA-256, byte lengths, and recovery disposition. PR associations without direct proof are null, not inferred. The ≥1 MiB JSON failure artifact `docs/p07/evidence/final-integration/PR133-BROWSER-RED.json` was not copied by the media-only drill and remains tracked. The full history was not exported.

## Copy, permission, and actual recovery

Read originals as Git blobs and compared each with the checkout before ZIP creation. The restricted Windows local archive was written outside the workspace with no shared or anonymous ACL grants; the resulting file inherited current-user, SYSTEM and local Administrators access only. Reopened the ZIP independently, checked its CRC/index, extracted all 17 entries into a temporary directory, then confirmed each length and SHA-256 and removed the temporary restored directory. The original total is **40,106,269 bytes**, archive **39,471,772 bytes**. Whole ZIP SHA-256: `aa5740db53ae3fe4ab43dbc5691de89f85a25fc201aeff06c4129a690504dd70`.

For repair, use the locator in the manifest on this workstation, verify the whole ZIP SHA-256, extract to an empty non-repository directory, verify per-entry hashes, and copy only the intended path. Independent recovery from Git Bash: `git cat-file blob '<source_commit>:<original_path>' > "$scratch_file"` followed by `sha256sum "$scratch_file"`. Do not use text-mode redirection for binary data. Local and Git recovery do not constitute an authorized durable remote copy.

## Remote archive and retention decisions

`BLOCKED` for durable, separately authorized storage and remote download/permission verification. No archive endpoint was established in repo configuration/CLI discovery. Do not use application Preview/Production R2, public Release, short-retention CI artifacts, or unrelated generic storage as a substitute. Nothing uploaded and no evidence removed. Existing historic links resolve as before.

There are 24 exact duplicate docs OID groups (25 additional paths; 1,554,784 logical bytes). Their Git objects are already deduplicated. Several paths label distinct runs, including independent vs engineering checks. For example, the two V6.3 anti-template `*-tools-1440.png` checkpoints under `evidence/after` and `evidence/after-phase3` share byte hash `731197e1f2d177f521e9eb086303b8fdf286b02cce8df81825a84cc1e43ad64d`; neither is removed or relabeled before archive and reference approval.
