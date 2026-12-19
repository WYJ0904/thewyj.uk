const CACHE = "wyj-shell-20261219-aeris-task59-status-es-modules";
const RELEASE = "20261219-aeris-task59-status";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261219-aeris-task59-status",
  "/product-ui.css?release=20261219-aeris-task59-status",
  "/design-system.css?release=20261219-aeris-task59-status",
  "/public-experience.css?release=20261219-aeris-task59-status",
  "/workspace-experience.css?release=20261219-aeris-task59-status",
  "/spatial-experience.css?release=20261219-aeris-task59-status",
  "/changelog.js?release=20261219-aeris-task59-status",
  "/learning-sync.js?release=20261219-aeris-task59-status",
  "/app.js?release=20261219-aeris-task59-status",
  "/js/core/api.js?release=20261219-aeris-task59-status",
  "/js/core/changelog.js?release=20261219-aeris-task59-status",
  "/js/core/capabilities.js?release=20261219-aeris-task59-status",
  "/js/core/config.js?release=20261219-aeris-task59-status",
  "/js/core/router.js?release=20261219-aeris-task59-status",
  "/js/core/session.js?release=20261219-aeris-task59-status",
  "/js/core/storage.js?release=20261219-aeris-task59-status",
  "/js/core/ui.js?release=20261219-aeris-task59-status",
  "/js/core/design-system.js?release=20261219-aeris-task59-status",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task59-status",
  "/js/core/download.js?release=20261219-aeris-task59-status",
  "/js/core/perf.js?release=20261219-aeris-task59-status",
  "/js/core/motion.js?release=20261219-aeris-task59-status",
  "/js/core/keyed-list.js?release=20261219-aeris-task59-status",
  "/js/core/public-experience.js?release=20261219-aeris-task59-status",
  "/favicon.ico?release=20261219-aeris-task59-status",
  "/assets/brand/favicon-32.png?release=20261219-aeris-task59-status",
  "/assets/brand/apple-touch-icon.png?release=20261219-aeris-task59-status",
  "/assets/brand/aeris-maskable-512.png?release=20261219-aeris-task59-status",
  "/assets/brand/aeris-lockup.png?release=20261219-aeris-task59-status",
  "/icon-192.png?release=20261219-aeris-task59-status",
  "/icon-512.png?release=20261219-aeris-task59-status",
  "/js/finance/app.js?release=20261219-aeris-task59-status",
  "/js/finance/candidates.js?release=20261219-aeris-task59-status",
  "/js/finance/disclosure.js?release=20261219-aeris-task59-status",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task59-status",
  "/js/transfer/app.js?release=20261219-aeris-task59-status",
  "/js/transfer/updates.js?release=20261219-aeris-task59-status",
  "/js/language/achievements.js?release=20261219-aeris-task59-status",
  "/js/language/history.js?release=20261219-aeris-task59-status",
  "/js/language/pdf.js?release=20261219-aeris-task59-status",
  "/js/language/mastery.js?release=20261219-aeris-task59-status",
  "/js/language/mastery-state.js?release=20261219-aeris-task59-status",
  "/js/language/mastery-journal.js?release=20261219-aeris-task59-status",
  "/js/language/quiz.js?release=20261219-aeris-task59-status",
  "/js/language/speech.js?release=20261219-aeris-task59-status",
  "/js/language/speech-rate.js?release=20261219-aeris-task59-status",
  "/js/language/sync-adapter.js?release=20261219-aeris-task59-status",
  "/js/language/wrong-book.js?release=20261219-aeris-task59-status",
  "/js/membership/account.js?release=20261219-aeris-task59-status",
  "/js/membership/plans.js?release=20261219-aeris-task59-status",
  "/js/membership/recharge.js?release=20261219-aeris-task59-status",
  "/js/admin/formatters.js?release=20261219-aeris-task59-status",
  "/tools.js?release=20261219-aeris-task59-status",
  "/js/tools/catalog.js?release=20261219-aeris-task59-status",
  "/js/tools/file.js?release=20261219-aeris-task59-status",
  "/js/tools/image.js?release=20261219-aeris-task59-status",
  "/js/tools/random.js?release=20261219-aeris-task59-status",
  "/js/tools/runner.js?release=20261219-aeris-task59-status",
  "/js/tools/temporary.js?release=20261219-aeris-task59-status",
  "/js/tools/text.js?release=20261219-aeris-task59-status",
  "/workflows.js?release=20261219-aeris-task59-status",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261219-aeris-task59-status",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261219-aeris-task59-status", "/js/core/feature-console.js?release=20261219-aeris-task59-status");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261219-aeris-task59-status");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261219-aeris-task59-status");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261219-aeris-task59-status", "/js/core/home-widget-data.js?release=20261219-aeris-task59-status");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261219-aeris-task59-status");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261219-aeris-task59-status", "/js/core/parked-rows.js?release=20261219-aeris-task59-status", "/js/core/dashboard.js?release=20261219-aeris-task59-status", "/js/finance/format.js?release=20261219-aeris-task59-status", "/js/tools/digest-worker.js?release=20261219-aeris-task59-status");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261219-aeris-task59-status",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task59-status",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261219-aeris-task59-status"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261219-aeris-task59-status", "/js/account/policy-page.js?release=20261219-aeris-task59-status", "/js/account/policy-version.js?release=20261219-aeris-task59-status", "/js/account/password-policy.js?release=20261219-aeris-task59-status", "/js/account/password-fields.js?release=20261219-aeris-task59-status"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261219-aeris-task59-status", "/js/core/home-floating.js?release=20261219-aeris-task59-status"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261219-aeris-task59-status",
  "/js/tools/room-client.js?release=20261219-aeris-task59-status",
  "/js/tools/room-crypto.js?release=20261219-aeris-task59-status",
  "/js/tools/room-media.js?release=20261219-aeris-task59-status",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task59-status",
  "/js/tools/room.js?release=20261219-aeris-task59-status",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261219-aeris-task59-status",
  "/js/language/study-planner-view.js?release=20261219-aeris-task59-status",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261219-aeris-task59-status",
  "/share-entry.js?release=20261219-aeris-task59-status",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261219-aeris-task59-status"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261219-aeris-task59-status",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task59-status",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261219-aeris-task59-status",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task59-status",
  "/js/core/locale.js?release=20261219-aeris-task59-status",
  "/js/core/messages.js?release=20261219-aeris-task59-status",
  "/js/core/language-preference.js?release=20261219-aeris-task59-status",
  "/js/core/i18n.js?release=20261219-aeris-task59-status",
];
const TASK54_SHELL = [
  "/js/account/backup-envelope.js?release=20261219-aeris-task59-status",
  "/js/account/security-copy.js?release=20261219-aeris-task59-status",
  "/js/account/site-messages.js?release=20261219-aeris-task59-status",
  "/js/admin/console.js?release=20261219-aeris-task59-status",
  "/js/core/html.js?release=20261219-aeris-task59-status",
  "/js/core/messages/features.js?release=20261219-aeris-task59-status",
  "/js/core/messages/operations.js?release=20261219-aeris-task59-status",
  "/js/core/messages/services.js?release=20261219-aeris-task59-status",
  "/js/core/messages/workspace.js?release=20261219-aeris-task59-status",
  "/js/core/offline-recovery.js?release=20261219-aeris-task59-status",
  "/js/core/product-updates.js?release=20261219-aeris-task59-status",
  "/js/core/public-trial.js?release=20261219-aeris-task59-status",
  "/js/finance/ledger-model.js?release=20261219-aeris-task59-status",
  "/js/language/practice.js?release=20261219-aeris-task59-status",
  "/js/language/review.js?release=20261219-aeris-task59-status",
  "/js/language/session-storage.js?release=20261219-aeris-task59-status",
  "/js/language/study-dashboard.js?release=20261219-aeris-task59-status",
  "/js/language/sync-controller.js?release=20261219-aeris-task59-status",
  "/js/membership/checkout.js?release=20261219-aeris-task59-status",
  "/js/tools/file-image-view.js?release=20261219-aeris-task59-status",
  "/js/tools/random-view.js?release=20261219-aeris-task59-status",
  "/js/tools/text-view.js?release=20261219-aeris-task59-status",
  "/js/tools/workflow-edges.js?release=20261219-aeris-task59-status",
  "/js/tools/workflow-io.js?release=20261219-aeris-task59-status",
  "/js/tools/workflow-runner.js?release=20261219-aeris-task59-status",
  "/js/transfer/queue.js?release=20261219-aeris-task59-status",
];
const TASK57_SHELL = [
  "/js/core/entry-guard.js?release=20261219-aeris-task59-status",
  "/assets/knowledge.css?release=20261219-aeris-task59-status",
  "/assets/curriculum.css?release=20261219-aeris-task59-status",
  "/assets/profile.css?release=20261219-aeris-task59-status",
];
const TASK59_SHELL = ["/js/core/status-capsule.js?release=20261219-aeris-task59-status"];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL, ...TASK54_SHELL, ...TASK57_SHELL, ...TASK59_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "a1a4c43b315f996085802c8888cfdd04eeb2c3edb3a527af81452e3c5e3f6ed7",
  "/index.html": "a1a4c43b315f996085802c8888cfdd04eeb2c3edb3a527af81452e3c5e3f6ed7",
  "/styles.css?release=20261219-aeris-task59-status": "cb4dad7abefb9fbf6af98fd4777b810d191c4bb34cea4fda0b5e8378838e217e",
  "/product-ui.css?release=20261219-aeris-task59-status": "f0f79ff3c9d7bbb92d9bc6fc81969f1080e4a73b5c9e9ec4dd87bf0eec45b18e",
  "/design-system.css?release=20261219-aeris-task59-status": "a9fd3c982b960bcd1d3f773237e45c4a240ead20abf3375e2449c7c73cac6822",
  "/public-experience.css?release=20261219-aeris-task59-status": "2535d483b0be92884dd4b8f590d5a6f3edc0b2796da24337b123c64be595b77c",
  "/workspace-experience.css?release=20261219-aeris-task59-status": "4db8c6bc07c7bb2a78d3956aafe0e9ec95cfbb5752124fd4cb9c39424b0a568f",
  "/spatial-experience.css?release=20261219-aeris-task59-status": "58a8c0c0dc1a823db654f3f7b6b885b2a75e5032411ed51b779f7bb3b12927f4",
  "/changelog.js?release=20261219-aeris-task59-status": "e998d5b76eb8607b80846a7cd7675179d25cf58798a08766818c4b7aa8f6a1bf",
  "/learning-sync.js?release=20261219-aeris-task59-status": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261219-aeris-task59-status": "2f349a18b75c6a618d2e8a120d08ca630fdd4f38f9015589a36ae79803dd86c2",
  "/js/core/api.js?release=20261219-aeris-task59-status": "174f08c8d96e7041f2ed43694df450fdef9f4c4865a75c83c6db20ecd5ac0860",
  "/js/core/changelog.js?release=20261219-aeris-task59-status": "bf9d3f4d03e21e89feb92426259ddf597146f078df49c9e429b15fd2a705a0d9",
  "/js/core/capabilities.js?release=20261219-aeris-task59-status": "43a2a0e7b525df65da691215c55b43040241e22a0086ece181c93ca1062e89af",
  "/js/core/config.js?release=20261219-aeris-task59-status": "3e03a03d51a51bc5255b9c7bc862b3746fbf1731e9e73618f11ba8cc123fa76d",
  "/js/core/router.js?release=20261219-aeris-task59-status": "706e76374c3253686669233aba056caf3052bd44a37f0250e67ae87e3f968bbb",
  "/js/core/session.js?release=20261219-aeris-task59-status": "f62f5c3409d0129f449c6657b28a24dcca4d14f4971eff41fc79f14dc0d4bd87",
  "/js/core/storage.js?release=20261219-aeris-task59-status": "b77c884caaf22cafb26b3aa204d7b5c066b2ec14a902f317b56e446831cc19b3",
  "/js/core/ui.js?release=20261219-aeris-task59-status": "e40c935dd8e3e2751658b85a20aadf6e4410a00cbedc8d30f5aca5885c7d85ab",
  "/js/core/design-system.js?release=20261219-aeris-task59-status": "43da88b9144bf84678e6daf3aa4b4c0575811976354a72091275ab8816d918d3",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task59-status": "b850a998a9cc582b14102c8542c04f1fa0ef69eacf409dc7cde5d21b65c68244",
  "/js/core/download.js?release=20261219-aeris-task59-status": "3a5a937bc744fa7113b8fd90fa9e3764a18d0cc37becf3c373d11e1f5b8c1b0c",
  "/js/core/perf.js?release=20261219-aeris-task59-status": "fae94fa996349c849817be713a4c19e37be9f097a2f86c4841db5ffbb9c0dc46",
  "/js/core/motion.js?release=20261219-aeris-task59-status": "a585d7abe7be3627d817f68d5e8b75a0823a45bb5167dd4cbba25ac26479c559",
  "/js/core/keyed-list.js?release=20261219-aeris-task59-status": "9df385e92bdb3fa68e71ec15e6233a312fdf745ba4d4b0c0ef561d04ee98c40a",
  "/js/core/public-experience.js?release=20261219-aeris-task59-status": "9058767df3c8aad9d0b48172f98e3c5bd41069decf61d3efd4bef676ff590824",
  "/js/finance/app.js?release=20261219-aeris-task59-status": "08f902da9405b24375393bca157da463dbe6a483a0bdc6decc7ade68b2be814e",
  "/js/finance/candidates.js?release=20261219-aeris-task59-status": "ce9ce52bd4442116da188945d19aa3edcaa0ceea0a46eff575b333305d200d1f",
  "/js/finance/disclosure.js?release=20261219-aeris-task59-status": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task59-status": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261219-aeris-task59-status": "b04ddc7bde1f7054fd72cdfca310c34fd43a2eb48098bdd4b9360b9f11361718",
  "/js/transfer/updates.js?release=20261219-aeris-task59-status": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261219-aeris-task59-status": "7b790e37b6b953fc1c1d2b2a5c03e8dd04ad6c079f6b4a756dfeee868e068a2c",
  "/js/language/history.js?release=20261219-aeris-task59-status": "de11ccccab4254675376441ecd5b259664263d5337bd9254a1a67725be494444",
  "/js/language/pdf.js?release=20261219-aeris-task59-status": "d3c14696b5b58cb92c2341fa1e897c643d81feac02160371f068312c3654aeff",
  "/js/language/mastery.js?release=20261219-aeris-task59-status": "5c3c5f2339b430b313e5b52aab29edbfb76a5e566dd37786b735d79961793d62",
  "/js/language/mastery-state.js?release=20261219-aeris-task59-status": "79e14793fbe4f0a679e292fd1caa9aeae0a4ecd555e139748b05650ec58c495e",
  "/js/language/mastery-journal.js?release=20261219-aeris-task59-status": "bcd7426cfb84bff464234450afb61918352541fc1d1451f0f2b1243d207beadc",
  "/js/language/quiz.js?release=20261219-aeris-task59-status": "ad4984b41a137f9493088089ed7cffa71c07d7ac5ad41810e5a941ea1d68cc07",
  "/js/language/speech.js?release=20261219-aeris-task59-status": "58bed4209a694d0acd9d7d9f90b3682b6568ac16013a8627ff28d7a935ec299d",
  "/js/language/speech-rate.js?release=20261219-aeris-task59-status": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261219-aeris-task59-status": "6bb1a58912e80bba4e33f839c418041e1430bf981f2dcb434f81a1e82fa50d62",
  "/js/language/wrong-book.js?release=20261219-aeris-task59-status": "55f8f432db3470a3c98e4b97101ebae2f54f633e9ecc2bff5dc40fe0cfc797d1",
  "/js/membership/account.js?release=20261219-aeris-task59-status": "ca18002c94b090e2e233b10e35d2796158111be4211fe8cccfe1326ac7d1c938",
  "/js/membership/plans.js?release=20261219-aeris-task59-status": "59acebb5302c2b01fab1879db6162e3c19a87ea8081630e0515ede8ec8cb5d86",
  "/js/membership/recharge.js?release=20261219-aeris-task59-status": "64a982287fe0eefff98fd2f503a1bf66371098b5253443033a08ba10d1d35629",
  "/js/admin/formatters.js?release=20261219-aeris-task59-status": "f16cdd959d9a5d764486605a906b112529a8dce2ccd8f6fcb51f1b24a68714d4",
  "/tools.js?release=20261219-aeris-task59-status": "c842eade86f68c2fcf0ab2e50bbb7d3e9067be41b8e00aa53670123b7e7272f2",
  "/js/tools/catalog.js?release=20261219-aeris-task59-status": "70265d6bde415cb357bc11922b3d7178e7ab72008c9cd9bc7dfa9f058bdd0707",
  "/js/tools/file.js?release=20261219-aeris-task59-status": "973ffe17f7ad59b3e39098ede7cab45a396163a7a453b0b121fc49b58492df3f",
  "/js/tools/image.js?release=20261219-aeris-task59-status": "89fc285d487173424d4d4ab8f4958e975928d7acd0d696d141872301be5b9269",
  "/js/tools/random.js?release=20261219-aeris-task59-status": "e9fa4a5133901cd3c02e1aadca0bddad77b9ebeb58f5bfbdf89e0dda908fbf3c",
  "/js/tools/runner.js?release=20261219-aeris-task59-status": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261219-aeris-task59-status": "0c1fb41030ec679972de30c940333d8890811392806bfecd242661d3dd36ebc1",
  "/js/tools/text.js?release=20261219-aeris-task59-status": "fc3d22d8d3677b3e23bb8ea48243cfec9a3db17b969cf00de8c85cba53716ce5",
  "/workflows.js?release=20261219-aeris-task59-status": "b13779f79cb7f3f1a6d970f83f0b1b5414d2476afe0e24548fd139ce405a28b2",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261219-aeris-task59-status": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261219-aeris-task59-status": "dd7d68fb7479e75f9975887ee41a1e6ea10435cbb53ee1840218ecf4b409e510",
  "/js/core/feature-console.js?release=20261219-aeris-task59-status": "31840938d6faec8c178c12d2f60524617758aa43cbb1ae0c68228d41048855ec",
  "/js/core/startup.js?release=20261219-aeris-task59-status": "8b3951ff90f7e881114d95c6b828281ef02746e9d02f11c1b0269bc7ed31d586",
  "/js/core/home-widget-layout.js?release=20261219-aeris-task59-status": "ea26cdcd9bf35e4fe81918a969464e47928a9c4c234684771a895570f8a48427",
  "/js/core/home-widgets.js?release=20261219-aeris-task59-status": "f6353d166fb6ba1ba968d995557947becc1802b7e9c9b6687b122fe11a8ab9ad",
  "/js/core/home-widget-data.js?release=20261219-aeris-task59-status": "17874b4965c53c3020cbbc2a60d1135270a240f07bec2d101881a1e3a18df868",
  "/js/transfer/upload-part.js?release=20261219-aeris-task59-status": "e5eda775c6964044a0028acfdbb2c8428dcd672b3ef103eba25657d682fc50e2",
  "/js/core/lazy-controller.js?release=20261219-aeris-task59-status": "05e1e819793b8230383baf3e10cc21ea3a777f94845389f411500fbfdf1695fd",
  "/js/core/parked-rows.js?release=20261219-aeris-task59-status": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261219-aeris-task59-status": "f5200f15c02c165b83a7b15b31794e730bc0368045bb4270d2f3a88e2ad36d6a",
  "/js/finance/format.js?release=20261219-aeris-task59-status": "a49bd682c00cd8a4b76fe6290fd85dcd881e25a73a114066800200d3b737613c",
  "/js/tools/digest-worker.js?release=20261219-aeris-task59-status": "bf183cf393dbf2f2e172ae882df68b9ebf9a53eda23ac74d08aa55c2a4490389",
  "/js/language/wrong-review.js?release=20261219-aeris-task59-status": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task59-status": "5345a5cbc11f8e8fd78ce6afc599600297ce18f2799fb4773709190d7415c838",
  "/js/finance/money.js?release=20261219-aeris-task59-status": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261219-aeris-task59-status": "a27caa95357247e85992eda5dce4302b8fc48259840e93c37a198a28cae09e85",
  "/js/account/policy-page.js?release=20261219-aeris-task59-status": "ba467244d2546f25b66808bf9f19539485f8aaf6478dd8be3cc7ae5068a38444",
  "/js/account/policy-version.js?release=20261219-aeris-task59-status": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261219-aeris-task59-status": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261219-aeris-task59-status": "fe38b8f5bfcabd98e78375720bbe1cac6fcb62ba1ea15e4e1d8a3f9bd7124d57",
  "/js/core/home-preferences.js?release=20261219-aeris-task59-status": "265ee90b50bb1e49450d6df122e355caa3d8b3d801e1014924b24de12246efec",
  "/js/core/home-floating.js?release=20261219-aeris-task59-status": "72541a3714e384fc753aee8e8858cb4e05e6730f9862d48e5c69619c24899517",
  "/js/tools/room-store.js?release=20261219-aeris-task59-status": "37338c21a5f0dca0fe82a505be9e4f9fe803fdc56ca6b19a265b91c5739d9c1b",
  "/js/tools/room-client.js?release=20261219-aeris-task59-status": "bb58da11be5c8f870984866ad62829a5520865e9215d8b620b32eb77bc1c24e1",
  "/js/tools/room-crypto.js?release=20261219-aeris-task59-status": "0b414ecee90c9b8eb5ab4cdc26d7466ca258b129609395f8970bc7c01a46b20b",
  "/js/tools/room-media.js?release=20261219-aeris-task59-status": "85d9fa7c90d5818d6db78b20fc27da624d9c20e336b9fd35203e9e8a2c1c4698",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task59-status": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261219-aeris-task59-status": "d33e83ab263fb4ee650ed2a405f3948b636d06c753dc7149396eb573e9840317",
  "/js/language/study-plan.js?release=20261219-aeris-task59-status": "9bae5e09c0f9d2e6f7101653cc340e4ef37ec23fff0315a349ba1c83d11d6b9d",
  "/js/language/study-planner-view.js?release=20261219-aeris-task59-status": "f47d6c5126ecc47dc9ceb043284ba7d0680018121c51585240a792810af03a76",
  "/js/tools/share-viewer.js?release=20261219-aeris-task59-status": "03e2fd78b57017b3e358e248369683335cac8f9c76869869a105268587c72ae8",
  "/share-entry.js?release=20261219-aeris-task59-status": "6839d5a112c890d022484d1d74643c027098dae35fc413ef3f8b330e3d8feff7",
  "/js/language/pk.js?release=20261219-aeris-task59-status": "aee06f81d591256cfa58bd5e2921779a479e3da5002e7851c80cac29aa7a4d5c",
  "/js/tools/workflow-rule.js?release=20261219-aeris-task59-status": "28d6a2f060fbda0c2bd55c6d5f5d349767d87f7cefa0f8ec0759b87e1bca39d8",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task59-status": "12f9d58302fc6abff5ac2afee8d2cf3f2e4ee31b6a17c1450e85764b253d2fbe",
  "/js/account/event-copy.js?release=20261219-aeris-task59-status": "f01574c9352f6c4ecd976dab5a81d6b2ffb0075a0a13413790e8c9260e80a792",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task59-status": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261219-aeris-task59-status": "04acf6668035557d9071b6392af6f46ee1760d3e2d72aeb72744ffc00c868ab3",
  "/js/core/messages.js?release=20261219-aeris-task59-status": "6c35ec3501238887e85ad1592f506a16651eed47ad18af0e1b3d451ec6bca69a",
  "/js/core/language-preference.js?release=20261219-aeris-task59-status": "e3f13e2d63cdb592d7d4671099b14407515d5885e07ed1c9ab04dba1c83b6db2",
  "/js/core/i18n.js?release=20261219-aeris-task59-status": "3578dd16a71d1b430cd62fa6719622c92130415d16b960ec21616738f4d94f63",
  "/js/account/backup-envelope.js?release=20261219-aeris-task59-status": "279617f51d6d20ec80df687d909caa1088460d462f3af33a6057f0c5f38782b7",
  "/js/account/security-copy.js?release=20261219-aeris-task59-status": "399d24199ab0936cf119acaa806c86a8fcfbb69107240144218e54c62b4bb857",
  "/js/account/site-messages.js?release=20261219-aeris-task59-status": "073c467ae0ccc773281eac5f08c5b38f94814b91887892a5247119240b0621b7",
  "/js/admin/console.js?release=20261219-aeris-task59-status": "93f71354b2fed385258091d5fbbb25eedb02aa84a19c1d28981f5cc65bb28729",
  "/js/core/html.js?release=20261219-aeris-task59-status": "2e58d0cc769cae7239a37731fe7bae080503b4fb7df170d97cf2704f46c60944",
  "/js/core/messages/features.js?release=20261219-aeris-task59-status": "809fbd110a91f55c7fe8be23eb02fca1ed63636b715141202d5f37c89c56d619",
  "/js/core/messages/operations.js?release=20261219-aeris-task59-status": "bc288856ca026909514553476d07c364eed08069662d575aa03b0308426694b6",
  "/js/core/messages/services.js?release=20261219-aeris-task59-status": "5e0fce1b47c9bb2fc13e22113b3dc1708b85e81168cdf51aca1485ad7ff31025",
  "/js/core/messages/workspace.js?release=20261219-aeris-task59-status": "da0c78d962d8efdc2da64d7c83139e5b42a1ab1a2f649cd0ed467952bea3f7e0",
  "/js/core/offline-recovery.js?release=20261219-aeris-task59-status": "1ac36e1cefb072f0138502125540dab022f2ac9b24629001a9cbb2b1f90c86f6",
  "/js/core/product-updates.js?release=20261219-aeris-task59-status": "df1a44d47668af23ff5dde9d94b24ba3a80bd67f474d95dd1a46aa2a3a7b6065",
  "/js/core/public-trial.js?release=20261219-aeris-task59-status": "01dceaf62c2523cc237d8d75b154772991117c1650dec9c658d60d34dcfabe65",
  "/js/finance/ledger-model.js?release=20261219-aeris-task59-status": "1bc4cafda9b83fcc6c88503845e10b83687aeddebeca82a3aa33b98e22eb9ce3",
  "/js/language/practice.js?release=20261219-aeris-task59-status": "64fd5687e1808d03470490e20a9e7fc4b47bcf74c7e7240717bedf881badad5b",
  "/js/language/review.js?release=20261219-aeris-task59-status": "a9695a0dab9e6bc08d672533e42f1de8671f57ba97549da46cd97b747ca82064",
  "/js/language/session-storage.js?release=20261219-aeris-task59-status": "0ccd469a53126c164d50ab1c7e3bbcc75319ccb94037082d4378a5a47177416c",
  "/js/language/study-dashboard.js?release=20261219-aeris-task59-status": "628c52acf21db9b580a2f23e812fc648e953bef63624a0e77b6be931d455c884",
  "/js/language/sync-controller.js?release=20261219-aeris-task59-status": "154b3de800bfa62f46ef1df6af752852feac607321858d6f2e72e2b1a65cc4b6",
  "/js/membership/checkout.js?release=20261219-aeris-task59-status": "85f4087ca4dbda2dad990e7a29edba9c8c78159164c9e25b63ab5edbf9a28b89",
  "/js/tools/file-image-view.js?release=20261219-aeris-task59-status": "1f75f0419a84c53f46d1f12d4a4cb13172839a9f2d24c6089c715d3c07c4114e",
  "/js/tools/random-view.js?release=20261219-aeris-task59-status": "83c3f068e5a644813d7cfb61094b1b4de1f43440f81d036683c542fcbb089c1f",
  "/js/tools/text-view.js?release=20261219-aeris-task59-status": "8be04ca7e6b6b86fa3664aa223a61980ee8625288cf875626e6127212f8c37d8",
  "/js/tools/workflow-edges.js?release=20261219-aeris-task59-status": "73ce3410cb61fb2ddc09f252eff3d346c798ecdf8279d1c83cc2df5c4e91b748",
  "/js/tools/workflow-io.js?release=20261219-aeris-task59-status": "811188f24f3f38f4d2b4eecb0f23a1cc503e9ad58ff6b78ad2a94ce3f12d0d3c",
  "/js/tools/workflow-runner.js?release=20261219-aeris-task59-status": "abe42a6a0b12d872a8568c5904db86f7981b109bbba13f655665d37ed594aa45",
  "/js/transfer/queue.js?release=20261219-aeris-task59-status": "806ad0e094c879242b7b4be97f598c39d5021e516e8b2b9712c8f5e8da96c5ca",
  "/js/core/entry-guard.js?release=20261219-aeris-task59-status": "c7b18569fbbbd0ef79ce1fc90671ff36eadc0c82daf6a8c24b6c78935a26fc17",
  "/assets/knowledge.css?release=20261219-aeris-task59-status": "7215540826736af0699450ebde1641a5a97c9c24a6e4b4046afc60bbe7a58ec7",
  "/assets/curriculum.css?release=20261219-aeris-task59-status": "6c1311a82a9d6bcd95eb388d855ed63777b057e18ccfda58d94378a975952285",
  "/assets/profile.css?release=20261219-aeris-task59-status": "832612419e4af339c82b60637f2c9db88fefdd3e36ba762f00c3a951ed122740",
  "/js/core/status-capsule.js?release=20261219-aeris-task59-status": "f1572809a77d736b5e786a731683a8dc60ef855c7ab0c7ac187da228f97538d8"
});
const PUBLICATION_HASH = "83999c25d94bc3eda6d11b6ae1e57c67bcd6dc303a6f67dae68d8eacc52db618";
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
