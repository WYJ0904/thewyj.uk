const CACHE = "wyj-shell-20261212-aeris-launcher-plus-r4-es-modules";
const RELEASE = "20261212-aeris-launcher-plus-r4";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261212-aeris-launcher-plus-r4",
  "/product-ui.css?release=20261212-aeris-launcher-plus-r4",
  "/design-system.css?release=20261212-aeris-launcher-plus-r4",
  "/public-experience.css?release=20261212-aeris-launcher-plus-r4",
  "/workspace-experience.css?release=20261212-aeris-launcher-plus-r4",
  "/spatial-experience.css?release=20261212-aeris-launcher-plus-r4",
  "/changelog.js?release=20261212-aeris-launcher-plus-r4",
  "/learning-sync.js?release=20261212-aeris-launcher-plus-r4",
  "/app.js?release=20261212-aeris-launcher-plus-r4",
  "/js/core/api.js?release=20261212-aeris-launcher-plus-r4",
  "/js/core/changelog.js?release=20261212-aeris-launcher-plus-r4",
  "/js/core/capabilities.js?release=20261212-aeris-launcher-plus-r4",
  "/js/core/config.js?release=20261212-aeris-launcher-plus-r4",
  "/js/core/router.js?release=20261212-aeris-launcher-plus-r4",
  "/js/core/session.js?release=20261212-aeris-launcher-plus-r4",
  "/js/core/storage.js?release=20261212-aeris-launcher-plus-r4",
  "/js/core/ui.js?release=20261212-aeris-launcher-plus-r4",
  "/js/core/design-system.js?release=20261212-aeris-launcher-plus-r4",
  "/js/core/public-ui-policy.js?release=20261212-aeris-launcher-plus-r4",
  "/js/core/download.js?release=20261212-aeris-launcher-plus-r4",
  "/js/core/perf.js?release=20261212-aeris-launcher-plus-r4",
  "/js/core/motion.js?release=20261212-aeris-launcher-plus-r4",
  "/js/core/keyed-list.js?release=20261212-aeris-launcher-plus-r4",
  "/js/core/public-experience.js?release=20261212-aeris-launcher-plus-r4",
  "/favicon.ico?release=20261212-aeris-launcher-plus-r4",
  "/assets/brand/favicon-32.png?release=20261212-aeris-launcher-plus-r4",
  "/assets/brand/apple-touch-icon.png?release=20261212-aeris-launcher-plus-r4",
  "/assets/brand/aeris-maskable-512.png?release=20261212-aeris-launcher-plus-r4",
  "/assets/brand/aeris-lockup.png?release=20261212-aeris-launcher-plus-r4",
  "/icon-192.png?release=20261212-aeris-launcher-plus-r4",
  "/icon-512.png?release=20261212-aeris-launcher-plus-r4",
  "/js/finance/app.js?release=20261212-aeris-launcher-plus-r4",
  "/js/finance/candidates.js?release=20261212-aeris-launcher-plus-r4",
  "/js/finance/disclosure.js?release=20261212-aeris-launcher-plus-r4",
  "/js/finance/notification-ledger.js?release=20261212-aeris-launcher-plus-r4",
  "/js/transfer/app.js?release=20261212-aeris-launcher-plus-r4",
  "/js/transfer/updates.js?release=20261212-aeris-launcher-plus-r4",
  "/js/language/achievements.js?release=20261212-aeris-launcher-plus-r4",
  "/js/language/history.js?release=20261212-aeris-launcher-plus-r4",
  "/js/language/pdf.js?release=20261212-aeris-launcher-plus-r4",
  "/js/language/mastery.js?release=20261212-aeris-launcher-plus-r4",
  "/js/language/mastery-state.js?release=20261212-aeris-launcher-plus-r4",
  "/js/language/mastery-journal.js?release=20261212-aeris-launcher-plus-r4",
  "/js/language/quiz.js?release=20261212-aeris-launcher-plus-r4",
  "/js/language/speech.js?release=20261212-aeris-launcher-plus-r4",
  "/js/language/speech-rate.js?release=20261212-aeris-launcher-plus-r4",
  "/js/language/sync-adapter.js?release=20261212-aeris-launcher-plus-r4",
  "/js/language/wrong-book.js?release=20261212-aeris-launcher-plus-r4",
  "/js/membership/account.js?release=20261212-aeris-launcher-plus-r4",
  "/js/membership/plans.js?release=20261212-aeris-launcher-plus-r4",
  "/js/membership/recharge.js?release=20261212-aeris-launcher-plus-r4",
  "/js/admin/formatters.js?release=20261212-aeris-launcher-plus-r4",
  "/tools.js?release=20261212-aeris-launcher-plus-r4",
  "/js/tools/catalog.js?release=20261212-aeris-launcher-plus-r4",
  "/js/tools/file.js?release=20261212-aeris-launcher-plus-r4",
  "/js/tools/image.js?release=20261212-aeris-launcher-plus-r4",
  "/js/tools/random.js?release=20261212-aeris-launcher-plus-r4",
  "/js/tools/runner.js?release=20261212-aeris-launcher-plus-r4",
  "/js/tools/temporary.js?release=20261212-aeris-launcher-plus-r4",
  "/js/tools/text.js?release=20261212-aeris-launcher-plus-r4",
  "/workflows.js?release=20261212-aeris-launcher-plus-r4",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261212-aeris-launcher-plus-r4",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261212-aeris-launcher-plus-r4", "/js/core/feature-console.js?release=20261212-aeris-launcher-plus-r4");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261212-aeris-launcher-plus-r4");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261212-aeris-launcher-plus-r4");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261212-aeris-launcher-plus-r4", "/js/core/home-widget-data.js?release=20261212-aeris-launcher-plus-r4");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261212-aeris-launcher-plus-r4");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261212-aeris-launcher-plus-r4", "/js/core/parked-rows.js?release=20261212-aeris-launcher-plus-r4", "/js/core/dashboard.js?release=20261212-aeris-launcher-plus-r4", "/js/finance/format.js?release=20261212-aeris-launcher-plus-r4", "/js/tools/digest-worker.js?release=20261212-aeris-launcher-plus-r4");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261212-aeris-launcher-plus-r4",
  "/js/language/wrong-review-sync.js?release=20261212-aeris-launcher-plus-r4",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261212-aeris-launcher-plus-r4"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261212-aeris-launcher-plus-r4", "/js/account/policy-page.js?release=20261212-aeris-launcher-plus-r4", "/js/account/policy-version.js?release=20261212-aeris-launcher-plus-r4", "/js/account/password-policy.js?release=20261212-aeris-launcher-plus-r4", "/js/account/password-fields.js?release=20261212-aeris-launcher-plus-r4"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261212-aeris-launcher-plus-r4", "/js/core/home-floating.js?release=20261212-aeris-launcher-plus-r4"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261212-aeris-launcher-plus-r4",
  "/js/tools/room-client.js?release=20261212-aeris-launcher-plus-r4",
  "/js/tools/room-crypto.js?release=20261212-aeris-launcher-plus-r4",
  "/js/tools/openpgp-6.3.3.js?release=20261212-aeris-launcher-plus-r4",
  "/js/tools/room.js?release=20261212-aeris-launcher-plus-r4",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261212-aeris-launcher-plus-r4",
  "/js/language/study-planner-view.js?release=20261212-aeris-launcher-plus-r4",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261212-aeris-launcher-plus-r4",
  "/share-entry.js?release=20261212-aeris-launcher-plus-r4",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "f3bb9f043e9b1326993e21a4131a19b42ad99afd7e2a561a3e0c329bc5e25503",
  "/index.html": "f3bb9f043e9b1326993e21a4131a19b42ad99afd7e2a561a3e0c329bc5e25503",
  "/styles.css?release=20261212-aeris-launcher-plus-r4": "2ff3d395eb27b4f61c1265008e234cea214d9747da637a42454ba7114d9f4910",
  "/product-ui.css?release=20261212-aeris-launcher-plus-r4": "18e499448d1947d31b2e4169637ce02f77f0d3a80fbfc8216959acd3fb10fa37",
  "/design-system.css?release=20261212-aeris-launcher-plus-r4": "c4758650a5c448e5b0ec798a480f2ebb3f49e0e7f4c82fb8728c60d71ec5b376",
  "/public-experience.css?release=20261212-aeris-launcher-plus-r4": "a0bfc98baba802433cba4c8439a056ab08b1273fbe32139f8341b05af2615b12",
  "/workspace-experience.css?release=20261212-aeris-launcher-plus-r4": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261212-aeris-launcher-plus-r4": "07b5e996f12cecc10ea6f05365303b3e5f50199a0efaa46ef4df6b7e94722976",
  "/changelog.js?release=20261212-aeris-launcher-plus-r4": "af28915ff271af53bd83fab45d9ff4069328fbdb0c7398a02dd532debcd84acd",
  "/learning-sync.js?release=20261212-aeris-launcher-plus-r4": "bfb8f0fb10e2d390f53eb6a092e7b7edd90081f2416fb52c0a5c8addcca4be24",
  "/app.js?release=20261212-aeris-launcher-plus-r4": "a1877a545a8d5e8495398c936f943e28588e0ecdb37c2bcc6198a47f9c7f1288",
  "/js/core/api.js?release=20261212-aeris-launcher-plus-r4": "7d4bfdb9cba5724d5e79c6a51d080dda63a1b27cd7c7cb2b7782098820127745",
  "/js/core/changelog.js?release=20261212-aeris-launcher-plus-r4": "113af609a1e2ca5eb7ec24e95419783a53fa93bf826b74b09fb87412a5c373a6",
  "/js/core/capabilities.js?release=20261212-aeris-launcher-plus-r4": "01a07b545f76a18aa05b1c98589b093f0c4a30597d4acd5a7efc5c9ec1ef2b56",
  "/js/core/config.js?release=20261212-aeris-launcher-plus-r4": "8ee3dd9b1b2960e228e5e84a3f665a979941aebe5ba3ef1465474613e9b639bd",
  "/js/core/router.js?release=20261212-aeris-launcher-plus-r4": "f4c1e36bb1b2d55df597553491ea718f64b03e86babda3d0f442624dda11ca3d",
  "/js/core/session.js?release=20261212-aeris-launcher-plus-r4": "cdc7ab3542b0ea4e37186ea8067ef428f752c3564c437519eaacfcf696c9e116",
  "/js/core/storage.js?release=20261212-aeris-launcher-plus-r4": "08879c537e0308645e03264fae81fc842995e8fb0198d4c40529475d5dc0e1ba",
  "/js/core/ui.js?release=20261212-aeris-launcher-plus-r4": "3c080360995fd6ed0ebc0ac81ab4cef1eca531cdc0bdc3b868d63ec4abae0b2e",
  "/js/core/design-system.js?release=20261212-aeris-launcher-plus-r4": "4a0a00ef10d100e26cb93a3768589e72c0b78e1996df991a69cf0feb6f0ab7c8",
  "/js/core/public-ui-policy.js?release=20261212-aeris-launcher-plus-r4": "0ba84e2ad06a282b2805d8eb5886c6fb2779439adb95a2a4d79ea4027898f823",
  "/js/core/download.js?release=20261212-aeris-launcher-plus-r4": "025de50a1c6aeab44b5494d21fc037eebaaf405eae769f64a1a2e9e826434359",
  "/js/core/perf.js?release=20261212-aeris-launcher-plus-r4": "add801f4828b3de5510cab3aa278b388ebbfe63ab940afeeb7de0954b4d58779",
  "/js/core/motion.js?release=20261212-aeris-launcher-plus-r4": "177ab5356475693f918fcad7427247a07ab0d5929d896f90f9ab93df92dbec1b",
  "/js/core/keyed-list.js?release=20261212-aeris-launcher-plus-r4": "50edf7a2f1590256391c895d337202c53e91455cd7e82bdc4def98f03d24c872",
  "/js/core/public-experience.js?release=20261212-aeris-launcher-plus-r4": "facd7f609e4cb0a3efe8ad004541fe6a6d28e1be61a3dc389a4191d34f4bf271",
  "/js/finance/app.js?release=20261212-aeris-launcher-plus-r4": "561b19f8584d971502947a054dd6dd72abd46a69771d7610140d35cfd0684663",
  "/js/finance/candidates.js?release=20261212-aeris-launcher-plus-r4": "c39f995e5bef1f1c989daa9d1e73a441d9cc2fbbecab2f8d96e43ba9c707ceee",
  "/js/finance/disclosure.js?release=20261212-aeris-launcher-plus-r4": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261212-aeris-launcher-plus-r4": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261212-aeris-launcher-plus-r4": "4e351e827e4b55d6577beac296f2fd29688fd62b4290e7853b7d01e427e0c900",
  "/js/transfer/updates.js?release=20261212-aeris-launcher-plus-r4": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261212-aeris-launcher-plus-r4": "7be71a5d0aed1dff626dd7428cf9db5a802a468fe6c85c6a6d281390405d3953",
  "/js/language/history.js?release=20261212-aeris-launcher-plus-r4": "72e0c645f4f9149bde1c31ee213a59573efc504aa29b7f403cc9786bad4cb26c",
  "/js/language/pdf.js?release=20261212-aeris-launcher-plus-r4": "59662916aade5334b395563d903780e757d714c36bc6dd0a48a3bb24fb5a17eb",
  "/js/language/mastery.js?release=20261212-aeris-launcher-plus-r4": "e7620d833fc743df0962f261961bec18f2f1e855da1d0139f9062926abf9246e",
  "/js/language/mastery-state.js?release=20261212-aeris-launcher-plus-r4": "94dc4e4c9253a9d0fa8aed57ec81b3029926dd8642eec7b3edbbc5808edca478",
  "/js/language/mastery-journal.js?release=20261212-aeris-launcher-plus-r4": "983851a01bfd3c1cee85587b941cf64698c5f655804ee083e77c67f7af73f7a2",
  "/js/language/quiz.js?release=20261212-aeris-launcher-plus-r4": "cd4546dc7e48876bac503c49e259267bde99b79ab0cf5565cb917c1ed031e3b0",
  "/js/language/speech.js?release=20261212-aeris-launcher-plus-r4": "a6c7ab6b03d7e8499abef932670e18e013f0e65cb1a4cf6192e67fe50541bf6c",
  "/js/language/speech-rate.js?release=20261212-aeris-launcher-plus-r4": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261212-aeris-launcher-plus-r4": "c2f937ee4d699792b1d244972a54d7032e2fa62c0a8cbdd4b6dc61705dd204bf",
  "/js/language/wrong-book.js?release=20261212-aeris-launcher-plus-r4": "24b859c98405ac18b22aee46e8155a14486573a13d115c4be7f09010ad711ddd",
  "/js/membership/account.js?release=20261212-aeris-launcher-plus-r4": "1de5cf231066ad8f8b34607656357699f1ee30b53f7f81e697dc84547b2d3d8c",
  "/js/membership/plans.js?release=20261212-aeris-launcher-plus-r4": "3636e0bb273f9fb0443c97d0cac48d04d96d1252140cd174cf7661b6e2a5337a",
  "/js/membership/recharge.js?release=20261212-aeris-launcher-plus-r4": "b2e04cb1a4fdd788f3f5157a5924479389bb93ce4d382c05d525052448508c57",
  "/js/admin/formatters.js?release=20261212-aeris-launcher-plus-r4": "a9f836b1649a721af2df7d8d9100e10ebfc3cd5563d8de967db8178eca4f5ca9",
  "/tools.js?release=20261212-aeris-launcher-plus-r4": "557eeb4b8542d81d9b1a2fdab00bee63f43ae946ce8a55d65954fd4a821fb197",
  "/js/tools/catalog.js?release=20261212-aeris-launcher-plus-r4": "7e25892a12662e167c89cc44e951739fcb69ae982813d335d106522caeef6381",
  "/js/tools/file.js?release=20261212-aeris-launcher-plus-r4": "ef6d09b14d7d89b3d7990179f6cf0bba4bb8556352abe1be0f60ddace7cb94b3",
  "/js/tools/image.js?release=20261212-aeris-launcher-plus-r4": "f04e9c098a813bbd2b2280b11960750896e966b3314d044d4c01587fcd772c1a",
  "/js/tools/random.js?release=20261212-aeris-launcher-plus-r4": "5e3ab30d9a0d1bcf84879f8518b40304f960da5a20c7352ebac27a74cb5e1439",
  "/js/tools/runner.js?release=20261212-aeris-launcher-plus-r4": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261212-aeris-launcher-plus-r4": "00d807346ed025da0618c1da40c1973b613782660d888c6c12286a48ea310fa2",
  "/js/tools/text.js?release=20261212-aeris-launcher-plus-r4": "12d0d63b81f181e447dea0f29606005a8b0db5c2fb203d386c88d9fdbe738c66",
  "/workflows.js?release=20261212-aeris-launcher-plus-r4": "58e929f75507ab76dbcaa941f6341d1ab176949943cbd92936f5cde9f421c905",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261212-aeris-launcher-plus-r4": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261212-aeris-launcher-plus-r4": "4384c729c98bf12d2b352873a0e0c3a5913f05d6ca53fe4268603e58378b2f85",
  "/js/core/feature-console.js?release=20261212-aeris-launcher-plus-r4": "cf77343c6429aa8275741c1724027798774601c742deb625a2ffb6ad4e1ad403",
  "/js/core/startup.js?release=20261212-aeris-launcher-plus-r4": "3b3fe2af83847cc6eb6357f29e5fa613b27936eca9c68d4630c4fcb99ceceb42",
  "/js/core/home-widget-layout.js?release=20261212-aeris-launcher-plus-r4": "63839fac62806858e25a1457666379836701d513f33a5600f2dd11bb0ccb3eaf",
  "/js/core/home-widgets.js?release=20261212-aeris-launcher-plus-r4": "b61ef3b0fbd10e9aeab95e48dc25dd10b6307afb78cdfdbd602cbbd4a788ca74",
  "/js/core/home-widget-data.js?release=20261212-aeris-launcher-plus-r4": "26d7dec47ff09fb418da86bcc97498fc9c0ace9ab03905fcd24687be1886707a",
  "/js/transfer/upload-part.js?release=20261212-aeris-launcher-plus-r4": "82fd99b7b2afa44d2d6f768dae44eb0c445e87583789d49ab12322c4b137b7a4",
  "/js/core/lazy-controller.js?release=20261212-aeris-launcher-plus-r4": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261212-aeris-launcher-plus-r4": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261212-aeris-launcher-plus-r4": "02f5b5f4cafccbf1420f568b8d5bced0eb6a00fa4d5ff9ff7fa5555140b37fca",
  "/js/finance/format.js?release=20261212-aeris-launcher-plus-r4": "def6882d2412dcdecaf2d2df952b02d91d969602361c1ceab8951dfb7f11b9f3",
  "/js/tools/digest-worker.js?release=20261212-aeris-launcher-plus-r4": "3dd8a35703fdf4ecd922cdacce8ffd18da5a76b25af081f9b1904ced108d1e81",
  "/js/language/wrong-review.js?release=20261212-aeris-launcher-plus-r4": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261212-aeris-launcher-plus-r4": "706f3291131eb4f97cf51f1c8fb89c05847e936aa978a7c4c9d112fb945ddd6e",
  "/js/finance/money.js?release=20261212-aeris-launcher-plus-r4": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261212-aeris-launcher-plus-r4": "3d89127a688f3e50393926d5bea37c025add1c9f5f7f40d33c3d7918ca900da4",
  "/js/account/policy-page.js?release=20261212-aeris-launcher-plus-r4": "7d54511a956995afc6065f27ccac275dfb6657b3040f51d51ea4d8b8334562da",
  "/js/account/policy-version.js?release=20261212-aeris-launcher-plus-r4": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261212-aeris-launcher-plus-r4": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261212-aeris-launcher-plus-r4": "66bc1d80e70d4da5aa1deb41b35c106d269ee675ed31486a527b3320c6f85585",
  "/js/core/home-preferences.js?release=20261212-aeris-launcher-plus-r4": "f68169ee7950262ff17ad3c25bfcf675419457fd53ffef2dd99157bb91bc5c16",
  "/js/core/home-floating.js?release=20261212-aeris-launcher-plus-r4": "481c054837e8626f22bb9d705bdb71f3d847af1ea04c3d1fe2ecbfc3a18a0c39",
  "/js/tools/room-store.js?release=20261212-aeris-launcher-plus-r4": "f22031adcba10236d8ce17b1d2686736385709f2d062e62bb135a4ed7f7b5c4a",
  "/js/tools/room-client.js?release=20261212-aeris-launcher-plus-r4": "ddbf9351aabd017de02c46ee2bbdcca5ff48c25abad07de6862f58dcf3b26990",
  "/js/tools/room-crypto.js?release=20261212-aeris-launcher-plus-r4": "044762a557710a34760947f54f5033684954dbf61d8e18d8f6fa37a8c3820b53",
  "/js/tools/openpgp-6.3.3.js?release=20261212-aeris-launcher-plus-r4": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261212-aeris-launcher-plus-r4": "7272a3c68e4578e32079c26749bb87e7dc42b2401facf3a87026bccd905aff56",
  "/js/language/study-plan.js?release=20261212-aeris-launcher-plus-r4": "52bd8771f8008ef036ca9655af1c585f66812e57b1ef2fed5aec6826ac0338a7",
  "/js/language/study-planner-view.js?release=20261212-aeris-launcher-plus-r4": "cfd3dbd8716cd23d422356c871814046267f574ff4ec15da8913e67ef2e668cf",
  "/js/tools/share-viewer.js?release=20261212-aeris-launcher-plus-r4": "66511400dba9ebc6869b12a5ce7391de0fc1ae39d2184849c0d4b43548e0a335",
  "/share-entry.js?release=20261212-aeris-launcher-plus-r4": "dd469a85df2198e9699312bf215ae017565f2fb3424762ebe3a92d2efc6b2e33"
});
const PUBLICATION_HASH = "3eb1eee70d1f8b4a309efb1c053c5ebec372c9bde8ca59084be6f618929cd60d";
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
