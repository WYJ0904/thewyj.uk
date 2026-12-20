import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {withLocalApp} from '../task40/browser-local.mjs';
import {studio} from '../../scripts/task79/studio.mjs';
import {gradeCurriculumExercise as grade,validateContentPack} from '../../functions/_lib/task49-curriculum-pack.mjs';
import * as api from '../../functions/_lib/task49-curriculum-service.mjs';

const packs=await studio();
const expected=(await readFile('docs/task79/studio-sha256.txt','utf8')).trim().split(/\r?\n/);
assert.deepEqual(await Promise.all(packs.map(async p=>p.id+' '+(await validateContentPack(p)).contentSha256)),expected);
const lessons=packs.flatMap(p=>p.courses[0].units[0].lessons);
assert.equal(new Set(lessons.map(l=>l.review_tasks[0])).size,12);
assert.equal(new Set(lessons.flatMap(l=>l.exercises.map(e=>e.id))).size,48);
const keys=['bacb','cabc','abca','bcab','cabc','abca','bcab','abcb','cabc','acbc','bacb','cabc'];
const answer=e=>e.answer_spec.correct_option;
let cases=0;
for(const [i,l] of lessons.entries()){
  assert.equal(l.content_blocks.length,3);
  assert.equal(l.review_tasks.length,6);
  assert.ok(!JSON.stringify(l).includes('audio_text'));
  for(const [j,e] of l.exercises.entries()){
    assert.equal(answer(e),keys[i][j],e.id);
    assert.equal(e.payload.passage.split(' — ')[1],l.review_tasks[0].split(' — ')[1]);
    for(const opt of e.payload.options){
      assert.equal(grade(e,opt.id,i<6?'japanese':'english').correct,opt.id===keys[i][j]);
      cases++;
    }
  }
}
assert.equal(cases,144);
console.log('PASS 12 hashes, 12 scripts and model pairs, 48 keys, 144 choices');
const owner={id:'t40owner',role:'super_admin'};
const visitor={id:'t40other',role:'user',entitlements:['tools_access']};
await withLocalApp(async({db,after,password,errors})=>{
  for(const [i,p] of packs.entries()){
    assert.equal((await api.importCurriculumPackAdmin(db,owner,p)).imported,true);
    assert.equal((await api.importCurriculumPackAdmin(db,owner,p)).imported,false);
    const l=p.courses[0].units[0].lessons[0];
    const gated=[3,4,5,8,9,10,11].includes(i);
    const member={...visitor,entitlements:['language_'+p.language+'_access']};
    if(gated)await assert.rejects(api.getCurriculumLesson(db,visitor,l.id),{status:403});
    const detail=await api.getCurriculumLesson(db,gated?member:visitor,l.id);
    assert.equal(detail.lesson.access,gated?'member':'free');
    assert.equal(detail.exercises.length,4);
    assert.ok(!JSON.stringify(detail.exercises).includes('answer_spec'));
  }
  const member={...visitor,entitlements:['language_japanese_access']};
  const l=lessons[3];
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
    await page.route('**/api/**',route=>{
      const path=new URL(route.request().url()).pathname;
      if(/^\/api\/(?:tts|ai|speech|voice)(?:\/|$)/.test(path)){errors.push(path);return route.abort();}
      return route.continue();
    });
    page.on('pageerror',e=>errors.push(e.message));
    await page.addLocatorHandler(page.locator('#siteMessageCloseBtn'),()=>page.click('#siteMessageCloseBtn'));
    await page.goto(after+'/login');
    await page.fill('#usernameInput','t40learner');
    await page.fill('#secretInput',password);
    await page.click('#loginSubmitBtn');
    await page.locator('#dashboardGreeting').filter({hasText:'t40learner'}).waitFor();
    await page.click('#v3Sidebar [data-v3-nav="curriculum"]');
    await page.locator('[data-open-course="studio-cefr-a2-core"]').waitFor();
    assert.equal(await page.locator('[data-open-course^="studio-"]:disabled').count(),7);
    await page.click('[data-open-course="studio-cefr-a2-core"]');
    await page.click('[data-enter-lesson="studio-cefr-a2-l1"]');
    await page.locator('#curriculumLessonContent').filter({hasText:'Answer as Max'}).waitFor();
    await page.click('#curriculumMarkStudiedBtn');
    assert.equal(await page.locator('#curriculumExerciseList [data-ex-audio-id]').count(),0);
    await page.locator('#curriculumLessonReviewTasks').filter({hasText:'Ana’s bus is late'}).waitFor();
    const e=lessons[7].exercises[1];
    const card=page.locator('[data-exercise-card="'+e.id+'"]');
    await card.locator('input[type="radio"][value="'+answer(e)+'"]').check();
    const refresh=['/overview','/courses'].map(route=>page.waitForResponse(r=>new URL(r.url()).pathname==='/api/curriculum'+route));
    await card.locator('[data-submit-ex]').click();
    await card.locator('.cur-ex-feedback[data-tone="success"]').waitFor();
    for(const r of await Promise.all(refresh)){assert.equal(r.status(),200);await r.finished();}
    assert.deepEqual(errors,[]);
    console.log('PASS Edge A2 speaking/writing models, comprehension, no audio buttons, seven member locks');
  }finally{await browser.close();}
},{compareBaseline:false,requestEnv:(_,env)=>({...env,TASK49_CURRICULUM_ENABLED:'true'})});
