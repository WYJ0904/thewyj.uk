const CACHE = "wyj-shell-20261212-aeris-temporary-chat38-es-modules";
const RELEASE = "20261212-aeris-temporary-chat38";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261212-aeris-temporary-chat38",
  "/product-ui.css?release=20261212-aeris-temporary-chat38",
  "/design-system.css?release=20261212-aeris-temporary-chat38",
  "/public-experience.css?release=20261212-aeris-temporary-chat38",
  "/workspace-experience.css?release=20261212-aeris-temporary-chat38",
  "/spatial-experience.css?release=20261212-aeris-temporary-chat38",
  "/changelog.js?release=20261212-aeris-temporary-chat38",
  "/learning-sync.js?release=20261212-aeris-temporary-chat38",
  "/app.js?release=20261212-aeris-temporary-chat38",
  "/js/core/api.js?release=20261212-aeris-temporary-chat38",
  "/js/core/changelog.js?release=20261212-aeris-temporary-chat38",
  "/js/core/capabilities.js?release=20261212-aeris-temporary-chat38",
  "/js/core/config.js?release=20261212-aeris-temporary-chat38",
  "/js/core/router.js?release=20261212-aeris-temporary-chat38",
  "/js/core/session.js?release=20261212-aeris-temporary-chat38",
  "/js/core/storage.js?release=20261212-aeris-temporary-chat38",
  "/js/core/ui.js?release=20261212-aeris-temporary-chat38",
  "/js/core/design-system.js?release=20261212-aeris-temporary-chat38",
  "/js/core/public-ui-policy.js?release=20261212-aeris-temporary-chat38",
  "/js/core/download.js?release=20261212-aeris-temporary-chat38",
  "/js/core/perf.js?release=20261212-aeris-temporary-chat38",
  "/js/core/motion.js?release=20261212-aeris-temporary-chat38",
  "/js/core/keyed-list.js?release=20261212-aeris-temporary-chat38",
  "/js/core/public-experience.js?release=20261212-aeris-temporary-chat38",
  "/favicon.ico?release=20261212-aeris-temporary-chat38",
  "/assets/brand/favicon-32.png?release=20261212-aeris-temporary-chat38",
  "/assets/brand/apple-touch-icon.png?release=20261212-aeris-temporary-chat38",
  "/assets/brand/aeris-maskable-512.png?release=20261212-aeris-temporary-chat38",
  "/assets/brand/aeris-lockup.png?release=20261212-aeris-temporary-chat38",
  "/icon-192.png?release=20261212-aeris-temporary-chat38",
  "/icon-512.png?release=20261212-aeris-temporary-chat38",
  "/js/finance/app.js?release=20261212-aeris-temporary-chat38",
  "/js/finance/candidates.js?release=20261212-aeris-temporary-chat38",
  "/js/finance/disclosure.js?release=20261212-aeris-temporary-chat38",
  "/js/finance/notification-ledger.js?release=20261212-aeris-temporary-chat38",
  "/js/transfer/app.js?release=20261212-aeris-temporary-chat38",
  "/js/transfer/updates.js?release=20261212-aeris-temporary-chat38",
  "/js/language/achievements.js?release=20261212-aeris-temporary-chat38",
  "/js/language/history.js?release=20261212-aeris-temporary-chat38",
  "/js/language/pdf.js?release=20261212-aeris-temporary-chat38",
  "/js/language/mastery.js?release=20261212-aeris-temporary-chat38",
  "/js/language/mastery-state.js?release=20261212-aeris-temporary-chat38",
  "/js/language/mastery-journal.js?release=20261212-aeris-temporary-chat38",
  "/js/language/quiz.js?release=20261212-aeris-temporary-chat38",
  "/js/language/speech.js?release=20261212-aeris-temporary-chat38",
  "/js/language/speech-rate.js?release=20261212-aeris-temporary-chat38",
  "/js/language/sync-adapter.js?release=20261212-aeris-temporary-chat38",
  "/js/language/wrong-book.js?release=20261212-aeris-temporary-chat38",
  "/js/membership/account.js?release=20261212-aeris-temporary-chat38",
  "/js/membership/plans.js?release=20261212-aeris-temporary-chat38",
  "/js/membership/recharge.js?release=20261212-aeris-temporary-chat38",
  "/js/admin/formatters.js?release=20261212-aeris-temporary-chat38",
  "/tools.js?release=20261212-aeris-temporary-chat38",
  "/js/tools/catalog.js?release=20261212-aeris-temporary-chat38",
  "/js/tools/file.js?release=20261212-aeris-temporary-chat38",
  "/js/tools/image.js?release=20261212-aeris-temporary-chat38",
  "/js/tools/random.js?release=20261212-aeris-temporary-chat38",
  "/js/tools/runner.js?release=20261212-aeris-temporary-chat38",
  "/js/tools/temporary.js?release=20261212-aeris-temporary-chat38",
  "/js/tools/text.js?release=20261212-aeris-temporary-chat38",
  "/workflows.js?release=20261212-aeris-temporary-chat38",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261212-aeris-temporary-chat38",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261212-aeris-temporary-chat38", "/js/core/feature-console.js?release=20261212-aeris-temporary-chat38");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261212-aeris-temporary-chat38");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261212-aeris-temporary-chat38");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261212-aeris-temporary-chat38", "/js/core/home-widget-data.js?release=20261212-aeris-temporary-chat38");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261212-aeris-temporary-chat38");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261212-aeris-temporary-chat38", "/js/core/parked-rows.js?release=20261212-aeris-temporary-chat38", "/js/core/dashboard.js?release=20261212-aeris-temporary-chat38", "/js/finance/format.js?release=20261212-aeris-temporary-chat38", "/js/tools/digest-worker.js?release=20261212-aeris-temporary-chat38");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261212-aeris-temporary-chat38",
  "/js/language/wrong-review-sync.js?release=20261212-aeris-temporary-chat38",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261212-aeris-temporary-chat38"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261212-aeris-temporary-chat38", "/js/account/policy-page.js?release=20261212-aeris-temporary-chat38", "/js/account/policy-version.js?release=20261212-aeris-temporary-chat38", "/js/account/password-policy.js?release=20261212-aeris-temporary-chat38", "/js/account/password-fields.js?release=20261212-aeris-temporary-chat38"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261212-aeris-temporary-chat38", "/js/core/home-floating.js?release=20261212-aeris-temporary-chat38"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261212-aeris-temporary-chat38",
  "/js/tools/room-client.js?release=20261212-aeris-temporary-chat38",
  "/js/tools/room-crypto.js?release=20261212-aeris-temporary-chat38",
  "/js/tools/openpgp-6.3.3.js?release=20261212-aeris-temporary-chat38",
  "/js/tools/room.js?release=20261212-aeris-temporary-chat38",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261212-aeris-temporary-chat38",
  "/js/language/study-planner-view.js?release=20261212-aeris-temporary-chat38",
];

const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "92c7fba88309535a2cd9efb8d3d0ec63fde810af0ee4e8af18ec8ede54ed3b69",
  "/index.html": "92c7fba88309535a2cd9efb8d3d0ec63fde810af0ee4e8af18ec8ede54ed3b69",
  "/styles.css?release=20261212-aeris-temporary-chat38": "2ff3d395eb27b4f61c1265008e234cea214d9747da637a42454ba7114d9f4910",
  "/product-ui.css?release=20261212-aeris-temporary-chat38": "3b33cb722ff38e457176173c814263229ec6b9df34da0be4c1f7d633680a1814",
  "/design-system.css?release=20261212-aeris-temporary-chat38": "1cdb62d8d4601c591713d04ebe9912fbbe0f4a1a975201f505dee007538b6142",
  "/public-experience.css?release=20261212-aeris-temporary-chat38": "77e006b87f0895419687964c8123f8659fdeee98daabf05f13a72ed01d83e06d",
  "/workspace-experience.css?release=20261212-aeris-temporary-chat38": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261212-aeris-temporary-chat38": "7d3a94a6766324932a5963aaa4177e14e842988fae03b238944e9814cde875b5",
  "/changelog.js?release=20261212-aeris-temporary-chat38": "f495481762c95c288d1f3ceebfcce9d6bd6d2687f8aa33721baaec5a98d4c9c4",
  "/learning-sync.js?release=20261212-aeris-temporary-chat38": "bfb8f0fb10e2d390f53eb6a092e7b7edd90081f2416fb52c0a5c8addcca4be24",
  "/app.js?release=20261212-aeris-temporary-chat38": "0e8e41001f8c51673ce8e036e0224924f021e339d2aba80efdba67fce7b7a7f4",
  "/js/core/api.js?release=20261212-aeris-temporary-chat38": "03a21897c0c47a37397d42200db1a534f43ce9875f37b5bab59f7491a9ab0aec",
  "/js/core/changelog.js?release=20261212-aeris-temporary-chat38": "4765376f89bcb163096b46d9b33204d4201e684f2d3234934d7a03c8d04759ae",
  "/js/core/capabilities.js?release=20261212-aeris-temporary-chat38": "01a07b545f76a18aa05b1c98589b093f0c4a30597d4acd5a7efc5c9ec1ef2b56",
  "/js/core/config.js?release=20261212-aeris-temporary-chat38": "2587edffc60d7163342987dbd5f5caf363e547174800ed7fd7cb9869972f50a2",
  "/js/core/router.js?release=20261212-aeris-temporary-chat38": "f4c1e36bb1b2d55df597553491ea718f64b03e86babda3d0f442624dda11ca3d",
  "/js/core/session.js?release=20261212-aeris-temporary-chat38": "4efd28e8809d6b097bf20021e348361210fba807f10b7fbe5df58f0f1aec8085",
  "/js/core/storage.js?release=20261212-aeris-temporary-chat38": "08879c537e0308645e03264fae81fc842995e8fb0198d4c40529475d5dc0e1ba",
  "/js/core/ui.js?release=20261212-aeris-temporary-chat38": "5e80e6a69e6cfdbbc86d98994dc41597d64a1947fb0bb32e803f76df9ca0191e",
  "/js/core/design-system.js?release=20261212-aeris-temporary-chat38": "a6406a195992cbf807fa0ebc283beddabc8406557722fa79784f9483da996855",
  "/js/core/public-ui-policy.js?release=20261212-aeris-temporary-chat38": "0ba84e2ad06a282b2805d8eb5886c6fb2779439adb95a2a4d79ea4027898f823",
  "/js/core/download.js?release=20261212-aeris-temporary-chat38": "74f6e124985edae142f0d636f07e25711e74ad2bd738a449ec5f20f82882c0fe",
  "/js/core/perf.js?release=20261212-aeris-temporary-chat38": "add801f4828b3de5510cab3aa278b388ebbfe63ab940afeeb7de0954b4d58779",
  "/js/core/motion.js?release=20261212-aeris-temporary-chat38": "177ab5356475693f918fcad7427247a07ab0d5929d896f90f9ab93df92dbec1b",
  "/js/core/keyed-list.js?release=20261212-aeris-temporary-chat38": "52a5bd9a0d27f8f75bfe096986232126354a5dc7c82ccf1e627dfc1d6509e0d7",
  "/js/core/public-experience.js?release=20261212-aeris-temporary-chat38": "30a8e85bb14e22e7545c961008697c0e91db24edd72aeb48485d63281529d2b3",
  "/js/finance/app.js?release=20261212-aeris-temporary-chat38": "d53a6a67d08681393d0611e704827d4dbf6a1b28b41facfce40ab73a9f568c9e",
  "/js/finance/candidates.js?release=20261212-aeris-temporary-chat38": "82f7b5fbe9f672129c5d618d040d681ed3ead4753e97e0088bf4d87a1d698ada",
  "/js/finance/disclosure.js?release=20261212-aeris-temporary-chat38": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261212-aeris-temporary-chat38": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261212-aeris-temporary-chat38": "86f72d776de431e756a1d8a4f7a9eac5a894812b8a4cd34d629d13f640a7243e",
  "/js/transfer/updates.js?release=20261212-aeris-temporary-chat38": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261212-aeris-temporary-chat38": "0a7695506c5f7ce246a17f1505be4550d1d6c6276a4e9464ee4d9a4628fe0531",
  "/js/language/history.js?release=20261212-aeris-temporary-chat38": "61c54873591dac18d99717b1846787bbd096fcad2775b277519e3c780b8ffb49",
  "/js/language/pdf.js?release=20261212-aeris-temporary-chat38": "59662916aade5334b395563d903780e757d714c36bc6dd0a48a3bb24fb5a17eb",
  "/js/language/mastery.js?release=20261212-aeris-temporary-chat38": "656684ca7d43917e4222f299a68d31db1621cc58a4104ee30995a3ae80e072c9",
  "/js/language/mastery-state.js?release=20261212-aeris-temporary-chat38": "94dc4e4c9253a9d0fa8aed57ec81b3029926dd8642eec7b3edbbc5808edca478",
  "/js/language/mastery-journal.js?release=20261212-aeris-temporary-chat38": "a5efa0595d559c20c7a619624bf3e6018f8858a3376f2318550ca0b917b3224f",
  "/js/language/quiz.js?release=20261212-aeris-temporary-chat38": "cd4546dc7e48876bac503c49e259267bde99b79ab0cf5565cb917c1ed031e3b0",
  "/js/language/speech.js?release=20261212-aeris-temporary-chat38": "a6c7ab6b03d7e8499abef932670e18e013f0e65cb1a4cf6192e67fe50541bf6c",
  "/js/language/speech-rate.js?release=20261212-aeris-temporary-chat38": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261212-aeris-temporary-chat38": "9c321ac0f7bddaa555efc76bdf2c7f70d44006881693b6e83190399e8bfdf30c",
  "/js/language/wrong-book.js?release=20261212-aeris-temporary-chat38": "9aa1a1344705e8170ac7a9b930e7b7de94fc446b0f9cb96781b79380774bff2d",
  "/js/membership/account.js?release=20261212-aeris-temporary-chat38": "1de5cf231066ad8f8b34607656357699f1ee30b53f7f81e697dc84547b2d3d8c",
  "/js/membership/plans.js?release=20261212-aeris-temporary-chat38": "3636e0bb273f9fb0443c97d0cac48d04d96d1252140cd174cf7661b6e2a5337a",
  "/js/membership/recharge.js?release=20261212-aeris-temporary-chat38": "b2e04cb1a4fdd788f3f5157a5924479389bb93ce4d382c05d525052448508c57",
  "/js/admin/formatters.js?release=20261212-aeris-temporary-chat38": "a9f836b1649a721af2df7d8d9100e10ebfc3cd5563d8de967db8178eca4f5ca9",
  "/tools.js?release=20261212-aeris-temporary-chat38": "4041c34021625aa94a35de5d2ec7c5a9a93a065efb68f665e8f799d5cd8d29ac",
  "/js/tools/catalog.js?release=20261212-aeris-temporary-chat38": "7e25892a12662e167c89cc44e951739fcb69ae982813d335d106522caeef6381",
  "/js/tools/file.js?release=20261212-aeris-temporary-chat38": "f89b81cc181b36ac3e3d95a49be026cd314e118ee889f0acf4367ac9f8ac8bec",
  "/js/tools/image.js?release=20261212-aeris-temporary-chat38": "fe11e23f795823106fe528a8d7e66babc84ee2f696f292f0de009d06932a6677",
  "/js/tools/random.js?release=20261212-aeris-temporary-chat38": "5e3ab30d9a0d1bcf84879f8518b40304f960da5a20c7352ebac27a74cb5e1439",
  "/js/tools/runner.js?release=20261212-aeris-temporary-chat38": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261212-aeris-temporary-chat38": "00d807346ed025da0618c1da40c1973b613782660d888c6c12286a48ea310fa2",
  "/js/tools/text.js?release=20261212-aeris-temporary-chat38": "7deb472999a2f8d7d000318bfeb7cba95c35fdf00dc5c9ae8d0dc421df3aba2c",
  "/workflows.js?release=20261212-aeris-temporary-chat38": "58e929f75507ab76dbcaa941f6341d1ab176949943cbd92936f5cde9f421c905",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261212-aeris-temporary-chat38": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261212-aeris-temporary-chat38": "4c6e0583b5849bad3a1931aab80b77c1893569f2eb4e88a3e810454e21b67df3",
  "/js/core/feature-console.js?release=20261212-aeris-temporary-chat38": "94762d213985a72e894a176eef40989301dc914a0a07ccaef27749b21d820156",
  "/js/core/startup.js?release=20261212-aeris-temporary-chat38": "3b3fe2af83847cc6eb6357f29e5fa613b27936eca9c68d4630c4fcb99ceceb42",
  "/js/core/home-widget-layout.js?release=20261212-aeris-temporary-chat38": "63839fac62806858e25a1457666379836701d513f33a5600f2dd11bb0ccb3eaf",
  "/js/core/home-widgets.js?release=20261212-aeris-temporary-chat38": "f977f16d7762bf1571bdb6842fcc8467536aff1d201101fb9ec2f3dc0ec9c89b",
  "/js/core/home-widget-data.js?release=20261212-aeris-temporary-chat38": "26d7dec47ff09fb418da86bcc97498fc9c0ace9ab03905fcd24687be1886707a",
  "/js/transfer/upload-part.js?release=20261212-aeris-temporary-chat38": "82fd99b7b2afa44d2d6f768dae44eb0c445e87583789d49ab12322c4b137b7a4",
  "/js/core/lazy-controller.js?release=20261212-aeris-temporary-chat38": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261212-aeris-temporary-chat38": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261212-aeris-temporary-chat38": "25e2eb82623d0537ccce3a1b9e949003db66dd0996f062d8a78471c64ea86b7a",
  "/js/finance/format.js?release=20261212-aeris-temporary-chat38": "a4795ce1296a64d4abeb4de88f441cb402697257fb3f9814cf2678e8023c7ef1",
  "/js/tools/digest-worker.js?release=20261212-aeris-temporary-chat38": "c295c6f7ffeec94737af9b0288a9aee05e0a0bdb8bdc4dea72fbc11c8eb6a0a7",
  "/js/language/wrong-review.js?release=20261212-aeris-temporary-chat38": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261212-aeris-temporary-chat38": "e130529bd863e4239d1a278b98f571e95478e0b650a702b705ec69990afd5f74",
  "/js/finance/money.js?release=20261212-aeris-temporary-chat38": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261212-aeris-temporary-chat38": "2e5f4f80e9b30f6e801e79e10bfe3d93ad845312c8b0a209b049f20d7b7cd30e",
  "/js/account/policy-page.js?release=20261212-aeris-temporary-chat38": "7d54511a956995afc6065f27ccac275dfb6657b3040f51d51ea4d8b8334562da",
  "/js/account/policy-version.js?release=20261212-aeris-temporary-chat38": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261212-aeris-temporary-chat38": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261212-aeris-temporary-chat38": "e76bdb2c26e373aebfdc201119ddb6d53543e148d4c5ee0915a0df1e48e25129",
  "/js/core/home-preferences.js?release=20261212-aeris-temporary-chat38": "3609062a9729d2666240b299eaff8e8d56bff036172635b562053a48cd8384a5",
  "/js/core/home-floating.js?release=20261212-aeris-temporary-chat38": "ab8be2907e08d681d6385f8ac91993cac2f180c6537f55d79cd8d7fcb200c442",
  "/js/tools/room-store.js?release=20261212-aeris-temporary-chat38": "f22031adcba10236d8ce17b1d2686736385709f2d062e62bb135a4ed7f7b5c4a",
  "/js/tools/room-client.js?release=20261212-aeris-temporary-chat38": "891ab09efb412c8c7d90973f3793731d147cd0b6cb052b2cd5031e1ba6281ba9",
  "/js/tools/room-crypto.js?release=20261212-aeris-temporary-chat38": "291548871dbf932afc2eb33c6fc320b8dc2a4cba20c060a6d94a09562dc8cb20",
  "/js/tools/openpgp-6.3.3.js?release=20261212-aeris-temporary-chat38": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261212-aeris-temporary-chat38": "07fa4a470cce1241cdc220d8ed5e1742de7b253b43716719292b65d9b9d9a01d",
  "/js/language/study-plan.js?release=20261212-aeris-temporary-chat38": "52bd8771f8008ef036ca9655af1c585f66812e57b1ef2fed5aec6826ac0338a7",
  "/js/language/study-planner-view.js?release=20261212-aeris-temporary-chat38": "cc7d60ddc4c9fb99cf43e966ebfc503bc2ce9bb1f7dda14850c367a6e70adf7e"
});
const PUBLICATION_HASH = "7fbb58091ee7896f52b3da840f34f0acbdd75f1d01c3ce727ece79577c7fe08c";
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
