import { t } from "../core/i18n.js?release=20261219-aeris-task62-fluid-navigation";
import { languageKey } from "../core/language-preference.js?release=20261219-aeris-task62-fluid-navigation";
import { safeStorageSet } from "../core/storage.js?release=20261219-aeris-task62-fluid-navigation";
import { $ } from "../core/ui.js?release=20261219-aeris-task62-fluid-navigation";
import { masteryStorageKey, parseIssuedQuestion } from "./mastery-state.js?release=20261219-aeris-task62-fluid-navigation";
import { homeWidgetStorageKey, legacyHomeWidgetStorageKey } from "../core/home-widget-layout.js?release=20261219-aeris-task62-fluid-navigation";
import {
  LANGUAGE_LABELS, filterWordsByLanguage, formatWordsForInput, limitText, profileStorageName,
  sanitizePendingAdvance,
} from "./quiz.js?release=20261219-aeris-task62-fluid-navigation";

export function createStudySession(host) {
  const {
    localStorage, sessionStorage, PROJECT_RUNTIME_MAX_AGE_MS, ACCOUNT_DATA_VERSION,
    STUDY_DATA_VERSION, projectRuntime, state, accountStorageId, projectRuntimeKey,
    offlineDraftStore, offlineOutbox,
  } = host;
  function wordDraftKey(language = state.quizLanguage, profile = state.profile) {
    const accountId = encodeURIComponent(String(state.account?.id || "no-account"));
    return `vocabWords:${accountId}:${language}:${profileStorageName(profile)}`;
  }

  function clearSavedWordDrafts(account = state.account) {
    const accountId = account?.id ? encodeURIComponent(String(account.id)) : "";
    const accountPrefix = accountId ? `vocabWords:${accountId}:` : "";
    const keysToRemove = [];
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index) || "";
      const legacySharedKey = /^vocabWords:(english|japanese):/.test(key);
      if (legacySharedKey || (accountPrefix && key.startsWith(accountPrefix))) keysToRemove.push(key);
    }
    keysToRemove.forEach((key) => localStorage.removeItem(key));
    ["english", "japanese"].forEach((language) => sessionStorage.removeItem(projectRuntimeKey(language, account)));
    projectRuntime.english = null;
    projectRuntime.japanese = null;
    host.projectRuntimeNeedsRestore = false;
    state.words = [];
    state.index = 0;
    state.score = 0;
    state.roundSkipped = 0;
    state.quizSession = "";
    state.roundActive = false;
    state.answerLocked = false;
    state.pendingAdvance = null;
    state.roundStartedAt = 0;
    state.roundId = "";
    if ($("wordInput")) $("wordInput").value = "";
  }

  function clearAccountLocalData(account = state.account) {
    if (!account?.id) return;
    const accountId = accountStorageId(account);
    const localPrefixes = [
      `vocabWords:${accountId}:`,
      `wrongBook:v${ACCOUNT_DATA_VERSION}:${accountId}:`,
      `achievements:v${ACCOUNT_DATA_VERSION}:${accountId}:`,
      `studyHistory:v${STUDY_DATA_VERSION}:${accountId}:`,
      `studyGoal:v${STUDY_DATA_VERSION}:${accountId}:`,
      `wrongRejudgeLog:v1:${accountId}:`,
      `toolPreferences:v1:${accountId}`,
      `learningPreferences:v1:${accountId}:`,
      `aiSuggestSettings:v2:${accountId}:`,
      `wyjWorkflowCloudIds:v1:${accountId}`,
    ];
    const exactLocalKeys = [
      `vocabProfile:v${ACCOUNT_DATA_VERSION}:${accountId}`,
      `accountLocalDataMigrated:v${ACCOUNT_DATA_VERSION}:${accountId}`,
      `wyjLearningSync:v1:${encodeURIComponent(String(account.id))}`,
      masteryStorageKey(String(account.id)),
      languageKey(account.id),
      homeWidgetStorageKey(account.id),
      legacyHomeWidgetStorageKey(account.id),
      `aerisOfflineDrafts:v1:${accountId}`,
      `aerisOfflineOutbox:v1:${accountId}`,
      `aerisCloudClipboardCache:v1:${accountId}`,
      `aerisCurriculumOutbox:v1:${accountId}`,
      `aerisCurriculumSnapshot:v1:${accountId}`,
    ];
    const localKeys = [];
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index) || "";
      if (exactLocalKeys.includes(key) || localPrefixes.some((prefix) => key.startsWith(prefix))) localKeys.push(key);
    }
    localKeys.forEach((key) => localStorage.removeItem(key));
    ["english", "japanese"].forEach((language) => sessionStorage.removeItem(projectRuntimeKey(language, account)));
    clearSavedWordDrafts(account);
    if (typeof host.clipboardController !== "undefined") host.clipboardController?.clearAccountCache?.(String(account.id));
    if (typeof host.knowledgeController !== "undefined") host.knowledgeController?.clearAccountCache?.();
    if (typeof host.curriculumController !== "undefined") host.curriculumController?.clearAccountCache?.();
    if (typeof host.profileController !== "undefined") host.profileController?.clearAccountCache?.();
    if (typeof offlineDraftStore !== "undefined") offlineDraftStore?.clearOwner?.(String(account.id));
    if (typeof offlineOutbox !== "undefined") void offlineOutbox?.clearOwner?.(String(account.id));
  }

  function saveCurrentWordDraft() {
    const input = $("wordInput");
    if (!input || !host.currentProject || !state.account) return;
    safeStorageSet(localStorage, wordDraftKey(host.currentProject), input.value);
  }

  function loadCurrentWordDraft() {
    const input = $("wordInput");
    if (!input || !host.currentProject || !state.account) return;
    const key = wordDraftKey(host.currentProject);
    const saved = localStorage.getItem(key) || "";
    if (host.currentProject === "japanese" && /[|｜=＝]/u.test(saved)) {
      const normalized = formatWordsForInput(host.parseWordText(saved));
      input.value = normalized;
      safeStorageSet(localStorage, key, normalized);
      return;
    }
    input.value = saved;
  }

  function saveProjectRuntime() {
    if (!host.currentProject || !state.account?.id) return;
    const runtime = {
      account_id: String(state.account.id),
      language: host.currentProject,
      profile: state.profile,
      reviewKeys: [...state.reviewKeys],
      reviewAnswers: state.reviewAnswers,
      reviewFeedback: state.reviewFeedback,
      reviewSmartEnabled: state.reviewSmartEnabled,
      legacyQuestion: state.legacyQuestion,
      words: [...state.words],
      index: state.index,
      score: state.score,
      roundSkipped: state.roundSkipped,
      quizSession: state.quizSession,
      roundActive: state.roundActive,
      answerLocked: state.answerLocked,
      pendingAdvance: state.pendingAdvance,
      roundStartedAt: state.roundStartedAt,
      roundId: state.roundId,
      lastRound: state.lastRound,
      mode: state.mode,
      view: document.querySelector(".view.active")?.id || "setupView",
      savedAt: Date.now(),
    };
    projectRuntime[host.currentProject] = runtime;
    safeStorageSet(sessionStorage, projectRuntimeKey(host.currentProject), JSON.stringify(runtime));
    // Keep unsubmitted work in this document only, never in navigation storage.
    if (runtime.roundActive && !runtime.answerLocked) runtime.answerDraft = $("answerInput")?.value;
  }

  function loadProjectRuntime(language) {
    if (projectRuntime[language]?.profile===state.profile&&projectRuntime[language]?.account_id===String(state.account?.id||'')) return projectRuntime[language];
    const key = projectRuntimeKey(language);
    let runtime = null;
    try {
      runtime = JSON.parse(sessionStorage.getItem(key) || "null");
    } catch (_) {
      runtime = null;
    }
    const valid = runtime
      && runtime.language === language
      && runtime.profile === state.profile
      && runtime.account_id === String(state.account?.id||'')
      && Array.isArray(runtime.words)
      && Number.isFinite(Number(runtime.savedAt))
      && Date.now() - Number(runtime.savedAt) <= PROJECT_RUNTIME_MAX_AGE_MS;
    if (!valid) {
      sessionStorage.removeItem(key);
      return null;
    }
    runtime.legacyQuestion = parseIssuedQuestion(runtime.legacyQuestion,language);
    runtime.words = runtime.legacyQuestion ? [runtime.legacyQuestion.prompt]
      : filterWordsByLanguage(runtime.words.map((word) => limitText(word, 240)), language).slice(0, 500);
    runtime.index = Math.max(0, Math.min(Number.parseInt(runtime.index, 10) || 0, Math.max(0, runtime.words.length - 1)));
    runtime.score = Math.max(0, Math.min(Number.parseInt(runtime.score, 10) || 0, runtime.words.length));
    runtime.roundSkipped = Math.max(0, Math.min(Number.parseInt(runtime.roundSkipped, 10) || 0, runtime.words.length));
    runtime.mode = ["normal", "review-current", "review-history"].includes(runtime.mode) ? runtime.mode : "normal";
    runtime.view = ["setupView", "quizView", "wrongView", "achievementsView", "studyView"].includes(runtime.view) ? runtime.view : "setupView";
    runtime.quizSession = limitText(runtime.quizSession, 160);
    runtime.roundActive = Boolean(runtime.roundActive && runtime.words.length);
    runtime.roundStartedAt = runtime.roundActive && Number.isFinite(Number(runtime.roundStartedAt))
      ? Math.min(Date.now(), Math.max(0, Number(runtime.roundStartedAt)))
      : 0;
    runtime.roundId = limitText(runtime.roundId, 100) || (runtime.roundActive ? `${runtime.savedAt}-${language}` : "");
    runtime.reviewKeys = Array.isArray(runtime.reviewKeys) && runtime.reviewKeys.length === runtime.words.length
      ? runtime.reviewKeys.map(key => limitText(key,320)) : [];
    runtime.reviewAnswers = runtime.reviewAnswers && typeof runtime.reviewAnswers === 'object' ? runtime.reviewAnswers : {};
    runtime.pendingAdvance = runtime.roundActive ? sanitizePendingAdvance(runtime.pendingAdvance, runtime) : null;
    // Old runtimes only stored answerLocked and cannot prove which question was consumed.
    // Keeping the current question is safer than silently skipping it.
    runtime.answerLocked = Boolean(runtime.pendingAdvance);
    projectRuntime[language] = runtime;
    return runtime;
  }

  function unassignedLegacyRuntime(language=state.quizLanguage){
    if(!state.account?.id||!LANGUAGE_LABELS[language])return null;
    try{
      const value=JSON.parse(sessionStorage.getItem(`vocabRuntime:v1:${accountStorageId()}:${language}`)||'null');
      return value&&value.roundActive&&!value.profile&&Array.isArray(value.words)
        &&Date.now()-Number(value.savedAt)<=PROJECT_RUNTIME_MAX_AGE_MS?value:null;
    }catch{return null;}
  }

  function removeProjectRuntime(language = host.currentProject) {
    if (!language) return;
    projectRuntime[language] = null;
    sessionStorage.removeItem(projectRuntimeKey(language));
  }

  function restoreProjectRuntime() {
    if (!host.currentProject || !host.projectRuntimeNeedsRestore) return;
    host.projectRuntimeNeedsRestore = false;
    const runtime = loadProjectRuntime(host.currentProject);
    if (!runtime) {
      state.words = [];
      state.index = 0;
      state.score = 0;
      state.roundSkipped = 0;
      state.quizSession = "";
      state.lastRound = null;
      state.roundActive = false;
      state.answerLocked = false;
      state.pendingAdvance = null;
      state.roundStartedAt = 0;
      state.roundId = "";
      state.mode = "normal";
      if ($("wordText")) $("wordText").textContent = "-";
      if ($("wordReading")) {
        $("wordReading").textContent = "";
        $("wordReading").classList.add("hidden");
      }
      if ($("progressLabel")) $("progressLabel").textContent = "0/0";
      if ($("scoreLabel")) $("scoreLabel").textContent = t('study.zero');
      if ($("quizLanguageLabel")) $("quizLanguageLabel").textContent = host.currentProject === "japanese" ? t('nav.japanese') : t('nav.english');
      if ($("answerInput")) $("answerInput").value = "";
      if ($("resultPanel")) $("resultPanel").classList.add("hidden");
      host.setView("setupView");
      host.updateStats();
      return;
    }
    state.words = [...runtime.words];
    state.index = Math.min(runtime.index, Math.max(0, state.words.length - 1));
    state.score = runtime.score;
    state.roundSkipped = runtime.roundSkipped;
    state.quizSession = runtime.quizSession;
    state.lastRound = runtime.lastRound || null;
    state.roundActive = runtime.roundActive;
    state.answerLocked = runtime.answerLocked;
    state.pendingAdvance = runtime.pendingAdvance;
    state.roundStartedAt = runtime.roundStartedAt;
    state.roundId = runtime.roundId;
    state.reviewKeys = runtime.reviewKeys;
    state.reviewAnswers = runtime.reviewAnswers;
    state.reviewFeedback = ['none_due','all_mastered'].includes(runtime.reviewFeedback)?runtime.reviewFeedback:'';
    state.reviewSmartEnabled = runtime.reviewSmartEnabled===true;
    state.legacyQuestion = runtime.legacyQuestion?.language === host.currentProject ? runtime.legacyQuestion : null;
    state.mode = runtime.mode;
    const view = runtime.view === "quizView" && !state.roundActive ? "setupView" : runtime.view;
    if (state.roundActive) {
      host.showWord({ preserveTransition: Boolean(state.pendingAdvance), focus: false });
      if (!state.answerLocked && runtime.answerDraft) $("answerInput").value = runtime.answerDraft;
      if (state.pendingAdvance) host.renderQuestionFeedback(state.pendingAdvance.feedback);
    } else {
      if ($("wordText")) $("wordText").textContent = "-";
      if ($("wordReading")) {
        $("wordReading").textContent = "";
        $("wordReading").classList.add("hidden");
      }
      if ($("progressLabel")) $("progressLabel").textContent = "0/0";
      if ($("scoreLabel")) $("scoreLabel").textContent = t('study.zero');
      if ($("quizLanguageLabel")) $("quizLanguageLabel").textContent = host.currentProject === "japanese" ? t('nav.japanese') : t('nav.english');
      if ($("answerInput")) $("answerInput").value = "";
      if ($("resultPanel")) $("resultPanel").classList.add("hidden");
    }
    host.setView(view);
    if (state.roundActive) {
      if (state.pendingAdvance) host.resumeQuestionTransition();
      else {
        host.setAnswerLocked(false);
        saveProjectRuntime();
      }
    }
    host.updateStats();
  }

  return {
    wordDraftKey, clearSavedWordDrafts, clearAccountLocalData, saveCurrentWordDraft,
    loadCurrentWordDraft, saveProjectRuntime, loadProjectRuntime, unassignedLegacyRuntime,
    removeProjectRuntime, restoreProjectRuntime,
  };
}
