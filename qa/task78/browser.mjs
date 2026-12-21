import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { withLocalApp } from "../task40/browser-local.mjs";
import { seedStudy } from "./fixture.mjs";

await mkdir(".wrangler/task78",{recursive:true});
await withLocalApp(async ({env,after,password,errors,db}) => {
  await seedStudy(env);
  const browser=await chromium.launch({channel:"msedge"});
  try {
    for(const width of [390,1366]) {
      const ctx=await browser.newContext({viewport:{width,height:900}, locale:"zh-CN",
        hasTouch:width===390,isMobile:width===390,serviceWorkers:"block",
        permissions:["clipboard-read","clipboard-write"]});
      const page=await ctx.newPage();
      page.setDefaultTimeout(15000);
      page.on("pageerror",e=>errors.push(e.message));
      page.on("response",r=>{ if(r.status()>=400 && r.url().includes("/api/public/"))console.log(new URL(r.url()).pathname,r.status()); });
      const fill=(s,v)=>page.locator(s).fill(v);
      await page.addLocatorHandler(page.locator("#siteMessageCloseBtn"),()=>page.click("#siteMessageCloseBtn"));
      try {
        await page.goto(after+"/u/atlas-study/blog/biology");
        await page.waitForSelector("#copyStudyText");
        await page.click("#copyStudyText");
        assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/cell/);
        assert.equal(await page.locator("#saveStudyDraft").count(),0);
        await page.click('[data-pub-report="post"]');
        await page.selectOption("#publicReportReason","spam");
        const report=page.waitForResponse(r=>r.url().endsWith("/api/public/reports"));
        await page.click('#publicReportForm button[type="submit"]');
        assert.equal((await (await report).json()).review,"closed");
        if (width===390) {
          await page.click('[data-pub-report="post"]');
          await page.selectOption("#publicReportReason","copyright");
          const claim=page.waitForResponse(r=>r.url().endsWith("/api/public/reports"));
          await page.click('#publicReportForm button[type="submit"]');
          assert.equal((await (await claim).json()).review,"manual");
        }
        await page.goto(after+"/login");
        await fill("#usernameInput","t40other");
        await fill("#secretInput",password);
        await page.click("#loginSubmitBtn");
        await page.locator("#dashboardGreeting").filter({hasText:"t40other"}).waitFor();
        const authorized=page.waitForRequest(r=>r.url().endsWith("/api/profile/me") && r.method()==="GET");
        for(const [lang,word,copy] of [["zh-CN","词单","复制正文"],["en","Word list","Copy text"],["ja","単語リスト","本文をコピー"]]) {
          await page.goto(after+"/profile");
          if(lang==="zh-CN"){
            const headers=await (await authorized).allHeaders();
            assert.equal((await page.request.get(after+"/api/admin/public-content/reports",{headers})).status(),403);
          }
          if(await page.getAttribute("html","lang")!==lang) {
            await page.locator("#sidebarLanguage select").evaluate((select,value)=>{
              select.value=value;select.dispatchEvent(new Event("change",{bubbles:true}));
            },lang);
            await page.waitForFunction(value=>document.documentElement.lang===value,lang);
            await page.reload();
          }
          await page.click("#profileNewPostBtn");
          const list=page.locator('[data-study-kind="aeris-word-list"]');
          await list.waitFor();
          assert.equal(await list.innerText(),word);
          await list.click();
          assert.equal(await page.inputValue("#profilePostCategoryInput"),"aeris-word-list");
          await page.click('[data-study-kind="aeris-study-note"]');
          assert.equal(await page.inputValue("#profilePostCategoryInput"),"aeris-study-note");
          await page.goto(after+"/u/atlas-study/blog");
          await page.selectOption("#pubBlogCategorySelect","aeris-word-list");
          await page.click('.pub-post-list a[href$="/biology"]');
          await page.waitForSelector("#copyStudyText");
          assert.equal(await page.innerText("#copyStudyText"),copy);
          assert.equal(await page.locator(".study-definitions dt").count(),2);
          assert.equal(await page.locator(".pub-article-lead").count(),0);
          assert.equal(await page.locator(".study-material-picker").evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
          await page.screenshot({path:`.wrangler/task78/${lang}-${width}.png`});
          if(lang==="zh-CN") {
            const copies=[];
            page.on("request",r=>{if(r.url().endsWith("/api/profile/posts")&&r.method()==="POST")copies.push(r);});
            const dismissed=page.waitForEvent("dialog");
            const preview=page.waitForResponse(r=>r.url().endsWith("/api/profile/copy-preview"));
            const firstClick=page.click("#saveStudyDraft");
            assert.equal((await preview).status(),200);
            await (await dismissed).dismiss();
            await firstClick;
            await page.waitForFunction(()=>document.getElementById("saveStudyDraft")?.disabled===false);
            assert.equal(await page.isEnabled("#saveStudyDraft"),true);
            assert.equal(copies.length,0);
            const saved=page.waitForResponse(r=>r.url().endsWith("/api/profile/posts") && r.request().method()==="POST");
            page.once("dialog",dialog=>dialog.accept());
            await page.click("#saveStudyDraft");
            const result=await (await saved).json();
            assert.equal(copies.length,1);
            assert.equal(result.post?.visibility,"private",result.code);
          }
        }
        console.log("PASS",width);
      }catch(e){
        console.log("Failed at",page.url(),await page.getAttribute("html","lang"),errors);
        await page.screenshot({path:".wrangler/task78/failure.png"});
        throw e;
      }finally{await ctx.close()}
    }
    const staff=await browser.newPage({viewport:{width:1366,height:900},serviceWorkers:"block"});
    staff.setDefaultTimeout(18000);
    staff.on("pageerror",e=>errors.push(e.message));
    staff.on("dialog", async dialog=>dialog.accept("Synthetic manual review"));
    await staff.addLocatorHandler(staff.locator("#siteMessageCloseBtn"),()=>staff.click("#siteMessageCloseBtn"));
    await staff.goto(after+"/login");
    await staff.fill("#usernameInput","t40owner");
    await staff.fill("#secretInput",password);
    await staff.click("#loginSubmitBtn");
    await staff.locator("#dashboardGreeting").filter({hasText:"t40owner"}).waitFor();
    await staff.goto(after+"/admin");
    await staff.click("#adminPublicContentTab");
    const queue = staff.locator("#adminPublicContentList");
    await queue.locator("a[href$='/biology']").first().waitFor();
    const review=await db.prepare("SELECT id FROM task50_reports WHERE reason='copyright' AND status='open'").first();
    assert.ok(review);
    await staff.screenshot({path:".wrangler/task78/review.png"});
    for (const [action,status] of [["takedown_post",404],["restore_post",200]]) {
      const done=staff.waitForResponse(r=>r.url().endsWith("/api/admin/public-content/moderate"));
      await queue.locator(`[data-pub-mod="${action}"][data-report="${review.id}"]`).click();
      assert.equal((await done).status(),200);
      assert.equal((await staff.request.get(after+"/api/public/u/atlas-study/posts/biology")).status(),status);
    }
    await staff.close();
    console.log("PASS owner review and restore");
    assert.deepEqual(errors,[]);
    assert.equal((await db.prepare("SELECT count(*) AS n FROM task50_posts WHERE user_id='t40other' AND status='draft' AND visibility='private'").first()).n,2);
  } finally {await browser.close()}
},{compareBaseline:false,requestEnv:(_,env)=>({...env,TASK50_PUBLIC_PROFILE_ENABLED:"true",TASK78_PUBLIC_STUDY:"1"})});
