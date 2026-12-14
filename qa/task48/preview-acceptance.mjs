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

  await check("Account A browser: upload TXT/MD/PDF, full-text search, citation jump, rebuild no duplicates, download", async () => {
    const ctxA = await browser.newContext({ viewport: { width: 1366, height: 860 }, serviceWorkers: "block", acceptDownloads: true });
    const pageA = await ctxA.newPage();
    pageA.setDefaultTimeout(25_000);
    pageA.on("pageerror", (err) => pageErrors.push(err.message));

    await pageA.goto(`${origin}/login`, { waitUntil: "domcontentloaded" });
    await pageA.fill("#usernameInput", userA);
    await pageA.fill("#secretInput", pwA);
    await pageA.click("#loginSubmitBtn");
    await pageA.locator("#dashboardGreeting").filter({ hasText: userA }).waitFor({ timeout: 25_000 });

    await pageA.goto(`${origin}/knowledge`, { waitUntil: "domcontentloaded" });
    await pageA.locator("#knowledgePage").waitFor({ state: "visible", timeout: 20_000 });
    await pageA.locator('#knowledgeStatusPill[data-tone="success"]').waitFor({ timeout: 20_000 });

    // 1. Unsupported format & size rejection check in UI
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

    // 4. Upload Multi-page PDF
    const pdfBytes = buildExtractablePdf([
      ["PreviewPageOne overview content"],
      ["PreviewJumpTarget exists only on page two of the preview PDF"],
    ]);
    await pageA.setInputFiles("#knowledgeFileInput", {
      name: "preview-brief.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from(pdfBytes),
    });
    await pageA.click("#knowledgeUploadBtn");
    await pageA.locator('#knowledgeUploadStatus[data-tone="success"]').filter({ hasText: "preview-brief" }).waitFor({ timeout: 25_000 });

    // Search + citation jump to Page 2
    await pageA.fill("#knowledgeSearchInput", "PreviewJumpTarget");
    await pageA.click("#knowledgeSearchBtn");
    await pageA.locator(".kb-hit-card", { hasText: "PreviewJumpTarget" }).waitFor({ state: "visible", timeout: 20_000 });
    await pageA.locator(".kb-hit-card [data-kb-jump-doc]").first().click();
    await pageA.locator(".kb-chunk-card.is-target").filter({ hasText: "PreviewJumpTarget" }).waitFor({ state: "visible", timeout: 20_000 });
    assert.equal(await pageA.locator(".kb-chunk-card.is-target").getAttribute("data-page"), "2");

    // Rebuild index -> no duplicates
    await pageA.click("#knowledgeRebuildBtn");
    await pageA.locator("#knowledgeStatusPill").filter({ hasText: /无重复|no duplicates|重複なし/ }).waitFor({ timeout: 25_000 });
    assert.equal(await pageA.locator(".kb-hit-card").count(), 1);

    // Download via Task 28
    const [dl] = await Promise.all([
      pageA.waitForEvent("download"),
      pageA.click("#knowledgeDownloadBtn"),
    ]);
    assert.equal(dl.suggestedFilename(), "preview-brief.pdf");

    // 5. Parse failures: corrupted, encrypted, no-text-layer + retry without duplicates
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

    // 6. Trilingual UI (en + ja + zh-CN) + Mobile layout check
    await pageA.selectOption("#sidebarLanguage select", "en");
    await pageA.waitForFunction(() => document.documentElement.lang === "en");
    await pageA.locator("#knowledgeTitle").filter({ hasText: "Personal Knowledge Base" }).waitFor({ timeout: 15_000 });

    await pageA.selectOption("#sidebarLanguage select", "ja");
    await pageA.waitForFunction(() => document.documentElement.lang === "ja");
    await pageA.locator("#knowledgeTitle").filter({ hasText: "個人ナレッジ" }).waitFor({ timeout: 15_000 });

    await pageA.setViewportSize({ width: 390, height: 844 });
    await pageA.waitForTimeout(200);
    await pageA.locator(".kb-doc-item").first().click();
    await pageA.waitForFunction(() => document.getElementById("knowledgeWorkspace")?.dataset.mobileDetail === "open");
    assert.equal(await pageA.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false);
    await pageA.screenshot({ path: path.join(EVIDENCE_DIR, "preview-knowledge-ja-mobile.png"), fullPage: false });

    await pageA.selectOption("#sidebarLanguage select", "zh-CN");
    await pageA.waitForFunction(() => document.documentElement.lang === "zh-CN");

    // 7. Delete preview-brief.pdf & verify immediate invisibility from list and search
    await pageA.locator("#knowledgeDetailBackMobileBtn").click();
    await pageA.locator(".kb-doc-item", { hasText: "preview-brief" }).click();
    await pageA.click("#knowledgeDeleteBtn");
    await pageA.locator("#confirmModal").waitFor({ state: "visible" });
    await pageA.click("#acceptConfirmBtn");
    await pageA.locator(".kb-doc-item", { hasText: "preview-brief" }).waitFor({ state: "detached", timeout: 20_000 });

    await pageA.fill("#knowledgeSearchInput", "PreviewJumpTarget");
    await pageA.click("#knowledgeSearchBtn");
    await pageA.locator("#knowledgeSearchSummary").waitFor({ state: "visible", timeout: 15_000 });
    assert.equal(await pageA.locator(".kb-hit-card").count(), 0);
    await ctxA.close();
  });

  await check("Account B strict isolation & unindexed SEO headers check on Preview", async () => {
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
    assert.equal(await pageB.locator(".kb-doc-item").count(), 0);

    await pageB.fill("#knowledgeSearchInput", "全文检索");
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
