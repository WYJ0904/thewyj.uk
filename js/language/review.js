import { displayLanguage } from "../core/locale.js?release=20261219-aeris-task62-fluid-navigation";
import { bindMessages, t } from "../core/i18n.js?release=20261219-aeris-task62-fluid-navigation";
import { $, formatLocalDateTime } from "../core/ui.js?release=20261219-aeris-task62-fluid-navigation";
import { wrongEntryWord, wrongEntryKey, findWrongEntry, mergeWrongBooks, sanitizeWrongBook } from "./wrong-book.js?release=20261219-aeris-task62-fluid-navigation";
import { orderWrongReview, wrongReviewView, mergeWrongReview, reviewDictationOptions } from "./wrong-review.js?release=20261219-aeris-task62-fluid-navigation";
import { ACHIEVEMENTS } from "./achievements.js?release=20261219-aeris-task62-fluid-navigation";
import {
  analyzeWordList, evaluateDictation, formatWordsForInput, limitText, normalizeMeaning,
  normalizeQuizLanguage, sanitizeQuestionFeedback, sanitizeStoredRubric, wordMatchesLanguage,
} from "./quiz.js?release=20261219-aeris-task62-fluid-navigation";
import { createRetryableImport } from "../core/lazy-controller.js?release=20261219-aeris-task62-fluid-navigation";

const loadPdf = createRetryableImport(new URL("./pdf.js?release=20261219-aeris-task62-fluid-navigation", import.meta.url));

export function createReview(host) {
  const {
    MAX_WORD_IMPORT_BYTES, MAX_WORD_INPUT_CHARS, WRONG_BOOK_EXPORT_TYPE,
    WRONG_BOOK_EXPORT_VERSION, removeLanguageFromWrongBook, state, queueStudyRecordsForSync,
    saveStudyRecords, appendWrongRejudgeLog, saveWrongBooks, saveState, activeWrongBook,
    hasLocalReviewData, offlineRecoveryOwner, offlineDraftStore, studyData, reviewSummary,
    renderDashboard, showRejudgeResultModal, askConfirmation, saveCurrentWordDraft,
    saveProjectRuntime, unassignedLegacyRuntime, showCurriculum, updateLanguageUi,
    unlockAchievement, api, showSetupStatus, updateStats, rememberJapaneseVocabularyData,
    hasUsableMeaning, localReviewResult, parseWordText, parseWords, shuffle, startQuiz,
    studyLanguageName, exerciseModeName, quizPercent, saveReviewEvent, requestMeaningJudgement,
  } = host;
  let wrongActionTimer = null;

  const rejudgeInFlight = new Set();

  let activeWrongRejudgeKey = "";

  function setWrongScope(scope) {
    state.wrongScope = scope === "history" ? "history" : "current";
    const isCurrent = state.wrongScope === "current";
    const currentTab = $("currentWrongTab");
    const historyTab = $("historyWrongTab");
    if (currentTab) {
      currentTab.classList.toggle("active", isCurrent);
      currentTab.setAttribute("aria-selected", String(isCurrent));
      currentTab.setAttribute("tabindex", isCurrent ? "0" : "-1");
    }
    if (historyTab) {
      historyTab.classList.toggle("active", !isCurrent);
      historyTab.setAttribute("aria-selected", String(!isCurrent));
      historyTab.setAttribute("tabindex", !isCurrent ? "0" : "-1");
    }
    showWrongActionMessage("");
    renderWrongBook({ force: true });
  }

  function showWrongActionMessage(message, isError = false) {
    const node = $("wrongActionMessage");
    if (!node) return;
    if (wrongActionTimer) window.clearTimeout(wrongActionTimer);
    wrongActionTimer = null;
    node.textContent = message || "";
    node.classList.toggle("hidden", !message);
    node.classList.toggle("is-error", Boolean(message && isError));
    if (message) {
      wrongActionTimer = window.setTimeout(() => {
        node.textContent = "";
        node.classList.add("hidden");
        node.classList.remove("is-error");
        wrongActionTimer = null;
      }, 9000);
    }
  }

  function adjustStudyRecordAfterRejudge(info) {
    if (!info?.round_id) return false;
    const recent = state.studyRecords.find(item => item.id === info.round_id);
    const record = recent || studyData().records.find(item => item.id === info.round_id);
    if (!record) return false;
    if (info.skipped && record.skipped > 0) record.skipped -= 1;
    else if (!info.skipped && record.wrong > 0) record.wrong -= 1;
    else return false;
    record.correct = Math.min(record.total, record.correct + 1);
    record.accuracy = Math.round((record.correct / record.total) * 100);
    if (recent) saveStudyRecords(record.id);
    else {
      host.studyCache = null;
      queueStudyRecordsForSync(record, []);
      renderDashboard();
    }
    return true;
  }

  function adjustActiveRoundAfterRejudge(word, info, result) {
    if (!state.roundActive || !info?.round_id || info.round_id !== state.roundId) return false;
    const questionIndex=state.words.findIndex((candidate,index)=>candidate===word&&(!state.reviewKeys.length
      ||state.reviewAnswers[index]?.reviewId===info.review_id||state.reviewKeys[index]===wrongEntryKey(word,info.language,info.question_type)));
    if(questionIndex<0)return false;
    if (info.skipped) {
      if (state.roundSkipped <= 0) return false;
      state.roundSkipped -= 1;
    }
    state.score = Math.min(state.words.length, state.score + 1);
    const correctedFeedback=sanitizeQuestionFeedback({type:'answer',correct:true,gloss:result.gloss||info.correct_answer,
      accepted:result.accepted||info.accepted,kind:info.question_type==='dictation'?'dictation':'meaning'});
    if(state.reviewAnswers[questionIndex])state.reviewAnswers[questionIndex].feedback=correctedFeedback;
    if (state.pendingAdvance?.roundId === state.roundId && state.pendingAdvance.questionIndex === questionIndex) {
      state.pendingAdvance.feedback = sanitizeQuestionFeedback({
        type: "answer",
        correct: true,
        gloss: result.gloss || info.correct_answer,
        accepted: result.accepted || info.accepted,
        kind: info.question_type === "dictation" ? "dictation" : "meaning",
      });
    }
    updateStats();
    saveProjectRuntime();
    return true;
  }

  async function evaluateWrongRejudgeAnswer(word, answer, info) {
    const language = normalizeQuizLanguage(info.language) || (wordMatchesLanguage(word, "english") ? "english" : "japanese");
    const gradingMode = ["strict", "normal", "lenient"].includes(info.grading_mode) ? info.grading_mode : "normal";
    if (info.question_type === "dictation") {
      const reading=info.rubric?.reading||state.japaneseReadings[word];
      if(language==='japanese'&&!reading&&!/^[\p{Script=Hiragana}\p{Script=Katakana}ー]+$/u.test(word))throw new Error(t('journey.readingRequired'));
      if(reading)info.rubric={...info.rubric,reading};
      const evaluation = evaluateDictation(word,answer,reviewDictationOptions(word,info));
      return {
        correct: evaluation.correct,
        gloss: evaluation.expected,
        accepted: evaluation.guidance ? [evaluation.guidance] : [],
        reason: evaluation.correct ? t('exercise.dictationRuleOk') : evaluation.guidance || t('exercise.dictationRuleWrong'),
      };
    }

    const localResult = () => localReviewResult(word, answer, info, { language, gradingMode });
    if (host.backendAvailable && state.session) {
      try {
        const authorization = await api("/api/quiz/start", { language, words: [word] });
        const storedRubric = sanitizeStoredRubric(info.rubric, info.correct_answer, info.accepted);
        const result = await requestMeaningJudgement({
          word,
          answer,
          quizSession: authorization.quiz_session,
          rubric: storedRubric.gloss ? storedRubric : null,
          gradingMode,
          language,
        });
        return {
          correct: Boolean(result.correct),
          gloss: result.gloss || storedRubric.gloss,
          accepted: result.accepted || storedRubric.accepted,
          reason: result.correct ? t('exercise.serverRuleOk') : t('exercise.serverRuleWrong'),
        };
      } catch (error) {
        if (!hasUsableMeaning(info)) throw error;
        const result = localResult();
        return {
          correct: result.correct,
          gloss: result.gloss,
          accepted: result.accepted,
          reason: t(result.correct ? 'exercise.localFallbackOk' : 'exercise.localFallbackWrong'),
        };
      }
    }
    if (!hasUsableMeaning(info)) throw new Error(t('exercise.noReference'));
    const result = localResult();
    return {
      correct: result.correct,
      gloss: result.gloss,
      accepted: result.accepted,
      reason: result.correct ? t('exercise.localRuleOk') : t('exercise.localRuleWrong'),
    };
  }

  async function rejudgeWrongAnswer(entryKey, scope, answer, controls) {
    const key = `${scope}:${entryKey}`;
    if (rejudgeInFlight.has(key)) return;
    const source = scope === "history" ? state.historyWrongBook : state.currentWrongBook;
    const info = source[entryKey];
    if (!info) return;
    const word=wrongEntryWord(entryKey,info),owner=String(state.account?.id||''),profile=state.profile;
    const cleanAnswer = limitText(answer, 240);
    if (!cleanAnswer) {
      controls.input.setAttribute("aria-invalid", "true");
      controls.status.textContent = info.question_type === "dictation" ? t('exercise.dictation') : t('exercise.answer');
      controls.input.focus();
      return;
    }
    rejudgeInFlight.add(key);
    const idleStatus = controls.status.textContent;
    controls.input.removeAttribute("aria-invalid");
    controls.submit.disabled = true;
    controls.cancel.disabled = true;
    controls.submit.textContent = t('exercise.checking');
    controls.status.textContent = t('exercise.rules');
    try {
      const result = await evaluateWrongRejudgeAnswer(word, cleanAnswer, info);
      if(String(state.account?.id||'')!==owner||state.profile!==profile||source[entryKey]?.review_id!==info.review_id)return;
      const checkedAt = new Date().toISOString();
      appendWrongRejudgeLog({
        word,
        original_answer: info.original_answer || info.last_answer || "",
        submitted_answer: cleanAnswer,
        question_type: info.question_type,
        language: info.language,
        grading_mode: info.grading_mode,
        round_id: info.round_id,
        old_result: "incorrect",
        new_result: result.correct ? "correct" : "incorrect",
        reason: result.reason,
        checked_at: checkedAt,
      });
      if (result.correct) {
        const corrected=new Set((info.review?.events||[]).filter(event=>event.kind==='correction').map(event=>event.corrects));
        const original=(info.review?.events||[]).findLast(event=>event.kind!=='correction'&&!event.correct&&!corrected.has(event.id));
        const event={id:crypto.randomUUID(),at:checkedAt,correct:true,kind:'correction',corrects:original?.id,...(original?.attempt_id?{corrects_attempt_id:original.attempt_id}:{})};
        if(original)await saveReviewEvent(scope,entryKey,info,{event,answer:cleanAnswer,attempt_id:`correction:${event.id}`,forceQueue:await host.wrongReviewController.isSyncCandidate(original.id),localOnly:await host.wrongReviewController.isLocalEvent(original.id)});
        for(const book of [state.currentWrongBook,state.historyWrongBook]){
          const target=findWrongEntry(book,word,info.language,info.question_type);
          if(target?.info.review_id!==info.review_id)continue;
          book[target.key]={...target.info,review_updated_at:checkedAt,rejudged_at:checkedAt,rejudge_result:'correct',rejudge_reason:result.reason,
            review:original?mergeWrongReview(target.info.review,{version:1,algorithm:'wrong-review-v1',events:[event]}):target.info.review};
        }
        const adjusted = info.rejudge_result!=='correct'&&(adjustActiveRoundAfterRejudge(word, info, result) || adjustStudyRecordAfterRejudge(info));
        saveWrongBooks();
        void host.wrongReviewController.sync();
        renderWrongBook({ force: true });
        showRejudgeResultModal(
          t('exercise.rechecked'),
          t('exercise.fixed',{word,adjustment:adjusted?t('exercise.adjust'):''}),
          "success",
        );
      } else {
        [state.currentWrongBook, state.historyWrongBook].forEach((book) => {
          const target=findWrongEntry(book,word,info.language,info.question_type);
          if (target?.info.review_id!==info.review_id) return;
          book[target.key] = sanitizeWrongBook({ [target.key]: {
            ...target.info,
            rejudged_at: checkedAt,
            review_updated_at: checkedAt,
            rejudge_result: "incorrect",
            rejudge_reason: result.reason,
          } })[target.key];
        });
        saveWrongBooks();
        renderWrongBook({ force: true });
        showRejudgeResultModal(
          t('exercise.incorrect'),
          t('exercise.same',{word}),
          "warning",
        );
      }
      if (owner) offlineDraftStore.remove(owner, `wrong_rejudge:${key}`);
    } catch (error) {
      controls.status.textContent = idleStatus;
      showRejudgeResultModal(
        t('exercise.failure'),
        t('exercise.reason',{word,error:error.message||t('exercise.connection')}),
        "error",
      );
    } finally {
      rejudgeInFlight.delete(key);
      if (controls.submit.isConnected) {
        controls.submit.disabled = false;
        controls.cancel.disabled = false;
        controls.submit.textContent = t('shell.judge');
      }
    }
  }

  function renderWrongBook(options = {}) {
    const list = $("wrongList");
    const editingWrongAnswer = list.querySelector(".wrong-rejudge-form:not(.hidden)");
    if (!options.force && (activeWrongRejudgeKey || editingWrongAnswer)) {
      host.learningSyncWrongRenderPending = true;
      return false;
    }
    host.learningSyncWrongRenderPending = false;
    activeWrongRejudgeKey = "";
    list.innerHTML = "";
    const currentCount = Object.keys(activeWrongBook("current")).length;
    const historyCount = Object.keys(activeWrongBook("history")).length;
    [["reviewBtn", currentCount], ["exportBtn", currentCount], ["clearWrongBtn", currentCount], ["reviewHistoryBtn", historyCount], ["exportHistoryBtn", historyCount], ["clearHistoryBtn", historyCount]].forEach(([id, count]) => {
      const button = $(id);
      if (!button) return;
      button.disabled = count === 0;
      button.title = count === 0 ? t('exercise.none') : "";
    });
    const scope = state.wrongScope;
    const book = activeWrongBook(scope);
    const query = normalizeMeaning($("wrongSearchInput")?.value || "");
    const allEntries = Object.entries(book).sort((a, b) => (b[1].wrong_count || 0) - (a[1].wrong_count || 0));
    const entries = query ? allEntries.filter(([word, info]) => (
      [word, info.last_answer, info.correct_answer, ...(info.accepted || [])]
        .some((value) => normalizeMeaning(value).includes(query))
    )) : allEntries;
    $('wrongScopeLabel').textContent = [state.profile, scope==='history'?t('exercise.history'):t('exercise.round'), t('exercise.total',{count:allEntries.length}),query?t('exercise.shown',{count:entries.length}):''].filter(Boolean).join(' · ');

    if (!entries.length) {
      const empty = document.createElement("p");
      empty.className = "error";
      empty.textContent = query ? t('exercise.noMatch') : scope === "history" ? t('exercise.noPast') : t('exercise.noCurrent');
      list.appendChild(empty);
      updateStats();
      return;
    }

    const template = $("wrongItemTemplate");
    entries.forEach(([entryKey, info], entryIndex) => {
      const word=wrongEntryWord(entryKey,info);
      const node = template.content.cloneNode(true);
      bindMessages(node);
      node.querySelector(".wrong-item").dataset.word = word;
      node.querySelector("h3").textContent = word;
      node.querySelector("p").textContent = info.skipped
        ? t('exercise.skipped',{correct:info.correct_answer||t('exercise.notProvided')})
        : t('exercise.reference',{answer:info.last_answer||'',correct:info.correct_answer||''});
      node.querySelector("strong").textContent = t('exercise.prior',{count:info.wrong_count||0});
      const rejudgeStatus = node.querySelector(".wrong-rejudge-status");
      const review=wrongReviewView(info,Date.now(),host.wrongReviewController?.confirmed(entryKey,info));
      const wrongArticle = node.querySelector(".wrong-item");
      if (wrongArticle) wrongArticle.dataset.reviewStatus = review.status;
      const pill = node.querySelector(".wrong-review-pill");
      if (pill) {
        if (host.wrongReviewController?.allowed()) {
          const label = review.mastered ? t('exercise.mastered') : review.due ? t('exercise.due') : t('exercise.scheduled');
          pill.textContent = `${label} · ${quizPercent(review.score)}`;
          pill.dataset.reviewStatus = review.status;
          pill.classList.remove("hidden");
        } else {
          pill.classList.add("hidden");
        }
      }
      const progress=host.wrongReviewController?.allowed()?` · ${host.wrongReviewController.confirmed(entryKey,info)?t('exercise.confirmed'):t('exercise.local')} · ${review.mastered?t('exercise.mastered'):review.due?t('exercise.due'):t('exercise.next',{time:formatLocalDateTime(review.next_review_at)})}`:'';
      const persistedStatus = `${info.question_type==='dictation'?t('search.dictation'):t('search.meaning')}${progress}${info.rejudge_result==='correct'?' · '+t('exercise.corrected'):''}${displayLanguage()==='zh-CN'?'；':' · '}${t('exercise.recheck')}`;
      rejudgeStatus.textContent = persistedStatus;
      const openButton = node.querySelector(".wrong-rejudge-button");
      const form = node.querySelector(".wrong-rejudge-form");
      const input = node.querySelector(".wrong-rejudge-input");
      const submit = node.querySelector(".wrong-rejudge-submit");
      const cancel = node.querySelector(".wrong-rejudge-cancel");
      const formId = `wrongRejudgeForm-${scope}-${entryIndex}`;
      const interactionKey = `${scope}:${entryKey}`;
      const rejudgeDraftId = `wrong_rejudge:${interactionKey}`;
      const savedRejudgeDraft = state.account?.id ? offlineDraftStore.get(String(state.account.id), rejudgeDraftId) : null;
      let openingGuardTimer = null;
      form.id = formId;
      openButton.setAttribute("aria-controls", formId);
      openButton.setAttribute("aria-expanded", "false");
      input.placeholder = info.question_type === "dictation" ? t('exercise.retry') : t('exercise.meaning');
      if (savedRejudgeDraft?.data?.answer) {
        input.value = String(savedRejudgeDraft.data.answer);
        rejudgeStatus.textContent = `${persistedStatus} · ${t('exercise.draft')}`;
      }
      const guardOpeningInteraction = () => {
        activeWrongRejudgeKey = interactionKey;
        window.clearTimeout(openingGuardTimer);
        openingGuardTimer = window.setTimeout(() => {
          if (form.classList.contains("hidden") && activeWrongRejudgeKey === interactionKey) {
            activeWrongRejudgeKey = "";
            if (host.learningSyncWrongRenderPending) queueMicrotask(renderWrongBook);
          }
        }, 1000);
      };
      openButton.addEventListener("pointerdown", guardOpeningInteraction, { passive: true });
      openButton.addEventListener("mousedown", guardOpeningInteraction, { passive: true });
      openButton.addEventListener("click", () => {
        window.clearTimeout(openingGuardTimer);
        const opening = form.classList.contains("hidden");
        form.classList.toggle("hidden", !opening);
        activeWrongRejudgeKey = opening ? interactionKey : "";
        openButton.setAttribute("aria-expanded", String(opening));
        rejudgeStatus.textContent = opening ? (input.value.trim() ? t('exercise.restored') : t('exercise.enter')) : persistedStatus;
        if (opening) input.focus();
      });
      input.addEventListener("input", () => {
        const ownerId = offlineRecoveryOwner();
        if (!ownerId) return;
        if (input.value.trim()) {
          offlineDraftStore.set(ownerId, rejudgeDraftId, "wrong_rejudge", { answer: input.value }, { label: t('journey.draft',{a:word}) });
        } else {
          offlineDraftStore.remove(ownerId, rejudgeDraftId);
        }
      });
      cancel.addEventListener("click", () => {
        const ownerId = offlineRecoveryOwner();
        if (ownerId) offlineDraftStore.remove(ownerId, rejudgeDraftId);
        form.classList.add("hidden");
        activeWrongRejudgeKey = "";
        openButton.setAttribute("aria-expanded", "false");
        input.removeAttribute("aria-invalid");
        rejudgeStatus.textContent = persistedStatus;
        if (host.learningSyncWrongRenderPending) {
          queueMicrotask(renderWrongBook);
        } else {
          openButton.focus();
        }
      });
      let rejudgeComposing = false;
      input.addEventListener("compositionstart", () => { rejudgeComposing = true; });
      input.addEventListener("compositionend", () => { rejudgeComposing = false; });
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter" && (rejudgeComposing || event.isComposing || event.keyCode === 229)) {
          event.stopPropagation();
        }
      });
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        if (rejudgeComposing || event.isComposing || event.keyCode === 229) return;
        rejudgeWrongAnswer(entryKey, scope, input.value, { input, submit, cancel, status: rejudgeStatus });
      });
      node.querySelector(".wrong-remove-button").addEventListener("click", () => {
        askConfirmation(t('exercise.remove',{scope:scope==='history'?t('exercise.past'):t('exercise.current'),word}), () => {
          const target = scope === "history" ? state.historyWrongBook : state.currentWrongBook;
          delete target[entryKey];
          saveState();
          renderWrongBook({ force: true });
        });
      });
      if (info.curriculum?.lesson_id) {
        const actionsRow = node.querySelector(".wrong-item-actions");
        if (actionsRow) {
          const jumpBtn = document.createElement("button");
          jumpBtn.type = "button";
          jumpBtn.className = "button-ghost wrong-curriculum-button";
          jumpBtn.textContent = info.curriculum.lesson_title
            ? `回到章节：${String(info.curriculum.lesson_title).slice(0, 22)}`
            : "回到原课程章节";
          jumpBtn.addEventListener("click", () => {
            void showCurriculum(true, ++host.routeGeneration, {
              courseId: info.curriculum.course_id || "",
              lessonId: info.curriculum.lesson_id,
            });
          });
          actionsRow.appendChild(jumpBtn);
        }
      }
      list.appendChild(node);
    });
    updateStats();
    renderWrongReviewStatus();
    return true;
  }

  function renderWrongReviewStatus(){
    const status=$('wrongReviewStatus');
    if(status)status.textContent=[host.wrongReviewController?.status(),host.masteryController?.status()].filter(Boolean).join(' ');
    const recovery=$('legacyRecoveryBtn');
    if(recovery)recovery.classList.toggle('hidden',!host.masteryController?.pendingQuestion()&&!unassignedLegacyRuntime());
    const summary = $("studyWrongReviewSummary");
    if (summary && state.quizLanguage) {
      const {wrong, due, mastered} = reviewSummary(state.quizLanguage);
      const button = $("planStartReview");
      button.textContent = due ? t('exercise.startDue',{count:due}) : t('exercise.start');
      button.disabled = !wrong;
      summary.textContent = due === null ? t('exercise.notEnabled',{count:wrong}) :
        t('exercise.summary',{count:wrong,due,mastered});
    }
  }

  async function startWrongReview(scope) {
    const book=activeWrongBook(scope);
    const recent=Object.entries(book).filter(([,info])=>info.review.events.length).sort((a,b)=>Date.parse(a[1].review.events.at(-1).at)-Date.parse(b[1].review.events.at(-1).at)).slice(-5).map(([key])=>key);
    const ordered=host.wrongReviewController.allowed()?orderWrongReview(book,{scope,recent,confirmed:host.wrongReviewController.confirmed}):{entries:shuffle(Object.entries(book).map(([key,info])=>({key,info}))),feedback:'fallback'};
    if (!ordered.entries.length) {
      renderWrongBook({ force: true });
      return;
    }
    if(ordered.feedback==='none_due'||ordered.feedback==='all_mastered'){
      showWrongActionMessage(ordered.feedback==='all_mastered'?t('exercise.extra'):t('exercise.optional'));
    }
    state.wrongScope=scope;
    await startQuiz(ordered.entries.map(entry=>wrongEntryWord(entry.key,entry.info)),scope==='history'?'review-history':'review-current',{reviewEntries:ordered.entries,reviewFeedback:ordered.feedback});
  }

  async function exportWrongBook(scope = "current") {
    const book = activeWrongBook(scope);
    if (!Object.keys(book).length) {
      showWrongActionMessage(scope === "history"
        ? t('exercise.noHistoryPdf')
        : t('exercise.noPdf'), true);
      return;
    }

    const button = scope === "history" ? $("exportHistoryBtn") : $("exportBtn");
    const previousText = button ? button.textContent : "";
    if (button) {
      button.disabled = true;
      button.textContent = t('exercise.export');
    }
    showWrongActionMessage("");

    try {
      const owner = state.session;
      const { createWrongBookPdf } = await loadPdf();
      if (owner !== state.session) return;
      const blob = await createWrongBookPdf(book, {
        title: scope === "history" ? t('journey.pastTitle') : t('journey.roundTitle'),
        meta: {
          profile: state.profile,
          scope: scope === "history" ? t('exercise.history') : t('exercise.round'),
          grading_mode: $('gradingModeSelect').selectedOptions[0]?.textContent || state.gradingMode,
          language: studyLanguageName(state.quizLanguage),
          practice_mode: exerciseModeName(state.practiceMode),
          achievement_count: ACHIEVEMENTS.filter((item) => state.achievements[item.id]).length,
        },
      });
      const contentType = blob.type || "";
      const signature = await blob.slice(0, 4).text();
      if (!contentType.includes("application/pdf") || signature !== "%PDF") throw new Error(t('exercise.noFile'));
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `wrong-book-${scope}-${Date.now()}.pdf`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      unlockAchievement("firstPdf");
      showWrongActionMessage(t('exercise.download'));
    } catch (error) {
      showWrongActionMessage(t('exercise.exportError',{error:error.message||t('exercise.permissions')}), true);
    } finally {
      if (button) {
        button.disabled = false;
        button.textContent = previousText;
      }
    }
  }

  function exportWrongData() {
    const payload = {
      type: WRONG_BOOK_EXPORT_TYPE,
      version: WRONG_BOOK_EXPORT_VERSION,
      exportedAt: new Date().toISOString(),
      profile: state.profile,
      language: state.quizLanguage,
      currentWrongBook: sanitizeWrongBook(activeWrongBook("current")),
      historyWrongBook: sanitizeWrongBook(activeWrongBook("history")),
      legacyTask26Recovery: host.masteryController?.backup(),
    };
    const safeProfile = state.profile.replace(/[\\/:*?"<>|]+/g, "-") || "default";
    downloadText(`wrong-book-${safeProfile}-${Date.now()}.json`, JSON.stringify(payload, null, 2), "application/json;charset=utf-8");
    showWrongActionMessage(t('journey.downloading'));
  }

  function importedWrongBooks(payload) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      throw new Error(t('journey.badFormat'));
    }

    if (payload.type === WRONG_BOOK_EXPORT_TYPE) {
      if (Number(payload.version) > WRONG_BOOK_EXPORT_VERSION) throw new Error(t('journey.newer'));
      return {
        current: sanitizeWrongBook(payload.currentWrongBook),
        history: sanitizeWrongBook(payload.historyWrongBook),
        language: normalizeQuizLanguage(payload.language),
      };
    }

    if (payload.wrongBook && typeof payload.wrongBook === "object") {
      const book = sanitizeWrongBook(payload.wrongBook);
      return {
        current: payload.scope === "current" ? book : {},
        history: book,
        language: normalizeQuizLanguage(payload.language),
      };
    }

    return { current: {}, history: sanitizeWrongBook(payload), language: "" };
  }

  async function importWrongData(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    event.target.value = "";

    try {
      if (file.size > 16 * 1024 * 1024) throw new Error(t('journey.bookSize'));
      const payload = JSON.parse(await file.text());
      const imported = importedWrongBooks(payload);
      if (imported.language && imported.language !== state.quizLanguage) {
        throw new Error(t('journey.project',{a:studyLanguageName(imported.language)}));
      }
      const importedAt=new Date().toISOString();
      for(const book of [imported.current,imported.history])for(const info of Object.values(book))info.review_updated_at=importedAt;
      state.currentWrongBook = mergeWrongBooks(state.currentWrongBook, imported.current);
      state.historyWrongBook = mergeWrongBooks(state.historyWrongBook, imported.history);
      if (!state.quizLanguage && imported.language) state.quizLanguage = imported.language;
      saveState();
      updateLanguageUi();
      updateStats();
      renderWrongBook({ force: true });
      $("offlineReviewBtn").classList.toggle("hidden", !hasLocalReviewData());
      alert(t('journey.reviewReady',{a:Object.keys(state.historyWrongBook).length}));
    } catch (error) {
      alert(t('journey.bookFailed',{a:error.message}));
    } finally {
      event.target.value = "";
    }
  }

  function downloadText(filename, text, type = "text/plain;charset=utf-8") {
    const blob = new Blob([text], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportWords() {
    const words = analyzeWordList(parseWords(), state.quizLanguage).valid;
    if (!words.length) return;
    downloadText(`vocab-words-${Date.now()}.txt`, formatWordsForInput(words));
  }

  function confirmClearWords() {
    const count = parseWords().length;
    if (!count) return;
    askConfirmation(t('journey.clear',{a:count}), () => {
      $("wordInput").value = "";
      saveCurrentWordDraft();
      updateStats();
    });
  }

  function confirmClearWrongBook(scope) {
    const history = scope === "history";
    const count = Object.keys(activeWrongBook(history ? "history" : "current")).length;
    if (!count) return;
    askConfirmation(t('journey.clearWrong',{a:history ? t('exercise.past') : t('exercise.current'),b:count}), () => {
      if (history) state.historyWrongBook = removeLanguageFromWrongBook(state.historyWrongBook);
      else state.currentWrongBook = removeLanguageFromWrongBook(state.currentWrongBook);
      saveState();
      renderWrongBook({ force: true });
    });
  }

  function parseImportedWords(text) {
    const trimmed = text.trim();
    if (!trimmed) return [];

    try {
      const data = JSON.parse(trimmed);
      if (Array.isArray(data)) return parseWordText(data.map(String).join("\n"));
      if (Array.isArray(data.words)) {
        rememberJapaneseVocabularyData(data.readings || {}, data.written_forms || {});
        return parseWordText(data.words.map(String).join("\n"));
      }
    } catch (_) {
      // Fall through to plain text parsing.
    }

    return parseWordText(trimmed);
  }

  async function importWords(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    event.target.value = "";
    try {
      if (file.size > MAX_WORD_IMPORT_BYTES) throw new Error(t('journey.fileSize'));
      const text = await file.text();
      if (text.length > MAX_WORD_INPUT_CHARS) throw new Error(t('journey.tooLong'));
      const analysis = analyzeWordList(parseImportedWords(text), state.quizLanguage);
      if (analysis.valid.length) {
        $("wordInput").value = formatWordsForInput(analysis.valid);
        saveCurrentWordDraft();
        updateStats();
        if (analysis.invalid.length || analysis.duplicates) {
          showSetupStatus(t('journey.skipped',{a:analysis.invalid.length,b:analysis.duplicates}), "info");
        } else {
          showSetupStatus(t('journey.importedWords',{a:analysis.valid.length}), "success");
        }
      } else {
        throw new Error(t('journey.noTest',{a:studyLanguageName(state.quizLanguage)}));
      }
    } catch (error) {
      showSetupStatus(t('journey.importList',{a:error.message}), "error");
    } finally {
      event.target.value = "";
    }
  }

  return {
    setWrongScope, showWrongActionMessage, renderWrongBook, renderWrongReviewStatus,
    startWrongReview, exportWrongBook, exportWrongData, importWrongData, downloadText,
    exportWords, confirmClearWords, confirmClearWrongBook, importWords,
    get activeWrongRejudgeKey() { return activeWrongRejudgeKey; },
  };
}
