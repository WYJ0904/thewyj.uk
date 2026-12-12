const CACHE = "wyj-shell-20261213-aeris-moderation44-es-modules";
const RELEASE = "20261213-aeris-moderation44";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261213-aeris-moderation44",
  "/product-ui.css?release=20261213-aeris-moderation44",
  "/design-system.css?release=20261213-aeris-moderation44",
  "/public-experience.css?release=20261213-aeris-moderation44",
  "/workspace-experience.css?release=20261213-aeris-moderation44",
  "/spatial-experience.css?release=20261213-aeris-moderation44",
  "/changelog.js?release=20261213-aeris-moderation44",
  "/learning-sync.js?release=20261213-aeris-moderation44",
  "/app.js?release=20261213-aeris-moderation44",
  "/js/core/api.js?release=20261213-aeris-moderation44",
  "/js/core/changelog.js?release=20261213-aeris-moderation44",
  "/js/core/capabilities.js?release=20261213-aeris-moderation44",
  "/js/core/config.js?release=20261213-aeris-moderation44",
  "/js/core/router.js?release=20261213-aeris-moderation44",
  "/js/core/session.js?release=20261213-aeris-moderation44",
  "/js/core/storage.js?release=20261213-aeris-moderation44",
  "/js/core/ui.js?release=20261213-aeris-moderation44",
  "/js/core/design-system.js?release=20261213-aeris-moderation44",
  "/js/core/public-ui-policy.js?release=20261213-aeris-moderation44",
  "/js/core/download.js?release=20261213-aeris-moderation44",
  "/js/core/perf.js?release=20261213-aeris-moderation44",
  "/js/core/motion.js?release=20261213-aeris-moderation44",
  "/js/core/keyed-list.js?release=20261213-aeris-moderation44",
  "/js/core/public-experience.js?release=20261213-aeris-moderation44",
  "/favicon.ico?release=20261213-aeris-moderation44",
  "/assets/brand/favicon-32.png?release=20261213-aeris-moderation44",
  "/assets/brand/apple-touch-icon.png?release=20261213-aeris-moderation44",
  "/assets/brand/aeris-maskable-512.png?release=20261213-aeris-moderation44",
  "/assets/brand/aeris-lockup.png?release=20261213-aeris-moderation44",
  "/icon-192.png?release=20261213-aeris-moderation44",
  "/icon-512.png?release=20261213-aeris-moderation44",
  "/js/finance/app.js?release=20261213-aeris-moderation44",
  "/js/finance/candidates.js?release=20261213-aeris-moderation44",
  "/js/finance/disclosure.js?release=20261213-aeris-moderation44",
  "/js/finance/notification-ledger.js?release=20261213-aeris-moderation44",
  "/js/transfer/app.js?release=20261213-aeris-moderation44",
  "/js/transfer/updates.js?release=20261213-aeris-moderation44",
  "/js/language/achievements.js?release=20261213-aeris-moderation44",
  "/js/language/history.js?release=20261213-aeris-moderation44",
  "/js/language/pdf.js?release=20261213-aeris-moderation44",
  "/js/language/mastery.js?release=20261213-aeris-moderation44",
  "/js/language/mastery-state.js?release=20261213-aeris-moderation44",
  "/js/language/mastery-journal.js?release=20261213-aeris-moderation44",
  "/js/language/quiz.js?release=20261213-aeris-moderation44",
  "/js/language/speech.js?release=20261213-aeris-moderation44",
  "/js/language/speech-rate.js?release=20261213-aeris-moderation44",
  "/js/language/sync-adapter.js?release=20261213-aeris-moderation44",
  "/js/language/wrong-book.js?release=20261213-aeris-moderation44",
  "/js/membership/account.js?release=20261213-aeris-moderation44",
  "/js/membership/plans.js?release=20261213-aeris-moderation44",
  "/js/membership/recharge.js?release=20261213-aeris-moderation44",
  "/js/admin/formatters.js?release=20261213-aeris-moderation44",
  "/tools.js?release=20261213-aeris-moderation44",
  "/js/tools/catalog.js?release=20261213-aeris-moderation44",
  "/js/tools/file.js?release=20261213-aeris-moderation44",
  "/js/tools/image.js?release=20261213-aeris-moderation44",
  "/js/tools/random.js?release=20261213-aeris-moderation44",
  "/js/tools/runner.js?release=20261213-aeris-moderation44",
  "/js/tools/temporary.js?release=20261213-aeris-moderation44",
  "/js/tools/text.js?release=20261213-aeris-moderation44",
  "/workflows.js?release=20261213-aeris-moderation44",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261213-aeris-moderation44",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261213-aeris-moderation44", "/js/core/feature-console.js?release=20261213-aeris-moderation44");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261213-aeris-moderation44");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261213-aeris-moderation44");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261213-aeris-moderation44", "/js/core/home-widget-data.js?release=20261213-aeris-moderation44");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261213-aeris-moderation44");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261213-aeris-moderation44", "/js/core/parked-rows.js?release=20261213-aeris-moderation44", "/js/core/dashboard.js?release=20261213-aeris-moderation44", "/js/finance/format.js?release=20261213-aeris-moderation44", "/js/tools/digest-worker.js?release=20261213-aeris-moderation44");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261213-aeris-moderation44",
  "/js/language/wrong-review-sync.js?release=20261213-aeris-moderation44",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261213-aeris-moderation44"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261213-aeris-moderation44", "/js/account/policy-page.js?release=20261213-aeris-moderation44", "/js/account/policy-version.js?release=20261213-aeris-moderation44", "/js/account/password-policy.js?release=20261213-aeris-moderation44", "/js/account/password-fields.js?release=20261213-aeris-moderation44"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261213-aeris-moderation44", "/js/core/home-floating.js?release=20261213-aeris-moderation44"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261213-aeris-moderation44",
  "/js/tools/room-client.js?release=20261213-aeris-moderation44",
  "/js/tools/room-crypto.js?release=20261213-aeris-moderation44",
  "/js/tools/room-media.js?release=20261213-aeris-moderation44",
  "/js/tools/openpgp-6.3.3.js?release=20261213-aeris-moderation44",
  "/js/tools/room.js?release=20261213-aeris-moderation44",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261213-aeris-moderation44",
  "/js/language/study-planner-view.js?release=20261213-aeris-moderation44",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261213-aeris-moderation44",
  "/share-entry.js?release=20261213-aeris-moderation44",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261213-aeris-moderation44"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261213-aeris-moderation44",
  "/js/tools/workflow-automation.js?release=20261213-aeris-moderation44",
];
const TASK44_SHELL = ["/js/account/restrictions.js?release=20261213-aeris-moderation44"];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK44_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "8c921f2132184a117c9d567c0bc3a1046a9e270cecb3f6fe73617dd66ac6aeb5",
  "/index.html": "8c921f2132184a117c9d567c0bc3a1046a9e270cecb3f6fe73617dd66ac6aeb5",
  "/styles.css?release=20261213-aeris-moderation44": "27759429a0f7710ab372c9a00c2dc7a767e887f907761bf92dcf52d75150eab5",
  "/product-ui.css?release=20261213-aeris-moderation44": "18e499448d1947d31b2e4169637ce02f77f0d3a80fbfc8216959acd3fb10fa37",
  "/design-system.css?release=20261213-aeris-moderation44": "9631b62c791866c2933fcef9fdd3c7cc24b000bd33fb04a3ef6361b2b517c46f",
  "/public-experience.css?release=20261213-aeris-moderation44": "b7c0781ccd1155ee293e6c151c4b68dfbfecf117f5b35a5e64dd1891d8118095",
  "/workspace-experience.css?release=20261213-aeris-moderation44": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261213-aeris-moderation44": "aa8cf8df071deca02649121247319d2857f90d933a993140ee163bb6faec8d7c",
  "/changelog.js?release=20261213-aeris-moderation44": "e010614b3888d1df52864a56aeba54aa645a01197cec6a3a5500d842e72da66d",
  "/learning-sync.js?release=20261213-aeris-moderation44": "bfb8f0fb10e2d390f53eb6a092e7b7edd90081f2416fb52c0a5c8addcca4be24",
  "/app.js?release=20261213-aeris-moderation44": "abc8e3013c5707aaa1a7e367d0a2d6793147f22a7d76fe5fa829dcda0988b1d9",
  "/js/core/api.js?release=20261213-aeris-moderation44": "75b31eb726a3c47918de2fe15e4c1dd5b25a782cc28d87113f1d32e6bf54a66a",
  "/js/core/changelog.js?release=20261213-aeris-moderation44": "b5c2bb2b697fcbfcf7a1fcc8b288784ec238bc0da1318327d4ee99dbe23eeaa8",
  "/js/core/capabilities.js?release=20261213-aeris-moderation44": "01a07b545f76a18aa05b1c98589b093f0c4a30597d4acd5a7efc5c9ec1ef2b56",
  "/js/core/config.js?release=20261213-aeris-moderation44": "a103fbef428ef1887fb46a3ae56d14d68fc4d2a22302f80f775c4d736bbb5cc5",
  "/js/core/router.js?release=20261213-aeris-moderation44": "f4c1e36bb1b2d55df597553491ea718f64b03e86babda3d0f442624dda11ca3d",
  "/js/core/session.js?release=20261213-aeris-moderation44": "0ffad16b7e7e6f27d182d8b6f265ef4c82444bafc97894e2ac4fae0dc630a34b",
  "/js/core/storage.js?release=20261213-aeris-moderation44": "08879c537e0308645e03264fae81fc842995e8fb0198d4c40529475d5dc0e1ba",
  "/js/core/ui.js?release=20261213-aeris-moderation44": "c296939ceb5301a94e0e82c8281cee379765ecc9fa947b3be5de64cb427eeeac",
  "/js/core/design-system.js?release=20261213-aeris-moderation44": "d0409ad55d178e25f49483434c3b63805dd6a6449cf272de96402ebce09c7cce",
  "/js/core/public-ui-policy.js?release=20261213-aeris-moderation44": "0ba84e2ad06a282b2805d8eb5886c6fb2779439adb95a2a4d79ea4027898f823",
  "/js/core/download.js?release=20261213-aeris-moderation44": "a6d13a9613c56ea2aefbbb2a6cbceb88ef5d3bfd2eccf2af72dbf8121002b7da",
  "/js/core/perf.js?release=20261213-aeris-moderation44": "add801f4828b3de5510cab3aa278b388ebbfe63ab940afeeb7de0954b4d58779",
  "/js/core/motion.js?release=20261213-aeris-moderation44": "1bfa4f0c0444b3d907571ce7141302de31e3522690ec12fb5ae0d6371df1c2fd",
  "/js/core/keyed-list.js?release=20261213-aeris-moderation44": "89b5076ce5f6701210203ce1f1a4e45ec8805b8556dd220d6c1368dc72458c3b",
  "/js/core/public-experience.js?release=20261213-aeris-moderation44": "4e3aedce0bdca3fcf760d780a277f12b90a6e910c74037defb12f7af3284794a",
  "/js/finance/app.js?release=20261213-aeris-moderation44": "404a3b14acb3ebb9667a5694708ecf5f9110bfcf4962b5a44dca414381f0d7cd",
  "/js/finance/candidates.js?release=20261213-aeris-moderation44": "2c92e59784c38bce31e123e209bfe342da6112482490af214a14afe994f7dd22",
  "/js/finance/disclosure.js?release=20261213-aeris-moderation44": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261213-aeris-moderation44": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261213-aeris-moderation44": "ad52298eda04620483c114072b9ae27d753d2d96bfffb5cb129ecce610f8900e",
  "/js/transfer/updates.js?release=20261213-aeris-moderation44": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261213-aeris-moderation44": "9d5705e0bfa609755f28e62c7568d370f276737fdd9e6ad8d5710249da8c3abf",
  "/js/language/history.js?release=20261213-aeris-moderation44": "012981f2f1705f734cceb48418c9782bfcf240bebf8be1f99f5868ed6afcfac7",
  "/js/language/pdf.js?release=20261213-aeris-moderation44": "59662916aade5334b395563d903780e757d714c36bc6dd0a48a3bb24fb5a17eb",
  "/js/language/mastery.js?release=20261213-aeris-moderation44": "a104d696ccc220c3eedee201b335d02af42ce404446940e65c4e3ddd5014fec2",
  "/js/language/mastery-state.js?release=20261213-aeris-moderation44": "94dc4e4c9253a9d0fa8aed57ec81b3029926dd8642eec7b3edbbc5808edca478",
  "/js/language/mastery-journal.js?release=20261213-aeris-moderation44": "2d6b0a7a02f4714dc9dee2f6597edaa766900e3c53ea795def24bc8ac6df3457",
  "/js/language/quiz.js?release=20261213-aeris-moderation44": "cd4546dc7e48876bac503c49e259267bde99b79ab0cf5565cb917c1ed031e3b0",
  "/js/language/speech.js?release=20261213-aeris-moderation44": "a6c7ab6b03d7e8499abef932670e18e013f0e65cb1a4cf6192e67fe50541bf6c",
  "/js/language/speech-rate.js?release=20261213-aeris-moderation44": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261213-aeris-moderation44": "b3f6a7e7e7e0e9c263ee0126f4495f8abd0d5d4b4bfbf5eaaa256e7b2885c088",
  "/js/language/wrong-book.js?release=20261213-aeris-moderation44": "020dfff76788dc9e184cda454debfe1fc0671f54e896f11e1c357baeb6172b4c",
  "/js/membership/account.js?release=20261213-aeris-moderation44": "1de5cf231066ad8f8b34607656357699f1ee30b53f7f81e697dc84547b2d3d8c",
  "/js/membership/plans.js?release=20261213-aeris-moderation44": "3636e0bb273f9fb0443c97d0cac48d04d96d1252140cd174cf7661b6e2a5337a",
  "/js/membership/recharge.js?release=20261213-aeris-moderation44": "b2e04cb1a4fdd788f3f5157a5924479389bb93ce4d382c05d525052448508c57",
  "/js/admin/formatters.js?release=20261213-aeris-moderation44": "a9f836b1649a721af2df7d8d9100e10ebfc3cd5563d8de967db8178eca4f5ca9",
  "/tools.js?release=20261213-aeris-moderation44": "4fd33655915eb287f17b31bbf40d017024d1496a92fc68f87e5b43c1b6bbc05f",
  "/js/tools/catalog.js?release=20261213-aeris-moderation44": "7e25892a12662e167c89cc44e951739fcb69ae982813d335d106522caeef6381",
  "/js/tools/file.js?release=20261213-aeris-moderation44": "1d37e1d9f1977d3ca5fc8c0a857198f9068aff7f5f9cf7d1c5bf8b01e160bb4d",
  "/js/tools/image.js?release=20261213-aeris-moderation44": "c5929fc580363ffdf7ed8092d655f266b69dbf2ea9e829563eec595891d3f26b",
  "/js/tools/random.js?release=20261213-aeris-moderation44": "5e3ab30d9a0d1bcf84879f8518b40304f960da5a20c7352ebac27a74cb5e1439",
  "/js/tools/runner.js?release=20261213-aeris-moderation44": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261213-aeris-moderation44": "00d807346ed025da0618c1da40c1973b613782660d888c6c12286a48ea310fa2",
  "/js/tools/text.js?release=20261213-aeris-moderation44": "76d5d387e1c72ce300a7ad6790fc7084d2b1bdaa8c70368149ae7adc7ee9cb0e",
  "/workflows.js?release=20261213-aeris-moderation44": "bd1dc11923f8b20328c19a4f0343681d36c2f766423236387c1ac049aaf6af4d",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261213-aeris-moderation44": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261213-aeris-moderation44": "44566f5bfe91bc9b0650e297eef19b67111f9ef8d159771e68c4df15aa70c326",
  "/js/core/feature-console.js?release=20261213-aeris-moderation44": "dc88903ca911247d572ce91c29a92c4c42c4fc4c036b33ed2cbaaf548e8d43ad",
  "/js/core/startup.js?release=20261213-aeris-moderation44": "3b3fe2af83847cc6eb6357f29e5fa613b27936eca9c68d4630c4fcb99ceceb42",
  "/js/core/home-widget-layout.js?release=20261213-aeris-moderation44": "63839fac62806858e25a1457666379836701d513f33a5600f2dd11bb0ccb3eaf",
  "/js/core/home-widgets.js?release=20261213-aeris-moderation44": "e1a7d5575f91887d7f63593c67b9311a47c642de464a30cb2a923c05da9f57e3",
  "/js/core/home-widget-data.js?release=20261213-aeris-moderation44": "26d7dec47ff09fb418da86bcc97498fc9c0ace9ab03905fcd24687be1886707a",
  "/js/transfer/upload-part.js?release=20261213-aeris-moderation44": "82fd99b7b2afa44d2d6f768dae44eb0c445e87583789d49ab12322c4b137b7a4",
  "/js/core/lazy-controller.js?release=20261213-aeris-moderation44": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261213-aeris-moderation44": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261213-aeris-moderation44": "5bd0883a1388fb48fa9e59063f6270e3181a38bec598c8dae9746a3bbd3a8edc",
  "/js/finance/format.js?release=20261213-aeris-moderation44": "9866f68c220f6a3629c46203a9b2da99cd09b2f70a561c659aff03cd8daec240",
  "/js/tools/digest-worker.js?release=20261213-aeris-moderation44": "0f3d67bc11ab708c4507e39dcfb8126379cadca6c2d87f5b9e6fd387eca45bc9",
  "/js/language/wrong-review.js?release=20261213-aeris-moderation44": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261213-aeris-moderation44": "83d4cdc748738fe90d506ca42289a722a14efa95b9bf32634bd6cac701a27f73",
  "/js/finance/money.js?release=20261213-aeris-moderation44": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261213-aeris-moderation44": "e203bde3e73eb064e1b7f153f3a30bb061a84b8818b8da5e323b15be819409c2",
  "/js/account/policy-page.js?release=20261213-aeris-moderation44": "7d54511a956995afc6065f27ccac275dfb6657b3040f51d51ea4d8b8334562da",
  "/js/account/policy-version.js?release=20261213-aeris-moderation44": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261213-aeris-moderation44": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261213-aeris-moderation44": "77d6c6b993ed0decc9ce9b909f0d2b334f092163654dd376d05a94b777021424",
  "/js/core/home-preferences.js?release=20261213-aeris-moderation44": "9a1d0ade3f6240c041f1e241a9b67f3a37d8fe8afe55edc750871b667cd0dc5b",
  "/js/core/home-floating.js?release=20261213-aeris-moderation44": "8992623c567457c758b0cc7fbd405343121fd1aac1d8c50d351cf3a38af30552",
  "/js/tools/room-store.js?release=20261213-aeris-moderation44": "2715b04aa668705b5ee0878e1cc3c8f0b0932f2a9fe2be1d20184a8e98c45801",
  "/js/tools/room-client.js?release=20261213-aeris-moderation44": "62d2f94e7fd435e21e34381315638974816629f1dfde9698696db3c23c574318",
  "/js/tools/room-crypto.js?release=20261213-aeris-moderation44": "676be9ad86540d25f01f606fab47213bac6eff7519ee3cbc748cff7479597e33",
  "/js/tools/room-media.js?release=20261213-aeris-moderation44": "447c25d15ea84cdf0649d21e8abba8ebc70f91e3dbdd134508d6780bb97988d5",
  "/js/tools/openpgp-6.3.3.js?release=20261213-aeris-moderation44": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261213-aeris-moderation44": "3ef204c02249c5339904fe882ec5fa442b3373eacf7fc16368c9688faa8a1731",
  "/js/language/study-plan.js?release=20261213-aeris-moderation44": "52bd8771f8008ef036ca9655af1c585f66812e57b1ef2fed5aec6826ac0338a7",
  "/js/language/study-planner-view.js?release=20261213-aeris-moderation44": "8f667752ca364612eb99b659fcaca25b08b208d5bcc708715dbe4d6407b8a853",
  "/js/tools/share-viewer.js?release=20261213-aeris-moderation44": "48b5b0d6e22d939489c7904a55b30595161057c3d810b9729f8af185dc920fb9",
  "/share-entry.js?release=20261213-aeris-moderation44": "6b2e0fbc5f276653bbaf8cbcefb6f6e6fbc0f542cd6f9ad2d44efd1b1fc5df9f",
  "/js/language/pk.js?release=20261213-aeris-moderation44": "f106fd014dd44b2273575df9fd17b26add52351536ca18e9c0678623c7b67fa6",
  "/js/tools/workflow-rule.js?release=20261213-aeris-moderation44": "d07ed449085de3e468e4b1ee7873c40fde8b126204472e79b3102fb98221830f",
  "/js/tools/workflow-automation.js?release=20261213-aeris-moderation44": "239e48795f57982f2159dca8de8f8e7d80ace98522143171398b215e4041ddee",
  "/js/account/restrictions.js?release=20261213-aeris-moderation44": "44e01aae61af65f3188abbefefd27c0652d9741cb504850786ed5e854b14432c"
});
const PUBLICATION_HASH = "5cd9ab1ebc1baff994f38a427cb48cd166561998a216f946a5a6b2e48078e48c";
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
