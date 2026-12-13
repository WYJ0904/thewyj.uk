const CACHE = "wyj-shell-20261213-aeris-task46-seo-es-modules";
const RELEASE = "20261213-aeris-task46-seo";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261213-aeris-task46-seo",
  "/product-ui.css?release=20261213-aeris-task46-seo",
  "/design-system.css?release=20261213-aeris-task46-seo",
  "/public-experience.css?release=20261213-aeris-task46-seo",
  "/workspace-experience.css?release=20261213-aeris-task46-seo",
  "/spatial-experience.css?release=20261213-aeris-task46-seo",
  "/changelog.js?release=20261213-aeris-task46-seo",
  "/learning-sync.js?release=20261213-aeris-task46-seo",
  "/app.js?release=20261213-aeris-task46-seo",
  "/js/core/api.js?release=20261213-aeris-task46-seo",
  "/js/core/changelog.js?release=20261213-aeris-task46-seo",
  "/js/core/capabilities.js?release=20261213-aeris-task46-seo",
  "/js/core/config.js?release=20261213-aeris-task46-seo",
  "/js/core/router.js?release=20261213-aeris-task46-seo",
  "/js/core/session.js?release=20261213-aeris-task46-seo",
  "/js/core/storage.js?release=20261213-aeris-task46-seo",
  "/js/core/ui.js?release=20261213-aeris-task46-seo",
  "/js/core/design-system.js?release=20261213-aeris-task46-seo",
  "/js/core/public-ui-policy.js?release=20261213-aeris-task46-seo",
  "/js/core/download.js?release=20261213-aeris-task46-seo",
  "/js/core/perf.js?release=20261213-aeris-task46-seo",
  "/js/core/motion.js?release=20261213-aeris-task46-seo",
  "/js/core/keyed-list.js?release=20261213-aeris-task46-seo",
  "/js/core/public-experience.js?release=20261213-aeris-task46-seo",
  "/favicon.ico?release=20261213-aeris-task46-seo",
  "/assets/brand/favicon-32.png?release=20261213-aeris-task46-seo",
  "/assets/brand/apple-touch-icon.png?release=20261213-aeris-task46-seo",
  "/assets/brand/aeris-maskable-512.png?release=20261213-aeris-task46-seo",
  "/assets/brand/aeris-lockup.png?release=20261213-aeris-task46-seo",
  "/icon-192.png?release=20261213-aeris-task46-seo",
  "/icon-512.png?release=20261213-aeris-task46-seo",
  "/js/finance/app.js?release=20261213-aeris-task46-seo",
  "/js/finance/candidates.js?release=20261213-aeris-task46-seo",
  "/js/finance/disclosure.js?release=20261213-aeris-task46-seo",
  "/js/finance/notification-ledger.js?release=20261213-aeris-task46-seo",
  "/js/transfer/app.js?release=20261213-aeris-task46-seo",
  "/js/transfer/updates.js?release=20261213-aeris-task46-seo",
  "/js/language/achievements.js?release=20261213-aeris-task46-seo",
  "/js/language/history.js?release=20261213-aeris-task46-seo",
  "/js/language/pdf.js?release=20261213-aeris-task46-seo",
  "/js/language/mastery.js?release=20261213-aeris-task46-seo",
  "/js/language/mastery-state.js?release=20261213-aeris-task46-seo",
  "/js/language/mastery-journal.js?release=20261213-aeris-task46-seo",
  "/js/language/quiz.js?release=20261213-aeris-task46-seo",
  "/js/language/speech.js?release=20261213-aeris-task46-seo",
  "/js/language/speech-rate.js?release=20261213-aeris-task46-seo",
  "/js/language/sync-adapter.js?release=20261213-aeris-task46-seo",
  "/js/language/wrong-book.js?release=20261213-aeris-task46-seo",
  "/js/membership/account.js?release=20261213-aeris-task46-seo",
  "/js/membership/plans.js?release=20261213-aeris-task46-seo",
  "/js/membership/recharge.js?release=20261213-aeris-task46-seo",
  "/js/admin/formatters.js?release=20261213-aeris-task46-seo",
  "/tools.js?release=20261213-aeris-task46-seo",
  "/js/tools/catalog.js?release=20261213-aeris-task46-seo",
  "/js/tools/file.js?release=20261213-aeris-task46-seo",
  "/js/tools/image.js?release=20261213-aeris-task46-seo",
  "/js/tools/random.js?release=20261213-aeris-task46-seo",
  "/js/tools/runner.js?release=20261213-aeris-task46-seo",
  "/js/tools/temporary.js?release=20261213-aeris-task46-seo",
  "/js/tools/text.js?release=20261213-aeris-task46-seo",
  "/workflows.js?release=20261213-aeris-task46-seo",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261213-aeris-task46-seo",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261213-aeris-task46-seo", "/js/core/feature-console.js?release=20261213-aeris-task46-seo");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261213-aeris-task46-seo");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261213-aeris-task46-seo");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261213-aeris-task46-seo", "/js/core/home-widget-data.js?release=20261213-aeris-task46-seo");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261213-aeris-task46-seo");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261213-aeris-task46-seo", "/js/core/parked-rows.js?release=20261213-aeris-task46-seo", "/js/core/dashboard.js?release=20261213-aeris-task46-seo", "/js/finance/format.js?release=20261213-aeris-task46-seo", "/js/tools/digest-worker.js?release=20261213-aeris-task46-seo");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261213-aeris-task46-seo",
  "/js/language/wrong-review-sync.js?release=20261213-aeris-task46-seo",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261213-aeris-task46-seo"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261213-aeris-task46-seo", "/js/account/policy-page.js?release=20261213-aeris-task46-seo", "/js/account/policy-version.js?release=20261213-aeris-task46-seo", "/js/account/password-policy.js?release=20261213-aeris-task46-seo", "/js/account/password-fields.js?release=20261213-aeris-task46-seo"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261213-aeris-task46-seo", "/js/core/home-floating.js?release=20261213-aeris-task46-seo"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261213-aeris-task46-seo",
  "/js/tools/room-client.js?release=20261213-aeris-task46-seo",
  "/js/tools/room-crypto.js?release=20261213-aeris-task46-seo",
  "/js/tools/room-media.js?release=20261213-aeris-task46-seo",
  "/js/tools/openpgp-6.3.3.js?release=20261213-aeris-task46-seo",
  "/js/tools/room.js?release=20261213-aeris-task46-seo",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261213-aeris-task46-seo",
  "/js/language/study-planner-view.js?release=20261213-aeris-task46-seo",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261213-aeris-task46-seo",
  "/share-entry.js?release=20261213-aeris-task46-seo",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261213-aeris-task46-seo"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261213-aeris-task46-seo",
  "/js/tools/workflow-automation.js?release=20261213-aeris-task46-seo",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261213-aeris-task46-seo",
  "/js/tools/catalog-locales.js?release=20261213-aeris-task46-seo",
  "/js/core/locale.js?release=20261213-aeris-task46-seo",
  "/js/core/messages.js?release=20261213-aeris-task46-seo",
  "/js/core/language-preference.js?release=20261213-aeris-task46-seo",
  "/js/core/i18n.js?release=20261213-aeris-task46-seo",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "bca3ae1b869da5c850b92254dc14e817481fa73ed07534e56e468b9f9d13cb01",
  "/index.html": "bca3ae1b869da5c850b92254dc14e817481fa73ed07534e56e468b9f9d13cb01",
  "/styles.css?release=20261213-aeris-task46-seo": "27759429a0f7710ab372c9a00c2dc7a767e887f907761bf92dcf52d75150eab5",
  "/product-ui.css?release=20261213-aeris-task46-seo": "76c7c2432e58b73d93ff645527aec90090956eb3bf2e0ef7adfc4af5decf30d3",
  "/design-system.css?release=20261213-aeris-task46-seo": "e9751c95e136b361b0c5e4315a983d6338dc43ff973037a93f62cad3e99059ae",
  "/public-experience.css?release=20261213-aeris-task46-seo": "dc8bc39fca1580c4d4002751c558f901e6aa56b65458c778f04334790edc2e79",
  "/workspace-experience.css?release=20261213-aeris-task46-seo": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261213-aeris-task46-seo": "4d9009a81d6dc54bcacc56ce98cd021907284d062089fb5c40a8a4f784c1a1dd",
  "/changelog.js?release=20261213-aeris-task46-seo": "e010614b3888d1df52864a56aeba54aa645a01197cec6a3a5500d842e72da66d",
  "/learning-sync.js?release=20261213-aeris-task46-seo": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261213-aeris-task46-seo": "f349f3f7cec6de8a13c0ff0c912d4bd04e40ab3e9e57e463092d5420d5340699",
  "/js/core/api.js?release=20261213-aeris-task46-seo": "60f01aea80f7b9f616f3a7499e7635906f7cd1f60dcb6f9f45cdfb11a7f77bb3",
  "/js/core/changelog.js?release=20261213-aeris-task46-seo": "2b86800b1ff26df56c1687dd4d152551b52b831ad34ddf8d45bb4f14cda5acea",
  "/js/core/capabilities.js?release=20261213-aeris-task46-seo": "a0d15131bbca11b15f82244cbee9bc2086cfe37604f394ee0b4e85f83d634377",
  "/js/core/config.js?release=20261213-aeris-task46-seo": "4d6ea02758af778fef1e7a2d0e801c494b45eeb27a74e950dedbfd6955d938dd",
  "/js/core/router.js?release=20261213-aeris-task46-seo": "d4ef28a3a413da4bd2cd06558357611204840f3b331ff3445c83b01b3b68450e",
  "/js/core/session.js?release=20261213-aeris-task46-seo": "7f9f5a6a7683108184c078eff31af23e78a4a1eacc0ccd73edb7312cf887a82e",
  "/js/core/storage.js?release=20261213-aeris-task46-seo": "2484b3a8eb70e396d6153cec14013748cc108e851f442aed722565e073493fc2",
  "/js/core/ui.js?release=20261213-aeris-task46-seo": "3f0d84c7cb1db7ab37175993cd40f717c48f2ec66dc95067654bc96911de54e2",
  "/js/core/design-system.js?release=20261213-aeris-task46-seo": "1a9e4a2d57038a29cec4068b70d102bb525f3165615cdfe7eb5051416d9cb734",
  "/js/core/public-ui-policy.js?release=20261213-aeris-task46-seo": "b9b53eac5abf445f00fe74bdf133216e6b9183c4a0dffabb040161e53379dbb6",
  "/js/core/download.js?release=20261213-aeris-task46-seo": "a411df0d66165f732cfd468144330b4acb7fc100e6c9e767eb40b55aa9d1ceff",
  "/js/core/perf.js?release=20261213-aeris-task46-seo": "01cb63f5112b0a9b9bd40755fa8c41da443b18bf685060af1803ff9a5fc4064e",
  "/js/core/motion.js?release=20261213-aeris-task46-seo": "6ec73b520e025b14630aea5c837418d40ed612d3e5c89228448afb4321586185",
  "/js/core/keyed-list.js?release=20261213-aeris-task46-seo": "3d24ff799f8bc5c5f3336c702ae61201a7613e4fc11a92fe6242ed16b0853ea8",
  "/js/core/public-experience.js?release=20261213-aeris-task46-seo": "f5d731362134048a72c31288318265e396452712252c5c72694a3996c759ddd6",
  "/js/finance/app.js?release=20261213-aeris-task46-seo": "2cd675d54c7323760cce1bc357e7b7df6ffe4584c35e6b9b4deeb148c08f9e79",
  "/js/finance/candidates.js?release=20261213-aeris-task46-seo": "7981e0976434fc164169d0386959af5314fb4ca5f698d4393460a58a452853df",
  "/js/finance/disclosure.js?release=20261213-aeris-task46-seo": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261213-aeris-task46-seo": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261213-aeris-task46-seo": "c69aaca9271d1c395be864575b76f9dfe756bbf6e092387f9640ca68de8a1063",
  "/js/transfer/updates.js?release=20261213-aeris-task46-seo": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261213-aeris-task46-seo": "19e8a9312df282e232a059e0dfb4ed887ca67cfc39d2b28f006fa170ab0e248f",
  "/js/language/history.js?release=20261213-aeris-task46-seo": "97a4c9b73aca92ba5b463462e3426d0d84907332fc665a4ea216ecae98729e97",
  "/js/language/pdf.js?release=20261213-aeris-task46-seo": "e71804207840ad7cbcd274253e6928a105736c135a332d5f05f5cf0c3becb7ec",
  "/js/language/mastery.js?release=20261213-aeris-task46-seo": "e999441c78127e16c3a2b667680128c149e767b9da091eb8a7c2322c0a4e5a19",
  "/js/language/mastery-state.js?release=20261213-aeris-task46-seo": "551fa99ceef2d6333259ea1c2a6303a652ea6c1bbd0a3bdb52dc3b83c748b1ff",
  "/js/language/mastery-journal.js?release=20261213-aeris-task46-seo": "7b1cfff134195c025314ce7d5d90df3b7c8166daeb132585639b467e3b6e79dd",
  "/js/language/quiz.js?release=20261213-aeris-task46-seo": "725f8a8d9dc2df3b70ec754ef2666253574296d15cac10d4afcffc7702b8f805",
  "/js/language/speech.js?release=20261213-aeris-task46-seo": "600afabbaf9f1d4ea399b5161d3b21b6ccde36c03cda0cb249cc6ecaf74b8b4c",
  "/js/language/speech-rate.js?release=20261213-aeris-task46-seo": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261213-aeris-task46-seo": "7e2412aa0c631b890bdc300cebc17ff29dfd468dd050c0959cd8df69713c2b7e",
  "/js/language/wrong-book.js?release=20261213-aeris-task46-seo": "107942887c00b6fa38d3e4c6dc05f587b54ce83d4e864a2c984f98844a882cf6",
  "/js/membership/account.js?release=20261213-aeris-task46-seo": "6c3b202edb8df8cfe4721b54541f3610ece4b70aa011103da87d4716fe38a5fc",
  "/js/membership/plans.js?release=20261213-aeris-task46-seo": "424f9b676bb4aa8501f1f79fac9d4f54d54dd43fbef041e9271b792761cb37c8",
  "/js/membership/recharge.js?release=20261213-aeris-task46-seo": "8eef5e0098d049dd72ae05a065bfe5a04afad96e316f1afd6bca6299dc1f596f",
  "/js/admin/formatters.js?release=20261213-aeris-task46-seo": "3c89f627cb4a405f49ddd25cf67c5f0343a7da125a5098ec16a8cdc476b9c64e",
  "/tools.js?release=20261213-aeris-task46-seo": "27b4c412281e28c2f71cd6c3e3492a981efab7bbd6614a6b8978cda2e54a9a66",
  "/js/tools/catalog.js?release=20261213-aeris-task46-seo": "612c5a70fecc9c8b47a51fd3a3b1079f516238b7794f7d7e62c04e22bd6ed125",
  "/js/tools/file.js?release=20261213-aeris-task46-seo": "03ac1e9dbc2ad9fe05691e14dc42ec396531d67871d824c3c949f8fef997c7ec",
  "/js/tools/image.js?release=20261213-aeris-task46-seo": "d4bcd8a94e651191c72f7db2324012c93a8178b54bfa1a8f5fa5b27b55b7f235",
  "/js/tools/random.js?release=20261213-aeris-task46-seo": "8ae2f42705be470e0bb9786e8d5344076d0960b01af2e704891b35d24d89e8f8",
  "/js/tools/runner.js?release=20261213-aeris-task46-seo": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261213-aeris-task46-seo": "b008d85b046ed4642fad1fd6075535708cbf8119d9f0f4f759e39abb34dbc1ac",
  "/js/tools/text.js?release=20261213-aeris-task46-seo": "ba823178ec0df681b2b7d69692b3b14cb819c0bc22615c94a7ff1622b756570a",
  "/workflows.js?release=20261213-aeris-task46-seo": "8e2b1c50a67b8a9ccc7003aee4d1e9abce56b98d5fb9d4d43fca7248304a9d6b",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261213-aeris-task46-seo": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261213-aeris-task46-seo": "ef89e1743beba5f7df2fb57254570e698331a9a6a17d48da643f71814d3d8307",
  "/js/core/feature-console.js?release=20261213-aeris-task46-seo": "f6ef49e5d3ee0a438e556afc3ad37dfac5404d275ec43083953cbf051ccb4489",
  "/js/core/startup.js?release=20261213-aeris-task46-seo": "34bb53d643200b07463eb53840900c1a3cb91a2ef7fccb7a8c2864e4340b45bd",
  "/js/core/home-widget-layout.js?release=20261213-aeris-task46-seo": "d3c977f106808ba3e8a09d84c394e1412d690a94f9e72951d01fbc01de3861e3",
  "/js/core/home-widgets.js?release=20261213-aeris-task46-seo": "b49a2dddf88d0f10173566ba09f65cedf695233d45f8bb0c91d2a6a5a11d2a14",
  "/js/core/home-widget-data.js?release=20261213-aeris-task46-seo": "0be90c9a2961c639a8592d40925270b1b22e145a7ecc131020e2285bb43c7ed5",
  "/js/transfer/upload-part.js?release=20261213-aeris-task46-seo": "6018b4a49cd381964a6a6150fb76cf21138b4b7537973321a118434c260010dd",
  "/js/core/lazy-controller.js?release=20261213-aeris-task46-seo": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261213-aeris-task46-seo": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261213-aeris-task46-seo": "c7e16db2b10178267273dda9d09261bd18ef2c948f47a471378004d3e3df990c",
  "/js/finance/format.js?release=20261213-aeris-task46-seo": "d753d716a8d38a90978a960a69d402483b3450d6a977e6a8f8ed1676dc36e49b",
  "/js/tools/digest-worker.js?release=20261213-aeris-task46-seo": "898de2f6753f603383b38b832c38a0d48dcf873822d3f28d49eee23455c5cb82",
  "/js/language/wrong-review.js?release=20261213-aeris-task46-seo": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261213-aeris-task46-seo": "57796f33f1840433e7609e63382fddc76472f6b8d4d24aac15489153df0965dd",
  "/js/finance/money.js?release=20261213-aeris-task46-seo": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261213-aeris-task46-seo": "f85bcac478bbda7e499976436f2551efd92c5ac328d7b7add9564ba2fa80cce0",
  "/js/account/policy-page.js?release=20261213-aeris-task46-seo": "b4593a96a43f9cad101c44400b0f337ce7d15f96592cee94e2c5f2a550d7e539",
  "/js/account/policy-version.js?release=20261213-aeris-task46-seo": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261213-aeris-task46-seo": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261213-aeris-task46-seo": "fbae02effb06dfa9d7f33b5fd7a82f77833da7e147348d37dd2fd5a13a80f341",
  "/js/core/home-preferences.js?release=20261213-aeris-task46-seo": "b3b8cf69e0754306b19c3c42b26d1b9ae4bc105e3164862f0c84ecb4a7799f27",
  "/js/core/home-floating.js?release=20261213-aeris-task46-seo": "cc7ac698fcda5be671ddcfc64b5d9518aa3b3536aad7d02b875dd0a0c2202c9f",
  "/js/tools/room-store.js?release=20261213-aeris-task46-seo": "10b31f60a2bc988c466aabcfe35ac31e81cf91682d2c2321e22eb5adf2b2144f",
  "/js/tools/room-client.js?release=20261213-aeris-task46-seo": "4cbfbf9c6f008e7f67bcf29e8ce5f3a31321e43b5782230c6ed969b3b46b9734",
  "/js/tools/room-crypto.js?release=20261213-aeris-task46-seo": "6233de4ce4ddf1ad70b46c05abdfc85a5c729dd92c34076b6753c4b58277b418",
  "/js/tools/room-media.js?release=20261213-aeris-task46-seo": "c0bafcbdc6f8a20f14304c54e90f63cf596e53338b00a3e27a8597ced1074f75",
  "/js/tools/openpgp-6.3.3.js?release=20261213-aeris-task46-seo": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261213-aeris-task46-seo": "22474b09f02ec6e72763a5dfd77aa3edc5d1ef02b495eeb689b51da2430b27b7",
  "/js/language/study-plan.js?release=20261213-aeris-task46-seo": "865252f7ce852a2bdd2b2628b61b76d7db53098eee95b4e08af8294f71660294",
  "/js/language/study-planner-view.js?release=20261213-aeris-task46-seo": "38e595ee4d719fd634b376263a20efaf6682fb3f52736e90ec2ae7b25062e570",
  "/js/tools/share-viewer.js?release=20261213-aeris-task46-seo": "180269dcdcbe7565136f420b2be2f6d4d6db66af4c619ca948f82f5658fedc6c",
  "/share-entry.js?release=20261213-aeris-task46-seo": "d70bd40c7d0f5123a61f95f7af8d4273b9993752f1fc07b184ff7ce55eda34fa",
  "/js/language/pk.js?release=20261213-aeris-task46-seo": "bf6b28a97c27868b6802c415529a6b35879ef00ecc85bd6dfeca5787bab23cdd",
  "/js/tools/workflow-rule.js?release=20261213-aeris-task46-seo": "633660c76c5748ee3c3b0524ec866eb854ad5d465eed941f22514c7b90e35ac5",
  "/js/tools/workflow-automation.js?release=20261213-aeris-task46-seo": "0fac811f489be0b5a98cb970800a2e1957b67741f7d742429ca01d6cf8b38100",
  "/js/account/event-copy.js?release=20261213-aeris-task46-seo": "fd4c6850f11e9bfcefe91aaad23ca13ead380e3c6713f31167a4199e61303103",
  "/js/tools/catalog-locales.js?release=20261213-aeris-task46-seo": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261213-aeris-task46-seo": "04acf6668035557d9071b6392af6f46ee1760d3e2d72aeb72744ffc00c868ab3",
  "/js/core/messages.js?release=20261213-aeris-task46-seo": "275632e3854052f592cbe9427f14667e40f69784eced1bd155523a8578bcb3ad",
  "/js/core/language-preference.js?release=20261213-aeris-task46-seo": "480c36a4124fb6b0ed484a90c491ed162fc54879f5502888eaf2e439ee65458a",
  "/js/core/i18n.js?release=20261213-aeris-task46-seo": "b3626b562402aa22140f5109d081eebf6c4470ba0188550e56309d9ba2c3e8ef"
});
const PUBLICATION_HASH = "8079abe4a2e646a1b49fe069d4ae2eba7e408e36630a5136de441a9fd744416c";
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
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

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
