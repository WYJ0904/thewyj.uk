import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { fixture } from "./fixture.mjs";

const before = process.argv.includes("--before");
const out = ".wrangler/task38/" + (before ? "before-" : "browser-") + Date.now();
await mkdir(out, { recursive: true });
console.log(out);
const stats = {};
const site = await fixture({ before });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || "chrome" });
const errors = [];
const pages = [];
const marker = "冬日地图 · 资料明早更新";
async function page(width, height, colorScheme, video) {
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme, serviceWorkers: "block",
    hasTouch: width < 900, recordVideo: video ? { dir: out, size: { width, height } } : undefined });
  const p = await ctx.newPage();
  p.on("pageerror", e => errors.push(e.message.slice(0, 160)));
  p.setDefaultTimeout(16000);
  pages.push(p);
  return p;
}
const shot = (p, file) => p.screenshot({ path: out + "/" + file + ".png" });
const hasText = (p, text) => p.waitForFunction(t => document.querySelector("#roomMessages")?.textContent.includes(t), text);
const click = (p, id) => p.locator("#" + id).click();
const sent = (p, text) => p.locator('#roomMessages article[data-status="saved"]').filter({ hasText: text }).first().waitFor();
async function send(p, text) {
  await p.fill("#roomMessage", text);
  return p.evaluate(() => new Promise(resolve => {
    const target = document.querySelector("#roomMessages");
    const start = performance.now();
    const obs = new MutationObserver(() => {
      obs.disconnect();
      const dom = performance.now() - start;
      requestAnimationFrame(() => resolve({ dom, frame: performance.now() - start }));
    });
    obs.observe(target, { childList: true, subtree: true, characterData: true });
    document.querySelector("#postRoomBtn").click();
  }));
}
try {
  const owner = await page(1440, 900, "light", false);
  await owner.goto(site.origin + "/login");
  await owner.fill("#usernameInput", "roomhost38");
  await owner.fill("#secretInput", site.password);
  await click(owner, "loginSubmitBtn");
  await owner.waitForFunction(() => document.getElementById("accountBadge")?.textContent.includes("roomhost38"));
  await owner.goto(site.origin + "/tools/temporary-room");
  await owner.locator("#roomAuthor").waitFor();
  await owner.fill("#roomAuthor", "阿言");
  if (!before) {
    await owner.fill("#roomTitle", "周末路线讨论");
    await owner.check("#roomSecure");
  }
  await shot(owner, "setup");
  const start = performance.now();
  await click(owner, "createTempBtn");
  if (before) {
    await owner.waitForFunction(() => document.getElementById("roomId")?.value && !document.getElementById("createTempBtn").disabled);
  } else await owner.locator("#roomChat[open]").waitFor();
  stats.openMs = performance.now() - start;
  stats.first = await send(owner, marker);
  await hasText(owner, marker);
  if (before) {
    await shot(owner, "old-room");
  } else {
    await sent(owner, marker);
    await click(owner, "roomInviteBtn");
    const link = await owner.inputValue("#roomInviteLink");
    assert(link.includes("#invite="));
    await click(owner, "closeRoomInfoBtn");
    const peer = await page(390, 844, "dark", false);
    await peer.goto(link);
    await peer.fill("#joinRoomAuthor", "小禾");
    assert.equal(new URL(peer.url()).hash, "");
    await click(peer, "openRoomBtn");
    await peer.locator("#roomChat[open]").waitFor();
    assert(!(await peer.textContent("#roomMessages")).includes(marker));
    await owner.waitForFunction(() => document.querySelector("#roomInfoBtn span").textContent === "2");
    await peer.context().setOffline(true);
    const followup = "东门集合，沿河边走到旧车站。";
    stats.local = await send(owner, followup);
    await sent(owner, followup);
    const rows = await site.db.prepare("SELECT * FROM task38_messages").all();
    assert.equal(rows.results.length, 2);
    assert(!JSON.stringify(rows.results).includes(followup));
    assert(!JSON.stringify(rows.results).includes(marker));
    for (const row of rows.results) assert.equal(Buffer.from(row.ciphertext, "base64")[0], 193);
    await owner.context().setOffline(true);
    const restart = performance.now();
    await peer.context().setOffline(false);
    await hasText(peer, followup);
    stats.catchupMs = performance.now() - restart;
    await peer.context().setOffline(true);
    const reply = "好，九点见。我会带上纸质地图和水。";
    stats.offlineLocal = await send(peer, reply);
    await peer.waitForFunction(async () => {
      const db = await new Promise(resolve => { const r = indexedDB.open("aeris-room-v1"); r.onsuccess = () => resolve(r.result); });
      const rows = await new Promise(resolve => { const r = db.transaction("rooms").objectStore("rooms").getAll(); r.onsuccess = () => resolve(r.result); });
      db.close();
      return rows[0]?.queue?.length === 1 && !rows[0].wrappingKey.extractable;
    });
    assert(!await peer.evaluate(t => JSON.stringify(localStorage).includes(t), reply));
    await shot(peer, "offline");
    await peer.context().setOffline(false);
    await sent(peer, reply);
    await owner.context().setOffline(false);
    await hasText(owner, reply);
    await shot(owner, "desktop");
    await shot(peer, "mobile");
    await peer.reload();
    await click(peer, "openRoomBtn");
    await hasText(peer, reply);
    assert.equal(await peer.locator("#roomMessages article").count(), 2);
    let lost = false;
    await peer.route("**/api/temporary/room/send", async route => {
      const req = route.request().postDataJSON();
      assert(!JSON.stringify(req).includes("备选路线"));
      if (lost) return route.continue();
      const stored = await route.fetch();
      assert.equal(stored.status(), 200);
      lost = true;
      await route.abort("failed");
    });
    const reroute = "备选路线经过公园，约三公里。";
    await send(peer, reroute);
    await sent(peer, reroute);
    assert(lost);
    assert.equal((await site.db.prepare("SELECT COUNT(*) AS n FROM task38_messages").first()).n, 4);
    await hasText(owner, reroute);
    await owner.setViewportSize({ width: 768, height: 1024 });
    await shot(owner, "tablet");
    await peer.setViewportSize({ width: 720, height: 360 });
    await shot(peer, "landscape");
    await peer.setViewportSize({ width: 390, height: 844 });
    const long = "很长的连续文本".repeat(95);
    await send(owner, long);
    await sent(owner, long);
    await hasText(peer, long);
    await peer.locator("#roomMessages").evaluate(e => { e.scrollTop = 0; });
    await send(owner, "现在还有时间看一下沿途的路标吗？");
    await hasText(peer, "沿途");
    assert(await peer.locator("#roomJumpBtn").isVisible());
    assert.equal(await peer.locator("#roomMessages").evaluate(e => e.scrollTop), 0);
    await click(peer, "roomJumpBtn");
    await shot(peer, "history");
    await click(peer, "roomInfoBtn");
    await shot(peer, "members");
    await click(peer, "closeRoomInfoBtn");
    await click(owner, "roomInfoBtn");
    await owner.locator("[data-room-remove]").first().click();
    await click(owner, "confirmRoomActionBtn");
    await peer.locator("#roomChat").waitFor({ state: "hidden" });
    await click(owner, "closeRoomInfoBtn");
    await send(owner, "成员调整已完成");
    await sent(owner, "成员调整已完成");
    await click(owner, "roomInfoBtn");
    await click(owner, "closeRoomBtn");
    await click(owner, "confirmRoomActionBtn");
    await owner.locator("#roomChat").waitFor({ state: "hidden" });
    assert.equal((await site.db.prepare("SELECT COUNT(*) AS n FROM task38_messages").first()).n, 0);
    assert(!site.calls.some(call => call.keys.includes("message") || call.keys.includes("secret")));
  }
  assert.deepEqual(errors, []);
  console.log("PASS", stats);
} catch (err) {
  for (const [i, p] of pages.entries()) {
    await shot(p, "failure-" + i);
    console.log(i, await p.locator("#roomSetupStatus,#roomNotice,#roomFeedback,#roomInfoFeedback,#roomSyncStatus").allTextContents());
  }
  console.log(errors, site.calls.slice(-5));
  throw err;
} finally {
  await writeFile(out + "/measurements.json", JSON.stringify({ stats, calls: site.calls, errors }, null, 2));
  for (const p of pages) await p.context().close();
  await browser.close();
  await site.close();
}
