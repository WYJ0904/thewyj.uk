import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile,readdir} from 'node:fs/promises';
import {sealMeter,integrateMeter} from '../functions/_lib/task72-meter.mjs';
import {Miniflare} from 'miniflare';
import {expansionService,observeProtection,protectionMs,protectedStorage} from '../functions/_lib/task72-renewals.mjs';
import {storageCleanupPorts} from '../functions/_lib/task72-objects.mjs';
import {cleanupPlan,cleanupStep,cleanupPage,renewalPage,protectionPage} from '../functions/_lib/task72-maintenance.mjs';

const GB=1000000000;
test('whole files use size, newer timestamp, stable ID and never uncommitted bytes',()=>{
 const items=[['first',10,1],['second',10,2],['b',9,1],['a',9,1]].map(([item_id,bytes,createdAt])=>({item_id,bytes,createdAt,domain:'transfer'}));
 items.push({item_id:'held',bytes:100,reserved:1,domain:'library'});
 assert.deepEqual(cleanupPlan(items,21).map(x=>x.item_id),['second','first','a']);
 assert.deepEqual(cleanupPlan(items,0),[]);
 assert.throws(()=>cleanupPlan(items,39),/DRIFT/);
});

test('isolated D1, simulated wallet contract, expiry, renewal and cleanup recovery',async t=>{
 const mf=new Miniflare({modules:true,script:'export default {}',d1Databases:['DB'],r2Buckets:['FILES'],cf:false,outboundService(){throw Error('offline')}});
 t.after(()=>mf.dispose());
 const db=await mf.getD1Database('DB');
 const dir=new URL('../cloudflare/migrations/',import.meta.url);
 for(const name of (await readdir(dir)).filter(x=>x.endsWith('.sql')).sort()){
  await db.exec((await readFile(new URL(name,dir),'utf8')).replace(/\r?\n/g,' '));
 }
 const q=(sql,...args)=>db.prepare(sql).bind(...args);
 for(const id of ['a','b','c','d','e','transfer-user']){
  await q(`INSERT INTO task12_users(id,username,username_normalized,password_hash,password_scheme,password_iterations,role,
   registered_at,created_at,updated_at,source_updated_at) VALUES(?1,?1,?1,'','reset_required',0,'user','','','','')`,id).run();
 }
 const env={WYJ_DB:db};
 const duration=6*3600000, start=Date.now()-duration-60000, end=start+duration;
 let clock=start+duration/2;
 const wallet=new Map();
 let lose=false,decline=false,charges=0;
 const ports={env,db,now:()=>clock,catalog:(_,scopes,at)=>scopes.map(scope=>({...scope,currency:'USD',policy:'aeris-cost.v1',
   sourceUrl:'https://developers.cloudflare.com/r2/pricing/index.md',verifiedAt:at,retrievedAt:at,effectiveFrom:at,
   validUntil:at+600000,version:'synthetic',rateId:'synthetic',snapshotSha256:'c'.repeat(64),
   microsPerUnit:{numerator:'15000',denominator:'1'}})),fixing:async()=>({id:'test',source:'fixture',observationDate:'fixture',effectiveFrom:start,
  validUntil:end+2*duration,numerator:'7',denominator:'1'}),
  async walletV1(_,input){
    const {operationId:id,action}=input;
    if (action==='reserve' && decline) return {ok:false,retryable:false,error:'INSUFFICIENT_FUNDS'};
    if (action==='reserve' && !wallet.has(id)) {
      assert.equal(input.business,'expansion');
      wallet.set(id,{...input,ok:true,state:'reserved',paidMicros:0,giftMicros:input.amountMicros});
    }
    const row=wallet.get(id);
    if (action==='dispatch') row.state='dispatched';
    if (action==='settle' && row.state!=='settled') {
      row.state='settled';row.amountMicros=input.amountMicros;row.giftMicros=input.amountMicros;charges++;
      if (lose) { lose=false;throw Error('lost receipt'); }
    }
    return {...row};
  }};
 const api=expansionService(ports,'a'), b=expansionService(ports,'b');
 await assert.rejects(api.status(),/STORAGE_UNAVAILABLE/);
 env.TASK72_STORAGE='1';env.TASK72_BILLING='1';
 await db.exec('UPDATE task71_control SET enabled=1');
 await db.exec("INSERT INTO task72_offers VALUES('once','once',500000000,1),('transfer','transfer',1000000000,1)");
 await assert.rejects(api.quote('fixed',0,'zh',false,10),/PERIOD_UNVERIFIED/);
 const add=(id,s,e)=>q('INSERT INTO task72_cycles VALUES(?,?,?,?,?,?)',id,s,e,'a'.repeat(64),start,e).run();
 await add('c1',start,end);
 await assert.rejects(add('overlap',end-1,end+10),/overlapping/);
 await add('c2',end,end+duration);
 for(const size of [0,-10,'10',10.01,11,Number.MAX_SAFE_INTEGER,undefined]){
   await assert.rejects(api.quote('fixed',0,'zh',false,size),/INVALID_CAPACITY/);
 }
 const small=await api.quote('fixed',0,'zh',false,10);
 assert.equal(small.amountMicros,1050000);
 await assert.rejects(b.confirm(small.id),/INVALID_ORDER/);
 await assert.rejects(api.quote('meter',0),/OFFER_UNAVAILABLE/);
 lose=true;
 await assert.rejects(api.confirm(small.id),/WALLET_UNKNOWN/);
 assert.equal((await api.status()).pending,small.id);
 assert.equal((await api.confirm(small.id)).state,'applied');
 assert.equal((await api.confirm(small.id)).state,'applied');
 assert.equal(charges,1);
 await assert.rejects(api.quote('once',1),/SCHEDULE_NEXT_CYCLE/);
 const [one,two]=await Promise.all([api.quote('fixed',1,'zh',false,30),api.quote('fixed',1,'zh',false,30)]);
 assert.equal(one.amountMicros,2100000);
 const settled=await Promise.allSettled([api.confirm(one.id),api.confirm(two.id)]);
 assert.equal(settled.filter(x=>x.status==='fulfilled').length,1);
 assert.equal(charges,2);
 const history=(await api.status()).history;
 assert.deepEqual(history.map(row=>row.collectedMicros).sort((x,y)=>x-y),[1050000,2100000]);
 assert.ok(history.every(row=>!row.subject && !row.id && row.kind==='fixed'));
 assert.deepEqual((await b.status()).history,[]);
 assert.equal(await q("SELECT SUM(bytes) AS n FROM task71_grants WHERE subject='a'").first('n'),30*GB);
 await api.changeNext('fixed',2,10);
 assert.equal((await api.status()).currentBytes,30*GB);
 assert.equal((await api.status()).nextBytes,10*GB);
 assert.equal(await api.renew(),null);
 const once=await b.quote('once',0);
 assert.equal((await b.confirm(once.id)).state,'applied');
 assert.equal((await b.status()).next,null);
 const c=expansionService(ports,'c');
 decline=true;
 assert.equal((await c.confirm((await c.quote('fixed',0,'zh',false,10)).id)).state,'declined');
 assert.equal((await c.status()).current,null);
 decline=false;
 await db.exec("UPDATE task69_policy SET limit_micros=0 WHERE subject='c'");
 assert.equal((await c.confirm((await c.quote('fixed',0,'zh',false,10)).id)).state,'declined');
 assert.equal((await c.status()).pending,null);
 await db.exec("UPDATE task69_policy SET limit_micros=NULL,automatic=0 WHERE subject='c'");
 assert.equal((await c.confirm((await c.quote('fixed',0,'zh',false,10)).id)).state,'declined');
 assert.equal((await c.status()).pending,null);
 assert.equal(charges,3);
 clock=end;
 const page=await renewalPage(ports);
 assert.equal(page.applied,1);
 assert.equal((await api.status()).currentBytes,10*GB);
 assert.equal(charges,4);
 assert.equal(await api.renew(),null);
 await api.changeNext(null,4);
 assert.equal((await api.status()).next,null);
 assert.equal(await q("SELECT count(*) AS n FROM task27_notifications WHERE source_event='resource_charge'").first('n'),4);

 // Metered service holds only the uncovered demand, charges verified byte-time only, then changes mode.
 env.TASK72_METERING='1';
 const d=expansionService(ports,'d');
 await db.exec("INSERT INTO task71_remote VALUES('test-meter','d','library',1250000000,'stored',1)");
 await assert.rejects(d.quote('meter',0,'zh',false,10),/INVALID_CAPACITY/);
 const usage=await d.quote('meter',0);
 assert.equal(usage.bytes,250000000);
 assert.equal(usage.amountMicros,52500);
 assert.equal((await d.confirm(usage.id)).state,'metering');
 await db.exec("UPDATE task71_remote SET bytes=1125000000 WHERE operation_id='test-meter'");
 assert.equal(charges,4);
 await assert.rejects(d.quote('fixed',1,'zh',false,10),/SCHEDULE_NEXT_CYCLE/);
 await d.changeNext('fixed',1,10);
 await add('c3',end+duration,end+duration*2);
 clock+=duration;
 await assert.rejects(d.renew(),/METER_UNVERIFIED/);
 assert.equal(wallet.get(usage.id).state,'dispatched');
 const proof=async (o,samples)=>{
   assert.equal(samples[0].stored_bytes,1250000000);
   assert.equal(samples.at(-1).source,'task71_remote');
   assert.equal(samples.at(-1).stored_bytes,1125000000);
   const intervals=samples.map((s,i)=>({seq:s.seq,startsAt:s.observed_at,endsAt:samples[i+1]?.observed_at??o.ends_at,
     storedBytes:s.stored_bytes,baseBytes:GB,otherGrants:0})).filter(s=>s.endsAt>s.startsAt);
   const [part]=intervals, {startsAt}=part;
   assert.throws(()=>integrateMeter(o,samples,[{...part,startsAt:startsAt+1}]),/METER_GAP/);
   assert.throws(()=>integrateMeter(o,samples,[{...part,storedBytes:0}]),/METER_DRIFT/);
   return {subject:o.subject,cycleId:o.cycle_id,orderId:o.id,sourceSha256:'a'.repeat(64),complete:true,intervals};
 };
 const measurement=await sealMeter({...ports,verifiedIntervals:proof},usage.id);
 const charge=Number((BigInt(measurement.byte_ms)*210000n+BigInt(GB)*BigInt(duration)-1n)/(BigInt(GB)*BigInt(duration)));
 assert.ok(charge>0 && charge<52500);
 assert.equal((await d.confirm(usage.id)).state,'applied');
 assert.equal(wallet.get(usage.id).amountMicros,charge);
 await db.exec("UPDATE task71_remote SET state='released' WHERE operation_id='test-meter'");
 assert.equal(charges,5);
 assert.equal((await d.confirm(usage.id)).state,'applied');
 assert.equal(charges,5);
 clock=start+duration/2;
 const transfer=expansionService(ports,'transfer-user');
 await transfer.confirm((await transfer.quote('transfer',0)).id);
 for(const scope of ['share','private']){
   await q(`INSERT INTO task22_shares(id,owner_kind,owner_ref,state,created_at,updated_at,expires_at,access_scope)
    VALUES(?,'user','transfer-user','active','','','2090-01-01T00:00:00.000Z',?)`,'transfer-session-'+scope,scope).run();
 }
 await q("UPDATE task22_shares SET expires_at=? WHERE id='transfer-session-private'",new Date(Date.now()+600000).toISOString()).run();
 await assert.rejects(transfer.retain('transfer-session-share',1),/INVALID_RETENTION/);
 assert.equal((await transfer.retain('transfer-session-private',1)).paidUntil,end);
 clock=end;
 assert.equal((await transfer.renew()).state,'applied');
 assert.equal(await q("SELECT expires_at FROM task22_shares WHERE id='transfer-session-private'").first('expires_at'),
   new Date(end+duration+protectionMs).toISOString());
 clock=end+duration;
 decline=true;
 const renewals=await Promise.all([transfer.quote('transfer',2,'zh',true),transfer.quote('transfer',2,'zh',true)]);
 assert.equal((await transfer.confirm(renewals[0].id)).state,'declined');
 await assert.rejects(transfer.confirm(renewals[1].id),/PLAN_CHANGED/);
 assert.equal((await transfer.status()).renewalFailed,true);
 assert.equal(await transfer.renew(),null);
 decline=false;
 assert.equal(await q("SELECT paid_until FROM task72_retained WHERE subject='transfer-user'").first('paid_until'),end+duration);
 // Task71 grant windows use the D1 clock, independent of the synthetic invoice clock.
 clock=Date.now()-10000;
 const subject='e', insert=async (id,bytes)=>q("INSERT INTO task71_remote VALUES(?,'e','library',?,'stored',1)",id,bytes).run();
 await insert('f1',700000000);await insert('f2',600000000);await insert('f3',500000000);
 assert.equal((await protectionPage(ports)).protectedCount,1);
 const first=await observeProtection(db,subject,clock);
 assert.equal(first.deadline,clock+protectionMs);
 assert.equal(await protectedStorage(env,subject),true);
 await db.exec("INSERT INTO task71_grants VALUES('recover','e',1000000000,0,4102444800000)");
 assert.equal(await protectedStorage(env,subject),false);
 await db.exec("UPDATE task71_grants SET expires_at=1 WHERE grant_id='recover'");
 const next=await observeProtection(db,subject,clock+1);
 assert.notEqual(first.generation,next.generation);
 env.TASK72_CLEANUP='1';
 const deleted=new Set();
 let drop=true;
 const frozenPorts={...ports,withFrozenInventory:async (owner,fn)=>fn({
    inventory:async()=> (await q('SELECT * FROM task71_inventory WHERE subject=?',owner).all()).results,
    verifyContinuity:async()=>true,
    verifyReceipt:async job=>deleted.has(job.item_id)?'complete':'missing',
    async deleteOwned(job){
      assert.equal(owner,subject);assert.ok(!deleted.has(job.item_id));
      await q("UPDATE task71_remote SET state='released' WHERE operation_id=? AND subject=?",job.item_id,owner).run();
      deleted.add(job.item_id);
      if (drop) {drop=false; throw Error('ack lost');}
    }
 })};
 const step=()=>cleanupStep(frozenPorts,subject);
 clock=next.deadline-1;
 assert.deepEqual(await cleanupPage(frozenPorts),{completed:0,blocked:0,after:null});
 assert.equal(await step(),'protected');
 clock++;
 await assert.rejects(cleanupStep({...ports,withFrozenInventory:async (owner,run)=>run({
   inventory:async()=>[
     {subject:owner,domain:'library',item_id:'f2',reserved:0,bytes:600000000},
     {subject:owner,domain:'library',item_id:'fabricated',reserved:0,bytes:600000000},
     {subject:owner,domain:'library',item_id:'other',reserved:0,bytes:600000000}],
   verifyContinuity:async()=>true,deleteOwned:async()=>assert.fail('must not delete from an incomplete inventory')
 })},subject),/INVENTORY_DRIFT/);
 await assert.rejects(step(),/ack lost/);
 assert.deepEqual(await cleanupPage(frozenPorts),{completed:2,blocked:0,after:null});
 assert.deepEqual([...deleted],['f1','f2']);
 assert.equal((await observeProtection(db,subject,clock)).deadline,null);
 // Real local R2 and Task22 cleanup. The synthetic remote inventory is split so
 // that the two-megabyte transfer is the largest individual file.
 const owner='transfer-user',file='synthetic-transfer-file',share='transfer-session-share';
 const bucket=await mf.getR2Bucket('FILES'), key='transfers/v2/development/objects/'+file+'/file';
 env.WYJ_STORAGE=bucket;env.WYJ_ENVIRONMENT='development';
 await bucket.put(key,new Uint8Array(2000001));
 await q("UPDATE task22_shares SET file_count=1,total_bytes=2000001 WHERE id=?",share).run();
 await q(`INSERT INTO task22_share_files(share_id,file_id,relative_path,file_name,size_bytes,part_count,preview_policy,object_key)
   VALUES(?,?,'sample.bin','sample.bin',2000001,1,'download_only',?)`,share,file,key).run();
 await q(`WITH RECURSIVE seq(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM seq WHERE i<500)
   INSERT INTO task71_remote SELECT 'remote-'||i,?,'library',2000000,'stored',1 FROM seq`,owner).run();
 await q("UPDATE task71_grants SET expires_at=starts_at+1 WHERE subject=?",owner).run();
 const observed=await observeProtection(db,owner,clock);
 assert.equal(observed.summary.overBytes,2000001);
 clock=observed.deadline;
 let stale=true, loseCache=true;
 const real=storageCleanupPorts({db,env,assertFrozen:async()=>true,purgeDerived:async()=>{
   if(loseCache){loseCache=false;throw Error('lost cache receipt');}
 },verifyDerived:async()=>true});
 const cleanup=()=>cleanupStep({...ports,withFrozenInventory:async (s,fn)=>fn({
   inventory:async()=> (await q('SELECT * FROM task71_inventory WHERE subject=?',s).all()).results,
   verifyContinuity:async()=>true,
   ...real,
   deleteOwned:async(job,authorize)=>{
     if(stale) await q("INSERT INTO task71_grants VALUES('just-recovered',?,1000000000,0,4102444800000)",owner).run();
     await real.deleteOwned(job,authorize);
   }
 })},owner);
 await assert.rejects(cleanup(),/STALE_CLEANUP/);
 assert.equal(await cleanup(),'cancelled');
 assert.ok(await bucket.head(key));
 stale=false;
 await db.exec("UPDATE task71_grants SET expires_at=1 WHERE grant_id='just-recovered'");
 const restored=await observeProtection(db,owner,clock);
 assert.notEqual(restored.generation,observed.generation);
 clock=restored.deadline-1;
 assert.equal(await cleanup(),'protected');
 clock++;
 await assert.rejects(cleanup(),/lost cache receipt/);
 assert.equal(await cleanup(),'complete');
 assert.equal(await bucket.head(key),null);
 assert.equal((await observeProtection(db,owner,clock)).summary.overBytes,0);
 assert.deepEqual((await db.prepare('PRAGMA foreign_key_check').all()).results,[]);
});
