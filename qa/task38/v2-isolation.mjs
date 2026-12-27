import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {liveFixture} from './live-fixture.mjs';

const site=await liveFixture(true);
const browser=await chromium.launch({channel:'chrome'});
const errors=[],mutations=[];
let checking=false;
const tables=['task13_user_memberships','task13_payment_orders','task22_upload_files','task22_share_files','task36_clipboard_items','task36_clipboard_receipts','task14_shares','task38_rooms','task38_files','task38_messages'];
async function snapshot(){
  const counts={};
  for(const t of tables)counts[t]=(await site.db.prepare('SELECT count(*) AS n FROM '+t).first()).n;
  counts.objects=(await site.bucket.list()).objects.length;
  return counts;
}
async function device(loggedIn) {
  const ctx=await browser.newContext({ignoreHTTPSErrors:true,serviceWorkers:'block'});
  const p=await ctx.newPage();
  p.on('websocket',ws=>{
    if(new URL(ws.url()).pathname!=='/api/temporary/room/live')return;
    ws.on('framesent',({payload})=>{
      if(typeof payload!=='string'||(payload.startsWith('{') &&
          ['data','clip','control'].includes(JSON.parse(payload).kind)))errors.push('unexpected relay');
    });
  });
  p.setDefaultTimeout(14000);
  p.on('response',r=>{
    const path=new URL(r.url()).pathname;
    if(path.startsWith('/api/') && r.status()>=500){
      errors.push(path.split('/')[2]+':'+r.status());
      r.json().then(data=>console.log('fixture error',path.split('/')[2],data.code)).catch(()=>{});
    }
  });
  p.on('pageerror',e=>errors.push(e.name));
  p.on('request',r=>{
    const url=new URL(r.url());
    if(checking && r.method()!=='GET' && /^\/api\/(clipboard|transfer|recharge|membership|payment)(\/|$)/.test(url.pathname))mutations.push(url.pathname.split('/')[2]);
    if(r.postData()?.includes('live-clipboard-fixture'))errors.push('clear body');
  });
  if(loggedIn) {
    await p.goto(site.origin+'/probe');
    await p.evaluate(t=>localStorage.setItem('wyjAccountSession',t),site.token);
  }
  return p;
}
try {
  // Task18 requires exactly one active site owner. This local sentinel has
  // neither a usable password nor a session and never authorizes our member.
  await site.db.prepare("INSERT INTO task12_users(id,username,username_normalized,password_hash,password_scheme,password_iterations,role,registered_at,created_at,updated_at) VALUES(?1,?1,?1,'','reset_required',0,'super_admin',?2,?2,?2)").bind('fixture-v2-site-owner',new Date().toISOString()).run();
  const a=await device(true);
  const b=await device(false);
  await a.goto(site.origin+'/recharge');
  await a.waitForSelector('#membershipModal:not(.hidden)').catch(async e=>{
    console.log('route',new URL(a.url()).pathname,errors,await a.evaluate(()=>({stored:!!localStorage.getItem('wyjAccountSession'),login:!document.querySelector('#loginForm')?.classList.contains('hidden')})));
    throw e;
  });
  await a.waitForFunction(()=>document.querySelector('#membershipPlanList')?.children.length>0);
  await a.goto(site.origin+'/clipboard');
  await a.fill('#clipboardComposerInput','ordinary cloud fixture');
  await a.click('#clipboardSendBtn');
  await a.waitForSelector('[data-clip-id]');
  await a.goto(site.origin+'/transfer');
  await a.waitForSelector('#transferDropZone');
  await a.setInputFiles('#transferFileInput',{name:'ordinary.txt',mimeType:'text/plain',buffer:Buffer.from('ordinary file fixture')});
  await a.waitForFunction(()=>document.querySelector('#transferCompleteBtn')?.disabled===false);
  const before=await snapshot();
  assert.ok(before.task13_user_memberships && before.task36_clipboard_items && before.task22_upload_files);
  assert.equal(before.task13_payment_orders,0);
  checking=true;
  await a.goto(site.origin+'/tools/temporary-clipboard');
  await a.fill('#roomAuthor','local');
  await a.click('#createTempBtn');
  await a.click('#roomInviteBtn');
  const link=await a.inputValue('#roomInviteLink');
  await a.click('#closeRoomInfoBtn');
  await b.goto(link);
  await b.click('#openRoomBtn');
  await b.waitForSelector('#roomChat[open]');
  for(const p of [a,b]) await p.waitForFunction(()=>
    ['自动 · 当前直连','Auto · Direct','自動・直接接続'].includes(document.querySelector('#roomSyncStatus')?.textContent));
  const text='live-clipboard-fixture'.padEnd(102400,'x');
  await a.fill('#roomMessage',text);
  await a.click('#postRoomBtn');
  await b.waitForSelector('#roomMessages [data-copy-text]');
  assert.ok(await b.evaluate(value=>document.querySelector('#roomMessages .chat-content').textContent===value,text));
  await a.waitForSelector('#roomMessages [data-status="saved"]');
  await a.click('#roomBackBtn');
  await b.waitForSelector('#roomChat[open]',{state:'hidden'});
  assert.deepEqual(await snapshot(),before);
  assert.deepEqual(mutations,[]);
  checking=false;
  await a.goto(site.origin+'/clipboard');
  await a.waitForSelector('[data-clip-id]');
  assert.deepEqual(errors,[]);
  console.log('PASS account plans, cloud clipboard, ordinary upload, 100 KiB direct clipboard and cross-product isolation');
} finally {await browser.close();await site.close();}
