import { t } from '../core/i18n.js?release=20261219-aeris-task62-fluid-navigation';
import { displayLanguage, formatDateTime } from '../core/locale.js?release=20261219-aeris-task62-fluid-navigation';
import { shiftDay, weekday } from "./study-plan.js?release=20261219-aeris-task62-fluid-navigation";
import { motionDuration } from "../core/motion.js?release=20261219-aeris-task62-fluid-navigation";

const byId = id => document.getElementById(id);
// Keys are already assigned in the plan time zone. Use UTC solely to
// format their calendar fields without moving them to another day.
const dateLabel = (key,options) => formatDateTime(new Date(key+'T12:00:00Z'),{...options,timeZone:'UTC'});
const weekdays = long => Array.from({length:7}, (_,i) => dateLabel('2024-01-0'+(1+i),{weekday:long?'long':displayLanguage()==='en'?'short':'narrow'}));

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
  const text = compact ? dateLabel(day.day,{weekday:displayLanguage()==='en'?'short':'narrow'}) : Number(day.day.slice(-2));
  const button = calendarButton(t('planner.day',{date:day.day,count:day.total,status:day.label}), text, selected === day.day);
  button.dataset.day = day.day;
  button.dataset.heat = day.total >= 20 ? "3" : day.total >= 5 ? "2" : day.total ? "1" : "0";
  if (day.complete) button.dataset.complete = "true";
  if (day.day === today) button.setAttribute("aria-current", "date");
  if (day.day > today) button.dataset.future = "true";
  if (compact) {
    const count = document.createElement("span");
    count.textContent = day.complete ? "✓" : !day.scheduled && day.plan?.goal && !day.total ? t('planner.shortRest') :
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
    heading.textContent = `${dateLabel(selected,{month:'long',day:'numeric'})} · ${model.languageLabel} · ${row.label}`;
    const activity = document.createElement("p");
    activity.textContent = selected > model.today ? t('planner.future') : row.total
      ? t('planner.totals',{rounds:row.rounds,total:row.total,normal:row.total-row.review,review:row.review})
      : t('planner.noAnswers');
    if (row.scheduled) activity.textContent += t('planner.goal',{count:row.plan.goal}) + (row.plan.review ? t('planner.reviewGoal',{count:row.plan.review}) : displayLanguage()==='en'?'':'。');
    details.replaceChildren(heading, activity);
  }

  function drawCalendar() {
    const year = selected.slice(0, 4), month = selected.slice(0, 7);
    const start = month + "-01";
    byId("planMonth").textContent = dateLabel(start,annual?{year:'numeric'}:{year:'numeric',month:'long'});
    byId("planYearToggle").textContent = annual ? t('planner.month') : t('planner.year');
    byId('planMonthPrev').setAttribute('aria-label',annual?t('planner.prevYear'):t('planner.prevMonth'));
    byId('planMonthNext').setAttribute('aria-label',annual?t('planner.nextYear'):t('planner.nextMonth'));
    byId("planMonthPrev").disabled = Number(year) <= 1;
    byId("planMonthNext").disabled = (annual ? year >= model.today.slice(0,4) : month >= model.today.slice(0,7));
    const fragment = document.createDocumentFragment();
    calendar.classList.toggle("plan-annual", annual);
    if (annual) {
      const counts = Array(12).fill(0);
      for (const day of model.days.keys()) if (day.startsWith(year + "-")) counts[Number(day.slice(5,7)) - 1]++;
      counts.forEach((n, i) => {
        const key = year + "-" + String(i + 1).padStart(2, "0");
        const monthName=dateLabel(key+'-01',{month:'short'});
        const button = calendarButton(t('planner.monthly',{month:monthName,count:n}), monthName, key === month);
        const count = document.createElement("span");
        count.textContent = key > model.today.slice(0,7) ? "–" : t('planner.days',{count:n});
        button.append(count);
        button.dataset.month = key;
        button.disabled = key > model.today.slice(0,7);
        button.dataset.heat = n >= 20 ? "3" : n >= 5 ? "2" : n ? "1" : "0";
        fragment.append(button);
      });
      byId("planLegend").textContent = t('planner.yearSummary',{count:counts.reduce((a,b)=>a+b,0)});
    } else {
      weekdays(false).forEach(name => {
        const label = document.createElement("span");
        label.textContent = name;
        fragment.append(label);
      });
      for (let i = 1; i < weekday(start); i++) fragment.append(document.createElement("span"));
      for (let day = start; day.startsWith(month); day = shiftDay(day, 1)) {
        fragment.append(dayButton(model.getDay(day), model.today, selected, false));
      }
      byId("planLegend").textContent = t('planner.legend');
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

  let dayLanguage=displayLanguage();
  const fullNames=weekdays(true);
  weekdays(false).forEach((name, i) => {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.value = String(i + 1);
    input.setAttribute("aria-label", fullNames[i]);
    label.append(input, name);
    byId("planDays").append(label);
  });
  function updateReminder() {
    const value = byId("planReminder").value;
    byId("planTimeField").hidden = byId("planTime").disabled = value === "off";
    byId("planReminderNote").textContent = value === "off" ? t('planner.disabled') :
      t('planner.reminder') +
      (value === "due" && model.due === null ? t('planner.due') : "");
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
    byId("planFormTitle").textContent = t('planner.title',{profile,language:languageLabel});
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
    if (editVersion !== model.version) return message(t('planner.conflict'));
    const days = Array.from(byId("planDays").querySelectorAll("input:checked"), box => Number(box.value));
    if (!cancel && !days.length) return message(t('planner.choose'));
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
    byId("planStatus").textContent = info.status === "failed" ? t('planner.failed') :
      (navigator.onLine === false ? t('planner.offline') : info.status==='synced'?t('planner.saved'):info.status==='syncing'?t('planner.inProgress'):info.label||t('planner.local')) +
      (info.pending ? t('planner.pending',{count:info.pending}) : "");
    byId("planSync").disabled = info.status === "syncing";
  }
  function render(next, localeOnly = false) {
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
    byId("planToday").textContent = current.complete ? t('planner.metToday') :
      current.total ? t('planner.studied') : current.scheduled ? t('planner.today') : current.label;
    byId("planEdit").textContent = plan?.goal ? t('planner.edit') : t('planner.create');
    if(dayLanguage!==displayLanguage()) {
      dayLanguage=displayLanguage();
      const short=weekdays(false),long=weekdays(true);
      byId('planDays').querySelectorAll('input').forEach((box,i)=>{
        box.setAttribute('aria-label',long[i]);
        box.nextSibling.data=short[i];
      });
      if(!form.hidden){
        byId("planFormTitle").textContent=t('planner.title',{profile:model.profile,language:languageLabel});
        updateReminder();
      }
    }
    if (!localeOnly && document.activeElement !== byId("studyGoalInput")) byId("studyGoalInput").value = plan?.goal || "";
    const goalText = current.scheduled ? t('planner.ratio',{total:current.total,goal:plan.goal}) : t('planner.questions',{count:current.total});
    byId("studyGoalProgress").textContent = goalText;
    const bar = byId("studyGoalBar");
    bar.hidden = !current.scheduled;
    bar.max = plan?.goal || 20;
    bar.value = Math.min(current.total, bar.max);
    byId("planTasks").textContent = !plan?.goal ? t('planner.setup') :
      !current.scheduled ? t('planner.restToday') :
      (current.remaining ? t('planner.remaining',{count:current.remaining}) : t('planner.done')) +
      (plan.review ? t('planner.review',{total:current.review,goal:plan.review}) : "") +
      (current.reviewRemaining ? t('planner.left',{count:current.reviewRemaining}) : "");
    byId("planContinue").textContent = model.roundActive ? t('planner.resume') : t('planner.continue');
    byId("planWeek").replaceChildren(...week.days.map(day => dayButton(day,today,selected,true)));
    byId("planWeekProgress").textContent = week.scheduled ? t('planner.week',{complete:week.complete,scheduled:week.scheduled}) : t('planner.noDays');
    byId("planWeeklySummary").textContent = t('planner.activity',{days:week.active,rounds:week.rounds}) +
      (week.weekly ? t('planner.weekly',{goal:week.weekly,state:week.remaining?t('planner.rounds',{count:week.remaining}):t('planner.achievement')}) : "");
    byId("planStreak").textContent = t('planner.streak',{current:streak.current,longest:streak.longest});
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
