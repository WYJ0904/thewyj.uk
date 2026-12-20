import {stageRestoredClosures} from '../scripts/task73-restore.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {Miniflare} from 'miniflare';
import {changeRetention,previewLifecycle,runLifecycle,lifecycleOverview,verifyRestoredSubjects} from '../functions/_lib/task73-lifecycle.mjs';

test('history, login vs renewal, actors, exact time boundary, notification outcome and stale closure',async t=>{
  const mf=new Miniflare({modules:true,script:'export default {}',cf:false,d1Databases:['DB'],r2Buckets:['STORAGE'],
    outboundService(){throw Error('local only');}});
  t.after(()=>mf.dispose());
  const db=await mf.getD1Database('DB');
  const run=(query,...args)=>db.prepare(query).bind(...args).run();
  const one=(query,...args)=>db.prepare(query).bind(...args).first();
  const dir='cloudflare/migrations/';
  const migrations=(await readdir(dir)).filter(x=>x.endsWith('.sql')).sort();
  const apply=async name=>db.exec((await readFile(dir+name,'utf8')).replace(/\r?\n/g,' '));
  for(const name of migrations.filter(x=>x<'0073'))await apply(name);
  const DAY=86400000, now=Date.now(),start=now-173*DAY;
  const iso=ms=>new Date(ms).toISOString();
  const add=async(id,role='user')=>{
    await run(`INSERT INTO task12_users(id,username,username_normalized,registered_at,created_at,updated_at,role)
      VALUES(?1,?1,?1,?2,?2,?2,?3)`,id,iso(start),role);
    await run(`INSERT INTO task27_security(user_id,verified_email,email_verified_at,password_age_start_at)
      VALUES(?1,?2,?3,?3)`,id,id+'@example.invalid',iso(start));
  };
  const grant=(id,plan,lifetime=0)=>run(`INSERT INTO task13_user_memberships
    (id,user_id,plan_code,starts_at,status,created_at,updated_at,is_lifetime)
    VALUES(?1,?2,?3,?4,'cancelled',?4,?4,?5)`,crypto.randomUUID(),id,plan,iso(start),lifetime);
  await add('old');await grant('old','legacy_all_monthly');
  await add('forever');await grant('forever','legacy_all_lifetime',1);
  await add('closed');await run("UPDATE task12_users SET deleted=1 WHERE id='closed'");
  await apply(migrations.find(n=>n.startsWith('0073')));
  const clock=id=>one('SELECT days,anchor FROM task73_clocks WHERE subject=?',id);
  assert.equal((await clock('old')).days,240);
  assert.equal((await clock('forever')).days,0);
  assert.ok(await one("SELECT 1 FROM task73_tombstones WHERE subject='closed'"));
  await assert.rejects(run("UPDATE task12_users SET deleted=0 WHERE id='closed'"));
  await add('owner','super_admin');
  assert.equal((await clock('owner')).days,0);
  await add('admin');
  await run(`INSERT INTO task18_admin_roles(user_id,role,granted_by_user_id,granted_by_username,granted_at,updated_at)
    VALUES('admin','admin','owner','owner',?1,?1)`,iso(now));
  assert.equal((await clock('admin')).days,0);
  await grant('old','all_access_monthly');
  await grant('old','tools_monthly');
  await run("DELETE FROM task13_user_memberships WHERE user_id='old'");
  assert.deepEqual(await clock('old'),{days:365,anchor:start});
  await grant('forever','all_access_monthly');
  assert.equal((await clock('forever')).days,0);
  await add('activity');
  await run("UPDATE task12_users SET last_login_at=? WHERE id='activity'",iso(now));
  await grant('activity','tools_monthly');
  assert.deepEqual(await clock('activity'),{days:240,anchor:now});
  const fresh=Math.ceil(now/1000)+10;
  await run(`INSERT INTO aeris_ds_sso_grants (grant_id,issuer,client_id,redirect_uri,user_id,
    session_digest,session_version,security_version,terms_version,privacy_version,security_policy_version,issued_at,expires_at)
    VALUES(?,'http://localhost:8787','test73','http://localhost:8788','activity','fixture',1,1,'x','x','x',?,?)`,
    'b'.repeat(43),fresh,fresh+60);
  assert.equal((await clock('activity')).anchor,fresh*1000);
  await run('UPDATE aeris_ds_sso_grants SET renewed_at=?,expires_at=?,renewal_ceiling=?',fresh+50,fresh+100,fresh+200);
  assert.equal((await clock('activity')).anchor,fresh*1000);
  const env={WYJ_DB:db,WYJ_STORAGE:await mf.getR2Bucket('STORAGE'),WYJ_ENVIRONMENT:'development',
    CLOUD_FOUNDATION_ENABLED:'true',TASK30_PRIVACY_ENABLED:'true',TASK73_LIFECYCLE:'1',
    AERIS_DS_SSO_ISSUER:'http://localhost:8787',AERIS_DS_SSO_ORIGIN:'http://localhost:8788',
    AERIS_DS_SSO_CLIENT_ID:'test73',DS_ACCOUNT_ERASURE_SECRET:'A'.repeat(43)};
  await run("UPDATE task25_feature_flags SET enabled=1,kill_switch=0 WHERE flag_key='task30_privacy_v1'");
  assert.equal((await runLifecycle(env)).disabled,true);
  await run('UPDATE task73_control SET enabled=1');
  assert.equal((await runLifecycle(env)).disabled,true);
  Object.assign(env,{TASK73_SCAN:'1',TASK73_REMINDERS:'1',TASK73_AUTOMATIC:'1'});
  const policy={revision:1,standard:181,specialty:241,fullMonth:366,reason:'adjust'};
  await assert.rejects(changeRetention(db,'old',policy),/POLICY_FORBIDDEN/);
  assert.equal((await changeRetention(db,'owner',policy)).revision,2);
  assert.equal(await changeRetention(db,'owner',policy),null);
  assert.equal((await clock('old')).days,366);
  assert.equal((await clock('forever')).days,0);
  await changeRetention(db,'owner',{revision:2,standard:180,specialty:240,fullMonth:365,reason:'restore'});
  await assert.rejects(run('DELETE FROM task73_policy'),/AUDIT_REQUIRED/);
  await add('special');await grant('special','tools_monthly');
  await add('lost');await add('race');
  for(const [id,days] of [['lost',180],['special',240],['old',365]]){
    const phase=async ms=>(await previewLifecycle(db,ms)).find(c=>c.subject===id)?.phase;
    const due=start+days*DAY;
    assert.equal(await phase(due-7*DAY-1),undefined);
    assert.equal(await phase(due-7*DAY),'notice');
    assert.equal(await phase(due-1),'notice');
    assert.equal(await phase(due),'due');
  }
  assert.equal((await one('SELECT count(*) n FROM task73_notices')).n,0);
  const original=globalThis.fetch;
  let racing=false,promote=false;
  globalThis.fetch=async(url,init)=>{
    assert.equal(url,'http://localhost:8788/api/internal/aeris-account-erasure/wallet-status/v1');
    if(promote && JSON.parse(init.body).subject==='retry'){
      await run(`INSERT INTO task18_admin_roles(user_id,role,granted_by_user_id,granted_by_username,granted_at,updated_at)
        VALUES('retry','admin','owner','owner',?1,?1)`,iso(now));
    }
    if(racing && JSON.parse(init.body).subject==='race'){
      await run("UPDATE task12_users SET last_login_at=? WHERE id='race'",iso(now+7*DAY));
    }
    return Response.json({unlinked:true});
  };
  t.after(()=>{globalThis.fetch=original;});
  const paused=await lifecycleOverview({...env,TASK73_AUTOMATIC:'0'},'race');
  assert.equal(paused.state,'review');
  assert.equal(paused.days,180);
  assert.equal(paused.reviewAt,iso(now+7*DAY));
  assert.ok(!('expectedAt' in paused));
  assert.equal((await lifecycleOverview(env,'race')).state,'scheduled');
  assert.equal((await lifecycleOverview({...env,TASK73_AUTOMATIC:'0'},'forever')).state,'exempt');
  let calls=0;
  const send=async(_,msg)=>{
    calls++;
    if(msg.to==='lost@example.invalid')throw Error('unknown');
    return {ok:true,delivery_status:'delivered'};
  };
  assert.equal((await runLifecycle(env,{now:now-1,send})).checked,0);
  const scan=await runLifecycle({...env,TASK73_REMINDERS:'0'},{now,send});
  assert.equal(scan.paused,2);
  assert.equal(calls,0);
  assert.equal((await runLifecycle({...env,TASK73_AUTOMATIC:'0'},{now,send})).notified,1);
  const pausedDue=await runLifecycle({...env,TASK73_AUTOMATIC:'0'},{now:now+8*DAY,send});
  assert.equal(pausedDue.revoked,0);
  assert.equal(pausedDue.paused,1);
  assert.equal((await one("SELECT deleted FROM task12_users WHERE id='race'")).deleted,0);
  assert.equal((await lifecycleOverview(env,'lost')).state,'review');
  racing=true;
  await runLifecycle(env,{now:now+8*DAY,send});
  assert.equal(calls,2);
  await add('retry');
  let tries=0;
  const failOnce=async()=>{
    if(++tries===1) throw Object.assign(Error('failed'),{retryable:true,details:{delivery_status:'failed'}});
    return {ok:true,delivery_status:'delivered'};
  };
  for(const delta of [0,1,900000,900001])await runLifecycle(env,{now:now+delta,send:failOnce});
  assert.equal(tries,2);
  assert.deepEqual(await one("SELECT attempts,status FROM task73_notices WHERE subject='retry'"),{attempts:2,status:'sent'});
  promote=true;
  await runLifecycle(env,{now:now+8*DAY,send:failOnce});
  assert.equal((await clock('retry')).days,0);
  assert.equal((await one("SELECT deleted FROM task12_users WHERE id='retry'")).deleted,0);
  assert.equal((await one("SELECT sum(deleted) n FROM task12_users WHERE id IN ('lost','race')")).n,0);
  assert.equal((await clock('race')).anchor,now+7*DAY);
  await assert.rejects(verifyRestoredSubjects(db,[{subject:'race',deleted_at:iso(now)}]));
  await run("INSERT INTO task67_subscriptions VALUES('race','tools_monthly','','syn',?,1,?)",iso(now+DAY),iso(now));
  await run("INSERT INTO task69_policy(subject,product) VALUES('race','aeris')");
  await run("INSERT INTO task72_plans(subject,updated_at,next_code,next_bytes) VALUES('race',?,'fixed',10000000000)",now);
  const evict=()=>run("INSERT INTO task72_cleanup VALUES('g73','race','media','test',3,'pending')");
  await evict();
  await assert.rejects(run("UPDATE task12_users SET deleted=1 WHERE id='race'"),/ACCOUNT_BUSY/);
  await run("UPDATE task72_cleanup SET state='cancelled' WHERE generation='g73'");
  const mediaId='med_'+'a'.repeat(20),key='public-profiles/v1/development/race/'+mediaId;
  const put=()=>env.WYJ_STORAGE.put(key,'abc',{customMetadata:{user_id:'race',media_id:mediaId}});
  await put();
  await run(`INSERT INTO task50_media(id,user_id,purpose,file_name,mime_type,byte_size,sha256,r2_key,created_at,updated_at)
    VALUES(?1,'race','avatar','x.jpg','image/jpeg',3,?2,?3,?4,?4)`,mediaId,'d'.repeat(64),key,iso(now));
  await run("UPDATE task12_users SET deleted=1,updated_at=? WHERE id='race'",iso(now));
  assert.deepEqual(await one("SELECT next_code,next_bytes FROM task72_plans WHERE subject='race'"),{next_code:null,next_bytes:0});
  assert.equal((await one("SELECT enabled FROM task67_subscriptions WHERE user_id='race'")).enabled,0);
  assert.deepEqual(await one("SELECT automatic,limit_micros FROM task69_policy WHERE subject='race'"),{automatic:0,limit_micros:0});
  await assert.rejects(run("UPDATE task12_users SET deleted=0 WHERE id='race'"));
  await assert.rejects(run("DELETE FROM task73_tombstones WHERE subject='race'"));
  await assert.rejects(run("INSERT INTO task72_cleanup VALUES('g74','race','media','test',3,'pending')"),/ACCOUNT_CLOSED/);
  await run("DELETE FROM task50_media WHERE id=?",mediaId);
  env.TASK73_SCAN='0';
  env.TASK73_AUTOMATIC='0';
  const flaky={...env,WYJ_STORAGE:{head:k=>env.WYJ_STORAGE.head(k),delete:async()=>{throw Error('offline');}}};
  const attempt=now+9*DAY;
  assert.equal((await runLifecycle(flaky,{now:attempt,send})).media,0);
  assert.ok((await one("SELECT version FROM task73_media_cleanup WHERE media_id=?",mediaId)).version);
  await put();
  assert.equal((await runLifecycle(env,{now:attempt+60001,send})).media,0);
  assert.ok(await env.WYJ_STORAGE.head(key));
  await env.WYJ_STORAGE.delete(key);
  assert.deepEqual(await runLifecycle(env,{now:attempt+120002,send}),{disabled:true,media:1});
  // Exercise the service and its D1 delivery ledger, replacing only the outbound binding.
  const messages=[];
  const mailEnv={...env,TASK73_SCAN:'1',TASK73_AUTOMATIC:'1',EMAIL_SENDING_ENABLED:'true',EMAIL:{
    async send(msg){
      messages.push(msg);
      return {messageId:'<local73@example.invalid>',delivered:[msg.to[0].email],queued:[]};
    },
  }};
  for(const [id,locale] of [['mailcn','zh-CN'],['mailen','en'],['mailja','ja']]){
    await add(id);
    await run('INSERT INTO task45_display_language VALUES(?,?,1)',id,locale);
  }
  const mailResult=await runLifecycle(mailEnv,{now});
  assert.equal(mailResult.notified,3,JSON.stringify(mailResult));
  await runLifecycle(mailEnv,{now:now+1});
  assert.equal(messages.length,3);
  for(const [i,pattern] of [/请登录/,/Sign in/,/ログイン/].entries()){
    assert.match(messages[i].subject,pattern);
    assert.ok(messages[i].text.includes(iso(now+7*DAY)));
    assert.ok(messages[i].html.includes('support@thewyj.uk'));
  }
  const manifest=[{subject:'activity',deleted_at:iso(now),events:[]}];
  await assert.rejects(stageRestoredClosures(db,manifest),/Missing original DS event/);
  manifest[0].events.push({issuer:'http://localhost:8787',audience_origin:'http://localhost:8788',client_id:'test73',
    event_id:'a'.repeat(32),deleted_at:iso(now),subject:'activity'});
  assert.deepEqual(await stageRestoredClosures(db,manifest),{staged:1});
  assert.deepEqual(await stageRestoredClosures(db,manifest),{staged:0});
  assert.equal((await one("SELECT event_id FROM aeris_ds_erasure_events WHERE subject='activity'")).event_id,'a'.repeat(32));
  assert.equal((await one("SELECT deleted FROM task12_users WHERE id='activity'")).deleted,1);
  await assert.rejects(verifyRestoredSubjects(db,manifest),/replay/);
  await run("UPDATE task25_feature_flags SET kill_switch=1 WHERE flag_key='task30_privacy_v1'");
  assert.equal((await runLifecycle(env)).disabled,true);
});
