import {withLocalApp} from '../task40/browser-local.mjs';
import {randomBytes,randomUUID} from 'node:crypto';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
assert(process.env.TASK68_DS,'Set TASK68_DS to the paired DS source directory');
const ds=resolve(process.env.TASK68_DS);
const requireDS=createRequire(resolve(ds,'package.json'));
const {build}=requireDS('esbuild');
const {Miniflare,convertV4MiniflareOptions}=requireDS('miniflare');
const {applyFixtureMigrations}=await import(pathToFileURL(resolve(ds,'scripts/db/task27/schema.mjs')));
const target='http://127.0.0.1:8380',issuer='http://127.0.0.1:8381',client='storage-test',secret=randomBytes(32).toString('base64url');
const bundle=await build({stdin:{resolveDir:ds,loader:'ts',contents:'import {onRequest} from "./functions/api/[[path]].ts"; export default {fetch(request,env){return onRequest({request,env})}}'},platform:'neutral',format:'esm',bundle:true,write:false,mainFields:['module','main']});
const mf=new Miniflare(convertV4MiniflareOptions({modules:true,script:bundle.outputFiles[0].text,compatibilityDate:'2026-11-18',d1Databases:{DB:randomUUID()},bindings:{
 DS_ENV:'local',DS_AERIS_SSO_ENABLED:'true',DS_AUTH_ORIGIN:target,AERIS_ISSUER:issuer,AERIS_CLIENT_ID:client,AERIS_CLIENT_SECRET:randomBytes(32).toString('base64url'),DS_SHARED_WALLET_ENABLED:'true',DS_SHARED_WALLET_SECRET:secret,DS_WALLET_CHARGING_ENABLED:'true'},outboundService(){throw Error('external blocked')}}));
const browser=await chromium.launch({channel:'msedge'});
try{
 const remote=await mf.getD1Database('DB');
 await applyFixtureMigrations(remote,'0092_ds_wallet_failed_call_decisions.sql');
 await remote.prepare("INSERT INTO users(id,status) VALUES('owner','active'),('staff','active')").run();
 await remote.prepare("INSERT INTO aeris_identities VALUES(?,?,'owner')").bind(issuer,'t40base').run();
 await remote.prepare("INSERT INTO ds_wallet_postings(id,user_id,kind,debit_account,credit_account,amount_micros,evidence_digest,created_at,operation_key,business_ref,actor_id,reason,gift_micros) VALUES('seed','owner','adjustment','wallet_adjustments','prepaid_liability',100000000,lower(hex(randomblob(32))),?,'seed','seed','staff','synthetic',0)").bind(Date.now()).run();
 await remote.prepare("INSERT INTO ds_wallet_postings(id,user_id,kind,debit_account,credit_account,amount_micros,evidence_digest,created_at,operation_key,business_ref,actor_id,reason,gift_micros) VALUES('gift','owner','adjustment','wallet_adjustments','prepaid_liability',5000000,lower(hex(randomblob(32))),?,'gift','gift','staff','synthetic',5000000)").bind(Date.now()).run();
 await applyFixtureMigrations(remote);
 await withLocalApp(async({env,db,password,after,errors})=>{
  Object.assign(env,{TASK72_STORAGE:'1',TASK72_BILLING:'1',AERIS_DS_SSO_ENABLED:'true',AERIS_DS_SSO_ISSUER:issuer,AERIS_DS_SSO_ORIGIN:target,AERIS_DS_SSO_CLIENT_ID:client,DS_SHARED_WALLET_ENABLED:'true',DS_SHARED_WALLET_SECRET:secret});
  await db.exec("UPDATE task71_control SET enabled=1; DELETE FROM task13_user_entitlement_overrides WHERE user_id='t40base'; INSERT INTO task71_remote VALUES('test','t40base','library',10500000000,'stored',1)");
  let down=false;
  const orig=globalThis.fetch;
  globalThis.fetch=(url,init)=>{
    if(String(url)===target+'/api/internal/aeris-wallet/v1')return down?new Response(null,{status:503}):mf.dispatchFetch(url,init);
    assert.equal(new URL(url.url||url).origin,after);
    return orig(url,init);
  };
  try{
   const page=await browser.newPage({viewport:{width:390,height:880},colorScheme:'dark',isMobile:true,hasTouch:true,serviceWorkers:'block',locale:'en'});
   page.setDefaultTimeout(25000);page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>new URL(r.request().url()).origin===after?r.continue():r.abort());
   await page.addLocatorHandler(page.locator('#siteMessageCloseBtn'),()=>page.click('#siteMessageCloseBtn'));
   await page.goto(after+'/login');await page.fill('#usernameInput','t40base');await page.fill('#secretInput',password);await page.click('#loginSubmitBtn');
   await page.locator('#dashboardGreeting').filter({hasText:'t40base'}).waitFor();

   page.on('response',r=>{if(r.url().includes('/api/account/wallet')) console.log(new URL(r.url()).pathname,r.status());});
   await page.goto(after+'/account#wallet');
   const panel=page.locator('#accountPanelWallet');
   await panel.locator('.wallet-amounts').waitFor();

   assert.match(await panel.innerText(),/105\.00/);
   assert.match(await panel.innerText(),/100\.00/);
   assert.match(await panel.innerText(),/5\.00/);
   assert.match(await panel.locator('a').first().getAttribute('href'),/^https:\/\/ds\.thewyj\.uk\/wallet/);
   assert(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
   await panel.screenshot({path:'.wrangler/wallet-mobile.png'});
   const bill=panel.locator('details.account-group');
   await bill.locator('summary').click();
   await bill.getByText(/暂无资源账单|No resource bills|明細はありません/).waitFor();
   await bill.locator('summary').click();
   await panel.locator('[name=limit]').fill('12.345678');
   await panel.locator('[name=automatic]').uncheck();
   await panel.locator('button[type=submit]').click();
   await page.waitForFunction(()=>document.querySelector('#accountPanelWallet [role=status]')?.textContent.length>0);
   assert.equal(await db.prepare("select limit_micros from task69_policy where subject='t40base'").first('limit_micros'),12345678);
   await panel.locator('[data-wallet-filter=refund]').click();
   await panel.locator('.wallet-amounts').waitFor();
   await page.setViewportSize({width:1366,height:900});await page.emulateMedia({colorScheme:'light'});
   await page.click('#accountTabMembership');await page.click('#accountPanelMembership [data-wallet-link]');
   await panel.locator('.wallet-amounts').waitFor();
   await panel.screenshot({path:'.wrangler/wallet-desktop.png'});
   for(const lang of ['ja','en']){
     const done=page.waitForResponse(r=>r.url().endsWith('/api/account/display-language')&&r.request().method()==='POST');
     await page.locator('#sidebarLanguage select').evaluate((s,v)=>{s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}));},lang);
     assert.equal((await done).status(),200);
     await panel.getByText(lang==='ja'?'利用可能額':'Available',{exact:true}).waitFor();
     assert.equal(await panel.locator('[name=limit]').inputValue(),'12.345678');
   }
   await page.click('#accountMenu > summary');await page.click('#walletMenuBtn');
   await panel.locator('.wallet-amounts').waitFor();
   down=true;await panel.locator('.action-row button').first().click();
   await panel.locator('[role=alert]').waitFor();
   assert.equal(await panel.locator('.wallet-amounts').count(),0);
   down=false;await panel.locator('.action-row button').first().click();
   await panel.locator('.wallet-amounts').waitFor();
   assert.deepEqual(errors,[]);
   console.log('PASS scoped signed balance, origin, policy, DS recharge, offline recovery');
  }finally{globalThis.fetch=orig;}
 },{compareBaseline:false});
}finally{await browser.close();await mf.dispose();}
