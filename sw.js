const CACHE = "wyj-shell-20261212-aeris-launcher-plus-r5-es-modules";
const RELEASE = "20261212-aeris-launcher-plus-r5";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261212-aeris-launcher-plus-r5",
  "/product-ui.css?release=20261212-aeris-launcher-plus-r5",
  "/design-system.css?release=20261212-aeris-launcher-plus-r5",
  "/public-experience.css?release=20261212-aeris-launcher-plus-r5",
  "/workspace-experience.css?release=20261212-aeris-launcher-plus-r5",
  "/spatial-experience.css?release=20261212-aeris-launcher-plus-r5",
  "/changelog.js?release=20261212-aeris-launcher-plus-r5",
  "/learning-sync.js?release=20261212-aeris-launcher-plus-r5",
  "/app.js?release=20261212-aeris-launcher-plus-r5",
  "/js/core/api.js?release=20261212-aeris-launcher-plus-r5",
  "/js/core/changelog.js?release=20261212-aeris-launcher-plus-r5",
  "/js/core/capabilities.js?release=20261212-aeris-launcher-plus-r5",
  "/js/core/config.js?release=20261212-aeris-launcher-plus-r5",
  "/js/core/router.js?release=20261212-aeris-launcher-plus-r5",
  "/js/core/session.js?release=20261212-aeris-launcher-plus-r5",
  "/js/core/storage.js?release=20261212-aeris-launcher-plus-r5",
  "/js/core/ui.js?release=20261212-aeris-launcher-plus-r5",
  "/js/core/design-system.js?release=20261212-aeris-launcher-plus-r5",
  "/js/core/public-ui-policy.js?release=20261212-aeris-launcher-plus-r5",
  "/js/core/download.js?release=20261212-aeris-launcher-plus-r5",
  "/js/core/perf.js?release=20261212-aeris-launcher-plus-r5",
  "/js/core/motion.js?release=20261212-aeris-launcher-plus-r5",
  "/js/core/keyed-list.js?release=20261212-aeris-launcher-plus-r5",
  "/js/core/public-experience.js?release=20261212-aeris-launcher-plus-r5",
  "/favicon.ico?release=20261212-aeris-launcher-plus-r5",
  "/assets/brand/favicon-32.png?release=20261212-aeris-launcher-plus-r5",
  "/assets/brand/apple-touch-icon.png?release=20261212-aeris-launcher-plus-r5",
  "/assets/brand/aeris-maskable-512.png?release=20261212-aeris-launcher-plus-r5",
  "/assets/brand/aeris-lockup.png?release=20261212-aeris-launcher-plus-r5",
  "/icon-192.png?release=20261212-aeris-launcher-plus-r5",
  "/icon-512.png?release=20261212-aeris-launcher-plus-r5",
  "/js/finance/app.js?release=20261212-aeris-launcher-plus-r5",
  "/js/finance/candidates.js?release=20261212-aeris-launcher-plus-r5",
  "/js/finance/disclosure.js?release=20261212-aeris-launcher-plus-r5",
  "/js/finance/notification-ledger.js?release=20261212-aeris-launcher-plus-r5",
  "/js/transfer/app.js?release=20261212-aeris-launcher-plus-r5",
  "/js/transfer/updates.js?release=20261212-aeris-launcher-plus-r5",
  "/js/language/achievements.js?release=20261212-aeris-launcher-plus-r5",
  "/js/language/history.js?release=20261212-aeris-launcher-plus-r5",
  "/js/language/pdf.js?release=20261212-aeris-launcher-plus-r5",
  "/js/language/mastery.js?release=20261212-aeris-launcher-plus-r5",
  "/js/language/mastery-state.js?release=20261212-aeris-launcher-plus-r5",
  "/js/language/mastery-journal.js?release=20261212-aeris-launcher-plus-r5",
  "/js/language/quiz.js?release=20261212-aeris-launcher-plus-r5",
  "/js/language/speech.js?release=20261212-aeris-launcher-plus-r5",
  "/js/language/speech-rate.js?release=20261212-aeris-launcher-plus-r5",
  "/js/language/sync-adapter.js?release=20261212-aeris-launcher-plus-r5",
  "/js/language/wrong-book.js?release=20261212-aeris-launcher-plus-r5",
  "/js/membership/account.js?release=20261212-aeris-launcher-plus-r5",
  "/js/membership/plans.js?release=20261212-aeris-launcher-plus-r5",
  "/js/membership/recharge.js?release=20261212-aeris-launcher-plus-r5",
  "/js/admin/formatters.js?release=20261212-aeris-launcher-plus-r5",
  "/tools.js?release=20261212-aeris-launcher-plus-r5",
  "/js/tools/catalog.js?release=20261212-aeris-launcher-plus-r5",
  "/js/tools/file.js?release=20261212-aeris-launcher-plus-r5",
  "/js/tools/image.js?release=20261212-aeris-launcher-plus-r5",
  "/js/tools/random.js?release=20261212-aeris-launcher-plus-r5",
  "/js/tools/runner.js?release=20261212-aeris-launcher-plus-r5",
  "/js/tools/temporary.js?release=20261212-aeris-launcher-plus-r5",
  "/js/tools/text.js?release=20261212-aeris-launcher-plus-r5",
  "/workflows.js?release=20261212-aeris-launcher-plus-r5",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261212-aeris-launcher-plus-r5",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261212-aeris-launcher-plus-r5", "/js/core/feature-console.js?release=20261212-aeris-launcher-plus-r5");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261212-aeris-launcher-plus-r5");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261212-aeris-launcher-plus-r5");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261212-aeris-launcher-plus-r5", "/js/core/home-widget-data.js?release=20261212-aeris-launcher-plus-r5");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261212-aeris-launcher-plus-r5");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261212-aeris-launcher-plus-r5", "/js/core/parked-rows.js?release=20261212-aeris-launcher-plus-r5", "/js/core/dashboard.js?release=20261212-aeris-launcher-plus-r5", "/js/finance/format.js?release=20261212-aeris-launcher-plus-r5", "/js/tools/digest-worker.js?release=20261212-aeris-launcher-plus-r5");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261212-aeris-launcher-plus-r5",
  "/js/language/wrong-review-sync.js?release=20261212-aeris-launcher-plus-r5",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261212-aeris-launcher-plus-r5"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261212-aeris-launcher-plus-r5", "/js/account/policy-page.js?release=20261212-aeris-launcher-plus-r5", "/js/account/policy-version.js?release=20261212-aeris-launcher-plus-r5", "/js/account/password-policy.js?release=20261212-aeris-launcher-plus-r5", "/js/account/password-fields.js?release=20261212-aeris-launcher-plus-r5"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261212-aeris-launcher-plus-r5", "/js/core/home-floating.js?release=20261212-aeris-launcher-plus-r5"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261212-aeris-launcher-plus-r5",
  "/js/tools/room-client.js?release=20261212-aeris-launcher-plus-r5",
  "/js/tools/room-crypto.js?release=20261212-aeris-launcher-plus-r5",
  "/js/tools/openpgp-6.3.3.js?release=20261212-aeris-launcher-plus-r5",
  "/js/tools/room.js?release=20261212-aeris-launcher-plus-r5",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261212-aeris-launcher-plus-r5",
  "/js/language/study-planner-view.js?release=20261212-aeris-launcher-plus-r5",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261212-aeris-launcher-plus-r5",
  "/share-entry.js?release=20261212-aeris-launcher-plus-r5",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "65b9491cee7526ecb48b8fce16e4656ecbfd60829b4faed8fa0ee54ade416c8e",
  "/index.html": "65b9491cee7526ecb48b8fce16e4656ecbfd60829b4faed8fa0ee54ade416c8e",
  "/styles.css?release=20261212-aeris-launcher-plus-r5": "2ff3d395eb27b4f61c1265008e234cea214d9747da637a42454ba7114d9f4910",
  "/product-ui.css?release=20261212-aeris-launcher-plus-r5": "18e499448d1947d31b2e4169637ce02f77f0d3a80fbfc8216959acd3fb10fa37",
  "/design-system.css?release=20261212-aeris-launcher-plus-r5": "c4758650a5c448e5b0ec798a480f2ebb3f49e0e7f4c82fb8728c60d71ec5b376",
  "/public-experience.css?release=20261212-aeris-launcher-plus-r5": "a0bfc98baba802433cba4c8439a056ab08b1273fbe32139f8341b05af2615b12",
  "/workspace-experience.css?release=20261212-aeris-launcher-plus-r5": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261212-aeris-launcher-plus-r5": "07b5e996f12cecc10ea6f05365303b3e5f50199a0efaa46ef4df6b7e94722976",
  "/changelog.js?release=20261212-aeris-launcher-plus-r5": "af28915ff271af53bd83fab45d9ff4069328fbdb0c7398a02dd532debcd84acd",
  "/learning-sync.js?release=20261212-aeris-launcher-plus-r5": "bfb8f0fb10e2d390f53eb6a092e7b7edd90081f2416fb52c0a5c8addcca4be24",
  "/app.js?release=20261212-aeris-launcher-plus-r5": "8eb7a411f07eb5d58e64673c03fe6e7bb34a1406765117e17d995196dcde036c",
  "/js/core/api.js?release=20261212-aeris-launcher-plus-r5": "927f0cbdd5ff4f6c205fe5c77decb2e851af629e34a2f4593beb73cb178b4706",
  "/js/core/changelog.js?release=20261212-aeris-launcher-plus-r5": "bcda0a3e8d62562cf36a7a7cd44157c767bfe361cd3ed481185255adf1cdc44e",
  "/js/core/capabilities.js?release=20261212-aeris-launcher-plus-r5": "01a07b545f76a18aa05b1c98589b093f0c4a30597d4acd5a7efc5c9ec1ef2b56",
  "/js/core/config.js?release=20261212-aeris-launcher-plus-r5": "7a11fd0943e5d46612724cd4db8c2ff4183ce54fd366f3350df0fe031006c073",
  "/js/core/router.js?release=20261212-aeris-launcher-plus-r5": "f4c1e36bb1b2d55df597553491ea718f64b03e86babda3d0f442624dda11ca3d",
  "/js/core/session.js?release=20261212-aeris-launcher-plus-r5": "30398dcf516e3d6726394eda514595c5492a3982474037932a6bc5a20e343080",
  "/js/core/storage.js?release=20261212-aeris-launcher-plus-r5": "08879c537e0308645e03264fae81fc842995e8fb0198d4c40529475d5dc0e1ba",
  "/js/core/ui.js?release=20261212-aeris-launcher-plus-r5": "f3a93ac073b56aaecefce7598428120baec9a6e8312251aef2847748e19dbe47",
  "/js/core/design-system.js?release=20261212-aeris-launcher-plus-r5": "4a0a00ef10d100e26cb93a3768589e72c0b78e1996df991a69cf0feb6f0ab7c8",
  "/js/core/public-ui-policy.js?release=20261212-aeris-launcher-plus-r5": "0ba84e2ad06a282b2805d8eb5886c6fb2779439adb95a2a4d79ea4027898f823",
  "/js/core/download.js?release=20261212-aeris-launcher-plus-r5": "a6d13a9613c56ea2aefbbb2a6cbceb88ef5d3bfd2eccf2af72dbf8121002b7da",
  "/js/core/perf.js?release=20261212-aeris-launcher-plus-r5": "add801f4828b3de5510cab3aa278b388ebbfe63ab940afeeb7de0954b4d58779",
  "/js/core/motion.js?release=20261212-aeris-launcher-plus-r5": "177ab5356475693f918fcad7427247a07ab0d5929d896f90f9ab93df92dbec1b",
  "/js/core/keyed-list.js?release=20261212-aeris-launcher-plus-r5": "882f098f3174ff82d83fde345cc7ebd91bcb7de3850c65b6c1379f566dae6bc0",
  "/js/core/public-experience.js?release=20261212-aeris-launcher-plus-r5": "ba1c99860300c59b9c462485b205f05a662df8dd30d29ff92adbe280e5914904",
  "/js/finance/app.js?release=20261212-aeris-launcher-plus-r5": "7540b31fcdd1b0f5c6350f19f353d9657b5d3e1d7a328867e5564aa517444c6c",
  "/js/finance/candidates.js?release=20261212-aeris-launcher-plus-r5": "6188182d71697421c972f3dfa2fb6a2a8b8f030fb1969516e7489ea328bb604d",
  "/js/finance/disclosure.js?release=20261212-aeris-launcher-plus-r5": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261212-aeris-launcher-plus-r5": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261212-aeris-launcher-plus-r5": "477a9932ef60bbcfc80e6e4e925ca74534014232c11ca5a89e336979cfd09001",
  "/js/transfer/updates.js?release=20261212-aeris-launcher-plus-r5": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261212-aeris-launcher-plus-r5": "dfa4bc3d040f14c9d47ca160fb985df901ffd882f42eedb6fd6e5d27f6abe6e4",
  "/js/language/history.js?release=20261212-aeris-launcher-plus-r5": "d82c3cd04c8065e6349b1fd3e1851a1d1262c61ce55b262673dc6f4439c5dafc",
  "/js/language/pdf.js?release=20261212-aeris-launcher-plus-r5": "59662916aade5334b395563d903780e757d714c36bc6dd0a48a3bb24fb5a17eb",
  "/js/language/mastery.js?release=20261212-aeris-launcher-plus-r5": "d17cf4b6b160c34810cfc722b68e0ccb41a9f8727b03cf112425b07d2d9b41a5",
  "/js/language/mastery-state.js?release=20261212-aeris-launcher-plus-r5": "94dc4e4c9253a9d0fa8aed57ec81b3029926dd8642eec7b3edbbc5808edca478",
  "/js/language/mastery-journal.js?release=20261212-aeris-launcher-plus-r5": "74b8e8bc5add14b02bfe79515c14fbf3f92d989486be7053f85dfd57ee4cb9c3",
  "/js/language/quiz.js?release=20261212-aeris-launcher-plus-r5": "cd4546dc7e48876bac503c49e259267bde99b79ab0cf5565cb917c1ed031e3b0",
  "/js/language/speech.js?release=20261212-aeris-launcher-plus-r5": "a6c7ab6b03d7e8499abef932670e18e013f0e65cb1a4cf6192e67fe50541bf6c",
  "/js/language/speech-rate.js?release=20261212-aeris-launcher-plus-r5": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261212-aeris-launcher-plus-r5": "f37629127b1289942a80ccc04f104d5a7a10035cb2fbef125d69c26ffd810f76",
  "/js/language/wrong-book.js?release=20261212-aeris-launcher-plus-r5": "896eb1b31bd3ccdbd50d6fe1fc069de0c0cd181924da281852dc2e4c78c2bd75",
  "/js/membership/account.js?release=20261212-aeris-launcher-plus-r5": "1de5cf231066ad8f8b34607656357699f1ee30b53f7f81e697dc84547b2d3d8c",
  "/js/membership/plans.js?release=20261212-aeris-launcher-plus-r5": "3636e0bb273f9fb0443c97d0cac48d04d96d1252140cd174cf7661b6e2a5337a",
  "/js/membership/recharge.js?release=20261212-aeris-launcher-plus-r5": "b2e04cb1a4fdd788f3f5157a5924479389bb93ce4d382c05d525052448508c57",
  "/js/admin/formatters.js?release=20261212-aeris-launcher-plus-r5": "a9f836b1649a721af2df7d8d9100e10ebfc3cd5563d8de967db8178eca4f5ca9",
  "/tools.js?release=20261212-aeris-launcher-plus-r5": "c97edab5496cd7176b112a79c10152d2ec31b51ba7040f51768d9f5d15f13e9d",
  "/js/tools/catalog.js?release=20261212-aeris-launcher-plus-r5": "7e25892a12662e167c89cc44e951739fcb69ae982813d335d106522caeef6381",
  "/js/tools/file.js?release=20261212-aeris-launcher-plus-r5": "a266a47759910a5064691f2c227c7307732f2b9fed66d8dc5405ff658b4c6540",
  "/js/tools/image.js?release=20261212-aeris-launcher-plus-r5": "ee6b59340d04e925ad67ee04adc334f3bf9d1cd4ec541bc1a2a7e27efaa0df9b",
  "/js/tools/random.js?release=20261212-aeris-launcher-plus-r5": "5e3ab30d9a0d1bcf84879f8518b40304f960da5a20c7352ebac27a74cb5e1439",
  "/js/tools/runner.js?release=20261212-aeris-launcher-plus-r5": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261212-aeris-launcher-plus-r5": "00d807346ed025da0618c1da40c1973b613782660d888c6c12286a48ea310fa2",
  "/js/tools/text.js?release=20261212-aeris-launcher-plus-r5": "f2d1514322d14726882c47508fce5a1495ef902c2e62172eed02f537fea5c5ed",
  "/workflows.js?release=20261212-aeris-launcher-plus-r5": "58e929f75507ab76dbcaa941f6341d1ab176949943cbd92936f5cde9f421c905",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261212-aeris-launcher-plus-r5": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261212-aeris-launcher-plus-r5": "fd22b43f5fce69d0eeac4b9c6a65a334ad5b5070cbfc4ae33b96dc2dfd9a52d0",
  "/js/core/feature-console.js?release=20261212-aeris-launcher-plus-r5": "d55ee5ef421208f6c0da8ee98f39ef0598fb85293050da6ac88ebd937c288f6e",
  "/js/core/startup.js?release=20261212-aeris-launcher-plus-r5": "3b3fe2af83847cc6eb6357f29e5fa613b27936eca9c68d4630c4fcb99ceceb42",
  "/js/core/home-widget-layout.js?release=20261212-aeris-launcher-plus-r5": "63839fac62806858e25a1457666379836701d513f33a5600f2dd11bb0ccb3eaf",
  "/js/core/home-widgets.js?release=20261212-aeris-launcher-plus-r5": "214419f5e832278d25a4e674e065843bbf16e253c2d078760e5491351392cf81",
  "/js/core/home-widget-data.js?release=20261212-aeris-launcher-plus-r5": "26d7dec47ff09fb418da86bcc97498fc9c0ace9ab03905fcd24687be1886707a",
  "/js/transfer/upload-part.js?release=20261212-aeris-launcher-plus-r5": "82fd99b7b2afa44d2d6f768dae44eb0c445e87583789d49ab12322c4b137b7a4",
  "/js/core/lazy-controller.js?release=20261212-aeris-launcher-plus-r5": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261212-aeris-launcher-plus-r5": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261212-aeris-launcher-plus-r5": "f466f439b47a3d1bdfc4bdd10fc78c8eb90938f6014686b2734f20789d736df2",
  "/js/finance/format.js?release=20261212-aeris-launcher-plus-r5": "276ea33f5ae842168d2f0def51c81bc685e182bfade1d7176588e53f00f500e6",
  "/js/tools/digest-worker.js?release=20261212-aeris-launcher-plus-r5": "1da080a9ca7e564c164327b8a312b277d68b7a08c43a3e7ce45b844ee3af605e",
  "/js/language/wrong-review.js?release=20261212-aeris-launcher-plus-r5": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261212-aeris-launcher-plus-r5": "7f7983d163eb109c3dcbdda6be9cb1579eaa1c9ef55dd2ee8aed5e6fead88a87",
  "/js/finance/money.js?release=20261212-aeris-launcher-plus-r5": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261212-aeris-launcher-plus-r5": "e7ea16cbb6d2962058ffba20b63390e8fc33197b89b70a806dd118e8c466ae33",
  "/js/account/policy-page.js?release=20261212-aeris-launcher-plus-r5": "7d54511a956995afc6065f27ccac275dfb6657b3040f51d51ea4d8b8334562da",
  "/js/account/policy-version.js?release=20261212-aeris-launcher-plus-r5": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261212-aeris-launcher-plus-r5": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261212-aeris-launcher-plus-r5": "3af59d24c44d84aad3860cb237c8200836941815bf20f2a50fed872c7cd184e4",
  "/js/core/home-preferences.js?release=20261212-aeris-launcher-plus-r5": "b0d85f8ac04985abb112401451568fa5cf31c4b3e6ecd6505178a1d67f455f1a",
  "/js/core/home-floating.js?release=20261212-aeris-launcher-plus-r5": "68d7f003d074547e0cbf2885a9cbb10df4495ef00f03e24e0f7c5a9882d2986f",
  "/js/tools/room-store.js?release=20261212-aeris-launcher-plus-r5": "f22031adcba10236d8ce17b1d2686736385709f2d062e62bb135a4ed7f7b5c4a",
  "/js/tools/room-client.js?release=20261212-aeris-launcher-plus-r5": "19026155d463e3ab161489d1f09e87f4b1bf117b72970f2cc8cdf5f0f1b3fd4c",
  "/js/tools/room-crypto.js?release=20261212-aeris-launcher-plus-r5": "33527f67b38b1a383695d2f84936800b6be2e7780ed076889a9a47e8c5a7ff4f",
  "/js/tools/openpgp-6.3.3.js?release=20261212-aeris-launcher-plus-r5": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261212-aeris-launcher-plus-r5": "253f30286001750f5132b48d23f8dee38b4b1fa18beb9b809c422b4cf29ab52d",
  "/js/language/study-plan.js?release=20261212-aeris-launcher-plus-r5": "52bd8771f8008ef036ca9655af1c585f66812e57b1ef2fed5aec6826ac0338a7",
  "/js/language/study-planner-view.js?release=20261212-aeris-launcher-plus-r5": "6a01b06baf25d4c4d7da00a73769db77e93b164cf10cf3e1dac767b76b328836",
  "/js/tools/share-viewer.js?release=20261212-aeris-launcher-plus-r5": "66511400dba9ebc6869b12a5ce7391de0fc1ae39d2184849c0d4b43548e0a335",
  "/share-entry.js?release=20261212-aeris-launcher-plus-r5": "057e9c03a6089ceb46be11e2013d7f0355b7d1c6fab75bee683b45a0cf3bcf90"
});
const PUBLICATION_HASH = "4a753419b61fce48d9e949093526092b2def013eaecd12d287466463a02199ac";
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
