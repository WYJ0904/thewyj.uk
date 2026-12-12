import {chromium} from "playwright";
import assert from "node:assert/strict";
const origin = process.argv[2] || "https://thewyj.uk";
const name = process.argv[3] || "sidebar";
const browser = await chromium.launch({channel:"msedge"});
const ctx = await browser.newContext({recordVideo:{dir:".wrangler/task43"},viewport:{width:390,height:844},hasTouch:true,serviceWorkers:"block"});
const page = await ctx.newPage();
try {
  await page.goto(origin + "/changelog",{waitUntil:"domcontentloaded"});
  await page.waitForSelector('html[data-p07-ui="enabled"]');
  await page.waitForTimeout(1800);
  const cdp = await page.context().newCDPSession(page);
  for(const [type,x] of [["touchStart",5],["touchMove",33],["touchMove",58],["touchCancel",0]]) {
    await cdp.send("Input.dispatchTouchEvent",{type,touchPoints:x?[{x,y:310}]:[]});
    await page.waitForTimeout(90);
    if(type === "touchMove" && x === 58) assert.match(await page.locator("#v3Sidebar").getAttribute("style") || "",/translate3d/);
  }
  await page.setViewportSize({width:1280,height:800});
  await page.waitForTimeout(600);
  const toggle = page.locator("#sidebarCollapseBtn");
  console.log(await page.locator("#v3Sidebar").getAttribute("style"),await toggle.boundingBox());
  await toggle.click({timeout:2000});
  await page.waitForTimeout(500);
  assert.equal(await toggle.getAttribute("aria-expanded"),"false");
  console.log(await toggle.boundingBox());
  await page.screenshot({path:"docs/task43/"+name+".png"});
  assert.ok((await toggle.boundingBox()).x >= 0);
  await toggle.click({timeout:2000});
  assert.equal(await toggle.getAttribute("aria-expanded"),"true");
  await page.waitForTimeout(500);
  for (const expanded of [false, true]) {
    await page.evaluate(()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:"instant"}));
    await page.waitForTimeout(400);
    const point=await toggle.evaluate(el=>{
      const rect=el.getBoundingClientRect(), x=rect.x+rect.width/2, y=rect.y+rect.height/2;
      return {x,y,hit:el.contains(document.elementFromPoint(x,y))};
    });
    assert.ok(point.hit, JSON.stringify(point));
    await page.mouse.click(point.x,point.y);
    await page.waitForTimeout(480);
    assert.equal(await toggle.getAttribute("aria-expanded"),String(expanded));
    if(!expanded)await page.screenshot({path:"docs/task43/"+name+"-bottom.png"});
  }
  await toggle.press("Enter");
  await page.reload();
  await page.waitForSelector('#sidebarCollapseBtn[aria-expanded="false"]');
  await page.goto(origin+"/changelog?view=roadmap");
  await page.waitForSelector("#productUpdates article");
  await page.waitForSelector('#sidebarCollapseBtn[aria-expanded="false"]');
  for (let n=0;n<6;n++) {
    const hit = await toggle.evaluate(el=>{
      const rect=el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2));
    });
    assert.ok(hit);
    await toggle.click();
    await page.waitForTimeout(450);
    assert.equal(await toggle.getAttribute("aria-expanded"),String(n%2===0));
    if (process.argv.includes("--footer")) {
      const footer=await page.locator("#siteHelpFooter").evaluate(el=>{
        const rect=el.getBoundingClientRect();
        return {delta:Math.abs(rect.x+rect.width/2-innerWidth/2),height:rect.height};
      });
      console.log(footer);
      assert.ok(footer.delta<=1 && footer.height<=68);
    }
  }
  await toggle.click();
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({colorScheme:"dark",reducedMotion:"reduce"});
  for(let n=0;n<3;n++) {
    await page.tap("#siteNavToggle");
    await page.waitForSelector("#v3Sidebar.mobile-drawer-open");
    await page.tap("#sidebarCollapseBtn");
    await page.waitForSelector('#siteNavToggle[aria-expanded="false"]');
  }
} finally {
  await ctx.close();
  await page.video().saveAs(".wrangler/"+name+".webm");
  await browser.close();
}
