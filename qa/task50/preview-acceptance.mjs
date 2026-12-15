import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const ROOT = path.resolve(import.meta.dirname, "../..");
const ENV_MODE = process.env.TARGET_MODE || "preview";
const DEPLOY_PATH = path.join(ROOT, ".wrangler", "task50-preview-deployment.json");
const EVIDENCE_DIR = path.join(ROOT, ".wrangler", ENV_MODE === "production" ? "task50-production-acceptance" : "task50-preview-acceptance");
await fs.mkdir(EVIDENCE_DIR, { recursive: true });

let origin = process.env.TARGET_ORIGIN || "";
if (!origin && ENV_MODE !== "production") {
  const deployment = JSON.parse(await fs.readFile(DEPLOY_PATH, "utf8"));
  origin = deployment.preview_url;
}
if (!origin && ENV_MODE === "production") {
  origin = "https://thewyj.uk";
}
assert.ok(origin && origin.startsWith("https://"), `Invalid target origin: ${origin}`);

const VALID_1X1_PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
  0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4, 0x89,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x44, 0x41, 0x54,
  0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00, 0x05, 0x00, 0x01,
  0x0d, 0x0a, 0x2d, 0xb4,
  0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44,
  0xae, 0x42, 0x60, 0x82,
]);

async function httpJson(url, opts = {}) {
  const res = await fetch(url, opts);
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = null; }
  return { status: res.status, headers: res.headers, text, json };
}

async function dismissAnnouncement(page, settleMs = 2000) {
  await page.waitForFunction(
    () => document.documentElement.dataset.bootState === "ready"
      && !document.body.classList.contains("auth-transition-active"),
    null,
    { timeout: 30_000 },
  );
  const start = Date.now();
  const deadline = start + 18_000;
  while (Date.now() < deadline) {
    for (const sel of ["#siteMessageAcknowledgeBtn", "#siteMessageCloseBtn", "#siteMessageCloseIcon"]) {
      const btn = page.locator(sel);
      if (await btn.isVisible().catch(() => false)) {
        await btn.click().catch(() => {});
        await page.waitForTimeout(220);
      }
    }
    const interactive = await page.evaluate(() => {
      const appInert = Boolean(document.getElementById("v3AppFrame")?.inert);
      const openModal = document.querySelector(".modal-layer:not(.hidden)");
      return !appInert && !openModal;
    });
    if (interactive && Date.now() - start >= settleMs) return;
    await page.waitForTimeout(200);
  }
}

async function loginViaUi(page, username, secret) {
  await page.goto(`${origin}/login`, { waitUntil: "domcontentloaded" });
  await page.fill("#usernameInput", username);
  await page.fill("#secretInput", secret);
  await page.click("#loginSubmitBtn");
  await page.locator("#dashboardGreeting").filter({ hasText: username }).waitFor({ timeout: 30_000 });
  await dismissAnnouncement(page, 2500);
}

async function deleteAccountViaUi(page, secret) {
  page.on("dialog", (d) => d.accept().catch(() => {}));
  await page.goto(`${origin}/account`, { waitUntil: "domcontentloaded" });
  await dismissAnnouncement(page, 2500);
  const dataTab = page.locator("#accountTabData");
  await dataTab.waitFor({ state: "visible", timeout: 15_000 });
  await dismissAnnouncement(page, 500);
  await dataTab.click();
  await page.locator("#openDeleteAccountBtn").waitFor({ state: "visible", timeout: 10_000 });
  await page.locator("#openDeleteAccountBtn").scrollIntoViewIfNeeded();
  await page.click("#openDeleteAccountBtn");
  await page.locator("#deleteSecretInput").waitFor({ state: "visible", timeout: 10_000 });
  await page.fill("#deleteSecretInput", secret);
  await page.click("#confirmDeleteAccountBtn");
  await page.locator("#usernameInput").waitFor({ state: "visible", timeout: 30_000 });
}

async function eraseAccountViaFreshContext(browser, username, secret) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: "block" });
  try {
    const p = await ctx.newPage();
    p.setDefaultTimeout(25_000);
    await loginViaUi(p, username, secret);
    await deleteAccountViaUi(p, secret);
    return true;
  } finally {
    await ctx.close().catch(() => {});
  }
}

const runTag = Date.now().toString(36);
const userA = `t50qaA_${runTag}`;
const userB = `t50qaB_${runTag}`;
const handleA = `t50qa-${runTag}`;
const pwA = `T50QaA!${randomUUID().slice(0, 12)}#9`;
const pwB = `T50QaB!${randomUUID().slice(0, 12)}#9`;
const pngPath = path.join(EVIDENCE_DIR, "qa-upload.png");
await fs.writeFile(pngPath, VALID_1X1_PNG);

const checks = [];
const pageErrors = [];
let ctxA = null;
let ctxB = null;
let accountARegistered = false;
let accountBRegistered = false;
let publishedPostId = "";
let uploadedMediaUrl = "";

async function check(name, fn) {
  const started = Date.now();
  await fn();
  const duration = Date.now() - started;
  checks.push({ name, status: "PASS", duration_ms: duration });
  console.log(`PASS [${ENV_MODE}]: ${name} (${duration}ms)`);
}

const chromeExe = process.env.CHROME_BIN
  || (process.platform === "win32" ? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" : "google-chrome");
const browser = await chromium.launch({ executablePath: chromeExe, headless: true });

try {
  await check("Verify status, changelog v2026.12.15.2 & unauthenticated 401 guard", async () => {
    const statusRes = await httpJson(`${origin}/api/status`);
    assert.equal(statusRes.status, 200);
    const chRes = await httpJson(`${origin}/changelog.js`);
    assert.equal(chRes.status, 200);
    assert.ok(chRes.text.includes("2026.12.15.2"), "Expected v2026.12.15.2 in changelog.js");
    const anonProf = await httpJson(`${origin}/api/profile/me`);
    assert.equal(anonProf.status, 401);
  });

  await check("Register isolated test accounts A and B", async () => {
    const pol = await httpJson(`${origin}/api/policies`);
    assert.equal(pol.status, 200);
    for (const [idx, [username, secret]] of [[userA, pwA], [userB, pwB]].entries()) {
      const reg = await httpJson(`${origin}/api/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: origin },
        body: JSON.stringify({
          username,
          secret,
          confirm_secret: secret,
          terms_accepted: true,
          policy_versions: pol.json.versions,
        }),
      });
      assert.equal(reg.status, 201, `Register ${username} failed: ${reg.text}`);
      if (idx === 0) accountARegistered = true;
      else accountBRegistered = true;
    }
  });

  ctxA = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: "block" });
  const pageA = await ctxA.newPage();
  pageA.setDefaultTimeout(35_000);
  pageA.on("pageerror", (e) => pageErrors.push(e.message));
  pageA.on("response", (res) => {
    if (res.status() >= 400 && res.url().includes("/api/profile")) {
      console.error(`[${ENV_MODE} HTTP ${res.status()}] ${res.url()}`);
    }
  });

  await check("Account A profile default-OFF, explicit opt-in & post publish with R2 image", async () => {
    await loginViaUi(pageA, userA, pwA);
    await pageA.locator('#v3Sidebar [data-v3-nav="profile"]').click();
    await pageA.locator("#profileStudioPage").waitFor({ state: "visible", timeout: 15_000 });
    await pageA.waitForFunction(() => Boolean(document.getElementById("profileQuotaSummary")?.textContent?.trim()), { timeout: 20_000 });
    await dismissAnnouncement(pageA, 1500);

    // Save default-OFF first -> verify guest 404
    await pageA.fill("#profileHandleInput", handleA);
    await pageA.fill("#profileDisplayNameInput", "QA Public Studio");
    await pageA.fill("#profileBioInput", "Live acceptance validation author.");
    await pageA.click("#profileSaveProfileBtn");
    await pageA.waitForTimeout(800);
    assert.equal((await httpJson(`${origin}/u/${handleA}`)).status, 404, "Default-OFF profile must return 404");

    // Enable public + search indexing with explicit confirmation
    await pageA.check("#profileAllowIndexCheck");
    await pageA.check("#profileIsPublicCheck");
    await pageA.check("#profileConfirmPublicCheck");
    await pageA.click("#profileSaveProfileBtn");
    await pageA.locator("#profileOpenPublicBtn").waitFor({ state: "visible", timeout: 15_000 });

    // Create & publish public post with PNG image
    await pageA.click("#profileNewPostBtn");
    await pageA.fill("#profilePostTitleInput", "QA Live Edge Article");
    await pageA.fill("#profilePostSlugInput", "qa-edge-article");
    await pageA.fill("#profilePostSummaryInput", "Verified end-to-end article on Cloudflare Pages.");
    await pageA.setInputFiles("#profileEditorImageFileInput", pngPath);
    await pageA.waitForFunction(
      () => (document.getElementById("profilePostMarkdownInput")?.value || "").includes("/api/public-media/"),
      { timeout: 20_000 },
    );
    const mdText = await pageA.inputValue("#profilePostMarkdownInput");
    const mMatch = mdText.match(/\/api\/public-media\/[A-Za-z0-9_-]+/);
    assert.ok(mMatch);
    uploadedMediaUrl = mMatch[0];
    await pageA.fill("#profilePostMarkdownInput", `## Verified Section\n\n${mdText}\n\nPublished body text.`);
    await pageA.click("#profilePublishPostBtn");
    await pageA.locator("#profileEditorSyncStatus").filter({ hasText: /已正式发布|Published/ }).waitFor({ timeout: 20_000 });

    // Edit draft WITHOUT re-publishing -> verify published post unchanged
    await pageA.fill("#profilePostTitleInput", "QA SECRET UNPUBLISHED TITLE");
    await pageA.click("#profileSaveDraftBtn");
    await pageA.locator("#profileUnpublishedChangesNote").waitFor({ state: "visible", timeout: 15_000 });

    // Grab post ID cleanly from posts list
    await pageA.locator('[data-profile-tab="posts"]').click();
    publishedPostId = await pageA.locator(".profile-post-row").first().getAttribute("data-post-id");
    assert.ok(publishedPostId);
    await pageA.screenshot({ path: path.join(EVIDENCE_DIR, "accountA-studio.png"), fullPage: true });

    // Create unlisted & private posts
    await pageA.click("#profileNewPostBtn");
    await pageA.fill("#profilePostTitleInput", "QA Unlisted Post");
    await pageA.fill("#profilePostSlugInput", "qa-unlisted-post");
    await pageA.selectOption("#profilePostVisibilitySelect", "unlisted");
    await pageA.fill("#profilePostMarkdownInput", "Unlisted content");
    await pageA.click("#profilePublishPostBtn");
    await pageA.locator("#profileEditorSyncStatus").filter({ hasText: /已正式发布|Published/ }).waitFor({ timeout: 20_000 });

    await pageA.click("#profileNewPostBtn");
    await pageA.fill("#profilePostTitleInput", "QA Private Post");
    await pageA.fill("#profilePostSlugInput", "qa-private-post");
    await pageA.selectOption("#profilePostVisibilitySelect", "private");
    await pageA.fill("#profilePostMarkdownInput", "Private diary content");
    await pageA.click("#profilePublishPostBtn");
    await pageA.locator("#profileEditorSyncStatus").filter({ hasText: /已正式发布|Published/ }).waitFor({ timeout: 20_000 });
  });

  await check("Guest visitor SSR, media delivery, RSS, sitemap & non-public exclusions", async () => {
    const profRes = await httpJson(`${origin}/u/${handleA}`);
    assert.equal(profRes.status, 200);
    assert.match(profRes.text, /QA Public Studio/);
    assert.match(profRes.text, /QA Live Edge Article/);
    assert.doesNotMatch(profRes.text, new RegExp(userA));
    assert.doesNotMatch(profRes.text, /QA SECRET UNPUBLISHED|QA Unlisted Post|QA Private Post/);

    const postRes = await httpJson(`${origin}/u/${handleA}/blog/qa-edge-article`);
    assert.equal(postRes.status, 200);
    assert.match(postRes.text, /Verified Section/);
    assert.doesNotMatch(postRes.text, /QA SECRET UNPUBLISHED/);

    const imgRes = await fetch(`${origin}${uploadedMediaUrl}`);
    assert.equal(imgRes.status, 200);
    assert.equal(imgRes.headers.get("content-type"), "image/png");

    const unlistedRes = await httpJson(`${origin}/u/${handleA}/blog/qa-unlisted-post`);
    assert.equal(unlistedRes.status, 200);
    assert.match(unlistedRes.headers.get("x-robots-tag") || "", /noindex/i);
    assert.equal((await httpJson(`${origin}/u/${handleA}/blog/qa-private-post`)).status, 404);

    const rssRes = await httpJson(`${origin}/u/${handleA}/rss.xml`);
    assert.equal(rssRes.status, 200);
    assert.match(rssRes.text, /qa-edge-article/);
    assert.doesNotMatch(rssRes.text, /qa-unlisted-post|qa-private-post|QA SECRET UNPUBLISHED/);

    const smRes = await httpJson(`${origin}/sitemap.xml`);
    assert.equal(smRes.status, 200);
    assert.doesNotMatch(smRes.text, /qa-unlisted-post|qa-private-post/);
    if (ENV_MODE === "production") {
      assert.match(smRes.text, new RegExp(`/u/${handleA}/blog/qa-edge-article`));
    }

    const ctxG = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
    const pageG = await ctxG.newPage();
    await pageG.goto(`${origin}/u/${handleA}/blog/qa-edge-article`, { waitUntil: "domcontentloaded" });
    await pageG.locator("#publicProfilePage .pub-article-body img").waitFor({ state: "visible", timeout: 25_000 });
    await pageG.waitForFunction(() => {
      const i = document.querySelector("#publicProfilePage .pub-article-body img");
      return Boolean(i && i.complete && i.naturalWidth >= 1);
    }, null, { timeout: 20_000 });
    const okImg = await pageG.evaluate(() => {
      const i = document.querySelector("#publicProfilePage .pub-article-body img");
      return Boolean(i && i.complete && i.naturalWidth >= 1);
    });
    assert.equal(okImg, true);
    await pageG.screenshot({ path: path.join(EVIDENCE_DIR, "guest-reader-390.png"), fullPage: true });
    await ctxG.close();
  });

  await check("Account B cross-account IDOR & handle collision rejection", async () => {
    ctxB = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: "block" });
    const pageB = await ctxB.newPage();
    pageB.setDefaultTimeout(30_000);
    pageB.on("pageerror", (e) => pageErrors.push(e.message));
    await loginViaUi(pageB, userB, pwB);
    await pageB.locator('#v3Sidebar [data-v3-nav="profile"]').click();
    await pageB.locator("#profileStudioPage").waitFor({ state: "visible" });
    await pageB.waitForFunction(() => Boolean(document.getElementById("profileQuotaSummary")?.textContent?.trim()), { timeout: 20_000 });
    await dismissAnnouncement(pageB, 1500);

    // Try handle collision in Account B -> expect rejection error toast / non-save
    await pageB.fill("#profileHandleInput", handleA);
    await pageB.click("#profileCheckHandleBtn");
    await pageB.locator("#profileHandleCheckResult[data-tone='error']").waitFor({ timeout: 10_000 });

    // Cross-account private post access denied even in authenticated session B
    const bToken = await pageB.evaluate(() => localStorage.getItem("wyjAccountSession") || localStorage.getItem("wyjSession") || localStorage.getItem("aerisSession") || "");
    assert.ok(bToken, "Expected Account B session token");
    const headers = { Authorization: `Bearer ${bToken}`, "X-Session-Token": bToken };
    const privateFetch = await fetch(`${origin}/u/${handleA}/blog/qa-private-post`, { headers });
    assert.equal(privateFetch.status, 404);
  });

  if (ENV_MODE !== "production") {
    await check("Preview guest report submission", async () => {
      const rep = await httpJson(`${origin}/api/public/reports`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: origin },
        body: JSON.stringify({
          target_type: "post",
          handle: handleA,
          slug: "qa-edge-article",
          reason: "other",
          details: "Automated preview QA check",
        }),
      });
      assert.equal(rep.status, 201);
    });
  }
} finally {
  // Always erase synthetic QA accounts cleanly via Task 30 account closure!
  if (accountARegistered) {
    let cleanedA = false;
    if (ctxA) {
      try {
        const pA = ctxA.pages()[0] || await ctxA.newPage();
        await deleteAccountViaUi(pA, pwA);
        cleanedA = true;
      } catch (e) {
        console.error("Cleanup A UI error (falling back to Task 30 API):", e.message);
      } finally {
        await ctxA.close().catch(() => {});
      }
    }
    if (!cleanedA) {
      try { cleanedA = await eraseAccountViaFreshContext(browser, userA, pwA); } catch (e) { console.error("Cleanup A fallback error:", e.message); }
    }
    if (cleanedA) checks.push({ name: "Cleanup Account A via Task 30 erasure", status: "PASS" });
  }
  if (accountBRegistered) {
    let cleanedB = false;
    if (ctxB) {
      try {
        const pB = ctxB.pages()[0] || await ctxB.newPage();
        await deleteAccountViaUi(pB, pwB);
        cleanedB = true;
      } catch (e) {
        console.error("Cleanup B UI error (falling back to Task 30 API):", e.message);
      } finally {
        await ctxB.close().catch(() => {});
      }
    }
    if (!cleanedB) {
      try { cleanedB = await eraseAccountViaFreshContext(browser, userB, pwB); } catch (e) { console.error("Cleanup B fallback error:", e.message); }
    }
    if (cleanedB) checks.push({ name: "Cleanup Account B via Task 30 erasure", status: "PASS" });
  }
  await browser.close().catch(() => {});
}

// Verify synthetic public profile, posts, and media are completely 404 after cleanup
const afterProf = await httpJson(`${origin}/u/${handleA}`);
assert.equal(afterProf.status, 404, "Profile must return 404 after Account A deletion");
if (uploadedMediaUrl) {
  const afterMedia = await fetch(`${origin}${uploadedMediaUrl}`);
  assert.equal(afterMedia.status, 404, "Uploaded R2 media must return 404 after Account A deletion");
}
assert.deepEqual(pageErrors, [], `Unexpected pageerrors: ${JSON.stringify(pageErrors)}`);

await fs.writeFile(
  path.join(EVIDENCE_DIR, "acceptance-report.json"),
  JSON.stringify({ mode: ENV_MODE, origin, checks, pageErrors, completed_at: new Date().toISOString() }, null, 2),
);
console.log(`ALL ${ENV_MODE.toUpperCase()} ACCEPTANCE CHECKS PASSED (${checks.length} checks).`);
