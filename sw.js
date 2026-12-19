const CACHE = "wyj-shell-20261219-aeris-task60-shared-es-modules";
const RELEASE = "20261219-aeris-task60-shared";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261219-aeris-task60-shared",
  "/product-ui.css?release=20261219-aeris-task60-shared",
  "/design-system.css?release=20261219-aeris-task60-shared",
  "/public-experience.css?release=20261219-aeris-task60-shared",
  "/workspace-experience.css?release=20261219-aeris-task60-shared",
  "/spatial-experience.css?release=20261219-aeris-task60-shared",
  "/changelog.js?release=20261219-aeris-task60-shared",
  "/learning-sync.js?release=20261219-aeris-task60-shared",
  "/app.js?release=20261219-aeris-task60-shared",
  "/js/core/api.js?release=20261219-aeris-task60-shared",
  "/js/core/changelog.js?release=20261219-aeris-task60-shared",
  "/js/core/capabilities.js?release=20261219-aeris-task60-shared",
  "/js/core/config.js?release=20261219-aeris-task60-shared",
  "/js/core/router.js?release=20261219-aeris-task60-shared",
  "/js/core/session.js?release=20261219-aeris-task60-shared",
  "/js/core/storage.js?release=20261219-aeris-task60-shared",
  "/js/core/ui.js?release=20261219-aeris-task60-shared",
  "/js/core/design-system.js?release=20261219-aeris-task60-shared",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task60-shared",
  "/js/core/download.js?release=20261219-aeris-task60-shared",
  "/js/core/perf.js?release=20261219-aeris-task60-shared",
  "/js/core/motion.js?release=20261219-aeris-task60-shared",
  "/js/core/keyed-list.js?release=20261219-aeris-task60-shared",
  "/js/core/public-experience.js?release=20261219-aeris-task60-shared",
  "/favicon.ico?release=20261219-aeris-task60-shared",
  "/assets/brand/favicon-32.png?release=20261219-aeris-task60-shared",
  "/assets/brand/apple-touch-icon.png?release=20261219-aeris-task60-shared",
  "/assets/brand/aeris-maskable-512.png?release=20261219-aeris-task60-shared",
  "/assets/brand/aeris-lockup.png?release=20261219-aeris-task60-shared",
  "/icon-192.png?release=20261219-aeris-task60-shared",
  "/icon-512.png?release=20261219-aeris-task60-shared",
  "/js/finance/app.js?release=20261219-aeris-task60-shared",
  "/js/finance/candidates.js?release=20261219-aeris-task60-shared",
  "/js/finance/disclosure.js?release=20261219-aeris-task60-shared",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task60-shared",
  "/js/transfer/app.js?release=20261219-aeris-task60-shared",
  "/js/transfer/updates.js?release=20261219-aeris-task60-shared",
  "/js/language/achievements.js?release=20261219-aeris-task60-shared",
  "/js/language/history.js?release=20261219-aeris-task60-shared",
  "/js/language/pdf.js?release=20261219-aeris-task60-shared",
  "/js/language/mastery.js?release=20261219-aeris-task60-shared",
  "/js/language/mastery-state.js?release=20261219-aeris-task60-shared",
  "/js/language/mastery-journal.js?release=20261219-aeris-task60-shared",
  "/js/language/quiz.js?release=20261219-aeris-task60-shared",
  "/js/language/speech.js?release=20261219-aeris-task60-shared",
  "/js/language/speech-rate.js?release=20261219-aeris-task60-shared",
  "/js/language/sync-adapter.js?release=20261219-aeris-task60-shared",
  "/js/language/wrong-book.js?release=20261219-aeris-task60-shared",
  "/js/membership/account.js?release=20261219-aeris-task60-shared",
  "/js/membership/plans.js?release=20261219-aeris-task60-shared",
  "/js/membership/recharge.js?release=20261219-aeris-task60-shared",
  "/js/admin/formatters.js?release=20261219-aeris-task60-shared",
  "/tools.js?release=20261219-aeris-task60-shared",
  "/js/tools/catalog.js?release=20261219-aeris-task60-shared",
  "/js/tools/file.js?release=20261219-aeris-task60-shared",
  "/js/tools/image.js?release=20261219-aeris-task60-shared",
  "/js/tools/random.js?release=20261219-aeris-task60-shared",
  "/js/tools/runner.js?release=20261219-aeris-task60-shared",
  "/js/tools/temporary.js?release=20261219-aeris-task60-shared",
  "/js/tools/text.js?release=20261219-aeris-task60-shared",
  "/workflows.js?release=20261219-aeris-task60-shared",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261219-aeris-task60-shared",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261219-aeris-task60-shared", "/js/core/feature-console.js?release=20261219-aeris-task60-shared");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261219-aeris-task60-shared");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261219-aeris-task60-shared");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261219-aeris-task60-shared", "/js/core/home-widget-data.js?release=20261219-aeris-task60-shared");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261219-aeris-task60-shared");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261219-aeris-task60-shared", "/js/core/parked-rows.js?release=20261219-aeris-task60-shared", "/js/core/dashboard.js?release=20261219-aeris-task60-shared", "/js/finance/format.js?release=20261219-aeris-task60-shared", "/js/tools/digest-worker.js?release=20261219-aeris-task60-shared");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261219-aeris-task60-shared",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task60-shared",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261219-aeris-task60-shared"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261219-aeris-task60-shared", "/js/account/policy-page.js?release=20261219-aeris-task60-shared", "/js/account/policy-version.js?release=20261219-aeris-task60-shared", "/js/account/password-policy.js?release=20261219-aeris-task60-shared", "/js/account/password-fields.js?release=20261219-aeris-task60-shared"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261219-aeris-task60-shared", "/js/core/home-floating.js?release=20261219-aeris-task60-shared"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261219-aeris-task60-shared",
  "/js/tools/room-client.js?release=20261219-aeris-task60-shared",
  "/js/tools/room-crypto.js?release=20261219-aeris-task60-shared",
  "/js/tools/room-media.js?release=20261219-aeris-task60-shared",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task60-shared",
  "/js/tools/room.js?release=20261219-aeris-task60-shared",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261219-aeris-task60-shared",
  "/js/language/study-planner-view.js?release=20261219-aeris-task60-shared",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261219-aeris-task60-shared",
  "/share-entry.js?release=20261219-aeris-task60-shared",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261219-aeris-task60-shared"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261219-aeris-task60-shared",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task60-shared",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261219-aeris-task60-shared",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task60-shared",
  "/js/core/locale.js?release=20261219-aeris-task60-shared",
  "/js/core/messages.js?release=20261219-aeris-task60-shared",
  "/js/core/language-preference.js?release=20261219-aeris-task60-shared",
  "/js/core/i18n.js?release=20261219-aeris-task60-shared",
];
const TASK54_SHELL = [
  "/js/account/backup-envelope.js?release=20261219-aeris-task60-shared",
  "/js/account/security-copy.js?release=20261219-aeris-task60-shared",
  "/js/account/site-messages.js?release=20261219-aeris-task60-shared",
  "/js/admin/console.js?release=20261219-aeris-task60-shared",
  "/js/core/html.js?release=20261219-aeris-task60-shared",
  "/js/core/messages/features.js?release=20261219-aeris-task60-shared",
  "/js/core/messages/operations.js?release=20261219-aeris-task60-shared",
  "/js/core/messages/services.js?release=20261219-aeris-task60-shared",
  "/js/core/messages/workspace.js?release=20261219-aeris-task60-shared",
  "/js/core/offline-recovery.js?release=20261219-aeris-task60-shared",
  "/js/core/product-updates.js?release=20261219-aeris-task60-shared",
  "/js/core/public-trial.js?release=20261219-aeris-task60-shared",
  "/js/finance/ledger-model.js?release=20261219-aeris-task60-shared",
  "/js/language/practice.js?release=20261219-aeris-task60-shared",
  "/js/language/review.js?release=20261219-aeris-task60-shared",
  "/js/language/session-storage.js?release=20261219-aeris-task60-shared",
  "/js/language/study-dashboard.js?release=20261219-aeris-task60-shared",
  "/js/language/sync-controller.js?release=20261219-aeris-task60-shared",
  "/js/membership/checkout.js?release=20261219-aeris-task60-shared",
  "/js/tools/file-image-view.js?release=20261219-aeris-task60-shared",
  "/js/tools/random-view.js?release=20261219-aeris-task60-shared",
  "/js/tools/text-view.js?release=20261219-aeris-task60-shared",
  "/js/tools/workflow-edges.js?release=20261219-aeris-task60-shared",
  "/js/tools/workflow-io.js?release=20261219-aeris-task60-shared",
  "/js/tools/workflow-runner.js?release=20261219-aeris-task60-shared",
  "/js/transfer/queue.js?release=20261219-aeris-task60-shared",
];
const TASK57_SHELL = [
  "/js/core/entry-guard.js?release=20261219-aeris-task60-shared",
  "/assets/knowledge.css?release=20261219-aeris-task60-shared",
  "/assets/curriculum.css?release=20261219-aeris-task60-shared",
  "/assets/profile.css?release=20261219-aeris-task60-shared",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL, ...TASK54_SHELL, ...TASK57_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "2b1dbbb2aaf2444fd33ced868d11adf818e2de3e3fb32c823650bee861df5809",
  "/index.html": "2b1dbbb2aaf2444fd33ced868d11adf818e2de3e3fb32c823650bee861df5809",
  "/styles.css?release=20261219-aeris-task60-shared": "cb4dad7abefb9fbf6af98fd4777b810d191c4bb34cea4fda0b5e8378838e217e",
  "/product-ui.css?release=20261219-aeris-task60-shared": "f0f79ff3c9d7bbb92d9bc6fc81969f1080e4a73b5c9e9ec4dd87bf0eec45b18e",
  "/design-system.css?release=20261219-aeris-task60-shared": "a9fd3c982b960bcd1d3f773237e45c4a240ead20abf3375e2449c7c73cac6822",
  "/public-experience.css?release=20261219-aeris-task60-shared": "2535d483b0be92884dd4b8f590d5a6f3edc0b2796da24337b123c64be595b77c",
  "/workspace-experience.css?release=20261219-aeris-task60-shared": "d4b8991857ec03941b2939934891f00ae5127541e29fd6e45553f3006e043f71",
  "/spatial-experience.css?release=20261219-aeris-task60-shared": "58a8c0c0dc1a823db654f3f7b6b885b2a75e5032411ed51b779f7bb3b12927f4",
  "/changelog.js?release=20261219-aeris-task60-shared": "e998d5b76eb8607b80846a7cd7675179d25cf58798a08766818c4b7aa8f6a1bf",
  "/learning-sync.js?release=20261219-aeris-task60-shared": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261219-aeris-task60-shared": "b58d47dd1ef7bc95b31bbcfe032a6656442d1a87d8c0cb46c1bb27e3f37b3fa3",
  "/js/core/api.js?release=20261219-aeris-task60-shared": "308c272aba398ad0357008920d3545d74349b4b42d908565a9c9ea1f8dabc9db",
  "/js/core/changelog.js?release=20261219-aeris-task60-shared": "db59a16224aaba85e950fec64d027e4cb8deed0ccaa81d2ac7fac5ae307171f7",
  "/js/core/capabilities.js?release=20261219-aeris-task60-shared": "f0d11ef4d3335835e7ba7d6a39281ff24aba5d6b6e30c9e003490398b6f0a71e",
  "/js/core/config.js?release=20261219-aeris-task60-shared": "092acc0ca48968a15cd9455bd1e9db82268d85dffb0fa22f6dee8e9a08a90db4",
  "/js/core/router.js?release=20261219-aeris-task60-shared": "706e76374c3253686669233aba056caf3052bd44a37f0250e67ae87e3f968bbb",
  "/js/core/session.js?release=20261219-aeris-task60-shared": "1f723c90183584e24ba7cf1c3629c06eeb7542feb5ead036e04d9e5111271e90",
  "/js/core/storage.js?release=20261219-aeris-task60-shared": "08bff907ed9d819a6c95098be029300a8e06cfddd416f20d3656b136a55d2c53",
  "/js/core/ui.js?release=20261219-aeris-task60-shared": "51413e516ee84083c98710096b0295f8bac4aff77cfac1dba0b5e7c757def536",
  "/js/core/design-system.js?release=20261219-aeris-task60-shared": "2f8ef94e2ca14a327b81526825cb3c59ff5ec3db1ff9ddd4fb6a49d4ddb842d2",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task60-shared": "51759c15842cdf9dff51f568bf4c5ae6f8972e5e3c37bab3c8828b41952f76e0",
  "/js/core/download.js?release=20261219-aeris-task60-shared": "041054c1f2dc76df645b6c04aff134e2fbd5e198a3f502893b430f6ae4dd051c",
  "/js/core/perf.js?release=20261219-aeris-task60-shared": "f5f8698746a05f3540203240b1788a7cef8c11e6f786b2bbed2b96a1369e4463",
  "/js/core/motion.js?release=20261219-aeris-task60-shared": "e490d984344c08963e692b5452c81ed3a7582d1b02ec8076375319b9c849d635",
  "/js/core/keyed-list.js?release=20261219-aeris-task60-shared": "428c43a12bf3a7986acf0cbc9e498dcc8a4d62fda35ee62f79f3f1037586c9a0",
  "/js/core/public-experience.js?release=20261219-aeris-task60-shared": "d0071e91cf3dcebe0aa42e934319aa27418c995f1bb36bf340cf92325c897bca",
  "/js/finance/app.js?release=20261219-aeris-task60-shared": "58161b00b8ef277f29db628b64f96ae52babd7eb4bcdad651d9802e36a85fc13",
  "/js/finance/candidates.js?release=20261219-aeris-task60-shared": "ddb28d3b09bff266517cc4310f1888b20250755327a53ffabe3a09b0b519c9a1",
  "/js/finance/disclosure.js?release=20261219-aeris-task60-shared": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task60-shared": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261219-aeris-task60-shared": "6c5f84c4e33572553362e134be1624ba2c103c0fdd3362f7fec4d2cc9ec2c480",
  "/js/transfer/updates.js?release=20261219-aeris-task60-shared": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261219-aeris-task60-shared": "a715b9e4473891256df9e1fe8f71a5ca345272430bfa1d707daa06c4e96a8b43",
  "/js/language/history.js?release=20261219-aeris-task60-shared": "b5485108d7e5f14884137640ee30d8a22df60e2796e017a9782c4b7e3f38108f",
  "/js/language/pdf.js?release=20261219-aeris-task60-shared": "6e7476ab39c93a5d17593e74f18c7f78c558d68ff498acf8f5ca76b4a08b9244",
  "/js/language/mastery.js?release=20261219-aeris-task60-shared": "4d9d5cde1a4b0d46953cc84035ab7520832e274efcbbb0c60854b3d4a063cdd2",
  "/js/language/mastery-state.js?release=20261219-aeris-task60-shared": "69482c1e36a244e22a4ec51875f8a8901a4cc133ac9f171937b3eb03a20227d2",
  "/js/language/mastery-journal.js?release=20261219-aeris-task60-shared": "d2aefb6c079b6d44afa459ff484adef8c800f9fe23a8b1d58b7ee75c2ca75712",
  "/js/language/quiz.js?release=20261219-aeris-task60-shared": "7f190095a063b15fd122f9b33e12cb82fd62c78497d6cdcd9196e4c53998952f",
  "/js/language/speech.js?release=20261219-aeris-task60-shared": "6523ba543732bf546b59a427e174f2d4da7ece7b8406b7795e440eeedf238384",
  "/js/language/speech-rate.js?release=20261219-aeris-task60-shared": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261219-aeris-task60-shared": "309e02e519de311f8f727b32d6c429357d17d56759ca6014fcb5c01d0dca4585",
  "/js/language/wrong-book.js?release=20261219-aeris-task60-shared": "8016bef9cdd481fb38b3ddbab7b1ce994c8d2e4c61ff0d00277caee1ef317242",
  "/js/membership/account.js?release=20261219-aeris-task60-shared": "b28ce3dcf83b9e978de1573ff15daedb696028ddeacc9927bf7b6ec34c0e2a91",
  "/js/membership/plans.js?release=20261219-aeris-task60-shared": "c85f7741ba8df089de6c160f25cc55e89db1027152d9b9d29cba0512507abf57",
  "/js/membership/recharge.js?release=20261219-aeris-task60-shared": "14a9474c6e6b9270543676da1b91a183237793ce98576a2eaa83107fffb90620",
  "/js/admin/formatters.js?release=20261219-aeris-task60-shared": "bfad087587df6ddd4b7b93ef4f0aa7706bc8216725d439f3f4631202c16f984f",
  "/tools.js?release=20261219-aeris-task60-shared": "2776af48839691ee39fc1d0752effed89cf3f6a3491b213f51aac49d267e1e34",
  "/js/tools/catalog.js?release=20261219-aeris-task60-shared": "f5667985d3aa4973ce3e0c4b09d032f22761202f5c168954246da9e49c46b335",
  "/js/tools/file.js?release=20261219-aeris-task60-shared": "e9add2e6697d0769580d9c44f24ccf47360c73ecf029032702d4693eb898e8eb",
  "/js/tools/image.js?release=20261219-aeris-task60-shared": "b144215486f715c4b845bbaf04276f01c4551dba225eba360e4999ff82f4dbcf",
  "/js/tools/random.js?release=20261219-aeris-task60-shared": "6816c70f56bc933052856b9985b0c5f68e7955d879aac1b25b5aa577e1b7418f",
  "/js/tools/runner.js?release=20261219-aeris-task60-shared": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261219-aeris-task60-shared": "a447cfb8960ff072c071c7373f669ec3914d4df2c5fb06008d6b3bd82d5c8566",
  "/js/tools/text.js?release=20261219-aeris-task60-shared": "0d941f54ce10b46832becd956108cc8762766c50c32a04712046412ff0f712e7",
  "/workflows.js?release=20261219-aeris-task60-shared": "3db3111bb6c50b0af46226e31843f72ad65e7bb60b19824a6e566f9e206c6cb9",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261219-aeris-task60-shared": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261219-aeris-task60-shared": "396bcfa0f07236f03acc2b89095d7453f73c40e5d4dbf595157f3fbb41fc742a",
  "/js/core/feature-console.js?release=20261219-aeris-task60-shared": "2e80a8d4ba5b14644ad17fce1d499429e293f675be63ab3897f667645de8a595",
  "/js/core/startup.js?release=20261219-aeris-task60-shared": "a7caf305fd8ca1f9f051a0af779872f108617c9c6eda659d37a787f1f81a4ae6",
  "/js/core/home-widget-layout.js?release=20261219-aeris-task60-shared": "e9d50d736b2c697340778fab8fce4a4f9371daa873d13d25770caa25c173105e",
  "/js/core/home-widgets.js?release=20261219-aeris-task60-shared": "c4b37b552f36ee148014b034401d06e250c797277cc6850ae84fb132901d6a20",
  "/js/core/home-widget-data.js?release=20261219-aeris-task60-shared": "a908e0018aa5d1b41204a6ba01f723d6b9cce7517ba640c777f5be815b343ee0",
  "/js/transfer/upload-part.js?release=20261219-aeris-task60-shared": "9c056cbc926173da40d3670c5a662e16fa0a450e8b0066eb6030a1268fb05b77",
  "/js/core/lazy-controller.js?release=20261219-aeris-task60-shared": "05e1e819793b8230383baf3e10cc21ea3a777f94845389f411500fbfdf1695fd",
  "/js/core/parked-rows.js?release=20261219-aeris-task60-shared": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261219-aeris-task60-shared": "47c35b8bf8cb807cf5667cc939a59f881a56133b1ecb2dc5c42de8b5a6883367",
  "/js/finance/format.js?release=20261219-aeris-task60-shared": "eab13b8365df30854b356f380455784cdbd5c9d99047a9c1fd3931f226066068",
  "/js/tools/digest-worker.js?release=20261219-aeris-task60-shared": "37939bf2273f8c82a4571c25614b858857e3d54912d41cafe04adb71a9b1adbe",
  "/js/language/wrong-review.js?release=20261219-aeris-task60-shared": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task60-shared": "eede12f2d46dd635f7bb8d87ce95faa99286e69bb47020a7439f3e6c9c6650d8",
  "/js/finance/money.js?release=20261219-aeris-task60-shared": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261219-aeris-task60-shared": "bba216241b9145ed5ae00f546808fb8246d28468e6f983a8a3c493a9f579bed2",
  "/js/account/policy-page.js?release=20261219-aeris-task60-shared": "c8abb2165252c470972e12b861f61e66e4be741ebb33da0927444d8ba17166ff",
  "/js/account/policy-version.js?release=20261219-aeris-task60-shared": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261219-aeris-task60-shared": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261219-aeris-task60-shared": "3fa54eaaa0a93e0fcac409066a75977c93b102f62b6c237da21c3176b4244089",
  "/js/core/home-preferences.js?release=20261219-aeris-task60-shared": "c2b6d2838f2f4cdac405c1713b786259b158fa1332460f7f20ac465e8b3ac546",
  "/js/core/home-floating.js?release=20261219-aeris-task60-shared": "9a9acaff45696888beb470e10042ef1dcbb6d6086d96e30a8d2e1941c93581e0",
  "/js/tools/room-store.js?release=20261219-aeris-task60-shared": "18f03ac40876d5ae9a54101d6bf7e067d3cfbeaedb679ef41941a7f174f3c6e7",
  "/js/tools/room-client.js?release=20261219-aeris-task60-shared": "fdf152c679ebb6aa302ddb7951c8090359c4e17ef9209b67fa268dc377e3b671",
  "/js/tools/room-crypto.js?release=20261219-aeris-task60-shared": "4d07380a89b34b5725af787fa4aa6c597a84223f1c85af150f2961d4d4c9ca1a",
  "/js/tools/room-media.js?release=20261219-aeris-task60-shared": "3373b492e12f7bf6e7e57acfe9fc2180a31bed993b9045d14c4c29ec1434aa50",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task60-shared": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261219-aeris-task60-shared": "70cf48f5288795e75a5dc50d58d9e315da11a09f8499296d1186d4d3442f988b",
  "/js/language/study-plan.js?release=20261219-aeris-task60-shared": "77d1ffa61bb7cb83f518a32719f5d1594d5b2348c19e5d1f5d77f72b8c9b04ba",
  "/js/language/study-planner-view.js?release=20261219-aeris-task60-shared": "aea2ac71815404fa98558e6dcb6ba1e5a982b783618362ca51a6fc17384a64c2",
  "/js/tools/share-viewer.js?release=20261219-aeris-task60-shared": "55b34de6ff8aa7721c2515343446c5c858a073655cffc1b98736db20e09ca93e",
  "/share-entry.js?release=20261219-aeris-task60-shared": "633ef5407347d8a9c721315788fdc7035d9ed03eec5059179c146b61111a1e86",
  "/js/language/pk.js?release=20261219-aeris-task60-shared": "60e3bc04c07f5d22d5528394ea9c4db7694ce57862c164a033fd9e55507130be",
  "/js/tools/workflow-rule.js?release=20261219-aeris-task60-shared": "a03036eed33c4c2e8004ea295a810ce526cd81184309513305f2dc408749b11b",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task60-shared": "331353e3286e8096f7f4232357f10c81cc95432014a8b14ec7b47dd070ed9c43",
  "/js/account/event-copy.js?release=20261219-aeris-task60-shared": "744af03aa2afea3e81aac16a1e43a969683ff1c23d886d8986c081a5c50bf274",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task60-shared": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261219-aeris-task60-shared": "04acf6668035557d9071b6392af6f46ee1760d3e2d72aeb72744ffc00c868ab3",
  "/js/core/messages.js?release=20261219-aeris-task60-shared": "72acb9d5cc61c2483ceba8e7029be13278271847078c1f51d924bac9d47f73df",
  "/js/core/language-preference.js?release=20261219-aeris-task60-shared": "2649d0510f00a8a786f355d7a646dd69253e68df34a2ead2aeaccc1ea73a25b9",
  "/js/core/i18n.js?release=20261219-aeris-task60-shared": "cb4cd9c7b44d831aef92bb6db36fc010f68c1536392db5b6ecc70f10a40e9642",
  "/js/account/backup-envelope.js?release=20261219-aeris-task60-shared": "a0982b90a0c02012d1a4e8f6a7f4b35a55de15c0a4e927607d33b6ad99bac426",
  "/js/account/security-copy.js?release=20261219-aeris-task60-shared": "ef6fd6faf7e93af232b61b09577bae6a673f5367f870e8c6517a9d81b0f80f73",
  "/js/account/site-messages.js?release=20261219-aeris-task60-shared": "863a692fd33bbf4178b3f4133cc03ac463be2dcd1b7ad5f67e4994d69bac93b7",
  "/js/admin/console.js?release=20261219-aeris-task60-shared": "73d648d393223d76bdd6af78d0621880c898e1cc96769256179f3115659192da",
  "/js/core/html.js?release=20261219-aeris-task60-shared": "2e58d0cc769cae7239a37731fe7bae080503b4fb7df170d97cf2704f46c60944",
  "/js/core/messages/features.js?release=20261219-aeris-task60-shared": "809fbd110a91f55c7fe8be23eb02fca1ed63636b715141202d5f37c89c56d619",
  "/js/core/messages/operations.js?release=20261219-aeris-task60-shared": "bc288856ca026909514553476d07c364eed08069662d575aa03b0308426694b6",
  "/js/core/messages/services.js?release=20261219-aeris-task60-shared": "5e0fce1b47c9bb2fc13e22113b3dc1708b85e81168cdf51aca1485ad7ff31025",
  "/js/core/messages/workspace.js?release=20261219-aeris-task60-shared": "e0f7ae85a9a984f506a5b85eee0c6ed96de0eb3d45f5b281aa2a62697c0da597",
  "/js/core/offline-recovery.js?release=20261219-aeris-task60-shared": "6934dd69135e11755a2b3623f95fa37193289cec00a49831603bc4085787c57d",
  "/js/core/product-updates.js?release=20261219-aeris-task60-shared": "9bce1ef33e1d6d2e1ef4f6849367524a20b246b4aaf3f44b17c3cddef6a17b72",
  "/js/core/public-trial.js?release=20261219-aeris-task60-shared": "4543e6c8e319260bf91c2d6603f8a8fd93b2d2ccfc680331fcafd7055af4cd06",
  "/js/finance/ledger-model.js?release=20261219-aeris-task60-shared": "18ba9031d86bd357f85dc1c00a1e24de344303bb4857404c4e2f8cc48bb28b55",
  "/js/language/practice.js?release=20261219-aeris-task60-shared": "f823e2762d3bde2bdbb26fa4781174b67cf07344e500205317e63aaf6e933aed",
  "/js/language/review.js?release=20261219-aeris-task60-shared": "66db4b52987f7c149f89421eaf28dd9861f34b6904c8cb7350504e25b9668b3d",
  "/js/language/session-storage.js?release=20261219-aeris-task60-shared": "d83ca11436a70155242c804fffc4027a5340eff90464f5ddf2918d3ce49ef8bd",
  "/js/language/study-dashboard.js?release=20261219-aeris-task60-shared": "fcf0c10878ba8e3e459f7163b6562e35ae500bb2418e5b3e1eb2bd3ff9d41b07",
  "/js/language/sync-controller.js?release=20261219-aeris-task60-shared": "62d978c4658fc87ca8348a84b95a695aba38a6d197c1fba1effeb483bfd9ab11",
  "/js/membership/checkout.js?release=20261219-aeris-task60-shared": "437342923db59ddc9c20e854ab38f67e22bf330ac21bda81df13027c17b25636",
  "/js/tools/file-image-view.js?release=20261219-aeris-task60-shared": "bfdcd62934fb6499d5da9ba928e444c827cc5fc3fa2d7a92231de5ea605604da",
  "/js/tools/random-view.js?release=20261219-aeris-task60-shared": "9835a7a5afc4f1a5b70227198b8b6b41d5a0d381ead15a08f11f3bc67ceba532",
  "/js/tools/text-view.js?release=20261219-aeris-task60-shared": "f4dcbb841d0453d7727c4e0ea2f8a4a4b6dbbe7bf0011ea54072c72dd3c4ed48",
  "/js/tools/workflow-edges.js?release=20261219-aeris-task60-shared": "73ce3410cb61fb2ddc09f252eff3d346c798ecdf8279d1c83cc2df5c4e91b748",
  "/js/tools/workflow-io.js?release=20261219-aeris-task60-shared": "811188f24f3f38f4d2b4eecb0f23a1cc503e9ad58ff6b78ad2a94ce3f12d0d3c",
  "/js/tools/workflow-runner.js?release=20261219-aeris-task60-shared": "abe42a6a0b12d872a8568c5904db86f7981b109bbba13f655665d37ed594aa45",
  "/js/transfer/queue.js?release=20261219-aeris-task60-shared": "806ad0e094c879242b7b4be97f598c39d5021e516e8b2b9712c8f5e8da96c5ca",
  "/js/core/entry-guard.js?release=20261219-aeris-task60-shared": "c7b18569fbbbd0ef79ce1fc90671ff36eadc0c82daf6a8c24b6c78935a26fc17",
  "/assets/knowledge.css?release=20261219-aeris-task60-shared": "7215540826736af0699450ebde1641a5a97c9c24a6e4b4046afc60bbe7a58ec7",
  "/assets/curriculum.css?release=20261219-aeris-task60-shared": "6c1311a82a9d6bcd95eb388d855ed63777b057e18ccfda58d94378a975952285",
  "/assets/profile.css?release=20261219-aeris-task60-shared": "832612419e4af339c82b60637f2c9db88fefdd3e36ba762f00c3a951ed122740"
});
const PUBLICATION_HASH = "33ead9ab9bbaa465dfdb17d0a28d49004cb20f3e07f112496c76126d00945cb4";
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
