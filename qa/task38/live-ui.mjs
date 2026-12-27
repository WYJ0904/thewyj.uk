import {chromium} from 'playwright';
import {liveFixture} from './live-fixture.mjs';
import assert from 'node:assert/strict';

const site=await liveFixture(true);
const browser=await chromium.launch({channel:'chrome',args:['--ignore-certificate-errors']});
const errors=[];
async function page(owner=false) {
  const ctx=await browser.newContext({viewport:{width:390,height:844},ignoreHTTPSErrors:true});
  if(owner)await ctx.addCookies([{name:site.cookie.split('=')[0],value:site.cookie.split('=')[1],url:site.origin,secure:true}]);
  const p=await ctx.newPage();
  p.setDefaultTimeout(10000);
  p.on('pageerror',e=>errors.push(e.name));
  await p.goto(site.origin+'/probe');
  await p.evaluate(async owner=>{
    window.peersCreated=0;
    const Native=RTCPeerConnection;
    window.RTCPeerConnection=class extends Native {constructor(...args){super(...args);window.peersCreated++}};
    for (const name of ['styles','design-system','spatial-experience','workspace-experience']) {
      const node=document.createElement('link');
      node.rel='stylesheet';node.href='/'+name+'.css';document.head.append(node);
    }
    const {mountTemporaryRoom}=await import('/js/tools/room.js');
    const root=document.createElement('div');
    root.id='roomWorkspace';document.body.append(root);
    async function api(path,body){
      const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
      const data=await r.json();
      if(!r.ok)throw Object.assign(new Error(data.code),{code:data.code,status:r.status});
      return data;
    }
    const bridge={trial:owner,api,publicApi:api,isAuthenticated:()=>false,accountId:()=>'',formatDate:d=>d,
      copyText:async text=>{window.copied=text;return true;}};
    window.mount=mountTemporaryRoom({root,bridge,clipboard:true});
  },owner);
  return p;
}
async function send(p,text) {
  await p.fill('#roomMessage',text);
  await p.click('#postRoomBtn');
  await p.locator('#roomMessages article[data-status=saved]').filter({hasText:text.trim()}).first().waitFor();
}
async function join(link,name) {
  const p=await page();
  await p.fill('#roomId',link);
  await p.fill('#joinRoomAuthor',name);
  await p.click('#openRoomBtn');
  await p.waitForSelector('#roomChat[open]');
  return p;
}
try {
  const a=await page(true);
  await a.check('#roomPrivate');
  await a.click('#createTempBtn');
  await a.waitForSelector('#roomChat[open]');
  await a.click('#roomInviteBtn');
  const link=await a.locator('#roomInviteLink').inputValue();
  await a.click('#closeRoomInfoBtn');
  const b=await join(link,'guest2');
  await send(a,'  clipboard-1  ');
  await b.click('[data-copy-text]');
  await b.waitForFunction(()=>window.copied==='  clipboard-1  ');
  const clip='  '+'你🙂'.repeat(14628)+'  ';
  assert.equal(Buffer.byteLength(clip),102400);
  await a.fill('#roomMessage',clip);
  assert.equal(await a.locator('#roomMessage').evaluate(e=>new TextEncoder().encode(e.value).length),102400);
  await a.click('#postRoomBtn');
  await b.waitForFunction(()=>document.querySelectorAll('#roomMessages [data-copy-text]').length===2);
  await b.locator('#roomMessages [data-copy-text]').last().click();
  assert.ok(await b.evaluate(text=>window.copied===text,clip));
  await b.fill('#roomMessage','你'.repeat(34134));
  await b.click('#postRoomBtn');
  assert.ok(await b.locator('#roomMessage').inputValue());
  assert.equal(await a.locator('#roomMessages article').count(),2);
  await b.fill('#roomMessage','');
  const c=await join(link,'guest3');
  assert.equal(await c.locator('#roomMessages article').count(),0);
  await send(c,'participant-3');
  await b.locator('#roomMessages article').filter({hasText:'participant-3'}).waitFor();
  for(const p of [a,b,c])assert.equal(await p.evaluate(()=>window.peersCreated),0);
  await a.click('#roomInfoBtn');
  await a.locator('.chat-person').filter({hasText:'guest3'}).locator('[data-room-remove]').click();
  await a.click('#confirmRoomActionBtn');
  await c.waitForSelector('#roomChat[open]',{state:'hidden'});
  await a.click('#closeRoomInfoBtn');
  await send(b,'after-removal');
  await a.locator('#roomMessages article').filter({hasText:'after-removal'}).waitFor();
  await a.click('#roomInfoBtn');
  await a.click('#clearRoomBtn');
  await a.click('#confirmRoomActionBtn');
  await b.waitForFunction(()=>!document.querySelector('#roomMessages article'));
  await a.click('#closeRoomInfoBtn');
  for(const p of [a,b]) {
    assert.equal(await p.evaluate(()=>document.querySelector('#roomChat').scrollWidth<=document.querySelector('#roomChat').clientWidth+1),true);
    await p.evaluate(()=>{window.dispatchEvent(new PageTransitionEvent('pageshow'));document.dispatchEvent(new Event('visibilitychange'));});
  }
  await send(a,'after-wake');
  await a.reload();
  await b.waitForSelector('#roomChat[open]',{state:'hidden'});
  assert.deepEqual(errors,[]);
  console.log('PASS mobile-sized UI, clipboard whitespace, 3 members, no history, removal, clear, simulated wake, host reload');
}finally{await browser.close();await site.close()}
