import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {withLocalApp} from '../task40/browser-local.mjs';
import {foundations} from '../../scripts/task79/foundations.mjs';
import {gradeCurriculumExercise as grade,validateContentPack} from '../../functions/_lib/task49-curriculum-pack.mjs';
import * as api from '../../functions/_lib/task49-curriculum-service.mjs';

const packs=await foundations();
const expected=(await readFile('docs/task79/foundations-sha256.txt','utf8')).trim().split(/\r?\n/);
assert.deepEqual(await Promise.all(packs.map(async p=>p.id+' '+(await validateContentPack(p)).contentSha256)),expected);
const lessons=packs.flatMap(p=>p.courses[0].units[0].lessons);
assert.equal(new Set(lessons.map(l=>l.content_blocks[1].body)).size,16);
assert.equal(new Set(lessons.flatMap(l=>l.exercises.map(e=>e.id))).size,64);
// Correct alternatives as reviewed in the source, before rotating the final question.
const key=['bacac','cbaac','bcabc','bacad','cabbc','acbac','bcaac','bcaad',
  'bcaac','cabbc','abcad','cabac','bcaac','cabbc','abcad','cabac'];
const answer=e=>e.answer_spec.correct_option||e.answer_spec.correct_options;
let cases=0;
for(const [i,l] of lessons.entries()){
  for(const [j,e] of l.exercises.entries()){
    const ids=e.payload.options.map(o=>o.id);
    const correct=j<3?[key[i][j]]:[...key[i].slice(3)].map(id=>ids[(ids.indexOf(id)+8-l.lesson_order-3-e.difficulty+4)%4]).sort();
    assert.deepEqual([answer(e)].flat().sort(),correct,e.id);
    const trials=j===3?Array.from({length:15},(_,n)=>ids.filter((_,a)=>((n+1)>>a)&1)):ids;
    for(const choice of trials){
      assert.equal(grade(e,choice,i<8?'japanese':'english').correct,[choice].flat().join('')===correct.join(''),e.id);
      cases++;
    }
  }
}
assert.equal(cases,384);
console.log('PASS 8 hashes, 16 texts, 64 keys and',cases,'choices');
const owner={id:'t40owner',role:'super_admin'};
const visitor={id:'t40other',role:'user',entitlements:['tools_access']};
await withLocalApp(async({db,after,password,errors})=>{
  for(const [i,p] of packs.entries()){
    assert.equal((await api.importCurriculumPackAdmin(db,owner,p)).imported,true);
    assert.equal((await api.importCurriculumPackAdmin(db,owner,p)).imported,false);
    const l=p.courses[0].units[0].lessons[0];
    const gated=[3,6,7].includes(i);
    const member={...visitor,entitlements:['language_'+p.language+'_access']};
    if(gated)await assert.rejects(api.getCurriculumLesson(db,visitor,l.id),{status:403});
    const detail=await api.getCurriculumLesson(db,gated?member:visitor,l.id);
    assert.equal(detail.lesson.access,gated?'member':'free');
    assert.equal(detail.exercises.length,4);
    assert.ok(!JSON.stringify(detail.exercises).includes('answer_spec'));
  }
  const member={...visitor,entitlements:['language_japanese_access']};
  const l=lessons[7];
  await api.markLessonStudied(db,member,l.id);
  for(const e of l.exercises)await api.submitCurriculumExercise(db,member,e.id,{answer:answer(e),attempt_idempotency_key:'stage-'+e.id});
  await api.completeCurriculumLesson(db,member,l.id);
  await assert.rejects(api.getCurriculumLesson(db,visitor,l.id),{status:403});
  const saved=(await api.getCurriculumLesson(db,member,l.id)).progress;
  assert.equal(saved.status,'completed');
  assert.equal(saved.correct_exercises,4);
  console.log('PASS imports, access, N3 progress and renewal');
  await db.prepare("DELETE FROM task13_user_entitlement_overrides WHERE user_id='t40learner'").run();
  const browser=await chromium.launch({channel:'msedge'});
  try{
    const page=await browser.newPage({viewport:{width:1366,height:900},serviceWorkers:'block'});
    page.setDefaultTimeout(30000);
    page.on('pageerror',e=>errors.push(e.message));
    await page.addLocatorHandler(page.locator('#siteMessageCloseBtn'),()=>page.click('#siteMessageCloseBtn'));
    await page.goto(after+'/login');
    await page.fill('#usernameInput','t40learner');
    await page.fill('#secretInput',password);
    await page.click('#loginSubmitBtn');
    await page.locator('#dashboardGreeting').filter({hasText:'t40learner'}).waitFor();
    await page.click('#v3Sidebar [data-v3-nav="curriculum"]');
    await page.locator('[data-open-course="stage-starter-core"]').waitFor();
    assert.equal(await page.locator('[data-open-course^="stage-"]:disabled').count(),3);
    await page.click('[data-open-course="stage-starter-core"]');
    await page.click('[data-enter-lesson="stage-starter-l2"]');
    await page.locator('#curriculumLessonContent').filter({hasText:'ホシ'}).waitFor();
    await page.click('#curriculumMarkStudiedBtn');
    const e=lessons[1].exercises[3];
    const card=page.locator('[data-exercise-card="'+e.id+'"]');
    for(const opt of answer(e))await card.locator('input[type="checkbox"][value="'+opt+'"]').check();
    const refresh=['/overview','/courses'].map(route=>page.waitForResponse(r=>new URL(r.url()).pathname==='/api/curriculum'+route));
    await card.locator('[data-submit-ex]').click();
    await card.locator('.cur-ex-feedback[data-tone="success"]').waitFor();
    for(const r of await Promise.all(refresh)){assert.equal(r.status(),200);await r.finished();}
    assert.deepEqual(errors,[]);
    console.log('PASS Edge free kana multi-select and three member locks');
  }finally{await browser.close();}
},{compareBaseline:false,requestEnv:(_,env)=>({...env,TASK49_CURRICULUM_ENABLED:'true'})});
