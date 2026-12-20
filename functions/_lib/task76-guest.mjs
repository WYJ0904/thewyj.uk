import { sha256Hex } from './cloudflare-foundation.mjs';
import { sharedBase, storageV1 } from './task71-storage.mjs';
import { protectedStorage } from './task72-renewals.mjs';
import { FREE_STORAGE_LIMIT_BYTES } from './task22-model.mjs';

export const trialOn = env => env.TASK76_GUEST === '1' && typeof env.TASK76_SECRET === 'string'
  && env.TASK76_SECRET.length >= 32;
export const guestLimit = 100_000_000;
export const halfHour = 1_800_000;
export const guestSessionTtlMs = 86_400_000;
export const GUEST_AI_IP_CALL_LIMIT = 10;
export const GUEST_AI_IP_COST_MICROS = 20_000;
export const GUEST_AI_SITE_DAILY_MICROS = 5_000_000;
export const GUEST_AI_SITE_MONTHLY_MICROS = 150_000_000;
export const GUEST_AI_STALE_HELD_MS = 300_000;
export const GUEST_ROOM_MAX_CONCURRENT = 4;
export const GUEST_COOKIE_NAME = '__Host-aeris-guest';
export const GUEST_FREE_LEVELS = Object.freeze(['starter', 'jlpt_n5', 'jlpt_n4', 'cefr_a1', 'cefr_a2']);
export const GUEST_MEMBER_LEVELS = Object.freeze(['jlpt_n3', 'jlpt_n2', 'jlpt_n1', 'cefr_b1', 'cefr_b2', 'cefr_c1', 'cefr_c2']);
const DEFAULT_USER_BASE_BYTES = 1_000_000_000;
const day = guestSessionTtlMs;
const cookie = GUEST_COOKIE_NAME;
export const clockDay = at => new Date(at + 8 * 3600_000).toISOString().slice(0,10);
export const nextBeijingMidnightIso = at => {
  const shifted = at + 8 * 3600_000;
  const nextDayShifted = (Math.floor(shifted / day) + 1) * day;
  return new Date(nextDayShifted - 8 * 3600_000).toISOString();
};
export const clearedGuestCookie = () => `${cookie}=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0`;
export const guestTransferRef = async sessionId => 'guest:' + (await sha256Hex('guest:' + sessionId)).slice(0, 40);

export async function dayTag(env, ip, at) {
  if (!trialOn(env) || !ip || !/^[0-9a-f.:]{2,45}$/i.test(ip)) throw Error('ADDRESS_UNAVAILABLE');
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw',encoder.encode(env.TASK76_SECRET),
    {name:'HMAC',hash:'SHA-256'},false,['sign']);
  const bytes = await crypto.subtle.sign('HMAC',key,encoder.encode('guest-v1:'+clockDay(at)+':'+ip));
  return Array.from(new Uint8Array(bytes), x=>x.toString(16).padStart(2,'0')).join('');
}

export async function guestSession({env,request}, issue = false) {
  if (!trialOn(env)) return null;
  const value = (request.headers.get('Cookie') || '').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookie+'='))?.slice(cookie.length+1);
  const db = env.WYJ_DB;
  if (/^[a-f0-9]{64}$/.test(value)) {
    const id = await sha256Hex(value);
    const row = await db.prepare('SELECT id,expires FROM task76_sessions WHERE id=? AND owner IS NULL AND expires>?').bind(id,Date.now()).first();
    if (row) return {id,expires:row.expires,transfer:'guest:'+id};
  }
  if (!issue) return null;
  const secret = (crypto.randomUUID()+crypto.randomUUID()).replaceAll('-','');
  const id = await sha256Hex(secret);
  const expires = Date.now() + day;
  await db.prepare('INSERT INTO task76_sessions(id,expires) VALUES(?,?)').bind(id,expires).run();
  return {id,expires,transfer:'guest:'+id,cookie:cookie+'='+secret+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=86400'};
}

// Executed inside Task12's registration batch. No login or client-supplied owner can claim it.
// Capacity guard ensures transferred shares never exceed a new account's Task71 base capacity
// when shared storage is enabled. Original share expires_at is never extended and files are not copied.
export async function registrationClaim(context) {
  const session = await guestSession(context);
  if (!session) return null;
  const db = context.env.WYJ_DB;
  const ref = await guestTransferRef(session.id);
  return user => [
    db.prepare(`UPDATE task76_sessions SET owner=?1, claimed_at=unixepoch()*1000
      WHERE id=?2 AND owner IS NULL AND expires>unixepoch('subsec')*1000`).bind(user,session.id),
    db.prepare(`UPDATE task22_shares SET owner_kind='user',owner_ref=?1
      WHERE owner_kind='guest' AND owner_ref=?2 AND state='active' AND unixepoch(expires_at)>unixepoch()
      AND EXISTS(SELECT 1 FROM task76_sessions WHERE id=?3 AND owner=?1)
      AND id IN (SELECT share FROM task76_receipts WHERE acknowledged IS NULL)
      AND (
        COALESCE((SELECT enabled FROM task71_control WHERE id=1),0)=0
        OR COALESCE((SELECT SUM(bytes) FROM task71_inventory WHERE subject=?1),0)
          + COALESCE((SELECT SUM(total_bytes) FROM task22_shares
              WHERE owner_kind='guest' AND owner_ref=?2 AND state='active' AND unixepoch(expires_at)>unixepoch()
                AND id IN (SELECT share FROM task76_receipts WHERE acknowledged IS NULL)),0)
          <= ${DEFAULT_USER_BASE_BYTES}
      )`).bind(user,ref,session.id),
  ];
}

// Explicit user-initiated guest data clearing. Anonymizes AI Q&A immediately via trigger
// while preserving anonymized billing counters until monthly rollover, revokes live guest
// shares and download grants, and aborts active guest upload sessions so cleared data
// cannot be resurrected through registration.
export async function clearGuestData(db, sessionId) {
  if (!sessionId) return { cleared: false };
  const ref = await guestTransferRef(sessionId);
  const nowIso = new Date().toISOString();
  const [delSession, revokeShares, revokeGrants, abortUploads] = await db.batch([
    db.prepare('DELETE FROM task76_sessions WHERE id=? AND owner IS NULL').bind(sessionId),
    db.prepare(`UPDATE task22_shares SET state='revoked',deletion_reason='owner_revoked',updated_at=?2
      WHERE owner_kind='guest' AND owner_ref=?1 AND state='active'`).bind(ref, nowIso),
    db.prepare(`UPDATE task22_download_grants SET state='revoked',active_request_id='',active_request_expires_at=''
      WHERE share_id IN (SELECT id FROM task22_shares WHERE owner_kind='guest' AND owner_ref=?1)
        AND state='active'`).bind(ref),
    db.prepare(`UPDATE task22_upload_sessions SET state='aborted',cleanup_state='pending',updated_at=?2
      WHERE owner_kind='guest' AND owner_ref=?1 AND state='active'`).bind(ref, nowIso),
  ]);
  return {
    cleared: Boolean(delSession?.meta?.changes),
    sharesRevoked: Number(revokeShares?.meta?.changes || 0),
    grantsRevoked: Number(revokeGrants?.meta?.changes || 0),
    uploadsAborted: Number(abortUploads?.meta?.changes || 0),
  };
}

// Read-only summary of inherited vs still-pending/skipped shares for an already-bound account.
export async function guestInheritanceSummary(db, userId, sessionId) {
  const ref = await guestTransferRef(sessionId);
  const [inherited, pending] = await Promise.all([
    db.prepare(`SELECT id,total_bytes,expires_at,state FROM task22_shares
      WHERE owner_kind='user' AND owner_ref=?1 AND id IN (SELECT share FROM task76_receipts)
      ORDER BY created_at DESC LIMIT 20`).bind(userId).all(),
    db.prepare(`SELECT s.id,s.total_bytes,s.expires_at,s.state,r.acknowledged
      FROM task22_shares s LEFT JOIN task76_receipts r ON r.share=s.id
      WHERE s.owner_kind='guest' AND s.owner_ref=?1
      ORDER BY s.created_at DESC LIMIT 20`).bind(ref).all(),
  ]);
  const nowSec = Math.floor(Date.now() / 1000);
  const inheritedShares = (inherited.results || []).map(r => ({
    id: r.id, totalBytes: r.total_bytes, expiresAt: r.expires_at, state: r.state,
  }));
  const pendingShares = [];
  const skippedShares = [];
  for (const r of pending.results || []) {
    const expired = Date.parse(r.expires_at) / 1000 <= nowSec;
    if (r.acknowledged !== null) skippedShares.push({ id: r.id, totalBytes: r.total_bytes, expiresAt: r.expires_at, reason: 'acknowledged' });
    else if (r.state === 'revoked') skippedShares.push({ id: r.id, totalBytes: r.total_bytes, expiresAt: r.expires_at, reason: 'revoked' });
    else if (expired || r.state !== 'active') skippedShares.push({ id: r.id, totalBytes: r.total_bytes, expiresAt: r.expires_at, reason: 'expired' });
    else pendingShares.push({ id: r.id, totalBytes: r.total_bytes, expiresAt: r.expires_at });
  }
  return { inheritedShares, pendingShares, skippedShares };
}

// Retryable share-inheritance recovery for an account that ALREADY owns the guest session.
// Never allows another account to steal an unclaimed or cross-owned guest session.
export async function retryGuestShareClaim(db, env, account) {
  const row = await db.prepare('SELECT id,owner,expires,claimed_at FROM task76_sessions WHERE owner=?1').bind(account.id).first();
  if (!row) return { ok: false, code: 'trial_not_claimed', status: 404 };
  const ref = await guestTransferRef(row.id);
  const before = await guestInheritanceSummary(db, account.id, row.id);
  if (!before.pendingShares.length) {
    return { ok: true, alreadyClaimed: true, claimedAt: row.claimed_at, ...before };
  }
  if (await protectedStorage(env, account.id)) {
    return { ok: false, code: 'trial_capacity_insufficient', status: 413, reason: 'storage_protected', ...before };
  }
  const base = await sharedBase(db, account.id);
  let remainingBytes = null;
  if (base !== undefined) {
    const summary = await storageV1(db, account.id);
    remainingBytes = summary.unlimited ? null : summary.remainingBytes;
  } else {
    const usedRow = await db.prepare(`SELECT COALESCE(SUM(f.size_bytes),0) AS used FROM task22_shares s
      JOIN task22_share_files f ON f.share_id=s.id
      WHERE s.owner_kind='user' AND s.owner_ref=?1 AND s.state='active' AND unixepoch(s.expires_at)>unixepoch()`).bind(account.id).first();
    remainingBytes = Math.max(0, FREE_STORAGE_LIMIT_BYTES - Number(usedRow?.used || 0));
  }
  const totalPendingBytes = before.pendingShares.reduce((sum, s) => sum + Number(s.totalBytes || 0), 0);
  if (remainingBytes !== null && totalPendingBytes > remainingBytes) {
    return {
      ok: false,
      code: 'trial_capacity_insufficient',
      status: 413,
      requiredBytes: totalPendingBytes,
      remainingBytes,
      ...before,
    };
  }
  const transferred = [];
  const deferred = [];
  for (const share of before.pendingShares) {
    const stmt = base !== undefined
      ? db.prepare(`UPDATE task22_shares SET owner_kind='user',owner_ref=?1
          WHERE id=?2 AND owner_kind='guest' AND owner_ref=?3 AND state='active' AND unixepoch(expires_at)>unixepoch()
            AND id IN (SELECT share FROM task76_receipts WHERE acknowledged IS NULL)
            AND (?4 IS NULL OR COALESCE((SELECT SUM(bytes) FROM task71_inventory WHERE subject=?1),0) + total_bytes
              <= ?4 + COALESCE((SELECT SUM(bytes) FROM task71_grants WHERE subject=?1
                  AND starts_at<=unixepoch('subsec')*1000 AND expires_at>unixepoch('subsec')*1000),0))
          RETURNING id`).bind(account.id, share.id, ref, base)
      : db.prepare(`UPDATE task22_shares SET owner_kind='user',owner_ref=?1
          WHERE id=?2 AND owner_kind='guest' AND owner_ref=?3 AND state='active' AND unixepoch(expires_at)>unixepoch()
            AND id IN (SELECT share FROM task76_receipts WHERE acknowledged IS NULL)
            AND COALESCE((SELECT SUM(f.size_bytes) FROM task22_shares s JOIN task22_share_files f ON f.share_id=s.id
                WHERE s.owner_kind='user' AND s.owner_ref=?1 AND s.state='active' AND unixepoch(s.expires_at)>unixepoch()),0) + total_bytes
              <= ?4
          RETURNING id`).bind(account.id, share.id, ref, FREE_STORAGE_LIMIT_BYTES);
    const updated = await stmt.first();
    if (updated?.id) transferred.push(updated.id);
    else deferred.push(share.id);
  }
  const after = await guestInheritanceSummary(db, account.id, row.id);
  if (deferred.length && !transferred.length) {
    return {
      ok: false,
      code: 'trial_capacity_insufficient',
      status: 413,
      requiredBytes: totalPendingBytes,
      remainingBytes,
      ...after,
    };
  }
  return { ok: true, transferredIds: transferred, claimedAt: row.claimed_at, ...after };
}

export async function sweepTrial(db, at=Date.now()) {
  const today=clockDay(at),month=today.slice(0,7);
  const staleBefore = at - GUEST_AI_STALE_HELD_MS;
  const results = await db.batch([
    db.prepare("UPDATE task76_ai SET address_tag='' WHERE day<? AND address_tag<>''").bind(today),
    db.prepare("UPDATE task76_ai SET status='review' WHERE status='held' AND created<=?").bind(staleBefore),
    db.prepare("DELETE FROM task76_rooms WHERE expires<=?").bind(new Date(at).toISOString()),
    db.prepare("DELETE FROM task76_sessions WHERE expires<=? AND owner IS NULL").bind(at),
    db.prepare(`UPDATE task76_ai SET question='',answer='',session=''
      WHERE session<>'' AND NOT EXISTS (SELECT 1 FROM task76_sessions s WHERE s.id=task76_ai.session)`).bind(),
    db.prepare("DELETE FROM task76_ai WHERE day<? AND session='' AND status='done'").bind(month+'-01'),
    db.prepare(`UPDATE task22_download_grants SET state='revoked',active_request_id='',active_request_expires_at=''
      WHERE state='active' AND (
        share_id IN (SELECT share FROM task76_receipts WHERE acknowledged IS NOT NULL)
        OR share_id IN (SELECT id FROM task22_shares WHERE owner_kind='guest' AND (state!='active' OR unixepoch(expires_at)<=?1))
      )`).bind(Math.floor(at / 1000)),
    db.prepare("DELETE FROM task76_receipts WHERE share IN (SELECT id FROM task22_shares WHERE state='deleted')"),
  ]);
  return {
    ok: true,
    at,
    day: today,
    addressTagsCleared: Number(results[0]?.meta?.changes || 0),
    staleHeldFlagged: Number(results[1]?.meta?.changes || 0),
    roomsDeleted: Number(results[2]?.meta?.changes || 0),
    sessionsDeleted: Number(results[3]?.meta?.changes || 0),
    aiAnonymized: Number(results[4]?.meta?.changes || 0),
    aiPruned: Number(results[5]?.meta?.changes || 0),
    grantsRevoked: Number(results[6]?.meta?.changes || 0),
    receiptsDeleted: Number(results[7]?.meta?.changes || 0),
  };
}
