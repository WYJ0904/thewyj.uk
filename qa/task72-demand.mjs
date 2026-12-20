import {intervalEvidence} from '../functions/_lib/task72-intervals.mjs';
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile, readdir } from "node:fs/promises";
import { Miniflare } from "miniflare";
import { expansionService, fundStorageGrowth, observeProtection } from "../functions/_lib/task72-renewals.mjs";
import { resourceBilling } from "../functions/_lib/task69-billing.mjs";
import { storageV1 } from "../functions/_lib/task71-storage.mjs";
import { integrateMeter, sealMeter } from "../functions/_lib/task72-meter.mjs";
import { remoteAction } from "../functions/_lib/task71-api.mjs";

test("protected intervals cost zero and independent holds never overlap",()=>{
  const order={id:"one",starts_at:0,ends_at:50,offset_bytes:0,bytes:100};
  const samples=[0,10,20,30,40].map((t,i)=>({
    order_id:i<2?"one":"two",source:i===0 || i===2?"activation":"event",
    seq:i+1,observed_at:t,stored_bytes:[150,250,250,250,150][i],
    protected:i===2?1:0,metered_bytes:i<2?100:200,other_grants:0
  }));
  const intervals=samples.map(s=>({startsAt:s.observed_at,endsAt:s.observed_at+10,seq:s.seq,
    baseBytes:100,otherGrants:0,storedBytes:s.stored_bytes}));
  // Before the timer is recorded, an uncovered interval is already free.
  // After funding recovers, the protection marker still wins until cleared.
  assert.equal(integrateMeter(order,samples,intervals),"2000");
  assert.equal(integrateMeter({...order,id:"two",offset_bytes:100},samples.slice(2),intervals.slice(2)),"500");
  assert.equal(integrateMeter({...order,ends_at:30},samples.slice(0,3).map(s=>({...s,protected:1})),intervals.slice(0,3)),"0");
});

test("meter enrollment, paid-member pricing, demand growth, budget and platform protection",async t=>{
  const mf=new Miniflare({modules:true,script:"export default {}",d1Databases:["DB"],cf:false,
    outboundService(){throw Error("offline");}});
  t.after(()=>mf.dispose());
  const db=await mf.getD1Database("DB");
  const dir=new URL("../cloudflare/migrations/",import.meta.url);
  for (const name of (await readdir(dir)).filter(n=>n.endsWith(".sql")).sort())
    await db.exec((await readFile(new URL(name,dir),"utf8")).replace(/\r?\n/g," "));
  const q=(sql,...args)=>db.prepare(sql).bind(...args);
  const subject="synthetic-demand";
  const env={WYJ_DB:db,TASK72_STORAGE:"1",TASK72_BILLING:"1",TASK72_METERING:"1"};
  await db.exec("UPDATE task71_control SET enabled=1");
  await q(`INSERT INTO task12_users(id,username,username_normalized,password_hash,password_scheme,password_iterations,role,
    registered_at,created_at,updated_at,source_updated_at) VALUES(?1,?1,?1,'','reset_required',0,'user','','','','')`,subject).run();
  let clock=Date.now()-60000, member=true, refuse=false;
  const end=clock+3600000;
  await q("INSERT INTO task72_cycles VALUES('test',?,?,?,?,?)",clock-3600000,end,"a".repeat(64),clock,end).run();
  await db.exec("INSERT INTO task72_offers VALUES('transfer','transfer',10000000000,1)");
  const holds=new Map();
  const ports={db,env,now:()=>clock,
    membershipForBilling:async()=>({version:"membership.v1",userId:subject,paidMember:member,asOf:new Date(clock).toISOString()}),
    catalog:(_,scopes,at)=>scopes.map(scope=>({...scope,policy:"aeris-cost.v1",currency:"CNY",version:"test",rateId:"test",
      effectiveFrom:at,validUntil:end,verifiedAt:at,retrievedAt:at,snapshotSha256:"c".repeat(64),
      sourceUrl:"https://developers.cloudflare.com/r2/pricing/index.md",microsPerUnit:{numerator:"10000",denominator:"1"}})),
    walletV1:async (_,input)=>{
      const {operationId:id,action}=input;
      if (action==="reserve") {
        if(refuse) return {ok:false,error:"INSUFFICIENT_FUNDS",retryable:false};
        assert.equal(input.business,"expansion");
        assert.ok(!holds.has(id));
        holds.set(id,{...input,ok:true,state:"reserved",paidMicros:input.amountMicros,giftMicros:0});
      }
      const row=holds.get(id);
      if(action==="dispatch") row.state="dispatched";
      if(action==="release" || action==="settle"){
        row.state=action==="release"?"released":"settled";
        row.paidMicros=row.amountMicros=input.amountMicros??0;
      }
      return {...row};
    }
  };
  const api=expansionService(ports,subject);
  assert.equal((await api.quote("fixed",0,"en",false,120)).amountMicros,1200000);
  assert.equal((await api.quote("transfer",0)).amountMicros,100000);
  // Crash between reserve and dispatch, then disable metering. A released
  // zero-valued quote must never be taken as consent to start paid service.
  const stopped=await api.quote("meter",0);
  await q("UPDATE task72_orders SET state='processing' WHERE id=?",stopped.id).run();
  await resourceBilling(ports,subject,"aeris").reserve(stopped.id);
  env.TASK72_METERING="0";
  assert.equal((await api.confirm(stopped.id)).state,"declined");
  assert.equal((await api.status()).current,null);
  env.TASK72_METERING="1";
  const empty=await api.quote("meter",0);
  assert.equal(empty.amountMicros,0);
  assert.equal(empty.multiplierTenths,16);
  assert.equal((await api.confirm(empty.id)).state,"applied");
  assert.equal((await api.status()).meterEnabled,true);
  const grow=bytes=>fundStorageGrowth(env,subject,bytes,ports);
  await grow(1e9);
  assert.equal(holds.size,0);
  await api.changeNext(null,1);
  const reserve=async (id,bytes)=>{
    const result=await remoteAction(db,{subject,version:"storage.v1",operationId:id.repeat(32),domain:"library",action:"reserve",bytes});
    assert.equal(result.status,200);
  };
  const commit=async id=>q("UPDATE task71_remote SET state='stored' WHERE subject=? AND operation_id=?",subject,id.repeat(32)).run();
  await reserve("a",1e9);
  await commit("a");
  await grow(250000000);
  assert.equal([...holds.values()][0].amountMicros,2000);
  assert.equal((await api.status()).next,null);
  await reserve("b",250000000);
  await commit("b");
  member=false;
  await q("UPDATE task69_policy SET limit_micros=2000 WHERE subject=?",subject).run();
  await grow(5e9);
  assert.equal(holds.size,1);
  await q("UPDATE task69_policy SET limit_micros=NULL WHERE subject=?",subject).run();
  refuse=true;
  await grow(5e9);
  assert.equal((await storageV1(db,subject)).extraBytes,250000000);
  refuse=false;
  const results=await Promise.allSettled([grow(5e9),grow(5e9)]);
  assert.ok(results.some(r=>r.status==="fulfilled"));
  assert.equal(holds.size,2);
  assert.equal([...holds.values()][1].amountMicros,50000);
  assert.equal((await storageV1(db,subject)).extraBytes,5250000000);
  await reserve("c",5e9);
  await commit("c");
  await q("INSERT INTO task71_remote VALUES('legacy',?,'legacy',500000000,'stored',1)",subject).run();
  const before=await observeProtection(db,subject);
  assert.equal(before.summary.overBytes,500000000);
  await grow(123);
  assert.equal(holds.size,2);
  assert.ok((await api.status()).deadline);
  await q("UPDATE task71_remote SET state='released' WHERE operation_id='legacy' AND subject=?",subject).run();
  assert.equal((await observeProtection(db,subject)).deadline,null);
  assert.equal(holds.size,2);
  assert.equal((await api.status()).next,null);
  // A funded upload that never becomes stored has zero usage. The final
  // hold covers the next range only, without charging the existing files.
  await grow(10000000);
  assert.equal(holds.size,3);
  const unused=[...holds.keys()].at(-1);
  const reference=async (order,samples)=>({
    subject,orderId:order.id,cycleId:order.cycle_id,complete:true,sourceSha256:"a".repeat(64),
    intervals:samples.map((s,i)=>({startsAt:s.observed_at,endsAt:samples[i+1]?.observed_at??end,seq:s.seq,
      storedBytes:s.stored_bytes,otherGrants:s.other_grants,baseBytes:1e9})).filter(p=>p.endsAt>p.startsAt)
  });
  const proof=async(order,samples)=>{
    const actual=await intervalEvidence(db,order,samples);
    const expected=await reference(order,samples);
    assert.equal(integrateMeter(order,samples,actual.intervals),integrateMeter(order,samples,expected.intervals));
    assert.match(actual.sourceSha256,/^[a-f0-9]{64}$/);
    await assert.rejects(intervalEvidence(db,order,samples.map(r=>({...r,stored_bytes:r.stored_bytes+1}))),/METER_DRIFT/);
    return actual;
  };
  const markers=await q("SELECT count(*) n FROM task72_samples WHERE source='task72_protection'").first("n");
  assert.equal(markers,2);
  clock=end;
  for (const [id,hold] of holds){
    const record=await sealMeter({...ports,verifiedIntervals:proof},id);
    if (id===unused) assert.equal(record.byte_ms,"0");
    else assert.ok(BigInt(record.byte_ms)>0n);
    assert.equal((await api.confirm(id)).state,"applied");
    assert.equal(hold.state,id===unused?"released":"settled");
    assert.equal((await api.confirm(id)).state,"applied");
  }
  assert.equal(await q("SELECT COUNT(*) n FROM task27_notifications WHERE source_event='resource_charge'").first("n"),2);
  assert.deepEqual((await db.prepare("PRAGMA foreign_key_check").all()).results,[]);
});
