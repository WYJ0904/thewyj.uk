import {emitSystemNotification} from '../../functions/_lib/task34-notifications.mjs';
import {eventStatements} from '../../functions/_lib/task27-store.mjs';
import {inbox} from '../../functions/_lib/task27-notifications.mjs';
import assert from 'node:assert/strict';
import {withLocalApp} from '../task40/browser-local.mjs';
import {getDisplayLanguage,saveDisplayLanguage} from '../../functions/_lib/task45-language.mjs';
import {getHomePreferences} from '../../functions/_lib/task37-home-preferences.mjs';

await withLocalApp(async ({db,env,after,errors}) => {
  const user = {id:'t40base'}, other = {id:'t40other'};
  const context = {env};
  const read = account => getDisplayLanguage(context, account);
  const write = (locale, base_revision, owner_id=user.id) =>
    saveDisplayLanguage(context,user,{owner_id,locale,base_revision});
  const url = after + '/api/account/display-language';
  const anon = await fetch(url);
  assert.equal(anon.status,401);
  const cross = await fetch(url,{method:'POST',headers:{origin:'https://unrelated.invalid'},body:'{}'});
  assert.equal(cross.status,403);
  await db.batch(eventStatements(db,user.id,'password_changed'));
  const own = await inbox(db,user,new URLSearchParams('summary=1'));
  const security = own.messages.find(row=>row.template_event==='password_changed');
  assert.equal(security.title,'登录密码已修改');
  const unrelated = await inbox(db,other,new URLSearchParams('summary=1'));
  assert.ok(!unrelated.messages.some(row=>row.id===security.id));
  const before = await getHomePreferences(context,user);
  const empty = await read(user);
  assert.deepEqual(empty,{owner_id:user.id,revision:0,locale:null});
  for(const lang of ['zh','en-US','JA','../../ja','__proto__',null,{},['ja']]){
    await assert.rejects(write(lang,0),{code:'locale_invalid'});
  }
  await assert.rejects(write('ja',0,other.id),{code:'account_changed'});
  await assert.rejects(write('zh-CN',-1),{code:'locale_revision_invalid'});
  const first = await write('en',0);
  assert.deepEqual(await write('en',0),first);
  assert.equal((await read(other)).revision,0);
  // Explicit templates use the recipient preference at delivery. A replay or
  // a later preference change must not rewrite historical or supplied text.
  const template={id:'activated',order:'QA-45',plan:'Plan QA',at:'2026-03-01T01:02:03Z'};
  const send=(owner,key,fields={})=>emitSystemNotification(context,{
    userId:owner,sourceEvent:'membership_activated',eventKey:key,template,
    title:'会员开通成功',body:'保留原有记录',mandatory:true,...fields,
  });
  const stored=(owner,key)=>db.prepare('SELECT title,body FROM task27_notifications WHERE user_id=?1 AND event_key=?2').bind(owner,key).first();
  assert.equal((await send(user.id,'qa45-activation')).delivered,true);
  const english=await stored(user.id,'qa45-activation');
  assert.match(english.title,/Membership activated/);
  assert.match(english.body,/QA-45.*Plan QA/);
  assert.equal(await stored(other.id,'qa45-activation'),null);
  assert.equal((await send(other.id,'qa45-activation')).delivered,true);
  assert.equal((await stored(other.id,'qa45-activation')).title,'会员开通成功');
  await saveDisplayLanguage(context,other,{owner_id:other.id,locale:'ja',base_revision:0});
  assert.equal((await send(other.id,'qa45-activation')).deduplicated,true);
  assert.equal((await stored(other.id,'qa45-activation')).title,'会员开通成功');
  assert.equal((await send(other.id,'qa45-next')).delivered,true);
  assert.match((await stored(other.id,'qa45-next')).title,/会員プラン/);
  await send(other.id,'qa45-free',{template:null,title:'管理者の原文',body:'管理员自定义正文'});
  assert.deepEqual(await stored(other.id,'qa45-free'),{title:'管理者の原文',body:'管理员自定义正文'});
  assert.deepEqual(await stored(user.id,'qa45-activation'),english);

  await assert.rejects(write('ja',0),{code:'locale_conflict',status:409});
  const concurrent = await Promise.allSettled([write('zh-CN',1),write('ja',1)]);
  assert.equal(concurrent.filter(r=>r.status==='fulfilled').length,1);
  assert.equal(concurrent.find(r=>r.status==='rejected').reason.code,'locale_conflict');
  assert.equal((await read(user)).revision,2);
  assert.deepEqual(await read(other),{owner_id:other.id,locale:'ja',revision:1});
  assert.deepEqual(await stored(user.id,'qa45-activation'),english);
  assert.deepEqual(await getHomePreferences(context,user),before);
  await db.prepare('UPDATE task12_users SET deleted=1 WHERE id=?').bind(user.id).run();
  assert.deepEqual(await read(user),empty);
  await assert.rejects(write('ja',0),{code:'locale_conflict'});
  assert.deepEqual(await read(user),empty);
  assert.deepEqual(errors,[]);
  console.log('PASS isolated D1. Anonymous and cross-origin HTTP, validation, account isolation, retry, conflict, home layout, soft deletion and stale writes');
},{compareBaseline:false});
