import {chromium} from 'playwright';
import {withLocalApp} from '../task40/browser-local.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';

const out='.wrangler/task41';
await mkdir(out,{recursive:true});
const metrics=[],screens=[];
const click=(p,op)=>p.locator('#pkDialog [data-op="'+op+'"]').first().click();
const wait=(p,op)=>p.locator('#pkDialog [data-op="'+op+'"]').first().waitFor();
await withLocalApp(async ({after,password,db,errors})=>{
 const browser=await chromium.launch({channel:'chrome'});
 const pages=[];
 try {
 for(const name of ['t40learner','t40other']){
  const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,recordVideo:process.env.VIDEO?{dir:out}:undefined});
  await ctx.addInitScript(()=>{
    window.pkFeedback=[];
    document.addEventListener('click',event=>{
      const target=event.target.closest('[data-op="answer"]');
      if(!target)return;
      const t=performance.now();
      queueMicrotask(()=>queueMicrotask(()=>{
        if(target.disabled)window.pkFeedback.push(performance.now()-t);
      }));
    },false);
  });
  const p=await ctx.newPage();
  pages.push(p);
  p.setDefaultTimeout(9000);
  p.on('pageerror',e=>console.error(e.message));
  p.on('response',async r=>{if(r.url().endsWith('/pk')){
    const {op}=r.request().postDataJSON();
    if(!r.ok()) console.error(op,await r.text());
    metrics.push({op,ms:r.request().timing().responseStart});
  }});
  await p.goto(after+'/login');
  await p.fill('#usernameInput',name);
  await p.fill('#secretInput',password);
  await p.click('#loginSubmitBtn');
  await p.waitForFunction(n=>document.querySelector('#accountBadge')?.textContent.includes(n),name);
  await p.goto(after+'/language/english');
  for(const s of ['#siteMessageCloseBtn','#dismissVersionNoticeBtn']) if(await p.locator(s).isVisible()) await p.click(s);
  await p.click('#openPk');
  await wait(p,'create');
 }
 const [a,b]=pages;
 const shot=async name=>{await a.waitForTimeout(220);await a.screenshot({path:out+'/'+name+'.png'});};
 for(const theme of ['light','dark']) for(const width of [320,360,390,412,768,1024,1280,1440,1920,2560]){
  await a.setViewportSize({width,height:width===768?360:width<390?568:844});
  await a.evaluate(t=>document.documentElement.dataset.theme=t,theme);
  const size=await a.locator('#pkDialog').evaluate(el=>[el.scrollWidth-el.clientWidth,Math.min(...[...el.querySelectorAll('button')].map(x=>x.offsetHeight))]);
  screens.push({theme,width,size});
  assert.ok(size[0]<=1 && size[1]>=44,JSON.stringify(screens.at(-1)));
  if([320,1440].includes(width))await shot(theme+width);
 }
 await a.setViewportSize({width:390,height:844});
 for(const mode of ['live','async']){
  console.log(mode);
  await a.selectOption('#pkDialog [name=mode]',mode);
  if(mode==='async')await a.selectOption('#pkDialog [name=language]','japanese');
  await click(a,'create');
  const invite=await a.locator('#pkDialog code').innerText();
  await shot(mode+'-lobby');
  const join=async()=>{await b.fill('#pkDialog input',invite);await click(b,'join');await wait(b,'ready');};
  if(mode==='live')await join();
  await click(a,'ready');
  if(mode==='live')await click(b,'ready');
  async function play(ps){
   for(let i=1;i<=5;i++){
    await Promise.all(ps.map(async p=>{
      await p.getByText('第 '+i+' / 5 题',{exact:true}).waitFor();
      if(i===1 && p===a)await shot(mode+'-question');
      if(mode==='live' && i===2 && p===a) {
        await p.route('**/api/learning/pk',async route=>{
          if(route.request().postDataJSON().op!=='answer')return route.continue();
          const response=await route.fetch();
          assert.ok(response.ok());
          await route.abort('connectionreset');
          await p.unroute('**/api/learning/pk');
        });
      }
      await click(p,'answer');
    }));
   }
  }
  if(mode==='live')await play(pages);
  else {await play([a]);await a.getByText('等待对方完成',{exact:true}).waitFor();await join();await click(b,'ready');await play([b]);}
  await Promise.all(pages.map(p=>p.locator('#pkDialog h2').filter({hasText:'平局'}).waitFor({timeout:21000})));
  await shot(mode+'-result');
  await Promise.all(pages.map(p=>click(p,'home')));
 }
 await click(a,'history');await wait(a,'resume');await shot('history');
 assert.equal((await db.prepare("SELECT count(*) n FROM task41_matches WHERE outcome='draw'").first()).n,2);
 console.log(await db.prepare("SELECT count(*) n FROM task27_notifications WHERE source_event='vocabulary_pk'").first());
 assert.deepEqual(errors,[]);
 const feedback=await Promise.all(pages.map(p=>p.evaluate(()=>window.pkFeedback)));
 assert.ok(feedback.every(f=>f.length===10));
 await writeFile(out+'/browser.json',JSON.stringify({metrics,screens,feedback},null,2));
 } catch(e){for(const p of pages)console.log(p.url(),(await p.locator('body').innerText()).slice(-450));console.log(errors);throw e;}
 finally {for(const p of pages)await p.context().close();await browser.close();}
},{compareBaseline:false});
