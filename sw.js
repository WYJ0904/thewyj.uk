const CACHE = "wyj-shell-20261212-aeris-task45-local-es-modules";
const RELEASE = "20261212-aeris-task45-local";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261212-aeris-task45-local",
  "/product-ui.css?release=20261212-aeris-task45-local",
  "/design-system.css?release=20261212-aeris-task45-local",
  "/public-experience.css?release=20261212-aeris-task45-local",
  "/workspace-experience.css?release=20261212-aeris-task45-local",
  "/spatial-experience.css?release=20261212-aeris-task45-local",
  "/changelog.js?release=20261212-aeris-task45-local",
  "/learning-sync.js?release=20261212-aeris-task45-local",
  "/app.js?release=20261212-aeris-task45-local",
  "/js/core/api.js?release=20261212-aeris-task45-local",
  "/js/core/changelog.js?release=20261212-aeris-task45-local",
  "/js/core/capabilities.js?release=20261212-aeris-task45-local",
  "/js/core/config.js?release=20261212-aeris-task45-local",
  "/js/core/router.js?release=20261212-aeris-task45-local",
  "/js/core/session.js?release=20261212-aeris-task45-local",
  "/js/core/storage.js?release=20261212-aeris-task45-local",
  "/js/core/ui.js?release=20261212-aeris-task45-local",
  "/js/core/design-system.js?release=20261212-aeris-task45-local",
  "/js/core/public-ui-policy.js?release=20261212-aeris-task45-local",
  "/js/core/download.js?release=20261212-aeris-task45-local",
  "/js/core/perf.js?release=20261212-aeris-task45-local",
  "/js/core/motion.js?release=20261212-aeris-task45-local",
  "/js/core/keyed-list.js?release=20261212-aeris-task45-local",
  "/js/core/public-experience.js?release=20261212-aeris-task45-local",
  "/favicon.ico?release=20261212-aeris-task45-local",
  "/assets/brand/favicon-32.png?release=20261212-aeris-task45-local",
  "/assets/brand/apple-touch-icon.png?release=20261212-aeris-task45-local",
  "/assets/brand/aeris-maskable-512.png?release=20261212-aeris-task45-local",
  "/assets/brand/aeris-lockup.png?release=20261212-aeris-task45-local",
  "/icon-192.png?release=20261212-aeris-task45-local",
  "/icon-512.png?release=20261212-aeris-task45-local",
  "/js/finance/app.js?release=20261212-aeris-task45-local",
  "/js/finance/candidates.js?release=20261212-aeris-task45-local",
  "/js/finance/disclosure.js?release=20261212-aeris-task45-local",
  "/js/finance/notification-ledger.js?release=20261212-aeris-task45-local",
  "/js/transfer/app.js?release=20261212-aeris-task45-local",
  "/js/transfer/updates.js?release=20261212-aeris-task45-local",
  "/js/language/achievements.js?release=20261212-aeris-task45-local",
  "/js/language/history.js?release=20261212-aeris-task45-local",
  "/js/language/pdf.js?release=20261212-aeris-task45-local",
  "/js/language/mastery.js?release=20261212-aeris-task45-local",
  "/js/language/mastery-state.js?release=20261212-aeris-task45-local",
  "/js/language/mastery-journal.js?release=20261212-aeris-task45-local",
  "/js/language/quiz.js?release=20261212-aeris-task45-local",
  "/js/language/speech.js?release=20261212-aeris-task45-local",
  "/js/language/speech-rate.js?release=20261212-aeris-task45-local",
  "/js/language/sync-adapter.js?release=20261212-aeris-task45-local",
  "/js/language/wrong-book.js?release=20261212-aeris-task45-local",
  "/js/membership/account.js?release=20261212-aeris-task45-local",
  "/js/membership/plans.js?release=20261212-aeris-task45-local",
  "/js/membership/recharge.js?release=20261212-aeris-task45-local",
  "/js/admin/formatters.js?release=20261212-aeris-task45-local",
  "/tools.js?release=20261212-aeris-task45-local",
  "/js/tools/catalog.js?release=20261212-aeris-task45-local",
  "/js/tools/file.js?release=20261212-aeris-task45-local",
  "/js/tools/image.js?release=20261212-aeris-task45-local",
  "/js/tools/random.js?release=20261212-aeris-task45-local",
  "/js/tools/runner.js?release=20261212-aeris-task45-local",
  "/js/tools/temporary.js?release=20261212-aeris-task45-local",
  "/js/tools/text.js?release=20261212-aeris-task45-local",
  "/workflows.js?release=20261212-aeris-task45-local",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261212-aeris-task45-local",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261212-aeris-task45-local", "/js/core/feature-console.js?release=20261212-aeris-task45-local");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261212-aeris-task45-local");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261212-aeris-task45-local");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261212-aeris-task45-local", "/js/core/home-widget-data.js?release=20261212-aeris-task45-local");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261212-aeris-task45-local");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261212-aeris-task45-local", "/js/core/parked-rows.js?release=20261212-aeris-task45-local", "/js/core/dashboard.js?release=20261212-aeris-task45-local", "/js/finance/format.js?release=20261212-aeris-task45-local", "/js/tools/digest-worker.js?release=20261212-aeris-task45-local");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261212-aeris-task45-local",
  "/js/language/wrong-review-sync.js?release=20261212-aeris-task45-local",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261212-aeris-task45-local"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261212-aeris-task45-local", "/js/account/policy-page.js?release=20261212-aeris-task45-local", "/js/account/policy-version.js?release=20261212-aeris-task45-local", "/js/account/password-policy.js?release=20261212-aeris-task45-local", "/js/account/password-fields.js?release=20261212-aeris-task45-local"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261212-aeris-task45-local", "/js/core/home-floating.js?release=20261212-aeris-task45-local"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261212-aeris-task45-local",
  "/js/tools/room-client.js?release=20261212-aeris-task45-local",
  "/js/tools/room-crypto.js?release=20261212-aeris-task45-local",
  "/js/tools/room-media.js?release=20261212-aeris-task45-local",
  "/js/tools/openpgp-6.3.3.js?release=20261212-aeris-task45-local",
  "/js/tools/room.js?release=20261212-aeris-task45-local",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261212-aeris-task45-local",
  "/js/language/study-planner-view.js?release=20261212-aeris-task45-local",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261212-aeris-task45-local",
  "/share-entry.js?release=20261212-aeris-task45-local",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261212-aeris-task45-local"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261212-aeris-task45-local",
  "/js/tools/workflow-automation.js?release=20261212-aeris-task45-local",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261212-aeris-task45-local",
  "/js/tools/catalog-locales.js?release=20261212-aeris-task45-local",
  "/js/core/locale.js?release=20261212-aeris-task45-local",
  "/js/core/messages.js?release=20261212-aeris-task45-local",
  "/js/core/language-preference.js?release=20261212-aeris-task45-local",
  "/js/core/i18n.js?release=20261212-aeris-task45-local",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "0d264fd2e25245a0fbeaba3e8395ac8deab9a956815f722416fbf8e3a5160ed3",
  "/index.html": "0d264fd2e25245a0fbeaba3e8395ac8deab9a956815f722416fbf8e3a5160ed3",
  "/styles.css?release=20261212-aeris-task45-local": "27759429a0f7710ab372c9a00c2dc7a767e887f907761bf92dcf52d75150eab5",
  "/product-ui.css?release=20261212-aeris-task45-local": "76c7c2432e58b73d93ff645527aec90090956eb3bf2e0ef7adfc4af5decf30d3",
  "/design-system.css?release=20261212-aeris-task45-local": "e9751c95e136b361b0c5e4315a983d6338dc43ff973037a93f62cad3e99059ae",
  "/public-experience.css?release=20261212-aeris-task45-local": "798bf7be66a120bcb7ecad568b85bf390acdb381f25684af9ed00a17dbd3c9ee",
  "/workspace-experience.css?release=20261212-aeris-task45-local": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261212-aeris-task45-local": "4d9009a81d6dc54bcacc56ce98cd021907284d062089fb5c40a8a4f784c1a1dd",
  "/changelog.js?release=20261212-aeris-task45-local": "e010614b3888d1df52864a56aeba54aa645a01197cec6a3a5500d842e72da66d",
  "/learning-sync.js?release=20261212-aeris-task45-local": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261212-aeris-task45-local": "b9f3e432c28ee5aa1838e74614191ada465b2efd1d7480a535ac276135be1693",
  "/js/core/api.js?release=20261212-aeris-task45-local": "2a1e8c01aab7bea7f4e907147ede876607823dfdf83510ae264831a221128fc4",
  "/js/core/changelog.js?release=20261212-aeris-task45-local": "1f5b559df7bda0e7b5e0ff4dedb2ee9c5655063e5be8799276aef83bc4cb92b0",
  "/js/core/capabilities.js?release=20261212-aeris-task45-local": "9ce9c8e675cb9e985f608e1a86766438df975e539abe52c9468a71900931c606",
  "/js/core/config.js?release=20261212-aeris-task45-local": "2fd02c91c30963906480f0b6d13465d59f2e170037c969e829f5a445cca05a68",
  "/js/core/router.js?release=20261212-aeris-task45-local": "f4c1e36bb1b2d55df597553491ea718f64b03e86babda3d0f442624dda11ca3d",
  "/js/core/session.js?release=20261212-aeris-task45-local": "ca419927a39a281b0c6e3f7b969ce27ad21b93edebc811b9ea61db50171eb837",
  "/js/core/storage.js?release=20261212-aeris-task45-local": "3527751b6199d222880bc8af1628af4a808242fc67203be84da80070c336ea12",
  "/js/core/ui.js?release=20261212-aeris-task45-local": "8e0c20a1af8cf69b26427d12f78f5e0503ebae368cf90dca838bf4d7079bc388",
  "/js/core/design-system.js?release=20261212-aeris-task45-local": "fb92549752205ce4e6169d8502e9eb321a55015514d9cc7d78570b8cb1c6ff95",
  "/js/core/public-ui-policy.js?release=20261212-aeris-task45-local": "94638dd1b0cabe1f109c32c991ad6a533fd11cdae14f460c29e6a90e67c50c41",
  "/js/core/download.js?release=20261212-aeris-task45-local": "4bb62cc763bb29d2201d0313d3a5268c95dc40939dea5ee6af3baf3c3e78dd04",
  "/js/core/perf.js?release=20261212-aeris-task45-local": "e1e57999a2cd63b3e96bfeb299c2b179a2b9faeb0b9a6d07fd74e7b98e0adabb",
  "/js/core/motion.js?release=20261212-aeris-task45-local": "eba2aff087e3e1465dd871455626db5c9976da3d49a7f3611a075c36ec71d215",
  "/js/core/keyed-list.js?release=20261212-aeris-task45-local": "dfa2fb113ca261216c61e074b96ac31ec65600e8b6e156cdfdca08bb5729f86d",
  "/js/core/public-experience.js?release=20261212-aeris-task45-local": "f21932e03c1f354be7c8108fe65165a30fe5587dd231cc7fce3e06d6aa8a417a",
  "/js/finance/app.js?release=20261212-aeris-task45-local": "07dae77923ed804e53f8dc138a6358ec3e389c85d59981385fa8f78eefaf7493",
  "/js/finance/candidates.js?release=20261212-aeris-task45-local": "a93b4db2a3fd287026183e09f3a0b21dc99cee664d9a81a4b670e290a25e82ea",
  "/js/finance/disclosure.js?release=20261212-aeris-task45-local": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261212-aeris-task45-local": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261212-aeris-task45-local": "06adb606b52540a0062b6f2dcd871a5d7563ad08f029574d1305799e4f1cb01f",
  "/js/transfer/updates.js?release=20261212-aeris-task45-local": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261212-aeris-task45-local": "0bacaea66e746c29460a5526a3fc19637f8d086e1e17e2783da0d56ccbf9f04e",
  "/js/language/history.js?release=20261212-aeris-task45-local": "4eef40d4474b7e4440fabaac4e73711b8f1960874ce45fb268f594d28c1b629e",
  "/js/language/pdf.js?release=20261212-aeris-task45-local": "2d589cb39b8b15f49da58c079b1060c5311680b947e797c58bffb15cdc023dcc",
  "/js/language/mastery.js?release=20261212-aeris-task45-local": "981836d3ac3acaed5fbe692a2a06e13fb28b1efd7bcc1bc15e186696ce3fa8d6",
  "/js/language/mastery-state.js?release=20261212-aeris-task45-local": "18853d96dc436a0007a53713edd6fd187c4473ba76219dce2cb988450b4e33af",
  "/js/language/mastery-journal.js?release=20261212-aeris-task45-local": "17ff79ebe1ce964f0052eae800d7304578a464a6a3d4fd4c28b969eeed713b19",
  "/js/language/quiz.js?release=20261212-aeris-task45-local": "b9e520637cbc43e6f73e1f93b401df222ce78da393ca848bed8ab79bae33ff20",
  "/js/language/speech.js?release=20261212-aeris-task45-local": "5b5462f8ad91dfe6007112fb2b2938171abb2950480e244df18984973699d064",
  "/js/language/speech-rate.js?release=20261212-aeris-task45-local": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261212-aeris-task45-local": "a23bcf60e990b671809f49db1e329b852d7480dce8f16f3a28629189a2f8757b",
  "/js/language/wrong-book.js?release=20261212-aeris-task45-local": "8793a910f808809e911e4713d49212c695a9b773aeba14cb88134ecdcaba6383",
  "/js/membership/account.js?release=20261212-aeris-task45-local": "e6039351a54220623faad6fe9729f15b5dedfef09b5e5464efe1f023beee14b7",
  "/js/membership/plans.js?release=20261212-aeris-task45-local": "b1d70bd76d56772228b2cd6671878922bd02d200dc4980def05d79faf664638f",
  "/js/membership/recharge.js?release=20261212-aeris-task45-local": "b4d9001c2034c8072812a383d3fdaf52d92ed18d4d090ee789733de1704e8995",
  "/js/admin/formatters.js?release=20261212-aeris-task45-local": "4a16d99053e26dd4a1510b15979c3275247934b7cf47358a665d7a376b06c661",
  "/tools.js?release=20261212-aeris-task45-local": "e8cc469b3b97d98fd3e68f9a4426ca86465c252ece31f02f8ff65682238ec310",
  "/js/tools/catalog.js?release=20261212-aeris-task45-local": "35fc118c9b4401f4a95037441c4f19aa6cb7296a7fc31619dea7559aa33e5a5f",
  "/js/tools/file.js?release=20261212-aeris-task45-local": "f092a58fb33cbea3b57c400f7a9be8968f998bda6c951d31e33508f39b685faa",
  "/js/tools/image.js?release=20261212-aeris-task45-local": "2bf5aef3355c85b7fced8e4b7ac2fe95e6f78277cc19da3df40959f6fadc65bf",
  "/js/tools/random.js?release=20261212-aeris-task45-local": "105903bc827d66ba4eae63eb4b7b836390f4080d5fde904b0288da7b8e23f0dc",
  "/js/tools/runner.js?release=20261212-aeris-task45-local": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261212-aeris-task45-local": "40afecf7e52bdf6bdbf3040621fe7b3e5c7585bd30933716ca5f72dcdc00ba40",
  "/js/tools/text.js?release=20261212-aeris-task45-local": "367e4a3964c6420bf7483de6671f86224b7f9f812302466913039d76107a52ff",
  "/workflows.js?release=20261212-aeris-task45-local": "d46e41706b500c3140fbeff766606ba61fda5c55b9401ba947c585c40a5f2586",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261212-aeris-task45-local": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261212-aeris-task45-local": "c9b801eb06a3568b437bcc95f6fc5c22573be10b5d2cf1323876794614dec66c",
  "/js/core/feature-console.js?release=20261212-aeris-task45-local": "323a391e4e34e2e1560ed2abee9cbd981ae8255961afbdd224b28d99815fe401",
  "/js/core/startup.js?release=20261212-aeris-task45-local": "509650607677c91c32ca016b7a10763e067d028c2689603260ff4be300e9aa52",
  "/js/core/home-widget-layout.js?release=20261212-aeris-task45-local": "efe87cc0e909ed0da63272ba2a705dc870201c77f12d687b71b34f319b2a8935",
  "/js/core/home-widgets.js?release=20261212-aeris-task45-local": "c1e03a0f48b5b9e280da83e87762b884fa7aee444a1358865589ff7c85af4875",
  "/js/core/home-widget-data.js?release=20261212-aeris-task45-local": "7a40d574d2cf47f4becafc441095b4ab9ef09ae4f1fa7b21e47898fcd333bad2",
  "/js/transfer/upload-part.js?release=20261212-aeris-task45-local": "95eb32b323ae1d344c47fd88b3e84b3130bccd7506ffd0f5639bbdaff01774b1",
  "/js/core/lazy-controller.js?release=20261212-aeris-task45-local": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261212-aeris-task45-local": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261212-aeris-task45-local": "3994b71041a627becb1358cbaea4883ec8c44e2a3814b889f8af1828711af287",
  "/js/finance/format.js?release=20261212-aeris-task45-local": "d3e767d3da6568611d30fe16bc574e456f9c939c583abab2195aa7e8625d143e",
  "/js/tools/digest-worker.js?release=20261212-aeris-task45-local": "81987e633a528a9d118791af68d810ba314d78a6c7b12b8ec5772579c4b3718c",
  "/js/language/wrong-review.js?release=20261212-aeris-task45-local": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261212-aeris-task45-local": "642a5db6791cd704dc702478a69307f655d096e4723217fdc035a61ebb49c1aa",
  "/js/finance/money.js?release=20261212-aeris-task45-local": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261212-aeris-task45-local": "96102a842de24ee52504a00d5afd0ec2698916df40665c0b17b7d86a0e2717c3",
  "/js/account/policy-page.js?release=20261212-aeris-task45-local": "334cb0235b2ef28fe4075844ee52ee33996dc576de311945223bf9d65a6a8d59",
  "/js/account/policy-version.js?release=20261212-aeris-task45-local": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261212-aeris-task45-local": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261212-aeris-task45-local": "2084283ae6641d7820a524bcacf83958e4bde67fe307401baad387db07f2227f",
  "/js/core/home-preferences.js?release=20261212-aeris-task45-local": "588c89faa2178f7d28fc3025bc2666bfcb44bc1128c5f4f5194e86235823d519",
  "/js/core/home-floating.js?release=20261212-aeris-task45-local": "0b4d88d55414eadfe620eb6d550ee133af75386b4d17bbd5837c3cba6e240b6c",
  "/js/tools/room-store.js?release=20261212-aeris-task45-local": "b837367ecf1812a110ce4ba0289c7cd1a8d8a9e971baf43dcf3a482e767f2fb2",
  "/js/tools/room-client.js?release=20261212-aeris-task45-local": "d118733c1e0de042ccf6a947c30bb5d59ac2f81e8ff0dd4307baff73b94f1818",
  "/js/tools/room-crypto.js?release=20261212-aeris-task45-local": "eb14b650439f0d78e8726a6529dfff1ca1554eef9a82cbcabc28c008f98d3d33",
  "/js/tools/room-media.js?release=20261212-aeris-task45-local": "1cdc1018962882552867c9e3d7922af5b43e7cab31e2f366bc9fa4cb25cd8dbc",
  "/js/tools/openpgp-6.3.3.js?release=20261212-aeris-task45-local": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261212-aeris-task45-local": "a3fcda1143d484122c77f54eaa118a1f668c220c1643d2f67eec4b81d6410037",
  "/js/language/study-plan.js?release=20261212-aeris-task45-local": "7a8da8b380f2b15417a9e3631e0ab491fc45a5fb3d4c2985ebdb7f28d7272836",
  "/js/language/study-planner-view.js?release=20261212-aeris-task45-local": "98f0bfd9909814d43bd63544fbd616a0f29059dfa5bf63c0d7885db41281637c",
  "/js/tools/share-viewer.js?release=20261212-aeris-task45-local": "c9c18adbad7ec9b45df032dc5770933e7ede35302016fa11bccb7dd676f8593d",
  "/share-entry.js?release=20261212-aeris-task45-local": "8a84818ca471dad6f475e8874e73baa3368e297c0baaa19fe5f64764bb37a94c",
  "/js/language/pk.js?release=20261212-aeris-task45-local": "7d13bde52583bd37c76f64a9f4e488c5a2463e79fbd12dc3c5837fe0388c4717",
  "/js/tools/workflow-rule.js?release=20261212-aeris-task45-local": "8c62bab297b47f14c4e3cbb91a54cc8bf20ec8ff9396e47555ec22f8dee4741e",
  "/js/tools/workflow-automation.js?release=20261212-aeris-task45-local": "74cd57842c6bc385cc159746a50fc1ad318bd0fec211459c3be867144a04b7ac",
  "/js/account/event-copy.js?release=20261212-aeris-task45-local": "9d80499981de0e76f35bf740c7590ce010b8ba5a78d23ec70d07561b0aa9ad1b",
  "/js/tools/catalog-locales.js?release=20261212-aeris-task45-local": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261212-aeris-task45-local": "04acf6668035557d9071b6392af6f46ee1760d3e2d72aeb72744ffc00c868ab3",
  "/js/core/messages.js?release=20261212-aeris-task45-local": "2797cdb131ac55b41b86aa2be5dd315a8a1cf03d20d51ba376eac2760b8c98e4",
  "/js/core/language-preference.js?release=20261212-aeris-task45-local": "e7d763faca376d81feb091c65cf446a3313d8948da6695ccbce012f47f8766cd",
  "/js/core/i18n.js?release=20261212-aeris-task45-local": "3659e5fb798e00a79859f46d996620b148903effe586613d920737ae86206af2"
});
const PUBLICATION_HASH = "2e68728d6f6f8cabfb783ed4806f45f04049afb3f85c12eaddac1cb46e59b553";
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
