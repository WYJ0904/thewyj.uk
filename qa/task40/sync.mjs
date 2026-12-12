import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { mergeStudyPlan, syncLearningData } from "../../functions/_lib/task11-service.mjs";
import { PLAN_ID, dayKey, planAt, countStudyDays } from "../../js/language/study-plan.js";
import "../../learning-sync.js";

const { LearningSyncManager, makeRecordId } = globalThis.WYJLearningSync;
const zone = "Asia/Hong_Kong", profile = "计划验收", language = "japanese";
const entry = (from, goal, extra = {}) => ({
  profile, language, from, goal, review: goal ? 2 : 0, weekly: goal ? 5 : 0,
  days: [1, 2, 3, 4, 5], reminder: goal ? "goal" : "off", time: "19:30", ...extra,
});
const plan = (...entries) => ({ data_type: "learning_config", record_id: PLAN_ID, payload: { zone, entries } });
assert.equal(makeRecordId("config", ["study-planner"]), PLAN_ID);

// Offline edits spanning midnight are accepted as today's intent. They cannot
// insert backdated targets, remove another language, or rewrite a previous day.
const saved = { zone, entries: [entry("2025-12-30", 8), entry("2025-12-30", 9, { language: "english" })] };
const previous = { payload_json: JSON.stringify(saved), server_version: 4 };
const now = Date.parse("2025-12-31T16:00:00Z");
const change = { ...plan(entry("2025-12-30", 450), entry("2025-12-31", 0)), base_server_version: 4 };
const changed = mergeStudyPlan(previous, change, now).canonical.payload;
assert.deepEqual(changed.entries, [...saved.entries, entry("2026-01-01", 0)]);
assert.equal(planAt(changed, profile, language, "2025-12-31").goal, 8);
assert.equal(planAt(changed, profile, language, "2026-01-01").goal, 0);
assert.equal(mergeStudyPlan(previous, { ...change, deleted: true }, now).issue, "plan_invalid");
assert.equal(mergeStudyPlan(previous, { ...change, payload: { ...saved, zone: "UTC" } }, now).issue, "plan_invalid");
assert.equal(mergeStudyPlan(previous, { ...change, ...plan(entry("2026-01-02", 5)) }, now).issue, "plan_invalid");
assert.equal(mergeStudyPlan(previous, { ...change, base_server_version: 5 }, now).issue, "plan_conflict");
console.log("PASS plan effective dates, cancellation, immutable zone, existing history and version");

const sql = await readFile(new URL("../../cloudflare/migrations/0002_low_risk_cloud_services.sql", import.meta.url), "utf8");
const useD1 = process.argv.includes("--d1");
let db, stop;
if (useD1) {
  const { Miniflare } = await import("miniflare");
  const server = new Miniflare({ modules: true, script: "export default {fetch(){return new Response()}}",
    d1Databases: { WYJ_DB: "task40-sync-isolated" }, d1Persist: false, compatibilityDate: "2026-08-06" });
  stop = () => server.dispose();
  db = await server.getD1Database("WYJ_DB");
} else {
  // Execute the same numbered SQL statements in a lightweight in-memory DB.
  const { DatabaseSync } = await import("node:sqlite");
  const sqlite = new DatabaseSync(":memory:");
  stop = () => sqlite.close();
  db = {
    exec: text => sqlite.exec(text),
    prepare: text => ({ bind(...values) {
      const stmt = sqlite.prepare(text);
      const args = Object.fromEntries(values.map((v, i) => ["?" + (i + 1), v]));
      return { first: () => stmt.get(args), all: () => ({ results: stmt.all(args) }),
        execute: () => stmt.columns().length ? { results: stmt.all(args) } : { meta: stmt.run(args) } };
    } }),
    batch(statements) {
      sqlite.exec("BEGIN");
      try {
        const results = statements.map(s => s.execute());
        sqlite.exec("COMMIT");
        return results;
      } catch (error) { sqlite.exec("ROLLBACK"); throw error; }
    },
  };
}

const today = dayKey(Date.now(), zone);
const devices = [];
function device() {
  const storage = new Map(), applied = [], navigator = { onLine: true };
  const manager = new LearningSyncManager({
    storage: { getItem: k => storage.get(k), setItem: (k, v) => storage.set(k, v) },
    onlineSource: { navigator }, applyRecord: r => applied.push(r),
    transport: body => syncLearningData(db, { id: manager.accountId }, body),
  });
  const start = (accountId = "synthetic-a") => manager.start({ accountId, clientVersion: "test40" });
  const read = () => manager.getRecord("learning_config", PLAN_ID);
  const write = value => manager.upsert(value, { schedule: false });
  start();
  devices.push(manager);
  return { manager, navigator, applied, read, write, start, sync: () => manager.syncNow() };
}

try {
  await db.exec(sql.replace(/\r?\n/g, " "));
  const a = device(), b = device();
  a.navigator.onLine = false;
  a.write(plan(entry("2025-02-01", 10)));
  assert.equal((await a.sync()).offline, true);
  a.start();
  assert.equal(a.read().dirty, true);
  a.navigator.onLine = true;
  const transport = a.manager.transport;
  a.manager.transport = async body => { await transport(body); throw new Error("lost receipt"); };
  assert.equal((await a.sync()).ok, false);
  assert.equal(a.read().dirty, true);
  a.manager.transport = transport;
  assert.equal((await a.sync()).plan_conflict, false);
  assert.equal(a.read().server_version, 1);
  assert.deepEqual(a.read().payload.entries, [entry(today, 10)]);
  const backup = a.manager.exportBackup();
  await b.sync();
  assert.deepEqual(b.read().payload, a.read().payload);
  a.write(plan(entry(today, 11)));
  b.write(plan(entry(today, 12)));
  const raced = await Promise.all([a.sync(), b.sync()]);
  assert.equal(raced.filter(r => r.plan_conflict).length, 1);
  const loser = raced[0].plan_conflict ? a : b;
  assert.equal(loser.applied.at(-1).plan_conflict, true);
  assert.match(loser.manager.lastDetail, /其他设备/);
  assert.equal(a.read().server_version, 2);
  assert.deepEqual(a.read().payload, b.read().payload);
  assert.equal(a.read().payload.entries.length, 1);
  assert.equal(a.manager.importBackup(backup).ignored, 1);
  console.log("PASS offline restart, lost receipt, concurrent conflict and old backup");

  const finishedAt = "2025-06-01T15:59:59.000Z";
  const round = id => ({ data_type: "test_history", record_id: makeRecordId("history", [profile, id]),
    updated_at: finishedAt, payload: { id, language, finishedAt, mode: "review-history", total: 4, correct: 1, skipped: 1 } });
  const first = round("one"), second = round("two");
  const rounds = d => d.manager.recordsFor("test_history", makeRecordId("history", [profile]) + "|");
  const stats = d => countStudyDays(rounds(d).filter(r => !r.deleted).map(r => r.payload), language, zone);
  a.write(plan(entry(today, 501)));
  a.write(first);
  b.write(second);
  const [ar, br] = await Promise.all([a.sync(), b.sync()]);
  assert.ok(ar.plan_invalid && br.ok);
  assert.ok(a.applied.some(record => record.plan_invalid));
  assert.deepEqual(a.read().payload, b.read().payload);
  await Promise.all([a.sync(), b.sync()]);
  assert.deepEqual(stats(a), stats(b));
  assert.deepEqual(stats(a).get("2025-06-01"), { total: 6, rounds: 2, review: 6, correct: 2 });
  const regrade = { ...first, payload: { ...first.payload, correct: 2 }, updated_at: "2025-06-02T01:00:00Z" };
  a.write(regrade);
  await a.sync();
  assert.equal(stats(a).get("2025-06-01").correct, 3);
  a.write({ ...regrade, payload: { ...regrade.payload, finishedAt: "2025-05-30T03:00:00Z" } });
  await a.sync();
  assert.equal(stats(a).size, 1);
  assert.equal(stats(a).get("2025-06-01").total, 6);
  const invalid = round("invalid");
  a.write({ ...invalid, payload: { ...invalid.payload, id: "another" } });
  const future = round("future");
  a.write({ ...future, payload: { ...future.payload, finishedAt: "2099-01-01T00:00:00Z" } });
  await a.sync();
  assert.equal(a.manager.dirtyRecords().length, 0);
  assert.equal(a.applied.filter(r => r.history_invalid).length, 3);
  assert.equal(stats(a).get("2025-06-01").total, 6);
  console.log("PASS mixed batch, legitimate repetition, regrade, timestamp and ID validation");

  a.write({ ...first, deleted: true, updated_at: "2025-06-02T02:00:00Z" });
  await a.sync();
  b.write({ ...regrade, updated_at: "2025-06-02T03:00:00Z" });
  await b.sync();
  assert.ok(rounds(b).find(r => r.record_id === first.record_id).deleted);
  assert.equal(stats(b).get("2025-06-01").total, 3);
  b.manager.applyServerRecord({ ...regrade, server_version: 1 });
  assert.equal(stats(b).get("2025-06-01").total, 3);
  const legacy = round("legacy");
  b.write({ ...legacy, payload: { id: "legacy", score: 60 } });
  await b.sync();
  assert.equal(b.manager.getRecord("test_history", legacy.record_id).payload.score, 60);
  b.start("synthetic-b");
  await b.sync();
  assert.equal(b.read(), null);
  assert.equal(rounds(b).length, 0);
  b.start();
  assert.deepEqual(b.read().payload, a.read().payload);
  assert.equal(stats(b).get("2025-06-01").rounds, 1);
  console.log("PASS deletion race, delayed older page, legacy score, account switch");

  // Simulate a delayed pull after the server has acknowledged A's write.
  // A changes its draft again while B commits a newer version.
  a.write(plan(entry(today, 15)));
  a.manager.transport = async body => {
    const receipt = await transport(body);
    a.write(plan(entry(today, 16)));
    await b.sync();
    b.write(plan(entry(today, 17)));
    assert.equal((await b.sync()).plan_conflict, false);
    const pull = await transport({ ...body, changes: [] });
    return { ...pull, results: receipt.results };
  };
  assert.equal((await a.sync()).plan_conflict, true);
  assert.deepEqual(a.read().payload, b.read().payload);
  assert.equal(a.read().payload.entries[0].goal, 17);
  assert.equal(a.read().dirty, false);
  a.manager.transport = transport;
  await a.sync();
  assert.equal(a.read().server_version, b.read().server_version);
  console.log("PASS post-receipt concurrent change is never overwritten by an in-flight edit");

  const interrupted = plan(entry(today, 2, { time: "19:20" }));
  const offlineEdit = plan(entry(today, 3, { time: "20:15" }));
  async function loseThenEdit() {
    a.write(interrupted);
    a.manager.transport = async body => { await transport(body); throw new Error("offline after write"); };
    assert.equal((await a.sync()).ok, false);
    a.navigator.onLine = false;
    a.write(offlineEdit);
    assert.equal((await a.sync()).offline, true);
    a.start();
    assert.deepEqual(a.read().payload, offlineEdit.payload);
    a.navigator.onLine = true;
    a.manager.transport = transport;
  }
  await loseThenEdit();
  const recovered = await a.sync();
  assert.equal(recovered.plan_conflict, false);
  assert.equal(recovered.pending, 0);
  await b.sync();
  assert.deepEqual(a.read().payload, offlineEdit.payload);
  assert.deepEqual(b.read().payload, offlineEdit.payload);
  await loseThenEdit();
  await b.sync();
  assert.deepEqual(b.read().payload, interrupted.payload);
  const independent = plan(entry(today, 9));
  b.write(independent);
  await b.sync();
  assert.equal((await a.sync()).plan_conflict, true);
  assert.deepEqual(a.read().payload, independent.payload);
  console.log("PASS lost receipt plus offline edit survives restart, intervening device still wins");

  const counts = { writes: 0, notices: 0, schedules: 0 };
  const bulk = device().manager;
  const ids = Array.from({ length: 502 }, (_, i) => {
    const record = round("archive-" + i);
    bulk.applyServerRecord({ ...record, server_version: i + 1 });
    return record.record_id;
  });
  bulk.storage.setItem = () => counts.writes++;
  bulk.onStatus = () => counts.notices++;
  bulk.schedule = () => counts.schedules++;
  bulk.removeHistory([...ids.slice(0, 501), ids[0], PLAN_ID]);
  bulk.removeHistory(ids.slice(0, 501));
  assert.deepEqual(counts, { writes: 1, notices: 1, schedules: 1 });
  assert.equal(bulk.dirtyRecords().length, 501);
  assert.equal(bulk.getRecord("test_history", ids[501]).deleted, false);
  assert.equal(bulk.getRecord("test_history", ids[0]).server_version, 1);
  console.log("PASS 501 explicit history removals persist once and repeated removals do nothing");
  console.log(useD1 ? "Task40 sync on isolated Miniflare D1" : "Task40 sync on in-memory SQLite");
} finally {
  for (const manager of devices) manager.stop();
  await stop();
}
