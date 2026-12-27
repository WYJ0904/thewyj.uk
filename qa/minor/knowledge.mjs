import {chromium} from "playwright";
import {withLocalApp} from "../task40/browser-local.mjs";
import {deliver,knowledgeName} from "../../extensions/aeris-ds/bridge.mjs";
import assert from "node:assert/strict";
await withLocalApp(async ({after,password,db})=>{
  await db.exec("UPDATE task71_control SET enabled=1");
  await db.exec("UPDATE task71_control SET enabled=1");
  const browser=await chromium.launch({channel:"msedge"});
  try {
    const page=await browser.newPage({locale:"zh-CN",serviceWorkers:"block"});
    await page.goto(after+"/login");
    await page.fill("#usernameInput","t40owner");
    await page.fill("#secretInput",password);
    await page.click("#loginSubmitBtn");
    await page.locator("#dashboardGreeting").filter({hasText:"t40owner"}).waitFor();
    await page.waitForFunction(()=>document.documentElement.dataset.bootState==="ready"&&!document.body.classList.contains("auth-transition-active"));
    await page.goto(after+"/knowledge");
    await page.locator('#knowledgeStatusPill[data-tone="success"]').waitFor();
    for(const id of ["siteMessageAcknowledgeBtn","siteMessageCloseBtn"]){
      const el=page.locator("#"+id); if(await el.isVisible())await el.click();
    }
    const name=knowledgeName("对话","山野");
    const text="# 对话\n\n分类：山野\n\n## 用户\n\n路途\n\n## 助手\n\n**山茶花**";
    const result=await page.evaluate(deliver,{kind:"knowledge",origin:after,text,name});
    assert.equal(result,"ok",new URL(page.url()).pathname);
    await page.locator("#knowledgeBatchQueueList").filter({hasText:name}).waitFor();
    const count=()=>db.prepare("SELECT count(*) n FROM task48_knowledge_documents").first("n");
    assert.equal(await count(),0);
    await page.click("#knowledgeUploadBtn");
    const resultLine=page.locator('#knowledgeUploadStatus');
    await page.locator('#knowledgeUploadStatus:is([data-tone="success"],[data-tone="error"])').waitFor({timeout:90000});
    assert.equal(await resultLine.getAttribute("data-tone"),"success",await resultLine.textContent());
    assert.equal(await count(),1);
    await page.selectOption("#knowledgeSearchModeSelect","keyword");
    for(const q of ["山野","山茶花"]){
      await page.fill("#knowledgeSearchInput",q);
      const response=page.waitForResponse(r=>r.url().includes("/api/knowledge/search?"));
      await page.click("#knowledgeSearchBtn");
      const data=await (await response).json();
      assert.ok(data.hits.length);
    }
    const download=page.waitForEvent('download');
    await page.click('#knowledgeDownloadBtn');
    const {readFile}=await import('node:fs/promises');
    assert.equal(await readFile(await (await download).path(),'utf8'),text);
    console.log("PASS manual consent, Markdown indexing, category and body lookup, download");
  }finally{await browser.close()}
},{compareBaseline:false,requestEnv:(_,env)=>({...env,TASK48_KNOWLEDGE_ENABLED:"true",TASK48_AI_ENABLED:"false"})});
