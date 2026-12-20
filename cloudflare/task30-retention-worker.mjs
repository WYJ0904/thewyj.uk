import { applyDueScheduledConfigs } from '../functions/_lib/task74-config.mjs';
import { evaluateTask74Alerts } from '../functions/_lib/task74-alerts.mjs';
import { runLifecycle } from '../functions/_lib/task73-lifecycle.mjs';
import { trySettleInvites } from "../functions/_lib/task77-invites.mjs";
import { runMembershipCycles } from "../functions/_lib/task67-commerce.mjs";
import { logServerError } from "../functions/_lib/server-log.mjs";
import { healthResponse, isHealthRequest } from "./maintenance-health.mjs";
import {settleCases} from '../functions/_lib/task44-cases.mjs';
import {alerts} from '../functions/_lib/task44-telegram.mjs';
import { hasTask30, runPrivacyRetentionCleanup } from '../functions/_lib/task30-privacy-service.mjs';
import { runAccountErasureOutbox } from '../functions/_lib/ds-account-erasure.mjs';
import { maybeRunUnattendedMaintenance } from '../functions/_lib/task31-service.mjs';
import { cleanupExpiredTask34Notifications, retryPendingNotificationDeliveries } from '../functions/_lib/task34-notifications.mjs';
import { cleanupExpiredClipboardItems } from '../functions/_lib/task36-clipboard-service.mjs';
import { runStudyReminders } from '../functions/_lib/task40-reminders.mjs';

async function runRetention(env) {
  const environment = String(env?.WYJ_ENVIRONMENT || 'development');
  if (!env?.WYJ_DB || typeof env.WYJ_DB.prepare !== 'function') {
    return { ok: false, code: 'd1_binding_missing', environment };
  }
  if (!(await hasTask30(env.WYJ_DB))) {
    return { ok: false, code: 'task30_schema_not_ready', environment };
  }
  const cleanup = await runPrivacyRetentionCleanup(
    { env, data: { requestId: `cron:${crypto.randomUUID()}` } },
    {
      triggerSource: 'scheduled',
      triggeredBy: 'worker:thewyj-task30-retention',
      limit: 25,
      includeLegacyShareSweep: false,
      forceRetry: false,
    },
  );
  const summary = cleanup.summary || {};
  console.log(
    JSON.stringify({
      event: 'task30_retention_scheduled',
      environment,
      run_id: cleanup.run_id,
      status: cleanup.status,
      pending_erasure_requests_retried: Number(summary.pending_erasure_requests_retried || 0),
      interrupted_account_erasures_resumed: Number(summary.interrupted_account_erasures_resumed || 0),
      failed_erasure_requests: Number(summary.failed_erasure_requests || 0),
      email_inbound_expired_deleted: Number(summary.email_inbound_expired_deleted || 0),
      task12_expired_sessions_deleted: Number(summary.task12_expired_sessions_deleted || 0),
      error_count: Array.isArray(summary.errors) ? summary.errors.length : 0,
    }),
  );
  if (cleanup.status !== 'completed') {
    console.error(
      JSON.stringify({
        event: 'task30_retention_partial_or_failed',
        environment,
        run_id: cleanup.run_id,
        failed_erasure_requests: Number(summary.failed_erasure_requests || 0),
        error_count: Array.isArray(summary.errors) ? summary.errors.length : 0,
      }),
    );
  }
  const observability = await maybeRunUnattendedMaintenance(env, { evalIntervalSeconds: 60 }).catch(() => ({
    evaluated: false,
    cleanup: false,
  }));
  const notificationsMaintenance = await Promise.allSettled([
    retryPendingNotificationDeliveries(env.WYJ_DB, { limit: 20 }),
    cleanupExpiredTask34Notifications(env.WYJ_DB),
    cleanupExpiredClipboardItems(env.WYJ_DB, env.WYJ_STORAGE, { limit: 50 }),
  ]).catch(() => []);
  return { ok: true, cleanup, observability, notifications_maintenance: notificationsMaintenance };
}

import { runAutomations } from '../functions/_lib/task42-worker.mjs';

export default {
  async scheduled(_controller, env, ctx) {
    if (env.TASK74_MAINTENANCE === '1') {
      ctx.waitUntil(applyDueScheduledConfigs(env).catch(error=>logServerError('task74_config_failed',error)));
      ctx.waitUntil(evaluateTask74Alerts(env).catch(error=>logServerError('task74_alerts_failed',error)));
    }
    ctx.waitUntil(trySettleInvites(env));
    ctx.waitUntil(runMembershipCycles(env).then(({ checked, failed }) => {
      if (checked) console.log(JSON.stringify({ event: "membership_cycles", checked, failed }));
    }).catch(error => logServerError("membership_cycles_failed", error)));
    ctx.waitUntil(settleCases(env).catch(()=>console.error('moderation_maintenance_failed')));
    ctx.waitUntil(alerts(env).catch(()=>console.error('moderation_delivery_failed')));
    ctx.waitUntil(runAutomations(env).then(count => {
      if (count) console.log(JSON.stringify({event:'workflow_dispatch',count}));
    }).catch(error => logServerError("workflow_dispatch_failed", error)));
    ctx.waitUntil(runStudyReminders(env).then(({ checked, delivered, failed }) => {
      if (delivered || failed) console.log(JSON.stringify({ event: 'study_reminders', checked, delivered, failed }));
    }).catch(error => {
      logServerError("study_reminders_failed", error);
    }));
    if (env.TASK73_LIFECYCLE === '1') {
      const lifecycleEnv=env.TASK73_MAIL ? {...env,EMAIL:env.TASK73_MAIL,EMAIL_SENDING_ENABLED:'true'} : env;
      ctx.waitUntil(runLifecycle(lifecycleEnv).then(stats=>console.log(JSON.stringify({event:'task73_lifecycle',...stats})))
        .catch(()=>console.error('task73_lifecycle_failed')));
    }
    ctx.waitUntil(runAccountErasureOutbox(env).then(({ status, acknowledged, pending }) => {
      if (status === 'schema_not_ready' || pending > 0 || acknowledged > 0) {
        console.log(JSON.stringify({ event: 'ds_account_erasure_delivery', status, acknowledged, pending }));
      }
    }).catch(() => {
      console.error(JSON.stringify({ event: 'ds_account_erasure_delivery_failed' }));
    }));
    ctx.waitUntil(
      runRetention(env).catch((error) => {
        logServerError("task30_retention_worker_failed", error, { environment: env?.WYJ_ENVIRONMENT || "unknown" });
      }),
    );
  },

  async fetch(request, env) {
    if (!isHealthRequest(request)) return new Response("Not found", { status: 404 });
    const schemaReady = await hasTask30(env?.WYJ_DB).catch(() => false);
    return healthResponse("thewyj-task30-retention", env, { schema_ready: schemaReady });
  },
};

export const __testing = Object.freeze({ runRetention });
