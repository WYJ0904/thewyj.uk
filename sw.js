const CACHE = "wyj-shell-20261219-aeris-task63-list-motion-es-modules";
const RELEASE = "20261219-aeris-task63-list-motion";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261219-aeris-task63-list-motion",
  "/product-ui.css?release=20261219-aeris-task63-list-motion",
  "/design-system.css?release=20261219-aeris-task63-list-motion",
  "/public-experience.css?release=20261219-aeris-task63-list-motion",
  "/workspace-experience.css?release=20261219-aeris-task63-list-motion",
  "/spatial-experience.css?release=20261219-aeris-task63-list-motion",
  "/changelog.js?release=20261219-aeris-task63-list-motion",
  "/learning-sync.js?release=20261219-aeris-task63-list-motion",
  "/app.js?release=20261219-aeris-task63-list-motion",
  "/js/core/api.js?release=20261219-aeris-task63-list-motion",
  "/js/core/changelog.js?release=20261219-aeris-task63-list-motion",
  "/js/core/capabilities.js?release=20261219-aeris-task63-list-motion",
  "/js/core/config.js?release=20261219-aeris-task63-list-motion",
  "/js/core/router.js?release=20261219-aeris-task63-list-motion",
  "/js/core/session.js?release=20261219-aeris-task63-list-motion",
  "/js/core/storage.js?release=20261219-aeris-task63-list-motion",
  "/js/core/ui.js?release=20261219-aeris-task63-list-motion",
  "/js/core/design-system.js?release=20261219-aeris-task63-list-motion",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task63-list-motion",
  "/js/core/download.js?release=20261219-aeris-task63-list-motion",
  "/js/core/perf.js?release=20261219-aeris-task63-list-motion",
  "/js/core/motion.js?release=20261219-aeris-task63-list-motion",
  "/js/core/keyed-list.js?release=20261219-aeris-task63-list-motion",
  "/js/core/public-experience.js?release=20261219-aeris-task63-list-motion",
  "/favicon.ico?release=20261219-aeris-task63-list-motion",
  "/assets/brand/favicon-32.png?release=20261219-aeris-task63-list-motion",
  "/assets/brand/apple-touch-icon.png?release=20261219-aeris-task63-list-motion",
  "/assets/brand/aeris-maskable-512.png?release=20261219-aeris-task63-list-motion",
  "/assets/brand/aeris-lockup.png?release=20261219-aeris-task63-list-motion",
  "/icon-192.png?release=20261219-aeris-task63-list-motion",
  "/icon-512.png?release=20261219-aeris-task63-list-motion",
  "/js/finance/app.js?release=20261219-aeris-task63-list-motion",
  "/js/finance/candidates.js?release=20261219-aeris-task63-list-motion",
  "/js/finance/disclosure.js?release=20261219-aeris-task63-list-motion",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task63-list-motion",
  "/js/transfer/app.js?release=20261219-aeris-task63-list-motion",
  "/js/transfer/updates.js?release=20261219-aeris-task63-list-motion",
  "/js/language/achievements.js?release=20261219-aeris-task63-list-motion",
  "/js/language/history.js?release=20261219-aeris-task63-list-motion",
  "/js/language/pdf.js?release=20261219-aeris-task63-list-motion",
  "/js/language/mastery.js?release=20261219-aeris-task63-list-motion",
  "/js/language/mastery-state.js?release=20261219-aeris-task63-list-motion",
  "/js/language/mastery-journal.js?release=20261219-aeris-task63-list-motion",
  "/js/language/quiz.js?release=20261219-aeris-task63-list-motion",
  "/js/language/speech.js?release=20261219-aeris-task63-list-motion",
  "/js/language/speech-rate.js?release=20261219-aeris-task63-list-motion",
  "/js/language/sync-adapter.js?release=20261219-aeris-task63-list-motion",
  "/js/language/wrong-book.js?release=20261219-aeris-task63-list-motion",
  "/js/membership/account.js?release=20261219-aeris-task63-list-motion",
  "/js/membership/plans.js?release=20261219-aeris-task63-list-motion",
  "/js/membership/recharge.js?release=20261219-aeris-task63-list-motion",
  "/js/admin/formatters.js?release=20261219-aeris-task63-list-motion",
  "/tools.js?release=20261219-aeris-task63-list-motion",
  "/js/tools/catalog.js?release=20261219-aeris-task63-list-motion",
  "/js/tools/file.js?release=20261219-aeris-task63-list-motion",
  "/js/tools/image.js?release=20261219-aeris-task63-list-motion",
  "/js/tools/random.js?release=20261219-aeris-task63-list-motion",
  "/js/tools/runner.js?release=20261219-aeris-task63-list-motion",
  "/js/tools/temporary.js?release=20261219-aeris-task63-list-motion",
  "/js/tools/text.js?release=20261219-aeris-task63-list-motion",
  "/workflows.js?release=20261219-aeris-task63-list-motion",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261219-aeris-task63-list-motion",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261219-aeris-task63-list-motion", "/js/core/feature-console.js?release=20261219-aeris-task63-list-motion");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261219-aeris-task63-list-motion");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261219-aeris-task63-list-motion");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261219-aeris-task63-list-motion", "/js/core/home-widget-data.js?release=20261219-aeris-task63-list-motion");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261219-aeris-task63-list-motion");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261219-aeris-task63-list-motion", "/js/core/parked-rows.js?release=20261219-aeris-task63-list-motion", "/js/core/dashboard.js?release=20261219-aeris-task63-list-motion", "/js/finance/format.js?release=20261219-aeris-task63-list-motion", "/js/tools/digest-worker.js?release=20261219-aeris-task63-list-motion");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261219-aeris-task63-list-motion",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task63-list-motion",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261219-aeris-task63-list-motion"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261219-aeris-task63-list-motion", "/js/account/policy-page.js?release=20261219-aeris-task63-list-motion", "/js/account/policy-version.js?release=20261219-aeris-task63-list-motion", "/js/account/password-policy.js?release=20261219-aeris-task63-list-motion", "/js/account/password-fields.js?release=20261219-aeris-task63-list-motion"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261219-aeris-task63-list-motion", "/js/core/home-floating.js?release=20261219-aeris-task63-list-motion"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261219-aeris-task63-list-motion",
  "/js/tools/room-client.js?release=20261219-aeris-task63-list-motion",
  "/js/tools/room-crypto.js?release=20261219-aeris-task63-list-motion",
  "/js/tools/room-media.js?release=20261219-aeris-task63-list-motion",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task63-list-motion",
  "/js/tools/room.js?release=20261219-aeris-task63-list-motion",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261219-aeris-task63-list-motion",
  "/js/language/study-planner-view.js?release=20261219-aeris-task63-list-motion",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261219-aeris-task63-list-motion",
  "/share-entry.js?release=20261219-aeris-task63-list-motion",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261219-aeris-task63-list-motion"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261219-aeris-task63-list-motion",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task63-list-motion",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261219-aeris-task63-list-motion",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task63-list-motion",
  "/js/core/locale.js?release=20261219-aeris-task63-list-motion",
  "/js/core/messages.js?release=20261219-aeris-task63-list-motion",
  "/js/core/language-preference.js?release=20261219-aeris-task63-list-motion",
  "/js/core/i18n.js?release=20261219-aeris-task63-list-motion",
];
const TASK54_SHELL = [
  "/js/account/backup-envelope.js?release=20261219-aeris-task63-list-motion",
  "/js/account/security-copy.js?release=20261219-aeris-task63-list-motion",
  "/js/account/site-messages.js?release=20261219-aeris-task63-list-motion",
  "/js/admin/console.js?release=20261219-aeris-task63-list-motion",
  "/js/core/html.js?release=20261219-aeris-task63-list-motion",
  "/js/core/messages/features.js?release=20261219-aeris-task63-list-motion",
  "/js/core/messages/operations.js?release=20261219-aeris-task63-list-motion",
  "/js/core/messages/services.js?release=20261219-aeris-task63-list-motion",
  "/js/core/messages/workspace.js?release=20261219-aeris-task63-list-motion",
  "/js/core/offline-recovery.js?release=20261219-aeris-task63-list-motion",
  "/js/core/product-updates.js?release=20261219-aeris-task63-list-motion",
  "/js/core/public-trial.js?release=20261219-aeris-task63-list-motion",
  "/js/finance/ledger-model.js?release=20261219-aeris-task63-list-motion",
  "/js/language/practice.js?release=20261219-aeris-task63-list-motion",
  "/js/language/review.js?release=20261219-aeris-task63-list-motion",
  "/js/language/session-storage.js?release=20261219-aeris-task63-list-motion",
  "/js/language/study-dashboard.js?release=20261219-aeris-task63-list-motion",
  "/js/language/sync-controller.js?release=20261219-aeris-task63-list-motion",
  "/js/membership/checkout.js?release=20261219-aeris-task63-list-motion",
  "/js/tools/file-image-view.js?release=20261219-aeris-task63-list-motion",
  "/js/tools/random-view.js?release=20261219-aeris-task63-list-motion",
  "/js/tools/text-view.js?release=20261219-aeris-task63-list-motion",
  "/js/tools/workflow-edges.js?release=20261219-aeris-task63-list-motion",
  "/js/tools/workflow-io.js?release=20261219-aeris-task63-list-motion",
  "/js/tools/workflow-runner.js?release=20261219-aeris-task63-list-motion",
  "/js/transfer/queue.js?release=20261219-aeris-task63-list-motion",
];
const TASK57_SHELL = [
  "/js/core/entry-guard.js?release=20261219-aeris-task63-list-motion",
  "/assets/knowledge.css?release=20261219-aeris-task63-list-motion",
  "/assets/curriculum.css?release=20261219-aeris-task63-list-motion",
  "/assets/profile.css?release=20261219-aeris-task63-list-motion",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL, ...TASK54_SHELL, ...TASK57_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "128a1053b6857e9970a2c13fa0499d5a78be6d4a556e45b8e709ce1ac5d5d7dd",
  "/index.html": "128a1053b6857e9970a2c13fa0499d5a78be6d4a556e45b8e709ce1ac5d5d7dd",
  "/styles.css?release=20261219-aeris-task63-list-motion": "cb4dad7abefb9fbf6af98fd4777b810d191c4bb34cea4fda0b5e8378838e217e",
  "/product-ui.css?release=20261219-aeris-task63-list-motion": "b11606ed26299acf3671e97a397f6eb17489a9198c1cd38a5fcc4baede6a033d",
  "/design-system.css?release=20261219-aeris-task63-list-motion": "a9fd3c982b960bcd1d3f773237e45c4a240ead20abf3375e2449c7c73cac6822",
  "/public-experience.css?release=20261219-aeris-task63-list-motion": "2535d483b0be92884dd4b8f590d5a6f3edc0b2796da24337b123c64be595b77c",
  "/workspace-experience.css?release=20261219-aeris-task63-list-motion": "d4b8991857ec03941b2939934891f00ae5127541e29fd6e45553f3006e043f71",
  "/spatial-experience.css?release=20261219-aeris-task63-list-motion": "58a8c0c0dc1a823db654f3f7b6b885b2a75e5032411ed51b779f7bb3b12927f4",
  "/changelog.js?release=20261219-aeris-task63-list-motion": "e998d5b76eb8607b80846a7cd7675179d25cf58798a08766818c4b7aa8f6a1bf",
  "/learning-sync.js?release=20261219-aeris-task63-list-motion": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261219-aeris-task63-list-motion": "371f5bbcd0c39a3068cc0db66cdde6b8c00fdfe0da3c2d006deda9846d11dfc4",
  "/js/core/api.js?release=20261219-aeris-task63-list-motion": "349cbf605dd6052016dd66e35f46c3c14aebf28430f1c93c742af10fb0ab5569",
  "/js/core/changelog.js?release=20261219-aeris-task63-list-motion": "5f8aa5d062a4c33949dd9dc685d108cb25408f3eb7578e3741945ca745365ebf",
  "/js/core/capabilities.js?release=20261219-aeris-task63-list-motion": "62327ab65ddf3889788f1727e3b8b8ba9370ff51e107402183b981acc5767e92",
  "/js/core/config.js?release=20261219-aeris-task63-list-motion": "a016db6e0eabd84a23e63d84dbd99ad4ac95d7506dd417d6efb2978d56873d36",
  "/js/core/router.js?release=20261219-aeris-task63-list-motion": "706e76374c3253686669233aba056caf3052bd44a37f0250e67ae87e3f968bbb",
  "/js/core/session.js?release=20261219-aeris-task63-list-motion": "c244a457314f471075537e6312a667e0e4558d46a153880aabd4b97d4404398c",
  "/js/core/storage.js?release=20261219-aeris-task63-list-motion": "0bb6034a6fd59c83ceb989f0848e19244d2aee1716e3ae99ac8b86a8d51b5b58",
  "/js/core/ui.js?release=20261219-aeris-task63-list-motion": "155ea5e5b32ebf0819262962d49d0f3ec768080735d9f513621925105664f27c",
  "/js/core/design-system.js?release=20261219-aeris-task63-list-motion": "44e8144e76f5443d6205e6782f2e6908193d2a644656210be481e6773ab0f3d1",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task63-list-motion": "0177e1e851e850af3d93c8e8804adbe14c59ec4e4ebdea6692b2a886e6b8dac2",
  "/js/core/download.js?release=20261219-aeris-task63-list-motion": "5469a0e2cde254f145ed378b33a014450bc4f231af873cb95508b1a05f0f1df6",
  "/js/core/perf.js?release=20261219-aeris-task63-list-motion": "5f8fa5f0d7dd4623868f79d487082491ba5acd7efb2c983b4ad7f6c38a274d5e",
  "/js/core/motion.js?release=20261219-aeris-task63-list-motion": "9513c20ab8c7ed9f9c979a02e15cd136c1a8cc62417625dd20b330c09a59cabd",
  "/js/core/keyed-list.js?release=20261219-aeris-task63-list-motion": "ff793ba294a552e86a174a655b0bba5b074c3b2d59e3e9849827db16f3f5d852",
  "/js/core/public-experience.js?release=20261219-aeris-task63-list-motion": "949b5ea463ef1317fde16636dc0ac2ff3dd1df65e9f149541eeb03da03ea4c3a",
  "/js/finance/app.js?release=20261219-aeris-task63-list-motion": "b1a869afbe3b0e1448640fa0ccf6d17552a47241a5bdb5df3497a1f3048842eb",
  "/js/finance/candidates.js?release=20261219-aeris-task63-list-motion": "649955cfc2f7394e566cdb683a27a2d3f5163b1e5b50bdb2cdfac5d53b1b63c6",
  "/js/finance/disclosure.js?release=20261219-aeris-task63-list-motion": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task63-list-motion": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261219-aeris-task63-list-motion": "31edae4bde963999bcec56b913bcb9521d493654c56c4c50336e385ba55f446c",
  "/js/transfer/updates.js?release=20261219-aeris-task63-list-motion": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261219-aeris-task63-list-motion": "ccf39164b1fc2635cac75d3972ee6bc3b0a7f2c6b625c32fbff4061f3218a69a",
  "/js/language/history.js?release=20261219-aeris-task63-list-motion": "0e150bf4694cbc6795224dc4054d51d050b7ad0d276b38970a618b32e3238e25",
  "/js/language/pdf.js?release=20261219-aeris-task63-list-motion": "c5c29c1a4d33a5fab998ee4c65368b527d6cfdf1ebb49d49c27f702cdc2d6c01",
  "/js/language/mastery.js?release=20261219-aeris-task63-list-motion": "6b4c26de3b4a743b25f12b4e098914ee79967d87eb6cf0db34c9591460647843",
  "/js/language/mastery-state.js?release=20261219-aeris-task63-list-motion": "117ec0fe482c5b576fc99000b0150cb76870657b26d79a226f039d86b6efae9c",
  "/js/language/mastery-journal.js?release=20261219-aeris-task63-list-motion": "7cdd3c29d6b8e3e0ea30f08d0567ed761b862ef52853d52f13229643ab062d29",
  "/js/language/quiz.js?release=20261219-aeris-task63-list-motion": "a22dea55490e981ae0f810f1db376957b23d8a6a38f369ed83584d929fbb6c63",
  "/js/language/speech.js?release=20261219-aeris-task63-list-motion": "774e2d52474241120f7bfc92c63577a01461d2a60729a4e0c990f867ce4055ce",
  "/js/language/speech-rate.js?release=20261219-aeris-task63-list-motion": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261219-aeris-task63-list-motion": "c84bb9611373649f0bb0c62a6edc17d4514b620e4579541986aade6f8f557a82",
  "/js/language/wrong-book.js?release=20261219-aeris-task63-list-motion": "9db8f2e9066b8f439d8a3eae514e3997ea13482e45813545d613bc69e6ad8f22",
  "/js/membership/account.js?release=20261219-aeris-task63-list-motion": "09160b1e5a65fb8e2d85f5f92727343d13641e69c63dbb9baeb831e6e9872d30",
  "/js/membership/plans.js?release=20261219-aeris-task63-list-motion": "5e97530f27855bf1cb2600f518fd1dec830f1fc9f64baf16a5fb7261cb8d0228",
  "/js/membership/recharge.js?release=20261219-aeris-task63-list-motion": "ec1cee050d0c55456e6028fc4eaa5f3cd76cba49262353aa1a478d68b76223dc",
  "/js/admin/formatters.js?release=20261219-aeris-task63-list-motion": "67bbd45d614d4f8718a8b62781352fdb8cdd0f0fac1584e7db0daf35b8f31181",
  "/tools.js?release=20261219-aeris-task63-list-motion": "3f11ee8eadc08f08247d5bc78f274c5a0fa489dc930f412957b8be8d233481f6",
  "/js/tools/catalog.js?release=20261219-aeris-task63-list-motion": "1d2ab95c63bf584e8a4ff2047711e0cd1b21fdf4b4896d1482c526cc7d5ab260",
  "/js/tools/file.js?release=20261219-aeris-task63-list-motion": "fd25560c7fab09a2040b6a4415ead6f7c6d6346e39bdd9875aacd00e26e848ff",
  "/js/tools/image.js?release=20261219-aeris-task63-list-motion": "05acfbec17129f03a4bbe333340a39468e38da72b101d25fe4cf0c83cf7d0695",
  "/js/tools/random.js?release=20261219-aeris-task63-list-motion": "ca2a354b9ed5b45a90746717a94eb7db23b3a31dc7830b1fe61c1bfba36a35cf",
  "/js/tools/runner.js?release=20261219-aeris-task63-list-motion": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261219-aeris-task63-list-motion": "971c68fcaeddd2a238e5b3a20372f5189c73e239ce530fa1da5d87d9e76363e1",
  "/js/tools/text.js?release=20261219-aeris-task63-list-motion": "f4d3f6eca066cd54d5bf488910b9bcf60ff86afaa870141d7c2ba9a898833c6d",
  "/workflows.js?release=20261219-aeris-task63-list-motion": "5cc3788955895a1bf659d511dda48679a3efae1730617faa5b10ef83b29876d8",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261219-aeris-task63-list-motion": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261219-aeris-task63-list-motion": "47b0b10927e0f6c0ba5b0034031bb84d6314fa5bb11774471be73dd04f59a0c5",
  "/js/core/feature-console.js?release=20261219-aeris-task63-list-motion": "1733ecee130e54261ba31ea0ed8c33a7b089d477cb7a990a0e882b6d005bade3",
  "/js/core/startup.js?release=20261219-aeris-task63-list-motion": "1cdfa9a53f831367ab790fdc52fb735ec9dc89f3d2f41f2d66819c8f68d0a2b6",
  "/js/core/home-widget-layout.js?release=20261219-aeris-task63-list-motion": "62051c85da7ef34b85a0e975da8bd3de8a9b3d29c978fea7c15c98510ee1167a",
  "/js/core/home-widgets.js?release=20261219-aeris-task63-list-motion": "9d421782e5a039044d19332b0c62823605d7bcddb17b42929c5830187a66f49d",
  "/js/core/home-widget-data.js?release=20261219-aeris-task63-list-motion": "7901ee77dca6226da16c2a106fe64d2a8d5464e9535941f5d9166b37546b1daf",
  "/js/transfer/upload-part.js?release=20261219-aeris-task63-list-motion": "4ea8e94c3bc700683c2d53a3708cf52f27c546876f61a6a59f5348d3588d9e0d",
  "/js/core/lazy-controller.js?release=20261219-aeris-task63-list-motion": "05e1e819793b8230383baf3e10cc21ea3a777f94845389f411500fbfdf1695fd",
  "/js/core/parked-rows.js?release=20261219-aeris-task63-list-motion": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261219-aeris-task63-list-motion": "3e200c61e6090e36c9c0f86034048b92b3b8541e5a62b43e7db2ae845b4f618c",
  "/js/finance/format.js?release=20261219-aeris-task63-list-motion": "d4d1ade7c246387e98d26d70859964172a57f4b318da6d62bb8064e3a65f828c",
  "/js/tools/digest-worker.js?release=20261219-aeris-task63-list-motion": "d7bb7db241ef2c14158dec13d8dbcc1d5b28d7c2243474267d63a68495e882c1",
  "/js/language/wrong-review.js?release=20261219-aeris-task63-list-motion": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task63-list-motion": "54d4cf1f85d040fc16408cb6d74e1d4b721fb747d35894c8795bfa6de438ec13",
  "/js/finance/money.js?release=20261219-aeris-task63-list-motion": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261219-aeris-task63-list-motion": "7bf88fde612be9df4c15d502feb99e4ccde8a5e028a850c5c68fce1767afb162",
  "/js/account/policy-page.js?release=20261219-aeris-task63-list-motion": "6aa2f5b62f01fa9f98f64943160cc3e251ffea5a22eaa7d71ff246b7d6de94de",
  "/js/account/policy-version.js?release=20261219-aeris-task63-list-motion": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261219-aeris-task63-list-motion": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261219-aeris-task63-list-motion": "6353288d58e8ca64bb5458a4aba49c1b656c9c6e6237ad6853c7fbe198d966e9",
  "/js/core/home-preferences.js?release=20261219-aeris-task63-list-motion": "9c22d41ec9bcbc88e938dc63c9bd7d32f424465438fe7d384001caff1244425e",
  "/js/core/home-floating.js?release=20261219-aeris-task63-list-motion": "5adc3c3ae9e061dfce4bb03cf6dfef6ae658b550ec38a9419cad30bbacc8acca",
  "/js/tools/room-store.js?release=20261219-aeris-task63-list-motion": "b2fd1bd829623400611e6b050e2ad0ae78f99249f77ff1c7ee391316d622d49a",
  "/js/tools/room-client.js?release=20261219-aeris-task63-list-motion": "1d3b6fdab8634c5f1bf778e8d848006ebd51afeb8e232e2910d55f73ad5ff71c",
  "/js/tools/room-crypto.js?release=20261219-aeris-task63-list-motion": "2abcecdecbdf53ee622d02a92bf84ea39de91c8feb83c5a77211c77e9a717a7f",
  "/js/tools/room-media.js?release=20261219-aeris-task63-list-motion": "9214b163f506d12eba1b422f071b19152fe550a97ce51a290d897636b5343578",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task63-list-motion": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261219-aeris-task63-list-motion": "4be6eebd79fa92b06373498110d84f01dce2eeb0db717906a360cbc3462071ec",
  "/js/language/study-plan.js?release=20261219-aeris-task63-list-motion": "f33680dacfbed3235d9e7f6885122a62ae62354fca1b630384260295b0c4d77d",
  "/js/language/study-planner-view.js?release=20261219-aeris-task63-list-motion": "b85e3fc36817f6f1260fd5e03e10c1d8ad406a7474b668088b1af9d1fd86c5ce",
  "/js/tools/share-viewer.js?release=20261219-aeris-task63-list-motion": "f8c346be8874ffca6ca798e52e2da59ac85722e2d4775ed4710b6c503667b8d8",
  "/share-entry.js?release=20261219-aeris-task63-list-motion": "e35da32ff572298cd9fd9446e09cff30c0e0bf9da8a94df8abc09dda99ff442c",
  "/js/language/pk.js?release=20261219-aeris-task63-list-motion": "b8810343a5eb2a5bf5130110ff79d4799c218dc5d5913c16d826f04a9182b600",
  "/js/tools/workflow-rule.js?release=20261219-aeris-task63-list-motion": "8a7f9a8492559e5b5c6ec84a029eea8e0a9171078ddcaac114e4216bb8fee3c2",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task63-list-motion": "7eb056c3c62abdd7b9ab35fefc4abeb5abdcd3516f086e2271eafdbfd1bc70b6",
  "/js/account/event-copy.js?release=20261219-aeris-task63-list-motion": "ddce307ab2f885288f955d5aba7050fa4b904cbe52f0c45adcadbb9ec6a720b3",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task63-list-motion": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261219-aeris-task63-list-motion": "04acf6668035557d9071b6392af6f46ee1760d3e2d72aeb72744ffc00c868ab3",
  "/js/core/messages.js?release=20261219-aeris-task63-list-motion": "f357938f7d6ac7edb130b557b6f64031102fe2978503484df9e6301338b9494e",
  "/js/core/language-preference.js?release=20261219-aeris-task63-list-motion": "de0282d2ca7384b67e7b9ae03c6367f72ee1fbf5b0998bfeb52041d27bc57057",
  "/js/core/i18n.js?release=20261219-aeris-task63-list-motion": "668ca3550518e9f1222c1b7f9dbcc7a8c86411c6f2335b7fe6f6f0d220a7c764",
  "/js/account/backup-envelope.js?release=20261219-aeris-task63-list-motion": "98b63887b7b68bf281afeb3e9f34f176ee14f9ab47a4ca4d3bc8a73126e419bb",
  "/js/account/security-copy.js?release=20261219-aeris-task63-list-motion": "2fe63cc7e733410e3fff71687114ee6b01db6bf5e6d0e54cee3b44d37fde4ece",
  "/js/account/site-messages.js?release=20261219-aeris-task63-list-motion": "e6458f0dad5316cc8eaece65d70ccf28be39e701790a4ecb9bf34ef044b9c5f6",
  "/js/admin/console.js?release=20261219-aeris-task63-list-motion": "f774577b30abde2b47031b9ae3a74ba190f5a470557da13a0683de475b51c9ca",
  "/js/core/html.js?release=20261219-aeris-task63-list-motion": "2e58d0cc769cae7239a37731fe7bae080503b4fb7df170d97cf2704f46c60944",
  "/js/core/messages/features.js?release=20261219-aeris-task63-list-motion": "809fbd110a91f55c7fe8be23eb02fca1ed63636b715141202d5f37c89c56d619",
  "/js/core/messages/operations.js?release=20261219-aeris-task63-list-motion": "bc288856ca026909514553476d07c364eed08069662d575aa03b0308426694b6",
  "/js/core/messages/services.js?release=20261219-aeris-task63-list-motion": "5e0fce1b47c9bb2fc13e22113b3dc1708b85e81168cdf51aca1485ad7ff31025",
  "/js/core/messages/workspace.js?release=20261219-aeris-task63-list-motion": "278a175a1652a5711e9e6b7a72acf09135815d7679d106be3239b76398d4c26a",
  "/js/core/offline-recovery.js?release=20261219-aeris-task63-list-motion": "76f7ceb805d08d397f179adfceddb72284360aff7e89fa2a94ca713ef6f6a8ad",
  "/js/core/product-updates.js?release=20261219-aeris-task63-list-motion": "f2ae30f2f2e2abb1cf72f94d6e29013a39ae3596a30ebff7970461f179447635",
  "/js/core/public-trial.js?release=20261219-aeris-task63-list-motion": "99f5e55d780329d08aa6e330d7ff52a7ecbc949dc88005b05febbbaafa5b994c",
  "/js/finance/ledger-model.js?release=20261219-aeris-task63-list-motion": "e825a519c0c5f303a28e9f0bfa37bad5ae139e520e2aeab68990c3d7f52568a6",
  "/js/language/practice.js?release=20261219-aeris-task63-list-motion": "b61724356858b5731dda66f00006335f71c63bd7ba3e08355ac99d995d8e9ef1",
  "/js/language/review.js?release=20261219-aeris-task63-list-motion": "4113c4e6c000c63799e2a4ad2667966ed15e6433b0df65a00ebfb3959bd2d067",
  "/js/language/session-storage.js?release=20261219-aeris-task63-list-motion": "fc73b3ba568f3811daa44518ad98361ea31836890e33333a883c06f4b89da7c2",
  "/js/language/study-dashboard.js?release=20261219-aeris-task63-list-motion": "b7777a08e3a3df4cb374d33ce9ed16caf86fb0b04b17ef456e107b982b7077f0",
  "/js/language/sync-controller.js?release=20261219-aeris-task63-list-motion": "b8e58a02d894f5dc1bc403277b3a6c77214f5da52bf1c9a5a9a87974d0d5e788",
  "/js/membership/checkout.js?release=20261219-aeris-task63-list-motion": "af6c65368b25939bcc06b3f6761264ff865de32fa71d4bb37cd77edfc24c5c01",
  "/js/tools/file-image-view.js?release=20261219-aeris-task63-list-motion": "4c86652d58105235bdd57591e9464fbf557764cc52ce2ed68c38ca04a64faaa9",
  "/js/tools/random-view.js?release=20261219-aeris-task63-list-motion": "46c932b26064c3855d51b52c6af02b79c7510cdfabb76d4aa09c5e088b00fa94",
  "/js/tools/text-view.js?release=20261219-aeris-task63-list-motion": "da3ee624303e500847fcd989c56934ca2d4a4ff01d5ca29fa865e7599cf4cebc",
  "/js/tools/workflow-edges.js?release=20261219-aeris-task63-list-motion": "73ce3410cb61fb2ddc09f252eff3d346c798ecdf8279d1c83cc2df5c4e91b748",
  "/js/tools/workflow-io.js?release=20261219-aeris-task63-list-motion": "811188f24f3f38f4d2b4eecb0f23a1cc503e9ad58ff6b78ad2a94ce3f12d0d3c",
  "/js/tools/workflow-runner.js?release=20261219-aeris-task63-list-motion": "abe42a6a0b12d872a8568c5904db86f7981b109bbba13f655665d37ed594aa45",
  "/js/transfer/queue.js?release=20261219-aeris-task63-list-motion": "806ad0e094c879242b7b4be97f598c39d5021e516e8b2b9712c8f5e8da96c5ca",
  "/js/core/entry-guard.js?release=20261219-aeris-task63-list-motion": "c7b18569fbbbd0ef79ce1fc90671ff36eadc0c82daf6a8c24b6c78935a26fc17",
  "/assets/knowledge.css?release=20261219-aeris-task63-list-motion": "7215540826736af0699450ebde1641a5a97c9c24a6e4b4046afc60bbe7a58ec7",
  "/assets/curriculum.css?release=20261219-aeris-task63-list-motion": "6c1311a82a9d6bcd95eb388d855ed63777b057e18ccfda58d94378a975952285",
  "/assets/profile.css?release=20261219-aeris-task63-list-motion": "832612419e4af339c82b60637f2c9db88fefdd3e36ba762f00c3a951ed122740"
});
const PUBLICATION_HASH = "706ea0dbde2913e590e37a14d00e5423753ebd450c19df56d8a8c63fc01380a1";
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
