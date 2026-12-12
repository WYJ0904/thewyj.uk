const CACHE = "wyj-shell-20261212-aeris-study-planner40-es-modules";
const RELEASE = "20261212-aeris-study-planner40";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261212-aeris-study-planner40",
  "/product-ui.css?release=20261212-aeris-study-planner40",
  "/design-system.css?release=20261212-aeris-study-planner40",
  "/public-experience.css?release=20261212-aeris-study-planner40",
  "/workspace-experience.css?release=20261212-aeris-study-planner40",
  "/spatial-experience.css?release=20261212-aeris-study-planner40",
  "/changelog.js?release=20261212-aeris-study-planner40",
  "/learning-sync.js?release=20261212-aeris-study-planner40",
  "/app.js?release=20261212-aeris-study-planner40",
  "/js/core/api.js?release=20261212-aeris-study-planner40",
  "/js/core/changelog.js?release=20261212-aeris-study-planner40",
  "/js/core/capabilities.js?release=20261212-aeris-study-planner40",
  "/js/core/config.js?release=20261212-aeris-study-planner40",
  "/js/core/router.js?release=20261212-aeris-study-planner40",
  "/js/core/session.js?release=20261212-aeris-study-planner40",
  "/js/core/storage.js?release=20261212-aeris-study-planner40",
  "/js/core/ui.js?release=20261212-aeris-study-planner40",
  "/js/core/design-system.js?release=20261212-aeris-study-planner40",
  "/js/core/public-ui-policy.js?release=20261212-aeris-study-planner40",
  "/js/core/download.js?release=20261212-aeris-study-planner40",
  "/js/core/perf.js?release=20261212-aeris-study-planner40",
  "/js/core/motion.js?release=20261212-aeris-study-planner40",
  "/js/core/keyed-list.js?release=20261212-aeris-study-planner40",
  "/js/core/public-experience.js?release=20261212-aeris-study-planner40",
  "/favicon.ico?release=20261212-aeris-study-planner40",
  "/assets/brand/favicon-32.png?release=20261212-aeris-study-planner40",
  "/assets/brand/apple-touch-icon.png?release=20261212-aeris-study-planner40",
  "/assets/brand/aeris-maskable-512.png?release=20261212-aeris-study-planner40",
  "/assets/brand/aeris-lockup.png?release=20261212-aeris-study-planner40",
  "/icon-192.png?release=20261212-aeris-study-planner40",
  "/icon-512.png?release=20261212-aeris-study-planner40",
  "/js/finance/app.js?release=20261212-aeris-study-planner40",
  "/js/finance/candidates.js?release=20261212-aeris-study-planner40",
  "/js/finance/disclosure.js?release=20261212-aeris-study-planner40",
  "/js/finance/notification-ledger.js?release=20261212-aeris-study-planner40",
  "/js/transfer/app.js?release=20261212-aeris-study-planner40",
  "/js/transfer/updates.js?release=20261212-aeris-study-planner40",
  "/js/language/achievements.js?release=20261212-aeris-study-planner40",
  "/js/language/history.js?release=20261212-aeris-study-planner40",
  "/js/language/pdf.js?release=20261212-aeris-study-planner40",
  "/js/language/mastery.js?release=20261212-aeris-study-planner40",
  "/js/language/mastery-state.js?release=20261212-aeris-study-planner40",
  "/js/language/mastery-journal.js?release=20261212-aeris-study-planner40",
  "/js/language/quiz.js?release=20261212-aeris-study-planner40",
  "/js/language/speech.js?release=20261212-aeris-study-planner40",
  "/js/language/speech-rate.js?release=20261212-aeris-study-planner40",
  "/js/language/sync-adapter.js?release=20261212-aeris-study-planner40",
  "/js/language/wrong-book.js?release=20261212-aeris-study-planner40",
  "/js/membership/account.js?release=20261212-aeris-study-planner40",
  "/js/membership/plans.js?release=20261212-aeris-study-planner40",
  "/js/membership/recharge.js?release=20261212-aeris-study-planner40",
  "/js/admin/formatters.js?release=20261212-aeris-study-planner40",
  "/tools.js?release=20261212-aeris-study-planner40",
  "/js/tools/catalog.js?release=20261212-aeris-study-planner40",
  "/js/tools/file.js?release=20261212-aeris-study-planner40",
  "/js/tools/image.js?release=20261212-aeris-study-planner40",
  "/js/tools/random.js?release=20261212-aeris-study-planner40",
  "/js/tools/runner.js?release=20261212-aeris-study-planner40",
  "/js/tools/temporary.js?release=20261212-aeris-study-planner40",
  "/js/tools/text.js?release=20261212-aeris-study-planner40",
  "/workflows.js?release=20261212-aeris-study-planner40",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261212-aeris-study-planner40",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261212-aeris-study-planner40", "/js/core/feature-console.js?release=20261212-aeris-study-planner40");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261212-aeris-study-planner40");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261212-aeris-study-planner40");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261212-aeris-study-planner40", "/js/core/home-widget-data.js?release=20261212-aeris-study-planner40");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261212-aeris-study-planner40");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261212-aeris-study-planner40", "/js/core/parked-rows.js?release=20261212-aeris-study-planner40", "/js/core/dashboard.js?release=20261212-aeris-study-planner40", "/js/finance/format.js?release=20261212-aeris-study-planner40", "/js/tools/digest-worker.js?release=20261212-aeris-study-planner40");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261212-aeris-study-planner40",
  "/js/language/wrong-review-sync.js?release=20261212-aeris-study-planner40",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261212-aeris-study-planner40"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261212-aeris-study-planner40", "/js/account/policy-page.js?release=20261212-aeris-study-planner40", "/js/account/policy-version.js?release=20261212-aeris-study-planner40", "/js/account/password-policy.js?release=20261212-aeris-study-planner40", "/js/account/password-fields.js?release=20261212-aeris-study-planner40"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261212-aeris-study-planner40", "/js/core/home-floating.js?release=20261212-aeris-study-planner40"];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261212-aeris-study-planner40",
  "/js/language/study-planner-view.js?release=20261212-aeris-study-planner40",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261212-aeris-study-planner40",
  "/js/tools/share-entry.js?release=20261212-aeris-study-planner40",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK40_SHELL, ...TASK39_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "8bd377177c4424774a278bc11fa53f7bed58c769d0c6e7ce1f64ba211e739d31",
  "/index.html": "8bd377177c4424774a278bc11fa53f7bed58c769d0c6e7ce1f64ba211e739d31",
  "/styles.css?release=20261212-aeris-study-planner40": "2ff3d395eb27b4f61c1265008e234cea214d9747da637a42454ba7114d9f4910",
  "/product-ui.css?release=20261212-aeris-study-planner40": "3b33cb722ff38e457176173c814263229ec6b9df34da0be4c1f7d633680a1814",
  "/design-system.css?release=20261212-aeris-study-planner40": "1cdb62d8d4601c591713d04ebe9912fbbe0f4a1a975201f505dee007538b6142",
  "/public-experience.css?release=20261212-aeris-study-planner40": "df45b008db34db67270d3aebffecbb02dbf648d6b8de57c3979cfe38f431f571",
  "/workspace-experience.css?release=20261212-aeris-study-planner40": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261212-aeris-study-planner40": "9dcd9cf1b93bec798c282399a7c7e17fab2f40e91242adbc54d372354d5edd84",
  "/changelog.js?release=20261212-aeris-study-planner40": "a2afae935322c1c293c317f69ba84b8b86023ff0ee536f33d3f71145766ebc56",
  "/learning-sync.js?release=20261212-aeris-study-planner40": "bfb8f0fb10e2d390f53eb6a092e7b7edd90081f2416fb52c0a5c8addcca4be24",
  "/app.js?release=20261212-aeris-study-planner40": "eff2e63fe7f27af8ba0a826fe3ca8486f70f256fcce0b83f2f547784965c215e",
  "/js/core/api.js?release=20261212-aeris-study-planner40": "337bce870e9b8c118462f08476f84afab27b827f6246cf9524a33f2fae1de40a",
  "/js/core/changelog.js?release=20261212-aeris-study-planner40": "3b4160dd8b46955cb8b6d551a3eb589f7e51b6d25852c9e32f735aef169cbb69",
  "/js/core/capabilities.js?release=20261212-aeris-study-planner40": "01a07b545f76a18aa05b1c98589b093f0c4a30597d4acd5a7efc5c9ec1ef2b56",
  "/js/core/config.js?release=20261212-aeris-study-planner40": "bfd18ac1ae07d671a2e8844fb0f0674d8102dbb8f3fcc25a8d5c7fafbe1cd534",
  "/js/core/router.js?release=20261212-aeris-study-planner40": "f4c1e36bb1b2d55df597553491ea718f64b03e86babda3d0f442624dda11ca3d",
  "/js/core/session.js?release=20261212-aeris-study-planner40": "ab9c47397c0b592c2d91b15de8539e83fbb3702c2ab3818a5a1ec2480594e777",
  "/js/core/storage.js?release=20261212-aeris-study-planner40": "08879c537e0308645e03264fae81fc842995e8fb0198d4c40529475d5dc0e1ba",
  "/js/core/ui.js?release=20261212-aeris-study-planner40": "b935f33aec77f4386a02a44d461ac79493ff9fcaa26a423de38d9bc591b5be5b",
  "/js/core/design-system.js?release=20261212-aeris-study-planner40": "a6406a195992cbf807fa0ebc283beddabc8406557722fa79784f9483da996855",
  "/js/core/public-ui-policy.js?release=20261212-aeris-study-planner40": "0ba84e2ad06a282b2805d8eb5886c6fb2779439adb95a2a4d79ea4027898f823",
  "/js/core/download.js?release=20261212-aeris-study-planner40": "74f6e124985edae142f0d636f07e25711e74ad2bd738a449ec5f20f82882c0fe",
  "/js/core/perf.js?release=20261212-aeris-study-planner40": "add801f4828b3de5510cab3aa278b388ebbfe63ab940afeeb7de0954b4d58779",
  "/js/core/motion.js?release=20261212-aeris-study-planner40": "177ab5356475693f918fcad7427247a07ab0d5929d896f90f9ab93df92dbec1b",
  "/js/core/keyed-list.js?release=20261212-aeris-study-planner40": "a9567c82c9c298a800860732005ea8b42b2cf138c82a9b552f6618e12881bbde",
  "/js/core/public-experience.js?release=20261212-aeris-study-planner40": "5ec4c3a868996dc5062d38a494805c38d289f4a88a02d48aaa4817e1ba334a03",
  "/js/finance/app.js?release=20261212-aeris-study-planner40": "a6b0301efc4eaf403cae64de05c8fca52a9a6b09fd11c81d9c709776c4a64127",
  "/js/finance/candidates.js?release=20261212-aeris-study-planner40": "f5b3e62334f7c4f9ec1418f40d2530d1ff4ef943717c1d25f2808c6bbb3ad115",
  "/js/finance/disclosure.js?release=20261212-aeris-study-planner40": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261212-aeris-study-planner40": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261212-aeris-study-planner40": "56c73d08a9ae28981daf8d8e1a39fdb09f633e0f5f171017557ff4bfaa8a5fbf",
  "/js/transfer/updates.js?release=20261212-aeris-study-planner40": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261212-aeris-study-planner40": "c982ed80812dd6d809b6ccc293205bc282dcfab1c15d9cebb1f59837a125f516",
  "/js/language/history.js?release=20261212-aeris-study-planner40": "f914ef5801dee303762a997efd184d2f781c5895d665b67199469aceaa9f5816",
  "/js/language/pdf.js?release=20261212-aeris-study-planner40": "59662916aade5334b395563d903780e757d714c36bc6dd0a48a3bb24fb5a17eb",
  "/js/language/mastery.js?release=20261212-aeris-study-planner40": "fc2032e35c5fd1321303cf39aadf04ef383160c0f83e5b0a5b32587fe6fb78e7",
  "/js/language/mastery-state.js?release=20261212-aeris-study-planner40": "94dc4e4c9253a9d0fa8aed57ec81b3029926dd8642eec7b3edbbc5808edca478",
  "/js/language/mastery-journal.js?release=20261212-aeris-study-planner40": "c5004d6fd911b336ddf3ff037a4669ab72b325cab643569ef3fd2867e5870420",
  "/js/language/quiz.js?release=20261212-aeris-study-planner40": "cd4546dc7e48876bac503c49e259267bde99b79ab0cf5565cb917c1ed031e3b0",
  "/js/language/speech.js?release=20261212-aeris-study-planner40": "a6c7ab6b03d7e8499abef932670e18e013f0e65cb1a4cf6192e67fe50541bf6c",
  "/js/language/speech-rate.js?release=20261212-aeris-study-planner40": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261212-aeris-study-planner40": "edd5848fff3a9d601d0ddf3095b9da6bbd1c89ab66aa1453efc1d393c56fb37f",
  "/js/language/wrong-book.js?release=20261212-aeris-study-planner40": "ddf82544239d3d3419cfa660cd58b4b6b80f70a2527cbf6f247d9c8faea4a975",
  "/js/membership/account.js?release=20261212-aeris-study-planner40": "1de5cf231066ad8f8b34607656357699f1ee30b53f7f81e697dc84547b2d3d8c",
  "/js/membership/plans.js?release=20261212-aeris-study-planner40": "3636e0bb273f9fb0443c97d0cac48d04d96d1252140cd174cf7661b6e2a5337a",
  "/js/membership/recharge.js?release=20261212-aeris-study-planner40": "b2e04cb1a4fdd788f3f5157a5924479389bb93ce4d382c05d525052448508c57",
  "/js/admin/formatters.js?release=20261212-aeris-study-planner40": "a9f836b1649a721af2df7d8d9100e10ebfc3cd5563d8de967db8178eca4f5ca9",
  "/tools.js?release=20261212-aeris-study-planner40": "e504a96c50773fe927e8cc563f6b8aaedbea49001d62ac5085bf5a600028948d",
  "/js/tools/catalog.js?release=20261212-aeris-study-planner40": "0bd0445f4cf9f8bee49e84c887d484d6a23287eba47ed0d26829ea133b8f65f7",
  "/js/tools/file.js?release=20261212-aeris-study-planner40": "000a121571e80c3ec4be54f8802dd181bb0a3ac64cf881b28f31ec6f519460a1",
  "/js/tools/image.js?release=20261212-aeris-study-planner40": "0a7d5d68f2e313d15f91958fe523476a85919e35c20a50eba33cc874d91f5e0f",
  "/js/tools/random.js?release=20261212-aeris-study-planner40": "5e3ab30d9a0d1bcf84879f8518b40304f960da5a20c7352ebac27a74cb5e1439",
  "/js/tools/runner.js?release=20261212-aeris-study-planner40": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261212-aeris-study-planner40": "00d807346ed025da0618c1da40c1973b613782660d888c6c12286a48ea310fa2",
  "/js/tools/text.js?release=20261212-aeris-study-planner40": "fc38025142a4b4f409d9dfa9241189f672f4c913f821e5068b2ee1ead368f8b4",
  "/workflows.js?release=20261212-aeris-study-planner40": "58e929f75507ab76dbcaa941f6341d1ab176949943cbd92936f5cde9f421c905",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261212-aeris-study-planner40": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261212-aeris-study-planner40": "045f7d62bc4060f8b3f425f334daef81e844910b93462870963c7cee33942c0d",
  "/js/core/feature-console.js?release=20261212-aeris-study-planner40": "dc8a5e812810748b04beabed8d68b8e88c9f8bb86efd757d755d28fecfe16215",
  "/js/core/startup.js?release=20261212-aeris-study-planner40": "3b3fe2af83847cc6eb6357f29e5fa613b27936eca9c68d4630c4fcb99ceceb42",
  "/js/core/home-widget-layout.js?release=20261212-aeris-study-planner40": "63839fac62806858e25a1457666379836701d513f33a5600f2dd11bb0ccb3eaf",
  "/js/core/home-widgets.js?release=20261212-aeris-study-planner40": "efdff7e60e37aa813f200bed44002fdc1a08a3bd08d8d534a644d6c7a1a95be2",
  "/js/core/home-widget-data.js?release=20261212-aeris-study-planner40": "26d7dec47ff09fb418da86bcc97498fc9c0ace9ab03905fcd24687be1886707a",
  "/js/transfer/upload-part.js?release=20261212-aeris-study-planner40": "82fd99b7b2afa44d2d6f768dae44eb0c445e87583789d49ab12322c4b137b7a4",
  "/js/core/lazy-controller.js?release=20261212-aeris-study-planner40": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261212-aeris-study-planner40": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261212-aeris-study-planner40": "080f60715b970c96b043070b64bbe3a0166feb6bc1ecb2db2ea95ab4c279562a",
  "/js/finance/format.js?release=20261212-aeris-study-planner40": "ccdbc6c133a92506c2bae314d528d16164f210fc12ae047c37c74a9a89e3cb9d",
  "/js/tools/digest-worker.js?release=20261212-aeris-study-planner40": "7dab115970622eabbadabb116495d134732c5aef7a44b6aab5f6e76db44473ff",
  "/js/language/wrong-review.js?release=20261212-aeris-study-planner40": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261212-aeris-study-planner40": "35cdf30afbf3a05af20c4e8ed29387a19f2b43dca6e684b7dcf17723a32c88f0",
  "/js/finance/money.js?release=20261212-aeris-study-planner40": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261212-aeris-study-planner40": "0c93e8bf225437d0dbcec17fc7503ab7b9d0e73cb5d7f21783040ba4e4eae4bb",
  "/js/account/policy-page.js?release=20261212-aeris-study-planner40": "7d54511a956995afc6065f27ccac275dfb6657b3040f51d51ea4d8b8334562da",
  "/js/account/policy-version.js?release=20261212-aeris-study-planner40": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261212-aeris-study-planner40": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261212-aeris-study-planner40": "5aab01d564504404edf34e717fa65af0619b1e389e9d95e44d5741c0ba9787ee",
  "/js/core/home-preferences.js?release=20261212-aeris-study-planner40": "4af74d7870a41e8f54ea83f59f21c9105b509f3d89f41690858e8d476d415354",
  "/js/core/home-floating.js?release=20261212-aeris-study-planner40": "4298a73d4c2127b0b1eebb0523aa10ff8ef19fab44fdf2d3f672b2827543bd62",
  "/js/language/study-plan.js?release=20261212-aeris-study-planner40": "52bd8771f8008ef036ca9655af1c585f66812e57b1ef2fed5aec6826ac0338a7",
  "/js/language/study-planner-view.js?release=20261212-aeris-study-planner40": "e250d74affb914a2fca7dc512512621989cf66983a0647f27946d07c79c33ad5",
  "/js/tools/share-viewer.js?release=20261212-aeris-study-planner40": "7cfb86be36f8adc807993cb793465ec60db3ae856a5f24f05a4ae3f0aa9e78fa",
  "/js/tools/share-entry.js?release=20261212-aeris-study-planner40": "6d28f6ae0e516b44ac07ccacc382a9c8f7352f8ecc405a847da4b3f88eb3987d"
});
const PUBLICATION_HASH = "5cd5968fa7d441a69f76dc04b5e26a7441ca24aec7c897534e1f84f113456435";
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
