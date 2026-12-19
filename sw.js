const CACHE = "wyj-shell-20261219-aeris-task59-status-r2-es-modules";
const RELEASE = "20261219-aeris-task59-status-r2";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261219-aeris-task59-status-r2",
  "/product-ui.css?release=20261219-aeris-task59-status-r2",
  "/design-system.css?release=20261219-aeris-task59-status-r2",
  "/public-experience.css?release=20261219-aeris-task59-status-r2",
  "/workspace-experience.css?release=20261219-aeris-task59-status-r2",
  "/spatial-experience.css?release=20261219-aeris-task59-status-r2",
  "/changelog.js?release=20261219-aeris-task59-status-r2",
  "/learning-sync.js?release=20261219-aeris-task59-status-r2",
  "/app.js?release=20261219-aeris-task59-status-r2",
  "/js/core/api.js?release=20261219-aeris-task59-status-r2",
  "/js/core/changelog.js?release=20261219-aeris-task59-status-r2",
  "/js/core/capabilities.js?release=20261219-aeris-task59-status-r2",
  "/js/core/config.js?release=20261219-aeris-task59-status-r2",
  "/js/core/router.js?release=20261219-aeris-task59-status-r2",
  "/js/core/session.js?release=20261219-aeris-task59-status-r2",
  "/js/core/storage.js?release=20261219-aeris-task59-status-r2",
  "/js/core/ui.js?release=20261219-aeris-task59-status-r2",
  "/js/core/design-system.js?release=20261219-aeris-task59-status-r2",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task59-status-r2",
  "/js/core/download.js?release=20261219-aeris-task59-status-r2",
  "/js/core/perf.js?release=20261219-aeris-task59-status-r2",
  "/js/core/motion.js?release=20261219-aeris-task59-status-r2",
  "/js/core/keyed-list.js?release=20261219-aeris-task59-status-r2",
  "/js/core/public-experience.js?release=20261219-aeris-task59-status-r2",
  "/favicon.ico?release=20261219-aeris-task59-status-r2",
  "/assets/brand/favicon-32.png?release=20261219-aeris-task59-status-r2",
  "/assets/brand/apple-touch-icon.png?release=20261219-aeris-task59-status-r2",
  "/assets/brand/aeris-maskable-512.png?release=20261219-aeris-task59-status-r2",
  "/assets/brand/aeris-lockup.png?release=20261219-aeris-task59-status-r2",
  "/icon-192.png?release=20261219-aeris-task59-status-r2",
  "/icon-512.png?release=20261219-aeris-task59-status-r2",
  "/js/finance/app.js?release=20261219-aeris-task59-status-r2",
  "/js/finance/candidates.js?release=20261219-aeris-task59-status-r2",
  "/js/finance/disclosure.js?release=20261219-aeris-task59-status-r2",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task59-status-r2",
  "/js/transfer/app.js?release=20261219-aeris-task59-status-r2",
  "/js/transfer/updates.js?release=20261219-aeris-task59-status-r2",
  "/js/language/achievements.js?release=20261219-aeris-task59-status-r2",
  "/js/language/history.js?release=20261219-aeris-task59-status-r2",
  "/js/language/pdf.js?release=20261219-aeris-task59-status-r2",
  "/js/language/mastery.js?release=20261219-aeris-task59-status-r2",
  "/js/language/mastery-state.js?release=20261219-aeris-task59-status-r2",
  "/js/language/mastery-journal.js?release=20261219-aeris-task59-status-r2",
  "/js/language/quiz.js?release=20261219-aeris-task59-status-r2",
  "/js/language/speech.js?release=20261219-aeris-task59-status-r2",
  "/js/language/speech-rate.js?release=20261219-aeris-task59-status-r2",
  "/js/language/sync-adapter.js?release=20261219-aeris-task59-status-r2",
  "/js/language/wrong-book.js?release=20261219-aeris-task59-status-r2",
  "/js/membership/account.js?release=20261219-aeris-task59-status-r2",
  "/js/membership/plans.js?release=20261219-aeris-task59-status-r2",
  "/js/membership/recharge.js?release=20261219-aeris-task59-status-r2",
  "/js/admin/formatters.js?release=20261219-aeris-task59-status-r2",
  "/tools.js?release=20261219-aeris-task59-status-r2",
  "/js/tools/catalog.js?release=20261219-aeris-task59-status-r2",
  "/js/tools/file.js?release=20261219-aeris-task59-status-r2",
  "/js/tools/image.js?release=20261219-aeris-task59-status-r2",
  "/js/tools/random.js?release=20261219-aeris-task59-status-r2",
  "/js/tools/runner.js?release=20261219-aeris-task59-status-r2",
  "/js/tools/temporary.js?release=20261219-aeris-task59-status-r2",
  "/js/tools/text.js?release=20261219-aeris-task59-status-r2",
  "/workflows.js?release=20261219-aeris-task59-status-r2",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261219-aeris-task59-status-r2",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261219-aeris-task59-status-r2", "/js/core/feature-console.js?release=20261219-aeris-task59-status-r2");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261219-aeris-task59-status-r2");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261219-aeris-task59-status-r2");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261219-aeris-task59-status-r2", "/js/core/home-widget-data.js?release=20261219-aeris-task59-status-r2");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261219-aeris-task59-status-r2");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261219-aeris-task59-status-r2", "/js/core/parked-rows.js?release=20261219-aeris-task59-status-r2", "/js/core/dashboard.js?release=20261219-aeris-task59-status-r2", "/js/finance/format.js?release=20261219-aeris-task59-status-r2", "/js/tools/digest-worker.js?release=20261219-aeris-task59-status-r2");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261219-aeris-task59-status-r2",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task59-status-r2",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261219-aeris-task59-status-r2"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261219-aeris-task59-status-r2", "/js/account/policy-page.js?release=20261219-aeris-task59-status-r2", "/js/account/policy-version.js?release=20261219-aeris-task59-status-r2", "/js/account/password-policy.js?release=20261219-aeris-task59-status-r2", "/js/account/password-fields.js?release=20261219-aeris-task59-status-r2"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261219-aeris-task59-status-r2", "/js/core/home-floating.js?release=20261219-aeris-task59-status-r2"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261219-aeris-task59-status-r2",
  "/js/tools/room-client.js?release=20261219-aeris-task59-status-r2",
  "/js/tools/room-crypto.js?release=20261219-aeris-task59-status-r2",
  "/js/tools/room-media.js?release=20261219-aeris-task59-status-r2",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task59-status-r2",
  "/js/tools/room.js?release=20261219-aeris-task59-status-r2",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261219-aeris-task59-status-r2",
  "/js/language/study-planner-view.js?release=20261219-aeris-task59-status-r2",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261219-aeris-task59-status-r2",
  "/share-entry.js?release=20261219-aeris-task59-status-r2",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261219-aeris-task59-status-r2"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261219-aeris-task59-status-r2",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task59-status-r2",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261219-aeris-task59-status-r2",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task59-status-r2",
  "/js/core/locale.js?release=20261219-aeris-task59-status-r2",
  "/js/core/messages.js?release=20261219-aeris-task59-status-r2",
  "/js/core/language-preference.js?release=20261219-aeris-task59-status-r2",
  "/js/core/i18n.js?release=20261219-aeris-task59-status-r2",
];
const TASK54_SHELL = [
  "/js/account/backup-envelope.js?release=20261219-aeris-task59-status-r2",
  "/js/account/security-copy.js?release=20261219-aeris-task59-status-r2",
  "/js/account/site-messages.js?release=20261219-aeris-task59-status-r2",
  "/js/admin/console.js?release=20261219-aeris-task59-status-r2",
  "/js/core/html.js?release=20261219-aeris-task59-status-r2",
  "/js/core/messages/features.js?release=20261219-aeris-task59-status-r2",
  "/js/core/messages/operations.js?release=20261219-aeris-task59-status-r2",
  "/js/core/messages/services.js?release=20261219-aeris-task59-status-r2",
  "/js/core/messages/workspace.js?release=20261219-aeris-task59-status-r2",
  "/js/core/offline-recovery.js?release=20261219-aeris-task59-status-r2",
  "/js/core/product-updates.js?release=20261219-aeris-task59-status-r2",
  "/js/core/public-trial.js?release=20261219-aeris-task59-status-r2",
  "/js/finance/ledger-model.js?release=20261219-aeris-task59-status-r2",
  "/js/language/practice.js?release=20261219-aeris-task59-status-r2",
  "/js/language/review.js?release=20261219-aeris-task59-status-r2",
  "/js/language/session-storage.js?release=20261219-aeris-task59-status-r2",
  "/js/language/study-dashboard.js?release=20261219-aeris-task59-status-r2",
  "/js/language/sync-controller.js?release=20261219-aeris-task59-status-r2",
  "/js/membership/checkout.js?release=20261219-aeris-task59-status-r2",
  "/js/tools/file-image-view.js?release=20261219-aeris-task59-status-r2",
  "/js/tools/random-view.js?release=20261219-aeris-task59-status-r2",
  "/js/tools/text-view.js?release=20261219-aeris-task59-status-r2",
  "/js/tools/workflow-edges.js?release=20261219-aeris-task59-status-r2",
  "/js/tools/workflow-io.js?release=20261219-aeris-task59-status-r2",
  "/js/tools/workflow-runner.js?release=20261219-aeris-task59-status-r2",
  "/js/transfer/queue.js?release=20261219-aeris-task59-status-r2",
];
const TASK57_SHELL = [
  "/js/core/entry-guard.js?release=20261219-aeris-task59-status-r2",
  "/assets/knowledge.css?release=20261219-aeris-task59-status-r2",
  "/assets/curriculum.css?release=20261219-aeris-task59-status-r2",
  "/assets/profile.css?release=20261219-aeris-task59-status-r2",
];
const TASK59_SHELL = ["/js/core/status-capsule.js?release=20261219-aeris-task59-status-r2"];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL, ...TASK54_SHELL, ...TASK57_SHELL, ...TASK59_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "8dd85e22e971b1df0ee6f66a4ad870796e594b009a82d2f27e644eec8d85496f",
  "/index.html": "8dd85e22e971b1df0ee6f66a4ad870796e594b009a82d2f27e644eec8d85496f",
  "/styles.css?release=20261219-aeris-task59-status-r2": "cb4dad7abefb9fbf6af98fd4777b810d191c4bb34cea4fda0b5e8378838e217e",
  "/product-ui.css?release=20261219-aeris-task59-status-r2": "f0f79ff3c9d7bbb92d9bc6fc81969f1080e4a73b5c9e9ec4dd87bf0eec45b18e",
  "/design-system.css?release=20261219-aeris-task59-status-r2": "a9fd3c982b960bcd1d3f773237e45c4a240ead20abf3375e2449c7c73cac6822",
  "/public-experience.css?release=20261219-aeris-task59-status-r2": "2535d483b0be92884dd4b8f590d5a6f3edc0b2796da24337b123c64be595b77c",
  "/workspace-experience.css?release=20261219-aeris-task59-status-r2": "4db8c6bc07c7bb2a78d3956aafe0e9ec95cfbb5752124fd4cb9c39424b0a568f",
  "/spatial-experience.css?release=20261219-aeris-task59-status-r2": "58a8c0c0dc1a823db654f3f7b6b885b2a75e5032411ed51b779f7bb3b12927f4",
  "/changelog.js?release=20261219-aeris-task59-status-r2": "e998d5b76eb8607b80846a7cd7675179d25cf58798a08766818c4b7aa8f6a1bf",
  "/learning-sync.js?release=20261219-aeris-task59-status-r2": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261219-aeris-task59-status-r2": "a1d51c7b946688a184d573c5bd67ec00cd09f07addf7190c740637eb971a0e12",
  "/js/core/api.js?release=20261219-aeris-task59-status-r2": "80874eb55fd3a76bb4cf80fc07d200c8765c6051f24f6a9071e4426de22d8af2",
  "/js/core/changelog.js?release=20261219-aeris-task59-status-r2": "93169453d395237252a9056f21c118457a2657634e28c73a0f8aabac6bf7b78f",
  "/js/core/capabilities.js?release=20261219-aeris-task59-status-r2": "aa0dcfd447e63cc2d25485196ccff9be9d32ce9f12a5b46deb0c7168f8fc0ad5",
  "/js/core/config.js?release=20261219-aeris-task59-status-r2": "e235241cb9998e63359b2709b231b7771a9fe68085f2f2f42a16dd7ef0e42322",
  "/js/core/router.js?release=20261219-aeris-task59-status-r2": "706e76374c3253686669233aba056caf3052bd44a37f0250e67ae87e3f968bbb",
  "/js/core/session.js?release=20261219-aeris-task59-status-r2": "62fcdd9c24029df6b764044064b644ab936987481d669fe342d5bd729b7c2eb9",
  "/js/core/storage.js?release=20261219-aeris-task59-status-r2": "6f007e5923978e009bcffd29699e0229ff54462ea44dc3d1e1e7f7601b6ed988",
  "/js/core/ui.js?release=20261219-aeris-task59-status-r2": "fe1c9a6c633d102c0a2dee4d4688e30264ef279237bd5313a3d6d00aba2ccbeb",
  "/js/core/design-system.js?release=20261219-aeris-task59-status-r2": "0040dfe0bfeb92a8e7eecebc583302863c9cec3f77816dd4eadd2e836153ced2",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task59-status-r2": "b79f8eb482509002445dad7de56bbf28b9ab17f69591db85d68dba6541a3a9f7",
  "/js/core/download.js?release=20261219-aeris-task59-status-r2": "bd3b42606175c2ee7ce92de83f2db17bec56338618cc725759bbed494b88cf16",
  "/js/core/perf.js?release=20261219-aeris-task59-status-r2": "4dd35f171d0d212640c987610efea183ad675362b462207af910676736a76d6f",
  "/js/core/motion.js?release=20261219-aeris-task59-status-r2": "1d9b1db4d043c0eeb810f4d47cbde8877c26034b3012d7dbc612c39706879e77",
  "/js/core/keyed-list.js?release=20261219-aeris-task59-status-r2": "cf2fe7c31832def07fee53ff2f33acd9d41df59162f458fab67dc15b9fdc0858",
  "/js/core/public-experience.js?release=20261219-aeris-task59-status-r2": "c450e729d04c061d6d7b2c33fe321a76843a1ea56086b3832670a56d47aca510",
  "/js/finance/app.js?release=20261219-aeris-task59-status-r2": "d38b078d148485e044a6317a4bd0cd1c6cfe2976d62e0f0059b7ae53e9434aca",
  "/js/finance/candidates.js?release=20261219-aeris-task59-status-r2": "809c6254c01b91e072b93ba95cab00887783d36b29f9dea7cfa633d0dfd6c32e",
  "/js/finance/disclosure.js?release=20261219-aeris-task59-status-r2": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task59-status-r2": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261219-aeris-task59-status-r2": "d50de6e87c93b2eb846f8cfb52c48634ced711c40956e5bf0ff2e9d943156931",
  "/js/transfer/updates.js?release=20261219-aeris-task59-status-r2": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261219-aeris-task59-status-r2": "85b2a1ad8e95b35c803dad9d3ab7a6c7cbcabeeb0cbc5a2b2fcb1be927cf895b",
  "/js/language/history.js?release=20261219-aeris-task59-status-r2": "4c8d24fa4ae7f3ce1a9c3f1f951dd80b237e705ad9f8d0d1b8d445c6717a890f",
  "/js/language/pdf.js?release=20261219-aeris-task59-status-r2": "c27c0b8091377147f15a29673ad3e2a719f1d5e54b1d1cf6c5b7ae649c1c6568",
  "/js/language/mastery.js?release=20261219-aeris-task59-status-r2": "4bc307a67eca5d8a535cca89d736f16ef50b12a9e1cf0a8069c9f5de110ca393",
  "/js/language/mastery-state.js?release=20261219-aeris-task59-status-r2": "1d7e1cbff0b98db24f7bddf792e8b01c4935c916921f06b464f578e6bf62c1d1",
  "/js/language/mastery-journal.js?release=20261219-aeris-task59-status-r2": "06efbf6a63a0163d924f5f2f0737f18e682796ad0192df98745c8c9931cb199c",
  "/js/language/quiz.js?release=20261219-aeris-task59-status-r2": "5a3896caa724814dafe7b27b737c0eb864dd7ad18c572dc90363f346d257d88d",
  "/js/language/speech.js?release=20261219-aeris-task59-status-r2": "27394e3aa61c6b0b9f7f4daab9243c09c7937a8ce9db276236ffd34fcc57bdf0",
  "/js/language/speech-rate.js?release=20261219-aeris-task59-status-r2": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261219-aeris-task59-status-r2": "9060f825dda8bc82c01bf1a9de52aae8a37b4144f221e5b37c8c1eef7c89f219",
  "/js/language/wrong-book.js?release=20261219-aeris-task59-status-r2": "995d1419829561b3e0800c27ab7797f74285386181e4f9eed33887528702adb2",
  "/js/membership/account.js?release=20261219-aeris-task59-status-r2": "52d9e6c58673e68cf930242475af79afda9233312da79b959692969a3a9ae3d4",
  "/js/membership/plans.js?release=20261219-aeris-task59-status-r2": "0f595e01420799b1b5bf695466a102f96574c29ca948acc3be7f48b9f040b767",
  "/js/membership/recharge.js?release=20261219-aeris-task59-status-r2": "8117fe1c5c79240a810399b5695777ce5efd4121aca5f10605212a819726590e",
  "/js/admin/formatters.js?release=20261219-aeris-task59-status-r2": "8707e6b86f5ba521edef39f7c27f412c18f32e245c4dd87534d671b8f5b1a61e",
  "/tools.js?release=20261219-aeris-task59-status-r2": "b9a0f36bd297874cbd8c6ae71bc0fd3b698eb3a22144e2576d515d55e525b7a1",
  "/js/tools/catalog.js?release=20261219-aeris-task59-status-r2": "505e8ed697ae53fea12809562eba236794a4f93cdc3d188c86130084706f2948",
  "/js/tools/file.js?release=20261219-aeris-task59-status-r2": "933114040cc80720a13b99aa8cd85b8a5264f19e8ce66f54c5d8ddb13ff156c1",
  "/js/tools/image.js?release=20261219-aeris-task59-status-r2": "c463e2d7c5449010cc2d7dfe256d06997767879c6c8e618e5808d2613fa1c309",
  "/js/tools/random.js?release=20261219-aeris-task59-status-r2": "35ac8db3ca28744ad681a22f863ed10052ddb49e81932da3176563760a32dae8",
  "/js/tools/runner.js?release=20261219-aeris-task59-status-r2": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261219-aeris-task59-status-r2": "eaf479b7f5835610b72ff3f2df96e773cd35de82c8a4f9d5ab38c77320a65b2e",
  "/js/tools/text.js?release=20261219-aeris-task59-status-r2": "f651b371f12224f6ccb11a16818f45e39f4eadf956fb5064afa6800fedf2aa9f",
  "/workflows.js?release=20261219-aeris-task59-status-r2": "e3f9a2a9be433ae31133e9778384cb8b7a5e213082bd734e560ccae0dabf51bc",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261219-aeris-task59-status-r2": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261219-aeris-task59-status-r2": "5a968fcc94735ff4a730f25e91d63f774b547ad487d616901e8f0c884eadd3c7",
  "/js/core/feature-console.js?release=20261219-aeris-task59-status-r2": "2da70eeb4e05a4177506fa8bde810f683fb9592668d536afdbab4830b927dd79",
  "/js/core/startup.js?release=20261219-aeris-task59-status-r2": "0b694cefe2c377934aa48f1ab44fcb67ee1812071bb20e1391290e69d720d127",
  "/js/core/home-widget-layout.js?release=20261219-aeris-task59-status-r2": "5b0ea193a0f3838b4fd10e4e753028f943c50f5c7f02ed06d759c4f8cb50d08c",
  "/js/core/home-widgets.js?release=20261219-aeris-task59-status-r2": "ec826d599548f3c0be3b18231752282899342722444237f4966df4a22d00e416",
  "/js/core/home-widget-data.js?release=20261219-aeris-task59-status-r2": "a2df901302b6db706c1a33c13bb1f609d3a0e954c5067dd205dda8f6ab6dd0ad",
  "/js/transfer/upload-part.js?release=20261219-aeris-task59-status-r2": "36ae7391a5da28917555953eb07ce286df8233be1b57b54329db16e1f95b0e3e",
  "/js/core/lazy-controller.js?release=20261219-aeris-task59-status-r2": "05e1e819793b8230383baf3e10cc21ea3a777f94845389f411500fbfdf1695fd",
  "/js/core/parked-rows.js?release=20261219-aeris-task59-status-r2": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261219-aeris-task59-status-r2": "4ea259ea21992b6785d2a4a67144c34df3ffa64a067117f7f1488ce47836e58e",
  "/js/finance/format.js?release=20261219-aeris-task59-status-r2": "f2e970f22e07bea481aee003dbc1baa02395eb7e5c5cbbbe40e201ac63f2b6c8",
  "/js/tools/digest-worker.js?release=20261219-aeris-task59-status-r2": "be8d68944985cfa19e68fb500c52adb3916226c707163621daed76cea570de49",
  "/js/language/wrong-review.js?release=20261219-aeris-task59-status-r2": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task59-status-r2": "84712fa2ee77f25be2ece09d7c451ad4def2da9eea197cd0806d001d94447e12",
  "/js/finance/money.js?release=20261219-aeris-task59-status-r2": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261219-aeris-task59-status-r2": "796fdc4c7e401bf598093879f5a19d3526e2ea503f2d8011dd88b3bd03fb1b74",
  "/js/account/policy-page.js?release=20261219-aeris-task59-status-r2": "22a03d36bbcf0f272b199b250f9ba63727ca9d02b2018a99d82c266e8032b623",
  "/js/account/policy-version.js?release=20261219-aeris-task59-status-r2": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261219-aeris-task59-status-r2": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261219-aeris-task59-status-r2": "70136849dda936c50af0e1ded79296d4464f3c8b4a42ac25c76050c6b44d7724",
  "/js/core/home-preferences.js?release=20261219-aeris-task59-status-r2": "ba5361991db0881ae2db4f2c027cb7fa1d894e3f75e66aa780508c138adeb07f",
  "/js/core/home-floating.js?release=20261219-aeris-task59-status-r2": "bae1a08aa93748c56f61690cb126a1eca1ab197912bafd37502dca377cc8128d",
  "/js/tools/room-store.js?release=20261219-aeris-task59-status-r2": "63c5fdc16fb8cd326ca7e0513de13b84ff2539b3a2bdddc67648147b79c65c2d",
  "/js/tools/room-client.js?release=20261219-aeris-task59-status-r2": "9824ed9b3ccc12f067c2801824bc773f72673110ab5e393f6c9f614eafa217ec",
  "/js/tools/room-crypto.js?release=20261219-aeris-task59-status-r2": "4e9e35451cfac29bcf314ca4745adfe0e58ad01023f53b6d04ba4630714810d2",
  "/js/tools/room-media.js?release=20261219-aeris-task59-status-r2": "d8b6a24c423653a466fd74413b025ebc2fdea620f8ca92f074884e04e04ddfea",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task59-status-r2": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261219-aeris-task59-status-r2": "43689dbc20ddbebcb5e09fb2b714fc8ee2120f88dabbf3bcbc2340a25ffee889",
  "/js/language/study-plan.js?release=20261219-aeris-task59-status-r2": "683c87d1958809545fde46f9dd74210612053d08a1b526aa89683b9b32b88c2e",
  "/js/language/study-planner-view.js?release=20261219-aeris-task59-status-r2": "07a3a4c3d7be755a4c3c6ce73449e445976760924e43c8922df5c0b31caba37e",
  "/js/tools/share-viewer.js?release=20261219-aeris-task59-status-r2": "cbf41cc7197e1d9302471aeb36070ebb48141fdf4c566f11cc1fa27108512742",
  "/share-entry.js?release=20261219-aeris-task59-status-r2": "75d62f48a300bf0d382b926f36bd4f4f6340aee5a6540a76a8708e2aaabe9222",
  "/js/language/pk.js?release=20261219-aeris-task59-status-r2": "8a6495ac0c8baf429de60fb2d84ced56bdbc2bbb8fdb588693ffe6605c4dac12",
  "/js/tools/workflow-rule.js?release=20261219-aeris-task59-status-r2": "92565492c66cd9fff25f789d18ed71c1a276b43e07ccfd3a6a393dceaf6fa723",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task59-status-r2": "545fadf335df82057fa0869ff94f3dd52f7186ea31a00bd74bbe67cb1775a8b6",
  "/js/account/event-copy.js?release=20261219-aeris-task59-status-r2": "10824767084ec503be83ee1bd44bb904b3742e2ca2a0cae078ef7411bf8b498b",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task59-status-r2": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261219-aeris-task59-status-r2": "04acf6668035557d9071b6392af6f46ee1760d3e2d72aeb72744ffc00c868ab3",
  "/js/core/messages.js?release=20261219-aeris-task59-status-r2": "b9ae083529305ff75566c7856d1cd8b47501bc2c45014fc884ba3b821c4354ea",
  "/js/core/language-preference.js?release=20261219-aeris-task59-status-r2": "f80056c8d4ae723050c44ae6f32b5da8515b270e69224523e1e2d5deb38f8d73",
  "/js/core/i18n.js?release=20261219-aeris-task59-status-r2": "2b542565773cf1696dfc53d313353ae6d43d0699ebfaecef91f6e5cca13a30c5",
  "/js/account/backup-envelope.js?release=20261219-aeris-task59-status-r2": "b3793fbef6e567dc22cb58386542306d4f539b29eed37aa99a972dff3338f130",
  "/js/account/security-copy.js?release=20261219-aeris-task59-status-r2": "148fe7f117e56e381736590ad1dbfd464704b3e49485477740de298e1de2061a",
  "/js/account/site-messages.js?release=20261219-aeris-task59-status-r2": "3ee5280ec89ad0ea0c13ca5b5d1b1bc1c8aa4203bf6842b24a188de0d0bb4552",
  "/js/admin/console.js?release=20261219-aeris-task59-status-r2": "096156020a4a77b97f230ab07251b77293fcf47f6863791b3b05186f71cbf9fc",
  "/js/core/html.js?release=20261219-aeris-task59-status-r2": "2e58d0cc769cae7239a37731fe7bae080503b4fb7df170d97cf2704f46c60944",
  "/js/core/messages/features.js?release=20261219-aeris-task59-status-r2": "809fbd110a91f55c7fe8be23eb02fca1ed63636b715141202d5f37c89c56d619",
  "/js/core/messages/operations.js?release=20261219-aeris-task59-status-r2": "bc288856ca026909514553476d07c364eed08069662d575aa03b0308426694b6",
  "/js/core/messages/services.js?release=20261219-aeris-task59-status-r2": "5e0fce1b47c9bb2fc13e22113b3dc1708b85e81168cdf51aca1485ad7ff31025",
  "/js/core/messages/workspace.js?release=20261219-aeris-task59-status-r2": "da0c78d962d8efdc2da64d7c83139e5b42a1ab1a2f649cd0ed467952bea3f7e0",
  "/js/core/offline-recovery.js?release=20261219-aeris-task59-status-r2": "1fcfb1a14a4fc49bfc80474471aecef05b48ec05a612379801707f9902a4c51b",
  "/js/core/product-updates.js?release=20261219-aeris-task59-status-r2": "cd1ce0e1ef7eefca502ad66ecd00719c71765c61668bcb9b87151df2c14f6624",
  "/js/core/public-trial.js?release=20261219-aeris-task59-status-r2": "6805499f8a11942a01a293ee27c5bc5ec696ce9ff405105cc4d6f5c909a9de57",
  "/js/finance/ledger-model.js?release=20261219-aeris-task59-status-r2": "f071c50f3dc8fe78f0535c368b2ff7486c01c09b092bc95ae3e011dc343988b8",
  "/js/language/practice.js?release=20261219-aeris-task59-status-r2": "434aa16671d0079b70b66e873d44e45c6ae7f737578c25063452e658b5a6f0bc",
  "/js/language/review.js?release=20261219-aeris-task59-status-r2": "25e94e5d61450915e911e4e631570d687570799525b2d627988986526b762688",
  "/js/language/session-storage.js?release=20261219-aeris-task59-status-r2": "7a3e18141e827b37f0259634253b2b3a56988a3205fc21bb6960a1942eb68d8f",
  "/js/language/study-dashboard.js?release=20261219-aeris-task59-status-r2": "d583ed4951a838f1ac02ee794577d7c6b4a1a037e3b4ad9f7beb543f47100a88",
  "/js/language/sync-controller.js?release=20261219-aeris-task59-status-r2": "655d16e174769c13e67088b13e176193cb6f3c2cdff6186cde6b1b3671c23767",
  "/js/membership/checkout.js?release=20261219-aeris-task59-status-r2": "296528e1854d4b4ef076297e385112b36f493ee4f3a87a25fd0ee672e4415452",
  "/js/tools/file-image-view.js?release=20261219-aeris-task59-status-r2": "80875d921bd520014378b3b5a9ea97036b7bfe1fd19eb9146568041b03d9766b",
  "/js/tools/random-view.js?release=20261219-aeris-task59-status-r2": "f617419db1df98b72752b4db9d5de421cce882195a97eff12cb83b00be1509b0",
  "/js/tools/text-view.js?release=20261219-aeris-task59-status-r2": "c32261bfb065e25e04707744421e6e4ea0db4cb837fe4e396d6088054d1bc9ef",
  "/js/tools/workflow-edges.js?release=20261219-aeris-task59-status-r2": "73ce3410cb61fb2ddc09f252eff3d346c798ecdf8279d1c83cc2df5c4e91b748",
  "/js/tools/workflow-io.js?release=20261219-aeris-task59-status-r2": "811188f24f3f38f4d2b4eecb0f23a1cc503e9ad58ff6b78ad2a94ce3f12d0d3c",
  "/js/tools/workflow-runner.js?release=20261219-aeris-task59-status-r2": "abe42a6a0b12d872a8568c5904db86f7981b109bbba13f655665d37ed594aa45",
  "/js/transfer/queue.js?release=20261219-aeris-task59-status-r2": "806ad0e094c879242b7b4be97f598c39d5021e516e8b2b9712c8f5e8da96c5ca",
  "/js/core/entry-guard.js?release=20261219-aeris-task59-status-r2": "c7b18569fbbbd0ef79ce1fc90671ff36eadc0c82daf6a8c24b6c78935a26fc17",
  "/assets/knowledge.css?release=20261219-aeris-task59-status-r2": "7215540826736af0699450ebde1641a5a97c9c24a6e4b4046afc60bbe7a58ec7",
  "/assets/curriculum.css?release=20261219-aeris-task59-status-r2": "6c1311a82a9d6bcd95eb388d855ed63777b057e18ccfda58d94378a975952285",
  "/assets/profile.css?release=20261219-aeris-task59-status-r2": "832612419e4af339c82b60637f2c9db88fefdd3e36ba762f00c3a951ed122740",
  "/js/core/status-capsule.js?release=20261219-aeris-task59-status-r2": "a9572e5ffc7e192c28f000bfbf192d62ed282fa30217da1c127c5ac9db105007"
});
const PUBLICATION_HASH = "d4b75b27049049dd5ddbbef63d03d791fc5f864e882eb1afe626a4fa0352509c";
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
