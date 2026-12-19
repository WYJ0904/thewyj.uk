// Exercise the public search entry without creating a Preview account.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { ASSET_RELEASE } from "../../js/core/config.js";

const origin = process.argv[2];
assert.match(origin, /^https:\/\/[a-f0-9]{8}\.thewyj-uk\.pages\.dev$/);
const browser = await chromium.launch({channel:"chrome"});
const out = ".wrangler/task61/preview";
const errors = [], rows = [];
try {
  await mkdir(out,{recursive:true});
  for (const [locale,colorScheme,reducedMotion] of [
    ["zh-CN","light","no-preference"],["en","dark","no-preference"],["ja","dark","reduce"],
  ]) {
    const ctx = await browser.newContext({viewport:{width:390,height:844},isMobile:true,
      hasTouch:true, locale,colorScheme,reducedMotion,serviceWorkers:"block"});
    const p = await ctx.newPage();
    p.setDefaultTimeout(45000);
    p.on("pageerror",e=>errors.push(e.message));
    const response = await p.goto(origin+"/");
    assert.equal(response.status(),200);
    assert.equal(new URL(p.url()).origin,origin);
    await p.waitForFunction(()=>document.documentElement.dataset.bootState==="ready");
    assert.ok((await p.locator('script[src^="/app.js?"]').getAttribute("src")).endsWith("release="+ASSET_RELEASE));
    await p.tap("#guestLauncherSearchBtn");
    const panel=p.locator("#commandPaletteModal .modal-panel");
    const grip=panel.locator(".ds-sheet-handle");
    await grip.waitFor();
    await p.waitForTimeout(500);
    const start=await panel.boundingBox();
    assert.equal(await p.locator("html").getAttribute("lang"),locale);
    assert.equal(await p.locator("html").getAttribute("data-theme"),colorScheme);
    assert.equal(await panel.getAttribute("data-sheet-stop"),"half");
    assert.equal(await p.evaluate(()=>document.activeElement.id),"commandPaletteInput");
    const cdp = await ctx.newCDPSession(p);
    const r = await grip.boundingBox();
    for(const dy of [0,20,55,96,132,182,212]) {
      await cdp.send("Input.dispatchTouchEvent",{type:dy?"touchMove":"touchStart",touchPoints:[{x:r.x+r.width/2,y:r.y+20-dy}]});
      await p.waitForTimeout(40);
    }
    assert.ok(start.y-(await panel.boundingBox()).y>190);
    await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    await p.waitForSelector('#commandPaletteModal [data-sheet-stop="full"]:not([data-sheet-dragging])');
    const end=await panel.boundingBox();
    await p.screenshot({path:out+"/"+locale+".png"});
    await grip.tap();
    await p.waitForSelector('#commandPaletteModal [data-sheet-stop="half"]:not([data-sheet-dragging])');
    await p.keyboard.press("Escape");
    await panel.waitFor({state:"hidden"});
    assert.equal(await p.evaluate(()=>document.activeElement.id),"guestLauncherSearchBtn");
    assert.equal(await p.evaluate(()=>document.body.classList.contains("modal-open")),false);
    rows.push({locale,colorScheme,reducedMotion,start:start.y,end:end.y});
    await ctx.close();
  }
  assert.deepEqual(errors,[]);
  await writeFile(out+"/verified.json",JSON.stringify({origin,release:ASSET_RELEASE,rows,errors},null,2)+"\n");
  console.log(rows);
} finally {
  await browser.close();
}
