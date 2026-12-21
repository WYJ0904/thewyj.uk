import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { withLocalApp } from './task40/browser-local.mjs';
import { storageV1 } from '../functions/_lib/task71-storage.mjs';
import { withListening } from '../functions/_lib/task81.mjs';
import { listeningLines } from '../js/language/listening.js';

const out='.wrangler/task81';
await mkdir(out,{recursive:true});
const acct={id:'example-user'};
assert.equal(await withListening(acct,{}),acct);
assert.deepEqual((await withListening(acct,{TASK81_SHADOWING:'1'})).shadowing,{speech:false,cloud:false});
assert.equal((await withListening(acct,{TASK81_SHADOWING:'1',TASK81_CLOUD_SAVE:'1',TASK72_STORAGE:'1'})).shadowing.cloud,false);
const astral='🎧'.repeat(241);
assert.deepEqual(listeningLines(astral,'ja').map(s=>[...s].length),[240,1]);
assert.deepEqual(listeningLines('一。二！','ja'),['一。','二！']);
const wave=Buffer.alloc(44+16000);
wave.write('RIFF');wave.writeUInt32LE(wave.length-8,4);wave.write('WAVEfmt ',8);
wave.writeUInt32LE(16,16);wave.writeUInt16LE(1,20);wave.writeUInt16LE(1,22);
wave.writeUInt32LE(8000,24);wave.writeUInt32LE(16000,28);wave.writeUInt16LE(2,32);
wave.writeUInt16LE(16,34);wave.write('data',36);wave.writeUInt32LE(16000,40);
for(let i=0;i<8000;i++) wave.writeInt16LE(Math.round(900*Math.sin(i*.25)),44+2*i);

await withLocalApp(async ({after,password,db,errors})=>{
  await db.exec("UPDATE task71_control SET enabled=1");
  const browser=await chromium.launch({channel:'msedge'});
  try{
    for(const width of [390,1366]){
      const mobile=width===390;
      const p=await browser.newPage({viewport:{width,height:880},hasTouch:mobile,isMobile:mobile,
        locale:'zh-CN',serviceWorkers:'block',colorScheme:mobile?'dark':'light',reducedMotion:mobile?'reduce':'no-preference'});
      p.setDefaultTimeout(60000);
      p.on('pageerror',e=>{console.log('pageerror',e.message);errors.push(e.message);});
      await p.addLocatorHandler(p.locator('#siteMessageCloseBtn'),()=>p.click('#siteMessageCloseBtn'));
      await p.addLocatorHandler(p.locator('#dismissVersionNoticeBtn'),()=>p.click('#dismissVersionNoticeBtn'));
      const username=mobile?'t40other':'t40learner';
      const before=await storageV1(db,username);
      const plays=[],posts=[];
      await p.addInitScript(()=>{
        const play=HTMLMediaElement.prototype.play;
        window.rates=[];
        HTMLMediaElement.prototype.play=function(){
          if(!this.isConnected)window.rates.push(this.playbackRate);
          return play.call(this);
        };
        const fake=async()=>{
          if(window.deny) throw new DOMException('denied','NotAllowedError');
          const ac=new AudioContext();
          await ac.resume();
          const source=ac.createOscillator(), out=ac.createMediaStreamDestination();
          source.connect(out);source.start();
          window.synthetic=out.stream.getAudioTracks()[0];
          window.synthetic.onended=()=>ac.close();
          window.synthetic.addEventListener('mute',()=>source.stop(),{once:true});
          return out.stream;
        };
        Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:fake}});
      });
      await p.route('**/api/tts?**',async r=>{
        const request=r.request();
        const url=new URL(request.url());
        plays.push([url.searchParams.get('text'),url.searchParams.get('language'),request.headers()['x-idempotency-key']]);
        await r.fulfill({contentType:'audio/wav',body:wave});
      });
      p.on('request',r=>{if(r.url().includes('/api/transfer/uploads'))posts.push(r.method());});
      p.on('response',async r=>{if(r.url().includes('/api/transfer/uploads')&&!r.ok())console.log(r.status(),r.request().method(),await r.text().catch(()=>'(closed)'));});
      await p.goto(after+'/login');
      await p.fill('#usernameInput',username);await p.fill('#secretInput',password);
      await p.click('#loginSubmitBtn');
      await p.locator('#dashboardGreeting').filter({hasText:username}).waitFor();
      await p.goto(after+'/language/english');
      const loc=id=>p.locator('[data-l="'+id+'"]');
      const dialog=p.locator('#listeningDialog');
      await p.click('#openListening');
      await loc('mode').selectOption('all');
      await loc('speed').selectOption('1.5');
      await loc('blind').check();
      assert.equal(await loc('script').isVisible(),false);
      await loc('play').click();
      await p.waitForFunction(()=>document.querySelector('[data-l=progress]').value>0);
      await p.waitForFunction(()=>document.querySelector('[data-l=position]').textContent==='2 / 2'&&document.querySelector('[data-l=stop]').disabled);
      assert.equal(plays.length,2);
      assert.deepEqual(await p.evaluate(()=>window.rates),[1.5,1.5]);
      assert.ok(plays[0][2]&&plays[1][2]&&plays[0][2]!==plays[1][2]);
      assert.equal(plays[0][1],'en');
      await loc('blind').uncheck();
      await loc('previous').click();
      await loc('mode').selectOption('one');
      await dialog.locator('details > summary').first().click();
      const created=p.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith('/listening/sessions'));
      await loc('sync').click();
      const session=(await (await created).json()).session;
      assert.ok(session.id);
      await p.waitForFunction(()=>!document.querySelector('[data-l=sync]').disabled);
      await dialog.locator('details > summary').first().click();
      await loc('play').click();
      await p.waitForFunction(()=>document.querySelector('[data-l=progress]').value>0);
      await loc('stop').click();
      await p.evaluate(()=>{window.deny=true;});
      await loc('record').click();
      await p.waitForFunction(()=>document.querySelector('[data-l=status]').textContent.includes('麦克风'));
      await p.evaluate(()=>{window.deny=false;});
      await loc('record').click();
      await p.locator('.l81-active').waitFor();
      await loc('pauseMic').click();
      assert.equal(await loc('pauseMic').innerText(),'继续录音');
      await loc('pauseMic').click();
      assert.equal(await loc('pauseMic').innerText(),'暂停录音');
      await p.waitForTimeout(650);
      await loc('record').click();
      await loc('audio').waitFor();
      assert.ok(await p.evaluate(()=>window.synthetic.readyState==='ended'));
      await loc('audio').evaluate(a=>a.play());
      assert.deepEqual(posts,[]);
      await dialog.screenshot({path:out+'/'+width+'-recording.png'});
      p.once('dialog',d=>d.dismiss());
      await loc('save').click();
      assert.deepEqual(posts,[]);
      assert.deepEqual(await storageV1(db,username),before);
      const bytes=await loc('audio').evaluate(async a=>(await (await fetch(a.src)).blob()).size);
      assert.ok(bytes>0);
      const requests=plays.length;
      await loc('audio').evaluate(a=>a.addEventListener('playing',()=>a.dataset.compared='yes',{once:true}));
      await loc('compare').click();
      await p.locator('[data-l=audio][data-compared=yes]').waitFor();
      assert.equal(plays.length,requests+1);
      assert.equal(plays.at(-1)[0],(await loc('script').inputValue()).slice(...await loc('script').evaluate(s=>[s.selectionStart,s.selectionEnd])));
      p.once('dialog',d=>d.accept());
      await loc('save').click();
      await p.waitForFunction(()=>document.querySelector('[data-l=status]').textContent.includes('已保存'));
      assert.deepEqual(posts,['POST','POST','PUT','POST']);
      const saved=await storageV1(db,username);
      assert.equal(saved.usedBytes,before.usedBytes+bytes);
      assert.equal(saved.reservedBytes,before.reservedBytes);
      console.log('private recording bytes',bytes);
      const linked=await db.prepare('SELECT session_id,state,assessment_status FROM task81_attempts WHERE user_id=?').bind(username).first();
      assert.equal(linked.session_id,session.id);assert.notEqual(linked.assessment_status,'completed');
      if (mobile) {
        await dialog.locator('details > summary').first().click();
        await dialog.getByText('查看记录',{exact:true}).click();
        await dialog.locator('details details summary').first().click();
        const authorized=p.waitForResponse(r=>r.url().includes('/download?file='));
        await dialog.getByText('回放录音',{exact:true}).click();
        assert.equal((await authorized).status(),200);
        await dialog.locator('details audio').waitFor();
        await dialog.locator('details audio').evaluate(a=>a.pause());
        await dialog.locator('details > summary').first().click();
      }
      await loc('remove').click();
      assert.equal(await loc('audio').getAttribute('src'),null);
      await loc('record').click();
      await p.locator('.l81-active').waitFor();
      await loc('close').click();
      assert.equal(await p.evaluate(()=>window.synthetic.readyState),'ended');
      assert.equal(await dialog.count(),0);
      if(mobile){
        await p.click('#studyViewTab');
        const root=p.locator('#learningDiagnosis');
        await root.getByText(/录音次数 1/).waitFor();
        assert.equal(await root.locator('.d82-grid > div').count(),6);
        assert.ok(await root.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
        await root.screenshot({path:out+'/diagnosis-linked.png'});
        await root.getByText('预览补弱计划',{exact:true}).click();
        const option=root.locator('.d82-detail label').filter({hasText:'听力'}).first();
        await option.locator('input').check();
        await root.getByText('确认加入计划',{exact:true}).click();
        await root.getByText('开始练习',{exact:true}).click();
        await dialog.waitFor();
        await p.waitForFunction(()=>document.querySelector('#listeningDialog')?.innerText.includes('已恢复'));
        assert.equal(await loc('script').inputValue(),session.script_text);
        await loc('close').click();
        await root.getByText('完成一次',{exact:true}).click();
        await root.locator('.d82-detail').getByText(/已完成 · 1\/1/).waitFor();
        await root.getByText('前后对比',{exact:true}).click();
        await root.getByText(/Δ/).first().waitFor();
        console.log('PASS linked listening, private recording, six skills, preview, adoption, session restoration and compare');
      }
      for(const lang of ['zh-CN','en','ja']){
        if(await p.locator('html').getAttribute('lang')!==lang){
          const change=p.waitForResponse(r=>r.url().endsWith('/api/account/display-language')&&r.request().method()==='POST');
          await p.locator('#sidebarLanguage select').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}));},lang);
          assert.equal((await change).status(),200);
          await p.waitForFunction(v=>document.documentElement.lang===v,lang);
        }
        await p.goto(after+'/language/'+(lang==='ja'?'japanese':'english'));
        if (lang==='en') await p.evaluate(()=>{window.MediaRecorder=undefined;});
        await p.click('#openListening');
        if (lang==='en') assert.equal(await loc('record').isDisabled(),true);
        if (lang==='ja') {
          await loc('play').click();
          await p.waitForFunction(()=>document.querySelector('[data-l=progress]').value>0);
          assert.equal(plays.at(-1)[1],'jp');
          await loc('stop').click();
        }
        assert.ok(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth+1));
        await dialog.screenshot({path:out+'/'+width+'-'+lang+'.png'});
        await p.keyboard.press('Escape');
        await dialog.waitFor({state:'detached'});
      }
      await p.close();console.log('PASS',width);
    }
    assert.deepEqual(errors,[]);
    assert.equal((await db.prepare("SELECT count(*) AS n FROM task22_shares WHERE access_scope='private' AND unixepoch(expires_at)-unixepoch(created_at)=604800").first()).n,2);
  } finally {await browser.close();}
},{compareBaseline:false,requestEnv:(_,env)=>({...env,TASK82_DIAGNOSIS_ENABLED:'true',TASK82_ACTIONS_ENABLED:'true',TASK81_SHADOWING:'1',TASK70_AI_ENABLED:'true',TASK81_CLOUD_SAVE:'1',TASK72_STORAGE:'1'})});
