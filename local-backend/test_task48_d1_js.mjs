import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { Miniflare } from "miniflare";
import { onRequest } from "../functions/api/[[path]].js";
import { hashSecret, PASSWORD_HASH_ITERATIONS, sessionStorageKey } from "../functions/_lib/task12-crypto.mjs";
import { consentStatement } from "../functions/_lib/task27-policy.mjs";
import { runPrivacyRetentionCleanup, executeAccountClosureSteps } from "../functions/_lib/task30-privacy-service.mjs";
import { parseKnowledgeDocument, Task48Error } from "../functions/_lib/task48-parser.mjs";
import { ROUTE_WHITELIST_SUMMARY, AUTH_REQUIRED_PATHS } from "../functions/_lib/seo-manifest.mjs";
import {
  buildCorruptedPdf,
  buildEncryptedPdf,
  buildExtractablePdf,
  buildNoTextLayerPdf,
} from "../qa/task48/pdf-fixtures.mjs";

const ROOT = process.cwd();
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

async function callApi(env, method, route, { sessionToken = "", body = null, rawBody = null, headers = {}, origin = "http://127.0.0.1:8788" } = {}) {
  const reqHeaders = new Headers({ ...headers });
  if (origin !== null) reqHeaders.set("Origin", origin);
  if (sessionToken) reqHeaders.set("X-Session-Token", sessionToken);
  let requestBody;
  if (rawBody !== null) {
    requestBody = rawBody;
    if (!reqHeaders.has("Content-Length")) {
      reqHeaders.set("Content-Length", String(rawBody.byteLength));
    }
  } else if (body !== null) {
    reqHeaders.set("Content-Type", "application/json");
    requestBody = JSON.stringify(body);
  }
  const req = new Request(`http://127.0.0.1:8788${route}`, { method, headers: reqHeaders, body: requestBody });
  const tasks = [];
  const res = await onRequest({
    request: req,
    env,
    data: { requestId: `t48-${Date.now()}-${Math.random().toString(16).slice(2, 8)}` },
    waitUntil: (p) => tasks.push(p),
  });
  await Promise.all(tasks);
  const ct = String(res.headers.get("Content-Type") || "");
  const buf = new Uint8Array(await res.arrayBuffer());
  const text = ct.includes("json") || ct.startsWith("text/") ? new TextDecoder().decode(buf) : "";
  return {
    status: res.status,
    headers: res.headers,
    bytes: buf,
    text,
    json: ct.includes("json") && text ? JSON.parse(text) : null,
  };
}

function sha256Hex(bytes) {
  return crypto.createHash("sha256").update(bytes).digest("hex");
}

async function uploadKnowledgeDoc(env, sessionToken, { fileName, mimeType, bytes, title = "", autoIndex = true }) {
  const initRes = await callApi(env, "POST", "/api/knowledge/uploads/init", {
    sessionToken,
    body: {
      file_name: fileName,
      mime_type: mimeType,
      size_bytes: bytes.byteLength,
    },
  });
  assert.equal(initRes.status, 201, `upload init failed: ${initRes.text}`);
  const upload = initRes.json.upload;
  const partPath = new URL(upload.part_url.replace("{part_number}", "1"), "http://127.0.0.1:8788").pathname;
  const putRes = await callApi(env, "PUT", partPath, {
    sessionToken,
    rawBody: bytes,
    headers: {
      "Content-Type": "application/octet-stream",
      "X-Part-Sha256": sha256Hex(bytes),
    },
  });
  assert.ok([200, 201].includes(putRes.status), `part upload failed: ${putRes.text}`);
  const createRes = await callApi(env, "POST", "/api/knowledge/documents", {
    sessionToken,
    body: {
      session_id: upload.session_id,
      file_id: upload.file_id,
      ...(title ? { title } : {}),
      auto_index: autoIndex,
    },
  });
  return { initRes, putRes, createRes, fileId: upload.file_id, shareId: upload.share_id };
}

// 0. Static privacy boundary checks: /knowledge must be noindex and never in public sitemap
assert.ok(AUTH_REQUIRED_PATHS.has("/knowledge"), "/knowledge must be in AUTH_REQUIRED_PATHS (noindex)");
for (const entry of ROUTE_WHITELIST_SUMMARY.indexable) {
  assert.ok(!String(entry.path).startsWith("/knowledge"), `private path ${entry.path} must not be in sitemap indexable entries`);
}

// Deterministic parser timeout test (1 ms timeout on medium document)
{
  const bigLines = Array.from({ length: 600 }, (_, i) => `Line ${i}: Aeris timeout test content block`);
  const textBytes = new TextEncoder().encode(bigLines.join("\n\n"));
  await assert.rejects(
    () => parseKnowledgeDocument({ docType: "txt", bytes: textBytes, timeoutMs: -1 }),
    (err) => err instanceof Task48Error && err.code === "knowledge_parse_timeout",
  );
}

const mf = new Miniflare({
  modules: true,
  script: "export default { fetch() { return new Response('ok'); } };",
  d1Databases: { WYJ_DB: "wyj-t48-test" },
  r2Buckets: { WYJ_STORAGE: "wyj-t48-r2" },
});

try {
  const db = await mf.getD1Database("WYJ_DB");
  const r2 = await mf.getR2Bucket("WYJ_STORAGE");
  await loadMigrations(db);

  const config = JSON.parse(await fs.readFile(path.join(ROOT, "wrangler.jsonc"), "utf8"));
  assert.equal(config.env.production.vars.TASK48_KNOWLEDGE_ENABLED, "false", "Task 48 must remain OFF in production by default");
  assert.equal(config.env.preview.vars.TASK48_KNOWLEDGE_ENABLED, "true", "Task 48 must be ON in preview");

  const baseEnv = {
    ...config.vars,
    WYJ_ENVIRONMENT: "preview",
    WYJ_DB: db,
    WYJ_STORAGE: r2,
    WYJ_TASK12_PASSWORD_PEPPER: "task48-test-pepper-0123456789abcdef",
    WYJ_TASK14_TEMPORARY_SECRET: "task48-temp-secret-0123456789abcdef",
    WYJ_TASK20_DEVICE_SESSION_SECRET: "task48-device-secret-0123456789abcdef",
    TASK48_KNOWLEDGE_ENABLED: "true",
    TASK48_MAX_FILE_BYTES: String(256 * 1024),
    TASK48_MAX_PDF_PAGES: "3",
    TASK48_MAX_DOCS_PER_USER: "4",
    TASK48_MAX_BYTES_PER_USER: String(512 * 1024),
    D1_RATE_LIMIT_ENABLED: "true",
    WORKERS_AI_ENABLED: "false",
    EMAIL_SENDING_ENABLED: "false",
  };

  const now = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
  const expiresAt = new Date(Date.now() + 86_400_000).toISOString().replace(/\.\d{3}Z$/, "Z");
  const pwHash = await hashSecret("Task48!Pass#99", baseEnv.WYJ_TASK12_PASSWORD_PEPPER);

  async function seedUser(id, username, withTools = true) {
    await db.prepare(
      `INSERT INTO task12_users (
        id, username, username_normalized, password_hash, password_scheme, password_iterations,
        role, registered_at, created_at, updated_at, source_updated_at
      ) VALUES (?1, ?2, ?3, ?4, 'pbkdf2_sha256', ?5, 'user', ?6, ?6, ?6, ?6)`,
    ).bind(id, username, username.toLowerCase(), pwHash, PASSWORD_HASH_ITERATIONS, now).run();
    await consentStatement(db, id, "task48-test").run();
    const sessionToken = `sess_${id}_${"b".repeat(32)}`.slice(0, 43);
    const digest = await sessionStorageKey(sessionToken);
    await db.prepare(
      `INSERT INTO task12_sessions (token_digest, user_id, session_version, created_at, last_seen_at, expires_at, client_kind)
       VALUES (?1, ?2, 1, ?3, ?3, ?4, 'browser')`,
    ).bind(digest, id, now, expiresAt).run();
    if (withTools) {
      await db.prepare(
        `INSERT INTO task13_user_entitlement_overrides (user_id, entitlement_code, allowed, note, updated_by, updated_at)
         VALUES (?1, 'tools_access', 1, 'task48-test', 'test', ?2)`,
      ).bind(id, now).run();
    }
    return sessionToken;
  }

  const aliceSession = await seedUser("u_alice_48", "alice48", true);
  const bobSession = await seedUser("u_bob_48", "bob48", false);

  // 1. Auth, origin & feature kill-switch checks
  const unauthRes = await callApi(baseEnv, "GET", "/api/knowledge/overview");
  assert.equal(unauthRes.status, 401);
  assert.equal(unauthRes.headers.get("X-Robots-Tag"), "noindex, nofollow, noarchive, nosnippet");

  const corsRes = await callApi(baseEnv, "POST", "/api/knowledge/uploads/init", {
    sessionToken: aliceSession,
    origin: "https://evil.example",
    body: { file_name: "evil.txt", mime_type: "text/plain", size_bytes: 12 },
  });
  assert.equal(corsRes.status, 403);
  assert.equal(corsRes.json.code, "cross_origin_rejected");

  const offRes = await callApi({ ...baseEnv, TASK48_KNOWLEDGE_ENABLED: "false" }, "GET", "/api/knowledge/overview", {
    sessionToken: aliceSession,
  });
  assert.equal(offRes.status, 503);
  assert.equal(offRes.json.code, "knowledge_base_disabled");

  // 2. Reject unsupported formats & oversized payloads
  const badExtRes = await callApi(baseEnv, "POST", "/api/knowledge/uploads/init", {
    sessionToken: aliceSession,
    body: { file_name: "archive.docx", mime_type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", size_bytes: 120 },
  });
  assert.equal(badExtRes.status, 400);
  assert.equal(badExtRes.json.code, "knowledge_unsupported_format");

  const tooBigRes = await callApi(baseEnv, "POST", "/api/knowledge/uploads/init", {
    sessionToken: aliceSession,
    body: { file_name: "huge.txt", mime_type: "text/plain", size_bytes: 512 * 1024 },
  });
  assert.equal(tooBigRes.status, 413);
  assert.equal(tooBigRes.json.code, "knowledge_file_too_large");

  // 3. Upload & index TXT (Chinese + English), Markdown (Japanese + heading), Multi-page PDF (FlateDecode)
  const txtBytes = new TextEncoder().encode("第一段：Aeris 个人知识库支持私有全文索引。\n\n第二段：向量检索与 RAG 将在后续阶段评估，现阶段聚焦精确关键词命中。\n");
  const { createRes: txtCreate } = await uploadKnowledgeDoc(baseEnv, aliceSession, {
    fileName: "architecture-notes.txt",
    mimeType: "text/plain",
    bytes: txtBytes,
    title: "Aeris 架构笔记",
  });
  assert.equal(txtCreate.status, 201, txtCreate.text);
  assert.equal(txtCreate.json.document.status, "indexed", txtCreate.text);
  assert.equal(txtCreate.json.document.chunk_count, 2);

  const mdBytes = new TextEncoder().encode("# セキュリティ設計\n\n第1段落：個人ナレッジベースはアカウント単位で完全に分離されています。\n\n## ローカル検証\n\nAeris Knowledge Search supports page and paragraph jumps.\n");
  const { createRes: mdCreate } = await uploadKnowledgeDoc(baseEnv, aliceSession, {
    fileName: "guide-ja.md",
    mimeType: "text/markdown",
    bytes: mdBytes,
  });
  assert.equal(mdCreate.status, 201);
  assert.equal(mdCreate.json.document.status, "indexed");
  assert.equal(mdCreate.json.document.doc_type, "md");
  assert.equal(mdCreate.json.document.chunk_count, 4);

  const pdfBytes = buildExtractablePdf([
    ["Aeris Phase One Overview", "First page summary about private storage."],
    ["第二页材料与物理测试记录 CitationTargetAlpha", "QuantumMaterialsCharacterizationProtocol appears on page two."],
  ]);
  const { createRes: pdfCreate } = await uploadKnowledgeDoc(baseEnv, aliceSession, {
    fileName: "quarterly-brief.pdf",
    mimeType: "application/pdf",
    bytes: pdfBytes,
    title: "Quarterly Brief PDF",
  });
  assert.equal(pdfCreate.status, 201);
  assert.equal(pdfCreate.json.document.status, "indexed");
  assert.equal(pdfCreate.json.document.page_count, 2);
  assert.equal(pdfCreate.json.document.chunk_count, 4);
  const pdfDocId = pdfCreate.json.document.id;

  // 4. Full-text search in Chinese (including 2-char PDF page 2 keywords), Japanese, English & long tokens + exact page/paragraph jump
  const searchZh = await callApi(baseEnv, "GET", "/api/knowledge/search?q=" + encodeURIComponent("向量检索"), {
    sessionToken: aliceSession,
  });
  assert.equal(searchZh.status, 200);
  assert.equal(searchZh.headers.get("Cache-Control"), "private, no-store, no-transform");
  assert.equal(searchZh.json.total, 1);
  assert.equal(searchZh.json.hits[0].doc_id, txtCreate.json.document.id);
  assert.equal(searchZh.json.hits[0].paragraph_index, 2);
  assert.ok(searchZh.json.hits[0].highlight_parts.some((p) => p.match && p.text.includes("向量检索")));

  for (const twoCharTerm of ["材料", "物理", "QuantumMaterialsCharacterizationProtocol"]) {
    const res = await callApi(baseEnv, "GET", "/api/knowledge/search?q=" + encodeURIComponent(twoCharTerm), {
      sessionToken: aliceSession,
    });
    assert.equal(res.status, 200);
    assert.equal(res.json.total, 1, `PDF Page 2 search mismatch for ${twoCharTerm}: ${res.text}`);
    assert.equal(res.json.hits[0].doc_id, pdfDocId);
    assert.equal(res.json.hits[0].page_number, 2);
  }

  const searchJa = await callApi(baseEnv, "GET", "/api/knowledge/search?q=" + encodeURIComponent("アカウント"), {
    sessionToken: aliceSession,
  });
  assert.equal(searchJa.status, 200);
  assert.equal(searchJa.json.total, 1);
  assert.equal(searchJa.json.hits[0].section_title, "セキュリティ設計");

  const searchPdf = await callApi(baseEnv, "GET", "/api/knowledge/search?q=CitationTargetAlpha", {
    sessionToken: aliceSession,
  });
  assert.equal(searchPdf.status, 200);
  assert.equal(searchPdf.json.total, 1);
  assert.equal(searchPdf.json.hits[0].doc_id, pdfDocId);
  assert.equal(searchPdf.json.hits[0].page_number, 2);

  const jumpDetail = await callApi(
    baseEnv,
    "GET",
    `/api/knowledge/documents/${pdfDocId}?chunk_id=${encodeURIComponent(searchPdf.json.hits[0].chunk_id)}`,
    { sessionToken: aliceSession },
  );
  assert.equal(jumpDetail.status, 200);
  assert.equal(jumpDetail.json.target_chunk_id, searchPdf.json.hits[0].chunk_id);
  assert.equal(jumpDetail.json.target_page_number, 2);

  // 5. Rebuild must never create duplicate FTS or chunk entries
  const rebuildRes = await callApi(baseEnv, "POST", `/api/knowledge/documents/${pdfDocId}/rebuild`, {
    sessionToken: aliceSession,
    body: {},
  });
  assert.equal(rebuildRes.status, 200);
  assert.equal(rebuildRes.json.document.chunk_count, 4);
  const ftsCountAfterRebuild = await db
    .prepare("SELECT COUNT(*) AS cnt FROM task48_knowledge_fts WHERE doc_id = ?1")
    .bind(pdfDocId)
    .first();
  assert.equal(Number(ftsCountAfterRebuild.cnt), 4, "rebuild must not duplicate FTS rows");
  const searchAfterRebuild = await callApi(baseEnv, "GET", "/api/knowledge/search?q=CitationTargetAlpha", {
    sessionToken: aliceSession,
  });
  assert.equal(searchAfterRebuild.json.total, 1);

  console.log("[step 6] download authorize");
  const dlAlice = await callApi(baseEnv, "POST", `/api/knowledge/documents/${pdfDocId}/download`, {
    sessionToken: aliceSession,
    body: {},
  });
  assert.equal(dlAlice.status, 200, dlAlice.text);
  assert.ok(dlAlice.json.download.url.includes("/api/transfer/shares/"));
  assert.equal(dlAlice.headers.get("Cache-Control"), "private, no-store, no-transform");
  assert.equal(dlAlice.headers.get("X-Robots-Tag"), "noindex, nofollow, noarchive, nosnippet");

  console.log("[step 7] two-account isolation");
  const bobOverview = await callApi(baseEnv, "GET", "/api/knowledge/overview", { sessionToken: bobSession });
  assert.equal(bobOverview.status, 200);
  assert.equal(bobOverview.json.documents.length, 0);

  const bobSearch = await callApi(baseEnv, "GET", "/api/knowledge/search?q=CitationTargetAlpha", { sessionToken: bobSession });
  assert.equal(bobSearch.status, 200);
  assert.equal(bobSearch.json.total, 0);
  assert.equal(bobSearch.json.hits.length, 0);

  const bobGetDoc = await callApi(baseEnv, "GET", `/api/knowledge/documents/${pdfDocId}`, { sessionToken: bobSession });
  assert.equal(bobGetDoc.status, 404);

  const bobDownload = await callApi(baseEnv, "POST", `/api/knowledge/documents/${pdfDocId}/download`, {
    sessionToken: bobSession,
    body: {},
  });
  assert.equal(bobDownload.status, 404);

  const bobDelete = await callApi(baseEnv, "DELETE", `/api/knowledge/documents/${pdfDocId}`, { sessionToken: bobSession });
  assert.equal(bobDelete.status, 404);

  // Check Task 47 /api/v1 & public search have zero leakage of Task 48 docs
  const publicSearch = await callApi(baseEnv, "GET", "/api/search?q=CitationTargetAlpha&scope=all", { sessionToken: aliceSession });
  assert.ok(!publicSearch.text.includes("CitationTargetAlpha"), "legacy/unified /api/search must not surface Task 48 chunks");

  console.log("[step 8] corrupted/encrypted/no-text/over-page PDFs + retry + quota");
  const { createRes: corruptCreate } = await uploadKnowledgeDoc(baseEnv, aliceSession, {
    fileName: "broken.pdf",
    mimeType: "application/pdf",
    bytes: buildCorruptedPdf(),
  });
  console.log("[step 8a] broken status=", corruptCreate.status, corruptCreate.json?.document?.error_code);
  assert.equal(corruptCreate.status, 201);
  assert.equal(corruptCreate.json.document.status, "failed");
  assert.equal(corruptCreate.json.document.error_code, "knowledge_pdf_corrupted");

  // Retry failed doc -> still fails cleanly with zero duplicate chunks/FTS
  const retryCorrupt = await callApi(baseEnv, "POST", `/api/knowledge/documents/${corruptCreate.json.document.id}/retry`, {
    sessionToken: aliceSession,
    body: {},
  });
  console.log("[step 8b] retry status=", retryCorrupt.status, retryCorrupt.json?.code);
  assert.equal(retryCorrupt.status, 422);
  assert.equal(retryCorrupt.json.code, "knowledge_pdf_corrupted");
  assert.equal(retryCorrupt.json.document.attempt_count, 2);

  // Quota check: Alice currently has 4 active docs (max 4) -> 5th upload blocked
  const quotaBlock = await callApi(baseEnv, "POST", "/api/knowledge/uploads/init", {
    sessionToken: aliceSession,
    body: { file_name: "fifth.txt", mime_type: "text/plain", size_bytes: 32 },
  });
  console.log("[step 8c] quota status=", quotaBlock.status, quotaBlock.json?.code);
  assert.equal(quotaBlock.status, 403);
  assert.equal(quotaBlock.json.code, "knowledge_doc_quota_exceeded");

  // Delete broken PDF -> quota opens up so Alice can test encrypted, no-text-layer, and over-page PDFs
  const delBroken = await callApi(baseEnv, "POST", `/api/knowledge/documents/${corruptCreate.json.document.id}/delete`, {
    sessionToken: aliceSession,
    body: {},
  });
  assert.equal(delBroken.status, 200);
  assert.equal(delBroken.json.deleted, true);

  console.log("[step 8d] uploading encrypted pdf");
  const { createRes: encCreate } = await uploadKnowledgeDoc(baseEnv, aliceSession, {
    fileName: "locked.pdf",
    mimeType: "application/pdf",
    bytes: buildEncryptedPdf(),
  });
  assert.equal(encCreate.json.document.status, "failed");
  assert.equal(encCreate.json.document.error_code, "knowledge_pdf_encrypted");

  await callApi(baseEnv, "DELETE", `/api/knowledge/documents/${encCreate.json.document.id}`, { sessionToken: aliceSession });

  console.log("[step 8e] uploading no-text pdf");
  const { createRes: noTextCreate } = await uploadKnowledgeDoc(baseEnv, aliceSession, {
    fileName: "scan.pdf",
    mimeType: "application/pdf",
    bytes: buildNoTextLayerPdf(),
  });
  assert.equal(noTextCreate.json.document.status, "failed");
  assert.equal(noTextCreate.json.document.error_code, "knowledge_pdf_no_text_layer");

  await callApi(baseEnv, "DELETE", `/api/knowledge/documents/${noTextCreate.json.document.id}`, { sessionToken: aliceSession });

  console.log("[step 8f] uploading over-page pdf");
  const overPagePdf = buildExtractablePdf(["P1", "P2", "P3", "P4"]);
  const { createRes: overPageCreate } = await uploadKnowledgeDoc(baseEnv, aliceSession, {
    fileName: "too-many-pages.pdf",
    mimeType: "application/pdf",
    bytes: overPagePdf,
  });
  assert.equal(overPageCreate.json.document.status, "failed");
  assert.equal(overPageCreate.json.document.error_code, "knowledge_pdf_too_many_pages");

  console.log("[step 9] immediate delete + Task 30 cleanup");
  const delPdf = await callApi(baseEnv, "DELETE", `/api/knowledge/documents/${pdfDocId}`, { sessionToken: aliceSession });
  assert.equal(delPdf.status, 200);
  assert.equal(delPdf.json.cleanup_status, "completed");

  const readDeleted = await callApi(baseEnv, "GET", `/api/knowledge/documents/${pdfDocId}`, { sessionToken: aliceSession });
  assert.equal(readDeleted.status, 404);

  const searchDeleted = await callApi(baseEnv, "GET", "/api/knowledge/search?q=CitationTargetAlpha", { sessionToken: aliceSession });
  assert.equal(searchDeleted.json.total, 0);

  const dlDeleted = await callApi(baseEnv, "POST", `/api/knowledge/documents/${pdfDocId}/download`, {
    sessionToken: aliceSession,
    body: {},
  });
  assert.equal(dlDeleted.status, 404);

  // Verify Task 30 cleanup sweeps any retry_pending cleanup entries and account closure wipes Bob's knowledge data
  const bobTxt = new TextEncoder().encode("Bob Confidential Secret AlphaNote");
  const { createRes: bobCreate } = await uploadKnowledgeDoc(baseEnv, bobSession, {
    fileName: "bob-note.txt",
    mimeType: "text/plain",
    bytes: bobTxt,
  });
  assert.equal(bobCreate.status, 201);
  assert.equal(bobCreate.json.document.status, "indexed");

  await db.prepare("UPDATE task48_knowledge_cleanup SET status = 'retry_pending' WHERE doc_id = ?1").bind(pdfDocId).run();
  const tableRows = await db.prepare("SELECT name FROM sqlite_master WHERE type IN ('table','view')").all();
  const tables = new Set((tableRows?.results || []).map((r) => r.name));
  await executeAccountClosureSteps(db, "u_bob_48", new Date().toISOString().replace(/\.\d{3}Z$/, "Z"), tables);
  const cleanupResult = await runPrivacyRetentionCleanup({ env: baseEnv });
  const t48Cleanup = cleanupResult?.summary?.task48_knowledge_cleanup || cleanupResult?.task48_knowledge_cleanup;
  assert.ok(Number(t48Cleanup?.cleaned || 0) >= 2, `Task 30 cleanup should sweep retry_pending & erased account files: ${JSON.stringify(cleanupResult)}`);

  const bobLeftChunks = await db.prepare("SELECT COUNT(*) AS cnt FROM task48_knowledge_fts WHERE user_id = 'u_bob_48'").first();
  assert.equal(Number(bobLeftChunks.cnt), 0);

  // Verify Task 32 usage metering recorded r2_ops
  const usageRow = await db.prepare("SELECT COUNT(*) AS cnt FROM task32_usage_daily WHERE service_key = 'r2_ops'").first();
  assert.ok(Number(usageRow.cnt) >= 1, "Task 32 r2_ops usage should be metered");

  console.log("Task 48 D1/R2/FTS5 integration suite PASSED.");
} finally {
  await mf.dispose();
}
process.exit(0);
