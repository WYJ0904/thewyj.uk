import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {editions} from '../../scripts/task79/errata.mjs';
import {gradeCurriculumExercise as grade,validateContentPack} from '../../functions/_lib/task49-curriculum-pack.mjs';
import * as api from '../../functions/_lib/task49-curriculum-service.mjs';
import {withLocalApp} from '../task40/browser-local.mjs';

const {old,active,changed,rows}=await editions();
const read=path=>readFile(path,'utf8');
const dir='.wrangler/task79-91122818/';
assert.deepEqual(JSON.parse(await read('docs/task79/recommended-91122818.json')),rows);
assert.deepEqual(JSON.parse(await read(dir+'recommended.json')),rows);
assert.deepEqual((await readdir(dir+'packs')).sort(),rows.map(r=>r.file).sort());
assert.equal(new Set(rows.map(r=>r.pack_key)).size,48);
assert.equal(changed.length,10);
const original=new Map();
for(const prefix of ['v1-content','reading','foundations','studio','bridge','transfer']){
  for(const line of (await read('docs/task79/'+prefix+'-sha256.txt')).trim().split(/\r?\n/)){
    const [name,digest]=line.split(/\s+/);
    original.set(name.replace(/\.json$/,''),digest);
  }
}
assert.equal(original.size,48);
const lessons=p=>p.courses[0].units.flatMap(u=>u.lessons);
const ids=p=>p.courses.map(c=>[c.id,c.level_code,c.language,c.units.map(u=>[u.id,u.lessons.map(l=>
  [l.id,l.knowledge_ids,l.min_pass_accuracy,l.exercises.map(e=>[e.id,e.knowledge_id,e.points,e.answer_spec])])])]);
const targets={
  'path-starter-l10-q2':'ヲ','path-starter-l10-q3':'ン','path-jlpt-n4-l5-q3':'地図',
  'path-cefr-a1-l5-q3':'Under the sofa','path-cefr-b1-l4-q3':'On foot',
  'path-cefr-c2-l5-q3':'The timing and size of the fall are documented, but the merger’s contribution is unresolved.',
  'path-cefr-c2-l6-q3':'The letter makes an earlier discussion plausible, without establishing that the same committee discussed the same move.',
  'stage-starter-l1-q2':'はな','bridge-starter-l2-q2':'じかん','bridge-cefr-a2-l2-q1':'I visited York yesterday.'
};
const edited=[],touched=new Map();
for(const [i,p] of active.entries()){
  const prev=old[i];
  assert.equal((await validateContentPack(prev)).contentSha256,original.get(prev.id));
  assert.deepEqual(JSON.parse(await read(dir+'packs/'+rows[i].file)),p);
  if(!changed.includes(p)){assert.deepEqual(p,prev);continue;}
  assert.equal(prev.pack_key,p.pack_key);
  assert.equal(p.version_num,prev.version_num+1);
  assert.equal(p.version,'1.0.1');
  assert.notEqual(p.id,prev.id);
  assert.deepEqual(ids(p),ids(prev));
  for(const [n,l] of lessons(p).entries()){
    const prior=lessons(prev)[n];
    if(JSON.stringify(l)===JSON.stringify(prior))continue;
    touched.set(l.id,l);
    for(const [j,e] of l.exercises.entries()){
      if(JSON.stringify(e)===JSON.stringify(prior.exercises[j]))continue;
      edited.push(e.id);
      assert.equal(e.payload.options.filter(o=>o.text===targets[e.id]).length,1);
      for(const o of e.payload.options)assert.equal(grade(e,o.id,p.language).correct,o.text===targets[e.id],e.id);
    }
  }
}
assert.equal(touched.size,11);
assert.deepEqual(edited.sort(),Object.keys(targets).sort());
const n2=touched.get('read-jlpt-n2-l2').review_tasks;
assert.match(n2[0],/四个时间/);
for(const t of ['十一時','十五時','十七時半','十八時'])assert.ok(n2[1].includes(t));
const kana=touched.get('path-starter-l10').content_blocks[0].items;
assert.equal(kana[1].reading,'o');
assert.match(kana[1].meaning,/输入 wo/);
assert.match(kana[2].meaning,/拨音/);
assert.doesNotMatch(JSON.stringify(active),/三个不同的时间|わ行 · 3|は作主题助词时才读 wa|独自去车站还需要什么|Where is my book\?|How does the writer usually travel now/);
const n1=touched.get('studio-jlpt-n1-l1');
assert.match(n1.content_blocks[1].body,/三十至四十秒/);
assert.match(n1.review_tasks[1],/問いかけることで/);
console.log('PASS original 48 hashes, active-only manifest, 38 unchanged, 10 upgrades, 11 edited lessons, 30 option checks');
const owner={id:'t40owner',role:'super_admin'};
const actor={id:'t40other',role:'user',entitlements:['language_all_access']};
await withLocalApp(async({db})=>{
  for(const p of changed){
    const prev=old.find(o=>o.pack_key===p.pack_key);
    await api.importCurriculumPackAdmin(db,owner,prev);
    const l=lessons(prev).find(x=>touched.has(x.id));
    await api.markLessonStudied(db,actor,l.id);
    const relevant=l.exercises.filter(e=>targets[e.id]);
    const attempts=p.pack_key==='path-cefr-c2'?l.exercises:relevant.length?relevant:[l.exercises[0]];
    for(const e of attempts){
      const a=e.answer_spec;
      await api.submitCurriculumExercise(db,actor,e.id,{answer:a.correct_option||a.expected_ids||a.correct_options,attempt_idempotency_key:'errata-'+e.id});
    }
    if(attempts.length===l.exercises.length)await api.completeCurriculumLesson(db,actor,l.id);
    const before=await api.getCurriculumLesson(db,actor,l.id);
    if(p.pack_key==='path-cefr-c2')assert.equal(before.progress.status,'completed');
    const upgraded=await api.importCurriculumPackAdmin(db,owner,p);
    assert.equal(upgraded.action,'update');
    assert.equal((await api.importCurriculumPackAdmin(db,owner,p)).imported,false);
    const after=await api.getCurriculumLesson(db,actor,l.id);
    assert.deepEqual(after.progress,before.progress);
    assert.deepEqual(after.exercises.map(e=>e.last_attempt),before.exercises.map(e=>e.last_attempt));
    assert.deepEqual(after.exercises.map(e=>e.prompt),touched.get(l.id).exercises.map(e=>e.prompt));
    assert.deepEqual(after.lesson.review_tasks,touched.get(l.id).review_tasks);
    const versions=await db.prepare('SELECT id,status,content_sha256 FROM task49_content_packs WHERE pack_key=? ORDER BY version_num').bind(p.pack_key).all();
    assert.deepEqual(versions.results.map(r=>[r.id,r.status,r.content_sha256]),[
      [prev.id,'archived',original.get(prev.id)],[p.id,'active',upgraded.pack.content_sha256]]);
    console.log('PASS',p.id,'upgrade, progress and attempt preservation');
  }
},{compareBaseline:false});
