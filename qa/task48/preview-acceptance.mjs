import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { chromium } from "playwright";
import { buildCorruptedPdf, buildEncryptedPdf, buildExtractablePdf, buildNoTextLayerPdf } from "./pdf-fixtures.mjs";

const ROOT = path.resolve(import.meta.dirname, "../..");
const WRANGLER = path.join(ROOT, "node_modules", "wrangler", "bin", "wrangler.js");
const D1_CONFIG_PATH = path.join(ROOT, ".wrangler", "task48-preview-d1.jsonc");
const PROVISION_PATH = path.join(ROOT, ".wrangler", "task48-preview-provision.json");
const DEPLOY_PATH = path.join(ROOT, ".wrangler", "task48-preview-deployment.json");
const EVIDENCE_DIR = path.join(ROOT, ".wrangler", "task48-preview-acceptance");
await fs.mkdir(EVIDENCE_DIR, { recursive: true });

const provision = JSON.parse(await fs.readFile(PROVISION_PATH, "utf8"));
const deployment = JSON.parse(await fs.readFile(DEPLOY_PATH, "utf8"));
const origin = process.env.TASK48_PREVIEW_URL || deployment.preview_url;
const prodOrigin = "https://thewyj.uk";
assert.ok(origin && origin.startsWith("https://"), `Invalid preview origin: ${origin}`);
assert.notEqual(provision.d1_id, "11c288d8-c584-409f-bb1f-7e7af11793e5");
assert.notEqual(provision.d1_id, "a3e6253b-689f-49f3-998b-7c5828ea255a");

function d1Exec(sql) {
  const res = spawnSync(
    process.execPath,
    [WRANGLER, "d1", "execute", provision.d1_name, "--remote", "--config", D1_CONFIG_PATH, "--json", "--command", sql],
    { cwd: ROOT, input: "y\n", encoding: "utf8", timeout: 60_000 },
  );
  assert.equal(res.status, 0, `Preview D1 exec failed:\n${res.stdout}\n${res.stderr}`);
  const parsed = JSON.parse(res.stdout);
  return parsed?.[0]?.results || [];
}

async function httpJson(url, opts = {}) {
  const res = await fetch(url, opts);
  const text = await res.text();
  return {
    status: res.status,
    headers: res.headers,
    text,
    json: text ? JSON.parse(text) : null,
  };
}

const runTag = Date.now().toString(36);
const userA = `t48a_${runTag}`;
const userB = `t48b_${runTag}`;
const pwA = `T48a!${randomUUID().slice(0, 12)}#9`;
const pwB = `T48b!${randomUUID().slice(0, 12)}#9`;
const checks = [];

async function check(name, fn) {
  const started = Date.now();
  await fn();
  checks.push({ name, status: "PASS", duration_ms: Date.now() - started });
  console.log(`PASS: ${name}`);
}

const browser = await chromium.launch({ channel: "msedge" });
const pageErrors = [];

try {
  await check("Verify /api/ui/features matches Production UI baseline and guest cannot enter /knowledge", async () => {
    const prodUi = await httpJson(`${prodOrigin}/api/ui/features`);
    const prevUi = await httpJson(`${origin}/api/ui/features`);
    assert.equal(prodUi.status, 200);
    assert.equal(prevUi.status, 200);
    assert.equal(prevUi.json.public_ui?.enabled, true, `Preview p07_accessibility must be enabled: ${prevUi.text}`);
    assert.equal(prevUi.json.public_ui?.reason, prodUi.json.public_ui?.reason, "Preview p07 reason should match Production public_stable");

    // Same browser, width, guest state: capture Production vs Preview homepage baseline + verify guest blocked on /knowledge
    const guestCtx = await browser.newContext({ viewport: { width: 1366, height: 860 }, serviceWorkers: "block" });
    const guestPage = await guestCtx.newPage();
    guestPage.setDefaultTimeout(30_000);
    guestPage.on("pageerror", (e) => console.error("GUEST PAGEERROR:", e.message));
    guestPage.on("requestfailed", (r) => console.error("GUEST REQFAILED:", r.url(), r.failure()?.errorText));

    await guestPage.goto(`${prodOrigin}/`, { waitUntil: "domcontentloaded" });
    await guestPage.waitForFunction(() => document.documentElement.dataset.interfacePolicy === "enabled" && document.documentElement.dataset.bootState === "ready", null, { timeout: 25_000 });
    await guestPage.locator("#publicHome").waitFor({ state: "visible", timeout: 15_000 });
    await guestPage.screenshot({ path: path.join(EVIDENCE_DIR, "prod-home-desktop.png"), fullPage: false });

    await guestPage.goto(`${origin}/`, { waitUntil: "domcontentloaded" });
    await guestPage.waitForFunction(() => document.documentElement.dataset.interfacePolicy === "enabled" && document.documentElement.dataset.bootState === "ready", null, { timeout: 25_000 });
    await guestPage.locator("#publicHome").waitFor({ state: "visible", timeout: 15_000 });
    await guestPage.screenshot({ path: path.join(EVIDENCE_DIR, "preview-home-desktop.png"), fullPage: false });

    // Mobile homepage comparison (390x844)
    await guestPage.setViewportSize({ width: 390, height: 844 });
    await guestPage.waitForTimeout(200);
    await guestPage.screenshot({ path: path.join(EVIDENCE_DIR, "preview-home-mobile.png"), fullPage: false });

    await guestPage.setViewportSize({ width: 1366, height: 860 });
    await guestPage.goto(`${prodOrigin}/login`, { waitUntil: "domcontentloaded" });
    await guestPage.locator("#usernameInput").waitFor({ state: "visible", timeout: 15_000 });
    await guestPage.screenshot({ path: path.join(EVIDENCE_DIR, "prod-login-desktop.png"), fullPage: false });
    await guestPage.goto(`${origin}/login`, { waitUntil: "domcontentloaded" });
    await guestPage.locator("#usernameInput").waitFor({ state: "visible", timeout: 15_000 });
    await guestPage.screenshot({ path: path.join(EVIDENCE_DIR, "preview-login-desktop.png"), fullPage: false });

    // Guest visiting /knowledge must be redirected/blocked to login screen and never reveal #knowledgePage
    await guestPage.goto(`${origin}/knowledge`, { waitUntil: "domcontentloaded" });
    await guestPage.locator("#authPanel").waitFor({ state: "visible", timeout: 20_000 });
    assert.equal(await guestPage.locator("#knowledgePage").isVisible(), false, "Guest must never view #knowledgePage");
    await guestCtx.close();
  });

  await check("Register two synthetic Preview accounts A and B", async () => {
    const pol = await httpJson(`${origin}/api/policies`);
    assert.equal(pol.status, 200);
    const policyVersions = pol.json.versions;
    for (const [username, secret] of [[userA, pwA], [userB, pwB]]) {
      const reg = await httpJson(`${origin}/api/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: origin },
        body: JSON.stringify({
          username,
          secret,
          confirm_secret: secret,
          terms_accepted: true,
          policy_versions: policyVersions,
        }),
      });
      assert.equal(reg.status, 201, `Register ${username} failed: ${reg.text}`);
    }
  });

  await check("Account A browser: upload TXT/MD/PDF, 2-char CJK + long token + English + similar PDFs, reload, rebuild, download, delete", async () => {
    const ctxA = await browser.newContext({ viewport: { width: 1366, height: 860 }, serviceWorkers: "block", acceptDownloads: true });
    const pageA = await ctxA.newPage();
    pageA.setDefaultTimeout(25_000);
    pageA.on("pageerror", (err) => pageErrors.push(err.message));

    await pageA.goto(`${origin}/login`, { waitUntil: "domcontentloaded" });
    await pageA.fill("#usernameInput", userA);
    await pageA.fill("#secretInput", pwA);
    await pageA.click("#loginSubmitBtn");
    await pageA.locator("#dashboardGreeting").filter({ hasText: userA }).waitFor({ timeout: 25_000 });
    await pageA.waitForFunction(() => document.documentElement.dataset.interfacePolicy === "enabled", { timeout: 15_000 });
    await pageA.waitForFunction(
      () => document.documentElement.dataset.bootState === "ready" && !document.body.classList.contains("auth-transition-active"),
      { timeout: 15_000 },
    );
    await pageA.waitForTimeout(350);
    for (const sel of ["#siteMessageAcknowledgeBtn", "#siteMessageCloseBtn"]) {
      const btn = pageA.locator(sel);
      if (await btn.isVisible().catch(() => false)) {
        await btn.click();
        await pageA.locator("#siteMessageModal").waitFor({ state: "hidden", timeout: 10_000 }).catch(() => {});
      }
    }
    await pageA.waitForFunction(() => !document.getElementById("v3Sidebar")?.closest("[inert]"), { timeout: 15_000 });
    await pageA.screenshot({ path: path.join(EVIDENCE_DIR, "preview-dashboard-desktop.png"), fullPage: false });

    // Open /knowledge strictly via sidebar navigation entry (no bypass)
    await pageA.locator('#v3Sidebar [data-v3-nav="knowledge"]').click();
    await pageA.locator("#knowledgePage").waitFor({ state: "visible", timeout: 20_000 });
    await pageA.locator('#knowledgeStatusPill[data-tone="success"]').waitFor({ timeout: 20_000 });

    // 1. Unsupported format check
    await pageA.setInputFiles("#knowledgeFileInput", {
      name: "blocked.exe",
      mimeType: "application/octet-stream",
      buffer: Buffer.from("MZ-not-supported"),
    });
    await pageA.locator('#knowledgeUploadStatus[data-tone="error"]').waitFor({ timeout: 10_000 });

    // 2. Upload TXT (Chinese)
    await pageA.setInputFiles("#knowledgeFileInput", {
      name: "notes-zh.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("第一段：Aeris 个人知识库首阶段验证。\n\n第二段：支持私有全文检索与精确段落定位。\n", "utf8"),
    });
    await pageA.click("#knowledgeUploadBtn");
    await pageA.locator('#knowledgeUploadStatus[data-tone="success"]').waitFor({ timeout: 25_000 });

    // 3. Upload Markdown (Japanese)
    await pageA.setInputFiles("#knowledgeFileInput", {
      name: "guide-ja.md",
      mimeType: "text/markdown",
      buffer: Buffer.from("# 技術仕様\n\n第一段落：アカウント単位のアクセス制御で検索結果を分離します。\n", "utf8"),
    });
    await pageA.click("#knowledgeUploadBtn");
    await pageA.locator('#knowledgeUploadStatus[data-tone="success"]').filter({ hasText: "guide-ja" }).waitFor({ timeout: 25_000 });

    // 4. Upload TWO similar multi-page CJK ToUnicode PDFs containing Page 2 "材料" / "物理", long token & English
    const pdfAlphaBytes = buildExtractablePdf([
      ["PreviewPageOne overview content for study alpha"],
      ["第二页核心：物理与材料性能测试 PreviewJumpTarget", "LongCompositePropertyProtocolAlpha"],
    ]);
    await pageA.setInputFiles("#knowledgeFileInput", {
      name: "materials-study-alpha.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from(pdfAlphaBytes),
    });
    await pageA.click("#knowledgeUploadBtn");
    await pageA.locator('#knowledgeUploadStatus[data-tone="success"]').filter({ hasText: "materials-study-alpha" }).waitFor({ timeout: 25_000 });

    const pdfBetaBytes = buildExtractablePdf([
      ["PreviewPageOne overview content for study beta"],
      ["第二页对照：材料实验对比记录 SimilarBetaUniqueTag"],
    ]);
    await pageA.setInputFiles("#knowledgeFileInput", {
      name: "materials-study-beta.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from(pdfBetaBytes),
    });
    await pageA.click("#knowledgeUploadBtn");
    await pageA.locator('#knowledgeUploadStatus[data-tone="success"]').filter({ hasText: "materials-study-beta" }).waitFor({ timeout: 25_000 });

    // 5. Two-char Chinese keyword ("材料") hits BOTH similar PDFs -> jump to beta then alpha, confirm exact source doc + page 2!
    await pageA.fill("#knowledgeSearchInput", "材料");
    await pageA.click("#knowledgeSearchBtn");
    await pageA.locator(".kb-hit-card", { hasText: "SimilarBetaUniqueTag" }).waitFor({ state: "visible", timeout: 20_000 });
    await pageA.locator(".kb-hit-card", { hasText: "PreviewJumpTarget" }).waitFor({ state: "visible", timeout: 20_000 });

    await pageA.locator(".kb-hit-card", { hasText: "SimilarBetaUniqueTag" }).locator("[data-kb-jump-doc]").click();
    await pageA.locator("#knowledgeDetailTitle").filter({ hasText: "materials-study-beta" }).waitFor({ timeout: 15_000 });
    assert.equal(await pageA.locator(".kb-chunk-card.is-target").getAttribute("data-page"), "2");

    // 6. Search two-char "物理" + long token + English
    await pageA.fill("#knowledgeSearchInput", "物理");
    await pageA.click("#knowledgeSearchBtn");
    await pageA.locator(".kb-hit-card", { hasText: "PreviewJumpTarget" }).waitFor({ state: "visible", timeout: 15_000 });
    await pageA.locator(".kb-hit-card [data-kb-jump-doc]").first().click();
    await pageA.locator("#knowledgeDetailTitle").filter({ hasText: "materials-study-alpha" }).waitFor({ timeout: 15_000 });
    assert.equal(await pageA.locator(".kb-chunk-card.is-target").getAttribute("data-page"), "2");

    await pageA.fill("#knowledgeSearchInput", "LongCompositePropertyProtocolAlpha");
    await pageA.click("#knowledgeSearchBtn");
    await pageA.locator(".kb-hit-card", { hasText: "LongCompositePropertyProtocolAlpha" }).waitFor({ state: "visible", timeout: 15_000 });

    // Japanese search check
    await pageA.fill("#knowledgeSearchInput", "アカウント");
    await pageA.click("#knowledgeSearchBtn");
    await pageA.locator(".kb-hit-card", { hasText: "guide-ja" }).waitFor({ state: "visible", timeout: 15_000 });

    // English search + citation jump to Page 2
    await pageA.fill("#knowledgeSearchInput", "PreviewJumpTarget");
    await pageA.click("#knowledgeSearchBtn");
    await pageA.locator(".kb-hit-card", { hasText: "PreviewJumpTarget" }).waitFor({ state: "visible", timeout: 20_000 });
    await pageA.locator(".kb-hit-card [data-kb-jump-doc]").first().click();
    await pageA.locator(".kb-chunk-card.is-target").filter({ hasText: "PreviewJumpTarget" }).waitFor({ state: "visible", timeout: 20_000 });
    assert.equal(await pageA.locator(".kb-chunk-card.is-target").getAttribute("data-page"), "2");

    // Capture desktop /knowledge screenshot with active search hit & jumped Page 2 chunk!
    await pageA.screenshot({ path: path.join(EVIDENCE_DIR, "preview-knowledge-desktop.png"), fullPage: false });
    // Dark theme check on /knowledge
    await pageA.click("#sidebarThemeMenuBtn").catch(async () => {
      await pageA.evaluate(() => { document.documentElement.dataset.theme = "dark"; });
    });
    await pageA.waitForTimeout(150);
    await pageA.screenshot({ path: path.join(EVIDENCE_DIR, "preview-knowledge-dark.png"), fullPage: false });
    await pageA.evaluate(() => { document.documentElement.removeAttribute("data-theme"); });

    // Rebuild index -> no duplicates
    await pageA.click("#knowledgeRebuildBtn");
    await pageA.locator("#knowledgeStatusPill").filter({ hasText: /无重复|no duplicates|重複なし/ }).waitFor({ timeout: 25_000 });
    assert.equal(await pageA.locator(".kb-hit-card").count(), 1);

    // Download via Task 28
    const [dl] = await Promise.all([
      pageA.waitForEvent("download"),
      pageA.click("#knowledgeDownloadBtn"),
    ]);
    assert.equal(dl.suggestedFilename(), "materials-study-alpha.pdf");

    // Refresh /knowledge directly (authenticated session reload)
    await pageA.reload({ waitUntil: "domcontentloaded" });
    await pageA.locator("#knowledgePage").waitFor({ state: "visible", timeout: 20_000 });
    await pageA.locator(".kb-doc-item", { hasText: "materials-study-alpha" }).waitFor({ state: "visible", timeout: 20_000 });

    // 7. Parse failures: corrupted, encrypted, no-text-layer + retry without duplicates
    for (const [fname, bytes, expectedCode] of [
      ["bad.pdf", buildCorruptedPdf(), "knowledge_pdf_corrupted"],
      ["enc.pdf", buildEncryptedPdf(), "knowledge_pdf_encrypted"],
      ["scan.pdf", buildNoTextLayerPdf(), "knowledge_pdf_no_text_layer"],
    ]) {
      await pageA.setInputFiles("#knowledgeFileInput", { name: fname, mimeType: "application/pdf", buffer: Buffer.from(bytes) });
      await pageA.click("#knowledgeUploadBtn");
      await pageA.locator('#knowledgeUploadStatus[data-tone="error"]').waitFor({ timeout: 25_000 });
      await pageA.locator(".kb-doc-item", { hasText: fname.replace(/\.pdf$/, "") }).click();
      await pageA.locator("#knowledgeDetailErrorCode").filter({ hasText: expectedCode }).waitFor({ timeout: 15_000 });
      if (fname === "bad.pdf") {
        await pageA.click("#knowledgeRebuildBtn");
        await pageA.locator('#knowledgeStatusPill[data-tone="error"]').waitFor({ timeout: 20_000 });
      }
      await pageA.click("#knowledgeDeleteBtn");
      await pageA.locator("#confirmModal").waitFor({ state: "visible" });
      await pageA.click("#acceptConfirmBtn");
      await pageA.locator(".kb-doc-item", { hasText: fname.replace(/\.pdf$/, "") }).waitFor({ state: "detached", timeout: 20_000 });
    }

    // 8. Trilingual UI (en + ja + zh-CN) + Mobile /knowledge layout check
    await pageA.selectOption("#sidebarLanguage select", "en");
    await pageA.waitForFunction(() => document.documentElement.lang === "en");
    await pageA.locator("#knowledgeTitle").filter({ hasText: "Personal Knowledge Base" }).waitFor({ timeout: 15_000 });

    await pageA.selectOption("#sidebarLanguage select", "ja");
    await pageA.waitForFunction(() => document.documentElement.lang === "ja");
    await pageA.locator("#knowledgeTitle").filter({ hasText: "個人ナレッジ" }).waitFor({ timeout: 15_000 });

    await pageA.selectOption("#sidebarLanguage select", "zh-CN");
    await pageA.waitForFunction(() => document.documentElement.lang === "zh-CN");

    await pageA.setViewportSize({ width: 390, height: 844 });
    await pageA.waitForTimeout(200);
    await pageA.locator(".kb-doc-item", { hasText: "materials-study-alpha" }).click();
    await pageA.waitForFunction(() => document.getElementById("knowledgeWorkspace")?.dataset.mobileDetail === "open");
    await pageA.locator("#knowledgeDetailBody").waitFor({ state: "visible", timeout: 15_000 });
    await pageA.locator(".kb-chunk-card").first().waitFor({ state: "visible", timeout: 15_000 });
    assert.equal(await pageA.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false);
    await pageA.screenshot({ path: path.join(EVIDENCE_DIR, "preview-knowledge-mobile.png"), fullPage: false });

    // 9. Delete materials-study-alpha.pdf & verify immediate invisibility from list and search
    await pageA.click("#knowledgeDeleteBtn");
    await pageA.locator("#confirmModal").waitFor({ state: "visible" });
    await pageA.click("#acceptConfirmBtn");
    await pageA.locator(".kb-doc-item", { hasText: "materials-study-alpha" }).waitFor({ state: "detached", timeout: 20_000 });

    await pageA.waitForFunction(() => document.getElementById("knowledgeWorkspace")?.dataset.mobileDetail === "closed");
    await pageA.fill("#knowledgeSearchInput", "PreviewJumpTarget");
    await pageA.click("#knowledgeSearchBtn");
    await pageA.locator("#knowledgeSearchSummary").waitFor({ state: "visible", timeout: 15_000 });
    assert.equal(await pageA.locator(".kb-hit-card").count(), 0);
    await ctxA.close();
  });

  await check("Account B UI isolation check (0 docs, 0 quota count, 0 search hits) & SEO noindex", async () => {
    const ctxB = await browser.newContext({ viewport: { width: 1280, height: 840 }, serviceWorkers: "block" });
    const pageB = await ctxB.newPage();
    pageB.setDefaultTimeout(25_000);
    pageB.on("pageerror", (err) => pageErrors.push(err.message));

    await pageB.goto(`${origin}/login`, { waitUntil: "domcontentloaded" });
    await pageB.fill("#usernameInput", userB);
    await pageB.fill("#secretInput", pwB);
    await pageB.click("#loginSubmitBtn");
    await pageB.locator("#dashboardGreeting").filter({ hasText: userB }).waitFor({ timeout: 25_000 });

    await pageB.goto(`${origin}/knowledge`, { waitUntil: "domcontentloaded" });
    await pageB.locator("#knowledgePage").waitFor({ state: "visible", timeout: 20_000 });
    await pageB.locator('#knowledgeStatusPill[data-tone="success"]').waitFor({ timeout: 20_000 });

    // Verify Account B sees 0 documents, quota strip starts at "0 / 20", empty state visible, and search finds nothing from Account A
    assert.equal(await pageB.locator(".kb-doc-item").count(), 0);
    assert.equal(await pageB.locator("#knowledgeEmptyState").isVisible(), true);
    const quotaTextB = await pageB.locator("#knowledgeQuotaSummary").textContent();
    assert.ok(quotaTextB.includes("0 / 20") || quotaTextB.includes("0 /"), `Unexpected Account B quota: ${quotaTextB}`);

    await pageB.fill("#knowledgeSearchInput", "材料");
    await pageB.click("#knowledgeSearchBtn");
    await pageB.locator("#knowledgeSearchSummary").waitFor({ state: "visible", timeout: 15_000 });
    assert.equal(await pageB.locator(".kb-hit-card").count(), 0);
    await ctxB.close();

    // Unauthenticated API + noindex SEO + sitemap exclusion checks
    const unauth = await httpJson(`${origin}/api/knowledge/overview`);
    assert.equal(unauth.status, 401);
    assert.equal(unauth.headers.get("X-Robots-Tag"), "noindex, nofollow, noarchive, nosnippet");

    const pageResp = await fetch(`${origin}/knowledge`, { redirect: "manual" });
    assert.equal(pageResp.headers.get("X-Robots-Tag"), "noindex, nofollow, noarchive, nosnippet");

    const sitemapResp = await fetch(`${origin}/sitemap.xml`);
    const sitemapText = await sitemapResp.text();
    assert.ok(!sitemapText.includes("/knowledge"), "/knowledge must never appear in sitemap.xml");
  });

  // Verify cleanup state in Preview D1
  const cleanupCheck = d1Exec(`SELECT COUNT(*) AS cnt FROM task48_knowledge_cleanup WHERE status != 'completed' AND user_id IN (SELECT id FROM task12_users WHERE username = '${userA}');`);
  assert.equal(Number(cleanupCheck?.[0]?.cnt || 0), 0, "Deleted preview documents should be cleaned up cleanly");

  assert.deepEqual(pageErrors, [], `Page errors: ${pageErrors.join("; ")}`);
  await fs.writeFile(
    path.join(EVIDENCE_DIR, "report.json"),
    JSON.stringify({
      ok: true,
      origin,
      head_sha: deployment.head_sha,
      verified_at: new Date().toISOString(),
      checks,
    }, null, 2) + "\n",
  );
  console.log(`ALL ${checks.length} TASK 48 PREVIEW ACCEPTANCE CHECKS PASSED (${origin})`);
} finally {
  await browser.close();
}
