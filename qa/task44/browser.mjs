import {withLocalApp} from '../task40/browser-local.mjs';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const out='.wrangler/owner/ui';
await mkdir(out,{recursive:true});
await withLocalApp(async ({after,password,db,errors})=>{
 const browser=await chromium.launch({channel:'chrome'}),metrics=[];
 const create=async (username,width,height,theme)=>{
   const ctx=await browser.newContext({viewport:{width,height},hasTouch:width<800,serviceWorkers:'block',recordVideo:{dir:out,size:{width,height}}});
   const r=await ctx.request.post(after+'/api/login',{data:{username,secret:password}});
   const {session}=await r.json();
   assert(session);
   await ctx.addInitScript(({session,theme})=>{
     localStorage.setItem('wyjAccountSession',session);localStorage.setItem('wyj_theme_preference_v1',theme);
   },{session,theme});
   const page=await ctx.newPage();
   await page.addLocatorHandler(page.locator('#siteMessageCloseBtn'),()=>page.click('#siteMessageCloseBtn'));
   page.setDefaultTimeout(18000);
   page.on('pageerror',e=>errors.push(e.name));
   page.on('response',r=>{if(r.status()>=400&&/moderation|restrictions|stepup/.test(r.url()))console.log(r.status(),new URL(r.url()).pathname)});
   return page;
 };
 const shot=async (p,name)=>{
   await p.locator('.admin-view.active .m44,#restrictionPanel:visible').first().evaluate(el=>{
     window.scrollBy({top:el.getBoundingClientRect().top-125,behavior:'instant'});
   });
   await p.waitForTimeout(350);
   const geometry=await p.evaluate(()=>{
     const root=document.querySelector('.admin-view.active .m44')||document.querySelector('#restrictionPanel');
     return {width:innerWidth,overflow:root.scrollWidth-root.clientWidth,document:document.documentElement.scrollWidth-innerWidth,
       minHeight:Math.min(...Array.from(root.querySelectorAll('button,summary')).filter(x=>x.getClientRects().length).map(x=>x.offsetHeight))};
   });
   console.log(name,geometry);
   await p.screenshot({path:out+'/'+name+'.png'});
   assert(geometry.overflow<=1&&geometry.document<=1&&geometry.minHeight>=44);
 };
 const a=await create('t40owner',1440,920,'light');
 const area=a.locator('#moderationRoot'),status=area.locator('[role=status]');
 const wait=async()=>{await a.locator('#moderationRoot:not([aria-busy=true]) nav button').first().waitFor()};
 async function step(loc){
   const t=performance.now();
   await loc.click();
   await a.fill('#task27Prompt input[name=password]',password);
   await a.click('#task27Prompt button[type=submit]');
   await wait();
   console.log('receipt',await status.textContent());
   assert.match(await status.textContent(),/已收到回执|试运行，未执行/);
   metrics.push({operation:'stepup through receipt',ms:performance.now()-t});
 }
 const tab=async index=>{
   const elapsed=await area.locator('[data-tab="'+index+'"]').evaluate(b=>new Promise(resolve=>{
     const start=performance.now();b.click();requestAnimationFrame(()=>resolve(performance.now()-start));
   }));
   metrics.push({operation:'tab '+index+' next rAF',ms:elapsed});
 };
 try{
   await a.goto(after+'/admin');
   await a.click('#adminModerationTab');await wait();
   await tab(1);
   const rule=area.locator('form[data-task=rule]');
   await rule.locator('..').locator('summary').click();
   await rule.locator('[name=name]').fill('核实重复邀请滥用');
   await shot(a,'rules');
   await step(rule.locator('button'));
   await step(area.locator('[data-op=simulate]'));
   await step(area.locator('[data-op=activate]'));
   await step(area.locator('[data-op=pause]'));
   await tab(2);await shot(a,'telegram');
   await tab(0);
   const form=area.locator('form[data-task=restrict]');
   await form.locator('..').locator('summary').click();
   await form.locator('[name=target]').fill('t40learner');
   await form.locator('[name=reason]').fill('合成复核 · 重复邀请');
   await step(form.locator('button'));
   const p=await create('t40learner',390,844,'dark');
   await p.goto(after+'/account');
   const appeal=p.locator('#restrictionPanel textarea');
   await appeal.waitFor();
   await appeal.fill('请核对这次限制，测试房间已关闭。');
   await shot(p,'appeal');
   await p.tap('#restrictionPanel button[type=submit]');
   await p.getByText('等待管理员复核',{exact:true}).waitFor();
   await area.locator('[data-refresh]').click();await wait();
   await shot(a,'review');
   for(const [op,msg] of [['reply','已核对，将解除本次限制。'],['release','独立证据不足']]){
     const action=area.locator('form[data-task='+op+']').first();
     await action.locator('..').locator('summary').click();
     await action.locator('input[name=note]').fill(msg);
     await step(action.locator('button'));
   }
   await p.reload();await p.tap('#restrictionPanel summary');
   await p.getByText(/处理回复/).waitFor();
   await shot(p,'reply');
   await a.setViewportSize({width:390,height:844});
   await a.evaluate(()=>document.documentElement.dataset.theme='dark');
   await area.locator('[data-tab="3"]').click();
   await shot(a,'history');
   await area.locator('[data-tab="2"]').click();
   await a.mouse.move(1,1); // Pointer hover lifts the targeted button independently of its layout slot.
   await a.waitForTimeout(500); // Measure the resting grid after the shared button press transition.
   const positions=await area.locator('nav button').evaluateAll(choices=>choices.map(b=>b.getBoundingClientRect().top));
   console.log('phone grid',positions);
   assert(positions[0]===positions[1]&&positions[2]===positions[3]&&positions[2]>positions[0]);
   await shot(a,'telegram-phone');
   await a.setViewportSize({width:740,height:360});
   await tab(1);await shot(a,'short');
   assert.equal((await db.prepare("SELECT count(*) AS n FROM task44_cases WHERE state='active'").first()).n,0);
   assert.deepEqual(errors,[]);
   await writeFile(out+'/metrics.json',JSON.stringify(metrics,null,2));
   await a.context().close();
   await p.context().close();
   await a.video().saveAs(out+'/admin.webm');await p.video().saveAs(out+'/account.webm');
 }catch(e){
   await a.screenshot({path:out+'/failure.png'}).catch(()=>{});
   console.log('failure',await status.textContent({timeout:500}).catch(()=>''),errors);
   throw e;
 }finally{await browser.close()}
},{compareBaseline:false});
