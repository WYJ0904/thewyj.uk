import { readJsonBounded } from '../functions/_lib/task27-api.mjs';
import { nowIso, stmt } from '../functions/_lib/task27-store.mjs';

const base = 'https://aeris-notifications.internal/ds/recharge-review';
const formalIssuer = 'https://thewyj.uk';
const orderIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u;
const subjectPattern = /^[A-Za-z0-9._:-]{1,80}$/u;
const fixedPresets = new Set([100, 600, 3000, 6800, 12800, 32800, 64800, 88800]);
const messageType = 'ds_recharge_review';
const payloadFields = ['eventId', 'recipient', 'reviewPath', 'orderId', 'provider', 'paidFen', 'giftFen'];
const noStore = { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff' };

const reply = status => new Response(null, { status, headers: noStore });
const hasFields = (value, keys) => value && typeof value === 'object' && !Array.isArray(value)
  && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));

function allowedRecipients(env) {
  try {
    const entries = JSON.parse(env.AERIS_DS_RECHARGE_NOTIFICATION_SUBJECTS ?? '[]');
    if (Array.isArray(entries) && entries.every(entry => typeof entry === 'string' && subjectPattern.test(entry))) {
      return new Set(entries);
    }
  } catch {
    // Incomplete configuration keeps the private service disabled.
  }
  return new Set();
}

function issuerAllowed(issuer, environment) {
  if (environment === 'production') return issuer === formalIssuer;
  try {
    const url = new URL(issuer);
    const local = environment === 'development' && ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
    return issuer === url.origin && issuer !== formalIssuer
      && (url.protocol === 'https:' || local && url.protocol === 'http:');
  } catch {
    return false;
  }
}

export default {
  async fetch(request, env) {
    const environment = env.WYJ_ENVIRONMENT;
    if (!['production', 'preview', 'development'].includes(environment)) return reply(404);
    const formal = environment === 'production';
    if (request.method !== 'POST' || request.url !== base + (formal ? '' : '/synthetic')) return reply(404);

    // The private service binding is the transport authorization. This Worker
    // has no routes, public ingress, workers.dev subdomain, or Preview URL.
    const { WYJ_DB: db, AERIS_DS_SSO_ISSUER: issuer } = env;
    const recipients = allowedRecipients(env);
    if (env.AERIS_DS_RECHARGE_NOTIFICATION_ENABLED !== 'true' || !issuerAllowed(issuer, environment)
      || !db || recipients.size === 0) return reply(503);

    let input;
    try {
      input = await readJsonBounded(request, 2048);
    } catch (error) {
      return reply([400, 413, 415].includes(error?.status) ? error.status : 400);
    }
    if (!hasFields(input, payloadFields) || !hasFields(input.recipient, ['issuer', 'subject'])
      || typeof input.orderId !== 'string' || !orderIdPattern.test(input.orderId)
      || input.eventId !== 'ds-recharge-review:' + input.orderId || input.reviewPath !== '/admin'
      || !['wechat_pay', 'alipay'].includes(input.provider) || !fixedPresets.has(input.paidFen)
      || (input.paidFen === 88800 ? ![11200, 12200].includes(input.giftFen) : input.giftFen !== 0)) return reply(400);
    const subject = input.recipient.subject;
    if (input.recipient.issuer !== issuer || typeof subject !== 'string' || !recipients.has(subject)) return reply(403);
    const provider = input.provider === 'wechat_pay' ? '微信支付' : '支付宝';
    const title = formal ? 'DS 充值待审核' : 'DS 测试充值待审核';
    const body = ['订单 ' + input.orderId,
      provider + ' · 实付 ¥' + (input.paidFen / 100).toFixed(2) + ' · 赠额 ¥' + (input.giftFen / 100).toFixed(2)].join('\n');
    const event = formal ? input.eventId : 'synthetic:' + input.eventId;

    try {
      const [, check] = await db.batch([
        stmt(db, 'INSERT INTO task27_notifications(id,user_id,message_type,title,body,event_key,created_at)'
          + ' SELECT ?2,id,?3,?4,?5,?6,?7 FROM task12_users WHERE id=?1 AND deleted=0 AND banned=0'
          + ' ON CONFLICT(user_id,event_key) DO NOTHING',
        [subject, crypto.randomUUID(), messageType, title, body, event, nowIso()]),
        stmt(db, 'SELECT n.message_type,n.title,n.body FROM task27_notifications n'
          + ' JOIN task12_users u ON u.id=n.user_id WHERE u.id=?1 AND n.event_key=?2 AND u.deleted=0 AND u.banned=0',
        [subject, event]),
      ]);
      const current = check.results[0];
      if (!current) return reply(403);
      return reply(current.message_type === messageType && current.title === title && current.body === body ? 204 : 409);
    } catch {
      // A repeated request returns the same receipt if D1 accepted the first.
      return reply(503);
    }
  },
};
