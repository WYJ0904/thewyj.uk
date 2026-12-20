import {withLocalApp} from "../task40/browser-local.mjs";
import {chromium} from "playwright";
import assert from "node:assert/strict";
await withLocalApp(async({after,password,db,errors})=>{
  const browser=await chromium.launch({channel:"msedge"});
  try{
    const p=await browser.newPage({locale:"en",viewport:{width:390,height:844},colorScheme:"dark",isMobile:true,hasTouch:true,serviceWorkers:"block"});
    p.on("pageerror",e=>errors.push(e.message));
    const responses=[];
    p.on("response",r=>{
      if(/\/api\/(security\/stepup|admin\/membership\/(issue|revoke))$/.test(r.url()))
        responses.push([new URL(r.url()).pathname,r.status()]);
    });
    p.setDefaultTimeout(20000);
    await p.addLocatorHandler(p.locator("#siteMessageCloseBtn"),()=>p.click("#siteMessageCloseBtn"));
    await p.goto(after+"/login");
    await p.fill("#usernameInput","t40owner");await p.fill("#secretInput",password);
    await p.click("#loginSubmitBtn");await p.locator("#dashboardGreeting").filter({hasText:"t40owner"}).waitFor();
    await p.goto(after+"/admin");
    await p.locator("#adminUserList [data-user-id='t40base'] [data-admin-edit]").first().tap();
    await p.selectOption("#adminMembershipSelect","tools_monthly");
    await p.tap("#membershipGiftEditor summary");
    const step=async()=>{
      await p.fill("#task27Prompt input[name=password]",password);
      await p.click("#task27Prompt button[type=submit]");
    };
    await p.tap("#giftIssue");
    await step();
    await p.locator("[data-revoke-code]").first().waitFor();
    assert.match((await p.innerText("#giftResult")).split(" · ")[1],/^[A-F0-9]{32}$/);
    assert(await p.locator("#adminEditModal .admin-detail-panel").evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await p.tap("[data-revoke-code]");
    await p.click("#acceptConfirmBtn");
    await step();
    await p.locator("[data-revoke-code]").waitFor({state:"detached"});
    const code=await db.prepare("SELECT target,plan,revoked FROM task67_codes").first();
    assert.equal(code.target,"t40base");assert.equal(code.plan,"tools_monthly");assert(code.revoked);
    assert.deepEqual(responses,[
      ["/api/security/stepup",200],["/api/admin/membership/issue",201],
      ["/api/security/stepup",200],["/api/admin/membership/revoke",200],
    ]);
    assert.deepEqual(errors,[]);
    console.log("PASS admin issue/revoke, real Task27 step-up twice, 390 dark, no horizontal overflow");
  } finally {await browser.close()}
},{compareBaseline:false});
