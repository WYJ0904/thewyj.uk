// From the checkout root: node qa/task40/browser.mjs
// Stage the unmodified baseline in .wrangler/task40/baseline before editing the application.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";
import { runDir, withLocalApp } from "./browser-local.mjs";
import { captureTiming, observeStudy } from "./browser-measure.mjs";

const evidence = path.join(runDir, "evidence");
await mkdir(evidence, { recursive: true });
const output = await mkdtemp(path.join(evidence, "run-"));
console.log("Evidence", output);
const dropReceipt = process.argv.includes("--lose-ack");
const interruptSave = process.argv.includes("--interrupt-save") || dropReceipt;
const report = {
  disconnectAt: interruptSave ? "first D1 observation" : "D1 observation and browser acknowledgement",
  scope: "Local Chrome, synthetic accounts, in-memory D1 and R2, no remote speech provider or physical device",
  timing: "Trusted click dispatch to visible DOM and two rAF callbacks. Harness includes Playwright waits. Network from Resource Timing, no artificial latency.",
  timings: { before: [], after: [] }, runs: {}, checks: [], views: [], errors: [], http: [], failedRequests: [],
};
const phone = { width: 390, height: 844 };
const twoFrames = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
// Screenshot preparation runs outside the timed interactions. Let native transitions finish naturally.
async function settleStudy(page) {
  await page.waitForFunction(() => {
    const panel = document.querySelector("#studyView");
    if (!panel?.getClientRects().length) return true;
    for (let el = panel; el; el = el.parentElement) {
      if (Number(getComputedStyle(el).opacity) < 1) return false;
    }
    return !document.getAnimations().some(animation => {
      const target = animation.effect?.target;
      return target && (target.contains(panel) || panel.contains(target))
        && Number.isFinite(animation.effect.getTiming().iterations) && animation.playState === "running";
    });
  });
  await twoFrames(page);
}
async function screenshot(page, name) {
  await settleStudy(page);
  await page.screenshot({ path: path.join(output, name + ".png") });
}
const txt = (page, selector) => page.locator(selector).innerText();
const center = async (page, selector) => {
  await page.locator(selector).evaluate(x => x.scrollIntoView({ block: "center", behavior: "instant" }));
  await twoFrames(page);
};
const tap = (p, selector) => p.locator(selector).tap();
const TODAY = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Hong_Kong" }).format(new Date());

async function signIn(page, origin, name, password, language = "english") {
  await page.goto(origin + "/login", { waitUntil: "domcontentloaded" });
  await page.fill("#usernameInput", name);
  await page.fill("#secretInput", password);
  await page.click("#loginSubmitBtn");
  await page.waitForFunction(user => document.querySelector("#accountBadge")?.textContent.includes(user), name);
  await page.goto(origin + "/language/" + language, { waitUntil: "domcontentloaded" });
  await page.locator("#studyViewTab").waitFor();
  for (const selector of ["#siteMessageCloseBtn", "#dismissVersionNoticeBtn"]) {
    if (await page.locator(selector).isVisible()) await page.click(selector);
  }
  await page.evaluate(() => document.fonts.ready);
}

async function readRecords(db, name) {
  const { results } = await db.prepare(`SELECT data_type, record_id, payload_json
    FROM task11_learning_sync_records WHERE user_id = ?1 AND deleted = 0
    AND (data_type='test_history' OR record_id='v1|config|c3R1ZHktcGxhbm5lcg')`).bind(name).all();
  const plan = results.find(row => row.data_type === "learning_config");
  return {
    plans: plan ? JSON.parse(plan.payload_json).entries : [],
    rounds: results.filter(row => row.data_type === "test_history").map(row => JSON.parse(row.payload_json)),
  };
}

async function waitForD1(db, name, matches) {
  const start = performance.now();
  let records;
  while (performance.now() - start < 15000) {
    records = await readRecords(db, name);
    if (matches(records)) return records;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  assert.fail(`D1 did not converge for ${name}: ${JSON.stringify(records)}`);
}

async function finishRound(page, timing, correct) {
  await page.fill("#answerInput", correct ? "apple" : "banana");
  await tap(page, "#submitBtn");
  await page.locator("#nextNowBtn:enabled").waitFor();
  await captureTiming(page, timing, "completion", () => tap(page, "#nextNowBtn"));
  assert.equal(await txt(page, "#roundTotalCount"), "1");
  assert.equal(await txt(page, "#roundCorrectCount"), correct ? "1" : "0");
  await tap(page, "#roundSetupBtn");
  await page.locator("#roundSummaryModal").waitFor({ state: "hidden" });
  await tap(page, "#studyViewTab");
}

async function configure(page, timing, goal, reminder, time) {
  await captureTiming(page, timing, "edit", () => tap(page, "#planEdit"));
  await page.fill("#planGoal", String(goal));
  await page.fill("#planReview", "1");
  await page.fill("#planWeekly", "2");
  await page.selectOption("#planReminder", reminder);
  if (time) await page.fill("#planTime", time);
  if (reminder === "goal") {
    assert.equal(await page.inputValue("#planZone"), "Asia/Hong_Kong");
    const tomorrow = (new Date(TODAY).getUTCDay() % 7) + 1;
    await page.locator('#planDays input[value="' + tomorrow + '"]').uncheck();
    await center(page, "#planReminder");
    await screenshot(page, "reminder");
  }
  await captureTiming(page, timing, "save", () => tap(page, "#planSave"));
  assert.equal(await page.inputValue("#studyGoalInput"), String(goal));
}

async function exercise(page, app, phase) {
  const before = phase === "before";
  const user = before ? "t40base" : "t40learner";
  const timing = report.timings[phase];
  await signIn(page, app[phase], user, app.password);
  await captureTiming(page, timing, "study", () => tap(page, "#studyViewTab"));
  assert.equal(await txt(page, "#studyTotalRounds"), "0");
  await screenshot(page, phase + "-empty");
  await page.fill("#studyGoalInput", "2");
  await page.locator("#studyGoalInput").blur();
  await page.waitForFunction(() => /0\s*\/\s*2\b/.test(document.querySelector("#studyGoalProgress").textContent));
  if (!before) await waitForD1(app.db, user, r => r.plans.some(x => x.goal === 2));
  await tap(page, before ? "#setupViewTab" : "#planContinue");
  await page.selectOption("#practiceModeSelect", "dictation");
  await page.fill("#wordInput", "apple");
  await captureTiming(page, timing, "start", () => tap(page, "#startBtn"));
  const [ack] = await Promise.all([
    page.waitForResponse(res => new URL(res.url()).pathname === "/api/learning/sync"
      && res.request().postDataJSON()?.changes?.some(x => x.data_type === "test_history")),
    finishRound(page, timing, false),
  ]);
  assert.equal(ack.status(), 200);
  await ack.finished();
  assert.match(await txt(page, "#studyGoalProgress"), /1\s*\/\s*2\b/);
  assert.equal(await txt(page, "#studyTotalWords"), "1");
  await waitForD1(app.db, user, r => r.rounds.length === 1 && r.rounds[0].wrong === 1);
  await screenshot(page, phase + "-one-answer");
  report.runs[phase] = await page.evaluate(() => window.studyQA.read());
  const completion = timing.find(x => x.name === "completion");
  const network = report.runs[phase].network;
  const request = ack.request().timing();
  const timeOrigin = await page.evaluate(() => performance.timeOrigin);
  assert.ok(request.responseEnd > 0);
  report.runs[phase].sync = {
    fromCompletionMs: request.startTime - timeOrigin + request.responseEnd - completion.start,
    requestMs: request.responseEnd,
    apiCount: network.length,
    learningCount: network.filter(x => x.path.startsWith("/api/learning/")).length,
  };
  if (before) return;

  assert.match(await txt(page, "#planStreak"), /1/);
  assert.equal(await page.locator("#planStartReview").isEnabled(), true);
  report.checks.push("automatic_normal_round_and_streak");
  app.planReceipt.dropNext = dropReceipt;
  await configure(page, timing, 2, "goal", "19:20");
  const saved = await waitForD1(app.db, user, r => r.plans.some(x => x.reminder === "goal"));
  const [plan] = saved.plans;
  assert.deepEqual([plan.goal, plan.review, plan.weekly, plan.time, plan.language], [2, 1, 2, "19:20", "english"]);
  assert.ok(plan.days.includes(new Date(TODAY).getUTCDay() || 7));
  assert.equal(plan.days.length, 6);
  if (!interruptSave) await page.waitForFunction(() => /已同步|已合并/.test(document.querySelector("#planStatus").textContent));
  report.checks.push("create_daily_weekly_reminder");
  report.statusAtDisconnect = await txt(page, "#planStatus");
  await page.context().setOffline(true);
  await page.waitForFunction(() => !navigator.onLine);
  await captureTiming(page, timing, "review", () => tap(page, "#planStartReview"));
  await finishRound(page, timing, true);
  assert.equal(await txt(page, "#studyTotalRounds"), "2");
  assert.match(await txt(page, "#studyGoalProgress"), /2\s*\/\s*2\b/);
  assert.match(await txt(page, "#planToday"), /已达标/);
  await center(page, "#planToday");
  await screenshot(page, "offline-goal-reached");
  await configure(page, timing, 3, "due", "20:15");
  await page.waitForFunction(() => /离线|等待同步|待同步|本机/.test(document.querySelector("#planStatus").textContent));
  const offline = await readRecords(app.db, user);
  if (dropReceipt) {
    assert.equal(app.planReceipt.lost, 1, "Expected exactly one server-committed response loss");
    report.checks.push("committed_response_dropped");
  }
  assert.equal(offline.rounds.length, 1);
  assert.equal(offline.plans[0].goal, 2);
  await center(page, "#planStatus");
  await screenshot(page, "offline-change");
  const reconnect = await page.evaluate(() => performance.now());
  await page.context().setOffline(false);
  await page.waitForFunction(() => navigator.onLine);
  const restored = await waitForD1(app.db, user, r => r.rounds.length === 2 && r.plans.some(x => x.goal === 3));
  assert.deepEqual(restored.rounds.map(x => x.mode).sort(), ["normal", "review-history"]);
  assert.equal(new Set(restored.rounds.map(r => r.id)).size, 2);
  assert.deepEqual([restored.plans[0].reminder, restored.plans[0].time], ["due", "20:15"]);
  await page.waitForFunction(() => /已同步|已合并/.test(document.querySelector("#planStatus").textContent));
  report.recovery = { reconnect, confirmedAt: await page.evaluate(() => performance.now()), status: await txt(page, "#planStatus") };
  report.checks.push("offline_review_and_plan_edit", "reconnect_d1_two_distinct_rounds");
  await configure(page, timing, 2, "off");
  await waitForD1(app.db, user, r => r.plans[0]?.reminder === "off" && r.plans[0].goal === 2);
  await tap(page, "#planSync");
  await page.waitForFunction(() => /已同步|已合并/.test(document.querySelector("#planStatus").textContent));
  assert.equal((await readRecords(app.db, user)).rounds.length, 2);
  report.checks.push("reminder_off_and_resync_no_duplicate");
  await center(page, "#planToday");
  await screenshot(page, "completed-today");
  await center(page, "#planCalendar");
  const month = await txt(page, "#planMonth");
  await captureTiming(page, timing, "month", () => tap(page, "#planMonthPrev"));
  assert.notEqual(await txt(page, "#planMonth"), month);
  const day = await page.locator("#planCalendar button[data-day]:enabled").nth(3).getAttribute("data-day");
  await captureTiming(page, timing, "date", () => tap(page, `#planCalendar button[data-day="${day}"]`));
  await center(page, "#planDetails");
  await screenshot(page, "selected-day");
  await tap(page, "#planMonthNext");
  assert.equal(await txt(page, "#planMonth"), month);
  await tap(page, "#planGoToday");
  assert.match(await txt(page, "#planDetails"), /已达标/);
  await center(page, "#planDetails");
  await screenshot(page, "today-detail");
  await tap(page, "#planYearToggle");
  await twoFrames(page);
  assert.equal(await page.locator("#planCalendar [data-month]").count(), 12);
  await center(page, "#planCalendar");
  await screenshot(page, "year");
  await tap(page, "#planYearToggle");
  await page.locator("#planCalendar [data-day]").first().waitFor();
  report.checks.push("calendar_month_date_today_year");
  report.runs.afterFull = await page.evaluate(() => window.studyQA.read());
}

async function layout(page, widths, touch) {
  for (const [width, height] of widths) {
    await page.setViewportSize({ width, height });
    for (const theme of ["light", "dark"]) {
      const reduced = theme === "dark" && [320, 1280].includes(width);
      await page.emulateMedia({ colorScheme: theme, reducedMotion: reduced ? "reduce" : "no-preference" });
      await page.waitForFunction(t => document.documentElement.dataset.theme === t && !document.documentElement.dataset.themeSwitching, theme);
      await center(page, ".plan-header");
      const label = `${width}x${height}-${theme}`;
      await screenshot(page, label + "-top");
      const click = selector => touch ? tap(page, selector) : page.click(selector);
      await click("#planEdit");
      await page.locator("#planGoal").focus();
      if (width === 320 && theme === "light") {
        // A reduced visual area is a layout stress test only. No Android IME or physical phone is attached.
        await page.setViewportSize({ width, height: 340 });
        await page.fill("#planGoal", "7");
        await center(page, "#planGoal");
        assert.ok(await page.locator("#planGoal").evaluate(el => {
          const r = el.getBoundingClientRect();
          return document.activeElement === el && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === el;
        }));
        await screenshot(page, "focused-short-320");
        await page.setViewportSize({ width, height });
      }
      await page.selectOption("#planReminder", "due");
      await center(page, "#planTime");
      const form = await page.locator("#planForm").evaluate(el => ({
        overflow: el.scrollWidth - el.clientWidth,
        fields: [...el.querySelectorAll("input,select,button")].filter(x => x.getClientRects().length)
          .every(x => x.getBoundingClientRect().right <= innerWidth + 1 && x.getBoundingClientRect().left >= -1),
      }));
      if ([320, 390, 1280].includes(width)) await screenshot(page, label + "-form");
      await click("#planClose");
      assert.equal(await page.inputValue("#studyGoalInput"), "2", "Discarding a draft leaves the saved goal unchanged");
      await center(page, "#planCalendar");
      const selected = `#planCalendar [data-day="${TODAY}"]`;
      await click("#planMonthPrev");
      await click("#planGoToday");
      await click(selected);
      await center(page, "#planCalendar");
      await settleStudy(page);
      assert.equal(await page.locator(selected).getAttribute("aria-pressed"), "true");
      const view = await page.evaluate(() => {
        const grid = document.querySelector("#planCalendar");
        const tabs = document.querySelector("#workspace > .tabs");
        const cells = [...grid.querySelectorAll("button[data-day]")];
        const rects = cells.map(x => x.getBoundingClientRect());
        const buttons = [...document.querySelectorAll(".plan-columns button,.plan-header button")];
        return {
          viewport: innerWidth, pageOverflow: document.documentElement.scrollWidth - innerWidth,
          tabsOverflow: tabs.scrollWidth - tabs.clientWidth, gridOverflow: grid.scrollWidth - grid.clientWidth, cells: cells.length,
          dayMinWidth: Math.min(...rects.map(r => r.width)), dayMinHeight: Math.min(...rects.map(r => r.height)),
          labeled: cells.every(x => x.getAttribute("aria-label")?.includes(x.dataset.day)),
          clips: buttons.filter(b => b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1)
            .map(b => b.id || b.dataset.day),
          reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
          transitions: window.studyQA.dateAnimations.at(-1),
        };
      });
      await screenshot(page, label + "-calendar");
      // Real wheel input must be able to get from the calendar to the history actions.
      await page.mouse.move(Math.round(width / 2), Math.round(height / 2));
      await page.mouse.wheel(0, 5000);
      await page.waitForFunction(() => {
        const button = document.querySelector("#exportStudyBtn");
        const r = button.getBoundingClientRect();
        return r.top >= 0 && r.bottom <= innerHeight && button.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      });
      await screenshot(page, label + "-end");
      report.views.push({ width, height, theme, touch, form, ...view });
      console.log("Viewport", label, view.dayMinWidth, view.dayMinHeight, view.clips);
      assert.equal(view.viewport, width);
      assert.ok(form.fields && form.overflow <= 1 && view.pageOverflow <= 1 && view.gridOverflow <= 1 && view.tabsOverflow <= 1, label + " overflow");
      assert.ok(view.cells >= 28 && view.cells <= 31 && view.labeled, label + " calendar");
      assert.ok(view.dayMinWidth >= 24 && view.dayMinHeight >= 24, label + " date hit area");
      assert.deepEqual(view.clips, [], label + " clipped buttons");
      assert.equal(view.reduced, reduced);
      if (reduced) assert.deepEqual(view.transitions, [], "Reduced motion should not animate details");
      else assert.ok(view.transitions.some(duration => duration > 0), "Date change should animate when allowed");
    }
  }
}

async function peerCheck(page, app) {
  await signIn(page, app.after, "t40learner", app.password);
  await page.click("#studyViewTab");
  await page.waitForFunction(() => document.getElementById("studyGoalInput").value === "2"
    && document.getElementById("studyTotalRounds").textContent === "2");
  assert.match(await txt(page, "#planDate"), new RegExp(TODAY));
  assert.match(await txt(page, "#planToday"), /达标/);
  assert.match(await txt(page, "#planDetails"), /普通练习 1 题，错题复习 1 题/);
  assert.match(await txt(page, "#planWeeklySummary"), /已达周目标/);
  report.checks.push("independent_session_same_account_different_device_zone");
  await layout(page, [[1024, 768], [1280, 620], [1440, 900], [1920, 1080], [2560, 1440]], false);
  await page.locator("#planCalendar [aria-current=date]").focus();
  await page.keyboard.press("ArrowLeft");
  await page.waitForFunction(() => document.activeElement.matches("#planCalendar [aria-pressed=true]:not([aria-current])"));
  await page.click("#planGoToday");
  await page.click("#backProjectBtn");
  await page.click('#projectPicker [data-project="japanese"]');
  await page.click("#studyViewTab");
  await page.waitForFunction(() => document.querySelector("#planDate")?.textContent.includes("日语"));
  assert.equal(await page.inputValue("#studyGoalInput"), "");
  await page.fill("#studyGoalInput", "8");
  await page.locator("#studyGoalInput").blur();
  const both = await waitForD1(app.db, "t40learner", r => r.plans.some(x => x.language === "japanese" && x.goal === 8));
  assert.ok(both.plans.some(x => x.language === "english" && x.goal === 2));
  await screenshot(page, "japanese");
  await page.click("#planEdit");
  await page.click("#planCancel");
  const cancelled = await waitForD1(app.db, "t40learner", r => r.plans.some(x => x.language === "japanese" && x.goal === 0));
  assert.equal(cancelled.rounds.length, 2);
  await page.goto(app.after + "/language/japanese", { waitUntil: "domcontentloaded" });
  await page.click("#studyViewTab");
  assert.match(await txt(page, "#planDate"), /日语/);
  report.checks.push("arrow_navigation", "separate_japanese_goal_and_cancel_preserving_english_history");
  await page.click("#accountMenu > summary");
  await page.click("#logoutBtn");
  await page.locator("#usernameInput").waitFor();
  await signIn(page, app.after, "t40other", app.password);
  await page.click("#studyViewTab");
  await page.waitForFunction(() => /已同步/.test(document.querySelector("#planStatus").textContent));
  assert.equal(await page.inputValue("#studyGoalInput"), "");
  assert.equal(await txt(page, "#studyTotalWords"), "0");
  assert.equal(await txt(page, "#planToday"), "未设目标");
  assert.deepEqual(await readRecords(app.db, "t40other"), { plans: [], rounds: [] });
  report.checks.push("logout_and_account_switch");

  // Legacy mistakes have no prior review date. Import via the original UI to get a genuinely due item.
  await page.click("#wrongViewTab");
  await page.click("#historyWrongTab");
  const item = { apple: { language: "english", word: "apple", wrong_count: 1,
    question_type: "dictation", grading_mode: "normal", correct_answer: "apple" } };
  await page.setInputFiles("#wrongDataFileInput", {
    name: "synthetic-mistake.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(item)),
  });
  await page.locator("#wrongList .wrong-item").waitFor();
  await page.click("#studyViewTab");
  await page.waitForFunction(() => /到期.*1/.test(document.getElementById("planStartReview").textContent));
  assert.equal(await txt(page, "#studyTotalWords"), "0", "Importing a mistake does not constitute learning");
  await screenshot(page, "due-review");
  await page.click("#planStartReview");
  await page.fill("#answerInput", "apple");
  await page.click("#submitBtn");
  await page.click("#nextNowBtn");
  await page.click("#roundSetupBtn");
  await page.click("#studyViewTab");
  const other = await waitForD1(app.db, "t40other", r => r.rounds.length === 1);
  assert.deepEqual([other.rounds[0].correct, other.rounds[0].mode], [1, "review-history"]);
  assert.equal((await readRecords(app.db, "t40learner")).rounds.length, 2);
  report.checks.push("legacy_due_item_actual_review_without_import_credit");
}

async function run(app) {
  const executablePath = [process.env.CHROME_PATH, process.env.WYJ_CHROME_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "/usr/bin/google-chrome", "/usr/bin/chromium"]
    .find(x => x && existsSync(x));
  const browser = await chromium.launch({ executablePath, headless: true });
  report.chrome = browser.version();
  report.serverErrors = app.errors;
  report.planReceipt = app.planReceipt;
  try {
    for (const phase of ["before", "after", "peer"]) {
      const desktop = phase === "peer";
      const viewport = desktop ? { width: 1280, height: 760 } : phone;
      const context = await browser.newContext({
        viewport, locale: "zh-CN", timezoneId: desktop ? "America/Los_Angeles" : "Asia/Hong_Kong",
        isMobile: !desktop, hasTouch: !desktop, colorScheme: "light",
        recordVideo: { dir: output, size: viewport },
      });
      const page = await context.newPage();
      const video = page.video();
      page.setDefaultTimeout(12000);
      await page.addInitScript(observeStudy);
      page.on("pageerror", e => report.errors.push({ phase, text: e.message, stack: e.stack }));
      page.on("requestfailed", r => {
        const route = new URL(r.url()).pathname;
        if (route.startsWith("/api/")) report.failedRequests.push({ phase, route, type: r.failure()?.errorText });
      });
      page.on("response", r => {
        if (r.status() >= 400) report.http.push({ phase, path: new URL(r.url()).pathname, status: r.status() });
      });
      try {
        console.log("Start", phase);
        if (desktop) await peerCheck(page, app);
        else {
          await exercise(page, app, phase);
          if (phase === "after") {
            await layout(page, [[320, 568], [360, 640], [390, 844], [412, 915], [768, 1024]], true);
          }
        }
      } catch (e) {
        await page.screenshot({ path: path.join(output, phase + "-failure.png") });
        report.failure = {
          phase, message: e.message, path: new URL(page.url()).pathname,
          visible: await page.locator("body").innerText(),
          observations: await page.evaluate(() => window.studyQA?.read()),
          startup: await page.evaluate(() => {
            const { bootState, workspaceMount, sessionVerification, interfacePolicy } = document.documentElement.dataset;
            return { bootState, workspaceMount, sessionVerification, interfacePolicy };
          }),
          screens: await page.evaluate(() => ["projectApp", "workspace", "languagePanel", "projectPicker", "authPanel", "studyView"]
            .map(id => {
              const node = document.getElementById(id);
              return { id, className: node?.className, visible: Boolean(node?.getClientRects().length) };
            })),
        };
        throw e;
      } finally {
        await context.close();
        if (video) {
          await video.saveAs(path.join(output, phase + ".webm"));
          await video.delete();
        }
      }
    }
    assert.equal(report.views.length, 20);
    assert.deepEqual(report.serverErrors, []);
    assert.deepEqual(report.errors, []);
    assert.deepEqual(report.http.filter(x => x.path.startsWith("/api/learning/")), []);
    report.passed = true;
  } finally {
    await browser.close();
  }
}

try {
  await withLocalApp(run);
} finally {
  await writeFile(path.join(output, "results.json"), JSON.stringify(report, null, 2));
}
