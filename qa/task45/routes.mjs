// Read-only source of coverage gaps in the synthetic local fixture. No Production URL or user content.
import { chromium } from 'playwright';
import { mkdir,writeFile } from 'node:fs/promises';
import { withLocalApp } from '../task40/browser-local.mjs';
import { CATALOG_TOOLS } from '../../js/tools/catalog.js';
const dir='.wrangler/task45/routes';
await mkdir(dir,{recursive:true});
const guest=[
  ['/','#guestHomeLauncher'],['/trial','#trialPage'],['/login','#authPanel'],['/register','#registerForm'],
  ['/changelog','#changelogPage'],['/changelog?view=android','#changelogPage'],['/changelog?view=roadmap','#changelogPage'],
  ['/download','#downloadPage'],['/status','#statusPage'],['/transfer','#transferPage'],
];
const privateViews=[
  ['/','#authHomeLauncher'],['/select','#authHomeLauncher'],['/account','#accountModal'],['/recharge','#membershipModal'],
  ['/language','#projectPicker'],['/language/english','#workspace'],['/language/japanese','#workspace'],
  ['/finance','#financePage'],['/clipboard','#clipboardPage'],['/transfer','#transferPage'],['/tools/workflows','#workflowListView'],
  ['/admin','#adminPanel'],['/tools','#toolCatalog'],
];
const results=[];
const exceptions=[];
function inspect(selector) {
  const root=document.querySelector(selector);
  const rect=el=>el.getBoundingClientRect();
  const missing=[];
  let localized=0;
  const visible=el=>el.getClientRects().length && getComputedStyle(el).visibility!=='hidden';
  for(const el of [root,...root.querySelectorAll('*')]){
    if(!visible(el)||el.matches('svg *,style,script,textarea,[contenteditable=true]'))continue;
    const values=[...el.childNodes].filter(x=>x.nodeType===Node.TEXT_NODE).map(x=>x.data.trim());
    for(const attr of ['aria-label','title','placeholder','aria-description'])values.push(el.getAttribute(attr)||'');
    for(const text of values) {
      if(!text || !/\p{L}/u.test(text))continue;
      if(!/[\p{Script=Han}]/u.test(text)) {localized++;continue}
      if(missing.includes(text))continue;
      missing.push(text);
    }
  }
  return {path:location.pathname+location.search,lang:document.documentElement.lang,
    shown:visible(root), overflow:Math.max(0,document.documentElement.scrollWidth-document.documentElement.clientWidth),
    left:Math.round(rect(root).left),right:Math.round(rect(root).right),width:innerWidth,other:localized,han:missing};
}
await withLocalApp(async({after,password,errors})=>{
 const browser=await chromium.launch({channel:'msedge'});
 try{
  for(const lang of ['en','ja','zh-CN']){
   const ctx=await browser.newContext({viewport:{width:1440,height:960},locale:lang,serviceWorkers:'block'});
   const p=await ctx.newPage();
   p.setDefaultTimeout(6500);
   p.on('pageerror',e=>exceptions.push(e.message));
   await p.addLocatorHandler(p.locator('#siteMessageCloseBtn'),()=>p.click('#siteMessageCloseBtn'));
   async function probe(role,[path,selector],go=true){
     const row={role,requested:path,expected:lang};
     try{
       if(go)await p.goto(after+path,{waitUntil:'domcontentloaded'});
       await p.locator(selector).waitFor({state:'visible'});
       await p.locator('#entryScreen').waitFor({state:'detached'});
       await p.waitForFunction(language=>document.documentElement.lang===language,lang);
       await p.waitForTimeout(go?350:35);
       Object.assign(row,await p.evaluate(inspect,selector));
       if(row.path!==path || !row.shown)row.failure='route or surface mismatch';
     }catch(e){row.failure=e.message.split('\n')[0];}
     results.push(row);
     if(row.failure)console.log(lang,path,row.failure);
   }
   for(const route of guest)await probe('guest',route);
   await p.goto(after+'/login');
   await p.fill('#usernameInput','t40owner');
   await p.fill('#secretInput',password);
   await p.click('#loginSubmitBtn');
   await p.locator('#dashboardGreeting').filter({hasText:'t40owner'}).waitFor({timeout:20000});
   await p.locator('#sidebarLanguage select').waitFor();
   if(await p.locator('html').getAttribute('lang')!==lang){
     const posted=p.waitForResponse(r=>r.url().endsWith('/api/account/display-language')&&r.request().method()==='POST');
     await p.selectOption('#sidebarLanguage select',lang);
     if(!(await posted).ok())throw new Error('Account language save failed');
   }
   for(const route of privateViews) await probe('owner',route);
   for(const tool of CATALOG_TOOLS){
     if(tool.id==='file-transfer')continue;
     const path='/tools/'+tool.id;
     // Use the real catalog search and button. No submission of tool input.
     const input=p.locator('#toolSearchInput');
     await input.fill(tool.id);
     try{
       await p.locator('#toolCatalog [data-open-tool="'+tool.id+'"]').first().click({timeout:2500});
       await probe('tool',[path,'#toolWorkbenchBody'],false);
       await p.click('#closeToolWorkbenchBtn');
     }catch(e){
       results.push({role:'tool',expected:lang,requested:path,failure:e.message.split('\n')[0]});
       console.log(lang,path,e.message.split('\n')[0]);
       await p.goto(after+'/tools');
     }
   }
   console.log(lang,results.length,'samples');
   await ctx.close();
   await writeFile(dir+'/results.json',JSON.stringify({results,errors,exceptions},null,2));
  }
 }finally{
  await browser.close();
  await writeFile(dir+'/results.json',JSON.stringify({results,errors,exceptions},null,2));
 }
},{compareBaseline:false,requestEnv:(_,env)=>({...env,TASK16_CLOUD_READS_ENABLED:'true',TASK16_CLOUD_WRITES_ENABLED:'true',TASK21_NOTIFICATION_READS_ENABLED:'true'})});
console.log('Audit only',results.length,'surfaces',results.filter(x=>x.failure).length,'failed to inspect',exceptions.length,'exceptions');
if(results.some(r=>r.failure)||exceptions.length)process.exitCode=1;
