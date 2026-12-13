import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {withLocalApp} from '../task40/browser-local.mjs';

await withLocalApp(async({after,password,errors})=>{
  const browser=await chromium.launch({channel:'msedge'});
  try{
    const page=await browser.newPage({locale:'zh-CN',serviceWorkers:'block',viewport:{width:1440,height:960}});
    page.setDefaultTimeout(15000);
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    await page.addLocatorHandler(page.locator('#siteMessageCloseBtn'),()=>page.click('#siteMessageCloseBtn'));
    await page.goto(after+'/login');
    await page.fill('#usernameInput','t40learner');
    await page.fill('#secretInput',password);
    await page.click('#loginSubmitBtn');
    await page.locator('#dashboardGreeting').filter({hasText:'t40learner'}).waitFor();
    await page.goto(after+'/language/english');
    await page.click('#achievementsViewTab');
    const scores=()=>page.evaluate(()=>({
      unlocked:document.querySelector('#achievementUnlockedCount').textContent,
      points:document.querySelector('#achievementPoints').textContent.match(/^[0-9,]+/)[0],
      progress:[...document.querySelectorAll('#achievementList progress')].map(el=>[el.max,el.value]),
    }));
    const before=await scores();
    for(const [code,title] of [['en','First quiz'],['ja','初めてのテスト'],['zh-CN','开测']]){
      const saved=page.waitForResponse(r=>r.url()===after+'/api/account/display-language'&&r.request().method()==='POST');
      await page.selectOption('#sidebarLanguage select',code);
      assert.equal((await saved).status(),200);
      assert((await page.innerText('#achievementList')).includes(title));
      assert.equal(await page.locator('#achievementList .achievement-item').count(),25);
      assert.deepEqual(await scores(),before);
    }
    console.log('PASS achievements keep the same scores, unlocked count and progress across languages');
    await page.click('#studyViewTab');
    await page.click('#planEdit');
    await page.fill('#planGoal','37');
    await page.locator('#planDays input[value="3"]').uncheck();
    const planSnapshot=()=>page.evaluate(()=>Object.fromEntries([...document.querySelectorAll('#planForm input,#planForm select')].map(el=>[el.id||el.value,el.type==='checkbox'?el.checked:el.value])));
    const plan=await planSnapshot();
    assert.equal(plan.planGoal,'37');
    assert.equal(plan['3'],false);
    for(const [lang,label] of [['en','Wednesday'],['ja','水曜日'],['zh-CN','星期三']]){
      const saved=page.waitForResponse(r=>r.url()===after+'/api/account/display-language'&&r.request().method()==='POST');
      await page.selectOption('#sidebarLanguage select',lang);
      assert.equal((await saved).status(),200);
      assert.equal(await page.getAttribute('#planDays input[value="3"]','aria-label'),label);
      assert.equal(await page.textContent('#planReminder option[value=off]'),({'zh-CN':'关闭',en:'Off',ja:'オフ'})[lang]);
      assert.deepEqual(await planSnapshot(),plan);
      assert(await page.isVisible('#planForm'));
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await page.screenshot({path:'.wrangler/task45/planner-'+lang+'.png'});
    }
    await page.click('#planClose');
    await page.click('#setupViewTab');
    console.log('PASS open study plan retains goals, weekday selection and time zone');
    await page.fill('#wordInput','apple\nbanana\norange');
    await page.selectOption('#practiceModeSelect','meaning');
    await page.click('#startBtn');
    await page.waitForSelector('#answerInput');
    const word=await page.innerText('#wordText');
    assert.ok(['apple','banana','orange'].includes(word));
    const progress=await page.innerText('#progressLabel');
    const draft='未提交 <b> & テスト';
    await page.fill('#answerInput',draft);
    for(const [lang,hint,score] of [['en','Meaning in Chinese','Score: 0'],['ja','中国語の意味','得点 0'],['zh-CN','中文意思','得分 0']]){
      const saved=page.waitForResponse(r=>r.url()===after+'/api/account/display-language'&&r.request().method()==='POST');
      await page.selectOption('#sidebarLanguage select',lang);
      assert.equal((await saved).status(),200);
      assert.equal(await page.innerText('#wordText'),word);
      assert.equal(await page.getAttribute('#wordText','lang'),'en');
      assert.equal(await page.innerText('#projectNameLabel'),({'zh-CN':'英语测试',en:'English quiz',ja:'英語テスト'})[lang]);
      assert.equal(await page.innerText('#modelLabel'),({'zh-CN':'规则模式',en:'Rule-based grading',ja:'ルールによる採点'})[lang]);
      assert.equal(await page.innerText('#progressLabel'),progress);
      assert.equal(await page.inputValue('#answerInput'),draft);
      assert.equal(await page.getAttribute('#answerInput','placeholder'),hint);
      assert.equal(await page.innerText('#scoreLabel'),score);
      assert.equal(new URL(page.url()).pathname,'/language/english');
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await page.screenshot({path:'.wrangler/task45/exercise-'+lang+'.png'});
    }
    assert.deepEqual(errors,[]);
    console.log('PASS active exercise retains question, unsubmitted answer, language, progress, score and route');
  }finally{await browser.close()}
},{compareBaseline:false});