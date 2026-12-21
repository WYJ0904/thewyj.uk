import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { chromium } from "playwright";
import { withLocalApp } from "../task40/browser-local.mjs";

await fs.mkdir(".wrangler/task83a",{recursive:true});
await withLocalApp(async ({after,password,errors,db})=>{
  await db.exec("UPDATE task71_control SET enabled=1");
  const inventory=()=>db.prepare("SELECT COALESCE(SUM(bytes*(1-reserved)),0) used,COALESCE(SUM(bytes*reserved),0) held FROM task71_inventory WHERE subject='t40owner'").first();
  const before=await inventory();
  const browser=await chromium.launch({channel:"msedge"});
  const context=await browser.newContext({viewport:{width:1366,height:900},serviceWorkers:"block",locale:"zh-CN"});
  const page=await context.newPage();
  page.setDefaultTimeout(30000);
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
    const root=page.locator("#knowledgeClip");
    await root.locator("summary").click();
    const code=await root.locator("textarea[readonly]").inputValue();
    const source=await page.context().newPage();
    await source.route("https://fixture.invalid/**",route=>route.fulfill({contentType:"text/html",
      body:'<title>Alpine garden</title><article><p>Fresh mountain air</p><b hidden>secret</b><nav>skip</nav><p>Blue flowers</p><h2>Guide</h2><ul><li>Trail</li></ul><table><tr><td>A</td><td>B</td></tr></table><input value="private"></article>'}));
    await source.goto("https://fixture.invalid/article?secret=123#session");
    const popup=source.waitForEvent("popup");
    await source.evaluate(code=>{
      const range=document.createRange();range.selectNodeContents(document.querySelector("p"));
      getSelection().addRange(range);
      location.href=code;
    },code);
    const dest=await popup;
    dest.setDefaultTimeout(30000);
    const panel=dest.locator("#knowledgeClip");
    await dest.waitForFunction(()=>document.querySelector('[data-clip="title"]')?.value==="Alpine garden");
    assert.equal(await panel.locator('[data-clip="url"]').inputValue(),"https://fixture.invalid/article");
    assert.equal(await panel.locator('[data-clip="selection"]').inputValue(),"Fresh mountain air");
    assert.equal(await panel.locator('[data-clip="body"]').inputValue(),"Fresh mountain air\nBlue flowers\n## Guide\n• Trail\nA\tB");
    assert.equal(await db.prepare("SELECT count(*) n FROM task48_knowledge_documents").first("n"),0);
    await source.close();
    await dest.close();
    await root.locator('[data-clip="url"]').fill("javascript:alert(1)");
    await root.locator("button.primary").click();
    assert.ok((await root.locator(':scope > div > [role="status"]').textContent()).length);
    await root.locator('[data-clip="url"]').fill("https://example.test/guide?private=1#abc");
    await root.locator('[data-clip="title"]').fill("Synthetic mountain guide");
    await root.locator('[data-clip="selection"]').fill("Clip selection evergreen");
    await root.locator('[data-clip="body"]').fill("Clouds and forests near the summit.\n<script>alert(1)</script>");
    await root.locator('input[type=file]').setInputFiles({name:"bad.png",mimeType:"image/png",buffer:Buffer.from("<svg/>")});
    await page.waitForFunction(()=>!document.querySelector("#knowledgeClip>div").inert);
    assert.ok(await root.locator("img").isHidden());
    const image=Buffer.from(await page.evaluate(()=>{
      const c=document.createElement("canvas");
      c.getContext("2d").fillRect(0,0,20,20);return c.toDataURL().split(",")[1];
    }),"base64");
    await root.locator('input[type=file]').setInputFiles({name:"clip.png",mimeType:"image/png",buffer:image});
    await root.locator("img").waitFor();
    for(const [lang,title] of [["en","Web clip"],["ja","ウェブクリップ"],["zh-CN","网页剪藏"]]){
      await page.setViewportSize({width:1366,height:900});
      await page.selectOption("#sidebarLanguage select",lang);
      await root.locator("summary").filter({hasText:title}).waitFor();
      for(const width of [1366,390]){
        await page.setViewportSize({width,height:860});
        await root.scrollIntoViewIfNeeded();
        assert.ok(await root.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
        await root.screenshot({path:".wrangler/task83a/"+lang+width+".png"});
      }
    }
    await root.locator("button.primary").click();
    await page.click("#knowledgeUploadBtn");
    await page.locator('#knowledgeUploadStatus[data-tone="success"]').waitFor({timeout:100000});
    const doc=await db.prepare("SELECT * FROM task48_knowledge_documents").first();
    assert.match(doc.file_name,/^aeris-clip-[a-f0-9-]{36}\.docx$/);
    assert.equal(doc.doc_type,"docx");assert.equal(doc.status,"indexed");assert.ok(doc.size_bytes>image.length);
    const rows=await db.prepare("SELECT content_text FROM task48_knowledge_chunks").all();
    const text=rows.results.map(x=>x.content_text).join(" ");
    for(const s of ["Synthetic mountain guide","Clip selection evergreen","Clouds and forests","https://example.test/guide"])assert.ok(text.includes(s),s);
    assert.ok(!text.includes("private=1"));
    assert.deepEqual(await inventory(),{used:before.used+doc.size_bytes,held:before.held});
    assert.equal(await db.prepare("SELECT count(*) n FROM task70_ai").first("n"),0);
    const clip=await db.prepare("SELECT id,doc_id,status FROM task83_clips").first();
    assert.equal(clip.doc_id,doc.id);assert.equal(clip.status,"active");
    const shelf=k=>root.locator('[data-shelf="'+k+'"]');
    const card=root.locator('.clip-shelf');
    await shelf('browse').click();
    await shelf('detail').click();
    await card.locator('input[name=tags]').fill('Cloud, Archive');
    await card.locator('input[name=progress]').fill('35');
    await card.locator('input[name=favorite]:visible').check();
    await shelf('saveMeta').click();
    await page.waitForFunction(()=>document.querySelector('[name=progress]')?.value==='35'&&!document.querySelector('.clip-shelf').inert);
    const meta=await db.prepare("SELECT reading_progress,favorite FROM task83_clips WHERE id=?").bind(clip.id).first();
    assert.deepEqual(meta,{reading_progress:35,favorite:1});
    await shelf('annotate').click();
    await card.locator('[name=annotation]').fill('Synthetic highlight');
    await shelf('saveAnnotation').click();
    await card.getByText('Synthetic highlight',{exact:true}).waitFor();
    await shelf('editAnnotation').click();
    await card.locator('[name=annotation]').fill('Offline edit');
    await context.setOffline(true);await shelf('saveAnnotation').click();
    assert.equal(await db.prepare("SELECT note_body FROM task83_clip_annotations").first("note_body"),"Synthetic highlight");
    await context.setOffline(false);
    await card.getByText('Offline edit',{exact:true}).waitFor();
    await shelf("versions").click();
    await shelf("version").waitFor();
    await card.screenshot({path:".wrangler/task83a/cloud.png"});
    await shelf('back').click();
    const saved=root.locator("details");
    await saved.locator("summary").click();
    await context.setOffline(true);
    await saved.locator("textarea").fill("Alpine journal");
    await root.locator("input[type=search]").fill("journal");
    await saved.locator("summary").click();
    assert.equal(await saved.locator("textarea").inputValue(),"Alpine journal");
    assert.match(await saved.locator("p").innerText(),/Clouds and forests/);
    assert.equal(await saved.locator("a").getAttribute("href"),"https://example.test/guide");
    await page.screenshot({path:".wrangler/task83a/offline.png"});
    await context.setOffline(false);
    await root.locator('[data-clip="title"]').fill("Draft before reload");
    await page.reload();
    await root.locator("input[type=search]").waitFor();
    assert.equal(await root.locator('[data-clip="title"]').inputValue(),"Draft before reload");
    await saved.locator("summary").click();
    assert.equal(await saved.locator("textarea").inputValue(),"Alpine journal");
    assert.equal(await db.prepare("SELECT count(*) n FROM task83_clip_notes").first("n"),0);
    const sync=page.waitForResponse(r=>r.url().endsWith("/api/knowledge/clip-note"));
    await saved.getByRole("button",{name:"同步笔记"}).click();
    assert.equal((await sync).status(),200);
    assert.equal(await db.prepare("SELECT body FROM task83_clip_notes").first("body"),"Alpine journal");
    const other=await context.newPage();
    await other.goto(page.url());
    const otherRoot=other.locator("#knowledgeClip");
    await otherRoot.locator(":scope > summary").click();
    await otherRoot.locator("details summary").click();
    assert.equal(await otherRoot.locator("details textarea").inputValue(),"Alpine journal");
    await other.close();
    await root.locator("section input[type=password]").fill("local-only-test");
    await root.getByRole("button",{name:"加密保存正文"}).click();
    await page.waitForFunction(()=>!!localStorage.getItem("kb.clip.offline.v1"));
    await page.locator("#logoutBtn").evaluate(b=>b.click());
    await page.waitForFunction(()=>!localStorage.getItem("wyjAccountSession"));
    assert.equal(await page.evaluate(()=>localStorage.getItem("kb.clip.offline.v1")),null);
    assert.equal(await page.evaluate(()=>sessionStorage.getItem("kb.clip.v1.t40owner")),null);
    console.log("PASS authorized offline save and logout purge");
    console.log("PASS explicit note sync and independent tab readback");
    assert.deepEqual(errors,[]);assert.deepEqual(failures,[]);
    console.log("PASS cross-origin bookmark, stripped source, consent, PNG in DOCX, Task48 indexing, six layouts",doc.size_bytes);
  }catch(error){
    for(const p of page.context().pages()){
      console.log(new URL(p.url()).pathname,await p.locator("#knowledgeUploadStatus,#knowledgeClip [role=status]").allTextContents(),failures,errors);
      await p.screenshot({path:".wrangler/task83a/debug"+page.context().pages().indexOf(p)+".png"});
    }
    throw error;
  }finally{await browser.close();}
},{compareBaseline:false,requestEnv:(_,env)=>({...env,TASK83_CLIP:"1",TASK83_NOTES:"1",TASK48_KNOWLEDGE_ENABLED:"true",TASK48_AI_ENABLED:"false",WORKERS_AI_ENABLED:"false"})});
