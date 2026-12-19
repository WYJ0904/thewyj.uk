// Optional integration with the sibling Task68 checkout. No external requests or persisted databases.
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { randomBytes, randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { Miniflare } from "miniflare";
import { purchase, runMembershipCycles } from "../../functions/_lib/task67-commerce.mjs";
import { membershipForBilling } from "../../functions/_lib/task67-entitlements.mjs";
import { walletV1 } from "../../functions/_lib/task68-wallet.mjs";
import { createPaymentOrder, confirmPaymentOrder, processPaymentOrder } from "../../functions/_lib/task13-service.mjs";

assert(process.argv[2],"Pass the local DS Task68 checkout as the first argument");
const ds = resolve(process.argv[2]);
const requireDS = createRequire(resolve(ds,"package.json"));
const { applyFixtureMigrations } = await import(pathToFileURL(resolve(ds,"scripts/db/task27/schema.mjs")));
const { Miniflare: DS, convertV4MiniflareOptions } = requireDS("miniflare");
const bundle = await requireDS("esbuild").build({stdin:{resolveDir:ds,loader:"ts",contents:
  'import {onRequest} from "./functions/api/[[path]].ts"; export default {fetch(request,env){return onRequest({request,env})}}'},
  bundle:true,write:false,platform:"neutral",format:"esm",mainFields:["module","main"]});
const issuer="http://127.0.0.1:8381",target="http://127.0.0.1:8380",client="wallet-test";
const secret=randomBytes(32).toString("base64url");
const common={DS_SHARED_WALLET_ENABLED:"true",DS_SHARED_WALLET_SECRET:secret};
const runtime=new DS(convertV4MiniflareOptions({modules:true,script:bundle.outputFiles[0].text,
  compatibilityDate:"2026-11-18",d1Databases:{DB:randomUUID()},bindings:{
    ...common,DS_ENV:"local",DS_AERIS_SSO_ENABLED:"true",DS_AUTH_ORIGIN:target,AERIS_ISSUER:issuer,
    AERIS_CLIENT_ID:client,AERIS_CLIENT_SECRET:randomBytes(32).toString("base64url"),DS_WALLET_CHARGING_ENABLED:"true",
  },outboundService(){throw Error("No external money I/O");}}));
const aeris=new Miniflare({modules:true,script:"export default {fetch(){return new Response()}}",
  compatibilityDate:"2026-08-06",d1Databases:["WYJ_DB"],d1Persist:false});
const original=globalThis.fetch;
try {
  const ledger=await runtime.getD1Database("DB");
  await applyFixtureMigrations(ledger);
  const db=await aeris.getD1Database("WYJ_DB");
  for(const file of (await readdir("cloudflare/migrations")).filter(f=>f.endsWith(".sql")).sort())
    await db.exec((await readFile("cloudflare/migrations/"+file,"utf8")).replace(/^\s*--.*$/gm,"").replace(/\r?\n/g," "));
  const env={...common,WYJ_DB:db,WYJ_ENVIRONMENT:"development",TASK67_WALLET_ENABLED:"true",AERIS_DS_SSO_ENABLED:"true",
    AERIS_DS_SSO_ISSUER:issuer,AERIS_DS_SSO_ORIGIN:target,AERIS_DS_SSO_CLIENT_ID:client};
  const user={id:"aeris-owner",username:"aeris-owner",role:"user"};
  const admin={id:"staff",username:"staff",role:"super_admin"};
  for(const u of [user,admin])
    await db.prepare(`INSERT INTO task12_users(id,username,username_normalized,password_hash,password_scheme,password_iterations,role,
      registered_at,created_at,updated_at,source_updated_at) VALUES(?1,?1,?1,'','reset_required',0,?2,?3,?3,?3,?3)`)
      .bind(u.id,u.role,new Date().toISOString()).run();
  await ledger.batch([ledger.prepare("INSERT INTO users(id,status) VALUES('owner','active'),('staff','active')"),
    ledger.prepare("INSERT INTO aeris_identities VALUES(?,?,'owner')").bind(issuer,user.id)]);
  for(const gift of [true,false]) await ledger.prepare(`INSERT INTO ds_wallet_postings
    (id,user_id,kind,debit_account,credit_account,amount_micros,evidence_digest,created_at,
    operation_key,business_ref,actor_id,reason,gift_micros)
    VALUES(?1,'owner','adjustment','wallet_adjustments','prepaid_liability',?2,lower(hex(randomblob(32))),?3,
      ?1,?1,'staff','synthetic',?4)`).bind(gift?"gift":"paid",50000000,Date.now(),gift?50000000:0).run();
  let drop=false;
  globalThis.fetch=async (url,options)=>{
    assert.equal(url,target+"/api/internal/aeris-wallet/v1");
    const response=await runtime.dispatchFetch(url,options);
    if(drop && JSON.parse(options.body).action==="membership"){
      drop=false;
      assert.equal((await response.json()).state,"settled");
      throw new Error("fixture dropped completed response");
    }
    return response;
  };
  const balance=()=>walletV1(env,{action:"balance",subject:user.id});
  const buy=plan=>purchase(db,env,user,{key:randomUUID(),plan});
  assert.equal((await balance()).paidMicros,50000000);
  await buy("tools_monthly");
  assert.equal((await balance()).paidMicros,30000000);
  // The remote ledger commits, then the first local grant rolls back.
  await db.exec("CREATE TRIGGER fail_local_grant BEFORE INSERT ON task13_user_memberships WHEN NEW.plan_code='all_access_monthly' BEGIN SELECT RAISE(ABORT,'injected_failure'); END;");
  await assert.rejects(buy("all_access_monthly"),/injected_failure/);
  assert.equal((await db.prepare("SELECT count(*) AS c FROM task67_credits").first()).c,0);
  assert.equal((await db.prepare("SELECT count(*) AS c FROM task67_operations WHERE state='pending'").first()).c,1);
  assert.deepEqual((await membershipForBilling(db,user.id)).plans,["tools_monthly"]);
  await assert.rejects(buy("all_access_monthly"),{code:"membership_busy"});
  await db.exec("DROP TRIGGER fail_local_grant;");
  const after=await balance();
  assert(after.paidMicros<=20000000 && after.paidMicros>19990000,JSON.stringify(after));
  assert.equal(after.giftMicros,50000000);
  assert.equal((await membershipForBilling(db,user.id)).allAccess,false);
  await db.prepare("UPDATE task67_operations SET lease='' WHERE state='pending'").run();
  assert.deepEqual(await runMembershipCycles(env),{checked:1,failed:0});
  assert.deepEqual(await balance(),after);
  assert.equal((await membershipForBilling(db,user.id)).allAccess,true);
  await assert.rejects(buy("all_access_monthly"),{code:"membership_insufficient"});
  assert.deepEqual(await balance(),after);
  await db.prepare("UPDATE task13_user_memberships SET status='expired' WHERE plan_code='all_access_monthly'").run();
  const direct=async plan=>{
    const {request}=await createPaymentOrder(db,user,{plan,payment_method:"wechat"},env);
    await confirmPaymentOrder(db,user,request.id);
    await processPaymentOrder(db,admin,request.id,"approve","",env);
  };
  await direct("finance_monthly");
  const {request}=await createPaymentOrder(db,user,{plan:"all_access_monthly",payment_method:"alipay"},env);
  await confirmPaymentOrder(db,user,request.id);
  drop=true;
  await assert.rejects(processPaymentOrder(db,admin,request.id,"approve","",env),{code:"membership_pending"});
  const credited=await balance();
  await assert.rejects(processPaymentOrder(db,admin,request.id,"reject","",env));
  await db.prepare("UPDATE task67_operations SET lease='' WHERE state='pending'").run();
  await processPaymentOrder(db,admin,request.id,"approve","",env);
  assert.deepEqual(await balance(),credited);
  assert.deepEqual((await membershipForBilling(db,user.id)).plans,["all_access_monthly"]);
  const end=await balance();
  assert(end.paidMicros>after.paidMicros+7990000 && end.paidMicros<=after.paidMicros+8000000);
  assert.equal(end.giftMicros,after.giftMicros);
  assert.deepEqual((await ledger.prepare("PRAGMA foreign_key_check").all()).results,[]);
  assert.deepEqual((await db.prepare("PRAGMA foreign_key_check").all()).results,[]);
  console.log("PASS two isolated D1s with signed Task68 route, lost settled response, paid-only membership, direct credit and unchanged gifts");
} finally {
  globalThis.fetch=original;
  await Promise.all([runtime.dispose(),aeris.dispose()]);
}
