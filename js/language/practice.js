import { displayLanguage, formatNumber } from "../core/locale.js?release=20261219-aeris-commerce-integration";
import { t } from "../core/i18n.js?release=20261219-aeris-commerce-integration";
import { AI_TIMEOUT_MS, APP_VERSION } from "../core/config.js?release=20261219-aeris-commerce-integration";
import { hasStorageWriteFailure, safeStorageSet } from "../core/storage.js?release=20261219-aeris-commerce-integration";
import { $, escapeHtml, formatLocalDateTime } from "../core/ui.js?release=20261219-aeris-commerce-integration";
import { wrongEntryWord, wrongEntryKey, findWrongEntry, updateWrongEntry as updateWrongEntryModel } from "./wrong-book.js?release=20261219-aeris-commerce-integration";
import { wrongReviewView, mergeWrongReview, wrongReviewDigest, wrongReviewSource, reviewDictationOptions } from "./wrong-review.js?release=20261219-aeris-commerce-integration";
import { speakText } from "./speech.js?release=20261219-aeris-commerce-integration";
import { loadSpeechRate } from "./speech-rate.js?release=20261219-aeris-commerce-integration";
import { formatDuration } from "./history.js?release=20261219-aeris-commerce-integration";
import {
  analyzeWordList, evaluateDictation, evaluateLocalMeaning, filterWordsByLanguage,
  formatJapaneseDictationAnswer as formatJapaneseDictationAnswerModel, formatWordsForInput,
  hasJapaneseKanji, japaneseDictationRequiresBoth as japaneseDictationRequiresBothModel,
  japaneseDictationNeedsResolution as japaneseDictationNeedsResolutionModel,
  japaneseDictationSpokenText as japaneseDictationSpokenTextModel,
  japaneseReadingFor as japaneseReadingForModel,
  japaneseWrittenFormFor as japaneseWrittenFormForModel, limitText,
  normalizeDictationAnswer as normalizeDictationAnswerModel, normalizeQuizLanguage,
  parseWordTextModel, quizLanguageLabel, sanitizeAccepted, sanitizeJapaneseReadings,
  sanitizeJapaneseWrittenForms, sanitizeQuestionFeedback, sanitizeStoredRubric, wordIdentity,
  wordMatchesLanguage,
} from "./quiz.js?release=20261219-aeris-commerce-integration";

export function createPractice(host) {
  const {
    localStorage, QUESTION_TRANSITION_MS, JAPANESE_READING_CACHE_KEY,
    JAPANESE_WRITTEN_FORM_CACHE_KEY, vocabularyLevelName, SKIPPED_ANSWER,
    removeLanguageFromWrongBook, state, learningSyncRecordId, saveWrongBooks, saveState,
    activeWrongBook, applyAccount, accountWordLimit, refreshWorkspaceShell, studyData, openModal,
    closeModal, openMembershipModal, askConfirmation, saveCurrentWordDraft, saveProjectRuntime,
    removeProjectRuntime, showAuth, saveAiSuggestionSettings, ensureQuizLanguage,
    unlockAchievement, showAchievementToast, renderAchievements, recordStudyRound,
    renderStudyDashboard, api, ensureBackendConnection,
  } = host;
  let resultHideTimer = null;
  let nextTimer = null;
  let lastSubmittedAnswer = "";
  let isAnswerComposing = false;
  let judgeController = null;

  let vocabularySearchTimer = null;
  let vocabularySearchController = null;
  let vocabularySearchSequence = 0;

  function showSetupStatus(message = "", tone = "info") {
    const banner = $("setupStatusBanner");
    if (!banner) return;
    const text = String(message || "").trim();
    banner.textContent = text;
    banner.dataset.tone = tone || "info";
    banner.classList.toggle("hidden", !text);
  }

  function setView(id) {
    if (id === "quizView" && !state.roundActive) id = "setupView";
    const enteringQuiz = id === "quizView" && !$("quizView")?.classList.contains("active");
    const leavingQuiz = id !== "quizView" && $("quizView")?.classList.contains("active");
    if (leavingQuiz) {
      if (judgeController) judgeController.abort();
    }
    $("workspace")?.setAttribute("data-active-view", id);
    document.querySelectorAll(".view").forEach((view) => view.classList.toggle("active", view.id === id));
    document.querySelectorAll(".tabs button").forEach((tab) => {
      const active = tab.dataset.view === id;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
      tab.setAttribute("tabindex", active ? "0" : "-1");
    });
    if (id === "quizView" && state.roundActive) {
      if (enteringQuiz && typeof window.scrollTo === "function") {
        try {
          window.scrollTo({ left: 0, top: 0, behavior: "instant" });
        } catch (_) {
          window.scrollTo(0, 0);
        }
      }
      if (state.pendingAdvance) resumeQuestionTransition();
      else $("answerInput")?.focus({ preventScroll: true });
    }
    if (id === "wrongView") host.renderWrongBook({ force: true });
    if (id === "achievementsView") renderAchievements();
    if (id === "studyView") renderStudyDashboard();
    if (host.currentProject && state.roundActive) saveProjectRuntime();
    refreshWorkspaceShell();
  }

  function updateStats() {
    const analysis = analyzeWordList(parseWords(), state.quizLanguage);
    const eligibleWords = analysis.valid;
    $("statWords").textContent = eligibleWords.length || state.words.length;
    $("statWrong").textContent = Object.keys(activeWrongBook("current")).length;
    $("statScore").textContent = state.score;
    if ($("scoreLabel") && state.roundActive) $("scoreLabel").textContent = t('exercise.score',{score:state.score});
    const limit = accountWordLimit(state.quizLanguage);
    const exceeded = Number.isFinite(limit) && eligibleWords.length > limit;
    $("wordInput")?.classList.toggle("limit-exceeded", exceeded);
    if ($("wordLimitHint")) {
      $("wordLimitHint").textContent = Number.isFinite(limit)
        ? t('journey.quizLimit',{a:limit,b:exceeded ? t('journey.upgrade') : ""})
        : t('global.perQuiz');
    }
    if ($("wordQualityHint")) {
      const ignored = [];
      if (analysis.duplicates) ignored.push(t('journey.duplicates',{a:analysis.duplicates}));
      if (analysis.invalid.length) ignored.push(t('journey.invalid',{a:analysis.invalid.length}));
      $("wordQualityHint").textContent = hasStorageWriteFailure()
        ? t('journey.localSpace')
        : ignored.length
          ? t('journey.eligible',{a:eligibleWords.length,b:ignored.join(displayLanguage()==='en'?', ':'、')})
          : eligibleWords.length ? t('journey.identified',{a:eligibleWords.length}) : "";
      $("wordQualityHint").classList.toggle("has-warning", hasStorageWriteFailure() || ignored.length > 0);
    }
    const quizTab = document.querySelector('[data-view="quizView"]');
    if (quizTab) {
      quizTab.disabled = !state.roundActive;
      quizTab.title = state.roundActive ? t('view.resume') : t('study.notStarted');
    }
    updateSetupActionState();
    const promptKey = `${state.quizLanguage}:${eligibleWords.length}`;
    // A late sync or input can refresh hidden stats after leaving the project.
    // Only an active language may claim the prompt or open the membership page.
    if (exceeded && state.quizLanguage && promptKey !== host.lastLimitPromptKey && !$("entryScreen")) {
      host.lastLimitPromptKey = promptKey;
      openMembershipModal({ goal: state.quizLanguage });
    }
  }

  function setBusy(busy) {
    state.busy = busy;
    ["reviewBtn", "reviewHistoryBtn"].forEach((id) => {
      const el = $(id);
      if (el) el.disabled = busy;
    });
    updateQuestionControls();
    updateSetupActionState();
  }

  function updateQuestionControls() {
    const disabled = state.busy || state.answerLocked || !state.roundActive;
    ["submitBtn", "skipBtn", "speakBtn", "answerInput"].forEach((id) => {
      const el = $(id);
      if (el) el.disabled = disabled;
    });
  }

  function setAnswerLocked(locked) {
    state.answerLocked = Boolean(locked);
    updateQuestionControls();
  }

  function updateSetupActionState() {
    const wordCount = analyzeWordList(parseWords(), state.quizLanguage).valid.length;
    if ($("startBtn")) $("startBtn").disabled = state.busy || wordCount === 0;
    if ($("shuffleBtn")) $("shuffleBtn").disabled = state.busy || wordCount < 2;
    if ($("clearBtn")) $("clearBtn").disabled = state.busy || wordCount === 0;
    if ($("exportWordsBtn")) $("exportWordsBtn").disabled = state.busy || wordCount === 0;
    if ($("importWordsBtn")) $("importWordsBtn").disabled = state.busy;
    if ($("wordInput")) $("wordInput").disabled = state.busy;
  }

  function setNextNowEnabled(enabled) {
    const el = $("nextNowBtn");
    if (!el) return;
    const ready = Boolean(enabled && !state.busy);
    el.disabled = !ready;
    el.classList.toggle("is-ready", ready);
  }

  function clearNextTimer() {
    if (nextTimer) {
      clearTimeout(nextTimer);
      nextTimer = null;
    }
  }

  function hideResultPanel() {
    if (resultHideTimer) {
      clearTimeout(resultHideTimer);
      resultHideTimer = null;
    }
    const panel = $("resultPanel");
    if (panel) {
      panel.classList.remove("grading", "ai-review");
      panel.classList.add("hidden");
      delete panel.dataset.state;
    }
    const userAnswerNode = $("resultUserAnswer");
    if (userAnswerNode) {
      userAnswerNode.textContent = "";
      userAnswerNode.classList.add("hidden");
    }
    const quizView = $("quizView");
    if (quizView) {
      quizView.classList.remove("has-feedback");
      delete quizView.dataset.quizState;
    }
  }

  function scheduleResultHide(delayMs = QUESTION_TRANSITION_MS) {
    if (resultHideTimer) clearTimeout(resultHideTimer);
    resultHideTimer = setTimeout(() => {
      resultHideTimer = null;
      $("resultPanel")?.classList.add("hidden");
      $("quizView")?.classList.remove("has-feedback");
    }, delayMs);
  }

  function pendingAdvanceMatchesCurrentQuestion(pending = state.pendingAdvance) {
    return Boolean(
      pending
      && state.roundActive
      && pending.roundId === state.roundId
      && pending.questionIndex === state.index,
    );
  }

  function scheduleNext() {
    clearNextTimer();
    if (!pendingAdvanceMatchesCurrentQuestion()) {
      setNextNowEnabled(false);
      return;
    }
    const pendingId = state.pendingAdvance.id;
    const remainingMs = Math.max(0, state.pendingAdvance.dueAt - Date.now());
    setNextNowEnabled(true);
    nextTimer = setTimeout(() => {
      nextTimer = null;
      nextWord(pendingId);
    }, remainingMs);
  }

  function beginQuestionTransition(feedback) {
    const cleanFeedback = sanitizeQuestionFeedback(feedback);
    if (!cleanFeedback || !state.roundActive || state.pendingAdvance) return false;
    const dueAt = Date.now() + QUESTION_TRANSITION_MS;
    state.pendingAdvance = {
      id: `${state.roundId}:${state.index}:${dueAt}`,
      roundId: state.roundId,
      questionIndex: state.index,
      dueAt,
      feedback: cleanFeedback,
    };
    setAnswerLocked(true);
    renderQuestionFeedback(cleanFeedback);
    saveProjectRuntime();
    scheduleNext();
    return true;
  }

  function resumeQuestionTransition() {
    if (!state.pendingAdvance) return false;
    if (!pendingAdvanceMatchesCurrentQuestion()) {
      state.pendingAdvance = null;
      setAnswerLocked(false);
      clearNextTimer();
      setNextNowEnabled(false);
      hideResultPanel();
      saveProjectRuntime();
      return false;
    }
    renderQuestionFeedback(state.pendingAdvance.feedback);
    if (state.pendingAdvance.dueAt <= Date.now()) nextWord(state.pendingAdvance.id);
    else scheduleNext();
    return true;
  }

  function isDictationMode() {
    if(state.legacyQuestion)return false;
    if(state.mode.startsWith('review-'))return reviewEntryForWord(state.words[state.index])?.question_type==='dictation';
    return state.practiceMode === "dictation";
  }

  function speechLang() {
    return state.quizLanguage === "japanese" ? "ja-JP" : "en-US";
  }

  function currentSpeechRate() {
    return loadSpeechRate(localStorage, state.quizLanguage || "english");
  }

  function renderSpeechRate() {
    const slider = $("speechRateSlider");
    const value = $("speechRateValue");
    const row = $("speechRateRow");
    const rate = currentSpeechRate();
    if (slider) slider.value = String(rate);
    if (value) value.textContent = `${rate.toFixed(1)}×`;
    if (row) {
      const dictation = isDictationMode();
      row.classList.toggle("hidden", !dictation);
      row.setAttribute("aria-hidden", String(!dictation));
    }
  }

  function speakCurrentWord() {
    const word = state.words[state.index];
    if (!word) return;
    // Japanese dictation speaks the entry's bound kana reading when one exists,
    // so 先生 is pronounced せんせい while the kanji stays the surface form.
    const spoken = state.quizLanguage === "japanese"
      ? japaneseDictationSpokenTextModel(word, state.japaneseReadings, state.japaneseWrittenForms)
      : word;
    const result = speakText(window, {
      text: spoken,
      lang: speechLang(),
      rate: currentSpeechRate(),
    });
    const failed = failure => {
      const retry = failure?.retryable && !failure.retryAfter && state.words[state.index] === word;
      const message = failure?.code === "tts_auth_failed" ? t("error.tts_auth_failed") : failure?.message;
      showAchievementToast(message || t('journey.speech'), {
        tone: "error",
        actionLabel: retry ? t("common.retry") : undefined,
        onAction: retry ? () => { if (state.words[state.index] === word) speakCurrentWord(); } : undefined,
      });
    };
    if (!result.ok) {
      failed(result);
    } else if (result.pending) {
      // Web and Android share cloud audio and explicit API errors.
      result.pending
        .then((final) => {
          if (!final?.ok && !final?.cancelled) failed(final);
        })
        .catch(() => failed({message:t('journey.later'),retryable:true}));
    }
  }

  function normalizeDictationAnswer(value) {
    return normalizeDictationAnswerModel(value, state.quizLanguage);
  }

  function rememberJapaneseVocabularyData(readings, writtenForms = {}, persist = true) {
    const cleanReadings = sanitizeJapaneseReadings(readings);
    const cleanWrittenForms = sanitizeJapaneseWrittenForms(writtenForms);
    if (Object.keys(cleanReadings).length) {
      state.japaneseReadings = sanitizeJapaneseReadings({ ...state.japaneseReadings, ...cleanReadings });
    }
    if (Object.keys(cleanWrittenForms).length) {
      state.japaneseWrittenForms = sanitizeJapaneseWrittenForms({
        ...state.japaneseWrittenForms,
        ...cleanWrittenForms,
      });
    }
    if (persist) {
      safeStorageSet(localStorage, JAPANESE_READING_CACHE_KEY, JSON.stringify(state.japaneseReadings));
      safeStorageSet(localStorage, JAPANESE_WRITTEN_FORM_CACHE_KEY, JSON.stringify(state.japaneseWrittenForms));
    }
  }

  function rememberJapaneseReadings(readings, persist = true) {
    rememberJapaneseVocabularyData(readings, {}, persist);
  }

  function japaneseReadingFor(word) {
    return japaneseReadingForModel(word, state.japaneseReadings);
  }

  function japaneseWrittenFormFor(word) {
    return japaneseWrittenFormForModel(word, state.japaneseWrittenForms);
  }

  function japaneseDictationRequiresBoth(word) {
    return japaneseDictationRequiresBothModel(word, state.japaneseReadings, state.japaneseWrittenForms);
  }

  function formatJapaneseDictationAnswer(word) {
    return formatJapaneseDictationAnswerModel(word, state.japaneseReadings, state.japaneseWrittenForms);
  }

  function dictationEvaluation(word, answer, language = state.quizLanguage) {
    return evaluateDictation(word, answer, {
      language,
      readings: state.japaneseReadings,
      writtenForms: state.japaneseWrittenForms,
    });
  }

  function reviewEntryForWord(word) {
    const book=state.mode==='review-current'?state.currentWrongBook:state.mode==='review-history'?state.historyWrongBook:null;
    if(book){
      const key=state.reviewKeys[state.index]||word;
      const info=book[key];
      return info&&wrongEntryWord(key,info)===word&&info.language===state.quizLanguage?info:null;
    }
    return null;
  }

  function rubricCacheKey(word) {
    return `${APP_VERSION}:${state.quizLanguage}:${String(word || "").trim()}`;
  }

  function cachedRubric(word) {
    return state.rubricCache[rubricCacheKey(word)] || state.rubricCache[word] || null;
  }

  function cacheRubric(word, rubric) {
    if (!rubric || typeof rubric !== "object") return;
    state.rubricCache[rubricCacheKey(word)] = rubric;
    if (rubric.reading) rememberJapaneseReadings({ [word]: rubric.reading });
  }

  function hasUsableMeaning(info) {
    const answer = limitText(info && info.correct_answer);
    return Boolean(answer && !answer.startsWith("跳过：") && answer !== "（未给出释义）");
  }

  function localReviewResult(word, answer, info, options = {}) {
    return evaluateLocalMeaning(word, answer, info, {
      language: normalizeQuizLanguage(options.language) || state.quizLanguage,
      gradingMode: ["strict", "normal", "lenient"].includes(options.gradingMode)
        ? options.gradingMode
        : state.gradingMode,
    });
  }

  function parseWordText(value, captureReadings = true) {
    const parsed = parseWordTextModel(value, state.quizLanguage);
    if (captureReadings) rememberJapaneseVocabularyData(parsed.readings, parsed.writtenForms);
    return parsed.words;
  }

  function parseWords() {
    return parseWordText($("wordInput").value);
  }

  function cancelVocabularySearch() {
    if (vocabularySearchTimer) {
      window.clearTimeout(vocabularySearchTimer);
      vocabularySearchTimer = null;
    }
    if (vocabularySearchController) {
      vocabularySearchController.abort();
      vocabularySearchController = null;
    }
    vocabularySearchSequence += 1;
  }

  function addVocabularySearchWord(word) {
    const language = ensureQuizLanguage();
    if (!language) return;
    const current = analyzeWordList(parseWords(), language).valid;
    const seen = new Set(current.map((item) => wordIdentity(item, language)));
    if (seen.has(wordIdentity(word, language))) {
      $("aiSuggestMessage").textContent = t('journey.already',{a:word});
      return;
    }
    current.push(word);
    $("wordInput").value = formatWordsForInput(current);
    saveCurrentWordDraft();
    updateStats();
    $("aiSuggestMessage").classList.remove("error");
    $("aiSuggestMessage").textContent = t('journey.added',{a:word});
  }

  function renderVocabularySearchResults(matches, query) {
    const target = $("aiSearchResults");
    if (!target) return;
    const values = Array.isArray(matches) ? matches : [];
    if (!query || !values.length) {
      target.replaceChildren();
      target.classList.add("hidden");
      if (query) $("aiSuggestMessage").textContent = t('journey.noMatch');
      return;
    }
    target.innerHTML = values.map((item) => `<button type="button" data-vocabulary-word="${escapeHtml(item.word)}" title="${escapeHtml(item.match_type || t('journey.match'))}">${escapeHtml(item.word)}</button>`).join("");
    target.querySelectorAll("[data-vocabulary-word]").forEach((button) => {
      button.addEventListener("click", () => addVocabularySearchWord(button.dataset.vocabularyWord));
    });
    target.classList.remove("hidden");
  }

  async function runVocabularySearch() {
    const input = $("aiSearchInput");
    const query = input?.value.trim() || "";
    if (!query) {
      cancelVocabularySearch();
      renderVocabularySearchResults([], "");
      return;
    }
    const language = ensureQuizLanguage();
    if (!language || !state.session || !state.account) return;
    if (!host.backendAvailable && !(await ensureBackendConnection())) return;
    if (vocabularySearchController) vocabularySearchController.abort();
    const controller = new AbortController();
    const sequence = ++vocabularySearchSequence;
    vocabularySearchController = controller;
    $("aiSuggestMessage").classList.remove("error");
    $("aiSuggestMessage").textContent = t('journey.searching');
    try {
      const data = await api(
        "/api/vocabulary/suggest",
        {
          language,
          level: $("aiLevelSelect").value,
          count: 12,
          query,
          exclude: [],
        },
        { controller, timeoutMs: 5000 },
      );
      if (sequence !== vocabularySearchSequence || controller.signal.aborted) return;
      renderVocabularySearchResults(data.matches || (data.words || []).map((word) => ({ word })), query);
      $("aiSuggestMessage").textContent = data.words?.length
        ? t('journey.matches',{a:data.words.length})
        : t('journey.noMatch');
    } catch (error) {
      if (error.name !== "AbortError" && sequence === vocabularySearchSequence) {
        $("aiSuggestMessage").textContent = error.message;
        $("aiSuggestMessage").classList.add("error");
      }
    } finally {
      if (vocabularySearchController === controller) vocabularySearchController = null;
    }
  }

  function scheduleVocabularySearch() {
    if (vocabularySearchTimer) window.clearTimeout(vocabularySearchTimer);
    if (vocabularySearchController) vocabularySearchController.abort();
    vocabularySearchTimer = window.setTimeout(() => {
      vocabularySearchTimer = null;
      runVocabularySearch();
    }, 200);
  }

  async function generateAiVocabulary() {
    const language = ensureQuizLanguage();
    if (!language) return;
    const message = $("aiSuggestMessage");
    const button = $("aiSuggestBtn");
    if (button.disabled) return;
    if (!state.session || !state.account) {
      showAuth(t('journey.suggest'));
      return;
    }
    if (!host.backendAvailable) {
      message.textContent = t('auth.reconnecting');
      if (!(await ensureBackendConnection())) {
        message.textContent = host.backendFailureMessage;
        message.classList.add("error");
        return;
      }
    }
    const level = $("aiLevelSelect").value;
    const count = Number($("aiSuggestCount").value);
    const mode = $("aiSuggestMode").value;
    const maxCount = Number($("aiSuggestCount").max || 200);
    const baseWords = mode === "append" ? analyzeWordList(parseWords(), language).valid : [];
    const existingLanguageWords = baseWords;
    if (!Number.isInteger(count) || count < 1 || count > maxCount) {
      message.textContent = t('journey.enter',{a:maxCount});
      message.classList.add("error");
      return;
    }
    const accountLimit = accountWordLimit(language);
    const remaining = Number.isFinite(accountLimit) ? Math.max(0, accountLimit - new Set(existingLanguageWords).size) : Infinity;
    if (mode === "append" && count > remaining) {
      message.textContent = remaining > 0
        ? t('journey.reduce',{a:remaining})
        : t('journey.full');
      message.classList.add("error");
      return;
    }

    button.disabled = true;
    button.textContent = t('journey.finding');
    message.classList.remove("error");
    message.textContent = t('journey.findingLocal');
    saveAiSuggestionSettings();
    try {
      const data = await api(
        "/api/vocabulary/suggest",
        { language, level, count, exclude: existingLanguageWords, query: "" },
        { timeoutMs: 240000 },
      );
      rememberJapaneseVocabularyData(data.readings || {}, data.written_forms || {});
      const generated = filterWordsByLanguage(data.words || [], language);
      if (!generated.length) throw new Error(t('journey.retryWords'));
      const existingKeys = new Set(baseWords.map((word) => wordIdentity(word, language)));
      const added = generated.filter((word) => {
        const key = wordIdentity(word, language);
        if (existingKeys.has(key)) return false;
        existingKeys.add(key);
        return true;
      });
      if (!added.length) throw new Error(t('journey.retryList'));
      const words = mode === "append" ? [...baseWords, ...added] : added;
      $("wordInput").value = formatWordsForInput(words);
      saveCurrentWordDraft();
      updateStats();
      const sourceText = data.selection_source === "local" ? t('journey.index') : t('journey.ai');
      message.textContent = t('journey.result',{a:sourceText,b:mode === "append" ? t('journey.append') : t('journey.generated'),c:added.length,d:vocabularyLevelName(level,data.level_label || "")});
    } catch (error) {
      message.textContent = error.message;
      message.classList.add("error");
    } finally {
      button.disabled = false;
      button.textContent = t('study.generate');
    }
  }

  function shuffle(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  async function ensureJapaneseQuestionForms(words) {
    if (state.quizLanguage !== "japanese") return true;
    const dictation = state.practiceMode === "dictation";
    const required = words.filter((word) => wordMatchesLanguage(word, "japanese"));
    const missing = required.filter((word) => {
      // A kanji surface such as 先生 is already complete; the bound kana reading
      // is enrichment for TTS and must never block the round.
      return japaneseDictationNeedsResolutionModel(
        word,
        state.japaneseReadings,
        state.japaneseWrittenForms,
        dictation,
      );
    });
    if (!missing.length) return true;
    if (!host.backendAvailable || !state.session) {
      const offlineMsg = dictation
        ? t('journey.spelling')
        : t('journey.readings');
      showAchievementToast(offlineMsg, {tone:"warning"});
      const validation = $("answerValidation");
      if (validation) {
        validation.textContent = offlineMsg;
        validation.classList.remove("hidden");
      }
      return false;
    }

    let resolution = null;
    try {
      resolution = await api(
        "/api/japanese/readings",
        { words: missing, quiz_session: state.quizSession },
        { timeoutMs: 180000 },
      );
      rememberJapaneseVocabularyData(resolution.readings || {}, resolution.written_forms || {});
    } catch (error) {
      const errorMsg = t('journey.fetch',{a:dictation ? t('journey.spellings') : t('journey.kana'),b:error.message});
      showAchievementToast(errorMsg, {tone:"error"});
      const validation = $("answerValidation");
      if (validation) {
        validation.textContent = errorMsg;
        validation.classList.remove("hidden");
      }
      return false;
    }

    const unresolved = required.filter((word) => {
      return japaneseDictationNeedsResolutionModel(
        word,
        state.japaneseReadings,
        state.japaneseWrittenForms,
        dictation,
      );
    });
    if (unresolved.length) {
      const preview = unresolved.slice(0, 5).join("、");
      const aiMessage = t('journey.noAi',{a:preview,b:unresolved.length > 5 ? t('journey.others') : ""});
      if (!dictation && resolution?.ai_unavailable) {
        showAchievementToast(aiMessage, {tone:"warning"});
        const validation = $("answerValidation");
        if (validation) {
          validation.textContent = aiMessage;
          validation.classList.remove("hidden");
        }
        return true;
      }
      const notFoundMessage = t('journey.missing',{a:dictation ? t('journey.forms') : t('journey.pronunciation'),b:preview,c:unresolved.length > 5 ? t('journey.others') : ""});
      showAchievementToast(notFoundMessage, {tone:"error"});
      const validation = $("answerValidation");
      if (validation) {
        validation.textContent = notFoundMessage;
        validation.classList.remove("hidden");
      }
      return false;
    }
    return true;
  }

  async function startQuiz(words, mode = "normal", options = {}) {
    const language = ensureQuizLanguage();
    if (!language) return;

    if (state.roundActive && !options.replaceActive) {
      askConfirmation(t('journey.giveUp'), () => (
        startQuiz(words, mode, { ...options, replaceActive: true })
      ));
      return;
    }

    if (mode === "normal" && (!host.backendAvailable || !state.session)) {
      if (host.backendAvailable) {
        showAuth(t('journey.signin'));
      } else {
        showSetupStatus(t('journey.offlineReview'), "warning");
      }
      return;
    }

    const analysis = analyzeWordList(words, language);
    const quizWords = options.legacyQuestion ? words : options.reviewEntries ? options.reviewEntries.map(entry=>wrongEntryWord(entry.key,entry.info)) : analysis.valid;
    const excludedCount = analysis.invalid.length;
    if (!quizWords.length) {
      showSetupStatus(t('journey.noWords',{a:studyLanguageName(language),b:studyLanguageName(language)}), "error");
      return;
    }
    if (!options.reviewEntries && !options.legacyQuestion && (excludedCount > 0 || analysis.duplicates > 0)) {
      const ignored = [];
      if (excludedCount) ignored.push(t('journey.invalid',{a:excludedCount}));
      if (analysis.duplicates) ignored.push(t('journey.duplicates',{a:analysis.duplicates}));
      showSetupStatus(t('journey.ignored',{a:studyLanguageName(language),b:ignored.join(displayLanguage()==='en'?', ':'、')}), "info");
    } else {
      showSetupStatus("");
    }

    state.quizSession = "";
    if (mode === 'normal' && host.backendAvailable && state.session) {
      setBusy(true);
      try {
        const authorization = await api("/api/quiz/start", { language, words: quizWords });
        state.quizSession = authorization.quiz_session;
        applyAccount(authorization.account);
        if (mode === "normal" && !(await ensureJapaneseQuestionForms(quizWords))) return;
      } catch (error) {
        if (error.code === "membership_required") {
          await openMembershipModal({ goal: language });
          $("rechargeMessage").textContent = error.message || t('journey.limitReached');
        } else {
          showSetupStatus(error.message || t('journey.startFailed'), "error");
        }
        return;
      } finally {
        setBusy(false);
      }
    } else if (mode === "normal") {
      return;
    }

    clearNextTimer();
    hideResultPanel();
    setNextNowEnabled(false);

    if (mode === "normal") {
      state.currentWrongBook = removeLanguageFromWrongBook(state.currentWrongBook, language);
      state.wrongScope = "current";
      saveWrongBooks();
    }

    state.words = mode==='normal'?shuffle(quizWords):[...quizWords];
    state.reviewKeys = options.reviewEntries?.map(entry=>entry.key)||[];
    state.reviewAnswers = {};
    state.reviewFeedback = options.reviewFeedback||'';
    state.reviewSmartEnabled = host.wrongReviewController.allowed();
    state.legacyQuestion = options.legacyQuestion||null;
    state.index = 0;
    state.score = 0;
    state.roundSkipped = 0;
    state.lastRound = null;
    state.mode = mode;
    state.roundActive = true;
    state.answerLocked = false;
    state.pendingAdvance = null;
    state.roundStartedAt = Date.now();
    state.roundId = globalThis.crypto?.randomUUID?.() || `${state.roundStartedAt}-${language}-${Math.random().toString(36).slice(2, 10)}`;
    updateStats();
    setView("quizView");
    showWord();
    saveProjectRuntime();
  }

  function studyLanguageName(language) {
    return language==='japanese' ? t('nav.japanese') : language==='english' ? t('nav.english') : t('exercise.unknown');
  }
  function exerciseModeName(mode) {
    return mode==='dictation' ? t('search.dictation') : t('search.meaning');
  }
  function quizPercent(points) {
    return formatNumber(points / 100,{style:'percent',maximumFractionDigits:2});
  }

  function displayQuestionLabels(word,reviewInfo,dictation,reading) {
    $("wordText").textContent = state.legacyQuestion?state.legacyQuestion.prompt:dictation ? t('search.dictation') : word;
    $('wordText').lang = dictation || state.legacyQuestion ? displayLanguage() : state.quizLanguage==='japanese'?'ja':'en';
    $('wordReading').lang = 'ja';
    $("wordReading").textContent = reading;
    $("wordReading").classList.toggle("hidden", !reading);
    $("wordReading").setAttribute("aria-hidden", String(!reading));
    $("wordLabel").setAttribute("aria-label", reading ? t('exercise.reading',{word,reading}) : (dictation ? t('search.dictation') : word));
    $("wordLabel").classList.toggle("has-reading", Boolean(reading));
    $("wordLabel").classList.toggle("dictation-display", dictation);
    $("progressLabel").textContent = `${state.index + 1}/${state.words.length}`;
    $("progressLabel").setAttribute("role", "progressbar");
    $("progressLabel").setAttribute("aria-label", t('exercise.progress'));
    $("progressLabel").setAttribute("aria-valuemin", "0");
    $("progressLabel").setAttribute("aria-valuemax", String(state.words.length));
    $("progressLabel").setAttribute("aria-valuenow", String(state.index + 1));
    const progressFill = $("quizProgressFill");
    if (progressFill) {
      const pct = Math.min(100, Math.round(((state.index + 1) / Math.max(1, state.words.length)) * 100));
      progressFill.style.width = `${pct}%`;
    }
    const reviewContextEl = $("quizReviewContext");
    if (reviewContextEl) {
      if (reviewInfo && host.wrongReviewController?.allowed()) {
        const entryKey = state.reviewKeys[state.index] || word;
        const review = wrongReviewView(reviewInfo, Date.now(), host.wrongReviewController.confirmed(entryKey, reviewInfo));
        const statusLabel = review.mastered ? t('exercise.mastered') : review.due ? t('exercise.due') : t('exercise.scheduled');
        const nextLabel = review.mastered ? t('exercise.practice') : review.due ? t('exercise.now') : t('exercise.next',{time:formatLocalDateTime(review.next_review_at)});
        reviewContextEl.innerHTML = `<span class="wrong-review-pill" data-review-status="${escapeHtml(review.status)}">${statusLabel}</span>` +
          `<span>${escapeHtml(t('exercise.streak'))} <strong class="tabular-nums">${review.streak}/5</strong></span>` +
          `<span>${escapeHtml(t('exercise.mastery'))} <strong class="tabular-nums">${quizPercent(review.score)}</strong></span>` +
          `<span>${escapeHtml(nextLabel)}</span>`;
        reviewContextEl.classList.remove("hidden");
      } else {
        reviewContextEl.innerHTML = "";
        reviewContextEl.classList.add("hidden");
      }
    }
    $("scoreLabel").textContent = t('exercise.score',{score:state.score});
    $("quizLanguageLabel").textContent = studyLanguageName(state.quizLanguage);
    $("practiceModeLabel").textContent = state.mode.startsWith("review-")
      ? state.reviewFeedback==='all_mastered'?t('exercise.allMastered'):state.reviewFeedback==='none_due'?t('exercise.noneDue'):t('exercise.review')
      : exerciseModeName(state.practiceMode);
    $("answerInput").placeholder = state.legacyQuestion?state.legacyQuestion.instruction:dictation
      ? state.quizLanguage === "japanese"
        ? japaneseDictationRequiresBoth(word)
          ? t('exercise.both')
          : t('exercise.kana')
        : t('exercise.word')
      : t('study.meaning');
  }

  function showWord(options = {}) {
    if (!state.roundActive) return;
    const preserveTransition = Boolean(options.preserveTransition && state.pendingAdvance);
    const word = state.words[state.index] || "-";
    const reviewInfo=reviewEntryForWord(word);
    if(reviewInfo?.rubric?.reading)rememberJapaneseReadings({[word]:reviewInfo.rubric.reading});
    if(reviewInfo?.question_type==='dictation'&&reviewInfo.language==='japanese'){
      const context=reviewDictationOptions(word,reviewInfo);rememberJapaneseVocabularyData(context.readings,context.writtenForms);
    }
    const dictation = isDictationMode();
    const reading = !dictation && state.quizLanguage === "japanese" && hasJapaneseKanji(word)
      ? japaneseReadingFor(word)
      : "";
    displayQuestionLabels(word, reviewInfo, dictation, reading);
    $("answerInput").value = "";
    if (!preserveTransition) lastSubmittedAnswer = "";
    if(state.reviewAnswers[state.index])$('answerInput').value=state.reviewAnswers[state.index].answer;
    clearAnswerValidation();
    setAnswerLocked(preserveTransition);
    $("speakBtn").classList.toggle("hidden", !dictation);
    renderSpeechRate();
    if (!preserveTransition) {
      hideResultPanel();
      clearNextTimer();
      setNextNowEnabled(false);
    }
    $("acceptedChips").innerHTML = "";
    const quizVisible = $("quizView")?.classList.contains("active") && !$("workspace")?.classList.contains("hidden");
    if (options.focus !== false && quizVisible && !preserveTransition) $("answerInput").focus({ preventScroll: true });
    if (dictation && !preserveTransition) speakCurrentWord();
  }

  function updateWrongEntry(book, word, answer, gloss, accepted, context = {}) {
    return updateWrongEntryModel(book, word, answer, gloss, accepted, {
      ...context,
      skipped: answer === SKIPPED_ANSWER,
      language: normalizeQuizLanguage(context.language) || state.quizLanguage,
      gradingMode: ["strict", "normal", "lenient"].includes(context.gradingMode)
        ? context.gradingMode
        : state.gradingMode,
    });
  }

  function prepareReviewAttempt(answer, correct, kind='answer',feedback=null,rubric=null) {
    let attempt=state.reviewAnswers[state.index];
    if(!attempt){
      attempt={event:{id:crypto.randomUUID(),attempt_id:`${state.roundId}:${state.index}`,at:new Date().toISOString(),correct,kind},answer,attempt_id:`${state.roundId}:${state.index}`,
        feedback:feedback?sanitizeQuestionFeedback(feedback):null,rubric};
      state.reviewAnswers[state.index]=attempt;
      // Save the stable event/attempt IDs before yielding to durable storage.
      saveProjectRuntime();
    }
    return attempt;
  }

  async function saveReviewEvent(scope,key,info,attempt) {
    const accountId=String(state.account?.id||''),profile=state.profile,roundId=state.roundId;
    if(!accountId)throw new Error(t('exercise.account'));
    attempt.source_info ||= structuredClone(info);
    attempt.reviewId=attempt.source_info.review_id;
    if(state.roundActive)saveProjectRuntime();
    const source=attempt.source_info;
    await host.wrongReviewController.enqueue({event_id:attempt.event.id,attempt_id:attempt.attempt_id,
      profile,scope,language:source.language,record_id:learningSyncRecordId('wrong',profile,scope,key),review_id:source.review_id,
      source_digest:await wrongReviewDigest(source),kind:attempt.event.kind,answer:attempt.answer,...(attempt.event.corrects?{corrects:attempt.event.corrects,...(attempt.event.corrects_attempt_id?{corrects_attempt_id:attempt.event.corrects_attempt_id}:{})}:{})},accountId,wrongReviewSource(source),{localOnly:attempt.localOnly===true||(!(attempt.event.kind==='correction'?host.wrongReviewController.allowed():state.reviewSmartEnabled)&&!attempt.forceQueue)});
    if(String(state.account?.id||'')!==accountId||state.profile!==profile||state.roundId!==roundId)throw new Error(t('exercise.profile'));
  }

  async function markWrong(word, answer, gloss, accepted, rubric = null) {
    const kind=isDictationMode()?'dictation':'meaning';
    const scope=state.mode==='review-history'?'history':'current';
    const selected=scope==='history'?state.historyWrongBook:state.currentWrongBook;
    const key=wrongEntryKey(word,state.quizLanguage,kind,selected);
    if(state.mode.startsWith('review-')&&!selected[key])throw new Error(t('exercise.removed'));
    const previous=selected[key]||findWrongEntry(state.historyWrongBook,word,state.quizLanguage,kind)?.info;
    const attempt=prepareReviewAttempt(answer,false,state.mode==='normal'?'mistake':'answer',
      {type:answer===SKIPPED_ANSWER?'skipped':'answer',correct:false,gloss,accepted,kind},rubric);
    if(attempt.reviewId&&previous&&attempt.reviewId!==previous.review_id)throw new Error(t('exercise.replaced'));
    const context = {
      questionType: kind,
      language: state.quizLanguage,
      gradingMode: reviewEntryForWord(word)?.grading_mode||state.gradingMode,
      roundId: state.roundId,
      rubric: {...(rubric||{}),reading:rubric?.reading||japaneseReadingFor(word)},
      reviewId:attempt.reviewId||previous?.review_id||crypto.randomUUID(),
      event:attempt.event,
    };
    const prepared={...selected};
    const info=updateWrongEntry(prepared,word,answer,gloss,accepted,context);
    await saveReviewEvent(scope,key,info,attempt);
    const liveSelected=scope==='history'?state.historyWrongBook:state.currentWrongBook;
    if(previous&&!liveSelected[key]&&state.mode!=='normal')throw new Error(t('exercise.remote'));
    const targets=state.mode==='normal'?[state.currentWrongBook,state.historyWrongBook]:[liveSelected];
    const other=scope==='history'?state.currentWrongBook:state.historyWrongBook;
    if(state.mode!=='normal'&&findWrongEntry(other,word,state.quizLanguage,kind)?.info.review_id===info.review_id)targets.push(other);
    for(const book of targets)updateWrongEntry(book,word,answer,gloss,accepted,context);
    attempt.applied=true;
    saveState();
    void host.wrongReviewController.sync();
    updateStats();
    if (answer === SKIPPED_ANSWER) unlockAchievement("skipSaved");
    if (Object.keys(state.historyWrongBook).length >= 10) unlockAchievement("wrongTen");
  }

  async function removeReviewedWord(word,answer,feedback=null) {
    if(!state.mode.startsWith('review-'))return;
    const info=reviewEntryForWord(word);
    if(!info)throw new Error(t('exercise.removed'));
    const scope=state.mode==='review-history'?'history':'current';
    const key=state.reviewKeys[state.index]||wrongEntryKey(word,info.language,info.question_type);
    const attempt=prepareReviewAttempt(answer,true,'answer',feedback);
    if(attempt.reviewId&&attempt.reviewId!==info.review_id)throw new Error(t('exercise.kept'));
    await saveReviewEvent(scope,key,info,attempt);
    for(const book of [state.currentWrongBook,state.historyWrongBook]){
      const target=findWrongEntry(book,word,info.language,info.question_type);
      if(target?.info.review_id!==info.review_id)continue;
      target.info.review=mergeWrongReview(target.info.review,{version:1,algorithm:'wrong-review-v1',events:[attempt.event]});
      target.info.review_updated_at=attempt.event.at;
    }
    attempt.applied=true;
    saveState();
    void host.wrongReviewController.sync();
  }

  async function resumeSavedAnswer(word,attempt){
    setBusy(true);
    try{
      if(!attempt.applied){
        if(attempt.event.correct){await removeReviewedWord(word,attempt.answer,attempt.feedback);state.score+=1;}
        else await markWrong(word,attempt.answer,attempt.feedback.gloss,attempt.feedback.accepted,attempt.rubric);
        saveState();updateStats();
      }
      beginQuestionTransition(attempt.feedback);
    }catch(error){showAnswerValidation(error.message);}
    finally{setBusy(false);if(state.pendingAdvance)setNextNowEnabled(true);}
  }

  function questionFeedbackFromResult(result) {
    return sanitizeQuestionFeedback({
      type: "answer",
      correct: result.correct,
      gloss: result.gloss,
      accepted: result.accepted,
      kind: result.kind,
      ai_review: result.ai_review,
      recovery_notice: result.recovery_notice,
    });
  }

  function renderQuestionFeedback(feedback) {
    const result = sanitizeQuestionFeedback(feedback);
    if (!result) return;
    if (resultHideTimer) {
      clearTimeout(resultHideTimer);
      resultHideTimer = null;
    }
    const feedbackState = result.type === "skipped" ? "skipped" : result.correct ? "correct" : "incorrect";
    const panel = $("resultPanel");
    const quizView = $("quizView");
    if (panel) {
      panel.classList.remove("hidden", "grading", "ai-review");
      void panel.offsetWidth;
      panel.classList.toggle("ai-review", Boolean(result.ai_review));
      panel.dataset.state = feedbackState;
    }
    if (quizView) {
      quizView.classList.add("has-feedback");
      quizView.dataset.quizState = feedbackState;
    }
    $("resultTitle").className = result.recovery_notice?'result-title':`result-title ${result.correct ? "ok" : "bad"}`;
    displayFeedbackLabels(result);
    $("acceptedChips").innerHTML = "";
    (result.accepted || []).slice(0, 12).forEach((item) => {
      const chip = document.createElement("span");
      chip.textContent = item;
      $("acceptedChips").appendChild(chip);
    });
  }

  function displayFeedbackLabels(result) {
    $("resultTitle").textContent = result.recovery_notice?t('exercise.notice'):result.type === "skipped" ? t('exercise.skip') : result.correct ? t('study.correct') : t('study.incorrect');
    const userAnswerNode = $("resultUserAnswer");
    const submitted = lastSubmittedAnswer || state.reviewAnswers[state.index]?.answer || $("answerInput")?.value?.trim() || "";
    if (userAnswerNode) {
      if (submitted && result.type !== "skipped") {
        userAnswerNode.textContent = t('exercise.submitted',{answer:submitted});
        userAnswerNode.classList.remove("hidden");
      } else {
        userAnswerNode.textContent = "";
        userAnswerNode.classList.add("hidden");
      }
    }
    const label = result.kind === "dictation" ? t('exercise.standard') : t('exercise.definition');
    const gloss=t('exercise.gloss',{label,value:result.gloss});
    $('resultGloss').textContent = result.type === 'skipped' ? gloss+'\n'+t('exercise.added') : gloss;
  }

  function clearAnswerValidation() {
    const input = $("answerInput");
    const message = $("answerValidation");
    if (input) {
      input.classList.remove("input-invalid");
      input.removeAttribute("aria-invalid");
    }
    if (message) {
      message.textContent = "";
      message.classList.add("hidden");
    }
    if ($("resultPanel")?.dataset.state === "error") {
      hideResultPanel();
    }
  }

  function showAnswerValidation(customMessage = "") {
    const dictation = isDictationMode();
    const currentWord = state.words[state.index];
    const text = customMessage || (!dictation
      ? t('exercise.answer')
      : state.quizLanguage === "japanese"
        ? japaneseDictationRequiresBoth(currentWord)
          ? t('exercise.requireBoth')
          : t('exercise.requireKana')
        : t('exercise.requireWord'));
    const input = $("answerInput");
    const message = $("answerValidation");
    clearNextTimer();
    if (input) {
      input.classList.add("input-invalid");
      input.setAttribute("aria-invalid", "true");
      input.focus();
    }
    if (message) {
      message.textContent = text;
      message.classList.remove("hidden");
    }
  }

  function nextWord(expectedPendingId = "") {
    const pending = state.pendingAdvance;
    if (!pendingAdvanceMatchesCurrentQuestion(pending)) return;
    if (typeof expectedPendingId === "string" && expectedPendingId && pending.id !== expectedPendingId) return;
    state.pendingAdvance = null;
    clearNextTimer();
    hideResultPanel();
    setAnswerLocked(false);
    setNextNowEnabled(false);
    if (state.index < state.words.length - 1) {
      state.index += 1;
      showWord();
      saveProjectRuntime();
    } else {
      const summary = finishRound();
      const hasWrong = Object.keys(activeWrongBook("current")).length > 0;
      setView(hasWrong ? "wrongView" : "setupView");
      showRoundSummary(summary);
    }
  }

  function finishRound() {
    if (!state.words.length) return null;
    const total = state.words.length;
    const skipped = Math.min(state.roundSkipped, total);
    const wrong = Math.max(0, total - state.score - skipped);
    const durationSec = state.roundStartedAt
      ? Math.max(1, Math.round((Date.now() - state.roundStartedAt) / 1000))
      : 0;
    const summary = {
      total,
      correct: state.score,
      wrong,
      skipped,
      accuracy: Math.round((state.score / total) * 100),
      words: [...state.words],
      mode: state.mode,
      language: state.quizLanguage,
      practiceMode: state.practiceMode,
      durationSec,
      roundId: state.roundId,
      reviewKeys: [...state.reviewKeys],
    };
    state.lastRound = summary;
    state.roundActive = false;
    state.answerLocked = false;
    state.pendingAdvance = null;
    if(!state.legacyQuestion){
      if (state.score === state.words.length) unlockAchievement("perfectRound");
      if (state.words.length >= 20) unlockAchievement("longRound");
      if (state.mode === "normal") {
        unlockAchievement("firstQuiz");
        if (state.practiceMode === "dictation") unlockAchievement("firstDictation");
      }
    }
    if(!state.legacyQuestion)recordStudyRound(summary);
    else void host.masteryController.complete(state.legacyQuestion).catch(error=>host.showWrongActionMessage(error.message,true));
    state.legacyQuestion=null;
    state.roundStartedAt = 0;
    state.roundId = "";
    state.quizSession = "";
    removeProjectRuntime();
    updateQuestionControls();
    return summary;
  }

  function displayRoundSummary(summary) {
    if (!summary) return;
    $("roundSummaryTitle").textContent = summary.correct === summary.total ? t('exercise.perfect') : t('exercise.complete');
    $("roundSummaryMessage").textContent = `${studyLanguageName(summary.language)} · ${summary.mode.startsWith("review-") ? t('exercise.review') : exerciseModeName(summary.practiceMode)}`;
    const progress = studyData().languages[summary.language]?.current;
    if (progress?.scheduled && summary.total > summary.skipped) {
      $("roundSummaryMessage").textContent += progress.complete ? ' · '+t('exercise.goal') :
        ' · '+t('exercise.today',{total:progress.total,goal:progress.plan.goal});
    }
    $("roundTotalCount").textContent = summary.total;
    $("roundCorrectCount").textContent = summary.correct;
    $("roundWrongCount").textContent = summary.wrong;
    $("roundSkippedCount").textContent = summary.skipped;
    $("roundDuration").textContent = formatDuration(summary.durationSec);
    $("roundAccuracy").textContent = t('exercise.accuracy',{rate:quizPercent(summary.accuracy)});
    $("roundWrongBtn").disabled = summary.wrong + summary.skipped === 0;
  }

  function showRoundSummary(summary) {
    if (!summary) return;
    displayRoundSummary(summary);
    openModal("roundSummaryModal");
  }

  async function retryLastRound() {
    const summary = state.lastRound;
    if (!summary?.words?.length) return;
    closeModal("roundSummaryModal", true);
    if(summary.mode.startsWith('review-')){
      const scope=summary.mode==='review-current'?'current':'history',book=activeWrongBook(scope);
      const entries=(summary.reviewKeys||[]).filter(key=>book[key]).map(key=>({key,info:book[key]}));
      if(entries.length)await startQuiz(entries.map(entry=>wrongEntryWord(entry.key,entry.info)),summary.mode,{reviewEntries:entries});
      else await host.startWrongReview(scope);
    }else await startQuiz(summary.words, summary.mode);
  }

  async function resolveCurrentQuestionRubric(word) {
    const cached = sanitizeStoredRubric(cachedRubric(word));
    if (cached.gloss && !cached.gloss.startsWith("跳过：") && cached.gloss !== "（未给出释义）") return cached;

    const reviewInfo = reviewEntryForWord(word);
    if (hasUsableMeaning(reviewInfo)) {
      return sanitizeStoredRubric(reviewInfo.rubric, reviewInfo.correct_answer, reviewInfo.accepted);
    }
    if(host.backendAvailable&&state.session&&!state.quizSession&&state.mode.startsWith('review-')){
      const authorization=await api('/api/quiz/start',{language:state.quizLanguage,words:[word]});
      state.quizSession=authorization.quiz_session;
    }
    if (!host.backendAvailable || !state.session || !state.quizSession) {
      throw new Error(t('exercise.offline'));
    }
    const data = await api("/api/rubric", { word, quiz_session: state.quizSession }, { timeoutMs: AI_TIMEOUT_MS });
    const rubric = sanitizeStoredRubric(data.rubric);
    if (!rubric.gloss || rubric.gloss === "（未给出释义）") throw new Error(t('exercise.noMeaning'));
    cacheRubric(word, rubric);
    saveState();
    return rubric;
  }

  async function requestMeaningJudgement({ word, answer, quizSession, rubric, gradingMode, language, controller = null }) {
    return api("/api/judge", {
      word,
      answer,
      quiz_session: quizSession,
      rubric: rubric || null,
      mode: gradingMode,
      language,
    }, { controller, timeoutMs: AI_TIMEOUT_MS });
  }

  async function skipWord() {
    if (state.busy || state.answerLocked || !state.roundActive) return;
    if(state.legacyQuestion){showAnswerValidation(t('exercise.old'));return;}

    const word = state.words[state.index];
    if (!word) return;
    clearAnswerValidation();

    const savedAttempt=state.reviewAnswers[state.index];
    if(savedAttempt?.feedback){
      await resumeSavedAnswer(word,savedAttempt);
      return;
    }
    const snapshot = { roundId: state.roundId, index: state.index, word, language: host.currentProject };
    setBusy(true);
    try {
      const rubric = await resolveCurrentQuestionRubric(word);
      const unchanged = state.roundActive
        && state.roundId === snapshot.roundId
        && state.index === snapshot.index
        && state.words[state.index] === snapshot.word
        && host.currentProject === snapshot.language
        && !state.pendingAdvance;
      if (!unchanged) return;
      state.roundSkipped += 1;
      await markWrong(word, SKIPPED_ANSWER, rubric.gloss, rubric.accepted, rubric);
      updateStats();
      beginQuestionTransition({
        type: "skipped",
        gloss: rubric.gloss,
        accepted: rubric.accepted,
        kind: isDictationMode() ? "dictation" : "meaning",
      });
    } catch (error) {
      showAnswerValidation(t('exercise.cannotSkip',{error:error.message}));
    } finally {
      setBusy(false);
      if (state.pendingAdvance) setNextNowEnabled(true);
    }
  }

  async function submitAnswer(event) {
    event.preventDefault();
    if (isAnswerComposing || event.isComposing || event.keyCode === 229) return;
    if (state.busy || state.answerLocked || !state.roundActive) return;
    const word = state.words[state.index];
    const answer = $("answerInput").value.trim();
    if (!word) return;
    const answerContext={account:String(state.account?.id||''),profile:state.profile,language:state.quizLanguage,roundId:state.roundId,index:state.index};
    const answerIsCurrent=()=>answerContext.account===String(state.account?.id||'')&&answerContext.profile===state.profile
      &&answerContext.language===state.quizLanguage&&answerContext.roundId===state.roundId&&answerContext.index===state.index;
    if (!answer) {
      showAnswerValidation();
      return;
    }
    if(state.reviewAnswers[state.index]&&state.reviewAnswers[state.index].answer!==answer){showAnswerValidation(t('exercise.existing'));return;}
    clearAnswerValidation();
    lastSubmittedAnswer = answer;
    if(state.reviewAnswers[state.index]?.feedback){await resumeSavedAnswer(word,state.reviewAnswers[state.index]);return;}

    if(state.legacyQuestion){
      setBusy(true);
      try{
        const question=state.legacyQuestion;
        const receipt=await host.masteryController.submit(question,answer);
        if(state.legacyQuestion?.ticket_id!==question.ticket_id)return;
        state.score=Number(receipt.correct);
        beginQuestionTransition(questionFeedbackFromResult({correct:receipt.correct,gloss:receipt.recovery_notice||receipt.correct_answer,accepted:[],kind:'meaning',recovery_notice:receipt.recovery_notice}));
      }catch(error){showAnswerValidation(error.message);}
      finally{setBusy(false);if(state.pendingAdvance)setNextNowEnabled(true);}
      return;
    }

    if (isDictationMode()) {
      setBusy(true);
      try {
      const stored=reviewEntryForWord(word);
      if(stored&&state.quizLanguage==='japanese'){
        const reading=stored.rubric?.reading||japaneseReadingFor(word);
        if(!reading)throw new Error(t('exercise.missingReading'));
        stored.rubric={...stored.rubric,reading};
      }
      clearNextTimer();
      hideResultPanel();
      setNextNowEnabled(false);
      const evaluation = stored?evaluateDictation(word,answer,reviewDictationOptions(word,stored)):dictationEvaluation(word, answer);
      if (evaluation.correct) {
        await removeReviewedWord(word,answer,{correct:true,gloss:evaluation.expected,accepted:evaluation.guidance?[evaluation.guidance]:[],kind:'dictation'});
        state.score += 1;
        unlockAchievement("firstCorrect");
      } else {
        await markWrong(word, answer, evaluation.expected, [evaluation.expected], {
          language: quizLanguageLabel(state.quizLanguage),
          gloss: evaluation.expected,
          accepted: [evaluation.expected],
          notes: evaluation.guidance,
        });
      }
      saveState();
      const result = {
        correct: evaluation.correct,
        gloss: evaluation.expected,
        accepted: evaluation.guidance ? [evaluation.guidance] : [],
        kind: "dictation",
      };
      updateStats();
      beginQuestionTransition(questionFeedbackFromResult(result));
      } catch(error){showAnswerValidation(error.message);}
      finally{setBusy(false);if(state.pendingAdvance)setNextNowEnabled(true);}
      return;
    }

    if (state.mode === "review-current" || state.mode === "review-history") {
      setBusy(true);
      clearNextTimer();
      hideResultPanel();
      setNextNowEnabled(false);

      try {
        let info = reviewEntryForWord(word);
        if (!info) throw new Error(t('exercise.gone'));

        if (!hasUsableMeaning(info) && host.backendAvailable && host.aiAvailable && state.session) {
          $("resultPanel").classList.remove("hidden");
          $("resultTitle").className = "result-title";
          $("resultTitle").textContent = t('exercise.first');
          $("resultGloss").textContent = t('exercise.fetch');
          const rubric = await resolveCurrentQuestionRubric(word);
          if(!answerIsCurrent())return;
          info.correct_answer = limitText(rubric.gloss) || info.correct_answer;
          info.accepted = sanitizeAccepted(rubric.accepted);
          info.rubric = sanitizeStoredRubric(rubric);
          cacheRubric(word, rubric);
          saveState();
        }

        info = reviewEntryForWord(word);
        if (!hasUsableMeaning(info)) {
          throw new Error(t('exercise.initial'));
        }

        const result = localReviewResult(word, answer, info,{gradingMode:info.grading_mode});
        if (result.correct) {
          await removeReviewedWord(word,answer,result);
          state.score += 1;
          unlockAchievement("firstCorrect");
        } else {
          await markWrong(word, answer, result.gloss, result.accepted, result.rubric);
        }
        saveState();
        updateStats();
        beginQuestionTransition(questionFeedbackFromResult(result));
      } catch (error) {
        $("resultPanel").classList.remove("grading", "ai-review", "hidden");
        $("resultPanel").dataset.state = "error";
        $("quizView")?.classList.add("has-feedback");
        if ($("quizView")) $("quizView").dataset.quizState = "error";
        $("resultTitle").className = "result-title bad";
        $("resultTitle").textContent = t('exercise.unavailable');
        $("resultGloss").textContent = error.message;
      } finally {
        setBusy(false);
        if (nextTimer) setNextNowEnabled(true);
      }
      return;
    }

    setBusy(true);
    clearNextTimer();
    hideResultPanel();
    setNextNowEnabled(false);
    $("resultPanel").classList.add("grading");
    $("resultPanel").classList.remove("hidden");
    $("resultPanel").dataset.state = "grading";
    $("quizView")?.classList.add("has-feedback");
    if ($("quizView")) $("quizView").dataset.quizState = "grading";
    $("resultTitle").className = "result-title";
    $("resultTitle").textContent = t('exercise.grading');
    $("resultGloss").textContent = "";
    $("acceptedChips").innerHTML = "";
    judgeController = new AbortController();
    $("cancelJudgeBtn").classList.remove("hidden");

    try {
      const result = await requestMeaningJudgement({
        word,
        answer,
        quizSession: state.quizSession,
        rubric: cachedRubric(word),
        gradingMode: state.gradingMode,
        language: state.quizLanguage,
        controller: judgeController,
      });
      if(!answerIsCurrent())return;
      if (result.rubric) cacheRubric(word, result.rubric);

      if (result.correct) {
        state.score += 1;
        await removeReviewedWord(word,answer);
        unlockAchievement("firstCorrect");
      } else {
        await markWrong(word, answer, result.gloss, result.accepted, result.rubric);
      }

      saveState();
      updateStats();
      beginQuestionTransition(questionFeedbackFromResult(result));
    } catch (error) {
      if (error.name === "AbortError") {
        hideResultPanel();
      } else {
        $("resultPanel").classList.remove("grading", "ai-review", "hidden");
        $("resultPanel").dataset.state = "error";
        $("quizView")?.classList.add("has-feedback");
        if ($("quizView")) $("quizView").dataset.quizState = "error";
        $("resultTitle").className = "result-title bad";
        $("resultTitle").textContent = t('exercise.failed');
        $("resultGloss").textContent = error.message;
      }
    } finally {
      judgeController = null;
      $("cancelJudgeBtn").classList.add("hidden");
      setBusy(false);
      if (nextTimer) setNextNowEnabled(true);
    }
  }

  return {
    showSetupStatus, setView, updateStats, updateQuestionControls, setAnswerLocked,
    setNextNowEnabled, clearNextTimer, hideResultPanel, resumeQuestionTransition,
    isDictationMode, speakCurrentWord, rememberJapaneseVocabularyData, japaneseReadingFor,
    japaneseWrittenFormFor, formatJapaneseDictationAnswer, reviewEntryForWord, hasUsableMeaning,
    localReviewResult, parseWordText, parseWords, cancelVocabularySearch,
    scheduleVocabularySearch, generateAiVocabulary, shuffle, startQuiz, studyLanguageName,
    exerciseModeName, quizPercent, displayQuestionLabels, showWord, saveReviewEvent,
    renderQuestionFeedback, displayFeedbackLabels, clearAnswerValidation, nextWord,
    displayRoundSummary, retryLastRound, requestMeaningJudgement, skipWord, submitAnswer,
    get isAnswerComposing() { return isAnswerComposing; },
    set isAnswerComposing(value) { isAnswerComposing = value; },
    get judgeController() { return judgeController; },
  };
}
