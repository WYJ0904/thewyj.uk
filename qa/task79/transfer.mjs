import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {withLocalApp} from '../task40/browser-local.mjs';
import {transfer} from '../../scripts/task79/transfer.mjs';
import {gradeCurriculumExercise as grade,validateContentPack} from '../../functions/_lib/task49-curriculum-pack.mjs';
import * as api from '../../functions/_lib/task49-curriculum-service.mjs';

const packs=await transfer();
const expected=(await readFile('docs/task79/transfer-sha256.txt','utf8')).trim().split(/\r?\n/);
assert.deepEqual(await Promise.all(packs.map(async p=>p.id+' '+(await validateContentPack(p)).contentSha256)),expected);
const lessons=packs.flatMap(p=>p.courses[0].units[0].lessons);
assert.equal(new Set(lessons.map(l=>l.id)).size,14);
assert.equal(new Set(lessons.flatMap(l=>l.exercises.map(e=>e.id))).size,42);
const keys=['bac','cab','acb','bca','cab','bca','acb','bca','cab','abc','bca','cab','abc','bac'];
const answer=e=>e.answer_spec.correct_option;
let cases=0;
for(const [i,l] of lessons.entries()){
  assert.equal(l.content_blocks.length,2);
  assert.equal(l.review_tasks.length,3);
  const passage=l.exercises[0].payload.passage;
  if(i%2)assert.ok(passage.includes(lessons[i-1].exercises[0].payload.passage));
  for(const [j,e] of l.exercises.entries()){
    assert.equal(answer(e),keys[i][j],e.id);
    assert.equal(e.payload.passage,passage);
    assert.ok(e.explanation.length>=12);
    for(const opt of e.payload.options){
      assert.equal(grade(e,opt.id,i<6?'japanese':'english').correct,opt.id===keys[i][j]);
      cases++;
    }
  }
}
assert.equal(cases,126);
console.log('PASS seven hashes, fourteen contextual tasks, 42 keys, 126 options');
const owner={id:'t40owner',role:'super_admin'};
const visitor={id:'t40other',role:'user',entitlements:['tools_access']};
await withLocalApp(async({db,after,password,errors})=>{
  for(const [i,p] of packs.entries()){
    assert.equal((await api.importCurriculumPackAdmin(db,owner,p)).imported,true);
    assert.equal((await api.importCurriculumPackAdmin(db,owner,p)).imported,false);
    const l=p.courses[0].units[0].lessons[0];
    const member={...visitor,entitlements:['language_'+p.language+'_access']};
    await assert.rejects(api.getCurriculumLesson(db,visitor,l.id),{status:403});
    const detail=await api.getCurriculumLesson(db,member,l.id);
    assert.equal(detail.lesson.access,'member');
    assert.equal(detail.exercises.length,3);
    assert.ok(!JSON.stringify(detail.exercises).includes('answer_spec'));
  }
  const member={...visitor,entitlements:['language_japanese_access']};
  const l=lessons[1];
  await api.markLessonStudied(db,member,l.id);
  for(const e of l.exercises)await api.submitCurriculumExercise(db,member,e.id,{answer:answer(e),attempt_idempotency_key:'transfer-'+e.id});
  await api.completeCurriculumLesson(db,member,l.id);
  await assert.rejects(api.getCurriculumLesson(db,visitor,l.id),{status:403});
  const saved=(await api.getCurriculumLesson(db,member,l.id)).progress;
  assert.equal(saved.status,'completed');
  assert.equal(saved.correct_exercises,3);
  console.log('PASS imports, access, N3 progress and renewal');
  await db.prepare("UPDATE task13_user_entitlement_overrides SET entitlement_code='language_english_access' WHERE user_id='t40learner' AND entitlement_code='all_features_access'").run();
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
    await page.locator('[data-open-course="transfer-cefr-c2-core"]').waitFor();
    assert.equal(await page.locator('[data-open-course^="transfer-"]:disabled').count(),3);
    await page.click('[data-open-course="transfer-cefr-c2-core"]');
    await page.click('[data-enter-lesson="transfer-cefr-c2-l2"]');
    await page.locator('#curriculumLessonContent').filter({hasText:'Write a final correction'}).waitFor();
    await page.click('#curriculumMarkStudiedBtn');
    assert.equal(await page.locator('#curriculumExerciseList [data-ex-audio-id]').count(),0);
    await page.locator('#curriculumLessonReviewTasks').filter({hasText:'We wrongly attributed'}).waitFor();
    const e=lessons[13].exercises[1];
    const card=page.locator('[data-exercise-card="'+e.id+'"]');
    await card.locator('input[type="radio"][value="'+answer(e)+'"]').check();
    const refresh=['/overview','/courses'].map(route=>page.waitForResponse(r=>new URL(r.url()).pathname==='/api/curriculum'+route));
    await card.locator('[data-submit-ex]').click();
    await card.locator('.cur-ex-feedback[data-tone="success"]').waitFor();
    for(const r of await Promise.all(refresh)){assert.equal(r.status(),200);await r.finished();}
    assert.deepEqual(errors,[]);
    console.log('PASS Edge C2 correction and English-only access');
  }finally{await browser.close();}
},{compareBaseline:false,requestEnv:(_,env)=>({...env,TASK49_CURRICULUM_ENABLED:'true'})});
