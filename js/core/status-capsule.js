import { t } from "./i18n.js?release=20261219-aeris-task58-workspaces-r3";
import { MOTION, captureFlipSnapshot, playFlipSnapshot, createMotionScope } from "./motion.js?release=20261219-aeris-task58-workspaces-r3";

// Fixed slots. Never retain files, tokens, request payloads, exception text or account IDs.
const sources = {
  transfer: "nav.transfer",
  knowledge: "nav.knowledge",
  offline: "capsule.outbox",
  study: "capsule.study",
};

const labels = {
  pending: "capsule.pending", paused: "capsule.paused", working: "capsule.working",
  uploading: "capsule.uploading", confirming: "capsule.confirming", ready: "capsule.ready",
  publishing: "capsule.publishing", syncing: "capsule.syncing", indexing: "capsule.indexing",
  error: "capsule.error", shareError: "capsule.shareError", missing: "capsule.missing",
  success: "capsule.done", shared: "capsule.shared", stored: "capsule.stored",
  cancelled: "capsule.cancelled", cancelling: "capsule.cancelling",
  cleanup: "capsule.cleanup", review: "capsule.review",
};
const finished = new Set(["success", "shared", "stored", "cancelled"]);
const priority = [
  ["error", "shareError", "cleanup"],
  ["review", "missing"],
  ["publishing", "confirming", "uploading", "indexing", "syncing", "working", "cancelling"],
  ["paused", "ready", "pending"],
];

export function activityOrder(tasks) {
  const rank = state => {
    const index = priority.findIndex(group => group.includes(state));
    return index < 0 ? priority.length : index;
  };
  return Object.keys(sources).filter(key => tasks.has(key))
    .sort((a, b) => rank(tasks.get(a).state) - rank(tasks.get(b).state));
}

export function knowledgeActivity(items) {
  if (!items.length) return null;
  let done = 0, failed = 0, cancelled = 0, active = false;
  for (const item of items) {
    if (item.status === "indexed") done++;
    else if (item.status === "failed") failed++;
    else if (item.status === "cancelled") cancelled++;
    else if (item.status === "uploading" || item.status === "parsing") active = true;
  }
  const total = items.length;
  const state = failed ? "error" : active ? "indexing" : done === total ? "success"
    : done + cancelled === total ? "cancelled" : "pending";
  return { state, done, total, failed, cancelled };
}

export function outboxActivity(snapshot) {
  const { pendingCount, syncingCount, failedCount, attentionCount } = snapshot;
  const failed = failedCount + attentionCount;
  const total = pendingCount + syncingCount + failed;
  if (!total) return null;
  return { state: failed ? "error" : syncingCount ? "syncing" : "pending", total, failed };
}

function details(task) {
  const fields = [t(labels[task.state])];
  if (task.total) fields.push(task.done == null ? t("capsule.count", { count: task.total })
    : t("capsule.processed", { done: task.done, total: task.total }));
  if (task.failed) fields.push(t("capsule.failedCount", { count: task.failed }));
  if (task.cancelled) fields.push(t("capsule.cancelledCount", { count: task.cancelled }));
  return fields.join(" · ");
}

export function createStatusCapsule(root, actions) {
  const view = root.ownerDocument.defaultView;
  const doc = root.ownerDocument;
  const scope = createMotionScope(view);
  const toggle = root.querySelector("#statusCapsuleToggle");
  const panel = root.querySelector("#statusCapsulePanel");
  const heading = toggle.querySelector(".capsule-label");
  const detail = toggle.querySelector(".capsule-detail");
  const ring = toggle.querySelector(".capsule-ring-value");
  const badge = root.querySelector(".capsule-count");
  const live = root.querySelector('[role="status"]');
  const tasks = new Map();
  const timers = new Map();
  const rows = new Map();
  let expanded = false;
  let lastPhase = "";
  let motion;
  let frame;
  let studyDelay;
  const flip = {selector:".capsule-shell", duration:MOTION.sheet};

  for (const key of Object.keys(sources)) {
    const row = root.querySelector("template").content.firstElementChild.cloneNode(true);
    row.dataset.capsuleTask = key;
    row.querySelector("button").dataset.capsuleAction = key;
    rows.set(key, row);
    panel.append(row);
  }

  function text(node, value) {
    if (node.textContent !== value) node.textContent = value;
  }

  function draw() {
    if (frame) view.cancelAnimationFrame(frame);
    frame = null;
    const keys = activityOrder(tasks);
    const first = keys[0];
    const phase = keys.map(key => key + tasks.get(key).state).join(" ");
    if (!first) {
      if (root.hidden && !lastPhase) return;
      if (root.contains(doc.activeElement)) doc.getElementById("pageContent")?.focus({preventScroll:true});
      root.hidden = true;
      expanded = false;
      panel.hidden = true;
      toggle.setAttribute("aria-expanded", "false");
      for (const row of rows.values()) row.hidden = true;
      delete root.dataset.state;
      root.dataset.expanded = "false";
      live.textContent = lastPhase = "";
      motion?.cancel();
      return;
    }
    const changed = phase !== lastPhase || expanded === panel.hidden;
    const before = changed && captureFlipSnapshot(root, flip);
    const primary = tasks.get(first);
    const name = t(sources[first]);
    root.hidden = false;
    root.dataset.state = primary.state;
    root.dataset.expanded = String(expanded);
    toggle.setAttribute("aria-expanded", String(expanded));
    text(heading, name);
    text(detail, primary.state === "uploading" && primary.percent != null
      ? primary.percent + "%" : t(labels[primary.state]));
    badge.hidden = keys.length === 1;
    text(badge, "+" + (keys.length - 1));
    const description = name + " · " + details(primary) + (keys.length > 1 ? " · " + t("capsule.tasks", {count:keys.length}) : "");
    toggle.setAttribute("aria-label", description + (primary.percent == null ? "" : " · " + primary.percent + "%"));
    ring.style.strokeDashoffset = String(100 - (primary.percent ?? 100));
    root.dataset.measured = String(primary.percent != null);
    text(live, description);
    lastPhase = phase;
    panel.hidden = !expanded;
    for (const [key, row] of rows) {
      const task = tasks.get(key);
      if (!task && row.contains(doc.activeElement)) toggle.focus({preventScroll:true});
      row.hidden = !task;
      if (!expanded || !task) continue;
      row.dataset.state = task.state;
      const title = t(sources[key]);
      text(row.querySelector(".capsule-label"), title);
      text(row.querySelector(".capsule-detail"), details(task));
      const progress = row.querySelector("progress");
      progress.hidden = task.percent == null;
      if (!progress.hidden) {
        progress.value = task.percent;
        progress.setAttribute("aria-label", title);
      }
      const button = row.querySelector("button");
      const action = key === "study" && task.state === "error" ? t("common.retry") : t("capsule.open");
      text(button, action);
      button.setAttribute("aria-label", action + " · " + title);
    }
    if (before) motion = playFlipSnapshot(root, before, flip);
  }

  function report(key, task) {
    if (scope.disposed) return;
    const old = tasks.get(key);
    // Passive sync runs on every page load. A fast check with no dirty records
    // must not move the page or present a success from the previous session.
    if (key === "study") {
      scope.clearTimeout(studyDelay);
      if (!old && task?.state === "syncing" && !task.total) {
        studyDelay = scope.timeout(() => {
          tasks.set(key, task);
          if (!doc.hidden) draw();
        }, 600);
        return;
      }
    }
    if (!old && (!task || finished.has(task.state))) return;
    if (task && old && Object.keys(task).length === Object.keys(old).length &&
        Object.keys(task).every(field => task[field] === old[field])) return;
    scope.clearTimeout(timers.get(key));
    timers.delete(key);
    if (task) tasks.set(key, task);
    else tasks.delete(key);
    if (finished.has(task?.state)) {
      timers.set(key, scope.timeout(() => report(key, null), 4500));
    }
    if (!frame && !doc.hidden) frame = view.requestAnimationFrame(draw);
  }

  function collapse() {
    if (expanded) { expanded = false; draw(); }
  }

  function reset() {
    for (const timer of timers.values()) scope.clearTimeout(timer);
    timers.clear();
    tasks.clear();
    scope.clearTimeout(studyDelay);
    draw();
  }

  scope.listen(toggle, "click", () => { expanded = !expanded; draw(); });
  scope.listen(root, "keydown", event => {
    if (event.key !== "Escape" || !expanded) return;
    event.preventDefault();
    event.stopPropagation();
    collapse();
    toggle.focus({preventScroll:true});
  });
  scope.listen(panel, "click", event => {
    const key = event.target.closest("[data-capsule-action]")?.dataset.capsuleAction;
    if (!tasks.has(key)) return;
    const task = tasks.get(key);
    collapse();
    toggle.focus({preventScroll:true});
    actions[key](task);
  });
  scope.listen(doc, "click", event => { if (expanded && !root.contains(event.target)) collapse(); });
  scope.listen(doc, "focusin", event => { if (expanded && !root.contains(event.target) && !event.target.matches(":active")) collapse(); });
  scope.listen(doc, "aeris-language-change", draw);
  scope.listen(doc, "visibilitychange", () => {
    if (doc.hidden) {
      if (frame) view.cancelAnimationFrame(frame);
      frame = null;
      motion?.cancel();
    } else draw();
  });
  scope.listen(view, "pagehide", event => {
    if (event.persisted) collapse();
    else { reset(); scope.dispose(); }
  });

  return { report, reset, collapse };
}
