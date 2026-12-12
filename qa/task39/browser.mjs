import { sessionStorageKey } from '../../functions/_lib/task12-crypto.mjs';
import { chromium } from 'playwright';
import { Miniflare } from 'miniflare';
import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { hashTemporaryPassword, connectionCodeDigest } from '../../functions/_lib/task14-crypto.mjs';

const before = process.argv.includes('--before');
const folder = before ? '.wrangler/task39/base' : '.wrangler/pages-output';
const out = '.wrangler/task39/' + (before ? 'before' : 'after');
await mkdir(out,{recursive:true});
const config = JSON.parse(await readFile('wrangler.jsonc','utf8'));
const secret = crypto.randomUUID();
const mf = new Miniflare({
  modules:true, scriptPath: before ? folder+'.js' : '.wrangler/functions-build/index.js',
  compatibilityDate:config.compatibility_date, d1Databases:['WYJ_DB'],r2Buckets:['WYJ_STORAGE'],
  bindings:{...config.env.preview.vars,WYJ_ENVIRONMENT:'development',D1_RATE_LIMIT_ENABLED:'false',
    WYJ_TASK14_TEMPORARY_SECRET:secret,WORKERS_AI_ENABLED:'false',EMAIL_SENDING_ENABLED:'false'},
  serviceBindings:{ASSETS:async request=>{
    const url=new URL(request.url);
    const path=url.pathname.includes('.') ? url.pathname : '/index.html';
    const mime={html:'text/html',js:'application/javascript',css:'text/css',png:'image/png',webmanifest:'application/manifest+json'};
    try {return new Response(await readFile(folder+path),{headers:{'Content-Type':mime[path.split('.').pop()]||'application/octet-stream'}});}
    catch {return new Response(null,{status:404});}
  }}
});
let browser;
try {
  await run();
} finally {
  await browser?.close();
  await mf.dispose();
}

async function run() {
  const base=(await mf.ready).origin;
  const db=await mf.getD1Database('WYJ_DB');
  for(const file of (await readdir('cloudflare/migrations')).filter(n=>/^\d{4}_.+\.sql$/.test(n)).sort())
    await db.exec((await readFile('cloudflare/migrations/'+file,'utf8')).replace(/\r?\n/g,' '));
  const now=new Date().toISOString(), expiry=new Date(Date.now()+3600000).toISOString();
  const password='demo 密码', code='654321';
  const sample='<script>window.unsafe=true</script>\n'+'https://example.org/'+'long'.repeat(80)+'\n';
  await db.prepare(`INSERT INTO task12_users(id,username,username_normalized,password_hash,password_scheme,password_iterations,role,registered_at,created_at,updated_at)
    VALUES('task39-fixture','task39-fixture','task39-fixture','','reset_required',0,'user',?1,?1,?1)`).bind(now).run();
  const routes={};
  for(const type of ['text','qr','clipboard']){
    const id=crypto.randomUUID();
    routes[type]='/share/'+type+'/'+(type==='clipboard'?code:id);
    await db.prepare(`INSERT INTO task14_shares(id,owner_user_id,share_type,kind,content_text,password_hash,
      connection_code_digest,created_at,updated_at,expires_at,max_views,destroy_after_read,state)
      VALUES(?1,'task39-fixture',?2,?2,?3,?4,?5,?6,?6,?7,100,?8,'active')`).bind(id,type,
      type==='text'?sample.repeat(20):'Aeris · 测试内容',type==='text'?await hashTemporaryPassword(password,secret):'',
      type==='clipboard'?await connectionCodeDigest(code,secret):'',now,expiry,Number(type==='clipboard')).run();
  }
  const fileId=crypto.randomUUID(), objectKey='temporary/v1/development/files/'+fileId;
  routes.file='/share/file/'+fileId;
  const bucket=await mf.getR2Bucket('WYJ_STORAGE');
  await bucket.put(objectKey,'file');
  await db.prepare(`INSERT INTO task14_shares(id,owner_user_id,share_type,kind,r2_object_key,file_name,mime_type,size_bytes,
    password_hash,created_at,updated_at,expires_at,max_downloads,state)
    VALUES(?1,'task39-fixture','file','file',?2,'temporary.txt','text/plain',4,?3,?4,?4,?5,3,'active')`)
    .bind(fileId,objectKey,await hashTemporaryPassword(password,secret),now,expiry).run();
  const guest_id='guest:'+crypto.randomUUID();
  async function api(path,body,method='POST',headers={}){
    const r=await fetch(base+path,{method,headers:{'X-Transfer-Guest-Id':guest_id,'Content-Type':'application/json',...headers},
      body:Buffer.isBuffer(body)?body:JSON.stringify(body)});
    const result=await r.json();
    assert.ok(r.ok,JSON.stringify([path,r.status,result.code,result.error]));
    return result;
  }
  const root='/api/transfer/uploads';
  const bytes=Buffer.from('Aeris · 文件预览\n'+ 'example '.repeat(50));
  const {upload}=await api(root,{guest_id,password,minutes:60,max_downloads:10,total_bytes:bytes.length,file_count:1});
  const name='旅行计划与行程说明'.repeat(5)+'.txt';
  const {file}=await api(root+'/files',{guest_id,session_id:upload.id,file_id:crypto.randomUUID(),relative_path:name,file_name:name,mime_type:'text/plain',size_bytes:bytes.length});
  await api(root+'/'+upload.id+'/files/'+file.file_id+'/parts/1',bytes,'PUT',{'X-Part-Sha256':createHash('sha256').update(bytes).digest('hex')});
  const {share}=await api(root+'/'+upload.id+'/complete',{guest_id});
  routes.transfer='/transfer#share='+share.id;
  if (process.argv.includes('--locales')) {
    const {checkRecipients}=await import('../task45/recipients.mjs');
    browser=await chromium.launch({channel:'msedge',headless:true});
    return await checkRecipients({browser,base,db,routes,password,sample,name,bytes,share,now,expiry});
  }
  browser=await chromium.launch({channel:'chrome',headless:true});
  const context=await browser.newContext({locale:'zh-CN',viewport:{width:390,height:844},permissions:['clipboard-read','clipboard-write'],recordVideo:{dir:out,size:{width:768,height:844}}});
  const page=await context.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror',e=>console.log('PAGE ERROR',e.message));
  page.on('console',e=>{if(e.type()==='error') console.log('ERROR',e.text().slice(0,120))});
  const measurements={};
  const matrix=[];
  const widths=[320,360,390,412,768,1024,1280,1440,1920,2560];
  await page.addInitScript(()=>{
    window.times={};
    document.addEventListener('click',e=>{
      const key=e.target.id||(e.target.matches('[data-transfer-download]')?'download':e.target.closest('#shareViewerExtra')?'copy':e.target.tagName);
      window.times[key]=performance.now();
      const status=e.target.closest('#shareViewerExtra')?e.target:document.getElementById(key==='openShareBtn'?'shareViewerMessage':'transferMessage');
      if(!status)return;
      const observer=new MutationObserver(()=>{
        window.times[key+'Feedback']=performance.now()-window.times[key];
        observer.disconnect();
      });
      observer.observe(status,{childList:true,subtree:true,characterData:true});
    },true);
    new MutationObserver(()=>{
      for(const id of ['openShareBtn','shareViewerOutput','transferSharePasswordInput','transferShareFiles']){
        const el=document.getElementById(id);
        if(el?.getClientRects().length && (id!=='shareViewerOutput'||el.textContent) && (id!=='transferShareFiles'||el.children.length)) window.times[id+'Visible']??=performance.now();
      }
    }).observe(document,{subtree:true,attributes:true,childList:true});
  });
  async function measure(key){
    measurements[key]=await page.evaluate(()=>{const entries=[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')];
      return {times:window.times,requests:entries.length,bytes:entries.reduce((n,r)=>n+r.encodedBodySize,0),firstPaint:performance.getEntriesByName('first-contentful-paint')[0]?.startTime}});
    console.log(key, measurements[key]);
    await writeFile(out+'/metrics.json',JSON.stringify(measurements,null,2));
  }
  const shot=async key=>{
    await page.evaluate(()=>Promise.all(document.getAnimations().filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{}))));
    await page.screenshot({path:out+'/'+key+'.png',fullPage:true});
  };
  const requests=[];
  page.on('request',r=>requests.push(r.url()));
  const locked=await page.goto(base+routes.text);
  if(!before){
    assert.match(locked.headers()['cache-control'],/private.*no-store/);
    assert.match(locked.headers()['x-robots-tag'],/noindex/);
    assert.equal(locked.headers()['referrer-policy'],'no-referrer');
    assert.ok(!(await locked.text()).includes(routes.text.split('/').pop()));
    assert.ok(!requests.some(url=>url.includes('/api/')));
  }
  await page.waitForSelector('#openShareBtn');
  await shot('locked');
  await page.fill('#sharePasswordInput',password);
  await page.click('#openShareBtn');
  await page.waitForSelector('#shareViewerOutput');
  assert.equal(await page.textContent('#shareViewerOutput'),sample.repeat(20));
  assert.equal(await page.evaluate(()=>window.unsafe),undefined);
  await measure('text');
  await shot('text');
  if(!before){
    await page.click('#shareViewerExtra button');
    await page.waitForFunction(()=>document.querySelector('#shareViewerExtra button').textContent==='已复制');
    const copied=await page.evaluate(()=>navigator.clipboard.readText());
    assert.equal(copied,process.platform==='win32'?sample.repeat(20).replaceAll('\n','\r\n'):sample.repeat(20));
    await measure('copy');
    assert.ok(await page.evaluate(()=>{const el=document.querySelector('#shareViewerOutput');el.scrollTop=100;return el.scrollTop>0;}));
  }
  await page.goto(base+routes.transfer);
  await page.waitForSelector('#transferSharePasswordInput');
  await shot('password');
  if(!before){
    await page.fill('#transferSharePasswordInput','incorrect');
    await page.click('#transferPasswordSubmitBtn');
    await page.waitForSelector('#transferPasswordModalError');
    assert.ok(!(await page.content()).includes(name));
  }
  await page.fill('#transferSharePasswordInput',password);
  await page.click('#transferPasswordSubmitBtn');
  await page.waitForSelector('[data-transfer-download]');
  await measure('transfer');
  await shot('transfer');
  if(!before){
    await page.click('[data-transfer-preview]');
    await page.waitForSelector('#transferPreview pre');
    assert.equal(await page.textContent('#transferPreview pre'),bytes.toString());
    await shot('preview');
    const [download]=await Promise.all([page.waitForEvent('download'),page.click('[data-transfer-download]')]);
    assert.deepEqual(await readFile(await download.path()),bytes);
    await measure('download');
    const count=await db.prepare('SELECT download_count FROM task22_shares WHERE id=?1').bind(share.id).first();
    assert.equal(count.download_count,1);
    assert.ok(requests.every(url=>!url.includes('password=') && !url.includes(encodeURIComponent(password))));
    const fileRoot='/api/transfer/shares/'+share.id;
    const unauth=await fetch(base+fileRoot);
    assert.equal(unauth.status,403);
    assert.match(unauth.headers.get('Cache-Control'),/no-store/);
    assert.ok(!(await unauth.text()).includes(name));
    const downloadUrl=requests.find(u=>u.includes('/download?'));
    assert.ok(downloadUrl);
    assert.equal((await fetch(base+fileRoot+'/download?file='+file.file_id)).status,403);
    await layout('files');
    await page.setViewportSize({width:390,height:844});
    await api(fileRoot+'/revoke',{guest_id});
    assert.equal((await fetch(downloadUrl)).status,403);
    await page.reload();
    await page.waitForSelector('#transferRecipientError');
    assert.equal(await page.locator('[data-transfer-download]').count(),0);
    await shot('revoked');
    await layout('revoked');
    await page.setViewportSize({width:390,height:844});
    for(const route of [...Object.values(routes),'/share/room/unique-room-marker39#invite=synthetic-task39-secret-marker']){
      const r=await fetch(base+route);
      const html=await r.text();
      assert.match(html,/property="og:image" content="https:\/\/thewyj.uk\/assets\/brand\/aeris-og.png"/);
      assert.match(html,/name="robots" content="noindex/);
      assert.ok(!html.includes(route.split('/').pop().split('#')[0]) || route.startsWith('/transfer'));
      assert.ok(!html.includes('synthetic-task39-secret-marker')&&!html.includes(name)&&!html.includes('window.unsafe'));
    }
    await page.goto(base+routes.file);
    await page.fill('#sharePasswordInput','wrong');
    await page.click('#openShareBtn');
    await page.waitForFunction(()=>document.querySelector('#shareViewerMessage').textContent.includes('密码错误'));
    assert.ok(!(await page.content()).includes('temporary.txt'));
    await page.fill('#sharePasswordInput',password);
    await page.click('#openShareBtn');
    await page.waitForSelector('#shareViewerExtra a');
    const [legacy]=await Promise.all([page.waitForEvent('download'),page.click('#shareViewerExtra a')]);
    assert.equal(await readFile(await legacy.path(),'utf8'),'file');
    await bucket.delete(objectKey);
    await assert.rejects(api('/api/share/file/authorize',{id:fileId,password}),/temporary_file_missing/);
    await page.goto(base+routes.clipboard);
    await page.click('#openShareBtn');
    await page.waitForSelector('#shareViewerOutput');
    await page.reload();
    await page.click('#openShareBtn');
    await page.waitForFunction(()=>document.querySelector('#openShareBtn').hidden);
    assert.ok(!(await page.content()).includes('Aeris · 测试内容'));
    await page.goto(base+routes.qr);
    await page.click('#openShareBtn');
    await page.waitForSelector('#shareViewerExtra img');
    await shot('qr');
    await db.prepare("UPDATE task14_shares SET expires_at=?1 WHERE share_type='qr'").bind(new Date(Date.now()-500).toISOString()).run();
    await page.reload();
    await page.click('#openShareBtn');
    await page.waitForFunction(()=>document.querySelector('#openShareBtn').hidden);
    await shot('expired');
    await page.goto(base+'/transfer');
    await page.waitForSelector('#transferSendPanel');
    assert.equal(await page.locator('#transferPage').getAttribute('data-transfer-mode'),'sender');
    console.log('PASS recipient access, file grant reuse and revocation, legacy file, clipboard, QR, expiry, sender');
    await page.evaluate(async()=>{
      const version = new URL(document.querySelector('script[src*="share-entry.js"]').src).searchParams.get('release');
      await navigator.serviceWorker.register('/sw.js?v='+version);
      await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('SW install timeout')),45000))]);
    });
    await page.goto(base+routes.qr);
    assert.ok(await page.evaluate(()=>!!navigator.serviceWorker.controller));
    await page.click('#openShareBtn');
    await page.waitForFunction(()=>document.querySelector('#openShareBtn').hidden);
    assert.equal(await page.textContent('#shareViewerOutput'),'');
    const cached=await page.evaluate(async()=>{
      const names=await caches.keys();
      const urls=(await Promise.all(names.map(async n=>(await(await caches.open(n)).keys()).map(r=>new URL(r.url).pathname)))).flat();
      return {count:urls.length,private:urls.filter(path=>/^\/(share|api)\//.test(path))};
    });
    assert.ok(cached.count>0);
    assert.deepEqual(cached.private,[]);
    console.log('PASS controlled SW expired link and cache isolation',cached.count);
    const token=crypto.randomUUID();
    await db.prepare(`INSERT INTO task12_sessions(token_digest,user_id,session_version,created_at,last_seen_at,expires_at,client_kind)
      VALUES(?1,'task39-fixture',1,?2,?2,?3,'browser')`).bind(await sessionStorageKey(token),now,expiry).run();
    const session={'X-Session-Token':token};
    const images=await readFile('assets/brand/favicon-64.png');
    const active=Buffer.from('<script>window.unsafe=true</script>');
    const {upload:batch}=await api(root,{file_count:2,total_bytes:images.length+active.length,minutes:60,max_downloads:4},'POST',session);
    for(const [file_name,mime_type,data] of [['icon.png','image/png',images],['unsafe.html','text/html',active]]){
      const {file:part}=await api(root+'/files',{session_id:batch.id,file_id:crypto.randomUUID(),relative_path:file_name,file_name,mime_type,size_bytes:data.length},'POST',session);
      await api(root+'/'+batch.id+'/files/'+part.file_id+'/parts/1',data,'PUT',{...session,'X-Part-Sha256':createHash('sha256').update(data).digest('hex')});
    }
    const {share:batchShare}=await api(root+'/'+batch.id+'/complete',{},'POST',session);
    await page.evaluate(value=>localStorage.setItem('wyjAccountSession',value),token);
    const received=page.waitForRequest(req=>req.url().endsWith('/shares/'+batchShare.id));
    await page.goto(base+'/transfer#share='+batchShare.id);
    assert.ok((await received).headers()['x-session-token']===token);
    await page.waitForSelector('[data-transfer-preview]');
    assert.equal(await page.locator('[data-transfer-preview]').count(),1);
    assert.equal(await page.locator('[data-transfer-download]').count(),2);
    await page.click('[data-transfer-preview]');
    await page.waitForFunction(()=>document.querySelector('#transferPreview img')?.naturalWidth>0);
    assert.equal(await page.evaluate(()=>window.unsafe),undefined);
    await shot('image');
    await api('/api/transfer/shares/'+batchShare.id+'/revoke',{},'POST',session);
    await page.evaluate(()=>localStorage.removeItem('wyjAccountSession'));
    console.log('PASS authenticated recipient, PNG preview and HTML download only');
    const pgp=await import('../../js/tools/room-crypto.js');
    const roomId='r38_'+pgp.randomHex(16);
    const owner={id:roomId,...await pgp.device()};
    owner.key=await pgp.unlock(owner);
    owner.ownerFingerprint=owner.fingerprint;
    const grant=await pgp.invitation(roomId,owner.key);
    await db.prepare("INSERT OR IGNORE INTO task13_membership_plans (code,name,price_cents,currency,lifetime,duration_months,purchasable,priority,description,updated_at) VALUES ('all_access_lifetime','test',10000,'CNY',1,0,1,90,'fixture',?1)").bind(now).run();
    await db.prepare("INSERT INTO task13_user_memberships(id,user_id,plan_code,starts_at,expires_at,is_lifetime,status,source,source_ref,created_by,metadata_json,created_at,updated_at) VALUES (?1,?1,'all_access_lifetime',?2,'',1,'active','fixture','qa','fixture','{}',?2,?2)").bind('task39-fixture',now).run();
    const roomCall=(op,fields)=>api('/api/temporary/room/'+op,{protocol:'openpgp-v1',id:roomId,token:owner.token,member_id:owner.member_id,...fields},'POST',session);
    await roomCall('create',{title:'本地联调',name:'房主',minutes:10,max_messages:50,secure:true,invite:grant.invite,password:'',public_key:owner.public_key});
    const link=base+'/share/room/'+roomId+'#invite='+grant.fragment;
    const peer=await browser.newPage({viewport:{width:360,height:760}});
    const observed=[];
    peer.on('request',r=>observed.push(r.url()));
    await peer.goto(link).catch(()=>{throw Error('Room invitation navigation failed')});
    await peer.waitForSelector('#joinRoomAuthor');
    assert.ok(!new URL(peer.url()).hash);
    assert.ok(!observed.some(url=>url.includes(grant.invite)||new URL(url).pathname==='/app.js'));
    await peer.screenshot({path:out+'/invite.png',animations:'disabled'});
    await peer.fill('#joinRoomAuthor','QA 名前');
    for (const [lang,title] of [['en','Temporary chat invitation'],['ja','一時チャットへの招待'],['zh-CN','临时聊天邀请']]) {
      await peer.selectOption('.recipient-language select',lang);
      assert.equal(await peer.textContent('#shareViewerTitle'),title);
      assert.equal(await peer.inputValue('#joinRoomAuthor'),'QA 名前');
      assert.ok(!new URL(peer.url()).hash);
      assert.ok(!observed.some(url=>url.includes(grant.invite)||url.includes(grant.fragment)));
    }
    await peer.click('#openRoomBtn');
    await peer.waitForSelector('#roomChat[open]');
    const {room}=await roomCall('sync',{after:0,epoch:0});
    owner.roster=await pgp.verifyRoster(owner,room);
    owner.epoch=room.epoch;
    await roomCall('send',await pgp.seal(owner,owner.key,owner.roster,pgp.randomHex(16),'加密联调'));
    await peer.waitForFunction(()=>document.querySelector('#roomMessages').textContent.includes('加密联调'));
    await peer.fill('#roomMessage','收到消息');
    await peer.click('#postRoomBtn');
    await peer.waitForSelector('#roomMessages article[data-status="saved"]:last-child');
    await peer.waitForFunction(()=>[...document.querySelectorAll('#roomMessages article[data-status="saved"]')].some(el=>el.textContent.includes('收到消息')));
    const reply=await roomCall('sync',{after:1,epoch:0});
    assert.equal(await pgp.open(owner,owner.key,owner.roster,reply.room.messages[0]),'收到消息');
    await roomCall('manage',{action:'close'});
    await peer.close();
    console.log('PASS real invitation and two-way encrypted guest messages');
    // Actual layout, including scroll containers, short screens and both colour schemes.


    async function layout(state){
      for(const width of widths){
        const height=width===768?360:width<768?640:900;
        await page.setViewportSize({width,height});
        await page.emulateMedia({colorScheme:width===360||width===768||width===1440?'dark':'light',reducedMotion:width===320?'reduce':'no-preference'});
        const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
        matrix.push({state,width,height,overflow});
        assert.ok(overflow<=0,JSON.stringify(matrix.at(-1)));
        if([320,360,768,1440].includes(width)) await shot(state+'-'+width);
      }
    }
    await page.goto(base+routes.text);
    await page.waitForSelector('#openShareBtn');
    await layout('locked');
    await page.fill('#sharePasswordInput',password);
    await page.click('#openShareBtn');
    await page.waitForSelector('#shareViewerOutput');
    await layout('text');
    await writeFile(out+'/matrix.json',JSON.stringify(matrix,null,2));
    assert.equal(matrix.length,40);
    console.log('PASS 40 viewport checks');
  }
  await context.close();
}
