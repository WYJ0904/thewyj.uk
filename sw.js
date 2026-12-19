const CACHE = "wyj-shell-20261219-aeris-task64-swipe-actions-es-modules";
const RELEASE = "20261219-aeris-task64-swipe-actions";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261219-aeris-task64-swipe-actions",
  "/product-ui.css?release=20261219-aeris-task64-swipe-actions",
  "/design-system.css?release=20261219-aeris-task64-swipe-actions",
  "/public-experience.css?release=20261219-aeris-task64-swipe-actions",
  "/workspace-experience.css?release=20261219-aeris-task64-swipe-actions",
  "/spatial-experience.css?release=20261219-aeris-task64-swipe-actions",
  "/changelog.js?release=20261219-aeris-task64-swipe-actions",
  "/learning-sync.js?release=20261219-aeris-task64-swipe-actions",
  "/app.js?release=20261219-aeris-task64-swipe-actions",
  "/js/core/api.js?release=20261219-aeris-task64-swipe-actions",
  "/js/core/changelog.js?release=20261219-aeris-task64-swipe-actions",
  "/js/core/capabilities.js?release=20261219-aeris-task64-swipe-actions",
  "/js/core/config.js?release=20261219-aeris-task64-swipe-actions",
  "/js/core/router.js?release=20261219-aeris-task64-swipe-actions",
  "/js/core/session.js?release=20261219-aeris-task64-swipe-actions",
  "/js/core/storage.js?release=20261219-aeris-task64-swipe-actions",
  "/js/core/ui.js?release=20261219-aeris-task64-swipe-actions",
  "/js/core/design-system.js?release=20261219-aeris-task64-swipe-actions",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task64-swipe-actions",
  "/js/core/download.js?release=20261219-aeris-task64-swipe-actions",
  "/js/core/perf.js?release=20261219-aeris-task64-swipe-actions",
  "/js/core/motion.js?release=20261219-aeris-task64-swipe-actions",
  "/js/core/keyed-list.js?release=20261219-aeris-task64-swipe-actions",
  "/js/core/public-experience.js?release=20261219-aeris-task64-swipe-actions",
  "/favicon.ico?release=20261219-aeris-task64-swipe-actions",
  "/assets/brand/favicon-32.png?release=20261219-aeris-task64-swipe-actions",
  "/assets/brand/apple-touch-icon.png?release=20261219-aeris-task64-swipe-actions",
  "/assets/brand/aeris-maskable-512.png?release=20261219-aeris-task64-swipe-actions",
  "/assets/brand/aeris-lockup.png?release=20261219-aeris-task64-swipe-actions",
  "/icon-192.png?release=20261219-aeris-task64-swipe-actions",
  "/icon-512.png?release=20261219-aeris-task64-swipe-actions",
  "/js/finance/app.js?release=20261219-aeris-task64-swipe-actions",
  "/js/finance/candidates.js?release=20261219-aeris-task64-swipe-actions",
  "/js/finance/disclosure.js?release=20261219-aeris-task64-swipe-actions",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task64-swipe-actions",
  "/js/transfer/app.js?release=20261219-aeris-task64-swipe-actions",
  "/js/transfer/updates.js?release=20261219-aeris-task64-swipe-actions",
  "/js/language/achievements.js?release=20261219-aeris-task64-swipe-actions",
  "/js/language/history.js?release=20261219-aeris-task64-swipe-actions",
  "/js/language/pdf.js?release=20261219-aeris-task64-swipe-actions",
  "/js/language/mastery.js?release=20261219-aeris-task64-swipe-actions",
  "/js/language/mastery-state.js?release=20261219-aeris-task64-swipe-actions",
  "/js/language/mastery-journal.js?release=20261219-aeris-task64-swipe-actions",
  "/js/language/quiz.js?release=20261219-aeris-task64-swipe-actions",
  "/js/language/speech.js?release=20261219-aeris-task64-swipe-actions",
  "/js/language/speech-rate.js?release=20261219-aeris-task64-swipe-actions",
  "/js/language/sync-adapter.js?release=20261219-aeris-task64-swipe-actions",
  "/js/language/wrong-book.js?release=20261219-aeris-task64-swipe-actions",
  "/js/membership/account.js?release=20261219-aeris-task64-swipe-actions",
  "/js/membership/plans.js?release=20261219-aeris-task64-swipe-actions",
  "/js/membership/recharge.js?release=20261219-aeris-task64-swipe-actions",
  "/js/admin/formatters.js?release=20261219-aeris-task64-swipe-actions",
  "/tools.js?release=20261219-aeris-task64-swipe-actions",
  "/js/tools/catalog.js?release=20261219-aeris-task64-swipe-actions",
  "/js/tools/file.js?release=20261219-aeris-task64-swipe-actions",
  "/js/tools/image.js?release=20261219-aeris-task64-swipe-actions",
  "/js/tools/random.js?release=20261219-aeris-task64-swipe-actions",
  "/js/tools/runner.js?release=20261219-aeris-task64-swipe-actions",
  "/js/tools/temporary.js?release=20261219-aeris-task64-swipe-actions",
  "/js/tools/text.js?release=20261219-aeris-task64-swipe-actions",
  "/workflows.js?release=20261219-aeris-task64-swipe-actions",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261219-aeris-task64-swipe-actions",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261219-aeris-task64-swipe-actions", "/js/core/feature-console.js?release=20261219-aeris-task64-swipe-actions");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261219-aeris-task64-swipe-actions");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261219-aeris-task64-swipe-actions");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261219-aeris-task64-swipe-actions", "/js/core/home-widget-data.js?release=20261219-aeris-task64-swipe-actions");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261219-aeris-task64-swipe-actions");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261219-aeris-task64-swipe-actions", "/js/core/parked-rows.js?release=20261219-aeris-task64-swipe-actions", "/js/core/dashboard.js?release=20261219-aeris-task64-swipe-actions", "/js/finance/format.js?release=20261219-aeris-task64-swipe-actions", "/js/tools/digest-worker.js?release=20261219-aeris-task64-swipe-actions");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261219-aeris-task64-swipe-actions",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task64-swipe-actions",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261219-aeris-task64-swipe-actions"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261219-aeris-task64-swipe-actions", "/js/account/policy-page.js?release=20261219-aeris-task64-swipe-actions", "/js/account/policy-version.js?release=20261219-aeris-task64-swipe-actions", "/js/account/password-policy.js?release=20261219-aeris-task64-swipe-actions", "/js/account/password-fields.js?release=20261219-aeris-task64-swipe-actions"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261219-aeris-task64-swipe-actions", "/js/core/home-floating.js?release=20261219-aeris-task64-swipe-actions"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261219-aeris-task64-swipe-actions",
  "/js/tools/room-client.js?release=20261219-aeris-task64-swipe-actions",
  "/js/tools/room-crypto.js?release=20261219-aeris-task64-swipe-actions",
  "/js/tools/room-media.js?release=20261219-aeris-task64-swipe-actions",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task64-swipe-actions",
  "/js/tools/room.js?release=20261219-aeris-task64-swipe-actions",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261219-aeris-task64-swipe-actions",
  "/js/language/study-planner-view.js?release=20261219-aeris-task64-swipe-actions",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261219-aeris-task64-swipe-actions",
  "/share-entry.js?release=20261219-aeris-task64-swipe-actions",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261219-aeris-task64-swipe-actions"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261219-aeris-task64-swipe-actions",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task64-swipe-actions",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261219-aeris-task64-swipe-actions",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task64-swipe-actions",
  "/js/core/locale.js?release=20261219-aeris-task64-swipe-actions",
  "/js/core/messages.js?release=20261219-aeris-task64-swipe-actions",
  "/js/core/language-preference.js?release=20261219-aeris-task64-swipe-actions",
  "/js/core/i18n.js?release=20261219-aeris-task64-swipe-actions",
];
const TASK54_SHELL = [
  "/js/account/backup-envelope.js?release=20261219-aeris-task64-swipe-actions",
  "/js/account/security-copy.js?release=20261219-aeris-task64-swipe-actions",
  "/js/account/site-messages.js?release=20261219-aeris-task64-swipe-actions",
  "/js/admin/console.js?release=20261219-aeris-task64-swipe-actions",
  "/js/core/html.js?release=20261219-aeris-task64-swipe-actions",
  "/js/core/messages/features.js?release=20261219-aeris-task64-swipe-actions",
  "/js/core/messages/operations.js?release=20261219-aeris-task64-swipe-actions",
  "/js/core/messages/services.js?release=20261219-aeris-task64-swipe-actions",
  "/js/core/messages/workspace.js?release=20261219-aeris-task64-swipe-actions",
  "/js/core/offline-recovery.js?release=20261219-aeris-task64-swipe-actions",
  "/js/core/product-updates.js?release=20261219-aeris-task64-swipe-actions",
  "/js/core/public-trial.js?release=20261219-aeris-task64-swipe-actions",
  "/js/finance/ledger-model.js?release=20261219-aeris-task64-swipe-actions",
  "/js/language/practice.js?release=20261219-aeris-task64-swipe-actions",
  "/js/language/review.js?release=20261219-aeris-task64-swipe-actions",
  "/js/language/session-storage.js?release=20261219-aeris-task64-swipe-actions",
  "/js/language/study-dashboard.js?release=20261219-aeris-task64-swipe-actions",
  "/js/language/sync-controller.js?release=20261219-aeris-task64-swipe-actions",
  "/js/membership/checkout.js?release=20261219-aeris-task64-swipe-actions",
  "/js/tools/file-image-view.js?release=20261219-aeris-task64-swipe-actions",
  "/js/tools/random-view.js?release=20261219-aeris-task64-swipe-actions",
  "/js/tools/text-view.js?release=20261219-aeris-task64-swipe-actions",
  "/js/tools/workflow-edges.js?release=20261219-aeris-task64-swipe-actions",
  "/js/tools/workflow-io.js?release=20261219-aeris-task64-swipe-actions",
  "/js/tools/workflow-runner.js?release=20261219-aeris-task64-swipe-actions",
  "/js/transfer/queue.js?release=20261219-aeris-task64-swipe-actions",
];
const TASK57_SHELL = [
  "/js/core/entry-guard.js?release=20261219-aeris-task64-swipe-actions",
  "/assets/knowledge.css?release=20261219-aeris-task64-swipe-actions",
  "/assets/curriculum.css?release=20261219-aeris-task64-swipe-actions",
  "/assets/profile.css?release=20261219-aeris-task64-swipe-actions",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL, ...TASK54_SHELL, ...TASK57_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "498d3288134a125b6cd2a77c8c5fd6e63d89adb08a9257e66af3b8b6958ff337",
  "/index.html": "498d3288134a125b6cd2a77c8c5fd6e63d89adb08a9257e66af3b8b6958ff337",
  "/styles.css?release=20261219-aeris-task64-swipe-actions": "cb4dad7abefb9fbf6af98fd4777b810d191c4bb34cea4fda0b5e8378838e217e",
  "/product-ui.css?release=20261219-aeris-task64-swipe-actions": "a624e74648563962cbbd88489e69c5b29f535eeb519e464440dd399d4a50148e",
  "/design-system.css?release=20261219-aeris-task64-swipe-actions": "a9fd3c982b960bcd1d3f773237e45c4a240ead20abf3375e2449c7c73cac6822",
  "/public-experience.css?release=20261219-aeris-task64-swipe-actions": "2535d483b0be92884dd4b8f590d5a6f3edc0b2796da24337b123c64be595b77c",
  "/workspace-experience.css?release=20261219-aeris-task64-swipe-actions": "d4b8991857ec03941b2939934891f00ae5127541e29fd6e45553f3006e043f71",
  "/spatial-experience.css?release=20261219-aeris-task64-swipe-actions": "58a8c0c0dc1a823db654f3f7b6b885b2a75e5032411ed51b779f7bb3b12927f4",
  "/changelog.js?release=20261219-aeris-task64-swipe-actions": "e998d5b76eb8607b80846a7cd7675179d25cf58798a08766818c4b7aa8f6a1bf",
  "/learning-sync.js?release=20261219-aeris-task64-swipe-actions": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261219-aeris-task64-swipe-actions": "27cc689387021eb71e34ae9ae5e78f9b785bccabcc7633b9c72f220be038cd09",
  "/js/core/api.js?release=20261219-aeris-task64-swipe-actions": "46fec592b2e6d7aad245d04010fb0bc8d39b2fc36bfa3060ccb9b2ecbaccefdd",
  "/js/core/changelog.js?release=20261219-aeris-task64-swipe-actions": "5eb3bcc7223b3b12faa8c6269b92f12bcbda4ccde6c89bb461c390db9625eeaf",
  "/js/core/capabilities.js?release=20261219-aeris-task64-swipe-actions": "1ae15a321a191aea9dca8aea80ee1e42fcaa490fe679a49e06d743aa319df938",
  "/js/core/config.js?release=20261219-aeris-task64-swipe-actions": "5792468d03183f4d336c33067d70fc901ebfce34ca303709a6f3d0bac674e4ed",
  "/js/core/router.js?release=20261219-aeris-task64-swipe-actions": "706e76374c3253686669233aba056caf3052bd44a37f0250e67ae87e3f968bbb",
  "/js/core/session.js?release=20261219-aeris-task64-swipe-actions": "25d42aeed532caf6f3a45211060dd5f250befed2eaa47c0ee1543fab7c4ba15c",
  "/js/core/storage.js?release=20261219-aeris-task64-swipe-actions": "b3ed2de3ad4a3ead2d407edfd0ac490fe94f93db9f5738627fb690473b8d02a3",
  "/js/core/ui.js?release=20261219-aeris-task64-swipe-actions": "d02d278c81d7e32646aeb2306d948b9ffb58f9de4e55c70306a0c65b13d03420",
  "/js/core/design-system.js?release=20261219-aeris-task64-swipe-actions": "e226fbeb63aacf05b5b4cd81e95fbea9655b3a1f031f58e4e2153666a2764538",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task64-swipe-actions": "b929ecf728871008499674c343452713df55f60404203d9795c291a39cd1bb1e",
  "/js/core/download.js?release=20261219-aeris-task64-swipe-actions": "c4e68a8ffe028283f8d8c8c5416ecb7691e66d981adbe051ccd3d166d56a4bd3",
  "/js/core/perf.js?release=20261219-aeris-task64-swipe-actions": "f78f279c8f3f1ff020877bcc3843c03e72cc0457f54e17dac35cc8b1b82e4168",
  "/js/core/motion.js?release=20261219-aeris-task64-swipe-actions": "b7abfdff118850a509789e8ef17bd637b4badf39640c78e3feb60c20afba4981",
  "/js/core/keyed-list.js?release=20261219-aeris-task64-swipe-actions": "2c32d4be34c939b3e6540e7ff40e19f783bbca66342761dc3f69bf026201de3c",
  "/js/core/public-experience.js?release=20261219-aeris-task64-swipe-actions": "911e14d6566f0a29c18223697d5d442c9dcdbbf5f8db73c29bb96706bd5e2743",
  "/js/finance/app.js?release=20261219-aeris-task64-swipe-actions": "5e91952f0862a955f97e76c34fa6bd2256976a2726e312770177797e7acbdddb",
  "/js/finance/candidates.js?release=20261219-aeris-task64-swipe-actions": "b2b1f4a37db347246836e98392d70729ddd0924fabf1e685f783ab9aa1c7a51d",
  "/js/finance/disclosure.js?release=20261219-aeris-task64-swipe-actions": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task64-swipe-actions": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261219-aeris-task64-swipe-actions": "4f1bf6f731c5fa8f04a46f532348f0b281b7c71e6c6a88d7d7900ea5414b6725",
  "/js/transfer/updates.js?release=20261219-aeris-task64-swipe-actions": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261219-aeris-task64-swipe-actions": "974916052c1e9ba99b9a188b4bdee12154617477fd6ac1d13a2a7d90c3ca5995",
  "/js/language/history.js?release=20261219-aeris-task64-swipe-actions": "5864190cf6864a4dbee8926fe39cda78d629f03c11d3f2d4c05db9f4f15a0929",
  "/js/language/pdf.js?release=20261219-aeris-task64-swipe-actions": "178991df62133183462545cb0e878a20bd7d8e6e7857572d5534100f03dc4ec9",
  "/js/language/mastery.js?release=20261219-aeris-task64-swipe-actions": "131377abc5cb2813c8efbf21f65e579ec9d1cbcc822993024369f9fd93297797",
  "/js/language/mastery-state.js?release=20261219-aeris-task64-swipe-actions": "1e679b0f185b50dede80a1bc8b96cfa42a70ee46c2f2a450fa3a24dae6d50386",
  "/js/language/mastery-journal.js?release=20261219-aeris-task64-swipe-actions": "fac76484aef63785e45de48e58278ab4a457f4ba98c593316862ce8aa0aef3a4",
  "/js/language/quiz.js?release=20261219-aeris-task64-swipe-actions": "f954a9b5c374c48c84848e16b92e14ec04f4dc6a6f6bb95c6de458fef5777284",
  "/js/language/speech.js?release=20261219-aeris-task64-swipe-actions": "a38cfd2191a8c77c752f7d50fb97c263dcb49b6d19f59e51df09c1a42815ab6c",
  "/js/language/speech-rate.js?release=20261219-aeris-task64-swipe-actions": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261219-aeris-task64-swipe-actions": "e5cf31b3b2b4568fb724bb347f942b9204511d30cd06c3c732dd3bcffc703087",
  "/js/language/wrong-book.js?release=20261219-aeris-task64-swipe-actions": "05f62c7709ba3f86768d9af46b4d2fba3d2795fdd27bab64d970da7c9a980e90",
  "/js/membership/account.js?release=20261219-aeris-task64-swipe-actions": "bb736ba02df68be50498afbe16c89c8c6e54862f3d1b3ee9c6945e5eee8f8fed",
  "/js/membership/plans.js?release=20261219-aeris-task64-swipe-actions": "bf50a3d748dda799696e7f6cef2021edd0e8c7054898c8984374aac7805d6c62",
  "/js/membership/recharge.js?release=20261219-aeris-task64-swipe-actions": "df2418e4fe33dd82980a1fa64c90fcdc9a0b2c3716831d19265cf3b0cfe9f17a",
  "/js/admin/formatters.js?release=20261219-aeris-task64-swipe-actions": "64edac9f7baf4cdc69fbef416ab7c8e454d1263a2bb5770a51cfc4ed85e6e917",
  "/tools.js?release=20261219-aeris-task64-swipe-actions": "418f223b71f4b8123d81872d5afc386ed6e88713716e7414aceb79484ab6c553",
  "/js/tools/catalog.js?release=20261219-aeris-task64-swipe-actions": "a6a22853f31351320b6269f3920a0dacecf609ef5ec537925ce60247662fcb27",
  "/js/tools/file.js?release=20261219-aeris-task64-swipe-actions": "babda855267b687dbec15086f3eb0791af7b9f8e0996f962aec07b36ab8287b0",
  "/js/tools/image.js?release=20261219-aeris-task64-swipe-actions": "99662887b67502444064b574b596da7d09a95d743aea5d49ab77507d1603874a",
  "/js/tools/random.js?release=20261219-aeris-task64-swipe-actions": "85505de21c94883451c3910c3fecc4526252fc1bf57c3d7ca3387181d2df270c",
  "/js/tools/runner.js?release=20261219-aeris-task64-swipe-actions": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261219-aeris-task64-swipe-actions": "ddf4b5a657bb019816031ee1e750e7a0b52b12646e4879ef41fcd515d80ad1a0",
  "/js/tools/text.js?release=20261219-aeris-task64-swipe-actions": "26174d8afbc0ac9c57d8c0e01ffaa3c5b3ed064cf9aa4fff95b23c9ba9093635",
  "/workflows.js?release=20261219-aeris-task64-swipe-actions": "05e05ce1cb59b4b642682b73b64991f557b076a44ed304decc01da7b9c5944b0",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261219-aeris-task64-swipe-actions": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261219-aeris-task64-swipe-actions": "780768611528d2aadd2f6e2eb9e9e76fd5a801a0faf573e8638ced0c87ab623f",
  "/js/core/feature-console.js?release=20261219-aeris-task64-swipe-actions": "1e42b654673718d1888998468a0ff7ce96ecfdf4342d87faec4457959a2cfba9",
  "/js/core/startup.js?release=20261219-aeris-task64-swipe-actions": "c0914e840a7a06ba63ab4cf345847cca484e41a22cc0453c6d3d642b49263c9e",
  "/js/core/home-widget-layout.js?release=20261219-aeris-task64-swipe-actions": "3dfa8178f1872656dec4aa4eca62d12db8eb92f2f76186d2a74e8ab209885568",
  "/js/core/home-widgets.js?release=20261219-aeris-task64-swipe-actions": "b4a587a04c89bcc7c5bab4472666f2c714ec08c9eef24b9e92c28d84efbc4c2c",
  "/js/core/home-widget-data.js?release=20261219-aeris-task64-swipe-actions": "bb9c59188077f73d2e0bdcf748d5db89f69bae7de96761f1ced819b62fd225b5",
  "/js/transfer/upload-part.js?release=20261219-aeris-task64-swipe-actions": "a72d0e4896cd7f5bff1733f3ebb66d2fc6dc87f478c5196b8a1cb5f531c5850c",
  "/js/core/lazy-controller.js?release=20261219-aeris-task64-swipe-actions": "05e1e819793b8230383baf3e10cc21ea3a777f94845389f411500fbfdf1695fd",
  "/js/core/parked-rows.js?release=20261219-aeris-task64-swipe-actions": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261219-aeris-task64-swipe-actions": "c8c606a5ca6a0265dc92f854d471e75b7a3ca145c28b6a2d8eaf329802917a98",
  "/js/finance/format.js?release=20261219-aeris-task64-swipe-actions": "89de01d404ffc82f0e50ea8788a4c6be1482cbdda74681c928cdb96c0a2983b8",
  "/js/tools/digest-worker.js?release=20261219-aeris-task64-swipe-actions": "0cc84afecf3b0cb40cbe46f7e8834e1a3e0976f1c4ff47557f1db935afd94194",
  "/js/language/wrong-review.js?release=20261219-aeris-task64-swipe-actions": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task64-swipe-actions": "f97739eaa6cecddfcbbfaf70a4b65dad3b64a40328d96d794a27e48514b3c2fb",
  "/js/finance/money.js?release=20261219-aeris-task64-swipe-actions": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261219-aeris-task64-swipe-actions": "d470c8a7313831bf24e8bd6cdc98ee1c45b9628c8b9a0b8b5e8bd058781a15fb",
  "/js/account/policy-page.js?release=20261219-aeris-task64-swipe-actions": "36b8a0648046ddc68e5e45e95a96344140ac11460cd769c14c40720a111a85b5",
  "/js/account/policy-version.js?release=20261219-aeris-task64-swipe-actions": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261219-aeris-task64-swipe-actions": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261219-aeris-task64-swipe-actions": "fa6237944f16efce9b3eeb0c190d7928ede84af0a0ba64176dea0515aadc8d45",
  "/js/core/home-preferences.js?release=20261219-aeris-task64-swipe-actions": "5ab8eb9a71e155daa73a4f66c3934a942dfc91983ff9a3aab1ed86e4656a3e6f",
  "/js/core/home-floating.js?release=20261219-aeris-task64-swipe-actions": "796cfd345e501124558ec4bce2d1d5b0e32353ff5098afae5c4b3a92448a1f6b",
  "/js/tools/room-store.js?release=20261219-aeris-task64-swipe-actions": "54a786725ba1559efa93f1256f62107e410df34db477593368e782aecf4e645a",
  "/js/tools/room-client.js?release=20261219-aeris-task64-swipe-actions": "560d0d942ea593128ba6af0fde4a1f87895984042d0423db91c0d6d269d4ac46",
  "/js/tools/room-crypto.js?release=20261219-aeris-task64-swipe-actions": "4a4b3c8a6a93f026b18bf133c87f85e1135884d8232e226b7fa90d7f80146858",
  "/js/tools/room-media.js?release=20261219-aeris-task64-swipe-actions": "f2a50d2d4d25f497dc9f43171dd4a03d264a17eeb9877de40562bafbdb45efb2",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task64-swipe-actions": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261219-aeris-task64-swipe-actions": "99951da6080ca2f390b2ac8633a6ed3e8b5710fdb064a828a6f4a84cdf3f65d8",
  "/js/language/study-plan.js?release=20261219-aeris-task64-swipe-actions": "615fece96e206256b5a99267405135895c2e4d605c80ef336aac159f98536202",
  "/js/language/study-planner-view.js?release=20261219-aeris-task64-swipe-actions": "0b0c6cbd331eb1f65ee596d6debb889e24cce15edf1128441c63f0fbbe0d0b6e",
  "/js/tools/share-viewer.js?release=20261219-aeris-task64-swipe-actions": "0ce1861df7ff1fce1386d4d0d2ba764dc5a2185a69cdb9d5bb09c52334a3ede7",
  "/share-entry.js?release=20261219-aeris-task64-swipe-actions": "652ec3be04b09915ac8f81feef8f6cc1e131183d2fd8225f41c3f524d655c132",
  "/js/language/pk.js?release=20261219-aeris-task64-swipe-actions": "47a1e063521af7bcde9d79176f45e17667f83203b14447070e06917152f145fa",
  "/js/tools/workflow-rule.js?release=20261219-aeris-task64-swipe-actions": "0b90a6ddb9ac9800a1291a24e9d6569a5f6c6d181739fc45311a38e7cfe0136f",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task64-swipe-actions": "c9f8dba7fd6188437051ab2654df67f2931ca55652cd79e04d0300ce2fb422f2",
  "/js/account/event-copy.js?release=20261219-aeris-task64-swipe-actions": "ca11c595ed6cbb627a53ca59f46a7a8ad4fcaf1272eb777fb235915f5e27c2f7",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task64-swipe-actions": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261219-aeris-task64-swipe-actions": "04acf6668035557d9071b6392af6f46ee1760d3e2d72aeb72744ffc00c868ab3",
  "/js/core/messages.js?release=20261219-aeris-task64-swipe-actions": "f73ef36e4e0ba1e41bb849518f595ff51e94e189ede7aa51369fc82d86544ce7",
  "/js/core/language-preference.js?release=20261219-aeris-task64-swipe-actions": "04bbfb3ed42265f37ad34e7c99033598467ceb001d4ba29ed1772c5e6ac27d73",
  "/js/core/i18n.js?release=20261219-aeris-task64-swipe-actions": "1fa9e9eee22dd060aff94272be7502114f7ec87b199d766df709f9d9cae04869",
  "/js/account/backup-envelope.js?release=20261219-aeris-task64-swipe-actions": "38473f728363a3ba6396a975ba351718319dc4d983c393171ad6a129eaf6ec07",
  "/js/account/security-copy.js?release=20261219-aeris-task64-swipe-actions": "b21159f1b73ad34bf70908063605d9ab3924d9e5a4905a6d4386d6e5dc4e48d4",
  "/js/account/site-messages.js?release=20261219-aeris-task64-swipe-actions": "3fc2302927dbb900fb60e9f6d2ba1b8ffeb1c06775dacae2af3e5d772c206045",
  "/js/admin/console.js?release=20261219-aeris-task64-swipe-actions": "96fd6895bef05d0de2304434396c594aedb602ea7cffbcbed9c5c8796c5f59ee",
  "/js/core/html.js?release=20261219-aeris-task64-swipe-actions": "2e58d0cc769cae7239a37731fe7bae080503b4fb7df170d97cf2704f46c60944",
  "/js/core/messages/features.js?release=20261219-aeris-task64-swipe-actions": "809fbd110a91f55c7fe8be23eb02fca1ed63636b715141202d5f37c89c56d619",
  "/js/core/messages/operations.js?release=20261219-aeris-task64-swipe-actions": "bc288856ca026909514553476d07c364eed08069662d575aa03b0308426694b6",
  "/js/core/messages/services.js?release=20261219-aeris-task64-swipe-actions": "5e0fce1b47c9bb2fc13e22113b3dc1708b85e81168cdf51aca1485ad7ff31025",
  "/js/core/messages/workspace.js?release=20261219-aeris-task64-swipe-actions": "e0f7ae85a9a984f506a5b85eee0c6ed96de0eb3d45f5b281aa2a62697c0da597",
  "/js/core/offline-recovery.js?release=20261219-aeris-task64-swipe-actions": "2a29dfe1f7bd0c61e610083ebe89d4c2380017e0f34d1cb5b55be7806d08b4cc",
  "/js/core/product-updates.js?release=20261219-aeris-task64-swipe-actions": "bfb3f56414655679c3c58b25a16e7ada52f1b67489ae7be0cb79747641543d2b",
  "/js/core/public-trial.js?release=20261219-aeris-task64-swipe-actions": "8f17e2fedd32bb4811f99374de672f21220fae6424334b6354a7fc14c194f0e6",
  "/js/finance/ledger-model.js?release=20261219-aeris-task64-swipe-actions": "1f07eedabeca965ec6f23f7d07c7bded3561aabc8a50092fc7ef002a8f1e2ab2",
  "/js/language/practice.js?release=20261219-aeris-task64-swipe-actions": "ec40d9e0ae2873a5bef9ac6b4d583baf666fde891b0f9c80f562e04b05e3eadd",
  "/js/language/review.js?release=20261219-aeris-task64-swipe-actions": "ac3756a6038fe2c5278ae685ccc8e34aa188c8f48dca91565dd81d3efa987e03",
  "/js/language/session-storage.js?release=20261219-aeris-task64-swipe-actions": "9bf48f564a314d80a8c03d9f0ef2362f689354843530489248cae157084110c8",
  "/js/language/study-dashboard.js?release=20261219-aeris-task64-swipe-actions": "be1ae4bd8bf33ac19c692fc1399abcf93d723942e071795f4bc034958f51bb35",
  "/js/language/sync-controller.js?release=20261219-aeris-task64-swipe-actions": "9b223ef95cbf4dcc895d76749de10a63c9799dc31c5b0f8cf0ac2fa9cdb3851c",
  "/js/membership/checkout.js?release=20261219-aeris-task64-swipe-actions": "be2ec3a4d9c2279ead207f25f43363955a6b628d960e66eb40ebbd3e373e8553",
  "/js/tools/file-image-view.js?release=20261219-aeris-task64-swipe-actions": "396d5b84c2f8a36c31c103c81f370e91bc464e92f8f5638c1aeecd8b219e40e4",
  "/js/tools/random-view.js?release=20261219-aeris-task64-swipe-actions": "d7a3aba86ceb914b2a159c544ee77c42a75ac0d919a4811a58234e9f828c846f",
  "/js/tools/text-view.js?release=20261219-aeris-task64-swipe-actions": "071c90834ebff814ee4b7976fbf9a55fbefcef4d6c55138ef6a319abe5e3fc65",
  "/js/tools/workflow-edges.js?release=20261219-aeris-task64-swipe-actions": "73ce3410cb61fb2ddc09f252eff3d346c798ecdf8279d1c83cc2df5c4e91b748",
  "/js/tools/workflow-io.js?release=20261219-aeris-task64-swipe-actions": "811188f24f3f38f4d2b4eecb0f23a1cc503e9ad58ff6b78ad2a94ce3f12d0d3c",
  "/js/tools/workflow-runner.js?release=20261219-aeris-task64-swipe-actions": "abe42a6a0b12d872a8568c5904db86f7981b109bbba13f655665d37ed594aa45",
  "/js/transfer/queue.js?release=20261219-aeris-task64-swipe-actions": "806ad0e094c879242b7b4be97f598c39d5021e516e8b2b9712c8f5e8da96c5ca",
  "/js/core/entry-guard.js?release=20261219-aeris-task64-swipe-actions": "c7b18569fbbbd0ef79ce1fc90671ff36eadc0c82daf6a8c24b6c78935a26fc17",
  "/assets/knowledge.css?release=20261219-aeris-task64-swipe-actions": "7215540826736af0699450ebde1641a5a97c9c24a6e4b4046afc60bbe7a58ec7",
  "/assets/curriculum.css?release=20261219-aeris-task64-swipe-actions": "6c1311a82a9d6bcd95eb388d855ed63777b057e18ccfda58d94378a975952285",
  "/assets/profile.css?release=20261219-aeris-task64-swipe-actions": "832612419e4af339c82b60637f2c9db88fefdd3e36ba762f00c3a951ed122740"
});
const PUBLICATION_HASH = "49ed3b0e99b609e562f98248e4f4822f6f2bf8e185ea6658307958c8ad138922";
const PUBLICATION_CACHE = `${CACHE}-task26-${PUBLICATION_HASH.slice(0, 16)}`;
const PUBLICATION_MARKER = "/__aeris/task26-publication";

async function matchesPublicationAsset(asset, response) {
  const expected = TASK26_INTEGRITY[asset];
  if (!expected) return true;
  const text = (await response.clone().text()).replace(/\r\n?/g, "\n");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, "0")).join("") === expected;
}

// This runs only if even the cached document is unavailable. A worker
// cannot read the account's localStorage, so use the device preferences.
function offlineNavigation() {
  const languages = self.navigator?.languages || [self.navigator?.language];
  const tag = languages.find(value => /^(zh|ja|en)(-|$)/i.test(value));
  const language = tag ? tag.slice(0,2).toLowerCase() : 'zh';
  const message = {
    zh:'网络暂时不可用，请联网后刷新。',
    en:'You’re offline. Reconnect and refresh this page.',
    ja:'ネットワークに接続してから、このページを再読み込みしてください。',
  }[language];
  return new Response(message, {status:503,headers:{
    'Content-Type':'text/plain; charset=utf-8',
    'Content-Language': language==='zh'?'zh-CN':language,
  }});
}

async function publicationCache() {
  if (!(await caches.keys()).includes(PUBLICATION_CACHE)) return null;
  const cache = await caches.open(PUBLICATION_CACHE);
  const marker = await cache.match(PUBLICATION_MARKER);
  return marker && await marker.text() === PUBLICATION_HASH ? cache : null;
}

async function publishShell(staging, cache) {
  const requests = await staging.keys();
  // Publish HTML last, after its complete static import graph is stored.
  for (const request of requests.filter(r => !['/', '/index.html'].includes(new URL(r.url).pathname)))
    await cache.put(request, await staging.match(request));
  for (const request of requests.filter(r => ['/', '/index.html'].includes(new URL(r.url).pathname)))
    await cache.put(request, await staging.match(request));
}

async function fetchWithDeadline(input, timeoutMs, options = {}, consume = response => response) {
  if (typeof AbortController === "undefined") return consume(await fetch(input, options));
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await consume(await fetch(input, { ...options, signal: controller.signal }));
  } finally {
    clearTimeout(timeout);
  }
}

async function cacheAssetSafely(cache, asset) {
  try {
    const response = await fetchWithDeadline(asset, ASSET_TIMEOUT_MS);
    if (response.ok) await cache.put(asset, response);
  } catch (_) {
    // Only optional brand artwork may fail without rejecting the complete core shell.
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const workerURL = self.location?.href ? new URL(self.location.href, self.location.origin) : null;
      const workerRelease = workerURL && (workerURL.searchParams.get('release') || workerURL.searchParams.get('v'));
      if (workerRelease && workerRelease !== RELEASE) throw new Error('Release changed during installation');
      // A previous worker can finish asynchronous requests after activation.
      // Its legacy CACHE writes must never reach this immutable publication.
      if (await publicationCache()) { await self.skipWaiting(); return; }
      const stagingName = PUBLICATION_CACHE + '-installing';
      const staging = await caches.open(stagingName);
      let createdPublication = false, createdCompatibility = false;
      try {
        let next = 0;
        const results = await Promise.allSettled(Array.from(
          { length: Math.min(INSTALL_CONCURRENCY, INSTALL_SHELL.length) }, async () => {
            while (next < INSTALL_SHELL.length) {
              const asset = INSTALL_SHELL[next++];
              // Keep the deadline active until the response body is cached too.
              await fetchWithDeadline(asset, ASSET_TIMEOUT_MS, { cache: 'no-store' }, async response => {
                if (!response.ok) throw new Error('Incomplete release asset: ' + asset);
                if (asset === '/index.html' && !await htmlMatchesRelease(response)) throw new Error('Release changed during installation');
                if (!await matchesPublicationAsset(asset, response)) throw new Error('Publication integrity mismatch: ' + asset);
                await staging.put(asset, response);
              });
            }
          }));
        if (results.some(result => result.status === 'rejected')) throw new Error('Release shell is incomplete');
        await Promise.allSettled(OPTIONAL_BRAND_ASSETS.map(asset => cacheAssetSafely(staging, asset)));
        // Never rewrite an existing legacy release. A fresh profile gets a
        // complete compatibility snapshot, including both Task26 imports, so
        // a legacy-worker rollback cannot strand a half-populated graph.
        const previous = self.registration?.active;
        const previousURL = previous?.scriptURL ? new URL(previous.scriptURL, self.location.origin) : null;
        const previousRelease = previousURL && (previousURL.searchParams.get('release') || previousURL.searchParams.get('v'));
        const separateLegacyWriter = /^\d{8}-aeris-[a-z0-9-]+$/.test(previousRelease || '') && previousRelease !== RELEASE;
        if ((!previous || separateLegacyWriter) && !(await caches.keys()).includes(CACHE)) {
          createdCompatibility = true;
          await publishShell(staging, await caches.open(CACHE));
        }
        createdPublication = true;
        const cache = await caches.open(PUBLICATION_CACHE);
        await publishShell(staging, cache);
        await cache.put(PUBLICATION_MARKER, new Response(PUBLICATION_HASH));
        await self.skipWaiting();
      } catch (error) {
        if (createdPublication) await caches.delete(PUBLICATION_CACHE);
        if (createdCompatibility) await caches.delete(CACHE);
        throw error;
      } finally { await caches.delete(stagingName); }
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") event.waitUntil(self.skipWaiting());
});

self.addEventListener("sync", (event) => {
  if (event.tag !== "aeris-offline-sync") return;
  event.waitUntil((async () => {
    const clients = await self.clients?.matchAll?.({ type: "window", includeUncontrolled: true });
    for (const client of clients || []) {
      try { client.postMessage({ type: "AERIS_OFFLINE_SYNC_TRIGGER" }); } catch (_) {}
    }
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    // Older open clients may still import their release's lazy modules. Keep
    // exact prior shell bytes; never delete unrelated/user Cache Storage.
    self.clients.claim(),
  );
});

async function htmlMatchesRelease(response) {
  return await shellRelease(response) === RELEASE && await matchesPublicationAsset('/index.html', response);
}

async function shellRelease(response, shared = false) {
  const text = await response.clone().text();
  const source = shared
    ? text.match(/\ssrc=["'](\/share-entry\.js\?[^"']+)["']/)?.[1]
    : text.match(/\ssrc=["'](\/app\.js\?[^"']+)["']/)?.[1];
  if (!source) return null;
  const url = new URL(source.replaceAll('&amp;', '&'), self.location.origin);
  const release = url.searchParams.get('release') || url.searchParams.get('v');
  return /^\d{8}-aeris-[a-z0-9-]+$/.test(release || '') ? release : null;
}

async function matchingAsset(request, url) {
  const version = url.searchParams.get('release') || url.searchParams.get('v');
  const versioned = /^\d{8}-aeris-/.test(version || '');
  // A newly observed document is authoritative for its not-yet-active release,
  // even when a rollback artifact reuses a previously cached release token.
  if (versioned && version !== RELEASE && observedShellReleases.has(version) && /\.(?:m?js|css)$/.test(url.pathname))
    return fetchWithDeadline(request, ASSET_TIMEOUT_MS, { cache: 'no-store' });
  const current = !versioned || version === RELEASE;
  const selected = current ? PUBLICATION_CACHE : `${OWNED_PREFIX}${version}-es-modules`;
  const keys = await caches.keys();
  if (keys.includes(selected)) {
    const cache = current ? await publicationCache() : await caches.open(selected);
    const cached = cache && await cache.match(request);
    if (cached) return cached;
  }
  if (current && INSTALL_SHELL.includes(url.pathname + url.search))
    return new Response('The complete publication is unavailable; reconnect and reload.', { status: 503 });
  if (versioned && version !== RELEASE && /\.(?:m?js|css)$/.test(url.pathname)) {
    // A newer HTML document may be served before its worker activates. Its
    // observed release can use network assets; do not cache an incomplete
    // future shell. Unobserved old cache misses still fail closed.
    return new Response('This release is no longer available; reload the page.', { status: 503 });
  }
  // Runtime requests never mutate a committed static publication. In-flight
  // old/future requests therefore cannot replace its verified source bytes.
  return fetchWithDeadline(request, ASSET_TIMEOUT_MS, { cache: 'no-store' });
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/") || url.pathname === "/u" || url.pathname.startsWith("/u/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const response = await fetchWithDeadline(request, NAVIGATION_TIMEOUT_MS, { cache: 'no-store' });
          if (!response.ok) throw new Error('Navigation unavailable');
          // Pages rewrites these documents per request. Only the original
          // app shell can match /index.html's immutable publication digest.
          const shared = url.pathname === '/transfer' || url.pathname.startsWith('/share/');
          const release = await shellRelease(response, shared);
          if (release) observedShellReleases.add(release);
          if (!shared && release === RELEASE) {
            if (!await htmlMatchesRelease(response)) throw new Error('Stale publication HTML');
          }
          return response;
        } catch (_) {
          const cache = await publicationCache();
          const cached = cache && await cache.match("/index.html");
          // Pages redirects /index.html to /. Navigation cannot consume the
          // cached redirected response; preserve its bytes and headers instead.
          if (cached?.redirected) return new Response(cached.body, {
            status: cached.status, statusText: cached.statusText, headers: cached.headers,
          });
          return cached || offlineNavigation();
        }
      })(),
    );
    return;
  }

  event.respondWith(matchingAsset(request, url));
});
