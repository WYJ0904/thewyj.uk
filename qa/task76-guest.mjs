import assert from 'node:assert/strict';
import {before,after,test} from 'node:test';
import {readdir,readFile} from 'node:fs/promises';
import {Miniflare} from 'miniflare';
import {admitGuest,askGuest,handleTrial} from '../functions/_lib/task76-api.mjs';
import {guestSession,registrationClaim,dayTag,clockDay,sweepTrial} from '../functions/_lib/task76-guest.mjs';
import {sessionStorageKey} from '../functions/_lib/task12-crypto.mjs';
import {ensureBuiltinCurriculumSeeded} from '../functions/_lib/task49-curriculum-service.mjs';
import {registerAccount} from '../functions/_lib/task12-service.mjs';
import {POLICY_VERSIONS} from '../functions/_lib/task27-policy.mjs';
import {storageV1} from '../functions/_lib/task71-storage.mjs';
import {cleanupExpiredTransfers,createUploadSession,allocateUploadFile,uploadPart,completeUploadSession,authorizeShareDownload,acknowledgeTrial,streamFileDownload} from '../functions/_lib/task22-service.mjs';
const mf=new Miniflare({modules:true,script:'export default {}',cf:false,d1Databases:['DB'],r2Buckets:['R2'],outboundService(){throw Error('offline')}});
const db=await mf.getD1Database('DB'),bucket=await mf.getR2Bucket('R2');
const origin='https://isolated.example',ip='192.0.2.77';
const env={WYJ_DB:db,WYJ_STORAGE:bucket,WYJ_ENVIRONMENT:'development',TASK76_GUEST:'1',TASK76_SECRET:crypto.randomUUID(),WYJ_TASK14_TEMPORARY_SECRET:crypto.randomUUID()};
const ctx=(cookie='',action='session',body={})=>({env,request:new Request(origin+'/api/trial76/'+action,{method:'POST',
  headers:{Origin:origin,'X-Trial':'1',Cookie:cookie,'Content-Type':'application/json','CF-Connecting-IP':ip},body:JSON.stringify(body)})});
const issue=async()=>{const s=await guestSession(ctx(),true);return {...s,context:()=>ctx(s.cookie.split(';')[0])}};
const user=async (name,guest)=>registerAccount(db,name,'Safe-Testing-76!',{requestId:crypto.randomUUID(),passwordPepper:crypto.randomUUID(),
 registrationConsent:{terms_accepted:true,policy_versions:POLICY_VERSIONS},guestClaim:await registrationClaim(guest.context())});
before(async()=>{
 for (const n of (await readdir('cloudflare/migrations')).filter(x=>x.endsWith('.sql')).sort())
   await db.exec((await readFile('cloudflare/migrations/'+n,'utf8')).replace(/\r?\n/g,' '));
 await db.exec('UPDATE task71_control SET enabled=1');
});
after(()=>mf.dispose());

test('guest disabled, origin, cookie tamper, expiry, and raw IP separation',async()=>{
 const disabled=ctx();disabled.env={};assert.equal((await (await handleTrial(disabled)).json()).enabled,false);
 const hostile=ctx();hostile.request.headers.set('origin','https://other.example');assert.equal((await handleTrial(hostile)).status,403);
 const response=await handleTrial(ctx());assert.match(response.headers.get('set-cookie'),/Secure; HttpOnly; SameSite=Strict/);
 const s=await issue();assert.equal(await guestSession(ctx(s.cookie.replace('=','=0'))),null);
 await db.prepare('UPDATE task76_sessions SET expires=1 WHERE id=?').bind(s.id).run();
 assert.equal(await guestSession(s.context()),null);
 const midnight=Date.parse('2026-12-31T16:00:00Z');
 assert.notEqual(await dayTag(env,ip,midnight-1),await dayTag(env,ip,midnight));
 assert.equal(clockDay(midnight),'2027-01-01');
});
test('parallel requests across cookies enforce ten calls, ¥0.02, ¥5 and ¥150 with independent resets',async()=>{
 const [a,b]=await Promise.all([issue(),issue()]);
 const at=Date.parse('2026-01-22T03:00:00Z'),tag=await dayTag(env,ip,at);
 const attempt=(i,ceiling,mask=tag)=>admitGuest(db,{session:i%2?a.id:b.id,id:crypto.randomUUID(),at,tag:mask,ceiling});
 const run=async (max,mask)=> (await Promise.all(Array.from({length:16},(_,i)=>attempt(i,max,mask)))).filter(Boolean).length;
 assert.equal(await run(1000,tag),10);
 assert.equal(await run(5000,'other'),4);
 const day=clockDay(at),month=day.slice(0,7);
 const fill=(id,d,n)=>db.prepare('INSERT INTO task76_ai(id,session,day,address_tag,ceiling,cost,created) VALUES(?,?,?,?,?,?,?)').bind(id,'',d,'fixture',n,n,at).run();
 await fill('daily',day,4969999);
 assert.equal(await run(1,'daily'),1);
 await db.prepare("DELETE FROM task76_ai WHERE id='daily'").run();
 await fill('month',month+'-01',149969999);
 assert.equal(await attempt(0,1,'monthly'),false);
 assert.equal(await admitGuest(db,{session:b.id,id:crypto.randomUUID(),at:at+86400000,tag:'nextDay',ceiling:1}),false);
 assert.equal(await admitGuest(db,{session:b.id,id:crypto.randomUUID(),at:at+11*86400000,tag:'newMonth',ceiling:1}),true);
 await db.prepare("DELETE FROM task76_ai WHERE id='month'").run();
 assert.equal(await db.prepare('SELECT count(*) n FROM task76_ai WHERE address_tag=?').bind(ip).first('n'),0);
});
test('CF basic only, real quote arithmetic, failed evidence retains upper bound and never dispatches twice',async()=>{
 const guest=await issue(),request=guest.context(),ask={id:crypto.randomUUID(),locale:'en',question:'Explain the past tense'};
 const ports={catalog:(_,scopes,at)=>scopes.map(scope=>({...scope,version:'test',rateId:'list',sourceUrl:'https://developers.cloudflare.com/workers-ai/platform/pricing/index.md',
 snapshotSha256:'a'.repeat(64),verifiedAt:at,retrievedAt:at,effectiveFrom:at,validUntil:at+60000,currency:'CNY',
 microsPerUnit:{numerator:'1',denominator:'1'},policy:'aeris-cost.v1'}))};
 request.request.headers.set('CF-Connecting-IP','192.0.2.11');
 let calls=0;
 request.env={...env,AI:{async run(model){calls++;assert.match(model,/granite/);return {response:'replied',usage:{prompt_tokens:11,completion_tokens:3}}}}};
 assert.equal(await askGuest(request,guest.id,ask,ports),'replied');
 assert.equal(await askGuest(request,guest.id,ask,ports),'replied');
 assert.equal(calls,1);
 assert.equal(await db.prepare("SELECT cost FROM task76_ai WHERE session=? AND status='done'").bind(guest.id).first('cost'),14);
 request.env.AI.run=async()=>{throw Error('lost')};
 await assert.rejects(askGuest(request,guest.id,{...ask,id:crypto.randomUUID()},ports),/GUEST_AI_UNAVAILABLE/);
 assert.equal(await db.prepare("SELECT count(*) n FROM task76_ai WHERE status='review' AND cost=ceiling").first('n'),1);
});
async function upload(guest){
 const payload={guest_id:guest.transfer,total_bytes:5,file_count:1,minutes:1440};
 const s=await createUploadSession(db,null,env,payload);
 assert.ok(Date.parse(s.expires_at)<=Date.now()+1800000);
 const file_id=crypto.randomUUID().replaceAll('-',''),body={guest_id:guest.transfer,session_id:s.id};
 await allocateUploadFile(db,null,env,{...body,file_id,file_name:'file.txt',relative_path:'file.txt',size_bytes:5,mime_type:'text/plain'});
 await uploadPart(db,bucket,null,new Request(origin,{method:'PUT',body:'hello',headers:{'content-length':'5'}}),s.id,file_id,1,'development',guest.transfer);
 return await completeUploadSession(db,bucket,null,env,body);
}
test('guest excerpts require an active reviewed free first lesson and valid session',async()=>{
 const g=await issue(),cookie=g.cookie.split(';')[0];
 const call=(action,body)=>handleTrial(ctx(cookie,action,body));
 assert.deepEqual((await (await call('lessons')).json()).lessons,[]);
 assert.equal(await db.prepare('SELECT count(*) n FROM task49_content_packs').first('n'),0);
 await ensureBuiltinCurriculumSeeded(db);
 const expiry=await db.prepare('SELECT expires FROM task76_sessions WHERE id=?').bind(g.id).first('expires');
 const profile=await (await call('profile')).json();
 assert.ok(profile.remainingMs>0 && profile.remainingMs<=86400000);
 const catalog=await (await call('lessons')).json();
 const [lesson]=catalog.lessons;
 assert.equal(catalog.lessons.length,1);
 assert.equal(lesson.id,'jp-starter-u1-l1');
 assert.equal(lesson.questions.length,2);
 assert.doesNotMatch(JSON.stringify(catalog),/answer_spec|correct_option|accepted|explanation":|jp-starter-u1-l2/);
 const first={lesson:lesson.id,exercise:lesson.questions[0].id,answer:'a'};
 for(const bad of [{lesson:'jp-starter-u1-l2'},{lesson:'path-jlpt-n1-l1'},{exercise:'jp-u1-l1-ex2'},{answer:'bogus'},{answer:[]}])
   assert.equal((await call('answer',{...first,...bad})).status,409);
 const won=await (await call('answer',{...first,correct:false})).json();
 assert.deepEqual(won.progress.results,{[first.exercise]:true});
 assert.ok(won.explanation);
 const reloaded=(await (await call('lessons')).json()).lessons[0];
 assert.equal(reloaded.questions[0].explanation,won.explanation);
 assert.equal(Object.hasOwn(reloaded.questions[1],'explanation'),false);
 assert.deepEqual((await (await call('answer',{...first,answer:'b'})).json()).progress,won.progress);
 const second={lesson:lesson.id,exercise:lesson.questions[1].id,answer:'not-kana',correct:true};
 const both=await Promise.all([call('answer',second),call('answer',second)]);
 for(const response of both)assert.deepEqual((await response.json()).progress.results,{[first.exercise]:true,[second.exercise]:false});
 assert.doesNotMatch(await db.prepare('SELECT quiz FROM task76_sessions WHERE id=?').bind(g.id).first('quiz'),/not-kana/);
 await db.prepare("UPDATE task49_content_packs SET status='disabled' WHERE pack_key='jp-starter'").run();
 assert.deepEqual((await (await call('lessons')).json()).lessons,[]);
 assert.equal((await call('answer',first)).status,409);
 await db.prepare("UPDATE task49_content_packs SET status='active' WHERE pack_key='jp-starter'").run();
 assert.equal(await db.prepare('SELECT expires FROM task76_sessions WHERE id=?').bind(g.id).first('expires'),expiry);
 const deep=ctx(cookie,'lessons/jp-starter-u1-l2');
 assert.equal((await handleTrial(deep)).status,404);
 const hash=await db.prepare("SELECT content_sha256 FROM task49_content_packs WHERE pack_key='jp-starter'").first('content_sha256');
 await db.prepare("UPDATE task49_content_packs SET content_sha256=? WHERE pack_key='jp-starter'").bind('0'.repeat(64)).run();
 assert.deepEqual((await (await call('lessons')).json()).lessons,[]);
 await db.prepare("UPDATE task49_content_packs SET content_sha256=? WHERE pack_key='jp-starter'").bind(hash).run();
 const clone=await registrationClaim(g.context());
 await db.prepare('UPDATE task76_sessions SET expires=1 WHERE id=?').bind(g.id).run();
 assert.equal((await call('answer',second)).status,401);
 assert.equal((await call('profile')).status,401);
 assert.equal(await registrationClaim(g.context()),null);
 await db.batch(clone('expired-user'));
 assert.equal(await db.prepare('SELECT owner FROM task76_sessions WHERE id=?').bind(g.id).first('owner'),null);
 await sweepTrial(db);
 assert.equal(await db.prepare('SELECT id FROM task76_sessions WHERE id=?').bind(g.id).first(),null);
});

test('one registration inherits valid study and live transfer once, counted by storage.v1',async()=>{
 const a=await issue(),b=await issue();
 await ensureBuiltinCurriculumSeeded(db);
 const trialAnswer={lesson:'jp-starter-u1-l1',exercise:'jp-u1-l1-ex1',answer:'b',correct:true};
 assert.equal((await handleTrial(ctx(a.cookie.split(';')[0],'answer',trialAnswer))).status,200);
 const malformed=await handleTrial(ctx(a.cookie.split(';')[0],'study',{language:'english',locale:'en',count:1,correct:0,items:[{prompt:'test',correct:true}]}));
 assert.equal(malformed.status,400);
 const study=await handleTrial(ctx(a.cookie.split(';')[0],'study',{language:'japanese',locale:'ja',count:4,correct:3}));
 assert.equal(study.status,200);
 await assert.rejects(createUploadSession(db,null,env,{guest_id:a.transfer,total_bytes:100000001,file_count:1}),/100MB/);
 const share=await upload(a);
 const other=await user('guestother',b);
 assert.equal((await storageV1(db,other.id)).usedBytes,0);
 await db.prepare("INSERT INTO task76_ai(id,session,day,address_tag,ceiling,cost,status,created,question,answer) VALUES('sample',?,?,?,10,5,'done',?,'trial question','trial answer')")
   .bind(a.id,clockDay(Date.now()),await dayTag(env,ip,Date.now()),Date.now()).run();
 const account=await user('guestmain',a);
 async function archive(user){
   const req=ctx('','archive'),token=crypto.randomUUID().replaceAll('-','').repeat(2);
   await db.prepare("INSERT INTO task12_sessions(token_digest,user_id,session_version,created_at,last_seen_at,expires_at,client_kind) SELECT ?,id,session_version,?,?,?,'browser' FROM task12_users WHERE id=?")
     .bind(await sessionStorageKey(token),new Date().toISOString(),new Date().toISOString(),new Date(Date.now()+60000).toISOString(),user.id).run();
   req.request.headers.set('X-Session-Token',token);
   const signedIn=ctx('','lessons');
   signedIn.request.headers.set('X-Session-Token',token);
   assert.equal((await handleTrial(signedIn)).status,403);
   const response=await handleTrial(req);
   assert.equal(response.status,200);
   return (await response.json()).profile;
 }
 assert.deepEqual((await archive(other)).history,[]);
 assert.equal((await archive(other)).quiz.lessons,undefined);
 const quiz=(await archive(account)).quiz;
 assert.equal(quiz.correct,3);
 assert.deepEqual(quiz.lessons[trialAnswer.lesson].results,{[trialAnswer.exercise]:false});
 assert.equal((await handleTrial(ctx(a.cookie.split(';')[0],'answer',trialAnswer))).status,401);
 assert.deepEqual((await archive(account)).history,[{question:'trial question',answer:'trial answer'}]);
 assert.equal((await handleTrial(a.context())).status,200);
 assert.equal(await registrationClaim(a.context()),null);
 assert.equal((await storageV1(db,account.id)).usedBytes,5);
 assert.equal(await db.prepare('SELECT owner_ref FROM task22_shares WHERE id=?').bind(share.id).first('owner_ref'),account.id);
 assert.equal(await db.prepare('SELECT language FROM task76_sessions WHERE owner=?').bind(account.id).first('language'),'japanese');
});
test('expired share cannot be inherited or downloaded and cleanup removes its object',async()=>{
 const guest=await issue(),share=await upload(guest);
 const key=await db.prepare('SELECT object_key FROM task22_share_files WHERE share_id=?').bind(share.id).first('object_key');
 await db.prepare('UPDATE task22_shares SET expires_at=? WHERE id=?').bind(new Date(Date.now()-10000).toISOString(),share.id).run();
 const account=await user('guestexpired',guest);
 assert.equal((await storageV1(db,account.id)).usedBytes,0);
 await assert.rejects(authorizeShareDownload(db,bucket,env,{id:share.id,file_id:share.files[0].file_id}));
 await cleanupExpiredTransfers(db,bucket);
 assert.equal(await bucket.head(key),null);
 await db.prepare('UPDATE task12_users SET deleted=1 WHERE id=?').bind(account.id).run();
 assert.equal(await db.prepare('SELECT * FROM task76_sessions WHERE id=?').bind(guest.id).first(),null);
});
test('receipt requires a completed download and removes the R2 object',async()=>{
 const guest=await issue(),share=await upload(guest);
 const file=share.files[0].file_id;
 const key=await db.prepare('SELECT object_key FROM task22_share_files WHERE share_id=?').bind(share.id).first('object_key');
 const d=await authorizeShareDownload(db,bucket,env,{id:share.id,file_id:file});
 assert.equal(await acknowledgeTrial(db,bucket,d.token),false);
 const tasks=[];
 const response=await streamFileDownload({request:new Request(origin),env,waitUntil:p=>tasks.push(p)},share.id,file,d.token);
 assert.equal(await response.text(),'hello');await Promise.all(tasks);
 assert.equal(await acknowledgeTrial(db,bucket,d.token),true);
 assert.equal(await bucket.head(key),null);
 await sweepTrial(db,Date.now()+86400001);
 assert.equal(await db.prepare("SELECT count(*) n FROM task76_ai WHERE address_tag<>''").first('n'),0);
 assert.deepEqual((await db.prepare('PRAGMA foreign_key_check').all()).results,[]);
});
