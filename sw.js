const CACHE = "wyj-shell-20261219-aeris-workspace-grid-r2-es-modules";
const RELEASE = "20261219-aeris-workspace-grid-r2";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261219-aeris-workspace-grid-r2",
  "/product-ui.css?release=20261219-aeris-workspace-grid-r2",
  "/design-system.css?release=20261219-aeris-workspace-grid-r2",
  "/public-experience.css?release=20261219-aeris-workspace-grid-r2",
  "/workspace-experience.css?release=20261219-aeris-workspace-grid-r2",
  "/spatial-experience.css?release=20261219-aeris-workspace-grid-r2",
  "/changelog.js?release=20261219-aeris-workspace-grid-r2",
  "/learning-sync.js?release=20261219-aeris-workspace-grid-r2",
  "/app.js?release=20261219-aeris-workspace-grid-r2",
  "/js/core/api.js?release=20261219-aeris-workspace-grid-r2",
  "/js/core/changelog.js?release=20261219-aeris-workspace-grid-r2",
  "/js/core/capabilities.js?release=20261219-aeris-workspace-grid-r2",
  "/js/core/config.js?release=20261219-aeris-workspace-grid-r2",
  "/js/core/router.js?release=20261219-aeris-workspace-grid-r2",
  "/js/core/session.js?release=20261219-aeris-workspace-grid-r2",
  "/js/core/storage.js?release=20261219-aeris-workspace-grid-r2",
  "/js/core/ui.js?release=20261219-aeris-workspace-grid-r2",
  "/js/core/design-system.js?release=20261219-aeris-workspace-grid-r2",
  "/js/core/public-ui-policy.js?release=20261219-aeris-workspace-grid-r2",
  "/js/core/download.js?release=20261219-aeris-workspace-grid-r2",
  "/js/core/perf.js?release=20261219-aeris-workspace-grid-r2",
  "/js/core/motion.js?release=20261219-aeris-workspace-grid-r2",
  "/js/core/keyed-list.js?release=20261219-aeris-workspace-grid-r2",
  "/js/core/public-experience.js?release=20261219-aeris-workspace-grid-r2",
  "/favicon.ico?release=20261219-aeris-workspace-grid-r2",
  "/assets/brand/favicon-32.png?release=20261219-aeris-workspace-grid-r2",
  "/assets/brand/apple-touch-icon.png?release=20261219-aeris-workspace-grid-r2",
  "/assets/brand/aeris-maskable-512.png?release=20261219-aeris-workspace-grid-r2",
  "/assets/brand/aeris-lockup.png?release=20261219-aeris-workspace-grid-r2",
  "/icon-192.png?release=20261219-aeris-workspace-grid-r2",
  "/icon-512.png?release=20261219-aeris-workspace-grid-r2",
  "/js/finance/app.js?release=20261219-aeris-workspace-grid-r2",
  "/js/finance/candidates.js?release=20261219-aeris-workspace-grid-r2",
  "/js/finance/disclosure.js?release=20261219-aeris-workspace-grid-r2",
  "/js/finance/notification-ledger.js?release=20261219-aeris-workspace-grid-r2",
  "/js/transfer/app.js?release=20261219-aeris-workspace-grid-r2",
  "/js/transfer/updates.js?release=20261219-aeris-workspace-grid-r2",
  "/js/language/achievements.js?release=20261219-aeris-workspace-grid-r2",
  "/js/language/history.js?release=20261219-aeris-workspace-grid-r2",
  "/js/language/pdf.js?release=20261219-aeris-workspace-grid-r2",
  "/js/language/mastery.js?release=20261219-aeris-workspace-grid-r2",
  "/js/language/mastery-state.js?release=20261219-aeris-workspace-grid-r2",
  "/js/language/mastery-journal.js?release=20261219-aeris-workspace-grid-r2",
  "/js/language/quiz.js?release=20261219-aeris-workspace-grid-r2",
  "/js/language/speech.js?release=20261219-aeris-workspace-grid-r2",
  "/js/language/speech-rate.js?release=20261219-aeris-workspace-grid-r2",
  "/js/language/sync-adapter.js?release=20261219-aeris-workspace-grid-r2",
  "/js/language/wrong-book.js?release=20261219-aeris-workspace-grid-r2",
  "/js/membership/account.js?release=20261219-aeris-workspace-grid-r2",
  "/js/membership/plans.js?release=20261219-aeris-workspace-grid-r2",
  "/js/membership/recharge.js?release=20261219-aeris-workspace-grid-r2",
  "/js/admin/formatters.js?release=20261219-aeris-workspace-grid-r2",
  "/tools.js?release=20261219-aeris-workspace-grid-r2",
  "/js/tools/catalog.js?release=20261219-aeris-workspace-grid-r2",
  "/js/tools/file.js?release=20261219-aeris-workspace-grid-r2",
  "/js/tools/image.js?release=20261219-aeris-workspace-grid-r2",
  "/js/tools/random.js?release=20261219-aeris-workspace-grid-r2",
  "/js/tools/runner.js?release=20261219-aeris-workspace-grid-r2",
  "/js/tools/temporary.js?release=20261219-aeris-workspace-grid-r2",
  "/js/tools/text.js?release=20261219-aeris-workspace-grid-r2",
  "/workflows.js?release=20261219-aeris-workspace-grid-r2",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261219-aeris-workspace-grid-r2",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261219-aeris-workspace-grid-r2", "/js/core/feature-console.js?release=20261219-aeris-workspace-grid-r2");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261219-aeris-workspace-grid-r2");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261219-aeris-workspace-grid-r2");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261219-aeris-workspace-grid-r2", "/js/core/home-widget-data.js?release=20261219-aeris-workspace-grid-r2");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261219-aeris-workspace-grid-r2");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261219-aeris-workspace-grid-r2", "/js/core/parked-rows.js?release=20261219-aeris-workspace-grid-r2", "/js/core/dashboard.js?release=20261219-aeris-workspace-grid-r2", "/js/finance/format.js?release=20261219-aeris-workspace-grid-r2", "/js/tools/digest-worker.js?release=20261219-aeris-workspace-grid-r2");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261219-aeris-workspace-grid-r2",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-workspace-grid-r2",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261219-aeris-workspace-grid-r2"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261219-aeris-workspace-grid-r2", "/js/account/policy-page.js?release=20261219-aeris-workspace-grid-r2", "/js/account/policy-version.js?release=20261219-aeris-workspace-grid-r2", "/js/account/password-policy.js?release=20261219-aeris-workspace-grid-r2", "/js/account/password-fields.js?release=20261219-aeris-workspace-grid-r2"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261219-aeris-workspace-grid-r2"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261219-aeris-workspace-grid-r2",
  "/js/tools/room-client.js?release=20261219-aeris-workspace-grid-r2",
  "/js/tools/room-crypto.js?release=20261219-aeris-workspace-grid-r2",
  "/js/tools/room-media.js?release=20261219-aeris-workspace-grid-r2",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-workspace-grid-r2",
  "/js/tools/room.js?release=20261219-aeris-workspace-grid-r2",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261219-aeris-workspace-grid-r2",
  "/js/language/study-planner-view.js?release=20261219-aeris-workspace-grid-r2",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261219-aeris-workspace-grid-r2",
  "/share-entry.js?release=20261219-aeris-workspace-grid-r2",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261219-aeris-workspace-grid-r2"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261219-aeris-workspace-grid-r2",
  "/js/tools/workflow-automation.js?release=20261219-aeris-workspace-grid-r2",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261219-aeris-workspace-grid-r2",
  "/js/tools/catalog-locales.js?release=20261219-aeris-workspace-grid-r2",
  "/js/core/locale.js?release=20261219-aeris-workspace-grid-r2",
  "/js/core/messages.js?release=20261219-aeris-workspace-grid-r2",
  "/js/core/language-preference.js?release=20261219-aeris-workspace-grid-r2",
  "/js/core/i18n.js?release=20261219-aeris-workspace-grid-r2",
];
const TASK54_SHELL = [
  "/js/account/backup-envelope.js?release=20261219-aeris-workspace-grid-r2",
  "/js/account/security-copy.js?release=20261219-aeris-workspace-grid-r2",
  "/js/account/site-messages.js?release=20261219-aeris-workspace-grid-r2",
  "/js/admin/console.js?release=20261219-aeris-workspace-grid-r2",
  "/js/core/html.js?release=20261219-aeris-workspace-grid-r2",
  "/js/core/messages/features.js?release=20261219-aeris-workspace-grid-r2",
  "/js/core/messages/operations.js?release=20261219-aeris-workspace-grid-r2",
  "/js/core/messages/services.js?release=20261219-aeris-workspace-grid-r2",
  "/js/core/messages/workspace.js?release=20261219-aeris-workspace-grid-r2",
  "/js/core/offline-recovery.js?release=20261219-aeris-workspace-grid-r2",
  "/js/core/product-updates.js?release=20261219-aeris-workspace-grid-r2",
  "/js/core/public-trial.js?release=20261219-aeris-workspace-grid-r2",
  "/js/finance/ledger-model.js?release=20261219-aeris-workspace-grid-r2",
  "/js/language/practice.js?release=20261219-aeris-workspace-grid-r2",
  "/js/language/review.js?release=20261219-aeris-workspace-grid-r2",
  "/js/language/session-storage.js?release=20261219-aeris-workspace-grid-r2",
  "/js/language/study-dashboard.js?release=20261219-aeris-workspace-grid-r2",
  "/js/language/sync-controller.js?release=20261219-aeris-workspace-grid-r2",
  "/js/membership/checkout.js?release=20261219-aeris-workspace-grid-r2",
  "/js/tools/file-image-view.js?release=20261219-aeris-workspace-grid-r2",
  "/js/tools/random-view.js?release=20261219-aeris-workspace-grid-r2",
  "/js/tools/text-view.js?release=20261219-aeris-workspace-grid-r2",
  "/js/tools/workflow-edges.js?release=20261219-aeris-workspace-grid-r2",
  "/js/tools/workflow-io.js?release=20261219-aeris-workspace-grid-r2",
  "/js/tools/workflow-runner.js?release=20261219-aeris-workspace-grid-r2",
  "/js/transfer/queue.js?release=20261219-aeris-workspace-grid-r2",
];
const TASK57_SHELL = [
  "/js/core/entry-guard.js?release=20261219-aeris-workspace-grid-r2",
  "/assets/knowledge.css?release=20261219-aeris-workspace-grid-r2",
  "/assets/curriculum.css?release=20261219-aeris-workspace-grid-r2",
  "/assets/profile.css?release=20261219-aeris-workspace-grid-r2",
];
const TASK59_SHELL = ["/js/core/status-capsule.js?release=20261219-aeris-workspace-grid-r2"];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL, ...TASK54_SHELL, ...TASK57_SHELL, ...TASK59_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "38919c767babcd34f1f808cee9260e2dd90024a1e09636c9683b830899a847f2",
  "/index.html": "38919c767babcd34f1f808cee9260e2dd90024a1e09636c9683b830899a847f2",
  "/styles.css?release=20261219-aeris-workspace-grid-r2": "cb4dad7abefb9fbf6af98fd4777b810d191c4bb34cea4fda0b5e8378838e217e",
  "/product-ui.css?release=20261219-aeris-workspace-grid-r2": "423a4105acc7c67d77d6acd1e97811df628a342704f6d91a679aa266b17e2190",
  "/design-system.css?release=20261219-aeris-workspace-grid-r2": "b65c4fadf0f6b92115b8720e82a4f7f1d94a35472a215595a7b2dec5d0bba640",
  "/public-experience.css?release=20261219-aeris-workspace-grid-r2": "b4aa864de06416fa27b1eedb770012a758d7421acea75a4f41233a79e0b072f9",
  "/workspace-experience.css?release=20261219-aeris-workspace-grid-r2": "7ac92c4053cf42f05fd650749844a7a9626d1d33df69099caed3f8bb5e4b41c0",
  "/spatial-experience.css?release=20261219-aeris-workspace-grid-r2": "75585373d5cef233ff38b36b5bc53df38a8b1ecefc573e1b6b9971844d6430c6",
  "/changelog.js?release=20261219-aeris-workspace-grid-r2": "003a4cbea2493e7acca8102fa8b7762a416d34242257b1d25b8961842e7b0f12",
  "/learning-sync.js?release=20261219-aeris-workspace-grid-r2": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261219-aeris-workspace-grid-r2": "218fe335cff9b9f9ee240df3cd97be903aea60f292cab6153d824fdadf86f71c",
  "/js/core/api.js?release=20261219-aeris-workspace-grid-r2": "215eeb8f1188285ab6ef2a8786e07cf5f1d5aef2687f8f52d69605f7ee3a6147",
  "/js/core/changelog.js?release=20261219-aeris-workspace-grid-r2": "10b16b984190c5f0463911a804ec33646c6fee275199250ed8bb833da846c9e4",
  "/js/core/capabilities.js?release=20261219-aeris-workspace-grid-r2": "11fcdb5756b3649059cd597efb1eb6c0de62c72690687fe6646d1c9db06401ff",
  "/js/core/config.js?release=20261219-aeris-workspace-grid-r2": "7efc8a9a0039313e11c34d1d58fcd93c312ee45774d995cb3969f919cc4a1e1f",
  "/js/core/router.js?release=20261219-aeris-workspace-grid-r2": "706e76374c3253686669233aba056caf3052bd44a37f0250e67ae87e3f968bbb",
  "/js/core/session.js?release=20261219-aeris-workspace-grid-r2": "72db5ef04c98c3af3ff7296d679d856561798bb6eca263c3e7c6110688d19230",
  "/js/core/storage.js?release=20261219-aeris-workspace-grid-r2": "d7c7b0e8fd4c25b66dde04270d316759eff29742786f163bd9611dede56bb91a",
  "/js/core/ui.js?release=20261219-aeris-workspace-grid-r2": "76909f904121c8b4c65dfd52d0610e7bafbdea03849733fc6031dbc2b510f269",
  "/js/core/design-system.js?release=20261219-aeris-workspace-grid-r2": "cfcd92febb8542068b7d4e5a737e074862279b4866beacb2ff33db14d609192f",
  "/js/core/public-ui-policy.js?release=20261219-aeris-workspace-grid-r2": "3a66c42c30f2ff2610a27b3da079cc49efee1b84f907781ff7bbce30503a7b00",
  "/js/core/download.js?release=20261219-aeris-workspace-grid-r2": "70177d66d8c2958b5e88800c57ad95963a27e22ded544e5b30b29d75beda61ca",
  "/js/core/perf.js?release=20261219-aeris-workspace-grid-r2": "12a9b3f56c57f03c8d6dd376771abb00acf1b1251dc00e920fc128d60e356bf7",
  "/js/core/motion.js?release=20261219-aeris-workspace-grid-r2": "0cf8dc54794c3a0da4c84c82a792a38383db48627c3dec6fba220924df48d2c7",
  "/js/core/keyed-list.js?release=20261219-aeris-workspace-grid-r2": "d054ac4bce2860bc14c61fb9e90d8a678f8fd5a5ecf703e0717267916aacea65",
  "/js/core/public-experience.js?release=20261219-aeris-workspace-grid-r2": "ded901feb7a169b3497fca5b853d6f4c0c5d02fc268159894cf7aa14da821c58",
  "/js/finance/app.js?release=20261219-aeris-workspace-grid-r2": "3ba2aaab18c20aebc431275a94bd2f6a1e313edeaab7e0801c4b5636604c9662",
  "/js/finance/candidates.js?release=20261219-aeris-workspace-grid-r2": "22e37eb3b5350da4ae7eaf7a287d13be0ab92a7e7554fe9894215f4517268492",
  "/js/finance/disclosure.js?release=20261219-aeris-workspace-grid-r2": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261219-aeris-workspace-grid-r2": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261219-aeris-workspace-grid-r2": "d5199236bfcbdc10c527d08948c65e0549fb0584e2fbceb159c3cb2d4da10f26",
  "/js/transfer/updates.js?release=20261219-aeris-workspace-grid-r2": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261219-aeris-workspace-grid-r2": "73df551cda7cb551ddb2f665079845565fa22b0d9b91db59cd027bbd082b6943",
  "/js/language/history.js?release=20261219-aeris-workspace-grid-r2": "861e81819f56b9b32ebea84c1a4d4c0acd668f1e401a6a3ff494403526ce6727",
  "/js/language/pdf.js?release=20261219-aeris-workspace-grid-r2": "f7e5772d8fd3ed1754fa133b9876e9f4761ff16f151245d0aba835e6ad76db45",
  "/js/language/mastery.js?release=20261219-aeris-workspace-grid-r2": "868cc65dc6e33e5fafd6a20d1d3ea6fdfb0bc5bbecb120384f611da1f610eaeb",
  "/js/language/mastery-state.js?release=20261219-aeris-workspace-grid-r2": "b39dfb67bd10ba2a14dbaf4b9ebdfc8a39369c3bb10981340f6514ada3fc4514",
  "/js/language/mastery-journal.js?release=20261219-aeris-workspace-grid-r2": "745b5d2c3af33e1143fa2de0a7a57f025bfd3166c35236447ac0be3eceb80933",
  "/js/language/quiz.js?release=20261219-aeris-workspace-grid-r2": "a6836d7b01d725e08c320a24ae48febde44219c52deffd8aced9f3ab2bbbac15",
  "/js/language/speech.js?release=20261219-aeris-workspace-grid-r2": "a44dba31f7eb989665ac44e8d998afc6730fa84e875c6b56a693d5fd7e128782",
  "/js/language/speech-rate.js?release=20261219-aeris-workspace-grid-r2": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261219-aeris-workspace-grid-r2": "7d2560a1b7a3eb7ad2b6282f5b9888946449b0f97b3b0b8c1bb72b674a4c356d",
  "/js/language/wrong-book.js?release=20261219-aeris-workspace-grid-r2": "529dc6dfd887fafaae68fe48e4583c0e2a811af04b12a82a4eb59b6ff5ea9640",
  "/js/membership/account.js?release=20261219-aeris-workspace-grid-r2": "e78697fa1f47785815471eeeceb0a4a58205d96358cabe324121bb4b0339e7aa",
  "/js/membership/plans.js?release=20261219-aeris-workspace-grid-r2": "2c202985d16eb9363dd9494a47cc2b993e8be27675d59760ebfc0da2a6eaa9a5",
  "/js/membership/recharge.js?release=20261219-aeris-workspace-grid-r2": "0269859a606e0ae12188e6b4aace0a810e09c07772f2c751d0a25acd64fdb9ab",
  "/js/admin/formatters.js?release=20261219-aeris-workspace-grid-r2": "f49fc4ff9b6aa045cd8f25ef84b974dc4287059a17cfab3351e911f3c6c7c17f",
  "/tools.js?release=20261219-aeris-workspace-grid-r2": "fe6131169ddd85b43bf3adde7ee3b947053b9cbb4c60de0720d4ced23d3f0fa1",
  "/js/tools/catalog.js?release=20261219-aeris-workspace-grid-r2": "73ce171cecf5d5b7cd5d1866ba01693f9e71e84bb952977deddafdf5d036fcb4",
  "/js/tools/file.js?release=20261219-aeris-workspace-grid-r2": "0494e2250ee1bf94ec17336b087b8f771d3183ba96135a51bce120b42c3cfa17",
  "/js/tools/image.js?release=20261219-aeris-workspace-grid-r2": "d77fe273d0360d0ff48cfea7e5f479afedcac1364e7883e114fa8fb352765cd4",
  "/js/tools/random.js?release=20261219-aeris-workspace-grid-r2": "d3d9297afd730df475905497b97205cdf6768d01d96d602881bb9cdf97f55895",
  "/js/tools/runner.js?release=20261219-aeris-workspace-grid-r2": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261219-aeris-workspace-grid-r2": "4f15dcda2c41bf614973e1594a1894670b89030c32e0eec019c642a70d7a9d25",
  "/js/tools/text.js?release=20261219-aeris-workspace-grid-r2": "0e0abe00331be3246d07313adc8b19b8aec21219a9c46f5803c59f182501b365",
  "/workflows.js?release=20261219-aeris-workspace-grid-r2": "793e641b9d0350662594a1a951ffc342230bbf641f234cbbbfda6c5950be9aa8",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261219-aeris-workspace-grid-r2": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261219-aeris-workspace-grid-r2": "585324eae4e0479861bc2b4d30d90733a192f27949ab10486199d10564992e74",
  "/js/core/feature-console.js?release=20261219-aeris-workspace-grid-r2": "d747915d284d4a78be01decf6678c602867af2e41696ab9e5c06e86f1fd850ed",
  "/js/core/startup.js?release=20261219-aeris-workspace-grid-r2": "54be779915e4135f3e0918b4088f615a5ff18573d072d69a4bd1b41dd0c1d96c",
  "/js/core/home-widget-layout.js?release=20261219-aeris-workspace-grid-r2": "e0d669d00c5517c78973e5a3111ad3804f12178c6ae69f0c52f91dc7cca561ae",
  "/js/core/home-widgets.js?release=20261219-aeris-workspace-grid-r2": "d426cdcc04067a28e5c07ecb091deaaa6edb4ed077edfe6a126fc04860e192d5",
  "/js/core/home-widget-data.js?release=20261219-aeris-workspace-grid-r2": "bc2db45abe0731bfca812f0262de3ef124a4ad359e84be3bc06ab5af3b273e36",
  "/js/transfer/upload-part.js?release=20261219-aeris-workspace-grid-r2": "4ec89fc41c42ebc20e15787290837db04796ea4171de7e703edf497066f27533",
  "/js/core/lazy-controller.js?release=20261219-aeris-workspace-grid-r2": "05e1e819793b8230383baf3e10cc21ea3a777f94845389f411500fbfdf1695fd",
  "/js/core/parked-rows.js?release=20261219-aeris-workspace-grid-r2": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261219-aeris-workspace-grid-r2": "33f9c351b78b920063395fd4d3978cd1053686bbf548b16bdce09f17ade73260",
  "/js/finance/format.js?release=20261219-aeris-workspace-grid-r2": "8e697743516e7e2727ef90d625858cae8c691f577fe89c9b6d1f80c222d063c3",
  "/js/tools/digest-worker.js?release=20261219-aeris-workspace-grid-r2": "b71078dc545599edd3d51f82c50de21b7ac2d0c761d4d3ffe216033f2a7551b5",
  "/js/language/wrong-review.js?release=20261219-aeris-workspace-grid-r2": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-workspace-grid-r2": "f04412f1d08aff954b639bf0ad1d994cb8db5f9ca5004f8866752d6252528e41",
  "/js/finance/money.js?release=20261219-aeris-workspace-grid-r2": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261219-aeris-workspace-grid-r2": "92dc0f12508229133093a0efc57b9cb162cfd77b49ea6e891a7f7eac702f2c1a",
  "/js/account/policy-page.js?release=20261219-aeris-workspace-grid-r2": "4a024dc23e79044320b67e2ae04dd25ad5476ad916a6be76753751ed56c6b3be",
  "/js/account/policy-version.js?release=20261219-aeris-workspace-grid-r2": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261219-aeris-workspace-grid-r2": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261219-aeris-workspace-grid-r2": "9621c9191b38fdb7d06bcd2493088135a57d5c7125414cadd9869d347ec2353b",
  "/js/core/home-preferences.js?release=20261219-aeris-workspace-grid-r2": "d45d872c73449a01d62a52bdcef4b0a9a8ab8d68f71565c0e0133862877af6b8",
  "/js/tools/room-store.js?release=20261219-aeris-workspace-grid-r2": "6efae1a15d7e75d9d3a0fdf2fb9e3c9145679905ec2fadac7aa7be38011ff9a2",
  "/js/tools/room-client.js?release=20261219-aeris-workspace-grid-r2": "73127df522ba932a91eaf37c86e2782da8000782e0365a2d94d10f50f6b96853",
  "/js/tools/room-crypto.js?release=20261219-aeris-workspace-grid-r2": "b1ac4c81f9f031c81da55cbbb891c1e226dbcba140162b60224d46d257ee0337",
  "/js/tools/room-media.js?release=20261219-aeris-workspace-grid-r2": "9ed623bd6f8aaca7576007753c116e2b18127ebd2f4a3481e331a007fd644ae6",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-workspace-grid-r2": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261219-aeris-workspace-grid-r2": "b6b551275252414ccb60457c59b60aac201c03c4fa8402b7fe7ebe95d25035e8",
  "/js/language/study-plan.js?release=20261219-aeris-workspace-grid-r2": "b7b3bd32fa7ddc0ea84197fe82294a19ca1cf25b32f0c8e65b71ee822ce8d00e",
  "/js/language/study-planner-view.js?release=20261219-aeris-workspace-grid-r2": "f40203feb4f740581a36190ce0711443f52009f0275a414dcecf9e68b20a4d05",
  "/js/tools/share-viewer.js?release=20261219-aeris-workspace-grid-r2": "442fb5f4f132f3551aa12febc983f356867056e242544447f038eb6433942280",
  "/share-entry.js?release=20261219-aeris-workspace-grid-r2": "3b2b5177836c59c6106fba05e8c0f1896a16c0c83fc9579f0ea978c4d8dcc097",
  "/js/language/pk.js?release=20261219-aeris-workspace-grid-r2": "9e0a4c78ceb7e7704824743bd0b3c10fe4fe5642314863e80dcd645108702203",
  "/js/tools/workflow-rule.js?release=20261219-aeris-workspace-grid-r2": "9b767d702aafb0cfb3926fb17e49dafc229399e3bf7659743a543dfdf057a313",
  "/js/tools/workflow-automation.js?release=20261219-aeris-workspace-grid-r2": "e6ed380ac2f8685e23b298f920a390b336c92d53bc54b62a6a817d3a18c8cdb0",
  "/js/account/event-copy.js?release=20261219-aeris-workspace-grid-r2": "ae514b28cadecf09b16ca415fe57ad78bde61420be3683a16fba36e96d3866e8",
  "/js/tools/catalog-locales.js?release=20261219-aeris-workspace-grid-r2": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261219-aeris-workspace-grid-r2": "04acf6668035557d9071b6392af6f46ee1760d3e2d72aeb72744ffc00c868ab3",
  "/js/core/messages.js?release=20261219-aeris-workspace-grid-r2": "d14972066a0417d3262a70ddc0574ba64f1f81e81af142a4ad620b59f74bd267",
  "/js/core/language-preference.js?release=20261219-aeris-workspace-grid-r2": "9c994757d4b9a76d9be3ef9c2850256cd781ba4560814367ee029cdc45ac9a8e",
  "/js/core/i18n.js?release=20261219-aeris-workspace-grid-r2": "6da78add875a66818f173edc3a351b29934044e691f12b26205e10e10e6738c7",
  "/js/account/backup-envelope.js?release=20261219-aeris-workspace-grid-r2": "89c8395e82ae8d58a434960c483f87afaf61f0b8e11a1208380f60afffa318a8",
  "/js/account/security-copy.js?release=20261219-aeris-workspace-grid-r2": "dd1c6bbd81bf954e208a32a485d01b23d32821658c6f342d68011ff7419b8fdc",
  "/js/account/site-messages.js?release=20261219-aeris-workspace-grid-r2": "620d754490362254e010bb59f0c9c3f455bbc768419c4480519f10b7cbe2640f",
  "/js/admin/console.js?release=20261219-aeris-workspace-grid-r2": "7e94052a8cb592486ae35f5bc849c802bd007e83c23fc7faad29cf59b3a7ff7a",
  "/js/core/html.js?release=20261219-aeris-workspace-grid-r2": "2e58d0cc769cae7239a37731fe7bae080503b4fb7df170d97cf2704f46c60944",
  "/js/core/messages/features.js?release=20261219-aeris-workspace-grid-r2": "5e20ba6484696a5e84d8ce602c50951258e4d318a5e2c407426336944e3f6322",
  "/js/core/messages/operations.js?release=20261219-aeris-workspace-grid-r2": "50660c36bfc9040cebe6430555b30b78f2a401ac08274526c4375e8aacb833e2",
  "/js/core/messages/services.js?release=20261219-aeris-workspace-grid-r2": "5e0fce1b47c9bb2fc13e22113b3dc1708b85e81168cdf51aca1485ad7ff31025",
  "/js/core/messages/workspace.js?release=20261219-aeris-workspace-grid-r2": "9f38cdf5e371fb95e148f0a77b078da3fc1e54c785aa8a5d309fe1d68b3fd349",
  "/js/core/offline-recovery.js?release=20261219-aeris-workspace-grid-r2": "5d0102b216ab6ddd701c4059bb13df5639b3522d06a8371c0a681a2df1adb279",
  "/js/core/product-updates.js?release=20261219-aeris-workspace-grid-r2": "cc6d914bbdaab1e7f724645aa594ddd19580d1339709a8c6442bbb549f4fbe0a",
  "/js/core/public-trial.js?release=20261219-aeris-workspace-grid-r2": "63fba09685d0020bf7e927b18e02bf8548b7ec9c0f4706058516e9d981c60037",
  "/js/finance/ledger-model.js?release=20261219-aeris-workspace-grid-r2": "84f3a4062788c15e37ac6496acd9ccdf021b92e62e78f8db733e2fd3f3041e09",
  "/js/language/practice.js?release=20261219-aeris-workspace-grid-r2": "839daad4378c96596aaa76b354f80cdc7a4122fd8cb215f23ee25d5186450352",
  "/js/language/review.js?release=20261219-aeris-workspace-grid-r2": "31671ad032987106fe248d09836c9143a2465cc5fc47b2aa83cae08220e411ec",
  "/js/language/session-storage.js?release=20261219-aeris-workspace-grid-r2": "5331e318cd928acd23a3cf6b52e7d3890b35181da9d6fb83efd9f95d4f8c72d7",
  "/js/language/study-dashboard.js?release=20261219-aeris-workspace-grid-r2": "35d02a327c7041c0f882320b2bd91d35e6dd2a0ba877d6921eddf3f058f26186",
  "/js/language/sync-controller.js?release=20261219-aeris-workspace-grid-r2": "de307056954ce694dd3ea4f4492177977f578b45158c5214b0d3889ab11eac00",
  "/js/membership/checkout.js?release=20261219-aeris-workspace-grid-r2": "29937ea64fe2bd673d9667343bae109eb903ebedd5ca9b8e39b62a15580ed312",
  "/js/tools/file-image-view.js?release=20261219-aeris-workspace-grid-r2": "b05e61926d2808031a9b1a1cf5b22059f7c7d3a16e5e6290a087daec9d9fb5c3",
  "/js/tools/random-view.js?release=20261219-aeris-workspace-grid-r2": "79b8b2d98b6bbafe2c8b7e3b607a077441cd2344ec6ad61ba20f700479e19d8e",
  "/js/tools/text-view.js?release=20261219-aeris-workspace-grid-r2": "87c4d5e306af871af0539ac9149c554a5e09aca177b2d116a89c74998bdafb2f",
  "/js/tools/workflow-edges.js?release=20261219-aeris-workspace-grid-r2": "73ce3410cb61fb2ddc09f252eff3d346c798ecdf8279d1c83cc2df5c4e91b748",
  "/js/tools/workflow-io.js?release=20261219-aeris-workspace-grid-r2": "811188f24f3f38f4d2b4eecb0f23a1cc503e9ad58ff6b78ad2a94ce3f12d0d3c",
  "/js/tools/workflow-runner.js?release=20261219-aeris-workspace-grid-r2": "abe42a6a0b12d872a8568c5904db86f7981b109bbba13f655665d37ed594aa45",
  "/js/transfer/queue.js?release=20261219-aeris-workspace-grid-r2": "806ad0e094c879242b7b4be97f598c39d5021e516e8b2b9712c8f5e8da96c5ca",
  "/js/core/entry-guard.js?release=20261219-aeris-workspace-grid-r2": "c7b18569fbbbd0ef79ce1fc90671ff36eadc0c82daf6a8c24b6c78935a26fc17",
  "/assets/knowledge.css?release=20261219-aeris-workspace-grid-r2": "7215540826736af0699450ebde1641a5a97c9c24a6e4b4046afc60bbe7a58ec7",
  "/assets/curriculum.css?release=20261219-aeris-workspace-grid-r2": "e6bcab389fbaaf72e23a2ecbe04f3a0ea96aa6369e3d0c719e43eae4184c98c4",
  "/assets/profile.css?release=20261219-aeris-workspace-grid-r2": "832612419e4af339c82b60637f2c9db88fefdd3e36ba762f00c3a951ed122740",
  "/js/core/status-capsule.js?release=20261219-aeris-workspace-grid-r2": "506f661f098e031889c438ae5781d8561a15bb1cd79945160d81f28fd5f384c1"
});
const PUBLICATION_HASH = "08e58a2d8178e387f0a511c13945adab38ab90013a7a60b2d016da5d7d60ec67";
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
