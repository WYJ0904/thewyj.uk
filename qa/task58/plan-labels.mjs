import assert from "node:assert/strict";
import { chromium } from "playwright";
import { openFixture, session } from "../task57/session.mjs";

const f = await openFixture(process.cwd());
let browser;
const errors = [];
const names = { "zh-CN": "全功能永久会员", en: "Lifetime all-access plan", ja: "全機能・永久プラン" };
const custom = "Example 記念プラン";
try {
  browser = await chromium.launch({channel:"chrome"});
  for (const override of [false, true]) {
    if (override) {
      const result = await f.db.prepare("UPDATE task13_membership_plans SET name=? WHERE code='all_access_lifetime'").bind(custom).run();
      assert.equal(result.meta.changes, 1);
    }
    const storageState = await session(browser, f, "aeris37a");
    const ctx = await browser.newContext({storageState, serviceWorkers:"block", viewport:{width:320,height:844}});
    const page = await ctx.newPage();
    page.on("pageerror", error => errors.push(error.message));
    for (const [path, selector] of [["/", "#dashboardMembershipName"], ["/account", "#accountOverviewPlanBadge"]]) {
      await page.goto(f.origin + path);
      await page.waitForFunction(sel => document.documentElement.dataset.bootState === "ready" &&
        /全功能永久会员|Example/.test(document.querySelector(sel)?.textContent), selector);
      for (const locale of ["en","ja","zh-CN"]) {
        const saved = page.waitForResponse(r=>r.url().endsWith("/api/account/display-language") && r.request().method()==="POST");
        await page.locator("select.display-language").first().evaluate((el, tag) => {
          el.value = tag;
          el.dispatchEvent(new Event("change", {bubbles:true}));
        },locale);
        assert.ok((await saved).ok());
        assert.equal(await page.locator("html").getAttribute("lang"), locale);
        const actual = (await page.locator(selector).textContent()).trim();
        assert.equal(await page.locator("#sidebarAccountPlan").textContent(), override ? custom : names[locale]);
        assert.equal(actual, override ? custom : names[locale]);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      }
    }
    await ctx.close();
  }
  assert.deepEqual(errors, []);
  console.log("PASS home, sidebar and account in three languages with built-in and custom plan names");
} finally { await browser?.close(); await f.close(); }
