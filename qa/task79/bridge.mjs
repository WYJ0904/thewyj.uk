import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {withLocalApp} from '../task40/browser-local.mjs';
import {bridge} from '../../scripts/task79/bridge.mjs';
import {gradeCurriculumExercise as grade,validateContentPack} from '../../functions/_lib/task49-curriculum-pack.mjs';
import * as api from '../../functions/_lib/task49-curriculum-service.mjs';

const packs=await bridge();
const expected=(await readFile('docs/task79/bridge-sha256.txt','utf8')).trim().split(/\r?\n/);
assert.deepEqual(await Promise.all(packs.map(async p=>p.id+' '+(await validateContentPack(p)).contentSha256)),expected);
const lessons=packs.flatMap(p=>p.courses[0].units.flatMap(u=>u.lessons));
assert.equal(new Set(lessons.map(l=>l.id)).size,14);
assert.equal(new Set(lessons.flatMap(l=>l.exercises.map(e=>e.id))).size,42);
const keys=['bc','ab','ca','ac','ba','cb','ac','bc','ba','ca','ba','cb','ac','bc'];
const typed=['ぷ','づ','しょ','ざっし','こうえん','ティー','は','いって','かいて','よまない','babies','start','find','written'];
const near=['ぶ','ず','しよ','ざし','こおえん','テイー','わ','いいて','かって','よみない','babys','starts','found','wrote'];
const answer=e=>e.answer_spec.correct_option||e.answer_spec.accepted[0];
for(const [i,l] of lessons.entries()){
  const lang=i<10?'japanese':'english';
  for(const [j,e] of l.exercises.entries()){
    assert.ok(!JSON.stringify(e.payload).includes('accepted'));
    if(j===2){
      assert.equal(grade(e,typed[i],lang).correct,true,e.id);
      assert.equal(grade(e,near[i],lang).correct,false,e.id);
    }else{
      for(const o of e.payload.options)assert.equal(grade(e,o.id,lang).correct,o.id===keys[i][j],e.id);
    }
  }
}
console.log('PASS 5 hashes, 14 lessons, 84 choices, 14 correct and 14 near-miss spellings');
const owner={id:'t40owner',role:'super_admin'};
const visitor={id:'t40other',role:'user',entitlements:['tools_access']};
await withLocalApp(async({db,after,password,errors})=>{
  for(const p of packs){
    assert.equal((await api.importCurriculumPackAdmin(db,owner,p)).imported,true);
    assert.equal((await api.importCurriculumPackAdmin(db,owner,p)).imported,false);
    const l=p.courses[0].units[0].lessons[0];
    const detail=await api.getCurriculumLesson(db,visitor,l.id);
    assert.equal(detail.lesson.access,'free');
    assert.equal(detail.exercises.length,3);
    assert.ok(!JSON.stringify(detail.exercises).includes('answer_spec'));
  }
  const member=visitor;
  const l=lessons[5];
  await api.markLessonStudied(db,member,l.id);
  for(const e of l.exercises)await api.submitCurriculumExercise(db,member,e.id,{answer:answer(e),attempt_idempotency_key:'bridge-'+e.id});
  await api.completeCurriculumLesson(db,member,l.id);

  const saved=(await api.getCurriculumLesson(db,member,l.id)).progress;
  assert.equal(saved.status,'completed');
  assert.equal(saved.correct_exercises,3);
  console.log('PASS imports, free access, completion of second kana unit lesson');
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
    await page.locator('[data-open-course="bridge-starter-core"]').waitFor();
    assert.equal(await page.locator('[data-open-course^="bridge-"]:disabled').count(),0);
    await page.click('[data-open-course="bridge-starter-core"]');
    await page.click('[data-enter-lesson="bridge-starter-l3"]');
    await page.locator('#curriculumLessonContent').filter({hasText:'きゃく'}).waitFor();
    await page.click('#curriculumMarkStudiedBtn');
    assert.equal(await page.locator('#curriculumExerciseList [data-ex-audio-id]').count(),0);
    await page.locator('#curriculumLessonReviewTasks').filter({hasText:'シャ・シ・ン'}).waitFor();
    const e=lessons[2].exercises[2];
    const card=page.locator('[data-exercise-card="'+e.id+'"]');
    await card.locator('[data-fill-input]').fill('しょ');
    const refresh=['/overview','/courses'].map(route=>page.waitForResponse(r=>new URL(r.url()).pathname==='/api/curriculum'+route));
    await card.locator('[data-submit-ex]').click();
    await card.locator('.cur-ex-feedback[data-tone="success"]').waitFor();
    for(const r of await Promise.all(refresh)){assert.equal(r.status(),200);await r.finished();}
    assert.deepEqual(errors,[]);
    console.log('PASS Edge kana small-character input and free course');
  }finally{await browser.close();}
},{compareBaseline:false,requestEnv:(_,env)=>({...env,TASK49_CURRICULUM_ENABLED:'true'})});
