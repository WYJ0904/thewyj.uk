const CACHE = "wyj-shell-20261215-aeris-task50-profile-blog-es-modules";
const RELEASE = "20261215-aeris-task50-profile-blog";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261215-aeris-task50-profile-blog",
  "/product-ui.css?release=20261215-aeris-task50-profile-blog",
  "/design-system.css?release=20261215-aeris-task50-profile-blog",
  "/public-experience.css?release=20261215-aeris-task50-profile-blog",
  "/workspace-experience.css?release=20261215-aeris-task50-profile-blog",
  "/spatial-experience.css?release=20261215-aeris-task50-profile-blog",
  "/changelog.js?release=20261215-aeris-task50-profile-blog",
  "/learning-sync.js?release=20261215-aeris-task50-profile-blog",
  "/app.js?release=20261215-aeris-task50-profile-blog",
  "/js/core/api.js?release=20261215-aeris-task50-profile-blog",
  "/js/core/changelog.js?release=20261215-aeris-task50-profile-blog",
  "/js/core/capabilities.js?release=20261215-aeris-task50-profile-blog",
  "/js/core/config.js?release=20261215-aeris-task50-profile-blog",
  "/js/core/router.js?release=20261215-aeris-task50-profile-blog",
  "/js/core/session.js?release=20261215-aeris-task50-profile-blog",
  "/js/core/storage.js?release=20261215-aeris-task50-profile-blog",
  "/js/core/ui.js?release=20261215-aeris-task50-profile-blog",
  "/js/core/design-system.js?release=20261215-aeris-task50-profile-blog",
  "/js/core/public-ui-policy.js?release=20261215-aeris-task50-profile-blog",
  "/js/core/download.js?release=20261215-aeris-task50-profile-blog",
  "/js/core/perf.js?release=20261215-aeris-task50-profile-blog",
  "/js/core/motion.js?release=20261215-aeris-task50-profile-blog",
  "/js/core/keyed-list.js?release=20261215-aeris-task50-profile-blog",
  "/js/core/public-experience.js?release=20261215-aeris-task50-profile-blog",
  "/favicon.ico?release=20261215-aeris-task50-profile-blog",
  "/assets/brand/favicon-32.png?release=20261215-aeris-task50-profile-blog",
  "/assets/brand/apple-touch-icon.png?release=20261215-aeris-task50-profile-blog",
  "/assets/brand/aeris-maskable-512.png?release=20261215-aeris-task50-profile-blog",
  "/assets/brand/aeris-lockup.png?release=20261215-aeris-task50-profile-blog",
  "/icon-192.png?release=20261215-aeris-task50-profile-blog",
  "/icon-512.png?release=20261215-aeris-task50-profile-blog",
  "/js/finance/app.js?release=20261215-aeris-task50-profile-blog",
  "/js/finance/candidates.js?release=20261215-aeris-task50-profile-blog",
  "/js/finance/disclosure.js?release=20261215-aeris-task50-profile-blog",
  "/js/finance/notification-ledger.js?release=20261215-aeris-task50-profile-blog",
  "/js/transfer/app.js?release=20261215-aeris-task50-profile-blog",
  "/js/transfer/updates.js?release=20261215-aeris-task50-profile-blog",
  "/js/language/achievements.js?release=20261215-aeris-task50-profile-blog",
  "/js/language/history.js?release=20261215-aeris-task50-profile-blog",
  "/js/language/pdf.js?release=20261215-aeris-task50-profile-blog",
  "/js/language/mastery.js?release=20261215-aeris-task50-profile-blog",
  "/js/language/mastery-state.js?release=20261215-aeris-task50-profile-blog",
  "/js/language/mastery-journal.js?release=20261215-aeris-task50-profile-blog",
  "/js/language/quiz.js?release=20261215-aeris-task50-profile-blog",
  "/js/language/speech.js?release=20261215-aeris-task50-profile-blog",
  "/js/language/speech-rate.js?release=20261215-aeris-task50-profile-blog",
  "/js/language/sync-adapter.js?release=20261215-aeris-task50-profile-blog",
  "/js/language/wrong-book.js?release=20261215-aeris-task50-profile-blog",
  "/js/membership/account.js?release=20261215-aeris-task50-profile-blog",
  "/js/membership/plans.js?release=20261215-aeris-task50-profile-blog",
  "/js/membership/recharge.js?release=20261215-aeris-task50-profile-blog",
  "/js/admin/formatters.js?release=20261215-aeris-task50-profile-blog",
  "/tools.js?release=20261215-aeris-task50-profile-blog",
  "/js/tools/catalog.js?release=20261215-aeris-task50-profile-blog",
  "/js/tools/file.js?release=20261215-aeris-task50-profile-blog",
  "/js/tools/image.js?release=20261215-aeris-task50-profile-blog",
  "/js/tools/random.js?release=20261215-aeris-task50-profile-blog",
  "/js/tools/runner.js?release=20261215-aeris-task50-profile-blog",
  "/js/tools/temporary.js?release=20261215-aeris-task50-profile-blog",
  "/js/tools/text.js?release=20261215-aeris-task50-profile-blog",
  "/workflows.js?release=20261215-aeris-task50-profile-blog",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261215-aeris-task50-profile-blog",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261215-aeris-task50-profile-blog", "/js/core/feature-console.js?release=20261215-aeris-task50-profile-blog");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261215-aeris-task50-profile-blog");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261215-aeris-task50-profile-blog");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261215-aeris-task50-profile-blog", "/js/core/home-widget-data.js?release=20261215-aeris-task50-profile-blog");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261215-aeris-task50-profile-blog");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261215-aeris-task50-profile-blog", "/js/core/parked-rows.js?release=20261215-aeris-task50-profile-blog", "/js/core/dashboard.js?release=20261215-aeris-task50-profile-blog", "/js/finance/format.js?release=20261215-aeris-task50-profile-blog", "/js/tools/digest-worker.js?release=20261215-aeris-task50-profile-blog");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261215-aeris-task50-profile-blog",
  "/js/language/wrong-review-sync.js?release=20261215-aeris-task50-profile-blog",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261215-aeris-task50-profile-blog"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261215-aeris-task50-profile-blog", "/js/account/policy-page.js?release=20261215-aeris-task50-profile-blog", "/js/account/policy-version.js?release=20261215-aeris-task50-profile-blog", "/js/account/password-policy.js?release=20261215-aeris-task50-profile-blog", "/js/account/password-fields.js?release=20261215-aeris-task50-profile-blog"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261215-aeris-task50-profile-blog", "/js/core/home-floating.js?release=20261215-aeris-task50-profile-blog"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261215-aeris-task50-profile-blog",
  "/js/tools/room-client.js?release=20261215-aeris-task50-profile-blog",
  "/js/tools/room-crypto.js?release=20261215-aeris-task50-profile-blog",
  "/js/tools/room-media.js?release=20261215-aeris-task50-profile-blog",
  "/js/tools/openpgp-6.3.3.js?release=20261215-aeris-task50-profile-blog",
  "/js/tools/room.js?release=20261215-aeris-task50-profile-blog",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261215-aeris-task50-profile-blog",
  "/js/language/study-planner-view.js?release=20261215-aeris-task50-profile-blog",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261215-aeris-task50-profile-blog",
  "/share-entry.js?release=20261215-aeris-task50-profile-blog",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261215-aeris-task50-profile-blog"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261215-aeris-task50-profile-blog",
  "/js/tools/workflow-automation.js?release=20261215-aeris-task50-profile-blog",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261215-aeris-task50-profile-blog",
  "/js/tools/catalog-locales.js?release=20261215-aeris-task50-profile-blog",
  "/js/core/locale.js?release=20261215-aeris-task50-profile-blog",
  "/js/core/messages.js?release=20261215-aeris-task50-profile-blog",
  "/js/core/language-preference.js?release=20261215-aeris-task50-profile-blog",
  "/js/core/i18n.js?release=20261215-aeris-task50-profile-blog",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "7f91c7dec4c454e7fa5b3f488b4f50e2f0a4f54e2a67e437a416f6e1f45c429a",
  "/index.html": "7f91c7dec4c454e7fa5b3f488b4f50e2f0a4f54e2a67e437a416f6e1f45c429a",
  "/styles.css?release=20261215-aeris-task50-profile-blog": "6eea35328b59e367cfb2d2005e7ae933e8e21bff1e443894f453d1b7bf968738",
  "/product-ui.css?release=20261215-aeris-task50-profile-blog": "76c7c2432e58b73d93ff645527aec90090956eb3bf2e0ef7adfc4af5decf30d3",
  "/design-system.css?release=20261215-aeris-task50-profile-blog": "e9751c95e136b361b0c5e4315a983d6338dc43ff973037a93f62cad3e99059ae",
  "/public-experience.css?release=20261215-aeris-task50-profile-blog": "dc8bc39fca1580c4d4002751c558f901e6aa56b65458c778f04334790edc2e79",
  "/workspace-experience.css?release=20261215-aeris-task50-profile-blog": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261215-aeris-task50-profile-blog": "28de273a785e2c27cffb12596f3e4823845a2ae9a2f260ef29fcc591eb96b895",
  "/changelog.js?release=20261215-aeris-task50-profile-blog": "011d30996cda7e84b0f35cfe4165a300273f4acebb6481ccd8cac654fc254241",
  "/learning-sync.js?release=20261215-aeris-task50-profile-blog": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261215-aeris-task50-profile-blog": "4028b7286581054f72a8a00dfcb4fb39305eda6b4f333885e0b935b11e718cd3",
  "/js/core/api.js?release=20261215-aeris-task50-profile-blog": "3ced9faa766e19c4170c6741a46bba87a526c2e3ece616cd514cc4a416d006b5",
  "/js/core/changelog.js?release=20261215-aeris-task50-profile-blog": "238018e10631c336a1587fd4a4a3755d5f6a04e8d684164109d21385d260dfcb",
  "/js/core/capabilities.js?release=20261215-aeris-task50-profile-blog": "b23e95674028c30e2996b55a77c792db1c2e511cd37892bb10e48bd3def41bec",
  "/js/core/config.js?release=20261215-aeris-task50-profile-blog": "68719730c0a8854b4ab94720ff352b5eca91ef31da54bdf25d1834639a54ac4e",
  "/js/core/router.js?release=20261215-aeris-task50-profile-blog": "c359a84137f86618a485674ecd75446105f3d5050f6f90d9fe63772eff770690",
  "/js/core/session.js?release=20261215-aeris-task50-profile-blog": "9310154d01d5d3ca7f472b8f864c578d9f3fa983686b50dc8d7237d126399b11",
  "/js/core/storage.js?release=20261215-aeris-task50-profile-blog": "d42dadca33d34eb54097ace1bfb786dbe41095917761e7f20b09f511326fc196",
  "/js/core/ui.js?release=20261215-aeris-task50-profile-blog": "be36f8dc4a557a2cdc3c672795e6a5ee622b09aee11b3f958f7588cfb11afc7e",
  "/js/core/design-system.js?release=20261215-aeris-task50-profile-blog": "750b6cf81ae9e9869ef11f3d65857fcf7ed466e17d7daf1dafb3a98db04273ad",
  "/js/core/public-ui-policy.js?release=20261215-aeris-task50-profile-blog": "2efe5b10b2fecbce494a7b1e98de431f28cbeb4804b4a50ec6dcfaf7fd2b6486",
  "/js/core/download.js?release=20261215-aeris-task50-profile-blog": "fcede186a7b101f4b97ed1dce5dc382cdbf95adc7e40caa4a1e0b3408db3b473",
  "/js/core/perf.js?release=20261215-aeris-task50-profile-blog": "d520b6f00e63682707d19ee3390dadadc2846e03c034ea60a713bcf55e5f8269",
  "/js/core/motion.js?release=20261215-aeris-task50-profile-blog": "d8f6090db85d17164cb159400a0fbb86075d9509f547e95ead1a365e0878f542",
  "/js/core/keyed-list.js?release=20261215-aeris-task50-profile-blog": "ca711b653cb6035e2ac0be3b19accef46fb3f0d9dfa116bb275f113a0682c9af",
  "/js/core/public-experience.js?release=20261215-aeris-task50-profile-blog": "5880ec8cd11c25422c61a03aa74d703d5c484dba380e9674c994e88d957b453f",
  "/js/finance/app.js?release=20261215-aeris-task50-profile-blog": "5a5ce3a8933b5d7e6f77be6adc8f89752dc6de3e6120d2434cf52c2460c8e643",
  "/js/finance/candidates.js?release=20261215-aeris-task50-profile-blog": "d802303acb4bde58a3024ff37f5bfb48ea9152b8f002514b65043d7e8105206e",
  "/js/finance/disclosure.js?release=20261215-aeris-task50-profile-blog": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261215-aeris-task50-profile-blog": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261215-aeris-task50-profile-blog": "f429be5ad177a96e0763f50e0ced1b2125f5faea66a40dbd09a16997a8769951",
  "/js/transfer/updates.js?release=20261215-aeris-task50-profile-blog": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261215-aeris-task50-profile-blog": "0879286b2a0e523d314043df55b9bcf4c767702c5ddb7955c895c65cc9d15b74",
  "/js/language/history.js?release=20261215-aeris-task50-profile-blog": "d762b67551b202c674a08d8af21bcf1c582e77ed6b4f97d6eff8d9a7830b47a9",
  "/js/language/pdf.js?release=20261215-aeris-task50-profile-blog": "fdac71502d2082698a73521441fe2d4d20867096aa6991dfed07fc2f746d489b",
  "/js/language/mastery.js?release=20261215-aeris-task50-profile-blog": "a61b71ed335259b3cf5f42da255fb897d75a8406e1f577204306a98abc9f5c51",
  "/js/language/mastery-state.js?release=20261215-aeris-task50-profile-blog": "b45b312c2b6143e2caf24e8097c568a37341d0443f6996208b653617307303ff",
  "/js/language/mastery-journal.js?release=20261215-aeris-task50-profile-blog": "d90007b5bffdbbe96b75cb4758d0fcc00524eb04a811a23734392a21ff61ec09",
  "/js/language/quiz.js?release=20261215-aeris-task50-profile-blog": "b72b1f663082d19fc34716ca2a076e9c5fc1016780eeee26ecbeb792bb7094ee",
  "/js/language/speech.js?release=20261215-aeris-task50-profile-blog": "2bf333d3f568811bc5e9100f0d91a120e152aeec5dfe65072f89be449482cde8",
  "/js/language/speech-rate.js?release=20261215-aeris-task50-profile-blog": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261215-aeris-task50-profile-blog": "ae1f6912faf27600228319ddb3d86a5bdc92dc9c63ae02cd45654b5cc488d255",
  "/js/language/wrong-book.js?release=20261215-aeris-task50-profile-blog": "3fe17cf4d40b7ef2a40bde40e8e1730dedd032ee519b4e462a75a45aee1aa3c7",
  "/js/membership/account.js?release=20261215-aeris-task50-profile-blog": "a7c21aaf341913063c16487ec53879accf20b4f71ea0f5b26566bf0a91b41fba",
  "/js/membership/plans.js?release=20261215-aeris-task50-profile-blog": "8c771b3a79faef4a445649b4b84e93100de4b992a8f32bd282d785bbf01b64c5",
  "/js/membership/recharge.js?release=20261215-aeris-task50-profile-blog": "dcea42dab89f7240b75ae533c88df832566ad92aa6f6c7bfcaeb9614dd350405",
  "/js/admin/formatters.js?release=20261215-aeris-task50-profile-blog": "15e2a7c02ed42b619fe44b0a2533b8728ef5da03fe9fc6e8cd025dc916a433df",
  "/tools.js?release=20261215-aeris-task50-profile-blog": "dc9a970c0f765cfb37f4e679843790b6a389488232ac73e710dc97b99a5d9bf5",
  "/js/tools/catalog.js?release=20261215-aeris-task50-profile-blog": "ad12e9be57c9a71fc7e373c06ed2d61b8b9aa32fb8437e3ab6021a01e80886d7",
  "/js/tools/file.js?release=20261215-aeris-task50-profile-blog": "05e5b0d38cc971db2b1efce65f1f7451034037827862e6adaff6ce5934ae4cf7",
  "/js/tools/image.js?release=20261215-aeris-task50-profile-blog": "6f6ef3e29cd29f8fe34c90d1318995bd09d46ed47d86422af4c4a9d8d8345193",
  "/js/tools/random.js?release=20261215-aeris-task50-profile-blog": "a7756211da4622176cb422763b7635e3432c3ad6bd478a842cab0b0fe2eff897",
  "/js/tools/runner.js?release=20261215-aeris-task50-profile-blog": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261215-aeris-task50-profile-blog": "cf920818fd7ef03f97cdecdfabeced5045ec865739f249968283bb2905ca4960",
  "/js/tools/text.js?release=20261215-aeris-task50-profile-blog": "0168f38f719e9e885bfb7328eee53f0e335bffca078ccde7f61d29204892b25a",
  "/workflows.js?release=20261215-aeris-task50-profile-blog": "ec75dfe1bdf612895f497105899f65deec5426dde06d94f608bfc3a00ebe98e4",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261215-aeris-task50-profile-blog": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261215-aeris-task50-profile-blog": "d69bc2b25acfb8eb71b8a167ac7e149dd813f4b6995784709f44d23038a4b5c2",
  "/js/core/feature-console.js?release=20261215-aeris-task50-profile-blog": "7628e168e6d5def99fe69ba2f8195581eb5919dc0e5898b40ec74786afa8dba1",
  "/js/core/startup.js?release=20261215-aeris-task50-profile-blog": "e32e1bbf3f42a64d3b9d508b0980a266b33e534da94286b589abe97a502e7a36",
  "/js/core/home-widget-layout.js?release=20261215-aeris-task50-profile-blog": "82fa3a49555fe79d2ed5c6db840b912fda8f0fd21f0ccbbc2e6f145fc9695f9e",
  "/js/core/home-widgets.js?release=20261215-aeris-task50-profile-blog": "c0fc23a772afc245bdaff0c43e5cf51f0990a2abd6e131c19edf65c365622706",
  "/js/core/home-widget-data.js?release=20261215-aeris-task50-profile-blog": "e48300d6dceb4238ef920ff4d0e6f18f403015740d407e8437c9cdd8eda75757",
  "/js/transfer/upload-part.js?release=20261215-aeris-task50-profile-blog": "b4857d01b4e6e9fd8e398ea72f0be8414b89a846f4f8464ea50715621425c8f6",
  "/js/core/lazy-controller.js?release=20261215-aeris-task50-profile-blog": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261215-aeris-task50-profile-blog": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261215-aeris-task50-profile-blog": "5ee351dd0cdd145bc0cde9cfb9969560ce543a4cc17a1455b54148324525fa35",
  "/js/finance/format.js?release=20261215-aeris-task50-profile-blog": "037531a6033df6a85dfd895d7cad2c140da255df234f01105a4247e23255a35a",
  "/js/tools/digest-worker.js?release=20261215-aeris-task50-profile-blog": "b55e275087b12dcc050e71fd5c484c30ba0a534274905eaf2c4996d519d538b9",
  "/js/language/wrong-review.js?release=20261215-aeris-task50-profile-blog": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261215-aeris-task50-profile-blog": "18007b090cd373dd276494036e1cbfdaf2929b0263475a3ddba03551b27009d0",
  "/js/finance/money.js?release=20261215-aeris-task50-profile-blog": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261215-aeris-task50-profile-blog": "84540ed4b0642f47cdb1d0886bb4ddab99d4412de84481cc690e362ab6ca071d",
  "/js/account/policy-page.js?release=20261215-aeris-task50-profile-blog": "47dc10877080333f09873b8cad17fda30fb8d1e1793e3fce0ede1d497dbb4dc9",
  "/js/account/policy-version.js?release=20261215-aeris-task50-profile-blog": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261215-aeris-task50-profile-blog": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261215-aeris-task50-profile-blog": "13a4a8d9d99e98a56e64322695030112d9565f43dbe628fa4579df216d755a1a",
  "/js/core/home-preferences.js?release=20261215-aeris-task50-profile-blog": "801434a405d1b5aae3bc8bb3e228faed54ae099310fb886688cfdf9d9e931cc5",
  "/js/core/home-floating.js?release=20261215-aeris-task50-profile-blog": "177d5eea94205e444e4480caa074e78358d24facbf88efaa49d16b739c88979b",
  "/js/tools/room-store.js?release=20261215-aeris-task50-profile-blog": "86da381bbd964c4704947d59a6307e301e07899266390199f33c03676a277f49",
  "/js/tools/room-client.js?release=20261215-aeris-task50-profile-blog": "4bafd26f2343378b445d0996ab5e1cc1a63a4c2ba3b500ba2bb93af81775e7c7",
  "/js/tools/room-crypto.js?release=20261215-aeris-task50-profile-blog": "cca34fd44d2941674a383c33283d3945aa6025b9f65572a7b91af3f4cbb06a17",
  "/js/tools/room-media.js?release=20261215-aeris-task50-profile-blog": "1f3685fe5900abe2c3a3ecc8423b7c5991ede20e55ace803be49c3184d2e529b",
  "/js/tools/openpgp-6.3.3.js?release=20261215-aeris-task50-profile-blog": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261215-aeris-task50-profile-blog": "15865c8748185ee5639e017dac3cfeaf5218fbb654b6d2d26b59d92ba67504f7",
  "/js/language/study-plan.js?release=20261215-aeris-task50-profile-blog": "1d6cc85ca358a7767ce172ee544852f91623d58e2839325fc8e6dcb685916e89",
  "/js/language/study-planner-view.js?release=20261215-aeris-task50-profile-blog": "a2e6d5705cfbcd99275ae3c151880d4ba59b56f95150c9d8e8a15343dcb83ad8",
  "/js/tools/share-viewer.js?release=20261215-aeris-task50-profile-blog": "c83dd27f956b8b2f21b914bac0815ab7ca26d0dfb30eb06d2b1d001d60814398",
  "/share-entry.js?release=20261215-aeris-task50-profile-blog": "fc1a2ed417c25df3156822d1386b8f24824509d88ed73202f4825b0559861aa4",
  "/js/language/pk.js?release=20261215-aeris-task50-profile-blog": "c5c49a11d434c0640900be208833664e162e188bbca8de122910211d8a603db5",
  "/js/tools/workflow-rule.js?release=20261215-aeris-task50-profile-blog": "8ca9ec9d6619a017698cff05f1583bc8f6995883e2087982faf4cc1fa43a4db9",
  "/js/tools/workflow-automation.js?release=20261215-aeris-task50-profile-blog": "859c21ab58e2c2cba505bcc313fbf22b3b7764768df7f5db8173ba57ab8c67db",
  "/js/account/event-copy.js?release=20261215-aeris-task50-profile-blog": "977b4ce3b5dd89b16d350f285928422ef80420083e3d2e059ed2c8edc40627e8",
  "/js/tools/catalog-locales.js?release=20261215-aeris-task50-profile-blog": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261215-aeris-task50-profile-blog": "04acf6668035557d9071b6392af6f46ee1760d3e2d72aeb72744ffc00c868ab3",
  "/js/core/messages.js?release=20261215-aeris-task50-profile-blog": "af57e943d4fa34cdb10ab4423746177a9511c870f493fb0316d5ed465fd92536",
  "/js/core/language-preference.js?release=20261215-aeris-task50-profile-blog": "a58c6dea085ba8e92a96be83c1ed0286679f743fb593c8a536c3aa837c54026e",
  "/js/core/i18n.js?release=20261215-aeris-task50-profile-blog": "3b01584591ac4a13b1ccaba901a0802bd6ffc36250cac332212ed11fd8ae5f34"
});
const PUBLICATION_HASH = "4fb8ee0f07770ec3fb47407f68f3e70bbb6dfa6daebb971d00d525e5ee9c362f";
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
