import { revokeShare } from './task22-service.mjs';
import { requireObjectKey } from './secure-file-policy.mjs';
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
      await finish(previous,'complete');
      return 'complete';
    }
    const rows=await inventory();
    check(rows.every(r=>r.subject===subject && r.reserved===0 && Number.isSafeInteger(r.bytes) && r.bytes>=0)
      && rows.reduce((n,r)=>n+r.bytes,0)===summary.usedBytes,'INVENTORY_DRIFT');
    const item=cleanupPlan(rows,summary.overBytes)[0];
    const { domain,item_id,bytes }=item;
    check(await q(`SELECT 1 FROM task71_inventory WHERE subject=? AND domain=? AND item_id=?
      AND bytes=? AND reserved=0`,subject,domain,item_id,bytes).first(),'INVENTORY_DRIFT');
    if (previous) {
      check(previous.domain===domain && previous.item_id===item_id && previous.bytes===bytes,'CLEANUP_UNKNOWN');
    } else {
      await q("INSERT INTO task72_cleanup VALUES(?,?,?,?,?,'pending')",generation,subject,domain,item_id,bytes).run();
    }
    const job={generation,subject,domain,item_id,bytes};
    await deleteOwned(job);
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

// Under the caller's verified freeze, resolve only one-file transfers. Task22
// revokes all grants before object deletion. Never revoke an entire multi-file
// share to satisfy a one-file instruction, or follow a foreign shared key.
export async function removeOwnedTransfer(env,job) {
  const {WYJ_DB:db,WYJ_STORAGE:bucket,WYJ_ENVIRONMENT:environment}=env;
  check(env.TASK72_CLEANUP==='1' && environment && job.domain==='transfer','CLEANUP_DISABLED');
  const rows=await db.prepare(`SELECT f.share_id,f.object_key FROM task22_share_files f
    JOIN task22_shares s ON s.id=f.share_id
    JOIN task72_cleanup j ON j.subject=s.owner_ref AND j.domain='transfer' AND j.item_id=f.file_id AND j.bytes=f.size_bytes
    WHERE j.generation=? AND j.subject=? AND j.item_id=? AND j.bytes=? AND j.state='pending'
    AND s.owner_kind='user' AND s.state='active' AND s.file_count=1
    AND (SELECT count(*) FROM task22_share_files WHERE share_id=s.id)=1
    AND NOT EXISTS(SELECT 1 FROM task48_knowledge_documents WHERE share_id=s.id)
    AND NOT EXISTS(SELECT 1 FROM task22_share_files x WHERE x.share_id<>s.id AND (x.file_id=f.file_id OR x.object_key=f.object_key))
    AND NOT EXISTS(SELECT 1 FROM task22_upload_parts WHERE file_id=f.file_id)
    AND NOT EXISTS(SELECT 1 FROM task22_download_grants WHERE share_id=s.id AND active_request_id<>'')`)
    .bind(job.generation,job.subject,job.item_id,job.bytes).all();
  check(rows.results.length===1,'TRANSFER_REVIEW');
  const {share_id:id,object_key:key}=rows.results[0];
  requireObjectKey(key,'transfer',environment);
  check((await bucket.head(key))?.size===job.bytes,'INVENTORY_DRIFT');
  const result=await revokeShare(db,bucket,{id:job.subject},{id});
  check(!result.cleanup_pending && !await bucket.head(key),'CLEANUP_UNKNOWN');
  return {id,objectRemoved:true};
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
    ((next_code IS NOT NULL AND paid_until<=?2) OR EXISTS(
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
