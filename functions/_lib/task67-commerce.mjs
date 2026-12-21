import { getEffectiveConfigSnapshot, resolveMembershipPlanPriceCents } from './task74-config-runtime.mjs';
import { trySettleInvites } from "./task77-invites.mjs";
import { emitSystemNotification } from "./task34-notifications.mjs";
import { logServerError } from "./server-log.mjs";
import { walletV1 } from "./task68-wallet.mjs";
import { isoNow, PURCHASABLE_PLAN_CODES, Task13Error, validateTrialLanguage } from "./task13-model.mjs";

const DAY = 86400000;
const FULL = "all_access_monthly";
const lifetime = "EXISTS(SELECT 1 FROM task13_user_memberships WHERE user_id=?1 AND plan_code='all_access_lifetime' AND status='active')";
const busy = () => new Task13Error("会员订单正在处理", 409, "membership_busy", true);
const pending = () => new Task13Error("正在核对钱包回执，请稍后刷新", 503, "membership_pending", true);
const declined = error => error === "INSUFFICIENT_FUNDS"
  ? new Task13Error("实付余额不足，订单未扣款", 409, "membership_insufficient")
  : new Task13Error("请核对钱包关联及会员订单", 409, "membership_review");

export function walletEnabled(env) {
  return env.TASK67_WALLET_ENABLED === "true" && env.DS_SHARED_WALLET_ENABLED === "true";
}

export function renewChoice(value) {
  if (value !== undefined && typeof value !== "boolean") throw new Task13Error("续费设置无效", 400, "renew_invalid");
  return value === false ? 0 : 1;
}

export async function checkPurchase(db, userId) {
  if ((await db.prepare("SELECT " + lifetime + " AS held").bind(userId).first()).held)
    throw new Task13Error("已有全功能永久会员", 409, "membership_permanent");
}

export async function subscriptions(db, user) {
  const { results } = await db.prepare(`SELECT plan,language,due,enabled,membership_id FROM task67_subscriptions
    WHERE user_id=? AND EXISTS(SELECT 1 FROM task13_user_memberships m
      WHERE m.id=task67_subscriptions.membership_id AND m.status!='cancelled') ORDER BY due`).bind(user.id).all();
  const orders = await db.prepare(`SELECT id,plan,language,kind,amount,state,created,
    COALESCE((SELECT SUM(micros) FROM task67_credits WHERE operation_id=o.id),0) AS credited
    FROM task67_operations o WHERE user_id=? ORDER BY created DESC LIMIT 30`).bind(user.id).all();
  const gifts = await db.prepare(`SELECT m.plan_code AS plan,c.language,c.days,r.redeemed,m.starts_at,m.expires_at,m.status
    FROM task67_redemptions r JOIN task67_codes c ON c.id=r.code_id
    JOIN task13_user_memberships m ON m.id=r.membership_id AND m.user_id=r.user_id
    WHERE r.user_id=? ORDER BY r.redeemed DESC LIMIT 50`).bind(user.id).all();
  return { subscriptions: results, operations: orders.results, gifts: gifts.results };
}

export async function changeRenewal(db, user, { membership_id, enabled }) {
  if (typeof enabled !== "boolean" || typeof membership_id !== "string") throw new Task13Error("续费设置无效", 400, "renew_invalid");
  const now = isoNow();
  const result = await db.prepare(`UPDATE task67_subscriptions SET enabled=?3,updated=?4
    WHERE user_id=?1 AND membership_id=?2 AND (?3=0 OR (due>?4 AND NOT ${lifetime}
      AND EXISTS(SELECT 1 FROM task13_user_memberships WHERE id=?2 AND user_id=?1 AND status='active')))
    AND NOT EXISTS(SELECT 1 FROM task67_operations WHERE user_id=?1 AND state='pending')`)
    .bind(user.id, membership_id, Number(enabled), now).run();
  if (!result.meta.changes) throw new Task13Error("无法更改该续费记录", 409, "renew_unavailable");
  return subscriptions(db, user);
}

export function prorate(micros, start, end, at) {
  const duration = Date.parse(end) - Date.parse(start);
  const remaining = Math.min(duration, Math.max(0, Date.parse(end) - Date.parse(at)));
  if (!Number.isSafeInteger(micros) || micros < 0 || !Number.isSafeInteger(remaining) || duration <= 0)
    throw new Task13Error("原订单需核对", 409, "membership_review");
  return Number(BigInt(micros) * BigInt(remaining) / BigInt(duration));
}

async function freeze(db, op) {
  const { results } = await db.prepare(`SELECT m.*,f.payment_order_id,p.amount_cents,o.id AS wallet_id,o.amount AS wallet_amount
    FROM task13_user_memberships m
    LEFT JOIN task13_payment_fulfillments f ON f.user_membership_id=m.id AND f.user_id=m.user_id
    LEFT JOIN task13_payment_orders p ON p.id=f.payment_order_id AND p.user_id=m.user_id AND p.status='approved'
    LEFT JOIN task32_membership_refunds r ON r.payment_order_id=p.id
    LEFT JOIN task67_operations o ON o.id=m.id AND o.user_id=m.user_id AND o.state='applied' AND o.kind!='direct'
    WHERE m.user_id=? AND m.status='active' AND m.is_lifetime=0 AND m.expires_at>? AND r.id IS NULL
    ORDER BY m.expires_at`).bind(op.user_id, op.created).all();
  let start = op.created;
  const credits = [];
  const ends = new Map();
  const upgrade = op.plan === FULL && op.kind !== "renewal" && !results.some(m => m.plan_code === FULL);
  for (const m of results) {
    const language = JSON.parse(m.metadata_json).language || "";
    if (m.plan_code === op.plan && language === op.language) start = m.expires_at;
    if (!upgrade || !PURCHASABLE_PLAN_CODES.includes(m.plan_code) || m.plan_code === FULL) continue;
    if (m.source !== "payment" && m.source !== "wallet") continue;
    const amount = m.wallet_id ? m.wallet_amount : m.amount_cents == null ? null : m.amount_cents * 10000;
    // Task13 historically extended end dates but recorded the approval as the start of every renewal.
    const key = m.plan_code + ":" + language;
    const from = ends.get(key) > m.starts_at ? ends.get(key) : m.starts_at;
    ends.set(key, m.expires_at);
    credits.push({ membership: m.id, sourceId: m.wallet_id ? "wallet:" + m.wallet_id : "direct:" + m.payment_order_id,
      amountMicros: prorate(amount, from, m.expires_at, op.created) });
  }
  const snapshot = { start, end: isoNow(new Date(Date.parse(start) + 30 * DAY)), credits };
  await db.prepare("UPDATE task67_operations SET snapshot=? WHERE id=? AND snapshot IS NULL AND state='pending'")
    .bind(JSON.stringify(snapshot), op.id).run();
  return snapshot;
}

async function acquire(db, input) {
  const { user, key, kind, plan, language, amount, renew } = input;
  const now = isoNow();
  const id = crypto.randomUUID();
  const lease = isoNow(new Date(Date.now() + 45000));
  const inserted = await db.prepare(`INSERT OR IGNORE INTO task67_operations
    (user_id,id,request_key,kind,plan,language,amount,renew,state,created,updated,lease)
    SELECT ?1,?2,?3,?4,?5,?6,?7,?8,'pending',?9,?9,?10
    WHERE NOT ${lifetime} AND EXISTS(SELECT 1 FROM task12_users WHERE id=?1 AND banned=0 AND deleted=0 AND role!='super_admin')
    AND ((?4='direct' AND EXISTS(SELECT 1 FROM task13_payment_orders WHERE user_id=?1 AND 'direct:'||id=?3 AND status='user_paid'))
      OR (?4!='direct' AND NOT EXISTS(SELECT 1 FROM task13_payment_orders WHERE user_id=?1 AND status IN ('pending_payment','user_paid','processing') AND (status!='pending_payment' OR expires_at>?9))))
    AND (?4!='renewal' OR EXISTS(SELECT 1 FROM task67_subscriptions WHERE user_id=?1 AND enabled=1
      AND 'renew:'||membership_id=?3 AND plan=?5 AND language=?6 AND due<=?9))`)
    .bind(user, id, key, kind, plan, language, amount, renew, now, lease).run();
  const op = await db.prepare("SELECT * FROM task67_operations WHERE user_id=? AND request_key=?").bind(user, key).first();
  if (!op) {
    await checkPurchase(db, user);
    throw busy();
  }
  if (op.plan !== plan || op.language !== language || op.renew !== renew || op.amount !== amount)
    throw new Task13Error("订单参数不一致", 409, "membership_conflict");
  if (op.state === "declined") throw declined(JSON.parse(op.receipt).error);
  if (op.state === "applied") return op;
  if (!inserted.meta.changes) {
    const claim = await db.prepare(`UPDATE task67_operations SET lease=?,updated=? WHERE id=? AND state='pending' AND lease<=?`)
      .bind(lease, now, op.id, now).run();
    if (!claim.meta.changes) throw busy();
  }
  return { ...op, lease, replay: !inserted.meta.changes };
}

async function prepare(db, env, input, send = walletV1) {
  const op = await acquire(db, input);
  if (op.state === "applied") return op;
  let snapshot;
  try {
    snapshot = op.snapshot ? JSON.parse(op.snapshot) : await freeze(db, op);
    if (snapshot.credits.length > 24) throw declined("INVALID");
  } catch (error) {
    // Only abandon a preflight with no possible remote debit.
    if (!op.snapshot && error.code === "membership_review") {
      await db.prepare("UPDATE task67_operations SET state='declined',receipt=? WHERE id=? AND lease=? AND state='pending'")
        .bind(JSON.stringify({error:"INVALID"}),op.id,op.lease).run();
    }
    throw error;
  }
  const credits = snapshot.credits.filter(c => c.amountMicros > 0).map(({ sourceId, amountMicros }) => ({ sourceId, amountMicros }));
  const amountMicros = op.kind === "direct" ? 0 : op.amount;
  let receipt = null;
  if (amountMicros || credits.length) {
    const request = { subject: op.user_id, operationId: op.id, orderId: op.id, business: "membership",
      quoteId: "membership.v1:" + op.id, action: "membership", amountMicros, credits, autoInit: true };
    if (!walletEnabled(env)) throw pending();
    if (op.replay) receipt = await send(env, { action: "status", operationId: op.id, subject: op.user_id });
    if (!op.replay || receipt?.error === "NOT_FOUND") receipt = await send(env, request);
    if (amountMicros && (receipt?.error === "INSUFFICIENT_FUNDS"
        || (!op.replay && ["INVALID", "FORBIDDEN"].includes(receipt?.error)))) {
      await db.batch([
        db.prepare("UPDATE task67_operations SET state='declined',receipt=?,updated=? WHERE id=? AND state='pending' AND lease=?")
          .bind(JSON.stringify(receipt), isoNow(), op.id, op.lease),
        db.prepare("UPDATE task67_subscriptions SET enabled=0,updated=? WHERE user_id=? AND 'renew:'||membership_id=? AND changes()=1")
          .bind(isoNow(), op.user_id, op.request_key),
      ]);
      throw declined(receipt.error);
    }
    if (receipt?.ok !== true || receipt.state !== "settled" || receipt.paidMicros !== amountMicros ||
        receipt.amountMicros !== amountMicros || receipt.giftMicros !== 0 ||
        receipt.creditMicros !== credits.reduce((sum, c) => sum + c.amountMicros, 0) ||
        ["operationId","orderId","business","quoteId"].some(k => receipt[k] !== request[k])) throw pending();
  }
  return { ...op, snapshot, receipt };
}

export async function directIntent(db, env, row, send) {
  const terms = await db.prepare("SELECT renew FROM task67_direct_terms WHERE order_id=?").bind(row.id).first();
  if (!terms) return null; // Keep pre-migration payment contracts, including historical lifetime orders.
  const op = await prepare(db, env, { user: row.user_id, key: "direct:" + row.id, kind: "direct",
    plan: row.plan_code, language: row.trial_language, amount: row.amount_cents * 10000, renew: terms.renew }, send);
  if (op.state === "applied") throw new Task13Error("充值已完成", 409, "request_already_processed", false, true, "completed");
  return op;
}

// All these statements and the grant run in ONE local D1 batch, after an exact receipt.
export function applyIntent(db, op) {
  const now = isoNow();
  const { credits, end } = op.snapshot;
  const statements = [
    // The NOT NULL constraint aborts the batch if a stale worker lost its lease.
    db.prepare(`UPDATE task67_operations SET state=CASE WHEN state='pending' AND lease=? THEN 'applied' END,
        receipt=?,updated=? WHERE id=?`).bind(op.lease, JSON.stringify(op.receipt), now, op.id),
  ];
  if (credits.length) {
    const json = JSON.stringify(credits);
    statements.push(
      db.prepare(`INSERT INTO task67_credits(source_id,membership_id,operation_id,micros)
        SELECT json_extract(value,'$.sourceId'),json_extract(value,'$.membership'),?,json_extract(value,'$.amountMicros') FROM json_each(?)`).bind(op.id, json),
      db.prepare(`UPDATE task13_user_memberships SET status='cancelled',updated_at=? WHERE user_id=?
        AND id IN (SELECT membership_id FROM task67_credits WHERE operation_id=?)`).bind(now, op.user_id, op.id),
    );
  }
  statements.push(db.prepare(`INSERT INTO task67_subscriptions(user_id,plan,language,membership_id,due,enabled,updated)
    VALUES(?,?,?,?,?,?,?) ON CONFLICT(user_id,plan,language) DO UPDATE SET
    membership_id=excluded.membership_id,due=excluded.due,enabled=excluded.enabled,updated=excluded.updated`)
    .bind(op.user_id, op.plan, op.language, op.id, end, op.renew, now));
  return statements;
}

async function fulfill(db, env, input, send) {
  const op = await prepare(db, env, input, send);
  if (op.state !== "applied") {
    await db.batch([...applyIntent(db, op), db.prepare(`INSERT INTO task13_user_memberships
      (id,user_id,plan_code,starts_at,expires_at,status,source,source_ref,metadata_json,created_at,updated_at)
      VALUES(?,?,?,?,?,'active','wallet',?,?,?,?)`)
      .bind(op.id, op.user_id, op.plan, op.snapshot.start, op.snapshot.end, "wallet:" + op.id,
        JSON.stringify({ language: op.language }), op.created, isoNow())]);
  }
  await trySettleInvites(env);
  if (env.WYJ_DB) {
    const renewed = op.kind === "renewal";
    try {
      const plan = await db.prepare("SELECT name FROM task13_membership_plans WHERE code=?").bind(op.plan).first("name");
      await emitSystemNotification(env, {
        userId: op.user_id, sourceEvent: renewed ? "membership_renewed" : "membership_activated",
        eventKey: "membership-wallet:" + op.id, template: {id: renewed ? "renewed" : "activated", order: op.id, plan},
        title: renewed ? "会员续费成功" : "会员开通成功",
        body: `${plan} · ${op.amount / 1000000} CNY · ${op.id}`,
      });
    } catch (error) {
      logServerError("membership_notification_failed", error);
    }
  }
  return { operation_id: op.id, state: "applied" };
}

async function catalogAmount(db, code) {
  if (!PURCHASABLE_PLAN_CODES.includes(code)) throw new Task13Error("会员方案不可购买", 400, "plan_retired");
  const row = await db.prepare("SELECT price_cents FROM task13_membership_plans WHERE code=? AND purchasable=1 AND lifetime=0 AND currency='CNY'").bind(code).first();
  if (!row || row.price_cents <= 0 || (code === FULL && row.price_cents !== 3000)) throw new Task13Error("会员方案不可购买", 409, "plan_invalid");
  const current = await getEffectiveConfigSnapshot(db);
  return resolveMembershipPlanPriceCents(code, row.price_cents, current.config) * 10000;
}

export async function purchase(db, env, user, input, send) {
  if (!walletEnabled(env)) throw new Task13Error("钱包暂未开放", 503, "wallet_disabled");
  if (typeof input.key !== "string" || !/^[a-zA-Z0-9_-]{16,64}$/.test(input.key)) throw new Task13Error("订单号无效", 400, "identifier_invalid");
  const key = "buy:" + input.key;
  const prior = await db.prepare("SELECT amount FROM task67_operations WHERE user_id=? AND request_key=?").bind(user.id,key).first();
  const amount = prior?.amount ?? await catalogAmount(db, input.plan);
  if (!prior && input.expected_cents !== undefined && input.expected_cents !== amount / 10000) {
    throw new Task13Error("会员价格已变化，请刷新后重新确认", 409, "membership_price_changed");
  }
  return fulfill(db, env, { user: user.id, key, kind: "wallet", plan: input.plan,
    language: validateTrialLanguage(input.plan, input.trial_language), amount,
    renew: renewChoice(input.auto_renew) }, send);
}

export async function runMembershipCycles(env, send) {
  if (!walletEnabled(env)) return { checked: 0, failed: 0 };
  const db = env.WYJ_DB;
  const now = isoNow();
  const pendingRows = await db.prepare(`SELECT * FROM task67_operations WHERE state='pending'
    AND lease<=? AND kind!='direct' ORDER BY updated LIMIT 10`).bind(now).all();
  const due = await db.prepare(`SELECT s.* FROM task67_subscriptions s JOIN task12_users u ON u.id=s.user_id
    WHERE enabled=1 AND due<=?1 AND u.banned=0 AND u.deleted=0
    AND NOT EXISTS(SELECT 1 FROM task13_payment_orders WHERE user_id=s.user_id AND
      (status IN ('user_paid','processing') OR (status='pending_payment' AND expires_at>?1)))
    AND NOT EXISTS(SELECT 1 FROM task67_operations WHERE user_id=s.user_id AND state='pending')
    ORDER BY due LIMIT 10`).bind(now).all();
  let failed = 0;
  for (const row of [...pendingRows.results, ...due.results]) {
    try {
      await fulfill(db, env, { user: row.user_id, key: row.request_key || "renew:" + row.membership_id,
        kind: row.kind || "renewal", plan: row.plan, language: row.language,
        amount: row.amount || await catalogAmount(db, row.plan), renew: row.renew ?? 1 }, send);
    } catch (error) {
      if (error.code !== "membership_insufficient") failed++;
    }
  }
  return { checked: pendingRows.results.length + due.results.length, failed };
}
