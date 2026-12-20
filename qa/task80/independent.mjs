import assert from "node:assert/strict";
import { chromium } from "playwright";
import { withLocalApp } from "../task40/browser-local.mjs";
import { buildExtractablePdf } from "../task48/pdf-fixtures.mjs";

const root=p=>p.locator("#knowledgeStudyCards");
const control=(p,name)=>root(p).locator('[data-study="'+name+'"]');
const first="The northern coast has a rocky shoreline.";
const original="harbor: a sheltered place for ships";
const revised="harbor: a protected area where boats can anchor";

async function action(page,name,button=control(page,name)){
  const pending=page.waitForResponse(r=>r.url().endsWith("/api/knowledge/cards"));
  await button.click();
  const response=await pending;
  assert.match(response.headers()["cache-control"],/no-store/);
  const data=await response.json();
  assert.equal(response.status(),200,name+" "+data.code);
  return data;
}

// Use only the session already established in this page. No copied cookies or headers.
async function read(page,path){
  return page.evaluate(async url=>{
    const path=performance.getEntriesByType("resource").find(r=>r.name.includes("/js/core/session.js?")).name;
    const {accountSessionHeaders,ACCOUNT_SESSION_KEY}=await import(path);
    const response=await fetch(url,{headers:accountSessionHeaders(localStorage.getItem(ACCOUNT_SESSION_KEY)),cache:"no-store"});
    return {status:response.status,data:await response.json()};
  },path);
}
async function due(page){
  const result=await read(page,"/api/learning/review?language=english");
  assert.equal(result.status,200);
  for(const card of result.data.document_cards)assert.deepEqual(Object.keys(card).sort(),["id","review_priority"]);
  return result.data.document_cards.map(c=>c.id);
}

async function refresh(page){
  const response=page.waitForResponse(r=>r.url().endsWith("/api/knowledge/overview"));
  await page.click("#knowledgeRefreshBtn");
  assert.equal((await response).status(),200);
  await page.locator('#knowledgeStatusPill[data-tone="success"]').waitFor();
}
async function upload(page,line,count){
  await page.setInputFiles("#knowledgeFileInput",{
    name:"coast-v"+count+".pdf",mimeType:"application/pdf",buffer:Buffer.from(buildExtractablePdf([[first],[line]]))
  });
  await page.click("#knowledgeUploadBtn");
  await page.waitForFunction(n=>document.querySelectorAll(".study-files input").length===n,count,{timeout:90000});
}
async function preview(page,quote,n){
  const panel=root(page);
  if(!await panel.evaluate(p=>p.open))await panel.locator("summary").click();
  await panel.locator(".study-files label").filter({hasText:"coast-v"+n}).locator("input").check();
  const {cards}=await action(page,"preview");
  const word=cards.find(c=>c.kind==="word");
  assert.ok(word);
  assert.equal(word.page,2);
  assert.equal(word.quote,quote);
  assert.equal(word.front,"harbor");
  assert.equal(word.back,quote.split(": ")[1]);
  for(const c of cards){
    assert.equal(c.quote,[first,quote][c.page-1]);
    if(c.kind==="example")assert.equal(c.front.slice(0,-1)+" "+c.back,c.quote);
    if(c.kind==="exercise"||c.kind==="grammar")assert.equal(c.front.replace("____",c.back),c.quote);
  }
  const index=cards.indexOf(word);
  const row=panel.locator(".study-card").nth(index);
  assert.equal(await row.locator("blockquote").textContent(),quote);
  assert.equal(await row.locator('[data-field="back"]').inputValue(),word.back);
  await row.locator("input").check();
  return {word,row};
}
async function locate(page,row,word){
  const path="/api/knowledge/documents/"+word.doc+"?chunk_id="+word.chunk;
  const pending=page.waitForResponse(r=>r.url().includes(path));
  await row.locator('[data-study="source"]').click();
  const response=await pending;
  assert.equal(response.status(),200);
  const data=await response.json();
  assert.equal(data.target_page_number,2);
  assert.equal(data.target_chunk_id,word.chunk);
  const target=page.locator('.kb-chunk-card.is-target[data-page="2"] .kb-chunk-text');
  await target.waitFor();
  assert.equal((await target.innerText()).trim(),word.quote);
  return path;
}

await withLocalApp(async ({after,password,errors,db})=>{
  const browser=await chromium.launch({channel:"msedge"});
  const failures=[];
  async function login(user){
    const context=await browser.newContext({viewport:{width:1366,height:900},serviceWorkers:"block",locale:"zh-CN"});
    assert.deepEqual(await context.cookies(),[]);
    const p=await context.newPage();
    p.setDefaultTimeout(25000);
    p.on("pageerror",e=>failures.push(e.message));
    for(const id of ["siteMessageAcknowledgeBtn","siteMessageCloseBtn","dismissVersionNoticeBtn"])
      await p.addLocatorHandler(p.locator("#"+id),el=>el.click());
    await p.goto(after+"/login");
    await p.fill("#usernameInput",user);
    await p.fill("#secretInput",password);
    await p.click("#loginSubmitBtn");
    await p.locator("#dashboardGreeting").filter({hasText:user}).waitFor();
    await p.waitForFunction(()=>document.documentElement.dataset.bootState==="ready"&&!document.body.classList.contains("auth-transition-active"));
    await p.locator('#v3Sidebar [data-v3-nav="knowledge"]').click();
    await p.locator('#knowledgeStatusPill[data-tone="success"]').waitFor();
    return p;
  }
  const count=()=>db.prepare("SELECT count(*) n FROM task80_review").first("n");
  try{
    const a=await login("t40owner");
    await upload(a,original,1);
    const [b,other]=await Promise.all([login("t40owner"),login("t40learner")]);
    assert.equal(await db.prepare("SELECT count(*) n FROM task12_sessions WHERE user_id='t40owner' AND revoked=0").first("n"),2);
    console.log("PASS separate logins, two active sessions plus unrelated account");
    const before=await preview(a,original,1);
    const path=await locate(a,before.row,before.word);
    assert.equal(await count(),0);
    await action(a,"save");
    assert.equal(await count(),1);
    assert.deepEqual(await due(b),[before.word.id]);
    assert.deepEqual(await due(other),[]);
    const forbidden=await read(other,path);
    assert.equal(forbidden.status,404);
    assert.ok(!JSON.stringify(forbidden.data).includes(original));
    assert.equal(await other.locator(".study-files input").count(),0);
    console.log("PASS preview vs original PDF, page 2, cross-account 404, Task26 projection");
    await root(b).locator("summary").click();
    const queue=await action(b,"queue");
    assert.equal(queue.cards.length,1);
    assert.equal(queue.cards[0].front,before.word.front);
    assert.ok(!("back" in queue.cards[0]));
    await root(b).locator("input[type=text]").fill(before.word.back);
    const grade=await action(b,"check");
    assert.equal(grade.correct,true);
    assert.equal(grade.back,before.word.back);
    await locate(b,root(b).locator(".study-card"),before.word);
    assert.deepEqual(await due(a),[]);
    assert.equal(await db.prepare("SELECT revision FROM task80_review").first("revision"),1);
    const rebuilt=a.waitForResponse(r=>r.url().endsWith("/rebuild"));
    await a.click("#knowledgeRebuildBtn");
    assert.equal((await rebuilt).status(),200);
    await a.locator('#knowledgeStatusPill[data-tone="success"]').waitFor();
    assert.equal(await count(),0);
    await refresh(b);
    assert.deepEqual((await action(b,"queue")).cards,[]);
    console.log("PASS independent correct review, source jump and actual index rebuild invalidation");
    await upload(a,revised,2);
    await refresh(b);
    const updated=await preview(b,revised,2);
    assert.notEqual(updated.word.id,before.word.id);
    assert.notEqual(updated.word.doc,before.word.doc);
    const changedPath=await locate(b,updated.row,updated.word);
    // A transient response must not discard authorized edits or selection.
    const front=updated.row.locator('[data-field="front"]');
    await front.fill("harbor · edited");
    const matchSource=url=>url.pathname.endsWith("/"+updated.word.doc);
    await b.route(matchSource,route=>route.fulfill({
      status:503,contentType:"application/json",body:JSON.stringify({ok:false,code:"temporarily_unavailable"})
    }));
    await updated.row.locator('[data-study="source"]').click();
    await root(b).locator('[role=status]').filter({hasText:"操作未完成"}).waitFor();
    await b.unroute(matchSource);
    assert.equal(await front.inputValue(),"harbor · edited");
    assert.ok(await updated.row.locator("input").isChecked());
    await front.fill(updated.word.front);
    await action(b,"save");
    assert.deepEqual(await due(a),[updated.word.id]);
    const deletion=a.waitForResponse(r=>r.url().endsWith("/"+updated.word.doc+"/delete"));
    await a.locator('#knowledgeDocumentList [data-doc-id="'+updated.word.doc+'"]').click();
    await a.locator("#knowledgeDetailTitle").filter({hasText:"coast-v2"}).waitFor();
    await a.click("#knowledgeDeleteBtn");
    await a.click("#acceptConfirmBtn");
    assert.equal((await deletion).status(),200);
    assert.equal(await count(),0);
    assert.deepEqual(await due(b),[]);
    const back=b.waitForResponse(r=>r.url().includes(changedPath));
    await updated.row.locator('[data-study="source"]').click();
    const gone=await back;
    assert.equal(gone.status(),404);
    assert.ok(!(await gone.text()).includes(revised));
    await b.locator('#knowledgeStatusPill[data-tone="error"]').waitFor();
    assert.equal(await root(b).locator(".study-card").count(),0);
    assert.equal(await b.locator("#knowledgeReaderList .kb-chunk-card").count(),0);
    const stale=await b.locator("#knowledgeDetailBody").getByText(revised,{exact:true}).isVisible();
    await refresh(b);
    assert.equal(await b.locator("#knowledgeDetailBody").getByText(revised,{exact:true}).isVisible(),false);
    assert.deepEqual((await action(b,"queue")).cards,[]);
    assert.equal((await read(b,path)).status,200);
    assert.deepEqual(failures,[]);assert.deepEqual(errors,[]);
    console.log("PASS revised file, distinct source, deletion, server 404, refreshed detail and queue");
    assert.equal(stale,false,"404 source jump must hide previously displayed deleted text");
  }finally{await browser.close();}
},{compareBaseline:false,requestEnv:(_,env)=>({...env,TASK80_CARDS:"1",TASK48_KNOWLEDGE_ENABLED:"true",TASK48_AI_ENABLED:"false",WORKERS_AI_ENABLED:"false"})});
