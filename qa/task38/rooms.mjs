import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { Miniflare } from 'miniflare';
import { onRequest } from '../../functions/api/[[path]].js';
import { sessionStorageKey } from '../../functions/_lib/task12-crypto.mjs';
import { eraseEncryptedRooms } from '../../functions/_lib/task38-room-service.mjs';
import { getPrivacyOverview, runPrivacyRetentionCleanup, updatePrivacyConsent, executeAccountErasure } from '../../functions/_lib/task30-privacy-service.mjs';
import * as pgp from '../../js/tools/room-crypto.js';

const root = path.resolve(import.meta.dirname, '../..');
const config = JSON.parse(await readFile(path.join(root, 'wrangler.jsonc'), 'utf8'));
const runtime = new Miniflare({
  modules: true, script: "export default {fetch(){return new Response('ok')}}",
  compatibilityDate: config.compatibility_date, d1Databases: ['WYJ_DB'],
});
const db = await runtime.getD1Database('WYJ_DB');
const env = {
  ...config.env.preview.vars, WYJ_DB: db, WYJ_ENVIRONMENT: 'development',
  WYJ_TASK14_TEMPORARY_SECRET: pgp.randomHex(32), D1_RATE_LIMIT_ENABLED: 'false',
};
const counters = {};
// Count D1 method invocations on the original binding. batch is one request
// with N prepared statements. Triggers and underlying network hops are not
// counted as separate API calls. Only compare the two anonymous HTTP paths.
async function countD1(label, fn) {
  const sample = { requests: 0, statements: 0 };
  const raw = new WeakMap();
  function record(n = 1) { sample.requests++; sample.statements += n; }
  const observe = stmt => {
    const wrapped = {
      bind: (...values) => observe(stmt.bind(...values)),
      first: (...args) => { record(); return stmt.first(...args); },
      all: () => { record(); return stmt.all(); },
      run: () => { record(); return stmt.run(); },
    };
    raw.set(wrapped, stmt);
    return wrapped;
  };
  env.WYJ_DB = {
    prepare: sql => observe(db.prepare(sql)),
    batch: statements => { record(statements.length); return db.batch(statements.map(s => raw.get(s))); },
  };
  try {
    const result = await fn();
    assert.ok(sample.requests > 0);
    counters[label] = sample;
    return result;
  } finally {
    env.WYJ_DB = db;
  }
}
const now = new Date().toISOString();
const expires = new Date(Date.now() + 86400_000).toISOString();
const owner = { id: 'owner-task38', token: pgp.randomHex(32) };
const other = { id: 'other-task38', token: pgp.randomHex(32) };
const guest = {};
const protocol = 'openpgp-v1';
const token = () => pgp.randomHex(32);
const uid = () => pgp.randomHex(16);
const sql = (query, ...values) => db.prepare(query).bind(...values);
const get = (query, ...values) => sql(query, ...values).first();

async function user(account) {
  await sql(`INSERT INTO task12_users(id,username,username_normalized,password_hash,password_scheme,
    password_iterations,role,registered_at,created_at,updated_at)
    VALUES(?1,?1,?1,'','reset_required',0,'user',?2,?2,?2)`, account.id, now).run();
  await sql(`INSERT INTO task12_sessions(token_digest,user_id,session_version,created_at,last_seen_at,expires_at,client_kind)
    VALUES (?1,?2,1,?3,?3,?4,'browser')`, await sessionStorageKey(account.token), account.id, now, expires).run();
  await sql('INSERT INTO task27_security(user_id,password_age_start_at) VALUES(?1,?2)', account.id, now).run();
}

async function api(route, account, data, expected = 200, extra = {}) {
  const headers = { 'Content-Type': 'application/json', Origin: 'https://thewyj.uk', ...extra };
  if (account.token) headers['X-Session-Token'] = account.token;
  const request = new Request('https://thewyj.uk' + route, { method: 'POST', headers, body: JSON.stringify(data) });
  const response = await onRequest({ request, env, data: { requestId: crypto.randomUUID() } });
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  const result = await response.json();
  assert.equal(response.status, expected, `${route} returned ${response.status} ${result.code || ''}`);
  return result;
}
const credentials = d => ({ id: d.id, protocol, member_id: d.member_id, token: d.token });
const call = (d, op, data = {}, expected, headers) =>
  api('/api/temporary/room/' + op, d.account, { ...credentials(d), ...data }, expected, headers);
const sync = async (d, after = 0, epoch = 0) => (await call(d, 'sync', { after, epoch })).room;
const manage = (d, action, fields, expected) => call(d, 'manage', { action, ...fields }, expected);
const seal = (d, text) => pgp.seal(d, d.key, d.roster, uid(), text);
const refresh = async d => {
  const room = await sync(d);
  d.roster = await pgp.verifyRoster(d, room, d.roster);
  d.epoch = room.epoch;
  return room;
};
async function device(id, account) {
  const d = { ...await pgp.device(), id, account };
  d.key = await pgp.unlock(d);
  return d;
}
async function createFields(a, maximum = 50) {
  const invite = await pgp.invitation(a.id, a.key);
  a.ownerFingerprint = a.fingerprint;
  a.fragment = invite.fragment;
  return {
    title: '临时房间', name: 'A', minutes: 20, max_messages: maximum, secure: true,
    invite: invite.invite, password: '', public_key: a.public_key,
  };
}
async function joinFields(a, b) {
  const { proof, invite, ownerFingerprint } = await pgp.enroll(b, a.fragment);
  b.ownerFingerprint = ownerFingerprint;
  return { proof, invite, name: 'B', public_key: b.public_key, password: '' };
}

try {
  const migrations = path.join(root, 'cloudflare/migrations');
  const files = (await readdir(migrations)).filter(n => /^\d{4}_.+\.sql$/.test(n)).sort();
  const upgrade = files.find(n => n.endsWith('_task38_encrypted_rooms.sql'));
  assert.ok(upgrade, 'encrypted room migration required');
  const run = async file => db.exec((await readFile(file, 'utf8')).replace(/\r?\n/g, ' '));
  for (const file of files) if (file < upgrade) await run(path.join(migrations, file));
  await user(owner);
  await user(other);
  await sql(`INSERT INTO task13_user_memberships
    (id,user_id,plan_code,starts_at,expires_at,is_lifetime,status,source,source_ref,created_by,metadata_json,created_at,updated_at)
    VALUES ('fixture-task38',?1,'all_access_lifetime',?2,'',1,'active','fixture','qa','fixture','{}',?2,?2)`, owner.id, now).run();

  const legacy = (await api('/api/temporary/room', owner, { minutes: 10 }, 201)).room;
  const oldBody = { id: legacy.id, author: 'A', message: 'fixture legacy text' };
  const oldHeaders = { 'X-Idempotency-Key': uid() };
  await countD1('legacy_send', () => api('/api/share/room/post', guest, oldBody, 201, oldHeaders));
  const oldRead = await countD1('legacy_idle_read', () => api('/api/share/room/read', guest, { id: legacy.id }));
  assert.equal(oldRead.room.messages.length, 1);
  const receipt = "SELECT response_json FROM task33_idempotency_records WHERE scope='share_room_post'";
  assert.ok(!(await get(receipt)).response_json.includes(oldBody.message));
  await sql("UPDATE task33_idempotency_records SET response_json=?1 WHERE scope='share_room_post'", JSON.stringify(oldBody)).run();
  assert.equal((await api('/api/temporary/room/sync', guest, {}, 503)).code, 'room_schema_not_ready');
  await run(path.join(migrations, upgrade));
  assert.equal((await call({ account: guest }, 'file', {}, 503)).code, 'room_files_disabled');
  for (const file of files) if (file > upgrade) await run(path.join(migrations, file));
  assert.equal((await get(receipt)).response_json, '{}');
  const retired = await get("SELECT payload_sha256 FROM task33_idempotency_records WHERE scope='share_room_post'");
  assert.equal(retired.payload_sha256, '0'.repeat(64));
  assert.equal((await api('/api/share/room/post', guest, oldBody, 426, oldHeaders)).code, 'room_upgrade_required');
  assert.equal((await api('/api/temporary/room', owner, {}, 426)).code, 'room_upgrade_required');
  assert.equal((await api('/api/share/room/read', guest, { id: legacy.id })).room.messages[0].message, oldBody.message);
  await api('/api/temporary/room/clear', owner, { id: legacy.id });
  assert.equal((await api('/api/share/room/read', guest, { id: legacy.id })).room.messages.length, 0);
  console.log('ok - legacy receipt scrub, read-only history, no plaintext downgrade');

  const probeOwner = await device('r38_' + uid(), owner);
  const probeGuest = await device(probeOwner.id, guest);
  await call(probeOwner, 'create', { ...await createFields(probeOwner), minutes: 10 }, 201);
  await call(probeGuest, 'join', { ...await joinFields(probeOwner, probeGuest), name: 'A' });
  await refresh(probeGuest);
  const probePacket = await seal(probeGuest, oldBody.message);
  const ack = await countD1('encrypted_send', () => call(probeGuest, 'send', probePacket));
  const noDelta = await countD1('encrypted_idle_sync', () => sync(probeGuest, ack.seq, probeGuest.epoch));
  assert.equal(noDelta.messages.length, 0);
  assert.equal(ack.seq, 1);
  await manage(probeOwner, 'close');
  console.log('D1 guest, 1 message, no password, route rate limiter disabled:', JSON.stringify(counters));

  const id = 'r38_' + uid();
  const a = await device(id, owner), b = await device(id, guest), c = await device(id, other);
  const fields = { ...await createFields(a, 3), password: token() };
  await call({ ...a, account: guest }, 'create', fields, 401);
  await call({ ...a, account: other }, 'create', fields, 403);
  await call(a, 'create', fields, 403, { Origin: 'https://invalid.example' });
  await call(a, 'create', { ...fields, public_key: Buffer.from(a.secret, 'base64').toString('hex') }, 400);
  await call(a, 'create', fields, 201);
  assert.equal((await api('/api/share/room/read', guest, { id }, 426)).code, 'room_upgrade_required');
  assert.equal((await api('/api/temporary/room/clear', owner, { id }, 426)).code, 'room_upgrade_required');
  assert.equal((await refresh(a)).epoch, 1);
  await call(a, 'send', await seal(a, 'before join'));
  const join = { ...await joinFields(a, b), password: fields.password };
  await call(b, 'join', { ...join, password: 'wrong' }, 403);
  await call(b, 'join', { ...join, invite: token() }, 403);
  await call(b, 'join', { ...join, proof: '00' }, 400);
  await call(b, 'join', join);
  await call(b, 'join', join);
  const initial = await refresh(b);
  assert.equal(initial.epoch, 2);
  assert.equal(initial.floor, 2);
  assert.equal(initial.messages.length, 0);
  await call({ ...b, token: token() }, 'sync', { after: 0, epoch: 0 }, 403);
  await call({ ...a, account: other }, 'sync', { after: 0, epoch: 0 }, 403);
  await call({ ...a, account: guest }, 'sync', { after: 0, epoch: 0 }, 403);
  await sql('UPDATE task12_sessions SET revoked=1 WHERE user_id=?1', owner.id).run();
  await call(a, 'sync', { after: 0, epoch: 0 }, 401);
  const staleSession = { ...owner };
  owner.token = token();
  await sql(`INSERT INTO task12_sessions(token_digest,user_id,session_version,created_at,last_seen_at,expires_at,client_kind)
    VALUES (?1,?2,1,?3,?3,?4,'browser')`, await sessionStorageKey(owner.token), owner.id, now, expires).run();
  await call({ ...a, account: staleSession }, 'sync', { after: 0, epoch: 0 }, 401);
  assert.equal((await sync(a)).owner_id, a.member_id);
  for (const action of ['revoke', 'invite', 'close', 'clear', 'remove', 'secure']) {
    await manage(b, action, {}, 403);
  }
  await api('/api/temporary/room/manage', other, { protocol, id, action: 'close' }, 403);
  await manage(a, 'secure', { secure: false });
  const same = await sync(b, 0, 2);
  assert.equal(same.secure, false);
  assert.ok(!same.members && same.presence.length === 2);
  assert.equal((await call(a, 'send', await seal(a, 'outdated roster'), 409)).code, 'epoch_changed');
  await refresh(a);
  console.log('ok - create entitlement, password, guest, membership, no pre-join history, owner control');

  const text = 'fixture-' + uid() + '中'.repeat(1352);
  const packet = await seal(a, text);
  assert.ok(!JSON.stringify(packet).includes(text));
  await call(a, 'send', { ...packet, message: text }, 400);
  await call(a, 'send', { ...packet, ciphertext: btoa('plain') }, 400);
  const saved = await call(a, 'send', packet);
  const repeated = await call(a, 'send', packet);
  assert.equal(saved.seq, repeated.seq);
  assert.equal(saved.seq, 2);
  assert.ok(saved.created_at && !saved.messages);
  assert.equal((await call(a, 'send', { ...await seal(a, 'changed'), message_id: packet.message_id }, 409)).code, 'idempotency_conflict');
  const rows = await sync(b, 0, 2); // No request by A is needed to receive this.
  assert.equal(rows.messages.length, 1);
  const row = rows.messages[0];
  assert.equal(await pgp.open(b, b.key, b.roster, row), text);
  await assert.rejects(pgp.open(c, c.key, b.roster, row));
  await assert.rejects(pgp.open(b, b.key, b.roster, { ...row, member_id: b.member_id }));
  const modified = Buffer.from(row.ciphertext, 'base64');
  modified[modified.length - 1] ^= 1;
  await assert.rejects(pgp.open(b, b.key, b.roster, { ...row, ciphertext: modified.toString('base64') }));
  assert.equal((await sync(b, 2, 2)).messages.length, 0);
  await call(b, 'report', { target: a.member_id, reason: 'spam', message: 'not allowed' }, 400);
  // Keep all 11 calls in one real 60-second bucket, including on slower CI hosts.
  const remaining = 60000 - Date.now() % 60000;
  if (remaining < 8000) await new Promise(resolve => setTimeout(resolve, remaining + 50));
  env.D1_RATE_LIMIT_ENABLED = 'true';
  for (let n = 0; n < 10; n++) await call(b, 'report', { target: a.member_id, reason: 'spam' });
  assert.equal((await call(b, 'report', { target: a.member_id, reason: 'spam' }, 429)).code, 'share_rate_limited');
  env.D1_RATE_LIMIT_ENABLED = 'false';
  assert.equal((await get('SELECT COUNT(*) AS n FROM task38_reports')).n, 1);
  for (const table of ['task38_rooms', 'task38_members', 'task38_messages', 'task38_reports', 'task33_idempotency_records']) {
    const dump = JSON.stringify((await db.prepare('SELECT * FROM ' + table).all()).results);
    for (const secret of [text, a.secret, b.secret, a.token, b.token, fields.invite, fields.password]) {
      assert.ok(!dump.includes(secret), 'sensitive value in ' + table);
    }
  }
  console.log('ok - asynchronous decryption, full-size payload, tamper and wrong-key rejection, D1 minimization');

  await sql(`INSERT INTO task36_clipboard_items(id,user_id,item_type,created_at,updated_at,expires_at)
    VALUES (?1,?2,'text',?3,?3,?4)`, uid(), owner.id, now, expires).run();
  const info = await getPrivacyOverview({ env }, owner);
  const counts = info.categories.find(category => category.key === 'temporary').cloud_counts;
  assert.equal(counts.room_messages, 2);
  assert.equal(counts.clipboard_items, 1);
  assert.equal(counts.active_download_grants, 0);
  const beforeRemoval = await seal(a, 'stale');
  await manage(a, 'remove', { target: b.member_id });
  const removed = await call(b, 'sync', { after: 2, epoch: 2 }, 403);
  assert.equal(removed.code, 'member_removed');
  await call(b, 'send', await seal(b, 'outbox'), 403);
  await call(b, 'join', join, 403);
  const after = await refresh(a);
  assert.equal(after.invite_active, false);
  assert.equal(after.members.filter(m => !m.removed).length, 1);
  assert.equal((await call(a, 'send', beforeRemoval, 409)).code, 'epoch_changed');
  assert.equal((await call(a, 'send', { ...beforeRemoval, epoch: a.epoch }, 409)).code, 'recipient_mismatch');
  const next = await seal(a, 'future');
  await call(a, 'send', next);
  const latest = (await sync(a, 2, a.epoch)).messages[0];
  await assert.rejects(pgp.open(b, b.key, b.roster, latest));
  assert.equal(await pgp.open(a, a.key, a.roster, latest), 'future');
  assert.equal((await manage(a, 'invite', { invite: fields.invite }, 403)).code, 'invite_revoked');
  const newInvite = await pgp.invitation(a.id, a.key);
  await manage(a, 'invite', { invite: newInvite.invite });
  a.fragment = newInvite.fragment;
  const renewed = { ...await joinFields(a, b), password: fields.password };
  assert.equal((await call(b, 'join', renewed, 403)).code, 'member_removed');
  await call(c, 'join', { ...await joinFields(a, c), password: fields.password });
  await manage(a, 'revoke');
  assert.equal((await refresh(c)).invite_active, false);
  await refresh(a);
  const [outA, outC] = await Promise.all([seal(a, 'A'), seal(c, 'C')]);
  const [ackA, ackC] = await Promise.all([call(a, 'send', outA), call(c, 'send', outC)]);
  assert.notEqual(ackA.seq, ackC.seq);
  assert.deepEqual((await sync(a)).messages.map(m => m.seq), [3, 4, 5]);
  assert.equal((await call(a, 'send', packet, 410)).code, 'message_removed');
  await manage(c, 'leave');
  await call(c, 'sync', { after: 0, epoch: 0 }, 403);
  await manage(a, 'clear');
  const cleared = await sync(a);
  assert.equal(cleared.messages.length, 0);
  assert.equal(cleared.floor, 6);
  await call(a, 'send', outA, 410);
  await api('/api/temporary/room/manage', owner, { protocol, id, action: 'close' });
  assert.equal((await call(a, 'sync', { after: 0, epoch: 0 }, 410)).code, 'room_closed');
  await call(a, 'send', packet, 410);
  for (const table of ['task38_members', 'task38_reports', 'task38_messages', 'task38_revoked_invites']) {
    assert.equal((await get('SELECT COUNT(*) AS n FROM ' + table)).n, 0);
  }
  console.log('ok - revocation, future secrecy, concurrent clients, FIFO receipts, clear, close with lost key');

  const temporary = await device('r38_' + uid(), owner);
  await call(temporary, 'create', await createFields(temporary), 201);
  await refresh(temporary);
  const testPacket = await seal(temporary, 'expiry');
  await call(temporary, 'send', testPacket);
  await sql("UPDATE task38_rooms SET expires_at='2020-01-01T00:00:00Z' WHERE id=?1", temporary.id).run();
  assert.equal((await call(temporary, 'sync', { after: 0, epoch: 0 }, 410)).code, 'room_expired');
  await call(temporary, 'send', testPacket, 410);
  const result = await runPrivacyRetentionCleanup({ env }, { includeLegacyShareSweep: false });
  assert.equal(result.summary.encrypted_rooms_expired, 1);
  assert.equal((await get('SELECT COUNT(*) AS n FROM task38_messages')).n, 0);
  const d = await device('r38_' + uid(), owner);
  const e = await device(d.id, other);
  await call(d, 'create', await createFields(d), 201);
  await call(e, 'join', await joinFields(d, e));
  await refresh(e);
  await call(e, 'send', await seal(e, 'erasure'));
  const erased = await eraseEncryptedRooms(db, other.id);
  assert.deepEqual((await sync(d, 1, e.epoch)).purged, [1]);
  assert.equal(erased.messages, 1);
  assert.equal(erased.members, 1);
  assert.equal((await sync(d)).messages.length, 0);
  await call(e, 'sync', { after: 0, epoch: 0 }, 403);
  assert.equal((await eraseEncryptedRooms(db, owner.id)).rooms, 1);
  assert.equal((await get('SELECT COUNT(*) AS n FROM task38_members')).n, 0);
  console.log('ok - expiry, scheduled cleanup without legacy sweeps, privacy erasure and count isolation');

  const long = await device('r38_' + uid(), owner);
  await call(long, 'create', await createFields(long), 201);
  await refresh(long);
  for (let i = 1; i <= 27; i += 1) await call(long, 'send', await seal(long, 'message ' + i));
  const page1 = await sync(long);
  assert.equal(page1.more, true);
  const page2 = await sync(long, page1.messages.at(-1).seq, long.epoch);
  assert.equal(page2.more, false);
  assert.deepEqual([...page1.messages, ...page2.messages].map(row => row.seq), Array.from({ length: 27 }, (_, i) => i + 1));
  await updatePrivacyConsent({ env }, owner, { consent_key: 'active_shares_and_grants', granted: false });
  assert.equal((await call(long, 'sync', { after: 0, epoch: 0 }, 410)).code, 'room_closed');
  const last = await device('r38_' + uid(), owner);
  await call(last, 'create', await createFields(last), 201);
  await refresh(last);
  await call(last, 'send', await seal(last, 'account cleanup'));
  await executeAccountErasure(db, null, owner);
  assert.equal((await get('SELECT COUNT(*) AS n FROM task38_messages')).n, 0);
  assert.equal((await get('SELECT COUNT(*) AS n FROM task38_members')).n, 0);
  assert.equal((await get('SELECT COUNT(*) AS n FROM task38_rooms WHERE owner_user_id IS NOT NULL')).n, 0);
  console.log('ok - paginated recovery, revocation of all shares and account closure');
} finally {
  await runtime.dispose();
}
