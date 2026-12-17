# Historical evidence index and restore verification

[ARCHIVE_MANIFEST.json](ARCHIVE_MANIFEST.json) records the 17 large binary objects from the frozen base, their original paths, Git blob IDs, last path commits, SHA-256, byte lengths, remote restore verification and checkout disposition. The ≥1 MiB JSON failure artifact `docs/p07/evidence/final-integration/PR133-BROWSER-RED.json` was outside this media drill and remains tracked. The full history was not exported.

## Durable remote archive and recovery

Codex CLI 0.154.0 has the curated Drive plugin v0.1.15 enabled, but no verified way to upload an arbitrary ZIP and audit folder sharing with the available local connector/CLI. No evidence was sent to Drive. An authenticated Cloudflare account inventory found no existing archive bucket. Task 51 created a dedicated private R2 bucket, entirely separate from production and Preview application storage, with no app bindings, public `r2.dev` disabled, zero custom domains, and no object-expiry lifecycle. The only default lifecycle rule aborts incomplete multipart uploads. This is a durable archive, not a public Release or a short-lived CI artifact.

Originals were read from Git and compared byte-for-byte with the checkout before ZIP creation. All 17 entries (40,106,269 original bytes) were uploaded as one 39,471,772-byte DEFLATE ZIP. A separate authenticated object GET downloaded it to a new file. Reopened the download, checked CRC/index, extracted all 17 to a separate directory, and verified every length and SHA-256. Whole-archive SHA-256: `aa5740db53ae3fe4ab43dbc5691de89f85a25fc201aeff06c4129a690504dd70`. The temporary download/extraction was removed; the restricted local source copy and recovery receipt were retained.

To restore, use the bucket and content-addressed key from `%LOCALAPPDATA%/Aeris/Task51-private-evidence/task51-remote-archive-receipt.json` with authorized Cloudflare identity: `wrangler r2 object get '<bucket>/<key>' --remote --file '<new file.zip>'`. Check the whole ZIP hash, extract to an empty non-repository directory, and compare each member with the manifest. As an independent fallback, `git cat-file blob '<source_commit>:<original_path>' > "$scratch_file"` in Git Bash plus `sha256sum "$scratch_file"` reconstructs the exact original bytes. No history was rewritten. Avoid exposing private object access links or placing archive credentials in the repository.

## Working-tree disposition

The seven rows marked `removed_from_worktree: true` were historical document-only videos, collectively **14,295,963 bytes**. A tracked basename reference scan outside this audit found only their respective documentation links or no references. References were redirected to this index. The other ten ZIP entries remain in the tree because of QA, generation or acceptance-metadata references. None of the runtime assets, Android source, tests or fixtures was removed.

The repo also has 24 exact duplicate docs OID groups (25 additional paths; 1,554,784 logical bytes). Git already shares those blobs, and some aliases label different local/hosted/independent runs. They were not removed solely on hash equality. The owner relaxed the 20 MB objective: prefer modest verified savings to deleting evidence with unclear consumers.
