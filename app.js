import { translate, displayLanguage, formatDateTime, formatNumber } from './js/core/locale.js?release=20261219-aeris-task53-navigation';
import { messages } from './js/core/messages.js?release=20261219-aeris-task53-navigation';
import { bindMessages, installLanguage, t, setMessageText } from './js/core/i18n.js?release=20261219-aeris-task53-navigation';
import { languageKey } from './js/core/language-preference.js?release=20261219-aeris-task53-navigation';
import { pruneRooms, forgetInvitation, pendingRoomKeys } from "./js/tools/room-store.js?release=20261219-aeris-task53-navigation";
import { createSecurityCenter, loadRestrictions } from './js/account/security-center.js?release=20261219-aeris-task53-navigation';
let task27Ui = null;
let developerPortalController = null;
let developerPortalLoadPromise = null;
let unifiedSearchController = null;
let unifiedSearchLoadPromise = null;
import {
  AI_TIMEOUT_MS,
  API_GET_TIMEOUT_MS,
  API_TIMEOUT_MS,
  APP_VERSION,
  ASSET_RELEASE,
  BACKEND_REFRESH_INTERVAL_MS,
  BUSINESS_TIME_ZONE,
  STATUS_RETRY_BASE_DELAYS_MS,
  STATUS_TIMEOUT_MS,
} from "./js/core/config.js?release=20261219-aeris-task53-navigation";
import { reconcileKeyedRows } from "./js/core/keyed-list.js?release=20261219-aeris-task53-navigation";
import {
  capabilityProblems,
  detectCapabilities,
  randomId,
} from "./js/core/capabilities.js?release=20261219-aeris-task53-navigation";
import {
  classifyNetworkFailure,
  createApiClient, userErrorKey, responseMessage,
  fetchWithTimeout,
  isCanonicalSessionFailure,
  isTransientNetworkError,
  retryDelayWithJitter,
  waitForDelay,
} from "./js/core/api.js?release=20261219-aeris-task53-navigation";
import {
  createChangelogSelection,
  loadCloudChangelog,
  mergeChangelogEntries,
  staticChangelogEntries,
} from "./js/core/changelog.js?release=20261219-aeris-task53-navigation";
import { APP_ROUTE_MANIFEST, workspaceForPath, workspaceHref, navigationKey, createWorkspaceNavigation, createRouter, createNativeNavigation, nativeAppRoute } from "./js/core/router.js?release=20261219-aeris-task53-navigation";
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
} from "./js/core/session.js?release=20261219-aeris-task53-navigation";
import {
  createOfflineDraftStore,
  createOfflineOutbox,
  ALLOWED_OUTBOX_KINDS,
  getSafeStorage,
  hasStorageWriteFailure,
  loadJson,
  safeStorageSet,
} from "./js/core/storage.js?release=20261219-aeris-task53-navigation";
import { $, escapeHtml, formatLocalDateTime, writeClipboardText, jsonDiagnostic, showJsonResult } from "./js/core/ui.js?release=20261219-aeris-task53-navigation";
import { initDesignSystem, setExperienceMode, setInterfaceEnhancementsEnabled, dialogFocusTargets, focusDialog, syncWorkspaceNavigation, workspaceRouteMeta, syncWorkspaceShell, syncSidebarActiveIndicator, syncSystemNoticeLayout, closeAccountPopover, closeActiveSelectPopover } from "./js/core/design-system.js?release=20261219-aeris-task53-navigation";
import { createPublicUiPolicyController } from "./js/core/public-ui-policy.js?release=20261219-aeris-task53-navigation";
import { completeStartupSplash, canPresentWorkspace, waitForPresentation } from "./js/core/startup.js?release=20261219-aeris-task53-navigation";
import { installMotionSystem, motionDuration, prefersReducedMotion, attachSheetAdapter, syncModalScrollLock, setControlFeedbackState, getSharedToastManager, showToast, dismissToastByKey, invalidateToastContext, animateRouteViewEntrance, createAssetPrefetcher, captureFlipSnapshot, playFlipSnapshot } from "./js/core/motion.js?release=20261219-aeris-task53-navigation";
import { initPublicExperience, renderPublicPlanCatalog } from "./js/core/public-experience.js?release=20261219-aeris-task53-navigation";
import { createAndroidDownloadController } from "./js/core/download.js?release=20261219-aeris-task53-navigation";
import { createFeatureController } from "./js/core/feature-flags.js?release=20261219-aeris-task53-navigation";
import { createFeatureConsole } from "./js/core/feature-console.js?release=20261219-aeris-task53-navigation";
import { createMasteryController } from "./js/language/mastery.js?release=20261219-aeris-task53-navigation";
import { createWrongReviewController } from './js/language/wrong-review-sync.js?release=20261219-aeris-task53-navigation';
import { wrongEntryWord, wrongEntryKey, findWrongEntry } from './js/language/wrong-book.js?release=20261219-aeris-task53-navigation';
import { orderWrongReview, wrongReviewView, mergeWrongReview, wrongReviewDigest, wrongReviewSource, reviewDictationOptions } from './js/language/wrong-review.js?release=20261219-aeris-task53-navigation';
import { clearMasteryJournalAccount } from "./js/language/mastery-journal.js?release=20261219-aeris-task53-navigation";
import { masteryStorageKey, parseIssuedQuestion } from "./js/language/mastery-state.js?release=20261219-aeris-task53-navigation";
import { speakText, stopSpeech } from "./js/language/speech.js?release=20261219-aeris-task53-navigation";
import {
  loadSpeechRate,
  saveSpeechRate,
} from "./js/language/speech-rate.js?release=20261219-aeris-task53-navigation";
import { formatFinanceMoney } from "./js/finance/format.js?release=20261219-aeris-task53-navigation";
import { createLazyController, installLazyTools, createRetryableImport } from "./js/core/lazy-controller.js?release=20261219-aeris-task53-navigation";
import { createDashboardView } from "./js/core/dashboard.js?release=20261219-aeris-task53-navigation";
import { TOOLS, CATEGORY_DEFINITIONS, searchTools } from "./js/tools/catalog.js?release=20261219-aeris-task53-navigation";
import { hasFutureWorkspaceSchema, homeWidgetStorageKey, legacyHomeWidgetStorageKey } from "./js/core/home-widget-layout.js?release=20261219-aeris-task53-navigation";
import { readHomeRecord } from "./js/core/home-preferences.js?release=20261219-aeris-task53-navigation";
import {
  INTERACTION_STAGES,
  beginInteraction,
  installPerfGlobal,
  interactionTraceApi,
  withInteractionFeedback,
  withInteractionFeedbackQuiet,
} from "./js/core/perf.js?release=20261219-aeris-task53-navigation";
import { ACHIEVEMENTS, ACHIEVEMENT_TIERS, achievementMetrics as calculateAchievementMetrics } from "./js/language/achievements.js?release=20261219-aeris-task53-navigation";
import { PLAN_ID, DEFAULT_ZONE, activityStreak, countStudyDays, dayKey, dayState, editPlan, nextDayStart, planAt, shiftDay, studyWeek, validPlan } from "./js/language/study-plan.js?release=20261219-aeris-task53-navigation";
import { createPlannerView } from "./js/language/study-planner-view.js?release=20261219-aeris-task53-navigation";
import {
  formatDuration,
  sanitizeStudyRecords,
} from "./js/language/history.js?release=20261219-aeris-task53-navigation";
import {
  DEFAULT_PROFILE,
  LANGUAGE_LABELS,
  analyzeWordList,
  evaluateDictation,
  evaluateLocalMeaning,
  filterWordsByLanguage,
  formatJapaneseDictationAnswer as formatJapaneseDictationAnswerModel,
  formatWordsForInput,
  hasJapaneseKanji,
  japaneseDictationRequiresBoth as japaneseDictationRequiresBothModel,
  japaneseDictationNeedsResolution as japaneseDictationNeedsResolutionModel,
  japaneseDictationSpokenText as japaneseDictationSpokenTextModel,
  japaneseReadingFor as japaneseReadingForModel,
  japaneseWrittenFormFor as japaneseWrittenFormForModel,
  limitText,
  normalizeDictationAnswer as normalizeDictationAnswerModel,
  normalizeJapaneseReading,
  normalizeKana,
  normalizeMeaning,
  normalizePracticeMode,
  normalizeQuizLanguage,
  parseWordTextModel,
  practiceModeLabel,
  profileStorageName,
  quizLanguageLabel,
  sanitizeAccepted,
  sanitizeJapaneseReadings,
  sanitizeJapaneseWrittenForms,
  sanitizePendingAdvance,
  sanitizeProfile,
  sanitizeQuestionFeedback,
  sanitizeStoredRubric,
  trimRubricCache,
  wordIdentity,
  wordMatchesLanguage,
} from "./js/language/quiz.js?release=20261219-aeris-task53-navigation";
import { createLearningSyncAdapter } from "./js/language/sync-adapter.js?release=20261219-aeris-task53-navigation";
import { createWrongBookPdf } from "./js/language/pdf.js?release=20261219-aeris-task53-navigation";
import {
  filterWrongBookByLanguage as filterWrongBookByLanguageModel,
  mergeWrongBooks,
  removeLanguageFromWrongBook as removeLanguageFromWrongBookModel,
  sanitizeWrongBook,
  updateWrongEntry as updateWrongEntryModel,
} from "./js/language/wrong-book.js?release=20261219-aeris-task53-navigation";
import {
  accountEntitlements as accountEntitlementsModel,
  accountMembershipSummary as accountMembershipSummaryModel,
  entitlementLabel,
  hasAccountEntitlement as hasAccountEntitlementModel,
  isAdmin as isAdminModel,
  isSuperAdmin as isSuperAdminModel,
  membershipLabel,
} from "./js/membership/account.js?release=20261219-aeris-task53-navigation";
import {
  MEMBERSHIP_GOALS,
  MEMBERSHIP_PLAN_ORDER,
  membershipGoalAllowsPlan,
  membershipGoalForPlan,
  normalizedMembershipGoal,
  planDetails as planDetailsModel,
} from "./js/membership/plans.js?release=20261219-aeris-task53-navigation";
import {
  DEFAULT_PAYMENT_METHODS,
  normalizedPaymentMethod as normalizedPaymentMethodModel,
  paymentMethodLabel as paymentMethodLabelModel,
  paymentStatusLabel,
  rechargeStatusLabel,
} from "./js/membership/recharge.js?release=20261219-aeris-task53-navigation";
import {
  createAdminEmailCenter,
  loginLocationLabel,
  loginReasonLabel,
  membershipDateValue as membershipDateValueModel,
} from "./js/admin/formatters.js?release=20261219-aeris-task53-navigation";

const loadToolCatalogModule = createRetryableImport(new URL("./js/tools/catalog.js?release=20261219-aeris-task53-navigation", import.meta.url));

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
const TRIAL_MAX_QUESTIONS = 10;
const TRIAL_MAX_TEXT_CHARS = 200000;
const TRIAL_MAX_IMAGE_BYTES = 12 * 1024 * 1024;
const TRIAL_MAX_IMAGE_PIXELS = 20 * 1000 * 1000;
// Only these catalog tools have local, public equivalents. All other catalog
// entries still require an authenticated tools/access decision.
const TRIAL_BY_TOOL = new Map([
  ["text-stats", "text"],
  ["json-format", "json"],
  ["json-validate", "json"],
  ["image-compress", "image-compress"],
  ["image-format", "image-format"],
]);
const TRIAL_TOOL_IDS = new Set(["quiz", ...TRIAL_BY_TOOL.values()]);
const CHANGELOG_SEEN_KEY = "wyjChangelogSeenVersion:v1";
const FEEDBACK_TYPE_LABELS = Object.freeze({
  get feature_suggestion(){return t('admin.suggestion')},
  get tool_error(){return t('admin.toolError')},
  get page_issue(){return t('admin.pageIssue')},
  get account_issue(){return t('admin.accountIssue')},
  get new_tool(){return t('admin.newTool')},
  get other(){return t('admin.other')},
  get bug(){return t('ideas.bug')}, get ux(){return t('ideas.ux')}, get performance(){return t('ideas.performance')}, get compatibility(){return t('ideas.compatibility')}, get security(){return t('ideas.private')},
});
const FEEDBACK_STATUS_LABELS = Object.freeze({
  get confirmed(){return t('exercise.confirmed')}, get planned(){return t('view.planned')}, get active(){return t('view.building')}, get testing(){return t('view.testing')}, get fixed(){return t('ideas.fixed')}, get merged(){return t('ideas.merged')},
  get released(){return t('ideas.released')}, get paused(){return t('view.paused')}, get duplicate(){return t('ideas.duplicate')}, get closed(){return t('ideas.closed')}, get reopened(){return t('ideas.reopen')}, get information(){return t('ideas.more')},
  get pending(){return t('admin.open')},
  get viewed(){return t('admin.seen')},
  get accepted(){return t('admin.accepted')},
  get completed(){return t('admin.done')},
  get rejected(){return t('admin.rejected')},
});
const SITE_MESSAGE_TYPE_LABELS = Object.freeze({
  get normal() { return t('recoveryUI.normal'); },
  get important() { return t('recoveryUI.important'); },
  get maintenance() { return t('recoveryUI.maintenance'); },
  get account() { return t('recoveryUI.account'); },
});
const TRIAL_QUESTION_BANKS = {
  english: [
    { prompt: "你好", answers: ["hello"] },
    { prompt: "世界", answers: ["world"] },
    { prompt: "学习", answers: ["study", "learn"] },
    { prompt: "朋友", answers: ["friend"] },
    { prompt: "学校", answers: ["school"] },
    { prompt: "水", answers: ["water"] },
    { prompt: "书", answers: ["book"] },
    { prompt: "时间", answers: ["time"] },
    { prompt: "音乐", answers: ["music"] },
    { prompt: "家庭", answers: ["family"] },
  ],
  japanese: [
    { prompt: "水", answers: ["水", "みず"] },
    { prompt: "电话", answers: ["電話", "でんわ"] },
    { prompt: "学校", answers: ["学校", "がっこう"] },
    { prompt: "朋友", answers: ["友達", "ともだち"] },
    { prompt: "时间", answers: ["時間", "じかん"] },
    { prompt: "音乐", answers: ["音楽", "おんがく"] },
    { prompt: "家人", answers: ["家族", "かぞく"] },
    { prompt: "雪", answers: ["雪", "ゆき"] },
    { prompt: "花", answers: ["花", "はな"] },
    { prompt: "词语", answers: ["言葉", "ことば"] },
  ],
};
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

let resultHideTimer = null;
let nextTimer = null;
let lastSubmittedAnswer = "";
let isAnswerComposing = false;
let judgeController = null;
let backendAvailable = false;
let aiAvailable = false;
let pendingScreen = "auth";
let pendingAuthMessage = "";
let currentProject = "";
let selectedMembershipGoal = "";
let selectedRechargePlan = "";
let currentPaymentOrder = null;
let membershipPlans = [];
let showAllMembershipPlans = false;
const MEMBERSHIP_VIEWS = Object.freeze({ PLANS: "plans", CHECKOUT: "checkout", ORDERS: "orders" });
const MEMBERSHIP_CARD_FAMILIES = Object.freeze([
  {
    id: "single",
    section: "recommended",
    get title() { return t('plans.single'); },
    get subtitle() { return t('plans.singleHint'); },
    defaultPlan: "trial_single_language",
    variants: [
      { get label() { return t('plans.one'); }, planCode: "trial_single_language" },
      { get label() { return t('userAdmin.notifications'); }, planCode: "notification_archive_access" },
      { get label() { return t('search.finance'); }, planCode: "finance_monthly" },
    ],
  },
  {
    id: "tools",
    section: "recommended",
    get title() { return t('plans.tools'); },
    get subtitle() { return t('plans.toolsHint'); },
    defaultPlan: "tools_monthly",
    variants: [],
  },
  {
    id: "bilingual",
    section: "extra",
    get title() { return t('plans.dual'); },
    get subtitle() { return t('plans.dualHint'); },
    defaultPlan: "dual_language_monthly",
    variants: [
      { get label() { return t('plans.monthly'); }, planCode: "dual_language_monthly" },
      { get label() { return t('home.lifetime'); }, planCode: "japanese_lifetime" },
    ],
  },
  {
    id: "all",
    section: "recommended",
    get title() { return t('plans.full'); },
    get subtitle() { return t('plans.fullHint'); },
    defaultPlan: "all_access_lifetime",
    recommended: true,
    variants: [
      { get label() { return t('plans.monthly'); }, planCode: "all_access_monthly" },
      { get label() { return t('home.lifetime'); }, planCode: "all_access_lifetime" },
    ],
  },
]);
const membershipCardSelections = {
  single: "trial_single_language",
  tools: "tools_monthly",
  bilingual: "dual_language_monthly",
  all: "all_access_lifetime",
};
const expandedCardDetailsFamilies = new Set();
let membershipViewState = MEMBERSHIP_VIEWS.PLANS;
let membershipOrderHistory = [];
let membershipOrderHistoryLoaded = false;
let membershipOrderHistoryError = "";
let paymentMethods = [];
let selectedPaymentMethod = "";
let paymentQrObjectUrl = "";
let paymentQrController = null;
let membershipPlansPromise = null;
let membershipModalLoadSequence = 0;
let membershipModalController = null;
const ACCOUNT_TABS = ["overview", "security", "membership", "data", "preferences", "sync", "developer"];
let accountTabState = "overview";
let vocabularySearchTimer = null;
let vocabularySearchController = null;
let vocabularySearchSequence = 0;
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
let adminUsers = [];
let adminMessageTargetUsers = [];
let adminRoleCandidateUsers = [];
let adminUserPage = { page: 1, limit: 30, total: 0, has_more: false, query: "", match: "partial" };
let adminRechargeRequests = [];
let adminAuditLogs = [];
let adminLoginLogs = [];
let adminToolStats = [];
let adminToolNameMap = null;
let adminFeedback = [];
let adminMessages = [];
let adminMessageFilter = "all";
let adminNotificationDiagnosticsState = null;
let adminRoleState = null;
const adminMessageSelectedUserIds = new Set();
let adminLoadSequence = 0;
let adminUserSearchSequence = 0;
let adminUserSearchAbortController = null;
let adminEditInitialSnapshot = "";
let adminLastUpdatedAt = "";
let feedbackLoadSequence = 0;
let cloudChangelogEntries = null;
let cloudChangelogPromise = null;
let adminFeedbackSearchTimer = null;
let adminUserSearchTimer = null;
let adminMessageTargetSearchTimer = null;
let adminMessageTargetSearchSequence = 0;
let adminRoleUserSearchTimer = null;
let adminRoleUserSearchSequence = 0;
let confirmAction = null;
let confirmCancel = null;
let confirmErrorTarget = null;
let pendingSiteMessages = [];
let activeSiteMessage = null;
let siteMessageLoadPromise = null;
let siteMessageLastPollAt = 0;
const siteMessageSessionDismissed = new Set();
const siteMessagePendingDismissals = new Map();
const siteMessageOwner = () => `${state.session || ''}:${state.account?.id || ''}`;
let siteMessageQueueOwner = '';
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
let achievementFilter = "all";
let achievementToastTimer = null;
let achievementToastHideTimer = null;
let wrongActionTimer = null;
let trialImageObjectUrl = "";
const trialState = {
  tool: "quiz",
  imageMode: "compress",
  quiz: null,
};
const rejudgeInFlight = new Set();
const modalReturnFocus = new Map();
let modalClosingRoutePass = null;
const modalCloseTimers = new Map();
let rejudgeResultScrollPosition = null;
const projectRuntime = {
  english: null,
  japanese: null,
};
let backendFailureMessage = t('connection.network');
let learningSyncManager = null;
let learningSyncAccountId = "";
let applyingLearningSync = false;
let learningSyncRenderQueued = false;
let learningSyncWrongRenderPending = false;
let activeWrongRejudgeKey = "";
let learningSyncStatus = {
  status: "synced",
  label: t('planner.saved'),
  detail: "",
  pending: 0,
  server_version: 0,
};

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
      if (activeWrongRejudgeKey || editingWrongAnswer) learningSyncWrongRenderPending = true;
      else renderWrongBook();
    }
    if ($("achievementsView")?.classList.contains("active")) renderAchievements();
    if ($("studyView")?.classList.contains("active")) renderStudyDashboard();
  });
}

function applyLearningSyncRecord(record) {
  if (!state.account?.id || learningSyncAccountId !== String(state.account.id)) return;
  const parsed = learningSyncApi()?.parseRecordId(record.record_id);
  if (!parsed) return;
  const [first, second, third] = parsed.components;
  if (record.record_id === PLAN_ID || record.data_type === "test_history" || record.data_type === "daily_goal") studyCache = null;
  if (record.plan_conflict) plannerView?.message(t('planner.remote'));
  if (record.plan_invalid) plannerView?.message(t('planner.invalid'));
  if (record.history_invalid) plannerView?.message(t('planner.omitted'));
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
  plannerView?.status(learningSyncStatus);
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
    studyCache = null;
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
  studyCache = masterySummary = null;
  clearTimeout(studyMidnightTimer?.id);
  studyMidnightTimer = null;
  plannerView?.reset();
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
  await Promise.all([wrongReviewController?.sync(),masteryController?.sync()]);
}

function exportLearningSyncBackup() {
  if (!learningSyncManager?.state) return;
  try {
    downloadText(`wyj-learning-data-${Date.now()}.json`, learningSyncManager.exportBackup(), "application/json;charset=utf-8");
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
  resetWorkspaceVisits();
  feedbackLoadSequence++;
  adminFeedback = [];
  if ($("planManager")) $("planManager").open = false;
  for (const id of ["myFeedbackList","adminFeedbackList","planEditor"]) $(id)?.replaceChildren();
  document.getElementById('pkDialog')?.close();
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
  pendingSiteMessages = [];
  activeSiteMessage = null;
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

function adoptExternalAccountSession(nextSession) {
  resetWorkspaceVisits();
  document.getElementById('pkDialog')?.close();
  window.dispatchEvent(new Event("aeris-room-switch"));
  forgetInvitation();
  sessionRestorePending = true;
  stopLearningDataSync();
  releasePaymentQr();
  cancelVocabularySearch();
  if (judgeController) judgeController.abort();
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
  const name = membershipLabel(summary.code, summary.name);
  return {...summary,name};
}

function isSuperAdmin(account = state.account) {
  return isSuperAdminModel(account);
}

function isAdmin(account = state.account) {
  return isAdminModel(account);
}

function resetSiteMessageQueue() {
  siteMessageQueueOwner = siteMessageOwner();
  pendingSiteMessages = [];
  activeSiteMessage = null;
  siteMessageSessionDismissed.clear();
  siteMessagePendingDismissals.clear();
  renderSiteMessageSaveStatus();
  siteMessageLoadPromise = null;
  siteMessageLastPollAt = 0;
  closeModal("siteMessageModal", true);
}

function showNextSiteMessage() {
  if (activeSiteMessage || !state.session || !state.account) return;
  if (document.body.classList.contains("auth-transition-active")) return;
  // A background broadcast must not interrupt an existing dialog or its proof.
  if (activeBlockingModals(document).some((layer) => layer.id !== "siteMessageModal")) return;
  const next = pendingSiteMessages.find((message) => !siteMessageSessionDismissed.has(message.id));
  pendingSiteMessages = pendingSiteMessages.filter((message) => message.id !== next?.id);
  if (!next) return;
  activeSiteMessage = next;
  displaySiteMessage(next);
  $("siteMessageError").textContent = "";
  openModal("siteMessageModal");
}

function displaySiteMessage(next) {
  const advice = next.id === 'task27-mfa-advice-v1' && next.purpose === 'mfa_advice';
  if (advice) {
    $("siteMessageTitle").textContent = t('recoveryUI.mfaTitle');
    $("siteMessageBody").textContent = t('recoveryUI.mfaBody');
  } else {
    $("siteMessageTitle").textContent = next.title || t('recoveryUI.message');
    $("siteMessageBody").textContent = next.body || "";
  }
  $("siteMessageType").textContent = siteMessageTypeLabel(next.type);
  $("siteMessageType").dataset.messageType = next.type || "normal";
  $("siteMessageMeta").textContent = [
    formatLocalDateTime(next.created_at, ""),
    next.expires_at ? t('recoveryUI.expires',{time:formatLocalDateTime(next.expires_at)}) : "",
    next.requires_confirmation ? t('recoveryUI.ack') : next.purpose === 'mfa_advice' ? t('recoveryUI.advice') : t('recoveryUI.once'),
  ].filter(Boolean).join(" · ");
  $("siteMessageAcknowledgeBtn").classList.toggle("hidden", !next.requires_confirmation);
  $('siteMessageCloseBtn').textContent = next.requires_confirmation ? t('recoveryUI.later') : t('common.close');
}

async function loadPendingSiteMessages(options = {}) {
  if (!state.session || !state.account) return;
  const now = Date.now();
  if (!options.force && now - siteMessageLastPollAt < 30_000) return;
  if (siteMessageLoadPromise) return await siteMessageLoadPromise;
  siteMessageLastPollAt = now;
  const owner = siteMessageOwner();
  const request = apiGet("/api/messages/pending")
    .then((data) => {
      if (owner !== siteMessageOwner()) return;
      const existing = new Set([activeSiteMessage?.id, ...pendingSiteMessages.map((message) => message.id)]);
      for (const message of data.messages || []) {
        if (!message?.id || existing.has(message.id) || siteMessageSessionDismissed.has(message.id)) continue;
        pendingSiteMessages.push(message);
        existing.add(message.id);
      }
      showNextSiteMessage();
    })
    .catch(() => undefined)
    .finally(() => { if (siteMessageLoadPromise === request) siteMessageLoadPromise = null; });
  siteMessageLoadPromise = request;
  return await request;
}

function schedulePendingSiteMessages() {
  if (!state.session || !state.account) return;
  window.setTimeout(() => { void loadPendingSiteMessages(); }, 0);
}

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

function renderSiteMessageSaveStatus() {
  const notice = $('siteMessageSaveStatus');
  if (!notice) return;
  const values = [...siteMessagePendingDismissals.values()];
  const failures = values.filter(item => item.status === 'failed');
  const queued = values.filter(item => item.status === 'queued');
  const saving = values.some(item => item.status === 'saving');
  notice.classList.toggle('hidden', !siteMessagePendingDismissals.size);
  if (notice.dataset) {
    notice.dataset.feedbackState = failures.length ? 'error' : (saving || queued.length) ? 'pending' : 'idle';
  }
  $('siteMessageSaveText').textContent = failures.length
    ? t('recoveryUI.failedDismiss',{count:failures.length,error:failures[0].error})
    : queued.length
      ? t('recoveryUI.pendingDismiss',{count:queued.length})
      : t('recoveryUI.saving');
  const retryBtn = $('siteMessageRetryBtn');
  retryBtn.classList.toggle('hidden', !failures.length && !queued.length);
  retryBtn.disabled = saving;
  setControlFeedbackState(retryBtn, saving ? 'pending' : failures.length ? 'error' : 'idle');
  syncSystemNoticeLayout(document);
}

async function saveSiteMessageDismissal(messageId, owner = siteMessageOwner()) {
  if (owner !== siteMessageOwner() || siteMessagePendingDismissals.get(messageId)?.status === 'saving') return;
  siteMessagePendingDismissals.set(messageId, { status: 'saving' });
  renderSiteMessageSaveStatus();
  const payload = { message_id: messageId, action: 'dismiss' };
  const opId = randomId();
  if (navigator.onLine === false && owner) {
    await offlineOutbox.enqueue({
      ownerId: owner,
      kind: 'message_receipt',
      payload,
      label: t('recoveryUI.syncRead'),
      refKey: `msg_receipt:${messageId}`,
      opId,
    });
    siteMessagePendingDismissals.set(messageId, { status: 'queued' });
    renderSiteMessageSaveStatus();
    void registerOfflineBackgroundSync();
    return;
  }
  try {
    await api('/api/messages/receipt', payload, { headers: { 'X-Idempotency-Key': opId } });
    if (owner !== siteMessageOwner()) return;
    siteMessagePendingDismissals.delete(messageId);
  } catch (error) {
    if (owner !== siteMessageOwner()) return;
    if (owner && isTransientNetworkError(error)) {
      await offlineOutbox.enqueue({
        ownerId: owner,
        kind: 'message_receipt',
        payload,
        label: t('recoveryUI.syncRead'),
        refKey: `msg_receipt:${messageId}`,
        opId,
      });
      siteMessagePendingDismissals.set(messageId, { status: 'queued' });
      void registerOfflineBackgroundSync();
    } else {
      siteMessagePendingDismissals.set(messageId, { status: 'failed', error: error.message });
    }
  }
  if (owner === siteMessageOwner()) renderSiteMessageSaveStatus();
}

async function retrySiteMessageDismissals() {
  const owner = siteMessageOwner();
  for (const [id, item] of [...siteMessagePendingDismissals]) {
    if (owner !== siteMessageOwner()) return;
    if (item.status === 'failed' || item.status === 'queued') await saveSiteMessageDismissal(id, owner);
  }
}

async function dismissActiveSiteMessage() {
  const message = activeSiteMessage;
  if (!message) return;
  const owner = siteMessageOwner();
  $("siteMessageError").textContent = "";
  siteMessageSessionDismissed.add(message.id);
  activeSiteMessage = null;
  closeModal("siteMessageModal", true);
  window.setTimeout(showNextSiteMessage, 0);
  await saveSiteMessageDismissal(message.id, owner);
}

async function acknowledgeActiveSiteMessage() {
  const message = activeSiteMessage;
  if (!message) return;
  const owner = siteMessageOwner();
  const button = $("siteMessageAcknowledgeBtn");
  button.disabled = true;
  setControlFeedbackState(button, "pending");
  setInlineFeedback("siteMessageError", "idle", "");
  const payload = { message_id: message.id, action: "acknowledge" };
  const opId = randomId();
  if (navigator.onLine === false && owner) {
    await offlineOutbox.enqueue({
      ownerId: owner,
      kind: "message_receipt",
      payload,
      label: t('recoveryUI.confirm',{title:String(message.title||'').slice(0,24)||message.id}),
      refKey: `msg_receipt:${message.id}`,
      opId,
    });
    siteMessageSessionDismissed.add(message.id);
    setControlFeedbackState(button, "idle");
    if (activeSiteMessage === message) {
      activeSiteMessage = null;
      closeModal("siteMessageModal", true);
    }
    showAchievementToast(t('recoveryUI.offlineAck'), { tone: "info" });
    void registerOfflineBackgroundSync();
    window.setTimeout(showNextSiteMessage, 0);
    button.disabled = false;
    return;
  }
  try {
    await api("/api/messages/receipt", payload, { headers: { "X-Idempotency-Key": opId } });
    if (owner !== siteMessageOwner()) return;
    siteMessageSessionDismissed.add(message.id);
    setControlFeedbackState(button, "success");
    if (activeSiteMessage === message) {
      activeSiteMessage = null;
      closeModal("siteMessageModal", true);
    }
    window.setTimeout(showNextSiteMessage, 0);
  } catch (error) {
    if (owner === siteMessageOwner() && owner && isTransientNetworkError(error)) {
      await offlineOutbox.enqueue({
        ownerId: owner,
        kind: "message_receipt",
        payload,
        label: t('recoveryUI.confirm',{title:String(message.title||'').slice(0,24)||message.id}),
        refKey: `msg_receipt:${message.id}`,
        opId,
      });
      siteMessageSessionDismissed.add(message.id);
      setControlFeedbackState(button, "idle");
      if (activeSiteMessage === message) {
        activeSiteMessage = null;
        closeModal("siteMessageModal", true);
      }
      showAchievementToast(t('recoveryUI.pendingAck'), { tone: "info" });
      void registerOfflineBackgroundSync();
      window.setTimeout(showNextSiteMessage, 0);
    } else if (owner === siteMessageOwner() && activeSiteMessage === message) {
      const cancelled = error?.code === 'security_prompt_cancelled';
      setControlFeedbackState(button, cancelled ? "idle" : "error");
      setInlineFeedback("siteMessageError", cancelled ? "info" : "error", cancelled ? t('recoveryUI.cancel') : t('recoveryUI.failedAck',{error:error.message}));
    }
  } finally {
    button.disabled = false;
    if (button.getAttribute("aria-busy") === "true") setControlFeedbackState(button, "idle");
  }
}

const OFFLINE_RECOVERY_BACKOFF_MIN_MS = 1000;
let offlineRecoveryRenderTimer = null;
let offlineSyncPillTimer = null;
let offlineSyncRetryTimer = null;
let offlineRecoveryFlushTimer = null;
let offlineFlushInFlight = null;
let offlineSyncTelemetryReporter = null;
let lastOfflineSyncSuccessAt = 0;
let feedbackSubmitAttemptKey = "";

function offlineRecoveryOwner() {
  return state.session && state.account?.id ? String(state.account.id) : "";
}

function resetOfflineRecoveryRuntime() {
  window.clearTimeout(offlineRecoveryRenderTimer);
  offlineRecoveryRenderTimer = null;
  window.clearTimeout(offlineSyncPillTimer);
  offlineSyncPillTimer = null;
  window.clearTimeout(offlineSyncRetryTimer);
  offlineSyncRetryTimer = null;
  window.clearTimeout(offlineRecoveryFlushTimer);
  offlineRecoveryFlushTimer = null;
  feedbackSubmitAttemptKey = "";
  lastOfflineSyncSuccessAt = 0;
  ["feedbackTitleInput", "feedbackContent", "feedbackToolId", "feedbackErrorCode"].forEach((id) => {
    const el = $(id);
    if (el) el.value = "";
  });
  $("feedbackDraftBar")?.classList.add("hidden");
  scheduleOfflineRecoveryRender();
}

function scheduleOfflineRecoveryRender() {
  if (offlineRecoveryRenderTimer) return;
  offlineRecoveryRenderTimer = window.setTimeout(() => {
    offlineRecoveryRenderTimer = null;
    void renderOfflineRecoveryUI();
  }, 60);
}

const offlineDraftStore = createOfflineDraftStore({
  storage: localStorage,
  onChange: () => scheduleOfflineRecoveryRender(),
});

const offlineOutbox = createOfflineOutbox({
  indexedDB: typeof indexedDB !== "undefined" ? indexedDB : null,
  storage: localStorage,
  locks: typeof navigator !== "undefined" ? navigator.locks : null,
  onChange: () => scheduleOfflineRecoveryRender(),
});

async function registerOfflineBackgroundSync() {
  try {
    const reg = await navigator.serviceWorker?.ready;
    if (reg?.sync?.register) await reg.sync.register("aeris-offline-sync");
  } catch {}
}

function reportOfflineRecoveryTelemetry(errorCode, severity = "info", summary = "", meta = {}) {
  if (!offlineSyncTelemetryReporter) return;
  offlineSyncTelemetryReporter.report({
    domain: "frontend_runtime",
    stage: "offline_recovery",
    severity,
    error_code: errorCode,
    summary,
    meta: {
      component: "offline_outbox",
      online: navigator.onLine !== false && backendAvailable,
      ...meta,
    },
  });
}

function isNetworkOfflineOrDegraded() {
  return navigator.onLine === false || (Boolean(state.session) && !backendAvailable);
}

async function computeOfflineRecoverySnapshot() {
  const owner = offlineRecoveryOwner();
  const draftOwnerId = owner || "guest";
  const [queue, drafts] = await Promise.all([
    owner ? offlineOutbox.list(owner) : Promise.resolve([]),
    Promise.resolve(offlineDraftStore.list(draftOwnerId)),
  ]);
  const pending = queue.filter((item) => item.state === "queued" && !(item.attempts > 0));
  const retrying = queue.filter((item) => item.state === "queued" && item.attempts > 0);
  const syncing = queue.filter((item) => item.state === "syncing");
  const attention = queue.filter((item) => item.state === "failed");
  const synced = queue.filter((item) => item.state === "synced");
  return {
    owner,
    draftOwnerId,
    online: navigator.onLine !== false && backendAvailable,
    browserOffline: navigator.onLine === false,
    queue,
    drafts,
    pendingCount: pending.length,
    syncingCount: syncing.length,
    failedCount: retrying.length,
    attentionCount: attention.length,
    syncedCount: synced.length,
    draftCount: drafts.length,
  };
}

function offlineOpStatusLabel(item) {
  if (item.state === "syncing") return { text: t('recoveryUI.syncing'), tone: "info" };
  if (item.state === "failed") return { text: t('recoveryUI.attention'), tone: "error" };
  if (item.state === "queued" && Number(item.attempts || 0) > 0) return { text: t('recoveryUI.retry',{count:item.attempts}), tone: "warning" };
  if (item.state === "synced") return { text: t('recoveryUI.confirmed'), tone: "success" };
  return { text: isNetworkOfflineOrDegraded() ? t('recoveryUI.wait') : t('recoveryUI.pending'), tone: "warning" };
}

function offlineSpecializedModuleCards() {
  const financeSummary = financeController?.dashboardSummary?.() || {};
  const transferSummary = transferController?.dashboardSummary?.() || {};
  const learningStatus = !state.account
    ? t('recoveryUI.signedOut')
    : learningSyncStatus.label
      ? `${learningSyncStatus.label}${learningSyncStatus.pending > 0 ? ` (${learningSyncStatus.pending})` : ""}`
      : t('recoveryUI.ready');
  const wrongStatus = wrongReviewController?.status?.() || t('recoveryUI.review');
  const financeText = financeSummary.available
    ? (financeSummary.pending > 0 ? t('recoveryUI.ledgerPending',{count:financeSummary.pending}) : t('recoveryUI.ledger'))
    : t('recoveryUI.module');
  const transferText = transferSummary.active ? t('recoveryUI.transferring') : t('recoveryUI.resume');
  return [
    { name: t('recoveryUI.learning'), value: learningStatus },
    { name: t('recoveryUI.mistakes'), value: wrongStatus },
    { name: t('recoveryUI.finance'), value: financeText },
    { name: t('recoveryUI.transfer'), value: transferText },
  ];
}

async function renderOfflineRecoveryUI() {
  const snapshot = await computeOfflineRecoverySnapshot();
  if (snapshot.owner !== offlineRecoveryOwner()) return;
  const pill = $("offlineSyncStatusPill");
  const pillLabel = $("offlineSyncStatusLabel");
  if (pill && pillLabel) {
    const activeOutstanding = snapshot.pendingCount + snapshot.syncingCount + snapshot.failedCount;
    const recentlySynced = lastOfflineSyncSuccessAt > 0 && (Date.now() - lastOfflineSyncSuccessAt) < 3500;
    let label = "";
    let tone = "info";
    if (snapshot.attentionCount > 0) {
      label = t('recoveryUI.actions',{count:snapshot.attentionCount});
      tone = "error";
    } else if (snapshot.syncingCount > 0) {
      label = t('recoveryUI.syncCount',{count:snapshot.syncingCount + snapshot.pendingCount});
      tone = "info";
    } else if (snapshot.browserOffline) {
      label = activeOutstanding > 0
        ? t('recoveryUI.offlinePending',{count:activeOutstanding})
        : snapshot.draftCount > 0
          ? t('recoveryUI.localCount',{count:snapshot.draftCount})
          : t('recoveryUI.local');
      tone = "warning";
    } else if (!snapshot.online && state.session) {
      label = activeOutstanding > 0 ? t('recoveryUI.restore',{count:activeOutstanding}) : t('recoveryUI.reconnecting');
      tone = "warning";
    } else if (activeOutstanding > 0) {
      label = t('recoveryUI.queued',{count:activeOutstanding});
      tone = "warning";
    } else if (recentlySynced) {
      label = t('recoveryUI.synced');
      tone = "success";
    } else if (snapshot.draftCount > 0 && state.session) {
      label = t('recoveryUI.draftCount',{count:snapshot.draftCount});
      tone = "info";
    }

    if (label) {
      window.clearTimeout(offlineSyncPillTimer);
      offlineSyncPillTimer = null;
      pill.hidden = false;
      pill.classList.remove("hidden");
      pill.dataset.syncTone = tone;
      pillLabel.textContent = label;
    } else {
      if (!pill.hidden) {
        pill.hidden = true;
        pill.classList.add("hidden");
      }
    }
  }

  if (trialViewport && !backendRecoveryTimer && !backendRefreshPromise) {
    // The status pill can wrap the header. Let its ResizeObserver and the
    // browser's scroll anchoring settle before measuring the result again.
    const view = trialViewport;
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
      if (trialViewport === view) restoreTrialViewport();
    }));
  }
  const accBadge = $("accountOfflineQueueBadge");
  const accSummary = $("accountOfflineQueueSummary");
  const accRetryBtn = $("accountRetryOfflineQueueBtn");
  if (accBadge && accSummary) {
    const pendingTotal = snapshot.pendingCount + snapshot.syncingCount + snapshot.failedCount;
    if (snapshot.attentionCount > 0) {
      accBadge.textContent = t('recoveryUI.actions',{count:snapshot.attentionCount});
      accBadge.dataset.tone = "error";
    } else if (pendingTotal > 0) {
      accBadge.textContent = t('recoveryUI.outstanding',{count:pendingTotal});
      accBadge.dataset.tone = "warning";
    } else {
      accBadge.textContent = snapshot.draftCount > 0 ? t('recoveryUI.drafts',{count:snapshot.draftCount}) : t('recoveryUI.empty');
      accBadge.dataset.tone = "success";
    }
    accSummary.textContent = snapshot.attentionCount > 0
      ? t('recoveryUI.reviewNeeded',{attention:snapshot.attentionCount,pending:pendingTotal,drafts:snapshot.draftCount})
      : t('recoveryUI.summary',{pending:pendingTotal,drafts:snapshot.draftCount});
    if (accRetryBtn) {
      accRetryBtn.disabled = !snapshot.owner || (pendingTotal + snapshot.attentionCount === 0);
    }
  }

  const modal = $("offlineRecoveryModal");
  if (!modal || modal.classList.contains("hidden")) return;

  const netBadge = $("offlineRecoveryNetworkBadge");
  const subtitle = $("offlineRecoverySubtitle");
  if (netBadge) {
    if (snapshot.browserOffline) {
      netBadge.textContent = t('recoveryUI.offline');
      netBadge.dataset.tone = "warning";
    } else if (!snapshot.online && state.session) {
      netBadge.textContent = t('recoveryUI.unavailable');
      netBadge.dataset.tone = "warning";
    } else {
      netBadge.textContent = t('recoveryUI.online');
      netBadge.dataset.tone = "success";
    }
  }
  if (subtitle) {
    subtitle.textContent = snapshot.owner
      ? t('recoveryUI.explain')
      : t('recoveryUI.login');
  }

  const retryAllBtn = $("offlineSyncRetryAllBtn");
  const clearDoneBtn = $("offlineSyncClearDoneBtn");
  const actionableCount = snapshot.pendingCount + snapshot.failedCount + snapshot.attentionCount;
  if (retryAllBtn) retryAllBtn.disabled = !snapshot.owner || actionableCount === 0;
  if (clearDoneBtn) clearDoneBtn.disabled = !snapshot.owner || snapshot.syncedCount === 0;

  const outboxMeta = $("offlineOutboxCountMeta");
  if (outboxMeta) outboxMeta.textContent = t('recoveryUI.records',{count:snapshot.queue.length});

  const outboxList = $("offlineOutboxList");
  if (outboxList) {
    if (!snapshot.queue.length) {
      outboxList.innerHTML = `<p class="dashboard-empty">${escapeHtml(t('recoveryUI.noQueue'))}</p>`;
    } else {
      outboxList.innerHTML = snapshot.queue.slice().reverse().map((item) => {
        const meta = offlineOpStatusLabel(item);
        const title = item.label || ALLOWED_OUTBOX_KINDS[item.kind]?.label || item.kind;
        const canRetry = item.state === "failed" || item.state === "queued";
        const canDiscard = item.state !== "syncing";
        return `<article class="offline-op-row" data-offline-op-id="${escapeHtml(item.op_id)}">
          <div class="offline-op-main">
            <div class="offline-op-title-row">
              <strong>${escapeHtml(title)}</strong>
              <span class="offline-state-pill" data-tone="${escapeHtml(meta.tone)}">${escapeHtml(meta.text)}</span>
            </div>
            <p class="offline-op-meta">${escapeHtml(t('recoveryUI.updated'))}${escapeHtml(formatLocalDateTime(new Date(item.updated_at).toISOString()))}${item.state === "synced" && item.synced_at ? t('recoveryUI.cloud') : ""}</p>
            ${item.last_error_message ? `<p class="offline-op-error">${escapeHtml(item.last_error_message)}</p>` : ""}
          </div>
          <div class="offline-op-actions">
            ${canRetry ? `<button class="button-secondary" type="button" data-offline-retry="${escapeHtml(item.op_id)}">${escapeHtml(t('common.retry'))}</button>` : ""}
            ${canDiscard ? `<button class="button-ghost" type="button" data-offline-discard="${escapeHtml(item.op_id)}">${item.state === "synced" ? t('clip.remove') : t('recoveryUI.discard')}</button>` : ""}
          </div>
        </article>`;
      }).join("");
    }
  }

  const moduleGrid = $("offlineModuleGrid");
  if (moduleGrid) {
    moduleGrid.innerHTML = offlineSpecializedModuleCards().map((card) =>
      `<div class="offline-module-card"><dt>${escapeHtml(card.name)}</dt><dd>${escapeHtml(card.value)}</dd></div>`,
    ).join("");
  }

  const draftsList = $("offlineDraftsList");
  if (draftsList) {
    if (!snapshot.drafts.length) {
      draftsList.innerHTML = `<p class="dashboard-empty">${escapeHtml(t('recoveryUI.noDrafts'))}</p>`;
    } else {
      draftsList.innerHTML = snapshot.drafts.map((draft) => `<article class="offline-op-row" data-offline-draft-id="${escapeHtml(draft.id)}">
        <div class="offline-op-main">
          <div class="offline-op-title-row">
            <strong>${escapeHtml(draft.label || draft.kind || t('recoveryUI.draft'))}</strong>
            <span class="offline-state-pill" data-tone="warning">${escapeHtml(t('recoveryUI.notSent'))}</span>
          </div>
          <p class="offline-op-meta">${escapeHtml(t('recoveryUI.saved'))}${escapeHtml(formatLocalDateTime(new Date(draft.updated_at).toISOString()))}</p>
        </div>
        <div class="offline-op-actions">
          ${draft.kind === "temporary_room" && typeof draft.data?.message === "string" ?
            `<button class="button-ghost" type="button" data-copy-old-room-draft="${escapeHtml(draft.id)}">${escapeHtml(t('recoveryUI.copy'))}</button>` : ""}
          <button class="button-ghost" type="button" data-offline-draft-discard="${escapeHtml(draft.id)}">${escapeHtml(t('recoveryUI.clearDraft'))}</button>
        </div>
      </article>`).join("");
    }
  }
}

let roomRecoveryBusy = false;
let roomRetryTimer;
async function flushPendingRooms() {
  if (roomRecoveryBusy || !navigator.onLine || document.hidden || sessionRestorePending || !window.indexedDB) return;
  const account = accountStorageId();
  const session = state.session;
  if (Boolean(session) !== Boolean(state.account?.id)) return;
  const current = () => session === state.session && account === accountStorageId() && !sessionRestorePending;
  roomRecoveryBusy = true;
  window.clearTimeout(roomRetryTimer);
  try {
    const keys = await pendingRoomKeys(account);
    if (!keys.length || !current()) return;
    const { resumeRoomQueue } = await import("./js/tools/room-client.js?release=20261219-aeris-task53-navigation");
    const retry = await resumeRoomQueue(keys, session ? accountApi : publicApi, current);
    if (retry && current()) roomRetryTimer = window.setTimeout(flushPendingRooms, 60000);
  } catch {
    console.warn("房间待发队列暂不可用");
  } finally {
    roomRecoveryBusy = false;
  }
}

async function flushOfflineRecovery({ force = false, reason = "auto" } = {}) {
  void flushPendingRooms();
  const ownerId = offlineRecoveryOwner();
  if (!ownerId) {
    scheduleOfflineRecoveryRender();
    return null;
  }
  if (!force && isNetworkOfflineOrDegraded()) {
    scheduleOfflineRecoveryRender();
    return null;
  }
  if (offlineFlushInFlight) return offlineFlushInFlight;
  void dashboardView?.recoverPreferences?.(ownerId);

  const flushTask = (async () => {
    window.clearTimeout(offlineSyncRetryTimer);
    offlineSyncRetryTimer = null;
    const summary = await offlineOutbox.flush(ownerId, {
      force,
      isActiveOwner: () => offlineRecoveryOwner() === ownerId,
      execute: (path, payload, options) => {
        if (offlineRecoveryOwner() !== ownerId) {
          const err = new Error(t('recoveryUI.switched'));
          err.code = "account_changed";
          throw err;
        }
        return api(path, payload, options);
      },
      classifyError: (error) => classifyNetworkFailure(error, error?.status, error?.data || { code: error?.code }),
      onItemSynced: async (item, result) => {
        if (item.kind === "message_receipt") {
          const msgId = item.payload?.message_id;
          if (msgId) {
            siteMessagePendingDismissals.delete(msgId);
            siteMessageSessionDismissed.add(msgId);
            renderSiteMessageSaveStatus();
          }
        } else if (item.kind === "notification_read") {
          task27Ui?.onOutboxSynced?.(item, result);
        } else if (item.kind === "tool_config_save") {
          window.WYJWorkflows?.onOutboxSynced?.(item, result);
          window.WYJTools?.onOutboxSynced?.(item, result);
        } else if (["tool_config_delete", "tool_favorite", "tool_recent", "tool_history_clear"].includes(item.kind)) {
          window.WYJTools?.onOutboxSynced?.(item, result);
        } else if (item.kind === "feedback_submit" || item.kind === "feedback_vote") {
          const modal = $("feedbackModal");
          if (modal && !modal.classList.contains("hidden")) {
            void Promise.allSettled([loadMyFeedback(), loadFeatureVoting()]);
          }
        } else if (item.kind === "clipboard_send" || item.kind === "clipboard_receipt") {
          clipboardController?.onOutboxSynced?.(item, result);
          dashboardView?.refreshClipboard();
        }
      },
    });

    if (summary.haltedReason === "auth_invalid" && offlineRecoveryOwner() === ownerId) {
      scheduleBackendRecovery(0);
    }
    if (summary.synced > 0 && summary.pending === 0 && summary.failed === 0) {
      lastOfflineSyncSuccessAt = Date.now();
      window.setTimeout(() => scheduleOfflineRecoveryRender(), 3600);
    }
    if (summary.nextRetryMs > 0 && !isNetworkOfflineOrDegraded() && offlineRecoveryOwner() === ownerId) {
      const waitMs = Math.max(OFFLINE_RECOVERY_BACKOFF_MIN_MS, summary.nextRetryMs);
      offlineSyncRetryTimer = window.setTimeout(() => {
        offlineSyncRetryTimer = null;
        void flushOfflineRecovery({ reason: "backoff_retry" });
      }, waitMs);
    }
    if (summary.synced > 0 || summary.failed > 0 || summary.deferred > 0) {
      if (summary.failed > 0 && navigator.onLine !== false && offlineRecoveryOwner() === ownerId) {
        const failedRows = (await offlineOutbox.list(ownerId)).filter((item) => item.state === "failed");
        const firstFailed = failedRows[0];
        if (firstFailed) {
          void api("/api/notifications/sync-event", {
            status: "failed",
            ref_key: String(firstFailed.ref_key || firstFailed.kind || "outbox").slice(0, 80),
            label: String(firstFailed.label || ALLOWED_OUTBOX_KINDS[firstFailed.kind]?.label || t('recoveryUI.operation')).slice(0, 80),
            error_code: String(firstFailed.last_error_code || "").slice(0, 64),
          }).catch(() => {});
        }
      }
      reportOfflineRecoveryTelemetry(
        summary.haltedReason && summary.haltedReason !== "ok" ? `outbox_${summary.haltedReason}` : "outbox_flushed",
        summary.failed > 0 ? "warn" : "info",
        `offline_outbox:${reason}:synced=${summary.synced},pending=${summary.pending},failed=${summary.failed}`,
        {
          sync_state: summary.failed > 0 ? "failed" : summary.pending > 0 ? "pending" : "synced",
          queue_depth: summary.pending + summary.failed,
          backlog_count: summary.pending,
          retry_count: summary.deferred,
        },
      );
    }
    scheduleOfflineRecoveryRender();
    return summary;
  })();

  offlineFlushInFlight = flushTask;
  try {
    return await flushTask;
  } finally {
    if (offlineFlushInFlight === flushTask) offlineFlushInFlight = null;
  }
}

function scheduleOfflineRecoveryFlush(delayMs = 150, reason = "scheduled") {
  if (offlineRecoveryFlushTimer) window.clearTimeout(offlineRecoveryFlushTimer);
  offlineRecoveryFlushTimer = window.setTimeout(() => {
    offlineRecoveryFlushTimer = null;
    void flushOfflineRecovery({ reason });
  }, Math.max(0, Number(delayMs) || 0));
}

function openOfflineRecoveryModal() {
  openModal("offlineRecoveryModal");
  void renderOfflineRecoveryUI();
}


function applyAccount(account) {
  const previousAccountId = String(state.account?.id || "");
  const nextAccountId = String(account?.id || "");
  if (previousAccountId && (previousAccountId !== nextAccountId ||
      ["entitlements","revoked_entitlements","membership_summary","membership_state_unavailable","role"].some(
        key => JSON.stringify(state.account[key]) !== JSON.stringify(account?.[key])))) {
    dashboardView?.hide();
  }
  if (previousAccountId !== nextAccountId) {
    window.dispatchEvent(new Event("aeris-room-switch"));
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
  if (state.account && !learningSyncAccountId) startLearningDataSync();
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

function setAdminKpi(id, value, status = "ready") {
  const el = $(id);
  if (!el) return;
  const text = String(value);
  if (el.textContent !== text) el.textContent = text;
  el.dataset.state = status;
}

function resetAdminKpis() {
  for (const id of ["adminKpiUsers", "adminKpiRecharge", "adminKpiAudit", "adminKpiLoginFailed"]) {
    setAdminKpi(id, t('admin.pending'), "pending");
  }
}

function updateAdminLastUpdated(timestamp = new Date()) {
  const el = $("adminLastUpdated");
  if (!el) return;
  adminLastUpdatedAt = formatLocalDateTime(timestamp, "");
  el.textContent = adminLastUpdatedAt ? t('ledger.lastSync',{time:adminLastUpdatedAt}) : t('admin.noSync');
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

function renderAccountUi() {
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
  if (siteMessageQueueOwner !== siteMessageOwner()) resetSiteMessageQueue();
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
  const summary = accountMembershipSummary(account);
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
  if ($("sidebarAccountPlan")) {
    const membershipLabelText = summary.code === 'free' ? t('home.standard') : planDisplayName(summary.code,summary.name || summary.label) || t('home.standard');
    if (!account) $("sidebarAccountPlan").textContent = t('recoveryUI.signedOut');
    else if (isSuperAdmin(account)) $("sidebarAccountPlan").textContent = t('plans.siteOwner');
    else if (isAdmin(account)) $("sidebarAccountPlan").textContent = summary.active ? t('journey.admin',{a:membershipLabelText}) : t('search.administrator');
    else $("sidebarAccountPlan").textContent = membershipLabelText;
  }
  const unreadEl = $("notificationUnreadCount");
  const menuBadgeEl = $("menuNotificationBadge");
  if (menuBadgeEl && unreadEl) {
    const unreadText = unreadEl.textContent?.trim() || "";
    menuBadgeEl.textContent = unreadText;
    menuBadgeEl.classList.toggle("hidden", unreadEl.classList.contains("hidden") || !unreadText);
  }
  refreshWorkspaceShell();
  if (!account) resetAdminKpis();
  badge.textContent = account ? `${account.display_name || account.username}` : t('recoveryUI.signedOut');
  $("membershipBtn")?.classList.toggle("hidden", !account);
  $("feedbackBtn")?.classList.toggle("hidden", !account);
  $("accountBtn")?.classList.toggle("hidden", !account);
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
  if (target === "security" && state.session && state.account) {
    void task27Ui?.loadInlineSecurity?.();
  }
  if (target === "developer" && state.session && state.account) {
    void ensureDeveloperPortalController().then((ctrl) => ctrl?.refresh?.());
  }
  if (target === "membership" && state.session && state.account) {
    renderAccountMembershipTab();
    void loadAccountMembershipOrders();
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
    if (membershipOrderHistoryError) {
      ordersBox.innerHTML = `<p class="meta-line">${escapeHtml(membershipOrderHistoryError)}</p>`;
    } else if (!membershipOrderHistoryLoaded) {
      ordersBox.innerHTML = `<p class="meta-line">${escapeHtml(t('checkout.loading'))}</p>`;
    } else if (!membershipOrderHistory.length) {
      ordersBox.innerHTML = `<p class="meta-line">${escapeHtml(t('checkout.noOrders'))}</p>`;
    } else {
      ordersBox.innerHTML = `<h3 class="account-subsection-title">${escapeHtml(t('checkout.recent',{count:Math.min(membershipOrderHistory.length,5)}))}</h3>
        <div class="account-order-preview-list">${membershipOrderHistory.slice(0, 5).map((item) => {
          const amount = `${(Number(item.amount_cents || 0) / 100).toFixed(2)} ${item.currency || "CNY"}`;
          return `<div class="account-order-preview-row">
            <div><strong>${escapeHtml(planDisplayName(item.plan_code,item.plan_name))}</strong><small>${escapeHtml(item.order_number || "-")} · ${escapeHtml(formatLocalDateTime(item.created_at, ""))}</small></div>
            <div class="account-order-preview-meta"><span>${escapeHtml(amount)}</span><span class="status-badge">${escapeHtml(paymentStatusLabel(item.status))}</span></div>
          </div>`;
        }).join("")}</div>`;
    }
  }
}

async function loadAccountMembershipOrders() {
  if (!state.session || !state.account) return;
  try {
    const data = await apiGet("/api/recharge/mine");
    membershipOrderHistory = Array.isArray(data.requests) ? data.requests : [];
    membershipOrderHistoryLoaded = true;
    membershipOrderHistoryError = "";
  } catch (error) {
    membershipOrderHistoryError = error?.message || t('checkout.ordersError');
  }
  renderAccountMembershipTab();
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
  const manager = owner && owner === learningSyncAccountId ? learningSyncManager : null;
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

function changelogEntries() {
  // Reviewed static content wins if a stale API copy has the same build ID;
  // remote-only history is still merged and sorted by release date/version.
  return mergeChangelogEntries(staticChangelogEntries(window), cloudChangelogEntries || []);
}

const changelogSelection = createChangelogSelection();
const changelogArticleId = (build) => `changelog-${encodeURIComponent(build)}`;

function refreshCloudChangelog() {
  if (cloudChangelogPromise) return cloudChangelogPromise;
  cloudChangelogPromise = loadCloudChangelog()
    .then((entries) => {
      cloudChangelogEntries = entries;
      renderChangelog();
      renderLatestUpdate();
      return entries;
    })
    .catch(() => changelogEntries());
  return cloudChangelogPromise;
}

function latestChangelog() {
  return changelogEntries()[0] || null;
}

function formatChangelogItemMarkup(text) {
  const source = String(text || "");
  let result = "";
  let cursor = 0;
  const codePattern = /`([^`]+)`/g;
  let match;
  while ((match = codePattern.exec(source))) {
    if (match.index > cursor) {
      result += escapeHtml(source.slice(cursor, match.index));
    }
    result += `<code>${escapeHtml(match[1])}</code>`;
    cursor = match.index + match[0].length;
  }
  if (cursor < source.length) {
    result += escapeHtml(source.slice(cursor));
  }
  return result;
}

function changelogSectionMarkup(label, items) {
  if (!Array.isArray(items) || !items.length) return "";
  return `<section><h3>${escapeHtml(label)}</h3><ul>${items.map((item) => `<li>${formatChangelogItemMarkup(item)}</li>`).join("")}</ul></section>`;
}

let changelogError = "";

function changelogHeadline(title) {
  return title.replace(/\bTask\s*\d+[a-z]?\s*/gi, "").replace(/\s*—\s*—\s*/g, " — ").trim() || title;
}

// Only translate reviewed release entries. Remote-only history and administrator text remain intact.
function releaseNotes(entry) {
  if (entry.build === '2026-12-19-aeris-motion') return {
    ...entry, title:t('release.motion'), improvements:[t('release.motionDetail')],
  };
  if (entry.build === '2026-12-13-aeris-moderation44') return {
    ...entry, title:t('release.moderation'), features:[t('release.appeals'),t('release.review')],
    improvements:[t('release.expiry')], security:[t('release.telegram')],
  };
  if (entry.build === '2026-12-12-aeris-owner-hotfix') return {
    ...entry, title:t('release.hotfix'), improvements:[t('release.drag')], fixes:[t('release.invite'),t('release.battle')],
  };
  return entry;
}

function renderChangelog() {
  const list = $("changelogList");
  const entries = changelogEntries();
  if (!list) return;
  const error = changelogError;
  list.setAttribute("aria-busy", "false");
  list.innerHTML = entries.map(releaseNotes).map((entry) => `<article id="${escapeHtml(changelogArticleId(entry.build))}">
    <header class="changelog-entry-header"><time datetime="${escapeHtml(entry.date)}">${escapeHtml(String(entry.date || "").replaceAll("-", "/"))}</time><a href="#${encodeURIComponent(changelogArticleId(entry.build))}" data-changelog-select="${escapeHtml(entry.build)}">v${escapeHtml(entry.version)}</a>
      <button type="button" class="button-ghost" data-copy-version="${escapeHtml(entry.version)}">${escapeHtml(t('entitlement.version'))}</button></header>
    <div class="changelog-entry-content"><h2>${escapeHtml(changelogHeadline(entry.title))}</h2><div class="changelog-sections">
      ${changelogSectionMarkup(t("release.features"), entry.features)}
      ${changelogSectionMarkup(t("release.improvements"), entry.improvements)}
      ${changelogSectionMarkup(t("release.fixes"), entry.fixes)}
      ${changelogSectionMarkup(t("release.security"), entry.security)}
    </div></div>
  </article>`).join("") || `<p class="dashboard-empty">${escapeHtml(error ? t('release.failed',{error}) : t('release.empty'))}</p>`;
  list.querySelectorAll("[data-copy-version]").forEach((button) => button.addEventListener("click", async () => {
    button.textContent = await writeClipboardText(button.dataset.copyVersion) ? t("share.copied") : t("release.copyError");
  }));
  list.querySelectorAll("[data-changelog-select]").forEach((link) => link.addEventListener("click", (event) => {
    event.preventDefault();
    if (!changelogSelection.choose(link.dataset.changelogSelect, changelogEntries())) return;
    history.replaceState(history.state, "", `/changelog#${encodeURIComponent(changelogArticleId(link.dataset.changelogSelect))}`);
    resetChangelogScroll();
  }));
  renderReleaseLinks();
  const latest = latestChangelog();
  if ($("changelogCurrentVersion")) $("changelogCurrentVersion").textContent = latest ? `v${latest.version}` : APP_VERSION;
  if ($("siteVersionLabel")) $("siteVersionLabel").textContent = latest ? `v${latest.version}` : APP_VERSION;
}

function renderLatestUpdate() {
  return latestChangelog();
}

function maybeShowVersionNotice() {
  if (location.pathname.startsWith("/share/")) return;
  const latest = latestChangelog();
  const notice = $("versionNotice");
  if (!latest || !notice || localStorage.getItem(CHANGELOG_SEEN_KEY) === latest.build) return;
  $("versionNoticeTitle").textContent = t('news.current',{version:latest.version});
  $("versionNoticeMessage").textContent = changelogHeadline(releaseNotes(latest).title).replace(/^Aeris V[\d.]+ — /i, "");
  notice.classList.remove("hidden");
  syncSystemNoticeLayout(document);
}

function dismissVersionNotice() {
  const latest = latestChangelog();
  if (latest) safeStorageSet(localStorage, CHANGELOG_SEEN_KEY, latest.build);
  $("versionNotice")?.classList.add("hidden");
  syncSystemNoticeLayout(document);
}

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

const PLAN_STATES = { get planned(){return t('view.planned')}, get active(){return t('view.building')}, get testing(){return t('view.testing')}, get live(){return t('view.live')}, get paused(){return t('view.paused')} };
const PLAN_FIELDS = ["title","description","module","state","eta","release_key"];
function productOptions(labels, selected) {
  return Object.entries(labels).map(([value,label]) => `<option value="${escapeHtml(value)}" ${selected === value ? "selected" : ""}>${escapeHtml(label)}</option>`).join("");
}
// Translate only the two reviewed seed records, never edited roadmap text.
function publicPlanCopy(item) {
  const seed = item.id === 'room-files' ? ['toolsUI.roomTitle','releasePlan.roomTitle','releasePlan.roomBody']
    : item.id === 'workflow' ? ['nav.workflows','releasePlan.workflowTitle','releasePlan.workflowBody'] : null;
  if (!seed || item.module !== messages[seed[0]][0] || item.title !== messages[seed[1]][0] || item.description !== messages[seed[2]][0]) return item;
  return {...item,module:t(seed[0]),title:t(seed[1]),description:t(seed[2])};
}

function planMarkup(item) {
  return `<article class="plan-row"><small>${escapeHtml(item.module)} · ${escapeHtml(PLAN_STATES[item.state])}</small>
    <h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.description)}</p>
    <small>${escapeHtml([item.eta && t('view.eta',{time:item.eta}), item.release_key, item.updated_at && t('view.updated',{time:formatLocalDateTime(item.updated_at)})].filter(Boolean).join(" · "))}</small></article>`;
}

let publicReleasePlans = [];
function renderReleaseLinks() {
  for (const entry of changelogEntries()) {
    const linked = publicReleasePlans.filter(item => item.release_key === "Web " + entry.version);
    const article = document.getElementById(changelogArticleId(entry.build));
    if (!linked.length || !article) continue;
    const a = document.createElement("a");
    a.href = "/changelog?view=roadmap";
    a.textContent = t('releasePlan.roadmap')+' · '+linked.map(item => publicPlanCopy(item).title).join(displayLanguage()==='en'?', ':'、');
    article.querySelector(".changelog-entry-content").append(a);
  }
}

let refreshProductLabels;
async function showProductUpdates() {
  refreshProductLabels=null;
  const root = $("productUpdates");
  root.onchange = null;
  const view = new URLSearchParams(location.search).get("view");
  const plans = view === "roadmap", android = view === "android";
  root.classList.toggle("hidden", !plans && !android);
  $("changelogList").classList.toggle("hidden", plans || android);
  $("changelogTitle").textContent = plans ? t('news.roadmap') : android ? t('view.android') : t('home.recent');
  $("changelogTitle").nextElementSibling.classList.toggle("hidden", plans || android);
  root.textContent = t('view.loading');
  try {
    if (android) {
      const { app } = await requestJsonGet("/api/app/config");
      if (new URLSearchParams(location.search).get('view')!==view) return;
      refreshProductLabels=()=>{
        $('changelogTitle').textContent=t('view.android');
        root.innerHTML = window.WYJ_ANDROID_RELEASES.map(entry => {
          const current = app.latest_version_name === entry.versionName && app.latest_version_code === entry.versionCode
            && app.apk_sha256 === entry.apkSha256;
          return `<article class="plan-row"><small>Android · ${current ? t('view.stable') : t('view.older')} · ${escapeHtml(entry.releaseDate)}</small>
            <h2>${escapeHtml(entry.versionName)} (${entry.versionCode})</h2>
            <p>${escapeHtml(entry.releaseNotes)}</p>${current ? `<a href="/download">${escapeHtml(t('view.go'))}</a>` : ""}</article>`;
        }).join("");
      };
      refreshProductLabels();
      return;
    }
    const { items, legacy_only } = await requestJsonGet("/api/roadmap");
    if (legacy_only) {
      root.textContent = t('releasePlan.legacy');
      return;
    }
    if (currentRoutePath() !== "/changelog" || new URLSearchParams(location.search).get("view") !== view) return;
    if (!plans) {
      publicReleasePlans = items;
      renderReleaseLinks();
      return;
    }
    const modules = [...new Set(items.map(item => item.module))];
    const moduleLabel = name => {
      const same=items.filter(item=>item.module===name);
      return same.every(item=>publicPlanCopy(item)!==item) ? publicPlanCopy(same[0]).module : name;
    };
    root.innerHTML = `<div class="product-controls">
      <select aria-label="${escapeHtml(t('view.stage'))}">${productOptions({"":t('ledger.allStates'),...PLAN_STATES})}</select>
      <select aria-label="${escapeHtml(t('view.module'))}">${productOptions({"":t('view.all'),...Object.fromEntries(modules.map(m=>[m,moduleLabel(m)]))})}</select>
      <select aria-label="${escapeHtml(t('view.sort'))}"><option>${escapeHtml(t('view.latest'))}</option><option>${escapeHtml(t('view.byStatus'))}</option></select>
      </div><div class="plan-list"></div><p class="meta-line">${escapeHtml(t('view.note'))}</p>`;
    const [stage,module,order] = root.querySelectorAll("select");
    const render = () => {
      const list = items.filter(item => (!stage.value || item.state === stage.value) && (!module.value || item.module === module.value));
      const states = Object.keys(PLAN_STATES);
      if (order.selectedIndex) list.sort((a,b)=>states.indexOf(a.state)-states.indexOf(b.state));
      root.querySelector(".plan-list").innerHTML = list.map(item=>planMarkup(publicPlanCopy(item))).join("") || t('view.empty');
    };
    root.onchange = render;
    refreshProductLabels=()=>{
      $('changelogTitle').textContent=t('news.roadmap');
      stage.setAttribute('aria-label',t('view.stage'));
      module.setAttribute('aria-label',t('view.module'));
      order.setAttribute('aria-label',t('view.sort'));
      for(const option of stage.options) option.textContent=PLAN_STATES[option.value]||t('ledger.allStates');
      for(const option of module.options) option.textContent=option.value ? moduleLabel(option.value) : t('view.all');
      order.options[0].textContent=t('view.latest');
      order.options[1].textContent=t('view.byStatus');
      render();
    };
    render();
  } catch (error) { root.textContent = error.message; }
}

function feedbackTimeline(item) {
  return `<details class="receipt"><summary>${escapeHtml(t('ideas.history'))}${escapeHtml(formatLocalDateTime(item.updated_at))}</summary>
    ${item.roadmap ? `<a href="/changelog?view=roadmap">${escapeHtml(item.roadmap)}</a>` : ""}
    ${(item.timeline || []).map(entry => entry.stage === "supplement"
      ? `<div class="plan-row"><small>${escapeHtml(t('ideas.details'))}${escapeHtml(formatLocalDateTime(entry.at))}</small><p>${escapeHtml(entry.reply)}</p></div>`
      : `<div class="plan-row"><small>${escapeHtml(formatLocalDateTime(entry.at))} · ${escapeHtml(feedbackStatusLabel(entry.stage))} ${escapeHtml(entry.version)}</small>
      ${entry.reply ? `<p>${escapeHtml(t('ideas.admin'))}${escapeHtml(entry.reply)}</p>` : ""}</div>`).join("")}
    <small>${escapeHtml(t('ideas.submitted'))}${escapeHtml(formatLocalDateTime(item.created_at))}</small></details>`;
}

async function loadPlanEditor(selected = "", message = "") {
  const root = $("planEditor");
  const owner = state.account?.id;
  root.textContent = t('view.loading');
  try {
    const { items, releases, history } = await apiGet("/api/admin/roadmap");
    if (!isAdmin(state.account) || state.account.id !== owner) return;
    const item = items.find(row => row.id === selected) || {};
    root.innerHTML = `<label>${escapeHtml(t('ideas.item'))}<select id="planPick">${productOptions({"":t('admin.draft'),...Object.fromEntries(items.map(row=>[row.id,(row.published ? t('ideas.public') : t('ideas.draft'))+row.title]))},selected)}</select></label>
      <form class="stack-form" id="editPlan">
        <label>${escapeHtml(t('ideas.feature'))}<input name="title" required maxlength="100"></label>
        <label>${escapeHtml(t('ideas.description'))}<textarea name="description" required maxlength="600"></textarea></label>
        <div class="product-controls"><label>${escapeHtml(t('search.module'))}<input name="module" required maxlength="40"></label>
        <label>${escapeHtml(t('ledger.status'))}<select name="state">${productOptions(PLAN_STATES)}</select></label>
        <label>${escapeHtml(t('ideas.stage'))}<input name="eta" maxlength="40"></label>
        <label>${escapeHtml(t('ideas.version'))}<select name="release_key">${productOptions({"":t('common.none'),...Object.fromEntries(releases.map(r=>[r,r]))})}</select></label></div>
        <label>${escapeHtml(t('ideas.internal'))}<textarea name="internal" maxlength="2000"></textarea></label>
        <div class="product-controls"><button type="button" id="previewPlan">${escapeHtml(t('ideas.preview'))}</button>
        ${item.published ? `<button value="withdraw" formnovalidate>${escapeHtml(t('ideas.withdraw'))}</button>` : `<button value="draft">${escapeHtml(t('ideas.saveDraft'))}</button>`}
        ${item.id ? `<button type="submit" value="publish">${escapeHtml(t('ideas.confirm'))}</button>` : ""}</div>
      </form><div id="planPreview"></div><p role="status" id="planStatusText"></p>
      <details><summary>${escapeHtml(t('ideas.activity'))}</summary>${history.filter(h=>h.target_id===selected).map(h=>`<p>${escapeHtml(formatLocalDateTime(h.created_at))} · ${escapeHtml(({roadmap_publish:t('ideas.publish'),roadmap_draft:t('ideas.saveDraft'),roadmap_withdraw:t('ideas.withdraw')})[h.action])}</p>`).join("")}</details>`;
    root.querySelector("#planStatusText").textContent = message;
    root.querySelector("#planPick").onchange = event => loadPlanEditor(event.target.value);
    const form = root.querySelector("#editPlan");
    for (const key of [...PLAN_FIELDS,"internal"]) if (item[key]) form.elements.namedItem(key).value = item[key];
    const preview = () => {
      const data = Object.fromEntries(new FormData(form));
      root.querySelector("#planPreview").innerHTML = planMarkup(data);
      return data;
    };
    root.querySelector("#previewPlan").onclick = preview;
    form.onsubmit = async event => {
      event.preventDefault();
      const action = event.submitter?.value;
      if (!action) return;
      const data = preview();
      if (action === "publish" && !window.confirm(t('ideas.publishHint')+'\n'+PLAN_FIELDS.map(k=>data[k]).join("\n"))) return;
      if (action === "withdraw" && !window.confirm(t('ideas.undoHint'))) return;
      event.submitter.disabled = true;
      root.querySelector("#planStatusText").textContent = t('ideas.saving');
      try {
        const result = await api("/api/admin/roadmap",{ ...data, id:item.id, revision:item.revision, action, confirm:action==="publish" });
        await loadPlanEditor(result.id,t('ideas.saved'));
      } catch(error) { root.querySelector("#planStatusText").textContent = error.message; }
      finally { event.submitter.disabled = false; }
    };
  } catch(error) { root.textContent = error.message; }
}

let mineOffset = 0, adminOffset = 0;
function bindProductUpdates() {
  document.addEventListener('aeris-language-change',()=>{
    // Update labels in place. Keep the selected field IDs and any draft.
    for(const id of ['feedbackType','adminFeedbackType','mineType','mineStage','adminFeedbackStatus']){
      const type=id.endsWith('Type');
      const labels=type?FEEDBACK_TYPE_LABELS:FEEDBACK_STATUS_LABELS;
      for(const option of $(id).options){
        if(!option.value) option.textContent=t(type?'ledger.allTypes':'ledger.allStates');
        else if(Object.hasOwn(labels,option.value)) option.textContent=labels[option.value];
      }
    }
  });
  for (const id of ["feedbackType","adminFeedbackType","mineType"]) {
    $(id).innerHTML = productOptions(id === "feedbackType" ? FEEDBACK_TYPE_LABELS : {"":t('ledger.allTypes'),...FEEDBACK_TYPE_LABELS});
  }
  for (const id of ["mineStage","adminFeedbackStatus"]) $(id).innerHTML = productOptions({"":t('ledger.allStates'),...FEEDBACK_STATUS_LABELS});
  for (const id of ["mineType","mineStage","mineSince","mineQuery"]) $(id).onchange = () => { mineOffset=0; loadMyFeedback(); };
  for (const id of ["adminFeedbackSearch","adminFeedbackType","adminFeedbackStatus"]) $(id).oninput = () => { adminOffset=0; };
  $("minePrev").onclick = () => { mineOffset=Math.max(0,mineOffset-25); loadMyFeedback(); };
  $("mineNext").onclick = () => { mineOffset+=25; loadMyFeedback(); };
  $("adminPrev").onclick = () => { adminOffset=Math.max(0,adminOffset-30); loadAdminFeedback(); };
  $("adminNext").onclick = () => { adminOffset+=30; loadAdminFeedback(); };
  $("planManager").ontoggle = () => { if ($("planManager").open) loadPlanEditor(); };
}

function feedbackTypeLabel(value) {
  return FEEDBACK_TYPE_LABELS[value] || value || t('admin.other');
}

function feedbackStatusLabel(value) {
  return FEEDBACK_STATUS_LABELS[value] || value || t('admin.open');
}

function feedbackMetadata(item) {
  return [
    item.route ? t('ideas.page',{value:item.route}) : "",
    item.tool_id ? t('ideas.tool',{value:item.tool_id}) : "",
    item.app_version ? t('ideas.appVersion',{value:item.app_version}) : "",
    item.error_code ? t('ideas.code',{value:item.error_code}) : "",
  ].filter(Boolean).join(" · ");
}

function renderMyFeedback(items) {
  const list = $("myFeedbackList");
  if (!list) return;
  list.innerHTML = (items || []).map((item) => `<article class="feedback-card">
    <header><div><span class="feedback-type">${escapeHtml(feedbackTypeLabel(item.type))}</span><h3>${escapeHtml(item.title)}</h3></div><span class="status-badge feedback-status" data-status="${escapeHtml(item.status)}">${escapeHtml(feedbackStatusLabel(item.status))}</span></header>
    <p class="feedback-card-content">${escapeHtml(item.content)}</p>
    ${feedbackMetadata(item) ? `<p class="feedback-card-meta">${escapeHtml(feedbackMetadata(item))}</p>` : ""}
    ${item.release_key ? `<p>${escapeHtml(item.release_key)}</p>` : ""}
    ${feedbackTimeline(item)}
    <details class="receipt"><summary>${escapeHtml(t('ideas.add'))}</summary>
      <form class="stack-form" data-supplement="${escapeHtml(item.id)}">
        <textarea required aria-label="${escapeHtml(t('ideas.add'))}" maxlength="2000" placeholder="${escapeHtml(t('ideas.help'))}"></textarea>
        <button type="submit">${escapeHtml(t('ideas.update'))}</button>
      </form>
    </details>
    <footer><time>${escapeHtml(formatLocalDateTime(item.created_at, t('ideas.unknown')))}</time>${item.merged_into_id ? `<span>${escapeHtml(t('ideas.mergedInto'))}${escapeHtml(item.merged_into_id)}</span>` : ""}${["feature_suggestion", "new_tool"].includes(item.type) ? `<span>${escapeHtml(t('ideas.votes',{count:item.vote_count}))}</span>` : ""}</footer>
  </article>`).join("") || `<p class="dashboard-empty">${escapeHtml(t('ideas.empty'))}</p>`;
}

function renderFeatureVoting(items) {
  const list = $("featureVotingList");
  if (!list) return;
  list.innerHTML = (items || []).map((item) => `<article class="feedback-card feedback-vote-card" data-feedback-id="${escapeHtml(item.id)}">
    <div><span class="feedback-type">${escapeHtml(feedbackTypeLabel(item.type))}</span><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(feedbackStatusLabel(item.status))} · ${escapeHtml(t('ideas.votes',{count:item.vote_count}))}</p>
      ${item.roadmap ? `<a href="/changelog?view=roadmap">${escapeHtml(item.roadmap)}</a>` : ""}
      ${item.release_key ? `<a href="/changelog${item.release_key.startsWith("Android") ? "?view=android" : ""}">${escapeHtml(item.release_key)}</a>` : ""}</div>
    <button class="${item.voted ? "button-secondary active" : "button-secondary"}" type="button" data-feedback-vote aria-pressed="${String(Boolean(item.voted))}">${item.voted ? t('ideas.unvote') : t('ideas.vote')}</button>
  </article>`).join("") || `<p class="dashboard-empty">${escapeHtml(t('ideas.noIdeas'))}</p>`;
  list.querySelectorAll("[data-feedback-vote]").forEach((button) => button.addEventListener("click", () => voteForFeature(button.closest("[data-feedback-id]").dataset.feedbackId, button.getAttribute("aria-pressed") !== "true")));
}

function showFeedbackView(viewId) {
  document.querySelectorAll("[data-feedback-view]").forEach((button) => {
    const active = button.dataset.feedbackView === viewId;
    button.classList.toggle("active", active);
    button.setAttribute("aria-selected", String(active));
  });
  document.querySelectorAll(".feedback-view").forEach((view) => view.classList.toggle("active", view.id === viewId));
}

async function loadMyFeedback(id = "") {
  const sequence = ++feedbackLoadSequence;
  $("myFeedbackList").setAttribute("aria-busy", "true");
  $("myFeedbackList").innerHTML = `<p class="dashboard-empty">${escapeHtml(t('ideas.loading'))}</p>`;
  try {
    const params = new URLSearchParams();
    if (typeof id === "string" && id) params.set("id",id);
    else {
      for(const [key,control] of Object.entries({q:"mineQuery",type:"mineType",status:"mineStage",since:"mineSince"})) {
        if ($(control).value) params.set(key,$(control).value);
      }
      if (mineOffset) params.set("offset",mineOffset);
    }
    const data = params.size ? await apiGet("/api/feedback/mine?"+params) : await apiGet("/api/feedback/mine");
    if (sequence !== feedbackLoadSequence) return;
    renderMyFeedback(data.feedback || []);
    $("minePrev").disabled = !mineOffset;
    $("mineNext").disabled = data.feedback.length < 25;
    if (params.has("id")) {
      const receipt = $("myFeedbackList").querySelector("details");
      if (receipt) receipt.open = true;
      else $("myFeedbackList").textContent = t('ideas.gone');
    }
  } catch (error) {
    if (sequence !== feedbackLoadSequence) return;
    $("myFeedbackList").innerHTML = `<p class="dashboard-empty">${escapeHtml(error.message)}</p>`;
  } finally {
    if (sequence === feedbackLoadSequence) $("myFeedbackList").setAttribute("aria-busy", "false");
  }
}

async function loadFeatureVoting() {
  $("featureVotingList").setAttribute("aria-busy", "true");
  $("featureVotingList").innerHTML = `<p class="dashboard-empty">${escapeHtml(t('ideas.ideas'))}</p>`;
  try {
    const data = await apiGet("/api/feedback/voting");
    renderFeatureVoting(data.suggestions || []);
  } catch (error) {
    $("featureVotingList").innerHTML = `<p class="dashboard-empty">${escapeHtml(error.message)}</p>`;
  } finally {
    $("featureVotingList").setAttribute("aria-busy", "false");
  }
}

function currentFeedbackDraftPayload() {
  return {
    type: $("feedbackType")?.value || "feature_suggestion",
    tool_id: $("feedbackToolId")?.value.trim().toLowerCase() || "",
    title: $("feedbackTitleInput")?.value || "",
    content: $("feedbackContent")?.value || "",
    error_code: $("feedbackErrorCode")?.value.trim() || "",
    include_route: Boolean($("feedbackIncludeRoute")?.checked),
    include_version: Boolean($("feedbackIncludeVersion")?.checked),
    include_browser: Boolean($("feedbackIncludeBrowser")?.checked),
  };
}

function saveFeedbackDraft() {
  const owner = offlineRecoveryOwner();
  if (!owner) return;
  const draft = currentFeedbackDraftPayload();
  const hasContent = Boolean(draft.title.trim() || draft.content.trim() || draft.tool_id || draft.error_code);
  if (!hasContent) {
    offlineDraftStore.remove(owner, "feedback:submit");
    $("feedbackDraftBar")?.classList.add("hidden");
    feedbackSubmitAttemptKey = "";
    return;
  }
  if (!feedbackSubmitAttemptKey) feedbackSubmitAttemptKey = randomId();
  offlineDraftStore.set(owner, "feedback:submit", "feedback", {
    ...draft,
    attempt_key: feedbackSubmitAttemptKey,
  }, { label: t('ideas.draftTitle',{title:draft.title.trim().slice(0,24)||t('ideas.untitled')}) });
}

function restoreFeedbackDraft() {
  const owner = offlineRecoveryOwner();
  if (!owner) return false;
  const entry = offlineDraftStore.get(owner, "feedback:submit");
  const draft = entry?.data;
  if (!draft) {
    $("feedbackDraftBar")?.classList.add("hidden");
    return false;
  }
  if ($("feedbackType") && draft.type) $("feedbackType").value = draft.type;
  if ($("feedbackToolId")) $("feedbackToolId").value = draft.tool_id || "";
  if ($("feedbackTitleInput")) $("feedbackTitleInput").value = draft.title || "";
  if ($("feedbackContent")) $("feedbackContent").value = draft.content || "";
  if ($("feedbackErrorCode")) $("feedbackErrorCode").value = draft.error_code || "";
  if ($("feedbackIncludeRoute")) $("feedbackIncludeRoute").checked = draft.include_route !== false;
  if ($("feedbackIncludeVersion")) $("feedbackIncludeVersion").checked = draft.include_version !== false;
  if ($("feedbackIncludeBrowser")) $("feedbackIncludeBrowser").checked = Boolean(draft.include_browser);
  feedbackSubmitAttemptKey = String(draft.attempt_key || randomId());
  $("feedbackDraftBar")?.classList.remove("hidden");
  return true;
}

function clearFeedbackDraft() {
  const owner = offlineRecoveryOwner();
  if (owner) offlineDraftStore.remove(owner, "feedback:submit");
  feedbackSubmitAttemptKey = "";
  if ($("feedbackToolId")) $("feedbackToolId").value = "";
  if ($("feedbackTitleInput")) $("feedbackTitleInput").value = "";
  if ($("feedbackContent")) $("feedbackContent").value = "";
  if ($("feedbackErrorCode")) $("feedbackErrorCode").value = "";
  $("feedbackDraftBar")?.classList.add("hidden");
}

async function openFeedbackModal(id = "") {
  closeAccountMenu();
  if (!state.session || !state.account) {
    showAuth(t('ideas.login'), { mode: "login", path: "/login" });
    return;
  }
  $("feedbackMessage").textContent = "";
  restoreFeedbackDraft();
  mineOffset=0;
  for(const control of ["mineQuery","mineType","mineStage","mineSince"]) $(control).value="";
  const detail = typeof id === "string" && id;
  showFeedbackView(detail ? "feedbackMineView" : "feedbackSubmitView");
  openModal("feedbackModal");
  await Promise.allSettled([loadMyFeedback(detail), loadFeatureVoting()]);
}

async function submitFeedback(event) {
  event.preventDefault();
  const button = $("submitFeedbackBtn");
  if (button.disabled) return;
  const ownerId = offlineRecoveryOwner();
  if (!ownerId) return;
  button.disabled = true;
  $("feedbackMessage").textContent = "";
  const payload = {
    type: $("feedbackType").value,
    title: $("feedbackTitleInput").value.trim(),
    content: $("feedbackContent").value.trim(),
    route: $("feedbackIncludeRoute").checked ? location.pathname : "",
    tool_id: $("feedbackToolId").value.trim().toLowerCase(),
    app_version: $("feedbackIncludeVersion").checked ? (staticChangelogEntries(window)[0]?.version || APP_VERSION) : "",
    browser_info: $("feedbackIncludeBrowser").checked ? navigator.userAgent.slice(0, 240) : "",
    error_code: $("feedbackErrorCode").value.trim(),
  };
  const opId = feedbackSubmitAttemptKey || (feedbackSubmitAttemptKey = randomId());
  if (navigator.onLine === false) {
    await offlineOutbox.enqueue({
      ownerId,
      kind: "feedback_submit",
      payload,
      label: t('ideas.submit',{title:payload.title.slice(0,24)||payload.type}),
      opId,
    });
    clearFeedbackDraft();
    $("feedbackMessage").textContent = t('ideas.offline');
    void registerOfflineBackgroundSync();
    button.disabled = false;
    return;
  }
  try {
    await api("/api/feedback", payload, { headers: { "X-Idempotency-Key": opId } });
    clearFeedbackDraft();
    $("feedbackMessage").textContent = t('ideas.received');
    await loadMyFeedback();
    showFeedbackView("feedbackMineView");
  } catch (error) {
    if (isTransientNetworkError(error)) {
      await offlineOutbox.enqueue({
        ownerId,
        kind: "feedback_submit",
        payload,
        label: t('ideas.submit',{title:payload.title.slice(0,24)||payload.type}),
        opId,
      });
      clearFeedbackDraft();
      $("feedbackMessage").textContent = t('ideas.unavailable');
      void registerOfflineBackgroundSync();
    } else {
      $("feedbackMessage").textContent = error.message;
    }
  } finally {
    button.disabled = false;
  }
}

async function voteForFeature(feedbackId, voted) {
  const card = [...document.querySelectorAll("[data-feedback-id]")]
    .find((item) => item.dataset.feedbackId === feedbackId);
  const button = card?.querySelector("[data-feedback-vote]");
  const ownerId = offlineRecoveryOwner();
  if (button) button.disabled = true;
  const payload = { feedback_id: feedbackId, voted };
  if (navigator.onLine === false && ownerId) {
    await offlineOutbox.enqueue({
      ownerId,
      kind: "feedback_vote",
      payload,
      label: voted ? t('ideas.upvote') : t('ideas.remove'),
      refKey: `feedback_vote:${feedbackId}`,
    });
    $("feedbackMessage").textContent = t('ideas.offlineVote');
    void registerOfflineBackgroundSync();
    if (button?.isConnected) button.disabled = false;
    return;
  }
  try {
    const { suggestion } = await api("/api/feedback/vote", payload, { headers: { "X-Idempotency-Key": randomId() } });
    button.setAttribute("aria-pressed", String(suggestion.voted));
    button.classList.toggle("active", suggestion.voted);
    button.textContent = suggestion.voted ? t('ideas.unvote') : t('ideas.vote');
    card.querySelector("p").textContent = feedbackStatusLabel(suggestion.status) + " · " + t('ideas.votes',{count:suggestion.vote_count});
    $("feedbackMessage").textContent = voted ? t('ideas.recorded') : t('ideas.removed');
  } catch (error) {
    if (ownerId && isTransientNetworkError(error)) {
      await offlineOutbox.enqueue({
        ownerId,
        kind: "feedback_vote",
        payload,
        label: voted ? t('ideas.upvote') : t('ideas.remove'),
        refKey: `feedback_vote:${feedbackId}`,
      });
      $("feedbackMessage").textContent = t('ideas.queued');
      void registerOfflineBackgroundSync();
    } else {
      $("feedbackMessage").textContent = error.message;
    }
  } finally {
    if (button?.isConnected) button.disabled = false;
  }
}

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
  attachSheetAdapter(modal, {
    dismissible: id !== "deleteAccountModal" && id !== "confirmModal" && id !== "rejudgeResultModal",
    onRequestClose: () => (id === "siteMessageModal" ? void dismissActiveSiteMessage() : closeModal(id, true)),
  }).onOpened();
  syncShellInteractivity();
  document.querySelectorAll(".modal-layer:not(.hidden)").forEach((layer) => { layer.inert = layer !== modal; });
  focusDialog(modal);
}

function closeModal(id, immediate = false, { force = false } = {}) {
  const modal = $(id);
  if (!modal || modal.classList.contains("hidden")) return;
  if (id === "adminEditModal" && !force && !immediate && isAdminEditDirty()) {
    askConfirmation(t('journey.discard'), () => {
      adminEditInitialSnapshot = "";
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
    membershipModalLoadSequence += 1;
    membershipModalController?.abort();
    membershipModalController = null;
    releasePaymentQr();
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
    if (id === "adminEditModal") adminEditInitialSnapshot = "";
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

const reviewedPlanNames = {
  all_access_lifetime: 'userAdmin.lifetime',
  all_access_monthly: 'userAdmin.all',
  japanese_lifetime: 'userAdmin.lifetimeDual',
  dual_language_monthly: 'userAdmin.dual',
  tools_monthly: 'userAdmin.tools',
  finance_monthly: 'userAdmin.finance',
  notification_archive_access: 'userAdmin.notifications',
  trial_single_language: 'userAdmin.single',
};
function planDisplayName(code, original) {
  const key = Object.hasOwn(reviewedPlanNames,code) && reviewedPlanNames[code];
  return key && messages[key][0]===original ? t(key) : original || membershipLabel(code);
}
function planDescription(item) {
  const key = 'planDescription.'+item.code;
  return Object.hasOwn(messages,key) && item.description===messages[key][0] ? t(key) : item.description || '';
}

function planDetails(plan) {
  return planDetailsModel(membershipPlans, plan);
}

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

function membershipGoalForCurrentContext() {
  if (location.pathname.startsWith("/finance")) return "finance";
  if (location.pathname.startsWith("/tools")) return "tools";
  if (currentProject === "english" || state.quizLanguage === "english") return "english";
  if (currentProject === "japanese" || state.quizLanguage === "japanese") return "japanese";
  return "";
}

function updateMembershipPurchaseSummary() {
  const summary = $("purchaseSummary");
  if (!summary) return;
  if (!selectedRechargePlan) {
    summary.innerHTML = `<div class="checkout-summary-total"><span>${escapeHtml(t('billing.due'))}</span><strong>${escapeHtml(t('checkout.choosePlan'))}</strong></div>`;
    return;
  }
  const item = membershipPlans.find((candidate) => candidate.code === selectedRechargePlan);
  const [name, priceText] = planDetails(selectedRechargePlan);
  const priceDisplay = item ? `${Number(item.price).toFixed(2)} ${item.currency || "CNY"}` : priceText;
  const periodLabel = item?.lifetime ? t('checkout.lifetime') : t('home.months',{count:Number(item?.duration_months||1)});
  const method = normalizedPaymentMethod(selectedPaymentMethod);
  summary.innerHTML = `<div class="checkout-summary-line"><span>${escapeHtml(t('checkout.chosen'))}</span><span>${escapeHtml(planDisplayName(selectedRechargePlan,name))}</span></div>
    <div class="checkout-summary-line"><span>${escapeHtml(t('checkout.cycle'))}</span><span>${escapeHtml(periodLabel)}</span></div>
    <div class="checkout-summary-line"><span>${escapeHtml(t('billing.payment'))}</span><span>${escapeHtml(method ? paymentMethodLabel(method) : t('checkout.payChoice'))}</span></div>
    <div class="checkout-summary-total"><span>${escapeHtml(t('billing.due'))}</span><strong>${escapeHtml(priceDisplay)}</strong></div>`;
}

function normalizedPaymentMethod(value) {
  return normalizedPaymentMethodModel(value, paymentMethods);
}

function paymentMethodLabel(value) {
  return paymentMethodLabelModel(value, paymentMethods);
}

function syncRechargeSubmitState() {
  const submitBtn = $("submitRechargeBtn");
  if (!submitBtn) return;
  const hasActiveOrder = Boolean(currentPaymentOrder && ["pending_payment", "user_paid", "processing"].includes(currentPaymentOrder.status));
  const agreed = Boolean($("paymentAgreementCheckbox")?.checked);
  submitBtn.disabled = hasActiveOrder || !selectedRechargePlan || !selectedPaymentMethod || !agreed;
}

function renderPaymentMethods() {
  const list = $("paymentMethodList");
  if (!list) return;
  const methods = paymentMethods.length ? paymentMethods : DEFAULT_PAYMENT_METHODS;
  selectedPaymentMethod = normalizedPaymentMethod(selectedPaymentMethod);
  list.innerHTML = methods.map((item) => `<label class="gpt-payment-method-card ${item.code === selectedPaymentMethod ? "selected" : ""}">
    <input type="radio" name="paymentMethod" value="${escapeHtml(item.code)}" ${item.code === selectedPaymentMethod ? "checked" : ""} />
    <span class="gpt-payment-method-title">${escapeHtml(paymentMethodLabel(item.code))}</span>
  </label>`).join("");
  list.querySelectorAll('input[name="paymentMethod"]').forEach((input) => {
    input.addEventListener("change", () => {
      selectedPaymentMethod = normalizedPaymentMethod(input.value);
      list.querySelectorAll(".gpt-payment-method-card").forEach((card) => {
        card.classList.toggle("selected", Boolean(card.querySelector("input:checked")));
      });
      updateMembershipPurchaseSummary();
      syncRechargeSubmitState();
      if (selectedPaymentMethod) setMessageText($('rechargeMessage'),'checkout.selected',()=>({method:paymentMethodLabel(selectedPaymentMethod)}));
      else setMessageText($('rechargeMessage'),'checkout.choose');
    });
  });
}

const MEMBERSHIP_VIEW_PANELS = Object.freeze({
  plans: "membershipPlansView",
  checkout: "membershipCheckoutView",
  orders: "membershipOrdersView",
});

function planCardFamilyForCode(planCode) {
  return MEMBERSHIP_CARD_FAMILIES.find((family) =>
    family.defaultPlan === planCode || family.variants.some((v) => v.planCode === planCode),
  ) || null;
}

function planConciseFeaturesFor(item) {
  if (!item) return [];
  const summaryMap = {
    trial_single_language: [
      t('plans.singleCourse'),
      t('plans.study'),
      t('plans.singleLimit'),
    ],
    notification_archive_access: [
      t('plans.archive'),
      t('plans.snapshots'),
      t('plans.androidOnly'),
    ],
    finance_monthly: [
      t('plans.ledger'),
      t('plans.reports'),
      t('plans.financeLimit'),
    ],
    tools_monthly: [
      t('plans.toolAccess'),
      t('plans.presets'),
      t('plans.toolLimit'),
    ],
    dual_language_monthly: [
      t('plans.dualStudy'),
      t('plans.dualReview'),
      t('plans.dualLimit'),
    ],
    japanese_lifetime: [
      t('plans.dualLifetime'),
      t('plans.dualHistory'),
      t('plans.dualExcluded'),
    ],
    all_access_monthly: [
      t('plans.allStudy'),
      t('plans.allTools'),
      t('plans.allFinance'),
    ],
    all_access_lifetime: [
      t('plans.lifetime'),
      t('plans.lifetimeArchive'),
      t('plans.lifetimeFuture'),
    ],
  };
  if (summaryMap[item.code]) return summaryMap[item.code];
  const entitlements = Array.isArray(item.entitlements) ? item.entitlements : [];
  return entitlements.slice(0, 4).map((code) => entitlementLabel(code));
}

function planFullEntitlementsFor(item) {
  if (!item) return [];
  const curatedFullMap = {
    trial_single_language: [
      t('plans.chooseOne'),
      t('plans.oneMonth'),
      t('plans.excluded'),
    ],
    notification_archive_access: [
      t('plans.archiveDetails'),
      t('plans.archiveMonth'),
      t('plans.archiveLimit'),
    ],
    finance_monthly: [
      t('plans.financeDetails'),
      t('plans.budget'),
      t('plans.financeExcluded'),
    ],
    tools_monthly: [
      t('plans.toolDetails'),
      t('plans.transfer'),
      t('plans.toolsExcluded'),
    ],
    dual_language_monthly: [
      t('plans.dualDetails'),
      t('plans.smartReview'),
      t('plans.dualExcludedMonth'),
    ],
    japanese_lifetime: [
      t('plans.dualForever'),
      t('plans.renewal'),
      t('plans.excluded'),
    ],
    all_access_monthly: [
      t('plans.combo'),
      t('plans.files'),
      t('plans.comboMonth'),
    ],
    all_access_lifetime: [
      t('plans.comboLife'),
      t('plans.comboArchive'),
      t('plans.future'),
    ],
  };
  if (curatedFullMap[item.code]) return curatedFullMap[item.code];
  const entitlements = Array.isArray(item.entitlements) ? item.entitlements.map((code) => entitlementLabel(code)) : [];
  if (item.description && !entitlements.includes(item.description)) entitlements.push(item.description);
  return entitlements;
}

function renderCheckoutVariants() {
  const field = $("checkoutVariantField");
  const list = $("checkoutVariantList");
  if (!field || !list) return;
  const family = planCardFamilyForCode(selectedRechargePlan);
  if (!family || !family.variants.length) {
    field.classList.add("hidden");
    list.innerHTML = "";
    return;
  }
  const hasActiveOrder = Boolean(currentPaymentOrder && ["pending_payment", "user_paid", "processing"].includes(currentPaymentOrder.status));
  field.classList.remove("hidden");
  list.innerHTML = family.variants.map((variant) => {
    const planItem = membershipPlans.find((p) => p.code === variant.planCode);
    const priceSuffix = planItem ? ` (${planItem.price} ${planItem.currency})` : "";
    const active = variant.planCode === selectedRechargePlan;
    return `<button class="gpt-checkout-variant-btn ${active ? "active" : ""}" type="button" data-checkout-variant="${escapeHtml(variant.planCode)}" aria-pressed="${active}" ${hasActiveOrder ? "disabled" : ""}>${escapeHtml(variant.label + priceSuffix)}</button>`;
  }).join("");
  list.querySelectorAll("[data-checkout-variant]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (hasActiveOrder) return;
      const nextCode = btn.dataset.checkoutVariant;
      membershipCardSelections[family.id] = nextCode;
      selectedRechargePlan = nextCode;
      selectedMembershipGoal = membershipGoalForPlan(nextCode, $("trialLanguageSelect")?.value);
      $("trialLanguageField")?.classList.toggle("hidden", nextCode !== "trial_single_language");
      if ($("trialLanguageSelect")) $("trialLanguageSelect").disabled = nextCode !== "trial_single_language";
      renderCheckoutVariants();
      renderSelectedCheckoutPlanCard();
      updateMembershipPurchaseSummary();
      syncRechargeSubmitState();
    });
  });
}

function renderSelectedCheckoutPlanCard() {
  const card = $("membershipSelectedPlanCard");
  if (!card) return;
  const item = membershipPlans.find((candidate) => candidate.code === selectedRechargePlan);
  if (!item) {
    card.innerHTML = `<p class="meta-line">${escapeHtml(t('checkout.select'))}</p>`;
    return;
  }
  const activeMemberships = Array.isArray(state.account?.memberships) ? state.account.memberships : [];
  const ownedRecord = activeMemberships.find((m) => m.plan_code === item.code) || null;
  const owned = Boolean(ownedRecord);
  const cycle = item.lifetime ? t('checkout.lifetime') : item.duration_months ? '/ ' + t('home.months',{count:Number(item.duration_months)}) : t('checkout.oneMonth');
  const features = planConciseFeaturesFor(item);
  const checkSvg = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20 6 9 17l-5-5"/></svg>';
  card.innerHTML = `<div class="plan-card-header">
    <div class="plan-option-head"><h2>${escapeHtml(planDisplayName(item.code,item.name))}</h2>${owned ? `<span class="plan-option-badges"><em class="plan-badge-owned">${ownedRecord?.is_lifetime ? t('plans.ownedPermanent') : t('plans.owned')}</em></span>` : ""}</div>
    <p class="plan-card-tagline">${escapeHtml(planDescription(item))}</p>
  </div>
  <div class="plan-price-row">
    <strong class="plan-price-value">${escapeHtml(item.price)} ${escapeHtml(item.currency)}</strong>
    <span class="plan-price-cycle">${escapeHtml(cycle)}</span>
  </div>
  <div class="gpt-checkout-features-block">
    <p class="gpt-checkout-features-title">${escapeHtml(t('checkout.benefits'))}</p>
    <ul class="plan-features-list">${features.map((label) => `<li>${checkSvg}<span>${escapeHtml(label)}</span></li>`).join("")}</ul>
  </div>`;
}

function setMembershipView(view) {
  const previousView = membershipViewState;
  const target = Object.values(MEMBERSHIP_VIEWS).includes(view) ? view : MEMBERSHIP_VIEWS.PLANS;
  membershipViewState = target;
  const modal = $("membershipModal");
  if (modal) modal.dataset.membershipView = target;

  Object.entries(MEMBERSHIP_VIEW_PANELS).forEach(([key, panelId]) => {
    const panel = $(panelId);
    if (!panel) return;
    const active = key === target;
    panel.classList.toggle("hidden", !active);
    panel.hidden = !active;
  });
  if (previousView !== target && typeof window !== "undefined") {
    try { window.scrollTo(0, 0); } catch {}
  }

  const hasPending = currentPaymentOrder?.status === "pending_payment";
  const hasReview = ["user_paid", "processing"].includes(currentPaymentOrder?.status);

  const tabPlans = $("membershipTabPlans");
  const tabOrders = $("membershipTabOrders");
  if (tabPlans) {
    tabPlans.classList.toggle("active", target === MEMBERSHIP_VIEWS.PLANS);
    tabPlans.setAttribute("aria-selected", String(target === MEMBERSHIP_VIEWS.PLANS));
  }
  if (tabOrders) {
    tabOrders.classList.toggle("active", target === MEMBERSHIP_VIEWS.ORDERS);
    tabOrders.setAttribute("aria-selected", String(target === MEMBERSHIP_VIEWS.ORDERS));
    setMessageText(tabOrders,'billing.orders');
  }

  const configurator = $("membershipCheckoutConfigurator");
  const backBtn = $("membershipBackToPlansBtn");
  const stepLabel = $("membershipCheckoutStepLabel");
  if (configurator) {
    const showConfigurator = target === MEMBERSHIP_VIEWS.CHECKOUT && !hasPending && !hasReview;
    configurator.classList.toggle("hidden", !showConfigurator);
    configurator.hidden = !showConfigurator;
  }
  if (backBtn) {
    const hideBack = Boolean(hasPending || hasReview);
    backBtn.classList.toggle("hidden", hideBack);
    backBtn.hidden = hideBack;
  }
  if (stepLabel) {
    setMessageText(stepLabel,hasPending?'checkout.locked':'billing.confirm');
  }

  const orderBox = $("paymentOrderBox");
  const reviewBanner = $("membershipReviewBanner");
  const actionCard = $("paymentOrderActionCard");
  if (orderBox) {
    const showOrderInCheckout = target === MEMBERSHIP_VIEWS.CHECKOUT && hasPending;
    const showOrderInOrders = target === MEMBERSHIP_VIEWS.ORDERS && Boolean(currentPaymentOrder && ["pending_payment", "user_paid", "processing"].includes(currentPaymentOrder.status));
    const showOrderBox = showOrderInCheckout || showOrderInOrders;
    orderBox.classList.toggle("hidden", !showOrderBox);
    const inReviewMode = showOrderBox && hasReview;
    orderBox.dataset.orderMode = inReviewMode ? "review" : "qr";
    if (reviewBanner) {
      reviewBanner.classList.toggle("hidden", !inReviewMode);
      reviewBanner.hidden = !inReviewMode;
    }
    if (actionCard) {
      actionCard.classList.toggle("hidden", inReviewMode);
      actionCard.hidden = inReviewMode;
    }
  }
  if (target === MEMBERSHIP_VIEWS.CHECKOUT) {
    renderCheckoutVariants();
    renderSelectedCheckoutPlanCard();
    updateMembershipPurchaseSummary();
    syncRechargeSubmitState();
  }
  return target;
}

function renderMembershipCurrentSummary() {
  const box = $("membershipCurrentSummary");
  if (!box) return;
  const account = state.account;
  if (!account) {
    box.innerHTML = "";
    return;
  }
  const summary = accountMembershipSummary(account);
  const memberships = Array.isArray(account.memberships) ? account.memberships : [];
  const entitlements = [...accountEntitlements(account)];
  const roleLabel = isSuperAdmin(account) ? t('plans.siteOwner') : isAdmin(account) ? t('search.administrator') : t('home.basic');
  const planHeadline = summary.active ? (summary.name || summary.label || t('global.subscribed')) : t('checkout.standard');
  const stackedHtml = memberships.length
    ? memberships.map((item) => {
      const expiry = item.is_lifetime ? t('home.lifetime') : formatLocalDateTime(item.expires_at, t('ideas.unknown'));
      return `<span class="membership-summary-chip">${escapeHtml(planDisplayName(item.plan_code,item.plan_name))} · ${escapeHtml(expiry)}</span>`;
    }).join("")
    : `<span class="membership-summary-chip muted">${escapeHtml(t('checkout.noPaid'))}</span>`;
  const entitlementHtml = entitlements.length
    ? entitlements.map((code) => `<span class="membership-entitlement-tag">${escapeHtml(entitlementLabel(code))}</span>`).join("")
    : `<span class="membership-entitlement-tag muted">${escapeHtml(t('checkout.only'))}</span>`;
  let openAlertHtml = "";
  if (currentPaymentOrder?.status === "pending_payment") {
    openAlertHtml = `<div class="membership-summary-order-alert"><span>${escapeHtml(t('checkout.pending',{id:currentPaymentOrder.order_number||'-'}))}</span><button class="button-secondary" type="button" data-jump-membership-view="checkout">${escapeHtml(t('checkout.continue'))}</button></div>`;
  } else if (["user_paid", "processing"].includes(currentPaymentOrder?.status)) {
    openAlertHtml = `<div class="membership-summary-order-alert"><span>${escapeHtml(t('checkout.review',{id:currentPaymentOrder.order_number||'-'}))}</span></div>`;
  }
  box.innerHTML = `<div class="membership-summary-top">
    <div><strong>${escapeHtml(t('checkout.status'))}${escapeHtml(planHeadline)}</strong><p class="meta-line">${escapeHtml(t('checkout.identity'))}${escapeHtml(roleLabel)}${escapeHtml(t('checkout.stacked'))}${summary.permanent ? t('checkout.forever') : ""}</p></div>
    <span class="status-badge">${escapeHtml(summary.permanent ? t('checkout.permanentMember') : summary.active ? t('checkout.active') : t('checkout.basic'))}</span>
  </div>
  <div class="membership-summary-chips">${stackedHtml}</div>
  <div class="membership-entitlement-row">${entitlementHtml}</div>
  ${openAlertHtml}`;
}

function setMembershipStepperStage() {
  // Three independent view states replaced the top stepper; kept as safe no-op for internal callers.
}

function setPaymentControlsLocked(locked) {
  document.querySelectorAll('input[name="paymentMethod"]').forEach((input) => {
    input.disabled = locked;
  });
  if ($("paymentAgreementCheckbox")) {
    $("paymentAgreementCheckbox").disabled = locked;
  }
  if ($("trialLanguageSelect")) {
    $("trialLanguageSelect").disabled = locked;
  }
}

function releasePaymentQr() {
  if (paymentQrController) {
    paymentQrController.abort();
    paymentQrController = null;
  }
  if (paymentQrObjectUrl) {
    URL.revokeObjectURL(paymentQrObjectUrl);
    paymentQrObjectUrl = "";
  }
  const image = $("paymentQrImage");
  if (image) image.removeAttribute("src");
  const wrap = $("paymentQrWrap");
  if (wrap) {
    wrap.classList.add("hidden");
    delete wrap.dataset.qrState;
  }
  if ($("paymentQrMessage")) {
    $("paymentQrMessage").textContent = "";
    delete $("paymentQrMessage").dataset.state;
  }
}

function waitForImageReady(image, signal, timeoutMs = 4000) {
  if (image.complete && image.naturalWidth > 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (error) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      image.removeEventListener("load", handleLoad);
      image.removeEventListener("error", handleError);
      signal?.removeEventListener("abort", handleAbort);
      if (error) reject(error);
      else resolve();
    };
    const handleLoad = () => finish();
    const handleError = () => finish(new Error(t('checkout.decode')));
    const handleAbort = () => {
      const error = new Error(t('connection.abort'));
      error.name = "AbortError";
      finish(error);
    };
    const timer = window.setTimeout(() => finish(new Error(t('checkout.timeout'))), timeoutMs);
    image.addEventListener("load", handleLoad, { once: true });
    image.addEventListener("error", handleError, { once: true });
    signal?.addEventListener("abort", handleAbort, { once: true });
    if (signal?.aborted) {
      handleAbort();
      return;
    }
    if (typeof image.decode === "function") {
      image.decode().then(handleLoad).catch(() => {
        if (image.complete && image.naturalWidth > 0) handleLoad();
      });
    }
  });
}

async function loadPaymentQr(record, modalSequence = membershipModalLoadSequence) {
  releasePaymentQr();
  if (!record?.id || record.status !== "pending_payment") return;
  if (!normalizedPaymentMethod(record.payment_method)) {
    $("rechargeMessage").textContent = t('checkout.invalid');
    return;
  }
  if ($("membershipModal")?.classList.contains("hidden")) return;
  const wrap = $("paymentQrWrap");
  const image = $("paymentQrImage");
  const message = $("paymentQrMessage");
  wrap.classList.remove("hidden");
  wrap.dataset.qrState = "loading";
  image.classList.add("hidden");
  message.dataset.state = "loading";
  message.textContent = t('checkout.qrLoading');
  const controller = new AbortController();
  paymentQrController = controller;
  try {
    const response = await fetchWithTimeout(
      `/api/recharge/qr?request_id=${encodeURIComponent(record.id)}`,
      {
        method: "GET",
        cache: "no-store",
        credentials: "same-origin",
        headers: accountSessionHeaders(state.session),
        controller,
      },
      API_GET_TIMEOUT_MS,
    );
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      if (isCanonicalSessionFailure(data)) {
        if (requestNativeSessionRefresh(data.code)) return;
        clearSession();
        showAuth(responseMessage(data,'/api/recharge/qr') || t('connection.expired'), { replace: true });
        return;
      }
      throw new Error(responseMessage(data,'/api/recharge/qr') || t('checkout.qrError'));
    }
    const contentType = response.headers.get("Content-Type") || "";
    if (!contentType.startsWith("image/png")) throw new Error(t('checkout.format'));
    const blob = await response.blob();
    if (!blob.size || blob.size > 3 * 1024 * 1024) throw new Error(t('checkout.size'));
    if (currentPaymentOrder?.id !== record.id || controller.signal.aborted || modalSequence !== membershipModalLoadSequence) return;
    paymentQrObjectUrl = URL.createObjectURL(blob);
    image.src = paymentQrObjectUrl;
    await waitForImageReady(image, controller.signal);
    if (currentPaymentOrder?.id !== record.id || controller.signal.aborted || modalSequence !== membershipModalLoadSequence) return;
    image.classList.remove("hidden");
    wrap.dataset.qrState = "ready";
    message.dataset.state = "ready";
    message.textContent = t('checkout.beforePay');
  } catch (error) {
    if (error.name !== "AbortError" && modalSequence === membershipModalLoadSequence) {
      wrap.dataset.qrState = "error";
      message.dataset.state = "error";
      message.textContent = t('checkout.warning',{reason:error.message||t('checkout.noQr')});
    }
  } finally {
    if (paymentQrController === controller) paymentQrController = null;
  }
}

function renderMembershipGoals() {
  // Retained as a safe compatibility no-op: the 7-purpose filter UI was replaced by GPT Pro card switchers.
}

function resetRechargeOrderUi() {
  setMessageText($('submitRechargeBtn'),'billing.create');
  $("confirmPaymentBtn").classList.add("hidden");
  $("cancelPaymentOrderBtn").classList.add("hidden");
  $("paymentOrderBox").classList.add("hidden");
  if ($("paymentOrderExpiry")) $("paymentOrderExpiry").textContent = "-";
  if ($("paymentOrderTimeline")) $("paymentOrderTimeline").innerHTML = "";
}

function syncPlanGridSiblingHeight(gridEl, openingBeforeOpen = false) {
  if (!gridEl) return;
  const openCount = gridEl.querySelectorAll(":scope > .plan-card:not([data-flip-exiting]) .plan-full-details[open]").length;
  if (!openingBeforeOpen && openCount === 0) {
    gridEl.style.removeProperty("--plan-sibling-min-height");
    return;
  }
  if (openingBeforeOpen && openCount > 0) return;
  gridEl.style.removeProperty("--plan-sibling-min-height");
  const closedHeights = [...gridEl.querySelectorAll(":scope > .plan-card:not([data-flip-exiting])")]
    .filter((card) => !card.querySelector(".plan-full-details[open]"))
    .map((card) => card.getBoundingClientRect().height)
    .filter((h) => h > 0);
  const targetHeight = closedHeights.length ? Math.round(Math.max(...closedHeights)) : 0;
  if (targetHeight > 0) gridEl.style.setProperty("--plan-sibling-min-height", `${targetHeight}px`);
}

function animatePlanDetailsToggle(detailsEl, shouldOpen) {
  if (!detailsEl) return;
  const bodyEl = detailsEl.querySelector(".plan-full-details-body");
  const gridEl = detailsEl.closest(".plan-grid-recommended");
  const familyId = detailsEl.dataset.detailsFamily || "";
  if (familyId) {
    if (shouldOpen) expandedCardDetailsFamilies.add(familyId);
    else expandedCardDetailsFamilies.delete(familyId);
  }
  if (shouldOpen) syncPlanGridSiblingHeight(gridEl, true);
  if (!bodyEl || prefersReducedMotion() || typeof bodyEl.animate !== "function") {
    detailsEl.open = shouldOpen;
    if (!shouldOpen) syncPlanGridSiblingHeight(gridEl, false);
    return;
  }
  if (detailsEl._aerisAnim) {
    try { detailsEl._aerisAnim.cancel(); } catch (_) {}
    detailsEl._aerisAnim = null;
  }
  if (shouldOpen) {
    detailsEl.open = true;
    const targetHeight = bodyEl.scrollHeight;
    bodyEl.style.overflow = "clip";
    const anim = bodyEl.animate(
      [{ height: "0px", opacity: 0 }, { height: `${targetHeight}px`, opacity: 1 }],
      { duration: 220, easing: "cubic-bezier(0.2, 0, 0, 1)" },
    );
    detailsEl._aerisAnim = anim;
    const done = () => {
      if (detailsEl._aerisAnim !== anim) return;
      detailsEl._aerisAnim = null;
      bodyEl.style.overflow = "";
    };
    anim.finished.then(done, done);
  } else {
    const startHeight = bodyEl.offsetHeight;
    bodyEl.style.overflow = "clip";
    const anim = bodyEl.animate(
      [{ height: `${startHeight}px`, opacity: 1 }, { height: "0px", opacity: 0 }],
      { duration: 180, easing: "cubic-bezier(0.2, 0, 0, 1)" },
    );
    detailsEl._aerisAnim = anim;
    const finishClose = () => {
      if (detailsEl._aerisAnim !== anim) return;
      detailsEl._aerisAnim = null;
      detailsEl.open = false;
      bodyEl.style.overflow = "";
      syncPlanGridSiblingHeight(gridEl, false);
    };
    const abortClose = () => {
      if (detailsEl._aerisAnim !== anim) return;
      detailsEl._aerisAnim = null;
      bodyEl.style.overflow = "";
    };
    anim.finished.then(finishClose, abortClose);
  }
}

function renderCardDynamicBody(card, family, item, activeMemberships, options = {}) {
  if (!card || !family || !item) return;
  const PLAN_OWNERSHIP_ALIASES = {
    dual_language_lifetime: "japanese_lifetime",
    legacy_all_monthly: "all_access_monthly",
    legacy_all_lifetime: "all_access_lifetime",
  };
  const ownedRecord = activeMemberships.find(
    (candidate) => (PLAN_OWNERSHIP_ALIASES[candidate.plan_code] || candidate.plan_code) === item.code
  ) || null;
  const owned = Boolean(ownedRecord);
  const checkSvg = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20 6 9 17l-5-5"/></svg>';
  const chevronSvg = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6"/></svg>';
  const cycleLabel = item.lifetime ? t('plans.permanentPayment') : item.duration_months ? '/ ' + t('home.months',{count:Number(item.duration_months)}) : t('global.monthly');
  const taglineMap = {
    trial_single_language: t('plans.monthlyTrial'),
    notification_archive_access: t('plans.archive'),
    finance_monthly: t('plans.financeShared'),
    tools_monthly: t('plans.toolsShare'),
    dual_language_monthly: t('plans.dualPractice'),
    japanese_lifetime: t('plans.dualOnce'),
    all_access_monthly: t('plans.allFeatures'),
    all_access_lifetime: t('plans.forever'),
  };
  const tagline = taglineMap[item.code] || family.subtitle;
  const ctaText = owned ? (item.lifetime ? t('plans.current') : t('plans.renew')) : t('plans.choose');
  const features = planConciseFeaturesFor(item);
  const fullEntitlements = planFullEntitlementsFor(item);
  const selectedLang = $("trialLanguageSelect")?.value === "japanese" ? "japanese" : "english";
  const detailsWasOpen = expandedCardDetailsFamilies.has(family.id);

  card.dataset.plan = item.code;
  card.dataset.planCard = item.code;
  card.dataset.owned = owned ? "true" : "false";
  card.classList.toggle("is-owned", owned);
  card.classList.remove("selected");

  const badgeSlot = card.querySelector("[data-plan-badges]");
  if (badgeSlot) {
    const badges = [
      owned ? `<em class="plan-badge-owned">${ownedRecord?.is_lifetime ? t('plans.ownedPermanent') : t('plans.owned')}</em>` : "",
      family.recommended && !owned ? `<em class="plan-badge-recommended">${escapeHtml(t('plans.recommended'))}</em>` : "",
      item.code === "notification_archive_access" ? `<em class="plan-badge-platform">${escapeHtml(t('plans.native'))}</em>` : "",
    ].filter(Boolean).join("");
    badgeSlot.innerHTML = badges;
  }

  const bodyEl = card.querySelector("[data-plan-body]");
  if (!bodyEl) return;
  const langPickerHtml = item.code === "trial_single_language"
    ? `<div class="plan-card-lang-row" role="group" aria-label="${escapeHtml(t('plans.pick'))}">
        <span class="plan-card-lang-label">${escapeHtml(t('userAdmin.language'))}</span>
        <div class="plan-card-lang-pills" data-lang-index="${selectedLang === "japanese" ? "1" : "0"}">
          <span class="plan-lang-thumb" aria-hidden="true"></span>
          <button type="button" class="plan-lang-chip ${selectedLang === "english" ? "active" : ""}" data-card-lang="english" aria-pressed="${selectedLang === "english"}">${escapeHtml(t('nav.english'))}</button>
          <button type="button" class="plan-lang-chip ${selectedLang === "japanese" ? "active" : ""}" data-card-lang="japanese" aria-pressed="${selectedLang === "japanese"}">${escapeHtml(t('nav.japanese'))}</button>
        </div>
      </div>`
    : "";

  bodyEl.innerHTML = `<p class="plan-card-tagline">${escapeHtml(tagline)}</p>
    <button class="primary plan-buy-btn" data-plan-buy="${escapeHtml(item.code)}" type="button">${escapeHtml(ctaText)}</button>
    <div class="plan-price-row">
      <strong class="plan-price-value">${escapeHtml(item.price)} ${escapeHtml(item.currency)}</strong>
      <span class="plan-price-cycle">${escapeHtml(cycleLabel)}</span>
    </div>
    <div class="plan-features-block">
      ${langPickerHtml}
      <ul class="plan-features-list">${features.map((label) => `<li>${checkSvg}<span>${escapeHtml(label)}</span></li>`).join("")}</ul>
      <details class="plan-full-details" data-details-family="${escapeHtml(family.id)}" ${detailsWasOpen ? "open" : ""}>
        <summary><span>${escapeHtml(t('plans.details'))}</span>${chevronSvg}</summary>
        <div class="plan-full-details-body">
          ${fullEntitlements.length ? `<ul class="plan-features-list plan-full-features-list">${fullEntitlements.map((label) => `<li>${checkSvg}<span>${escapeHtml(label)}</span></li>`).join("")}</ul>` : ""}
        </div>
      </details>
    </div>`;

  if (options.animateSwap) {
    bodyEl.classList.remove("is-updating");
    void bodyEl.offsetWidth;
    bodyEl.classList.add("is-updating");
  }

  const detailsEl = bodyEl.querySelector(".plan-full-details");
  const summaryEl = detailsEl?.querySelector("summary");
  if (summaryEl && detailsEl) {
    summaryEl.addEventListener("click", (event) => {
      event.preventDefault();
      animatePlanDetailsToggle(detailsEl, !detailsEl.open);
    });
    detailsEl.addEventListener("toggle", () => {
      if (detailsEl.open) expandedCardDetailsFamilies.add(family.id);
      else expandedCardDetailsFamilies.delete(family.id);
    });
  }

  bodyEl.querySelectorAll("[data-plan-buy]").forEach((btn) => {
    btn.addEventListener("click", (event) => {
      event.stopPropagation();
      selectRechargePlan(btn.dataset.planBuy);
    });
  });
  bodyEl.querySelectorAll("[data-card-lang]").forEach((btn) => {
    btn.addEventListener("click", (event) => {
      event.stopPropagation();
      const lang = btn.dataset.cardLang === "japanese" ? "japanese" : "english";
      if ($("trialLanguageSelect")) $("trialLanguageSelect").value = lang;
      const pillsEl = bodyEl.querySelector(".plan-card-lang-pills");
      if (pillsEl) pillsEl.dataset.langIndex = lang === "japanese" ? "1" : "0";
      bodyEl.querySelectorAll("[data-card-lang]").forEach((chip) => {
        const active = chip.dataset.cardLang === lang;
        chip.classList.toggle("active", active);
        chip.setAttribute("aria-pressed", String(active));
      });
    });
  });
}

function buildMembershipFamilyCard(family, plansByCode, activeMemberships) {
  const availableVariants = family.variants.filter((v) => plansByCode.has(v.planCode));
  const chosenCode = membershipCardSelections[family.id] || family.defaultPlan;
  const item = plansByCode.get(chosenCode)
    || plansByCode.get(family.defaultPlan)
    || (availableVariants[0] && plansByCode.get(availableVariants[0].planCode))
    || null;
  if (!item) return null;
  membershipCardSelections[family.id] = item.code;
  const activeIdx = Math.max(0, availableVariants.findIndex((v) => v.planCode === item.code));
  const article = document.createElement("article");
  article.className = `plan-option plan-card${family.recommended ? " is-featured" : ""}`;
  article.dataset.cardFamily = family.id;
  article.dataset.flipKey = family.id;

  const switcherHtml = availableVariants.length > 1
    ? `<div class="plan-variant-switch" role="group" aria-label="${escapeHtml(t('plans.variant',{title:family.title}))}" data-variant-count="${availableVariants.length}" data-variant-index="${activeIdx}">
        <span class="plan-variant-thumb" aria-hidden="true"></span>
        ${availableVariants.map((variant) => `<button class="plan-variant-btn ${variant.planCode === item.code ? "active" : ""}" type="button" data-card-variant="${escapeHtml(variant.planCode)}" aria-pressed="${variant.planCode === item.code}">${escapeHtml(variant.label)}</button>`).join("")}
      </div>`
    : `<span class="plan-single-mode-pill">${escapeHtml(availableVariants[0]?.label || t('plans.month'))}</span>`;

  article.innerHTML = `<div class="plan-card-top">
      <div class="plan-card-title-wrap">
        <h3>${escapeHtml(family.title)}</h3>
        <span class="plan-option-badges" data-plan-badges></span>
      </div>
      ${switcherHtml}
    </div>
    <div class="plan-card-body" data-plan-body></div>`;

  renderCardDynamicBody(article, family, item, activeMemberships);

  article.querySelectorAll("[data-card-variant]").forEach((btn, idx) => {
    btn.addEventListener("click", (event) => {
      event.stopPropagation();
      const nextCode = btn.dataset.cardVariant;
      const nextPlan = plansByCode.get(nextCode);
      if (!nextPlan) return;
      membershipCardSelections[family.id] = nextCode;
      const switchEl = article.querySelector(".plan-variant-switch");
      if (switchEl) switchEl.dataset.variantIndex = String(idx);
      article.querySelectorAll("[data-card-variant]").forEach((candidate) => {
        const active = candidate.dataset.cardVariant === nextCode;
        candidate.classList.toggle("active", active);
        candidate.setAttribute("aria-pressed", String(active));
      });
      renderCardDynamicBody(article, family, nextPlan, activeMemberships, { animateSwap: true });
    });
  });

  article.addEventListener("click", (event) => {
    if (event.target.closest("button, details, summary, input, select")) return;
    const activeCode = article.dataset.plan;
    if (activeCode) selectRechargePlan(activeCode);
  });
  return article;
}

function renderMembershipPlans(options = {}) {
  const gridEl = $("membershipRecommendedPlanList");
  const stepSection = $("membershipPlanStep");
  const showingAll = Boolean(showAllMembershipPlans);
  const previousScope = stepSection?.dataset.plansScope || "recommended";

  stepSection?.classList.remove("hidden");
  const showAllBtn = $("membershipShowAllPlansBtn");
  if (showAllBtn) {
    showAllBtn.setAttribute("aria-expanded", String(showingAll));
    showAllBtn.textContent = showingAll ? t('global.less') : t('home.allPlans');
  }

  if (gridEl) {
    if (membershipPlans.length) {
      gridEl.querySelectorAll("[data-flip-exiting]").forEach((node) => node.remove());
      const animateLayout = Boolean(options.animateLayout && previousScope !== (showingAll ? "all" : "recommended") && gridEl.querySelector(":scope > .plan-card"));
      const beforeSnapshot = animateLayout
        ? captureFlipSnapshot(gridEl, { selector: ":scope > .plan-card:not([data-flip-exiting])", getKey: (el) => el.dataset.flipKey || el.dataset.cardFamily })
        : null;
      const gridRect = animateLayout ? gridEl.getBoundingClientRect() : null;
      const existingByFamily = new Map(
        [...gridEl.querySelectorAll(":scope > .plan-card:not([data-flip-exiting])")].map((el) => [el.dataset.cardFamily, el])
      );
      const plansByCode = new Map(membershipPlans.map((item) => [item.code, item]));
      const activeMemberships = Array.isArray(state.account?.memberships) ? state.account.memberships : [];
      const visibleFamilies = MEMBERSHIP_CARD_FAMILIES.filter((family) => showingAll || family.section !== "extra");

      // If collapsing back from 4 -> 3 cards, detach exiting bilingual card cleanly at its current rect for smooth fade
      let exitingCard = null;
      if (animateLayout && !showingAll && existingByFamily.has("bilingual") && beforeSnapshot?.has("bilingual") && gridRect) {
        exitingCard = existingByFamily.get("bilingual");
        const first = beforeSnapshot.get("bilingual").rect;
        exitingCard.dataset.flipExiting = "true";
        exitingCard.setAttribute("aria-hidden", "true");
        exitingCard.style.position = "absolute";
        exitingCard.style.left = `${(first.left - gridRect.left).toFixed(2)}px`;
        exitingCard.style.top = `${(first.top - gridRect.top).toFixed(2)}px`;
        exitingCard.style.width = `${first.width.toFixed(2)}px`;
        exitingCard.style.height = `${first.height.toFixed(2)}px`;
        exitingCard.style.pointerEvents = "none";
        exitingCard.style.zIndex = "0";
      }

      if (stepSection) stepSection.dataset.plansScope = showingAll ? "all" : "recommended";

      // Remove loading notice, non-visible cards, and any prior nodes on non-FLIP re-renders
      const keptNodes = new Set();
      if (animateLayout) {
        if (exitingCard) keptNodes.add(exitingCard);
        for (const family of visibleFamilies) {
          const existing = existingByFamily.get(family.id);
          if (existing) keptNodes.add(existing);
        }
      }
      [...gridEl.children].forEach((child) => {
        if (!keptNodes.has(child)) child.remove();
      });

      for (const family of visibleFamilies) {
        const reused = animateLayout ? existingByFamily.get(family.id) : null;
        if (reused) {
          gridEl.append(reused);
        } else {
          const card = buildMembershipFamilyCard(family, plansByCode, activeMemberships);
          if (card) gridEl.append(card);
        }
      }
      syncPlanGridSiblingHeight(gridEl, false);

      if (animateLayout && beforeSnapshot) {
        if (exitingCard && typeof exitingCard.animate === "function" && !prefersReducedMotion()) {
          const exitAnim = exitingCard.animate(
            [{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(0.95)" }],
            { duration: 200, easing: "cubic-bezier(0.2, 0, 0, 1)", fill: "forwards" },
          );
          exitAnim.finished.then(() => exitingCard.remove(), () => exitingCard.remove());
        } else if (exitingCard) {
          exitingCard.remove();
        }
        playFlipSnapshot(gridEl, beforeSnapshot, {
          selector: ":scope > .plan-card:not([data-flip-exiting])",
          getKey: (el) => el.dataset.flipKey || el.dataset.cardFamily,
          duration: 360,
          scale: true,
          animateEnter: true,
        });
      }
      $("membershipPlanRecovery")?.classList.add("hidden");
    } else if (!membershipPlansPromise) {
      gridEl.innerHTML = "";
    }
  } else if (stepSection) {
    stepSection.dataset.plansScope = showingAll ? "all" : "recommended";
  }

  const singleLanguage = selectedRechargePlan === "trial_single_language";
  $("trialLanguageField")?.classList.toggle("hidden", !singleLanguage);
  if ($("trialLanguageSelect")) {
    $("trialLanguageSelect").required = singleLanguage;
  }
  $("paymentMethodField")?.classList.toggle("hidden", !selectedRechargePlan);
  renderPaymentMethods();
  renderCheckoutVariants();
  renderSelectedCheckoutPlanCard();
  updateMembershipPurchaseSummary();
  const orderLocked = Boolean(currentPaymentOrder && ["pending_payment", "user_paid", "processing"].includes(currentPaymentOrder.status));
  setPaymentControlsLocked(orderLocked);
  syncRechargeSubmitState();
}

function selectMembershipGoal(goal, options = {}) {
  const normalized = normalizedMembershipGoal(goal);
  if (!options.preserveOrder) {
    releasePaymentQr();
    currentPaymentOrder = null;
    selectedPaymentMethod = "";
    resetRechargeOrderUi();
  }
  selectedMembershipGoal = normalized;
  if (normalized === "finance") membershipCardSelections.single = "finance_monthly";
  else if (normalized === "notifications") membershipCardSelections.single = "notification_archive_access";
  else if (normalized === "english" || normalized === "japanese") membershipCardSelections.single = "trial_single_language";
  const trialLanguage = MEMBERSHIP_GOALS[normalized]?.trialLanguage;
  if (trialLanguage && $("trialLanguageSelect")) $("trialLanguageSelect").value = trialLanguage;
  if (!options.preservePlan || !membershipGoalAllowsPlan(normalized, selectedRechargePlan)) {
    selectedRechargePlan = "";
  }
  renderMembershipGoals();
  renderMembershipPlans();
  if (!options.preserveOrder) $("rechargeMessage").textContent = "";
}

function showMembershipPlanRecovery(message) {
  if (!membershipPlans.length) {
    if ($("membershipRecommendedPlanList")) $("membershipRecommendedPlanList").innerHTML = "";
  }
  $("membershipPlanError").textContent = message || t('billing.error');
  $("membershipPlanRecovery").classList.remove("hidden");
}

async function loadMembershipPlans(force = false, options = {}) {
  if (membershipPlans.length && !force) {
    renderMembershipPlans();
    return membershipPlans;
  }
  if (membershipPlansPromise) return membershipPlansPromise;
  const list = $("membershipPlanList");
  const recommendedList = $("membershipRecommendedPlanList");
  list?.setAttribute("aria-busy", "true");
  if (!membershipPlans.length && recommendedList) recommendedList.innerHTML = `<p class="plan-loading">${escapeHtml(t('checkout.plans'))}</p>`;
  $("membershipPlanRecovery")?.classList.add("hidden");

  membershipPlansPromise = (async () => {
    const data = await requestJsonGet("/api/membership/plans", {
      timeoutMs: STATUS_TIMEOUT_MS,
      controller: options.controller,
    });
    if (!Array.isArray(data.plans) || !data.plans.length) throw new Error(t('checkout.none'));
    paymentMethods = Array.isArray(data.payment_methods) ? data.payment_methods.filter((item) => ["wechat", "alipay"].includes(item.code)) : [];
    const rank = (code) => {
      const index = MEMBERSHIP_PLAN_ORDER.indexOf(code);
      return index < 0 ? MEMBERSHIP_PLAN_ORDER.length : index;
    };
    membershipPlans = [...data.plans].sort((left, right) => rank(left.code) - rank(right.code));
    renderMembershipPlans();
    return membershipPlans;
  })().catch((error) => {
    if (error?.name !== "AbortError") {
      showMembershipPlanRecovery(t('checkout.retry',{error:error.message}));
    }
    throw error;
  }).finally(() => {
    list?.setAttribute("aria-busy", "false");
    membershipPlansPromise = null;
  });
  return membershipPlansPromise;
}

async function reloadMembershipPlans() {
  const button = $("retryMembershipPlansBtn");
  button.disabled = true;
  $("rechargeMessage").textContent = t('checkout.loadingPlans');
  try {
    await loadMembershipPlans(true);
    selectRechargePlan("");
    $("rechargeMessage").textContent = selectedMembershipGoal
      ? t('checkout.reloaded')
      : t('checkout.refresh');
  } catch (error) {
    $("rechargeMessage").textContent = error.message;
  } finally {
    button.disabled = false;
  }
}

// Legacy business callers still use this name; visibility and routing have a
// single owner. The loader below must never reveal a second primary page.
function openMembershipModal(options = {}) {
  return showMembership(true, options);
}

function renderMembershipOrderHistory() {
  const section = $("membershipOrderHistory");
  const list = $("membershipOrderHistoryList");
  if (!section || !list) return;
  if (!state.session || !state.account) {
    section.classList.add("hidden");
    return;
  }
  section.classList.remove("hidden");
  if (membershipOrderHistoryError) {
    list.innerHTML = `<p class="meta-line">${escapeHtml(membershipOrderHistoryError)}</p>`;
    return;
  }
  if (!membershipOrderHistoryLoaded) {
    list.innerHTML = `<p class="meta-line">${escapeHtml(t('checkout.orderHistory'))}</p>`;
    return;
  }
  if (!membershipOrderHistory.length) {
    list.innerHTML = `<p class="meta-line">${escapeHtml(t('checkout.historyEmpty'))}</p>`;
    return;
  }
  list.innerHTML = membershipOrderHistory.slice(0, 10).map((item) => {
    const amount = `${(Number(item.amount_cents || 0) / 100).toFixed(2)} ${item.currency || "CNY"}`;
    const method = paymentMethodLabel(item.payment_method) || item.payment_method || "-";
    const planName = planDisplayName(item.plan_code,item.plan_name);
    const created = formatLocalDateTime(item.created_at, "-");
    const statusText = paymentStatusLabel(item.status);
    const actionBtn = item.status === "pending_payment"
      ? `<button class="button-ghost" type="button" data-jump-membership-view="checkout">${escapeHtml(t('checkout.continue'))}</button>`
      : ["user_paid", "processing"].includes(item.status)
        ? `<button class="button-ghost" type="button" data-jump-membership-view="orders">${escapeHtml(t('checkout.reviewing'))}</button>`
        : "";
    return `<div class="membership-history-row" data-order-status="${escapeHtml(item.status || "")}">
      <div class="membership-history-main"><strong>${escapeHtml(planName)}</strong><span>${escapeHtml(t('checkout.order'))}${escapeHtml(item.order_number || "-")} · ${escapeHtml(method)} · ${escapeHtml(created)}</span></div>
      <div class="membership-history-side"><strong>${escapeHtml(amount)}</strong><span class="status-badge">${escapeHtml(statusText)}</span>${actionBtn}</div>
    </div>`;
  }).join("");
}

function renderPaymentOrderTimeline(record) {
  const box = $("paymentOrderTimeline");
  if (!box) return;
  if (!record) {
    box.innerHTML = "";
    return;
  }
  const status = String(record.status || "");
  const terminalState = status === "rejected" ? "rejected" : ["cancelled", "expired"].includes(status) ? "cancelled" : "";
  const createdDone = Boolean(record.created_at || record.id);
  const paidDone = ["user_paid", "processing", "approved"].includes(status);
  const reviewDone = status === "approved";
  const steps = [
    { label: t('checkout.create'), detail: formatLocalDateTime(record.created_at, t('checkout.created')), state: createdDone ? "done" : "pending" },
    { label: t('checkout.scan'), detail: paidDone ? t('checkout.informed') : terminalState ? paymentStatusLabel(status) : t('checkout.after'), state: paidDone ? "done" : status === "pending_payment" ? "active" : "cancelled" },
    { label: t('checkout.admin'), detail: status === "approved" ? t('checkout.received') : status === "processing" ? t('checkout.processing') : status === "rejected" ? t('checkout.declined') : status === "user_paid" ? t('checkout.waiting') : t('checkout.later'), state: reviewDone ? "done" : status === "rejected" ? "rejected" : ["user_paid", "processing"].includes(status) ? "active" : "pending" },
    { label: t('checkout.activation'), detail: status === "approved" ? t('checkout.enabled') : t('checkout.once'), state: reviewDone ? "done" : status === "rejected" ? "rejected" : "pending" },
  ];
  box.innerHTML = `<ol class="payment-timeline-list">${steps.map((step) => `<li class="payment-timeline-item is-${escapeHtml(step.state)}"><strong>${escapeHtml(step.label)}</strong><span>${escapeHtml(step.detail)}</span></li>`).join("")}</ol>`;
}

async function loadMembershipWorkspace(options = {}) {
  if (!state.session || !state.account) {
    showAuth(t('checkout.login'), { path: "/login" });
    return;
  }
  membershipModalController?.abort();
  const controller = new AbortController();
  membershipModalController = controller;
  const sequence = ++membershipModalLoadSequence;
  releasePaymentQr();
  currentPaymentOrder = null;
  selectedRechargePlan = "";
  selectedPaymentMethod = "";
  showAllMembershipPlans = false;
  expandedCardDetailsFamilies.clear();
  if ($("paymentAgreementCheckbox")) $("paymentAgreementCheckbox").checked = false;
  selectedMembershipGoal = normalizedMembershipGoal(options.goal);
  if (selectedMembershipGoal === "finance") membershipCardSelections.single = "finance_monthly";
  else if (selectedMembershipGoal === "notifications") membershipCardSelections.single = "notification_archive_access";
  else if (selectedMembershipGoal === "english" || selectedMembershipGoal === "japanese") membershipCardSelections.single = "trial_single_language";
  const initialLang = MEMBERSHIP_GOALS[selectedMembershipGoal]?.trialLanguage;
  if (initialLang && $("trialLanguageSelect")) $("trialLanguageSelect").value = initialLang;
  resetRechargeOrderUi();
  setMembershipView(options.view === "orders" ? MEMBERSHIP_VIEWS.ORDERS : MEMBERSHIP_VIEWS.PLANS);
  renderMembershipCurrentSummary();
  renderMembershipGoals();
  renderMembershipPlans();
  renderMembershipOrderHistory();
  $("rechargeMessage").textContent = t('checkout.loadingOrders');
  let openOrder = null;
  const loadErrors = [];
  const [plansResult, ordersResult] = await Promise.allSettled([
    loadMembershipPlans(options.forcePlans === true, { controller }),
    apiGet("/api/recharge/mine", { controller }),
  ]);
  if (sequence !== membershipModalLoadSequence) return membershipPlans;
  if (plansResult.status === "rejected" && plansResult.reason?.name !== "AbortError") {
    loadErrors.push(plansResult.reason?.message || t('checkout.failed'));
  }
  if (ordersResult.status === "fulfilled") {
    membershipOrderHistory = Array.isArray(ordersResult.value.requests) ? ordersResult.value.requests : [];
    membershipOrderHistoryLoaded = true;
    membershipOrderHistoryError = "";
    const restoredOrder = membershipOrderHistory.find((item) => ["pending_payment", "user_paid", "processing"].includes(item.status)) || null;
    if (restoredOrder && normalizedPaymentMethod(restoredOrder.payment_method)) {
      openOrder = restoredOrder;
    } else if (restoredOrder) {
      loadErrors.push(t('checkout.old'));
    }
  } else if (ordersResult.reason?.name !== "AbortError") {
    membershipOrderHistoryError = ordersResult.reason?.message || t('checkout.orderError');
    loadErrors.push(membershipOrderHistoryError);
  }
  renderMembershipOrderHistory();
  renderAccountMembershipTab();
  if (!state.session || !state.account) {
    closeModal("membershipModal", true);
    return;
  }
  if (currentPaymentOrder && ["pending_payment", "user_paid", "processing"].includes(currentPaymentOrder.status)) {
    return membershipPlans;
  }
  if (openOrder) {
    // Direct /recharge always allows browsing Plans first even if an open/review order exists; switch view only if requested explicitly.
    renderPaymentOrder(openOrder, { preserveView: options.view !== "orders" && options.view !== "checkout" });
    $("rechargeMessage").textContent = options.view === "orders"
      ? ({
        pending_payment: t('checkout.payOrCancel'),
        user_paid: t('checkout.notice'),
        processing: t('checkout.check'),
      }[openOrder.status] || "")
      : "";
  } else if (loadErrors.length) {
    $("rechargeMessage").textContent = t('checkout.partial',{errors:[...new Set(loadErrors)].join(displayLanguage()==='en'?' / ':'；')});
  } else {
    $("rechargeMessage").textContent = "";
  }
  renderMembershipCurrentSummary();
  return membershipPlans;
}

function selectRechargePlan(plan, options = {}) {
  const planCode = String(plan || "").trim();
  if (planCode && currentPaymentOrder && ["pending_payment", "user_paid", "processing"].includes(currentPaymentOrder.status) && !options.preserveOrder) {
    if (currentPaymentOrder.status === "pending_payment") {
      renderPaymentOrder(currentPaymentOrder);
      $("rechargeMessage").textContent = t('checkout.existing');
    } else {
      renderPaymentOrder(currentPaymentOrder, { preserveView: false });
      $("rechargeMessage").textContent = t('checkout.pendingReview');
    }
    return;
  }
  if (planCode) {
    const family = planCardFamilyForCode(planCode);
    if (family) membershipCardSelections[family.id] = planCode;
    selectedMembershipGoal = membershipGoalForPlan(planCode, $("trialLanguageSelect")?.value);
  }
  if (!options.preserveOrder) releasePaymentQr();
  if (!options.preserveOrder && planCode !== selectedRechargePlan) {
    selectedPaymentMethod = "";
    if ($("paymentAgreementCheckbox")) $("paymentAgreementCheckbox").checked = false;
  }
  selectedRechargePlan = planCode;
  if (!options.preserveOrder) {
    currentPaymentOrder = null;
    resetRechargeOrderUi();
  }
  renderMembershipGoals();
  renderMembershipPlans();
  if (planCode && !options.preserveOrder) {
    setMembershipView(MEMBERSHIP_VIEWS.CHECKOUT);
  } else if (!planCode && !options.preserveOrder) {
    setMembershipView(MEMBERSHIP_VIEWS.PLANS);
  }
  if (!options.preserveOrder) $("rechargeMessage").textContent = "";
}

function renderPaymentOrder(record, options = {}) {
  if (!record) return;
  const orderPaymentMethod = normalizedPaymentMethod(record.payment_method);
  if (!orderPaymentMethod) {
    releasePaymentQr();
    currentPaymentOrder = null;
    selectedPaymentMethod = "";
    resetRechargeOrderUi();
    renderMembershipPlans();
    setMembershipView(MEMBERSHIP_VIEWS.PLANS);
    $("rechargeMessage").textContent = t('checkout.legacy');
    return;
  }
  currentPaymentOrder = record;
  const preserveBrowseView = Boolean(options.preserveView && membershipViewState === MEMBERSHIP_VIEWS.PLANS);
  const orderFamily = planCardFamilyForCode(record.plan_code);
  if (orderFamily && !preserveBrowseView) membershipCardSelections[orderFamily.id] = record.plan_code;
  selectedMembershipGoal = membershipGoalForPlan(record.plan_code, record.trial_language);
  selectedRechargePlan = record.plan_code;
  selectedPaymentMethod = orderPaymentMethod;
  renderMembershipGoals();
  if (!preserveBrowseView) renderMembershipPlans();
  const isActiveOrder = ["pending_payment", "user_paid", "processing"].includes(record.status);
  setPaymentControlsLocked(isActiveOrder);
  const plan = membershipPlans.find((item) => item.code === record.plan_code);
  $("paymentUsername").textContent = record.username || state.account?.username || "-";
  $("paymentPlan").textContent = planDisplayName(record.plan_code,record.plan_name || plan?.name);
  const languageLabel = { english: t('nav.english'), japanese: t('nav.japanese') }[record.trial_language] || "";
  $("paymentLanguageTerm").classList.toggle("hidden", !languageLabel);
  $("paymentLanguage").classList.toggle("hidden", !languageLabel);
  $("paymentLanguage").textContent = languageLabel || "-";
  if (languageLabel && !preserveBrowseView) $("trialLanguageSelect").value = record.trial_language;
  $("paymentMethod").textContent = paymentMethodLabel(orderPaymentMethod);
  $("paymentAmount").textContent = `${(Number(record.amount_cents || 0) / 100).toFixed(2)} ${record.currency || "CNY"}`;
  $("paymentOrderNumber").textContent = record.order_number || "-";
  $("paymentNote").textContent = record.payment_note || "-";
  $("paymentStatus").textContent = paymentStatusLabel(record.status);
  if ($("paymentOrderExpiry")) {
    $("paymentOrderExpiry").textContent = record.expires_at
      ? `${formatLocalDateTime(record.expires_at, t('checkout.valid'))}${record.status === "expired" ? t('checkout.expired') : ""}`
      : t('checkout.deadline');
  }
  if ($("membershipReviewBadge")) $("membershipReviewBadge").textContent = paymentStatusLabel(record.status);
  if ($("membershipReviewHeading")) {
    $("membershipReviewHeading").textContent = record.status === "processing"
      ? t('checkout.adminChecking')
      : t('billing.submitted');
  }
  renderPaymentOrderTimeline(record);
  $("paymentQrLabel").textContent = t('checkout.use',{method:paymentMethodLabel(orderPaymentMethod)});
  $("confirmPaymentBtn").classList.toggle("hidden", record.status !== "pending_payment");
  $("cancelPaymentOrderBtn").classList.toggle("hidden", record.status !== "pending_payment");
  setMessageText($('submitRechargeBtn'),{
    pending_payment:'checkout.orderLocked',
    user_paid:'billing.waiting',
    processing:'checkout.reviewer',
  }[record.status] || 'billing.create');
  $("submitRechargeBtn").disabled = isActiveOrder;

  if (options.preserveView && membershipViewState === MEMBERSHIP_VIEWS.PLANS) {
    setMembershipView(MEMBERSHIP_VIEWS.PLANS);
  } else if (record.status === "pending_payment") {
    setMembershipView(MEMBERSHIP_VIEWS.CHECKOUT);
    loadPaymentQr(record, membershipModalLoadSequence);
  } else if (["user_paid", "processing"].includes(record.status)) {
    releasePaymentQr();
    setMembershipView(MEMBERSHIP_VIEWS.ORDERS);
  } else {
    releasePaymentQr();
    currentPaymentOrder = null;
    setPaymentControlsLocked(false);
    setMembershipView(MEMBERSHIP_VIEWS.ORDERS);
  }
  renderMembershipCurrentSummary();
}

async function refreshOrderHistory() {
  const button = $("refreshOrderHistoryBtn");
  const reviewButton = $("refreshReviewOrderBtn");
  if (button) button.disabled = true;
  if (reviewButton) reviewButton.disabled = true;
  try {
    const data = await apiGet("/api/recharge/mine");
    membershipOrderHistory = Array.isArray(data.requests) ? data.requests : [];
    membershipOrderHistoryLoaded = true;
    membershipOrderHistoryError = "";
    if (currentPaymentOrder?.id) {
      const updated = membershipOrderHistory.find((item) => item.id === currentPaymentOrder.id);
      if (updated) {
        if (updated.status === "approved") {
          currentPaymentOrder = null;
          try {
            const me = await apiGet("/api/me");
            if (me?.account) applyAccount(me.account);
          } catch {}
          setPaymentControlsLocked(false);
          setMembershipView("orders");
          $("rechargeMessage").textContent = t('checkout.granted');
        } else {
          renderPaymentOrder(updated);
        }
      }
    }
    renderMembershipOrderHistory();
    renderMembershipCurrentSummary();
    renderAccountMembershipTab();
  } catch (error) {
    membershipOrderHistoryError = error?.message || t('checkout.reloadError');
    renderMembershipOrderHistory();
  } finally {
    if (button) button.disabled = false;
    if (reviewButton) reviewButton.disabled = false;
  }
}

async function refreshPaymentOrder() {
  const button = $("refreshPaymentOrderBtn");
  if (button) button.disabled = true;
  try {
    await refreshOrderHistory();
    if (currentPaymentOrder) {
      $("rechargeMessage").textContent = t('checkout.refreshed',{status:paymentStatusLabel(currentPaymentOrder.status)});
    }
  } finally {
    if (button) button.disabled = false;
  }
}

async function submitRechargeRequest() {
  if (!state.account || !state.session) {
    closeModal("membershipModal", true);
    showAuth(t('checkout.signIn'), { path: "/login", replace: true });
    return;
  }
  const button = $("submitRechargeBtn");
  if (currentPaymentOrder && ["pending_payment", "user_paid", "processing"].includes(currentPaymentOrder.status)) return;
  if (!selectedRechargePlan) {
    $("rechargeMessage").textContent = t('checkout.choosePlan');
    return;
  }
  if (!$("paymentAgreementCheckbox")?.checked) {
    $("rechargeMessage").textContent = t('checkout.terms');
    $("paymentAgreementCheckbox")?.focus();
    return;
  }
  const paymentMethod = normalizedPaymentMethod(selectedPaymentMethod);
  if (!paymentMethod) {
    $("rechargeMessage").textContent = t('checkout.choose');
    $("paymentMethodField")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    return;
  }
  button.disabled = true;
  try {
    const data = await api("/api/recharge/request", {
      plan: selectedRechargePlan,
      payment_method: paymentMethod,
      trial_language: selectedRechargePlan === "trial_single_language" ? $("trialLanguageSelect").value : "",
    });
    if (normalizedPaymentMethod(data.request?.payment_method) !== paymentMethod) {
      throw new Error(t('checkout.methodError'));
    }
    renderPaymentOrder(data.request);
    void refreshOrderHistory();
    $("rechargeMessage").textContent = data.created
      ? t('checkout.qr')
      : t('checkout.restored');
  } catch (error) {
    $("rechargeMessage").textContent = error.message;
  } finally {
    syncRechargeSubmitState();
  }
}

async function cancelRechargeOrder() {
  if (!currentPaymentOrder?.id || currentPaymentOrder.status !== "pending_payment") return;
  const button = $("cancelPaymentOrderBtn");
  button.disabled = true;
  try {
    await api("/api/recharge/cancel", { request_id: currentPaymentOrder.id });
    const retainedPlan = currentPaymentOrder.plan_code;
    const retainedGoal = membershipGoalAllowsPlan(selectedMembershipGoal, retainedPlan)
      ? selectedMembershipGoal
      : membershipGoalForPlan(retainedPlan, currentPaymentOrder.trial_language);
    releasePaymentQr();
    currentPaymentOrder = null;
    selectedMembershipGoal = retainedGoal;
    selectRechargePlan(retainedPlan);
    void refreshOrderHistory();
    $("rechargeMessage").textContent = t('checkout.cancelled');
  } catch (error) {
    $("rechargeMessage").textContent = error.message;
  } finally {
    button.disabled = false;
  }
}

async function confirmRechargePayment() {
  if (!currentPaymentOrder?.id || currentPaymentOrder.status !== "pending_payment") return;
  if (!normalizedPaymentMethod(currentPaymentOrder.payment_method)) {
    $("rechargeMessage").textContent = t('journey.method');
    return;
  }
  const button = $("confirmPaymentBtn");
  button.disabled = true;
  try {
    const data = await api("/api/recharge/confirm", { request_id: currentPaymentOrder.id });
    renderPaymentOrder(data.request);
    void refreshOrderHistory();
    $("rechargeMessage").textContent = t('ops.notified');
  } catch (error) {
    $("rechargeMessage").textContent = error.message;
  } finally {
    button.disabled = false;
  }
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

function adminUserById(id) {
  return [...adminUsers, ...adminMessageTargetUsers, ...adminRoleCandidateUsers].find((user) => user.id === id);
}

function adminUsersQueryPath({ page = 1, query = null, match = null, limit = 30 } = {}) {
  const params = new URLSearchParams();
  const cleanQuery = query === null ? ($("adminUserSearch")?.value.trim() || "") : String(query || "").trim();
  const cleanMatch = match === null ? ($("adminUserMatch")?.value || "partial") : match;
  if (cleanQuery) params.set("q", cleanQuery);
  params.set("match", cleanMatch === "exact" ? "exact" : "partial");
  params.set("page", String(Math.max(1, Number(page) || 1)));
  params.set("limit", String(Math.max(10, Math.min(Number(limit) || 30, 100))));
  return `/api/admin/users?${params.toString()}`;
}

function mergeAdminUserPage(users, append) {
  if (!append) return [...users];
  const merged = new Map(adminUsers.map((user) => [user.id, user]));
  users.forEach((user) => merged.set(user.id, user));
  return [...merged.values()];
}

function adminEntitlementLabelList(entitlements) {
  return (entitlements || []).map((item) => ({
    language_japanese_access: t('nav.japanese'),
    language_english_access: t('nav.english'),
    language_all_access: t('entitlement.allLanguages'),
    tools_access: t('nav.tools'),
    tools_batch_access: t('plans.batch'),
    temporary_share_access: t('share.temporary'),
    save_tool_config: t('entitlement.config'),
    finance_access: t('nav.finance'),
    notification_archive_access: t('userAdmin.notifications'),
    all_features_access: t('entitlement.features'),
  }[item] || item));
}

function adminEditSnapshot() {
  return JSON.stringify([
    $("adminEditUserId")?.value || "",
    $("adminMembershipAction")?.value || "grant",
    $("adminMembershipSelect")?.value || "trial_single_language",
    $("adminTrialLanguageSelect")?.value || "",
    $("adminMembershipStart")?.value || "",
    $("adminMembershipExpires")?.value || "",
    $("adminMembershipNote")?.value || "",
    Boolean($("adminPreserveJapanese")?.checked),
  ]);
}

function isAdminEditDirty() {
  if (!adminEditInitialSnapshot) return false;
  return adminEditSnapshot() !== adminEditInitialSnapshot;
}

function ensureAdminToolNameMap() {
  if (adminToolNameMap) return Promise.resolve(adminToolNameMap);
  return loadToolCatalogModule()
    .then((mod) => {
      const map = new Map();
      (mod?.TOOLS || []).forEach((tool) => {
        if (tool?.id) map.set(tool.id, tool.name || tool.id);
      });
      adminToolNameMap = map;
      return map;
    })
    .catch(() => null);
}

function openAdminDetailDrawer({ title, subtitle = "", bodyHtml = "", actionsHtml = "", onBind = null }) {
  const drawer = $("adminDetailDrawer");
  if (!drawer) return;
  if ($("adminDetailTitle")) $("adminDetailTitle").textContent = title || t('userAdmin.details');
  if ($("adminDetailSubtitle")) $("adminDetailSubtitle").textContent = subtitle || "";
  if ($("adminDetailBody")) $("adminDetailBody").innerHTML = bodyHtml;
  if ($("adminDetailActions")) $("adminDetailActions").innerHTML = actionsHtml;
  if ($("adminDetailStatus")) setInlineFeedback("adminDetailStatus", "idle", "");
  if (typeof onBind === "function") onBind(drawer);
  document.documentElement.dataset.rightDrawerOpen = "true";
  openModal("adminDetailDrawer");
}

async function showModeration() {
  const root = $("moderationRoot"), session = state.session;
  const valid = () => state.session === session && isAdmin();
  if (!valid()) return;
  try {
    const { loadModeration } = await import(`./js/admin/moderation.js?release=${encodeURIComponent(ASSET_RELEASE)}`);
    if (valid()) await loadModeration({ root, api, apiGet, stepup: task27Ui.stepup, escapeHtml, valid });
  } catch { if (valid()) root.textContent = t('moderation.failed'); }
}

async function showPublicContentModeration() {
  try {
    const mod = await loadProfileModule();
    await mod.loadPublicContentModeration({ api, apiGet });
  } catch (error) {
    if ($("adminPublicContentList")) $("adminPublicContentList").textContent = error?.message || "";
  }
}

function switchAdminView(viewId) {
  const targetBtn = document.querySelector(`[data-admin-view="${viewId}"]`);
  if (!targetBtn || targetBtn.classList.contains("hidden")) return false;
  document.querySelectorAll("[data-admin-view]").forEach((item) => {
    const active = item === targetBtn;
    item.classList.toggle("active", active);
    item.setAttribute("aria-selected", String(active));
  });
  document.querySelectorAll(".admin-view").forEach((view) => view.classList.toggle("active", view.id === viewId));
  refreshWorkspaceShell();
  if (viewId === "adminModerationView") void showModeration();
  if (viewId === "adminPublicContentView") void showPublicContentModeration();
  if (viewId === "adminFeedbackView") loadAdminFeedback();
  if (viewId === "adminEmailView") loadAdminEmailCenterFn?.();
  if (viewId === "adminObservabilityView") loadAdminObservabilityFn?.();
  if (viewId === "adminCostView") loadAdminCostControlFn?.();
  if (viewId === "adminFeatureFlagsView" && !document.querySelectorAll("#featureFlagSelect option").length) {
    void featureConsole?.load();
  }
  return true;
}

let loadAdminEmailCenterFn = null;
let loadAdminObservabilityFn = null;
let loadAdminCostControlFn = null;

function renderAdminUsers(data = null, { append = false } = {}) {
  if (data && Array.isArray(data.users)) {
    adminUsers = mergeAdminUserPage(data.users, append);
    adminUserPage = {
      page: Number(data.page || 1),
      limit: Number(data.limit || 30),
      total: Number(data.total || 0),
      has_more: Boolean(data.has_more),
      query: String(data.query || ""),
      match: data.match === "exact" ? "exact" : "partial",
    };
    if (!$('adminMessageTargetSearch')?.value.trim()) adminMessageTargetUsers = [...adminUsers];
    if (!$('adminRoleUserSearch')?.value.trim()) adminRoleCandidateUsers = [...adminUsers];
  } else if (Array.isArray(data)) {
    adminUsers = data;
    adminUserPage = { ...adminUserPage, page: 1, total: data.length, has_more: false };
    if (!$('adminRoleUserSearch')?.value.trim()) adminRoleCandidateUsers = [...adminUsers];
  }
  const localFilter = $("adminUserFilter")?.value || "all";
  const visibleUsers = adminUsers.filter((user) => {
    if (localFilter === "paid") return Array.isArray(user.memberships) && user.memberships.length > 0;
    if (localFilter === "admin") return Boolean(user.is_admin || user.is_super_admin);
    if (localFilter === "banned") return Boolean(user.banned);
    return true;
  });
  const list = $("adminUserList");
  const count = $("adminUserCount");
  if (count) {
    const baseText = adminUserPage.query
      ? t('ops.users',{a:adminUserPage.total,b:adminUsers.length})
      : t('view.loaded',{total:adminUserPage.total,loaded:adminUsers.length});
    count.textContent = localFilter === "all" ? baseText : t('ops.filtered',{a:baseText,b:visibleUsers.length});
  }
  if (!adminUserPage.query) setAdminKpi("adminKpiUsers", adminUserPage.total);
  reconcileKeyedRows(list, visibleUsers, {
    key: user => user.id,
    signature: user => JSON.stringify([user, isSuperAdmin(), state.account?.id]),
    empty: `<p class="admin-empty-state">${adminUserPage.query || localFilter !== "all" ? t('ops.empty') : t('ops.noUsers')}</p>`,
    render: (user) => {
    const protectedUser = user.is_super_admin || user.id === state.account?.id;
    const roleLabel = user.is_super_admin ? t('plans.siteOwner') : user.is_admin ? t('global.adminDelegate') : t('home.basic');
    const roleTone = user.is_super_admin ? "owner" : user.is_admin ? "admin" : "user";
    const stateClass = user.banned ? "account-state-bad" : "account-state-good";
    const summary = accountMembershipSummary(user);
    const memberships = (user.memberships || []).map((item) => `${planDisplayName(item.plan_code,item.plan_name)}${item.is_lifetime ? ' · '+t('home.lifetime') : item.expires_at ? ' · '+t('entitlement.until',{time:formatLocalDateTime(item.expires_at)}) : ""}`).join("；") || t('entitlement.noPlan');
    const entitlements = adminEntitlementLabelList(user.entitlements).join(document.documentElement.lang==='en'?', ':'、') || t('home.available');
    const registeredAt = formatLocalDateTime(user.registered_at || user.created_at, t('ideas.unknown'));
    return `<article class="admin-user-card" data-user-id="${escapeHtml(user.id)}" ${protectedUser ? "" : 'data-row-clickable="true"'}>
      <div class="admin-user-identity">
        <div class="admin-user-head-line">
          <h2>${escapeHtml(user.username)}</h2>
          <span class="status-badge admin-role-badge" data-role-tone="${roleTone}">${escapeHtml(roleLabel)}</span>
          <span class="admin-status-inline ${stateClass}">${user.banned ? t('ops.banned') : t('global.ok')}</span>
        </div>
        <div class="admin-user-id-row">
          <code class="admin-user-id">${escapeHtml(user.id)}</code>
          <button class="button-ghost admin-copy-btn" type="button" data-copy-user-id="${escapeHtml(user.id)}" data-copy-label="${escapeHtml(t('global.copyId'))}">${escapeHtml(t('global.copyId'))}</button>
        </div>
      </div>
      <div class="admin-user-facts">
        <p><span>${escapeHtml(t('global.plan'))}</span><strong>${escapeHtml(summary.name)}</strong></p>
        <p><span>${escapeHtml(t('global.access'))}</span><span class="admin-fact-value">${escapeHtml(memberships)} · ${escapeHtml(entitlements)}</span></p>
      </div>
      <div class="admin-user-security">
        <p><span class="admin-field-name">${escapeHtml(t('global.registered'))}</span><time class="admin-last-login">${escapeHtml(registeredAt)}</time></p>
        <p><span class="admin-field-name">${escapeHtml(t('global.last'))}</span><time class="admin-last-login">${escapeHtml(formatLocalDateTime(user.last_login_at, t('global.never')))}</time></p>
      </div>
      <div class="action-row compact admin-user-actions">
        <button class="button-secondary" data-admin-user-audit type="button">${escapeHtml(t('global.source'))}</button>
        <button class="button-secondary" data-admin-edit type="button" ${protectedUser ? `disabled title="${escapeHtml(t('global.protectedAccount'))}"` : ""}>${protectedUser ? t('global.protected') : t('global.manage')}</button>
      </div>
    </article>`;
    },
  });
  const loadMore = $("adminUserLoadMoreBtn");
  if (loadMore) {
    loadMore.classList.toggle("hidden", !adminUserPage.has_more);
    loadMore.disabled = false;
    loadMore.textContent = t('ops.more',{a:Math.max(0, adminUserPage.total - adminUsers.length)});
  }
  renderAdminMessageTargets();
  if (adminRoleState) renderAdminRoles();
}

async function loadAdminUsers({ page = 1, append = false } = {}) {
  const list = $("adminUserList");
  const loadMore = $("adminUserLoadMoreBtn");
  const sequence = ++adminUserSearchSequence;
  if (adminUserSearchAbortController) adminUserSearchAbortController.abort();
  adminUserSearchAbortController = typeof AbortController === "function" ? new AbortController() : null;
  const query = $("adminUserSearch")?.value.trim() || "";
  const match = $("adminUserMatch")?.value || "partial";
  list?.setAttribute("aria-busy", "true");
  if (loadMore) {
    loadMore.disabled = true;
    loadMore.textContent = t('view.loading');
  }
  try {
    const data = await apiGet(adminUsersQueryPath({ page, query, match }), adminUserSearchAbortController ? { signal: adminUserSearchAbortController.signal } : {});
    if (sequence !== adminUserSearchSequence) return;
    renderAdminUsers(data, { append });
    $("adminError").textContent = "";
  } catch (error) {
    if (error?.name === "AbortError" || error?.code === "request_aborted") return;
    if (sequence !== adminUserSearchSequence) return;
    $("adminError").textContent = error.message;
    if (!adminUsers.length) list.innerHTML = `<p class="admin-empty-state">${escapeHtml(error.message)}</p>`;
  } finally {
    if (sequence !== adminUserSearchSequence) return;
    list?.setAttribute("aria-busy", "false");
    if (loadMore && loadMore.disabled) {
      loadMore.disabled = false;
      loadMore.textContent = t('ops.reload');
    }
  }
}

function markAdminUserSearchPending() {
  adminUserSearchSequence += 1;
  if (adminUserSearchAbortController) {
    adminUserSearchAbortController.abort();
    adminUserSearchAbortController = null;
  }
  const list = $("adminUserList");
  if (list) {
    list.setAttribute("aria-busy", "true");
  }
  if ($("adminUserCount")) $("adminUserCount").textContent = t('ops.searching');
  const loadMore = $("adminUserLoadMoreBtn");
  if (loadMore) loadMore.classList.add("hidden");
}

function rechargeTone(status) {
  if (["activated", "approved"].includes(status)) return "success";
  if (["pending", "pending_payment", "user_paid", "processing"].includes(status)) return "pending";
  if (status === "rejected") return "error";
  return "neutral";
}

function processRechargeRequest(request, action, triggerBtn = null) {
  if (!request || request.status !== "user_paid") return;
  const amountText = `${(Number(request.amount_cents || 0) / 100).toFixed(2)} ${request.currency || "CNY"}`;
  const planName = request.plan_name || membershipLabel(request.plan_code || request.plan);
  const summary = action === "approve"
    ? t('ops.accept',{a:request.username,b:amountText,c:planName})
    : t('ops.reject',{a:request.username,b:amountText,c:planName,d:request.order_number || request.id});
  askConfirmation(
    summary,
    ({ confirmButton } = {}) => withInteractionFeedback(
      confirmButton || triggerBtn,
      `admin-recharge-${action}`,
      async () => {
        await api("/api/admin/recharge/process", {
          request_id: request.id,
          action,
          admin_note: action === "approve" ? "管理员人工核对付款通过" : "管理员人工核对未通过",
        });
        await loadAdminData();
        closeModal("adminDetailDrawer", true);
        showAchievementToast(action === "approve" ? t('ops.approved') : t('ops.declined'), {
          tone: action === "approve" ? "success" : "info",
          dedupeKey: `admin:recharge:${request.id}`,
        });
      },
    ),
  );
}

function refundRechargeRequest(request, triggerBtn = null) {
  if (!request || request.status !== "approved" || request.refunded) return;
  const amountText = `${(Number(request.amount_cents || 0) / 100).toFixed(2)} ${request.currency || "CNY"}`;
  const planName = request.plan_name || membershipLabel(request.plan_code || request.plan);
  askConfirmation(
    t('ops.refund',{a:request.username,b:request.order_number || request.id,c:amountText,d:planName}),
    ({ confirmButton } = {}) => withInteractionFeedback(
      confirmButton || triggerBtn,
      "admin-recharge-refund",
      async () => {
        await api("/api/admin/recharge/refund", {
          request_id: request.id,
          reason: `管理员登记退款（${request.order_number || request.id}）`,
        });
        await loadAdminData();
        closeModal("adminDetailDrawer", true);
        showAchievementToast(t('ops.refunded'), {
          tone: "info",
          dedupeKey: `admin:refund:${request.id}`,
        });
      },
    ),
  );
}

async function openAdminMembershipAudit(userId) {
  if (!userId) return;
  try {
    const data = await apiGet(`/api/admin/membership/consistency?user_id=${encodeURIComponent(userId)}`);
    const detail = data?.user_detail;
    const acc = detail?.account || {};
    const memberships = Array.isArray(detail?.memberships) ? detail.memberships : [];
    const overrides = Array.isArray(detail?.overrides) ? detail.overrides : [];
    const orders = Array.isArray(detail?.orders) ? detail.orders : [];
    const refunds = Array.isArray(detail?.refunds) ? detail.refunds : [];
    const audits = Array.isArray(detail?.audit_logs) ? detail.audit_logs : [];
    const sourceLabelMap = {
      cloudflare_d1: t('ops.authority'),
      recharge: t('ops.fulfillment'),
      payment_order: t('ops.fulfillment'),
      manual_grant: t('ops.granted'),
      admin: t('ops.manual'),
      migration_import: t('ops.migration'),
      trial: t('ops.trial'),
    };
    const statusLabelMap = {
      active: t('ops.active'),
      expired: t('moderation.expired'),
      revoked: t('ops.revoked'),
      refunded: t('ops.settled'),
    };
    const labelOfSource = (raw) => sourceLabelMap[String(raw || "")] || String(raw || t('ops.unspecified'));
    const labelOfStatus = (raw) => statusLabelMap[String(raw || "")] || String(raw || "-");
    const bodyHtml = `
      <section class="admin-editor-section">
        <dl class="admin-detail-dl admin-detail-kv-grid">
          <dt>${escapeHtml(t('ops.plans'))}</dt><dd><strong>${escapeHtml(acc.membership_summary?.label || membershipLabel(acc.membership))}</strong> · <span class="admin-detail-source">${escapeHtml(labelOfSource(acc.membership_source || "cloudflare_d1"))}</span></dd>
          <dt>${escapeHtml(t('ops.access'))}</dt><dd>${escapeHtml(adminEntitlementLabelList(acc.entitlements).join("、") || t('ops.basic'))}</dd>
          ${Array.isArray(acc.revoked_entitlements) && acc.revoked_entitlements.length ? `<dt>${escapeHtml(t('ops.restrictions'))}</dt><dd class="admin-detail-revoked">${escapeHtml(adminEntitlementLabelList(acc.revoked_entitlements).join("、"))}</dd>` : ""}
        </dl>
      </section>
      <section class="admin-editor-section">
        <h3>${escapeHtml(t('ops.sourcePeriod', {a:memberships.length}))}</h3>
        ${memberships.length ? `<ol class="admin-detail-timeline">${memberships.map((m) => `<li><strong>${escapeHtml(m.plan_name || membershipLabel(m.plan_code))}</strong> · <span class="status-badge" data-tone="${m.status === "active" ? "ok" : "neutral"}">${escapeHtml(labelOfStatus(m.status))}</span> · <span>${escapeHtml(labelOfSource(m.source))}</span><time>${m.is_lifetime ? t('global.validForever') : `${escapeHtml(formatLocalDateTime(m.starts_at))} ~ ${escapeHtml(formatLocalDateTime(m.expires_at))}`}</time><p>${escapeHtml(m.source_ref ? t('ops.related',{a:m.source_ref}) : "")}${m.created_by ? t('ops.operator',{a:escapeHtml(m.created_by)}) : ""}</p></li>`).join("")}</ol>` : `<p class="meta-line">${escapeHtml(t('ops.noPlans'))}</p>`}
      </section>
      ${refunds.length ? `<section class="admin-editor-section"><h3>${escapeHtml(t('ops.refundLog', {a:refunds.length}))}</h3><ol class="admin-detail-timeline">${refunds.map((r) => `<li><strong>${escapeHtml(t('ops.order', {a:r.order_number||r.payment_order_id}))}</strong> · <span>${(Number(r.refund_amount_cents ?? r.refund_cents ?? 0) / 100).toFixed(2)} ${escapeHtml(r.currency || "CNY")}</span><time>${escapeHtml(formatLocalDateTime(r.refunded_at || r.created_at))}</time><p>${escapeHtml([r.actor_username ? t('ops.handler',{a:r.actor_username}) : "", r.reason].filter(Boolean).join(" · "))}</p></li>`).join("")}</ol></section>` : ""}
      ${overrides.length ? `<section class="admin-editor-section"><h3>${escapeHtml(t('ops.overrides', {a:overrides.length}))}</h3><ul class="admin-cost-catalog-list">${overrides.map((ov) => `<li>${escapeHtml(entitlementLabel(ov.entitlement_code))}（<code>${escapeHtml(ov.entitlement_code)}</code>）：<strong>${ov.allowed ? t('ops.grant') : t('ops.revoke')}</strong> · ${escapeHtml(ov.updated_by || "-")} · ${escapeHtml(ov.note || t('ops.noNote'))}</li>`).join("")}</ul></section>` : ""}
      ${orders.length ? `<section class="admin-editor-section"><h3>${escapeHtml(t('ops.recent', {a:orders.length}))}</h3><ul class="admin-cost-catalog-list">${orders.slice(0, 10).map((o) => `<li><code>${escapeHtml(o.order_number)}</code> · ${escapeHtml(rechargeStatusLabel(o.status))}${o.refunded ? t('ops.returned') : ""} · ${(Number(o.amount_cents || 0) / 100).toFixed(2)} ${escapeHtml(o.currency)}</li>`).join("")}</ul></section>` : ""}
      ${audits.length ? `<section class="admin-editor-section"><h3>${escapeHtml(t('ops.changes', {a:audits.length}))}</h3><ol class="admin-detail-timeline">${audits.slice(0, 10).map((a) => `<li><strong>${escapeHtml(a.action)}</strong><time>${escapeHtml(formatLocalDateTime(a.created_at))}</time><p>${escapeHtml([a.actor_username, a.note].filter(Boolean).join(" · "))}</p></li>`).join("")}</ol></section>` : ""}
    `;
    openAdminDetailDrawer({
      title: t('ops.reconcile',{a:acc.username || userId}),
      subtitle: t('ops.source'),
      bodyHtml,
    });
  } catch (error) {
    showAchievementToast(error?.message || t('ops.unavailable'), { tone: "warn" });
  }
}

async function runAdminMembershipConsistencyCheck() {
  const el = $("adminConsistencySummary");
  if (el) el.textContent = t('ops.audit');
  try {
    const data = await apiGet("/api/admin/membership/consistency");
    const s = data?.summary || {};
    const ok = Number(s.issue_count || 0) === 0;
    if (el) {
      el.textContent = ok
        ? t('ops.pass',{a:s.finance_notification_isolation_ok ? t('ops.ok') : t('ops.issue'),b:Number(s.refund_count || 0)})
        : t('ops.issues',{a:s.issue_count,b:s.duplicate_lifetime_memberships || 0,c:s.duplicate_fulfillments || 0,d:s.orphan_approved_orders || 0,e:s.lifetime_expiry_anomalies || 0});
    }
    showAchievementToast(ok ? t('ops.consistent') : t('ops.alert',{a:s.issue_count}), {
      tone: ok ? "success" : "warn",
    });
  } catch (error) {
    if (el) el.textContent = error?.message || t('ops.failure');
  }
}

function openAdminRechargeDetail(requestId) {
  const request = adminRechargeRequests.find((item) => item.id === requestId);
  if (!request) return;
  const amountText = `${(Number(request.amount_cents || 0) / 100).toFixed(2)} ${request.currency || "CNY"}`;
  const planName = request.plan_name || membershipLabel(request.plan_code || request.plan);
  const statusTone = rechargeTone(request.status);
  const historyRows = Array.isArray(request.history) ? request.history : [];
  const bodyHtml = `
    <section class="admin-editor-section">
      <div class="admin-detail-kv-head">
        <span class="admin-request-badge" data-tone="${statusTone}">${escapeHtml(rechargeStatusLabel(request.status))}${request.refunded ? t('ops.returned') : ""}</span>
        <strong class="admin-detail-amount">${escapeHtml(amountText)}</strong>
      </div>
      ${request.status === "user_paid" ? `<p class="admin-review-warning">${escapeHtml(t('ops.caution'))}</p>` : ""}
      ${request.refunded ? `<p class="admin-review-warning">${escapeHtml(t('ops.refundRecord', {a:request.refund_reason||t('ops.registered'),b:request.refunded_by||'-',c:formatLocalDateTime(request.refunded_at)}))}</p>` : ""}
      <dl class="admin-detail-dl">
        <dt>${escapeHtml(t('billing.id'))}</dt>
        <dd class="admin-detail-copy-row"><code>${escapeHtml(request.order_number || request.id)}</code><button class="button-ghost admin-copy-btn" type="button" data-detail-copy="${escapeHtml(request.order_number || request.id)}" data-copy-label="${escapeHtml(t('ops.copy'))}">${escapeHtml(t('ops.copy'))}</button></dd>
        <dt>${escapeHtml(t('ops.id'))}</dt>
        <dd><code>${escapeHtml(request.id)}</code></dd>
        <dt>${escapeHtml(t('ops.applicant'))}</dt>
        <dd>${escapeHtml(request.username)}（<code>${escapeHtml(request.user_id || "-")}</code>）</dd>
        <dt>${escapeHtml(t('ops.targetPlan'))}</dt>
        <dd>${escapeHtml(planName)}（<code>${escapeHtml(request.plan_code || request.plan || "-")}</code>）</dd>
        <dt>${escapeHtml(t('billing.payment'))}</dt>
        <dd>${escapeHtml(paymentMethodLabel(request.payment_method))}</dd>
        <dt>${escapeHtml(t('billing.note'))}</dt>
        <dd class="admin-detail-copy-row"><span>${escapeHtml(request.payment_note || "-")}</span>${request.payment_note ? `<button class="button-ghost admin-copy-btn" type="button" data-detail-copy="${escapeHtml(request.payment_note)}" data-copy-label="${escapeHtml(t('ops.copyNote'))}">${escapeHtml(t('ops.copyNote'))}</button>` : ""}</dd>
        <dt>${escapeHtml(t('ops.created'))}</dt>
        <dd>${escapeHtml(formatLocalDateTime(request.requested_at, t('ideas.unknown')))}</dd>
        <dt>${escapeHtml(t('ops.declared'))}</dt>
        <dd>${escapeHtml(formatLocalDateTime(request.user_confirmed_at, t('ops.undeclared')))}</dd>
        <dt>${escapeHtml(t('billing.expiry'))}</dt>
        <dd>${escapeHtml(formatLocalDateTime(request.expires_at, t('common.none')))}</dd>
        <dt>${escapeHtml(t('ops.processed'))}</dt>
        <dd>${escapeHtml(formatLocalDateTime(request.handled_at, t('ops.waiting')))}</dd>
        ${request.handled_by_username ? `<dt>${escapeHtml(t('ops.reviewer'))}</dt><dd>${escapeHtml(request.handled_by_username)}</dd>` : ""}
        ${request.admin_note ? `<dt>${escapeHtml(t('ops.reviewNote'))}</dt><dd>${escapeHtml(request.admin_note)}</dd>` : ""}
      </dl>
    </section>
    ${historyRows.length ? `<section class="admin-editor-section"><h3>${escapeHtml(t('ops.states'))}</h3><ol class="admin-detail-timeline">${historyRows.map((entry) => `<li><strong>${escapeHtml(rechargeStatusLabel(entry.to_status || entry.status))}</strong><time>${escapeHtml(formatLocalDateTime(entry.created_at))}</time><p>${escapeHtml([entry.actor_username, entry.note].filter(Boolean).join(" · ") || t('ops.systemRecord'))}</p></li>`).join("")}</ol></section>` : ""}
  `;
  const actionsHtml = request.status === "user_paid"
    ? `<button class="primary" type="button" data-detail-recharge-approve>${escapeHtml(t('ops.approve'))}</button><button class="danger-button" type="button" data-detail-recharge-reject>${escapeHtml(t('ops.deny'))}</button>`
    : (request.status === "approved" && !request.refunded
      ? `<button class="danger-button" type="button" data-detail-recharge-refund>${escapeHtml(t('ops.adjust'))}</button>`
      : "");
  openAdminDetailDrawer({
    title: t('ops.order',{a:request.order_number || request.id}),
    subtitle: `${request.username} · ${planName}`,
    bodyHtml,
    actionsHtml,
    onBind: (drawer) => {
      drawer.querySelectorAll("[data-detail-copy]").forEach((btn) => {
        btn.addEventListener("click", () => copyTextWithFeedback(btn.dataset.detailCopy, btn));
      });
      drawer.querySelector("[data-detail-recharge-approve]")?.addEventListener("click", (ev) => processRechargeRequest(request, "approve", ev.currentTarget));
      drawer.querySelector("[data-detail-recharge-reject]")?.addEventListener("click", (ev) => processRechargeRequest(request, "reject", ev.currentTarget));
      drawer.querySelector("[data-detail-recharge-refund]")?.addEventListener("click", (ev) => refundRechargeRequest(request, ev.currentTarget));
    },
  });
}

function renderAdminRecharge(requests = null) {
  if (Array.isArray(requests)) adminRechargeRequests = requests;
  const pendingCount = adminRechargeRequests.filter((item) => item?.status === "user_paid").length;
  setAdminKpi("adminKpiRecharge", pendingCount);
  const badge = $("adminRechargeBadge");
  if (badge) {
    badge.textContent = pendingCount > 0 ? String(pendingCount) : "";
    badge.classList.toggle("hidden", pendingCount <= 0);
  }
  const statusFilter = $("adminRechargeStatusFilter")?.value || "all";
  const query = ($("adminRechargeSearch")?.value || "").trim().toLowerCase();
  const filtered = adminRechargeRequests
    .filter((item) => {
      if (statusFilter === "user_paid") return item.status === "user_paid";
      if (statusFilter === "pending_payment") return item.status === "pending_payment" || item.status === "pending";
      if (statusFilter === "activated") return item.status === "activated" || item.status === "approved";
      if (statusFilter === "rejected") return item.status === "rejected";
      if (statusFilter === "closed") return ["cancelled", "expired"].includes(item.status);
      return true;
    })
    .filter((item) => {
      if (!query) return true;
      const haystack = [item.order_number, item.id, item.username, item.user_id, item.payment_note, item.plan_name, item.plan_code]
        .filter(Boolean).join(" ").toLowerCase();
      return haystack.includes(query);
    })
    .sort((left, right) => {
      const leftPending = left?.status === "user_paid" ? 0 : 1;
      const rightPending = right?.status === "user_paid" ? 0 : 1;
      return leftPending - rightPending;
    });
  const countEl = $("adminRechargeCount");
  if (countEl) {
    countEl.textContent = filtered.length === adminRechargeRequests.length
      ? t('ops.total',{a:adminRechargeRequests.length,b:pendingCount})
      : t('ops.showing',{a:filtered.length,b:adminRechargeRequests.length,c:pendingCount});
  }
  const list = $("adminRechargeList");
  list.innerHTML = filtered.map((request) => {
    const statusTone = rechargeTone(request.status);
    const orderNum = request.order_number || request.id;
    const amountText = `${(Number(request.amount_cents || 0) / 100).toFixed(2)} ${request.currency || "CNY"}`;
    return `<article class="admin-user-card admin-recharge-card" data-request-id="${escapeHtml(request.id)}" data-row-clickable="true">
    <div class="admin-user-identity">
      <div class="admin-user-head-line"><h2>${escapeHtml(request.username)}</h2></div>
      <div class="admin-user-id-row">
        <code class="admin-user-id">${escapeHtml(orderNum)}</code>
        <button class="button-ghost admin-copy-btn" type="button" data-copy-order-id="${escapeHtml(orderNum)}" data-copy-label="${escapeHtml(t('ops.copy'))}">${escapeHtml(t('ops.copy'))}</button>
      </div>
      <p class="admin-last-login">${escapeHtml(t('ops.applied', {a:formatLocalDateTime(request.requested_at,t('ideas.unknown'))}))}</p>
    </div>
    <div class="admin-user-facts">
      <p><span>${escapeHtml(t('ops.plan'))}</span><strong>${escapeHtml(request.plan_name || membershipLabel(request.plan_code || request.plan))}</strong></p>
      <p><span>${escapeHtml(t('ops.payment'))}</span><span class="admin-fact-value">${escapeHtml(paymentMethodLabel(request.payment_method))} · <strong class="admin-amount-mono">${escapeHtml(amountText)}</strong></span></p>
      <p><span>${escapeHtml(t('ledger.note'))}</span><span class="admin-fact-value admin-truncate">${escapeHtml(request.payment_note || "-")}</span></p>
    </div>
    <div class="admin-request-status">
      <div class="admin-request-status-heading"><strong class="admin-request-badge" data-tone="${statusTone}">${escapeHtml(rechargeStatusLabel(request.status))}</strong></div>
      ${request.user_confirmed_at ? `<div class="admin-request-confirmed"><span>${escapeHtml(t('ops.declared'))}</span><time datetime="${escapeHtml(request.user_confirmed_at)}">${escapeHtml(formatLocalDateTime(request.user_confirmed_at))}</time></div>` : `<span class="meta-line">${escapeHtml(t('ops.notReported'))}</span>`}
    </div>
    <div class="action-row compact admin-user-actions">
      <button class="button-ghost" data-recharge-detail type="button">${escapeHtml(t('common.details'))}</button>
      ${request.status === "user_paid" ? `<button class="primary" data-recharge-approve type="button">${escapeHtml(t('ops.activate'))}</button><button class="button-ghost danger-text" data-recharge-reject type="button">${escapeHtml(t('ops.refuse'))}</button>` : ""}
    </div>
  </article>`;
  }).join("") || `<p class="admin-empty-state">${adminRechargeRequests.length ? t('ops.noOrders') : t('ops.noRequests')}</p>`;
  list.querySelectorAll("[data-copy-order-id]").forEach((btn) => btn.addEventListener("click", (ev) => {
    ev.stopPropagation();
    copyTextWithFeedback(btn.dataset.copyOrderId, btn);
  }));
  list.querySelectorAll("[data-recharge-detail]").forEach((btn) => btn.addEventListener("click", (ev) => {
    ev.stopPropagation();
    openAdminRechargeDetail(btn.closest("[data-request-id]").dataset.requestId);
  }));
  list.querySelectorAll("[data-recharge-approve], [data-recharge-reject]").forEach((button) => button.addEventListener("click", (ev) => {
    ev.stopPropagation();
    const requestId = button.closest("[data-request-id]").dataset.requestId;
    const request = adminRechargeRequests.find((item) => item.id === requestId);
    const action = button.hasAttribute("data-recharge-approve") ? "approve" : "reject";
    processRechargeRequest(request, action, button);
  }));
}

function isHighRiskAuditAction(action) {
  return ["admin_delete", "ban", "password_reset", "admin_role_change", "admin_role_revoke", "feature_flag_kill_switch"].includes(String(action || ""));
}

function openAdminAuditDetail(index) {
  const log = adminAuditLogs[index];
  if (!log) return;
  const success = log.success !== false && Number(log.success ?? 1) !== 0;
  const target = log.target_username || log.target_label || log.target_id || "-";
  const bodyHtml = `
    <section class="admin-editor-section">
      <div class="admin-detail-kv-head">
        <span class="status-badge" data-tone="${success ? "success" : "error"}">${success ? t('ops.succeeded') : t('ops.operationFailed')}</span>
        ${isHighRiskAuditAction(log.action) ? `<span class="status-badge" data-tone="error">${escapeHtml(t('ops.risk'))}</span>` : ""}
      </div>
      <dl class="admin-detail-dl">
        <dt>${escapeHtml(t('ops.type'))}</dt><dd><code>${escapeHtml(log.action || "-")}</code></dd>
        <dt>${escapeHtml(t('ops.time'))}</dt><dd>${escapeHtml(formatLocalDateTime(log.created_at, t('ideas.unknown')))}</dd>
        <dt>${escapeHtml(t('ops.actor'))}</dt><dd>${escapeHtml(log.actor_username || "-")}（${escapeHtml(log.actor_role === "super_admin" ? t('plans.siteOwner') : log.actor_role === "admin" ? t('global.adminDelegate') : log.actor_role || "-")}）</dd>
        <dt>${escapeHtml(t('ops.target'))}</dt><dd>${escapeHtml(target)}</dd>
        <dt>${escapeHtml(t('ops.error'))}</dt><dd>${escapeHtml(log.note || log.error_code || t('common.none'))}</dd>
        <dt>${escapeHtml(t('ops.request'))}</dt><dd><code>${escapeHtml(log.request_id || t('common.none'))}</code></dd>
      </dl>
    </section>
    ${log.before && Object.keys(log.before).length ? `<section class="admin-editor-section"><h3>${escapeHtml(t('ops.before'))}</h3><pre class="admin-detail-json">${escapeHtml(JSON.stringify(log.before, null, 2))}</pre></section>` : ""}
    ${log.after && Object.keys(log.after).length ? `<section class="admin-editor-section"><h3>${escapeHtml(t('ops.after'))}</h3><pre class="admin-detail-json">${escapeHtml(JSON.stringify(log.after, null, 2))}</pre></section>` : ""}
  `;
  openAdminDetailDrawer({
    title: t('ops.log',{a:log.action || t('ops.unknownAction')}),
    subtitle: t('ops.readonly',{a:formatLocalDateTime(log.created_at, t('ideas.unknown'))}),
    bodyHtml,
  });
}

function renderAdminAudit(logs = null) {
  if (Array.isArray(logs)) adminAuditLogs = logs;
  setAdminKpi("adminKpiAudit", adminAuditLogs.length);
  const query = ($("adminAuditSearch")?.value || "").trim().toLowerCase();
  const resultFilter = $("adminAuditResultFilter")?.value || "all";
  const filtered = adminAuditLogs.map((log, idx) => ({ log, idx })).filter(({ log }) => {
    const success = log.success !== false && Number(log.success ?? 1) !== 0;
    if (resultFilter === "success" && !success) return false;
    if (resultFilter === "failed" && success) return false;
    if (!query) return true;
    const text = [log.action, log.actor_username, log.target_username, log.target_label, log.target_id, log.note, log.error_code, log.request_id]
      .filter(Boolean).join(" ").toLowerCase();
    return text.includes(query);
  });
  const countEl = $("adminAuditCount");
  if (countEl) {
    countEl.textContent = filtered.length === adminAuditLogs.length
      ? t('ops.recentAudit',{a:adminAuditLogs.length})
      : t('ops.filteredAudit',{a:adminAuditLogs.length,b:filtered.length});
  }
  const list = $("adminAuditList");
  list.innerHTML = filtered.map(({ log, idx }) => {
    const success = log.success !== false && Number(log.success ?? 1) !== 0;
    const highRisk = isHighRiskAuditAction(log.action);
    const target = log.target_username || log.target_label || log.target_id || "-";
    const detail = log.note || log.error_code || (log.after && Object.keys(log.after).length ? JSON.stringify(log.after) : t('ops.noNote'));
    return `<article class="admin-log-card admin-audit-card ${highRisk ? "is-high-risk" : ""}" data-audit-idx="${idx}" data-row-clickable="true">
      <div class="admin-log-col-primary">
        <div class="admin-log-action-line"><strong>${escapeHtml(log.action)}</strong>${highRisk ? `<span class="admin-risk-tag">${escapeHtml(t('ops.sensitive'))}</span>` : ""}</div>
        <time>${escapeHtml(formatLocalDateTime(log.created_at))}</time>
      </div>
      <div class="admin-log-col-actor"><p>${escapeHtml(t('ops.actorDetail', {a:log.actor_username||'-',b:log.actor_role==='super_admin'?t('plans.siteOwner'):log.actor_role==='admin'?t('search.administrator'):'-'}))}</p><p class="meta-line">${escapeHtml(t('ops.object', {a:target}))}</p></div>
      <div class="admin-log-col-detail">
        <div class="admin-log-detail-top">
          <p class="admin-truncate"><span class="status-badge" data-tone="${success ? "success" : "error"}">${success ? t('ops.success') : t('ops.fail')}</span> ${escapeHtml(detail)}</p>
          <button class="button-ghost admin-row-detail-btn" type="button" data-audit-detail="${idx}">${escapeHtml(t('common.details'))}</button>
        </div>
        ${log.request_id ? `<p class="meta-line">${escapeHtml(t('ops.requestId', {a:log.request_id}))}</p>` : ""}
      </div>
    </article>`;
  }).join("") || `<p class="admin-empty-state">${adminAuditLogs.length ? t('ops.emptyAudit') : t('ops.noAudit')}</p>`;
  list.querySelectorAll("[data-audit-detail]").forEach((btn) => btn.addEventListener("click", (ev) => {
    ev.stopPropagation();
    openAdminAuditDetail(Number(btn.dataset.auditDetail));
  }));
}

function summarizeUserAgent(ua) {
  const raw = String(ua || "").trim();
  if (!raw) return t('ops.browser');
  if (raw.includes("Thewyj-Android")) return t('ops.android',{a:raw.slice(0, 32)});
  return raw.length > 72 ? `${raw.slice(0, 72)}…` : raw;
}

function openAdminLoginDetail(index) {
  const log = adminLoginLogs[index];
  if (!log) return;
  const success = Boolean(log.success);
  const source = { cloudflare_pages: t('ops.proxy'), cloudflare: "Cloudflare", direct: t('ops.direct') }[log.source] || log.source || t('ops.unspecified');
  openAdminDetailDrawer({
    title: t('ops.loginDetail',{a:log.username || t('ops.anonymous')}),
    subtitle: `${loginReasonLabel(log.reason)} · ${formatLocalDateTime(log.created_at, t('ideas.unknown'))}`,
    bodyHtml: `<section class="admin-editor-section">
      <div class="admin-detail-kv-head"><span class="status-badge" data-tone="${success ? "success" : "error"}">${success ? t('ops.loginOk') : t('ops.loginFailed')}</span></div>
      <dl class="admin-detail-dl">
        <dt>${escapeHtml(t('ops.user'))}</dt><dd>${escapeHtml(log.username || t('ops.anonymous'))}</dd>
        <dt>${escapeHtml(t('ops.result'))}</dt><dd>${escapeHtml(loginReasonLabel(log.reason))}</dd>
        <dt>${escapeHtml(t('ledger.time'))}</dt><dd>${escapeHtml(formatLocalDateTime(log.created_at, t('ideas.unknown')))}</dd>
        <dt>${escapeHtml(t('ops.ip'))}</dt><dd><code>${escapeHtml(log.ip_address || t('ideas.unknown'))}</code></dd>
        <dt>${escapeHtml(t('ops.location'))}</dt><dd>${escapeHtml(loginLocationLabel(log))}</dd>
        <dt>${escapeHtml(t('ops.connection'))}</dt><dd>${escapeHtml(source)}</dd>
        <dt>${escapeHtml(t('ops.agent'))}</dt><dd><pre class="admin-detail-json">${escapeHtml(log.user_agent || t('ops.notLogged'))}</pre></dd>
      </dl>
    </section>`,
  });
}

function renderAdminLoginLogs(logs = null) {
  if (Array.isArray(logs)) adminLoginLogs = logs;
  const failedCount = adminLoginLogs.filter((log) => !log?.success).length;
  setAdminKpi("adminKpiLoginFailed", failedCount);
  const query = ($("adminLoginSearch")?.value || "").trim().toLowerCase();
  const resultFilter = $("adminLoginResultFilter")?.value || "all";
  const filtered = adminLoginLogs.map((log, idx) => ({ log, idx })).filter(({ log }) => {
    const success = Boolean(log.success);
    if (resultFilter === "success" && !success) return false;
    if (resultFilter === "failed" && success) return false;
    if (!query) return true;
    const text = [log.username, log.ip_address, loginLocationLabel(log), log.user_agent, log.reason, log.source]
      .filter(Boolean).join(" ").toLowerCase();
    return text.includes(query);
  });
  const countEl = $("adminLoginCount");
  if (countEl) {
    countEl.textContent = filtered.length === adminLoginLogs.length
      ? t('ops.recentLogin',{a:adminLoginLogs.length,b:failedCount})
      : t('ops.filteredAudit',{a:adminLoginLogs.length,b:filtered.length});
  }
  const list = $("adminLoginList");
  list.innerHTML = filtered.map(({ log, idx }) => {
    const success = Boolean(log.success);
    const username = log.username || t('ops.anonymous');
    const source = { cloudflare_pages: t('ops.proxy'), cloudflare: "Cloudflare", direct: t('ops.direct') }[log.source] || log.source || t('ops.unspecified');
    return `<article class="admin-log-card admin-login-card" data-login-idx="${idx}" data-row-clickable="true">
      <div><strong class="${success ? "login-success" : "login-failed"}">${escapeHtml(username)} · ${escapeHtml(loginReasonLabel(log.reason))}</strong><time>${escapeHtml(formatLocalDateTime(log.created_at))}</time></div>
      <p class="admin-login-location">${escapeHtml(t('ops.origin', {a:loginLocationLabel(log),b:log.ip_address||t('ideas.unknown'),c:source}))}</p>
      <div class="admin-log-detail-top">
        <p class="admin-login-agent">${escapeHtml(t('ops.device', {a:summarizeUserAgent(log.user_agent)}))}</p>
        <button class="button-ghost admin-row-detail-btn" type="button" data-login-detail="${idx}">${escapeHtml(t('ops.environment'))}</button>
      </div>
    </article>`;
  }).join("") || `<p class="admin-empty-state">${adminLoginLogs.length ? t('ops.emptyLogins') : t('ops.noLogins')}</p>`;
  list.querySelectorAll("[data-login-detail]").forEach((btn) => btn.addEventListener("click", (ev) => {
    ev.stopPropagation();
    openAdminLoginDetail(Number(btn.dataset.loginDetail));
  }));
}

function renderAdminToolStats(tools = null) {
  if (Array.isArray(tools)) adminToolStats = tools;
  if (!adminToolNameMap && adminToolStats.length) {
    void ensureAdminToolNameMap().then((map) => {
      if (map && $("adminToolStatsView")?.classList.contains("active")) renderAdminToolStats();
    });
  }
  const query = ($("adminToolStatsSearch")?.value || "").trim().toLowerCase();
  const sortMode = $("adminToolStatsSort")?.value || "uses";
  const maxUses = Math.max(1, ...adminToolStats.map((item) => Number(item.uses || 0)));
  const rows = adminToolStats
    .filter((item) => {
      if (!query) return true;
      const friendly = adminToolNameMap?.get(item.tool_id) || "";
      return String(item.tool_id || "").toLowerCase().includes(query) || friendly.toLowerCase().includes(query);
    })
    .slice()
    .sort((left, right) => {
      if (sortMode === "users") return Number(right.users || 0) - Number(left.users || 0) || Number(right.uses || 0) - Number(left.uses || 0);
      if (sortMode === "recent") return String(right.last_used_at || "").localeCompare(String(left.last_used_at || ""));
      return Number(right.uses || 0) - Number(left.uses || 0);
    });
  const countEl = $("adminToolStatsCount");
  if (countEl) {
    countEl.textContent = rows.length === adminToolStats.length
      ? t('ops.tools',{a:adminToolStats.length})
      : t('ops.visible',{a:rows.length,b:adminToolStats.length});
  }
  const list = $("adminToolStatsList");
  list.innerHTML = rows.map((item) => {
    const uses = Number(item.uses || 0);
    const pct = Math.max(2, Math.round((uses / maxUses) * 100));
    const displayName = adminToolNameMap?.get(item.tool_id);
    return `<article class="admin-log-card admin-tool-stat-card">
      <div class="admin-log-col-primary">
        <strong>${escapeHtml(displayName || item.tool_id)}</strong>
        ${displayName ? `<code class="admin-tool-id-code">${escapeHtml(item.tool_id)}</code>` : ""}
      </div>
      <div class="admin-log-col-metrics">
        <div class="admin-tool-metrics-row">
          <span class="admin-tool-uses-num">${escapeHtml(t('ops.times', {a:uses}))}</span>
          <span class="meta-line">${escapeHtml(t('ops.people', {a:item.users||0}))}</span>
        </div>
        <div class="admin-tool-bar" aria-hidden="true"><span class="admin-tool-bar-fill" data-tool-stat-percent="${pct}"></span></div>
      </div>
      <p class="admin-log-col-time">${escapeHtml(t('ops.last', {a:formatLocalDateTime(item.last_used_at,t('common.none'))}))}</p>
    </article>`;
  }).join("") || `<p class="admin-empty-state">${adminToolStats.length ? t('ops.emptyStats') : t('ops.noUsage')}</p>`;
  for (const fill of list.querySelectorAll(".admin-tool-bar-fill")) {
    fill.style.width = `${fill.dataset.toolStatPercent}%`;
  }
}

function siteMessageTypeLabel(type) {
  return SITE_MESSAGE_TYPE_LABELS[type] || t('recoveryUI.normal');
}

function updateAdminMessageLivePreview() {
  const titleEl = $("adminMessagePreviewTitle");
  const bodyEl = $("adminMessagePreviewBody");
  const typeEl = $("adminMessagePreviewType");
  const metaEl = $("adminMessagePreviewMeta");
  const summaryEl = $("adminMessageSelectedSummary");
  if (!titleEl || !bodyEl) return;
  const scope = $("adminMessageScope")?.value || "single";
  const channel = $("adminMessageChannel")?.value || "broadcast";
  const msgType = $("adminMessageType")?.value || "normal";
  const category = $("adminMessageCategory")?.value || "system";
  const priority = $("adminMessagePriority")?.value || "normal";
  const actionRoute = $("adminMessageActionRoute")?.value || "";
  const requiresConfirm = Boolean($("adminMessageRequiresConfirmation")?.checked);
  const categoryLabels = { system: t('admin.announcement'), security: t('nav.security'), membership: t('admin.benefit'), sync: t('ops.sync'), backup: t('ops.backup') };
  const priorityLabels = { low: t('ideas.low'), normal: t('recoveryUI.normal'), high: t('ideas.high'), urgent: t('admin.urgent') };
  const scopeText = scope === "all" ? t('admin.everyone') : scope === "multiple" ? t('ops.selected',{a:adminMessageSelectedUserIds.size}) : t('ops.one',{a:adminMessageSelectedUserIds.size});
  const channelText = channel === "inbox" ? t('nav.inbox') : t('admin.broadcast');
  if (summaryEl) summaryEl.textContent = scope === "all" ? t('admin.everyone') : t('ops.recipients',{a:adminMessageSelectedUserIds.size});
  if (metaEl) metaEl.textContent = t('ops.preview',{a:scopeText,b:channelText,c:categoryLabels[category] || category,d:priorityLabels[priority] || priority,e:actionRoute ? ' '+t('ops.destination',{a:actionRoute}) : "",f:requiresConfirm ? ' '+t('ops.requires') : ""});
  if (typeEl) {
    typeEl.textContent = `${siteMessageTypeLabel(msgType)} · ${categoryLabels[category] || category}`;
    typeEl.dataset.messageType = msgType;
  }
  titleEl.textContent = $("adminMessageTitle")?.value.trim() || t('admin.titlePreview');
  bodyEl.textContent = $("adminMessageBody")?.value.trim() || t('admin.previewHint');
}

function adminMessageTargetLabel(message) {
  if (message.target_scope === "all") return t('ops.allUsers',{a:message.recipient_count || 0});
  const names = (message.target_user_ids || []).map((id) => adminUserById(id)?.username || id);
  return names.join("、") || t('ops.noTarget');
}

function renderAdminMessageTargets(users = null) {
  if (Array.isArray(users)) adminMessageTargetUsers = users;
  const list = $("adminMessageTargetList");
  if (!list) return;
  const scope = $("adminMessageScope")?.value || "single";
  $("adminMessageTargets")?.classList.toggle("hidden", scope === "all");
  updateAdminMessageLivePreview();
  if (scope === "all") return;
  const visibleUsers = $("adminMessageTargetSearch")?.value.trim() ? adminMessageTargetUsers : adminUsers;
  list.innerHTML = visibleUsers.map((user) => `<label class="admin-message-target-option">
    <input type="checkbox" value="${escapeHtml(user.id)}" ${adminMessageSelectedUserIds.has(user.id) ? "checked" : ""} />
    <span><strong>${escapeHtml(user.username)}</strong><small>${escapeHtml(user.is_super_admin ? t('plans.siteOwner') : user.is_admin ? t('search.administrator') : user.id)}</small></span>
  </label>`).join("") || `<p class="admin-empty-state">${escapeHtml(t('ops.noMatch'))}</p>`;
  list.querySelectorAll('input[type="checkbox"]').forEach((input) => input.addEventListener("change", () => {
    if (scope === "single" && input.checked) {
      adminMessageSelectedUserIds.clear();
      list.querySelectorAll('input[type="checkbox"]').forEach((other) => { other.checked = other === input; });
    }
    if (input.checked) adminMessageSelectedUserIds.add(input.value);
    else adminMessageSelectedUserIds.delete(input.value);
    updateAdminMessageLivePreview();
  }));
}

async function loadAdminMessageTargets() {
  const list = $("adminMessageTargetList");
  const query = $("adminMessageTargetSearch")?.value.trim() || "";
  const sequence = ++adminMessageTargetSearchSequence;
  list?.setAttribute("aria-busy", "true");
  try {
    const data = await apiGet(adminUsersQueryPath({ query, match: "partial", page: 1, limit: 30 }));
    if (sequence !== adminMessageTargetSearchSequence) return;
    renderAdminMessageTargets(data.users || []);
  } catch (error) {
    if (sequence !== adminMessageTargetSearchSequence) return;
    list.innerHTML = `<p class="admin-empty-state">${escapeHtml(error.message)}</p>`;
  } finally {
    if (sequence === adminMessageTargetSearchSequence) list?.setAttribute("aria-busy", "false");
  }
}

function renderAdminNotificationDiagnostics(data = null) {
  if (data) adminNotificationDiagnosticsState = data;
  const host = $("adminNotificationDiagnostics");
  if (!host) return;
  const diag = adminNotificationDiagnosticsState;
  if (!diag || !diag.ready) {
    host.innerHTML = "";
    return;
  }
  const s = diag.summary || {};
  const failed = Array.isArray(diag.failed_deliveries) ? diag.failed_deliveries : [];
  host.innerHTML = `
    <div class="admin-notif-diag-strip">
      <div class="admin-notif-diag-card"><span>${escapeHtml(t('ops.delivered'))}</span><strong>${Number(s.delivered || 0)}</strong></div>
      <div class="admin-notif-diag-card"><span>${escapeHtml(t('ops.retry'))}</span><strong>${Number(s.pending || 0)}</strong></div>
      <div class="admin-notif-diag-card"><span>${escapeHtml(t('ops.fail'))}</span><strong>${Number(s.failed || 0)}</strong></div>
      <div class="admin-notif-diag-card"><span>${escapeHtml(t('ops.skipped'))}</span><strong>${Number(s.skipped_pref || 0)}</strong></div>
      <div class="admin-notif-diag-card"><span>${escapeHtml(t('ops.unread'))}</span><strong>${Number(s.unread_notifications || 0)}</strong></div>
      ${(Number(s.pending || 0) + Number(s.failed || 0)) > 0 ? `<button type="button" class="button-secondary" id="adminRetryDeliveriesBtn">${escapeHtml(t('ops.attempt'))}</button>` : ""}
      ${failed.length ? `<div class="admin-notif-failed-list">${failed.slice(0, 5).map((item) => `<div class="admin-notif-failed-row"><span class="status-badge">${escapeHtml(item.category)} · ${escapeHtml(item.source_event)}</span><span>${escapeHtml(t('ops.repeat', {a:item.status,b:Number(item.attempts||0)}))}</span></div>`).join("")}</div>` : ""}
    </div>`;
  const retryBtn = host.querySelector("#adminRetryDeliveriesBtn");
  retryBtn?.addEventListener("click", async () => {
    retryBtn.disabled = true;
    try {
      const next = await api("/api/admin/notifications/retry", {});
      renderAdminNotificationDiagnostics(next);
      showAchievementToast(t('ops.finished',{a:Number(next.retry?.delivered || 0)}), { tone: "info" });
    } catch (error) {
      showAchievementToast(error?.message || t('ops.retryError'), { tone: "error" });
    } finally {
      if (retryBtn.isConnected) retryBtn.disabled = false;
    }
  });
}

function renderAdminMessages(messages = null) {
  if (Array.isArray(messages)) adminMessages = messages;
  const filtered = adminMessages.filter((message) => {
    if (adminMessageFilter === "user") return !message.is_internal_alert;
    if (adminMessageFilter === "internal") return Boolean(message.is_internal_alert);
    return true;
  });
  const countEl = $("adminMessageCount");
  if (countEl) countEl.textContent = t('ops.messages',{a:adminMessages.length,b:filtered.length});
  const list = $("adminMessageList");
  if (!list) return;
  list.innerHTML = filtered.map((message) => {
    const channelLabel = message.delivery_channel === "inbox" ? t('ops.personal') : t('admin.broadcast');
    const internalBadge = message.is_internal_alert ? `<span class="status-badge" data-message-type="important">${escapeHtml(t('admin.alerts'))}</span>` : "";
    return `<article class="admin-log-card admin-message-card" data-admin-message-id="${escapeHtml(message.id)}">
    <div><strong>${escapeHtml(message.title)}</strong><time>${escapeHtml(formatLocalDateTime(message.created_at))}</time></div>
    <p>${internalBadge}<span class="status-badge" data-message-type="${escapeHtml(message.type)}">${escapeHtml(siteMessageTypeLabel(message.type))}</span> · ${escapeHtml(channelLabel)} · ${escapeHtml(message.category || "system")} · ${escapeHtml(message.status === "active" ? t('ops.valid') : message.status === "revoked" ? t('ops.withdrawn') : t('moderation.expired'))} · ${message.requires_confirmation ? t('ops.explicit') : t('ops.read')}</p>
    <p class="admin-message-body">${escapeHtml(message.body)}</p>
    <p>${escapeHtml(t('ops.audience', {a:adminMessageTargetLabel(message)}))}</p>
    <p class="admin-message-metrics">${escapeHtml(t('ops.receipts', {a:message.seen_count||0,b:message.dismissed_count||0,c:message.acknowledged_count||0,d:message.expires_at?' '+t('ops.expires',{a:formatLocalDateTime(message.expires_at)}):''}))}</p>
    <div class="action-row compact"><button class="danger-button" data-admin-message-revoke type="button" ${message.can_revoke ? "" : "disabled"}>${escapeHtml(t('clip.recall'))}</button></div>
  </article>`;
  }).join("") || `<p class="admin-empty-state">${escapeHtml(t('ops.noMessages'))}</p>`;
  list.querySelectorAll("[data-admin-message-revoke]:not(:disabled)").forEach((button) => button.addEventListener("click", () => {
    const messageId = button.closest("[data-admin-message-id]").dataset.adminMessageId;
    askConfirmation(t('ops.withdraw'), async () => {
      await api("/api/admin/messages/revoke", { message_id: messageId });
      await loadAdminData();
    });
  }));
}

function selectedAdminMessageUsers() {
  return [...adminMessageSelectedUserIds];
}

async function sendAdminMessage(event) {
  event.preventDefault();
  const scope = $("adminMessageScope").value;
  const targetUserIds = scope === "all" ? [] : selectedAdminMessageUsers();
  if ((scope === "single" && targetUserIds.length !== 1) || (scope === "multiple" && targetUserIds.length < 2)) {
    $("adminMessageFormStatus").textContent = scope === "single" ? t('ops.recipient') : t('ops.several');
    return;
  }
  const expiryValue = $("adminMessageExpiry").value;
  const payload = {
    title: $("adminMessageTitle").value.trim(),
    body: $("adminMessageBody").value.trim(),
    message_type: $("adminMessageType").value,
    delivery_channel: $('adminMessageChannel').value,
    purpose: $('adminMessagePurpose').value,
    category: $("adminMessageCategory")?.value || "system",
    priority: $("adminMessagePriority")?.value || "normal",
    action_route: $("adminMessageActionRoute")?.value || "",
    action_label: $("adminMessageActionLabel")?.value.trim() || "",
    target_scope: scope,
    target_user_ids: targetUserIds,
    expires_at: expiryValue ? new Date(expiryValue).toISOString() : "",
    requires_confirmation: $("adminMessageRequiresConfirmation").checked,
    confirm_bulk_send: scope !== "single",
    idempotency_key: `admin-message:${randomId()}`,
  };
  const targetDescription = scope === "all" ? t('admin.everyone') : t('ops.targetCount',{a:targetUserIds.length});
  const channelLabel = payload.delivery_channel === "inbox" ? t('nav.inbox') : t('admin.broadcast');
  const typeLabel = siteMessageTypeLabel(payload.message_type);
  askConfirmation(t('ops.send',{a:targetDescription,b:channelLabel,c:typeLabel,d:payload.title}), async () => {
    const button = $("sendAdminMessageBtn");
    button.disabled = true;
    setControlFeedbackState(button, "pending");
    setInlineFeedback("adminMessageFormStatus", "pending", t('ops.sending'));
    try {
      await api("/api/admin/messages", payload);
      $("adminMessageForm").reset();
      $("adminMessageScope").value = "single";
      adminMessageSelectedUserIds.clear();
      renderAdminMessageTargets();
      setControlFeedbackState(button, "success");
      setInlineFeedback("adminMessageFormStatus", "success", t('ops.sent'));
      await loadAdminData();
    } catch (error) {
      const cancelled = error?.code === 'security_prompt_cancelled';
      setControlFeedbackState(button, cancelled ? "idle" : "error");
      setInlineFeedback("adminMessageFormStatus", cancelled ? "info" : "error", cancelled ? t('ops.cancelled') : error.message);
    } finally {
      button.disabled = false;
      if (button.getAttribute("aria-busy") === "true") setControlFeedbackState(button, "idle");
    }
  }, { errorTarget: $("adminMessageFormStatus") });
}

function renderAdminRoles(data = null) {
  if (data) adminRoleState = data;
  if (!adminRoleState) return;
  const owner = adminRoleState.owner;
  const admins = adminRoleState.admins || [];
  const adminIds = new Set(admins.map((item) => item.id));
  const select = $("adminRoleUserSelect");
  if (select) {
    const prior = select.value;
    const candidates = adminRoleCandidateUsers.filter((user) => !user.is_super_admin && !adminIds.has(user.id) && !user.banned);
    select.innerHTML = `<option value="">${escapeHtml(t('admin.chooseUser'))}</option>` + candidates.map((user) => `<option value="${escapeHtml(user.id)}">${escapeHtml(user.username)} · ${escapeHtml(user.id)}</option>`).join("");
    if (candidates.some((user) => user.id === prior)) select.value = prior;
  }
  $("adminRoleList").innerHTML = [
    owner ? `<article class="admin-log-card admin-role-owner-card"><div><strong>${escapeHtml(owner.username)}</strong><span class="status-badge admin-role-badge" data-role-tone="owner">${escapeHtml(t('ops.sole'))}</span></div><p class="meta-line">ID：<code>${escapeHtml(owner.id)}</code> ${escapeHtml(t('ops.protection'))}</p></article>` : "",
    ...admins.map((admin) => `<article class="admin-log-card" data-admin-role-user-id="${escapeHtml(admin.id)}"><div><strong>${escapeHtml(admin.username)}</strong><span class="status-badge admin-role-badge" data-role-tone="admin">${escapeHtml(t('global.adminDelegate'))}</span><time>${escapeHtml(formatLocalDateTime(admin.granted_at))}</time></div><p>${escapeHtml(t('ops.by', {a:admin.granted_by_username}))}<code>${escapeHtml(admin.id)}</code></p><div class="action-row compact"><button class="danger-button" data-revoke-admin-role type="button">${escapeHtml(t('ops.removeAdmin'))}</button></div></article>`),
  ].join("") || `<p class="admin-empty-state">${escapeHtml(t('ops.noRoles'))}</p>`;
  $("adminRoleAuditList").innerHTML = (adminRoleState.audit || []).map((item) => `<article class="admin-log-card"><div><strong>${escapeHtml(item.action === "admin_grant" ? t('admin.grantRole') : t('ops.removeAdmin'))}</strong><time>${escapeHtml(formatLocalDateTime(item.created_at))}</time></div><p>${escapeHtml(item.actor_username)} → ${escapeHtml(item.target_username)} · ${escapeHtml(item.before_role)} → ${escapeHtml(item.after_role)}</p><p>${escapeHtml(item.note || t('ops.noNote'))}</p></article>`).join("") || `<p class="admin-empty-state">${escapeHtml(t('ops.noRolesHistory'))}</p>`;
  $("adminRoleList").querySelectorAll("[data-revoke-admin-role]").forEach((button) => button.addEventListener("click", () => {
    const userId = button.closest("[data-admin-role-user-id]").dataset.adminRoleUserId;
    const user = adminUserById(userId);
    askConfirmation(t('ops.revokeAdmin',{a:user?.username || userId}), async () => {
      await api("/api/admin/roles", { user_id: userId, role: "user", note: $("adminRoleNote").value.trim() });
      $("adminRoleStatus").textContent = t('ops.revokedAdmin');
      await loadAdminData();
    });
  }));
}

async function loadAdminRoleCandidates() {
  const query = $("adminRoleUserSearch")?.value.trim() || "";
  const sequence = ++adminRoleUserSearchSequence;
  const select = $("adminRoleUserSelect");
  select?.setAttribute("aria-busy", "true");
  try {
    const data = await apiGet(adminUsersQueryPath({ query, match: "partial", page: 1, limit: 30 }));
    if (sequence !== adminRoleUserSearchSequence) return;
    adminRoleCandidateUsers = data.users || [];
    renderAdminRoles();
    $("adminRoleStatus").textContent = adminRoleCandidateUsers.length ? "" : t('ops.noRegular');
  } catch (error) {
    if (sequence !== adminRoleUserSearchSequence) return;
    adminRoleCandidateUsers = [];
    renderAdminRoles();
    $("adminRoleStatus").textContent = error.message;
  } finally {
    if (sequence === adminRoleUserSearchSequence) select?.setAttribute("aria-busy", "false");
  }
}

function grantSelectedAdminRole() {
  const userId = $("adminRoleUserSelect").value;
  const user = adminUserById(userId);
  if (!userId) {
    $("adminRoleStatus").textContent = t('ops.chooseUser');
    return;
  }
  askConfirmation(t('ops.grantAdmin',{a:user?.username || userId}), async () => {
    await api("/api/admin/roles", { user_id: userId, role: "admin", note: $("adminRoleNote").value.trim() });
    $("adminRoleStatus").textContent = t('ops.grantedAdmin');
    await loadAdminData();
  });
}

function adminFeedbackQueryPath() {
  const params = new URLSearchParams();
  if (adminOffset) params.set("offset",adminOffset);
  const query = $("adminFeedbackSearch")?.value.trim() || "";
  const type = $("adminFeedbackType")?.value || "";
  const status = $("adminFeedbackStatus")?.value || "";
  if (query) params.set("query", query);
  if (type) params.set("type", type);
  if (status) params.set("status", status);
  const suffix = params.toString();
  return `/api/admin/feedback${suffix ? `?${suffix}` : ""}`;
}

function adminFeedbackStatusOptions(selected) {
  return Object.entries(FEEDBACK_STATUS_LABELS).map(([value, label]) => `<option value="${value}" ${value === selected ? "selected" : ""}>${escapeHtml(label)}</option>`).join("");
}

async function openAdminFeedbackDetail(feedbackId) {
  const item = adminFeedback.find((entry) => entry.id === feedbackId);
  if (!item) return;
  let plans;
  try { plans = await apiGet("/api/admin/roadmap"); }
  catch(error) { $("adminError").textContent = error.message; return; }
  if (!isAdmin()) return;
  const canMerge = ["feature_suggestion", "new_tool"].includes(item.type);
  const bodyHtml = `
    <section class="admin-editor-section">
      <div class="admin-detail-kv-head">
        <span class="feedback-type">${escapeHtml(feedbackTypeLabel(item.type))}</span>
        <span class="status-badge">${escapeHtml(feedbackStatusLabel(item.status))}</span>
        <strong>${escapeHtml(t('ideas.votes',{count:item.vote_count||0}))}</strong>
      </div>
      <p class="admin-feedback-content">${escapeHtml(item.content)}</p>
      <dl class="admin-detail-dl">
        <dt>${escapeHtml(t('ideas.id'))}</dt><dd><code>${escapeHtml(item.id)}</code></dd>
        <dt>${escapeHtml(t('ideas.author'))}</dt><dd>${escapeHtml(item.username)}</dd>
        <dt>${escapeHtml(t('ideas.date'))}</dt><dd>${escapeHtml(formatLocalDateTime(item.created_at, t('ideas.unknown')))}</dd>
        ${feedbackMetadata(item) ? `<dt>${escapeHtml(t('ideas.related'))}</dt><dd>${escapeHtml(feedbackMetadata(item))}</dd>` : ""}
        ${item.browser_info ? `<dt>${escapeHtml(t('ideas.environment'))}</dt><dd>${escapeHtml(item.browser_info)}</dd>` : ""}
        ${item.merged_into_id ? `<dt>${escapeHtml(t('ideas.already'))}</dt><dd><code>${escapeHtml(item.merged_into_id)}</code></dd>` : ""}
      </dl>
    </section>
    <section class="admin-editor-section">
      <h3>${escapeHtml(t('ideas.status'))}</h3>
      <div class="admin-feedback-drawer-form" data-drawer-feedback-id="${escapeHtml(item.id)}">
        <label class="field-label"><span>${escapeHtml(t('ideas.progress'))}</span><select data-feedback-admin-status>${adminFeedbackStatusOptions(item.status)}</select></label>
        ${feedbackTimeline(item)}
        <label class="field-label">${escapeHtml(t('ideas.reply'))}<textarea data-reply maxlength="1000"></textarea></label>
        <label class="field-label">${escapeHtml(t('admin.priority'))}<select data-priority>${productOptions({low:t('ideas.low'),normal:t('recoveryUI.normal'),high:t('ideas.high'),urgent:t('admin.urgent')},item.priority)}</select></label>
        <label class="field-label">${escapeHtml(t('ideas.link'))}<select data-plan>${productOptions({"":t('common.none'),...Object.fromEntries(plans.items.map(p=>[p.id,(p.published?"":t('ideas.draft'))+p.title]))},item.roadmap_id)}</select></label>
        <label class="field-label">${escapeHtml(t('ideas.release'))}<select data-release>${productOptions({"":t('common.none'),...Object.fromEntries(plans.releases.map(r=>[r,r]))},item.release_key)}</select></label>
        <label class="field-label"><span>${escapeHtml(t('ideas.notes'))}</span><textarea data-feedback-admin-note maxlength="1000" placeholder="${escapeHtml(t('ideas.internalNotes'))}">${escapeHtml(item.admin_note || "")}</textarea></label>
        <div class="action-row"><button class="primary" type="button" data-drawer-feedback-save>${escapeHtml(t('ideas.saveSend'))}</button></div>
      </div>
    </section>
    <section class="admin-editor-section admin-danger-section">
      <h3>${escapeHtml(t('ideas.mergeSpam'))}</h3>
      <p class="meta-line">${canMerge ? t('ideas.mergeHint') : t('ideas.unsupported')}</p>
      <div class="admin-feedback-drawer-form" data-drawer-feedback-actions="${escapeHtml(item.id)}">
        <label class="field-label"><span>${escapeHtml(t('ideas.mergeId'))}</span><input data-feedback-merge-target maxlength="64" placeholder="${escapeHtml(t('ideas.target'))}" ${canMerge ? "" : "disabled"} /></label>
        <div class="action-row">
          <button class="button-secondary" type="button" data-drawer-feedback-merge ${canMerge ? "" : "disabled"}>${escapeHtml(t('ideas.merge'))}</button>
          <button class="danger-button" type="button" data-drawer-feedback-delete>${escapeHtml(t('ideas.delete'))}</button>
        </div>
      </div>
    </section>
  `;
  openAdminDetailDrawer({
    title: item.title || t('ideas.detail'),
    subtitle: `${item.username} · ${formatLocalDateTime(item.created_at, t('ideas.unknown'))}`,
    bodyHtml,
    onBind: (drawer) => {
      const readPayload = (action) => ({
        dataset: { adminFeedbackId: item.id },
        querySelector: (sel) => drawer.querySelector(sel),
      });
      drawer.querySelector("[data-drawer-feedback-save]")?.addEventListener("click", () => {
        const save = drawer.querySelector("[data-drawer-feedback-save]");
        save.disabled = true;
        applyAdminFeedbackAction(readPayload("update"), "update")
          .finally(() => { save.disabled = false; })
          .then(() => { drawer.querySelector("[data-reply]").value = ""; setInlineFeedback("adminDetailStatus", "success", t('ideas.updated')); })
          .catch((error) => setInlineFeedback("adminDetailStatus", "error", error.message));
      });
      drawer.querySelector("[data-drawer-feedback-merge]")?.addEventListener("click", () => {
        const target = drawer.querySelector("[data-feedback-merge-target]")?.value.trim();
        if (!target) {
          setInlineFeedback("adminDetailStatus", "error", t('ideas.required'));
          return;
        }
        askConfirmation(t('ideas.mergeConfirm',{id:item.id,target}), async () => {
          await applyAdminFeedbackAction(readPayload("merge"), "merge");
          closeModal("adminDetailDrawer", true);
        }, { errorTarget: $("adminDetailStatus") });
      });
      drawer.querySelector("[data-drawer-feedback-delete]")?.addEventListener("click", () => {
        askConfirmation(t('ideas.permanent',{id:item.id,title:item.title}), async () => {
          await applyAdminFeedbackAction(readPayload("delete_spam"), "delete_spam");
          closeModal("adminDetailDrawer", true);
        }, { errorTarget: $("adminDetailStatus") });
      });
    },
  });
}

function renderAdminFeedback(items = null) {
  if (Array.isArray(items)) adminFeedback = items;
  $("adminPrev").disabled = !adminOffset;
  $("adminNext").disabled = adminFeedback.length < 30;
  const countEl = $("adminFeedbackCount");
  if (countEl) countEl.textContent = t('ideas.count',{count:adminFeedback.length});
  const list = $("adminFeedbackList");
  if (!list) return;
  list.innerHTML = adminFeedback.map((item) => `<article class="admin-feedback-card" data-admin-feedback-id="${escapeHtml(item.id)}">
    <header>
      <div class="admin-feedback-head-main">
        <span class="feedback-type">${escapeHtml(feedbackTypeLabel(item.type))}</span>
        <h3>${escapeHtml(item.title)}</h3>
      </div>
      <div class="admin-feedback-summary">
        <span class="admin-feedback-votes">${escapeHtml(t('ideas.votes',{count:item.vote_count}))}</span>
        <span class="status-badge">${escapeHtml(feedbackStatusLabel(item.status))}</span>
        <button class="button-ghost admin-row-detail-btn" data-feedback-detail type="button">${escapeHtml(t('ideas.open'))}</button>
      </div>
    </header>
    <p class="admin-feedback-author">${escapeHtml(item.username)} · ${escapeHtml(formatLocalDateTime(item.created_at, t('ideas.unknown')))} · <code>${escapeHtml(item.id)}</code></p>
    <p class="admin-feedback-content">${escapeHtml(item.content)}</p>
    ${feedbackMetadata(item) ? `<p class="admin-feedback-meta">${escapeHtml(feedbackMetadata(item))}</p>` : ""}
    ${item.merged_into_id ? `<p class="admin-feedback-meta">${escapeHtml(t('ideas.mergedInto'))}${escapeHtml(item.merged_into_id)}</p>` : ""}
    <div class="admin-feedback-controls">
      <label><span>${escapeHtml(t('ledger.status'))}</span><select data-feedback-admin-status>${adminFeedbackStatusOptions(item.status)}</select></label>
      <label class="admin-feedback-note"><span>${escapeHtml(t('ideas.notes'))}</span><textarea data-feedback-admin-note maxlength="1000" placeholder="${escapeHtml(t('ideas.internalNotes'))}">${escapeHtml(item.admin_note || "")}</textarea></label>
      <button class="primary" data-feedback-admin-save type="button">${escapeHtml(t('ideas.save'))}</button>
    </div>
    <details class="admin-feedback-advanced">
      <summary>${escapeHtml(t('ideas.actions'))}${item.browser_info ? t('ideas.inspect') : ""}</summary>
      ${item.browser_info ? `<p class="admin-feedback-meta">${escapeHtml(t('ideas.browser'))}${escapeHtml(item.browser_info)}</p>` : ""}
      <div class="admin-feedback-merge">
        <label><span>${escapeHtml(t('ideas.suggestionId'))}</span><input data-feedback-merge-target maxlength="64" placeholder="${escapeHtml(t('ideas.target'))}" ${["feature_suggestion", "new_tool"].includes(item.type) ? "" : "disabled"} /></label>
        <button class="button-secondary" data-feedback-admin-merge type="button" ${["feature_suggestion", "new_tool"].includes(item.type) ? "" : "disabled"}>${escapeHtml(t('ideas.merge'))}</button>
        <button class="danger-button" data-feedback-admin-delete type="button">${escapeHtml(t('ideas.delete'))}</button>
      </div>
    </details>
  </article>`).join("") || `<p class="admin-empty-state">${escapeHtml(t('ideas.noMatch'))}</p>`;
  list.querySelectorAll("[data-feedback-detail]").forEach((button) => button.addEventListener("click", () => openAdminFeedbackDetail(button.closest("[data-admin-feedback-id]").dataset.adminFeedbackId)));
  list.querySelectorAll("[data-feedback-admin-save]").forEach((button) => button.addEventListener("click", () => adminFeedbackAction(button.closest("[data-admin-feedback-id]"), "update")));
  list.querySelectorAll("[data-feedback-admin-merge]").forEach((button) => button.addEventListener("click", () => adminFeedbackAction(button.closest("[data-admin-feedback-id]"), "merge")));
  list.querySelectorAll("[data-feedback-admin-delete]").forEach((button) => button.addEventListener("click", () => adminFeedbackAction(button.closest("[data-admin-feedback-id]"), "delete_spam")));
}

async function loadAdminFeedback() {
  if (!isAdmin()) return;
  const list = $("adminFeedbackList");
  if (list) list.setAttribute("aria-busy", "true");
  try {
    const data = await apiGet(adminFeedbackQueryPath());
    renderAdminFeedback(data.feedback || []);
    $("adminError").textContent = "";
  } catch (error) {
    $("adminError").textContent = error.message;
    if (list && !adminFeedback.length) list.innerHTML = `<p class="admin-empty-state">${escapeHtml(error.message)}</p>`;
  } finally {
    if (list) list.setAttribute("aria-busy", "false");
  }
}

async function applyAdminFeedbackAction(card, action) {
  const feedbackId = card.dataset.adminFeedbackId;
  const payload = {
    feedback_id: feedbackId,
    reply:card.querySelector("[data-reply]")?.value.trim(),
    priority:card.querySelector("[data-priority]")?.value,
    roadmap_id:card.querySelector("[data-plan]")?.value,
    release_key:card.querySelector("[data-release]")?.value,
    action,
    status: card.querySelector("[data-feedback-admin-status]").value,
    admin_note: card.querySelector("[data-feedback-admin-note]").value.trim(),
    merged_into_id: card.querySelector("[data-feedback-merge-target]")?.value.trim() || "",
  };
  const current = adminFeedback.find(item => item.id === feedbackId);
  if (action === "update" && ["feature_suggestion","new_tool"].includes(current?.type)
      && ["accepted","completed"].includes(payload.status) && payload.status !== current.status
      && !window.confirm(t('ideas.publicCheck'))) {
    throw new Error(t('ideas.cancelled'));
  }
  await api("/api/admin/feedback/update", payload);
  const [feedbackResult, auditResult] = await Promise.allSettled([
    apiGet(adminFeedbackQueryPath()),
    apiGet("/api/admin/audit"),
  ]);
  if (feedbackResult.status === "fulfilled") renderAdminFeedback(feedbackResult.value.feedback || []);
  if (auditResult.status === "fulfilled") renderAdminAudit(auditResult.value.logs || []);
  $("adminError").textContent = feedbackResult.status === "rejected" ? feedbackResult.reason.message : "";
}

function adminFeedbackAction(card, action) {
  const feedbackId = card.dataset.adminFeedbackId;
  if (action === "merge" && !card.querySelector("[data-feedback-merge-target]").value.trim()) {
    $("adminError").textContent = t('ideas.required');
    return;
  }
  if (action === "update") {
    applyAdminFeedbackAction(card, action).catch((error) => { $("adminError").textContent = error.message; });
    return;
  }
  const message = action === "merge"
    ? t('ideas.mergeShort',{id:feedbackId})
    : t('ideas.deleteShort',{id:feedbackId});
  askConfirmation(message, async () => {
    try {
      await applyAdminFeedbackAction(card, action);
    } catch (error) {
      $("adminError").textContent = error.message;
    }
  });
}

async function loadAdminData({ priorityOnly = false } = {}) {
  if (!isAdmin()) return;
  const sequence = ++adminLoadSequence;
  const refreshButton = $("refreshAdminBtn");
  const refreshSpan = refreshButton?.querySelector("span") || refreshButton;
  if (refreshButton && !priorityOnly) {
    refreshButton.disabled = true;
    if (refreshSpan) refreshSpan.textContent = t('ops.refreshing');
  }
  $("adminPanel").setAttribute("aria-busy", "true");
  $("adminError").textContent = "";
  if (!adminUsers.length) {
    $("adminUserCount").textContent = t('ops.loadUsers');
    if (!$("adminUserList").children.length) $("adminUserList").innerHTML = `<p class="admin-empty-state">${escapeHtml(t('auth.connecting'))}</p>`;
  }
  const requests = [
    { view: "adminUsersView", label: t('admin.users'), path: adminUsersQueryPath({ page: 1 }), target: "adminUserList", kpi: "adminKpiUsers", apply: (data) => renderAdminUsers(data) },
    { view: "adminRechargeView", label: t('admin.requests'), path: "/api/admin/recharge", target: "adminRechargeList", kpi: "adminKpiRecharge", apply: (data) => renderAdminRecharge(data.requests) },
    { view: "adminAuditView", label: t('admin.audit'), path: "/api/admin/audit", target: "adminAuditList", kpi: "adminKpiAudit", apply: (data) => renderAdminAudit(data.logs) },
    { view: "adminLoginView", label: t('admin.logins'), path: "/api/admin/login-logs", target: "adminLoginList", kpi: "adminKpiLoginFailed", apply: (data) => renderAdminLoginLogs(data.logs) },
    { view: "adminToolStatsView", label: t('admin.tools'), path: "/api/admin/tool-stats", target: "adminToolStatsList", apply: (data) => renderAdminToolStats(data.tools) },
    { view: "adminFeedbackView", label: t('admin.feedback'), path: adminFeedbackQueryPath(), target: "adminFeedbackList", apply: (data) => renderAdminFeedback(data.feedback) },
    { view: "adminMessagesView", label: t('recoveryUI.message'), path: "/api/admin/messages", target: "adminMessageList", apply: (data) => renderAdminMessages(data.messages) },
  ];
  if (await task27Ui?.isSupported?.().catch(() => false)) {
    requests.push({ view: "adminMessagesView", label: t('ops.delivery'), path: "/api/admin/notifications/overview", target: "adminNotificationDiagnostics", apply: (data) => renderAdminNotificationDiagnostics(data) });
  } else {
    renderAdminNotificationDiagnostics(null);
  }
  if (isSuperAdmin()) {
    requests.push({ view: "adminRolesView", label: t('admin.roles'), path: "/api/admin/roles", target: "adminRoleList", apply: renderAdminRoles });
  }
  const activeViewId = document.querySelector(".admin-view.active")?.id || "adminUsersView";
  const failures = [];
  const settleOne = async (request) => {
    try {
      const value = await apiGet(request.path);
      if (sequence !== adminLoadSequence || !state.session || !isAdmin()) return;
      try {
        request.apply(value);
      } catch (_error) {
        failures.push(t('ops.badFormat',{a:request.label}));
      }
    } catch (error) {
      if (sequence !== adminLoadSequence || !state.session || !isAdmin()) return;
      failures.push(`${request.label}：${error?.message || t('ops.loadFailed')}`);
      if (request.kpi) setAdminKpi(request.kpi, t('ops.loadFailed'), "error");
      const target = $(request.target);
      const missingUsers = request.view === "adminUsersView" && !adminUsers.length;
      if (target && (!target.children.length || missingUsers)) {
        target.innerHTML = `<p class="admin-empty-state">${escapeHtml(t('ops.reloadTab', {a:request.label}))}</p>`;
      }
      if (missingUsers) $("adminUserCount").textContent = t('admin.notLoaded');
    }
  };
  try {
    if (priorityOnly) {
      const primaryRequests = requests.filter((req) => req.view === activeViewId);
      const secondaryRequests = requests.filter((req) => req.view !== activeViewId);
      await Promise.allSettled(primaryRequests.map(settleOne));
      if (sequence === adminLoadSequence) {
        $("adminPanel").setAttribute("aria-busy", "false");
        updateAdminLastUpdated();
        $("adminError").textContent = failures.length
          ? t('ops.partial',{a:failures.join("；")})
          : "";
      }
      if (sequence === adminLoadSequence && state.session && isAdmin() && !$("adminPanel")?.classList.contains("hidden") && secondaryRequests.length) {
        void Promise.allSettled(secondaryRequests.map(settleOne)).then(() => {
          if (sequence !== adminLoadSequence || !state.session || !isAdmin()) return;
          updateAdminLastUpdated();
          $("adminError").textContent = failures.length
            ? t('ops.partial',{a:failures.join("；")})
            : "";
        });
      }
    } else {
      await Promise.allSettled(requests.map(settleOne));
      if (sequence !== adminLoadSequence || !state.session || !isAdmin()) return;
      updateAdminLastUpdated();
      $("adminError").textContent = failures.length
        ? t('ops.partial',{a:failures.join("；")})
        : "";
    }
  } finally {
    if (sequence === adminLoadSequence) {
      if (refreshButton && !priorityOnly) {
        refreshButton.disabled = false;
        if (refreshSpan) refreshSpan.textContent = t('common.refresh');
      }
      $("adminPanel").setAttribute("aria-busy", "false");
    }
  }
}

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
  $("adminPanel").classList.remove("hidden");
  $("adminPanel").setAttribute("aria-hidden", "false");
  animateRouteViewEntrance($("adminPanel"));
  renderAccountUi();
  const reapplyPopScroll = applyWorkspaceRouteScroll(pushHistory);
  if ($("adminRoleContext")) {
    $("adminRoleContext").textContent = t('view.who',{role:t(isSuperAdmin()?'plans.siteOwner':'global.adminDelegate')});
  }
  await loadAdminData({ priorityOnly: true });
  if (!isRouteGenerationCurrent(generation)) return;
  const activeViewId = document.querySelector(".admin-view.active")?.id || "adminUsersView";
  if (activeViewId === "adminFeatureFlagsView") {
    await featureConsole?.load();
  } else if (activeViewId === "adminEmailView") {
    loadAdminEmailCenterFn?.();
  } else if (activeViewId === "adminModerationView") {
    void showModeration();
  } else if (activeViewId === "adminPublicContentView") {
    void showPublicContentModeration();
  } else if (activeViewId === "adminObservabilityView") {
    loadAdminObservabilityFn?.();
  } else if (activeViewId === "adminCostView") {
    loadAdminCostControlFn?.();
  } else {
    void featureConsole?.load();
  }
  if (isRouteGenerationCurrent(generation)) reapplyPopScroll();
}

function leaveAdminPanel() {
  showModulePicker(true);
}

function localDateValue(date = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("zh-CN", {
    timeZone: BUSINESS_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date).map((part) => [part.type, part.value]));
  return `${parts.year}/${parts.month}/${parts.day}`;
}

function membershipDateValue(value) {
  return membershipDateValueModel(value, localDateValue);
}

function updateAdminMembershipFields(fillDefaults = true) {
  const action = $("adminMembershipAction").value;
  const membership = $("adminMembershipSelect").value;
  const cancelling = action === "cancel" || action === "cancel_all";
  const lifetime = ["japanese_lifetime", "dual_language_lifetime", "all_access_lifetime"].includes(membership);
  const singleLanguage = membership === "trial_single_language";
  const fieldsDisabled = cancelling;
  $("adminTrialLanguageField")?.classList.toggle("hidden", cancelling || !singleLanguage);
  $("adminTrialLanguageSelect").required = !cancelling && singleLanguage;
  $("adminMembershipSelect").disabled = action === "cancel_all";
  $("adminMembershipStart").disabled = fieldsDisabled;
  $("adminMembershipExpires").disabled = fieldsDisabled || lifetime;
  $("adminMembershipStartField").classList.toggle("field-disabled", fieldsDisabled);
  $("adminMembershipExpiresField").classList.toggle("field-disabled", fieldsDisabled || lifetime);
  $("adminPreserveJapanese").closest("label").classList.toggle("hidden", action !== "cancel_all");
  if (cancelling) {
    $("adminMembershipStart").value = "";
    $("adminMembershipExpires").value = "";
    return;
  }
  if (fillDefaults && !$("adminMembershipStart").value) $("adminMembershipStart").value = localDateValue();
  if (lifetime) {
    $("adminMembershipExpires").value = "";
  } else if (fillDefaults && !$("adminMembershipExpires").value) {
    const expiry = new Date();
    expiry.setMonth(expiry.getMonth() + 1);
    $("adminMembershipExpires").value = localDateValue(expiry);
  }
}

function renderAdminCurrentMemberships(user) {
  const target = $("adminCurrentMemberships");
  const memberships = Array.isArray(user?.memberships) ? user.memberships : [];
  target.innerHTML = memberships.map((item) => {
    const language = { english: t('nav.english'), japanese: t('nav.japanese') }[item.metadata?.language] || "";
    const source = t('ops.from',{a:item.source || t('ops.system')});
    return `<article><strong>${escapeHtml(planDisplayName(item.plan_code,item.plan_name))}</strong><span>${item.is_lifetime ? t('global.validForever') : t('ops.expiry',{a:escapeHtml(formatLocalDateTime(item.expires_at, t('ideas.unknown')))})}</span><small>${escapeHtml([language, source].filter(Boolean).join(" · "))}</small></article>`;
  }).join("") || `<p>${escapeHtml(t('ops.inactive'))}</p>`;
  const entitlementsEl = $("adminEditEntitlements");
  if (entitlementsEl) {
    const labels = adminEntitlementLabelList(user?.entitlements);
    entitlementsEl.innerHTML = labels.length
      ? `<span class="meta-line">${escapeHtml(t('ops.combined'))}</span>${labels.map((label) => `<span class="admin-entitlement-chip">${escapeHtml(label)}</span>`).join("")}`
      : `<span class="meta-line">${escapeHtml(t('ops.combinedBasic'))}</span>`;
  }
}

function openAdminEditor(userId) {
  const user = adminUserById(userId);
  if (!user || user.is_super_admin || user.id === state.account?.id) return;
  const resetOnly = Boolean(user.is_admin);
  document.querySelectorAll('#adminEditModal .admin-editor-section').forEach((section, idx) => {
    section.classList.toggle('hidden', resetOnly && !section.querySelector('#saveAdminSecretBtn') && idx > 0);
  });
  $("adminEditUserId").value = user.id;
  $("adminEditTitle").textContent = t('ops.edit',{a:user.username});
  const metaEl = $("adminEditMeta");
  if (metaEl) {
    const roleLabel = user.is_super_admin ? t('plans.siteOwner') : user.is_admin ? t('global.adminDelegate') : t('home.basic');
    const statusLabel = user.banned ? t('ops.banned') : t('ops.ok');
    metaEl.innerHTML = `
      <span class="status-badge admin-role-badge" data-role-tone="${user.is_admin ? "admin" : "user"}">${escapeHtml(roleLabel)}</span>
      <span class="status-badge" data-tone="${user.banned ? "error" : "success"}">${escapeHtml(statusLabel)}</span>
      <code class="admin-user-id">${escapeHtml(user.id)}</code>
      <button class="button-ghost admin-copy-btn" type="button" data-copy-edit-id="${escapeHtml(user.id)}" data-copy-label="${escapeHtml(t('global.copyId'))}">${escapeHtml(t('global.copyId'))}</button>
      <span class="meta-line">${escapeHtml(t('ops.registeredAt', {a:formatLocalDateTime(user.registered_at||user.created_at,t('ideas.unknown')),b:formatLocalDateTime(user.last_login_at,t('global.never'))}))}</span>
    `;
    const copyEditBtn = metaEl.querySelector("[data-copy-edit-id]");
    copyEditBtn?.addEventListener("click", () => copyTextWithFeedback(user.id, copyEditBtn));
  }
  const preferred = (user.memberships || [])
    .filter((item) => ["all_access_lifetime", "dual_language_lifetime", "all_access_monthly", "dual_language_monthly", "tools_monthly", "finance_monthly", "notification_archive_access", "japanese_lifetime", "trial_single_language"].includes(item.plan_code))
    .sort((left, right) => Number(right.priority || 0) - Number(left.priority || 0))[0];
  $("adminMembershipAction").value = "grant";
  $("adminMembershipSelect").value = preferred?.plan_code === "dual_language_lifetime"
    ? "japanese_lifetime"
    : preferred?.plan_code || "trial_single_language";
  $("adminMembershipStart").value = membershipDateValue(preferred?.starts_at);
  $("adminMembershipExpires").value = membershipDateValue(preferred?.expires_at);
  $("adminTrialLanguageSelect").value = preferred?.metadata?.language || "";
  $("adminMembershipNote").value = "";
  $("adminPreserveJapanese").checked = false;
  clearAdminSecretEditor();
  $("adminToggleBanBtn").textContent = user.banned ? t('ops.unban') : t('ops.ban');
  setInlineFeedback("adminEditMessage", "idle", "");
  renderAdminCurrentMemberships(user);
  updateAdminMembershipFields(false);
  adminEditInitialSnapshot = adminEditSnapshot();
  openModal("adminEditModal");
}

async function saveAdminMembership() {
  const userId = $("adminEditUserId").value;
  const button = $("saveAdminMembershipBtn");
  if (button.disabled) return;
  const action = $("adminMembershipAction").value;
  const planCode = $("adminMembershipSelect").value;
  const user = adminUserById(userId);
  const actionLabel = { grant: t('userAdmin.set'), extend: t('ops.extend'), cancel: t('userAdmin.cancel'), cancel_all: t('userAdmin.downgrade') }[action] || action;
  askConfirmation(t('ops.confirmChange',{a:user?.username || userId,b:actionLabel}), async () => {
    button.disabled = true;
    setControlFeedbackState(button, "pending");
    setInlineFeedback("adminEditMessage", "pending", t('ops.saving'));
    try {
      const data = await api("/api/admin/membership/manage", {
        user_id: userId,
        action,
        plan_code: planCode,
        membership_start: $("adminMembershipStart").value.trim(),
        membership_expires: $("adminMembershipExpires").value.trim(),
        note: $("adminMembershipNote").value.trim(),
        preserve_japanese: $("adminPreserveJapanese").checked,
        trial_language: planCode === "trial_single_language" ? $("adminTrialLanguageSelect").value : "",
      });
      await loadAdminData();
      if ($("adminEditUserId").value !== userId) return;
      const refreshed = adminUserById(userId) || data.user;
      renderAdminCurrentMemberships(refreshed);
      adminEditInitialSnapshot = adminEditSnapshot();
      setControlFeedbackState(button, "success");
      setInlineFeedback("adminEditMessage", "success", t('ops.saved'));
    } catch (error) {
      if ($("adminEditUserId").value !== userId) return;
      const cancelled = error?.code === 'security_prompt_cancelled';
      setControlFeedbackState(button, cancelled ? "idle" : "error");
      setInlineFeedback("adminEditMessage", cancelled ? "info" : "error", cancelled ? t('ops.saveCancelled') : error.message);
    } finally {
      button.disabled = false;
      if (button.getAttribute("aria-busy") === "true") setControlFeedbackState(button, "idle");
    }
  }, { errorTarget: $("adminEditMessage") });
}

function updateAdminToolsOverride(allowed) {
  const userId = $("adminEditUserId").value;
  const user = adminUserById(userId);
  const message = allowed === false
    ? t('ops.disableTools',{a:user?.username || userId})
    : t('ops.enableTools',{a:user?.username || userId});
  askConfirmation(message, async () => {
    setInlineFeedback("adminEditMessage", "pending", t('ops.updating'));
    await api("/api/admin/entitlement", {
      user_id: userId,
      entitlement: "tools_access",
      allowed,
      note: $("adminMembershipNote").value.trim(),
    });
    await loadAdminData();
    if ($("adminEditUserId").value !== userId) return;
    renderAdminCurrentMemberships(adminUserById(userId));
    adminEditInitialSnapshot = adminEditSnapshot();
    setInlineFeedback("adminEditMessage", "success", allowed === false ? t('ops.disabled') : t('ops.restored'));
  }, { errorTarget: $("adminEditMessage") });
}

async function saveAdminSecret() {
  const supported = await task27Ui.isSupported();
  const legacySecret = $('adminNewSecretInput').value;
  if (!supported && !legacySecret) { setInlineFeedback('adminEditMessage', 'error', t('ops.enterPassword')); return; }
  const saveButton = $("saveAdminSecretBtn");
  const generateButton = $("generateAdminSecretBtn");
  const userId = $("adminEditUserId").value;
  const user = adminUserById(userId);
  askConfirmation(t('ops.reset',{a:user?.username || userId}), async () => {
    saveButton.disabled = true;
    generateButton.disabled = true;
    setControlFeedbackState(saveButton, "pending");
    setInlineFeedback("adminEditMessage", "pending", t('ops.resetting'));
    try {
      const result = await api("/api/admin/secret", { user_id: userId, ...(supported ? { grant:await task27Ui.stepup(`admin_reset:${userId}`) } : { secret: legacySecret }) });
      await loadAdminData();
      if ($("adminEditUserId").value !== userId) return;
      $("adminNewSecretInput").value = "";
      setAdminSecretVisibility(false);
      $("adminSecretResultValue").textContent = supported?result.temporary_password:legacySecret;
      $("adminSecretResult").classList.remove("hidden");
      setControlFeedbackState(saveButton, "success");
      setInlineFeedback("adminEditMessage", "success", supported ? t('ops.temporary') : t('ops.passwordReset'));
    } catch (error) {
      if ($("adminEditUserId").value !== userId) return;
      const cancelled = error?.code === 'security_prompt_cancelled';
      setControlFeedbackState(saveButton, cancelled ? "idle" : "error");
      setInlineFeedback("adminEditMessage", cancelled ? "info" : "error", cancelled ? t('ops.resetCancelled') : error.message);
    } finally {
      saveButton.disabled = false;
      generateButton.disabled = false;
      if (saveButton.getAttribute("aria-busy") === "true") setControlFeedbackState(saveButton, "idle");
    }
  }, { errorTarget: $("adminEditMessage") });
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

function adminUserAction(kind) {
  const userId = $("adminEditUserId").value;
  const user = adminUserById(userId);
  if (!user || user.is_admin || (!isSuperAdmin() && user.id === state.account?.id)) return;
  const configs = {
    ban: [user.banned ? t('ops.unbanPrompt') : t('ops.banPrompt'), "/api/admin/ban", { user_id: userId, banned: !user.banned }, user.banned ? t('ops.unbanned') : t('ops.bannedNow')],
    logout: [t('ops.logout'), "/api/admin/logout-user", { user_id: userId }, t('ops.loggedOut')],
    delete: [t('ops.delete'), "/api/admin/delete-user", { user_id: userId }, t('ops.deleted')],
  };
  const [message, path, payload, doneMessage] = configs[kind];
  askConfirmation(message, async () => {
    setInlineFeedback("adminEditMessage", "pending", t('ops.submitting'));
    await api(path, payload);
    await loadAdminData();
    adminEditInitialSnapshot = "";
    closeModal("adminEditModal");
    setInlineFeedback("adminError", "success", doneMessage);
  }, { errorTarget: $("adminEditMessage") });
}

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
  projectRuntimeNeedsRestore = false;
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
  if (typeof clipboardController !== "undefined") clipboardController?.clearAccountCache?.(String(account.id));
  if (typeof knowledgeController !== "undefined") knowledgeController?.clearAccountCache?.();
  if (typeof curriculumController !== "undefined") curriculumController?.clearAccountCache?.();
  if (typeof profileController !== "undefined") profileController?.clearAccountCache?.();
  if (typeof offlineDraftStore !== "undefined") offlineDraftStore?.clearOwner?.(String(account.id));
  if (typeof offlineOutbox !== "undefined") void offlineOutbox?.clearOwner?.(String(account.id));
}

function saveCurrentWordDraft() {
  const input = $("wordInput");
  if (!input || !currentProject || !state.account) return;
  safeStorageSet(localStorage, wordDraftKey(currentProject), input.value);
}

function loadCurrentWordDraft() {
  const input = $("wordInput");
  if (!input || !currentProject || !state.account) return;
  const key = wordDraftKey(currentProject);
  const saved = localStorage.getItem(key) || "";
  if (currentProject === "japanese" && /[|｜=＝]/u.test(saved)) {
    const normalized = formatWordsForInput(parseWordText(saved));
    input.value = normalized;
    safeStorageSet(localStorage, key, normalized);
    return;
  }
  input.value = saved;
}

function saveProjectRuntime() {
  if (!currentProject || !state.account?.id) return;
  const runtime = {
    account_id: String(state.account.id),
    language: currentProject,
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
  projectRuntime[currentProject] = runtime;
  safeStorageSet(sessionStorage, projectRuntimeKey(currentProject), JSON.stringify(runtime));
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

function removeProjectRuntime(language = currentProject) {
  if (!language) return;
  projectRuntime[language] = null;
  sessionStorage.removeItem(projectRuntimeKey(language));
}

function restoreProjectRuntime() {
  if (!currentProject || !projectRuntimeNeedsRestore) return;
  projectRuntimeNeedsRestore = false;
  const runtime = loadProjectRuntime(currentProject);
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
    if ($("quizLanguageLabel")) $("quizLanguageLabel").textContent = currentProject === "japanese" ? t('nav.japanese') : t('nav.english');
    if ($("answerInput")) $("answerInput").value = "";
    if ($("resultPanel")) $("resultPanel").classList.add("hidden");
    setView("setupView");
    updateStats();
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
  state.legacyQuestion = runtime.legacyQuestion?.language === currentProject ? runtime.legacyQuestion : null;
  state.mode = runtime.mode;
  const view = runtime.view === "quizView" && !state.roundActive ? "setupView" : runtime.view;
  if (state.roundActive) {
    showWord({ preserveTransition: Boolean(state.pendingAdvance), focus: false });
    if (!state.answerLocked && runtime.answerDraft) $("answerInput").value = runtime.answerDraft;
    if (state.pendingAdvance) renderQuestionFeedback(state.pendingAdvance.feedback);
  } else {
    if ($("wordText")) $("wordText").textContent = "-";
    if ($("wordReading")) {
      $("wordReading").textContent = "";
      $("wordReading").classList.add("hidden");
    }
    if ($("progressLabel")) $("progressLabel").textContent = "0/0";
    if ($("scoreLabel")) $("scoreLabel").textContent = t('study.zero');
    if ($("quizLanguageLabel")) $("quizLanguageLabel").textContent = currentProject === "japanese" ? t('nav.japanese') : t('nav.english');
    if ($("answerInput")) $("answerInput").value = "";
    if ($("resultPanel")) $("resultPanel").classList.add("hidden");
  }
  setView(view);
  if (state.roundActive) {
    if (state.pendingAdvance) resumeQuestionTransition();
    else {
      setAnswerLocked(false);
      saveProjectRuntime();
    }
  }
  updateStats();
}

function releaseTrialImageOutput() {
  if (trialImageObjectUrl) URL.revokeObjectURL(trialImageObjectUrl);
  trialImageObjectUrl = "";
  const result = $("trialImageResult");
  const preview = $("trialImagePreview");
  const download = $("trialImageDownload");
  result?.classList.add("hidden");
  if (preview) preview.removeAttribute("src");
  if (download) download.removeAttribute("href");
}

function setTrialMessage(id, key, status = "", params) {
  const node = $(id);
  if (!node) return;
  setMessageText(node, key, params);
  node.classList.remove("is-error", "is-success");
  if (status) node.classList.add(`is-${status}`);
}

function shuffledTrialQuestions(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    let randomValue;
    if (globalThis.crypto?.getRandomValues) {
      const values = new Uint32Array(1);
      globalThis.crypto.getRandomValues(values);
      randomValue = values[0] / 0x100000000;
    } else {
      randomValue = Math.random();
    }
    const swapIndex = Math.floor(randomValue * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

function normalizeTrialAnswer(value, language) {
  const compact = String(value || "").normalize("NFKC").trim().replace(/\s+/g, language === "english" ? " " : "");
  return language === "japanese" ? normalizeKana(compact) : compact.toLocaleLowerCase("en");
}

function resetTrialQuiz() {
  trialState.quiz = null;
  $("trialQuizSetup")?.classList.remove("hidden");
  $("trialQuizRun")?.classList.add("hidden");
  $("trialQuizSummary")?.classList.add("hidden");
  if ($("trialQuizAnswer")) $("trialQuizAnswer").value = "";
  setTrialMessage("trialQuizMessage");
}

function renderTrialQuestion() {
  const quiz = trialState.quiz;
  if (!quiz || !quiz.questions[quiz.index]) return;
  const item = quiz.questions[quiz.index];
  $("trialQuizProgress").textContent = `${quiz.index + 1} / ${quiz.questions.length}`;
  $("trialQuizScore").textContent = t('trial.score',{count:quiz.correct});
  $("trialQuizInstruction").textContent = quiz.language === "japanese"
    ? t('trial.japanese')
    : t('trial.english');
  $("trialQuizPrompt").textContent = item.prompt;
  $("trialQuizAnswer").value = "";
  $("trialQuizAnswer").disabled = false;
  $("trialQuizSubmitBtn").disabled = false;
  $("trialQuizNextBtn").classList.add("hidden");
  setTrialMessage("trialQuizMessage");
  $("trialQuizAnswer").focus({ preventScroll: true });
}

function startTrialQuiz() {
  const language = normalizeQuizLanguage($("trialQuizLanguage").value) || "english";
  const rawCount = Number.parseInt($("trialQuizCount").value, 10);
  const count = Math.max(1, Math.min(TRIAL_MAX_QUESTIONS, Number.isInteger(rawCount) ? rawCount : 5));
  $("trialQuizCount").value = String(count);
  trialState.quiz = {
    language,
    questions: shuffledTrialQuestions(TRIAL_QUESTION_BANKS[language]).slice(0, count),
    index: 0,
    correct: 0,
    answered: false,
  };
  $("trialQuizSetup").classList.add("hidden");
  $("trialQuizSummary").classList.add("hidden");
  $("trialQuizRun").classList.remove("hidden");
  renderTrialQuestion();
}

function submitTrialQuizAnswer(event) {
  event?.preventDefault();
  const quiz = trialState.quiz;
  const item = quiz?.questions?.[quiz.index];
  if (!quiz || !item || quiz.answered) return;
  const answer = $("trialQuizAnswer").value.trim();
  if (!answer) {
    setTrialMessage("trialQuizMessage", 'trial.required', "error");
    $("trialQuizAnswer").focus({ preventScroll: true });
    return;
  }
  const normalized = normalizeTrialAnswer(answer, quiz.language);
  const correct = item.answers.some((candidate) => normalizeTrialAnswer(candidate, quiz.language) === normalized);
  if (correct) quiz.correct += 1;
  quiz.answered = true;
  quiz.lastCorrect = correct;
  $("trialQuizScore").textContent = t('trial.score',{count:quiz.correct});
  $("trialQuizAnswer").disabled = true;
  $("trialQuizSubmitBtn").disabled = true;
  setTrialMessage(
    "trialQuizMessage",
    correct ? 'trial.correct' : 'trial.solution',
    correct ? 'success' : 'error',
    () => ({answer:item.answers.join(' / ')}),
  );
  $("trialQuizNextBtn").textContent = quiz.index + 1 >= quiz.questions.length ? t('trial.result') : t('trial.next');
  $("trialQuizNextBtn").classList.remove("hidden");
  $("trialQuizNextBtn").focus({ preventScroll: true });
}

function nextTrialQuestion() {
  const quiz = trialState.quiz;
  if (!quiz?.answered) return;
  if (quiz.index + 1 >= quiz.questions.length) {
    $("trialQuizRun").classList.add("hidden");
    $("trialQuizSummary").classList.remove("hidden");
    $("trialQuizFinalScore").textContent = `${quiz.correct} / ${quiz.questions.length}`;
    $("trialQuizRegisterBtn").focus({ preventScroll: true });
    return;
  }
  quiz.index += 1;
  quiz.answered = false;
  renderTrialQuestion();
}

function countTrialWords(text) {
  if (!text.trim()) return 0;
  try {
    const segmenter = new Intl.Segmenter(undefined, { granularity: "word" });
    return [...segmenter.segment(text)].filter((item) => item.isWordLike).length;
  } catch (_) {
    return (text.match(/[A-Za-z0-9]+|[\u3400-\u9fff\u3040-\u30ff]/gu) || []).length;
  }
}

function updateTrialTextStats() {
  const text = $("trialTextInput").value.slice(0, TRIAL_MAX_TEXT_CHARS);
  if (text !== $("trialTextInput").value) $("trialTextInput").value = text;
  const words = countTrialWords(text);
  $("trialTextCharacters").textContent = String(Array.from(text).length);
  $("trialTextWords").textContent = String(words);
  $("trialTextLines").textContent = String(text ? text.split(/\r?\n/).length : 0);
  $("trialTextParagraphs").textContent = String(text.trim() ? text.trim().split(/(?:\r?\n){2,}/).filter(Boolean).length : 0);
  $("trialTextReading").textContent = t('share.minutes',{count:words ? Math.max(1, Math.ceil(words / 220)) : 0});
}

function resetTrialJsonResult() {
  $("trialJsonOutput").textContent = "";
  $("trialJsonOutput").classList.add("hidden");
  $("trialJsonCopy").hidden = true;
  $("trialJsonInput").removeAttribute("aria-invalid");
  setTrialMessage("trialJsonMessage");
}

function processTrialJson(format) {
  const raw = $("trialJsonInput").value;
  resetTrialJsonResult();
  try {
    const length = raw.trim().length;
    if (!length || length > TRIAL_MAX_TEXT_CHARS) {
      $('trialJsonInput').setAttribute('aria-invalid','true');
      const reason = length ? 'trial.jsonLimit' : 'trial.jsonRequired';
      setTrialMessage('trialJsonMessage','trial.invalid','error',()=>({detail:t(reason)}));
      return;
    }
    const parsed = JSON.parse(raw);
    if (format) {
      showJsonResult($("trialJsonOutput"), JSON.stringify(parsed, null, 2));
      $("trialJsonOutput").classList.remove("hidden");
      $("trialJsonCopy").hidden = false;
    }
    setTrialMessage("trialJsonMessage", format ? 'trial.formatted' : 'trial.valid', "success");
  } catch (error) {
    $("trialJsonInput").setAttribute("aria-invalid", "true");
    setTrialMessage('trialJsonMessage','trial.invalid','error',()=>({detail:jsonDiagnostic(raw,error)}));
  }
}

function bindTrialJson() {
  const input = $("trialJsonInput");
  const undo = $("trialJsonUndo");
  let saved;
  let expiry;
  function forget() {
    clearTimeout(expiry);
    saved = undefined;
    undo.hidden = true;
  }
  input.addEventListener("paste", event => {
    const pasted = event.clipboardData?.getData("text/plain");
    if (pasted && input.value.length - (input.selectionEnd - input.selectionStart) + pasted.length > TRIAL_MAX_TEXT_CHARS) {
      event.preventDefault();
      setTrialMessage("trialJsonMessage", 'trial.pasteLimit', "error");
    }
  });
  input.addEventListener("input", () => { forget(); resetTrialJsonResult(); });
  $("trialJsonFormatBtn").addEventListener("click", () => processTrialJson(true));
  $("trialJsonValidateBtn").addEventListener("click", () => processTrialJson(false));
  $("trialJsonClearBtn").addEventListener("click", () => {
    if (!input.value) return;
    saved = { text: input.value, owner: state.account?.id, start: input.selectionStart, end: input.selectionEnd };
    input.value = "";
    resetTrialJsonResult();
    undo.hidden = false;
    expiry = setTimeout(forget, 10000);
    setTrialMessage("trialJsonMessage", 'trial.cleared');
    input.focus({ preventScroll: true });
  });
  undo.addEventListener("click", () => {
    if (!saved || saved.owner !== state.account?.id || input.value) return forget();
    input.value = saved.text;
    input.focus({ preventScroll: true });
    input.setSelectionRange(saved.start, saved.end);
    forget();
    setTrialMessage("trialJsonMessage", 'trial.restored', "success");
  });
  $("trialJsonCopy").addEventListener("click", async () => {
    const result = $("trialJsonOutput").textContent;
    if (!result) return;
    const copied = await writeClipboardText(result);
    if (result === $("trialJsonOutput").textContent) {
      setTrialMessage("trialJsonMessage", copied ? 'trial.copied' : 'trial.failed', copied ? "success" : "error");
    }
  });
}

async function decodeTrialImage(file) {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close?.() };
    } catch (_) {
      // Safari and some embedded browsers need the HTMLImageElement fallback.
    }
  }
  const sourceUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error(t('trial.decode')));
      image.src = sourceUrl;
    });
    return { source: image, width: image.naturalWidth, height: image.naturalHeight, close: () => {} };
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
}

function canvasToTrialBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error(t('trial.formatError'))), type, quality);
  });
}

function trialImageFileName(originalName, mimeType) {
  const base = String(originalName || "image").replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9._-]+/g, "-").slice(0, 80) || "image";
  const extension = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" }[mimeType] || "png";
  return `${base}-trial.${extension}`;
}

function formatTrialBytes(bytes) {
  const value = Math.max(0, Number(bytes) || 0);
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / (1024 * 1024)).toFixed(2)} MB`;
}

async function processTrialImage() {
  const button = $("trialImageProcessBtn");
  const file = $("trialImageInput").files?.[0];
  const allowedTypes = new Set(["image/png", "image/jpeg", "image/webp"]);
  releaseTrialImageOutput();
  setTrialMessage("trialImageMessage");
  if (!file) {
    setTrialMessage("trialImageMessage", 'trial.pickFirst', "error");
    return;
  }
  if (!allowedTypes.has(file.type)) {
    setTrialMessage("trialImageMessage", 'trial.types', "error");
    return;
  }
  if (file.size > TRIAL_MAX_IMAGE_BYTES) {
    setTrialMessage("trialImageMessage", 'trial.large', "error");
    return;
  }
  button.disabled = true;
  button.textContent = t('trial.busy');
  let decoded;
  try {
    decoded = await decodeTrialImage(file);
    if (!decoded.width || !decoded.height || decoded.width * decoded.height > TRIAL_MAX_IMAGE_PIXELS) {
      throw new Error(t('trial.pixels'));
    }
    const canvas = document.createElement("canvas");
    canvas.width = decoded.width;
    canvas.height = decoded.height;
    const context = canvas.getContext("2d", { alpha: true });
    if (!context) throw new Error(t('trial.canvas'));
    const requestedType = trialState.imageMode === "format"
      ? $("trialImageFormat").value
      : (file.type === "image/png" ? "image/webp" : file.type);
    if (requestedType === "image/jpeg") {
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
    context.drawImage(decoded.source, 0, 0, canvas.width, canvas.height);
    const quality = Math.max(0.2, Math.min(0.95, Number($("trialImageQuality").value) / 100 || 0.82));
    const blob = await canvasToTrialBlob(canvas, requestedType, quality);
    trialImageObjectUrl = URL.createObjectURL(blob);
    $("trialImagePreview").src = trialImageObjectUrl;
    $("trialImageDownload").href = trialImageObjectUrl;
    $("trialImageDownload").download = trialImageFileName(file.name, blob.type);
    const imageDetails = {a:decoded.width,b:decoded.height,c:formatTrialBytes(file.size),d:formatTrialBytes(blob.size),e:blob.type.replace('image/', '').toUpperCase()};
    setMessageText($('trialImageDetails'), 'journey.image', () => imageDetails);
    $("trialImageResult").classList.remove("hidden");
    const larger = trialState.imageMode === "compress" && blob.size >= file.size;
    setTrialMessage("trialImageMessage", larger ? 'trial.notSmaller' : 'trial.completed', larger ? "" : "success");
  } catch (error) {
    setTrialMessage("trialImageMessage", null, "error");
    $("trialImageMessage").textContent = error.message;
  } finally {
    decoded?.close?.();
    button.disabled = false;
    button.textContent = trialState.imageMode === "format" ? t('trial.convertBtn') : t('trial.compress');
  }
}

function setTrialTool(value) {
  const tool = TRIAL_TOOL_IDS.has(value) ? value : "quiz";
  trialState.tool = tool;
  document.querySelectorAll("[data-trial-tool]").forEach((button) => {
    const active = button.dataset.trialTool === tool;
    button.classList.toggle("active", active);
    button.setAttribute("aria-selected", String(active));
    button.tabIndex = active ? 0 : -1;
  });
  document.querySelectorAll("[data-trial-panel]").forEach((panel) => {
    const panelName = tool.startsWith("image-") ? "image" : tool;
    const isTarget = panel.dataset.trialPanel === panelName;
    panel.classList.toggle("hidden", !isTarget);
    if (isTarget) {
      panel.removeAttribute("hidden");
    }
  });
  if (tool.startsWith("image-")) {
    trialState.imageMode = tool === "image-format" ? "format" : "compress";
    $("trialImageTitle").textContent = trialState.imageMode === "format" ? t('trial.single') : t('trial.image');
    $("trialImageDescription").textContent = trialState.imageMode === "format"
      ? t('trial.localFormat')
      : t('trial.quality');
    $("trialImageQualityField").classList.toggle("hidden", trialState.imageMode === "format");
    $("trialImageFormatField").classList.toggle("hidden", trialState.imageMode !== "format");
    $("trialImageProcessBtn").textContent = trialState.imageMode === "format" ? t('trial.convertBtn') : t('trial.compress');
    releaseTrialImageOutput();
    setTrialMessage("trialImageMessage");
  }
  renderAccountUi();
}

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
  publicReleasePlans = [];
  renderChangelog();
  if (pushHistory) {
    pushRoute("/changelog");
    if (location.search) history.replaceState(history.state, "", "/changelog");
  }
  syncDocumentSeoMeta("/changelog");
  void showProductUpdates();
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
  if (!publicStatusController && $("publicStatusRoot")) {
    try {
      const mod = await import(`./js/core/observability.js?release=${encodeURIComponent(ASSET_RELEASE)}`);
      publicStatusController = mod.createPublicStatusController({
        root: $("publicStatusRoot"),
        fetcher: fetchWithTimeout,
      });
    } catch (_) {}
  }
  void publicStatusController?.refresh();
}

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
  membershipModalLoadSequence += 1;
  membershipModalController?.abort(); membershipModalController = null;
  releasePaymentQr();
  syncShellInteractivity();
  window.WYJTools?.hide?.();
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
  if (judgeController) judgeController.abort();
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
  stopProjectActivity();
  currentProject = "";
  state.quizLanguage = "";
  hidePrimaryScreens();
  $("toolsPanel")?.classList.remove("hidden");
  $("toolsPanel")?.setAttribute("aria-hidden", "false");
  animateRouteViewEntrance($("toolsPanel"));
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
      const accessPromise = apiGet("/api/tools/access");
      window.WYJTools.prefetchPreferences?.();
      await window.WYJTools.prepare();
      if (!isRouteGenerationCurrent(generation)) return;
      await window.WYJTools.show(path, { access: { account: state.account }, offline: false });
      markStartupScreenPresented();
      if (isRouteGenerationCurrent(generation)) reapplyPopScroll();
      accessPromise.then((fresh) => {
        if (!isRouteGenerationCurrent(generation) || !fresh?.account) return;
        const summary = fresh.account.membership_summary || {};
        const statusEl = $("toolsMembershipStatus");
        if (statusEl) {
          statusEl.dataset.offline = 'false';
          const name = summary.code === 'free' ? t('home.standard') : planDisplayName(summary.code,summary.name) || t('toolRun.plan');
          statusEl.textContent = summary.permanent
            ? t('toolRun.lifetime',{a:name})
            : `${name}${summary.expires_at ? t('toolRun.expiry',{a:formatLocalDateTime(summary.expires_at)}) : ""}`;
        }
      }, (error) => {
        if (error?.code === "membership_required" && isRouteGenerationCurrent(generation)) {
          void handleToolsAccessFailure(error, generation);
        } else if (isRouteGenerationCurrent(generation)) {
          const statusEl = $("toolsMembershipStatus");
          if (statusEl && statusEl.dataset.offline !== 'true') {
            statusEl.dataset.offline = 'true';
            statusEl.textContent = t('toolRun.offline',{a:statusEl.textContent});
          }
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
    await window.WYJTools.prepare();
    if (!isRouteGenerationCurrent(generation)) return;
    await window.WYJTools.show(path, { access, offline });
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

async function showKnowledge(pushHistory = true, generation = routeGeneration, options = {}) {
  stopProjectActivity();
  currentProject = "";
  state.quizLanguage = "";
  if (!state.session || !state.account) {
    showAuth(t('journey.knowledge'), { mode: "login", path: "/login" });
    return;
  }
  hidePrimaryScreens();
  $("knowledgePage")?.classList.remove("hidden");
  $("knowledgePage")?.setAttribute("aria-hidden", "false");
  animateRouteViewEntrance($("knowledgePage"));
  document.body.classList.remove("project-picker-active");
  if (pushHistory) { pushRoute("/knowledge"); generation = routeGeneration; }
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
  $("curriculumPage")?.classList.remove("hidden");
  $("curriculumPage")?.setAttribute("aria-hidden", "false");
  animateRouteViewEntrance($("curriculumPage"));
  document.body.classList.remove("project-picker-active");
  if (pushHistory) { pushRoute("/curriculum"); generation = routeGeneration; }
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
  $("profileStudioPage")?.classList.remove("hidden");
  $("profileStudioPage")?.setAttribute("aria-hidden", "false");
  animateRouteViewEntrance($("profileStudioPage"));
  document.body.classList.remove("project-picker-active");
  if (pushHistory) { pushRoute("/profile"); generation = routeGeneration; }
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
  $("publicProfilePage")?.classList.remove("hidden");
  $("publicProfilePage")?.setAttribute("aria-hidden", "false");
  animateRouteViewEntrance($("publicProfilePage"));
  document.body.classList.add("project-picker-active");
  if (pushHistory) { pushRoute(routePath); generation = routeGeneration; }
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
  if (!(await window.WYJTools?.showShareViewer?.(path))) return false;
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

function unlockAchievement(id) {
  const item = ACHIEVEMENTS.find((achievement) => achievement.id === id);
  if (!item || state.achievements[id]) return;
  state.achievements[id] = new Date().toISOString();
  saveAchievements();
  showAchievementToast(t('awards.new',{title:item.title}));
  renderAchievements();
}

function showAchievementToast(message, options = {}) {
  if (document.documentElement.dataset.p07Ui === "enabled") {
    const tone = options.tone || "success";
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
  toast.textContent = message;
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
        : t('awards.many',{count:unlockedNow.length}));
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
    plannerView.message(t('planner.wait'));
    return false;
  }
  const from = dayKey(Date.now(), zone);
  const payload = editPlan(data.payload, zone, { ...change, from, profile:state.profile, language:state.quizLanguage });
  if (!validPlan(payload)) {
    plannerView.message(t('planner.check'));
    return false;
  }
  try {
    learningSyncManager.upsert({ data_type:"learning_config", record_id:PLAN_ID, payload, deleted:false });
  } catch (error) {
    plannerView.message(error.message);
    return false;
  }
  studyCache = null;
  renderStudyDashboard();
  renderDashboard();
  plannerView.message(learningSyncStatus.status === "failed" ? t('planner.temporary') :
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
  if (!owner || !language || !featureController.enabled("mastery_score") ||
      !["all_features_access","language_all_access",`language_${language}_access`].some(key => state.account.entitlements?.includes(key))) return;
  if (masterySummary?.owner !== owner || masterySummary.language !== language || Date.now() - masterySummary.at > 300000) {
    const ticket = { owner, language, at:Date.now(), text:t('journey.mastery') };
    masterySummary = ticket;
    el.hidden = false;
    el.textContent = ticket.text;
    try {
      const result = await apiGet(`/api/learning/mastery/summary?language=${language}`);
      if (masterySummary !== ticket || state.account?.id !== owner || state.quizLanguage !== language) return;
      const s = result.summary;
      ticket.text = result.projection_pending ? t('journey.masteryUpdating') : s.studied_count ?
        t('journey.masteryRecord',{a:s.mastered_count,b:s.studied_count,c:s.average_mastery}) : "";
    } catch {
      if (masterySummary !== ticket) return;
      ticket.text = t('journey.masteryUnavailable');
    }
  }
  el.textContent = masterySummary.text;
  el.hidden = !masterySummary.text;
}

function renderStudyDashboard(localeOnly = false) {
  const history = $("studyHistory");
  const chart = $("studyWeekChart");
  if (!history || !chart || !plannerView) return;
  renderWrongReviewStatus();
  if (!localeOnly) void renderCourseSummary();
  const records = currentStudyRecords();
  const data = studyData();
  const language = state.quizLanguage;
  const slice = data.languages[language];
  if (!slice) return;
  const {today, zone} = data;
  plannerView.render({ ...slice, zone, today, version:data.version, zoneLocked:Boolean(data.payload), profile:state.profile,
    scope:JSON.stringify([data.owner,state.profile,language]), languageLabel:studyLanguageName(language),
    roundActive:state.roundActive, ...reviewSummary(language),
    languageTotals:Object.entries(data.languages).map(([lang,s]) => t('planner.perLanguage',{language:studyLanguageName(lang),count:s.current.total})).join(' · ') },localeOnly);
  plannerView.status(learningSyncStatus);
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
  $("studyWeekAccuracy").textContent = weekWords ? quizPercent(Math.round((weekCorrect / weekWords) * 100)) : "--";
  $("studyStreak").textContent = formatNumber(slice.streak.current);
  $("studyWeekTotal").textContent = t('planner.questions',{count:weekWords});
  $("studyRecordCount").textContent = t('planner.records',{count:records.length});
  $("studySummary").textContent = [state.profile,studyLanguageName(language),recent
    ? t('planner.recent',{time:formatDateTime(new Date(recent.finishedAt),{timeZone:zone,month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})})
    : t('planner.empty')].join(' · ');

  chart.innerHTML = "";
  const maxTotal = Math.max(1, ...days.map((day) => day.total));
  days.forEach((day) => {
    const item = document.createElement("div");
    item.className = `study-day${day.total ? "" : " is-empty"}`;
    item.title = [formatDateTime(day.date,{timeZone:'UTC'}),t('planner.questions',{count:day.total}),day.total ? t('exercise.accuracy',{rate:quizPercent(Math.round(day.correct/day.total*100))}) : ''].filter(Boolean).join(' · ');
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
    mode.textContent = record.mode.startsWith("review-") ? t('exercise.review') : exerciseModeName(record.practiceMode);
    const total = document.createElement("span");
    total.textContent = t('planner.questions',{count:record.total});
    const accuracy = document.createElement("span");
    accuracy.className = "study-history-accuracy";
    accuracy.textContent = quizPercent(record.accuracy);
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
  downloadText(`study-${state.quizLanguage}-${safeProfile}-${Date.now()}.json`, JSON.stringify(payload, null, 2), "application/json;charset=utf-8");
}

function confirmClearStudyRecords() {
  const records = currentStudyRecords();
  if (!records.length) return;
  const { session, account, profile, quizLanguage } = state;
  const ids = new Set(records.map(r => r.id));
  askConfirmation(t('journey.clearStats',{a:studyLanguageName(state.quizLanguage),b:records.length}), () => {
    if (session !== state.session || account?.id !== state.account?.id ||
        profile !== state.profile || quizLanguage !== state.quizLanguage) return;
    state.studyRecords = state.studyRecords.filter(record => !ids.has(record.id));
    saveStudyRecords(null, records);
    renderStudyDashboard();
  });
}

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
  new URL("./js/account/api-tokens.js?release=20261219-aeris-task53-navigation", import.meta.url),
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

const loadPk = createRetryableImport(new URL("./js/language/pk.js?release=20261219-aeris-task53-navigation", import.meta.url));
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
  openBattle(dialog, api, () => state.account?.id === owner);
}
document.getElementById('openPk')?.addEventListener('click', openPk);

installLazyTools({
  loadTools: createRetryableImport(new URL("./tools.js?release=20261219-aeris-task53-navigation", import.meta.url)),
  loadWorkflows: createRetryableImport(new URL("./workflows.js?release=20261219-aeris-task53-navigation", import.meta.url)),
  onReady: () => renderDashboard(),
});

const loadFinanceModule = createRetryableImport(new URL("./js/finance/app.js?release=20261219-aeris-task53-navigation", import.meta.url));
const loadCandidateModule = createRetryableImport(new URL("./js/finance/candidates.js?release=20261219-aeris-task53-navigation", import.meta.url));
const loadTransferModule = createRetryableImport(new URL("./js/transfer/app.js?release=20261219-aeris-task53-navigation", import.meta.url));
const loadClipboardModule = createRetryableImport(new URL("./js/clipboard/app.js?release=20261219-aeris-task53-navigation", import.meta.url));
const loadKnowledgeModule = createRetryableImport(new URL("./js/knowledge/app.js?release=20261219-aeris-task53-navigation", import.meta.url));
const loadCurriculumModule = createRetryableImport(new URL("./js/curriculum/app.js?release=20261219-aeris-task53-navigation", import.meta.url));
const loadProfileModule = createRetryableImport(new URL("./js/profile/app.js?release=20261219-aeris-task53-navigation", import.meta.url));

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
      await learningSyncManager?.syncNow?.();
    },
    openWrongBook: async () => {
      pushRoute("/language/japanese");
      enterProject("japanese", false);
      setWrongScope("history");
      await learningSyncManager?.syncNow?.().catch?.(() => {});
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

featureConsole = createFeatureConsole({ api, apiGet,
  getAccount: () => state.session ? state.account : null,
  refreshFeatures: () => featureController?.refresh(),
});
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
    $('retryInterfacePolicyBtn').hidden = decision.status !== 'error';
    $('retryInterfacePolicyBtn').classList.toggle('hidden', decision.status !== 'error');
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
  beforeSync:async()=>{if(learningSyncManager?.state)await learningSyncManager.syncNow();},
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
  learningStatus: () => learningSyncStatus,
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
  if (id === "wrongView") renderWrongBook({ force: true });
  if (id === "achievementsView") renderAchievements();
  if (id === "studyView") renderStudyDashboard();
  if (currentProject && state.roundActive) saveProjectRuntime();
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
  if (exceeded && promptKey !== lastLimitPromptKey && !$("entryScreen")) {
    lastLimitPromptKey = promptKey;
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
  if (!result.ok) {
    showAchievementToast(result.message);
  } else if (result.pending) {
    // Web and Android share cloud audio and explicit API errors.
    result.pending
      .then((final) => {
        if (!final?.ok && !final?.cancelled) showAchievementToast(final?.message || t('journey.speech'));
      })
      .catch(() => showAchievementToast(t('journey.later')));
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

function installLocalTestBindings() {
  const isLoopback = ["127.0.0.1", "localhost", "::1"].includes(location.hostname);
  if (!isLoopback || globalThis.__WYJ_TEST_MODE__ !== true) return;

  const values = {
    APP_VERSION: () => APP_VERSION,
    QUESTION_TRANSITION_MS: () => QUESTION_TRANSITION_MS,
    activeWrongRejudgeKey: () => activeWrongRejudgeKey,
    adminFeedback: () => adminFeedback,
    backendAvailable: () => backendAvailable,
    currentPaymentOrder: () => currentPaymentOrder,
    currentProject: () => currentProject,
    financeController: () => financeController,
    learningSyncManager: () => learningSyncManager,
    learningSyncStatus: () => learningSyncStatus,
    learningSyncWrongRenderPending: () => learningSyncWrongRenderPending,
    paymentQrObjectUrl: () => paymentQrObjectUrl,
    pendingScreen: () => pendingScreen,
    selectedMembershipGoal: () => selectedMembershipGoal,
    selectedPaymentMethod: () => selectedPaymentMethod,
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
  if (!backendAvailable && !(await ensureBackendConnection())) return;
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
  if (!backendAvailable) {
    message.textContent = t('auth.reconnecting');
    if (!(await ensureBackendConnection())) {
      message.textContent = backendFailureMessage;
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
  if (!backendAvailable || !state.session) {
    const offlineMsg = dictation
      ? t('journey.spelling')
      : t('journey.readings');
    showAchievementToast(offlineMsg);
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
    showAchievementToast(errorMsg);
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
      showAchievementToast(aiMessage);
      const validation = $("answerValidation");
      if (validation) {
        validation.textContent = aiMessage;
        validation.classList.remove("hidden");
      }
      return true;
    }
    const notFoundMessage = t('journey.missing',{a:dictation ? t('journey.forms') : t('journey.pronunciation'),b:preview,c:unresolved.length > 5 ? t('journey.others') : ""});
    showAchievementToast(notFoundMessage);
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

  if (mode === "normal" && (!backendAvailable || !state.session)) {
    if (backendAvailable) {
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
  if (mode === 'normal' && backendAvailable && state.session) {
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
  state.reviewSmartEnabled = wrongReviewController.allowed();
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
    if (reviewInfo && wrongReviewController?.allowed()) {
      const entryKey = state.reviewKeys[state.index] || word;
      const review = wrongReviewView(reviewInfo, Date.now(), wrongReviewController.confirmed(entryKey, reviewInfo));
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
  await wrongReviewController.enqueue({event_id:attempt.event.id,attempt_id:attempt.attempt_id,
    profile,scope,language:source.language,record_id:learningSyncRecordId('wrong',profile,scope,key),review_id:source.review_id,
    source_digest:await wrongReviewDigest(source),kind:attempt.event.kind,answer:attempt.answer,...(attempt.event.corrects?{corrects:attempt.event.corrects,...(attempt.event.corrects_attempt_id?{corrects_attempt_id:attempt.event.corrects_attempt_id}:{})}:{})},accountId,wrongReviewSource(source),{localOnly:attempt.localOnly===true||(!(attempt.event.kind==='correction'?wrongReviewController.allowed():state.reviewSmartEnabled)&&!attempt.forceQueue)});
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
  void wrongReviewController.sync();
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
  void wrongReviewController.sync();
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
  else void masteryController.complete(state.legacyQuestion).catch(error=>showWrongActionMessage(error.message,true));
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
    else await startWrongReview(scope);
  }else await startQuiz(summary.words, summary.mode);
}

async function resolveCurrentQuestionRubric(word) {
  const cached = sanitizeStoredRubric(cachedRubric(word));
  if (cached.gloss && !cached.gloss.startsWith("跳过：") && cached.gloss !== "（未给出释义）") return cached;

  const reviewInfo = reviewEntryForWord(word);
  if (hasUsableMeaning(reviewInfo)) {
    return sanitizeStoredRubric(reviewInfo.rubric, reviewInfo.correct_answer, reviewInfo.accepted);
  }
  if(backendAvailable&&state.session&&!state.quizSession&&state.mode.startsWith('review-')){
    const authorization=await api('/api/quiz/start',{language:state.quizLanguage,words:[word]});
    state.quizSession=authorization.quiz_session;
  }
  if (!backendAvailable || !state.session || !state.quizSession) {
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
  const snapshot = { roundId: state.roundId, index: state.index, word, language: currentProject };
  setBusy(true);
  try {
    const rubric = await resolveCurrentQuestionRubric(word);
    const unchanged = state.roundActive
      && state.roundId === snapshot.roundId
      && state.index === snapshot.index
      && state.words[state.index] === snapshot.word
      && currentProject === snapshot.language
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
      const receipt=await masteryController.submit(question,answer);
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

      if (!hasUsableMeaning(info) && backendAvailable && aiAvailable && state.session) {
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
    studyCache = null;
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
  if (backendAvailable && state.session) {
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
      if(original)await saveReviewEvent(scope,entryKey,info,{event,answer:cleanAnswer,attempt_id:`correction:${event.id}`,forceQueue:await wrongReviewController.isSyncCandidate(original.id),localOnly:await wrongReviewController.isLocalEvent(original.id)});
      for(const book of [state.currentWrongBook,state.historyWrongBook]){
        const target=findWrongEntry(book,word,info.language,info.question_type);
        if(target?.info.review_id!==info.review_id)continue;
        book[target.key]={...target.info,review_updated_at:checkedAt,rejudged_at:checkedAt,rejudge_result:'correct',rejudge_reason:result.reason,
          review:original?mergeWrongReview(target.info.review,{version:1,algorithm:'wrong-review-v1',events:[event]}):target.info.review};
      }
      const adjusted = info.rejudge_result!=='correct'&&(adjustActiveRoundAfterRejudge(word, info, result) || adjustStudyRecordAfterRejudge(info));
      saveWrongBooks();
      void wrongReviewController.sync();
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
    learningSyncWrongRenderPending = true;
    return false;
  }
  learningSyncWrongRenderPending = false;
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
    const review=wrongReviewView(info,Date.now(),wrongReviewController?.confirmed(entryKey,info));
    const wrongArticle = node.querySelector(".wrong-item");
    if (wrongArticle) wrongArticle.dataset.reviewStatus = review.status;
    const pill = node.querySelector(".wrong-review-pill");
    if (pill) {
      if (wrongReviewController?.allowed()) {
        const label = review.mastered ? t('exercise.mastered') : review.due ? t('exercise.due') : t('exercise.scheduled');
        pill.textContent = `${label} · ${quizPercent(review.score)}`;
        pill.dataset.reviewStatus = review.status;
        pill.classList.remove("hidden");
      } else {
        pill.classList.add("hidden");
      }
    }
    const progress=wrongReviewController?.allowed()?` · ${wrongReviewController.confirmed(entryKey,info)?t('exercise.confirmed'):t('exercise.local')} · ${review.mastered?t('exercise.mastered'):review.due?t('exercise.due'):t('exercise.next',{time:formatLocalDateTime(review.next_review_at)})}`:'';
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
          if (learningSyncWrongRenderPending) queueMicrotask(renderWrongBook);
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
      if (learningSyncWrongRenderPending) {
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
          void showCurriculum(true, ++routeGeneration, {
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
  if(status)status.textContent=[wrongReviewController?.status(),masteryController?.status()].filter(Boolean).join(' ');
  const recovery=$('legacyRecoveryBtn');
  if(recovery)recovery.classList.toggle('hidden',!masteryController?.pendingQuestion()&&!unassignedLegacyRuntime());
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
  const ordered=wrongReviewController.allowed()?orderWrongReview(book,{scope,recent,confirmed:wrongReviewController.confirmed}):{entries:shuffle(Object.entries(book).map(([key,info])=>({key,info}))),feedback:'fallback'};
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
    legacyTask26Recovery: masteryController?.backup(),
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

function discardActiveRound() {
  if (!state.roundActive) return;
  if (judgeController) judgeController.abort();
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
      '<img class="entry-logo" src="/icon-192.png?release=20261219-aeris-task53-navigation" width="76" height="76" alt="" />' +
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
  if (window.WYJTools?.backRoom?.()) return true;
  const homeWidgetEditor = document.getElementById("homeWidgetEditor");
  if (homeWidgetEditor?.open) { homeWidgetEditor.close(); return true; }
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
    onError: () => showAchievementToast(t('journey.pageError')),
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
  if (learningSyncManager?.state) learningSyncManager.refreshStatusText?.();
  if (activeSiteMessage) displaySiteMessage(activeSiteMessage);
  void renderOfflineRecoveryUI();
  const latest = latestChangelog();
  if (latest) {
    $('versionNoticeTitle').textContent = t('news.current',{version:latest.version});
    $('versionNoticeMessage').textContent = changelogHeadline(releaseNotes(latest).title).replace(/^Aeris V[\d.]+ — /i, "");
  }
  if (location.pathname === '/changelog') {
    $('changelogTitle').textContent=t('home.recent');
    renderChangelog();
    refreshProductLabels?.();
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
    if (currentPaymentOrder) {
      const method = paymentMethodLabel(currentPaymentOrder.payment_method);
      $('paymentMethod').textContent=method;
      $('paymentQrLabel').textContent=t('checkout.use',{method});
      if (currentPaymentOrder.trial_language) $('paymentLanguage').textContent = studyLanguageName(currentPaymentOrder.trial_language);
      $('membershipReviewBadge').textContent=paymentStatusLabel(currentPaymentOrder.status);
      $('membershipReviewHeading').textContent=currentPaymentOrder.status==='processing'?t('checkout.adminChecking'):t('billing.submitted');
      $('paymentOrderExpiry').textContent=currentPaymentOrder.expires_at
        ? formatLocalDateTime(currentPaymentOrder.expires_at,t('checkout.valid')) + (currentPaymentOrder.status==='expired'?t('checkout.expired'):'')
        : t('checkout.deadline');
      $('paymentStatus').textContent=paymentStatusLabel(currentPaymentOrder.status);
      renderPaymentOrderTimeline(currentPaymentOrder);
    }
    renderMembershipCurrentSummary();
  }
  if (state.account && !isAdmin(state.account) && accountMembershipSummary(state.account).code === 'free') $('sidebarAccountPlan').textContent = t('home.standard');
  renderWorkspaceNavigation(state.session && !sessionRestorePending ? state.account : null, baseRoutePath());
  refreshWorkspaceShell();
  if (state.account && isSuperAdmin(state.account)) $("sidebarAccountPlan").textContent = t("plans.siteOwner");
  renderHomeSessionUi(state.session && !sessionRestorePending ? state.account : null);
  if (membershipPlans.length && !$("guestHomeLauncher").hidden) renderPublicPlanCatalog(document,membershipPlans);
  if (location.pathname === "/recharge" && membershipViewState === MEMBERSHIP_VIEWS.PLANS && membershipPlans.length) renderMembershipPlans();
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
  languagePreference.account(state.session && state.account?.id || '');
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
  void publicUiPolicyController?.refresh();
  $('retryInterfacePolicyBtn').addEventListener('click', () => {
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
  const nav = $("accountBar");
  const updateNavHeight = () => {
    document.documentElement.style.setProperty("--site-nav-height", `${Math.ceil(nav.getBoundingClientRect().height)}px`);
  };
  if (typeof ResizeObserver === "function") new ResizeObserver(updateNavHeight).observe(nav);
  else window.addEventListener("resize", updateNavHeight, { passive: true });
  updateNavHeight();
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
  const prefetchedTargets = new Set();
  const prefetchNavTarget = (target) => {
    if (!target || prefetchedTargets.has(target)) return;
    prefetchedTargets.add(target);
    if ((target === "tools" || target === "workflows") && state.session && state.account) {
      window.WYJTools?.prepare?.().catch?.(() => {});
    } else if (target === "finance" && state.session && state.account) {
      financeController?.prepare?.().catch?.(() => {});
    } else if (target === "transfer") {
      transferController?.prepare?.().catch?.(() => {});
    } else if (target === "clipboard" && state.session && state.account) {
      clipboardController?.prepare?.().catch?.(() => {});
    } else if (target === "knowledge" && state.session && state.account) {
      knowledgeController?.prepare?.().catch?.(() => {});
    } else if (target === "curriculum" && state.session && state.account) {
      curriculumController?.prepare?.().catch?.(() => {});
    } else if (target === "profile" && state.session && state.account) {
      profileController?.prepare?.().catch?.(() => {});
    }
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
    new URL("./js/core/unified-search.js?release=20261219-aeris-task53-navigation", import.meta.url),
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
              summary: window.WYJTools?.getSummary?.() || { favorites: [], recent: [] },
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
    if ($("commandPaletteModal")) openModal("commandPaletteModal");
  }
  document.querySelectorAll("[data-open-command]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!unifiedSearchController) void openUnifiedSearch();
    });
  });
  void ensureUnifiedSearchController();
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
      if (targetTab === MEMBERSHIP_VIEWS.ORDERS && currentPaymentOrder?.status === "pending_payment") {
        // Ensure QR preview only stays on checkout; Orders lists all orders safely.
      }
      setMembershipView(targetTab);
    });
  });
  $("membershipShowAllPlansBtn")?.addEventListener("click", () => {
    showAllMembershipPlans = !showAllMembershipPlans;
    renderMembershipPlans({ animateLayout: true });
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
    if (view === "checkout" && currentPaymentOrder?.status === "pending_payment") {
      renderPaymentOrder(currentPaymentOrder);
    } else {
      setMembershipView(view);
    }
  });
  $("membershipOrderHistoryList")?.addEventListener("click", (event) => {
    const trigger = event.target instanceof Element ? event.target.closest("[data-jump-membership-view]") : null;
    if (!trigger) return;
    const view = trigger.dataset.jumpMembershipView;
    if (view === "checkout" && currentPaymentOrder?.status === "pending_payment") {
      renderPaymentOrder(currentPaymentOrder);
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
  $("copyOrderBtn").addEventListener("click", () => copyTextWithFeedback(currentPaymentOrder?.order_number || "", $("copyOrderBtn")));
  $("copyPaymentNoteBtn").addEventListener("click", () => copyTextWithFeedback(currentPaymentOrder?.payment_note || "", $("copyPaymentNoteBtn")));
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
  $("refreshAdminBtn").addEventListener("click", () => loadAdminData({ priorityOnly: false }));
  $("leaveAdminBtn").addEventListener("click", leaveAdminPanel);
  $("adminUserSearch").addEventListener("input", () => {
    window.clearTimeout(adminUserSearchTimer);
    markAdminUserSearchPending();
    adminUserSearchTimer = window.setTimeout(() => loadAdminUsers({ page: 1 }), 250);
  });
  $("adminUserMatch").addEventListener("change", () => {
    window.clearTimeout(adminUserSearchTimer);
    markAdminUserSearchPending();
    loadAdminUsers({ page: 1 });
  });
  $("adminUserFilter")?.addEventListener("change", () => renderAdminUsers());
  $("adminUserLoadMoreBtn").addEventListener("click", () => loadAdminUsers({ page: adminUserPage.page + 1, append: true }));
  $("adminConsistencyCheckBtn")?.addEventListener("click", (event) => {
    void withInteractionFeedback(event.currentTarget, "admin-consistency-check", () => runAdminMembershipConsistencyCheck());
  });
  $("adminUserList").addEventListener("click", (event) => {
    const copyButton = event.target.closest("[data-copy-user-id]");
    if (copyButton) {
      event.stopPropagation();
      copyTextWithFeedback(copyButton.dataset.copyUserId, copyButton);
      return;
    }
    const auditBtn = event.target.closest("[data-admin-user-audit]");
    if (auditBtn) {
      event.stopPropagation();
      void openAdminMembershipAudit(auditBtn.closest("[data-user-id]").dataset.userId);
      return;
    }
    const button = event.target.closest("[data-admin-edit]");
    if (button && !button.disabled) {
      openAdminEditor(button.closest("[data-user-id]").dataset.userId);
      return;
    }
    if (event.target.closest("button, a, input, select, textarea, summary, details")) return;
    const row = event.target.closest("[data-user-id][data-row-clickable='true']");
    if (row) openAdminEditor(row.dataset.userId);
  });
  $("adminRechargeSearch")?.addEventListener("input", () => renderAdminRecharge());
  $("adminRechargeStatusFilter")?.addEventListener("change", () => renderAdminRecharge());
  $("adminRechargeList")?.addEventListener("click", (event) => {
    if (event.target.closest("button, a, input, select, textarea, summary, details")) return;
    const row = event.target.closest("[data-request-id][data-row-clickable='true']");
    if (row) openAdminRechargeDetail(row.dataset.requestId);
  });
  $("adminAuditSearch")?.addEventListener("input", () => renderAdminAudit());
  $("adminAuditResultFilter")?.addEventListener("change", () => renderAdminAudit());
  $("adminAuditList")?.addEventListener("click", (event) => {
    if (event.target.closest("button, a, input, select, textarea, summary, details")) return;
    const row = event.target.closest("[data-audit-idx][data-row-clickable='true']");
    if (row) openAdminAuditDetail(Number(row.dataset.auditIdx));
  });
  $("adminLoginSearch")?.addEventListener("input", () => renderAdminLoginLogs());
  $("adminLoginResultFilter")?.addEventListener("change", () => renderAdminLoginLogs());
  $("adminLoginList")?.addEventListener("click", (event) => {
    if (event.target.closest("button, a, input, select, textarea, summary, details")) return;
    const row = event.target.closest("[data-login-idx][data-row-clickable='true']");
    if (row) openAdminLoginDetail(Number(row.dataset.loginIdx));
  });
  $("adminToolStatsSearch")?.addEventListener("input", () => renderAdminToolStats());
  $("adminToolStatsSort")?.addEventListener("change", () => renderAdminToolStats());
  document.querySelectorAll("[data-admin-jump]").forEach((button) => button.addEventListener("click", () => {
    switchAdminView(button.dataset.adminJump);
  }));
  $("adminMessageForm")?.addEventListener("submit", sendAdminMessage);
  $("adminMessageFilterTabs")?.querySelectorAll("[data-admin-msg-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      adminMessageFilter = btn.dataset.adminMsgFilter || "all";
      $("adminMessageFilterTabs")?.querySelectorAll("[data-admin-msg-filter]").forEach((el) => {
        const active = el === btn;
        el.className = active ? "button-secondary is-active" : "button-ghost";
        el.setAttribute("aria-selected", String(active));
      });
      renderAdminMessages();
    });
  });
  $("adminMessageTargetSearch")?.addEventListener("input", () => {
    window.clearTimeout(adminMessageTargetSearchTimer);
    adminMessageTargetSearchTimer = window.setTimeout(loadAdminMessageTargets, 250);
  });
  $("adminRoleUserSearch")?.addEventListener("input", () => {
    window.clearTimeout(adminRoleUserSearchTimer);
    adminRoleUserSearchTimer = window.setTimeout(loadAdminRoleCandidates, 250);
  });
  $("adminMessageScope")?.addEventListener("change", () => {
    if ($("adminMessageScope").value === "single" && adminMessageSelectedUserIds.size > 1) {
      const firstUserId = adminMessageSelectedUserIds.values().next().value;
      adminMessageSelectedUserIds.clear();
      if (firstUserId) adminMessageSelectedUserIds.add(firstUserId);
    }
    renderAdminMessageTargets();
    updateAdminMessageLivePreview();
  });
  ["adminMessageTitle", "adminMessageBody", "adminMessageActionLabel"].forEach((id) => $(id)?.addEventListener("input", updateAdminMessageLivePreview));
  ["adminMessageCategory", "adminMessagePriority", "adminMessageActionRoute", "adminMessageChannel", "adminMessageType", "adminMessageRequiresConfirmation"].forEach((id) => $(id)?.addEventListener("change", updateAdminMessageLivePreview));
  ["adminMessageType", "adminMessageChannel", "adminMessagePurpose", "adminMessageRequiresConfirmation"].forEach((id) => {
    $(id)?.addEventListener("change", updateAdminMessageLivePreview);
  });
  $("grantAdminRoleBtn")?.addEventListener("click", grantSelectedAdminRole);
  $("siteMessageCloseIcon")?.addEventListener("click", () => { void dismissActiveSiteMessage(); });
  $("siteMessageCloseBtn")?.addEventListener("click", () => { void dismissActiveSiteMessage(); });
  $("siteMessageAcknowledgeBtn")?.addEventListener("click", acknowledgeActiveSiteMessage);
  $('siteMessageRetryBtn')?.addEventListener('click', () => { void retrySiteMessageDismissals(); });
  let adminEmailCenterController = null;
  function loadAdminEmailCenter() {
    if (!isAdmin()) return;
    if (!adminEmailCenterController) {
      adminEmailCenterController = createAdminEmailCenter({
        root: $("adminEmailCenterRoot"),
        apiGet: (path) => apiGet(path),
        apiPost: (path, body) => api(path, body),
        getAccount: () => state.account,
      });
    }
    adminEmailCenterController?.load();
  }
  loadAdminEmailCenterFn = loadAdminEmailCenter;
  let adminObservabilityController = null;
  async function loadAdminObservability() {
    if (!isAdmin()) return;
    if (!adminObservabilityController) {
      try {
        const mod = await import(`./js/admin/observability.js?release=${encodeURIComponent(ASSET_RELEASE)}`);
        adminObservabilityController = mod.createAdminObservabilityController({
          root: $("adminObservabilityRoot"),
          getOwner: () => isAdmin() ? state.account?.id : null,
          apiGet: (path) => apiGet(path),
          apiPost: (path, body) => api(path, body),
          onNotify: (message, isError = false) => showAchievementToast(message, isError ? "warn" : "info"),
        });
      } catch (_) {}
    }
    void adminObservabilityController?.load();
  }
  loadAdminObservabilityFn = loadAdminObservability;
  let adminCostController = null;
  async function loadAdminCostControl() {
    if (!isAdmin()) return;
    if (!adminCostController) {
      try {
        const mod = await import(`./js/admin/cost-control.js?release=${encodeURIComponent(ASSET_RELEASE)}`);
        adminCostController = mod.createAdminCostController({
          root: $("adminCostRoot"),
          getOwner: () => isAdmin() ? state.account?.id : null,
          apiGet: (path) => apiGet(path),
          apiPost: (path, body) => api(path, body),
          onNotify: (message, isError = false) => showAchievementToast(message, isError ? "warn" : "info"),
        });
      } catch (_) {}
    }
    void adminCostController?.load();
  }
  loadAdminCostControlFn = loadAdminCostControl;
  $("statusRefreshBtn")?.addEventListener("click", () => { void publicStatusController?.refresh(); });
  void import(`./js/core/observability.js?release=${encodeURIComponent(ASSET_RELEASE)}`)
    .then((mod) => {
      offlineSyncTelemetryReporter = mod.installClientTelemetryReporter({ release: ASSET_RELEASE });
    })
    .catch(() => {});
  const adminTabButtons = [...document.querySelectorAll("[data-admin-view]")];
  adminTabButtons.forEach((button) => {
    button.addEventListener("click", () => switchAdminView(button.dataset.adminView));
    button.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      const visible = adminTabButtons.filter((item) => !item.classList.contains("hidden"));
      const idx = visible.indexOf(button);
      if (idx === -1 || !visible.length) return;
      event.preventDefault();
      let nextIdx = idx;
      if (event.key === "ArrowRight") nextIdx = (idx + 1) % visible.length;
      else if (event.key === "ArrowLeft") nextIdx = (idx - 1 + visible.length) % visible.length;
      else if (event.key === "Home") nextIdx = 0;
      else if (event.key === "End") nextIdx = visible.length - 1;
      const target = visible[nextIdx];
      target.focus({ preventScroll: true });
      switchAdminView(target.dataset.adminView);
    });
  });
  $("adminFeedbackSearch").addEventListener("input", () => {
    window.clearTimeout(adminFeedbackSearchTimer);
    adminFeedbackSearchTimer = window.setTimeout(loadAdminFeedback, 250);
  });
  ["adminFeedbackType", "adminFeedbackStatus"].forEach((id) => $(id).addEventListener("change", loadAdminFeedback));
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
  $("answerInput").addEventListener("compositionstart", () => { isAnswerComposing = true; });
  $("answerInput").addEventListener("compositionend", () => { isAnswerComposing = false; });
  $("answerInput").addEventListener("keydown", (event) => {
    if (event.key === "Enter" && (isAnswerComposing || event.isComposing || event.keyCode === 229)) {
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
    if (judgeController) judgeController.abort();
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
      achievementFilter = ["all", "progress", "unlocked"].includes(button.dataset.achievementFilter)
        ? button.dataset.achievementFilter
        : "all";
      renderAchievements();
    });
  });

  saveState();
  updateStats();
  renderWrongBook({ force: true });
  renderAchievements();

  if (window.WYJTools && !toolsInitialized) {
    window.WYJTools.init({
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
      navigate: (path) => pushRoute(path),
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
  if ("serviceWorker" in navigator) {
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
    if (event.persisted && location.pathname === "/changelog") {
      publicReleasePlans = [];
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

  void refreshCloudChangelog();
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
    const assetPrefetcher = createAssetPrefetcher({ doc: document, view: window });
    document.querySelectorAll("#v3Sidebar [data-v3-nav]").forEach((navLink) => {
      const warm = () => {
        if (isTargetSwController()) assetPrefetcher.prefetchRoute(navLink.dataset.v3Nav);
      };
      navLink.addEventListener("pointerenter", warm, { passive: true });
      navLink.addEventListener("focus", warm, { passive: true });
    });
    if (isTargetSwController()) {
      assetPrefetcher.scheduleIdleWarmup(["tools", "changelog"]);
    } else if ("serviceWorker" in navigator) {
      const onSwReadyForWarmup = () => {
        if (!isTargetSwController()) return;
        navigator.serviceWorker.removeEventListener("controllerchange", onSwReadyForWarmup);
        assetPrefetcher.scheduleIdleWarmup(["tools", "changelog"]);
      };
      navigator.serviceWorker.addEventListener("controllerchange", onSwReadyForWarmup);
    }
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
