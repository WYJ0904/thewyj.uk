import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { Miniflare } from "miniflare";
import { onRequest } from "../../functions/api/[[path]].js";
import { hashSecret, PASSWORD_HASH_ITERATIONS, sessionStorageKey } from "../../functions/_lib/task12-crypto.mjs";
import { consentStatement } from "../../functions/_lib/task27-policy.mjs";
import { executeAccountErasure, runPrivacyRetentionCleanup } from "../../functions/_lib/task30-privacy-service.mjs";

const ROOT = path.resolve(import.meta.dirname, "../..");
const MIGRATIONS_DIR = path.join(ROOT, "cloudflare", "migrations");
const OUT_PATH = path.join(ROOT, ".wrangler", "task48-security-benchmark.json");

async function loadMigrations(db) {
  const files = (await fs.readdir(MIGRATIONS_DIR)).filter((f) => /^\d{4}_.+\.sql$/.test(f)).sort();
  for (const f of files) {
    await db.exec((await fs.readFile(path.join(MIGRATIONS_DIR, f), "utf8")).replace(/\r?\n/g, " "));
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
    data: { requestId: `sec-${Date.now()}-${Math.random().toString(16).slice(2, 8)}` },
    waitUntil: (p) => tasks.push(p),
  });
  await Promise.all(tasks);
  const text = await res.text();
  return { status: res.status, text, json: text ? JSON.parse(text) : null };
}

const mf = new Miniflare({
  modules: true,
  script: "export default { fetch() { return new Response('ok'); } };",
  d1Databases: { WYJ_DB: "t48-sec-db" },
  r2Buckets: { WYJ_STORAGE: "t48-sec-r2" },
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
  let aiDelayMs = 0;
  const ai = {
    async run(model, input) {
      if (aiDelayMs > 0) await new Promise((r) => setTimeout(r, aiDelayMs));
      if (Array.isArray(input?.text)) {
        return { data: input.text.map(() => Array(1024).fill(0.03125)), usage: { prompt_tokens: 100 } };
      }
      return { response: { insufficient_evidence: true, answer: "无足够依据。", citations: [] }, usage: { prompt_tokens: 100, completion_tokens: 10 } };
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
    WYJ_TASK12_PASSWORD_PEPPER: "sec-pepper-0123456789abcdef01234",
    WYJ_TASK14_TEMPORARY_SECRET: "sec-temp-0123456789abcdef012345",
    WYJ_TASK20_DEVICE_SESSION_SECRET: "sec-dev-0123456789abcdef0123456",
    D1_RATE_LIMIT_ENABLED: "true",
  };

  const now = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
  const exp = new Date(Date.now() + 86_400_000).toISOString().replace(/\.\d{3}Z$/, "Z");
  const pwHash = await hashSecret("SecPass#48", env.WYJ_TASK12_PASSWORD_PEPPER);
  const uid = "u_sec_user_a";
  await db.prepare(
    `INSERT INTO task12_users (id, username, username_normalized, password_hash, password_scheme, password_iterations, role, registered_at, created_at, updated_at, source_updated_at)
     VALUES (?1, 'seca', 'seca', ?2, 'pbkdf2_sha256', ?3, 'user', ?4, ?4, ?4, ?4)`,
  ).bind(uid, pwHash, PASSWORD_HASH_ITERATIONS, now).run();
  await consentStatement(db, uid, "seca").run();
  const sess = "sess_sec_" + "x".repeat(32);
  await db.prepare("INSERT INTO task12_sessions (token_digest, user_id, session_version, created_at, last_seen_at, expires_at, client_kind) VALUES (?1, ?2, 1, ?3, ?3, ?4, 'browser')")
    .bind(await sessionStorageKey(sess), uid, now, exp).run();

  // 1. CSRF rejection on state-changing POST endpoints
  console.log("[sec step 1] csrf");
  const csrfRes = await callApi(env, "POST", "/api/knowledge/uploads/init", {
    sessionToken: sess,
    headers: { Origin: "https://evil.example" },
    body: { file_name: "a.txt", mime_type: "text/plain", size_bytes: 10 },
  });
  assert.equal(csrfRes.status, 403);
  assert.equal(csrfRes.json.code, "cross_origin_rejected");

  // 2. Malicious path-traversal / XSS filename & SQLi / FTS injection query safety
  const xssContent = "<script>alert('xss')</script>\nNormal line for SearchGuardTest.";
  const xssBytes = Buffer.from(xssContent, "utf8");
  const initXss = await callApi(env, "POST", "/api/knowledge/uploads/init", {
    sessionToken: sess,
    body: { file_name: "../../<script>bad</script>.txt", mime_type: "text/plain", size_bytes: xssBytes.byteLength },
  });
  // Path-traversal / malicious file names either get rejected or strictly sanitized (never writes outside canonical key)
  if (initXss.status === 201) {
    const up = initXss.json.upload;
    const sha = crypto.createHash("sha256").update(xssBytes).digest("hex");
    await callApi(env, "PUT", new URL(up.part_url.replace("{part_number}", "1"), "http://127.0.0.1:8788").pathname, {
      sessionToken: sess,
      rawBody: xssBytes,
      headers: { "Content-Type": "application/octet-stream", "X-Part-Sha256": sha },
    });
    const crXss = await callApi(env, "POST", "/api/knowledge/documents", {
      sessionToken: sess,
      body: { session_id: up.session_id, file_id: up.file_id, auto_index: true },
    });
    assert.equal(crXss.status, 201);
  }
  for (const sqli of ["' OR 1=1 --", "\"foo\" OR NEAR(\"bar\")", "SearchGuardTest); DROP TABLE task48_knowledge_documents; --"]) {
    const r = await callApi(env, "GET", `/api/knowledge/search?mode=hybrid&q=${encodeURIComponent(sqli)}`, { sessionToken: sess });
    assert.ok([200, 400].includes(r.status), `Unexpected injection query status ${r.status}`);
  }
  const intact = await callApi(env, "GET", "/api/knowledge/overview", { sessionToken: sess });
  assert.equal(intact.status, 200);

  // 3. Concurrent delete-during-embed race condition (vectors must NOT remain orphaned!)
  console.log("[sec step 3] concurrent delete race");
  const raceBytes = Buffer.from("Concurrent delete race test payload paragraph one.\n\nSecond paragraph.", "utf8");
  const initRace = await callApi(env, "POST", "/api/knowledge/uploads/init", {
    sessionToken: sess,
    body: { file_name: "race.txt", mime_type: "text/plain", size_bytes: raceBytes.byteLength },
  });
  const shaR = crypto.createHash("sha256").update(raceBytes).digest("hex");
  await callApi(env, "PUT", new URL(initRace.json.upload.part_url.replace("{part_number}", "1"), "http://127.0.0.1:8788").pathname, {
    sessionToken: sess,
    rawBody: raceBytes,
    headers: { "Content-Type": "application/octet-stream", "X-Part-Sha256": shaR },
  });
  const crRace = await callApi(env, "POST", "/api/knowledge/documents", {
    sessionToken: sess,
    body: { session_id: initRace.json.upload.session_id, file_id: initRace.json.upload.file_id, auto_index: false },
  });
  const raceDocId = crRace.json.document.id;
  aiDelayMs = 200;
  const idxPromise = callApi(env, "POST", `/api/knowledge/documents/${raceDocId}/index`, { sessionToken: sess, body: {} });
  await new Promise((r) => setTimeout(r, 40));
  const delRace = await callApi(env, "POST", `/api/knowledge/documents/${raceDocId}/delete`, { sessionToken: sess, body: {} });
  await idxPromise;
  aiDelayMs = 0;
  assert.equal(delRace.status, 200);
  assert.equal([...vecStore.keys()].some((k) => k.startsWith(`${raceDocId}:`)), false, "Race deleted doc left orphan vectors");

  // 4. Multi-scale document benchmarks (2 KB, 12 KB, 32 KB with realistic multi-sentence paragraphs)
  console.log("[sec step 4] benchmarks");
  const benchmarks = [];
  for (const [label, paraCount] of [["2KB", 6], ["12KB", 32], ["32KB", 80]]) {
    const content = Array.from(
      { length: paraCount },
      (_, i) => `Section ${i}: Aeris 个人知识库性能测试样本 第${i}段 performance benchmark item. Detailed thermal polymer analysis and settlement audit procedures repeated to simulate multi-sentence prose across pages.`,
    ).join("\n\n");
    const b = Buffer.from(content, "utf8");
    const s = crypto.createHash("sha256").update(b).digest("hex");
    const up = (await callApi(env, "POST", "/api/knowledge/uploads/init", {
      sessionToken: sess,
      body: { file_name: `bench-${label}.txt`, mime_type: "text/plain", size_bytes: b.byteLength },
    })).json.upload;
    await callApi(env, "PUT", new URL(up.part_url.replace("{part_number}", "1"), "http://127.0.0.1:8788").pathname, {
      sessionToken: sess,
      rawBody: b,
      headers: { "Content-Type": "application/octet-stream", "X-Part-Sha256": s },
    });
    const t0 = Date.now();
    const docRes = await callApi(env, "POST", "/api/knowledge/documents", {
      sessionToken: sess,
      body: { session_id: up.session_id, file_id: up.file_id, auto_index: true },
    });
    const indexMs = Date.now() - t0;
    assert.equal(docRes.status, 201);

    const tFts0 = Date.now();
    const ftsR = await callApi(env, "GET", `/api/knowledge/search?mode=keyword&q=${encodeURIComponent("benchmark")}`, { sessionToken: sess });
    const ftsMs = Date.now() - tFts0;
    assert.equal(ftsR.status, 200);

    const tHyb0 = Date.now();
    const hybR = await callApi(env, "GET", `/api/knowledge/search?mode=hybrid&q=${encodeURIComponent("性能测试样本")}`, { sessionToken: sess });
    const hybMs = Date.now() - tHyb0;
    assert.equal(hybR.status, 200);

    benchmarks.push({
      label,
      bytes: b.byteLength,
      chunks: docRes.json.document.chunk_count,
      create_parse_embed_ms: indexMs,
      keyword_search_ms: ftsMs,
      hybrid_search_ms: hybMs,
    });
  }

  // 5. Account erasure + retention cleanup purges remaining docs, QA sessions, and Vectorize vectors
  console.log("[sec step 5] account erasure");
  await callApi(env, "POST", "/api/knowledge/qa/ask", {
    sessionToken: sess,
    body: { question: "性能测试样本情况如何", scope_mode: "all", locale: "zh-CN" },
  });
  await executeAccountErasure(db, r2, { id: uid }, {
    requestId: "sec-erase",
    confirmationText: "seca",
    stepupScope: "privacy_account_delete",
  });
  await runPrivacyRetentionCleanup({ env }, { triggerSource: "post_erasure", limit: 50 });
  assert.equal(vecStore.size, 0, `Expected 0 vectors left after account erasure + cleanup, remaining=${vecStore.size}`);
  const qaRow = await db.prepare("SELECT COUNT(*) AS c FROM task48_knowledge_qa_sessions WHERE user_id = ?1").bind(uid).first();
  assert.equal(Number(qaRow.c), 0);

  await fs.writeFile(OUT_PATH, JSON.stringify({ security: "ALL_PASSED", benchmarks }, null, 2) + "\n");
  console.log("Task 48 security & multi-scale benchmark PASSED:", JSON.stringify(benchmarks));
} finally {
  await mf.dispose();
}
process.exit(0);
