// node qa/aeris/ux-reliability.mjs chrome  (also msedge, chromium, firefox, webkit)
// Real application resources with synthetic API fixtures only. No external
// origin, persisted browser profile or Service Worker is allowed in this suite.
// SW installation and Outbox recovery are exercised by the Task33 browser suite.
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { chromium, firefox, webkit } from "playwright";
import { isAllowedPagesFile } from "../../scripts/stage_pages_deploy.mjs";

const base = "https://aeris.invalid";
const root = resolve(import.meta.dirname, "../..");
const signedIn = { id: "qa-owner", username: "测试用户", role: "user", entitlements: ["tools_access"] };

async function open(browser, { width = 390, height = 844, path = "/", account = null, colorScheme = "light",
  reducedMotion = "no-preference" } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, locale: "zh-CN", hasTouch: true,
    isMobile: width <= 768 && browser.browserType() !== firefox, colorScheme, reducedMotion, serviceWorkers: "block" });
  const api = { account, requests: [], errors: [] };
  await context.route("**/*", async route => {
    const request = route.request();
    const { origin, pathname } = new URL(request.url());
    if (origin !== base) return route.abort();
    if (!pathname.startsWith("/api/")) {
      const file = request.resourceType() === "document" ? "index.html" : pathname.slice(1);
      if (!isAllowedPagesFile(file) || file.startsWith("functions/")) return route.abort();
      return route.fulfill({ path: resolve(root, file) });
    }
    const key = pathname.slice(5);
    api.requests.push(key);
    if (key === "login") api.account = signedIn;
    if (key === "logout") api.account = null;
    const account = api.account;
    const now = Date.now();
    const flag = { schema_version: 1, revision: 1, enabled: true, reason: "public_stable", flag_key: "p07_accessibility",
      max_age_seconds: 30, observed_at: new Date(now).toISOString(), expires_at: new Date(now + 30000).toISOString() };
    if ((key === "health" || key === "auth/session") && !account) return route.fulfill({ status: 401, json: { code: "session_expired" } });
    if (key === "tools/access" && !account?.entitlements.includes("tools_access")) {
      return route.fulfill({ status: 403, json: { code: "membership_required", error: "需要工具箱会员" } });
    }
    if (key === "notifications/preferences" && request.method() === "POST") return api.savePreference(route);
    const data = {
      "login": { session: "cookie:" + "a".repeat(64) },
      "status": { features: { task12_cloud_accounts: true, task25_feature_flags: true } },
      "auth/session": { account_context: "a".repeat(64) },
      "ui/features": { public_ui: flag },
      "features": { snapshot: { ...flag, account_id: account?.id, channel: "stable", channel_revision: 1, flags: { p07_accessibility: flag } } },
      "policies": { security_center_ready: true },
      "notifications/preferences": { membership_expiry: true, sync_alerts: false, backup_notices: true, system_announcements: true },
      "changelog": { entries: [] },
      "membership/plans": { plans: [] },
    }[key];
    return route.fulfill({ json: { ok: true, account, ...data, items: [], messages: [], records: [], devices: [], files: [] } });
  });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on("pageerror", e => api.errors.push(e.message));
  await page.goto(base + path);
  await page.waitForSelector('html[data-boot-state="ready"][data-p07-ui="enabled"]');
  return { page, context, api };
}

async function settle(page, selector) {
  await page.locator(selector).evaluate(async el => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const finite = el.getAnimations({ subtree: true }).filter(a => a.effect.getTiming().iterations !== Infinity);
    await Promise.allSettled(finite.map(a => a.finished));
  });
}

async function checkHeader({ page }) {
  await page.keyboard.press("Tab");
  for (const width of [320, 340, 360, 375, 390, 412, 768, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: width <= 412 ? 700 : 900 });
    await settle(page, "#accountBar");
    const positions = await page.locator("#accountBar :is(a,button):visible").evaluateAll(elements => elements.map(el => {
      el.focus({ preventScroll: true });
      const { left, right, top, width, height } = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      const ring = Math.max(0, parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset));
      const hit = document.elementFromPoint(left + width / 2, top + height / 2);
      return { id: el.id || el.className, left, right, ring, hit: el.contains(hit), focused: document.activeElement === el };
    }));
    assert(positions.some(p => p.id === "navRegisterBtn"));
    assert(positions.every(p => p.left >= p.ring && p.right + p.ring <= width && p.hit && p.focused),
      "A03 " + width + " " + JSON.stringify(positions));
  }
}

async function checkDrawer({ page }, height) {
  await page.setViewportSize({ width: 390, height });
  const toggle = page.locator("#siteNavToggle");
  await toggle.focus();
  await page.keyboard.press("Enter");
  await settle(page, "#v3Sidebar");
  assert(await page.locator('#sidebarCollapseBtn:focus[aria-label="关闭侧边栏"]').isVisible());
  assert.equal(await page.locator("#accountBar[inert], #v3MainCanvas[inert]").count(), 2);
  for (const direction of ["Tab", "Shift+Tab"]) {
    const visited = new Set();
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press(direction);
      const pos = await page.evaluate(() => {
        const el = document.activeElement;
        const { x, y, width, height } = el.getBoundingClientRect();
        const hit = document.elementFromPoint(x + width / 2, y + height / 2);
        return { id: el.id || el.textContent.trim().slice(0, 15), inside: !!el.closest("#v3Sidebar"),
          hit: el.contains(hit), y, height };
      });
      assert(pos.inside && pos.hit, "A02 " + direction + " " + i + " " + JSON.stringify(pos));
      visited.add(pos.id);
    }
    assert(visited.has("sidebarCollapseBtn") && visited.has("v3CmdTrigger") && visited.has("sidebarGuestThemeBtn"));
  }
  await page.keyboard.press("Escape");
  assert(await page.locator("#siteNavToggle:focus").count());
  await toggle.tap();
  await settle(page, "#v3Sidebar");
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.waitForSelector('#siteNavToggle[aria-expanded="false"]', { state: "attached" });
  assert.equal(await page.locator("#v3MainCanvas[inert], #accountBar[inert], #v3Sidebar[inert]").count(), 0);
  await page.locator("#guestLauncherSearchBtn").click();
  await dismissSearch(page, "#guestLauncherSearchBtn");
  await page.setViewportSize({ width: 390, height });
  await toggle.tap();
  await page.locator('#v3Sidebar [data-v3-nav="trial"]').tap();
  await page.waitForSelector("#trialPageTitle:focus");
  await page.locator("#homeSearchBtn").tap();
  await dismissSearch(page, "#homeSearchBtn");
}

async function dismissSearch(page, opener) {
  await page.waitForSelector("#commandPaletteInput:focus");
  await page.keyboard.press("Escape");
  await page.waitForSelector("#commandPaletteModal", { state: "hidden" });
  await page.waitForSelector(opener + ":focus");
}

async function selectTool(page, query, method, badge) {
  await page.keyboard.press("Control+k");
  const input = page.locator("#commandPaletteInput");
  await page.waitForSelector("#commandPaletteInput:focus");
  await input.fill(query);
  const option = page.locator('#commandPaletteModal [role="option"]').filter({ hasText: query }).first();
  await option.waitFor();
  if (badge) assert((await option.innerText()).includes(badge));
  if (method === "Enter") {
    await input.dispatchEvent("keydown", { key: "Enter", isComposing: true, bubbles: true });
    assert(await input.isVisible(), "A01 IME composition must not execute a command");
    await page.keyboard.press("Enter");
  } else await option[method]();
  await page.waitForSelector("#commandPaletteModal", { state: "hidden" });
}

async function checkSearch({ page, api }) {
  for (const width of [360, 390, 1440]) {
    await page.setViewportSize({ width, height: width === 360 ? 580 : 844 });
    for (const method of ["Enter", "click", "tap"]) {
      await selectTool(page, "JSON 格式化", method, "本机可试用");
      await page.waitForSelector("#trialJsonInput:focus");
      assert.equal(new URL(page.url()).pathname, "/trial");
    }
  }
  for (const [query, tool, selector] of [
    ["JSON 合法性检查", "json", "trialJsonInput"], ["文本统计", "text", "trialTextInput"],
    ["PNG、JPG、WebP 转换", "image-format", "trialImageInput"], ["图片压缩", "image-compress", "trialImageInput"],
  ]) {
    await selectTool(page, query, "click", "本机可试用");
    await page.waitForSelector("#" + selector + ":focus");
    assert.equal(await page.locator('[data-trial-tool][aria-selected="true"]').getAttribute("data-trial-tool"), tool);
  }
  await selectTool(page, "JSON 压缩", "click", "需工具箱会员");
  await page.waitForSelector("#usernameInput:focus");
  assert.match(await page.locator("#loginError").innerText(), /暂无本机试用/);
  assert(!api.requests.includes("tools/access"));
}

async function checkReconnect({ page, context, api }, expire = false) {
  await page.locator('[data-trial-tool="json"]').click();
  const input = page.locator("#trialJsonInput");
  const value = JSON.stringify({ 示例: "格式化与重连".repeat(256), 数据: [1, 2, 3] });
  await input.fill(value);
  await page.locator("#trialJsonFormatBtn").focus();
  await page.keyboard.press("Enter");
  const output = page.locator("#trialJsonOutput");
  await output.waitFor();
  await settle(page, "#trialPage");
  await output.evaluate(el => window.scrollBy({ top: el.getBoundingClientRect().top - innerHeight * 0.56, behavior: "instant" }));
  const read = () => output.evaluate(el => ({ top: el.getBoundingClientRect().top, line: parseFloat(getComputedStyle(el).lineHeight),
    value: el.textContent, input: document.getElementById("trialJsonInput").value, focus: document.activeElement.id }));
  const before = await read();
  assert.equal(before.focus, "trialJsonFormatBtn");
  assert.equal(before.value, JSON.stringify(JSON.parse(value), null, 2));
  for (const offline of [true, false]) {
    if (expire && !offline) api.account = null;
    const response = offline ? null : page.waitForResponse(r => r.url().endsWith(expire ? "/api/health" : "/api/auth/session"));
    await context.setOffline(offline);
    if (response) await response;
    if (expire && !offline) {
      await page.waitForSelector("#loginForm");
      assert.equal(new URL(page.url()).pathname, "/login");
      assert(!await output.isVisible());
      return;
    }
    await page.waitForSelector(offline ? 'html[data-interface-policy="error"] #offlineSyncStatusPill'
      : 'html[data-interface-policy="enabled"] #offlineSyncStatusPill[hidden]', { state: "attached" });
    await page.waitForSelector("#trialJsonFormatBtn:focus");
    // Include the deferred sync status render and browser scroll anchoring.
    await page.waitForTimeout(450);
    const current = await read();
    assert.equal(current.input, before.input);
    assert.equal(current.value, before.value);
    assert.equal(current.focus, before.focus);
    console.log("A04", offline ? "offline" : "online", before.top, current.top, "line", before.line);
    assert(Math.abs(current.top - before.top) <= before.line, "A04 result moved more than one line");
    if (offline) {
      await page.keyboard.press("Enter");
      assert.equal((await read()).value, before.value);
    }
  }
}

async function checkAccess({ page, api }) {
  await page.locator("#usernameInput").fill("local-user");
  await page.locator("#secretInput").fill("local-fixture-only");
  await page.locator("#loginSubmitBtn").click();
  await page.waitForSelector("#homeLauncherSearchBtn");
  await page.waitForSelector("#authTransitionScreen", { state: "detached" });
  await selectTool(page, "JSON 格式化", "Enter");
  await page.waitForSelector("#textToolInput:focus");
  assert.equal(new URL(page.url()).pathname, "/tools/json-format");
  assert(api.requests.includes("tools/access"));
  api.account = { ...signedIn, id: "qa-second", username: "另一用户", entitlements: [] };
  await page.evaluate(() => window.dispatchEvent(new StorageEvent("storage", {
    key: "wyjAccountSession", newValue: "cookie:" + "b".repeat(64), storageArea: localStorage
  })));
  await page.waitForFunction(() => document.getElementById("accountBadge").textContent.includes("另一用户"));
  await page.waitForSelector("#membershipModal");
  await page.locator("#v3Sidebar .v3-sidebar-brand").click();
  await page.waitForSelector("#homeLauncherSearchBtn");
  const accessCount = api.requests.filter(k => k === "tools/access").length;
  await selectTool(page, "JSON 格式化", "Enter", "需工具箱会员");
  await page.waitForSelector("#membershipModal");
  assert(api.requests.filter(k => k === "tools/access").length > accessCount);
  assert(!await page.locator("#toolWorkbench").isVisible());
  assert(!await page.locator("#trialJsonInput").isVisible());
  await page.locator("#accountMenu summary").click();
  await page.locator("#logoutBtn").click();
  await page.waitForSelector("#loginForm");
  assert(api.requests.includes("logout"));
}

async function checkSwitches({ page, api }) {
  await page.locator("#accountTabPreferences").click();
  const toggles = page.locator(".nc-pref-toggle");
  const toggle = toggles.first();
  await toggle.waitFor();
  assert.equal(await toggles.count(), 5);
  assert.equal(await page.locator(".nc-pref-row.is-locked input").count(), 0);
  async function geometry() {
    await settle(page, ".nc-pref-list");
    const metrics = await toggles.evaluateAll(inputs => inputs.map(el => {
      const style = getComputedStyle(el);
      const thumb = getComputedStyle(el, "::after");
      const left = parseFloat(style.borderLeftWidth) + parseFloat(thumb.left)
        + (thumb.transform === "none" ? 0 : new DOMMatrixReadOnly(thumb.transform).m41);
      const top = parseFloat(style.borderTopWidth) + parseFloat(thumb.top);
      return { width: el.offsetWidth, height: el.offsetHeight, checked: el.checked, left, top,
        right: left + parseFloat(thumb.width), bottom: top + parseFloat(thumb.height) };
    }));
    for (const m of metrics) {
      assert(m.width === 44 && m.height === 26 && m.left > 0 && m.right < m.width && m.top > 0 && m.bottom < m.height,
        "A17 " + JSON.stringify(m));
      assert.equal(m.checked, m.left > 10);
    }
  }
  for (const zoom of [1.5, 2, 1]) {
    await page.evaluate(z => { document.body.style.zoom = z; }, zoom);
    await geometry();
  }
  const writes = [];
  let release;
  api.savePreference = route => {
    writes.push(route.request().postDataJSON());
    return new Promise(resolve => { release = async data => { await route.fulfill(data); resolve(); }; });
  };
  await toggle.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  assert(await toggle.evaluate(el => el.matches(":focus-visible") && getComputedStyle(el).outlineStyle !== "none"));
  for (const success of [true, false]) {
    const previous = await toggle.isChecked();
    const count = writes.length;
    if (success) await page.keyboard.press("Space");
    else await page.locator("label.nc-pref-row strong").first().click();
    await page.waitForSelector(".nc-pref-toggle:disabled");
    await geometry();
    assert.equal(writes.length, count + 1);
    assert.deepEqual(writes.at(-1), { membership_expiry: !previous });
    await release(success ? { json: { ok: true, ...writes.at(-1) } } : { status: 400, json: { error: "保存失败" } });
    await page.waitForFunction(() => !document.querySelector(".nc-pref-toggle").disabled);
    assert.equal(await toggle.isChecked(), success ? !previous : previous);
    assert.match(await page.locator("#accountNotifPrefStatus").innerText(), success ? /已保存/ : /保存失败/);
    await geometry();
  }
}

async function checkLaunch({ page }) {
  for (const width of [320, 360, 375, 390, 412]) {
    await page.setViewportSize({ width, height: width <= 375 ? 700 : 844 });
    await settle(page, "#guestHomeLauncher");
    const last = page.locator("[data-public-answer]").last();
    const r = await last.boundingBox();
    assert(r && r.y + r.height <= page.viewportSize().height, "First question " + width);
    assert.equal(await page.locator("#publicLanguageTrialBtn").getAttribute("href"), "/trial");
  }
  const native = await page.locator("#publicLanguageTrialBtn").evaluate(link =>
    ["ctrlKey", "metaKey", "shiftKey", "altKey"].map(key => {
      let intercepted;
      link.addEventListener("click", event => {
        intercepted = event.defaultPrevented;
        event.preventDefault(); // Stay in this fixture after inspecting the app handler.
      }, { once: true });
      link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, [key]: true }));
      return intercepted;
    }));
  assert.deepEqual(native, [false, false, false, false]);
  await page.locator('[data-public-answer="phone"]').tap();
  await page.waitForSelector('[data-public-answer="phone"][aria-pressed="true"]');
  await page.locator("#publicLanguageTrialBtn").tap();
  await page.waitForSelector("#trialQuizStartBtn");
  assert.equal(new URL(page.url()).pathname, "/trial");
  await settle(page, "#trialPage");
  assert.equal(await page.locator("[data-trial-tool]:visible").count(), 5);
  const start = await page.locator("#trialQuizStartBtn").boundingBox();
  assert(start.y + start.height <= 844);
  await page.locator('[data-trial-tool="json"]').tap();
  const input = page.locator("#trialJsonInput");
  for (const [raw, message] of [["", /请先输入/], ['{"a": 1,}', /删除.*逗号/], ['{"a":', /未写完/]]) {
    await input.fill(raw);
    await page.locator("#trialJsonValidateBtn").click();
    assert.match(await page.locator("#trialJsonMessage").innerText(), message);
    assert.equal(await input.inputValue(), raw);
  }
  await input.evaluate(node => { node.value = "a".repeat(200001); });
  await page.locator("#trialJsonValidateBtn").click();
  assert.match(await page.locator("#trialJsonMessage").innerText(), /超过 200,000/);
  const value = '{"name":"<a href=test>","a":1}';
  await input.fill(value);
  assert.equal(await page.locator("#trialJsonMessage").innerText(), "");
  await page.locator("#trialJsonFormatBtn").click();
  assert.equal(await page.locator("#trialJsonOutput a").count(), 0);
  assert.equal(await page.locator("#trialJsonOutput").textContent(), JSON.stringify(JSON.parse(value), null, 2));
  await page.locator("#trialJsonClearBtn").click();
  await page.locator("#trialJsonUndo").click();
  assert.equal(await input.inputValue(), value);
}

async function checkCatalog({ page }) {
  const input = page.locator("#toolSearchInput");
  await input.waitFor();
  await page.waitForFunction(() => document.querySelector("#toolResultCount").textContent.includes("103"));
  await page.locator('[data-tool-category="text"]').click();
  await input.fill("JSON");
  await page.waitForFunction(() => document.querySelectorAll("#toolCatalog .tool-card").length === 6);
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await settle(page, "#toolsPanel");
    const rows = await page.locator("#toolCatalog .tool-card").evaluateAll(cards =>
      cards.map(card => {
        const r = card.getBoundingClientRect();
        const main = card.querySelector(".tool-open").getBoundingClientRect();
        const favorite = card.querySelector(".tool-card-favorite").getBoundingClientRect();
        return { y: r.y, bottom: r.bottom, separated: main.right <= favorite.left + 1 && favorite.width >= 44 };
      }));
    assert(rows.every(row => row.separated));
    assert(rows.filter(row => row.y >= 0 && row.bottom <= 844).length >= (width === 390 ? 4 : 6), JSON.stringify(rows));
  }
  await input.press("Escape");
  await page.waitForSelector('[data-tool-category="text"][aria-pressed="true"]');
  await input.fill("JSON 格式化");
  await input.press("Enter");
  await page.waitForSelector("#textToolInput");
  await page.fill("#textToolInput", '{"a":1}');
  await page.click("#runTextToolBtn");
  assert.equal(await page.locator("#jsonResult").textContent(), '{\n  "a": 1\n}');
  await page.click("#clearTextToolBtn");
  await page.click("#undoJsonClear");
  assert.equal(await page.inputValue("#textToolInput"), '{"a":1}');
}

async function checkReceipts({ page }) {
  const app = { latest_version_name: "3.8.1", latest_version_code: 38, apk_size_bytes: 8192,
    download_url: "/api/app/download", apk_sha256: "b".repeat(64), apk_file_name: "test.apk" };
  let fail;
  await page.route("**/api/app/config", route => new Promise(resolve => {
    fail = () => resolve(route.fulfill({ status: 503, json: {} }));
  }));
  await page.goto(base + "/download");
  await page.waitForSelector("#downloadVersion");
  assert.equal(await page.locator("#downloadVersion").textContent(), "正在核对…");
  assert(await page.locator("#downloadCopyShaBtn").isDisabled());
  await page.waitForRequest("**/api/app/config", { timeout: 500 }).catch(() => assert(fail));
  await page.route("**/api/app/config", route => route.fulfill({ status: 503, json: {} }));
  fail();
  await page.waitForSelector("#downloadRetryBtn:visible");
  assert(await page.locator("#downloadCopyShaBtn").isDisabled());
  assert.equal(await page.locator("#downloadVersion").textContent(), "版本待核实");
  await page.route("**/api/app/config", route => route.fulfill({ json: { ok: true, app } }));
  await page.click("#downloadRetryBtn");
  await page.waitForSelector("#downloadCopyShaBtn:enabled");
  assert.equal(await page.locator("#downloadVersion").textContent(), "v3.8.1 (38)");
  assert.equal(await page.locator("#downloadSha").textContent(), app.apk_sha256);

  const states = ["operational", "degraded", "outage", "unknown"];
  let payload = {};
  await page.route("**/api/observability/public", route => route.fulfill({ json: payload }));
  await page.goto(base + "/status");
  await page.getByText("暂时无法确认服务状态").waitFor();
  assert.equal(await page.locator(".status-summary-card .status-badge").innerText(), "状态未知");
  for (const count of [1, 2, 3, 4]) {
    payload = { overall_status: states[count - 1], components: states.slice(0, count).map((status, i) => ({ label: "服务" + i, status })) };
    await page.click("#statusRefreshBtn");
    await page.locator(".status-component-card").nth(count - 1).waitFor();
    if (count > 1) assert((await page.locator(".status-impact").innerText()).includes("服务" + (count - 1)));
  }
  payload = { overall_status: "operational", components: [{ label: "财务 AI 辅助", status: "paused" }] };
  await page.click("#statusRefreshBtn");
  await page.getByText("按策略暂停", { exact: true }).waitFor();
  assert.match(await page.locator(".status-banner-title").innerText(), /核心服务运行正常/);
  assert.equal(await page.locator(".status-impact").count(), 0);
  await page.goto(base + "/changelog");
  const links = page.locator("#changelogList [data-changelog-select]");
  await links.first().waitFor();
  assert(await links.count() >= 2);
  assert.equal(await page.locator("#changelogList h2").filter({ hasText: /\bTask\s*\d+/i }).count(), 0);
  await links.nth(1).click();
  assert(new URL(page.url()).hash);
  assert.equal(await links.count(), await page.locator("#changelogList [data-copy-version]").count());
}

async function checkFooter({ page }) {
  const footer = page.locator("#siteHelpFooter");
  await footer.waitFor();
  const shortcuts = page.locator("#homeQuickShortcuts [data-home-shortcut-id]");
  await shortcuts.first().waitFor();
  assert.deepEqual(await shortcuts.evaluateAll(items => items.map(item => item.dataset.homeShortcutId)),
    ["language", "finance", "tools", "transfer"]);
  assert.equal(await shortcuts.locator(".gpt-shortcut-icon svg").count(), 4);
  for (const width of [320, 390, 768, 980, 981, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (let step = 0; step < (width > 980 ? 2 : 1); step++) {
      if (step) await page.locator("#sidebarCollapseBtn").click();
      await settle(page, "#v3Sidebar");
      const position = await footer.evaluate(node => {
        node.scrollIntoView({ block: "end", behavior: "instant" });
        const rect = node.getBoundingClientRect();
        const content = document.createRange();
        content.selectNodeContents(node);
        const text = content.getBoundingClientRect();
        return { center: (rect.left + rect.right) / 2, text: (text.left + text.right) / 2,
          height: rect.height, overflow: document.documentElement.scrollWidth - innerWidth,
          collapsed: document.body.dataset.sidebarCollapsed };
      });
      assert.ok(Math.abs(position.center - width / 2) <= 1 && Math.abs(position.text - width / 2) <= 1,
        width + "px " + JSON.stringify(position));
      assert.ok(position.overflow <= 1);
      assert.ok(position.height <= (width >= 981 ? 68 : 160), "compact footer " + JSON.stringify(position));
    }
  }
}

const engines = { chrome: chromium, msedge: chromium, chromium, firefox, webkit };
const name = process.argv[2] || "chromium";
const engine = engines[name];
assert(engine, "Choose chrome, msedge, chromium, firefox or webkit");
const browser = await engine.launch(engine === chromium && name !== "chromium" ? { channel: name } : {});
let failed = 0;
let runs = 0;
console.log(name, browser.version());
async function run(label, options, test) {
  if (process.argv[3] && !label.match(new RegExp(process.argv[3]))) return;
  runs++;
  let fixture;
  try {
    fixture = await open(browser, options);
    await test(fixture);
    assert.deepEqual(fixture.api.errors, []);
    console.log("PASS", label);
  } catch (error) {
    failed++;
    console.error("FAIL", label, error, fixture?.api.errors);
  } finally {
    await fixture?.context.close();
  }
}
try {
  for (const colorScheme of ["light", "dark"]) {
    const reducedMotion = colorScheme === "dark" ? "reduce" : "no-preference";
    const options = { colorScheme, reducedMotion };
    await run("A05 A07 A08 A09 " + colorScheme, options, checkLaunch);
    await run("A06 JSON " + colorScheme, { ...options, account: signedIn, path: "/tools" }, checkCatalog);
    await run("footer " + colorScheme, { ...options, width: 1440, height: 900, account: signedIn }, checkFooter);
    await run("A03 " + colorScheme, options, checkHeader);
    await run("A02 " + reducedMotion, options, fixture => checkDrawer(fixture, colorScheme === "dark" ? 480 : 844));
    await run("A01 " + colorScheme, options, checkSearch);
    await run("A04 " + colorScheme, { ...options, path: "/trial" }, checkReconnect);
    await run("A17 " + colorScheme, { ...options, path: "/account", width: 1440, height: 900, account: signedIn }, checkSwitches);
  }
  await run("A10 A13 A16", {}, checkReceipts);
  await run("session expiry", { path: "/trial", account: signedIn }, fixture => checkReconnect(fixture, true));
  await run("membership and identity", { width: 1440, path: "/login" }, checkAccess);
} finally {
  await browser.close();
}
assert(runs > 0, "No matching UX scenarios");
if (failed) process.exitCode = 1;
