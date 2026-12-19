const CACHE = "wyj-shell-20261219-aeris-task58-workspaces-r2-es-modules";
const RELEASE = "20261219-aeris-task58-workspaces-r2";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261219-aeris-task58-workspaces-r2",
  "/product-ui.css?release=20261219-aeris-task58-workspaces-r2",
  "/design-system.css?release=20261219-aeris-task58-workspaces-r2",
  "/public-experience.css?release=20261219-aeris-task58-workspaces-r2",
  "/workspace-experience.css?release=20261219-aeris-task58-workspaces-r2",
  "/spatial-experience.css?release=20261219-aeris-task58-workspaces-r2",
  "/changelog.js?release=20261219-aeris-task58-workspaces-r2",
  "/learning-sync.js?release=20261219-aeris-task58-workspaces-r2",
  "/app.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/core/api.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/core/changelog.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/core/capabilities.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/core/config.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/core/router.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/core/session.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/core/storage.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/core/ui.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/core/design-system.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/core/download.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/core/perf.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/core/motion.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/core/keyed-list.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/core/public-experience.js?release=20261219-aeris-task58-workspaces-r2",
  "/favicon.ico?release=20261219-aeris-task58-workspaces-r2",
  "/assets/brand/favicon-32.png?release=20261219-aeris-task58-workspaces-r2",
  "/assets/brand/apple-touch-icon.png?release=20261219-aeris-task58-workspaces-r2",
  "/assets/brand/aeris-maskable-512.png?release=20261219-aeris-task58-workspaces-r2",
  "/assets/brand/aeris-lockup.png?release=20261219-aeris-task58-workspaces-r2",
  "/icon-192.png?release=20261219-aeris-task58-workspaces-r2",
  "/icon-512.png?release=20261219-aeris-task58-workspaces-r2",
  "/js/finance/app.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/finance/candidates.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/finance/disclosure.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/transfer/app.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/transfer/updates.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/language/achievements.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/language/history.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/language/pdf.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/language/mastery.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/language/mastery-state.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/language/mastery-journal.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/language/quiz.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/language/speech.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/language/speech-rate.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/language/sync-adapter.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/language/wrong-book.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/membership/account.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/membership/plans.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/membership/recharge.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/admin/formatters.js?release=20261219-aeris-task58-workspaces-r2",
  "/tools.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/tools/catalog.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/tools/file.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/tools/image.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/tools/random.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/tools/runner.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/tools/temporary.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/tools/text.js?release=20261219-aeris-task58-workspaces-r2",
  "/workflows.js?release=20261219-aeris-task58-workspaces-r2",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261219-aeris-task58-workspaces-r2",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261219-aeris-task58-workspaces-r2", "/js/core/feature-console.js?release=20261219-aeris-task58-workspaces-r2");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261219-aeris-task58-workspaces-r2");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261219-aeris-task58-workspaces-r2");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261219-aeris-task58-workspaces-r2", "/js/core/home-widget-data.js?release=20261219-aeris-task58-workspaces-r2");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261219-aeris-task58-workspaces-r2");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261219-aeris-task58-workspaces-r2", "/js/core/parked-rows.js?release=20261219-aeris-task58-workspaces-r2", "/js/core/dashboard.js?release=20261219-aeris-task58-workspaces-r2", "/js/finance/format.js?release=20261219-aeris-task58-workspaces-r2", "/js/tools/digest-worker.js?release=20261219-aeris-task58-workspaces-r2");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task58-workspaces-r2",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261219-aeris-task58-workspaces-r2"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261219-aeris-task58-workspaces-r2", "/js/account/policy-page.js?release=20261219-aeris-task58-workspaces-r2", "/js/account/policy-version.js?release=20261219-aeris-task58-workspaces-r2", "/js/account/password-policy.js?release=20261219-aeris-task58-workspaces-r2", "/js/account/password-fields.js?release=20261219-aeris-task58-workspaces-r2"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261219-aeris-task58-workspaces-r2", "/js/core/home-floating.js?release=20261219-aeris-task58-workspaces-r2"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/tools/room-client.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/tools/room-crypto.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/tools/room-media.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/tools/room.js?release=20261219-aeris-task58-workspaces-r2",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/language/study-planner-view.js?release=20261219-aeris-task58-workspaces-r2",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261219-aeris-task58-workspaces-r2",
  "/share-entry.js?release=20261219-aeris-task58-workspaces-r2",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261219-aeris-task58-workspaces-r2"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task58-workspaces-r2",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/core/locale.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/core/messages.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/core/language-preference.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/core/i18n.js?release=20261219-aeris-task58-workspaces-r2",
];
const TASK54_SHELL = [
  "/js/account/backup-envelope.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/account/security-copy.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/account/site-messages.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/admin/console.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/core/html.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/core/messages/features.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/core/messages/operations.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/core/messages/services.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/core/messages/workspace.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/core/offline-recovery.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/core/product-updates.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/core/public-trial.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/finance/ledger-model.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/language/practice.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/language/review.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/language/session-storage.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/language/study-dashboard.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/language/sync-controller.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/membership/checkout.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/tools/file-image-view.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/tools/random-view.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/tools/text-view.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/tools/workflow-edges.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/tools/workflow-io.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/tools/workflow-runner.js?release=20261219-aeris-task58-workspaces-r2",
  "/js/transfer/queue.js?release=20261219-aeris-task58-workspaces-r2",
];
const TASK57_SHELL = [
  "/js/core/entry-guard.js?release=20261219-aeris-task58-workspaces-r2",
  "/assets/knowledge.css?release=20261219-aeris-task58-workspaces-r2",
  "/assets/curriculum.css?release=20261219-aeris-task58-workspaces-r2",
  "/assets/profile.css?release=20261219-aeris-task58-workspaces-r2",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL, ...TASK54_SHELL, ...TASK57_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "d7dca79848ee36feb85d67dde9448d250d81da84dd9d0bf811fea916437895ae",
  "/index.html": "d7dca79848ee36feb85d67dde9448d250d81da84dd9d0bf811fea916437895ae",
  "/styles.css?release=20261219-aeris-task58-workspaces-r2": "cb4dad7abefb9fbf6af98fd4777b810d191c4bb34cea4fda0b5e8378838e217e",
  "/product-ui.css?release=20261219-aeris-task58-workspaces-r2": "f0f79ff3c9d7bbb92d9bc6fc81969f1080e4a73b5c9e9ec4dd87bf0eec45b18e",
  "/design-system.css?release=20261219-aeris-task58-workspaces-r2": "a9fd3c982b960bcd1d3f773237e45c4a240ead20abf3375e2449c7c73cac6822",
  "/public-experience.css?release=20261219-aeris-task58-workspaces-r2": "2535d483b0be92884dd4b8f590d5a6f3edc0b2796da24337b123c64be595b77c",
  "/workspace-experience.css?release=20261219-aeris-task58-workspaces-r2": "d4b8991857ec03941b2939934891f00ae5127541e29fd6e45553f3006e043f71",
  "/spatial-experience.css?release=20261219-aeris-task58-workspaces-r2": "58a8c0c0dc1a823db654f3f7b6b885b2a75e5032411ed51b779f7bb3b12927f4",
  "/changelog.js?release=20261219-aeris-task58-workspaces-r2": "e998d5b76eb8607b80846a7cd7675179d25cf58798a08766818c4b7aa8f6a1bf",
  "/learning-sync.js?release=20261219-aeris-task58-workspaces-r2": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261219-aeris-task58-workspaces-r2": "f729a8460846daba445519c7ade84d490296cf7f664bd87f7b6da42c65f05a22",
  "/js/core/api.js?release=20261219-aeris-task58-workspaces-r2": "4f1ac1c93a531846549a381fd298bdbec4f6736df2aca81425e62501697bd24c",
  "/js/core/changelog.js?release=20261219-aeris-task58-workspaces-r2": "08d8ffbc710a6ffdc91aacb8a6586d4c8da81644c24578f5f5f7591b13c13f4d",
  "/js/core/capabilities.js?release=20261219-aeris-task58-workspaces-r2": "7688d4b293e62471f35fc79dfea32f0cd58793480c4cb59a6cbaf41486d97949",
  "/js/core/config.js?release=20261219-aeris-task58-workspaces-r2": "4f6ab8c2057d27b3c7ba2a7c6dfd40ed2e5ecd1089d786d0a9d57fd7b6fdd5ee",
  "/js/core/router.js?release=20261219-aeris-task58-workspaces-r2": "706e76374c3253686669233aba056caf3052bd44a37f0250e67ae87e3f968bbb",
  "/js/core/session.js?release=20261219-aeris-task58-workspaces-r2": "4756dcde89b63ba4743fbd40b9864519c2dfa77e019c8b015dcdd4931c7abaa6",
  "/js/core/storage.js?release=20261219-aeris-task58-workspaces-r2": "9c27240aa619f4adae38d415eab6f1df4f126d3b4415fc7452eea18fb3a8c7da",
  "/js/core/ui.js?release=20261219-aeris-task58-workspaces-r2": "b1475fd4afab6827c2d59359ed665505a3b6b7e1a4ef08db65a9ad2fd2b3f868",
  "/js/core/design-system.js?release=20261219-aeris-task58-workspaces-r2": "e2dda0c03b371b615da1f0ce4398880c80240c31df39bfdaa5a0ac8dfa82477b",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task58-workspaces-r2": "810b4296aa86a91e9dd4adf5c2f9afe541d428a7712c40384633e98f2a2cd7a8",
  "/js/core/download.js?release=20261219-aeris-task58-workspaces-r2": "8331d78ffa598b7881de19b399497b4903a7c371b2ab2d1b02f512f0071595a9",
  "/js/core/perf.js?release=20261219-aeris-task58-workspaces-r2": "85042217472cee1c0290944d7f6fea025d43ed3c0db29df1e7807fdd260f9c6e",
  "/js/core/motion.js?release=20261219-aeris-task58-workspaces-r2": "09d8c1b4de217112445e6b9ca5f54074da113903a5fef60b9b0433c36eb4dd36",
  "/js/core/keyed-list.js?release=20261219-aeris-task58-workspaces-r2": "c17b332515058e004acd0fe58526321a1298bd392ca16a0295a1f607681f9f8e",
  "/js/core/public-experience.js?release=20261219-aeris-task58-workspaces-r2": "4eb393c333c4c34654d99aba74edfe54e8531101c7579a5ed05c4fc3ac53e336",
  "/js/finance/app.js?release=20261219-aeris-task58-workspaces-r2": "b362d4b4ed1e929fc0989979cd8018257fd3ffb8ccae2d2585c85af40857a769",
  "/js/finance/candidates.js?release=20261219-aeris-task58-workspaces-r2": "71bfe75fd6877fb58cdbb3da93076e0293a85ed190acb5128e6eac8323224886",
  "/js/finance/disclosure.js?release=20261219-aeris-task58-workspaces-r2": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task58-workspaces-r2": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261219-aeris-task58-workspaces-r2": "b52e167dda0690a958a4a6650598911454f7716573ab266856d0a7bfef61a6d1",
  "/js/transfer/updates.js?release=20261219-aeris-task58-workspaces-r2": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261219-aeris-task58-workspaces-r2": "fd3befa365b67323d3e73cd8be2b2fe223146b734e4869ab49778f33224e0456",
  "/js/language/history.js?release=20261219-aeris-task58-workspaces-r2": "3daeef37d884129b02b49cb77945b989a0ed114b8c9a632d287ada7452ca80dc",
  "/js/language/pdf.js?release=20261219-aeris-task58-workspaces-r2": "bbd1bff32854dc7f0bd1823af1652f0bdfb48afab4f8fd9aed75ed2803baeab6",
  "/js/language/mastery.js?release=20261219-aeris-task58-workspaces-r2": "dc096ecea5f5490a7dd7e45869d6b653466205e4e83452c77283b3e64552bc34",
  "/js/language/mastery-state.js?release=20261219-aeris-task58-workspaces-r2": "8285b988d160e07a9001d0bdbdeada8a1834ec49d8a10929225c2fb1efe53369",
  "/js/language/mastery-journal.js?release=20261219-aeris-task58-workspaces-r2": "e4845428a24840dbb2f0bac7aa8ed08b542d9284104686c70f1656703d289a23",
  "/js/language/quiz.js?release=20261219-aeris-task58-workspaces-r2": "7849fcf5cd32a9983980cf5b533f3586531bfb30d3babe9d5f198646bf8b040f",
  "/js/language/speech.js?release=20261219-aeris-task58-workspaces-r2": "b0628165be573b27a31d0c4547d9923c7e45951396199410a1c7304369ee3c82",
  "/js/language/speech-rate.js?release=20261219-aeris-task58-workspaces-r2": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261219-aeris-task58-workspaces-r2": "fc9b791309f4b43297252373f5671d91115b71ba40aa23075be082486c551d8d",
  "/js/language/wrong-book.js?release=20261219-aeris-task58-workspaces-r2": "a107ea06c785f7b43bc99d1adbfe77312c600329db4a9251e098aae541233a9f",
  "/js/membership/account.js?release=20261219-aeris-task58-workspaces-r2": "e4985fe90714ea62ef9a5ffd6e0b05503c0dbcb8c6134569790ce09be67e1234",
  "/js/membership/plans.js?release=20261219-aeris-task58-workspaces-r2": "05b3b282cf79b9768a2b26629ebba1e7c3fdd33a295ca5e35c95d39d1870c946",
  "/js/membership/recharge.js?release=20261219-aeris-task58-workspaces-r2": "3e0eb51969e214a733ef8bf5337bbd6615d298e5c5fad557a6e8c1f240a10cce",
  "/js/admin/formatters.js?release=20261219-aeris-task58-workspaces-r2": "4ba6e363bbea882a6736c1162988e323cb2d0972991f3a74dd8db728a5c206a2",
  "/tools.js?release=20261219-aeris-task58-workspaces-r2": "aa5d8e066d33d6e99cfd393d982167100923d4b3168395866bc21a55334d71d6",
  "/js/tools/catalog.js?release=20261219-aeris-task58-workspaces-r2": "ebeaf2ab749729d658416027dde8c328c7f74a5be2ca0e66a654d453f39ed2c8",
  "/js/tools/file.js?release=20261219-aeris-task58-workspaces-r2": "6472462de50c81c4b7148953a4efe12b9852d782612398a6c082d26d8d30373f",
  "/js/tools/image.js?release=20261219-aeris-task58-workspaces-r2": "caf4d78accd9c02dde9bd346c910ddf17ba3e9c925a609eb49fe389526e90f8d",
  "/js/tools/random.js?release=20261219-aeris-task58-workspaces-r2": "5825a5dd1bbcdb8f2f8a1b8f003ba550cb1ffa9e25d7e75bad1eb6db11b1e13e",
  "/js/tools/runner.js?release=20261219-aeris-task58-workspaces-r2": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261219-aeris-task58-workspaces-r2": "cb6e19cea5996e6fc4eb3a6545c9c3fc960d1d8d0826182f7ea71cc92ff9b6d1",
  "/js/tools/text.js?release=20261219-aeris-task58-workspaces-r2": "9dee7d47d7959264557fa1f0714ad43bd3be29058faa73f89b0206b728cc8d68",
  "/workflows.js?release=20261219-aeris-task58-workspaces-r2": "4293d62a59f44e60804e3ce77a61584b7cdb2a210382a04bac3d794ab10cf00f",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261219-aeris-task58-workspaces-r2": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261219-aeris-task58-workspaces-r2": "3daca6783dd563ff98b1c4c1b9c8d843c8f44f5ad5c8c9f5955d2f75f6f1bce2",
  "/js/core/feature-console.js?release=20261219-aeris-task58-workspaces-r2": "fe041a0b2a350db80f02ffc6739658834101d193fb8ef465831a92282cdf9ed4",
  "/js/core/startup.js?release=20261219-aeris-task58-workspaces-r2": "63b2717c06571b0bd750eff15d16fa7729b9ff825701e4b26ec85d7533141bd7",
  "/js/core/home-widget-layout.js?release=20261219-aeris-task58-workspaces-r2": "3a994325d437232d07fc3304c42f2c272d19977958519f2f33fffefd16858616",
  "/js/core/home-widgets.js?release=20261219-aeris-task58-workspaces-r2": "336499423a92c570c2b509b3df97181130c216403352047303db059ecc24d827",
  "/js/core/home-widget-data.js?release=20261219-aeris-task58-workspaces-r2": "a34530453f13c7a88dcf92503d397e5b67d6b06331a3cffcc21e4dffd8d4a02c",
  "/js/transfer/upload-part.js?release=20261219-aeris-task58-workspaces-r2": "7ba25ab44a6ca55762d72cf6396f896cc1f3292d75f280c24aa69e25087bdc8b",
  "/js/core/lazy-controller.js?release=20261219-aeris-task58-workspaces-r2": "05e1e819793b8230383baf3e10cc21ea3a777f94845389f411500fbfdf1695fd",
  "/js/core/parked-rows.js?release=20261219-aeris-task58-workspaces-r2": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261219-aeris-task58-workspaces-r2": "cf740e71bc3025695b64a5d28e7ad57182f169fe9ed7800b206a4ce4dd86ef34",
  "/js/finance/format.js?release=20261219-aeris-task58-workspaces-r2": "416af3bc4db351a5b3095baf360cb32b677420146bf84006b3971dd922b9a54f",
  "/js/tools/digest-worker.js?release=20261219-aeris-task58-workspaces-r2": "1aa197421b7aadad1f4cde490ed76aa0c182d8168ffdc5d400ecb258fc40f2b0",
  "/js/language/wrong-review.js?release=20261219-aeris-task58-workspaces-r2": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task58-workspaces-r2": "3e23309f5ffeb19f0fecec9aa77ab425b7edbc98714ae658028195cfec5b51d4",
  "/js/finance/money.js?release=20261219-aeris-task58-workspaces-r2": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261219-aeris-task58-workspaces-r2": "5de1dfdb233eba08d654d273889e79631700f27d9f0231041fa451491a16485f",
  "/js/account/policy-page.js?release=20261219-aeris-task58-workspaces-r2": "3e19e94ef210a7b5bc051540f8121b67db1abc6b7fae8b9d2564b91228370284",
  "/js/account/policy-version.js?release=20261219-aeris-task58-workspaces-r2": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261219-aeris-task58-workspaces-r2": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261219-aeris-task58-workspaces-r2": "cc33bf767eb6fd5c3b53582e39b64fafc45e5edc74d7db4d971aa285134e1e96",
  "/js/core/home-preferences.js?release=20261219-aeris-task58-workspaces-r2": "85bcb62061bf026818869c2f261618c139c4443ea4ae0e030edf4979523dcf5d",
  "/js/core/home-floating.js?release=20261219-aeris-task58-workspaces-r2": "f92932ccb9fa1f229d16f663c016ae686e30c782be6c67f6ec5da3a27bd2f735",
  "/js/tools/room-store.js?release=20261219-aeris-task58-workspaces-r2": "47d3053c332580d206a038e8cd8d0dbdb102a412ba52258feaeea43ff68c923b",
  "/js/tools/room-client.js?release=20261219-aeris-task58-workspaces-r2": "58ab179017bad33f3b23997ebca0294a31d98bc7030d05f798523641c0e94e85",
  "/js/tools/room-crypto.js?release=20261219-aeris-task58-workspaces-r2": "aa91309109b381b58a3a34ac7408fff2de3d96ae37d16f230459c48f1a6609a7",
  "/js/tools/room-media.js?release=20261219-aeris-task58-workspaces-r2": "3969e4ec4866b879a5969631d87e47b8fdc838ef05c793c4eb6b84a8fe9c129e",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task58-workspaces-r2": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261219-aeris-task58-workspaces-r2": "0a2e19d4f427354ac86c82cb0c9790869d3a52dda188549465c965c8844e3b2b",
  "/js/language/study-plan.js?release=20261219-aeris-task58-workspaces-r2": "6272084a145f54a16ad20f1117112c3516de24f34f8b4defef9f783cc51465f9",
  "/js/language/study-planner-view.js?release=20261219-aeris-task58-workspaces-r2": "1290a0675d23703bda31d2c9c51d452bda9f9c1547d196e4244fa92a68a263d8",
  "/js/tools/share-viewer.js?release=20261219-aeris-task58-workspaces-r2": "d313c7f571cef6841455bc78687b477ea6f87a20fed469a30b76a0a55fe61896",
  "/share-entry.js?release=20261219-aeris-task58-workspaces-r2": "09145e91be229731015221a282568567a8debb87174a240b92af3639d6c9278f",
  "/js/language/pk.js?release=20261219-aeris-task58-workspaces-r2": "898eb96ac99507456ecb0e36c546c41f97e0b4319c7a0c783905da0331c9cf4a",
  "/js/tools/workflow-rule.js?release=20261219-aeris-task58-workspaces-r2": "d060a00e39e9f3c44aa0ed1e7bfbd51a43874ff2d530ba954da584d9e9479c1f",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task58-workspaces-r2": "a0350de335ff1615ce61e5a99068a9489db0b66dbbf72cb2095114bd720b345c",
  "/js/account/event-copy.js?release=20261219-aeris-task58-workspaces-r2": "0fc6cb40b0b16eea0bddc625cea9b66626ca39e181140ab12678723ac9754bac",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task58-workspaces-r2": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261219-aeris-task58-workspaces-r2": "04acf6668035557d9071b6392af6f46ee1760d3e2d72aeb72744ffc00c868ab3",
  "/js/core/messages.js?release=20261219-aeris-task58-workspaces-r2": "4bcf691b4772013596aad3cdfb00da404638274c28858a601b5181cf36080ebe",
  "/js/core/language-preference.js?release=20261219-aeris-task58-workspaces-r2": "b780238dc3730467e9139ff2a74bbcfe36cff0076adba3ce338b62f905bf8334",
  "/js/core/i18n.js?release=20261219-aeris-task58-workspaces-r2": "e6e81d2a0902a5bb6cdea041e1979ab5390a533316c3051cc930bb8acae03484",
  "/js/account/backup-envelope.js?release=20261219-aeris-task58-workspaces-r2": "7d34adf89f07de5b94649f23d8c7f3532e703136492a104c684265d6e7d3aa47",
  "/js/account/security-copy.js?release=20261219-aeris-task58-workspaces-r2": "ea12e1a4d4e8bad2ea4007fdd6fd78100984c46c86f6708c05a4b2818deea806",
  "/js/account/site-messages.js?release=20261219-aeris-task58-workspaces-r2": "243f0b6e17e0f812407c673e884ed4a6aa460a082d473c3b02be823e0698fa30",
  "/js/admin/console.js?release=20261219-aeris-task58-workspaces-r2": "c2dda96f98d6920d4666bb0b4939b9afbf00883f988e8483fd764c63ecd0d2b2",
  "/js/core/html.js?release=20261219-aeris-task58-workspaces-r2": "2e58d0cc769cae7239a37731fe7bae080503b4fb7df170d97cf2704f46c60944",
  "/js/core/messages/features.js?release=20261219-aeris-task58-workspaces-r2": "809fbd110a91f55c7fe8be23eb02fca1ed63636b715141202d5f37c89c56d619",
  "/js/core/messages/operations.js?release=20261219-aeris-task58-workspaces-r2": "bc288856ca026909514553476d07c364eed08069662d575aa03b0308426694b6",
  "/js/core/messages/services.js?release=20261219-aeris-task58-workspaces-r2": "5e0fce1b47c9bb2fc13e22113b3dc1708b85e81168cdf51aca1485ad7ff31025",
  "/js/core/messages/workspace.js?release=20261219-aeris-task58-workspaces-r2": "e0f7ae85a9a984f506a5b85eee0c6ed96de0eb3d45f5b281aa2a62697c0da597",
  "/js/core/offline-recovery.js?release=20261219-aeris-task58-workspaces-r2": "f5af1f21f515e8b062ad8ed02477399a6870c2ed1a6e2e5a100d6b69dc847c06",
  "/js/core/product-updates.js?release=20261219-aeris-task58-workspaces-r2": "9b7856ee89570d0a2adc2d3415ccd6f338fdbcf2d43247c6ba138d90fbf8564c",
  "/js/core/public-trial.js?release=20261219-aeris-task58-workspaces-r2": "09ffa8e4586fd6c3e6d295d17f29757a8a744cb09ba896f5d531673179872370",
  "/js/finance/ledger-model.js?release=20261219-aeris-task58-workspaces-r2": "9d6e1a82061433fd4aa4dcc9d118e77819130428745320dce0b6772050cdd5f8",
  "/js/language/practice.js?release=20261219-aeris-task58-workspaces-r2": "4e446fa2e2fffe55c3b6512e26161961fb00b7b44c20ef4b7013dd2fac19b6b3",
  "/js/language/review.js?release=20261219-aeris-task58-workspaces-r2": "8cd76663a4b80f781b0ff59b940054926d42318437af9a9f60b704cab4870c23",
  "/js/language/session-storage.js?release=20261219-aeris-task58-workspaces-r2": "5addcbcf47a08aaaf2b40bb1843a361dea91a38c8011b0cdb904d24c8e6e60b6",
  "/js/language/study-dashboard.js?release=20261219-aeris-task58-workspaces-r2": "17e09f69a20ac9cacbbe6dc5775d0eb4b87e639254bc223cd89881e9eb60010e",
  "/js/language/sync-controller.js?release=20261219-aeris-task58-workspaces-r2": "582996214b5b262545debb6d94d125cbef7be07a67899f7dd60f056740c71186",
  "/js/membership/checkout.js?release=20261219-aeris-task58-workspaces-r2": "49dfb412d6ca0bf700362909350f3186a731a5b2e57a22413ae96cda6376d9f8",
  "/js/tools/file-image-view.js?release=20261219-aeris-task58-workspaces-r2": "096cc1ea6f919a52ffae895c6e2ae462207d8cb936075198394add6406617e03",
  "/js/tools/random-view.js?release=20261219-aeris-task58-workspaces-r2": "58b0b1f4518d85985b3bba24909bc97fd399a44f634e6bab25db14e5b983e28f",
  "/js/tools/text-view.js?release=20261219-aeris-task58-workspaces-r2": "09005b679eac498a9832d0834b3fec5619f2bfd8b86208fe18d3188b899c5e71",
  "/js/tools/workflow-edges.js?release=20261219-aeris-task58-workspaces-r2": "73ce3410cb61fb2ddc09f252eff3d346c798ecdf8279d1c83cc2df5c4e91b748",
  "/js/tools/workflow-io.js?release=20261219-aeris-task58-workspaces-r2": "811188f24f3f38f4d2b4eecb0f23a1cc503e9ad58ff6b78ad2a94ce3f12d0d3c",
  "/js/tools/workflow-runner.js?release=20261219-aeris-task58-workspaces-r2": "abe42a6a0b12d872a8568c5904db86f7981b109bbba13f655665d37ed594aa45",
  "/js/transfer/queue.js?release=20261219-aeris-task58-workspaces-r2": "806ad0e094c879242b7b4be97f598c39d5021e516e8b2b9712c8f5e8da96c5ca",
  "/js/core/entry-guard.js?release=20261219-aeris-task58-workspaces-r2": "c7b18569fbbbd0ef79ce1fc90671ff36eadc0c82daf6a8c24b6c78935a26fc17",
  "/assets/knowledge.css?release=20261219-aeris-task58-workspaces-r2": "7215540826736af0699450ebde1641a5a97c9c24a6e4b4046afc60bbe7a58ec7",
  "/assets/curriculum.css?release=20261219-aeris-task58-workspaces-r2": "6c1311a82a9d6bcd95eb388d855ed63777b057e18ccfda58d94378a975952285",
  "/assets/profile.css?release=20261219-aeris-task58-workspaces-r2": "832612419e4af339c82b60637f2c9db88fefdd3e36ba762f00c3a951ed122740"
});
const PUBLICATION_HASH = "8be4e4b191737c6cb4be161997035805b417db5b75cda1e87eac4ace5fdd91ee";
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
