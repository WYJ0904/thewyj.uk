import {chromium} from "playwright";
import {withLocalApp} from "../task40/browser-local.mjs";
import {mkdir,writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
import {createFeedback, updateAdminFeedback} from "../../functions/_lib/task11-service.mjs";

const dir=".wrangler/task43/layout";
await mkdir(dir,{recursive:true});
const rows=[];
await withLocalApp(async ({db,after,password,errors})=>{
  const admin={id:"t40owner",username:"t40owner",is_super_admin:true};
  const {feedback}=await createFeedback(db,admin,{type:"ux",title:"导航栏在窗口缩放后的状态",content:"切换窗口后检查展开入口。"});
  await updateAdminFeedback(db,admin,{feedback_id:feedback.id,status:"testing",reply:"已确认，正在验证不同窗口宽度。",admin_note:"内部测试"});
  const browser=await chromium.launch({channel:"msedge"});
  const ctx=await browser.newContext({serviceWorkers:"block",hasTouch:true});
  const p=await ctx.newPage();
  p.setDefaultTimeout(18000);
  await p.addLocatorHandler(p.locator("#siteMessageCloseBtn"),()=>p.click("#siteMessageCloseBtn"));
  const click=selector=>p.locator(selector).first().click();
  const measure=async (view,selector,scroll=false)=>{
    const el=p.locator(selector).first();
    await el.waitFor();
    if(scroll)await el.scrollIntoViewIfNeeded();
    await p.waitForTimeout(360);
    const row=await el.evaluate((el,view)=>{
      const r=el.getBoundingClientRect(),root=document.documentElement;
      const f=document.getElementById("siteHelpFooter").getBoundingClientRect();
      return {view,width:innerWidth,theme:root.dataset.theme,dark:matchMedia("(prefers-color-scheme:dark)").matches,
        overflow:root.scrollWidth-innerWidth,inner:el.scrollWidth-el.clientWidth,left:r.left,right:r.right,
        footerDelta:Math.abs(f.x+f.width/2-innerWidth/2),footerHeight:f.height};
    },view);
    rows.push(row);
    const key=[view,row.width,row.dark?"dark":"light"].join("-");
    console.log(key,row.overflow,row.inner,row.left,row.right);
    await p.screenshot({path:dir+"/"+key+".png"});
    assert.ok(row.overflow<=1 && row.inner<=1 && row.left>=-1 && row.right<=row.width+1,key);
    if(process.argv.includes("--footer") && ["web","plans","android"].includes(view)){
      assert.ok(row.footerDelta<=1 && row.footerHeight>0 && (row.width<981||row.footerHeight<=68),key);
    }
  };
  try{
    await p.goto(after+"/login");
    await p.fill("#usernameInput",admin.username);
    await p.fill("#secretInput",password);
    await click("#loginSubmitBtn");
    await p.waitForFunction(()=>document.querySelector("#accountBadge")?.textContent.includes("t40owner"));
    for(const width of [390,768,1440]) {
      await p.setViewportSize({width,height:width===390?844:960});
      await p.goto(after+"/admin");
      await click("#adminFeedbackTab");
      await click("[data-feedback-detail]");
      for(const colorScheme of ["light","dark"]){
        await p.emulateMedia({colorScheme,reducedMotion:colorScheme==="light"?"no-preference":"reduce"});
        await measure("admin","#adminDetailDrawer .modal-panel");
      }
      await click('[data-close-modal="adminDetailDrawer"]');
      await click("#planManager summary");
      await measure("editor","#editPlan",true);
      if(width<981)await click("#siteNavToggle");
      await click("#accountMenu summary");
      await click("#feedbackBtn");
      for(const colorScheme of ["light","dark"]){
        await p.emulateMedia({colorScheme});
        await click("#feedbackSubmitTab");
        await measure("submit","#feedbackForm");
        await click("#feedbackMineTab");
        await p.waitForSelector("#myFeedbackList article");
        const summary=p.locator("#myFeedbackList summary").first();
        if(!await summary.evaluate(el=>el.parentElement.open))await summary.click();
        await measure("mine","#myFeedbackList");
      }
      await click('[data-close-modal="feedbackModal"]');
      for(const [view,path,selector] of [["plans","?view=roadmap","#productUpdates article"],["android","?view=android","#productUpdates article"],["web","","#changelogList article"]]){
        await p.goto(after+"/changelog"+path);
        for(const colorScheme of ["light","dark"]){
          await p.emulateMedia({colorScheme});
          await measure(view,selector);
        }
      }
    }
    assert.deepEqual(errors,[]);
  } catch(e) {await p.screenshot({path:dir+"/error.png"});throw e}
  finally {await writeFile(dir+"/layout.json",JSON.stringify(rows,null,2));await browser.close()}
},{compareBaseline:false});
