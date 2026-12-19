const CACHE = "wyj-shell-20261219-aeris-task54-architecture-es-modules";
const RELEASE = "20261219-aeris-task54-architecture";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261219-aeris-task54-architecture",
  "/product-ui.css?release=20261219-aeris-task54-architecture",
  "/design-system.css?release=20261219-aeris-task54-architecture",
  "/public-experience.css?release=20261219-aeris-task54-architecture",
  "/workspace-experience.css?release=20261219-aeris-task54-architecture",
  "/spatial-experience.css?release=20261219-aeris-task54-architecture",
  "/changelog.js?release=20261219-aeris-task54-architecture",
  "/learning-sync.js?release=20261219-aeris-task54-architecture",
  "/app.js?release=20261219-aeris-task54-architecture",
  "/js/core/api.js?release=20261219-aeris-task54-architecture",
  "/js/core/changelog.js?release=20261219-aeris-task54-architecture",
  "/js/core/capabilities.js?release=20261219-aeris-task54-architecture",
  "/js/core/config.js?release=20261219-aeris-task54-architecture",
  "/js/core/router.js?release=20261219-aeris-task54-architecture",
  "/js/core/session.js?release=20261219-aeris-task54-architecture",
  "/js/core/storage.js?release=20261219-aeris-task54-architecture",
  "/js/core/ui.js?release=20261219-aeris-task54-architecture",
  "/js/core/design-system.js?release=20261219-aeris-task54-architecture",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task54-architecture",
  "/js/core/download.js?release=20261219-aeris-task54-architecture",
  "/js/core/perf.js?release=20261219-aeris-task54-architecture",
  "/js/core/motion.js?release=20261219-aeris-task54-architecture",
  "/js/core/keyed-list.js?release=20261219-aeris-task54-architecture",
  "/js/core/public-experience.js?release=20261219-aeris-task54-architecture",
  "/favicon.ico?release=20261219-aeris-task54-architecture",
  "/assets/brand/favicon-32.png?release=20261219-aeris-task54-architecture",
  "/assets/brand/apple-touch-icon.png?release=20261219-aeris-task54-architecture",
  "/assets/brand/aeris-maskable-512.png?release=20261219-aeris-task54-architecture",
  "/assets/brand/aeris-lockup.png?release=20261219-aeris-task54-architecture",
  "/icon-192.png?release=20261219-aeris-task54-architecture",
  "/icon-512.png?release=20261219-aeris-task54-architecture",
  "/js/finance/app.js?release=20261219-aeris-task54-architecture",
  "/js/finance/candidates.js?release=20261219-aeris-task54-architecture",
  "/js/finance/disclosure.js?release=20261219-aeris-task54-architecture",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task54-architecture",
  "/js/transfer/app.js?release=20261219-aeris-task54-architecture",
  "/js/transfer/updates.js?release=20261219-aeris-task54-architecture",
  "/js/language/achievements.js?release=20261219-aeris-task54-architecture",
  "/js/language/history.js?release=20261219-aeris-task54-architecture",
  "/js/language/pdf.js?release=20261219-aeris-task54-architecture",
  "/js/language/mastery.js?release=20261219-aeris-task54-architecture",
  "/js/language/mastery-state.js?release=20261219-aeris-task54-architecture",
  "/js/language/mastery-journal.js?release=20261219-aeris-task54-architecture",
  "/js/language/quiz.js?release=20261219-aeris-task54-architecture",
  "/js/language/speech.js?release=20261219-aeris-task54-architecture",
  "/js/language/speech-rate.js?release=20261219-aeris-task54-architecture",
  "/js/language/sync-adapter.js?release=20261219-aeris-task54-architecture",
  "/js/language/wrong-book.js?release=20261219-aeris-task54-architecture",
  "/js/membership/account.js?release=20261219-aeris-task54-architecture",
  "/js/membership/plans.js?release=20261219-aeris-task54-architecture",
  "/js/membership/recharge.js?release=20261219-aeris-task54-architecture",
  "/js/admin/formatters.js?release=20261219-aeris-task54-architecture",
  "/tools.js?release=20261219-aeris-task54-architecture",
  "/js/tools/catalog.js?release=20261219-aeris-task54-architecture",
  "/js/tools/file.js?release=20261219-aeris-task54-architecture",
  "/js/tools/image.js?release=20261219-aeris-task54-architecture",
  "/js/tools/random.js?release=20261219-aeris-task54-architecture",
  "/js/tools/runner.js?release=20261219-aeris-task54-architecture",
  "/js/tools/temporary.js?release=20261219-aeris-task54-architecture",
  "/js/tools/text.js?release=20261219-aeris-task54-architecture",
  "/workflows.js?release=20261219-aeris-task54-architecture",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261219-aeris-task54-architecture",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261219-aeris-task54-architecture", "/js/core/feature-console.js?release=20261219-aeris-task54-architecture");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261219-aeris-task54-architecture");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261219-aeris-task54-architecture");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261219-aeris-task54-architecture", "/js/core/home-widget-data.js?release=20261219-aeris-task54-architecture");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261219-aeris-task54-architecture");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261219-aeris-task54-architecture", "/js/core/parked-rows.js?release=20261219-aeris-task54-architecture", "/js/core/dashboard.js?release=20261219-aeris-task54-architecture", "/js/finance/format.js?release=20261219-aeris-task54-architecture", "/js/tools/digest-worker.js?release=20261219-aeris-task54-architecture");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261219-aeris-task54-architecture",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task54-architecture",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261219-aeris-task54-architecture"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261219-aeris-task54-architecture", "/js/account/policy-page.js?release=20261219-aeris-task54-architecture", "/js/account/policy-version.js?release=20261219-aeris-task54-architecture", "/js/account/password-policy.js?release=20261219-aeris-task54-architecture", "/js/account/password-fields.js?release=20261219-aeris-task54-architecture"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261219-aeris-task54-architecture", "/js/core/home-floating.js?release=20261219-aeris-task54-architecture"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261219-aeris-task54-architecture",
  "/js/tools/room-client.js?release=20261219-aeris-task54-architecture",
  "/js/tools/room-crypto.js?release=20261219-aeris-task54-architecture",
  "/js/tools/room-media.js?release=20261219-aeris-task54-architecture",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task54-architecture",
  "/js/tools/room.js?release=20261219-aeris-task54-architecture",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261219-aeris-task54-architecture",
  "/js/language/study-planner-view.js?release=20261219-aeris-task54-architecture",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261219-aeris-task54-architecture",
  "/share-entry.js?release=20261219-aeris-task54-architecture",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261219-aeris-task54-architecture"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261219-aeris-task54-architecture",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task54-architecture",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261219-aeris-task54-architecture",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task54-architecture",
  "/js/core/locale.js?release=20261219-aeris-task54-architecture",
  "/js/core/messages.js?release=20261219-aeris-task54-architecture",
  "/js/core/language-preference.js?release=20261219-aeris-task54-architecture",
  "/js/core/i18n.js?release=20261219-aeris-task54-architecture",
];
const TASK54_SHELL = [
  "/js/account/backup-envelope.js?release=20261219-aeris-task54-architecture",
  "/js/account/security-copy.js?release=20261219-aeris-task54-architecture",
  "/js/account/site-messages.js?release=20261219-aeris-task54-architecture",
  "/js/admin/console.js?release=20261219-aeris-task54-architecture",
  "/js/core/html.js?release=20261219-aeris-task54-architecture",
  "/js/core/messages/access.js?release=20261219-aeris-task54-architecture",
  "/js/core/messages/admin.js?release=20261219-aeris-task54-architecture",
  "/js/core/messages/checkout.js?release=20261219-aeris-task54-architecture",
  "/js/core/messages/extensions.js?release=20261219-aeris-task54-architecture",
  "/js/core/messages/journey.js?release=20261219-aeris-task54-architecture",
  "/js/core/messages/navigation.js?release=20261219-aeris-task54-architecture",
  "/js/core/messages/operations.js?release=20261219-aeris-task54-architecture",
  "/js/core/messages/practice.js?release=20261219-aeris-task54-architecture",
  "/js/core/messages/records.js?release=20261219-aeris-task54-architecture",
  "/js/core/messages/toolbox.js?release=20261219-aeris-task54-architecture",
  "/js/core/messages/validation.js?release=20261219-aeris-task54-architecture",
  "/js/core/offline-recovery.js?release=20261219-aeris-task54-architecture",
  "/js/core/product-feedback.js?release=20261219-aeris-task54-architecture",
  "/js/core/public-trial.js?release=20261219-aeris-task54-architecture",
  "/js/core/release-notes.js?release=20261219-aeris-task54-architecture",
  "/js/finance/ledger-model.js?release=20261219-aeris-task54-architecture",
  "/js/language/practice.js?release=20261219-aeris-task54-architecture",
  "/js/language/review.js?release=20261219-aeris-task54-architecture",
  "/js/language/session-storage.js?release=20261219-aeris-task54-architecture",
  "/js/language/study-dashboard.js?release=20261219-aeris-task54-architecture",
  "/js/language/sync-controller.js?release=20261219-aeris-task54-architecture",
  "/js/membership/checkout.js?release=20261219-aeris-task54-architecture",
  "/js/tools/file-image-view.js?release=20261219-aeris-task54-architecture",
  "/js/tools/random-view.js?release=20261219-aeris-task54-architecture",
  "/js/tools/text-view.js?release=20261219-aeris-task54-architecture",
  "/js/tools/workflow-edges.js?release=20261219-aeris-task54-architecture",
  "/js/tools/workflow-input.js?release=20261219-aeris-task54-architecture",
  "/js/tools/workflow-output.js?release=20261219-aeris-task54-architecture",
  "/js/tools/workflow-runner.js?release=20261219-aeris-task54-architecture",
  "/js/tools/workflow-schema.js?release=20261219-aeris-task54-architecture",
  "/js/transfer/queue.js?release=20261219-aeris-task54-architecture",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL, ...TASK54_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "8d812e6c5de068cbe7f443c2dd5cf352997fc744a7caebb90d883bf59291df93",
  "/index.html": "8d812e6c5de068cbe7f443c2dd5cf352997fc744a7caebb90d883bf59291df93",
  "/styles.css?release=20261219-aeris-task54-architecture": "6eea35328b59e367cfb2d2005e7ae933e8e21bff1e443894f453d1b7bf968738",
  "/product-ui.css?release=20261219-aeris-task54-architecture": "76c7c2432e58b73d93ff645527aec90090956eb3bf2e0ef7adfc4af5decf30d3",
  "/design-system.css?release=20261219-aeris-task54-architecture": "e9751c95e136b361b0c5e4315a983d6338dc43ff973037a93f62cad3e99059ae",
  "/public-experience.css?release=20261219-aeris-task54-architecture": "dc8bc39fca1580c4d4002751c558f901e6aa56b65458c778f04334790edc2e79",
  "/workspace-experience.css?release=20261219-aeris-task54-architecture": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261219-aeris-task54-architecture": "28de273a785e2c27cffb12596f3e4823845a2ae9a2f260ef29fcc591eb96b895",
  "/changelog.js?release=20261219-aeris-task54-architecture": "0c81349662bceba2fc9da2f77b4d4a5f5cb16c1254c8a08e911411bff8c81ba5",
  "/learning-sync.js?release=20261219-aeris-task54-architecture": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261219-aeris-task54-architecture": "e244d501a485609c0ff39ae05627923b06fb00d75e6f8639c3152781d107003d",
  "/js/core/api.js?release=20261219-aeris-task54-architecture": "b494751bc71a78a3456dad6fe05cecde3491d69bef1754aaf470c9ef23f6704d",
  "/js/core/changelog.js?release=20261219-aeris-task54-architecture": "8a3312fe4562fab37b72982300ccff7c3512f06c6ac8eb536a30ca39e8de880b",
  "/js/core/capabilities.js?release=20261219-aeris-task54-architecture": "98b7c8875289d04485348b64e608becfad4df4c1668ba5724368ee487fef27e2",
  "/js/core/config.js?release=20261219-aeris-task54-architecture": "2159b10d3bfda16e329d7f28c41f60dbfe92c5e2e672dc51917ad453b351a1f2",
  "/js/core/router.js?release=20261219-aeris-task54-architecture": "c359a84137f86618a485674ecd75446105f3d5050f6f90d9fe63772eff770690",
  "/js/core/session.js?release=20261219-aeris-task54-architecture": "3784701bf7a2b36aed1065ecfbd9a7ade8877dd22721ef56888702f6820fc914",
  "/js/core/storage.js?release=20261219-aeris-task54-architecture": "4e7d197f6b85b3d5f9485a261431e73d85446d7a02d01451028095209d2da480",
  "/js/core/ui.js?release=20261219-aeris-task54-architecture": "045b1c22829f1ef517403a55726c088315633c7353c7fae65e74efd57af2b26d",
  "/js/core/design-system.js?release=20261219-aeris-task54-architecture": "34dee394bbdddbfa4b9e4f3f871a5f7fbb1a4f7e40ddf97a6f60b886236a6fdf",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task54-architecture": "05725d54d66459f35d37385b10f67fe20c99c475c04096d8d84d5c38ebd67943",
  "/js/core/download.js?release=20261219-aeris-task54-architecture": "1ac0d757470cd36c17405a6dfa0735b41d5b89321ae2b8257974eb96805edc27",
  "/js/core/perf.js?release=20261219-aeris-task54-architecture": "669f4eaaa103a8d58cb63888532406c074e81524021e59f7fe3bf0e0bc6f10a9",
  "/js/core/motion.js?release=20261219-aeris-task54-architecture": "5e428c857ac22c5a5e74213e2ff5516d324697b25d6ce95725295b8aec287e1d",
  "/js/core/keyed-list.js?release=20261219-aeris-task54-architecture": "9a348eac3193b219a39a83d7edf0ff20ed53a33ce038c7af7e040be0078346bc",
  "/js/core/public-experience.js?release=20261219-aeris-task54-architecture": "54c8238dcfd1fc079bfa0363d022498de9e3c8de10db3e8eb1606418423d1ad2",
  "/js/finance/app.js?release=20261219-aeris-task54-architecture": "5c1f33be4d922abe77949866866cdd17277b991a32ad494364b7b5336aeae099",
  "/js/finance/candidates.js?release=20261219-aeris-task54-architecture": "5b6440c2dc1f59c2545b2416b5b0599ebea378e05ca8b465482bb7079349ab14",
  "/js/finance/disclosure.js?release=20261219-aeris-task54-architecture": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task54-architecture": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261219-aeris-task54-architecture": "830d81703ae14a68eb97fc193d21ff79a7fcaf4c2bf8d9bb302a0002b55de029",
  "/js/transfer/updates.js?release=20261219-aeris-task54-architecture": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261219-aeris-task54-architecture": "149b9a3e2db5723a0e9a6e4b3d11ddca029d576bae50502c2fe007ac53abb4d0",
  "/js/language/history.js?release=20261219-aeris-task54-architecture": "edc0794de7dc05c806b6843539402675cbd943bb633f725a7c532c7b363e9509",
  "/js/language/pdf.js?release=20261219-aeris-task54-architecture": "bde12ad884c8462f2653c90cf83fcbebd9f4356ec25297dada4cb0b1a9fd76aa",
  "/js/language/mastery.js?release=20261219-aeris-task54-architecture": "547a5f5f0894574b56feec8e27808fe9430ecb5e8edccf802449dd5d160aa775",
  "/js/language/mastery-state.js?release=20261219-aeris-task54-architecture": "2ce521d679d36fd225ff8323b893068f9674b202416cb7a0e4912594daa3a629",
  "/js/language/mastery-journal.js?release=20261219-aeris-task54-architecture": "e6d76a55dd128b2dc5b25246d74fb58f7f8d0d3d08f70997f3e187cc45ca3973",
  "/js/language/quiz.js?release=20261219-aeris-task54-architecture": "0a0e90de53008364c69db32452d5a87c97b376a1b5a993922d42cfd584e3b7eb",
  "/js/language/speech.js?release=20261219-aeris-task54-architecture": "949a14ae3412e8d911df2c18e2129eafec7e927d21110bfc7bf1955f552c6b82",
  "/js/language/speech-rate.js?release=20261219-aeris-task54-architecture": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261219-aeris-task54-architecture": "7d70b703a463d924041cbb7be179434bf653fd2ebb931d6c17fe49cf6f6022dc",
  "/js/language/wrong-book.js?release=20261219-aeris-task54-architecture": "88d7cd95bacde3056601184242dfba6db77cb15aa6e9b018f335e057fd955adf",
  "/js/membership/account.js?release=20261219-aeris-task54-architecture": "340f6bc8ed4f68d4bc18d7b410d5af1133cda296ab5168a56e59e0c876fd0220",
  "/js/membership/plans.js?release=20261219-aeris-task54-architecture": "ee86c64115e80aa6b267a48b7b1ae7c78e88ebd9631e49f4792751a541b59974",
  "/js/membership/recharge.js?release=20261219-aeris-task54-architecture": "fb2861ffdfe2323ccbb32aa50f9a64cb98ce278745753220c29eb1467aa3e918",
  "/js/admin/formatters.js?release=20261219-aeris-task54-architecture": "85859566395dfdb15f103152738cfa06c011e77c7b10d84abe0d32bfc55b7dec",
  "/tools.js?release=20261219-aeris-task54-architecture": "0f22a233012191341cf672ccc66321e601743e4d148eadef12aa2bf5cc13864d",
  "/js/tools/catalog.js?release=20261219-aeris-task54-architecture": "b5726ff801565a71820760b962aa62bdfefeebb4f1d06ea113c2f4e840956b85",
  "/js/tools/file.js?release=20261219-aeris-task54-architecture": "1d9d2b416eef282e3b097adb8fe3688be5f08ef63ea1a1520e6f0e6a7507b7d3",
  "/js/tools/image.js?release=20261219-aeris-task54-architecture": "0b323ebd06f4eddfdd782314c47753a751883569a166f2015bc69e3221bd3cc9",
  "/js/tools/random.js?release=20261219-aeris-task54-architecture": "dd86201d5df98c56d08c7674fcea3e808becefa6852c8ccc82f86cc3514f110d",
  "/js/tools/runner.js?release=20261219-aeris-task54-architecture": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261219-aeris-task54-architecture": "98dd7fc1cba6a7e6a63f657a9f919697eb4f3973fa0bbb64b2038723f5341081",
  "/js/tools/text.js?release=20261219-aeris-task54-architecture": "50b280d064899002ed9744061d9adb7b5e3769542a51d49d8294d5b8b08b0a9f",
  "/workflows.js?release=20261219-aeris-task54-architecture": "c343d42bab8f67b158c90e342337deedecd6c525438ba9be55d5996f015cb15c",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261219-aeris-task54-architecture": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261219-aeris-task54-architecture": "6d70cf83f73e0ffa5bb1c38ddf2f553e60f3b8b88570a656c1b276792974904b",
  "/js/core/feature-console.js?release=20261219-aeris-task54-architecture": "2858bf922377fd498b4fa2ca800dc22153de0da5d4829b9f131ba9cf0cf3cf35",
  "/js/core/startup.js?release=20261219-aeris-task54-architecture": "6b586e2d0a6fef2d1237928782d8280d959ccbc41bdc76683f4c69f2ca43e22d",
  "/js/core/home-widget-layout.js?release=20261219-aeris-task54-architecture": "45065b0145e41e8babeb40f61ed78e8ba70da47dec5b87e5dee044f9b8187be1",
  "/js/core/home-widgets.js?release=20261219-aeris-task54-architecture": "bbeb0351e57c68e80f211b04e29f281a6318783fad3049777c695893ac3701c0",
  "/js/core/home-widget-data.js?release=20261219-aeris-task54-architecture": "b338b94422c85571e58385d17a84037aa25fe9e093af506605ed74f60bdd5da9",
  "/js/transfer/upload-part.js?release=20261219-aeris-task54-architecture": "cfafd812817f3997a92b6713ce6d66b35b2e205727ba2006c5d393361f578d0a",
  "/js/core/lazy-controller.js?release=20261219-aeris-task54-architecture": "05e1e819793b8230383baf3e10cc21ea3a777f94845389f411500fbfdf1695fd",
  "/js/core/parked-rows.js?release=20261219-aeris-task54-architecture": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261219-aeris-task54-architecture": "e7cf4088ef722c62079d7e4179bc92f81f89153d03fd1436782221a1f492c223",
  "/js/finance/format.js?release=20261219-aeris-task54-architecture": "7924beddae9ff95de03810849989b90f26545594951098e2ea14afa5300cc600",
  "/js/tools/digest-worker.js?release=20261219-aeris-task54-architecture": "ca26c5eae0de9eab732893b4608d7bb8f1f7b8ca264465b615ec504e9aab67ab",
  "/js/language/wrong-review.js?release=20261219-aeris-task54-architecture": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task54-architecture": "322e401a96dfc95626ceaf2b2a00d9d780434c77745b7a43e03c338e2b9aee8d",
  "/js/finance/money.js?release=20261219-aeris-task54-architecture": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261219-aeris-task54-architecture": "095dfb3e04c54507f3247f67122be5f05d9b26cc4569542869404420de8239ab",
  "/js/account/policy-page.js?release=20261219-aeris-task54-architecture": "9ff6f98722cd8840aa19a271841e5385ee046e6d692b4e9642fd19cd25bee481",
  "/js/account/policy-version.js?release=20261219-aeris-task54-architecture": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261219-aeris-task54-architecture": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261219-aeris-task54-architecture": "874ce5aa81865ae303e5ffa5e210db27d68f08046ab3a54dc2acdd8956cb62c7",
  "/js/core/home-preferences.js?release=20261219-aeris-task54-architecture": "92178a89de7b56a19aca411308200783e41f9fae03465b6aef258f3bde04e90c",
  "/js/core/home-floating.js?release=20261219-aeris-task54-architecture": "5f8cd398d640afe119e47b8583f46c06d6025e573cc4992395aa6c11c368f6ab",
  "/js/tools/room-store.js?release=20261219-aeris-task54-architecture": "42cd7d06b09141729a5bc4685b9849ef1ced27ae222fba660c10989649d45e28",
  "/js/tools/room-client.js?release=20261219-aeris-task54-architecture": "415ea88d3b69e5a9a415565b6c9f0c6b563507797915d494bab61dc9253f37bf",
  "/js/tools/room-crypto.js?release=20261219-aeris-task54-architecture": "1fa6af19a266c2d23e5401e8a5e3f0b1b7b9d0cdac904866a603032bc42fcb90",
  "/js/tools/room-media.js?release=20261219-aeris-task54-architecture": "5085f1d793d25911bbfac7ec43c48c2f8c7429e217885770e13570a732729084",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task54-architecture": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261219-aeris-task54-architecture": "28196c753290dc6ac27d8159bd1ad8c0a473469a9de0c44dbeb90fd8dc54f9ca",
  "/js/language/study-plan.js?release=20261219-aeris-task54-architecture": "4f2f871affbdb25022c24037a8b54bcfcd5da6c9e04f6a1943b3dc4c79b23974",
  "/js/language/study-planner-view.js?release=20261219-aeris-task54-architecture": "8cae7db29761623c7d2d4b7f9008ef87c677de93d602247f753aea05269e6edb",
  "/js/tools/share-viewer.js?release=20261219-aeris-task54-architecture": "782110df2d08d4a95d760de9b88b14ab6b239bcaf78e504916ffb2921fb3a73e",
  "/share-entry.js?release=20261219-aeris-task54-architecture": "2e9399538d74df662f9559af48ddf28cfb5af411e75db349944331df3e5b30ea",
  "/js/language/pk.js?release=20261219-aeris-task54-architecture": "df19e2cd344858ad84b615ee35f06afa0632aa85bedf2c7ded70f5706a93aa56",
  "/js/tools/workflow-rule.js?release=20261219-aeris-task54-architecture": "3c1a08d6dc0ee215a0fb4e8efc28f10e3dc9bd226c9248654f5f7431428c2c64",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task54-architecture": "ac268692f41a2bafaa2042ab0893f283632e64b2a4cd23b3aa049dde453d2d22",
  "/js/account/event-copy.js?release=20261219-aeris-task54-architecture": "29d4a94080364dc2ddcce89fb7ac3c6401d63402d4275aaa199a66c9a6686a82",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task54-architecture": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261219-aeris-task54-architecture": "04acf6668035557d9071b6392af6f46ee1760d3e2d72aeb72744ffc00c868ab3",
  "/js/core/messages.js?release=20261219-aeris-task54-architecture": "fa186136eb437c7dda89f3cda8e6b0f76a2e3b17ed51780055e17d51e2703508",
  "/js/core/language-preference.js?release=20261219-aeris-task54-architecture": "facbb30baffb0ddf8f6af1ce86b4369dce539a986cd562a7365c1b6ff80ab689",
  "/js/core/i18n.js?release=20261219-aeris-task54-architecture": "f90107ec3a4ad28b95b621f59e87470155d7038ed9ce4841708a4d8f280e9dfb",
  "/js/account/backup-envelope.js?release=20261219-aeris-task54-architecture": "8e4d198183ebe911ae89111acf7ecb87ed4b3de07b1a3b7ad4897f32244d68fe",
  "/js/account/security-copy.js?release=20261219-aeris-task54-architecture": "3a04aa38fdad5a1d5438b82c7b49dd05e628051f03c314e2ee706a5cad33825e",
  "/js/account/site-messages.js?release=20261219-aeris-task54-architecture": "d9475505c8f35895fc539f297caaaacbdf4a57e67c5330b28d92f3054ff0b2ab",
  "/js/admin/console.js?release=20261219-aeris-task54-architecture": "a685b64a29f3646a18024e68d435b0cc5b6da28cfc448237548ffbe9f87ff0f6",
  "/js/core/html.js?release=20261219-aeris-task54-architecture": "2e58d0cc769cae7239a37731fe7bae080503b4fb7df170d97cf2704f46c60944",
  "/js/core/messages/access.js?release=20261219-aeris-task54-architecture": "6816e2b9830e761e88e72029b77e4834a15a09cde843c15969c13d86c18baf73",
  "/js/core/messages/admin.js?release=20261219-aeris-task54-architecture": "13c6189cda1c38446f0839ad2c1e76e9c6cade9d632309835cd78c5d57b31d48",
  "/js/core/messages/checkout.js?release=20261219-aeris-task54-architecture": "5e2762813e0e95a0b8cd730fec12730617a119958306df68bbb204176be82985",
  "/js/core/messages/extensions.js?release=20261219-aeris-task54-architecture": "b398fc3de36ada2475fd1d85a21e808bce847b5a471c234ef4dcf65571fa3fcd",
  "/js/core/messages/journey.js?release=20261219-aeris-task54-architecture": "118b1b8878b5e4d60ecb7f8c94ea58470ba8fddbd0e396ef5ab03c38e04849fc",
  "/js/core/messages/navigation.js?release=20261219-aeris-task54-architecture": "7ab3cd8cf07c2fdf4589b4588d4a66256784ecce0c7d4a14fcec5206564daf0c",
  "/js/core/messages/operations.js?release=20261219-aeris-task54-architecture": "7845067f59a326baa6480e59c3f018fe5a5d0c1da148c5bb550d6f0ea0faf8d5",
  "/js/core/messages/practice.js?release=20261219-aeris-task54-architecture": "136df74b293c71699556e4211049c876966f087e9a387dc284a79c14cf53ae1c",
  "/js/core/messages/records.js?release=20261219-aeris-task54-architecture": "dc14ba486e8da5bd2ae11b69e610475dbcf328f2ecf05adcb036dd277dad070a",
  "/js/core/messages/toolbox.js?release=20261219-aeris-task54-architecture": "54ee3bc0d38f95e6c06665525a940e966d6713188f1e2308e5d9ff297ce310a6",
  "/js/core/messages/validation.js?release=20261219-aeris-task54-architecture": "742ab63aaccb4b5a4042e1081d3791c67a036d203a57bbf56af35f918d3a5e2f",
  "/js/core/offline-recovery.js?release=20261219-aeris-task54-architecture": "5db5978720e1d6b21b0f7bc2eab78e591145234713e82cba91b2d074202b39ea",
  "/js/core/product-feedback.js?release=20261219-aeris-task54-architecture": "3727e4516c4fd0ffa6d6be197ab5337b1b4a33a0ae2154fc8fe8235879a233b8",
  "/js/core/public-trial.js?release=20261219-aeris-task54-architecture": "4298c5da06de02f0905fbf159d13f4ed72487cab1e8db7e224d78e995adbcfa7",
  "/js/core/release-notes.js?release=20261219-aeris-task54-architecture": "ba1d5ca61c649bd1eb5858e949d9ffb69ff8832c2352a74dbc271a00f331fdba",
  "/js/finance/ledger-model.js?release=20261219-aeris-task54-architecture": "c25f92d8b1007d91cdb11610aa1fafdfefc1d9793daecf24ee23501d4ef5e301",
  "/js/language/practice.js?release=20261219-aeris-task54-architecture": "074c389f4b09ee637a44f3d9f1d9622e34d5b9fb8732dc8786e22a4ba03ff987",
  "/js/language/review.js?release=20261219-aeris-task54-architecture": "226ba7452d58672f2db9336635e5313b75538f6c696fe605839b27e9571b1d3f",
  "/js/language/session-storage.js?release=20261219-aeris-task54-architecture": "fd9e12ce8e3314b8683ab6125d6937d253401cdc8c4327ec74fee35bf2a93d9e",
  "/js/language/study-dashboard.js?release=20261219-aeris-task54-architecture": "f2d45ffb1bc8ab975862d37fb60a1bfbd6a77d3b611f33a7daa35eeb5ca4613f",
  "/js/language/sync-controller.js?release=20261219-aeris-task54-architecture": "0676dccd557857d321ec4d7b984c0cd58c4c97319eb9b7baa051b44530619bad",
  "/js/membership/checkout.js?release=20261219-aeris-task54-architecture": "f0bf728dde23d64a959f1ee4e80a040207766184c77e109023b29490bf8d752e",
  "/js/tools/file-image-view.js?release=20261219-aeris-task54-architecture": "6508b6140b36ee8c33b6592f220f23ed871c022bbbebcd2127a0bc60714531ae",
  "/js/tools/random-view.js?release=20261219-aeris-task54-architecture": "bbebe1c45d062861f314d2ccdac4e2ab6dc30dcd6975d80101b7681515a5872e",
  "/js/tools/text-view.js?release=20261219-aeris-task54-architecture": "a5d030e79a8200f608f70cdb7038fd85a4452282782f1ae8c017e9dbf0ce12e2",
  "/js/tools/workflow-edges.js?release=20261219-aeris-task54-architecture": "73ce3410cb61fb2ddc09f252eff3d346c798ecdf8279d1c83cc2df5c4e91b748",
  "/js/tools/workflow-input.js?release=20261219-aeris-task54-architecture": "6bc75ef24d14fbd568bb459ea07d794d879605553869ba319888389b985c83de",
  "/js/tools/workflow-output.js?release=20261219-aeris-task54-architecture": "4219830066b4391ca7f7a67036c3f407c183b1b8285b611ab543d3b42e59e7dd",
  "/js/tools/workflow-runner.js?release=20261219-aeris-task54-architecture": "06036f3a9718e1d7aff3fb083db27be63f794162d9c279e9fdb6e83c2dbc5889",
  "/js/tools/workflow-schema.js?release=20261219-aeris-task54-architecture": "f69f747aac8eb4602a489cdc9e08a2ee6b09d0f8969ad01c707c4fd3b56ebf90",
  "/js/transfer/queue.js?release=20261219-aeris-task54-architecture": "806ad0e094c879242b7b4be97f598c39d5021e516e8b2b9712c8f5e8da96c5ca"
});
const PUBLICATION_HASH = "9346aa2f5b67a6c8ac1f31bf824b7aa8505d13d8e3d47a88670631a04471771b";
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
