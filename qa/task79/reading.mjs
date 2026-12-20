import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {withLocalApp} from '../task40/browser-local.mjs';
import {compile} from '../../scripts/task79/packs.mjs';
import {checkpoints} from '../../scripts/task79/checkpoints.mjs';
import {gradeCurriculumExercise as grade,validateContentPack} from '../../functions/_lib/task49-curriculum-pack.mjs';
import * as api from '../../functions/_lib/task49-curriculum-service.mjs';

const previous=await compile(),packs=await checkpoints();
const manifest=await Promise.all(packs.map(async p=>p.id+' '+(await validateContentPack(p)).contentSha256));
assert.deepEqual(manifest,(await readFile('docs/task79/reading-sha256.txt','utf8')).trim().split(/\r?\n/));
const lessons=packs.flatMap(p=>p.courses[0].units[0].lessons);
assert.equal(new Set(lessons.map(l=>l.content_blocks[1].body)).size,12);
assert.equal(new Set(lessons.flatMap(l=>l.exercises.map(e=>e.id))).size,48);
// Independently checked answer positions in the source, before the multi-select rotation.
const key=['b c a ad','c a b bc','b c ac c','c a b ad','b c ac a','b c ad a',
  'b c a ac','c a b ad','a c ac b','b a c ac','c a ac b','b a ad c'];
const answer=e=>e.answer_spec.expected_ids||e.answer_spec.correct_option||e.answer_spec.correct_options;
let cases=0;
for(const [i,l] of lessons.entries()){
  assert.ok(l.review_tasks[1].length>=45);
  for(const [j,e] of l.exercises.entries()){
    const expected=key[i].split(' ')[j],opts=e.payload.options.map(o=>o.id);
    const multi=expected.length===2;
    const order=multi?opts.map((_,n)=>opts[(n+4-(l.lesson_order+j)%4)%4]):opts;
    const right=[...expected].map(id=>order[opts.indexOf(id)]).sort();
    assert.deepEqual([answer(e)].flat().sort(),right,e.id);
    const trials=multi?Array.from({length:15},(_,m)=>opts.filter((_,n)=>((m+1)>>n)&1)):opts;
    for(const choice of trials){
      assert.equal(grade(e,choice,l.id.includes('cefr')?'english':'japanese').correct,
        [choice].flat().join('')===right.join(''),e.id);
      cases++;
    }
  }
}
assert.equal(cases,288);
console.log('PASS answer key and',cases,'choices');
const owner={id:'t40owner',role:'super_admin'};
const member={id:'t40other',role:'user',entitlements:['language_all_access']};
const denied={...member,entitlements:['tools_access']};
await withLocalApp(async({db,after,password,errors})=>{
  const submit=(e)=>api.submitCurriculumExercise(db,member,e.id,{answer:answer(e),attempt_idempotency_key:'reading-'+e.id});
  const old=previous.at(-1);
  await api.importCurriculumPackAdmin(db,owner,old);
  const prior=old.courses[0].units[0].lessons[0];
  await api.markLessonStudied(db,member,prior.id);
  for(const e of prior.exercises)await submit(e);
  await api.completeCurriculumLesson(db,member,prior.id);
  const before=(await api.getCurriculumLesson(db,member,prior.id)).progress;
  assert.equal(before.status,'completed');
  for(const p of packs){
    assert.equal((await api.importCurriculumPackAdmin(db,owner,p)).imported,true);
    assert.equal((await api.importCurriculumPackAdmin(db,owner,p)).imported,false);
    const l=p.courses[0].units[0].lessons[0];
    await assert.rejects(api.getCurriculumLesson(db,denied,l.id),{status:403});
    const detail=await api.getCurriculumLesson(db,member,l.id);
    assert.ok(!JSON.stringify(detail.exercises).includes('answer_spec'));
    assert.equal(detail.exercises.length,4);
  }
  const l=lessons[0];
  await api.markLessonStudied(db,member,l.id);
  for(const e of l.exercises)await submit(e);
  await api.completeCurriculumLesson(db,member,l.id);
  const saved=(await api.getCurriculumLesson(db,member,l.id)).progress;
  assert.equal(saved.correct_exercises,4);
  await api.setCurriculumPackStatusAdmin(db,owner,packs[0].id,'disabled');
  await assert.rejects(api.getCurriculumLesson(db,member,l.id),{status:404});
  await api.setCurriculumPackStatusAdmin(db,owner,packs[0].id,'active');
  assert.deepEqual((await api.getCurriculumLesson(db,member,l.id)).progress,saved);
  assert.deepEqual((await api.getCurriculumLesson(db,member,prior.id)).progress,before);
  console.log('PASS existing C2 progress, four imports, access and N2 disable/restore');
  const browser=await chromium.launch({channel:'msedge'});
  try{
    const page=await browser.newPage({viewport:{width:1366,height:900},serviceWorkers:'block'});
    page.setDefaultTimeout(30000);
    page.on('pageerror',err=>errors.push(err.message));
    await page.addLocatorHandler(page.locator('#siteMessageCloseBtn'),()=>page.click('#siteMessageCloseBtn'));
    await page.goto(after+'/login');
    await page.fill('#usernameInput','t40learner');
    await page.fill('#secretInput',password);
    await page.click('#loginSubmitBtn');
    await page.locator('#dashboardGreeting').filter({hasText:'t40learner'}).waitFor();
    await page.click('#v3Sidebar [data-v3-nav="curriculum"]');
    await page.click('[data-open-course="read-cefr-c2-core"]');
    await page.click('[data-enter-lesson="read-cefr-c2-l3"]');
    const final=lessons.at(-1);
    await page.locator('#curriculumLessonContent').filter({hasText:'the poem before its archaeology'}).waitFor();
    await page.click('#curriculumMarkStudiedBtn');
    const multi=final.exercises[2];
    const card=page.locator('[data-exercise-card="'+multi.id+'"]');
    for(const opt of answer(multi))await card.locator('input[type="checkbox"][value="'+opt+'"]').check();
    const refresh=['/overview','/courses'].map(route=>page.waitForResponse(
      r=>new URL(r.url()).pathname==='/api/curriculum'+route));
    await card.locator('[data-submit-ex]').click();
    await card.locator('.cur-ex-feedback[data-tone="success"]').waitFor();
    for(const r of await Promise.all(refresh)){
      assert.equal(r.status(),200);
      await r.finished();
    }
    await page.waitForLoadState('networkidle');
    assert.deepEqual(errors,[]);
    console.log('PASS Edge sidebar, C2 paired text and multi-select');
  }finally{await browser.close();}
},{compareBaseline:false,requestEnv:(_,env)=>({...env,TASK49_CURRICULUM_ENABLED:'true'})});
