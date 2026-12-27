import {chromium} from 'playwright';
import {liveFixture} from './live-fixture.mjs';
import assert from 'node:assert/strict';

const site=await liveFixture(true,true,undefined,process.argv.includes('--split'));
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
    window.closedCodes=[];
    const NativeWS=WebSocket;
    window.WebSocket=class extends NativeWS{constructor(...args){super(...args);this.oncloseCapture=e=>closedCodes.push(e.code);this.addEventListener('close',this.oncloseCapture);}};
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
  // Exercise all three senders concurrently, without moving any test text
  // through a site clipboard service or exposing a partial value in the UI.
  const clients=[a,b,c];
  await Promise.all(clients.map(async(p,i)=>{
    await p.fill('#roomMessage',String(i).repeat(102400));
    await p.click('#postRoomBtn');
  }));
  for(const p of clients)await p.waitForFunction(()=>{
    const articles=[...document.querySelectorAll('#roomMessages [data-status=saved] .chat-content')];
    return ['0','1','2'].every(ch=>articles.filter(a=>a.textContent===ch.repeat(102400)).length===1);
  }).catch(async e=>{
    for(const q of clients)console.log(await q.evaluate(()=>({
      closedCodes,open:document.querySelector('#roomChat').open,
      deliveries:[...document.querySelectorAll('#roomMessages article')].map(m=>[m.dataset.status,m.querySelector('.chat-content').textContent.length]),
      peersCreated,
    })));
    throw e;
  });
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
  // Cut the guest socket after the first authenticated part. The host
  // never renders the prefix, and buffered input cannot cross the next epoch.
  await b.evaluate(()=>{
    const send=WebSocket.prototype.send;
    WebSocket.prototype.send=function(data){
      send.call(this,data);
      if(typeof data==='string' && data.startsWith('{') && JSON.parse(data).kind==='clip'){
        WebSocket.prototype.send=send;
        this.close(4000);
      }
    };
  });
  await b.fill('#roomMessage','x'.repeat(102400));
  await b.click('#postRoomBtn');
  await b.waitForSelector('#roomMessages article[data-status=failed]');
  await a.waitForFunction(()=>document.querySelector('#postRoomBtn').disabled);
  assert.equal(await a.locator('#roomMessages article').count(),0);
  // Removal previously revoked the invitation, so an unadmitted device
  // cannot automatically rejoin. Create a fresh invitation for the wake check.
  await a.click('#roomInviteBtn');
  await a.click('#newRoomInviteBtn');
  await a.waitForFunction(()=>document.querySelector('#roomInviteLink').value.includes('#invite='));
  const d=await join(await a.inputValue('#roomInviteLink'),'guest4');
  await a.click('#closeRoomInfoBtn');
  assert.equal(await d.locator('#roomMessages article').count(),0);
  await send(a,'after-wake');
  await a.reload();
  await d.waitForSelector('#roomChat[open]',{state:'hidden'});
  assert.deepEqual(errors,[]);
  assert.equal(site.writes(),0);
  console.log('PASS 100 KiB concurrent delivery, byte ceiling, interrupted transfer, late join, removal, clear, host reload and zero server writes');
}finally{await browser.close();await site.close()}
