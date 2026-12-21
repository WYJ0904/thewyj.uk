import { isAdminAccount, isOwnerAccount } from './task12-model.mjs';
import { userById } from './task12-service.mjs';
import { auditStatement } from './task18-service.mjs';
import { resolveTask12Account } from './task12-auth.mjs';
import { task20TokenFromRequest } from './task20-model.mjs';
import { sessionStorageKey } from './task12-crypto.mjs';
import { authorize } from './task27-security.mjs';
import { atomic } from './task27-store.mjs';
import { noFollow } from './no-follow.mjs';
import { base64url, opaque, unixTime } from './ds-native-crypto.mjs';

export const DAY_MS = 86_400_000;
export const HK_OFFSET_MS = 8 * 3_600_000;
export const GENESIS_HASH = '0'.repeat(64);
const encoder = new TextEncoder();

export class Task74Error extends Error {
  constructor(code, message, status = 400, retryable = false, details = null) {
    super(message);
    this.name = 'Task74Error';
    this.code = code;
    this.status = status;
    this.retryable = retryable;
    this.details = details;
  }
}

export function isoNow() {
  return new Date().toISOString();
}

export function hkDayEndMs(nowMs = Date.now()) {
  return Math.floor((nowMs + HK_OFFSET_MS) / DAY_MS) * DAY_MS - HK_OFFSET_MS;
}

export function parseWindowDays(value, fallback = 30) {
  if (value === null || value === undefined || value === '') return fallback;
  const n = Number(value);
  if (![7, 30, 90, 365].includes(n)) {
    throw new Task74Error('invalid_window', '时间范围仅支持 7/30/90/365 天', 400);
  }
  return n;
}

export function parsePagination(searchParams, defaultLimit = 25) {
  const page = Number(searchParams.get('page') || 1);
  const limit = Number(searchParams.get('limit') || defaultLimit);
  if (!Number.isSafeInteger(page) || page < 1 || page > 1000) {
    throw new Task74Error('invalid_page', '页码无效', 400);
  }
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
    throw new Task74Error('invalid_limit', '每页数量需在 1-100 之间', 400);
  }
  return { page, limit, offset: (page - 1) * limit };
}

export function parseProductFilter(value) {
  const normalized = (value || 'all').toLowerCase();
  if (!['all', 'aeris', 'ds'].includes(normalized)) {
    throw new Task74Error('invalid_product', '产品筛选仅支持 all/aeris/ds', 400);
  }
  return normalized;
}

export function sanitizeCsvCell(value) {
  if (value === null || value === undefined) return '';
  let text = String(value);
  if (/^[=+\-@\t\r]/u.test(text)) {
    text = "'" + text;
  }
  if (/[",\r\n]/u.test(text)) {
    return '"' + text.replaceAll('"', '""') + '"';
  }
  return text;
}

export function canonicalJson(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(canonicalJson).join(',') + ']';
  const keys = Object.keys(value).sort();
  return '{' + keys.map(k => JSON.stringify(k) + ':' + canonicalJson(value[k])).join(',') + '}';
}

export async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', encoder.encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function readJsonStrict(request, maxBytes = 65536) {
  const declared = Number(request.headers.get('Content-Length') || 0);
  if (declared > maxBytes) throw new Task74Error('request_too_large', '请求体过大', 413);
  const buffer = await request.arrayBuffer();
  if (buffer.byteLength > maxBytes) throw new Task74Error('request_too_large', '请求体过大', 413);
  const raw = new TextDecoder('utf-8', { fatal: true }).decode(buffer).trim();
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Task74Error('invalid_json', '请求体必须为 JSON 对象', 400);
    }
    return parsed;
  } catch (err) {
    if (err instanceof Task74Error) throw err;
    throw new Task74Error('invalid_json', 'JSON 格式无效', 400);
  }
}

export async function requireTask74Admin(context) {
  const auth = await resolveTask12Account(context);
  if (!auth.authenticated || !auth.account) {
    throw new Task74Error(String(auth.code || 'authentication_required'), '登录会话无效', auth.status || 401);
  }
  if (!isAdminAccount(auth.account)) {
    throw new Task74Error('forbidden', '需要管理员权限', 403);
  }
  return auth.account;
}

export async function recheckTask74Admin(db, actor) {
  const live = await userById(db, actor.id);
  if (!live || live.deleted || live.banned || !isAdminAccount(live)) {
    throw new Task74Error('forbidden', '管理员权限已变更或被撤销', 403);
  }
  return live;
}

export async function assertNotRootTarget(db, targetUserId, actionLabel = '此操作') {
  const target = await userById(db, targetUserId);
  if (target && isOwnerAccount(target)) {
    throw new Task74Error('root_protected', `根所有者受保护，禁止执行${actionLabel}`, 403);
  }
  return target;
}

export async function requireTask74StepUp(context, actor, grant, scope) {
  if (typeof grant !== 'string' || !grant.trim()) {
    throw new Task74Error('stepup_required', '敏感操作需要二次验证授权凭证', 403);
  }
  try {
    const value = await authorize(context, actor, grant, scope);
    await atomic(value.db, value.guards);
    return value;
  } catch (err) {
    const rawStatus = Number(err?.status || 403);
    const status = rawStatus === 401 ? 401 : 403;
    const code = String(err?.code || 'stepup_invalid');
    throw new Task74Error(code, err?.message || '二次验证无效或已过期', status);
  }
}

export async function issueConfirmationToken(context, actor, actionKind, payload, preview, ttlMs = 5 * 60_000) {
  const db = context.env.WYJ_DB;
  const sessionToken = task20TokenFromRequest(context.request) || '';
  const sessionDigest = sessionToken ? await sessionStorageKey(sessionToken) : 'no-session';
  const rawToken = base64url(crypto.getRandomValues(new Uint8Array(32)));
  const tokenDigest = await sha256Hex(rawToken);
  const payloadSha256 = await sha256Hex(canonicalJson(payload));
  const now = isoNow();
  const expiresAt = new Date(Date.now() + ttlMs).toISOString();
  await db.batch([
    db.prepare('DELETE FROM task74_confirmation_tokens WHERE expires_at < ?1').bind(now),
    db.prepare(`INSERT INTO task74_confirmation_tokens
      (token_digest,actor_user_id,session_digest,action_kind,payload_sha256,preview_json,created_at,expires_at)
      VALUES(?1,?2,?3,?4,?5,?6,?7,?8)`).bind(
      tokenDigest, actor.id, sessionDigest, actionKind, payloadSha256,
      JSON.stringify(preview || {}), now, expiresAt,
    ),
  ]);
  return { confirmationToken: rawToken, payloadSha256, expiresAt };
}

export async function consumeConfirmationToken(context, actor, actionKind, payload, rawToken, confirmed) {
  if (confirmed !== true) {
    throw new Task74Error('confirmation_required', '请明确确认后再执行此高风险操作', 400);
  }
  if (typeof rawToken !== 'string' || !/^[A-Za-z0-9_-]{43}$/u.test(rawToken)) {
    throw new Task74Error('confirmation_token_invalid', '确认凭证无效', 400);
  }
  const db = context.env.WYJ_DB;
  const sessionToken = task20TokenFromRequest(context.request) || '';
  const sessionDigest = sessionToken ? await sessionStorageKey(sessionToken) : 'no-session';
  const tokenDigest = await sha256Hex(rawToken);
  const payloadSha256 = await sha256Hex(canonicalJson(payload));
  const now = isoNow();
  const res = await db.prepare(`UPDATE task74_confirmation_tokens
    SET consumed_at = ?1
    WHERE token_digest = ?2
      AND actor_user_id = ?3
      AND session_digest = ?4
      AND action_kind = ?5
      AND payload_sha256 = ?6
      AND consumed_at = ''
      AND expires_at > ?1`).bind(
    now, tokenDigest, actor.id, sessionDigest, actionKind, payloadSha256,
  ).run();
  if (!Number(res?.meta?.changes || 0)) {
    throw new Task74Error('confirmation_token_stale', '确认凭证已失效、已使用或与当前参数不匹配，请重新预览', 409);
  }
}

export async function appendTask74Audit(db, actor, entry) {
  const id = `t74aud_${crypto.randomUUID()}`;
  const createdAt = isoNow();
  const role = actor?.role === 'super_admin' || isOwnerAccount(actor)
    ? 'super_admin'
    : actor?.is_admin ? 'admin' : actor?.role === 'system' ? 'system' : 'user';
  const payloadJson = JSON.stringify(entry.payload || {});
  const reason = String(entry.reason || '').slice(0, 500);
  const last = await db.prepare('SELECT entry_hash FROM task74_audit_chain ORDER BY seq DESC LIMIT 1').first();
  const prevHash = last?.entry_hash || GENESIS_HASH;
  const hashInput = [
    prevHash, id, String(actor?.id || 'system'), role,
    String(entry.domain || 'admin'), String(entry.action || 'action'),
    String(entry.targetType || ''), String(entry.targetId || ''),
    entry.success === false ? '0' : '1', reason, payloadJson,
    String(entry.requestId || ''), createdAt,
  ].join('\n');
  const entryHash = await sha256Hex(hashInput);

  const statements = [
    db.prepare(`INSERT INTO task74_audit_chain
      (id,prev_hash,entry_hash,actor_user_id,actor_username,actor_role,domain,action,
       target_type,target_id,success,reason,payload_json,request_id,created_at)
      VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15)`).bind(
      id, prevHash, entryHash, String(actor?.id || 'system'),
      String(actor?.username || ''), role, String(entry.domain || 'admin'),
      String(entry.action || 'action'), String(entry.targetType || ''),
      String(entry.targetId || ''), entry.success === false ? 0 : 1,
      reason, payloadJson, String(entry.requestId || ''), createdAt,
    ),
  ];
  if (actor?.is_admin && entry.mirrorTask18 !== false) {
    statements.push(auditStatement(db, actor, {
      action: `task74.${entry.domain}.${entry.action}`,
      targetType: entry.targetType,
      targetId: entry.targetId,
      success: entry.success !== false,
      note: reason,
      after: entry.payload,
      requestId: entry.requestId,
    }));
  }
  await db.batch(statements);
  return { id, prevHash, entryHash, createdAt };
}

export async function verifyTask74AuditChain(db, limit = 1000) {
  const { results } = await db.prepare(
    'SELECT * FROM task74_audit_chain ORDER BY seq ASC LIMIT ?1',
  ).bind(limit).all();
  let expectedPrev = GENESIS_HASH;
  for (const row of results) {
    if (row.prev_hash !== expectedPrev) {
      return { valid: false, checked: results.length, brokenSeq: row.seq, reason: 'prev_hash_mismatch' };
    }
    const hashInput = [
      row.prev_hash, row.id, row.actor_user_id, row.actor_role,
      row.domain, row.action, row.target_type, row.target_id,
      String(row.success), row.reason, row.payload_json,
      row.request_id, row.created_at,
    ].join('\n');
    const computed = await sha256Hex(hashInput);
    if (computed !== row.entry_hash) {
      return { valid: false, checked: results.length, brokenSeq: row.seq, reason: 'entry_hash_mismatch' };
    }
    expectedPrev = row.entry_hash;
  }
  return { valid: true, checked: results.length, headHash: expectedPrev };
}

function validDsAudience(stage, issuer, target, client) {
  if (stage === 'production') {
    return issuer === 'https://thewyj.uk' && target === 'https://ds.thewyj.uk' && client === 'ds-production-v1';
  }
  if (!client || client === 'ds-production-v1' || issuer === target) return false;
  if (stage === 'preview') {
    return /^https:\/\/[a-z0-9-]+\.thewyj-uk\.pages\.dev$/u.test(issuer)
      && /^https:\/\/[a-z0-9-]+\.ds-thewyj-uk\.pages\.dev$/u.test(target);
  }
  return stage === 'development'
    && [issuer, target].every(v => /^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/u.test(v));
}

export async function signedDsAdminControl(env, purpose, input, { transport = fetch } = {}) {
  const allowed = [
    'aeris-admin-read-v1',
    'aeris-admin-write-v1',
    'aeris-admin-wallet-adjust-v1',
    'aeris-admin-config-v1',
  ];
  if (!allowed.includes(purpose)) return { ok: false, error: 'INVALID_PURPOSE', retryable: false };
  const secret = env.DS_ADMIN_CONTROL_SECRET;
  const { AERIS_DS_SSO_ISSUER: issuer, AERIS_DS_SSO_ORIGIN: target, AERIS_DS_SSO_CLIENT_ID: client } = env;
  if (env.DS_ADMIN_CONTROL_ENABLED !== 'true'
    || env.AERIS_DS_SSO_ENABLED !== 'true'
    || !validDsAudience(env.WYJ_ENVIRONMENT, issuer, target, client)
    || !opaque(secret)
    || [
      env.AERIS_DS_SSO_CLIENT_SECRET,
      env.DS_SHARED_WALLET_SECRET,
      env.DS_SHARED_STORAGE_SECRET,
      env.DS_ACCOUNT_ERASURE_SECRET,
      env.DS_OPERATIONS_SECRET,
    ].includes(secret)) {
    return { ok: false, error: 'UNAVAILABLE', retryable: false };
  }
  try {
    const timestamp = String(unixTime());
    const nonce = base64url(crypto.getRandomValues(new Uint8Array(24)));
    const body = JSON.stringify({ ...input, issuer, subject: input.subject || 'admin-control' });
    const data = [purpose, issuer, target, client, timestamp, nonce, body].join('\n');
    const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const proof = base64url(new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(data))));
    const response = await transport(target + '/api/internal/aeris-admin/v1', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-DS-Client': client,
        'X-DS-Time': timestamp,
        'X-DS-Nonce': nonce,
        'X-DS-Purpose': purpose,
        'X-DS-Proof': proof,
      },
      body,
      redirect: noFollow,
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    if (response.redirected || (response.status >= 300 && response.status < 400)) {
      return { ok: false, error: 'UNAVAILABLE', retryable: true };
    }
    const json = await response.json().catch(() => null);
    if (!json || typeof json !== 'object') return { ok: false, error: 'UNAVAILABLE', retryable: true };
    if (!response.ok || json.ok === false) {
      return {
        ok: false,
        error: json.error || 'DS_ERROR',
        status: response.status,
        retryable: response.status >= 500,
        ...(json.detail !== undefined ? { detail: json.detail } : {}),
        ...(json.walletInitialized !== undefined ? { walletInitialized: Boolean(json.walletInitialized) } : {}),
        ...(json.walletEligible !== undefined ? { walletEligible: Boolean(json.walletEligible) } : {}),
        ...(json.sharedSubjectStatus !== undefined ? { sharedSubjectStatus: json.sharedSubjectStatus } : {}),
        ...(json.errorCode !== undefined ? { errorCode: json.errorCode } : {}),
        ...(json.flags ? { flags: json.flags } : {}),
      };
    }
    return json;
  } catch {
    return { ok: false, error: 'UNAVAILABLE', retryable: true };
  }
}

export async function hmacSubjectDigest(env, subject) {
  const secret = env.DS_ADMIN_CONTROL_SECRET || env.WYJ_TASK12_PASSWORD_PEPPER || 'aeris-local-dedup';
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode('task74-dedup:' + subject));
  return [...new Uint8Array(sig)].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
}
