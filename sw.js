const CACHE = "wyj-shell-20261219-aeris-joint-72-75-es-modules";
const RELEASE = "20261219-aeris-joint-72-75";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261219-aeris-joint-72-75",
  "/product-ui.css?release=20261219-aeris-joint-72-75",
  "/design-system.css?release=20261219-aeris-joint-72-75",
  "/public-experience.css?release=20261219-aeris-joint-72-75",
  "/workspace-experience.css?release=20261219-aeris-joint-72-75",
  "/spatial-experience.css?release=20261219-aeris-joint-72-75",
  "/changelog.js?release=20261219-aeris-joint-72-75",
  "/learning-sync.js?release=20261219-aeris-joint-72-75",
  "/app.js?release=20261219-aeris-joint-72-75",
  "/js/core/api.js?release=20261219-aeris-joint-72-75",
  "/js/core/changelog.js?release=20261219-aeris-joint-72-75",
  "/js/core/capabilities.js?release=20261219-aeris-joint-72-75",
  "/js/core/config.js?release=20261219-aeris-joint-72-75",
  "/js/core/router.js?release=20261219-aeris-joint-72-75",
  "/js/core/session.js?release=20261219-aeris-joint-72-75",
  "/js/core/storage.js?release=20261219-aeris-joint-72-75",
  "/js/core/ui.js?release=20261219-aeris-joint-72-75",
  "/js/core/design-system.js?release=20261219-aeris-joint-72-75",
  "/js/core/public-ui-policy.js?release=20261219-aeris-joint-72-75",
  "/js/core/download.js?release=20261219-aeris-joint-72-75",
  "/js/core/perf.js?release=20261219-aeris-joint-72-75",
  "/js/core/motion.js?release=20261219-aeris-joint-72-75",
  "/js/core/keyed-list.js?release=20261219-aeris-joint-72-75",
  "/js/core/public-experience.js?release=20261219-aeris-joint-72-75",
  "/favicon.ico?release=20261219-aeris-joint-72-75",
  "/assets/brand/favicon-32.png?release=20261219-aeris-joint-72-75",
  "/assets/brand/apple-touch-icon.png?release=20261219-aeris-joint-72-75",
  "/assets/brand/aeris-maskable-512.png?release=20261219-aeris-joint-72-75",
  "/assets/brand/aeris-lockup.png?release=20261219-aeris-joint-72-75",
  "/icon-192.png?release=20261219-aeris-joint-72-75",
  "/icon-512.png?release=20261219-aeris-joint-72-75",
  "/js/finance/app.js?release=20261219-aeris-joint-72-75",
  "/js/finance/candidates.js?release=20261219-aeris-joint-72-75",
  "/js/finance/disclosure.js?release=20261219-aeris-joint-72-75",
  "/js/finance/notification-ledger.js?release=20261219-aeris-joint-72-75",
  "/js/transfer/app.js?release=20261219-aeris-joint-72-75",
  "/js/transfer/updates.js?release=20261219-aeris-joint-72-75",
  "/js/language/achievements.js?release=20261219-aeris-joint-72-75",
  "/js/language/history.js?release=20261219-aeris-joint-72-75",
  "/js/language/pdf.js?release=20261219-aeris-joint-72-75",
  "/js/language/mastery.js?release=20261219-aeris-joint-72-75",
  "/js/language/mastery-state.js?release=20261219-aeris-joint-72-75",
  "/js/language/mastery-journal.js?release=20261219-aeris-joint-72-75",
  "/js/language/quiz.js?release=20261219-aeris-joint-72-75",
  "/js/language/speech.js?release=20261219-aeris-joint-72-75",
  "/js/language/speech-rate.js?release=20261219-aeris-joint-72-75",
  "/js/language/sync-adapter.js?release=20261219-aeris-joint-72-75",
  "/js/language/wrong-book.js?release=20261219-aeris-joint-72-75",
  "/js/core/progress-poster.js?release=20261219-aeris-joint-72-75",
  "/js/membership/invites.js?release=20261219-aeris-joint-72-75",
  "/js/membership/account.js?release=20261219-aeris-joint-72-75",
  "/js/membership/plans.js?release=20261219-aeris-joint-72-75",
  "/js/membership/recharge.js?release=20261219-aeris-joint-72-75",
  "/js/admin/formatters.js?release=20261219-aeris-joint-72-75",
  "/tools.js?release=20261219-aeris-joint-72-75",
  "/js/tools/catalog.js?release=20261219-aeris-joint-72-75",
  "/js/tools/file.js?release=20261219-aeris-joint-72-75",
  "/js/tools/image.js?release=20261219-aeris-joint-72-75",
  "/js/tools/random.js?release=20261219-aeris-joint-72-75",
  "/js/tools/runner.js?release=20261219-aeris-joint-72-75",
  "/js/tools/temporary.js?release=20261219-aeris-joint-72-75",
  "/js/tools/text.js?release=20261219-aeris-joint-72-75",
  "/workflows.js?release=20261219-aeris-joint-72-75",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261219-aeris-joint-72-75",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261219-aeris-joint-72-75", "/js/core/feature-console.js?release=20261219-aeris-joint-72-75");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261219-aeris-joint-72-75");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261219-aeris-joint-72-75");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261219-aeris-joint-72-75", "/js/core/home-widget-data.js?release=20261219-aeris-joint-72-75");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261219-aeris-joint-72-75");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261219-aeris-joint-72-75", "/js/core/parked-rows.js?release=20261219-aeris-joint-72-75", "/js/core/dashboard.js?release=20261219-aeris-joint-72-75", "/js/finance/format.js?release=20261219-aeris-joint-72-75", "/js/tools/digest-worker.js?release=20261219-aeris-joint-72-75");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261219-aeris-joint-72-75",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-joint-72-75",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261219-aeris-joint-72-75"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261219-aeris-joint-72-75", "/js/account/policy-page.js?release=20261219-aeris-joint-72-75", "/js/account/policy-version.js?release=20261219-aeris-joint-72-75", "/js/account/password-policy.js?release=20261219-aeris-joint-72-75", "/js/account/password-fields.js?release=20261219-aeris-joint-72-75"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261219-aeris-joint-72-75"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261219-aeris-joint-72-75",
  "/js/tools/room-client.js?release=20261219-aeris-joint-72-75",
  "/js/tools/room-crypto.js?release=20261219-aeris-joint-72-75",
  "/js/tools/room-media.js?release=20261219-aeris-joint-72-75",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-joint-72-75",
  "/js/tools/room.js?release=20261219-aeris-joint-72-75",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261219-aeris-joint-72-75",
  "/js/language/study-planner-view.js?release=20261219-aeris-joint-72-75",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261219-aeris-joint-72-75",
  "/share-entry.js?release=20261219-aeris-joint-72-75",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261219-aeris-joint-72-75"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261219-aeris-joint-72-75",
  "/js/tools/workflow-automation.js?release=20261219-aeris-joint-72-75",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261219-aeris-joint-72-75",
  "/js/tools/catalog-locales.js?release=20261219-aeris-joint-72-75",
  "/js/core/locale.js?release=20261219-aeris-joint-72-75",
  "/js/core/messages.js?release=20261219-aeris-joint-72-75",
  "/js/core/language-preference.js?release=20261219-aeris-joint-72-75",
  "/js/core/i18n.js?release=20261219-aeris-joint-72-75",
];
const TASK54_SHELL = [
  "/js/account/backup-envelope.js?release=20261219-aeris-joint-72-75",
  "/js/account/security-copy.js?release=20261219-aeris-joint-72-75",
  "/js/account/site-messages.js?release=20261219-aeris-joint-72-75",
  "/js/admin/console.js?release=20261219-aeris-joint-72-75",
  "/js/core/html.js?release=20261219-aeris-joint-72-75",
  "/js/core/messages/features.js?release=20261219-aeris-joint-72-75",
  "/js/core/messages/operations.js?release=20261219-aeris-joint-72-75",
  "/js/core/messages/services.js?release=20261219-aeris-joint-72-75",
  "/js/core/messages/workspace.js?release=20261219-aeris-joint-72-75",
  "/js/core/offline-recovery.js?release=20261219-aeris-joint-72-75",
  "/js/core/product-updates.js?release=20261219-aeris-joint-72-75",
  "/js/core/public-trial.js?release=20261219-aeris-joint-72-75",
  "/js/finance/ledger-model.js?release=20261219-aeris-joint-72-75",
  "/js/language/practice.js?release=20261219-aeris-joint-72-75",
  "/js/language/review.js?release=20261219-aeris-joint-72-75",
  "/js/language/session-storage.js?release=20261219-aeris-joint-72-75",
  "/js/language/study-dashboard.js?release=20261219-aeris-joint-72-75",
  "/js/language/sync-controller.js?release=20261219-aeris-joint-72-75",
  "/js/membership/checkout.js?release=20261219-aeris-joint-72-75",
  "/js/tools/file-image-view.js?release=20261219-aeris-joint-72-75",
  "/js/tools/random-view.js?release=20261219-aeris-joint-72-75",
  "/js/tools/text-view.js?release=20261219-aeris-joint-72-75",
  "/js/tools/workflow-edges.js?release=20261219-aeris-joint-72-75",
  "/js/tools/workflow-io.js?release=20261219-aeris-joint-72-75",
  "/js/tools/workflow-runner.js?release=20261219-aeris-joint-72-75",
  "/js/transfer/queue.js?release=20261219-aeris-joint-72-75",
];
const TASK57_SHELL = [
  "/js/core/entry-guard.js?release=20261219-aeris-joint-72-75",
  "/assets/knowledge.css?release=20261219-aeris-joint-72-75",
  "/assets/curriculum.css?release=20261219-aeris-joint-72-75",
  "/assets/profile.css?release=20261219-aeris-joint-72-75",
];
const TASK59_SHELL = ["/js/core/status-capsule.js?release=20261219-aeris-joint-72-75"];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL, ...TASK54_SHELL, ...TASK57_SHELL, ...TASK59_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "8b46963cb3aadf473345ef665f89fcc20c798b4afcb111aebeaebd510b0df23e",
  "/index.html": "8b46963cb3aadf473345ef665f89fcc20c798b4afcb111aebeaebd510b0df23e",
  "/styles.css?release=20261219-aeris-joint-72-75": "cb4dad7abefb9fbf6af98fd4777b810d191c4bb34cea4fda0b5e8378838e217e",
  "/product-ui.css?release=20261219-aeris-joint-72-75": "841326a40373ed3f1165b40bc85f342cdf0ef386193077a71c97fd25fe220fb7",
  "/design-system.css?release=20261219-aeris-joint-72-75": "c307b853f72a951907d1cad1110d6128bc4376752f524f5a67a927ed7d103ee9",
  "/public-experience.css?release=20261219-aeris-joint-72-75": "b4aa864de06416fa27b1eedb770012a758d7421acea75a4f41233a79e0b072f9",
  "/workspace-experience.css?release=20261219-aeris-joint-72-75": "10b6b835875f265a4381701fb5016a4c42adee63233230e15bd90693d560d4e2",
  "/spatial-experience.css?release=20261219-aeris-joint-72-75": "cf308fc3afb16533c5e703e54b86b355b50d1ed1f6fa43d70d414b47bfdcc031",
  "/changelog.js?release=20261219-aeris-joint-72-75": "519cfdb043b729ed3e817bf8ff44005a60125e3ef5e7b435d44a357b086f582c",
  "/learning-sync.js?release=20261219-aeris-joint-72-75": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261219-aeris-joint-72-75": "22632a6e3cfd64a44755ea9453d8dd6676e016bda6bd02b56acb4301858a02ae",
  "/js/core/api.js?release=20261219-aeris-joint-72-75": "4d4d0d254989bd5c853a9f3d39cea33ff25dbc52c3618147597ddc9ef774c1fb",
  "/js/core/changelog.js?release=20261219-aeris-joint-72-75": "25b049eba3c71f8ddddbf7ef4b2a6e4749e03719794fcc9daba0710439ed52bd",
  "/js/core/capabilities.js?release=20261219-aeris-joint-72-75": "3e35b52690193594b6eafafb002b785a904ac414a6a824376aff45100ad81f15",
  "/js/core/config.js?release=20261219-aeris-joint-72-75": "bf206589664f70b4896ca03d6cb7a06a1f700f5ca0d909f77486c3405ece23f1",
  "/js/core/router.js?release=20261219-aeris-joint-72-75": "706e76374c3253686669233aba056caf3052bd44a37f0250e67ae87e3f968bbb",
  "/js/core/session.js?release=20261219-aeris-joint-72-75": "5363c6bd2d21641d91078923a8819543d52bbb131196d2481630dd7ca57c48ce",
  "/js/core/storage.js?release=20261219-aeris-joint-72-75": "d2339e984752cb2902f102378c4b94f34291e59eb30fa2eab4dc7e137d889fce",
  "/js/core/ui.js?release=20261219-aeris-joint-72-75": "ecc729ee93764e6a9a93122d3153dd056eb77bcbef899e37195c6c5c345f6094",
  "/js/core/design-system.js?release=20261219-aeris-joint-72-75": "7f7f69931be95a34fe21bd5065d563679b0797dfdac3e96baec140f8b9e9671d",
  "/js/core/public-ui-policy.js?release=20261219-aeris-joint-72-75": "db5d09e91fccd98bb02b09ee114eb904c66f3495520c8ab6aa2684f234150a50",
  "/js/core/download.js?release=20261219-aeris-joint-72-75": "cb14f7ea8cc801c0f4d835abf9b5ece8caacde505b050874e2f5bbf3ff4ba228",
  "/js/core/perf.js?release=20261219-aeris-joint-72-75": "3491b86ff68a6ef1e99f8a221134fb1172d251a14b76557db6ae0be6e26c7763",
  "/js/core/motion.js?release=20261219-aeris-joint-72-75": "858f5e57a26fa6a231b4ba4313aec534aaa53eea8631ff87b54015bfb1013285",
  "/js/core/keyed-list.js?release=20261219-aeris-joint-72-75": "abcda1815dae98233aef7f555e15046e2942514f6bf9f7d7c080bcd2c349c93c",
  "/js/core/public-experience.js?release=20261219-aeris-joint-72-75": "7bdc78203e15fd34438916425ce21dbd79e44097b5b8f6a7e57836abe7b2f31b",
  "/js/finance/app.js?release=20261219-aeris-joint-72-75": "0379cbc318e0b05be8ee717fad18ea68c7014a18567600f62aebf8288ecad972",
  "/js/finance/candidates.js?release=20261219-aeris-joint-72-75": "297350360203c53b4a2a8f0489421396125e02fba77f6173c570ee3cd3d44383",
  "/js/finance/disclosure.js?release=20261219-aeris-joint-72-75": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261219-aeris-joint-72-75": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261219-aeris-joint-72-75": "50b44d4084b3a817a20c24fbd1683adcf4a272420ea0a53b5559fcdbbd63210a",
  "/js/transfer/updates.js?release=20261219-aeris-joint-72-75": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261219-aeris-joint-72-75": "17c2382eaafe55acdb10b865474c856da130424e6c0f526c6320d1c3db406e30",
  "/js/language/history.js?release=20261219-aeris-joint-72-75": "e14aa6163cb16af790acb5511f41dc887c56a90ccf269c97be0183f628eb3667",
  "/js/language/pdf.js?release=20261219-aeris-joint-72-75": "1bcd4f2515d4b48914d4a17a205ad822cc63f9111f5abf7efec4ee5e4e42004e",
  "/js/language/mastery.js?release=20261219-aeris-joint-72-75": "f4b62f58f38d41e8b111e2e54eb625e07a2eda8aa973fe04bf1d193cf9116e98",
  "/js/language/mastery-state.js?release=20261219-aeris-joint-72-75": "5e11138097434871b6cb1bf2902c01f0bb627ebdb13b2ba1feee72d93e1c66fb",
  "/js/language/mastery-journal.js?release=20261219-aeris-joint-72-75": "26a747848a102b55d2a3fd20c57739d50e9bb6373251d041c130d672d0536d88",
  "/js/language/quiz.js?release=20261219-aeris-joint-72-75": "57dbb35ea17709b60b9fbad0a4a1dbd7cc2f2b95c9216c52d2ea30c9bcaf3217",
  "/js/language/speech.js?release=20261219-aeris-joint-72-75": "4b42d5693533b59929a7635f352c64a5a365bc44c1af939fa436c0cec875f2a8",
  "/js/language/speech-rate.js?release=20261219-aeris-joint-72-75": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261219-aeris-joint-72-75": "ff0c938385a88d700ab129f1480e9e141cef1aab80db591078a028b58bd83587",
  "/js/language/wrong-book.js?release=20261219-aeris-joint-72-75": "b9dc3fca734d17a40b2f5912407cec1b79e4552c9ee86302557f6bd7e6dcfb81",
  "/js/core/progress-poster.js?release=20261219-aeris-joint-72-75": "83310794ade8e6a74816064871cfe35b79ffcc92360dba853080d6ce6b3f401a",
  "/js/membership/invites.js?release=20261219-aeris-joint-72-75": "345bab3c8f08b05a66a8a454f31511bfd4ee1540a3e7e06ec719ace8bab75a21",
  "/js/membership/account.js?release=20261219-aeris-joint-72-75": "7eb56a72a83a6d5156a6ec4c48a76adab9ddc535b4f1e57d396b2d9efa57d2b2",
  "/js/membership/plans.js?release=20261219-aeris-joint-72-75": "a1194325ed9076b5f61de4df2210840ef0c7cfad042b2c267ad196d50ff28b8c",
  "/js/membership/recharge.js?release=20261219-aeris-joint-72-75": "936bc8d30fbd693a4fa529bb66216e7d75a44610afa785da79e072c390cf4d42",
  "/js/admin/formatters.js?release=20261219-aeris-joint-72-75": "7d296ec6fe60421d51eecc65012e41a7f47abbf2e37fd061a2b5a9430ae9aae5",
  "/tools.js?release=20261219-aeris-joint-72-75": "e4f1525ae5fb0a96e0943a1c3d46d7a4b05cbc5e534acb1acc7eec2ea7f07cff",
  "/js/tools/catalog.js?release=20261219-aeris-joint-72-75": "9d57ad6671a69d06e7cd43cf9ceb47d29dedb88c67cdc089eff74f67108906cf",
  "/js/tools/file.js?release=20261219-aeris-joint-72-75": "a5d1f5ca3eb86d1a9b2bb2bf3a4576138bc808b08afe754557b79d76785e8fc7",
  "/js/tools/image.js?release=20261219-aeris-joint-72-75": "bc1a90bb4aa8fd46a3e5571df7a34fc64ec12750126721c1626fe5e7fb424848",
  "/js/tools/random.js?release=20261219-aeris-joint-72-75": "becf1de9f6ff74738da7371c9f133bd7151210d62259c18e44b54d9ad76ddbc5",
  "/js/tools/runner.js?release=20261219-aeris-joint-72-75": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261219-aeris-joint-72-75": "5ef8c42266092529280726c417e8d8715c9dc1ec694f5d8747bd931dcdb49ca5",
  "/js/tools/text.js?release=20261219-aeris-joint-72-75": "1044e3ba746b8deec073d12f18ff2607a9a9edd7544ba752af5141bc41acad74",
  "/workflows.js?release=20261219-aeris-joint-72-75": "29501646013ff30f27216a47f169fc68a941888f53101c861eeb16dc9da4aebf",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261219-aeris-joint-72-75": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261219-aeris-joint-72-75": "b02e16ae05d859d94a3930a4c91c14ddbba3e87ef5e3bb94bae5cf9f56c1fde4",
  "/js/core/feature-console.js?release=20261219-aeris-joint-72-75": "8230a14cabe064a1dfb8ad74a67a74399747541c460929a6baa4a40fa3af9fe1",
  "/js/core/startup.js?release=20261219-aeris-joint-72-75": "1d60790d649821a7635e273c3ce55e135139a080ad4a8beb286164f720014cb7",
  "/js/core/home-widget-layout.js?release=20261219-aeris-joint-72-75": "35c26735caf603e1c121844649ce43b5c6801ec2852097d761827796e8060837",
  "/js/core/home-widgets.js?release=20261219-aeris-joint-72-75": "1e3601c90cc6fd5e5ac968031b4f50d717893995302dd771a5b7492b53de2ecd",
  "/js/core/home-widget-data.js?release=20261219-aeris-joint-72-75": "f509c621da3e91ebc886c96d4db555c6236a6cbd6e4bd9b8c6be9f533eab4de6",
  "/js/transfer/upload-part.js?release=20261219-aeris-joint-72-75": "1eb4875a0331678f8e123479bff8c9fc498fb4dd821ae4b8c437cf4cb91bfdda",
  "/js/core/lazy-controller.js?release=20261219-aeris-joint-72-75": "05e1e819793b8230383baf3e10cc21ea3a777f94845389f411500fbfdf1695fd",
  "/js/core/parked-rows.js?release=20261219-aeris-joint-72-75": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261219-aeris-joint-72-75": "4d50abe20be9e81aefd3144ef9ae06036b77af57e4da85d561e367951143989f",
  "/js/finance/format.js?release=20261219-aeris-joint-72-75": "19e07ee8545da71278b61593d9f2475c35109d1bb0f5739824273305f2b8b2f1",
  "/js/tools/digest-worker.js?release=20261219-aeris-joint-72-75": "3789e86b53406b92a08e5b6e7822086e5d8f0d6d08a1c615ffd73d3d17968ed4",
  "/js/language/wrong-review.js?release=20261219-aeris-joint-72-75": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-joint-72-75": "eff951b0044bd6fd1a1003977043144a792921b4eeea50b0cf4bd6e4f4e0202a",
  "/js/finance/money.js?release=20261219-aeris-joint-72-75": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261219-aeris-joint-72-75": "b872379a4e38e44ddf3b1caaf02314365e9205d86a5604c35e70d2c24ab4660a",
  "/js/account/policy-page.js?release=20261219-aeris-joint-72-75": "c7b9a9a71304de3a4bf8cf81e40ae4fbd5bbad81db52cd989795f2a7ae7c41af",
  "/js/account/policy-version.js?release=20261219-aeris-joint-72-75": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261219-aeris-joint-72-75": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261219-aeris-joint-72-75": "4ac49a0572f09ce3234e88dc7d7e969d933bd3e626716cd1f114b635edc9a1a1",
  "/js/core/home-preferences.js?release=20261219-aeris-joint-72-75": "c0cdd8de89e40f027c334e44846ae388842ca6211f8a21d2698ea4ff4a66271f",
  "/js/tools/room-store.js?release=20261219-aeris-joint-72-75": "ed4f3154084ea597ee2cc6507f3f688af1be3fa4b00dc8c20219e9a37cb1fdab",
  "/js/tools/room-client.js?release=20261219-aeris-joint-72-75": "3e34681b18c28a5ae2cc07cf2675792d90f4fc6fde3fbc5da43efb9e4dc7e4d2",
  "/js/tools/room-crypto.js?release=20261219-aeris-joint-72-75": "08289ab16a0d2d89cf14fe70ce169b71137528e4476bed7fbed92c847375c615",
  "/js/tools/room-media.js?release=20261219-aeris-joint-72-75": "23173c147ec8492dfb2c9e4e111c562b80c25b218c0e9334871834b21f050cc2",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-joint-72-75": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261219-aeris-joint-72-75": "61531063f292541eef34f4db60f11f2fe383c397cd48d5dc10e75258e16ed777",
  "/js/language/study-plan.js?release=20261219-aeris-joint-72-75": "bc4d42920e19dc80c007113630efb26dae28960d4c31d669056b7a20eb45c100",
  "/js/language/study-planner-view.js?release=20261219-aeris-joint-72-75": "e0b4bacb957e98e68326cf4d76465b503fea0bfcabc5f8b090c6a1bddad799b9",
  "/js/tools/share-viewer.js?release=20261219-aeris-joint-72-75": "370526d396d1819d01dbf1e39870dd5e642133c22fda3e44da73255f9287bd6f",
  "/share-entry.js?release=20261219-aeris-joint-72-75": "7775ad7224cf02e390ef73fb70ea5c8bee4f34d34d1339a7aa2ef0617063b506",
  "/js/language/pk.js?release=20261219-aeris-joint-72-75": "5d80868069a652eda3fb2850cde9a6e9311c8796fee3b4781b329625bcbe25ae",
  "/js/tools/workflow-rule.js?release=20261219-aeris-joint-72-75": "5a7319734c6732cba6cc40ee1b0e0afc399c842392e13a7112e5790e640826db",
  "/js/tools/workflow-automation.js?release=20261219-aeris-joint-72-75": "0d3970585ca1dc42911a2a37c17e2f5f9b4fba3ae25967e080b0058ccdd1aaf5",
  "/js/account/event-copy.js?release=20261219-aeris-joint-72-75": "3f96dd3a41bd48f639674c7109738d18bb86a639c0e5e804fe96c13bf2ef36a6",
  "/js/tools/catalog-locales.js?release=20261219-aeris-joint-72-75": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261219-aeris-joint-72-75": "af35494211424b88b8ab5eba5ba4f56843ed89a8be1e1b001c34120e0d11e1d0",
  "/js/core/messages.js?release=20261219-aeris-joint-72-75": "8653329d3abd992408c9d3a28c8a772b15871da3b1026b8cad42ede936544f2e",
  "/js/core/language-preference.js?release=20261219-aeris-joint-72-75": "daf01a63f7f63da425564c646ee799273938587972fafdc938bd69f0d40804fd",
  "/js/core/i18n.js?release=20261219-aeris-joint-72-75": "243b5c76f8711d9713e417fa1d3497b507fa2d59d74af0504b9ae1d4a1a18dae",
  "/js/account/backup-envelope.js?release=20261219-aeris-joint-72-75": "3f685c9bbb70bd755565cbacbb503e3adb1a5415d556ba25e03342adacda635c",
  "/js/account/security-copy.js?release=20261219-aeris-joint-72-75": "004777ddda54b5fd58aed758208c9dbbe73d2e692b331b3e90674d97c227cad5",
  "/js/account/site-messages.js?release=20261219-aeris-joint-72-75": "b47a776c2a42e7219b30d57b58edfec7d70bee25da37278ae047c87b27212272",
  "/js/admin/console.js?release=20261219-aeris-joint-72-75": "4c48c05bc932a48b9a19819bc54b6d43cead94600c613114d51780db49f39b8a",
  "/js/core/html.js?release=20261219-aeris-joint-72-75": "2e58d0cc769cae7239a37731fe7bae080503b4fb7df170d97cf2704f46c60944",
  "/js/core/messages/features.js?release=20261219-aeris-joint-72-75": "41cfa62777374815b9f133528bf7e628bed75d95fbff94715e9329f62215c672",
  "/js/core/messages/operations.js?release=20261219-aeris-joint-72-75": "a3054b07659d8f9d5aa1c01fb946de8d3657812a199f227543db3c796ea49abf",
  "/js/core/messages/services.js?release=20261219-aeris-joint-72-75": "cc5bafe26f60e5f27697ca472f9926cd273ee1447f410025927b852e9b81606e",
  "/js/core/messages/workspace.js?release=20261219-aeris-joint-72-75": "f91c770e6d0494e2dc416deb893099d68247fe33c9669978ce7613fa88e8f490",
  "/js/core/offline-recovery.js?release=20261219-aeris-joint-72-75": "ffc7c6979dfd7810dd79d3ffe57873288a9bd401df76fc53e024c6e17275ab03",
  "/js/core/product-updates.js?release=20261219-aeris-joint-72-75": "27d8c768cb9975703eeca1aae32692e5826154adec2efb3ac2517d2f7db5153a",
  "/js/core/public-trial.js?release=20261219-aeris-joint-72-75": "ee563ce1e4e401da1300c9ee04088fcf899e5a140ae5e2cf5b1c1e952a8ba3a0",
  "/js/finance/ledger-model.js?release=20261219-aeris-joint-72-75": "60fa3c750a5d446120d4e1b180fcfc5323630633c7a1fb0c348b8022795c7f00",
  "/js/language/practice.js?release=20261219-aeris-joint-72-75": "4d3eac7d90fb53e54af2f157c65b6b434efb15f61c64c97b5b085cb56b2f7083",
  "/js/language/review.js?release=20261219-aeris-joint-72-75": "156c210de5e2aa64192c13a9372156a1fb0784626b3a838f616d757c692b3f54",
  "/js/language/session-storage.js?release=20261219-aeris-joint-72-75": "f859a79c6852808cf078736623244f3adcf9ddd749eeb53c5e6aee0e8cf7397e",
  "/js/language/study-dashboard.js?release=20261219-aeris-joint-72-75": "4cefebbb3b5cabe457ed48c1e685d93b5d449a10410461777f11d51ab25d787a",
  "/js/language/sync-controller.js?release=20261219-aeris-joint-72-75": "a89c381e483ad33da08d7558df3b4747f40811df1e1a0467e03c6000aaa16095",
  "/js/membership/checkout.js?release=20261219-aeris-joint-72-75": "ef0e35a67ae36d2a811ed37efbc76c30cf3e4b7afc08748e5b4cb53cd236386e",
  "/js/tools/file-image-view.js?release=20261219-aeris-joint-72-75": "f5b38b8c0119fcc26e285dd5317c0ef4353c2f761b7511aca04d796956db9860",
  "/js/tools/random-view.js?release=20261219-aeris-joint-72-75": "83adbb7fd3b85d95617ac51aad5c025c79c9c1d53b681dadc0df6709a5894317",
  "/js/tools/text-view.js?release=20261219-aeris-joint-72-75": "8e74a357182f7b7f6dc408867132b96f32a74ac8fee8d64677cbd67faf340dc3",
  "/js/tools/workflow-edges.js?release=20261219-aeris-joint-72-75": "73ce3410cb61fb2ddc09f252eff3d346c798ecdf8279d1c83cc2df5c4e91b748",
  "/js/tools/workflow-io.js?release=20261219-aeris-joint-72-75": "811188f24f3f38f4d2b4eecb0f23a1cc503e9ad58ff6b78ad2a94ce3f12d0d3c",
  "/js/tools/workflow-runner.js?release=20261219-aeris-joint-72-75": "abe42a6a0b12d872a8568c5904db86f7981b109bbba13f655665d37ed594aa45",
  "/js/transfer/queue.js?release=20261219-aeris-joint-72-75": "806ad0e094c879242b7b4be97f598c39d5021e516e8b2b9712c8f5e8da96c5ca",
  "/js/core/entry-guard.js?release=20261219-aeris-joint-72-75": "c7b18569fbbbd0ef79ce1fc90671ff36eadc0c82daf6a8c24b6c78935a26fc17",
  "/assets/knowledge.css?release=20261219-aeris-joint-72-75": "7215540826736af0699450ebde1641a5a97c9c24a6e4b4046afc60bbe7a58ec7",
  "/assets/curriculum.css?release=20261219-aeris-joint-72-75": "e6bcab389fbaaf72e23a2ecbe04f3a0ea96aa6369e3d0c719e43eae4184c98c4",
  "/assets/profile.css?release=20261219-aeris-joint-72-75": "832612419e4af339c82b60637f2c9db88fefdd3e36ba762f00c3a951ed122740",
  "/js/core/status-capsule.js?release=20261219-aeris-joint-72-75": "118f610cb6270d8eff33b481e77c653ba9d17cc865e4a4166a53e03bd5dd0fc4"
});
const PUBLICATION_HASH = "6e91b5f72a00d888a23712af72b446ee364312c65a78a8001a3dcc3c445ef7dd";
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
