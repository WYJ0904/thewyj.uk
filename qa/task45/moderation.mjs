import {withLocalApp} from '../task40/browser-local.mjs';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';

const dir = '.wrangler/task45/review';
await mkdir(dir,{recursive:true});
await withLocalApp(async ({after,password,db,errors})=>{
  const browser=await chromium.launch({channel:'msedge'});
  try {
    for(const [lang,heading] of [['zh-CN','限制与复核'],['en','Restrictions and review'],['ja','制限と審査']]){
      const ctx=await browser.newContext({locale:lang,serviceWorkers:'block',viewport:{width:1440,height:900}});
      const user='t40owner';
      const login=await ctx.request.post(after+'/api/login',{data:{username:user,secret:password}});
      const {session}=await login.json();
      assert(session);
      await db.prepare('INSERT INTO task45_display_language(user_id,locale,revision) VALUES(?,?,1) ON CONFLICT(user_id) DO UPDATE SET locale=excluded.locale,revision=revision+1').bind(user,lang).run();
      await ctx.addInitScript(value=>localStorage.setItem('wyjAccountSession',value),session);
      const page=await ctx.newPage();
      page.setDefaultTimeout(25000);
      page.on('pageerror',e=>errors.push(e.message));
      await page.addLocatorHandler(page.locator('#siteMessageCloseBtn'),()=>page.click('#siteMessageCloseBtn'));
      await page.goto(after+'/admin');
      await page.locator('#adminModerationTab').filter({hasText:heading}).click();
      const root=page.locator('#moderationRoot');
      await root.locator('nav button').first().waitFor();
      assert.equal(await root.locator('h2').textContent(),heading);
      await root.locator('[data-tab="1"]').click();
      const form=root.locator('form[data-task=rule]');
      await form.locator('..').locator('summary').click();
      await form.locator('[name=name]').fill('QA <em>例</em>');
      const category=form.locator('[name=category] option').first();
      assert.equal(await category.getAttribute('value'),'邀请滥用');
      assert.equal(await category.textContent(),({'zh-CN':'邀请滥用',en:'Invitation abuse',ja:'招待の悪用'})[lang]);
      await page.setViewportSize({width:390,height:844});
      for(const tab of [1,2,3,0]){
        await root.locator('[data-tab="'+tab+'"]').click();
        await page.waitForTimeout(300);
        const overflow=await root.evaluate(el=>Math.max(el.scrollWidth-el.clientWidth,document.documentElement.scrollWidth-innerWidth));
        assert(overflow<=1,lang+' tab '+tab+' overflow '+overflow);
        if(tab===2){
          const commands=await root.locator('.m44-command').allTextContents();
          assert.ok(commands.includes('/help')&&commands.includes('/health'));
          await page.screenshot({path:dir+'/'+lang+'.png'});
        }
      }
      await page.setViewportSize({width:1440,height:900});
      await page.click('#adminEmailTab');
      const mail=page.locator('#adminEmailCenterRoot');
      const compose=mail.locator('[data-email-subtab="compose"]');
      await compose.waitFor();
      assert.equal(await compose.innerText(),({'zh-CN':'新建邮件',en:'Compose',ja:'新規作成'})[lang]);
      assert.equal(await mail.locator('[data-email-subtab]').count(),5);
      await compose.click();
      await mail.locator('#adminEmailBodyInput').waitFor();
      assert.equal(await mail.locator('#adminEmailBodyInput').getAttribute('placeholder'),
        ({'zh-CN':'请输入发送给用户的通知内容...',en:'Enter the notification text…',ja:'通知の内容を入力…'})[lang]);
      assert.equal(await mail.locator('#adminEmailCenterError').textContent(),'');
      await page.setViewportSize({width:390,height:844});
      await page.waitForTimeout(250);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await mail.evaluate(el=>el.scrollIntoView({block:'start'}));
      await page.waitForTimeout(300);
      await page.screenshot({path:dir+'/mail-'+lang+'.png'});
      await ctx.close();
    }
    assert.deepEqual(errors,[]);
    console.log('PASS: three admin languages, original category values, Telegram commands and 12 mobile tab checks');
  }finally{await browser.close()}
},{compareBaseline:false});
