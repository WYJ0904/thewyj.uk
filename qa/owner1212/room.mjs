import {fixture} from '../task38/fixture.mjs';
import {chromium} from 'playwright';
import {Miniflare} from 'miniflare';
import {readFile, mkdir} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const before=process.argv.includes('--before');
const out='.wrangler/owner/'+(before?'before':'after');
await mkdir(out,{recursive:true});
const rewrite=new Miniflare({modules:true,cf:false,compatibilityDate:'2025-01-01',
  script:(await readFile('functions/_lib/share-page.mjs','utf8'))+
  'export default {async fetch(req){return shareResponse(new Response(await req.text(),{headers:{"content-type":"text/html"}}),new URL(req.url).pathname)}}'});
let old=false;
const site=await fixture({async staticAsset(url,file,res,types,csp){
  const headers={'Content-Type':types[file.slice(file.lastIndexOf('.'))]||'application/octet-stream','Content-Security-Policy':csp,'Cache-Control':'no-store'};
  if(old){
    const body=execFileSync('git',['show','3bb7ebf3:'+file],{maxBuffer:1e7,windowsHide:true});
    res.writeHead(200,headers).end(body);return true;
  }
  if(url.pathname.startsWith('/share/room/')){
    const response=await rewrite.dispatchFetch(url.href,{method:'POST',body:await readFile('index.html')});
    res.writeHead(200,headers).end(await response.text());return true;
  }
}});
const browser=await chromium.launch({channel:'chrome'});
const page=async width=>{
  const p=await browser.newPage({viewport:{width,height:844},hasTouch:width<600});
  p.setDefaultTimeout(13000);
  return p;
};
const shot=(p,name)=>p.screenshot({path:out+'/'+name+'.png'});
async function decode(p){
  await p.locator('#roomQr summary').click();
  const src=await p.locator('#roomQr img').getAttribute('src');
  const decoded=execFileSync(process.env.PYTHON||'py',['-c','import sys,io;sys.path.insert(0,".wrangler/decoder");import zxingcpp;from PIL import Image;sys.stdout.write(zxingcpp.read_barcode(Image.open(io.BytesIO(sys.stdin.buffer.read()))).text)'],
    {input:Buffer.from(src.split(',')[1],'base64'),encoding:'utf8',windowsHide:true});
  assert(decoded===await p.inputValue('#roomInviteLink') && decoded.includes('#invite='));
  console.log('QR matches invite',decoded.length);
  return decoded;
}
async function open(link,history){
  const p=await page(390);
  if(history){
    old=history==='old';
    await p.goto(site.origin+'/login');
    await p.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:45000});
    console.log(history,await p.evaluate(()=>[navigator.serviceWorker.controller.scriptURL,(document.querySelector('script[type=module]')||{}).src]));
    old=false;
  }
  const assets=[];
  p.on('response',r=>{const path=new URL(r.url()).pathname;if(/\.(css|js)$/.test(path)) assets.push([path,r.status(),r.headers()['content-type']])});
  await p.goto(link).catch(()=>{throw Error('navigation failed')});
  console.log(history||'fresh',assets.length,assets.filter(a=>a[1]!==200).slice(0,10));
  if(before && history==='old'){
    await shot(p,'room-stale');
    assert(assets.some(([path,status])=>path==='/share-entry.js'&&status===503));
    assert.equal(assets.filter(([path,status])=>path.endsWith('.css')&&status===503).length,6);
    return;
  }
  await p.locator('#joinRoomAuthor').waitFor();
  assert(!new URL(p.url()).hash);
  assert.equal(assets.filter(([path,status,type])=>path.endsWith('.css')&&status===200&&type.includes('text/css')).length,6);
  assert(assets.some(([path,status,type])=>path==='/share-entry.js'&&status===200&&type.includes('javascript')));
  if(history || before)await shot(p,'room-'+(history||'fresh'));
  await p.fill('#joinRoomAuthor','Guest');
  await p.click('#openRoomBtn');
  return p;
}
try{
  const owner=await page(1440);
  await owner.goto(site.origin+'/login');
  await owner.fill('#usernameInput','roomhost38');
  await owner.fill('#secretInput',site.password);
  await owner.click('#loginSubmitBtn');
  await owner.waitForFunction(()=>document.querySelector('#accountBadge')?.textContent.includes('roomhost38'));
  await owner.goto(site.origin+'/tools/temporary-room');
  await owner.fill('#roomAuthor','Owner');
  await owner.check('#roomSecure');
  await owner.click('#createTempBtn');
  await owner.click('#roomInviteBtn');
  await owner.evaluate(()=>{navigator.clipboard.writeText=async text=>{window.testClipboard=text}});
  await owner.click('#copyRoomLinkBtn');
  const copied=await owner.evaluate(()=>window.testClipboard);
  const link=await decode(owner);
  assert(copied===link);
  await owner.evaluate(()=>delete window.testClipboard);
  await owner.click('#closeRoomInfoBtn');
  const peer=await open(link,false);
  await peer.locator('#roomChat[open]').waitFor();
  const stale=await open(link,'old');
  if(!before){
    await stale.locator('#roomChat[open]').waitFor();
    const current=await open(link,'current');
    await current.locator('#roomChat[open]').waitFor();
    for(const p of [owner,stale])await p.waitForFunction(()=>document.querySelector('#roomInfoBtn span').textContent==='4');
    for(const [sender,receiver,text] of [[owner,stale,'Synthetic owner'],[stale,owner,'Synthetic guest']]){
      await sender.fill('#roomMessage',text);
      await sender.click('#postRoomBtn');
      await receiver.locator('#roomMessages .chat-content').filter({hasText:text}).first().waitFor({timeout:35000});
    }
    await stale.reload();
    await stale.click('#openRoomBtn');
    await stale.locator('#roomMessages .chat-content').filter({hasText:'Synthetic guest'}).waitFor();
    await stale.locator('#roomChat[open]').waitFor();
    const image=await owner.evaluate(()=>document.createElement('canvas').toDataURL().split(',')[1]);
    for(const [sender,receiver,file] of [
      [owner,stale,{name:'sample.png',mimeType:'image/png',buffer:Buffer.from(image,'base64')}],
      [stale,owner,{name:'sample.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.7\\nfixture\\n%%EOF')}]
    ]){
      await sender.setInputFiles('#roomFiles',file);
      await sender.click('#roomSubmitFiles');
      await receiver.locator('[data-open-file]').filter({hasText:file.name}).first().click({timeout:35000});
      const [download]=await Promise.all([receiver.waitForEvent('download'),receiver.click('#roomSave:enabled')]);
      assert((await readFile(await download.path())).equals(file.buffer));
      await receiver.click('#roomExitMedia');
    }
    console.log('PASS bidirectional text, refresh, image and document bytes');
    await owner.click('#roomInviteBtn');
    await owner.click('#revokeRoomBtn');
    await owner.click('#confirmRoomActionBtn');
    await owner.locator('#newRoomInviteBtn').waitFor();
    const denied=async url=>{
      const p=await open(url,false);
      await p.waitForFunction(()=>document.querySelector('#roomSetupStatus')?.textContent && !document.querySelector('#openRoomBtn').disabled);
      assert(!await p.locator('#roomChat[open]').count());
      console.log('denied',await p.locator('#roomSetupStatus').textContent());
    };
    await denied(link);
    await owner.click('#newRoomInviteBtn');
    const renewed=await decode(owner);
    await site.db.prepare("UPDATE task38_rooms SET expires_at=?1 WHERE id=?2").bind(new Date(Date.now()-1000).toISOString(),new URL(renewed).pathname.split('/').pop()).run();
    await denied(renewed);
  }
}finally{await browser.close();await site.close();await rewrite.dispose()}
