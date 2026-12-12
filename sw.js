const CACHE = "wyj-shell-20261212-aeris-launcher-plus-r2-es-modules";
const RELEASE = "20261212-aeris-launcher-plus-r2";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261212-aeris-launcher-plus-r2",
  "/product-ui.css?release=20261212-aeris-launcher-plus-r2",
  "/design-system.css?release=20261212-aeris-launcher-plus-r2",
  "/public-experience.css?release=20261212-aeris-launcher-plus-r2",
  "/workspace-experience.css?release=20261212-aeris-launcher-plus-r2",
  "/spatial-experience.css?release=20261212-aeris-launcher-plus-r2",
  "/changelog.js?release=20261212-aeris-launcher-plus-r2",
  "/learning-sync.js?release=20261212-aeris-launcher-plus-r2",
  "/app.js?release=20261212-aeris-launcher-plus-r2",
  "/js/core/api.js?release=20261212-aeris-launcher-plus-r2",
  "/js/core/changelog.js?release=20261212-aeris-launcher-plus-r2",
  "/js/core/capabilities.js?release=20261212-aeris-launcher-plus-r2",
  "/js/core/config.js?release=20261212-aeris-launcher-plus-r2",
  "/js/core/router.js?release=20261212-aeris-launcher-plus-r2",
  "/js/core/session.js?release=20261212-aeris-launcher-plus-r2",
  "/js/core/storage.js?release=20261212-aeris-launcher-plus-r2",
  "/js/core/ui.js?release=20261212-aeris-launcher-plus-r2",
  "/js/core/design-system.js?release=20261212-aeris-launcher-plus-r2",
  "/js/core/public-ui-policy.js?release=20261212-aeris-launcher-plus-r2",
  "/js/core/download.js?release=20261212-aeris-launcher-plus-r2",
  "/js/core/perf.js?release=20261212-aeris-launcher-plus-r2",
  "/js/core/motion.js?release=20261212-aeris-launcher-plus-r2",
  "/js/core/keyed-list.js?release=20261212-aeris-launcher-plus-r2",
  "/js/core/public-experience.js?release=20261212-aeris-launcher-plus-r2",
  "/favicon.ico?release=20261212-aeris-launcher-plus-r2",
  "/assets/brand/favicon-32.png?release=20261212-aeris-launcher-plus-r2",
  "/assets/brand/apple-touch-icon.png?release=20261212-aeris-launcher-plus-r2",
  "/assets/brand/aeris-maskable-512.png?release=20261212-aeris-launcher-plus-r2",
  "/assets/brand/aeris-lockup.png?release=20261212-aeris-launcher-plus-r2",
  "/icon-192.png?release=20261212-aeris-launcher-plus-r2",
  "/icon-512.png?release=20261212-aeris-launcher-plus-r2",
  "/js/finance/app.js?release=20261212-aeris-launcher-plus-r2",
  "/js/finance/candidates.js?release=20261212-aeris-launcher-plus-r2",
  "/js/finance/disclosure.js?release=20261212-aeris-launcher-plus-r2",
  "/js/finance/notification-ledger.js?release=20261212-aeris-launcher-plus-r2",
  "/js/transfer/app.js?release=20261212-aeris-launcher-plus-r2",
  "/js/transfer/updates.js?release=20261212-aeris-launcher-plus-r2",
  "/js/language/achievements.js?release=20261212-aeris-launcher-plus-r2",
  "/js/language/history.js?release=20261212-aeris-launcher-plus-r2",
  "/js/language/pdf.js?release=20261212-aeris-launcher-plus-r2",
  "/js/language/mastery.js?release=20261212-aeris-launcher-plus-r2",
  "/js/language/mastery-state.js?release=20261212-aeris-launcher-plus-r2",
  "/js/language/mastery-journal.js?release=20261212-aeris-launcher-plus-r2",
  "/js/language/quiz.js?release=20261212-aeris-launcher-plus-r2",
  "/js/language/speech.js?release=20261212-aeris-launcher-plus-r2",
  "/js/language/speech-rate.js?release=20261212-aeris-launcher-plus-r2",
  "/js/language/sync-adapter.js?release=20261212-aeris-launcher-plus-r2",
  "/js/language/wrong-book.js?release=20261212-aeris-launcher-plus-r2",
  "/js/membership/account.js?release=20261212-aeris-launcher-plus-r2",
  "/js/membership/plans.js?release=20261212-aeris-launcher-plus-r2",
  "/js/membership/recharge.js?release=20261212-aeris-launcher-plus-r2",
  "/js/admin/formatters.js?release=20261212-aeris-launcher-plus-r2",
  "/tools.js?release=20261212-aeris-launcher-plus-r2",
  "/js/tools/catalog.js?release=20261212-aeris-launcher-plus-r2",
  "/js/tools/file.js?release=20261212-aeris-launcher-plus-r2",
  "/js/tools/image.js?release=20261212-aeris-launcher-plus-r2",
  "/js/tools/random.js?release=20261212-aeris-launcher-plus-r2",
  "/js/tools/runner.js?release=20261212-aeris-launcher-plus-r2",
  "/js/tools/temporary.js?release=20261212-aeris-launcher-plus-r2",
  "/js/tools/text.js?release=20261212-aeris-launcher-plus-r2",
  "/workflows.js?release=20261212-aeris-launcher-plus-r2",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261212-aeris-launcher-plus-r2",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261212-aeris-launcher-plus-r2", "/js/core/feature-console.js?release=20261212-aeris-launcher-plus-r2");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261212-aeris-launcher-plus-r2");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261212-aeris-launcher-plus-r2");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261212-aeris-launcher-plus-r2", "/js/core/home-widget-data.js?release=20261212-aeris-launcher-plus-r2");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261212-aeris-launcher-plus-r2");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261212-aeris-launcher-plus-r2", "/js/core/parked-rows.js?release=20261212-aeris-launcher-plus-r2", "/js/core/dashboard.js?release=20261212-aeris-launcher-plus-r2", "/js/finance/format.js?release=20261212-aeris-launcher-plus-r2", "/js/tools/digest-worker.js?release=20261212-aeris-launcher-plus-r2");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261212-aeris-launcher-plus-r2",
  "/js/language/wrong-review-sync.js?release=20261212-aeris-launcher-plus-r2",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261212-aeris-launcher-plus-r2"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261212-aeris-launcher-plus-r2", "/js/account/policy-page.js?release=20261212-aeris-launcher-plus-r2", "/js/account/policy-version.js?release=20261212-aeris-launcher-plus-r2", "/js/account/password-policy.js?release=20261212-aeris-launcher-plus-r2", "/js/account/password-fields.js?release=20261212-aeris-launcher-plus-r2"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261212-aeris-launcher-plus-r2", "/js/core/home-floating.js?release=20261212-aeris-launcher-plus-r2"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261212-aeris-launcher-plus-r2",
  "/js/tools/room-client.js?release=20261212-aeris-launcher-plus-r2",
  "/js/tools/room-crypto.js?release=20261212-aeris-launcher-plus-r2",
  "/js/tools/openpgp-6.3.3.js?release=20261212-aeris-launcher-plus-r2",
  "/js/tools/room.js?release=20261212-aeris-launcher-plus-r2",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261212-aeris-launcher-plus-r2",
  "/js/language/study-planner-view.js?release=20261212-aeris-launcher-plus-r2",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261212-aeris-launcher-plus-r2",
  "/share-entry.js?release=20261212-aeris-launcher-plus-r2",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "dc30ddc6ca0cda269a4b23a5c74936716dd907f1f304ab89cb01020c14e3930f",
  "/index.html": "dc30ddc6ca0cda269a4b23a5c74936716dd907f1f304ab89cb01020c14e3930f",
  "/styles.css?release=20261212-aeris-launcher-plus-r2": "2ff3d395eb27b4f61c1265008e234cea214d9747da637a42454ba7114d9f4910",
  "/product-ui.css?release=20261212-aeris-launcher-plus-r2": "18e499448d1947d31b2e4169637ce02f77f0d3a80fbfc8216959acd3fb10fa37",
  "/design-system.css?release=20261212-aeris-launcher-plus-r2": "c4758650a5c448e5b0ec798a480f2ebb3f49e0e7f4c82fb8728c60d71ec5b376",
  "/public-experience.css?release=20261212-aeris-launcher-plus-r2": "a0bfc98baba802433cba4c8439a056ab08b1273fbe32139f8341b05af2615b12",
  "/workspace-experience.css?release=20261212-aeris-launcher-plus-r2": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261212-aeris-launcher-plus-r2": "07b5e996f12cecc10ea6f05365303b3e5f50199a0efaa46ef4df6b7e94722976",
  "/changelog.js?release=20261212-aeris-launcher-plus-r2": "af28915ff271af53bd83fab45d9ff4069328fbdb0c7398a02dd532debcd84acd",
  "/learning-sync.js?release=20261212-aeris-launcher-plus-r2": "bfb8f0fb10e2d390f53eb6a092e7b7edd90081f2416fb52c0a5c8addcca4be24",
  "/app.js?release=20261212-aeris-launcher-plus-r2": "32872c3e26fb017792eeb880e8bcab6bcf7d6f46cd1a143e0d92a7f00050b845",
  "/js/core/api.js?release=20261212-aeris-launcher-plus-r2": "b9f22f2f1498165d76e22173310376c1b76abba143e1484b69029e50bb3dd4dc",
  "/js/core/changelog.js?release=20261212-aeris-launcher-plus-r2": "b10becacc9522639eaa79a55c50c33384372e1539f6815ddf28ece0db08819ec",
  "/js/core/capabilities.js?release=20261212-aeris-launcher-plus-r2": "01a07b545f76a18aa05b1c98589b093f0c4a30597d4acd5a7efc5c9ec1ef2b56",
  "/js/core/config.js?release=20261212-aeris-launcher-plus-r2": "f9944e35d67fa3ad58f81cc14f1eb8644e8cf539fc3bb74fcddc30164a740a2b",
  "/js/core/router.js?release=20261212-aeris-launcher-plus-r2": "f4c1e36bb1b2d55df597553491ea718f64b03e86babda3d0f442624dda11ca3d",
  "/js/core/session.js?release=20261212-aeris-launcher-plus-r2": "7cc329a9d38e11c7a9cb918c86baf77af41700e0b73b79a43cfe91d68c228e8d",
  "/js/core/storage.js?release=20261212-aeris-launcher-plus-r2": "08879c537e0308645e03264fae81fc842995e8fb0198d4c40529475d5dc0e1ba",
  "/js/core/ui.js?release=20261212-aeris-launcher-plus-r2": "f87d44cdf3689670d3cbf67f8062fba0504060859a0357e54452372145f44f37",
  "/js/core/design-system.js?release=20261212-aeris-launcher-plus-r2": "4a0a00ef10d100e26cb93a3768589e72c0b78e1996df991a69cf0feb6f0ab7c8",
  "/js/core/public-ui-policy.js?release=20261212-aeris-launcher-plus-r2": "0ba84e2ad06a282b2805d8eb5886c6fb2779439adb95a2a4d79ea4027898f823",
  "/js/core/download.js?release=20261212-aeris-launcher-plus-r2": "025de50a1c6aeab44b5494d21fc037eebaaf405eae769f64a1a2e9e826434359",
  "/js/core/perf.js?release=20261212-aeris-launcher-plus-r2": "add801f4828b3de5510cab3aa278b388ebbfe63ab940afeeb7de0954b4d58779",
  "/js/core/motion.js?release=20261212-aeris-launcher-plus-r2": "177ab5356475693f918fcad7427247a07ab0d5929d896f90f9ab93df92dbec1b",
  "/js/core/keyed-list.js?release=20261212-aeris-launcher-plus-r2": "00f6cace2862553136d59cf82d4d2e13349b62bb0b0d98b05dde1f58586753ce",
  "/js/core/public-experience.js?release=20261212-aeris-launcher-plus-r2": "59a2305d06ccdff7a647ae71c35f64e96f6caa737726aaf7279024c81d1a34f6",
  "/js/finance/app.js?release=20261212-aeris-launcher-plus-r2": "7733afa62198e839d461ec824da843f542b56994078bf61324129d6e948c2247",
  "/js/finance/candidates.js?release=20261212-aeris-launcher-plus-r2": "5969a65cd3756ea2d05df27f385892944d5bf1f5a7f017142c4d5ee630f51260",
  "/js/finance/disclosure.js?release=20261212-aeris-launcher-plus-r2": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261212-aeris-launcher-plus-r2": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261212-aeris-launcher-plus-r2": "da81a2ed1f49f91a33a308bdbe091fd1a0e1abe5f7d5c16d179ebe0467a15813",
  "/js/transfer/updates.js?release=20261212-aeris-launcher-plus-r2": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261212-aeris-launcher-plus-r2": "1703db144b5dbfb9d174ef510d67afc016a7a5d4eee5e4ae9f311139c9b66547",
  "/js/language/history.js?release=20261212-aeris-launcher-plus-r2": "c5590a677ebeb9608558d9f29d2f9063a3219dbb50fdd3f068f123d3649cb326",
  "/js/language/pdf.js?release=20261212-aeris-launcher-plus-r2": "59662916aade5334b395563d903780e757d714c36bc6dd0a48a3bb24fb5a17eb",
  "/js/language/mastery.js?release=20261212-aeris-launcher-plus-r2": "78f0ac951168a842b2aaba56a2c9365fae90e9c572cc80517538545aac30dfc4",
  "/js/language/mastery-state.js?release=20261212-aeris-launcher-plus-r2": "94dc4e4c9253a9d0fa8aed57ec81b3029926dd8642eec7b3edbbc5808edca478",
  "/js/language/mastery-journal.js?release=20261212-aeris-launcher-plus-r2": "a10aec75c0718fd3d35e2ac310ac61234aa57004c2c19e61e1f28012377631fc",
  "/js/language/quiz.js?release=20261212-aeris-launcher-plus-r2": "cd4546dc7e48876bac503c49e259267bde99b79ab0cf5565cb917c1ed031e3b0",
  "/js/language/speech.js?release=20261212-aeris-launcher-plus-r2": "a6c7ab6b03d7e8499abef932670e18e013f0e65cb1a4cf6192e67fe50541bf6c",
  "/js/language/speech-rate.js?release=20261212-aeris-launcher-plus-r2": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261212-aeris-launcher-plus-r2": "01e12d12a2fe6945597e3fa5c4b33b0b817d0d13db4ef576d46ae685d685d373",
  "/js/language/wrong-book.js?release=20261212-aeris-launcher-plus-r2": "8f266cf7d34420566aec70e0de4ef83572ed9905e518d38fe427b23833b5c1e0",
  "/js/membership/account.js?release=20261212-aeris-launcher-plus-r2": "1de5cf231066ad8f8b34607656357699f1ee30b53f7f81e697dc84547b2d3d8c",
  "/js/membership/plans.js?release=20261212-aeris-launcher-plus-r2": "3636e0bb273f9fb0443c97d0cac48d04d96d1252140cd174cf7661b6e2a5337a",
  "/js/membership/recharge.js?release=20261212-aeris-launcher-plus-r2": "b2e04cb1a4fdd788f3f5157a5924479389bb93ce4d382c05d525052448508c57",
  "/js/admin/formatters.js?release=20261212-aeris-launcher-plus-r2": "a9f836b1649a721af2df7d8d9100e10ebfc3cd5563d8de967db8178eca4f5ca9",
  "/tools.js?release=20261212-aeris-launcher-plus-r2": "5a571f211fc2742b6784bf83e050f4151242c440874d6b6bec30e7dbf4b28c77",
  "/js/tools/catalog.js?release=20261212-aeris-launcher-plus-r2": "7e25892a12662e167c89cc44e951739fcb69ae982813d335d106522caeef6381",
  "/js/tools/file.js?release=20261212-aeris-launcher-plus-r2": "4b8966f07b5d0a9dd92c36fcdcd2b2b293e0afca5008fabbdc00c99417ecbcc6",
  "/js/tools/image.js?release=20261212-aeris-launcher-plus-r2": "69fa96ef43664dfd4c6e47ad97c3250963adfcf2449d442ffa9c55aa6cd1cab2",
  "/js/tools/random.js?release=20261212-aeris-launcher-plus-r2": "5e3ab30d9a0d1bcf84879f8518b40304f960da5a20c7352ebac27a74cb5e1439",
  "/js/tools/runner.js?release=20261212-aeris-launcher-plus-r2": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261212-aeris-launcher-plus-r2": "00d807346ed025da0618c1da40c1973b613782660d888c6c12286a48ea310fa2",
  "/js/tools/text.js?release=20261212-aeris-launcher-plus-r2": "bcdb4b3af0547df0f6e32f97ae9534af1a0ef0fad3e88a3cba83d384ee2c7ec7",
  "/workflows.js?release=20261212-aeris-launcher-plus-r2": "58e929f75507ab76dbcaa941f6341d1ab176949943cbd92936f5cde9f421c905",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261212-aeris-launcher-plus-r2": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261212-aeris-launcher-plus-r2": "31e333baee56863658a49b8e15bd912cdd83e38f52bf854ad6b9403cfbf1ccb5",
  "/js/core/feature-console.js?release=20261212-aeris-launcher-plus-r2": "dce7a261f82a70bb2c449748a07fe2eb2ed6955f5af43ce19fa752bb639c2ccf",
  "/js/core/startup.js?release=20261212-aeris-launcher-plus-r2": "3b3fe2af83847cc6eb6357f29e5fa613b27936eca9c68d4630c4fcb99ceceb42",
  "/js/core/home-widget-layout.js?release=20261212-aeris-launcher-plus-r2": "63839fac62806858e25a1457666379836701d513f33a5600f2dd11bb0ccb3eaf",
  "/js/core/home-widgets.js?release=20261212-aeris-launcher-plus-r2": "4df489cea92062ef4f8b20de569b49946f1b1304b9c6bbd3d761bd96c58ac5e0",
  "/js/core/home-widget-data.js?release=20261212-aeris-launcher-plus-r2": "26d7dec47ff09fb418da86bcc97498fc9c0ace9ab03905fcd24687be1886707a",
  "/js/transfer/upload-part.js?release=20261212-aeris-launcher-plus-r2": "82fd99b7b2afa44d2d6f768dae44eb0c445e87583789d49ab12322c4b137b7a4",
  "/js/core/lazy-controller.js?release=20261212-aeris-launcher-plus-r2": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261212-aeris-launcher-plus-r2": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261212-aeris-launcher-plus-r2": "28f2db51f2af63b4a1187d2c7c83a9db84df8466df7c75a4da6565f2a4e464ec",
  "/js/finance/format.js?release=20261212-aeris-launcher-plus-r2": "4532982a531284b98978098ffa31bbe5feaea7afecbdf1ea80c6d3c19d949935",
  "/js/tools/digest-worker.js?release=20261212-aeris-launcher-plus-r2": "662166f981865ae194de556c2c8fe5c4a2927168b03410996d9bf9257337a227",
  "/js/language/wrong-review.js?release=20261212-aeris-launcher-plus-r2": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261212-aeris-launcher-plus-r2": "eeb7e4c9e3945d2655650f92aab3a5e2f0b5ff8de2097757bda47f748d89c46f",
  "/js/finance/money.js?release=20261212-aeris-launcher-plus-r2": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261212-aeris-launcher-plus-r2": "00e926af7a53b67d17ac8bef518aedaeda12f27bd426f3b951219476f28fdc6a",
  "/js/account/policy-page.js?release=20261212-aeris-launcher-plus-r2": "7d54511a956995afc6065f27ccac275dfb6657b3040f51d51ea4d8b8334562da",
  "/js/account/policy-version.js?release=20261212-aeris-launcher-plus-r2": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261212-aeris-launcher-plus-r2": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261212-aeris-launcher-plus-r2": "2e471e7bfd3991af75155a46c01d62c833cc3351c33f5da20ab519ffa3686452",
  "/js/core/home-preferences.js?release=20261212-aeris-launcher-plus-r2": "5b74641d136b4a700868cedf960d432945e2658060e2752ee96f04fe80e41046",
  "/js/core/home-floating.js?release=20261212-aeris-launcher-plus-r2": "063dec611085fee6440655dec02c43f1047364e97d7ce59c4c747a3e7cc7e11c",
  "/js/tools/room-store.js?release=20261212-aeris-launcher-plus-r2": "f22031adcba10236d8ce17b1d2686736385709f2d062e62bb135a4ed7f7b5c4a",
  "/js/tools/room-client.js?release=20261212-aeris-launcher-plus-r2": "83729b43e6ef75212cf3be41297394baab5e26ac5c58dd22b0d4e8ded77baf57",
  "/js/tools/room-crypto.js?release=20261212-aeris-launcher-plus-r2": "fb4e513616751245081d16835a65c823d4afa9f7e8c70b5038582343cae50978",
  "/js/tools/openpgp-6.3.3.js?release=20261212-aeris-launcher-plus-r2": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261212-aeris-launcher-plus-r2": "b40f6fd0c3c717a95958ae7d96a5a5265ffbd434a67f0cd34f51b876bdac7634",
  "/js/language/study-plan.js?release=20261212-aeris-launcher-plus-r2": "52bd8771f8008ef036ca9655af1c585f66812e57b1ef2fed5aec6826ac0338a7",
  "/js/language/study-planner-view.js?release=20261212-aeris-launcher-plus-r2": "5b02bcb9bcba5127766527178702067abcb4e5d8b55db341da1d3a298c360bda",
  "/js/tools/share-viewer.js?release=20261212-aeris-launcher-plus-r2": "66511400dba9ebc6869b12a5ce7391de0fc1ae39d2184849c0d4b43548e0a335",
  "/share-entry.js?release=20261212-aeris-launcher-plus-r2": "fbde54a60d2b0fdaabc7c3731b23637348cdc989e8c38a82a9afa96bc02ad9c5"
});
const PUBLICATION_HASH = "ee8648b243642185bbae3f66092104306479601ba8629eab437eb0c16a2dbed5";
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
