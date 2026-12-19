import assert from "node:assert/strict";
import {test} from "node:test";
import {readFile,readdir} from "node:fs/promises";
import {Miniflare} from "miniflare";
import {refreshStoragePeriod} from "../functions/_lib/task72-period.mjs";
import {expansionService} from "../functions/_lib/task72-renewals.mjs";
import {scheduledStorage} from "../functions/_lib/task72-maintenance.mjs";

test("R2 subscription import, strict origin and exact leap-month interval at the last millisecond", async t=>{
  const mf=new Miniflare({modules:true,script:"export default {}",d1Databases:["DB"],cf:false,
    outboundService(){throw Error("offline");}});
  t.after(()=>mf.dispose());
  const db=await mf.getD1Database("DB");
  const dir=new URL("../cloudflare/migrations/",import.meta.url);
  for (const file of (await readdir(dir)).filter(f=>f.endsWith(".sql")).sort()) {
    await db.exec((await readFile(new URL(file,dir),"utf8")).replace(/\r?\n/g," "));
  }
  const start="2028-02-17T08:21:03.125+08:00", end="2028-03-18T00:21:03.125Z";
  const duration=Date.parse(end)-Date.parse(start);
  const env={WYJ_DB:db,TASK72_STORAGE:"1",TASK72_BILLING:"1",TASK72_CF_ACCOUNT:"a".repeat(32),
    TASK72_R2_SUBSCRIPTION:"b".repeat(32),TASK72_R2_RATE_PLAN:"synthetic-r2",TASK72_SUBSCRIPTION_READ_TOKEN:"fixture"};
  const item={id:env.TASK72_R2_SUBSCRIPTION,state:"Paid",current_period_start:start,current_period_end:end,
    rate_plan:{id:env.TASK72_R2_RATE_PLAN}};
  let clock=Date.parse(start), response=item;
  const ports={db,env,now:()=>clock,request:async(url,init)=>{
    assert.equal(url,"https://api.cloudflare.com/client/v4/accounts/"+env.TASK72_CF_ACCOUNT+"/subscriptions/"+item.id);
    assert.equal(init.redirect,"error");
    return Response.json({success:true,result:response});
  },catalog:(_,scopes,at)=>scopes.map(scope=>({...scope,currency:"USD",policy:"aeris-cost.v1",
    sourceUrl:"https://developers.cloudflare.com/r2/pricing/index.md",verifiedAt:at,retrievedAt:at,effectiveFrom:at,
    validUntil:at+600000,version:"synthetic",rateId:"synthetic",snapshotSha256:"c".repeat(64),
    microsPerUnit:{numerator:"15000",denominator:"1"}})),
    fixing:async()=>({id:"test",source:"fixture",observationDate:"fixture",effectiveFrom:clock,
      validUntil:clock+600000,numerator:"700001",denominator:"100000"})};
  assert.equal(await scheduledStorage(ports),null);
  await assert.rejects(refreshStoragePeriod(ports),/PERIOD_DISABLED/);
  env.TASK72_PERIOD_SYNC="1";
  for (const bad of [{id:"other"},{state:"Cancelled"},{rate_plan:{id:"unrelated"}},
    {current_period_start:"2028-02-30T00:00:00Z"},{current_period_end:"2028-03-18"}]) {
    response={...item,...bad};
    await assert.rejects(refreshStoragePeriod(ports),/PERIOD_UNVERIFIED/);
  }
  response=item;
  await db.exec("UPDATE task71_control SET enabled=1");
  env.TASK72_MAINTENANCE="1";
  assert.equal((await scheduledStorage(ports)).blocked,0);
  assert.deepEqual(await refreshStoragePeriod(ports),{start:Date.parse(start),end:Date.parse(end)});
  response={...item,current_period_end:"2028-03-19T00:00:00Z"};
  await assert.rejects(refreshStoragePeriod(ports),/PERIOD_CONFLICT/);
  response=item;
  await assert.rejects(db.exec("INSERT INTO task72_offers VALUES('bad','fixed',1000000001,1)"),/constraint/i);
  await db.exec("INSERT INTO task12_users(id,username,username_normalized,password_hash,password_scheme,password_iterations,role,registered_at,created_at,updated_at,source_updated_at) VALUES('cycle','cycle','cycle','','reset_required',0,'user','','','','')");
  const api=expansionService(ports,"cycle");
  for(const remaining of [duration,duration-1,345678901,1]){
    clock=Date.parse(end)-remaining;
    const quote=await api.quote("fixed",0,"zh",false,70);
    const divisor=1000000000n*100000n*BigInt(duration);
    const n=30000n*700001n*70000000000n*BigInt(remaining);
    assert.equal(quote.amountMicros,Number((n+divisor-1n)/divisor));
    assert.ok(quote.expiresAt<=Date.parse(end));
  }
  clock++;
  await assert.rejects(api.quote("fixed",0,"zh",false,70),/PERIOD_UNVERIFIED/);
  await assert.rejects(refreshStoragePeriod(ports),/PERIOD_UNVERIFIED/);
});
