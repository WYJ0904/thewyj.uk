import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { withLocalApp } from '../task40/browser-local.mjs';

await withLocalApp(async ({after, db, password, errors}) => {
  const browser = await chromium.launch({channel: 'msedge'});
  try {
    const open = async (locale, width) => {
      const ctx = await browser.newContext({locale, viewport:{width, height:860}, serviceWorkers:'block'});
      const page = await ctx.newPage();
      page.setDefaultTimeout(10000);
      page.on('pageerror', e => {errors.push(e.message); console.error(e.message)});
      page.on('response', r => {if(r.status()>=400) console.log(r.status(),new URL(r.url()).pathname)});
      await page.addLocatorHandler(page.locator('#siteMessageCloseBtn'), () => page.click('#siteMessageCloseBtn'));
      await page.goto(after+'/login');
      await page.waitForSelector('#usernameInput');
      return page;
    };
    const change = async (page, value) => {
      await page.locator('#navLanguage select').selectOption(value);
      await page.waitForFunction(code=>document.documentElement.lang===code, value);
    };
    const login = async page => {
      await page.fill('#usernameInput','t40base');
      await page.fill('#secretInput',password);
      await page.click('#loginSubmitBtn');
      await page.locator('#dashboardGreeting').filter({hasText:'t40base'}).waitFor();
    };
    const p = await open('en-US',390);
    await p.locator('#entryScreen').waitFor({state:'detached'});
    await p.screenshot({path:'.wrangler/task45/en.png'});
    assert.equal(await p.locator('html').getAttribute('lang'),'en');
    await p.fill('#usernameInput','draft');
    const measurements=[];
    for(const width of [320,360,390,412,768,1024,1440,1920,2560]) {
      await p.setViewportSize({width,height:860});
      for (const lang of ['zh-CN','en','ja']) {
        const sample = await p.evaluate(async language=>{
          const control = document.querySelector('#navLanguage select');
          const start=performance.now();
          control.value=language;
          control.dispatchEvent(new Event('change',{bubbles:true}));
          const applied=performance.now()-start;
          await new Promise(resolve=>requestAnimationFrame(resolve));
          const frame=performance.now()-start;
          const rect=id=>document.getElementById(id).getBoundingClientRect();
          const footer=rect('siteHelpFooter'), form=rect('authPanel'), recovery=rect('forgotPasswordBtn');
          return {width:innerWidth,lang:document.documentElement.lang,applied,frame,
            overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
            footerHeight:footer.height, recoveryOutside:recovery.left < form.left-1 || recovery.right > form.right+1,
            selectorWidth:control.getBoundingClientRect().width};
        },lang);
        measurements.push(sample);
        assert.equal(sample.lang,lang);
        if(width===320 || width===1440)await p.screenshot({path:'.wrangler/task45/login-'+width+'-'+lang+'.png',fullPage:true});
      }
    }
    await writeFile('.wrangler/task45/login.json',JSON.stringify(measurements,null,2));
    assert.deepEqual(measurements.filter(s=>s.overflow>1||s.recoveryOutside||s.selectorWidth<40),[]);
    await p.setViewportSize({width:390,height:860});
    assert.equal(await p.inputValue('#usernameInput'),'draft');
    assert.equal(await p.textContent('#loginSubmitBtn'),'ログイン');
    await p.reload();
    await p.waitForSelector('#usernameInput');
    assert.equal(await p.locator('html').getAttribute('lang'),'ja');
    await p.goto(after+'/trial');
    await p.click('#trialQuizStartBtn');
    await p.fill('#trialQuizAnswer','test draft');
    const state=()=>p.evaluate(()=>[location.href, ...['trialQuizPrompt','trialQuizProgress'].map(id=>document.getElementById(id).textContent),
      ...['trialQuizAnswer','trialQuizLanguage'].map(id=>document.getElementById(id).value)]);
    const active=await state();
    await change(p,'en');
    assert.deepEqual(await state(),active);
    await p.click('#trialQuizSubmitBtn');
    const result=await p.textContent('#trialQuizMessage');
    assert.match(result,/^Answer: /);
    await change(p,'ja');
    assert.equal(await p.textContent('#trialQuizMessage'),'正解：'+result.slice(8));
    assert.deepEqual(await state(),active);
    await p.goto(after+'/login');
    await p.fill('#usernameInput','t40base');
    await p.fill('#secretInput','unrelated-fixture-password');
    await p.click('#loginSubmitBtn');
    await p.locator('#loginError').filter({hasText:'ユーザー名またはパスワードが正しくありません。'}).waitFor();
    await change(p,'en');
    assert.equal(await p.textContent('#loginError'),'Incorrect username or password.');
    await change(p,'ja');
    await login(p);
    await p.waitForFunction(()=>document.documentElement.lang==='zh-CN');
    const saved = p.waitForResponse(r=>r.url().endsWith('/api/account/display-language')&&r.request().method()==='POST');
    await change(p,'en');
    assert.equal((await saved).status(),200);
    const row=await db.prepare('SELECT * FROM task45_display_language WHERE user_id=?').bind('t40base').first();
    assert.equal(row.locale,'en');
    const second=await open('ja-JP',1440);
    await login(second);
    await second.waitForFunction(()=>document.documentElement.lang==='en');
    await second.waitForSelector('#workspaceSyncStatus');
    await second.screenshot({path:'.wrangler/task45/account.png'});
    await second.goto(after+'/account');
    await second.click('#accountTabPreferences');
    const update = second.waitForResponse(r=>r.url().endsWith('/api/account/display-language')&&r.request().method()==='POST');
    await second.selectOption('#accountLanguage select','ja');
    assert.equal((await update).status(),200);
    await second.waitForFunction(()=>document.documentElement.lang==='ja');
    assert.equal(new URL(second.url()).pathname,'/account');
    assert.equal(await second.getAttribute('#accountTabPreferences','aria-selected'),'true');
    await second.goto(after+'/tools');
    await second.fill('#toolSearchInput','ファイル転送');
    await second.locator('[data-tool-card="file-transfer"]').waitFor();
    await second.fill('#toolSearchInput','JSON');
    await second.locator('[data-tool-card="json-format"]').waitFor();
    await second.screenshot({path:'.wrangler/task45/tools.png'});
    await second.click('[data-open-tool="json-format"]');
    const draft=second.locator('#toolWorkbenchBody textarea:visible').first();
    await draft.fill('{"unchanged":"テスト"}');
    const address=second.url();
    await second.selectOption('#sidebarLanguage select','en');
    assert.equal(second.url(),address);
    assert.equal(await draft.inputValue(),'{"unchanged":"テスト"}');
    assert.equal(await second.textContent('#toolWorkbenchTitle'),'JSON formatter');
    assert.deepEqual(errors,[]);
    console.log('Guest language, draft, reload, existing account, D1 and new device PASS');
  } finally {await browser.close()}
},{compareBaseline:false});
