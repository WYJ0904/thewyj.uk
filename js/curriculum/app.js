import { formatDateTime, translate } from "../core/locale.js?release=20261220-aeris-acceptance-84";
import { t as commonText } from "../core/i18n.js?release=20261220-aeris-acceptance-84";
import { escapeHtml } from "../core/ui.js?release=20261220-aeris-acceptance-84";
import {
  MOTION, createMotionScope, createMotionTrack, createVelocitySampler, prefersReducedMotion,
  resistBounds, setControlFeedbackState, showToast, springAt,
} from "../core/motion.js?release=20261220-aeris-acceptance-84";

const OUTBOX_STORAGE_PREFIX = "aerisCurriculumOutbox:v1:";
const SNAPSHOT_STORAGE_PREFIX = "aerisCurriculumSnapshot:v2:";
const DEVICE_STORAGE_KEY = "aerisCurriculumDeviceId:v1";

const EXERCISE_TYPE_LABELS = Object.freeze({
  single_choice: ["单项选择", "Single choice", "単一選択"],
  multi_choice: ["多项选择", "Multiple choice", "複数選択"],
  fill_blank: ["填空题", "Fill in the blank", "穴埋め"],
  vocab_match: ["词汇匹配", "Vocabulary match", "語彙マッチング"],
  sentence_order: ["句子排序", "Sentence order", "語順並べ替え"],
  grammar: ["语法练习", "Grammar", "文法練習"],
  reading: ["阅读理解", "Reading comprehension", "読解"],
  listening: ["听力理解", "Listening", "聴解"],
});

const MASTERY_STATE_LABELS = Object.freeze({
  mastered: ["已掌握", "Mastered", "習得済み"],
  learning: ["巩固中", "Learning", "学習中"],
  review: ["待复习", "Needs review", "復習推奨"],
  weak: ["薄弱项", "Needs focus", "重点復習"],
  new: ["新知识点", "New", "新規"],
});

export const curriculumUICopy = {
  ready: ["准备就绪", "Ready", "準備完了"],
  loading: ["正在加载系统课程…", "Loading curriculum…", "カリキュラムを読み込み中…"],
  disabled: ["课程开关未启用", "Curriculum disabled", "機能フラグ無効"],
  syncReady: ["云端已同步", "Synced", "クラウド同期済み"],
  syncPending: ["待同步：{count} 条离线记录", "Pending sync: {count} item(s)", "未同期: {count} 件"],
  syncOffline: ["离线模式（变更将在联网后同步）", "Offline mode (will sync online)", "オフライン（復帰後に同期）"],
  catalogSummary: ["共 {count} 门已启用课程（不含将入门内容冒充完整 JLPT N5）", "{count} active course(s)", "公開中のコース {count} 件"],
  metricCourses: ["课程平均完成率", "Course completion", "コース完了率"],
  metricMastery: ["知识点平均掌握度", "Knowledge mastery", "知識ポイント習得度"],
  metricDueReview: ["待间隔复习知识点", "Due spaced reviews", "期限到来復習"],
  metricWrongBook: ["联动错题本待巩固", "Curriculum wrong items", "関連ミス項目"],
  completedLessonsDetail: ["已完成 {done} / {total} 节 · 练习正确率 {acc}%", "{done} / {total} lessons · Practice accuracy {acc}%", "{done} / {total} レッスン完了・正答率 {acc}%"],
  masteryDetail: ["已评估 {studied} 项 · 已掌握 {mastered} 项（与课程完成率独立计量）", "{studied} evaluated · {mastered} mastered (tracked separately)", "{studied} 件評価済み・{mastered} 件習得（完了率とは別指標）"],
  startCourse: ["开始系统学习", "Start course", "学習を始める"],
  continueCourse: ["继续上次学习", "Continue lesson", "前回の続きから"],
  freeLevel: ["免费课程", "Free course", "無料コース"],
  memberLevel: ["会员已解锁", "Included in your membership", "会員特典で受講可能"],
  needsJapanese: ["需日语学习权益，原进度保留", "Japanese access required. Progress is saved.", "日本語の受講権が必要です。進捗は保持されます。"],
  needsEnglish: ["需英语学习权益，原进度保留", "English access required. Progress is saved.", "英語の受講権が必要です。進捗は保持されます。"],
  languageJa: ["日语", "Japanese", "日本語"],
  languageEn: ["英语", "English", "英語"],
  anyLevel: ["全部难度", "All levels", "全レベル"],
  resumeLesson: ["直接定位上次章节", "Resume last lesson", "前回のレッスンへ"],
  openCourse: ["查看课程路线", "View syllabus", "カリキュラムを見る"],
  lessonCompleted: ["已完成", "Completed", "完了"],
  lessonInProgress: ["学习中", "In progress", "学習中"],
  lessonNotStarted: ["未开始", "Not started", "未着手"],
  prereqLocked: ["需先完成前置章节：{title}", "Requires previous lesson: {title}", "前提レッスン未完了: {title}"],
  playAudio: ["播放日语发音", "Play audio", "音声を再生"],
  studiedAck: ["已记录本节学习进度：{time}", "Lesson study recorded: {time}", "学習進捗を記録しました: {time}"],
  studiedNone: ["浏览完本节讲解与词卡后，请先点击记录学习，并完成全部练习。", "Review the material, record study progress, and finish all exercises below.", "解説を確認したら学習記録を押し、下の演習問題に取り組んでください。"],
  submitAnswer: ["提交本题答案", "Submit answer", "回答を提出"],
  resubmitAnswer: ["再次作答提交", "Submit again", "再提出する"],
  answerCorrect: ["回答正确（+{points} 分）", "Correct (+{points} pts)", "正解（+{points} 点）"],
  answerWrong: ["回答有误（已加入错题本并更新掌握度）", "Incorrect (added to wrong book & mastery updated)", "不正解（ミス帳と習得度に反映済み）"],
  answerOfflineQueued: ["当前离线：已暂存本地队列，将在恢复网络后自动提交评分并同步。", "Offline: queued locally and will submit for server grading once online.", "オフラインのためローカル保存しました。オンライン復帰時に自動送信されます。"],
  completeLessonBtn: ["完成本节学习", "Complete lesson", "このレッスンを完了"],
  lessonCompletePass: ["恭喜！本节已满足达标条件并标记完成。", "Lesson completed!", "おめでとうございます！このレッスンを完了しました。"],
  adminLoadFailed: ["加载内容包列表失败：{reason}", "Failed to load packs: {reason}", "パック一覧の取得に失敗しました: {reason}"],
};

function uiText(key, vars = null) {
  if (Object.hasOwn(curriculumUICopy, key)) {
    return translate(curriculumUICopy, key, vars || {});
  }
  return commonText(key, vars || {});
}

async function runWithButtonFeedback(btn, fn) {
  if (btn) {
    setControlFeedbackState(btn, "busy");
    btn.disabled = true;
  }
  try {
    const res = await fn();
    if (btn) setControlFeedbackState(btn, "success");
    return res;
  } catch (error) {
    if (btn) setControlFeedbackState(btn, "error");
    throw error;
  } finally {
    if (btn) btn.disabled = false;
  }
}

function safeFormatDateTime(value) {
  if (!value) return "";
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return String(value);
  try {
    return formatDateTime(dt, { dateStyle: "short", timeStyle: "short" });
  } catch {
    return dt.toLocaleString();
  }
}

function getOrCreateDeviceId() {
  try {
    const existing = localStorage.getItem(DEVICE_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) return existing;
    const created = `web_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`;
    localStorage.setItem(DEVICE_STORAGE_KEY, created);
    return created;
  } catch {
    return "web_session_device";
  }
}

function makeIdempotencyKey() {
  try {
    return `cur_${crypto.randomUUID()}`;
  } catch {
    return `cur_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

function percentText(ratio) {
  return `${Math.round(Math.max(0, Math.min(1, Number(ratio || 0))) * 100)}%`;
}

function isAdminAccount(account) {
  if (!account) return false;
  if (account.is_super_admin) return true;
  const role = String(account.role || "").toLowerCase();
  return role === "admin" || role === "super_admin";
}

function safeExternalUrl(raw) {
  const value = String(raw || "").trim();
  if (!value) return "";
  try {
    const u = new URL(value, location.origin);
    if (u.protocol === "https:" || u.protocol === "http:") return u.href;
  } catch {
    // Ignore invalid URL
  }
  return "";
}

function exerciseTypeLabel(type) {
  return Object.hasOwn(EXERCISE_TYPE_LABELS, type) ? translate(EXERCISE_TYPE_LABELS, type) : String(type || "");
}

function masteryStateLabel(stateName) {
  return Object.hasOwn(MASTERY_STATE_LABELS, stateName) ? translate(MASTERY_STATE_LABELS, stateName) : String(stateName || "");
}

export function createCurriculumController({
  api,
  apiGet,
  getAccount,
  getSession,
  speakText,
  stopSpeech,
  syncLearningNow,
  openWrongBook,
  navigate,
} = {}) {
  const state = {
    accountId: "",
    activeView: "catalog", // catalog | detail | lesson | admin
    disabled: false,
    courses: [],
    levelTaxonomy: [],
    overview: null,
    filters: { language: "", level: "" },
    selectedCourseId: "",
    courseDetail: null,
    selectedLessonId: "",
    lessonDetail: null,
    drafts: new Map(), // exerciseId -> answer structure
    feedbackByExercise: new Map(), // exerciseId -> last submit result
    sentenceOrderSelections: new Map(), // exerciseId -> array of tileIds
    exerciseAudioMap: new Map(), // exerciseId -> spoken text (kept out of DOM attributes)
    dueReview: null, // active server-issued Task26 review ticket state
    dueReviewFeedback: null,
    adminData: null,
    bound: false,
    flushingOutbox: false,
    loading: false,
    deviceId: getOrCreateDeviceId(),
  };

  function el(id) {
    return document.getElementById(id);
  }

  function outboxKey(accountId = state.accountId) {
    return accountId ? `${OUTBOX_STORAGE_PREFIX}${accountId}` : "";
  }

  function snapshotKey(accountId = state.accountId) {
    return accountId ? `${SNAPSHOT_STORAGE_PREFIX}${accountId}` : "";
  }

  function readOutbox() {
    const key = outboxKey();
    if (!key) return [];
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function writeOutbox(items) {
    const key = outboxKey();
    if (!key) return;
    try {
      localStorage.setItem(key, JSON.stringify(items.slice(0, 80)));
    } catch {
      // Ignore storage quota errors cleanly
    }
    updateSyncPill();
  }

  function enqueueOutbox(item) {
    const existing = readOutbox();
    if (existing.some((x) => x.idempotencyKey === item.idempotencyKey)) return;
    existing.push({
      ...item,
      queuedAt: new Date().toISOString(),
    });
    writeOutbox(existing);
  }

  function saveSnapshot(partKey, data) {
    // Signed-in membership can expire offline. Only public levels may keep lesson bodies.
    if (data?.lesson && data.lesson.access !== "free") return;
    if (data?.course && data.course.access !== "free") return;
    const key = snapshotKey();
    if (!key) return;
    try {
      const current = JSON.parse(localStorage.getItem(key) || "{}");
      current[partKey] = data;
      localStorage.setItem(key, JSON.stringify(current));
    } catch {
      // Ignore storage quota errors
    }
  }

  function readSnapshot(partKey) {
    const key = snapshotKey();
    if (!key) return null;
    try {
      const current = JSON.parse(localStorage.getItem(key) || "{}");
      return current[partKey] || null;
    } catch {
      return null;
    }
  }

  function updateSyncPill() {
    const pill = el("curriculumSyncPill");
    const flushBtn = el("curriculumFlushSyncBtn");
    const items = readOutbox();
    if (flushBtn) flushBtn.hidden = items.length === 0;
    if (!pill) return;
    if (items.length > 0) {
      pill.textContent = uiText("syncPending", { count: items.length });
      pill.dataset.tone = "warning";
    } else if (typeof navigator !== "undefined" && navigator.onLine === false) {
      pill.textContent = uiText("syncOffline");
      pill.dataset.tone = "warning";
    } else {
      pill.textContent = uiText("syncReady");
      pill.dataset.tone = "success";
    }
  }

  function setStatusPill(text, tone = "info") {
    const pill = el("curriculumStatusPill");
    if (!pill) return;
    pill.textContent = text;
    pill.dataset.tone = tone;
  }

  function updateUrlState(view = state.activeView) {
    if (typeof window === "undefined" || typeof history === "undefined") return;
    if (!location.pathname.startsWith("/curriculum")) return;
    const url = new URL(location.href);
    url.pathname = "/curriculum";
    url.searchParams.delete("course");
    url.searchParams.delete("lesson");
    url.searchParams.delete("view");
    if (view === "detail" && state.selectedCourseId) {
      url.searchParams.set("course", state.selectedCourseId);
    } else if (view === "lesson" && state.selectedLessonId) {
      if (state.selectedCourseId) url.searchParams.set("course", state.selectedCourseId);
      url.searchParams.set("lesson", state.selectedLessonId);
    } else if (view === "admin") {
      url.searchParams.set("view", "admin");
    }
    const nextHref = `${url.pathname}${url.search}`;
    if (nextHref !== `${location.pathname}${location.search}`) {
      try {
        history.replaceState({ ...(history.state || {}) }, "", nextHref);
      } catch {
        // Ignore history restrictions
      }
    }
  }

  let decks;
  let deckLesson;
  const deckViews = new Map();

  function clearDecks() {
    decks?.dispose();
    decks = null;
    deckViews.clear();
    deckLesson = null;
  }

  function setView(viewName, { syncUrl = true } = {}) {
    if (viewName !== "lesson") clearDecks();
    state.activeView = viewName;
    const map = {
      catalog: "curriculumCatalogView",
      detail: "curriculumDetailView",
      lesson: "curriculumLessonView",
      admin: "curriculumAdminView",
    };
    for (const [key, id] of Object.entries(map)) {
      const node = el(id);
      if (!node) continue;
      const active = key === viewName && !state.disabled;
      node.classList.toggle("hidden", !active);
      node.hidden = !active;
    }
    const overviewCard = el("curriculumOverviewCard");
    if (overviewCard) {
      overviewCard.classList.toggle("hidden", state.disabled || viewName === "lesson");
    }
    if (syncUrl) updateUrlState(viewName);
  }

  function playJapaneseAudio(text, buttonEl = null) {
    const clean = String(text || "").trim();
    if (!clean || typeof speakText !== "function") return;
    if (buttonEl) {
      buttonEl.disabled = true;
      buttonEl.dataset.playing = "true";
    }
    const result = speakText(window, {
      session: getSession?.(),
      text: clean,
      lang: "ja-JP",
      rate: 0.95,
    });
    const release = () => {
      if (buttonEl) {
        buttonEl.disabled = false;
        delete buttonEl.dataset.playing;
      }
    };
    if (!result?.ok) {
      release();
      showToast(result?.message || commonText("speech.unavailable"), "error");
      return;
    }
    if (result.pending && typeof result.pending.then === "function") {
      result.pending
        .then((final) => {
          release();
          if (final && !final.ok && !final.cancelled) {
            showToast(final.code === "tts_auth_failed" ? commonText("error.tts_auth_failed") : final.message || commonText("speech.play"), "error");
          }
        })
        .catch(() => {
          release();
          showToast(commonText("speech.unavailable"), "error");
        });
    } else {
      window.setTimeout(release, 600);
    }
  }

  async function flushOutbox({ silent = false } = {}) {
    if (state.flushingOutbox || !state.accountId) return 0;
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      updateSyncPill();
      return 0;
    }
    const queue = readOutbox();
    if (!queue.length) {
      updateSyncPill();
      return 0;
    }
    state.flushingOutbox = true;
    let processed = 0;
    const remaining = [];
    try {
      for (const item of queue) {
        try {
          if (item.kind === "study") {
            await api(`/api/curriculum/lessons/${encodeURIComponent(item.lessonId)}/study`, {});
            processed += 1;
          } else if (item.kind === "submit") {
            const res = await api(`/api/curriculum/exercises/${encodeURIComponent(item.exerciseId)}/submit`, {
              answer: item.answer,
              attempt_idempotency_key: item.idempotencyKey,
              device_id: state.deviceId,
              response_ms: Number(item.responseMs || 0),
            });
            state.feedbackByExercise.set(item.exerciseId, res);
            processed += 1;
          }
        } catch (error) {
          const status = Number(error?.status || 0);
          // Drop non-retryable 4xx validation conflicts so one bad item never stalls the queue
          if (status >= 400 && status < 500 && status !== 429 && error?.code !== "curriculum_language_required") {
            if (!silent) showToast(error?.message || "部分离线提交被拒绝，已从待同步队列移除", "error");
          } else {
            remaining.push(item);
          }
        }
      }
      writeOutbox(remaining);
      if (processed > 0) {
        if (!silent) showToast(`已同步 ${processed} 条离线课程记录`, "success");
        await refreshActiveViewAfterSync();
      }
      return processed;
    } finally {
      state.flushingOutbox = false;
      updateSyncPill();
    }
  }

  async function refreshActiveViewAfterSync() {
    try {
      await loadOverviewAndCatalog();
      if (state.activeView === "detail" && state.selectedCourseId) {
        await openCourseDetail(state.selectedCourseId, { pushHistory: false });
      } else if (state.activeView === "lesson" && state.selectedLessonId) {
        await openLesson(state.selectedLessonId, { pushHistory: false });
      }
    } catch {
      // Best-effort post-sync UI refresh
    }
  }

  function renderOverview() {
    const metricsGrid = el("curriculumMetricsGrid");
    const planStrip = el("curriculumStudyPlanList");
    if (!metricsGrid || !planStrip) return;
    const ov = state.overview;
    if (!ov) {
      metricsGrid.innerHTML = "";
      planStrip.innerHTML = "";
      return;
    }
    const enrollments = Array.isArray(ov.enrollments) ? ov.enrollments : [];
    const totalCompleted = enrollments.reduce((s, c) => s + Number(c.progress?.completed_lessons || 0), 0);
    const totalLessons = enrollments.reduce((s, c) => s + Number(c.progress?.total_lessons || 0), 0);
    const avgCompletion = totalLessons > 0
      ? totalCompleted / totalLessons
      : (enrollments.length
          ? enrollments.reduce((s, c) => s + Number(c.progress?.completion_rate || 0), 0) / enrollments.length
          : 0);
    const avgAcc = enrollments.length
      ? Math.round((enrollments.reduce((s, c) => s + Number(c.progress?.practice_accuracy || 0), 0) / enrollments.length) * 100)
      : 0;
    const ms = ov.mastery_summary || {};
    const wrongItems = Array.isArray(ov.wrong_items) ? ov.wrong_items : [];
    const dueReviews = Array.isArray(ov.due_reviews) ? ov.due_reviews : [];

    metricsGrid.innerHTML = `
      <div class="cur-metric-tile">
        <span class="meta-line">${escapeHtml(uiText("metricCourses"))}</span>
        <strong class="tabular-nums">${escapeHtml(percentText(avgCompletion))}</strong>
        <span class="meta-line tabular-nums">${escapeHtml(uiText("completedLessonsDetail", { done: totalCompleted, total: totalLessons, acc: avgAcc }))}</span>
      </div>
      <div class="cur-metric-tile">
        <span class="meta-line">${escapeHtml(uiText("metricMastery"))}</span>
        <strong class="tabular-nums">${escapeHtml(String(Math.round(Number(ms.average_mastery || 0))))} / 100</strong>
        <span class="meta-line tabular-nums">${escapeHtml(uiText("masteryDetail", { studied: Number(ms.studied_points || 0), mastered: Number(ms.mastered_points || 0) }))}</span>
      </div>
      <div class="cur-metric-tile">
        <span class="meta-line">${escapeHtml(uiText("metricDueReview"))}</span>
        <strong class="tabular-nums">${escapeHtml(String(Number(ms.due_review_count || dueReviews.length || 0)))}</strong>
        <span class="meta-line">${dueReviews[0] ? escapeHtml(dueReviews[0].lesson_title || dueReviews[0].label || "") : "暂无到期课程复习项"}</span>
      </div>
      <div class="cur-metric-tile">
        <span class="meta-line">${escapeHtml(uiText("metricWrongBook"))}</span>
        <strong class="tabular-nums">${escapeHtml(String(wrongItems.length))}</strong>
        <span class="meta-line">${wrongItems[0] ? `最近：${escapeHtml(wrongItems[0].curriculum?.lesson_title || wrongItems[0].word || "")}` : "暂无课程错题记录"}</span>
      </div>
    `;

    const sp = ov.study_plan || {};
    const suggestions = Array.isArray(sp.suggestions) ? sp.suggestions : [];
    const profileLabel = sp.active_profile || "我";
    const planLabel = sp.configured
      ? `学习计划（${profileLabel}）：今日完成 ${Number(sp.today_total || 0)} / ${Number(sp.daily_goal || 0)} 题 · 今日复习 ${Number(sp.today_review || 0)} / ${Number(sp.review_goal || 0)} · 连续学习 ${Number(sp.streak_current || 0)} 天`
      : `学习档案「${profileLabel}」今日已计入学习计划统计 ${Number(sp.today_total || 0)} 题（可在学习计划中设定每日目标）：`;

    planStrip.innerHTML = `
      <p class="meta-line cur-plan-heading tabular-nums">${escapeHtml(planLabel)}</p>
      <div class="cur-plan-actions">
        ${dueReviews.length ? `
          <button class="primary cur-plan-chip" type="button" id="curriculumStartDueReviewBtn">
            进入 Task 26 到期复习（${dueReviews.length}）
          </button>
        ` : ""}
        ${suggestions.map((s, idx) => `
          <button class="button-secondary cur-plan-chip" type="button" data-cur-plan-idx="${idx}">
            ${escapeHtml(s.label || "")}
          </button>
        `).join("")}
      </div>
    `;

    el("curriculumStartDueReviewBtn")?.addEventListener("click", () => {
      void startDueReviewSession();
    });

    planStrip.querySelectorAll("[data-cur-plan-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.curPlanIdx);
        const item = suggestions[idx];
        if (!item) return;
        if (item.type === "review") {
          void startDueReviewSession();
          return;
        }
        if (item.type === "wrong_book" && typeof openWrongBook === "function") {
          openWrongBook(item.lesson_id ? { lessonId: item.lesson_id } : {});
          return;
        }
        if (item.lesson_id) {
          void openLesson(item.lesson_id, { courseId: item.course_id || "" });
        } else if (item.course_id) {
          void openCourseDetail(item.course_id);
        }
      });
    });
    renderDueReviewPanel();
  }

  function wireOrderControls(container, rerenderCb) {
    container.querySelectorAll("[data-order-exercise]").forEach((box) => {
      const exId = box.dataset.orderExercise;
      box.querySelectorAll("[data-add-tile]").forEach((tileBtn) => {
        tileBtn.addEventListener("click", () => {
          const list = [...(state.sentenceOrderSelections.get(exId) || [])];
          const tid = tileBtn.dataset.addTile;
          if (!list.includes(tid)) list.push(tid);
          state.sentenceOrderSelections.set(exId, list);
          state.drafts.set(exId, list);
          rerenderCb(exId);
        });
      });
      box.querySelectorAll("[data-remove-tile-idx]").forEach((chipBtn) => {
        chipBtn.addEventListener("click", () => {
          const idx = Number(chipBtn.dataset.removeTileIdx);
          const list = [...(state.sentenceOrderSelections.get(exId) || [])];
          list.splice(idx, 1);
          state.sentenceOrderSelections.set(exId, list);
          state.drafts.set(exId, list);
          rerenderCb(exId);
        });
      });
      box.querySelectorAll("[data-reset-tiles]").forEach((resetBtn) => {
        resetBtn.addEventListener("click", () => {
          state.sentenceOrderSelections.set(exId, []);
          state.drafts.set(exId, []);
          rerenderCb(exId);
        });
      });
    });
  }

  function renderDueReviewPanel() {
    const panel = el("curriculumDueReviewPanel");
    if (!panel) return;
    if (!state.dueReview?.exercise) {
      panel.classList.add("hidden");
      panel.hidden = true;
      panel.innerHTML = "";
      return;
    }
    panel.classList.remove("hidden");
    panel.hidden = false;
    const rev = state.dueReview;
    const ex = rev.exercise;
    const p = ex.payload || {};
    if (p.audio_text) state.exerciseAudioMap.set(ex.id, p.audio_text);
    const fb = state.dueReviewFeedback;
    panel.innerHTML = `
      <article class="cur-card cur-exercise-card cur-due-review-card" data-exercise-card="${escapeHtml(ex.id)}">
        <div class="cur-subbar">
          <div class="cur-badges">
            <span class="status-badge" data-tone="info">Task 26 间隔复习队列</span>
            <span class="cur-level-pill">${escapeHtml(rev.knowledge_label || rev.knowledge_id)}</span>
            <span class="meta-line">来源章节：${escapeHtml(rev.lesson_title || rev.lesson_id)}</span>
          </div>
          <button class="button-ghost" type="button" id="curriculumCloseDueReviewBtn">收起复习</button>
        </div>
        <p class="cur-ex-prompt">${escapeHtml(ex.prompt || "")}</p>
        ${ex.instruction ? `<p class="meta-line">${escapeHtml(ex.instruction)}</p>` : ""}
        ${p.audio_text ? `
          <div class="cur-listening-bar">
            <button class="button-secondary cur-review-audio-btn" type="button" data-ex-audio-id="${escapeHtml(ex.id)}">🔊 ${escapeHtml(uiText("playAudio"))}</button>
            ${p.transcript_hint ? `<span class="meta-line">${escapeHtml(p.transcript_hint)}</span>` : ""}
          </div>
        ` : ""}
        ${p.passage ? `<blockquote class="cur-reading-passage"><p class="cur-jp-text">${escapeHtml(p.passage)}</p></blockquote>` : ""}
        <div class="cur-ex-input-area">
          ${renderExerciseInput(ex)}
        </div>
        <div class="cur-ex-actions">
          <button class="primary" type="button" id="curriculumSubmitDueReviewBtn" ${fb ? "disabled" : ""}>提交复习作答</button>
          ${fb ? `<button class="button-secondary" type="button" id="curriculumNextDueReviewBtn">加载下一到期知识点</button>` : ""}
        </div>
        ${fb ? `
          <div class="cur-ex-feedback" data-tone="${fb.correct ? "success" : "error"}">
            <strong>${fb.correct ? "复习答对！间隔调度已顺延" : "复习有误（已更新间隔时间并记录错题）"}</strong>
            ${fb.mastery ? `<p class="meta-line tabular-nums">掌握度：${Math.round(Number(fb.mastery.score || 0))} 分 · 复习次数 ${Number(fb.mastery.review_count || 0)} · 下次到期 ${escapeHtml(safeFormatDateTime(fb.mastery.next_review_at))}</p>` : ""}
            ${fb.explanation ? `<p class="meta-line"><strong>解析：</strong>${escapeHtml(fb.explanation)}</p>` : ""}
          </div>
        ` : ""}
      </article>
    `;
    panel.querySelector("#curriculumCloseDueReviewBtn")?.addEventListener("click", () => {
      state.dueReview = null;
      state.dueReviewFeedback = null;
      renderDueReviewPanel();
    });
    panel.querySelectorAll(".cur-review-audio-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const text = state.exerciseAudioMap.get(btn.dataset.exAudioId || "") || "";
        playJapaneseAudio(text, btn);
      });
    });
    wireOrderControls(panel, () => renderDueReviewPanel());
    panel.querySelector("#curriculumSubmitDueReviewBtn")?.addEventListener("click", () => void handleSubmitDueReview());
    panel.querySelector("#curriculumNextDueReviewBtn")?.addEventListener("click", () => void startDueReviewSession());
  }

  async function startDueReviewSession() {
    setStatusPill("正在获取到期复习知识点…", "info");
    try {
      const langParam = state.filters.language ? `?language=${encodeURIComponent(state.filters.language)}` : "";
      const data = await apiGet(`/api/curriculum/reviews/next${langParam}`);
      state.dueReviewFeedback = null;
      if (!data?.review) {
        state.dueReview = null;
        renderDueReviewPanel();
        showToast("当前没有待到期的课程复习知识点", "success");
        setStatusPill(uiText("ready"), "info");
        return;
      }
      state.dueReview = data.review;
      renderDueReviewPanel();
      setStatusPill(uiText("ready"), "info");
    } catch (error) {
      setStatusPill(error?.message || "获取复习任务失败", "error");
      showToast(error?.message || "获取复习任务失败", "error");
    }
  }

  async function handleSubmitDueReview() {
    const rev = state.dueReview;
    if (!rev?.exercise) return;
    const btn = el("curriculumSubmitDueReviewBtn");
    const answer = readExerciseAnswerFromDom(rev.exercise);
    await runWithButtonFeedback(btn, async () => {
      try {
        const res = await api("/api/curriculum/reviews/submit", {
          ticket_id: rev.ticket_id,
          event_id: makeIdempotencyKey(),
          answer,
        });
        state.dueReviewFeedback = res;
        await loadOverviewAndCatalog();
        void syncLearningNow?.().catch?.(() => {});
        renderDueReviewPanel();
      } catch (error) {
        if (handleCourseLock(error)) return;
        showToast(error?.message || "提交复习作答失败", "error");
      }
    });
  }

  function renderLevelFilterOptions() {
    const levelSelect = el("curriculumLevelFilter");
    if (!levelSelect) return;
    const prevValue = state.filters.level;
    const lang = state.filters.language;
    const items = (state.levelTaxonomy || []).filter((lv) => !lang || lv.language === lang);
    levelSelect.innerHTML = `<option value="">${escapeHtml(uiText("anyLevel"))}</option>` + items.map((lv) => (
      `<option value="${escapeHtml(lv.code)}">${escapeHtml(lv.label)}</option>`
    )).join("");
    if (items.some((lv) => lv.code === prevValue)) {
      levelSelect.value = prevValue;
    } else {
      state.filters.level = "";
      levelSelect.value = "";
    }
  }

  function renderCatalog() {
    const list = el("curriculumCourseList");
    const empty = el("curriculumEmptyState");
    const summary = el("curriculumCatalogSummary");
    if (!list) return;
    renderLevelFilterOptions();

    const courses = Array.isArray(state.courses) ? state.courses : [];
    if (summary) summary.textContent = uiText("catalogSummary", { count: courses.length });
    if (empty) empty.classList.toggle("hidden", courses.length > 0);
    if (!courses.length) {
      list.innerHTML = "";
      return;
    }

    list.innerHTML = courses.map((c) => {
      const compPct = Math.round(Number(c.progress?.completion_rate || 0) * 100);
      const locked = c.access === "locked";
      const hasContinue = !locked && Boolean(c.progress?.last_lesson_id);
      const accessLabel = locked ? (c.language === "japanese" ? "needsJapanese" : "needsEnglish")
        : c.access === "member" ? "memberLevel" : "freeLevel";
      const lic = c.licensing || {};
      const objectives = Array.isArray(c.objectives) ? c.objectives.slice(0, 3) : [];
      return `
        <article class="cur-card cur-course-card" role="listitem" data-course-id="${escapeHtml(c.id)}">
          <div class="cur-course-top">
            <div class="cur-badges">
              <span class="status-badge">${escapeHtml(uiText(c.language === "japanese" ? "languageJa" : "languageEn"))}</span>
              <span class="cur-level-pill">${escapeHtml(c.level_label || c.level_code)}</span>
              <span class="meta-line">v${escapeHtml(c.version || "1.0.0")}</span>
            </div>
            <span class="meta-line tabular-nums">${Number(c.unit_count || 0)} 单元 · ${Number(c.lesson_count || 0)} 节 · ${Number(c.exercise_count || 0)} 题 · 约 ${Number(c.estimated_minutes || 0)} 分钟</span>
          </div>
          <h2>${escapeHtml(c.title)}</h2>
          <p class="cur-course-subtitle">${escapeHtml(c.subtitle || "")}</p>
          <p class="meta-line">${escapeHtml(c.description || "")}</p>
          ${objectives.length ? `
            <ul class="cur-objectives">
              ${objectives.map((o) => `<li>${escapeHtml(o)}</li>`).join("")}
            </ul>
          ` : ""}
          <div class="cur-course-meta-block">
            <p class="meta-line"><strong>适用人群：</strong>${escapeHtml(c.target_audience || "—")}</p>
            <p class="meta-line"><strong>内容授权：</strong>${escapeHtml(lic.provider || lic.author || "原创")} · ${escapeHtml(lic.license_type || "")}</p>
          </div>
          <div class="cur-progress-row">
            <div class="cur-progress-copy">
              <span class="meta-line tabular-nums">课程完成率：${compPct}%（${Number(c.progress?.completed_lessons || 0)} / ${Number(c.progress?.total_lessons || 0)} 节）</span>
              ${hasContinue ? `<span class="meta-line tabular-nums">练习平均正确率：${Math.round(Number(c.progress?.practice_accuracy || 0) * 100)}%</span>` : ""}
            </div>
            <progress class="cur-progress-bar" max="100" value="${compPct}"></progress>
          </div>
          <p class="meta-line" data-course-access="${escapeHtml(c.access || "")}">${escapeHtml(uiText(accessLabel))}</p>
          <div class="cur-course-actions">
            <button class="primary cur-open-course-btn" ${locked ? "disabled" : ""} type="button" data-open-course="${escapeHtml(c.id)}">
              ${escapeHtml(uiText(hasContinue ? "continueCourse" : "openCourse"))}
            </button>
            ${hasContinue ? `
              <button class="button-secondary" type="button" data-continue-lesson="${escapeHtml(c.progress.last_lesson_id)}" data-course-id="${escapeHtml(c.id)}">
                ${escapeHtml(uiText("resumeLesson"))}
              </button>
            ` : ""}
          </div>
        </article>
      `;
    }).join("");

    list.querySelectorAll("[data-open-course]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const courseId = btn.dataset.openCourse;
        if (courseId) void openCourseDetail(courseId);
      });
    });
    list.querySelectorAll("[data-continue-lesson]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const lessonId = btn.dataset.continueLesson;
        const courseId = btn.dataset.courseId || "";
        if (lessonId) void openLesson(lessonId, { courseId });
      });
    });
  }

  function renderCourseDetail() {
    const hero = el("curriculumDetailHero");
    const licenseCard = el("curriculumLicenseCard");
    const unitList = el("curriculumUnitList");
    const continueBtn = el("curriculumContinueBtn");
    const wrongBtn = el("curriculumDetailWrongBookBtn");
    const detail = state.courseDetail;
    if (!detail || !hero || !licenseCard || !unitList) return;

    const c = detail.course || {};
    const prog = detail.progress || {};
    const ms = detail.mastery_summary || {};
    const lic = c.licensing || {};
    const safeUrl = safeExternalUrl(lic.source_url);
    const compPct = Math.round(Number(prog.completion_rate || 0) * 100);
    const hasWrong = Array.isArray(state.overview?.wrong_items) && state.overview.wrong_items.some((w) => w.curriculum?.course_id === c.id);

    if (wrongBtn) {
      wrongBtn.classList.toggle("hidden", !hasWrong);
      wrongBtn.hidden = !hasWrong;
    }
    if (continueBtn) {
      const targetLesson = prog.continue_lesson_id || prog.recommended_next_lesson_id || "";
      continueBtn.disabled = !targetLesson;
      continueBtn.textContent = prog.enrolled ? uiText("continueCourse") : uiText("startCourse");
      continueBtn.onclick = () => {
        if (targetLesson) void openLesson(targetLesson, { courseId: c.id });
      };
    }

    hero.innerHTML = `
      <div class="cur-badges">
        <span class="status-badge">${escapeHtml(uiText(c.language === "japanese" ? "languageJa" : "languageEn"))}</span>
        <span class="cur-level-pill">${escapeHtml(c.level_label || c.level_code)}</span>
        <span class="meta-line">课程包版本 v${escapeHtml(c.version || "")}</span>
      </div>
      <h2>${escapeHtml(c.title)}</h2>
      <p>${escapeHtml(c.description || "")}</p>
      <div class="cur-detail-stats">
        <div class="cur-stat-box">
          <span class="meta-line">课程完成率</span>
          <strong class="tabular-nums">${compPct}%（${Number(prog.completed_lessons || 0)} / ${Number(prog.total_lessons || 0)} 节）</strong>
        </div>
        <div class="cur-stat-box">
          <span class="meta-line">知识点掌握度（Task 26）</span>
          <strong class="tabular-nums">${Math.round(Number(ms.average_mastery || 0))} / 100（已掌握 ${Number(ms.mastered_points || 0)} / ${Number(ms.knowledge_points_total || 0)}）</strong>
        </div>
        <div class="cur-stat-box">
          <span class="meta-line">练习历史正确率</span>
          <strong class="tabular-nums">${Math.round(Number(prog.practice_accuracy || 0) * 100)}%</strong>
        </div>
        <div class="cur-stat-box">
          <span class="meta-line">到期复习知识点</span>
          <strong class="tabular-nums">${Number(ms.due_review_points || 0)}</strong>
        </div>
      </div>
      ${Array.isArray(c.prerequisites) && c.prerequisites.length ? `
        <p class="meta-line"><strong>前置说明：</strong>${escapeHtml(c.prerequisites.join("；"))}</p>
      ` : ""}
    `;

    licenseCard.innerHTML = `
      <h3>内容来源、版权授权与适用范围说明</h3>
      <dl class="cur-license-grid">
        <div><dt>作者 / 教研</dt><dd>${escapeHtml(lic.author || "—")}</dd></div>
        <div><dt>来源方</dt><dd>${escapeHtml(lic.provider || "—")}</dd></div>
        <div><dt>授权类型</dt><dd>${escapeHtml(lic.license_type || "—")}（商业使用：${lic.commercial_allowed ? "允许" : "受限"} · 署名：${lic.attribution_required ? "必须署名" : "可选"}）</dd></div>
        <div><dt>来源校验摘要 (SHA-256)</dt><dd class="cur-mono">${escapeHtml(String(lic.content_sha256 || "").slice(0, 24))}…</dd></div>
      </dl>
      <p class="meta-line">${escapeHtml(lic.license_notice || "")}</p>
      ${lic.redistribution_notes ? `<p class="meta-line">再分发/适用边界：${escapeHtml(lic.redistribution_notes)}</p>` : ""}
      ${safeUrl ? `<p class="meta-line">来源参考：<a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(safeUrl)}</a></p>` : ""}
    `;

    const units = Array.isArray(detail.units) ? detail.units : [];
    unitList.innerHTML = units.map((u) => {
      const lessons = Array.isArray(u.lessons) ? u.lessons : [];
      return `
        <section class="cur-card cur-unit-card">
          <header class="cur-unit-header">
            <div>
              <h3>${escapeHtml(u.title)}</h3>
              <p class="meta-line">${escapeHtml(u.summary || "")}</p>
            </div>
            <span class="meta-line tabular-nums">约 ${Number(u.estimated_minutes || 0)} 分钟</span>
          </header>
          <div class="cur-lesson-list">
            ${lessons.map((l) => {
              const statusKey = l.status === "completed" ? "lessonCompleted" : l.status === "in_progress" ? "lessonInProgress" : "lessonNotStarted";
              const tone = l.status === "completed" ? "success" : l.status === "in_progress" ? "info" : "neutral";
              return `
                <div class="cur-lesson-row" data-lesson-id="${escapeHtml(l.id)}">
                  <div class="cur-lesson-row-main">
                    <div class="cur-lesson-row-title">
                      <strong>${escapeHtml(l.title)}</strong>
                      <span class="status-badge" data-tone="${tone}">${escapeHtml(uiText(statusKey))}</span>
                      ${!l.prerequisite_met ? `<span class="cur-lock-chip">前置未完成</span>` : ""}
                    </div>
                    <p class="meta-line">${escapeHtml(l.summary || "")}</p>
                    <p class="meta-line tabular-nums">
                      练习 ${Number(l.exercise_total || 0)} 题 · 达标要求 ${Math.round(Number(l.min_pass_accuracy || 0.6) * 100)}%
                      ${l.attempted_exercises > 0 ? ` · 当前最高正确率 ${Math.round(Number(l.best_accuracy || 0) * 100)}%（${Number(l.correct_exercises)}/${Number(l.total_exercises || l.exercise_total)}）` : ""}
                    </p>
                  </div>
                  <div class="cur-lesson-row-action">
                    <button class="${l.id === prog.continue_lesson_id ? "primary" : "button-secondary"} cur-enter-lesson-btn" type="button" data-enter-lesson="${escapeHtml(l.id)}">
                      ${l.status === "completed" ? "复习章节" : "进入学习"}
                    </button>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </section>
      `;
    }).join("");

    unitList.querySelectorAll("[data-enter-lesson]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const lid = btn.dataset.enterLesson;
        if (lid) void openLesson(lid, { courseId: c.id });
      });
    });
  }

  function renderContentBlock(block, idx) {
    const kind = String(block?.kind || "explanation");
    if (kind === "vocab_table") {
      const items = Array.isArray(block.items) ? block.items : [];
      return `
        <article class="cur-card cur-block-card">
          <h3>${escapeHtml(block.title || "词汇与例词")}</h3>
          <div class="cur-vocab-grid" data-vocabulary="${idx}">
            ${items.map((item, itemIdx) => `
              <div class="cur-vocab-item">
                <div class="cur-vocab-main">
                  <strong>${escapeHtml(item.term || "")}</strong>
                  <span class="meta-line">${escapeHtml(item.reading || "")}</span>
                  <span>${escapeHtml(item.meaning || "")}</span>
                </div>
                ${item.audio_text ? `
                  <button class="button-ghost cur-audio-btn" type="button" data-audio-text="${escapeHtml(item.audio_text)}" aria-label="播放 ${escapeHtml(item.term || "")} 发音">
                    🔊 朗读
                  </button>
                ` : ""}
              </div>
            `).join("")}
          </div>
        </article>
      `;
    }
    if (kind === "dialogue") {
      const lines = Array.isArray(block.lines) ? block.lines : [];
      return `
        <article class="cur-card cur-block-card">
          <h3>${escapeHtml(block.title || "情景对话")}</h3>
          <div class="cur-dialogue-list">
            ${lines.map((line) => `
              <div class="cur-dialogue-line">
                <div class="cur-dialogue-copy">
                  <span class="cur-speaker-tag">${escapeHtml(line.speaker || "对话")}</span>
                  <strong class="cur-jp-text">${escapeHtml(line.text || "")}</strong>
                  ${line.reading ? `<span class="meta-line">${escapeHtml(line.reading)}</span>` : ""}
                  ${line.translation ? `<span class="meta-line">${escapeHtml(line.translation)}</span>` : ""}
                </div>
                ${line.audio_text || line.text ? `
                  <button class="button-ghost cur-audio-btn" type="button" data-audio-text="${escapeHtml(line.audio_text || line.text)}">
                    🔊 听读
                  </button>
                ` : ""}
              </div>
            `).join("")}
          </div>
        </article>
      `;
    }
    return `
      <article class="cur-card cur-block-card ${kind === "summary" ? "cur-summary-block" : ""}">
        <h3>${escapeHtml(block.title || (kind === "summary" ? "要点小结" : `内容模块 ${idx + 1}`))}</h3>
        <p class="cur-prose">${escapeHtml(block.body || "")}</p>
      </article>
    `;
  }

  function initialAnswerForExercise(ex) {
    if (state.drafts.has(ex.id)) return state.drafts.get(ex.id);
    const saved = ex.last_attempt?.submitted_answer;
    if (saved !== undefined && saved !== null) return saved;
    return null;
  }

  function renderExerciseInput(ex) {
    const p = ex.payload || {};
    const draft = initialAnswerForExercise(ex);
    if (ex.exercise_type === "listening") {
      // Listening always includes audio playback + options
    }
    if (Array.isArray(p.options) && p.options.length > 0 && ex.exercise_type === "multi_choice") {
      const chosen = new Set(Array.isArray(draft) ? draft : (Array.isArray(draft?.option_ids) ? draft.option_ids : []));
      return `
        <div class="cur-options-list" role="group" aria-label="多选作答区">
          ${p.options.map((opt) => `
            <label class="cur-option-row">
              <input type="checkbox" name="cur-ex-${escapeHtml(ex.id)}" value="${escapeHtml(opt.id)}" ${chosen.has(opt.id) ? "checked" : ""} />
              <span>${escapeHtml(opt.text)}</span>
            </label>
          `).join("")}
        </div>
      `;
    }
    if (Array.isArray(p.options) && p.options.length > 0) {
      const chosen = typeof draft === "string" ? draft : String(draft?.option_id || "");
      return `
        <div class="cur-options-list" role="radiogroup" aria-label="单选作答区">
          ${p.options.map((opt) => `
            <label class="cur-option-row">
              <input type="radio" name="cur-ex-${escapeHtml(ex.id)}" value="${escapeHtml(opt.id)}" ${chosen === opt.id ? "checked" : ""} />
              <span>${escapeHtml(opt.text)}</span>
            </label>
          `).join("")}
        </div>
      `;
    }
    if (Array.isArray(p.left) && Array.isArray(p.right)) {
      const pairs = (draft && typeof draft === "object" && (draft.pairs || draft)) || {};
      return `
        <div class="cur-match-grid">
          ${p.left.map((leftItem) => `
            <div class="cur-match-row">
              <span class="cur-match-left">${escapeHtml(leftItem.text)}</span>
              <select class="clip-select cur-match-select" data-match-left="${escapeHtml(leftItem.id)}" aria-label="为 ${escapeHtml(leftItem.text)} 选择配对">
                <option value="">请选择对应释义…</option>
                ${p.right.map((rightItem) => `
                  <option value="${escapeHtml(rightItem.id)}" ${String(pairs[leftItem.id] || "") === rightItem.id ? "selected" : ""}>${escapeHtml(rightItem.text)}</option>
                `).join("")}
              </select>
            </div>
          `).join("")}
        </div>
      `;
    }
    if (Array.isArray(p.tiles)) {
      let selectedIds = state.sentenceOrderSelections.get(ex.id);
      if (!selectedIds) {
        selectedIds = Array.isArray(draft) ? [...draft] : (Array.isArray(draft?.tile_ids) ? [...draft.tile_ids] : []);
        state.sentenceOrderSelections.set(ex.id, selectedIds);
      }
      const tileMap = new Map(p.tiles.map((t) => [t.id, t]));
      const chosenSet = new Set(selectedIds);
      return `
        <div class="cur-order-builder" data-order-exercise="${escapeHtml(ex.id)}">
          <div class="cur-order-selected" aria-label="已排词序">
            ${selectedIds.length
              ? selectedIds.map((tid, idx) => `
                  <button class="cur-tile-chip is-selected" type="button" data-remove-tile-idx="${idx}" title="点击移除词块">${escapeHtml(tileMap.get(tid)?.text || tid)} ×</button>
                `).join("")
              : `<span class="meta-line">请按正确语序依次点击下方词块…</span>`}
          </div>
          <div class="cur-order-pool" aria-label="可选词块">
            ${p.tiles.map((t) => `
              <button class="button-secondary cur-tile-chip" type="button" data-add-tile="${escapeHtml(t.id)}" ${chosenSet.has(t.id) ? "disabled" : ""}>
                ${escapeHtml(t.text)}
              </button>
            `).join("")}
            <button class="button-ghost cur-order-reset-btn" type="button" data-reset-tiles="${escapeHtml(ex.id)}">清空重排</button>
          </div>
        </div>
      `;
    }
    const textVal = typeof draft === "string" ? draft : String(draft?.text || "");
    return `
      <div class="cur-fill-row">
        <input class="kb-title-input cur-fill-input" type="text" maxlength="240" data-fill-input="${escapeHtml(ex.id)}" value="${escapeHtml(textVal)}" placeholder="${escapeHtml(p.placeholder || "在此输入答案…")}" autocomplete="off" />
      </div>
    `;
  }

  function renderExerciseFeedbackHtml(ex) {
    const fb = state.feedbackByExercise.get(ex.id);
    if (fb?.queuedOffline) {
      return `
        <div class="cur-ex-feedback" data-tone="warning">
          <strong>${escapeHtml(uiText("answerOfflineQueued"))}</strong>
        </div>
      `;
    }
    if (fb) {
      const m = fb.mastery;
      return `
        <div class="cur-ex-feedback" data-tone="${fb.correct ? "success" : "error"}">
          <div class="cur-ex-feedback-head">
            <strong>${escapeHtml(fb.correct ? uiText("answerCorrect", { points: fb.score_awarded }) : uiText("answerWrong"))}</strong>
            ${m ? `<span class="meta-line tabular-nums">知识点掌握度：${Math.round(Number(m.score || 0))} 分（${escapeHtml(masteryStateLabel(m.state))}）</span>` : ""}
          </div>
          ${!fb.correct && fb.correct_answer ? `<p><strong>参考答案：</strong>${escapeHtml(fb.correct_answer)}</p>` : ""}
          ${fb.explanation ? `<p class="meta-line"><strong>解析：</strong>${escapeHtml(fb.explanation)}</p>` : ""}
          ${!fb.correct && fb.wrong_record_id ? `
            <div class="cur-ex-feedback-actions">
              <button class="button-secondary cur-jump-wrong-btn" type="button">前往错题本巩固（可返回本章节）</button>
            </div>
          ` : ""}
        </div>
      `;
    }
    if (ex.last_attempt) {
      return `
        <div class="cur-ex-feedback" data-tone="${ex.last_attempt.correct ? "success" : "info"}">
          <span class="meta-line">上次记录：${ex.last_attempt.correct ? "已答对" : "上次答错，建议再次作答巩固"}（${escapeHtml(safeFormatDateTime(ex.last_attempt.created_at))}）</span>
        </div>
      `;
    }
    return "";
  }

  function readExerciseAnswerFromDom(ex) {
    const card = document.querySelector(`[data-exercise-card="${CSS.escape(ex.id)}"]`);
    if (!card) return null;
    const p = ex.payload || {};
    if (Array.isArray(p.options) && p.options.length > 0 && ex.exercise_type === "multi_choice") {
      return [...card.querySelectorAll("input[type=checkbox]:checked")].map((i) => i.value);
    }
    if (Array.isArray(p.options) && p.options.length > 0) {
      const checked = card.querySelector("input[type=radio]:checked");
      return checked ? checked.value : "";
    }
    if (Array.isArray(p.left) && Array.isArray(p.right)) {
      const pairs = {};
      card.querySelectorAll("[data-match-left]").forEach((sel) => {
        pairs[sel.dataset.matchLeft] = sel.value;
      });
      return { pairs };
    }
    if (Array.isArray(p.tiles)) {
      return [...(state.sentenceOrderSelections.get(ex.id) || [])];
    }
    const input = card.querySelector("[data-fill-input]");
    return input ? input.value : "";
  }

  function renderLesson() {
    const head = el("curriculumLessonHead");
    const prereqBanner = el("curriculumPrereqBanner");
    const contentEl = el("curriculumLessonContent");
    const ackHint = el("curriculumStudyAckHint");
    const scoreSummary = el("curriculumExerciseScoreSummary");
    const exList = el("curriculumExerciseList");
    const reviewTasks = el("curriculumLessonReviewTasks");
    const completeStatus = el("curriculumCompleteStatusText");
    const completeBtn = el("curriculumCompleteLessonBtn");
    const prevBtn = el("curriculumPrevLessonBtn");
    const nextBtn = el("curriculumNextLessonBtn");
    const errEl = el("curriculumLessonActionError");
    const data = state.lessonDetail;
    if (!data || !head || !contentEl || !exList) return;

    const l = data.lesson || {};
    const prog = data.progress || {};
    const masteryList = Array.isArray(data.mastery) ? data.mastery : [];

    if (errEl) {
      errEl.textContent = "";
      errEl.classList.add("hidden");
    }

    if (prevBtn) {
      prevBtn.disabled = !l.prev_lesson?.id;
      prevBtn.onclick = () => {
        if (l.prev_lesson?.id) void openLesson(l.prev_lesson.id, { courseId: l.course_id });
      };
    }
    if (nextBtn) {
      nextBtn.disabled = !l.next_lesson?.id;
      nextBtn.onclick = () => {
        if (l.next_lesson?.id) void openLesson(l.next_lesson.id, { courseId: l.course_id });
      };
    }

    const statusKey = prog.status === "completed" ? "lessonCompleted" : prog.status === "in_progress" ? "lessonInProgress" : "lessonNotStarted";
    const statusTone = prog.status === "completed" ? "success" : prog.status === "in_progress" ? "info" : "neutral";
    head.innerHTML = `
      <div class="cur-badges">
        <span class="meta-line">${escapeHtml(l.course_title || "")} · ${escapeHtml(l.unit_title || "")}</span>
        <span class="status-badge" data-tone="${statusTone}">${escapeHtml(uiText(statusKey))}</span>
      </div>
      <h2>${escapeHtml(l.title || "")}</h2>
      <p>${escapeHtml(l.summary || "")}</p>
      ${Array.isArray(l.objectives) && l.objectives.length ? `
        <ul class="cur-objectives">
          ${l.objectives.map((o) => `<li>${escapeHtml(o)}</li>`).join("")}
        </ul>
      ` : ""}
      ${masteryList.length ? `
        <div class="cur-lesson-mastery-pills">
          ${masteryList.map((m) => `
            <span class="cur-level-pill tabular-nums">${escapeHtml(m.knowledge_id)}：${Math.round(Number(m.score || 0))} 分 (${escapeHtml(masteryStateLabel(m.state))})</span>
          `).join("")}
        </div>
      ` : ""}
    `;

    if (prereqBanner) {
      const blocked = Boolean(l.prerequisite_lesson_id && !l.prerequisite_met);
      prereqBanner.classList.toggle("hidden", !blocked);
      prereqBanner.innerHTML = blocked
        ? `<strong>前置学习提示：</strong><span>你可以先预习与试做本题，但需先完成前置章节后才能标记本节完成。</span>`
        : "";
    }

    const blocks = Array.isArray(l.content_blocks) ? l.content_blocks : [];
    if (deckLesson !== l.id) clearDecks();
    decks?.dispose();
    contentEl.innerHTML = blocks.map((b, i) => renderContentBlock(b, i)).join("");
    if (l.language === "japanese") {
      deckLesson = l.id;
      decks = mountVocabulary(contentEl, blocks, playJapaneseAudio, deckViews);
    }
    contentEl.querySelectorAll(".cur-audio-btn").forEach((btn) => {
      btn.addEventListener("click", () => playJapaneseAudio(btn.dataset.audioText || "", btn));
    });

    if (ackHint) {
      ackHint.textContent = prog.study_read_at
        ? uiText("studiedAck", { time: safeFormatDateTime(prog.study_read_at) })
        : uiText("studiedNone");
    }

    const exercises = Array.isArray(data.exercises) ? data.exercises : [];
    if (scoreSummary) {
      scoreSummary.textContent = `已作答 ${Number(prog.attempted_exercises || 0)} / ${exercises.length} 题 · 答对 ${Number(prog.correct_exercises || 0)} 题 · 达标要求 ${Math.round(Number(l.min_pass_accuracy ?? 0.6) * 100)}%`;
    }

    exList.innerHTML = exercises.map((ex, idx) => {
      const p = ex.payload || {};
      if (p.audio_text) state.exerciseAudioMap.set(ex.id, p.audio_text);
      const answered = Boolean(state.feedbackByExercise.get(ex.id) || ex.last_attempt);
      return `
        <article class="cur-card cur-exercise-card" data-exercise-card="${escapeHtml(ex.id)}">
          <header class="cur-ex-head">
            <div class="cur-badges">
              <span class="cur-ex-index">第 ${idx + 1} 题</span>
              <span class="status-badge">${escapeHtml(exerciseTypeLabel(ex.exercise_type))}</span>
              <span class="cur-level-pill">${escapeHtml(ex.knowledge_label || ex.knowledge_id)}</span>
            </div>
            <span class="meta-line tabular-nums">${Number(ex.points || 10)} 分</span>
          </header>
          <p class="cur-ex-prompt">${escapeHtml(ex.prompt || "")}</p>
          ${ex.instruction ? `<p class="meta-line">${escapeHtml(ex.instruction)}</p>` : ""}
          ${p.audio_text ? `
            <div class="cur-listening-bar">
              <button class="button-secondary cur-ex-audio-btn" type="button" data-ex-audio-id="${escapeHtml(ex.id)}">🔊 ${escapeHtml(uiText("playAudio"))}</button>
              ${p.transcript_hint ? `<span class="meta-line">${escapeHtml(p.transcript_hint)}</span>` : ""}
            </div>
          ` : ""}
          ${p.passage ? `
            <blockquote class="cur-reading-passage">
              <p class="cur-jp-text">${escapeHtml(p.passage)}</p>
              ${p.passage_translation && answered ? `<p class="meta-line">${escapeHtml(p.passage_translation)}</p>` : ""}
            </blockquote>
          ` : ""}
          <div class="cur-ex-input-area">
            ${renderExerciseInput(ex)}
          </div>
          <div class="cur-ex-actions">
            <button class="primary cur-submit-ex-btn" type="button" data-submit-ex="${escapeHtml(ex.id)}">
              ${escapeHtml(uiText(ex.last_attempt ? "resubmitAnswer" : "submitAnswer"))}
            </button>
          </div>
          <div class="cur-ex-feedback-slot" id="curFeedback-${escapeHtml(ex.id)}">
            ${renderExerciseFeedbackHtml(ex)}
          </div>
        </article>
      `;
    }).join("");

    exList.querySelectorAll(".cur-ex-audio-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const text = state.exerciseAudioMap.get(btn.dataset.exAudioId || "") || "";
        playJapaneseAudio(text, btn);
      });
    });
    exList.querySelectorAll(".cur-jump-wrong-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (typeof openWrongBook === "function") openWrongBook({ lessonId: l.id });
      });
    });

    // Wire sentence_order builder controls cleanly via shared helper
    wireOrderControls(exList, rerenderSingleOrderExercise);

    // Wire draft tracking on change/input
    exercises.forEach((ex) => {
      const card = exList.querySelector(`[data-exercise-card="${CSS.escape(ex.id)}"]`);
      if (!card) return;
      card.addEventListener("change", () => {
        state.drafts.set(ex.id, readExerciseAnswerFromDom(ex));
      });
      const fill = card.querySelector("[data-fill-input]");
      if (fill) {
        fill.addEventListener("input", () => {
          state.drafts.set(ex.id, fill.value);
        });
      }
    });

    exList.querySelectorAll("[data-submit-ex]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const exId = btn.dataset.submitEx;
        const ex = exercises.find((e) => e.id === exId);
        if (ex) void handleSubmitExercise(ex, btn);
      });
    });

    const tasks = Array.isArray(l.review_tasks) ? l.review_tasks : [];
    if (reviewTasks) {
      reviewTasks.innerHTML = tasks.length
        ? `<h3>章节总结与复习任务</h3><ul class="cur-objectives">${tasks.map((task) => `<li>${escapeHtml(task)}</li>`).join("")}</ul>`
        : "";
    }
    if (completeStatus) {
      completeStatus.textContent = prog.status === "completed"
        ? `本节已完成（最高正确率 ${Math.round(Number(prog.best_accuracy || 0) * 100)}%）。${l.next_lesson ? `可继续学习「${l.next_lesson.title}」。` : ""}`
        : `完成全部 ${exercises.length} 题且正确率 ≥ ${Math.round(Number(l.min_pass_accuracy ?? 0.6) * 100)}% 后可标记本节完成。`;
    }
    if (completeBtn) {
      completeBtn.textContent = prog.status === "completed" ? "已达标完成（点击再次校验）" : uiText("completeLessonBtn");
    }
  }

  function rerenderSingleOrderExercise(exId) {
    const ex = state.lessonDetail?.exercises?.find((e) => e.id === exId);
    const card = document.querySelector(`[data-exercise-card="${CSS.escape(exId)}"]`);
    if (!ex || !card) return;
    const area = card.querySelector(".cur-ex-input-area");
    if (!area) return;
    area.innerHTML = renderExerciseInput(ex);
    const box = area.querySelector("[data-order-exercise]");
    if (!box) return;
    box.querySelectorAll("[data-add-tile]").forEach((tileBtn) => {
      tileBtn.addEventListener("click", () => {
        const list = [...(state.sentenceOrderSelections.get(exId) || [])];
        const tid = tileBtn.dataset.addTile;
        if (!list.includes(tid)) list.push(tid);
        state.sentenceOrderSelections.set(exId, list);
        state.drafts.set(exId, list);
        rerenderSingleOrderExercise(exId);
      });
    });
    box.querySelectorAll("[data-remove-tile-idx]").forEach((chipBtn) => {
      chipBtn.addEventListener("click", () => {
        const idx = Number(chipBtn.dataset.removeTileIdx);
        const list = [...(state.sentenceOrderSelections.get(exId) || [])];
        list.splice(idx, 1);
        state.sentenceOrderSelections.set(exId, list);
        state.drafts.set(exId, list);
        rerenderSingleOrderExercise(exId);
      });
    });
    box.querySelectorAll("[data-reset-tiles]").forEach((resetBtn) => {
      resetBtn.addEventListener("click", () => {
        state.sentenceOrderSelections.set(exId, []);
        state.drafts.set(exId, []);
        rerenderSingleOrderExercise(exId);
      });
    });
  }

  async function handleSubmitExercise(ex, btn) {
    const answer = readExerciseAnswerFromDom(ex);
    state.drafts.set(ex.id, answer);
    const errEl = el("curriculumLessonActionError");
    if (errEl) {
      errEl.textContent = "";
      errEl.classList.add("hidden");
    }
    const idempotencyKey = makeIdempotencyKey();

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      enqueueOutbox({
        kind: "submit",
        exerciseId: ex.id,
        lessonId: state.selectedLessonId,
        answer,
        idempotencyKey,
      });
      state.feedbackByExercise.set(ex.id, { queuedOffline: true });
      const slot = document.getElementById(`curFeedback-${ex.id}`);
      if (slot) slot.innerHTML = renderExerciseFeedbackHtml(ex);
      return;
    }

    await runWithButtonFeedback(btn, async () => {
      try {
        const result = await api(`/api/curriculum/exercises/${encodeURIComponent(ex.id)}/submit`, {
          answer,
          attempt_idempotency_key: idempotencyKey,
          device_id: state.deviceId,
          response_ms: 0,
        });
        state.feedbackByExercise.set(ex.id, result);
        if (state.lessonDetail) {
          if (result.lesson_progress) state.lessonDetail.progress = result.lesson_progress;
          const targetEx = (state.lessonDetail.exercises || []).find((item) => item.id === ex.id);
          if (targetEx) {
            targetEx.last_attempt = {
              correct: Boolean(result.correct),
              score_awarded: Number(result.score_awarded || 0),
              submitted_answer: answer,
              created_at: new Date().toISOString(),
            };
          }
          if (result.mastery) {
            const list = Array.isArray(state.lessonDetail.mastery) ? state.lessonDetail.mastery : [];
            const idx = list.findIndex((m) => m.knowledge_id === ex.knowledge_id);
            const nextEntry = { knowledge_id: ex.knowledge_id, ...result.mastery };
            if (idx >= 0) list[idx] = nextEntry;
            else list.push(nextEntry);
            state.lessonDetail.mastery = list;
          }
        }
        renderLesson();
        // Refresh catalog/overview metrics silently so dashboard/detail stay accurate
        void loadOverviewAndCatalog().catch(() => {});
      } catch (error) {
        if (!error?.status && typeof navigator !== "undefined") {
          enqueueOutbox({
            kind: "submit",
            exerciseId: ex.id,
            lessonId: state.selectedLessonId,
            answer,
            idempotencyKey,
          });
          state.feedbackByExercise.set(ex.id, { queuedOffline: true });
          const slot = document.getElementById(`curFeedback-${ex.id}`);
          if (slot) slot.innerHTML = renderExerciseFeedbackHtml(ex);
          return;
        }
        if (handleCourseLock(error)) return;
        const message = error?.message || "提交失败，请检查作答内容";
        if (errEl) {
          errEl.textContent = message;
          errEl.classList.remove("hidden");
        }
        showToast(message, "error");
      }
    });
  }

  function handleCourseLock(error) {
    if (error?.code !== "curriculum_language_required") return false;
    clearDecks();
    state.lessonDetail = null;
    state.courseDetail = null;
    state.dueReview = null;
    state.dueReviewFeedback = null;
    state.selectedLessonId = "";
    state.selectedCourseId = "";
    for (const id of ["curriculumLessonContent", "curriculumExerciseList", "curriculumLessonReviewTasks", "curriculumLessonHead"]) {
      el(id)?.replaceChildren();
    }
    renderDueReviewPanel();
    setView("catalog");
    void loadOverviewAndCatalog().catch(() => {});
    showToast(error.message, "warning");
    return true;
  }

  async function handleMarkStudied() {
    const lessonId = state.selectedLessonId;
    if (!lessonId) return;
    const btn = el("curriculumMarkStudiedBtn");
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      enqueueOutbox({ kind: "study", lessonId, idempotencyKey: makeIdempotencyKey() });
      showToast(uiText("syncOffline"), "warning");
      return;
    }
    await runWithButtonFeedback(btn, async () => {
      try {
        const res = await api(`/api/curriculum/lessons/${encodeURIComponent(lessonId)}/study`, {});
        if (state.lessonDetail?.progress) {
          state.lessonDetail.progress.study_read_at = res.studied_at || state.lessonDetail.progress.study_read_at;
          if (state.lessonDetail.progress.status === "not_started") {
            state.lessonDetail.progress.status = "in_progress";
          }
        }
        const ackHint = el("curriculumStudyAckHint");
        if (ackHint && state.lessonDetail?.progress?.study_read_at) {
          ackHint.textContent = uiText("studiedAck", { time: safeFormatDateTime(state.lessonDetail.progress.study_read_at) });
        }
        const headBadge = el("curriculumLessonHead")?.querySelector(".status-badge");
        if (headBadge && state.lessonDetail?.progress?.status === "in_progress") {
          headBadge.dataset.tone = "info";
          headBadge.textContent = uiText("lessonInProgress");
        }
        showToast("已记录章节学习进度", "success");
      } catch (error) {
        if (handleCourseLock(error)) return;
        showToast(error?.message || "记录学习进度失败", "error");
      }
    });
  }

  async function handleCompleteLesson() {
    const lessonId = state.selectedLessonId;
    if (!lessonId) return;
    const btn = el("curriculumCompleteLessonBtn");
    const errEl = el("curriculumLessonActionError");
    if (errEl) {
      errEl.textContent = "";
      errEl.classList.add("hidden");
    }
    await runWithButtonFeedback(btn, async () => {
      try {
        const res = await api(`/api/curriculum/lessons/${encodeURIComponent(lessonId)}/complete`, {});
        if (res.lesson_progress && state.lessonDetail) {
          state.lessonDetail.progress = res.lesson_progress;
        }
        await loadOverviewAndCatalog();
        void syncLearningNow?.().catch?.(() => {});
        renderLesson();
        showToast(uiText("lessonCompletePass"), "success");
      } catch (error) {
        if (handleCourseLock(error)) return;
        const message = error?.message || "尚不满足章节完成条件";
        if (errEl) {
          errEl.textContent = message;
          errEl.classList.remove("hidden");
        }
        showToast(message, "error");
      }
    });
  }

  async function loadOverviewAndCatalog() {
    const params = new URLSearchParams();
    if (state.filters.language) params.set("language", state.filters.language);
    if (state.filters.level) params.set("level", state.filters.level);
    const coursesUrl = params.toString() ? `/api/curriculum/courses?${params.toString()}` : "/api/curriculum/courses";
    const [overviewData, catalogData] = await Promise.all([
      apiGet("/api/curriculum/overview"),
      apiGet(coursesUrl),
    ]);
    state.overview = overviewData;
    state.courses = Array.isArray(catalogData?.courses) ? catalogData.courses : [];
    state.levelTaxonomy = Array.isArray(catalogData?.level_taxonomy) ? catalogData.level_taxonomy : [];
    saveSnapshot("overview", overviewData);
    saveSnapshot("catalog", catalogData);
    renderOverview();
    renderCatalog();
  }

  async function openCourseDetail(courseId, { pushHistory = true } = {}) {
    state.selectedCourseId = String(courseId || "");
    setStatusPill(uiText("loading"), "info");
    try {
      const detail = await apiGet(`/api/curriculum/courses/${encodeURIComponent(state.selectedCourseId)}`);
      state.courseDetail = detail;
      saveSnapshot(`course:${state.selectedCourseId}`, detail);
      setView("detail", { syncUrl: pushHistory });
      renderCourseDetail();
      setStatusPill(uiText("ready"), "info");
    } catch (error) {
      if (handleCourseLock(error)) return;
      const cached = !error?.status && readSnapshot(`course:${state.selectedCourseId}`);
      if (cached) {
        state.courseDetail = cached;
        setView("detail", { syncUrl: pushHistory });
        renderCourseDetail();
        setStatusPill(uiText("syncOffline"), "warning");
        return;
      }
      setStatusPill(error?.message || "加载课程详情失败", "error");
      showToast(error?.message || "加载课程详情失败", "error");
    }
  }

  async function openLesson(lessonId, { courseId = "", pushHistory = true } = {}) {
    state.selectedLessonId = String(lessonId || "");
    if (courseId) state.selectedCourseId = courseId;
    setStatusPill(uiText("loading"), "info");
    try {
      const detail = await apiGet(`/api/curriculum/lessons/${encodeURIComponent(state.selectedLessonId)}`);
      state.lessonDetail = detail;
      if (detail.lesson?.course_id) state.selectedCourseId = detail.lesson.course_id;
      saveSnapshot(`lesson:${state.selectedLessonId}`, detail);
      setView("lesson", { syncUrl: pushHistory });
      renderLesson();
      setStatusPill(uiText("ready"), "info");
    } catch (error) {
      if (handleCourseLock(error)) return;
      const cached = !error?.status && readSnapshot(`lesson:${state.selectedLessonId}`);
      if (cached) {
        state.lessonDetail = cached;
        setView("lesson", { syncUrl: pushHistory });
        renderLesson();
        setStatusPill(uiText("syncOffline"), "warning");
        return;
      }
      setStatusPill(error?.message || "加载章节失败", "error");
      showToast(error?.message || "加载章节失败", "error");
    }
  }

  function renderAdminPacks() {
    const listEl = el("curriculumAdminPackList");
    const logEl = el("curriculumAdminAuditList");
    const data = state.adminData;
    if (!listEl || !logEl || !data) return;

    const packs = Array.isArray(data.packs) ? data.packs : [];
    listEl.innerHTML = packs.length
      ? packs.map((p) => `
          <div class="cur-admin-pack-row">
            <div>
              <strong>${escapeHtml(p.title)} (${escapeHtml(p.id)})</strong>
              <p class="meta-line tabular-nums">pack_key: ${escapeHtml(p.pack_key)} · v${escapeHtml(p.version)} (#${Number(p.version_num)}) · 状态：<strong>${escapeHtml(p.status)}</strong> · 授权：${escapeHtml(p.license_type)}</p>
              <p class="meta-line cur-mono">SHA-256: ${escapeHtml(String(p.content_sha256 || "").slice(0, 24))}…</p>
            </div>
            <div class="cur-admin-pack-actions">
              ${p.status === "active"
                ? `<button class="button-ghost danger-text" type="button" data-pack-status="disabled" data-pack-id="${escapeHtml(p.id)}">停用</button>`
                : `<button class="button-secondary" type="button" data-pack-status="active" data-pack-id="${escapeHtml(p.id)}">启用 / 回滚到此版本</button>`}
              ${p.status === "archived"
                ? `<button class="button-secondary" type="button" data-pack-rollback="${escapeHtml(p.id)}">回滚版本</button>`
                : ""}
            </div>
          </div>
        `).join("")
      : `<p class="meta-line">暂无已注册内容包。</p>`;

    listEl.querySelectorAll("[data-pack-status]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const packId = btn.dataset.packId;
        const nextStatus = btn.dataset.packStatus;
        await runWithButtonFeedback(btn, async () => {
          try {
            await api(`/api/admin/curriculum/packs/${encodeURIComponent(packId)}/status`, { status: nextStatus });
            showToast("内容包状态已更新", "success");
            await loadAdminPacks();
            await loadOverviewAndCatalog();
          } catch (error) {
            showToast(error?.message || "操作失败", "error");
          }
        });
      });
    });

    listEl.querySelectorAll("[data-pack-rollback]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const packId = btn.dataset.packRollback;
        await runWithButtonFeedback(btn, async () => {
          try {
            await api(`/api/admin/curriculum/packs/${encodeURIComponent(packId)}/rollback`, {});
            showToast("内容包已安全回滚并保留用户学习记录", "success");
            await loadAdminPacks();
            await loadOverviewAndCatalog();
          } catch (error) {
            showToast(error?.message || "回滚失败", "error");
          }
        });
      });
    });

    const logs = Array.isArray(data.audit_logs) ? data.audit_logs : [];
    logEl.innerHTML = logs.length
      ? logs.slice(0, 15).map((l) => `
          <div class="cur-admin-audit-row">
            <span><strong>${escapeHtml(l.action)}</strong> · ${escapeHtml(l.pack_id)} (${escapeHtml(l.from_version || "—")} → ${escapeHtml(l.to_version || "—")})</span>
            <span class="meta-line">${escapeHtml(safeFormatDateTime(l.created_at))}</span>
          </div>
        `).join("")
      : `<p class="meta-line">暂无变更审计记录。</p>`;
  }

  async function loadAdminPacks() {
    const statusEl = el("curriculumAdminStatus");
    if (statusEl) statusEl.textContent = "正在加载内容包列表…";
    try {
      const data = await apiGet("/api/admin/curriculum/packs");
      state.adminData = data;
      renderAdminPacks();
      if (statusEl) statusEl.textContent = `已加载 ${data.packs?.length || 0} 个版本记录`;
    } catch (error) {
      const msg = error?.message || "权限不足或加载失败";
      if (statusEl) statusEl.textContent = uiText("adminLoadFailed", { reason: msg });
      showToast(msg, "error");
    }
  }

  async function handleAdminImport() {
    const textarea = el("curriculumAdminPackJson");
    const btn = el("curriculumAdminImportBtn");
    const statusEl = el("curriculumAdminStatus");
    const raw = String(textarea?.value || "").trim();
    if (!raw) {
      if (statusEl) statusEl.textContent = "请先粘贴 JSON 内容包";
      return;
    }
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      if (statusEl) statusEl.textContent = "JSON 格式无效，请检查语法后重试";
      return;
    }
    await runWithButtonFeedback(btn, async () => {
      try {
        const res = await api("/api/admin/curriculum/packs/import", { pack: parsed });
        if (statusEl) statusEl.textContent = res.imported ? `已导入 ${res.pack?.id || ""}` : `内容包 ${res.pack?.id || ""} 已存在（幂等）`;
        await loadAdminPacks();
        await loadOverviewAndCatalog();
      } catch (error) {
        const msg = error?.message || "导入失败";
        if (statusEl) statusEl.textContent = msg;
        showToast(msg, "error");
      }
    });
  }

  function bindEvents() {
    if (state.bound) return;
    state.bound = true;

    el("curriculumBackBtn")?.addEventListener("click", () => {
      if (typeof stopSpeech === "function") stopSpeech(window);
      navigate?.("/select");
    });
    el("curriculumRefreshBtn")?.addEventListener("click", async () => {
      await flushOutbox();
      await show({ refresh: true });
    });
    el("curriculumOpenAdminBtn")?.addEventListener("click", async () => {
      setView("admin");
      await loadAdminPacks();
    });
    el("curriculumAdminBackBtn")?.addEventListener("click", () => {
      setView("catalog");
    });
    el("curriculumAdminRefreshBtn")?.addEventListener("click", () => void loadAdminPacks());
    el("curriculumAdminImportBtn")?.addEventListener("click", () => void handleAdminImport());
    el("curriculumFlushSyncBtn")?.addEventListener("click", () => void flushOutbox());
    el("curriculumDetailBackBtn")?.addEventListener("click", () => {
      setView("catalog");
    });
    el("curriculumDetailWrongBookBtn")?.addEventListener("click", () => {
      if (typeof openWrongBook === "function") openWrongBook({});
    });
    el("curriculumLessonBackBtn")?.addEventListener("click", async () => {
      if (typeof stopSpeech === "function") stopSpeech(window);
      if (state.selectedCourseId) await openCourseDetail(state.selectedCourseId);
      else setView("catalog");
    });
    el("curriculumLessonWrongBookBtn")?.addEventListener("click", () => {
      if (typeof openWrongBook === "function") openWrongBook({ lessonId: state.selectedLessonId });
    });
    el("curriculumMarkStudiedBtn")?.addEventListener("click", () => void handleMarkStudied());
    el("curriculumCompleteLessonBtn")?.addEventListener("click", () => void handleCompleteLesson());

    el("curriculumLanguageFilter")?.addEventListener("change", (ev) => {
      state.filters.language = ev.target.value;
      renderLevelFilterOptions();
      void loadOverviewAndCatalog().catch(() => {});
    });
    el("curriculumLevelFilter")?.addEventListener("change", (ev) => {
      state.filters.level = ev.target.value;
      void loadOverviewAndCatalog().catch(() => {});
    });

    window.addEventListener("online", () => {
      updateSyncPill();
      void flushOutbox();
    });
    window.addEventListener("offline", () => {
      updateSyncPill();
    });
  }

  function applyAccountHeader() {
    const account = getAccount?.();
    const adminBtn = el("curriculumOpenAdminBtn");
    const isAdmin = isAdminAccount(account);
    if (adminBtn) {
      adminBtn.classList.toggle("hidden", !isAdmin);
      adminBtn.hidden = !isAdmin;
    }
  }

  async function show(options = {}) {
    bindEvents();
    const account = getAccount?.();
    const session = getSession?.();
    if (!session || !account) return;
    if (state.accountId !== String(account.id || "")) {
      clearDecks();
      state.accountId = String(account.id || "");
      state.drafts.clear();
      state.feedbackByExercise.clear();
      state.sentenceOrderSelections.clear();
      state.courseDetail = null;
      state.lessonDetail = null;
      state.dueReview = null;
      state.dueReviewFeedback = null;
      state.adminData = null;
    }
    applyAccountHeader();
    updateSyncPill();
    state.disabled = false;
    el("curriculumDisabledBanner")?.classList.add("hidden");
    setStatusPill(uiText("loading"), "info");

    await flushOutbox({ silent: true });

    const params = typeof location !== "undefined" ? new URLSearchParams(location.search) : new URLSearchParams();
    const targetLesson = options.lessonId || params.get("lesson") || "";
    const targetCourse = options.courseId || params.get("course") || "";
    const targetView = options.view || params.get("view") || "";

    try {
      await loadOverviewAndCatalog();
      if (targetView === "admin" && isAdminAccount(account)) {
        setView("admin");
        await loadAdminPacks();
      } else if (targetLesson) {
        await openLesson(targetLesson, { courseId: targetCourse, pushHistory: true });
      } else if (targetCourse) {
        await openCourseDetail(targetCourse, { pushHistory: true });
      } else {
        setView("catalog");
      }
      setStatusPill(uiText("ready"), "info");
    } catch (error) {
      if (error?.code === "curriculum_disabled") {
        state.disabled = true;
        el("curriculumDisabledBanner")?.classList.remove("hidden");
        setView("catalog", { syncUrl: false });
        setStatusPill(uiText("disabled"), "warning");
        return;
      }
      const cachedOverview = readSnapshot("overview");
      const cachedCatalog = readSnapshot("catalog");
      if (cachedOverview && cachedCatalog) {
        state.overview = cachedOverview;
        state.courses = cachedCatalog.courses || [];
        state.levelTaxonomy = cachedCatalog.level_taxonomy || [];
        renderOverview();
        renderCatalog();
        setView("catalog", { syncUrl: false });
        setStatusPill(uiText("syncOffline"), "warning");
        return;
      }
      setStatusPill(error?.message || "加载失败", "error");
    }
  }

  return {
    show,
    openCourse: (courseId) => openCourseDetail(courseId),
    openLesson: (lessonId, options = {}) => openLesson(lessonId, options),
    accountUpdated: () => {
      const nextId = String(getAccount?.()?.id || "");
      if (nextId !== state.accountId) {
        clearDecks();
        state.accountId = nextId;
        state.drafts.clear();
        state.feedbackByExercise.clear();
        state.sentenceOrderSelections.clear();
        state.courseDetail = null;
        state.lessonDetail = null;
        state.adminData = null;
      }
      applyAccountHeader();
      updateSyncPill();
    },
    clearAccountCache: () => {
      clearDecks();
      state.accountId = "";
      state.courses = [];
      state.overview = null;
      state.courseDetail = null;
      state.lessonDetail = null;
      state.dueReview = null;
      state.dueReviewFeedback = null;
      state.adminData = null;
      state.drafts.clear();
      state.feedbackByExercise.clear();
      state.sentenceOrderSelections.clear();
    },
  };
}

// Vocabulary presentation stays in the lazy curriculum entry, independent of grading.
const cardCopy = {
  cards: ["用词卡学习", "Study cards", "カードで学ぶ"],
  list: ["返回词表", "Word list", "一覧に戻る"],
  prev: ["上一张", "Previous", "前のカード"],
  next: ["下一张", "Next", "次のカード"],
  flip: ["翻转", "Flip", "めくる"],
  front: ["正面", "Front", "表"],
  back: ["背面", "Back", "裏"],
  listen: ["朗读", "Listen", "発音"],
};
const cardLabel = key => translate(cardCopy, key, {});

function spatialMotion() {
  return !prefersReducedMotion() && document.documentElement.dataset.p07Ui !== "disabled"
    && !(navigator.deviceMemory <= 2 || navigator.hardwareConcurrency <= 2 || navigator.connection?.saveData);
}

// The logical target is committed immediately. WAAPI only presents the path to it.
// Sample the running track at its own clock on interruption, including velocity.
function motionAxis(element, transform, position) {
  let running;
  function paint(value) {
    element.style.transform = transform(value);
    position = value;
  }
  function hold() {
    if (!running) return {position, velocity: 0};
    const {player, sample} = running;
    const state = sample((player.currentTime || 0) / 1000);
    player.cancel();
    running = null;
    paint(state.position);
    return state;
  }
  function settle(target, sample) {
    hold();
    paint(target);
    if (!sample || !element.animate || !spatialMotion() || sample(0).done) return;
    const frames = [];
    for (let ms = 0; ms < 800; ms += MOTION.sampleMs) {
      const state = sample(ms / 1000);
      if (state.done) break;
      frames.push({transform: transform(state.position)});
    }
    frames.push({transform: transform(target)});
    const player = element.animate(frames, {duration: (frames.length - 1) * MOTION.sampleMs});
    running = {player, sample};
    player.onfinish = () => { if (running?.player === player) running = null; };
  }
  paint(position);
  return {hold, paint, settle};
}

// Only neighbouring entries of this already-visible vocabulary block are reachable.
export function cardStep(index, count, dx, speed, width) {
  const direction = -Math.sign(dx);
  const far = Math.abs(dx) >= Math.min(112, width * 0.25);
  const flick = Math.abs(dx) >= MOTION.gesture.distance * 3 && Math.abs(speed) >= MOTION.gesture.fling;
  if ((!far && !flick) || dx * speed < 0 && Math.abs(speed) >= MOTION.gesture.fling) return 0;
  return index + direction >= 0 && index + direction < count ? direction : 0;
}

const chevron = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>';

function mountDeck(scope, list, items, state, play) {
  const block = list.parentElement;
  const heading = block.querySelector("h3");
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "button-secondary cur-switch";
  const header = document.createElement("div");
  header.className = "cur-vocab-head";
  heading.replaceWith(header);
  header.append(heading, toggle);
  const deck = document.createElement("div");
  deck.className = "cur-deck";
  deck.innerHTML = `
    <div class="cur-deck-meta">
      <span class="cur-position tabular-nums"></span>
      <button type="button" class="button-ghost cur-listen">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4 5 9H2v6h3l6 5zM15 9a4 4 0 0 1 0 6M18 5a9 9 0 0 1 0 14"/></svg>
        <span></span>
      </button>
    </div>
    <button type="button" class="button-ghost cur-window" aria-live="polite" aria-atomic="true">
      <span class="cur-strip"></span>
    </button>
    <div class="cur-deck-nav">
      <button type="button" class="button-secondary cur-prev">${chevron}<span></span></button>
      <button type="button" class="primary cur-turn"></button>
      <button type="button" class="button-secondary cur-next"><span></span>${chevron}</button>
    </div>`;
  list.before(deck);
  const viewport = deck.querySelector(".cur-window");
  const strip = deck.querySelector(".cur-strip");
  const turn = deck.querySelector(".cur-turn");
  const prev = deck.querySelector(".cur-prev");
  const next = deck.querySelector(".cur-next");
  const audio = deck.querySelector(".cur-listen");
  const position = deck.querySelector(".cur-position");
  let drag, frame, suppressClick;
  const slides = [];
  const slide = motionAxis(strip, n => `translate3d(${-n * 100}%,0,0)`, state.index);

  function buildSlides() {
    for (const [index, item] of items.entries()) {
      const slot = document.createElement("span");
      slot.className = "cur-slot";
      slot.innerHTML = `<span class="cur-sheet">
        <span class="cur-face" lang="ja"></span>
        <span class="cur-face cur-reverse"><strong lang="ja"></strong><span></span></span>
      </span>`;
      const sheet = slot.firstElementChild;
      const [front, back] = sheet.children;
      front.textContent = item.term;
      back.firstElementChild.textContent = item.reading;
      back.lastElementChild.textContent = item.meaning;
      strip.append(slot);
      const axis = motionAxis(sheet, angle => {
        const lift = Math.sin(angle * Math.PI / 180);
        return `perspective(1200px) scale(${1 - lift * lift * 0.055}) rotateY(${angle}deg)`;
      }, state.backs.has(index) ? 180 : 0);
      slides.push({slot, front, back, axis});
    }
  }

  function localize() {
    audio.querySelector("span").textContent = cardLabel("listen");
    prev.querySelector("span").textContent = cardLabel("prev");
    next.querySelector("span").textContent = cardLabel("next");
    turn.textContent = cardLabel("flip");
    update();
  }

  function update() {
    const {index, open, backs} = state;
    const action = cardLabel(open ? "list" : "cards");
    if (toggle.textContent !== action) toggle.textContent = action;
    if (list.hidden !== open) list.hidden = open;
    if (deck.hidden === open) deck.hidden = !open;
    if (!open) return;
    if (!slides.length) buildSlides();
    const item = items[index];
    const side = backs.has(index) ? "back" : "front";
    position.textContent = `${index + 1} / ${items.length}　${cardLabel(side)}`;
    for (const [i, {slot, front, back}] of slides.entries()) {
      slot.setAttribute("aria-hidden", String(i !== index));
      front.setAttribute("aria-hidden", String(backs.has(i)));
      back.setAttribute("aria-hidden", String(!backs.has(i)));
    }
    viewport.setAttribute("aria-label", [position.textContent, side === "front" ? item.term
      : [item.reading, item.meaning].filter(Boolean).join(" "), cardLabel("flip")].join(", "));
    audio.hidden = !item.audio_text;
    // Keep focus on the control when reaching an end, including for keyboard users.
    prev.setAttribute("aria-disabled", String(index === 0));
    next.setAttribute("aria-disabled", String(index === items.length - 1));
  }

  function move(step, speed = 0, width = viewport.clientWidth) {
    const from = slide.hold();
    state.index += step;
    if (step) update();
    const target = state.index;
    const track = createMotionTrack((from.position - target) * width, speed || from.velocity * width,
      {snaps: [0], min: -width, max: width});
    slide.settle(target, t => {
      const v = track(t);
      return {...v, position: target + v.position / width, velocity: v.velocity / width};
    });
  }

  function flip(change, speed = 0) {
    const {index, backs} = state;
    const axis = slides[index].axis;
    const from = axis.hold();
    if (change) {
      if (backs.has(index)) backs.delete(index);
      else backs.add(index);
      update();
    }
    const target = backs.has(index) ? 180 : 0;
    const pace = 0.62;
    axis.settle(target, t => {
      const v = springAt(t * pace, from.position, (speed || from.velocity) / pace, target);
      return {...v, velocity: v.velocity * pace};
    });
  }

  function release() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    const old = drag;
    drag = null;
    if (old?.node.hasPointerCapture(old.id)) old.node.releasePointerCapture(old.id);
    delete deck.dataset.dragging;
    return old;
  }

  function reset() {
    release();
    slide.settle(state.index);
    slides.forEach(({axis}, i) => axis.settle(state.backs.has(i) ? 180 : 0));
  }

  function begin(event) {
    if (drag || !event.isPrimary || event.button !== 0) return;
    const {currentTarget: node, clientX: x, clientY: y, pointerId: id} = event;
    suppressClick = null;
    if (event.pointerType !== "mouse" && Math.min(x, innerWidth - x) < MOTION.gesture.edge) {
      suppressClick = node;
      return;
    }
    const turning = node === turn;
    const sample = createVelocitySampler();
    sample(x, event.timeStamp);
    const width = viewport.clientWidth;
    if (!width) return;
    node.setPointerCapture(id);
    const axis = turning ? slides[state.index].axis : slide;
    drag = {x, y, id, node, width, turning, axis, sample, origin: axis.hold().position,
      scale: (state.backs.has(state.index) ? -1 : 1) * 180 / Math.min(160, width * 0.55)};
  }

  function follow(event) {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    drag.speed = drag.sample(event.clientX, event.timeStamp);
    if (!drag.active) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < MOTION.gesture.distance) return;
      suppressClick = drag.node;
      if (Math.abs(dx) <= Math.abs(dy)) return reset();
      drag.active = true;
      drag.spatial = spatialMotion();
      drag.sign = Math.sign(dx);
      deck.dataset.dragging = "true";
    }
    drag.dx = dx;
    if (!drag.spatial || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const {axis, origin, turning, dx, width, sign, scale} = drag;
      const first = Math.max(state.index - 1, 0);
      const last = Math.min(state.index + 1, items.length - 1);
      axis.paint(turning ? resistBounds(origin + dx * sign * scale, 0, 180, 10)
        : resistBounds(origin - dx / width, first, last, MOTION.physics.resistance / width));
    });
  }

  function end(event) {
    if (event.pointerId !== drag?.id) return;
    follow(event);
    const gesture = release();
    if (!gesture) return;
    const {turning, active, speed, dx, sign, scale, width} = gesture;
    if (!active) {
      if (!turning) move(0, 0, width);
      return;
    }
    if (turning) {
      const change = dx * sign > 0 && Math.abs(dx * scale) >= 90;
      flip(change, Math.max(-850, Math.min(850, speed * sign * scale)));
    } else {
      move(cardStep(state.index, items.length, dx, speed, width), -speed, width);
    }
  }

  for (const node of [viewport, turn]) {
    scope.listen(node, "pointerdown", begin);
    scope.listen(node, "pointermove", follow);
    scope.listen(node, "pointerup", end);
    for (const type of ["pointercancel", "lostpointercapture"]) {
      scope.listen(node, type, e => { if (e.pointerId === drag?.id) reset(); });
    }
    scope.listen(node, "click", e => {
      if (e.detail && suppressClick === node) { suppressClick = null; return; }
      if (!drag) flip(true);
    });
  }
  scope.listen(toggle, "click", () => {
    reset();
    state.open = !state.open;
    update();
  });
  scope.listen(audio, "click", () => play(items[state.index].audio_text, audio));
  function step(by) {
    if (drag) reset();
    if (items[state.index + by]) move(by);
  }
  scope.listen(prev, "click", () => step(-1));
  scope.listen(next, "click", () => step(1));
  scope.listen(window, "keydown", e => { if (drag && e.key === "Escape") reset(); });
  scope.listen(deck, "keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === "Escape") return reset();
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      if (!event.repeat) step(event.key === "ArrowLeft" ? -1 : 1);
    } else if (event.repeat && (event.key === "Enter" || event.key === " ")) event.preventDefault();
  });
  scope.listen(document, "aeris-language-change", localize);
  scope.listen(window, "blur", reset);
  scope.listen(window, "resize", reset);
  scope.listen(document, "visibilitychange", reset);
  scope.listen(window.matchMedia("(prefers-reduced-motion: reduce)"), "change", reset);
  scope.add(reset);
  localize();
  return reset;
}

// Keep only presentation state across a same-lesson render (e.g. after submitting).
function mountVocabulary(content, blocks, play, views) {
  const scope = createMotionScope();
  const resets = [];
  for (const list of content.querySelectorAll("[data-vocabulary]")) {
    const key = list.dataset.vocabulary;
    const items = blocks[key].items;
    if (!Array.isArray(items) || !items.length) continue;
    const state = views.get(key) || {index: 0, open: false, backs: new Set()};
    if (state.index >= items.length) state.index = 0;
    views.set(key, state);
    resets.push(mountDeck(scope, list, items, state, play));
  }
  const observer = new MutationObserver(() => resets.forEach(reset => reset()));
  observer.observe(document.getElementById("curriculumPage"), {attributes: true, attributeFilter: ["aria-hidden"]});
  observer.observe(document.documentElement, {attributes: true, attributeFilter: ["data-p07-ui", "data-android-reduced-motion"]});
  scope.add(() => observer.disconnect());
  return scope;
}
