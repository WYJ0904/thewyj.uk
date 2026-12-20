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

const ID_RE = /^[A-Za-z0-9._:/-]{1,128}$/u;
const MAX_ADJUST_MICROS = 1_000_000_000_000;

export async function getUnifiedWalletOverview(context, actor, { page = 1, limit = 25, transport = fetch } = {}) {
  const db = context.env.WYJ_DB;
  const [aerisOrders, aerisPending, aerisAdjustments, dsRes] = await Promise.all([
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
    signedDsAdminControl(context.env, 'aeris-admin-read-v1', {
      action: 'wallet_overview', page, limit, actorSubject: actor.id, requestId: context.data?.requestId,
    }, { transport }),
  ]);
  return {
    aeris: {
      orders: aerisOrders || { total: 0, pendingReview: 0, approved: 0 },
      pendingMembershipOps: Number(aerisPending?.n || 0),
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
  const [aerisPendingUsage, aerisPendingOps, dsRec] = await Promise.all([
    db.prepare(`SELECT operation_id AS operationId,subject,product,state,maximum,updated_at AS updatedAt
      FROM task69_usage WHERE state IN ('reserving','dispatching','unknown','review')
      ORDER BY updated_at ASC LIMIT 50`).all(),
    db.prepare(`SELECT id,user_id AS userId,kind,plan,amount,state,created,updated
      FROM task67_operations WHERE state='pending' ORDER BY created ASC LIMIT 50`).all(),
    signedDsAdminControl(context.env, 'aeris-admin-read-v1', {
      action: 'wallet_reconciliation', actorSubject: actor.id, requestId: context.data?.requestId,
    }, { transport }),
  ]);
  return {
    aerisPendingUsage: aerisPendingUsage.results,
    aerisPendingMembershipOps: aerisPendingOps.results,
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

export async function previewWalletAdjustment(context, actor, payload, { transport = fetch } = {}) {
  const targetUserId = String(payload.targetUserId || '');
  const product = String(payload.product || 'shared');
  const fundType = String(payload.fundType || '');
  const direction = String(payload.direction || '');
  const amountMicros = Number(payload.amountMicros);
  const currency = String(payload.currency || 'CNY');
  const reason = typeof payload.reason === 'string' ? payload.reason.trim() : '';
  const sourceRef = typeof payload.sourceRef === 'string' ? payload.sourceRef.trim().slice(0, 160) : '';
  const giftExpiresAt = payload.giftExpiresAt === undefined || payload.giftExpiresAt === null
    ? null : Number(payload.giftExpiresAt);

  if (!ID_RE.test(targetUserId) || !['aeris', 'ds', 'shared'].includes(product)
    || !['paid', 'gift'].includes(fundType) || !['credit', 'debit'].includes(direction)
    || currency !== 'CNY' || !Number.isSafeInteger(amountMicros) || amountMicros <= 0 || amountMicros > MAX_ADJUST_MICROS
    || reason.length < 5 || reason.length > 500) {
    throw new Task74Error('invalid_adjustment', '调账参数无效：金额须为正整数微元且理由至少 5 字', 400);
  }
  if (fundType === 'gift' && direction === 'credit' && giftExpiresAt !== null) {
    const nowMs = Date.now();
    if (!Number.isSafeInteger(giftExpiresAt) || giftExpiresAt < nowMs + 86_400_000 || giftExpiresAt > nowMs + 3650 * 86_400_000) {
      throw new Task74Error('invalid_gift_expiry', '赠额到期日须在未来 1 天至 10 年之间', 400);
    }
  } else if (giftExpiresAt !== null) {
    throw new Task74Error('invalid_gift_expiry', '仅赠额发放允许指定到期时间', 400);
  }
  if (targetUserId === actor.id) {
    throw new Task74Error('self_adjustment_denied', '禁止管理员为本人调账', 403);
  }
  await assertNotRootTarget(context.env.WYJ_DB, targetUserId, '人工调账');

  const dsPreview = await signedDsAdminControl(context.env, 'aeris-admin-wallet-adjust-v1', {
    action: 'preview', targetSubject: targetUserId, fundType, direction, amountMicros,
    actorSubject: actor.id, requestId: context.data?.requestId,
  }, { transport });
  if (!dsPreview.ok) {
    throw new Task74Error(dsPreview.error || 'ds_unavailable', 'DS 账本预检失败', dsPreview.status || 502, dsPreview.retryable);
  }
  const preview = {
    targetUserId, product, fundType, direction, amountMicros, currency,
    giftExpiresAt, sourceRef, reason,
    eligible: dsPreview.eligible,
    errorCode: dsPreview.errorCode,
    balanceBefore: dsPreview.balanceBefore,
    projectedAfter: dsPreview.projectedAfter,
    giftLots: dsPreview.giftLots,
    activeHolds: dsPreview.activeHolds,
  };
  const confirmation = await issueConfirmationToken(context, actor, 'wallet_adjust', {
    targetUserId, product, fundType, direction, amountMicros, currency, giftExpiresAt, sourceRef, reason,
  }, preview);
  return { preview, ...confirmation };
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
  const giftExpiresAt = payload.giftExpiresAt === undefined || payload.giftExpiresAt === null
    ? null : Number(payload.giftExpiresAt);

  if (!ID_RE.test(operationId) || !ID_RE.test(targetUserId) || !['aeris', 'ds', 'shared'].includes(product)
    || !['paid', 'gift'].includes(fundType) || !['credit', 'debit'].includes(direction)
    || currency !== 'CNY' || !Number.isSafeInteger(amountMicros) || amountMicros <= 0 || amountMicros > MAX_ADJUST_MICROS
    || reason.length < 5 || reason.length > 500) {
    throw new Task74Error('invalid_adjustment', '调账参数无效', 400);
  }
  if (targetUserId === actor.id) {
    throw new Task74Error('self_adjustment_denied', '禁止管理员为本人调账', 403);
  }
  await assertNotRootTarget(db, targetUserId, '人工调账');

  // Strict idempotent replay: return original posted receipt when operationId matches identically.
  const existing = await db.prepare('SELECT * FROM task74_wallet_adjustments WHERE operation_id=?1')
    .bind(operationId).first();
  if (existing) {
    if (existing.target_user_id !== targetUserId || existing.fund_type !== fundType
      || existing.direction !== direction || existing.amount_micros !== amountMicros
      || existing.reason !== reason) {
      throw new Task74Error('adjustment_conflict', '同一幂等操作号参数不一致', 409);
    }
    if (existing.state === 'posted') {
      return {
        duplicate: true,
        id: existing.id,
        operationId,
        state: existing.state,
        dsPostingId: existing.ds_posting_id,
        receipt: JSON.parse(existing.ds_receipt_json || '{}'),
      };
    }
  }

  await consumeConfirmationToken(context, actor, 'wallet_adjust', {
    targetUserId, product, fundType, direction, amountMicros, currency, giftExpiresAt, sourceRef, reason,
  }, payload.confirmationToken, payload.confirm);

  const stepupScope = `wallet_adjust:${operationId}`;
  await requireTask74StepUp(context, actor, payload.grant, stepupScope);

  const now = isoNow();
  const id = existing?.id || `t74adj_${crypto.randomUUID()}`;
  const requestId = String(context.data?.requestId || '');
  if (!existing) {
    await db.prepare(`INSERT INTO task74_wallet_adjustments
      (id,operation_id,target_user_id,product,fund_type,direction,amount_micros,currency,
       gift_expires_at,source_ref,source_posting_id,reason,actor_user_id,actor_username,
       stepup_scope,state,request_id,created_at,updated_at)
      VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,'',?11,?12,?13,?14,'pending',?15,?16,?16)`).bind(
      id, operationId, targetUserId, product, fundType, direction, amountMicros, currency,
      giftExpiresAt, sourceRef, reason, actor.id, actor.username || '', stepupScope, requestId, now,
    ).run();
  }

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
  await appendTask74Audit(db, actor, {
    domain: 'wallet', action: 'manual_adjust', targetType: 'wallet_adjustment', targetId: id,
    reason, payload: { operationId, targetUserId, fundType, direction, amountMicros, dsPostingId: dsRes.postingId }, requestId,
  });
  return { duplicate: Boolean(dsRes.duplicate), id, operationId, state: 'posted', dsPostingId: dsRes.postingId, receipt: dsRes };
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
  await requireTask74StepUp(context, actor, payload.grant, `wallet_reverse:${source.id}`);

  const existing = await db.prepare('SELECT * FROM task74_wallet_adjustments WHERE operation_id=?1')
    .bind(operationId).first();
  if (existing?.state === 'posted') {
    return { duplicate: true, id: existing.id, operationId, state: 'posted', dsPostingId: existing.ds_posting_id, receipt: JSON.parse(existing.ds_receipt_json || '{}') };
  }

  const now = isoNow();
  const id = existing?.id || `t74rev_${crypto.randomUUID()}`;
  const requestId = String(context.data?.requestId || '');
  if (!existing) {
    await db.prepare(`INSERT INTO task74_wallet_adjustments
      (id,operation_id,target_user_id,product,fund_type,direction,amount_micros,currency,
       gift_expires_at,source_ref,source_posting_id,reason,actor_user_id,actor_username,
       stepup_scope,state,request_id,created_at,updated_at)
      VALUES(?1,?2,?3,?4,?5,'reversal',?6,'CNY',NULL,?7,?8,?9,?10,?11,?12,'pending',?13,?14,?14)`).bind(
      id, operationId, source.target_user_id, source.product, source.fund_type, source.amount_micros,
      source.operation_id, source.ds_posting_id, reason, actor.id, actor.username || '',
      `wallet_reverse:${source.id}`, requestId, now,
    ).run();
  }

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
    throw new Task74Error(dsRes.error || 'reversal_failed', '冲销失败', dsRes.status || 409, dsRes.retryable);
  }
  await db.prepare(`UPDATE task74_wallet_adjustments
    SET state='posted',ds_posting_id=?2,ds_receipt_json=?3,error_code='',updated_at=?4
    WHERE id=?1 AND state<>'posted'`).bind(id, String(dsRes.postingId || ''), JSON.stringify(dsRes), isoNow()).run();
  await appendTask74Audit(db, actor, {
    domain: 'wallet', action: 'manual_reverse', targetType: 'wallet_adjustment', targetId: id,
    reason, payload: { operationId, sourceAdjustmentId: source.id, sourcePostingId: source.ds_posting_id, dsPostingId: dsRes.postingId }, requestId,
  });
  return { duplicate: Boolean(dsRes.duplicate), id, operationId, sourceAdjustmentId: source.id, state: 'posted', dsPostingId: dsRes.postingId, receipt: dsRes };
}
