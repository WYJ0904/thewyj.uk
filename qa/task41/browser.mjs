import {chromium} from 'playwright';
import {withLocalApp} from '../task40/browser-local.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';

const out='.wrangler/task41';
await mkdir(out,{recursive:true});
const metrics=[],screens=[],database=[];
function requestEnv(request,env){
 if(!request.url.endsWith('/pk'))return env;
 const record={reads:0,writes:0};
 database.push(record);
 request.clone().json().then(body=>record.op=body.op);
 const db=env.WYJ_DB;
 return {...env,WYJ_DB:{
  prepare(sql){
   if(/^\s*SELECT/i.test(sql))record.reads++;else record.writes++;
   return db.prepare(sql);
  },
  batch:queries=>db.batch(queries)
 }};
}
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
    window.pkChanges=[];
    let last='';
    new MutationObserver(()=>{
      const dialog=document.querySelector('#pkDialog');
      if(!dialog?.open)return;
      const title=dialog.querySelector('h2')?.textContent;
      const score=dialog.querySelector('.pk-players')?.textContent;
      const key=title+score;
      if(!score || key===last)return;
      last=key;
      const entry=performance.getEntriesByType('resource').filter(e=>e.name.endsWith('/pk')).at(-1);
      if(entry)window.pkChanges.push({title,elapsed:performance.now()-entry.responseEnd});
    }).observe(document,{childList:true,subtree:true});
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
 let beforeReload;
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
  if(mode==='async') {
    beforeReload=await a.evaluate(()=>({feedback:window.pkFeedback,changes:window.pkChanges}));
    await a.reload();
    await a.click('#openPk');
    await click(a,'history');await click(a,'resume');
    await wait(a,'ready');
    assert.equal(await a.locator('#pkDialog code').innerText(),invite);
  }
  await click(a,'ready');
  if(mode==='live')await click(b,'ready');
  async function play(ps){
   for(let i=1;i<=5;i++){
    await Promise.all(ps.map(async p=>{
      await p.getByText('第 '+i+' / 5 题',{exact:true}).waitFor();
      if(i===1 && p===a) {
        await shot(mode+'-question');
        if(mode==='async'){
          await p.context().setOffline(true);
          await p.getByText('连接中断，计时继续',{exact:true}).waitFor();
          await p.context().setOffline(false);
          await p.locator('#pkDialog [role=status]').filter({hasText:'已连接'}).waitFor();
        }
      }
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
 // While offline the replacement session cannot be verified. Hide the old data immediately.
 const otherTab=await a.context().newPage();
 await otherTab.goto(after+'/favicon.ico');
 await a.context().setOffline(true);
 await otherTab.evaluate(()=>localStorage.setItem('wyjAccountSession',crypto.randomUUID()));
 await a.locator('#pkDialog').waitFor({state:'hidden'});
 await a.waitForFunction(()=>!document.querySelector('#pkDialog').textContent);
 await otherTab.close();
 assert.deepEqual(errors,[]);
 const changes=await Promise.all(pages.map(p=>p.evaluate(()=>window.pkChanges)));
 const feedback=await Promise.all(pages.map(p=>p.evaluate(()=>window.pkFeedback)));
 feedback[0].unshift(...beforeReload.feedback);
 changes[0].unshift(...beforeReload.changes);
 assert.ok(feedback.every(f=>f.length===10));
 await writeFile(out+'/browser.json',JSON.stringify({metrics,screens,feedback,database,changes},null,2));
 } catch(e){for(const p of pages)console.log(p.url(),(await p.locator('body').innerText()).slice(-450));console.log(errors);throw e;}
 finally {for(const p of pages)await p.context().close();await browser.close();}
},{compareBaseline:false,requestEnv});
