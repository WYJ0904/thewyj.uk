import { sweepTrial } from "../functions/_lib/task76-guest.mjs";
import { scheduledStorage } from "../functions/_lib/task72-maintenance.mjs";
import { logServerError } from "../functions/_lib/server-log.mjs";
import { healthResponse, isHealthRequest } from "./maintenance-health.mjs";
import { cleanupExpiredTransfers, ensureTask22Schema } from "../functions/_lib/task22-service.mjs";

async function runCleanup(env) {
  if (!await ensureTask22Schema(env.WYJ_DB)) {
    return { ok: false, code: "task22_schema_not_ready" };
  }
  let guestCleanup = null;
  if (env.TASK76_GUEST === "1" || env.TASK76_CLEANUP === "1") {
    try {
      guestCleanup = await sweepTrial(env.WYJ_DB);
    } catch (error) {
      guestCleanup = { ok: false, error: "task76_sweep_failed" };
      logServerError("task76_cleanup_failed", error, { environment: env.WYJ_ENVIRONMENT || "unknown" });
    }
  }
  const plans = await scheduledStorage({ db:env.WYJ_DB, env });
  if (plans?.blocked) console.error(JSON.stringify({event:"task72_reconciliation_required",blocked:plans.blocked}));
  const cleanup = await cleanupExpiredTransfers(env.WYJ_DB, env.WYJ_STORAGE, {
    limit: 250,
    scanOrphans: true,
    environment: env.WYJ_ENVIRONMENT,
  });
  if (cleanup.sessions_cleanup_pending || cleanup.sessions_retry_failed || cleanup.shares_failed || cleanup.multipart_aborts_failed || cleanup.multipart_unknown_pending) {
    console.error(JSON.stringify({
      event: "task22_cleanup_pending",
      environment: String(env.WYJ_ENVIRONMENT || "unknown"),
      sessions_cleanup_pending: cleanup.sessions_cleanup_pending,
      sessions_retry_failed: cleanup.sessions_retry_failed,
      shares_failed: cleanup.shares_failed,
      multipart_aborts_failed: cleanup.multipart_aborts_failed,
      multipart_unknown_pending: cleanup.multipart_unknown_pending,
    }));
  }
  return { ok: true, cleanup, ...(guestCleanup ? { guestCleanup } : {}) };
}

export default {
  async scheduled(_controller, env, ctx) {
    ctx.waitUntil(runCleanup(env).catch((error) => {
      logServerError("task22_cleanup_failed", error, { environment: env.WYJ_ENVIRONMENT || "unknown" });
    }));
  },

  async fetch(request, env) {
    if (!isHealthRequest(request)) return new Response("Not found", { status: 404 });
    return healthResponse("wyj-task22-cleanup", env);
  },
};

export const __testing = Object.freeze({ runCleanup });
