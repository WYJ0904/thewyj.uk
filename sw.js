const CACHE = "wyj-shell-20261212-aeris-feedback43-es-modules";
const RELEASE = "20261212-aeris-feedback43";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261212-aeris-feedback43",
  "/product-ui.css?release=20261212-aeris-feedback43",
  "/design-system.css?release=20261212-aeris-feedback43",
  "/public-experience.css?release=20261212-aeris-feedback43",
  "/workspace-experience.css?release=20261212-aeris-feedback43",
  "/spatial-experience.css?release=20261212-aeris-feedback43",
  "/changelog.js?release=20261212-aeris-feedback43",
  "/learning-sync.js?release=20261212-aeris-feedback43",
  "/app.js?release=20261212-aeris-feedback43",
  "/js/core/api.js?release=20261212-aeris-feedback43",
  "/js/core/changelog.js?release=20261212-aeris-feedback43",
  "/js/core/capabilities.js?release=20261212-aeris-feedback43",
  "/js/core/config.js?release=20261212-aeris-feedback43",
  "/js/core/router.js?release=20261212-aeris-feedback43",
  "/js/core/session.js?release=20261212-aeris-feedback43",
  "/js/core/storage.js?release=20261212-aeris-feedback43",
  "/js/core/ui.js?release=20261212-aeris-feedback43",
  "/js/core/design-system.js?release=20261212-aeris-feedback43",
  "/js/core/public-ui-policy.js?release=20261212-aeris-feedback43",
  "/js/core/download.js?release=20261212-aeris-feedback43",
  "/js/core/perf.js?release=20261212-aeris-feedback43",
  "/js/core/motion.js?release=20261212-aeris-feedback43",
  "/js/core/keyed-list.js?release=20261212-aeris-feedback43",
  "/js/core/public-experience.js?release=20261212-aeris-feedback43",
  "/favicon.ico?release=20261212-aeris-feedback43",
  "/assets/brand/favicon-32.png?release=20261212-aeris-feedback43",
  "/assets/brand/apple-touch-icon.png?release=20261212-aeris-feedback43",
  "/assets/brand/aeris-maskable-512.png?release=20261212-aeris-feedback43",
  "/assets/brand/aeris-lockup.png?release=20261212-aeris-feedback43",
  "/icon-192.png?release=20261212-aeris-feedback43",
  "/icon-512.png?release=20261212-aeris-feedback43",
  "/js/finance/app.js?release=20261212-aeris-feedback43",
  "/js/finance/candidates.js?release=20261212-aeris-feedback43",
  "/js/finance/disclosure.js?release=20261212-aeris-feedback43",
  "/js/finance/notification-ledger.js?release=20261212-aeris-feedback43",
  "/js/transfer/app.js?release=20261212-aeris-feedback43",
  "/js/transfer/updates.js?release=20261212-aeris-feedback43",
  "/js/language/achievements.js?release=20261212-aeris-feedback43",
  "/js/language/history.js?release=20261212-aeris-feedback43",
  "/js/language/pdf.js?release=20261212-aeris-feedback43",
  "/js/language/mastery.js?release=20261212-aeris-feedback43",
  "/js/language/mastery-state.js?release=20261212-aeris-feedback43",
  "/js/language/mastery-journal.js?release=20261212-aeris-feedback43",
  "/js/language/quiz.js?release=20261212-aeris-feedback43",
  "/js/language/speech.js?release=20261212-aeris-feedback43",
  "/js/language/speech-rate.js?release=20261212-aeris-feedback43",
  "/js/language/sync-adapter.js?release=20261212-aeris-feedback43",
  "/js/language/wrong-book.js?release=20261212-aeris-feedback43",
  "/js/membership/account.js?release=20261212-aeris-feedback43",
  "/js/membership/plans.js?release=20261212-aeris-feedback43",
  "/js/membership/recharge.js?release=20261212-aeris-feedback43",
  "/js/admin/formatters.js?release=20261212-aeris-feedback43",
  "/tools.js?release=20261212-aeris-feedback43",
  "/js/tools/catalog.js?release=20261212-aeris-feedback43",
  "/js/tools/file.js?release=20261212-aeris-feedback43",
  "/js/tools/image.js?release=20261212-aeris-feedback43",
  "/js/tools/random.js?release=20261212-aeris-feedback43",
  "/js/tools/runner.js?release=20261212-aeris-feedback43",
  "/js/tools/temporary.js?release=20261212-aeris-feedback43",
  "/js/tools/text.js?release=20261212-aeris-feedback43",
  "/workflows.js?release=20261212-aeris-feedback43",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261212-aeris-feedback43",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261212-aeris-feedback43", "/js/core/feature-console.js?release=20261212-aeris-feedback43");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261212-aeris-feedback43");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261212-aeris-feedback43");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261212-aeris-feedback43", "/js/core/home-widget-data.js?release=20261212-aeris-feedback43");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261212-aeris-feedback43");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261212-aeris-feedback43", "/js/core/parked-rows.js?release=20261212-aeris-feedback43", "/js/core/dashboard.js?release=20261212-aeris-feedback43", "/js/finance/format.js?release=20261212-aeris-feedback43", "/js/tools/digest-worker.js?release=20261212-aeris-feedback43");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261212-aeris-feedback43",
  "/js/language/wrong-review-sync.js?release=20261212-aeris-feedback43",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261212-aeris-feedback43"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261212-aeris-feedback43", "/js/account/policy-page.js?release=20261212-aeris-feedback43", "/js/account/policy-version.js?release=20261212-aeris-feedback43", "/js/account/password-policy.js?release=20261212-aeris-feedback43", "/js/account/password-fields.js?release=20261212-aeris-feedback43"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261212-aeris-feedback43", "/js/core/home-floating.js?release=20261212-aeris-feedback43"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261212-aeris-feedback43",
  "/js/tools/room-client.js?release=20261212-aeris-feedback43",
  "/js/tools/room-crypto.js?release=20261212-aeris-feedback43",
  "/js/tools/room-media.js?release=20261212-aeris-feedback43",
  "/js/tools/openpgp-6.3.3.js?release=20261212-aeris-feedback43",
  "/js/tools/room.js?release=20261212-aeris-feedback43",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261212-aeris-feedback43",
  "/js/language/study-planner-view.js?release=20261212-aeris-feedback43",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261212-aeris-feedback43",
  "/share-entry.js?release=20261212-aeris-feedback43",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261212-aeris-feedback43"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261212-aeris-feedback43",
  "/js/tools/workflow-automation.js?release=20261212-aeris-feedback43",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "c93e6cf433ffbecd86ef907f794109f3d23454880b8d4dc38c6808d108636a64",
  "/index.html": "c93e6cf433ffbecd86ef907f794109f3d23454880b8d4dc38c6808d108636a64",
  "/styles.css?release=20261212-aeris-feedback43": "27759429a0f7710ab372c9a00c2dc7a767e887f907761bf92dcf52d75150eab5",
  "/product-ui.css?release=20261212-aeris-feedback43": "18e499448d1947d31b2e4169637ce02f77f0d3a80fbfc8216959acd3fb10fa37",
  "/design-system.css?release=20261212-aeris-feedback43": "c4758650a5c448e5b0ec798a480f2ebb3f49e0e7f4c82fb8728c60d71ec5b376",
  "/public-experience.css?release=20261212-aeris-feedback43": "b7c0781ccd1155ee293e6c151c4b68dfbfecf117f5b35a5e64dd1891d8118095",
  "/workspace-experience.css?release=20261212-aeris-feedback43": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261212-aeris-feedback43": "e880253d0dba5bc885caac67ee53c29835985cb163da68c1384704c40354c0e2",
  "/changelog.js?release=20261212-aeris-feedback43": "d5e65dbb1c984021876dd1ae641dc2d53964b1f3a3d637ade2985f6b43b535f7",
  "/learning-sync.js?release=20261212-aeris-feedback43": "bfb8f0fb10e2d390f53eb6a092e7b7edd90081f2416fb52c0a5c8addcca4be24",
  "/app.js?release=20261212-aeris-feedback43": "ae05aa9666f26db7f731a7f47502dd5ba33ad31d4ec10a056b7ba2df21841a23",
  "/js/core/api.js?release=20261212-aeris-feedback43": "206bc7ca273f8da069c648b86e9ae9f3b762249745906a2faa01f521a8b30714",
  "/js/core/changelog.js?release=20261212-aeris-feedback43": "c4818c2b24657e79a6f3ccf6b255b59814bd75b78b904f065e0588576b83e0f1",
  "/js/core/capabilities.js?release=20261212-aeris-feedback43": "01a07b545f76a18aa05b1c98589b093f0c4a30597d4acd5a7efc5c9ec1ef2b56",
  "/js/core/config.js?release=20261212-aeris-feedback43": "91cb96d88177e10b475d40bcf0ef283905c628b4767fb15038c3999d819fb055",
  "/js/core/router.js?release=20261212-aeris-feedback43": "f4c1e36bb1b2d55df597553491ea718f64b03e86babda3d0f442624dda11ca3d",
  "/js/core/session.js?release=20261212-aeris-feedback43": "8a54b003d41d08031ebd3f9d59989a4ca764fde32d77b5bcd8636e851eeede63",
  "/js/core/storage.js?release=20261212-aeris-feedback43": "08879c537e0308645e03264fae81fc842995e8fb0198d4c40529475d5dc0e1ba",
  "/js/core/ui.js?release=20261212-aeris-feedback43": "3037251142712b2bc0d017c25796212c2bade2895bf508d880ba8222e1f405b7",
  "/js/core/design-system.js?release=20261212-aeris-feedback43": "4bc0f7b0780053527f03f7063f36fb59691f8f51574edefc9afadb8f0448d760",
  "/js/core/public-ui-policy.js?release=20261212-aeris-feedback43": "0ba84e2ad06a282b2805d8eb5886c6fb2779439adb95a2a4d79ea4027898f823",
  "/js/core/download.js?release=20261212-aeris-feedback43": "a6d13a9613c56ea2aefbbb2a6cbceb88ef5d3bfd2eccf2af72dbf8121002b7da",
  "/js/core/perf.js?release=20261212-aeris-feedback43": "add801f4828b3de5510cab3aa278b388ebbfe63ab940afeeb7de0954b4d58779",
  "/js/core/motion.js?release=20261212-aeris-feedback43": "177ab5356475693f918fcad7427247a07ab0d5929d896f90f9ab93df92dbec1b",
  "/js/core/keyed-list.js?release=20261212-aeris-feedback43": "4787db9f687e297676d9b46da941144c0417f961a71e5ab0c8f76c73ff75c524",
  "/js/core/public-experience.js?release=20261212-aeris-feedback43": "26f1c25dcd329375a6a5affa8af33e3fe27f06094d4b3c7caec7124f2032e2cb",
  "/js/finance/app.js?release=20261212-aeris-feedback43": "2ac03e2168a7d10c64b778cf676ad46bd7f5ddc72d0286f30e4b5dcfa9c482da",
  "/js/finance/candidates.js?release=20261212-aeris-feedback43": "db4820c45a4de072d83ab39093f4122275acdb187bfc42795286e7213c9f2924",
  "/js/finance/disclosure.js?release=20261212-aeris-feedback43": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261212-aeris-feedback43": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261212-aeris-feedback43": "a7b61a13d0ee8b2b8a179f6f95a0524b3d17c4af6baf62235c4afae338b3e959",
  "/js/transfer/updates.js?release=20261212-aeris-feedback43": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261212-aeris-feedback43": "892a69710da34a627a355723e90bd6ac3fc918d42ac6aaf24e789a64a551838a",
  "/js/language/history.js?release=20261212-aeris-feedback43": "f4750d904c17bf3daa1032443dadb6a4f4ba8c7be06f016d8dd2a541c871947f",
  "/js/language/pdf.js?release=20261212-aeris-feedback43": "59662916aade5334b395563d903780e757d714c36bc6dd0a48a3bb24fb5a17eb",
  "/js/language/mastery.js?release=20261212-aeris-feedback43": "d3855942fb630713b6b05fb5bb3f1656ae6bd05c5ff595a2f00129dc74c113ce",
  "/js/language/mastery-state.js?release=20261212-aeris-feedback43": "94dc4e4c9253a9d0fa8aed57ec81b3029926dd8642eec7b3edbbc5808edca478",
  "/js/language/mastery-journal.js?release=20261212-aeris-feedback43": "0c8ac87057cb6b6f4238dda1f60f36318ad81e542167302a59b466316e232931",
  "/js/language/quiz.js?release=20261212-aeris-feedback43": "cd4546dc7e48876bac503c49e259267bde99b79ab0cf5565cb917c1ed031e3b0",
  "/js/language/speech.js?release=20261212-aeris-feedback43": "a6c7ab6b03d7e8499abef932670e18e013f0e65cb1a4cf6192e67fe50541bf6c",
  "/js/language/speech-rate.js?release=20261212-aeris-feedback43": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261212-aeris-feedback43": "bbc5ad55c935599a9304869312a558b7d18545ba41513787b88b8ae9d9c08b2e",
  "/js/language/wrong-book.js?release=20261212-aeris-feedback43": "04dab9d98dba4150ffcbdf9a7faecdeac7da2ed6eb0a55d86d0df9b55d19625a",
  "/js/membership/account.js?release=20261212-aeris-feedback43": "1de5cf231066ad8f8b34607656357699f1ee30b53f7f81e697dc84547b2d3d8c",
  "/js/membership/plans.js?release=20261212-aeris-feedback43": "3636e0bb273f9fb0443c97d0cac48d04d96d1252140cd174cf7661b6e2a5337a",
  "/js/membership/recharge.js?release=20261212-aeris-feedback43": "b2e04cb1a4fdd788f3f5157a5924479389bb93ce4d382c05d525052448508c57",
  "/js/admin/formatters.js?release=20261212-aeris-feedback43": "a9f836b1649a721af2df7d8d9100e10ebfc3cd5563d8de967db8178eca4f5ca9",
  "/tools.js?release=20261212-aeris-feedback43": "0ae7ddd11e3974a6b2082583cfe250d25d336365ee433e971a88e50f0de3bc13",
  "/js/tools/catalog.js?release=20261212-aeris-feedback43": "7e25892a12662e167c89cc44e951739fcb69ae982813d335d106522caeef6381",
  "/js/tools/file.js?release=20261212-aeris-feedback43": "a4985d5d3698c350b4c42cf0e82b6b0a8538295f9ca0ceeb2de8be14a4b8bbc5",
  "/js/tools/image.js?release=20261212-aeris-feedback43": "0400dc447c9a2e5387a25b11e7457903b442a14ae0278baf83ac7593bccb1411",
  "/js/tools/random.js?release=20261212-aeris-feedback43": "5e3ab30d9a0d1bcf84879f8518b40304f960da5a20c7352ebac27a74cb5e1439",
  "/js/tools/runner.js?release=20261212-aeris-feedback43": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261212-aeris-feedback43": "00d807346ed025da0618c1da40c1973b613782660d888c6c12286a48ea310fa2",
  "/js/tools/text.js?release=20261212-aeris-feedback43": "9d58d475c15559ff7045414992958236880b1f29656847db71d18a79b3c828d5",
  "/workflows.js?release=20261212-aeris-feedback43": "e56a5ef81281f2dd852109197c9b48c713c8e0793397baed5b8458a8b44c6887",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261212-aeris-feedback43": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261212-aeris-feedback43": "fef62a8660fa54c9789bcb98415102c039a5dd9098897cb9a03848f0246eb217",
  "/js/core/feature-console.js?release=20261212-aeris-feedback43": "5728c5e6a3f6da4de6d9839a3d843d4963f6f4a3f84e090fa2ea9a8086a3f4c9",
  "/js/core/startup.js?release=20261212-aeris-feedback43": "3b3fe2af83847cc6eb6357f29e5fa613b27936eca9c68d4630c4fcb99ceceb42",
  "/js/core/home-widget-layout.js?release=20261212-aeris-feedback43": "63839fac62806858e25a1457666379836701d513f33a5600f2dd11bb0ccb3eaf",
  "/js/core/home-widgets.js?release=20261212-aeris-feedback43": "8edb759cc20d9841f6250548c7f748cd33512f00b2e34138b4e5e5efbbf4e9a4",
  "/js/core/home-widget-data.js?release=20261212-aeris-feedback43": "26d7dec47ff09fb418da86bcc97498fc9c0ace9ab03905fcd24687be1886707a",
  "/js/transfer/upload-part.js?release=20261212-aeris-feedback43": "82fd99b7b2afa44d2d6f768dae44eb0c445e87583789d49ab12322c4b137b7a4",
  "/js/core/lazy-controller.js?release=20261212-aeris-feedback43": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261212-aeris-feedback43": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261212-aeris-feedback43": "7e435adc226aeb2e282d87931f4315a6a8ccfd480f5075eb81b7b19c078ce256",
  "/js/finance/format.js?release=20261212-aeris-feedback43": "16e26bf0fef3a1e5e46603b6295005823f923c3792f59d64e98b661244a3dfdd",
  "/js/tools/digest-worker.js?release=20261212-aeris-feedback43": "c34c0e4b43b349ac32033284cbdbc89522deb912859448c84210fe0f23fcaa38",
  "/js/language/wrong-review.js?release=20261212-aeris-feedback43": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261212-aeris-feedback43": "fc7c4e4660467194989e58b78f7c054e5389457b6ec9374ffe076f662ac8f4ed",
  "/js/finance/money.js?release=20261212-aeris-feedback43": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261212-aeris-feedback43": "57ab2d0c30c656492ff4d164b402757dc70e17843f5e6b256fbd4a129fd4c96b",
  "/js/account/policy-page.js?release=20261212-aeris-feedback43": "7d54511a956995afc6065f27ccac275dfb6657b3040f51d51ea4d8b8334562da",
  "/js/account/policy-version.js?release=20261212-aeris-feedback43": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261212-aeris-feedback43": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261212-aeris-feedback43": "44b975a3fa73224dd9916770c621d30381af8cf2b2a0918802d6aa999ffb07cd",
  "/js/core/home-preferences.js?release=20261212-aeris-feedback43": "08e222a68ce3791c1209d1ace901706f4a1bf9b85c2293384822e39aaecafcd4",
  "/js/core/home-floating.js?release=20261212-aeris-feedback43": "537ba9663f98e4aa6a56d5d3655a0a405f0fde5d751f4fe8885709a046007fd0",
  "/js/tools/room-store.js?release=20261212-aeris-feedback43": "2715b04aa668705b5ee0878e1cc3c8f0b0932f2a9fe2be1d20184a8e98c45801",
  "/js/tools/room-client.js?release=20261212-aeris-feedback43": "92871f5ff5690e6dae871e86861250911a88cbedbb2f7ebc5209f5c792fbbb05",
  "/js/tools/room-crypto.js?release=20261212-aeris-feedback43": "ae6937421e09020e1c0959231fa5e9cb190e08d362b5a644b68b9457e0494e7b",
  "/js/tools/room-media.js?release=20261212-aeris-feedback43": "508617f975c90a4ab54219f18f4f4e492d2d50818da411250b99e23688f70602",
  "/js/tools/openpgp-6.3.3.js?release=20261212-aeris-feedback43": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261212-aeris-feedback43": "e4e0acd7836ea7742ac6d74c3b668b3516279a090ff7b3c88a8096245da4b835",
  "/js/language/study-plan.js?release=20261212-aeris-feedback43": "52bd8771f8008ef036ca9655af1c585f66812e57b1ef2fed5aec6826ac0338a7",
  "/js/language/study-planner-view.js?release=20261212-aeris-feedback43": "2e60c78b89312c55279a1a8450a76dcf5634baa0d4fe7f21e5b2b97fc432cc19",
  "/js/tools/share-viewer.js?release=20261212-aeris-feedback43": "8f500f226965b404af5eb1cde687fed7e1bd67a88a06a24a7ce93343140bf6a2",
  "/share-entry.js?release=20261212-aeris-feedback43": "d3b7d1b1a4bc7c1cebd99f097636ee312a7b2e0a55f8d1314e10578a23387045",
  "/js/language/pk.js?release=20261212-aeris-feedback43": "6219536a40805dce7a36c63cbf3b55bd97283eae94eb2bd11e1058a932dc448f",
  "/js/tools/workflow-rule.js?release=20261212-aeris-feedback43": "d07ed449085de3e468e4b1ee7873c40fde8b126204472e79b3102fb98221830f",
  "/js/tools/workflow-automation.js?release=20261212-aeris-feedback43": "39aeb182f7d3e24703369b0fd1fc7094cbb60914b462e4f3c12597da70a68c25"
});
const PUBLICATION_HASH = "f8d6dc55e6c665971a07e01aed2dd00e04f223eaa9640b304a9b73faf44e62d5";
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
