import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { Miniflare } from "miniflare";
import { onRequest } from "../functions/api/[[path]].js";
import { hashSecret, PASSWORD_HASH_ITERATIONS, sessionStorageKey } from "../functions/_lib/task12-crypto.mjs";
import { consentStatement } from "../functions/_lib/task27-policy.mjs";
import { buildExtractablePdf } from "../qa/task48/pdf-fixtures.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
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

async function callApi(env, method, route, { sessionToken = "", body = null, rawBody = null, headers = {} } = {}) {
  const reqHeaders = new Headers({ Origin: "http://127.0.0.1:8788", ...headers });
  if (sessionToken) reqHeaders.set("X-Session-Token", sessionToken);
  let reqBody;
  if (rawBody !== null) {
    reqBody = rawBody;
    if (!reqHeaders.has("Content-Length")) reqHeaders.set("Content-Length", String(rawBody.byteLength));
  } else if (body !== null) {
    reqHeaders.set("Content-Type", "application/json");
    reqBody = JSON.stringify(body);
  }
  const req = new Request(`http://127.0.0.1:8788${route}`, { method, headers: reqHeaders, body: reqBody });
  const tasks = [];
  const res = await onRequest({
    request: req,
    env,
    data: { requestId: `cap-${Date.now()}-${Math.random().toString(16).slice(2, 8)}` },
    waitUntil: (p) => tasks.push(p),
  });
  await Promise.all(tasks);
  const text = await res.text();
  return { status: res.status, headers: res.headers, text, json: text ? JSON.parse(text) : null };
}

async function uploadMultiPartDoc(env, sessionToken, { fileName, mimeType, bytes, title = "", autoIndex = true }) {
  const initRes = await callApi(env, "POST", "/api/knowledge/uploads/init", {
    sessionToken,
    body: { file_name: fileName, mime_type: mimeType, size_bytes: bytes.byteLength },
  });
  if (initRes.status !== 201) return { initRes, createRes: null };
  const up = initRes.json.upload;
  const partSize = Math.max(1, Number(up.part_size || bytes.byteLength));
  const partCount = Math.max(1, Number(up.part_count || 1));
  for (let p = 1; p <= partCount; p += 1) {
    const start = (p - 1) * partSize;
    const end = Math.min(bytes.byteLength, start + partSize);
    const slice = bytes.subarray(start, end);
    const sha = crypto.createHash("sha256").update(slice).digest("hex");
    const putPath = new URL(up.part_url.replace("{part_number}", String(p)), "http://127.0.0.1:8788").pathname;
    const putRes = await callApi(env, "PUT", putPath, {
      sessionToken,
      rawBody: slice,
      headers: { "Content-Type": "application/octet-stream", "X-Part-Sha256": sha },
    });
    assert.ok([200, 201, 204].includes(putRes.status), `Part ${p}/${partCount} PUT failed: ${putRes.text}`);
  }
  let createRes = await callApi(env, "POST", "/api/knowledge/documents", {
    sessionToken,
    body: {
      session_id: up.session_id,
      file_id: up.file_id,
      ...(title ? { title } : {}),
      auto_index: autoIndex,
    },
  });
  return { initRes, createRes };
}

const mf = new Miniflare({
  modules: true,
  script: "export default { fetch() { return new Response('ok'); } };",
  d1Databases: { WYJ_DB: "t48-cap-db" },
  r2Buckets: { WYJ_STORAGE: "t48-cap-r2" },
});

try {
  const db = await mf.getD1Database("WYJ_DB");
  const r2 = await mf.getR2Bucket("WYJ_STORAGE");
  await loadMigrations(db);
  const config = JSON.parse(await fs.readFile(path.join(ROOT, "wrangler.jsonc"), "utf8"));

  const vecStore = new Map();
  const vec = {
    async upsert(recs) {
      for (const r of recs) vecStore.set(r.id, r);
      return { count: recs.length };
    },
    async deleteByIds(ids) {
      for (const id of ids) vecStore.delete(id);
      return { count: ids.length };
    },
    async query() {
      return { matches: [] };
    },
  };
  const ai = {
    async run(model, input) {
      if (Array.isArray(input?.text)) {
        return { data: input.text.map(() => Array(1024).fill(0.03125)), usage: { prompt_tokens: input.text.length * 10 } };
      }
      return { response: { insufficient_evidence: false, answer: "测试回答", citations: [] }, usage: { prompt_tokens: 50, completion_tokens: 15 } };
    },
  };

  const env = {
    ...config.vars,
    WYJ_ENVIRONMENT: "preview",
    WYJ_DB: db,
    WYJ_STORAGE: r2,
    KNOWLEDGE_VECTORIZE: vec,
    AI: ai,
    WORKERS_AI_ENABLED: "true",
    TASK48_KNOWLEDGE_ENABLED: "true",
    TASK48_EMBED_DAILY_USER_CHUNKS: "20",
    TASK48_RAG_DAILY_USER_CALLS: "5",
    WYJ_TASK12_PASSWORD_PEPPER: "cap-pepper-0123456789abcdef01234",
    WYJ_TASK14_TEMPORARY_SECRET: "cap-temp-0123456789abcdef012345",
    WYJ_TASK20_DEVICE_SESSION_SECRET: "cap-dev-0123456789abcdef0123456",
    D1_RATE_LIMIT_ENABLED: "false",
  };

  const now = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
  const future = new Date(Date.now() + 86_400_000).toISOString().replace(/\.\d{3}Z$/, "Z");
  const pwHash = await hashSecret("CapPass#48", env.WYJ_TASK12_PASSWORD_PEPPER);

  async function seedAccount(id, username, { role = "user", entitlement = "", membershipPlan = "", isLifetime = 0 } = {}) {
    await db.prepare(
      `INSERT INTO task12_users (id, username, username_normalized, password_hash, password_scheme, password_iterations, role, registered_at, created_at, updated_at, source_updated_at)
       VALUES (?1, ?2, ?3, ?4, 'pbkdf2_sha256', ?5, ?6, ?7, ?7, ?7, ?7)`,
    ).bind(id, username, username.toLowerCase(), pwHash, PASSWORD_HASH_ITERATIONS, role, now).run();
    await consentStatement(db, id, username).run();
    const sess = `sess_${id}_${"c".repeat(32)}`.slice(0, 44);
    await db.prepare(
      "INSERT INTO task12_sessions (token_digest, user_id, session_version, created_at, last_seen_at, expires_at, client_kind) VALUES (?1, ?2, 1, ?3, ?3, ?4, 'browser')",
    ).bind(await sessionStorageKey(sess), id, now, future).run();
    if (entitlement) {
      await db.prepare(
        "INSERT INTO task13_user_entitlement_overrides (user_id, entitlement_code, allowed, note, updated_by, updated_at) VALUES (?1, ?2, 1, 'cap-test', 'test', ?3)",
      ).bind(id, entitlement, now).run();
    }
    if (membershipPlan) {
      await db.prepare(
        `INSERT INTO task13_user_memberships (id, user_id, plan_code, starts_at, expires_at, is_lifetime, status, source, source_ref, created_by, metadata_json, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, 'active', 'test', ?7, 'test', '{}', ?4, ?4)`,
      ).bind(`mem_${id}`, id, membershipPlan, now, isLifetime ? "" : future, isLifetime, `ref_${id}`).run();
    }
    return sess;
  }

  const freeSess = await seedAccount("u_cap_free", "capfree");
  const financeSess = await seedAccount("u_cap_fin", "capfin", { entitlement: "finance_access", membershipPlan: "finance_monthly" });
  const notifSess = await seedAccount("u_cap_notif", "capnotif", { entitlement: "notification_archive_access", membershipPlan: "notification_archive_access" });
  const fullSess = await seedAccount("u_cap_full", "capfull", { entitlement: "all_features_access", membershipPlan: "all_access_monthly" });
  const lifeSess = await seedAccount("u_cap_life", "caplife", { membershipPlan: "japanese_lifetime", isLifetime: 1 });
  const adminSess = await seedAccount("u_cap_admin", "capadmin", { role: "super_admin" });

  // 1. Verify exact tier quotas across all 6 roles/plans + client field tampering rejection
  console.log("[cap 1] tier quota enforcement across free/finance/notif/full/lifetime/admin");
  const expectOverview = async (sess, tier, bytes, docs, fileBytes, pages) => {
    const r = await callApi(env, "GET", "/api/knowledge/overview", { sessionToken: sess });
    assert.equal(r.status, 200, r.text);
    assert.equal(r.json.quota.tier, tier);
    assert.equal(r.json.quota.max_total_bytes, bytes);
    assert.equal(r.json.quota.max_docs, docs);
    assert.equal(r.json.quota.max_file_bytes, fileBytes);
    assert.equal(r.json.quota.max_pdf_pages, pages);
    assert.equal(r.json.quota.remaining_bytes, bytes);
    assert.equal(r.json.quota.remaining_docs, docs);
  };
  await expectOverview(freeSess, "free", 500 * 1024 * 1024, 100, 50 * 1024 * 1024, 500);
  await expectOverview(financeSess, "free", 500 * 1024 * 1024, 100, 50 * 1024 * 1024, 500);
  await expectOverview(notifSess, "free", 500 * 1024 * 1024, 100, 50 * 1024 * 1024, 500);
  await expectOverview(fullSess, "member_full", 5 * 1024 * 1024 * 1024, 1000, 100 * 1024 * 1024, 1000);
  await expectOverview(lifeSess, "member_full", 5 * 1024 * 1024 * 1024, 1000, 100 * 1024 * 1024, 1000);
  await expectOverview(adminSess, "admin", 20 * 1024 * 1024 * 1024, 5000, 200 * 1024 * 1024, 2000);

  // Tamper test: client tries passing arbitrary tier/quota fields in uploads/init
  const tamperRes = await callApi(env, "POST", "/api/knowledge/uploads/init", {
    sessionToken: freeSess,
    body: { file_name: "a.txt", mime_type: "text/plain", size_bytes: 100, tier: "admin" },
  });
  assert.equal(tamperRes.status, 400);

  // Single-file exact boundary checks: Free >50 MiB fails, Member 100 MiB init passes & >100 MiB fails, Admin 200 MiB init passes & >200 MiB fails
  assert.equal((await callApi(env, "POST", "/api/knowledge/uploads/init", { sessionToken: freeSess, body: { file_name: "f.pdf", mime_type: "application/pdf", size_bytes: 50 * 1024 * 1024 + 1 } })).status, 413);
  const full100Init = await callApi(env, "POST", "/api/knowledge/uploads/init", { sessionToken: fullSess, body: { file_name: "m.pdf", mime_type: "application/pdf", size_bytes: 100 * 1024 * 1024 } });
  assert.equal(full100Init.status, 201);
  assert.equal(full100Init.json.upload.part_count, 7); // 100 MiB / 16 MiB parts = 7 parts
  await callApi(env, "POST", `/api/knowledge/uploads/${full100Init.json.upload.session_id}/abort`, { sessionToken: fullSess, body: {} });
  assert.equal((await callApi(env, "POST", "/api/knowledge/uploads/init", { sessionToken: fullSess, body: { file_name: "m2.pdf", mime_type: "application/pdf", size_bytes: 100 * 1024 * 1024 + 1 } })).status, 413);

  const admin200Init = await callApi(env, "POST", "/api/knowledge/uploads/init", { sessionToken: adminSess, body: { file_name: "adm.pdf", mime_type: "application/pdf", size_bytes: 200 * 1024 * 1024 } });
  assert.equal(admin200Init.status, 201);
  assert.equal(admin200Init.json.upload.part_count, 13); // 200 MiB / 16 MiB parts = 13 parts
  await callApi(env, "POST", `/api/knowledge/uploads/${admin200Init.json.upload.session_id}/abort`, { sessionToken: adminSess, body: {} });
  assert.equal((await callApi(env, "POST", "/api/knowledge/uploads/init", { sessionToken: adminSess, body: { file_name: "adm2.pdf", mime_type: "application/pdf", size_bytes: 200 * 1024 * 1024 + 1 } })).status, 413);

  // 501-page PDF must be rejected for Free tier (limit 500) without truncating
  const pages501 = Array.from({ length: 501 }, (_, i) => `P${i + 1}`);
  const pdf501 = buildExtractablePdf(pages501);
  const { createRes: crPdf501 } = await uploadMultiPartDoc(env, freeSess, {
    fileName: "too-many-501.pdf",
    mimeType: "application/pdf",
    bytes: pdf501,
    autoIndex: true,
  });
  assert.equal(crPdf501.status, 201);
  assert.equal(crPdf501.json.document.status, "failed");
  assert.equal(crPdf501.json.document.error_code, "knowledge_pdf_too_many_pages");
  await callApi(env, "POST", `/api/knowledge/documents/${crPdf501.json.document.id}/delete`, { sessionToken: freeSess, body: {} });

  // Dynamic admin server config adjustment without source code change
  console.log("[cap 2] dynamic admin quota configuration");
  assert.equal((await callApi(env, "GET", "/api/admin/knowledge/quotas", { sessionToken: freeSess })).status, 403);
  const admUpdate = await callApi(env, "POST", "/api/admin/knowledge/quotas", {
    sessionToken: adminSess,
    body: { tier: "free", max_docs: 110, max_total_bytes: 600 * 1024 * 1024, max_file_bytes: 60 * 1024 * 1024, max_pdf_pages: 550 },
  });
  assert.equal(admUpdate.status, 200, admUpdate.text);
  await expectOverview(freeSess, "free", 600 * 1024 * 1024, 110, 60 * 1024 * 1024, 550);
  // Restore exact default Free tier values
  await callApi(env, "POST", "/api/admin/knowledge/quotas", {
    sessionToken: adminSess,
    body: { tier: "free", max_docs: 100, max_total_bytes: 500 * 1024 * 1024, max_file_bytes: 50 * 1024 * 1024, max_pdf_pages: 500 },
  });

  // 3. Real 17 MiB Multi-part upload (16 MiB part 1 + 1 MiB part 2) + Check Transfer quota isolation!
  console.log("[cap 3] 17 MiB multipart streaming upload + Transfer quota isolation");
  const transferPre = await callApi(env, "GET", "/api/transfer/capabilities", { sessionToken: freeSess });
  assert.equal(transferPre.status, 200);
  const transferUsedBefore = Number(transferPre.json.used_bytes || 0);

  // Create 17 MiB TXT (>16 MiB multipart boundary) where trailing newline sits cleanly near end
  const headerBuf = Buffer.from("MultiPartHeader: 17MiB Streaming Upload Verification\n", "utf8");
  const tailBuf = Buffer.from("\nTrailingTailMarkerFor17MiBFile CompletedCleanly.\n", "utf8");
  const big17 = Buffer.alloc(17 * 1024 * 1024, 0x20);
  headerBuf.copy(big17, 0);
  for (let off = headerBuf.length; off < big17.length - tailBuf.length; off += 256) {
    big17.write("\n", off, 1, "utf8");
  }
  tailBuf.copy(big17, big17.length - tailBuf.length);
  const { initRes: init17, createRes: cr17 } = await uploadMultiPartDoc(env, freeSess, {
    fileName: "stream-17mib.txt",
    mimeType: "text/plain",
    bytes: big17,
    autoIndex: false, // We check R2 + Transfer quota isolation here; batch indexing verified next!
  });
  assert.equal(init17.json.upload.part_count, 2, "17 MiB must split into 2 multipart R2 slices");
  assert.equal(cr17.status, 201, cr17.text);
  assert.equal(cr17.json.document.size_bytes, 17 * 1024 * 1024);

  const transferPost = await callApi(env, "GET", "/api/transfer/capabilities", { sessionToken: freeSess });
  assert.equal(Number(transferPost.json.used_bytes || 0), transferUsedBefore, "Knowledge upload must NOT deduct Transfer storage quota");

  // Free user overview reflects 17 MiB used and 483 MiB remaining
  const freeOvAfter17 = await callApi(env, "GET", "/api/knowledge/overview", { sessionToken: freeSess });
  assert.equal(freeOvAfter17.json.quota.used_bytes, 17 * 1024 * 1024);
  assert.equal(freeOvAfter17.json.quota.remaining_bytes, (500 - 17) * 1024 * 1024);

  // Clean up 17 MiB test doc and verify quota releases immediately
  await callApi(env, "POST", `/api/knowledge/documents/${cr17.json.document.id}/delete`, { sessionToken: freeSess, body: {} });
  await expectOverview(freeSess, "free", 500 * 1024 * 1024, 100, 50 * 1024 * 1024, 500);

  // 4. Batched async indexing with >800k chars & >1,400 chunks (ZERO silent truncation) + 60-page PDF batches + Embedding quota separation
  console.log("[cap 4] >800k char multi-batch TXT & 60-page multi-batch PDF + quota deferral");
  const bigLine = "Aeris LargeScale Knowledge Indexing Paragraph Entry without Silent Truncation BenchmarkSampleData. ".repeat(5);
  // Build ~890 KB UTF-8 file (>800,000 chars old cap, ~1,800 chunks breaking old 400 cap!)
  const paraBlocks = Array.from({ length: 1800 }, (_, i) => `B${i} ${bigLine}`);
  paraBlocks[1799] = "FinalTailMarkerNinetyEightHundredPercentIndexedCompletely WithoutTruncation!";
  const largeTxtBytes = Buffer.from(paraBlocks.join("\n\n"), "utf8");
  assert.ok(largeTxtBytes.byteLength > 850_000, `Expected >850 KB, got ${largeTxtBytes.byteLength}`);

  const batchEnv = {
    ...env,
    TASK48_PARSE_BATCH_BYTES: String(220 * 1024),
    TASK48_PARSE_BATCH_PAGES: "15",
  };
  const { createRes: crLargeTxt } = await uploadMultiPartDoc(batchEnv, freeSess, {
    fileName: "large-untruncated.txt",
    mimeType: "text/plain",
    bytes: largeTxtBytes,
    autoIndex: true,
  });
  console.log("[cap 4a] largeTxt initial:", crLargeTxt.status, crLargeTxt.json?.document?.status, crLargeTxt.json?.has_more, crLargeTxt.json?.document?.chunk_count);
  assert.equal(crLargeTxt.status, 201);
  assert.equal(crLargeTxt.json.document.status, "parsing", "Large TXT should return batch-in-progress 'parsing'");
  assert.equal(crLargeTxt.json.has_more, true);

  let stepRes = crLargeTxt.json;
  let steps = 1;
  while (stepRes.document?.status === "parsing" && stepRes.has_more) {
    const id = stepRes.document.id;
    const next = await callApi(batchEnv, "POST", `/api/knowledge/documents/${id}/index-step`, { sessionToken: freeSess, body: {} });
    assert.equal(next.status, 200, next.text);
    stepRes = next.json;
    steps += 1;
    console.log("[cap 4b] txt step", steps, stepRes.document.status, stepRes.document.chunk_count, stepRes.has_more);
    assert.ok(steps < 25, "Too many batch steps");
  }
  assert.ok(steps >= 3, `Expected >=3 batches for >850 KB TXT, got ${steps}`);
  assert.equal(stepRes.document.status, "indexed");
  assert.ok(stepRes.document.chunk_count > 1000, `Expected >1000 chunks without truncation, got ${stepRes.document.chunk_count}`);
  assert.ok(stepRes.document.char_count > 800_000, `Expected >800k chars indexed, got ${stepRes.document.char_count}`);
  assert.equal(stepRes.document.vector_status, "partial", "Daily embed quota (20) should cleanly defer excess embeddings without failing full-text indexing");

  // Search MUST find the VERY LAST paragraph (proving ZERO truncation!)
  const tailHit = await callApi(batchEnv, "GET", `/api/knowledge/search?mode=keyword&q=${encodeURIComponent("WithoutTruncation")}`, { sessionToken: freeSess });
  assert.equal(tailHit.status, 200);
  assert.equal(tailHit.json.total, 1, "Final tail marker must be searchable (no 400 chunk / 800k char truncation)");

  // Delete large TXT and confirm 60-page PDF runs 4 batches (15 pages/batch) cleanly
  await callApi(batchEnv, "POST", `/api/knowledge/documents/${stepRes.document.id}/delete`, { sessionToken: freeSess, body: {} });

  const pages60 = Array.from({ length: 60 }, (_, idx) => [`Page ${idx + 1} Header`, idx === 59 ? "PageSixtyFinalCitationMarker FoundAtPage60." : `Routine text block on page ${idx + 1}.`]);
  const pdf60 = buildExtractablePdf(pages60);
  const { createRes: crPdf60 } = await uploadMultiPartDoc(batchEnv, freeSess, {
    fileName: "manual-60p.pdf",
    mimeType: "application/pdf",
    bytes: pdf60,
    autoIndex: true,
  });
  assert.equal(crPdf60.status, 201);
  assert.equal(crPdf60.json.document.status, "parsing");
  let pdfStep = crPdf60.json;
  let pdfBatches = 1;
  while (pdfStep.document.status === "parsing" && pdfStep.has_more) {
    const next = await callApi(batchEnv, "POST", `/api/knowledge/documents/${pdfStep.document.id}/index-step`, { sessionToken: freeSess, body: {} });
    assert.equal(next.status, 200, next.text);
    pdfStep = next.json;
    pdfBatches += 1;
  }
  assert.equal(pdfBatches, 4);
  assert.equal(pdfStep.document.status, "indexed");
  assert.equal(pdfStep.document.page_count, 60);
  const hitP60 = await callApi(batchEnv, "GET", "/api/knowledge/search?mode=keyword&q=PageSixtyFinalCitationMarker", { sessionToken: freeSess });
  assert.equal(hitP60.json.total, 1);
  assert.equal(hitP60.json.hits[0].page_number, 60);
  await callApi(batchEnv, "POST", `/api/knowledge/documents/${pdfStep.document.id}/delete`, { sessionToken: freeSess, body: {} });

  // 5. Concurrent quota race protection & reservation abort release
  console.log("[cap 5] concurrent quota race & reservation release");
  const tightSet = await callApi(env, "POST", "/api/admin/knowledge/quotas", {
    sessionToken: adminSess,
    body: { tier: "free", max_docs: 100, max_total_bytes: 1024 * 1024, max_file_bytes: 600 * 1024, max_pdf_pages: 500 },
  });
  assert.equal(tightSet.status, 200, tightSet.text);
  const concurrent = await Promise.all([1, 2, 3].map((n) => (
    callApi(env, "POST", "/api/knowledge/uploads/init", {
      sessionToken: freeSess,
      body: { file_name: `conc-${n}.txt`, mime_type: "text/plain", size_bytes: 450 * 1024 },
    })
  )));
  const succeededConc = concurrent.filter((r) => r.status === 201);
  const blockedConc = concurrent.filter((r) => r.status === 403);
  assert.equal(succeededConc.length, 2, `Only 2 x 450 KiB fit inside 1 MiB; got ${succeededConc.length}`);
  assert.equal(blockedConc.length, 1);
  // Abort first reservation -> opens room for 1 more 450 KiB upload
  await callApi(env, "POST", `/api/knowledge/uploads/${succeededConc[0].json.upload.session_id}/abort`, { sessionToken: freeSess, body: {} });
  const retryConc = await callApi(env, "POST", "/api/knowledge/uploads/init", {
    sessionToken: freeSess,
    body: { file_name: "conc-4.txt", mime_type: "text/plain", size_bytes: 450 * 1024 },
  });
  assert.equal(retryConc.status, 201);
  await callApi(env, "POST", `/api/knowledge/uploads/${succeededConc[1].json.upload.session_id}/abort`, { sessionToken: freeSess, body: {} });
  await callApi(env, "POST", `/api/knowledge/uploads/${retryConc.json.upload.session_id}/abort`, { sessionToken: freeSess, body: {} });

  // Restore Free default quotas before downgrade test (use dedicated tight quota on Free for downgrade assertion)
  await callApi(env, "POST", "/api/admin/knowledge/quotas", {
    sessionToken: adminSess,
    body: { tier: "free", max_docs: 1, max_total_bytes: 500 * 1024 * 1024, max_file_bytes: 50 * 1024 * 1024, max_pdf_pages: 500 },
  });

  // 6. Membership Downgrade Preservation & Lockout of New Uploads Only
  console.log("[cap 6] membership downgrade preserves docs, blocks new uploads until below quota");
  const dA = Buffer.from("Member Downgrade Preserve Doc Alpha One.", "utf8");
  const dB = Buffer.from("Member Downgrade Preserve Doc Beta Two.", "utf8");
  const { createRes: mDoc1 } = await uploadMultiPartDoc(env, fullSess, { fileName: "m1.txt", mimeType: "text/plain", bytes: dA });
  const { createRes: mDoc2 } = await uploadMultiPartDoc(env, fullSess, { fileName: "m2.txt", mimeType: "text/plain", bytes: dB });
  assert.equal(mDoc1.status, 201);
  assert.equal(mDoc2.status, 201);

  // Expire full membership -> user drops to Free tier (currently configured at max_docs=1) while holding 2 docs!
  const pastIso = new Date(Date.now() - 60_000).toISOString().replace(/\.\d{3}Z$/, "Z");
  await db.prepare("UPDATE task13_user_memberships SET status = 'expired', expires_at = ?2 WHERE user_id = ?1").bind("u_cap_full", pastIso).run();
  await db.prepare("DELETE FROM task13_user_entitlement_overrides WHERE user_id = 'u_cap_full'").run();

  const downOv = await callApi(env, "GET", "/api/knowledge/overview", { sessionToken: fullSess });
  assert.equal(downOv.status, 200);
  assert.equal(downOv.json.quota.tier, "free");
  assert.equal(downOv.json.quota.over_quota, true);
  assert.equal(downOv.json.quota.used_docs, 2, "Must preserve both excess documents after downgrade");
  assert.equal(downOv.json.quota.remaining_docs, 0);

  // Read, Search, Download MUST all still succeed while downgraded!
  assert.equal((await callApi(env, "GET", `/api/knowledge/documents/${mDoc1.json.document.id}`, { sessionToken: fullSess })).status, 200);
  assert.equal((await callApi(env, "GET", "/api/knowledge/search?mode=keyword&q=Preserve", { sessionToken: fullSess })).json.total, 2);
  assert.equal((await callApi(env, "POST", `/api/knowledge/documents/${mDoc1.json.document.id}/download`, { sessionToken: fullSess, body: {} })).status, 200);

  // New upload MUST be rejected with 403 knowledge_quota_exceeded_downgraded!
  const blockedDown = await callApi(env, "POST", "/api/knowledge/uploads/init", {
    sessionToken: fullSess,
    body: { file_name: "m3.txt", mime_type: "text/plain", size_bytes: 16 },
  });
  assert.equal(blockedDown.status, 403);
  assert.equal(blockedDown.json.code, "knowledge_quota_exceeded_downgraded");

  // Delete BOTH docs so used_docs=0 < max_docs=1 -> upload succeeds again!
  assert.equal((await callApi(env, "POST", `/api/knowledge/documents/${mDoc1.json.document.id}/delete`, { sessionToken: fullSess, body: {} })).status, 200);
  assert.equal((await callApi(env, "POST", `/api/knowledge/documents/${mDoc2.json.document.id}/delete`, { sessionToken: fullSess, body: {} })).status, 200);
  const unblockedInit = await callApi(env, "POST", "/api/knowledge/uploads/init", {
    sessionToken: fullSess,
    body: { file_name: "m3.txt", mime_type: "text/plain", size_bytes: 16 },
  });
  assert.equal(unblockedInit.status, 201);
  await callApi(env, "POST", `/api/knowledge/uploads/${unblockedInit.json.upload.session_id}/abort`, { sessionToken: fullSess, body: {} });

  console.log("Task 48 capacity, multipart streaming, batched indexing & downgrade tests PASSED.");
} finally {
  await mf.dispose();
}
process.exit(0);
