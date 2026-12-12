import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { Miniflare } from "miniflare";
import { onRequest } from "../functions/api/[[path]].js";
import { sessionStorageKey } from "../functions/_lib/task12-crypto.mjs";
import { verifyHomePreferences } from "./task37-home-preferences.mjs";

const mf = new Miniflare({
  cf: false, modules: true, script: "export default { fetch() { return new Response('ok'); } }",
  d1Databases: { WYJ_DB: "task37-isolated" },
});

try {
  const db = await mf.getD1Database("WYJ_DB");
  const dir = new URL("../cloudflare/migrations/", import.meta.url);
  for (const name of (await readdir(dir)).filter(name => /^\d{4}_.+\.sql$/.test(name)).sort()) {
    const sql = await readFile(new URL(name, dir), "utf8");
    await db.exec(sql.replace(/\r?\n/g, " "));
  }
  const env = {
    WYJ_DB: db, WYJ_ENVIRONMENT: "development",
    CLOUD_FOUNDATION_ENABLED: "true", CLOUD_READS_ENABLED: "true", CLOUD_WRITES_ENABLED: "true",
    TASK12_CLOUD_ACCOUNTS_ENABLED: "true", TASK13_CLOUD_READS_ENABLED: "true",
    TASK16_CLOUD_READS_ENABLED: "true", TASK21_NOTIFICATION_READS_ENABLED: "true",
    TASK27_SECURITY_ENABLED: "true", D1_RATE_LIMIT_ENABLED: "true",
  };
  const now = new Date().toISOString();
  const future = new Date(Date.now() + 7 * 86400000).toISOString();
  const past = new Date(Date.now() - 7 * 86400000).toISOString();
  const userA = "t37-user-a", userB = "t37-user-b";
  const tokenA = crypto.randomUUID(), tokenB = crypto.randomUUID();
  const run = (sql, ...args) => db.prepare(sql).bind(...args).run();
  for (const [id, token] of [[userA, tokenA], [userB, tokenB]]) {
    await run(`INSERT INTO task12_users (id,username,username_normalized,password_hash,password_iterations,
      registered_at,created_at,updated_at,source_updated_at) VALUES (?1,?1,?1,'h',310000,?2,?2,?2,?2)`, id, now);
    await run(`INSERT INTO task12_sessions (token_digest,public_id,user_id,client_kind,session_version,created_at,last_seen_at,expires_at)
      VALUES (?1,?2,?2,'browser',1,?3,?3,?4)`, await sessionStorageKey(token), id, now, future);
  }
  await run(`INSERT INTO task13_user_memberships (id,user_id,plan_code,starts_at,is_lifetime,created_at,updated_at)
    VALUES ('t37-plan',?1,'all_access_lifetime',?2,1,?2,?2)`, userA, now);
  await verifyHomePreferences({ db, env, tokenA, tokenB, userA, userB });

  const dt = new Date();
  const from = new Date(dt.getFullYear(), dt.getMonth(), 1).getTime();
  const to = new Date(dt.getFullYear(), dt.getMonth() + 1, 1).getTime();
  const month = `from=${from}&to=${to}`;
  const all = `modules=account,finance,messages,clipboard&${month}`;
  async function request(params, { token = tokenA, method = "GET", flags = {}, headers = {}, status = 200 } = {}) {
    const req = new Request(`http://127.0.0.1/api/dashboard?${params}`, {
      method, headers: { "X-Session-Token": token, "X-Finance-Money-Version": "3", ...headers },
    });
    const jobs = [];
    const res = await onRequest({ request: req, env: { ...env, ...flags }, data: {}, waitUntil: job => jobs.push(job) });
    await Promise.all(jobs);
    const body = await res.json();
    assert.equal(res.status, status, body.code || params);
    assert.match(res.headers.get("Cache-Control"), /no-store/);
    assert.doesNotMatch(JSON.stringify(body), /private_marker|content_text|content_preview|device_key|source_device_id|merchant/);
    return body;
  }
  await request(all, { token: "", status: 401 });
  await request(all, { headers: { "X-Aeris-Session-Context": "stale" }, status: 401 });
  await request(all, { method: "POST", status: 405 });
  for (const bad of ["modules=unknown", "modules=finance", "modules=finance&from=1&to=2", "modules=messages,messages",
    "modules=account&user_id=other", "modules=messages&modules=account", `${all}&amounts=yes`]) {
    await request(bad, { status: 400 });
  }
  const empty = await request(all);
  assert.equal(empty.user_id, userA);
  assert.equal(empty.finance.status, "ok");
  assert.equal(empty.finance.count, 0);
  assert.equal(empty.messages.unread_count, 0);
  assert.deepEqual(empty.clipboard.recent, []);
  assert.equal(empty.account.membership_summary.permanent, true);
  const access = await request("modules=access");
  assert.deepEqual(access.access, { status: "ok", entitlements: empty.account.entitlements });
  assert.equal(access.account, undefined);
  assert.doesNotMatch(JSON.stringify(access), /membership_summary/);
  const sqlTrace = [];
  const tracedDb = {
    prepare(sql) { sqlTrace.push(sql); return db.prepare(sql); },
    batch(sql) { return db.batch(sql); },
  };
  const selected = await request("modules=clipboard", { flags: { WYJ_DB: tracedDb } });
  assert.deepEqual(Object.keys(selected).sort(), ["as_of", "clipboard", "ok", "user_id"]);
  assert.doesNotMatch(sqlTrace.join("\n"), /task13_|task16_|task21_|task27_notifications/);
  sqlTrace.length = 0;

  // More than one transaction page, distinct currencies, refund, review, deleted and out-of-month controls.
  await run(`WITH RECURSIVE seq(i) AS (VALUES(1) UNION ALL SELECT i+1 FROM seq WHERE i<120)
    INSERT INTO task16_finance_transactions (id,user_id,direction,amount_minor,currency,occurred_at_ms,source_kind,created_at,updated_at)
    SELECT 't37-bulk-'||i,?1,'expense',1,'CNY',?2,'manual',?3,?3 FROM seq`, userA, from, now);
  await run(`INSERT INTO task16_finance_transactions (id,user_id,direction,amount_minor,currency,amount_exponent,
    occurred_at_ms,source_kind,status,merchant,created_at,updated_at,currency_review_required) VALUES
    ('t37-income',?1,'income',300,'CNY',2,?2+1,'manual','active','private_marker',?3,?3,0),
    ('t37-refund',?1,'refund',40,'CNY',2,?2+2,'manual','active','',?3,?3,0),
    ('t37-yen-ok',?1,'expense',51,'JPY',0,?4-1,'manual','active','',?3,?3,0),
    ('t37-yen-na',?1,'expense',55,'JPY',NULL,?2+5,'manual','active','',?3,?3,0),
    ('t37-review',?1,'expense',82,'USD',2,?2+6,'manual','active','',?3,?3,1),
    ('t37-delete',?1,'income',822,'CNY',2,?2+7,'manual','deleted','',?3,?3,0),
    ('t37-before',?1,'income',832,'CNY',2,?2-1,'manual','active','',?3,?3,0),
    ('t37-next01',?1,'income',842,'CNY',2,?4,'manual','active','',?3,?3,0),
    ('t37-user-b',?5,'income',888,'CNY',2,?2+7,'manual','active','',?3,?3,0)`, userA, from, now, to, userB);
  await run(`INSERT INTO task21_notification_pending_hints (id,user_id,source_event_id,state,created_at,updated_at) VALUES
    ('t37-hint1',?1,'t37-event1','pending',?2,?2), ('t37-hint2',?1,'t37-event2','ignored',?2,?2),
    ('t37-hint3',?3,'t37-event3','pending',?2,?2)`, userA, now, userB);

  await run(`INSERT INTO task27_notifications (id,user_id,message_type,title,body,event_key,created_at,category,priority,
    archived_at,deleted_at,expires_at,read_at) VALUES
    ('t37-msg1',?1,'security','private_marker','private_marker','1',?2,'security','high','','','',''),
    ('t37-msg2',?1,'sync','n','n','2',?2,'sync','normal','','','',''),
    ('t37-msg3',?1,'sync','n','n','3',?2,'sync','normal',?2,'','',''),
    ('t37-msg4',?1,'sync','n','n','4',?2,'sync','normal','',?2,'',''),
    ('t37-msg5',?1,'sync','n','n','5',?2,'sync','normal','','',?3,''),
    ('t37-msg6',?1,'sync','n','n','6',?2,'sync','normal','','','',?2),
    ('t37-msg7',?4,'sync','n','n','7',?2,'sync','normal','','','','')`, userA, now, past, userB);
  for (const internal of [0, 1]) {
    const id = "t37-admin-" + internal;
    await run(`INSERT INTO admin_messages (id,title,body,sender_user_id,sender_username,sender_role,target_scope,
      idempotency_key,created_at,updated_at,delivery_channel,is_internal_alert,requires_confirmation)
      VALUES (?1,'private_marker','private_marker',?2,'admin','admin','single',?3,?4,?4,'inbox',?5,1)`,
      id, userB, crypto.randomUUID(), now, internal);
    await run("INSERT INTO admin_message_recipients (message_id,user_id,created_at) VALUES (?1,?2,?3)", id, userA, now);
  }
  const webDevice = "web:" + userA;
  await run(`INSERT INTO task36_clipboard_items (id,user_id,item_type,content_text,is_sensitive,state,
    source_device_id,source_platform,created_at,updated_at,expires_at) VALUES
    ('t37-clip1',?1,'link','private_marker',0,'active','android:example','android',?2,?2,?3),
    ('t37-clip2',?1,'text','private_marker',0,'active',?4,'web',?2,?2,?3),
    ('t37-clip3',?1,'text','private_marker',1,'active',?4,'web',?2,?2,?3),
    ('t37-clip4',?1,'text','private_marker',0,'deleted',?4,'web',?2,?2,?3),
    ('t37-clip5',?1,'text','private_marker',0,'recalled',?4,'web',?2,?2,?3),
    ('t37-clip6',?1,'text','private_marker',0,'active',?4,'web',?2,?2,?5),
    ('t37-clip7',?6,'text','private_marker',0,'active','pwa:example','pwa',?2,?2,?3)`,
    userA, now, future, webDevice, past, userB);
  const masked = await request(all, { flags: { WYJ_DB: tracedDb } });
  const writes = sqlTrace.filter(sql => /^\s*(INSERT|DELETE|UPDATE|REPLACE)/i.test(sql));
  assert.equal(writes.filter(sql => /INSERT INTO cloud_rate_limit_windows/i.test(sql)).length, 1);
  assert.ok(writes.every(sql => /cloud_rate_limit_windows/.test(sql)));
  assert.doesNotMatch(JSON.stringify(masked), /_minor|by_currency/);
  assert.deepEqual(masked.finance.recent, []);
  assert.equal(masked.finance.count, 125);
  assert.equal(masked.finance.pending_count, 1);
  assert.equal(masked.finance.review_count, 2);
  assert.deepEqual(masked.messages, { status: "ok", unread_count: 3, important_count: 2, security_count: 1, sync_count: 1 });
  assert.deepEqual(masked.clipboard.recent.map(item => [item.source_platform, item.pending_receive]),
    [["web", false], ["android", true]]);
  assert.equal(masked.clipboard.last_sync_at, "");
  assert.equal(await db.prepare("SELECT COUNT(*) AS n FROM task36_clipboard_receipts").first("n"), 0);
  assert.equal(await db.prepare("SELECT COUNT(*) AS n FROM task36_device_preferences").first("n"), 0);
  const shown = await request(`${all}&amounts=1`);
  assert.deepEqual(shown.finance.by_currency, [
    { currency: "CNY", income_minor: 300, expense_minor: 120, refund_minor: 40, balance_minor: 220 },
    { currency: "JPY", income_minor: 0, expense_minor: 51, refund_minor: 0, balance_minor: -51 },
  ]);
  assert.deepEqual(shown.finance.recent.map(item => item.amount_minor), [51, 40, 300]);
  const legacy = await request(`${all}&amounts=1`, { headers: { "X-Finance-Money-Version": "1" } });
  assert.equal(legacy.finance.code, "currency_client_upgrade_required");
  assert.equal(legacy.messages.status, "ok");
  const other = await request(`${all}&amounts=1`, { token: tokenB });
  assert.equal(other.user_id, userB);
  assert.equal(other.finance.status, "restricted");
  assert.equal(other.messages.unread_count, 1);
  assert.deepEqual(other.clipboard.recent.map(item => item.source_platform), ["pwa"]);
  assert.doesNotMatch(JSON.stringify(other), /_minor|by_currency|t37-user-a/);

  await run(`INSERT INTO task36_clipboard_receipts (item_id,user_id,device_id,received_at)
    VALUES ('t37-clip1',?1,?2,?3)`, userA, webDevice, now);
  assert.equal((await request("modules=clipboard")).clipboard.recent[1].pending_receive, false);
  await run(`UPDATE task36_clipboard_items SET state='recalled' WHERE id='t37-clip1'`);
  assert.equal((await request("modules=clipboard")).clipboard.recent.length, 1);
  await run(`INSERT INTO task36_device_preferences (user_id,device_key,sync_enabled,updated_at) VALUES (?1,?2,0,?3)`, userA, webDevice, now);
  const disabled = await request(all);
  assert.deepEqual(disabled.clipboard, { status: "restricted", code: "clipboard_device_disabled" });
  assert.equal(disabled.finance.status, "ok");
  const failedDeviceRead = await request(all, { flags: { WYJ_DB: {
    ...tracedDb,
    prepare(sql) {
      if (sql.includes("task36_device_preferences")) throw new Error("device preferences unavailable");
      return db.prepare(sql);
    },
  } } });
  assert.equal(failedDeviceRead.clipboard.status, "unavailable");
  assert.equal(failedDeviceRead.clipboard.recent, undefined);
  assert.equal(failedDeviceRead.finance.status, "ok");
  assert.equal((await request(all, { flags: { TASK21_NOTIFICATION_READS_ENABLED: "false" } })).finance.pending_count, null);
  const failure = await request(all, { flags: { TASK13_CLOUD_READS_ENABLED: "false" } });
  assert.equal(failure.finance.status, "unavailable");
  assert.equal(failure.account.status, "unavailable");
  assert.equal(failure.messages.status, "ok");
  await run("UPDATE task16_finance_transactions SET amount_minor=?1 WHERE id='t37-refund'", Number.MAX_SAFE_INTEGER);
  const overflow = await request(`${all}&amounts=1`);
  assert.equal(overflow.finance.status, "unavailable");
  assert.equal(overflow.messages.status, "ok");
  assert.doesNotMatch(JSON.stringify(overflow), /_minor|by_currency/);
  await run("UPDATE task16_finance_transactions SET amount_minor=40 WHERE id='t37-refund'");
  await run(`INSERT INTO task13_user_entitlement_overrides (user_id,entitlement_code,allowed,updated_at)
    VALUES (?1,'finance_access',0,?2)`, userA, now);
  const denied = await request(`${all}&amounts=1`);
  assert.equal(denied.finance.status, "restricted");
  assert.ok(!denied.account.entitlements.includes("finance_access"));
  assert.doesNotMatch(JSON.stringify(denied), /_minor|by_currency/);
  await run("DELETE FROM task13_user_entitlement_overrides WHERE user_id=?1", userA);
  await run(`UPDATE task13_user_memberships SET plan_code='finance_monthly',is_lifetime=0,expires_at=?1 WHERE user_id=?2`, future, userA);
  const timed = await request(all);
  assert.equal(timed.account.membership_summary.expires_at, future);
  assert.equal(timed.finance.status, "ok");
  await run("UPDATE task13_user_memberships SET status='cancelled' WHERE user_id=?1", userA);
  assert.equal((await request(all)).finance.status, "restricted");
  await run("UPDATE task13_user_memberships SET status='active',expires_at=?1 WHERE user_id=?2", past, userA);
  const expired = await request(all);
  assert.equal(expired.account.membership_summary.active, false);
  assert.equal(expired.finance.status, "restricted");
  assert.deepEqual((await request("modules=access")).access, { status: "ok", entitlements: [] });
  assert.equal(await db.prepare("SELECT status FROM task13_user_memberships WHERE id='t37-plan'").first("status"), "active");
  await run("UPDATE task12_sessions SET revoked=1 WHERE user_id=?1", userA);
  await request(all, { status: 401 });
  console.log("PASS Task37 dashboard D1 · account isolation, visibility, monthly units, privacy, inbox and device lifecycle");
} finally {
  await mf.dispose();
}
