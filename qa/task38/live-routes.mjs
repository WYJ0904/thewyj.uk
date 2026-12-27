import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {liveFixture} from './live-fixture.mjs';
const browser=await chromium.launch({channel:'chrome'});
const site=await liveFixture(true);
const errors=[];
const paths=[];
const strict=process.argv.includes('--strict');
async function page(){
  const ctx=await browser.newContext({ignoreHTTPSErrors:true,serviceWorkers:'block',viewport:{width:412,height:866}});
  const p=await ctx.newPage();
  p.setDefaultTimeout(12000);
  p.on('pageerror',e=>errors.push(e.name));
  p.on('request',req=>{
    const {pathname}=new URL(req.url());
    if(pathname.startsWith('/api/temporary/room')) paths.push(pathname);
    if(req.url().includes('#invite=')||req.postData()?.includes('live-route-marker')) errors.push('leak');
  });
  return p;
}
try{
  const a=await page();
  await a.goto(site.origin+'/trial');
  await a.locator('[data-label=chat]').click();
  await a.check(strict?'#roomStrict':'#roomPrivate');
  assert.ok(await a.isDisabled(strict?'#roomPrivate':'#roomStrict'));
  const password=crypto.randomUUID();
  await a.fill('#tempPassword',password);
  await a.click('#createTempBtn');
  await a.click('#roomInviteBtn');
  const invite=await a.locator('#roomInviteLink').inputValue();
  await a.click('#closeRoomInfoBtn');
  const b=await page();
  await b.goto(invite);
  await b.waitForSelector('#openRoomBtn');
  assert.ok(!new URL(b.url()).hash);
  if(strict){
    await b.click('#openRoomBtn');
    assert.equal(await b.locator('#roomChat[open]').count(),0);
    await b.check('#joinStrict');
    assert.ok(await b.isDisabled('#joinPrivate'));
  }
  const denied=b.waitForResponse(r=>new URL(r.url()).pathname==='/api/temporary/room/live'&&r.status()===403);
  await b.fill('#roomPassword','wrong-fixture');
  await b.click('#openRoomBtn');
  const denial=await (await denied).json();
  assert.equal(denial.code,'share_password_invalid');
  assert.equal(new URL(b.url()).hash,'');
  assert.equal(await b.locator('#roomChat[open]').count(),0);
  await b.fill('#roomPassword',password);
  await b.click('#openRoomBtn');
  await b.waitForSelector('#roomChat[open]');
  await a.fill('#roomMessage','live-route-marker');
  await a.click('#postRoomBtn');
  await b.locator('#roomMessages article').filter({hasText:'live-route-marker'}).waitFor();
  assert.ok(paths.length>=2 && paths.every(p=>p==='/api/temporary/room/live'));
  await a.click('#roomBackBtn');
  await b.waitForSelector('#roomChat[open]',{state:'hidden'});
  for(const p of [a,b])await p.waitForFunction(async()=>{
    const store=await import('/js/tools/room-store.js?release=20261221-aeris-v70-accounts');
    return !(await store.recentRooms('guest')).length;
  });
  assert.deepEqual(errors,[]);
  console.log('PASS actual trial and invitation entry, fragment stripped, delivery',strict?'strict':'private relay');
} catch(e) {
  console.error('Route status',errors,paths.length);
  throw e;
} finally {await browser.close();await site.close()}
