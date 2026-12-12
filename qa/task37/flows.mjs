import assert from "node:assert/strict";
import path from "node:path";
import { rename } from "node:fs/promises";

const card = id => '[data-workspace-card="' + id + '"]';
const action = (id, key) => card(id) + ' [data-workspace-action="' + key + '"]';
const order = p => p.locator("#workspaceBentoGrid [data-workspace-card]:visible").evaluateAll(rows => rows.map(r => r.dataset.workspaceCard));
const text = (p, selector, hasText) => p.locator(selector).filter({ hasText }).first().waitFor();
const press = "#workspaceCustomizeBtn";
const hide = id => action(id, "hide");
const restore = id => '[data-workspace-restore="' + id + '"]';
const masked = p => text(p, card("finance"), "金额已隐藏");
const synced = p => text(p, "#workspaceSyncStatus", "已同步");
const checkPrivate = async p => assert.doesNotMatch(await p.locator("#authHomeLauncher").innerHTML(),
  /Private(Title|Message|Note|Clip)|Merchant|Sensitive|Recalled|Expired|Deleted|1,234,567|1,228,397|6,170\.00/);
const prefsPath = "/api/account/home-preferences";
const dashboard = "/api/dashboard";
const matches = endpoint => r => new URL(r.url()).pathname === endpoint && r.ok();

async function inspectLayout(p, width) {
  await p.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const result = await p.evaluate(() => {
    const cards = [...document.querySelectorAll("#workspaceBentoGrid article:not([hidden])")];
    const controls = [...document.querySelectorAll("#authHomeLauncher button")].filter(x => x.checkVisibility());
    const rects = cards.map(x => x.getBoundingClientRect());
    const overlaps = rects.some((a, i) => rects.slice(i + 1).some(b =>
      Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
      Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1));
    const overflow = [...cards, ...controls].filter(el => {
      const box = el.getBoundingClientRect();
      return box.left < -1 || box.right > innerWidth + 1 || el.scrollWidth > el.clientWidth + 2;
    }).map(el => el.id || el.dataset.workspaceCard || el.textContent.trim().slice(0, 20));
    return { width: innerWidth, columns: new Set(rects.map(r => Math.round(r.left))).size,
      cardCount: cards.length, buttons: controls.length, overlaps, overflow };
  });
  assert.equal(result.width, width);
  assert.equal(result.cardCount, 8);
  assert.equal(result.overlaps, false, JSON.stringify(result));
  assert.deepEqual(result.overflow, [], JSON.stringify(result));
  if (width <= 412) assert.equal(result.columns, 1);
  return result;
}

async function drag(p, shot) {
  const handle = p.locator(card("learning") + " [data-workspace-drag-handle]");
  await handle.scrollIntoViewIfNeeded();
  const a = await handle.boundingBox();
  const b = await p.locator(card("finance")).boundingBox();
  await p.evaluate(() => {
    const grid = document.querySelector("#workspaceBentoGrid");
    window.__drag = null;
    document.addEventListener("pointermove", function start(event) {
      if (!event.buttons) return;
      document.removeEventListener("pointermove", start, true);
      const observer = new MutationObserver(() => {
        if (grid.dataset.dragActive !== "true") return;
        window.__drag = performance.now() - event.timeStamp;
        observer.disconnect();
      });
      observer.observe(grid, { attributes: true });
    }, true);
  });
  await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await p.mouse.down();
  await p.mouse.move(b.x + b.width * 0.1, b.y + 40, { steps: 15 });
  await p.waitForSelector("#workspaceBentoGrid[data-drag-active=true]");
  await shot("drag");
  await p.mouse.up();
  assert.equal((await order(p))[0], "finance");
  await handle.press("ArrowUp");
  assert.equal((await order(p))[0], "learning");
  return p.evaluate(() => Math.round(window.__drag));
}

export async function runFlows({ browser, fixture, login, out, timedClick, errors }) {
  const { origin, db } = fixture;
  const result = { timings: {}, viewports: [], checks: [] };
  const ok = name => { console.log(name); result.checks.push(name); };
  const options = { locale: "zh-CN", colorScheme: "light", viewport: { width: 1440, height: 900 } };
  const desktop = await browser.newContext(options);
  const mobile = await browser.newContext({ ...options, isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } });
  const watch = async context => {
    const p = await context.newPage();
    p.setDefaultTimeout(15000);
    p.on("pageerror", e => errors.push(e.message));
    return p;
  };
  const p = await watch(desktop);
  const requests = [];
  p.on("request", req => {
    const url = new URL(req.url());
    if (url.pathname === dashboard) requests.push(url.searchParams.get("modules"));
  });
  const shot = (name, page = p) => page.screenshot({ path: path.join(out, name + ".png") });
  const pref = async () => db.prepare("SELECT revision,preferences_json FROM task37_home_preferences WHERE user_id='aeris37a'").first();
  let m, videoContext;
  try {
    const first = p.waitForResponse(matches(dashboard));
    await login(p);
    const initial = await (await first).json();
    assert.equal(initial.finance.count, 501);
    assert.equal(initial.finance.by_currency, undefined);
    assert.equal(initial.clipboard.recent.length, 1);
    assert.ok(initial.messages.unread_count > 0);
    assert.ok(initial.messages.security_count > 0);
    assert.doesNotMatch(JSON.stringify(initial), /Private|Merchant|Sensitive|Recalled|Expired|Deleted|amount_minor/);
    await masked(p);
    await checkPrivate(p);
    await text(p, card("account"), "永久");
    await text(p, card("learning"), "今日");
    await text(p, card("clipboard"), "文本");
    await text(p, card("messages"), "条未读");
    const defaults = await order(p);
    assert.equal(defaults.length, 8);
    ok("authenticated summaries and masked API + DOM");

    const t = result.timings;
    const startRequests = requests.length;
    t.edit = await timedClick(p, press, "#workspaceDiscardBtn");
    t.hide = await timedClick(p, hide("finance"), restore("finance"));
    assert.equal(await p.locator(card("finance")).isVisible(), false);
    t.restore = await timedClick(p, restore("finance"), card("finance"));
    result.hideRestoreRequests = requests.slice(startRequests);
    await p.click(action("learning", "width"));
    assert.equal(await p.locator(card("learning")).getAttribute("data-wide"), "true");
    await shot("editing");
    await p.click("#workspaceDiscardBtn");
    assert.equal(await p.locator(card("learning")).getAttribute("data-wide"), "false");
    await p.click(press);
    t.drag = await drag(p, shot);
    await p.click(action("learning", "down"));
    await p.click(hide("clipboard"));
    assert.equal(await pref(), null, "draft must not upload");
    await p.evaluate(() => {
      const profile = encodeURIComponent("我");
      localStorage.setItem("studyGoal:v1:aeris37a:" + profile + ":japanese", "20");
      localStorage.setItem("studyHistory:v1:aeris37a:" + profile, JSON.stringify([{
        id: "t37-learning", finishedAt: new Date().toISOString(), language: "japanese",
        mode: "normal", total: 13, correct: 11, skipped: 1, durationSec: 60,
      }]));
    });
    await p.reload();
    // One of the thirteen questions was skipped. Only twelve were answered.
    await text(p, card("learning"), "12 / 20");
    assert.doesNotMatch(await p.locator(card("learning")).innerText(), /13 \/ 20/);
    await p.waitForSelector(restore("clipboard"));
    assert.equal((await order(p))[0], "finance");
    assert.equal(await pref(), null);
    await p.click("#workspaceSaveBtn");
    await synced(p);
    assert.equal((await pref()).revision, 1);
    if (await p.locator("#workspaceDiscardBtn").isVisible()) await p.click(press);
    ok("drag, keyboard, resize, discard, recover draft without write, save");

    const peer = await watch(desktop);
    const hidden = peer.waitForResponse(matches(dashboard));
    await peer.goto(origin);
    assert.equal((await (await hidden).json()).clipboard, undefined);
    await synced(peer);
    assert.deepEqual(await order(peer), await order(p));
    m = await watch(mobile);
    await login(m);
    await synced(m);
    assert.deepEqual(await order(m), await order(p));
    await m.tap(press);
    await m.tap(action("finance", "down"));
    await m.tap(restore("clipboard"));
    assert.deepEqual(await order(m), defaults);
    await m.tap(hide("messages"));
    await mobile.setOffline(true);
    await m.tap(press);
    await text(m, "#workspaceSyncStatus", "等待同步");
    await text(m, card("finance"), "当前离线");
    await shot("offline", m);
    assert.equal((await pref()).revision, 1);
    await mobile.setOffline(false);
    await synced(m);
    assert.equal((await pref()).revision, 2);
    await p.bringToFront();
    await p.click("#workspaceRefreshBtn");
    await p.waitForSelector(card("messages"), { state: "hidden" });
    await peer.waitForSelector(card("messages"), { state: "hidden" });
    assert.deepEqual(await order(p), await order(m));
    await peer.close();
    await p.click(press);
    await p.click("#workspaceResetBtn");
    await p.click(press);
    await synced(p);
    assert.deepEqual(await order(p), defaults);
    ok("hidden data skipped, mobile reorder, offline save + reconnect, device and tab sync, restore defaults");

    await p.click("#personalFloatingCards summary");
    await p.click("#homeLayoutToggle");
    await p.waitForSelector("#personalFloatingCards[open] #homeLayoutToggle[aria-pressed=true]");
    await p.locator("#personalFloatingCards .public-hero-scene").scrollIntoViewIfNeeded();
    await shot("floating-layout");
    await p.click("[data-widget-edit=learning]");
    await p.selectOption("#homeWidgetEditor select[name=size]", "small");
    await p.selectOption("#homeWidgetEditor select[name=contentMode]", "wrong");
    await shot("floating-editor");
    await p.click("#homeWidgetEditor [type=submit]");
    await text(p, "#homeSceneLearningLabel", "错题");
    await p.waitForSelector('[data-home-widget=learning][data-size=small]');
    await p.mouse.wheel(0, 1400);
    await shot("floating");
    await p.click("#personalFloatingCards summary");
    await p.click("#workspaceRefreshBtn");
    await masked(p);
    ok("floating cards and independent geometry");

    const reveal = p.waitForResponse(r => matches(dashboard)(r) && new URL(r.url()).searchParams.get("amounts") === "1");
    await p.click("#workspacePrivacyBtn");
    const raw = await (await reveal).json();
    assert.equal(raw.finance.by_currency[0].balance_minor, 122839789);
    await text(p, card("finance"), "1,228,397.89");
    await text(p, card("finance"), "6,170.00");
    await shot("revealed");
    await p.click("#workspacePrivacyBtn");
    await masked(p);
    await checkPrivate(p);
    await synced(p);
    await p.click(card("messages") + " .space-links [data-workspace-route]");
    await p.click("#task27Inbox [data-task27-close]");
    await p.click("#homeLauncherSearchBtn");
    await p.waitForSelector("#commandPaletteInput");
    await p.keyboard.press("Escape");
    await p.click('[data-home-shortcut-id=tools]');
    await p.fill("#toolSearchInput", "JSON 格式化");
    await p.click('#toolCatalog [data-open-tool="json-format"]');
    await p.waitForURL("**/tools/json-format");
    await p.click('#v3Sidebar [data-v3-nav=home]');
    await p.click('#workspaceActivityList button[data-workspace-route="/tools/json-format"]');
    await p.waitForURL("**/tools/json-format");
    await p.click('#v3Sidebar [data-v3-nav=home]');
    await masked(p);
    ok("accurate money, privacy, messages, search, tools, recent activity links");


    await m.bringToFront();
    await m.tap("#workspaceRefreshBtn");
    await text(m, card("messages"), /条未读|暂无未读消息/);
    await masked(m);
    for (const width of [320, 360, 384, 390, 412, 768, 1024, 1280, 1440, 1920, 2560]) {
      const small = width < 1024;
      const page = small ? m : p;
      await page.bringToFront();
      const height = width === 320 ? 568 : width === 1024 ? 640 : small ? 844 : 900;
      const colorScheme = [360, 412, 1280, 1920].includes(width) ? "dark" : "light";
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ colorScheme, reducedMotion: width === 384 ? "reduce" : "no-preference" });
      if (width === 1280 || width === 1440) await page.click("#sidebarCollapseBtn");
      await page.keyboard.press("Control+Home");
      await page.waitForFunction(() => window.scrollY === 0);
      await masked(page);
      const layout = await inspectLayout(page, width);
      result.viewports.push(layout);
      Object.assign(layout, { height, colorScheme });
      await shot("home-" + width, page);
      const bottom = page.locator("#personalFloatingCards summary");
      const begin = (await bottom.boundingBox()).y;
      await page.mouse.move(Math.floor(width * .7), Math.floor(height * .5));
      if (small) {
        const touch = await page.context().newCDPSession(page);
        for (let n = 0; n < 8 && (await bottom.boundingBox()).y > height - 60; n++) {
          const send = (type, y) => touch.send("Input.dispatchTouchEvent", {
            type, touchPoints: y ? [{ x: Math.round(width / 2), y: Math.round(y) }] : [],
          });
          await send("touchStart", height * .82);
          for (let i = 1; i <= 6; i++) await send("touchMove", height * (.82 - i * .08));
          await send("touchEnd");
        }
        await touch.detach();
      } else await page.mouse.wheel(0, 6000);
      await page.waitForFunction(() => {
        const el = document.querySelector("#personalFloatingCards summary");
        const r = el.getBoundingClientRect();
        return r.bottom <= innerHeight + 1 && el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
      });
      layout.scrollDistance = Math.round(begin - (await bottom.boundingBox()).y);
      if (small) assert.ok(layout.scrollDistance > 0);
      if ([320, 390, 768, 1280].includes(width)) await shot("bottom-" + width, page);
      if (small) {
        await bottom.tap();
        await page.tap("[data-widget-edit=learning]");
        await page.waitForSelector("#homeWidgetEditor[open]");
        await page.tap("#homeWidgetEditor [data-widget-cancel]");
        await bottom.tap();
        await page.tap(press);
        await inspectLayout(page, width);
        if ([320, 390].includes(width)) {
          await page.locator(card("finance")).scrollIntoViewIfNeeded();
          await shot("mobile-edit-" + width, page);
        }
        await page.tap(hide("finance"));
        await page.tap(restore("finance"));
        await page.tap("#workspaceDiscardBtn");
        if ([320, 360, 390].includes(width)) {
          await masked(page);
          await page.locator(card("finance")).scrollIntoViewIfNeeded();
          await shot("mobile-cards-" + width, page);
        }
      }
      console.log("viewport", width);
    }
    ok("11 viewports, light/dark, sidebar, short screens, reduced motion, scrolling and tap");

    videoContext = await browser.newContext({ ...options, storageState: await desktop.storageState({ indexedDB: true }),
      recordVideo: { dir: out, size: { width: 1440, height: 900 } } });
    const v = await watch(videoContext);
    await v.goto(origin);
    await masked(v);
    await v.click(press);
    await drag(v, async () => {});
    await v.click(hide("finance"));
    await v.click(restore("finance"));
    await v.click(action("learning", "width"));
    await v.click(press);
    await synced(v);
    await v.click("#workspacePrivacyBtn");
    await text(v, card("finance"), "1,228,397.89");
    await v.click("#workspacePrivacyBtn");
    await masked(v);
    await v.click("#workspaceRefreshBtn");
    await masked(v);
    await v.mouse.wheel(0, 1000);
    await v.click(card("clipboard") + " [data-workspace-route]");
    await v.waitForSelector("#clipboardPage");
    const video = v.video();
    await videoContext.close();
    await rename(await video.path(), path.join(out, "dashboard.webm"));
    ok("recorded drag, hide, restore, save, privacy, refresh and clipboard link");

    await p.bringToFront();
    await db.prepare("UPDATE task13_user_memberships SET status='cancelled' WHERE id='mem-t37'").run();
    await db.prepare("UPDATE task36_clipboard_items SET state='recalled' WHERE state='active' AND is_sensitive=0").run();
    await p.click("#workspaceRefreshBtn");
    await text(p, card("finance"), "无相应权限");
    await text(p, card("clipboard"), "暂无可显示记录");
    assert.doesNotMatch(await p.innerText(card("account")), /永久/);
    await checkPrivate(p);
    await p.setViewportSize({ width: 1440, height: 900 });
    await text(p, "#sidebarAccountPlan", "普通");
    await p.waitForSelector("#sidebarFinanceLock:not([hidden])");
    await text(p, card("finance"), "无相应权限");
    await text(p, card("tools"), "无相应权限");
    await shot("revoked");
    await p.click("#accountMenu > summary");
    await p.click("#logoutBtn");
    await p.waitForSelector("#authHomeLauncher", { state: "hidden" });
    assert.doesNotMatch(await p.locator("#workspaceBentoGrid").textContent(), /501 笔|条未读|JSON 格式化/);
    const longName = "aeris37b" + "x".repeat(30);
    await db.prepare("UPDATE task12_users SET username=?1,username_normalized=?1 WHERE id='aeris37b'").bind(longName).run();
    await p.setViewportSize({ width: 320, height: 568 });
    await login(p, longName);
    await text(p, card("clipboard"), "暂无可显示记录");
    assert.doesNotMatch(await p.innerText("#authHomeLauncher"), /501 笔|aeris37a|永久|使用了JSON/);
    await inspectLayout(p, 320);
    await p.keyboard.press("Control+Home");
    await p.waitForFunction(() => window.scrollY === 0);
    await shot("account-b");
    ok("revoked permissions, recalled clipboard, logout and distinct user");
    assert.deepEqual(errors, []);
    return result;
  } catch (e) {
    for (const page of [p, m, ...videoContext?.pages() || []]) {
      if (page && !page.isClosed()) {
        await shot("failure-" + page.viewportSize().width, page);
        console.error(new URL(page.url()).pathname, await page.evaluate(() => {
          const summary = document.querySelector("#personalFloatingCards summary");
          const rect = summary.getBoundingClientRect();
          return { width: innerWidth, scrollY, height: innerHeight, bottom: rect.bottom, hit: document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)?.id,
            refresh: document.querySelector("#workspaceRefreshStatus")?.textContent, sync: document.querySelector("#workspaceSyncStatus")?.textContent };
        }));
      }
    }
    console.error(errors);
    throw e;
  } finally {
    await videoContext?.close();
    await mobile.close();
    await desktop.close();
  }
}
