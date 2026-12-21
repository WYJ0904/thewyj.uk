import { sha256Hex } from './cloudflare-foundation.mjs';
import { membershipForBilling } from './task67-entitlements.mjs';
import { walletV1 } from './task68-wallet.mjs';
import { resourceBilling } from './task69-billing.mjs';
import { check, natural, lockQuote, resourceRequest, calculate } from './task69-pricing.mjs';
import { billingHelp } from './task69-messages.mjs';
import { estimateAiTokensFromText } from './task32-service.mjs';
import { basic, embedding, speech, gpt, gptError, invoke, meters, pricesFor, selectable } from './task70-providers.mjs';

const hour = 3600000, week = 168 * hour;
const start = at => Math.floor((at + 80 * hour) / week) * week - 80 * hour; // Monday 00:00 UTC+8
export const unified = context => context.env.TASK70_AI_ENABLED === 'true';

export function limits(member, admin) {
  const has = key => member.entitlements.includes(key);
  const groups = [has('language_all_access') || has('language_english_access') || has('language_japanese_access'),
    has('finance_access'),has('tools_access')].filter(Boolean).length;
  const monthly = member.allAccess ? 15 : member.paidMember ? 2 + 2 * groups : 2;
  return { monthly, weekly:admin ? null : Math.round(monthly * 12000000 / 52),
    rolling:admin || member.paidMember ? null : 100000 };
}

const totals = `SELECT
  coalesce(sum(CASE WHEN created>=?2 THEN coalesce(consumed,allowance) ELSE 0 END),0) weeklyUsed,
  coalesce(sum(CASE WHEN created>?3 THEN coalesce(consumed,allowance) ELSE 0 END),0) rollingUsed,
  min(CASE WHEN created>?3 AND coalesce(consumed,allowance)>0 THEN created END) oldest
  FROM task70_ai WHERE subject=?1 AND created>=min(?2,?3) AND state!='void'`;

export async function availablePersonalAllowance(db, subject, member, at) {
  const quota = limits(member, false);
  const used = await db.prepare(totals).bind(subject,start(at),at-5*hour).first();
  return Math.max(0, Math.min(quota.weekly-used.weeklyUsed,
    quota.rolling === null ? Infinity : quota.rolling-used.rollingUsed));
}

function portsFor(context) {
  return { db:context.env.WYJ_DB, env:context.env, membershipForBilling, walletV1, now:Date.now };
}

export async function aiSettings(context, account, changes, locale) {
  const ports = portsFor(context);
  const { db, env } = ports, subject = account.id;
  const member = await membershipForBilling(db,subject);
  const api = resourceBilling(ports,subject,'aeris');
  const options = selectable(env,member);
  await Promise.all(options.filter(item => item.provider !== 'cloudflare' && !item.reason).map(async item=>{
    try { await pricesFor(env,member,meters(item.id,{max_tokens:1}),Date.now()); }
    catch (error) {
      const status = item.id === gpt && gptError(error);
      if (status) item.notice = status;
      if (!status || status === 'gpt_access') item.reason = 'unavailable';
    }
  }));
  if (changes) {
    check(Object.keys(changes).every(key => ['model','automatic','limitMicros','revision'].includes(key)));
    const option = options.find(item => item.id === changes.model);
    check(option && !option.reason && (option.basic || account.is_admin || env.TASK70_PAID_ENABLED === 'true'),'MODEL_UNAVAILABLE');
    await api.setPolicy(changes);
    await db.prepare(`INSERT INTO task70_preferences(subject,model) VALUES(?,?)
      ON CONFLICT(subject) DO UPDATE SET model=excluded.model`).bind(subject,option.id).run();
  }
  const at = Date.now();
  const [policy, usage, pref] = await Promise.all([api.policy(),
    db.prepare(totals).bind(subject,start(at),at-5*hour).first(),
    db.prepare('SELECT model FROM task70_preferences WHERE subject=?').bind(subject).first()]);
  const quota = limits(member,account.is_admin);
  return { ok:true, paidEnabled:env.TASK70_PAID_ENABLED === 'true', options, model:pref?.model || basic, policy, ...quota, ...usage, reset:start(at)+week,
    nextRelease:usage.oldest && usage.oldest+5*hour, help:billingHelp(locale),
    multiplier:account.is_admin ? 0 : member.paidMember ? 1.6 : 2 };
}

async function reservePersonal(db, id, subject, model, business, cached, maximum, member, admin, at) {
  const quota = limits(member,admin);
  const eligible = model === basic || model === embedding;
  // SUM and conditional insert run in a single D1 write. An older hold keeps
  // its original window and amount when the customer's plan changes.
  const result = await db.prepare(`WITH spent AS (${totals})
    INSERT INTO task70_ai(id,subject,model,business,created,cache_hit,waived,allowance,state)
    SELECT ?4,?1,?5,?6,?7,?8,?9,max(0,min(?10,?11-weeklyUsed,coalesce(?12-rollingUsed,?10))),'held'
    FROM spent WHERE true ON CONFLICT(id) DO NOTHING RETURNING allowance`)
    .bind(subject,start(at),at-5*hour,id,model,business,at,+cached,+admin,eligible && !admin ? maximum : 0,
      quota.weekly ?? 0,quota.rolling).first();
  check(result,'DUPLICATE_REQUEST');
  return result.allowance;
}

async function complete(db, api, id, evidence) {
  const bill = await api.settle(id,evidence);
  check(['released','settled'].includes(bill.state),'RECONCILE_REQUIRED');
  const equivalent = calculate(bill.quote,{outcome:'success',usage:bill.result.usage.map(({units})=>({units}))});
  await db.prepare(`UPDATE task70_ai SET state='complete',standard_micros=?2,consumed=min(allowance,?3),
    evidence=coalesce(evidence,?4) WHERE id=?1 AND state IN ('review','sending')`)
    .bind(id,equivalent.costMicros,bill.result.costMicros,JSON.stringify(evidence)).run();
  return bill;
}

// Server-only recovery. No automatic resubmission to a supplier after dispatch.
export async function recoverAi(context, subject, id, proof, ports = portsFor(context)) {
  const api = resourceBilling(ports,subject,'aeris');
  const row = await ports.db.prepare('SELECT * FROM task70_ai WHERE id=? AND subject=?').bind(id,subject).first();
  check(row,'NOT_FOUND');
  if (row.state === 'complete' || row.state === 'void') return row;
  const bill = await api.read(id,true);
  if (row.evidence) return complete(ports.db,api,id,JSON.parse(row.evidence));
  if (bill?.result) return complete(ports.db,api,id,{outcome:bill.result.outcome,usage:bill.result.usage});
  if (row.state === 'held') {
    check(Date.now()-row.created >= 900000,'IN_PROGRESS');
    const current = bill && await api.expire(id);
    check(!current || ['expired','declined','released'].includes(current.state),'RECONCILE_REQUIRED');
    return ports.db.prepare("UPDATE task70_ai SET state='void',consumed=0 WHERE id=? AND state='held'").bind(id).run();
  }
  check(proof?.usage?.every(item => natural(item.actualMicros) && item.receiptId),'COST_UNKNOWN');
  return complete(ports.db,api,id,proof);
}

export async function metered(context, account, business, model, input, options = {}, ports = portsFor(context)) {
  const { db, env, now } = ports;
  const subject = account.id, admin = account.is_admin === true;
  const member = await ports.membershipForBilling(db,subject);
  const supplied = context.request?.headers?.get('X-Idempotency-Key');
  check(context.request?.method !== 'GET' || supplied, 'REQUEST_KEY_REQUIRED');
  const key = supplied || context.data?.requestId || crypto.randomUUID();
  const id = await sha256Hex(JSON.stringify([subject,key,business,options.part || '']));
  const lines = meters(model,input,options.cached);
  const prices = ports.aiCatalog ? await ports.aiCatalog(lines,now()) : await pricesFor(env,member,lines,now());
  const fixed = { ...ports, membershipForBilling:async()=>member, catalog:()=>prices };
  const request = { resource:'ai',product:'aeris',thinking:'off',lines,locale:context.request?.headers?.get('X-WYJ-Language') };
  const preview = await lockQuote(fixed,subject,resourceRequest(request),now());
  fixed.fixing = async()=>preview.rates[0].fx;
  const api = resourceBilling(fixed,subject,'aeris');
  const maximum = preview.estimate.costMicros;
  const allowance = await reservePersonal(db,id,subject,model,business,!!options.cached,maximum,member,admin,now());
  let sending = false, reserved = false;
  try {
    check(!options.signal?.aborted,'CANCELLED');
    const quote = await api.quote({ ...request, operationId:id, orderId:id, allowanceMicros:admin ? maximum : allowance });
    if (options.confirmedMaximum !== undefined) {
      check(Number.isSafeInteger(options.confirmedMaximum) && quote.maximum <= options.confirmedMaximum, 'QUOTE_CHANGED');
    }
    check(!quote.maximum || env.TASK70_PAID_ENABLED === 'true','PAID_DISABLED');
    const hold = await api.reserve(id);
    check(hold.state === 'reserved','RESERVATION_FAILED');
    reserved = true;
    const beforeSend = async () => {
      await options.authorize?.();
      check(!options.signal?.aborted,'CANCELLED');
      check((await api.dispatch(id)).canSend,'DISPATCH_BLOCKED');
      sending = true;
      const changed = await db.prepare("UPDATE task70_ai SET state='sending' WHERE id=? AND state='held'").bind(id).run();
      check(changed.meta.changes === 1,'DISPATCH_BLOCKED');
    };
    let raw;
    if (options.cached || options.run) {
      await beforeSend();
      raw = options.cached ? null : await options.run();
    } else raw = await invoke(env,member,id,lines,input,beforeSend);
    check(!options.signal?.aborted,'CANCELLED');
    if (options.validate && !options.validate(raw)) {
      throw Object.assign(new Error('INVALID_OUTPUT'), { gptFailure:model === gpt });
    }
    const usage = options.cached || (model === speech ? { input:input.characters } : {
      input:raw?.usage?.prompt_tokens ?? (model === embedding ? raw?.usage?.total_tokens ??
        input.text.reduce((n,t)=>n+estimateAiTokensFromText(t),0) : estimateAiTokensFromText(input.messages)),
      output:raw?.usage?.completion_tokens ?? estimateAiTokensFromText(raw?.response),
    });
    const evidence = { outcome:'success', usage:lines.map((line,i)=>({units:i ? usage.output : usage.input})) };
    await db.prepare(`UPDATE task70_ai SET evidence=?,supplier_usd_micros=? WHERE id=? AND state='sending'`)
      .bind(JSON.stringify(evidence),options.cached ? 0 : raw?.supplierUsdMicros ?? null,id).run();
    await complete(db,api,id,evidence);
    return { raw, usage };
  } catch (error) {
    if (reserved && !sending && (await api.read(id)).state === 'reserved') await api.release(id);
    const bill = await api.read(id,true);
    const voided = !sending && (!bill || ['quoted','declined','released','expired'].includes(bill.state));
    await db.prepare("UPDATE task70_ai SET state=? WHERE id=? AND state IN ('held','sending')")
      .bind(voided ? 'void' : sending ? 'review' : 'held',id).run();
    throw error;
  }
}
