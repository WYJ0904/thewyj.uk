import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { Miniflare } from "miniflare";
import { onRequest } from "../functions/api/[[path]].js";
import { sessionStorageKey } from "../functions/_lib/task12-crypto.mjs";
import { normalizeSearchText, hktDateInfo } from "../functions/_lib/task35-search.mjs";

const ROOT = process.cwd();
const MIGRATIONS_DIR = path.join(ROOT, "cloudflare", "migrations");

async function loadMigrations(db) {
  const files = (await fs.readdir(MIGRATIONS_DIR))
    .filter((f) => /^\d{4}_.+\.sql$/.test(f))
    .sort();
  for (const file of files) {
    const sql = await fs.readFile(path.join(MIGRATIONS_DIR, file), "utf8");
    await db.exec(sql.replace(/\r?\n/g, " "));
  }
}

async function apiReq(env, method, route, { token = "", lang } = {}) {
  const headers = { Origin: "http://127.0.0.1:8788" };
  if (token) headers["X-Session-Token"] = token;
  if (lang) headers["X-Aeris-Display-Language"] = lang;
  const req = new Request(`http://127.0.0.1:8788${route}`, { method, headers });
  const res = await onRequest({
    request: req,
    env,
    data: { requestId: `t35-${Date.now()}-${Math.random()}` },
    waitUntil: () => {},
  });
  const text = await res.text();
  return { status: res.status, json: text ? JSON.parse(text) : null };
}

const mf = new Miniflare({
  modules: true,
  script: "export default { fetch() { return new Response('ok'); } };",
  d1Databases: { WYJ_DB: "wyj-t35-test" },
});

try {
  const db = await mf.getD1Database("WYJ_DB");
  await loadMigrations(db);

  const env = {
    WYJ_DB: db,
    WYJ_ENVIRONMENT: "development",
    CLOUD_FOUNDATION_ENABLED: "true",
    CLOUD_READS_ENABLED: "true",
    CLOUD_WRITES_ENABLED: "true",
    TASK11_CLOUD_READS_ENABLED: "true",
    TASK12_CLOUD_ACCOUNTS_ENABLED: "true",
    TASK13_CLOUD_READS_ENABLED: "true",
    TASK16_CLOUD_READS_ENABLED: "true",
    TASK21_NOTIFICATION_READS_ENABLED: "true",
    TASK25_FEATURE_FLAGS_ENABLED: "true",
    D1_RATE_LIMIT_ENABLED: "false",
  };

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const oldMs = nowMs - 45 * 86400_000;
  const oldIso = new Date(oldMs).toISOString();
  const futureIso = new Date(nowMs + 7 * 86400_000).toISOString();
  const pastIso = new Date(nowMs - 3600_000).toISOString();
  const todayYmd = hktDateInfo(nowMs).ymd;

  // Seed users & sessions
  const users = [
    { id: "t35-user-a", username: "t35usera", role: "user", tok: "tok-t35-a", plan: "all_access_lifetime", life: 1 },
    { id: "t35-user-b", username: "t35userb", role: "user", tok: "tok-t35-b", plan: "trial_single_language", life: 0 },
  ];
  await db.prepare(
    `INSERT OR IGNORE INTO task13_membership_plans (code, name, price_cents, currency, lifetime, duration_months, purchasable, priority, description, updated_at)
     VALUES ('all_access_lifetime', '全功能永久', 10000, 'CNY', 1, 0, 1, 90, 't35', ?1),
            ('trial_single_language', '单语言试用', 100, 'CNY', 0, 1, 1, 10, 't35', ?1)`,
  ).bind(nowIso).run();

  for (const u of users) {
    await db.prepare(
      `INSERT INTO task12_users (id, username, username_normalized, password_hash, password_scheme, password_iterations, role, registered_at, created_at, updated_at, source_updated_at)
       VALUES (?1, ?2, ?2, 'hash', 'pbkdf2_sha256', 100000, ?3, ?4, ?4, ?4, ?4)`,
    ).bind(u.id, u.username, u.role, nowIso).run();
    await db.prepare(
      `INSERT INTO task12_sessions (token_digest, user_id, session_version, created_at, last_seen_at, expires_at, client_kind)
       VALUES (?1, ?2, 1, ?3, ?3, ?4, 'browser')`,
    ).bind(await sessionStorageKey(u.tok), u.id, nowIso, futureIso).run();
    await db.prepare(
      `INSERT INTO task13_user_memberships (id, user_id, plan_code, starts_at, expires_at, is_lifetime, status, source, source_ref, created_by, metadata_json, created_at, updated_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, 'active', 'test', '', 'test', '{}', ?4, ?4)`,
    ).bind(`mem-${u.id}`, u.id, u.plan, nowIso, u.life ? "" : futureIso, u.life).run();
  }

  // Seed Finance metadata & transactions for User A
  await db.prepare(
    `INSERT INTO task16_metadata (key, value, updated_at) VALUES ('schema_version', '5', ?1)
     ON CONFLICT(key) DO UPDATE SET value = '5', updated_at = excluded.updated_at`,
  ).bind(nowIso).run();
  await db.prepare(
    `INSERT INTO task21_metadata (key, value, updated_at) VALUES ('schema_version', '9', ?1)
     ON CONFLICT(key) DO UPDATE SET value = '9', updated_at = excluded.updated_at`,
  ).bind(nowIso).run();
  await db.prepare(
    `INSERT INTO task11_metadata (key, value, updated_at) VALUES ('schema_version', '1', ?1)
     ON CONFLICT(key) DO UPDATE SET value = '1', updated_at = excluded.updated_at`,
  ).bind(nowIso).run();

  await db.prepare(
    `INSERT INTO task16_finance_categories (id, user_id, name, applies_to, color, status, revision, sync_version, created_at, updated_at, deleted_at)
     VALUES ('cat_food_t35', 't35-user-a', '餐饮', 'expense', '#2563eb', 'active', 1, 1, ?1, ?1, '')`,
  ).bind(nowIso).run();

  await db.prepare(
    `INSERT INTO task16_finance_transactions (
       id, user_id, direction, amount_minor, currency, category_id, merchant, counterparty, note,
       occurred_at_ms, source_kind, reconciliation_state, status, revision, sync_version, created_at, updated_at, deleted_at
     ) VALUES
       ('tx_t35_starbucks', 't35-user-a', 'expense', 3850, 'CNY', 'cat_food_t35', '星巴克 Coffee', 'Starbucks', '早餐美式咖啡', ?1, 'manual', 'confirmed', 'active', 1, 1, ?2, ?2, ''),
       ('tx_t35_usd_cloud', 't35-user-a', 'expense', 4200, 'USD', 'cat_food_t35', 'Cloudflare Pro', 'CF', '月度订阅', ?3, 'manual', 'confirmed', 'active', 1, 2, ?4, ?4, ''),
       ('tx_t35_jpy_train', 't35-user-a', 'expense', 3200, 'JPY', 'cat_food_t35', '山手線 Suica', 'JR East', '交通充值', ?1, 'manual', 'confirmed', 'active', 1, 3, ?2, ?2, ''),
       ('tx_t35_deleted', 't35-user-a', 'expense', 9900, 'CNY', 'cat_food_t35', 'DeletedSecretMerchant', 'X', '不应搜出', ?1, 'manual', 'confirmed', 'deleted', 1, 4, ?2, ?2, ?2)`,
  ).bind(nowMs, nowIso, oldMs, oldIso).run();

  await db.prepare(`UPDATE task16_finance_transactions SET amount_exponent = 0 WHERE id = 'tx_t35_jpy_train'`).run();

  // Seed pending finance event + candidate for User A (structured fields only, zero raw text)
  await db.prepare(
    `INSERT INTO task21_notification_events (
       event_id, user_id, device_id, fingerprint, source_package, source_type, event_type, parse_status,
       direction, amount_minor, currency, payment_channel, merchant, counterparty, confidence,
       occurred_at_ms, received_at_ms, candidate_id, finance_transaction_id, status, created_at, updated_at
     ) VALUES ('evt_t35_pdd', 't35-user-a', 'dev_t35_0001', ?1, 'com.tencent.mm', 'notification', 'transaction', 'candidate',
       'expense', 6800, 'CNY', 'wechat', '拼多多百亿补贴', 'PDD', 900, ?2, ?2, 'cand_t35_pdd', '', 'active', ?3, ?3)`,
  ).bind("a".repeat(64), nowMs, nowIso).run();
  await db.prepare(
    `INSERT INTO task21_notification_candidates (
       id, user_id, event_id, direction, amount_minor, currency, merchant, counterparty,
       payment_channel, occurred_at_ms, confidence, status, finance_transaction_id, created_at, updated_at
     ) VALUES ('cand_t35_pdd', 't35-user-a', 'evt_t35_pdd', 'expense', 6800, 'CNY', '拼多多百亿补贴', 'PDD', 'wechat', ?1, 900, 'pending', '', ?2, ?2)`,
  ).bind(nowMs, nowIso).run();

  // Seed Task34 notifications for User A & User B, plus deleted/expired/admin alerts
  await db.prepare(
    `INSERT INTO task27_notifications (
       id, user_id, message_type, title, body, event_key, created_at,
       category, priority, source_event, action_route, action_label, archived_at, deleted_at, expires_at, updated_at
     ) VALUES
       ('notif_t35_a_inbox', 't35-user-a', 'membership_expiring', '会员即将到期提醒', '您的月度套餐将在 2 天后到期，点击可续费', 'k1', ?1, 'membership', 'normal', 'membership_expiring', '/recharge', '查看会员', '', '', '', ?1),
       ('notif_t35_a_arch', 't35-user-a', 'backup_export_created', '加密备份导出完成', '已生成账户备份 Archive-Dec07', 'k2', ?2, 'backup', 'normal', 'backup_export_created', '/account#data', '打开备份', ?1, '', '', ?1),
       ('notif_t35_a_del', 't35-user-a', 'system_notice', 'DeletedNotifTitle', '不应被搜出的已删除消息', 'k3', ?1, 'system', 'low', 'system_notice', '', '', '', ?1, '', ?1),
       ('notif_t35_a_exp', 't35-user-a', 'system_notice', 'ExpiredNotifTitle', '不应被搜出的已过期消息', 'k4', ?1, 'system', 'low', 'system_notice', '', '', '', '', ?3, ?1),
       ('notif_t35_b_priv', 't35-user-b', 'account_security', 'UserBPrivateNotice', '用户B专属私有通知', 'k5', ?1, 'security', 'high', 'account_security', '/account#security', '安全中心', '', '', '', ?1)`,
  ).bind(nowIso, oldIso, pastIso).run();

  await db.prepare(
    `INSERT INTO task31_alert_incidents (
       id, rule_key, status, severity, title, summary, opened_at, last_triggered_at, cooldown_until, updated_at
     ) VALUES ('alert_internal_1', 'api_5xx_rate_high', 'open', 'critical', 'INTERNAL_OPS_SECRET_ALERT', 'INTERNAL_OPS_SECRET_ALERT', ?1, ?1, ?1, ?1)`,
  ).bind(nowIso).run();

  // Seed Task11 wrong_book for User A (English + Japanese) & User B
  const b64 = (s) => Buffer.from(s, "utf8").toString("base64url");
  const recAEn = `v1|wrong|${b64("默认档案")}|${b64("current")}|${b64("abandon")}`;
  const recAJa = `v1|wrong|${b64("日语冲刺")}|${b64("history")}|${b64("ありがとう")}`;
  const recBOther = `v1|wrong|${b64("默认档案")}|${b64("current")}|${b64("OtherUserSecretWord")}`;

  await db.prepare(
    `INSERT INTO task11_learning_sync_records (
       user_id, data_type, record_id, payload_json, updated_at, deleted, client_id, client_version, server_version, created_at, server_updated_at
     ) VALUES
       ('t35-user-a', 'wrong_book', ?1, ?2, ?3, 0, 'client_t35_dev', 'v1', 1, ?3, ?3),
       ('t35-user-a', 'wrong_book', ?4, ?5, ?6, 0, 'client_t35_dev', 'v1', 2, ?6, ?6),
       ('t35-user-b', 'wrong_book', ?7, ?8, ?3, 0, 'client_t35_dev', 'v1', 1, ?3, ?3)`,
  ).bind(
    recAEn,
    JSON.stringify({ word: "abandon", language: "english", question_type: "meaning", correct_answer: "放弃；抛弃", last_answer: "保留", wrong_count: 3, last_time: nowIso }),
    nowIso,
    recAJa,
    JSON.stringify({ word: "ありがとう", language: "japanese", question_type: "dictation", correct_answer: "谢谢", last_answer: "すみません", wrong_count: 2, last_time: oldIso }),
    oldIso,
    recBOther,
    JSON.stringify({ word: "OtherUserSecretWord", language: "english", question_type: "meaning", correct_answer: "机密", last_answer: "错", wrong_count: 1, last_time: nowIso }),
  ).run();

  // Assertions
  // 1. Auth & Validation
  assert.equal((await apiReq(env, "GET", "/api/search?q=Starbucks")).status, 401);
  assert.equal((await apiReq(env, "POST", "/api/search?q=Starbucks", { token: "tok-t35-a" })).status, 405);
  assert.equal((await apiReq(env, "GET", "/api/search?type=bad", { token: "tok-t35-a" })).status, 400);
  assert.equal((await apiReq(env, "GET", "/api/search?range=year", { token: "tok-t35-a" })).status, 400);
  assert.equal((await apiReq(env, "GET", "/api/search?extra=1", { token: "tok-t35-a" })).status, 400);

  // 2. Finance multi-currency, full-width, case-insensitive, date, note, category search
  const s1 = await apiReq(env, "GET", "/api/search?q=%EF%BC%B3%EF%BD%94%EF%BD%81%EF%BD%92%EF%BD%82%EF%BD%95%EF%BD%83%EF%BD%8B%EF%BD%93", { token: "tok-t35-a" });
  assert.equal(s1.status, 200);
  assert.ok(s1.json.results.some((r) => r.id === "fin_tx:tx_t35_starbucks"));

  const sAmt = await apiReq(env, "GET", `/api/search?q=${encodeURIComponent("¥38.5")}`, { token: "tok-t35-a" });
  assert.ok(sAmt.json.results.some((r) => r.id === "fin_tx:tx_t35_starbucks"));

  const sUsd = await apiReq(env, "GET", `/api/search?q=${encodeURIComponent("$42")}`, { token: "tok-t35-a" });
  assert.ok(sUsd.json.results.some((r) => r.id === "fin_tx:tx_t35_usd_cloud"));

  const sJpy = await apiReq(env, "GET", `/api/search?q=${encodeURIComponent("3200円")}`, { token: "tok-t35-a" });
  assert.ok(sJpy.json.results.some((r) => r.id === "fin_tx:tx_t35_jpy_train"));

  const sDate = await apiReq(env, "GET", `/api/search?q=${encodeURIComponent(todayYmd)}&type=finance`, { token: "tok-t35-a" });
  assert.ok(sDate.json.results.some((r) => r.id === "fin_tx:tx_t35_starbucks"));
  assert.ok(!sDate.json.results.some((r) => r.id === "fin_tx:tx_t35_usd_cloud"), "45-day-old USD tx must not match today date");

  // Pending candidate
  const sCand = await apiReq(env, "GET", `/api/search?q=${encodeURIComponent("拼多多")}`, { token: "tok-t35-a" });
  assert.ok(sCand.json.results.some((r) => r.id === "fin_cand:cand_t35_pdd" && r.target.subView === "pending"));

  // Deleted transaction excluded
  const sDelTx = await apiReq(env, "GET", `/api/search?q=DeletedSecretMerchant`, { token: "tok-t35-a" });
  assert.equal(sDelTx.json.results.length, 0);

  // 3. Notifications: inbox + archived included, deleted + expired excluded
  const sNotif = await apiReq(env, "GET", `/api/search?q=${encodeURIComponent("Archive-Dec07")}&type=notification`, { token: "tok-t35-a" });
  assert.ok(sNotif.json.results.some((r) => r.id === "notif:notif_t35_a_arch" && r.target.filter === "archived"));

  const sNotifDelExp = await apiReq(env, "GET", `/api/search?q=DeletedNotifTitle&type=notification`, { token: "tok-t35-a" });
  assert.equal(sNotifDelExp.json.results.length, 0);
  const sNotifExp = await apiReq(env, "GET", `/api/search?q=ExpiredNotifTitle&type=notification`, { token: "tok-t35-a" });
  assert.equal(sNotifExp.json.results.length, 0);

  // 4. Learning / Wrong book (English + Japanese + multi-profile)
  const sWrongEn = await apiReq(env, "GET", `/api/search?q=${encodeURIComponent("Abandon")}`, { token: "tok-t35-a" });
  const hitEn = sWrongEn.json.results.find((r) => r.domain === "learning" && r.target.word === "abandon");
  assert.ok(hitEn && hitEn.target.language === "english" && hitEn.target.scope === "current");

  const sWrongJa = await apiReq(env, "GET", `/api/search?q=${encodeURIComponent("ありがとう")}`, { token: "tok-t35-a" });
  const hitJa = sWrongJa.json.results.find((r) => r.domain === "learning" && r.target.word === "ありがとう");
  assert.ok(hitJa && hitJa.target.language === "japanese" && hitJa.target.scope === "history" && hitJa.target.profile === "日语冲刺");

  // 5. Time range & sort
  const sTodayAll = await apiReq(env, "GET", `/api/search?range=today&sort=recent`, { token: "tok-t35-a" });
  assert.ok(sTodayAll.json.results.some((r) => r.id === "fin_tx:tx_t35_starbucks"));
  assert.ok(!sTodayAll.json.results.some((r) => r.id === "fin_tx:tx_t35_usd_cloud"), "45-day-old record excluded in today range");
  assert.ok(!sTodayAll.json.results.some((r) => r.id === "notif:notif_t35_a_arch"), "45-day-old archive excluded in today range");

  // 6. Strict cross-account, entitlement, and admin-alert isolation
  const sAdminLeak = await apiReq(env, "GET", `/api/search?q=INTERNAL_OPS_SECRET_ALERT`, { token: "tok-t35-a" });
  assert.equal(sAdminLeak.json.results.length, 0);
  const sCrossWord = await apiReq(env, "GET", `/api/search?q=OtherUserSecretWord`, { token: "tok-t35-a" });
  assert.equal(sCrossWord.json.results.length, 0);
  const sCrossNotice = await apiReq(env, "GET", `/api/search?q=UserBPrivateNotice`, { token: "tok-t35-a" });
  assert.equal(sCrossNotice.json.results.length, 0);

  // User B has no finance entitlement and cannot see User A data
  const sUserB = await apiReq(env, "GET", `/api/search?q=${encodeURIComponent("星巴克")}`, { token: "tok-t35-b" });
  assert.equal(sUserB.status, 200);
  assert.equal(sUserB.json.capabilities.finance, false);
  assert.equal(sUserB.json.results.length, 0);

  const sUserBOwn = await apiReq(env, "GET", `/api/search?q=UserBPrivateNotice`, { token: "tok-t35-b" });
  assert.equal(sUserBOwn.json.results.length, 1);

  const query='/api/search?type=all&limit=40';
  const rawResult=await apiReq(env,'GET',query,{token:'tok-t35-a'});
  assert.equal(rawResult.status,200);
  const identity=r=>[r.id,r.timestamp_ms,r.score,r.match_tokens,r.target];
  for (const lang of ['en','ja','zh-CN','xx-unknown']) {
    const localized=await apiReq(env,'GET',query,{token:'tok-t35-a',lang});
    assert.equal(localized.status,200);
    const hits=localized.json.results;
    assert.deepEqual(hits.map(identity),rawResult.json.results.map(identity));
    assert.deepEqual(localized.json.counts,rawResult.json.counts);
    for(const hit of hits){
      assert.equal(Object.keys(hit).some(key=>key.startsWith('_')),false);
      assert.doesNotMatch(JSON.stringify(hit),/UserBPrivateNotice|OtherUserSecretWord|INTERNAL_OPS_SECRET_ALERT/);
    }
    if(lang==='zh-CN'||lang==='xx-unknown'){
      assert.deepEqual(hits,rawResult.json.results);
      continue;
    }
    const wrong=hits.find(r=>r.target.word==='ありがとう');
    assert.ok(wrong.subtitle.includes(lang==='en'?'Dictation':'書き取り'));
    assert.ok(wrong.subtitle.includes('日语冲刺'));
    assert.ok(wrong.snippet.includes('谢谢')&&wrong.snippet.includes('すみません'));
    const notice=hits.find(r=>r.id==='notif:notif_t35_a_arch');
    assert.equal(notice.title,rawResult.json.results.find(r=>r.id===notice.id).title);
    assert.ok(notice.subtitle.includes(lang==='en'?'Archived':'アーカイブ済み'));
    for(const [id,cur,number] of [['starbucks','CNY','38.50'],['jpy_train','JPY','3,200'],['usd_cloud','USD','42.00']]){
      const finance=hits.find(r=>r.id==='fin_tx:tx_t35_'+id);
      assert.equal(finance.badge,lang==='en'?'Finance':'家計簿');
      assert.ok(finance.subtitle.includes(cur)&&finance.subtitle.includes(number),cur);
    }
    const isolated=await apiReq(env,'GET',query,{token:'tok-t35-b',lang});
    assert.equal(isolated.json.capabilities.finance,false);
    assert.equal(isolated.json.results.some(r=>r.domain==='finance'||r.target.word==='ありがとう'),false);
  }

  assert.equal(normalizeSearchText("ＡＢＣ　１２３￥"), "abc 123 ¥");
  console.log("Task35 Unified Business Search D1 & API tests PASSED (all assertions green).");
} finally {
  await mf.dispose();
}
