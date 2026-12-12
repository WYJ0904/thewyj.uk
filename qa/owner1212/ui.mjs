import {openFixture} from '../task37/fixture.mjs';
import {chromium} from 'playwright';
import {mkdir,writeFile,rename} from 'node:fs/promises';
import assert from 'node:assert/strict';
const before=process.argv.includes('--before'), out='.wrangler/owner/'+(before?'before':'after');
await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome'});
const metrics=[];
async function run(width,height,rate,pk){
 const site=await openFixture(process.cwd());
 const name=(pk?'pk':'drag')+width+'-'+rate;
 const p=await browser.newPage({viewport:{width,height},hasTouch:width<800,serviceWorkers:'block',recordVideo:{dir:out,size:{width,height}}});
 const video=p.video();
 p.setDefaultTimeout(8500);
 try{
 await p.goto(site.origin+'/login');
 await p.fill('#usernameInput','aeris37a');
 await p.fill('#secretInput',site.password);
 await p.click('#loginSubmitBtn');
 await p.locator('#dashboardGreeting').filter({hasText:'aeris37a'}).waitFor();
 if(pk)await p.goto(site.origin+'/language/english?native-navigation=1');
 await p.waitForTimeout(650);
 await p.addLocatorHandler(p.locator('#siteMessageCloseBtn'),()=>p.click('#siteMessageCloseBtn'));
 if(pk && await p.locator('#dismissVersionNoticeBtn').isVisible())await p.click('#dismissVersionNoticeBtn');
 if(pk){
  await p.click('#openPk');
  const dialog=p.locator('#pkDialog');
  const trigger=dialog.locator('.ds-select-trigger').first();
  await trigger.click();
  const option=p.locator('.ds-select-popover[data-open=true] [role=option]').last();
  await option.waitFor();
  await p.waitForTimeout(300);
  const reachable=await option.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))});
  console.log(name,{reachable});
  await p.screenshot({path:out+'/'+name+'.png'});
  assert.equal(reachable,!before);
  if(before)return;
  await p.keyboard.press('Escape');
  assert(await dialog.isVisible());
  await trigger.click();
  await dialog.evaluate(el=>el.requestClose());
  assert.equal(await trigger.getAttribute('aria-expanded'),'false');
  assert(await dialog.isVisible());
  await trigger.click();
  assert.equal(await p.evaluate(()=>window.WYJAndroidNavigation.back()),true);
  assert.equal(await trigger.getAttribute('aria-expanded'),'false');
  assert(await dialog.isVisible());
  await trigger.press('ArrowDown');await p.keyboard.press('End');await p.keyboard.press('Enter');
  assert.equal(await dialog.locator('select[name=language]').inputValue(),'japanese');
  await trigger.click();await dialog.locator('h2').click();
  assert.equal(await trigger.getAttribute('aria-expanded'),'false');
  await dialog.locator('details summary').first().click();
  for(const theme of ['light','dark']){
   await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);
   for(const key of ['language','mode','kind','count','seconds']){
    const field=dialog.locator('select[name='+key+']');
    const button=field.locator('..').locator('button.ds-select-trigger');
    const values=await field.evaluate(el=>Array.from(el.options,o=>o.value));
    for(const [i,value] of values.entries()){
     const press=el=>width<800?el.tap():el.click();
     await press(button);
     await press(p.locator('.ds-select-popover[data-open=true] [role=option]').nth(i));
     assert.equal(await field.inputValue(),value);
    }
   }
  }
  const creating=p.waitForRequest(r=>r.url().endsWith('/pk')&&r.postDataJSON().op==='create');
  await dialog.locator('[data-op=create]').click();
  const {language,mode,kind,count,seconds}=(await creating).postDataJSON();
  assert.deepEqual([language,mode,kind,count,seconds],['japanese','async','reading',15,30]);
  await dialog.locator('code').waitFor();
  assert.equal(await p.evaluate(()=>window.WYJAndroidNavigation.back()),true);
  assert(!await dialog.isVisible());
  console.log(name,'all options');
  return;
 }
 await p.click('#workspaceCustomizeBtn');
 const handle=p.locator('[data-workspace-card=learning] [data-workspace-drag-handle]');
 await handle.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
 await p.waitForTimeout(600);
 const a=await handle.boundingBox(),b=await p.locator('[data-workspace-card=finance]').boundingBox();
 const x=a.x+a.width/2,y=a.y+a.height/2,tx=b.x+b.width*.25,ty=b.y+45;
 console.log(name,x,y,tx,ty,await p.evaluate(([x,y])=>document.elementFromPoint(x,y)?.outerHTML.slice(0,100),[x,y]));
 const cdp=await p.context().newCDPSession(p);
 await cdp.send('Emulation.setCPUThrottlingRate',{rate});
 const events=[],requests=[];
 cdp.on('Tracing.dataCollected',e=>events.push(...e.value));
 p.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/'))requests.push([r.method(),new URL(r.url()).pathname])});
 await p.evaluate(()=>{
  const grid=document.querySelector('#workspaceBentoGrid'),item=grid.querySelector('[data-workspace-card=learning]');
  const m=window.bench={frames:[],moves:0,reorders:0,contentChanges:0,lag:[],transition:getComputedStyle(item).transition};
  m.longTasks=[];
  new PerformanceObserver(list=>{for(const e of list.getEntries())if(e.startTime>=m.down)m.longTasks.push(e.duration)}).observe({type:'longtask'});
  document.addEventListener('pointerdown',e=>{m.down=e.timeStamp;performance.mark('drag-start')},{once:true});
  document.addEventListener('pointermove',e=>{if(e.buttons){m.first??=e.timeStamp;m.moves++}});
  document.addEventListener('pointerup',e=>{m.end=e.timeStamp;performance.mark('drag-end')},{once:true});
  new MutationObserver(records=>{if(!m.down||m.end)return;for(const r of records)if(r.target===grid)m.reorders+=r.addedNodes.length;else m.contentChanges++}).observe(grid,{childList:true,subtree:true});
  function loop(t){
   if(m.end)return;
   if(m.down)m.frames.push(t);
   if(item.dataset.dragging){
    m.feedback??=performance.now()-m.first;
    const actual=new DOMMatrix(getComputedStyle(item).transform);
    const target=new DOMMatrix(item.style.transform);
    m.lag.push(Math.hypot(actual.e-target.e,actual.f-target.f));
   }
   requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
 });
 await cdp.send('Tracing.start',{categories:'devtools.timeline,blink.user_timing',transferMode:'ReportEvents'});
 const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
 if(width<600)await touch('touchStart',x,y);else{await p.mouse.move(x,y);await p.mouse.down()}
 for(let i=1;i<=54;i++){
  const t=i/54,u=x+(tx-x)*t,v=y+(ty-y)*t;
  if(width<600)await touch('touchMove',u,v);else await p.mouse.move(u,v);
 }
 if(width<600)await touch('touchEnd');else await p.mouse.up();
 const done=new Promise(resolve=>cdp.once('Tracing.tracingComplete',resolve));
 await cdp.send('Tracing.end');await done;
 await writeFile(out+'/'+name+'.trace.json',JSON.stringify({traceEvents:events}));
 const m=await p.evaluate(()=>window.bench);
 const during=requests.slice();
 const order=await p.locator('#workspaceBentoGrid [data-workspace-card]:visible').evaluateAll(els=>els.map(e=>e.dataset.workspaceCard));
 console.log(order,m.transition,m.moves,m.feedback,m.reorders);
 assert.equal(order[0],'finance');
 assert.equal(during.filter(([,path])=>path.endsWith('home-preferences')).length,0);
 const response=p.waitForResponse(r=>r.url().endsWith('/home-preferences')&&r.request().method()!=='GET');
 await p.click('#workspaceSaveBtn');
 assert((await response).ok());
 const saved=await p.evaluate(()=>performance.now()-window.bench.end);
 const pct=arr=>arr.sort((a,b)=>a-b)[Math.floor(arr.length*.95)];
 const frames=m.frames.slice(1).map((v,i)=>v-m.frames[i]);
 const counts={};
 for(const e of events)if(['Layout','Paint','UpdateLayoutTree','RunTask'].includes(e.name)&&(e.name!=='RunTask'||e.dur>=50000))counts[e.name]=(counts[e.name]||0)+1;
 const callbacks=events.filter(e=>e.args?.data?.functionName==='updateDragFrame');
 const syncStyles=events.filter(e=>e.name==='UpdateLayoutTree'&&callbacks.some(f=>e.ts>=f.ts&&e.ts<f.ts+f.dur)).length;
 const result={name,syncStyles,longTasks:m.longTasks,feedback:m.feedback,moves:m.moves,frameP95:pct(frames),maxFrame:Math.max(...frames),lagP95:pct(m.lag),reorders:m.reorders,contentChanges:m.contentChanges,counts,during,requests,saved};
 metrics.push(result);console.log(result);
 await writeFile(out+'/metrics.json',JSON.stringify(metrics,null,2));
 }finally{await p.close();await rename(await video.path(),out+'/'+name+'.webm');await site.close()}
}
try{
 if(!process.argv.includes('--drag'))for(const [w,h] of [[1440,900],[390,844],[740,360]])await run(w,h,1,true);
 if(!process.argv.includes('--pk'))for(const [w,h,r] of [[1440,900,1],[390,844,1],[390,844,4]])await run(w,h,r,false);
}finally{await browser.close()}
