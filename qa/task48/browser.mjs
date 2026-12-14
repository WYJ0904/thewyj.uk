import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";
import { withLocalApp } from "../task40/browser-local.mjs";
import { buildCorruptedPdf, buildExtractablePdf } from "./pdf-fixtures.mjs";

const ROOT = path.resolve(import.meta.dirname, "../..");
const OUT_DIR = path.join(ROOT, ".wrangler", "task48-browser");
await fs.mkdir(OUT_DIR, { recursive: true });

await withLocalApp(async ({ after, password, errors }) => {
  const browser = await chromium.launch({ channel: "msedge" });
  const pageErrors = [];

  try {
    const ctxA = await browser.newContext({ viewport: { width: 1440, height: 920 }, serviceWorkers: "block", acceptDownloads: true });
    const pageA = await ctxA.newPage();
    pageA.setDefaultTimeout(20_000);
    pageA.on("pageerror", (err) => pageErrors.push(err.message));

    await pageA.goto(`${after}/login`, { waitUntil: "domcontentloaded" });
    await pageA.fill("#usernameInput", "t40owner");
    await pageA.fill("#secretInput", password);
    await pageA.click("#loginSubmitBtn");
    await pageA.locator("#dashboardGreeting").filter({ hasText: "t40owner" }).waitFor({ timeout: 20_000 });

    // Wait for boot + auth transition, dismiss post-login site announcement modal if shown, then click sidebar navigation directly (zero bypass)
    await pageA.waitForFunction(
      () => document.documentElement.dataset.bootState === "ready"
        && !document.body.classList.contains("auth-transition-active"),
      { timeout: 15_000 },
    );
    await pageA.waitForTimeout(350);
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const ackBtn = pageA.locator("#siteMessageAcknowledgeBtn");
      const closeBtn = pageA.locator("#siteMessageCloseBtn");
      if (await ackBtn.isVisible().catch(() => false)) {
        await ackBtn.click();
        await pageA.locator("#siteMessageModal").waitFor({ state: "hidden", timeout: 10_000 }).catch(() => {});
      } else if (await closeBtn.isVisible().catch(() => false)) {
        await closeBtn.click();
        await pageA.locator("#siteMessageModal").waitFor({ state: "hidden", timeout: 10_000 }).catch(() => {});
      } else {
        break;
      }
    }
    await pageA.waitForFunction(
      () => !document.getElementById("v3Sidebar")?.closest("[inert]") && !document.getElementById("v3AppFrame")?.inert,
      { timeout: 15_000 },
    );
    await pageA.locator('#v3Sidebar [data-v3-nav="knowledge"]').click({ timeout: 10_000 });
    await pageA.locator("#knowledgePage").waitFor({ state: "visible", timeout: 15_000 });
    await pageA.locator('#knowledgeStatusPill[data-tone="success"]').waitFor({ timeout: 15_000 });

    // Upload Markdown file
    const mdContent = "# Aeris 个人知识架构\n\n第1段：KnowledgeAlpha 支持按账户隔离的全文搜索与段落跳转。\n\n## 附录\n\nEnd of markdown notes.\n";
    await pageA.setInputFiles("#knowledgeFileInput", {
      name: "aeris-notes.md",
      mimeType: "text/markdown",
      buffer: Buffer.from(mdContent, "utf8"),
    });
    await pageA.click("#knowledgeUploadBtn");
    await pageA.locator('#knowledgeUploadStatus[data-tone="success"]').waitFor({ timeout: 20_000 });
    await pageA.locator(".kb-doc-item", { hasText: "aeris-notes" }).waitFor({ state: "visible" });

    // Upload multi-page extractable PDF with 2-char Chinese ("材料", "物理"), long token & English on Page 2 + similar sibling PDF
    const pdfBytes = buildExtractablePdf([
      ["PageOneIntro line for quarterly dossier"],
      ["第二页核心：物理与材料测试分析 PdfPageTwoToken", "LongCompoundTokenKnowledgeProtocolAlpha"],
    ]);
    await pageA.setInputFiles("#knowledgeFileInput", {
      name: "quarterly-dossier.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from(pdfBytes),
    });
    await pageA.click("#knowledgeUploadBtn");
    await pageA.locator('#knowledgeUploadStatus[data-tone="success"]').filter({ hasText: "quarterly-dossier" }).waitFor({ timeout: 20_000 });

    const pdfSimilarBytes = buildExtractablePdf([
      ["Sibling dossier page one"],
      ["第二页比对：材料实验对照组 SiblingPdfBetaToken"],
    ]);
    await pageA.setInputFiles("#knowledgeFileInput", {
      name: "quarterly-sibling.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from(pdfSimilarBytes),
    });
    await pageA.click("#knowledgeUploadBtn");
    await pageA.locator('#knowledgeUploadStatus[data-tone="success"]').filter({ hasText: "quarterly-sibling" }).waitFor({ timeout: 20_000 });

    // Search two-char Chinese keyword ("材料") hitting BOTH similar documents, verify jumping to sibling then primary opens exact doc & Page 2
    await pageA.fill("#knowledgeSearchInput", "材料");
    await pageA.click("#knowledgeSearchBtn");
    await pageA.locator(".kb-hit-card", { hasText: "SiblingPdfBetaToken" }).waitFor({ state: "visible", timeout: 15_000 });
    await pageA.locator(".kb-hit-card", { hasText: "PdfPageTwoToken" }).waitFor({ state: "visible", timeout: 15_000 });
    await pageA.locator(".kb-hit-card", { hasText: "SiblingPdfBetaToken" }).locator("[data-kb-jump-doc]").click();
    await pageA.locator("#knowledgeDetailTitle").filter({ hasText: "quarterly-sibling" }).waitFor({ timeout: 15_000 });
    assert.equal(await pageA.locator(".kb-chunk-card.is-target").getAttribute("data-page"), "2");

    // Search 2-char "物理" & long token & jump back to quarterly-dossier Page 2
    await pageA.fill("#knowledgeSearchInput", "物理");
    await pageA.click("#knowledgeSearchBtn");
    await pageA.locator(".kb-hit-card", { hasText: "PdfPageTwoToken" }).waitFor({ state: "visible", timeout: 15_000 });
    await pageA.locator(".kb-hit-card [data-kb-jump-doc]").first().click();
    await pageA.locator("#knowledgeDetailTitle").filter({ hasText: "quarterly-dossier" }).waitFor({ timeout: 15_000 });
    await pageA.locator(".kb-chunk-card.is-target").filter({ hasText: "PdfPageTwoToken" }).waitFor({ state: "visible", timeout: 15_000 });
    assert.equal(await pageA.locator(".kb-chunk-card.is-target").getAttribute("data-page"), "2");

    // Verify page reload preserves /knowledge route & session directly
    await pageA.reload({ waitUntil: "domcontentloaded" });
    await pageA.locator("#knowledgePage").waitFor({ state: "visible", timeout: 20_000 });
    await pageA.locator(".kb-doc-item", { hasText: "quarterly-dossier" }).waitFor({ state: "visible", timeout: 15_000 });
    await pageA.locator(".kb-doc-item", { hasText: "quarterly-dossier" }).click();
    await pageA.locator("#knowledgeDetailTitle").filter({ hasText: "quarterly-dossier" }).waitFor({ timeout: 15_000 });

    // Search for PdfPageTwoToken & rebuild without duplicating hits
    await pageA.fill("#knowledgeSearchInput", "PdfPageTwoToken");
    await pageA.click("#knowledgeSearchBtn");
    await pageA.locator(".kb-hit-card", { hasText: "PdfPageTwoToken" }).waitFor({ state: "visible", timeout: 15_000 });
    await pageA.locator(".kb-hit-card [data-kb-jump-doc]").first().click();
    await pageA.locator(".kb-chunk-card.is-target").filter({ hasText: "PdfPageTwoToken" }).waitFor({ state: "visible", timeout: 15_000 });
    const targetPageAttr = await pageA.locator(".kb-chunk-card.is-target").getAttribute("data-page");
    assert.equal(targetPageAttr, "2");

    // Rebuild index without duplicating passages
    await pageA.click("#knowledgeRebuildBtn");
    await pageA.locator("#knowledgeStatusPill").filter({ hasText: /无重复|no duplicates|重複なし/ }).waitFor({ timeout: 20_000 });
    assert.equal(await pageA.locator(".kb-hit-card").count(), 1);

    // Download original via Task 28 authorized channel
    const [download] = await Promise.all([
      pageA.waitForEvent("download"),
      pageA.click("#knowledgeDownloadBtn"),
    ]);
    assert.equal(download.suggestedFilename(), "quarterly-dossier.pdf");

    // Upload corrupted PDF and inspect persisted failure + retry
    await pageA.setInputFiles("#knowledgeFileInput", {
      name: "corrupt-doc.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from(buildCorruptedPdf()),
    });
    await pageA.click("#knowledgeUploadBtn");
    await pageA.locator('#knowledgeUploadStatus[data-tone="error"]').waitFor({ timeout: 20_000 });
    await pageA.locator(".kb-doc-item", { hasText: "corrupt-doc" }).click();
    await pageA.locator("#knowledgeDetailErrorBox").waitFor({ state: "visible", timeout: 15_000 });
    assert.match((await pageA.locator("#knowledgeDetailErrorCode").textContent()).trim(), /knowledge_pdf_corrupted/);
    await pageA.click("#knowledgeRebuildBtn");
    await pageA.locator('#knowledgeStatusPill[data-tone="error"]').waitFor({ timeout: 20_000 });

    // Verify trilingual localization (en & ja) with zero Han leaks in English mode
    await pageA.selectOption("#sidebarLanguage select", "en");
    await pageA.waitForFunction(() => document.documentElement.lang === "en");
    await pageA.waitForTimeout(200);
    await pageA.click("#knowledgeRefreshBtn");
    await pageA.locator("#knowledgeTitle").filter({ hasText: "Personal Knowledge Base" }).waitFor({ timeout: 15_000 });
    const hanLeak = await pageA.evaluate(() => {
      const el = document.getElementById("knowledgePage");
      const leaks = [];
      for (const node of el.querySelectorAll("h1, h2, button, label, p.meta-line, th, dt, summary")) {
        if (!node.getClientRects().length) continue;
        // Skip dynamic document titles or preformatted user content; inspect static chrome only.
        if (!node.closest(".kb-detail-heading, .kb-reader-list, .kb-doc-item, .kb-error-banner, #knowledgeSelectedFileName, #knowledgeSearchSummary")
            && node.dataset.msg && /\p{Script=Han}/u.test(node.textContent || "")) {
          leaks.push(node.textContent.trim());
        }
      }
      return leaks;
    });
    assert.deepEqual(hanLeak, [], `Stray Han text in English UI chrome: ${JSON.stringify(hanLeak)}`);

    await pageA.selectOption("#sidebarLanguage select", "ja");
    await pageA.waitForFunction(() => document.documentElement.lang === "ja");
    await pageA.locator("#knowledgeTitle").filter({ hasText: "個人ナレッジ" }).waitFor({ timeout: 15_000 });
    await pageA.selectOption("#sidebarLanguage select", "zh-CN");
    await pageA.waitForFunction(() => document.documentElement.lang === "zh-CN");

    // Mobile viewport layout & master-detail navigation check (390x844)
    await pageA.setViewportSize({ width: 390, height: 844 });
    await pageA.waitForTimeout(200);
    await pageA.locator("#knowledgeDetailBackMobileBtn").click();
    await pageA.waitForFunction(() => document.getElementById("knowledgeWorkspace")?.dataset.mobileDetail === "closed");
    await pageA.locator(".kb-doc-item", { hasText: "quarterly-dossier" }).click();
    await pageA.waitForFunction(() => document.getElementById("knowledgeWorkspace")?.dataset.mobileDetail === "open");
    const mobileOverflow = await pageA.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(mobileOverflow, false, "Mobile /knowledge viewport should not overflow horizontally");
    await pageA.screenshot({ path: path.join(OUT_DIR, "local-knowledge-mobile.png"), fullPage: false });

    // Delete quarterly-dossier and verify immediate disappearance from list and search
    await pageA.click("#knowledgeDeleteBtn");
    await pageA.locator("#confirmModal").waitFor({ state: "visible" });
    await pageA.click("#acceptConfirmBtn");
    await pageA.locator(".kb-doc-item", { hasText: "quarterly-dossier" }).waitFor({ state: "detached", timeout: 15_000 });
    await pageA.fill("#knowledgeSearchInput", "PdfPageTwoToken");
    await pageA.click("#knowledgeSearchBtn");
    await pageA.locator(".kb-hit-card").waitFor({ state: "detached", timeout: 10_000 }).catch(() => {});
    assert.equal(await pageA.locator(".kb-hit-card").count(), 0);
    await ctxA.close();

    // User B isolation check in browser
    const ctxB = await browser.newContext({ viewport: { width: 1280, height: 840 }, serviceWorkers: "block" });
    const pageB = await ctxB.newPage();
    pageB.setDefaultTimeout(20_000);
    pageB.on("pageerror", (err) => pageErrors.push(err.message));

    await pageB.goto(`${after}/login`, { waitUntil: "domcontentloaded" });
    await pageB.fill("#usernameInput", "t40base");
    await pageB.fill("#secretInput", password);
    await pageB.click("#loginSubmitBtn");
    await pageB.locator("#dashboardGreeting").filter({ hasText: "t40base" }).waitFor({ timeout: 20_000 });
    await pageB.goto(`${after}/knowledge`, { waitUntil: "domcontentloaded" });
    await pageB.locator("#knowledgePage").waitFor({ state: "visible", timeout: 15_000 });
    await pageB.locator('#knowledgeStatusPill[data-tone="success"]').waitFor({ timeout: 15_000 });
    assert.equal(await pageB.locator(".kb-doc-item").count(), 0);
    await pageB.fill("#knowledgeSearchInput", "KnowledgeAlpha");
    await pageB.click("#knowledgeSearchBtn");
    await pageB.locator("#knowledgeSearchSummary").waitFor({ state: "visible", timeout: 15_000 });
    assert.equal(await pageB.locator(".kb-hit-card").count(), 0);
    await ctxB.close();

    assert.deepEqual(pageErrors, [], `Unexpected page errors: ${pageErrors.join("; ")}`);
    assert.deepEqual(errors, [], `Unexpected server errors: ${errors.join("; ")}`);
    console.log("PASS Task 48 local browser E2E flow (upload -> parse -> FTS search -> page jump -> rebuild -> download -> corrupt/retry -> i18n -> mobile -> delete -> isolation)");
  } finally {
    await browser.close();
  }
}, {
  compareBaseline: false,
  requestEnv: (_, env) => ({
    ...env,
    TASK48_KNOWLEDGE_ENABLED: "true",
    D1_RATE_LIMIT_ENABLED: "true",
  }),
});
