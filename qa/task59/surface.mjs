// Component contracts only. End-to-end receipts use browser.mjs and real handlers.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import { ASSET_RELEASE } from "../../js/core/config.js";
import { isAllowedPagesFile } from "../../scripts/stage_pages_deploy.mjs";

const html = await readFile("index.html", "utf8");
const fragment = html.slice(html.indexOf('<div id="statusCapsule"'), html.indexOf('<div id="routeAssets"'));
assert.ok(fragment.includes('id="statusCapsuleToggle"'));
const browser = await chromium.launch({channel:"chrome"});
try {
  const page = await browser.newPage({viewport:{width:320, height:640}});
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.route("**/*", async route => {
    const url = new URL(route.request().url());
    assert.equal(url.origin,"https://capsule.invalid");
    if (url.pathname === "/") return route.fulfill({contentType:"text/html",body:
      '<!doctype html><html lang="en" data-p07-ui="enabled"><link rel="stylesheet" href="/design-system.css">' +
      '<link rel="stylesheet" href="/workspace-experience.css"><body>' + fragment});
    const file = url.pathname.slice(1);
    assert.ok(isAllowedPagesFile(file) && !file.startsWith("functions/"));
    return route.fulfill({body:await readFile(file),contentType:file.endsWith(".css")?"text/css":"text/javascript"});
  });
  await page.goto("https://capsule.invalid/");
  await page.evaluate(async release => {
    const { createStatusCapsule } = await import("/js/core/status-capsule.js?release="+release);
    window.calls = [];
    window.capsule = createStatusCapsule(document.querySelector("#statusCapsule"), {
      study: () => calls.push("study"), transfer: () => calls.push("transfer"),
    });
  }, ASSET_RELEASE);
  const root = page.locator("#statusCapsule");
  const toggle = page.locator("#statusCapsuleToggle");
  const report = async (name, value) => page.evaluate(async ([name, value]) => {
    capsule.report(name, value);
    await new Promise(requestAnimationFrame);
  }, [name, value]);
  await report("study", {state:"success"});
  assert.equal(await root.isVisible(),false);
  await report("study", {state:"syncing",total:0});
  await page.evaluate(()=>capsule.reset());
  await page.waitForTimeout(650);
  assert.equal(await root.isVisible(),false);
  await report("transfer", {state:"uploading",percent:46,total:3,done:1});
  await toggle.press("Enter");
  await page.waitForSelector('[data-capsule-task="transfer"] progress');
  assert.equal(await page.locator("#statusCapsule progress:visible").evaluate(p=>p.value),46);
  const transfer = page.locator('[data-capsule-action="transfer"]');
  await transfer.focus();
  await report("study", {state:"error",total:1});
  assert.equal(await root.getAttribute("data-state"),"error");
  assert.ok(await transfer.evaluate(el=>document.activeElement===el));
  await page.keyboard.press("Escape");
  assert.ok(await toggle.evaluate(el=>document.activeElement===el));
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.waitForTimeout(450);
  await toggle.click();
  assert.equal(await root.evaluate(el=>el.getAnimations({subtree:true}).length),0);
  // A 1 ms global transition can finish before getAnimations() runs.
  const transitions = () => root.locator(".capsule-shell,.capsule-chevron").evaluateAll(nodes =>
    nodes.map(node => getComputedStyle(node).transitionProperty));
  assert.deepEqual(await transitions(), ["none","none"]);
  await page.locator('[data-capsule-action="study"]').click();
  assert.deepEqual(await page.evaluate(()=>calls),["study"]);
  assert.equal(await toggle.getAttribute("aria-expanded"),"false");
  await page.evaluate(()=>{capsule.reset();Element.prototype.animate=undefined;});
  await report("knowledge",{state:"indexing",done:0,total:2});
  await toggle.click();
  await report("knowledge",{state:"error",done:1,total:2,failed:1});
  assert.match(await root.locator('[role="status"]').textContent(),/1\/2/);
  const viewport = await page.evaluate(() => ({
    width: innerWidth, usable: document.documentElement.clientWidth, content: document.documentElement.scrollWidth,
  }));
  assert.equal(viewport.width, 320);
  assert.equal(Math.max(0,viewport.content - viewport.usable),0, "no horizontal overflow");
  const box = await root.boundingBox();
  assert.ok(box.width > 0 && box.x >= 0 && box.x + box.width <= viewport.usable);
  assert.equal(await root.evaluate(node => node.scrollWidth - node.clientWidth),0);
  await page.evaluate(()=>capsule.reset());
  assert.equal(await root.isVisible(),false);
  assert.equal(await root.locator("[data-capsule-task]:not([hidden])").count(),0);
  assert.deepEqual(errors,[]);
  console.log("PASS no stale completion, owner reset, priority, keyboard, motion fallback and live counts");
} finally {
  await browser.close();
}
