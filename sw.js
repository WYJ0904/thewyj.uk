const CACHE = "wyj-shell-20261213-aeris-admin-console-v2-es-modules";
const RELEASE = "20261213-aeris-admin-console-v2";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261213-aeris-admin-console-v2",
  "/product-ui.css?release=20261213-aeris-admin-console-v2",
  "/design-system.css?release=20261213-aeris-admin-console-v2",
  "/public-experience.css?release=20261213-aeris-admin-console-v2",
  "/workspace-experience.css?release=20261213-aeris-admin-console-v2",
  "/spatial-experience.css?release=20261213-aeris-admin-console-v2",
  "/changelog.js?release=20261213-aeris-admin-console-v2",
  "/learning-sync.js?release=20261213-aeris-admin-console-v2",
  "/app.js?release=20261213-aeris-admin-console-v2",
  "/js/core/api.js?release=20261213-aeris-admin-console-v2",
  "/js/core/changelog.js?release=20261213-aeris-admin-console-v2",
  "/js/core/capabilities.js?release=20261213-aeris-admin-console-v2",
  "/js/core/config.js?release=20261213-aeris-admin-console-v2",
  "/js/core/router.js?release=20261213-aeris-admin-console-v2",
  "/js/core/session.js?release=20261213-aeris-admin-console-v2",
  "/js/core/storage.js?release=20261213-aeris-admin-console-v2",
  "/js/core/ui.js?release=20261213-aeris-admin-console-v2",
  "/js/core/design-system.js?release=20261213-aeris-admin-console-v2",
  "/js/core/public-ui-policy.js?release=20261213-aeris-admin-console-v2",
  "/js/core/download.js?release=20261213-aeris-admin-console-v2",
  "/js/core/perf.js?release=20261213-aeris-admin-console-v2",
  "/js/core/motion.js?release=20261213-aeris-admin-console-v2",
  "/js/core/keyed-list.js?release=20261213-aeris-admin-console-v2",
  "/js/core/public-experience.js?release=20261213-aeris-admin-console-v2",
  "/favicon.ico?release=20261213-aeris-admin-console-v2",
  "/assets/brand/favicon-32.png?release=20261213-aeris-admin-console-v2",
  "/assets/brand/apple-touch-icon.png?release=20261213-aeris-admin-console-v2",
  "/assets/brand/aeris-maskable-512.png?release=20261213-aeris-admin-console-v2",
  "/assets/brand/aeris-lockup.png?release=20261213-aeris-admin-console-v2",
  "/icon-192.png?release=20261213-aeris-admin-console-v2",
  "/icon-512.png?release=20261213-aeris-admin-console-v2",
  "/js/finance/app.js?release=20261213-aeris-admin-console-v2",
  "/js/finance/candidates.js?release=20261213-aeris-admin-console-v2",
  "/js/finance/disclosure.js?release=20261213-aeris-admin-console-v2",
  "/js/finance/notification-ledger.js?release=20261213-aeris-admin-console-v2",
  "/js/transfer/app.js?release=20261213-aeris-admin-console-v2",
  "/js/transfer/updates.js?release=20261213-aeris-admin-console-v2",
  "/js/language/achievements.js?release=20261213-aeris-admin-console-v2",
  "/js/language/history.js?release=20261213-aeris-admin-console-v2",
  "/js/language/pdf.js?release=20261213-aeris-admin-console-v2",
  "/js/language/mastery.js?release=20261213-aeris-admin-console-v2",
  "/js/language/mastery-state.js?release=20261213-aeris-admin-console-v2",
  "/js/language/mastery-journal.js?release=20261213-aeris-admin-console-v2",
  "/js/language/quiz.js?release=20261213-aeris-admin-console-v2",
  "/js/language/speech.js?release=20261213-aeris-admin-console-v2",
  "/js/language/speech-rate.js?release=20261213-aeris-admin-console-v2",
  "/js/language/sync-adapter.js?release=20261213-aeris-admin-console-v2",
  "/js/language/wrong-book.js?release=20261213-aeris-admin-console-v2",
  "/js/membership/account.js?release=20261213-aeris-admin-console-v2",
  "/js/membership/plans.js?release=20261213-aeris-admin-console-v2",
  "/js/membership/recharge.js?release=20261213-aeris-admin-console-v2",
  "/js/admin/formatters.js?release=20261213-aeris-admin-console-v2",
  "/tools.js?release=20261213-aeris-admin-console-v2",
  "/js/tools/catalog.js?release=20261213-aeris-admin-console-v2",
  "/js/tools/file.js?release=20261213-aeris-admin-console-v2",
  "/js/tools/image.js?release=20261213-aeris-admin-console-v2",
  "/js/tools/random.js?release=20261213-aeris-admin-console-v2",
  "/js/tools/runner.js?release=20261213-aeris-admin-console-v2",
  "/js/tools/temporary.js?release=20261213-aeris-admin-console-v2",
  "/js/tools/text.js?release=20261213-aeris-admin-console-v2",
  "/workflows.js?release=20261213-aeris-admin-console-v2",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261213-aeris-admin-console-v2",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261213-aeris-admin-console-v2", "/js/core/feature-console.js?release=20261213-aeris-admin-console-v2");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261213-aeris-admin-console-v2");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261213-aeris-admin-console-v2");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261213-aeris-admin-console-v2", "/js/core/home-widget-data.js?release=20261213-aeris-admin-console-v2");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261213-aeris-admin-console-v2");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261213-aeris-admin-console-v2", "/js/core/parked-rows.js?release=20261213-aeris-admin-console-v2", "/js/core/dashboard.js?release=20261213-aeris-admin-console-v2", "/js/finance/format.js?release=20261213-aeris-admin-console-v2", "/js/tools/digest-worker.js?release=20261213-aeris-admin-console-v2");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261213-aeris-admin-console-v2",
  "/js/language/wrong-review-sync.js?release=20261213-aeris-admin-console-v2",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261213-aeris-admin-console-v2"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261213-aeris-admin-console-v2", "/js/account/policy-page.js?release=20261213-aeris-admin-console-v2", "/js/account/policy-version.js?release=20261213-aeris-admin-console-v2", "/js/account/password-policy.js?release=20261213-aeris-admin-console-v2", "/js/account/password-fields.js?release=20261213-aeris-admin-console-v2"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261213-aeris-admin-console-v2", "/js/core/home-floating.js?release=20261213-aeris-admin-console-v2"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261213-aeris-admin-console-v2",
  "/js/tools/room-client.js?release=20261213-aeris-admin-console-v2",
  "/js/tools/room-crypto.js?release=20261213-aeris-admin-console-v2",
  "/js/tools/room-media.js?release=20261213-aeris-admin-console-v2",
  "/js/tools/openpgp-6.3.3.js?release=20261213-aeris-admin-console-v2",
  "/js/tools/room.js?release=20261213-aeris-admin-console-v2",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261213-aeris-admin-console-v2",
  "/js/language/study-planner-view.js?release=20261213-aeris-admin-console-v2",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261213-aeris-admin-console-v2",
  "/share-entry.js?release=20261213-aeris-admin-console-v2",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261213-aeris-admin-console-v2"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261213-aeris-admin-console-v2",
  "/js/tools/workflow-automation.js?release=20261213-aeris-admin-console-v2",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "fbc24c81f8f3599472370d2fdb5a2867337bee0a3ba3657d809b1ad25c6c8c90",
  "/index.html": "fbc24c81f8f3599472370d2fdb5a2867337bee0a3ba3657d809b1ad25c6c8c90",
  "/styles.css?release=20261213-aeris-admin-console-v2": "27759429a0f7710ab372c9a00c2dc7a767e887f907761bf92dcf52d75150eab5",
  "/product-ui.css?release=20261213-aeris-admin-console-v2": "18e499448d1947d31b2e4169637ce02f77f0d3a80fbfc8216959acd3fb10fa37",
  "/design-system.css?release=20261213-aeris-admin-console-v2": "9631b62c791866c2933fcef9fdd3c7cc24b000bd33fb04a3ef6361b2b517c46f",
  "/public-experience.css?release=20261213-aeris-admin-console-v2": "b7c0781ccd1155ee293e6c151c4b68dfbfecf117f5b35a5e64dd1891d8118095",
  "/workspace-experience.css?release=20261213-aeris-admin-console-v2": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261213-aeris-admin-console-v2": "ad9b1574cf1609e9372d408fcf51d6e69d2f3f792a7b1ee11d6c34e3c6064aa5",
  "/changelog.js?release=20261213-aeris-admin-console-v2": "e010614b3888d1df52864a56aeba54aa645a01197cec6a3a5500d842e72da66d",
  "/learning-sync.js?release=20261213-aeris-admin-console-v2": "bfb8f0fb10e2d390f53eb6a092e7b7edd90081f2416fb52c0a5c8addcca4be24",
  "/app.js?release=20261213-aeris-admin-console-v2": "ef0a756fe15ee1e6cd8321a6a4626dee4d196394660d0474da0444beef429d33",
  "/js/core/api.js?release=20261213-aeris-admin-console-v2": "e010d2b8598ee324ce62962e439665be7d1ae08fe19c8f7a84932fa9a5822278",
  "/js/core/changelog.js?release=20261213-aeris-admin-console-v2": "26121146747d380232bed7e5f099a7bf6da1a396e0e84798fa5ec0047d9ee902",
  "/js/core/capabilities.js?release=20261213-aeris-admin-console-v2": "01a07b545f76a18aa05b1c98589b093f0c4a30597d4acd5a7efc5c9ec1ef2b56",
  "/js/core/config.js?release=20261213-aeris-admin-console-v2": "94984bf6250b87452384ef5bd80b3a53bb6b9e533f1cd4eb0421382617f328a4",
  "/js/core/router.js?release=20261213-aeris-admin-console-v2": "f4c1e36bb1b2d55df597553491ea718f64b03e86babda3d0f442624dda11ca3d",
  "/js/core/session.js?release=20261213-aeris-admin-console-v2": "d23eee21591e2d8c5f2735ed624a44ba466d6f643c9f8b0392713acc4b1052e7",
  "/js/core/storage.js?release=20261213-aeris-admin-console-v2": "08879c537e0308645e03264fae81fc842995e8fb0198d4c40529475d5dc0e1ba",
  "/js/core/ui.js?release=20261213-aeris-admin-console-v2": "6a0427d5bd49ffddb91cc2febb87cce03229759e3b66de379cace0b35ad2b1da",
  "/js/core/design-system.js?release=20261213-aeris-admin-console-v2": "d0409ad55d178e25f49483434c3b63805dd6a6449cf272de96402ebce09c7cce",
  "/js/core/public-ui-policy.js?release=20261213-aeris-admin-console-v2": "0ba84e2ad06a282b2805d8eb5886c6fb2779439adb95a2a4d79ea4027898f823",
  "/js/core/download.js?release=20261213-aeris-admin-console-v2": "a6d13a9613c56ea2aefbbb2a6cbceb88ef5d3bfd2eccf2af72dbf8121002b7da",
  "/js/core/perf.js?release=20261213-aeris-admin-console-v2": "add801f4828b3de5510cab3aa278b388ebbfe63ab940afeeb7de0954b4d58779",
  "/js/core/motion.js?release=20261213-aeris-admin-console-v2": "1bfa4f0c0444b3d907571ce7141302de31e3522690ec12fb5ae0d6371df1c2fd",
  "/js/core/keyed-list.js?release=20261213-aeris-admin-console-v2": "b83adbb584332db69ed6b5d4c4b991bbad1ee8208e85c23c4783cc438a8cdea7",
  "/js/core/public-experience.js?release=20261213-aeris-admin-console-v2": "cd2a8035d0f497523b5a4cddc7cb272c18b2b807c784b3a53db364475edd6f72",
  "/js/finance/app.js?release=20261213-aeris-admin-console-v2": "5714892ca6775f9edd62092af3d1f42f18840290f20993bed851664a6ac294b1",
  "/js/finance/candidates.js?release=20261213-aeris-admin-console-v2": "c5e8b895d97e362898ab7e9b181c38d8f1f3a9b28a4c04d63539a317ea6e168d",
  "/js/finance/disclosure.js?release=20261213-aeris-admin-console-v2": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261213-aeris-admin-console-v2": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261213-aeris-admin-console-v2": "3d80bfc51ea2a04beee9f43736850384b944e54ebe9eae7c91071e821007d352",
  "/js/transfer/updates.js?release=20261213-aeris-admin-console-v2": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261213-aeris-admin-console-v2": "9c9d92980029b25f88cd9912d0e04574c3ec747180af8acd42a06ca7c9dc43cc",
  "/js/language/history.js?release=20261213-aeris-admin-console-v2": "33a94df42af41c328f7686eecef93595757e01834cc96436a93014b401c3933d",
  "/js/language/pdf.js?release=20261213-aeris-admin-console-v2": "59662916aade5334b395563d903780e757d714c36bc6dd0a48a3bb24fb5a17eb",
  "/js/language/mastery.js?release=20261213-aeris-admin-console-v2": "ad576981602210f217b6267700368cf0192d43a759b75d9ffa6cea67cbf32e04",
  "/js/language/mastery-state.js?release=20261213-aeris-admin-console-v2": "94dc4e4c9253a9d0fa8aed57ec81b3029926dd8642eec7b3edbbc5808edca478",
  "/js/language/mastery-journal.js?release=20261213-aeris-admin-console-v2": "0b39776d3c7f0d170d14ba0a90d3ac39ceefc38677ec0dad01626974f169aac3",
  "/js/language/quiz.js?release=20261213-aeris-admin-console-v2": "cd4546dc7e48876bac503c49e259267bde99b79ab0cf5565cb917c1ed031e3b0",
  "/js/language/speech.js?release=20261213-aeris-admin-console-v2": "a6c7ab6b03d7e8499abef932670e18e013f0e65cb1a4cf6192e67fe50541bf6c",
  "/js/language/speech-rate.js?release=20261213-aeris-admin-console-v2": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261213-aeris-admin-console-v2": "5ce9cef50fac664ac92625da51097f8a6769e6243fea19bb26597d797eb3b3bd",
  "/js/language/wrong-book.js?release=20261213-aeris-admin-console-v2": "55a92d0f713f721cbcc6413425fa2f711dd115c2e68bb33679af93c8e4b68913",
  "/js/membership/account.js?release=20261213-aeris-admin-console-v2": "1de5cf231066ad8f8b34607656357699f1ee30b53f7f81e697dc84547b2d3d8c",
  "/js/membership/plans.js?release=20261213-aeris-admin-console-v2": "3636e0bb273f9fb0443c97d0cac48d04d96d1252140cd174cf7661b6e2a5337a",
  "/js/membership/recharge.js?release=20261213-aeris-admin-console-v2": "b2e04cb1a4fdd788f3f5157a5924479389bb93ce4d382c05d525052448508c57",
  "/js/admin/formatters.js?release=20261213-aeris-admin-console-v2": "1a800a362c1cbf02485f1aecad9b199693674e044e4a6244952e4b0e2ce70481",
  "/tools.js?release=20261213-aeris-admin-console-v2": "5dcab25a105875ac44c3700d9551870d7d9bd5f05b6940d17eea966d732da606",
  "/js/tools/catalog.js?release=20261213-aeris-admin-console-v2": "7e25892a12662e167c89cc44e951739fcb69ae982813d335d106522caeef6381",
  "/js/tools/file.js?release=20261213-aeris-admin-console-v2": "7bb480296632f3335e1c8b643c8d1c9c98aff5ed884194c2021fa06b73e92009",
  "/js/tools/image.js?release=20261213-aeris-admin-console-v2": "52ab50ff923b3917a3b0bd299175f8b91711536176ac8cd9c35cc4195d676720",
  "/js/tools/random.js?release=20261213-aeris-admin-console-v2": "5e3ab30d9a0d1bcf84879f8518b40304f960da5a20c7352ebac27a74cb5e1439",
  "/js/tools/runner.js?release=20261213-aeris-admin-console-v2": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261213-aeris-admin-console-v2": "00d807346ed025da0618c1da40c1973b613782660d888c6c12286a48ea310fa2",
  "/js/tools/text.js?release=20261213-aeris-admin-console-v2": "da840b09111c896c7be937c93e8818742bc376fc1c6120a420bba4687576605e",
  "/workflows.js?release=20261213-aeris-admin-console-v2": "6130b6ba804b6ed31acca5bd3b5a70520c347627d5f536b100db72f7d55e2137",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261213-aeris-admin-console-v2": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261213-aeris-admin-console-v2": "da32115f649ac35698c43d309203cb47140589a7196e4e51a8e97c47e14393ab",
  "/js/core/feature-console.js?release=20261213-aeris-admin-console-v2": "6258a3b15a5141859f3ee7482362af28e7b26c042b10e22de4ed99e2ff097001",
  "/js/core/startup.js?release=20261213-aeris-admin-console-v2": "3b3fe2af83847cc6eb6357f29e5fa613b27936eca9c68d4630c4fcb99ceceb42",
  "/js/core/home-widget-layout.js?release=20261213-aeris-admin-console-v2": "63839fac62806858e25a1457666379836701d513f33a5600f2dd11bb0ccb3eaf",
  "/js/core/home-widgets.js?release=20261213-aeris-admin-console-v2": "793b03ff432855aeae3c0288756c74c14e747eac0a817350567e12eabe33b0bc",
  "/js/core/home-widget-data.js?release=20261213-aeris-admin-console-v2": "26d7dec47ff09fb418da86bcc97498fc9c0ace9ab03905fcd24687be1886707a",
  "/js/transfer/upload-part.js?release=20261213-aeris-admin-console-v2": "82fd99b7b2afa44d2d6f768dae44eb0c445e87583789d49ab12322c4b137b7a4",
  "/js/core/lazy-controller.js?release=20261213-aeris-admin-console-v2": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261213-aeris-admin-console-v2": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261213-aeris-admin-console-v2": "b13ca2ef30c0456091da655c0c975a8d3c1d578416c77cc9ffe22bc2beeb735b",
  "/js/finance/format.js?release=20261213-aeris-admin-console-v2": "6cf63970575947b482d9a0fb4d48dd11c9a2e549c3d5582659107c8b8aed3a64",
  "/js/tools/digest-worker.js?release=20261213-aeris-admin-console-v2": "e8c496f5158baa25466f3d96a89876759195a59a05553e310bfab6d9cd31e9f8",
  "/js/language/wrong-review.js?release=20261213-aeris-admin-console-v2": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261213-aeris-admin-console-v2": "1b79539d2a67842fd250df5215a73af2127cac10b4a4f441592e04898573461f",
  "/js/finance/money.js?release=20261213-aeris-admin-console-v2": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261213-aeris-admin-console-v2": "2c900be4c40cbb5ed9f93586b95d368306b0e0a3c2435d3a929be03554bf112b",
  "/js/account/policy-page.js?release=20261213-aeris-admin-console-v2": "7d54511a956995afc6065f27ccac275dfb6657b3040f51d51ea4d8b8334562da",
  "/js/account/policy-version.js?release=20261213-aeris-admin-console-v2": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261213-aeris-admin-console-v2": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261213-aeris-admin-console-v2": "e3ef4181bd5d306324d44c6b8b34e1f850ae86d2b2797860d09980aad2cefc13",
  "/js/core/home-preferences.js?release=20261213-aeris-admin-console-v2": "4f6478ae215f63215fb2f64a2abfe8169f80ac572f83ae8d5af3e39f6bd3ba19",
  "/js/core/home-floating.js?release=20261213-aeris-admin-console-v2": "80bf2c147f89d4e4a3b21b4abb328437ed368231915d700018d5a5804e4bb098",
  "/js/tools/room-store.js?release=20261213-aeris-admin-console-v2": "2715b04aa668705b5ee0878e1cc3c8f0b0932f2a9fe2be1d20184a8e98c45801",
  "/js/tools/room-client.js?release=20261213-aeris-admin-console-v2": "33d8b443aebc29556e7935bb5671639147271e121ab6a2bcf9850b13c7859438",
  "/js/tools/room-crypto.js?release=20261213-aeris-admin-console-v2": "eae3c33e3b117511eeadbf7bff8a8e3467c270bac93e916549b54690e31c77f8",
  "/js/tools/room-media.js?release=20261213-aeris-admin-console-v2": "fc14d0b2e4f15d9297ef9b69008be2bf976b34ca607f2ae71ea04511c4ad03ae",
  "/js/tools/openpgp-6.3.3.js?release=20261213-aeris-admin-console-v2": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261213-aeris-admin-console-v2": "3cdb426af8a8ad272e5cd6205856d6a3166aa6a56114200f994540ea7bfcd0d1",
  "/js/language/study-plan.js?release=20261213-aeris-admin-console-v2": "52bd8771f8008ef036ca9655af1c585f66812e57b1ef2fed5aec6826ac0338a7",
  "/js/language/study-planner-view.js?release=20261213-aeris-admin-console-v2": "df8b138bd0c4ad8f9398ae9b1a33335444aaf9fa7a9e9c256a890b26e1669542",
  "/js/tools/share-viewer.js?release=20261213-aeris-admin-console-v2": "f031946c44c63ba2e5e02592d29830cdd18ed9a713fa6a5a2400951d8730c4b1",
  "/share-entry.js?release=20261213-aeris-admin-console-v2": "46ea6fb69109081a97c540312dc4834fc9b0840e9f4178e1aaa1568de2d16aaa",
  "/js/language/pk.js?release=20261213-aeris-admin-console-v2": "f2fce0e9b4c3b6dada5d0323b2894780dd15e134b3b73e239c2dc969d157fe35",
  "/js/tools/workflow-rule.js?release=20261213-aeris-admin-console-v2": "d07ed449085de3e468e4b1ee7873c40fde8b126204472e79b3102fb98221830f",
  "/js/tools/workflow-automation.js?release=20261213-aeris-admin-console-v2": "7ce233d521a937c962dd2f307324c26fba78df3662c8301a307ca2b0e1ebdaae"
});
const PUBLICATION_HASH = "92fc68efafe82c3ce62a9dcf66bd818cb1c3f3677c1197e97c6fb9863bf05147";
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

async function shellRelease(response, shared = false) {
  const text = await response.clone().text();
  const source = shared
    ? text.match(/\ssrc=["'](\/share-entry\.js\?[^"']+)["']/)?.[1]
    : text.match(/\ssrc=["'](\/app\.js\?[^"']+)["']/)?.[1];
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
          // Pages rewrites these documents per request. Only the original
          // app shell can match /index.html's immutable publication digest.
          const shared = url.pathname === '/transfer' || url.pathname.startsWith('/share/');
          const release = await shellRelease(response, shared);
          if (release) observedShellReleases.add(release);
          if (!shared && release === RELEASE) {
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
