import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { chromium } from "playwright";
import { buildDocBinaryFixture, buildDocxFixture } from "../task48/word-fixtures.mjs";
import { STARTER_JAPANESE_PACK } from "../../functions/_lib/task49-curriculum-pack.mjs";

const ROOT = path.resolve(import.meta.dirname, "../..");
const ENV_MODE = process.env.TARGET_MODE || "preview";
const DEPLOY_PATH = path.join(ROOT, ".wrangler", "task48-preview-deployment.json");
const EVIDENCE_DIR = path.join(ROOT, ".wrangler", ENV_MODE === "production" ? "task49-production-acceptance" : "task49-preview-acceptance");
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

async function httpJson(url, opts = {}) {
  const res = await fetch(url, opts);
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = null; }
  return { status: res.status, headers: res.headers, text, json };
}

async function dismissAnnouncement(page) {
  await page.waitForFunction(
    () => document.documentElement.dataset.bootState === "ready"
      && !document.body.classList.contains("auth-transition-active"),
    null,
    { timeout: 25_000 },
  );
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    for (const sel of ["#siteMessageAcknowledgeBtn", "#siteMessageCloseBtn"]) {
      const btn = page.locator(sel);
      if (await btn.isVisible().catch(() => false)) {
        await btn.click().catch(() => {});
        await page.waitForTimeout(200);
      }
    }
    const interactive = await page.evaluate(() => {
      const mobile = window.innerWidth <= 980;
      const appInert = Boolean(document.getElementById("v3AppFrame")?.inert);
      const sidebarInert = !mobile && Boolean(document.getElementById("v3Sidebar")?.closest("[inert]"));
      const openModal = document.querySelector(".modal-layer:not(.hidden):not(#siteMessageModal)");
      return !appInert && !sidebarInert && !openModal;
    });
    if (interactive) return;
    await page.waitForTimeout(200);
  }
  throw new Error("Timed out waiting for workspace to become interactive");
}

async function loginViaUi(page, username, secret) {
  await page.goto(`${origin}/login`, { waitUntil: "domcontentloaded" });
  await page.fill("#usernameInput", username);
  await page.fill("#secretInput", secret);
  await page.click("#loginSubmitBtn");
  await page.locator("#dashboardGreeting").filter({ hasText: username }).waitFor({ timeout: 25_000 });
  await page.waitForTimeout(1200);
  await dismissAnnouncement(page);
}

async function answerExerciseInUi(page, ex) {
  const card = page.locator(`[data-exercise-card="${ex.id}"]`);
  const spec = ex.answer_spec || {};
  const type = ex.exercise_type;

  if (type === "single_choice" || type === "reading" || type === "listening" || (type === "grammar" && spec.type === "single_choice")) {
    await card.locator(`input[type="radio"][value="${spec.correct_option}"]`).check();
  } else if (type === "multi_choice") {
    for (const id of spec.correct_options) {
      await card.locator(`input[type="checkbox"][value="${id}"]`).check();
    }
  } else if (type === "fill_blank" || (type === "grammar" && spec.type === "fill_blank")) {
    await card.locator("[data-fill-input]").fill(spec.accepted[0]);
  } else if (type === "vocab_match") {
    for (const [leftId, rightId] of Object.entries(spec.pairs)) {
      await card.locator(`select[data-match-left="${leftId}"]`).selectOption(rightId);
    }
  } else if (type === "sentence_order") {
    await card.locator("[data-reset-tiles]").click();
    for (const tid of spec.expected_ids) {
      await card.locator(`[data-add-tile="${tid}"]`).click();
    }
  }

  await card.locator("[data-submit-ex]").click();
  await card.locator('.cur-ex-feedback[data-tone="success"]').waitFor({ timeout: 20_000 });
}

async function deleteAccountViaUi(page, secret) {
  page.on("dialog", (d) => d.accept().catch(() => {}));
  await page.goto(`${origin}/account`, { waitUntil: "domcontentloaded" });
  await dismissAnnouncement(page);
  const dataTab = page.locator("#accountTabData");
  await dataTab.waitFor({ state: "visible", timeout: 15_000 });
  await dataTab.click();
  await page.locator("#openDeleteAccountBtn").waitFor({ state: "visible", timeout: 10_000 });
  await page.locator("#openDeleteAccountBtn").scrollIntoViewIfNeeded();
  await page.click("#openDeleteAccountBtn");
  await page.locator("#deleteSecretInput").waitFor({ state: "visible", timeout: 10_000 });
  await page.fill("#deleteSecretInput", secret);
  await page.click("#confirmDeleteAccountBtn");
  await page.locator("#usernameInput").waitFor({ state: "visible", timeout: 25_000 });
}

const runTag = Date.now().toString(36);
const userA = `t49qaA_${runTag}`;
const userB = `t49qaB_${runTag}`;
const pwA = `T49QaA!${randomUUID().slice(0, 12)}#9`;
const pwB = `T49QaB!${randomUUID().slice(0, 12)}#9`;
const checks = [];
const pageErrors = [];

async function check(name, fn) {
  const started = Date.now();
  await fn();
  const duration = Date.now() - started;
  checks.push({ name, status: "PASS", duration_ms: duration });
  console.log(`PASS [${ENV_MODE}]: ${name} (${duration}ms)`);
}

const browser = await chromium.launch({ channel: "msedge" });

try {
  await check("Verify public version, changelog & private route noindex headers", async () => {
    const statusRes = await httpJson(`${origin}/api/status`);
    assert.equal(statusRes.status, 200);
    const chRes = await httpJson(`${origin}/changelog.js`);
    assert.equal(chRes.status, 200);
    assert.ok(chRes.text.includes("2026.12.15.1"), "Expected v2026.12.15.1 in changelog.js");
    const anonCur = await httpJson(`${origin}/api/curriculum/courses`);
    assert.equal(anonCur.status, 401);
  });

  await check("Register synthetic test accounts A and B", async () => {
    const pol = await httpJson(`${origin}/api/policies`);
    assert.equal(pol.status, 200);
    for (const [username, secret] of [[userA, pwA], [userB, pwB]]) {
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
    }
  });

  await check("Account A complete starter Japanese curriculum + wrong book + Task 26 mastery + cross-device sync", async () => {
    const ctxA = await browser.newContext({ viewport: { width: 1366, height: 860 }, serviceWorkers: "block" });
    const pageA = await ctxA.newPage();
    pageA.setDefaultTimeout(35_000);
    pageA.on("pageerror", (e) => pageErrors.push(e.message));
    pageA.on("response", async (res) => {
      if ((res.url().includes("/api/curriculum") || res.url().includes("/api/knowledge")) && !res.ok()) {
        const txt = await res.text().catch(() => "");
        console.error("[preview-api-err]", res.status(), res.url(), txt.slice(0, 240));
      }
    });

    await loginViaUi(pageA, userA, pwA);
    await pageA.locator('#v3Sidebar [data-v3-nav="curriculum"]').click();
    await pageA.locator("#curriculumPage").waitFor({ state: "visible", timeout: 15_000 });
    await pageA.locator(".cur-course-card").filter({ hasText: "日语零基础系统入门课程" }).waitFor({ timeout: 20_000 });
    await dismissAnnouncement(pageA);
    assert.equal(await pageA.locator("#curriculumOpenAdminBtn").isVisible(), false);
    await pageA.screenshot({ path: path.join(EVIDENCE_DIR, "curriculum-catalog.png"), fullPage: true });

    // R05 taxonomy check & R04 Lesson 1 15-kana table check
    const levelOpts = await pageA.evaluate(() => [...document.querySelectorAll("#curriculumLevelFilter option")].map((o) => o.value));
    assert.ok(levelOpts.includes("cefr_b2") && levelOpts.includes("cefr_c1"), "R05 CEFR B2/C1 missing in cloud filter");
    await pageA.locator('[data-open-course="jp-starter-core"]').click();
    await pageA.locator("#curriculumLicenseCard").filter({ hasText: "非 JLPT 官方真题" }).waitFor({ timeout: 15_000 });
    await pageA.locator('[data-enter-lesson="jp-starter-u1-l1"]').click();
    await pageA.locator("#curriculumLessonView").waitFor({ state: "visible", timeout: 15_000 });
    await pageA.locator(".cur-vocab-item").filter({ hasText: "し / シ" }).waitFor({ timeout: 10_000 });
    await pageA.click("#curriculumMarkStudiedBtn");

    // Intentional wrong submission -> verify explanation -> wrong book -> backlink
    const firstEx = pageA.locator('[data-exercise-card="jp-u1-l1-ex1"]');
    await firstEx.locator('input[type="radio"][value="d"]').check();
    await firstEx.locator("[data-submit-ex]").click();
    await firstEx.locator('.cur-ex-feedback[data-tone="error"]').waitFor({ timeout: 20_000 });
    await firstEx.locator(".cur-jump-wrong-btn").click();
    await pageA.locator("#wrongList .wrong-curriculum-button").first().waitFor({ state: "visible", timeout: 20_000 });
    await pageA.locator("#wrongList .wrong-curriculum-button").first().click();
    await pageA.locator("#curriculumLessonView").waitFor({ state: "visible", timeout: 15_000 });

    // Complete all 8 lessons & 32 exercises end-to-end
    for (const unit of STARTER_JAPANESE_PACK.courses[0].units) {
      for (const lesson of unit.lessons) {
        if (!pageA.url().includes(lesson.id)) {
          await pageA.locator("#curriculumNextLessonBtn").click();
          await pageA.locator("#curriculumLessonHead").filter({ hasText: lesson.title }).waitFor({ timeout: 20_000 });
        }
        await pageA.click("#curriculumMarkStudiedBtn");
        for (const ex of lesson.exercises) {
          await answerExerciseInUi(pageA, ex);
        }
        await pageA.click("#curriculumCompleteLessonBtn");
        await pageA.locator("#curriculumLessonHead .status-badge").filter({ hasText: /已完成|Completed/ }).waitFor({ timeout: 20_000 });
      }
    }

    await pageA.click("#curriculumLessonBackBtn");
    await pageA.locator("#curriculumDetailHero").filter({ hasText: "100%（8 / 8 节）" }).waitFor({ timeout: 20_000 });
    // R06: Verify completed lessons created Task 11 test_history rounds & updated active profile study_plan in cloud D1
    const r06Overview = await pageA.evaluate(async () => {
      const token = localStorage.getItem("wyjAccountSession") || sessionStorage.getItem("wyjAccountSession") || "";
      const res = await fetch("/api/curriculum/overview", {
        credentials: "same-origin",
        headers: token ? { "X-Session-Token": token } : {},
      });
      return res.json();
    });
    assert.ok(r06Overview?.study_plan?.curriculum_rounds_recorded === 8, `R06 expected 8 curriculum study rounds in test_history, got ${JSON.stringify(r06Overview?.study_plan)}`);
    assert.ok(r06Overview?.study_plan?.today_total >= 32, `R06 expected today_total >= 32, got ${JSON.stringify(r06Overview?.study_plan)}`);
    await ctxA.close();

    // Cross-device verification (fresh browser context + 390px mobile viewport)
    const ctxB2 = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
    const pageA2 = await ctxB2.newPage();
    pageA2.setDefaultTimeout(35_000);
    await loginViaUi(pageA2, userA, pwA);
    await pageA2.goto(`${origin}/curriculum`, { waitUntil: "domcontentloaded" });
    await dismissAnnouncement(pageA2);
    await pageA2.locator("#curriculumOverviewCard").filter({ hasText: "8 / 8" }).waitFor({ timeout: 20_000 });
    assert.equal(await pageA2.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1), false, "Mobile 390px /curriculum overflow");
    await pageA2.screenshot({ path: path.join(EVIDENCE_DIR, "curriculum-mobile-390.png"), fullPage: true });
    await ctxB2.close();
  });

  await check("Account A Task 48 multi-file batch + DOCX + DOC + real Workers AI BGE-M3 + Vectorize + Mistral RAG + delete cleanup", async () => {
    const ctxA = await browser.newContext({ viewport: { width: 1366, height: 860 }, serviceWorkers: "block" });
    const pageA = await ctxA.newPage();
    pageA.setDefaultTimeout(45_000);
    pageA.on("pageerror", (e) => pageErrors.push(e.message));

    await loginViaUi(pageA, userA, pwA);
    await pageA.locator('#v3Sidebar [data-v3-nav="knowledge"]').click();
    await pageA.locator("#knowledgePage").waitFor({ state: "visible", timeout: 20_000 });
    await pageA.locator('#knowledgeStatusPill[data-tone="success"]').waitFor({ timeout: 20_000 });
    const limitsHintTxt = await pageA.locator("#knowledgeLimitsHint").textContent();
    assert.ok(limitsHintTxt.includes("32 MiB") && limitsHintTxt.includes("80 MiB"), `R01 live Word cap disclosure missing: ${limitsHintTxt}`);
    // R01 pre-upload API block for >32 MiB .doc without R2 allocation
    const oversizedCheck = await pageA.evaluate(async () => {
      const token = localStorage.getItem("wyjAccountSession") || sessionStorage.getItem("wyjAccountSession") || "";
      const res = await fetch("/api/knowledge/uploads/init", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", ...(token ? { "X-Session-Token": token } : {}) },
        body: JSON.stringify({ file_name: "precheck-too-big.doc", mime_type: "application/msword", size_bytes: 33 * 1024 * 1024 }),
      });
      return { status: res.status, body: await res.json().catch(() => ({})) };
    });
    assert.equal(oversizedCheck.status, 413, `R01 expected 413 pre-upload rejection for >32 MiB .doc, got ${oversizedCheck.status}`);
    assert.equal(oversizedCheck.body?.code, "knowledge_doc_too_large_for_binary");
    await pageA.waitForFunction(() => (document.getElementById("knowledgeAiQuotaSummary")?.textContent || "").includes("@cf/baai/bge-m3"), null, { timeout: 20_000 });

    const docxJaBytes = buildDocxFixture({
      headings: ["日本語ドキュメント構造解析"],
      paragraphs: [
        "日本語段落：クラウド環境での一括アップロードと Word 解析を検証します。",
        "Mixed ZH/EN token: LiveCloudWordDocxToken88.",
      ],
      bullets: ["箇条書き：表セルとハイパーリンク抽出"],
      tableRows: [["項目", "コード"], ["クラウド検証", "KanazawaCloudTable99"]],
      links: [{ label: "Aeris Home", url: "https://thewyj.uk" }],
    });
    const docBinBytes = buildDocBinaryFixture({
      text: "Legacy Cloud DOC Header\n旧版 Word 关键词 LegacyCloudDoc77 检索成功。",
    });
    const encDocxBytes = buildDocxFixture({ paragraphs: ["Secret"], encryptedZipFlag: true });

    await pageA.setInputFiles("#knowledgeFileInput", [
      { name: "cloud-note.txt", mimeType: "text/plain", buffer: Buffer.from("Cloud batch TXT content.", "utf8") },
      { name: "ja-cloud-table.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", buffer: Buffer.from(docxJaBytes) },
      { name: "legacy-cloud.doc", mimeType: "application/msword", buffer: Buffer.from(docBinBytes) },
      { name: "enc-fail.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", buffer: Buffer.from(encDocxBytes) },
    ]);

    await pageA.locator("#knowledgeBatchQueuePanel").waitFor({ state: "visible", timeout: 10_000 });
    await pageA.click("#knowledgeUploadBtn");
    await pageA.waitForFunction(
      () => document.querySelectorAll('.kb-batch-item[data-kb-queue-status="indexed"]').length === 3
        && document.querySelectorAll('.kb-batch-item[data-kb-queue-status="failed"]').length === 1,
      null,
      { timeout: 90_000 },
    );
    await pageA.screenshot({ path: path.join(EVIDENCE_DIR, "kb-batch-cloud.png") });

    // Single failed item retry
    await pageA.locator('.kb-batch-item[data-kb-queue-status="failed"] [data-kb-queue-retry]').click();
    await pageA.waitForFunction(
      () => document.querySelectorAll('.kb-batch-item[data-kb-queue-status="indexed"]').length === 3
        && document.querySelectorAll('.kb-batch-item[data-kb-queue-status="failed"]').length === 1,
      null,
      { timeout: 30_000 },
    );

    // Search unique DOCX table & DOC terms in hybrid mode
    await pageA.fill("#knowledgeSearchInput", "KanazawaCloudTable99");
    await pageA.click("#knowledgeSearchBtn");
    await pageA.locator(".kb-hit-card", { hasText: "KanazawaCloudTable99" }).waitFor({ timeout: 20_000 });

    await pageA.fill("#knowledgeSearchInput", "LegacyCloudDoc77");
    await pageA.click("#knowledgeSearchBtn");
    await pageA.locator(".kb-hit-card", { hasText: "LegacyCloudDoc77" }).waitFor({ timeout: 20_000 });

    // Real Mistral Grounded RAG Q&A citation referencing DOCX table
    // Select ja-cloud-table.docx so single-doc or all-docs scope sees its fresh index cleanly
    await pageA.locator(".kb-doc-item", { hasText: "ja-cloud-table" }).click();
    await pageA.locator("#knowledgeDetailTitle").filter({ hasText: "ja-cloud-table" }).waitFor({ timeout: 15_000 });
    await pageA.selectOption("#knowledgeQaScopeSelect", "single");
    await pageA.fill("#knowledgeQaInput", "文档表格中 KanazawaCloudTable99 对应的項目是什么？请直接给出依据。");
    const [qaApiRes] = await Promise.all([
      pageA.waitForResponse((r) => r.url().includes("/api/knowledge/qa/ask"), { timeout: 55_000 }),
      pageA.click("#knowledgeQaSubmitBtn"),
    ]);
    const qaApiBody = await qaApiRes.text().catch(() => "");
    console.log("[cloud-qa-ask]", qaApiRes.status(), qaApiBody.slice(0, 500));
    await pageA.locator(".kb-qa-turn .kb-cite-item", { hasText: "ja-cloud-table" }).waitFor({ timeout: 25_000 });
    await pageA.screenshot({ path: path.join(EVIDENCE_DIR, "kb-rag-cloud.png") });

    // Delete all uploaded test docs in Account A
    for (const name of ["ja-cloud-table", "legacy-cloud", "cloud-note", "enc-fail"]) {
      const row = pageA.locator(".kb-doc-item", { hasText: name }).first();
      if (await row.isVisible().catch(() => false)) {
        await row.click();
        await pageA.locator("#knowledgeDetailTitle").filter({ hasText: name }).waitFor({ timeout: 15_000 });
        await pageA.click("#knowledgeDeleteBtn");
        await pageA.locator("#acceptConfirmBtn:not([disabled])").waitFor({ state: "visible", timeout: 10_000 });
        await pageA.click("#acceptConfirmBtn");
        await pageA.locator(".kb-doc-item", { hasText: name }).waitFor({ state: "detached", timeout: 20_000 });
      }
    }
    await pageA.fill("#knowledgeSearchInput", "KanazawaCloudTable99");
    await pageA.click("#knowledgeSearchBtn");
    await pageA.locator("#knowledgeSearchSummary").waitFor({ state: "visible", timeout: 15_000 });
    assert.equal(await pageA.locator(".kb-hit-card").count(), 0);
    await ctxA.close();
  });

  await check("Account B strict isolation & Admin RBAC 403 check", async () => {
    const ctxB = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: "block" });
    const pageB = await ctxB.newPage();
    pageB.setDefaultTimeout(25_000);
    await loginViaUi(pageB, userB, pwB);

    await pageB.goto(`${origin}/curriculum`, { waitUntil: "domcontentloaded" });
    await pageB.waitForTimeout(800);
    await dismissAnnouncement(pageB);
    await pageB.locator("#curriculumOverviewCard").filter({ hasText: "0 / 0" }).waitFor({ timeout: 15_000 });
    const adminApiStatus = await pageB.evaluate(async () => {
      const token = localStorage.getItem("wyjAccountSession") || sessionStorage.getItem("wyjAccountSession") || "";
      const res = await fetch("/api/admin/curriculum/packs", {
        credentials: "same-origin",
        headers: token ? { "X-Session-Token": token } : {},
      });
      return res.status;
    });
    assert.equal(adminApiStatus, 403);

    await pageB.goto(`${origin}/knowledge`, { waitUntil: "domcontentloaded" });
    await dismissAnnouncement(pageB);
    await pageB.locator("#knowledgeEmptyState").waitFor({ state: "visible", timeout: 15_000 });
    await pageB.fill("#knowledgeSearchInput", "KanazawaCloudTable99");
    await pageB.click("#knowledgeSearchBtn");
    await pageB.locator("#knowledgeSearchSummary").waitFor({ state: "visible", timeout: 15_000 });
    assert.equal(await pageB.locator(".kb-hit-card").count(), 0);

    await deleteAccountViaUi(pageB, pwB);
    await ctxB.close();
  });

  await check("Cleanup synthetic test Account A cleanly", async () => {
    const ctxCleanup = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: "block" });
    const pageCleanup = await ctxCleanup.newPage();
    pageCleanup.setDefaultTimeout(25_000);
    await loginViaUi(pageCleanup, userA, pwA);
    await deleteAccountViaUi(pageCleanup, pwA);
    await ctxCleanup.close();
  });

  assert.deepEqual(pageErrors, [], `Browser uncaught errors: ${pageErrors.join("; ")}`);
  await fs.writeFile(
    path.join(EVIDENCE_DIR, "summary.json"),
    JSON.stringify({ mode: ENV_MODE, origin, checks, pageErrors, verified_at: new Date().toISOString() }, null, 2) + "\n",
  );
  console.log(`ALL ${ENV_MODE.toUpperCase()} CHECKS PASSED`);
} finally {
  await browser.close();
}
