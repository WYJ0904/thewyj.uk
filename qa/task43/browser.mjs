import {chromium} from "playwright";
import {withLocalApp} from "../task40/browser-local.mjs";
import assert from "node:assert/strict";
import {writeFile} from "node:fs/promises";
const dir="docs/task43/";
await withLocalApp(async ({after,password,errors})=>{
 const browser=await chromium.launch({channel:"msedge"});
 const metrics={};
 const ctx=await browser.newContext({viewport:{width:1440,height:960},recordVideo:{dir:".wrangler/task43"},serviceWorkers:"block"});
 const p=await ctx.newPage();
 p.setDefaultTimeout(15000);
 await p.addLocatorHandler(p.locator("#siteMessageCloseBtn"),async()=>p.click("#siteMessageCloseBtn"));
 const click=sel=>p.locator(sel).first().click();
 const shot=async name=>{
   await p.waitForTimeout(350);
   await p.screenshot({path:dir+name+".png"});
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 };
 const time=async (key,fn)=>{const start=performance.now();await fn();metrics[key]=Math.round(performance.now()-start);console.log(key,metrics[key])};
 p.on("pageerror",e=>console.error(e.message));
 p.on("response",r=>{if(!r.ok()&&r.status()>=400) console.log(r.status(),new URL(r.url()).pathname)});
 const login=async user=>{
   await p.goto(after+"/login");
   await p.fill("#usernameInput",user);
   await p.fill("#secretInput",password);
   await click("#loginSubmitBtn");
   await p.waitForFunction(u=>document.querySelector("#accountBadge")?.textContent.includes(u),user);
 };
 const toggle=async()=>{
   const button=p.locator("#sidebarCollapseBtn");
   for(let i=0;i<4;i++){
     await button.click();
     await p.waitForTimeout(430);
     assert.equal(await button.getAttribute("aria-expanded"),String(Boolean(i%2)));
   }
 };
 try{
  await time("log",async()=>{await p.goto(after+"/changelog");await p.waitForSelector("#changelogList article")});
  await shot("web");await toggle();
  await time("plans",async()=>{await click('a[href*="view=roadmap"]');await p.waitForSelector("#productUpdates article")});
  await shot("plans");
  await time("filter",async()=>{await click("#productUpdates .ds-select-trigger");await p.getByRole("option",{name:"已上线"}).click()});
  await click('a[href*="view=android"]');await p.waitForSelector("#productUpdates article");await shot("android");
  await login("t40learner");await toggle();
  await click("#accountMenu summary");
  await time("feedback",async()=>{await click("#feedbackBtn");await p.waitForSelector("#feedbackForm")});
  await click(".ds-select-host:has(#feedbackType) .ds-select-trigger");await p.getByRole("option",{name:"Bug 报告"}).click();
  await p.fill("#feedbackTitleInput","侧边栏展开按钮移出屏幕");
  await p.fill("#feedbackContent","边缘滑动中断，切回桌面后折叠。<b>保留原文</b>");
  await shot("submit");await click("#submitFeedbackBtn");
  await p.waitForSelector("#myFeedbackList article");await click(".receipt summary");await shot("receipt");
  assert.equal(await p.locator("#myFeedbackList b").count(),0);
  await click('[data-close-modal="feedbackModal"]');await toggle();
  await click("#accountMenu summary");await click("#logoutBtn");
  await p.waitForFunction(()=>document.querySelector("#accountMenu").classList.contains("hidden"));
  await login("t40owner");
  await p.goto(after+"/admin");await click("#adminFeedbackTab");
  await click("[data-feedback-detail]");
  await p.fill("[data-reply]","已复现，正在验证窗口切换。");
  await p.fill("#adminDetailDrawer [data-feedback-admin-note]","仅管理可见");
  await p.selectOption("#adminDetailDrawer [data-feedback-admin-status]","testing");
  await shot("review");
  await time("review",async()=>{await click("[data-drawer-feedback-save]");await p.getByText("反馈状态与备注已保存").first().waitFor()});
  await click('[data-close-modal="adminDetailDrawer"]');
  await click("#planManager summary");
  await p.fill("#editPlan [name=title]","导航体验");
  await p.fill("#editPlan [name=module]","工作空间");
  await p.fill("#editPlan [name=description]","改善切换窗口时的导航。");
  await click("#previewPlan");await shot("editor");
  await click("#editPlan [value=draft]");await p.waitForSelector("#editPlan [value=publish]");
  p.on("dialog",d=>d.accept());
  await click("#editPlan [value=publish]");await p.waitForSelector("#editPlan [value=withdraw]");
  await click("#editPlan [value=withdraw]");await p.waitForSelector("#editPlan [value=draft]");
  for(const width of [768,390]){
   await p.setViewportSize({width,height:844});
   await p.emulateMedia({colorScheme:"dark",reducedMotion:"reduce"});
   await p.goto(after+"/changelog?view=roadmap");
   await p.waitForSelector("#productUpdates article");
   await shot("plans-"+width);
   for(let i=0;i<3;i++){await click("#siteNavToggle");await click("#sidebarCollapseBtn")}
  }
  await writeFile(dir+"timings.json",JSON.stringify(metrics,null,2));
  assert.deepEqual(errors,[]);
 }catch(e){console.error(e.message);await p.screenshot({path:".wrangler/error.png"});throw e}
 finally{await ctx.close();await p.video().saveAs(".wrangler/task43-flow.webm");await browser.close()}
},{compareBaseline:false});
