const CACHE = "wyj-shell-20261212-aeris-workflow42-es-modules";
const RELEASE = "20261212-aeris-workflow42";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261212-aeris-workflow42",
  "/product-ui.css?release=20261212-aeris-workflow42",
  "/design-system.css?release=20261212-aeris-workflow42",
  "/public-experience.css?release=20261212-aeris-workflow42",
  "/workspace-experience.css?release=20261212-aeris-workflow42",
  "/spatial-experience.css?release=20261212-aeris-workflow42",
  "/changelog.js?release=20261212-aeris-workflow42",
  "/learning-sync.js?release=20261212-aeris-workflow42",
  "/app.js?release=20261212-aeris-workflow42",
  "/js/core/api.js?release=20261212-aeris-workflow42",
  "/js/core/changelog.js?release=20261212-aeris-workflow42",
  "/js/core/capabilities.js?release=20261212-aeris-workflow42",
  "/js/core/config.js?release=20261212-aeris-workflow42",
  "/js/core/router.js?release=20261212-aeris-workflow42",
  "/js/core/session.js?release=20261212-aeris-workflow42",
  "/js/core/storage.js?release=20261212-aeris-workflow42",
  "/js/core/ui.js?release=20261212-aeris-workflow42",
  "/js/core/design-system.js?release=20261212-aeris-workflow42",
  "/js/core/public-ui-policy.js?release=20261212-aeris-workflow42",
  "/js/core/download.js?release=20261212-aeris-workflow42",
  "/js/core/perf.js?release=20261212-aeris-workflow42",
  "/js/core/motion.js?release=20261212-aeris-workflow42",
  "/js/core/keyed-list.js?release=20261212-aeris-workflow42",
  "/js/core/public-experience.js?release=20261212-aeris-workflow42",
  "/favicon.ico?release=20261212-aeris-workflow42",
  "/assets/brand/favicon-32.png?release=20261212-aeris-workflow42",
  "/assets/brand/apple-touch-icon.png?release=20261212-aeris-workflow42",
  "/assets/brand/aeris-maskable-512.png?release=20261212-aeris-workflow42",
  "/assets/brand/aeris-lockup.png?release=20261212-aeris-workflow42",
  "/icon-192.png?release=20261212-aeris-workflow42",
  "/icon-512.png?release=20261212-aeris-workflow42",
  "/js/finance/app.js?release=20261212-aeris-workflow42",
  "/js/finance/candidates.js?release=20261212-aeris-workflow42",
  "/js/finance/disclosure.js?release=20261212-aeris-workflow42",
  "/js/finance/notification-ledger.js?release=20261212-aeris-workflow42",
  "/js/transfer/app.js?release=20261212-aeris-workflow42",
  "/js/transfer/updates.js?release=20261212-aeris-workflow42",
  "/js/language/achievements.js?release=20261212-aeris-workflow42",
  "/js/language/history.js?release=20261212-aeris-workflow42",
  "/js/language/pdf.js?release=20261212-aeris-workflow42",
  "/js/language/mastery.js?release=20261212-aeris-workflow42",
  "/js/language/mastery-state.js?release=20261212-aeris-workflow42",
  "/js/language/mastery-journal.js?release=20261212-aeris-workflow42",
  "/js/language/quiz.js?release=20261212-aeris-workflow42",
  "/js/language/speech.js?release=20261212-aeris-workflow42",
  "/js/language/speech-rate.js?release=20261212-aeris-workflow42",
  "/js/language/sync-adapter.js?release=20261212-aeris-workflow42",
  "/js/language/wrong-book.js?release=20261212-aeris-workflow42",
  "/js/membership/account.js?release=20261212-aeris-workflow42",
  "/js/membership/plans.js?release=20261212-aeris-workflow42",
  "/js/membership/recharge.js?release=20261212-aeris-workflow42",
  "/js/admin/formatters.js?release=20261212-aeris-workflow42",
  "/tools.js?release=20261212-aeris-workflow42",
  "/js/tools/catalog.js?release=20261212-aeris-workflow42",
  "/js/tools/file.js?release=20261212-aeris-workflow42",
  "/js/tools/image.js?release=20261212-aeris-workflow42",
  "/js/tools/random.js?release=20261212-aeris-workflow42",
  "/js/tools/runner.js?release=20261212-aeris-workflow42",
  "/js/tools/temporary.js?release=20261212-aeris-workflow42",
  "/js/tools/text.js?release=20261212-aeris-workflow42",
  "/workflows.js?release=20261212-aeris-workflow42",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261212-aeris-workflow42",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261212-aeris-workflow42", "/js/core/feature-console.js?release=20261212-aeris-workflow42");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261212-aeris-workflow42");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261212-aeris-workflow42");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261212-aeris-workflow42", "/js/core/home-widget-data.js?release=20261212-aeris-workflow42");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261212-aeris-workflow42");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261212-aeris-workflow42", "/js/core/parked-rows.js?release=20261212-aeris-workflow42", "/js/core/dashboard.js?release=20261212-aeris-workflow42", "/js/finance/format.js?release=20261212-aeris-workflow42", "/js/tools/digest-worker.js?release=20261212-aeris-workflow42");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261212-aeris-workflow42",
  "/js/language/wrong-review-sync.js?release=20261212-aeris-workflow42",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261212-aeris-workflow42"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261212-aeris-workflow42", "/js/account/policy-page.js?release=20261212-aeris-workflow42", "/js/account/policy-version.js?release=20261212-aeris-workflow42", "/js/account/password-policy.js?release=20261212-aeris-workflow42", "/js/account/password-fields.js?release=20261212-aeris-workflow42"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261212-aeris-workflow42", "/js/core/home-floating.js?release=20261212-aeris-workflow42"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261212-aeris-workflow42",
  "/js/tools/room-client.js?release=20261212-aeris-workflow42",
  "/js/tools/room-crypto.js?release=20261212-aeris-workflow42",
  "/js/tools/openpgp-6.3.3.js?release=20261212-aeris-workflow42",
  "/js/tools/room.js?release=20261212-aeris-workflow42",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261212-aeris-workflow42",
  "/js/language/study-planner-view.js?release=20261212-aeris-workflow42",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261212-aeris-workflow42",
  "/share-entry.js?release=20261212-aeris-workflow42",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261212-aeris-workflow42"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261212-aeris-workflow42",
  "/js/tools/workflow-automation.js?release=20261212-aeris-workflow42",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "e2c49ad7a75d8688ddf0c87d72594f03cbfd7bbc14d923b27e605f82942c6074",
  "/index.html": "e2c49ad7a75d8688ddf0c87d72594f03cbfd7bbc14d923b27e605f82942c6074",
  "/styles.css?release=20261212-aeris-workflow42": "27759429a0f7710ab372c9a00c2dc7a767e887f907761bf92dcf52d75150eab5",
  "/product-ui.css?release=20261212-aeris-workflow42": "18e499448d1947d31b2e4169637ce02f77f0d3a80fbfc8216959acd3fb10fa37",
  "/design-system.css?release=20261212-aeris-workflow42": "c4758650a5c448e5b0ec798a480f2ebb3f49e0e7f4c82fb8728c60d71ec5b376",
  "/public-experience.css?release=20261212-aeris-workflow42": "1784854467e85e5d33dd8db2cc17becf27cdb5a9f78842144ea3dda165f874b0",
  "/workspace-experience.css?release=20261212-aeris-workflow42": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261212-aeris-workflow42": "6d6deb78ed3f2b2dca6399031b5791d17b698785fead60398a460c6e5e91a413",
  "/changelog.js?release=20261212-aeris-workflow42": "81e818b670653a2d6575c645e556ae2576dca7c1a14e35f65ec39574b43cdcd1",
  "/learning-sync.js?release=20261212-aeris-workflow42": "bfb8f0fb10e2d390f53eb6a092e7b7edd90081f2416fb52c0a5c8addcca4be24",
  "/app.js?release=20261212-aeris-workflow42": "af3847e66f9c87da8740485ae3c076c2767b403b24d055e2ac7d006299cb48fb",
  "/js/core/api.js?release=20261212-aeris-workflow42": "438119b9f0e0fe6aaf71770535bdbd55ea274c760d9a31fb9cdf7440e1be6df4",
  "/js/core/changelog.js?release=20261212-aeris-workflow42": "555881e04e12d9e2c5d6fa349e7185e9b4f00d510150515f405a7d0c01a068b5",
  "/js/core/capabilities.js?release=20261212-aeris-workflow42": "01a07b545f76a18aa05b1c98589b093f0c4a30597d4acd5a7efc5c9ec1ef2b56",
  "/js/core/config.js?release=20261212-aeris-workflow42": "119f8fe6ab16682e8d3508b144db4b435178f9cc46d66e62e04092152e47c2b6",
  "/js/core/router.js?release=20261212-aeris-workflow42": "f4c1e36bb1b2d55df597553491ea718f64b03e86babda3d0f442624dda11ca3d",
  "/js/core/session.js?release=20261212-aeris-workflow42": "acc5a855402b6ddbd5364d7e709f4531c1c18afa52a14fd6a4d5171edcc3ebdf",
  "/js/core/storage.js?release=20261212-aeris-workflow42": "08879c537e0308645e03264fae81fc842995e8fb0198d4c40529475d5dc0e1ba",
  "/js/core/ui.js?release=20261212-aeris-workflow42": "c38610bfa3c5373aebbf769819fdd91d4c4da5b0f8dfddf98a534d70fd9bdaba",
  "/js/core/design-system.js?release=20261212-aeris-workflow42": "4a0a00ef10d100e26cb93a3768589e72c0b78e1996df991a69cf0feb6f0ab7c8",
  "/js/core/public-ui-policy.js?release=20261212-aeris-workflow42": "0ba84e2ad06a282b2805d8eb5886c6fb2779439adb95a2a4d79ea4027898f823",
  "/js/core/download.js?release=20261212-aeris-workflow42": "a6d13a9613c56ea2aefbbb2a6cbceb88ef5d3bfd2eccf2af72dbf8121002b7da",
  "/js/core/perf.js?release=20261212-aeris-workflow42": "add801f4828b3de5510cab3aa278b388ebbfe63ab940afeeb7de0954b4d58779",
  "/js/core/motion.js?release=20261212-aeris-workflow42": "177ab5356475693f918fcad7427247a07ab0d5929d896f90f9ab93df92dbec1b",
  "/js/core/keyed-list.js?release=20261212-aeris-workflow42": "1e2511144d6710a374ff6c0ff8ba32bb9dd4c44c36930d2a902daf704c69eabd",
  "/js/core/public-experience.js?release=20261212-aeris-workflow42": "92f72f361edccf46ce29f4987829cdd0092ac119ae87f85e7a8bf11bf34d3bb6",
  "/js/finance/app.js?release=20261212-aeris-workflow42": "89d81a44dbd0738bec4d29d5e9e3e4e5ed99b014d07f5b29b58c8c046ffdc58f",
  "/js/finance/candidates.js?release=20261212-aeris-workflow42": "d04eaf9bdbdbfc46e3ad7dbeef07da86c12f4efad754c4eefc6047fbceefeb35",
  "/js/finance/disclosure.js?release=20261212-aeris-workflow42": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261212-aeris-workflow42": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261212-aeris-workflow42": "dcd1ef5f7662d4ef115528a0ce56b30c1db87fa6cdfcaa34af9001ed95c4d616",
  "/js/transfer/updates.js?release=20261212-aeris-workflow42": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261212-aeris-workflow42": "2f816c9177f15c29d8879918daadbdde169036540c8f7f276f686a5861b3c1c6",
  "/js/language/history.js?release=20261212-aeris-workflow42": "6a9e21d1e89096194ca141d1b60245e4a3965c10dc0746d99ac8e65d7ea7733e",
  "/js/language/pdf.js?release=20261212-aeris-workflow42": "59662916aade5334b395563d903780e757d714c36bc6dd0a48a3bb24fb5a17eb",
  "/js/language/mastery.js?release=20261212-aeris-workflow42": "af09a4ca7438396ca583da6eef06fa25cda9eb4007de41815cb9b4392722331b",
  "/js/language/mastery-state.js?release=20261212-aeris-workflow42": "94dc4e4c9253a9d0fa8aed57ec81b3029926dd8642eec7b3edbbc5808edca478",
  "/js/language/mastery-journal.js?release=20261212-aeris-workflow42": "3c18a8da6e5f3966bb5bb53a7ae25399e109d7e9bb970a971195414e79ce1dcb",
  "/js/language/quiz.js?release=20261212-aeris-workflow42": "cd4546dc7e48876bac503c49e259267bde99b79ab0cf5565cb917c1ed031e3b0",
  "/js/language/speech.js?release=20261212-aeris-workflow42": "a6c7ab6b03d7e8499abef932670e18e013f0e65cb1a4cf6192e67fe50541bf6c",
  "/js/language/speech-rate.js?release=20261212-aeris-workflow42": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261212-aeris-workflow42": "10905ac87c01ced0a54734bf54d0f543104ccf315bc26ac2591a9ae6ac657aac",
  "/js/language/wrong-book.js?release=20261212-aeris-workflow42": "51856750912c12dcd41684de41dda26dfd78bf92321a711aff703d3ac77fe025",
  "/js/membership/account.js?release=20261212-aeris-workflow42": "1de5cf231066ad8f8b34607656357699f1ee30b53f7f81e697dc84547b2d3d8c",
  "/js/membership/plans.js?release=20261212-aeris-workflow42": "3636e0bb273f9fb0443c97d0cac48d04d96d1252140cd174cf7661b6e2a5337a",
  "/js/membership/recharge.js?release=20261212-aeris-workflow42": "b2e04cb1a4fdd788f3f5157a5924479389bb93ce4d382c05d525052448508c57",
  "/js/admin/formatters.js?release=20261212-aeris-workflow42": "a9f836b1649a721af2df7d8d9100e10ebfc3cd5563d8de967db8178eca4f5ca9",
  "/tools.js?release=20261212-aeris-workflow42": "c0644245c6b18cb03b9a35cc72253cb179727bdfa1a64d7991abb6c76348bad0",
  "/js/tools/catalog.js?release=20261212-aeris-workflow42": "7e25892a12662e167c89cc44e951739fcb69ae982813d335d106522caeef6381",
  "/js/tools/file.js?release=20261212-aeris-workflow42": "9184a86a3dc41994223d73c6cdecf554fb2bcb58b03749a6806b3c125b6ab06d",
  "/js/tools/image.js?release=20261212-aeris-workflow42": "6291d433fa8eb42d8022ec5058dc4c445eeb93986d7f821d627c511d5b524654",
  "/js/tools/random.js?release=20261212-aeris-workflow42": "5e3ab30d9a0d1bcf84879f8518b40304f960da5a20c7352ebac27a74cb5e1439",
  "/js/tools/runner.js?release=20261212-aeris-workflow42": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261212-aeris-workflow42": "00d807346ed025da0618c1da40c1973b613782660d888c6c12286a48ea310fa2",
  "/js/tools/text.js?release=20261212-aeris-workflow42": "f83bdc13854973f021150831ba2134d85aa8c0504fa0b7926a4e2e25a7f51096",
  "/workflows.js?release=20261212-aeris-workflow42": "4c4f7c51325f6e88f149ba99eea38e2246e95c677be5be6dcefbe97b05115c4b",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261212-aeris-workflow42": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261212-aeris-workflow42": "0c8ff97cb11c8352e3c9b5a59483968648240e27dcc97f4187af77b21ad2959e",
  "/js/core/feature-console.js?release=20261212-aeris-workflow42": "8681b2bfd4d0e484c125f4efeb72745790d09e7b6ef1d0f50e066e8de27f87c3",
  "/js/core/startup.js?release=20261212-aeris-workflow42": "3b3fe2af83847cc6eb6357f29e5fa613b27936eca9c68d4630c4fcb99ceceb42",
  "/js/core/home-widget-layout.js?release=20261212-aeris-workflow42": "63839fac62806858e25a1457666379836701d513f33a5600f2dd11bb0ccb3eaf",
  "/js/core/home-widgets.js?release=20261212-aeris-workflow42": "13163f39fbb150438f4aef944b8c3b10afcead071187d50e75673f6ec9718aa5",
  "/js/core/home-widget-data.js?release=20261212-aeris-workflow42": "26d7dec47ff09fb418da86bcc97498fc9c0ace9ab03905fcd24687be1886707a",
  "/js/transfer/upload-part.js?release=20261212-aeris-workflow42": "82fd99b7b2afa44d2d6f768dae44eb0c445e87583789d49ab12322c4b137b7a4",
  "/js/core/lazy-controller.js?release=20261212-aeris-workflow42": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261212-aeris-workflow42": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261212-aeris-workflow42": "27ec04fa11c6cc20c87b889f39bb29f329646ec7fe8973930a92f2b4fa61107f",
  "/js/finance/format.js?release=20261212-aeris-workflow42": "cc3b14da84a4881ce95da1bb484b6009417d5490c58f58a3371198d8442fb9e2",
  "/js/tools/digest-worker.js?release=20261212-aeris-workflow42": "6cd6e17fd055bb64b35d5773e6c084105e80e7a37ed78986edd0f4ba90cee1f0",
  "/js/language/wrong-review.js?release=20261212-aeris-workflow42": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261212-aeris-workflow42": "3d7e7e96d0f004357d3fe1bf803cf7f69f4cdc0464ff4c2164e598f1737aa5df",
  "/js/finance/money.js?release=20261212-aeris-workflow42": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261212-aeris-workflow42": "5ee3d3b0fbf6351cc91ad240194d013dcc9b8ed11879ca54f1c59fca09f54ecf",
  "/js/account/policy-page.js?release=20261212-aeris-workflow42": "7d54511a956995afc6065f27ccac275dfb6657b3040f51d51ea4d8b8334562da",
  "/js/account/policy-version.js?release=20261212-aeris-workflow42": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261212-aeris-workflow42": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261212-aeris-workflow42": "629468fda90a6603dc07d9e4bd81a111ba2edb08faf40f206cfc2fbb469af090",
  "/js/core/home-preferences.js?release=20261212-aeris-workflow42": "5f23f18c2d9ffd2760d215127af86bc380aff8a567145dba0578cc1eac7fa240",
  "/js/core/home-floating.js?release=20261212-aeris-workflow42": "d30f0c9a0335db49252dc3494f169be6a1e0ce4f491ccac035763d0face60ea1",
  "/js/tools/room-store.js?release=20261212-aeris-workflow42": "f22031adcba10236d8ce17b1d2686736385709f2d062e62bb135a4ed7f7b5c4a",
  "/js/tools/room-client.js?release=20261212-aeris-workflow42": "15c38d3e2726be904a280b96ffb4626f38e0820530a518672bd750a98c510f05",
  "/js/tools/room-crypto.js?release=20261212-aeris-workflow42": "f595e0e6c289a94b01ff7319f0e5c910a9cdca1170401f438fc3b857b1fbd07d",
  "/js/tools/openpgp-6.3.3.js?release=20261212-aeris-workflow42": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261212-aeris-workflow42": "ff8961181c9a4257e8a30cd3515166ebccaddcb6e62c9fbff419ce39d2d4c1b0",
  "/js/language/study-plan.js?release=20261212-aeris-workflow42": "52bd8771f8008ef036ca9655af1c585f66812e57b1ef2fed5aec6826ac0338a7",
  "/js/language/study-planner-view.js?release=20261212-aeris-workflow42": "2ed30ad5453f1a4c26be0c8dd7268742953abe1975bb87c3bb81205fc0bbe95c",
  "/js/tools/share-viewer.js?release=20261212-aeris-workflow42": "e68a5133b5aa07ecea75c8159f9ab21a8a3e60d4c2563e5ab5bb146d0ddff074",
  "/share-entry.js?release=20261212-aeris-workflow42": "da31224cbd72307229404fbcb8aab87b1940b666ad370c4ae31c18427daaa34b",
  "/js/language/pk.js?release=20261212-aeris-workflow42": "263564fa255aa1a16228ec56547e435e16d8f7eae286049a18f9421044372ee7",
  "/js/tools/workflow-rule.js?release=20261212-aeris-workflow42": "d07ed449085de3e468e4b1ee7873c40fde8b126204472e79b3102fb98221830f",
  "/js/tools/workflow-automation.js?release=20261212-aeris-workflow42": "68eaacaec9744898e5d0982005522bef468cb1445d02846df42642f3f490bede"
});
const PUBLICATION_HASH = "3254ff30bb897e06d5b925e0be751a63e6081be975e08126c3662ccc416739f0";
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
