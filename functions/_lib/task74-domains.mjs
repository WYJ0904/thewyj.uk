import { readTask75Scheduler } from './task75-scheduler.mjs';
import { alertEmailAvailable } from './task74-alerts.mjs';
import { isOwnerAccount } from './task12-model.mjs';
import {
  DAY_MS,
  Task74Error,
  appendTask74Audit,
  assertNotRootTarget,
  hkDayEndMs,
  hmacSubjectDigest,
  isoNow,
  parseProductFilter,
  parseWindowDays,
  requireTask74StepUp,
  signedDsAdminControl,
} from './task74-common.mjs';
import { getEffectiveCommercialConfig } from './task74-config.mjs';
import { resolveRetentionPolicy } from './task74-config-runtime.mjs';
import { readInviteOperations } from './task77-invites.mjs';

const SMALL_SAMPLE_FLOOR = 10;

function suppressRatio(num, den) {
  if (!Number.isFinite(den) || den <= 0) return { value: null, status: 'missing_denominator' };
  if (den < SMALL_SAMPLE_FLOOR) return { value: null, status: 'suppressed_small_sample', sampleSize: den };
  return { value: Number((num / den).toFixed(4)), status: 'available', sampleSize: den };
}

function growthDelta(current, previous) {
  if (current === null || previous === null || previous === 0) return null;
  return Number(((current - previous) / previous).toFixed(4));
}

export async function getUnifiedOverview(context, actor, { days = 30, product = 'all', transport = fetch } = {}) {
  const db = context.env.WYJ_DB;
  const width = parseWindowDays(days, 30);
  const scope = parseProductFilter(product);
  const endMs = hkDayEndMs();
  const startMs = endMs - width * DAY_MS;
  const prevStartMs = startMs - width * DAY_MS;
  const startIso = new Date(startMs).toISOString();
  const endIso = new Date(endMs).toISOString();
  const prevStartIso = new Date(prevStartMs).toISOString();

  const [aerisActiveRows, aerisPrevActive, aerisSignups, aerisOrders, aerisStorage, aerisOps, dsRes] = await Promise.all([
    scope === 'ds' ? Promise.resolve({ results: [] }) : db.prepare(`
      SELECT DISTINCT user_id AS subj FROM (
        SELECT user_id FROM task26_learning_events WHERE kind='answer_submitted' AND accepted_at>=?1 AND accepted_at<?2
        UNION ALL
        SELECT subject AS user_id FROM task70_ai WHERE created>=?3 AND created<?4 AND state='complete'
      ) LIMIT 5000`).bind(startIso, endIso, startMs, endMs).all(),
    scope === 'ds' ? Promise.resolve(null) : db.prepare(`
      SELECT count(DISTINCT user_id) AS n FROM task26_learning_events
      WHERE kind='answer_submitted' AND accepted_at>=?1 AND accepted_at<?2`).bind(prevStartIso, startIso).first(),
    scope === 'ds' ? Promise.resolve(null) : db.prepare(`
      SELECT count(*) AS n FROM task12_users WHERE registered_at>=?1 AND registered_at<?2`).bind(startIso, endIso).first(),
    scope === 'ds' ? Promise.resolve(null) : db.prepare(`
      SELECT count(*) FILTER(WHERE status='user_paid') AS pendingReview,
        count(*) FILTER(WHERE status='approved' AND requested_at>=?1 AND requested_at<?2) AS paidOrders
      FROM task13_payment_orders`).bind(startIso, endIso).first(),
    scope === 'ds' ? Promise.resolve(null) : db.prepare(`
      SELECT (SELECT enabled FROM task71_control WHERE id=1) AS shared,
        coalesce(sum(bytes) FILTER(WHERE reserved=0),0) AS usedBytes,
        coalesce(sum(bytes) FILTER(WHERE reserved=1),0) AS reservedBytes
      FROM task71_inventory`).first(),
    db.prepare(`SELECT
        (SELECT count(*) FROM task50_reports WHERE status='open') AS openPublicReports,
        (SELECT count(*) FROM task31_alert_incidents WHERE status!='resolved') AS openIncidents,
        (SELECT count(*) FROM task74_alert_events WHERE status IN ('open','escalated')) AS openTask74Alerts,
        (SELECT count(*) FROM task67_operations WHERE state='pending') AS pendingMembershipOps`).first(),
    scope === 'aeris' ? Promise.resolve(null) : signedDsAdminControl(context.env, 'aeris-admin-read-v1', {
      action: 'overview_dedup', startMs, stopMs: endMs, actorSubject: actor.id, requestId: context.data?.requestId,
    }, { transport }),
  ]);

  const aerisDigests = await Promise.all(
    aerisActiveRows.results.map(r => hmacSubjectDigest(context.env, r.subj)),
  );
  const aerisSet = new Set(aerisDigests);
  const dsOk = Boolean(dsRes?.ok);
  const dsSet = new Set(dsOk ? (dsRes.activeSubjectDigests || []) : []);
  const combinedSet = new Set([...aerisSet, ...dsSet]);

  return {
    metricVersion: 'task74.overview.v1',
    observedAt: isoNow(),
    range: { days: width, startIso, endIso, timezone: 'UTC+8' },
    product: scope,
    dsStatus: scope === 'aeris' ? 'skipped' : (dsOk ? 'available' : 'unavailable'),
    dedup: {
      deduplicatedActiveUsers: scope === 'aeris'
        ? aerisSet.size
        : scope === 'ds'
          ? (dsOk ? dsSet.size : null)
          : (dsOk ? combinedSet.size : aerisSet.size),
      aerisActiveUsers: scope === 'ds' ? null : aerisSet.size,
      dsActiveUsers: scope === 'aeris' ? null : (dsOk ? dsSet.size : null),
      sharedActiveUsers: scope === 'all' && dsOk
        ? [...aerisSet].filter(d => dsSet.has(d)).length
        : null,
      exactCrossSiteDedup: scope === 'all' ? dsOk : null,
      method: 'hmac_subject_digest_zero_pii',
    },
    aeris: scope === 'ds' ? null : {
      signups: Number(aerisSignups?.n || 0),
      activeWowDelta: growthDelta(aerisSet.size, aerisPrevActive ? Number(aerisPrevActive.n || 0) : null),
      paidMembershipOrders: Number(aerisOrders?.paidOrders || 0),
      pendingReviewOrders: Number(aerisOrders?.pendingReview || 0),
      storageSharedEnabled: Boolean(aerisStorage?.shared),
      storageUsedBytes: aerisStorage?.shared ? Number(aerisStorage.usedBytes || 0) : null,
      storageReservedBytes: aerisStorage?.shared ? Number(aerisStorage.reservedBytes || 0) : null,
    },
    ds: scope === 'aeris' ? null : (dsOk ? {
      counts: dsRes.counts,
      wallet: dsRes.wallet,
      activeConfig: dsRes.activeConfig,
    } : null),
    risks: {
      openPublicReports: Number(aerisOps?.openPublicReports || 0),
      openIncidents: Number(aerisOps?.openIncidents || 0),
      openTask74Alerts: Number(aerisOps?.openTask74Alerts || 0),
      pendingMembershipOps: Number(aerisOps?.pendingMembershipOps || 0),
      dsWalletMismatches: dsOk ? Number(dsRes.wallet?.mismatches || 0) : null,
      dsUnknownHolds: dsOk ? Number(dsRes.counts?.unknownHolds || 0) : null,
    },
    smallSampleFloor: SMALL_SAMPLE_FLOOR,
  };
}

export async function listUnifiedUsers(context, actor, { query = '', page = 1, limit = 25, product = 'all', transport = fetch } = {}) {
  const db = context.env.WYJ_DB;
  const offset = (page - 1) * limit;
  const q = query.trim();
  const like = q ? `%${q}%` : null;

  const [aerisUsers, totalRow, dsUsers] = await Promise.all([
    product === 'ds' ? Promise.resolve({ results: [] }) : db.prepare(`
      SELECT u.id,u.username,u.role,u.banned,u.deleted,u.registered_at AS registeredAt,
        u.last_login_at AS lastLoginAt,
        coalesce((SELECT max(CASE m.plan_code
          WHEN 'all_access_lifetime' THEN 'lifetime'
          WHEN 'all_access_monthly' THEN 'full_monthly'
          ELSE 'specialty' END) FROM task13_user_memberships m WHERE m.user_id=u.id),'none') AS highestTier,
        (SELECT count(*) FROM task12_sessions s WHERE s.user_id=u.id AND s.revoked=0) AS activeSessions
      FROM task12_users u
      WHERE (?1 IS NULL OR u.id LIKE ?1 OR u.username_normalized LIKE lower(?1))
      ORDER BY u.registered_at DESC LIMIT ?2 OFFSET ?3`).bind(like, limit, offset).all(),
    product === 'ds' ? Promise.resolve({ n: 0 }) : db.prepare(`
      SELECT count(*) AS n FROM task12_users u
      WHERE (?1 IS NULL OR u.id LIKE ?1 OR u.username_normalized LIKE lower(?1))`).bind(like).first(),
    product === 'aeris' ? Promise.resolve(null) : signedDsAdminControl(context.env, 'aeris-admin-read-v1', {
      action: 'users_list', query: q, page, limit, actorSubject: actor.id, requestId: context.data?.requestId,
    }, { transport }),
  ]);

  return {
    page,
    limit,
    aerisTotal: Number(totalRow?.n || 0),
    aerisUsers: aerisUsers.results.map(u => ({
      ...u,
      banned: Boolean(u.banned),
      deleted: Boolean(u.deleted),
      isRootOwner: u.role === 'super_admin',
    })),
    dsUsers: dsUsers?.ok ? dsUsers.users : null,
    dsTotal: dsUsers?.ok ? dsUsers.total : null,
    dsStatus: product === 'aeris' ? 'skipped' : (dsUsers?.ok ? 'available' : 'unavailable'),
  };
}

export async function getUnifiedUserDetail(context, actor, userId, { transport = fetch } = {}) {
  const db = context.env.WYJ_DB;
  const user = await db.prepare(`
    SELECT id,username,role,banned,deleted,registered_at AS registeredAt,last_login_at AS lastLoginAt
    FROM task12_users WHERE id=?1`).bind(userId).first();
  if (!user) throw new Task74Error('user_not_found', '用户不存在', 404);

  const [memberships, sessions, orders, supportGrants, lifecycleClock, dsDetail] = await Promise.all([
    db.prepare(`SELECT id,plan_code AS planCode,status,source,is_lifetime AS isLifetime,starts_at AS startsAt,expires_at AS expiresAt
      FROM task13_user_memberships WHERE user_id=?1 ORDER BY created_at DESC LIMIT 30`).bind(userId).all(),
    db.prepare("SELECT count(*) AS activeSessions FROM task12_sessions WHERE user_id=?1 AND revoked=0").bind(userId).first(),
    db.prepare(`SELECT id,plan_code AS planCode,status,amount_cents AS amountCents,requested_at AS requestedAt
      FROM task13_payment_orders WHERE user_id=?1 ORDER BY requested_at DESC LIMIT 20`).bind(userId).all(),
    db.prepare(`SELECT id,purpose,scopes_json AS scopesJson,status,expires_at AS expiresAt
      FROM task74_support_grants WHERE user_id=?1 ORDER BY requested_at DESC LIMIT 10`).bind(userId).all(),
    db.prepare(`SELECT anchor,days,permanent,logged_in AS loggedIn,banned,
        (SELECT days FROM task73_highest WHERE subject=?1) AS highestDays,
        CASE WHEN days>0 AND anchor>0 THEN anchor+days*86400000 ELSE NULL END AS expectedDeletionAtMs
      FROM task73_clocks WHERE subject=?1`).bind(userId).first().catch(() => null),
    signedDsAdminControl(context.env, 'aeris-admin-read-v1', {
      action: 'user_detail', targetSubject: userId, actorSubject: actor.id, requestId: context.data?.requestId,
    }, { transport }),
  ]);
  const highestTier = !lifecycleClock ? null : lifecycleClock.highestDays === 0 ? 'lifetime'
    : lifecycleClock.highestDays === 365 ? 'full_monthly'
      : lifecycleClock.highestDays === 240 ? 'specialty' : 'none';
  return {
    aeris: {
      user: { ...user, banned: Boolean(user.banned), deleted: Boolean(user.deleted), isRootOwner: user.role === 'super_admin' },
      highestTier,
      memberships: memberships.results,
      activeSessions: Number(sessions?.activeSessions || 0),
      recentOrders: orders.results,
      supportGrants: supportGrants.results.map(g => ({ ...g, scopes: JSON.parse(g.scopesJson || '[]') })),
      lifecycle: lifecycleClock ? {
        days: lifecycleClock.days,
        exempt: Number(lifecycleClock.days) === 0 || Boolean(lifecycleClock.permanent),
        permanent: Boolean(lifecycleClock.permanent),
        lastLoginAt: lifecycleClock.loggedIn && lifecycleClock.anchor ? new Date(Number(lifecycleClock.anchor)).toISOString() : null,
        expectedDeletionAt: lifecycleClock.expectedDeletionAtMs ? new Date(Number(lifecycleClock.expectedDeletionAtMs)).toISOString() : null,
      } : null,
    },
    ds: dsDetail.ok ? dsDetail : null,
    dsStatus: dsDetail.ok ? 'available' : 'unavailable',
    impersonationAvailable: false,
    note: '仅展示最小化必要运营元数据，禁止展阅私人学习内容、财务明细、文件正文或模拟登录为用户',
  };
}

export async function performUnifiedUserAction(context, actor, targetUserId, payload, { transport = fetch } = {}) {
  const db = context.env.WYJ_DB;
  const action = String(payload.action || '');
  const reason = String(payload.reason || '').trim();
  if (reason.length < 3) throw new Task74Error('reason_required', '请填写操作理由', 400);

  if (action === 'impersonate' || action === 'login_as') {
    throw new Task74Error('impersonation_forbidden', '严禁绕过认证模拟用户身份登录', 403);
  }
  const target = await assertNotRootTarget(db, targetUserId, '高危账户操作');
  if (!target) throw new Task74Error('user_not_found', '目标用户不存在', 404);
  if (['ban', 'unban', 'revoke_sessions', 'ds_restrict', 'ds_unrestrict', 'gift_code_revoke', 'membership_revoke', 'membership_grant'].includes(action)) {
    await requireTask74StepUp(context, actor, payload.grant, `user_action:${action}:${targetUserId}`);
  }
  const now = isoNow();
  const requestId = String(context.data?.requestId || '');

  if (action === 'ban' || action === 'unban') {
    const banned = action === 'ban' ? 1 : 0;
    await db.prepare('UPDATE task12_users SET banned=?2,session_version=session_version+1,updated_at=?3 WHERE id=?1')
      .bind(targetUserId, banned, now).run();
    if (banned) {
      await db.prepare('UPDATE task12_sessions SET revoked=1 WHERE user_id=?1').bind(targetUserId).run();
    }
    await appendTask74Audit(db, actor, {
      domain: 'users', action, targetType: 'user', targetId: targetUserId, reason, requestId,
    });
    return { userId: targetUserId, action, banned: Boolean(banned) };
  }

  if (action === 'revoke_sessions') {
    const res = await db.prepare('UPDATE task12_sessions SET revoked=1 WHERE user_id=?1 AND revoked=0').bind(targetUserId).run();
    await db.prepare('UPDATE task12_users SET session_version=session_version+1,updated_at=?2 WHERE id=?1').bind(targetUserId, now).run();
    const dsRes = payload.includeDs === true
      ? await signedDsAdminControl(context.env, 'aeris-admin-write-v1', {
        action: 'user_revoke_sessions', targetSubject: targetUserId, actorSubject: actor.id, requestId,
      }, { transport })
      : null;
    await appendTask74Audit(db, actor, {
      domain: 'users', action: 'revoke_sessions', targetType: 'user', targetId: targetUserId,
      reason, payload: { aerisRevoked: Number(res?.meta?.changes || 0), dsSynced: Boolean(dsRes?.ok) }, requestId,
    });
    return { userId: targetUserId, aerisRevoked: Number(res?.meta?.changes || 0), ds: dsRes };
  }

  if (action === 'ds_restrict' || action === 'ds_unrestrict') {
    const operationId = String(payload.operationId || `t74_${crypto.randomUUID()}`);
    const dsRes = await signedDsAdminControl(context.env, 'aeris-admin-write-v1', {
      action: action === 'ds_restrict' ? 'user_restrict' : 'user_unrestrict',
      targetSubject: targetUserId, operationId, caseRef: reason.slice(0, 120),
      actorSubject: actor.id, requestId,
    }, { transport });
    if (!dsRes.ok) throw new Task74Error(dsRes.error || 'ds_error', 'DS 账户限制操作失败', dsRes.status || 502);
    await appendTask74Audit(db, actor, {
      domain: 'users', action, targetType: 'user', targetId: targetUserId, reason, payload: { operationId }, requestId,
    });
    return dsRes;
  }

  if (action === 'gift_code_revoke') {
    const codeId = String(payload.codeId || '').trim();
    if (!codeId) throw new Task74Error('invalid_request', '请提供兑换码 ID', 400);
    const res = await db.prepare('UPDATE task67_codes SET revoked=?2,revoked_by=?3 WHERE id=?1 AND revoked IS NULL')
      .bind(codeId, now, actor.id).run();
    if (!Number(res?.meta?.changes || 0)) throw new Task74Error('code_not_active', '兑换码不存在或已撤销', 409);
    await appendTask74Audit(db, actor, {
      domain: 'users', action: 'gift_code_revoke', targetType: 'gift_code', targetId: codeId,
      reason, payload: { targetUserId }, requestId,
    });
    return { codeId, revoked: true, revokedAt: now };
  }

  if (action === 'membership_revoke') {
    const membershipId = String(payload.membershipId || '').trim();
    if (!membershipId) throw new Task74Error('invalid_request', '请提供会员权益 ID', 400);
    const pendingOp = await db.prepare("SELECT id FROM task67_operations WHERE user_id=?1 AND state='pending' LIMIT 1")
      .bind(targetUserId).first();
    if (pendingOp) throw new Task74Error('membership_busy', '用户存在在途会员操作，请待完成后再撤销', 409);
    const res = await db.prepare("UPDATE task13_user_memberships SET status='cancelled',updated_at=?3 WHERE id=?1 AND user_id=?2 AND status='active'")
      .bind(membershipId, targetUserId, now).run();
    if (!Number(res?.meta?.changes || 0)) throw new Task74Error('membership_not_active', '会员权益不存在或已非激活状态', 409);
    await appendTask74Audit(db, actor, {
      domain: 'users', action: 'membership_revoke', targetType: 'membership', targetId: membershipId,
      reason, payload: { targetUserId }, requestId,
    });
    return { userId: targetUserId, membershipId, status: 'cancelled', updatedAt: now };
  }

  if (action === 'membership_grant') {
    const planCode = String(payload.planCode || '').trim();
    const days = Number(payload.days ?? 30);
    const allowedPlans = ['trial_single_language', 'finance_monthly', 'notification_archive_access', 'dual_language_monthly', 'tools_monthly', 'all_access_monthly', 'all_access_lifetime'];
    if (!allowedPlans.includes(planCode)) {
      throw new Task74Error('invalid_plan', '会员套餐无效', 400);
    }
    const isLifetime = planCode === 'all_access_lifetime';
    if (!isLifetime && (!Number.isSafeInteger(days) || days < 1 || days > 3650)) {
      throw new Task74Error('invalid_duration', '会员时长须在 1–3650 天之间', 400);
    }
    const expiresAt = isLifetime ? '' : new Date(Date.now() + days * DAY_MS).toISOString();
    const membershipId = `t74m_${crypto.randomUUID()}`;
    await db.prepare(`INSERT INTO task13_user_memberships
      (id,user_id,plan_code,status,is_lifetime,starts_at,expires_at,source,created_by,source_ref,metadata_json,created_at,updated_at)
      VALUES(?1,?2,?3,'active',?4,?5,?6,'admin_grant',?7,?8,'{}',?5,?5)`)
      .bind(membershipId, targetUserId, planCode, isLifetime ? 1 : 0, now, expiresAt, actor.id, requestId).run();
    await appendTask74Audit(db, actor, {
      domain: 'users', action: 'membership_grant', targetType: 'membership', targetId: membershipId,
      reason, payload: { targetUserId, planCode, isLifetime, days: isLifetime ? null : days, expiresAt }, requestId,
    });
    return { userId: targetUserId, membershipId, planCode, isLifetime, status: 'active', startsAt: now, expiresAt };
  }

  throw new Task74Error('invalid_action', `不支持的用户管理操作: ${action}`, 400);
}

export async function getUnifiedAiOverview(context, actor, { days = 30, transport = fetch } = {}) {
  const db = context.env.WYJ_DB;
  const width = parseWindowDays(days, 30);
  const stopMs = hkDayEndMs();
  const startMs = stopMs - width * DAY_MS;

  const [aerisByModel, guestAi, dsAi] = await Promise.all([
    db.prepare(`SELECT model,business,state,waived,count(*) AS calls,
        count(*) FILTER(WHERE cache_hit=1) AS cacheHits
      FROM task70_ai WHERE created>=?1 AND created<?2
      GROUP BY model,business,state,waived ORDER BY calls DESC LIMIT 100`).bind(startMs, stopMs).all(),
    db.prepare(`SELECT count(*) AS calls,coalesce(sum(cost),0) AS totalCostMicros,
        count(*) FILTER(WHERE status='review') AS reviewCount
      FROM task76_ai WHERE created>=?1 AND created<?2`).bind(startMs, stopMs).first().catch(() => null),
    signedDsAdminControl(context.env, 'aeris-admin-read-v1', {
      action: 'ai_overview', startMs, stopMs, actorSubject: actor.id, requestId: context.data?.requestId,
    }, { transport }),
  ]);
  return {
    range: { days: width, startMs, stopMs },
    aeris: {
      byModel: aerisByModel.results,
      guestTrial: guestAi,
    },
    ds: dsAi.ok ? dsAi : null,
    dsStatus: dsAi.ok ? 'available' : 'unavailable',
    guardrails: {
      openaiGrantHardCapUsd: 100,
      allowCashBackfillForOpenAiGrant: false,
    },
  };
}

export async function updateModelPolicy(context, actor, payload, { transport = fetch } = {}) {
  const modelId = String(payload.modelId || '');
  const enabled = Boolean(payload.enabled);
  const reason = String(payload.reason || '').trim();
  if (!modelId || reason.length < 3) throw new Task74Error('invalid_request', '请提供模型 ID 及理由', 400);
  if (payload.allowCashBackfill === true) {
    throw new Task74Error('cash_backfill_forbidden', '严禁强行以现金补足 OpenAI 赠额', 403);
  }
  await requireTask74StepUp(context, actor, payload.grant, `model_policy:${modelId}`);
  const dsRes = await signedDsAdminControl(context.env, 'aeris-admin-write-v1', {
    action: 'model_policy_update', modelId, enabled, actorSubject: actor.id, requestId: context.data?.requestId,
  }, { transport });
  if (!dsRes.ok) throw new Task74Error(dsRes.error || 'ds_error', '模型开关更新失败', dsRes.status || 502);
  await appendTask74Audit(context.env.WYJ_DB, actor, {
    domain: 'ai', action: 'model_policy_update', targetType: 'model', targetId: modelId,
    reason, payload: { enabled }, requestId: context.data?.requestId,
  });
  return dsRes;
}

export async function getUnifiedStorageOverview(context, actor, { transport = fetch } = {}) {
  const db = context.env.WYJ_DB;
  const [control, inventory, protection, cleanup, dsStorage] = await Promise.all([
    db.prepare('SELECT enabled FROM task71_control WHERE id=1').first(),
    db.prepare(`SELECT domain,reserved,count(*) AS objects,coalesce(sum(bytes),0) AS bytes
      FROM task71_inventory GROUP BY domain,reserved`).all(),
    db.prepare('SELECT count(*) AS protectedAccounts,min(deadline) AS nearestDeadline FROM task72_protection_deadlines').first(),
    db.prepare(`SELECT state,count(*) AS items,coalesce(sum(bytes),0) AS bytes
      FROM task72_cleanup GROUP BY state`).all(),
    signedDsAdminControl(context.env, 'aeris-admin-read-v1', {
      action: 'storage_overview', actorSubject: actor.id, requestId: context.data?.requestId,
    }, { transport }),
  ]);
  return {
    aeris: {
      sharedStorageEnabled: Boolean(control?.enabled),
      inventoryByDomain: inventory.results,
      protection: {
        protectedAccounts: Number(protection?.protectedAccounts || 0),
        nearestDeadline: protection?.nearestDeadline || null,
        minimumProtectionDays: 30,
      },
      cleanupQueue: cleanup.results,
    },
    ds: dsStorage.ok ? dsStorage : null,
    dsStatus: dsStorage.ok ? 'available' : 'unavailable',
    guardrails: {
      bypass30DayProtectionAllowed: false,
      arbitraryAccountFileDeletionAllowed: false,
    },
  };
}

export async function getUnifiedStorageSubject(context, actor, subjectId, { transport = fetch } = {}) {
  const db = context.env.WYJ_DB;
  const [inv, protection, cleanup, dsDiag] = await Promise.all([
    db.prepare(`SELECT domain,reserved,count(*) AS objects,coalesce(sum(bytes),0) AS bytes
      FROM task71_inventory WHERE subject=?1 GROUP BY domain,reserved`).bind(subjectId).all(),
    db.prepare('SELECT observed_at AS observedAt,deadline,generation FROM task72_protection_deadlines WHERE subject=?1')
      .bind(subjectId).first(),
    db.prepare(`SELECT state,count(*) AS items,coalesce(sum(bytes),0) AS bytes
      FROM task72_cleanup WHERE subject=?1 GROUP BY state`).bind(subjectId).all(),
    signedDsAdminControl(context.env, 'aeris-admin-read-v1', {
      action: 'support_inspect', targetSubject: subjectId, scope: 'file_metadata',
      actorSubject: actor.id, requestId: context.data?.requestId,
    }, { transport }),
  ]);
  return {
    subjectId,
    aeris: {
      inventoryByDomain: inv.results,
      protection: protection || null,
      cleanupQueue: cleanup.results,
    },
    ds: dsDiag.ok ? { fileMetadataSummary: dsDiag.fileMetadataSummary || [] } : null,
    dsStatus: dsDiag.ok ? 'available' : 'unavailable',
    redacted: true,
    note: '仅返回最小化容量与对象数量元数据，禁止读取文件内容',
  };
}

export async function performStorageAction(context, actor, payload) {
  const db = context.env.WYJ_DB;
  const action = String(payload.action || '');
  const reason = String(payload.reason || '').trim();
  const requestId = String(context.data?.requestId || '');

  if (['skip_protection', 'bypass_30d', 'arbitrary_delete', 'force_delete'].includes(action)) {
    await appendTask74Audit(db, actor, {
      domain: 'storage', action: `denied_${action}`, targetType: 'storage',
      targetId: String(payload.subjectId || ''), success: false, reason,
      payload: { blockedAction: action }, requestId,
    });
    throw new Task74Error('storage_guardrail_violation', '严禁跳过 30 天保护期或按账号随意删除文件', 403);
  }
  if (action === 'dry_run_cleanup_check') {
    const due = await db.prepare(`SELECT count(*) AS dueAccounts FROM task72_protection_deadlines WHERE deadline <= ?1`)
      .bind(Date.now()).first();
    const pending = await db.prepare(`SELECT count(*) AS pendingItems FROM task72_cleanup WHERE state='pending'`).first();
    await appendTask74Audit(db, actor, {
      domain: 'storage', action: 'dry_run_cleanup_check', targetType: 'storage', targetId: 'global',
      reason: reason || '只读清理门禁检查', payload: { dueAccounts: Number(due?.dueAccounts || 0), pendingItems: Number(pending?.pendingItems || 0) }, requestId,
    });
    return {
      action,
      dryRun: true,
      dueProtectionAccounts: Number(due?.dueAccounts || 0),
      pendingCleanupItems: Number(pending?.pendingItems || 0),
      destructiveChanges: false,
    };
  }
  throw new Task74Error('invalid_action', `不支持的存储管理操作: ${action}`, 400);
}

export async function getUnifiedGrowthOverview(context, actor, { days = 30, transport = fetch } = {}) {
  const db = context.env.WYJ_DB;
  const width = parseWindowDays(days, 30);
  const stopMs = hkDayEndMs();
  const startMs = stopMs - width * DAY_MS;
  const startIso = new Date(startMs).toISOString();
  const stopIso = new Date(stopMs).toISOString();

  const [signupsRow, funnelRow, renewalRow, d7Row, d30Row, guestRow, invites, dsGrowth] = await Promise.all([
    db.prepare('SELECT count(*) AS n FROM task12_users WHERE registered_at>=?1 AND registered_at<?2')
      .bind(startIso, stopIso).first(),
    db.prepare(`WITH orders AS (
        SELECT user_id,status='approved' paid FROM task13_payment_orders WHERE requested_at>=?1 AND requested_at<?2
        UNION ALL
        SELECT user_id,state='applied' FROM task67_operations WHERE created>=?1 AND created<?2 AND kind='wallet'
      ), f AS (SELECT user_id,max(paid) paid FROM orders GROUP BY user_id)
      SELECT count(*) AS applicants,count(*) FILTER(WHERE paid) AS buyers FROM f`).bind(startIso, stopIso).first(),
    db.prepare(`SELECT count(*) AS renewals FROM task67_operations
      WHERE created>=?1 AND created<?2 AND kind='renewal' AND state='applied'`).bind(startIso, stopIso).first().catch(() => null),
    db.prepare(`WITH cohort AS (
        SELECT id, registered_at FROM task12_users WHERE registered_at>=?1 AND registered_at<?2
      )
      SELECT count(*) AS cohortSize,
        count(*) FILTER(WHERE EXISTS(
          SELECT 1 FROM task26_learning_events e WHERE e.user_id=cohort.id AND e.kind='answer_submitted'
            AND unixepoch(e.accepted_at) >= unixepoch(cohort.registered_at)+6*86400
            AND unixepoch(e.accepted_at) < unixepoch(cohort.registered_at)+8*86400
        )) AS retained
      FROM cohort`).bind(new Date(stopMs - 38 * DAY_MS).toISOString(), new Date(stopMs - 8 * DAY_MS).toISOString()).first().catch(() => null),
    db.prepare(`WITH cohort AS (
        SELECT id, registered_at FROM task12_users WHERE registered_at>=?1 AND registered_at<?2
      )
      SELECT count(*) AS cohortSize,
        count(*) FILTER(WHERE EXISTS(
          SELECT 1 FROM task26_learning_events e WHERE e.user_id=cohort.id AND e.kind='answer_submitted'
            AND unixepoch(e.accepted_at) >= unixepoch(cohort.registered_at)+29*86400
            AND unixepoch(e.accepted_at) < unixepoch(cohort.registered_at)+31*86400
        )) AS retained
      FROM cohort`).bind(new Date(stopMs - 61 * DAY_MS).toISOString(), new Date(stopMs - 31 * DAY_MS).toISOString()).first().catch(() => null),
    db.prepare(`SELECT count(*) AS aiCalls,count(DISTINCT address_tag) AS hashedBuckets
      FROM task76_ai WHERE created>=?1 AND created<?2`).bind(startMs, stopMs).first().catch(() => null),
    readInviteOperations(db, { startIso, stopIso }).catch(() => null),
    signedDsAdminControl(context.env, 'aeris-admin-read-v1', {
      action: 'growth_overview', startMs, stopMs, actorSubject: actor.id, requestId: context.data?.requestId,
    }, { transport }),
  ]);

  const signups = Number(signupsRow?.n || 0);
  const applicants = Number(funnelRow?.applicants || 0);
  const buyers = Number(funnelRow?.buyers || 0);
  const d7Den = Number(d7Row?.cohortSize || 0);
  const d30Den = Number(d30Row?.cohortSize || 0);
  return {
    metricVersion: 'task74.growth.v2',
    timezone: 'UTC+8',
    range: { days: width, startIso, stopIso },
    privacy: { rawGuestIpStored: false, deviceFingerprintCollected: false },
    aeris: {
      signups,
      renewalsApplied: Number(renewalRow?.renewals || 0),
      funnel: {
        applicants,
        buyers,
        conversionRate: suppressRatio(buyers, applicants),
        signupToBuyerRate: suppressRatio(buyers, signups),
      },
      retention: {
        d7: suppressRatio(Number(d7Row?.retained || 0), d7Den),
        d30: suppressRatio(Number(d30Row?.retained || 0), d30Den),
      },
      guestTrial: guestRow ? { aiCalls: Number(guestRow.aiCalls || 0), hashedRateLimitBuckets: Number(guestRow.hashedBuckets || 0) } : null,
      invites,
    },
    ds: dsGrowth.ok ? { signups: dsGrowth.signups, activeUsers: dsGrowth.activeUsers } : null,
    dsStatus: dsGrowth.ok ? 'available' : 'unavailable',
  };
}

export async function getUnifiedModerationQueue(context, actor, { status = 'open', page = 1, limit = 25, transport = fetch } = {}) {
  const db = context.env.WYJ_DB;
  const offset = (page - 1) * limit;
  const [aerisReports, dsReports] = await Promise.all([
    db.prepare(`SELECT id,target_type AS targetType,target_id AS targetId,target_user_id AS targetUserId,
        reason,status,resolution_note AS resolutionNote,resolved_by AS resolvedBy,
        resolved_at AS resolvedAt,created_at AS createdAt
      FROM task50_reports
      WHERE (?1='all' OR status=?1)
      ORDER BY created_at DESC LIMIT ?2 OFFSET ?3`).bind(status, limit, offset).all(),
    signedDsAdminControl(context.env, 'aeris-admin-read-v1', {
      action: 'moderation_queue', status: status === 'open' ? 'open' : (status === 'all' ? 'all' : 'resolved'),
      page, limit, actorSubject: actor.id, requestId: context.data?.requestId,
    }, { transport }),
  ]);
  return {
    page,
    limit,
    aerisReports: aerisReports.results,
    dsReports: dsReports.ok ? dsReports.reports : null,
    dsStatus: dsReports.ok ? 'available' : 'unavailable',
    scopeNote: '仅包含已公开或被举报内容队列，禁止读取私人知识库或笔记正文',
  };
}

export async function actOnModerationReport(context, actor, payload, { transport = fetch } = {}) {
  const db = context.env.WYJ_DB;
  const source = String(payload.source || 'aeris');
  const reportId = String(payload.reportId || '');
  const decision = String(payload.decision || '');
  const note = String(payload.note || '').trim().slice(0, 400);
  if (!reportId) throw new Task74Error('invalid_request', '请提供举报 ID', 400);
  const requestId = String(context.data?.requestId || '');

  if (source === 'ds') {
    const dsRes = await signedDsAdminControl(context.env, 'aeris-admin-write-v1', {
      action: 'abuse_report_action', reportId, actorSubject: actor.id, requestId,
    }, { transport });
    if (!dsRes.ok) throw new Task74Error(dsRes.error || 'ds_error', 'DS 举报处理失败', dsRes.status || 502);
    await appendTask74Audit(db, actor, {
      domain: 'moderation', action: 'ds_resolve', targetType: 'ds_abuse_report', targetId: reportId, reason: note, requestId,
    });
    return dsRes;
  }

  if (!['dismiss', 'resolve'].includes(decision)) {
    throw new Task74Error('invalid_decision', '决策须为 dismiss 或 resolve', 400);
  }
  const nextStatus = decision === 'dismiss' ? 'dismissed' : 'resolved';
  const now = isoNow();
  const res = await db.prepare(`UPDATE task50_reports
    SET status=?2,resolution_note=?3,resolved_by=?4,resolved_at=?5
    WHERE id=?1 AND status='open'`).bind(reportId, nextStatus, note, actor.id, now).run();
  if (!Number(res?.meta?.changes || 0)) throw new Task74Error('report_not_open', '举报不存在或已处理', 409);
  await appendTask74Audit(db, actor, {
    domain: 'moderation', action: `aeris_${nextStatus}`, targetType: 'public_report', targetId: reportId, reason: note, requestId,
  });
  return { reportId, status: nextStatus, resolvedAt: now };
}

// This is a dated, redacted receipt. Never expose storage paths, credentials,
// object names or raw recovery metadata through the administration API.
export function recoverySnapshot(text, now = Date.now(), retention = { backupGeneralDays: 30, backupFinanceDays: 180 }){
  let r;
  try { r=JSON.parse(text); } catch { return {status:'unavailable'}; }
  if(r?.schema!=='task75.task74_telemetry.v1'||r.promotion!==false)return {status:'unavailable'};
  const time=n=>Number.isSafeInteger(n)&&n>0&&n*1000<=now?n*1000:null;
  const bytes=n=>Number.isSafeInteger(n)&&n>=0?n:null;
  const captured=time(r.lastSuccessCaptureAt),verified=time(r.lastSuccessBackupAt);
  const destination=d=>({verifiedAt:time(d?.lastAttemptAt),storedBytes:bytes(d?.storedBytes),
    verified:d?.status==='verified'&&!!time(d.lastAttemptAt)&&d.lastAttemptAt>=r.lastSuccessCaptureAt&&bytes(d.storedBytes)>0});
  const r2=destination(r.destinations?.R2),drive=destination(r.destinations?.Drive);
  const drill=time(r.lastDrill?.pairedOldestAt);
  const paired=!!captured&&verified>=captured&&r2.verified&&drive.verified&&r2.storedBytes===drive.storedBytes&&r.destinations?.parityStatus==='PARITY_OK';
  return {status:paired?'verified':'unavailable',observedAt:time(r.generatedAt),lastCaptureAt:captured,
    lastBackupAt:verified,R2:r2,Drive:drive,lastDrillAt:drill,
    backupOverdue:!paired||now-captured>86400000,drillOverdue:!drill||now-drill>14*86400000,
    financeOverdue:!time(r.financeCheckpoint?.lastCaptureAt)||now-time(r.financeCheckpoint.lastCaptureAt)>3600000,
    backupGeneralDays:Math.max(30,Number(retention.backupGeneralDays)||30),
    backupFinanceDays:Math.max(180,Number(retention.backupFinanceDays)||180),
    autoCleanupEnabled:r.coverage?.autoCleanupEnabled===true};
}

export async function getUnifiedOpsOverview(context, actor, { transport = fetch } = {}) {
  const db = context.env.WYJ_DB;
  const [incidents, flags, pendingOps, alerts, config, dsCheck] = await Promise.all([
    db.prepare(`SELECT id,rule_key AS ruleKey,severity,status,title,opened_at AS openedAt,updated_at AS updatedAt
      FROM task31_alert_incidents WHERE status!='resolved' ORDER BY updated_at DESC LIMIT 30`).all(),
    db.prepare('SELECT flag_key AS flagKey,enabled,kill_switch AS killSwitch,channels_json AS channelsJson,rollout_basis_points AS rolloutBasisPoints,revision,updated_at AS updatedAt FROM task25_feature_flags LIMIT 100').all(),
    db.prepare(`SELECT
        (SELECT count(*) FROM task67_operations WHERE state='pending') AS pendingMemberships,
        (SELECT count(*) FROM task69_usage WHERE state IN ('reserving','dispatching','unknown')) AS pendingUsage,
        (SELECT count(*) FROM task74_wallet_adjustments WHERE state IN ('pending','reconcile_required')) AS pendingAdjustments`).first(),
    db.prepare(`SELECT count(*) FILTER(WHERE status='open') AS open,
        count(*) FILTER(WHERE status='acknowledged') AS acknowledged,
        count(*) FILTER(WHERE status='escalated') AS escalated
      FROM task74_alert_events`).first(),
    getEffectiveCommercialConfig(db),
    signedDsAdminControl(context.env, 'aeris-admin-read-v1', {
      action: 'overview_dedup', actorSubject: actor.id, requestId: context.data?.requestId,
    }, { transport }),
  ]);
  const retPolicy = resolveRetentionPolicy(config.config);
  return {
    observedAt: isoNow(),
    scheduler: await readTask75Scheduler(context.env.WYJ_STORAGE),
    disasterRecovery: recoverySnapshot(context.env.TASK75_RECOVERY_RECEIPT, Date.now(), retPolicy),
    task31OpenIncidents: incidents.results,
    featureFlags: flags.results,
    pendingOperations: pendingOps,
    task74Alerts: alerts,
    activeConfig: { versionNumber: config.versionNumber, configSha256: config.configSha256, connected: true, editable: true },
    channels: {
      dsAdminControl: {
        configured: context.env.DS_ADMIN_CONTROL_ENABLED === 'true' && Boolean(context.env.DS_ADMIN_CONTROL_SECRET),
        reachable: Boolean(dsCheck?.ok),
      },
      dsOperations: {
        configured: context.env.DS_OPERATIONS_ENABLED === 'true' && Boolean(context.env.DS_OPERATIONS_SECRET),
      },
      telegram: {
        configured: Boolean(context.env.TASK44_TELEGRAM_BOT_TOKEN),
      },
      email: {
        configured: alertEmailAvailable(context.env),
      },
    },
    secretsExposed: false,
    ownerRoleProtected: isOwnerAccount(actor) || true,
  };
}
