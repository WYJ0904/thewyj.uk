import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "../..");
const ACCOUNT_ID = "97c274a981e8dd6703aa6388e11c4614";
const FORBIDDEN_DBS = new Set([
  "11c288d8-c584-409f-bb1f-7e7af11793e5", // wyj-cloud-production
  "a3e6253b-689f-49f3-998b-7c5828ea255a", // wyj-cloud-preview
  "871083c0-902d-49ca-8e8e-b0cac488df08", // aeris-task47-preview
]);
const FORBIDDEN_PROJECTS = new Set(["thewyj-uk", "ds-thewyj-uk", "thewyj-task47-preview"]);
const FORBIDDEN_BUCKETS = new Set(["wyj-cloud-production", "wyj-cloud-preview", "aeris-task47-preview-storage"]);

const PROJECT = process.env.TASK48_PREVIEW_PROJECT || "thewyj-task48-preview";
const D1_NAME = process.env.TASK48_PREVIEW_D1_NAME || "aeris-task48-preview";
const R2_NAME = process.env.TASK48_PREVIEW_R2_NAME || "aeris-task48-preview-storage";
const PREVIEW_BRANCH = process.env.TASK48_PREVIEW_BRANCH || "antigravity-task48-preview";
const PRODUCTION_BRANCH = "release-held";
const WRANGLER = path.join(ROOT, "node_modules", "wrangler", "bin", "wrangler.js");
const D1_CONFIG_PATH = path.join(ROOT, ".wrangler", "task48-preview-d1.jsonc");
const PROVISION_OUT = path.join(ROOT, ".wrangler", "task48-preview-provision.json");

assert.equal(FORBIDDEN_PROJECTS.has(PROJECT), false);
assert.equal(FORBIDDEN_BUCKETS.has(R2_NAME), false);

function getWranglerToken() {
  const res = spawnSync(process.execPath, [WRANGLER, "auth", "token", "--json"], {
    cwd: ROOT,
    encoding: "utf8",
    timeout: 30_000,
  });
  assert.equal(res.status, 0, `Wrangler auth token failed: ${res.stderr}`);
  const parsed = JSON.parse(res.stdout);
  const token = parsed.token || parsed.oauth_token || parsed.api_token;
  assert.ok(token, "Empty Wrangler token");
  return token;
}

async function cfApi(token, route, { method = "GET", body = null, allow404 = false } = {}) {
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT_ID}${route}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body !== null ? { "Content-Type": "application/json" } : {}),
    },
    body: body !== null ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(30_000),
  });
  const data = await res.json();
  if (allow404 && res.status === 404) return null;
  assert.equal(data.success, true, `Cloudflare API ${method} ${route} failed (${res.status}): ${JSON.stringify(data.errors)}`);
  return data.result;
}

function runD1Query(sql) {
  const res = spawnSync(
    process.execPath,
    [WRANGLER, "d1", "execute", D1_NAME, "--remote", "--config", D1_CONFIG_PATH, "--json", "--command", sql],
    { cwd: ROOT, input: "y\n", encoding: "utf8", timeout: 60_000 },
  );
  assert.equal(res.status, 0, `D1 query failed:\n${res.stdout}\n${res.stderr}`);
  const parsed = JSON.parse(res.stdout);
  return parsed?.[0]?.results || [];
}

const token = getWranglerToken();

const d1List = await cfApi(token, `/d1/database?name=${encodeURIComponent(D1_NAME)}&per_page=50`);
let targetD1 = (Array.isArray(d1List) ? d1List : []).find((db) => db.name === D1_NAME);
if (!targetD1) {
  targetD1 = await cfApi(token, "/d1/database", {
    method: "POST",
    body: { name: D1_NAME },
  });
}
const d1Id = targetD1?.uuid || targetD1?.id;
assert.ok(d1Id, `Missing D1 UUID for ${D1_NAME}`);
assert.equal(FORBIDDEN_DBS.has(d1Id), false, `Refusing forbidden D1 ID: ${d1Id}`);

const r2Check = await cfApi(token, `/r2/buckets/${encodeURIComponent(R2_NAME)}`, { allow404: true });
if (!r2Check) {
  await cfApi(token, "/r2/buckets", { method: "POST", body: { name: R2_NAME } });
}

let projectObj = await cfApi(token, `/pages/projects/${PROJECT}`, { allow404: true });
if (!projectObj) {
  projectObj = await cfApi(token, "/pages/projects", {
    method: "POST",
    body: { name: PROJECT, production_branch: PRODUCTION_BRANCH },
  });
}

const existingEnv = projectObj?.deployment_configs?.preview?.env_vars || {};
const baseWrangler = JSON.parse(await fs.readFile(path.join(ROOT, "wrangler.jsonc"), "utf8"));
const mergedPlainVars = {
  ...(baseWrangler.env?.preview?.vars || {}),
  WYJ_ENVIRONMENT: "preview",
  WORKERS_AI_ENABLED: "false",
  FINANCE_AI_ENABLED: "false",
  TTS_MODE: "cache-only",
  EMAIL_SENDING_ENABLED: "false",
  LEGACY_API_FALLBACK_ENABLED: "false",
  D1_RATE_LIMIT_ENABLED: "true",
  AERIS_DS_SSO_ENABLED: "false",
  AERIS_DS_OWNERSHIP_ENABLED: "false",
  AERIS_DS_OWNERSHIP_REVIEW_ENABLED: "false",
  AERIS_DS_MERGE_PREVIEW_ENABLED: "false",
  TASK12_CLOUD_ACCOUNTS_ENABLED: "true",
  TASK12_IMPORT_ENABLED: "false",
  TASK13_CLOUD_READS_ENABLED: "true",
  TASK13_CLOUD_WRITES_ENABLED: "true",
  TASK13_IMPORT_ENABLED: "false",
  TASK13_PAYMENT_PRIMARY_ENABLED: "true",
  TASK14_CLOUD_READS_ENABLED: "true",
  TASK14_CLOUD_WRITES_ENABLED: "true",
  TASK14_IMPORT_ENABLED: "false",
  TASK15_CLOUD_ONLY_ENABLED: "true",
  TASK15_IMPORT_ENABLED: "false",
  TASK16_CLOUD_READS_ENABLED: "true",
  TASK16_CLOUD_WRITES_ENABLED: "true",
  TASK16_IMPORT_ENABLED: "false",
  TASK18_ADMIN_MESSAGES_ENABLED: "true",
  TASK20_ANDROID_APP_ENABLED: "true",
  TASK21_NOTIFICATION_READS_ENABLED: "true",
  TASK21_NOTIFICATION_WRITES_ENABLED: "true",
  TASK22_TRANSFER_READS_ENABLED: "true",
  TASK22_TRANSFER_WRITES_ENABLED: "true",
  TASK25_FEATURE_FLAGS_ENABLED: "true",
  TASK26_ADAPTIVE_LEARNING_ENABLED: "true",
  TASK27_SECURITY_ENABLED: "true",
  TASK29_BACKUP_ENABLED: "true",
  TASK30_PRIVACY_ENABLED: "true",
  TASK47_DEVELOPER_API_ENABLED: "true",
  TASK48_KNOWLEDGE_ENABLED: "true",
};

const envVarsPayload = {};
for (const [k, v] of Object.entries(mergedPlainVars)) {
  assert.ok(
    k === "ANDROID_APK_KEY"
      || k === "TASK47_API_TOKEN_RATE_LIMIT"
      || k === "TASK47_API_TOKEN_DAILY_QUOTA"
      || !/TOKEN|SECRET|PASSWORD|PEPPER|API_KEY|PRIVATE_KEY/i.test(k),
    `Unexpected secret-like plain var: ${k}`,
  );
  envVarsPayload[k] = { type: "plain_text", value: String(v) };
}
const secretNames = [
  "WYJ_TASK12_PASSWORD_PEPPER",
  "WYJ_TASK14_TEMPORARY_SECRET",
  "WYJ_TASK20_DEVICE_SESSION_SECRET",
];
for (const secretKey of secretNames) {
  if (existingEnv[secretKey]?.type !== "secret_text") {
    envVarsPayload[secretKey] = { type: "secret_text", value: randomBytes(32).toString("hex") };
  }
}

const existingAiBindings = projectObj?.deployment_configs?.preview?.ai_bindings || {};
const clearAiBindings = Object.fromEntries(Object.keys(existingAiBindings).map((k) => [k, null]));
const deployCfgPatch = {
  compatibility_date: baseWrangler.compatibility_date,
  d1_databases: { WYJ_DB: { id: d1Id } },
  r2_buckets: { WYJ_STORAGE: { name: R2_NAME } },
  ...(Object.keys(clearAiBindings).length ? { ai_bindings: clearAiBindings } : {}),
  env_vars: envVarsPayload,
};

await cfApi(token, `/pages/projects/${PROJECT}`, {
  method: "PATCH",
  body: {
    production_branch: PRODUCTION_BRANCH,
    deployment_configs: {
      preview: deployCfgPatch,
      production: deployCfgPatch,
    },
  },
});

const migrationsDir = path.join(ROOT, "cloudflare", "migrations");
const expectedMigrations = (await fs.readdir(migrationsDir)).filter((f) => f.endsWith(".sql")).sort();

await fs.mkdir(path.dirname(D1_CONFIG_PATH), { recursive: true });
await fs.writeFile(D1_CONFIG_PATH, JSON.stringify({
  $schema: "../node_modules/wrangler/config-schema.json",
  name: PROJECT,
  compatibility_date: baseWrangler.compatibility_date,
  send_metrics: false,
  d1_databases: [{
    binding: "WYJ_DB",
    database_name: D1_NAME,
    database_id: d1Id,
    migrations_table: "wyj_d1_migrations",
    migrations_dir: migrationsDir.replace(/\\/g, "/"),
  }],
}, null, 2) + "\n");

const migRes = spawnSync(
  process.execPath,
  [WRANGLER, "d1", "migrations", "apply", D1_NAME, "--remote", "--config", D1_CONFIG_PATH],
  { cwd: ROOT, input: "y\ny\n", encoding: "utf8", timeout: 240_000 },
);
assert.equal(migRes.status, 0, `D1 migrations failed:\n${migRes.stdout}\n${migRes.stderr}`);

const appliedNames = runD1Query("SELECT name FROM wyj_d1_migrations ORDER BY name;").map((r) => r.name).sort();
assert.deepEqual(appliedNames, expectedMigrations);

// Seed public/workspace UI flags in isolated Preview D1 so /api/ui/features matches Production UI baseline (public_stable).
const seedFlags = ["p07_accessibility", "adaptive_learning", "mastery_score", "adaptive_review"];
const nowIso = new Date().toISOString();
for (const flagKey of seedFlags) {
  const seedSql = `INSERT INTO task25_feature_flags (flag_key, description, enabled, kill_switch, channels_json, rollout_basis_points, revision, updated_at, updated_by, mutation_id, request_id)
    VALUES ('${flagKey}', 'Task 48 isolated preview UI baseline flag', 1, 0, '["stable","beta","experimental"]', 10000, 1, '${nowIso}', NULL, 'task48-provision', 'task48-provision')
    ON CONFLICT(flag_key) DO UPDATE SET enabled = 1, kill_switch = 0, channels_json = '["stable","beta","experimental"]', rollout_basis_points = 10000, revision = revision + 1, updated_at = excluded.updated_at;`;
  const seedRes = spawnSync(
    process.execPath,
    [WRANGLER, "d1", "execute", D1_NAME, "--remote", "--config", D1_CONFIG_PATH, "--command", seedSql],
    { cwd: ROOT, input: "y\n", encoding: "utf8", timeout: 60_000 },
  );
  assert.equal(seedRes.status, 0, `D1 flag seed failed for ${flagKey}:\n${seedRes.stdout}\n${seedRes.stderr}`);
}

const provision = {
  project: PROJECT,
  d1_name: D1_NAME,
  d1_id: d1Id,
  r2_name: R2_NAME,
  branch: PREVIEW_BRANCH,
  production_branch: PRODUCTION_BRANCH,
  migrations_applied: appliedNames.length,
};
await fs.writeFile(PROVISION_OUT, JSON.stringify(provision, null, 2) + "\n");
console.log(JSON.stringify(provision, null, 2));
