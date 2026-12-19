import { translate } from '../core/locale.js?release=20261219-aeris-task62-fluid-navigation';
const dayLabels = {
  unset: ["未设目标","No goal","目標未設定"],
  rest: ["休息日","Rest day","休み"],
  planned: ["计划学习","Study planned","学習予定"],
  met: ["已达标","Goal reached","目標達成"],
  notMet: ["未达标","Below goal","目標未達"],
  none: ["未学习","No study","学習なし"],
};
// One Task11 config, shared across devices. Keep civil dates separate from instants.
export const PLAN_ID = "v1|config|c3R1ZHktcGxhbm5lcg";
export const DEFAULT_ZONE = "Asia/Hong_Kong";
const formatters = new Map();

export function dayKey(instant, zone) {
  if (!formatters.has(zone)) {
    const formatter = new Intl.DateTimeFormat("sv-SE", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" });
    if (formatters.size >= 32) formatters.clear();
    formatters.set(zone, formatter);
  }
  return formatters.get(zone).format(new Date(instant));
}

// Locate the next civil day without assuming 24 hours or a particular offset.
export function nextDayStart(now, zone) {
  const today = dayKey(now, zone);
  let lo = now, hi = now + 36 * 3600000;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (dayKey(mid, zone) === today) lo = mid;
    else hi = mid;
  }
  return hi;
}

export function shiftDay(day, offset) {
  const date = new Date(day + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

export function weekday(day) {
  return new Date(day + "T00:00:00Z").getUTCDay() || 7;
}

export function validPlan(payload) {
  if (!payload || Object.keys(payload).length !== 2 || !Array.isArray(payload.entries) ||
      !payload.entries.length || payload.entries.length > 2000 ||
      typeof payload.zone !== "string" || !/^(?:UTC|[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+){1,2})$/.test(payload.zone)) return false;
  try { dayKey(0, payload.zone); } catch { return false; }
  const seen = new Set();
  return payload.entries.every(entry => {
    if (!entry || Object.keys(entry).length !== 9) return false;
    const { profile, language, from, goal, review, weekly, days, reminder, time } = entry;
    if (typeof profile !== "string" || !profile.trim() || profile.length > 40 || /[\x00-\x1f\x7f]/.test(profile) ||
        !["english", "japanese"].includes(language) || typeof from !== "string" ||
        !/^\d{4}-\d\d-\d\d$/.test(from) || !Number.isFinite(Date.parse(from)) || shiftDay(from, 0) !== from ||
        ![goal, review, weekly].every(n => Number.isInteger(n) && n >= 0 && n <= 500) ||
        !Array.isArray(days) || !days.length || new Set(days).size !== days.length ||
        !days.every(d => Number.isInteger(d) && d >= 1 && d <= 7) ||
        !["off", "goal", "due"].includes(reminder) || typeof time !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) ||
        (!goal && (review || weekly || reminder !== "off"))) return false;
    const key = [language, from, profile].join("|");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function planAt(payload, profile, language, day) {
  let current = null;
  for (const entry of payload?.entries || []) {
    if (entry.profile === profile && entry.language === language && entry.from <= day &&
        (!current || entry.from > current.from)) current = entry;
  }
  return current;
}

export function editPlan(payload, zone, change) {
  const entries = (payload?.entries || []).filter(entry =>
    entry.language !== change.language || entry.profile !== change.profile || entry.from !== change.from);
  return { zone, entries: [...entries, change] };
}

export function countStudyDays(records, language, zone, now = Date.now()) {
  const result = new Map();
  const seen = new Set();
  for (const r of records) {
    if (!r || r.language !== language || typeof r.id !== "string" || !r.id || seen.has(r.id) ||
        !Number.isInteger(r.total) || r.total < 1 || r.total > 500 ||
        !Number.isInteger(r.skipped ?? 0) || (r.skipped ?? 0) < 0 || (r.skipped ?? 0) >= r.total ||
        !["normal", "review-current", "review-history"].includes(r.mode ?? "normal")) continue;
    const at = Date.parse(r.finishedAt ?? r.finished_at);
    if (!Number.isFinite(at) || at > now) continue;
    seen.add(r.id);
    const day = dayKey(at, zone);
    const row = result.get(day) || { total: 0, review: 0, rounds: 0, correct: 0 };
    const answered = r.total - (r.skipped ?? 0);
    row.total += answered;
    if (r.mode?.startsWith("review-")) row.review += answered;
    row.rounds++;
    row.correct += Math.max(0, Math.min(answered, Number(r.correct) || 0));
    result.set(day, row);
  }
  return result;
}

export function progressFor(plan, counts, day) {
  const scheduled = Boolean(plan?.goal && plan.days.includes(weekday(day)));
  const remaining = scheduled ? Math.max(0, plan.goal - (counts?.total || 0)) : 0;
  const reviewRemaining = scheduled ? Math.max(0, plan.review - (counts?.review || 0)) : 0;
  return { scheduled, complete: scheduled && !remaining && !reviewRemaining, remaining, reviewRemaining };
}

export function activityStreak(days, today) {
  const keys = [...days.keys()].sort();
  let last = "", run = 0, longest = 0;
  for (const day of keys) {
    run = last && shiftDay(last, 1) === day ? run + 1 : 1;
    longest = Math.max(longest, run);
    last = day;
  }
  return { current: last === today || last === shiftDay(today, -1) ? run : 0, longest };
}

export function dayState(plan, counts, day, today) {
  const { scheduled, complete, remaining, reviewRemaining } = progressFor(plan, counts, day);
  const status = !plan?.goal ? 'unset' : !scheduled ? 'rest' : day > today ? 'planned' :
    complete ? 'met' : counts?.total ? 'notMet' : 'none';
  return { day, plan, get label() { return translate(dayLabels,status); }, scheduled, complete, remaining, reviewRemaining,
    total: counts?.total || 0, review: counts?.review || 0, rounds: counts?.rounds || 0 };
}

export function studyWeek(today, getDay) {
  const start = shiftDay(today, 1 - weekday(today));
  const days = Array.from({ length: 7 }, (_, i) => getDay(shiftDay(start, i)));
  const scheduled = days.filter(d => d.scheduled).length;
  const complete = days.filter(d => d.complete).length;
  const rounds = days.reduce((sum, d) => sum + d.rounds, 0);
  const weekly = getDay(today).plan?.weekly || 0;
  return { days, scheduled, complete, rounds, weekly, active: days.filter(d => d.total).length,
    remaining: Math.max(weekly - rounds, 0) };
}
