import { sha256Hex } from './cloudflare-foundation.mjs';

export const trialOn = env => env.TASK76_GUEST === '1' && typeof env.TASK76_SECRET === 'string'
  && env.TASK76_SECRET.length >= 32;
export const guestLimit = 100_000_000;
export const halfHour = 1_800_000;
const day = 86_400_000;
const cookie = '__Host-aeris-guest';
export const clockDay = at => new Date(at + 8 * 3600_000).toISOString().slice(0,10);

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
    const row = await db.prepare('SELECT id FROM task76_sessions WHERE id=? AND owner IS NULL AND expires>?').bind(id,Date.now()).first();
    if (row) return {id,transfer:'guest:'+id};
  }
  if (!issue) return null;
  const secret = (crypto.randomUUID()+crypto.randomUUID()).replaceAll('-','');
  const id = await sha256Hex(secret);
  await db.prepare('INSERT INTO task76_sessions(id,expires) VALUES(?,?)').bind(id,Date.now()+day).run();
  return {id,transfer:'guest:'+id,cookie:cookie+'='+secret+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=86400'};
}

// Executed inside Task12's registration batch. No login or client-supplied owner can claim it.
export async function registrationClaim(context) {
  const session = await guestSession(context);
  if (!session) return null;
  const db = context.env.WYJ_DB;
  const ref = 'guest:'+(await sha256Hex(session.transfer)).slice(0,40);
  return user => [
    db.prepare(`UPDATE task76_sessions SET owner=?1, claimed_at=unixepoch()*1000
      WHERE id=?2 AND owner IS NULL AND expires>unixepoch('subsec')*1000`).bind(user,session.id),
    db.prepare(`UPDATE task22_shares SET owner_kind='user',owner_ref=?1
      WHERE owner_kind='guest' AND owner_ref=?2 AND state='active' AND unixepoch(expires_at)>unixepoch()
      AND EXISTS(SELECT 1 FROM task76_sessions WHERE id=?3 AND owner=?1)
      AND id IN (SELECT share FROM task76_receipts WHERE acknowledged IS NULL)`).bind(user,ref,session.id),
  ];
}

export async function sweepTrial(db, at=Date.now()) {
  const today=clockDay(at),month=today.slice(0,7);
  await db.batch([
    db.prepare("UPDATE task76_ai SET address_tag='' WHERE day<? AND address_tag<>''").bind(today),
    db.prepare("DELETE FROM task76_rooms WHERE expires<=?").bind(new Date(at).toISOString()),
    db.prepare("DELETE FROM task76_sessions WHERE expires<=? AND owner IS NULL").bind(at),
    db.prepare(`UPDATE task76_ai SET question='',answer='',session=''
      WHERE session<>'' AND NOT EXISTS (SELECT 1 FROM task76_sessions s WHERE s.id=task76_ai.session)`).bind(),
    db.prepare("DELETE FROM task76_ai WHERE day<? AND session='' AND status='done'").bind(month+'-01'),
    db.prepare("DELETE FROM task76_receipts WHERE share IN (SELECT id FROM task22_shares WHERE state='deleted')"),
  ]);
}
