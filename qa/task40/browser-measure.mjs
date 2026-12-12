// Install before navigation. All page timings use one performance clock and trusted user input.
// Two rAF callbacks bracket a rendering opportunity, not a hardware presentation timestamp.
export function observeStudy() {
  const marks = [];
  const shifts = [];
  const tasks = [];
  const dateAnimations = [];
  performance.setResourceTimingBufferSize(2000);
  new PerformanceObserver(list => {
    for (const x of list.getEntries()) shifts.push({ time: x.startTime, score: x.value, recent: x.hadRecentInput });
  }).observe({ type: "layout-shift", buffered: true });
  new PerformanceObserver(list => {
    for (const x of list.getEntries()) tasks.push({ time: x.startTime, duration: x.duration });
  }).observe({ type: "longtask", buffered: true });
  const sample = (name, event, targets, changed = false) => {
    const start = performance.now();
    const observed = { name, start, inputDispatchMs: start - event.timeStamp, expected: targets.length, targets: {} };
    marks.push(observed);
    const read = selector => {
      const element = document.querySelector(selector);
      return element?.getClientRects().length && getComputedStyle(element).visibility !== "hidden"
        ? element.textContent.trim() : null;
    };
    const prior = changed ? targets.map(read) : [];
    function check() {
      targets.forEach((selector, index) => {
        if (observed.targets[selector]) return;
        const value = read(selector);
        if (value == null || (changed && value === prior[index])) return;
        const metric = observed.targets[selector] = { domMs: performance.now() - start };
        requestAnimationFrame(() => requestAnimationFrame(() => { metric.twoRafMs = performance.now() - start; }));
      });
      if (Object.keys(observed.targets).length === targets.length) observer.disconnect();
    }
    const observer = new MutationObserver(check);
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
    requestAnimationFrame(check);
  };
  document.addEventListener("click", event => {
    if (!event.isTrusted) return;
    const button = event.target.closest("button");
    if (button?.id === "studyViewTab") {
      const targets = ["#studyView.active", "#studyGoalProgress"];
      if (document.getElementById("planTasks")) targets.push("#planTasks", "#planCalendar [data-day]");
      sample("study", event, targets);
    }
    if (button?.id === "nextNowBtn") sample("completion", event, ["#roundSummaryModal:not(.hidden)"]);
    if (button?.id === "startBtn") sample("start", event, ["#quizView.active"]);
    if (button?.id === "planEdit") sample("edit", event, ["#planForm:not([hidden])"]);
    if (button?.id === "planSave") sample("save", event, ["#planForm[hidden] + .plan-columns"]);
    if (button?.id === "planMonthPrev") sample("month", event, ["#planMonth", "#planCalendar"], true);
    if (button?.matches('#planCalendar [data-day][aria-pressed="false"]')) sample("date", event, ["#planDetails"], true);
    if (button?.id === "planStartReview") sample("review", event, ["#quizView.active"]);
  }, true);
  // The planner has already handled the click when it bubbles to document.
  // Sample here, before Playwright waits for the calendar to settle for a screenshot.
  document.addEventListener("click", event => {
    if (!event.isTrusted || !event.target.closest("#planCalendar [data-day]")) return;
    dateAnimations.push(document.getElementById("planDetails").getAnimations().map(a => a.effect.getTiming().duration));
  });
  window.studyQA = { marks, dateAnimations, read: () => ({
    marks, shifts, tasks, dateAnimations,
    network: performance.getEntriesByType("resource").filter(x => x.name.includes("/api/")).map(x => ({
      path: new URL(x.name).pathname, start: x.startTime, duration: x.duration, status: x.responseStatus,
    })),
  }) };
}

export async function captureTiming(page, report, name, action) {
  const from = await page.evaluate(() => window.studyQA.marks.length);
  const clock = performance.now();
  await action();
  await page.waitForFunction(({ from, name }) => {
    const mark = window.studyQA.marks.slice(from).find(x => x.name === name);
    if (!mark) return false;
    const targets = Object.values(mark.targets);
    return targets.length === mark.expected && targets.every(x => x.twoRafMs != null);
  }, { from, name });
  const harnessMs = performance.now() - clock;
  const mark = await page.evaluate(({ from, name }) => window.studyQA.marks.slice(from).find(x => x.name === name), { from, name });
  report.push({ ...mark, harnessMs });
}
