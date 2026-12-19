// Only a new disposable Chrome profile is used. Retain the seed for the same-origin upgrade.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
const [label, version, mode = "fresh"] = process.argv.slice(2);
assert.match(label, /^[a-z0-9-]+$/);
assert.match(version, /^\d{4}\.\d{2}\.\d{2}\.\d+$/);
assert.ok(["fresh", "seed", "upgrade"].includes(mode));
const out = "artifacts/task58/" + label;
const { origin, release, checks, sha } = JSON.parse(await readFile(out + "/hosted.json", "utf8"));
assert.match(origin, /^https:\/\/(?:thewyj\.uk|[a-f0-9]{8}\.thewyj-uk\.pages\.dev)$/);
assert.ok(checks.length && checks.every(check => check.ok));
const profile = "artifacts/task58/guest-profile";
if (mode !== "fresh") assert.equal(origin, "https://thewyj.uk");
if (mode === "seed") await mkdir(profile);
const ctx = await chromium.launchPersistentContext(mode === "fresh" ? "" : profile, {
  channel: "chrome", headless: true, viewport: { width: 390, height: 844 },
  locale: "zh-CN", colorScheme: "dark", isMobile: true, hasTouch: true, reducedMotion: "reduce",
});
const errors = [], states = [];
try {
  const p = ctx.pages()[0] || await ctx.newPage();
  p.on("pageerror", e => errors.push(e.message));
  p.setDefaultTimeout(60000);
  async function check(phase, expected, expectedVersion, offline) {
    await ctx.setOffline(offline);
    const res = await p.goto(origin + "/changelog", {waitUntil:"domcontentloaded"});
    assert.equal(res.status(), 200);
    if (offline) assert.ok(res.fromServiceWorker());
    await p.waitForFunction(({r,v}) => document.documentElement.dataset.bootState === "ready" &&
      document.querySelector("#changelogCurrentVersion")?.textContent.trim() === "v"+v &&
      document.querySelector('script[src^="/app.js?"]')?.src.endsWith("release="+r) &&
      navigator.serviceWorker.controller?.scriptURL.endsWith("v="+r), {r:expected, v:expectedVersion});
    await p.locator("#changelogList").waitFor();
    const state = await p.evaluate(() => ({ lang: document.documentElement.lang,
      theme: document.documentElement.dataset.theme, sw: navigator.serviceWorker.controller.scriptURL,
      version: document.querySelector("#changelogCurrentVersion").textContent.trim() }));
    states.push({phase, offline, fromWorker: res.fromServiceWorker(), ...state});
    assert.equal(state.lang, "ja");
    assert.equal(state.theme, "dark");
  }
  if (mode === "upgrade") {
    const old = JSON.parse(await readFile("artifacts/task58/base/seed.json", "utf8"));
    assert.equal(old.origin, origin);
    assert.notEqual(old.release, release);
    await check("old-offline", old.release, old.version, true);
    await ctx.setOffline(false);
  } else {
    const home = await p.goto(origin + "/");
    assert.equal(home.status(), 200);
    await p.waitForFunction(() => document.documentElement.dataset.bootState === "ready");
    await p.locator("select.display-language").first().evaluate(el => {
      el.value = "ja";
      el.dispatchEvent(new Event("change", {bubbles: true}));
    });
    await p.waitForFunction(() => document.documentElement.lang === "ja");
  }
  await check("online", release, version, false);
  await check("offline", release, version, true);
  await check("reconnected", release, version, false);
  assert.deepEqual(errors, []);
  console.log(states);
} finally {
  await ctx.close();
  await writeFile(out + "/" + mode + ".json",
    JSON.stringify({ sha, origin, version, release, time: new Date().toISOString(), states, errors }, null, 2) + "\n");
}
