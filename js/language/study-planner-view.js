import { shiftDay, weekday } from "./study-plan.js?release=20261212-aeris-study-planner40";
import { motionDuration } from "../core/motion.js?release=20261212-aeris-study-planner40";

const byId = id => document.getElementById(id);
const names = ["一", "二", "三", "四", "五", "六", "日"];

function reveal(element) {
  const duration = motionDuration("fast");
  element.getAnimations().forEach(animation => animation.cancel());
  if (duration) element.animate([{opacity: 0.55, transform: "translateY(3px)"}, {opacity: 1, transform: "none"}], {duration, easing: "ease-out"});
}

function calendarButton(label, text, pressed) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = text;
  button.setAttribute("aria-label", label);
  button.setAttribute("aria-pressed", String(pressed));
  return button;
}

function dayButton(day, today, selected, compact) {
  const text = compact ? names[weekday(day.day) - 1] : Number(day.day.slice(-2));
  const button = calendarButton(`${day.day}，${day.total} 题，${day.label}`, text, selected === day.day);
  button.dataset.day = day.day;
  button.dataset.heat = day.total >= 20 ? "3" : day.total >= 5 ? "2" : day.total ? "1" : "0";
  if (day.complete) button.dataset.complete = "true";
  if (day.day === today) button.setAttribute("aria-current", "date");
  if (day.day > today) button.dataset.future = "true";
  if (compact) {
    const count = document.createElement("span");
    count.textContent = day.complete ? "✓" : !day.scheduled && day.plan?.goal && !day.total ? "休" :
      day.day > today ? "–" : String(day.total);
    button.append(count);
  }
  return button;
}

export function createPlannerView({ save, resume, review, sync }) {
  const form = byId("planForm");
  const calendar = byId("planCalendar");
  const details = byId("planDetails");
  const feedback = byId("planFeedback");
  let model, selected, annual = false, editVersion;

  function message(text) {
    feedback.textContent = text;
    if (text) reveal(feedback);
  }

  function showDetails() {
    const row = model.getDay(selected);
    const heading = document.createElement("strong");
    heading.textContent = `${Number(selected.slice(5,7))} 月 ${Number(selected.slice(-2))} 日 · ${model.languageLabel} · ${row.label}`;
    const activity = document.createElement("p");
    activity.textContent = selected > model.today ? "尚未到这一天" : row.total
      ? `${row.rounds} 轮实答 ${row.total} 题，普通练习 ${row.total - row.review} 题，错题复习 ${row.review} 题。`
      : "当天没有有效作答。";
    if (row.scheduled) activity.textContent += ` 当日目标 ${row.plan.goal} 题` + (row.plan.review ? `，其中错题 ${row.plan.review} 题。` : "。");
    details.replaceChildren(heading, activity);
  }

  function drawCalendar() {
    const year = selected.slice(0, 4), month = selected.slice(0, 7);
    const start = month + "-01";
    byId("planMonth").textContent = annual ? year + " 年" : `${year} 年 ${Number(month.slice(-2))} 月`;
    byId("planYearToggle").textContent = annual ? "月历" : "全年";
    for (const [id, direction] of [["planMonthPrev","上"], ["planMonthNext","下"]]) {
      byId(id).setAttribute("aria-label", direction + (annual ? "一年" : "个月"));
    }
    byId("planMonthPrev").disabled = Number(year) <= 1;
    byId("planMonthNext").disabled = (annual ? year >= model.today.slice(0,4) : month >= model.today.slice(0,7));
    const fragment = document.createDocumentFragment();
    calendar.classList.toggle("plan-annual", annual);
    if (annual) {
      const counts = Array(12).fill(0);
      for (const day of model.days.keys()) if (day.startsWith(year + "-")) counts[Number(day.slice(5,7)) - 1]++;
      counts.forEach((n, i) => {
        const key = year + "-" + String(i + 1).padStart(2, "0");
        const button = calendarButton(`${i + 1} 月，学习 ${n} 天`, `${i + 1} 月`, key === month);
        const count = document.createElement("span");
        count.textContent = key > model.today.slice(0,7) ? "–" : `${n} 天`;
        button.append(count);
        button.dataset.month = key;
        button.disabled = key > model.today.slice(0,7);
        button.dataset.heat = n >= 20 ? "3" : n >= 5 ? "2" : n ? "1" : "0";
        fragment.append(button);
      });
      byId("planLegend").textContent = `全年已学习 ${counts.reduce((a,b) => a+b,0)} 天，选择月份查看日历。`;
    } else {
      names.forEach(name => {
        const label = document.createElement("span");
        label.textContent = name;
        fragment.append(label);
      });
      for (let i = 1; i < weekday(start); i++) fragment.append(document.createElement("span"));
      for (let day = start; day.startsWith(month); day = shiftDay(day, 1)) {
        fragment.append(dayButton(model.getDay(day), model.today, selected, false));
      }
      byId("planLegend").textContent = "色块由浅到深表示 1–4、5–19、20 题以上。✓ 表示达标，底线标记今天。";
      showDetails();
    }
    details.hidden = annual;
    calendar.replaceChildren(fragment);
    for (const button of byId("planWeek").children) button.setAttribute("aria-pressed", String(button.dataset.day === selected));
  }

  function select(day, showYear, focus = false) {
    const sameMonth = !annual && !showYear && day.slice(0,7) === selected.slice(0,7);
    selected = day;
    annual = showYear;
    if (sameMonth) {
      for (const item of document.querySelectorAll("#planWeek [data-day], #planCalendar [data-day]")) {
        item.setAttribute("aria-pressed", String(item.dataset.day === selected));
      }
      showDetails();
    } else drawCalendar();
    if (focus) calendar.querySelector('[aria-pressed="true"]')?.focus();
    reveal(sameMonth ? details : calendar);
  }

  byId("planWeek").onclick = calendar.onclick = event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.month) select(button.dataset.month + "-01", false, true);
    else if (button.dataset.day) {
      select(button.dataset.day, false);
      if (event.currentTarget === byId("planWeek")) details.scrollIntoView({block:"nearest"});
    }
  };
  calendar.onkeydown = event => {
    const n = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-7, ArrowDown:7}[event.key];
    if (!n || !event.target.dataset.day) return;
    event.preventDefault();
    const next = shiftDay(event.target.dataset.day, n);
    if (next.slice(0,7) <= model.today.slice(0,7)) select(next, false, true);
  };
  function move(direction) {
    const d = new Date(selected.slice(0,7) + "-01T00:00:00Z");
    d.setUTCMonth(d.getUTCMonth() + direction * (annual ? 12 : 1));
    const next = d.toISOString().slice(0,10);
    select(next > model.today ? model.today : next, annual);
  }
  byId("planMonthPrev").onclick = () => move(-1);
  byId("planMonthNext").onclick = () => move(1);
  byId("planGoToday").onclick = () => select(model.today, false);
  byId("planYearToggle").onclick = () => select(selected, !annual);

  names.forEach((name, i) => {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.value = String(i + 1);
    input.setAttribute("aria-label", "星期" + name);
    label.append(input, name);
    byId("planDays").append(label);
  });
  function updateReminder() {
    const value = byId("planReminder").value;
    byId("planTimeField").hidden = byId("planTime").disabled = value === "off";
    byId("planReminderNote").textContent = value === "off" ? "站内提醒已关闭。" :
      "仅在学习日发送站内消息，通常在设定时间后 15 分钟内处理。离线修改需同步后生效。" +
      (value === "due" && model.due === null ? "智能复习未开放，暂时无法发送到期提醒。" : "");
  }
  byId("planReminder").onchange = updateReminder;
  function close() {
    form.hidden = true;
    byId("planEdit").setAttribute("aria-expanded", "false");
    byId("studyGoalInput").disabled = false;
  }
  byId("planClose").onclick = () => { close(); byId("planEdit").focus(); };
  byId("planEdit").onclick = () => {
    if (!form.hidden) return close();
    const { plan, zone, languageLabel, profile, version } = model;
    editVersion = version;
    byId("planFormTitle").textContent = `${profile}的${languageLabel}计划`;
    byId("planGoal").value = plan?.goal || 20;
    byId("planReview").value = plan?.review || 0;
    byId("planWeekly").value = plan?.weekly || 0;
    byId("planReminder").value = plan?.reminder || "off";
    byId("planTime").value = plan?.time || "20:00";
    byId("planCancel").hidden = !plan?.goal;
    const zones = byId("planZone");
    const options = model.zoneLocked ? [zone] : [zone, "UTC", ...(Intl.supportedValuesOf?.("timeZone") || [])];
    zones.replaceChildren(...[...new Set(options)].map(z => new Option(z,z)));
    zones.disabled = model.zoneLocked;
    for (const box of byId("planDays").querySelectorAll("input")) box.checked = !plan?.goal || plan.days.includes(Number(box.value));
    updateReminder();
    message("");
    form.hidden = false;
    byId("planEdit").setAttribute("aria-expanded", "true");
    byId("studyGoalInput").disabled = true;
    reveal(form);
    byId("planGoal").focus({preventScroll:true});
  };
  function commit(cancel = false) {
    if (editVersion !== model.version) return message("计划已在其他设备更新，请重新打开设置核对。");
    const days = Array.from(byId("planDays").querySelectorAll("input:checked"), box => Number(box.value));
    if (!cancel && !days.length) return message("请至少选择一个学习日。");
    const change = cancel ? { goal:0, review:0, weekly:0, days:[1,2,3,4,5,6,7], reminder:"off", time:"20:00" } : {
      goal: byId("planGoal").valueAsNumber, review: byId("planReview").valueAsNumber,
      weekly: byId("planWeekly").valueAsNumber, days,
      reminder: byId("planReminder").value, time: byId("planTime").value || "20:00"
    };
    if (save(change, byId("planZone").value)) {
      close();
      byId("planEdit").focus();
    }
  }
  form.onsubmit = event => { event.preventDefault(); commit(); };
  byId("planCancel").onclick = () => commit(true);
  byId("planContinue").onclick = resume;
  byId("planStartReview").onclick = review;
  byId("planSync").onclick = sync;

  function status(info) {
    byId("planStatus").textContent = info.status === "failed" ? "同步失败，本机记录保留。请重新同步。" :
      (navigator.onLine === false ? "当前离线" : info.label || "本机记录") +
      (info.pending ? ` · ${info.pending} 项待同步` : "");
    byId("planSync").disabled = info.status === "syncing";
  }
  function render(next) {
    const previous = model;
    model = next;
    const { plan, today, week, streak, current, languageLabel, zone } = model;
    if (previous?.scope !== next.scope) {
      close();
      message("");
      selected = today;
      annual = false;
    } else if (selected === previous.today) selected = today;
    byId("planDate").textContent = `${languageLabel} · ${today} · ${zone}`;
    byId("planToday").textContent = current.complete ? "今日已达标" :
      current.total ? "今天已学习" : current.scheduled ? "今日任务" : current.label;
    byId("planEdit").textContent = plan?.goal ? "调整计划" : "设置计划";
    if (document.activeElement !== byId("studyGoalInput")) byId("studyGoalInput").value = plan?.goal || "";
    const goalText = current.scheduled ? `${current.total} / ${plan.goal} 题` : `${current.total} 题`;
    byId("studyGoalProgress").textContent = goalText;
    const bar = byId("studyGoalBar");
    bar.hidden = !current.scheduled;
    bar.max = plan?.goal || 20;
    bar.value = Math.min(current.total, bar.max);
    bar.setAttribute("aria-valuetext", goalText);
    byId("planTasks").textContent = !plan?.goal ? "设置每日目标，完成练习后自动记录。" :
      !current.scheduled ? "今天休息，练习照常记录。" :
      (current.remaining ? `还需作答 ${current.remaining} 题` : "作答目标已完成") +
      (plan.review ? ` · 错题 ${current.review} / ${plan.review} 题` : "") +
      (current.reviewRemaining ? `，还差 ${current.reviewRemaining} 题` : "");
    byId("planContinue").textContent = model.roundActive ? "继续本轮" : "继续学习";
    byId("planStartReview").disabled = !model.wrong;
    byId("planStartReview").textContent = model.due ? `复习到期错题（${model.due}）` : "复习错题";
    byId("planWeek").replaceChildren(...week.days.map(day => dayButton(day,today,selected,true)));
    byId("planWeekProgress").textContent = week.scheduled ? `达标 ${week.complete} / ${week.scheduled} 天` : "未安排学习日";
    byId("planWeeklySummary").textContent = `已学习 ${week.active} 天，完成 ${week.rounds} 轮` +
      (week.weekly ? ` / ${week.weekly} 轮，${week.remaining ? "还差 " + week.remaining + " 轮" : "已达周目标"}` : "");
    byId("planStreak").textContent = `连续学习 ${streak.current} 天，最长 ${streak.longest} 天`;
    byId("planLanguages").textContent = model.languageTotals;
    if (previous?.scope === model.scope && (!previous.current.complete && current.complete || previous.streak.current !== streak.current)) reveal(byId("planToday"));
    const focusDay = calendar.contains(document.activeElement) ? document.activeElement.dataset.day : "";
    drawCalendar();
    if (focusDay) calendar.querySelector(`[data-day="${focusDay}"]`)?.focus({preventScroll:true});
  }
  function reset() {
    model = null;
    form.reset();
    close();
    message("");
    calendar.replaceChildren();
    details.replaceChildren();
  }
  return { render, message, status, reset };
}
