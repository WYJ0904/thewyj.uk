import { t } from "../core/i18n.js?release=20261219-aeris-task58-workspaces-r3";
import { APP_VERSION } from "../core/config.js?release=20261219-aeris-task58-workspaces-r3";
import { hasStorageWriteFailure, loadJson, safeStorageSet } from "../core/storage.js?release=20261219-aeris-task58-workspaces-r3";
import { $ } from "../core/ui.js?release=20261219-aeris-task58-workspaces-r3";
import { PLAN_ID } from "./study-plan.js?release=20261219-aeris-task58-workspaces-r3";
import { sanitizeStudyRecords } from "./history.js?release=20261219-aeris-task58-workspaces-r3";
import { DEFAULT_PROFILE, LANGUAGE_LABELS, normalizePracticeMode, sanitizeProfile } from "./quiz.js?release=20261219-aeris-task58-workspaces-r3";
import { sanitizeWrongBook } from "./wrong-book.js?release=20261219-aeris-task58-workspaces-r3";

export function createStudySync(host) {
  const {
    localStorage, ACCOUNT_DATA_VERSION, STUDY_DATA_VERSION, learningSyncAdapter, state,
    accountStorageId, accountProfileKey, wrongBookKey, achievementKey, studyHistoryKey,
    studyGoalKey, projectPreferencesKey, accountAiSuggestionSettingsKey, setDashboardService,
    renderDashboard, updateAiSuggestionControls, updatePracticeUi, api, changeProfile,
  } = host;
  let learningSyncManager = null;
  let learningSyncAccountId = "";
  let applyingLearningSync = false;
  let learningSyncRenderQueued = false;
  let learningSyncWrongRenderPending = false;

  let learningSyncStatus = {
    status: "synced",
    label: t('planner.saved'),
    detail: "",
    pending: 0,
    server_version: 0,
  };

  function learningSyncApi() {
    return learningSyncAdapter.api();
  }

  function learningSyncRecordId(kind, ...components) {
    return learningSyncAdapter.recordId(kind, ...components);
  }

  function learningSyncGroupPrefix(kind, ...components) {
    return learningSyncAdapter.groupPrefix(kind, ...components);
  }

  function learningSyncRecord(dataType, kind, components, payload, updatedAt = "") {
    return learningSyncAdapter.record(dataType, kind, components, payload, updatedAt);
  }

  function decodeProfileStorageName(value) {
    return learningSyncAdapter.decodeProfile(value);
  }

  function savedProjectPreferences(language, account = state.account) {
    const scoped = loadJson(projectPreferencesKey(language, account), null);
    if (scoped && typeof scoped === "object" && !Array.isArray(scoped)) {
      return {
        gradingMode: ["strict", "normal", "lenient"].includes(scoped.gradingMode) ? scoped.gradingMode : "normal",
        practiceMode: normalizePracticeMode(scoped.practiceMode),
      };
    }
    return {
      gradingMode: ["strict", "normal", "lenient"].includes(localStorage.getItem(`gradingMode:${language}`))
        ? localStorage.getItem(`gradingMode:${language}`)
        : "normal",
      practiceMode: normalizePracticeMode(localStorage.getItem(`practiceMode:${language}`)),
    };
  }

  function savedAiSuggestionSettings(language, account = state.account) {
    const scoped = loadJson(accountAiSuggestionSettingsKey(language, account), null);
    if (scoped && typeof scoped === "object" && !Array.isArray(scoped)) return scoped;
    return loadJson(`aiSuggestSettings:${language}`, {});
  }

  function collectLegacyLearningSyncRecords(account = state.account) {
    if (!account?.id || !learningSyncApi()) return [];
    const records = [];
    const encodedAccount = accountStorageId(account);
    const keys = [];
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (key) keys.push(key);
    }

    const wrongPrefix = `wrongBook:v${ACCOUNT_DATA_VERSION}:${encodedAccount}:`;
    const achievementPrefix = `achievements:v${ACCOUNT_DATA_VERSION}:${encodedAccount}:`;
    const historyPrefix = `studyHistory:v${STUDY_DATA_VERSION}:${encodedAccount}:`;
    const goalPrefix = `studyGoal:v${STUDY_DATA_VERSION}:${encodedAccount}:`;
    keys.forEach((key) => {
      if (key.startsWith(wrongPrefix)) {
        const remainder = key.slice(wrongPrefix.length);
        const separator = remainder.indexOf(":");
        const scope = remainder.slice(0, separator);
        const profile = decodeProfileStorageName(remainder.slice(separator + 1));
        if (!["current", "history"].includes(scope) || separator < 1) return;
        Object.entries(sanitizeWrongBook(loadJson(key, {}))).forEach(([word, info]) => {
          records.push(learningSyncRecord(
            "wrong_book",
            "wrong",
            [profile, scope, word],
            info,
            info.review_updated_at || info.rejudged_at || info.last_time,
          ));
        });
        return;
      }
      if (key.startsWith(achievementPrefix)) {
        const profile = decodeProfileStorageName(key.slice(achievementPrefix.length));
        Object.entries(loadJson(key, {})).forEach(([achievementId, unlockedAt]) => {
          if (!achievementId || !unlockedAt) return;
          records.push(learningSyncRecord(
            "achievement",
            "achievement",
            [profile, achievementId],
            { unlocked_at: String(unlockedAt) },
            unlockedAt,
          ));
        });
        return;
      }
      if (key.startsWith(historyPrefix)) {
        const profile = decodeProfileStorageName(key.slice(historyPrefix.length));
        sanitizeStudyRecords(loadJson(key, [])).forEach((record) => {
          records.push(learningSyncRecord(
            "test_history",
            "history",
            [profile, record.id],
            record,
            record.finishedAt,
          ));
        });
        return;
      }
      if (key.startsWith(goalPrefix)) {
        const remainder = key.slice(goalPrefix.length);
        const separator = remainder.lastIndexOf(":");
        const profile = decodeProfileStorageName(remainder.slice(0, separator));
        const language = remainder.slice(separator + 1);
        const goal = Number.parseInt(localStorage.getItem(key), 10);
        if (separator > 0 && LANGUAGE_LABELS[language] && Number.isInteger(goal) && goal >= 1 && goal <= 500) {
          records.push(learningSyncRecord("daily_goal", "goal", [profile, language], { goal }));
        }
      }
    });

    Object.keys(LANGUAGE_LABELS).forEach((language) => {
      records.push(learningSyncRecord("language_settings", "settings", [language], {
        ...savedProjectPreferences(language, account),
        aiSuggestion: savedAiSuggestionSettings(language, account),
      }));
    });
    // An undated legacy preference can seed an empty account, but must not
    // outrank an existing cloud selection as a new edit on every fresh browser.
    const legacyProfile = sanitizeProfile(localStorage.getItem(accountProfileKey(account)) || DEFAULT_PROFILE);
    if (legacyProfile !== DEFAULT_PROFILE) records.push(learningSyncRecord("learning_config", "config", ["active_profile"], {
      profile: legacyProfile,
    }, new Date(0).toISOString()));
    return records.filter((record) => record.record_id);
  }

  function scheduleLearningSyncRender() {
    if (learningSyncRenderQueued) return;
    learningSyncRenderQueued = true;
    queueMicrotask(() => {
      learningSyncRenderQueued = false;
      renderDashboard();
      if ($("wrongList")) {
        const editingWrongAnswer = $("wrongList")?.querySelector(".wrong-rejudge-form:not(.hidden)");
        if (host.activeWrongRejudgeKey || editingWrongAnswer) learningSyncWrongRenderPending = true;
        else host.renderWrongBook();
      }
      if ($("achievementsView")?.classList.contains("active")) host.renderAchievements();
      if ($("studyView")?.classList.contains("active")) host.renderStudyDashboard();
    });
  }

  function applyLearningSyncRecord(record) {
    if (!state.account?.id || learningSyncAccountId !== String(state.account.id)) return;
    const parsed = learningSyncApi()?.parseRecordId(record.record_id);
    if (!parsed) return;
    const [first, second, third] = parsed.components;
    if (record.record_id === PLAN_ID || record.data_type === "test_history" || record.data_type === "daily_goal") host.studyCache = null;
    if (record.plan_conflict) host.plannerView?.message(t('planner.remote'));
    if (record.plan_invalid) host.plannerView?.message(t('planner.invalid'));
    if (record.history_invalid) host.plannerView?.message(t('planner.omitted'));
    applyingLearningSync = true;
    try {
      if (record.data_type === "wrong_book" && parsed.kind === "wrong" && first && ["current", "history"].includes(second) && third) {
        const key = wrongBookKey(second, state.account, first);
        const book = sanitizeWrongBook(loadJson(key, {}));
        if (record.deleted) delete book[third];
        else {
          const cleaned = sanitizeWrongBook({ [third]: record.payload });
          if (cleaned[third]) book[third] = cleaned[third];
        }
        safeStorageSet(localStorage, key, JSON.stringify(book));
        if (first === state.profile) {
          if (second === "history") state.historyWrongBook = book;
          else state.currentWrongBook = book;
        }
      } else if (record.data_type === "achievement" && parsed.kind === "achievement" && first && second && !record.deleted) {
        const key = achievementKey(state.account, first);
        const achievements = loadJson(key, {});
        if (!achievements[second]) achievements[second] = String(record.payload.unlocked_at || record.updated_at);
        safeStorageSet(localStorage, key, JSON.stringify(achievements));
        if (first === state.profile) state.achievements = achievements;
      } else if (record.data_type === "test_history" && parsed.kind === "history" && first && second) {
        const key = studyHistoryKey(state.account, first);
        const history = sanitizeStudyRecords(loadJson(key, [])).filter((item) => item.id !== second);
        if (!record.deleted) history.push(record.payload);
        const cleaned = sanitizeStudyRecords(history);
        safeStorageSet(localStorage, key, JSON.stringify(cleaned));
        if (first === state.profile) state.studyRecords = cleaned;
      } else if (record.data_type === "daily_goal" && parsed.kind === "goal" && first && LANGUAGE_LABELS[second]) {
        const key = studyGoalKey(second, state.account, first);
        if (record.deleted) localStorage.removeItem(key);
        else {
          const goal = Math.max(1, Math.min(500, Number.parseInt(record.payload.goal, 10) || 20));
          safeStorageSet(localStorage, key, String(goal));
        }
      } else if (record.data_type === "language_settings" && parsed.kind === "settings" && LANGUAGE_LABELS[first]) {
        if (record.deleted) {
          localStorage.removeItem(projectPreferencesKey(first));
          localStorage.removeItem(accountAiSuggestionSettingsKey(first));
        } else {
          const settings = {
            gradingMode: ["strict", "normal", "lenient"].includes(record.payload.gradingMode)
              ? record.payload.gradingMode
              : "normal",
            practiceMode: normalizePracticeMode(record.payload.practiceMode),
          };
          safeStorageSet(localStorage, projectPreferencesKey(first), JSON.stringify(settings));
          const aiSuggestion = record.payload.aiSuggestion && typeof record.payload.aiSuggestion === "object"
            ? record.payload.aiSuggestion
            : {};
          safeStorageSet(localStorage, accountAiSuggestionSettingsKey(first), JSON.stringify(aiSuggestion));
          if (first === state.quizLanguage && !state.roundActive) {
            state.gradingMode = settings.gradingMode;
            state.practiceMode = settings.practiceMode;
            if ($("gradingModeSelect")) $("gradingModeSelect").value = settings.gradingMode;
            updatePracticeUi();
            updateAiSuggestionControls();
          }
        }
      } else if (record.data_type === "learning_config" && parsed.kind === "config" && first === "active_profile" && !record.deleted) {
        const profile = sanitizeProfile(record.payload.profile);
        safeStorageSet(localStorage, accountProfileKey(), profile);
        // Reuse the normal switch while synchronization suppresses new mutations.
        // A cloud preference must not interrupt an unfinished round.
        if (!state.roundActive && profile !== state.profile) changeProfile(profile);
      }
    } finally {
      applyingLearningSync = false;
    }
    scheduleLearningSyncRender();
  }

  function updateLearningSyncStatus(status) {
    learningSyncStatus = { ...learningSyncStatus, ...status };
    host.plannerView?.status(learningSyncStatus);
    if (learningSyncAccountId && learningSyncAccountId === String(state.account?.id)) {
      const total = learningSyncStatus.pending;
      const phase = learningSyncStatus.status;
      if (phase === "failed") host.onActivity?.({ state:"error", total });
      else if (phase === "syncing") host.onActivity?.({ state:"syncing", total });
      else if (total || phase === "pending") host.onActivity?.({ state:"pending", total });
      else if (phase === "merged") host.onActivity?.({ state:"review" });
      else if (phase === "synced") host.onActivity?.({ state:"success" });
    }
    const button = $("learningSyncNowBtn");
    if (button) button.disabled = status.status === "syncing";
    const detail = $("learningSyncDetail");
    if (detail) {
      detail.textContent = status.detail || (status.pending ? t('journey.waiting',{a:status.pending}) : t('journey.server',{a:status.server_version || 0}));
    }
    if (state.account) renderLearningSyncDashboardStatus();
  }

  function renderLearningSyncDashboardStatus() {
    if (hasStorageWriteFailure()) {
      setDashboardService("dashboardSyncStatus", t('journey.storage'), "is-warning");
      return;
    }
    const status = learningSyncStatus.status;
    const style = status === "synced" || status === "merged"
      ? "is-online"
      : status === "failed"
        ? "is-offline"
        : "is-warning";
    setDashboardService("dashboardSyncStatus", learningSyncStatus.label || t('account.local'), style);
  }

  function ensureLearningSyncManager() {
    if (learningSyncManager) return learningSyncManager;
    const SyncManager = learningSyncApi()?.LearningSyncManager;
    if (typeof SyncManager !== "function") return null;
    learningSyncManager = new SyncManager({
      storage: localStorage,
      onlineSource: window,
      crypto: window.crypto,
      transport: (payload, options = {}) => api("/api/learning/sync", payload, {
        timeoutMs: 15000,
        signal: options.signal,
      }),
      applyRecord: applyLearningSyncRecord,
      onStatus: updateLearningSyncStatus,
    });
    return learningSyncManager;
  }

  function startLearningDataSync() {
    if (!state.account?.id || !state.session) return;
    const accountId = String(state.account.id);
    if (learningSyncAccountId === accountId && learningSyncManager?.state) return;
    try {
      const manager = ensureLearningSyncManager();
      if (!manager) return;
      host.studyCache = null;
      learningSyncAccountId = accountId;
      manager.start({
        accountId,
        clientVersion: APP_VERSION,
        legacyRecords: collectLegacyLearningSyncRecords(state.account),
      });
    } catch (error) {
      learningSyncAccountId = "";
      updateLearningSyncStatus({ status: "failed", label: t('ledger.syncError'), detail: error.message, pending: 0 });
    }
  }

  function stopLearningDataSync() {
    host.onActivity?.(null);
    host.studyCache = host.masterySummary = null;
    clearTimeout(host.studyMidnightTimer?.id);
    host.studyMidnightTimer = null;
    host.plannerView?.reset();
    learningSyncAccountId = "";
    learningSyncManager?.stop();
    learningSyncStatus = { status: "synced", label: t('planner.saved'), detail: "", pending: 0, server_version: 0 };
  }

  function canQueueLearningSync() {
    return Boolean(
      !applyingLearningSync
      && state.account?.id
      && learningSyncManager?.state
      && learningSyncAccountId === String(state.account.id),
    );
  }

  function queueWrongBooksForSync() {
    if (!canQueueLearningSync()) return;
    [["current", state.currentWrongBook], ["history", state.historyWrongBook]].forEach(([scope, book]) => {
      const records = Object.entries(sanitizeWrongBook(book)).map(([word, info]) => learningSyncRecord(
        "wrong_book",
        "wrong",
        [state.profile, scope, word],
        info,
        info.review_updated_at || info.rejudged_at || info.last_time,
      ));
      learningSyncManager.replaceGroup(
        "wrong_book",
        learningSyncGroupPrefix("wrong", state.profile, scope),
        records,
      );
    });
  }

  function queueAchievementsForSync() {
    if (!canQueueLearningSync()) return;
    Object.entries(state.achievements).forEach(([achievementId, unlockedAt]) => {
      if (!achievementId || !unlockedAt) return;
      if (learningSyncManager.getRecord("achievement", learningSyncRecordId("achievement", state.profile, achievementId))) return;
      learningSyncManager.upsert(learningSyncRecord(
        "achievement",
        "achievement",
        [state.profile, achievementId],
        { unlocked_at: String(unlockedAt) },
        unlockedAt,
      ));
    });
  }

  function queueStudyRecordsForSync(changed, removed) {
    if (!canQueueLearningSync()) return;
    if (changed) {
      const id = learningSyncRecordId("history", state.profile, changed.id);
      const saved = learningSyncManager.getRecord("test_history", id);
      if (!saved?.deleted) learningSyncManager.upsert(learningSyncRecord(
        "test_history", "history", [state.profile, changed.id], changed, saved?.server_version ? "" : changed.finishedAt,
      ));
    }
    // Evicting older rows from the 500-item view is never a cloud deletion.
    if (removed.length) learningSyncManager.removeHistory(removed.map(row =>
      learningSyncRecordId("history", state.profile, row.id)));
  }

  function queueStudyGoalForSync(language = state.quizLanguage, profile = state.profile) {
    if (!canQueueLearningSync() || !LANGUAGE_LABELS[language]) return;
    const goal = Number.parseInt(localStorage.getItem(studyGoalKey(language, state.account, profile)), 10);
    if (!Number.isInteger(goal) || goal < 1 || goal > 500) return;
    learningSyncManager.upsert(learningSyncRecord("daily_goal", "goal", [profile, language], { goal }));
  }

  function queueLanguageSettingsForSync(language = state.quizLanguage) {
    if (!canQueueLearningSync() || !LANGUAGE_LABELS[language]) return;
    learningSyncManager.upsert(learningSyncRecord("language_settings", "settings", [language], {
      ...savedProjectPreferences(language),
      aiSuggestion: savedAiSuggestionSettings(language),
    }));
  }

  function queueActiveProfileForSync() {
    if (!canQueueLearningSync()) return;
    const record = learningSyncRecord("learning_config", "config", ["active_profile"], {
      profile: state.profile,
    });
    const key = learningSyncApi().recordKey(record.data_type, record.record_id);
    // Keep a fresh view's implicit default out of the mutation queue.
    if (state.profile === DEFAULT_PROFILE && !learningSyncManager.state.records[key]) return;
    learningSyncManager.upsert(record);
  }

  async function syncLearningDataNow() {
    if (!learningSyncManager?.state) return;
    await learningSyncManager.syncNow();
    await Promise.all([host.wrongReviewController?.sync(),host.masteryController?.sync()]);
  }

  function exportLearningSyncBackup() {
    if (!learningSyncManager?.state) return;
    try {
      host.downloadText(`wyj-learning-data-${Date.now()}.json`, learningSyncManager.exportBackup(), "application/json;charset=utf-8");
    } catch (error) {
      alert(t('journey.export',{a:error.message}));
    }
  }

  async function importLearningSyncBackup(event) {
    const file = event.target.files?.[0];
    if (!file || !learningSyncManager?.state) return;
    try {
      if (file.size > (learningSyncApi()?.MAX_BACKUP_BYTES || 5 * 1024 * 1024)) throw new Error(t('journey.backup'));
      const result = learningSyncManager.importBackup(await file.text());
      alert(t('journey.imported',{a:result.imported,b:result.ignored}));
    } catch (error) {
      alert(t('journey.importError',{a:error.message}));
    } finally {
      event.target.value = "";
    }
  }

  return {
    learningSyncApi, learningSyncRecordId, learningSyncGroupPrefix, savedProjectPreferences,
    savedAiSuggestionSettings, renderLearningSyncDashboardStatus, startLearningDataSync,
    stopLearningDataSync, canQueueLearningSync, queueWrongBooksForSync, queueAchievementsForSync,
    queueStudyRecordsForSync, queueStudyGoalForSync, queueLanguageSettingsForSync,
    queueActiveProfileForSync, syncLearningDataNow, exportLearningSyncBackup,
    importLearningSyncBackup,
    get learningSyncManager() { return learningSyncManager; },
    get learningSyncAccountId() { return learningSyncAccountId; },
    get learningSyncWrongRenderPending() { return learningSyncWrongRenderPending; },
    set learningSyncWrongRenderPending(value) { learningSyncWrongRenderPending = value; },
    get learningSyncStatus() { return learningSyncStatus; },
  };
}
