import { posterButton } from "../core/progress-poster.js?release=20261220-aeris-acceptance-84";
import { formatDateTime, formatNumber } from "../core/locale.js?release=20261220-aeris-acceptance-84";
import { t } from "../core/i18n.js?release=20261220-aeris-acceptance-84";
import { $, formatLocalDateTime } from "../core/ui.js?release=20261220-aeris-acceptance-84";
import { showToast } from "../core/motion.js?release=20261220-aeris-acceptance-84";
import { ACHIEVEMENTS, ACHIEVEMENT_TIERS, achievementMetrics as calculateAchievementMetrics } from "./achievements.js?release=20261220-aeris-acceptance-84";
import { PLAN_ID, dayKey, editPlan, shiftDay, validPlan } from "./study-plan.js?release=20261220-aeris-acceptance-84";
import { formatDuration } from "./history.js?release=20261220-aeris-acceptance-84";
import { limitText, normalizePracticeMode, normalizeQuizLanguage, profileStorageName } from "./quiz.js?release=20261220-aeris-acceptance-84";

import { createDiagnosis } from "./diagnosis.js?release=20261220-aeris-acceptance-84";

export function createStudyDashboard(host) {
  const diagnosis = createDiagnosis(host);
  const {
    localStorage, STUDY_DATA_VERSION, state, studyGoalKey, learningSyncRecordId,
    canQueueLearningSync, saveStudyRecords, saveAchievements, studyData, reviewSummary,
    renderDashboard, askConfirmation, apiGet,
  } = host;
  let achievementFilter = "all";
  let achievementToastTimer = null;
  let achievementToastHideTimer = null;

  function unlockAchievement(id) {
    const item = ACHIEVEMENTS.find((achievement) => achievement.id === id);
    if (!item || state.achievements[id]) return;
    state.achievements[id] = new Date().toISOString();
    saveAchievements();
    showAchievementToast(t('awards.new',{title:item.title}), {tone:'success'});
    renderAchievements();
  }

  function showAchievementToast(message, options = {}) {
    if (typeof options === "string") options = {tone:options};
    const tone = options.tone || "info";
    if (document.documentElement.dataset.p07Ui === "enabled") {
      showToast({
        tone,
        message,
        dedupeKey: options.dedupeKey || `${tone}:${message}`,
        scoped: options.scoped !== false,
        contextToken: options.contextToken,
        actionLabel: options.actionLabel,
        onAction: options.onAction,
        sticky: options.sticky,
        duration: options.duration,
      }, {}, document);
      return;
    }
    const toast = $("achievementToast");
    if (!toast) return;
    clearTimeout(achievementToastTimer);
    clearTimeout(achievementToastHideTimer);
    toast.dataset.tone = tone;
    toast.textContent = t("feedbackUI." + (tone === "success" ? "done" : tone)) + " · " + message;
    toast.classList.remove("hidden", "is-leaving");
    window.requestAnimationFrame(() => toast.classList.add("is-visible"));
    achievementToastTimer = window.setTimeout(() => {
      toast.classList.add("is-leaving");
      toast.classList.remove("is-visible");
      achievementToastHideTimer = window.setTimeout(() => toast.classList.add("hidden"), 240);
    }, 3200);
  }

  function achievementMetrics() {
    const metrics = calculateAchievementMetrics(state.studyRecords, state.historyWrongBook, (language) => {
      const storedGoal = Number.parseInt(localStorage.getItem(studyGoalKey(language)), 10);
      return Number.isInteger(storedGoal) && storedGoal >= 1 && storedGoal <= 500 ? storedGoal : 20;
    });
    const data = studyData();
    metrics.longestStreak = data.streak.longest;
    if (data.payload) {
      const achieved = new Set();
      for (const lang of Object.values(data.languages)) {
        for (const day of lang.days.keys()) if (lang.getDay(day).complete) achieved.add(day);
      }
      metrics.goalDays = achieved.size;
    }
    return metrics;
  }

  function evaluateAchievements(notify = false) {
    const metrics = achievementMetrics();
    const unlockedNow = [];
    ACHIEVEMENTS.forEach((item) => {
      if (!item.metric || state.achievements[item.id]) return;
      if ((metrics[item.metric] || 0) < item.goal) return;
      state.achievements[item.id] = new Date().toISOString();
      unlockedNow.push(item);
    });
    if (unlockedNow.length) {
      saveAchievements();
      if (notify) {
        showAchievementToast(unlockedNow.length === 1
          ? t('awards.new',{title:unlockedNow[0].title})
          : t('awards.many',{count:unlockedNow.length}), {tone:'success'});
      }
    }
    return metrics;
  }

  function renderAchievements(localeOnly = false) {
    const list = $("achievementList");
    if (!list) return;
    list.innerHTML = "";
    const metrics = localeOnly ? achievementMetrics() : evaluateAchievements(false);
    const unlockedCount = ACHIEVEMENTS.filter((item) => state.achievements[item.id]).length;
    const points = ACHIEVEMENTS.reduce((sum, item) => (
      state.achievements[item.id] ? sum + (ACHIEVEMENT_TIERS[item.tier]?.points || 0) : sum
    ), 0);
    $("achievementSummary").textContent = t('awards.summary',{profile:state.profile,count:ACHIEVEMENTS.length});
    $("achievementPoints").textContent = t('awards.points',{count:points});
    $("achievementUnlockedCount").textContent = unlockedCount;
    $("achievementInProgressCount").textContent = ACHIEVEMENTS.length - unlockedCount;
    $("achievementCompletion").textContent = `${Math.round((unlockedCount / ACHIEVEMENTS.length) * 100)}%`;
    $("achievementTotalProgress").max = ACHIEVEMENTS.length;
    $("achievementTotalProgress").value = unlockedCount;

    document.querySelectorAll("[data-achievement-filter]").forEach((button) => {
      const active = button.dataset.achievementFilter === achievementFilter;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });

    const visibleItems = ACHIEVEMENTS.filter((item) => {
      const unlocked = Boolean(state.achievements[item.id]);
      if (achievementFilter === "unlocked") return unlocked;
      if (achievementFilter === "progress") return !unlocked;
      return true;
    });

    visibleItems.forEach((item) => {
      const node = document.createElement("article");
      const unlockedAt = state.achievements[item.id];
      const tier = ACHIEVEMENT_TIERS[item.tier] || ACHIEVEMENT_TIERS.bronze;
      const current = item.metric ? Math.max(0, metrics[item.metric] || 0) : unlockedAt ? 1 : 0;
      const goal = item.goal || 1;
      node.className = `achievement-item tier-${item.tier || "bronze"}${unlockedAt ? " unlocked" : ""}`;
      const title = document.createElement("h3");
      const name = document.createElement("strong");
      const mark = document.createElement("span");
      mark.className = "achievement-tier";
      const desc = document.createElement("p");
      name.textContent = item.title;
      mark.textContent = `${item.category} · ${tier.label}`;
      title.appendChild(name);
      title.appendChild(mark);
      desc.textContent = item.desc;
      node.appendChild(title);
      node.appendChild(desc);

      const progress = document.createElement("div");
      progress.className = "achievement-card-progress";
      const bar = document.createElement("progress");
      bar.max = goal;
      bar.value = unlockedAt ? goal : Math.min(current, goal);
      const detail = document.createElement("div");
      const count = document.createElement("span");
      count.textContent = item.metric ? `${Math.min(current, goal)} / ${goal}` : unlockedAt ? t('admin.done') : t('awards.waiting');
      const reward = document.createElement("span");
      reward.textContent = t('awards.points',{count:tier.points});
      detail.append(count, reward);
      progress.append(bar, detail);
      node.appendChild(progress);

      const status = document.createElement("p");
      status.className = "achievement-status";
      const displayTime = /^\d{4}-\d\d-\d\dT.*Z$/.test(unlockedAt) ? formatLocalDateTime(unlockedAt) : unlockedAt;
      status.textContent = unlockedAt ? t('awards.earned',{time:displayTime}) : t('awards.pending');
      node.appendChild(status);
      list.appendChild(node);
    });
    if (!visibleItems.length) {
      const empty = document.createElement("p");
      empty.className = "achievement-empty";
      empty.textContent = achievementFilter === "unlocked" ? t('awards.empty') : t('awards.all');
      list.appendChild(empty);
    }
  }

  function currentStudyRecords() {
    return studyData().records.filter(record => record.language === state.quizLanguage);
  }

  function studyGoalValue() {
    return studyData().languages[state.quizLanguage]?.plan?.goal || 20;
  }

  function savePlan(change, zone) {
    const data = studyData();
    if (!canQueueLearningSync() || !state.quizLanguage) {
      host.plannerView.message(t('planner.wait'));
      return false;
    }
    const from = dayKey(Date.now(), zone);
    const payload = editPlan(data.payload, zone, { ...change, from, profile:state.profile, language:state.quizLanguage });
    if (!validPlan(payload)) {
      host.plannerView.message(t('planner.check'));
      return false;
    }
    try {
      host.learningSyncManager.upsert({ data_type:"learning_config", record_id:PLAN_ID, payload, deleted:false });
    } catch (error) {
      host.plannerView.message(error.message);
      return false;
    }
    host.studyCache = null;
    renderStudyDashboard();
    renderDashboard();
    host.plannerView.message(host.learningSyncStatus.status === "failed" ? t('planner.temporary') :
      (change.goal ? t('planner.savedPlan') : t('planner.cancelled')) + (navigator.onLine === false ? t('planner.delayed') : ''));
    return true;
  }

  function saveStudyGoal() {
    const input = $("studyGoalInput");
    if (!input?.reportValidity() || !state.account?.id || !state.quizLanguage) return;
    const data = studyData();
    const {plan} = data.languages[state.quizLanguage];
    const settings = plan?.goal ? plan : { review:0, weekly:0, days:[1,2,3,4,5,6,7], time:"20:00", reminder:"off" };
    savePlan({ ...settings, goal:input.valueAsNumber }, data.zone);
  }

  function recordStudyRound(summary) {
    if (!state.account?.id || !summary?.total || !normalizeQuizLanguage(summary.language)) return;
    if (summary.roundId && (studyData().records.some(r => r.id === summary.roundId) ||
        studyData().manager?.getRecord("test_history", learningSyncRecordId("history", state.profile, summary.roundId))?.deleted)) return;
    const finishedAt = new Date().toISOString();
    state.studyRecords.push({
      id: limitText(summary.roundId, 100) || `${Date.now()}-${summary.language}-${state.studyRecords.length}`,
      finishedAt,
      language: summary.language,
      practiceMode: normalizePracticeMode(summary.practiceMode),
      mode: summary.mode,
      total: summary.total,
      correct: summary.correct,
      wrong: summary.wrong,
      skipped: summary.skipped,
      accuracy: summary.accuracy,
      durationSec: summary.durationSec,
    });
    saveStudyRecords(state.studyRecords.at(-1).id);
    evaluateAchievements(true);
    if ($("studyView")?.classList.contains("active")) renderStudyDashboard();
  }

  async function renderCourseSummary() {
    const el = $("planMastery");
    const owner = state.account?.id, language = state.quizLanguage;
    el.hidden = true;
    if (!owner || !language || !host.featureController.enabled("mastery_score") ||
        !["all_features_access","language_all_access",`language_${language}_access`].some(key => state.account.entitlements?.includes(key))) return;
    if (host.masterySummary?.owner !== owner || host.masterySummary.language !== language || Date.now() - host.masterySummary.at > 300000) {
      const ticket = { owner, language, at:Date.now(), text:t('journey.mastery') };
      host.masterySummary = ticket;
      el.hidden = false;
      el.textContent = ticket.text;
      try {
        const result = await apiGet(`/api/learning/mastery/summary?language=${language}`);
        if (host.masterySummary !== ticket || state.account?.id !== owner || state.quizLanguage !== language) return;
        const s = result.summary;
        ticket.text = result.projection_pending ? t('journey.masteryUpdating') : s.studied_count ?
          t('journey.masteryRecord',{a:s.mastered_count,b:s.studied_count,c:s.average_mastery}) : "";
      } catch {
        if (host.masterySummary !== ticket) return;
        ticket.text = t('journey.masteryUnavailable');
      }
    }
    el.textContent = host.masterySummary.text;
    el.hidden = !host.masterySummary.text;
  }

  function renderStudyDashboard(localeOnly = false) {
    diagnosis();
    const history = $("studyHistory");
    const chart = $("studyWeekChart");
    if (!history || !chart || !host.plannerView) return;
    host.renderWrongReviewStatus();
    if (!localeOnly) void renderCourseSummary();
    const records = currentStudyRecords();
    const data = studyData();
    const language = state.quizLanguage;
    const slice = data.languages[language];
    if (!slice) return;
    const {today, zone} = data;
    host.plannerView.render({ ...slice, zone, today, version:data.version, zoneLocked:Boolean(data.payload), profile:state.profile,
      scope:JSON.stringify([data.owner,state.profile,language]), languageLabel:host.studyLanguageName(language),
      roundActive:state.roundActive, ...reviewSummary(language),
      languageTotals:Object.entries(data.languages).map(([lang,s]) => t('planner.perLanguage',{language:host.studyLanguageName(lang),count:s.current.total})).join(' · ') },localeOnly);
    host.plannerView.status(host.learningSyncStatus);
    $("studyGoalBar").setAttribute("aria-valuetext", $("studyGoalProgress").textContent +
      (slice.current.scheduled ? t('planner.reviewLabel',{count:slice.current.review,state:slice.current.label}) : ""));
    const days = Array.from({length:7}, (_,i) => {
      const key = shiftDay(today, i-6);
      return { date:new Date(key + "T12:00:00Z"), total:0, correct:0, ...slice.days.get(key) };
    });
    const totalWords = records.reduce((sum, record) => sum + record.total, 0);
    const answeredWords = records.reduce((sum,record)=>sum+record.total-record.skipped,0);
    const weekWords = days.reduce((sum, day) => sum + day.total, 0);
    const weekCorrect = days.reduce((sum, day) => sum + day.correct, 0);
    const recent = records[0];

    $("studyTotalRounds").textContent = formatNumber(records.length);
    $("studyTotalWords").textContent = formatNumber(answeredWords);
    $("studyTotalWords").title = t('planner.stats',{total:totalWords,skipped:totalWords-answeredWords,answered:answeredWords});
    $("studyWeekAccuracy").textContent = weekWords ? host.quizPercent(Math.round((weekCorrect / weekWords) * 100)) : "--";
    $("studyStreak").textContent = formatNumber(slice.streak.current);
    const posters = $("studyPosters");
    if (posters) {
      posters.replaceChildren();
      posters.hidden = !state.account?.local_posters;
      if (!posters.hidden) posters.append(posterButton("study",answeredWords,records.length),posterButton("streak",slice.streak.current));
    }
    $("studyWeekTotal").textContent = t('planner.questions',{count:weekWords});
    $("studyRecordCount").textContent = t('planner.records',{count:records.length});
    $("studySummary").textContent = [state.profile,host.studyLanguageName(language),recent
      ? t('planner.recent',{time:formatDateTime(new Date(recent.finishedAt),{timeZone:zone,month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})})
      : t('planner.empty')].join(' · ');

    chart.innerHTML = "";
    const maxTotal = Math.max(1, ...days.map((day) => day.total));
    days.forEach((day) => {
      const item = document.createElement("div");
      item.className = `study-day${day.total ? "" : " is-empty"}`;
      item.title = [formatDateTime(day.date,{timeZone:'UTC'}),t('planner.questions',{count:day.total}),day.total ? t('exercise.accuracy',{rate:host.quizPercent(Math.round(day.correct/day.total*100))}) : ''].filter(Boolean).join(' · ');
      const count = document.createElement("span");
      count.className = "study-day-count";
      count.textContent = formatNumber(day.total);
      const track = document.createElement("div");
      track.className = "study-day-track";
      const bar = document.createElement("i");
      bar.className = "study-day-bar";
      bar.style.height = day.total ? `${Math.max(8, Math.round((day.total / maxTotal) * 100))}%` : "0";
      track.appendChild(bar);
      const label = document.createElement("span");
      label.className = "study-day-label";
      label.textContent = formatDateTime(day.date, { timeZone:"UTC", weekday: "short" });
      item.append(count, track, label);
      chart.appendChild(item);
    });
    chart.setAttribute("aria-label", t('planner.seven',{count:weekWords}));

    history.innerHTML = "";
    records.slice(0, 20).forEach((record) => {
      const row = document.createElement("article");
      row.className = "study-history-row";
      const time = document.createElement("strong");
      time.textContent = formatDateTime(new Date(record.finishedAt), {
        timeZone:zone, month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
      });
      const mode = document.createElement("span");
      mode.textContent = record.mode.startsWith("review-") ? t('exercise.review') : host.exerciseModeName(record.practiceMode);
      const total = document.createElement("span");
      total.textContent = t('planner.questions',{count:record.total});
      const accuracy = document.createElement("span");
      accuracy.className = "study-history-accuracy";
      accuracy.textContent = host.quizPercent(record.accuracy);
      const duration = document.createElement("span");
      duration.textContent = formatDuration(record.durationSec);
      const main = document.createElement("div");
      main.className = "study-history-main";
      main.append(time, mode);
      const facts = document.createElement("div");
      facts.className = "study-history-facts";
      facts.append(total, accuracy, duration);
      row.append(main, facts);
      history.appendChild(row);
    });
    if (!records.length) {
      const empty = document.createElement("p");
      empty.className = "study-empty";
      empty.textContent = t('planner.history');
      history.appendChild(empty);
    }
    $("exportStudyBtn").disabled = !records.length;
    $("clearStudyBtn").disabled = !records.length;
  }

  function exportStudyRecords() {
    const records = currentStudyRecords();
    if (!records.length) return;
    const payload = {
      type: "wyj-study-history",
      version: STUDY_DATA_VERSION,
      exported_at: new Date().toISOString(),
      profile: state.profile,
      language: state.quizLanguage,
      daily_goal: studyGoalValue(),
      records,
    };
    const safeProfile = profileStorageName(state.profile).replace(/[^\w\u4e00-\u9fff-]+/gu, "-");
    host.downloadText(`study-${state.quizLanguage}-${safeProfile}-${Date.now()}.json`, JSON.stringify(payload, null, 2), "application/json;charset=utf-8");
  }

  function confirmClearStudyRecords() {
    const records = currentStudyRecords();
    if (!records.length) return;
    const { session, account, profile, quizLanguage } = state;
    const ids = new Set(records.map(r => r.id));
    askConfirmation(t('journey.clearStats',{a:host.studyLanguageName(state.quizLanguage),b:records.length}), () => {
      if (session !== state.session || account?.id !== state.account?.id ||
          profile !== state.profile || quizLanguage !== state.quizLanguage) return;
      state.studyRecords = state.studyRecords.filter(record => !ids.has(record.id));
      saveStudyRecords(null, records);
      renderStudyDashboard();
    });
  }

  return {
    unlockAchievement, showAchievementToast, renderAchievements, savePlan, saveStudyGoal,
    recordStudyRound, renderStudyDashboard, exportStudyRecords, confirmClearStudyRecords,
    get achievementFilter() { return achievementFilter; },
    set achievementFilter(value) { achievementFilter = value; },
  };
}
