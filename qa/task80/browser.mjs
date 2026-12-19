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
  page.on("pageerror",e=>failures.push(e.message));
  page.on("response",async r=>{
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
    await root.locator("summary").click();
    for(const input of await root.locator(".study-files input").all())await input.check();
    await press("preview");
    const cards=root.locator(".study-card");
    await cards.first().waitFor();
    const labels=await root.locator('[data-study="source"]').allTextContents();
    for(const [file] of files)assert.ok(labels.some(t=>t.includes(file.split(".")[0])),file);
    const selected=cards.filter({hasText:"sunset"}).first();
    await selected.locator("input").check();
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
    await press("queue");
    await root.locator('[data-study="check"]').waitFor();
    await root.locator("input[type=text]").fill("wrong");
    await press("check");
    await press("source");
    await page.locator('.kb-chunk-card.is-target[data-page="2"]').waitFor();
    assert.deepEqual(await due(),[]);
    assert.equal((await db.prepare("SELECT revision FROM task80_review").first()).revision,1);
    for(const lang of ["en","ja","zh-CN"]){
      await page.setViewportSize({width:1366,height:900});
      await page.selectOption("#sidebarLanguage select",lang);
      await page.waitForFunction(lang=>document.documentElement.lang===lang,lang);
      assert.equal(await root.locator("summary").textContent(),{en:"Study cards",ja:"資料からカード作成","zh-CN":"资料制卡"}[lang]);
      for(const width of [1366,390]){
        await page.setViewportSize({width,height:852});
        if(await page.locator("#knowledgeDetailBackMobileBtn").isVisible())await page.click("#knowledgeDetailBackMobileBtn");
        if(!await root.evaluate(el=>el.open))await root.locator("summary").click();
        if(!await root.locator(".study-files input:checked").count())await root.locator(".study-files input").first().check();
        await press("preview");
        await cards.first().waitFor();
        assert.ok(await root.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
        await root.scrollIntoViewIfNeeded();
        await page.screenshot({path:".wrangler/task80/"+lang+"-"+width+".png"});
      }
    }
    assert.deepEqual(failures,[]);assert.deepEqual(errors,[]);
    console.log("PASS real upload, four formats, consent, wrong answer, PDF page 2, six layouts");
  }catch(e){
    await page.screenshot({path:".wrangler/task80/debug.png"});
    console.log(await page.locator("#knowledgeUploadStatus,#knowledgeStatusPill,#knowledgeStudyCards [role=status]").allTextContents(),failures,errors);
    throw e;
  }finally{await browser.close();}
},{compareBaseline:false,requestEnv:(_,env)=>({...env,TASK80_CARDS:"1",TASK48_KNOWLEDGE_ENABLED:"true",TASK48_AI_ENABLED:"false",WORKERS_AI_ENABLED:"false"})});
