import assert from "node:assert/strict";
import { chromium } from "playwright";
import { openFixture, session } from "../task57/session.mjs";

// Protect both sides of the lazy boundary. Task57 routes.mjs checks the non-admin case.
const f = await openFixture(process.cwd());
let browser;
try {
  browser = await chromium.launch({channel: "chrome"});
  const storageState = await session(browser, f, "owner37x");
  const c = await browser.newContext({storageState, serviceWorkers:"block"});
  const p = await c.newPage();
  const errors = [], modules = [], requests = [];
  p.on("pageerror", error => errors.push(error.message));
  p.on("request", r => {
    const url = new URL(r.url());
    if (url.pathname === "/js/admin/console.js") modules.push(url);
    if (url.pathname.startsWith("/api/admin/")) requests.push(url.pathname);
  });
  await p.route("**/js/admin/console.js?*", route => route.fulfill({status:503}), {times:1});
  await p.goto(f.origin + "/admin");
  await p.locator("#routeAssetRetry").waitFor();
  assert.equal(await p.locator("#adminPanel").isVisible(), false);
  assert.equal(modules.length, 1);
  assert.deepEqual(requests, []);
  await p.click("#routeAssetRetry");
  await p.locator('#adminPanel[aria-busy="false"]').waitFor();
  assert.equal(modules.length, 2);
  assert.equal(modules[1].searchParams.get("release"), modules[0].searchParams.get("release"));
  assert.equal(modules[1].searchParams.get("module_retry"), "1");
  assert.ok(requests.length > 0);
  assert.equal(await p.locator("#routeAssetRetry").isVisible(), false);
  assert.deepEqual(errors, []);
  await c.close();
  console.log("Admin console remained closed on 503 and mounted after one same-release retry.");
} finally {
  await browser?.close();
  await f.close();
}
