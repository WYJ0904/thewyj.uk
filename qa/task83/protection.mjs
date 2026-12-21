import {withLocalApp} from '../task40/browser-local.mjs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {referenceRate} from '../../functions/_lib/finance-fx.mjs';
import {basic} from '../../functions/_lib/task70-providers.mjs';
await withLocalApp(async({env,db,after,password,errors})=>{
 let calls=0;
 Object.assign(env,{TASK71_STORAGE:'1',TASK72_STORAGE:'1',TASK83_CLIP:'1',TASK83_NOTES:'1',TASK83B_IMPORT:'1',TASK48_KNOWLEDGE_ENABLED:'true',
 TASK16_CLOUD_READS_ENABLED:'true',TASK16_CLOUD_WRITES_ENABLED:'true',TASK70_AI_ENABLED:'true',FINANCE_AI_ENABLED:'true',FINANCE_AI_KILL_SWITCH:'false',FINANCE_AI_MODEL:basic,
 WORKERS_AI_ENABLED:'true',AI:{run:async(model,input)=>{
   calls++;
   assert.equal(model,basic);
   assert.ok(!JSON.stringify(input).includes('27.32'));
   return {response:{items:[{row_index:0,category_id:'cat_food'}]},usage:{prompt_tokens:120,completion_tokens:25}};
 }}});
 await db.exec('UPDATE task71_control SET enabled=1');
 await referenceRate(db,'USD','CNY',new Date().toISOString().slice(0,10),{fetcher:async()=>Response.json({date:new Date().toISOString().slice(0,10),base:'USD',quote:'CNY',rate:'7.0000'})});
 await db.prepare("INSERT INTO task16_finance_categories(id,user_id,name,applies_to,status,created_at,updated_at) VALUES('cat_food','t40learner','Food','expense','active',?1,?1)").bind(new Date().toISOString()).run();
 const browser=await chromium.launch({channel:'msedge'});
 const page=await browser.newPage({viewport:{width:1280,height:860},serviceWorkers:'block'});
 try{
 await page.goto(after+'/login');
 await page.fill('#usernameInput','t40learner');await page.fill('#secretInput',password);
 const login=page.waitForResponse(r=>r.url()===after+'/api/login'&&r.request().method()==='POST');
 await page.click('#loginSubmitBtn');const {session}=await (await login).json();assert.ok(session);
 await page.locator('#dashboardGreeting').filter({hasText:'t40learner'}).waitFor();
 const req=async(path,body,expect=200,method=body?'POST':'GET')=>{
   const r=await fetch(after+'/api/'+path,{method,headers:{'X-Session-Token':session,Origin:after,'Content-Type':'application/json','X-Finance-Money-Version':'3','X-Idempotency-Key':crypto.randomUUID()},body:body?JSON.stringify(body):undefined});
   const res=await r.json();
   console.log(method,path.replace(/[a-f0-9]{25,}/g,'id'),r.status,res.code||'');
   assert.equal(r.status,expect,JSON.stringify({code:res.code,msg:res.message}));
   return res;
 };
 const f='finance/imports/batches',k='knowledge/clips';
 const rows=[{merchant:'Corner cafe',amount:'27.32',currency:'CNY',direction:'expense',occurred_at_ms:1797841111000,source_key:'wechat:TEST001'}];
 const create=()=>req(f,{idempotency_key:crypto.randomUUID(),source_format:'wechat_csv',rows},201);
 const first=await create(),second=await create();
 const id=f+'/'+first.batch.id;
 const intent=await req(k,{title:'Test article',url:'https://example.test/demo?discard=1',content_sha256:'a'.repeat(64),idempotency_key:crypto.randomUUID()},201);
 const clip=k+'/'+intent.clip.id;
 await req('finance/ai/consent',{enabled:true,expected_revision:0});
 const quote=await req(id+'/classify-ai',{quote_only:true,expected_revision:1});
 assert.equal(calls,0);assert.equal(quote.quote.maximum,0);
 const ai={model:quote.quote.model,consent_revision:quote.quote.consent_revision,maximum:0,expected_revision:1,confirm:true,row_indices:[0]};
 const aiResult=await req(id+'/classify-ai',ai);assert.equal(calls,1);assert.equal(aiResult.classified,1);
 let draft=await req(id);assert.equal(draft.rows[0].category_id,'');assert.equal(draft.rows[0].suggested_category_id,'cat_food');
 console.log('PASS metered quote, consent, simulated AI suggestion only');
 const revised=await req(id+'/rows/0',{expected_revision:1,category_id:'cat_food'},200,'PATCH');
 const payload={confirm:true,expected_revision:revised.batch.revision,operation_id:crypto.randomUUID()};
 await req(id+'/commit',payload);
 assert.ok((await req(id+'/commit',payload)).idempotent_replay);
 assert.equal((await create()).rows[0].dedup_state,'confirmed_duplicate');
 rows[0].source_key='wechat:TEST002';
 const similar=await create();assert.equal(similar.rows[0].dedup_state,'suspected_duplicate');assert.equal(similar.rows[0].selected,false);
 await db.exec("INSERT INTO task71_remote VALUES('synthetic','t40learner','library',3500000000000,'stored',1)");
 assert.ok((await req('finance/imports/capabilities')).storage_protected);
 await req(f,{idempotency_key:crypto.randomUUID(),source_format:'generic_csv',rows},403);
 await req(f+'/'+second.batch.id+'/commit',payload,403);
 await req(id+'/export?format=csv');await req(id+'/undo',{confirm:true});
 await req(f+'/'+second.batch.id+'/cancel',{});
 await req(k,{},403);await req(k+'/sync',{operations:[]},403);await req(k+'/sync?since=0');await req(clip+'/abort',{});
 assert.equal((await db.prepare("SELECT count(*) n FROM task16_finance_transactions WHERE status='active'").first()).n,0);
 assert.equal(calls,1);assert.deepEqual(errors,[]);
 console.log('PASS gated writes, permitted read, cancel, undo, abort and replay');
 }finally{await browser.close();}
},{compareBaseline:false});
