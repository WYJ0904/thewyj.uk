import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { withLocalApp } from "../task40/browser-local.mjs";

const out = ".wrangler/task55/interaction";
await mkdir(out,{recursive:true});
const report = [];
await withLocalApp(async ({after, password, errors, db}) => {
  const browser = await chromium.launch({channel:"chrome"});
  try {
    for (const p07 of ["enabled","disabled"]) {
      if (p07 === "disabled") {
        await db.prepare("UPDATE task25_feature_flags SET enabled=0, revision=revision+1 WHERE flag_key='p07_accessibility'").run();
      }
      const ctx = await browser.newContext({viewport:{width:390,height:844}, isMobile:true, hasTouch:true,
        locale:"zh-CN", serviceWorkers:"block", colorScheme:"light", reducedMotion:"no-preference"});
      const p = await ctx.newPage();
      p.setDefaultTimeout(18000);
      p.on("pageerror",e=>errors.push(e.message));
      const idle = () => p.waitForFunction(() => document.documentElement.dataset.bootState==="ready" &&
        !document.getElementById("entryScreen") && !document.body.classList.contains("auth-transition-active"));
      await p.addLocatorHandler(p.locator("#siteMessageModal:visible"),async () => {
        await p.locator("#siteMessageAcknowledgeBtn:visible,#siteMessageCloseBtn:visible").first().click();
      });
      await p.goto(after+"/login");
      await p.fill("#usernameInput","t40owner");
      await p.fill("#secretInput",password);
      await p.click("#loginSubmitBtn");
      await p.waitForSelector("#dashboardGreeting");
      await idle();
      await p.goto(after+"/admin");
      await idle();
      await p.waitForSelector("#adminPanel[aria-busy=false]");
      assert.equal(await p.locator("html").getAttribute("data-p07-ui"),p07);
      const tabs = p.locator(".admin-tabs button:not(.hidden)");
      const rail = p.locator(".admin-tabs");
      await rail.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
      await p.waitForTimeout(500);
      const geometry = await tabs.evaluateAll(items=>items.map(b=>{
        const {x,y,width,height} = b.getBoundingClientRect();
        const hit = document.elementFromPoint(x+width/2,y+height/2);
        return {id:b.id,x,y,width,height,dx:b.scrollWidth-b.clientWidth,hit:b.contains(hit)};
      }));
      console.log(p07,geometry.length,geometry.filter(t=>!t.hit||t.dx>1),geometry[0]);
      assert.equal(geometry.length,14);
      assert.ok(geometry.every(t=>t.hit && t.height>=44));
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
      assert.ok(geometry.every(t=> t.x>=0 && t.x+t.width<=391 && t.width>=120 && t.dx<=1));
      await p.screenshot({path:out+"/"+p07+".png"});
      const first = tabs.first();
      await first.tap();
      await first.focus();
      const keys = [];
      for (const [key,index] of [["ArrowRight",1],["End",-1],["Home",0],["ArrowLeft",-1],["ArrowRight",0]]) {
        await p.keyboard.press(key);
        const current = await p.evaluate(()=>document.activeElement.id);
        assert.equal(current,geometry.at(index).id);
        assert.equal(await p.locator("#"+current).getAttribute("aria-selected"),"true");
        assert.equal(await p.locator(".admin-view.active").getAttribute("id"),await p.locator("#"+current).getAttribute("aria-controls"));
        keys.push([key,current]);
      }
      await tabs.nth(1).tap();
      await p.waitForSelector("#adminRechargeView.active");
      await first.tap();
      await p.waitForSelector("#adminUsersView.active");
      report.push({p07,geometry,keys});
      if (p07 === "enabled") {
        const input=p.locator("#adminUserSearch");
        await input.scrollIntoViewIfNeeded();
        await p.keyboard.press("Tab");
        await input.focus();
        await p.waitForTimeout(350);
        const focus=await input.evaluate(el=>{
          const s=getComputedStyle(el);
          return {active:el===document.activeElement,outline:s.outlineStyle,shadow:s.boxShadow};
        });
        assert.ok(focus.active && (focus.outline!=="none" || focus.shadow!=="none"));
        await p.screenshot({path:out+"/focus.png"});
        await p.locator("#adminUserList [data-user-id='t40base'] [data-admin-edit]").first().tap();
        const panel=p.locator("#adminEditModal .admin-detail-panel");
        await panel.waitFor();
        await p.waitForTimeout(500);
        const dialog=await panel.evaluate(el=>{
          const r=el.getBoundingClientRect();
          return {front:el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),
            dx:el.scrollWidth-el.clientWidth,x:r.x,right:r.right,top:r.top,bottom:r.bottom};
        });
        console.log(dialog);
        assert.ok(dialog.front && dialog.dx<=1 && dialog.x>=-1 && dialog.right<=391);
        await p.screenshot({path:out+"/drawer.png"});
        await p.keyboard.press("Escape");
        await panel.waitFor({state:"hidden"});
        await p.goto(after+"/");
        await idle();
        await p.locator("#siteNavToggle").press("Enter");
        await p.waitForSelector("#sidebarCollapseBtn:focus");
        assert.equal(await p.locator("#accountBar[inert], #v3MainCanvas[inert]").count(),2);
        await p.keyboard.press("Escape");
        await p.waitForSelector("#siteNavToggle:focus");
        await p.click("#notificationBellBtn");
        await p.click("#task27Inbox [data-inbox-prefs]");
        const toggle=p.locator("input[data-notif-pref='backup_notices']");
        await toggle.waitFor();
        const state=()=>toggle.evaluate(el=>({w:el.offsetWidth,h:el.offsetHeight,checked:el.checked,color:getComputedStyle(el).backgroundColor}));
        const initial=await state();
        await toggle.tap();
        await p.waitForFunction(v=>document.querySelector("input[data-notif-pref='backup_notices']:enabled")?.checked===v,!initial.checked);
        await p.waitForTimeout(400);
        const changed=await state();
        console.log(initial,changed);
        assert.deepEqual([initial.w,initial.h,changed.w,changed.h],[44,26,44,26]);
        assert.notEqual(initial.color,changed.color);
        Object.assign(report.at(-1),{dialog,focus,initial,changed});
      }
      await ctx.close();
    }
    assert.deepEqual(errors,[]);
    await writeFile(out+"/results.json",JSON.stringify(report,null,2)+"\n");
  } finally {
    await browser.close();
  }
},{compareBaseline:false});
