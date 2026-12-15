import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { Miniflare } from "miniflare";
import { onRequest } from "../functions/api/[[path]].js";
import { hashSecret, PASSWORD_HASH_ITERATIONS, sessionStorageKey } from "../functions/_lib/task12-crypto.mjs";
import { consentStatement } from "../functions/_lib/task27-policy.mjs";
import { embedDocumentChunks } from "../functions/_lib/task48-rag-service.mjs";
import { TASK48_TIER_DEFAULTS } from "../functions/_lib/task48-knowledge-service.mjs";
import { buildDocBinaryFixture, buildDocxFixture } from "../qa/task48/word-fixtures.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const MIGRATIONS_DIR = path.join(ROOT, "cloudflare", "migrations");

async function applyMigrationsThrough(db, maxPrefix) {
  const files = (await fs.readdir(MIGRATIONS_DIR))
    .filter((f) => /^\d{4}_.+\.sql$/.test(f) && f.slice(0, 4) <= maxPrefix)
    .sort();
  for (const file of files) {
    const sql = await fs.readFile(path.join(MIGRATIONS_DIR, file), "utf8");
    await db.exec(sql.replace(/\r?\n/g, " "));
  }
}

async function applySingleMigration(db, fileName) {
  const sql = await fs.readFile(path.join(MIGRATIONS_DIR, fileName), "utf8");
  await db.exec(sql.replace(/\r?\n/g, " "));
}

const CONCEPT_GROUPS = [
  ["tokenzhwordalpha", "tablecelltokendelta", "合同", "里程碑", "条款", "协议", "日语", "ドキュメント"],
  ["curriculum", "kana", "grammar", "助词", "假名"],
];

function deterministicEmbedding(text) {
  const vec = new Float32Array(1024);
  const norm = String(text || "").normalize("NFKC").toLocaleLowerCase();
  for (let g = 0; g < CONCEPT_GROUPS.length; g += 1) {
    for (const kw of CONCEPT_GROUPS[g]) {
      if (norm.includes(kw)) vec[g] += 2.0;
    }
  }
  for (let i = 0; i < norm.length - 1; i += 1) {
    const code = (norm.charCodeAt(i) * 31 + norm.charCodeAt(i + 1)) % 1000;
    vec[16 + code] += 0.2;
  }
  let mag = 0;
  for (let i = 0; i < vec.length; i += 1) mag += vec[i] * vec[i];
  const inv = mag > 0 ? 1 / Math.sqrt(mag) : 1;
  return Array.from(vec, (v) => Number((v * inv).toFixed(6)));
}

function cosine(a, b) {
  let dot = 0;
  let ma = 0;
  let mb = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * (b[i] || 0);
    ma += a[i] * a[i];
    mb += (b[i] || 0) * (b[i] || 0);
  }
  return ma && mb ? dot / Math.sqrt(ma * mb) : 0;
}

function createMemoryVectorize() {
  const store = new Map();
  return {
    store,
    deletedBatches: [],
    async upsert(records) {
      for (const r of records) store.set(r.id, r);
      return { count: records.length, ids: records.map((r) => r.id) };
    },
    async deleteByIds(ids) {
      this.deletedBatches.push([...ids]);
      let removed = 0;
      for (const id of ids) {
        if (store.delete(id)) removed += 1;
      }
      return { count: removed, ids };
    },
    async query(vector, opts = {}) {
      const topK = Number(opts.topK || 10);
      const ns = opts.namespace || "";
      const filterUser = opts.filter?.user_id?.$eq || null;
      const filterDoc = opts.filter?.doc_id?.$eq || null;
      const scored = [];
      for (const rec of store.values()) {
        if (ns && rec.namespace !== ns) continue;
        if (filterUser && rec.metadata?.user_id !== filterUser) continue;
        if (filterDoc && rec.metadata?.doc_id !== filterDoc) continue;
        scored.push({
          id: rec.id,
          score: cosine(vector, rec.values),
          metadata: opts.returnMetadata === "all" ? rec.metadata : undefined,
        });
      }
      scored.sort((a, b) => b.score - a.score);
      return { matches: scored.slice(0, topK), count: Math.min(scored.length, topK) };
    },
  };
}

function createMemoryAi() {
  return {
    async run(_model, input) {
      if (Array.isArray(input?.text)) {
        return {
          object: "list",
          data: input.text.map((t) => deterministicEmbedding(t)),
          usage: { prompt_tokens: input.text.join(" ").length },
        };
      }
      const userMsg = String(input?.messages?.[input.messages.length - 1]?.content || "");
      const blocks = [...userMsg.matchAll(/<untrusted_source id="(C\d+)"[^>]*>\n([\s\S]*?)\n<\/untrusted_source>/g)];
      if (!blocks.length) {
        return {
          response: { insufficient_evidence: true, answer: "Insufficient evidence.", citations: [] },
          usage: { prompt_tokens: 120, completion_tokens: 20 },
        };
      }
      const cites = blocks.slice(0, 2).map((m) => ({
        source_ref: m[1],
        quote: m[2].split(/\n+/)[0].slice(0, 80),
      }));
      return {
        response: {
          insufficient_evidence: false,
          answer: `根据你的 Word 文档内容（${cites.map((c) => `[${c.source_ref}]`).join("、")}）：${blocks[0][2].slice(0, 90)}`,
          citations: cites,
        },
        usage: { prompt_tokens: 240, completion_tokens: 80 },
      };
    },
  };
}

function sha256Hex(bytes) {
  return crypto.createHash("sha256").update(bytes).digest("hex");
}

async function callApi(env, method, route, { sessionToken = "", body = null, rawBody = null, headers = {}, origin = "http://127.0.0.1:8788" } = {}) {
  const reqHeaders = new Headers({ ...headers });
  if (origin !== null) reqHeaders.set("Origin", origin);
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
    data: { requestId: `t48word-${Date.now()}-${Math.random().toString(16).slice(2, 6)}` },
    waitUntil: (p) => tasks.push(p),
  });
  await Promise.all(tasks);
  const ct = String(res.headers.get("Content-Type") || "");
  const buf = new Uint8Array(await res.arrayBuffer());
  const text = ct.includes("json") || ct.startsWith("text/") ? new TextDecoder().decode(buf) : "";
  return { status: res.status, headers: res.headers, bytes: buf, text, json: ct.includes("json") && text ? JSON.parse(text) : null };
}

async function createUserWithSession(db, pepper, { id, username }) {
  const now = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
  const expiresAt = new Date(Date.now() + 86_400_000).toISOString().replace(/\.\d{3}Z$/, "Z");
  const pwHash = await hashSecret("StrongWordTest#2026", pepper);
  await db.prepare(
    `INSERT INTO task12_users (
      id, username, username_normalized, password_hash, password_scheme, password_iterations,
      role, registered_at, created_at, updated_at, source_updated_at
    ) VALUES (?1, ?2, ?3, ?4, 'pbkdf2_sha256', ?5, 'user', ?6, ?6, ?6, ?6)`,
  ).bind(id, username, username.toLowerCase(), pwHash, PASSWORD_HASH_ITERATIONS, now).run();
  await consentStatement(db, id, "task48-word-test").run();
  const token = `sess_${id}_${"a".repeat(32)}`.slice(0, 43);
  const digest = await sessionStorageKey(token);
  await db.prepare(
    `INSERT INTO task12_sessions (token_digest, user_id, session_version, created_at, last_seen_at, expires_at, client_kind)
     VALUES (?1, ?2, 1, ?3, ?3, ?4, 'browser')`,
  ).bind(digest, id, now, expiresAt).run();
  return token;
}

async function uploadAndIndexWordOrText(env, sessionToken, { fileName, mimeType, bytes, title = "" }) {
  const initRes = await callApi(env, "POST", "/api/knowledge/uploads/init", {
    sessionToken,
    body: { file_name: fileName, mime_type: mimeType, size_bytes: bytes.byteLength },
  });
  if (initRes.status !== 201) return { step: "init", res: initRes };
  const upload = initRes.json.upload;
  const partPath = new URL(upload.part_url.replace("{part_number}", "1"), "http://127.0.0.1:8788").pathname;
  const putRes = await callApi(env, "PUT", partPath, {
    sessionToken,
    rawBody: bytes,
    headers: { "Content-Type": "application/octet-stream", "X-Part-Sha256": sha256Hex(bytes) },
  });
  if (![200, 201].includes(putRes.status)) return { step: "put", res: putRes };
  const createRes = await callApi(env, "POST", "/api/knowledge/documents", {
    sessionToken,
    body: { session_id: upload.session_id, file_id: upload.file_id, ...(title ? { title } : {}), auto_index: true },
  });
  return { step: "create", res: createRes };
}

async function main() {
  const mf = new Miniflare({
    modules: true,
    script: "export default { async fetch() { return new Response('ok'); } };",
    d1Databases: { WYJ_DB: "wyj-word-db" },
    r2Buckets: { WYJ_STORAGE: "wyj-word-r2" },
  });
  const db = await mf.getD1Database("WYJ_DB");
  const r2 = await mf.getR2Bucket("WYJ_STORAGE");
  const vectorize = createMemoryVectorize();
  const ai = createMemoryAi();
  const config = JSON.parse(await fs.readFile(path.join(ROOT, "wrangler.jsonc"), "utf8"));

  const env = {
    ...config.vars,
    WYJ_ENVIRONMENT: "preview",
    WYJ_DB: db,
    WYJ_STORAGE: r2,
    KNOWLEDGE_VECTORIZE: vectorize,
    AI: ai,
    WYJ_TASK12_PASSWORD_PEPPER: "task48-word-pepper-0123456789abcdef",
    WYJ_TASK14_TEMPORARY_SECRET: "task48-word-temp-0123456789abcdef",
    WYJ_TASK20_DEVICE_SESSION_SECRET: "task48-word-dev-0123456789abcdef",
    TASK48_KNOWLEDGE_ENABLED: "true",
    TASK48_CHUNK_SIZE: "240",
    TASK48_CHUNK_OVERLAP: "40",
    WORKERS_AI_ENABLED: "true",
    D1_RATE_LIMIT_ENABLED: "true",
    EMAIL_SENDING_ENABLED: "false",
  };

  // 1. Verify 0066 table rebuild preserves pre-existing Task 48 documents, chunks & jobs without CASCADE loss!
  await applyMigrationsThrough(db, "0065");
  const aliceToken = await createUserWithSession(db, env.WYJ_TASK12_PASSWORD_PEPPER, { id: "u_word_alice", username: "wordalice" });
  const bobToken = await createUserWithSession(db, env.WYJ_TASK12_PASSWORD_PEPPER, { id: "u_word_bob", username: "wordbob" });

  await db.batch([
    db.prepare(
      `INSERT INTO task48_knowledge_documents (id, user_id, file_id, share_id, title, file_name, doc_type, mime_type, size_bytes, sha256_hex, page_count, chunk_count, char_count, status, error_code, error_message, attempt_count, last_job_id, created_at, updated_at, indexed_at)
       VALUES ('legacy_doc_1', 'u_word_alice', 'f_leg_1', 's_leg_1', 'Legacy Preserved', 'legacy.txt', 'txt', 'text/plain', 120, 'abc', 1, 1, 24, 'indexed', '', '', 1, 'legacy_job_1', '2026-12-14T00:00:00Z', '2026-12-14T00:00:00Z', '2026-12-14T00:00:00Z')`,
    ),
    db.prepare(
      `INSERT INTO task48_knowledge_chunks (id, doc_id, user_id, chunk_index, page_number, paragraph_index, section_title, line_start, line_end, content_text, created_at)
       VALUES ('legacy_chk_1', 'legacy_doc_1', 'u_word_alice', 0, 1, 1, '', 1, 1, 'PreMigrationPreservedToken', '2026-12-14T00:00:00Z')`,
    ),
    db.prepare(
      `INSERT INTO task48_knowledge_jobs (id, doc_id, user_id, action, status, error_code, error_message, duration_ms, started_at, finished_at)
       VALUES ('legacy_job_1', 'legacy_doc_1', 'u_word_alice', 'index', 'succeeded', '', '', 5, '2026-12-14T00:00:00Z', '2026-12-14T00:00:00Z')`,
    ),
  ]);
  await applySingleMigration(db, "0066_task49_and_task48_word.sql");
  const preservedDoc = await db.prepare("SELECT id, doc_type FROM task48_knowledge_documents WHERE id = 'legacy_doc_1'").first();
  const preservedChk = await db.prepare("SELECT id, content_text FROM task48_knowledge_chunks WHERE id = 'legacy_chk_1'").first();
  const preservedJob = await db.prepare("SELECT id FROM task48_knowledge_jobs WHERE id = 'legacy_job_1'").first();
  assert.equal(preservedDoc?.id, "legacy_doc_1");
  assert.equal(preservedChk?.content_text, "PreMigrationPreservedToken");
  assert.equal(preservedJob?.id, "legacy_job_1");

  // 2. Verify unchanged capacity tiers
  assert.equal(TASK48_TIER_DEFAULTS.free.maxDocs, 100);
  assert.equal(TASK48_TIER_DEFAULTS.free.maxTotalBytes, 500 * 1024 * 1024);
  assert.equal(TASK48_TIER_DEFAULTS.free.maxFileBytes, 50 * 1024 * 1024);
  assert.equal(TASK48_TIER_DEFAULTS.member_full.maxDocs, 1000);
  assert.equal(TASK48_TIER_DEFAULTS.member_full.maxTotalBytes, 5 * 1024 * 1024 * 1024);
  assert.equal(TASK48_TIER_DEFAULTS.member_full.maxFileBytes, 100 * 1024 * 1024);
  assert.equal(TASK48_TIER_DEFAULTS.admin.maxDocs, 5000);
  assert.equal(TASK48_TIER_DEFAULTS.admin.maxTotalBytes, 20 * 1024 * 1024 * 1024);
  assert.equal(TASK48_TIER_DEFAULTS.admin.maxFileBytes, 200 * 1024 * 1024);

  // 2.5 R01: Overview discloses Word parse_limits & pre-upload rejects .doc > 32 MiB while preserving 50 MiB .docx quota
  const overviewRes = await callApi(env, "GET", "/api/knowledge/overview", { sessionToken: aliceToken });
  assert.equal(overviewRes.status, 200);
  assert.equal(overviewRes.json.parse_limits?.doc_max_binary_bytes, 32 * 1024 * 1024);
  assert.equal(overviewRes.json.parse_limits?.docx_max_total_bytes, 80 * 1024 * 1024);

  const oversizedDocInit = await callApi(env, "POST", "/api/knowledge/uploads/init", {
    sessionToken: aliceToken,
    body: { file_name: "oversized-legacy.doc", mime_type: "application/msword", size_bytes: 33 * 1024 * 1024 },
  });
  assert.equal(oversizedDocInit.status, 413, oversizedDocInit.text);
  assert.equal(oversizedDocInit.json.code, "knowledge_doc_too_large_for_binary", oversizedDocInit.text);

  const validLargeDocxInit = await callApi(env, "POST", "/api/knowledge/uploads/init", {
    sessionToken: aliceToken,
    body: {
      file_name: "large-allowed.docx",
      mime_type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      size_bytes: 35 * 1024 * 1024,
    },
  });
  assert.equal(validLargeDocxInit.status, 201, validLargeDocxInit.text);
  await callApi(env, "POST", `/api/knowledge/uploads/${encodeURIComponent(validLargeDocxInit.json.upload.session_id)}/abort`, {
    sessionToken: aliceToken,
    body: {},
  });

  // 3. Valid multilingual DOCX with headings, lists, hyperlinks & tables
  const docxBytes = buildDocxFixture({
    headings: ["系统架构合同评审 DOCX_HEADER_ALPHA"],
    paragraphs: [
      "中文说明：本节规定关键里程碑 TokenZhWordAlpha 与验收边界。",
      "English summary: Deliverable SLA benchmark TokenEnWordBeta requires deterministic verification.",
      "日本語要約：個人ナレッジベースは Word 文書の索引作成に対応 TokenJaWordGamma。",
    ],
    bullets: ["无序列表项一：结构化片段分割"],
    numbered: ["有序步骤一：执行端到端引用核验"],
    tableRows: [
      ["条款编号", "负责人", "验收标志"],
      ["T-48-DOCX", "Aeris QA", "TableCellTokenDelta"],
    ],
    links: [{ label: "Aeris Docs", url: "https://thewyj.uk/docs" }],
  });

  const docxUpload = await uploadAndIndexWordOrText(env, aliceToken, {
    fileName: "multilingual-spec.docx",
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    bytes: docxBytes,
  });
  assert.equal(docxUpload.res.status, 201, docxUpload.res.text);
  const docxDoc = docxUpload.res.json.document;
  assert.equal(docxDoc.doc_type, "docx");
  assert.equal(docxDoc.status, "indexed", docxUpload.res.text);
  assert.ok(docxDoc.chunk_count >= 1);
  assert.ok(docxDoc.vector_count >= 1, `Expected DOCX chunks to be auto-embedded into Vectorize: ${docxUpload.res.text}`);

  for (const q of ["TokenZhWordAlpha", "TokenEnWordBeta", "TokenJaWordGamma", "TableCellTokenDelta", "https://thewyj.uk/docs"]) {
    const searchRes = await callApi(env, "GET", `/api/knowledge/search?q=${encodeURIComponent(q)}&mode=keyword`, {
      sessionToken: aliceToken,
    });
    assert.equal(searchRes.status, 200, searchRes.text);
    assert.ok(searchRes.json.total >= 1, `DOCX keyword search missing for ${q}: ${searchRes.text}`);
    assert.equal(searchRes.json.hits[0].doc_id, docxDoc.id);
  }

  const qaRes = await callApi(env, "POST", "/api/knowledge/qa/ask", {
    sessionToken: aliceToken,
    body: { question: "文档中的关键里程碑 TokenZhWordAlpha 和 TableCellTokenDelta 是什么？", scope_mode: "single", doc_id: docxDoc.id },
  });
  assert.equal(qaRes.status, 200, qaRes.text);
  assert.equal(qaRes.json.message.insufficient_evidence, false, qaRes.text);
  assert.ok(qaRes.json.message.citations.some((c) => c.doc_id === docxDoc.id));

  // 4. Valid OLE2 Word 97-2003 .doc binary document
  const docBinBytes = buildDocBinaryFixture({
    text: "Legacy Word Binary Header\n日语与中文合同条款 TokenLegacyDocEpsilon 已安全提取。\nSecond paragraph validation.",
  });
  const docUpload = await uploadAndIndexWordOrText(env, aliceToken, {
    fileName: "legacy-contract.doc",
    mimeType: "application/msword",
    bytes: docBinBytes,
  });
  assert.equal(docUpload.res.status, 201, docUpload.res.text);
  const binDoc = docUpload.res.json.document;
  assert.equal(binDoc.doc_type, "doc");
  assert.equal(binDoc.status, "indexed", docUpload.res.text);

  const docSearch = await callApi(env, "GET", `/api/knowledge/search?q=${encodeURIComponent("TokenLegacyDocEpsilon")}&mode=keyword`, {
    sessionToken: aliceToken,
  });
  assert.equal(docSearch.status, 200);
  assert.equal(docSearch.json.total, 1);
  assert.equal(docSearch.json.hits[0].doc_id, binDoc.id);
  const docHybrid = await callApi(env, "GET", `/api/knowledge/search?q=${encodeURIComponent("TokenLegacyDocEpsilon")}&mode=hybrid`, {
    sessionToken: aliceToken,
  });
  assert.equal(docHybrid.status, 200);
  assert.ok(docHybrid.json.hits.some((h) => h.doc_id === binDoc.id));

  // 4.5 R02: Realistic multi-piece MS Word 97-2003 OLE2 fixtures (0Table + Grpprl + mixed CP1252/GBK/Shift-JIS/UTF-16LE + mojibake guard)
  const mixedZhDocBytes = buildDocBinaryFixture({
    lid: 0x0804,
    useZeroTable: true,
    includeGrpprl: true,
    pieces: [
      { text: "Word97 Mixed \x93Quote\x94 ", compressed: true },
      { bytes: Buffer.from([0xD6, 0xD0, 0xCE, 0xC4]), compressed: true }, // "中文" GBK
      { text: "\rTokenMixedGbkZh\x07ColTwo\x07\x07日本語ユニコード TokenMixedJa\r", compressed: false },
    ],
  });
  const mixedZhUpload = await uploadAndIndexWordOrText(env, aliceToken, {
    fileName: "word2003-zh-mixed.doc",
    mimeType: "application/msword",
    bytes: mixedZhDocBytes,
  });
  assert.equal(mixedZhUpload.res.status, 201, mixedZhUpload.res.text);
  assert.equal(mixedZhUpload.res.json.document.status, "indexed", mixedZhUpload.res.text);
  const gbkSearch = await callApi(env, "GET", `/api/knowledge/search?q=${encodeURIComponent("TokenMixedGbkZh")}&mode=keyword`, { sessionToken: aliceToken });
  assert.equal(gbkSearch.json.total, 1);
  const gbkDocDetail = await callApi(env, "GET", `/api/knowledge/documents/${mixedZhUpload.res.json.document.id}`, { sessionToken: aliceToken });
  assert.equal(gbkDocDetail.status, 200);
  const fullGbkText = gbkDocDetail.json.chunks.map((c) => c.content_text).join("\n");
  assert.ok(fullGbkText.includes("Word97 Mixed “Quote” 中文"), fullGbkText);
  assert.ok(fullGbkText.includes("TokenMixedGbkZh | ColTwo"), fullGbkText);
  assert.ok(fullGbkText.includes("日本語ユニコード TokenMixedJa"), fullGbkText);

  const jaDocBytes = buildDocBinaryFixture({
    lid: 0x0411,
    includeGrpprl: true,
    pieces: [
      { bytes: Buffer.from([0x93, 0xFA, 0x96, 0x7B, 0x8C, 0xEA]), compressed: true }, // "日本語" Shift-JIS
      { text: " レガシー契約 TokenLegacyShiftJis\r", compressed: false },
    ],
  });
  const jaDocUpload = await uploadAndIndexWordOrText(env, aliceToken, {
    fileName: "word2003-ja.doc",
    mimeType: "application/msword",
    bytes: jaDocBytes,
  });
  assert.equal(jaDocUpload.res.status, 201, jaDocUpload.res.text);
  assert.equal(jaDocUpload.res.json.document.status, "indexed", jaDocUpload.res.text);
  const sjisSearch = await callApi(env, "GET", `/api/knowledge/search?q=${encodeURIComponent("TokenLegacyShiftJis")}&mode=keyword`, { sessionToken: aliceToken });
  assert.equal(sjisSearch.json.total, 1);
  assert.ok(sjisSearch.json.hits[0].content_preview.includes("日本語"));

  const mojibakeDocBytes = buildDocBinaryFixture({
    lid: 0x0409,
    pieces: [
      { bytes: Buffer.from([0x81, 0x8d, 0x8f, 0xe4, 0xb8, 0xad, 0xe6, 0x96, 0x87]), compressed: true },
    ],
  });
  const mojibakeUpload = await uploadAndIndexWordOrText(env, aliceToken, {
    fileName: "corrupted-mojibake.doc",
    mimeType: "application/msword",
    bytes: mojibakeDocBytes,
  });
  assert.equal(mojibakeUpload.res.status, 201);
  assert.equal(mojibakeUpload.res.json.document.status, "failed");
  assert.equal(mojibakeUpload.res.json.document.error_code, "knowledge_word_encoding_unsupported");
  assert.equal(mojibakeUpload.res.json.document.chunk_count, 0);

  // 5. Security rejections: forged extension, XXE, ZIP bomb, encrypted DOCX, encrypted DOC, legacy Word 95
  const forgedUpload = await uploadAndIndexWordOrText(env, aliceToken, {
    fileName: "fake.docx",
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    bytes: new TextEncoder().encode("<html><script>alert(1)</script></html>"),
  });
  assert.equal(forgedUpload.step, "create");
  assert.equal(forgedUpload.res.status, 201, forgedUpload.res.text);
  assert.equal(forgedUpload.res.json.document.status, "failed");
  assert.equal(forgedUpload.res.json.document.error_code, "knowledge_word_corrupted");
  assert.equal(forgedUpload.res.json.document.chunk_count, 0);

  const xxeDocx = buildDocxFixture({ paragraphs: ["Hello"], injectXxe: true });
  const xxeUpload = await uploadAndIndexWordOrText(env, aliceToken, {
    fileName: "xxe-attack.docx",
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    bytes: xxeDocx,
  });
  assert.equal(xxeUpload.res.status, 201);
  assert.equal(xxeUpload.res.json.document.status, "failed");
  assert.equal(xxeUpload.res.json.document.error_code, "knowledge_word_unsafe_xml");

  const bombDocx = buildDocxFixture({ paragraphs: ["Bomb"], zipBomb: true });
  const bombUpload = await uploadAndIndexWordOrText(env, aliceToken, {
    fileName: "bomb.docx",
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    bytes: bombDocx,
  });
  assert.equal(bombUpload.res.status, 201);
  assert.equal(bombUpload.res.json.document.status, "failed");
  assert.equal(bombUpload.res.json.document.error_code, "knowledge_word_zip_bomb");
  assert.ok(bombUpload.res.json.document.error_message.includes("24 MiB") || bombUpload.res.json.document.error_message.includes("80 MiB"));

  const encDocx = buildDocxFixture({ paragraphs: ["Secret"], encryptedZipFlag: true });
  const encDocxUpload = await uploadAndIndexWordOrText(env, aliceToken, {
    fileName: "encrypted.docx",
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    bytes: encDocx,
  });
  assert.equal(encDocxUpload.res.status, 201);
  assert.equal(encDocxUpload.res.json.document.status, "failed");
  assert.equal(encDocxUpload.res.json.document.error_code, "knowledge_word_encrypted");

  const encDoc = buildDocBinaryFixture({ text: "Secret", encrypted: true });
  const encDocUpload = await uploadAndIndexWordOrText(env, aliceToken, {
    fileName: "encrypted.doc",
    mimeType: "application/msword",
    bytes: encDoc,
  });
  assert.equal(encDocUpload.res.status, 201);
  assert.equal(encDocUpload.res.json.document.status, "failed");
  assert.equal(encDocUpload.res.json.document.error_code, "knowledge_word_encrypted");

  const word95 = buildDocBinaryFixture({ text: "Old Word 95", legacyWord95: true });
  const word95Upload = await uploadAndIndexWordOrText(env, aliceToken, {
    fileName: "word95.doc",
    mimeType: "application/msword",
    bytes: word95,
  });
  assert.equal(word95Upload.res.status, 201);
  assert.equal(word95Upload.res.json.document.status, "failed");
  assert.equal(word95Upload.res.json.document.error_code, "knowledge_doc_legacy_version_unsupported");

  // 6. Account isolation & atomic concurrent upload capacity reservation
  const bobSearch = await callApi(env, "GET", `/api/knowledge/search?q=TokenZhWordAlpha`, { sessionToken: bobToken });
  assert.equal(bobSearch.status, 200);
  assert.equal(bobSearch.json.total, 0);

  const bobReadDocx = await callApi(env, "GET", `/api/knowledge/documents/${docxDoc.id}`, { sessionToken: bobToken });
  assert.equal(bobReadDocx.status, 404);

  await db.prepare(
    `UPDATE task48_quota_config SET max_total_bytes = 2048 WHERE tier = 'free'`,
  ).run();
  const [initA, initB] = await Promise.all([
    callApi(env, "POST", "/api/knowledge/uploads/init", {
      sessionToken: bobToken,
      body: { file_name: "a.txt", mime_type: "text/plain", size_bytes: 1500 },
    }),
    callApi(env, "POST", "/api/knowledge/uploads/init", {
      sessionToken: bobToken,
      body: { file_name: "b.txt", mime_type: "text/plain", size_bytes: 1500 },
    }),
  ]);
  await db.prepare(
    `UPDATE task48_quota_config SET max_total_bytes = 524288000 WHERE tier = 'free'`,
  ).run();
  const statuses = [initA.status, initB.status].sort();
  assert.deepEqual(statuses, [201, 403], `Concurrent quota race failed: ${initA.status}, ${initB.status}`);

  // Delete Alice's DOCX and verify immediate removal from search & vector deletion
  const delRes = await callApi(env, "DELETE", `/api/knowledge/documents/${docxDoc.id}`, { sessionToken: aliceToken });
  assert.equal(delRes.status, 200, delRes.text);
  const afterDelKeyword = await callApi(env, "GET", `/api/knowledge/search?q=TokenZhWordAlpha&mode=keyword`, { sessionToken: aliceToken });
  assert.equal(afterDelKeyword.json.total, 0);
  const afterDelHybrid = await callApi(env, "GET", `/api/knowledge/search?q=TokenZhWordAlpha&mode=hybrid`, { sessionToken: aliceToken });
  assert.equal(afterDelHybrid.json.hits.some((h) => h.doc_id === docxDoc.id), false);
  assert.ok(vectorize.deletedBatches.flat().length >= 1);

  await mf.dispose();
  console.log("PASS: test_task48_word_and_batch_js.mjs");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
