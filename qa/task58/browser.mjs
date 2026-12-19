// Real Chrome and local Pages handlers with disposable D1 and R2. No remote account.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { openFixture } from "../task37/fixture.mjs";

const [label, subset = "all"] = process.argv.slice(2);
assert.match(label, /^[a-z0-9-]+$/);
assert.ok(["all", "quick", "admin"].includes(subset));
const out = "artifacts/task58/" + label;
await mkdir(out, { recursive: true });
const rows = [], errors = [];
const browser = await chromium.launch({channel: "chrome"});
const routes = [
  ["/account", "#accountModal"], ["/recharge", "#membershipModal"],
  ["/language/english", "#workspace"], ["/language/japanese", "#workspace"],
  ["/curriculum", "#curriculumPage"], ["/tools/workflows", "#workflowListView"],
  ["/tools", "#toolCatalog"], ["/tools/temporary-room", "#roomId"],
  ["/transfer", "#transferPage"], ["/clipboard", "#clipboardPage"],
  ["/knowledge", "#knowledgePage"], ["/finance", "#financePage"],
  ["/profile", "#profileStudioPage"], ["/developer", "#devPortalHeading"],
];
const variants = [
  ["ja", "dark", 390], ["en", "light", 1440], ["zh-CN", "light", 320],
  ["en", "dark", 768], ["ja", "light", 1024], ["zh-CN", "dark", 1920],
];

async function run(fixture, [locale, colorScheme, width], policy, admin) {
  const user = admin ? "owner37x" : "aeris37a";
  const mobile = width <= 768;
  await fixture.db.prepare("UPDATE task25_feature_flags SET enabled=?1 WHERE flag_key='p07_accessibility'").bind(policy).run();
  const ctx = await browser.newContext({
    viewport: {width, height: mobile ? 844 : 960}, locale, colorScheme,
    isMobile: mobile, hasTouch: mobile, serviceWorkers: "block",
    reducedMotion: width === 320 || width === 1440 ? "reduce" : "no-preference",
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(12000);
  const base = { locale, colorScheme, width, policy, admin };
  p.on("pageerror", e => errors.push({...base, path: new URL(p.url()).pathname, error: e.message}));
  p.on("response", r => {
    if (r.status() >= 500 || (r.status() >= 400 && ["script","stylesheet"].includes(r.request().resourceType())))
      errors.push({...base, path: new URL(r.url()).pathname, status: r.status()});
  });
  const visible = selector => p.locator(selector).first().waitFor({state:"visible"});
  const navigate = async path => {
    await p.goto(fixture.origin + path, {waitUntil:"domcontentloaded"});
    await p.waitForFunction(() => document.documentElement.dataset.bootState === "ready");
  };
  const activate = selector => mobile ? p.tap(selector) : p.click(selector);
  async function test(name, action) {
    const row = {...base, name};
    try {
      await action(row);
      await p.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      Object.assign(row, await p.evaluate(() => ({
        path: location.pathname, language: document.documentElement.lang,
        theme: document.documentElement.dataset.theme,
        overflow: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
      })));
      assert.equal(row.language, locale);
      assert.equal(row.theme, colorScheme);
      assert.equal(row.overflow, 0, name + " overflow " + row.overflow);
    } catch (e) {
      row.error = e.message.split("\n")[0];
      console.error({...row, at: new URL(p.url()).pathname});
    }
    rows.push(row);
    return !row.error;
  }
  try {
    await p.addLocatorHandler(p.locator("#siteMessageModal:visible"), async () => {
      await p.locator("#siteMessageAcknowledgeBtn:visible, #siteMessageCloseBtn:visible").first().click();
    });
    if (!await test("login", async () => {
      await navigate("/login");
      await p.fill("#usernameInput", user);
      await p.fill("#secretInput", fixture.password);
      await p.press("#secretInput", "Enter");
      await p.waitForFunction(name => document.querySelector("#accountBadge")?.textContent.includes(name), user);
      await visible("#authHomeLauncher");
      if (await p.locator("html").getAttribute("lang") !== locale) {
        const saved = p.waitForResponse(r => r.url().endsWith("/api/account/display-language") && r.request().method() === "POST");
        await p.locator("select.display-language").first().evaluate((el, lang) => {
          el.value = lang;
          el.dispatchEvent(new Event("change", {bubbles:true}));
        }, locale);
        assert.equal((await saved).status(), 200);
      }
    })) return;
    if (admin) {
      await test("/admin", async row => {
        await navigate("/admin");
        await visible('#adminPanel[aria-busy="false"]');
        const boxes = await p.locator(".admin-tabs button:not(.hidden)").evaluateAll(nodes =>
          nodes.map(n => { const { left, right, width } = n.getBoundingClientRect(); return { left, right, width }; }));
        row.tabs = boxes.length;
        row.minWidth = Math.min(...boxes.map(b => b.width));
        assert.ok(boxes.length > 0);
        if (width === 390) {
          row.boxes = boxes;
          assert.ok(boxes.every(b => b.left >= 0 && b.right <= width+1 && b.width >= 120), "mobile administrator tab geometry");
        }
      });
      return;
    }
    await test("notifications", async () => {
      if (policy && width >= 981) {
        // The authenticated desktop layout hides the entire mobile header.
        await activate("#accountMenu > summary");
        await activate("#notificationInboxMenuBtn");
      } else {
        await activate("#notificationBellBtn");
      }
      await visible("#task27Inbox .nc-item");
    });
    for (const [path, selector] of routes) {
      const shown = await test(path, async () => {
        await navigate(path);
        await visible(selector);
        assert.equal(new URL(p.url()).pathname, path);
      });
      if (shown && path === "/language/english") {
        await test("wrong answers and setup", async () => {
          await activate("#wrongViewTab");
          await visible("#wrongView.active");
          await activate('[data-view="setupView"]');
          await visible("#setupView.active");
        });
        await test("PK", async () => {
          await activate("#openPk");
          await visible("#pkDialog[open]");
        });
      }
      if (shown && path === "/tools/temporary-room") {
        await test("back to tools", async () => {
          await p.goBack();
          await visible("#toolCatalog");
          assert.equal(new URL(p.url()).pathname, "/tools");
        });
      }
    }
  } finally {
    await ctx.close();
  }
}

let fixture;
try {
  fixture = await openFixture(process.cwd());
  for (const policy of [1, 0]) await run(fixture, ["zh-CN", "light", 390], policy, true);
  if (subset !== "admin") {
    for (const v of subset === "quick" ? variants.slice(0,1) : variants) {
      await run(fixture, v, v[2] === 390 ? 0 : 1, false);
      if (subset === "all") await run(fixture, v, 1, true);
    }
  }
} finally {
  await browser.close();
  if (fixture) await fixture.close();
  await writeFile(out + "/routes-" + subset + ".json", JSON.stringify({
    chrome: browser.version(), rows, errors }, null, 2) + "\n");
}
console.log({ tested: rows.length, failures: rows.filter(r => r.error).length, errors: errors.length });
assert.deepEqual(errors, []);
assert.equal(rows.filter(r => r.error).length, 0);
