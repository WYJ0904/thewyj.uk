const CACHE = "wyj-shell-20261212-aeris-launcher-plus-es-modules";
const RELEASE = "20261212-aeris-launcher-plus";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261212-aeris-launcher-plus",
  "/product-ui.css?release=20261212-aeris-launcher-plus",
  "/design-system.css?release=20261212-aeris-launcher-plus",
  "/public-experience.css?release=20261212-aeris-launcher-plus",
  "/workspace-experience.css?release=20261212-aeris-launcher-plus",
  "/spatial-experience.css?release=20261212-aeris-launcher-plus",
  "/changelog.js?release=20261212-aeris-launcher-plus",
  "/learning-sync.js?release=20261212-aeris-launcher-plus",
  "/app.js?release=20261212-aeris-launcher-plus",
  "/js/core/api.js?release=20261212-aeris-launcher-plus",
  "/js/core/changelog.js?release=20261212-aeris-launcher-plus",
  "/js/core/capabilities.js?release=20261212-aeris-launcher-plus",
  "/js/core/config.js?release=20261212-aeris-launcher-plus",
  "/js/core/router.js?release=20261212-aeris-launcher-plus",
  "/js/core/session.js?release=20261212-aeris-launcher-plus",
  "/js/core/storage.js?release=20261212-aeris-launcher-plus",
  "/js/core/ui.js?release=20261212-aeris-launcher-plus",
  "/js/core/design-system.js?release=20261212-aeris-launcher-plus",
  "/js/core/public-ui-policy.js?release=20261212-aeris-launcher-plus",
  "/js/core/download.js?release=20261212-aeris-launcher-plus",
  "/js/core/perf.js?release=20261212-aeris-launcher-plus",
  "/js/core/motion.js?release=20261212-aeris-launcher-plus",
  "/js/core/keyed-list.js?release=20261212-aeris-launcher-plus",
  "/js/core/public-experience.js?release=20261212-aeris-launcher-plus",
  "/favicon.ico?release=20261212-aeris-launcher-plus",
  "/assets/brand/favicon-32.png?release=20261212-aeris-launcher-plus",
  "/assets/brand/apple-touch-icon.png?release=20261212-aeris-launcher-plus",
  "/assets/brand/aeris-maskable-512.png?release=20261212-aeris-launcher-plus",
  "/assets/brand/aeris-lockup.png?release=20261212-aeris-launcher-plus",
  "/icon-192.png?release=20261212-aeris-launcher-plus",
  "/icon-512.png?release=20261212-aeris-launcher-plus",
  "/js/finance/app.js?release=20261212-aeris-launcher-plus",
  "/js/finance/candidates.js?release=20261212-aeris-launcher-plus",
  "/js/finance/disclosure.js?release=20261212-aeris-launcher-plus",
  "/js/finance/notification-ledger.js?release=20261212-aeris-launcher-plus",
  "/js/transfer/app.js?release=20261212-aeris-launcher-plus",
  "/js/transfer/updates.js?release=20261212-aeris-launcher-plus",
  "/js/language/achievements.js?release=20261212-aeris-launcher-plus",
  "/js/language/history.js?release=20261212-aeris-launcher-plus",
  "/js/language/pdf.js?release=20261212-aeris-launcher-plus",
  "/js/language/mastery.js?release=20261212-aeris-launcher-plus",
  "/js/language/mastery-state.js?release=20261212-aeris-launcher-plus",
  "/js/language/mastery-journal.js?release=20261212-aeris-launcher-plus",
  "/js/language/quiz.js?release=20261212-aeris-launcher-plus",
  "/js/language/speech.js?release=20261212-aeris-launcher-plus",
  "/js/language/speech-rate.js?release=20261212-aeris-launcher-plus",
  "/js/language/sync-adapter.js?release=20261212-aeris-launcher-plus",
  "/js/language/wrong-book.js?release=20261212-aeris-launcher-plus",
  "/js/membership/account.js?release=20261212-aeris-launcher-plus",
  "/js/membership/plans.js?release=20261212-aeris-launcher-plus",
  "/js/membership/recharge.js?release=20261212-aeris-launcher-plus",
  "/js/admin/formatters.js?release=20261212-aeris-launcher-plus",
  "/tools.js?release=20261212-aeris-launcher-plus",
  "/js/tools/catalog.js?release=20261212-aeris-launcher-plus",
  "/js/tools/file.js?release=20261212-aeris-launcher-plus",
  "/js/tools/image.js?release=20261212-aeris-launcher-plus",
  "/js/tools/random.js?release=20261212-aeris-launcher-plus",
  "/js/tools/runner.js?release=20261212-aeris-launcher-plus",
  "/js/tools/temporary.js?release=20261212-aeris-launcher-plus",
  "/js/tools/text.js?release=20261212-aeris-launcher-plus",
  "/workflows.js?release=20261212-aeris-launcher-plus",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261212-aeris-launcher-plus",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261212-aeris-launcher-plus", "/js/core/feature-console.js?release=20261212-aeris-launcher-plus");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261212-aeris-launcher-plus");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261212-aeris-launcher-plus");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261212-aeris-launcher-plus", "/js/core/home-widget-data.js?release=20261212-aeris-launcher-plus");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261212-aeris-launcher-plus");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261212-aeris-launcher-plus", "/js/core/parked-rows.js?release=20261212-aeris-launcher-plus", "/js/core/dashboard.js?release=20261212-aeris-launcher-plus", "/js/finance/format.js?release=20261212-aeris-launcher-plus", "/js/tools/digest-worker.js?release=20261212-aeris-launcher-plus");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261212-aeris-launcher-plus",
  "/js/language/wrong-review-sync.js?release=20261212-aeris-launcher-plus",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261212-aeris-launcher-plus"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261212-aeris-launcher-plus", "/js/account/policy-page.js?release=20261212-aeris-launcher-plus", "/js/account/policy-version.js?release=20261212-aeris-launcher-plus", "/js/account/password-policy.js?release=20261212-aeris-launcher-plus", "/js/account/password-fields.js?release=20261212-aeris-launcher-plus"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261212-aeris-launcher-plus", "/js/core/home-floating.js?release=20261212-aeris-launcher-plus"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261212-aeris-launcher-plus",
  "/js/tools/room-client.js?release=20261212-aeris-launcher-plus",
  "/js/tools/room-crypto.js?release=20261212-aeris-launcher-plus",
  "/js/tools/openpgp-6.3.3.js?release=20261212-aeris-launcher-plus",
  "/js/tools/room.js?release=20261212-aeris-launcher-plus",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261212-aeris-launcher-plus",
  "/js/language/study-planner-view.js?release=20261212-aeris-launcher-plus",
];

const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "c3ef8d603ffef6b72812d9ad32ae2f860ba8f5facac19436ce1d4b27661e4015",
  "/index.html": "c3ef8d603ffef6b72812d9ad32ae2f860ba8f5facac19436ce1d4b27661e4015",
  "/styles.css?release=20261212-aeris-launcher-plus": "2ff3d395eb27b4f61c1265008e234cea214d9747da637a42454ba7114d9f4910",
  "/product-ui.css?release=20261212-aeris-launcher-plus": "18e499448d1947d31b2e4169637ce02f77f0d3a80fbfc8216959acd3fb10fa37",
  "/design-system.css?release=20261212-aeris-launcher-plus": "c4758650a5c448e5b0ec798a480f2ebb3f49e0e7f4c82fb8728c60d71ec5b376",
  "/public-experience.css?release=20261212-aeris-launcher-plus": "77e006b87f0895419687964c8123f8659fdeee98daabf05f13a72ed01d83e06d",
  "/workspace-experience.css?release=20261212-aeris-launcher-plus": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261212-aeris-launcher-plus": "f150f784160bb6adae3893570230d639bd729b25fdb21c85b0472034f572386f",
  "/changelog.js?release=20261212-aeris-launcher-plus": "f495481762c95c288d1f3ceebfcce9d6bd6d2687f8aa33721baaec5a98d4c9c4",
  "/learning-sync.js?release=20261212-aeris-launcher-plus": "bfb8f0fb10e2d390f53eb6a092e7b7edd90081f2416fb52c0a5c8addcca4be24",
  "/app.js?release=20261212-aeris-launcher-plus": "d4927a05b591a10dcce5bcd4ba4012568306a793bf9049ae16d59ea3d4f9e1f6",
  "/js/core/api.js?release=20261212-aeris-launcher-plus": "fbfcc99e3305b30100d1a74578d24db6c5fc6d4f5cc86f054fed820485dc1767",
  "/js/core/changelog.js?release=20261212-aeris-launcher-plus": "320ee200be244aa073fc26db1f88251ef2fdbeb63c47528cc20301b58e9b4d94",
  "/js/core/capabilities.js?release=20261212-aeris-launcher-plus": "01a07b545f76a18aa05b1c98589b093f0c4a30597d4acd5a7efc5c9ec1ef2b56",
  "/js/core/config.js?release=20261212-aeris-launcher-plus": "c6acd49f533f45344086c657e3d1f349572e0922906c21d8bb877dcb0130cdf4",
  "/js/core/router.js?release=20261212-aeris-launcher-plus": "f4c1e36bb1b2d55df597553491ea718f64b03e86babda3d0f442624dda11ca3d",
  "/js/core/session.js?release=20261212-aeris-launcher-plus": "c386e36723b649930ffac040e1648ba4e63cf06d2b3bd5f5a64efbaacb1c878c",
  "/js/core/storage.js?release=20261212-aeris-launcher-plus": "08879c537e0308645e03264fae81fc842995e8fb0198d4c40529475d5dc0e1ba",
  "/js/core/ui.js?release=20261212-aeris-launcher-plus": "c1274ccdb4f36b5f8f22f1dd4c127179ba7a0c3056214cdc8eb4b9b5a95c4726",
  "/js/core/design-system.js?release=20261212-aeris-launcher-plus": "4a0a00ef10d100e26cb93a3768589e72c0b78e1996df991a69cf0feb6f0ab7c8",
  "/js/core/public-ui-policy.js?release=20261212-aeris-launcher-plus": "0ba84e2ad06a282b2805d8eb5886c6fb2779439adb95a2a4d79ea4027898f823",
  "/js/core/download.js?release=20261212-aeris-launcher-plus": "025de50a1c6aeab44b5494d21fc037eebaaf405eae769f64a1a2e9e826434359",
  "/js/core/perf.js?release=20261212-aeris-launcher-plus": "add801f4828b3de5510cab3aa278b388ebbfe63ab940afeeb7de0954b4d58779",
  "/js/core/motion.js?release=20261212-aeris-launcher-plus": "177ab5356475693f918fcad7427247a07ab0d5929d896f90f9ab93df92dbec1b",
  "/js/core/keyed-list.js?release=20261212-aeris-launcher-plus": "fd5721805ac95cbc1f64245ca19e71959256edb255102f583aadd47d53b6deca",
  "/js/core/public-experience.js?release=20261212-aeris-launcher-plus": "37025ccd8f31593eaba5eebf1ed88f01584372f66823d4fc9a932eddc02a0e4f",
  "/js/finance/app.js?release=20261212-aeris-launcher-plus": "a79f0842c67b2465dbeb7f2feb0086adb7d259f549caada126c0ff7d4edf1873",
  "/js/finance/candidates.js?release=20261212-aeris-launcher-plus": "70725c9ea0ace1932be9f3cf8dae93f72ff565bce3d06accb12f48abbd575d8b",
  "/js/finance/disclosure.js?release=20261212-aeris-launcher-plus": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261212-aeris-launcher-plus": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261212-aeris-launcher-plus": "aea939637d1901a0f3b610d9bd43d789576294977a610083985d0425f8fd2577",
  "/js/transfer/updates.js?release=20261212-aeris-launcher-plus": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261212-aeris-launcher-plus": "142c62f0df6707abd7e375a106efd358cdbf544943975315864001fb897bfdba",
  "/js/language/history.js?release=20261212-aeris-launcher-plus": "d89a5a9826f97b4f5efebd002dd85bf1784b7abd2ec002a8c63a88ba78b868e5",
  "/js/language/pdf.js?release=20261212-aeris-launcher-plus": "59662916aade5334b395563d903780e757d714c36bc6dd0a48a3bb24fb5a17eb",
  "/js/language/mastery.js?release=20261212-aeris-launcher-plus": "80d4e05e9d7d883cd75848c311c13a8e2215456738cdd2450434c366f7f6b3f3",
  "/js/language/mastery-state.js?release=20261212-aeris-launcher-plus": "94dc4e4c9253a9d0fa8aed57ec81b3029926dd8642eec7b3edbbc5808edca478",
  "/js/language/mastery-journal.js?release=20261212-aeris-launcher-plus": "6e362bd93183741296ae07f911c3f8509c74639458c387e10eea3e6081f182b2",
  "/js/language/quiz.js?release=20261212-aeris-launcher-plus": "cd4546dc7e48876bac503c49e259267bde99b79ab0cf5565cb917c1ed031e3b0",
  "/js/language/speech.js?release=20261212-aeris-launcher-plus": "a6c7ab6b03d7e8499abef932670e18e013f0e65cb1a4cf6192e67fe50541bf6c",
  "/js/language/speech-rate.js?release=20261212-aeris-launcher-plus": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261212-aeris-launcher-plus": "5a9838db3354331a34ec15663b457133d81c9fd54846974f250657a98a7beb75",
  "/js/language/wrong-book.js?release=20261212-aeris-launcher-plus": "44718e7c65a9ace7ab00a2ea735e0555831b273101cec36c5afcfdf05e9a6d7e",
  "/js/membership/account.js?release=20261212-aeris-launcher-plus": "1de5cf231066ad8f8b34607656357699f1ee30b53f7f81e697dc84547b2d3d8c",
  "/js/membership/plans.js?release=20261212-aeris-launcher-plus": "3636e0bb273f9fb0443c97d0cac48d04d96d1252140cd174cf7661b6e2a5337a",
  "/js/membership/recharge.js?release=20261212-aeris-launcher-plus": "b2e04cb1a4fdd788f3f5157a5924479389bb93ce4d382c05d525052448508c57",
  "/js/admin/formatters.js?release=20261212-aeris-launcher-plus": "a9f836b1649a721af2df7d8d9100e10ebfc3cd5563d8de967db8178eca4f5ca9",
  "/tools.js?release=20261212-aeris-launcher-plus": "0838de05398d7e61a430b45fff35fd182ca7b0a32b19abe13421ade6d3cb0675",
  "/js/tools/catalog.js?release=20261212-aeris-launcher-plus": "7e25892a12662e167c89cc44e951739fcb69ae982813d335d106522caeef6381",
  "/js/tools/file.js?release=20261212-aeris-launcher-plus": "7e4f21d24b7b269db2197e1d91661b626ab8ee054c2513e923d5f5b5131aed1c",
  "/js/tools/image.js?release=20261212-aeris-launcher-plus": "e7d6961de5c9af22c5dfabb12a02f45d009c5e3bd6d2ddf141cf22b4927c339a",
  "/js/tools/random.js?release=20261212-aeris-launcher-plus": "5e3ab30d9a0d1bcf84879f8518b40304f960da5a20c7352ebac27a74cb5e1439",
  "/js/tools/runner.js?release=20261212-aeris-launcher-plus": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261212-aeris-launcher-plus": "00d807346ed025da0618c1da40c1973b613782660d888c6c12286a48ea310fa2",
  "/js/tools/text.js?release=20261212-aeris-launcher-plus": "4dc8424a34668f00fb90af0ea2235651f9982a8c15b1f0fe8841bfd9c1cd5de7",
  "/workflows.js?release=20261212-aeris-launcher-plus": "58e929f75507ab76dbcaa941f6341d1ab176949943cbd92936f5cde9f421c905",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261212-aeris-launcher-plus": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261212-aeris-launcher-plus": "8dd4cf990c88ad93ba16b1d08f8025e63d1dd0949905f8a27bf2ad89c693b88d",
  "/js/core/feature-console.js?release=20261212-aeris-launcher-plus": "ec0e2ef8dfc675b6549191f05e6170eec1d171ab08266200c6534d0315f36556",
  "/js/core/startup.js?release=20261212-aeris-launcher-plus": "3b3fe2af83847cc6eb6357f29e5fa613b27936eca9c68d4630c4fcb99ceceb42",
  "/js/core/home-widget-layout.js?release=20261212-aeris-launcher-plus": "63839fac62806858e25a1457666379836701d513f33a5600f2dd11bb0ccb3eaf",
  "/js/core/home-widgets.js?release=20261212-aeris-launcher-plus": "584ea49e16d9dcf57f1f26ee9ff684c6887111e26af299639fc8a717d8f9dd19",
  "/js/core/home-widget-data.js?release=20261212-aeris-launcher-plus": "26d7dec47ff09fb418da86bcc97498fc9c0ace9ab03905fcd24687be1886707a",
  "/js/transfer/upload-part.js?release=20261212-aeris-launcher-plus": "82fd99b7b2afa44d2d6f768dae44eb0c445e87583789d49ab12322c4b137b7a4",
  "/js/core/lazy-controller.js?release=20261212-aeris-launcher-plus": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261212-aeris-launcher-plus": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261212-aeris-launcher-plus": "f77f4e0839912c7c630c90cf335968989e6e00e24f6eb539d6b7a87553dc3335",
  "/js/finance/format.js?release=20261212-aeris-launcher-plus": "b378e3dc37b352f48105578b6c003ed9a6bd8478bfb6666d3e4e6b13c950f949",
  "/js/tools/digest-worker.js?release=20261212-aeris-launcher-plus": "4b7cf858a7c9c8b2b0649341d92a4328cc41ba72270f06838b1ea28b54a73303",
  "/js/language/wrong-review.js?release=20261212-aeris-launcher-plus": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261212-aeris-launcher-plus": "ab615502822c3957f54878011f9e0061cd9ea85dd2f07353eb83a1e11b1e6b7c",
  "/js/finance/money.js?release=20261212-aeris-launcher-plus": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261212-aeris-launcher-plus": "dff33bc52323ade1c779d5c1d86af1e188f0b1ebb4f5507fd3048ae036b5347e",
  "/js/account/policy-page.js?release=20261212-aeris-launcher-plus": "7d54511a956995afc6065f27ccac275dfb6657b3040f51d51ea4d8b8334562da",
  "/js/account/policy-version.js?release=20261212-aeris-launcher-plus": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261212-aeris-launcher-plus": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261212-aeris-launcher-plus": "7b30bc90aa8414cfb985fa2b403b571f1bfae5b866a21373ddf1471391fa78b9",
  "/js/core/home-preferences.js?release=20261212-aeris-launcher-plus": "bdb9d004d23c80f59b07f4ca4243087c2709168b247ad83e41fae0cc883ed059",
  "/js/core/home-floating.js?release=20261212-aeris-launcher-plus": "63eb1ba7b97135ac59879480d1244ebf43347963d0357025f31813830798e957",
  "/js/tools/room-store.js?release=20261212-aeris-launcher-plus": "f22031adcba10236d8ce17b1d2686736385709f2d062e62bb135a4ed7f7b5c4a",
  "/js/tools/room-client.js?release=20261212-aeris-launcher-plus": "46d904f520adf688f22716ca503318f7f7bb5d1713c951581426cbcbd0ca74ad",
  "/js/tools/room-crypto.js?release=20261212-aeris-launcher-plus": "cdf3c9ac28b9e7414abe0bc32927959fff6eadb031183410a0eb426e5f943f22",
  "/js/tools/openpgp-6.3.3.js?release=20261212-aeris-launcher-plus": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261212-aeris-launcher-plus": "6e44e5600163cee1e3a254b130037d663f3fcc0a6e2008a571fcee46fa607e6b",
  "/js/language/study-plan.js?release=20261212-aeris-launcher-plus": "52bd8771f8008ef036ca9655af1c585f66812e57b1ef2fed5aec6826ac0338a7",
  "/js/language/study-planner-view.js?release=20261212-aeris-launcher-plus": "cbd3c970e4b5cff024cfef1b442baea573b531acc508ce44c89d01f47b180f4e"
});
const PUBLICATION_HASH = "d8bd387e73d7e4c02efb3ab834e62e12079fd0d264bd9989b628642639e30647";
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
