const CACHE = "wyj-shell-20261219-aeris-task65-pull-refresh-r2-es-modules";
const RELEASE = "20261219-aeris-task65-pull-refresh-r2";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261219-aeris-task65-pull-refresh-r2",
  "/product-ui.css?release=20261219-aeris-task65-pull-refresh-r2",
  "/design-system.css?release=20261219-aeris-task65-pull-refresh-r2",
  "/public-experience.css?release=20261219-aeris-task65-pull-refresh-r2",
  "/workspace-experience.css?release=20261219-aeris-task65-pull-refresh-r2",
  "/spatial-experience.css?release=20261219-aeris-task65-pull-refresh-r2",
  "/changelog.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/learning-sync.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/app.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/core/api.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/core/changelog.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/core/capabilities.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/core/config.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/core/router.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/core/session.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/core/storage.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/core/ui.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/core/design-system.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/core/download.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/core/perf.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/core/motion.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/core/keyed-list.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/core/public-experience.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/favicon.ico?release=20261219-aeris-task65-pull-refresh-r2",
  "/assets/brand/favicon-32.png?release=20261219-aeris-task65-pull-refresh-r2",
  "/assets/brand/apple-touch-icon.png?release=20261219-aeris-task65-pull-refresh-r2",
  "/assets/brand/aeris-maskable-512.png?release=20261219-aeris-task65-pull-refresh-r2",
  "/assets/brand/aeris-lockup.png?release=20261219-aeris-task65-pull-refresh-r2",
  "/icon-192.png?release=20261219-aeris-task65-pull-refresh-r2",
  "/icon-512.png?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/finance/app.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/finance/candidates.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/finance/disclosure.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/transfer/app.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/transfer/updates.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/language/achievements.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/language/history.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/language/pdf.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/language/mastery.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/language/mastery-state.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/language/mastery-journal.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/language/quiz.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/language/speech.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/language/speech-rate.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/language/sync-adapter.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/language/wrong-book.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/membership/account.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/membership/plans.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/membership/recharge.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/admin/formatters.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/tools.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/tools/catalog.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/tools/file.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/tools/image.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/tools/random.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/tools/runner.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/tools/temporary.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/tools/text.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/workflows.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261219-aeris-task65-pull-refresh-r2",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261219-aeris-task65-pull-refresh-r2", "/js/core/feature-console.js?release=20261219-aeris-task65-pull-refresh-r2");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261219-aeris-task65-pull-refresh-r2");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261219-aeris-task65-pull-refresh-r2");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261219-aeris-task65-pull-refresh-r2", "/js/core/home-widget-data.js?release=20261219-aeris-task65-pull-refresh-r2");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261219-aeris-task65-pull-refresh-r2");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261219-aeris-task65-pull-refresh-r2", "/js/core/parked-rows.js?release=20261219-aeris-task65-pull-refresh-r2", "/js/core/dashboard.js?release=20261219-aeris-task65-pull-refresh-r2", "/js/finance/format.js?release=20261219-aeris-task65-pull-refresh-r2", "/js/tools/digest-worker.js?release=20261219-aeris-task65-pull-refresh-r2");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task65-pull-refresh-r2",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261219-aeris-task65-pull-refresh-r2"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261219-aeris-task65-pull-refresh-r2", "/js/account/policy-page.js?release=20261219-aeris-task65-pull-refresh-r2", "/js/account/policy-version.js?release=20261219-aeris-task65-pull-refresh-r2", "/js/account/password-policy.js?release=20261219-aeris-task65-pull-refresh-r2", "/js/account/password-fields.js?release=20261219-aeris-task65-pull-refresh-r2"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261219-aeris-task65-pull-refresh-r2", "/js/core/home-floating.js?release=20261219-aeris-task65-pull-refresh-r2"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/tools/room-client.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/tools/room-crypto.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/tools/room-media.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/tools/room.js?release=20261219-aeris-task65-pull-refresh-r2",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/language/study-planner-view.js?release=20261219-aeris-task65-pull-refresh-r2",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/share-entry.js?release=20261219-aeris-task65-pull-refresh-r2",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261219-aeris-task65-pull-refresh-r2"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task65-pull-refresh-r2",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/core/locale.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/core/messages.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/core/language-preference.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/core/i18n.js?release=20261219-aeris-task65-pull-refresh-r2",
];
const TASK54_SHELL = [
  "/js/account/backup-envelope.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/account/security-copy.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/account/site-messages.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/admin/console.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/core/html.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/core/messages/features.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/core/messages/operations.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/core/messages/services.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/core/messages/workspace.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/core/offline-recovery.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/core/product-updates.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/core/public-trial.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/finance/ledger-model.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/language/practice.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/language/review.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/language/session-storage.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/language/study-dashboard.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/language/sync-controller.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/membership/checkout.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/tools/file-image-view.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/tools/random-view.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/tools/text-view.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/tools/workflow-edges.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/tools/workflow-io.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/tools/workflow-runner.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/js/transfer/queue.js?release=20261219-aeris-task65-pull-refresh-r2",
];
const TASK57_SHELL = [
  "/js/core/entry-guard.js?release=20261219-aeris-task65-pull-refresh-r2",
  "/assets/knowledge.css?release=20261219-aeris-task65-pull-refresh-r2",
  "/assets/curriculum.css?release=20261219-aeris-task65-pull-refresh-r2",
  "/assets/profile.css?release=20261219-aeris-task65-pull-refresh-r2",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL, ...TASK54_SHELL, ...TASK57_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "f8d18c8a135c942bd1de08b0c0af7fbfed15ef0e8a540d36845262210b29b2d1",
  "/index.html": "f8d18c8a135c942bd1de08b0c0af7fbfed15ef0e8a540d36845262210b29b2d1",
  "/styles.css?release=20261219-aeris-task65-pull-refresh-r2": "cb4dad7abefb9fbf6af98fd4777b810d191c4bb34cea4fda0b5e8378838e217e",
  "/product-ui.css?release=20261219-aeris-task65-pull-refresh-r2": "ec6f585e03013ea0d3230656ea0b6ffd8dd3204bf5b09d22985d2c7592fe969c",
  "/design-system.css?release=20261219-aeris-task65-pull-refresh-r2": "a9fd3c982b960bcd1d3f773237e45c4a240ead20abf3375e2449c7c73cac6822",
  "/public-experience.css?release=20261219-aeris-task65-pull-refresh-r2": "2535d483b0be92884dd4b8f590d5a6f3edc0b2796da24337b123c64be595b77c",
  "/workspace-experience.css?release=20261219-aeris-task65-pull-refresh-r2": "d4b8991857ec03941b2939934891f00ae5127541e29fd6e45553f3006e043f71",
  "/spatial-experience.css?release=20261219-aeris-task65-pull-refresh-r2": "58a8c0c0dc1a823db654f3f7b6b885b2a75e5032411ed51b779f7bb3b12927f4",
  "/changelog.js?release=20261219-aeris-task65-pull-refresh-r2": "e998d5b76eb8607b80846a7cd7675179d25cf58798a08766818c4b7aa8f6a1bf",
  "/learning-sync.js?release=20261219-aeris-task65-pull-refresh-r2": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261219-aeris-task65-pull-refresh-r2": "d6242faf5097cc8582aa9cde9a3075bd325145361b7232c6004b4f98bbee659b",
  "/js/core/api.js?release=20261219-aeris-task65-pull-refresh-r2": "64a7a9e9cb5648d252171db9bbaaf940f0fdf8c2b082b83caab941063ba7284c",
  "/js/core/changelog.js?release=20261219-aeris-task65-pull-refresh-r2": "56016ac3c8511e01d9960e41d1389f149596d3ef1ebe887afd212986781d05a9",
  "/js/core/capabilities.js?release=20261219-aeris-task65-pull-refresh-r2": "452a318d6ab74d116e966788dd11c0cbd6c330ea600cda969ba2ddd1177acb0f",
  "/js/core/config.js?release=20261219-aeris-task65-pull-refresh-r2": "c113e8164e509fff8f029e093f99efed2c5f416f2ea4bc9771f852313c65040d",
  "/js/core/router.js?release=20261219-aeris-task65-pull-refresh-r2": "706e76374c3253686669233aba056caf3052bd44a37f0250e67ae87e3f968bbb",
  "/js/core/session.js?release=20261219-aeris-task65-pull-refresh-r2": "2a309ba1c1db5d25d61a14f71c2bbcd80f29c3811d67cb1bed75cf33bbe3e517",
  "/js/core/storage.js?release=20261219-aeris-task65-pull-refresh-r2": "c78a38fbeaf5e951b7504db51a3533d92b8d87c19b8c92fad93b682e578b5542",
  "/js/core/ui.js?release=20261219-aeris-task65-pull-refresh-r2": "b22367677bc5b8fd5241b4b28e39015fe2f34be07d413ba7378d7aadc2737c9d",
  "/js/core/design-system.js?release=20261219-aeris-task65-pull-refresh-r2": "662cc4f32d9263979caa326f602b6e59c874e0a1b9494665f5dd6d9cf39e3dde",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task65-pull-refresh-r2": "cb2c3e396e901a42398c9d911d8fbf21c16c09c2b19c94f0e59f95f753c37fce",
  "/js/core/download.js?release=20261219-aeris-task65-pull-refresh-r2": "f6bb3ea4d0db1f5fee7fcd8c52e79e0242eaf5d0eafed3212ab5a3f155884910",
  "/js/core/perf.js?release=20261219-aeris-task65-pull-refresh-r2": "8ed18cbb9f1d35b72604beb38d9324bb5e6a7167d1a0afedab953b55b988fabe",
  "/js/core/motion.js?release=20261219-aeris-task65-pull-refresh-r2": "e41044eebc0fea336a13cfb81a2f6102f77731f9e445b401993a33891bea3d48",
  "/js/core/keyed-list.js?release=20261219-aeris-task65-pull-refresh-r2": "5173e9bf7c6023af65212d431c267b37ddb70a5dc36558b795c1c349fbd1b9b8",
  "/js/core/public-experience.js?release=20261219-aeris-task65-pull-refresh-r2": "982f6054ea48775a623ff33f692b31d1dbbd4cc2abebeb6dfba51f1fec49bde4",
  "/js/finance/app.js?release=20261219-aeris-task65-pull-refresh-r2": "b30ca0e47b8bc4bd988782e2623a1bd3003abe9620c627a2e56bba8321fd257e",
  "/js/finance/candidates.js?release=20261219-aeris-task65-pull-refresh-r2": "718e02b774261007110a41b050683018771d54dfb360f8c1846675898fe2f49f",
  "/js/finance/disclosure.js?release=20261219-aeris-task65-pull-refresh-r2": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task65-pull-refresh-r2": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261219-aeris-task65-pull-refresh-r2": "7e923cacec8069ae4dd9eb3ef91c31c343287dc68e993b009272ce889ec41ba8",
  "/js/transfer/updates.js?release=20261219-aeris-task65-pull-refresh-r2": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261219-aeris-task65-pull-refresh-r2": "d75a91213fce229040cc34137434e84eacf18ffe5efac6ec2e6617724f70ee03",
  "/js/language/history.js?release=20261219-aeris-task65-pull-refresh-r2": "9fc4dac68206e42b3d90ec94b707b5a25f5134fd30b1e87478410ede6fcc1ed3",
  "/js/language/pdf.js?release=20261219-aeris-task65-pull-refresh-r2": "e09a0f48e447adde753058bc31ebe739a9f423c0727e1b59374c4ae6a6d9cf19",
  "/js/language/mastery.js?release=20261219-aeris-task65-pull-refresh-r2": "5780837337cfda05fc28e43050f29a06e040543dc2cdc8df9893d82000023e3f",
  "/js/language/mastery-state.js?release=20261219-aeris-task65-pull-refresh-r2": "0c9ea77377af26a7c5d8621797e0c246c4b6bfa6f566c09021113abc38a0bb74",
  "/js/language/mastery-journal.js?release=20261219-aeris-task65-pull-refresh-r2": "f3386a8ac9d03001231f78a058921cc16893bf6ff65ed159334b97c738b17ee1",
  "/js/language/quiz.js?release=20261219-aeris-task65-pull-refresh-r2": "5cef38188a218e811e1920f4581502570e491c5ece4eeef1ee1456f250138bd9",
  "/js/language/speech.js?release=20261219-aeris-task65-pull-refresh-r2": "72fbdd0545198adf737dfd67be5afa9dbfa50c87655e198c6173ca01e7ee6110",
  "/js/language/speech-rate.js?release=20261219-aeris-task65-pull-refresh-r2": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261219-aeris-task65-pull-refresh-r2": "924f41f3d1e17b91ad31dbb7391bd63f647b1afda15ff3172fde5532f224aa2f",
  "/js/language/wrong-book.js?release=20261219-aeris-task65-pull-refresh-r2": "90005844dcd60e60013f0e27c04f4d278ea5c53eee2c41d44e1bf7a747cc29a0",
  "/js/membership/account.js?release=20261219-aeris-task65-pull-refresh-r2": "82999ad462bf6217ac2a03133526cbd2403767f9f3fa450a0b872587b2247796",
  "/js/membership/plans.js?release=20261219-aeris-task65-pull-refresh-r2": "51417b3974ec6388ba3a1a60d8ca5706d26eb2699bd08baf7a9429bf17c0203a",
  "/js/membership/recharge.js?release=20261219-aeris-task65-pull-refresh-r2": "866c816fe1eae0405a3a41bc0f407335b1cde0e389e5cb6a6c7ba51f91e05985",
  "/js/admin/formatters.js?release=20261219-aeris-task65-pull-refresh-r2": "bbb0217a3ed721b2c0e084748e9316de7dfcdcce4bb82dcc6ad6168ad8f570c6",
  "/tools.js?release=20261219-aeris-task65-pull-refresh-r2": "efd44544bcaf79a25275197e3441552fd3c4963050767ff69bc0d1882376d883",
  "/js/tools/catalog.js?release=20261219-aeris-task65-pull-refresh-r2": "15bc30f3410a56de21c7dbebda62025e52e0d66995bb810f388326ad989f1c1c",
  "/js/tools/file.js?release=20261219-aeris-task65-pull-refresh-r2": "ffe922492577897aa6dfb89316624e5be74852fec0a58221fd48a4c47c785515",
  "/js/tools/image.js?release=20261219-aeris-task65-pull-refresh-r2": "308ba51e0ccb68954f65782123ef8264fad557d86a77ce4f4c23c28aff8c18f4",
  "/js/tools/random.js?release=20261219-aeris-task65-pull-refresh-r2": "4dd6c3f7fc3dda33756d9e140609cccea85ccec83477948a4298a9888a8f5a5b",
  "/js/tools/runner.js?release=20261219-aeris-task65-pull-refresh-r2": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261219-aeris-task65-pull-refresh-r2": "0146593a4183466e0e40f563feebcae5d2ac4cdb408d33557ff30f1fa077766f",
  "/js/tools/text.js?release=20261219-aeris-task65-pull-refresh-r2": "05ef2349fe4b0a0732a68efcf5af1d922846f6b85b8b2892014b340ef0dad13c",
  "/workflows.js?release=20261219-aeris-task65-pull-refresh-r2": "ba006235d085e25182a5e7964b8eb59efdea970c9715a7bd364ecc88cabc30fb",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261219-aeris-task65-pull-refresh-r2": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261219-aeris-task65-pull-refresh-r2": "c813708f24ddf43fec9aab22074db69295016a07e2c8a2073d78def8668c386a",
  "/js/core/feature-console.js?release=20261219-aeris-task65-pull-refresh-r2": "bed1d33323200416a9d03bafe568ec61cc7b000e2c63e727342366019c895957",
  "/js/core/startup.js?release=20261219-aeris-task65-pull-refresh-r2": "e9de67976a2ef049961d772f2751bfd12ab3284f84700991cfba99800b90c41e",
  "/js/core/home-widget-layout.js?release=20261219-aeris-task65-pull-refresh-r2": "b87a7822bfe6c6849155a6c92f71ba9d28f367b6a6c0e4f7d396d2e2b1600204",
  "/js/core/home-widgets.js?release=20261219-aeris-task65-pull-refresh-r2": "b295bc82d66440163e3bf3051c5a04c7ba0a6823d94c1ae71d64a21e6ed28cae",
  "/js/core/home-widget-data.js?release=20261219-aeris-task65-pull-refresh-r2": "4a3ea51498aafa13b2e085da1aba388cc35364d2633aac54154cf2f070d7d871",
  "/js/transfer/upload-part.js?release=20261219-aeris-task65-pull-refresh-r2": "9264d2d1cb089892a892cf06dc76db34c5194df4d525659192a4c668b3c15057",
  "/js/core/lazy-controller.js?release=20261219-aeris-task65-pull-refresh-r2": "05e1e819793b8230383baf3e10cc21ea3a777f94845389f411500fbfdf1695fd",
  "/js/core/parked-rows.js?release=20261219-aeris-task65-pull-refresh-r2": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261219-aeris-task65-pull-refresh-r2": "6a1251a8cd3cc24d8b6cb13673ae4d67af985ecf43da2bd71941d7e823f765b3",
  "/js/finance/format.js?release=20261219-aeris-task65-pull-refresh-r2": "b072c13b9382df8eb4fd6426ea758323ce0f2cf34f7d09b3b94120a4aca58fed",
  "/js/tools/digest-worker.js?release=20261219-aeris-task65-pull-refresh-r2": "8d9b76f52c735e405ef15785f2fc66c384c9d054d701d7e004470c8b79b1d2ae",
  "/js/language/wrong-review.js?release=20261219-aeris-task65-pull-refresh-r2": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task65-pull-refresh-r2": "f165b51377f46ea9dbcadebc3e830262f2247d47d036c516b037ff5cf74ff0bc",
  "/js/finance/money.js?release=20261219-aeris-task65-pull-refresh-r2": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261219-aeris-task65-pull-refresh-r2": "f95bb8615d1d7bdabea25943b46a176198cc4af9f1bd62217bd620fb7d807eac",
  "/js/account/policy-page.js?release=20261219-aeris-task65-pull-refresh-r2": "ceb27e3ad52161eddce425fa74f632d6537c5271a042609edce2060b26a3a26d",
  "/js/account/policy-version.js?release=20261219-aeris-task65-pull-refresh-r2": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261219-aeris-task65-pull-refresh-r2": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261219-aeris-task65-pull-refresh-r2": "f9da28295841325bb329a22738d08037337294962b01cdb9554dd7bdd9466409",
  "/js/core/home-preferences.js?release=20261219-aeris-task65-pull-refresh-r2": "5756d3db7b52392630c98315e47d93acbd4f373ad247f8787a561b0f0d7283ea",
  "/js/core/home-floating.js?release=20261219-aeris-task65-pull-refresh-r2": "af27e88a72e69405e56c4b3065c7bbb6f647af27d7977c794db36256af10c1cd",
  "/js/tools/room-store.js?release=20261219-aeris-task65-pull-refresh-r2": "c578ec84280c216e3ee15a01fe10ed6748eb5a3388deda447ea8d456a3ccc23f",
  "/js/tools/room-client.js?release=20261219-aeris-task65-pull-refresh-r2": "48fbe4e42be069343fdd887d4bf8b3ad1d14af06d20fceb7b2a13c4fb047291d",
  "/js/tools/room-crypto.js?release=20261219-aeris-task65-pull-refresh-r2": "a2db49f573dd2eb156cefeeab066aa3828649ce5e367bbf77234aebcddf066a1",
  "/js/tools/room-media.js?release=20261219-aeris-task65-pull-refresh-r2": "effccd93edbf493f70d9431f032068e2f23ee5b2fcff6d0be3185c29511ff3fd",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task65-pull-refresh-r2": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261219-aeris-task65-pull-refresh-r2": "a20edf868c9d94dfad8c74896001af03454597aef4c38d7f86b7fbd6a4c44c98",
  "/js/language/study-plan.js?release=20261219-aeris-task65-pull-refresh-r2": "cc46166e7b5abec05e0749f609515c8456571a9694ecffa9e17993a2d4c93d67",
  "/js/language/study-planner-view.js?release=20261219-aeris-task65-pull-refresh-r2": "44b36dde7b46c197d12643e905f7d36522383d595d25d539718ba2efe5336522",
  "/js/tools/share-viewer.js?release=20261219-aeris-task65-pull-refresh-r2": "ab981b12a1d46798f1afa71a3753d6a1fa5eb1a24f8c696c423392a6df55f93b",
  "/share-entry.js?release=20261219-aeris-task65-pull-refresh-r2": "54eb44e098e9612e44a7227cdf0553d9521ec8e26162754ec192f3d85583356d",
  "/js/language/pk.js?release=20261219-aeris-task65-pull-refresh-r2": "ce87c3362506593eea3895f22ba7a9aedc58c50cdc3b024a0791a05750e04771",
  "/js/tools/workflow-rule.js?release=20261219-aeris-task65-pull-refresh-r2": "254f7a73a289d495dbcb6190d2d9c7c2ead788137a54b90813e1aa611e031025",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task65-pull-refresh-r2": "a521adeadf9995f22b85ab7fa8dfcb3bfb5dc8033a87026de51e7f7e7b10d962",
  "/js/account/event-copy.js?release=20261219-aeris-task65-pull-refresh-r2": "e630d72f9d60547fbd82882407dcd7cdc9360f8dea4ec8cc1d6d33834ccc1c12",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task65-pull-refresh-r2": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261219-aeris-task65-pull-refresh-r2": "04acf6668035557d9071b6392af6f46ee1760d3e2d72aeb72744ffc00c868ab3",
  "/js/core/messages.js?release=20261219-aeris-task65-pull-refresh-r2": "0e91f78561c1aa817fdfa8ca54ac746311bc74a5e7ff3777bb083d94e9aecf0e",
  "/js/core/language-preference.js?release=20261219-aeris-task65-pull-refresh-r2": "d4194b7f65228c78be714eaff87bdbf7c5d37bfa41d0b4e7ed309a9904b4711e",
  "/js/core/i18n.js?release=20261219-aeris-task65-pull-refresh-r2": "bdb853a35310c91b5b7d9f20f45c271ea396cc43ef026e784413b3ec2b013de4",
  "/js/account/backup-envelope.js?release=20261219-aeris-task65-pull-refresh-r2": "5437c28cd4c8600457341ebafd53483c515e159750bc4c6c29e7746e5f9fb82e",
  "/js/account/security-copy.js?release=20261219-aeris-task65-pull-refresh-r2": "dabb59946cfa0f51f2f5146eeb8b4f586178e0132c7e64311e73a52bcf524419",
  "/js/account/site-messages.js?release=20261219-aeris-task65-pull-refresh-r2": "117781b65cbde603aa2e12e90c4152160d3b75c97761edead40cdded6e3b40db",
  "/js/admin/console.js?release=20261219-aeris-task65-pull-refresh-r2": "9bd224a6facef7aad41a68b06d6d84071c9e96376c6d9273c2d6e2b54132211b",
  "/js/core/html.js?release=20261219-aeris-task65-pull-refresh-r2": "2e58d0cc769cae7239a37731fe7bae080503b4fb7df170d97cf2704f46c60944",
  "/js/core/messages/features.js?release=20261219-aeris-task65-pull-refresh-r2": "809fbd110a91f55c7fe8be23eb02fca1ed63636b715141202d5f37c89c56d619",
  "/js/core/messages/operations.js?release=20261219-aeris-task65-pull-refresh-r2": "bc288856ca026909514553476d07c364eed08069662d575aa03b0308426694b6",
  "/js/core/messages/services.js?release=20261219-aeris-task65-pull-refresh-r2": "5e0fce1b47c9bb2fc13e22113b3dc1708b85e81168cdf51aca1485ad7ff31025",
  "/js/core/messages/workspace.js?release=20261219-aeris-task65-pull-refresh-r2": "78fa8043a30dbddb93187b102b3acda9f702f0ab26c3670af1e5891a9c54912e",
  "/js/core/offline-recovery.js?release=20261219-aeris-task65-pull-refresh-r2": "99934b48dca2f25854f45e147f7a590c85894273f364408fd502fb51edafad1d",
  "/js/core/product-updates.js?release=20261219-aeris-task65-pull-refresh-r2": "54b87b70dd6e203bc24c090a20ab5d9e26a1727b58db4c5c9c516117baa617a8",
  "/js/core/public-trial.js?release=20261219-aeris-task65-pull-refresh-r2": "9f0ac996af6cc1cf276e19793983f175929f2677818c2b0e7b5acb32f0220754",
  "/js/finance/ledger-model.js?release=20261219-aeris-task65-pull-refresh-r2": "8eb0026c293e91f14f5825e695d9a1b739071e0085890406d28543134b52f267",
  "/js/language/practice.js?release=20261219-aeris-task65-pull-refresh-r2": "ab1c1a6ae2c6b0d97032bceb9bf517687c33c025dec6fd7d5bf8d3485bff5528",
  "/js/language/review.js?release=20261219-aeris-task65-pull-refresh-r2": "578b527b9c85abf94ad4d8d7223f144030750b20d550c9959c708119cde0b32c",
  "/js/language/session-storage.js?release=20261219-aeris-task65-pull-refresh-r2": "54871d3be9c4ca6651736552df2fe078fcb1318ba179dc838bb0e640e08d47b6",
  "/js/language/study-dashboard.js?release=20261219-aeris-task65-pull-refresh-r2": "b1a767a4fd300bf153145868d02fb3e84f5388ec328a3abdee328dc86d65dceb",
  "/js/language/sync-controller.js?release=20261219-aeris-task65-pull-refresh-r2": "fa0e51a9b3313beeab04d39eef7daed891ecff1d05d9ddb3f5e4089f85dc2861",
  "/js/membership/checkout.js?release=20261219-aeris-task65-pull-refresh-r2": "c2fe48ac35e3b75148c32ff40c5133c91ec6113e3d99251a4763f713c37d07fb",
  "/js/tools/file-image-view.js?release=20261219-aeris-task65-pull-refresh-r2": "847670d99d2dacd0639653ff467e2be5ba474935f63c0f35891c353df68e7e49",
  "/js/tools/random-view.js?release=20261219-aeris-task65-pull-refresh-r2": "8354eb609aede6e216f90899af075aabf353488503d9303738ca718e1023430a",
  "/js/tools/text-view.js?release=20261219-aeris-task65-pull-refresh-r2": "8e3aafd0ecacd4094af217047e3c4dab7066e17385afc50e255a687753f858e4",
  "/js/tools/workflow-edges.js?release=20261219-aeris-task65-pull-refresh-r2": "73ce3410cb61fb2ddc09f252eff3d346c798ecdf8279d1c83cc2df5c4e91b748",
  "/js/tools/workflow-io.js?release=20261219-aeris-task65-pull-refresh-r2": "811188f24f3f38f4d2b4eecb0f23a1cc503e9ad58ff6b78ad2a94ce3f12d0d3c",
  "/js/tools/workflow-runner.js?release=20261219-aeris-task65-pull-refresh-r2": "abe42a6a0b12d872a8568c5904db86f7981b109bbba13f655665d37ed594aa45",
  "/js/transfer/queue.js?release=20261219-aeris-task65-pull-refresh-r2": "806ad0e094c879242b7b4be97f598c39d5021e516e8b2b9712c8f5e8da96c5ca",
  "/js/core/entry-guard.js?release=20261219-aeris-task65-pull-refresh-r2": "c7b18569fbbbd0ef79ce1fc90671ff36eadc0c82daf6a8c24b6c78935a26fc17",
  "/assets/knowledge.css?release=20261219-aeris-task65-pull-refresh-r2": "7215540826736af0699450ebde1641a5a97c9c24a6e4b4046afc60bbe7a58ec7",
  "/assets/curriculum.css?release=20261219-aeris-task65-pull-refresh-r2": "6c1311a82a9d6bcd95eb388d855ed63777b057e18ccfda58d94378a975952285",
  "/assets/profile.css?release=20261219-aeris-task65-pull-refresh-r2": "832612419e4af339c82b60637f2c9db88fefdd3e36ba762f00c3a951ed122740"
});
const PUBLICATION_HASH = "53681cdaef123b8e3356ab8578c076596e96a40e61b6c4f70faecc2101058d1f";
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
