// Run from the repository root with Chrome and the Task58 merge available locally.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { relative, sep } from "node:path";
import { chromium } from "playwright";
import { readWorkerRelease } from "../../scripts/release_contract.mjs";
import { snapshot } from "../task54/snapshot.mjs";
import { openFixture, session } from "../task57/session.mjs";

const base = "a3ef3580db857a189f3fdfc2154243ebd4e4554f";
const old = snapshot(base);
const previous = readWorkerRelease(old.get("sw.js").toString());
const current = readWorkerRelease(await readFile("sw.js", "utf8"));
const renderer = "js/core/home-floating.js";
assert.notEqual(current.release, previous.release);
assert.ok(previous.install.includes("/" + renderer + "?release=" + previous.release));
assert.ok(![...current.install, ...current.optional, ...Object.keys(current.integrity)].some(path => path.includes(renderer)));

let upgrading = false, browser;
const requests = [], errors = [];
const fixture = await openFixture(process.cwd(), { readAsset(path) {
  const name = relative(process.cwd(), path).split(sep).join("/");
  if (!upgrading && old.has(name)) return old.get(name);
  requests.push(name);
  return readFile(path);
} });
try {
  browser = await chromium.launch({ channel: "chrome" });
  const user = "aeris37a";
  const storageState = await session(browser, fixture, user);
  const context = await browser.newContext({ storageState, locale: "zh-CN", viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.on("pageerror", error => errors.push(error.message));
  const key = "aerisHomeWidgets:v2:" + user;
  const local = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
  const remote = () => fixture.db.prepare("SELECT revision,preferences_json FROM task37_home_preferences WHERE user_id=?").bind(user).first();
  const receipt = () => page.waitForResponse(r => r.url().endsWith("/api/account/home-preferences") && r.request().method() === "POST" && r.ok());
  const controlled = release => page.waitForFunction(value => navigator.serviceWorker.controller?.scriptURL.includes(value), release, {timeout:45000});
  const synced = () => page.locator("#workspaceSyncStatus").filter({hasText:"已同步"}).waitFor();
  const grid = page.locator("#workspaceBentoGrid");
  const visible = () => grid.locator("[data-workspace-card]:visible").evaluateAll(cards => cards.map(el => el.dataset.workspaceCard));

  await page.goto(fixture.origin);
  await controlled(previous.release);
  await page.click("#personalFloatingCards summary");
  await page.click("#homeLayoutToggle");
  await page.click("[data-widget-edit=learning]");
  await page.selectOption("#homeWidgetEditor select[name=size]", "small");
  await page.selectOption("#homeWidgetEditor select[name=contentMode]", "wrong");
  const legacySave = receipt();
  await page.click("#homeWidgetEditor [type=submit]");
  await legacySave;
  await synced();
  await page.click("#personalFloatingCards summary");
  await page.click("#workspaceCustomizeBtn");
  await page.click('[data-workspace-card="learning"] [data-workspace-action="down"]');
  await page.click('[data-workspace-card="tools"] [data-workspace-action="width"]');
  // Compact mode hides width controls, but keeps the wide preference.
  await page.click("#workspaceDensityBtn");
  assert.equal(await page.locator('[data-workspace-card="tools"] [data-workspace-action="width"]').isVisible(), false);
  await page.click('[data-workspace-card="messages"] [data-workspace-action="hide"]');
  const layoutSave = receipt();
  await page.click("#workspaceSaveBtn");
  await layoutSave;
  await synced();
  const before = await local();
  const cloud = await remote();
  assert.equal(before.learning.contentMode, "wrong");
  assert.equal(before.learning.layouts.desktop.size, "small");
  assert.equal(before.workspace.density, "compact");
  assert.deepEqual(before.workspace.hidden, ["messages"]);
  assert.deepEqual(before.workspace.wide, ["tools"]);
  assert.equal(before.workspace.order[0], "finance");
  const order = await visible();
  assert.equal(order.length, 7);

  upgrading = true;
  await page.reload();
  await controlled(current.release);
  await synced();
  assert.ok(requests.includes("sw.js"));
  assert.ok(!requests.includes(renderer));
  assert.equal(await page.locator("#personalFloatingCards,#floatingCardTemplate,#homeWidgetEditor,[data-home-widget],.hero-scene-card").count(), 0);
  assert.equal(await grid.getAttribute("data-density"), "compact");
  assert.deepEqual(await visible(), order);
  assert.deepEqual(await local(), before);
  assert.deepEqual(await remote(), cloud);

  await page.click("#workspaceCustomizeBtn");
  await grid.locator('[data-workspace-card="learning"] [data-workspace-drag-handle]').press("ArrowUp");
  const nextSave = receipt();
  await page.click("#workspaceSaveBtn");
  await nextSave;
  await synced();
  const saved = await local();
  assert.deepEqual(saved.workspace.order, ["learning","finance",...before.workspace.order.slice(2)]);
  for (const field of ["learning","finance","tools","privacy","quickShortcuts"]) assert.deepEqual(saved[field], before[field], field);
  const next = await remote();
  assert.equal(next.revision, cloud.revision + 1);
  const shared = JSON.parse(next.preferences_json);
  assert.equal(shared.contentModes.learning, "wrong");
  assert.deepEqual(shared.workspace, saved.workspace);
  assert.doesNotMatch(next.preferences_json, /"layouts"|"rotation"/);

  await context.setOffline(true);
  const offline = await page.evaluate(async url => ({
    previous: await (await fetch(url)).text(),
    html: await (await fetch("/index.html")).text(),
  }), "/" + renderer + "?release=" + previous.release);
  assert.equal(offline.previous, old.get(renderer).toString());
  assert.ok(offline.html.includes("/app.js?release=" + current.release));
  assert.ok(!offline.html.includes("personalFloatingCards"));
  await page.reload();
  assert.deepEqual(await local(), saved);
  await context.setOffline(false);
  await page.reload();
  await synced();
  assert.deepEqual(await visible(), saved.workspace.order.filter(id => !saved.workspace.hidden.includes(id)));
  assert.deepEqual(await remote(), next);
  assert.equal(await page.locator("#personalFloatingCards,#floatingCardTemplate,#homeWidgetEditor").count(), 0);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({base, from:previous.release, to:current.release, initialRevision:cloud.revision, finalRevision:next.revision,
    retainedOldBytes:true, newRendererRequests:requests.filter(name=>name===renderer).length, offlineReload:true, reconnected:true}));
} finally {
  await browser?.close();
  await fixture.close();
}
