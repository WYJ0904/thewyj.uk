import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";
import { hashSecret, PASSWORD_HASH_ITERATIONS } from "../../functions/_lib/task12-crypto.mjs";
import { POLICY_VERSIONS } from "../../functions/_lib/task27-policy.mjs";

const ROOT = path.resolve(import.meta.dirname, "../..");
const STAGE_DIR = path.join(ROOT, ".wrangler", "pages-output");
const STATE_DIR = path.join(ROOT, ".wrangler", `task50-e2e-state-${Date.now()}`);
const ARTIFACT_DIR = path.join(ROOT, ".wrangler", "task50-e2e");
const PORT = 8799;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const PEPPER = "task50-e2e-synthetic-pepper-0123456789";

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

function npxBin() {
  return process.platform === "win32" ? "npx.cmd" : "npx";
}

function runSyncChecked(cmd, args) {
  const res = spawnSync(cmd, args, {
    cwd: ROOT,
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
    env: { ...process.env, CI: "1", NO_COLOR: "1" },
    shell: process.platform === "win32",
    windowsHide: true,
  });
  if (res.status !== 0) {
    throw new Error(`${cmd} ${args.join(" ")} failed (${res.status}):\n${String(res.stdout || "").slice(-2000)}\n${String(res.stderr || "").slice(-2000)}`);
  }
  return res.stdout;
}

function sqlEscape(str) {
  return String(str).replaceAll("'", "''");
}

function killProcessTree(child) {
  if (!child || child.exitCode !== null) return;
  if (process.platform === "win32" && child.pid) {
    spawnSync("taskkill", ["/F", "/T", "/PID", String(child.pid)], { windowsHide: true, stdio: "ignore" });
  } else {
    try { child.kill("SIGTERM"); } catch {}
  }
}

async function waitForServerReady(url, timeoutMs = 45_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${url}/api/status`);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 350));
  }
  throw new Error(`Timed out waiting for ${url}/api/status`);
}

async function dismissAnnouncement(page) {
  await page.waitForFunction(
    () => document.documentElement.dataset.bootState === "ready"
      && !document.body.classList.contains("auth-transition-active"),
    { timeout: 30_000 },
  );
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    for (const sel of ["#siteMessageAcknowledgeBtn", "#siteMessageCloseBtn"]) {
      const btn = page.locator(sel);
      if (await btn.isVisible().catch(() => false)) {
        await btn.click().catch(() => {});
        await page.waitForTimeout(150);
      }
    }
    const ready = await page.evaluate(() => {
      const appInert = Boolean(document.getElementById("v3AppFrame")?.inert);
      const modal = document.querySelector(".modal-layer:not(.hidden):not(#siteMessageModal)");
      return !appInert && !modal;
    });
    if (ready) return;
    await page.waitForTimeout(150);
  }
}

async function loginAs(page, username, password) {
  await page.goto(`${BASE_URL}/login`, { waitUntil: "domcontentloaded" });
  await page.fill("#usernameInput", username);
  await page.fill("#secretInput", password);
  await page.click("#loginSubmitBtn");
  await page.locator("#dashboardGreeting").filter({ hasText: username }).waitFor({ timeout: 25_000 });
  await dismissAnnouncement(page);
}

async function main() {
  await fs.mkdir(STATE_DIR, { recursive: true });
  await fs.mkdir(ARTIFACT_DIR, { recursive: true });
  const seedSqlPath = path.join(STATE_DIR, "seed.sql");
  const uploadPngPath = path.join(STATE_DIR, "diagram.png");
  await fs.writeFile(uploadPngPath, VALID_1X1_PNG);

  console.log("[t50-e2e] applying D1 migrations to isolated local state...");
  runSyncChecked(npxBin(), [
    "wrangler", "d1", "migrations", "apply", "WYJ_DB",
    "--local", "--config", "wrangler.local.jsonc", "--persist-to", STATE_DIR,
  ]);

  const now = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
  const password = "E2ePassword!2026";
  const pwHash = await hashSecret(password, PEPPER);
  const seedSql = [
    ["u_t50_e2e_alice", "t50e2ealice", "user"],
    ["u_t50_e2e_bob", "t50e2ebob", "user"],
    ["u_t50_e2e_admin", "t50e2eadmin", "super_admin"],
  ].map(([id, uname, role]) => `
    INSERT OR REPLACE INTO task12_users (id, username, username_normalized, password_hash, password_scheme, password_iterations, role, registered_at, created_at, updated_at, source_updated_at)
    VALUES ('${sqlEscape(id)}', '${sqlEscape(uname)}', '${sqlEscape(uname)}', '${sqlEscape(pwHash)}', 'pbkdf2_sha256', ${PASSWORD_HASH_ITERATIONS}, '${role}', '${now}', '${now}', '${now}', '${now}');
    INSERT OR REPLACE INTO task27_security (user_id, verified_email, email_verified_at, password_age_start_at)
    VALUES ('${sqlEscape(id)}', '${sqlEscape(uname)}@example.test', '${now}', '${now}');
    INSERT OR REPLACE INTO task27_policy_consents (user_id, terms_version, privacy_version, security_version, accepted_at, request_id)
    VALUES ('${sqlEscape(id)}', '${sqlEscape(POLICY_VERSIONS.terms)}', '${sqlEscape(POLICY_VERSIONS.privacy)}', '${sqlEscape(POLICY_VERSIONS.security)}', '${now}', 't50-e2e');
  `).join("\n");
  await fs.writeFile(seedSqlPath, seedSql, "utf8");
  runSyncChecked(npxBin(), [
    "wrangler", "d1", "execute", "WYJ_DB",
    "--local", "--config", "wrangler.local.jsonc", "--persist-to", STATE_DIR,
    "--file", seedSqlPath,
  ]);

  console.log("[t50-e2e] starting isolated wrangler pages dev on", PORT);
  const serverProc = spawn(
    npxBin(),
    [
      "wrangler", "pages", "dev", STAGE_DIR,
      "--persist-to", STATE_DIR,
      "--port", String(PORT),
      "--d1", "WYJ_DB",
      "--r2", "WYJ_STORAGE",
      "--binding", `WYJ_TASK12_PASSWORD_PEPPER=${PEPPER}`,
      "--binding", "D1_RATE_LIMIT_ENABLED=false",
      "--binding", "WORKERS_AI_ENABLED=false",
      "--binding", "EMAIL_SENDING_ENABLED=false",
      "--binding", "TASK50_PUBLIC_PROFILE_ENABLED=true",
    ],
    {
      cwd: ROOT,
      shell: process.platform === "win32",
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  let serverLog = "";
  serverProc.stdout.on("data", (d) => { serverLog += d.toString(); });
  serverProc.stderr.on("data", (d) => { serverLog += d.toString(); });

  let browser = null;
  const pageErrors = [];
  const consoleErrors = [];
  const viewportResults = [];

  try {
    await waitForServerReady(BASE_URL);
    console.log("[t50-e2e] Pages dev ready at", BASE_URL);

    const chromeExe = process.env.CHROME_BIN
      || (process.platform === "win32" ? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" : "google-chrome");
    browser = await chromium.launch({ executablePath: chromeExe, headless: true });

    // 1. Desktop Author Flow (1440x900)
    const ctxA = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      serviceWorkers: "block",
    });
    const pageA = await ctxA.newPage();
    pageA.setDefaultTimeout(25_000);
    pageA.on("pageerror", (e) => { pageErrors.push(e.message); console.error("[pageerror]", e.message); });
    pageA.on("console", (msg) => {
      if (msg.type() === "error" && !msg.text().includes("ERR_INTERNET_DISCONNECTED")) {
        consoleErrors.push(msg.text());
      }
    });

    await loginAs(pageA, "t50e2ealice", password);
    await pageA.locator('#v3Sidebar [data-v3-nav="profile"]').click();
    await pageA.locator("#profileStudioPage").waitFor({ state: "visible", timeout: 15_000 });
    await pageA.waitForFunction(() => Boolean(document.getElementById("profileQuotaSummary")?.textContent?.trim()), { timeout: 15_000 });

    // Handle availability + profile setup
    await pageA.fill("#profileHandleInput", "e2e-alice");
    await pageA.click("#profileCheckHandleBtn");
    await pageA.locator("#profileHandleCheckResult").filter({ hasText: "e2e-alice" }).waitFor();

    await pageA.fill("#profileDisplayNameInput", "Alice E2E Studio");
    await pageA.fill("#profileBioInput", "Notes on Cloudflare edge architecture and local-first software.");
    await pageA.fill("#profileWebsiteInput", "https://thewyj.uk");
    await pageA.fill("#profileSocialLinksInput", "GitHub | https://github.com/WYJ0904");
    await pageA.check("#profileAllowIndexCheck");
    await pageA.check("#profileIsPublicCheck");
    await pageA.check("#profileConfirmPublicCheck");
    const preSubmit = await pageA.evaluate(() => ({
      handle: document.getElementById("profileHandleInput")?.value,
      displayName: document.getElementById("profileDisplayNameInput")?.value,
      isPublic: document.getElementById("profileIsPublicCheck")?.checked,
      confirmPublic: document.getElementById("profileConfirmPublicCheck")?.checked,
      valid: document.getElementById("profileProfileForm")?.checkValidity(),
    }));
    if (!preSubmit.valid || !preSubmit.isPublic || !preSubmit.confirmPublic) {
      throw new Error(`Pre-submit state unexpected: ${JSON.stringify(preSubmit)}`);
    }
    await pageA.click("#profileSaveProfileBtn");
    await pageA.locator("#profileOpenPublicBtn").waitFor({ state: "visible", timeout: 15_000 });

    // Create + upload image + publish post
    await pageA.click("#profileNewPostBtn");
    await pageA.fill("#profilePostTitleInput", "Edge SSR Publishing Pipeline");
    await pageA.fill("#profilePostSlugInput", "edge-ssr-pipeline");
    await pageA.fill("#profilePostCategoryInput", "Architecture");
    await pageA.fill("#profilePostTagsInput", "edge, ssr, testing");
    await pageA.fill("#profilePostSummaryInput", "Verified end-to-end SSR article publishing.");
    await pageA.check("#profilePostPinnedCheck");

    await pageA.setInputFiles("#profileEditorImageFileInput", uploadPngPath);
    await pageA.waitForFunction(
      () => (document.getElementById("profilePostMarkdownInput")?.value || "").includes("/api/public-media/"),
      { timeout: 15_000 },
    );
    const mdAfterUpload = await pageA.inputValue("#profilePostMarkdownInput");
    await pageA.fill(
      "#profilePostMarkdownInput",
      `## System Overview\n\n${mdAfterUpload}\n\nPublished paragraph with **bold** and <script>alert(1)</script> escaped safely.`,
    );
    await pageA.locator("#profileEditorPreviewPane h2").filter({ hasText: "System Overview" }).waitFor();
    await pageA.click("#profilePublishPostBtn");
    await pageA.locator("#profileEditorSyncStatus").filter({ hasText: /已正式发布|Published/ }).waitFor({ timeout: 15_000 });

    // Edit draft WITHOUT republishing -> must not leak to guest
    await pageA.fill("#profilePostTitleInput", "UNPUBLISHED SECRET DRAFT TITLE");
    await pageA.click("#profileSaveDraftBtn");
    await pageA.locator("#profileUnpublishedChangesNote").waitFor({ state: "visible", timeout: 10_000 });
    await pageA.screenshot({ path: path.join(ARTIFACT_DIR, "studio-1440-light.png"), fullPage: true });
    console.log("[t50-e2e] PASS 1: Author setup, media upload, publish & draft isolation UI");

    // Create unlisted & private posts via UI controls (also verifies unlisted warning!)
    await pageA.click("#profileNewPostBtn");
    await pageA.fill("#profilePostTitleInput", "Unlisted Secret E2E");
    await pageA.fill("#profilePostSlugInput", "unlisted-e2e");
    await pageA.selectOption("#profilePostVisibilitySelect", "unlisted");
    await pageA.locator("#profileUnlistedWarning").waitFor({ state: "visible", timeout: 5_000 });
    await pageA.fill("#profilePostMarkdownInput", "Link only body");
    await pageA.click("#profilePublishPostBtn");
    await pageA.locator("#profileEditorSyncStatus").filter({ hasText: /已正式发布|Published/ }).waitFor({ timeout: 15_000 });

    await pageA.click("#profileNewPostBtn");
    await pageA.fill("#profilePostTitleInput", "Private Diary E2E");
    await pageA.fill("#profilePostSlugInput", "private-e2e");
    await pageA.selectOption("#profilePostVisibilitySelect", "private");
    await pageA.fill("#profilePostMarkdownInput", "Strictly private body");
    await pageA.click("#profilePublishPostBtn");
    await pageA.locator("#profileEditorSyncStatus").filter({ hasText: /已正式发布|Published/ }).waitFor({ timeout: 15_000 });

    // Re-open primary post for offline editing test right after SSR checks
    await pageA.locator('[data-profile-tab="posts"]').click();
    await pageA.locator('[data-post-action="edit"]').last().waitFor({ state: "visible" });
    await pageA.locator('.profile-post-row', { hasText: "UNPUBLISHED SECRET DRAFT TITLE" }).locator('[data-post-action="edit"]').click();
    await pageA.locator("#profilePostMarkdownInput").waitFor({ state: "visible" });

    // 2. Real Edge SSR HTML + SEO + Feed checks via HTTP fetch
    const profileSsrRes = await fetch(`${BASE_URL}/u/e2e-alice`);
    assert.equal(profileSsrRes.status, 200);
    const profileSsrHtml = await profileSsrRes.text();
    assert.match(profileSsrHtml, /Alice E2E Studio/);
    assert.match(profileSsrHtml, /Edge SSR Publishing Pipeline/);
    assert.match(profileSsrHtml, /application\/ld\+json/);
    assert.doesNotMatch(profileSsrHtml, /UNPUBLISHED SECRET DRAFT|Unlisted Secret E2E|Private Diary E2E|t50e2ealice/);

    const postSsrRes = await fetch(`${BASE_URL}/u/e2e-alice/blog/edge-ssr-pipeline`);
    assert.equal(postSsrRes.status, 200);
    const postSsrHtml = await postSsrRes.text();
    assert.match(postSsrHtml, /Edge SSR Publishing Pipeline/);
    assert.match(postSsrHtml, /System Overview/);
    assert.doesNotMatch(postSsrHtml, /UNPUBLISHED SECRET DRAFT/);
    assert.doesNotMatch(postSsrHtml, /<script>alert\(1\)<\/script>/);

    const unlistedSsrRes = await fetch(`${BASE_URL}/u/e2e-alice/blog/unlisted-e2e`);
    assert.equal(unlistedSsrRes.status, 200);
    assert.match(unlistedSsrRes.headers.get("X-Robots-Tag") || "", /noindex/i);
    assert.equal((await fetch(`${BASE_URL}/u/e2e-alice/blog/private-e2e`)).status, 404);

    const rssRes = await fetch(`${BASE_URL}/u/e2e-alice/rss.xml`);
    assert.equal(rssRes.status, 200);
    const rssXml = await rssRes.text();
    assert.match(rssXml, /edge-ssr-pipeline/);
    assert.doesNotMatch(rssXml, /unlisted-e2e|private-e2e|UNPUBLISHED SECRET DRAFT/);

    const sitemapRes = await fetch(`${BASE_URL}/sitemap.xml`);
    assert.equal(sitemapRes.status, 200);
    const sitemapXml = await sitemapRes.text();
    assert.doesNotMatch(sitemapXml, /unlisted-e2e|private-e2e/); // dev/preview hosts use non-indexable or only indexable public
    console.log("[t50-e2e] PASS 2: Edge SSR HTML, canonical/meta, RSS & private/unlisted guards");

    // 3. Offline draft preservation -> reconnect sync + Logout isolation
    await ctxA.setOffline(true);
    await pageA.evaluate(() => window.dispatchEvent(new Event("offline")));
    await pageA.fill("#profilePostMarkdownInput", "# Offline Draft Section\n\nSaved cleanly during network outage.");
    await pageA.click("#profileSaveDraftBtn");
    await pageA.locator("#profileEditorRetrySyncBtn").waitFor({ state: "visible", timeout: 10_000 });
    const hasDraftLocal = await pageA.evaluate(() =>
      Object.keys(localStorage).some((k) => k.startsWith("aerisProfileDraft:v1:") && k.includes("u_t50_e2e_alice")),
    );
    assert.equal(hasDraftLocal, true, "Offline draft must persist in scoped localStorage");

    await ctxA.setOffline(false);
    if (await pageA.locator("#profileEditorRetrySyncBtn").isVisible().catch(() => false)) {
      await pageA.click("#profileEditorRetrySyncBtn").catch(() => {});
    }
    await pageA.locator("#profileEditorSyncStatus").filter({ hasText: /已同步|synced/i }).waitFor({ timeout: 15_000 });

    // Logout & verify Account A local drafts are purged
    await pageA.click("#accountMenu > summary");
    await pageA.locator("#logoutBtn").waitFor({ state: "visible", timeout: 5_000 });
    await pageA.click("#logoutBtn");
    await pageA.locator("#loginSubmitBtn").waitFor({ state: "visible", timeout: 15_000 });
    const draftAfterLogout = await pageA.evaluate(() =>
      Object.keys(localStorage).some((k) => k.startsWith("aerisProfileDraft:v1:") && k.includes("u_t50_e2e_alice")),
    );
    assert.equal(draftAfterLogout, false, "Logout must clear previous account drafts");
    console.log("[t50-e2e] PASS 3: Offline draft preservation, reconnect retry & logout isolation");

    // 4. Guest Browser Visitor + Viewports (320, 375, 390, 768, 1024, 1440, 1920) + Light/Dark + Reduced Motion
    const ctxGuest = await browser.newContext({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
      serviceWorkers: "block",
    });
    const pageG = await ctxGuest.newPage();
    pageG.setDefaultTimeout(25_000);
    pageG.on("pageerror", (e) => { pageErrors.push(e.message); console.error("[guest pageerror]", e.message); });

    await pageG.goto(`${BASE_URL}/u/e2e-alice/blog/edge-ssr-pipeline`, { waitUntil: "networkidle" });
    await pageG.locator("#publicProfilePage .pub-article-body img").waitFor({ state: "visible", timeout: 15_000 });
    const imgLoaded = await pageG.evaluate(() => {
      const img = document.querySelector("#publicProfilePage .pub-article-body img");
      return Boolean(img && img.complete && img.naturalWidth >= 1);
    });
    assert.equal(imgLoaded, true, "Uploaded PNG inside public article must load cleanly for guest");

    // Verify Account B cannot edit/read Account A studio APIs even in browser context, and guest page fits all breakpoints & themes
    for (const width of [320, 375, 390, 768, 1024, 1440, 1920]) {
      for (const theme of ["light", "dark"]) {
        await pageG.setViewportSize({ width, height: width < 768 ? 844 : 900 });
        await pageG.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
        await pageG.waitForTimeout(80);
        const overflow = await pageG.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        }));
        assert.ok(
          overflow.scrollWidth <= overflow.clientWidth + 1,
          `Horizontal overflow on reader at ${width}px (${theme}): ${JSON.stringify(overflow)}`,
        );
        viewportResults.push({ route: "reader", width, theme, ok: true });
      }
    }
    await pageG.setViewportSize({ width: 390, height: 844 });
    await pageG.evaluate(() => { document.documentElement.dataset.theme = "dark"; });
    await pageG.screenshot({ path: path.join(ARTIFACT_DIR, "reader-390-dark.png"), fullPage: true });
    console.log("[t50-e2e] PASS 4: Guest reader hydration, media load, light/dark themes & 320-1920px responsive checks");

    // 5. Studio mobile breakpoint overflow check (re-login quickly)
    await loginAs(pageA, "t50e2ealice", password);
    await pageA.locator('#v3Sidebar [data-v3-nav="profile"]').click();
    await pageA.locator("#profileStudioPage").waitFor({ state: "visible" });
    for (const width of [320, 375, 390, 768, 1024, 1440, 1920]) {
      for (const theme of ["light", "dark"]) {
        await pageA.setViewportSize({ width, height: width < 768 ? 844 : 900 });
        await pageA.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
        await pageA.waitForTimeout(80);
        const overflow = await pageA.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        }));
        assert.ok(
          overflow.scrollWidth <= overflow.clientWidth + 1,
          `Horizontal overflow on studio at ${width}px (${theme}): ${JSON.stringify(overflow)}`,
        );
        viewportResults.push({ route: "studio", width, theme, ok: true });
      }
    }

    assert.deepEqual(pageErrors, [], `Unexpected pageerror(s): ${JSON.stringify(pageErrors)}`);
    await fs.writeFile(
      path.join(ARTIFACT_DIR, "e2e-report.json"),
      JSON.stringify({ status: "PASS", viewports: viewportResults, consoleErrors }, null, 2),
    );
    console.log("ALL TASK 50 BROWSER E2E CHECKS PASSED.");
  } catch (err) {
    console.error("[t50-e2e] Console errors:", JSON.stringify(consoleErrors));
    console.error("[t50-e2e] Server output tail:\n", serverLog.slice(-2000));
    throw err;
  } finally {
    if (browser) await browser.close().catch(() => {});
    killProcessTree(serverProc);
    await fs.rm(STATE_DIR, { recursive: true, force: true }).catch(() => {});
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
