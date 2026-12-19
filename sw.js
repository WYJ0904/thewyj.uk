const CACHE = "wyj-shell-20261219-aeris-task58-workspaces-es-modules";
const RELEASE = "20261219-aeris-task58-workspaces";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261219-aeris-task58-workspaces",
  "/product-ui.css?release=20261219-aeris-task58-workspaces",
  "/design-system.css?release=20261219-aeris-task58-workspaces",
  "/public-experience.css?release=20261219-aeris-task58-workspaces",
  "/workspace-experience.css?release=20261219-aeris-task58-workspaces",
  "/spatial-experience.css?release=20261219-aeris-task58-workspaces",
  "/changelog.js?release=20261219-aeris-task58-workspaces",
  "/learning-sync.js?release=20261219-aeris-task58-workspaces",
  "/app.js?release=20261219-aeris-task58-workspaces",
  "/js/core/api.js?release=20261219-aeris-task58-workspaces",
  "/js/core/changelog.js?release=20261219-aeris-task58-workspaces",
  "/js/core/capabilities.js?release=20261219-aeris-task58-workspaces",
  "/js/core/config.js?release=20261219-aeris-task58-workspaces",
  "/js/core/router.js?release=20261219-aeris-task58-workspaces",
  "/js/core/session.js?release=20261219-aeris-task58-workspaces",
  "/js/core/storage.js?release=20261219-aeris-task58-workspaces",
  "/js/core/ui.js?release=20261219-aeris-task58-workspaces",
  "/js/core/design-system.js?release=20261219-aeris-task58-workspaces",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task58-workspaces",
  "/js/core/download.js?release=20261219-aeris-task58-workspaces",
  "/js/core/perf.js?release=20261219-aeris-task58-workspaces",
  "/js/core/motion.js?release=20261219-aeris-task58-workspaces",
  "/js/core/keyed-list.js?release=20261219-aeris-task58-workspaces",
  "/js/core/public-experience.js?release=20261219-aeris-task58-workspaces",
  "/favicon.ico?release=20261219-aeris-task58-workspaces",
  "/assets/brand/favicon-32.png?release=20261219-aeris-task58-workspaces",
  "/assets/brand/apple-touch-icon.png?release=20261219-aeris-task58-workspaces",
  "/assets/brand/aeris-maskable-512.png?release=20261219-aeris-task58-workspaces",
  "/assets/brand/aeris-lockup.png?release=20261219-aeris-task58-workspaces",
  "/icon-192.png?release=20261219-aeris-task58-workspaces",
  "/icon-512.png?release=20261219-aeris-task58-workspaces",
  "/js/finance/app.js?release=20261219-aeris-task58-workspaces",
  "/js/finance/candidates.js?release=20261219-aeris-task58-workspaces",
  "/js/finance/disclosure.js?release=20261219-aeris-task58-workspaces",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task58-workspaces",
  "/js/transfer/app.js?release=20261219-aeris-task58-workspaces",
  "/js/transfer/updates.js?release=20261219-aeris-task58-workspaces",
  "/js/language/achievements.js?release=20261219-aeris-task58-workspaces",
  "/js/language/history.js?release=20261219-aeris-task58-workspaces",
  "/js/language/pdf.js?release=20261219-aeris-task58-workspaces",
  "/js/language/mastery.js?release=20261219-aeris-task58-workspaces",
  "/js/language/mastery-state.js?release=20261219-aeris-task58-workspaces",
  "/js/language/mastery-journal.js?release=20261219-aeris-task58-workspaces",
  "/js/language/quiz.js?release=20261219-aeris-task58-workspaces",
  "/js/language/speech.js?release=20261219-aeris-task58-workspaces",
  "/js/language/speech-rate.js?release=20261219-aeris-task58-workspaces",
  "/js/language/sync-adapter.js?release=20261219-aeris-task58-workspaces",
  "/js/language/wrong-book.js?release=20261219-aeris-task58-workspaces",
  "/js/membership/account.js?release=20261219-aeris-task58-workspaces",
  "/js/membership/plans.js?release=20261219-aeris-task58-workspaces",
  "/js/membership/recharge.js?release=20261219-aeris-task58-workspaces",
  "/js/admin/formatters.js?release=20261219-aeris-task58-workspaces",
  "/tools.js?release=20261219-aeris-task58-workspaces",
  "/js/tools/catalog.js?release=20261219-aeris-task58-workspaces",
  "/js/tools/file.js?release=20261219-aeris-task58-workspaces",
  "/js/tools/image.js?release=20261219-aeris-task58-workspaces",
  "/js/tools/random.js?release=20261219-aeris-task58-workspaces",
  "/js/tools/runner.js?release=20261219-aeris-task58-workspaces",
  "/js/tools/temporary.js?release=20261219-aeris-task58-workspaces",
  "/js/tools/text.js?release=20261219-aeris-task58-workspaces",
  "/workflows.js?release=20261219-aeris-task58-workspaces",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261219-aeris-task58-workspaces",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261219-aeris-task58-workspaces", "/js/core/feature-console.js?release=20261219-aeris-task58-workspaces");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261219-aeris-task58-workspaces");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261219-aeris-task58-workspaces");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261219-aeris-task58-workspaces", "/js/core/home-widget-data.js?release=20261219-aeris-task58-workspaces");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261219-aeris-task58-workspaces");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261219-aeris-task58-workspaces", "/js/core/parked-rows.js?release=20261219-aeris-task58-workspaces", "/js/core/dashboard.js?release=20261219-aeris-task58-workspaces", "/js/finance/format.js?release=20261219-aeris-task58-workspaces", "/js/tools/digest-worker.js?release=20261219-aeris-task58-workspaces");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261219-aeris-task58-workspaces",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task58-workspaces",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261219-aeris-task58-workspaces"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261219-aeris-task58-workspaces", "/js/account/policy-page.js?release=20261219-aeris-task58-workspaces", "/js/account/policy-version.js?release=20261219-aeris-task58-workspaces", "/js/account/password-policy.js?release=20261219-aeris-task58-workspaces", "/js/account/password-fields.js?release=20261219-aeris-task58-workspaces"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261219-aeris-task58-workspaces", "/js/core/home-floating.js?release=20261219-aeris-task58-workspaces"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261219-aeris-task58-workspaces",
  "/js/tools/room-client.js?release=20261219-aeris-task58-workspaces",
  "/js/tools/room-crypto.js?release=20261219-aeris-task58-workspaces",
  "/js/tools/room-media.js?release=20261219-aeris-task58-workspaces",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task58-workspaces",
  "/js/tools/room.js?release=20261219-aeris-task58-workspaces",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261219-aeris-task58-workspaces",
  "/js/language/study-planner-view.js?release=20261219-aeris-task58-workspaces",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261219-aeris-task58-workspaces",
  "/share-entry.js?release=20261219-aeris-task58-workspaces",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261219-aeris-task58-workspaces"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261219-aeris-task58-workspaces",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task58-workspaces",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261219-aeris-task58-workspaces",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task58-workspaces",
  "/js/core/locale.js?release=20261219-aeris-task58-workspaces",
  "/js/core/messages.js?release=20261219-aeris-task58-workspaces",
  "/js/core/language-preference.js?release=20261219-aeris-task58-workspaces",
  "/js/core/i18n.js?release=20261219-aeris-task58-workspaces",
];
const TASK54_SHELL = [
  "/js/account/backup-envelope.js?release=20261219-aeris-task58-workspaces",
  "/js/account/security-copy.js?release=20261219-aeris-task58-workspaces",
  "/js/account/site-messages.js?release=20261219-aeris-task58-workspaces",
  "/js/admin/console.js?release=20261219-aeris-task58-workspaces",
  "/js/core/html.js?release=20261219-aeris-task58-workspaces",
  "/js/core/messages/features.js?release=20261219-aeris-task58-workspaces",
  "/js/core/messages/operations.js?release=20261219-aeris-task58-workspaces",
  "/js/core/messages/services.js?release=20261219-aeris-task58-workspaces",
  "/js/core/messages/workspace.js?release=20261219-aeris-task58-workspaces",
  "/js/core/offline-recovery.js?release=20261219-aeris-task58-workspaces",
  "/js/core/product-updates.js?release=20261219-aeris-task58-workspaces",
  "/js/core/public-trial.js?release=20261219-aeris-task58-workspaces",
  "/js/finance/ledger-model.js?release=20261219-aeris-task58-workspaces",
  "/js/language/practice.js?release=20261219-aeris-task58-workspaces",
  "/js/language/review.js?release=20261219-aeris-task58-workspaces",
  "/js/language/session-storage.js?release=20261219-aeris-task58-workspaces",
  "/js/language/study-dashboard.js?release=20261219-aeris-task58-workspaces",
  "/js/language/sync-controller.js?release=20261219-aeris-task58-workspaces",
  "/js/membership/checkout.js?release=20261219-aeris-task58-workspaces",
  "/js/tools/file-image-view.js?release=20261219-aeris-task58-workspaces",
  "/js/tools/random-view.js?release=20261219-aeris-task58-workspaces",
  "/js/tools/text-view.js?release=20261219-aeris-task58-workspaces",
  "/js/tools/workflow-edges.js?release=20261219-aeris-task58-workspaces",
  "/js/tools/workflow-io.js?release=20261219-aeris-task58-workspaces",
  "/js/tools/workflow-runner.js?release=20261219-aeris-task58-workspaces",
  "/js/transfer/queue.js?release=20261219-aeris-task58-workspaces",
];
const TASK57_SHELL = [
  "/js/core/entry-guard.js?release=20261219-aeris-task58-workspaces",
  "/assets/knowledge.css?release=20261219-aeris-task58-workspaces",
  "/assets/curriculum.css?release=20261219-aeris-task58-workspaces",
  "/assets/profile.css?release=20261219-aeris-task58-workspaces",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL, ...TASK54_SHELL, ...TASK57_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "6ef266174f82f6067b79310376a662b49e7f364ebbccbc69fa66821c9ac8d9d4",
  "/index.html": "6ef266174f82f6067b79310376a662b49e7f364ebbccbc69fa66821c9ac8d9d4",
  "/styles.css?release=20261219-aeris-task58-workspaces": "cb4dad7abefb9fbf6af98fd4777b810d191c4bb34cea4fda0b5e8378838e217e",
  "/product-ui.css?release=20261219-aeris-task58-workspaces": "f0f79ff3c9d7bbb92d9bc6fc81969f1080e4a73b5c9e9ec4dd87bf0eec45b18e",
  "/design-system.css?release=20261219-aeris-task58-workspaces": "a9fd3c982b960bcd1d3f773237e45c4a240ead20abf3375e2449c7c73cac6822",
  "/public-experience.css?release=20261219-aeris-task58-workspaces": "2535d483b0be92884dd4b8f590d5a6f3edc0b2796da24337b123c64be595b77c",
  "/workspace-experience.css?release=20261219-aeris-task58-workspaces": "d4b8991857ec03941b2939934891f00ae5127541e29fd6e45553f3006e043f71",
  "/spatial-experience.css?release=20261219-aeris-task58-workspaces": "58a8c0c0dc1a823db654f3f7b6b885b2a75e5032411ed51b779f7bb3b12927f4",
  "/changelog.js?release=20261219-aeris-task58-workspaces": "e998d5b76eb8607b80846a7cd7675179d25cf58798a08766818c4b7aa8f6a1bf",
  "/learning-sync.js?release=20261219-aeris-task58-workspaces": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261219-aeris-task58-workspaces": "5873b8687e30a5d6ff7c277f96792920ee37cfd96997ec134a9d77113690cd1b",
  "/js/core/api.js?release=20261219-aeris-task58-workspaces": "f76ccfa1d1223c36fbedd9f90bb59f09df3f71f4d42897e52a9d02bf89ba30ba",
  "/js/core/changelog.js?release=20261219-aeris-task58-workspaces": "5a09a078dc4988662dcb47ebafe8e89e8fd5dcfb2b248f5c5cfbc271e9a5cf05",
  "/js/core/capabilities.js?release=20261219-aeris-task58-workspaces": "f35fe65fe9df528fe24f747709ea9269624f3168a95ed02ba0bf89d849e9c893",
  "/js/core/config.js?release=20261219-aeris-task58-workspaces": "fdc1edeaa089bb5b3e8080b3c1ce5cbf7bb4087e8a6adf2c7562209f5ed126cd",
  "/js/core/router.js?release=20261219-aeris-task58-workspaces": "706e76374c3253686669233aba056caf3052bd44a37f0250e67ae87e3f968bbb",
  "/js/core/session.js?release=20261219-aeris-task58-workspaces": "e0280bff215cb3e455d86507e5f743b33455d346674dd06d763fc21ee7550c18",
  "/js/core/storage.js?release=20261219-aeris-task58-workspaces": "d18bc5a64d6626916c8e0e0009d4be6c9a8ba72a3938bba19a2c39f1416f9705",
  "/js/core/ui.js?release=20261219-aeris-task58-workspaces": "f178e1ec7a96019af5c43bc2f29d15d877d36f7327ef6e4566420491fbe5fc6c",
  "/js/core/design-system.js?release=20261219-aeris-task58-workspaces": "97910a6f6a65c2599425f97cc388db763e941ca701799b139edc008026acbd9c",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task58-workspaces": "b6609836eaa46e0eb86f0bc865164cd1abe84ccb07ab5bef4132d75998921bfb",
  "/js/core/download.js?release=20261219-aeris-task58-workspaces": "cb75b9d284078aade56a9355657d174e618aba218303179977441237a75ec2fe",
  "/js/core/perf.js?release=20261219-aeris-task58-workspaces": "8b0738789ce17b5630c047728f2af71eb9cb273a7d18d6de64ff3e5ec9ec6a6a",
  "/js/core/motion.js?release=20261219-aeris-task58-workspaces": "d662a075f2142aab0a1707d07305c3f6e75e88b368b4980654561d3814a0d3c2",
  "/js/core/keyed-list.js?release=20261219-aeris-task58-workspaces": "4a187ae6ec8c0dde9896f3ccdd97bd6ff4a3f33731e8d490a822c8a168b90c7e",
  "/js/core/public-experience.js?release=20261219-aeris-task58-workspaces": "3a2ddf6836462672e41e88a2862e25fa6511acf5e2d53c4e980b548acc293814",
  "/js/finance/app.js?release=20261219-aeris-task58-workspaces": "7c72e133836b3d9462127ba244481dbf270bcb40542afa4c9edffaace80a50c5",
  "/js/finance/candidates.js?release=20261219-aeris-task58-workspaces": "67591f287718c17db15c4e678815230643f63c376568f9507f55490a09a6a27b",
  "/js/finance/disclosure.js?release=20261219-aeris-task58-workspaces": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task58-workspaces": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261219-aeris-task58-workspaces": "694e2315f738fd06a34eb4a20e56c4e8b7c1e221ca397813b62963575396572b",
  "/js/transfer/updates.js?release=20261219-aeris-task58-workspaces": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261219-aeris-task58-workspaces": "2d153fabd5da9895426174f910ca2b58cf2747b61e9c22ddb5773b00473d79ee",
  "/js/language/history.js?release=20261219-aeris-task58-workspaces": "71a80b135f453df1662157398b636c1960694dde06e52a58a3228ac04e28a521",
  "/js/language/pdf.js?release=20261219-aeris-task58-workspaces": "2bbfca9e93bdfbe7c428bfd1035c58a81b6294c649a43c41526c032773338678",
  "/js/language/mastery.js?release=20261219-aeris-task58-workspaces": "a1faa65428030e222779c0d94ce4fd3daa417cfbc7c5fbd2d6d25df93bce8795",
  "/js/language/mastery-state.js?release=20261219-aeris-task58-workspaces": "bbf1b0ed394d82fca7b42f01a5ad658631f896353a46b2840fe8a17a494549b3",
  "/js/language/mastery-journal.js?release=20261219-aeris-task58-workspaces": "89e9c5c3ebe4b2ea87b15fe702618d9718502cfa7d21539a460bdae7c708c196",
  "/js/language/quiz.js?release=20261219-aeris-task58-workspaces": "8e6a29c4568a6ef50721c3dd16acfa15512c279484a5dd6454c44e408c77ee77",
  "/js/language/speech.js?release=20261219-aeris-task58-workspaces": "1e3aa4ad6c0b8e4ad035183bd6af1d2f03052a888273c0a59d3064afc81c1fea",
  "/js/language/speech-rate.js?release=20261219-aeris-task58-workspaces": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261219-aeris-task58-workspaces": "5f40b143fa553e71c282c63a861d6a46e965daba92675d90a2d2d9768edfa69e",
  "/js/language/wrong-book.js?release=20261219-aeris-task58-workspaces": "03d5cc1317f7275edabd0d745fe18183daefa0f9b81fb30d22ab0df205268c11",
  "/js/membership/account.js?release=20261219-aeris-task58-workspaces": "35aa8226ab15db603ed1b52fd152f53c5c84b39c8bc7241bcf98d741c6f2b768",
  "/js/membership/plans.js?release=20261219-aeris-task58-workspaces": "daef8948fd26e89cf33e7d141f5dd3073196d5574732d5544d397981d8fea2f9",
  "/js/membership/recharge.js?release=20261219-aeris-task58-workspaces": "6ef1d7a4667ea905177842646874a4421a87d9283bcd60beda997521eae37450",
  "/js/admin/formatters.js?release=20261219-aeris-task58-workspaces": "f407d494488c683ddcff02bc4dc2bb89d727f6db97b57e8180462e701c2ef1c0",
  "/tools.js?release=20261219-aeris-task58-workspaces": "1a17477eee88e24774db655fa1d5d6f2e3c829554493eaaa6a6291e6ce942053",
  "/js/tools/catalog.js?release=20261219-aeris-task58-workspaces": "e5b62db652bf89db6d1bea6e5d9aef87e411ce6181f74b79d5ade4bd72fee2f3",
  "/js/tools/file.js?release=20261219-aeris-task58-workspaces": "b80c16492fabc181e7db169389e1b3f636ad58001412d2770c0ca097aa80ff6e",
  "/js/tools/image.js?release=20261219-aeris-task58-workspaces": "2e2149ff903279b55accb5c773fb6ff0265575194bb176a466ca5a2bc3b5e477",
  "/js/tools/random.js?release=20261219-aeris-task58-workspaces": "2398164e4a531e9e3372de89cd19112f04380d5694d861d419954bf434bb354a",
  "/js/tools/runner.js?release=20261219-aeris-task58-workspaces": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261219-aeris-task58-workspaces": "7c82f88107441d665142b63a7b163649f3860c56a0a932601e40058f0243d507",
  "/js/tools/text.js?release=20261219-aeris-task58-workspaces": "9ca09afb15681f0a7edcd223439aed5f16513ffcd57ee7ca6eeba4d63dac53b2",
  "/workflows.js?release=20261219-aeris-task58-workspaces": "35bedb88822d312d2bea70f286ee4abe5490f36f172fb919418b19c50551d6ee",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261219-aeris-task58-workspaces": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261219-aeris-task58-workspaces": "9e9f1ec03b2b235049f42e80b0c2f2ad65cd0edfaa3cd176c1d6a01cc418b6b6",
  "/js/core/feature-console.js?release=20261219-aeris-task58-workspaces": "f26ccdf20e43f022deb242eb3d4e2b81653d037b9aa9e4d76f424478f9e7cfa7",
  "/js/core/startup.js?release=20261219-aeris-task58-workspaces": "90ce78d2976b0ae75bfdac778a00e869246c0bfe30c1d53d8f48635b663bfbc4",
  "/js/core/home-widget-layout.js?release=20261219-aeris-task58-workspaces": "8fa2184ee7bd7cf7be812644e416ccca0dad36b5c3dddf127738f4e84167ca9c",
  "/js/core/home-widgets.js?release=20261219-aeris-task58-workspaces": "b94b4be02386738edf645b9920b7d38a44f579e31b6ad0befde12471d83a82b6",
  "/js/core/home-widget-data.js?release=20261219-aeris-task58-workspaces": "e7c1da19e87ced8484f7a23e0baed19a832899276b5a177052396a75d2cf401a",
  "/js/transfer/upload-part.js?release=20261219-aeris-task58-workspaces": "191edd394b12811efdb59e6d75a9a7d536c5ac74725f5154cf45650b517b65fe",
  "/js/core/lazy-controller.js?release=20261219-aeris-task58-workspaces": "05e1e819793b8230383baf3e10cc21ea3a777f94845389f411500fbfdf1695fd",
  "/js/core/parked-rows.js?release=20261219-aeris-task58-workspaces": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261219-aeris-task58-workspaces": "73b8102033dbde0a9be067692832f21985853975683fb7cd8df5f90fa2282252",
  "/js/finance/format.js?release=20261219-aeris-task58-workspaces": "37d90120d053ebd750b5c62715e57cabe20a9f3ce8e5a4f3180aca5ed501cc05",
  "/js/tools/digest-worker.js?release=20261219-aeris-task58-workspaces": "21c216d0c26f690f35cbfffcfe70f6d406e9ccd077db3180a5aa0a5b29dfad3c",
  "/js/language/wrong-review.js?release=20261219-aeris-task58-workspaces": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task58-workspaces": "7fcda3220f0528f0dfa8538983857f62b92086a2215d23f8b2bf2dc7436a1348",
  "/js/finance/money.js?release=20261219-aeris-task58-workspaces": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261219-aeris-task58-workspaces": "636e6ee9b8d212e98be341f3fe5f1ffbcac651ba63373f2d21bb2b54ed26b07c",
  "/js/account/policy-page.js?release=20261219-aeris-task58-workspaces": "c3c13cc6a746654dcdbdbcf24075886c28fa0748561712011fba77beaa7a1a98",
  "/js/account/policy-version.js?release=20261219-aeris-task58-workspaces": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261219-aeris-task58-workspaces": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261219-aeris-task58-workspaces": "06337206182cee06efa9cb74b8c6feaa97745a221456c3e08b725e7f1ff2efb5",
  "/js/core/home-preferences.js?release=20261219-aeris-task58-workspaces": "423c698558007df7607a36805156bff00c636191508741ac91be2baab34066ca",
  "/js/core/home-floating.js?release=20261219-aeris-task58-workspaces": "e14bcd9d92a6a09224ba6e875b8c47e095dcd66e20221feaacfc138b317d567a",
  "/js/tools/room-store.js?release=20261219-aeris-task58-workspaces": "c2daf99afa171d311e92c1698360ca2e0d8a9d58477fc05228f1aeb502f364eb",
  "/js/tools/room-client.js?release=20261219-aeris-task58-workspaces": "f59c02af1a76d881ee12c120e7aa1f164a74ed8686c8bf5bfdbe87c452e7beb6",
  "/js/tools/room-crypto.js?release=20261219-aeris-task58-workspaces": "ea065b6336a0411161d17bfa7ca3c1ed32d3f6a7a8490544b3fbacc76f3b9395",
  "/js/tools/room-media.js?release=20261219-aeris-task58-workspaces": "aaee652d08b4f63a4bc0a343289e48e14e26be987c65507949fbf27513148ed4",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task58-workspaces": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261219-aeris-task58-workspaces": "8765164391430470e153c80befa4c032dcbc1a81dcb87b64589112e4271de5b3",
  "/js/language/study-plan.js?release=20261219-aeris-task58-workspaces": "ef136177544859cd17209540744d2134493b27f67b0601aac4df8b7c02dd332e",
  "/js/language/study-planner-view.js?release=20261219-aeris-task58-workspaces": "405785391f7c9d5421402671a0f4f8dee5d34fe43e82f4595f036f07f4138a1a",
  "/js/tools/share-viewer.js?release=20261219-aeris-task58-workspaces": "dd1c257d8b9ad06f8699a71b5569a8b9eb3100e88c3ad4d6fd6ea67422f7cfba",
  "/share-entry.js?release=20261219-aeris-task58-workspaces": "26028540431ec073ea373bfdc9547511f8051660f6d18b3de978bd2df12a3cbc",
  "/js/language/pk.js?release=20261219-aeris-task58-workspaces": "5dbe5462daa0fffc1b82fa04b8ee55698a5eef94a0731095fc634f585acc2a1a",
  "/js/tools/workflow-rule.js?release=20261219-aeris-task58-workspaces": "9a57870fc5fc3eb697b8ea91774d142182ae08559caac443f85cca6e0384f334",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task58-workspaces": "62291dd3a36dee3b3e7c9d46542297accc25348d7bac9d90be7f49d479e2a485",
  "/js/account/event-copy.js?release=20261219-aeris-task58-workspaces": "a11d23db02ec3778fe129dfa04f6a680b2ba4f12d09d524843a71a5fa3c6b6e8",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task58-workspaces": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261219-aeris-task58-workspaces": "04acf6668035557d9071b6392af6f46ee1760d3e2d72aeb72744ffc00c868ab3",
  "/js/core/messages.js?release=20261219-aeris-task58-workspaces": "119e60b362e0835a197c67755a21276a6cbd7db170ae1f4f99fdc44d039dc1a8",
  "/js/core/language-preference.js?release=20261219-aeris-task58-workspaces": "6cc04dec4d875845a976522bee2d89f1e9d7c2ab3fe612fc7b802fbfcb7eb45f",
  "/js/core/i18n.js?release=20261219-aeris-task58-workspaces": "79365a6be7aedde52bd1e1a53fc19673374603384099e17d973c3f8625320196",
  "/js/account/backup-envelope.js?release=20261219-aeris-task58-workspaces": "99f89bc6516200798871f69b04a7fb73c3aa71e668622f25417751cf6d237d06",
  "/js/account/security-copy.js?release=20261219-aeris-task58-workspaces": "fba72640db78ac0c7c964a48305ef8f7e656fabc31ff1115026d5504b5d7a4e6",
  "/js/account/site-messages.js?release=20261219-aeris-task58-workspaces": "07e5a742fd5da0f23882d2039e761a57f80ddf0e1a30cebdced8a0e0fc1e517a",
  "/js/admin/console.js?release=20261219-aeris-task58-workspaces": "178a52c16ec3b3a71b88167ed12ec6d2857b3617b156f3c537ea4ccb2b225dd1",
  "/js/core/html.js?release=20261219-aeris-task58-workspaces": "2e58d0cc769cae7239a37731fe7bae080503b4fb7df170d97cf2704f46c60944",
  "/js/core/messages/features.js?release=20261219-aeris-task58-workspaces": "809fbd110a91f55c7fe8be23eb02fca1ed63636b715141202d5f37c89c56d619",
  "/js/core/messages/operations.js?release=20261219-aeris-task58-workspaces": "bc288856ca026909514553476d07c364eed08069662d575aa03b0308426694b6",
  "/js/core/messages/services.js?release=20261219-aeris-task58-workspaces": "5e0fce1b47c9bb2fc13e22113b3dc1708b85e81168cdf51aca1485ad7ff31025",
  "/js/core/messages/workspace.js?release=20261219-aeris-task58-workspaces": "e0f7ae85a9a984f506a5b85eee0c6ed96de0eb3d45f5b281aa2a62697c0da597",
  "/js/core/offline-recovery.js?release=20261219-aeris-task58-workspaces": "3276c0556535d0e163a34d0d451b509bd57a11599a4cbc2c52f5f7b1121b63e7",
  "/js/core/product-updates.js?release=20261219-aeris-task58-workspaces": "f5f4b5a9a27c6c8f20198b7a0a21aa1fa32cbcf3b1267a3ac15078f5e74f0a1c",
  "/js/core/public-trial.js?release=20261219-aeris-task58-workspaces": "7ddc2d5af00fe4d20089800f462c3e4f58a40ac7c909d8fb13df88a613f7b394",
  "/js/finance/ledger-model.js?release=20261219-aeris-task58-workspaces": "f1821e9a622a959e5146cdbb2ada35af293a6920532b892ae60e68af92cea2d5",
  "/js/language/practice.js?release=20261219-aeris-task58-workspaces": "9b135e58112b6926ba5477711ef4fd64b6655d47b50f9571f2b99946fc5bbc29",
  "/js/language/review.js?release=20261219-aeris-task58-workspaces": "2db7c9ecebad9ea0f6cb0d0eb68578fe251ef715900e435372ae512ad20761d9",
  "/js/language/session-storage.js?release=20261219-aeris-task58-workspaces": "3435e516a624d256a30e902508bef4c5447f9ae3ed2fd4f601a839fa9a804b04",
  "/js/language/study-dashboard.js?release=20261219-aeris-task58-workspaces": "5ccfa61eabf212fe0330aca4ca86064ba65036367986306853c16a5e36a38dce",
  "/js/language/sync-controller.js?release=20261219-aeris-task58-workspaces": "0d454fdc350d2072018c0254a6928675c0c7f138cca67dbe208e97c484fd9246",
  "/js/membership/checkout.js?release=20261219-aeris-task58-workspaces": "2cdee66c3bc1facbbab5ac90d9d1f9290a97dc24760e632a4cd9b9f9bb7ed720",
  "/js/tools/file-image-view.js?release=20261219-aeris-task58-workspaces": "a6cb2cfc3328eb76ff395d06e5c4d162dff9ae70b28c1e9497ef8776c4da00ff",
  "/js/tools/random-view.js?release=20261219-aeris-task58-workspaces": "e76910004d7fc727b48ea9cd8243ee96d36e782f97c1edd29d8a2dad4f14c63e",
  "/js/tools/text-view.js?release=20261219-aeris-task58-workspaces": "41f8416f9485d9d47a83f0ca299bfa324938fd2e97b034a83716ccd30d2abdc1",
  "/js/tools/workflow-edges.js?release=20261219-aeris-task58-workspaces": "73ce3410cb61fb2ddc09f252eff3d346c798ecdf8279d1c83cc2df5c4e91b748",
  "/js/tools/workflow-io.js?release=20261219-aeris-task58-workspaces": "811188f24f3f38f4d2b4eecb0f23a1cc503e9ad58ff6b78ad2a94ce3f12d0d3c",
  "/js/tools/workflow-runner.js?release=20261219-aeris-task58-workspaces": "abe42a6a0b12d872a8568c5904db86f7981b109bbba13f655665d37ed594aa45",
  "/js/transfer/queue.js?release=20261219-aeris-task58-workspaces": "806ad0e094c879242b7b4be97f598c39d5021e516e8b2b9712c8f5e8da96c5ca",
  "/js/core/entry-guard.js?release=20261219-aeris-task58-workspaces": "c7b18569fbbbd0ef79ce1fc90671ff36eadc0c82daf6a8c24b6c78935a26fc17",
  "/assets/knowledge.css?release=20261219-aeris-task58-workspaces": "7215540826736af0699450ebde1641a5a97c9c24a6e4b4046afc60bbe7a58ec7",
  "/assets/curriculum.css?release=20261219-aeris-task58-workspaces": "6c1311a82a9d6bcd95eb388d855ed63777b057e18ccfda58d94378a975952285",
  "/assets/profile.css?release=20261219-aeris-task58-workspaces": "832612419e4af339c82b60637f2c9db88fefdd3e36ba762f00c3a951ed122740"
});
const PUBLICATION_HASH = "678287ae170d8b40132c492467442740e7122e9ea3e2a7923daed95256dcb405";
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
