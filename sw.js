const CACHE = "wyj-shell-20261212-aeris-share39-es-modules";
const RELEASE = "20261212-aeris-share39";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261212-aeris-share39",
  "/product-ui.css?release=20261212-aeris-share39",
  "/design-system.css?release=20261212-aeris-share39",
  "/public-experience.css?release=20261212-aeris-share39",
  "/workspace-experience.css?release=20261212-aeris-share39",
  "/spatial-experience.css?release=20261212-aeris-share39",
  "/changelog.js?release=20261212-aeris-share39",
  "/learning-sync.js?release=20261212-aeris-share39",
  "/app.js?release=20261212-aeris-share39",
  "/js/core/api.js?release=20261212-aeris-share39",
  "/js/core/changelog.js?release=20261212-aeris-share39",
  "/js/core/capabilities.js?release=20261212-aeris-share39",
  "/js/core/config.js?release=20261212-aeris-share39",
  "/js/core/router.js?release=20261212-aeris-share39",
  "/js/core/session.js?release=20261212-aeris-share39",
  "/js/core/storage.js?release=20261212-aeris-share39",
  "/js/core/ui.js?release=20261212-aeris-share39",
  "/js/core/design-system.js?release=20261212-aeris-share39",
  "/js/core/public-ui-policy.js?release=20261212-aeris-share39",
  "/js/core/download.js?release=20261212-aeris-share39",
  "/js/core/perf.js?release=20261212-aeris-share39",
  "/js/core/motion.js?release=20261212-aeris-share39",
  "/js/core/keyed-list.js?release=20261212-aeris-share39",
  "/js/core/public-experience.js?release=20261212-aeris-share39",
  "/favicon.ico?release=20261212-aeris-share39",
  "/assets/brand/favicon-32.png?release=20261212-aeris-share39",
  "/assets/brand/apple-touch-icon.png?release=20261212-aeris-share39",
  "/assets/brand/aeris-maskable-512.png?release=20261212-aeris-share39",
  "/assets/brand/aeris-lockup.png?release=20261212-aeris-share39",
  "/icon-192.png?release=20261212-aeris-share39",
  "/icon-512.png?release=20261212-aeris-share39",
  "/js/finance/app.js?release=20261212-aeris-share39",
  "/js/finance/candidates.js?release=20261212-aeris-share39",
  "/js/finance/disclosure.js?release=20261212-aeris-share39",
  "/js/finance/notification-ledger.js?release=20261212-aeris-share39",
  "/js/transfer/app.js?release=20261212-aeris-share39",
  "/js/transfer/updates.js?release=20261212-aeris-share39",
  "/js/language/achievements.js?release=20261212-aeris-share39",
  "/js/language/history.js?release=20261212-aeris-share39",
  "/js/language/pdf.js?release=20261212-aeris-share39",
  "/js/language/mastery.js?release=20261212-aeris-share39",
  "/js/language/mastery-state.js?release=20261212-aeris-share39",
  "/js/language/mastery-journal.js?release=20261212-aeris-share39",
  "/js/language/quiz.js?release=20261212-aeris-share39",
  "/js/language/speech.js?release=20261212-aeris-share39",
  "/js/language/speech-rate.js?release=20261212-aeris-share39",
  "/js/language/sync-adapter.js?release=20261212-aeris-share39",
  "/js/language/wrong-book.js?release=20261212-aeris-share39",
  "/js/membership/account.js?release=20261212-aeris-share39",
  "/js/membership/plans.js?release=20261212-aeris-share39",
  "/js/membership/recharge.js?release=20261212-aeris-share39",
  "/js/admin/formatters.js?release=20261212-aeris-share39",
  "/tools.js?release=20261212-aeris-share39",
  "/js/tools/catalog.js?release=20261212-aeris-share39",
  "/js/tools/file.js?release=20261212-aeris-share39",
  "/js/tools/image.js?release=20261212-aeris-share39",
  "/js/tools/random.js?release=20261212-aeris-share39",
  "/js/tools/runner.js?release=20261212-aeris-share39",
  "/js/tools/temporary.js?release=20261212-aeris-share39",
  "/js/tools/text.js?release=20261212-aeris-share39",
  "/workflows.js?release=20261212-aeris-share39",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261212-aeris-share39",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261212-aeris-share39", "/js/core/feature-console.js?release=20261212-aeris-share39");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261212-aeris-share39");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261212-aeris-share39");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261212-aeris-share39", "/js/core/home-widget-data.js?release=20261212-aeris-share39");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261212-aeris-share39");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261212-aeris-share39", "/js/core/parked-rows.js?release=20261212-aeris-share39", "/js/core/dashboard.js?release=20261212-aeris-share39", "/js/finance/format.js?release=20261212-aeris-share39", "/js/tools/digest-worker.js?release=20261212-aeris-share39");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261212-aeris-share39",
  "/js/language/wrong-review-sync.js?release=20261212-aeris-share39",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261212-aeris-share39"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261212-aeris-share39", "/js/account/policy-page.js?release=20261212-aeris-share39", "/js/account/policy-version.js?release=20261212-aeris-share39", "/js/account/password-policy.js?release=20261212-aeris-share39", "/js/account/password-fields.js?release=20261212-aeris-share39"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261212-aeris-share39", "/js/core/home-floating.js?release=20261212-aeris-share39"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261212-aeris-share39",
  "/js/tools/room-client.js?release=20261212-aeris-share39",
  "/js/tools/room-crypto.js?release=20261212-aeris-share39",
  "/js/tools/openpgp-6.3.3.js?release=20261212-aeris-share39",
  "/js/tools/room.js?release=20261212-aeris-share39",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261212-aeris-share39",
  "/js/language/study-planner-view.js?release=20261212-aeris-share39",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261212-aeris-share39",
  "/share-entry.js?release=20261212-aeris-share39",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "eab4eb279ee5854daeb641479396ab83096f5128ea8eeac2e2e635767b62ac93",
  "/index.html": "eab4eb279ee5854daeb641479396ab83096f5128ea8eeac2e2e635767b62ac93",
  "/styles.css?release=20261212-aeris-share39": "2ff3d395eb27b4f61c1265008e234cea214d9747da637a42454ba7114d9f4910",
  "/product-ui.css?release=20261212-aeris-share39": "3b33cb722ff38e457176173c814263229ec6b9df34da0be4c1f7d633680a1814",
  "/design-system.css?release=20261212-aeris-share39": "1cdb62d8d4601c591713d04ebe9912fbbe0f4a1a975201f505dee007538b6142",
  "/public-experience.css?release=20261212-aeris-share39": "a0bfc98baba802433cba4c8439a056ab08b1273fbe32139f8341b05af2615b12",
  "/workspace-experience.css?release=20261212-aeris-share39": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261212-aeris-share39": "474c6cfbd150f23f6f63b50fcb8e27b177d6df0c0fbf6a2c12658bdd48686e37",
  "/changelog.js?release=20261212-aeris-share39": "af28915ff271af53bd83fab45d9ff4069328fbdb0c7398a02dd532debcd84acd",
  "/learning-sync.js?release=20261212-aeris-share39": "bfb8f0fb10e2d390f53eb6a092e7b7edd90081f2416fb52c0a5c8addcca4be24",
  "/app.js?release=20261212-aeris-share39": "38f410e05c7035257f248ad452a2c7727a6c2ebeb9fcb454d736564d9e6f0758",
  "/js/core/api.js?release=20261212-aeris-share39": "d03658e33197c12f3a89b0256b1527a5df47feafecf5398a5976dfc27e57e321",
  "/js/core/changelog.js?release=20261212-aeris-share39": "0deccd05eb440a9deb707f88a5b026851c4c644e4d7e78500a1c9a2e86cec1a2",
  "/js/core/capabilities.js?release=20261212-aeris-share39": "01a07b545f76a18aa05b1c98589b093f0c4a30597d4acd5a7efc5c9ec1ef2b56",
  "/js/core/config.js?release=20261212-aeris-share39": "16f500ea5f09352a7ca606acfa1a45b1e796c6e299b020e5b5b947086d7447bc",
  "/js/core/router.js?release=20261212-aeris-share39": "f4c1e36bb1b2d55df597553491ea718f64b03e86babda3d0f442624dda11ca3d",
  "/js/core/session.js?release=20261212-aeris-share39": "fe2720dea145ed394f0b75a3ca96bf7bc933d298c258a924fa4370869aece86a",
  "/js/core/storage.js?release=20261212-aeris-share39": "08879c537e0308645e03264fae81fc842995e8fb0198d4c40529475d5dc0e1ba",
  "/js/core/ui.js?release=20261212-aeris-share39": "ef0fc043a4d87fb54d5a2761baa24634174660d01c4858e6b2fffa6d7c8c18ba",
  "/js/core/design-system.js?release=20261212-aeris-share39": "a6406a195992cbf807fa0ebc283beddabc8406557722fa79784f9483da996855",
  "/js/core/public-ui-policy.js?release=20261212-aeris-share39": "0ba84e2ad06a282b2805d8eb5886c6fb2779439adb95a2a4d79ea4027898f823",
  "/js/core/download.js?release=20261212-aeris-share39": "74f6e124985edae142f0d636f07e25711e74ad2bd738a449ec5f20f82882c0fe",
  "/js/core/perf.js?release=20261212-aeris-share39": "add801f4828b3de5510cab3aa278b388ebbfe63ab940afeeb7de0954b4d58779",
  "/js/core/motion.js?release=20261212-aeris-share39": "177ab5356475693f918fcad7427247a07ab0d5929d896f90f9ab93df92dbec1b",
  "/js/core/keyed-list.js?release=20261212-aeris-share39": "a73e0e035cb1c1f2460353108ec5f3cd0ed29c89c0bf63d84da5e488799812b4",
  "/js/core/public-experience.js?release=20261212-aeris-share39": "4477896fd184147c189f11c41c311971258bf2d4b30584fc605dacc69e9d45ea",
  "/js/finance/app.js?release=20261212-aeris-share39": "55f1da41cf31a33a5781d268635f267b7d32cb8484da23cb4c54c228f485d5b8",
  "/js/finance/candidates.js?release=20261212-aeris-share39": "1c67c767a31a1b6d6391f0d05f69fdb668a3ce7ab7419ffde80cf20284a39597",
  "/js/finance/disclosure.js?release=20261212-aeris-share39": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261212-aeris-share39": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261212-aeris-share39": "4118081a55169fca07c17bc2535562515156c63c168e4887489ab1efec6f200d",
  "/js/transfer/updates.js?release=20261212-aeris-share39": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261212-aeris-share39": "680bcd7b645cba155b928a906e5642bcb4f97e3cc6d1acc92eff8f4910a53e53",
  "/js/language/history.js?release=20261212-aeris-share39": "b940a54da0ebaf3f7c0a85db91cb25a499e721b089c45fc3c044667bc4ee10fe",
  "/js/language/pdf.js?release=20261212-aeris-share39": "59662916aade5334b395563d903780e757d714c36bc6dd0a48a3bb24fb5a17eb",
  "/js/language/mastery.js?release=20261212-aeris-share39": "5d0b1e3be0856206b7f7eae8cd357ba0911c8e706e4a70376fcff63470770275",
  "/js/language/mastery-state.js?release=20261212-aeris-share39": "94dc4e4c9253a9d0fa8aed57ec81b3029926dd8642eec7b3edbbc5808edca478",
  "/js/language/mastery-journal.js?release=20261212-aeris-share39": "39b1ef8d5baad68053e808fe4d5756eb1abf40ace3676264fe3f3b0fe42cb8f1",
  "/js/language/quiz.js?release=20261212-aeris-share39": "cd4546dc7e48876bac503c49e259267bde99b79ab0cf5565cb917c1ed031e3b0",
  "/js/language/speech.js?release=20261212-aeris-share39": "a6c7ab6b03d7e8499abef932670e18e013f0e65cb1a4cf6192e67fe50541bf6c",
  "/js/language/speech-rate.js?release=20261212-aeris-share39": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261212-aeris-share39": "026c7ae6542600cb72b2b8db5b80e7f2c5499a8ab243ed821b212e95599f1780",
  "/js/language/wrong-book.js?release=20261212-aeris-share39": "1a6e66667a70a77d49259a62580f941a3feff1e1265e477aeeb84e7b6618a8c9",
  "/js/membership/account.js?release=20261212-aeris-share39": "1de5cf231066ad8f8b34607656357699f1ee30b53f7f81e697dc84547b2d3d8c",
  "/js/membership/plans.js?release=20261212-aeris-share39": "3636e0bb273f9fb0443c97d0cac48d04d96d1252140cd174cf7661b6e2a5337a",
  "/js/membership/recharge.js?release=20261212-aeris-share39": "b2e04cb1a4fdd788f3f5157a5924479389bb93ce4d382c05d525052448508c57",
  "/js/admin/formatters.js?release=20261212-aeris-share39": "a9f836b1649a721af2df7d8d9100e10ebfc3cd5563d8de967db8178eca4f5ca9",
  "/tools.js?release=20261212-aeris-share39": "8622a5c71265099d4042bf513ce2363c8f71ca5d692bea070443dc4876c8e647",
  "/js/tools/catalog.js?release=20261212-aeris-share39": "7e25892a12662e167c89cc44e951739fcb69ae982813d335d106522caeef6381",
  "/js/tools/file.js?release=20261212-aeris-share39": "56dfde438a4f858a65896baccbdde4849c21a9d52de7a68a1a77da471646b2ae",
  "/js/tools/image.js?release=20261212-aeris-share39": "8701784779c1b62427bcf713e35f8fd34ddbfa05cd7bee206e091aea3c843659",
  "/js/tools/random.js?release=20261212-aeris-share39": "5e3ab30d9a0d1bcf84879f8518b40304f960da5a20c7352ebac27a74cb5e1439",
  "/js/tools/runner.js?release=20261212-aeris-share39": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261212-aeris-share39": "00d807346ed025da0618c1da40c1973b613782660d888c6c12286a48ea310fa2",
  "/js/tools/text.js?release=20261212-aeris-share39": "bee7fc163c08d78cd24d81395c265eab02b96e056f6c62e52575e65e4efcd997",
  "/workflows.js?release=20261212-aeris-share39": "58e929f75507ab76dbcaa941f6341d1ab176949943cbd92936f5cde9f421c905",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261212-aeris-share39": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261212-aeris-share39": "47c505878f28f32061df00c31b4c516d9215c2021e1c3d53e6f76c28e5147b32",
  "/js/core/feature-console.js?release=20261212-aeris-share39": "3ca0400ff6bb2a5e5e141227d851b59af7809550735ccbf64608a3a8a54b4076",
  "/js/core/startup.js?release=20261212-aeris-share39": "3b3fe2af83847cc6eb6357f29e5fa613b27936eca9c68d4630c4fcb99ceceb42",
  "/js/core/home-widget-layout.js?release=20261212-aeris-share39": "63839fac62806858e25a1457666379836701d513f33a5600f2dd11bb0ccb3eaf",
  "/js/core/home-widgets.js?release=20261212-aeris-share39": "a533d08dfbe8897258e62ddd652614816d6c70422a6f7bbf9258c6544e7869cb",
  "/js/core/home-widget-data.js?release=20261212-aeris-share39": "26d7dec47ff09fb418da86bcc97498fc9c0ace9ab03905fcd24687be1886707a",
  "/js/transfer/upload-part.js?release=20261212-aeris-share39": "82fd99b7b2afa44d2d6f768dae44eb0c445e87583789d49ab12322c4b137b7a4",
  "/js/core/lazy-controller.js?release=20261212-aeris-share39": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261212-aeris-share39": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261212-aeris-share39": "76e839b6721d31ed1876021e073a10831049068ec55f6fc97255a6ef077e8af4",
  "/js/finance/format.js?release=20261212-aeris-share39": "c34e148c1a69d1803e41d83203729a5345e784827d2010623bc0d890d39467ce",
  "/js/tools/digest-worker.js?release=20261212-aeris-share39": "0cd206fc4fffefd2c61a4ceee735918ab2417a2930074286436a11ec603e5f44",
  "/js/language/wrong-review.js?release=20261212-aeris-share39": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261212-aeris-share39": "403e3066b7b52dea97772be4f7e089b55a10bfc188101037aae8da050e84da11",
  "/js/finance/money.js?release=20261212-aeris-share39": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261212-aeris-share39": "5bdd158ae23243c29f9f0c7872bfab3057ac4a02c6f7b18fb12f5082192835aa",
  "/js/account/policy-page.js?release=20261212-aeris-share39": "7d54511a956995afc6065f27ccac275dfb6657b3040f51d51ea4d8b8334562da",
  "/js/account/policy-version.js?release=20261212-aeris-share39": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261212-aeris-share39": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261212-aeris-share39": "762a3d7feee10654d71022a7cfc5ab530507c2ae88590ec76b3ee369356215ee",
  "/js/core/home-preferences.js?release=20261212-aeris-share39": "5aabbd32e7c26d052b934500d0d1c2155b515687a42ca7a676179443d51251a8",
  "/js/core/home-floating.js?release=20261212-aeris-share39": "f8ffb1d39e4bfde82dc61288c8bef69fca0a5f37fc8a902db49c8d39d65f0342",
  "/js/tools/room-store.js?release=20261212-aeris-share39": "f22031adcba10236d8ce17b1d2686736385709f2d062e62bb135a4ed7f7b5c4a",
  "/js/tools/room-client.js?release=20261212-aeris-share39": "1c35215ce1ea2e5dd256729c05f35c417bd277e5a349058b82a96a16bf27bcb4",
  "/js/tools/room-crypto.js?release=20261212-aeris-share39": "b02378b03def5e9008344bcf65263711d22a1583cf2444216c71ea70d2644c57",
  "/js/tools/openpgp-6.3.3.js?release=20261212-aeris-share39": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261212-aeris-share39": "f21a99a6ddac850f66d57b57dc1c742753cc3d13c149f03d5b9ec7a5190f79ce",
  "/js/language/study-plan.js?release=20261212-aeris-share39": "52bd8771f8008ef036ca9655af1c585f66812e57b1ef2fed5aec6826ac0338a7",
  "/js/language/study-planner-view.js?release=20261212-aeris-share39": "a5d94bad65c2f5400256bd2d8d6fe2223e2d103259cc059f9dfd65ffe0ebebb6",
  "/js/tools/share-viewer.js?release=20261212-aeris-share39": "66511400dba9ebc6869b12a5ce7391de0fc1ae39d2184849c0d4b43548e0a335",
  "/share-entry.js?release=20261212-aeris-share39": "7f55e1eb0fb6a9c10a15eac85678d29d181dc20ba364df2c73ebc4044baf1d6f"
});
const PUBLICATION_HASH = "159d9031acb8738d4b3cd06a313aa7e6f7218ed7bbfdeb6404fbe71b681affee";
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
