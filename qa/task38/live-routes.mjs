import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {liveFixture} from './live-fixture.mjs';
const browser=await chromium.launch({channel:'chrome'});
const site=await liveFixture(true);
const errors=[];
const paths=[];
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
  await a.check('#roomPrivate');
  await a.click('#createTempBtn');
  await a.click('#roomInviteBtn');
  const invite=await a.locator('#roomInviteLink').inputValue();
  await a.click('#closeRoomInfoBtn');
  const b=await page();
  await b.goto(invite);
  await b.waitForSelector('#openRoomBtn');
  assert.ok(!new URL(b.url()).hash);
  await b.click('#openRoomBtn');
  await b.waitForSelector('#roomChat[open]');
  await a.fill('#roomMessage','live-route-marker');
  await a.click('#postRoomBtn');
  await b.locator('#roomMessages article').filter({hasText:'live-route-marker'}).waitFor();
  assert.ok(paths.length>=2 && paths.every(p=>p==='/api/temporary/room/live'));
  assert.deepEqual(errors,[]);
  console.log('PASS actual trial and invitation entry, fragment stripped, delivery over private relay');
} catch(e) {
  console.error('Route status',errors,paths.length);
  throw e;
} finally {await browser.close();await site.close()}
