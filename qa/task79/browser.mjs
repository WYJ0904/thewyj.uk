import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {withLocalApp} from '../task40/browser-local.mjs';
import {compile} from '../../scripts/task79/packs.mjs';
import {importCurriculumPackAdmin} from '../../functions/_lib/task49-curriculum-service.mjs';

await mkdir('.wrangler/task79',{recursive:true});
await withLocalApp(async({after,db,password,errors})=>{
  const packs=await compile();
  for(const p of packs)await importCurriculumPackAdmin(db,{id:'t40owner'},p);
  const name='t40learner';
  await db.prepare('DELETE FROM task13_user_entitlement_overrides WHERE user_id=?').bind(name).run();
  const now=Date.now(),ts=days=>new Date(now+days*86400000).toISOString();
  await db.prepare("INSERT INTO task13_user_memberships(id,user_id,plan_code,starts_at,expires_at,metadata_json,created_at,updated_at) VALUES ('task79',?1,'trial_single_language',?2,?3,?4,?2,?2)").bind(name,ts(-2),ts(-1),JSON.stringify({language:'english'})).run();
  const setExpiry=days=>db.prepare("UPDATE task13_user_memberships SET status='active',expires_at=? WHERE id='task79'").bind(ts(days)).run();
  const browser=await chromium.launch({channel:'msedge'});
  try{
    for(const [lang,label,code] of [['zh-CN','需英语学习权益','jlpt_n5'],['en','English access required','cefr_a1'],['ja','英語の受講権','cefr_a2']]){
      const page=await browser.newPage({locale:lang,viewport:{width:1366,height:900},serviceWorkers:'block'});
      page.setDefaultTimeout(20000);
      page.on('pageerror',e=>errors.push(e.message));
      page.on('request',r=>{if(/\/api\/.*\bai\//.test(r.url()))errors.push('unexpected AI request');});
      await page.addLocatorHandler(page.locator('#siteMessageCloseBtn'),()=>page.click('#siteMessageCloseBtn'));
      await page.goto(after+'/login');
      await page.fill('#usernameInput',name);
      await page.fill('#secretInput',password);
      await page.click('#loginSubmitBtn');
      await page.locator('#dashboardGreeting').filter({hasText:name}).waitFor();
      await page.locator('#navLanguage select').selectOption(lang,{force:true});
      await page.waitForFunction(code=>document.documentElement.lang===code,lang);
      await page.locator('#v3Sidebar [data-v3-nav="curriculum"]').click();
      const c2=page.locator('[data-open-course="path-cefr-c2-core"]');
      await c2.waitFor();
      assert.equal(await page.locator('[data-course-access="locked"]').count(),7);
      assert.ok(await c2.isDisabled());
      assert.ok((await page.locator('[data-course-id="path-cefr-c2-core"] [data-course-access]').innerText()).includes(label));
      await page.screenshot({path:'.wrangler/task79/'+lang+'-catalog.png',fullPage:true});
      const open=async level=>{
        const c=packs.find(p=>p.level_code===level).courses[0];
        const lesson=c.units[0].lessons[0];
        await page.click('[data-open-course="'+c.id+'"]');
        await page.click('[data-enter-lesson="'+lesson.id+'"]');
        await page.click('#curriculumMarkStudiedBtn');
        const e=lesson.exercises[0];
        const card=page.locator('[data-exercise-card="'+e.id+'"]');
        await card.locator('input[value="'+e.answer_spec.correct_option+'"]').check();
        await card.locator('[data-submit-ex]').click();
        await card.locator('.cur-ex-feedback[data-tone="success"]').waitFor();
        await page.screenshot({path:'.wrangler/task79/'+lang+'-'+level+'.png',fullPage:true});
      };
      await open(code);
      if(lang==='ja'){
        await setExpiry(2);
        await page.goto(after+'/curriculum');
        await c2.waitFor();
        assert.equal(await page.locator('[data-course-access="member"]').count(),4);
        await open('cefr_c2');
        const snapshot=await page.evaluate(()=>JSON.parse(localStorage.getItem('aerisCurriculumSnapshot:v2:t40learner')||'{}'));
        assert.ok(snapshot['lesson:path-cefr-a2-l1']);
        assert.ok(!snapshot['lesson:path-cefr-c2-l1']);
        assert.ok(!snapshot['course:path-cefr-c2-core']);
        await setExpiry(-1);
        const denied=page.waitForResponse(r=>r.url().endsWith('/lessons/path-cefr-c2-l1/study'));
        await page.click('#curriculumMarkStudiedBtn');
        assert.equal((await denied).status(),403);
        await page.locator('[data-open-course="path-cefr-c2-core"]:disabled').waitFor();
        assert.equal(await page.locator('#curriculumExerciseList').innerText(),'');
        await setExpiry(3);
        await page.reload();
        await c2.click();
        await page.click('[data-enter-lesson="path-cefr-c2-l1"]');
        await page.locator('[data-exercise-card="path-cefr-c2-l1-q1"] .cur-ex-feedback').waitFor();
      }
      console.log('PASS',lang,code);
      await page.close();
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
},{compareBaseline:false,requestEnv:(_,env)=>({...env,TASK49_CURRICULUM_ENABLED:'true'})});
