import { createServer } from "node:http";
import { execFileSync } from "node:child_process";
import { readFile, readdir, mkdir, writeFile, mkdtemp } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { Miniflare } from "miniflare";
import { isAllowedPagesFile, ROOT_FILES, ROOT_DIRECTORIES } from "../../scripts/stage_pages_deploy.mjs";

// Same Pages handlers and migrations as Task36. Nothing persists outside this process.
export async function openFixture(root, { readAsset = readFile, staticResponse, compiled = false } = {}) {
  const load = (file) => import(pathToFileURL(path.join(root, file)).href);
  const { onRequest } = await load("functions/api/[[path]].js");
  const { onRequest: status } = await load("functions/api/status.js");
  const { hashSecret } = await load("functions/_lib/task12-crypto.mjs");
  const config = JSON.parse(await readFile("wrangler.jsonc", "utf8"));
  const csp = (await readFile(path.join(root, "_headers"), "utf8")).match(/Content-Security-Policy: (.+)/)[1].trim();
  const bindings = {
    ...config.env.preview.vars,
    WYJ_ENVIRONMENT: "development", WORKERS_AI_ENABLED: "false", TTS_MODE: "cache-only",
    EMAIL_SENDING_ENABLED: "false", D1_RATE_LIMIT_ENABLED: "false",
    WYJ_TASK12_PASSWORD_PEPPER: randomUUID(), WYJ_TASK14_TEMPORARY_SECRET: randomUUID(),
    WYJ_TASK20_DEVICE_SESSION_SECRET: randomUUID(), WYJ_TASK27_CHALLENGE_SECRET: randomUUID(),
  };
  const mf = new Miniflare({
    cf: false, modules: true,
    ...(compiled ? { scriptPath: path.join(root, ".wrangler/functions-build/index.js"), bindings,
      serviceBindings: { ASSETS: () => new Response(null, {status:404}) } }
      : { script: "export default { fetch() { return Response.error(); } };" }),
    compatibilityDate: config.compatibility_date, d1Databases: ["WYJ_DB"], r2Buckets: ["WYJ_STORAGE"],
  });
  const server = createServer(serve);
  const close = async () => {
    if (server.listening) {
      const stopped = new Promise(resolve => server.close(resolve));
      server.closeAllConnections();
      await stopped;
    }
    await mf.dispose();
  };
  const password = "Qa!" + randomUUID();
  let origin, env;
  try {
    const db = await mf.getD1Database("WYJ_DB");
    env = {
      ...bindings,
      WYJ_DB: db, WYJ_STORAGE: await mf.getR2Bucket("WYJ_STORAGE"),
    };
    const dir = "cloudflare/migrations";
    for (const file of (await readdir(dir)).filter(f => (root === process.cwd() || f < '0054') && /^\d{4}_.+\.sql$/.test(f)).sort()) {
      await db.exec((await readFile(path.join(dir, file), "utf8")).replace(/\r?\n/g, " "));
    }
    await seed(db, await hashSecret(password, env.WYJ_TASK12_PASSWORD_PEPPER));
    await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
    origin = "http://127.0.0.1:" + server.address().port;
    return { db, origin, password, close };
  } catch (error) {
    await close();
    throw error;
  }

  async function serve(req, res) {
    try {
      const url = new URL(req.url, origin);
      if (url.pathname.startsWith("/api/")) {
        const chunks = [], tasks = [];
        for await (const chunk of req) chunks.push(chunk);
        const init = {
          method: req.method, headers: req.headers, body: chunks.length ? Buffer.concat(chunks) : undefined,
        };
        const handler = url.pathname === "/api/status" ? status : onRequest;
        const reply = compiled ? await mf.dispatchFetch(url.href, init)
          : await handler({ request: new Request(url, init), env, data: { requestId: randomUUID() }, waitUntil: task => tasks.push(task) });
        await Promise.allSettled(tasks);
        res.writeHead(reply.status, Object.fromEntries(reply.headers));
        res.end(Buffer.from(await reply.arrayBuffer()));
        return;
      }
      const file = path.extname(url.pathname) ? decodeURIComponent(url.pathname.slice(1)) : "index.html";
      if (file.includes("\\") || file.startsWith("functions/") || !isAllowedPagesFile(file)) {
        res.writeHead(404).end();
        return;
      }
      const mime = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".png": "image/png",
        ".ico": "image/x-icon", ".webmanifest": "application/manifest+json", ".json": "application/json", ".txt": "text/plain" };
      const bytes = await readAsset(path.join(root, file));
      if (staticResponse) return staticResponse({ res, file, url, bytes, mime, csp });
      res.writeHead(200, {
        "Content-Type": (mime[path.extname(file)] || "application/octet-stream") + "; charset=utf-8",
        "Content-Security-Policy": csp, "Cache-Control": "no-store",
      }).end(bytes);
    } catch (error) {
      console.error("Fixture request failed", error.message);
      res.writeHead(500).end();
    }
  }
}

async function seed(db, hash) {
  const now = Date.now();
  const iso = new Date(now).toISOString();
  const future = new Date(now + 86400000).toISOString();
  const past = new Date(now - 86400000).toISOString();
  const run = (sql, ...values) => db.prepare(sql).bind(...values).run();
  await run(`INSERT INTO task25_feature_flags(flag_key,description,enabled,kill_switch,channels_json,rollout_basis_points,revision,updated_at)
    VALUES('p07_accessibility','UI',1,0,'["stable","beta","experimental"]',10000,1,?1)
    ON CONFLICT(flag_key) DO UPDATE SET enabled=1,kill_switch=0,rollout_basis_points=10000`, iso);
  await run(`INSERT OR IGNORE INTO task13_membership_plans(code,name,price_cents,currency,lifetime,duration_months,purchasable,priority,description,updated_at)
    VALUES('all_access_lifetime','全功能永久',10000,'CNY',1,0,1,90,'fixture',?1)`, iso);
  for (const id of ["aeris37a", "aeris37b", "owner37x"]) {
    await run(`INSERT INTO task12_users(id,username,username_normalized,password_hash,password_scheme,password_iterations,role,registered_at,created_at,updated_at,source_updated_at)
      VALUES(?1,?1,?1,?2,'pbkdf2_sha256',310000,?4,?3,?3,?3,?3)`, id, hash, iso, id === "owner37x" ? "super_admin" : "user");
  }
  await run(`INSERT INTO task13_user_memberships(id,user_id,plan_code,starts_at,expires_at,is_lifetime,status,source,source_ref,created_by,metadata_json,created_at,updated_at)
    VALUES('mem-t37','aeris37a','all_access_lifetime',?1,'',1,'active','test','','test','{}',?1,?1)`, iso);
  for (const direction of ["income", "expense"]) {
    await run(`INSERT INTO task16_finance_categories(id,user_id,name,applies_to,color,status,revision,sync_version,created_at,updated_at,deleted_at)
      VALUES('cat-'||?1,'aeris37a',?1,?1,'#0f766e','active',1,1,?2,?2,'')`, direction, iso);
  }
  const merchant = "Merchant".repeat(12);
  await run(`WITH RECURSIVE rows(n) AS (VALUES(1) UNION ALL SELECT n+1 FROM rows WHERE n<501)
    INSERT INTO task16_finance_transactions(id,user_id,direction,amount_minor,currency,category_id,merchant,counterparty,note,occurred_at_ms,source_kind,reconciliation_state,status,revision,sync_version,created_at,updated_at,deleted_at)
    SELECT 't37-row-'||n,'aeris37a',iif(n=1,'income','expense'),iif(n=1,123456789,1234),'CNY','cat-'||iif(n=1,'income','expense'),?1,'','PrivateNote',?2-n,'manual','confirmed','active',1,n,?3,?3,'' FROM rows`, merchant, now, iso);
  await run(`INSERT INTO task27_notifications(id,user_id,message_type,title,body,event_key,created_at,category,priority)
    VALUES('message-37','aeris37a','security','PrivateTitle','PrivateMessage','event-37',?1,'security','high')`, iso);
  for (const [label, state, sensitive, expiry] of [
    ["Desktop".repeat(9), "active", 0, future], ["Sensitive", "active", 1, future],
    ["Deleted", "deleted", 0, future], ["Recalled", "recalled", 0, future], ["Expired", "active", 0, past],
  ]) {
    await run(`INSERT INTO task36_clipboard_items(id,user_id,item_type,content_text,content_preview,source_device_label,is_sensitive,state,created_at,updated_at,expires_at)
      VALUES(?1,'aeris37a','text',?2,?2,?3,?4,?5,?6,?6,?7)`, "clip-" + label, "PrivateClip-" + label, label, sensitive, state, iso, expiry);
  }
}

// Read the comparison build without switching the developer's checkout.
export async function stageBaseline(scratch, revision = "0e6ad204a9ed3b2a9dd8ee71b6f124c43ac20bb3") {
  const names = execFileSync("git", ["ls-tree", "-r", "--name-only", revision, "--", ...ROOT_FILES, ...ROOT_DIRECTORIES],
    { encoding: "utf8" }).trim().split("\n").filter(isAllowedPagesFile);
  const source = execFileSync("git", ["cat-file", "--batch"], {
    input: names.map(file => revision + ":" + file + "\n").join(""), maxBuffer: 64 * 1024 * 1024,
  });
  const root = await mkdtemp(path.join(scratch, "baseline-"));
  let cursor = 0;
  for (const name of names) {
    const start = source.indexOf(10, cursor) + 1;
    const header = source.toString("ascii", cursor, start).match(/ blob (\d+)\n$/);
    if (!header) throw new Error("Missing baseline file " + name);
    const destination = path.join(root, name);
    const end = start + Number(header[1]);
    await mkdir(path.dirname(destination), { recursive: true });
    await writeFile(destination, source.subarray(start, end));
    cursor = end + 1;
  }
  return root;
}
