import {
  Task74Error,
  appendTask74Audit,
  isoNow,
  sha256Hex,
  signedDsAdminControl,
} from './task74-common.mjs';
import { base64url } from './ds-native-crypto.mjs';

export const ALLOWED_SUPPORT_SCOPES = Object.freeze([
  'learning_summary',
  'finance_diagnostics',
  'file_metadata',
  'clipboard_metadata',
  'ds_session_diagnostics',
]);

export const FORBIDDEN_SUPPORT_SCOPES = Object.freeze([
  'e2ee_chat',
  'e2ee_keys',
  'raw_passwords',
  'totp_secrets',
  'impersonation',
  'full_private_content',
]);

function validateScopes(scopes) {
  if (!Array.isArray(scopes) || scopes.length === 0 || scopes.length > 5) {
    throw new Task74Error('invalid_scopes', '请指定至少一个有效授权范围', 400);
  }
  const unique = [...new Set(scopes.map(s => String(s || '').trim()))];
  for (const s of unique) {
    if (FORBIDDEN_SUPPORT_SCOPES.includes(s) || s.includes('e2ee') || s.includes('decrypt')) {
      throw new Task74Error('e2ee_forbidden', '禁止申请或授予 E2EE 解密、凭据或身份模拟权限', 403);
    }
    if (!ALLOWED_SUPPORT_SCOPES.includes(s)) {
      throw new Task74Error('scope_not_allowed', `不支持的授权范围: ${s}`, 400);
    }
  }
  return unique;
}

async function logSupportAccess(db, { grantId, adminUserId, targetUserId, scopeUsed, endpoint, resourceRef, redactionSummary, outcome, errorCode, requestId }) {
  await db.prepare(`INSERT INTO task74_support_access_audit
    (id,grant_id,admin_user_id,target_user_id,scope_used,endpoint,resource_ref,
     redaction_summary,outcome,error_code,request_id,accessed_at)
    VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12)`).bind(
    `t74supaud_${crypto.randomUUID()}`, grantId || '', adminUserId, targetUserId,
    scopeUsed, endpoint, String(resourceRef || '').slice(0, 120),
    String(redactionSummary || '').slice(0, 200), outcome, errorCode || '',
    requestId || '', isoNow(),
  ).run();
}

export async function requestSupportGrant(context, adminActor, payload) {
  const db = context.env.WYJ_DB;
  const userId = String(payload.userId || '').trim();
  const purpose = typeof payload.purpose === 'string' ? payload.purpose.trim() : '';
  const durationMinutes = Number(payload.durationMinutes || 60);
  const scopes = validateScopes(payload.scopes);
  const resources = Array.isArray(payload.targetResources)
    ? payload.targetResources.slice(0, 20).map(r => String(r).slice(0, 120)) : [];

  if (!userId || purpose.length < 5 || purpose.length > 500) {
    throw new Task74Error('invalid_request', '请填写目标用户和至少 5 字的排查用途', 400);
  }
  if (!Number.isSafeInteger(durationMinutes) || durationMinutes < 15 || durationMinutes > 1440) {
    throw new Task74Error('invalid_duration', '临时授权有效期须在 15 分钟至 24 小时之间', 400);
  }
  const user = await db.prepare('SELECT id FROM task12_users WHERE id=?1 AND deleted=0').bind(userId).first();
  if (!user) throw new Task74Error('user_not_found', '目标用户不存在', 404);

  const id = `t74sup_${crypto.randomUUID()}`;
  const now = isoNow();
  await db.prepare(`INSERT INTO task74_support_grants
    (id,user_id,requested_by_admin_id,granted_to_admin_id,purpose,scopes_json,target_resources_json,
     status,duration_minutes,requested_at,updated_at)
    VALUES(?1,?2,?3,?3,?4,?5,?6,'requested',?7,?8,?8)`).bind(
    id, userId, adminActor.id, purpose, JSON.stringify(scopes), JSON.stringify(resources), durationMinutes, now,
  ).run();
  await appendTask74Audit(db, adminActor, {
    domain: 'support_access', action: 'request', targetType: 'support_grant', targetId: id,
    reason: purpose, payload: { userId, scopes, durationMinutes }, requestId: context.data?.requestId,
  });
  return { id, userId, status: 'requested', scopes, durationMinutes, purpose, requestedAt: now };
}

export async function listUserSupportGrants(db, userId) {
  const now = isoNow();
  await db.prepare("UPDATE task74_support_grants SET status='expired',updated_at=?1 WHERE user_id=?2 AND status='active' AND expires_at<=?1")
    .bind(now, userId).run();
  const { results: grants } = await db.prepare(`
    SELECT id,user_id AS userId,requested_by_admin_id AS requestedByAdminId,
      granted_to_admin_id AS grantedToAdminId,purpose,scopes_json AS scopesJson,
      target_resources_json AS targetResourcesJson,status,duration_minutes AS durationMinutes,
      requested_at AS requestedAt,approved_at AS approvedAt,expires_at AS expiresAt,
      revoked_at AS revokedAt,revoke_reason AS revokeReason
    FROM task74_support_grants WHERE user_id=?1 ORDER BY requested_at DESC LIMIT 50
  `).bind(userId).all();
  const { results: audits } = await db.prepare(`
    SELECT id,grant_id AS grantId,admin_user_id AS adminUserId,scope_used AS scopeUsed,
      endpoint,resource_ref AS resourceRef,redaction_summary AS redactionSummary,
      outcome,error_code AS errorCode,accessed_at AS accessedAt
    FROM task74_support_access_audit WHERE target_user_id=?1 ORDER BY accessed_at DESC LIMIT 100
  `).bind(userId).all();
  return {
    grants: grants.map(g => ({
      ...g,
      scopes: JSON.parse(g.scopesJson || '[]'),
      targetResources: JSON.parse(g.targetResourcesJson || '[]'),
    })),
    audits,
  };
}

export async function listAdminSupportGrants(db, { userId = null, status = 'all' } = {}) {
  const now = isoNow();
  await db.prepare("UPDATE task74_support_grants SET status='expired',updated_at=?1 WHERE status='active' AND expires_at<=?1")
    .bind(now).run();
  const { results } = await db.prepare(`
    SELECT id,user_id AS userId,requested_by_admin_id AS requestedByAdminId,
      granted_to_admin_id AS grantedToAdminId,purpose,scopes_json AS scopesJson,
      status,duration_minutes AS durationMinutes,requested_at AS requestedAt,
      approved_at AS approvedAt,expires_at AS expiresAt,revoked_at AS revokedAt
    FROM task74_support_grants
    WHERE (?1 IS NULL OR user_id=?1) AND (?2='all' OR status=?2)
    ORDER BY requested_at DESC LIMIT 100
  `).bind(userId, status).all();
  return {
    grants: results.map(g => ({ ...g, scopes: JSON.parse(g.scopesJson || '[]') })),
  };
}

export async function approveSupportGrantByUser(db, user, grantId, payload, requestId = '') {
  if (payload.confirm !== true) {
    throw new Task74Error('confirmation_required', '请明确确认同意本次临时排查授权', 400);
  }
  const grant = await db.prepare('SELECT * FROM task74_support_grants WHERE id=?1 AND user_id=?2')
    .bind(grantId, user.id).first();
  if (!grant) throw new Task74Error('grant_not_found', '授权请求不存在', 404);
  if (grant.status !== 'requested') throw new Task74Error('grant_not_pending', '授权请求当前不可批准', 409);

  // User may narrow scopes or duration, never widen beyond safe allowlist.
  const requestedScopes = JSON.parse(grant.scopes_json || '[]');
  const approvedScopes = payload.scopes ? validateScopes(payload.scopes) : requestedScopes;
  if (approvedScopes.some(s => !requestedScopes.includes(s))) {
    throw new Task74Error('scope_expansion_denied', '批准范围不能超出原申请范围', 400);
  }
  const durationMinutes = payload.durationMinutes !== undefined
    ? Number(payload.durationMinutes) : grant.duration_minutes;
  if (!Number.isSafeInteger(durationMinutes) || durationMinutes < 15 || durationMinutes > 1440) {
    throw new Task74Error('invalid_duration', '有效期须在 15 分钟至 24 小时之间', 400);
  }
  const rawToken = base64url(crypto.getRandomValues(new Uint8Array(24)));
  const tokenDigest = await sha256Hex(rawToken);
  const now = isoNow();
  const expiresAt = new Date(Date.now() + durationMinutes * 60_000).toISOString();

  await db.prepare(`UPDATE task74_support_grants
    SET status='active',scopes_json=?2,duration_minutes=?3,token_digest=?4,
        approved_at=?5,expires_at=?6,updated_at=?5
    WHERE id=?1 AND user_id=?7 AND status='requested'`).bind(
    grantId, JSON.stringify(approvedScopes), durationMinutes, tokenDigest, now, expiresAt, user.id,
  ).run();
  await appendTask74Audit(db, { id: user.id, username: user.username, role: 'user', is_admin: false }, {
    domain: 'support_access', action: 'user_approve', targetType: 'support_grant', targetId: grantId,
    reason: '用户明确批准临时排查授权', payload: { scopes: approvedScopes, durationMinutes, expiresAt },
    requestId, mirrorTask18: false,
  });
  return { id: grantId, status: 'active', scopes: approvedScopes, expiresAt, accessToken: rawToken };
}

export async function rejectSupportGrantByUser(db, user, grantId, reason = '', requestId = '') {
  const res = await db.prepare(`UPDATE task74_support_grants
    SET status='rejected',revoke_reason=?3,updated_at=?4
    WHERE id=?1 AND user_id=?2 AND status='requested'`).bind(grantId, user.id, String(reason).slice(0, 300), isoNow()).run();
  if (!Number(res?.meta?.changes || 0)) throw new Task74Error('grant_not_pending', '授权请求不存在或已处理', 409);
  await appendTask74Audit(db, { id: user.id, username: user.username, role: 'user', is_admin: false }, {
    domain: 'support_access', action: 'user_reject', targetType: 'support_grant', targetId: grantId,
    reason: String(reason).slice(0, 300), payload: {}, requestId, mirrorTask18: false,
  });
  return { id: grantId, status: 'rejected' };
}

export async function revokeSupportGrant(db, actor, grantId, { userOwned = false, reason = '', requestId = '' } = {}) {
  const now = isoNow();
  const res = userOwned
    ? await db.prepare(`UPDATE task74_support_grants
        SET status='revoked',revoked_at=?3,revoked_by=?2,revoke_reason=?4,token_digest='',updated_at=?3
        WHERE id=?1 AND user_id=?2 AND status IN ('requested','active')`).bind(grantId, actor.id, now, String(reason).slice(0, 300)).run()
    : await db.prepare(`UPDATE task74_support_grants
        SET status='revoked',revoked_at=?3,revoked_by=?2,revoke_reason=?4,token_digest='',updated_at=?3
        WHERE id=?1 AND status IN ('requested','active')`).bind(grantId, actor.id, now, String(reason).slice(0, 300)).run();
  if (!Number(res?.meta?.changes || 0)) throw new Task74Error('grant_not_active', '授权不存在或已失效', 409);
  await appendTask74Audit(db, actor, {
    domain: 'support_access', action: 'revoke', targetType: 'support_grant', targetId: grantId,
    reason: String(reason).slice(0, 300), payload: { userOwned }, requestId, mirrorTask18: !userOwned,
  });
  return { id: grantId, status: 'revoked', revokedAt: now };
}

export async function inspectWithSupportGrant(context, adminActor, grantId, payload, { transport = fetch } = {}) {
  const db = context.env.WYJ_DB;
  const scope = String(payload.scope || '').trim();
  const requestId = String(context.data?.requestId || '');
  const now = isoNow();

  // Hard-block E2EE decryption attempts unconditionally, before any grant lookup.
  if (FORBIDDEN_SUPPORT_SCOPES.includes(scope) || scope.includes('e2ee') || scope.includes('decrypt')) {
    await logSupportAccess(db, {
      grantId, adminUserId: adminActor.id, targetUserId: String(payload.targetUserId || 'unknown'),
      scopeUsed: scope, endpoint: 'support_access.inspect', outcome: 'denied',
      errorCode: 'e2ee_decryption_forbidden', requestId,
    });
    throw new Task74Error('e2ee_decryption_forbidden', '严禁解密 E2EE 内容或访问私钥/凭据', 403);
  }

  const grant = await db.prepare('SELECT * FROM task74_support_grants WHERE id=?1').bind(grantId).first();
  if (!grant) {
    throw new Task74Error('grant_not_found', '未找到用户授权记录，禁止访问私人数据', 403);
  }
  const targetUserId = grant.user_id;
  if (grant.status !== 'active' || (grant.expires_at && grant.expires_at <= now)) {
    if (grant.status === 'active') {
      await db.prepare("UPDATE task74_support_grants SET status='expired',token_digest='',updated_at=?2 WHERE id=?1")
        .bind(grantId, now).run();
    }
    await logSupportAccess(db, {
      grantId, adminUserId: adminActor.id, targetUserId, scopeUsed: scope,
      endpoint: 'support_access.inspect', outcome: 'denied',
      errorCode: grant.status === 'revoked' ? 'grant_revoked' : 'grant_expired', requestId,
    });
    throw new Task74Error('grant_inactive', '授权已撤销、过期或尚未批准', 403);
  }
  // Prevent delegation/transfer to another admin.
  if (grant.granted_to_admin_id && grant.granted_to_admin_id !== adminActor.id) {
    await logSupportAccess(db, {
      grantId, adminUserId: adminActor.id, targetUserId, scopeUsed: scope,
      endpoint: 'support_access.inspect', outcome: 'denied',
      errorCode: 'grant_not_transferable', requestId,
    });
    throw new Task74Error('grant_not_transferable', '临时授权绑定原申请管理员，禁止转授', 403);
  }
  const allowedScopes = JSON.parse(grant.scopes_json || '[]');
  if (!allowedScopes.includes(scope)) {
    await logSupportAccess(db, {
      grantId, adminUserId: adminActor.id, targetUserId, scopeUsed: scope,
      endpoint: 'support_access.inspect', outcome: 'denied',
      errorCode: 'scope_exceeded', requestId,
    });
    throw new Task74Error('scope_exceeded', '请求范围超出用户已授权范围', 403);
  }

  // Return strictly redacted metadata/summary for the authorized scope only — never private body/keys.
  let data = null;
  let redactionSummary = '';
  if (scope === 'learning_summary') {
    const counts = await db.prepare(`SELECT count(*) AS eventCount, max(accepted_at) AS lastEventAt
      FROM task26_learning_events WHERE user_id=?1`).bind(targetUserId).first();
    data = { eventCount: Number(counts?.eventCount || 0), lastEventAt: counts?.lastEventAt || null };
    redactionSummary = 'aggregates_only_no_answer_text';
  } else if (scope === 'finance_diagnostics') {
    const orders = await db.prepare(`SELECT count(*) AS orderCount,
        count(*) FILTER(WHERE status='user_paid') AS pendingCount,
        max(requested_at) AS lastOrderAt
      FROM task13_payment_orders WHERE user_id=?1`).bind(targetUserId).first();
    data = { orderCount: Number(orders?.orderCount || 0), pendingCount: Number(orders?.pendingCount || 0), lastOrderAt: orders?.lastOrderAt || null };
    redactionSummary = 'status_counts_only_no_ledger_entries_or_notes';
  } else if (scope === 'file_metadata') {
    const inv = await db.prepare(`SELECT count(*) AS objects, coalesce(sum(bytes),0) AS totalBytes
      FROM task71_inventory WHERE subject=?1`).bind(targetUserId).first();
    const dsFiles = await signedDsAdminControl(context.env, 'aeris-admin-read-v1', {
      action: 'support_inspect', targetSubject: targetUserId, scope: 'file_metadata',
      actorSubject: adminActor.id, requestId,
    }, { transport });
    data = {
      aeris: { objects: Number(inv?.objects || 0), totalBytes: Number(inv?.totalBytes || 0) },
      ds: dsFiles.ok ? dsFiles.fileMetadataSummary : null,
    };
    redactionSummary = 'sizes_and_counts_only_no_file_bodies_or_keys';
  } else if (scope === 'clipboard_metadata') {
    const clip = await db.prepare(`SELECT count(*) AS itemCount, max(updated_at) AS lastUpdatedAt
      FROM task36_clipboard_items WHERE user_id=?1`).bind(targetUserId).first().catch(() => null);
    data = clip ? { itemCount: Number(clip.itemCount || 0), lastUpdatedAt: clip.lastUpdatedAt || null } : { unavailable: true };
    redactionSummary = 'counts_and_timestamps_only_no_clipboard_text';
  } else if (scope === 'ds_session_diagnostics') {
    const dsDiag = await signedDsAdminControl(context.env, 'aeris-admin-read-v1', {
      action: 'support_inspect', targetSubject: targetUserId, scope: 'ds_session_diagnostics',
      actorSubject: adminActor.id, requestId,
    }, { transport });
    data = dsDiag.ok ? { sessions: dsDiag.sessions, walletState: dsDiag.walletState } : { dsStatus: 'unavailable' };
    redactionSummary = 'session_counts_and_wallet_totals_no_messages';
  }

  await logSupportAccess(db, {
    grantId, adminUserId: adminActor.id, targetUserId, scopeUsed: scope,
    endpoint: 'support_access.inspect', resourceRef: grantId,
    redactionSummary, outcome: 'allowed', requestId,
  });
  return { grantId, targetUserId, scope, expiresAt: grant.expires_at, redacted: true, redactionSummary, data };
}
