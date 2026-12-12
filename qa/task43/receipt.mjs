import {chromium} from "playwright";
import assert from "node:assert/strict";
import {withLocalApp} from "../task40/browser-local.mjs";
import {createFeedback, updateAdminFeedback} from "../../functions/_lib/task11-service.mjs";
import {writeFile} from "node:fs/promises";

await withLocalApp(async ({db,after,password,errors})=>{
  const admin={id:"t40owner",username:"t40owner",is_super_admin:true};
  const user={id:"t40learner",username:"t40learner"};
  const {feedback}=await createFeedback(db,user,{type:"feature_suggestion",title:"支持在工作流中检查提醒",content:"提交人说明"});
  await updateAdminFeedback(db,admin,{feedback_id:feedback.id,status:"accepted",admin_note:"不可见的测试备注",reply:"已记录，感谢建议。",roadmap_id:"workflow"});
  const browser=await chromium.launch({channel:"msedge"});
  const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:"block",colorScheme:"dark",reducedMotion:"reduce",recordVideo:{dir:".wrangler/task43"}});
  const page=await ctx.newPage();
  page.setDefaultTimeout(15000);
  const tap=selector=>page.locator(selector).first().tap();
  const shot=async key=>{
    await page.waitForTimeout(300);
    await page.screenshot({path:"docs/task43/"+key+".png"});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  };
  await page.addLocatorHandler(page.locator("#siteMessageCloseBtn"),()=>tap("#siteMessageCloseBtn"));
  await page.addInitScript(()=>{
    window.times=[];
    document.addEventListener("click",e=>{
      const control=e.target.closest("button,summary");
      if(!control)return;
      const start=performance.now();
      const name=control.id||control.className;
      requestAnimationFrame(()=>window.times.push({name,ms:+(performance.now()-start).toFixed(1)}));
    },true);
  });
  try {
    await page.goto(after+"/login");
    await page.fill("#usernameInput",user.username);
    await page.fill("#secretInput",password);
    await tap("#loginSubmitBtn");
    await page.waitForFunction(()=>document.querySelector("#accountBadge")?.textContent.includes("t40learner"));
    await tap("#notificationBellBtn");
    await page.getByText("管理员已回复你的反馈",{exact:true}).first().tap();
    await tap('[data-nc-action-route^="/feedback/"]');
    await page.getByText("管理员回复 · 已记录，感谢建议。",{exact:true}).waitFor();
    assert.ok(!(await page.locator("#myFeedbackList").innerText()).includes("不可见的测试备注"));
    await page.getByText("管理员回复 · 已记录，感谢建议。",{exact:true}).scrollIntoViewIfNeeded();
    await shot("mobile-reply");
    await page.getByText("补充说明",{exact:true}).first().tap();
    await page.fill("[data-supplement] textarea","补充操作步骤");
    await tap("[data-supplement] button");
    await page.getByText("补充操作步骤",{exact:true}).first().waitFor();
    await shot("mobile-supplement");
    await tap("#feedbackVotingTab");
    const vote=page.locator("[data-feedback-vote]");
    for(const target of [true,false]){
      await vote.tap();
      await page.waitForSelector('[data-feedback-vote][aria-pressed="'+target+'"]');
      if(target)await shot("mobile-vote");
    }
    await tap("#feedbackSubmitTab");
    await shot("mobile-form");
    await tap('[data-close-modal="feedbackModal"]');
    await tap("#siteNavToggle");await tap("#sidebarCollapseBtn");
    await writeFile("docs/task43/mobile-frames.json",JSON.stringify(await page.evaluate(()=>window.times),null,2));
    assert.deepEqual(errors,[]);
  } catch(e) {await page.screenshot({path:".wrangler/receipt-error.png"});throw e}
  finally {await ctx.close();await page.video().saveAs(".wrangler/receipt.webm");await browser.close()}
},{compareBaseline:false});
