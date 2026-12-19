import { chromium } from "playwright";
import { withCourse, openLesson, signIn } from "./fixture.mjs";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";

const label = process.argv[2] || "after";
await withCourse(async f => {
  const browser = await chromium.launch({channel:"chrome"});
  const c = await browser.newContext();
  const p = await c.newPage();
  const errors = [];
  p.on("pageerror",e => errors.push(e.message));
  let phase = "initial";
  p.on("requestfailed",r=>{
    if(r.resourceType()==="script") errors.push({path:new URL(r.url()).pathname,phase,error:r.failure()?.errorText});
  });
  try {
    await signIn(p,f);
    await openLesson(p,f);
    const result = {browser:browser.version(), label, errors};
    await p.waitForFunction(()=>!!navigator.serviceWorker.controller, null, {timeout:45000});
    result.installed = await p.evaluate(async()=>{
      const urls = (await Promise.all((await caches.keys()).map(async k=>(await (await caches.open(k)).keys()).map(r=>new URL(r.url).pathname)))).flat();
      return {entries:urls.length, curriculum:urls.filter(u=>u.includes("curriculum"))};
    });
    phase = "warm";
    await c.setOffline(true);
    result.warm = await p.locator(".cur-vocab-item").first().isVisible();
    assert.ok(result.warm);
    if (label !== "before") {
      await p.locator(".cur-switch").first().click();
      await p.locator(".cur-window").first().click();
      await p.locator(".cur-next").first().click();
      result.warmCard = await p.locator(".cur-window").first().getAttribute("aria-label");
      assert.match(result.warmCard, /い \/ イ/);
    }
    phase = "reload";
    await p.reload({waitUntil:"domcontentloaded"});
    await p.locator("#sessionRecovery:visible, .cur-vocab-item:visible, #offlineReviewBtn:visible").first().waitFor();
    await p.waitForTimeout(1500);
    result.cold = await p.locator(".cur-vocab-item").first().isVisible();
    result.offlineReview = await p.locator("#offlineReviewBtn").isVisible();
    result.sessionRecovery = await p.locator("#sessionRecovery").isVisible();
    assert.ok(result.cold || result.offlineReview || result.sessionRecovery);
    phase = "reconnect";
    await c.setOffline(false);
    await openLesson(p,f);
    result.reconnected = true;
    console.log(result);
    await mkdir("artifacts/task66",{recursive:true});
    if (!["before","after"].includes(label)) throw Error("Expected before or after");
    await writeFile("artifacts/task66/"+label+".json",JSON.stringify(result,null,2));
  } catch(e) { console.error(p.url(),(await p.locator("body").innerText()).slice(0,320), errors); throw e; }
  finally { await browser.close(); }
});
