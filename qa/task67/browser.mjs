import assert from "node:assert/strict";
import { createServer } from "node:http";
import { randomBytes, createHmac } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { withLocalApp } from "../task40/browser-local.mjs";
import { issueCode } from "../../functions/_lib/task67-codes.mjs";

const out = ".wrangler/task67";
await mkdir(out, { recursive: true });
const secret = randomBytes(32).toString("base64url");
const calls = [], statements = [];
const server = createServer(async (req,res) => {
  const chunks=[];
  for await (const c of req) chunks.push(c);
  const body=Buffer.concat(chunks).toString();
  const data=JSON.parse(body);
  const target="http://127.0.0.1:"+server.address().port;
  const canonical=["ds-shared-wallet-v1",data.issuer,target,"fixture",req.headers["x-ds-time"],body].join("\n");
  assert.equal(req.headers["x-ds-proof"],createHmac("sha256",secret).update(canonical).digest("base64url"));
  assert.equal(data.subject,"t40base");
  // Each checkout reads a statement. It must never carry a payment intent.
  if (data.action === "statement") {
    assert.deepEqual(data,{subject:"t40base",action:"statement",filter:"all",cursor:"",giftAfter:0,autoInit:true,issuer:data.issuer});
    statements.push(data);
    res.writeHead(503).end();
    return;
  }
  assert.equal(data.action,"membership");
  calls.push(data);
  res.setHeader("Content-Type","application/json");
  res.end(JSON.stringify({...data,ok:true,state:"settled",giftMicros:0,paidMicros:data.amountMicros,creditMicros:0}));
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
try {
  await withLocalApp(async({after,password,db,errors})=>{
    const browser=await chromium.launch({channel:"msedge"});
    try {
      for (const width of [320,1440]) {
        const mobile = width===320;
        const p=await browser.newPage({locale:"zh-CN",viewport:{width,height:900},serviceWorkers:"block",isMobile:mobile,hasTouch:mobile});
        p.setDefaultTimeout(20000);
        p.on("pageerror",e=>errors.push(e.message));
        p.on("response",r=>{if(r.status()>=400 && r.url().includes("/api/membership/"))console.log(r.status(),new URL(r.url()).pathname)});
        await p.addLocatorHandler(p.locator("#siteMessageCloseBtn"),()=>p.click("#siteMessageCloseBtn"));
        await p.goto(after+"/login");
        await p.fill("#usernameInput","t40base");
        await p.fill("#secretInput",password);
        await p.click("#loginSubmitBtn");
        await p.locator("#dashboardGreeting").filter({hasText:"t40base"}).waitFor();
        await p.goto(after+"/recharge");
        const buy=p.locator('[data-plan-buy="all_access_monthly"]');
        await buy.waitFor();
        const select=async lang=>{
          if(await p.locator("html").getAttribute("lang")===lang)return;
          const done=p.waitForResponse(r=>r.url().endsWith("/api/account/display-language")&&r.request().method()==="POST");
          await p.locator("#sidebarLanguage select").evaluate((s,lang)=>{s.value=lang;s.dispatchEvent(new Event("change",{bubbles:true}));},lang);
          assert.equal((await done).status(),200);
          await p.waitForFunction(lang=>document.documentElement.lang===lang,lang);
        };
        for(const lang of ["zh-CN","en","ja"]){
          await select(lang);
          for(const colorScheme of ["light","dark"]){
            await p.emulateMedia({colorScheme,reducedMotion:mobile?"reduce":"no-preference"});
            await p.waitForFunction(s=>document.documentElement.dataset.theme===s,colorScheme);
            const label=[width,lang,colorScheme].join("-");
            assert.equal(await p.locator('[data-plan-buy$="lifetime"]').count(),0);
            assert.equal(await p.locator("#membershipPlansView").evaluate(e=>e.scrollWidth<=e.clientWidth+1),true,label);
            assert(await p.locator(".plan-variant-btn").evaluateAll(buttons=>buttons.length===3 && buttons.every(b=>b.scrollWidth<=b.clientWidth+1)),label);
            await p.evaluate(()=>window.scrollTo(0,0));
            await p.screenshot({path:out+"/"+label+"-plans.png",fullPage:true});
            await buy.click();
            await p.locator('#paymentMethodList input[value="wallet"]').locator("..").click();
            assert(await p.isChecked("#membershipAutoRenew"));
            await p.uncheck("#membershipAutoRenew");
            await p.check("#paymentAgreementCheckbox");
            assert(await p.isEnabled("#submitRechargeBtn"));
            assert.match(await p.innerText("#purchaseSummary"),/30\.00 CNY/);
            if(lang==="en") assert.doesNotMatch(await p.innerText("#membershipModal"),/\p{Script=Han}/u);
            await p.evaluate(()=>window.scrollTo(0,0));
            await p.screenshot({path:out+"/"+label+"-checkout.png",fullPage:true});
            assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),label);
            await p.check("#membershipAutoRenew");
            await p.click("#membershipBackToPlansBtn");
            console.log("PASS",label);
          }
        }
        if(mobile) {
          const gift=await issueCode(db,{id:"t40owner",username:"t40owner",role:"super_admin"},
            {plan:"tools_monthly",days:2,valid_days:1,max_uses:1,user_id:"t40base"});
          await p.fill("#membershipCode",gift.code);
          const preview=p.waitForResponse(r=>r.url().endsWith("/api/membership/gift-preview"));
          await p.click("#membershipRedeem button");
          assert.equal((await preview).status(),200);
          await p.waitForFunction(()=>document.querySelector("#membershipRedeem button").disabled===false);
          const redeemed=p.waitForResponse(r=>r.url().endsWith("/api/membership/redeem"));
          await p.click("#membershipRedeem button");
          assert.equal((await redeemed).status(),200);
          await p.waitForFunction(()=>document.querySelector("#membershipRedeem button").disabled===false);
          await buy.click();
          await p.locator('#paymentMethodList input[value="wallet"]').locator("..").click();
          await p.check("#paymentAgreementCheckbox");
          await p.click("#submitRechargeBtn");
          await p.locator("[data-renew]").first().waitFor();
          await p.locator("#membershipGifts p").waitFor();
          const changed=p.waitForResponse(r=>r.url().endsWith("/api/membership/renewal"));
          await p.locator("[data-renew]").first().click();
          assert.equal((await changed).status(),200);
          const row=await db.prepare("SELECT enabled FROM task67_subscriptions WHERE user_id='t40base'").first();
          assert.equal(row.enabled,0);
          assert.equal(statements.length,7);
          assert.equal(calls.length,1);
          assert.equal(calls[0].amountMicros,30000000);
          await p.screenshot({path:out+"/orders.png",fullPage:true});
        }
        await p.close();
      }
      assert.equal(statements.length,13);
      assert.equal(calls.length,1);
      assert.deepEqual(errors,[]);
    } finally {await browser.close();}
  },{compareBaseline:false,requestEnv:(request,env)=>({...env,TASK67_WALLET_ENABLED:"true",DS_SHARED_WALLET_ENABLED:"true",
    AERIS_DS_SSO_ENABLED:"true",AERIS_DS_SSO_ISSUER:new URL(request.url).origin,AERIS_DS_SSO_CLIENT_ID:"fixture",
    AERIS_DS_SSO_ORIGIN:"http://127.0.0.1:"+server.address().port,DS_SHARED_WALLET_SECRET:secret})});
} finally {server.close();}
