import { isoNow, Task13Error } from './task13-model.mjs';
import { registration, boundedBody } from './ds-native-api.mjs';
import { opaque, verifyBackchannel } from './ds-native-crypto.mjs';
import { reserveNonce } from './ds-native-store.mjs';
import { observeProtection } from './task72-renewals.mjs';

export const invitesEnabled = env => env?.TASK77_INVITES === '1';
const unavailable = () => new Task13Error('Invitation unavailable',409,'invitation_unavailable');
const reply = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const EVENT_ID_RE = /^[A-Za-z0-9._:-]{16,96}$/;
const OP_ID_RE = /^[A-Za-z0-9._:-]{8,96}$/;
const SUBJECT_RE = /^[A-Za-z0-9._:-]{1,128}$/;

function isValidIso(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(value)) return false;
  return Number.isFinite(Date.parse(value));
}

async function emitAudit(db, { id, eventType, saleSeq = null, month = '', role = '', status = '', reason = '', meta = {}, createdAt = isoNow() }) {
  try {
    await db.prepare(`INSERT OR IGNORE INTO task77_audit_events
      (id,event_type,sale_seq,month,role,status,reason,meta_json,created_at)
      VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9)`)
      .bind(id, eventType, saleSeq, month, role, status, reason, JSON.stringify(meta), createdAt).run();
  } catch (error) {
    // Allow pre-0086 databases to keep operating while surfacing schema lag cleanly.
    if (!String(error?.message || '').includes('no such table')) throw error;
  }
}

export async function inviteSummary(db, user, env) {
  if (!invitesEnabled(env)) return null;
  const nowIso = isoNow();
  const month = new Date(Date.now()+8*3600000).toISOString().slice(0,7);
  const row = await db.prepare(`SELECT
    (SELECT code FROM task77_codes WHERE subject=?1) AS code,
    EXISTS(SELECT 1 FROM task77_links WHERE buyer=?1) AS linked,
    EXISTS(SELECT 1 FROM task77_history WHERE user_id=?1) AS paid,
    (SELECT count(*) FROM task77_sales WHERE inviter=?1 AND month=?2) AS slots,
    (SELECT count(*) FROM task13_user_memberships WHERE user_id=?1 AND source='invitation' AND status!='cancelled') AS rewards,
    EXISTS(SELECT 1 FROM task13_user_memberships WHERE user_id=?1 AND plan_code='all_access_lifetime' AND status='active') AS permanent
    WHERE EXISTS(SELECT 1 FROM task77_eligible WHERE id=?1)`).bind(user.id,month).first();
  if (!row) return null;
  // Never expose counterparty identity, email, username, or payment credentials.
  const { results: saleRows } = await db.prepare(`SELECT
      s.seq AS sale_seq,
      CASE WHEN s.buyer=?1 THEN 'buyer' ELSE 'inviter' END AS role,
      s.month,
      s.state AS sale_state,
      s.paid_at,
      s.settled,
      s.reversed,
      EXISTS(SELECT 1 FROM task77_recipients r WHERE r.seq=s.seq AND r.subject=?1) AS eligible_recipient,
      m.starts_at,
      m.expires_at,
      m.status AS membership_status
    FROM task77_sales s
    LEFT JOIN task13_user_memberships m
      ON m.user_id=?1 AND m.source='invitation' AND m.source_ref='invite:'||s.seq
    WHERE s.buyer=?1 OR s.inviter=?1
    ORDER BY s.seq DESC LIMIT 50`).bind(user.id).all();
  const rewards = (saleRows || []).map(item => {
    let rewardState = 'pending';
    let revokedUnusedDays = 0;
    if (item.sale_state === 'blocked') {
      rewardState = 'blocked';
    } else if (item.sale_state === 'pending') {
      rewardState = item.eligible_recipient ? 'pending' : 'cap_exceeded';
    } else if (item.sale_state === 'reversing' || item.sale_state === 'reversed') {
      if (!item.eligible_recipient) {
        rewardState = 'cap_exceeded';
      } else if (!item.membership_status) {
        rewardState = 'revoked';
        revokedUnusedDays = 3;
      } else if (item.membership_status === 'cancelled') {
        rewardState = 'revoked';
        if (item.starts_at && item.reversed) {
          const unusedMs = item.starts_at > item.reversed ? 3 * 86400000 : Math.max(0, 3 * 86400000 - Math.max(0, Date.parse(item.reversed) - Date.parse(item.starts_at)));
          revokedUnusedDays = Math.round((unusedMs / 86400000) * 1000) / 1000;
        }
      } else {
        rewardState = item.expires_at && item.expires_at <= nowIso ? 'used' : 'revoked';
      }
    } else if (!item.eligible_recipient) {
      rewardState = 'cap_exceeded';
    } else if (item.membership_status === 'cancelled') {
      rewardState = 'revoked';
    } else if (item.expires_at && item.expires_at <= nowIso) {
      rewardState = 'used';
    } else if (item.starts_at && item.starts_at > nowIso) {
      rewardState = 'queued';
    } else {
      rewardState = 'active';
    }
    return {
      sale_seq: item.sale_seq,
      role: item.role,
      month: item.month,
      sale_state: item.sale_state,
      reward_state: rewardState,
      starts_at: item.starts_at || null,
      expires_at: item.expires_at || null,
      revoked_unused_days: revokedUnusedDays,
      source_ref: `invite:${item.sale_seq}`,
    };
  });
  const usedSlots = Math.min(3, row.slots);
  return {
    code: row.code,
    linked: !!row.linked,
    eligible: !row.linked && !row.paid,
    slots: usedSlots,
    remaining_slots: Math.max(0, 3 - usedSlots),
    cap_reached: row.slots >= 3,
    days: row.rewards * 3,
    permanent_all_access: !!row.permanent,
    rewards,
  };
}

export async function inviteAction(db, user, env, input) {
  if (!invitesEnabled(env)) throw unavailable();
  if (input.action==='issue' && input.code===undefined) {
    await db.prepare(`INSERT INTO task77_codes(subject,code)
      SELECT id,?2 FROM task77_eligible WHERE id=?1 ON CONFLICT(subject) DO NOTHING`)
      .bind(user.id,crypto.randomUUID().replaceAll('-','')).run();
  } else if(input.action==='link' && typeof input.code==='string' && /^[a-f0-9]{32}$/.test(input.code)){
    // Resolve the entire ancestry in the same write. UNION terminates even for damaged cycles.
    const result = await db.prepare(`WITH RECURSIVE chain(id) AS (
      SELECT subject FROM task77_codes WHERE code=?2
      UNION SELECT l.inviter FROM task77_links l JOIN chain a ON a.id=l.buyer
    ) INSERT INTO task77_links(buyer,inviter,linked)
      SELECT ?1,c.subject,?3 FROM task77_codes c
      JOIN task77_eligible u ON u.id=c.subject WHERE c.code=?2
      AND EXISTS(SELECT 1 FROM task77_eligible WHERE id=?1)
      AND NOT EXISTS(SELECT 1 FROM chain WHERE id=?1)
      AND NOT EXISTS(SELECT 1 FROM task77_links WHERE buyer=?1)
      AND NOT EXISTS(SELECT 1 FROM task77_sales WHERE buyer=?1)
      AND NOT EXISTS(SELECT 1 FROM task77_history WHERE user_id=?1)
      AND NOT EXISTS(SELECT 1 FROM task67_operations WHERE user_id=?1 AND state='pending')
      AND NOT EXISTS(SELECT 1 FROM task13_payment_orders WHERE user_id=?1 AND
        (status IN ('user_paid','processing') OR (status='pending_payment' AND expires_at>?3)))`)
      .bind(user.id,input.code,isoNow()).run();
    if(!result.meta.changes && !await db.prepare(`SELECT 1 FROM task77_links l JOIN task77_codes c ON c.subject=l.inviter
      WHERE l.buyer=?1 AND c.code=?2`).bind(user.id,input.code).first()) throw unavailable();
  } else throw unavailable();
  const invitation=await inviteSummary(db,user,env);
  if(!invitation)throw unavailable();
  return { invitation };
}

// A single state transition and its triggers commit both grants, or neither.
// A conflicting Task67 lease delays delivery without touching the payment receipt.
export async function settleInvites(env) {
  if(!invitesEnabled(env)) return 0;
  const db=env.WYJ_DB;
  const now=isoNow();
  const { results: candidates } = await db.prepare(`SELECT s.seq,s.buyer,s.inviter,s.month,s.state AS prev_state,s.reversed
    FROM task77_sales s WHERE s.state IN ('pending','reversing')
      AND NOT EXISTS(SELECT 1 FROM task67_operations o WHERE o.user_id IN (s.buyer,s.inviter) AND o.state='pending')
      ORDER BY s.seq LIMIT 20`).all();
  if (!candidates?.length) return 0;
  const seqs = candidates.map(c => c.seq);
  const placeholders = seqs.map((_, i) => `?${i + 2}`).join(',');
  const {meta}=await db.prepare(`UPDATE task77_sales SET
    state=CASE WHEN state='reversing' THEN 'reversed'
      WHEN (SELECT count(*) FROM task77_eligible WHERE id IN (buyer,inviter))=2 THEN 'applied'
      ELSE 'blocked' END,
    settled=CASE WHEN state='pending' THEN ?1 ELSE settled END
    WHERE seq IN (${placeholders}) AND state IN ('pending','reversing')
      AND NOT EXISTS(SELECT 1 FROM task67_operations o WHERE o.user_id IN (buyer,inviter) AND o.state='pending')`)
    .bind(now, ...seqs).run();
  if (!meta.changes) return 0;

  const selectPlaceholders = seqs.map((_, i) => `?${i + 1}`).join(',');
  const { results: updated } = await db.prepare(`SELECT seq,buyer,inviter,month,state,settled,reversed
    FROM task77_sales WHERE seq IN (${selectPlaceholders})`).bind(...seqs).all();
  const prevBySeq = new Map(candidates.map(c => [c.seq, c]));

  for (const row of updated || []) {
    const prev = prevBySeq.get(row.seq);
    if (!prev || prev.prev_state === row.state) continue;
    if (prev.prev_state === 'reversing' && row.state === 'reversed') {
      const ref = `invite:${row.seq}`;
      const revAt = row.reversed || now;
      const { results: rewardRows } = await db.prepare(`SELECT id,user_id,starts_at,expires_at,status
        FROM task13_user_memberships WHERE source='invitation' AND source_ref=?1`).bind(ref).all();
      let queuedRevoked = 0;
      let activeTruncated = 0;
      let alreadyUsedKept = 0;
      for (const m of rewardRows || []) {
        if (m.status === 'cancelled' && m.starts_at > revAt) {
          queuedRevoked++;
        } else if (m.status === 'cancelled' && m.starts_at <= revAt && m.expires_at > revAt) {
          // Record consumed period cleanly by truncating expires_at to the revocation timestamp.
          await db.prepare(`UPDATE task13_user_memberships SET expires_at=?2,updated_at=?2
            WHERE id=?1 AND status='cancelled' AND starts_at<=?2 AND expires_at>?2`).bind(m.id, revAt).run();
          activeTruncated++;
        } else if (m.expires_at <= revAt) {
          alreadyUsedKept++;
        }
      }
      if (env.TASK72_STORAGE === '1') {
        for (const subject of [row.buyer, row.inviter]) {
          await observeProtection(db, subject).catch(() => {});
        }
      }
      await emitAudit(db, {
        id: `t77a:reward_revoked:${row.seq}`,
        eventType: 'reward_revoked',
        saleSeq: row.seq,
        month: row.month,
        status: 'reversed',
        reason: 'source_refunded',
        meta: { source_ref: ref, queued_revoked: queuedRevoked, active_truncated: activeTruncated, already_used_kept: alreadyUsedKept },
        createdAt: now,
      });
      // Non-fingerprint abuse signal: flag repeated same-month reversals for human review.
      const reversedCount = await db.prepare(`SELECT count(*) AS n FROM task77_sales
        WHERE inviter=?1 AND month=?2 AND state IN ('reversing','reversed')`).bind(row.inviter, row.month).first('n');
      if (Number(reversedCount || 0) >= 2) {
        await emitAudit(db, {
          id: `t77a:abuse:${row.month}:${row.seq}`,
          eventType: 'abuse_review_flagged',
          saleSeq: row.seq,
          month: row.month,
          role: 'inviter',
          status: 'review_required',
          reason: 'repeated_monthly_reversals',
          meta: { reversed_in_month: Number(reversedCount) },
          createdAt: now,
        });
      }
    } else if (prev.prev_state === 'pending' && row.state === 'applied') {
      await emitAudit(db, {
        id: `t77a:sale_settled:${row.seq}`,
        eventType: 'sale_settled',
        saleSeq: row.seq,
        month: row.month,
        status: 'applied',
        meta: { source_ref: `invite:${row.seq}` },
        createdAt: now,
      });
      const slotCount = await db.prepare(`SELECT count(*) AS n FROM task77_sales
        WHERE inviter=?1 AND month=?2 AND seq<=?3`).bind(row.inviter, row.month, row.seq).first('n');
      if (Number(slotCount || 0) >= 3) {
        await emitAudit(db, {
          id: `t77a:cap_reached:${row.month}:${row.seq}`,
          eventType: 'cap_reached',
          saleSeq: row.seq,
          month: row.month,
          role: 'inviter',
          status: 'capped',
          meta: { slot_number: Number(slotCount) },
          createdAt: now,
        });
      }
    } else if (prev.prev_state === 'pending' && row.state === 'blocked') {
      await emitAudit(db, {
        id: `t77a:sale_blocked:${row.seq}`,
        eventType: 'sale_blocked',
        saleSeq: row.seq,
        month: row.month,
        status: 'blocked',
        reason: 'participant_ineligible',
        createdAt: now,
      });
    }
  }
  return meta.changes;
}

export async function trySettleInvites(env) {
  try { await settleInvites(env); }
  catch { console.error('task77_settlement_pending'); }
}

// DS <-> Aeris signed wallet refund & reconciliation event handler.
export async function handleSignedInviteEvent(db, env, input) {
  if (!input || input.version !== 'invites.v1' || input.action !== 'wallet_refund'
    || typeof input.eventId !== 'string' || !EVENT_ID_RE.test(input.eventId)
    || typeof input.operationId !== 'string' || !OP_ID_RE.test(input.operationId)
    || typeof input.subject !== 'string' || !SUBJECT_RE.test(input.subject)
    || !['refunded', 'pending', 'failed', 'unknown'].includes(input.state)
    || typeof input.confirmed !== 'boolean'
    || !Number.isSafeInteger(input.refundMicros) || input.refundMicros < 0
    || !Number.isSafeInteger(input.originalMicros) || input.originalMicros <= 0
    || !isValidIso(input.refundedAt)) {
    return { status: 400, body: { ok: false, error: 'INVALID' } };
  }

  const source = `wallet:${input.operationId}`;
  const existing = await db.prepare('SELECT * FROM task77_signed_events WHERE event_id=?1').bind(input.eventId).first();
  if (existing) {
    if (existing.operation_id !== input.operationId || existing.buyer !== input.subject
      || existing.refund_micros !== input.refundMicros || existing.original_micros !== input.originalMicros) {
      return { status: 409, body: { ok: false, error: 'CONFLICT' } };
    }
    return { status: 200, body: { ...JSON.parse(existing.receipt_json), idempotent: true } };
  }

  const now = isoNow();
  const persistEvent = async (kind, state, receipt) => {
    await db.prepare(`INSERT INTO task77_signed_events
      (event_id,kind,source,buyer,operation_id,state,refund_micros,original_micros,receipt_json,received_at)
      VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9,?10) ON CONFLICT(event_id) DO NOTHING`)
      .bind(input.eventId, kind, source, input.subject, input.operationId, state, input.refundMicros, input.originalMicros, JSON.stringify(receipt), now).run();
    const saved = await db.prepare('SELECT * FROM task77_signed_events WHERE event_id=?1').bind(input.eventId).first();
    if (saved && (saved.operation_id !== input.operationId || saved.buyer !== input.subject
      || saved.refund_micros !== input.refundMicros || saved.original_micros !== input.originalMicros)) {
      return { status: 409, body: { ok: false, error: 'CONFLICT' } };
    }
    return { status: 200, body: saved ? JSON.parse(saved.receipt_json) : receipt };
  };

  // Unconfirmed or unknown refund receipts never revoke rewards.
  if (input.state !== 'refunded' || input.confirmed !== true || input.refundMicros <= 0) {
    const receipt = { ok: true, version: 'invites.v1', eventId: input.eventId, outcome: 'ignored_unconfirmed', reconcileRequired: true };
    await emitAudit(db, {
      id: `t77a:unconf:${input.eventId}`,
      eventType: 'unconfirmed_refund_ignored',
      status: 'ignored',
      reason: `state_${input.state}`,
      meta: { event_id: input.eventId, confirmed: input.confirmed, refund_micros: input.refundMicros },
      createdAt: now,
    });
    return persistEvent('wallet_refund_unconfirmed', 'ignored', receipt);
  }

  // Partial refunds require reconciliation rather than unilateral full revocation.
  if (input.refundMicros < input.originalMicros) {
    const receipt = { ok: true, version: 'invites.v1', eventId: input.eventId, outcome: 'partial_refund_review', reconcileRequired: true };
    await emitAudit(db, {
      id: `t77a:partial:${input.eventId}`,
      eventType: 'partial_refund_review',
      status: 'review_required',
      reason: 'partial_wallet_refund',
      meta: { event_id: input.eventId, refund_micros: input.refundMicros, original_micros: input.originalMicros },
      createdAt: now,
    });
    return persistEvent('wallet_refund_partial', 'review_required', receipt);
  }

  const sale = await db.prepare('SELECT seq,state,month FROM task77_sales WHERE source=?1 AND buyer=?2')
    .bind(source, input.subject).first();
  if (!sale) {
    const receipt = { ok: true, version: 'invites.v1', eventId: input.eventId, outcome: 'not_found', reconcileRequired: false };
    return persistEvent('wallet_refund', 'not_found', receipt);
  }
  if (sale.state === 'reversed') {
    const receipt = { ok: true, version: 'invites.v1', eventId: input.eventId, outcome: 'already_reversed', saleSeq: sale.seq, state: 'reversed' };
    return persistEvent('wallet_refund', 'already_reversed', receipt);
  }

  await db.prepare(`UPDATE task77_sales
    SET state=CASE WHEN state='applied' THEN 'reversing' ELSE 'reversed' END, reversed=?1
    WHERE seq=?2 AND buyer=?3 AND state IN ('pending','applied','blocked')`)
    .bind(input.refundedAt, sale.seq, input.subject).run();
  await settleInvites(env);
  const after = await db.prepare('SELECT seq,state,month FROM task77_sales WHERE seq=?1').bind(sale.seq).first();
  const receipt = { ok: true, version: 'invites.v1', eventId: input.eventId, outcome: 'revoked', saleSeq: sale.seq, state: after?.state || 'reversed' };
  await emitAudit(db, {
    id: `t77a:wref:${input.eventId}`,
    eventType: 'wallet_refund_applied',
    saleSeq: sale.seq,
    month: after?.month || sale.month,
    status: after?.state || 'reversed',
    reason: 'signed_full_wallet_refund',
    meta: { event_id: input.eventId, source_ref: `invite:${sale.seq}` },
    createdAt: now,
  });
  return persistEvent('wallet_refund', 'applied', receipt);
}

export async function inviteEventRequest({ request, env }) {
  const url = new URL(request.url);
  if (url.pathname !== '/api/internal/ds-invites/v1') return null;
  const client = registration(env, url);
  const secret = env.DS_INVITE_EVENTS_SECRET;
  if (!client || client.issuer !== url.origin || client.origin !== env.AERIS_DS_SSO_ORIGIN
    || !opaque(secret)
    || [client.secret, env.DS_SHARED_WALLET_SECRET, env.DS_SHARED_STORAGE_SECRET, env.DS_ACCOUNT_ERASURE_SECRET, env.DS_OPERATIONS_SECRET].includes(secret)
    || request.method !== 'POST' || url.search || request.headers.has('Origin') || request.headers.has('Cookie')) {
    return reply({ ok: false, error: 'FORBIDDEN' }, 403);
  }
  let raw;
  try { raw = await boundedBody(request); } catch { return reply({ ok: false, error: 'INVALID' }, 400); }
  const nonce = await verifyBackchannel(request, { ...client, secret }, raw);
  if (!nonce) return reply({ ok: false, error: 'FORBIDDEN' }, 403);
  const db = env.WYJ_DB;
  try {
    if (!invitesEnabled(env)) return reply({ ok: false, error: 'UNAVAILABLE' }, 503);
    if (!await reserveNonce(db, nonce)) return reply({ ok: false, error: 'REPLAY' }, 409);
    const result = await handleSignedInviteEvent(db, env, JSON.parse(raw));
    return reply(result.body, result.status);
  } catch {
    return reply({ ok: false, error: 'UNAVAILABLE' }, 503);
  }
}

// Non-sensitive operational aggregates & audit events for Task74.
export async function readInviteOperations(db, { startIso, stopIso, limit = 50 } = {}) {
  const safeLimit = Math.min(200, Math.max(1, Number(limit) || 50));
  const counts = await db.prepare(`SELECT
    count(*) AS total_sales,
    count(*) FILTER(WHERE state='applied') AS applied,
    count(*) FILTER(WHERE state='pending') AS pending,
    count(*) FILTER(WHERE state='reversing') AS reversing,
    count(*) FILTER(WHERE state='reversed') AS reversed,
    count(*) FILTER(WHERE state='blocked') AS blocked
    FROM task77_sales
    WHERE (?1 IS NULL OR paid_at>=?1) AND (?2 IS NULL OR paid_at<?2)`)
    .bind(startIso ?? null, stopIso ?? null).first();
  let auditCounts = { cap_reached_events: 0, partial_refund_reviews: 0, unconfirmed_refunds: 0, abuse_flags: 0 };
  let events = [];
  try {
    auditCounts = await db.prepare(`SELECT
      count(*) FILTER(WHERE event_type='cap_reached') AS cap_reached_events,
      count(*) FILTER(WHERE event_type='partial_refund_review') AS partial_refund_reviews,
      count(*) FILTER(WHERE event_type='unconfirmed_refund_ignored') AS unconfirmed_refunds,
      count(*) FILTER(WHERE event_type='abuse_review_flagged') AS abuse_flags
      FROM task77_audit_events
      WHERE (?1 IS NULL OR created_at>=?1) AND (?2 IS NULL OR created_at<?2)`)
      .bind(startIso ?? null, stopIso ?? null).first() || auditCounts;
    const rows = await db.prepare(`SELECT id,event_type,sale_seq,month,role,status,reason,meta_json,created_at
      FROM task77_audit_events
      WHERE (?1 IS NULL OR created_at>=?1) AND (?2 IS NULL OR created_at<?2)
      ORDER BY created_at DESC, id DESC LIMIT ?3`)
      .bind(startIso ?? null, stopIso ?? null, safeLimit).all();
    events = (rows.results || []).map(r => ({
      id: r.id,
      event_type: r.event_type,
      sale_seq: r.sale_seq,
      month: r.month,
      role: r.role,
      status: r.status,
      reason: r.reason,
      meta: JSON.parse(r.meta_json || '{}'),
      created_at: r.created_at,
    }));
  } catch (error) {
    if (!String(error?.message || '').includes('no such table')) throw error;
  }
  return { ...counts, ...auditCounts, events };
}
