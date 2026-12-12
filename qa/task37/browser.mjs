import assert from "node:assert/strict";
import path from "node:path";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { openFixture, stageBaseline } from "./fixture.mjs";

// Run one at a time from the repository root using node qa/task37/browser.mjs <mode>.
// before and after sample real sign-in with a fresh fixture and no service worker.
// flows keeps the worker enabled and exercises the installed product. preview is a quick local screenshot.
const mode = process.argv[2] || "after";
assert.ok(["before", "after", "preview", "flows"].includes(mode));
const scratch = path.resolve(".wrangler/task37-qa");
const out = path.join(scratch, mode);
await mkdir(out, { recursive: true });
const baseline = mode === "before" ? await stageBaseline(scratch) : null;
const fixture = await openFixture(baseline || process.cwd());
let browser, page;
const errors = [];

async function login(page, username = "aeris37a") {
  await page.goto(fixture.origin + "/login");
  await page.fill("#usernameInput", username);
  await page.fill("#secretInput", fixture.password);
  const pending = page.waitForResponse(r => new URL(r.url()).pathname === "/api/messages/pending");
  await page.click("#loginSubmitBtn");
  await page.locator("#dashboardGreeting").filter({ hasText: username }).waitFor();
  const dismiss = page.locator("#siteMessageModal:not(.hidden) #siteMessageCloseBtn");
  const notifications = await (await pending).json();
  for (const message of notifications.messages || []) {
    assert.equal(message.purpose, "mfa_advice");
    await dismiss.click();
    await dismiss.waitFor({ state: "hidden" });
  }
}

function instrument() {
  const visible = selector => document.querySelector(selector)?.checkVisibility({ checkOpacity: true });
  const m = window.__bench = { shift: 0 };
  new PerformanceObserver(list => {
    for (const e of list.getEntries()) if (!e.hadRecentInput) m.shift += e.value;
  }).observe({ type: "layout-shift", buffered: true });
  function sample() {
    if (visible("#authHomeLauncher")) {
      m.structure ??= performance.now();
      if (visible("#dashboardMembershipName") && document.querySelector("#dashboardMembershipName").textContent.trim() &&
          visible("#homeQuickShortcuts button")) m.firstUseful ??= performance.now();
      if (visible("#homeQuickShortcuts button")) m.firstShortcut ??= performance.now();
      const learning = document.querySelector("[data-workspace-card=learning] [data-ws-value]");
      if (learning?.checkVisibility({ checkOpacity: true }) && learning.textContent.trim()) m.firstBento ??= performance.now();
      if (!visible("#entryScreen") && m.firstUseful) m.exposed ??= performance.now();
    }
    if ((!m.exposed || (!m.firstBento && document.querySelector("#workspaceBentoGrid"))) && performance.now() < 15000) requestAnimationFrame(sample);
  }
  requestAnimationFrame(sample);
}

async function timedClick(page, target, result) {
  await page.evaluate(({ target, result }) => {
    window.__latency = null;
    const start = event => {
      if (!event.isTrusted || !event.target.closest(target)) return;
      document.removeEventListener("click", start, true);
      function inspect() {
        const node = document.querySelector(result);
        if (node?.checkVisibility({ checkOpacity: true })) window.__latency = performance.now() - event.timeStamp;
        else if (performance.now() - event.timeStamp < 5000) requestAnimationFrame(inspect);
      }
      requestAnimationFrame(inspect);
    };
    document.addEventListener("click", start, true);
  }, { target, result });
  await page.click(target);
  await page.waitForFunction(() => window.__latency !== null);
  return page.evaluate(() => Math.round(window.__latency));
}

const shot = async name => page.screenshot({ path: path.join(out, name + ".png") });

async function sample(page, width, run) {
  const started = performance.now();
  await page.goto(fixture.origin + "/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.__bench.exposed);
  await page.waitForLoadState("networkidle");
  const result = await page.evaluate(() => {
    const all = performance.getEntriesByType("resource");
    const api = all.filter(e => new URL(e.name).pathname.startsWith("/api/"))
      .map(e => ({ path: new URL(e.name).pathname, end: Math.round(e.responseEnd), duration: Math.round(e.duration) }));
    const { structure, firstUseful, firstShortcut, firstBento, exposed, shift } = window.__bench;
    return {
      structure: Math.round(structure), firstUseful: Math.round(firstUseful), exposed: Math.round(exposed),
      firstShortcut: Math.round(firstShortcut), firstBento: firstBento ? Math.round(firstBento) : null,
      lastApi: Math.max(0, ...api.map(e => e.end)), apiCount: api.length,
      requestsIncludingDocument: all.length + 1, shift: +shift.toFixed(5), api,
    };
  });
  result.scriptWait = Math.round(performance.now() - started);
  assert.equal(result.firstBento !== null, mode === "after");
  assert.equal(result.api.some(r => r.path === "/api/dashboard"), mode === "after");
  if (!run) await shot("home-" + width);
  result.shortcutsEdit = await timedClick(page, "#customizeShortcutsBtn", "#homeShortcutsOptions input");
  await page.click('[data-close-modal="homeShortcutsModal"]');
  result.shortcutTools = await timedClick(page, '[data-home-shortcut-id="tools"]', "#toolsPanel");
  assert.equal(new URL(page.url()).pathname, "/tools");
  const { api, ...timings } = result;
  console.log(width, run, timings);
  return { width, run, ...result };
}

try {
  browser = await chromium.launch({ channel: process.env.TASK37_BROWSER || "chrome", headless: true });
  const report = { mode, browser: browser.version(), samples: [], errors };
  if (mode === "flows") {
    const { runFlows } = await import("./flows.mjs");
    report.flows = await runFlows({ browser, fixture, login, out, timedClick, errors });
  } else {
    for (const [width, height] of [[1440, 900], [390, 844]]) {
      const context = await browser.newContext({ viewport: { width, height }, isMobile: width < 768,
        hasTouch: width < 768, colorScheme: "light", locale: "zh-CN", serviceWorkers: "block" });
      page = await context.newPage();
      page.setDefaultTimeout(12000);
      page.on("pageerror", e => errors.push(e.message));
      let authenticated = false;
      page.on("response", r => {
        const path = new URL(r.url()).pathname;
        if (!authenticated && r.status() === 401 && path === "/api/auth/session") return;
        if (r.status() >= 400) errors.push([r.status(), path]);
      });
      await page.addInitScript(instrument);
      await login(page);
      authenticated = true;
      if (mode === "preview") {
        await page.waitForLoadState("networkidle");
        await shot("home-" + width);
        console.log(await page.locator("#authHomeLauncher").innerText());
        if (await page.locator("#workspaceCustomizeBtn").isVisible()) {
          await page.click("#workspaceCustomizeBtn");
          await shot("editor-" + width);
        }
      } else {
        for (let i = 0; i < 3; i++) report.samples.push(await sample(page, width, i));
      }
      await context.close();
    }
  }
  await writeFile(path.join(out, "report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(out);
  assert.deepEqual(errors, []);
} catch (error) {
  if (page && !page.isClosed()) {
    await shot("failure");
    console.log(new URL(page.url()).pathname, errors);
  }
  throw error;
} finally {
  await browser?.close();
  await fixture.close();
  if (baseline && path.dirname(baseline) === scratch && /^baseline-[a-zA-Z0-9]{6}$/.test(path.basename(baseline))) {
    await rm(baseline, { recursive: true });
  }
}
