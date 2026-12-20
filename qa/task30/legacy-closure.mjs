import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { Miniflare } from "miniflare";
import {
  prepareAccountErasureStatement,
  runPrivacyRetentionCleanup,
} from "../../functions/_lib/task30-privacy-service.mjs";

const mf = new Miniflare({
  modules: true,
  cf: false,
  outboundService() {
    throw Error("local only");
  },
  script: "export default {fetch(){return new Response()}}",
  d1Databases: ["DB"],
  r2Buckets: ["R2"],
});
try {
  const db = await mf.getD1Database("DB"),
    storage = await mf.getR2Bucket("R2");
  const now = new Date().toISOString();
  const id = "absent-closure-test";
  const apply = async (file) =>
    db.exec(
      (await readFile("cloudflare/migrations/" + file, "utf8")).replace(
        /\r?\n/g,
        " ",
      ),
    );
  const files = (await readdir("cloudflare/migrations"))
    .filter((f) => /^\d{4}_.+\.sql$/.test(f))
    .sort();
  for (const f of files) await apply(f);
  await prepareAccountErasureStatement(db, id, now, "test-closure").run();
  await db
    .prepare(
      "UPDATE task30_erasure_requests SET status='retry_pending',error_code='account_erasure_interrupted' WHERE id='test-closure'",
    )
    .run();
  const result = await runPrivacyRetentionCleanup(
    {
      env: { WYJ_DB: db, WYJ_STORAGE: storage, WYJ_ENVIRONMENT: "development" },
    },
    { triggerSource: "scheduled", forceRetry: false, environment: "development" },
  );
  assert.deepEqual(result.summary.errors, []);
  assert.equal(
    await db
      .prepare(
        "SELECT status FROM task30_erasure_requests WHERE id='test-closure'",
      )
      .first("status"),
    "completed",
  );
  for (const [table, col] of [
    ["task12_users", "id"],
    ["task16_finance_user_versions", "user_id"],
  ]) {
    assert.equal(
      await db
        .prepare("SELECT count(*) AS n FROM " + table + " WHERE " + col + "=?")
        .bind(id)
        .first("n"),
      0,
    );
  }
  const request = await db.prepare(
    "SELECT user_id, mode, stepup_verified, access_revoked_at FROM task30_erasure_requests WHERE id='test-closure'",
  ).first();
  assert.deepEqual(request, {
    user_id: id, mode: "commit", stepup_verified: 1, access_revoked_at: now,
  });
  const repeat = await runPrivacyRetentionCleanup(
    { env: { WYJ_DB: db, WYJ_STORAGE: storage, WYJ_ENVIRONMENT: "development" } },
    { triggerSource: "scheduled", forceRetry: false },
  );
  assert.equal(repeat.summary.interrupted_account_erasures_resumed, 0);
  assert.deepEqual(repeat.summary.errors, []);
  console.log("legacy absent closure verified");
} finally {
  await mf.dispose();
}
