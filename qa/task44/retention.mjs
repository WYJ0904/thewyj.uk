import {withLocalApp} from '../task40/browser-local.mjs';
import {DAY,rows,run} from '../../functions/_lib/task27-store.mjs';
import {settleCases} from '../../functions/_lib/task44-cases.mjs';
import assert from 'node:assert/strict';

await withLocalApp(async ({env,db})=>{
  const now=Date.now();
  for(const [id,days,appeal] of [['open',91,'private'],['stale',181,'private'],['done',91,''],['new',10,'']]){
    await run(db,`INSERT INTO task44_cases(id,target,source,event,rule_revision,reason,state,created,starts,until_ms,updated,appeal)
      VALUES(?,'t40base','manual',?,0,'test','released',?,?,?,?,?)`,[id,id,now-days*DAY,now-days*DAY,now-days*DAY+60000,now-days*DAY,appeal]);
  }
  await settleCases(env);
  assert.deepEqual((await rows(db,'SELECT id FROM task44_cases ORDER BY id')).map(x=>x.id),['new','open']);
  await run(db,"UPDATE task12_users SET deleted=1 WHERE id='t40base'");
  assert.deepEqual(await rows(db,'SELECT id FROM task44_cases'),[]);
  console.log('PASS bounded private appeals, retention and account erasure');
},{compareBaseline:false});
