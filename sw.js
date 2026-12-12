const CACHE = "wyj-shell-20261212-aeris-room-files38a-es-modules";
const RELEASE = "20261212-aeris-room-files38a";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261212-aeris-room-files38a",
  "/product-ui.css?release=20261212-aeris-room-files38a",
  "/design-system.css?release=20261212-aeris-room-files38a",
  "/public-experience.css?release=20261212-aeris-room-files38a",
  "/workspace-experience.css?release=20261212-aeris-room-files38a",
  "/spatial-experience.css?release=20261212-aeris-room-files38a",
  "/changelog.js?release=20261212-aeris-room-files38a",
  "/learning-sync.js?release=20261212-aeris-room-files38a",
  "/app.js?release=20261212-aeris-room-files38a",
  "/js/core/api.js?release=20261212-aeris-room-files38a",
  "/js/core/changelog.js?release=20261212-aeris-room-files38a",
  "/js/core/capabilities.js?release=20261212-aeris-room-files38a",
  "/js/core/config.js?release=20261212-aeris-room-files38a",
  "/js/core/router.js?release=20261212-aeris-room-files38a",
  "/js/core/session.js?release=20261212-aeris-room-files38a",
  "/js/core/storage.js?release=20261212-aeris-room-files38a",
  "/js/core/ui.js?release=20261212-aeris-room-files38a",
  "/js/core/design-system.js?release=20261212-aeris-room-files38a",
  "/js/core/public-ui-policy.js?release=20261212-aeris-room-files38a",
  "/js/core/download.js?release=20261212-aeris-room-files38a",
  "/js/core/perf.js?release=20261212-aeris-room-files38a",
  "/js/core/motion.js?release=20261212-aeris-room-files38a",
  "/js/core/keyed-list.js?release=20261212-aeris-room-files38a",
  "/js/core/public-experience.js?release=20261212-aeris-room-files38a",
  "/favicon.ico?release=20261212-aeris-room-files38a",
  "/assets/brand/favicon-32.png?release=20261212-aeris-room-files38a",
  "/assets/brand/apple-touch-icon.png?release=20261212-aeris-room-files38a",
  "/assets/brand/aeris-maskable-512.png?release=20261212-aeris-room-files38a",
  "/assets/brand/aeris-lockup.png?release=20261212-aeris-room-files38a",
  "/icon-192.png?release=20261212-aeris-room-files38a",
  "/icon-512.png?release=20261212-aeris-room-files38a",
  "/js/finance/app.js?release=20261212-aeris-room-files38a",
  "/js/finance/candidates.js?release=20261212-aeris-room-files38a",
  "/js/finance/disclosure.js?release=20261212-aeris-room-files38a",
  "/js/finance/notification-ledger.js?release=20261212-aeris-room-files38a",
  "/js/transfer/app.js?release=20261212-aeris-room-files38a",
  "/js/transfer/updates.js?release=20261212-aeris-room-files38a",
  "/js/language/achievements.js?release=20261212-aeris-room-files38a",
  "/js/language/history.js?release=20261212-aeris-room-files38a",
  "/js/language/pdf.js?release=20261212-aeris-room-files38a",
  "/js/language/mastery.js?release=20261212-aeris-room-files38a",
  "/js/language/mastery-state.js?release=20261212-aeris-room-files38a",
  "/js/language/mastery-journal.js?release=20261212-aeris-room-files38a",
  "/js/language/quiz.js?release=20261212-aeris-room-files38a",
  "/js/language/speech.js?release=20261212-aeris-room-files38a",
  "/js/language/speech-rate.js?release=20261212-aeris-room-files38a",
  "/js/language/sync-adapter.js?release=20261212-aeris-room-files38a",
  "/js/language/wrong-book.js?release=20261212-aeris-room-files38a",
  "/js/membership/account.js?release=20261212-aeris-room-files38a",
  "/js/membership/plans.js?release=20261212-aeris-room-files38a",
  "/js/membership/recharge.js?release=20261212-aeris-room-files38a",
  "/js/admin/formatters.js?release=20261212-aeris-room-files38a",
  "/tools.js?release=20261212-aeris-room-files38a",
  "/js/tools/catalog.js?release=20261212-aeris-room-files38a",
  "/js/tools/file.js?release=20261212-aeris-room-files38a",
  "/js/tools/image.js?release=20261212-aeris-room-files38a",
  "/js/tools/random.js?release=20261212-aeris-room-files38a",
  "/js/tools/runner.js?release=20261212-aeris-room-files38a",
  "/js/tools/temporary.js?release=20261212-aeris-room-files38a",
  "/js/tools/text.js?release=20261212-aeris-room-files38a",
  "/workflows.js?release=20261212-aeris-room-files38a",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261212-aeris-room-files38a",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261212-aeris-room-files38a", "/js/core/feature-console.js?release=20261212-aeris-room-files38a");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261212-aeris-room-files38a");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261212-aeris-room-files38a");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261212-aeris-room-files38a", "/js/core/home-widget-data.js?release=20261212-aeris-room-files38a");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261212-aeris-room-files38a");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261212-aeris-room-files38a", "/js/core/parked-rows.js?release=20261212-aeris-room-files38a", "/js/core/dashboard.js?release=20261212-aeris-room-files38a", "/js/finance/format.js?release=20261212-aeris-room-files38a", "/js/tools/digest-worker.js?release=20261212-aeris-room-files38a");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261212-aeris-room-files38a",
  "/js/language/wrong-review-sync.js?release=20261212-aeris-room-files38a",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261212-aeris-room-files38a"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261212-aeris-room-files38a", "/js/account/policy-page.js?release=20261212-aeris-room-files38a", "/js/account/policy-version.js?release=20261212-aeris-room-files38a", "/js/account/password-policy.js?release=20261212-aeris-room-files38a", "/js/account/password-fields.js?release=20261212-aeris-room-files38a"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261212-aeris-room-files38a", "/js/core/home-floating.js?release=20261212-aeris-room-files38a"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261212-aeris-room-files38a",
  "/js/tools/room-client.js?release=20261212-aeris-room-files38a",
  "/js/tools/room-crypto.js?release=20261212-aeris-room-files38a",
  "/js/tools/room-media.js?release=20261212-aeris-room-files38a",
  "/js/tools/openpgp-6.3.3.js?release=20261212-aeris-room-files38a",
  "/js/tools/room.js?release=20261212-aeris-room-files38a",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261212-aeris-room-files38a",
  "/js/language/study-planner-view.js?release=20261212-aeris-room-files38a",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261212-aeris-room-files38a",
  "/share-entry.js?release=20261212-aeris-room-files38a",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261212-aeris-room-files38a"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261212-aeris-room-files38a",
  "/js/tools/workflow-automation.js?release=20261212-aeris-room-files38a",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "178370ca199c8e4df8767a13cf12dda048dd4ca158142b49ca9a67e120cacc94",
  "/index.html": "178370ca199c8e4df8767a13cf12dda048dd4ca158142b49ca9a67e120cacc94",
  "/styles.css?release=20261212-aeris-room-files38a": "27759429a0f7710ab372c9a00c2dc7a767e887f907761bf92dcf52d75150eab5",
  "/product-ui.css?release=20261212-aeris-room-files38a": "3b33cb722ff38e457176173c814263229ec6b9df34da0be4c1f7d633680a1814",
  "/design-system.css?release=20261212-aeris-room-files38a": "1cdb62d8d4601c591713d04ebe9912fbbe0f4a1a975201f505dee007538b6142",
  "/public-experience.css?release=20261212-aeris-room-files38a": "a0bfc98baba802433cba4c8439a056ab08b1273fbe32139f8341b05af2615b12",
  "/workspace-experience.css?release=20261212-aeris-room-files38a": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261212-aeris-room-files38a": "4cb15292465cb6c19319e1acae02f56008f4aa7db964a2575e54fca12efbaeb2",
  "/changelog.js?release=20261212-aeris-room-files38a": "b6ad34cc67a077877a0925f4fc2f75fa6a0992d145f871ee1490f942916e7f7e",
  "/learning-sync.js?release=20261212-aeris-room-files38a": "bfb8f0fb10e2d390f53eb6a092e7b7edd90081f2416fb52c0a5c8addcca4be24",
  "/app.js?release=20261212-aeris-room-files38a": "cbe0e4d93a42fbece85f89e94c5f3b65402bc86d333fca1e9d7c597269f14127",
  "/js/core/api.js?release=20261212-aeris-room-files38a": "0cf58bb715990f00dd7fe6668d29132733b4bf68101de1d6157e41fbcd46143e",
  "/js/core/changelog.js?release=20261212-aeris-room-files38a": "9cabf89ff3211eb1cc5b94b0072bc5a1e5e2970d8c462625a319de0c0e88b1e9",
  "/js/core/capabilities.js?release=20261212-aeris-room-files38a": "01a07b545f76a18aa05b1c98589b093f0c4a30597d4acd5a7efc5c9ec1ef2b56",
  "/js/core/config.js?release=20261212-aeris-room-files38a": "8ac0a51767fb98256a3555aa90cebecc2866528563dc987deae76d1972130101",
  "/js/core/router.js?release=20261212-aeris-room-files38a": "f4c1e36bb1b2d55df597553491ea718f64b03e86babda3d0f442624dda11ca3d",
  "/js/core/session.js?release=20261212-aeris-room-files38a": "316a5e3b9eda33f4b3338e924bea15128b710dc8a69669be212f6e9b08526029",
  "/js/core/storage.js?release=20261212-aeris-room-files38a": "08879c537e0308645e03264fae81fc842995e8fb0198d4c40529475d5dc0e1ba",
  "/js/core/ui.js?release=20261212-aeris-room-files38a": "68c410c3137dbdfd822bceaa4d28c2b76ebadede6a529d7d679c65030757ea18",
  "/js/core/design-system.js?release=20261212-aeris-room-files38a": "5a3180c2ce44d42dc5a555ef3785be197ce30cd40bb40bb98afa295bc5446ad7",
  "/js/core/public-ui-policy.js?release=20261212-aeris-room-files38a": "0ba84e2ad06a282b2805d8eb5886c6fb2779439adb95a2a4d79ea4027898f823",
  "/js/core/download.js?release=20261212-aeris-room-files38a": "74f6e124985edae142f0d636f07e25711e74ad2bd738a449ec5f20f82882c0fe",
  "/js/core/perf.js?release=20261212-aeris-room-files38a": "add801f4828b3de5510cab3aa278b388ebbfe63ab940afeeb7de0954b4d58779",
  "/js/core/motion.js?release=20261212-aeris-room-files38a": "177ab5356475693f918fcad7427247a07ab0d5929d896f90f9ab93df92dbec1b",
  "/js/core/keyed-list.js?release=20261212-aeris-room-files38a": "f200b2f816837bf390b1efef8cfc483a5de957afab17bf00b38d34547158d988",
  "/js/core/public-experience.js?release=20261212-aeris-room-files38a": "3dbf0f56c858fe267561ef6c59bf5eb1e3ddf034c8a23a0734ed4053f567099c",
  "/js/finance/app.js?release=20261212-aeris-room-files38a": "49edd3606851c051cfee53bd31f400499bc59143e90268fc762f10ec63ee3b1c",
  "/js/finance/candidates.js?release=20261212-aeris-room-files38a": "7885dae82540bff5b8446553c822d887144c5a5918e68fcb48736b5ca788fc03",
  "/js/finance/disclosure.js?release=20261212-aeris-room-files38a": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261212-aeris-room-files38a": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261212-aeris-room-files38a": "a59c0ce2bd440d275b7e82bce3b966d81c29e382b5b4c8de68c5acb2495decd1",
  "/js/transfer/updates.js?release=20261212-aeris-room-files38a": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261212-aeris-room-files38a": "87bed85c58b12d0e43944f306604c10807279a9e07458c161ff246e7a33fcede",
  "/js/language/history.js?release=20261212-aeris-room-files38a": "c94e0cac5eb91364f6d34cc5c84939e1d1451156999d9bfd842239c5107e13f2",
  "/js/language/pdf.js?release=20261212-aeris-room-files38a": "59662916aade5334b395563d903780e757d714c36bc6dd0a48a3bb24fb5a17eb",
  "/js/language/mastery.js?release=20261212-aeris-room-files38a": "5b8086693e9bad70d9923b03d346ce5643b0858696e753eb7d3d692faec1d6f1",
  "/js/language/mastery-state.js?release=20261212-aeris-room-files38a": "94dc4e4c9253a9d0fa8aed57ec81b3029926dd8642eec7b3edbbc5808edca478",
  "/js/language/mastery-journal.js?release=20261212-aeris-room-files38a": "6180aeded710ce377335bdba227cc833bb3252e08573bca2106dee50a6165189",
  "/js/language/quiz.js?release=20261212-aeris-room-files38a": "cd4546dc7e48876bac503c49e259267bde99b79ab0cf5565cb917c1ed031e3b0",
  "/js/language/speech.js?release=20261212-aeris-room-files38a": "a6c7ab6b03d7e8499abef932670e18e013f0e65cb1a4cf6192e67fe50541bf6c",
  "/js/language/speech-rate.js?release=20261212-aeris-room-files38a": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261212-aeris-room-files38a": "651072721dd44077b1a6309d699ab129bcb76b23ae4d7edb619fc48106f95885",
  "/js/language/wrong-book.js?release=20261212-aeris-room-files38a": "355276f6e048e6f5d6021d62038c9f5b9b503f04c4bd6ad6bdd00d1d8e3df6d4",
  "/js/membership/account.js?release=20261212-aeris-room-files38a": "1de5cf231066ad8f8b34607656357699f1ee30b53f7f81e697dc84547b2d3d8c",
  "/js/membership/plans.js?release=20261212-aeris-room-files38a": "3636e0bb273f9fb0443c97d0cac48d04d96d1252140cd174cf7661b6e2a5337a",
  "/js/membership/recharge.js?release=20261212-aeris-room-files38a": "b2e04cb1a4fdd788f3f5157a5924479389bb93ce4d382c05d525052448508c57",
  "/js/admin/formatters.js?release=20261212-aeris-room-files38a": "a9f836b1649a721af2df7d8d9100e10ebfc3cd5563d8de967db8178eca4f5ca9",
  "/tools.js?release=20261212-aeris-room-files38a": "fe445da9d677585d71770afb2dda8e7232ff1631e775cef47744469e25e21cc3",
  "/js/tools/catalog.js?release=20261212-aeris-room-files38a": "7e25892a12662e167c89cc44e951739fcb69ae982813d335d106522caeef6381",
  "/js/tools/file.js?release=20261212-aeris-room-files38a": "6d8f61f9480283ad18670147514c057d9d3417b4dadb1a75892edc37f07b49a1",
  "/js/tools/image.js?release=20261212-aeris-room-files38a": "5a08a0a5087337ce6f36fe1474d14f3657b8de8d5466ecb931cb85f2479bd1b4",
  "/js/tools/random.js?release=20261212-aeris-room-files38a": "5e3ab30d9a0d1bcf84879f8518b40304f960da5a20c7352ebac27a74cb5e1439",
  "/js/tools/runner.js?release=20261212-aeris-room-files38a": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261212-aeris-room-files38a": "00d807346ed025da0618c1da40c1973b613782660d888c6c12286a48ea310fa2",
  "/js/tools/text.js?release=20261212-aeris-room-files38a": "5d71fbfca3afba9e0f4030cd749bb23e54a75e32fb7c9b4cfcf2eab0210937a2",
  "/workflows.js?release=20261212-aeris-room-files38a": "3210d79b98c02b10affd7a45b2866135bd21129266da036b0b95bdca37d9bfd8",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261212-aeris-room-files38a": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261212-aeris-room-files38a": "44b94a8e25cfa1dffcffa8a7b54eb253ab3ff107c2cbd09682900f63595cd966",
  "/js/core/feature-console.js?release=20261212-aeris-room-files38a": "4006933b6f92f9eb853408ab84b52ffddde26bb3ae29b0286d348d58441deba5",
  "/js/core/startup.js?release=20261212-aeris-room-files38a": "3b3fe2af83847cc6eb6357f29e5fa613b27936eca9c68d4630c4fcb99ceceb42",
  "/js/core/home-widget-layout.js?release=20261212-aeris-room-files38a": "63839fac62806858e25a1457666379836701d513f33a5600f2dd11bb0ccb3eaf",
  "/js/core/home-widgets.js?release=20261212-aeris-room-files38a": "e678458417f40152c9c38d054fff63053e1360af84f19ba3d5a28176b749b41f",
  "/js/core/home-widget-data.js?release=20261212-aeris-room-files38a": "26d7dec47ff09fb418da86bcc97498fc9c0ace9ab03905fcd24687be1886707a",
  "/js/transfer/upload-part.js?release=20261212-aeris-room-files38a": "82fd99b7b2afa44d2d6f768dae44eb0c445e87583789d49ab12322c4b137b7a4",
  "/js/core/lazy-controller.js?release=20261212-aeris-room-files38a": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261212-aeris-room-files38a": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261212-aeris-room-files38a": "9538a0bbdb945bd9ab6cfa244a653ddf3a246c9cd6888dcdc80877d713b01662",
  "/js/finance/format.js?release=20261212-aeris-room-files38a": "2459baaca4f373eed9224193390903a51e5a888165c1fd7928a84f8bbfb4014d",
  "/js/tools/digest-worker.js?release=20261212-aeris-room-files38a": "01e154c0c558515bb236e0dfcc05bcefce0213d0003585552cb70baaffec8d2b",
  "/js/language/wrong-review.js?release=20261212-aeris-room-files38a": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261212-aeris-room-files38a": "f6c6307a9dba00cb68dc4797f4ef930b4127b1f2d3e782b5ce3bfe608f573136",
  "/js/finance/money.js?release=20261212-aeris-room-files38a": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261212-aeris-room-files38a": "ce76eaa30efedcc92952f0100b47a86bc917815f27939feedafc8f306797948a",
  "/js/account/policy-page.js?release=20261212-aeris-room-files38a": "7d54511a956995afc6065f27ccac275dfb6657b3040f51d51ea4d8b8334562da",
  "/js/account/policy-version.js?release=20261212-aeris-room-files38a": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261212-aeris-room-files38a": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261212-aeris-room-files38a": "9308bdaf06977bd34902789f8703723524ef506aaf837214fa33f58b965e6fd0",
  "/js/core/home-preferences.js?release=20261212-aeris-room-files38a": "aab097d8da7dfc8c615e954a4889651ccee4b4fa1e4a01a687b1210de709800c",
  "/js/core/home-floating.js?release=20261212-aeris-room-files38a": "93b17a701f6cd570e8fc3d3e6e84c5233a37d6c6f41a0621e336fffe05b8435a",
  "/js/tools/room-store.js?release=20261212-aeris-room-files38a": "2715b04aa668705b5ee0878e1cc3c8f0b0932f2a9fe2be1d20184a8e98c45801",
  "/js/tools/room-client.js?release=20261212-aeris-room-files38a": "59851c1ec4f11e5276f9a9619e2439e7308e28bb4428646737a2aee972d51c8b",
  "/js/tools/room-crypto.js?release=20261212-aeris-room-files38a": "e2d72d6738f58f74f45a5e6bfd0f7abce5140dd4875356b00420489b55abc094",
  "/js/tools/room-media.js?release=20261212-aeris-room-files38a": "b959aa4a70447ac389b0194c7c80de5d0f6040474ae90af2dddd13b71d019b50",
  "/js/tools/openpgp-6.3.3.js?release=20261212-aeris-room-files38a": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261212-aeris-room-files38a": "ee0bf6b9a455c3d614a38591b845f4573a2b63974a4ab6c3a1fa594e464ab70f",
  "/js/language/study-plan.js?release=20261212-aeris-room-files38a": "52bd8771f8008ef036ca9655af1c585f66812e57b1ef2fed5aec6826ac0338a7",
  "/js/language/study-planner-view.js?release=20261212-aeris-room-files38a": "96e3ad5ff07b596f3c128d5040997e36882a959f1451c0c5d84b0a38211d5bd5",
  "/js/tools/share-viewer.js?release=20261212-aeris-room-files38a": "a63e4de2f558ed158308da69ca358dcc08ee07ad46f3a434598d9f6622d8fa6c",
  "/share-entry.js?release=20261212-aeris-room-files38a": "8f9ecce99ecd2da8455b3990a2cf2f7bd4b03ff30e15b37a7495b850ce28bba0",
  "/js/language/pk.js?release=20261212-aeris-room-files38a": "b2000515e5d49e5eb6053425ac2d5f2eea99a4434665cb3ba4fa2b268f672c61",
  "/js/tools/workflow-rule.js?release=20261212-aeris-room-files38a": "d07ed449085de3e468e4b1ee7873c40fde8b126204472e79b3102fb98221830f",
  "/js/tools/workflow-automation.js?release=20261212-aeris-room-files38a": "62912c911610003f2c64c750f8ea16e445052b37104a77d1ebd51e861803671e"
});
const PUBLICATION_HASH = "56ef78fc19483aa8f98f6328175a3c392f0e4c55434e93ec419bbbc736d6eee3";
const PUBLICATION_CACHE = `${CACHE}-task26-${PUBLICATION_HASH.slice(0, 16)}`;
const PUBLICATION_MARKER = "/__aeris/task26-publication";

async function matchesPublicationAsset(asset, response) {
  const expected = TASK26_INTEGRITY[asset];
  if (!expected) return true;
  const text = (await response.clone().text()).replace(/\r\n?/g, "\n");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, "0")).join("") === expected;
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

async function shellRelease(response) {
  const text = await response.clone().text();
  const source = text.match(/\bsrc=["'](\/app\.js\?[^"']+)["']/)?.[1];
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
          const release = await shellRelease(response);
          if (release) observedShellReleases.add(release);
          if (release === RELEASE) {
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
          return cached || new Response("网络暂时不可用，请联网后刷新。", {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          });
        }
      })(),
    );
    return;
  }

  event.respondWith(matchingAsset(request, url));
});
