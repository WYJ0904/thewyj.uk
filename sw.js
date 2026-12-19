const CACHE = "wyj-shell-20261219-aeris-joint-67-71-es-modules";
const RELEASE = "20261219-aeris-joint-67-71";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261219-aeris-joint-67-71",
  "/product-ui.css?release=20261219-aeris-joint-67-71",
  "/design-system.css?release=20261219-aeris-joint-67-71",
  "/public-experience.css?release=20261219-aeris-joint-67-71",
  "/workspace-experience.css?release=20261219-aeris-joint-67-71",
  "/spatial-experience.css?release=20261219-aeris-joint-67-71",
  "/changelog.js?release=20261219-aeris-joint-67-71",
  "/learning-sync.js?release=20261219-aeris-joint-67-71",
  "/app.js?release=20261219-aeris-joint-67-71",
  "/js/core/api.js?release=20261219-aeris-joint-67-71",
  "/js/core/changelog.js?release=20261219-aeris-joint-67-71",
  "/js/core/capabilities.js?release=20261219-aeris-joint-67-71",
  "/js/core/config.js?release=20261219-aeris-joint-67-71",
  "/js/core/router.js?release=20261219-aeris-joint-67-71",
  "/js/core/session.js?release=20261219-aeris-joint-67-71",
  "/js/core/storage.js?release=20261219-aeris-joint-67-71",
  "/js/core/ui.js?release=20261219-aeris-joint-67-71",
  "/js/core/design-system.js?release=20261219-aeris-joint-67-71",
  "/js/core/public-ui-policy.js?release=20261219-aeris-joint-67-71",
  "/js/core/download.js?release=20261219-aeris-joint-67-71",
  "/js/core/perf.js?release=20261219-aeris-joint-67-71",
  "/js/core/motion.js?release=20261219-aeris-joint-67-71",
  "/js/core/keyed-list.js?release=20261219-aeris-joint-67-71",
  "/js/core/public-experience.js?release=20261219-aeris-joint-67-71",
  "/favicon.ico?release=20261219-aeris-joint-67-71",
  "/assets/brand/favicon-32.png?release=20261219-aeris-joint-67-71",
  "/assets/brand/apple-touch-icon.png?release=20261219-aeris-joint-67-71",
  "/assets/brand/aeris-maskable-512.png?release=20261219-aeris-joint-67-71",
  "/assets/brand/aeris-lockup.png?release=20261219-aeris-joint-67-71",
  "/icon-192.png?release=20261219-aeris-joint-67-71",
  "/icon-512.png?release=20261219-aeris-joint-67-71",
  "/js/finance/app.js?release=20261219-aeris-joint-67-71",
  "/js/finance/candidates.js?release=20261219-aeris-joint-67-71",
  "/js/finance/disclosure.js?release=20261219-aeris-joint-67-71",
  "/js/finance/notification-ledger.js?release=20261219-aeris-joint-67-71",
  "/js/transfer/app.js?release=20261219-aeris-joint-67-71",
  "/js/transfer/updates.js?release=20261219-aeris-joint-67-71",
  "/js/language/achievements.js?release=20261219-aeris-joint-67-71",
  "/js/language/history.js?release=20261219-aeris-joint-67-71",
  "/js/language/pdf.js?release=20261219-aeris-joint-67-71",
  "/js/language/mastery.js?release=20261219-aeris-joint-67-71",
  "/js/language/mastery-state.js?release=20261219-aeris-joint-67-71",
  "/js/language/mastery-journal.js?release=20261219-aeris-joint-67-71",
  "/js/language/quiz.js?release=20261219-aeris-joint-67-71",
  "/js/language/speech.js?release=20261219-aeris-joint-67-71",
  "/js/language/speech-rate.js?release=20261219-aeris-joint-67-71",
  "/js/language/sync-adapter.js?release=20261219-aeris-joint-67-71",
  "/js/language/wrong-book.js?release=20261219-aeris-joint-67-71",
  "/js/membership/account.js?release=20261219-aeris-joint-67-71",
  "/js/membership/plans.js?release=20261219-aeris-joint-67-71",
  "/js/membership/recharge.js?release=20261219-aeris-joint-67-71",
  "/js/admin/formatters.js?release=20261219-aeris-joint-67-71",
  "/tools.js?release=20261219-aeris-joint-67-71",
  "/js/tools/catalog.js?release=20261219-aeris-joint-67-71",
  "/js/tools/file.js?release=20261219-aeris-joint-67-71",
  "/js/tools/image.js?release=20261219-aeris-joint-67-71",
  "/js/tools/random.js?release=20261219-aeris-joint-67-71",
  "/js/tools/runner.js?release=20261219-aeris-joint-67-71",
  "/js/tools/temporary.js?release=20261219-aeris-joint-67-71",
  "/js/tools/text.js?release=20261219-aeris-joint-67-71",
  "/workflows.js?release=20261219-aeris-joint-67-71",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261219-aeris-joint-67-71",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261219-aeris-joint-67-71", "/js/core/feature-console.js?release=20261219-aeris-joint-67-71");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261219-aeris-joint-67-71");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261219-aeris-joint-67-71");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261219-aeris-joint-67-71", "/js/core/home-widget-data.js?release=20261219-aeris-joint-67-71");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261219-aeris-joint-67-71");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261219-aeris-joint-67-71", "/js/core/parked-rows.js?release=20261219-aeris-joint-67-71", "/js/core/dashboard.js?release=20261219-aeris-joint-67-71", "/js/finance/format.js?release=20261219-aeris-joint-67-71", "/js/tools/digest-worker.js?release=20261219-aeris-joint-67-71");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261219-aeris-joint-67-71",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-joint-67-71",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261219-aeris-joint-67-71"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261219-aeris-joint-67-71", "/js/account/policy-page.js?release=20261219-aeris-joint-67-71", "/js/account/policy-version.js?release=20261219-aeris-joint-67-71", "/js/account/password-policy.js?release=20261219-aeris-joint-67-71", "/js/account/password-fields.js?release=20261219-aeris-joint-67-71"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261219-aeris-joint-67-71"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261219-aeris-joint-67-71",
  "/js/tools/room-client.js?release=20261219-aeris-joint-67-71",
  "/js/tools/room-crypto.js?release=20261219-aeris-joint-67-71",
  "/js/tools/room-media.js?release=20261219-aeris-joint-67-71",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-joint-67-71",
  "/js/tools/room.js?release=20261219-aeris-joint-67-71",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261219-aeris-joint-67-71",
  "/js/language/study-planner-view.js?release=20261219-aeris-joint-67-71",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261219-aeris-joint-67-71",
  "/share-entry.js?release=20261219-aeris-joint-67-71",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261219-aeris-joint-67-71"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261219-aeris-joint-67-71",
  "/js/tools/workflow-automation.js?release=20261219-aeris-joint-67-71",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261219-aeris-joint-67-71",
  "/js/tools/catalog-locales.js?release=20261219-aeris-joint-67-71",
  "/js/core/locale.js?release=20261219-aeris-joint-67-71",
  "/js/core/messages.js?release=20261219-aeris-joint-67-71",
  "/js/core/language-preference.js?release=20261219-aeris-joint-67-71",
  "/js/core/i18n.js?release=20261219-aeris-joint-67-71",
];
const TASK54_SHELL = [
  "/js/account/backup-envelope.js?release=20261219-aeris-joint-67-71",
  "/js/account/security-copy.js?release=20261219-aeris-joint-67-71",
  "/js/account/site-messages.js?release=20261219-aeris-joint-67-71",
  "/js/admin/console.js?release=20261219-aeris-joint-67-71",
  "/js/core/html.js?release=20261219-aeris-joint-67-71",
  "/js/core/messages/features.js?release=20261219-aeris-joint-67-71",
  "/js/core/messages/operations.js?release=20261219-aeris-joint-67-71",
  "/js/core/messages/services.js?release=20261219-aeris-joint-67-71",
  "/js/core/messages/workspace.js?release=20261219-aeris-joint-67-71",
  "/js/core/offline-recovery.js?release=20261219-aeris-joint-67-71",
  "/js/core/product-updates.js?release=20261219-aeris-joint-67-71",
  "/js/core/public-trial.js?release=20261219-aeris-joint-67-71",
  "/js/finance/ledger-model.js?release=20261219-aeris-joint-67-71",
  "/js/language/practice.js?release=20261219-aeris-joint-67-71",
  "/js/language/review.js?release=20261219-aeris-joint-67-71",
  "/js/language/session-storage.js?release=20261219-aeris-joint-67-71",
  "/js/language/study-dashboard.js?release=20261219-aeris-joint-67-71",
  "/js/language/sync-controller.js?release=20261219-aeris-joint-67-71",
  "/js/membership/checkout.js?release=20261219-aeris-joint-67-71",
  "/js/tools/file-image-view.js?release=20261219-aeris-joint-67-71",
  "/js/tools/random-view.js?release=20261219-aeris-joint-67-71",
  "/js/tools/text-view.js?release=20261219-aeris-joint-67-71",
  "/js/tools/workflow-edges.js?release=20261219-aeris-joint-67-71",
  "/js/tools/workflow-io.js?release=20261219-aeris-joint-67-71",
  "/js/tools/workflow-runner.js?release=20261219-aeris-joint-67-71",
  "/js/transfer/queue.js?release=20261219-aeris-joint-67-71",
];
const TASK57_SHELL = [
  "/js/core/entry-guard.js?release=20261219-aeris-joint-67-71",
  "/assets/knowledge.css?release=20261219-aeris-joint-67-71",
  "/assets/curriculum.css?release=20261219-aeris-joint-67-71",
  "/assets/profile.css?release=20261219-aeris-joint-67-71",
];
const TASK59_SHELL = ["/js/core/status-capsule.js?release=20261219-aeris-joint-67-71"];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL, ...TASK54_SHELL, ...TASK57_SHELL, ...TASK59_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "f17e7872b35f2f20e5557bf2a31766fb6fa5d9eeb90d570560420fe0214a63d7",
  "/index.html": "f17e7872b35f2f20e5557bf2a31766fb6fa5d9eeb90d570560420fe0214a63d7",
  "/styles.css?release=20261219-aeris-joint-67-71": "cb4dad7abefb9fbf6af98fd4777b810d191c4bb34cea4fda0b5e8378838e217e",
  "/product-ui.css?release=20261219-aeris-joint-67-71": "841326a40373ed3f1165b40bc85f342cdf0ef386193077a71c97fd25fe220fb7",
  "/design-system.css?release=20261219-aeris-joint-67-71": "c307b853f72a951907d1cad1110d6128bc4376752f524f5a67a927ed7d103ee9",
  "/public-experience.css?release=20261219-aeris-joint-67-71": "b4aa864de06416fa27b1eedb770012a758d7421acea75a4f41233a79e0b072f9",
  "/workspace-experience.css?release=20261219-aeris-joint-67-71": "10b6b835875f265a4381701fb5016a4c42adee63233230e15bd90693d560d4e2",
  "/spatial-experience.css?release=20261219-aeris-joint-67-71": "29b2a7723675d6cfc6ac6c6861d45f615f64d318348b1ac34a1798cf27401c21",
  "/changelog.js?release=20261219-aeris-joint-67-71": "519cfdb043b729ed3e817bf8ff44005a60125e3ef5e7b435d44a357b086f582c",
  "/learning-sync.js?release=20261219-aeris-joint-67-71": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261219-aeris-joint-67-71": "43ee61b34c733152e7d47717bbe011ef9dd888f78e4c6ddedccf758c40cdeb18",
  "/js/core/api.js?release=20261219-aeris-joint-67-71": "33e1b2efa06497ce512eba13bc9877da41ffc7a3744b9290d33efd7a8c991ee4",
  "/js/core/changelog.js?release=20261219-aeris-joint-67-71": "f6759079850d5dd18c09ba6aabdbe184f0e6f37936197f882ceb2b085242efc9",
  "/js/core/capabilities.js?release=20261219-aeris-joint-67-71": "ffa2a7ff1cd3b11b450d370fe841cefc003ed419918e4d9ce6dc6a94332847a5",
  "/js/core/config.js?release=20261219-aeris-joint-67-71": "33a58da3e5d994803c593cdb3e499382759c0d2717e69a8423f9cd8258255a79",
  "/js/core/router.js?release=20261219-aeris-joint-67-71": "706e76374c3253686669233aba056caf3052bd44a37f0250e67ae87e3f968bbb",
  "/js/core/session.js?release=20261219-aeris-joint-67-71": "c4d8d4ec5cf000ca9bbe74670e59acb19bfc2dbafe8863d50d72d090b401f595",
  "/js/core/storage.js?release=20261219-aeris-joint-67-71": "45d19b2958ed348e569ad15a7d98038b7b991a7495b3b0ea505c4fc3db2fbaa9",
  "/js/core/ui.js?release=20261219-aeris-joint-67-71": "55134ecad9a0ac5f79a6505c4aa3303b06ab858c3095cd27f60d8b5498798eb4",
  "/js/core/design-system.js?release=20261219-aeris-joint-67-71": "4363f86cc8f0faa5035ced2f70927ed70dfdb1fcfda43cd44085ac57a3e57ce1",
  "/js/core/public-ui-policy.js?release=20261219-aeris-joint-67-71": "d24c33ee5d6c9eaeecd3578472b95c43f4ff3554f7a2bc72b6680be61dcd68c3",
  "/js/core/download.js?release=20261219-aeris-joint-67-71": "c4b679637d1cd5882021bf9cdc3935d75ae4339b2a5f8ea73e8376ec3c740156",
  "/js/core/perf.js?release=20261219-aeris-joint-67-71": "fad9d28a40337fe0bd324a978fb680737feb4dfecc2ed4d77952930b7742c164",
  "/js/core/motion.js?release=20261219-aeris-joint-67-71": "ce1691e40332366e0c5c54e3569b18fce0ecffb6465f65084682db98851f58fa",
  "/js/core/keyed-list.js?release=20261219-aeris-joint-67-71": "70474a39ed7a86089ef348d2d6b0ec95409e015db1f85f89b807628996e65bcf",
  "/js/core/public-experience.js?release=20261219-aeris-joint-67-71": "ead39b2a3b67bf465808acaa14692ed2a5e061259abac53b3d3565db823a0ea2",
  "/js/finance/app.js?release=20261219-aeris-joint-67-71": "aa0ed113e6fcaadafff6f4d102cb812e35ecb80a2882cb7298f1b71dab469e9f",
  "/js/finance/candidates.js?release=20261219-aeris-joint-67-71": "1b95e2d48fd8be4366080872908bf0e360d021248adf4bae183e0d1517025c89",
  "/js/finance/disclosure.js?release=20261219-aeris-joint-67-71": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261219-aeris-joint-67-71": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261219-aeris-joint-67-71": "f2c4335b1be47c6001782a51df1a47482756a783f8973fe1d4288be87060b375",
  "/js/transfer/updates.js?release=20261219-aeris-joint-67-71": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261219-aeris-joint-67-71": "28a360fba68b345d07bf159fa798c679fc4d30fa87b280c12f7db11439e760c8",
  "/js/language/history.js?release=20261219-aeris-joint-67-71": "961d4a0a17dbf281b4f365921abb8464c41f97ad541126a641654b75e19e72ef",
  "/js/language/pdf.js?release=20261219-aeris-joint-67-71": "d6ba00802672f04a44499e284d544e7ca74af4e2a5684cd405e441877428c83b",
  "/js/language/mastery.js?release=20261219-aeris-joint-67-71": "8d6cd65d6855a7222dcca65ff37971993846364586d9becb57448a5ce5dbe0b2",
  "/js/language/mastery-state.js?release=20261219-aeris-joint-67-71": "f93a7f1269198f243da16e213016f50cc40a3ab1fdc1d460d15340cb293eb83b",
  "/js/language/mastery-journal.js?release=20261219-aeris-joint-67-71": "e8e81147af66d1f10be734b241bde3f40b9c6a7d390fdd7bbc55b06888791efb",
  "/js/language/quiz.js?release=20261219-aeris-joint-67-71": "bff1606f0613170264f4a9deb51a59ceb41fc89c785f47896a0971faea691215",
  "/js/language/speech.js?release=20261219-aeris-joint-67-71": "5180e182a5c0225fff230f43180df9d31b2fdbbdf901200aa980fe0c92bda4b0",
  "/js/language/speech-rate.js?release=20261219-aeris-joint-67-71": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261219-aeris-joint-67-71": "192c4cb4d6cbc018c563e3f10f4c90f7179e23fa710c58fd68316656c450240d",
  "/js/language/wrong-book.js?release=20261219-aeris-joint-67-71": "2c82c96bdb5d2c5f7c64c5977a84ae5d7938676b5c85a902e69ddfda360ab1d4",
  "/js/membership/account.js?release=20261219-aeris-joint-67-71": "3ea3dc8a9f0c0ecffee801779eff6a6d2e3d1e1baac089400eb9e332876fec89",
  "/js/membership/plans.js?release=20261219-aeris-joint-67-71": "0497d475b7ae50be1a3f84bd72c44543cb763b6afbeee3cf73d2dbca49a18fcd",
  "/js/membership/recharge.js?release=20261219-aeris-joint-67-71": "48058d1e12885c5d71f8502b3991eab7d3d475f15927d173d9f578aed7e73f37",
  "/js/admin/formatters.js?release=20261219-aeris-joint-67-71": "bc79cb901655556561afb8ff515485e057388b494e7deb6ad661d8e06eb0d796",
  "/tools.js?release=20261219-aeris-joint-67-71": "fa5a3ee8f18ac4b74b085131dbd2f2b0d8c67c13bf8c517c769a3d0f59031e0c",
  "/js/tools/catalog.js?release=20261219-aeris-joint-67-71": "734894dc7007862515a493fe51b398d80dae3d139c9837b854f2cca4c8592c96",
  "/js/tools/file.js?release=20261219-aeris-joint-67-71": "1d57ea1e0579a13257868ec792c4ee102863b06fe3eeeb6733e10064b2975749",
  "/js/tools/image.js?release=20261219-aeris-joint-67-71": "7ea53c900c685f7ea2ccc2758e19a82c4f4ab61ef28cb3169646ed43e0557fd6",
  "/js/tools/random.js?release=20261219-aeris-joint-67-71": "33bd6a3fa2eacb3dbfcde5ab1853f4d8a4eba7a4b4e5c660436f7c7be5947a04",
  "/js/tools/runner.js?release=20261219-aeris-joint-67-71": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261219-aeris-joint-67-71": "9b4c5c5ea5f57d06176260d29a4945fedfaa56fe482ad7ad8b2975e5e6d91186",
  "/js/tools/text.js?release=20261219-aeris-joint-67-71": "5bb5b165e5eab0e4f185c614840aec896e60bfdc7241079802186731795b7819",
  "/workflows.js?release=20261219-aeris-joint-67-71": "b30b6ac535925a9f2727693d980ea44d3dd7db5778f915e13a8b4a2875c0e1b0",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261219-aeris-joint-67-71": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261219-aeris-joint-67-71": "f10ebcb361a84a6b841fa5debcf773486c23c9b162e54c62c9867ca1aa754e1f",
  "/js/core/feature-console.js?release=20261219-aeris-joint-67-71": "3db05cde9522bb48dad7bbf4880392951d6114fb0a90eceabf43725faa96f182",
  "/js/core/startup.js?release=20261219-aeris-joint-67-71": "5704063c2fc1be50abcfa96c3b51656ecabd755de2d4e7142cd181beef6d0872",
  "/js/core/home-widget-layout.js?release=20261219-aeris-joint-67-71": "2bff4a3de7aa757374c48e72c4586eb2d4953aca85f2f45bfcebd7a51a964bb6",
  "/js/core/home-widgets.js?release=20261219-aeris-joint-67-71": "a9233085daa8daf333ebe5dc8b46c50b8acd2e44007c5e4e04e9f53651203fd5",
  "/js/core/home-widget-data.js?release=20261219-aeris-joint-67-71": "de369bbcdbf1da8ad1c971a21aff5d6a9d9a061f0e751bd8808c6292abe77884",
  "/js/transfer/upload-part.js?release=20261219-aeris-joint-67-71": "083d1af38e02cf7c3d71efd66dd2b4986b91d779ffd30a9f31ccc278f98fd901",
  "/js/core/lazy-controller.js?release=20261219-aeris-joint-67-71": "05e1e819793b8230383baf3e10cc21ea3a777f94845389f411500fbfdf1695fd",
  "/js/core/parked-rows.js?release=20261219-aeris-joint-67-71": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261219-aeris-joint-67-71": "8284535b827e16728e7e480bfc877de20365442d563e03e04728439883e8df99",
  "/js/finance/format.js?release=20261219-aeris-joint-67-71": "30c2ffd407b2e836644e63df0b74118b9a4d88c390da2e176d7e133a4eff9c0d",
  "/js/tools/digest-worker.js?release=20261219-aeris-joint-67-71": "32652534390da4ec762d6e230fa185684d86fb9fac6ccd84bce2cc6ddcfee3be",
  "/js/language/wrong-review.js?release=20261219-aeris-joint-67-71": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-joint-67-71": "69337c4e8069581536602089ad5e970ba80b2a059fac268fc6027284b7996e1b",
  "/js/finance/money.js?release=20261219-aeris-joint-67-71": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261219-aeris-joint-67-71": "e727c2d57cd72d6bfd528ffab2b97f5db5bfe549b1d4b5311c9edd96cc011da9",
  "/js/account/policy-page.js?release=20261219-aeris-joint-67-71": "42fa4de58dcbf0ec9b60e1ce9071533d9945637df29b90026304e39b6ff47abc",
  "/js/account/policy-version.js?release=20261219-aeris-joint-67-71": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261219-aeris-joint-67-71": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261219-aeris-joint-67-71": "7d43f54503d67a65351baf6e58ba6d6b872f63ccdda53bf6e124c6c20093e2f5",
  "/js/core/home-preferences.js?release=20261219-aeris-joint-67-71": "a72d0c713732100319e352d0c2ff5f17837e48e8d9761119afd9fba323cf44df",
  "/js/tools/room-store.js?release=20261219-aeris-joint-67-71": "891bdcf42345eab42a8cb28da17efd1f16cf9b6b4546f6fb7894acec7ce49779",
  "/js/tools/room-client.js?release=20261219-aeris-joint-67-71": "16df2b6b74814cc254bc8de3630d190f42e4ed0a9a20a47f7df5e73bbd87231b",
  "/js/tools/room-crypto.js?release=20261219-aeris-joint-67-71": "b57401783d049cb32ec008bb70cbcbc977c6c2c461de132d882ed2c5f9393f1b",
  "/js/tools/room-media.js?release=20261219-aeris-joint-67-71": "a3065ae7cb742b88b980f679afc7eeedfc56a5ebb5d902b25162ff6ede2f1818",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-joint-67-71": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261219-aeris-joint-67-71": "38fd055260141621f3f8a3f94ec1f37433f01b29140ec9248c3e4aa714d0e55a",
  "/js/language/study-plan.js?release=20261219-aeris-joint-67-71": "ad78117e4a410e3dd7bb79950d166d8471488687863e7120774a25d55bd4623f",
  "/js/language/study-planner-view.js?release=20261219-aeris-joint-67-71": "0f93e8f17fee67608a501245c5cf5ccc5231d4cb8b0aeb90135a06f9b40b9ff6",
  "/js/tools/share-viewer.js?release=20261219-aeris-joint-67-71": "34e79078f56cecba04c2ca67d0499b95246787ad72b66d7b6b4536aada5bf6c3",
  "/share-entry.js?release=20261219-aeris-joint-67-71": "2dd5bf3eb35889e2498e58cee25ddecd527d0311887b08d10daf52e7b2ad4362",
  "/js/language/pk.js?release=20261219-aeris-joint-67-71": "380d0d2efbc2f5b76d8ad38c41e2896f3d503e1fdfb7cb6dea8463733459caa2",
  "/js/tools/workflow-rule.js?release=20261219-aeris-joint-67-71": "bd27d96df20fe3a56905ac144c7f4e21b608eb0bbf99f0280d6f9f856ee1019e",
  "/js/tools/workflow-automation.js?release=20261219-aeris-joint-67-71": "463d447c09340b3768ee5bb1330cef36e3d7b85cf4cbb7bd15e34750fef5e1b7",
  "/js/account/event-copy.js?release=20261219-aeris-joint-67-71": "06f17717823b6ce10f84b0017f5056adbd8a4e73e6702d284e8294d76e38dc90",
  "/js/tools/catalog-locales.js?release=20261219-aeris-joint-67-71": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261219-aeris-joint-67-71": "af35494211424b88b8ab5eba5ba4f56843ed89a8be1e1b001c34120e0d11e1d0",
  "/js/core/messages.js?release=20261219-aeris-joint-67-71": "f21cef14b506feff02a2e1d8680d0be5d98fea862b309a2da3d278a0b6e87ea1",
  "/js/core/language-preference.js?release=20261219-aeris-joint-67-71": "6775ddb71f1637282b1d8a55850586df836e0786737ff3dbc7933ad7aa5bbd01",
  "/js/core/i18n.js?release=20261219-aeris-joint-67-71": "34915040607bdc6b3034ef15b90519139f8714c185514f861cff87339805e9fe",
  "/js/account/backup-envelope.js?release=20261219-aeris-joint-67-71": "5b6ea55a8f55f21a3fc873926147092bd3754c1314a8d7886660c7b7355eccf0",
  "/js/account/security-copy.js?release=20261219-aeris-joint-67-71": "852fa3ee534980565143ab90370d433267184315e629c33b118a6ad24c44ac94",
  "/js/account/site-messages.js?release=20261219-aeris-joint-67-71": "05bf56760fb6db6f24f1db147cefab17ccdca198116ced17c736413d1a4953f2",
  "/js/admin/console.js?release=20261219-aeris-joint-67-71": "8b5cb58286a88be0e8a5ba687b820f894bd36d9b978476db7473721e522ef391",
  "/js/core/html.js?release=20261219-aeris-joint-67-71": "2e58d0cc769cae7239a37731fe7bae080503b4fb7df170d97cf2704f46c60944",
  "/js/core/messages/features.js?release=20261219-aeris-joint-67-71": "41cfa62777374815b9f133528bf7e628bed75d95fbff94715e9329f62215c672",
  "/js/core/messages/operations.js?release=20261219-aeris-joint-67-71": "a3054b07659d8f9d5aa1c01fb946de8d3657812a199f227543db3c796ea49abf",
  "/js/core/messages/services.js?release=20261219-aeris-joint-67-71": "cc5bafe26f60e5f27697ca472f9926cd273ee1447f410025927b852e9b81606e",
  "/js/core/messages/workspace.js?release=20261219-aeris-joint-67-71": "cbb3cafbd57d3d27bbaed87002b2eb88dbf070231836b5a7ee429d34f594cef3",
  "/js/core/offline-recovery.js?release=20261219-aeris-joint-67-71": "351df02b8e6e36a096f09d4c000c9e3a824b990a051668ded3b1ea89a0e71005",
  "/js/core/product-updates.js?release=20261219-aeris-joint-67-71": "53125bb5b3ca288ea4a56b71c6a3616b79e051e45bb58059a351ccdf716d4dde",
  "/js/core/public-trial.js?release=20261219-aeris-joint-67-71": "fd19d7249c05d8a3be2892b25856be6e3783030d017107a3a76399631e73353e",
  "/js/finance/ledger-model.js?release=20261219-aeris-joint-67-71": "97728a70262e59f7f42080fafccd27734c9b1c324240de99ee12ebf1a6e19363",
  "/js/language/practice.js?release=20261219-aeris-joint-67-71": "2b2af3ed12fa2d95d32b975fd535a50db6b90871a67f7d51a330c7e481f74681",
  "/js/language/review.js?release=20261219-aeris-joint-67-71": "13fa751a03a6c4229720c5fb841ba93aed287932b1f51bd0a5db067a86922b84",
  "/js/language/session-storage.js?release=20261219-aeris-joint-67-71": "ac89859f771e86a79cca250ceeb44db7e0475d9b9bf964b4c47c41e612c34692",
  "/js/language/study-dashboard.js?release=20261219-aeris-joint-67-71": "0a88eb3a84f36e55945855719310796b3ea5721b0dd143dea7965920aa51139e",
  "/js/language/sync-controller.js?release=20261219-aeris-joint-67-71": "779d30f2f173e82db7d7bb8547ca5934a724fcc61752c377f98dd708e451afbf",
  "/js/membership/checkout.js?release=20261219-aeris-joint-67-71": "9a4ee0465aa0738cd5edb878259befd52f3ceb1506bf0547b12906863b0aa8dc",
  "/js/tools/file-image-view.js?release=20261219-aeris-joint-67-71": "0aaaa8c098031851725c130c1d8e45f8a6e654089e42cf8a8ae3bde9926d211d",
  "/js/tools/random-view.js?release=20261219-aeris-joint-67-71": "45ecd7e0f97a7b5b3865fd53095c92360f52558032dd43767a7c9b5cb9ab5dd7",
  "/js/tools/text-view.js?release=20261219-aeris-joint-67-71": "e2169b79dfce41f15386fc6f1834b668ff1bb456c498da5551c5a6e6baf4432f",
  "/js/tools/workflow-edges.js?release=20261219-aeris-joint-67-71": "73ce3410cb61fb2ddc09f252eff3d346c798ecdf8279d1c83cc2df5c4e91b748",
  "/js/tools/workflow-io.js?release=20261219-aeris-joint-67-71": "811188f24f3f38f4d2b4eecb0f23a1cc503e9ad58ff6b78ad2a94ce3f12d0d3c",
  "/js/tools/workflow-runner.js?release=20261219-aeris-joint-67-71": "abe42a6a0b12d872a8568c5904db86f7981b109bbba13f655665d37ed594aa45",
  "/js/transfer/queue.js?release=20261219-aeris-joint-67-71": "806ad0e094c879242b7b4be97f598c39d5021e516e8b2b9712c8f5e8da96c5ca",
  "/js/core/entry-guard.js?release=20261219-aeris-joint-67-71": "c7b18569fbbbd0ef79ce1fc90671ff36eadc0c82daf6a8c24b6c78935a26fc17",
  "/assets/knowledge.css?release=20261219-aeris-joint-67-71": "7215540826736af0699450ebde1641a5a97c9c24a6e4b4046afc60bbe7a58ec7",
  "/assets/curriculum.css?release=20261219-aeris-joint-67-71": "e6bcab389fbaaf72e23a2ecbe04f3a0ea96aa6369e3d0c719e43eae4184c98c4",
  "/assets/profile.css?release=20261219-aeris-joint-67-71": "832612419e4af339c82b60637f2c9db88fefdd3e36ba762f00c3a951ed122740",
  "/js/core/status-capsule.js?release=20261219-aeris-joint-67-71": "f2fba314026b68a0891f90de6384065abf8f93d241aac3c1d2bc4e4f4dc66bdb"
});
const PUBLICATION_HASH = "0c7302fa7e9e5d2980111057e3338d55eefd0ced408e3580c3564b139039e838";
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
