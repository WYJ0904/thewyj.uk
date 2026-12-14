import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { Miniflare } from "miniflare";
import { onRequest } from "../../functions/api/[[path]].js";
import { hashSecret, PASSWORD_HASH_ITERATIONS, sessionStorageKey } from "../../functions/_lib/task12-crypto.mjs";
import { consentStatement } from "../../functions/_lib/task27-policy.mjs";
import { buildExtractablePdf } from "./pdf-fixtures.mjs";

const ROOT = path.resolve(import.meta.dirname, "../..");
const MIGRATIONS_DIR = path.join(ROOT, "cloudflare", "migrations");

async function loadMigrations(db) {
  const files = (await fs.readdir(MIGRATIONS_DIR))
    .filter((f) => /^\d{4}_.+\.sql$/.test(f))
    .sort();
  for (const file of files) {
    const sql = await fs.readFile(path.join(MIGRATIONS_DIR, file), "utf8");
    await db.exec(sql.replace(/\r?\n/g, " "));
  }
}

function sqlLiteral(val) {
  if (val === null || val === undefined) return "NULL";
  if (typeof val === "number") return Number.isFinite(val) ? String(val) : "NULL";
  return `'${String(val).replace(/'/g, "''")}'`;
}

async function copyOrdinaryTableRows(srcDb, dstDb, tableName) {
  const { results } = await srcDb.prepare(`SELECT * FROM ${tableName}`).all();
  if (!Array.isArray(results) || !results.length) return 0;
  const cols = Object.keys(results[0]);
  const colList = cols.map((c) => `"${c}"`).join(", ");
  for (const row of results) {
    const values = cols.map((c) => sqlLiteral(row[c])).join(", ");
    await dstDb.exec(`INSERT OR REPLACE INTO ${tableName} (${colList}) VALUES (${values});`);
  }
  return results.length;
}

async function callApi(env, method, route, { sessionToken = "", body = null, rawBody = null, headers = {} } = {}) {
  const reqHeaders = new Headers({ Origin: "http://127.0.0.1:8788", ...headers });
  if (sessionToken) reqHeaders.set("X-Session-Token", sessionToken);
  let requestBody;
  if (rawBody !== null) {
    requestBody = rawBody;
    if (!reqHeaders.has("Content-Length")) reqHeaders.set("Content-Length", String(rawBody.byteLength));
  } else if (body !== null) {
    reqHeaders.set("Content-Type", "application/json");
    requestBody = JSON.stringify(body);
  }
  const req = new Request(`http://127.0.0.1:8788${route}`, { method, headers: reqHeaders, body: requestBody });
  const tasks = [];
  const res = await onRequest({
    request: req,
    env,
    data: { requestId: `t48-drill-${Date.now()}-${Math.random().toString(16).slice(2, 8)}` },
    waitUntil: (p) => tasks.push(p),
  });
  await Promise.all(tasks);
  const text = await res.text();
  return {
    status: res.status,
    text,
    json: text ? JSON.parse(text) : null,
  };
}

const mf = new Miniflare({
  modules: true,
  script: "export default { fetch() { return new Response('ok'); } };",
  d1Databases: { SRC_DB: "wyj-t48-src-db", RESTORED_DB: "wyj-t48-restored-db" },
  r2Buckets: { SRC_R2: "wyj-t48-src-r2", BACKUP_R2: "wyj-t48-bak-r2", RESTORED_R2: "wyj-t48-dst-r2" },
});

try {
  const srcDb = await mf.getD1Database("SRC_DB");
  const restoredDb = await mf.getD1Database("RESTORED_DB");
  const srcR2 = await mf.getR2Bucket("SRC_R2");
  const backupR2 = await mf.getR2Bucket("BACKUP_R2");
  const restoredR2 = await mf.getR2Bucket("RESTORED_R2");

  await loadMigrations(srcDb);
  await loadMigrations(restoredDb);

  const config = JSON.parse(await fs.readFile(path.join(ROOT, "wrangler.jsonc"), "utf8"));
  const sharedVars = {
    ...config.vars,
    WYJ_ENVIRONMENT: "preview",
    WYJ_TASK12_PASSWORD_PEPPER: "drill-pepper-0123456789abcdef0123",
    WYJ_TASK14_TEMPORARY_SECRET: "drill-temp-0123456789abcdef01234",
    WYJ_TASK20_DEVICE_SESSION_SECRET: "drill-dev-0123456789abcdef012345",
    TASK48_KNOWLEDGE_ENABLED: "true",
    D1_RATE_LIMIT_ENABLED: "true",
    WORKERS_AI_ENABLED: "false",
    EMAIL_SENDING_ENABLED: "false",
  };

  const srcEnv = { ...sharedVars, WYJ_DB: srcDb, WYJ_STORAGE: srcR2 };
  const now = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
  const expiresAt = new Date(Date.now() + 86_400_000).toISOString().replace(/\.\d{3}Z$/, "Z");
  const pwHash = await hashSecret("Drill!Pass#48", sharedVars.WYJ_TASK12_PASSWORD_PEPPER);

  await srcDb.prepare(
    `INSERT INTO task12_users (id, username, username_normalized, password_hash, password_scheme, password_iterations, role, registered_at, created_at, updated_at, source_updated_at)
     VALUES ('u_drill_48', 'drill48', 'drill48', ?1, 'pbkdf2_sha256', ?2, 'user', ?3, ?3, ?3, ?3)`,
  ).bind(pwHash, PASSWORD_HASH_ITERATIONS, now).run();
  await consentStatement(srcDb, "u_drill_48", "drill").run();
  const sessToken = `sess_drill48_${"c".repeat(32)}`.slice(0, 43);
  const digest = await sessionStorageKey(sessToken);
  await srcDb.prepare(
    "INSERT INTO task12_sessions (token_digest, user_id, session_version, created_at, last_seen_at, expires_at, client_kind) VALUES (?1, 'u_drill_48', 1, ?2, ?2, ?3, 'browser')",
  ).bind(digest, now, expiresAt).run();

  // Upload a TXT and a CJK ToUnicode multi-page PDF to source DB + source R2
  const pdfBytes = buildExtractablePdf([
    ["Overview of composite synthesis"],
    ["第二页核心：复合材料与物理性能测试记录 PhysicalMaterialSpec"],
  ]);
  const pdfSha = crypto.createHash("sha256").update(pdfBytes).digest("hex");
  const initRes = await callApi(srcEnv, "POST", "/api/knowledge/uploads/init", {
    sessionToken: sessToken,
    body: { file_name: "composite-spec.pdf", mime_type: "application/pdf", size_bytes: pdfBytes.byteLength },
  });
  assert.equal(initRes.status, 201);
  const up = initRes.json.upload;
  const partPath = new URL(up.part_url.replace("{part_number}", "1"), "http://127.0.0.1:8788").pathname;
  const putRes = await callApi(srcEnv, "PUT", partPath, {
    sessionToken: sessToken,
    rawBody: pdfBytes,
    headers: { "Content-Type": "application/octet-stream", "X-Part-Sha256": pdfSha },
  });
  assert.ok([200, 201].includes(putRes.status));
  const createRes = await callApi(srcEnv, "POST", "/api/knowledge/documents", {
    sessionToken: sessToken,
    body: { session_id: up.session_id, file_id: up.file_id, title: "Composite Dossier Spec", auto_index: true },
  });
  assert.equal(createRes.status, 201);
  assert.equal(createRes.json.document.status, "indexed");
  const docId = createRes.json.document.id;

  // Back up R2 objects from SRC_R2 into BACKUP_R2, then copy into RESTORED_R2
  const listed = await srcR2.list();
  assert.ok(listed.objects.length >= 1, "Source R2 must have at least one stored object");
  const backedKeys = [];
  for (const objMeta of listed.objects) {
    const srcObj = await srcR2.get(objMeta.key);
    const bytes = new Uint8Array(await srcObj.arrayBuffer());
    await backupR2.put(objMeta.key, bytes, { httpMetadata: srcObj.httpMetadata, customMetadata: srcObj.customMetadata });
    await restoredR2.put(objMeta.key, bytes, { httpMetadata: srcObj.httpMetadata, customMetadata: srcObj.customMetadata });
    backedKeys.push(objMeta.key);
  }

  // Drill 1: Restore ONLY ordinary D1 tables (NO FTS5 virtual/shadow table import) into RESTORED_DB
  const ordinaryTablesToRestore = [
    "task12_users",
    "task12_sessions",
    "task27_policy_consents",
    "task22_upload_sessions",
    "task22_upload_files",
    "task22_shares",
    "task22_share_files",
    "task22_download_grants",
    "task28_file_events",
    "task48_metadata",
    "task48_knowledge_documents",
    "task48_knowledge_chunks",
    "task48_knowledge_jobs",
    "task48_knowledge_cleanup",
  ];
  for (const tbl of ordinaryTablesToRestore) {
    await copyOrdinaryTableRows(srcDb, restoredDb, tbl);
  }

  const restoredEnv = { ...sharedVars, WYJ_DB: restoredDb, WYJ_STORAGE: restoredR2 };

  // Confirm FTS5 is empty after ordinary-table-only restore (no SQLite CLI FTS dump restored)
  const preFtsRow = await restoredDb.prepare("SELECT COUNT(*) AS cnt FROM task48_knowledge_fts").first();
  assert.equal(Number(preFtsRow.cnt), 0);
  const preSearch = await callApi(restoredEnv, "GET", "/api/knowledge/search?q=" + encodeURIComponent("材料"), {
    sessionToken: sessToken,
  });
  assert.equal(preSearch.status, 200);
  assert.equal(preSearch.json.total, 0);

  // Rebuild all active restored docs from restored R2 via supported Task 48 rebuild endpoint
  const listAfterRestore = await callApi(restoredEnv, "GET", "/api/knowledge/documents", { sessionToken: sessToken });
  assert.equal(listAfterRestore.json.total, 1);
  for (const doc of listAfterRestore.json.documents) {
    const rb = await callApi(restoredEnv, "POST", `/api/knowledge/documents/${doc.id}/rebuild`, {
      sessionToken: sessToken,
      body: {},
    });
    assert.equal(rb.status, 200, `Rebuild on restored DB failed: ${rb.text}`);
    assert.equal(rb.json.document.status, "indexed");
  }

  // Re-verify CJK two-char search ('材料' & '物理') and Page 2 jump after D1 rebuild
  for (const term of ["材料", "物理", "PhysicalMaterialSpec"]) {
    const res = await callApi(restoredEnv, "GET", "/api/knowledge/search?q=" + encodeURIComponent(term), {
      sessionToken: sessToken,
    });
    assert.equal(res.status, 200);
    assert.equal(res.json.total, 1, `Restored search mismatch for ${term}: ${res.text}`);
    assert.equal(res.json.hits[0].page_number, 2);
  }

  // Drill 2: Simulate R2 source object loss -> observe failure -> restore R2 object -> verify download & rebuild recover
  const fileRow = await restoredDb.prepare("SELECT object_key FROM task22_share_files WHERE file_id = ?1").bind(up.file_id).first();
  assert.ok(fileRow?.object_key);
  await restoredR2.delete(fileRow.object_key);

  const missingRebuild = await callApi(restoredEnv, "POST", `/api/knowledge/documents/${docId}/rebuild`, {
    sessionToken: sessToken,
    body: {},
  });
  assert.equal(missingRebuild.status, 404);
  assert.equal(missingRebuild.json.code, "knowledge_source_missing");

  // Restore ONLY the missing R2 object from backupR2
  const bakObj = await backupR2.get(fileRow.object_key);
  const bakBytes = new Uint8Array(await bakObj.arrayBuffer());
  assert.equal(crypto.createHash("sha256").update(bakBytes).digest("hex"), pdfSha);
  await restoredR2.put(fileRow.object_key, bakBytes, { httpMetadata: bakObj.httpMetadata, customMetadata: bakObj.customMetadata });

  const recoveredRebuild = await callApi(restoredEnv, "POST", `/api/knowledge/documents/${docId}/rebuild`, {
    sessionToken: sessToken,
    body: {},
  });
  assert.equal(recoveredRebuild.status, 200);
  assert.equal(recoveredRebuild.json.document.status, "indexed");
  const recoveredDl = await callApi(restoredEnv, "POST", `/api/knowledge/documents/${docId}/download`, {
    sessionToken: sessToken,
    body: {},
  });
  assert.equal(recoveredDl.status, 200);
  assert.ok(recoveredDl.json.download.url.includes("/api/transfer/shares/"));

  console.log(`Task 48 recovery drill PASSED (D1 ordinary-table restore + FTS5 rebuild + separate R2 restore for ${backedKeys.length} object(s)).`);
} finally {
  await mf.dispose();
}
process.exit(0);
