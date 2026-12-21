import assert from 'node:assert/strict';
import { mkdir,readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { withLocalApp } from './task40/browser-local.mjs';
import { referenceRate } from '../functions/_lib/finance-fx.mjs';
import { POINTS_BY_ID } from '../functions/_lib/task26-catalog.mjs';
import { basic } from '../functions/_lib/task70-providers.mjs';

const out='.wrangler/task82', endpoint='/api/learning/diagnosis', path=endpoint+'?language=english';
await mkdir(out,{recursive:true});
const get=(page,url=path)=>page.evaluate(async url=>{
  const res=await fetch(url,{headers:window.qaHeaders});
  return {status:res.status,...await res.json()};
},url);
const post=(page,url,data)=>page.evaluate(async ({url,data})=>{
  const res=await fetch(url,{method:'POST',headers:{...window.qaHeaders,'Content-Type':'application/json'},body:JSON.stringify(data)});
  return {status:res.status,...await res.json()};
},{url,data});
await withLocalApp(async ({db,env,after,password,errors})=>{
  let calls=0;
  const {reportFile}=await import('../js/language/diagnosis-files.js');
  const escaped=await reportFile('docx','Review <a> &');
  assert((await escaped.text()).includes('Review &lt;a&gt; &amp;'));
  const date=new Date().toISOString().slice(0,10);
  await referenceRate(db,'USD','CNY',date,{fetcher:async()=>Response.json({date,base:'USD',quote:'CNY',rate:'7.0000'})});
  env.AI={run:async(model,input)=>{
    calls++;
    assert.equal(model,basic);
    assert.equal(JSON.parse(input.messages[1].content).activity.graded_errors,1);
    assert(!JSON.stringify(input).includes('t40'));
    const inflight=await db.prepare("SELECT status FROM task82_reports WHERE user_id='t40learner' ORDER BY id DESC LIMIT 1").first();
    assert.equal(inflight.status,'processing');
    await new Promise(r=>setTimeout(r,300));
    return {response:{analysis:'复习示例 · Review A & 練習',plan:'第二天再答一次',priority_focus:['vocabulary'],limitations:'样本有限'},usage:{prompt_tokens:100,completion_tokens:50}};
  }};
  const browser=await chromium.launch({channel:'msedge'});
  async function login(username,width) {
    const p=await browser.newPage({viewport:{width,height:900},hasTouch:width<500,isMobile:width<500,
      locale:'zh-CN',serviceWorkers:'block',colorScheme:width<500?'dark':'light'});
    p.setDefaultTimeout(12000);
    p.on('pageerror',e=>errors.push(e.message));
    for(const id of ['siteMessageCloseBtn','dismissVersionNoticeBtn'])
      await p.addLocatorHandler(p.locator('#'+id),()=>p.click('#'+id));
    await p.goto(after+'/login');
    await p.fill('#usernameInput',username);await p.fill('#secretInput',password);await p.click('#loginSubmitBtn');
    await p.locator('#dashboardGreeting').filter({hasText:username}).waitFor();
    await p.goto(after+'/language/english');
    await p.locator('#studyViewTab').waitFor();
    await p.evaluate(async()=>{
      const session=await import('/js/core/session.js');
      window.qaHeaders=session.accountSessionHeaders(session.restoreAccountSession() || await session.readCookieAccountSession());
    });
    return p;
  }
  try {
    const page=await login('t40learner',1366);
    assert.equal((await get(page)).enabled,false);
    env.TASK82_DIAGNOSIS_ENABLED='true';
    env.TASK82_ACTIONS_ENABLED='true';
    const next=await post(page,'/api/learning/adaptive/next',{language:'english',mode:'adaptive'});
    assert.equal(next.status,200,JSON.stringify(next));
    const answer={event_id:crypto.randomUUID(),ticket_id:next.question.ticket_id,kind:'answer_submitted',answer:'not right'};
    for(let i=0;i<2;i++)assert.equal((await post(page,'/api/learning/events',answer)).correct,false);
    const free=await get(page);
    assert.equal(free.stats?.attempts,1,JSON.stringify(free));
    assert.equal(free.stats.errors,1);
    assert.equal(free.model,null);
    assert.equal((await get(page,endpoint+'?language=japanese')).stats.attempts,0);
    env.TASK70_AI_ENABLED='true';
    const data={language:'english',model:basic,locale:'zh-CN',cursor:free.stats.cursor};
    assert.equal((await post(page,endpoint,{...data,user_id:'t40other'})).status,400);
    assert.equal((await post(page,endpoint,{...data,cursor:0})).status,409);
    assert.equal((await post(page,endpoint,{...data,model:'other'})).status,409);
    await page.click('#studyViewTab');
    const ui=page.locator('#learningDiagnosis');
    page.on('response',r=>{if(r.url().includes('/diagnosis/')&&r.status()>=400)console.log(new URL(r.url()).pathname,r.status());});
    await ui.waitFor();
    console.log('stats',await ui.innerText());
    assert.equal(calls,0);
    await ui.getByText('生成 AI 报告').click();
    const confirm=ui.getByText('确认生成',{exact:true});
    await confirm.waitFor();
    assert.equal(calls,0,'no provider dispatch before confirmation');
    const dispatched=page.waitForResponse(r=>r.url().endsWith('/diagnosis/generate'));
    await confirm.click();
    await page.waitForFunction(()=>document.querySelector('#learningDiagnosis [role=status]')?.textContent.includes('正在生成'));
    const outcome=await dispatched;
    assert.equal(outcome.status(),200,JSON.stringify(await outcome.json()));
    const replay=await post(page,endpoint,data);
    console.log('replay',replay.current,errors);
    assert.equal(replay.current?.status,'ready');assert.equal(calls,1);
    await ui.locator('article').waitFor();
    await ui.screenshot({path:out+'/desktop.png'});
    const id=replay.current.id;
    assert.equal((await post(page,endpoint,data)).current.status,'ready');
    assert.equal((await get(page,endpoint+'?language=japanese&report='+id)).status,404);
    for (const [name,ext] of [['PDF','pdf'],['Word','docx'],['Markdown','md']]) {
      const pending=page.waitForEvent('download');
      await ui.getByText(name,{exact:true}).click();
      const download=await pending;
      await download.saveAs(out+'/sample.'+ext);
      const bytes=await readFile(out+'/sample.'+ext);
      if(ext==='pdf') assert(bytes.toString('latin1').startsWith('%PDF-'));
      else if(ext==='docx') assert(bytes.toString().includes('Review A &amp;'));
      else assert(bytes.toString().includes('第二天再答一次'));
    }
    await page.setViewportSize({width:390,height:900});
    await ui.getByText('查看报告').last().click();
    await ui.locator('article').waitFor();
    await ui.screenshot({path:out+'/mobile.png'});
    assert(await ui.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    const topic=free.stats.weak[0].id;
    const adopt={action:'adopt',language:'english',locale:'zh-CN',report:id,topics:[topic],confirmed:true};
    assert.equal((await post(page,endpoint,{...adopt,confirmed:false})).status,403);
    assert.equal((await post(page,endpoint,{...adopt,topics:[topic,topic]})).status,400);
    assert.equal((await post(page,endpoint,{...adopt,topics:['not-a-topic']})).status,400);
    assert.equal((await post(page,endpoint,{...adopt,report:id+100})).status,404);
    const check=ui.getByRole('checkbox').first();
    assert.equal(await ui.getByText('确认加入计划',{exact:true}).isDisabled(),true);
    await check.check();
    assert.equal((await get(page)).pending.length,0);
    await ui.getByText('确认加入计划 (1)').click();
    const planned=page.locator('#diagnosisQueue');
    await planned.waitFor();
    await planned.screenshot({path:out+'/queued.png'});
    for(const retry of await Promise.all([post(page,endpoint,adopt),post(page,endpoint,adopt)])){
      assert.equal(retry.added,0);
      assert.equal(retry.pending.length,1);
    }
    assert.equal((await get(page,path+'&report='+id)).suggestions[0].used,true);
    const review='/api/learning/review?language=english';
    assert.deepEqual((await get(page,review)).diagnosis_tasks.map(x=>x.topic),[topic]);
    env.TASK82_ACTIONS_ENABLED='false';
    assert(!('diagnosis_tasks' in await get(page,review)));
    assert.equal((await post(page,endpoint,adopt)).status,403);
    env.TASK82_ACTIONS_ENABLED='true';
    assert.equal(calls,1);
    await planned.locator('button.button-secondary').first().click();
    await planned.locator('input').fill('wrong');
    await planned.getByText('提交答案').click();
    await planned.waitFor({state:'detached'});
    assert.equal((await get(page)).pending.length,0);
    assert.deepEqual((await get(page,review)).diagnosis_tasks,[]);
    assert.equal((await post(page,endpoint,adopt)).added,0);
    await ui.getByText(/正确答案/).waitFor();
    assert.equal((await get(page)).stats.attempts,2);
    assert.equal((await post(page,endpoint,data)).status,409);
    for (const [lang,title] of [['en','Learning diagnosis'],['ja','学習診断']]) {
      await page.locator('select.display-language').first().evaluate((select,lang)=>{
        select.value=lang;
        select.dispatchEvent(new Event('change',{bubbles:true}));
      },lang);
      await ui.locator('h2').filter({hasText:title}).waitFor();
      assert(await ui.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      await ui.getByText(lang==='en'?'View report':'レポートを表示').last().click();
      await ui.getByText(lang==='en'?'Choose targeted practice':'復習する項目を選択').waitFor();
      assert(await ui.getByRole('checkbox').first().isDisabled());
      assert(await ui.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      await ui.screenshot({path:out+'/'+lang+'.png'});
    }
    const other=await login('t40other',390);
    assert.equal((await get(other,path+'&report='+id)).status,404);
    assert.equal((await post(other,endpoint,adopt)).status,404);
    await other.click('#studyViewTab');
    await other.locator('#learningDiagnosis').waitFor();
    await other.locator('#learningDiagnosis').screenshot({path:out+'/empty.png'});
    assert.equal(calls,1);
    const bills=await db.prepare('SELECT state,business,consumed FROM task70_ai').all();
    assert.equal(bills.results.length,1);
    assert.equal(bills.results[0].state,'complete');
    assert.equal(bills.results[0].business,'learning');
    env.AI={run:async()=>{calls++;throw new Error('uncertain synthetic dispatch');}};
    const updated={...data,cursor:(await get(page)).stats.cursor};
    for(let i=0;i<2;i++) assert.equal((await post(page,endpoint,updated)).current.status,'review');
    assert.equal(calls,2);
    assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM task70_ai WHERE state='review'").first()).n,1);
    assert.equal((await get(page,path+'&report='+id)).report.snapshot.activity.total_graded_attempts,1);
    const selected='@cf/zai-org/glm-4.7-flash';
    await db.prepare('INSERT INTO task70_preferences(subject,model) VALUES(?,?)').bind('t40learner',selected).run();
    assert.equal((await get(page)).model.id,selected);
    assert.equal((await post(page,endpoint,updated)).status,409);
    const declined=await post(page,endpoint,{...updated,model:selected});
    assert.equal(declined.current.model,selected);
    assert.equal(declined.current.status,'declined');
    assert.equal(calls,2,'paid model disabled must not silently use basic');
    const joined=await db.prepare(`SELECT r.status,a.state FROM task82_reports r
      JOIN task70_ai a ON r.operation_id=a.id AND a.subject=r.user_id
      WHERE r.status IN ('ready','review') ORDER BY r.id`).all();
    assert.deepEqual(joined.results,[{status:'ready',state:'complete'},{status:'review',state:'review'}]);
    // The existing ad-hoc drill must continue to work without adopting a report.
    await ui.locator('button.button-secondary').first().click();
    await ui.locator('input:not([type])').fill('wrong');
    await ui.getByText('解答を送信').click();
    await ui.getByRole('status').filter({hasText:/^正答 · /}).waitFor();
    assert.equal((await get(page)).stats.attempts,3);
    const second=[...POINTS_BY_ID.values()].find(p=>p.language==='english' && p.id!==topic);
    const fixture=await db.prepare(`INSERT INTO task82_reports(user_id,language,cursor,model,locale,created,status,snapshot,report)
      VALUES('t40learner','english',99,'synthetic','ja',?,'ready',?,'fixture') RETURNING id`)
      .bind(Date.now(),JSON.stringify({...free.stats,weak:[...free.stats.weak,{id:second.id,label:'fixture',errors:1,attempts:1}]})).first();
    const partial={...adopt,report:fixture.id,topics:[second.id]};
    const both=await Promise.all([post(page,endpoint,partial),post(page,endpoint,partial)]);
    assert.equal(both[0].added+both[1].added,1);
    const states=(await get(page,path+'&report='+fixture.id)).suggestions;
    assert.deepEqual(states.map(s=>s.used),[false,true]);
    const remove={action:'remove',language:'english',locale:'ja',confirmed:true,remove:both[0].pending[0].id};
    await post(other,endpoint,remove);
    assert.equal((await get(page,review)).diagnosis_tasks.length,1);
    assert.deepEqual((await post(page,endpoint,remove)).pending,[]);
    assert.equal((await post(page,endpoint,partial)).added,0);
    assert.equal((await post(page,endpoint,{...adopt,report:fixture.id})).added,1);
    await db.prepare("DELETE FROM task82_reports WHERE id=?").bind(fixture.id).run();
    assert.equal((await post(page,endpoint,partial)).status,404);
    assert.equal((await db.prepare("SELECT count(*) AS n FROM task82_actions WHERE report_id=?").bind(fixture.id).first()).n,0);
    assert.deepEqual((await get(page,review)).diagnosis_tasks,[]);
    assert.equal(calls,2);
    console.log('task82 OK',bills.results,'unknown dispatch held, no retry, no model fallback');
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
},{compareBaseline:false});
