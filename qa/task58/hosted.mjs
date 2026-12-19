// Run from the repository root with a downloaded Core CI Pages audit for this HEAD.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { readWorkerRelease } from "../../scripts/release_contract.mjs";
import { isAllowedPagesFile } from "../../scripts/stage_pages_deploy.mjs";

const [origin, manifest, sha, label] = process.argv.slice(2);
assert.match(origin, /^https:\/\/(?:thewyj\.uk|[a-f0-9]{8}\.thewyj-uk\.pages\.dev)$/);
assert.match(label, /^[a-z0-9-]+$/);
assert.match(sha, /^[a-f0-9]{40}$/);
const out = "artifacts/task58/" + label;
await mkdir(out, { recursive: true });
const audit = JSON.parse(await readFile(manifest, "utf8"));
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
assert.equal(audit.status, "PASS");
assert.equal(hash(JSON.stringify(audit.files)), audit.tree_sha256);
const rows = new Map(audit.files.map(row => [row.path, row]));
assert.equal(rows.size, audit.file_count);
for (const path of rows.keys()) assert.ok(isAllowedPagesFile(path), path);

// Use Git blobs, since Windows checkout newline conversion changes raw bytes.
const data = execFileSync("git", ["cat-file", "--batch"], {
  input: [...rows.keys()].map(file => sha + ":" + file + "\n").join(""),
  maxBuffer: 64 * 1024 * 1024,
});
let cursor = 0, worker;
for (const [file, row] of rows) {
  const end = data.indexOf(10, cursor);
  assert.match(data.toString("ascii", cursor, end), / blob \d+$/);
  const bytes = data.subarray(end + 1, end + 1 + row.bytes);
  assert.equal(hash(bytes), row.sha256, file);
  if (file === "sw.js") worker = readWorkerRelease(bytes.toString("utf8"));
  cursor = end + row.bytes + 2;
}
assert.equal(cursor, data.length);
assert.equal(worker.release, audit.release.asset_release);
assert.equal(worker.publicationHash, audit.release.publication_hash);
const paths = new Set([...worker.install, ...worker.optional, "/sw.js?v=" + worker.release]);
const fileFor = uri => new URL(uri, origin).pathname.slice(1) || "index.html";
const covered = new Set([...paths].map(fileFor));
for (const file of rows.keys()) {
  if (file === "_headers" || file.startsWith("functions/") || covered.has(file)) continue;
  paths.add("/" + file + (/\.(css|js)$/.test(file) ? "?release=" + worker.release : ""));
}
const checks = [], queue = [...paths];
for (const uri of queue) {
  assert.equal(new URL(uri, origin).origin, origin);
  assert.ok(rows.has(fileFor(uri)) && !fileFor(uri).startsWith("functions/"));
}
async function check() {
  while (queue.length) {
    const uri = queue.shift();
    try {
      const res = await fetch(origin + uri, { cache: "no-store", signal: AbortSignal.timeout(30000) });
      const bytes = Buffer.from(await res.arrayBuffer());
      const sha256 = hash(bytes);
      checks.push({ uri, status: res.status, sha256, ok: res.status === 200 &&
        new URL(res.url).origin === origin && sha256 === rows.get(fileFor(uri)).sha256 });
    } catch (e) {
      checks.push({ uri, ok: false, error: e.cause?.code || e.message });
    }
  }
}
await Promise.all(Array.from({length: 4}, check));
for (const [uri, status] of [
  ["/api/status", 200], ["/api/auth/session", 401],
  ["/api/v1/openapi.json", 200], ["/api/v1/tools", 401],
]) {
  const res = await fetch(origin + uri, { redirect: "error", signal: AbortSignal.timeout(20000) });
  const json = await res.json();
  const matches = uri === "/api/v1/openapi.json"
    ? json.openapi === "3.1.0" && Object.hasOwn(json.paths, "/api/v1/tools")
    : status === 401 ? json.ok === false && Boolean(json.code) : !!json && typeof json === "object";
  checks.push({ uri, status: res.status, ok: res.status === status && matches });
}
const receipt = { origin, sha, time: new Date().toISOString(), tree: audit.tree_sha256,
  release: worker.release, files: rows.size, assets: paths.size, checks };
await writeFile(out + "/hosted.json", JSON.stringify(receipt, null, 2) + "\n");
console.log({ origin, sha, tree: audit.tree_sha256, release: worker.release, files: rows.size, assets: paths.size });
assert.deepEqual(checks.filter(row => !row.ok), []);
