const CACHE = "wyj-shell-20261219-aeris-task58-rc1-es-modules";
const RELEASE = "20261219-aeris-task58-rc1";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261219-aeris-task58-rc1",
  "/product-ui.css?release=20261219-aeris-task58-rc1",
  "/design-system.css?release=20261219-aeris-task58-rc1",
  "/public-experience.css?release=20261219-aeris-task58-rc1",
  "/workspace-experience.css?release=20261219-aeris-task58-rc1",
  "/spatial-experience.css?release=20261219-aeris-task58-rc1",
  "/changelog.js?release=20261219-aeris-task58-rc1",
  "/learning-sync.js?release=20261219-aeris-task58-rc1",
  "/app.js?release=20261219-aeris-task58-rc1",
  "/js/core/api.js?release=20261219-aeris-task58-rc1",
  "/js/core/changelog.js?release=20261219-aeris-task58-rc1",
  "/js/core/capabilities.js?release=20261219-aeris-task58-rc1",
  "/js/core/config.js?release=20261219-aeris-task58-rc1",
  "/js/core/router.js?release=20261219-aeris-task58-rc1",
  "/js/core/session.js?release=20261219-aeris-task58-rc1",
  "/js/core/storage.js?release=20261219-aeris-task58-rc1",
  "/js/core/ui.js?release=20261219-aeris-task58-rc1",
  "/js/core/design-system.js?release=20261219-aeris-task58-rc1",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task58-rc1",
  "/js/core/download.js?release=20261219-aeris-task58-rc1",
  "/js/core/perf.js?release=20261219-aeris-task58-rc1",
  "/js/core/motion.js?release=20261219-aeris-task58-rc1",
  "/js/core/keyed-list.js?release=20261219-aeris-task58-rc1",
  "/js/core/public-experience.js?release=20261219-aeris-task58-rc1",
  "/favicon.ico?release=20261219-aeris-task58-rc1",
  "/assets/brand/favicon-32.png?release=20261219-aeris-task58-rc1",
  "/assets/brand/apple-touch-icon.png?release=20261219-aeris-task58-rc1",
  "/assets/brand/aeris-maskable-512.png?release=20261219-aeris-task58-rc1",
  "/assets/brand/aeris-lockup.png?release=20261219-aeris-task58-rc1",
  "/icon-192.png?release=20261219-aeris-task58-rc1",
  "/icon-512.png?release=20261219-aeris-task58-rc1",
  "/js/finance/app.js?release=20261219-aeris-task58-rc1",
  "/js/finance/candidates.js?release=20261219-aeris-task58-rc1",
  "/js/finance/disclosure.js?release=20261219-aeris-task58-rc1",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task58-rc1",
  "/js/transfer/app.js?release=20261219-aeris-task58-rc1",
  "/js/transfer/updates.js?release=20261219-aeris-task58-rc1",
  "/js/language/achievements.js?release=20261219-aeris-task58-rc1",
  "/js/language/history.js?release=20261219-aeris-task58-rc1",
  "/js/language/pdf.js?release=20261219-aeris-task58-rc1",
  "/js/language/mastery.js?release=20261219-aeris-task58-rc1",
  "/js/language/mastery-state.js?release=20261219-aeris-task58-rc1",
  "/js/language/mastery-journal.js?release=20261219-aeris-task58-rc1",
  "/js/language/quiz.js?release=20261219-aeris-task58-rc1",
  "/js/language/speech.js?release=20261219-aeris-task58-rc1",
  "/js/language/speech-rate.js?release=20261219-aeris-task58-rc1",
  "/js/language/sync-adapter.js?release=20261219-aeris-task58-rc1",
  "/js/language/wrong-book.js?release=20261219-aeris-task58-rc1",
  "/js/membership/account.js?release=20261219-aeris-task58-rc1",
  "/js/membership/plans.js?release=20261219-aeris-task58-rc1",
  "/js/membership/recharge.js?release=20261219-aeris-task58-rc1",
  "/js/admin/formatters.js?release=20261219-aeris-task58-rc1",
  "/tools.js?release=20261219-aeris-task58-rc1",
  "/js/tools/catalog.js?release=20261219-aeris-task58-rc1",
  "/js/tools/file.js?release=20261219-aeris-task58-rc1",
  "/js/tools/image.js?release=20261219-aeris-task58-rc1",
  "/js/tools/random.js?release=20261219-aeris-task58-rc1",
  "/js/tools/runner.js?release=20261219-aeris-task58-rc1",
  "/js/tools/temporary.js?release=20261219-aeris-task58-rc1",
  "/js/tools/text.js?release=20261219-aeris-task58-rc1",
  "/workflows.js?release=20261219-aeris-task58-rc1",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261219-aeris-task58-rc1",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261219-aeris-task58-rc1", "/js/core/feature-console.js?release=20261219-aeris-task58-rc1");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261219-aeris-task58-rc1");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261219-aeris-task58-rc1");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261219-aeris-task58-rc1", "/js/core/home-widget-data.js?release=20261219-aeris-task58-rc1");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261219-aeris-task58-rc1");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261219-aeris-task58-rc1", "/js/core/parked-rows.js?release=20261219-aeris-task58-rc1", "/js/core/dashboard.js?release=20261219-aeris-task58-rc1", "/js/finance/format.js?release=20261219-aeris-task58-rc1", "/js/tools/digest-worker.js?release=20261219-aeris-task58-rc1");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261219-aeris-task58-rc1",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task58-rc1",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261219-aeris-task58-rc1"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261219-aeris-task58-rc1", "/js/account/policy-page.js?release=20261219-aeris-task58-rc1", "/js/account/policy-version.js?release=20261219-aeris-task58-rc1", "/js/account/password-policy.js?release=20261219-aeris-task58-rc1", "/js/account/password-fields.js?release=20261219-aeris-task58-rc1"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261219-aeris-task58-rc1", "/js/core/home-floating.js?release=20261219-aeris-task58-rc1"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261219-aeris-task58-rc1",
  "/js/tools/room-client.js?release=20261219-aeris-task58-rc1",
  "/js/tools/room-crypto.js?release=20261219-aeris-task58-rc1",
  "/js/tools/room-media.js?release=20261219-aeris-task58-rc1",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task58-rc1",
  "/js/tools/room.js?release=20261219-aeris-task58-rc1",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261219-aeris-task58-rc1",
  "/js/language/study-planner-view.js?release=20261219-aeris-task58-rc1",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261219-aeris-task58-rc1",
  "/share-entry.js?release=20261219-aeris-task58-rc1",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261219-aeris-task58-rc1"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261219-aeris-task58-rc1",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task58-rc1",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261219-aeris-task58-rc1",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task58-rc1",
  "/js/core/locale.js?release=20261219-aeris-task58-rc1",
  "/js/core/messages.js?release=20261219-aeris-task58-rc1",
  "/js/core/language-preference.js?release=20261219-aeris-task58-rc1",
  "/js/core/i18n.js?release=20261219-aeris-task58-rc1",
];
const TASK54_SHELL = [
  "/js/account/backup-envelope.js?release=20261219-aeris-task58-rc1",
  "/js/account/security-copy.js?release=20261219-aeris-task58-rc1",
  "/js/account/site-messages.js?release=20261219-aeris-task58-rc1",
  "/js/admin/console.js?release=20261219-aeris-task58-rc1",
  "/js/core/html.js?release=20261219-aeris-task58-rc1",
  "/js/core/messages/access.js?release=20261219-aeris-task58-rc1",
  "/js/core/messages/admin.js?release=20261219-aeris-task58-rc1",
  "/js/core/messages/checkout.js?release=20261219-aeris-task58-rc1",
  "/js/core/messages/extensions.js?release=20261219-aeris-task58-rc1",
  "/js/core/messages/journey.js?release=20261219-aeris-task58-rc1",
  "/js/core/messages/navigation.js?release=20261219-aeris-task58-rc1",
  "/js/core/messages/operations.js?release=20261219-aeris-task58-rc1",
  "/js/core/messages/practice.js?release=20261219-aeris-task58-rc1",
  "/js/core/messages/records.js?release=20261219-aeris-task58-rc1",
  "/js/core/messages/toolbox.js?release=20261219-aeris-task58-rc1",
  "/js/core/messages/validation.js?release=20261219-aeris-task58-rc1",
  "/js/core/offline-recovery.js?release=20261219-aeris-task58-rc1",
  "/js/core/product-feedback.js?release=20261219-aeris-task58-rc1",
  "/js/core/public-trial.js?release=20261219-aeris-task58-rc1",
  "/js/core/release-notes.js?release=20261219-aeris-task58-rc1",
  "/js/finance/ledger-model.js?release=20261219-aeris-task58-rc1",
  "/js/language/practice.js?release=20261219-aeris-task58-rc1",
  "/js/language/review.js?release=20261219-aeris-task58-rc1",
  "/js/language/session-storage.js?release=20261219-aeris-task58-rc1",
  "/js/language/study-dashboard.js?release=20261219-aeris-task58-rc1",
  "/js/language/sync-controller.js?release=20261219-aeris-task58-rc1",
  "/js/membership/checkout.js?release=20261219-aeris-task58-rc1",
  "/js/tools/file-image-view.js?release=20261219-aeris-task58-rc1",
  "/js/tools/random-view.js?release=20261219-aeris-task58-rc1",
  "/js/tools/text-view.js?release=20261219-aeris-task58-rc1",
  "/js/tools/workflow-edges.js?release=20261219-aeris-task58-rc1",
  "/js/tools/workflow-input.js?release=20261219-aeris-task58-rc1",
  "/js/tools/workflow-output.js?release=20261219-aeris-task58-rc1",
  "/js/tools/workflow-runner.js?release=20261219-aeris-task58-rc1",
  "/js/tools/workflow-schema.js?release=20261219-aeris-task58-rc1",
  "/js/transfer/queue.js?release=20261219-aeris-task58-rc1",
];
const TASK57_SHELL = [
  "/js/core/entry-guard.js?release=20261219-aeris-task58-rc1",
  "/assets/knowledge.css?release=20261219-aeris-task58-rc1",
  "/assets/curriculum.css?release=20261219-aeris-task58-rc1",
  "/assets/profile.css?release=20261219-aeris-task58-rc1",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL, ...TASK54_SHELL, ...TASK57_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "7de9480f9140bffe16750a6a3652023ced4315d39747c48f9ae64402add39e0f",
  "/index.html": "7de9480f9140bffe16750a6a3652023ced4315d39747c48f9ae64402add39e0f",
  "/styles.css?release=20261219-aeris-task58-rc1": "cb4dad7abefb9fbf6af98fd4777b810d191c4bb34cea4fda0b5e8378838e217e",
  "/product-ui.css?release=20261219-aeris-task58-rc1": "f0f79ff3c9d7bbb92d9bc6fc81969f1080e4a73b5c9e9ec4dd87bf0eec45b18e",
  "/design-system.css?release=20261219-aeris-task58-rc1": "a9fd3c982b960bcd1d3f773237e45c4a240ead20abf3375e2449c7c73cac6822",
  "/public-experience.css?release=20261219-aeris-task58-rc1": "2535d483b0be92884dd4b8f590d5a6f3edc0b2796da24337b123c64be595b77c",
  "/workspace-experience.css?release=20261219-aeris-task58-rc1": "d4b8991857ec03941b2939934891f00ae5127541e29fd6e45553f3006e043f71",
  "/spatial-experience.css?release=20261219-aeris-task58-rc1": "58a8c0c0dc1a823db654f3f7b6b885b2a75e5032411ed51b779f7bb3b12927f4",
  "/changelog.js?release=20261219-aeris-task58-rc1": "e998d5b76eb8607b80846a7cd7675179d25cf58798a08766818c4b7aa8f6a1bf",
  "/learning-sync.js?release=20261219-aeris-task58-rc1": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261219-aeris-task58-rc1": "1a9af0378764080659a4a5d90ebf9344f1926658f6903d65900bcc61be21f329",
  "/js/core/api.js?release=20261219-aeris-task58-rc1": "e2bd1fe4e33bf29fb8e4dc6cd6af7afe38935da4a9c0b46ad8f97c74915fead0",
  "/js/core/changelog.js?release=20261219-aeris-task58-rc1": "9a0ce4f941cf30c6ce973a978666ee22bb4cc8625c0818596edcfb53eac9293b",
  "/js/core/capabilities.js?release=20261219-aeris-task58-rc1": "fb046815e955a3b0c8dcf8d25c222a97eabfa2e58682942f546d834f67e4cd0e",
  "/js/core/config.js?release=20261219-aeris-task58-rc1": "4805083b86390ac92f18d85496ed0ac86f33ae813d1adc15832d24e4a3781cb5",
  "/js/core/router.js?release=20261219-aeris-task58-rc1": "706e76374c3253686669233aba056caf3052bd44a37f0250e67ae87e3f968bbb",
  "/js/core/session.js?release=20261219-aeris-task58-rc1": "130c6f4659cde46c03605fd9470917b957fcab986ac60e480f7430ec5f13382e",
  "/js/core/storage.js?release=20261219-aeris-task58-rc1": "9d1e5bed4f2f19d8b42b981f5dcbb1124cb01e6fc5ac71822852c6f04c0e634b",
  "/js/core/ui.js?release=20261219-aeris-task58-rc1": "95b33c72920b32c81216ae092d4a349107d61b9bdd99c47b3acd0eba91818466",
  "/js/core/design-system.js?release=20261219-aeris-task58-rc1": "a3a1456ba263b1c273f02e407610d6e66014f6f195747e1c98b41b1f3bcf3dd1",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task58-rc1": "d6f5451c8d8d3e03966f2645ef68efa2915af46de58b65ca839ed87b5c32ebe1",
  "/js/core/download.js?release=20261219-aeris-task58-rc1": "1ad42c24a9c9c817c8ff18ad461424ccd97efd48774f958823b83aa3a54a0885",
  "/js/core/perf.js?release=20261219-aeris-task58-rc1": "9172aba147c6da0849836290acc6b9548c6c02364c3f47806c8a7cac3ffada5c",
  "/js/core/motion.js?release=20261219-aeris-task58-rc1": "8ab817e90de601092566cd95846571fcb9a613434ee11494ce0671a9932e3803",
  "/js/core/keyed-list.js?release=20261219-aeris-task58-rc1": "2f9b8d214fb81132b2582db6a63a3d8a3965ec3fdf253e9d6a617efb09179e2f",
  "/js/core/public-experience.js?release=20261219-aeris-task58-rc1": "93565f2cd60c3388f529b0286c61ab9a2aea25d37b554d8a43aa2dd538690c55",
  "/js/finance/app.js?release=20261219-aeris-task58-rc1": "537a3ca74b6a5abfce0bb1612eb5477621f0de98e192de2639066b1398b20d54",
  "/js/finance/candidates.js?release=20261219-aeris-task58-rc1": "e5213b8e4788d9e890c022ff0a496f0797fd66a5ddeda07f0dc787b7548b0c58",
  "/js/finance/disclosure.js?release=20261219-aeris-task58-rc1": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task58-rc1": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261219-aeris-task58-rc1": "22429d8e17ab4f4b8ae08c058588ceb0ec8b0dad8296e01053773cd187d1c727",
  "/js/transfer/updates.js?release=20261219-aeris-task58-rc1": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261219-aeris-task58-rc1": "6ef05dd8402abb4bffd69cab2a31ba330805fd859c71f3c33e846fa57228dcdc",
  "/js/language/history.js?release=20261219-aeris-task58-rc1": "b17c222cf1c09cf1fc487f7ec328d7deb951989efcd5a551a250737ebd1cbcb4",
  "/js/language/pdf.js?release=20261219-aeris-task58-rc1": "bb2e45e4895e3f15d6785d9406089595d60445e5cfff30135a4698827b4b7f63",
  "/js/language/mastery.js?release=20261219-aeris-task58-rc1": "10afeb57337ff2df9ed6c7aa68d11090406cefe843cde85c0e1040c2cb6dd591",
  "/js/language/mastery-state.js?release=20261219-aeris-task58-rc1": "241cdb8191f55cf7dda3c88f6e32b20c4e1348859651267ad337d7ac7c176543",
  "/js/language/mastery-journal.js?release=20261219-aeris-task58-rc1": "f1e98e5e6d94a35696eccd24b662236e7a8617d1a3e0f0b12f0a9eab25fff5a4",
  "/js/language/quiz.js?release=20261219-aeris-task58-rc1": "36029bf89a686af24f0a3fed7e34a45fc76168eb03c6927109dae3a606a5f0b2",
  "/js/language/speech.js?release=20261219-aeris-task58-rc1": "2ce65857453f9f16b2bf949bf81660fc63d946a7f00e8fb88ebed4465aabd6ad",
  "/js/language/speech-rate.js?release=20261219-aeris-task58-rc1": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261219-aeris-task58-rc1": "f0082be63a05342598207e9fe03a122e73ded0e3915c4504faec8371d71078aa",
  "/js/language/wrong-book.js?release=20261219-aeris-task58-rc1": "984a6c0b3fcc90d237bb097af91d69a550a6c760b8966e6b8f8b993a5505c60d",
  "/js/membership/account.js?release=20261219-aeris-task58-rc1": "3f4d2495ddca6a0dae2477ffbc3bf67298c7640caa8de686850b175a4a251d4c",
  "/js/membership/plans.js?release=20261219-aeris-task58-rc1": "15290972e8b33601d17491be6e6f684972e83b365af36a334f0dad30c71d5fb1",
  "/js/membership/recharge.js?release=20261219-aeris-task58-rc1": "09529e657e21dce71587f1f0051f51c26499492a1bcf4580407d3ee7532a2133",
  "/js/admin/formatters.js?release=20261219-aeris-task58-rc1": "5b34d8ba21bc7dd2ca6b843d869f5bb369a576d548aba4d8afa27a874e420427",
  "/tools.js?release=20261219-aeris-task58-rc1": "a7c37851d76b1312b3349206a21a48c6e32585452bf224f430908878736823e0",
  "/js/tools/catalog.js?release=20261219-aeris-task58-rc1": "ed735f7618eec3a99debfb9440c0748e841db525c62816d64383431dbbac7e6c",
  "/js/tools/file.js?release=20261219-aeris-task58-rc1": "d55fb514498005899ae56509f04a6c8a6efad264d038ea9de19bbd620e93d407",
  "/js/tools/image.js?release=20261219-aeris-task58-rc1": "346480b386a3152fe765f0358d04977c3f1e87e125bd4b6f79b6d043731d372e",
  "/js/tools/random.js?release=20261219-aeris-task58-rc1": "103a30ce63f5424f8aad7b2266b7d947878823e72e963229fe77fd2bc509ad15",
  "/js/tools/runner.js?release=20261219-aeris-task58-rc1": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261219-aeris-task58-rc1": "49477fc3e5bed5030b73572b65f6855c6d1714f025d69689a355d6d0b55f7aab",
  "/js/tools/text.js?release=20261219-aeris-task58-rc1": "3b742a64267b04cf9bb57114ec52d80215deb5b9a65784d141228eda1bce1254",
  "/workflows.js?release=20261219-aeris-task58-rc1": "4a632d57ff180880477d28dc8e471b3d8721bfc914dc2026b8726b56ec1e5419",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261219-aeris-task58-rc1": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261219-aeris-task58-rc1": "d2d6ac119cdc8dd7e1cab987a3a1bf721978abed42c5dfa1d4e7df87076d0bc6",
  "/js/core/feature-console.js?release=20261219-aeris-task58-rc1": "ddd3cb15d8e89f3aea1c2b6f216d4be4fdf106063d13ad9ab6e429ea6f8869a9",
  "/js/core/startup.js?release=20261219-aeris-task58-rc1": "76d8ddab0ee3dbe4261e53a72677be00830da366de9873e832c546987abfda51",
  "/js/core/home-widget-layout.js?release=20261219-aeris-task58-rc1": "0cf7a5b9633be70db0031c6342170bd8a3769d3dd62b815b92c4dd8b01a013c8",
  "/js/core/home-widgets.js?release=20261219-aeris-task58-rc1": "4f8cff3ec9d3c3559cd81d921255dc00087de70b5885fb1ef0885545e1a9a8f9",
  "/js/core/home-widget-data.js?release=20261219-aeris-task58-rc1": "e9c5853460a418ab6196886628878500fda0945174bded90c1f3f83ec1c0f9d7",
  "/js/transfer/upload-part.js?release=20261219-aeris-task58-rc1": "4f11199bd1dd20da3a50a727646067bcd741072c5d06b7df3a8dab6344e75da5",
  "/js/core/lazy-controller.js?release=20261219-aeris-task58-rc1": "05e1e819793b8230383baf3e10cc21ea3a777f94845389f411500fbfdf1695fd",
  "/js/core/parked-rows.js?release=20261219-aeris-task58-rc1": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261219-aeris-task58-rc1": "77ba56fd8ea49bb8590d01f3b5d5ca64a95ddbe7aadd8e9561d93e7aeaf20a56",
  "/js/finance/format.js?release=20261219-aeris-task58-rc1": "0874a554a86a3ad744ed46a2fb2242c9ae34a164cb19ba6977263579a2bfa6b1",
  "/js/tools/digest-worker.js?release=20261219-aeris-task58-rc1": "82ce5d9c46674677711f3e18485874e523281b78b161b87591c0c606b2d756dc",
  "/js/language/wrong-review.js?release=20261219-aeris-task58-rc1": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task58-rc1": "ef7eb7e3780dca197eb12bc1df938fab71ef45ee94457b32f6fcf4cb2f7fab0b",
  "/js/finance/money.js?release=20261219-aeris-task58-rc1": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261219-aeris-task58-rc1": "9fda4b844127a0fe73cbde401e444f8ae1be7e789cdea22c1de166c3ce99e11d",
  "/js/account/policy-page.js?release=20261219-aeris-task58-rc1": "7f2827a4728a55330c5941549450bf77264dbea5625fd14efde602d605887797",
  "/js/account/policy-version.js?release=20261219-aeris-task58-rc1": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261219-aeris-task58-rc1": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261219-aeris-task58-rc1": "3326c7ef6741154a47d95516af2b3e4dc135ce6c9a287ab9b19ea56c5b8797d8",
  "/js/core/home-preferences.js?release=20261219-aeris-task58-rc1": "985d29d4e990293999f5ad53eba42e5913bb9cde41f37092d167cc6e1272ffe8",
  "/js/core/home-floating.js?release=20261219-aeris-task58-rc1": "adeb03b0baa0d4141e98815a1459ef97ad48df575f8bc5308279d19e0941a962",
  "/js/tools/room-store.js?release=20261219-aeris-task58-rc1": "8876589696be7cd4919434abf1ebe5100c863433bdbd2c130175404b7f440aca",
  "/js/tools/room-client.js?release=20261219-aeris-task58-rc1": "375bfa11b028b0b4c8b6bbf866c097baafc933981519eb30bc5f935cd144613f",
  "/js/tools/room-crypto.js?release=20261219-aeris-task58-rc1": "112c9d5c11d0e0ab1d729801e5abd3dc3c9e34888fad0fb12049a40ee87a5679",
  "/js/tools/room-media.js?release=20261219-aeris-task58-rc1": "6c123be0e249e469508906927c22299f2f1cb1fb06d8899ff428f0b1f0d6695b",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task58-rc1": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261219-aeris-task58-rc1": "bb58b909eaf9ff575306f93b8d47da30245f6ffdb574e6fc7ac8762dce05a55d",
  "/js/language/study-plan.js?release=20261219-aeris-task58-rc1": "997378f57730bea0f4623b0db6fab6ca7074d4469e0c1e77ce40771b3c24e1ef",
  "/js/language/study-planner-view.js?release=20261219-aeris-task58-rc1": "c02334862807e2ea50e59b5e5dd020694e7d0a768190f8b0fe0cde1098c2a7ff",
  "/js/tools/share-viewer.js?release=20261219-aeris-task58-rc1": "f523ad471b52d7b2dd625b15b01ed78b650bee79a1addd6ce2d380eefb36f97e",
  "/share-entry.js?release=20261219-aeris-task58-rc1": "4215f0bad274c9c64cc5056288dbddf392c382c8c760668281c6797daee97239",
  "/js/language/pk.js?release=20261219-aeris-task58-rc1": "6bc6706a9324552a87444babddc4ff327b972e5e004a8de9a6fd8853fe13b65f",
  "/js/tools/workflow-rule.js?release=20261219-aeris-task58-rc1": "b78246c1cd96f8dac85dca08c1de2650c947dc61de976d813997fa2b5ff06f66",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task58-rc1": "f55aecce13554b07223ad2b89a362e0283cd32893ebd6d3ceaca1a9fb9585c6c",
  "/js/account/event-copy.js?release=20261219-aeris-task58-rc1": "bdb988f90d9b2d865923806bb990dd1cbbfcf5a58d024130aa8d2e11972e0a67",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task58-rc1": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261219-aeris-task58-rc1": "04acf6668035557d9071b6392af6f46ee1760d3e2d72aeb72744ffc00c868ab3",
  "/js/core/messages.js?release=20261219-aeris-task58-rc1": "bfcdc99c1290fcae3050723f48395af39d1b27cc8b67c90c000dd8147194ec2f",
  "/js/core/language-preference.js?release=20261219-aeris-task58-rc1": "e02b2d6a4288078cdee62acb4a2f64d12d625874d7af3f002f5c4da83400cab9",
  "/js/core/i18n.js?release=20261219-aeris-task58-rc1": "4bfd8fc7a465e84f1680c230048d1a3c0498e87019ffc2a9abf89f481c3c6786",
  "/js/account/backup-envelope.js?release=20261219-aeris-task58-rc1": "7cd508a8e7559cdb30bb58c8a15ab4fae3af5c8e35986ee86fc41f64b33e337c",
  "/js/account/security-copy.js?release=20261219-aeris-task58-rc1": "408b80bf43f2c1aa30f9476eec52efa4ece3843e29339b87429d106cb53cf092",
  "/js/account/site-messages.js?release=20261219-aeris-task58-rc1": "ca2bc265aed61e8f50e85be64e5f5d0e6f343de77565deb427c5efafba047867",
  "/js/admin/console.js?release=20261219-aeris-task58-rc1": "480b067e3ec152828695d90f1aba53732e8880c5d5f7870ed9a665e1337d6ebf",
  "/js/core/html.js?release=20261219-aeris-task58-rc1": "2e58d0cc769cae7239a37731fe7bae080503b4fb7df170d97cf2704f46c60944",
  "/js/core/messages/access.js?release=20261219-aeris-task58-rc1": "6816e2b9830e761e88e72029b77e4834a15a09cde843c15969c13d86c18baf73",
  "/js/core/messages/admin.js?release=20261219-aeris-task58-rc1": "13c6189cda1c38446f0839ad2c1e76e9c6cade9d632309835cd78c5d57b31d48",
  "/js/core/messages/checkout.js?release=20261219-aeris-task58-rc1": "5e2762813e0e95a0b8cd730fec12730617a119958306df68bbb204176be82985",
  "/js/core/messages/extensions.js?release=20261219-aeris-task58-rc1": "b398fc3de36ada2475fd1d85a21e808bce847b5a471c234ef4dcf65571fa3fcd",
  "/js/core/messages/journey.js?release=20261219-aeris-task58-rc1": "118b1b8878b5e4d60ecb7f8c94ea58470ba8fddbd0e396ef5ab03c38e04849fc",
  "/js/core/messages/navigation.js?release=20261219-aeris-task58-rc1": "56166e98e0516cef8d28ac4eec7d119fd1e7f7f772b61c70e05a7d4d469d117f",
  "/js/core/messages/operations.js?release=20261219-aeris-task58-rc1": "7845067f59a326baa6480e59c3f018fe5a5d0c1da148c5bb550d6f0ea0faf8d5",
  "/js/core/messages/practice.js?release=20261219-aeris-task58-rc1": "2e4d9ded066b7e1af0b0d5b5f926ecd80e7fc736205465b0559a18c03418a894",
  "/js/core/messages/records.js?release=20261219-aeris-task58-rc1": "dc14ba486e8da5bd2ae11b69e610475dbcf328f2ecf05adcb036dd277dad070a",
  "/js/core/messages/toolbox.js?release=20261219-aeris-task58-rc1": "54ee3bc0d38f95e6c06665525a940e966d6713188f1e2308e5d9ff297ce310a6",
  "/js/core/messages/validation.js?release=20261219-aeris-task58-rc1": "742ab63aaccb4b5a4042e1081d3791c67a036d203a57bbf56af35f918d3a5e2f",
  "/js/core/offline-recovery.js?release=20261219-aeris-task58-rc1": "ca6a3ac5844c7b19b32a2c5329970b8ebe05c0f07f7d22d359e515d882906779",
  "/js/core/product-feedback.js?release=20261219-aeris-task58-rc1": "4f9dcb91871d3c6ea7cab21d370ee50524475d9e990e08d04b53288bc10f3bb1",
  "/js/core/public-trial.js?release=20261219-aeris-task58-rc1": "1c63a35d8e440d1db4bb7c82a50440a959c29f44c73c14faedaf248f63e5b161",
  "/js/core/release-notes.js?release=20261219-aeris-task58-rc1": "872fe67088ae6c6b978ee78c69f71184b44e0b8be703696039122eecb7f38c49",
  "/js/finance/ledger-model.js?release=20261219-aeris-task58-rc1": "139e9d0979f18d1dbb7cec4598331953d8894756010e1c9bdb96f77085fc7711",
  "/js/language/practice.js?release=20261219-aeris-task58-rc1": "bb3accc14ff66f67132a4e9565afab8d1f1fde8f90c640555c9af7991b87563b",
  "/js/language/review.js?release=20261219-aeris-task58-rc1": "41ab91959ccb6573cce5343e970140cbfc4f3db0d98b5b5458b776772f8ca548",
  "/js/language/session-storage.js?release=20261219-aeris-task58-rc1": "cbdda02e4594d48e0d41aec8c7a0304c2d7453eeb4b3bb329bf160043014970e",
  "/js/language/study-dashboard.js?release=20261219-aeris-task58-rc1": "933f849783b373030e8b9f33a69f5f1e044ceb4a269d3b80fbb3ca3756badcc3",
  "/js/language/sync-controller.js?release=20261219-aeris-task58-rc1": "6a14181dcc38dc73404a8ea0e3b97c84d4f0073f9ff869fce3c9f310df12149b",
  "/js/membership/checkout.js?release=20261219-aeris-task58-rc1": "94483815c9eb184cb12fa96da1b7e09ca7b32a1ba43d3a54a879ef682628fb6c",
  "/js/tools/file-image-view.js?release=20261219-aeris-task58-rc1": "ac9381f1063d5d93c2b8088057ed418cd7ded519973dbae232ef16c028f28299",
  "/js/tools/random-view.js?release=20261219-aeris-task58-rc1": "1b1e54d0189ec5c9ab44ed691a3b315f18d16826b71da97bf9a06e0f9c29b914",
  "/js/tools/text-view.js?release=20261219-aeris-task58-rc1": "f14332756b095ad899c4aa618b597d6e7a13ce43d82136e98996a4a30e372147",
  "/js/tools/workflow-edges.js?release=20261219-aeris-task58-rc1": "73ce3410cb61fb2ddc09f252eff3d346c798ecdf8279d1c83cc2df5c4e91b748",
  "/js/tools/workflow-input.js?release=20261219-aeris-task58-rc1": "6bc75ef24d14fbd568bb459ea07d794d879605553869ba319888389b985c83de",
  "/js/tools/workflow-output.js?release=20261219-aeris-task58-rc1": "4219830066b4391ca7f7a67036c3f407c183b1b8285b611ab543d3b42e59e7dd",
  "/js/tools/workflow-runner.js?release=20261219-aeris-task58-rc1": "06036f3a9718e1d7aff3fb083db27be63f794162d9c279e9fdb6e83c2dbc5889",
  "/js/tools/workflow-schema.js?release=20261219-aeris-task58-rc1": "f69f747aac8eb4602a489cdc9e08a2ee6b09d0f8969ad01c707c4fd3b56ebf90",
  "/js/transfer/queue.js?release=20261219-aeris-task58-rc1": "806ad0e094c879242b7b4be97f598c39d5021e516e8b2b9712c8f5e8da96c5ca",
  "/js/core/entry-guard.js?release=20261219-aeris-task58-rc1": "c7b18569fbbbd0ef79ce1fc90671ff36eadc0c82daf6a8c24b6c78935a26fc17",
  "/assets/knowledge.css?release=20261219-aeris-task58-rc1": "7215540826736af0699450ebde1641a5a97c9c24a6e4b4046afc60bbe7a58ec7",
  "/assets/curriculum.css?release=20261219-aeris-task58-rc1": "6c1311a82a9d6bcd95eb388d855ed63777b057e18ccfda58d94378a975952285",
  "/assets/profile.css?release=20261219-aeris-task58-rc1": "832612419e4af339c82b60637f2c9db88fefdd3e36ba762f00c3a951ed122740"
});
const PUBLICATION_HASH = "08cf8f4fe7a898688dd5a09fb0a02ee1fe7727e659ab607cd94fa3e0cd551872";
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
