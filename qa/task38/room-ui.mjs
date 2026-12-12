// Run under the same Aeris resource slot as the other local browser checks.
// Only the unauthenticated invitee's viewport is recorded. Never capture the
// login form, an invitation, the owner's QR code or browser storage dumps.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { fixture } from "./fixture.mjs";

const out = ".wrangler/task38/ui-" + Date.now();
await mkdir(out, { recursive: true });
console.log(out);
const site = await fixture();
const result = { layouts: [], errors: [], checks: [] };
const draft = "未提交的草稿，准备讨论周末路线。";
const sent = "明早九点在东门集合。";
const reply = "收到。我会带水和地图。";
const host = "周末步行计划";
let browser;
const checked = title => {
  result.checks.push(title);
  console.log("ok", title);
};
const click = (page, id) => page.locator("#" + id).click();
const visible = (page, id) => page.locator("#" + id).waitFor();
const waitText = (page, id, text) => page.waitForFunction(([id, text]) =>
  document.getElementById(id)?.textContent.includes(text), [id, text]);
const capture = (page, title) => page.screenshot({ path: `${out}/${title}.png`, animations: "disabled" });
const twoFrames = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));

function observe(page) {
  page.setDefaultTimeout(15000);
  page.on("pageerror", err => result.errors.push(err.name));
  page.on("request", req => {
    if (req.url().includes("#invite=") || Object.values(req.headers()).some(v => v.includes("#invite="))) {
      result.errors.push("invitation_in_request");
    }
    if ([draft, sent, reply].some(text => req.postData()?.includes(text))) result.errors.push("unencrypted_request");
  });
}

async function layout(page, width, height, colorScheme) {
  await page.emulateMedia({ colorScheme });
  await page.setViewportSize({ width, height });
  await twoFrames(page);
  const geometry = await page.evaluate(() => {
    const rect = id => document.getElementById(id).getBoundingClientRect();
    const box = rect("roomChat"), timeline = rect("roomMessages"), input = rect("roomMessage"), send = rect("postRoomBtn");
    const controls = ["roomBackBtn", "roomInfoBtn", "postRoomBtn"].map(rect);
    return {
      fits: box.left >= -1 && box.right <= innerWidth + 1 && box.top >= -1 && box.bottom <= innerHeight + 1,
      noOverlap: timeline.bottom <= input.top + 1 && input.right <= send.left && send.bottom <= box.bottom + 1,
      noOverflow: ["roomChat", "roomMessages"].every(id => {
        const el = document.getElementById(id);
        return el.scrollWidth <= el.clientWidth + 1;
      }),
      touch: controls.every(r => r.height >= 44 && r.width >= 44),
      listHeight: timeline.height, editorHeight: input.height,
      scheme: getComputedStyle(document.documentElement).colorScheme,
    };
  });
  result.layouts.push({ width, height, colorScheme, ...geometry });
  await capture(page, `room-${width}-${height}-${colorScheme}`);
  assert(geometry.fits && geometry.noOverlap && geometry.noOverflow && geometry.touch, JSON.stringify(geometry));
  assert(geometry.listHeight > 44);
}

async function inspectDraft(expected) {
  const db = await new Promise((resolve, reject) => {
    const req = indexedDB.open("aeris-room-v1");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  const [row] = await new Promise((resolve, reject) => {
    const r = db.transaction("rooms").objectStore("rooms").getAll();
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  db.close();
  return expected ? row?.draft?.vault instanceof ArrayBuffer && row.draft.iv.length === 12 &&
    !row.wrappingKey.extractable && row.draft.expires <= Date.parse(row.expires_at)
    && !JSON.stringify(row).includes(expected) && !JSON.stringify(localStorage).includes(expected)
    : !!row && !row.draft;
}

try {
  browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || "chrome" });
  const owner = await browser.newPage({ locale:"zh-CN", serviceWorkers: "block", colorScheme: "dark", viewport: { width: 1366, height: 768 } });
  observe(owner);
  await owner.goto(site.origin + "/login");
  await owner.fill("#usernameInput", "roomhost38");
  await owner.fill("#secretInput", site.password);
  await click(owner, "loginSubmitBtn");
  await waitText(owner, "accountBadge", "roomhost38");
  await owner.evaluate(() => {
    const entry = { id: "room:workbench:default", kind: "temporary_room", updated_at: Date.now(),
      label: "留言房间草稿", data: { message: "Legacy local draft" } };
    localStorage.setItem("aerisOfflineDrafts:v1:roomhost38", JSON.stringify({ schema_version: 1,
      owner_id: "roomhost38", drafts: { [entry.id]: entry } }));
  });
  await owner.goto(site.origin + "/tools/temporary-room");
  await visible(owner, "roomAuthor");
  await owner.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", { configurable: true,
      value: { writeText: async text => { window.copiedLegacyDraft = text === "Legacy local draft"; } } });
  });
  await click(owner, "offlineSyncStatusPill");
  const draftButton = owner.locator("[data-copy-old-room-draft]");
  await draftButton.waitFor();
  assert(!await owner.evaluate(() => window.copiedLegacyDraft || document.body.textContent.includes("Legacy local draft")));
  await draftButton.click();
  assert(await owner.evaluate(() => window.copiedLegacyDraft));
  await owner.evaluate(() => { delete navigator.clipboard; });
  await owner.locator("#offlineRecoveryModal .modal-close").click();
  checked("legacy draft only copied on request (isolated clipboard stub)");
  await owner.fill("#roomTitle", host);
  await owner.fill("#roomAuthor", "小陆");
  await click(owner, "createTempBtn");
  await visible(owner, "roomChat[open]");
  assert.equal(await owner.inputValue("#roomMessage"), "");
  await click(owner, "roomInviteBtn");
  const link = await owner.inputValue("#roomInviteLink");
  assert(link.includes("#invite="));
  await owner.locator("#roomQr summary").click();
  await owner.locator("#roomQr img").waitFor();
  await click(owner, "closeRoomInfoBtn");
  assert.equal(await owner.inputValue("#roomInviteLink"), "");
  assert.equal(await owner.locator("#roomQr img").count(), 0);
  checked("invitation and QR removed when panel closes");

  const ctx = await browser.newContext({ locale:"zh-CN", serviceWorkers: "block", viewport: { width: 390, height: 844 },
    hasTouch: true, colorScheme: "light", reducedMotion: "reduce",
    recordVideo: { dir: out, size: { width: 390, height: 844 } } });
  const guest = await ctx.newPage();
  observe(guest);
  try { await guest.goto(link); } catch { throw new Error("guest navigation failed"); }
  await guest.fill("#joinRoomAuthor", "阿岚");
  assert.ok(!new URL(guest.url()).hash);
  await guest.tap("#openRoomBtn");
  await visible(guest, "roomChat[open]");
  assert(await guest.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches));
  await owner.waitForFunction(() => document.querySelector("#roomInfoBtn span").textContent === "2");
  assert(!await guest.locator("#roomInviteBtn").isVisible());
  checked("touch join, reduced motion, owner-only invitation");

  await owner.fill("#roomMessage", draft);
  await owner.waitForFunction(inspectDraft, draft);
  // Simulate an in-session preference update while the modal blocks navigation.
  for (const [language, send] of [['ja','送信'],['en','Send'],['zh-CN','发送']]) {
    await owner.evaluate(lang=>{
      const select = document.querySelector('#sidebarLanguage select');
      select.value = lang;
      select.dispatchEvent(new Event('change'));
    },language);
    await waitText(owner,'postRoomBtn',send);
    assert(await owner.isVisible('#roomChat[open]'));
    assert.equal(await owner.inputValue('#roomMessage'),draft);
    assert.equal(await owner.innerText('#roomName'),host);
    await click(owner,'roomInviteBtn');
    assert((await owner.inputValue('#roomInviteLink'))===link);
    await click(owner,'closeRoomInfoBtn');
  }
  checked('language switch preserves active room, encrypted draft, title and invitation');
  await click(owner, "roomInviteBtn");
  await click(owner, "revokeRoomBtn");
  await click(owner, "confirmRoomActionBtn");
  await visible(owner, "newRoomInviteBtn");
  await click(owner, "newRoomInviteBtn");
  await visible(owner, "roomInviteLink");
  assert((await owner.inputValue("#roomInviteLink")) !== link);
  await click(owner, "closeRoomInfoBtn");
  await click(owner, "roomBackBtn");
  await click(owner, "openRoomBtn");
  await owner.waitForFunction(text => document.getElementById("roomMessage")?.value === text, draft);
  assert(!await owner.locator("#roomMessages").getByText(draft).count());
  await owner.fill("#roomMessage", "");
  await owner.waitForFunction(inspectDraft, "");
  checked("encrypted draft survives invitation rotation, never auto-sends, clears on deletion");

  await owner.fill("#roomMessage", sent);
  await owner.locator("#roomMessage").dispatchEvent("keydown", { key: "Enter", isComposing: true });
  assert.equal(await owner.inputValue("#roomMessage"), sent);
  await owner.press("#roomMessage", "Enter");
  await waitText(guest, "roomMessages", sent);
  await ctx.setOffline(true);
  await guest.fill("#roomMessage", reply);
  await guest.tap("#postRoomBtn");
  await waitText(guest, "roomMessages", "等待同步");
  await capture(guest, "touch-offline");
  await ctx.setOffline(false);
  await waitText(guest, "roomMessages", "服务端已保存");
  await waitText(owner, "roomMessages", reply);
  checked("composition guard, desktop Enter, mobile tap, offline queue and reconnection");

  await click(owner, "roomInfoBtn");
  await click(owner, "roomSecureBtn");
  await waitText(guest, "roomProtection", "此设备不支持系统级截图保护。");
  await click(owner, "closeRoomInfoBtn");
  await guest.evaluate(() => dispatchEvent(new PageTransitionEvent("pagehide")));
  assert.equal(await guest.locator("#roomMessages").evaluate(e => getComputedStyle(e).visibility), "hidden");
  await guest.evaluate(() => dispatchEvent(new PageTransitionEvent("pageshow")));
  const restored = await guest.evaluate(() => ({
    hidden: document.hidden, open: document.getElementById("roomChat").open,
    mask: document.getElementById("roomChat").hasAttribute("data-room-masked"),
    visibility: getComputedStyle(document.getElementById("roomMessages")).visibility,
  }));
  assert.deepEqual(restored, { hidden: false, open: true, mask: false, visibility: "visible" });
  await visible(guest, "roomMessages");
  const immediate = await owner.evaluate(() => {
    const root = document.documentElement;
    const original = root.getAttribute("data-android-reduced-motion");
    const messages = document.getElementById("roomMessages");
    const observed = [];
    try {
      root.setAttribute("data-android-reduced-motion", "true");
      for (const event of ["pagehide", "pageshow"]) {
        dispatchEvent(new PageTransitionEvent(event));
        observed.push(getComputedStyle(messages).visibility);
      }
      return observed;
    } finally {
      if (original === null) root.removeAttribute("data-android-reduced-motion");
      else root.setAttribute("data-android-reduced-motion", original);
    }
  });
  assert.deepEqual(immediate, ["hidden", "visible"]);
  checked("protection broadcast, honest browser capability and synthetic pagehide veil");

  await guest.tap("#roomInfoBtn");
  assert(!await guest.locator("#roomSecureBtn").isVisible());
  const fingerprint = guest.locator("#roomMembers details").first();
  await fingerprint.locator("summary").tap();
  assert.match(await fingerprint.locator("code").textContent(), /^[a-f0-9]{64}$/);
  await capture(guest, "touch-details");
  await guest.locator("[data-room-report]").first().tap();
  await guest.locator('#roomReason [value="abuse"]').check();
  await guest.tap("#confirmRoomActionBtn");
  await waitText(guest, "roomInfoFeedback", "举报已提交");
  assert.equal((await site.db.prepare("SELECT COUNT(*) AS n FROM task38_reports WHERE reason='abuse'").first()).n, 1);
  await guest.tap("#closeRoomInfoBtn");
  checked("fingerprint, owner permissions, metadata-only report");

  const line = "地图里把湖畔记为 <b>湖畔</b>。";
  await guest.fill("#roomMessage", line);
  await guest.tap("#postRoomBtn");
  await waitText(owner, "roomMessages", line);
  assert.equal(await owner.locator("#roomMessages b").count(), 0);
  assert.equal(await guest.locator("#roomMessages b").count(), 0);
  checked("decrypted markup displayed as text");

  await layout(guest, 390, 844, "light");
  const original = await owner.locator("#roomMessage").evaluate(e => e.clientHeight);
  await owner.fill("#roomMessage", "第一行\n第二行\n第三行\n第四行\n第五行");
  assert(await owner.locator("#roomMessage").evaluate(e => e.clientHeight) > original);
  await layout(owner, 320, 568, "light");
  await layout(owner, 740, 320, "dark");
  await owner.fill("#roomMessage", "");
  await layout(owner, 820, 1000, "dark");
  await layout(owner, 1366, 768, "dark");
  checked("editor growth, controls, geometry and light and dark viewport matrix");

  // Simulate a directory with a bad enrollment signature in this test page only.
  await click(owner, "roomBackBtn");
  const rosterRoute = "**/api/temporary/room/sync";
  await owner.route(rosterRoute, async route => {
    const response = await route.fetch();
    const json = await response.json();
    const member = json.room.members?.find(m => m.member_id !== json.room.owner_id);
    if (member) member.proof = "00";
    await route.fulfill({ response, json });
  });
  await click(owner, "openRoomBtn");
  await visible(owner, "roomChat[open]");
  assert(await owner.isDisabled("#postRoomBtn"));
  await click(owner, "roomInfoBtn");
  await waitText(owner, "roomMembers", "设备签名验证失败");
  await click(owner, "closeRoomInfoBtn");
  await click(owner, "roomBackBtn");
  await owner.unroute(rosterRoute);
  await click(owner, "openRoomBtn");
  await visible(owner, "roomChat[open]");
  assert(await owner.isEnabled("#postRoomBtn"));
  checked("invalid device proof visibly blocks sending until a fresh verified roster");

  await guest.tap("#roomInfoBtn");
  await guest.tap("#leaveRoomBtn");
  await guest.tap("#cancelRoomActionBtn");
  assert(await guest.locator("#roomInfo").isVisible());
  await guest.tap("#leaveRoomBtn");
  await guest.tap("#confirmRoomActionBtn");
  await waitText(guest, "roomSetupStatus", "已退出房间");
  assert.equal(await guest.locator("#roomMessages article").count(), 0);
  assert.equal(await guest.inputValue("#roomMessage"), "");
  const video = guest.video();
  await ctx.close();
  result.recording = (await video.path()).split(/[\\/]/).pop();
  await owner.waitForFunction(() => document.querySelector("#roomInfoBtn span").textContent === "1");
  await owner.evaluate(() => {
    for (let i = 0; i < 32; i++) {
      document.getElementById("roomMessage").value = "路线标记 " + (i + 1) + " · 记录周末徒步途中的路牌";
      document.getElementById("postRoomBtn").click();
    }
  });
  await owner.waitForFunction(() => document.querySelectorAll("#roomMessages article[data-status=saved]").length === 35,
    null, { timeout: 60000 });
  result.scroll = await owner.evaluate(async () => {
    const list = document.getElementById("roomMessages");
    const delta = list.scrollHeight - list.clientHeight;
    const times = [];
    for (let i = 0; i <= 60; i++) {
      await new Promise(resolve => requestAnimationFrame(resolve));
      times.push(performance.now());
      list.scrollTop = Math.round(delta * i / 60);
    }
    return { rows: list.children.length, pixels: delta, elapsedMs: times.at(-1) - times[0],
      maxIntervalMs: Math.max(...times.slice(1).map((t, index) => t - times[index])) };
  });
  assert(result.scroll.pixels > 0);
  await capture(owner, "history-desktop-dark");
  checked("35 saved rows and 60 frame scroll trace");
  await click(owner, "roomBackBtn");
  await owner.context().setOffline(true);
  await click(owner, "openRoomBtn");
  await owner.waitForFunction(() => !document.getElementById("openRoomBtn").disabled);
  assert(!await owner.isVisible("#discardLostRoomBtn"));
  await owner.context().setOffline(false);
  await owner.evaluate(async () => {
    const db = await new Promise(resolve => {
      const open = indexedDB.open("aeris-room-v1");
      open.onsuccess = () => resolve(open.result);
    });
    await new Promise((resolve, reject) => {
      const tx = db.transaction("rooms", "readwrite");
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error);
      const store = tx.objectStore("rooms");
      const request = store.getAll();
      request.onsuccess = () => {
        const row = request.result[0];
        new Uint8Array(row.vault)[0] ^= 1;
        store.put(row);
      };
    });
    db.close();
  });
  await click(owner, "openRoomBtn");
  await visible(owner, "discardLostRoomBtn");
  await click(owner, "discardLostRoomBtn");
  await click(owner, "cancelRoomActionBtn");
  assert(await owner.isVisible("#discardLostRoomBtn"));
  await click(owner, "discardLostRoomBtn");
  await click(owner, "confirmRoomActionBtn");
  await waitText(owner, "roomSetupStatus", "损坏的密钥已清除");
  await click(owner, "openRoomBtn");
  await visible(owner, "closeLostRoomBtn");
  assert(!await owner.isVisible("#discardLostRoomBtn"));
  await click(owner, "closeLostRoomBtn");
  await click(owner, "confirmRoomActionBtn");
  await waitText(owner, "roomSetupStatus", "房间已关闭");
  checked("ordinary network error cannot trigger key discard, confirmed local cleanup and owner-only closure");
  assert.equal((await site.db.prepare("SELECT COUNT(*) AS n FROM task38_members").first()).n, 0);
  checked("cancel, leave, close, no decrypted conversation in the old surface");
  assert.deepEqual(result.errors, []);
  result.passed = true;
} finally {
  await browser?.close();
  await site.close();
  await writeFile(out + "/checks.json", JSON.stringify(result, null, 2));
}
