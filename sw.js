const CACHE = "wyj-shell-20261219-aeris-workspace-grid-es-modules";
const RELEASE = "20261219-aeris-workspace-grid";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261219-aeris-workspace-grid",
  "/product-ui.css?release=20261219-aeris-workspace-grid",
  "/design-system.css?release=20261219-aeris-workspace-grid",
  "/public-experience.css?release=20261219-aeris-workspace-grid",
  "/workspace-experience.css?release=20261219-aeris-workspace-grid",
  "/spatial-experience.css?release=20261219-aeris-workspace-grid",
  "/changelog.js?release=20261219-aeris-workspace-grid",
  "/learning-sync.js?release=20261219-aeris-workspace-grid",
  "/app.js?release=20261219-aeris-workspace-grid",
  "/js/core/api.js?release=20261219-aeris-workspace-grid",
  "/js/core/changelog.js?release=20261219-aeris-workspace-grid",
  "/js/core/capabilities.js?release=20261219-aeris-workspace-grid",
  "/js/core/config.js?release=20261219-aeris-workspace-grid",
  "/js/core/router.js?release=20261219-aeris-workspace-grid",
  "/js/core/session.js?release=20261219-aeris-workspace-grid",
  "/js/core/storage.js?release=20261219-aeris-workspace-grid",
  "/js/core/ui.js?release=20261219-aeris-workspace-grid",
  "/js/core/design-system.js?release=20261219-aeris-workspace-grid",
  "/js/core/public-ui-policy.js?release=20261219-aeris-workspace-grid",
  "/js/core/download.js?release=20261219-aeris-workspace-grid",
  "/js/core/perf.js?release=20261219-aeris-workspace-grid",
  "/js/core/motion.js?release=20261219-aeris-workspace-grid",
  "/js/core/keyed-list.js?release=20261219-aeris-workspace-grid",
  "/js/core/public-experience.js?release=20261219-aeris-workspace-grid",
  "/favicon.ico?release=20261219-aeris-workspace-grid",
  "/assets/brand/favicon-32.png?release=20261219-aeris-workspace-grid",
  "/assets/brand/apple-touch-icon.png?release=20261219-aeris-workspace-grid",
  "/assets/brand/aeris-maskable-512.png?release=20261219-aeris-workspace-grid",
  "/assets/brand/aeris-lockup.png?release=20261219-aeris-workspace-grid",
  "/icon-192.png?release=20261219-aeris-workspace-grid",
  "/icon-512.png?release=20261219-aeris-workspace-grid",
  "/js/finance/app.js?release=20261219-aeris-workspace-grid",
  "/js/finance/candidates.js?release=20261219-aeris-workspace-grid",
  "/js/finance/disclosure.js?release=20261219-aeris-workspace-grid",
  "/js/finance/notification-ledger.js?release=20261219-aeris-workspace-grid",
  "/js/transfer/app.js?release=20261219-aeris-workspace-grid",
  "/js/transfer/updates.js?release=20261219-aeris-workspace-grid",
  "/js/language/achievements.js?release=20261219-aeris-workspace-grid",
  "/js/language/history.js?release=20261219-aeris-workspace-grid",
  "/js/language/pdf.js?release=20261219-aeris-workspace-grid",
  "/js/language/mastery.js?release=20261219-aeris-workspace-grid",
  "/js/language/mastery-state.js?release=20261219-aeris-workspace-grid",
  "/js/language/mastery-journal.js?release=20261219-aeris-workspace-grid",
  "/js/language/quiz.js?release=20261219-aeris-workspace-grid",
  "/js/language/speech.js?release=20261219-aeris-workspace-grid",
  "/js/language/speech-rate.js?release=20261219-aeris-workspace-grid",
  "/js/language/sync-adapter.js?release=20261219-aeris-workspace-grid",
  "/js/language/wrong-book.js?release=20261219-aeris-workspace-grid",
  "/js/membership/account.js?release=20261219-aeris-workspace-grid",
  "/js/membership/plans.js?release=20261219-aeris-workspace-grid",
  "/js/membership/recharge.js?release=20261219-aeris-workspace-grid",
  "/js/admin/formatters.js?release=20261219-aeris-workspace-grid",
  "/tools.js?release=20261219-aeris-workspace-grid",
  "/js/tools/catalog.js?release=20261219-aeris-workspace-grid",
  "/js/tools/file.js?release=20261219-aeris-workspace-grid",
  "/js/tools/image.js?release=20261219-aeris-workspace-grid",
  "/js/tools/random.js?release=20261219-aeris-workspace-grid",
  "/js/tools/runner.js?release=20261219-aeris-workspace-grid",
  "/js/tools/temporary.js?release=20261219-aeris-workspace-grid",
  "/js/tools/text.js?release=20261219-aeris-workspace-grid",
  "/workflows.js?release=20261219-aeris-workspace-grid",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261219-aeris-workspace-grid",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261219-aeris-workspace-grid", "/js/core/feature-console.js?release=20261219-aeris-workspace-grid");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261219-aeris-workspace-grid");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261219-aeris-workspace-grid");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261219-aeris-workspace-grid", "/js/core/home-widget-data.js?release=20261219-aeris-workspace-grid");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261219-aeris-workspace-grid");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261219-aeris-workspace-grid", "/js/core/parked-rows.js?release=20261219-aeris-workspace-grid", "/js/core/dashboard.js?release=20261219-aeris-workspace-grid", "/js/finance/format.js?release=20261219-aeris-workspace-grid", "/js/tools/digest-worker.js?release=20261219-aeris-workspace-grid");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261219-aeris-workspace-grid",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-workspace-grid",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261219-aeris-workspace-grid"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261219-aeris-workspace-grid", "/js/account/policy-page.js?release=20261219-aeris-workspace-grid", "/js/account/policy-version.js?release=20261219-aeris-workspace-grid", "/js/account/password-policy.js?release=20261219-aeris-workspace-grid", "/js/account/password-fields.js?release=20261219-aeris-workspace-grid"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261219-aeris-workspace-grid"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261219-aeris-workspace-grid",
  "/js/tools/room-client.js?release=20261219-aeris-workspace-grid",
  "/js/tools/room-crypto.js?release=20261219-aeris-workspace-grid",
  "/js/tools/room-media.js?release=20261219-aeris-workspace-grid",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-workspace-grid",
  "/js/tools/room.js?release=20261219-aeris-workspace-grid",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261219-aeris-workspace-grid",
  "/js/language/study-planner-view.js?release=20261219-aeris-workspace-grid",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261219-aeris-workspace-grid",
  "/share-entry.js?release=20261219-aeris-workspace-grid",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261219-aeris-workspace-grid"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261219-aeris-workspace-grid",
  "/js/tools/workflow-automation.js?release=20261219-aeris-workspace-grid",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261219-aeris-workspace-grid",
  "/js/tools/catalog-locales.js?release=20261219-aeris-workspace-grid",
  "/js/core/locale.js?release=20261219-aeris-workspace-grid",
  "/js/core/messages.js?release=20261219-aeris-workspace-grid",
  "/js/core/language-preference.js?release=20261219-aeris-workspace-grid",
  "/js/core/i18n.js?release=20261219-aeris-workspace-grid",
];
const TASK54_SHELL = [
  "/js/account/backup-envelope.js?release=20261219-aeris-workspace-grid",
  "/js/account/security-copy.js?release=20261219-aeris-workspace-grid",
  "/js/account/site-messages.js?release=20261219-aeris-workspace-grid",
  "/js/admin/console.js?release=20261219-aeris-workspace-grid",
  "/js/core/html.js?release=20261219-aeris-workspace-grid",
  "/js/core/messages/features.js?release=20261219-aeris-workspace-grid",
  "/js/core/messages/operations.js?release=20261219-aeris-workspace-grid",
  "/js/core/messages/services.js?release=20261219-aeris-workspace-grid",
  "/js/core/messages/workspace.js?release=20261219-aeris-workspace-grid",
  "/js/core/offline-recovery.js?release=20261219-aeris-workspace-grid",
  "/js/core/product-updates.js?release=20261219-aeris-workspace-grid",
  "/js/core/public-trial.js?release=20261219-aeris-workspace-grid",
  "/js/finance/ledger-model.js?release=20261219-aeris-workspace-grid",
  "/js/language/practice.js?release=20261219-aeris-workspace-grid",
  "/js/language/review.js?release=20261219-aeris-workspace-grid",
  "/js/language/session-storage.js?release=20261219-aeris-workspace-grid",
  "/js/language/study-dashboard.js?release=20261219-aeris-workspace-grid",
  "/js/language/sync-controller.js?release=20261219-aeris-workspace-grid",
  "/js/membership/checkout.js?release=20261219-aeris-workspace-grid",
  "/js/tools/file-image-view.js?release=20261219-aeris-workspace-grid",
  "/js/tools/random-view.js?release=20261219-aeris-workspace-grid",
  "/js/tools/text-view.js?release=20261219-aeris-workspace-grid",
  "/js/tools/workflow-edges.js?release=20261219-aeris-workspace-grid",
  "/js/tools/workflow-io.js?release=20261219-aeris-workspace-grid",
  "/js/tools/workflow-runner.js?release=20261219-aeris-workspace-grid",
  "/js/transfer/queue.js?release=20261219-aeris-workspace-grid",
];
const TASK57_SHELL = [
  "/js/core/entry-guard.js?release=20261219-aeris-workspace-grid",
  "/assets/knowledge.css?release=20261219-aeris-workspace-grid",
  "/assets/curriculum.css?release=20261219-aeris-workspace-grid",
  "/assets/profile.css?release=20261219-aeris-workspace-grid",
];
const TASK59_SHELL = ["/js/core/status-capsule.js?release=20261219-aeris-workspace-grid"];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL, ...TASK54_SHELL, ...TASK57_SHELL, ...TASK59_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "972b154500a55603d56b6036f6be8ec3db297d56c7f95305b27ca18ca1adef68",
  "/index.html": "972b154500a55603d56b6036f6be8ec3db297d56c7f95305b27ca18ca1adef68",
  "/styles.css?release=20261219-aeris-workspace-grid": "cb4dad7abefb9fbf6af98fd4777b810d191c4bb34cea4fda0b5e8378838e217e",
  "/product-ui.css?release=20261219-aeris-workspace-grid": "83e7f06f0c8dfe2fd908b954e04482e26ce12a31d99c3fa1e8992f33bd291b86",
  "/design-system.css?release=20261219-aeris-workspace-grid": "b65c4fadf0f6b92115b8720e82a4f7f1d94a35472a215595a7b2dec5d0bba640",
  "/public-experience.css?release=20261219-aeris-workspace-grid": "b4aa864de06416fa27b1eedb770012a758d7421acea75a4f41233a79e0b072f9",
  "/workspace-experience.css?release=20261219-aeris-workspace-grid": "6e8f1f3275875ef20551b296be394f2f34e111b1925624c2d2206452e29658c4",
  "/spatial-experience.css?release=20261219-aeris-workspace-grid": "dd114fd611c2638f7c6eda2d8b8a312f173001540a8ac2f078d8e717b5c6b466",
  "/changelog.js?release=20261219-aeris-workspace-grid": "003a4cbea2493e7acca8102fa8b7762a416d34242257b1d25b8961842e7b0f12",
  "/learning-sync.js?release=20261219-aeris-workspace-grid": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261219-aeris-workspace-grid": "3f52d84f0c339e3b81e39ab4d9b2fceacb53450a5651f035ccf364643dbaf806",
  "/js/core/api.js?release=20261219-aeris-workspace-grid": "dd53b901c66258d744a7f1e7aa4065c7bd0b0d59e60bac92d53006fe254d0c94",
  "/js/core/changelog.js?release=20261219-aeris-workspace-grid": "669d0564fc910463db5183cbddf3605289f4101c49edc5d55d7211bbe89a0811",
  "/js/core/capabilities.js?release=20261219-aeris-workspace-grid": "b292549cef1ab4bf1c6075c8d22b2f173a2b130ac459aa2db102faed7fdca0d7",
  "/js/core/config.js?release=20261219-aeris-workspace-grid": "a51f9d804755ca8545ab16e56938bde4aeef5b40a62aa98cb58d1e5d98aef591",
  "/js/core/router.js?release=20261219-aeris-workspace-grid": "706e76374c3253686669233aba056caf3052bd44a37f0250e67ae87e3f968bbb",
  "/js/core/session.js?release=20261219-aeris-workspace-grid": "f10af7bd86ff90432d052fbeca52f4b329c1277ea07dca5774a19d316a49ec6b",
  "/js/core/storage.js?release=20261219-aeris-workspace-grid": "fe9ea495f275b867da8d06bb2c47e91e342f0fd36d982900dc8d08b663c86076",
  "/js/core/ui.js?release=20261219-aeris-workspace-grid": "4928e1c64d4620a774b9519a097ad2af8220eb2001496a9260a2f5665ecb23a5",
  "/js/core/design-system.js?release=20261219-aeris-workspace-grid": "ca1dfaa710f6819957dce7e22c0a93be65701cb91e9be249f06bb8e73732d7dd",
  "/js/core/public-ui-policy.js?release=20261219-aeris-workspace-grid": "17b5924dd1816259690c81a4f961f58b3ec6daeac48eecef5d56013f8fde9545",
  "/js/core/download.js?release=20261219-aeris-workspace-grid": "5cae906aad95c4ae94b55f8c679cf987b9fc708d1f1a94e23db842b8f14b3f57",
  "/js/core/perf.js?release=20261219-aeris-workspace-grid": "13508314f031427cdece3299739059ac4ada64e1ccff49a36a0f77fd3f8c21e8",
  "/js/core/motion.js?release=20261219-aeris-workspace-grid": "6fed2d81759dcdd9661354023f1b7c42b1a6881e8a2305e7e28df0215113e692",
  "/js/core/keyed-list.js?release=20261219-aeris-workspace-grid": "0b2b37a9b57dc6fcdac3822c82159c0fe21e51f359b9c5c470174c15b2b1e5b0",
  "/js/core/public-experience.js?release=20261219-aeris-workspace-grid": "f31e58ae2c1480cccf3195ad53aa222dbb625786e82327848702ffe56d77e693",
  "/js/finance/app.js?release=20261219-aeris-workspace-grid": "78ee98ffb6ce7e54670c3a6771095511dacc469de4700daf4707ef1c99bae397",
  "/js/finance/candidates.js?release=20261219-aeris-workspace-grid": "d33ba60d871bbd9e42b36c21ca5300f0545b7e088407abe33b721ccb0c2b32ee",
  "/js/finance/disclosure.js?release=20261219-aeris-workspace-grid": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261219-aeris-workspace-grid": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261219-aeris-workspace-grid": "a893b7fdcae734fd2ee7cb84dbafc56fb027008232ed1911cfb803712fb62589",
  "/js/transfer/updates.js?release=20261219-aeris-workspace-grid": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261219-aeris-workspace-grid": "5a7728b96450d79f14be4184c6513a821fb3b8f029d2c6c4125b61d021a8248d",
  "/js/language/history.js?release=20261219-aeris-workspace-grid": "a90e710e7b019f89dc77dd091784803fd53f8f5b1a9efdb010451014a6262c34",
  "/js/language/pdf.js?release=20261219-aeris-workspace-grid": "bd88f29cf4fb5820b704cea241836086103346a7b518edd2b57a8ab4ad8eedee",
  "/js/language/mastery.js?release=20261219-aeris-workspace-grid": "105ff214c8ef679df0470058d76024325900ee221d39810511b71f29a12b52b7",
  "/js/language/mastery-state.js?release=20261219-aeris-workspace-grid": "2016d00e7fb4939df7b9d718ff3eba408e1b38b8a51037d413137d3c28e0002f",
  "/js/language/mastery-journal.js?release=20261219-aeris-workspace-grid": "ffb362e64a350a215cd2b23a6c5ff2d3b112597e42c43f5c55809ba96e76642c",
  "/js/language/quiz.js?release=20261219-aeris-workspace-grid": "82371c51d1b52d2b40911c10600cb6ade8ef915a43437e8cb6a67db17ec0929f",
  "/js/language/speech.js?release=20261219-aeris-workspace-grid": "9f6ab5c156e65d13ca4d2ebf7b81caf17f6f611239a28ef9bdea90e712d3a297",
  "/js/language/speech-rate.js?release=20261219-aeris-workspace-grid": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261219-aeris-workspace-grid": "7b7a406745193a5d7be835edf32bd4b5027099ad4e2c31dbb88288990a05b26b",
  "/js/language/wrong-book.js?release=20261219-aeris-workspace-grid": "68ec800dd82bb6ef010e228ab7246dff36e56a6603b63911d5251612bc1ee15d",
  "/js/membership/account.js?release=20261219-aeris-workspace-grid": "cca7e97936564eeef89b25b81d48bd8d11d6a3ca39a8eae0b130b1c60bc68eee",
  "/js/membership/plans.js?release=20261219-aeris-workspace-grid": "215ac93e27e3d77f56e3fab48cb5f54ed93287aa8e3b4f372456a6159a11d8bb",
  "/js/membership/recharge.js?release=20261219-aeris-workspace-grid": "c34f10478d5f09c920b5579e96dedd8414d96b4bb4c63a289ec959d6255f9341",
  "/js/admin/formatters.js?release=20261219-aeris-workspace-grid": "5993f73720468c970023b165c225e6508bc47da27c6602270fadf1b57067fe11",
  "/tools.js?release=20261219-aeris-workspace-grid": "1f8104596f09b883a4432f2f226dcd5e67641d7317aea34651099a23ff0c23cd",
  "/js/tools/catalog.js?release=20261219-aeris-workspace-grid": "730305ee173ce36a750b4db829c0f2237b15bacf32e58feb275e1025f813b9da",
  "/js/tools/file.js?release=20261219-aeris-workspace-grid": "85a7b0e8df0369bef9d431c05dc9653bc9f2012909ca01faeb26e464c0f4457f",
  "/js/tools/image.js?release=20261219-aeris-workspace-grid": "92aae6695611abc9ff5fd67e08399d27508bbe773ae405ec02fbf69fc7a503e8",
  "/js/tools/random.js?release=20261219-aeris-workspace-grid": "59c5aedf52adec5b0e7d317792b6ca98bd25ff8db11af82c8887dbbb7ec83131",
  "/js/tools/runner.js?release=20261219-aeris-workspace-grid": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261219-aeris-workspace-grid": "a692fae3230e78bb310cd2cfd2b4a8b83c0c4d12332f256e8746c71b2c041c2c",
  "/js/tools/text.js?release=20261219-aeris-workspace-grid": "e6b0cfa75da951f255d7a59b3cc89281e2a46da75b1d030089786a709d2ca37c",
  "/workflows.js?release=20261219-aeris-workspace-grid": "765b1aa8870d4a659ddce93b9a0481911a15b1740735d3bd93ebcd8798a09cb1",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261219-aeris-workspace-grid": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261219-aeris-workspace-grid": "5113079976193caf129caa845b26b80fc969919397bbe2d7c21b7346e0ac985f",
  "/js/core/feature-console.js?release=20261219-aeris-workspace-grid": "53b5658683b17d92f670d3b0e94971ad5c6132f11bb6eba89f2aa7e3b5ebde92",
  "/js/core/startup.js?release=20261219-aeris-workspace-grid": "68ec1e9bd21be44775553a9d5ad56eab7e1eb5a0f383f744fbb77329f3073b6b",
  "/js/core/home-widget-layout.js?release=20261219-aeris-workspace-grid": "21804383206a1a431ee589c4768653f823d7ff5f8181b355d1f04e85d2412291",
  "/js/core/home-widgets.js?release=20261219-aeris-workspace-grid": "487dc7181c52ec0248202fdf9d1447e36b7b5f231e802d21d76c1eec7bc4cfbc",
  "/js/core/home-widget-data.js?release=20261219-aeris-workspace-grid": "58120785abbbf5b46350909ca0979ae3ac3f07ed6a8157f6a3faf12d74b2489f",
  "/js/transfer/upload-part.js?release=20261219-aeris-workspace-grid": "36380641901b36d98c0aa3292435bff567f21689c5532a3d809d3d2ecd58207a",
  "/js/core/lazy-controller.js?release=20261219-aeris-workspace-grid": "05e1e819793b8230383baf3e10cc21ea3a777f94845389f411500fbfdf1695fd",
  "/js/core/parked-rows.js?release=20261219-aeris-workspace-grid": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261219-aeris-workspace-grid": "83530bdee1270464ae15fd7bd7aa457bfd1d115677f131633e453617c80f5f9e",
  "/js/finance/format.js?release=20261219-aeris-workspace-grid": "b6ea56ea13c6779087ddae0b5c2870ea06b3edb99b079df01a336d80cc5e9efc",
  "/js/tools/digest-worker.js?release=20261219-aeris-workspace-grid": "925069f09eae57203cb96147d4300d746033bee9e21c238a55adfcbb2b3fdac1",
  "/js/language/wrong-review.js?release=20261219-aeris-workspace-grid": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-workspace-grid": "e0d67a2fd6342e2bf49f4ee78b915c90675254424321c98542316df49101c608",
  "/js/finance/money.js?release=20261219-aeris-workspace-grid": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261219-aeris-workspace-grid": "591a6096ddc0715840fac3fd5844d2b43427e2762137460f3e35acf0c2fce3dc",
  "/js/account/policy-page.js?release=20261219-aeris-workspace-grid": "22aa188a23d3d139034fb08cd32e0ec3af97bebdfce6463487d284593b58d844",
  "/js/account/policy-version.js?release=20261219-aeris-workspace-grid": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261219-aeris-workspace-grid": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261219-aeris-workspace-grid": "fd5913981821883c668579339d8f4defb151792482d167e0bc501e43fcf225be",
  "/js/core/home-preferences.js?release=20261219-aeris-workspace-grid": "8ca4ddec34dba2c7711a9416f15a085ddf3803e9d7378fbd060683c44b9fa694",
  "/js/tools/room-store.js?release=20261219-aeris-workspace-grid": "64b065992c2ee7aff7538a3b4851508f74032f554eb3859ebc64e08ce20d4c88",
  "/js/tools/room-client.js?release=20261219-aeris-workspace-grid": "e0b20f847f04138137f0885cb9ab27c71477434c2b2c37f5201198653e7c9cd7",
  "/js/tools/room-crypto.js?release=20261219-aeris-workspace-grid": "f4bed9a51cf7696757a12790e6806b667bad98f6b27c4805815a9c814f34f27e",
  "/js/tools/room-media.js?release=20261219-aeris-workspace-grid": "b63de22f37e9c0fd4174b6b5906a03fd4ff9a7020cc5041efd8301bb2dee0bb5",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-workspace-grid": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261219-aeris-workspace-grid": "eeb115ba413533644aa9612b58d786db9cd37515919d2dc3b3fa9756511067f0",
  "/js/language/study-plan.js?release=20261219-aeris-workspace-grid": "38681452ccfb5d02ca590c763ef793abd738158d337a07d29cd0ecd684ac1245",
  "/js/language/study-planner-view.js?release=20261219-aeris-workspace-grid": "719111f8c6f8586c655e166a4ba61c5ca92f251b00d970faa0dab5cfe9f0cd30",
  "/js/tools/share-viewer.js?release=20261219-aeris-workspace-grid": "f1b31549ec448863055bc67dad46b7d4485640574074ff826fe780a6dbfbc7b2",
  "/share-entry.js?release=20261219-aeris-workspace-grid": "5f4b016126b2f14fdd272703f2bf673f5fd229583b45a4e88b9656610adcdd46",
  "/js/language/pk.js?release=20261219-aeris-workspace-grid": "aab8fb1bedd227f7bf025cfdfa726777581adda6485eb2e00c31ae27409bdea4",
  "/js/tools/workflow-rule.js?release=20261219-aeris-workspace-grid": "09ed10d074ae5e5fce2ea1e1e8606b531099630bb59982519028e42300b6d1ad",
  "/js/tools/workflow-automation.js?release=20261219-aeris-workspace-grid": "9cabd80b06ea6743f9f40413b7254c3f24c788629da780f9355e580f60ed2ea9",
  "/js/account/event-copy.js?release=20261219-aeris-workspace-grid": "57f15a36acb6b6379e81397e41e6b62ce0fa547aeeb397a7c2d7cae8cc6aafa0",
  "/js/tools/catalog-locales.js?release=20261219-aeris-workspace-grid": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261219-aeris-workspace-grid": "04acf6668035557d9071b6392af6f46ee1760d3e2d72aeb72744ffc00c868ab3",
  "/js/core/messages.js?release=20261219-aeris-workspace-grid": "8955b7802aff3c7462276d736c7603d74c2eb65d157bc03ffb69f057c2f36dbf",
  "/js/core/language-preference.js?release=20261219-aeris-workspace-grid": "8406b2f4a670d4fd3b3f65d6119303a2f5a548e16f8e47b4cabc1d6a0e52c4af",
  "/js/core/i18n.js?release=20261219-aeris-workspace-grid": "715603f24a10aabb50e6a78b4166523c73991fda1fa0e4b235b391b18c724d36",
  "/js/account/backup-envelope.js?release=20261219-aeris-workspace-grid": "2a0445dad82144e8a0e2dc5066711bc18d0868d7eb507b342584bb53aef571fd",
  "/js/account/security-copy.js?release=20261219-aeris-workspace-grid": "bc4ec54deff2aedf0b282c5e3a10cb074f2e2ece9718d41342afb8f81548015a",
  "/js/account/site-messages.js?release=20261219-aeris-workspace-grid": "b00bb57e8a004f6380cafe32ca696e1d2f4dacfc25dfad108f5166a7bc659ada",
  "/js/admin/console.js?release=20261219-aeris-workspace-grid": "13e044029849690f2f6f3e4efdf91d404a151058f0a8c79eb005904b8ced6482",
  "/js/core/html.js?release=20261219-aeris-workspace-grid": "2e58d0cc769cae7239a37731fe7bae080503b4fb7df170d97cf2704f46c60944",
  "/js/core/messages/features.js?release=20261219-aeris-workspace-grid": "c031e5e8fac6294db1ba019e5fbed032f181b475f9d62af1eadd1764660f1368",
  "/js/core/messages/operations.js?release=20261219-aeris-workspace-grid": "bc288856ca026909514553476d07c364eed08069662d575aa03b0308426694b6",
  "/js/core/messages/services.js?release=20261219-aeris-workspace-grid": "5e0fce1b47c9bb2fc13e22113b3dc1708b85e81168cdf51aca1485ad7ff31025",
  "/js/core/messages/workspace.js?release=20261219-aeris-workspace-grid": "c4137bb92f4757aa82a595c579160593aa693a1d0e776a99794518211dbe5d71",
  "/js/core/offline-recovery.js?release=20261219-aeris-workspace-grid": "03b9d9ba019ea1fd74079480e45ce63c1ad7b0fb4fb39645b8db6f101e32097d",
  "/js/core/product-updates.js?release=20261219-aeris-workspace-grid": "52cf80e5cd362419896a605b5f7e424872377f365ed58522f76e36d8953fffee",
  "/js/core/public-trial.js?release=20261219-aeris-workspace-grid": "223c0452e5c2c4e8d0fdac1000cd85770698a94d186f8ca276c88323059db504",
  "/js/finance/ledger-model.js?release=20261219-aeris-workspace-grid": "b03c0651dab627fbefbe82a049dcacfc57628e49933edec9b1e8ce0648e78764",
  "/js/language/practice.js?release=20261219-aeris-workspace-grid": "3e99ad2e19551a7247ba41c8d3fdd150d6eccfdfa54684da68caaf4b8548f142",
  "/js/language/review.js?release=20261219-aeris-workspace-grid": "aa6d4b5d82125e29114538a11de121c3285b32097860359c89e203eb696dc8e6",
  "/js/language/session-storage.js?release=20261219-aeris-workspace-grid": "b7cf51ccd60f0f820d2ac9bc1651248b0aaa2e053815dec2d3aeba30dd917e7f",
  "/js/language/study-dashboard.js?release=20261219-aeris-workspace-grid": "b735e120cef846f52a3c4efa506f3333a6cdf5e065ec4add3736fa81136f517a",
  "/js/language/sync-controller.js?release=20261219-aeris-workspace-grid": "766fb1cf3cd9c52d2468e37b05062ed78aa39685e092ded9c65146904a74974e",
  "/js/membership/checkout.js?release=20261219-aeris-workspace-grid": "9e2d4a4a97189ac750cd53bad2d3e0da28c66439e557221eda65793492e35fbb",
  "/js/tools/file-image-view.js?release=20261219-aeris-workspace-grid": "f983a40e4040fe2176b41d18d5df962045aae4c90dffdf1b7bb6b61d37d2829a",
  "/js/tools/random-view.js?release=20261219-aeris-workspace-grid": "83639611ab47ff6412dff03e46b52c27a8377d80bc6d56721f7441da9cb72564",
  "/js/tools/text-view.js?release=20261219-aeris-workspace-grid": "2a98b8f40e0f40dcd294373f35ee57b3cd3eb870df598b982f5f51b5864ee6e7",
  "/js/tools/workflow-edges.js?release=20261219-aeris-workspace-grid": "73ce3410cb61fb2ddc09f252eff3d346c798ecdf8279d1c83cc2df5c4e91b748",
  "/js/tools/workflow-io.js?release=20261219-aeris-workspace-grid": "811188f24f3f38f4d2b4eecb0f23a1cc503e9ad58ff6b78ad2a94ce3f12d0d3c",
  "/js/tools/workflow-runner.js?release=20261219-aeris-workspace-grid": "abe42a6a0b12d872a8568c5904db86f7981b109bbba13f655665d37ed594aa45",
  "/js/transfer/queue.js?release=20261219-aeris-workspace-grid": "806ad0e094c879242b7b4be97f598c39d5021e516e8b2b9712c8f5e8da96c5ca",
  "/js/core/entry-guard.js?release=20261219-aeris-workspace-grid": "c7b18569fbbbd0ef79ce1fc90671ff36eadc0c82daf6a8c24b6c78935a26fc17",
  "/assets/knowledge.css?release=20261219-aeris-workspace-grid": "7215540826736af0699450ebde1641a5a97c9c24a6e4b4046afc60bbe7a58ec7",
  "/assets/curriculum.css?release=20261219-aeris-workspace-grid": "e6bcab389fbaaf72e23a2ecbe04f3a0ea96aa6369e3d0c719e43eae4184c98c4",
  "/assets/profile.css?release=20261219-aeris-workspace-grid": "832612419e4af339c82b60637f2c9db88fefdd3e36ba762f00c3a951ed122740",
  "/js/core/status-capsule.js?release=20261219-aeris-workspace-grid": "296e2c1eff7bd718297c56ad1806a0f821fa5b85a286a39a8b43835c951e94e5"
});
const PUBLICATION_HASH = "6c3c2ecd9ad8631a8a35b82c0d6dc54958249802f64997a653a559473033f510";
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
