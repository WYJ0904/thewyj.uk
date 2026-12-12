import { createServer } from "node:http";
import { createServer as createSecureServer } from "node:https";
import { readFile, readdir } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { Miniflare } from "miniflare";
import { onRequest } from "../../functions/api/[[path]].js";
import { onRequest as status } from "../../functions/api/status.js";
import { hashSecret } from "../../functions/_lib/task12-crypto.mjs";
import { isAllowedPagesFile } from "../../scripts/stage_pages_deploy.mjs";

const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png",
  ".ico": "image/x-icon", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };

export async function fixture({ before = false, port = 0, tls, staticAsset } = {}) {
  const config = JSON.parse(await readFile("wrangler.jsonc", "utf8"));
  const mf = new Miniflare({ modules: true, script: "export default { fetch(){ return new Response('local'); } }",
    compatibilityDate: config.compatibility_date, d1Databases: ["WYJ_DB"], r2Buckets: ["WYJ_STORAGE"] });
  const db = await mf.getD1Database("WYJ_DB");
  const env = { ...config.env.preview.vars, WYJ_DB: db, WYJ_STORAGE: await mf.getR2Bucket("WYJ_STORAGE"),
    WYJ_ENVIRONMENT: "development", WORKERS_AI_ENABLED: "false", EMAIL_SENDING_ENABLED: "false", TTS_MODE: "cache-only",
    WYJ_TASK12_PASSWORD_PEPPER: crypto.randomUUID(), WYJ_TASK14_TEMPORARY_SECRET: crypto.randomUUID(),
    WYJ_TASK20_DEVICE_SESSION_SECRET: crypto.randomUUID() };
  const calls = [];
  const password = crypto.randomUUID() + "Ab!";
  const csp = (await readFile("_headers", "utf8")).match(/Content-Security-Policy: (.+)/)[1].trim();
  let origin;
  const serve = tls ? handler => createSecureServer(tls, handler) : createServer;
  const server = serve(async (req, res) => {
    try {
      const url = new URL(req.url, origin);
      if (url.pathname.startsWith("/api/")) {
        const chunks = [];
        for await (const part of req) chunks.push(part);
        const body = chunks.length ? Buffer.concat(chunks) : undefined;
        const request = new Request(url, { method: req.method, headers: req.headers, body });
        const tasks = [];
        const start = performance.now();
        const response = await (url.pathname === "/api/status" ? status : onRequest)({
          request, env, data: { requestId: crypto.randomUUID() }, waitUntil: task => tasks.push(task),
        });
        const bytes = Buffer.from(await response.arrayBuffer());
        if (url.pathname.includes("/room") && !/\/(part|download)$/.test(url.pathname)) {
          const data = JSON.parse(bytes);
          const fields = JSON.parse(body);
          calls.push({ path: url.pathname, status: response.status, code: data.code,
            ms: Math.round(performance.now() - start), request: body.length, response: bytes.length,
            after: fields.after, count: data.room?.messages?.length, keys: Object.keys(fields) });
        }
        const headers = Object.fromEntries(response.headers);
        if (response.headers.getSetCookie().length) headers["set-cookie"] = response.headers.getSetCookie();
        res.writeHead(response.status, headers);
        res.end(bytes);
        await Promise.all(tasks);
        return;
      }
      const file = !path.extname(url.pathname) ? "index.html" : url.pathname.slice(1);
      if (!isAllowedPagesFile(file) || file.startsWith("functions/")) { res.writeHead(404).end(); return; }
      const old = before && ["app.js","tools.js","spatial-experience.css","js/tools/catalog.js","sw.js","index.html"].includes(file);
      if (staticAsset && await staticAsset(url, file, res, types, csp)) return;
      const data = old ? execFileSync("git", ["show", "0e6ad204:" + file], { maxBuffer: 5e6 }) : await readFile(file);
      res.writeHead(200, { "Content-Security-Policy": csp, "Referrer-Policy": "no-referrer",
        "Content-Type": types[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store" });
      res.end(data);
    } catch (e) {
      console.error("fixture", e.name, e.code);
      if (!res.headersSent) res.writeHead(500).end();
    }
  });
  const close = async () => {
    server.closeAllConnections();
    server.close();
    await mf.dispose();
  };
  try {
    const files = (await readdir("cloudflare/migrations")).filter(s => /^\d{4}_.+\.sql$/.test(s)).sort();
    for (const f of files) {
      if (before && f.includes("task38")) continue;
      await db.exec((await readFile("cloudflare/migrations/" + f, "utf8")).replace(/\r?\n/g, " "));
    }
    const now = new Date().toISOString();
    const hash = await hashSecret(password, env.WYJ_TASK12_PASSWORD_PEPPER);
    await db.prepare("INSERT OR IGNORE INTO task13_membership_plans (code,name,price_cents,currency,lifetime,duration_months,purchasable,priority,description,updated_at) VALUES ('all_access_lifetime','test',10000,'CNY',1,0,1,90,'fixture',?1)").bind(now).run();
    for (const name of ["roomhost38", "roompeer38"]) {
      await db.prepare("INSERT INTO task12_users (id,username,username_normalized,password_hash,password_scheme,password_iterations,role,registered_at,created_at,updated_at,source_updated_at) VALUES (?1,?1,?1,?2,'pbkdf2_sha256',100000,'user',?3,?3,?3,?3)").bind(name, hash, now).run();
      await db.prepare("INSERT INTO task13_user_memberships (id,user_id,plan_code,starts_at,expires_at,is_lifetime,status,source,source_ref,created_by,metadata_json,created_at,updated_at) VALUES (?1,?1,'all_access_lifetime',?2,'',1,'active','test','','test','{}',?2,?2)").bind(name, now).run();
    }
    await new Promise((resolve, reject) => server.on("error", reject).listen(port, "127.0.0.1", resolve));
    origin = (tls ? "https" : "http") + "://127.0.0.1:" + server.address().port;
    return { db, env, origin, calls, close, password };
  } catch (error) {
    await close();
    throw error;
  }
}
