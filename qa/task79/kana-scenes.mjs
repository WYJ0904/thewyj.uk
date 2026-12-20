import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {withLocalApp} from '../task40/browser-local.mjs';
import {editions} from '../../scripts/task79/title-errata.mjs';
import {pack} from '../../scripts/task79/kana-scenes.mjs';
import {gradeCurriculumExercise as grade,validateContentPack} from '../../functions/_lib/task49-curriculum-pack.mjs';
import * as api from '../../functions/_lib/task49-curriculum-service.mjs';

const {active,rows}=await editions();
assert.deepEqual(rows,JSON.parse(await readFile('docs/task79/recommended.json','utf8')));
assert.equal(active.length,48);
const levels=Object.groupBy(active,p=>p.level_code);
assert.equal(Object.keys(levels).length,12);
for(const group of Object.values(levels))assert.equal(group.length,4);
const lessons=p=>p.courses.flatMap(c=>c.units.flatMap(u=>u.lessons));
const existing=active.flatMap(lessons);
assert.equal(existing.length,144);
assert.equal(existing.flatMap(l=>l.exercises).length,498);
const ids=new Set(existing.flatMap(l=>[l.id,...l.exercises.map(e=>e.id)]));
const keys=['bca','abc','cab','bca'];
assert.equal(lessons(pack).length,keys.length);
for(const [i,l] of lessons(pack).entries()){
  for(const id of [l.id,...l.exercises.map(e=>e.id)]){
    assert.ok(!ids.has(id),id);
    ids.add(id);
  }
  assert.equal(l.exercises.length,3);
  for(const [j,e] of l.exercises.entries()){
    assert.equal(new Set(e.payload.options.map(o=>o.text)).size,3);
    for(const o of e.payload.options)assert.equal(grade(e,o.id,'japanese').correct,o.id===keys[i][j],e.id);
  }
}
console.log('PASS 48 prior hashes, 12 levels, 36 choices', (await validateContentPack(pack)).contentSha256);
const owner={id:'t40owner',role:'super_admin'};
const user={id:'t40other',role:'user',entitlements:[]};
await withLocalApp(async({db})=>{
  await db.prepare("DELETE FROM task13_user_entitlement_overrides WHERE user_id='t40other'").run();
  const install=p=>api.importCurriculumPackAdmin(db,owner,p);
  for(const p of levels.starter)await install(p);
  const prior=lessons(levels.starter.find(p=>p.pack_key==='bridge-starter'))[0];
  async function complete(l){
    const before=await api.getCurriculumLesson(db,user,l.id);
    assert.equal(before.lesson.access,'free');
    assert.ok(!JSON.stringify(before.exercises).includes('answer_spec'));
    await api.markLessonStudied(db,user,l.id);
    for(const e of l.exercises)await api.submitCurriculumExercise(db,user,e.id,{
      answer:e.answer_spec.correct_option||e.answer_spec.accepted[0],attempt_idempotency_key:'scene-'+e.id});
    await api.completeCurriculumLesson(db,user,l.id);
    const result=await api.getCurriculumLesson(db,user,l.id);
    assert.equal(result.progress.status,'completed');
    return result;
  }
  const saved=await complete(prior);
  assert.equal((await install(pack)).imported,true);
  assert.equal((await install(pack)).imported,false);
  for(const l of lessons(pack).reverse())await complete(l);
  const after=await api.getCurriculumLesson(db,user,prior.id);
  assert.deepEqual(after.progress,saved.progress);
  assert.deepEqual(after.exercises.map(e=>e.last_attempt),saved.exercises.map(e=>e.last_attempt));
  console.log('PASS isolated import, replay, free access, reverse order, previous progress and attempts');
},{compareBaseline:false});
