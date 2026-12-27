import { createPublicTrial, guestTools } from "./js/core/public-trial.js?release=20261221-aeris-v70-accounts";
import { createVersionNotices, createProductFeedback } from "./js/core/product-updates.js?release=20261221-aeris-v70-accounts";
import { createCheckout } from "./js/membership/checkout.js?release=20261221-aeris-v70-accounts";
const importAdminConsole = createRetryableImport(new URL("./js/admin/console.js?release=20261221-aeris-v70-accounts", import.meta.url));
import { createSiteMessages } from "./js/account/site-messages.js?release=20261221-aeris-v70-accounts";
import { createStatusCapsule, knowledgeActivity, outboxActivity } from "./js/core/status-capsule.js?release=20261221-aeris-v70-accounts";
import { createOfflineRecovery } from "./js/core/offline-recovery.js?release=20261221-aeris-v70-accounts";
import { createStudySync } from "./js/language/sync-controller.js?release=20261221-aeris-v70-accounts";
import { createStudySession } from "./js/language/session-storage.js?release=20261221-aeris-v70-accounts";
import { createStudyDashboard } from "./js/language/study-dashboard.js?release=20261221-aeris-v70-accounts";
import { createPractice } from "./js/language/practice.js?release=20261221-aeris-v70-accounts";
import { createReview } from "./js/language/review.js?release=20261221-aeris-v70-accounts";
import { translate, displayLanguage } from './js/core/locale.js?release=20261221-aeris-v70-accounts';
import { messages } from './js/core/messages.js?release=20261221-aeris-v70-accounts';
import { installLanguage, t, setMessageText } from './js/core/i18n.js?release=20261221-aeris-v70-accounts';
import { pruneRooms, forgetInvitation, pendingRoomKeys } from "./js/tools/room-store.js?release=20261221-aeris-v70-accounts";
import { createSecurityCenter, loadRestrictions } from './js/account/security-center.js?release=20261221-aeris-v70-accounts';
let task27Ui = null;
let developerPortalController = null;
let developerPortalLoadPromise = null;
let unifiedSearchController = null;
let unifiedSearchLoadPromise = null;
import {
  API_GET_TIMEOUT_MS,
  APP_VERSION,
  ASSET_RELEASE,
  BACKEND_REFRESH_INTERVAL_MS,
  STATUS_RETRY_BASE_DELAYS_MS,
  STATUS_TIMEOUT_MS,
} from "./js/core/config.js?release=20261221-aeris-v70-accounts";
import { reconcileKeyedRows } from "./js/core/keyed-list.js?release=20261221-aeris-v70-accounts";
import { capabilityProblems, detectCapabilities } from "./js/core/capabilities.js?release=20261221-aeris-v70-accounts";
import {
  classifyNetworkFailure,
  createApiClient, userErrorKey, responseMessage,
  fetchWithTimeout,
  isCanonicalSessionFailure,
  isTransientNetworkError,
  retryDelayWithJitter,
  waitForDelay,
} from "./js/core/api.js?release=20261221-aeris-v70-accounts";
import { workspaceForPath, workspaceHref, navigationKey, createWorkspaceNavigation, createRouter, createNativeNavigation, nativeAppRoute } from "./js/core/router.js?release=20261221-aeris-v70-accounts";
import {
  ACCOUNT_CACHE_KEY,
  NATIVE_ACCOUNT_SESSION,
  isThewyjAndroidApp,
  accountSessionHeaders,
  clearAccountSessionStorage,
  persistAccountSession,
  pauseCookieSessionRestore,
  queueNativeBridgeNavigation,
  requestNativeLogout,
  requestNativeSessionRefresh,
  restoreAccountSession,
  restoreDurableAccountSession,
  readCookieAccountSession,
  subscribeAccountSessionChanges,
} from "./js/core/session.js?release=20261221-aeris-v70-accounts";
import { getSafeStorage, loadJson, safeStorageSet } from "./js/core/storage.js?release=20261221-aeris-v70-accounts";
import { $, escapeHtml, formatLocalDateTime, writeClipboardText } from "./js/core/ui.js?release=20261221-aeris-v70-accounts";
import { initDesignSystem, setExperienceMode, setInterfaceEnhancementsEnabled, dialogFocusTargets, focusDialog, syncWorkspaceNavigation, workspaceRouteMeta, syncWorkspaceShell, syncSidebarActiveIndicator, syncSystemNoticeLayout, closeAccountPopover, closeActiveSelectPopover } from "./js/core/design-system.js?release=20261221-aeris-v70-accounts";
import { createPublicUiPolicyController } from "./js/core/public-ui-policy.js?release=20261221-aeris-v70-accounts";
import { completeStartupSplash, canPresentWorkspace, waitForPresentation } from "./js/core/startup.js?release=20261221-aeris-v70-accounts";
import {
  installMotionSystem,
  motionDuration,
  prefersReducedMotion,
  attachPullRefresh,
  attachSheetAdapter,
  syncModalScrollLock,
  setControlFeedbackState,
  showToast,
  dismissToastByKey,
  invalidateToastContext,
  animateRouteViewEntrance,
  createAssetPrefetcher,
} from "./js/core/motion.js?release=20261221-aeris-v70-accounts";
import { initPublicExperience, renderPublicPlanCatalog } from "./js/core/public-experience.js?release=20261221-aeris-v70-accounts";
import { createAndroidDownloadController } from "./js/core/download.js?release=20261221-aeris-v70-accounts";
import { createFeatureController } from "./js/core/feature-flags.js?release=20261221-aeris-v70-accounts";
const loadFeatureConsole = createRetryableImport(new URL("./js/core/feature-console.js?release=20261221-aeris-v70-accounts", import.meta.url));
import { createMasteryController } from "./js/language/mastery.js?release=20261221-aeris-v70-accounts";
import { createWrongReviewController } from './js/language/wrong-review-sync.js?release=20261221-aeris-v70-accounts';
import { wrongEntryWord } from './js/language/wrong-book.js?release=20261221-aeris-v70-accounts';
import { wrongReviewView } from './js/language/wrong-review.js?release=20261221-aeris-v70-accounts';
import { clearMasteryJournalAccount } from "./js/language/mastery-journal.js?release=20261221-aeris-v70-accounts";
import { installListening } from "./js/language/listening.js?release=20261221-aeris-v70-accounts";
import { speakText, stopSpeech } from "./js/language/speech.js?release=20261221-aeris-v70-accounts";
import { saveSpeechRate } from "./js/language/speech-rate.js?release=20261221-aeris-v70-accounts";
import { formatFinanceMoney } from "./js/finance/format.js?release=20261221-aeris-v70-accounts";
import { createLazyController, installLazyTools, createRetryableImport } from "./js/core/lazy-controller.js?release=20261221-aeris-v70-accounts";
import { createDashboardView } from "./js/core/dashboard.js?release=20261221-aeris-v70-accounts";
import { TOOLS, CATEGORY_DEFINITIONS, searchTools } from "./js/tools/catalog.js?release=20261221-aeris-v70-accounts";
import { hasFutureWorkspaceSchema, homeWidgetStorageKey } from "./js/core/home-widget-layout.js?release=20261221-aeris-v70-accounts";
import { readHomeRecord } from "./js/core/home-preferences.js?release=20261221-aeris-v70-accounts";
import {
  INTERACTION_STAGES,
  beginInteraction,
  installPerfGlobal,
  interactionTraceApi,
  withInteractionFeedback,
} from "./js/core/perf.js?release=20261221-aeris-v70-accounts";
import {
  PLAN_ID,
  DEFAULT_ZONE,
  activityStreak,
  countStudyDays,
  dayKey,
  dayState,
  nextDayStart,
  planAt,
  studyWeek,
  validPlan,
} from "./js/language/study-plan.js?release=20261221-aeris-v70-accounts";
import { createPlannerView } from "./js/language/study-planner-view.js?release=20261221-aeris-v70-accounts";
import { sanitizeStudyRecords } from "./js/language/history.js?release=20261221-aeris-v70-accounts";
import {
  DEFAULT_PROFILE,
  LANGUAGE_LABELS,
  analyzeWordList,
  formatWordsForInput,
  normalizeKana,
  normalizePracticeMode,
  normalizeQuizLanguage,
  practiceModeLabel,
  profileStorageName,
  quizLanguageLabel,
  sanitizeJapaneseReadings,
  sanitizeJapaneseWrittenForms,
  sanitizeProfile,
  trimRubricCache,
} from "./js/language/quiz.js?release=20261221-aeris-v70-accounts";
import { createLearningSyncAdapter } from "./js/language/sync-adapter.js?release=20261221-aeris-v70-accounts";
import {
  filterWrongBookByLanguage as filterWrongBookByLanguageModel,
  removeLanguageFromWrongBook as removeLanguageFromWrongBookModel,
  sanitizeWrongBook,
} from "./js/language/wrong-book.js?release=20261221-aeris-v70-accounts";
import {
  accountEntitlements as accountEntitlementsModel,
  accountMembershipSummary as accountMembershipSummaryModel,
  entitlementLabel,
  hasAccountEntitlement as hasAccountEntitlementModel,
  isAdmin as isAdminModel,
  isSuperAdmin as isSuperAdminModel,
  membershipLabel,
} from "./js/membership/account.js?release=20261221-aeris-v70-accounts";
import { createWalletView } from "./js/membership/wallet.js?release=20261221-aeris-v70-accounts";
import { MEMBERSHIP_GOALS, normalizedMembershipGoal, createAiSettings } from "./js/membership/plans.js?release=20261221-aeris-v70-accounts";
import { paymentStatusLabel, rechargeStatusLabel } from "./js/membership/recharge.js?release=20261221-aeris-v70-accounts";
const loadAdminFormatters = createRetryableImport(new URL("./js/admin/formatters.js?release=20261221-aeris-v70-accounts", import.meta.url));
let adminFormatters;

const loadToolCatalogModule = createRetryableImport(new URL("./js/tools/catalog.js?release=20261221-aeris-v70-accounts", import.meta.url));

const localStorage = getSafeStorage("localStorage");
const sessionStorage = getSafeStorage("sessionStorage");

const PREVIOUS_QUESTION_TRANSITION_MS = 8000;
const QUESTION_TRANSITION_MS = Math.round(PREVIOUS_QUESTION_TRANSITION_MS * 2 / 3);
const MAX_REJUDGE_LOG_ITEMS = 200;
const MAX_WORD_IMPORT_BYTES = 1024 * 1024;
const MAX_WORD_INPUT_CHARS = 120000;
const PROJECT_RUNTIME_MAX_AGE_MS = 100 * 60 * 1000;
const JAPANESE_READING_CACHE_KEY = "japaneseReadingCache:v1";
const JAPANESE_WRITTEN_FORM_CACHE_KEY = "japaneseWrittenFormCache:v1";
const ACCOUNT_DATA_VERSION = 2;
const STUDY_DATA_VERSION = 1;
const WRONG_BOOK_EXPORT_TYPE = "vocab-wrong-book";
const WRONG_BOOK_EXPORT_VERSION = 1;
const VOCABULARY_LEVEL_OPTIONS = {
  japanese: [
    ["n5", "JLPT N5"],
    ["n4", "JLPT N4"],
    ["n3", "JLPT N3"],
    ["n2", "JLPT N2"],
    ["n1", "JLPT N1"],
  ],
  english: [
    ["primary_3", "小学三年级"],
    ["primary_4", "小学四年级"],
    ["primary_5", "小学五年级"],
    ["primary_6", "小学六年级"],
    ["middle_1", "初中一年级"],
    ["middle_2", "初中二年级"],
    ["middle_3", "初中三年级"],
    ["high_1", "高中一年级"],
    ["high_2", "高中二年级"],
    ["high_3", "高中三年级"],
    ["cet_4", "大学英语四级"],
    ["cet_6", "大学英语六级"],
  ],
};
function vocabularyLevelName(value, label) {
  const [stage,n] = value.split('_');
  const group = {primary:'view.primary',middle:'view.middle',high:'view.high'}[stage];
  return displayLanguage() === 'zh-CN' ? label :
    group ? t(group,{n}) : value === 'cet_4' ? t('view.grade4') : value === 'cet_6' ? t('view.grade6') : label;
}
const SKIPPED_ANSWER = "（跳过）";

let backendAvailable = false;
let aiAvailable = false;
let pendingScreen = "auth";
let pendingAuthMessage = "";
let currentProject = "";
const ACCOUNT_TABS = ["overview", "security", "membership", "wallet", "data", "preferences", "sync", "developer"];
let accountTabState = "overview";
let toolsInitialized = false;
let financeController = null;
let financeCandidatesController = null;
let transferController = null;
let clipboardController = null;
let knowledgeController = null;
let curriculumController = null;
let profileController = null;
let publicProfileController = null;
let dashboardView = null;
let featureController = null;
let publicUiPolicyController = null;
let masteryController = null;
let wrongReviewController = null;
let plannerView, studyCache, studyMidnightTimer;
let masterySummary = null;
let featureConsole = null;
let featureInfrastructureAvailable = false;
let routeRender = Promise.resolve();
let routeGeneration = 0;
let confirmAction = null;
let confirmCancel = null;
let confirmErrorTarget = null;
let lastLimitPromptKey = "";
let projectRuntimeNeedsRestore = false;
let backendStatusPromise = null;
let backendRefreshPromise = null;
let sessionRestorePending = false;
const presentationListeners = new Set();
let startupMounted = false;
let startupRevealed = false;
let authTransitionSequence = 0;
let backendRecoveryTimer = null;
let hadNetworkDisconnectToast = false;
const modalReturnFocus = new Map();
let modalClosingRoutePass = null;
const modalCloseTimers = new Map();
let rejudgeResultScrollPosition = null;
const projectRuntime = {
  english: null,
  japanese: null,
};
let backendFailureMessage = t('connection.network');
const restoredSession = restoreAccountSession();
sessionRestorePending = Boolean(restoredSession);
const workspaces = createWorkspaceNavigation(localStorage, sessionStorage);
let pendingOutgoingScroll = null;
let loginDestination = "";
let visibleWorkspaceUrl = null;

function resetWorkspaceVisits() {
  workspaces.reset();
  visibleWorkspaceUrl = null;
  pendingOutgoingScroll = null;
  pendingPopScroll = null;
  pendingPopReset = false;
  loginDestination = "";
  window.WYJTools?.clearWorkspace?.();
  if ($("toolSearchInput")) $("toolSearchInput").value = "";
}

function workspaceDestination(space, account = state.account) {
  const allowed = account && (isSuperAdmin(account) || hasAccountEntitlement("tools_access", account));
  return workspaces.destination(space, allowed);
}

async function enterWorkspace(space) {
  if (!state.account || sessionRestorePending) return;
  const visit = workspaceDestination(space);
  const href = workspaceHref(visit);
  if (currentRoutePath() === visit.path) return;
  const { path, ...entry } = visit;
  pushRoute(href, false, { ...entry, workspaceEpoch: workspaces.epoch });
  pendingPopScroll = entry;
  pendingPopReset = false;
  const render = routeCurrent();
  const generation = routeGeneration;
  await render;
  if (generation === routeGeneration && currentRoutePath() === path && !document.querySelector(".modal-layer:not(.hidden)")) {
    focusRouteHeading();
  }
}

const { pushRoute } = createRouter({
  onRouteChange: () => {
    if (!["/login", "/register"].includes(currentRoutePath())) loginDestination = "";
    routeGeneration += 1;
    pendingOutgoingScroll = null;
    invalidateToastContext({ includeErrors: false }, document);
    renderAccountUi();
  },
  getScrollPosition: () => {
    const path = currentRoutePath();
    const position = pendingOutgoingScroll?.path === path ? pendingOutgoingScroll : window;
    workspaces.remember(location, position.scrollY, history.state);
    return {
      scrollX: position.scrollX || 0,
      scrollY: position.scrollY || 0,
      aerisViewState: {
        workspaceEpoch: workspaces.epoch,
        toolSearch: path === "/tools" ? $("toolSearchInput")?.value || "" : undefined,
        plansExpanded: $("publicPlansSection")?.dataset?.plansExpanded || "false",
      },
    };
  },
});
window.WYJLearningSync?.setTranslator?.(translate);
const learningSyncAdapter = createLearningSyncAdapter(() => window.WYJLearningSync);

function migrateProjectPreferences() {
  const legacyGrading = ["strict", "normal", "lenient"].includes(localStorage.getItem("gradingMode"))
    ? localStorage.getItem("gradingMode")
    : "normal";
  const legacyPractice = normalizePracticeMode(localStorage.getItem("practiceMode"));
  Object.keys(LANGUAGE_LABELS).forEach((language) => {
    if (localStorage.getItem(`gradingMode:${language}`) === null) {
      safeStorageSet(localStorage, `gradingMode:${language}`, legacyGrading);
    }
    if (localStorage.getItem(`practiceMode:${language}`) === null) {
      safeStorageSet(localStorage, `practiceMode:${language}`, legacyPractice);
    }
  });
}

migrateProjectPreferences();

function filterWrongBookByLanguage(book, language = state.quizLanguage) {
  return filterWrongBookByLanguageModel(book, language);
}

function removeLanguageFromWrongBook(book, language = state.quizLanguage) {
  return removeLanguageFromWrongBookModel(book, language);
}

const state = {
  session: restoredSession,
  account: loadJson("wyjAccountCache", null),
  quizSession: "",
  profile: sanitizeProfile(localStorage.getItem("vocabProfile") || DEFAULT_PROFILE),
  gradingMode: localStorage.getItem("gradingMode") || "normal",
  practiceMode: normalizePracticeMode(localStorage.getItem("practiceMode")),
  quizLanguage: "",
  words: [],
  index: 0,
  score: 0,
  roundSkipped: 0,
  lastRound: null,
  mode: "normal",
  busy: false,
  answerLocked: false,
  pendingAdvance: null,
  roundActive: false,
  roundStartedAt: 0,
  roundId: "",
  reviewKeys: [],
  reviewAnswers: {},
  reviewFeedback: '',
  reviewSmartEnabled: false,
  legacyQuestion: null,
  wrongScope: "current",
  rubricCache: loadJson("rubricCache", {}),
  japaneseReadings: sanitizeJapaneseReadings(loadJson(JAPANESE_READING_CACHE_KEY, {})),
  japaneseWrittenForms: sanitizeJapaneseWrittenForms(loadJson(JAPANESE_WRITTEN_FORM_CACHE_KEY, {})),
  currentWrongBook: {},
  historyWrongBook: {},
  achievements: {},
  studyRecords: [],
};

function accountStorageId(account = state.account) {
  return encodeURIComponent(String(account?.id || "guest"));
}

function accountProfileKey(account = state.account) {
  return `vocabProfile:v${ACCOUNT_DATA_VERSION}:${accountStorageId(account)}`;
}

function wrongBookKey(scope, account = state.account, profile = state.profile) {
  return `wrongBook:v${ACCOUNT_DATA_VERSION}:${accountStorageId(account)}:${scope}:${profileStorageName(profile)}`;
}

function wrongRejudgeLogKey(account = state.account, profile = state.profile) {
  return `wrongRejudgeLog:v1:${accountStorageId(account)}:${profileStorageName(profile)}`;
}

function achievementKey(account = state.account, profile = state.profile) {
  return `achievements:v${ACCOUNT_DATA_VERSION}:${accountStorageId(account)}:${profileStorageName(profile)}`;
}

function projectRuntimeKey(language, account = state.account) {
  return `vocabRuntime:v2:${accountStorageId(account)}:${language}:${profileStorageName(state.profile)}`;
}

function studyHistoryKey(account = state.account, profile = state.profile) {
  return `studyHistory:v${STUDY_DATA_VERSION}:${accountStorageId(account)}:${profileStorageName(profile)}`;
}

function studyGoalKey(language = state.quizLanguage, account = state.account, profile = state.profile) {
  return `studyGoal:v${STUDY_DATA_VERSION}:${accountStorageId(account)}:${profileStorageName(profile)}:${language}`;
}

function projectPreferencesKey(language, account = state.account) {
  return `learningPreferences:v1:${accountStorageId(account)}:${language}`;
}

function accountAiSuggestionSettingsKey(language, account = state.account) {
  return `aiSuggestSettings:v2:${accountStorageId(account)}:${language}`;
}

const statusCapsule = createStatusCapsule($("statusCapsule"), {
  offline: () => openOfflineRecoveryModal(),
  study: task => {
    if (task.state === "error") $("learningSyncNowBtn").click();
    else handleNotificationActionRoute("/account#sync");
  },
  async transfer() {
    if (location.pathname !== "/transfer") await showTransfer();
    if (location.pathname !== "/transfer") return;
    $("transferTabSend")?.click();
    const target = document.querySelector("[data-transfer-retry]") || document.querySelector("[data-transfer-resume]") ||
      (!$("transferCompleteBtn").disabled ? $("transferCompleteBtn") : $("transferTabSend"));
    target.focus({preventScroll:true});
    target.scrollIntoView({block:"center"});
  },
  async knowledge() {
    if (location.pathname !== "/knowledge") await showKnowledge();
    if (location.pathname !== "/knowledge" || $("knowledgePage").classList.contains("hidden")) return;
    const target = document.querySelector("[data-kb-queue-retry]") ||
      (!$("knowledgeUploadBtn").disabled ? $("knowledgeUploadBtn") : $("knowledgeBatchQueuePanel"));
    target.focus({preventScroll:true});
    target.scrollIntoView({block:"center"});
  },
});

const studySync = createStudySync({
  onActivity: task => { if (!sessionRestorePending) statusCapsule.report("study", task); },
  localStorage, ACCOUNT_DATA_VERSION, STUDY_DATA_VERSION, learningSyncAdapter, state,
  accountStorageId, accountProfileKey, wrongBookKey, achievementKey, studyHistoryKey,
  studyGoalKey, projectPreferencesKey, accountAiSuggestionSettingsKey, setDashboardService,
  renderDashboard, updateAiSuggestionControls, updatePracticeUi, api, changeProfile,
  get masteryController() { return masteryController; },
  get wrongReviewController() { return wrongReviewController; },
  get plannerView() { return plannerView; },
  get studyCache() { return studyCache; },
  set studyCache(value) { studyCache = value; },
  get studyMidnightTimer() { return studyMidnightTimer; },
  set studyMidnightTimer(value) { studyMidnightTimer = value; },
  get masterySummary() { return masterySummary; },
  set masterySummary(value) { masterySummary = value; },
  get activeWrongRejudgeKey() { return review.activeWrongRejudgeKey; },
  get renderAchievements() { return renderAchievements; },
  get renderStudyDashboard() { return renderStudyDashboard; },
  get renderWrongBook() { return renderWrongBook; },
  get downloadText() { return downloadText; },
});
const {
  learningSyncApi, learningSyncRecordId, learningSyncGroupPrefix, savedProjectPreferences,
  savedAiSuggestionSettings, renderLearningSyncDashboardStatus, startLearningDataSync,
  stopLearningDataSync, canQueueLearningSync, queueWrongBooksForSync, queueAchievementsForSync,
  queueStudyRecordsForSync, queueStudyGoalForSync, queueLanguageSettingsForSync,
  queueActiveProfileForSync, syncLearningDataNow, exportLearningSyncBackup,
  importLearningSyncBackup,
} = studySync;
function loadStudyRecords() {
  studyCache = null;
  if (!state.account?.id) {
    state.studyRecords = [];
    return;
  }
  state.studyRecords = sanitizeStudyRecords(loadJson(studyHistoryKey(), []));
}

function saveStudyRecords(changedId, removed = []) {
  studyCache = null;
  if (!state.account?.id) return;
  state.studyRecords = sanitizeStudyRecords(state.studyRecords);
  safeStorageSet(localStorage, studyHistoryKey(), JSON.stringify(state.studyRecords));
  queueStudyRecordsForSync(changedId && state.studyRecords.find(r => r.id === changedId), removed);
  renderDashboard();
}

function appendWrongRejudgeLog(entry) {
  if (!state.account?.id || !entry?.word) return;
  const key = wrongRejudgeLogKey();
  const existing = loadJson(key, []);
  const identity = `${entry.word}|${entry.round_id || "legacy"}|${entry.original_answer || ""}`;
  const next = [
    ...existing.filter((item) => `${item?.word || ""}|${item?.round_id || "legacy"}|${item?.original_answer || ""}` !== identity),
    entry,
  ].slice(-MAX_REJUDGE_LOG_ITEMS);
  safeStorageSet(localStorage, key, JSON.stringify(next));
}

function migrateLegacyAccountData() {
  if (!state.account?.id) return;
  const accountId = accountStorageId();
  const migratedKey = `accountLocalDataMigrated:v${ACCOUNT_DATA_VERSION}:${accountId}`;
  if (localStorage.getItem(migratedKey)) return;
  const claimedKey = `accountLocalDataLegacyOwner:v${ACCOUNT_DATA_VERSION}`;
  const claimedBy = localStorage.getItem(claimedKey);
  if (!claimedBy || claimedBy === accountId) {
    const legacyProfile = sanitizeProfile(localStorage.getItem("vocabProfile") || DEFAULT_PROFILE);
    if (localStorage.getItem(accountProfileKey()) === null) {
      safeStorageSet(localStorage, accountProfileKey(), legacyProfile);
    }
    ["current", "history"].forEach((scope) => {
      const legacy = loadJson(`wrongBook:${scope}:${profileStorageName(legacyProfile)}`, {});
      const target = wrongBookKey(scope, state.account, legacyProfile);
      if (localStorage.getItem(target) === null && Object.keys(legacy).length) {
        safeStorageSet(localStorage, target, JSON.stringify(sanitizeWrongBook(legacy)));
      }
    });
    const legacyAchievements = loadJson(`achievements:${profileStorageName(legacyProfile)}`, {});
    const targetAchievements = achievementKey(state.account, legacyProfile);
    if (localStorage.getItem(targetAchievements) === null && Object.keys(legacyAchievements).length) {
      safeStorageSet(localStorage, targetAchievements, JSON.stringify(legacyAchievements));
    }
    safeStorageSet(localStorage, claimedKey, accountId);
  }
  safeStorageSet(localStorage, migratedKey, "1");
}

function migrateLegacyWrongBook() {
  const flag = `wrongBookMigrated:v${ACCOUNT_DATA_VERSION}:${accountStorageId()}:${profileStorageName(state.profile)}`;
  const legacy = loadJson("wrongBook", {});
  if (localStorage.getItem(flag) || !Object.keys(legacy).length) return;

  state.historyWrongBook = { ...legacy, ...state.historyWrongBook };
  safeStorageSet(localStorage, flag, "1");
  localStorage.removeItem("wrongBook");
}

function loadAccountLocalState() {
  if (!state.account?.id) return;
  migrateLegacyAccountData();
  state.profile = sanitizeProfile(localStorage.getItem(accountProfileKey()) || DEFAULT_PROFILE);
  if ($("profileInput")) $("profileInput").value = state.profile;
  loadWrongBooks();
  loadAchievements();
  loadStudyRecords();
}

function resetLocalViewState() {
  state.profile = DEFAULT_PROFILE;
  state.currentWrongBook = {};
  state.historyWrongBook = {};
  state.achievements = {};
  state.studyRecords = [];
  state.words = [];
  state.index = 0;
  state.score = 0;
  state.roundSkipped = 0;
  state.lastRound = null;
  state.quizSession = "";
  state.roundActive = false;
  state.answerLocked = false;
  state.pendingAdvance = null;
  state.roundStartedAt = 0;
  state.roundId = "";
  if ($("profileInput")) $("profileInput").value = state.profile;
}

function loadWrongBooks() {
  if (!state.account?.id) {
    state.currentWrongBook = {};
    state.historyWrongBook = {};
    return;
  }
  state.currentWrongBook = sanitizeWrongBook(loadJson(wrongBookKey("current"), {}));
  state.historyWrongBook = sanitizeWrongBook(loadJson(wrongBookKey("history"), {}));
  migrateLegacyWrongBook();
}

function saveWrongBooks() {
  if (!state.account?.id) return;
  safeStorageSet(localStorage, wrongBookKey("current"), JSON.stringify(state.currentWrongBook));
  safeStorageSet(localStorage, wrongBookKey("history"), JSON.stringify(state.historyWrongBook));
  queueWrongBooksForSync();
  renderDashboard();
}

function loadAchievements() {
  if (!state.account?.id) {
    state.achievements = {};
    return;
  }
  state.achievements = loadJson(achievementKey(), {});
}

function saveAchievements() {
  if (!state.account?.id) return;
  safeStorageSet(localStorage, achievementKey(), JSON.stringify(state.achievements));
  queueAchievementsForSync();
}

function loadProjectPreferences(language) {
  if (!LANGUAGE_LABELS[language]) return;
  const preferences = savedProjectPreferences(language);
  state.gradingMode = preferences.gradingMode;
  state.practiceMode = preferences.practiceMode;
  safeStorageSet(localStorage, projectPreferencesKey(language), JSON.stringify(preferences));
  if ($("gradingModeSelect")) $("gradingModeSelect").value = state.gradingMode;
  updatePracticeUi();
}

function saveProjectPreferences() {
  if (!LANGUAGE_LABELS[state.quizLanguage]) return;
  const preferences = {
    gradingMode: state.gradingMode,
    practiceMode: state.practiceMode,
  };
  safeStorageSet(localStorage, projectPreferencesKey(state.quizLanguage), JSON.stringify(preferences));
  safeStorageSet(localStorage, `gradingMode:${state.quizLanguage}`, state.gradingMode);
  safeStorageSet(localStorage, `practiceMode:${state.quizLanguage}`, state.practiceMode);
  queueLanguageSettingsForSync(state.quizLanguage);
}

function saveState() {
  safeStorageSet(localStorage, "vocabAppVersion", APP_VERSION);
  safeStorageSet(localStorage, "vocabProfile", state.profile);
  if (state.account?.id) safeStorageSet(localStorage, accountProfileKey(), state.profile);
  queueActiveProfileForSync();
  safeStorageSet(localStorage, "gradingMode", state.gradingMode);
  safeStorageSet(localStorage, "practiceMode", state.practiceMode);
  safeStorageSet(localStorage, "quizLanguage", state.quizLanguage);
  saveProjectPreferences();
  state.rubricCache = trimRubricCache(state.rubricCache);
  safeStorageSet(localStorage, "rubricCache", JSON.stringify(state.rubricCache));
  state.japaneseReadings = sanitizeJapaneseReadings(state.japaneseReadings);
  safeStorageSet(localStorage, JAPANESE_READING_CACHE_KEY, JSON.stringify(state.japaneseReadings));
  state.japaneseWrittenForms = sanitizeJapaneseWrittenForms(state.japaneseWrittenForms);
  safeStorageSet(localStorage, JAPANESE_WRITTEN_FORM_CACHE_KEY, JSON.stringify(state.japaneseWrittenForms));
  saveWrongBooks();
  saveAchievements();
}

function activeWrongBook(scope = state.wrongScope) {
  const source = scope === "history" ? state.historyWrongBook : state.currentWrongBook;
  return filterWrongBookByLanguage(source);
}

function hasLocalReviewData() {
  return Object.keys(activeWrongBook("current")).length > 0 || Object.keys(activeWrongBook("history")).length > 0;
}

function setActiveWrongBook(scope, book) {
  if (scope === "history") state.historyWrongBook = book;
  else state.currentWrongBook = book;
}

function clearClipboardCacheKeys(targetAccountId = "") {
  const cleanId = String(targetAccountId || "").trim();
  try {
    if (cleanId) {
      localStorage.removeItem(`aerisCloudClipboardCache:v1:${cleanId}`);
      localStorage.removeItem(`aerisCloudClipboardCache:v1:${encodeURIComponent(cleanId)}`);
    } else {
      for (let i = localStorage.length - 1; i >= 0; i -= 1) {
        const key = localStorage.key(i) || "";
        if (key.startsWith("aerisCloudClipboardCache:v1:")) localStorage.removeItem(key);
      }
    }
  } catch (_) {}
  clipboardController?.clearAccountCache?.(cleanId);
  knowledgeController?.clearAccountCache?.();
  curriculumController?.clearAccountCache?.();
  profileController?.clearAccountCache?.();
}

function clearSession() {
  statusCapsule.reset();
  resetWorkspaceVisits();
  productFeedback.invalidateRequests();
  adminConsole?.clearFeedback();
  if ($("planManager")) $("planManager").open = false;
  for (const id of ["myFeedbackList","adminFeedbackList","planEditor"]) $(id)?.replaceChildren();
  document.getElementById('pkDialog')?.close();
  clearOfflineClips();
  window.dispatchEvent(new Event("aeris-room-logout"));
  forgetInvitation();
  if (state.account?.id) void clearLocalRoomKeys();
  const prevAccountId = state.account?.id ? String(state.account.id).trim() : "";
  stopLearningDataSync();
  releasePaymentQr();
  cancelVocabularySearch();
  state.session = "";
  state.account = null;
  languagePreference.account('');
  clearClipboardCacheKeys(prevAccountId);
  sessionRestorePending = false;
  document.documentElement.dataset.workspaceMount = 'ready';
  financeController?.resetAccount();
  developerPortalController?.clearAccountState?.();
  unifiedSearchController?.invalidateCache?.();
  state.quizSession = "";
  siteMessages.clearVisibleMessages();
  siteMessageSessionDismissed.clear();
  siteMessagePendingDismissals.clear();
  renderSiteMessageSaveStatus();
  closeModal("siteMessageModal", true);
  clearAccountSessionStorage();
  transferController?.accountUpdated?.({deferLoad:true});
  clipboardController?.accountUpdated?.({ deferLoad: true });
  ["secretInput", "registerSecretInput", "registerConfirmInput", "currentSecretInput", "newSecretInput", "newSecretConfirmInput", "deleteSecretInput", "adminNewSecretInput"].forEach((id) => {
    const input = $(id);
    if (input) input.value = "";
  });
  clearOwnSecretEditor();
  clearAdminSecretEditor();
  resetLocalViewState();
  resetOfflineRecoveryRuntime();
  renderAccountUi();
}

async function clearLocalRoomKeys(ownedOnly = false) {
  try {
    await pruneRooms(accountStorageId(), ownedOnly);
  } catch {
    showToast({ tone: "error", message: t('journey.keys') }, {}, document);
  }
}

const loadClipEnvelope = () => import("./js/account/backup-envelope.js?release=20261221-aeris-v70-accounts");

function clearOfflineClips() {
  document.getElementById("offlineClips")?.remove();
  localStorage.removeItem("kb.clip.offline.v1");
  if(state.account?.id) sessionStorage.removeItem("kb.clip.v1."+encodeURIComponent(state.account.id));
}

function adoptExternalAccountSession(nextSession) {
  clearOfflineClips();
  statusCapsule.reset();
  resetWorkspaceVisits();
  document.getElementById('pkDialog')?.close();
  window.dispatchEvent(new Event("aeris-room-switch"));
  forgetInvitation();
  sessionRestorePending = true;
  stopLearningDataSync();
  releasePaymentQr();
  cancelVocabularySearch();
  if (practice.judgeController) practice.judgeController.abort();
  clearNextTimer();
  hideResultPanel();
  state.session = nextSession;
  state.account = null;
  languagePreference.account('');
  financeController?.resetAccount();
  state.quizSession = "";
  localStorage.removeItem(ACCOUNT_CACHE_KEY);
  transferController?.accountUpdated?.({deferLoad:true});
  clipboardController?.accountUpdated?.({ deferLoad: true });
  resetLocalViewState();
  resetOfflineRecoveryRuntime();
  pendingScreen = "workspace";
  pendingAuthMessage = t('journey.another');
  renderAccountUi();
  scheduleBackendRecovery(0);
}

function accountEntitlements(account = state.account) {
  return accountEntitlementsModel(account);
}

function hasAccountEntitlement(code, account = state.account) {
  return hasAccountEntitlementModel(code, account);
}

function accountMembershipSummary(account = state.account) {
  const summary = accountMembershipSummaryModel(account);
  if (document.documentElement.lang === 'zh-CN' || !account) return summary;
  const name = summary.code === 'free' || summary.code === 'super_admin'
    ? membershipLabel(summary.code, summary.name)
    : planDisplayName(summary.code, summary.name || summary.label);
  return {...summary,name};
}

function isSuperAdmin(account = state.account) {
  return isSuperAdminModel(account);
}

function isAdmin(account = state.account) {
  return isAdminModel(account);
}

const siteMessages = createSiteMessages({
  state, setInlineFeedback, activeBlockingModals, openModal, closeModal, api, apiGet,
  get offlineOutbox() { return offlineOutbox; },
  get registerOfflineBackgroundSync() { return registerOfflineBackgroundSync; },
  get siteMessageTypeLabel() { return siteMessageTypeLabel; },
  get showAchievementToast() { return showAchievementToast; },
});
const {
  siteMessageSessionDismissed, siteMessagePendingDismissals, siteMessageOwner,
  resetSiteMessageQueue, showNextSiteMessage, displaySiteMessage, loadPendingSiteMessages,
  schedulePendingSiteMessages, renderSiteMessageSaveStatus, retrySiteMessageDismissals,
  dismissActiveSiteMessage, acknowledgeActiveSiteMessage,
} = siteMessages;
function setInlineFeedback(target, feedbackState = "idle", text = "") {
  const el = typeof target === "string" ? $(target) : target;
  if (!el) return;
  const cleanText = String(text || "");
  el.textContent = cleanText;
  if (el.dataset) el.dataset.feedbackState = cleanText ? feedbackState : "idle";
  el.classList?.toggle("is-pending", feedbackState === "pending" && Boolean(cleanText));
  el.classList?.toggle("is-success", feedbackState === "success" && Boolean(cleanText));
  el.classList?.toggle("is-info", feedbackState === "info" && Boolean(cleanText));
  if (el.id === "accountMessage" || el.id === "adminEditMessage" || el.id === "adminError" || el.id === "siteMessageError") {
    el.classList?.toggle("error", feedbackState === "error" || feedbackState === "idle");
  }
}

const loadRoomClient = createRetryableImport(new URL("./js/tools/room-client.js?release=20261221-aeris-v70-accounts", import.meta.url));
const offlineRecovery = createOfflineRecovery({
  onActivity: (snapshot, synced) => statusCapsule.report('offline', outboxActivity(snapshot) || (synced ? {state:'success'} : null)),
  get toolbox() { return toolbox; },
  loadRoomClient,
  pendingRoomKeys, localStorage, siteMessageSessionDismissed, siteMessagePendingDismissals,
  state, accountStorageId, renderSiteMessageSaveStatus, openModal, restoreTrialViewport, api,
  scheduleBackendRecovery,
  get task27Ui() { return task27Ui; },
  get backendAvailable() { return backendAvailable; },
  get financeController() { return financeController; },
  get transferController() { return transferController; },
  get clipboardController() { return clipboardController; },
  get dashboardView() { return dashboardView; },
  get wrongReviewController() { return wrongReviewController; },
  get backendRefreshPromise() { return backendRefreshPromise; },
  get sessionRestorePending() { return sessionRestorePending; },
  get backendRecoveryTimer() { return backendRecoveryTimer; },
  get learningSyncStatus() { return studySync.learningSyncStatus; },
  get loadMyFeedback() { return loadMyFeedback; },
  get loadFeatureVoting() { return loadFeatureVoting; },
  get trialViewport() { return trialViewport; },
  get accountApi() { return accountApi; },
  get publicApi() { return publicApi; },
});
const {
  offlineRecoveryOwner, resetOfflineRecoveryRuntime, scheduleOfflineRecoveryRender,
  offlineDraftStore, offlineOutbox, registerOfflineBackgroundSync, renderOfflineRecoveryUI,
  flushPendingRooms, flushOfflineRecovery, scheduleOfflineRecoveryFlush,
  openOfflineRecoveryModal,
} = offlineRecovery;
function applyAccount(account) {
  const previousAccountId = String(state.account?.id || "");
  const nextAccountId = String(account?.id || "");
  if (previousAccountId && (previousAccountId !== nextAccountId ||
      ["entitlements","revoked_entitlements","membership_summary","membership_state_unavailable","role"].some(
        key => JSON.stringify(state.account[key]) !== JSON.stringify(account?.[key])))) {
    dashboardView?.hide();
  }
  if (previousAccountId !== nextAccountId) {
    statusCapsule.reset();
    window.dispatchEvent(new Event("aeris-room-switch"));
    if (previousAccountId) clearOfflineClips();
    if (previousAccountId) forgetInvitation();
    financeController?.resetAccount();
    financeCandidatesController?.hide?.();
    if (previousAccountId) clearClipboardCacheKeys(previousAccountId);
    resetSiteMessageQueue();
  }
  state.account = account || null;
  if (previousAccountId && previousAccountId !== nextAccountId) resetWorkspaceVisits();
  workspaces.account(nextAccountId);
  languagePreference.account(nextAccountId);
  if (previousAccountId !== nextAccountId) document.getElementById('pkDialog')?.close();
  if (account?.id && sessionStorage.getItem('pkInvite')) setTimeout(openPk, 100);
  if (previousAccountId !== nextAccountId) transferController?.accountUpdated?.();
  if (previousAccountId !== nextAccountId) clipboardController?.accountUpdated?.();
  if (previousAccountId !== nextAccountId) knowledgeController?.accountUpdated?.();
  if (previousAccountId !== nextAccountId) curriculumController?.accountUpdated?.();
  if (previousAccountId !== nextAccountId) profileController?.accountUpdated?.();
  financeController?.accountUpdated?.();
  financeCandidatesController?.accountUpdated?.();
  if (state.account) safeStorageSet(localStorage, "wyjAccountCache", JSON.stringify(state.account));
  else localStorage.removeItem("wyjAccountCache");
  if (state.account && previousAccountId !== nextAccountId) {
    loadAccountLocalState();
    startLearningDataSync();
  }
  if (state.account && !studySync.learningSyncAccountId) startLearningDataSync();
  if (!state.account && previousAccountId) resetLocalViewState();
  renderAccountUi();
  updateStats();
  updateAiSuggestionControls();
  schedulePendingSiteMessages();
  scheduleOfflineRecoveryRender();
}

function accountWordLimit(language = state.quizLanguage) {
  const account = state.account;
  if (!account) return 15;
  if (isSuperAdmin(account) || hasAccountEntitlement("language_all_access", account)) return Infinity;
  if (language === "japanese" && hasAccountEntitlement("language_japanese_access", account)) return Infinity;
  if (language === "english" && hasAccountEntitlement("language_english_access", account)) return Infinity;
  return 15;
}

function refreshWorkspaceShell() {
  const path = currentRoutePath();
  const authenticated = Boolean(state.session && state.account);
  const toolTitle = path.startsWith("/tools/") && path !== "/tools/workflows"
    ? ($("toolWorkbenchTitle")?.textContent.trim() || "")
    : "";
  const activeAdminTab = path === "/admin"
    ? document.querySelector(".admin-tabs button.active:not(.hidden)")
    : null;
  const adminSection = activeAdminTab
    ? (activeAdminTab.dataset.tabLabel || activeAdminTab.querySelector(".admin-tab-label")?.textContent?.trim() || activeAdminTab.textContent.trim())
    : "";
  const languageSection = path.startsWith("/language") && !$("projectApp")?.classList.contains("hidden") && !$("workspace")?.classList.contains("hidden")
    ? (document.querySelector("#workspace > .tabs button.active:not(.hidden)")?.textContent.trim() || "")
    : "";
  const meta = workspaceRouteMeta(path, { authenticated, toolTitle, adminSection, languageSection });
  const space = authenticated && !sessionRestorePending ? workspaceForPath(path) : "";
  if (space && meta) meta.trail.unshift(t(space === "study" ? "spaces.study" : "spaces.tools"));
  syncWorkspaceShell(document, meta);
}

function renderWorkspaceNavigation(account, routePath) {
  const space = account ? workspaceForPath(routePath) : "";
  visibleWorkspaceUrl = space ? new URL(location.href) : null;
  const choices = {};
  for (const space of ["study", "tools"]) {
    const visit = workspaceDestination(space, account);
    const meta = workspaceRouteMeta(visit.path, { authenticated: true });
    const title = navigationKey(visit.path) === "tools" ? t("nav.tools") : meta.trail.at(-1);
    const caption = account && workspaces.recent(space) ? title : "";
    choices[space] = { href: workspaceHref(visit), caption };
  }
  syncWorkspaceNavigation(document, {
    space, active: navigationKey(routePath), admin: Boolean(account && isAdmin(account)),
    preference: workspaces.preference(), choices,
  });
}

function renderSidebarPlan(account) {
  const plan = $("sidebarAccountPlan");
  if (!plan) return;
  const summary = accountMembershipSummary(account);
  const label = summary.code === 'free' ? t('home.standard') : summary.name || summary.label || t('home.standard');
  if (!account) plan.textContent = t('recoveryUI.signedOut');
  else if (isSuperAdmin(account)) plan.textContent = t('plans.siteOwner');
  else if (isAdmin(account)) plan.textContent = summary.active ? t('journey.admin',{a:label}) : t('search.administrator');
  else plan.textContent = label;
}

const aiSettings = createAiSettings({state,api,apiGet});
const walletView = createWalletView({state,api,apiGet,openMembership:()=>setAccountTab('membership')});

const listening = installListening(state, () => currentProject, api, apiGet);
function renderAccountUi() {
  listening.sync();
  aiSettings.sync();
  walletView.sync();
  const limited = Number(state.account?.restricted_until) > Date.now();
  $("restrictionLink").hidden = !limited;
  if (!isAdmin() || $("moderationRoot").dataset.owner !== state.account?.id) {
    $("moderationRoot").activeScope?.abort();
    $("moderationRoot").replaceChildren();
    $("moderationRoot").dataset.owner = state.account?.id || "";
  }
  if ($("restrictionPanel").dataset.owner !== state.account?.id) {
    $("restrictionPanel").open = false;
    $("restrictionList").replaceChildren();
    $("restrictionPanel").dataset.owner = state.account?.id || "";
  }
  if (siteMessages.siteMessageQueueOwner !== siteMessageOwner()) resetSiteMessageQueue();
  task27Ui?.updateAccount();
  const inboxMenu = $('notificationInboxMenuBtn'), inboxOwner = siteMessageOwner();
  if (!state.session || !state.account) inboxMenu?.classList.add('hidden');
  else if (task27Ui && inboxMenu) void task27Ui.isSupported().then(supported => {
    if (inboxOwner === siteMessageOwner()) inboxMenu.classList.toggle('hidden', !supported);
  }).catch(() => {});
  featureController?.updateAccount();
  publicUiPolicyController?.updateAccount();
  applyInterfacePolicy();
  masteryController?.update();
  void wrongReviewController?.update();
  featureConsole?.setAvailable(featureInfrastructureAvailable);
  const account = state.session && state.account && !sessionRestorePending ? state.account : null;
  const rights = $("dashboardEntitlements");
  if (rights) rights.textContent = account ? [...accountEntitlements(account)].map(entitlementLabel).join("、") || t('home.available') : "";
  const badge = $("accountBadge");
  if (!badge) return;
  $("accountBar")?.classList.remove("hidden");
  $("navGuestActions")?.classList.toggle("hidden", Boolean(account));
  if (!account && (state.session || isThewyjAndroidApp())) $("navGuestActions")?.classList.add("hidden");
  $("accountMenu")?.classList.toggle("hidden", !account);
  if (!account && $("accountMenu")) $("accountMenu").open = false;
  const routePath = baseRoutePath(location.pathname);
  const activeNavigation = routePath.startsWith("/curriculum")
    ? "curriculum"
    : routePath.startsWith("/language")
    ? "language"
    : routePath.startsWith("/tools")
      ? "tools"
      : routePath.startsWith("/finance")
        ? "finance"
      : routePath.startsWith("/transfer")
        ? "transfer"
      : routePath === "/trial"
        ? (trialState.tool === "quiz" ? "language" : "tools")
        : routePath === "/changelog"
          ? "changelog"
          : routePath === "/status"
            ? "status"
            : ["/", "/select", "/login", "/register"].includes(routePath)
            ? "home"
            : "";
  document.querySelectorAll(".site-nav-links [data-site-nav], .home-inline-nav [data-site-nav], .site-release-actions [data-site-nav]").forEach((link) => {
    const active = link.dataset.siteNav === activeNavigation;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  renderWorkspaceNavigation(account, routePath);
  document.body.classList.toggle("is-authenticated", Boolean(account));
  if ($("v3SidebarAdminLink")) {
    $("v3SidebarAdminLink").hidden = !Boolean(account && isAdmin(account));
  }
  const hasFinanceAccess = Boolean(account && (isSuperAdmin(account) || hasAccountEntitlement("finance_access", account)));
  const hasToolsAccess = Boolean(account && (isSuperAdmin(account) || hasAccountEntitlement("tools_access", account)));
  if ($("sidebarFinanceLock")) $("sidebarFinanceLock").hidden = hasFinanceAccess;
  if ($("sidebarToolsLock")) $("sidebarToolsLock").hidden = hasToolsAccess;
  if ($("sidebarWorkflowsLock")) $("sidebarWorkflowsLock").hidden = hasToolsAccess;
  if ($('sidebarLanguage')) $('sidebarLanguage').hidden = !account;
  if ($("sidebarGuestFooter")) $("sidebarGuestFooter").hidden = Boolean(account);
  if ($("accountAvatarGlyph")) {
    const labelName = String(account?.display_name || account?.username || "A").trim();
    $("accountAvatarGlyph").textContent = labelName ? labelName.slice(0, 1).toUpperCase() : "A";
  }
  renderSidebarPlan(account);
  const unreadEl = $("notificationUnreadCount");
  const menuBadgeEl = $("menuNotificationBadge");
  if (menuBadgeEl && unreadEl) {
    const unreadText = unreadEl.textContent?.trim() || "";
    menuBadgeEl.textContent = unreadText;
    menuBadgeEl.classList.toggle("hidden", unreadEl.classList.contains("hidden") || !unreadText);
  }
  refreshWorkspaceShell();
  if (!account) adminConsole?.resetAdminKpis();
  badge.textContent = account ? `${account.display_name || account.username}` : t('recoveryUI.signedOut');
  $("membershipBtn")?.classList.toggle("hidden", !account);
  $("feedbackBtn")?.classList.toggle("hidden", !account);
  $("accountBtn")?.classList.toggle("hidden", !account);
  $("walletMenuBtn")?.classList.toggle("hidden", !account || limited);
  $("developerCenterMenuBtn")?.classList.toggle("hidden", !account);
  $("logoutBtn")?.classList.toggle("hidden", !account);
  $("adminBtn")?.classList.toggle("hidden", !isAdmin(account));
  $("homeBtn")?.classList.toggle("hidden", !account || ["/", "/select"].includes(routePath));
  renderAccountDetails();
  renderHomeSessionUi(account);
  maybeShowMembershipExpiryNotice();
  renderDashboard();
}

// One home and the existing account owner; adapt presentation without new data owners.
function renderHomeSessionUi(account) {
  const home = $("publicHome");
  if (!home) return;
  home.dataset.sessionMode = account ? "authenticated" : "guest";
  home.querySelectorAll("[data-home-personal]").forEach((node) => { node.hidden = !account; });
  home.querySelectorAll("[data-home-guest]").forEach((node) => { node.hidden = Boolean(account); });
  const guestBtnLogin = $("publicLoginBtn");
  if (guestBtnLogin) guestBtnLogin.textContent = account ? t('nav.account') : t('home.login');
  const guestBtnReg = $("publicRegisterBtn");
  if (guestBtnReg) guestBtnReg.textContent = account ? t('study.continue') : t('auth.create');
  const plansBtn = $("publicPlansBtn");
  if (plansBtn) plansBtn.textContent = account ? t('global.managePlans') : t('home.renew');
  dashboardView?.prepare();
}

const ACCOUNT_TAB_PANELS = Object.freeze({
  overview: "accountPanelOverview",
  security: "accountPanelSecurity",
  membership: "accountPanelMembership",
  wallet: "accountPanelWallet",
  data: "accountPanelData",
  preferences: "accountPanelPreferences",
  sync: "accountPanelSync",
  developer: "accountPanelDeveloper",
});

function setAccountTab(tab, options = {}) {
  const target = ACCOUNT_TABS.includes(tab) ? tab : "overview";
  accountTabState = target;
  const modal = $("accountModal");
  if (modal) modal.dataset.accountTab = target;
  document.querySelectorAll("#accountSubnav [data-account-tab]").forEach((button) => {
    const active = button.dataset.accountTab === target;
    button.classList.toggle("active", active);
    button.setAttribute("aria-selected", String(active));
    button.tabIndex = active ? 0 : -1;
  });
  Object.entries(ACCOUNT_TAB_PANELS).forEach(([key, panelId]) => {
    const panel = $(panelId);
    if (!panel) return;
    const active = key === target;
    panel.classList.toggle("hidden", !active);
    panel.hidden = !active;
  });
  if (options.updateHistory !== false && (location.pathname === "/account" || location.pathname === "/developer")) {
    history.replaceState({ ...history.state, aerisAccountTab: target }, "", location.href);
  }
  if (target === "wallet" && state.session && state.account) void walletView.open();
  else walletView.close();
  if (target === "security" && state.session && state.account) {
    void task27Ui?.loadInlineSecurity?.();
  }
  if (target === "developer" && state.session && state.account) {
    void ensureDeveloperPortalController().then((ctrl) => ctrl?.refresh?.());
  }
  if (target === "membership" && state.session && state.account) {
    renderAccountMembershipTab();
    void loadAccountMembershipOrders();
    void aiSettings.refresh();
  }
  if (target === "preferences" && state.session && state.account) {
    void task27Ui?.loadNotificationPreferences?.();
  }
  if (target === "sync") {
    renderDashboard();
    void renderOfflineRecoveryUI();
  }
  return target;
}

function renderAccountMembershipTab() {
  const summaryBox = $("accountMembershipSummaryBox");
  const stackedBox = $("accountMembershipStackedList");
  const chipsBox = $("accountEntitlementChips");
  const ordersBox = $("accountMembershipOrdersPreview");
  const account = state.account;
  if (!account || (!summaryBox && !stackedBox && !chipsBox && !ordersBox)) return;
  const summary = accountMembershipSummary(account);
  const memberships = Array.isArray(account.memberships) ? account.memberships : [];
  const entitlements = [...accountEntitlements(account)];
  const revoked = Array.isArray(account.revoked_entitlements) ? account.revoked_entitlements.filter(Boolean) : [];
  const roleLabel = isSuperAdmin(account) ? t('plans.siteOwner') : isAdmin(account) ? t('search.administrator') : t('home.basic');
  if (summaryBox) {
    const scopeHint = summary.active
      ? (entitlements.includes("finance_access")
        ? t('checkout.cloud')
        : t('checkout.access'))
      : t('checkout.free');
    summaryBox.innerHTML = `<div class="account-membership-summary-row">
      <div><strong>${escapeHtml(summary.active ? (summary.name || summary.label || t('checkout.member')) : t('checkout.basic'))}</strong><p class="meta-line">${escapeHtml(t('checkout.role'))}${escapeHtml(roleLabel)} · ${escapeHtml(scopeHint)}</p></div>
      <span class="status-badge" data-tone="${summary.active ? "ok" : "neutral"}">${escapeHtml(summary.active ? t('checkout.effective') : t('checkout.tier'))}</span>
    </div>`;
  }
  if (stackedBox) {
    if (memberships.length) {
      stackedBox.innerHTML = memberships.map((item) => {
        const expiry = item.is_lifetime ? t('global.validForever') : t('checkout.expires',{time:formatLocalDateTime(item.expires_at,t('checkout.unknown'))});
        const lang = item.trial_language ? ` · ${({ english: t('nav.english'), japanese: t('nav.japanese') }[item.trial_language] || item.trial_language)}` : "";
        return `<div class="account-membership-row"><strong>${escapeHtml(planDisplayName(item.plan_code,item.plan_name))}</strong><span>${escapeHtml(expiry)}${escapeHtml(lang)}</span></div>`;
      }).join("");
    } else {
      stackedBox.innerHTML = `<p class="meta-line">${escapeHtml(t('checkout.empty'))}</p>`;
    }
  }
  if (chipsBox) {
    const activeChips = entitlements.length
      ? entitlements.map((code) => `<span class="account-entitlement-chip">${escapeHtml(entitlementLabel(code))}</span>`).join("")
      : `<span class="account-entitlement-chip muted">${escapeHtml(t('checkout.only'))}</span>`;
    const revokedChips = revoked.length
      ? `<div class="account-entitlement-revoked-row"><span class="meta-line">${escapeHtml(t('checkout.revoked'))}</span>${revoked.map((code) => `<span class="account-entitlement-chip is-revoked">${escapeHtml(entitlementLabel(code))}</span>`).join("")}</div>`
      : "";
    chipsBox.innerHTML = `${activeChips}${revokedChips}`;
  }
  if (ordersBox) {
    if (checkout.membershipOrderHistoryError) {
      ordersBox.innerHTML = `<p class="meta-line">${escapeHtml(checkout.membershipOrderHistoryError)}</p>`;
    } else if (!checkout.membershipOrderHistoryLoaded) {
      ordersBox.innerHTML = `<p class="meta-line">${escapeHtml(t('checkout.loading'))}</p>`;
    } else if (!checkout.membershipOrderHistory.length) {
      ordersBox.innerHTML = `<p class="meta-line">${escapeHtml(t('checkout.noOrders'))}</p>`;
    } else {
      ordersBox.innerHTML = `<h3 class="account-subsection-title">${escapeHtml(t('checkout.recent',{count:Math.min(checkout.membershipOrderHistory.length,5)}))}</h3>
        <div class="account-order-preview-list">${checkout.membershipOrderHistory.slice(0, 5).map((item) => {
          const amount = `${(Number(item.amount_cents || 0) / 100).toFixed(2)} ${item.currency || "CNY"}`;
          return `<div class="account-order-preview-row">
            <div><strong>${escapeHtml(planDisplayName(item.plan_code,item.plan_name))}</strong><small>${escapeHtml(item.order_number || "-")} · ${escapeHtml(formatLocalDateTime(item.created_at, ""))}</small></div>
            <div class="account-order-preview-meta"><span>${escapeHtml(amount)}</span><span class="status-badge">${escapeHtml(paymentStatusLabel(item.status))}</span></div>
          </div>`;
        }).join("")}</div>`;
    }
  }
}



function renderAccountDetails() {
  const details = $("accountDetails");
  if (!details || !state.account) return;
  const account = state.account;
  const summary = accountMembershipSummary(account);
  const memberships = Array.isArray(account.memberships) ? account.memberships : [];
  const membershipText = memberships.length
    ? memberships.map((item) => {
      const expiry = item.is_lifetime ? t('home.lifetime') : formatLocalDateTime(item.expires_at, t('checkout.permanent'));
      return `${planDisplayName(item.plan_code,item.plan_name)}（${expiry}）`;
    }).join("；")
    : t('common.none');
  const entitlementText = accountEntitlements(account).size
    ? [...accountEntitlements(account)].map(entitlementLabel).join("、")
    : t('home.available');
  const roleLabel = isSuperAdmin(account) ? t('plans.siteOwner') : isAdmin(account) ? t('search.administrator') : t('home.basic');
  const membershipPlanLabel = summary.name || summary.label || t('home.standard');
  const lastLoginText = formatLocalDateTime(account.last_login_at, t('checkout.first'));
  const rows = [
    [t('auth.user'), account.username],
    [t('admin.id'), account.id],
    [t('global.userRole'), roleLabel],
    [t('nav.plans'), membershipPlanLabel],
    [t('global.subscribed'), membershipText],
    [t('global.entitlements'), entitlementText],
    [t('global.registered'), formatLocalDateTime(account.registered_at, t('ideas.unknown'))],
    [t('global.lastLogin'), formatLocalDateTime(account.last_login_at, t('global.never'))],
  ];
  const roleName = isAdmin(account) && summary.active && !isSuperAdmin(account)
    ? `${roleLabel} · ${membershipPlanLabel}`
    : isAdmin(account) ? roleLabel : membershipPlanLabel;
  if ($("accountProfileUsername")) $("accountProfileUsername").textContent = account.username || "-";
  if ($("accountProfileRoleBadge")) $("accountProfileRoleBadge").textContent = roleName;
  if ($("accountHeaderRolePill")) $("accountHeaderRolePill").textContent = roleLabel;
  if ($("accountOverviewPlanBadge")) $("accountOverviewPlanBadge").textContent = summary.active ? membershipPlanLabel : t('checkout.basic');
  if ($("accountProfileId")) $("accountProfileId").textContent = account.id || "-";
  if ($("copyAccountIdBtn")) $("copyAccountIdBtn").disabled = !account.id;
  if ($("accountProfileRegistered")) $("accountProfileRegistered").textContent = formatLocalDateTime(account.registered_at, t('ideas.unknown'));
  if ($("accountOverviewLastLogin")) $("accountOverviewLastLogin").textContent = lastLoginText;
  if ($("accountSyncBadge")) {
    $("accountSyncBadge").textContent = navigator.onLine === false
      ? t('exercise.offlineMode')
      : state.session ? (backendAvailable ? t('checkout.connected') : t('checkout.reconnect')) : t('exercise.offlineMode');
  }
  if ($("accountSyncStatus")) {
    $("accountSyncStatus").textContent = navigator.onLine === false
      ? t('checkout.offline')
      : state.session ? (backendAvailable ? t('checkout.online') : t('checkout.restore')) : t('checkout.local');
  }
  if ($("accountReducedMotionStatus")) {
    const reduced = prefersReducedMotion(window) || document.documentElement.dataset.androidReducedMotion === "true";
    $("accountReducedMotionStatus").textContent = reduced
      ? t('checkout.reduced')
      : t('account.motion');
  }
  reconcileKeyedRows(details, rows, {
    key: ([label]) => label,
    render: ([label, value]) => `<div class="account-setting-row"><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value ?? "")}</dd></div>`,
  });
  $("changeSecretForm")?.classList.toggle("hidden", isSuperAdmin(account));
  $("openDeleteAccountBtn")?.closest(".danger-zone")?.classList.toggle("hidden", isAdmin(account));
  renderAccountMembershipTab();
}

function refreshStudyDate() {
  if (!state.account) return;
  renderDashboard();
  if ($("studyView")?.classList.contains("active")) renderStudyDashboard();
}

function studyData() {
  const owner = String(state.account?.id || "");
  const manager = owner && owner === studySync.learningSyncAccountId ? studySync.learningSyncManager : null;
  const now = Date.now();
  if (studyCache && studyCache.owner === owner && studyCache.profile === state.profile &&
      studyCache.manager === manager && studyCache.today === dayKey(now, studyCache.zone)) return studyCache;
  const record = manager?.getRecord("learning_config", PLAN_ID);
  const payload = !record?.deleted && validPlan(record?.payload) ? record.payload : null;
  const zone = payload?.zone || DEFAULT_ZONE;
  const today = dayKey(now, zone);
  if (owner && (studyMidnightTimer?.zone !== zone || studyMidnightTimer.today !== today)) {
    clearTimeout(studyMidnightTimer?.id);
    studyMidnightTimer = { zone, today, id:setTimeout(refreshStudyDate, nextDayStart(now, zone) - now + 50) };
  }
  const history = new Map(state.studyRecords.map(r => [r.id, r]));
  const prefix = learningSyncGroupPrefix("history", state.profile);
  for (const item of manager?.recordsFor("test_history", prefix) || []) {
    const id = learningSyncApi().parseRecordId(item.record_id)?.components[1];
    if (item.deleted) history.delete(id);
    else if (id && item.payload?.id === id) {
      const [row] = sanitizeStudyRecords([item.payload]);
      if (row) history.set(id, row);
    }
  }
  const records = [...history.values()].sort((a,b) => Date.parse(b.finishedAt) - Date.parse(a.finishedAt));
  const languages = {};
  const activity = new Map();
  for (const language of Object.keys(LANGUAGE_LABELS)) {
    const days = countStudyDays(records, language, zone, now);
    for (const key of days.keys()) activity.set(key, true);
    const saved = Number(localStorage.getItem(studyGoalKey(language)));
    const legacy = Number.isInteger(saved) && saved >= 1 && saved <= 500
      ? { goal:saved, review:0, weekly:0, days:[1,2,3,4,5,6,7], time:"20:00", reminder:"off" } : null;
    const getDay = key => dayState(planAt(payload, state.profile, language, key) ||
      (key >= today ? legacy : null), days.get(key), key, today);
    const current = getDay(today);
    languages[language] = { days, getDay, current, week:studyWeek(today, getDay),
      streak:activityStreak(days, today), plan:current.plan };
  }
  studyCache = { owner, profile:state.profile, manager, records, zone, today, payload, languages,
    version:payload ? learningSyncApi().stableStringify(payload) : "", streak:activityStreak(activity,today) };
  return studyCache;
}

function reviewSummary(language) {
  const book = filterWrongBookByLanguage(state.historyWrongBook, language);
  const entries = Object.entries(book);
  const available = language === state.quizLanguage ? wrongReviewController?.allowed() :
    ["adaptive_learning","mastery_score","adaptive_review"].every(k => featureController?.enabled(k)) &&
    ["all_features_access","language_all_access",`language_${language}_access`].some(key => state.account?.entitlements?.includes(key));
  if (!available) return { wrong:entries.length, due:null, mastered:null };
  const views = entries.map(([key,info]) => wrongReviewView(info, Date.now(),
    language === state.quizLanguage ? wrongReviewController.confirmed(key,info) : null));
  return { wrong:views.length, due:views.filter(v => v.due).length, mastered:views.filter(v => v.mastered).length };
}

function dashboardGoal(language) {
  const {current, plan} = studyData().languages[language];
  return { completed:current.total, goal:current.scheduled ? plan.goal : 0, configured:Boolean(plan?.goal),
    scheduled:current.scheduled, complete:current.complete, reviewCompleted:current.review,
    reviewGoal:plan?.review || 0, due:reviewSummary(language).due,
    credited:current.scheduled ? Math.max(0, plan.goal - Math.max(current.remaining, current.reviewRemaining)) : 0 };
}

function setDashboardService(id, label, status) { dashboardView?.setService(id, label, status); }

const {
  changelogEntries, changelogSelection, changelogArticleId, refreshCloudChangelog,
  latestChangelog, changelogHeadline, releaseNotes, renderChangelog, renderLatestUpdate,
  maybeShowVersionNotice, dismissVersionNotice,
} = createVersionNotices({
  localStorage, resetChangelogScroll,
  get renderReleaseLinks() { return renderReleaseLinks; },
});
const MEMBERSHIP_EXPIRY_DISMISSED_KEY = "wyjMembershipExpiryDismissedSession:v1";

function findExpiringTimedMembership(account) {
  if (!account) return null;
  const summary = accountMembershipSummary(account);
  if (summary.permanent || account.membership === "lifetime") return null;
  const memberships = Array.isArray(account.memberships) ? account.memberships : [];
  if (memberships.some((item) => item?.is_lifetime && item?.plan_code === "all_access_lifetime")) return null;
  const now = Date.now();
  const thresholdMs = 7 * 24 * 60 * 60 * 1000;
  let soonest = null;
  let soonestExpiry = Number.POSITIVE_INFINITY;
  for (const item of memberships) {
    if (!item || item.is_lifetime === true || item.status === "expired" || !item.expires_at) continue;
    const expiryMs = Date.parse(item.expires_at);
    if (!Number.isFinite(expiryMs) || expiryMs <= now || expiryMs - now > thresholdMs) continue;
    if (expiryMs < soonestExpiry) {
      soonestExpiry = expiryMs;
      soonest = item;
    }
  }
  return soonest ? { item: soonest, remainingMs: soonestExpiry - now, expiryMs: soonestExpiry } : null;
}

function maybeShowMembershipExpiryNotice() {
  const notice = $("membershipExpiryNotice");
  if (!notice) return;
  const account = state.session && state.account ? state.account : null;
  const expiring = findExpiringTimedMembership(account);
  if (!expiring) {
    notice.classList.add("hidden");
    syncSystemNoticeLayout(document);
    return;
  }
  const dismissToken = `${account.id}:${expiring.item.plan_code}:${expiring.item.expires_at}`;
  let dismissedToken = "";
  try { dismissedToken = sessionStorage.getItem(MEMBERSHIP_EXPIRY_DISMISSED_KEY) || ""; } catch {}
  if (dismissedToken === dismissToken) {
    notice.classList.add("hidden");
    syncSystemNoticeLayout(document);
    return;
  }
  const hours = Math.max(1, Math.ceil(expiring.remainingMs / (60 * 60 * 1000)));
  const remainingLabel = hours < 48 ? t('journey.hours',{a:hours}) : t('journey.days',{a:Math.ceil(hours / 24)});
  const planName = planDisplayName(expiring.item.plan_code,expiring.item.plan_name);
  if ($("membershipExpiryNoticeTitle")) {
    $("membershipExpiryNoticeTitle").textContent = `${planName}${remainingLabel}`;
  }
  if ($("membershipExpiryNoticeMessage")) {
    $("membershipExpiryNoticeMessage").textContent = t('journey.until',{a:formatLocalDateTime(expiring.item.expires_at)});
  }
  notice.dataset.expiryToken = dismissToken;
  notice.dataset.expiryPlan = expiring.item.plan_code || "";
  notice.classList.remove("hidden");
  syncSystemNoticeLayout(document);
}

function dismissMembershipExpiryNotice() {
  const notice = $("membershipExpiryNotice");
  const token = notice?.dataset?.expiryToken || "";
  if (token) safeStorageSet(sessionStorage, MEMBERSHIP_EXPIRY_DISMISSED_KEY, token);
  notice?.classList.add("hidden");
  syncSystemNoticeLayout(document);
}

function renderDashboard() {
  dashboardView?.render();
  scheduleOfflineRecoveryRender();
}

const productFeedback = createProductFeedback({
  state, isAdmin, offlineRecoveryOwner, offlineDraftStore, offlineOutbox,
  registerOfflineBackgroundSync, changelogEntries, changelogArticleId, openModal, showAuth,
  currentRoutePath, api, apiGet, closeAccountMenu,
  get feedbackSubmitAttemptKey() { return offlineRecovery.feedbackSubmitAttemptKey; },
  set feedbackSubmitAttemptKey(value) { offlineRecovery.feedbackSubmitAttemptKey = value; },
  loadAdminFeedback: () => adminConsole?.loadAdminFeedback(),
  get requestJsonGet() { return requestJsonGet; },
});
const {
  FEEDBACK_STATUS_LABELS, productOptions, renderReleaseLinks, showProductUpdates,
  feedbackTimeline, bindProductUpdates, feedbackTypeLabel, feedbackStatusLabel, feedbackMetadata,
  showFeedbackView, loadMyFeedback, loadFeatureVoting, saveFeedbackDraft, clearFeedbackDraft,
  openFeedbackModal, submitFeedback,
} = productFeedback;
function activeBlockingModals(doc = document) {
  return [...doc.querySelectorAll(".modal-layer:not(.hidden)")]
    .filter((layer) => layer.dataset?.sheetWorkspace !== "true" && layer.getAttribute("aria-hidden") !== "true");
}

function syncShellInteractivity() {
  const authTransitionActive = document.body.classList.contains("auth-transition-active")
    && Boolean(document.getElementById("authTransitionScreen"));
  const blockingModals = activeBlockingModals(document);
  const hasBlockingModal = blockingModals.length > 0;
  syncModalScrollLock(document);
  if (!hasBlockingModal) document.body.classList.remove("ds-sheet-scaling");
  const appShell = $("appShell");
  if (appShell) appShell.inert = hasBlockingModal;
  const frame = $("v3AppFrame");
  if (frame) frame.inert = authTransitionActive || hasBlockingModal;
  syncSystemNoticeLayout(document);
  return { authTransitionActive, hasBlockingModal, blockingModals };
}

function focusWorkspaceFallback() {
  const candidates = [
    !$("sessionRecovery")?.classList.contains("hidden") ? $("retrySessionRecoveryBtn") : null,
    !$("publicHome")?.classList.contains("hidden") ? $("pageContent") : null,
    !$("projectPicker")?.classList.contains("hidden") ? $("projectPicker")?.querySelector("h1, h2") : null,
    !$("projectApp")?.classList.contains("hidden") ? $("projectApp")?.querySelector("h1, h2") : null,
    !$("toolsPanel")?.classList.contains("hidden") ? $("toolsPanel")?.querySelector("h1, h2") : null,
    !$("financePage")?.classList.contains("hidden") ? $("financePage")?.querySelector("h1, h2") : null,
    !$("transferPage")?.classList.contains("hidden") ? $("transferPage")?.querySelector("h1, h2") : null,
    !$("clipboardPage")?.classList.contains("hidden") ? $("clipboardPage")?.querySelector("h1, h2") : null,
    !$("knowledgePage")?.classList.contains("hidden") ? $("knowledgePage")?.querySelector("h1, h2") : null,
    !$("curriculumPage")?.classList.contains("hidden") ? $("curriculumPage")?.querySelector("h1, h2") : null,
    !$("profileStudioPage")?.classList.contains("hidden") ? $("profileStudioPage")?.querySelector("h1, h2") : null,
    !$("publicProfilePage")?.classList.contains("hidden") ? $("publicProfilePage")?.querySelector("h1, h2") : null,
    !$("adminPanel")?.classList.contains("hidden") ? $("adminPanel")?.querySelector("h1, h2") : null,
    $("pageContent"),
  ];
  const target = candidates.find((el) => el && el.isConnected && el.getClientRects().length && !el.closest("[inert], .hidden"));
  if (!target) return;
  if (!target.matches("button, a, input, select, textarea, [tabindex]")) target.setAttribute("tabindex", "-1");
  target.focus({ preventScroll: true });
}

function focusRouteHeading() {
  const heading = [...$("v3MainCanvas").querySelectorAll("h1, h2")]
    .find(el => el.getClientRects().length && !el.closest('[inert], [aria-hidden="true"]'));
  if (!heading) return;
  heading.setAttribute("tabindex", "-1");
  heading.focus({ preventScroll: true });
}

function openModal(id) {
  if (id === "membershipModal") {
    void showMembership(true);
    return;
  }
  if (id === "accountModal") {
    showAccount(true);
    return;
  }
  const modal = $(id);
  if (!modal) return;
  // All dialogs live outside the inert application shell, including finance.
  document.body.append(modal);
  const pendingClose = modalCloseTimers.get(id);
  if (pendingClose) {
    window.clearTimeout(pendingClose);
    modalCloseTimers.delete(id);
  }
  if (!modalReturnFocus.has(id) && document.activeElement instanceof HTMLElement) {
    modalReturnFocus.set(id, document.activeElement);
  }
  const openLayers = [...document.querySelectorAll(".modal-layer:not(.hidden)")].filter((layer) => layer !== modal);
  modal.style.zIndex = String(Math.max(9000, ...openLayers.map((layer) => Number(getComputedStyle(layer).zIndex) || 9000)) + 1);
  delete modal.dataset.sheetWorkspace;
  modal.inert = false;
  modal.classList.remove("hidden", "is-closing");
  modal.setAttribute("aria-hidden", "false");
  const resizable = id === "workspaceDetailModal" || id === "commandPaletteModal";
  attachSheetAdapter(modal, {
    dismissible: id !== "deleteAccountModal" && id !== "confirmModal" && id !== "rejudgeResultModal",
    // A swipe can only dismiss explicitly reviewed, non-editing surfaces.
    // Keep the mobile layout of forms and confirmations independent of this policy.
    resizable,
    swipeDismiss: resizable || ["clipboardDevicesModal", "paymentAgreementModal", "profilePreviewModal"].includes(id),
    onRequestClose: () => {
      if (id === "commandPaletteModal") unifiedSearchController?.close({ immediate: true });
      else closeModal(id, true);
    },
  }).onOpened();
  syncShellInteractivity();
  document.querySelectorAll(".modal-layer:not(.hidden)").forEach((layer) => { layer.inert = layer !== modal; });
  focusDialog(modal);
}

function closeModal(id, immediate = false, { force = false } = {}) {
  const modal = $(id);
  if (!modal || modal.classList.contains("hidden")) return;
  if (id === "adminEditModal" && !force && !immediate && adminConsole?.isAdminEditDirty()) {
    askConfirmation(t('journey.discard'), () => {
      adminConsole?.resetEditorSnapshot();
      closeModal("adminEditModal", false, { force: true });
    });
    return;
  }
  if (!immediate && modal.classList.contains("is-closing") && modalCloseTimers.has(id)) return;
  const pendingClose = modalCloseTimers.get(id);
  if (pendingClose) {
    window.clearTimeout(pendingClose);
    modalCloseTimers.delete(id);
  }
  if (id === "membershipModal" || id === "accountModal") {
    checkout.cancelWorkspaceLoad();
  }
  const routeRestoreTarget = ((id === "membershipModal" && location.pathname === "/recharge") || (id === "accountModal" && (location.pathname === "/account" || location.pathname === "/developer")))
    ? (() => {
      const context = history.state?.aerisWorkspace;
      const requested = context?.id === id ? nativeAppRoute(context.returnTo, location.origin) : null;
      return requested && requested !== location.pathname ? requested : "/";
    })()
    : null;
  const finish = () => {
    modalCloseTimers.delete(id);
    modal.classList.add("hidden");
    modal.classList.remove("is-closing");
    modal.setAttribute("aria-hidden", "true");
    modal.inert = false;
    modal.style.removeProperty("z-index");
    attachSheetAdapter(modal).onClosed();
    const remaining = [...document.querySelectorAll(".modal-layer:not(.hidden)")];
    remaining.forEach((layer, index) => { layer.inert = index !== remaining.length - 1; });
    if (id === "accountModal") clearOwnSecretEditor();
    if (id === "adminEditModal") clearAdminSecretEditor();
    if (id === "adminEditModal") adminConsole?.resetEditorSnapshot();
    if (id === "adminDetailDrawer") delete document.documentElement.dataset.rightDrawerOpen;
    if (id === "confirmModal") {
      confirmAction = null;
      const cancel = confirmCancel;
      confirmCancel = null;
      if (cancel) cancel();
    }
    const { hasBlockingModal } = syncShellInteractivity();
    const returnFocus = modalReturnFocus.get(id);
    modalReturnFocus.delete(id);
    if (returnFocus?.isConnected && returnFocus.getClientRects().length && !returnFocus.closest("[inert], .modal-layer.hidden, .hidden")) {
      returnFocus.focus({ preventScroll: true });
    } else if (remaining.length) {
      focusDialog(remaining.at(-1));
    } else if (!hasBlockingModal) {
      focusWorkspaceFallback();
    }
    window.setTimeout(showNextSiteMessage, 0);
  };
  if (immediate || prefersReducedMotion(window)) {
    finish();
    if (routeRestoreTarget) {
      pushRoute(routeRestoreTarget, true);
      void routeCurrent();
    }
  } else {
    modal.classList.add("is-closing");
    if (routeRestoreTarget) {
      modalClosingRoutePass = modal;
      pushRoute(routeRestoreTarget, true);
      void routeCurrent();
      queueMicrotask(() => { if (modalClosingRoutePass === modal) modalClosingRoutePass = null; });
    }
    modalCloseTimers.set(id, window.setTimeout(finish, motionDuration("expand", window)));
  }
}

function syncRegisterConfirmHint() {
  const hint = $("registerConfirmHint");
  const secret = $("registerSecretInput")?.value || "";
  const confirmSecret = $("registerConfirmInput")?.value || "";
  if (!hint) return true;
  if (!confirmSecret) {
    hint.hidden = true;
    hint.textContent = "";
    delete hint.dataset.state;
    return true;
  }
  const matches = secret === confirmSecret;
  hint.hidden = false;
  hint.dataset.state = matches ? "ok" : "error";
  setMessageText(hint, matches ? 'auth.same' : 'error.secret_mismatch');
  return matches;
}

function updateAuthHeading(register) {
  $('authTitle').textContent = t(register ? 'auth.registerHeading' : 'auth.heading');
  if ($('authSubtitle')) $('authSubtitle').textContent = t(register ? 'auth.registerSubtitle' : 'auth.subtitle');
}

function showAuthMode(mode, updateRoute = false) {
  const register = mode === "register";
  $("loginTabPanel")?.classList.toggle("hidden", register);
  $("registerTabPanel")?.classList.toggle("hidden", !register);
  $("loginForm").classList.toggle("hidden", register);
  $("registerForm").classList.toggle("hidden", !register);
  $("showLoginBtn").classList.toggle("active", !register);
  $("showRegisterBtn").classList.toggle("active", register);
  $("showLoginBtn").setAttribute("aria-selected", String(!register));
  $("showRegisterBtn").setAttribute("aria-selected", String(register));
  $("showLoginBtn").tabIndex = register ? -1 : 0;
  $("showRegisterBtn").tabIndex = register ? 0 : -1;
  updateAuthHeading(register);
  if (!register && $("registerConfirmHint")) {
    $("registerConfirmHint").hidden = true;
    $("registerConfirmHint").textContent = "";
    delete $("registerConfirmHint").dataset.state;
  }
  $("loginError").textContent = "";
  if (updateRoute) pushRoute(register ? "/register" : "/login");
}

async function registerAccount(event) {
  event.preventDefault();
  const button = $("registerSubmitBtn");
  if (button.disabled) return;
  $("loginError").textContent = "";
  const secret = $("registerSecretInput").value;
  const confirmSecret = $("registerConfirmInput").value;
  if (secret !== confirmSecret) {
    syncRegisterConfirmHint();
    $("loginError").textContent = t('error.secret_mismatch');
    $("registerConfirmInput").focus();
    return;
  }
  button.disabled = true;
  button.setAttribute("aria-busy", "true");
  button.textContent = t('auth.creating');
  try {
    $("loginError").textContent = t('auth.connecting');
    if (!(await ensureBackendConnection())) throw new Error(backendFailureMessage);
    const username = $("registerUsernameInput").value.trim();
    const consent = await task27Ui.registrationConsent();
    await api("/api/register", { username, secret, confirm_secret: confirmSecret, ...consent });
    $("registerTermsConsent").checked = false;
    $("registerSecretInput").value = "";
    $("registerConfirmInput").value = "";
    syncRegisterConfirmHint();
    $("usernameInput").value = username;
    $("secretInput").value = secret;
    showAuthMode("login", true);
    $("loginError").textContent = t('auth.created');
  } catch (error) {
    $("loginError").textContent = error.message;
  } finally {
    button.disabled = false;
    button.removeAttribute("aria-busy");
    button.textContent = t('auth.create');
  }
}

async function logoutAccount() {
  const session = state.session;
  const account = state.account;
  stopLearningDataSync();
  try {
    if (session) await api("/api/logout");
  } catch (_) {
    if (state.session && state.session !== session) return;
    // Keep a still-valid server cookie from restoring after an offline logout.
    pauseCookieSessionRestore();
  }
  if (state.session && state.session !== session) return;
  clearSavedWordDrafts(account);
  clearClipboardCacheKeys(account?.id || "");
  clearSession();
  if (requestNativeLogout()) return;
  await clearAccountSessionStorage().catch(() => false);
  pendingScreen = "auth";
  pendingAuthMessage = t('journey.signedOut');
  showAuth(pendingAuthMessage, { path: "/login", replace: true });
}

const checkout = createCheckout({
  state, clearSession, accountEntitlements, accountMembershipSummary, isSuperAdmin, isAdmin,
  applyAccount, renderAccountMembershipTab, closeModal, showAuth, showMembership, api, apiGet,
  get currentProject() { return currentProject; },
  get requestJsonGet() { return requestJsonGet; },
});
const {
  MEMBERSHIP_VIEWS, planDisplayName, membershipGoalForCurrentContext,
  updateMembershipPurchaseSummary, paymentMethodLabel, syncRechargeSubmitState,
  renderCheckoutVariants, renderSelectedCheckoutPlanCard, setMembershipView,
  renderMembershipCurrentSummary, loadAccountMembershipOrders, releasePaymentQr, renderMembershipPlans, selectMembershipGoal,
  loadMembershipPlans, reloadMembershipPlans, openMembershipModal, renderMembershipOrderHistory,
  renderPaymentOrderTimeline, loadMembershipWorkspace, selectRechargePlan, renderPaymentOrder,
  refreshOrderHistory, refreshPaymentOrder, submitRechargeRequest, cancelRechargeOrder,
  confirmRechargePayment,
} = checkout;
function showRejudgeResultModal(title, message, tone = "info") {
  const modal = $("rejudgeResultModal");
  const panel = $("rejudgeResultPanel");
  if (!modal || !panel) return;
  rejudgeResultScrollPosition = { left: window.scrollX, top: window.scrollY };
  $("rejudgeResultTitle").textContent = title;
  $("rejudgeResultMessage").textContent = message;
  panel.dataset.tone = ["success", "warning", "error"].includes(tone) ? tone : "info";
  openModal("rejudgeResultModal");
}

function closeRejudgeResultModal() {
  const position = rejudgeResultScrollPosition;
  rejudgeResultScrollPosition = null;
  closeModal("rejudgeResultModal", true);
  if (!position) return;
  window.requestAnimationFrame(() => {
    window.scrollTo(position.left, position.top);
    window.requestAnimationFrame(() => window.scrollTo(position.left, position.top));
  });
}

async function changeOwnSecret(event) {
  event.preventDefault();
  const message = $("accountMessage");
  const button = event.submitter || event.currentTarget.querySelector('button[type="submit"]');
  const newSecret = $("newSecretInput").value;
  const confirmation = $("newSecretConfirmInput").value;
  if (newSecret !== confirmation) {
    setInlineFeedback(message, "error", t('ops.mismatch'));
    setControlFeedbackState(button, "error");
    $("newSecretConfirmInput").focus();
    return;
  }
  button.disabled = true;
  setControlFeedbackState(button, "pending");
  setInlineFeedback(message, "pending", t('ops.checking'));
  try {
    const securityProof=await task27Ui.isSupported()?{grant:await task27Ui.stepup('password_change',$("currentSecretInput").value)}:{current_secret:$("currentSecretInput").value};
    await api("/api/account/secret", {
      ...securityProof,
      new_secret: newSecret,
      confirm_secret: confirmation,
    });
    setControlFeedbackState(button, "success");
    setInlineFeedback(message, "success", t('ops.changed'));
    window.setTimeout(() => {
      closeModal("accountModal", true);
      clearSession();
      showAuth(t('ops.signIn'));
    }, 700);
  } catch (error) {
    const cancelled = error?.code === 'security_prompt_cancelled';
    setControlFeedbackState(button, cancelled ? "idle" : "error");
    setInlineFeedback(
      message,
      cancelled ? "info" : "error",
      cancelled ? t('ops.passwordCancelled') : (error.message || t('ops.failed')),
    );
  } finally {
    button.disabled = false;
    if (button.getAttribute("aria-busy") === "true") setControlFeedbackState(button, "idle");
  }
}

async function deleteOwnAccount(event) {
  event.preventDefault();
  const button = $("confirmDeleteAccountBtn");
  button.disabled = true;
  stopLearningDataSync();
  try {
    const deletedAccount = state.account;
    await api("/api/account/delete", { secret: $("deleteSecretInput").value });
    await clearMasteryJournalAccount(deletedAccount?.id);
    await wrongReviewController?.clearAccount(String(deletedAccount?.id||''));
    closeModal("deleteAccountModal", true);
    closeModal("accountModal", true);
    clearAccountLocalData(deletedAccount);
    clearSession();
    showAuth(t('ops.erased'), { path: "/login", replace: true });
    alert(t('ops.removed'));
  } catch (error) {
    startLearningDataSync();
    $("accountMessage").textContent = error.message;
    closeModal("deleteAccountModal");
    if (error.code === "ds_erasure_wallet_confirmation_required") {
      closeModal("accountModal", true);
      await task27Ui.openPrivacyCenter("erasure");
    }
  } finally {
    button.disabled = false;
  }
}

async function copyTextWithFeedback(value, button) {
  if (!button) return false;
  const originalLabel = button.dataset.copyLabel || button.textContent;
  button.dataset.copyLabel = originalLabel;
  const copied = await writeClipboardText(value);
  button.textContent = copied ? t('share.copied') : t('toolRun.failed');
  window.setTimeout(() => {
    if (button.isConnected) button.textContent = button.dataset.copyLabel || originalLabel;
  }, 1600);
  return copied;
}

function clearAdminSecretResult() {
  const result = $("adminSecretResult");
  const value = $("adminSecretResultValue");
  if (value) value.textContent = "";
  if (result) result.classList.add("hidden");
}

function setAdminSecretVisibility(visible) {
  const input = $("adminNewSecretInput");
  const button = $("toggleAdminSecretBtn");
  if (input) input.type = visible ? "text" : "password";
  if (button) {
    button.textContent = visible ? t('common.hide') : t('auth.show');
    button.setAttribute("aria-pressed", String(Boolean(visible)));
  }
}

function clearAdminSecretEditor() {
  const input = $("adminNewSecretInput");
  if (input) input.value = "";
  setAdminSecretVisibility(false);
  clearAdminSecretResult();
}

function secureRandomIndex(maximum) {
  if (!Number.isSafeInteger(maximum) || maximum < 1 || maximum > 0x100000000) {
    throw new Error(t('ops.range'));
  }
  if (!globalThis.crypto?.getRandomValues) {
    throw new Error(t('ops.random'));
  }
  const values = new Uint32Array(1);
  const range = 0x100000000;
  const limit = range - (range % maximum);
  do globalThis.crypto.getRandomValues(values); while (values[0] >= limit);
  return values[0] % maximum;
}

function generateSecureSecret(length = 24) {
  const groups = [
    "ABCDEFGHJKLMNPQRSTUVWXYZ",
    "abcdefghijkmnopqrstuvwxyz",
    "23456789",
    "!@#$%*-_=+?",
  ];
  const all = groups.join("");
  const characters = groups.map((group) => group[secureRandomIndex(group.length)]);
  while (characters.length < length) characters.push(all[secureRandomIndex(all.length)]);
  for (let index = characters.length - 1; index > 0; index -= 1) {
    const swapIndex = secureRandomIndex(index + 1);
    [characters[index], characters[swapIndex]] = [characters[swapIndex], characters[index]];
  }
  return characters.join("");
}

function generateAdminSecretForEditor() {
  try {
    const input = $("adminNewSecretInput");
    input.value = generateSecureSecret();
    clearAdminSecretResult();
    setAdminSecretVisibility(true);
    setInlineFeedback("adminEditMessage", "info", t('ops.give'));
    input.focus();
    input.select();
  } catch (error) {
    setInlineFeedback("adminEditMessage", "error", error.message);
  }
}

function setSecretFieldsVisibility(inputIds, buttonId, visible) {
  inputIds.forEach((id) => {
    const input = $(id);
    if (input) input.type = visible ? "text" : "password";
  });
  const button = $(buttonId);
  if (button) {
    button.textContent = visible ? t('common.hide') : t('auth.show');
    button.setAttribute("aria-pressed", String(Boolean(visible)));
  }
}

function clearOwnSecretEditor() {
  ["currentSecretInput", "newSecretInput", "newSecretConfirmInput"].forEach((id) => {
    const input = $(id);
    if (input) input.value = "";
  });
  setSecretFieldsVisibility(["currentSecretInput"], "toggleCurrentSecretBtn", false);
  setSecretFieldsVisibility(["newSecretInput", "newSecretConfirmInput"], "toggleNewSecretBtn", false);
  setInlineFeedback("accountMessage", "idle", "");
  setControlFeedbackState($("changeSecretForm")?.querySelector('button[type="submit"]'), "idle");
}

function generateOwnSecret() {
  try {
    const secret = generateSecureSecret();
    $("newSecretInput").value = secret;
    $('newSecretInput').dispatchEvent(new Event('input',{bubbles:true}));
    $("newSecretConfirmInput").value = secret;
    setSecretFieldsVisibility(["newSecretInput", "newSecretConfirmInput"], "toggleNewSecretBtn", true);
    setInlineFeedback("accountMessage", "info", t('ops.store'));
    $("newSecretInput").focus();
    $("newSecretInput").select();
  } catch (error) {
    setInlineFeedback("accountMessage", "error", error.message);
  }
}

const SITE_MESSAGE_TYPE_LABELS = Object.freeze({
  get normal() { return t('recoveryUI.normal'); },
  get important() { return t('recoveryUI.important'); },
  get maintenance() { return t('recoveryUI.maintenance'); },
  get account() { return t('recoveryUI.account'); },
});

function siteMessageTypeLabel(type) {
  return SITE_MESSAGE_TYPE_LABELS[type] || t('recoveryUI.normal');
}

let adminConsole, adminPanels;
const adminHost = {
  entitlementLabel, membershipLabel, rechargeStatusLabel, loadToolCatalogModule,
  FEEDBACK_STATUS_LABELS, siteMessageTypeLabel, state, accountMembershipSummary, isSuperAdmin, isAdmin,
  setInlineFeedback, refreshWorkspaceShell, renderAccountUi, productOptions, feedbackTimeline,
  feedbackTypeLabel, feedbackStatusLabel, feedbackMetadata, openModal, closeModal,
  planDisplayName, paymentMethodLabel, copyTextWithFeedback, setAdminSecretVisibility,
  clearAdminSecretEditor, askConfirmation, applyWorkspaceRouteScroll,
  showModulePicker, isRouteGenerationCurrent, api, apiGet,
  get task27Ui() { return task27Ui; },
  get adminFormatters() { return adminFormatters; },
  get featureConsole() { return featureConsole; },
  get adminOffset() { return productFeedback.adminOffset; },
  get showAchievementToast() { return showAchievementToast; },
  get loadProfileModule() { return loadProfileModule; },
};
async function showAdminPanel(pushHistory = true, generation = routeGeneration) {
  if (!state.session || !state.account) {
    showAuth(t('ops.signInAdmin'), { path: "/login", replace: true });
    return;
  }
  if (!isAdmin()) {
    history.replaceState({}, "", "/");
    showModulePicker(false, t('ops.forbidden'));
    return;
  }
  if (pushHistory) { pushRoute("/admin"); generation = routeGeneration; }
  $("adminRolesTab")?.classList.toggle("hidden", !isSuperAdmin());
  hidePrimaryScreens();
  if (!adminConsole && !await prepareRouteAssets(() => loadAdminModules(generation), generation)) return;
  if (!adminConsole || !isAdmin() || !state.session || sessionRestorePending) return;
  return adminConsole.showAdminPanel(pushHistory, generation);
}

function bindAdminSurface() {
  const { saveAdminMembership, updateAdminMembershipFields, updateAdminToolsOverride, saveAdminSecret, adminUserAction } = adminConsole;
  adminConsole.bindControls();
  adminConsole.connectPanels(adminPanels);
  adminConsole.bindTabs();
  $("saveAdminMembershipBtn").addEventListener("click", saveAdminMembership);
  $("adminMembershipSelect").addEventListener("change", () => updateAdminMembershipFields(true));
  $("adminMembershipAction").addEventListener("change", () => updateAdminMembershipFields(true));
  $("adminDisableToolsBtn").addEventListener("click", () => updateAdminToolsOverride(false));
  $("adminEnableToolsBtn").addEventListener("click", () => updateAdminToolsOverride(null));
  $("toggleAdminSecretBtn").addEventListener("click", () => setAdminSecretVisibility($("adminNewSecretInput").type === "password"));
  $("generateAdminSecretBtn").addEventListener("click", (event) =>
    withInteractionFeedback(event.currentTarget, "admin-generate-secret", () => generateAdminSecretForEditor(event)));
  $("adminNewSecretInput").addEventListener("input", clearAdminSecretResult);
  $("saveAdminSecretBtn").addEventListener("click", (event) =>
    withInteractionFeedback(event.currentTarget, "admin-save-secret", () => saveAdminSecret(event)));
  $("copyAdminSecretBtn").addEventListener("click", () => copyTextWithFeedback($("adminSecretResultValue").textContent, $("copyAdminSecretBtn")));
  // #7: admin actions are destructive and slow (server round trip + ledger
  // writes); each one shows which control is working before the first await.
  $("adminToggleBanBtn").addEventListener("click", (event) =>
    withInteractionFeedback(event.currentTarget, "admin-ban", () => adminUserAction("ban")));
  $("adminForceLogoutBtn").addEventListener("click", (event) =>
    withInteractionFeedback(event.currentTarget, "admin-logout", () => adminUserAction("logout")));
  $("adminDeleteUserBtn").addEventListener("click", (event) =>
    withInteractionFeedback(event.currentTarget, "admin-delete", () => adminUserAction("delete")));
}

function askConfirmation(message, action, options = {}) {
  $("confirmMessage").textContent = message;
  confirmAction = action;
  confirmCancel = typeof options.onCancel === "function" ? options.onCancel : null;
  confirmErrorTarget = options.errorTarget || null;
  openModal("confirmModal");
}

function askConfirmationAsync(title, message) {
  return new Promise((resolve) => {
    const promptText = title && message ? `${title}：${message}` : String(title || message || t('ops.confirm'));
    let settled = false;
    const settle = (value) => {
      if (settled) return;
      settled = true;
      resolve(Boolean(value));
    };
    askConfirmation(promptText, () => settle(true), { onCancel: () => settle(false) });
  });
}

async function runConfirmedAction() {
  const action = confirmAction;
  const target = confirmErrorTarget;
  confirmAction = null;
  confirmCancel = null;
  confirmErrorTarget = null;
  $("acceptConfirmBtn").disabled = true;
  try {
    closeModal("confirmModal");
    if (action) await action();
  } catch (error) {
    const cancelled = error?.code === 'security_prompt_cancelled';
    const resolvedTarget = target
      || ($("adminEditModal") && !$("adminEditModal").classList.contains("hidden") ? $("adminEditMessage") : $("adminError"));
    if (resolvedTarget) {
      setInlineFeedback(resolvedTarget, cancelled ? "info" : "error", cancelled ? t('ops.aborted') : error.message);
    } else {
      showToast({ tone: cancelled ? "info" : "error", message: error.message || t('ops.unfinished') }, {}, document);
    }
  } finally {
    $("acceptConfirmBtn").disabled = false;
  }
}

const {
  wordDraftKey, clearSavedWordDrafts, clearAccountLocalData, saveCurrentWordDraft,
  loadCurrentWordDraft, saveProjectRuntime, loadProjectRuntime, unassignedLegacyRuntime,
  removeProjectRuntime, restoreProjectRuntime,
} = createStudySession({
  localStorage, sessionStorage, PROJECT_RUNTIME_MAX_AGE_MS, ACCOUNT_DATA_VERSION,
  STUDY_DATA_VERSION, projectRuntime, state, accountStorageId, projectRuntimeKey,
  offlineDraftStore, offlineOutbox,
  get currentProject() { return currentProject; },
  get clipboardController() { return clipboardController; },
  get knowledgeController() { return knowledgeController; },
  get curriculumController() { return curriculumController; },
  get profileController() { return profileController; },
  get projectRuntimeNeedsRestore() { return projectRuntimeNeedsRestore; },
  set projectRuntimeNeedsRestore(value) { projectRuntimeNeedsRestore = value; },
  get setView() { return setView; },
  get updateStats() { return updateStats; },
  get setAnswerLocked() { return setAnswerLocked; },
  get resumeQuestionTransition() { return resumeQuestionTransition; },
  get parseWordText() { return parseWordText; },
  get showWord() { return showWord; },
  get renderQuestionFeedback() { return renderQuestionFeedback; },
});
const {
  TRIAL_BY_TOOL, trialState, releaseTrialImageOutput, setTrialMessage, resetTrialQuiz,
  startTrialQuiz, submitTrialQuizAnswer, nextTrialQuestion, updateTrialTextStats, bindTrialJson,
  processTrialImage, setTrialTool,
} = createPublicTrial({
  normalizeKana, normalizeQuizLanguage, state, renderAccountUi,
});
let pendingPopScroll = null;
let pendingPopReset = false;

function applyPublicRouteScroll(pushHistory) {
  const target = !pushHistory && pendingPopScroll && Number.isFinite(pendingPopScroll.scrollY)
    ? pendingPopScroll
    : null;
  const resetToTop = Boolean(pushHistory || (!target && pendingPopReset));
  if (target || pushHistory || pendingPopReset) {
    pendingPopScroll = null;
    pendingPopReset = false;
  }
  const scrollToClamped = (left, top) => {
    const maxX = Math.max(0, (document.documentElement?.scrollWidth || 0) - (window.innerWidth || 0));
    const maxY = Math.max(0, (document.documentElement?.scrollHeight || 0) - (window.innerHeight || 0));
    window.scrollTo({
      left: Math.min(Math.max(0, left), maxX),
      top: Math.min(Math.max(0, top), maxY),
      behavior: "instant",
    });
  };
  const restore = () => {
    if (target) scrollToClamped(target.scrollX || 0, target.scrollY);
    else if (resetToTop) window.scrollTo({ left: 0, top: 0, behavior: "instant" });
    window.WYJPublicScroll?.refresh?.();
  };
  restore();
  window.requestAnimationFrame(() => window.requestAnimationFrame(() => window.WYJPublicScroll?.refresh?.()));
  if (!target) return () => {};
  return () => {
    scrollToClamped(target.scrollX || 0, target.scrollY);
    window.WYJPublicScroll?.refresh?.();
    window.requestAnimationFrame(() => {
      scrollToClamped(target.scrollX || 0, target.scrollY);
      window.WYJPublicScroll?.refresh?.();
    });
  };
}

function applyWorkspaceRouteScroll(pushHistory) {
  const target = !pushHistory && pendingPopScroll && Number.isFinite(pendingPopScroll.scrollY)
    ? pendingPopScroll
    : null;
  const resetToTop = Boolean(pushHistory || (!target && pendingPopReset));
  if (target || pushHistory || pendingPopReset) {
    pendingPopScroll = null;
    pendingPopReset = false;
  }
  if (!resetToTop && !target) return () => {};
  const scrollToPos = (left, top) => {
    if (typeof window.scrollTo !== "function") return;
    try {
      window.scrollTo({ left, top, behavior: "instant" });
    } catch (_) {
      window.scrollTo(left, top);
    }
  };
  const generation = routeGeneration;
  const apply = () => {
    if (generation !== routeGeneration) return;
    if (target) {
      const maxX = Math.max(0, (document.documentElement?.scrollWidth || 0) - (window.innerWidth || 0));
      const maxY = Math.max(0, (document.documentElement?.scrollHeight || 0) - (window.innerHeight || 0));
      scrollToPos(
        Math.min(Math.max(0, target.scrollX || 0), maxX),
        Math.min(Math.max(0, target.scrollY), maxY),
      );
    } else if (resetToTop) {
      scrollToPos(0, 0);
    }
  };
  apply();
  if (typeof window.requestAnimationFrame === "function") {
    window.requestAnimationFrame(() => apply());
  }
  if (!target) return () => {};
  return () => {
    apply();
    if (typeof window.requestAnimationFrame === "function") {
      window.requestAnimationFrame(() => apply());
    }
  };
}

function showPublicHome(pushHistory = true) {
  stopProjectActivity();
  currentProject = "";
  state.quizLanguage = "";
  hidePrimaryScreens();
  setExperienceMode("public");
  $("publicHome").classList.remove("hidden");
  $("publicHome").setAttribute("aria-hidden", "false");
  if (document.documentElement.dataset.bootState === "ready") {
    animateRouteViewEntrance($("publicHome"));
  }
  document.body.classList.remove("project-picker-active");
  if (pushHistory) pushRoute(localizedPublicRoute("/"));
  syncDocumentSeoMeta("/");
  const homeGen = routeGeneration;
  renderAccountUi();
  const reapplyPopScroll = applyPublicRouteScroll(pushHistory);
  // Share the existing catalog owner/promise; never block the public page.
  void loadMembershipPlans()
    .then(plans => renderPublicPlanCatalog(document, plans))
    .catch(error => renderPublicPlanCatalog(document, [], error.message))
    .finally(() => { if (isRouteGenerationCurrent(homeGen)) reapplyPopScroll(); });
}

function resetChangelogScroll(pushHistory = true) {
  const goToLatest = () => {
    if (currentRoutePath() !== "/changelog" || $("changelogPage")?.classList.contains("hidden")) return;
    const selected = changelogSelection.current(changelogEntries());
    const article = selected ? document.getElementById(changelogArticleId(selected)) : null;
    if (!article && !pushHistory && pendingPopScroll && Number.isFinite(pendingPopScroll.scrollY)) {
      const target = pendingPopScroll;
      pendingPopScroll = null;
      window.scrollTo({ left: target.scrollX || 0, top: target.scrollY, behavior: "instant" });
      return;
    }
    const headerHeight = $("accountBar")?.getBoundingClientRect().height || 0;
    const top = article ? Math.max(0, window.scrollY + article.getBoundingClientRect().top - headerHeight - 16) : 0;
    window.scrollTo({ left: 0, top, behavior: "instant" });
  };
  goToLatest();
  window.requestAnimationFrame(() => window.requestAnimationFrame(goToLatest));
}

let publicRefresh = null;

function showChangelog(pushHistory = true) {
  stopProjectActivity();
  currentProject = "";
  state.quizLanguage = "";
  hidePrimaryScreens();
  setExperienceMode("public");
  $("changelogPage").classList.remove("hidden");
  $("changelogPage").setAttribute("aria-hidden", "false");
  animateRouteViewEntrance($("changelogPage"));
  document.body.classList.remove("project-picker-active");
  productFeedback.clearReleasePlans();
  renderChangelog();
  if (pushHistory) {
    pushRoute("/changelog");
    if (location.search) history.replaceState(history.state, "", "/changelog");
  }
  syncDocumentSeoMeta("/changelog");
  void showProductUpdates();
  const webUpdates = !$("changelogList").classList.contains("hidden");
  $("changelogRefreshBtn").classList.toggle("hidden", !webUpdates);
  if (webUpdates) {
    publicRefresh = attachPullRefresh($("changelogPage"), $("changelogRefreshBtn"), refreshCloudChangelog);
  }
  if (!changelogSelection.current(changelogEntries()) && location.hash) {
    history.replaceState(history.state, "", location.pathname + location.search);
  }
  renderAccountUi();
  resetChangelogScroll(pushHistory);
}

let androidDownloadController = null;

function showDownload(pushHistory = true) {
  stopProjectActivity();
  currentProject = "";
  state.quizLanguage = "";
  hidePrimaryScreens();
  setExperienceMode("public");
  $("downloadPage").classList.remove("hidden");
  $("downloadPage").setAttribute("aria-hidden", "false");
  document.body.classList.remove("project-picker-active");
  androidDownloadController?.show();
  if (pushHistory) pushRoute(localizedPublicRoute("/download"));
  syncDocumentSeoMeta("/download");
  renderAccountUi();
  applyPublicRouteScroll(pushHistory);
}

let publicStatusController = null;
const loadPublicStatus = createRetryableImport(new URL("./js/core/observability.js?release=20261221-aeris-v70-accounts", import.meta.url));

async function showStatus(pushHistory = true) {
  stopProjectActivity();
  currentProject = "";
  state.quizLanguage = "";
  hidePrimaryScreens();
  setExperienceMode("public");
  $("statusPage")?.classList.remove("hidden");
  $("statusPage")?.setAttribute("aria-hidden", "false");
  document.body.classList.remove("project-picker-active");
  if (pushHistory) pushRoute("/status");
  syncDocumentSeoMeta("/status");
  renderAccountUi();
  applyPublicRouteScroll(pushHistory);
  publicRefresh = attachPullRefresh($("statusPage"), $("statusRefreshBtn"), async signal => {
    if (!publicStatusController) {
      const mod = await loadPublicStatus();
      if (signal.aborted) return false;
      publicStatusController ??= mod.createPublicStatusController({
        root: $("publicStatusRoot"),
        fetcher: fetchWithTimeout,
      });
    }
    return publicStatusController.refresh(signal);
  });
  void publicRefresh.load();
}

const liveTrial = guestTools({state,transfer:()=>showTransfer(),
  loadRoomTools:()=>Promise.all([
    import('./js/tools/room.js?release=20261221-aeris-v70-accounts'),
    import('./js/tools/share-viewer.js?release=20261221-aeris-v70-accounts'),
  ]),bridge:{
  trial:true,isAuthenticated:()=>false,accountId:()=>'',roomHeaders:()=>accountSessionHeaders(state.session),
  publicApi:(...args)=>publicApi(...args), api:(...args)=>api(...args),
  copyText:writeClipboardText,formatDate:formatLocalDateTime,get offlineDrafts(){return offlineDraftStore}
}});
function showTrial(pushHistory = true, tool = "") {
  stopProjectActivity();
  currentProject = "";
  state.quizLanguage = "";
  hidePrimaryScreens();
  setExperienceMode("public");
  $("trialPage").classList.remove("hidden");
  $("trialPage").setAttribute("aria-hidden", "false");
  animateRouteViewEntrance($("trialPage"));
  document.body.classList.remove("project-picker-active");
  setTrialTool(tool || trialState.tool);
  if (pushHistory) pushRoute(localizedPublicRoute("/trial"));
  syncDocumentSeoMeta("/trial");
  void liveTrial.show();
  renderAccountUi();
  applyPublicRouteScroll(pushHistory);
}

// A pending UI policy hides the frame, which can collapse the scroll range and
// blur the control. Keep only live DOM references and geometry for this event.
let trialViewport = null;
function captureTrialViewport() {
  trialViewport = null;
  if (baseRoutePath(currentRoutePath()) !== "/trial" || !canPresentWorkspace(presentationState())) return;
  const page = $("trialPage");
  if (!page.getClientRects().length || page.closest("[inert]")) return;
  const focus = page.contains(document.activeElement) ? document.activeElement : null;
  const result = page.querySelector("[data-trial-panel]:not(.hidden) :is(.trial-json-output, .trial-image-result, .trial-stat-grid, .trial-summary):not(.hidden)");
  const visible = element => {
    const bounds = element?.getBoundingClientRect();
    return bounds && bounds.bottom > 0 && bounds.top < window.innerHeight;
  };
  const anchor = visible(result) ? result : visible(focus) ? focus : page;
  trialViewport = { generation: routeGeneration, tool: trialState.tool, owner: state.session,
    accountId: state.account?.id, focus, anchor, top: anchor.getBoundingClientRect().top };
}

function restoreTrialViewport() {
  const view = trialViewport;
  if (!view || !canPresentWorkspace(presentationState())) return;
  trialViewport = null;
  if (view.owner !== state.session || view.accountId !== state.account?.id || view.tool !== trialState.tool
      || view.generation !== routeGeneration || baseRoutePath(currentRoutePath()) !== "/trial"
      || !view.anchor.getClientRects().length || view.anchor.closest("[inert]")) return;
  if (view.focus && document.activeElement === document.body) view.focus.focus({ preventScroll: true });
  window.scrollBy({ top: view.anchor.getBoundingClientRect().top - view.top, behavior: "instant" });
}

function presentationState() {
  return { owner: state.session, sessionPresent: Boolean(state.session),
    accountId: String(state.account?.id || ''),
    accountVerified: !sessionRestorePending && Boolean(state.account),
    policyStatus: document.documentElement.dataset.interfacePolicy || 'pending' };
}

function waitForCurrentPresentation(owner, strictOwner = false) {
  return waitForPresentation({ read: presentationState, owner, strictOwner,
    subscribe: (check) => { presentationListeners.add(check); return () => presentationListeners.delete(check); } });
}

async function mountVerifiedCurrentRoute(owner, strictOwner = false) {
  document.documentElement.dataset.workspaceMount = 'pending';
  for (;;) {
    await waitForCurrentPresentation(owner, strictOwner);
    const identity = presentationState();
    const path = currentRoutePath();
    const render = routeCurrent(), generation = routeGeneration;
    await render;
    const current = presentationState();
    if (strictOwner && current.owner !== owner) {
      const error = new Error(t('journey.accountChanged')); error.name = 'AbortError'; error.code = 'account_changed'; throw error;
    }
    if (identity.owner !== current.owner || identity.accountId !== current.accountId
      || path !== currentRoutePath() || generation !== routeGeneration) continue;
    if (canPresentWorkspace(current)) {
      // Startup's finite recovery must not tear down an in-flight destination.
      // Reveal that same completed mount, rather than re-entering its controller.
      markStartupScreenPresented();
      return;
    }
  }
}

function markStartupScreenPresented() {
  const recovery = $('sessionRecovery');
  recovery?.classList.add('hidden');
  recovery?.setAttribute('aria-hidden', 'true');
  renderAccountUi();
  document.documentElement.dataset.workspaceMount = 'ready';
  startupMounted = true;
  if (startupRevealed) document.documentElement.dataset.bootState = 'ready';
}

function showStartupRecovery(reason) {
  if (startupMounted) return;
  const anyPrimaryVisible = [
    'publicHome', 'changelogPage', 'downloadPage', 'statusPage', 'trialPage',
    'modulePicker', 'projectPicker', 'projectApp', 'toolsPanel',
    'financePage', 'transferPage', 'clipboardPage', 'knowledgePage', 'curriculumPage', 'profileStudioPage', 'publicProfilePage', 'shareViewer', 'adminPanel', 'authPanel',
  ].some((id) => {
    const el = $(id);
    return Boolean(el && !el.classList.contains('hidden'));
  });
  if (anyPrimaryVisible) return;
  const timeoutMessage = isThewyjAndroidApp()
    ? t('journey.slow')
    : t('journey.slowGuest');
  showSessionRecovery(reason === 'timeout'
    ? timeoutMessage
    : t('journey.notReady'), { isError: reason === 'error' || !backendAvailable, preserveWorkspaceMount: true });
}

function runSplashSequence(revealContent, whenReady) {
  return completeStartupSplash({screen:$("entryScreen"),image:$("splashImage"),
    reveal:revealContent,whenReady,reducedMotion:prefersReducedMotion(window),setTimer:window.setTimeout.bind(window)});
}

function showLanguageGate() {
  showProjectPicker();
}

function hidePrimaryScreens() {
  statusCapsule.collapse();
  publicRefresh?.dispose();
  publicRefresh = null;
  $('routeAssets').hidden = true;
  const outgoingPath = currentRoutePath();
  if (!pendingOutgoingScroll || pendingOutgoingScroll.path !== outgoingPath) {
    pendingOutgoingScroll = {
      path: outgoingPath,
      scrollX: window.scrollX || 0,
      scrollY: window.scrollY || 0,
    };
    const token = pendingOutgoingScroll;
    queueMicrotask(() => {
      if (pendingOutgoingScroll === token) pendingOutgoingScroll = null;
    });
  }
  dashboardView?.hide();
  setExperienceMode("workspace");
  const leavingTrial = Boolean($("trialPage") && !$("trialPage").classList.contains("hidden"));
  if(leavingTrial) liveTrial.leave();
  ["sessionRecovery", "publicHome", "changelogPage", "downloadPage", "statusPage", "trialPage", "modulePicker", "projectPicker", "projectApp", "toolsPanel", "financePage", "transferPage", "clipboardPage", "knowledgePage", "curriculumPage", "profileStudioPage", "publicProfilePage", "shareViewer", "adminPanel", "membershipModal", "accountModal"].forEach((id) => {
    // The staged route owns its pages; presentation owns recovery until initial
    // startup mounts cleanly, including when recovery appeared before mounting began.
    if (id === 'sessionRecovery' && !startupMounted && document.documentElement.dataset.workspaceMount === 'pending') return;
    const element = $(id);
    if (!element) return;
    if ((id === "membershipModal" || id === "accountModal") && element.classList.contains("is-closing") && modalClosingRoutePass === element) {
      return;
    }
    if (modalCloseTimers.has(id)) {
      window.clearTimeout(modalCloseTimers.get(id));
      modalCloseTimers.delete(id);
    }
    element.classList.remove("is-closing");
    element.classList.add("hidden");
    element.setAttribute("aria-hidden", "true");
  });
  if (leavingTrial) releaseTrialImageOutput();
  $("topbar")?.classList.add("hidden");
  $("authPanel")?.classList.add("hidden");
  $("workspace")?.classList.add("hidden");
  checkout.cancelWorkspaceLoad();
  syncShellInteractivity();
  toolbox?.hide?.();
  financeController?.hide?.();
  financeCandidatesController?.hide?.();
  transferController?.hide?.();
  clipboardController?.hide?.();
  profileController?.hide?.();
}

function stopProjectActivity() {
  if (currentProject) {
    saveCurrentWordDraft();
    saveProjectRuntime();
  }
  if (practice.judgeController) practice.judgeController.abort();
  clearNextTimer();
  stopSpeech(window, { native: isThewyjAndroidApp() });
}

function showModulePicker(pushHistory = true, message = "") {
  if (!state.session || !state.account) {
    showAuth(pendingAuthMessage || t('journey.login'), { replace: true });
    return;
  }
  showPublicHome(pushHistory);
  const accessMessage = $("moduleAccessMessage");
  if (accessMessage) {
    accessMessage.textContent = message;
    accessMessage.classList.toggle("hidden", !message);
  }
}

function updateProjectPickerMeta() {
  const configs = [
    { language: "english", id: "projectStatusEnglish", fallback: t('journey.english') },
    { language: "japanese", id: "projectStatusJapanese", fallback: t('journey.japanese') },
  ];
  configs.forEach(({ language, id, fallback }) => {
    const target = $(id);
    if (!target) return;
    if (!state.session || !state.account) {
      target.textContent = fallback;
      return;
    }
    const parts = [];
    const runtime = loadProjectRuntime(language);
    if (runtime?.roundActive && Array.isArray(runtime.words) && runtime.words.length) {
      parts.push(t('journey.progress',{a:Math.min(runtime.words.length, (runtime.index || 0) + 1),b:runtime.words.length}));
    } else {
      const savedDraft = localStorage.getItem(wordDraftKey(language)) || "";
      const draftCount = analyzeWordList(parseWordText(savedDraft), language).valid.length;
      if (draftCount > 0) parts.push(t('journey.words',{a:draftCount}));
    }
    const historyCount = Object.keys(filterWrongBookByLanguage(state.historyWrongBook, language)).length;
    if (historyCount > 0) parts.push(t('journey.history',{a:historyCount}));
    const limit = accountWordLimit(language);
    parts.push(Number.isFinite(limit) ? t('journey.limit',{a:limit}) : t('global.unlimited'));
    target.textContent = parts.join(" · ");
  });
}

function showProjectPicker(pushHistory = true) {
  if (!state.session || !state.account) {
    showAuth(pendingAuthMessage || t('journey.quizLogin'), { replace: true });
    return;
  }
  stopProjectActivity();
  currentProject = "";
  state.quizLanguage = "";
  hidePrimaryScreens();
  $("projectPicker").classList.remove("hidden");
  $("projectPicker").setAttribute("aria-hidden", "false");
  animateRouteViewEntrance($("projectPicker"));
  document.body.classList.add("project-picker-active");
  if (pushHistory) pushRoute("/language");
  renderAccountUi();
  updateProjectPickerMeta();
  applyWorkspaceRouteScroll(pushHistory);
}

function showMainShell() {
  if (!currentProject) return;
  hidePrimaryScreens();
  $("languagePanel").classList.add("hidden");
  $("projectApp").classList.remove("hidden");
  $("projectApp").setAttribute("aria-hidden", "false");
  animateRouteViewEntrance($("projectApp"));
  $("topbar").classList.remove("hidden");
  document.body.classList.remove("project-picker-active");
}

function applyPendingScreen() {
  if (sessionRestorePending) return;
  if (!currentProject) return;
  // Background session refreshes, network recovery and return-to-foreground
  // events all land here. They may only restore the shell while the user is
  // actually on a shell route: a late refresh must never replace the toolbox,
  // finance, transfer, admin or share page with a previously opened test.
  const path = currentRoutePath();
  const shellRoute = ["/", "/select", "/login", "/register", "/language"].includes(path)
    || path.startsWith("/language/");
  if (!shellRoute) return;
  if (pendingScreen === "workspace") showWorkspace();
  else showAuth(pendingAuthMessage);
}

function enterProject(value, pushHistory = true) {
  if (!state.session || !state.account) {
    showAuth(t('journey.quizLogin'));
    return;
  }
  const language = normalizeQuizLanguage(value);
  if (!language) return;
  if (currentProject && currentProject !== language) {
    saveCurrentWordDraft();
    saveProjectRuntime();
  }
  currentProject = language;
  if ($("wrongSearchInput")) $("wrongSearchInput").value = "";
  state.quizLanguage = language;
  loadProjectPreferences(language);
  projectRuntimeNeedsRestore = true;
  loadCurrentWordDraft();
  saveState();
  updateLanguageUi();
  applyPendingScreen();
  if (pushHistory) pushRoute(`/language/${language}`);
  renderAccountUi();
  applyWorkspaceRouteScroll(pushHistory);
  if (!state.roundActive) {
    if ($("wordText")) $("wordText").textContent = "-";
    if ($("wordReading")) {
      $("wordReading").textContent = "";
      $("wordReading").classList.add("hidden");
    }
    if ($("progressLabel")) $("progressLabel").textContent = "0/0";
    if ($("scoreLabel")) $("scoreLabel").textContent = t('study.zero');
    if ($("quizLanguageLabel")) $("quizLanguageLabel").textContent = language === "japanese" ? t('nav.japanese') : t('nav.english');
    if ($("answerInput")) $("answerInput").value = "";
    if ($("resultPanel")) $("resultPanel").classList.add("hidden");
  }
  masteryController?.update();
}

function showSessionRecovery(message = t('nav.loading'), options = {}) {
  if (!options.preserveWorkspaceMount) hidePrimaryScreens();
  const recovery = $("sessionRecovery");
  const isError = Boolean(options.isError);
  if (isError && !navigator.onLine && state.session && state.account && !isThewyjAndroidApp()
      && localStorage.getItem("kb.clip.offline.v1")) {
    void import("./js/knowledge/clip.js?release=20261221-aeris-v70-accounts")
      .then(({mountOfflineClips})=>mountOfflineClips(recovery, loadClipEnvelope))
      .catch(()=>{ /* No private fallback when an offline module is unavailable. */ });
  }
  recovery.dataset.recoveryState = isError ? "error" : "loading";
  recovery.classList.remove("hidden");
  recovery.setAttribute("aria-hidden", "false");
  $("sessionRecoveryMessage").textContent = message;
  if ($("exitSessionRecoveryBtn")) {
    const hideExit = isThewyjAndroidApp();
    $("exitSessionRecoveryBtn").hidden = hideExit;
    $("exitSessionRecoveryBtn").classList.toggle("hidden", hideExit);
  }
  $("accountBar").classList.add("hidden");
}

function showAuth(message = "", options = {}) {
  // Native owns sign-in. An unresolved HttpOnly cookie is not an anonymous state.
  if (isThewyjAndroidApp()) {
    showSessionRecovery(message || t('journey.restore'));
    return;
  }
  pendingScreen = "auth";
  pendingAuthMessage = message;
  stopProjectActivity();
  currentProject = "";
  state.quizLanguage = "";
  const mode = options.mode || (options.path === "/register" || location.pathname === "/register" ? "register" : "login");
  showAuthMode(mode);
  hidePrimaryScreens();
  $("projectApp").classList.remove("hidden");
  $("projectApp").setAttribute("aria-hidden", "false");
  if (document.documentElement.dataset.bootState === "ready") {
    animateRouteViewEntrance($("projectApp"));
  }
  $("topbar").classList.add("hidden");
  $("projectNameLabel").textContent = "";
  $("projectNameLabel").setAttribute("aria-hidden", "true");
  $("authPanel").classList.remove("hidden");
  $("workspace").classList.add("hidden");
  $("loginError").textContent = message;
  $("offlineReviewBtn").classList.add("hidden");
  document.body.classList.add("project-picker-active");
  const path = options.path || (mode === "register" ? "/register" : "/login");
  const isRoutePush = !options.skipRoute && location.pathname !== path;
  if (!options.skipRoute) pushRoute(path, Boolean(options.replace));
  renderAccountUi();
  if (isRoutePush || pendingPopScroll) applyPublicRouteScroll(Boolean(isRoutePush && !options.replace));
}

function showWorkspace() {
  pendingScreen = "workspace";
  if (!currentProject) return;
  showMainShell();
  $("authPanel").classList.add("hidden");
  $("workspace").classList.remove("hidden");
  $("statusDot").classList.toggle("online", backendAvailable);
  if (!backendAvailable) setMessageText($('modelLabel'), 'exercise.offlineMode');
  else if (!aiAvailable) setMessageText($('modelLabel'), 'exercise.ruleMode');
  restoreProjectRuntime();
}

async function showTools(path = "/tools", pushHistory = true, generation = routeGeneration) {
  if (!state.session || !state.account) {
    showAuth(t('journey.toolLogin'), { replace: true });
    return;
  }
  const cachedAccess = isSuperAdmin() || hasAccountEntitlement("tools_access");
  let access = null;
  let offline = false;
  // Switch into the workspace shell immediately (<100ms) without flashing locked tool content.
  const entry = !pushHistory && history.state?.workspaceEpoch === workspaces.epoch ? history.state.toolOrigin : null;
  const finishTransition = cachedAccess && !pushHistory ? toolbox.captureRoute?.(path, entry) : null;
  stopProjectActivity();
  currentProject = "";
  state.quizLanguage = "";
  hidePrimaryScreens();
  $("toolsPanel")?.classList.remove("hidden");
  $("toolsPanel")?.setAttribute("aria-hidden", "false");
  if (!finishTransition) animateRouteViewEntrance($("toolsPanel"));
  if (!cachedAccess) {
    $("toolsDashboard")?.classList.add("hidden");
    $("workflowWorkspace")?.classList.add("hidden");
    $("toolWorkbench")?.classList.add("hidden");
  } else if (path.startsWith("/tools/workflows")) {
    $("toolsDashboard")?.classList.add("hidden");
    $("toolWorkbench")?.classList.add("hidden");
    $("workflowWorkspace")?.classList.remove("hidden");
    $("workflowWorkspace")?.setAttribute("aria-hidden", "false");
    $("toolsPanel")?.querySelector(".tools-header")?.classList.add("hidden");
  } else if (path === "/tools") {
    $("toolsDashboard")?.classList.remove("hidden");
    $("workflowWorkspace")?.classList.add("hidden");
    $("toolWorkbench")?.classList.add("hidden");
    $("toolsPanel")?.querySelector(".tools-header")?.classList.remove("hidden");
  } else if (path.startsWith("/tools/")) {
    $("toolsDashboard")?.classList.add("hidden");
    $("workflowWorkspace")?.classList.add("hidden");
    $("toolWorkbench")?.classList.remove("hidden");
  }
  if (pushHistory) { pushRoute(path); generation = routeGeneration; }
  document.body.classList.remove("project-picker-active");
  renderAccountUi();
  const reapplyPopScroll = applyWorkspaceRouteScroll(pushHistory);
  try {
    if (cachedAccess) {
      const accessPromise = apiGet("/api/tools/access").then(fresh => ({ fresh }), error => ({ error }));
      toolbox.prefetchPreferences?.();
      await toolbox.show(path, { access: { account: state.account }, offline: false, toolOrigin: entry });
      if (!isRouteGenerationCurrent(generation)) return;
      markStartupScreenPresented();
      reapplyPopScroll();
      finishTransition?.();
      void accessPromise.then(({ fresh, error }) => {
        if (!isRouteGenerationCurrent(generation)) return;
        if (error) {
          if (error.code === "membership_required") return handleToolsAccessFailure(error, generation);
          const status = $("toolsMembershipStatus");
          if (status && status.dataset.offline !== 'true') {
            status.dataset.offline = 'true';
            status.textContent = t('toolRun.offline',{a:status.textContent});
          }
          return;
        }
        if (!fresh?.account) return;
        const summary = fresh.account.membership_summary || {};
        const statusEl = $("toolsMembershipStatus");
        if (statusEl) {
          statusEl.dataset.offline = 'false';
          const name = summary.code === 'free' ? t('home.standard') : planDisplayName(summary.code,summary.name) || t('toolRun.plan');
          statusEl.textContent = summary.permanent
            ? t('toolRun.lifetime',{a:name})
            : `${name}${summary.expires_at ? t('toolRun.expiry',{a:formatLocalDateTime(summary.expires_at)}) : ""}`;
        }
      });
      return;
    }
    try {
      access = await apiGet("/api/tools/access");
    } catch (error) {
      if (error.code === "membership_required" || !cachedAccess) throw error;
      offline = true;
    }
    if (!isRouteGenerationCurrent(generation)) return;
    if (path.startsWith("/tools/workflows")) {
      $("toolsDashboard")?.classList.add("hidden");
      $("toolWorkbench")?.classList.add("hidden");
      $("workflowWorkspace")?.classList.remove("hidden");
      $("workflowWorkspace")?.setAttribute("aria-hidden", "false");
      $("toolsPanel")?.querySelector(".tools-header")?.classList.add("hidden");
    } else if (path === "/tools") {
      $("toolsDashboard")?.classList.remove("hidden");
      $("workflowWorkspace")?.classList.add("hidden");
      $("toolWorkbench")?.classList.add("hidden");
      $("toolsPanel")?.querySelector(".tools-header")?.classList.remove("hidden");
    } else if (path.startsWith("/tools/")) {
      $("toolsDashboard")?.classList.add("hidden");
      $("workflowWorkspace")?.classList.add("hidden");
      $("toolWorkbench")?.classList.remove("hidden");
    }
    await toolbox.show(path, { access, offline });
    if (!isRouteGenerationCurrent(generation)) return;
    markStartupScreenPresented();
    if (isRouteGenerationCurrent(generation)) reapplyPopScroll();
  } catch (error) {
    await handleToolsAccessFailure(error, generation);
  }
}

async function handleToolsAccessFailure(error, generation) {
  if (!isRouteGenerationCurrent(generation)) return;
  const accessMessage = error.code === "membership_required"
    ? ""
    : t('journey.toolFailed',{a:error.message || t('journey.retry')});
  showModulePicker(false, accessMessage);
  pushRoute("/", true);
  if (error.code === "membership_required") {
    $("rechargeMessage").textContent = t('journey.toolPlan');
    await openMembershipModal({ goal: "tools" });
  }
}

function workspaceEntry(id, route, pushHistory, options = {}) {
  const prior = history.state?.aerisWorkspace;
  const from = nativeAppRoute(options.returnTo || (location.pathname !== route ? location.pathname : prior?.id === id ? prior.returnTo : '/'), location.origin);
  const context = { id, returnTo: from && from !== route ? from : '/',
    goal: normalizedMembershipGoal(options.goal || (prior?.id === id ? prior.goal : '')) };
  if (pushHistory && location.pathname !== route) pushRoute(route, false, { aerisWorkspace: context });
  else history.replaceState({ ...history.state, aerisWorkspace: context }, '', location.href);
  return context;
}

async function showMembership(pushHistory = true, options = {}) {
  if (!state.session || !state.account) {
    showAuth(t('checkout.login'), { path: "/login" });
    return;
  }
  stopProjectActivity();
  const context = workspaceEntry('membershipModal', '/recharge', pushHistory, options);
  const generation = routeGeneration;
  currentProject = "";
  state.quizLanguage = "";
  hidePrimaryScreens();
  const page = $("membershipModal");
  if (page) {
    if (modalCloseTimers.has("membershipModal")) {
      window.clearTimeout(modalCloseTimers.get("membershipModal"));
      modalCloseTimers.delete("membershipModal");
    }
    page.dataset.sheetWorkspace = "true";
    page.inert = false;
    page.classList.remove("hidden", "is-closing");
    page.setAttribute("aria-hidden", "false");
  }
  document.body.classList.remove("project-picker-active");
  syncShellInteractivity();
  renderAccountUi();
  const reapplyPopScroll = applyWorkspaceRouteScroll(pushHistory);
  await loadMembershipWorkspace({ ...options, goal: context.goal });
  if (isRouteGenerationCurrent(generation)) reapplyPopScroll();
}

$("restrictionPanel").addEventListener("toggle", async () => {
  const panel = $("restrictionPanel"), session = state.session, root = $("restrictionList");
  const valid = () => Boolean(session && session === state.session && panel.open);
  if (!valid()) return;
  try {
    if (valid()) await loadRestrictions({ root, api, apiGet, escapeHtml, valid });
  } catch { if (valid()) root.textContent = t('moderation.retry'); }
});

function showAccount(pushHistory = true, options = {}) {
  if (!state.session || !state.account) {
    showAuth(t('journey.manage'), { path: "/login" });
    return;
  }
  stopProjectActivity();
  const targetRoute = options.route === "/developer" || (!pushHistory && location.pathname === "/developer") ? "/developer" : "/account";
  workspaceEntry('accountModal', targetRoute, pushHistory);
  currentProject = "";
  state.quizLanguage = "";
  hidePrimaryScreens();
  const page = $("accountModal");
  if (page) {
    if (modalCloseTimers.has("accountModal")) {
      window.clearTimeout(modalCloseTimers.get("accountModal"));
      modalCloseTimers.delete("accountModal");
    }
    page.dataset.sheetWorkspace = "true";
    page.inert = false;
    page.classList.remove("hidden", "is-closing");
    page.setAttribute("aria-hidden", "false");
  }
  document.body.classList.remove("project-picker-active");
  syncShellInteractivity();
  renderAccountUi();
  applyWorkspaceRouteScroll(pushHistory);
  const hashTab = String(location.hash || "").replace(/^#/, "");
  const requestedTab = options.initialTab && ACCOUNT_TABS.includes(options.initialTab)
    ? options.initialTab
    : (targetRoute === "/developer" ? "developer" : "");
  const initialTab = requestedTab
    || (pushHistory
      ? (ACCOUNT_TABS.includes(hashTab) ? hashTab : "overview")
      : (ACCOUNT_TABS.includes(history.state?.aerisAccountTab) ? history.state.aerisAccountTab : (ACCOUNT_TABS.includes(hashTab) ? hashTab : "overview")));
  const restricted = Number(state.account?.restricted_until) > Date.now();
  setAccountTab(restricted && initialTab !== "developer" ? "overview" : initialTab, { updateHistory: false });
  if (restricted) $("restrictionPanel").open = true;
  renderAccountDetails();
  if (!restricted) void loadAccountMembershipOrders();
  void task27Ui?.loadInlineSecurity?.();
}

async function showFinance(pushHistory = true, generation = routeGeneration, options = {}) {
  if (!state.session || !state.account) {
    showAuth(t('journey.finance'), { replace: true });
    return;
  }
  stopProjectActivity();
  currentProject = "";
  state.quizLanguage = "";
  hidePrimaryScreens();
  $("financePage")?.classList.remove("hidden");
  $("financePage")?.setAttribute("aria-hidden", "false");
  animateRouteViewEntrance($("financePage"));
  document.body.classList.remove("project-picker-active");
  const initialTab = options?.subView || (pushHistory ? "overview" : (history.state?.aerisFinanceTab || "overview"));
  if (pushHistory) {
    pushRoute("/finance", false, { aerisFinanceTab: initialTab });
    generation = routeGeneration;
    if (location.pathname === "/finance" && typeof history?.replaceState === "function") {
      try { history.replaceState({ ...(history.state || {}), aerisFinanceTab: initialTab }, "", location.href); } catch (_) {}
    }
  }
  renderAccountUi();
  const reapplyPopScroll = applyWorkspaceRouteScroll(pushHistory);
  try {
    const financeVisible = await financeController?.show?.({ subView: initialTab });
    if (!isRouteGenerationCurrent(generation)) return;
    if (financeVisible) {
      await financeCandidatesController?.show?.();
      if (isRouteGenerationCurrent(generation) && options?.focusTarget) {
        financeController?.focusRecord?.(options.focusTarget);
      }
    } else {
      financeCandidatesController?.hide?.();
    }
    if (isRouteGenerationCurrent(generation)) reapplyPopScroll();
  } catch (error) {
    if (!isRouteGenerationCurrent(generation)) return;
    const message = $("financeMessage");
    if (message) {
      message.textContent = error?.message || t('journey.financeFailed');
      message.dataset.tone = "error";
      message.hidden = false;
    }
    reapplyPopScroll();
  }
}

async function showTransfer(pushHistory = true, generation = routeGeneration) {
  stopProjectActivity();
  currentProject = "";
  state.quizLanguage = "";
  hidePrimaryScreens();
  $("transferPage")?.classList.remove("hidden");
  $("transferPage")?.setAttribute("aria-hidden", "false");
  animateRouteViewEntrance($("transferPage"));
  document.body.classList.remove("project-picker-active");
  if (pushHistory) { pushRoute("/transfer"); generation = routeGeneration; }
  renderAccountUi();
  const reapplyPopScroll = applyWorkspaceRouteScroll(pushHistory);
  try {
    await transferController?.show?.();
    if (isRouteGenerationCurrent(generation)) reapplyPopScroll();
  } catch (error) {
    if (!isRouteGenerationCurrent(generation)) return;
    const message = $("transferMessage");
    if (message) {
      message.textContent = error?.message || t('journey.transferFailed');
      message.dataset.tone = "error";
    }
    reapplyPopScroll();
  }
}

async function showClipboard(pushHistory = true, generation = routeGeneration, options = {}) {
  stopProjectActivity();
  currentProject = "";
  state.quizLanguage = "";
  if (!state.session || !state.account) {
    showAuth(t('journey.clipboard'), { mode: "login", path: "/login" });
    return;
  }
  hidePrimaryScreens();
  $("clipboardPage")?.classList.remove("hidden");
  $("clipboardPage")?.setAttribute("aria-hidden", "false");
  animateRouteViewEntrance($("clipboardPage"));
  document.body.classList.remove("project-picker-active");
  if (pushHistory) { pushRoute("/clipboard"); generation = routeGeneration; }
  renderAccountUi();
  const reapplyPopScroll = applyWorkspaceRouteScroll(pushHistory);
  try {
    await clipboardController?.show?.(options || {});
    if (isRouteGenerationCurrent(generation)) reapplyPopScroll();
  } catch (error) {
    if (!isRouteGenerationCurrent(generation)) return;
    const pill = $("clipboardStatusPill");
    if (pill) {
      pill.textContent = error?.message || t('journey.clipboardFailed');
      pill.dataset.tone = "error";
    }
  }
}

// Keep the original cascade order, even if two navigations race.
const businessStyles = ['knowledge', 'curriculum', 'profile'];
const styleLoads = new Map();
function loadBusinessStyle(name) {
  if (styleLoads.has(name)) return styleLoads.get(name);
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = '/assets/' + name + '.css?release=' + ASSET_RELEASE;
  link.dataset.businessStyle = name;
  const pending = new Promise((resolve, reject) => {
    link.onload = () => resolve();
    link.onerror = () => {
      link.remove();
      styleLoads.delete(name);
      reject(new Error(t('nav.resourceError')));
    };
    const next = [...document.querySelectorAll('link[data-business-style]')].find(
      item => businessStyles.indexOf(item.dataset.businessStyle) > businessStyles.indexOf(name)
    );
    document.head.insertBefore(link, next || null);
  });
  styleLoads.set(name, pending);
  return pending;
}

async function prepareRouteAssets(load, generation) {
  const panel = $('routeAssets');
  const retry = $('routeAssetRetry');
  const owner = state.session;
  const current = () => isRouteGenerationCurrent(generation) && owner === state.session;
  panel.hidden = false;
  retry.hidden = true;
  setMessageText($('routeAssetMessage'), 'nav.loading');
  try {
    await load();
    if (!current()) return false;
    panel.hidden = true;
    return true;
  } catch {
    if (current()) {
      setMessageText($('routeAssetMessage'), 'nav.resourceError');
      retry.hidden = false;
    }
    return false;
  }
}

async function showKnowledge(pushHistory = true, generation = routeGeneration, options = {}) {
  stopProjectActivity();
  currentProject = "";
  state.quizLanguage = "";
  if (!state.session || !state.account) {
    showAuth(t('journey.knowledge'), { mode: "login", path: "/login" });
    return;
  }
  hidePrimaryScreens();
  if (pushHistory) { pushRoute("/knowledge"); generation = routeGeneration; }
  if (!await prepareRouteAssets(() => Promise.all([loadBusinessStyle("knowledge"), loadKnowledgeModule()]), generation)) return;
  $("knowledgePage")?.classList.remove("hidden");
  $("knowledgePage")?.setAttribute("aria-hidden", "false");
  animateRouteViewEntrance($("knowledgePage"));
  document.body.classList.remove("project-picker-active");
  renderAccountUi();
  const reapplyPopScroll = applyWorkspaceRouteScroll(pushHistory);
  try {
    await knowledgeController?.show?.(options || {});
    if (isRouteGenerationCurrent(generation)) reapplyPopScroll();
  } catch (error) {
    if (!isRouteGenerationCurrent(generation)) return;
    const pill = $("knowledgeStatusPill");
    if (pill) {
      pill.textContent = error?.message || t('journey.knowledgeFailed');
      pill.dataset.tone = "error";
    }
  }
}

async function showCurriculum(pushHistory = true, generation = routeGeneration, options = {}) {
  stopProjectActivity();
  currentProject = "";
  state.quizLanguage = "";
  if (!state.session || !state.account) {
    showAuth(t('journey.quizLogin'), { mode: "login", path: "/login" });
    return;
  }
  hidePrimaryScreens();
  if (pushHistory) { pushRoute("/curriculum"); generation = routeGeneration; }
  if (!await prepareRouteAssets(() => Promise.all([loadBusinessStyle("curriculum"), loadCurriculumModule()]), generation)) return;
  $("curriculumPage")?.classList.remove("hidden");
  $("curriculumPage")?.setAttribute("aria-hidden", "false");
  animateRouteViewEntrance($("curriculumPage"));
  document.body.classList.remove("project-picker-active");
  renderAccountUi();
  const reapplyPopScroll = applyWorkspaceRouteScroll(pushHistory);
  try {
    await curriculumController?.show?.(options || {});
    if (isRouteGenerationCurrent(generation)) reapplyPopScroll();
  } catch (error) {
    if (!isRouteGenerationCurrent(generation)) return;
    const pill = $("curriculumStatusPill");
    if (pill) {
      pill.textContent = error?.message || "课程加载失败";
      pill.dataset.tone = "error";
    }
  }
}

async function showProfileStudio(pushHistory = true, generation = routeGeneration, options = {}) {
  stopProjectActivity();
  currentProject = "";
  state.quizLanguage = "";
  if (!state.session || !state.account) {
    showAuth(t('nav.profile'), { mode: "login", path: "/login" });
    return;
  }
  hidePrimaryScreens();
  if (pushHistory) { pushRoute("/profile"); generation = routeGeneration; }
  if (!await prepareRouteAssets(() => Promise.all([loadBusinessStyle("profile"), loadProfileModule()]), generation)) return;
  $("profileStudioPage")?.classList.remove("hidden");
  $("profileStudioPage")?.setAttribute("aria-hidden", "false");
  animateRouteViewEntrance($("profileStudioPage"));
  document.body.classList.remove("project-picker-active");
  renderAccountUi();
  const reapplyPopScroll = applyWorkspaceRouteScroll(pushHistory);
  try {
    await profileController?.show?.(options || {});
    if (isRouteGenerationCurrent(generation)) reapplyPopScroll();
  } catch (error) {
    if (!isRouteGenerationCurrent(generation)) return;
    const pill = $("profileStudioStatusPill");
    if (pill) {
      pill.textContent = error?.message || t('nav.profile');
      pill.dataset.tone = "error";
    }
  }
}

function parsePublicProfilePath(pathname) {
  const clean = String(pathname || "").replace(/\/+$/, "");
  const postMatch = clean.match(/^\/u\/([A-Za-z0-9-]{3,32})\/blog\/([A-Za-z0-9-]{2,80})$/);
  if (postMatch) return { mode: "post", handle: postMatch[1], slug: postMatch[2] };
  const blogMatch = clean.match(/^\/u\/([A-Za-z0-9-]{3,32})\/blog$/);
  if (blogMatch) return { mode: "blog", handle: blogMatch[1] };
  const profMatch = clean.match(/^\/u\/([A-Za-z0-9-]{3,32})$/);
  if (profMatch) return { mode: "profile", handle: profMatch[1] };
  return null;
}

async function showPublicProfile(routePath, pushHistory = true, generation = routeGeneration) {
  const parsed = parsePublicProfilePath(routePath);
  if (!parsed) return false;
  stopProjectActivity();
  currentProject = "";
  state.quizLanguage = "";
  hidePrimaryScreens();
  if (pushHistory) { pushRoute(routePath); generation = routeGeneration; }
  if (!await prepareRouteAssets(() => Promise.all([loadBusinessStyle("profile"), loadProfileModule()]), generation)) return true;
  $("publicProfilePage")?.classList.remove("hidden");
  $("publicProfilePage")?.setAttribute("aria-hidden", "false");
  animateRouteViewEntrance($("publicProfilePage"));
  document.body.classList.add("project-picker-active");
  renderAccountUi();
  const params = new URLSearchParams(location.search);
  const routeOpts = {
    ...parsed,
    q: params.get("q") || "",
    category: params.get("category") || "",
    tag: params.get("tag") || "",
  };
  if (!publicProfileController) {
    const mod = await loadProfileModule();
    publicProfileController = mod.createPublicProfileReaderController({
      api,
      apiGet,
      getAccount: () => state.account,
      navigate: (target, replace = false) => {
        if (target.startsWith("/u/")) void showPublicProfile(target, !replace, routeGeneration);
        else if (target === "/profile") void showProfileStudio(true);
        else pushRoute(target, replace);
      },
      openModal,
      closeModal,
    });
  }
  if (!isRouteGenerationCurrent(generation)) return true;
  await publicProfileController.show(routeOpts);
  return true;
}

async function showShareRoute(path, generation = routeGeneration) {
  stopProjectActivity();
  currentProject = "";
  state.quizLanguage = "";
  hidePrimaryScreens();
  if (!(await toolbox?.showShareViewer?.(path))) return false;
  if (!isRouteGenerationCurrent(generation)) return true;
  document.body.classList.add("project-picker-active");
  renderAccountUi();
  return true;
}

function currentRoutePath() {
  return location.pathname.replace(/\/+$/, "") || "/";
}

function pathLanguage(pathname = location.pathname) {
  const clean = String(pathname || "/").replace(/\/+$/, "") || "/";
  if (clean === "/en" || clean.startsWith("/en/")) return "en";
  if (clean === "/ja" || clean.startsWith("/ja/")) return "ja";
  return "";
}

function baseRoutePath(pathname = location.pathname) {
  const clean = String(pathname || "/").replace(/\/+$/, "") || "/";
  if (clean === "/en" || clean === "/ja") return "/";
  if (clean.startsWith("/en/") || clean.startsWith("/ja/")) return clean.slice(3) || "/";
  return clean;
}

function localizedPublicRoute(basePath, lang = pathLanguage(location.pathname)) {
  const clean = baseRoutePath(basePath);
  if ((lang === "en" || lang === "ja") && (clean === "/" || clean === "/trial" || clean === "/download")) {
    return clean === "/" ? `/${lang}` : `/${lang}${clean}`;
  }
  return clean;
}

function syncDocumentSeoMeta(routeOverride = "") {
  const route = routeOverride || baseRoutePath(location.pathname);
  const metaByRoute = {
    "/": ["shell.title", "shell.description"],
    "/trial": ["seo.trialTitle", "seo.trialDescription"],
    "/download": ["seo.downloadTitle", "seo.downloadDescription"],
    "/changelog": ["seo.changelogTitle", "seo.changelogDescription"],
    "/status": ["seo.statusTitle", ""],
  };
  const pair = metaByRoute[route];
  if (pair) {
    document.title = t(pair[0]);
    const desc = pair[1] ? t(pair[1]) : "";
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && desc) metaDesc.setAttribute("content", desc);
  }
  const activeLang = pathLanguage(location.pathname) || displayLanguage();
  document.querySelectorAll("[data-seo-locale-nav] a[data-seo-lang]").forEach((link) => {
    if (link.dataset.seoLang === activeLang) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

function isRouteGenerationCurrent(generation) {
  return generation === routeGeneration;
}

/**
 * Task 24 reopen #7: one interaction trace per user gesture, shared by the
 * global click hook and the route render so the documented chain
 * `click → handler start → request start → response → state apply → render end`
 * is measurable on a real device through `window.__wyjInteractionTrace()`.
 */
let activeInteraction = null;

function describeInteractionTarget(target) {
  const element = target?.closest?.("button, a, [role='button'], input[type='submit']") || target;
  if (!element) return "";
  const id = element.id ? `#${element.id}` : "";
  const dataKey = element.dataset ? Object.keys(element.dataset)[0] || "" : "";
  const label = String(element.textContent || element.getAttribute?.("aria-label") || "").trim().slice(0, 24);
  const tag = String(element.tagName || "element").toLowerCase();
  return `${tag}${id}${dataKey ? `[${dataKey}]` : ""}${label ? ` ${label}` : ""}`.trim();
}

function installInteractionTracing() {
  try {
    if (typeof window !== "undefined") {
      window.__wyjInteractionTrace = interactionTraceApi();
      // Classic scripts (tools.js / workflows.js) use the same helpers.
      installPerfGlobal(window);
    }
  } catch (_) {
    // A WebView without a writable window must never block the UI.
  }
  document.addEventListener("click", (event) => {
    const target = describeInteractionTarget(event.target);
    // Every gesture owns its trace. A navigation started by this click extends
    // it (routeCurrent() adds the render stages); a click that only opens a menu
    // is closed by its own timer, so no trace is ever left half open.
    const trace = beginInteraction("click", { target });
    trace.mark(INTERACTION_STAGES.CLICK, target);
    activeInteraction = trace;
    trace.autoFinish = window.setTimeout(() => {
      if (activeInteraction !== trace) return;
      activeInteraction = null;
      if (!trace.finished) trace.finish("click");
    }, 5_000);
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => {
        if (activeInteraction === trace) trace.mark("first-frame", target);
      });
    }
  }, { capture: true, passive: true });
}

function routeCurrent() {
  if (!["/login", "/register"].includes(currentRoutePath())) loginDestination = "";
  // Capture the target path with the render so a stale render can never read a
  // newer URL, and bump a generation so slow async work from an earlier route
  // can no longer paint over the route the user actually opened.
  const path = currentRoutePath();
  const generation = ++routeGeneration;
  // Task 24 reopen #7: the same timeline covers every navigation, so a "slow
  // page" can be attributed to the route render instead of being described as
  // an unresponsive click.
  const trace = activeInteraction || beginInteraction("route");
  activeInteraction = trace;
  trace.mark(INTERACTION_STAGES.HANDLER_START, path);
  routeRender = Promise.resolve()
    .then(() => renderCurrentRoute(path, generation))
    .then((result) => {
      trace.mark(INTERACTION_STAGES.STATE_APPLY, path);
      trace.finish(path);
      if (trace.autoFinish) window.clearTimeout(trace.autoFinish);
      if (activeInteraction === trace) activeInteraction = null;
      return result;
    })
    .catch(() => {});
  return routeRender;
}

async function renderCurrentRoute(path, generation = routeGeneration) {
    if (!isRouteGenerationCurrent(generation)) return;
    languagePreference.setRouteLanguage?.(pathLanguage(path));
    const route = baseRoutePath(path);
    if (route === '/forgot-password') { showAuth('', { path:'/forgot-password' }); await task27Ui.forgotPassword(); return; }
    if (state.session && (sessionRestorePending || !state.account)) {
      showSessionRecovery(pendingAuthMessage || t('journey.verify'), { isError: !backendAvailable });
      return;
    }
    if (route.startsWith("/share/")) {
      if (!(await showShareRoute(route, generation)) && isRouteGenerationCurrent(generation)) pushRoute(state.session && state.account ? "/select" : "/login", true);
      return;
    }
    if (route.startsWith("/u/")) {
      if (await showPublicProfile(route, false, generation)) return;
      showPublicHome(false);
      return;
    }
    if (!state.session || !state.account) {
      if (route === "/transfer") {
        await showTransfer(false, generation);
        return;
      }
      if (isThewyjAndroidApp()) {
        showSessionRecovery(pendingAuthMessage || t('journey.device'), { isError: true });
        return;
      }
      if (route === "/") {
        showPublicHome(false);
        return;
      }
      if (route === "/trial") {
        showTrial(false);
        return;
      }
      if (route === "/changelog") {
        showChangelog(false);
        return;
      }
      if (route === "/download") {
        showDownload(false);
        return;
      }
      if (route === "/status") {
        showStatus(false);
        return;
      }
      const register = path === "/register";
      if (workspaceForPath(route) || ["/account", "/developer", "/recharge", "/admin", "/select"].includes(route)) {
        loginDestination = nativeAppRoute(path + location.search + location.hash, location.origin) || "";
      }
      showAuth(pendingAuthMessage, { mode: register ? "register" : "login", path: register ? "/register" : "/login", replace: !["/login", "/register"].includes(route) });
      return;
    }
    if (route === "/changelog") {
      showChangelog(false);
      return;
    }
    if (route === "/download") {
      showDownload(false);
      return;
    }
    if (route === "/status") {
      showStatus(false);
      return;
    }
    if (route === "/trial") {
      showTrial(false);
      return;
    }
    if (["/", "/login", "/register", "/select"].includes(route)) {
      showPublicHome(false);
      // Preserve /select deep-link route identity while /login, /register and guest locale roots normalize back to / when already signed in.
      if (route === "/login" || route === "/register" || pathLanguage(path)) pushRoute("/" + location.search, true);
      return;
    }
    if (route === "/language") {
      showProjectPicker(false);
      return;
    }
    const languageMatch = route.match(/^\/language\/(english|japanese)$/);
    if (languageMatch) {
      pendingScreen = "workspace";
      enterProject(languageMatch[1], false);
      return;
    }
    if (route === "/tools" || route.startsWith("/tools/")) {
      await showTools(route, false, generation);
      return;
    }
    if (route === "/finance") {
      await showFinance(false, generation);
      return;
    }
    if (route === "/transfer") {
      await showTransfer(false, generation);
      return;
    }
    if (route === "/clipboard") {
      await showClipboard(false, generation);
      return;
    }
    if (route === "/knowledge") {
      await showKnowledge(false, generation);
      return;
    }
    if (route === "/curriculum") {
      await showCurriculum(false, generation);
      return;
    }
    if (route === "/profile" || route.startsWith("/profile/")) {
      await showProfileStudio(false, generation);
      return;
    }
    if (route === "/admin") {
      await showAdminPanel(false);
      return;
    }
    if (route === "/account") {
      showAccount(false);
      return;
    }
    if (route === "/developer") {
      showAccount(false, { initialTab: "developer", route: "/developer" });
      return;
    }
    if (route === "/recharge") {
      await showMembership(false);
      return;
    }
    showModulePicker(false);
    pushRoute("/", true);
}

function updateLanguageUi() {
  void masteryController?.update();
  void wrongReviewController?.update();
  developerPortalController?.render?.();
  const language = state.quizLanguage;
  const select = $("languageSelect");
  if (select) select.value = language;

  document.querySelectorAll("[data-language-choice]").forEach((button) => {
    button.classList.toggle("active", button.dataset.languageChoice === language);
  });

  const quizLabel = $("quizLanguageLabel");
  if (quizLabel) quizLabel.textContent = studyLanguageName(language);
  const projectLabel = $("projectNameLabel");
  if (projectLabel) {
    if (language) setMessageText(projectLabel, language === 'japanese' ? 'learning.japanese' : 'learning.english');
    else projectLabel.textContent = '';
    projectLabel.setAttribute("aria-hidden", String(!language));
  }
  const input = $("wordInput");
  if (input) input.placeholder = language === "japanese"
    ? t('global.japaneseList')
    : t('global.englishList');
  updateAiSuggestionControls();
  const searchInput = $("aiSearchInput");
  if (searchInput) {
    searchInput.placeholder = language === "japanese" ? t('global.japaneseInput') : t('global.englishInput');
    if (searchInput.value.trim()) scheduleVocabularySearch();
  }
}

function aiSuggestionSettingsKey(language = state.quizLanguage) {
  return state.account?.id
    ? accountAiSuggestionSettingsKey(language)
    : `aiSuggestSettings:${language}`;
}

function saveAiSuggestionSettings() {
  if (!LANGUAGE_LABELS[state.quizLanguage]) return;
  const level = $("aiLevelSelect")?.value || "";
  const count = Number($("aiSuggestCount")?.value);
  const mode = $("aiSuggestMode")?.value === "append" ? "append" : "replace";
  const settings = { level, count, mode };
  safeStorageSet(localStorage, aiSuggestionSettingsKey(), JSON.stringify(settings));
  safeStorageSet(localStorage, `aiSuggestSettings:${state.quizLanguage}`, JSON.stringify(settings));
  queueLanguageSettingsForSync(state.quizLanguage);
}

function updateAiSuggestionControls() {
  const language = state.quizLanguage;
  const levelSelect = $("aiLevelSelect");
  const countInput = $("aiSuggestCount");
  if (!levelSelect || !countInput || !VOCABULARY_LEVEL_OPTIONS[language]) return;
  const previousLanguage = levelSelect.dataset.language || "";
  const previousLevel = previousLanguage === language ? levelSelect.value : "";
  const saved = previousLanguage === language ? null : savedAiSuggestionSettings(language);
  levelSelect.replaceChildren();
  VOCABULARY_LEVEL_OPTIONS[language].forEach(([value, label]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = vocabularyLevelName(value, label);
    levelSelect.append(option);
  });
  const savedLevel = String(saved?.level || "");
  if (previousLevel && VOCABULARY_LEVEL_OPTIONS[language].some(([value]) => value === previousLevel)) {
    levelSelect.value = previousLevel;
  } else if (savedLevel && VOCABULARY_LEVEL_OPTIONS[language].some(([value]) => value === savedLevel)) {
    levelSelect.value = savedLevel;
  }
  levelSelect.dataset.language = language;
  $("aiSuggestLanguage").textContent = t(language === "japanese" ? "nav.japanese" : "nav.english");
  const accountLimit = accountWordLimit(language);
  const maxCount = Number.isFinite(accountLimit) ? accountLimit : 200;
  countInput.max = String(maxCount);
  if (saved && Number.isInteger(Number(saved.count))) countInput.value = String(saved.count);
  if (saved && $("aiSuggestMode")) $("aiSuggestMode").value = saved.mode === "append" ? "append" : "replace";
  const currentCount = Number(countInput.value);
  if (!Number.isInteger(currentCount) || currentCount < 1 || currentCount > maxCount) {
    countInput.value = String(Math.min(10, maxCount));
  }
  if (previousLanguage && previousLanguage !== language) $("aiSuggestMessage").textContent = "";
}

function updatePracticeUi() {
  const select = $("practiceModeSelect");
  if (select) select.value = state.practiceMode;
  const label = $("practiceModeLabel");
  if (label) label.textContent = exerciseModeName(state.practiceMode);
}

function setQuizLanguage(value) {
  const language = normalizeQuizLanguage(value);
  if (!language) return;
  if (!currentProject) enterProject(language);
}

function setPracticeMode(value) {
  state.practiceMode = normalizePracticeMode(value);
  saveState();
  updatePracticeUi();
  updateStats();
}

function ensureQuizLanguage() {
  if (state.quizLanguage) return state.quizLanguage;
  showProjectPicker();
  alert(t('journey.choose'));
  return "";
}

const studyDashboard = createStudyDashboard({
  openCourse:options=>showCurriculum(true,++routeGeneration,options),
  localStorage, STUDY_DATA_VERSION, state, studyGoalKey, learningSyncRecordId,
  canQueueLearningSync, saveStudyRecords, saveAchievements, studyData, reviewSummary,
  renderDashboard, askConfirmation, apiGet, api,
  get featureController() { return featureController; },
  get plannerView() { return plannerView; },
  get studyCache() { return studyCache; },
  set studyCache(value) { studyCache = value; },
  get masterySummary() { return masterySummary; },
  set masterySummary(value) { masterySummary = value; },
  get learningSyncManager() { return studySync.learningSyncManager; },
  get learningSyncStatus() { return studySync.learningSyncStatus; },
  get studyLanguageName() { return studyLanguageName; },
  get exerciseModeName() { return exerciseModeName; },
  get quizPercent() { return quizPercent; },
  get renderWrongReviewStatus() { return renderWrongReviewStatus; },
  get downloadText() { return downloadText; },
});
const {
  unlockAchievement, showAchievementToast, renderAchievements, savePlan, saveStudyGoal,
  recordStudyRound, renderStudyDashboard, exportStudyRecords, confirmClearStudyRecords,
} = studyDashboard;
function backendErrorMessage(error) {
  if (navigator.onLine === false) return t('connection.offline');
  if (error?.code === "request_timeout" || error?.name === "TimeoutError" || error?.code === "upload_timeout") {
    return t('connection.slow');
  }
  if (Number(error?.status) === 530) {
    return t('connection.cloud');
  }
  if ([502, 503, 504].includes(Number(error?.status))) {
    return t('connection.recover');
  }
  return t('connection.network');
}

const { api: accountApi, apiGet: accountApiGet, publicApi, requestJsonGet, uploadApi, uploadBinaryApi } = createApiClient({
  getSession: () => state.session,
  backendErrorMessage,
  markBackendReachable,
  markGetReachable: () => { if (navigator.onLine !== false) backendAvailable = true; },
  markNetworkFailure: (message, source) => {
    backendAvailable = false;
    if (source !== "upload") backendFailureMessage = message;
  },
  handleSessionExpired: (options = {}) => {
    if (requestNativeSessionRefresh(options.code)) return;
    clearSession();
    showAuth(t('connection.expired'), options);
  },
  handleMembershipRequired: () => {
    if (location.pathname.startsWith("/finance")) {
      return showMembership(true, { goal: "finance", returnTo: "/finance" });
    }
    return openMembershipModal({ goal: membershipGoalForCurrentContext() });
  },
});

function handleNotificationActionRoute(route) {
  const value = String(route || "").trim();
  if (!value) return;
  if (value.startsWith("/account")) {
    const hash = value.includes("#") ? value.split("#")[1] : "";
    void showAccount(true);
    if (ACCOUNT_TABS.includes(hash)) setAccountTab(hash);
    return;
  }
  if (value === "/developer") {
    void showAccount(true, { initialTab: "developer", route: "/developer" });
    return;
  }
  if (value === "/recharge") { void showMembership(true); return; }
  if (value === "/finance") { void showFinance(true); return; }
  if (value === "/status") { void showStatus(true); return; }
  if (/^\/feedback\/[a-zA-Z0-9_-]{1,64}$/.test(value)) { void openFeedbackModal(value.slice(10)); return; }
  if (value === "/changelog") { void showChangelog(true); return; }
  if (value === "/tools") { void showTools("/tools", true); return; }
  if (value === "/language") { navigateFromSiteNav("language"); return; }
  if (value === "/transfer") { navigateFromSiteNav("transfer"); }
}

task27Ui=createSecurityCenter({api:accountApi,apiGet:accountApiGet,publicApi,getSession:()=>state.session,getAccount:()=>state.account,openModal,closeModal,
  onInvalidated:(message,{deferNative=false}={})=>{clearSession();if(!deferNative&&requestNativeLogout())return;showAuth(message,{path:'/login',replace:true});},
  onNativeLogout:()=>requestNativeLogout(),
  onRoomsErased:clearLocalRoomKeys,
  onLearningErased:()=>{
    clearOfflineClips();
    document.dispatchEvent(new Event("aeris-clip-erased"));
  },
  offlineOutbox,
  offlineDrafts: offlineDraftStore,
  getOfflineOwner:offlineRecoveryOwner,
  registerBackgroundSync:registerOfflineBackgroundSync,
  showToast:showAchievementToast,
  onNavigateAction:handleNotificationActionRoute,
  openAccountTab:(tab)=>{void showAccount(true);setAccountTab(tab);},
});
const task27SensitiveRoutes=new Map([
  ['/api/admin/roles','admin_roles'],['/api/admin/ban','admin_account'],['/api/admin/logout-user','admin_account'],['/api/admin/delete-user','admin_account'],
  ['/api/admin/membership/issue','admin_entitlements'],['/api/admin/membership/revoke','admin_entitlements'],
  ['/api/admin/membership/manage','admin_entitlements'],['/api/admin/membership','admin_entitlements'],['/api/admin/entitlement','admin_entitlements'],
  ['/api/admin/feature-flags','admin_features'],['/api/account/delete','account_delete'],
  ['/api/admin/feature-flags/override','admin_features'],['/api/admin/recharge/process','admin_entitlements'],
  ['/api/admin/email/test-send','email_center:test'],['/api/admin/email/send','email_center:send'],
  ['/api/admin/email/deliveries/retry','email_center:retry'],['/api/admin/email/inbound/reply','email_center:reply'],
  ['/api/admin/email/templates','email_center:templates'],['/api/admin/email/inbound/status','email_center:inbound'],
]);
async function api(path,body={},options={}) {
  const scope=task27SensitiveRoutes.get(path);
  if(scope&&await task27Ui.isSupported())options={...options,headers:{...options.headers,'X-Aeris-Stepup':await task27Ui.stepup(scope,path==='/api/account/delete'?body.secret:undefined)}};
  try{return await accountApi(path,body,options);}catch(error){if(error.code!=='policy_consent_required')throw error;await task27Ui.reaccept();return accountApi(path,body,options);}
}
async function apiGet(path,options={}) {
  try{return await accountApiGet(path,options);}catch(error){if(error.code!=='policy_consent_required')throw error;await task27Ui.reaccept();return accountApiGet(path,options);}
}
const loadDeveloperPortalModule = createRetryableImport(
  new URL("./js/account/api-tokens.js?release=20261221-aeris-v70-accounts", import.meta.url),
);
async function ensureDeveloperPortalController() {
  if (developerPortalController) return developerPortalController;
  if (!developerPortalLoadPromise) {
    developerPortalLoadPromise = loadDeveloperPortalModule()
      .then((mod) => {
        developerPortalController = mod.createDeveloperPortalController({
          api,
          apiGet,
          getAccount: () => state.account,
          copyText: copyTextWithFeedback,
          confirmAction: askConfirmationAsync,
          showToast: showAchievementToast,
        });
        return developerPortalController;
      })
      .catch((error) => {
        developerPortalLoadPromise = null;
        throw error;
      });
  }
  return developerPortalLoadPromise;
}

const loadPk = createRetryableImport(new URL("./js/language/pk.js?release=20261221-aeris-v70-accounts", import.meta.url));
if (/^#pk=[A-F0-9]{16}$/.test(location.hash)) {
  sessionStorage.setItem('pkInvite', location.hash.slice(4));
  history.replaceState(history.state, '', location.pathname);
}
async function openPk() {
  const dialog = document.getElementById('pkDialog');
  const owner = state.account?.id;
  if (!owner || dialog.open) return;
  const { openBattle } = await loadPk();
  if (owner !== state.account?.id || dialog.open) return;
  openBattle(dialog, api, () => state.account?.id === owner, state.account?.local_posters === true);
}
document.getElementById('openPk')?.addEventListener('click', openPk);

const toolbox = installLazyTools({
  loadTools: createRetryableImport(new URL("./tools.js?release=20261221-aeris-v70-accounts", import.meta.url)),
  loadWorkflows: createRetryableImport(new URL("./workflows.js?release=20261221-aeris-v70-accounts", import.meta.url)),
  onReady: () => renderDashboard(),
});

const loadFinanceModule = createRetryableImport(new URL("./js/finance/app.js?release=20261221-aeris-v70-accounts", import.meta.url));
const loadCandidateModule = createRetryableImport(new URL("./js/finance/candidates.js?release=20261221-aeris-v70-accounts", import.meta.url));
const loadTransferModule = createRetryableImport(new URL("./js/transfer/app.js?release=20261221-aeris-v70-accounts", import.meta.url));
const loadClipboardModule = createRetryableImport(new URL("./js/clipboard/app.js?release=20261221-aeris-v70-accounts", import.meta.url));
const loadKnowledgeModule = createRetryableImport(new URL("./js/knowledge/app.js?release=20261221-aeris-v70-accounts", import.meta.url));
const loadCurriculumModule = createRetryableImport(new URL("./js/curriculum/app.js?release=20261221-aeris-v70-accounts", import.meta.url));
const loadProfileModule = createRetryableImport(new URL("./js/profile/app.js?release=20261221-aeris-v70-accounts", import.meta.url));

financeController = createLazyController({
  methods: ["syncNow", "verifyTransaction", "render", "setSubView"],
  summary: () => ({ available: false, balance_minor: 0, pending: 0 }),
  onReady: () => renderDashboard(),
  load: async () => (await loadFinanceModule()).createFinanceController({
  api,
  apiGet,
  storage: localStorage,
  account: () => state.account,
  hasEntitlement: (code, account) => hasAccountEntitlement(code, account),
  isSuperAdmin: (account) => isSuperAdmin(account),
  openRecharge: (goal) => {
    return showMembership(true, { goal, returnTo: '/finance' });
  },
  navigate: (path) => {
    if (path === "/select") showModulePicker(true);
    else pushRoute(path);
  },
  appVersion: APP_VERSION,
  onSummaryChanged: () => renderDashboard(),
  openDialog: openModal,
  closeDialog: (id) => closeModal(id, true),
  }),
});

window.addEventListener("aeris:finance-data-restored", () => {
  try {
    void financeController?.syncNow?.({ force: true });
    void financeCandidatesController?.reload?.({ force: true });
  } catch (_) {}
});

financeCandidatesController = createLazyController({
  loadForSummary: false,
  methods: ["reload", "handleClick"],
  summary: () => ({ known: false, count: 0 }),
  load: async () => (await loadCandidateModule()).createFinanceCandidatesController({
  api,
  apiGet,
  storage: localStorage,
  account: () => state.account,
  hasEntitlement: (code, account) => hasAccountEntitlement(code, account),
  isSuperAdmin: (account) => isSuperAdmin(account),
  onCandidateChanged: (transactionId) => { void financeController?.verifyTransaction?.(transactionId); },
  }),
});

transferController = createLazyController({
  methods: ["addFiles", "renderQueue"],
  summary: () => ({ count: 0, paused: 0, running: false }),
  onReady: () => { transferController?.accountUpdated?.(); renderDashboard(); },
  load: async () => (await loadTransferModule()).createTransferController({
  onActivity: task => { if (!sessionRestorePending) statusCapsule.report("transfer", task); },
  storage: localStorage,
  account: () => state.account,
  hasEntitlement: (code, account) => hasAccountEntitlement(code, account),
  isSuperAdmin: (account) => isSuperAdmin(account),
  navigate: (path) => {
    if (path === "/select") showModulePicker(true);
    else pushRoute(path);
  },
  appVersion: APP_VERSION,
  }),
});

clipboardController = createLazyController({
  loadForSummary: false,
  methods: ["focusItem", "refresh", "clearAccountCache", "localSearchSnapshot", "onOutboxSynced"],
  summary: () => ({ count: 0 }),
  onReady: () => { clipboardController?.accountUpdated?.(); },
  load: async () => (await loadClipboardModule()).createCloudClipboardController({
    api,
    apiGet,
    getAccount: () => state.account,
    getSession: () => state.session,
    openModal,
    closeModal,
    confirmAction: askConfirmationAsync,
    offlineDrafts: offlineDraftStore,
    offlineOutbox,
    registerBackgroundSync: registerOfflineBackgroundSync,
    navigate: (path) => {
      if (path === "/select") showModulePicker(true);
      else pushRoute(path);
    },
  }),
});

knowledgeController = createLazyController({
  loadForSummary: false,
  methods: ["refresh", "clearAccountCache"],
  summary: () => ({ count: 0 }),
  onReady: () => { knowledgeController?.accountUpdated?.(); },
  load: async () => (await loadKnowledgeModule()).createKnowledgeController({
    loadClipEnvelope,
    onActivity: items => { if (!sessionRestorePending) statusCapsule.report("knowledge", knowledgeActivity(items)); },
    api,
    apiGet,
    getAccount: () => state.account,
    getSession: () => state.session,
    confirmAction: askConfirmationAsync,
    navigate: (path) => {
      if (path === "/select") showModulePicker(true);
      else pushRoute(path);
    },
  }),
});

curriculumController = createLazyController({
  loadForSummary: false,
  methods: ["openCourse", "openLesson", "clearAccountCache"],
  summary: () => ({ count: 0 }),
  onReady: () => { curriculumController?.accountUpdated?.(); },
  load: async () => (await loadCurriculumModule()).createCurriculumController({
    api,
    apiGet,
    getAccount: () => state.account,
    getSession: () => state.session,
    speakText,
    stopSpeech,
    syncLearningNow: async () => {
      await studySync.learningSyncManager?.syncNow?.();
    },
    openWrongBook: async () => {
      pushRoute("/language/japanese");
      enterProject("japanese", false);
      setWrongScope("history");
      await studySync.learningSyncManager?.syncNow?.().catch?.(() => {});
      loadWrongBooks();
      setView("wrongView");
      renderWrongBook({ force: true });
    },
    navigate: (path) => {
      if (path === "/select") showModulePicker(true);
      else pushRoute(path);
    },
  }),
});

profileController = createLazyController({
  loadForSummary: false,
  methods: ["clearAccountCache"],
  summary: () => ({ count: 0 }),
  onReady: () => { profileController?.accountUpdated?.(); },
  load: async () => (await loadProfileModule()).createProfileStudioController({
    api,
    apiGet,
    getAccount: () => state.account,
    getSession: () => state.session,
    confirmAction: askConfirmationAsync,
    openModal,
    closeModal,
    navigate: (path, replace = false) => {
      if (path === "/select") showModulePicker(true);
      else if (path.startsWith("/u/")) void showPublicProfile(path, !replace, routeGeneration);
      else pushRoute(path, replace);
    },
  }),
});

async function loadAdminModules(generation) {
  const session = state.session;
  const [formatters, { createFeatureConsole }, { createAdminConsole }] = await Promise.all([
    loadAdminFormatters(), loadFeatureConsole(), importAdminConsole(),
  ]);
  if (!isRouteGenerationCurrent(generation) || session !== state.session || !isAdmin() || !state.session || sessionRestorePending) return;
  adminFormatters = formatters;
  featureConsole ||= createFeatureConsole({ api, apiGet,
    getAccount: () => state.session ? state.account : null,
    refreshFeatures: () => featureController?.refresh(),
  });
  featureConsole.setAvailable(featureInfrastructureAvailable);
  if (!adminConsole) {
    adminConsole = createAdminConsole(adminHost);
    bindAdminSurface();
  }
}

let policyRetryTimer = null;
function resetPolicyRetry() {
  window.clearTimeout(policyRetryTimer);
  policyRetryTimer = null;
}
function applyInterfacePolicy() {
  // An authenticated account's Task25 decision remains authoritative, including
  // OFF, expired and pending decisions. Public policy applies while unauthenticated.
  const hasAuthenticatedAccount = Boolean(state.session && state.account);
  const decision = state.session && sessionRestorePending ? { status: backendAvailable ? 'pending' : 'error' }
    : state.session && !state.account ? { status: 'pending' } : hasAuthenticatedAccount
    ? featureController?.decision('p07_accessibility') || { status: 'pending' }
    : publicUiPolicyController?.decision() || { status: 'pending' };
  const enabled = setInterfaceEnhancementsEnabled(decision.status === 'enabled');
  document.documentElement.dataset.interfacePolicy = decision.status;
  document.documentElement.dataset.sessionVerification = sessionRestorePending && state.session ? 'pending' : 'ready';
  const policyState = $('interfacePolicyState');
  if (policyState) {
    policyState.hidden = !['pending', 'error'].includes(decision.status);
    $('interfacePolicyMessage').textContent = sessionRestorePending
      ? (decision.status === 'error' ? t('journey.verifyFailed') : t('journey.verifyAgain'))
      : decision.status === 'pending'
      ? t('nav.policy') : t('journey.fallback');
    const retry = $('retryInterfacePolicyBtn');
    // A slow decision remains pending. A manual refresh gets a new controller
    // sequence number, so an older response can never replace its decision.
    if (decision.status !== 'pending' || sessionRestorePending) resetPolicyRetry();
    if (policyRetryTimer === null) {
      retry.hidden = decision.status !== 'error';
      retry.classList.toggle('hidden', retry.hidden);
      if (decision.status === 'pending' && !sessionRestorePending) {
        policyRetryTimer = window.setTimeout(() => {
          retry.hidden = false;
          retry.classList.remove('hidden');
        }, API_GET_TIMEOUT_MS);
      }
    }
  }
  for (const check of [...presentationListeners]) check();
  if (trialViewport && decision.status !== "pending") scheduleOfflineRecoveryRender();
  const loginBtn = $("publicLoginBtn");
  if (loginBtn) {
    loginBtn.textContent = enabled ? (hasAuthenticatedAccount ? t('nav.account') : t('journey.workbench')) : t('recoveryUI.account');
  }
}
// Register before either policy controller can hide the frame. A user gesture
// during recovery always wins over restoring the previous viewport.
window.addEventListener("offline", captureTrialViewport);
window.addEventListener("online", captureTrialViewport);
for (const type of ["pointerdown", "wheel", "keydown", "touchstart"]) {
  window.addEventListener(type, () => { trialViewport = null; }, { capture: true, passive: true });
}
featureController = createFeatureController({ api, apiGet,
  getAccount: () => state.session && !sessionRestorePending ? state.account : null,
  onAvailable: () => featureConsole?.setAvailable(featureInfrastructureAvailable),
  onChange: () => {
    void masteryController?.update();
    void wrongReviewController?.update();
    applyInterfacePolicy();
  },
});
publicUiPolicyController = createPublicUiPolicyController({ apiGet,
  getAccount: () => state.session ? state.account : null,
  hasSession: () => Boolean(state.session),
  document,
  onChange: applyInterfacePolicy,
});
window.AerisFeatures = Object.freeze({ enabled: key => featureController.enabled(key), channel: () => featureController.channel() });
masteryController = createMasteryController({ api, apiGet, features: featureController,
  getAccount: () => state.session ? state.account : null,
  getLanguage: () => state.quizLanguage,
  onChange: () => renderWrongReviewStatus(),
});
wrongReviewController = createWrongReviewController({api,apiGet,features:featureController,
  getContext:()=>({account_id:state.session?String(state.account?.id||''):'',profile:state.profile,language:state.quizLanguage,scope:state.wrongScope,entitlements:state.account?.entitlements||[]}),
  beforeSync:async()=>{if(studySync.learningSyncManager?.state)await studySync.learningSyncManager.syncNow();},
  onChange:()=>renderWrongReviewStatus(),
});

dashboardView = createDashboardView({
  api, apiGet,
  pendingClipboard: async id => (await offlineOutbox.list(id)).filter(row =>
    row.kind === "clipboard_send" && ["queued", "syncing"].includes(row.state) && !row.payload?.is_sensitive).length,
  state: () => sessionRestorePending || !state.session ? {account:null} : state,
  async reconcileMembership(snapshot) {
    // The dashboard can detect changed rights. Only /api/me can update the
    // full account, including revocations, role, service access and navigation.
    const account = state.account;
    if (!account || sessionRestorePending) return;
    const summary = accountMembershipSummary(account);
    const samePlan = !snapshot.membership_summary ||
      ["code","expires_at","permanent"].every(key => summary[key] === snapshot.membership_summary[key]);
    const rights = accountEntitlements(account);
    if (samePlan && rights.size === snapshot.entitlements.length && snapshot.entitlements.every(code => rights.has(code))) return;
    const me = await apiGet("/api/me");
    if (state.account === account && me.account?.id === account.id && !sessionRestorePending) applyAccount(me.account);
  },
  finance: () => financeController,
  transfer: () => transferController, online: () => backendAvailable, ai: () => aiAvailable,
  openTool: id => showTools(`/tools/${encodeURIComponent(id)}`, true),
  openHomeModule: target => {
    if (target === "/messages") return $("notificationInboxMenuBtn")?.click();
    if (target === "/search") return $("homeLauncherSearchBtn")?.click();
    if (target === "/account") return showAccount(true);
    const normalized = String(target || "").replace(/^\/+/, "");
    if (normalized.startsWith("tools/")) return showTools(`/${normalized}`, true);
    if (normalized === "recharge") return showMembership(true);
    return navigateFromSiteNav(normalized === "learning" ? "language" : normalized);
  },
  openModal,
  closeModal,
  learningStatus: () => studySync.learningSyncStatus,
  accountMembershipSummary,
  accountEntitlements,
  entitlementLabel,
  calculateStudyStreak: () => studyData().streak.current,
  dashboardGoal,
  formatLocalDateTime,
  quizLanguageLabel,
  practiceModeLabel,
  formatFinanceMoney,
  loadProjectRuntime,
  renderLatestUpdate,
  renderLearningSyncDashboardStatus,
  isSuperAdmin,
  hasAccountEntitlement,
});

function applyBackendStatus(data) {
  if (navigator.onLine === false) return;
  markBackendReachable(data);
  // A successful status response from an older supported backend may omit
  // Task25 entirely. That is a known unavailable capability, not an endless
  // pending policy. Ordinary API success without this field is not authority.
  if (typeof data.features?.task25_feature_flags !== 'boolean') {
    featureInfrastructureAvailable = false;
    featureController?.setAvailable(false);
    featureConsole?.setAvailable(false);
  }
  aiAvailable = data.ai_ready !== false;
  if (data.model || aiAvailable) $('modelLabel').textContent = data.model || 'Workers AI';
  else setMessageText($('modelLabel'), 'exercise.ruleMode');
  $("statusDot").classList.toggle("online", true);
}

function markBackendReachable(data = {}) {
  if (navigator.onLine === false) return;
  if (typeof data.features?.task25_feature_flags === "boolean") {
    featureInfrastructureAvailable = data.features.task25_feature_flags;
    featureController?.setAvailable(featureInfrastructureAvailable);
    featureConsole?.setAvailable(featureInfrastructureAvailable);
  }
  backendAvailable = true;
  backendFailureMessage = "";
  if (typeof data.ai_ready === "boolean") aiAvailable = data.ai_ready;
  if (data.model && $("modelLabel")) $("modelLabel").textContent = data.model;
  $("statusDot")?.classList.toggle("online", backendAvailable);
}

async function requestBackendStatus() {
  let lastError = new Error(t('connection.network'));
  for (const baseDelay of STATUS_RETRY_BASE_DELAYS_MS) {
    if (navigator.onLine === false) break;
    const delay = retryDelayWithJitter(baseDelay);
    if (delay) await waitForDelay(delay);
    try {
      const response = await fetchWithTimeout("/api/status", { cache: "no-store" }, STATUS_TIMEOUT_MS);
      const data = await response.json().catch(() => ({}));
      if (response.ok && data.ok) return data;
      const error = new Error(responseMessage(data,'/api/status') || t('journey.http',{a:String(response.status)}));
      error.status = response.status;
      error.code = data.code || "status_unavailable";
      lastError = error;
      if (data.code === "local_api_not_configured" || (response.status >= 400 && response.status < 500 && response.status !== 429)) {
        break;
      }
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

function checkBackendStatus() {
  if (!backendStatusPromise) {
    backendStatusPromise = requestBackendStatus().finally(() => {
      backendStatusPromise = null;
    });
  }
  return backendStatusPromise;
}

async function ensureBackendConnection() {
  if (backendAvailable) return true;
  try {
    applyBackendStatus(await checkBackendStatus());
    return true;
  } catch (error) {
    backendAvailable = false;
    aiAvailable = false;
    backendFailureMessage = backendErrorMessage(error);
    setMessageText($('modelLabel'), 'exercise.offlineMode');
    $("statusDot").classList.remove("online");
    return false;
  }
}

const practice = createPractice({
  localStorage, QUESTION_TRANSITION_MS, JAPANESE_READING_CACHE_KEY,
  JAPANESE_WRITTEN_FORM_CACHE_KEY, vocabularyLevelName, SKIPPED_ANSWER,
  removeLanguageFromWrongBook, state, learningSyncRecordId, saveWrongBooks, saveState,
  activeWrongBook, applyAccount, accountWordLimit, refreshWorkspaceShell, studyData, openModal,
  closeModal, openMembershipModal, askConfirmation, saveCurrentWordDraft, saveProjectRuntime,
  removeProjectRuntime, showAuth, saveAiSuggestionSettings, ensureQuizLanguage,
  unlockAchievement, showAchievementToast, renderAchievements, recordStudyRound,
  renderStudyDashboard, api, ensureBackendConnection,
  get backendAvailable() { return backendAvailable; },
  get aiAvailable() { return aiAvailable; },
  get currentProject() { return currentProject; },
  get masteryController() { return masteryController; },
  get wrongReviewController() { return wrongReviewController; },
  get lastLimitPromptKey() { return lastLimitPromptKey; },
  set lastLimitPromptKey(value) { lastLimitPromptKey = value; },
  get backendFailureMessage() { return backendFailureMessage; },
  get showWrongActionMessage() { return showWrongActionMessage; },
  get renderWrongBook() { return renderWrongBook; },
  get startWrongReview() { return startWrongReview; },
});
const {
  showSetupStatus, setView, updateStats, updateQuestionControls, setAnswerLocked,
  setNextNowEnabled, clearNextTimer, hideResultPanel, resumeQuestionTransition, isDictationMode,
  speakCurrentWord, rememberJapaneseVocabularyData, japaneseReadingFor, japaneseWrittenFormFor,
  formatJapaneseDictationAnswer, reviewEntryForWord, hasUsableMeaning, localReviewResult,
  parseWordText, parseWords, cancelVocabularySearch, scheduleVocabularySearch,
  generateAiVocabulary, shuffle, startQuiz, studyLanguageName, exerciseModeName, quizPercent,
  displayQuestionLabels, showWord, saveReviewEvent, renderQuestionFeedback,
  displayFeedbackLabels, clearAnswerValidation, nextWord, displayRoundSummary, retryLastRound,
  requestMeaningJudgement, skipWord, submitAnswer,
} = practice;
function installLocalTestBindings() {
  const isLoopback = ["127.0.0.1", "localhost", "::1"].includes(location.hostname);
  if (!isLoopback || globalThis.__WYJ_TEST_MODE__ !== true) return;

  const values = {
    APP_VERSION: () => APP_VERSION,
    QUESTION_TRANSITION_MS: () => QUESTION_TRANSITION_MS,
    activeWrongRejudgeKey: () => review.activeWrongRejudgeKey,
    adminFeedback: () => adminConsole?.adminFeedback || [],
    backendAvailable: () => backendAvailable,
    currentPaymentOrder: () => checkout.currentPaymentOrder,
    currentProject: () => currentProject,
    financeController: () => financeController,
    learningSyncManager: () => studySync.learningSyncManager,
    learningSyncStatus: () => studySync.learningSyncStatus,
    learningSyncWrongRenderPending: () => studySync.learningSyncWrongRenderPending,
    paymentQrObjectUrl: () => checkout.paymentQrObjectUrl,
    pendingScreen: () => pendingScreen,
    selectedMembershipGoal: () => checkout.selectedMembershipGoal,
    selectedPaymentMethod: () => checkout.selectedPaymentMethod,
    state: () => state,
    transferController: () => transferController,
    clipboardController: () => clipboardController,
  };
  const functions = {
    openModal,
    closeModal,
    activeWrongBook,
    formatJapaneseDictationAnswer,
    japaneseReadingFor,
    japaneseWrittenFormFor,
    queueStudyGoalForSync,
    rememberJapaneseVocabularyData,
    renderDashboard,
    renderWrongBook,
    shuffle,
    studyGoalKey,
    wrongRejudgeLogKey,
  };

  Object.entries(values).forEach(([name, read]) => {
    Object.defineProperty(globalThis, name, { configurable: true, get: read });
  });
  Object.entries(functions).forEach(([name, value]) => {
    Object.defineProperty(globalThis, name, { configurable: true, value });
  });
}

const review = createReview({
  MAX_WORD_IMPORT_BYTES, MAX_WORD_INPUT_CHARS, WRONG_BOOK_EXPORT_TYPE, WRONG_BOOK_EXPORT_VERSION,
  removeLanguageFromWrongBook, state, queueStudyRecordsForSync, saveStudyRecords,
  appendWrongRejudgeLog, saveWrongBooks, saveState, activeWrongBook, hasLocalReviewData,
  offlineRecoveryOwner, offlineDraftStore, studyData, reviewSummary, renderDashboard,
  showRejudgeResultModal, askConfirmation, saveCurrentWordDraft, saveProjectRuntime,
  unassignedLegacyRuntime, showCurriculum, updateLanguageUi, unlockAchievement, api,
  showSetupStatus, updateStats, rememberJapaneseVocabularyData, hasUsableMeaning,
  localReviewResult, parseWordText, parseWords, shuffle, startQuiz, studyLanguageName,
  exerciseModeName, quizPercent, saveReviewEvent, requestMeaningJudgement,
  get backendAvailable() { return backendAvailable; },
  get masteryController() { return masteryController; },
  get wrongReviewController() { return wrongReviewController; },
  get studyCache() { return studyCache; },
  set studyCache(value) { studyCache = value; },
  get routeGeneration() { return routeGeneration; },
  set routeGeneration(value) { routeGeneration = value; },
  get learningSyncWrongRenderPending() { return studySync.learningSyncWrongRenderPending; },
  set learningSyncWrongRenderPending(value) { studySync.learningSyncWrongRenderPending = value; },
});
const {
  setWrongScope, showWrongActionMessage, renderWrongBook, renderWrongReviewStatus,
  startWrongReview, exportWrongBook, exportWrongData, importWrongData, downloadText, exportWords,
  confirmClearWords, confirmClearWrongBook, importWords,
} = review;
function discardActiveRound() {
  if (!state.roundActive) return;
  if (practice.judgeController) practice.judgeController.abort();
  clearNextTimer();
  hideResultPanel();
  setNextNowEnabled(false);
  removeProjectRuntime();
  state.words = [];
  state.index = 0;
  state.score = 0;
  state.roundSkipped = 0;
  state.quizSession = "";
  state.lastRound = null;
  state.mode = "normal";
  state.roundActive = false;
  state.answerLocked = false;
  state.pendingAdvance = null;
  state.roundStartedAt = 0;
  state.roundId = "";
  updateQuestionControls();
  setView("setupView");
}

function changeProfile(value, options = {}) {
  const nextProfile = sanitizeProfile(value);
  if (state.roundActive && nextProfile !== state.profile && !options.abandonActive) {
    $("profileInput").value = state.profile;
    askConfirmation(t('journey.profile',{a:nextProfile}), () => {
      changeProfile(nextProfile, { abandonActive: true });
    });
    return;
  }
  saveCurrentWordDraft();
  saveWrongBooks();
  saveAchievements();
  saveStudyRecords();
  if (options.abandonActive) discardActiveRound();
  state.profile = nextProfile;
  void wrongReviewController?.update();
  $("profileInput").value = state.profile;
  loadWrongBooks();
  loadAchievements();
  loadStudyRecords();
  loadCurrentWordDraft();
  saveState();
  updateStats();
  if ($("wrongView").classList.contains("active")) renderWrongBook({ force: true });
  if ($("achievementsView").classList.contains("active")) renderAchievements();
  if ($("studyView").classList.contains("active")) renderStudyDashboard();
}

function showAuthTransition(message = t('auth.checking')) {
  document.documentElement.dataset.workspaceMount = 'pending';
  document.getElementById('authTransitionScreen')?.remove();
  const overlay = document.createElement("div");
    overlay.id = "authTransitionScreen";
    overlay.className = "entry-screen auth-transition-overlay";
    overlay.setAttribute("role", "status");
    overlay.setAttribute("aria-label", message);
    overlay.setAttribute("aria-hidden", "false");
    overlay.innerHTML = '<div class="entry-content">' +
      '<img class="entry-logo" src="/icon-192.png?release=20261221-aeris-v70-accounts" width="76" height="76" alt="" />' +
      '<strong>Aeris</strong>' +
      '<span class="entry-progress" aria-hidden="true"></span>' +
      '</div>';
    document.body.appendChild(overlay);
  document.body.classList.add('auth-transition-active');
  syncShellInteractivity();
  return { overlay, sequence: ++authTransitionSequence };
}

function finishAuthTransition(transition, owner) {
  if (!transition) return;
  transition.overlay.remove();
  if (transition.sequence !== authTransitionSequence) return;
  document.body.classList.remove('auth-transition-active');
  const { hasBlockingModal } = syncShellInteractivity();
  if (state.session === owner && !hasBlockingModal) {
    const target = !$('sessionRecovery').classList.contains('hidden') ? $('retrySessionRecoveryBtn') : $('pageContent');
    if (target) { if (!target.matches('button')) target.setAttribute('tabindex', '-1'); target.focus({ preventScroll: true }); }
    window.setTimeout(showNextSiteMessage, 0);
  }
}

async function login(event) {
  event.preventDefault();
  $("loginError").textContent = "";
  const button = $("loginSubmitBtn");
  if (button.disabled) return;
  button.disabled = true;
  button.setAttribute("aria-busy", "true");
  button.textContent = t('auth.signingIn');
  let transition = null;
  let owner = state.session;
  try {
    if (!backendAvailable) {
      $("loginError").textContent = t('auth.reconnecting');
      if (!(await ensureBackendConnection())) throw new Error(backendFailureMessage);
    }
    let data = await api("/api/login", {
      username: $("usernameInput").value.trim(),
      secret: $("secretInput").value,
    });
    $('secretInput').value='';
    data = await task27Ui.completeLogin(data);
    if (state.session !== owner) {
      const error = new Error(t('journey.accountChanged')); error.code = 'account_changed'; throw error;
    }
    transition = showAuthTransition(t('auth.checking'));
    const destination = loginDestination;
    resetWorkspaceVisits();
    state.session = data.session;
    owner = state.session;
    sessionRestorePending = false;
    const persisted = persistAccountSession(state.session);
    applyAccount(data.account);
    $("secretInput").value = "";
    clearSavedWordDrafts(data.account);
    pendingScreen = "workspace";
    pendingAuthMessage = "";
    if (data.model) $('modelLabel').textContent = data.model;
    else setMessageText($('modelLabel'), 'exercise.cloud');
    const prepared = (async () => {
      await waitForCurrentPresentation(owner, true);
      const landing = workspaceDestination(workspaces.preference());
      pushRoute(destination || workspaceHref(landing), true);
      await mountVerifiedCurrentRoute(owner, true);
      updateStats();
    })();
    await completeStartupSplash({ screen: transition.overlay, whenReady: () => prepared,
      minimumVisibleMs: 0, reducedMotion: prefersReducedMotion(window), setTimer: window.setTimeout.bind(window),
      reveal: ({ reason }) => { if (reason !== 'ready' && state.session === owner) showStartupRecovery(reason); } });
    if (!persisted) {
      window.setTimeout(() => alert(
        t('journey.localLogin'),
      ), 0);
    }
  } catch (error) {
    if (error.code !== 'account_changed' && state.session === owner) {
      const key = userErrorKey(error.code, '/api/login');
      if (key) setMessageText($('loginError'), key);
      else $('loginError').textContent = error.message;
    }
  } finally {
    finishAuthTransition(transition, owner);
    button.disabled = false;
    button.removeAttribute("aria-busy");
    button.textContent = t('nav.login');
  }
}

async function performBackendRefresh() {
  let owner = state.session;
  const wasDisconnected = !backendAvailable;
  try {
    if (!owner && !isThewyjAndroidApp()) {
      const durable = await restoreDurableAccountSession();
      if (owner !== state.session) return;
      if (durable) {
        owner = durable;
        state.session = durable;
        sessionRestorePending = true;
        publicUiPolicyController?.updateAccount();
      }
    }
    const statusPromise = checkBackendStatus();
    const healthPromise = owner
      ? fetchWithTimeout(
        "/api/health",
        {
          method: "POST",
          cache: "no-store",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json", ...accountSessionHeaders(owner) },
          body: "{}",
        },
        STATUS_TIMEOUT_MS,
      )
      : null;
    const [statusSettled, healthSettled] = await Promise.allSettled([
      statusPromise,
      healthPromise || Promise.resolve(null),
    ]);
    if (statusSettled.status !== "fulfilled") throw statusSettled.reason;
    const data = statusSettled.value;
    if (owner !== state.session) return;
    applyBackendStatus(data);
    if (wasDisconnected && backendAvailable && hadNetworkDisconnectToast && document.documentElement.dataset.bootState === "ready") {
      hadNetworkDisconnectToast = false;
      dismissToastByKey("network:connectivity", document);
      showAchievementToast(t('journey.connected'), {
        tone: "info",
        dedupeKey: "network:recovered",
        scoped: false,
      });
    }

    let healthResponse = healthSettled.status === "fulfilled" ? healthSettled.value : null;
    if (!owner && data.features?.task12_cloud_accounts === true && !isThewyjAndroidApp()) {
      const restored = await readCookieAccountSession({ timeoutMs: STATUS_TIMEOUT_MS });
      if (owner !== state.session) return;
      if (restored) {
        owner = restored;
        state.session = restored;
        sessionRestorePending = true;
        persistAccountSession(restored);
        publicUiPolicyController?.updateAccount();
      }
    }
    if (owner) {
      if (!healthResponse) {
        if (healthSettled.status === "rejected") throw healthSettled.reason;
        healthResponse = await fetchWithTimeout(
          "/api/health",
          {
            method: "POST",
            cache: "no-store",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json", ...accountSessionHeaders(owner) },
            body: "{}",
          },
          STATUS_TIMEOUT_MS,
        );
      }
      const health = await healthResponse.json().catch(() => ({}));
      // A refresh started by another identity must never replace or expire the
      // account now active in this tab, even when its response arrives last.
      if (owner !== state.session) return;
      if (!healthResponse.ok) {
        if (isCanonicalSessionFailure(health)) {
          if (requestNativeSessionRefresh(health.code)) {
            backendFailureMessage = "";
            pendingScreen = "workspace";
            pendingAuthMessage = t('journey.refresh');
          } else {
            clearSession();
            pendingScreen = "auth";
            pendingAuthMessage = health.error || t('connection.expired');
            showAuth(pendingAuthMessage, { path: "/login", replace: true });
          }
        } else {
          backendAvailable = false;
          backendFailureMessage = health.error || t('journey.unavailable');
          pendingScreen = state.session && state.account ? "workspace" : "auth";
          pendingAuthMessage = state.session && state.account ? "" : backendFailureMessage;
        }
      } else {
        const restoring = sessionRestorePending;
        sessionRestorePending = false;
        applyAccount(health.account);
        aiAvailable = health.ai_ready !== false;
        if (health.model || data.model || aiAvailable) $('modelLabel').textContent = health.model || data.model || 'Workers AI';
        else setMessageText($('modelLabel'), 'exercise.ruleMode');
        $("statusDot").classList.toggle("online", true);
        pendingScreen = "workspace";
        pendingAuthMessage = "";
        backendFailureMessage = "";
        if (restoring && startupMounted) void mountVerifiedCurrentRoute(owner, true).catch(() => {});
        scheduleOfflineRecoveryFlush(120, "backend_healthy");
      }
    } else {
      pendingScreen = "auth";
      pendingAuthMessage = "";
    }
  } catch (error) {
    if (owner !== state.session) return;
    backendAvailable = false;
    aiAvailable = false;
    backendFailureMessage = backendErrorMessage(error);
    pendingScreen = state.session && state.account ? "workspace" : "auth";
    pendingAuthMessage = state.session && state.account ? "" : backendFailureMessage;
    setMessageText($('modelLabel'), 'exercise.offlineMode');
    $("statusDot").classList.remove("online");
  }
  if (sessionRestorePending) {
    showSessionRecovery(pendingAuthMessage || backendFailureMessage || t('journey.verifyAgain'), { isError: !backendAvailable });
    applyInterfacePolicy();
  }
  applyPendingScreen();
  renderDashboard();
}

function refreshBackendState() {
  if (!backendRefreshPromise) {
    const owner = state.session;
    backendRefreshPromise = performBackendRefresh().finally(() => {
      backendRefreshPromise = null;
      // A storage/native session change may have joined the old in-flight
      // refresh. Validate its own identity as soon as that request completes.
      if (owner !== state.session && state.session) scheduleBackendRecovery(0);
    });
  }
  return backendRefreshPromise;
}

function markBackendDisconnected(message = t('journey.disconnected')) {
  window.clearTimeout(backendRecoveryTimer);
  backendRecoveryTimer = null;
  backendAvailable = false;
  aiAvailable = false;
  backendFailureMessage = message;
  if ($("modelLabel")) setMessageText($('modelLabel'), 'exercise.offlineMode');
  $("statusDot")?.classList.remove("online");
  renderDashboard();
  scheduleOfflineRecoveryRender();
  if (document.documentElement.dataset.bootState === "ready" && document.documentElement.dataset.p07Ui === "enabled") {
    hadNetworkDisconnectToast = true;
    showAchievementToast(t('journey.readonly'), {
      tone: "warning",
      dedupeKey: "network:connectivity",
      scoped: false,
    });
  }
}

function scheduleBackendRecovery(baseDelayMs = 250) {
  if (navigator.onLine === false) return;
  window.clearTimeout(backendRecoveryTimer);
  backendRecoveryTimer = window.setTimeout(() => {
    backendRecoveryTimer = null;
    refreshBackendState();
  }, retryDelayWithJitter(baseDelayMs));
}

function closeAccountMenu() {
  closeAccountPopover({ immediate: true });
  const menu = $("accountMenu");
  if (menu?.open) menu.open = false;
}

function dismissTopOverlay() {
  const pk = document.getElementById("pkDialog");
  if (pk?.open) {
    if (pk.querySelector(".ds-select-popover[data-open=true]")) {
      closeActiveSelectPopover({ restoreFocus: true, immediate: true });
    } else pk.close();
    return true;
  }
  if (toolbox?.backRoom?.()) return true;
  const modal = [...document.querySelectorAll(".modal-layer:not(.hidden)")].at(-1);
  if (modal) {
    if (modal.hasAttribute("data-confirm-only")) modal.querySelector("button")?.focus({ preventScroll: true });
    else if (modal.id === "siteMessageModal") void dismissActiveSiteMessage();
    else {
      if (modal.id === "confirmModal") confirmAction = null;
      closeModal(modal.id, true);
    }
    return true;
  }
  if ($("accountMenu")?.open) { closeAccountMenu(); return true; }
  const navigation = $("siteNavToggle");
  if (navigation?.getAttribute("aria-expanded") === "true") { navigation.click(); return true; }
  if (location.pathname === "/account" || ($("accountModal") && !$("accountModal").classList.contains("hidden"))) {
    closeModal("accountModal", true);
    return true;
  }
  if (location.pathname === "/recharge" || ($("membershipModal") && !$("membershipModal").classList.contains("hidden"))) {
    closeModal("membershipModal", true);
    return true;
  }
  return false;
}

function installNativeNavigation() {
  // The Android WebView always installs this bridge. `?native-navigation=1`
  // exposes the exact same same-origin route entry point to the browser
  // regression matrix; it grants no extra capability (the page can already
  // push routes) and does not change session handling.
  const nativeBridgeRequested = isThewyjAndroidApp()
    || new URLSearchParams(location.search).has("native-navigation");
  if (!nativeBridgeRequested) return;
  const navigation = createNativeNavigation({
    origin: location.origin,
    pushRoute,
    renderRoute: routeCurrent,
    beforeNavigate: () => {
      dashboardView?.hide();
      closeAccountMenu();
      for (const modal of document.querySelectorAll(".modal-layer:not(.hidden)")) {
        // A native tab cannot acknowledge a message or a confirm-only result.
        if (modal.id === "siteMessageModal" || modal.hasAttribute("data-confirm-only")) continue;
        if (modal.id === "confirmModal") confirmAction = null;
        closeModal(modal.id, true);
      }
    },
    onError: () => showAchievementToast(t('journey.pageError'), {tone:'error'}),
  });
  window.WYJAndroidNavigation = Object.freeze({ navigate: navigation.navigate, back: dismissTopOverlay });
  const pending = window.__wyjPendingNavigation;
  delete window.__wyjPendingNavigation;
  if (pending) void navigation.navigate(pending);
}

// The native Compose shell follows the web theme so 我的 / 通知 / 权限中心 /
// 文件传输 / 底部导航 / 对话框 switch together with the WebView pages.
// Mobile information architecture: secondary panels start collapsed on a phone
// and stay open on desktop. A manual toggle always wins.
function setupResponsiveDisclosures() {
  const nodes = Array.from(document.querySelectorAll("details[data-responsive-collapse]"));
  if (!nodes.length) return;
  const desktop = window.matchMedia?.("(min-width: 900px)");
  let syncing = false;
  const sync = () => {
    const wantOpen = Boolean(desktop?.matches);
    syncing = true;
    nodes.forEach((node) => {
      if (node.dataset.userToggled === "1") return;
      node.open = wantOpen;
    });
    syncing = false;
  };
  nodes.forEach((node) => {
    node.addEventListener("toggle", () => {
      if (syncing) return;
      node.dataset.userToggled = "1";
    });
  });
  desktop?.addEventListener?.("change", () => {
    // Only apply default breakpoint state to disclosures the user hasn't manually toggled.
    sync();
  });
  sync();
}

function installNativeThemeBridge() {
  if (!isThewyjAndroidApp()) return;
  const pushTheme = (resolved) => {
    if (window.__wyjNativeTheme === resolved) return;
    window.__wyjNativeTheme = resolved;
    queueNativeBridgeNavigation(`thewyj://theme/${resolved}`);
  };
  document.addEventListener("wyj:theme-changed", (event) => {
    pushTheme(event?.detail?.resolved === "dark" ? "dark" : "light");
  });
  // The initial theme is *read* by the native shell after the page loads
  // (ThewyjWebView.onPageFinished) instead of being pushed from here: a
  // navigation during boot would race the first paint and the route renderer.
}

async function navigateFromSiteNav(destination) {
  if (destination === "transfer") {
    await showTransfer(true);
    return;
  }
  if (destination === "clipboard") {
    await showClipboard(true);
    return;
  }
  if (destination === "knowledge") {
    await showKnowledge(true);
    return;
  }
  if (destination === "curriculum") {
    await showCurriculum(true);
    return;
  }
  if (destination === "profile") {
    await showProfileStudio(true);
    return;
  }
  closeAccountMenu();
  closeActiveSelectPopover({ restoreFocus: false, immediate: true });
  if (destination === "home") {
    if (state.session && state.account) showModulePicker(true);
    else showPublicHome(true);
    return;
  }
  if (destination === "changelog") {
    showChangelog(true);
    return;
  }
  if (destination === "download") {
    showDownload(true);
    return;
  }
  if (destination === "status") {
    showStatus(true);
    return;
  }
  if (destination === "language") {
    if (state.session && state.account) showProjectPicker(true);
    else showTrial(true, "quiz");
    return;
  }
  if (destination === "trial") {
    showTrial(true, "quiz");
    return;
  }
  if (destination === "tools") {
    if (state.session && state.account) await showTools("/tools", true);
    else showTrial(true, "text");
    return;
  }
  if (destination === "finance") {
    if (state.session && state.account) await showFinance(true);
    else showAuth(t('journey.finance'), { path: "/login" });
  }
}

/**
 * Task 24.2: every runtime capability the app really uses is checked once at
 * startup. Missing pieces are explained to the user instead of failing later as
 * `undefined is not a function`. Optional gaps (clipboard, service worker) stay
 * silent because the app has a fallback for them.
 */
function auditRuntimeCapabilities() {
  try {
    const problems = capabilityProblems(detectCapabilities(window));
    if (!problems.length) return;
    problems.slice(0, 2).forEach((message, index) => {
      window.setTimeout(() => showAchievementToast(message), 600 * (index + 1));
    });
  } catch (_) {
    // The audit itself must never block startup.
  }
}

const languagePreference = installLanguage({
  canSync: () => task27Ui.isSupported(),
  initialLanguage: pathLanguage(location.pathname),
  hosts: [$('navLanguage'), $('sidebarLanguage'), $('accountLanguage')], api: accountApi, apiGet: accountApiGet,
});
document.addEventListener('aeris-language-change', () => {
  syncDocumentSeoMeta();
  developerPortalController?.render?.();
  unifiedSearchController?.invalidateCache?.();
  if (studySync.learningSyncManager?.state) studySync.learningSyncManager.refreshStatusText?.();
  if (siteMessages.activeSiteMessage) displaySiteMessage(siteMessages.activeSiteMessage);
  void renderOfflineRecoveryUI();
  const latest = latestChangelog();
  if (latest) {
    $('versionNoticeTitle').textContent = t('news.current',{version:latest.version});
    $('versionNoticeMessage').textContent = changelogHeadline(releaseNotes(latest).title).replace(/^Aeris V[\d.]+ — /i, "");
  }
  if (location.pathname === '/changelog') {
    $('changelogTitle').textContent=t('home.recent');
    renderChangelog();
    productFeedback.refreshProductLabels?.();
  }
  if (location.pathname === '/recharge') {
    for(const choice of document.querySelectorAll('.gpt-payment-method-card input[name="paymentMethod"]')){
      const label=choice.parentElement.querySelector('.gpt-payment-method-title');
      if (label) label.textContent=paymentMethodLabel(choice.value);
    }
    updateMembershipPurchaseSummary();
    renderSelectedCheckoutPlanCard();
    renderCheckoutVariants();
    renderMembershipOrderHistory();
    if (checkout.currentPaymentOrder) {
      const method = paymentMethodLabel(checkout.currentPaymentOrder.payment_method);
      $('paymentMethod').textContent=method;
      $('paymentQrLabel').textContent=t('checkout.use',{method});
      if (checkout.currentPaymentOrder.trial_language) $('paymentLanguage').textContent = studyLanguageName(checkout.currentPaymentOrder.trial_language);
      $('membershipReviewBadge').textContent=paymentStatusLabel(checkout.currentPaymentOrder.status);
      $('membershipReviewHeading').textContent=checkout.currentPaymentOrder.status==='processing'?t('checkout.adminChecking'):t('billing.submitted');
      $('paymentOrderExpiry').textContent=checkout.currentPaymentOrder.expires_at
        ? formatLocalDateTime(checkout.currentPaymentOrder.expires_at,t('checkout.valid')) + (checkout.currentPaymentOrder.status==='expired'?t('checkout.expired'):'')
        : t('checkout.deadline');
      $('paymentStatus').textContent=paymentStatusLabel(checkout.currentPaymentOrder.status);
      renderPaymentOrderTimeline(checkout.currentPaymentOrder);
    }
    renderMembershipCurrentSummary();
  }
  const account = state.session && !sessionRestorePending ? state.account : null;
  renderSidebarPlan(account);
  if (account && !$('accountModal').classList.contains('hidden')) renderAccountDetails();
  renderWorkspaceNavigation(account, baseRoutePath());
  refreshWorkspaceShell();
  renderHomeSessionUi(account);
  if (checkout.membershipPlans.length && !$("guestHomeLauncher").hidden) renderPublicPlanCatalog(document,checkout.membershipPlans);
  if (location.pathname === "/recharge" && checkout.membershipViewState === MEMBERSHIP_VIEWS.PLANS && checkout.membershipPlans.length) renderMembershipPlans();
  dashboardView?.render({localeOnly:true});
  $('loginSubmitBtn').textContent = t($('loginSubmitBtn').disabled ? 'auth.signingIn' : 'nav.login');
  $('registerSubmitBtn').textContent = t($('registerSubmitBtn').disabled ? 'auth.creating' : 'auth.create');
  if (state.quizLanguage) {
    $('quizLanguageLabel').textContent=studyLanguageName(state.quizLanguage);
    $('practiceModeLabel').textContent=exerciseModeName(state.practiceMode);
    renderWrongReviewStatus();
  }
  if (state.roundActive) {
    const word=state.words[state.index] || '-';
    displayQuestionLabels(word, reviewEntryForWord(word), isDictationMode(), $('wordReading').textContent);
    if(state.pendingAdvance?.feedback) displayFeedbackLabels(state.pendingAdvance.feedback);
  }
  if (state.lastRound && !$('roundSummaryModal').classList.contains('hidden')) displayRoundSummary(state.lastRound);
  if ($('wrongList').getClientRects().length) renderWrongBook();
  if ($('studyView').classList.contains('active')) renderStudyDashboard(true);
  if ($('achievementsView').classList.contains('active')) renderAchievements(true);
  const quiz = trialState.quiz;
  if (quiz) {
    $('trialQuizScore').textContent = t('trial.score', {count:quiz.correct});
    $('trialQuizInstruction').textContent = t(quiz.language === 'japanese' ? 'trial.japanese' : 'trial.english');
    $('trialQuizNextBtn').textContent = t(quiz.index + 1 >= quiz.questions.length ? 'trial.result' : 'trial.next');
  }
  if (!$('trialPage').classList.contains('hidden')) updateTrialTextStats();
  updateAuthHeading($('showRegisterBtn')?.getAttribute('aria-selected') === 'true');
});

async function boot() {
  // Use cached copy immediately. Only a verified account may sync its preference.
  languagePreference.account(state.session && state.account?.id || '', { deferSync: sessionRestorePending });
  if (typeof history !== "undefined" && "scrollRestoration" in history) {
    try { history.scrollRestoration = "manual"; } catch (_) {}
  }
  document.documentElement.dataset.bootState='initializing';
  document.documentElement.dataset.workspaceMount = 'pending';
  initDesignSystem();
  for (const link of document.querySelectorAll(".workspace-choice a, .workspace-swap")) {
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.button) return;
      event.preventDefault();
      void enterWorkspace(link.dataset.enterWorkspace);
    });
  }
  for (const option of document.querySelectorAll("input[name=workspaceDefault]")) {
    option.addEventListener("change", () => workspaces.setPreference(option.value));
  }
  $('routeAssetRetry').addEventListener('click', () => void routeCurrent());
  if (typeof MutationObserver === "function") {
    const toolTitleEl = $("toolWorkbenchTitle");
    if (toolTitleEl) {
      new MutationObserver(() => refreshWorkspaceShell()).observe(toolTitleEl, {
        childList: true,
        characterData: true,
        subtree: true,
      });
    }
    const adminTabsEl = document.querySelector(".admin-tabs");
    if (adminTabsEl) {
      new MutationObserver(() => refreshWorkspaceShell()).observe(adminTabsEl, {
        attributes: true,
        subtree: true,
        attributeFilter: ["class"],
      });
    }
  }
  applyInterfacePolicy();
  if (!state.session) void publicUiPolicyController?.refresh();
  $('retryInterfacePolicyBtn').addEventListener('click', () => {
    resetPolicyRetry();
    if (state.session && sessionRestorePending) void refreshBackendState();
    else if (state.session && state.account) void featureController.refresh();
    else if (state.session) void refreshBackendState();
    else void publicUiPolicyController.refresh();
  });
  initPublicExperience();
  installLocalTestBindings();
  auditRuntimeCapabilities();
  if (state.account?.id) {
    loadAccountLocalState();
    if (!sessionRestorePending) startLearningDataSync();
  }
  else resetLocalViewState();
  state.quizLanguage = "";

  $("profileInput").value = state.profile;
  $("gradingModeSelect").value = ["strict", "normal", "lenient"].includes(state.gradingMode) ? state.gradingMode : "normal";
  state.gradingMode = $("gradingModeSelect").value;
  state.practiceMode = normalizePracticeMode(state.practiceMode);
  $("practiceModeSelect").value = state.practiceMode;
  updateLanguageUi();
  updatePracticeUi();
  renderChangelog();
  renderAccountUi();
  androidDownloadController = createAndroidDownloadController({
    apiGet,
    onMessage: (message) => {
      if ($("downloadNotice")) $("downloadNotice").textContent = message;
    },
  });

  $("loginForm").addEventListener("submit", login);
  $("registerForm").addEventListener("submit", registerAccount);
  $("registerSecretInput")?.addEventListener("input", syncRegisterConfirmHint);
  $("registerConfirmInput")?.addEventListener("input", syncRegisterConfirmHint);
  $("showLoginBtn").addEventListener("click", () => showAuthMode("login", true));
  $("showRegisterBtn").addEventListener("click", () => showAuthMode("register", true));
  document.querySelectorAll('.auth-tabs [role="tab"]').forEach((tabButton, index, tabs) => {
    tabButton.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const nextIndex = event.key === "Home"
        ? 0
        : event.key === "End"
          ? tabs.length - 1
          : event.key === "ArrowRight"
            ? (index + 1) % tabs.length
            : (index - 1 + tabs.length) % tabs.length;
      const nextTab = tabs[nextIndex];
      if (!nextTab) return;
      showAuthMode(nextTab.id === "showRegisterBtn" ? "register" : "login", true);
      nextTab.focus();
    });
  });
  $("navLoginBtn").addEventListener("click", () => showAuth("", { mode: "login", path: "/login" }));
  $("navRegisterBtn").addEventListener("click", () => showAuth("", { mode: "register", path: "/register" }));
  const siteNavigationDestinations = new Set(["home", "changelog", "download", "status", "language", "curriculum", "profile", "trial", "tools", "finance", "transfer", "clipboard", "knowledge"]);
  document.querySelectorAll("[data-site-nav]:not([data-v3-nav])").forEach((link) => link.addEventListener("click", async (event) => {
    // Let the browser handle modified links, including open in a new tab.
    if (link.matches("a[href]") && (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return;
    const destination = link.dataset.siteNav;
    if (!siteNavigationDestinations.has(destination)) return;
    event.preventDefault();
    // #7: a site-nav switch waits on the destination's data; the pressed link
    // keeps the pending state until the route is rendered.
    await withInteractionFeedback(link, `site-nav-${destination}`, () => navigateFromSiteNav(destination));
  }));
  const assetPrefetcher = createAssetPrefetcher({ doc: document, view: window });
  const prefetchNavTarget = (target) => {
    if (!target || !isTargetSwController() || !state.session || !state.account || sessionRestorePending) return;
    assetPrefetcher.prefetchRoute(target);
  };
  document.querySelectorAll("#v3Sidebar [data-v3-nav]").forEach((link) => {
    const target = link.dataset.v3Nav;
    link.addEventListener("pointerenter", () => prefetchNavTarget(target), { passive: true });
    link.addEventListener("focus", () => prefetchNavTarget(target), { passive: true });
    link.addEventListener("click", async (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.button) return;
      event.preventDefault();
      const fromDrawer = $("v3Sidebar").classList.contains("mobile-drawer-open");
      // Strategy C: explicit sidebar click opens destination in its default initial state.
      if (target === "tools" && $("toolSearchInput")) {
        $("toolSearchInput").value = "";
      }
      if (target === "home" && $("publicPlansSection")) {
        $("publicPlansSection").dataset.plansExpanded = "false";
        const toggleBtn = $("toggleAllPublicPlansBtn");
        if (toggleBtn) { toggleBtn.setAttribute("aria-expanded", "false"); toggleBtn.textContent = t('home.allPlans'); }
      }
      await withInteractionFeedback(link, `v3-nav-${target}`, async () => {
        if (siteNavigationDestinations.has(target)) {
          await navigateFromSiteNav(target);
          return;
        }
        if (target === "workflows") {
          if (state.session && state.account) await showTools("/tools/workflows", true);
          else showAuth(t('journey.workflow'), { mode: "login", path: "/login" });
          return;
        }
        if (target === "recharge") {
          if (state.session && state.account) await showMembership(true);
          else showAuth(t('journey.plans'), { mode: "login", path: "/login" });
          return;
        }
        if (target === "account") {
          if (state.session && state.account) showAccount(true);
          else showAuth("", { mode: "login", path: "/login" });
          return;
        }
        if (target === "admin" && state.session && state.account && isAdmin(state.account)) {
          await showAdminPanel(true);
        }
      });
      if ((fromDrawer || event.detail === 0) && (document.activeElement === document.body || document.activeElement === link)) {
        focusRouteHeading();
      }
    });
  });
  if (window.matchMedia?.("(pointer: coarse)")?.matches || window.innerWidth <= 980) {
    $("v3CmdTrigger")?.setAttribute("data-v3-tooltip", t('journey.search'));
    if ($("commandPaletteHint")) {
      $("commandPaletteHint").textContent = t('search.filter');
    }
  }
  $("publicTrialBtn")?.addEventListener("click", () => showTrial(true, "quiz"));
  // Guest Register opens /register; signed-in button jumps to language practice.
  $("publicRegisterBtn")?.addEventListener("click", () => {
    if (state.session && state.account) void navigateFromSiteNav("language");
    else showAuth("", { mode: "register", path: "/register" });
  });
  const TOOL_ENGLISH_ALIASES = Object.freeze({
    "json-format": "json format prettier beautify parse lint",
    "json-validate": "json validate schema check",
    "text-stats": "word count length characters lines stats",
    "case-convert": "uppercase lowercase camelcase snake title",
    "base64-text": "base64 encode decode",
    "url-codec": "url encode decode component",
    "regex-tester": "regex regexp match pattern",
    "text-diff": "diff compare lines",
    "image-compress": "compress image shrink optimize",
    "image-convert": "convert png jpg webp image",
    "image-resize": "resize crop image width height",
    "password-generator": "password random secret gen",
    "uuid-generator": "uuid guid v4 random",
    "qr-generator": "qr barcode generate",
    "qr-decode": "qr scan decode",
    "temporary-file-share": "temp share file link upload",
    "temporary-text-share": "pastebin snippet share text",
  });
  function readCommandRecents() {
    const accountId = state.account?.id || "guest";
    try {
      const raw = localStorage.getItem(homeWidgetStorageKey(accountId));
      const parsed = raw ? JSON.parse(raw) : null;
      return Array.isArray(parsed?.recentCommands) ? parsed.recentCommands : [];
    } catch (_) {
      return [];
    }
  }
  function recordCommandRecent(cmdId) {
    if (!cmdId) return;
    const accountId = state.account?.id || "guest";
    try {
      const key = homeWidgetStorageKey(accountId);
      const parsed = readHomeRecord(accountId);
      if (hasFutureWorkspaceSchema(parsed)) return;
      const existing = Array.isArray(parsed?.recentCommands) ? parsed.recentCommands : [];
      const next = [cmdId, ...existing.filter((id) => id !== cmdId)].slice(0, 8);
      localStorage.setItem(key, JSON.stringify({ ...parsed, recentCommands: next }));
    } catch (_) {}
  }
  function buildStaticSearchEntries() {
    const authed = Boolean(state.session && state.account);
    const hasTools = Boolean(authed && (isSuperAdmin(state.account) || hasAccountEntitlement("tools_access", state.account)));
    const hasFinance = Boolean(authed && (isSuperAdmin(state.account) || hasAccountEntitlement("finance_access", state.account)));
    const moduleItems = [
      { id: "home", category: "module", label: authed ? t('nav.myHome') : t('search.public'), badge: t('search.module'), hint: "G W", keywords: "home workspace launcher 首页 工作台", run: () => navigateFromSiteNav("home") },
      { id: "language", category: "module", label: authed ? t('nav.learn') : t('search.preview'), badge: t('search.module'), hint: "G L", keywords: "language learn english japanese 英语 日语 学习 词表 错题", run: () => navigateFromSiteNav("language") },
      { id: "trial", category: "module", label: t('nav.trial'), badge: t('search.module'), hint: "/trial", keywords: "trial guest quiz json image 试用 测验", run: () => showTrial(true, "quiz") },
      { id: "tools", category: "module", label: hasTools || !authed ? t('nav.onlineTools') : t('search.tools'), badge: hasTools ? t('search.module') : t('search.permission'), hint: "G T", keywords: "tools json image text 工具箱", run: () => navigateFromSiteNav("tools") },
      { id: "workflows", category: "module", label: hasTools || !authed ? t('nav.automation') : t('search.flows'), badge: hasTools ? t('search.module') : t('search.permission'), hint: "/tools/workflows", keywords: "workflow automation 工作流 自动化 编排", run: () => (authed ? showTools("/tools/workflows", true) : showAuth(t('journey.workflow'), { mode: "login", path: "/login" })) },
      { id: "finance", category: "module", label: hasFinance ? t('nav.finance') : t('search.ledger'), badge: hasFinance ? t('search.module') : t('search.permission'), hint: "G F", keywords: "finance ledger budget 财务 账本 记账", run: () => navigateFromSiteNav("finance") },
      { id: "clipboard", category: "module", label: t('nav.clipboard'), badge: t('search.module'), hint: "/clipboard", keywords: "clipboard sync copy paste 云剪贴板 复制 粘贴 跨设备", run: () => navigateFromSiteNav("clipboard") },
      { id: "transfer", category: "module", label: t('search.transfer'), badge: t('search.module'), hint: "G S", keywords: "transfer share file airdrop 文件 传输 分享", run: () => navigateFromSiteNav("transfer") },
      { id: "download", category: "module", label: t('search.android'), badge: t('search.resource'), hint: "/download", keywords: "download android apk 下载 安卓", run: () => navigateFromSiteNav("download") },
      { id:"roadmap", category:"module", label:t('news.roadmap'), badge:t('search.resource'), hint:t('search.plan'), keywords:"roadmap 计划 发布", run:()=>location.assign("/changelog?view=roadmap") },
      { id: "changelog", category: "module", label: t('search.changes'), badge: t('search.resource'), hint: "/changelog", keywords: "changelog updates release 版本 更新日志", run: () => navigateFromSiteNav("changelog") },
      { id: "status", category: "module", label: t('search.status'), badge: t('search.resource'), hint: "/status", keywords: "status health observability 状态 监控 健康", run: () => navigateFromSiteNav("status") },
    ];
    const actionItems = authed
      ? [
          { id: "inbox", category: "action", label: t('nav.inbox'), badge: t('search.action'), hint: "G I", keywords: "inbox notifications message 通知 收件箱", run: () => $("notificationInboxMenuBtn")?.click() },
          { id: "security", category: "action", label: t('search.security'), badge: t('search.action'), hint: "Security", keywords: "security 2fa passkey email 安全 双重验证", run: () => $("securityCenterMenuBtn")?.click() },
          { id: "account", category: "action", label: t('search.account'), badge: t('search.action'), hint: "G A", keywords: "account profile settings sync 账户 设置 同步", run: () => $("accountBtn")?.click() },
          { id: "membership", category: "action", label: t('search.membership'), badge: t('search.action'), hint: "G M", keywords: "membership recharge plan vip 会员 充值 套餐", run: () => $("membershipBtn")?.click() },
          { id:"my-feedback", category:"action", label:t('search.mine'), badge:t('search.action'), hint:t('search.history'), keywords:"回复 反馈", run:()=>{ void openFeedbackModal(); showFeedbackView("feedbackMineView"); } },
          { id: "feedback", category: "action", label: t('nav.feedback'), badge: t('search.action'), hint: "Feedback", keywords: "feedback vote bug 反馈 投票", run: () => $("feedbackBtn")?.click() },
        ]
      : [
          { id: "login", category: "action", label: t('search.login'), badge: t('search.action'), hint: "/login", keywords: "login sign in 登录", run: () => showAuth("", { mode: "login", path: "/login" }) },
          { id: "register", category: "action", label: t('search.register'), badge: t('search.action'), hint: "/register", keywords: "register sign up 注册", run: () => showAuth("", { mode: "register", path: "/register" }) },
        ];
    if (authed && isAdmin(state.account)) {
      actionItems.push({ id: "admin", category: "action", label: t('search.admin'), badge: t('search.administrator'), hint: "/admin", keywords: "admin flags audit 管理 后台 开关", run: () => $("adminBtn")?.click() });
    }
    actionItems.push({ id: "theme", category: "action", label: t('search.themeChange',{theme:$('themeToggleLabel')?.textContent || t('theme.system')}), badge: t('search.theme'), hint: "Theme", keywords: "theme dark light system 主题 深色 浅色 外观", run: () => $("themeToggleBtn")?.click() });
    for (const entry of moduleItems) {
      const key = { home:'nav.home', language:'nav.learn', tools:'nav.tools', trial:'nav.trial', workflows:'nav.workflows',
        finance:'nav.finance', clipboard:'nav.clipboard', transfer:'nav.transfer', download:'nav.android',
        roadmap:'news.roadmap', changelog:'nav.changelog', status:'nav.status' }[entry.id];
      if (key) entry.keywords += ' ' + messages[key].join(' ');
    }
    return [...moduleItems, ...actionItems];
  }
  function collectLocalWrongBooks() {
    if (!state.session || !state.account) return [];
    const results = [];
    ["current", "history"].forEach((scope) => {
      const book = activeWrongBook(scope) || {};
      Object.entries(book).forEach(([key, info]) => {
        if (!info) return;
        const word = wrongEntryWord(key, info);
        if (!word) return;
        results.push({
          word,
          scope,
          profile: state.profile || "默认档案",
          language: info.language === "japanese" ? "japanese" : "english",
          question_type: info.question_type === "dictation" ? "dictation" : "meaning",
          correct_answer: info.correct_answer || "",
          last_answer: info.last_answer || "",
          accepted: info.accepted || [],
          wrong_count: info.wrong_count || 0,
          last_time: info.last_time || "",
        });
      });
    });
    return results;
  }
  const importUnifiedSearch = createRetryableImport(
    new URL("./js/core/unified-search.js?release=20261221-aeris-v70-accounts", import.meta.url),
  );
  async function ensureUnifiedSearchController() {
    if (unifiedSearchController) return unifiedSearchController;
    if (!unifiedSearchLoadPromise) {
      unifiedSearchLoadPromise = importUnifiedSearch()
        .then((mod) => {
          if (unifiedSearchController) return unifiedSearchController;
          const createCtrl = mod?.createUnifiedSearchController;
          if (typeof createCtrl !== "function") return null;
          unifiedSearchController = createCtrl({
            getAccount: () => (state.session && state.account ? state.account : null),
            hasEntitlement: (key, acc) => Boolean(acc && (isSuperAdmin(acc) || hasAccountEntitlement(key, acc))),
            openModal,
            closeModal,
            apiGet: (url, opts) => accountApiGet(url, opts || {}),
            getToolsCatalog: () => ({
              tools: TOOLS,
              hasTrial: id => TRIAL_BY_TOOL.has(id),
              categories: CATEGORY_DEFINITIONS,
              searchTools,
              aliases: TOOL_ENGLISH_ALIASES,
              summary: toolbox?.getSummary?.() || { favorites: [], recent: [] },
            }),
            getLocalFinance: () => {
              const ledger = financeController?.localSearchSnapshot?.() || { enabled: false, transactions: [], categories: {} };
              const candidates = financeCandidatesController?.localSearchSnapshot?.() || [];
              return { ...ledger, candidates };
            },
            getLocalNotifications: () => task27Ui?.cachedNotifications?.() || [],
            getLocalWrongBooks: collectLocalWrongBooks,
            getLocalClipboard: () => {
              const live = clipboardController?.localSearchSnapshot?.();
              if (Array.isArray(live)) return live;
              const owner = state.account?.id ? String(state.account.id).trim() : "";
              if (!owner) return [];
              try {
                const raw = localStorage.getItem(`aerisCloudClipboardCache:v1:${owner}`);
                const parsed = raw ? JSON.parse(raw) : null;
                return Array.isArray(parsed?.items) ? parsed.items : [];
              } catch (_) {
                return [];
              }
            },
            getRecents: readCommandRecents,
            recordRecent: recordCommandRecent,
            getStaticModulesAndActions: buildStaticSearchEntries,
            onSelectItem: async (item) => {
              const target = item?.target || {};
              const authed = Boolean(state.session && state.account);
              if (item.domain === "tool") {
                const trial = TRIAL_BY_TOOL.get(target.toolId);
                if (authed) {
                  const path = `/tools/${target.toolId}`;
                  await showTools(path, true);
                  if (currentRoutePath() !== path) return;
                  const input = $("toolWorkbenchBody").querySelector(".tool-pane-input textarea:not(:disabled)");
                  if (input) input.focus();
                  else focusRouteHeading();
                } else if (trial) {
                  showTrial(true, trial);
                  $("trialPage").querySelector("[data-trial-panel]:not(.hidden) :is(textarea, input)")?.focus();
                } else {
                  showAuth(t('journey.trial',{a:item.title}), { path: "/login" });
                  $("usernameInput").focus();
                }
                return;
              }
              if (item.domain === "finance") {
                void showFinance(true, routeGeneration, {
                  subView: target.subView || "ledger",
                  focusTarget: target,
                });
                return;
              }
              if (item.domain === "clipboard") {
                void showClipboard(true, routeGeneration, {
                  focusId: target.clipboardId || "",
                });
                return;
              }
              if (item.domain === "notification") {
                if (task27Ui?.openInbox) {
                  void task27Ui.openInbox({
                    initialFilter: target.filter || "all",
                    initialCategory: target.category || "",
                    selectId: target.notificationId || "",
                    selectSource: target.source || "inbox",
                  });
                }
                return;
              }
              if (item.domain === "learning") {
                if (!authed) {
                  showAuth(t('journey.wrong'), { mode: "login", path: "/login" });
                  return;
                }
                if (target.profile && target.profile !== state.profile && !state.roundActive) {
                  changeProfile(target.profile);
                }
                pendingScreen = "workspace";
                enterProject(target.language || "english", true);
                showWorkspace();
                setView("wrongView");
                const scope = target.scope === "history" ? "history" : "current";
                setWrongScope(scope);
                const existingBook = activeWrongBook(scope) || {};
                const hasLocalWord = Object.entries(existingBook).some(([k, v]) => v && wrongEntryWord(k, v) === target.word);
                if (!hasLocalWord && navigator.onLine !== false) {
                  await syncLearningDataNow().catch(() => {});
                  setWrongScope(scope);
                }
                if ($("wrongSearchInput")) {
                  $("wrongSearchInput").value = String(target.word || "");
                  renderWrongBook({ force: true });
                }
                window.requestAnimationFrame(() => {
                  const cards = [...document.querySelectorAll("#wrongList .wrong-item")];
                  const match = cards.find((el) => el.dataset.word === target.word) || cards[0];
                  if (match) {
                    match.scrollIntoView({ block: "center", behavior: "smooth" });
                    match.classList.add("is-search-focus");
                    window.setTimeout(() => match.classList.remove("is-search-focus"), 2200);
                  }
                });
                return;
              }
              if (target.route === "/login") {
                showAuth("", { mode: "login", path: "/login" });
              }
            },
          });
          unifiedSearchController.wire();
          return unifiedSearchController;
        })
        .catch(() => null)
        .finally(() => { unifiedSearchLoadPromise = null; });
    }
    return unifiedSearchLoadPromise;
  }
  async function openUnifiedSearch() {
    const ctrl = await ensureUnifiedSearchController();
    if (ctrl?.open) {
      ctrl.open();
      return;
    }
    showAchievementToast(t('nav.resourceError'), { tone: 'error' });
  }
  document.querySelectorAll("[data-open-command], #v3CmdTrigger, #homeSearchBtn, #homeLauncherSearchBtn, #guestLauncherSearchBtn").forEach((btn) => {
    btn.addEventListener("click", () => {
      btn.focus({ preventScroll: true });
      void openUnifiedSearch();
    });
  });
  window.__AERIS_SEARCH_METRICS__ = () => unifiedSearchController?.metricsSnapshot?.();
  window.addEventListener("resize", () => syncSidebarActiveIndicator(document), { passive: true });
  $("publicLoginBtn")?.addEventListener("click", () => state.session && state.account ? $("accountBtn").click() : showAuth("", { mode: "login", path: "/login" }));
  $("publicPlansBtn")?.addEventListener("click", () => state.session && state.account ? $("membershipBtn").click() : showAuth(t('journey.plans'), { mode: "login", path: "/login" }));
  $("publicPlanRetryBtn")?.addEventListener("click", () => {
    void loadMembershipPlans(true).then(plans=>renderPublicPlanCatalog(document,plans)).catch(error=>renderPublicPlanCatalog(document,[],error.message));
  });
  $("changelogTrialBtn")?.addEventListener("click", () => showTrial(true, "quiz"));
  // #7: the learning-sync actions talk to the cloud; the control shows the
  // pending state before the first await instead of looking dead for a round trip.
  $("learningSyncNowBtn")?.addEventListener("click", (event) =>
    withInteractionFeedback(event.currentTarget, "learning-sync-now", () => syncLearningDataNow(event)));
  $("learningSyncExportBtn")?.addEventListener("click", (event) =>
    withInteractionFeedback(event.currentTarget, "learning-sync-export", () => exportLearningSyncBackup(event)));
  $("learningSyncImportBtn")?.addEventListener("click", () => $("learningSyncFileInput")?.click());
  $("learningSyncFileInput")?.addEventListener("change", (event) =>
    withInteractionFeedback($("learningSyncImportBtn") || event.currentTarget, "learning-sync-import", () => importLearningSyncBackup(event)));
  $("dismissVersionNoticeBtn")?.addEventListener("click", dismissVersionNotice);
  $("viewVersionDetailsBtn")?.addEventListener("click", () => { dismissVersionNotice(); changelogSelection.clear(); showChangelog(true); });
  $("dismissMembershipExpiryNoticeBtn")?.addEventListener("click", dismissMembershipExpiryNotice);
  $("membershipExpiryRenewBtn")?.addEventListener("click", () => {
    const planCode = $("membershipExpiryNotice")?.dataset?.expiryPlan || "";
    const matchedGoal = Object.entries(MEMBERSHIP_GOALS).find(([, cfg]) => cfg.plans?.includes(planCode))?.[0] || "";
    void showMembership(true, matchedGoal ? { goal: matchedGoal } : {});
  });
  $("trialHomeBtn")?.addEventListener("click", () => state.session && state.account ? showModulePicker(true) : showPublicHome(true));
  ["trialRegisterBtn", "trialQuizRegisterBtn"].forEach((id) => $(id)?.addEventListener("click", () => showAuth(t('journey.register'), { mode: "register", path: "/register" })));
  const trialTabs = [...document.querySelectorAll("[data-trial-tool]")];
  trialTabs.forEach((button, idx) => {
    button.addEventListener("click", () => setTrialTool(button.dataset.trialTool));
    button.addEventListener("keydown", (event) => {
      let next = idx;
      if (event.key === "ArrowRight") next = (idx + 1) % trialTabs.length;
      else if (event.key === "ArrowLeft") next = (idx + trialTabs.length - 1) % trialTabs.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = trialTabs.length - 1;
      else return;
      event.preventDefault();
      setTrialTool(trialTabs[next].dataset.trialTool);
      trialTabs[next].focus({ preventScroll: true });
    });
  });
  $("trialQuizStartBtn")?.addEventListener("click", startTrialQuiz);
  $("trialQuizAnswerForm")?.addEventListener("submit", submitTrialQuizAnswer);
  $("trialQuizNextBtn")?.addEventListener("click", nextTrialQuestion);
  $("trialQuizRestartBtn")?.addEventListener("click", resetTrialQuiz);
  $("trialTextInput")?.addEventListener("input", updateTrialTextStats);
  bindTrialJson();
  $("trialImageQuality")?.addEventListener("input", () => { $("trialImageQualityValue").textContent = `${$("trialImageQuality").value}%`; });
  $("trialImageInput")?.addEventListener("change", () => { releaseTrialImageOutput(); setTrialMessage("trialImageMessage"); });
  $("trialImageProcessBtn")?.addEventListener("click", processTrialImage);
  // #7: opening the membership page loads plans from the server; the menu entry
  // shows the pending state while it waits (membership module).
  $("membershipBtn").addEventListener("click", (event) =>
    withInteractionFeedback(event.currentTarget, "membership-open", async () => {
      closeAccountMenu();
      await showMembership(true);
    }));
  $("feedbackBtn").addEventListener("click", (event) =>
    withInteractionFeedback(event.currentTarget, "feedback-open", () => openFeedbackModal(event)));
  $("accountBtn").addEventListener("click", () => { closeAccountMenu(); showAccount(true); });
  $("walletMenuBtn")?.addEventListener("click",()=>{closeAccountMenu();showAccount(true,{initialTab:"wallet"});});
  document.querySelectorAll("[data-wallet-link]").forEach(b=>b.addEventListener("click",()=>setAccountTab("wallet")));
  $("lifecycleShortcut")?.addEventListener("click",()=>{setAccountTab("data");$("accountPrivacyOpen").click();});
  $("developerCenterMenuBtn")?.addEventListener("click", () => { closeAccountMenu(); showAccount(true, { initialTab: "developer", route: "/developer" }); });
  document.querySelectorAll("#accountSubnav [data-account-tab]").forEach((tabButton, index, tabs) => {
    tabButton.addEventListener("click", () => setAccountTab(tabButton.dataset.accountTab));
    tabButton.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const nextIndex = event.key === "Home"
        ? 0
        : event.key === "End"
          ? tabs.length - 1
          : event.key === "ArrowRight"
            ? (index + 1) % tabs.length
            : (index - 1 + tabs.length) % tabs.length;
      const nextTab = tabs[nextIndex];
      if (!nextTab) return;
      setAccountTab(nextTab.dataset.accountTab);
      nextTab.focus();
    });
  });
  document.querySelectorAll("[data-account-jump]").forEach((button) => {
    button.addEventListener("click", () => setAccountTab(button.dataset.accountJump));
  });
  $("copyAccountIdBtn")?.addEventListener("click", () => copyTextWithFeedback(state.account?.id || "", $("copyAccountIdBtn")));
  $("accountOpenMembershipBtn")?.addEventListener("click", () => void showMembership(true));
  $("membershipAccountLinkBtn")?.addEventListener("click", () => showAccount(true));
  document.querySelectorAll("#membershipViewTabs [data-membership-view-tab]").forEach((button) => {
    button.addEventListener("click", () => {
      const targetTab = button.dataset.membershipViewTab;
      if (targetTab === MEMBERSHIP_VIEWS.ORDERS && checkout.currentPaymentOrder?.status === "pending_payment") {
        // Ensure QR preview only stays on checkout; Orders lists all orders safely.
      }
      setMembershipView(targetTab);
    });
  });
  $("membershipShowAllPlansBtn")?.addEventListener("click", () => {
    checkout.toggleAllPlans();
  });
  $("membershipBackToPlansBtn")?.addEventListener("click", () => selectRechargePlan(""));
  $("reviewBackToPlansBtn")?.addEventListener("click", () => setMembershipView(MEMBERSHIP_VIEWS.PLANS));
  $("ordersBackToPlansBtn")?.addEventListener("click", () => setMembershipView(MEMBERSHIP_VIEWS.PLANS));
  $("refreshPaymentOrderBtn")?.addEventListener("click", refreshPaymentOrder);
  $("refreshReviewOrderBtn")?.addEventListener("click", refreshPaymentOrder);
  $("refreshOrderHistoryBtn")?.addEventListener("click", refreshOrderHistory);
  $("paymentAgreementCheckbox")?.addEventListener("change", syncRechargeSubmitState);
  $("openPaymentAgreementBtn")?.addEventListener("click", () => openModal("paymentAgreementModal"));
  $("acceptPaymentAgreementBtn")?.addEventListener("click", () => {
    if ($("paymentAgreementCheckbox")) $("paymentAgreementCheckbox").checked = true;
    syncRechargeSubmitState();
    closeModal("paymentAgreementModal", true);
    $("submitRechargeBtn")?.focus();
  });
  $("trialLanguageSelect")?.addEventListener("change", () => {
    renderMembershipPlans();
    renderSelectedCheckoutPlanCard();
    updateMembershipPurchaseSummary();
  });
  $("membershipCurrentSummary")?.addEventListener("click", (event) => {
    const trigger = event.target instanceof Element ? event.target.closest("[data-jump-membership-view]") : null;
    if (!trigger) return;
    const view = trigger.dataset.jumpMembershipView;
    if (view === "checkout" && checkout.currentPaymentOrder?.status === "pending_payment") {
      renderPaymentOrder(checkout.currentPaymentOrder);
    } else {
      setMembershipView(view);
    }
  });
  $("membershipOrderHistoryList")?.addEventListener("click", (event) => {
    const trigger = event.target instanceof Element ? event.target.closest("[data-jump-membership-view]") : null;
    if (!trigger) return;
    const view = trigger.dataset.jumpMembershipView;
    if (view === "checkout" && checkout.currentPaymentOrder?.status === "pending_payment") {
      renderPaymentOrder(checkout.currentPaymentOrder);
    } else {
      setMembershipView(view);
    }
  });
  $('notificationInboxMenuBtn')?.addEventListener('click', () => { closeAccountMenu(); void task27Ui?.openInbox(); });
  $("homeBtn").addEventListener("click", () => { closeAccountMenu(); showModulePicker(true); });
  $("adminBtn").addEventListener("click", () => { closeAccountMenu(); showAdminPanel(true); });
  $("logoutBtn").addEventListener("click", () => { closeAccountMenu(); logoutAccount(); });
  document.querySelectorAll("[data-membership-goal]").forEach((button) => {
    button.addEventListener("click", () => selectMembershipGoal(button.dataset.membershipGoal));
  });
  // #7: submitting a recharge always waits on the server; the button must show
  // the pending state immediately (it is the membership conversion path).
  $("submitRechargeBtn").addEventListener("click", (event) =>
    withInteractionFeedback(event.currentTarget, "recharge-submit", () => submitRechargeRequest(event)));
  $("confirmPaymentBtn").addEventListener("click", confirmRechargePayment);
  $("cancelPaymentOrderBtn").addEventListener("click", cancelRechargeOrder);
  $("retryMembershipPlansBtn").addEventListener("click", reloadMembershipPlans);
  $("copyOrderBtn").addEventListener("click", () => copyTextWithFeedback(checkout.currentPaymentOrder?.order_number || "", $("copyOrderBtn")));
  $("copyPaymentNoteBtn").addEventListener("click", () => copyTextWithFeedback(checkout.currentPaymentOrder?.payment_note || "", $("copyPaymentNoteBtn")));
  document.querySelectorAll("[data-close-modal]").forEach((button) => button.addEventListener("click", () => closeModal(button.dataset.closeModal)));
  document.querySelectorAll(".modal-layer").forEach((modal) => modal.addEventListener("click", (event) => {
    if (event.target !== modal || modal.hasAttribute("data-confirm-only")) return;
    if (modal.id === "siteMessageModal") {
      void dismissActiveSiteMessage();
      return;
    }
    closeModal(modal.id);
  }));
  let lastGChordAt = 0;
  document.addEventListener("keydown", (event) => {
    if (event.defaultPrevented && (event.key === "Escape" || event.key === "Tab")) return;
    if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === "k") {
      event.preventDefault();
      const cmdModal = $("commandPaletteModal");
      if (cmdModal && !cmdModal.classList.contains("hidden")) unifiedSearchController?.close?.();
      else void openUnifiedSearch();
      return;
    }
    if (!event.isComposing && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const activeTag = document.activeElement?.tagName;
      const inEditable = activeTag === "INPUT" || activeTag === "TEXTAREA" || activeTag === "SELECT" || document.activeElement?.isContentEditable;
      const anyModalOpen = Boolean(document.querySelector(".modal-layer:not(.hidden)"));
      if (!inEditable && !anyModalOpen && event.key === "/") {
        event.preventDefault();
        void openUnifiedSearch();
        return;
      }
      if (!inEditable && !anyModalOpen && event.key.length === 1) {
        const key = event.key.toLowerCase();
        const now = Date.now();
        if (now - lastGChordAt <= 900) {
          lastGChordAt = 0;
          if (key === "w") { event.preventDefault(); void navigateFromSiteNav("home"); return; }
          if (key === "l") { event.preventDefault(); void navigateFromSiteNav("language"); return; }
          if (key === "t") { event.preventDefault(); void navigateFromSiteNav("tools"); return; }
          if (key === "f") { event.preventDefault(); void navigateFromSiteNav("finance"); return; }
          if (key === "s") { event.preventDefault(); void navigateFromSiteNav("transfer"); return; }
          if (key === "a" && state.session && state.account) { event.preventDefault(); $("accountBtn")?.click(); return; }
          if (key === "m" && state.session && state.account) { event.preventDefault(); $("membershipBtn")?.click(); return; }
          if (key === "i" && state.session && state.account) { event.preventDefault(); $("notificationInboxMenuBtn")?.click(); return; }
        } else if (key === "g") {
          lastGChordAt = now;
        } else {
          lastGChordAt = 0;
        }
      }
    }
    if (event.key === "Tab") {
      const modal = [...document.querySelectorAll(".modal-layer:not(.hidden)")].findLast((layer) => !layer.inert);
      if (!modal) return;
      const targets = dialogFocusTargets(modal);
      const first = targets[0], last = targets[targets.length - 1];
      if (!targets.length) {
        event.preventDefault();
        focusDialog(modal);
      } else if ((!targets.includes(document.activeElement)) || (event.shiftKey && document.activeElement === first) || (!event.shiftKey && document.activeElement === last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus({ preventScroll: true });
      }
      return;
    }
    if (event.key !== "Escape") return;
    const openModals = [...document.querySelectorAll(".modal-layer:not(.hidden)")];
    const modal = openModals[openModals.length - 1];
    if (modal) {
      if (modal.hasAttribute("data-confirm-only")) {
        modal.querySelector("button")?.focus({ preventScroll: true });
        return;
      }
      if (modal.id === "siteMessageModal") {
        void dismissActiveSiteMessage();
        return;
      }
      if (modal.id === "commandPaletteModal") {
        unifiedSearchController?.close?.();
        return;
      }
      if (modal.id === "confirmModal") confirmAction = null;
      closeModal(modal.id);
      return;
    }
    closeAccountMenu();
    if (location.pathname === "/account" || ($("accountModal") && !$("accountModal").classList.contains("hidden"))) {
      closeModal("accountModal");
    } else if (location.pathname === "/recharge" || ($("membershipModal") && !$("membershipModal").classList.contains("hidden"))) {
      closeModal("membershipModal");
    }
  });
  // Outside click dismissal for #accountMenu is owned by js/core/design-system.js (pointerdown + closing animation).
  $("changeSecretForm").addEventListener("submit", changeOwnSecret);
  $("toggleCurrentSecretBtn").addEventListener("click", () => setSecretFieldsVisibility(["currentSecretInput"], "toggleCurrentSecretBtn", $("currentSecretInput").type === "password"));
  $("toggleNewSecretBtn").addEventListener("click", () => setSecretFieldsVisibility(["newSecretInput", "newSecretConfirmInput"], "toggleNewSecretBtn", $("newSecretInput").type === "password"));
  $("generateOwnSecretBtn").addEventListener("click", generateOwnSecret);
  $("openDeleteAccountBtn").addEventListener("click", () => openModal("deleteAccountModal"));
  $("deleteAccountForm").addEventListener("submit", deleteOwnAccount);
  $("feedbackForm").addEventListener("submit", submitFeedback);
  document.querySelectorAll("[data-feedback-view]").forEach((button) => button.addEventListener("click", () => showFeedbackView(button.dataset.feedbackView)));
  bindProductUpdates();
  $("myFeedbackList").addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.target;
    const id = form.dataset.supplement;
    const button = form.querySelector("button");
    button.disabled = true;
    try {
      await api("/api/feedback/supplement", { feedback_id:id, content:form.querySelector("textarea").value });
      await loadMyFeedback(id);
      $("feedbackMessage").textContent = t('journey.followup');
    } catch(error) { $("feedbackMessage").textContent = error.message; }
    finally { button.disabled = false; }
  });
  $("refreshMyFeedbackBtn").addEventListener("click", loadMyFeedback);
  $("refreshVotingBtn").addEventListener("click", loadFeatureVoting);
  $("siteMessageCloseIcon")?.addEventListener("click", () => { void dismissActiveSiteMessage(); });
  $("siteMessageCloseBtn")?.addEventListener("click", () => { void dismissActiveSiteMessage(); });
  $("siteMessageAcknowledgeBtn")?.addEventListener("click", acknowledgeActiveSiteMessage);
  $('siteMessageRetryBtn')?.addEventListener('click', () => { void retrySiteMessageDismissals(); });
  let adminEmailCenterController = null;
  function loadAdminEmailCenter() {
    if (!isAdmin()) return;
    if (!adminEmailCenterController) {
      adminEmailCenterController = adminFormatters.createAdminEmailCenter({
        root: $("adminEmailCenterRoot"),
        apiGet: (path) => apiGet(path),
        apiPost: (path, body) => api(path, body),
        getAccount: () => state.account,
      });
    }
    adminEmailCenterController?.load();
  }
  const observabilityModule = createRetryableImport(new URL("./js/admin/observability.js?release=20261221-aeris-v70-accounts", import.meta.url));
  let adminObservabilityController = null;
  async function loadAdminObservability() {
    if (!isAdmin()) return;
    if (!adminObservabilityController) {
      try {
        const mod = await observabilityModule();
        if (!isAdmin()) return;
        adminObservabilityController ??= mod.createAdminObservabilityController({
          root: $("adminObservabilityRoot"),
          getOwner: () => isAdmin() ? state.account?.id : null,
          apiGet: (path) => apiGet(path),
          apiPost: (path, body) => api(path, body),
          onNotify: (message, isError = false) => showAchievementToast(message, {tone:isError ? "error" : "info"}),
        });
      } catch (_) {}
    }
    void adminObservabilityController?.load();
  }
  const costModule = createRetryableImport(new URL("./js/admin/cost-control.js?release=20261221-aeris-v70-accounts", import.meta.url));
  let adminCostController = null;
  async function loadAdminCostControl() {
    if (!isAdmin()) return;
    if (!adminCostController) {
      try {
        const mod = await costModule();
        if (!isAdmin()) return;
        adminCostController ??= mod.createAdminCostController({
          root: $("adminCostRoot"),
          getOwner: () => isAdmin() ? state.account?.id : null,
          apiGet: (path) => apiGet(path),
          apiPost: (path, body) => api(path, body),
          onNotify: (message, isError = false) => showAchievementToast(message, {tone:isError ? "error" : "info"}),
        });
      } catch (_) {}
    }
    void adminCostController?.load();
  }

  adminPanels = { loadAdminEmailCenter, loadAdminObservability, loadAdminCostControl };
  void import(`./js/core/observability.js?release=${encodeURIComponent(ASSET_RELEASE)}`)
    .then((mod) => {
      offlineRecovery.offlineSyncTelemetryReporter = mod.installClientTelemetryReporter({ release: ASSET_RELEASE });
    })
    .catch(() => {});
  $("cancelConfirmBtn").addEventListener("click", () => {
    confirmAction = null;
    closeModal("confirmModal");
  });
  $("acceptConfirmBtn").addEventListener("click", runConfirmedAction);
  $("rejudgeResultConfirmBtn").addEventListener("click", closeRejudgeResultModal);
  $("roundRetryBtn").addEventListener("click", (event) =>
    withInteractionFeedback(event.currentTarget, "round-retry", () => retryLastRound(event)));
  $("roundWrongBtn").addEventListener("click", () => {
    closeModal("roundSummaryModal", true);
    setView("wrongView");
  });
  $("roundSetupBtn").addEventListener("click", () => {
    closeModal("roundSummaryModal", true);
    setView("setupView");
  });
  // A direct Back does not pass through pushRoute. Save the settled
  // position on the current entry so Forward returns to the same place.
  document.addEventListener("scrollend", () => {
    if (!visibleWorkspaceUrl || sessionRestorePending || history.state?.scrollY === window.scrollY) return;
    history.replaceState({ ...history.state, workspaceEpoch: workspaces.epoch, scrollY: window.scrollY }, "", location.href);
  });
  window.addEventListener("popstate", (event) => {
    pendingOutgoingScroll = null;
    invalidateToastContext({ includeErrors: false }, document);
    if (visibleWorkspaceUrl) {
      workspaces.remember(visibleWorkspaceUrl, window.scrollY, {
        aerisFinanceTab: $("financeWorkspace")?.dataset.financeActiveTab,
        aerisTransferTab: document.querySelector("[data-transfer-tab][aria-selected=true]")?.dataset.transferTab,
      });
    }
    const viewState = event.state?.aerisViewState;
    const sameSession = (viewState?.workspaceEpoch ?? event.state?.workspaceEpoch ?? "") === workspaces.epoch;
    const hasSaved = Boolean(sameSession && Number.isFinite(event.state?.scrollY));
    pendingPopScroll = hasSaved ? event.state : null;
    pendingPopReset = !hasSaved;
    const restoredViewState = sameSession && viewState;
    const maybePromise = routeCurrent();
    const generation = routeGeneration;
    if (restoredViewState) {
      Promise.resolve(maybePromise).finally(() => {
        if (generation !== routeGeneration || restoredViewState.workspaceEpoch !== workspaces.epoch) return;
        if (typeof restoredViewState.toolSearch === "string" && $("toolSearchInput")) {
          $("toolSearchInput").value = restoredViewState.toolSearch;
          $("toolSearchInput").dispatchEvent(new Event("input", { bubbles: true }));
        }
        if (restoredViewState.plansExpanded && $("publicPlansSection")) {
          const expanded = restoredViewState.plansExpanded === "true";
          $("publicPlansSection").dataset.plansExpanded = String(expanded);
          const btn = $("toggleAllPublicPlansBtn");
          if (btn) {
            btn.setAttribute("aria-expanded", String(expanded));
            btn.textContent = expanded ? t('global.less') : t('home.allPlans');
          }
        }
      });
    }
  });
  $("feedbackForm")?.addEventListener("input", saveFeedbackDraft);
  $("feedbackForm")?.addEventListener("change", saveFeedbackDraft);
  $("clearFeedbackDraftBtn")?.addEventListener("click", () => {
    clearFeedbackDraft();
    $("feedbackMessage").textContent = t('journey.cleared');
  });
  $("offlineSyncStatusPill")?.addEventListener("click", openOfflineRecoveryModal);
  $("accountOpenOfflineQueueBtn")?.addEventListener("click", openOfflineRecoveryModal);
  $("accountRetryOfflineQueueBtn")?.addEventListener("click", (event) =>
    withInteractionFeedback(event.currentTarget, "offline-queue-retry", () => flushOfflineRecovery({ force: true, reason: "manual_account" })));
  $("offlineSyncRetryAllBtn")?.addEventListener("click", (event) =>
    withInteractionFeedback(event.currentTarget, "offline-modal-retry-all", () => flushOfflineRecovery({ force: true, reason: "manual_modal" })));
  $("offlineSyncClearDoneBtn")?.addEventListener("click", async () => {
    const ownerId = offlineRecoveryOwner();
    if (!ownerId) return;
    await offlineOutbox.clearSynced(ownerId);
    await renderOfflineRecoveryUI();
  });
  $("offlineOutboxList")?.addEventListener("click", async (event) => {
    const ownerId = offlineRecoveryOwner();
    if (!ownerId) return;
    const retryBtn = event.target?.closest?.("[data-offline-retry]");
    if (retryBtn) {
      const opId = retryBtn.dataset.offlineRetry;
      await withInteractionFeedback(retryBtn, "offline-op-retry", async () => {
        await offlineOutbox.retry(ownerId, opId);
        await flushOfflineRecovery({ force: true, reason: "manual_item" });
      });
      return;
    }
    const discardBtn = event.target?.closest?.("[data-offline-discard]");
    if (discardBtn) {
      await offlineOutbox.discard(ownerId, discardBtn.dataset.offlineDiscard);
      await renderOfflineRecoveryUI();
    }
  });
  $("offlineDraftsList")?.addEventListener("click", async (event) => {
    const draftOwnerId = offlineRecoveryOwner() || "guest";
    const copy = event.target?.closest?.("[data-copy-old-room-draft]");
    if (copy) {
      const draft = offlineDraftStore.get(draftOwnerId, copy.dataset.copyOldRoomDraft);
      if (draft?.kind !== "temporary_room" || typeof draft.data?.message !== "string") return renderOfflineRecoveryUI();
      await copyTextWithFeedback(draft.data.message, copy);
      return;
    }
    const discardBtn = event.target?.closest?.("[data-offline-draft-discard]");
    if (!discardBtn) return;
    offlineDraftStore.remove(draftOwnerId, discardBtn.dataset.offlineDraftDiscard);
    await renderOfflineRecoveryUI();
  });
  $("offlineReviewBtn").addEventListener("click", () => {
    pendingScreen = "workspace";
    showWorkspace();
    setView("wrongView");
  });
  $("answerForm").addEventListener("submit", submitAnswer);
  $("answerInput").addEventListener("compositionstart", () => { practice.isAnswerComposing = true; });
  $("answerInput").addEventListener("compositionend", () => { practice.isAnswerComposing = false; });
  $("answerInput").addEventListener("keydown", (event) => {
    if (event.key === "Enter" && (practice.isAnswerComposing || event.isComposing || event.keyCode === 229)) {
      event.preventDefault();
    }
  });
  $("answerInput").addEventListener("input", clearAnswerValidation);
  $("startBtn").addEventListener("click", () => startQuiz(parseWords()));
  $("aiSuggestBtn").addEventListener("click", generateAiVocabulary);
  $("aiSearchInput").addEventListener("input", scheduleVocabularySearch);
  ["aiLevelSelect", "aiSuggestCount", "aiSuggestMode"].forEach((id) => {
    $(id).addEventListener("change", () => {
      saveAiSuggestionSettings();
      if (id === "aiLevelSelect" && $("aiSearchInput").value.trim()) scheduleVocabularySearch();
    });
  });
  $("shuffleBtn").addEventListener("click", () => {
    $("wordInput").value = formatWordsForInput(shuffle(analyzeWordList(parseWords(), state.quizLanguage).valid));
    saveCurrentWordDraft();
    updateStats();
  });
  $("clearBtn").addEventListener("click", confirmClearWords);
  $("importWordsBtn").addEventListener("click", () => $("wordFileInput").click());
  $("exportWordsBtn").addEventListener("click", exportWords);
  $("wordFileInput").addEventListener("change", (event) =>
    withInteractionFeedback($("importWordsBtn") || event.currentTarget, "words-import", () => importWords(event)));
  $("speakBtn").addEventListener("click", speakCurrentWord);
  $("speechRateSlider")?.addEventListener("input", (event) => {
    const rate = saveSpeechRate(localStorage, state.quizLanguage || "english", event.target.value);
    const output = $("speechRateValue");
    if (output) output.textContent = `${rate.toFixed(1)}×`;
  });
  $("skipBtn").addEventListener("click", skipWord);
  $("nextNowBtn").addEventListener("click", () => nextWord());
  $("cancelJudgeBtn").addEventListener("click", () => {
    if (practice.judgeController) practice.judgeController.abort();
  });
  $("backBtn").addEventListener("click", () => setView("setupView"));
  $("reviewBtn").addEventListener("click", () => startWrongReview("current"));
  $("reviewHistoryBtn").addEventListener("click", () => startWrongReview("history"));
  $('legacyRecoveryBtn')?.addEventListener('click',()=>{
    const question=masteryController.pendingQuestion();
    if(question)void startQuiz([question.prompt],'review-history',{legacyQuestion:question});
    else{
      const legacy=unassignedLegacyRuntime();
      if(legacy)askConfirmation(t('journey.legacy',{a:state.profile}),()=>{
        if(state.roundActive)return;
        const runtime={...legacy,account_id:String(state.account.id),profile:state.profile,reviewKeys:[],reviewAnswers:{},legacyQuestion:null};
        safeStorageSet(sessionStorage,projectRuntimeKey(state.quizLanguage),JSON.stringify(runtime));
        projectRuntime[state.quizLanguage]=null;projectRuntimeNeedsRestore=true;restoreProjectRuntime();
      });
    }
  });
  $("exportBtn").addEventListener("click", () => exportWrongBook("current"));
  $("exportHistoryBtn").addEventListener("click", () => exportWrongBook("history"));
  $("exportWrongDataBtn").addEventListener("click", exportWrongData);
  $("importWrongDataBtn").addEventListener("click", () => $("wrongDataFileInput").click());
  $("wrongDataFileInput").addEventListener("change", (event) =>
    withInteractionFeedback($("importWrongDataBtn") || event.currentTarget, "wrong-data-import", () => importWrongData(event)));
  $("clearWrongBtn").addEventListener("click", () => confirmClearWrongBook("current"));
  $("clearHistoryBtn").addEventListener("click", () => confirmClearWrongBook("history"));
  plannerView = createPlannerView({
    save:savePlan,
    resume:() => setView(state.roundActive ? "quizView" : "setupView"),
    review:() => withInteractionFeedback($("planStartReview"), "plan-review", () => startWrongReview("history")),
    sync:() => withInteractionFeedback($("planSync"), "plan-sync", async () => {
      await syncLearningDataNow();
      if (state.account && $("studyView").classList.contains("active")) {
        masterySummary = null;
        renderStudyDashboard();
      }
    }),
  });
  $("studyGoalInput").addEventListener("change", saveStudyGoal);
  $("exportStudyBtn").addEventListener("click", exportStudyRecords);
  $("clearStudyBtn").addEventListener("click", confirmClearStudyRecords);
  $("currentWrongTab").addEventListener("click", () => setWrongScope("current"));
  $("historyWrongTab").addEventListener("click", () => setWrongScope("history"));
  $("wrongSearchInput").addEventListener("input", () => renderWrongBook({ force: true }));
  $("wordInput").addEventListener("input", () => {
    showSetupStatus("");
    saveCurrentWordDraft();
    updateStats();
  });
  $("profileInput").addEventListener("change", (event) => changeProfile(event.target.value));
  $("languageSelect").addEventListener("change", (event) => setQuizLanguage(event.target.value));
  $("practiceModeSelect").addEventListener("change", (event) => setPracticeMode(event.target.value));
  document.querySelectorAll("[data-language-choice]").forEach((button) => {
    button.addEventListener("click", () => setQuizLanguage(button.dataset.languageChoice));
  });
  document.querySelectorAll("[data-project]").forEach((button) => {
    button.addEventListener("click", () => enterProject(button.dataset.project));
  });
  $("openCurriculumPickerBtn")?.addEventListener("click", () => {
    void showCurriculum(true);
  });
  document.querySelectorAll("[data-dashboard-project], [data-dashboard-resume]").forEach((button) => {
    button.addEventListener("click", () => enterProject(button.dataset.dashboardProject || button.dataset.dashboardResume));
  });
  document.querySelectorAll("[data-module]").forEach((button) => button.addEventListener("click", async () => {
    // #7: the module picker loads the destination module (finance/tools) from the
    // server; the tile shows the pending state instead of a frozen screen.
    await withInteractionFeedback(button, `module-${button.dataset.module || "tools"}`, async () => {
      if (button.dataset.module === "language") showProjectPicker(true);
      else if (button.dataset.module === "finance") await showFinance(true);
      else await showTools("/tools", true);
    });
  }));
  $("languageBackBtn").addEventListener("click", () => showModulePicker(true));
  $("backProjectBtn").addEventListener("click", () => showProjectPicker(true));
  $("leaveToolsBtn").addEventListener("click", () => showModulePicker(true));
  $("toolsTransferBtn")?.addEventListener("click", () => { void showTransfer(true); });
  $("openWorkflowBtn")?.addEventListener("click", (event) => {
    const generation = ++routeGeneration;
    void withInteractionFeedback(event.currentTarget, "workflow-open", () => showTools("/tools/workflows", true, generation)).catch(() => undefined);
  });
  $("toolsAccountBtn").addEventListener("click", () => showAccount(true));
  $("shareLoginBtn").addEventListener("click", () => state.session && state.account ? showModulePicker(true) : showAuth("", { path: "/login" }));
  $("gradingModeSelect").addEventListener("change", (event) => {
    state.gradingMode = event.target.value;
    saveState();
  });
  document.querySelectorAll(".tabs button").forEach((tab) => {
    tab.addEventListener("click", () => setView(tab.dataset.view));
    tab.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      const enabledTabs = Array.from(document.querySelectorAll(".tabs button")).filter((item) => !item.disabled);
      if (!enabledTabs.length) return;
      event.preventDefault();
      const currentIdx = Math.max(0, enabledTabs.indexOf(tab));
      const nextTab = event.key === "Home"
        ? enabledTabs[0]
        : event.key === "End"
          ? enabledTabs[enabledTabs.length - 1]
          : enabledTabs[(currentIdx + (event.key === "ArrowRight" ? 1 : -1) + enabledTabs.length) % enabledTabs.length];
      if (!nextTab) return;
      setView(nextTab.dataset.view);
      nextTab.focus();
    });
  });
  [$("currentWrongTab"), $("historyWrongTab")].forEach((tab) => {
    tab?.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const scopeTabs = [$("currentWrongTab"), $("historyWrongTab")].filter(Boolean);
      const currentIdx = Math.max(0, scopeTabs.indexOf(tab));
      const nextTab = event.key === "Home"
        ? scopeTabs[0]
        : event.key === "End"
          ? scopeTabs[scopeTabs.length - 1]
          : scopeTabs[(currentIdx + (event.key === "ArrowRight" ? 1 : -1) + scopeTabs.length) % scopeTabs.length];
      if (!nextTab) return;
      setWrongScope(nextTab.id === "historyWrongTab" ? "history" : "current");
      nextTab.focus();
    });
  });
  document.querySelectorAll("[data-achievement-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      studyDashboard.achievementFilter = ["all", "progress", "unlocked"].includes(button.dataset.achievementFilter)
        ? button.dataset.achievementFilter
        : "all";
      renderAchievements();
    });
  });

  saveState();
  updateStats();
  renderWrongBook({ force: true });
  renderAchievements();

  if (toolbox && !toolsInitialized) {
    toolbox.init({
      translate,
      api,
      apiGet,
      publicApi,
      requestJsonGet,
      uploadApi,
      uploadBinaryApi,
      roomHeaders: () => accountSessionHeaders(state.session),
      copyText: writeClipboardText,
      formatDate: formatLocalDateTime,
      navigate: (path, toolOrigin) => {
        // The catalogue may already be shorter than the outgoing scroll.
        if (toolOrigin) pendingOutgoingScroll = { ...toolOrigin, path:currentRoutePath() };
        pushRoute(path, false, toolOrigin ? { toolOrigin, workspaceEpoch:workspaces.epoch } : {});
      },
      // Canonical File Transfer handover for the toolbox (Task 24.1): the same
      // showTransfer() path the 文件传输 button and 我的 entry already use.
      openTransfer: () => { void showTransfer(true); },
      openWorkflowRecord: recordId => showFinance(true, routeGeneration, {subView:'ledger',focusTarget:{recordId}}),
      account: () => state.account,
      accountId: () => accountStorageId(),
      isAuthenticated: () => Boolean(state.session && state.account?.id),
      onPreferencesChanged: renderDashboard,
      offlineDrafts: offlineDraftStore,
      offlineOutbox,
      classifyNetworkFailure,
      isTransientNetworkError,
    });
    toolsInitialized = true;
  }
  let scheduleSwBootRegistration = () => {};
  const isTargetSwController = () => !("serviceWorker" in navigator)
    || !navigator.serviceWorker.controller
    || Boolean(navigator.serviceWorker.controller.scriptURL?.includes(ASSET_RELEASE));
  if (location.origin !== "https://thewyj.uk" && "serviceWorker" in navigator) {
    let swAttempts = 0;
    let swRetryTimer = 0;
    let swReloading = false;
    let swBootScheduled = false;
    const isTargetWorker = (worker) => Boolean(worker?.scriptURL?.includes(ASSET_RELEASE));
    const initialController = navigator.serviceWorker.controller;
    const hadSameReleaseController = isTargetWorker(initialController);
    if (hadSameReleaseController) {
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (swReloading) return;
        const nextController = navigator.serviceWorker.controller;
        if (!isTargetWorker(nextController) || nextController === initialController) return;
        try {
          const key = `wyjSwSkewReload:${ASSET_RELEASE}`;
          const last = Number(sessionStorage.getItem(key) || 0);
          if (Date.now() - last < 15_000) return;
          sessionStorage.setItem(key, String(Date.now()));
        } catch {}
        swReloading = true;
        window.location.reload();
      });
    }
    let swRegistration = null;
    const nudgeWaitingWorker = (worker) => {
      if (!isTargetWorker(worker) || worker.state !== "installed") return;
      try { worker.postMessage({ type: "SKIP_WAITING" }); } catch {}
    };
    const scheduleReleaseRetry = () => {
      if (swRetryTimer || swAttempts >= 12 || navigator.onLine === false) return;
      if (isTargetWorker(navigator.serviceWorker.controller)) return;
      swAttempts += 1;
      swRetryTimer = window.setTimeout(() => {
        swRetryTimer = 0;
        if (isTargetWorker(navigator.serviceWorker.controller)) return;
        const waiting = swRegistration?.waiting;
        if (isTargetWorker(waiting) && waiting.state === "installed") {
          nudgeWaitingWorker(waiting);
          scheduleReleaseRetry();
          return;
        }
        const installing = swRegistration?.installing;
        if (isTargetWorker(installing) && installing.state !== "redundant") {
          scheduleReleaseRetry();
          return;
        }
        registerReleaseWorker();
      }, Math.min(1000, 200 * swAttempts));
    };
    const watchWorkerState = (worker, registration) => {
      if (!worker || worker.__wyjStateWatched) return;
      worker.__wyjStateWatched = true;
      nudgeWaitingWorker(worker);
      worker.addEventListener("statechange", () => {
        nudgeWaitingWorker(worker);
        if (worker.state === "installed" && isTargetWorker(worker)) {
          scheduleReleaseRetry();
        } else if (worker.state === "redundant" && !isTargetWorker(registration.active) && !isTargetWorker(navigator.serviceWorker.controller)) {
          scheduleReleaseRetry();
        }
      });
    };
    const registerReleaseWorker = () => {
      navigator.serviceWorker.register(`/sw.js?v=${ASSET_RELEASE}`)
        .then((registration) => {
          swRegistration = registration;
          if (!registration.__wyjUpdateWatched) {
            registration.__wyjUpdateWatched = true;
            registration.addEventListener("updatefound", () => watchWorkerState(registration.installing, registration));
          }
          watchWorkerState(registration.installing, registration);
          watchWorkerState(registration.waiting, registration);
          nudgeWaitingWorker(registration.waiting);
          if (!isTargetWorker(registration.active)) {
            if (!isTargetWorker(registration.installing) && !isTargetWorker(registration.waiting)) {
              void registration.update().catch(() => {});
              scheduleReleaseRetry();
            } else if (isTargetWorker(registration.waiting)) {
              scheduleReleaseRetry();
            }
          }
        })
        .catch(() => scheduleReleaseRetry());
    };
    // Wait until document subresources and initial boot fetches settle before
    // installing and skipWaiting over an active prior Service Worker.
    let swStarted = false;
    const startReleaseRegistration = () => {
      if (swStarted) return;
      swStarted = true;
      window.setTimeout(registerReleaseWorker, 150);
    };
    const afterLoad = (cb) => {
      if (document.readyState === "complete") {
        cb();
        return;
      }
      window.addEventListener("load", cb, { once: true });
    };
    scheduleSwBootRegistration = () => {
      if (swBootScheduled) return;
      swBootScheduled = true;
      afterLoad(startReleaseRegistration);
    };
    afterLoad(() => {
      window.setTimeout(startReleaseRegistration, 1200);
    });
  }
  const initialPath = location.pathname.replace(/\/+$/, "") || "/";
  const shouldProbeCloudBackend = () => !location.pathname.startsWith("/share/");
  window.addEventListener("offline", () => {
    if (shouldProbeCloudBackend()) markBackendDisconnected();
    scheduleOfflineRecoveryRender();
  });
  window.addEventListener("online", () => {
    if (shouldProbeCloudBackend()) scheduleBackendRecovery(150);
    if (state.session && state.account) void loadPendingSiteMessages({ force: true });
    scheduleOfflineRecoveryFlush(350, "online");
  });
  window.addEventListener("pagehide", (event) => {
    if (visibleWorkspaceUrl) workspaces.remember(location, window.scrollY, history.state);
    // Record scroll before a disappearing in-flow capsule can move the anchor.
    if (event.persisted) statusCapsule.collapse();
    else statusCapsule.dispose();
    if (event.persisted && location.pathname === "/changelog") {
      productFeedback.clearReleasePlans();
      $("productUpdates").replaceChildren();
      $("changelogList").replaceChildren();
    }
    if (!event.persisted || !state.session) return;
    // Freeze a neutral surface into BFCache. The server may revoke the token
    // while this document is away, so a restored bitmap is not authority.
    sessionRestorePending = true;
    renderAccountUi();
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted && location.pathname === "/changelog") {
      renderChangelog();
      void showProductUpdates();
    }
    if (shouldProbeCloudBackend() && (event.persisted || !backendAvailable)) scheduleBackendRecovery(event.persisted ? 0 : 200);
    if (event.persisted && state.session && state.account) void loadPendingSiteMessages({ force: true });
    if (state.session && state.account) scheduleOfflineRecoveryFlush(250, "pageshow");
  });
  navigator.connection?.addEventListener?.("change", () => {
    if (shouldProbeCloudBackend()) scheduleBackendRecovery(300);
    if (navigator.onLine !== false) scheduleOfflineRecoveryFlush(400, "connection_change");
  });
  navigator.serviceWorker?.addEventListener?.("message", (event) => {
    if (event.data?.type === "AERIS_OFFLINE_SYNC_TRIGGER") {
      void flushOfflineRecovery({ reason: "sw_bg_sync" });
    }
  });
  subscribeAccountSessionChanges((nextSession) => {
    if (nextSession === state.session) return;
    if (!nextSession) {
      if (state.session) {
        clearSession();
        showAuth(t('journey.otherLogout'), { path: "/login", replace: true });
      }
      return;
    }
    adoptExternalAccountSession(nextSession);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") refreshStudyDate();
    if (shouldProbeCloudBackend() && document.visibilityState === "visible" && (state.session || !backendAvailable)) {
      scheduleBackendRecovery(150);
    }
    if (document.visibilityState === "visible" && state.session && state.account) {
      void loadPendingSiteMessages({ force: true });
    }
  });
  document.addEventListener("thewyj:webview-active", event => { if (event.detail?.active !== false) renderDashboard(); });
  window.setInterval(() => {
    if (shouldProbeCloudBackend() && document.visibilityState === "visible"
      && document.documentElement.dataset.androidWebActive !== "false" && navigator.onLine !== false) {
      refreshBackendState();
    }
  }, BACKEND_REFRESH_INTERVAL_MS);

  $("retrySessionRecoveryBtn").addEventListener("click", (event) =>
    withInteractionFeedback(event.currentTarget, "session-recovery-retry", async () => {
      if (isThewyjAndroidApp() && !state.session) {
        state.session = NATIVE_ACCOUNT_SESSION;
        sessionRestorePending = true;
      }
      $("sessionRecovery").dataset.recoveryState = "loading";
      $("sessionRecoveryMessage").textContent = t('journey.reconnect');
      await refreshBackendState();
      if (state.session && state.account && !sessionRestorePending) {
        await mountVerifiedCurrentRoute(state.session, false);
        return;
      }
      await routeCurrent();
      if (!$("sessionRecovery").classList.contains("hidden")) {
        if (backendAvailable && sessionRestorePending && isThewyjAndroidApp()) {
          $("sessionRecovery").dataset.recoveryState = "loading";
          $("sessionRecoveryMessage").textContent = pendingAuthMessage || t('journey.refresh');
        } else if (!backendAvailable) {
          $("sessionRecovery").dataset.recoveryState = "error";
          $("sessionRecoveryMessage").textContent = backendFailureMessage || (isThewyjAndroidApp()
            ? t('journey.device')
            : t('journey.guestRetry'));
        }
      }
    }));
  $("exitSessionRecoveryBtn")?.addEventListener("click", () => {
    if (isThewyjAndroidApp()) return;
    if (sessionRestorePending || !state.account) {
      // Allow temporary public browsing without wiping persisted login tokens.
      resetWorkspaceVisits();
      state.session = "";
      state.account = null;
      languagePreference.account('');
      sessionRestorePending = false;
      markStartupScreenPresented();
    }
    showPublicHome(true);
  });
  const roomInvitation = /^\/share\/room\/r38_[a-f0-9]{32}$/.test(initialPath);
  if (roomInvitation && !state.session && !isThewyjAndroidApp()) {
    // Restore an existing local identity before selecting its room vault.
    // Public invitations without a session still bypass all backend probes.
    const restored = await restoreDurableAccountSession();
    if (restored && !state.session) {
      state.session = restored;
      sessionRestorePending = true;
    }
  }
  const backendPromise = !state.session && (initialPath.startsWith("/share/") || initialPath === "/transfer")
    ? Promise.resolve() : refreshBackendState();
  if (!state.session && initialPath === "/transfer" && !isThewyjAndroidApp()) {
    void restoreDurableAccountSession().then((recovered) => {
      if (recovered && !state.session) adoptExternalAccountSession(recovered);
    }).catch(() => {});
  }
  void refreshCloudChangelog();
  // Determine the existing in-flow notice before revealing the first page.
  // Late insertion would push the richer public hero down after its first paint.
  maybeShowVersionNotice();
  document.documentElement.dataset.bootState='splash';

  const whenContentReady = async () => {
    await backendPromise;
    const space = state.account && workspaceForPath(currentRoutePath());
    if (space && performance.getEntriesByType("navigation")[0]?.type === "reload") {
      const visit = workspaceDestination(space);
      if (workspaceHref(visit) === location.pathname + location.search && !location.hash) pendingPopScroll = visit;
    }
    await mountVerifiedCurrentRoute();
    if (!state.session) void flushPendingRooms();
    startupMounted = true;
    scheduleSwBootRegistration();
    if (startupRevealed) document.documentElement.dataset.bootState = 'ready';
  };

  await runSplashSequence(({ reason }) => {
    startupRevealed = true;
    $("appShell").classList.remove("app-shell-pending");
    $("appShell").classList.add("app-shell-ready");
    $("appShell").setAttribute("aria-hidden", "false");
    if (!startupMounted) showStartupRecovery(reason);
    installNativeNavigation();
    installInteractionTracing();
    installMotionSystem();
    installNativeThemeBridge();
    setupResponsiveDisclosures();
    window.requestAnimationFrame(() => syncSidebarActiveIndicator(document));
    document.documentElement.dataset.bootState = startupMounted ? 'ready' : 'recovering';
  }, whenContentReady);
}

if ("indexedDB" in window) void pruneRooms().catch(() => console.warn("房间密钥清理暂不可用"));
boot().catch(() => {
  // Use the existing recovery surface; never leave a failed cosmetic startup
  // over the application or turn a failed boot into an authenticated page.
  document.documentElement.dataset.bootState='error';
  $("entryScreen")?.remove();
  $("appShell")?.classList.remove('app-shell-pending');
  $("appShell")?.classList.add('app-shell-ready');
  $("appShell")?.setAttribute('aria-hidden','false');
  showSessionRecovery(t('journey.init'),{isError:true});
});

// Presentation only; this notice grants no access or feature authority.
const aerisVisualPreview = document.getElementById("aerisPreviewNotice");
if (aerisVisualPreview) {
  const host = location.hostname;
  aerisVisualPreview.hidden = !(
    host === "thewyj-p07-ui-rc.pages.dev"
    || host.endsWith(".thewyj-p07-ui-rc.pages.dev")
    || host === "thewyj-p07-design-lab.pages.dev"
    || host.endsWith(".thewyj-p07-design-lab.pages.dev")
  );
}
