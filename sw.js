const CACHE = "wyj-shell-20261219-aeris-hotfix-66-r2-es-modules";
const RELEASE = "20261219-aeris-hotfix-66-r2";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261219-aeris-hotfix-66-r2",
  "/product-ui.css?release=20261219-aeris-hotfix-66-r2",
  "/design-system.css?release=20261219-aeris-hotfix-66-r2",
  "/public-experience.css?release=20261219-aeris-hotfix-66-r2",
  "/workspace-experience.css?release=20261219-aeris-hotfix-66-r2",
  "/spatial-experience.css?release=20261219-aeris-hotfix-66-r2",
  "/changelog.js?release=20261219-aeris-hotfix-66-r2",
  "/learning-sync.js?release=20261219-aeris-hotfix-66-r2",
  "/app.js?release=20261219-aeris-hotfix-66-r2",
  "/js/core/api.js?release=20261219-aeris-hotfix-66-r2",
  "/js/core/changelog.js?release=20261219-aeris-hotfix-66-r2",
  "/js/core/capabilities.js?release=20261219-aeris-hotfix-66-r2",
  "/js/core/config.js?release=20261219-aeris-hotfix-66-r2",
  "/js/core/router.js?release=20261219-aeris-hotfix-66-r2",
  "/js/core/session.js?release=20261219-aeris-hotfix-66-r2",
  "/js/core/storage.js?release=20261219-aeris-hotfix-66-r2",
  "/js/core/ui.js?release=20261219-aeris-hotfix-66-r2",
  "/js/core/design-system.js?release=20261219-aeris-hotfix-66-r2",
  "/js/core/public-ui-policy.js?release=20261219-aeris-hotfix-66-r2",
  "/js/core/download.js?release=20261219-aeris-hotfix-66-r2",
  "/js/core/perf.js?release=20261219-aeris-hotfix-66-r2",
  "/js/core/motion.js?release=20261219-aeris-hotfix-66-r2",
  "/js/core/keyed-list.js?release=20261219-aeris-hotfix-66-r2",
  "/js/core/public-experience.js?release=20261219-aeris-hotfix-66-r2",
  "/favicon.ico?release=20261219-aeris-hotfix-66-r2",
  "/assets/brand/favicon-32.png?release=20261219-aeris-hotfix-66-r2",
  "/assets/brand/apple-touch-icon.png?release=20261219-aeris-hotfix-66-r2",
  "/assets/brand/aeris-maskable-512.png?release=20261219-aeris-hotfix-66-r2",
  "/assets/brand/aeris-lockup.png?release=20261219-aeris-hotfix-66-r2",
  "/icon-192.png?release=20261219-aeris-hotfix-66-r2",
  "/icon-512.png?release=20261219-aeris-hotfix-66-r2",
  "/js/finance/app.js?release=20261219-aeris-hotfix-66-r2",
  "/js/finance/candidates.js?release=20261219-aeris-hotfix-66-r2",
  "/js/finance/disclosure.js?release=20261219-aeris-hotfix-66-r2",
  "/js/finance/notification-ledger.js?release=20261219-aeris-hotfix-66-r2",
  "/js/transfer/app.js?release=20261219-aeris-hotfix-66-r2",
  "/js/transfer/updates.js?release=20261219-aeris-hotfix-66-r2",
  "/js/language/achievements.js?release=20261219-aeris-hotfix-66-r2",
  "/js/language/history.js?release=20261219-aeris-hotfix-66-r2",
  "/js/language/pdf.js?release=20261219-aeris-hotfix-66-r2",
  "/js/language/mastery.js?release=20261219-aeris-hotfix-66-r2",
  "/js/language/mastery-state.js?release=20261219-aeris-hotfix-66-r2",
  "/js/language/mastery-journal.js?release=20261219-aeris-hotfix-66-r2",
  "/js/language/quiz.js?release=20261219-aeris-hotfix-66-r2",
  "/js/language/speech.js?release=20261219-aeris-hotfix-66-r2",
  "/js/language/speech-rate.js?release=20261219-aeris-hotfix-66-r2",
  "/js/language/sync-adapter.js?release=20261219-aeris-hotfix-66-r2",
  "/js/language/wrong-book.js?release=20261219-aeris-hotfix-66-r2",
  "/js/membership/account.js?release=20261219-aeris-hotfix-66-r2",
  "/js/membership/plans.js?release=20261219-aeris-hotfix-66-r2",
  "/js/membership/recharge.js?release=20261219-aeris-hotfix-66-r2",
  "/js/admin/formatters.js?release=20261219-aeris-hotfix-66-r2",
  "/tools.js?release=20261219-aeris-hotfix-66-r2",
  "/js/tools/catalog.js?release=20261219-aeris-hotfix-66-r2",
  "/js/tools/file.js?release=20261219-aeris-hotfix-66-r2",
  "/js/tools/image.js?release=20261219-aeris-hotfix-66-r2",
  "/js/tools/random.js?release=20261219-aeris-hotfix-66-r2",
  "/js/tools/runner.js?release=20261219-aeris-hotfix-66-r2",
  "/js/tools/temporary.js?release=20261219-aeris-hotfix-66-r2",
  "/js/tools/text.js?release=20261219-aeris-hotfix-66-r2",
  "/workflows.js?release=20261219-aeris-hotfix-66-r2",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261219-aeris-hotfix-66-r2",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261219-aeris-hotfix-66-r2", "/js/core/feature-console.js?release=20261219-aeris-hotfix-66-r2");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261219-aeris-hotfix-66-r2");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261219-aeris-hotfix-66-r2");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261219-aeris-hotfix-66-r2", "/js/core/home-widget-data.js?release=20261219-aeris-hotfix-66-r2");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261219-aeris-hotfix-66-r2");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261219-aeris-hotfix-66-r2", "/js/core/parked-rows.js?release=20261219-aeris-hotfix-66-r2", "/js/core/dashboard.js?release=20261219-aeris-hotfix-66-r2", "/js/finance/format.js?release=20261219-aeris-hotfix-66-r2", "/js/tools/digest-worker.js?release=20261219-aeris-hotfix-66-r2");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261219-aeris-hotfix-66-r2",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-hotfix-66-r2",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261219-aeris-hotfix-66-r2"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261219-aeris-hotfix-66-r2", "/js/account/policy-page.js?release=20261219-aeris-hotfix-66-r2", "/js/account/policy-version.js?release=20261219-aeris-hotfix-66-r2", "/js/account/password-policy.js?release=20261219-aeris-hotfix-66-r2", "/js/account/password-fields.js?release=20261219-aeris-hotfix-66-r2"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261219-aeris-hotfix-66-r2"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261219-aeris-hotfix-66-r2",
  "/js/tools/room-client.js?release=20261219-aeris-hotfix-66-r2",
  "/js/tools/room-crypto.js?release=20261219-aeris-hotfix-66-r2",
  "/js/tools/room-media.js?release=20261219-aeris-hotfix-66-r2",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-hotfix-66-r2",
  "/js/tools/room.js?release=20261219-aeris-hotfix-66-r2",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261219-aeris-hotfix-66-r2",
  "/js/language/study-planner-view.js?release=20261219-aeris-hotfix-66-r2",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261219-aeris-hotfix-66-r2",
  "/share-entry.js?release=20261219-aeris-hotfix-66-r2",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261219-aeris-hotfix-66-r2"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261219-aeris-hotfix-66-r2",
  "/js/tools/workflow-automation.js?release=20261219-aeris-hotfix-66-r2",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261219-aeris-hotfix-66-r2",
  "/js/tools/catalog-locales.js?release=20261219-aeris-hotfix-66-r2",
  "/js/core/locale.js?release=20261219-aeris-hotfix-66-r2",
  "/js/core/messages.js?release=20261219-aeris-hotfix-66-r2",
  "/js/core/language-preference.js?release=20261219-aeris-hotfix-66-r2",
  "/js/core/i18n.js?release=20261219-aeris-hotfix-66-r2",
];
const TASK54_SHELL = [
  "/js/account/backup-envelope.js?release=20261219-aeris-hotfix-66-r2",
  "/js/account/security-copy.js?release=20261219-aeris-hotfix-66-r2",
  "/js/account/site-messages.js?release=20261219-aeris-hotfix-66-r2",
  "/js/admin/console.js?release=20261219-aeris-hotfix-66-r2",
  "/js/core/html.js?release=20261219-aeris-hotfix-66-r2",
  "/js/core/messages/features.js?release=20261219-aeris-hotfix-66-r2",
  "/js/core/messages/operations.js?release=20261219-aeris-hotfix-66-r2",
  "/js/core/messages/services.js?release=20261219-aeris-hotfix-66-r2",
  "/js/core/messages/workspace.js?release=20261219-aeris-hotfix-66-r2",
  "/js/core/offline-recovery.js?release=20261219-aeris-hotfix-66-r2",
  "/js/core/product-updates.js?release=20261219-aeris-hotfix-66-r2",
  "/js/core/public-trial.js?release=20261219-aeris-hotfix-66-r2",
  "/js/finance/ledger-model.js?release=20261219-aeris-hotfix-66-r2",
  "/js/language/practice.js?release=20261219-aeris-hotfix-66-r2",
  "/js/language/review.js?release=20261219-aeris-hotfix-66-r2",
  "/js/language/session-storage.js?release=20261219-aeris-hotfix-66-r2",
  "/js/language/study-dashboard.js?release=20261219-aeris-hotfix-66-r2",
  "/js/language/sync-controller.js?release=20261219-aeris-hotfix-66-r2",
  "/js/membership/checkout.js?release=20261219-aeris-hotfix-66-r2",
  "/js/tools/file-image-view.js?release=20261219-aeris-hotfix-66-r2",
  "/js/tools/random-view.js?release=20261219-aeris-hotfix-66-r2",
  "/js/tools/text-view.js?release=20261219-aeris-hotfix-66-r2",
  "/js/tools/workflow-edges.js?release=20261219-aeris-hotfix-66-r2",
  "/js/tools/workflow-io.js?release=20261219-aeris-hotfix-66-r2",
  "/js/tools/workflow-runner.js?release=20261219-aeris-hotfix-66-r2",
  "/js/transfer/queue.js?release=20261219-aeris-hotfix-66-r2",
];
const TASK57_SHELL = [
  "/js/core/entry-guard.js?release=20261219-aeris-hotfix-66-r2",
  "/assets/knowledge.css?release=20261219-aeris-hotfix-66-r2",
  "/assets/curriculum.css?release=20261219-aeris-hotfix-66-r2",
  "/assets/profile.css?release=20261219-aeris-hotfix-66-r2",
];
const TASK59_SHELL = ["/js/core/status-capsule.js?release=20261219-aeris-hotfix-66-r2"];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL, ...TASK54_SHELL, ...TASK57_SHELL, ...TASK59_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "b85ffffbaac80ddc273aedb4a16d66f51d0aacf9f20a58ece1e3c5ce45b35e5f",
  "/index.html": "b85ffffbaac80ddc273aedb4a16d66f51d0aacf9f20a58ece1e3c5ce45b35e5f",
  "/styles.css?release=20261219-aeris-hotfix-66-r2": "cb4dad7abefb9fbf6af98fd4777b810d191c4bb34cea4fda0b5e8378838e217e",
  "/product-ui.css?release=20261219-aeris-hotfix-66-r2": "841326a40373ed3f1165b40bc85f342cdf0ef386193077a71c97fd25fe220fb7",
  "/design-system.css?release=20261219-aeris-hotfix-66-r2": "c307b853f72a951907d1cad1110d6128bc4376752f524f5a67a927ed7d103ee9",
  "/public-experience.css?release=20261219-aeris-hotfix-66-r2": "b4aa864de06416fa27b1eedb770012a758d7421acea75a4f41233a79e0b072f9",
  "/workspace-experience.css?release=20261219-aeris-hotfix-66-r2": "10b6b835875f265a4381701fb5016a4c42adee63233230e15bd90693d560d4e2",
  "/spatial-experience.css?release=20261219-aeris-hotfix-66-r2": "ee46afa1f9b8d96c578835e5eb4f946cb222fde6c30c10018c3add5aa0b4d36a",
  "/changelog.js?release=20261219-aeris-hotfix-66-r2": "519cfdb043b729ed3e817bf8ff44005a60125e3ef5e7b435d44a357b086f582c",
  "/learning-sync.js?release=20261219-aeris-hotfix-66-r2": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261219-aeris-hotfix-66-r2": "60623b59b778b8fe07b21fb6765a5d9c6d1ca2b612f45f205503145c784a74b4",
  "/js/core/api.js?release=20261219-aeris-hotfix-66-r2": "5d8acab7a188207878ea6ae7fdb6e39e2d32f1b84a2987a17738904134df516e",
  "/js/core/changelog.js?release=20261219-aeris-hotfix-66-r2": "0cb60e75d61384bea3d221172fa551debc743733d9648334805d726ad0f7247f",
  "/js/core/capabilities.js?release=20261219-aeris-hotfix-66-r2": "c936553f300fdce8cebb279df4a75e034991a18e174fe95bbe8be006235559ac",
  "/js/core/config.js?release=20261219-aeris-hotfix-66-r2": "bf0f0d6745e19d8c73b80c76b5f4c51f1ba62d6b182e493052649ec142ae9ae1",
  "/js/core/router.js?release=20261219-aeris-hotfix-66-r2": "706e76374c3253686669233aba056caf3052bd44a37f0250e67ae87e3f968bbb",
  "/js/core/session.js?release=20261219-aeris-hotfix-66-r2": "6db052a0654d415d4850351a8a1ff29cdeaa1db5f349bb7e10b5b6959dfd8eb1",
  "/js/core/storage.js?release=20261219-aeris-hotfix-66-r2": "925a5e9885b52b3dc32cde535d7672f6c9427a73afaac2dd741ffa51a1663ec7",
  "/js/core/ui.js?release=20261219-aeris-hotfix-66-r2": "7d2aa3e762aaeb13e4c70ae8e65e6f41c5c3d61ed4c253db5d6ca863f4ccf64f",
  "/js/core/design-system.js?release=20261219-aeris-hotfix-66-r2": "1b591ccc05e2fb879241d8f824d7dd00d0dcfa8ad4a06c05a62645ebe5403d7f",
  "/js/core/public-ui-policy.js?release=20261219-aeris-hotfix-66-r2": "2f9b4612fa1e4cace41f532094049255c03d8a928cf1070a614d84effcb0112a",
  "/js/core/download.js?release=20261219-aeris-hotfix-66-r2": "a561c1e3d5b2f9a5600d8e74ec2b7eda76eb99e448661ac85276d01c0022805b",
  "/js/core/perf.js?release=20261219-aeris-hotfix-66-r2": "25a57d1d60e1f733a031bbd69498100de7f4c8e1d5ad67bf56f674eb332ef5bf",
  "/js/core/motion.js?release=20261219-aeris-hotfix-66-r2": "1081d7352e7af87f80e1baec6eb84a9920e80beb113bb957172b865e9dde0e39",
  "/js/core/keyed-list.js?release=20261219-aeris-hotfix-66-r2": "616208d640e425d4e464d06427f66018902898f3d5734cd5d88a202fd338668d",
  "/js/core/public-experience.js?release=20261219-aeris-hotfix-66-r2": "95aa444a6da82f288a86108918b7afd23e11764aad8249106fe918df5817454e",
  "/js/finance/app.js?release=20261219-aeris-hotfix-66-r2": "1a923834993ef9ac7dae0832546907643f45a48311161adc9223bad64d570473",
  "/js/finance/candidates.js?release=20261219-aeris-hotfix-66-r2": "b2d10af7eed5343a5f15facbe87cd969630bca281de1cc40f086718456e38f3a",
  "/js/finance/disclosure.js?release=20261219-aeris-hotfix-66-r2": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261219-aeris-hotfix-66-r2": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261219-aeris-hotfix-66-r2": "7bed313a887d08cab06257c51ac41dfe936aa19a51099adc420ad18a731fb0e5",
  "/js/transfer/updates.js?release=20261219-aeris-hotfix-66-r2": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261219-aeris-hotfix-66-r2": "13a3f9e6efb8a82bccbe703313b890e57d4f8e9eb993df9f9973fcea7294b220",
  "/js/language/history.js?release=20261219-aeris-hotfix-66-r2": "2f54c44d95c4a6686676a3dbd8dccaf1cf700c672996d8bb74b87b2bc8e7046b",
  "/js/language/pdf.js?release=20261219-aeris-hotfix-66-r2": "4655f92cef8019dbb9503418bc0969999161d6dceb142c9005d38057da222447",
  "/js/language/mastery.js?release=20261219-aeris-hotfix-66-r2": "b5de3652d04f196386fc8828e21c5d8954d311cb723a80fdc8e210d293c681cf",
  "/js/language/mastery-state.js?release=20261219-aeris-hotfix-66-r2": "d018c25078cf798b8f555b40a69c78dd5dbc3e02a49211fd3f6bea9e610c2ece",
  "/js/language/mastery-journal.js?release=20261219-aeris-hotfix-66-r2": "39a2f1416d2a95367b180f47c15967bc010d89275c96bdcc26f9c19665671a1d",
  "/js/language/quiz.js?release=20261219-aeris-hotfix-66-r2": "119c6a8070a451d8214dee90a7c66939730b9da621223f7987f2e6207a74ff61",
  "/js/language/speech.js?release=20261219-aeris-hotfix-66-r2": "3c7d21dfadc44bcd362b552114b01ab75e382bc157f683e2009ceb6016cb2fa3",
  "/js/language/speech-rate.js?release=20261219-aeris-hotfix-66-r2": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261219-aeris-hotfix-66-r2": "e21898afdab9ee803276ecb29cf6efaeef851d00be8915d91f7e96d11906a987",
  "/js/language/wrong-book.js?release=20261219-aeris-hotfix-66-r2": "a7bb4f9a579e026c740bcce50ee9c8b52052b5d43ef7897442d3f0138c6c52aa",
  "/js/membership/account.js?release=20261219-aeris-hotfix-66-r2": "00ea097a34f6aa95e03890ef4e3661c77b00f05cc75853dfa7a861c86596cf4d",
  "/js/membership/plans.js?release=20261219-aeris-hotfix-66-r2": "c63bb421acbcad9c48a6d4040520a609a660c32be2278e6bd3f5a11164b81f34",
  "/js/membership/recharge.js?release=20261219-aeris-hotfix-66-r2": "013805093344e927ab158923edab869ba5ad6c0fbb5f0b49df8b198e1b812d97",
  "/js/admin/formatters.js?release=20261219-aeris-hotfix-66-r2": "2ca4bb775a33c34d5aa99009a3fcbc8d33c7e3458f5d862dced7727bd00ddda7",
  "/tools.js?release=20261219-aeris-hotfix-66-r2": "2e3d88d3e0be7876f8a03d92f844138d81e354345acc6f9cca9cbcacda7128c3",
  "/js/tools/catalog.js?release=20261219-aeris-hotfix-66-r2": "c3fe68d790535ad1b04b9e476f7a97e9ecacc30783a153d413eb779f713eb922",
  "/js/tools/file.js?release=20261219-aeris-hotfix-66-r2": "105cebcf22c1e2b0e63d335f0dba1f20ea71ef02b42d83fca7dba21dd17d44e9",
  "/js/tools/image.js?release=20261219-aeris-hotfix-66-r2": "047218009aa2c6b3d28b2514a7631dcd87bebc3939a207926450152ff45f30f5",
  "/js/tools/random.js?release=20261219-aeris-hotfix-66-r2": "e2e0e93c2d2756d83f1db055ff2f5abc5eebe5b1133a2fa463f9a07a93f68887",
  "/js/tools/runner.js?release=20261219-aeris-hotfix-66-r2": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261219-aeris-hotfix-66-r2": "82347b55254c0ea8db519d1661fd4986453d7841d3db5e59d53d320b7a95bfd9",
  "/js/tools/text.js?release=20261219-aeris-hotfix-66-r2": "0006e610d486aa388aa8962f6b8c0d0f1c31023458d3b30e018afcfe5054c6ac",
  "/workflows.js?release=20261219-aeris-hotfix-66-r2": "136f4666553eaf8be51e0277bed4a419ec144a025e5fa8aaa511eb5b852d5ddb",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261219-aeris-hotfix-66-r2": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261219-aeris-hotfix-66-r2": "3696011e92ed5ccefe5f202859d557820bf726953ab3b57c3202d8a5b6aeae49",
  "/js/core/feature-console.js?release=20261219-aeris-hotfix-66-r2": "722f3bf5b68cd1febe9d5ac58bd14894878f8c023c2589086b124669914ceb4f",
  "/js/core/startup.js?release=20261219-aeris-hotfix-66-r2": "d023ecaa4d71e90e6a6fcd30d68ff18f8363221b4b89d4f81157d982fc20abb0",
  "/js/core/home-widget-layout.js?release=20261219-aeris-hotfix-66-r2": "a0e3986cdfd73a1ab85b8e37cc3f0914683d4539d794cd49b9e70db81021243e",
  "/js/core/home-widgets.js?release=20261219-aeris-hotfix-66-r2": "aafef4cb8ba5e0db5ca2945606f0aa0b221f62d0f78dc730f9545133ad79837d",
  "/js/core/home-widget-data.js?release=20261219-aeris-hotfix-66-r2": "5dcaeeb91c06038c5556c7662639455fa07d17766ce572804ffbd9748563fdc2",
  "/js/transfer/upload-part.js?release=20261219-aeris-hotfix-66-r2": "2c34060884983b42d68bf5754c130b37a846d75413e16feeed750ceda1e43da6",
  "/js/core/lazy-controller.js?release=20261219-aeris-hotfix-66-r2": "05e1e819793b8230383baf3e10cc21ea3a777f94845389f411500fbfdf1695fd",
  "/js/core/parked-rows.js?release=20261219-aeris-hotfix-66-r2": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261219-aeris-hotfix-66-r2": "c068da40530fb7a52a2fef65ad24de6adf779689bf12a52c02801af95ff27548",
  "/js/finance/format.js?release=20261219-aeris-hotfix-66-r2": "0be09e1b17506c29780368ed20623e8cbe65ad538d15987d1e88a0b9a3485c56",
  "/js/tools/digest-worker.js?release=20261219-aeris-hotfix-66-r2": "9131e68625f6f2901c199b6bd14462cbe24de14c2aebfe71df43b69d1103cc9f",
  "/js/language/wrong-review.js?release=20261219-aeris-hotfix-66-r2": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-hotfix-66-r2": "4be64b43603a5e138723bec4ff7eba94ab3e912344909885f7eae5f70e497873",
  "/js/finance/money.js?release=20261219-aeris-hotfix-66-r2": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261219-aeris-hotfix-66-r2": "83dd4dc93d883532db06a80278503994feebd878940e025f8e81b0c29a44a1bf",
  "/js/account/policy-page.js?release=20261219-aeris-hotfix-66-r2": "a7471aa09cdfab3cd580a28326a97701ab1dc0d86a8c0683ac97970b7b092e7d",
  "/js/account/policy-version.js?release=20261219-aeris-hotfix-66-r2": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261219-aeris-hotfix-66-r2": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261219-aeris-hotfix-66-r2": "362895a2044e6ca4a615acc7a9a28de9d33ad69abbc82cdefff856431bbea32c",
  "/js/core/home-preferences.js?release=20261219-aeris-hotfix-66-r2": "aeda2fff4c48271e5ecd62efb1515e38311142d87887f79f99306f14421a0edf",
  "/js/tools/room-store.js?release=20261219-aeris-hotfix-66-r2": "e9438fd411c5339832b5108849bf3e68ffb9f4684e91605b9a4f06953e4f9dcb",
  "/js/tools/room-client.js?release=20261219-aeris-hotfix-66-r2": "188cf3a58f4b3ddaeb03decbffd14c1357fdbb94e851ea21ecc8bcfb6706370d",
  "/js/tools/room-crypto.js?release=20261219-aeris-hotfix-66-r2": "fb5517b3fa475f1161be9c02b2adfbb69fc03e866b5d920e508df6cdc1f64ce4",
  "/js/tools/room-media.js?release=20261219-aeris-hotfix-66-r2": "149646e751a174da16120ff46e293d5192ac9ba722bf5b3626a7aee7650c6854",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-hotfix-66-r2": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261219-aeris-hotfix-66-r2": "b7c87619c8e1dfc0c67a2f578d9668ad4c2f914ea7315b7af7ef5e3e1248294e",
  "/js/language/study-plan.js?release=20261219-aeris-hotfix-66-r2": "3e85f3c21f431189893ddaf0ae1d8399a622b1956ad020041aa005596e7c7a56",
  "/js/language/study-planner-view.js?release=20261219-aeris-hotfix-66-r2": "84b2faa1984bcea46d483615d1c69c6f21e4f304485e5aba6f67058d9c5c7f12",
  "/js/tools/share-viewer.js?release=20261219-aeris-hotfix-66-r2": "48f7022dd71db422aff81268e532530940edc30363941cfae29d3876133b4b34",
  "/share-entry.js?release=20261219-aeris-hotfix-66-r2": "9ad772c4cf3fd3e4bdc5bdc68e7c9de2ff3dca8b4d027fbd55506dd1002b5d78",
  "/js/language/pk.js?release=20261219-aeris-hotfix-66-r2": "704a98a054746d8dcae2705f60f6092a83b7ce2fb8a7adbb8b240d4b5760b6ca",
  "/js/tools/workflow-rule.js?release=20261219-aeris-hotfix-66-r2": "0c45a9393b975c2d431d4a8b72f11848f87f871491a6c095466ef18c411b40f7",
  "/js/tools/workflow-automation.js?release=20261219-aeris-hotfix-66-r2": "ed41b3a0cf5f6a71a3fef5067e916182f6a11e14b6b7194ac570f96f86087337",
  "/js/account/event-copy.js?release=20261219-aeris-hotfix-66-r2": "18d08e1715eb02269680bfce8d49d5ba7fffa11c0dd12330b4c55dbae80f4eaa",
  "/js/tools/catalog-locales.js?release=20261219-aeris-hotfix-66-r2": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261219-aeris-hotfix-66-r2": "af35494211424b88b8ab5eba5ba4f56843ed89a8be1e1b001c34120e0d11e1d0",
  "/js/core/messages.js?release=20261219-aeris-hotfix-66-r2": "c9c97f45dba9e4377f68d5435757ee0a63afbc9ba1979c2970764f1adb11f25a",
  "/js/core/language-preference.js?release=20261219-aeris-hotfix-66-r2": "b1ddee962f274c04273218c955db608b18215985a45077d3dd9d226aa30f83f4",
  "/js/core/i18n.js?release=20261219-aeris-hotfix-66-r2": "e0cb5d560bd7978a608b4e0d2c859ad21e11e61aa91eabce65c5b4632de9d523",
  "/js/account/backup-envelope.js?release=20261219-aeris-hotfix-66-r2": "5b064eace3a318f96534b0241ef51803cdadee11235aee3dbfb7dbfca0fc491c",
  "/js/account/security-copy.js?release=20261219-aeris-hotfix-66-r2": "2c9c93ceb8ed5d26d3ce06e82c55998b13772b9c48a84f58b76ebede9aba7b91",
  "/js/account/site-messages.js?release=20261219-aeris-hotfix-66-r2": "ff32c729c1de184b235ef6b868ebeaee82d846ee7ecafc06e7191dccbc390917",
  "/js/admin/console.js?release=20261219-aeris-hotfix-66-r2": "e5879e9bfb12743b335efb6affd224923585b239e37543edf43d693d567f05b4",
  "/js/core/html.js?release=20261219-aeris-hotfix-66-r2": "2e58d0cc769cae7239a37731fe7bae080503b4fb7df170d97cf2704f46c60944",
  "/js/core/messages/features.js?release=20261219-aeris-hotfix-66-r2": "03dab6b1be79a11ca06ad7d363e796a05db4b09a32846843b3e022c2e69fce0f",
  "/js/core/messages/operations.js?release=20261219-aeris-hotfix-66-r2": "bdb5c97c63856ab7212318a70e6bb30ca4b4bfdad2de85ba3c5ad42a6398a93a",
  "/js/core/messages/services.js?release=20261219-aeris-hotfix-66-r2": "5e0fce1b47c9bb2fc13e22113b3dc1708b85e81168cdf51aca1485ad7ff31025",
  "/js/core/messages/workspace.js?release=20261219-aeris-hotfix-66-r2": "71fdccb797e1bb6831a3e205321930e6f2dc100f54360c30341386119a42e52e",
  "/js/core/offline-recovery.js?release=20261219-aeris-hotfix-66-r2": "8d37def669913fa50e1634409f37e95242d16930659ed3702b300b2a052a1236",
  "/js/core/product-updates.js?release=20261219-aeris-hotfix-66-r2": "12ebd4a808ac02bc9846047e794cffdbce84581c99afae95f86aec60003dafcd",
  "/js/core/public-trial.js?release=20261219-aeris-hotfix-66-r2": "55e8e4c4e4cd4d75348e31f3ae4d96baf7617d546c5a945cd75d05a0a1296e63",
  "/js/finance/ledger-model.js?release=20261219-aeris-hotfix-66-r2": "e1fa93635dbc0e4bc825df9d75abaeaaea935b788208e16d4c559d1e5404e024",
  "/js/language/practice.js?release=20261219-aeris-hotfix-66-r2": "b1f48f64b45b0841d6d9c5a3e2ce2da66472465d9db11c79da91f3ac91e057c1",
  "/js/language/review.js?release=20261219-aeris-hotfix-66-r2": "08992b6e6ab667ddeb42d054efe498d77ab5584a819f2601054574d21dd3ce0a",
  "/js/language/session-storage.js?release=20261219-aeris-hotfix-66-r2": "05b70dddc9a61da4658dbbca465be3151af74f619c4668804731c4e4bad6b17b",
  "/js/language/study-dashboard.js?release=20261219-aeris-hotfix-66-r2": "8732bf62f21adb3a49c7a6957ff03cf33a2d0a45467e340af1ea06b31c04a0da",
  "/js/language/sync-controller.js?release=20261219-aeris-hotfix-66-r2": "d0d2bee9780a1c5e9f1cd8e0158ebdae678de817c544e15f0ef656eade2cbe52",
  "/js/membership/checkout.js?release=20261219-aeris-hotfix-66-r2": "fb2e84e3fe192e9c4b2bb957ef28aa96311dc01cfd4ad90a93e0c31f21599386",
  "/js/tools/file-image-view.js?release=20261219-aeris-hotfix-66-r2": "c9fb69ccd02dac2ff3b412127d94cf139aef3c038bc628ee6abc9700cd2e48d9",
  "/js/tools/random-view.js?release=20261219-aeris-hotfix-66-r2": "2d93b7c541ad120fd58fb033a8c9075a6ce1aa45ca6afb75741fa9b0e8593b8f",
  "/js/tools/text-view.js?release=20261219-aeris-hotfix-66-r2": "f69dee6fdc2dee3bcfb2b550705b33f312646bdd8d0e7c4ae3a3b2adb3d80145",
  "/js/tools/workflow-edges.js?release=20261219-aeris-hotfix-66-r2": "73ce3410cb61fb2ddc09f252eff3d346c798ecdf8279d1c83cc2df5c4e91b748",
  "/js/tools/workflow-io.js?release=20261219-aeris-hotfix-66-r2": "811188f24f3f38f4d2b4eecb0f23a1cc503e9ad58ff6b78ad2a94ce3f12d0d3c",
  "/js/tools/workflow-runner.js?release=20261219-aeris-hotfix-66-r2": "abe42a6a0b12d872a8568c5904db86f7981b109bbba13f655665d37ed594aa45",
  "/js/transfer/queue.js?release=20261219-aeris-hotfix-66-r2": "806ad0e094c879242b7b4be97f598c39d5021e516e8b2b9712c8f5e8da96c5ca",
  "/js/core/entry-guard.js?release=20261219-aeris-hotfix-66-r2": "c7b18569fbbbd0ef79ce1fc90671ff36eadc0c82daf6a8c24b6c78935a26fc17",
  "/assets/knowledge.css?release=20261219-aeris-hotfix-66-r2": "7215540826736af0699450ebde1641a5a97c9c24a6e4b4046afc60bbe7a58ec7",
  "/assets/curriculum.css?release=20261219-aeris-hotfix-66-r2": "e6bcab389fbaaf72e23a2ecbe04f3a0ea96aa6369e3d0c719e43eae4184c98c4",
  "/assets/profile.css?release=20261219-aeris-hotfix-66-r2": "832612419e4af339c82b60637f2c9db88fefdd3e36ba762f00c3a951ed122740",
  "/js/core/status-capsule.js?release=20261219-aeris-hotfix-66-r2": "e11ac0ca71c389f132d0a40528f362d790e3c64263f2d15a9dcbeb862f4b83fd"
});
const PUBLICATION_HASH = "40f7a67747916282c5b6c2f1093534cdaddca63563f1e41d90ad452f9e0103cc";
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
