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
  for (const f of files.filter((f) => f < "0083")) await apply(f);
  await prepareAccountErasureStatement(db, id, now, "test-closure").run();
  await db
    .prepare(
      "UPDATE task30_erasure_requests SET status='retry_pending',error_code='account_erasure_interrupted' WHERE id='test-closure'",
    )
    .run();
  for (const mode of ["preview", "unverified"]) {
    await prepareAccountErasureStatement(db, mode, now, mode).run();
  }
  await db
    .prepare(
      "UPDATE task30_erasure_requests SET mode='preview', status='requested' WHERE id='preview'",
    )
    .run();
  await db
    .prepare(
      "UPDATE task30_erasure_requests SET stepup_verified=0,status='requested' WHERE id='unverified'",
    )
    .run();
  for (const f of files.filter((f) => f >= "0083")) await apply(f);
  assert.deepEqual(
    (await db.prepare("SELECT subject FROM task73_tombstones").all()).results,
    [{ subject: id }],
  );
  await assert.rejects(
    db
      .prepare(
        `INSERT INTO task12_users
   (id,username,username_normalized,password_hash,password_scheme,password_iterations,role,registered_at,created_at,updated_at)
   VALUES (?1,'missing','missing','hash','pbkdf2_sha256',100000,'user',?2,?2,?2)`,
      )
      .bind(id, now)
      .run(),
    /ACCOUNT_TOMBSTONE/,
  );
  const result = await runPrivacyRetentionCleanup(
    {
      env: { WYJ_DB: db, WYJ_STORAGE: storage, WYJ_ENVIRONMENT: "development" },
    },
    { forceRetry: true, environment: "development" },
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
  assert.equal(
    await db
      .prepare("SELECT count(*) AS n FROM task73_tombstones WHERE subject=?")
      .bind(id)
      .first("n"),
    1,
  );
  console.log("absent subject closure verified");
} finally {
  await mf.dispose();
}
