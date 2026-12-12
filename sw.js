const CACHE = "wyj-shell-20261212-aeris-pk41-es-modules";
const RELEASE = "20261212-aeris-pk41";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261212-aeris-pk41",
  "/product-ui.css?release=20261212-aeris-pk41",
  "/design-system.css?release=20261212-aeris-pk41",
  "/public-experience.css?release=20261212-aeris-pk41",
  "/workspace-experience.css?release=20261212-aeris-pk41",
  "/spatial-experience.css?release=20261212-aeris-pk41",
  "/changelog.js?release=20261212-aeris-pk41",
  "/learning-sync.js?release=20261212-aeris-pk41",
  "/app.js?release=20261212-aeris-pk41",
  "/js/core/api.js?release=20261212-aeris-pk41",
  "/js/core/changelog.js?release=20261212-aeris-pk41",
  "/js/core/capabilities.js?release=20261212-aeris-pk41",
  "/js/core/config.js?release=20261212-aeris-pk41",
  "/js/core/router.js?release=20261212-aeris-pk41",
  "/js/core/session.js?release=20261212-aeris-pk41",
  "/js/core/storage.js?release=20261212-aeris-pk41",
  "/js/core/ui.js?release=20261212-aeris-pk41",
  "/js/core/design-system.js?release=20261212-aeris-pk41",
  "/js/core/public-ui-policy.js?release=20261212-aeris-pk41",
  "/js/core/download.js?release=20261212-aeris-pk41",
  "/js/core/perf.js?release=20261212-aeris-pk41",
  "/js/core/motion.js?release=20261212-aeris-pk41",
  "/js/core/keyed-list.js?release=20261212-aeris-pk41",
  "/js/core/public-experience.js?release=20261212-aeris-pk41",
  "/favicon.ico?release=20261212-aeris-pk41",
  "/assets/brand/favicon-32.png?release=20261212-aeris-pk41",
  "/assets/brand/apple-touch-icon.png?release=20261212-aeris-pk41",
  "/assets/brand/aeris-maskable-512.png?release=20261212-aeris-pk41",
  "/assets/brand/aeris-lockup.png?release=20261212-aeris-pk41",
  "/icon-192.png?release=20261212-aeris-pk41",
  "/icon-512.png?release=20261212-aeris-pk41",
  "/js/finance/app.js?release=20261212-aeris-pk41",
  "/js/finance/candidates.js?release=20261212-aeris-pk41",
  "/js/finance/disclosure.js?release=20261212-aeris-pk41",
  "/js/finance/notification-ledger.js?release=20261212-aeris-pk41",
  "/js/transfer/app.js?release=20261212-aeris-pk41",
  "/js/transfer/updates.js?release=20261212-aeris-pk41",
  "/js/language/achievements.js?release=20261212-aeris-pk41",
  "/js/language/history.js?release=20261212-aeris-pk41",
  "/js/language/pdf.js?release=20261212-aeris-pk41",
  "/js/language/mastery.js?release=20261212-aeris-pk41",
  "/js/language/mastery-state.js?release=20261212-aeris-pk41",
  "/js/language/mastery-journal.js?release=20261212-aeris-pk41",
  "/js/language/quiz.js?release=20261212-aeris-pk41",
  "/js/language/speech.js?release=20261212-aeris-pk41",
  "/js/language/speech-rate.js?release=20261212-aeris-pk41",
  "/js/language/sync-adapter.js?release=20261212-aeris-pk41",
  "/js/language/wrong-book.js?release=20261212-aeris-pk41",
  "/js/membership/account.js?release=20261212-aeris-pk41",
  "/js/membership/plans.js?release=20261212-aeris-pk41",
  "/js/membership/recharge.js?release=20261212-aeris-pk41",
  "/js/admin/formatters.js?release=20261212-aeris-pk41",
  "/tools.js?release=20261212-aeris-pk41",
  "/js/tools/catalog.js?release=20261212-aeris-pk41",
  "/js/tools/file.js?release=20261212-aeris-pk41",
  "/js/tools/image.js?release=20261212-aeris-pk41",
  "/js/tools/random.js?release=20261212-aeris-pk41",
  "/js/tools/runner.js?release=20261212-aeris-pk41",
  "/js/tools/temporary.js?release=20261212-aeris-pk41",
  "/js/tools/text.js?release=20261212-aeris-pk41",
  "/workflows.js?release=20261212-aeris-pk41",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261212-aeris-pk41",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261212-aeris-pk41", "/js/core/feature-console.js?release=20261212-aeris-pk41");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261212-aeris-pk41");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261212-aeris-pk41");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261212-aeris-pk41", "/js/core/home-widget-data.js?release=20261212-aeris-pk41");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261212-aeris-pk41");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261212-aeris-pk41", "/js/core/parked-rows.js?release=20261212-aeris-pk41", "/js/core/dashboard.js?release=20261212-aeris-pk41", "/js/finance/format.js?release=20261212-aeris-pk41", "/js/tools/digest-worker.js?release=20261212-aeris-pk41");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261212-aeris-pk41",
  "/js/language/wrong-review-sync.js?release=20261212-aeris-pk41",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261212-aeris-pk41"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261212-aeris-pk41", "/js/account/policy-page.js?release=20261212-aeris-pk41", "/js/account/policy-version.js?release=20261212-aeris-pk41", "/js/account/password-policy.js?release=20261212-aeris-pk41", "/js/account/password-fields.js?release=20261212-aeris-pk41"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261212-aeris-pk41", "/js/core/home-floating.js?release=20261212-aeris-pk41"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261212-aeris-pk41",
  "/js/tools/room-client.js?release=20261212-aeris-pk41",
  "/js/tools/room-crypto.js?release=20261212-aeris-pk41",
  "/js/tools/openpgp-6.3.3.js?release=20261212-aeris-pk41",
  "/js/tools/room.js?release=20261212-aeris-pk41",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261212-aeris-pk41",
  "/js/language/study-planner-view.js?release=20261212-aeris-pk41",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261212-aeris-pk41",
  "/share-entry.js?release=20261212-aeris-pk41",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261212-aeris-pk41"];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "e494b90d8dfd8c214594a7d29c995f887559edf7de96ed334eadb20a44e833fd",
  "/index.html": "e494b90d8dfd8c214594a7d29c995f887559edf7de96ed334eadb20a44e833fd",
  "/styles.css?release=20261212-aeris-pk41": "27759429a0f7710ab372c9a00c2dc7a767e887f907761bf92dcf52d75150eab5",
  "/product-ui.css?release=20261212-aeris-pk41": "3b33cb722ff38e457176173c814263229ec6b9df34da0be4c1f7d633680a1814",
  "/design-system.css?release=20261212-aeris-pk41": "1cdb62d8d4601c591713d04ebe9912fbbe0f4a1a975201f505dee007538b6142",
  "/public-experience.css?release=20261212-aeris-pk41": "a0bfc98baba802433cba4c8439a056ab08b1273fbe32139f8341b05af2615b12",
  "/workspace-experience.css?release=20261212-aeris-pk41": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261212-aeris-pk41": "975712806cf6961145273bbb51e55e9d636f765ed659dad438e68f6be5033179",
  "/changelog.js?release=20261212-aeris-pk41": "47b74fa3b0514fc8e207935b5c7d0bc43357f17f86c1aedb6aee7057c9f1a0ef",
  "/learning-sync.js?release=20261212-aeris-pk41": "bfb8f0fb10e2d390f53eb6a092e7b7edd90081f2416fb52c0a5c8addcca4be24",
  "/app.js?release=20261212-aeris-pk41": "c22c2c9e523dd5e24169af14b57d844ffb5c97460e37cf33824fbf179da39b1e",
  "/js/core/api.js?release=20261212-aeris-pk41": "cb494c8818c0bfd79b9589256340061b803a033e98e1e83568cfbf91c44e6a17",
  "/js/core/changelog.js?release=20261212-aeris-pk41": "9ed24108e01e4a746224ba4a5cb9fc3186bff04f23ea94dabd51e81774ec7aff",
  "/js/core/capabilities.js?release=20261212-aeris-pk41": "01a07b545f76a18aa05b1c98589b093f0c4a30597d4acd5a7efc5c9ec1ef2b56",
  "/js/core/config.js?release=20261212-aeris-pk41": "e6992fe18a786588a771f81658c59150aab40d1be7e4cf66ea568680ad0da9e3",
  "/js/core/router.js?release=20261212-aeris-pk41": "f4c1e36bb1b2d55df597553491ea718f64b03e86babda3d0f442624dda11ca3d",
  "/js/core/session.js?release=20261212-aeris-pk41": "fc49557b5f306f92de29c48c5119d4933da24c4df0902bb6cfe5f50309605f83",
  "/js/core/storage.js?release=20261212-aeris-pk41": "08879c537e0308645e03264fae81fc842995e8fb0198d4c40529475d5dc0e1ba",
  "/js/core/ui.js?release=20261212-aeris-pk41": "de30b589a6e3fc0cdb813596dd9a8251a0940decc71ffce5a2edf0bc79e7542d",
  "/js/core/design-system.js?release=20261212-aeris-pk41": "a6406a195992cbf807fa0ebc283beddabc8406557722fa79784f9483da996855",
  "/js/core/public-ui-policy.js?release=20261212-aeris-pk41": "0ba84e2ad06a282b2805d8eb5886c6fb2779439adb95a2a4d79ea4027898f823",
  "/js/core/download.js?release=20261212-aeris-pk41": "74f6e124985edae142f0d636f07e25711e74ad2bd738a449ec5f20f82882c0fe",
  "/js/core/perf.js?release=20261212-aeris-pk41": "add801f4828b3de5510cab3aa278b388ebbfe63ab940afeeb7de0954b4d58779",
  "/js/core/motion.js?release=20261212-aeris-pk41": "177ab5356475693f918fcad7427247a07ab0d5929d896f90f9ab93df92dbec1b",
  "/js/core/keyed-list.js?release=20261212-aeris-pk41": "2283c3dd8089475eba28939ba84a1ca1c6730d72e72fbce18d057df78261586e",
  "/js/core/public-experience.js?release=20261212-aeris-pk41": "19c4f52402419bf27686c2e823ff7dfdf8f9bd41c55d8420e5c4ff21acf73cda",
  "/js/finance/app.js?release=20261212-aeris-pk41": "d7949867662472ae032bca0c11898eb3d04de41baf4e336f1bf6296fb85d1b81",
  "/js/finance/candidates.js?release=20261212-aeris-pk41": "be59ae4f4ceb8c2a85c168b2e2633d6ca21134bd06f1b9e10220c3efbfed3f80",
  "/js/finance/disclosure.js?release=20261212-aeris-pk41": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261212-aeris-pk41": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261212-aeris-pk41": "e89d75da1235256533a82219dacc349f5cb0c499325d6b6b7133a4c3a08c5b13",
  "/js/transfer/updates.js?release=20261212-aeris-pk41": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261212-aeris-pk41": "6479f82235b66b5aa5e3d54a445d8404329d5cf4b06f29bdeba3b506cac77f64",
  "/js/language/history.js?release=20261212-aeris-pk41": "a4d62f058c1c3751b9bc66f29e828e4ae7043b126c298ea2b337fbd5e58ff37e",
  "/js/language/pdf.js?release=20261212-aeris-pk41": "59662916aade5334b395563d903780e757d714c36bc6dd0a48a3bb24fb5a17eb",
  "/js/language/mastery.js?release=20261212-aeris-pk41": "da097404bf8c38627d2a1df015753cf5ced668f1764e9445d81bcfdd24924656",
  "/js/language/mastery-state.js?release=20261212-aeris-pk41": "94dc4e4c9253a9d0fa8aed57ec81b3029926dd8642eec7b3edbbc5808edca478",
  "/js/language/mastery-journal.js?release=20261212-aeris-pk41": "2d098dfce10be28b899ba0257d0fae6fb2ebada2a1bb9db2edaee4484ed4dd1d",
  "/js/language/quiz.js?release=20261212-aeris-pk41": "cd4546dc7e48876bac503c49e259267bde99b79ab0cf5565cb917c1ed031e3b0",
  "/js/language/speech.js?release=20261212-aeris-pk41": "a6c7ab6b03d7e8499abef932670e18e013f0e65cb1a4cf6192e67fe50541bf6c",
  "/js/language/speech-rate.js?release=20261212-aeris-pk41": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261212-aeris-pk41": "a9c09f6002950b5255c18f647c4cd85569801537ebf94e6967aeb56fef9b662f",
  "/js/language/wrong-book.js?release=20261212-aeris-pk41": "a421bc36fd1a04a19a36ac4a5c4d2ab355753fad32f5af75bcf720cd2a33ffaf",
  "/js/membership/account.js?release=20261212-aeris-pk41": "1de5cf231066ad8f8b34607656357699f1ee30b53f7f81e697dc84547b2d3d8c",
  "/js/membership/plans.js?release=20261212-aeris-pk41": "3636e0bb273f9fb0443c97d0cac48d04d96d1252140cd174cf7661b6e2a5337a",
  "/js/membership/recharge.js?release=20261212-aeris-pk41": "b2e04cb1a4fdd788f3f5157a5924479389bb93ce4d382c05d525052448508c57",
  "/js/admin/formatters.js?release=20261212-aeris-pk41": "a9f836b1649a721af2df7d8d9100e10ebfc3cd5563d8de967db8178eca4f5ca9",
  "/tools.js?release=20261212-aeris-pk41": "d35c8d0f7ec478f8149c08d6d1ea8589958892edac61fe60799867eca2f06705",
  "/js/tools/catalog.js?release=20261212-aeris-pk41": "7e25892a12662e167c89cc44e951739fcb69ae982813d335d106522caeef6381",
  "/js/tools/file.js?release=20261212-aeris-pk41": "2e23da002b42a220b47002775beb2bf4591375cad2bb3a5f21bd49e38e902e07",
  "/js/tools/image.js?release=20261212-aeris-pk41": "ca2d27313f6904d84ee995a5dbe473d804d69f8c6e3fb43989bd49172cb1c6c7",
  "/js/tools/random.js?release=20261212-aeris-pk41": "5e3ab30d9a0d1bcf84879f8518b40304f960da5a20c7352ebac27a74cb5e1439",
  "/js/tools/runner.js?release=20261212-aeris-pk41": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261212-aeris-pk41": "00d807346ed025da0618c1da40c1973b613782660d888c6c12286a48ea310fa2",
  "/js/tools/text.js?release=20261212-aeris-pk41": "df2c53006ae15b86d84b6bb932021338c7242e979bb68e5945614bc7da5ba965",
  "/workflows.js?release=20261212-aeris-pk41": "58e929f75507ab76dbcaa941f6341d1ab176949943cbd92936f5cde9f421c905",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261212-aeris-pk41": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261212-aeris-pk41": "f90f1ffa11c81cb59d84c7f46242667efffe3795e01c15a969b403ee38a64ff5",
  "/js/core/feature-console.js?release=20261212-aeris-pk41": "9d3340b9a5d0a7def6c13f694b7f728753175614fed15979a4b50693bbb344e7",
  "/js/core/startup.js?release=20261212-aeris-pk41": "3b3fe2af83847cc6eb6357f29e5fa613b27936eca9c68d4630c4fcb99ceceb42",
  "/js/core/home-widget-layout.js?release=20261212-aeris-pk41": "63839fac62806858e25a1457666379836701d513f33a5600f2dd11bb0ccb3eaf",
  "/js/core/home-widgets.js?release=20261212-aeris-pk41": "0e9f4c9ed6e96276e938bbe5155023db8cd9b3632c270c18cbe6b30d8a395583",
  "/js/core/home-widget-data.js?release=20261212-aeris-pk41": "26d7dec47ff09fb418da86bcc97498fc9c0ace9ab03905fcd24687be1886707a",
  "/js/transfer/upload-part.js?release=20261212-aeris-pk41": "82fd99b7b2afa44d2d6f768dae44eb0c445e87583789d49ab12322c4b137b7a4",
  "/js/core/lazy-controller.js?release=20261212-aeris-pk41": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261212-aeris-pk41": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261212-aeris-pk41": "2e003577144b00b448954a66a1c284656689f097fd568fec91807cfcbdafcaf6",
  "/js/finance/format.js?release=20261212-aeris-pk41": "99fc29a14aa463f653aa4e8901ce8b037cdaa9204c1de5a30e15f62d44077e23",
  "/js/tools/digest-worker.js?release=20261212-aeris-pk41": "5cade00573426dc3a7208e6e383ef60f8682d2ae48fffb6dd6591bf6faa39524",
  "/js/language/wrong-review.js?release=20261212-aeris-pk41": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261212-aeris-pk41": "a8b8270f0c3011ef56049e83f556e95c88e66cc55287ccbd00e07e7e22c90249",
  "/js/finance/money.js?release=20261212-aeris-pk41": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261212-aeris-pk41": "10e5266eda298f2eb20b862e9ea51ed4e754c6a55ac64f08c7180eb72e6791a1",
  "/js/account/policy-page.js?release=20261212-aeris-pk41": "7d54511a956995afc6065f27ccac275dfb6657b3040f51d51ea4d8b8334562da",
  "/js/account/policy-version.js?release=20261212-aeris-pk41": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261212-aeris-pk41": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261212-aeris-pk41": "a0d26b91f2e6226e531c4dc2005a2dce252e4fe1b51b30538c5a616d2ab3cb3b",
  "/js/core/home-preferences.js?release=20261212-aeris-pk41": "ebb2babe4cfdc445ad32d926182c401d954df90cf466554c5d5f78d59d6cf98b",
  "/js/core/home-floating.js?release=20261212-aeris-pk41": "e033ebc68348866b9834a9d9b2d6598e0cd8b2d269a085863559f0cb9ff19b67",
  "/js/tools/room-store.js?release=20261212-aeris-pk41": "f22031adcba10236d8ce17b1d2686736385709f2d062e62bb135a4ed7f7b5c4a",
  "/js/tools/room-client.js?release=20261212-aeris-pk41": "6a21357ea7086dd6e78ebf36a028753f42fffa2160afaae64f625e2049f78639",
  "/js/tools/room-crypto.js?release=20261212-aeris-pk41": "948f841bcb6d960edbb293c9ce01ba491ec624bb18c104f8b7272b75ff594a5f",
  "/js/tools/openpgp-6.3.3.js?release=20261212-aeris-pk41": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261212-aeris-pk41": "c777b069a7a89f71469caec9b23d40a62dc5958859466a267059a88432e094ab",
  "/js/language/study-plan.js?release=20261212-aeris-pk41": "52bd8771f8008ef036ca9655af1c585f66812e57b1ef2fed5aec6826ac0338a7",
  "/js/language/study-planner-view.js?release=20261212-aeris-pk41": "626445e44a1a2622992b64a9e375051aa06e9247d516d3ca62f7e72c8fd88cb0",
  "/js/tools/share-viewer.js?release=20261212-aeris-pk41": "66511400dba9ebc6869b12a5ce7391de0fc1ae39d2184849c0d4b43548e0a335",
  "/share-entry.js?release=20261212-aeris-pk41": "df42e9168e708538f9a5ec852e71578e811a845bc4f7dec06e898d41f3ec6b08",
  "/js/language/pk.js?release=20261212-aeris-pk41": "1adfa2482bb3274e77efcb7046d79462631551a05730701b629a51fce3e88137"
});
const PUBLICATION_HASH = "1f4367b42c3f525d2ad43073935d178713b22775191a335367c005db906e52e1";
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
