const CACHE = "wyj-shell-20261219-aeris-task58-workspaces-r3-es-modules";
const RELEASE = "20261219-aeris-task58-workspaces-r3";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261219-aeris-task58-workspaces-r3",
  "/product-ui.css?release=20261219-aeris-task58-workspaces-r3",
  "/design-system.css?release=20261219-aeris-task58-workspaces-r3",
  "/public-experience.css?release=20261219-aeris-task58-workspaces-r3",
  "/workspace-experience.css?release=20261219-aeris-task58-workspaces-r3",
  "/spatial-experience.css?release=20261219-aeris-task58-workspaces-r3",
  "/changelog.js?release=20261219-aeris-task58-workspaces-r3",
  "/learning-sync.js?release=20261219-aeris-task58-workspaces-r3",
  "/app.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/core/api.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/core/changelog.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/core/capabilities.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/core/config.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/core/router.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/core/session.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/core/storage.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/core/ui.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/core/design-system.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/core/download.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/core/perf.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/core/motion.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/core/keyed-list.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/core/public-experience.js?release=20261219-aeris-task58-workspaces-r3",
  "/favicon.ico?release=20261219-aeris-task58-workspaces-r3",
  "/assets/brand/favicon-32.png?release=20261219-aeris-task58-workspaces-r3",
  "/assets/brand/apple-touch-icon.png?release=20261219-aeris-task58-workspaces-r3",
  "/assets/brand/aeris-maskable-512.png?release=20261219-aeris-task58-workspaces-r3",
  "/assets/brand/aeris-lockup.png?release=20261219-aeris-task58-workspaces-r3",
  "/icon-192.png?release=20261219-aeris-task58-workspaces-r3",
  "/icon-512.png?release=20261219-aeris-task58-workspaces-r3",
  "/js/finance/app.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/finance/candidates.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/finance/disclosure.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/transfer/app.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/transfer/updates.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/language/achievements.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/language/history.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/language/pdf.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/language/mastery.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/language/mastery-state.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/language/mastery-journal.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/language/quiz.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/language/speech.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/language/speech-rate.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/language/sync-adapter.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/language/wrong-book.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/membership/account.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/membership/plans.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/membership/recharge.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/admin/formatters.js?release=20261219-aeris-task58-workspaces-r3",
  "/tools.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/tools/catalog.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/tools/file.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/tools/image.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/tools/random.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/tools/runner.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/tools/temporary.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/tools/text.js?release=20261219-aeris-task58-workspaces-r3",
  "/workflows.js?release=20261219-aeris-task58-workspaces-r3",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261219-aeris-task58-workspaces-r3",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261219-aeris-task58-workspaces-r3", "/js/core/feature-console.js?release=20261219-aeris-task58-workspaces-r3");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261219-aeris-task58-workspaces-r3");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261219-aeris-task58-workspaces-r3");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261219-aeris-task58-workspaces-r3", "/js/core/home-widget-data.js?release=20261219-aeris-task58-workspaces-r3");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261219-aeris-task58-workspaces-r3");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261219-aeris-task58-workspaces-r3", "/js/core/parked-rows.js?release=20261219-aeris-task58-workspaces-r3", "/js/core/dashboard.js?release=20261219-aeris-task58-workspaces-r3", "/js/finance/format.js?release=20261219-aeris-task58-workspaces-r3", "/js/tools/digest-worker.js?release=20261219-aeris-task58-workspaces-r3");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task58-workspaces-r3",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261219-aeris-task58-workspaces-r3"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261219-aeris-task58-workspaces-r3", "/js/account/policy-page.js?release=20261219-aeris-task58-workspaces-r3", "/js/account/policy-version.js?release=20261219-aeris-task58-workspaces-r3", "/js/account/password-policy.js?release=20261219-aeris-task58-workspaces-r3", "/js/account/password-fields.js?release=20261219-aeris-task58-workspaces-r3"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261219-aeris-task58-workspaces-r3", "/js/core/home-floating.js?release=20261219-aeris-task58-workspaces-r3"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/tools/room-client.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/tools/room-crypto.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/tools/room-media.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/tools/room.js?release=20261219-aeris-task58-workspaces-r3",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/language/study-planner-view.js?release=20261219-aeris-task58-workspaces-r3",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261219-aeris-task58-workspaces-r3",
  "/share-entry.js?release=20261219-aeris-task58-workspaces-r3",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261219-aeris-task58-workspaces-r3"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task58-workspaces-r3",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/core/locale.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/core/messages.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/core/language-preference.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/core/i18n.js?release=20261219-aeris-task58-workspaces-r3",
];
const TASK54_SHELL = [
  "/js/account/backup-envelope.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/account/security-copy.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/account/site-messages.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/admin/console.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/core/html.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/core/messages/features.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/core/messages/operations.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/core/messages/services.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/core/messages/workspace.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/core/offline-recovery.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/core/product-updates.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/core/public-trial.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/finance/ledger-model.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/language/practice.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/language/review.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/language/session-storage.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/language/study-dashboard.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/language/sync-controller.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/membership/checkout.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/tools/file-image-view.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/tools/random-view.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/tools/text-view.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/tools/workflow-edges.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/tools/workflow-io.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/tools/workflow-runner.js?release=20261219-aeris-task58-workspaces-r3",
  "/js/transfer/queue.js?release=20261219-aeris-task58-workspaces-r3",
];
const TASK57_SHELL = [
  "/js/core/entry-guard.js?release=20261219-aeris-task58-workspaces-r3",
  "/assets/knowledge.css?release=20261219-aeris-task58-workspaces-r3",
  "/assets/curriculum.css?release=20261219-aeris-task58-workspaces-r3",
  "/assets/profile.css?release=20261219-aeris-task58-workspaces-r3",
];
const TASK59_SHELL = ["/js/core/status-capsule.js?release=20261219-aeris-task58-workspaces-r3"];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL, ...TASK54_SHELL, ...TASK57_SHELL, ...TASK59_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "f9469e8fc694486a375574f3dcd58fcf92a04d74250dc295cd6eded1024f304d",
  "/index.html": "f9469e8fc694486a375574f3dcd58fcf92a04d74250dc295cd6eded1024f304d",
  "/styles.css?release=20261219-aeris-task58-workspaces-r3": "cb4dad7abefb9fbf6af98fd4777b810d191c4bb34cea4fda0b5e8378838e217e",
  "/product-ui.css?release=20261219-aeris-task58-workspaces-r3": "ec6f585e03013ea0d3230656ea0b6ffd8dd3204bf5b09d22985d2c7592fe969c",
  "/design-system.css?release=20261219-aeris-task58-workspaces-r3": "63a09682a82a661b11d63ac6ee2c9df08eee2fc1d3ecff41d195fbd7d3255ef8",
  "/public-experience.css?release=20261219-aeris-task58-workspaces-r3": "2535d483b0be92884dd4b8f590d5a6f3edc0b2796da24337b123c64be595b77c",
  "/workspace-experience.css?release=20261219-aeris-task58-workspaces-r3": "352f139a28494b22c933c42722d8c4901a0e489234b22ec3e769aaa7b565ed67",
  "/spatial-experience.css?release=20261219-aeris-task58-workspaces-r3": "2cac32b1f444a83abd91f19807cdf33ac2a08c1909bc7a27ae9cacb671d831e6",
  "/changelog.js?release=20261219-aeris-task58-workspaces-r3": "e998d5b76eb8607b80846a7cd7675179d25cf58798a08766818c4b7aa8f6a1bf",
  "/learning-sync.js?release=20261219-aeris-task58-workspaces-r3": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261219-aeris-task58-workspaces-r3": "7c26c45ea42d157424aee5c89bc00bb8fb893b59d8a95ebc7e44b8235653acff",
  "/js/core/api.js?release=20261219-aeris-task58-workspaces-r3": "2c2fc77d0809a625dcd32e1a77f657a9f34cf6c581852e28cd01e784b3d0e57f",
  "/js/core/changelog.js?release=20261219-aeris-task58-workspaces-r3": "80f27acefbce9249ed33a16e54f2801c3ea082ae7db826954a3c586ece9ce45e",
  "/js/core/capabilities.js?release=20261219-aeris-task58-workspaces-r3": "896b9ee69da26db38e924d63d7d1388d92f7af975ce194041bb9ccabd04558ce",
  "/js/core/config.js?release=20261219-aeris-task58-workspaces-r3": "898bdc1b398cfaf0bb7678a71f8f0edaac2509786a604f31194747f3a3064b49",
  "/js/core/router.js?release=20261219-aeris-task58-workspaces-r3": "706e76374c3253686669233aba056caf3052bd44a37f0250e67ae87e3f968bbb",
  "/js/core/session.js?release=20261219-aeris-task58-workspaces-r3": "ada0eadb80afc230c302ce49aff923417643632ee4abea7116df1ec4c156c08e",
  "/js/core/storage.js?release=20261219-aeris-task58-workspaces-r3": "f1f1aadd1e7aaa601cb1e6a9e0db9183d6c949c1332be46252006f6c9edd11fa",
  "/js/core/ui.js?release=20261219-aeris-task58-workspaces-r3": "57a90cf0ed3816c98ae4ede9f777de76c62b1b24b1c8bf9a88b496ae453ae89d",
  "/js/core/design-system.js?release=20261219-aeris-task58-workspaces-r3": "333b32029d094992e7f2b382ebcbce93a37d130f7f9e591b9817ecc4c16c4b4a",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task58-workspaces-r3": "defd4147563fb44f8e34e4512699daa8cc8a875309b32d13f22f2d16a362c080",
  "/js/core/download.js?release=20261219-aeris-task58-workspaces-r3": "e53bf041de4eb30ced44aac6331d5c853df8245ea76a414b5721476b8bde909f",
  "/js/core/perf.js?release=20261219-aeris-task58-workspaces-r3": "e3803476214182b22ffb15f98bae9e4b210b37eeb41dda13f4277447f864dd29",
  "/js/core/motion.js?release=20261219-aeris-task58-workspaces-r3": "03899cb93640cd875d5da46fe7eaa36cc25480328fe95391a804ed4e60b9a4df",
  "/js/core/keyed-list.js?release=20261219-aeris-task58-workspaces-r3": "24242b19b05a094617dd8dbfa35133d41f8388d323a3f33d067f04a4363817c7",
  "/js/core/public-experience.js?release=20261219-aeris-task58-workspaces-r3": "32464af94c25d48203cc2358b9d358f33882cb9764954846131dd3e66a5a69f0",
  "/js/finance/app.js?release=20261219-aeris-task58-workspaces-r3": "ebc6d270a9f3d62babb4b920f6743aafb76ada312c44152977505fa87a8fcc1a",
  "/js/finance/candidates.js?release=20261219-aeris-task58-workspaces-r3": "d4b85af790143133f08b2868929436b153b68ad32d38eb408af976fa37430711",
  "/js/finance/disclosure.js?release=20261219-aeris-task58-workspaces-r3": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task58-workspaces-r3": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261219-aeris-task58-workspaces-r3": "e8628317d2f09f23374e99c9568ea27fad1f06586cb6627ba6b1fab237e715ec",
  "/js/transfer/updates.js?release=20261219-aeris-task58-workspaces-r3": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261219-aeris-task58-workspaces-r3": "ee14e4992fec7dd296364461107207fd2dfe9cf4638d45b0e096b5ddc2f0e025",
  "/js/language/history.js?release=20261219-aeris-task58-workspaces-r3": "cf279e81ff0b093b11da9389d07b70b559a840abfe885cad09888f37905a8f09",
  "/js/language/pdf.js?release=20261219-aeris-task58-workspaces-r3": "b41c0b1029e98fe87444f4a6c8b0e00db85ff52733f7e1fe7b53f92259a34aa0",
  "/js/language/mastery.js?release=20261219-aeris-task58-workspaces-r3": "343d8e25f5b7890c9b8112fad8dcb48fbf6e0f8f933461cadd1bb77213f46b76",
  "/js/language/mastery-state.js?release=20261219-aeris-task58-workspaces-r3": "4583afa8e24e47c209fa4598282a97afeb78989c5d2cacbfb4c76b82c83dbcd5",
  "/js/language/mastery-journal.js?release=20261219-aeris-task58-workspaces-r3": "e0309132bcd5999648f1a83b2c252d8b93910c51a4fccb2860bf3f41b809be4f",
  "/js/language/quiz.js?release=20261219-aeris-task58-workspaces-r3": "645b2f671d2147b4b4bd2cfbf2aab093d21a9a8470e64dbde283d2dad9a6e095",
  "/js/language/speech.js?release=20261219-aeris-task58-workspaces-r3": "29cf0f3765bb73c7cb3a3d8f21164c54e49bba87bf7dc62ea8120c23de736c99",
  "/js/language/speech-rate.js?release=20261219-aeris-task58-workspaces-r3": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261219-aeris-task58-workspaces-r3": "b254d36c3da51a28999707160ceddcef226e3fc4b19ffe28087d23951de5183d",
  "/js/language/wrong-book.js?release=20261219-aeris-task58-workspaces-r3": "24a72287659a45edbc082a0d48f6a17d86311fc0e0aee52474c41b86d985b8db",
  "/js/membership/account.js?release=20261219-aeris-task58-workspaces-r3": "0e152b01773658882f90e82f28eab1e4145d01e42b65c30eac105eb42f0174e9",
  "/js/membership/plans.js?release=20261219-aeris-task58-workspaces-r3": "834349c26eb891981f0f1145a93e9dddd7b84e9b9c39e0e5cda528c222862c2c",
  "/js/membership/recharge.js?release=20261219-aeris-task58-workspaces-r3": "cb676ca72e4a6bd8645022feac29b8fc2556fcd10bdbe2592f7674d893b166d4",
  "/js/admin/formatters.js?release=20261219-aeris-task58-workspaces-r3": "c4657c43c31b8b287cccddec0459c78a4714f56f0645e619d03307090e904252",
  "/tools.js?release=20261219-aeris-task58-workspaces-r3": "391338ead3fdcaafecc5126f69aa4bc687d75e1a48e80b330e7c1d8cc0a6bf77",
  "/js/tools/catalog.js?release=20261219-aeris-task58-workspaces-r3": "313de2c77a2c5980c38d8e1ea440d4ad2adae308fd52d794e5a5e7bba4bced9f",
  "/js/tools/file.js?release=20261219-aeris-task58-workspaces-r3": "774e5854baff887a5f9271cf2b6f3caa1d2443c670fee498409539e46b0e2c2f",
  "/js/tools/image.js?release=20261219-aeris-task58-workspaces-r3": "5e18dc52ae31c0f6ade0f04e8e569eea566b3cba11052ee94fe1a7c3b8504ca7",
  "/js/tools/random.js?release=20261219-aeris-task58-workspaces-r3": "a0f8ed0346575aa59144d71829b3df7c55caebc2edef753fff4aae0e660aaf9a",
  "/js/tools/runner.js?release=20261219-aeris-task58-workspaces-r3": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261219-aeris-task58-workspaces-r3": "79c0cb85dcf6a3d83f73c7ef8bd968652e422efe93a41d34c8a8fa5fe41b0706",
  "/js/tools/text.js?release=20261219-aeris-task58-workspaces-r3": "6b7a07dccb1ab778ea48e62a7bc5b9d3cff4a1bdbb0de844f6cffb94e1fa6c70",
  "/workflows.js?release=20261219-aeris-task58-workspaces-r3": "1103c9d0cc2bf0fe6afb516db2e1657b94d2b2dc6339e0eb50b5450ac878c115",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261219-aeris-task58-workspaces-r3": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261219-aeris-task58-workspaces-r3": "2aa39961c68b6d5d8223657a55b5947bb812a42752977fd145961898327a827c",
  "/js/core/feature-console.js?release=20261219-aeris-task58-workspaces-r3": "fb32e13d6c7ac7b1229fac0069f0dad0dab25a2d067ff06f22644a8b621f3208",
  "/js/core/startup.js?release=20261219-aeris-task58-workspaces-r3": "fd1930fe8c1c92337881c83bd04f6dbc9f841c850b2911b7e7b298ad9060896d",
  "/js/core/home-widget-layout.js?release=20261219-aeris-task58-workspaces-r3": "a0c42ce6abd3e69fe881f07385d081f0fd6c557266ef48d0e41a482ae1d06b68",
  "/js/core/home-widgets.js?release=20261219-aeris-task58-workspaces-r3": "b60aa8cdf266113bb591a530379bd348da5d2eef6c99ef1c8f68927a480e3a3b",
  "/js/core/home-widget-data.js?release=20261219-aeris-task58-workspaces-r3": "b9516510932a3bd4a9536a14dd262ce4daecec60451c427f19e28a46d2cfe692",
  "/js/transfer/upload-part.js?release=20261219-aeris-task58-workspaces-r3": "e1a0ff8cbb79918cf42975b7b964326a89c910d78631b7db6b03b6ea503a1904",
  "/js/core/lazy-controller.js?release=20261219-aeris-task58-workspaces-r3": "05e1e819793b8230383baf3e10cc21ea3a777f94845389f411500fbfdf1695fd",
  "/js/core/parked-rows.js?release=20261219-aeris-task58-workspaces-r3": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261219-aeris-task58-workspaces-r3": "1edf5fe0da940d04eb34cfe085e459870f1c22f9fbee99bcd58d9405479e1fb6",
  "/js/finance/format.js?release=20261219-aeris-task58-workspaces-r3": "cfbc0bfbca08b05d731e4c78ee1995b5adb89c6f41a89b106258dabf7695586e",
  "/js/tools/digest-worker.js?release=20261219-aeris-task58-workspaces-r3": "d983d79505597904d96a725dfe5e6e793bc9bae036696ca4ce898be13b2765cd",
  "/js/language/wrong-review.js?release=20261219-aeris-task58-workspaces-r3": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task58-workspaces-r3": "98412b764d56d657ff21da4fb903acbd61c38afa9ab1b282aa425ced3233e774",
  "/js/finance/money.js?release=20261219-aeris-task58-workspaces-r3": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261219-aeris-task58-workspaces-r3": "0955f979c547fb7791100092e8edf2dd30d9d5668d8eafaf28786da7095b5fbd",
  "/js/account/policy-page.js?release=20261219-aeris-task58-workspaces-r3": "a27d1e64dbf98b0c1b8cc95cc6f59471e6b140d4c1718a83e127d99ea02d67e2",
  "/js/account/policy-version.js?release=20261219-aeris-task58-workspaces-r3": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261219-aeris-task58-workspaces-r3": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261219-aeris-task58-workspaces-r3": "3cc55aca8a100d482e395fada3584367565fe22e0fb3585a90b1364e73c59c3f",
  "/js/core/home-preferences.js?release=20261219-aeris-task58-workspaces-r3": "fe217ba8b59d4e8b795d111159012297d8b694b4cc132ef146f01103cff5f981",
  "/js/core/home-floating.js?release=20261219-aeris-task58-workspaces-r3": "8da11f4b881b8de75994082cc0dc497d8d658692bfe38fbcb3c68b71d1079ece",
  "/js/tools/room-store.js?release=20261219-aeris-task58-workspaces-r3": "d7d63ec42400f49bc47cb945039c5072891797e48fc40839f68c24db6189400a",
  "/js/tools/room-client.js?release=20261219-aeris-task58-workspaces-r3": "11cf5299af4ca4090d77fd5e306ea0657a86c40e404495d086c03a68375a58b8",
  "/js/tools/room-crypto.js?release=20261219-aeris-task58-workspaces-r3": "9c42de98c86ff5f5f9321ba6a74d39c465a6734439c59b2b4b3bc1e05d14116b",
  "/js/tools/room-media.js?release=20261219-aeris-task58-workspaces-r3": "c9e1b76b4ed74ca3563594e92d78467a4aaf0abd6f04b6321045288188685a34",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task58-workspaces-r3": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261219-aeris-task58-workspaces-r3": "c4552c8523a06d593a7ca102e1a97ebabaab7a835240a5da9e8edfea52edddaa",
  "/js/language/study-plan.js?release=20261219-aeris-task58-workspaces-r3": "58581a86fdb6783b226830b2766715c93f66bdcbeee27e04bd661ccc5dc62697",
  "/js/language/study-planner-view.js?release=20261219-aeris-task58-workspaces-r3": "cc1a1721c97026b398c4e36412243d181fedb7f2938b1e973fccdbbdd2f9b7ac",
  "/js/tools/share-viewer.js?release=20261219-aeris-task58-workspaces-r3": "37940c748c3c13b7c33431dab49532131a21f9b9e4665297f82123192726f791",
  "/share-entry.js?release=20261219-aeris-task58-workspaces-r3": "574a9fd2cd5998bd569c3e669e037e1aa0770c4cc595f16cf9084c45011e1839",
  "/js/language/pk.js?release=20261219-aeris-task58-workspaces-r3": "86922a27c4495af887f7bf81f760bd98b62cd807446eeba3dd9db80cd729eb34",
  "/js/tools/workflow-rule.js?release=20261219-aeris-task58-workspaces-r3": "21a725e011cd80eea1a4cc3b6f56bf9a791bc3bb7919988de509bc948725f91d",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task58-workspaces-r3": "a2d505e6081d46fe3de753cb0f378f8f0e63ec96839f4eae8411f2e070a56da1",
  "/js/account/event-copy.js?release=20261219-aeris-task58-workspaces-r3": "71d5bf1f5943a3105b420b349ed8321a42c5c779fc320d654ddfe004865a4e8f",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task58-workspaces-r3": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261219-aeris-task58-workspaces-r3": "04acf6668035557d9071b6392af6f46ee1760d3e2d72aeb72744ffc00c868ab3",
  "/js/core/messages.js?release=20261219-aeris-task58-workspaces-r3": "13345d1d8728f10d74ca16d49fb5fd76317be34f06d1283020d7aee7d3e047ee",
  "/js/core/language-preference.js?release=20261219-aeris-task58-workspaces-r3": "8c5381528b3ae01277fc7c2a9ccb0c8fbf505f839b7567ea8bd7a311a24eccc3",
  "/js/core/i18n.js?release=20261219-aeris-task58-workspaces-r3": "1aec3286821ddf10f51377c1b796d2dc212f14d576d6ed845c4cdf6853d09f2d",
  "/js/account/backup-envelope.js?release=20261219-aeris-task58-workspaces-r3": "75caf843f09ebffb0292131d49a77ba7f40c4f4b9e1c201df934e2b85d51f0b6",
  "/js/account/security-copy.js?release=20261219-aeris-task58-workspaces-r3": "8c4babeb89c6205a67429dc720beb7c67cbbd05cf55afa2adcb67315c3a49a94",
  "/js/account/site-messages.js?release=20261219-aeris-task58-workspaces-r3": "a6e7915a49b8c7a607a4bd8425a3e786551fa83a7db021e5dc97f6a52503e8ff",
  "/js/admin/console.js?release=20261219-aeris-task58-workspaces-r3": "9cd7acc59e782616bf2975bffc4cb70b65fe3dd4dcaad0b6dc52760e22239d83",
  "/js/core/html.js?release=20261219-aeris-task58-workspaces-r3": "2e58d0cc769cae7239a37731fe7bae080503b4fb7df170d97cf2704f46c60944",
  "/js/core/messages/features.js?release=20261219-aeris-task58-workspaces-r3": "809fbd110a91f55c7fe8be23eb02fca1ed63636b715141202d5f37c89c56d619",
  "/js/core/messages/operations.js?release=20261219-aeris-task58-workspaces-r3": "bc288856ca026909514553476d07c364eed08069662d575aa03b0308426694b6",
  "/js/core/messages/services.js?release=20261219-aeris-task58-workspaces-r3": "5e0fce1b47c9bb2fc13e22113b3dc1708b85e81168cdf51aca1485ad7ff31025",
  "/js/core/messages/workspace.js?release=20261219-aeris-task58-workspaces-r3": "86012fdce386ee6e1dad88be48596f116161ac2fb64193e0de74e953b6676b5f",
  "/js/core/offline-recovery.js?release=20261219-aeris-task58-workspaces-r3": "96e1aaa7a40854c9b6de1c98ba3f3c180f9e0d1ca9458ffc8be376674a87c11b",
  "/js/core/product-updates.js?release=20261219-aeris-task58-workspaces-r3": "5d754a5624a832fa940b51e087d25b52823159ef886b1d37a1131a1830b166dc",
  "/js/core/public-trial.js?release=20261219-aeris-task58-workspaces-r3": "96ebe2836cca4d03b5ee472ac3c6a572577c8a58770fad47ed39d3faa078d0b7",
  "/js/finance/ledger-model.js?release=20261219-aeris-task58-workspaces-r3": "2332414e8e5e2fdf1b0f755b1782b0f2878a92a521b8145d7aacc47130d1f463",
  "/js/language/practice.js?release=20261219-aeris-task58-workspaces-r3": "29c6b69a8a3956b0749770bf9d1154a69f00f008c9a5e8db41bea22933d2b41d",
  "/js/language/review.js?release=20261219-aeris-task58-workspaces-r3": "d479a431d67720edb4c1e2ca740e3667cdb06e17fe8360acc61dc143572350cb",
  "/js/language/session-storage.js?release=20261219-aeris-task58-workspaces-r3": "571c41b3517e9ada0166eaa6aece37f3d742e8c672ffd25de7ea4fc5b4726647",
  "/js/language/study-dashboard.js?release=20261219-aeris-task58-workspaces-r3": "2984538553e8a4cb1d6e827b2ddf5935b88bb541a929123fe5caffcfd736614c",
  "/js/language/sync-controller.js?release=20261219-aeris-task58-workspaces-r3": "241a284f402f66badc6eb85f87906bdb703c6c938a4bb0e1c7d6556686bcdd59",
  "/js/membership/checkout.js?release=20261219-aeris-task58-workspaces-r3": "cb16781f6cec56f584a28d6b8a753a510888c83f420230e22fa032ff1f9706d8",
  "/js/tools/file-image-view.js?release=20261219-aeris-task58-workspaces-r3": "c697cf9413729f9327d80bbc1e271a13d649df6c7e52729b2dbacce872163368",
  "/js/tools/random-view.js?release=20261219-aeris-task58-workspaces-r3": "458eaa39ff0c7c1e229d00ed003e9ff34f2dafb4e6d53941e28406afdb8e4f83",
  "/js/tools/text-view.js?release=20261219-aeris-task58-workspaces-r3": "5b00c8d1c2138bce82d858e4f8810368d829153bc4b4527e53a08c0846c6a5f5",
  "/js/tools/workflow-edges.js?release=20261219-aeris-task58-workspaces-r3": "73ce3410cb61fb2ddc09f252eff3d346c798ecdf8279d1c83cc2df5c4e91b748",
  "/js/tools/workflow-io.js?release=20261219-aeris-task58-workspaces-r3": "811188f24f3f38f4d2b4eecb0f23a1cc503e9ad58ff6b78ad2a94ce3f12d0d3c",
  "/js/tools/workflow-runner.js?release=20261219-aeris-task58-workspaces-r3": "abe42a6a0b12d872a8568c5904db86f7981b109bbba13f655665d37ed594aa45",
  "/js/transfer/queue.js?release=20261219-aeris-task58-workspaces-r3": "806ad0e094c879242b7b4be97f598c39d5021e516e8b2b9712c8f5e8da96c5ca",
  "/js/core/entry-guard.js?release=20261219-aeris-task58-workspaces-r3": "c7b18569fbbbd0ef79ce1fc90671ff36eadc0c82daf6a8c24b6c78935a26fc17",
  "/assets/knowledge.css?release=20261219-aeris-task58-workspaces-r3": "7215540826736af0699450ebde1641a5a97c9c24a6e4b4046afc60bbe7a58ec7",
  "/assets/curriculum.css?release=20261219-aeris-task58-workspaces-r3": "6c1311a82a9d6bcd95eb388d855ed63777b057e18ccfda58d94378a975952285",
  "/assets/profile.css?release=20261219-aeris-task58-workspaces-r3": "832612419e4af339c82b60637f2c9db88fefdd3e36ba762f00c3a951ed122740",
  "/js/core/status-capsule.js?release=20261219-aeris-task58-workspaces-r3": "20f84e9ce4801ed65f4d9f8c5cacd4d502e1260c3444580c7528a19efa45e7c9"
});
const PUBLICATION_HASH = "6bf9f133771825b75ac81af9fa5c8a3ce936c5e15204474d7a6e6c80bcf063c6";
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
