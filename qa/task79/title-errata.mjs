import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {editions} from '../../scripts/task79/title-errata.mjs';
import * as api from '../../functions/_lib/task49-curriculum-service.mjs';
import {withLocalApp} from '../task40/browser-local.mjs';

const {old,active,changed,rows,previousRows}=await editions();
const dir='.wrangler/task79-titles/';
const json=async path=>JSON.parse(await readFile(path,'utf8'));
assert.deepEqual(await json('docs/task79/recommended-91122818.json'),previousRows);
assert.deepEqual(await json('docs/task79/recommended.json'),rows);
assert.deepEqual(await json(dir+'recommended.json'),rows);
assert.deepEqual((await readdir(dir+'packs')).sort(),rows.map(r=>r.file).sort());
assert.equal(rows.length,48);

const titles=[
  ['因为在意才会如此','只因一件事而酿成遗憾'],
  ['价值的唯一来源','不可或缺的前提'],
  ['面对事实而被迫改变','事态发展到这一步才……'],
  ['A concession hedged twice','Correcting an assumption with if anything'],
  ['Conditional endorsement','Conceding a strength while identifying a limit'],
  ['Specifying the burden of proof','Separating evidence from an unresolved claim'],
];
const lessons=p=>p.courses.flatMap(c=>c.units.flatMap(u=>u.lessons));
const revised=new Map();
for(const [index,p] of active.entries()){
  assert.deepEqual(await json(dir+'packs/'+rows[index].file),p);
  const prior=old[index];
  if(!changed.includes(p)){
    assert.deepEqual(p,prior);
    continue;
  }
  const version=prior.version_num+1;
  assert.equal(p.id,prior.pack_key+'-v'+version);
  assert.equal(p.version_num,version);
  assert.equal(p.version,'1.0.'+(version-1));
  assert.ok(Date.parse(p.published_at)>Date.parse(prior.published_at));
  const expected=titles.reduce((s,[from,to])=>s.replaceAll(from,to),JSON.stringify(prior));
  assert.deepEqual(p,{...JSON.parse(expected),id:p.id,version_num:version,version:p.version,published_at:p.published_at});
  for(const l of lessons(p))if(titles.some(([,title])=>l.title===title))revised.set(l.id,l.title);
}
assert.deepEqual([...revised.values()].sort(),titles.map(([,title])=>title).sort());
console.log('PASS 48 packs, 45 unchanged, only 6 titles, their references and 3 pack versions changed');

const owner={id:'t40owner',role:'super_admin'};
const actor={id:'t40other',role:'user',entitlements:['language_all_access']};
await withLocalApp(async({db})=>{
  for(const p of changed){
    const i=active.indexOf(p),prior=old[i];
    await api.importCurriculumPackAdmin(db,owner,prior);
    const snapshots=new Map();
    for(const l of lessons(prior).filter(l=>revised.has(l.id))){
      await api.markLessonStudied(db,actor,l.id);
      for(const q of l.exercises){
        const s=q.answer_spec;
        await api.submitCurriculumExercise(db,actor,q.id,{answer:s.correct_option||s.expected_ids,attempt_idempotency_key:'title-'+q.id});
      }
      await api.completeCurriculumLesson(db,actor,l.id);
      const before=await api.getCurriculumLesson(db,actor,l.id);
      assert.equal(before.progress.status,'completed');
      snapshots.set(l.id,before);
    }
    assert.equal((await api.importCurriculumPackAdmin(db,owner,p)).action,'update');
    assert.equal((await api.importCurriculumPackAdmin(db,owner,p)).imported,false);
    for(const [id,before] of snapshots){
      const after=await api.getCurriculumLesson(db,actor,id);
      assert.equal(after.lesson.title,revised.get(id));
      assert.deepEqual(after.progress,before.progress);
      assert.deepEqual(after.exercises.map(q=>q.last_attempt),before.exercises.map(q=>q.last_attempt));
    }
    const versions=await db.prepare('SELECT id,status,content_sha256 FROM task49_content_packs WHERE pack_key=? ORDER BY version_num').bind(p.pack_key).all();
    assert.deepEqual(versions.results.map(r=>[r.id,r.status,r.content_sha256]),[
      [prior.id,'archived',previousRows[i].content_sha256],[p.id,'active',rows[i].content_sha256]]);
    console.log('PASS',p.id,snapshots.size,'completed lessons and attempts preserved');
  }
},{compareBaseline:false});
