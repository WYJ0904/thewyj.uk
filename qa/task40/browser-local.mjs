import { createServer } from "node:http";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { Miniflare } from "miniflare";
import { onRequest } from "../../functions/api/[[path]].js";
import { onRequest as status } from "../../functions/api/status.js";
import { hashSecret, PASSWORD_HASH_ITERATIONS } from "../../functions/_lib/task12-crypto.mjs";
import { consentStatement } from "../../functions/_lib/task27-policy.mjs";
import { isAllowedPagesFile } from "../../scripts/stage_pages_deploy.mjs";

export const root = path.resolve(import.meta.dirname, "../..");
export const runDir = path.join(root, ".wrangler", "task40");
const types = {
  ".js": "text/javascript", ".css": "text/css", ".html": "text/html",
  ".webmanifest": "application/manifest+json", ".json": "application/json",
  ".txt": "text/plain", ".ico": "image/x-icon", ".png": "image/png", ".svg": "image/svg+xml",
};

async function seed(db, password, pepper) {
  const dir = path.join(root, "cloudflare/migrations");
  for (const file of (await readdir(dir)).filter(x => /^\d{4}_.+\.sql$/.test(x)).sort()) {
    await db.exec((await readFile(path.join(dir, file), "utf8")).replace(/\r?\n/g, " "));
  }
  const now = new Date().toISOString();
  const hash = await hashSecret(password, pepper);
  for (const name of ["t40owner", "t40base", "t40learner", "t40other"]) {
    await db.prepare(`INSERT INTO task12_users
      (id, username, username_normalized, password_hash, password_scheme, password_iterations,
       role, registered_at, created_at, updated_at, source_updated_at)
      VALUES (?1,?1,?1,?2,'pbkdf2_sha256',?3,?4,?5,?5,?5,?5)`)
      .bind(name, hash, PASSWORD_HASH_ITERATIONS, name === "t40owner" ? "super_admin" : "user", now).run();
    await db.prepare("INSERT INTO task27_security(user_id,verified_email,email_verified_at,password_age_start_at) VALUES(?1,?2,?3,?3)")
      .bind(name, name + "@example.test", now).run();
    await consentStatement(db, name, "task40-browser").run();
    await db.prepare(`INSERT INTO task13_user_entitlement_overrides
      (user_id, entitlement_code, allowed, note, updated_by, updated_at)
      VALUES (?1,'all_features_access',1,'isolated','test',?2)`).bind(name, now).run();
  }
  for (const key of ["p07_accessibility", "adaptive_learning", "mastery_score", "adaptive_review"]) {
    await db.prepare(`INSERT INTO task25_feature_flags
      (flag_key,description,enabled,kill_switch,channels_json,rollout_basis_points,updated_at)
      VALUES (?1,'isolated',1,0,'["stable","beta","experimental"]',10000,?2)
      ON CONFLICT(flag_key) DO UPDATE SET enabled=1,kill_switch=0,channels_json=excluded.channels_json,
      rollout_basis_points=10000,revision=revision+1,updated_at=excluded.updated_at`).bind(key, now).run();
  }
}

// Fresh in-memory bindings only. Identical local API for both sets of static assets.
export async function withLocalApp(run, { compareBaseline = true, requestEnv = (_, env) => env } = {}) {
  const config = JSON.parse(await readFile(path.join(root, "wrangler.jsonc"), "utf8"));
  const mf = new Miniflare({
    modules: true, script: "export default { fetch() { return new Response('local'); } }",
    compatibilityDate: config.compatibility_date, d1Persist: false, r2Persist: false,
    d1Databases: { WYJ_DB: "task40-browser" }, r2Buckets: { WYJ_STORAGE: "task40-browser" },
  });
  const servers = [];
  try {
    const db = await mf.getD1Database("WYJ_DB");
    const password = "Test!" + randomUUID();
    const env = {
      ...config.vars,
      WYJ_ENVIRONMENT: "development", WYJ_DB: db, WYJ_STORAGE: await mf.getR2Bucket("WYJ_STORAGE"),
      WYJ_TASK12_PASSWORD_PEPPER: randomUUID(), WYJ_TASK14_TEMPORARY_SECRET: randomUUID(),
      WYJ_TASK20_DEVICE_SESSION_SECRET: randomUUID(), WYJ_TASK27_CHALLENGE_SECRET: randomUUID(),
      WYJ_TASK27_TOTP_KEY: Buffer.alloc(32, 13).toString("base64url"),
      D1_RATE_LIMIT_ENABLED: "false", WORKERS_AI_ENABLED: "false", FINANCE_AI_ENABLED: "false",
      TASK27_SECURITY_ENABLED: "true",
      EMAIL_SENDING_ENABLED: "false", TTS_MODE: "cache-only",
    };
    await seed(db, password, env.WYJ_TASK12_PASSWORD_PEPPER);
    const errors = [];
    const planReceipt = { dropNext: false, lost: 0 };
    async function serve(dir) {
      const server = createServer(async (req, res) => {
        try {
          const url = new URL(req.url, origin);
          if (url.pathname.startsWith("/api/")) {
            const chunks = [];
            for await (const chunk of req) chunks.push(chunk);
            const request = new Request(url, {
              method: req.method, headers: req.headers, body: chunks.length ? Buffer.concat(chunks) : undefined,
            });
            const tasks = [];
            const handler = url.pathname === "/api/status" ? status : onRequest;
            const response = await handler({ request, env: requestEnv(request, env), data: { requestId: randomUUID() }, waitUntil(p) { tasks.push(p); } });
            const bytes = Buffer.from(await response.arrayBuffer());
            await Promise.all(tasks);
            // Drop exactly one completed learning response at the transport boundary, after the real D1 commit.
            if (planReceipt.dropNext && url.pathname === "/api/learning/sync" && response.ok &&
                JSON.parse(bytes.toString("utf8")).results?.some(r => r.record_id === "v1|config|c3R1ZHktcGxhbm5lcg"
                  && r.payload?.entries?.some(x => x.reminder === "goal"))) {
              planReceipt.dropNext = false;
              planReceipt.lost++;
              res.destroy();
              return;
            }
            res.writeHead(response.status, Object.fromEntries(response.headers));
            res.end(bytes);
            return;
          }
          const file = path.extname(url.pathname) ? url.pathname.slice(1) : "index.html";
          if (!isAllowedPagesFile(file) || file.startsWith("functions/")) return res.writeHead(404).end();
          const bytes = await readFile(path.join(dir, file));
          res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store" });
          res.end(bytes);
        } catch (error) {
          errors.push(error.message);
          res.writeHead(500).end();
        }
      });
      await new Promise((resolve, reject) => server.once("error", reject).listen(0, "127.0.0.1", resolve));
      const origin = `http://127.0.0.1:${server.address().port}`;
      servers.push(server);
      return origin;
    }
    const baseline = path.join(runDir, "baseline");
    if (compareBaseline) await readFile(path.join(baseline, "index.html"));
    await run({ db, env, password, errors, planReceipt, before: compareBaseline ? await serve(baseline) : null, after: await serve(root) });
  } finally {
    for (const server of servers) {
      server.closeAllConnections();
      await new Promise(resolve => server.close(resolve));
    }
    await mf.dispose();
  }
}
