import {intervalEvidence} from './task72-intervals.mjs';
import { sealMeter } from './task72-meter.mjs';
import { resourceBilling } from './task69-billing.mjs';
import { task32ResourceCatalog } from './task69-catalog.mjs';
import { check, identifier, natural } from './task69-pricing.mjs';
import { membershipForBilling } from './task67-entitlements.mjs';
import { walletV1 } from './task68-wallet.mjs';
import { sharedEnabled, storageV1, uploadSlots } from './task71-storage.mjs';
import { getEffectiveConfigSnapshot, resolveStorageBounds, resolveResourceMultiplierTenths } from './task74-config-runtime.mjs';

const GB = 1000000000n;
const day = 86400000;
export const protectionMs = 30 * day;

export async function observeProtection(db, subject, now = Date.now()) {
  const summary = await storageV1(db, subject);
  if (!summary.overBytes) {
    await db.prepare('DELETE FROM task72_protection WHERE subject=? AND observed_at<=?').bind(subject,now).run();
    return { summary, deadline: null };
  }
  const bounds = resolveStorageBounds((await getEffectiveConfigSnapshot(db, new Date(now).toISOString())).config);
  const extra=bounds.protectionDays-30;
  const insert=extra
    ? db.prepare('INSERT INTO task72_protection(subject,observed_at,deadline,generation,extension_days) VALUES(?,?,?,?,?) ON CONFLICT(subject) DO NOTHING')
      .bind(subject,now,now+protectionMs,crypto.randomUUID(),extra)
    : db.prepare('INSERT INTO task72_protection(subject,observed_at,deadline,generation) VALUES(?,?,?,?) ON CONFLICT(subject) DO NOTHING')
      .bind(subject,now,now+protectionMs,crypto.randomUUID());
  await insert.run();
  const protection = await db.prepare('SELECT * FROM task72_protection WHERE subject=?').bind(subject).first();
  check(protection, 'RECHECK_STORAGE');
  protection.deadline+=(protection.extension_days??0)*day;
  // Keep paid private originals visible to Task71 until the owner is back
  // in quota or the file-level maintenance job completes. Never extend a link.
  await db.prepare(`UPDATE task22_shares SET expires_at=?1 WHERE owner_kind='user' AND owner_ref=?2
    AND access_scope='private' AND state='active' AND one_time=0 AND expires_at<?1
    AND id IN (SELECT share_id FROM task72_retained WHERE subject=?2)
    AND EXISTS(SELECT 1 FROM task72_protection WHERE subject=?2 AND generation=?3)`)
    .bind(new Date(Math.max(protection.deadline,now)+day).toISOString(),subject,protection.generation).run();
  return { summary, deadline: protection.deadline, generation: protection.generation };
}

export async function protectedStorage(env, subject) {
  if (!subject || env.TASK72_STORAGE !== '1') return false;
  const db = env.WYJ_DB;
  check(await sharedEnabled(db), 'STORAGE_UNAVAILABLE');
  return !!(await observeProtection(db,subject)).deadline;
}

// A quote represents one indivisible entitlement. Keep the original GB-month price
// alongside the exact ratio so resource.v1 rounds only once, after FX and markup.
export function prorate(price, bytes, remaining, duration) {
  check([bytes,remaining,duration].every(n => natural(n) && n>0) && remaining<=duration);
  const { numerator, denominator } = price.microsPerUnit;
  return { ...price, storage: { bytes, remaining, duration, monthlyRate: price.microsPerUnit },
    microsPerUnit: {
      numerator: String(BigInt(numerator)*BigInt(bytes)*BigInt(remaining)),
      denominator: String(BigInt(denominator)*GB*BigInt(duration))
    } };
}

function selectedBytes(target,fixedGB,bounds={stepGb:10,minGb:10,maxGb:1000}) {
  if (target.kind!=='fixed') {
    check(fixedGB===undefined,'INVALID_CAPACITY');
    return target.bytes;
  }
  check(natural(fixedGB) && fixedGB>=bounds.minGb && fixedGB<=bounds.maxGb && fixedGB%bounds.stepGb===0,'INVALID_CAPACITY');
  const bytes=fixedGB*1e9;
  check(natural(bytes+30e9),'INVALID_CAPACITY');
  return bytes;
}

// Called only after the business route has authenticated the storage owner
// and validated the exact upload size. Task71 still performs atomic admission.
export async function fundStorageGrowth(env,subject,bytes,ports={}) {
  if (!subject || !bytes || env.TASK72_STORAGE!=='1' || env.TASK72_METERING!=='1' ||
      env.TASK72_BILLING!=='1') return;
  const db=env.WYJ_DB;
  check(natural(bytes),'INVALID_CAPACITY');
  const now=ports.now??Date.now;
  const plan=await db.prepare(`SELECT p.* FROM task72_plans p JOIN task72_offers f ON f.code=p.current_code
    WHERE p.subject=? AND f.kind='metered' AND f.enabled=1 AND p.paid_until>?`).bind(subject,now()).first();
  if (!plan) return;
  const api=expansionService({...ports,env,db},subject);
  const intent=await api.quote(plan.current_code,plan.revision,plan.locale,false,undefined,bytes);
  if (intent) return api.confirm(intent.id);
}

export async function meteredMode(env,subject) {
  if (!subject || env.TASK72_STORAGE!=='1' || env.TASK72_METERING!=='1' || env.TASK72_BILLING!=='1') return false;
  return !!await env.WYJ_DB.prepare(`SELECT 1 FROM task72_plans p JOIN task72_offers o ON o.code=p.current_code
    WHERE p.subject=? AND p.paid_until>? AND o.kind='metered' AND o.enabled=1`).bind(subject,Date.now()).first();
}

export function expansionService(ports, subject) {
  const { db, env, now = Date.now } = ports;
  check(identifier(subject));
  const q = (sql,...args) => db.prepare(sql).bind(...args);
  const plan = () => q('SELECT * FROM task72_plans WHERE subject=?',subject).first();
  const order = id => q('SELECT * FROM task72_orders WHERE subject=? AND id=?',subject,id).first();
  const busy = () => q("SELECT * FROM task72_orders WHERE subject=? AND state='processing'",subject).first();
  const cycle = at => q(`SELECT * FROM task72_cycles WHERE starts_at<=?1 AND ends_at>?1
    AND verified_at<=?1 AND valid_until>?1`,at).first();
  const offer = code => q('SELECT * FROM task72_offers WHERE code=? AND enabled=1',code).first();
  const billing = (catalog) => resourceBilling({ walletV1, membershipForBilling, ...ports, catalog },subject,'aeris');

  async function checkEnabled() {
    check(env.TASK72_STORAGE==='1' && await sharedEnabled(db),'STORAGE_UNAVAILABLE');
    const summary=await storageV1(db,subject);
    check(!summary.unlimited,'UNLIMITED');
    return summary;
  }

  async function status() {
    await checkEnabled();
    const { deadline, summary } = await observeProtection(db,subject,now());
    const p = await plan(), period = await cycle(now()), pending = await busy();
    const offers = (await db.prepare('SELECT code,kind,bytes FROM task72_offers WHERE enabled=1 ORDER BY bytes,code').all()).results
      .filter(item=>item.kind!=='metered' || env.TASK72_METERING==='1');
    const retained=(await q('SELECT share_id FROM task72_retained WHERE subject=? AND paid_until>?',subject,now()).all()).results.map(r=>r.share_id);
    const {results:history}=await q(`SELECT o.created_at AS at,o.state,o.renewal,o.bytes,f.kind,
      u.maximum AS maximumMicros,u.collected AS collectedMicros,u.refunded AS refundedMicros
      FROM task72_orders o JOIN task69_usage u ON u.operation_id=o.id AND u.order_id=o.id
        AND u.subject=o.subject AND u.product='aeris'
      JOIN task72_offers f ON f.code=o.code
      WHERE o.subject=? AND o.state<>'quoted' ORDER BY o.created_at DESC,o.id DESC LIMIT 20`,subject).all();
    const selections=(await q('SELECT code,kind,bytes FROM task72_offers WHERE code IN (?,?)',
      p?.current_code??null,p?.next_code??null).all()).results;
    const meterEnabled=p?.paid_until>now() && env.TASK72_BILLING==='1' &&
      offers.some(item=>item.code===p.current_code && item.kind==='metered');
    const {config}=await getEffectiveConfigSnapshot(db,new Date(now()).toISOString());
    const {minGb,maxGb,stepGb}=resolveStorageBounds(config);
    const multiplier=(isMeteredStorage,isMember=false)=>resolveResourceMultiplierTenths(config,{
      product:'aeris',resource:'expansion',isMeteredStorage,isMember,
    })/10;
    const terms={minGb,maxGb,stepGb,fixed:multiplier(false),metered:multiplier(true),member:multiplier(true,true)};
    return { terms, history, selections, currentBytes:p?.current_bytes??0,nextBytes:p?.next_bytes??0,
      meterEnabled, renewalFailed:!!p?.failed_cycle, deadline, retained, canRetain:!deadline && p?.paid_until>now()
        && ['transfer','once'].includes(offers.find(x=>x.code===p.current_code)?.kind), overBytes: summary.overBytes, current: p?.paid_until>now()?p.current_code:null,
      revision:p?.revision??0, next:p?.next_code??null, paidUntil:p?.paid_until??0, pending:pending?.id??null,
      endsAt:period?.ends_at??null, offers:period && env.TASK72_BILLING==='1'?offers:[] };
  }

  // Retention is explicit and never extends a public URL or a one-use transfer.
  async function retain(id, revision) {
    await checkEnabled();
    check(identifier(id) && natural(revision) && !await protectedStorage(env,subject),'INVALID_RETENTION');
    const bound=await q(`INSERT INTO task72_retained(share_id,subject,paid_until)
      SELECT ?1,p.subject,p.paid_until FROM task72_plans p JOIN task72_offers o ON o.code=p.current_code
      JOIN task22_shares s ON s.id=?1 AND s.owner_ref=p.subject
      WHERE p.subject=?2 AND p.revision=?3 AND p.paid_until>?4 AND o.kind IN ('transfer','once')
        AND s.owner_kind='user' AND s.access_scope='private' AND s.state='active' AND s.one_time=0
        AND unixepoch(s.expires_at,'subsec')>unixepoch('subsec')
        AND NOT EXISTS(SELECT 1 FROM task48_knowledge_documents WHERE share_id=s.id)
      ON CONFLICT(share_id) DO UPDATE SET paid_until=excluded.paid_until
        WHERE subject=excluded.subject AND paid_until<excluded.paid_until RETURNING paid_until`,id,subject,revision,now()).first();
    check(bound,'INVALID_RETENTION');
    return {paidUntil:bound.paid_until};
  }

  async function changeNext(code, revision, fixedGB) {
    await checkEnabled();
    const p = await plan();
    check(p && p.revision===revision && natural(revision),'PLAN_CHANGED');
    let bytes=0;
    if (code!==null) {
      const target=await offer(code), current=await offer(p.current_code);
      check(target,'OFFER_UNAVAILABLE');
      const bounds=resolveStorageBounds((await getEffectiveConfigSnapshot(db,new Date(now()).toISOString())).config);
      bytes=selectedBytes(target,fixedGB,bounds);
      check(target.kind!=='once' && (target.kind!=='metered' || env.TASK72_METERING==='1') && current && p.paid_until>now()
        && (target.kind!==current.kind || bytes<=p.current_bytes),'INVALID_CHANGE');
    }
    const changed=await q(`UPDATE task72_plans SET next_code=?,next_bytes=?,revision=revision+1,updated_at=?
      WHERE subject=? AND revision=? AND NOT EXISTS(
        SELECT 1 FROM task72_orders WHERE subject=task72_plans.subject AND state='processing') RETURNING revision`,
      code,bytes,now(),subject,revision).first();
    check(changed,'PLAN_CHANGED');
    return changed;
  }

  async function quote(code, revision, locale='zh', renewal=false, fixedGB, incoming=0) {
    const usage=await checkEnabled();
    check(env.TASK72_BILLING==='1' && identifier(code) && natural(revision),'STORAGE_UNAVAILABLE');
    if (incoming && (usage.overBytes || usage.remainingBytes>=incoming || usage.activeUploads>=uploadSlots)) return null;
    const at=now(), period=await cycle(at), target=await offer(code);
    check(period,'PERIOD_UNVERIFIED');
    check(target && (target.kind!=='metered' || env.TASK72_METERING==='1'),'OFFER_UNAVAILABLE');
    await q('INSERT INTO task72_plans(subject,updated_at) VALUES(?,?) ON CONFLICT DO NOTHING',subject,at).run();
    const p=await plan();
    check(p.revision===revision && !await busy(),'PLAN_CHANGED');
    const active=p.paid_until>at;
    if (renewal) check(target.kind!=='once' && !active && p.next_code===code && p.paid_until===period.starts_at
      && p.failed_cycle!==period.cycle_id,'RENEWAL_NOT_DUE');
    const metered=target.kind==='metered';
    const bounds = resolveStorageBounds((await getEffectiveConfigSnapshot(db, new Date(at).toISOString())).config);
    const targetBytes=selectedBytes(target,renewal && target.kind==='fixed'?p.next_bytes/1e9:fixedGB,bounds);
    let bytes=targetBytes,offset=0;
    if (active) {
      check(p.paid_until===period.ends_at && (await offer(p.current_code))?.kind===target.kind,'SCHEDULE_NEXT_CYCLE');
      if (!metered) {
        bytes-=p.current_bytes;
        check(bytes>0,'SCHEDULE_NEXT_CYCLE');
      }
    }
    if (metered) {
      check(natural(incoming) && (!incoming || (active && !usage.overBytes)),'PLAN_CHANGED');
      bytes=Math.max(0,usage.usedBytes+usage.reservedBytes+incoming-usage.capacityBytes);
      check(natural(usage.capacityBytes+bytes),'INVALID_CAPACITY');
      if (active) {
        check(bytes>0 && (incoming || usage.overBytes),'PLAN_CHANGED');
        offset=await q(`SELECT coalesce(sum(bytes),0) AS n FROM task72_orders
          WHERE subject=? AND cycle_id=? AND state='metering'`,subject,period.cycle_id).first('n');
      }
    }
    const id='storage:'+crypto.randomUUID();
    const language=['zh','en','ja'].includes(locale)?locale:'zh';
    // A late renewal or recovery must never bill back to the start of protection.
    const start=at;
    const catalog=async (product,scopes,time)=>{
      const [rate]=await (ports.catalog??task32ResourceCatalog)(product,scopes,time);
      const adjusted=prorate({...rate,validUntil:Math.min(rate.validUntil,period.ends_at,period.valid_until)},
        bytes || 1e9,period.ends_at-start,period.ends_at-period.starts_at);
      adjusted.storage.metered=metered;
      adjusted.storage.enrollment=metered && !bytes;
      return [adjusted];
    };
    const row=await billing(catalog).quote({operationId:id,orderId:id,locale:language,
      resource:target.kind==='fixed'?'capacity':'expansion',
      lines:[{provider:'cloudflare',service:'r2',model:null,meter:'standard_storage',unit:'GB-month',maxUnits:1,freeUnits:bytes?0:1}]});
    await q(`INSERT INTO task72_orders(id,subject,revision,code,cycle_id,locale,bytes,target_bytes,growth,offset_bytes,starts_at,ends_at,state,renewal,created_at)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?,'quoted',?,?)`,id,subject,revision,code,period.cycle_id,language,bytes,targetBytes,
      +(metered && active),offset,start,period.ends_at,+renewal,at).run();
    return {id,code,bytes,metered,multiplierTenths:row.quote.multiplierTenths,amountMicros:row.maximum,expiresAt:row.expires_at,endsAt:period.ends_at,recurring:metered && active?!!p.next_code:target.kind!=='once'};
  }

  async function closeMeter(entry) {
    const {id}=entry;
    if (now()<entry.ends_at) return {id,state:'metering'};
    let receipt=await q('SELECT * FROM task72_measurements WHERE order_id=? AND verified_at BETWEEN ? AND ?',
      id,entry.ends_at,now()).first();
    if (!receipt && (ports.verifiedIntervals || env.TASK72_INTERVAL_EVIDENCE==='1')) {
      const verifiedIntervals=ports.verifiedIntervals??((order,samples)=>intervalEvidence(db,order,samples));
      receipt=await sealMeter({...ports,verifiedIntervals},id);
    }
    check(receipt,'METER_UNVERIFIED');
    const storage={byteMs:receipt.byte_ms,evidenceSha256:receipt.evidence_sha256};
    const row=await billing().settle(id,{outcome:'success',usage:[{units:Number(storage.byteMs!=='0'),storage}]});
    check(['settled','released'].includes(row.state),'RECONCILE_REQUIRED');
    await q("UPDATE task72_orders SET state='applied' WHERE id=? AND subject=? AND state='metering'",id,subject).run();
    return {id,state:'applied'};
  }

  async function confirm(id) {
    check(identifier(id),'INVALID_ORDER');
    let entry=await order(id);
    check(entry,'INVALID_ORDER');
    if (entry.state==='quoted') {
      await checkEnabled();
      check(env.TASK72_BILLING==='1','STORAGE_UNAVAILABLE');
      const at=now();
      check((await offer(entry.code))?.kind!=='metered' || env.TASK72_METERING==='1','OFFER_UNAVAILABLE');
      await q(`UPDATE task72_orders SET state='processing' WHERE subject=?1 AND id=?2 AND state='quoted'
        AND ends_at>?3 AND EXISTS(SELECT 1 FROM task72_plans p WHERE p.subject=?1 AND p.revision=task72_orders.revision
          AND (task72_orders.renewal=0 OR (p.next_code=task72_orders.code AND p.paid_until=(SELECT starts_at FROM task72_cycles WHERE cycle_id=task72_orders.cycle_id)
            AND p.failed_cycle IS NOT task72_orders.cycle_id)))
        AND EXISTS(SELECT 1 FROM task72_offers o WHERE o.code=task72_orders.code AND o.enabled=1)
        AND EXISTS(SELECT 1 FROM task69_usage u WHERE u.operation_id=?2 AND u.subject=?1 AND u.expires_at>?3)
        AND NOT EXISTS(SELECT 1 FROM task72_orders WHERE subject=?1 AND state='processing')`,subject,id,at).run();
      entry=await order(id);
      check(entry.state!=='quoted','PLAN_CHANGED');
    }
    if (entry.state==='metering') return closeMeter(entry);
    if (entry.state!=='processing') return {id,state:entry.state};
    const api=billing();
    let row=await api.read(id);
    const enabled=env.TASK72_STORAGE==='1' && env.TASK72_BILLING==='1' &&
      (!row.quote.rates[0].storage.metered || env.TASK72_METERING==='1');
    if (row.state==='quoted') {
      try { row=enabled ? await api.reserve(id) : await api.declineQuote(id); }
      catch (error) {
        row=await api.read(id);
        if (row.state==='quoted' && ['AUTOMATIC_OFF','SPENDING_LIMIT'].includes(error.message)) {
          row=await api.declineQuote(id);
        }
        if (row.state!=='declined') throw error;
      }
    }
    if (['reserving','settling','releasing'].includes(row.state)) row=await api.recover(id);
    if (row.state==='reserved' && !enabled) row=await api.release(id);
    if (['reserved','dispatching'].includes(row.state)) row=(await api.dispatch(id)).row;
    if (row.state==='dispatched' && row.quote.rates[0].storage.metered && entry.bytes>0) {
      await q("UPDATE task72_orders SET state='metering' WHERE id=? AND subject=? AND state='processing'",id,subject).run();
      await observeProtection(db,subject,now());
      return {id,state:'metering'};
    }
    if (row.state==='dispatched') row=await api.settle(id,{outcome:'success',usage:[{units:entry.bytes?1:0}]});
    if (row.state==='settled' || (row.state==='released' && entry.bytes===0 && row.result?.outcome==='success')) {
      await q("UPDATE task72_orders SET state='applied' WHERE id=? AND subject=? AND state='processing'",id,subject).run();
      await observeProtection(db,subject,now());
    } else if (['expired','declined','released'].includes(row.state)) {
      await db.batch([
        q("UPDATE task72_orders SET state='declined' WHERE id=? AND subject=? AND state='processing'",id,subject),
        q(`UPDATE task72_plans SET failed_cycle=? WHERE subject=? AND revision=? AND ?=1`,
          entry.cycle_id,subject,entry.revision,entry.renewal)
      ]);
    } else throw new Error('RECONCILE_REQUIRED');
    return {id,state:(await order(id)).state};
  }

  async function renew() {
    const pending=await busy();
    if (pending) return confirm(pending.id);
    const expired=await q(`SELECT * FROM task72_orders WHERE subject=? AND state='metering'
      AND ends_at<=? ORDER BY ends_at,revision LIMIT 5`,subject,now()).all();
    let settled=null;
    for (const hold of expired.results) settled=await closeMeter(hold);
    const p=await plan();
    if (env.TASK72_BILLING!=='1' || !p?.next_code || p.paid_until>now() || p.failed_cycle) return settled;
    const preview=await quote(p.next_code,p.revision,p.locale,true);
    return confirm(preview.id);
  }
  return {status,quote,confirm,changeNext,renew,retain};
}
