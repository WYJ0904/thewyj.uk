const CACHE = "wyj-shell-20261219-aeris-task60-shared-r2-es-modules";
const RELEASE = "20261219-aeris-task60-shared-r2";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261219-aeris-task60-shared-r2",
  "/product-ui.css?release=20261219-aeris-task60-shared-r2",
  "/design-system.css?release=20261219-aeris-task60-shared-r2",
  "/public-experience.css?release=20261219-aeris-task60-shared-r2",
  "/workspace-experience.css?release=20261219-aeris-task60-shared-r2",
  "/spatial-experience.css?release=20261219-aeris-task60-shared-r2",
  "/changelog.js?release=20261219-aeris-task60-shared-r2",
  "/learning-sync.js?release=20261219-aeris-task60-shared-r2",
  "/app.js?release=20261219-aeris-task60-shared-r2",
  "/js/core/api.js?release=20261219-aeris-task60-shared-r2",
  "/js/core/changelog.js?release=20261219-aeris-task60-shared-r2",
  "/js/core/capabilities.js?release=20261219-aeris-task60-shared-r2",
  "/js/core/config.js?release=20261219-aeris-task60-shared-r2",
  "/js/core/router.js?release=20261219-aeris-task60-shared-r2",
  "/js/core/session.js?release=20261219-aeris-task60-shared-r2",
  "/js/core/storage.js?release=20261219-aeris-task60-shared-r2",
  "/js/core/ui.js?release=20261219-aeris-task60-shared-r2",
  "/js/core/design-system.js?release=20261219-aeris-task60-shared-r2",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task60-shared-r2",
  "/js/core/download.js?release=20261219-aeris-task60-shared-r2",
  "/js/core/perf.js?release=20261219-aeris-task60-shared-r2",
  "/js/core/motion.js?release=20261219-aeris-task60-shared-r2",
  "/js/core/keyed-list.js?release=20261219-aeris-task60-shared-r2",
  "/js/core/public-experience.js?release=20261219-aeris-task60-shared-r2",
  "/favicon.ico?release=20261219-aeris-task60-shared-r2",
  "/assets/brand/favicon-32.png?release=20261219-aeris-task60-shared-r2",
  "/assets/brand/apple-touch-icon.png?release=20261219-aeris-task60-shared-r2",
  "/assets/brand/aeris-maskable-512.png?release=20261219-aeris-task60-shared-r2",
  "/assets/brand/aeris-lockup.png?release=20261219-aeris-task60-shared-r2",
  "/icon-192.png?release=20261219-aeris-task60-shared-r2",
  "/icon-512.png?release=20261219-aeris-task60-shared-r2",
  "/js/finance/app.js?release=20261219-aeris-task60-shared-r2",
  "/js/finance/candidates.js?release=20261219-aeris-task60-shared-r2",
  "/js/finance/disclosure.js?release=20261219-aeris-task60-shared-r2",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task60-shared-r2",
  "/js/transfer/app.js?release=20261219-aeris-task60-shared-r2",
  "/js/transfer/updates.js?release=20261219-aeris-task60-shared-r2",
  "/js/language/achievements.js?release=20261219-aeris-task60-shared-r2",
  "/js/language/history.js?release=20261219-aeris-task60-shared-r2",
  "/js/language/pdf.js?release=20261219-aeris-task60-shared-r2",
  "/js/language/mastery.js?release=20261219-aeris-task60-shared-r2",
  "/js/language/mastery-state.js?release=20261219-aeris-task60-shared-r2",
  "/js/language/mastery-journal.js?release=20261219-aeris-task60-shared-r2",
  "/js/language/quiz.js?release=20261219-aeris-task60-shared-r2",
  "/js/language/speech.js?release=20261219-aeris-task60-shared-r2",
  "/js/language/speech-rate.js?release=20261219-aeris-task60-shared-r2",
  "/js/language/sync-adapter.js?release=20261219-aeris-task60-shared-r2",
  "/js/language/wrong-book.js?release=20261219-aeris-task60-shared-r2",
  "/js/membership/account.js?release=20261219-aeris-task60-shared-r2",
  "/js/membership/plans.js?release=20261219-aeris-task60-shared-r2",
  "/js/membership/recharge.js?release=20261219-aeris-task60-shared-r2",
  "/js/admin/formatters.js?release=20261219-aeris-task60-shared-r2",
  "/tools.js?release=20261219-aeris-task60-shared-r2",
  "/js/tools/catalog.js?release=20261219-aeris-task60-shared-r2",
  "/js/tools/file.js?release=20261219-aeris-task60-shared-r2",
  "/js/tools/image.js?release=20261219-aeris-task60-shared-r2",
  "/js/tools/random.js?release=20261219-aeris-task60-shared-r2",
  "/js/tools/runner.js?release=20261219-aeris-task60-shared-r2",
  "/js/tools/temporary.js?release=20261219-aeris-task60-shared-r2",
  "/js/tools/text.js?release=20261219-aeris-task60-shared-r2",
  "/workflows.js?release=20261219-aeris-task60-shared-r2",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261219-aeris-task60-shared-r2",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261219-aeris-task60-shared-r2", "/js/core/feature-console.js?release=20261219-aeris-task60-shared-r2");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261219-aeris-task60-shared-r2");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261219-aeris-task60-shared-r2");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261219-aeris-task60-shared-r2", "/js/core/home-widget-data.js?release=20261219-aeris-task60-shared-r2");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261219-aeris-task60-shared-r2");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261219-aeris-task60-shared-r2", "/js/core/parked-rows.js?release=20261219-aeris-task60-shared-r2", "/js/core/dashboard.js?release=20261219-aeris-task60-shared-r2", "/js/finance/format.js?release=20261219-aeris-task60-shared-r2", "/js/tools/digest-worker.js?release=20261219-aeris-task60-shared-r2");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261219-aeris-task60-shared-r2",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task60-shared-r2",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261219-aeris-task60-shared-r2"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261219-aeris-task60-shared-r2", "/js/account/policy-page.js?release=20261219-aeris-task60-shared-r2", "/js/account/policy-version.js?release=20261219-aeris-task60-shared-r2", "/js/account/password-policy.js?release=20261219-aeris-task60-shared-r2", "/js/account/password-fields.js?release=20261219-aeris-task60-shared-r2"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261219-aeris-task60-shared-r2", "/js/core/home-floating.js?release=20261219-aeris-task60-shared-r2"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261219-aeris-task60-shared-r2",
  "/js/tools/room-client.js?release=20261219-aeris-task60-shared-r2",
  "/js/tools/room-crypto.js?release=20261219-aeris-task60-shared-r2",
  "/js/tools/room-media.js?release=20261219-aeris-task60-shared-r2",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task60-shared-r2",
  "/js/tools/room.js?release=20261219-aeris-task60-shared-r2",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261219-aeris-task60-shared-r2",
  "/js/language/study-planner-view.js?release=20261219-aeris-task60-shared-r2",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261219-aeris-task60-shared-r2",
  "/share-entry.js?release=20261219-aeris-task60-shared-r2",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261219-aeris-task60-shared-r2"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261219-aeris-task60-shared-r2",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task60-shared-r2",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261219-aeris-task60-shared-r2",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task60-shared-r2",
  "/js/core/locale.js?release=20261219-aeris-task60-shared-r2",
  "/js/core/messages.js?release=20261219-aeris-task60-shared-r2",
  "/js/core/language-preference.js?release=20261219-aeris-task60-shared-r2",
  "/js/core/i18n.js?release=20261219-aeris-task60-shared-r2",
];
const TASK54_SHELL = [
  "/js/account/backup-envelope.js?release=20261219-aeris-task60-shared-r2",
  "/js/account/security-copy.js?release=20261219-aeris-task60-shared-r2",
  "/js/account/site-messages.js?release=20261219-aeris-task60-shared-r2",
  "/js/admin/console.js?release=20261219-aeris-task60-shared-r2",
  "/js/core/html.js?release=20261219-aeris-task60-shared-r2",
  "/js/core/messages/features.js?release=20261219-aeris-task60-shared-r2",
  "/js/core/messages/operations.js?release=20261219-aeris-task60-shared-r2",
  "/js/core/messages/services.js?release=20261219-aeris-task60-shared-r2",
  "/js/core/messages/workspace.js?release=20261219-aeris-task60-shared-r2",
  "/js/core/offline-recovery.js?release=20261219-aeris-task60-shared-r2",
  "/js/core/product-updates.js?release=20261219-aeris-task60-shared-r2",
  "/js/core/public-trial.js?release=20261219-aeris-task60-shared-r2",
  "/js/finance/ledger-model.js?release=20261219-aeris-task60-shared-r2",
  "/js/language/practice.js?release=20261219-aeris-task60-shared-r2",
  "/js/language/review.js?release=20261219-aeris-task60-shared-r2",
  "/js/language/session-storage.js?release=20261219-aeris-task60-shared-r2",
  "/js/language/study-dashboard.js?release=20261219-aeris-task60-shared-r2",
  "/js/language/sync-controller.js?release=20261219-aeris-task60-shared-r2",
  "/js/membership/checkout.js?release=20261219-aeris-task60-shared-r2",
  "/js/tools/file-image-view.js?release=20261219-aeris-task60-shared-r2",
  "/js/tools/random-view.js?release=20261219-aeris-task60-shared-r2",
  "/js/tools/text-view.js?release=20261219-aeris-task60-shared-r2",
  "/js/tools/workflow-edges.js?release=20261219-aeris-task60-shared-r2",
  "/js/tools/workflow-io.js?release=20261219-aeris-task60-shared-r2",
  "/js/tools/workflow-runner.js?release=20261219-aeris-task60-shared-r2",
  "/js/transfer/queue.js?release=20261219-aeris-task60-shared-r2",
];
const TASK57_SHELL = [
  "/js/core/entry-guard.js?release=20261219-aeris-task60-shared-r2",
  "/assets/knowledge.css?release=20261219-aeris-task60-shared-r2",
  "/assets/curriculum.css?release=20261219-aeris-task60-shared-r2",
  "/assets/profile.css?release=20261219-aeris-task60-shared-r2",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL, ...TASK54_SHELL, ...TASK57_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "5390feac7be6e7cc5625abe9140a5f777d41131c3b9644cc0206e583991dc940",
  "/index.html": "5390feac7be6e7cc5625abe9140a5f777d41131c3b9644cc0206e583991dc940",
  "/styles.css?release=20261219-aeris-task60-shared-r2": "cb4dad7abefb9fbf6af98fd4777b810d191c4bb34cea4fda0b5e8378838e217e",
  "/product-ui.css?release=20261219-aeris-task60-shared-r2": "f0f79ff3c9d7bbb92d9bc6fc81969f1080e4a73b5c9e9ec4dd87bf0eec45b18e",
  "/design-system.css?release=20261219-aeris-task60-shared-r2": "a9fd3c982b960bcd1d3f773237e45c4a240ead20abf3375e2449c7c73cac6822",
  "/public-experience.css?release=20261219-aeris-task60-shared-r2": "2535d483b0be92884dd4b8f590d5a6f3edc0b2796da24337b123c64be595b77c",
  "/workspace-experience.css?release=20261219-aeris-task60-shared-r2": "d4b8991857ec03941b2939934891f00ae5127541e29fd6e45553f3006e043f71",
  "/spatial-experience.css?release=20261219-aeris-task60-shared-r2": "d1330985fa4bbdeff6a7b87983276317a9426438755f75b7beb2e89aafe062fe",
  "/changelog.js?release=20261219-aeris-task60-shared-r2": "e998d5b76eb8607b80846a7cd7675179d25cf58798a08766818c4b7aa8f6a1bf",
  "/learning-sync.js?release=20261219-aeris-task60-shared-r2": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261219-aeris-task60-shared-r2": "10a69081b4d43528c00960e505c12dc707d05fb1488860404aaf32921adf45da",
  "/js/core/api.js?release=20261219-aeris-task60-shared-r2": "27002f8d94b6a625ca2857352f1b50a4bf7da9b8ca06d550b48d66fde4aab0c1",
  "/js/core/changelog.js?release=20261219-aeris-task60-shared-r2": "1ade53dda38fbc2f411162ea2443d40eb009da6562abc82d59507e95133d731d",
  "/js/core/capabilities.js?release=20261219-aeris-task60-shared-r2": "62e0d8b69b62d570aebbaaecab68b9418b4f74c5b7272232e322520a7b01db6a",
  "/js/core/config.js?release=20261219-aeris-task60-shared-r2": "b7813075d4bbf35f5ac1c8e1837feb4a6b4a10488794e8bed510b0712db479ee",
  "/js/core/router.js?release=20261219-aeris-task60-shared-r2": "706e76374c3253686669233aba056caf3052bd44a37f0250e67ae87e3f968bbb",
  "/js/core/session.js?release=20261219-aeris-task60-shared-r2": "47e45da225409ab95fa7ade125737952656f7425e05b897899b2bd303a28d938",
  "/js/core/storage.js?release=20261219-aeris-task60-shared-r2": "97ad56f40e21f901fa0b7d7c471189c25a0c9507e006d584f80495277dc66fc7",
  "/js/core/ui.js?release=20261219-aeris-task60-shared-r2": "aecb5aede41ceed5e6d7c283d404555162e7f427a204512859ec17c0065cbf94",
  "/js/core/design-system.js?release=20261219-aeris-task60-shared-r2": "0200f2de17c5b7a76c2ab328ad45303329604fc5eaa1c85aa1fdd72f3269a942",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task60-shared-r2": "6c38f49988f6d39ad0241fc969f3a0480437c3e9a778d21ebb95074e51699a20",
  "/js/core/download.js?release=20261219-aeris-task60-shared-r2": "80650c242908cb35838be8faa37db977f48b47050bfa281e6d10b4cbee0bd1bc",
  "/js/core/perf.js?release=20261219-aeris-task60-shared-r2": "93a78225c406894c661b8f7499bdafeb20ff05999bf4d53f91ebb4934fbe28ab",
  "/js/core/motion.js?release=20261219-aeris-task60-shared-r2": "3cf65707954a104932d91b711278bf3ef4d6f96ddf313edce24bd8b37b71526c",
  "/js/core/keyed-list.js?release=20261219-aeris-task60-shared-r2": "4a758cbe6c1af05c6108687f8dc626a05062ead91e3ac33faeae6f3f297de48b",
  "/js/core/public-experience.js?release=20261219-aeris-task60-shared-r2": "295e4e49a6af1c50ff16f25694b370c27594e3f3c95a6f7c7b1a709e4406189f",
  "/js/finance/app.js?release=20261219-aeris-task60-shared-r2": "ac15678c821298629303b61de51a21ce42d4a3e5437537e229c3a5d5f35bd889",
  "/js/finance/candidates.js?release=20261219-aeris-task60-shared-r2": "36c3a4e28314fea2bcf6a099a0228a7e0b38eee52ade3df1b3eb9db38f1756db",
  "/js/finance/disclosure.js?release=20261219-aeris-task60-shared-r2": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task60-shared-r2": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261219-aeris-task60-shared-r2": "b4dce7cf332785b1a74339c0a48078d900fd879a8cb8d8b75edbc5119354089d",
  "/js/transfer/updates.js?release=20261219-aeris-task60-shared-r2": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261219-aeris-task60-shared-r2": "e7c1feb3e5dbb3563f9d68a6e7508799336d8674d34d0a12563055b18a8f99b0",
  "/js/language/history.js?release=20261219-aeris-task60-shared-r2": "eb7d592af3cb44ac40387b7fd51fc3df0b95acc4ad7d9fd8c24046d41683fbd9",
  "/js/language/pdf.js?release=20261219-aeris-task60-shared-r2": "1d5bf4e9de7cdb12af754a11a862bd135e05fe6597177c536df629db50ea4602",
  "/js/language/mastery.js?release=20261219-aeris-task60-shared-r2": "d1a5adf8feb3f6e7e16d0c70d4fd6d5c1b738d29e71a3f8281d85b13118953ab",
  "/js/language/mastery-state.js?release=20261219-aeris-task60-shared-r2": "9e27c8317b555d9ffe021762579da017f7532ba80512ea219b8d1cd29977472f",
  "/js/language/mastery-journal.js?release=20261219-aeris-task60-shared-r2": "4ea0ce49d893c9da5e14489621af53eb36bdd9acbd1b4a10496ea091151f1421",
  "/js/language/quiz.js?release=20261219-aeris-task60-shared-r2": "a9ce8ea37774455b44e38da7efcfe75d1e60211af5724ae18245000b3a8c6a7d",
  "/js/language/speech.js?release=20261219-aeris-task60-shared-r2": "3164e7ee6b7417084e8ea73d21e1a05fd15817d329f7c9785b5e398979769163",
  "/js/language/speech-rate.js?release=20261219-aeris-task60-shared-r2": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261219-aeris-task60-shared-r2": "293406b1b031bb14ea8614d30016636a3feb002c153c47fff5b5c8b2cb96a976",
  "/js/language/wrong-book.js?release=20261219-aeris-task60-shared-r2": "7ffafb233dd0a46737d8d56352f57f72bce4ec019a1f8ad51b9b9441328e96ba",
  "/js/membership/account.js?release=20261219-aeris-task60-shared-r2": "5f4cd6d0dcdd9877bd439001b87014af499894a164c7c0dcc496047e93467d8f",
  "/js/membership/plans.js?release=20261219-aeris-task60-shared-r2": "9f4a02376cf6dab8c60b56d9f72cf3b3f46894f88fcb898b13cd4167067ff6e6",
  "/js/membership/recharge.js?release=20261219-aeris-task60-shared-r2": "ce499829112d0c846c95f59abef3d7229296ed20b68dbb88bfa8aff4f5605de1",
  "/js/admin/formatters.js?release=20261219-aeris-task60-shared-r2": "e81f6a41ade381de7c0189786c304b5acf8bb5f5f92e15134599e13f8a0ff641",
  "/tools.js?release=20261219-aeris-task60-shared-r2": "c8653ed89ec4cffb56cfcf170a970b1fc937ab6db61f3d029ad9bab83ea45366",
  "/js/tools/catalog.js?release=20261219-aeris-task60-shared-r2": "1fa30adb47d74a3fc06b65e8f88de728c41a79a42441479bdd462097542db5a5",
  "/js/tools/file.js?release=20261219-aeris-task60-shared-r2": "3031514adc92c531744652fc05c74b56c8cf74d47d81f4573719eb5964ee0595",
  "/js/tools/image.js?release=20261219-aeris-task60-shared-r2": "a25e1f30dc04934ef593d5d51ef43c51595e020846be5832b76ebc988973e682",
  "/js/tools/random.js?release=20261219-aeris-task60-shared-r2": "25068502386a6580233a35ca0b6d3b3f99e502a56feac1d93758e3ed9e53afc2",
  "/js/tools/runner.js?release=20261219-aeris-task60-shared-r2": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261219-aeris-task60-shared-r2": "00d85864aaad90e36ecf611b41477bf9efe1b0e3155ca9acd30311cae560cff3",
  "/js/tools/text.js?release=20261219-aeris-task60-shared-r2": "fb8bc938411d4a74de559b2dd57efa998ea6dd75dda9657655a90cba7ec3068e",
  "/workflows.js?release=20261219-aeris-task60-shared-r2": "67f181dbf7cdf949ec30ef650d291c2dad6d72b2b73f6de89cb9e93992f5fcb9",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261219-aeris-task60-shared-r2": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261219-aeris-task60-shared-r2": "084dda9c4115577bac338c556f9467eeb4bd2f0445e5b824c13fb654897a60b5",
  "/js/core/feature-console.js?release=20261219-aeris-task60-shared-r2": "9bd2d69ac00c82b938f949774b967707b0d9696ecf3bcb231cb123e7f14ef2fc",
  "/js/core/startup.js?release=20261219-aeris-task60-shared-r2": "c471a5193aae89a823b908c72145336eadbb9691145ae90dc0b644bce25a104c",
  "/js/core/home-widget-layout.js?release=20261219-aeris-task60-shared-r2": "be69e234f1f56c695ca797a244d80d958f779cd29e0982f5d8d225d70b6034c3",
  "/js/core/home-widgets.js?release=20261219-aeris-task60-shared-r2": "df11415387cd3493d7f816fa0a73bc15e02941448065de967604e8c2e6a83d24",
  "/js/core/home-widget-data.js?release=20261219-aeris-task60-shared-r2": "bab01a8d64b84b0c21817c803adff32959cfd2e55ed4d882bc25198c32a7b178",
  "/js/transfer/upload-part.js?release=20261219-aeris-task60-shared-r2": "bb42021883c1651173b62a874dd6bdd59fe0ec5c49270d2fd864290308554633",
  "/js/core/lazy-controller.js?release=20261219-aeris-task60-shared-r2": "05e1e819793b8230383baf3e10cc21ea3a777f94845389f411500fbfdf1695fd",
  "/js/core/parked-rows.js?release=20261219-aeris-task60-shared-r2": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261219-aeris-task60-shared-r2": "847942944a27fa19adb98f89a0fc06149b00be52b4141d0e396e94e38c92d832",
  "/js/finance/format.js?release=20261219-aeris-task60-shared-r2": "5e1433129901c08e4416b25bbc2f39b6e53fd58be5cd372ac9bdbe251d106abc",
  "/js/tools/digest-worker.js?release=20261219-aeris-task60-shared-r2": "15c3d7c7a00322eefe8991ff6c2c9444bb09d3feb579e4bc490d225d7a3e8d8d",
  "/js/language/wrong-review.js?release=20261219-aeris-task60-shared-r2": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task60-shared-r2": "91aa32976583c845d8dc05fd3d0ca8b1f3e92143140f6bea2a0cbe3387eb39a1",
  "/js/finance/money.js?release=20261219-aeris-task60-shared-r2": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261219-aeris-task60-shared-r2": "271a32fa1e3a15e86ded2b4a53c6751c68b5a350fe016d8db28fbaec8a2eb283",
  "/js/account/policy-page.js?release=20261219-aeris-task60-shared-r2": "49621444aa2a58b2884673de9fad3c3ac2f3b48aa945a884e66965ad60bcf2d7",
  "/js/account/policy-version.js?release=20261219-aeris-task60-shared-r2": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261219-aeris-task60-shared-r2": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261219-aeris-task60-shared-r2": "8a9ed088d30ddffceac0cbb77bb6e12ead6003c9bf11e14a4522c06de3efee4b",
  "/js/core/home-preferences.js?release=20261219-aeris-task60-shared-r2": "d8173e3f0dfbe7a0c7aa79cb38bc12a2100a425c7628a0481c1b99e1766b708e",
  "/js/core/home-floating.js?release=20261219-aeris-task60-shared-r2": "0643871fa9da07fd42bb3f56a01ef1225c22687c240151f3ea2cfa56a8553506",
  "/js/tools/room-store.js?release=20261219-aeris-task60-shared-r2": "f9bd45f20553336d0f83741a3f3efb20198d042c238d0645ee19a14e57bfeb11",
  "/js/tools/room-client.js?release=20261219-aeris-task60-shared-r2": "a193effc3e85f567c345a863933b2b149184ba80192404e43988b276334a606c",
  "/js/tools/room-crypto.js?release=20261219-aeris-task60-shared-r2": "a08ebc34ee8f36d68ab07e72144427d4183e29f5594de86100bc6168e4837bf5",
  "/js/tools/room-media.js?release=20261219-aeris-task60-shared-r2": "1cc1db75a11df4acf5ab618d51bbf30210c876665be060c5230bd66c037106d4",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task60-shared-r2": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261219-aeris-task60-shared-r2": "f39833f039c6caa0daf1acf92844b0942eb1153d8ffa72b508c383678f87ee01",
  "/js/language/study-plan.js?release=20261219-aeris-task60-shared-r2": "2d3588702a8d6ee42e360778998cba984074fe8a081ca73be39fda2c6bbc4116",
  "/js/language/study-planner-view.js?release=20261219-aeris-task60-shared-r2": "1cbc788b536783238b04850afc42f7163e821f1f018b4ea10db5df4d5475d2aa",
  "/js/tools/share-viewer.js?release=20261219-aeris-task60-shared-r2": "8cd8a8bc7f464af6c33860b48d99c4fced166d2f9a3a84e6fe8729f4088505c8",
  "/share-entry.js?release=20261219-aeris-task60-shared-r2": "eb9e09b963740727669e83ae49ab8418d2353d4aa40a8b73f313e0d9fe93aa51",
  "/js/language/pk.js?release=20261219-aeris-task60-shared-r2": "830fcf12da158c76cf5a4766b8fa50d1828be333de1e589dfa9438862b269e53",
  "/js/tools/workflow-rule.js?release=20261219-aeris-task60-shared-r2": "d79872d7f2cc513ceae9fd3c1c670ee806b7941ab5fcbe879f71fea7918756eb",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task60-shared-r2": "9d772e653e45e08520dcead2039ba4b9a5d126bed18436297c1be344ed20f2bc",
  "/js/account/event-copy.js?release=20261219-aeris-task60-shared-r2": "1cad8b78a62e5769a91b4d88d816460bb39caec0c175db60d8b099d99f165e06",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task60-shared-r2": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261219-aeris-task60-shared-r2": "04acf6668035557d9071b6392af6f46ee1760d3e2d72aeb72744ffc00c868ab3",
  "/js/core/messages.js?release=20261219-aeris-task60-shared-r2": "0682588b67a62584f61c140bd1b1b74222ff06d6247c4e8a2f7e614fa361efae",
  "/js/core/language-preference.js?release=20261219-aeris-task60-shared-r2": "3fb0f247633333a2dec6113fa4cabc1f7086b33826560577cf363a375d00b7f2",
  "/js/core/i18n.js?release=20261219-aeris-task60-shared-r2": "63a765839878d2c02461ca4bb2791c60d6164d0ee6e26e6af4f06a647089b3b9",
  "/js/account/backup-envelope.js?release=20261219-aeris-task60-shared-r2": "134eaf541bb1413f11b7c595ee8d68f1958273ea5fff39cca90d4c8a2cd5fce9",
  "/js/account/security-copy.js?release=20261219-aeris-task60-shared-r2": "738373a33c066da266cdcae21381b0f733ad98df7ae29488ab38cf1eb0becf63",
  "/js/account/site-messages.js?release=20261219-aeris-task60-shared-r2": "3c3194be7d374dbf9bc2777aa88c2fc7c06b1c4479b651a63e6da8c2b7947dd8",
  "/js/admin/console.js?release=20261219-aeris-task60-shared-r2": "5771f59102fd04b049fdb2db632544a7fd459742667ed8d7712de8df4fa40ad9",
  "/js/core/html.js?release=20261219-aeris-task60-shared-r2": "2e58d0cc769cae7239a37731fe7bae080503b4fb7df170d97cf2704f46c60944",
  "/js/core/messages/features.js?release=20261219-aeris-task60-shared-r2": "809fbd110a91f55c7fe8be23eb02fca1ed63636b715141202d5f37c89c56d619",
  "/js/core/messages/operations.js?release=20261219-aeris-task60-shared-r2": "bc288856ca026909514553476d07c364eed08069662d575aa03b0308426694b6",
  "/js/core/messages/services.js?release=20261219-aeris-task60-shared-r2": "5e0fce1b47c9bb2fc13e22113b3dc1708b85e81168cdf51aca1485ad7ff31025",
  "/js/core/messages/workspace.js?release=20261219-aeris-task60-shared-r2": "e0f7ae85a9a984f506a5b85eee0c6ed96de0eb3d45f5b281aa2a62697c0da597",
  "/js/core/offline-recovery.js?release=20261219-aeris-task60-shared-r2": "7cea89f438d19f700298e1e0d4304451d19b10bede24ea01a808e6b5b8745f7a",
  "/js/core/product-updates.js?release=20261219-aeris-task60-shared-r2": "45c8018b01809d5bab27d98c59cfcd6a15479de16b9cce49b3864f4b7f0f2c75",
  "/js/core/public-trial.js?release=20261219-aeris-task60-shared-r2": "dd9bcee25ec986b8aa09bc278b3391ffb389f6dc43d4c88dae99052daa541b8e",
  "/js/finance/ledger-model.js?release=20261219-aeris-task60-shared-r2": "7f6c7c088ab1064330b178f655dd349e5263a960dadf7be40ee669b8e136f492",
  "/js/language/practice.js?release=20261219-aeris-task60-shared-r2": "04753768dbfd2febcc00853eeddd35e6db4fceda1156fb7960b85865f8a9397b",
  "/js/language/review.js?release=20261219-aeris-task60-shared-r2": "4ef3aa77b7151e13f25d8c4af7cbe863e2d97b362a70ce609da4975b0fb98acc",
  "/js/language/session-storage.js?release=20261219-aeris-task60-shared-r2": "a0148bf0768efb0db7d437f0bc8e6d06a344cfa6e4550abdaea6d803073ea7ae",
  "/js/language/study-dashboard.js?release=20261219-aeris-task60-shared-r2": "267fe0fc3719245693a0f71bb5f688f916f7c31b0429ecaacfb63948077a0bdc",
  "/js/language/sync-controller.js?release=20261219-aeris-task60-shared-r2": "71773bd35f810d558b6e78e72e907429df3f45a7e99f4714d937bcb7f20c7642",
  "/js/membership/checkout.js?release=20261219-aeris-task60-shared-r2": "6d644ab4f86b48fcae57372520c90dc9ac22e93977cac0d15826b4f13e2a409d",
  "/js/tools/file-image-view.js?release=20261219-aeris-task60-shared-r2": "1be37dd6a8157a7e578d1789a3295f60f2035d1e663df671898537d769365592",
  "/js/tools/random-view.js?release=20261219-aeris-task60-shared-r2": "70cfdfb08002146576c6872902ef1cb85fbfefc8cd6a496105f76265ef346983",
  "/js/tools/text-view.js?release=20261219-aeris-task60-shared-r2": "48e4580178cbe25cdfee48d5b9e317c957ea9efbc477c384c7d819db9154dbe6",
  "/js/tools/workflow-edges.js?release=20261219-aeris-task60-shared-r2": "73ce3410cb61fb2ddc09f252eff3d346c798ecdf8279d1c83cc2df5c4e91b748",
  "/js/tools/workflow-io.js?release=20261219-aeris-task60-shared-r2": "811188f24f3f38f4d2b4eecb0f23a1cc503e9ad58ff6b78ad2a94ce3f12d0d3c",
  "/js/tools/workflow-runner.js?release=20261219-aeris-task60-shared-r2": "abe42a6a0b12d872a8568c5904db86f7981b109bbba13f655665d37ed594aa45",
  "/js/transfer/queue.js?release=20261219-aeris-task60-shared-r2": "806ad0e094c879242b7b4be97f598c39d5021e516e8b2b9712c8f5e8da96c5ca",
  "/js/core/entry-guard.js?release=20261219-aeris-task60-shared-r2": "c7b18569fbbbd0ef79ce1fc90671ff36eadc0c82daf6a8c24b6c78935a26fc17",
  "/assets/knowledge.css?release=20261219-aeris-task60-shared-r2": "7215540826736af0699450ebde1641a5a97c9c24a6e4b4046afc60bbe7a58ec7",
  "/assets/curriculum.css?release=20261219-aeris-task60-shared-r2": "6c1311a82a9d6bcd95eb388d855ed63777b057e18ccfda58d94378a975952285",
  "/assets/profile.css?release=20261219-aeris-task60-shared-r2": "832612419e4af339c82b60637f2c9db88fefdd3e36ba762f00c3a951ed122740"
});
const PUBLICATION_HASH = "8d55eadea760f1df593913bfee4f9e41d15c06c04289e7cbd71c4930490dc021";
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
