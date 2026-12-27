const CACHE = "wyj-shell-20261221-aeris-v70-accounts-es-modules";
const RELEASE = "20261221-aeris-v70-accounts";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261221-aeris-v70-accounts",
  "/product-ui.css?release=20261221-aeris-v70-accounts",
  "/design-system.css?release=20261221-aeris-v70-accounts",
  "/public-experience.css?release=20261221-aeris-v70-accounts",
  "/workspace-experience.css?release=20261221-aeris-v70-accounts",
  "/spatial-experience.css?release=20261221-aeris-v70-accounts",
  "/changelog.js?release=20261221-aeris-v70-accounts",
  "/learning-sync.js?release=20261221-aeris-v70-accounts",
  "/app.js?release=20261221-aeris-v70-accounts",
  "/js/core/api.js?release=20261221-aeris-v70-accounts",
  "/js/core/changelog.js?release=20261221-aeris-v70-accounts",
  "/js/core/capabilities.js?release=20261221-aeris-v70-accounts",
  "/js/core/config.js?release=20261221-aeris-v70-accounts",
  "/js/core/router.js?release=20261221-aeris-v70-accounts",
  "/js/core/session.js?release=20261221-aeris-v70-accounts",
  "/js/core/storage.js?release=20261221-aeris-v70-accounts",
  "/js/core/ui.js?release=20261221-aeris-v70-accounts",
  "/js/core/design-system.js?release=20261221-aeris-v70-accounts",
  "/js/core/public-ui-policy.js?release=20261221-aeris-v70-accounts",
  "/js/core/download.js?release=20261221-aeris-v70-accounts",
  "/js/core/perf.js?release=20261221-aeris-v70-accounts",
  "/js/core/motion.js?release=20261221-aeris-v70-accounts",
  "/js/core/keyed-list.js?release=20261221-aeris-v70-accounts",
  "/js/core/public-experience.js?release=20261221-aeris-v70-accounts",
  "/favicon.ico?release=20261221-aeris-v70-accounts",
  "/assets/brand/favicon-32.png?release=20261221-aeris-v70-accounts",
  "/assets/brand/apple-touch-icon.png?release=20261221-aeris-v70-accounts",
  "/assets/brand/aeris-maskable-512.png?release=20261221-aeris-v70-accounts",
  "/assets/brand/aeris-lockup.png?release=20261221-aeris-v70-accounts",
  "/icon-192.png?release=20261221-aeris-v70-accounts",
  "/icon-512.png?release=20261221-aeris-v70-accounts",
  "/js/finance/app.js?release=20261221-aeris-v70-accounts",
  "/js/finance/candidates.js?release=20261221-aeris-v70-accounts",
  "/js/finance/disclosure.js?release=20261221-aeris-v70-accounts",
  "/js/finance/notification-ledger.js?release=20261221-aeris-v70-accounts",
  "/js/transfer/app.js?release=20261221-aeris-v70-accounts",
  "/js/transfer/updates.js?release=20261221-aeris-v70-accounts",
  "/js/language/achievements.js?release=20261221-aeris-v70-accounts",
  "/js/language/history.js?release=20261221-aeris-v70-accounts",
  "/js/language/pdf.js?release=20261221-aeris-v70-accounts",
  "/js/language/mastery.js?release=20261221-aeris-v70-accounts",
  "/js/language/mastery-state.js?release=20261221-aeris-v70-accounts",
  "/js/language/mastery-journal.js?release=20261221-aeris-v70-accounts",
  "/js/language/quiz.js?release=20261221-aeris-v70-accounts",
  "/js/language/speech.js?release=20261221-aeris-v70-accounts",
  "/js/language/speech-rate.js?release=20261221-aeris-v70-accounts",
  "/js/language/sync-adapter.js?release=20261221-aeris-v70-accounts",
  "/js/language/wrong-book.js?release=20261221-aeris-v70-accounts",
  "/js/membership/account.js?release=20261221-aeris-v70-accounts",
  "/js/membership/plans.js?release=20261221-aeris-v70-accounts",
  "/js/membership/recharge.js?release=20261221-aeris-v70-accounts",
  "/js/admin/formatters.js?release=20261221-aeris-v70-accounts",
  "/tools.js?release=20261221-aeris-v70-accounts",
  "/js/tools/catalog.js?release=20261221-aeris-v70-accounts",
  "/js/tools/file.js?release=20261221-aeris-v70-accounts",
  "/js/tools/image.js?release=20261221-aeris-v70-accounts",
  "/js/tools/random.js?release=20261221-aeris-v70-accounts",
  "/js/tools/runner.js?release=20261221-aeris-v70-accounts",
  "/js/tools/temporary.js?release=20261221-aeris-v70-accounts",
  "/js/tools/text.js?release=20261221-aeris-v70-accounts",
  "/workflows.js?release=20261221-aeris-v70-accounts",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261221-aeris-v70-accounts",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261221-aeris-v70-accounts", "/js/core/feature-console.js?release=20261221-aeris-v70-accounts");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261221-aeris-v70-accounts");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261221-aeris-v70-accounts");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261221-aeris-v70-accounts", "/js/core/home-widget-data.js?release=20261221-aeris-v70-accounts");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261221-aeris-v70-accounts");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261221-aeris-v70-accounts", "/js/core/parked-rows.js?release=20261221-aeris-v70-accounts", "/js/core/dashboard.js?release=20261221-aeris-v70-accounts", "/js/finance/format.js?release=20261221-aeris-v70-accounts", "/js/tools/digest-worker.js?release=20261221-aeris-v70-accounts");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261221-aeris-v70-accounts",
  "/js/language/wrong-review-sync.js?release=20261221-aeris-v70-accounts",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261221-aeris-v70-accounts"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261221-aeris-v70-accounts", "/js/account/policy-page.js?release=20261221-aeris-v70-accounts", "/js/account/policy-version.js?release=20261221-aeris-v70-accounts", "/js/account/password-policy.js?release=20261221-aeris-v70-accounts", "/js/account/password-fields.js?release=20261221-aeris-v70-accounts"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261221-aeris-v70-accounts"];
const TASK38_SHELL = [
  "/js/tools/room-files.js?release=20261221-aeris-v70-accounts",
  "/js/tools/room-peer.js?release=20261221-aeris-v70-accounts",
  "/js/tools/room-live.js?release=20261221-aeris-v70-accounts",
  "/js/tools/room-store.js?release=20261221-aeris-v70-accounts",
  "/js/tools/room-client.js?release=20261221-aeris-v70-accounts",
  "/js/tools/room-crypto.js?release=20261221-aeris-v70-accounts",
  "/js/tools/room-media.js?release=20261221-aeris-v70-accounts",
  "/js/tools/openpgp-6.3.3.js?release=20261221-aeris-v70-accounts",
  "/js/tools/room.js?release=20261221-aeris-v70-accounts",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261221-aeris-v70-accounts",
  "/js/language/study-planner-view.js?release=20261221-aeris-v70-accounts",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261221-aeris-v70-accounts",
  "/share-entry.js?release=20261221-aeris-v70-accounts",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261221-aeris-v70-accounts"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261221-aeris-v70-accounts",
  "/js/tools/workflow-automation.js?release=20261221-aeris-v70-accounts",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261221-aeris-v70-accounts",
  "/js/tools/catalog-locales.js?release=20261221-aeris-v70-accounts",
  "/js/core/locale.js?release=20261221-aeris-v70-accounts",
  "/js/core/messages.js?release=20261221-aeris-v70-accounts",
  "/js/core/language-preference.js?release=20261221-aeris-v70-accounts",
  "/js/core/i18n.js?release=20261221-aeris-v70-accounts",
];
const TASK54_SHELL = [
  "/js/account/backup-envelope.js?release=20261221-aeris-v70-accounts",
  "/js/account/security-copy.js?release=20261221-aeris-v70-accounts",
  "/js/account/site-messages.js?release=20261221-aeris-v70-accounts",
  "/js/membership/wallet.js?release=20261221-aeris-v70-accounts",
  "/js/admin/console.js?release=20261221-aeris-v70-accounts",
  "/js/admin/control.js?release=20261221-aeris-v70-accounts",
  "/js/account/support.js?release=20261221-aeris-v70-accounts",
  "/js/core/operations-ui.js?release=20261221-aeris-v70-accounts",
  "/js/core/html.js?release=20261221-aeris-v70-accounts",
  "/js/core/messages/features.js?release=20261221-aeris-v70-accounts",
  "/js/core/messages/operations.js?release=20261221-aeris-v70-accounts",
  "/js/core/messages/services.js?release=20261221-aeris-v70-accounts",
  "/js/core/messages/workspace.js?release=20261221-aeris-v70-accounts",
  "/js/core/offline-recovery.js?release=20261221-aeris-v70-accounts",
  "/js/core/product-updates.js?release=20261221-aeris-v70-accounts",
  "/js/core/public-trial.js?release=20261221-aeris-v70-accounts",
  "/js/finance/ledger-model.js?release=20261221-aeris-v70-accounts",
  "/js/language/practice.js?release=20261221-aeris-v70-accounts",
  "/js/language/review.js?release=20261221-aeris-v70-accounts",
  "/js/language/session-storage.js?release=20261221-aeris-v70-accounts",
  "/js/language/study-dashboard.js?release=20261221-aeris-v70-accounts",
  "/js/language/sync-controller.js?release=20261221-aeris-v70-accounts",
  "/js/membership/checkout.js?release=20261221-aeris-v70-accounts",
  "/js/tools/file-image-view.js?release=20261221-aeris-v70-accounts",
  "/js/tools/random-view.js?release=20261221-aeris-v70-accounts",
  "/js/tools/text-view.js?release=20261221-aeris-v70-accounts",
  "/js/tools/workflow-edges.js?release=20261221-aeris-v70-accounts",
  "/js/tools/workflow-io.js?release=20261221-aeris-v70-accounts",
  "/js/tools/workflow-runner.js?release=20261221-aeris-v70-accounts",
  "/js/transfer/queue.js?release=20261221-aeris-v70-accounts",
];
const TASK57_SHELL = [
  "/js/core/entry-guard.js?release=20261221-aeris-v70-accounts",
  "/assets/knowledge.css?release=20261221-aeris-v70-accounts",
  "/assets/curriculum.css?release=20261221-aeris-v70-accounts",
  "/assets/profile.css?release=20261221-aeris-v70-accounts",
];
const TASK59_SHELL = ["/js/core/status-capsule.js?release=20261221-aeris-v70-accounts"];
const TASK77_SHELL = [
  "/js/core/progress-poster.js?release=20261221-aeris-v70-accounts",
  "/js/membership/invites.js?release=20261221-aeris-v70-accounts",
];
const LEARNING_SHELL = [
  "/js/language/listening.js?release=20261221-aeris-v70-accounts",
  "/js/core/zip.js?release=20261221-aeris-v70-accounts",
  "/js/language/diagnosis.js?release=20261221-aeris-v70-accounts",
  "/js/language/diagnosis-files.js?release=20261221-aeris-v70-accounts",
];
const IMPORT_SHELL = [
  "/js/finance/bill-dialog.js?release=20261221-aeris-v70-accounts",
  "/js/finance/bill-import.js?release=20261221-aeris-v70-accounts",
  "/js/knowledge/clip.js?release=20261221-aeris-v70-accounts",
  "/js/knowledge/clip-doc.js?release=20261221-aeris-v70-accounts",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL, ...TASK54_SHELL, ...TASK57_SHELL, ...TASK59_SHELL, ...TASK77_SHELL, ...LEARNING_SHELL, ...IMPORT_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "28d19de792f6dde1d3e8162e8386c1459f8490e50ddc3c2ebab016b714818842",
  "/index.html": "28d19de792f6dde1d3e8162e8386c1459f8490e50ddc3c2ebab016b714818842",
  "/styles.css?release=20261221-aeris-v70-accounts": "3c753d84680d9915dbfa26dc1cd157b676300f64b3f9ff90268818baa8181037",
  "/product-ui.css?release=20261221-aeris-v70-accounts": "841326a40373ed3f1165b40bc85f342cdf0ef386193077a71c97fd25fe220fb7",
  "/design-system.css?release=20261221-aeris-v70-accounts": "c307b853f72a951907d1cad1110d6128bc4376752f524f5a67a927ed7d103ee9",
  "/public-experience.css?release=20261221-aeris-v70-accounts": "b4aa864de06416fa27b1eedb770012a758d7421acea75a4f41233a79e0b072f9",
  "/workspace-experience.css?release=20261221-aeris-v70-accounts": "10b6b835875f265a4381701fb5016a4c42adee63233230e15bd90693d560d4e2",
  "/spatial-experience.css?release=20261221-aeris-v70-accounts": "b67baa023a60e9ffd3199079f096adb774fb0689370c10de87f6bd40a68aa78e",
  "/changelog.js?release=20261221-aeris-v70-accounts": "519cfdb043b729ed3e817bf8ff44005a60125e3ef5e7b435d44a357b086f582c",
  "/learning-sync.js?release=20261221-aeris-v70-accounts": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261221-aeris-v70-accounts": "3efbcbd45322a29a84b119b4c491cf7be716accf11b325237bf9292887a29f1c",
  "/js/core/api.js?release=20261221-aeris-v70-accounts": "bd6c664e0d5c65cf05d0363fa681e842db78790c4ee892dda096b1d8253fee7a",
  "/js/core/changelog.js?release=20261221-aeris-v70-accounts": "1ec23d64aecf6d18e1139074d6e757b822f1caae1fce63545c00f632c70eac0b",
  "/js/core/capabilities.js?release=20261221-aeris-v70-accounts": "d27487141d0aabdb3adcda00098bfdc59edf77d40414c3aaba30f2f4a966f350",
  "/js/core/config.js?release=20261221-aeris-v70-accounts": "9ce3dcaef5ee45365ea76bcfa3e0044fab3dec56ce8bf6a0a2c01de7e57c7b6d",
  "/js/core/router.js?release=20261221-aeris-v70-accounts": "706e76374c3253686669233aba056caf3052bd44a37f0250e67ae87e3f968bbb",
  "/js/core/session.js?release=20261221-aeris-v70-accounts": "dd6de6f8966508378c463822b40c394f46d96f435c1cc73a86421637f4827df0",
  "/js/core/storage.js?release=20261221-aeris-v70-accounts": "82664a23f59fdf1587452aa992f634cc3ceade6138f2abc43833e934b229da73",
  "/js/core/ui.js?release=20261221-aeris-v70-accounts": "7fcb536754b751ffad09efa4dda287120a1844524227f41a9fe300d13e97d795",
  "/js/core/design-system.js?release=20261221-aeris-v70-accounts": "ff8625cb558acde199bf3ca9f770f6c67bfd4a8c5dcc6265dd39e6ac85836fce",
  "/js/core/public-ui-policy.js?release=20261221-aeris-v70-accounts": "68d91a9c10651293c1f9e2a29eeb032b9a43949e89727a5541058b9273857b4a",
  "/js/core/download.js?release=20261221-aeris-v70-accounts": "0558d89ea3e0821697d14777d17b03bdf83eebceaae5466bdb623092e35ffdea",
  "/js/core/perf.js?release=20261221-aeris-v70-accounts": "1c1bf87f29eabd4f0786dafcfca038042586725cf014596c977a352d8ae8a491",
  "/js/core/motion.js?release=20261221-aeris-v70-accounts": "c0294880bf52c2600d8f43a4becbe0bf05e5732325b004b65594d92c07d23739",
  "/js/core/keyed-list.js?release=20261221-aeris-v70-accounts": "ffb3db788dca406e440dc7b90318bc19270a905b9c5e3f579ee0a58905cf4686",
  "/js/core/public-experience.js?release=20261221-aeris-v70-accounts": "21fd77b87fb7ebe409337df89ed6376647c73d4d90ee87f2ec36a4cfc5abaa3c",
  "/js/finance/app.js?release=20261221-aeris-v70-accounts": "9763247dd2e6a3f9255f048128054ebd8defa8db58e1ee78d393cea8bce83b4b",
  "/js/finance/candidates.js?release=20261221-aeris-v70-accounts": "6f72db2f94179e85433e6af3a80ce7c3ab53ee6b140f43b838055dda8ab09ef8",
  "/js/finance/disclosure.js?release=20261221-aeris-v70-accounts": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261221-aeris-v70-accounts": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261221-aeris-v70-accounts": "3e7de405df9e443c3f9f8c5e96480dbfc5c12b6b761f95ccf5e39c632094c0b1",
  "/js/transfer/updates.js?release=20261221-aeris-v70-accounts": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261221-aeris-v70-accounts": "f825bc44ab1cebb676cf667b526ae66f2e5c07dfc072e80a8cf6c230d5ef72f8",
  "/js/language/history.js?release=20261221-aeris-v70-accounts": "bbfae42b9694e78c100c4e9d749b4476e33c4b20fdb7082d7a8c1b875925adb7",
  "/js/language/pdf.js?release=20261221-aeris-v70-accounts": "4875c480b7e49c77f380fffc0c4d00e696e44924d10146776b7f136b3a1059ce",
  "/js/language/mastery.js?release=20261221-aeris-v70-accounts": "bb147b59e959b9a4bc6e95993ff0e4ceb71ddc49cf6c5229681a87f6bb8e5f3d",
  "/js/language/mastery-state.js?release=20261221-aeris-v70-accounts": "bc083433435757d9457d4b3ca65b9ff30cfb5ba050eca8955bd803025fdccc32",
  "/js/language/mastery-journal.js?release=20261221-aeris-v70-accounts": "2f3e26c56e4aefdf3ca1952af96358eeea5e4c7e0b6eda4aab4a57373e71662c",
  "/js/language/quiz.js?release=20261221-aeris-v70-accounts": "e09976fc88b741e126ea0cf6d4f6cac1256bf1f6f91e113e8b1b8320caa49fb0",
  "/js/language/speech.js?release=20261221-aeris-v70-accounts": "dfa3a3cee5ec0eb47980b131424ce3a74472b229979799d284386771f9b02740",
  "/js/language/speech-rate.js?release=20261221-aeris-v70-accounts": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261221-aeris-v70-accounts": "01dcc73ff51b48a78ebea5eeae4315270e9471d4ec5188cd1fa5641666736dce",
  "/js/language/wrong-book.js?release=20261221-aeris-v70-accounts": "fcd7556da65658fe65ae6ba1be74f2da7888e3c94b0bae88b8ce59fb1d658ff6",
  "/js/membership/account.js?release=20261221-aeris-v70-accounts": "c5bc3ff9698f71d9efda70f5a514c0dc6f4c51c0b375d9b8e005a37c8b99ac1a",
  "/js/membership/plans.js?release=20261221-aeris-v70-accounts": "1fd2059bf62c7fc2f618f057d6396d115a34d035db032564abedaae97f15c150",
  "/js/membership/recharge.js?release=20261221-aeris-v70-accounts": "548dec5dfbd41d19d8347ebbd4be110503b6a8ef9ae3aedd7bad06bbf7be9360",
  "/js/admin/formatters.js?release=20261221-aeris-v70-accounts": "f9b9b60b58ee41c9d26a23ee453cf4c8b990284dee004415535f8467a929395d",
  "/tools.js?release=20261221-aeris-v70-accounts": "e22cc1134bd2b71ee1756055b978311f1c8d98c0cfbba914dac9da00f2d4fa49",
  "/js/tools/catalog.js?release=20261221-aeris-v70-accounts": "c0df7df94ad70bdc0ca5d3348acb4fe02fc72de987e54cd3927bce3fdf3630bc",
  "/js/tools/file.js?release=20261221-aeris-v70-accounts": "18ca1b25f2f44e5d3fcdca5804f5d57639721389d6a9edd35859d0e0af7249f2",
  "/js/tools/image.js?release=20261221-aeris-v70-accounts": "a8bb8289d7ab5501c2d8ee5fc9ee744252beebe8eb9cedabe20f68b1840ade41",
  "/js/tools/random.js?release=20261221-aeris-v70-accounts": "ea233b5083743d16dc3a90c484fa3f18fe0f866d2dca315aa7080be39da03df2",
  "/js/tools/runner.js?release=20261221-aeris-v70-accounts": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261221-aeris-v70-accounts": "1c36d965df7ad6cc13c442a65c882c3fb4f843f3ff512f29eed60f80cc8c4cab",
  "/js/tools/text.js?release=20261221-aeris-v70-accounts": "845ca4f145612af7492ebeb65b6f3b490305ba5d26ce75440e2969de4322a7ae",
  "/workflows.js?release=20261221-aeris-v70-accounts": "40a3444508b75179d3f7a7ba868c131e4c12405f6940d560f7b09ef86e625bea",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261221-aeris-v70-accounts": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261221-aeris-v70-accounts": "1bfe788c9ea179a365fc4de56574253cb3d73c60eb038f8513c48fca6c495647",
  "/js/core/feature-console.js?release=20261221-aeris-v70-accounts": "ed184aed52d54af984789e9976b1c2c0ef2c1f69090c4224f60d590ad175042b",
  "/js/core/startup.js?release=20261221-aeris-v70-accounts": "e56027eb70ad8fdf7b81a1286c4dd7c3c19c7bb686032559a81abfee8ac6d20f",
  "/js/core/home-widget-layout.js?release=20261221-aeris-v70-accounts": "7857a88334abd150fb24cdfb83796d4067d6954d560339fe601303bbd2f71793",
  "/js/core/home-widgets.js?release=20261221-aeris-v70-accounts": "ba869d8aed20a6d1a7511664972f007b384fa215fbf9a1cd6edfab5d32d9443e",
  "/js/core/home-widget-data.js?release=20261221-aeris-v70-accounts": "163d5ec8c07d9fe8dd14e0930da2997bd749889491ef831140b68a79adb0358e",
  "/js/transfer/upload-part.js?release=20261221-aeris-v70-accounts": "c6527b97c5dbc24e46f2a4ec6a814139a441b4d9bd9655741797b33feb275881",
  "/js/core/lazy-controller.js?release=20261221-aeris-v70-accounts": "05e1e819793b8230383baf3e10cc21ea3a777f94845389f411500fbfdf1695fd",
  "/js/core/parked-rows.js?release=20261221-aeris-v70-accounts": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261221-aeris-v70-accounts": "de75a0038b637ea6d0912b52bbd66f9a8ab5859d8d1d2360094b9ec3550bc72c",
  "/js/finance/format.js?release=20261221-aeris-v70-accounts": "08fe64aff1f377ada8946d74699b98f117a0c1772ef91c78960e4768a003cd37",
  "/js/tools/digest-worker.js?release=20261221-aeris-v70-accounts": "07a10e49e55712c97f8ab7056440e419b68b0c7468113f4e7a1baabcbc61f8f5",
  "/js/language/wrong-review.js?release=20261221-aeris-v70-accounts": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261221-aeris-v70-accounts": "29172f460cacf16696804dc9061e656b3ebe47995efacae09e464c5dce75a2f5",
  "/js/finance/money.js?release=20261221-aeris-v70-accounts": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261221-aeris-v70-accounts": "a56d80eb6288cc1025f7ec10e841e3cda9e746de944f70bc91a0c15ed13d7096",
  "/js/account/policy-page.js?release=20261221-aeris-v70-accounts": "e8f22a730cdbd40a08b33a3662b05973e9c8dfcf8098b230620004507724fedb",
  "/js/account/policy-version.js?release=20261221-aeris-v70-accounts": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261221-aeris-v70-accounts": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261221-aeris-v70-accounts": "85ba696439d4e50554ab3b031278d9d991caf270aabc9531ceecd4dfc1e776f1",
  "/js/core/home-preferences.js?release=20261221-aeris-v70-accounts": "55d2c9d5970a1115b36e1feb96c6f988308e5387e41f07a143b03bc4b978f423",
  "/js/tools/room-files.js?release=20261221-aeris-v70-accounts": "85aac1bf9509d07aaf28c41e228956e816eca0e79826dcf1063913f46051916d",
  "/js/tools/room-peer.js?release=20261221-aeris-v70-accounts": "bcffaedf98e15bd93610162e7ccc649bc00df85077547ba5fa89d0e1c0f036e1",
  "/js/tools/room-live.js?release=20261221-aeris-v70-accounts": "7ed21ec0117012c45cb5814cbe89a3e5fe0299045cc6f0f47ea9775d2329ad7c",
  "/js/tools/room-store.js?release=20261221-aeris-v70-accounts": "8f08eb507ae05def9204f2944a33934511ccec8c420d4a0a9c0c73cd42e70b24",
  "/js/tools/room-client.js?release=20261221-aeris-v70-accounts": "aaf7e331395739fe9af59e0e354d87bdf10b8c3d8e7e374c199ca71924610f50",
  "/js/tools/room-crypto.js?release=20261221-aeris-v70-accounts": "a3cce7df371e8deb3102070c78b468fca1c1f9b79ac4ba8e784aabe1aac8b92f",
  "/js/tools/room-media.js?release=20261221-aeris-v70-accounts": "9f2e6d1aba3e28bb727d3483e3c41497ce5191d1b4f8570c112c119fd7495d25",
  "/js/tools/openpgp-6.3.3.js?release=20261221-aeris-v70-accounts": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261221-aeris-v70-accounts": "9a431f1222d31f67256db395cf9896736ddf2b48dedc469120103fe700af51f1",
  "/js/language/study-plan.js?release=20261221-aeris-v70-accounts": "c2db8d22382693b3b1f8a8d2d06bff945627dc3ae21acba12f1b6946fe1536bf",
  "/js/language/study-planner-view.js?release=20261221-aeris-v70-accounts": "9439fd1a96fad2fc697996d97dca17f1c0ffe055cea99750b08435c663c1f214",
  "/js/tools/share-viewer.js?release=20261221-aeris-v70-accounts": "c6abc236090637f58bbfbe3907ee3bcea771527cc448e2dca21b9a479de8703d",
  "/share-entry.js?release=20261221-aeris-v70-accounts": "1734b2221f5d3bb7cf038f09812dcd4c93757c03012feec5738446325d68617d",
  "/js/language/pk.js?release=20261221-aeris-v70-accounts": "ebae24b084c12604dec47b8cafa8de674017a6fa0bbe4ac2a07024973ac0b9b2",
  "/js/tools/workflow-rule.js?release=20261221-aeris-v70-accounts": "d2694a32b1fa575fa0eb3e700144d44f0943a110dcbdb296de836cf64f6e85cb",
  "/js/tools/workflow-automation.js?release=20261221-aeris-v70-accounts": "32065ddd1fb355ab88fe1097588851f165ec9350d77d9999361d81b10329b056",
  "/js/account/event-copy.js?release=20261221-aeris-v70-accounts": "118d6728dd72aa8f11ec591bc82343041ec7efee2c2f67a31ade53a74feb81ae",
  "/js/tools/catalog-locales.js?release=20261221-aeris-v70-accounts": "2f396d0a2484ee2188b476564109977a7e46901eebe2b9027f8802bc3aa65de3",
  "/js/core/locale.js?release=20261221-aeris-v70-accounts": "74afae07cbbfd4232739d5536e2963fdce4c0a7c2e161e598b40498deb6f9212",
  "/js/core/messages.js?release=20261221-aeris-v70-accounts": "e7c65d948dd20f310750882235bc78860548ccaa377fb4f1b3397ea6addb1d56",
  "/js/core/language-preference.js?release=20261221-aeris-v70-accounts": "581cb337a57e1a8f5f117a82b433be16b9bad86ee2e2242b3a3cf8d8db6b3eb6",
  "/js/core/i18n.js?release=20261221-aeris-v70-accounts": "4e483b3aaffd0d6094ca89e9ea9674afe85b23f2be37c2e77077e1038768ca63",
  "/js/account/backup-envelope.js?release=20261221-aeris-v70-accounts": "221d85e02bd57872faa68ffe58dd08b247ef4e523255feef6d944b9bf28842d3",
  "/js/account/security-copy.js?release=20261221-aeris-v70-accounts": "90d552c8b09b814ea4a0ae14b25fc4928a605f7dded598ea994b1f5e3a23f168",
  "/js/account/site-messages.js?release=20261221-aeris-v70-accounts": "6e5cfcf0b40f30000c1e5186ac79df82ce162ca96d42d6b3909e07d53d18e601",
  "/js/membership/wallet.js?release=20261221-aeris-v70-accounts": "d1ccf52d7661c2f9b44c41c11f86265ee5a655bd1d4f59ef83cbcc2ff1af34b6",
  "/js/admin/console.js?release=20261221-aeris-v70-accounts": "812bec75f2424bbea84857bcc09b37b09ad82430f93289e6a0b498f01104d1fb",
  "/js/admin/control.js?release=20261221-aeris-v70-accounts": "1c0c30fc785533c1e3c0d5dac2a8dbd494df73c5d962df064ddbb4206c239406",
  "/js/account/support.js?release=20261221-aeris-v70-accounts": "49d647ee41fb1a2d306e2d19de5cc7172f9acf285e34ab79733a3975cb718518",
  "/js/core/operations-ui.js?release=20261221-aeris-v70-accounts": "421680c6240e66172391730cc312e84c2e41e0849c9da10d9b2269cbd9feb9c7",
  "/js/core/html.js?release=20261221-aeris-v70-accounts": "2e58d0cc769cae7239a37731fe7bae080503b4fb7df170d97cf2704f46c60944",
  "/js/core/messages/features.js?release=20261221-aeris-v70-accounts": "7228f172afbbb454843b50990e76a6d2382f63a1b1d94c3c064cdd206cfc0b11",
  "/js/core/messages/operations.js?release=20261221-aeris-v70-accounts": "79b8cd212bc340042dad82c6b9a0db710cea07c23a7c4bd945fd9a84e56e51df",
  "/js/core/messages/services.js?release=20261221-aeris-v70-accounts": "d9bf129a2138473033b398ce948077c901f4be5b991af4444fd9b037b89c51cf",
  "/js/core/messages/workspace.js?release=20261221-aeris-v70-accounts": "bcf58d068ae44d918bc1fd00a4377f0f9066f39451ecf2cb1b009433a3b63381",
  "/js/core/offline-recovery.js?release=20261221-aeris-v70-accounts": "151ba95b380596d19a7a98f495f345bd807a3351b1700862a3b8e9f557bb1463",
  "/js/core/product-updates.js?release=20261221-aeris-v70-accounts": "0b8e507462f39218c28b45f64c5c9e17f74a1e3b14aa48e8f216f6b60c8cf273",
  "/js/core/public-trial.js?release=20261221-aeris-v70-accounts": "29f7c869af2b647911aba73a456fc88ecd743ad3189a44a23e51ba6c72dcc56f",
  "/js/finance/ledger-model.js?release=20261221-aeris-v70-accounts": "f66e838e1a9189ae2b7fe58b73c60f7b1514dbde2d2797b20f7cec579eb228e0",
  "/js/language/practice.js?release=20261221-aeris-v70-accounts": "5659c13d1377f2ef63f0b20482a4c18575ee9a32542294353bd3701db63ff140",
  "/js/language/review.js?release=20261221-aeris-v70-accounts": "43b16a432d632074534311cce45e1234d8e2aabde0468e1514164d65bf3b18d8",
  "/js/language/session-storage.js?release=20261221-aeris-v70-accounts": "c13df24e013496ea4db9ae29d9981977697a81609ce6073fdd1455acb68a9ff8",
  "/js/language/study-dashboard.js?release=20261221-aeris-v70-accounts": "b3186a346b58b888a7949d2c7cbcec23f3c10a9d6b83c640a5b6c7664ad3ff9f",
  "/js/language/sync-controller.js?release=20261221-aeris-v70-accounts": "c34c1b606e86e5cb166ba953e7e08779f4a1e5c2fab6db885768815dfbf054bc",
  "/js/membership/checkout.js?release=20261221-aeris-v70-accounts": "48de9e486c441c68b5fe50350f2a3c5d503be281a21a632057109b017d689991",
  "/js/tools/file-image-view.js?release=20261221-aeris-v70-accounts": "15cc035f438db6184c7bc59d171144f94083a87d9608373b103c8b99042b352b",
  "/js/tools/random-view.js?release=20261221-aeris-v70-accounts": "2f635a059436c0939b2cada80e9202bc00408c1d1822e8f0151df0593df72f5e",
  "/js/tools/text-view.js?release=20261221-aeris-v70-accounts": "b80a5401b09b0bf0fa230aedd1c3052f6aa212115aac12a51ddddc67fde4ddb2",
  "/js/tools/workflow-edges.js?release=20261221-aeris-v70-accounts": "73ce3410cb61fb2ddc09f252eff3d346c798ecdf8279d1c83cc2df5c4e91b748",
  "/js/tools/workflow-io.js?release=20261221-aeris-v70-accounts": "811188f24f3f38f4d2b4eecb0f23a1cc503e9ad58ff6b78ad2a94ce3f12d0d3c",
  "/js/tools/workflow-runner.js?release=20261221-aeris-v70-accounts": "abe42a6a0b12d872a8568c5904db86f7981b109bbba13f655665d37ed594aa45",
  "/js/transfer/queue.js?release=20261221-aeris-v70-accounts": "806ad0e094c879242b7b4be97f598c39d5021e516e8b2b9712c8f5e8da96c5ca",
  "/js/core/entry-guard.js?release=20261221-aeris-v70-accounts": "c7b18569fbbbd0ef79ce1fc90671ff36eadc0c82daf6a8c24b6c78935a26fc17",
  "/assets/knowledge.css?release=20261221-aeris-v70-accounts": "64d243e956003f9b736c77c7e4201bf8752cd4773efe3cd8dc0abbde2f6af5a4",
  "/assets/curriculum.css?release=20261221-aeris-v70-accounts": "e6bcab389fbaaf72e23a2ecbe04f3a0ea96aa6369e3d0c719e43eae4184c98c4",
  "/assets/profile.css?release=20261221-aeris-v70-accounts": "f4bebfe67e52cf5349686320dc52e9bc053791abed9105b677cb08974605c32f",
  "/js/core/status-capsule.js?release=20261221-aeris-v70-accounts": "014c4c8a9873345c6019d3697873482edde2063b146c93f7f35939676a9711b0",
  "/js/core/progress-poster.js?release=20261221-aeris-v70-accounts": "19f21823e2a0da7446786e516a3f6d1fea83e61ff051084572cdc97a0288fad9",
  "/js/membership/invites.js?release=20261221-aeris-v70-accounts": "eb813693fbaa394f58e9c10e85e524d60abd9850a5e7e9b52141a02a6a8fb791",
  "/js/language/listening.js?release=20261221-aeris-v70-accounts": "e755fcb9f7762d218a0c49e63bddf94fcb31ac8da7862dfef1f57c112b8c1964",
  "/js/core/zip.js?release=20261221-aeris-v70-accounts": "db6ec62f356d82494e1fc76786b8ec900970862440a5d9c06d1598cb8408ba43",
  "/js/language/diagnosis.js?release=20261221-aeris-v70-accounts": "80f0ebaf21e502af6c6c6a54f950a1632be2cb287a329aca747386761a7504b9",
  "/js/language/diagnosis-files.js?release=20261221-aeris-v70-accounts": "b82470cff385f4935ba6e540431f2f27328e46d2b4b7beb502cd7c1445aea7ed",
  "/js/finance/bill-dialog.js?release=20261221-aeris-v70-accounts": "c6ea57a8eb8d006b2d12a1bb82987f43b50147075235e45a8038bf65fb9c2646",
  "/js/finance/bill-import.js?release=20261221-aeris-v70-accounts": "af6dae2e499c49542a8ce20dfa0762a4d137d40d50680e0750667c10ed56e109",
  "/js/knowledge/clip.js?release=20261221-aeris-v70-accounts": "fbd8845f906a4d7860c03131caf0c6e32c8a3db311a2bc509f43f4d43ab97e1d",
  "/js/knowledge/clip-doc.js?release=20261221-aeris-v70-accounts": "849a93b82172ace4a0e2a329382b82ddff25680fbdadd15a9c0ef26754e9214e"
});
const PUBLICATION_HASH = "8f6387eb8666df20fb08a0f7b8f28fda0da18b3a86801401b7643950e8942484";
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

// Generated by scripts/update_task27_publication.mjs. The worker never
// evaluates these strings. Changed digests fall back to the network.
const SMALL_MODULES = Object.freeze({
  "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220": "export function runToolRenderer(tool, renderers) {\n  const renderer = renderers[tool\u003f.category] || renderers.temporary;\n  if (typeof renderer !== \"function\") throw new Error(`工具分类没有渲染器：${tool\u003f.category || \"unknown\"}`);\n  return renderer(tool);\n}\n",
  "08fe64aff1f377ada8946d74699b98f117a0c1772ef91c78960e4768a003cd37": "import { formatNumber } from '../core/locale.js\u003frelease=20261221-aeris-v70-accounts';\nimport { t } from '../core/i18n.js\u003frelease=20261221-aeris-v70-accounts';\nimport { currencyDigits, moneyText, SUPPORTED_CURRENCIES } from './money.js\u003frelease=20261221-aeris-v70-accounts';\n\nexport function formatFinanceMoney(minor, currency) {\n  try {\n    const effectiveCurrency = arguments.length < 2 \u003f 'CNY' : currency;\n    if (!effectiveCurrency || !SUPPORTED_CURRENCIES.includes(effectiveCurrency)) {\n      return t('finance.review', { currency: effectiveCurrency || t('finance.unknown') });\n    }\n    const digits = currencyDigits(effectiveCurrency);\n    const amount = moneyText(minor \u003f\u003f 0, effectiveCurrency);\n    return formatNumber(amount, {\n      style: 'currency', currency: effectiveCurrency,\n      minimumFractionDigits: digits, maximumFractionDigits: digits,\n    });\n  } catch (_) { return t('finance.review', { currency: currency || t('finance.unknown') }); }\n}\n",
  "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10": "const parkedContainers = new WeakMap();\n\n/** Background reconciliation shares the mounted list's original row owner. */\nexport function rowRenderRoot(container) {\n  return parkedContainers.get(container) || container;\n}\n\n/** Detach inactive rendered rows without cloning, losing drafts or data ownership. */\nexport function createParkedRows(container) {\n  let parked = null;\n  return Object.freeze({\n    park() {\n      const root = container();\n      if (!root || parked || !root.firstChild) return;\n      parked = root.ownerDocument.createDocumentFragment();\n      while (root.firstChild) parked.appendChild(root.firstChild);\n      parkedContainers.set(root, parked);\n    },\n    resume() {\n      const root = container();\n      if (!root || !parked) return;\n      root.appendChild(parked);\n      parkedContainers.delete(root);\n      parked = null;\n    },\n    clear() {\n      const root = container();\n      if (root) parkedContainers.delete(root);\n      parked = null;\n      root\u003f.replaceChildren();\n    },\n  });\n}\n",
  "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62": "/** Presentation-only state; folding never controls loading or synchronization. */\nexport function createFinanceDisclosure({ element, storage, accountId, section, defaultOpen }) {\n  let boundAccount = \"\";\n  const key = (kind) => `wyjFinanceFold:v1:${encodeURIComponent(String(accountId() || \"guest\"))}:${section}:${kind}`;\n  const read = (kind) => { try { return storage.getItem(key(kind)); } catch { return null; } };\n  const write = (kind, value) => { try { storage.setItem(key(kind), value); } catch { /* preferences only */ } };\n  function restore() {\n    if (!element) return;\n    const account = String(accountId() || \"guest\");\n    if (boundAccount === account) return;\n    boundAccount = account;\n    const saved = read(\"open\");\n    element.open = saved === \"open\" || (saved !== \"closed\" && defaultOpen);\n  }\n  element\u003f.addEventListener\u003f.(\"toggle\", () => {\n    write(\"open\", element.open \u003f \"open\" : \"closed\");\n  });\n  function pending(ids) {\n    restore();\n    if (!element) return;\n    let previous;\n    try { previous = JSON.parse(read(\"seen\") || \"null\"); } catch { previous = null; }\n    if (Array.isArray(previous) && ids.some(id => !previous.includes(id))) element.open = true;\n    write(\"seen\", JSON.stringify(ids));\n  }\n  return Object.freeze({ restore, pending });\n}\n",
  "01dcc73ff51b48a78ebea5eeae4315270e9471d4ec5188cd1fa5641666736dce": "import { sanitizeProfile } from \"./quiz.js\u003frelease=20261221-aeris-v70-accounts\";\n\nexport function createLearningSyncAdapter(getApi) {\n  const api = () => getApi() || null;\n  const recordId = (kind, ...components) => api()\u003f.makeRecordId(kind, components) || \"\";\n  return Object.freeze({\n    api,\n    recordId,\n    groupPrefix(kind, ...components) {\n      const id = recordId(kind, ...components);\n      return id \u003f `${id}|` : \"\";\n    },\n    timestamp(value) {\n      const parsed = new Date(value || \"\");\n      return Number.isFinite(parsed.getTime()) \u003f parsed.toISOString() : new Date().toISOString();\n    },\n    record(dataType, kind, components, payload, updatedAt = \"\") {\n      return {\n        data_type: dataType,\n        record_id: recordId(kind, ...components),\n        payload,\n        // Older localized achievement and wrong-book labels lack an offset.\n        // Keep their display value, never reinterpret it using another device's zone.\n        updated_at: this.timestamp([\"achievement\", \"wrong_book\"].includes(dataType) &&\n          updatedAt && !/(\u003f:Z|[+-]\\d\\d:\\d\\d)$/i.test(updatedAt) \u003f new Date(0).toISOString() : updatedAt),\n        deleted: false,\n      };\n    },\n    decodeProfile(value) {\n      try {\n        return sanitizeProfile(decodeURIComponent(value));\n      } catch (_) {\n        return sanitizeProfile(value);\n      }\n    },\n  });\n}\n",
  "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48": "/**\n * Per-language dictation speech rate.\n *\n * Range 0.5x – 1.5x in 0.1 steps, default 1.0x. English and Japanese keep\n * separate values so changing one never rewrites the other, and the value is\n * applied to the text-to-speech request (Android: setSpeechRate on the already\n * initialised engine; browsers: SpeechSynthesisUtterance.rate).\n */\n\nexport const SPEECH_RATE_MIN = 0.5;\nexport const SPEECH_RATE_MAX = 1.5;\nexport const SPEECH_RATE_STEP = 0.1;\nexport const SPEECH_RATE_DEFAULT = 1.0;\n\nexport function normalizeSpeechRate(value) {\n  const numeric = Number(value);\n  if (!Number.isFinite(numeric)) return SPEECH_RATE_DEFAULT;\n  const clamped = Math.min(SPEECH_RATE_MAX, Math.max(SPEECH_RATE_MIN, numeric));\n  return Math.round(clamped * 10) / 10;\n}\n\nexport function speechRateStorageKey(language) {\n  return String(language || \"\").toLowerCase().startsWith(\"ja\")\n    \u003f \"wyjSpeechRateJapanese\"\n    : \"wyjSpeechRateEnglish\";\n}\n\nexport function loadSpeechRate(storage, language) {\n  try {\n    const stored = storage\u003f.getItem\u003f.(speechRateStorageKey(language));\n    if (stored === null || stored === undefined || stored === \"\") return SPEECH_RATE_DEFAULT;\n    return normalizeSpeechRate(stored);\n  } catch (_) {\n    return SPEECH_RATE_DEFAULT;\n  }\n}\n\nexport function saveSpeechRate(storage, language, value) {\n  const rate = normalizeSpeechRate(value);\n  try {\n    storage\u003f.setItem\u003f.(speechRateStorageKey(language), String(rate));\n  } catch (_) {\n    // Private browsing can reject writes; the in-memory value still applies.\n  }\n  return rate;\n}\n",
  "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a": "/** Coalesce numeric progress and persistence without changing upload scheduling. */\nexport const QUEUE_PERSIST_DELAY_MS = 250;\n\nexport function createTransferUpdateScheduler({\n  updateProgress,\n  persist,\n  generation = () => 0,\n  requestFrame = (callback) => typeof requestAnimationFrame === \"function\"\n    \u003f requestAnimationFrame(callback) : setTimeout(callback, 16),\n  cancelFrame = (handle) => typeof cancelAnimationFrame === \"function\"\n    \u003f cancelAnimationFrame(handle) : clearTimeout(handle),\n  setTimer = setTimeout,\n  clearTimer = clearTimeout,\n}) {\n  let frame = null;\n  let timer = null;\n  let pendingOwner = 0;\n  function cancelProgress() {\n    if (frame !== null) cancelFrame(frame);\n    frame = null;\n  }\n  function cancelPersistence() {\n    if (timer !== null) clearTimer(timer);\n    timer = null;\n  }\n  return Object.freeze({\n    progress() {\n      if (frame !== null) return;\n      const owner = generation();\n      frame = requestFrame(() => {\n        frame = null;\n        if (owner === generation()) updateProgress();\n      });\n    },\n    persistLater() {\n      if (timer !== null) return;\n      const owner = generation();\n      pendingOwner = owner;\n      timer = setTimer(() => {\n        timer = null;\n        if (owner === generation()) persist();\n      }, QUEUE_PERSIST_DELAY_MS);\n    },\n    persistNow() {\n      cancelPersistence();\n      persist();\n    },\n    flushPending() {\n      if (timer === null) return;\n      const owner = pendingOwner;\n      cancelPersistence();\n      if (owner === generation()) persist();\n    },\n    cancelProgress,\n    cancel() { cancelProgress(); cancelPersistence(); },\n  });\n}\n",
  "548dec5dfbd41d19d8347ebbd4be110503b6a8ef9ae3aedd7bad06bbf7be9360": "import { t } from '../core/i18n.js\u003frelease=20261221-aeris-v70-accounts';\nimport { messages } from '../core/messages.js\u003frelease=20261221-aeris-v70-accounts';\nexport const DEFAULT_PAYMENT_METHODS = Object.freeze([\n  Object.freeze({ code: \"wechat\", name: messages['checkout.wechat'][0] }),\n  Object.freeze({ code: \"alipay\", name: messages['checkout.alipay'][0] }),\n]);\n\nexport function normalizedPaymentMethod(value, methods = DEFAULT_PAYMENT_METHODS) {\n  const method = String(value || \"\").trim().toLowerCase();\n  const allowed = methods.length \u003f methods.map((item) => item.code) : DEFAULT_PAYMENT_METHODS.map((item) => item.code);\n  return allowed.includes(method) \u003f method : \"\";\n}\n\nexport function paymentMethodLabel(value, methods = DEFAULT_PAYMENT_METHODS) {\n  const method = normalizedPaymentMethod(value, methods);\n  if (method === 'wallet') return t('member.wallet');\n  const entry = methods.find(item => item.code===method);\n  const label = method==='wechat'\u003f'checkout.wechat':method==='alipay'\u003f'checkout.alipay':'';\n  if (label && (!entry\u003f.name || entry.name===messages[label][0])) return t(label);\n  return entry\u003f.name\n    || DEFAULT_PAYMENT_METHODS.find((item) => item.code === method)\u003f.name\n    || t('checkout.unselected');\n}\n\nexport function paymentStatusLabel(status) {\n  return {\n    pending_payment: t('checkout.unpaid'),\n    user_paid: t('checkout.notified'),\n    processing: t('checkout.reviewer'),\n    approved: t('checkout.opened'),\n    rejected: t('admin.rejected'),\n    expired: t('checkout.expiredOrder'),\n    cancelled: t('checkout.closed'),\n  }[status] || status || t('ideas.unknown');\n}\n\nexport function rechargeStatusLabel(status) {\n  return {\n    pending: t('admin.open'),\n    pending_payment: t('checkout.userPayment'),\n    user_paid: t('checkout.reported'),\n    processing: t('checkout.verifying'),\n    activated: t('checkout.opened'),\n    approved: t('checkout.opened'),\n    rejected: t('admin.rejected'),\n    expired: t('checkout.ended'),\n    cancelled: t('checkout.userCancelled'),\n  }[status] || status || t('ideas.unknown');\n}\n",
  "e56027eb70ad8fdf7b81a1286c4dd7c3c19c7bb686032559a81abfee8ac6d20f": "import { t } from './i18n.js\u003frelease=20261221-aeris-v70-accounts';\n/** Cosmetic timing is bounded; a deadline is not permission to show a workspace. */\nexport function completeStartupSplash({screen,image,reveal,whenReady,reducedMotion=false,\n  minimumVisibleMs=450,maxWaitMs=2500,setTimer=globalThis.setTimeout,clearTimer=globalThis.clearTimeout}) {\n  if(!screen&&!whenReady)return Promise.resolve().then(()=>reveal\u003f.({reason:'ready'}));\n  const visibleMs=screen&&!reducedMotion\u003fminimumVisibleMs:0,exitMs=screen&&!reducedMotion\u003f180:0;\n  const imageFailed=()=>screen\u003f.classList.add('image-failed');\n  image\u003f.addEventListener('error',imageFailed,{once:true});\n  if(image\u003f.complete&&!image.naturalWidth)imageFailed();\n  return new Promise((resolve,reject)=>{\n    let minimumElapsed=false,disposition=whenReady\u003fnull:{reason:'ready'},started=false,deadline,failure;\n    const finish=()=>{screen\u003f.setAttribute('aria-hidden','true');screen\u003f.remove();image\u003f.removeEventListener('error',imageFailed);if(failure)reject(failure);else resolve();};\n    const exit=()=>{\n      if(started||!minimumElapsed||!disposition)return;\n      started=true;clearTimer(deadline);\n      try{reveal\u003f.(disposition);}catch(error){failure=error;}\n      screen\u003f.classList.add('is-exiting');\n      // Never wait for an animation frame in a hidden/background document.\n      if(exitMs)setTimer(finish,exitMs);else finish();\n    };\n    setTimer(()=>{minimumElapsed=true;exit();},visibleMs);\n    if(whenReady){\n      deadline=setTimer(()=>{if(!disposition){disposition={reason:'timeout'};exit();}},maxWaitMs);\n      Promise.resolve().then(()=>typeof whenReady==='function'\u003fwhenReady():whenReady).then(()=>{\n        if(!disposition){disposition={reason:'ready'};exit();}\n      },error=>{if(!disposition){disposition={reason:'error',error};exit();}});\n    }\n  });\n}\n\n/** OFF/error can show the supported safe interface; unknown identity/policy cannot. */\nexport function canPresentWorkspace({sessionPresent,accountVerified,policyStatus}) {\n  return (!sessionPresent||accountVerified===true)&&['enabled','disabled','error'].includes(policyStatus);\n}\n\n/** Event-driven readiness, with identity ownership for login/BFCache transitions. */\nexport function waitForPresentation({read,subscribe,owner,strictOwner=false}) {\n  return new Promise((resolve,reject)=>{\n    let settled=false,unsubscribe=()=>{};\n    const check=()=>{\n      if(settled)return;\n      try{\n        const current=read();\n        if(strictOwner&&current.owner!==owner){const error=new Error(t('journey.accountChanged'));error.name='AbortError';error.code='account_changed';throw error;}\n        if(!canPresentWorkspace(current))return;\n        settled=true;unsubscribe();resolve(current.policyStatus);\n      }catch(error){settled=true;unsubscribe();reject(error);}\n    };\n    unsubscribe=subscribe(check)||(()=>{});if(settled)unsubscribe();else check();\n  });\n}\n",
  "1ec23d64aecf6d18e1139074d6e757b822f1caae1fce63545c00f632c70eac0b": "import { fetchWithTimeout } from \"./api.js\u003frelease=20261221-aeris-v70-accounts\";\n\nconst CHANGELOG_TIMEOUT_MS = 3500;\n\nfunction cleanList(value) {\n  return Array.isArray(value)\n    \u003f value.map((item) => String(item || \"\").trim()).filter(Boolean).slice(0, 100)\n    : [];\n}\n\nfunction cleanEntry(value) {\n  if (!value || typeof value !== \"object\" || Array.isArray(value)) return null;\n  const version = String(value.version || \"\").trim().slice(0, 80);\n  const build = String(value.build || \"\").trim().slice(0, 120);\n  const date = String(value.date || \"\").trim();\n  const title = String(value.title || \"\").trim().slice(0, 160);\n  if (!version || !build || !/^\\d{4}-\\d{2}-\\d{2}$/.test(date) || !title) return null;\n  return Object.freeze({\n    version,\n    build,\n    date,\n    title,\n    features: Object.freeze(cleanList(value.features)),\n    improvements: Object.freeze(cleanList(value.improvements)),\n    fixes: Object.freeze(cleanList(value.fixes)),\n    security: Object.freeze(cleanList(value.security)),\n  });\n}\n\nexport function staticChangelogEntries(root = globalThis) {\n  return Object.freeze((Array.isArray(root.WYJ_CHANGELOG) \u003f root.WYJ_CHANGELOG : [])\n    .map(cleanEntry)\n    .filter(Boolean));\n}\n\nexport function mergeChangelogEntries(...collections) {\n  const byBuild = new Map();\n  collections.forEach((collection) => {\n    (Array.isArray(collection) \u003f collection : []).forEach((value) => {\n      const entry = cleanEntry(value);\n      if (entry && !byBuild.has(entry.build)) byBuild.set(entry.build, entry);\n    });\n  });\n  return Object.freeze([...byBuild.values()].sort((left, right) => (\n    right.date.localeCompare(left.date)\n    || right.version.localeCompare(left.version, undefined, { numeric: true })\n    || right.build.localeCompare(left.build)\n  )));\n}\n\n/** Only an explicit choice in this document may override the latest default. */\nexport function createChangelogSelection() {\n  let selected = null;\n  return Object.freeze({\n    clear() { selected = null; },\n    choose(build, entries) {\n      if (!entries.some((entry) => entry.build === build)) return false;\n      selected = build;\n      return true;\n    },\n    current(entries) {\n      if (!entries.some((entry) => entry.build === selected)) selected = null;\n      return selected;\n    },\n  });\n}\n\nexport async function loadCloudChangelog(options = {}) {\n  const fetcher = options.fetcher || fetchWithTimeout;\n  const response = await fetcher(\"/api/changelog\", {\n    method: \"GET\",\n    cache: \"no-store\",\n    credentials: \"same-origin\",\n    signal: options.signal,\n  }, options.timeoutMs || CHANGELOG_TIMEOUT_MS);\n  if (!response.ok) throw new Error(`changelog unavailable (${response.status})`);\n  const payload = await response.json();\n  const entries = (payload\u003f.ok !== false && Array.isArray(payload\u003f.entries) \u003f payload.entries : [])\n    .map(cleanEntry)\n    .filter(Boolean);\n  if (!entries.length) throw new Error(\"changelog response was empty\");\n  return Object.freeze(entries);\n}\n\nexport const __testing = { cleanEntry, cleanList };\n",
  "2f3e26c56e4aefdf3ca1952af96358eeea5e4c7e0b6eda4aab4a57373e71662c": "import { t } from '../core/i18n.js\u003frelease=20261221-aeris-v70-accounts';\nimport {emptyLearningStore,parseLearningStore,parseIssuedQuestion,enqueueAnswer} from './mastery-state.js\u003frelease=20261221-aeris-v70-accounts';\n\nexport const MASTERY_JOURNAL_DB='aeris-mastery-outbox-v1';\nexport function createMasteryJournal(indexedDB=globalThis.indexedDB){\n let opened;\n function open(){\n  if(!indexedDB)throw new Error(t('learningState.storage'));\n  if(!opened)opened=new Promise((resolve,reject)=>{\n   const request=indexedDB.open(MASTERY_JOURNAL_DB,1);\n   request.onupgradeneeded=()=>{const store=request.result.createObjectStore('events',{keyPath:['account_id','event_id']});store.createIndex('account','account_id');};\n   request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>{db.close();opened=null;};resolve(db);};\n   request.onerror=request.onblocked=()=>{opened=null;reject(new Error(t('learningState.unavailable')));};\n  });\n  return opened;\n }\n function owner(id){if(typeof id!=='string'||!id||id.length>128)throw new Error(t('learningState.account'));}\n async function transaction(mode,action){\n  const db=await open();\n  return new Promise((resolve,reject)=>{\n   let tx,result;\n   try{\n    tx=db.transaction('events',mode,mode==='readwrite'\u003f{durability:'strict'}:{});\n    if(mode==='readwrite'&&tx.durability!=='strict'){tx.abort();throw new Error(t('learningState.useQuiz'));}\n    tx.oncomplete=()=>resolve(result);\n    tx.onerror=tx.onabort=()=>reject(new Error(t('learningState.save')));\n    const request=action(tx.objectStore('events'));\n    if(request)request.onsuccess=()=>{result=request.result;};\n   }catch(error){reject(error);}\n  });\n }\n return Object.freeze({\n  async put(accountId,entry,question){\n   owner(accountId);parseLearningStore(enqueueAnswer(emptyLearningStore(accountId),entry),accountId);\n   const parsed=parseIssuedQuestion(question,entry.language);\n   if(!parsed||parsed.ticket_id!==entry.input.ticket_id)throw new Error(t('learningState.mismatch'));\n   await transaction('readwrite',store=>store.put({account_id:accountId,event_id:entry.input.event_id,entry:structuredClone(entry),question:parsed}));\n  },\n  async list(accountId){owner(accountId);const rows=await transaction('readonly',store=>store.index('account').getAll(accountId));\n   for(const row of rows){if(row.account_id!==accountId||row.event_id!==row.entry\u003f.input\u003f.event_id)throw new Error(t('learningState.owner'));parseLearningStore(enqueueAnswer(emptyLearningStore(accountId),row.entry),accountId);if(!parseIssuedQuestion(row.question,row.entry.language)||row.question.ticket_id!==row.entry.input.ticket_id)throw new Error(t('learningState.question'));}\n   return rows;\n  },\n  async remove(accountId,eventId){owner(accountId);await transaction('readwrite',store=>store.delete([accountId,eventId]));},\n  async clear(accountId){owner(accountId);await transaction('readwrite',store=>{const cursor=store.index('account').openKeyCursor(accountId);cursor.onsuccess=()=>{if(cursor.result){store.delete(cursor.result.primaryKey);cursor.result.continue();}};});},\n });\n}\nexport async function clearMasteryJournalAccount(accountId){if(globalThis.indexedDB&&accountId)await createMasteryJournal().clear(accountId);}\n",
  "c5bc3ff9698f71d9efda70f5a514c0dc6f4c51c0b375d9b8e005a37c8b99ac1a": "import { t } from '../core/i18n.js\u003frelease=20261221-aeris-v70-accounts';\nconst MEMBERSHIP_LABELS = Object.freeze({\n  get free() { return t('home.basic'); },\n  get trial_single_language() { return t('userAdmin.single'); },\n  get monthly() { return t('plans.monthlyLegacy'); },\n  get lifetime() { return t('plans.lifetimeLegacy'); },\n  get legacy_all_monthly() { return t('plans.monthlyLegacy'); },\n  get legacy_all_lifetime() { return t('plans.lifetimeLegacy'); },\n  get japanese_lifetime() { return t('userAdmin.lifetimeDual'); },\n  get tools_monthly() { return t('userAdmin.tools'); },\n  get dual_language_monthly() { return t('userAdmin.dual'); },\n  get dual_language_lifetime() { return t('userAdmin.lifetimeDual'); },\n  get finance_monthly() { return t('userAdmin.finance'); },\n  get notification_archive_monthly() { return t('plans.notifications'); },\n  get notification_archive_access() { return t('userAdmin.notifications'); },\n  get all_access_monthly() { return t('userAdmin.all'); },\n  get all_access_lifetime() { return t('userAdmin.lifetime'); },\n  get super_admin() { return t('plans.owner'); },\n});\n\nconst ENTITLEMENT_LABELS = Object.freeze({\n  get language_japanese_access() { return t('plans.japanese'); },\n  get language_english_access() { return t('plans.english'); },\n  get language_all_access() { return t('plans.allLanguages'); },\n  get tools_access() { return t('nav.onlineTools'); },\n  get tools_batch_access() { return t('plans.batch'); },\n  get temporary_share_access() { return t('share.temporary'); },\n  get save_tool_config() { return t('plans.save'); },\n  get finance_access() { return t('nav.finance'); },\n  get notification_archive_access() { return t('userAdmin.notifications'); },\n  get all_features_access() { return t('plans.advanced'); },\n});\n\nexport function membershipLabel(value, fallback = t('home.basic')) {\n  return Object.hasOwn(MEMBERSHIP_LABELS,value) \u003f MEMBERSHIP_LABELS[value] : fallback;\n}\n\nexport function entitlementLabel(code) {\n  return ENTITLEMENT_LABELS[code] || code;\n}\n\nexport function accountEntitlements(account) {\n  return new Set(Array.isArray(account\u003f.entitlements) \u003f account.entitlements : []);\n}\n\nexport function isSuperAdmin(account) {\n  return Boolean(\n    account && account.role === \"super_admin\" && account.is_super_admin === true,\n  );\n}\n\nexport function isAdmin(account) {\n  return Boolean(account && (isSuperAdmin(account) || (account.role === \"admin\" && account.is_admin === true)));\n}\n\nexport function hasAccountEntitlement(code, account) {\n  if (!account || !code) return false;\n  if (isSuperAdmin(account)) return true;\n  const revoked = Array.isArray(account.revoked_entitlements)\n    \u003f new Set(account.revoked_entitlements)\n    : new Set();\n  if (revoked.has(code)) return false;\n  const entitlements = accountEntitlements(account);\n  return entitlements.has(code) || entitlements.has(\"all_features_access\");\n}\n\nexport function accountMembershipSummary(account) {\n  if (!account) return { code: \"free\", name: t('recoveryUI.signedOut'), permanent: false, expires_at: \"\", tools_access: false };\n  return account.membership_summary || {\n    code: account.membership || \"free\",\n    name: membershipLabel(account.membership),\n    permanent: account.membership === \"lifetime\",\n    expires_at: account.membership_expires || \"\",\n    tools_access: Boolean(account.tools_access),\n  };\n}\n",
  "1c36d965df7ad6cc13c442a65c882c3fb4f843f3ff512f29eed60f80cc8c4cab": "import { t } from '../core/i18n.js\u003frelease=20261221-aeris-v70-accounts';\nfunction escapeWifiValue(value) {\n  return String(value \u003f\u003f \"\").replace(/([\\\\;,:\"])/g, \"\\\\$1\");\n}\n\nexport function buildWifiPayload({ name, security = \"WPA\", password = \"\", hidden = false } = {}) {\n  const ssid = String(name \u003f\u003f \"\");\n  if (!ssid.trim()) throw new Error(t('toolRun.network'));\n  if (/[\\r\\n\\0]/.test(ssid)) throw new Error(t('toolRun.ssidLine'));\n  if (new TextEncoder().encode(ssid).length > 32) throw new Error(t('toolRun.ssidSize'));\n  const type = String(security || \"WPA\");\n  if (![\"WPA\", \"WEP\", \"nopass\"].includes(type)) throw new Error(t('toolRun.wifiType'));\n  let secret = String(password \u003f\u003f \"\");\n  if (/[\\r\\n\\0]/.test(secret)) throw new Error(t('toolRun.passwordLine'));\n  if (type === \"nopass\") secret = \"\";\n  if (type === \"WPA\" && !(/^([0-9a-fA-F]{64})$/.test(secret) || (Array.from(secret).length >= 8 && Array.from(secret).length <= 63))) {\n    throw new Error(t('toolRun.wpa'));\n  }\n  if (type === \"WEP\") {\n    const bytes = new TextEncoder().encode(secret).length;\n    if (!([5, 13].includes(bytes) || /^(\u003f:[0-9a-fA-F]{10}|[0-9a-fA-F]{26})$/.test(secret))) {\n      throw new Error(t('toolRun.wep'));\n    }\n  }\n  return `WIFI:T:${type};S:${escapeWifiValue(ssid)};P:${escapeWifiValue(secret)};H:${hidden \u003f \"true\" : \"false\"};;`;\n}\n\nfunction escapeVcardValue(value) {\n  return String(value \u003f\u003f \"\").replace(/\\\\/g, \"\\\\\\\\\").replace(/\\r\u003f\\n/g, \"\\\\n\").replace(/([;,])/g, \"\\\\$1\");\n}\n\nexport function buildVcardPayload(values = {}) {\n  const family = String(values.family || \"\").trim();\n  const given = String(values.given || \"\").trim();\n  const display = String(values.display || \"\").trim();\n  const phone = String(values.phone || \"\").trim();\n  const email = String(values.email || \"\").trim();\n  const organization = String(values.organization || \"\").trim();\n  const title = String(values.title || \"\").trim();\n  const street = String(values.street || \"\").trim();\n  const city = String(values.city || \"\").trim();\n  const region = String(values.region || \"\").trim();\n  const postal = String(values.postal || \"\").trim();\n  const country = String(values.country || \"\").trim();\n  const website = String(values.website || \"\").trim();\n  const note = String(values.note || \"\").trim();\n  if (![family, given, display, phone, email, organization, title, street, city, region, postal, country, website, note].some(Boolean)) throw new Error(t('toolRun.contactRequired'));\n  if (email && !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) throw new Error(t('toolRun.invalidEmail'));\n  if (website) {\n    let parsed;\n    try {\n      parsed = new URL(website);\n    } catch (_) {\n      throw new Error(t('toolRun.invalidUrl'));\n    }\n    if (![\"http:\", \"https:\"].includes(parsed.protocol)) throw new Error(t('toolRun.contactProtocol'));\n  }\n  const fullName = display || (family + given) || organization || phone || email;\n  const addressPresent = [street, city, region, postal, country].some(Boolean);\n  return [\n    \"BEGIN:VCARD\",\n    \"VERSION:3.0\",\n    `N:${escapeVcardValue(family)};${escapeVcardValue(given)};;;`,\n    `FN:${escapeVcardValue(fullName)}`,\n    phone && `TEL;TYPE=CELL:${escapeVcardValue(phone)}`,\n    email && `EMAIL;TYPE=INTERNET:${escapeVcardValue(email)}`,\n    organization && `ORG:${escapeVcardValue(organization)}`,\n    title && `TITLE:${escapeVcardValue(title)}`,\n    addressPresent && `ADR;TYPE=HOME:;;${escapeVcardValue(street)};${escapeVcardValue(city)};${escapeVcardValue(region)};${escapeVcardValue(postal)};${escapeVcardValue(country)}`,\n    website && `URL:${escapeVcardValue(website)}`,\n    note && `NOTE:${escapeVcardValue(note)}`,\n    \"END:VCARD\",\n  ].filter(Boolean).join(\"\\r\\n\");\n}\n",
  "7fcb536754b751ffad09efa4dda287120a1844524227f41a9fe300d13e97d795": "import { escapeHtml } from \"./html.js\u003frelease=20261221-aeris-v70-accounts\";\nimport { displayLanguage, formatDateTime } from './locale.js\u003frelease=20261221-aeris-v70-accounts';\nimport { t } from './i18n.js\u003frelease=20261221-aeris-v70-accounts';\nimport { BUSINESS_TIME_ZONE } from \"./config.js\u003frelease=20261221-aeris-v70-accounts\";\n\nexport const $ = (id) => document.getElementById(id);\n\nexport { escapeHtml };\n\nexport async function writeClipboardText(value) {\n  if (navigator.clipboard\u003f.writeText) {\n    try {\n      await navigator.clipboard.writeText(String(value));\n      return true;\n    } catch (_) {\n      // Embedded browsers may expose the API but reject it; fall back below.\n    }\n  }\n\n  const helper = document.createElement(\"textarea\");\n  helper.value = String(value);\n  helper.setAttribute(\"readonly\", \"\");\n  helper.style.position = \"fixed\";\n  helper.style.opacity = \"0\";\n  helper.style.pointerEvents = \"none\";\n  document.body.appendChild(helper);\n  helper.focus();\n  helper.select();\n  let copied = false;\n  try {\n    copied = document.execCommand(\"copy\");\n  } catch (_) {\n    copied = false;\n  } finally {\n    helper.remove();\n  }\n  return copied;\n}\n\nexport function formatLocalDateTime(value, fallback = t('common.none')) {\n  if (!value) return fallback;\n  const date = new Date(value);\n  if (Number.isNaN(date.getTime())) return String(value);\n  if (displayLanguage() !== \"zh-CN\") return formatDateTime(date, {\n    timeZone: BUSINESS_TIME_ZONE, dateStyle: \"medium\", timeStyle: \"medium\", hourCycle: \"h23\",\n  });\n  const parts = Object.fromEntries(new Intl.DateTimeFormat(\"zh-CN\", {\n    timeZone: BUSINESS_TIME_ZONE,\n    year: \"numeric\",\n    month: \"2-digit\",\n    day: \"2-digit\",\n    hour: \"2-digit\",\n    minute: \"2-digit\",\n    second: \"2-digit\",\n    hourCycle: \"h23\",\n  }).formatToParts(date).map((part) => [part.type, part.value]));\n  return `${parts.year}/${parts.month}/${parts.day} ${parts.hour}:${parts.minute}:${parts.second}`;\n}\n\n// Native parse remains authoritative. Report a location only when the engine supplies one.\nexport function jsonDiagnostic(raw, error) {\n  if (!(error instanceof SyntaxError)) return error.message;\n  const message = error.message || \"\";\n  const position = message.match(/position\\s+(\\d+)/i);\n  const row = message.match(/line\\s+(\\d+)\\s+(\u003f:column|at column)\\s+(\\d+)/i);\n  let location = \"\";\n  if (position) {\n    const before = raw.slice(0, Number(position[1])).split(/\\r\\n\u003f|\\n/);\n    location = t('feedbackUI.location',{row:before.length,column:before.at(-1).length+1});\n  } else if (row) {\n    location = t('feedbackUI.location',{row:row[1],column:row[2]});\n  }\n  if (!raw.trim()) return t('feedbackUI.json');\n  const nearError = position \u003f raw.slice(0, Number(position[1]) + 1) : raw;\n  const suggestion = /,\\s*[}\\]]\\s*$/.test(nearError) \u003f t('feedbackUI.comma')\n    : /end of|unterminated|end of data/i.test(message) || /[{\\[,:]$/.test(raw.trim()) || Number(position\u003f.[1]) === raw.length \u003f t('feedbackUI.incomplete')\n    : t('feedbackUI.format');\n  return location + suggestion;\n}\n\nexport function showJsonResult(target, text) {\n  // Bound DOM size for large files. Use text nodes even for JSON containing HTML.\n  if (text.length > 32000) { target.textContent = text; return; }\n  const tokens = /\"(\u003f:[^\"\\\\]|\\\\.)*\"(\u003f=\\s*:)|\"(\u003f:[^\"\\\\]|\\\\.)*\"|-\u003f\\d+(\u003f:\\.\\d+)\u003f(\u003f:[eE][+-]\u003f\\d+)\u003f|true|false|null/g;\n  const fragment = document.createDocumentFragment();\n  let end = 0;\n  for (const token of text.matchAll(tokens)) {\n    if (fragment.childNodes.length > 3000) { target.textContent = text; return; }\n    const span = document.createElement(\"span\");\n    span.className = token[0].startsWith('\"')\n      \u003f (text[token.index + token[0].length] === \":\" \u003f \"json-key\" : \"json-string\") : \"json-literal\";\n    span.textContent = token[0];\n    fragment.append(text.slice(end, token.index), span);\n    end = token.index + token[0].length;\n  }\n  fragment.append(text.slice(end));\n  target.replaceChildren(fragment);\n}\n",
  "bbfae42b9694e78c100c4e9d749b4476e33c4b20fdb7082d7a8c1b875925adb7": "import { t } from '../core/i18n.js\u003frelease=20261221-aeris-v70-accounts';\nimport { limitText, normalizePracticeMode, normalizeQuizLanguage } from \"./quiz.js\u003frelease=20261221-aeris-v70-accounts\";\n\nexport const MAX_STUDY_RECORDS = 500;\n\nexport function sanitizeStudyRecords(value) {\n  if (!Array.isArray(value)) return [];\n  return value.slice(-MAX_STUDY_RECORDS).map((record) => {\n    if (!record || typeof record !== \"object\") return null;\n    const language = normalizeQuizLanguage(record.language);\n    const parsedTotal = Number.parseInt(record.total, 10) || 0;\n    if (parsedTotal < 1) return null;\n    const total = Math.min(500, parsedTotal);\n    const correct = Math.max(0, Math.min(total, Number.parseInt(record.correct, 10) || 0));\n    const skipped = Math.max(0, Math.min(total - correct, Number.parseInt(record.skipped, 10) || 0));\n    const wrong = Math.max(0, total - correct - skipped);\n    const finishedAt = new Date(record.finishedAt || record.finished_at || \"\");\n    if (!language || !Number.isFinite(finishedAt.getTime())) return null;\n    return {\n      id: limitText(record.id, 100) || `${finishedAt.getTime()}-${language}`,\n      finishedAt: finishedAt.toISOString(),\n      language,\n      practiceMode: normalizePracticeMode(record.practiceMode),\n      mode: [\"normal\", \"review-current\", \"review-history\"].includes(record.mode) \u003f record.mode : \"normal\",\n      total,\n      correct,\n      wrong,\n      skipped,\n      accuracy: Math.round((correct / total) * 100),\n      durationSec: Math.max(0, Math.min(24 * 60 * 60, Number.parseInt(record.durationSec, 10) || 0)),\n    };\n  }).filter(Boolean);\n}\n\nexport function localDayKey(value = new Date()) {\n  const date = value instanceof Date \u003f value : new Date(value);\n  if (!Number.isFinite(date.getTime())) return \"\";\n  const year = date.getFullYear();\n  const month = String(date.getMonth() + 1).padStart(2, \"0\");\n  const day = String(date.getDate()).padStart(2, \"0\");\n  return `${year}-${month}-${day}`;\n}\n\nexport function studyDaySeries(days = 7, now = new Date()) {\n  const start = new Date(now);\n  start.setHours(0, 0, 0, 0);\n  return Array.from({ length: days }, (_, index) => {\n    const date = new Date(start);\n    date.setDate(start.getDate() - (days - index - 1));\n    return { date, key: localDayKey(date), total: 0, correct: 0, rounds: 0 };\n  });\n}\n\nexport function calculateLongestStudyStreak(records) {\n  const dayNumbers = [...new Set(records.map((record) => localDayKey(record.finishedAt)).filter(Boolean))]\n    .map((key) => {\n      const [year, month, day] = key.split(\"-\").map(Number);\n      return Math.floor(Date.UTC(year, month - 1, day) / 86400000);\n    })\n    .sort((left, right) => left - right);\n  let longest = 0;\n  let current = 0;\n  let previous = null;\n  dayNumbers.forEach((day) => {\n    current = previous !== null && day === previous + 1 \u003f current + 1 : 1;\n    longest = Math.max(longest, current);\n    previous = day;\n  });\n  return longest;\n}\n\nexport function calculateStudyStreak(records, now = new Date()) {\n  const studiedDays = new Set(records.map((record) => localDayKey(record.finishedAt)).filter(Boolean));\n  const cursor = new Date(now);\n  cursor.setHours(0, 0, 0, 0);\n  if (!studiedDays.has(localDayKey(cursor))) cursor.setDate(cursor.getDate() - 1);\n  let streak = 0;\n  while (streak < 3660 && studiedDays.has(localDayKey(cursor))) {\n    streak += 1;\n    cursor.setDate(cursor.getDate() - 1);\n  }\n  return streak;\n}\n\nexport function formatDuration(seconds) {\n  const value = Math.max(0, Number.parseInt(seconds, 10) || 0);\n  if (value < 60) return t('history.seconds',{s:value});\n  const minutes = Math.floor(value / 60);\n  const remainder = value % 60;\n  if (minutes < 60) return remainder \u003f t('history.ms',{m:minutes,s:remainder}) : t('history.minutes',{m:minutes});\n  const hours = Math.floor(minutes / 60);\n  const restMinutes = minutes % 60;\n  return restMinutes \u003f t('history.hm',{h:hours,m:restMinutes}) : t('history.hours',{h:hours});\n}\n",
  "05e1e819793b8230383baf3e10cc21ea3a777f94845389f411500fbfdf1695fd": "/** Chrome retains a failed module URL. Retry a root fetch on explicit entry only. */\nexport function createRetryableImport(url, importer = specifier => import(specifier)) {\n  let failures = 0, pending = null;\n  return async () => {\n    if (pending) return pending;\n    const target = new URL(url);\n    if (failures) target.searchParams.set(\"module_retry\", String(failures));\n    try {\n      pending = importer(target.href);\n      return await pending;\n    } catch (error) {\n      failures++;\n      throw error;\n    } finally {\n      pending = null;\n    }\n  };\n}\n\n/** Loads one existing owner; router, durable state and transport remain with it. */\nexport function createLazyController({ load, methods = [], summary = () => ({}), loadForSummary = true, onReady = () => {}, onError = () => {} }) {\n  let owner = null, pending = null, visible = false, generation = 0;\n  function ensure() {\n    if (owner) return Promise.resolve(owner);\n    if (!pending) pending = Promise.resolve().then(load).then(value => {\n      owner = value; onReady(); return owner;\n    }).catch(error => { pending = null; throw error; });\n    return pending;\n  }\n  const controller = {\n    async show(...args) {\n      visible = true;\n      const request = ++generation, value = await ensure();\n      if (!visible || request !== generation) return false;\n      return value.show(...args);\n    },\n    hide(...args) { visible = false; generation++; return owner\u003f.hide\u003f.(...args); },\n    resetAccount(...args) { generation++; return owner\u003f.resetAccount\u003f.(...args); },\n    accountUpdated(...args) { return owner\u003f.accountUpdated\u003f.(...args); },\n    dashboardSummary() {\n      if (!owner && loadForSummary) void ensure().catch(onError);\n      return owner\u003f.dashboardSummary\u003f.() \u003f\u003f summary();\n    },\n  };\n  for (const method of methods) controller[method] = (...args) => owner\u003f.[method]\u003f.(...args);\n  return Object.freeze(controller);\n}\n\n/** Existing tools' compatibility surface, with lazy code and one state owner. */\nexport function installLazyTools({ loadTools, loadWorkflows, onReady = () => {}, onError = () => {} }, root = window) {\n  let context = null, owner = null, pending = null, workflows = null, ready = false, generation = 0;\n  function ensure() {\n    if (ready) return Promise.resolve(owner);\n    if (!pending) pending = Promise.resolve().then(loadTools).then(() => {\n      if (!owner) throw new Error('Tools owner did not initialize');\n      if (context) owner.init(context);\n      ready = true; onReady(); return owner;\n    }).catch(error => { pending = null; throw error; });\n    return pending;\n  }\n  const entry = {\n    init(value) {\n      if (context === value) return;\n      // A summary or prefetch can finish before the account bridge arrives.\n      if (ready) owner.init(value);\n      context = value;\n    },\n    isReady: () => Boolean(ready && owner\u003f.isReady\u003f.()),\n    async prepare() { const request=++generation,value=await ensure();if(request===generation)return value.prepare\u003f.(); },\n    async show(path, options) {\n      const request = ++generation, value = await ensure();\n      if (request !== generation) return;\n      if (path.startsWith('/tools/workflows')) {\n        workflows ||= Promise.resolve().then(loadWorkflows).then(() => root.WYJWorkflows.init(context))\n          .catch(error => { workflows = null; throw error; });\n        await workflows;\n        if (request !== generation) return;\n      }\n      return value.show(path, options);\n    },\n    async showShareViewer(path) { const request=++generation,value=await ensure();return request===generation \u003f value.showShareViewer(path) : true; },\n    hide() { generation++; owner\u003f.hide\u003f.(); },\n    getSummary() { if(!ready)void ensure().catch(onError);return ready \u003f owner.getSummary() : {favorites:[],recent:[]}; },\n  };\n  const surface = new Proxy(entry, {\n    get(target,key) { return key in target \u003f target[key] : owner\u003f.[key]; },\n    set(_,key,value) { if(owner)owner[key]=value;return true; },\n  });\n  Object.defineProperty(root,'WYJTools',{configurable:true,get:()=>surface,set:value=>{owner=value;}});\n  return surface;\n}\n",
  "c6527b97c5dbc24e46f2a4ec6a814139a441b4d9bd9655741797b33feb275881": "import { responseMessage } from '../core/api.js\u003frelease=20261221-aeris-v70-accounts';\nimport { t } from '../core/i18n.js\u003frelease=20261221-aeris-v70-accounts';\n\n/** One immutable multipart PUT; surfaces wire progress while preserving IO watchdog & bounded retries. */\nexport async function putPartWithRecovery({\n  url, body, headers, signal, createRequest = () => new XMLHttpRequest(),\n  idleTimeoutMs = 30000, acknowledgementTimeoutMs = 30000, attempts = 3, retryDelayMs = 250,\n  onProgress = null, onAttemptReset = null,\n}) {\n  const aborted = () => Object.assign(new Error(t('part.paused')), { name: \"AbortError\", code: \"request_aborted\" });\n  for (let attempt = 0; attempt < attempts; attempt += 1) {\n    if (signal\u003f.aborted) throw aborted();\n    if (attempt > 0) onAttemptReset\u003f.();\n    try {\n      return await new Promise((resolve, reject) => {\n        const xhr = createRequest();let timer, acknowledgementTimer, settled = false;\n        let uploaded = -1, received = -1, readyState = 0;\n        const finish = (error, value) => {\n          if (settled) return;settled = true;clearTimeout(timer);clearTimeout(acknowledgementTimer);\n          signal\u003f.removeEventListener(\"abort\", cancel);\n          error \u003f reject(error) : resolve(value);\n        };\n        const cancel = () => {finish(aborted());xhr.abort();};\n        const touch = () => {\n          if (settled) return;\n          clearTimeout(timer);timer = setTimeout(() => {\n            finish(Object.assign(new Error(t('part.idle')), { code: \"part_idle_timeout\", retryable: true }));\n            xhr.abort();\n          }, idleTimeoutMs);\n        };\n        xhr.open(\"PUT\", url, true);\n        for (const [key,value] of Object.entries(typeof headers === \"function\" \u003f headers() : headers || {})) xhr.setRequestHeader(key,value);\n        // Repeated notifications of the same byte count/state are not IO\n        // progress and must not keep a stalled request alive indefinitely.\n        xhr.upload.onprogress = event => {\n          if (event.loaded > uploaded) {\n            const previous = Math.max(0, uploaded);\n            uploaded = event.loaded;\n            touch();\n            onProgress\u003f.(event.loaded, event.loaded - previous, event.total || 0);\n          }\n        };\n        xhr.onprogress = event => {if (event.loaded > received) {received = event.loaded;touch();}};\n        xhr.onreadystatechange = () => {\n          if (xhr.readyState >= 2 && xhr.readyState !== readyState && !settled) {readyState = xhr.readyState;touch();}\n        };\n        xhr.upload.onload = () => {\n          if (settled) return;\n          // Slow but progressing uploads retain the idle policy. Once the body\n          // is sent, response events cannot extend the acknowledgement budget.\n          acknowledgementTimer = setTimeout(() => {\n            finish(Object.assign(new Error(t('part.pending')), {code:\"part_ack_timeout\",retryable:true}));\n            xhr.abort();\n          }, acknowledgementTimeoutMs);\n        };\n        xhr.onload = () => {\n          if (xhr.status >= 200 && xhr.status < 300) return finish(null,{status:xhr.status,text:xhr.responseText});\n          let data={};try{data=JSON.parse(xhr.responseText||'{}');}catch{}\n          finish(Object.assign(new Error(responseMessage(data,url) || t('part.http',{status:String(xhr.status)})), {\n            status:xhr.status,code:data.code||\"part_failed\",retryable:[408,502,503,504].includes(xhr.status),\n          }));\n        };\n        xhr.onerror = () => finish(Object.assign(new Error(t('part.network')),{code:\"part_network_error\",retryable:true}));\n        xhr.onabort = () => finish(aborted());\n        signal\u003f.addEventListener(\"abort\",cancel,{once:true});\n        if(signal\u003f.aborted)return cancel();touch();\n        try{xhr.send(body);}catch(error){finish(error);}\n      });\n    } catch (error) {\n      if(signal\u003f.aborted || error.name === \"AbortError\")throw aborted();\n      if(!error.retryable || attempt + 1 >= attempts)throw error;\n      // Same URL, bytes and SHA-256: the server's existing part PUT is idempotent.\n      await new Promise(resolve=>setTimeout(resolve,retryDelayMs));\n    }\n  }\n}\n",
  "68d91a9c10651293c1f9e2a29eeb032b9a43949e89727a5541058b9273857b4a": "import { t } from './i18n.js\u003frelease=20261221-aeris-v70-accounts';\nconst FLAG = 'p07_accessibility';\nconst MAX_AGE_MS = 30000;\n\n/** A UI-only, short-lived public decision cannot grant account/business rights. */\nexport function parsePublicUiPolicy(value, now = Date.now()) {\n  if (value\u003f.schema_version !== 1 || value.flag_key !== FLAG || typeof value.enabled !== 'boolean' ||\n      !Number.isSafeInteger(value.revision) || value.revision < 0 || typeof value.reason !== 'string' ||\n      value.max_age_seconds !== 30 || typeof value.observed_at !== 'string' || typeof value.expires_at !== 'string' ||\n      (value.enabled && value.reason !== 'public_stable')) return null;\n  const observed = Date.parse(value.observed_at), expires = Date.parse(value.expires_at);\n  if (!Number.isFinite(observed) || !Number.isFinite(expires) || expires - observed !== MAX_AGE_MS ||\n      observed > now + 5000 || expires <= now || (value.enabled && value.revision === 0)) return null;\n  return Object.freeze({ enabled: value.enabled, expiresAt: Math.min(expires, now + MAX_AGE_MS), reason: value.reason, revision: value.revision });\n}\n\nexport function createPublicUiPolicyController({ apiGet, getAccount, hasSession = () => Boolean(getAccount\u003f.()), document = globalThis.document, onChange = () => {},\n  now = Date.now, setTimer = globalThis.setTimeout, clearTimer = globalThis.clearTimeout, events = globalThis }) {\n  let snapshot = null, sequence = 0, expiry = null, renewal = null, disposed = false;\n  let owner = String(getAccount\u003f.()\u003f.id || ''), sessionPresent = hasSession(), phase = 'pending', error = '';\n  const loggedIn = () => hasSession();\n  const valid = () => Boolean(snapshot && snapshot.expiresAt > now());\n  function clear(next = 'pending', message = '') {\n    snapshot = null; phase = next; error = message;\n    clearTimer(expiry); clearTimer(renewal); expiry = renewal = null; onChange();\n  }\n  function schedule() {\n    clearTimer(expiry); clearTimer(renewal);\n    const remaining = Math.max(0, snapshot.expiresAt - now());\n    expiry = setTimer(() => { sequence++; clear('pending'); void refresh(); }, remaining);\n    renewal = setTimer(() => { void refresh(); }, Math.max(1, remaining - Math.min(10000, remaining / 2)));\n  }\n  async function refresh() {\n    if (disposed) return;\n    if (loggedIn()) { sequence++; clear('pending'); return; }\n    if (globalThis.navigator\u003f.onLine === false) { sequence++; clear('error', t('feedbackUI.fallback')); return; }\n    if (document\u003f.hidden && !valid()) { clear('pending'); return; }\n    const ticket = ++sequence;\n    if (!valid()) clear('pending');\n    try {\n      const result = await apiGet('/api/ui/features');\n      if (disposed || ticket !== sequence || loggedIn()) return;\n      snapshot = parsePublicUiPolicy(result\u003f.public_ui, now());\n      if (!snapshot) throw new Error(t('feedbackUI.badUi'));\n      phase = snapshot.enabled \u003f 'enabled' : 'disabled'; error = '';\n      onChange(); schedule();\n    } catch (failure) { if (!disposed && ticket === sequence && !loggedIn()) clear('error', failure\u003f.message || t('feedbackUI.readUi')); }\n  }\n  function updateAccount() {\n    const next = String(getAccount\u003f.()\u003f.id || ''), nextSession = hasSession();\n    if (next === owner && nextSession === sessionPresent) return;\n    owner = next; sessionPresent = nextSession; sequence++; clear('pending'); if (!nextSession) void refresh();\n  }\n  const visibility = () => { sequence++; if (!valid()) clear('pending'); else onChange(); if (!document\u003f.hidden) void refresh(); };\n  const offline = () => { sequence++; clear('error', t('feedbackUI.fallback')); };\n  const online = () => void refresh();\n  document\u003f.addEventListener\u003f.('visibilitychange', visibility);\n  events\u003f.addEventListener\u003f.('offline', offline); events\u003f.addEventListener\u003f.('online', online);\n  return Object.freeze({ refresh, updateAccount,\n    enabled: () => !disposed && !document\u003f.hidden && !loggedIn() && valid() && snapshot.enabled === true,\n    // Presentation may retain a still-valid in-memory decision while the tab is\n    // hidden. This never grants business rights or extends the server's TTL.\n    decision: () => Object.freeze({ status: disposed || loggedIn() \u003f 'pending' : valid() \u003f (snapshot.enabled \u003f 'enabled' : 'disabled') : phase === 'error' \u003f 'error' : 'pending',\n      reason: valid() \u003f snapshot.reason : error, revision: valid() \u003f snapshot.revision : null, expiresAt: valid() \u003f snapshot.expiresAt : null }),\n    dispose() { disposed = true; sequence++; clear(); document\u003f.removeEventListener\u003f.('visibilitychange', visibility);\n      events\u003f.removeEventListener\u003f.('offline', offline); events\u003f.removeEventListener\u003f.('online', online); } });\n}\n",
  "ffb3db788dca406e440dc7b90318bc19270a905b9c5e3f579ee0a58905cf4686": "// Presentation only: preserve unaffected rows, focus and scroll position.\n// Durable entities, ordering and lifecycle decisions remain with each caller.\nimport { rowRenderRoot } from \"./parked-rows.js\u003frelease=20261221-aeris-v70-accounts\";\nimport { MOTION, cancelFlip, captureFlipSnapshot, playFlipSnapshot } from \"./motion.js\u003frelease=20261221-aeris-v70-accounts\";\n\nconst lists = new WeakMap();\nconst focusable = 'button,input,select,textarea,a[href],[tabindex]';\nconst listMotion = {\n  list: true, scale: false, duration: MOTION.reorder,\n  selector: \":scope > [data-workspace-key]\", getKey: node => node.dataset.workspaceKey,\n};\n\nexport function reconcileKeyedRows(container, items, { key, signature, render, empty = '', flip = false, updateControls } = {}) {\n  if (!container) return null;\n  const target = rowRenderRoot(container);\n  let cache = lists.get(container);\n  if (!cache) { cache = new Map(); lists.set(container, cache); }\n  const keys = items.map(item => String(key(item)));\n  const wanted = new Set(keys);\n  let flipOptions = flip === true \u003f {} : (flip && typeof flip === \"object\" \u003f flip : null);\n  let stamps;\n  if (flipOptions\u003f.list) {\n    // Sync/status renders often carry no row change. Let any current motion\n    // finish uninterrupted and avoid a layout read for that common case.\n    stamps = items.map(item => signature \u003f signature(item) : render(item));\n    const changed = cache.size !== items.length || keys.some((id, i) => {\n      const entry = cache.get(id);\n      return !entry || entry.stamp !== stamps[i] || entry.node.parentNode !== target ||\n        (i && entry.node.previousElementSibling !== cache.get(keys[i - 1]).node);\n    });\n    if (!changed && items.length) {\n      updateControls\u003f.();\n      return null;\n    }\n    flipOptions = changed && target === container && container.isConnected\n      \u003f { ...listMotion, ...flipOptions } : null;\n  }\n  const beforeFlip = flipOptions \u003f captureFlipSnapshot(target, flipOptions) : null;\n  const visibleSlots = flipOptions\u003f.list && beforeFlip.size\n    \u003f new Set(Array.from(beforeFlip.values(), row => row.index)) : null;\n  const measuring = [];\n  // Include sibling controls that can push the list down in this write batch.\n  updateControls\u003f.();\n  let restoreFocus;\n  for (const [id, entry] of cache) {\n    if (!wanted.has(id)) { cancelFlip(entry.node); entry.node.remove(); cache.delete(id); }\n  }\n  if (!items.length) {\n    if (target === container) {\n      if (container.innerHTML !== empty) container.innerHTML = empty;\n    } else {\n      const template = container.ownerDocument.createElement('template');\n      template.innerHTML = empty;\n      target.replaceChildren(template.content);\n    }\n    return flipOptions \u003f playFlipSnapshot(target, beforeFlip, flipOptions) : null;\n  }\n  for (const node of [...target.children]) {\n    if (!node.dataset.workspaceKey || !wanted.has(node.dataset.workspaceKey)) node.remove();\n  }\n  let cursor = target.firstElementChild;\n  for (const [i, item] of items.entries()) {\n    const id = keys[i];\n    const stamp = stamps \u003f stamps[i] : signature \u003f signature(item) : render(item);\n    let entry = cache.get(id);\n    if (!entry || entry.node.parentNode !== target || entry.stamp !== stamp) {\n      const template = container.ownerDocument.createElement('template');\n      template.innerHTML = (signature \u003f render(item) : stamp).trim();\n      const node = template.content.firstElementChild;\n      if (!node) throw new Error('A workspace row must have one root element');\n      node.dataset.workspaceKey = id;\n      // Newly inserted content-visibility:auto rows initially report their\n      // intrinsic placeholder height. Lay out only replacements in view.\n      if (visibleSlots\u003f.has(i) && !node.style.contentVisibility) {\n        node.style.contentVisibility = \"visible\";\n        measuring.push(node);\n      }\n      if (entry\u003f.node.parentNode === target) {\n        const active = container.ownerDocument.activeElement;\n        if (entry.node === active) restoreFocus = node;\n        else if (active && entry.node.contains(active)) {\n          const index = [...entry.node.querySelectorAll(focusable)].indexOf(active);\n          const controls = node.querySelectorAll(focusable);\n          restoreFocus = controls[index] || controls[0];\n        }\n        if (cursor === entry.node) cursor = node;\n        cancelFlip(entry.node);\n        entry.node.replaceWith(node);\n      }\n      entry = { node, stamp }; cache.set(id, entry);\n    }\n    if (entry.node !== cursor) {\n      const active = container.ownerDocument.activeElement;\n      if (active && entry.node.contains(active)) restoreFocus = active;\n      target.insertBefore(entry.node, cursor);\n    }\n    cursor = entry.node.nextElementSibling;\n  }\n  restoreFocus\u003f.focus({ preventScroll: true });\n  const motion = flipOptions \u003f playFlipSnapshot(target, beforeFlip, flipOptions) : null;\n  if (measuring.length) motion.finished.then(() => {\n    for (const node of measuring) node.style.removeProperty(\"content-visibility\");\n  });\n  return motion;\n}\n",
  "bc083433435757d9457d4b3ca65b9ff30cfb5ba050eca8955bd803025fdccc32": "import { t } from '../core/i18n.js\u003frelease=20261221-aeris-v70-accounts';\nexport const MASTERY_ALGORITHM='mastery-v1';\nexport const MAX_PENDING_ANSWERS=40;\nconst UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;\nconst bounded=(v,lo,hi)=>Number.isFinite(v)&&v>=lo&&v<=hi;\nexport const masteryStorageKey=accountId=>`aerisMastery:v1:${accountId}`;\nexport function emptyLearningStore(accountId){return {schema_version:1,account_id:accountId,outbox:[],questions:{},cache:{},results:{}};}\nexport function parseIssuedQuestion(q,language){\n if(!q||!UUID.test(q.ticket_id||'')||q.language!==language||!['meaning','reading','spelling','cloze'].includes(q.kind)\n  ||!['prompt','instruction','knowledge_label','reason','expires_at'].every(k=>typeof q[k]==='string'&&q[k].length<=500)\n  ||!Number.isFinite(Date.parse(q.expires_at)))return null;\n return {ticket_id:q.ticket_id,language,kind:q.kind,prompt:q.prompt,instruction:q.instruction,knowledge_label:q.knowledge_label,reason:q.reason,expires_at:q.expires_at};\n}\nexport function parseMasterySummary(value,accountId,language){\n if(value\u003f.account_id!==accountId||value.language!==language||value.algorithm_version!==MASTERY_ALGORITHM||value.state_version!==1\n  ||!Number.isFinite(Date.parse(value.observed_at))||!Array.isArray(value.points)||value.points.length>256||typeof value.projection_pending!=='boolean'\n  ||!value.summary||!bounded(value.summary.average_mastery,0,100))return null;\n const counts=['studied_count','catalog_total','new_count','mastered_count','due_count','learning_count'];\n if(!counts.every(k=>Number.isSafeInteger(value.summary[k])&&value.summary[k]>=0&&value.summary[k]<=10000))return null;\n if(value.points.some(p=>typeof p.knowledge_id!=='string'||!p.knowledge_id.startsWith(`${language}:`)||typeof p.label!=='string'||p.label.length>200\n  ||!bounded(p.score,0,100)||!bounded(p.confidence,0,1)||!Number.isSafeInteger(p.attempt_count)||p.attempt_count<0\n  ||!Number.isSafeInteger(p.last_event_seq)||p.last_event_seq<0||p.algorithm_version!==MASTERY_ALGORITHM||p.state_version!==1\n  ||!['new','learning','familiar','mastered','needs_review'].includes(p.state)))return null;\n return structuredClone(value);\n}\nexport function parseAnswerReceipt(value,input,accountId,language){\n if(value\u003f.event_id!==input.event_id||value.account_id!==accountId||value.language!==language||value.acknowledged!==true\n  ||value.algorithm_version!==MASTERY_ALGORITHM||typeof value.correct!=='boolean'||!Number.isSafeInteger(value.event_seq)||value.event_seq<1\n  ||!bounded(value.score_before,0,100)||!bounded(value.score_after,0,100)||!bounded(value.score_delta,-100,100)\n  ||Math.abs(value.score_after-value.score_before-value.score_delta)>.002||!bounded(value.mastery\u003f.score,0,100)\n  ||!Number.isSafeInteger(value.mastery\u003f.last_event_seq)||value.mastery.last_event_seq<value.event_seq\n  ||typeof value.correct_answer!=='string'||value.correct_answer.length>1500||typeof value.knowledge\u003f.label!=='string')return null;\n return structuredClone(value);\n}\nexport function parseLearningStore(value,accountId){\n if(value===null||value===undefined)return emptyLearningStore(accountId);\n if(value.schema_version!==1||value.account_id!==accountId||!Array.isArray(value.outbox)||value.outbox.length>MAX_PENDING_ANSWERS\n  ||!value.questions||!value.cache||!value.results)throw new Error(t('learningState.version'));\n const store=structuredClone(value),seen=new Set();\n for(const e of store.outbox){\n  if(!['english','japanese'].includes(e.language)||!UUID.test(e.input\u003f.event_id||'')||!UUID.test(e.input\u003f.ticket_id||'')||seen.has(e.input.event_id)\n   ||e.input.kind!=='answer_submitted'||typeof e.input.answer!=='string'||!e.input.answer.trim()||e.input.answer.length>240\n   ||!Number.isSafeInteger(e.input.response_ms)||e.input.response_ms<0||e.input.response_ms>600000)throw new Error(t('learningState.pending'));\n  seen.add(e.input.event_id);\n }\n for(const lang of ['english','japanese']){\n  if(store.questions[lang]&&!parseIssuedQuestion(store.questions[lang].question,lang))throw new Error(t('learningState.local'));\n  if(store.cache[lang]&&!parseMasterySummary(store.cache[lang],accountId,lang))delete store.cache[lang];\n }\n return store;\n}\nexport function enqueueAnswer(store,entry){\n if(store.outbox.some(e=>e.input.ticket_id===entry.input.ticket_id))throw new Error(t('learningState.syncFirst'));\n if(store.outbox.length>=MAX_PENDING_ANSWERS)throw new Error(t('learningState.limit'));\n const next=structuredClone(store);next.outbox.push(structuredClone(entry));return next;\n}\nexport function acknowledgeAnswer(store,entry,receipt){\n const next=structuredClone(store);next.outbox=next.outbox.filter(e=>e.input.event_id!==entry.input.event_id);\n next.results[entry.language]={ticket_id:entry.input.ticket_id,input:entry.input,receipt};return next;\n}\nexport function acceptSummaryCache(store,summary){\n const previous=store.cache[summary.language];\n if(previous){const incoming=new Map(summary.points.map(p=>[p.knowledge_id,p.last_event_seq]));\n  if(previous.points.some(p=>(incoming.get(p.knowledge_id)\u003f\u003f-1)<p.last_event_seq))return store;}\n const next=structuredClone(store);next.cache[summary.language]=summary;return next;\n}\n",
  "18ca1b25f2f44e5d3fcdca5804f5d57639721389d6a9edd35859d0e0af7249f2": "import { t } from '../core/i18n.js\u003frelease=20261221-aeris-v70-accounts';\nexport { joinBytes, zipBlob } from \"../core/zip.js\u003frelease=20261221-aeris-v70-accounts\";\n\nexport function parseCsv(text) {\n  const rows = [];\n  let row = [];\n  let field = \"\";\n  let quoted = false;\n  const source = String(text || \"\").replace(/^\\ufeff/, \"\");\n  for (let index = 0; index < source.length; index += 1) {\n    const char = source[index];\n    if (quoted) {\n      if (char === '\"' && source[index + 1] === '\"') { field += '\"'; index += 1; }\n      else if (char === '\"') quoted = false;\n      else field += char;\n    } else if (char === '\"' && !field) quoted = true;\n    else if (char === \",\") { row.push(field); field = \"\"; }\n    else if (char === \"\\n\") { row.push(field.replace(/\\r$/, \"\")); rows.push(row); row = []; field = \"\"; }\n    else field += char;\n  }\n  row.push(field.replace(/\\r$/, \"\"));\n  if (row.some((item) => item !== \"\") || rows.length === 0) rows.push(row);\n  return rows;\n}\n\nfunction csvCell(value) {\n  const text = String(value \u003f\u003f \"\");\n  return /[\",\\r\\n]/.test(text) \u003f `\"${text.replace(/\"/g, '\"\"')}\"` : text;\n}\n\nexport function csvString(rows) {\n  return rows.map((row) => row.map(csvCell).join(\",\")).join(\"\\r\\n\");\n}\n\nexport async function decodeLocalText(file, encoding = \"utf-8\") {\n  const bytes = new Uint8Array(await file.arrayBuffer());\n  try {\n    return new TextDecoder(encoding || \"utf-8\", { fatal: true }).decode(bytes);\n  } catch (error) {\n    if (error instanceof RangeError) throw new Error(t('toolRun.unsupportedEncoding',{a:encoding}));\n    throw new Error(t('toolRun.invalidText',{a:file.name,b:String(encoding || \"utf-8\").toUpperCase()}));\n  }\n}\n\nexport function validateCsvTable(rows, fileName = t('toolRun.csvFile')) {\n  if (!rows.length || (rows.length === 1 && rows[0].every((cell) => !cell))) throw new Error(t('toolRun.noData',{a:fileName}));\n  const width = rows[0].length;\n  if (!width || rows[0].every((cell) => !String(cell).trim())) throw new Error(t('toolRun.header',{a:fileName}));\n  const invalidRow = rows.findIndex((row) => row.length !== width);\n  if (invalidRow >= 0) throw new Error(t('toolRun.row',{a:fileName,b:invalidRow + 1}));\n  return rows;\n}\n\nexport function md5Bytes(input) {\n  const bytes = input instanceof Uint8Array \u003f input : new Uint8Array(input);\n  const length = bytes.length;\n  const paddedLength = (((length + 8) >>> 6) + 1) * 64;\n  const buffer = new Uint8Array(paddedLength);\n  buffer.set(bytes);\n  buffer[length] = 0x80;\n  const bitLength = length * 8;\n  for (let index = 0; index < 8; index += 1) buffer[paddedLength - 8 + index] = Math.floor(bitLength / (2 ** (8 * index))) & 255;\n  const view = new DataView(buffer.buffer);\n  let a0 = 0x67452301;\n  let b0 = 0xefcdab89;\n  let c0 = 0x98badcfe;\n  let d0 = 0x10325476;\n  const shifts = [7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21];\n  const constants = Array.from({ length: 64 }, (_, index) => Math.floor(Math.abs(Math.sin(index + 1)) * 0x100000000) >>> 0);\n  const rotate = (value, amount) => ((value << amount) | (value >>> (32 - amount))) >>> 0;\n  for (let offset = 0; offset < paddedLength; offset += 64) {\n    const words = Array.from({ length: 16 }, (_, index) => view.getUint32(offset + index * 4, true));\n    let a = a0; let b = b0; let c = c0; let d = d0;\n    for (let index = 0; index < 64; index += 1) {\n      let f; let g;\n      if (index < 16) { f = (b & c) | (~b & d); g = index; }\n      else if (index < 32) { f = (d & b) | (~d & c); g = (5 * index + 1) % 16; }\n      else if (index < 48) { f = b ^ c ^ d; g = (3 * index + 5) % 16; }\n      else { f = c ^ (b | ~d); g = (7 * index) % 16; }\n      const nextD = c;\n      c = b;\n      b = (b + rotate((a + f + constants[index] + words[g]) >>> 0, shifts[index])) >>> 0;\n      a = d;\n      d = nextD;\n    }\n    a0 = (a0 + a) >>> 0; b0 = (b0 + b) >>> 0; c0 = (c0 + c) >>> 0; d0 = (d0 + d) >>> 0;\n  }\n  return [a0, b0, c0, d0].map((value) => [0, 8, 16, 24].map((shift) => ((value >>> shift) & 255).toString(16).padStart(2, \"0\")).join(\"\")).join(\"\");\n}\n\nexport async function digestFile(file, algorithm) {\n  const bytes = new Uint8Array(await file.arrayBuffer());\n  if (algorithm === \"MD5\") {\n    if (bytes.length >= 256 * 1024 && typeof Worker === \"function\") {\n      const worker = new Worker(new URL(\"./digest-worker.js\u003frelease=20261221-aeris-v70-accounts\", import.meta.url), { type: \"module\" });\n      try {\n        return await new Promise((resolve, reject) => {\n          const timer = setTimeout(() => { worker.terminate(); reject(new Error(t('toolRun.hashTimeout'))); }, 30_000);\n          const finish = action => { clearTimeout(timer); action(); };\n          worker.onmessage = event => finish(() => event.data.error \u003f reject(new Error(t('toolRun.hashFailed'))) : resolve(event.data.hash));\n          worker.onerror = () => finish(() => reject(new Error(t('toolRun.hashFailed'))));\n          worker.postMessage({ buffer: bytes.buffer }, [bytes.buffer]);\n        });\n      } finally { worker.terminate(); }\n    }\n    return md5Bytes(bytes);\n  }\n  const digest = new Uint8Array(await crypto.subtle.digest(algorithm, bytes));\n  return [...digest].map((byte) => byte.toString(16).padStart(2, \"0\")).join(\"\");\n}\n",
  "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5": "/** Transport projection only. The existing Finance store remains the page owner. */\nexport function mergeLocalNotificationLedger(transactions, snapshot, accountId) {\n  if (!snapshot || snapshot.account_id !== accountId) return false;\n  let changed = false;\n  for (const row of snapshot.transactions || []) {\n    if (!/^txn:[A-Za-z0-9._:-]{4,76}$/.test(row.id || \"\") ||\n        !Number.isSafeInteger(row.amount_minor) || row.amount_minor <= 0 ||\n        ![\"income\", \"expense\", \"refund\"].includes(row.direction) ||\n        !Number.isSafeInteger(row.occurred_at_ms) || row.occurred_at_ms <= 0) continue;\n    const linked = Object.values(transactions).find(item => item.notification_event_ids\u003f.includes(row.event_id) && !item.native_notification_pending);\n    if (linked) {\n      // An old cloud booking already cached by this Finance owner is conclusive\n      // identity evidence. Recovery must not add a provisional duplicate.\n      const provisional = Object.values(transactions).find(item => item.native_notification_event_id === row.event_id);\n      if (provisional && provisional.id !== linked.id) { delete transactions[provisional.id]; changed = true; }\n      continue;\n    }\n    const local = Object.values(transactions).find(item => item.native_notification_event_id === row.event_id);\n    if (row.sync_state === \"synced\") {\n      // A receipt resolves an existing provisional entry. Never resurrect a\n      // deleted server transaction from a historical native acknowledgement.\n      if (!local) continue;\n      if (local.id !== row.id) { delete transactions[local.id]; changed = true; }\n      if (!transactions[row.id] || transactions[row.id].native_notification_event_id) {\n        const resolved = { ...local, id: row.id, native_notification_pending: false };\n        delete resolved.native_notification_event_id;\n        transactions[row.id] = resolved;\n        changed = true;\n      }\n    } else if (!transactions[row.id] || transactions[row.id].native_notification_pending) {\n      const next = { ...row, category_id: \"\", counterparty: \"\", note: \"\", revision: 0, sync_version: 0,\n        native_notification_event_id: row.event_id, native_notification_pending: true };\n      if (JSON.stringify(transactions[row.id]) !== JSON.stringify(next)) { transactions[row.id] = next; changed = true; }\n    }\n  }\n  return changed;\n}\n\nexport function mergeLocalNotificationReviews(records, snapshot, accountId) {\n  // Membership, money used for confirmation, and terminal state remain server\n  // owned. Local evidence is a separate display annotation, never a new row.\n  const ids = row => new Set([...(row.event_ids || []), row.event_id].filter(Boolean));\n  const money = value => Number.isSafeInteger(value) && value > 0 \u003f value : null;\n  const direction = value => [\"income\", \"expense\", \"refund\"].includes(value) \u003f value : \"\";\n  const local = snapshot\u003f.account_id === accountId && accountId\n    \u003f [...(snapshot.reviews || []).filter(row => row.state === \"pending\"), ...(snapshot.transactions || []).filter(row => row.status !== \"deleted\")]\n    : [];\n  return records.filter(row => row.state === \"pending\").map(row => {\n    const { local_evidence: _previous, ...server } = row;\n    const aliases = ids(server);\n    const matches = local.filter(item => server.source_package && item.source_package === server.source_package &&\n      [...ids(item)].some(id => aliases.has(id)));\n    const amounts = [...new Set(matches.map(item => money(item.amount_minor)).filter(value => value !== null))];\n    const directions = [...new Set(matches.map(item => direction(item.direction)).filter(Boolean))];\n    const localAmount = amounts.length === 1 \u003f amounts[0] : null;\n    const localDirection = directions.length === 1 \u003f directions[0] : \"\";\n    const currencies = [...new Set(matches.map(item => item.currency).filter(Boolean))];\n    const currencyConflict = currencies.length > 1 || (server.currency && currencies.length === 1 && server.currency !== currencies[0]);\n    const serverAmount = money(server.amount_minor), serverDirection = direction(server.direction);\n    const conflict = amounts.length > 1 || directions.length > 1 || currencyConflict ||\n      (serverAmount !== null && localAmount !== null && serverAmount !== localAmount) ||\n      Boolean(serverDirection && localDirection && serverDirection !== localDirection);\n    const pending = (serverAmount === null && localAmount !== null) || (!serverDirection && localDirection);\n    if (!conflict && !pending) return server;\n    return { ...server, local_evidence: { amount_minor: localAmount, direction: localDirection, ...(currencies.length \u003f { currency: currencies[0] } : {}),\n      pending_sync: Boolean(pending), conflict: Boolean(conflict) } };\n  });\n}\n\n/** Local recovery keeps its original identity and is never a canonical review. */\nexport function localNotificationRecovery(records, snapshot, accountId) {\n  if (!snapshot || snapshot.account_id !== accountId) return [];\n  const booked = new Set((snapshot.transactions || []).flatMap(row => [...(row.event_ids || []), row.event_id]).filter(Boolean));\n  const ids = row => [...(row.event_ids || []), row.event_id].filter(Boolean);\n  const observed = new Set(records.flatMap(ids));\n  return (snapshot.reviews || []).filter(row => row.state === \"pending\" &&\n    !ids(row).some(id => observed.has(id) || booked.has(id)));\n}\n"
});
// End of packed modules.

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
              const packed = SMALL_MODULES[TASK26_INTEGRITY[asset]];
              if (packed !== undefined) {
                const response = new Response(packed, {headers: {'Content-Type':'text/javascript; charset=utf-8'}});
                if (!await matchesPublicationAsset(asset, response)) throw new Error('Packed module integrity mismatch: ' + asset);
                await staging.put(asset, response);
                continue;
              }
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

// Task83A. Never persist shares to CacheStorage, IndexedDB, URL, or an account.
const pendingClips = new Map();
async function receiveClip(event) {
  const request=event.request;
  const back=id=>Response.redirect(self.location.origin+"/knowledge?clip83="+id,303);
  try {
    const origin=request.headers.get("origin");
    if(request.mode!=="navigate" || (origin && origin!=="null" && origin!==self.location.origin) ||
      !request.headers.get("content-type")?.startsWith("multipart/form-data;") ||
      Number(request.headers.get("content-length"))>5*1024*1024 || pendingClips.size>=3) return back("error");
    const config=await fetch("/clip-manifest",{cache:"no-store",credentials:"omit"});
    if(!config.ok || !config.headers.get("content-type")?.includes("manifest+json"))return back("error");
    const reader=request.body.getReader(),parts=[];
    let total=0;
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      total+=value.byteLength;
      if(total>5242880){await reader.cancel();return back("error");}
      parts.push(value);
    }
    const input=await new Response(new Blob(parts),{headers:{"Content-Type":request.headers.get("content-type")}}).formData();
    const data={title:input.get("title")||"",url:input.get("url")||"",body:input.get("text")||""};
    if([data.title,data.url,data.body].some(v=>typeof v!=="string") ||
      data.title.length>300 || data.url.length>4096 || data.body.length>60000)return back("error");
    const images=input.getAll("image").filter(x=>x?.size);
    if(images.length>1 || images.some(x=>x.size>4194304 || !["image/png","image/jpeg"].includes(x.type)))return back("error");
    if(images.length)data.image=images[0];
    const id=crypto.randomUUID();
    const entry={data,until:Date.now()+60000,client:event.resultingClientId};
    pendingClips.set(id,entry);
    event.waitUntil(new Promise(resolve=>{
      const timer=setTimeout(()=>{pendingClips.delete(id);resolve();},60000);
      entry.finish=()=>{clearTimeout(timer);resolve();};
    }));
    return back(id);
  }catch{return back("error");}
}
self.addEventListener("message",event=>{
  if(event.data?.type!=="task83-claim" || !event.ports[0])return;
  const id=event.data.id;
  const entry=pendingClips.get(id);
  const url=new URL(event.source.url);
  if(!entry || entry.until<Date.now() || url.origin!==self.location.origin ||
    (entry.client!==event.source.id && url.searchParams.get("clip83")!==id))return event.ports[0].postMessage(null);
  pendingClips.delete(id);
  event.ports[0].postMessage(entry.data);
  entry.finish();
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if(request.method==="POST" && request.url===self.location.origin+"/clip-target"){
    event.respondWith(receiveClip(event));
    return;
  }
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

  if(request.destination==="manifest" && url.pathname==="/manifest.webmanifest"){
    event.respondWith(fetch("/clip-manifest",{cache:"no-store"}).then(r=>
      r.ok && r.headers.get("content-type")?.includes("manifest+json")?r:matchingAsset(request,url)
    ).catch(()=>matchingAsset(request,url)));
    return;
  }
  event.respondWith(matchingAsset(request, url));
});
