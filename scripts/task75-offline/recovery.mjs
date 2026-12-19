import { computeRecordTombstoneIdentities } from "../../functions/_lib/task30-privacy-service.mjs";
import { performance } from "node:perf_hooks";
import { createHash } from "node:crypto";
import { requireProof as check, snapshot, restoreNew } from "./sqlite.mjs";
import { deposit, readCopy } from "./archive.mjs";

const hash = (value) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const has = (db, table) =>
  Boolean(db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name=?").get(table));
const list = (db, table, sql) => (has(db, table) ? db.prepare(sql).all() : []);
const remote = new Set(["library", "original", "legacy"]);
const tuple = (item) =>
  JSON.stringify([item.subject, item.domain, item.item_id, item.generation, item.bytes]);

function validateFence(fence, at) {
  check(
    fence?.frozen === true &&
      fence.reconciled === true &&
      fence.drained === true &&
      Number.isSafeInteger(fence.through) &&
      fence.through >= at &&
      fence.through <= Date.now() &&
      typeof fence.issuer === "string" &&
      fence.issuer &&
      typeof fence.sequence === "string" &&
      fence.sequence &&
      ["accounts", "objects", "expired", "permanent", "files"].every((field) => Array.isArray(fence[field])),
    "INCOMPLETE_FENCE",
  );
}

function fileSet(files) {
  const ids = new Set();
  for (const file of files) {
    check(
      file.subject &&
        file.key &&
        file.version &&
        ["aeris", "ds"].includes(file.site) &&
        file.kind &&
        typeof file.body === "string" &&
        Number.isSafeInteger(file.size) &&
        file.size >= 0,
      "OBJECT_METADATA",
    );
    const id = JSON.stringify([file.site, file.key]);
    const bytes = Buffer.from(file.body, "base64");
    check(
      !ids.has(id) &&
        bytes.length === file.size &&
        bytes.toString("base64") === file.body &&
        file.sha256 === createHash("sha256").update(bytes).digest("hex"),
      "OBJECT_INTEGRITY",
    );
    ids.add(id);
  }
  return files.map(({ body: _body, ...item }) => item);
}

function verifyTask30(aeris) {
  const records = aeris
    .prepare(
      "SELECT user_id,entity_type,entity_key FROM task30_erasure_tombstones WHERE tombstone_level='permanent_erasure'",
    )
    .all();
  const retired = new Set(
    records.map((row) => JSON.stringify([row.user_id, row.entity_type, row.entity_key])),
  );
  if (!retired.size) return;
  const mappings = [
    ["task16_finance_categories", "category", "finance"],
    ["task16_finance_budgets", "budget", "finance"],
    ["task16_finance_transactions", "transaction", "finance"],
    ["task16_finance_raw_events", "raw_event", "finance"],
    ["task21_notification_events", "notification_event", "notifications_cloud"],
    ["task21_notification_candidates", "notification_candidate", "notifications_cloud"],
    ["task21_notification_pending_hints", "notification_hint", "notifications_cloud"],
  ];
  for (const [table, entity, category] of mappings) {
    for (const row of aeris.prepare("SELECT * FROM " + table).iterate()) {
      if (row.deleted_at) continue;
      const keys = computeRecordTombstoneIdentities(category, entity, row);
      for (const key of keys) {
        check(!retired.has(JSON.stringify([row.user_id, key.entityType, key.entityKey])), "ERASED_RECORD");
      }
    }
  }
}

async function verifyFences(aeris, ds, files, fence, audit, verifyRestoredSubjects) {
  verifyTask30(aeris);
  const actual = fileSet(files);
  check(hash(actual) === hash(fence.files), "INVENTORY_DRIFT");
  const subjects = new Set(
    aeris
      .prepare("SELECT id FROM task12_users WHERE deleted=0")
      .all()
      .map((r) => r.id),
  );
  const blocked = new Set();
  for (const event of fence.accounts) {
    check(event?.subject && Number.isFinite(Date.parse(event.deleted_at)), "INVALID_CLOSURE");
    blocked.add(event.subject);
  }
  check(blocked.size === fence.accounts.length, "DUPLICATE_CLOSURE");
  const events = list(
    aeris,
    "aeris_ds_erasure_events",
    "SELECT issuer,subject,acknowledged_at FROM aeris_ds_erasure_events",
  );
  for (const event of events) {
    check(event.issuer === fence.issuer && event.acknowledged_at != null, "ACCOUNT_ERASURE_PENDING");
    blocked.add(event.subject);
  }
  for (const { subject } of list(aeris, "task73_tombstones", "SELECT subject FROM task73_tombstones"))
    blocked.add(subject);
  for (const { subject } of list(ds, "ds_account_erasures", "SELECT subject FROM ds_account_erasures"))
    blocked.add(subject);
  for (const subject of blocked) {
    check(
      typeof subject === "string" &&
        subject &&
        !subjects.has(subject) &&
        !files.some((file) => file.subject === subject),
      "ACCOUNT_RESURRECTION",
    );
  }
  if (blocked.size) {
    check(
      blocked.size === fence.accounts.length &&
        has(aeris, "task73_tombstones") &&
        typeof verifyRestoredSubjects === "function",
      "CLOSURE_PROOF_REQUIRED",
    );
    // Task73 consumes D1's numbered-bind read API. No write operations are exposed.
    const reader = {
      prepare(sql) {
        check(/^\s*SELECT\s+1\s+FROM\s+task73_tombstones\b/i.test(sql), "UNEXPECTED_CLOSURE_QUERY");
        return {
          bind(...values) {
            const args = Object.fromEntries(values.map((value, index) => ["?" + (index + 1), value]));
            return { first: async () => aeris.prepare(sql).get(args) ?? null };
          },
        };
      },
    };
    check((await verifyRestoredSubjects(reader, fence.accounts)) === true, "CLOSURE_VERIFICATION");
  }
  for (const event of fence.permanent) {
    const row = aeris
      .prepare(
        "SELECT tombstone_generation FROM task30_erasure_tombstones WHERE user_id=? AND entity_type=? AND entity_key=? AND tombstone_level='permanent_erasure'",
      )
      .get(event.subject, event.type, event.key);
    check(
      row && Number.isSafeInteger(event.generation) && row.tombstone_generation >= event.generation,
      "MISSING_ERASURE",
    );
  }
  const denied = [...fence.objects];
  const evictions = new Map(audit.evictionReceipts(ds).map((item) => [tuple(item), item]));
  const cleanup = list(aeris, "task72_cleanup", "SELECT * FROM task72_cleanup WHERE state<>'cancelled'");
  for (const item of cleanup) {
    check(item.state === "complete", "CLEANUP_PENDING");
    check(
      !aeris
        .prepare("SELECT 1 FROM task71_inventory WHERE subject=? AND domain=? AND item_id=?")
        .get(item.subject, item.domain, item.item_id),
      "LIVE_DELETED_FILE",
    );
    const args = [item.generation, item.domain, item.item_id, item.subject, item.bytes];
    let objects;
    if (remote.has(item.domain)) {
      objects = evictions.get(tuple(item))?.objects;
      evictions.delete(tuple(item));
    } else {
      const receipt = aeris
        .prepare(
          "SELECT manifest FROM task72_cleanup_receipts WHERE generation=? AND domain=? AND item_id=? AND subject=? AND bytes=? AND completed_at IS NOT NULL",
        )
        .get(...args);
      if (receipt) objects = JSON.parse(receipt.manifest).objects;
    }
    check(Array.isArray(objects), "NO_CLEANUP_RECEIPT");
    for (const { key, version } of objects)
      denied.push({ site: remote.has(item.domain) ? "ds" : "aeris", key, version });
  }
  check(!evictions.size, "ORPHAN_EVICTION");
  for (const entry of denied) {
    check(["aeris", "ds"].includes(entry.site) && entry.key && entry.version, "INVALID_TOMBSTONE");
    // A newer object at the same key must be re-authorized separately, never overwritten.
    check(!files.some((file) => file.site === entry.site && file.key === entry.key), "OBJECT_RESURRECTION");
  }
  return audit.attestLedger(ds, {
    issuer: fence.issuer,
    subjects,
    expired: fence.expired,
    erasures: [...blocked],
  });
}

function financeCopy(payload) {
  const tables = (image, pattern) => image.records.filter((record) => pattern.test(record.name));
  return {
    at: payload.at,
    sequence: payload.sequence,
    ledger: payload.ledger,
    aeris: tables(payload.aeris, /^task(?:13|32|67|68|69|70|72)_/),
    ds: tables(payload.ds, /^(ds_wallet_|ds_recharge_|ds_supplier_|ds_call_|aeris_identities$)/),
    evidence: payload.files.filter((file) => file.kind === "payment"),
  };
}

function validateConfig(config) {
  check(
    config &&
      Object.keys(config).every((key) => ["rateVersion", "termsVersion", "deploymentIds"].includes(key)) &&
      typeof config.rateVersion === "string" &&
      config.rateVersion &&
      typeof config.termsVersion === "string" &&
      config.termsVersion &&
      Array.isArray(config.deploymentIds) &&
      config.deploymentIds.length === 2 &&
      config.deploymentIds.every((id) => typeof id === "string" && id),
    "CONFIG",
  );
}

export async function capture({
  mode,
  aeris,
  ds,
  files,
  config,
  fence,
  audit,
  verifyRestoredSubjects,
  ports,
  keys,
  alert,
}) {
  check(mode === "offline-rehearsal" && typeof alert === "function", "DISABLED");
  try {
    const at = fence.through;
    validateFence(fence, at);
    validateConfig(config);
    const ledger = await verifyFences(aeris, ds, files, fence, audit, verifyRestoredSubjects);
    check(audit.ledgerDigest(ledger) === fence.ledgerDigest, "LEDGER_FENCE");
    const payload = {
      at,
      sequence: fence.sequence,
      aeris: snapshot(aeris),
      ds: snapshot(ds),
      config: structuredClone(config),
      files: structuredClone(files),
      ledger,
    };
    const financial = financeCopy(payload);
    const base = { mode, at, ports, keys, alert: async () => {} };
    const money = await deposit({ ...base, payload: financial, scope: "financial" });
    const joint = await deposit({ ...base, payload, scope: "joint" });
    return {
      joint,
      money,
      at,
      verifiedAt: Date.now(),
      imageDigest: hash(payload),
      financialDigest: hash(financial),
    };
  } catch (error) {
    await alert({ event: "CAPTURE_REJECTED", at: Date.now() });
    throw error;
  }
}

export async function rehearse({
  mode,
  receipt,
  port,
  keys,
  fence,
  audit,
  verifyRestoredSubjects,
  baseline,
  alert,
  incidentAt,
}) {
  check(mode === "offline-rehearsal" && typeof alert === "function", "DISABLED");
  const start = performance.now();
  let aeris, ds;
  try {
    const base = { mode, port, keys, alert: async () => {} };
    const at = receipt.at;
    validateFence(fence, at);
    check(
      Number.isSafeInteger(incidentAt) && at <= incidentAt && incidentAt <= fence.through,
      "INVALID_RECOVERY_TIME",
    );
    const payload = await readCopy({ ...base, receipt: receipt.joint });
    const money = await readCopy({ ...base, receipt: receipt.money });
    check(
      hash(payload) === receipt.imageDigest &&
        payload.at === at &&
        payload.sequence === fence.sequence &&
        hash(money) === receipt.financialDigest &&
        hash(financeCopy(payload)) === receipt.financialDigest,
      "INCONSISTENT_ARCHIVES",
    );
    validateConfig(payload.config);
    aeris = restoreNew(payload.aeris, "aeris", baseline.aeris.dir, baseline.aeris.through);
    ds = restoreNew(payload.ds, "ds", baseline.ds.dir, baseline.ds.through);
    for (const db of [aeris, ds]) db.exec("PRAGMA query_only=ON");
    const ledger = await verifyFences(aeris, ds, payload.files, fence, audit, verifyRestoredSubjects);
    check(
      audit.ledgerDigest(ledger) === fence.ledgerDigest && hash(payload.ledger) === hash(ledger),
      "LEDGER_DRIFT",
    );
    return {
      rehearsalOnly: true,
      copy: port.name,
      verifiedTables: [payload.aeris.records.length, payload.ds.records.length],
      accounts: ledger.owners.length,
      identities: ledger.identities.length,
      unknownCount: ledger.holds.length,
      unknownMicros: String(ledger.holds.reduce((n, h) => n + BigInt(h.maximum_micros), 0n)),
      objects: payload.files.length,
      rpoMs: incidentAt - at,
      rtoMs: Math.ceil(performance.now() - start),
    };
  } catch (error) {
    await alert({ event: "RECOVERY_QUARANTINED", at: Date.now() });
    throw error;
  } finally {
    aeris?.close();
    ds?.close();
  }
}
