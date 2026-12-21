import { cleanEmailAddress, emailSendingEnabled, resolveEmailTransport, sendTransactionalEmail } from './email-service.mjs';
import {
  Task74Error,
  appendTask74Audit,
  isoNow,
  requireTask74StepUp,
  signedDsAdminControl,
} from './task74-common.mjs';

const SEVERITY_RANK = { info: 1, warn: 2, error: 3, critical: 4 };
const VALID_CHANNELS = ['in_app', 'telegram', 'email'];
const VALID_SEVERITIES = ['info', 'warn', 'error', 'critical'];

export function alertEmailAvailable(env) {
  return Boolean(env.EMAIL_SEND?.send || (emailSendingEnabled(env) && resolveEmailTransport(env) !== 'unconfigured'));
}

function sanitizeAlertText(input) {
  return String(input || '')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/giu, '[REDACTED_TOKEN]')
    .replace(/[A-Za-z0-9_-]{32,}/gu, '[REDACTED]')
    .slice(0, 400);
}

async function recordAlertAudit(db, actor, { eventId, action, meta, requestId }) {
  await db.prepare(`INSERT INTO task74_alert_audit
    (id,event_id,action,actor_user_id,actor_username,meta_json,request_id,created_at)
    VALUES(?1,?2,?3,?4,?5,?6,?7,?8)`).bind(
    `t74altaud_${crypto.randomUUID()}`, eventId, action,
    actor?.id || 'system', actor?.username || 'system',
    JSON.stringify(meta || {}), requestId || '', isoNow(),
  ).run();
}

export async function getAlertChannelConfigs(db) {
  const { results } = await db.prepare('SELECT * FROM task74_alert_channel_configs ORDER BY channel ASC').all();
  return results.map(r => ({
    channel: r.channel,
    enabled: Boolean(r.enabled),
    minSeverity: r.min_severity,
    mode: r.mode,
    escalationMinutes: r.escalation_minutes,
    throttleMinutes: r.throttle_minutes,
    recipients: JSON.parse(r.recipients_json || '[]'),
    updatedBy: r.updated_by,
    updatedAt: r.updated_at,
  }));
}

export async function updateAlertChannelConfig(context, actor, channel, payload) {
  const db = context.env.WYJ_DB;
  if (!VALID_CHANNELS.includes(channel)) throw new Task74Error('invalid_channel', '无效告警渠道', 400);
  const enabled = payload.enabled === true ? 1 : 0;
  const minSeverity = String(payload.minSeverity || 'warn');
  const mode = String(payload.mode || 'immediate');
  const escalationMinutes = Number(payload.escalationMinutes ?? 30);
  const throttleMinutes = Number(payload.throttleMinutes ?? 15);
  const recipients = Array.isArray(payload.recipients)
    ? payload.recipients.slice(0, 20).map(r => String(r).trim()).filter(Boolean) : [];
  if (channel !== 'in_app') {
    if (recipients.length > 1 || (enabled && !recipients.length) ||
        (recipients.length && channel === 'telegram' && !/^-?[1-9]\d{0,18}$/.test(recipients[0]))) {
      throw new Task74Error('invalid_alert_recipient', '请指定一个有效的授权接收人', 400);
    }
    if (channel === 'email' && recipients.length) {
      try { recipients[0] = cleanEmailAddress(recipients[0]); }
      catch { throw new Task74Error('invalid_alert_recipient', '无效的接收邮箱', 400); }
    }
  }
  if (!VALID_SEVERITIES.includes(minSeverity) || !['immediate', 'digest'].includes(mode)
    || !Number.isSafeInteger(escalationMinutes) || escalationMinutes < 1 || escalationMinutes > 1440
    || !Number.isSafeInteger(throttleMinutes) || throttleMinutes < 1 || throttleMinutes > 1440) {
    throw new Task74Error('invalid_channel_config', '告警渠道配置参数无效', 400);
  }
  await requireTask74StepUp(context, actor, payload.grant, `alert_channel:${channel}`);
  const now = isoNow();
  await db.prepare(`UPDATE task74_alert_channel_configs
    SET enabled=?2,min_severity=?3,mode=?4,escalation_minutes=?5,
        throttle_minutes=?6,recipients_json=?7,updated_by=?8,updated_at=?9
    WHERE channel=?1`).bind(
    channel, enabled, minSeverity, mode, escalationMinutes, throttleMinutes,
    JSON.stringify(recipients), actor.id, now,
  ).run();
  await appendTask74Audit(db, actor, {
    domain: 'alerts', action: 'channel_update', targetType: 'alert_channel', targetId: channel,
    payload: { enabled: Boolean(enabled), minSeverity, mode, recipientCount: recipients.length },
    requestId: context.data?.requestId,
  });
  return { channel, enabled: Boolean(enabled), minSeverity, mode, escalationMinutes, throttleMinutes, recipients, updatedAt: now };
}

export async function listAlerts(db, { status = 'all', severity = 'all', page = 1, limit = 25 } = {}) {
  const offset = (page - 1) * limit;
  const { results: events } = await db.prepare(`
    SELECT * FROM task74_alert_events
    WHERE (?1='all' OR status=?1) AND (?2='all' OR severity=?2)
    ORDER BY CASE status WHEN 'escalated' THEN 0 WHEN 'open' THEN 1 WHEN 'acknowledged' THEN 2 ELSE 3 END,
      last_seen_at DESC LIMIT ?3 OFFSET ?4`).bind(status, severity, limit, offset).all();
  const eventIds = events.map(e => e.id);
  let deliveriesByEvent = {};
  if (eventIds.length) {
    const placeholders = eventIds.map((_, i) => `?${i + 1}`).join(',');
    const { results: deliv } = await db.prepare(
      `SELECT * FROM task74_alert_deliveries WHERE event_id IN (${placeholders}) ORDER BY created_at DESC`,
    ).bind(...eventIds).all();
    for (const d of deliv) {
      deliveriesByEvent[d.event_id] = deliveriesByEvent[d.event_id] || [];
      deliveriesByEvent[d.event_id].push(d);
    }
  }
  const channels = await getAlertChannelConfigs(db);
  return {
    page,
    limit,
    channels,
    events: events.map(e => ({
      id: e.id,
      dedupKey: e.dedup_key,
      sourceDomain: e.source_domain,
      severity: e.severity,
      status: e.status,
      title: e.title,
      summary: e.summary,
      occurrenceCount: e.occurrence_count,
      firstSeenAt: e.first_seen_at,
      lastSeenAt: e.last_seen_at,
      claimedBy: e.claimed_by,
      claimedAt: e.claimed_at,
      escalatedAt: e.escalated_at,
      resolvedBy: e.resolved_by,
      resolvedAt: e.resolved_at,
      resolutionNote: e.resolution_note,
      relatedType: e.related_type,
      relatedId: e.related_id,
      meta: JSON.parse(e.meta_json || '{}'),
      deliveries: deliveriesByEvent[e.id] || [],
    })),
  };
}

async function deliverToChannel(env, channelConfig, event, phase, { transport = fetch, emailSender = null } = {}) {
  const channel = channelConfig.channel;
  const text = `[${event.severity.toUpperCase()}] [${phase.toUpperCase()}] ${sanitizeAlertText(event.title)}\n${sanitizeAlertText(event.summary)}\nDomain: ${event.source_domain} | Count: ${event.occurrence_count}`;

  if (channel === 'in_app') {
    return { status: 'sent', providerMessageId: `inapp:${event.id}:${phase}`, errorCode: '' };
  }
  if (channel === 'telegram') {
    const token = env.TASK44_TELEGRAM_BOT_TOKEN;
    const chatId = channelConfig.recipients[0];
    if (!token || !chatId) {
      return { status: 'skipped_unconfigured', providerMessageId: '', errorCode: 'telegram_not_configured' };
    }
    try {
      const res = await transport(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        redirect: 'manual',
        signal: AbortSignal.timeout(8000),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          protect_content: true,
          link_preview_options: { is_disabled: true },
        }),
      });
      if (res.status >= 300 && res.status < 400) {
        return { status: 'failed', providerMessageId: '', errorCode: 'telegram_redirect_rejected' };
      }
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.ok === true) {
        return { status: 'sent', providerMessageId: String(json.result?.message_id || ''), errorCode: '' };
      }
      return { status: 'failed', providerMessageId: '', errorCode: `telegram_http_${res.status}` };
    } catch {
      return { status: 'failed', providerMessageId: '', errorCode: 'telegram_network_error' };
    }
  }
  if (channel === 'email') {
    const to = channelConfig.recipients[0];
    if (!to || (!emailSender && !alertEmailAvailable(env))) {
      return { status: 'skipped_unconfigured', providerMessageId: '', errorCode: 'email_not_configured' };
    }
    try {
      if (typeof emailSender === 'function') {
        const res = await emailSender({ to, subject: `[Aeris Alert] ${sanitizeAlertText(event.title)}`, text });
        return res?.ok
          ? { status: 'sent', providerMessageId: String(res.id || 'mail-ok'), errorCode: '' }
          : { status: 'failed', providerMessageId: '', errorCode: String(res?.error || 'email_send_failed') };
      }
      if (!env.EMAIL_SEND?.send) {
        const result = await sendTransactionalEmail(env, {
          kind:'admin_service_notice', to, subject:'[Aeris Alert] '+sanitizeAlertText(event.title), text,
          idempotencyKey:'task74:'+ (event.event_id || event.id) + ':' + phase + ':' + (event.attempts || 0),
        });
        const status = result.ok && result.delivery_status === 'delivered' ? 'sent'
          : result.ok && result.delivery_status === 'queued' ? 'queued' : 'failed';
        return {status,providerMessageId:result.delivery_id || '',errorCode:status==='failed'?'email_failed':''};
      }
      const result = await env.EMAIL_SEND.send({
        from: env.WYJ_EMAIL_FROM || 'alerts@thewyj.uk',
        to,
        subject: `[Aeris Alert] ${sanitizeAlertText(event.title)}`,
        text,
      });
      return { status: 'sent', providerMessageId: String(result?.id || 'email-sent'), errorCode: '' };
    } catch (error) {
      if (error.details?.outcome_unknown || ['sending','unknown'].includes(error.details?.delivery_status))
        return {status:'sending',providerMessageId:error.details.delivery_id || '',errorCode:'email_receipt_pending'};
      return { status: 'failed', providerMessageId: '', errorCode: 'email_network_error' };
    }
  }
  return { status: 'skipped_unconfigured', providerMessageId: '', errorCode: 'unknown_channel' };
}

async function enqueueAndDeliver(env, event, phase, opts = {}) {
  const db = env.WYJ_DB;
  const channels = await getAlertChannelConfigs(db);
  const now = isoNow();
  const outcomes = [];
  for (const cfg of channels) {
    if (!cfg.enabled) continue;
    if (SEVERITY_RANK[event.severity] < SEVERITY_RANK[cfg.minSeverity]) continue;
    const deliveryKey = `${event.id}:${cfg.channel}:${phase}`;
    const existing = await db.prepare('SELECT id,status FROM task74_alert_deliveries WHERE delivery_key=?1')
      .bind(deliveryKey).first();
    if (existing) continue;

    const deliveryId = `t74del_${crypto.randomUUID()}`;
    const res = await deliverToChannel(env, cfg, event, phase, opts);
    const nextRetry = res.status === 'failed'
      ? new Date(Date.now() + 60_000).toISOString() : '';
    await db.prepare(`INSERT INTO task74_alert_deliveries
      (id,event_id,channel,event_phase,delivery_key,status,recipient_ref,attempts,next_retry_at,
       last_error_code,provider_message_id,sent_at,created_at,updated_at)
      VALUES(?1,?2,?3,?4,?5,?6,?7,1,?8,?9,?10,?11,?12,?12)`).bind(
      deliveryId, event.id, cfg.channel, phase, deliveryKey, res.status,
      cfg.recipients[0] ? String(cfg.recipients[0]).slice(0, 64) : cfg.channel,
      nextRetry, res.errorCode, res.providerMessageId,
      res.status === 'sent' ? now : '', now,
    ).run();
    outcomes.push({ channel: cfg.channel, phase, status: res.status, errorCode: res.errorCode });
  }
  return outcomes;
}

export async function evaluateTask74Alerts(env, { transport = fetch, emailSender = null, actor = { id: 'system', username: 'system' } } = {}) {
  const db = env.WYJ_DB;
  const now = isoNow();
  const observed = [];

  const [t31, failedConfigs, adjPending, dsRes] = await Promise.all([
    db.prepare("SELECT count(*) AS n FROM task31_alert_incidents WHERE status!='resolved'").first(),
    db.prepare("SELECT count(*) AS n FROM task74_config_versions WHERE status='publish_failed'").first(),
    db.prepare("SELECT count(*) AS n FROM task74_wallet_adjustments WHERE state='reconcile_required'").first(),
    signedDsAdminControl(env, 'aeris-admin-read-v1', { action: 'overview_dedup', actorSubject: 'system' }, { transport }),
  ]);

  if (Number(t31?.n || 0) > 0) {
    observed.push({
      dedupKey: 'task31_open_incidents',
      sourceDomain: 'ops',
      severity: 'error',
      title: 'Task31 存在未恢复告警事件',
      summary: `当前有 ${t31.n} 条 Task31 告警未解决`,
      relatedType: 'task31_incident',
      relatedId: 'active',
    });
  }
  if (Number(failedConfigs?.n || 0) > 0) {
    observed.push({
      dedupKey: 'config_sync_failures',
      sourceDomain: 'config',
      severity: 'critical',
      title: '动态配置存在同步失败版本',
      summary: `有 ${failedConfigs.n} 个动态配置版本双站同步失败`,
      relatedType: 'config_version',
      relatedId: 'failed',
    });
  }
  if (Number(adjPending?.n || 0) > 0) {
    observed.push({
      dedupKey: 'wallet_adjustments_reconcile',
      sourceDomain: 'wallet',
      severity: 'critical',
      title: '人工调账存在待对账操作',
      summary: `有 ${adjPending.n} 笔人工调账处于 reconcile_required 状态`,
      relatedType: 'wallet_adjustment',
      relatedId: 'reconcile',
    });
  }
  if (dsRes?.ok) {
    if (Number(dsRes.wallet?.mismatches || 0) > 0) {
      observed.push({
        dedupKey: 'ds_wallet_ledger_mismatch',
        sourceDomain: 'wallet',
        severity: 'critical',
        title: 'DS 钱包账本检测到对账差异',
        summary: `发现 ${dsRes.wallet.mismatches} 个账户余额与分录/赠额批次不一致`,
        relatedType: 'wallet_reconciliation',
        relatedId: 'ds_mismatch',
      });
    }
    if (Number(dsRes.counts?.unknownHolds || 0) > 0) {
      observed.push({
        dedupKey: 'ds_wallet_unknown_holds',
        sourceDomain: 'wallet',
        severity: 'error',
        title: 'DS 存在未知状态预占资金',
        summary: `当前有 ${dsRes.counts.unknownHolds} 笔未知状态预占待核实`,
        relatedType: 'wallet_hold',
        relatedId: 'unknown',
      });
    }
    if (Number(dsRes.counts?.unpricedCalls || 0) >= 5) {
      observed.push({
        dedupKey: 'ds_ai_unpriced_calls',
        sourceDomain: 'ai',
        severity: 'warn',
        title: 'AI 存在较多未定价调用',
        summary: `窗口内有 ${dsRes.counts.unpricedCalls} 笔 DS 供应商调用缺少成本凭据`,
        relatedType: 'ai_billing',
        relatedId: 'unpriced',
      });
    }
  }

  const activeKeys = new Set(observed.map(o => o.dedupKey));
  const summary = { opened: 0, merged: 0, resolved: 0, escalated: 0, deliveries: [] };

  for (const sig of observed) {
    const existing = await db.prepare(
      "SELECT * FROM task74_alert_events WHERE dedup_key=?1 AND status IN ('open','acknowledged','escalated') LIMIT 1",
    ).bind(sig.dedupKey).first();
    if (existing) {
      await db.prepare(`UPDATE task74_alert_events
        SET occurrence_count=occurrence_count+1,last_seen_at=?2,summary=?3,updated_at=?2
        WHERE id=?1`).bind(existing.id, now, sanitizeAlertText(sig.summary)).run();
      summary.merged += 1;
      // Escalate unacknowledged open alerts past threshold (default 30m).
      if (existing.status === 'open' && !existing.escalated_at
        && Date.now() - Date.parse(existing.first_seen_at) > 30 * 60_000) {
        await db.prepare("UPDATE task74_alert_events SET status='escalated',escalated_at=?2,updated_at=?2 WHERE id=?1")
          .bind(existing.id, now).run();
        const del = await enqueueAndDeliver(env, { ...existing, occurrence_count: existing.occurrence_count + 1 }, 'escalated', { transport, emailSender });
        summary.deliveries.push(...del);
        summary.escalated += 1;
      }
    } else {
      const id = `t74alt_${crypto.randomUUID()}`;
      const row = {
        id,
        dedup_key: sig.dedupKey,
        source_domain: sig.sourceDomain,
        severity: sig.severity,
        title: sig.title,
        summary: sanitizeAlertText(sig.summary),
        occurrence_count: 1,
      };
      await db.prepare(`INSERT INTO task74_alert_events
        (id,dedup_key,source_domain,severity,status,title,summary,first_seen_at,last_seen_at,
         related_type,related_id,meta_json,updated_at)
        VALUES(?1,?2,?3,?4,'open',?5,?6,?7,?7,?8,?9,'{}',?7)`).bind(
        id, sig.dedupKey, sig.sourceDomain, sig.severity, sig.title,
        sanitizeAlertText(sig.summary), now, sig.relatedType, sig.relatedId,
      ).run();
      await recordAlertAudit(db, actor, { eventId: id, action: 'opened', meta: { dedupKey: sig.dedupKey, severity: sig.severity } });
      const del = await enqueueAndDeliver(env, row, 'open', { transport, emailSender });
      summary.deliveries.push(...del);
      summary.opened += 1;
    }
  }

  // Auto-resolve previously active telemetry alerts that are no longer observed.
  const { results: stillOpen } = await db.prepare(
    "SELECT * FROM task74_alert_events WHERE status IN ('open','acknowledged','escalated')",
  ).all();
  for (const evt of stillOpen) {
    if (evt.source_domain === 'config' && evt.dedup_key.startsWith('config_publish_failed:')) continue;
    if (!activeKeys.has(evt.dedup_key)) {
      await db.prepare(`UPDATE task74_alert_events
        SET status='resolved',resolved_by='system',resolved_at=?2,resolution_note='auto_recovered',updated_at=?2
        WHERE id=?1`).bind(evt.id, now).run();
      await recordAlertAudit(db, actor, { eventId: evt.id, action: 'auto_resolved', meta: { dedupKey: evt.dedup_key } });
      const del = await enqueueAndDeliver(env, evt, 'resolved', { transport, emailSender });
      summary.deliveries.push(...del);
      summary.resolved += 1;
    }
  }
  return summary;
}

export async function performAlertAction(context, actor, eventId, payload, { transport = fetch, emailSender = null } = {}) {
  const db = context.env.WYJ_DB;
  const action = String(payload.action || '');
  const note = String(payload.note || '').trim().slice(0, 400);
  const requestId = String(context.data?.requestId || '');
  const event = await db.prepare('SELECT * FROM task74_alert_events WHERE id=?1').bind(eventId).first();
  if (!event) throw new Task74Error('alert_not_found', '告警事件不存在', 404);
  const now = isoNow();

  if (action === 'claim' || action === 'acknowledge') {
    await db.prepare(`UPDATE task74_alert_events
      SET status='acknowledged',claimed_by=?2,claimed_at=?3,updated_at=?3
      WHERE id=?1 AND status IN ('open','escalated')`).bind(eventId, actor.id, now).run();
    await recordAlertAudit(db, actor, { eventId, action: 'claim', meta: { note }, requestId });
    return { id: eventId, status: 'acknowledged', claimedBy: actor.id, claimedAt: now };
  }
  if (action === 'escalate') {
    await db.prepare(`UPDATE task74_alert_events
      SET status='escalated',escalated_at=?2,updated_at=?2 WHERE id=?1 AND status!='resolved'`).bind(eventId, now).run();
    await recordAlertAudit(db, actor, { eventId, action: 'escalate', meta: { note }, requestId });
    const deliveries = await enqueueAndDeliver(context.env, event, 'escalated', { transport, emailSender });
    return { id: eventId, status: 'escalated', deliveries };
  }
  if (action === 'resolve') {
    await db.prepare(`UPDATE task74_alert_events
      SET status='resolved',resolved_by=?2,resolved_at=?3,resolution_note=?4,updated_at=?3
      WHERE id=?1 AND status!='resolved'`).bind(eventId, actor.id, now, note || 'manual_resolve').run();
    await recordAlertAudit(db, actor, { eventId, action: 'resolve', meta: { note }, requestId });
    const deliveries = await enqueueAndDeliver(context.env, event, 'resolved', { transport, emailSender });
    return { id: eventId, status: 'resolved', resolvedBy: actor.id, resolvedAt: now, deliveries };
  }
  throw new Task74Error('invalid_action', `不支持的告警操作: ${action}`, 400);
}

export async function retryAlertDeliveries(context, actor, { eventId = null, transport = fetch, emailSender = null } = {}) {
  const db = context.env.WYJ_DB;
  const now = isoNow();
  const { results: failed } = await db.prepare(`
    SELECT d.*, e.severity, e.title, e.summary, e.source_domain, e.occurrence_count
    FROM task74_alert_deliveries d
    JOIN task74_alert_events e ON e.id = d.event_id
    WHERE d.status = 'failed' AND d.attempts < 4
      AND (?1 IS NULL OR d.event_id = ?1)
    ORDER BY d.updated_at ASC LIMIT 20`).bind(eventId).all();
  const channels = new Map((await getAlertChannelConfigs(db)).map(c => [c.channel, c]));
  const retried = [];
  for (const row of failed) {
    const cfg = channels.get(row.channel);
    if (!cfg?.enabled || (row.channel !== 'in_app' && row.recipient_ref !== cfg.recipients[0]?.slice(0,64))) continue;
    const res = await deliverToChannel(context.env, cfg, row, row.event_phase, { transport, emailSender });
    const attempts = Number(row.attempts) + 1;
    const nextRetry = res.status === 'failed' && attempts < 4
      ? new Date(Date.now() + 60_000 * (2 ** (attempts - 1))).toISOString() : '';
    await db.prepare(`UPDATE task74_alert_deliveries
      SET status=?2,attempts=?3,next_retry_at=?4,last_error_code=?5,
          provider_message_id=?6,sent_at=?7,updated_at=?8
      WHERE id=?1`).bind(
      row.id, res.status, attempts, nextRetry, res.errorCode,
      res.providerMessageId, res.status === 'sent' ? now : '', now,
    ).run();
    retried.push({ id: row.id, channel: row.channel, status: res.status, attempts, errorCode: res.errorCode });
  }
  await recordAlertAudit(db, actor, {
    eventId: eventId || 'batch', action: 'retry_deliveries',
    meta: { count: retried.length }, requestId: context.data?.requestId,
  });
  return { retried };
}
