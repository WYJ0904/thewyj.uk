import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { withLocalApp } from './task40/browser-local.mjs';
import { inviteAction } from '../functions/_lib/task77-invites.mjs';

const out='.wrangler/task77';
await mkdir(out,{recursive:true});
await withLocalApp(async ({after,password,db,errors})=>{
  const code=(await inviteAction(db,{id:'t40other'},{TASK77_INVITES:'1'},{action:'issue'})).invitation.code;
  const browser=await chromium.launch({channel:'msedge'});
  try{
    for(const width of [390,1366]){
      const mobile=width===390;
      const p=await browser.newPage({viewport:{width,height:880},hasTouch:mobile,isMobile:mobile,
        locale:'zh-CN',serviceWorkers:'block',colorScheme:mobile?'dark':'light',reducedMotion:mobile?'reduce':'no-preference'});
      p.setDefaultTimeout(15000);
      p.on('pageerror',e=>errors.push(e.message));
      await p.addLocatorHandler(p.locator('#siteMessageCloseBtn'),()=>p.click('#siteMessageCloseBtn'));
      await p.addLocatorHandler(p.locator('#dismissVersionNoticeBtn'),()=>p.click('#dismissVersionNoticeBtn'));
      const username=mobile?'t40base':'t40learner';
      await p.goto(after+'/login');
      await p.fill('#usernameInput',username);await p.fill('#secretInput',password);
      await p.click('#loginSubmitBtn');
      await p.locator('#dashboardGreeting').filter({hasText:username}).waitFor();
      await p.goto(after+'/recharge');
      await p.click('#membershipTabOrders');
      await p.click('[data-invite="issue"]');
      await p.locator('[data-invite="copy"]').waitFor();
      await p.click('#membershipInvites summary');
      await p.fill('#membershipInvites details input',code);
      await p.click('[data-invite="link"]');
      await p.locator('#membershipInvites details').waitFor({state:'detached'});
      await p.click('#membershipInvites [data-older]');
      await p.locator('#membershipInvites [data-message]').filter({hasText:'暂无奖励记录'}).waitFor();
      for(let n=1;n<=11;n++) {
        await db.prepare("INSERT INTO task77_sales(buyer,inviter,source,paid_at,month) VALUES(?1,?2,?3,?4,'2025-12')")
          .bind('other-referral-'+username+n,username,'direct:secret-'+username+n,'2025-12-01T00:00:00Z').run();
      }
      await p.route('**/api/learning/pk',route=>route.fulfill({json:{
        ok:true,result:'win',count:10,mode:'async',kind:'meaning',language:'english',now:Date.now(),
        side:'host',review:[],players:[{name:username,present:true,done:true,score:8,answered:10},{name:'private-opponent',present:true,done:true,score:5,answered:10}]
      }}));
      for(const lang of ['zh-CN','en','ja']){
        const tag=width+'-'+lang;
        if(await p.locator('html').getAttribute('lang')!==lang){
          const change=p.waitForResponse(r=>r.url().endsWith('/api/account/display-language')&&r.request().method()==='POST');
          await p.locator('#sidebarLanguage select').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}));},lang);
          assert.equal((await change).status(),200);
          await p.waitForFunction(v=>document.documentElement.lang===v,lang);
        }
        await p.goto(after+'/recharge');
        await p.click('#membershipTabOrders');
        await p.locator('[data-invite="copy"]').waitFor();
        assert.equal(await p.locator('#membershipInvites details').count(),0);
        const older=p.locator('#membershipInvites [data-older]');
        const history=p.locator('#membershipInvites [data-rewards] li');
        const request=p.waitForResponse(r=>r.url().endsWith('/api/membership/invitation'));
        await older.click();
        const response=await request;
        assert.equal(response.status(),200);
        assert.match(response.headers()['cache-control'],/no-store/);
        assert.doesNotMatch(await response.text(),/other-referral|secret-|t40/);
        await history.nth(9).waitFor();
        assert.equal(await history.count(),10);
        assert.match(await history.first().innerText(),/已达上限|Monthly limit reached|月間上限/);
        await older.click();
        await history.nth(10).waitFor();
        assert.equal(await history.count(),11);
        assert.match(await history.last().innerText(),/待发放|Awaiting grant|付与待ち/);
        assert.equal(await older.isVisible(),false);
        assert.equal(await p.locator('#membershipInvites').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
        await p.locator('#membershipInvites').screenshot({path:out+'/'+tag+'-invite.png',mask:[p.locator('#membershipInvites input')],maskColor:'#73839a'});
        await p.goto(after+'/language/english');
        await p.click('#studyViewTab');
        for(const kind of ['study','streak','battle']){
          if(kind==='battle'){
            await p.click('#setupViewTab');await p.click('#openPk');await p.click('#pkDialog [data-op="create"]');
          }
          await p.click('[data-poster="'+kind+'"]');
          const dialog=p.locator('.progress-poster');
          await dialog.waitFor();
          const label=await dialog.locator('canvas').getAttribute('aria-label');
          assert(!label.includes(username)&&!label.includes('private-opponent')&&!label.includes(code));
          if(kind==='battle')assert.match(label,/8 \/ 10/);
          assert.match(await dialog.locator('a').getAttribute('href'),/^data:image\/png;base64,/);
          assert(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth+1));
          await dialog.screenshot({path:out+'/'+tag+'-'+kind+'.png'});
          if(mobile)await dialog.locator('button').tap();else await p.keyboard.press('Escape');
          await dialog.waitFor({state:'detached'});
          if(kind==='battle')await p.click('#pkDialog [data-op="close"]');
        }
        console.log('PASS',tag);
      }
      await p.close();
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
},{compareBaseline:false,requestEnv:(_,env)=>({...env,TASK77_INVITES:'1'})});
