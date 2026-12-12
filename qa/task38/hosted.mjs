// Synthetic acceptance for the dedicated room Preview only. No production mode.
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { sessionStorageKey } from "../../functions/_lib/task12-crypto.mjs";
import * as pgp from "../../js/tools/room-crypto.js";

const folder = ".wrangler/task38/";
const provision = JSON.parse(await readFile(folder + "deployment.json", "utf8"));
assert.equal(provision.project, "thewyj-task38-rooms");
assert.equal(provision.branch, "task38");
assert.match(provision.latest_deployment_url, /^https:\/\/[a-f0-9]{8}\.thewyj-task38-rooms\.pages\.dev$/);
const origin = provision.latest_deployment_url;
const account = JSON.parse(await readFile("wrangler.jsonc", "utf8")).env.preview.vars.EMAIL_CLOUDFLARE_ACCOUNT_ID;
assert.match(account, /^[0-9a-f]{32}$/);
const auth = JSON.parse(execFileSync(process.execPath, ["node_modules/wrangler/bin/wrangler.js","auth","token","--json"], { encoding: "utf8" }));
async function cloudflare(path, data) {
  const res = await fetch("https://api.cloudflare.com/client/v4/accounts/" + account + path, {
    method: data ? "POST" : "GET", redirect: "error", signal: AbortSignal.timeout(30000),
    headers: { Authorization: "Bearer " + (auth.token || auth.oauth_token || auth.api_token), "Content-Type": "application/json" },
    body: data && JSON.stringify(data),
  });
  const json = await res.json();
  if (!json.success) throw new Error("Cloudflare " + res.status + " " + json.errors?.[0]?.code);
  return json.result;
}
const project = await cloudflare("/pages/projects/" + provision.project);
const preview = project.deployment_configs.preview;
assert.equal(project.production_branch, "release-held");
assert.equal(preview.d1_databases.WYJ_DB.id, provision.d1_id);
assert.equal(preview.r2_buckets.WYJ_STORAGE.name, "aeris-task38-rooms");
assert.equal((await cloudflare("/d1/database/" + provision.d1_id)).name, "aeris-task38-rooms");
const db = async (sql, ...params) => (await cloudflare("/d1/database/" + provision.d1_id + "/query", { sql, params }))[0].results;
const report = { origin, commit: provision.deployed_commit, assets: [], calls: [] };
for (const path of ["app.js","tools.js","js/tools/room.js","js/tools/room-client.js","js/tools/room-store.js","js/tools/room-crypto.js","js/tools/openpgp-6.3.3.js","sw.js"]) {
  const res = await fetch(origin + "/" + path, { redirect: "error" });
  assert.equal(res.status, 200);
  const hash = bytes => createHash("sha256").update(bytes).digest("hex");
  const expected = hash(await readFile(path));
  assert.equal(hash(Buffer.from(await res.arrayBuffer())), expected, path);
  report.assets.push({ path, hash: expected });
}
const session = pgp.randomHex(32);
const principal = "t38" + pgp.randomHex(7);
const now = new Date().toISOString();
const expires = new Date(Date.now() + 15 * 60000).toISOString();
const id = "r38_" + pgp.randomHex(16);
const device = async () => {
  const d = { id, ...await pgp.device() };
  d.key = await pgp.unlock(d);
  return d;
};
const a = await device(), b = await device(), outsider = await device();
a.ownerFingerprint = a.fingerprint;
const grant = await pgp.invitation(id, a.key);
const candidate = await pgp.enroll(b, grant.fragment);
b.ownerFingerprint = candidate.ownerFingerprint;
const marker = "test-" + pgp.randomHex(12);
async function call(d, op, fields, expected = 200) {
  const headers = { "Content-Type": "application/json", Origin: origin };
  if (d === a) headers["X-Session-Token"] = session;
  const body = JSON.stringify({ protocol: "openpgp-v1", id, token: d.token, member_id: d.member_id, ...fields });
  assert(!body.includes(marker) && !body.includes(d.secret) && !body.includes(grant.fragment));
  const begin = performance.now();
  const response = await fetch(origin + "/api/temporary/room/" + op, { headers, body, method: "POST", redirect: "error" });
  const result = await response.json();
  const row = { op, status: response.status, code: result.code, duration: Math.round(performance.now() - begin) };
  console.log(row);
  report.calls.push(row);
  assert.equal(response.status, expected);
  assert.match(response.headers.get("Cache-Control") || "", /no-store/);
  return result;
}
const refresh = async d => {
  const { room } = await call(d, "sync", { after: 0, epoch: 0 });
  d.roster = await pgp.verifyRoster(d, room, d.roster);
  d.epoch = room.epoch;
  return room;
};
const manage = (action, fields = {}) => call(a, "manage", { action, ...fields });
const seal = d => pgp.seal(d, d.key, d.roster, pgp.randomHex(16), marker);
try {
  await db("INSERT INTO task12_users(id,username,username_normalized,password_hash,password_scheme,password_iterations,role,registered_at,created_at,updated_at) VALUES (?1,?1,?1,'','reset_required',0,'user',?2,?2,?2)", principal, now);
  await db("INSERT INTO task12_sessions(token_digest,user_id,session_version,created_at,last_seen_at,expires_at,client_kind) VALUES (?1,?2,1,?3,?3,?4,'browser')", await sessionStorageKey(session), principal, now, expires);
  await db("INSERT INTO task27_security(user_id,password_age_start_at) VALUES(?1,?2)", principal, now);
  await db("INSERT INTO task13_user_memberships(id,user_id,plan_code,starts_at,expires_at,is_lifetime,status,source,source_ref,created_by,metadata_json,created_at,updated_at) VALUES (?1,?1,'all_access_lifetime',?2,'',1,'active','fixture','qa','fixture','{}',?2,?2)", principal, now);
  await call(a, "create", { title: "合成验收", name: "A", minutes: 10, max_messages: 50, secure: true,
    invite: grant.invite, password: "", public_key: a.public_key }, 201);
  await call(b, "join", { proof: candidate.proof, invite: candidate.invite, name: "B", public_key: b.public_key });
  await call(outsider, "sync", { after: 0, epoch: 0 }, 403);
  await call(b, "manage", { action: "close" }, 403);
  await refresh(a);
  const payload = await seal(a);
  const ack = await call(a, "send", payload);
  assert.equal((await call(a, "send", payload)).seq, ack.seq);
  const messages = (await refresh(b)).messages;
  assert.equal(messages.length, 1);
  assert.equal(await pgp.open(b, b.key, b.roster, messages[0]), marker);
  const stored = await db("SELECT ciphertext FROM task38_messages WHERE room_id=?1", id);
  assert.equal(stored.length, 1);
  assert(stored[0].ciphertext === payload.ciphertext && !stored[0].ciphertext.includes(marker));
  report.sameCiphertext = true;
  await call(b, "report", { target: a.member_id, reason: "spam" });
  await manage("remove", { target: b.member_id });
  await call(b, "sync", { after: 0, epoch: 0 }, 403);
  const late = await pgp.enroll(outsider, grant.fragment);
  await call(outsider, "join", { proof: late.proof, invite: late.invite, name: "C", public_key: outsider.public_key }, 403);
  await refresh(a);
  const future = await seal(a);
  await call(a, "send", future);
  await assert.rejects(pgp.open(b, b.key, b.roster, { ...future, member_id: a.member_id }));
  await manage("close");
  await call(a, "sync", { after: 0, epoch: 0 }, 410);
  assert.equal((await db("SELECT count(*) AS n FROM task38_messages WHERE room_id=?1", id))[0].n, 0);
  report.result = "PASS";
} finally {
  await db("DELETE FROM task38_rooms WHERE id=?1", id);
  await db("DELETE FROM task12_users WHERE id=?1", principal);
  const count = await db("SELECT (SELECT COUNT(*) FROM task12_users WHERE id=?1)+(SELECT COUNT(*) FROM task38_rooms WHERE id=?2)+(SELECT COUNT(*) FROM task12_sessions WHERE user_id=?1) AS n", principal, id);
  assert.equal(count[0].n, 0);
  report.remainingFixtures = 0;
  await writeFile(folder + "hosted-" + Date.now() + ".json", JSON.stringify(report, null, 2));
  console.log("remaining fixtures", count[0].n);
}
