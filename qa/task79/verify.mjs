import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {compile} from '../../scripts/task79/packs.mjs';
import {validateContentPack,gradeCurriculumExercise as grade} from '../../functions/_lib/task49-curriculum-pack.mjs';
import * as api from '../../functions/_lib/task49-curriculum-service.mjs';
import {withLocalApp} from '../task40/browser-local.mjs';

const packs=await compile();
const expected=(await readFile(new URL('../../docs/task79/v1-content-sha256.txt',import.meta.url),'utf8')).trim().split(/\r?\n/);
const manifest=await Promise.all(packs.map(async p=>p.id+'.json '+(await validateContentPack(p)).contentSha256));
assert.deepEqual(manifest,expected,'Versioned content changed. Review before publishing.');
const lessons=packs.flatMap(p=>p.courses[0].units.flatMap(u=>u.lessons));
const exercises=lessons.flatMap(l=>l.exercises);
assert.equal(new Set(lessons.map(l=>l.id)).size,76);
assert.equal(new Set(exercises.map(e=>e.id)).size,254);
assert.equal(new Set(lessons.map(l=>l.title)).size,76);
const chars=lessons.slice(0,10).flatMap(l=>l.content_blocks[0].items);
assert.equal(chars.map(i=>i.term.split(' / ')[0]).join(''),'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん');
assert.equal(chars.map(i=>i.term.split(' / ')[1]).join(''),'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン');
const answer=e=>e.answer_spec.expected_ids||e.answer_spec.correct_option;
for(const l of lessons)for(const e of l.exercises){
  const result=grade(e,answer(e),l.id.startsWith('path-cefr')?'english':'japanese');
  assert.equal(result.correct,true,e.id);
  if(e.payload.tiles){
    assert.equal(result.correctAnswerSummary,l.content_blocks[0].title);
    assert.equal(result.userDisplay,result.correctAnswerSummary);
    assert.equal(grade(e,e.payload.tiles.map(t=>t.id)).correct,false);
  }else{
    for(const opt of e.payload.options)assert.equal(grade(e,opt.id).correct,opt.id===answer(e));
    if(e.payload.passage)assert.ok(e.explanation && e.prompt && e.payload.passage.length>10);
  }
}
const owner={id:'t40owner',role:'super_admin'};
const user={id:'t40other',role:'user',entitlements:[]};
const member={...user,entitlements:['language_english_access']};
const denied=promise=>assert.rejects(promise,{status:403,code:'curriculum_language_required'});
await withLocalApp(async({db})=>{
  for(const p of packs){
    assert.equal((await api.importCurriculumPackAdmin(db,owner,p)).imported,true);
    assert.equal((await api.importCurriculumPackAdmin(db,owner,p)).imported,false);
  }
  for(const [entitlement,locked] of [['',7],['tools_access',7],['language_japanese_access',4],['language_english_access',3],['language_all_access',0],['all_features_access',0]]){
    const actor={...user,entitlements:[entitlement]};
    const {courses}=await api.listCurriculumCourses(db,actor);
    assert.equal(courses.length,13);
    assert.equal(courses.filter(c=>c.access==='locked').length,locked,entitlement);
    assert.equal(courses.filter(c=>c.access==='free').length,6);
    for(const c of courses){
      const read=api.getCurriculumCourseDetail(db,actor,c.id);
      if(c.access==='locked')await denied(read);
      else assert.equal((await read).course.access,c.access);
    }
  }
  for(const l of lessons){
    const view=await api.getCurriculumLesson(db,owner,l.id);
    assert.equal(view.exercises.length,l.exercises.length);
    assert.ok(!JSON.stringify(view).includes('answer_spec'));
  }
  const p=packs.at(-1),c=p.courses[0],l=c.units[0].lessons[0];
  const submit=(actor,e)=>api.submitCurriculumExercise(db,actor,e.id,{attempt_idempotency_key:'test79-'+e.id,answer:answer(e)});
  await api.markLessonStudied(db,member,l.id);
  for(const e of l.exercises)await submit(member,e);
  await api.completeCurriculumLesson(db,member,l.id);
  const saved=(await api.getCurriculumLesson(db,member,l.id)).progress;
  assert.equal(saved.status,'completed');
  assert.equal(saved.correct_exercises,3);
  for(const expired of [user,{...member,revoked_entitlements:['language_english_access']}]){
    await denied(api.getCurriculumLesson(db,expired,l.id));
    await denied(api.markLessonStudied(db,expired,l.id));
    await denied(submit(expired,l.exercises[0]));
    await denied(api.completeCurriculumLesson(db,expired,l.id));
  }
  const past=new Date(Date.now()-86400000).toISOString();
  await db.prepare("UPDATE task26_mastery_states SET next_review_at=?1,state_json=json_set(state_json,'$.next_review_at',?1) WHERE user_id=?2").bind(past,user.id).run();
  const {review}=await api.getNextCurriculumDueReview(db,member);
  assert.equal(review.lesson_id,l.id);
  assert.equal((await api.getNextCurriculumDueReview(db,user)).due_count,0);
  const input={ticket_id:review.ticket_id,answer:answer(l.exercises.find(e=>e.id===review.exercise.id))};
  await denied(api.submitCurriculumDueReview(db,user,input));
  await api.submitCurriculumDueReview(db,member,input);
  const next=structuredClone(p);
  Object.assign(next,{id:p.pack_key+'-v2',version_num:2,version:'1.0.1'});
  next.courses[0].title+=' edition 2';
  await api.importCurriculumPackAdmin(db,owner,next);
  assert.deepEqual((await api.getCurriculumLesson(db,member,l.id)).progress,saved);
  await api.rollbackCurriculumPackAdmin(db,owner,p.id);
  assert.deepEqual((await api.getCurriculumLesson(db,member,l.id)).progress,saved);
  console.log('PASS 12 packs, 76 lessons, 254 exercises, access, renewal, update, rollback');
},{compareBaseline:false});
