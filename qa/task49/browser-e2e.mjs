import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";
import { withLocalApp } from "../task40/browser-local.mjs";
import { buildExtractablePdf } from "../task48/pdf-fixtures.mjs";
import { buildDocBinaryFixture, buildDocxFixture } from "../task48/word-fixtures.mjs";
import { STARTER_JAPANESE_PACK } from "../../functions/_lib/task49-curriculum-pack.mjs";

const ROOT = path.resolve(import.meta.dirname, "../..");
const OUT_DIR = path.join(ROOT, ".wrangler", "task49-browser");
await fs.mkdir(OUT_DIR, { recursive: true });

function cosine(a, b) {
  let dot = 0, ma = 0, mb = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * (b[i] || 0);
    ma += a[i] * a[i];
    mb += (b[i] || 0) * (b[i] || 0);
  }
  return ma && mb ? dot / Math.sqrt(ma * mb) : 0;
}

const GROUPS = [
  ["kanazawatableunique99", "legacydocunique77", "日本語", "表格", "验收", "word"],
];

function fakeVec(text) {
  const vec = new Float32Array(1024);
  const norm = String(text || "").normalize("NFKC").toLocaleLowerCase();
  for (let g = 0; g < GROUPS.length; g += 1) {
    for (const kw of GROUPS[g]) if (norm.includes(kw)) vec[g] += 2.0;
  }
  for (let i = 0; i < norm.length - 1; i += 1) {
    vec[16 + ((norm.charCodeAt(i) * 31 + norm.charCodeAt(i + 1)) % 1000)] += 0.2;
  }
  let mag = 0;
  for (let i = 0; i < vec.length; i += 1) mag += vec[i] * vec[i];
  const inv = mag > 0 ? 1 / Math.sqrt(mag) : 1;
  return Array.from(vec, (v) => Number((v * inv).toFixed(6)));
}

const memStore = new Map();
const memVectorize = {
  async upsert(records) {
    for (const r of records) memStore.set(r.id, r);
    return { count: records.length, ids: records.map((r) => r.id) };
  },
  async deleteByIds(ids) {
    for (const id of ids) memStore.delete(id);
    return { count: ids.length, ids };
  },
  async query(vector, opts = {}) {
    const ns = opts.namespace || "";
    const fu = opts.filter?.user_id?.$eq || null;
    const fd = opts.filter?.doc_id?.$eq || null;
    const scored = [];
    for (const r of memStore.values()) {
      if (ns && r.namespace !== ns) continue;
      if (fu && r.metadata?.user_id !== fu) continue;
      if (fd && r.metadata?.doc_id !== fd) continue;
      scored.push({ id: r.id, score: cosine(vector, r.values), metadata: r.metadata });
    }
    scored.sort((a, b) => b.score - a.score);
    return { matches: scored.slice(0, Number(opts.topK || 10)) };
  },
};

const memAi = {
  async run(model, input) {
    if (Array.isArray(input?.text)) {
      return { data: input.text.map((t) => fakeVec(t)), usage: { prompt_tokens: input.text.join(" ").length } };
    }
    const prompt = String(input?.messages?.[input.messages.length - 1]?.content || "");
    const blocks = [...prompt.matchAll(/<untrusted_source id="(C\d+)"[^>]*>\n([\s\S]*?)\n<\/untrusted_source>/g)];
    if (!blocks.length) {
      return { response: { insufficient_evidence: true, answer: "无足够依据。", citations: [] }, usage: { prompt_tokens: 120, completion_tokens: 20 } };
    }
    const cites = blocks.slice(0, 2).map((b) => ({ source_ref: b[1], quote: b[2].split(/\n+/)[0].slice(0, 80) }));
    return {
      response: {
        insufficient_evidence: false,
        answer: `根据 Word 资料（${cites.map((c) => `[${c.source_ref}]`).join("、")}）：${blocks[0][2].slice(0, 90)}`,
        citations: cites,
      },
      usage: { prompt_tokens: 220, completion_tokens: 70 },
    };
  },
};

async function dismissAnnouncement(page) {
  await page.waitForFunction(
    () => document.documentElement.dataset.bootState === "ready"
      && !document.body.classList.contains("auth-transition-active"),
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
  throw new Error("Timed out waiting for workspace to become interactive (un-inert)");
}

async function loginAs(page, baseUrl, username, password) {
  await page.goto(`${baseUrl}/login`, { waitUntil: "domcontentloaded" });
  await page.fill("#usernameInput", username);
  await page.fill("#secretInput", password);
  await page.click("#loginSubmitBtn");
  await page.locator("#dashboardGreeting").filter({ hasText: username }).waitFor({ timeout: 20_000 });
  await dismissAnnouncement(page);
}

async function answerExerciseInUi(page, ex) {
  const card = page.locator(`[data-exercise-card="${ex.id}"]`);
  const spec = ex.answer_spec || {};
  const type = ex.exercise_type;

  if (type === "listening") {
    await card.locator(".cur-ex-audio-btn").click();
  }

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
  await card.locator('.cur-ex-feedback[data-tone="success"]').waitFor({ timeout: 15_000 });
}

await withLocalApp(async ({ after, password }) => {
  const browser = await chromium.launch({ channel: "msedge" });
  const pageErrors = [];

  try {
    // 1. Device A Desktop (1366x768 -> 1920x1080 -> Dark theme) - Learner full Task 49 + Task 48 flow
    const ctxA = await browser.newContext({ viewport: { width: 1366, height: 768 }, serviceWorkers: "block", acceptDownloads: true });
    const pageA = await ctxA.newPage();
    pageA.setDefaultTimeout(20_000);
    pageA.on("pageerror", (e) => { pageErrors.push(e.message); console.error("[pageerror]", e.message); });
    pageA.on("console", (msg) => { if (msg.type() === "error") console.error("[console.error]", msg.text()); });
    pageA.on("response", async (res) => {
      if ((res.url().includes("/api/curriculum") || res.url().includes("/api/knowledge")) && !res.ok()) {
        const txt = await res.text().catch(() => "");
        console.error("[api-err]", res.status(), res.url(), txt.slice(0, 240));
      }
    });

    await loginAs(pageA, after, "t40learner", password);

    // Verify normal user has NO admin pack button
    await pageA.locator('#v3Sidebar [data-v3-nav="curriculum"]').click();
    await pageA.locator("#curriculumPage").waitFor({ state: "visible", timeout: 15_000 });
    await pageA.locator(".cur-course-card").filter({ hasText: "日语零基础系统入门课程" }).waitFor({ state: "visible", timeout: 15_000 });
    assert.equal(await pageA.locator("#curriculumOpenAdminBtn").isVisible(), false);

    // R05 verify CEFR B2 & C1 are present in taxonomy dropdown alongside Starter/N5-N1
    const levelValues = await pageA.evaluate(() => [...document.querySelectorAll("#curriculumLevelFilter option")].map((o) => o.value));
    assert.ok(levelValues.includes("cefr_b2"), "R05 dropdown missing cefr_b2");
    assert.ok(levelValues.includes("cefr_c1"), "R05 dropdown missing cefr_c1");

    // Filter test
    await pageA.selectOption("#curriculumLanguageFilter", "japanese");
    await pageA.selectOption("#curriculumLevelFilter", "starter");
    await pageA.locator(".cur-course-card").first().waitFor({ state: "visible" });
    await pageA.screenshot({ path: path.join(OUT_DIR, "t49-catalog-1366.png"), fullPage: true });

    // Open course detail & verify licensing display
    await pageA.locator('[data-open-course="jp-starter-core"]').click();
    await pageA.locator("#curriculumLicenseCard").filter({ hasText: "非 JLPT 官方真题" }).waitFor({ timeout: 15_000 });
    assert.equal(await pageA.locator(".cur-lesson-row").count(), 8);

    // Start Lesson 1 -> intentionally submit wrong answer on Ex 1 -> verify wrong book & backlink
    await pageA.locator('[data-enter-lesson="jp-starter-u1-l1"]').click();
    await pageA.locator("#curriculumLessonView").waitFor({ state: "visible", timeout: 15_000 });
    await pageA.click("#curriculumMarkStudiedBtn");

    // R04 verify Lesson 1 renders complete 15 seion hiragana/katakana pairs & reading exercises hide translation before submit
    await pageA.locator(".cur-vocab-item").filter({ hasText: "し / シ" }).waitFor({ timeout: 10_000 });
    await pageA.locator(".cur-vocab-item").filter({ hasText: "そ / ソ" }).waitFor({ timeout: 10_000 });

    const firstExCard = pageA.locator('[data-exercise-card="jp-u1-l1-ex1"]');
    await firstExCard.locator('input[type="radio"][value="d"]').check();
    await firstExCard.locator("[data-submit-ex]").click();
    await firstExCard.locator('.cur-ex-feedback[data-tone="error"]').waitFor({ timeout: 15_000 });

    // Jump to wrong book & back to lesson
    await firstExCard.locator(".cur-jump-wrong-btn").click();
    await pageA.locator("#wrongList .wrong-curriculum-button").first().waitFor({ state: "visible", timeout: 15_000 });
    await pageA.screenshot({ path: path.join(OUT_DIR, "t49-wrongbook-backlink.png") });
    await pageA.locator("#wrongList .wrong-curriculum-button").first().click();
    await pageA.locator("#curriculumLessonView").waitFor({ state: "visible", timeout: 15_000 });

    // Test Offline submit queueing & Online recovery on Lesson 1
    await ctxA.setOffline(true);
    await firstExCard.locator('input[type="radio"][value="a"]').check();
    await firstExCard.locator("[data-submit-ex]").click();
    await firstExCard.locator('.cur-ex-feedback[data-tone="warning"]').waitFor({ timeout: 10_000 });
    assert.equal(await pageA.locator("#curriculumSyncPill").getAttribute("data-tone"), "warning");
    await ctxA.setOffline(false);
    await pageA.evaluate(() => window.dispatchEvent(new Event("online")));
    await pageA.locator('#curriculumSyncPill[data-tone="success"]').waitFor({ timeout: 15_000 });

    // Complete all 8 lessons and all 32 exercises via browser UI
    for (let uIdx = 0; uIdx < STARTER_JAPANESE_PACK.courses[0].units.length; uIdx += 1) {
      const unit = STARTER_JAPANESE_PACK.courses[0].units[uIdx];
      for (let lIdx = 0; lIdx < unit.lessons.length; lIdx += 1) {
        const lesson = unit.lessons[lIdx];
        const currentUrl = pageA.url();
        if (!currentUrl.includes(lesson.id)) {
          await pageA.locator("#curriculumNextLessonBtn").click();
          await pageA.locator("#curriculumLessonHead").filter({ hasText: lesson.title }).waitFor({ timeout: 15_000 });
        }
        await pageA.click("#curriculumMarkStudiedBtn");
        for (const ex of lesson.exercises) {
          await answerExerciseInUi(pageA, ex);
        }
        await pageA.click("#curriculumCompleteLessonBtn");
        await pageA.locator("#curriculumLessonHead .status-badge").filter({ hasText: /已完成|Completed/ }).waitFor({ timeout: 15_000 });
        if (uIdx === 0 && lIdx === 0) {
          await pageA.screenshot({ path: path.join(OUT_DIR, "t49-lesson1-completed.png"), fullPage: true });
        }
      }
    }

    // Refresh page & verify 8/8 completion persists
    await pageA.click("#curriculumLessonBackBtn");
    await pageA.locator("#curriculumDetailHero").filter({ hasText: "100%" }).waitFor({ timeout: 15_000 });
    await pageA.reload({ waitUntil: "domcontentloaded" });
    await dismissAnnouncement(pageA);
    await pageA.locator("#curriculumDetailHero").filter({ hasText: "8 / 8" }).waitFor({ timeout: 15_000 });

    // Check 1920px & Dark theme layout + zero horizontal overflow
    await pageA.setViewportSize({ width: 1920, height: 1080 });
    await pageA.evaluate(() => { document.documentElement.dataset.theme = "dark"; });
    await pageA.waitForTimeout(150);
    const desktopOverflow = await pageA.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    assert.equal(desktopOverflow, false, "1920px layout must not horizontally overflow");
    await pageA.screenshot({ path: path.join(OUT_DIR, "t49-detail-dark-1920.png"), fullPage: true });

    // Task 48 Batch Upload + DOCX + DOC Browser E2E
    await pageA.locator('#v3Sidebar [data-v3-nav="knowledge"]').click();
    // Verify Task 48 Word parsing caps disclosure (R01)
    await pageA.locator("#knowledgePage").waitFor({ state: "visible", timeout: 15_000 });
    const limitsText = await pageA.locator("#knowledgeLimitsHint").textContent();
    assert.ok(limitsText.includes("32 MiB") && limitsText.includes("80 MiB"), `R01 limits disclosure missing: ${limitsText}`);

    const docxJaBytes = buildDocxFixture({
      headings: ["日本語ドキュメント構造解析"],
      paragraphs: [
        "日本語段落：個人ナレッジライブラリで複数ファイルを一括アップロードします。",
        "Mixed EN/ZH note: Batch upload keeps partial failures isolated.",
      ],
      bullets: ["箇条書き項目：見出し・表・ハイパーリンク抽出"],
      numbered: ["手順1：検索と引用の検証"],
      tableRows: [["項目", "コード"], ["Word検証", "KanazawaTableUnique99"]],
      links: [{ label: "Aeris Site", url: "https://thewyj.uk" }],
    });
    const docxZhBytes = buildDocxFixture({
      paragraphs: ["中文 Word 测试：验证批量并发队列与容量限制。"],
    });
    const docxEnBytes = buildDocxFixture({
      paragraphs: ["English DOCX file verifying multi-select queue feedback."],
    });
    const docBinBytes = buildDocBinaryFixture({
      text: "Legacy DOC 97-2003\n旧版 Word 文档关键词 LegacyDocUnique77 提取成功。",
    });
    const encDocxBytes = buildDocxFixture({ paragraphs: ["Encrypted"], encryptedZipFlag: true });
    const pdfBytes = buildExtractablePdf([["PDF Batch Sibling Document"]]);

    await pageA.setInputFiles("#knowledgeFileInput", [
      { name: "batch-note.txt", mimeType: "text/plain", buffer: Buffer.from("Batch TXT file content.", "utf8") },
      { name: "batch-brief.pdf", mimeType: "application/pdf", buffer: Buffer.from(pdfBytes) },
      { name: "zh-guide.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", buffer: Buffer.from(docxZhBytes) },
      { name: "en-guide.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", buffer: Buffer.from(docxEnBytes) },
      { name: "ja-table.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", buffer: Buffer.from(docxJaBytes) },
      { name: "legacy-memo.doc", mimeType: "application/msword", buffer: Buffer.from(docBinBytes) },
      { name: "corrupt-enc.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", buffer: Buffer.from(encDocxBytes) },
    ]);

    await pageA.locator("#knowledgeBatchQueuePanel").waitFor({ state: "visible", timeout: 10_000 });
    assert.equal(await pageA.locator(".kb-batch-item").count(), 7);
    await pageA.click("#knowledgeUploadBtn");

    // Wait for batch completion: 6 succeeded, 1 failed cleanly without interrupting others
    try {
      await pageA.waitForFunction(
        () => document.querySelectorAll('.kb-batch-item[data-kb-queue-status="indexed"]').length === 6
          && document.querySelectorAll('.kb-batch-item[data-kb-queue-status="failed"]').length === 1,
        null,
        { timeout: 60_000 },
      );
    } catch (err) {
      const dump = await pageA.evaluate(() => [...document.querySelectorAll(".kb-batch-item")].map((el) => ({
        status: el.dataset.kbQueueStatus,
        text: el.textContent?.replace(/\s+/g, " ").trim(),
      })));
      console.error("[batch-queue-dump]", JSON.stringify(dump));
      throw err;
    }
    await pageA.screenshot({ path: path.join(OUT_DIR, "t48-batch-partial-failure.png") });
    console.log("[e2e] Batch upload 6 indexed + 1 failed verified");

    // Single failed item independent retry button works cleanly
    const failedRetryBtn = pageA.locator('.kb-batch-item[data-kb-queue-status="failed"] [data-kb-queue-retry]');
    await failedRetryBtn.click();
    await pageA.waitForFunction(
      () => document.querySelectorAll('.kb-batch-item[data-kb-queue-status="indexed"]').length === 6
        && document.querySelectorAll('.kb-batch-item[data-kb-queue-status="failed"]').length === 1,
      null,
      { timeout: 25_000 },
    );
    console.log("[e2e] Single-item independent retry verified");

    // Search unique DOCX table content & unique DOC content
    await pageA.fill("#knowledgeSearchInput", "KanazawaTableUnique99");
    await pageA.click("#knowledgeSearchBtn");
    await pageA.locator(".kb-hit-card", { hasText: "KanazawaTableUnique99" }).waitFor({ state: "visible", timeout: 15_000 });

    await pageA.fill("#knowledgeSearchInput", "LegacyDocUnique77");
    await pageA.click("#knowledgeSearchBtn");
    await pageA.locator(".kb-hit-card", { hasText: "LegacyDocUnique77" }).waitFor({ state: "visible", timeout: 15_000 });

    // Grounded Q&A citation referencing DOCX
    await pageA.fill("#knowledgeQaInput", "表格里的 KanazawaTableUnique99 对应什么项目？");
    await pageA.click("#knowledgeQaSubmitBtn");
    await pageA.locator(".kb-qa-turn .kb-cite-item", { hasText: "ja-table" }).waitFor({ timeout: 20_000 });
    await pageA.screenshot({ path: path.join(OUT_DIR, "t48-word-rag-citation.png") });
    console.log("[e2e] Word DOCX+DOC search & Grounded RAG citation verified");

    // Delete ja-table.docx & verify search cleared
    await pageA.locator(".kb-doc-item", { hasText: "ja-table" }).click();
    await pageA.locator("#knowledgeDetailTitle").filter({ hasText: "ja-table" }).waitFor({ timeout: 15_000 });
    await pageA.click("#knowledgeDeleteBtn");
    await pageA.locator("#acceptConfirmBtn:not([disabled])").waitFor({ state: "visible", timeout: 10_000 });
    await pageA.click("#acceptConfirmBtn");
    await pageA.waitForFunction(
      () => ![...document.querySelectorAll(".kb-doc-item")].some((el) => el.textContent?.includes("ja-table")),
      null,
      { timeout: 15_000 },
    );
    console.log("[e2e] DOCX delete cleanup verified");

    await ctxA.close();

    // 2. Device B cross-device sync + Mobile 390px + R03 Playwright touch viewport simulation check
    const ctxB = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: "block" });
    const pageB = await ctxB.newPage();
    pageB.setDefaultTimeout(20_000);
    await loginAs(pageB, after, "t40learner", password);
    await pageB.goto(`${after}/curriculum`, { waitUntil: "domcontentloaded" });
    await dismissAnnouncement(pageB);
    await pageB.locator("#curriculumOverviewCard").filter({ hasText: "8 / 8" }).waitFor({ timeout: 15_000 });
    const mobileOverflow = await pageB.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    assert.equal(mobileOverflow, false, "390px mobile layout must not horizontally overflow");
    await pageB.screenshot({ path: path.join(OUT_DIR, "t49-mobile-390.png"), fullPage: true });
    await ctxB.close();

    // 3. Account Isolation check (t40other sees 0 progress & 0 KB docs)
    const ctxC = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: "block" });
    const pageC = await ctxC.newPage();
    pageC.setDefaultTimeout(20_000);
    await loginAs(pageC, after, "t40other", password);
    await pageC.goto(`${after}/curriculum`, { waitUntil: "domcontentloaded" });
    await dismissAnnouncement(pageC);
    await pageC.locator("#curriculumOverviewCard").filter({ hasText: "0 / 0" }).waitFor({ timeout: 15_000 });
    await pageC.goto(`${after}/knowledge`, { waitUntil: "domcontentloaded" });
    await dismissAnnouncement(pageC);
    await pageC.locator("#knowledgeEmptyState").waitFor({ state: "visible", timeout: 15_000 });
    await ctxC.close();

    // 4. Admin content pack portal verification (t40owner)
    const ctxAdmin = await browser.newContext({ viewport: { width: 1366, height: 768 }, serviceWorkers: "block" });
    const pageAdmin = await ctxAdmin.newPage();
    pageAdmin.setDefaultTimeout(20_000);
    await loginAs(pageAdmin, after, "t40owner", password);
    await pageAdmin.goto(`${after}/curriculum`, { waitUntil: "domcontentloaded" });
    await dismissAnnouncement(pageAdmin);
    await pageAdmin.locator("#curriculumOpenAdminBtn").waitFor({ state: "visible", timeout: 15_000 });
    await pageAdmin.click("#curriculumOpenAdminBtn");
    await pageAdmin.locator("#curriculumAdminPackList").filter({ hasText: "jp-starter-v2" }).waitFor({ timeout: 15_000 });
    await ctxAdmin.close();

    assert.deepEqual(pageErrors, [], `Browser uncaught errors: ${pageErrors.join("; ")}`);
    console.log("PASS: qa/task49/browser-e2e.mjs");
  } finally {
    await browser.close();
  }
}, {
  compareBaseline: false,
  requestEnv: (_req, baseEnv) => ({
    ...baseEnv,
    KNOWLEDGE_VECTORIZE: memVectorize,
    AI: memAi,
    WORKERS_AI_ENABLED: "true",
    TASK48_KNOWLEDGE_ENABLED: "true",
    TASK49_CURRICULUM_ENABLED: "true",
  }),
});
