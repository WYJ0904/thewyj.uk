import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { chromium } from "playwright";
import { withLocalApp } from "../task40/browser-local.mjs";
import { buildExtractablePdf } from "../task48/pdf-fixtures.mjs";
import { buildDocxFixture } from "../task48/word-fixtures.mjs";

await fs.mkdir(".wrangler/task80",{recursive:true});
await withLocalApp(async ({after,password,errors,db})=>{
  const browser=await chromium.launch({channel:"msedge"});
  const page=await browser.newPage({viewport:{width:1366,height:900},serviceWorkers:"block",locale:"zh-CN"});
  page.setDefaultTimeout(18000);
  const failures=[];
  const consoleTypes=[];
  page.on("console",message=>{
    if(["error","warning"].includes(message.type()))consoleTypes.push(message.text().slice(0,110));
  });
  page.on("pageerror",e=>failures.push(e.message));
  page.on("response",async r=>{
    if(r.status()===401)console.log("unauthorized",new URL(r.url()).pathname);
    if(r.url().includes("/api/knowledge/")&&!r.ok())console.log("knowledge error",r.status(),(await r.json()).code);
  });
  try {
    await page.goto(after+"/login");
    await page.fill("#usernameInput","t40owner");
    await page.fill("#secretInput",password);
    await page.click("#loginSubmitBtn");
    await page.locator("#dashboardGreeting").filter({hasText:"t40owner"}).waitFor();
    await page.waitForFunction(()=>document.documentElement.dataset.bootState==="ready"&&!document.body.classList.contains("auth-transition-active"));
    await page.waitForTimeout(650);
    for(const id of ["siteMessageAcknowledgeBtn","siteMessageCloseBtn"]){
      const el=page.locator("#"+id); if(await el.isVisible())await el.click();
    }
    await page.locator('#v3Sidebar [data-v3-nav="knowledge"]').click();
    await page.locator('#knowledgeStatusPill[data-tone="success"]').waitFor();
    const root=page.locator("#knowledgeStudyCards");
    await root.waitFor();
    assert.equal(new URL(page.url()).origin,after);
    assert.ok((await page.title()).trim());
    assert.equal(await page.locator("vite-error-overlay,webpack-dev-server-client-overlay").count(),0);
    const files=[
      ["rain.txt","text/plain",Buffer.from("Although the rain stopped, the river continued to rise.")],
      ["bridge.md","text/markdown",Buffer.from("bridge: a structure over water\n\nWe crossed the bridge before sunrise.")],
      ["garden.pdf","application/pdf",Buffer.from(buildExtractablePdf([["Wildflowers bloom in this garden."],["After sunset, the bright lanterns glow."]]))],
      ["cloud.docx","application/vnd.openxmlformats-officedocument.wordprocessingml.document",Buffer.from(buildDocxFixture({paragraphs:["While we walked, clouds drifted over the hill."]}))]
    ];
    await page.setInputFiles("#knowledgeFileInput",files.map(([name,mimeType,buffer])=>({name,mimeType,buffer})));
    await page.click("#knowledgeUploadBtn");
    await page.waitForFunction(()=>document.querySelectorAll(".study-files input").length===4,null,{timeout:90000});
    const press=key=>root.locator('[data-study="'+key+'"]').first().click();
    await root.locator(":scope > summary").click();
    for(const input of await root.locator(".study-files input").all())await input.check();
    await press("ruleDraft");
    await root.locator('[data-study="duplicates"]').waitFor();
    await press("checkAll");
    await root.locator('[data-study="selected"][aria-pressed=true]').first().waitFor();
    await press("remove");await root.locator('[data-study="undoRemove"]').waitFor();
    await press("undoRemove");await root.locator('[data-study="undoRemove"]').waitFor({state:'detached'});
    const download=page.waitForEvent('download');await press("exportCards");assert.match((await download).suggestedFilename(),/json$/);
    await press("jobs");await root.locator('.study-card [data-study="drafts"]').first().waitFor();
    await press("drafts");await root.locator('[data-study="drafts"]').nth(1).click();
    await root.locator('[data-study="drop"]').waitFor();page.once('dialog',d=>d.accept());await press('drop');
    await root.locator('[data-study="drop"]').waitFor({state:'detached'});
    console.log("PASS persisted draft, batch select, removal and undo, export, jobs, reopen, deletion");
    await press("preview");
    const cards=root.locator(".study-card");
    await cards.first().waitFor();
    const labels=await root.locator('[data-study="source"]').allTextContents();
    for(const [file] of files)assert.ok(labels.some(t=>t.includes(file.split(".")[0])),file);
    const selected=cards.filter({hasText:"sunset"}).first();
    await selected.locator("input").check();
    const title="Describe the lights after sunset";
    await selected.locator('[data-field="front"]').fill(title);
    await selected.locator('[data-field="back"]').fill("bright lanterns");
    await selected.locator('[data-study="up"]').click();
    assert.equal(await selected.locator('[data-field="front"]').inputValue(),title);
    const size=await cards.count();
    await cards.last().locator('[data-study="remove"]').click();
    assert.equal(await cards.count(),size-1);
    assert.equal(await db.prepare("SELECT count(*) AS n FROM task80_review").first("n"),0);
    for(const lang of ["en","ja","zh-CN"]){
      await page.selectOption("#sidebarLanguage select",lang);
      await page.waitForFunction(lang=>document.documentElement.lang===lang,lang);
      assert.equal(await selected.locator('[data-field="front"]').inputValue(),title);
      assert.equal(await selected.locator("input").isChecked(),true);
    }
    page.once("dialog",dialog=>dialog.dismiss());
    const firstDoc=root.locator(".study-files input").first();
    await firstDoc.click();
    assert.equal(await firstDoc.isChecked(),true);
    assert.equal(await selected.locator('[data-field="front"]').inputValue(),title);
    const filter=root.locator('[data-study="filter"]');
    await filter.selectOption("word");
    assert.equal(await selected.isVisible(),false);
    assert.equal(await root.locator(".study-card:visible").count(),1);
    await press("save");
    assert.equal(await db.prepare("SELECT count(*) AS n FROM task80_review").first("n"),0);
    await filter.selectOption("");
    assert.equal(await selected.locator("input").isChecked(),true);
    const duplicate=cards.last();
    await duplicate.locator('[data-field="front"]').fill("  "+title.toUpperCase());
    await duplicate.locator('[data-field="back"]').fill("bright lanterns");
    await duplicate.locator("[data-study-note]").filter({hasText:"重复"}).waitFor();
    await page.route("**/api/knowledge/cards",route=>route.fulfill({
      status:409,contentType:"application/json",body:JSON.stringify({ok:false,code:"cards_unavailable"})
    }),{times:1});
    await press("save");
    await root.locator('[role="status"]').filter({hasText:"操作未完成"}).waitFor();
    assert.equal(await selected.locator("input").isChecked(),true);
    assert.equal(await selected.locator('[data-field="back"]').inputValue(),"bright lanterns");
    assert.equal(await db.prepare("SELECT count(*) AS n FROM task80_review").first("n"),0);
    const saved=page.waitForResponse(r=>r.url()===after+"/api/knowledge/cards");
    await press("save");
    await root.locator('[role="status"]').filter({hasText:"新增 1"}).waitFor();
    const response=await saved;
    assert.match(response.headers()["cache-control"],/no-store/);
    const headers=Object.fromEntries(Object.entries(response.request().headers()).filter(([k])=>/^authorization$|^x-/.test(k)));
    const due=async()=>{
      const res=await page.request.get(after+"/api/learning/review?language=english",{headers});
      assert.equal(res.status(),200);
      return (await res.json()).document_cards;
    };
    const entries=await due();
    assert.equal(entries.length,1);
    assert.deepEqual(Object.keys(entries[0]).sort(),["id","review_priority"]);
    // Confirm another authenticated page can read the same queue. No storage state is written to disk.
    const other=await browser.newContext({extraHTTPHeaders:headers,storageState:await page.context().storageState()});
    try{
      const queue=await other.request.get(after+"/api/learning/review?language=english");
      assert.equal(queue.status(),200);
      assert.deepEqual((await queue.json()).document_cards,entries);
    }finally{await other.close();}
    await press("queue");
    await root.locator('[data-study="check"]').waitFor();
    assert.ok((await root.innerText()).includes(title));
    await root.locator("input[type=text]").fill("wrong");
    await press("check");
    await root.locator("b").filter({hasText:"bright lanterns"}).waitFor();
    await press("source");
    await page.locator('.kb-chunk-card.is-target[data-page="2"]').waitFor();
    assert.deepEqual(await due(),[]);
    assert.equal((await db.prepare("SELECT revision FROM task80_review").first()).revision,1);
    for(const lang of ["en","ja","zh-CN"]){
      await page.setViewportSize({width:1366,height:900});
      await page.selectOption("#sidebarLanguage select",lang);
      await page.waitForFunction(lang=>document.documentElement.lang===lang,lang);
      assert.equal(await root.locator(":scope > summary").textContent(),{en:"Study cards",ja:"資料からカード作成","zh-CN":"资料制卡"}[lang]);
      for(const width of [1366,390]){
        await page.setViewportSize({width,height:852});
        if(await page.locator("#knowledgeDetailBackMobileBtn").isVisible())await page.click("#knowledgeDetailBackMobileBtn");
        if(!await root.evaluate(el=>el.open))await root.locator(":scope > summary").click();
        if(!await root.locator(".study-files input:checked").count())await root.locator(".study-files input").first().check();
        await press("preview");
        await cards.first().waitFor();
        const field=cards.first().locator('[data-field="back"]');
        await field.fill("日本語と英語 · "+lang);
        await field.press("Tab");
        assert.equal(await field.inputValue(),"日本語と英語 · "+lang);
        assert.ok(await root.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
        await root.scrollIntoViewIfNeeded();
        await page.screenshot({path:".wrangler/task80/"+lang+"-"+width+".png"});
      }
    }
    assert.deepEqual(failures,[]);assert.deepEqual(errors,[]);
    console.log("synthetic browser console",consoleTypes);
    console.log("PASS real upload, four formats, edits, selection, move/remove, discard protection, duplicate comparison, simulated 409 then real save, wrong answer, PDF page 2, six layouts");
  }catch(e){
    await page.screenshot({path:".wrangler/task80/debug.png"});
    console.log(await page.locator("#knowledgeUploadStatus,#knowledgeStatusPill,#knowledgeStudyCards [role=status]").allTextContents(),failures,errors);
    throw e;
  }finally{await browser.close();}
},{compareBaseline:false,requestEnv:(_,env)=>({...env,TASK80_CARDS:"1",TASK48_KNOWLEDGE_ENABLED:"true",TASK48_AI_ENABLED:"false",WORKERS_AI_ENABLED:"false"})});
