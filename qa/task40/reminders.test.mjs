import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { runStudyReminders } from '../../functions/_lib/task40-reminders.mjs';
import { retryPendingNotificationDeliveries } from '../../functions/_lib/task34-notifications.mjs';
import { PLAN_ID } from '../../js/language/study-plan.js';

const encoded = value => Buffer.from(value).toString('base64url');
const date = '2026-12-12T12:00:00.000Z';
const at = Date.parse(date); // Saturday 20:00 Hong Kong
const entry = {
  profile: '默认', language: 'japanese', from: '2026-01-01', goal: 5, review: 1,
  weekly: 4, days: [6], reminder: 'goal', time: '19:58',
};

export async function exerciseReminders(db) {
  const config = JSON.parse(await readFile(new URL('../../wrangler.task30-retention.jsonc', import.meta.url), 'utf8'));
  const env = { ...config.env.preview.vars, WYJ_DB: db };
  const write = (sql, ...args) => db.prepare(sql).bind(...args).run();
  async function put(id, type, key, data, deleted = 0) {
    await write(`INSERT INTO task11_learning_sync_heads(user_id,version,updated_at) VALUES (?1,1,?2)
      ON CONFLICT(user_id) DO UPDATE SET version=version+1`, id, date);
    await write(`INSERT INTO task11_learning_sync_records(user_id,data_type,record_id,payload_json,updated_at,
      deleted,client_id,client_version,server_version,created_at,server_updated_at)
      SELECT ?1,?2,?3,?4,?5,?6,'task40-test','v1',version,?5,?5 FROM task11_learning_sync_heads WHERE user_id=?1
      ON CONFLICT(user_id,data_type,record_id) DO UPDATE SET
        payload_json=excluded.payload_json,deleted=excluded.deleted,server_version=excluded.server_version`,
      id, type, key, JSON.stringify(data), date, deleted);
  }
  async function plan(id, entries = [entry], zone = 'Asia/Hong_Kong') {
    await write(`INSERT OR IGNORE INTO task12_users (id, username, username_normalized, password_hash,
      password_scheme, password_iterations, role, registered_at, created_at, updated_at, source_updated_at)
      VALUES (?1,?1,?1,'','pbkdf2_sha256',100000,'user',?2,?2,?2,?2)`, id, date);
    await put(id, 'learning_config', PLAN_ID, { zone, entries });
  }
  async function history(id, extra = {}, deleted = 0) {
    const payload = { id: 'r1', finishedAt: '2026-12-12T11:50:00Z', language: 'japanese', mode: 'review-history',
      total: 5, skipped: 0, ...extra };
    await put(id, 'test_history', `v1|history|${encoded(entry.profile)}|${encoded(payload.id)}`, payload, deleted);
  }
  const notices = async id => (await db.prepare(`SELECT * FROM task27_notifications
    WHERE user_id=?1 AND source_event='study_reminder' ORDER BY event_key`).bind(id).all()).results;
  const run = async (time = at, overrides = {}) => {
    const result = await runStudyReminders({ ...env, ...overrides }, time);
    assert.equal(result.failed, 0);
    return result;
  };

  // Force keyset pagination past an entire first page of ineligible plans.
  for (let i = 0; i < 32; i++) await plan('early' + i, [{ ...entry, time: '20:01' }]);
  await plan('merged', [entry, { ...entry, language: 'english' }]);
  await plan('done');
  await history('done');
  await plan('rest', [{ ...entry, days: [7] }]);
  await plan('off', [{ ...entry, reminder: 'off' }]);
  await plan('cancelled', [entry, { ...entry, from: '2026-12-12', goal: 0, review: 0, weekly: 0, reminder: 'off' }]);
  await plan('removed');
  await put('removed', 'learning_config', PLAN_ID, {}, 1);
  await plan('banned');
  await write('UPDATE task12_users SET banned=1 WHERE id=?1', 'banned');
  await plan('skipped');
  await history('skipped', { skipped: 1 });
  await plan('review');
  await history('review', { mode: 'normal' });
  await plan('undo');
  await history('undo', {}, 1);
  const initial = await Promise.all([run(), run()]);
  assert.equal(initial[0].checked, 40);
  assert.equal(initial[0].delivered + initial[1].delivered, 4);
  for (const id of ['merged', 'skipped', 'review', 'undo']) assert.equal((await notices(id)).length, 1, id);
  for (const id of ['done', 'rest', 'off', 'cancelled', 'removed', 'banned']) assert.equal((await notices(id)).length, 0, id);
  const [message] = await notices('merged');
  assert.match(message.body, /英语/);
  assert.match(message.body, /日语/);
  assert.equal(message.action_route, '/language');
  assert.equal(message.event_key, 'study:2026-12-12:19:58');
  assert.equal((await run()).delivered, 0);
  await plan('off', [{ ...entry, time: '20:10' }]);
  assert.equal((await run()).delivered, 0);
  await run(at + 15 * 60000);
  assert.equal((await notices('off')).length, 1);
  assert.equal((await notices('early31')).length, 1);

  await plan('late', [{ ...entry, time: '23:59' }]);
  await plan('latecancel', [{ ...entry, time: '23:59' }, { ...entry, from: '2026-12-13', reminder: 'off' }]);
  await run(Date.parse('2026-12-12T16:00:00Z'));
  assert.equal((await notices('late'))[0].event_key, 'study:2026-12-12:23:59');
  assert.equal((await notices('latecancel')).length, 0);
  await plan('dst', [{ ...entry, days: [7], time: '01:30' }], 'America/New_York');
  await run(Date.parse('2026-11-01T05:30:00Z'));
  await run(Date.parse('2026-11-01T06:30:00Z'));
  assert.equal((await notices('dst')).length, 1);
  await plan('dst', [{ ...entry, days: [7], time: '02:30' }], 'America/New_York');
  await run(Date.parse('2026-03-08T07:00:00Z'));
  assert.equal((await notices('dst')).length, 2);

  // Interleave real writes between eligibility reads and the inbox transaction.
  function beforeDelivery(action) {
    return { prepare: sql => db.prepare(sql), batch: async statements => {
      if (statements.length === 2) await action();
      return db.batch(statements);
    } };
  }
  await plan('race');
  await run(at, { WYJ_DB: beforeDelivery(() => plan('race', [{ ...entry, reminder: 'off' }])) });
  assert.equal((await notices('race')).length, 0);
  await plan('race');
  await run(at, { WYJ_DB: beforeDelivery(() => history('race')) });
  assert.equal((await notices('race')).length, 0);
  const receipts = await db.prepare("SELECT COUNT(*) AS n FROM task34_notification_deliveries WHERE user_id='race'").first();
  assert.equal(receipts.n, 0);

  await plan('retry');
  await plan('retryoff');
  const outage = await runStudyReminders({ ...env, WYJ_DB: beforeDelivery(() => { throw Error('D1 unavailable'); }) }, at);
  assert.equal(outage.failed, 2);
  await plan('retryoff', [{ ...entry, reminder: 'off' }]);
  assert.equal((await retryPendingNotificationDeliveries(db)).retried, 0);
  await run(at + 15 * 60000);
  assert.equal((await notices('retryoff')).length, 0);
  assert.equal((await notices('retry')).length, 1);

  // Real Task25 snapshot and language access, using existing Task26 wrong-review projection.
  const due = { ...entry, reminder: 'due' };
  await plan('wrong', [due]);
  const reviewId = 'v1:japanese:meaning:1:日:legacy';
  const key = `v1|wrong|${encoded(entry.profile)}|${encoded('history')}|${encoded('日')}`;
  await put('wrong', 'wrong_book', key, { language: 'japanese', word: '日', review_id: reviewId });
  await run();
  assert.equal((await notices('wrong')).length, 0);
  await write(`UPDATE task25_feature_flags SET enabled=1, kill_switch=0, channels_json='["stable"]',rollout_basis_points=10000
    WHERE flag_key IN ('adaptive_learning','mastery_score','adaptive_review')`);
  await run();
  assert.equal((await notices('wrong')).length, 0);
  await write(`INSERT INTO task13_user_entitlement_overrides(user_id, entitlement_code, allowed, updated_at)
    VALUES ('wrong','language_japanese_access',1,?1)`, date);
  await run(at, { TASK26_ADAPTIVE_LEARNING_ENABLED: 'false' });
  await write("UPDATE task25_feature_flags SET kill_switch=1 WHERE flag_key='adaptive_review'");
  await run();
  assert.equal((await notices('wrong')).length, 0);
  await write("UPDATE task25_feature_flags SET kill_switch=0 WHERE flag_key='adaptive_review'");
  await write(`INSERT INTO task26_wrong_review_states(user_id,profile,language,review_id,last_event_seq,state_json)
    VALUES ('wrong',?1,'japanese',?2,0,?3)`, entry.profile, reviewId, JSON.stringify({ next_review_at: '2026-12-13T01:01:00Z' }));
  await run();
  assert.equal((await notices('wrong')).length, 0);
  await write("UPDATE task26_wrong_review_states SET state_json=?1 WHERE user_id='wrong'",
    JSON.stringify({ next_review_at: '2026-12-12T11:59:00Z' }));
  await run(at, { WYJ_DB: beforeDelivery(() => write(`INSERT INTO task26_wrong_review_events
    (user_id,event_id,attempt_id,profile,language,record_id,review_id,kind,correct,accepted_at,input_digest,algorithm_version)
    VALUES ('wrong','event1','attempt1',?1,'japanese',?2,?3,'answer',1,?4,'digest','wrong-review-v1')`,
    entry.profile, key, reviewId, date)) });
  assert.equal((await notices('wrong')).length, 0);
  await write(`UPDATE task26_wrong_review_states SET state_json=?1,
    last_event_seq=(SELECT MAX(seq) FROM task26_wrong_review_events WHERE user_id='wrong') WHERE user_id='wrong'`,
    JSON.stringify({ next_review_at: '2026-12-12T12:10:00Z' }));
  await run(at + 15 * 60000);
  assert.match((await notices('wrong'))[0].body, /日语有到期错题/);
  await run(at + 15 * 60000);
  assert.equal((await notices('wrong')).length, 1);

  // Multi-device sync can retain more than one browser's 250 wrong-book items.
  // These first 250 have a local review but no server projection, so only the
  // shared reducer can decide that each is still scheduled for tomorrow.
  await plan('longbook', [due]);
  await write(`INSERT INTO task13_user_entitlement_overrides(user_id, entitlement_code, allowed, updated_at)
    VALUES ('longbook','language_japanese_access',1,?1)`, date);
  const prefix = `v1|wrong|${encoded(entry.profile)}|${encoded('history')}|`;
  const book = Array.from({ length: 251 }, (_, i) => {
    const word = '語' + i;
    return { id: prefix + encoded(word), payload: {
      language: 'japanese', word, review_id: `v1:japanese:meaning:${word.length}:${word}:legacy`,
      review: { version: 1, algorithm: 'wrong-review-v1',
        events: [{ id: 'answer-' + i, kind: 'answer', correct: true, at: '2026-12-12T11:59:00Z' }] },
    } };
  }).sort((a, b) => a.id < b.id ? -1 : 1);
  await write(`INSERT INTO task11_learning_sync_records(user_id,data_type,record_id,payload_json,updated_at,
      deleted,client_id,client_version,server_version,created_at,server_updated_at)
    SELECT 'longbook','wrong_book',json_extract(value,'$.id'),json_extract(value,'$.payload'),?2,
      0,'task40-test','v1',1,?2,?2 FROM json_each(?1)`, JSON.stringify(book), date);
  await run();
  assert.equal((await notices('longbook')).length, 0);
  const last = book.at(-1);
  await put('longbook', 'wrong_book', last.id, { ...last.payload, review: { ...last.payload.review, events: [] } });
  await run();
  assert.equal((await notices('longbook')).length, 1, 'The only due item is record 251 in primary-key order');
  await run();
  assert.equal((await notices('longbook')).length, 1);

  await plan('legacy');
  await history('legacy', { finishedAt: undefined, finished_at: '2026-12-12T01:00:00Z' });
  await plan('bad');
  await write("UPDATE task11_learning_sync_records SET payload_json='{' WHERE user_id='bad'");
  await plan('healthy');
  const isolated = await runStudyReminders(env, at);
  assert.equal(isolated.failed, 1);
  assert.equal((await notices('legacy')).length, 0);
  assert.equal((await notices('healthy')).length, 1);
  for(const locale of ['en','ja']){
    const id='locale-'+locale;
    await plan(id,[entry,{...entry,language:'english'}]);
    await write('INSERT INTO task45_display_language(user_id,locale,revision) VALUES(?,?,1)',id,locale);
  }
  await runStudyReminders(env,at);
  for(const [locale,body] of [
    ['en','2026-12-12 · Study goal still pending for Japanese and English.'],
    ['ja','2026-12-12 · 日本語、英語の学習目標がまだ達成されていません。'],
  ]){
    const rows=await notices('locale-'+locale);
    assert.equal(rows.length,1);
    assert.equal(rows[0].event_key,'study:2026-12-12:19:58');
    assert.equal(rows[0].title,'学习提醒');
    assert.equal(rows[0].body,body);
  }
  console.log('PASS Task40 reminders: paging, clock, goals, retries, races, Task25/26 access and Task34 inbox');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { Miniflare } = await import('miniflare');
  const local = JSON.parse(await readFile(new URL('../../wrangler.local.jsonc', import.meta.url), 'utf8'));
  const mf = new Miniflare({
    modules: true, compatibilityDate: local.compatibility_date, d1Databases: ['WYJ_DB'],
    script: "export default { fetch() { return new Response('isolated fixture'); } }",
  });
  try {
    const db = await mf.getD1Database('WYJ_DB');
    const migrations = new URL('../../cloudflare/migrations/', import.meta.url);
    for (const file of (await readdir(migrations)).filter(name => /^\d{4}_.+\.sql$/.test(name)).sort()) {
      await db.exec((await readFile(new URL(file, migrations), 'utf8')).replace(/\r?\n/g, ' '));
    }
    await exerciseReminders(db);
  } finally {
    await mf.dispose();
  }
}
