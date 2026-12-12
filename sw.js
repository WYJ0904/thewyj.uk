const CACHE = "wyj-shell-20261212-aeris-temporary-chat38-r3-es-modules";
const RELEASE = "20261212-aeris-temporary-chat38-r3";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261212-aeris-temporary-chat38-r3",
  "/product-ui.css?release=20261212-aeris-temporary-chat38-r3",
  "/design-system.css?release=20261212-aeris-temporary-chat38-r3",
  "/public-experience.css?release=20261212-aeris-temporary-chat38-r3",
  "/workspace-experience.css?release=20261212-aeris-temporary-chat38-r3",
  "/spatial-experience.css?release=20261212-aeris-temporary-chat38-r3",
  "/changelog.js?release=20261212-aeris-temporary-chat38-r3",
  "/learning-sync.js?release=20261212-aeris-temporary-chat38-r3",
  "/app.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/core/api.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/core/changelog.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/core/capabilities.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/core/config.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/core/router.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/core/session.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/core/storage.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/core/ui.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/core/design-system.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/core/public-ui-policy.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/core/download.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/core/perf.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/core/motion.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/core/keyed-list.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/core/public-experience.js?release=20261212-aeris-temporary-chat38-r3",
  "/favicon.ico?release=20261212-aeris-temporary-chat38-r3",
  "/assets/brand/favicon-32.png?release=20261212-aeris-temporary-chat38-r3",
  "/assets/brand/apple-touch-icon.png?release=20261212-aeris-temporary-chat38-r3",
  "/assets/brand/aeris-maskable-512.png?release=20261212-aeris-temporary-chat38-r3",
  "/assets/brand/aeris-lockup.png?release=20261212-aeris-temporary-chat38-r3",
  "/icon-192.png?release=20261212-aeris-temporary-chat38-r3",
  "/icon-512.png?release=20261212-aeris-temporary-chat38-r3",
  "/js/finance/app.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/finance/candidates.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/finance/disclosure.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/finance/notification-ledger.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/transfer/app.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/transfer/updates.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/language/achievements.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/language/history.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/language/pdf.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/language/mastery.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/language/mastery-state.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/language/mastery-journal.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/language/quiz.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/language/speech.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/language/speech-rate.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/language/sync-adapter.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/language/wrong-book.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/membership/account.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/membership/plans.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/membership/recharge.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/admin/formatters.js?release=20261212-aeris-temporary-chat38-r3",
  "/tools.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/tools/catalog.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/tools/file.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/tools/image.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/tools/random.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/tools/runner.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/tools/temporary.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/tools/text.js?release=20261212-aeris-temporary-chat38-r3",
  "/workflows.js?release=20261212-aeris-temporary-chat38-r3",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261212-aeris-temporary-chat38-r3",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261212-aeris-temporary-chat38-r3", "/js/core/feature-console.js?release=20261212-aeris-temporary-chat38-r3");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261212-aeris-temporary-chat38-r3");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261212-aeris-temporary-chat38-r3");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261212-aeris-temporary-chat38-r3", "/js/core/home-widget-data.js?release=20261212-aeris-temporary-chat38-r3");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261212-aeris-temporary-chat38-r3");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261212-aeris-temporary-chat38-r3", "/js/core/parked-rows.js?release=20261212-aeris-temporary-chat38-r3", "/js/core/dashboard.js?release=20261212-aeris-temporary-chat38-r3", "/js/finance/format.js?release=20261212-aeris-temporary-chat38-r3", "/js/tools/digest-worker.js?release=20261212-aeris-temporary-chat38-r3");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/language/wrong-review-sync.js?release=20261212-aeris-temporary-chat38-r3",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261212-aeris-temporary-chat38-r3"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261212-aeris-temporary-chat38-r3", "/js/account/policy-page.js?release=20261212-aeris-temporary-chat38-r3", "/js/account/policy-version.js?release=20261212-aeris-temporary-chat38-r3", "/js/account/password-policy.js?release=20261212-aeris-temporary-chat38-r3", "/js/account/password-fields.js?release=20261212-aeris-temporary-chat38-r3"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261212-aeris-temporary-chat38-r3", "/js/core/home-floating.js?release=20261212-aeris-temporary-chat38-r3"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/tools/room-client.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/tools/room-crypto.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/tools/openpgp-6.3.3.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/tools/room.js?release=20261212-aeris-temporary-chat38-r3",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261212-aeris-temporary-chat38-r3",
  "/js/language/study-planner-view.js?release=20261212-aeris-temporary-chat38-r3",
];

const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "01ed78a17e978df87d7804c0610ad018f7ade6fa6acdbf9b3c204fea444bf9c0",
  "/index.html": "01ed78a17e978df87d7804c0610ad018f7ade6fa6acdbf9b3c204fea444bf9c0",
  "/styles.css?release=20261212-aeris-temporary-chat38-r3": "2ff3d395eb27b4f61c1265008e234cea214d9747da637a42454ba7114d9f4910",
  "/product-ui.css?release=20261212-aeris-temporary-chat38-r3": "3b33cb722ff38e457176173c814263229ec6b9df34da0be4c1f7d633680a1814",
  "/design-system.css?release=20261212-aeris-temporary-chat38-r3": "1cdb62d8d4601c591713d04ebe9912fbbe0f4a1a975201f505dee007538b6142",
  "/public-experience.css?release=20261212-aeris-temporary-chat38-r3": "77e006b87f0895419687964c8123f8659fdeee98daabf05f13a72ed01d83e06d",
  "/workspace-experience.css?release=20261212-aeris-temporary-chat38-r3": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261212-aeris-temporary-chat38-r3": "2b78025f0d843e6fdc4bbdf72662ae778e9b7360a4e42d5fc1d7cb6bc531c7d2",
  "/changelog.js?release=20261212-aeris-temporary-chat38-r3": "f495481762c95c288d1f3ceebfcce9d6bd6d2687f8aa33721baaec5a98d4c9c4",
  "/learning-sync.js?release=20261212-aeris-temporary-chat38-r3": "bfb8f0fb10e2d390f53eb6a092e7b7edd90081f2416fb52c0a5c8addcca4be24",
  "/app.js?release=20261212-aeris-temporary-chat38-r3": "2ea56f9a281b8df00e05831170f91528f7340bb31b231cd81aec466b6f904dd6",
  "/js/core/api.js?release=20261212-aeris-temporary-chat38-r3": "e7ebe353ed8524d62fea0a179ffc9c15bcd9a01a6c48782563eebc59b23d3504",
  "/js/core/changelog.js?release=20261212-aeris-temporary-chat38-r3": "37ca819f3a4e57fb3ae5db084bb682657b78d528e5044493d6214be5ab9dc833",
  "/js/core/capabilities.js?release=20261212-aeris-temporary-chat38-r3": "01a07b545f76a18aa05b1c98589b093f0c4a30597d4acd5a7efc5c9ec1ef2b56",
  "/js/core/config.js?release=20261212-aeris-temporary-chat38-r3": "f944db844acb000c8b4d0f887b0ee6b93d5b5cc4aa97216a385d7fd93d448df3",
  "/js/core/router.js?release=20261212-aeris-temporary-chat38-r3": "f4c1e36bb1b2d55df597553491ea718f64b03e86babda3d0f442624dda11ca3d",
  "/js/core/session.js?release=20261212-aeris-temporary-chat38-r3": "74d2da64181511b4fdd82588d37752fe6a3ad025cfa8610d14c477f9811fa379",
  "/js/core/storage.js?release=20261212-aeris-temporary-chat38-r3": "08879c537e0308645e03264fae81fc842995e8fb0198d4c40529475d5dc0e1ba",
  "/js/core/ui.js?release=20261212-aeris-temporary-chat38-r3": "0132597dbb64ac2c001f1e5201feaa97d63d14f35cb7e29b7cf8ab6976843b49",
  "/js/core/design-system.js?release=20261212-aeris-temporary-chat38-r3": "a6406a195992cbf807fa0ebc283beddabc8406557722fa79784f9483da996855",
  "/js/core/public-ui-policy.js?release=20261212-aeris-temporary-chat38-r3": "0ba84e2ad06a282b2805d8eb5886c6fb2779439adb95a2a4d79ea4027898f823",
  "/js/core/download.js?release=20261212-aeris-temporary-chat38-r3": "74f6e124985edae142f0d636f07e25711e74ad2bd738a449ec5f20f82882c0fe",
  "/js/core/perf.js?release=20261212-aeris-temporary-chat38-r3": "add801f4828b3de5510cab3aa278b388ebbfe63ab940afeeb7de0954b4d58779",
  "/js/core/motion.js?release=20261212-aeris-temporary-chat38-r3": "177ab5356475693f918fcad7427247a07ab0d5929d896f90f9ab93df92dbec1b",
  "/js/core/keyed-list.js?release=20261212-aeris-temporary-chat38-r3": "b8b50c1ced8eb970bff6e20195df756eb946201e79445fee8d7c84ea15479528",
  "/js/core/public-experience.js?release=20261212-aeris-temporary-chat38-r3": "400b2b73041a8010337a555c05f01b08b20aa1152360e464d817d2203318ef5f",
  "/js/finance/app.js?release=20261212-aeris-temporary-chat38-r3": "9ace59c6ddd705d4041e6d853f9bc77571a7b82eef14bfb0128dc9422f8d0ea5",
  "/js/finance/candidates.js?release=20261212-aeris-temporary-chat38-r3": "6febce356cdd21f5ab83a77bd0957ebffef1d34c764689e8e5065d030c4608fd",
  "/js/finance/disclosure.js?release=20261212-aeris-temporary-chat38-r3": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261212-aeris-temporary-chat38-r3": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261212-aeris-temporary-chat38-r3": "be83e2aacd683d6e4d68d728e345bee4e7780d8ee2de653b8544e6b2b89327e6",
  "/js/transfer/updates.js?release=20261212-aeris-temporary-chat38-r3": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261212-aeris-temporary-chat38-r3": "0e613cb38d2e8d81e4e2e4c119ff171c49c9e62966e82700d9e797010e8414ae",
  "/js/language/history.js?release=20261212-aeris-temporary-chat38-r3": "8a0a7eab92bb50e9ae3d9c0e6c2c0696c240b3c578a8de60df757afbbc14ec47",
  "/js/language/pdf.js?release=20261212-aeris-temporary-chat38-r3": "59662916aade5334b395563d903780e757d714c36bc6dd0a48a3bb24fb5a17eb",
  "/js/language/mastery.js?release=20261212-aeris-temporary-chat38-r3": "72fac2bcd4425acc7030693a9659ae95368fd1d48f221c1aec0fc16a8f81d458",
  "/js/language/mastery-state.js?release=20261212-aeris-temporary-chat38-r3": "94dc4e4c9253a9d0fa8aed57ec81b3029926dd8642eec7b3edbbc5808edca478",
  "/js/language/mastery-journal.js?release=20261212-aeris-temporary-chat38-r3": "91eb4d6216359a581b9948bcc7d446bca77b38fa8bda643a96c9856fec88351d",
  "/js/language/quiz.js?release=20261212-aeris-temporary-chat38-r3": "cd4546dc7e48876bac503c49e259267bde99b79ab0cf5565cb917c1ed031e3b0",
  "/js/language/speech.js?release=20261212-aeris-temporary-chat38-r3": "a6c7ab6b03d7e8499abef932670e18e013f0e65cb1a4cf6192e67fe50541bf6c",
  "/js/language/speech-rate.js?release=20261212-aeris-temporary-chat38-r3": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261212-aeris-temporary-chat38-r3": "bf8cfbfcce9602904f42f1469f0a026033a30f2b3146dcbabe650b135a2b9ece",
  "/js/language/wrong-book.js?release=20261212-aeris-temporary-chat38-r3": "dc14e5b7011534f4ee5dd4924088c19fb4926529c82d0f3d8b041366c29caf3a",
  "/js/membership/account.js?release=20261212-aeris-temporary-chat38-r3": "1de5cf231066ad8f8b34607656357699f1ee30b53f7f81e697dc84547b2d3d8c",
  "/js/membership/plans.js?release=20261212-aeris-temporary-chat38-r3": "3636e0bb273f9fb0443c97d0cac48d04d96d1252140cd174cf7661b6e2a5337a",
  "/js/membership/recharge.js?release=20261212-aeris-temporary-chat38-r3": "b2e04cb1a4fdd788f3f5157a5924479389bb93ce4d382c05d525052448508c57",
  "/js/admin/formatters.js?release=20261212-aeris-temporary-chat38-r3": "a9f836b1649a721af2df7d8d9100e10ebfc3cd5563d8de967db8178eca4f5ca9",
  "/tools.js?release=20261212-aeris-temporary-chat38-r3": "562f60cda34d68f8ba7a8a5537b46f6b4943876d5a2e76e103d9e625e72e628d",
  "/js/tools/catalog.js?release=20261212-aeris-temporary-chat38-r3": "7e25892a12662e167c89cc44e951739fcb69ae982813d335d106522caeef6381",
  "/js/tools/file.js?release=20261212-aeris-temporary-chat38-r3": "18eeaf9ffd484ca90b39572ffedc8f26c0b47cd603bb00c038994e9ec77c129b",
  "/js/tools/image.js?release=20261212-aeris-temporary-chat38-r3": "ca2a015694aaa1730e11eeb2196da3d40f16be455bcef0eb661f4dad983a99f4",
  "/js/tools/random.js?release=20261212-aeris-temporary-chat38-r3": "5e3ab30d9a0d1bcf84879f8518b40304f960da5a20c7352ebac27a74cb5e1439",
  "/js/tools/runner.js?release=20261212-aeris-temporary-chat38-r3": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261212-aeris-temporary-chat38-r3": "00d807346ed025da0618c1da40c1973b613782660d888c6c12286a48ea310fa2",
  "/js/tools/text.js?release=20261212-aeris-temporary-chat38-r3": "f70e4ecad807cacd67e1a4fe3daa6b5497d36864f6fea475be4b1a38c0b7881f",
  "/workflows.js?release=20261212-aeris-temporary-chat38-r3": "58e929f75507ab76dbcaa941f6341d1ab176949943cbd92936f5cde9f421c905",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261212-aeris-temporary-chat38-r3": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261212-aeris-temporary-chat38-r3": "670366d6d0a2123b5f6d08cfe4b3aadcb96293f174d26541a308871b4ad43bc1",
  "/js/core/feature-console.js?release=20261212-aeris-temporary-chat38-r3": "fb95806d1b18b7539080a56d3e723454549204983615ba3405e53084181edec6",
  "/js/core/startup.js?release=20261212-aeris-temporary-chat38-r3": "3b3fe2af83847cc6eb6357f29e5fa613b27936eca9c68d4630c4fcb99ceceb42",
  "/js/core/home-widget-layout.js?release=20261212-aeris-temporary-chat38-r3": "63839fac62806858e25a1457666379836701d513f33a5600f2dd11bb0ccb3eaf",
  "/js/core/home-widgets.js?release=20261212-aeris-temporary-chat38-r3": "a2292cc6aeb8264404822bd3d249aa1c66721a01469a4b3fc0706da1a2fd50ba",
  "/js/core/home-widget-data.js?release=20261212-aeris-temporary-chat38-r3": "26d7dec47ff09fb418da86bcc97498fc9c0ace9ab03905fcd24687be1886707a",
  "/js/transfer/upload-part.js?release=20261212-aeris-temporary-chat38-r3": "82fd99b7b2afa44d2d6f768dae44eb0c445e87583789d49ab12322c4b137b7a4",
  "/js/core/lazy-controller.js?release=20261212-aeris-temporary-chat38-r3": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261212-aeris-temporary-chat38-r3": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261212-aeris-temporary-chat38-r3": "462fa75de18c6751b27de329458b8f8486494458a67cf98221189eb27dc463a6",
  "/js/finance/format.js?release=20261212-aeris-temporary-chat38-r3": "aff6f2cd55e1029effdae6be5986ba5030380cd40352f3ce1e434a0d877f6552",
  "/js/tools/digest-worker.js?release=20261212-aeris-temporary-chat38-r3": "931917c1a7556025b0af174ffa8d346bf098982070a7d9d94f2c4d0bf0a41993",
  "/js/language/wrong-review.js?release=20261212-aeris-temporary-chat38-r3": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261212-aeris-temporary-chat38-r3": "4b4f9a77df1f27eb11b6ba770adf43684fd1e81683d352149175cfb95816f59e",
  "/js/finance/money.js?release=20261212-aeris-temporary-chat38-r3": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261212-aeris-temporary-chat38-r3": "1387bce4d60c0cc351a6aa2e920323487740725941fced9d5ab82cc1af1508e4",
  "/js/account/policy-page.js?release=20261212-aeris-temporary-chat38-r3": "7d54511a956995afc6065f27ccac275dfb6657b3040f51d51ea4d8b8334562da",
  "/js/account/policy-version.js?release=20261212-aeris-temporary-chat38-r3": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261212-aeris-temporary-chat38-r3": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261212-aeris-temporary-chat38-r3": "6bc5f69023ddbe3e21df8a1d2c4d86eb045586660f1ff81b41ad217e880ea0b9",
  "/js/core/home-preferences.js?release=20261212-aeris-temporary-chat38-r3": "d32a1daab6d0e3588c129046f36c2eca17de6ebeffb536e9a6606900606ac08d",
  "/js/core/home-floating.js?release=20261212-aeris-temporary-chat38-r3": "dc9eac1a16970388d8d88fb593edd4ede1876a5e08da066cb22ccca8ddf3b958",
  "/js/tools/room-store.js?release=20261212-aeris-temporary-chat38-r3": "f22031adcba10236d8ce17b1d2686736385709f2d062e62bb135a4ed7f7b5c4a",
  "/js/tools/room-client.js?release=20261212-aeris-temporary-chat38-r3": "79b7147b9cd0f06e75ea00bb5d865d5ecbd3ceee160d135fc0da22596439ad59",
  "/js/tools/room-crypto.js?release=20261212-aeris-temporary-chat38-r3": "a335cc56f158db608be448451e6eecc54c4d0e49f7596117ff631173fd628d8b",
  "/js/tools/openpgp-6.3.3.js?release=20261212-aeris-temporary-chat38-r3": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261212-aeris-temporary-chat38-r3": "c8ccebe3434875cf16bd04dbdddbff65332d61e01a573498fa71b3390c38c266",
  "/js/language/study-plan.js?release=20261212-aeris-temporary-chat38-r3": "52bd8771f8008ef036ca9655af1c585f66812e57b1ef2fed5aec6826ac0338a7",
  "/js/language/study-planner-view.js?release=20261212-aeris-temporary-chat38-r3": "078a02328c24aa0251a2f21f5d715c3f223b289fe6eccea0193738dd9f5a7945"
});
const PUBLICATION_HASH = "420112185c3fa0f1103cd96393d36c7924082a121a356c1cc984936266e56053";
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
