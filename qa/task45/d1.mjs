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
  await assert.rejects(write('ja',0),{code:'locale_conflict',status:409});
  const concurrent = await Promise.allSettled([write('zh-CN',1),write('ja',1)]);
  assert.equal(concurrent.filter(r=>r.status==='fulfilled').length,1);
  assert.equal(concurrent.find(r=>r.status==='rejected').reason.code,'locale_conflict');
  assert.equal((await read(user)).revision,2);
  assert.equal((await read(other)).revision,0);
  assert.deepEqual(await getHomePreferences(context,user),before);
  await db.prepare('UPDATE task12_users SET deleted=1 WHERE id=?').bind(user.id).run();
  assert.deepEqual(await read(user),empty);
  await assert.rejects(write('ja',0),{code:'locale_conflict'});
  assert.deepEqual(await read(user),empty);
  assert.deepEqual(errors,[]);
  console.log('PASS isolated D1. Anonymous and cross-origin HTTP, validation, account isolation, retry, conflict, home layout, soft deletion and stale writes');
},{compareBaseline:false});
