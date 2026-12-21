import { refreshStoragePeriod } from './task72-period.mjs';
import { check } from './task69-pricing.mjs';
import { expansionService, observeProtection } from './task72-renewals.mjs';
import { sharedEnabled } from './task71-storage.mjs';

// A complete inventory is mandatory. Never plan against a truncated first page.
export function cleanupPlan(items, excess) {
  check(Number.isSafeInteger(excess) && excess>=0);
  const seen=new Set();
  const candidates=items.filter(item=>!item.reserved && item.bytes>0);
  for (const item of candidates) {
    const key=JSON.stringify([item.domain,item.item_id]);
    check(!seen.has(key) && Number.isSafeInteger(item.bytes) && item.item_id && item.domain,'INVENTORY_DRIFT');
    seen.add(key);
  }
  const compare=(a,b)=>a===b?0:a<b?-1:1;
  candidates.sort((a,b)=>b.bytes-a.bytes || (b.createdAt??0)-(a.createdAt??0)
    || compare(a.domain,b.domain) || compare(a.item_id,b.item_id));
  const result=[];
  for (const item of candidates) {
    if (excess<=0) break;
    result.push(item);
    excess-=item.bytes;
  }
  check(excess<=0,'INVENTORY_DRIFT');
  return result;
}

// One file per invocation. The storage owner must supply a fenced, idempotent
// deletion adapter. Its receipt includes all physical/derived objects and links.
// No direct D1 source-row deletion or raw R2 fallback is permitted.
export async function cleanupStep({db,env,now=Date.now,withFrozenInventory},subject) {
  check(env.TASK72_STORAGE==='1' && env.TASK72_CLEANUP==='1' && await sharedEnabled(db)
    && typeof withFrozenInventory==='function','CLEANUP_DISABLED');
  const q=(sql,...args)=>db.prepare(sql).bind(...args);
  return withFrozenInventory(subject,async ({inventory,verifyContinuity,deleteOwned,verifyReceipt})=>{
    const previous=await q("SELECT * FROM task72_cleanup WHERE subject=? AND state='pending'",subject).first();
    const record=await observeProtection(db,subject,now());
    if (previous && previous.generation!==record.generation) {
      // A missing acknowledgement needs independent verification even if capacity recovered.
      const outcome=await verifyReceipt(previous);
      check(['complete','cancelled'].includes(outcome),'CLEANUP_UNKNOWN');
      await finish(previous,outcome);
      return outcome;
    }
    if (!record.deadline || now()<record.deadline) return 'protected';
    const { generation,summary }=record;
    check(!summary.activeUploads && !await q("SELECT 1 FROM task72_orders WHERE subject=? AND state='processing'",subject).first(),
      'DRAIN_REQUIRED');
    check(await verifyContinuity(record)===true,'CONTINUITY_UNKNOWN');
    if (previous && await verifyReceipt(previous)==='complete') {
      check(!await q('SELECT 1 FROM task71_inventory WHERE subject=? AND domain=? AND item_id=?',
        subject,previous.domain,previous.item_id).first(),'CLEANUP_UNKNOWN');
      await finish(previous,'complete');
      return 'complete';
    }
    const rows=await inventory();
    check(rows.every(r=>r.subject===subject && r.reserved===0 && Number.isSafeInteger(r.bytes) && r.bytes>=0)
      && rows.reduce((n,r)=>n+r.bytes,0)===summary.usedBytes,'INVENTORY_DRIFT');
    const item=cleanupPlan(rows,summary.overBytes)[0];
    const { domain,item_id,bytes }=item;
    // A stale or incomplete export can have the right total. Independently
    // enforce the largest whole-file rule against the live owner inventory.
    check(await q(`SELECT 1 FROM task71_inventory WHERE subject=?1 AND domain=?2 AND item_id=?3
      AND bytes=?4 AND reserved=0 AND NOT EXISTS(SELECT 1 FROM task71_inventory
        WHERE subject=?1 AND (reserved<>0 OR bytes>?4))`,subject,domain,item_id,bytes).first(),'INVENTORY_DRIFT');
    if (previous) {
      check(previous.domain===domain && previous.item_id===item_id && previous.bytes===bytes,'CLEANUP_UNKNOWN');
    } else {
      await q("INSERT INTO task72_cleanup VALUES(?,?,?,?,?,'pending')",generation,subject,domain,item_id,bytes).run();
    }
    const job={generation,subject,domain,item_id,bytes};
    async function authorize() {
      const current=await observeProtection(db,subject,now());
      if (current.generation!==generation || current.deadline>now() || current.summary.activeUploads ||
        current.summary.overBytes!==summary.overBytes || !(await verifyContinuity(current))) return false;
      const checked=await observeProtection(db,subject,now());
      if (checked.generation!==generation || checked.deadline>now() || checked.summary.activeUploads ||
        checked.summary.overBytes!==summary.overBytes) return false;
      return !!await q(`SELECT 1 FROM task72_cleanup j JOIN task71_inventory i
        ON i.subject=j.subject AND i.domain=j.domain AND i.item_id=j.item_id AND i.bytes=j.bytes AND i.reserved=0
        WHERE j.generation=? AND j.subject=? AND j.domain=? AND j.item_id=? AND j.bytes=? AND j.state='pending'
        AND NOT EXISTS(SELECT 1 FROM task71_inventory WHERE subject=j.subject AND (reserved<>0 OR bytes>j.bytes))
        AND NOT EXISTS(SELECT 1 FROM task72_orders WHERE subject=j.subject AND state='processing')`,
        generation,subject,domain,item_id,bytes).first();
    }
    check(await authorize(),'STALE_CLEANUP');
    await deleteOwned(job,authorize);
    check(await verifyReceipt(job)==='complete' && !await q(`SELECT 1 FROM task71_inventory
      WHERE subject=? AND domain=? AND item_id=?`,subject,domain,item_id).first(),'CLEANUP_UNKNOWN');
    await finish(job,'complete');
    await observeProtection(db,subject,now());
    return 'complete';
  });
  async function finish(job,state) {
    await q(`UPDATE task72_cleanup SET state=? WHERE generation=? AND subject=? AND domain=?
      AND item_id=? AND state='pending'`,state,job.generation,subject,job.domain,job.item_id).run();
  }
}

// The trusted joint maintenance runner supplies the cross-product freeze.
// Bound work per invocation. A pending receipt stays eligible after recovery,
// even when the protection row is gone. Do not advance past an unverified job.
export async function cleanupPage(ports,after='') {
  const {env,db,now=Date.now,withFrozenInventory}=ports;
  check(env.TASK72_STORAGE==='1' && env.TASK72_CLEANUP==='1' && await sharedEnabled(db)
    && typeof withFrozenInventory==='function','CLEANUP_DISABLED');
  const {results}=await db.prepare(`SELECT subject FROM task72_protection_deadlines WHERE deadline<=?1 AND subject>?2
    UNION SELECT subject FROM task72_cleanup WHERE state='pending' AND subject>?2
    ORDER BY subject LIMIT 5`).bind(now(),after).all();
  let completed=0,blocked=0;
  for (const {subject} of results) {
    try {
      // Re-acquire the freeze, re-authorize and remeasure before every file.
      for (let i=0;i<5;i++) {
        const result=await cleanupStep(ports,subject);
        if (result!=='complete') break;
        completed++;
        if (!(await observeProtection(db,subject,now())).summary.overBytes) break;
      }
    } catch { blocked++; }
  }
  return {completed,blocked,after:results.length===5?results.at(-1).subject:null};
}

// Scan stored owners, including those with expired base rights and no paid plan.
// A later observation can only postpone cleanup. It cannot backdate a deadline.
export async function protectionPage({db,env,now=Date.now}, after='') {
  check(env.TASK72_STORAGE==='1' && await sharedEnabled(db),'STORAGE_UNAVAILABLE');
  const {results}=await db.prepare(`SELECT subject FROM task71_inventory WHERE subject>?1 AND reserved=0
    UNION SELECT subject FROM task72_protection WHERE subject>?1 ORDER BY subject LIMIT 10`).bind(after).all();
  let protectedCount=0, blocked=0;
  for (const {subject} of results) {
    try {
      if ((await observeProtection(db,subject,now())).deadline) protectedCount++;
    } catch { blocked++; }
  }
  return { protectedCount,blocked,after:results.length===10?results.at(-1).subject:null };
}

// Call from the existing trusted maintenance worker, never from a public URL.
export async function renewalPage(ports, after='') {
  const {db,env,now=Date.now}=ports;
  check(env.TASK72_STORAGE==='1' && await sharedEnabled(db),'STORAGE_UNAVAILABLE');
  const {results}=await db.prepare(`SELECT subject FROM task72_plans p WHERE subject>?1 AND
    ((next_code IS NOT NULL AND failed_cycle IS NULL AND paid_until<=?2) OR EXISTS(
     SELECT 1 FROM task72_orders o WHERE o.subject=p.subject AND (o.state='processing' OR (o.state='metering' AND o.ends_at<=?2))))
    ORDER BY subject LIMIT 10`).bind(after,now()).all();
  let applied=0,blocked=0;
  for (const {subject} of results) {
    try {
      const receipt=await expansionService(ports,subject).renew();
      await observeProtection(db,subject,now());
      if (['applied','metering'].includes(receipt?.state)) applied++;
      else blocked++;
    } catch { blocked++; }
  }
  return { applied,blocked,after:results.length===10?results.at(-1).subject:null };
}

// One bounded page per invocation of the existing Task22 worker. A crash before
// checkpointing replays the page with the same operation IDs. Never delete here.
export async function scheduledStorage(ports) {
  const {db,env}=ports;
  if (env.TASK72_STORAGE!=='1' || env.TASK72_MAINTENANCE!=='1') return null;
  check(await sharedEnabled(db),'STORAGE_UNAVAILABLE');
  const cursor=await db.prepare('SELECT * FROM task72_checkpoint WHERE id=1').first();
  check(cursor,'STORAGE_UNAVAILABLE');
  const protection=await protectionPage(ports,cursor.protection);
  let periodReady=true;
  if (env.TASK72_PERIOD_SYNC==='1') {
    try { await refreshStoragePeriod(ports); }
    catch { periodReady=false; }
  }
  // Continue observing all owners even when the supplier API is offline.
  const renewal=periodReady ? await renewalPage(ports,cursor.renewal)
    : { after:cursor.renewal,applied:0,blocked:1 };
  await db.prepare(`UPDATE task72_checkpoint SET protection=?,renewal=?,revision=revision+1
    WHERE id=1 AND revision=?`).bind(protection.after??'',renewal.after??'',cursor.revision).run();
  return {protectedCount:protection.protectedCount,applied:renewal.applied,blocked:renewal.blocked+protection.blocked};
}
