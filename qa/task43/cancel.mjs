import {chromium} from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({channel:"msedge"});
try {
  const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:"block"});
  await page.goto((process.argv[2] || "https://thewyj.uk") + "/changelog",{waitUntil:"domcontentloaded"});
  await page.waitForTimeout(1800);
  const cdp = await page.context().newCDPSession(page);
  for(const [type,x] of [["touchStart",5],["touchMove",33],["touchMove",58],["touchCancel",0]]) {
    await cdp.send("Input.dispatchTouchEvent",{type,touchPoints:x?[{x,y:310}]:[]});
    await page.waitForTimeout(90);
  }
  await page.setViewportSize({width:1280,height:800});
  await page.waitForTimeout(600);
  const toggle = page.locator("#sidebarCollapseBtn");
  console.log(await page.locator("#v3Sidebar").getAttribute("style"),await toggle.boundingBox());
  await toggle.click({timeout:2000});
  await page.waitForTimeout(500);
  console.log(await toggle.boundingBox());
  await page.screenshot({path:"docs/task43/"+(process.argv[3] || "cancel-before")+".png"});
  assert.ok((await toggle.boundingBox()).x >= 0);
  await toggle.click({timeout:2000});
} finally {await browser.close()}
