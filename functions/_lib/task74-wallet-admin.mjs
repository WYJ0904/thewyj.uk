import {
  Task74Error,
  appendTask74Audit,
  assertNotRootTarget,
  consumeConfirmationToken,
  isoNow,
  issueConfirmationToken,
  requireTask74StepUp,
  signedDsAdminControl,
} from './task74-common.mjs';
import { getEffectiveCommercialConfig } from './task74-config.mjs';
import { userById } from './task12-service.mjs';

const ID_RE = /^[A-Za-z0-9._:/-]{1,128}$/u;
const MAX_ADJUST_MICROS = 1_000_000_000_000;
const DAY_MS = 86_400_000;

export function parseGiftExpiryMs(raw) {
  if (raw === undefined || raw === null || raw === '') return { ok: true, value: null };
  if (typeof raw === 'number') {
    return Number.isSafeInteger(raw) && raw > 0 ? { ok: true, value: raw } : { ok: false };
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return { ok: true, value: null };
    if (/^\d{1,16}$/u.test(trimmed)) {
      const n = Number(trimmed);
      return Number.isSafeInteger(n) && n > 0 ? { ok: true, value: n } : { ok: false };
    }
    const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/u.exec(trimmed);
    if (dateOnly) {
      const [, y, m, d] = dateOnly;
      const ms = Date.UTC(Number(y), Number(m) - 1, Number(d), 23, 59, 59, 999);
      const check = new Date(ms);
      if (check.getUTCFullYear() !== Number(y) || check.getUTCMonth() !== Number(m) - 1 || check.getUTCDate() !== Number(d)) {
        return { ok: false };
      }
      return { ok: true, value: ms };
    }
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/u.test(trimmed)) {
      const ms = Date.parse(trimmed);
      return Number.isFinite(ms) && Number.isSafeInteger(ms) && ms > 0 ? { ok: true, value: ms } : { ok: false };
    }
  }
  return { ok: false };
}

async function resolveDefaultGiftExpiryDays(db) {
  try {
    const active = await getEffectiveCommercialConfig(db);
    const days = Number(active?.config?.recharge?.defaultGiftExpiryDays);
    if (Number.isSafeInteger(days) && days >= 1 && days <= 3650) return days;
  } catch {
    // Fall back to baseline 90 days.
  }
  return 90;
}

async function recordWalletOpEvent(db, actor, { operationId, eventType, state, detail = {}, requestId = '' }) {
  try {
    await db.prepare(`INSERT INTO task74_wallet_operation_events
      (id,operation_id,event_type,state,actor_user_id,actor_username,detail_json,request_id,created_at)
      VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9)`).bind(
      `t74woe_${crypto.randomUUID()}`, operationId, eventType, state,
      actor?.id || 'system', actor?.username || '', JSON.stringify(detail),
      String(requestId || ''), isoNow(),
    ).run();
  } catch {
    // Keep main flow resilient if event journal table is missing during staged rollout.
  }
}

export async function listWalletUsers(context, actor, { query = '', page = 1, limit = 25, transport = fetch } = {}) {
  const db = context.env.WYJ_DB;
  const offset = (page - 1) * limit;
  const q = String(query || '').trim();
  const like = q ? `%${q}%` : null;
  const [rows, totalRow, dsRes] = await Promise.all([
    db.prepare(`SELECT id,username,role,banned,deleted,registered_at AS registeredAt,last_login_at AS lastLoginAt
      FROM task12_users
      WHERE (?1 IS NULL OR id LIKE ?1 OR username_normalized LIKE lower(?1))
      ORDER BY registered_at DESC LIMIT ?2 OFFSET ?3`).bind(like, limit, offset).all(),
    db.prepare(`SELECT count(*) AS n FROM task12_users
      WHERE (?1 IS NULL OR id LIKE ?1 OR username_normalized LIKE lower(?1))`).bind(like).first(),
    signedDsAdminControl(context.env, 'aeris-admin-read-v1', {
      action: 'users_list', query: q, page: 1, limit: 100, actorSubject: actor.id, requestId: context.data?.requestId,
    }, { transport }),
  ]);
  const dsBySubject = new Map();
  if (dsRes.ok && Array.isArray(dsRes.users)) {
    for (const du of dsRes.users) {
      if (du.aerisSubject) dsBySubject.set(du.aerisSubject, du);
    }
  }
  return {
    page,
    limit,
    total: Number(totalRow?.n || 0),
    dsStatus: dsRes.ok ? 'available' : 'unavailable',
    users: rows.results.map(u => {
      const ds = dsBySubject.get(u.id) || null;
      const aerisEligible = !u.banned && !u.deleted;
      return {
        id: u.id,
        username: u.username,
        role: u.role,
        banned: Boolean(u.banned),
        deleted: Boolean(u.deleted),
        isRootOwner: u.role === 'super_admin',
        registeredAt: u.registeredAt,
        lastLoginAt: u.lastLoginAt,
        walletEligible: aerisEligible && (!ds || ds.status !== 'suspended'),
        walletInitialized: ds ? true : (dsRes.ok ? false : null),
        sharedSubjectStatus: u.deleted ? 'deleted'
          : u.banned ? 'suspended'
            : ds ? (ds.status === 'suspended' ? 'suspended' : (ds.status === 'pending' ? 'initialized' : 'active'))
              : (dsRes.ok ? 'missing' : 'unknown'),
        dsBalance: ds ? {
          paidMicros: ds.paidMicros ?? 0,
          giftMicros: ds.giftMicros ?? 0,
          reservedMicros: ds.reservedMicros ?? 0,
        } : null,
      };
    }),
  };
}

export async function getAdminWalletStatus(context, actor, targetUserId, { transport = fetch } = {}) {
  const db = context.env.WYJ_DB;
  if (!ID_RE.test(targetUserId)) {
    throw new Task74Error('invalid_request', '目标用户 ID 无效', 400);
  }
  const user = await userById(db, targetUserId);
  if (!user) throw new Task74Error('user_not_found', '用户不存在', 404);
  if (user.deleted) {
    return {
      targetUserId, walletEligible: false, walletInitialized: false,
      sharedSubjectStatus: 'deleted', errorCode: 'ACCOUNT_DELETED', dsStatus: 'skipped',
    };
  }
  if (user.banned) {
    return {
      targetUserId, walletEligible: false, walletInitialized: false,
      sharedSubjectStatus: 'suspended', errorCode: 'ACCOUNT_SUSPENDED', dsStatus: 'skipped',
    };
  }
  const dsRes = await signedDsAdminControl(context.env, 'aeris-admin-wallet-adjust-v1', {
    action: 'status', targetSubject: targetUserId, actorSubject: actor.id, requestId: context.data?.requestId,
  }, { transport });
  if (!dsRes.ok) {
    return {
      targetUserId, walletEligible: null, walletInitialized: null,
      sharedSubjectStatus: 'unavailable', errorCode: dsRes.error || 'DS_UNAVAILABLE', dsStatus: 'unavailable',
    };
  }
  return {
    targetUserId,
    dsStatus: 'available',
    walletEligible: Boolean(dsRes.walletEligible),
    walletInitialized: Boolean(dsRes.walletInitialized),
    hasDsAccount: Boolean(dsRes.hasDsAccount),
    sharedSubjectStatus: dsRes.sharedSubjectStatus,
    errorCode: dsRes.errorCode || null,
    userId: dsRes.userId || null,
    ownerId: dsRes.ownerId || null,
    flags: dsRes.flags || null,
    balance: dsRes.balance || null,
  };
}

export async function adminInitializeWallet(context, actor, payload, { transport = fetch } = {}) {
  const db = context.env.WYJ_DB;
  const targetUserId = String(payload.targetUserId || '');
  const reason = typeof payload.reason === 'string' && payload.reason.trim()
    ? payload.reason.trim().slice(0, 300) : '管理员受控初始化共享钱包';
  const requestId = String(context.data?.requestId || '');
  if (!ID_RE.test(targetUserId)) {
    throw new Task74Error('invalid_request', '目标用户 ID 无效', 400);
  }
  const user = await userById(db, targetUserId);
  if (!user) throw new Task74Error('user_not_found', '目标用户不存在', 404);
  if (user.deleted) {
    throw new Task74Error('account_deleted', '已注销用户禁止初始化钱包', 409, false, {
      walletEligible: false, walletInitialized: false, sharedSubjectStatus: 'deleted', errorCode: 'ACCOUNT_DELETED',
    });
  }
  if (user.banned) {
    throw new Task74Error('account_suspended', '已封禁用户禁止初始化钱包', 409, false, {
      walletEligible: false, walletInitialized: false, sharedSubjectStatus: 'suspended', errorCode: 'ACCOUNT_SUSPENDED',
    });
  }
  const dsRes = await signedDsAdminControl(context.env, 'aeris-admin-wallet-adjust-v1', {
    action: 'initialize', targetSubject: targetUserId, actorSubject: actor.id, requestId,
  }, { transport });
  if (!dsRes.ok) {
    await appendTask74Audit(db, actor, {
      domain: 'wallet', action: 'wallet_init', targetType: 'user', targetId: targetUserId,
      success: false, reason, payload: { error: dsRes.error, sharedSubjectStatus: dsRes.sharedSubjectStatus }, requestId,
    });
    throw new Task74Error(dsRes.error || 'wallet_init_failed', '共享钱包初始化失败', dsRes.status || 502, Boolean(dsRes.retryable), {
      walletInitialized: Boolean(dsRes.walletInitialized),
      walletEligible: Boolean(dsRes.walletEligible),
      sharedSubjectStatus: dsRes.sharedSubjectStatus || 'unavailable',
      errorCode: dsRes.error || 'DS_ERROR',
      flags: dsRes.flags || null,
    });
  }
  await appendTask74Audit(db, actor, {
    domain: 'wallet', action: 'wallet_init', targetType: 'user', targetId: targetUserId,
    reason, payload: { created: Boolean(dsRes.created), ownerId: dsRes.ownerId, sharedSubjectStatus: dsRes.sharedSubjectStatus }, requestId,
  });
  return {
    targetUserId,
    created: Boolean(dsRes.created),
    walletInitialized: Boolean(dsRes.walletInitialized),
    walletEligible: Boolean(dsRes.walletEligible),
    sharedSubjectStatus: dsRes.sharedSubjectStatus,
    errorCode: dsRes.errorCode || null,
    userId: dsRes.userId,
    ownerId: dsRes.ownerId,
    flags: dsRes.flags,
    balance: dsRes.balance,
  };
}

export async function getUnifiedWalletOverview(context, actor, { page = 1, limit = 25, transport = fetch } = {}) {
  const db = context.env.WYJ_DB;
  const [aerisOrders, aerisPending, aerisAdjustments, aerisPendingAdj, dsRes] = await Promise.all([
    db.prepare(`SELECT count(*) AS total,
        count(*) FILTER(WHERE status='user_paid') AS pendingReview,
        count(*) FILTER(WHERE status='approved') AS approved
      FROM task13_payment_orders`).first(),
    db.prepare("SELECT count(*) AS n FROM task67_operations WHERE state='pending'").first(),
    db.prepare(`SELECT id,operation_id AS operationId,target_user_id AS targetUserId,product,
        fund_type AS fundType,direction,amount_micros AS amountMicros,currency,
        gift_expires_at AS giftExpiresAt,source_ref AS sourceRef,source_posting_id AS sourcePostingId,
        reason,actor_username AS actorUsername,state,ds_posting_id AS dsPostingId,
        error_code AS errorCode,created_at AS createdAt,updated_at AS updatedAt
      FROM task74_wallet_adjustments ORDER BY created_at DESC LIMIT ?1 OFFSET ?2`).bind(limit, (page - 1) * limit).all(),
    db.prepare("SELECT count(*) AS n FROM task74_wallet_adjustments WHERE state IN ('pending','reconcile_required')").first(),
    signedDsAdminControl(context.env, 'aeris-admin-read-v1', {
      action: 'wallet_overview', page, limit, actorSubject: actor.id, requestId: context.data?.requestId,
    }, { transport }),
  ]);
  return {
    aeris: {
      orders: aerisOrders || { total: 0, pendingReview: 0, approved: 0 },
      pendingMembershipOps: Number(aerisPending?.n || 0),
      pendingAdjustments: Number(aerisPendingAdj?.n || 0),
    },
    ds: dsRes.ok ? dsRes : null,
    dsStatus: dsRes.ok ? 'available' : 'unavailable',
    adjustments: aerisAdjustments.results,
  };
}

export async function listUnifiedOrders(context, actor, { product = 'all', page = 1, limit = 25, transport = fetch } = {}) {
  const db = context.env.WYJ_DB;
  const offset = (page - 1) * limit;
  const [aerisOrders, aerisRefunds, dsOrders] = await Promise.all([
    product === 'ds' ? Promise.resolve({ results: [] }) : db.prepare(`
      SELECT id,user_id AS userId,plan_code AS planCode,status,amount_cents AS amountCents,
        requested_at AS requestedAt,handled_at AS reviewedAt
      FROM task13_payment_orders ORDER BY requested_at DESC LIMIT ?1 OFFSET ?2`).bind(limit, offset).all(),
    product === 'ds' ? Promise.resolve({ results: [] }) : db.prepare(`
      SELECT id,payment_order_id AS orderId,user_id AS userId,refund_amount_cents AS amountCents,refunded_at AS createdAt
      FROM task32_membership_refunds ORDER BY refunded_at DESC LIMIT ?1 OFFSET ?2`).bind(limit, offset).all(),
    product === 'aeris' ? Promise.resolve(null) : signedDsAdminControl(context.env, 'aeris-admin-read-v1', {
      action: 'wallet_orders', page, limit, actorSubject: actor.id, requestId: context.data?.requestId,
    }, { transport }),
  ]);
  return {
    page,
    limit,
    aerisOrders: aerisOrders.results,
    aerisRefunds: aerisRefunds.results,
    dsOrders: dsOrders?.ok ? dsOrders.orders : null,
    dsStatus: product === 'aeris' ? 'skipped' : (dsOrders?.ok ? 'available' : 'unavailable'),
  };
}

export async function listUnifiedLedger(context, actor, { page = 1, limit = 25, subject = '', transport = fetch } = {}) {
  const dsRes = await signedDsAdminControl(context.env, 'aeris-admin-read-v1', {
    action: 'wallet_ledger',
    page,
    limit,
    targetSubject: subject || undefined,
    actorSubject: actor.id,
    requestId: context.data?.requestId,
  }, { transport });
  return {
    page,
    limit,
    subject: subject || null,
    entries: dsRes.ok ? (dsRes.entries || []) : null,
    dsStatus: dsRes.ok ? 'available' : 'unavailable',
  };
}

export async function getUnifiedReconciliation(context, actor, { transport = fetch } = {}) {
  const db = context.env.WYJ_DB;
  const [aerisPendingUsage, aerisPendingOps, aerisPendingAdjustments, dsRec] = await Promise.all([
    db.prepare(`SELECT operation_id AS operationId,subject,product,state,maximum,updated_at AS updatedAt
      FROM task69_usage WHERE state IN ('reserving','dispatching','unknown','review')
      ORDER BY updated_at ASC LIMIT 50`).all(),
    db.prepare(`SELECT id,user_id AS userId,kind,plan,amount,state,created,updated
      FROM task67_operations WHERE state='pending' ORDER BY created ASC LIMIT 50`).all(),
    db.prepare(`SELECT id,operation_id AS operationId,target_user_id AS targetUserId,product,fund_type AS fundType,
        direction,amount_micros AS amountMicros,currency,gift_expires_at AS giftExpiresAt,state,
        error_code AS errorCode,actor_username AS actorUsername,created_at AS createdAt,updated_at AS updatedAt
      FROM task74_wallet_adjustments WHERE state IN ('pending','reconcile_required')
      ORDER BY updated_at ASC LIMIT 50`).all(),
    signedDsAdminControl(context.env, 'aeris-admin-read-v1', {
      action: 'wallet_reconciliation', actorSubject: actor.id, requestId: context.data?.requestId,
    }, { transport }),
  ]);
  return {
    aerisPendingUsage: aerisPendingUsage.results,
    aerisPendingMembershipOps: aerisPendingOps.results,
    aerisPendingAdjustments: aerisPendingAdjustments.results,
    ds: dsRec.ok ? { unknownHolds: dsRec.unknownHolds, mismatches: dsRec.mismatches } : null,
    dsStatus: dsRec.ok ? 'available' : 'unavailable',
  };
}

export async function resolveReconciliationItem(context, actor, payload, { transport = fetch } = {}) {
  const holdId = String(payload.holdId || '');
  const resolution = String(payload.resolution || '');
  const evidenceDigest = String(payload.evidenceDigest || '');
  if (!ID_RE.test(holdId) || resolution !== 'release_no_charge' || !/^[0-9a-f]{64}$/u.test(evidenceDigest)) {
    throw new Task74Error('invalid_request', '对账处理参数无效', 400);
  }
  await requireTask74StepUp(context, actor, payload.grant, `reconcile:${holdId}`);
  const res = await signedDsAdminControl(context.env, 'aeris-admin-write-v1', {
    action: 'reconciliation_resolve', holdId, resolution, evidenceDigest,
    actorSubject: actor.id, requestId: context.data?.requestId,
  }, { transport });
  if (!res.ok) throw new Task74Error(res.error || 'ds_error', 'DS 对账处理失败', res.status || 502);
  await appendTask74Audit(context.env.WYJ_DB, actor, {
    domain: 'wallet', action: 'reconciliation_resolve', targetType: 'wallet_hold', targetId: holdId,
    reason: payload.reason || '人工核实供应商未扣费释放', payload: { resolution, evidenceDigest },
    requestId: context.data?.requestId,
  });
  return res;
}

export async function reviewDsRechargeOrder(context, actor, payload, { transport = fetch } = {}) {
  const orderId = String(payload.orderId || '');
  const decision = String(payload.decision || '');
  const note = String(payload.note || '').trim();
  if (!ID_RE.test(orderId) || !['resolve_dispute', 'refund_required', 'cancel'].includes(decision) || note.length < 3) {
    throw new Task74Error('invalid_request', '充值审核参数无效', 400);
  }
  await requireTask74StepUp(context, actor, payload.grant, `recharge_review:${orderId}`);
  const res = await signedDsAdminControl(context.env, 'aeris-admin-write-v1', {
    action: 'recharge_review', orderId, decision, note,
    actorSubject: actor.id, requestId: context.data?.requestId,
  }, { transport });
  if (!res.ok) throw new Task74Error(res.error || 'ds_error', 'DS 充值订单审核失败', res.status || 502);
  await appendTask74Audit(context.env.WYJ_DB, actor, {
    domain: 'wallet', action: 'recharge_review', targetType: 'ds_recharge_order', targetId: orderId,
    reason: note, payload: { decision }, requestId: context.data?.requestId,
  });
  return res;
}

export async function listPendingWalletAdjustments(db, { page = 1, limit = 50 } = {}) {
  const offset = (page - 1) * limit;
  const { results } = await db.prepare(`
    SELECT id,operation_id AS operationId,target_user_id AS targetUserId,product,
      fund_type AS fundType,direction,amount_micros AS amountMicros,currency,
      gift_expires_at AS giftExpiresAt,source_ref AS sourceRef,source_posting_id AS sourcePostingId,
      reason,actor_user_id AS actorUserId,actor_username AS actorUsername,state,
      ds_posting_id AS dsPostingId,error_code AS errorCode,created_at AS createdAt,updated_at AS updatedAt
    FROM task74_wallet_adjustments
    WHERE state IN ('pending','reconcile_required')
    ORDER BY updated_at DESC LIMIT ?1 OFFSET ?2`).bind(limit, offset).all();
  return { page, limit, pending: results };
}

export async function getWalletAdjustmentStatus(context, actor, operationId, { transport = fetch } = {}) {
  const db = context.env.WYJ_DB;
  if (!ID_RE.test(operationId)) {
    throw new Task74Error('invalid_request', '操作号无效', 400);
  }
  const local = await db.prepare('SELECT * FROM task74_wallet_adjustments WHERE operation_id=?1 OR id=?1')
    .bind(operationId).first();
  const lookupOpId = local?.operation_id || operationId;
  const [dsRes, eventsRes] = await Promise.all([
    signedDsAdminControl(context.env, 'aeris-admin-wallet-adjust-v1', {
      action: 'lookup', operationId: lookupOpId, actorSubject: actor.id, requestId: context.data?.requestId,
    }, { transport }),
    db.prepare(`SELECT id,event_type AS eventType,state,actor_user_id AS actorUserId,
        actor_username AS actorUsername,detail_json AS detailJson,created_at AS createdAt
      FROM task74_wallet_operation_events WHERE operation_id=?1 ORDER BY created_at DESC LIMIT 50`)
      .bind(lookupOpId).all().catch(() => ({ results: [] })),
  ]);
  await recordWalletOpEvent(db, actor, {
    operationId: lookupOpId,
    eventType: 'lookup',
    state: dsRes.ok ? (dsRes.found ? 'posted' : (local?.state || 'not_found')) : (local?.state || 'unknown'),
    detail: { dsOk: Boolean(dsRes.ok), dsFound: Boolean(dsRes.found) },
    requestId: context.data?.requestId,
  });

  if (!local && (!dsRes.ok || !dsRes.found)) {
    if (!dsRes.ok) {
      return {
        operationId: lookupOpId,
        found: false,
        state: 'unknown',
        resolutionStatus: 'unknown_ds_unavailable',
        dsStatus: 'unavailable',
        local: null,
        ds: null,
        canReconcile: false,
        canReplay: false,
        events: eventsRes.results.map(e => ({ ...e, detail: JSON.parse(e.detailJson || '{}') })),
      };
    }
    throw new Task74Error('adjustment_not_found', '未找到该操作号对应的调账记录', 404);
  }

  let resolutionStatus = 'unknown_ds_unavailable';
  if (local?.state === 'posted') resolutionStatus = 'posted';
  else if (dsRes.ok && dsRes.found) resolutionStatus = 'ds_committed_receipt_missing';
  else if (dsRes.ok && !dsRes.found) resolutionStatus = local?.state === 'failed' ? 'failed' : 'not_found_on_ds';

  return {
    operationId: lookupOpId,
    found: true,
    state: local?.state || (dsRes.found ? 'ds_only_posted' : 'unknown'),
    resolutionStatus,
    dsStatus: dsRes.ok ? 'available' : 'unavailable',
    canReconcile: Boolean(dsRes.ok && dsRes.found && local?.state !== 'posted'),
    canReplay: Boolean(dsRes.ok && !dsRes.found && local && ['pending', 'reconcile_required'].includes(local.state)),
    local: local ? {
      id: local.id,
      operationId: local.operation_id,
      targetUserId: local.target_user_id,
      product: local.product,
      fundType: local.fund_type,
      direction: local.direction,
      amountMicros: local.amount_micros,
      currency: local.currency,
      giftExpiresAt: local.gift_expires_at,
      sourceRef: local.source_ref,
      sourcePostingId: local.source_posting_id,
      reason: local.reason,
      actorUserId: local.actor_user_id,
      actorUsername: local.actor_username,
      state: local.state,
      dsPostingId: local.ds_posting_id,
      receipt: JSON.parse(local.ds_receipt_json || '{}'),
      errorCode: local.error_code,
      createdAt: local.created_at,
      updatedAt: local.updated_at,
    } : null,
    ds: dsRes.ok ? (dsRes.found ? dsRes : { found: false }) : null,
    events: eventsRes.results.map(e => ({ ...e, detail: JSON.parse(e.detailJson || '{}') })),
  };
}

export async function reconcileWalletAdjustment(context, actor, operationId, payload = {}, { transport = fetch } = {}) {
  const db = context.env.WYJ_DB;
  if (!ID_RE.test(operationId)) throw new Task74Error('invalid_request', '操作号无效', 400);
  const requestId = String(context.data?.requestId || '');
  const local = await db.prepare('SELECT * FROM task74_wallet_adjustments WHERE operation_id=?1 OR id=?1')
    .bind(operationId).first();
  if (!local) throw new Task74Error('adjustment_not_found', '本地未找到该调账记录', 404);
  if (local.state === 'posted') {
    return {
      recovered: false, duplicate: true, id: local.id, operationId: local.operation_id,
      state: 'posted', dsPostingId: local.ds_posting_id, receipt: JSON.parse(local.ds_receipt_json || '{}'),
    };
  }

  // Always check DS authoritative state FIRST — never double-post.
  const lookup = await signedDsAdminControl(context.env, 'aeris-admin-wallet-adjust-v1', {
    action: 'lookup', operationId: local.operation_id, actorSubject: actor.id, requestId,
  }, { transport });
  if (!lookup.ok) {
    await recordWalletOpEvent(db, actor, {
      operationId: local.operation_id, eventType: 'lookup', state: 'reconcile_required',
      detail: { error: lookup.error || 'UNAVAILABLE' }, requestId,
    });
    throw new Task74Error('ds_unavailable', 'DS 账本暂不可达，结果仍未决，请勿换号重发', 502, true);
  }

  if (lookup.found) {
    await db.prepare(`UPDATE task74_wallet_adjustments
      SET state='posted',ds_posting_id=?2,ds_receipt_json=?3,error_code='',updated_at=?4
      WHERE id=?1 AND state<>'posted'`)
      .bind(local.id, String(lookup.postingId || ''), JSON.stringify(lookup), isoNow()).run();
    await recordWalletOpEvent(db, actor, {
      operationId: local.operation_id, eventType: 'reconciled_posted', state: 'posted',
      detail: { postingId: lookup.postingId }, requestId,
    });
    await appendTask74Audit(db, actor, {
      domain: 'wallet', action: 'manual_adjust_recovered', targetType: 'wallet_adjustment', targetId: local.id,
      reason: '从 DS 权威账本找回已入账回执', payload: { operationId: local.operation_id, dsPostingId: lookup.postingId }, requestId,
    });
    return {
      recovered: true, replayed: false, id: local.id, operationId: local.operation_id,
      state: 'posted', dsPostingId: lookup.postingId, receipt: lookup,
    };
  }

  if (payload.replay !== true) {
    return {
      recovered: false, replayed: false, id: local.id, operationId: local.operation_id,
      state: local.state, resolutionStatus: 'not_found_on_ds', canReplay: ['pending', 'reconcile_required'].includes(local.state),
    };
  }

  if (!['pending', 'reconcile_required'].includes(local.state)) {
    throw new Task74Error('adjustment_not_replayable', '仅 pending 或 reconcile_required 状态允许受控重放', 409);
  }

  await requireTask74StepUp(context, actor, payload.grant, `wallet_replay:${local.operation_id}`);
  await recordWalletOpEvent(db, actor, {
    operationId: local.operation_id, eventType: 'replay_attempt', state: local.state,
    detail: { direction: local.direction }, requestId,
  });

  // Replay using the EXACT ORIGINAL stored parameters (never recompute expiry or mutate fields).
  const isReversal = local.direction === 'reversal';
  const dsReq = isReversal
    ? {
        action: 'reverse',
        operationId: local.operation_id,
        sourcePostingId: local.source_posting_id,
        reason: local.reason,
        actorSubject: local.actor_user_id,
        actorUsername: local.actor_username || local.actor_user_id,
        actorRole: 'admin',
        stepupVerifiedAt: local.created_at,
        requestId,
      }
    : {
        action: 'execute',
        operationId: local.operation_id,
        targetSubject: local.target_user_id,
        product: local.product,
        fundType: local.fund_type,
        direction: local.direction,
        amountMicros: local.amount_micros,
        currency: local.currency,
        giftExpiresAt: local.gift_expires_at,
        sourceRef: local.source_ref,
        reason: local.reason,
        actorSubject: local.actor_user_id,
        actorUsername: local.actor_username || local.actor_user_id,
        actorRole: 'admin',
        stepupVerifiedAt: local.created_at,
        requestId,
      };
  const dsRes = await signedDsAdminControl(context.env, 'aeris-admin-wallet-adjust-v1', dsReq, { transport });
  if (!dsRes.ok) {
    const nextState = dsRes.retryable ? 'reconcile_required' : 'failed';
    await db.prepare(`UPDATE task74_wallet_adjustments
      SET state=?2,error_code=?3,updated_at=?4 WHERE id=?1 AND state<>'posted'`)
      .bind(local.id, nextState, String(dsRes.error || 'DS_ERROR'), isoNow()).run();
    await recordWalletOpEvent(db, actor, {
      operationId: local.operation_id, eventType: nextState === 'reconcile_required' ? 'reconcile_required' : 'failed',
      state: nextState, detail: { error: dsRes.error || 'DS_ERROR', replay: true }, requestId,
    });
    throw new Task74Error(
      dsRes.error || 'replay_failed',
      nextState === 'reconcile_required' ? '重放结果未知，请稍后继续查询原操作号' : '重放被 DS 账本拒绝',
      dsRes.status || (nextState === 'reconcile_required' ? 502 : 409),
      nextState === 'reconcile_required',
    );
  }

  await db.prepare(`UPDATE task74_wallet_adjustments
    SET state='posted',ds_posting_id=?2,ds_receipt_json=?3,error_code='',updated_at=?4
    WHERE id=?1 AND state<>'posted'`)
    .bind(local.id, String(dsRes.postingId || ''), JSON.stringify(dsRes), isoNow()).run();
  await recordWalletOpEvent(db, actor, {
    operationId: local.operation_id, eventType: isReversal ? 'reversal_posted' : 'posted',
    state: 'posted', detail: { postingId: dsRes.postingId, replay: true }, requestId,
  });
  await appendTask74Audit(db, actor, {
    domain: 'wallet', action: isReversal ? 'manual_reverse_replayed' : 'manual_adjust_replayed',
    targetType: 'wallet_adjustment', targetId: local.id, reason: local.reason,
    payload: { operationId: local.operation_id, dsPostingId: dsRes.postingId }, requestId,
  });
  return {
    recovered: false, replayed: true, duplicate: Boolean(dsRes.duplicate),
    id: local.id, operationId: local.operation_id, state: 'posted',
    dsPostingId: dsRes.postingId, receipt: dsRes,
  };
}

export async function previewWalletAdjustment(context, actor, payload, { transport = fetch } = {}) {
  const db = context.env.WYJ_DB;
  const targetUserId = String(payload.targetUserId || '');
  const product = String(payload.product || 'shared');
  const fundType = String(payload.fundType || '');
  const direction = String(payload.direction || '');
  const amountMicros = Number(payload.amountMicros);
  const currency = String(payload.currency || 'CNY');
  const reason = typeof payload.reason === 'string' ? payload.reason.trim() : '';
  const sourceRef = typeof payload.sourceRef === 'string' ? payload.sourceRef.trim().slice(0, 160) : '';
  const parsedExpiry = parseGiftExpiryMs(payload.giftExpiresAt);

  if (!ID_RE.test(targetUserId) || !['aeris', 'ds', 'shared'].includes(product)
    || !['paid', 'gift'].includes(fundType) || !['credit', 'debit'].includes(direction)
    || currency !== 'CNY' || !Number.isSafeInteger(amountMicros) || amountMicros <= 0 || amountMicros > MAX_ADJUST_MICROS
    || reason.length < 5 || reason.length > 500) {
    throw new Task74Error('invalid_adjustment', '调账参数无效：金额须为正整数微元且理由至少 5 字', 400);
  }
  if (!parsedExpiry.ok) {
    throw new Task74Error('invalid_gift_expiry', '赠额到期时间格式无效（支持 ISO 8601 字符串、YYYY-MM-DD 或毫秒整数）', 400);
  }

  const nowMs = Date.now();
  let giftExpiresAt = null;
  if (fundType === 'gift' && direction === 'credit') {
    if (parsedExpiry.value !== null) {
      giftExpiresAt = parsedExpiry.value;
    } else {
      // Fix the concrete expiry timestamp NOW at preview time so retries never drift.
      const defaultDays = await resolveDefaultGiftExpiryDays(db);
      giftExpiresAt = nowMs + defaultDays * DAY_MS;
    }
    if (!Number.isSafeInteger(giftExpiresAt) || giftExpiresAt < nowMs + DAY_MS || giftExpiresAt > nowMs + 3650 * DAY_MS) {
      throw new Task74Error('invalid_gift_expiry', '赠额到期日须在未来 1 天至 10 年之间', 400);
    }
  } else if (parsedExpiry.value !== null) {
    throw new Task74Error('invalid_gift_expiry', '仅赠额发放允许指定到期时间', 400);
  }

  if (targetUserId === actor.id) {
    throw new Task74Error('self_adjustment_denied', '禁止管理员为本人调账', 403);
  }
  const targetUser = await assertNotRootTarget(db, targetUserId, '人工调账');
  if (targetUser?.deleted) {
    throw new Task74Error('account_deleted', '已注销用户禁止调账', 409, false, { sharedSubjectStatus: 'deleted', walletEligible: false });
  }
  if (targetUser?.banned) {
    throw new Task74Error('account_suspended', '已封禁用户禁止调账', 409, false, { sharedSubjectStatus: 'suspended', walletEligible: false });
  }

  const dsPreview = await signedDsAdminControl(context.env, 'aeris-admin-wallet-adjust-v1', {
    action: 'preview', targetSubject: targetUserId, fundType, direction, amountMicros,
    giftExpiresAt, initializeIfMissing: payload.initializeIfMissing === true,
    actorSubject: actor.id, requestId: context.data?.requestId,
  }, { transport });
  if (!dsPreview.ok) {
    const canInit = dsPreview.error === 'TARGET_NOT_FOUND' && dsPreview.walletInitialized === false && dsPreview.walletEligible === true;
    throw new Task74Error(
      canInit ? 'wallet_not_initialized' : (dsPreview.error || 'ds_unavailable'),
      canInit ? '目标用户尚未初始化共享钱包，请先执行初始化' : 'DS 账本预检失败',
      dsPreview.status || 502,
      Boolean(dsPreview.retryable),
      {
        walletInitialized: dsPreview.walletInitialized,
        walletEligible: dsPreview.walletEligible,
        sharedSubjectStatus: dsPreview.sharedSubjectStatus,
        canInitialize: canInit,
      },
    );
  }
  const effectiveGiftExpiry = dsPreview.giftExpiresAt ?? giftExpiresAt;
  const preview = {
    targetUserId, product, fundType, direction, amountMicros, currency,
    giftExpiresAt: effectiveGiftExpiry,
    giftExpiresAtIso: effectiveGiftExpiry ? new Date(effectiveGiftExpiry).toISOString() : null,
    sourceRef, reason,
    eligible: dsPreview.eligible,
    errorCode: dsPreview.errorCode,
    balanceBefore: dsPreview.balanceBefore,
    projectedAfter: dsPreview.projectedAfter,
    giftLots: dsPreview.giftLots,
    activeHolds: dsPreview.activeHolds,
  };
  const confirmation = await issueConfirmationToken(context, actor, 'wallet_adjust', {
    targetUserId, product, fundType, direction, amountMicros, currency,
    giftExpiresAt: effectiveGiftExpiry, sourceRef, reason,
  }, preview);
  return { preview, ...confirmation };
}

function adjustmentMatchesOriginal(existing, params, actorId) {
  return existing.target_user_id === params.targetUserId
    && existing.actor_user_id === actorId
    && existing.product === params.product
    && existing.fund_type === params.fundType
    && existing.direction === params.direction
    && Number(existing.amount_micros) === params.amountMicros
    && existing.currency === params.currency
    && (existing.gift_expires_at === null ? params.giftExpiresAt === null : Number(existing.gift_expires_at) === params.giftExpiresAt)
    && String(existing.source_ref || '') === params.sourceRef
    && String(existing.reason || '') === params.reason;
}

export async function executeWalletAdjustment(context, actor, payload, { transport = fetch } = {}) {
  const db = context.env.WYJ_DB;
  const operationId = String(payload.operationId || '');
  const targetUserId = String(payload.targetUserId || '');
  const product = String(payload.product || 'shared');
  const fundType = String(payload.fundType || '');
  const direction = String(payload.direction || '');
  const amountMicros = Number(payload.amountMicros);
  const currency = String(payload.currency || 'CNY');
  const reason = typeof payload.reason === 'string' ? payload.reason.trim() : '';
  const sourceRef = typeof payload.sourceRef === 'string' ? payload.sourceRef.trim().slice(0, 160) : '';
  const parsedExpiry = parseGiftExpiryMs(payload.giftExpiresAt);

  if (!ID_RE.test(operationId) || !ID_RE.test(targetUserId) || !['aeris', 'ds', 'shared'].includes(product)
    || !['paid', 'gift'].includes(fundType) || !['credit', 'debit'].includes(direction)
    || currency !== 'CNY' || !Number.isSafeInteger(amountMicros) || amountMicros <= 0 || amountMicros > MAX_ADJUST_MICROS
    || reason.length < 5 || reason.length > 500) {
    throw new Task74Error('invalid_adjustment', '调账参数无效', 400);
  }
  if (!parsedExpiry.ok) {
    throw new Task74Error('invalid_gift_expiry', '赠额到期时间格式无效', 400);
  }
  if (targetUserId === actor.id) {
    throw new Task74Error('self_adjustment_denied', '禁止管理员为本人调账', 403);
  }
  await assertNotRootTarget(db, targetUserId, '人工调账');

  // Strict full-field idempotent replay BEFORE checking confirmation token or computing default expiry.
  const existing = await db.prepare('SELECT * FROM task74_wallet_adjustments WHERE operation_id=?1')
    .bind(operationId).first();
  if (existing) {
    const compareExpiry = parsedExpiry.value === null && existing.fund_type === 'gift' && existing.direction === 'credit'
      ? (existing.gift_expires_at === null ? null : Number(existing.gift_expires_at))
      : parsedExpiry.value;
    const matches = adjustmentMatchesOriginal(existing, {
      targetUserId, product, fundType, direction, amountMicros, currency,
      giftExpiresAt: compareExpiry, sourceRef, reason,
    }, actor.id);
    if (!matches) {
      throw new Task74Error('adjustment_conflict', '同一幂等操作号参数不一致（主体/操作者/产品/资金类型/方向/金额/币种/有效期/理由/来源凭据）', 409);
    }
    if (existing.state === 'posted') {
      return {
        duplicate: true,
        id: existing.id,
        operationId,
        state: existing.state,
        giftExpiresAt: existing.gift_expires_at,
        dsPostingId: existing.ds_posting_id,
        receipt: JSON.parse(existing.ds_receipt_json || '{}'),
      };
    }
    if (existing.state === 'failed') {
      throw new Task74Error(existing.error_code || 'adjustment_failed', '原操作号已失败，请勿复用', 409);
    }
    // For pending/reconcile_required exact retry: recover via DS lookup/replay using original stored giftExpiresAt!
    return reconcileWalletAdjustment(context, actor, operationId, { replay: true, grant: payload.grant }, { transport });
  }

  let giftExpiresAt = null;
  const nowMs = Date.now();
  if (fundType === 'gift' && direction === 'credit') {
    if (parsedExpiry.value !== null) {
      giftExpiresAt = parsedExpiry.value;
    } else {
      const defaultDays = await resolveDefaultGiftExpiryDays(db);
      giftExpiresAt = nowMs + defaultDays * DAY_MS;
    }
    if (!Number.isSafeInteger(giftExpiresAt) || giftExpiresAt < nowMs + DAY_MS || giftExpiresAt > nowMs + 3650 * DAY_MS) {
      throw new Task74Error('invalid_gift_expiry', '赠额到期日须在未来 1 天至 10 年之间', 400);
    }
  } else if (parsedExpiry.value !== null) {
    throw new Task74Error('invalid_gift_expiry', '仅赠额发放允许指定到期时间', 400);
  }

  await consumeConfirmationToken(context, actor, 'wallet_adjust', {
    targetUserId, product, fundType, direction, amountMicros, currency, giftExpiresAt, sourceRef, reason,
  }, payload.confirmationToken, payload.confirm);

  const stepupScope = `wallet_adjust:${operationId}`;
  await requireTask74StepUp(context, actor, payload.grant, stepupScope);

  const now = isoNow();
  const id = `t74adj_${crypto.randomUUID()}`;
  const requestId = String(context.data?.requestId || '');
  await db.prepare(`INSERT INTO task74_wallet_adjustments
    (id,operation_id,target_user_id,product,fund_type,direction,amount_micros,currency,
     gift_expires_at,source_ref,source_posting_id,reason,actor_user_id,actor_username,
     stepup_scope,state,request_id,created_at,updated_at)
    VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,'',?11,?12,?13,?14,'pending',?15,?16,?16)`).bind(
    id, operationId, targetUserId, product, fundType, direction, amountMicros, currency,
    giftExpiresAt, sourceRef, reason, actor.id, actor.username || '', stepupScope, requestId, now,
  ).run();
  await recordWalletOpEvent(db, actor, {
    operationId, eventType: 'execute_attempt', state: 'pending',
    detail: { targetUserId, product, fundType, direction, amountMicros, giftExpiresAt }, requestId,
  });

  const dsRes = await signedDsAdminControl(context.env, 'aeris-admin-wallet-adjust-v1', {
    action: 'execute',
    operationId,
    targetSubject: targetUserId,
    product,
    fundType,
    direction,
    amountMicros,
    currency,
    giftExpiresAt,
    sourceRef,
    reason,
    actorSubject: actor.id,
    actorUsername: actor.username || '',
    actorRole: actor.role === 'super_admin' ? 'super_admin' : 'admin',
    stepupVerifiedAt: now,
    requestId,
  }, { transport });

  if (!dsRes.ok) {
    const nextState = dsRes.retryable ? 'reconcile_required' : 'failed';
    await db.prepare(`UPDATE task74_wallet_adjustments
      SET state=?2,error_code=?3,updated_at=?4 WHERE id=?1 AND state<>'posted'`)
      .bind(id, nextState, String(dsRes.error || 'DS_ERROR'), isoNow()).run();
    await recordWalletOpEvent(db, actor, {
      operationId, eventType: nextState === 'reconcile_required' ? 'reconcile_required' : 'failed',
      state: nextState, detail: { error: dsRes.error || 'DS_ERROR' }, requestId,
    });
    await appendTask74Audit(db, actor, {
      domain: 'wallet', action: 'manual_adjust', targetType: 'wallet_adjustment', targetId: id,
      success: false, reason, payload: { operationId, targetUserId, fundType, direction, amountMicros, error: dsRes.error }, requestId,
    });
    throw new Task74Error(
      dsRes.error || 'adjustment_failed',
      nextState === 'reconcile_required' ? 'DS 账本回执超时，请勿换号重发，须通过原操作号对账' : '人工调账被 DS 账本拒绝',
      dsRes.status || (nextState === 'reconcile_required' ? 502 : 409),
      nextState === 'reconcile_required',
    );
  }

  await db.prepare(`UPDATE task74_wallet_adjustments
    SET state='posted',ds_posting_id=?2,ds_receipt_json=?3,error_code='',updated_at=?4
    WHERE id=?1 AND state<>'posted'`).bind(id, String(dsRes.postingId || ''), JSON.stringify(dsRes), isoNow()).run();
  await recordWalletOpEvent(db, actor, {
    operationId, eventType: 'posted', state: 'posted',
    detail: { postingId: dsRes.postingId, duplicate: Boolean(dsRes.duplicate) }, requestId,
  });
  await appendTask74Audit(db, actor, {
    domain: 'wallet', action: 'manual_adjust', targetType: 'wallet_adjustment', targetId: id,
    reason, payload: { operationId, targetUserId, fundType, direction, amountMicros, giftExpiresAt, dsPostingId: dsRes.postingId }, requestId,
  });
  return { duplicate: Boolean(dsRes.duplicate), id, operationId, state: 'posted', giftExpiresAt, dsPostingId: dsRes.postingId, receipt: dsRes };
}

export async function reverseWalletAdjustment(context, actor, adjustmentId, payload, { transport = fetch } = {}) {
  const db = context.env.WYJ_DB;
  const operationId = String(payload.operationId || '');
  const reason = typeof payload.reason === 'string' ? payload.reason.trim() : '';
  if (!ID_RE.test(operationId) || reason.length < 5 || reason.length > 500) {
    throw new Task74Error('invalid_reversal', '冲销操作号或理由无效（理由至少5字）', 400);
  }
  const source = await db.prepare('SELECT * FROM task74_wallet_adjustments WHERE id=?1 OR operation_id=?1')
    .bind(adjustmentId).first();
  if (!source) throw new Task74Error('adjustment_not_found', '原调账记录不存在', 404);
  if (source.state !== 'posted' || !source.ds_posting_id) {
    throw new Task74Error('adjustment_not_reversible', '仅已入账的调账记录可生成冲销分录', 409);
  }
  if (source.direction === 'reversal') {
    throw new Task74Error('adjustment_not_reversible', '禁止对冲销分录再次执行冲销', 409);
  }
  if (source.target_user_id === actor.id) {
    throw new Task74Error('self_adjustment_denied', '禁止管理员对本人账户执行冲销', 403);
  }
  await assertNotRootTarget(db, source.target_user_id, '人工调账冲销');

  const existing = await db.prepare('SELECT * FROM task74_wallet_adjustments WHERE operation_id=?1')
    .bind(operationId).first();
  if (existing) {
    if (existing.direction !== 'reversal' || existing.source_posting_id !== source.ds_posting_id
      || existing.actor_user_id !== actor.id || existing.reason !== reason) {
      throw new Task74Error('adjustment_conflict', '同一冲销操作号参数不一致', 409);
    }
    if (existing.state === 'posted') {
      return {
        duplicate: true, id: existing.id, operationId, sourceAdjustmentId: source.id,
        state: 'posted', dsPostingId: existing.ds_posting_id, receipt: JSON.parse(existing.ds_receipt_json || '{}'),
      };
    }
    return reconcileWalletAdjustment(context, actor, operationId, { replay: true, grant: payload.grant }, { transport });
  }

  const alreadyReversed = await db.prepare(
    "SELECT id,operation_id AS operationId,ds_posting_id AS dsPostingId FROM task74_wallet_adjustments WHERE source_posting_id=?1 AND direction='reversal' AND state='posted' LIMIT 1",
  ).bind(source.ds_posting_id).first();
  if (alreadyReversed) {
    throw new Task74Error('already_reversed', '该调账分录已冲销，禁止重复冲销', 409, false, { existingReversal: alreadyReversed });
  }

  await requireTask74StepUp(context, actor, payload.grant, `wallet_reverse:${source.id}`);

  const now = isoNow();
  const id = `t74rev_${crypto.randomUUID()}`;
  const requestId = String(context.data?.requestId || '');
  await db.prepare(`INSERT INTO task74_wallet_adjustments
    (id,operation_id,target_user_id,product,fund_type,direction,amount_micros,currency,
     gift_expires_at,source_ref,source_posting_id,reason,actor_user_id,actor_username,
     stepup_scope,state,request_id,created_at,updated_at)
    VALUES(?1,?2,?3,?4,?5,'reversal',?6,'CNY',NULL,?7,?8,?9,?10,?11,?12,'pending',?13,?14,?14)`).bind(
    id, operationId, source.target_user_id, source.product, source.fund_type, source.amount_micros,
    source.operation_id, source.ds_posting_id, reason, actor.id, actor.username || '',
    `wallet_reverse:${source.id}`, requestId, now,
  ).run();

  const dsRes = await signedDsAdminControl(context.env, 'aeris-admin-wallet-adjust-v1', {
    action: 'reverse',
    operationId,
    sourcePostingId: source.ds_posting_id,
    reason,
    actorSubject: actor.id,
    actorUsername: actor.username || '',
    actorRole: actor.role === 'super_admin' ? 'super_admin' : 'admin',
    stepupVerifiedAt: now,
    requestId,
  }, { transport });

  if (!dsRes.ok) {
    const nextState = dsRes.retryable ? 'reconcile_required' : 'failed';
    await db.prepare('UPDATE task74_wallet_adjustments SET state=?2,error_code=?3,updated_at=?4 WHERE id=?1 AND state<>\'posted\'')
      .bind(id, nextState, String(dsRes.error || 'DS_ERROR'), isoNow()).run();
    await recordWalletOpEvent(db, actor, {
      operationId, eventType: 'reversal_failed', state: nextState,
      detail: { error: dsRes.error || 'DS_ERROR', sourcePostingId: source.ds_posting_id }, requestId,
    });
    throw new Task74Error(dsRes.error || 'reversal_failed', '冲销失败', dsRes.status || 409, Boolean(dsRes.retryable));
  }
  await db.prepare(`UPDATE task74_wallet_adjustments
    SET state='posted',ds_posting_id=?2,ds_receipt_json=?3,error_code='',updated_at=?4
    WHERE id=?1 AND state<>'posted'`).bind(id, String(dsRes.postingId || ''), JSON.stringify(dsRes), isoNow()).run();
  await recordWalletOpEvent(db, actor, {
    operationId, eventType: 'reversal_posted', state: 'posted',
    detail: { postingId: dsRes.postingId, sourcePostingId: source.ds_posting_id }, requestId,
  });
  await appendTask74Audit(db, actor, {
    domain: 'wallet', action: 'manual_reverse', targetType: 'wallet_adjustment', targetId: id,
    reason, payload: { operationId, sourceAdjustmentId: source.id, sourcePostingId: source.ds_posting_id, dsPostingId: dsRes.postingId }, requestId,
  });
  return { duplicate: Boolean(dsRes.duplicate), id, operationId, sourceAdjustmentId: source.id, state: 'posted', dsPostingId: dsRes.postingId, receipt: dsRes };
}
