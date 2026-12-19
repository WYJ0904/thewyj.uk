import { generateKeyPairSync } from "node:crypto";
import { signOfflineReceipt, verifyOfflineReceipt } from "../../scripts/task75-offline/receipt.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import {
  privateR2,
  driveAppData,
  backupPolicy,
  deposit,
  readCopy,
} from "../../scripts/task75-offline/archive.mjs";
import { newFixture, restoreNew, snapshot } from "../../scripts/task75-offline/sqlite.mjs";
import { capture, rehearse } from "../../scripts/task75-offline/recovery.mjs";

const mode = "offline-rehearsal";
const dsRoot = process.env.TASK75_DS;
assert.ok(dsRoot, "Point TASK75_DS to the matching offline DS checkout");
const audit = await import(pathToFileURL(join(dsRoot, "scripts/task75-offline/ledger.mjs")));
const { populate } = await import(pathToFileURL(join(dsRoot, "scripts/task75-offline/synthetic.mjs")));
const issuer = "http://127.0.0.1:8381";
const config = {
  rateVersion: "test-rate",
  termsVersion: "test-terms",
  deploymentIds: ["fixture-a", "fixture-b"],
};
const subjects = new Set(["fixture-subject", "second-subject"]);
const newKey = () => randomBytes(32).toString("base64url");
function stores() {
  const r2 = new Map(),
    drive = new Map(),
    alerts = [];
  const alert = async (event) => alerts.push(event);
  const keys = Object.fromEntries(
    ["joint", "financial", "private-r2", "drive-appdata"].map((k) => [k, newKey()]),
  );
  const bucket = {
    offline: true,
    publicAccess: false,
    async put(key, body, opts) {
      assert.equal(opts.onlyIf.etagDoesNotMatch, "*");
      if (r2.has(key)) return null;
      r2.set(key, Buffer.from(body));
      return { version: "v1" };
    },
    async get(key) {
      const bytes = r2.get(key);
      return bytes && { version: "v1", arrayBuffer: async () => Uint8Array.from(bytes).buffer };
    },
  };
  const files = {
    offline: true,
    space: "appDataFolder",
    async create({ requestBody, media }) {
      assert.deepEqual(requestBody.parents, ["appDataFolder"]);
      const id = String(drive.size + 1);
      drive.set(id, { name: requestBody.name, body: Buffer.from(media.body) });
      return { data: { id, version: "1" } };
    },
    async get({ fileId, alt }) {
      const entry = drive.get(fileId);
      return {
        data:
          alt === "media"
            ? Uint8Array.from(entry.body).buffer
            : { name: entry.name, version: "1", spaces: ["appDataFolder"], trashed: false },
      };
    },
  };
  return {
    mode,
    keys,
    alerts,
    alert,
    ports: [privateR2(bucket), driveAppData(files)],
    r2,
    drive,
    bucket,
    files,
  };
}

function seedAeris(db) {
  for (const subject of subjects)
    db.prepare(
      "INSERT INTO task12_users(id,username,username_normalized,password_scheme,registered_at,created_at,updated_at) VALUES(?,?,?,'reset_required','','','')",
    ).run(subject, subject, subject);
  db.exec(
    "INSERT INTO task13_payment_orders(id,order_number,user_id,username_snapshot,plan_code,plan_name_snapshot,amount_cents,requested_at,updated_at) VALUES('order','test-001','fixture-subject','demo','all_access_monthly','test',3000,'','')",
  );
  db.exec(
    "INSERT INTO task48_knowledge_documents(id,user_id,file_id,share_id,title,file_name,doc_type,mime_type,size_bytes,status,created_at,updated_at) VALUES('d','fixture-subject','f','s','heading','x.txt','txt','text/plain',6,'indexed','','')",
  );
  db.exec(
    "INSERT INTO task48_knowledge_chunks(id,doc_id,user_id,chunk_index,content_text,created_at) VALUES('c','d','fixture-subject',0,'needle','')",
  );
}
function file(site, kind, key) {
  const body = Buffer.from("never-expose-this-fixture");
  return {
    subject: "fixture-subject",
    site,
    key,
    kind,
    version: "only-v1",
    size: body.length,
    sha256: createHash("sha256").update(body).digest("hex"),
    body: body.toString("base64"),
  };
}
function setup(a, d) {
  const baseline = {
    aeris: { dir: process.env.TASK75_AERIS_SCHEMA || "cloudflare/migrations", through: a },
    ds: { dir: process.env.TASK75_DS_SCHEMA || join(dsRoot, "migrations"), through: d },
  };
  const aeris = newFixture("aeris", baseline.aeris.dir, a);
  const ds = newFixture("ds", baseline.ds.dir, d);
  seedAeris(aeris);
  const now = Date.now();
  populate(ds, d, now);
  const files = [file("aeris", "knowledge", "file-a"), file("ds", "payment", "file-b")];
  const report = audit.attestLedger(ds, { issuer, subjects });
  assert.deepEqual(
    report.owners.map((o) => [o.paid_micros, o.gift_micros]),
    [
      [0, 0],
      [1250000, 500000],
      [650000, 0],
    ],
  );
  const fence = {
    issuer,
    frozen: true,
    drained: true,
    reconciled: true,
    through: now,
    sequence: "synthetic-0001",
    accounts: [],
    permanent: [],
    objects: [],
    expired: d >= 93 ? [{ lot: "grant:expired", expiresAt: now - 86400000 }] : [],
    files: files.map(({ body: _body, ...metadata }) => metadata),
    ledgerDigest: audit.ledgerDigest(report),
  };
  return { ...stores(), baseline, aeris, ds, files, config, fence, audit, incidentAt: now };
}

for (const [a, d] of [
  [67, 92],
  [72, 95],
]) {
  test("independent encrypted copies reconstitute all migrated tables " + a + "/" + d, async (t) => {
    const options = setup(a, d);
    const { aeris, ds, baseline, ports, r2, drive, alerts, fence } = options;
    let receipt;
    try {
      for (const [db, site] of [
        [aeris, "aeris"],
        [ds, "ds"],
      ]) {
        const image = snapshot(db);
        const recovered = restoreNew(image, site, baseline[site].dir, baseline[site].through);
        try {
          if (site === "aeris") {
            for (const term of ["heading", "needle"])
              assert.equal(
                recovered
                  .prepare("SELECT chunk_id FROM task48_knowledge_fts WHERE task48_knowledge_fts MATCH ?")
                  .get(term).chunk_id,
                "c",
              );
            assert.equal(
              recovered.prepare("SELECT amount_cents FROM task13_payment_orders").get().amount_cents,
              3000,
            );
          } else {
            assert.equal(
              recovered
                .prepare("SELECT rowid FROM ds_history_index_fts WHERE ds_history_index_fts MATCH 'lantern'")
                .get().rowid,
              41,
            );
            assert.equal(
              recovered
                .prepare(
                  "SELECT rowid FROM ds_history_index_short_fts WHERE ds_history_index_short_fts MATCH 'ax'",
                )
                .get().rowid,
              41,
            );
            assert.equal(
              recovered.prepare("SELECT gift_bonus_micros FROM ds_wallet_orders").get().gift_bonus_micros,
              d >= 93 ? 112000000 : 122000000,
            );
            assert.throws(() => recovered.exec("DELETE FROM ds_wallet_postings WHERE id='paid'"));
          }
        } finally {
          recovered.close();
        }
      }
      receipt = await capture(options);
    } finally {
      aeris.close();
      ds.close();
    }
    assert.ok(r2.size >= 2 && drive.size >= 2);
    for (const bytes of [...r2.values(), ...[...drive.values()].map((v) => v.body)]) {
      for (const phrase of [
        "only-synthetic",
        "fixture-subject",
        "never-expose-this-fixture",
        ...Object.values(options.keys),
      ])
        assert.equal(bytes.includes(phrase), false);
    }
    const { privateKey, publicKey } = generateKeyPairSync("ed25519");
    const expectedId = receipt.joint.root.id;
    const signed = signOfflineReceipt(receipt, privateKey);
    assert.throws(
      () => verifyOfflineReceipt(signed, generateKeyPairSync("ed25519").publicKey, expectedId),
      /UNTRUSTED_RECEIPT/,
    );
    assert.throws(() => verifyOfflineReceipt(signed, publicKey, "stale"), /UNTRUSTED_RECEIPT/);
    const altered = structuredClone(signed);
    altered.receipt.at--;
    assert.throws(() => verifyOfflineReceipt(altered, publicKey, expectedId), /UNTRUSTED_RECEIPT/);
    receipt = verifyOfflineReceipt(signed, publicKey, expectedId);
    const latest = { ...fence, through: Date.now() };
    for (const port of ports) {
      const evidence = await rehearse({
        ...options,
        receipt,
        port,
        fence: latest,
        incidentAt: latest.through,
      });
      assert.equal(evidence.unknownCount, 3);
      assert.equal(evidence.unknownMicros, "330380");
      assert.equal(evidence.identities, 2);
      assert.equal(evidence.accounts, 3);
      assert.equal(evidence.rpoMs, latest.through - fence.through);
      assert.ok(evidence.rtoMs > 0);
      t.diagnostic(JSON.stringify(evidence));
    }
    assert.equal(alerts.length, 0);
    if (process.env.TASK75_MINIFLARE === "1") {
      const { localD1Rehearsal, cutoverRehearsal } = await import(
        pathToFileURL(join(dsRoot, "scripts/task75-offline/local-d1.mjs"))
      );
      const { aeris: am, ds: dm } = await readCopy({ ...options, receipt: receipt.joint, port: ports[0] });
      if (d === 92) {
        const left = restoreNew(am, "aeris", baseline.aeris.dir, a);
        const right = restoreNew(dm, "ds", baseline.ds.dir, d);
        try {
          left.exec("PRAGMA query_only=ON");
          right.exec("PRAGMA query_only=ON");
          const verdict = await cutoverRehearsal(left, right, baseline.aeris.dir);
          assert.deepEqual(verdict.stamps, ["restored", "ds-0093", "aeris-0068", "aeris-0069"]);
          t.diagnostic(JSON.stringify(verdict));
        } finally {
          left.close();
          right.close();
        }
      } else
        for (const [site, image] of [
          ["aeris", am],
          ["ds", dm],
        ]) {
          const recovered = restoreNew(image, site, baseline[site].dir, baseline[site].through);
          try {
            recovered.exec("PRAGMA query_only=ON");
            const verdict = await localD1Rehearsal(recovered, site);
            assert.equal(verdict.tables, image.records.length);
            t.diagnostic(JSON.stringify(verdict));
          } finally {
            recovered.close();
          }
        }
    }
    if (d === 95) {
      const port = ports[0];
      const invalid = async (delta, reason) =>
        assert.rejects(rehearse({ ...options, receipt, port, fence: { ...latest, ...delta } }), reason);
      await invalid(
        { accounts: [{ subject: "fixture-subject", deleted_at: "2026-12-01T00:00:00Z" }] },
        /ACCOUNT_RESURRECTION/,
      );
      await invalid(
        { permanent: [{ subject: "fixture-subject", type: "entry", key: "e", generation: 1 }] },
        /MISSING_ERASURE/,
      );
      await invalid(
        { objects: [{ site: "aeris", key: "file-a", version: "only-v1" }] },
        /OBJECT_RESURRECTION/,
      );
      await invalid({ expired: [{ lot: "grant:gift", expiresAt: latest.through }] }, /GIFT_RESURRECTION/);
      await invalid({ ledgerDigest: "other" }, /LEDGER_DRIFT/);
      await invalid({ sequence: "next" }, /INCONSISTENT_ARCHIVES/);
      await invalid({ files: [] }, /INVENTORY_DRIFT/);
      await invalid({ drained: false }, /INCOMPLETE_FENCE/);
      assert.equal(alerts.length, 8);
      assert.ok(
        alerts.every((entry) => entry.event === "RECOVERY_QUARANTINED" && Object.keys(entry).length === 2),
      );
    }
  });
}

test("conditional write, second destination outage, corrupt copy, split custody and default-off", async () => {
  const opts = { ...stores(), scope: "joint", payload: { synthetic: true }, at: Date.now() };
  await assert.rejects(deposit({ ...opts, mode: undefined }), /DISABLED/);
  await assert.rejects(
    deposit({ ...opts, keys: { ...opts.keys, joint: opts.keys.financial } }),
    /KEY_SEPARATION/,
  );
  assert.equal(opts.r2.size, 0);
  const receipt = await deposit(opts);
  const [r2, drive] = opts.ports;
  const wrong = { ...opts.keys, joint: newKey() };
  await assert.rejects(readCopy({ ...opts, receipt, port: r2, keys: wrong }));
  const first = receipt.copies[r2.name][0];
  opts.r2.get(first.handle.key)[5] ^= 1;
  await assert.rejects(readCopy({ ...opts, receipt, port: r2 }), /COPY_DIGEST/);
  assert.deepEqual(await readCopy({ ...opts, receipt, port: drive }), opts.payload);
  opts.files.create = async () => {
    throw new Error("simulated offline");
  };
  await assert.rejects(deposit(opts), /simulated offline/);
  assert.equal(opts.alerts.at(-1).event, "BACKUP_INCOMPLETE");
  assert.throws(() => privateR2({ offline: true, publicAccess: true }), /PRIVATE_R2/);
  assert.throws(() => driveAppData({ offline: true, space: "drive" }), /PRIVATE_DRIVE/);
});

test("retention only schedules review on a verified successor, no purge", () => {
  const opt = { scope: "joint", now: 86400000, lastVerifiedAt: 0, legalHold: false, verifiedSuccessor: true };
  assert.deepEqual(backupPolicy(opt), { due: true, reviewAfter: 2592000000 });
  for (const extra of [
    { legalHold: true },
    { verifiedSuccessor: false },
    { scope: "financial" },
    { lastVerifiedAt: null },
  ]) {
    assert.equal(backupPolicy({ ...opt, ...extra }).reviewAfter, null);
  }
});

test("encrypted chunk order, binding, missing part and independent financial cadence", async () => {
  const opts = {
    ...stores(),
    scope: "financial",
    payload: { fixture: "q".repeat(4 * 1024 * 1024 + 128) },
    at: Date.now(),
  };
  const receipt = await deposit(opts);
  const port = opts.ports[0],
    parts = receipt.copies[port.name];
  assert.equal(parts.length, 2);
  parts.reverse();
  await assert.rejects(readCopy({ ...opts, receipt, port }), /CROSS_ARCHIVE/);
  parts.pop();
  await assert.rejects(readCopy({ ...opts, receipt, port }), /MISSING_PART/);
  assert.deepEqual(await readCopy({ ...opts, receipt, port: opts.ports[1] }), opts.payload);
});

test("schema drift, mismatched identity, missing orphan receipt, unconfirmed file inventory", async () => {
  const opt = setup(72, 95);
  try {
    const { aeris, ds, baseline, fence } = opt;
    assert.throws(
      () => audit.attestLedger(ds, { issuer, subjects: new Set(["fixture-subject"]) }),
      /UNMAPPED_IDENTITY/,
    );
    const forged = snapshot(aeris);
    forged.records[1].name = "task12_users;DROP TABLE task12_users";
    assert.throws(() => restoreNew(forged, "aeris", baseline.aeris.dir, 72), /TABLE_MISMATCH/);
    await assert.rejects(capture({ ...opt, files: opt.files.slice(0, 1) }), /INVENTORY_DRIFT/);
    await assert.rejects(capture({ ...opt, fence: { ...fence, ledgerDigest: "changed" } }), /LEDGER_FENCE/);
    aeris.exec("INSERT INTO task72_cleanup VALUES('g','fixture-subject','transfer','f',1,'pending')");
    await assert.rejects(capture(opt), /CLEANUP_PENDING/);
    aeris.exec("CREATE TABLE unreviewed(id TEXT PRIMARY KEY)");
    assert.throws(() => snapshot(aeris), /DRIFTED_SCHEMA/);
    assert.equal(opt.r2.size, 0);
  } finally {
    opt.aeris.close();
    opt.ds.close();
  }
});

test("Task30 permanent markers override live rows even if the marker is already in the image", async () => {
  const options = setup(72, 95);
  try {
    options.aeris.exec(
      "INSERT INTO task16_finance_categories(id,user_id,name,created_at,updated_at) VALUES('test-stale-category','fixture-subject','test','','')",
    );
    options.aeris.exec(
      "INSERT INTO task30_erasure_tombstones(id,user_id,category_key,entity_type,entity_key,reason,created_at,updated_at) VALUES('gone','fixture-subject','finance','category','test-stale-category','test','','')",
    );
    await assert.rejects(capture(options), /ERASED_RECORD/);
    assert.equal(options.r2.size, 0);
  } finally {
    options.aeris.close();
    options.ds.close();
  }
});

if (
  existsSync(
    join(process.env.TASK75_AERIS_SCHEMA || "cloudflare/migrations", "0073_account_lifecycle.sql"),
  ) &&
  existsSync(join(process.env.TASK75_DS_SCHEMA || join(dsRoot, "migrations"), "0096_ds_lifecycle.sql"))
) {
  test("Task73 permanent account block survives restore and stops a live identity", async () => {
    const opts = setup(73, 96);
    try {
      opts.aeris.exec(
        "INSERT INTO task73_tombstones(subject,deleted_at) VALUES('fixture-subject','2026-12-01T00:00:00Z')",
      );
      await assert.rejects(capture(opts), /ACCOUNT_RESURRECTION/);
      assert.equal(opts.r2.size, 0);
    } finally {
      opts.aeris.close();
      opts.ds.close();
    }
  });
}

if (process.env.TASK75_TASK73_SOURCE) {
  test("Task73 verifier rejects a closed subject missing Task30 completion", async () => {
    const opts = setup(73, 96);
    try {
      const { verifyRestoredSubjects } = await import(
        pathToFileURL(join(process.env.TASK75_TASK73_SOURCE, "functions/_lib/task73-lifecycle.mjs"))
      );
      const accounts = [{ subject: "missing-receipt", deleted_at: "2026-12-01T00:00:00Z" }];
      opts.aeris.exec(
        "INSERT INTO task73_tombstones(subject,deleted_at) VALUES('missing-receipt','2026-12-01T00:00:00Z')",
      );
      const fence = { ...opts.fence, accounts };
      await assert.rejects(capture({ ...opts, fence }), /CLOSURE_PROOF_REQUIRED/);
      await assert.rejects(capture({ ...opts, fence, verifyRestoredSubjects }), /Closure replay required/);
      assert.equal(opts.r2.size, 0);
    } finally {
      opts.aeris.close();
      opts.ds.close();
    }
  });
}
