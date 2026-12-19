import { logServerError } from "../functions/_lib/server-log.mjs";
import { healthResponse, isHealthRequest } from "./maintenance-health.mjs";
import { cleanupExpiredShares, ensureTask14Schema } from "../functions/_lib/task14-service.mjs";

async function runCleanup(env) {
  if (!await ensureTask14Schema(env.WYJ_DB)) {
    return { ok: false, code: "task14_schema_not_ready" };
  }
  const cleanup = await cleanupExpiredShares(env.WYJ_DB, env.WYJ_STORAGE, {
    limit: 250,
    scanOrphans: true,
    environment: env.WYJ_ENVIRONMENT,
  });
  return { ok: true, cleanup };
}

export default {
  async scheduled(_controller, env, ctx) {
    ctx.waitUntil(runCleanup(env).catch((error) => {
      logServerError("task14_cleanup_failed", error, { environment: env.WYJ_ENVIRONMENT || "unknown" });
    }));
  },

  async fetch(request, env) {
    if (!isHealthRequest(request)) return new Response("Not found", { status: 404 });
    return healthResponse("wyj-task14-cleanup", env);
  },
};

export const __testing = Object.freeze({ runCleanup });
