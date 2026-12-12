const CACHE = "wyj-shell-20261212-aeris-owner-hotfix-es-modules";
const RELEASE = "20261212-aeris-owner-hotfix";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261212-aeris-owner-hotfix",
  "/product-ui.css?release=20261212-aeris-owner-hotfix",
  "/design-system.css?release=20261212-aeris-owner-hotfix",
  "/public-experience.css?release=20261212-aeris-owner-hotfix",
  "/workspace-experience.css?release=20261212-aeris-owner-hotfix",
  "/spatial-experience.css?release=20261212-aeris-owner-hotfix",
  "/changelog.js?release=20261212-aeris-owner-hotfix",
  "/learning-sync.js?release=20261212-aeris-owner-hotfix",
  "/app.js?release=20261212-aeris-owner-hotfix",
  "/js/core/api.js?release=20261212-aeris-owner-hotfix",
  "/js/core/changelog.js?release=20261212-aeris-owner-hotfix",
  "/js/core/capabilities.js?release=20261212-aeris-owner-hotfix",
  "/js/core/config.js?release=20261212-aeris-owner-hotfix",
  "/js/core/router.js?release=20261212-aeris-owner-hotfix",
  "/js/core/session.js?release=20261212-aeris-owner-hotfix",
  "/js/core/storage.js?release=20261212-aeris-owner-hotfix",
  "/js/core/ui.js?release=20261212-aeris-owner-hotfix",
  "/js/core/design-system.js?release=20261212-aeris-owner-hotfix",
  "/js/core/public-ui-policy.js?release=20261212-aeris-owner-hotfix",
  "/js/core/download.js?release=20261212-aeris-owner-hotfix",
  "/js/core/perf.js?release=20261212-aeris-owner-hotfix",
  "/js/core/motion.js?release=20261212-aeris-owner-hotfix",
  "/js/core/keyed-list.js?release=20261212-aeris-owner-hotfix",
  "/js/core/public-experience.js?release=20261212-aeris-owner-hotfix",
  "/favicon.ico?release=20261212-aeris-owner-hotfix",
  "/assets/brand/favicon-32.png?release=20261212-aeris-owner-hotfix",
  "/assets/brand/apple-touch-icon.png?release=20261212-aeris-owner-hotfix",
  "/assets/brand/aeris-maskable-512.png?release=20261212-aeris-owner-hotfix",
  "/assets/brand/aeris-lockup.png?release=20261212-aeris-owner-hotfix",
  "/icon-192.png?release=20261212-aeris-owner-hotfix",
  "/icon-512.png?release=20261212-aeris-owner-hotfix",
  "/js/finance/app.js?release=20261212-aeris-owner-hotfix",
  "/js/finance/candidates.js?release=20261212-aeris-owner-hotfix",
  "/js/finance/disclosure.js?release=20261212-aeris-owner-hotfix",
  "/js/finance/notification-ledger.js?release=20261212-aeris-owner-hotfix",
  "/js/transfer/app.js?release=20261212-aeris-owner-hotfix",
  "/js/transfer/updates.js?release=20261212-aeris-owner-hotfix",
  "/js/language/achievements.js?release=20261212-aeris-owner-hotfix",
  "/js/language/history.js?release=20261212-aeris-owner-hotfix",
  "/js/language/pdf.js?release=20261212-aeris-owner-hotfix",
  "/js/language/mastery.js?release=20261212-aeris-owner-hotfix",
  "/js/language/mastery-state.js?release=20261212-aeris-owner-hotfix",
  "/js/language/mastery-journal.js?release=20261212-aeris-owner-hotfix",
  "/js/language/quiz.js?release=20261212-aeris-owner-hotfix",
  "/js/language/speech.js?release=20261212-aeris-owner-hotfix",
  "/js/language/speech-rate.js?release=20261212-aeris-owner-hotfix",
  "/js/language/sync-adapter.js?release=20261212-aeris-owner-hotfix",
  "/js/language/wrong-book.js?release=20261212-aeris-owner-hotfix",
  "/js/membership/account.js?release=20261212-aeris-owner-hotfix",
  "/js/membership/plans.js?release=20261212-aeris-owner-hotfix",
  "/js/membership/recharge.js?release=20261212-aeris-owner-hotfix",
  "/js/admin/formatters.js?release=20261212-aeris-owner-hotfix",
  "/tools.js?release=20261212-aeris-owner-hotfix",
  "/js/tools/catalog.js?release=20261212-aeris-owner-hotfix",
  "/js/tools/file.js?release=20261212-aeris-owner-hotfix",
  "/js/tools/image.js?release=20261212-aeris-owner-hotfix",
  "/js/tools/random.js?release=20261212-aeris-owner-hotfix",
  "/js/tools/runner.js?release=20261212-aeris-owner-hotfix",
  "/js/tools/temporary.js?release=20261212-aeris-owner-hotfix",
  "/js/tools/text.js?release=20261212-aeris-owner-hotfix",
  "/workflows.js?release=20261212-aeris-owner-hotfix",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261212-aeris-owner-hotfix",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261212-aeris-owner-hotfix", "/js/core/feature-console.js?release=20261212-aeris-owner-hotfix");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261212-aeris-owner-hotfix");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261212-aeris-owner-hotfix");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261212-aeris-owner-hotfix", "/js/core/home-widget-data.js?release=20261212-aeris-owner-hotfix");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261212-aeris-owner-hotfix");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261212-aeris-owner-hotfix", "/js/core/parked-rows.js?release=20261212-aeris-owner-hotfix", "/js/core/dashboard.js?release=20261212-aeris-owner-hotfix", "/js/finance/format.js?release=20261212-aeris-owner-hotfix", "/js/tools/digest-worker.js?release=20261212-aeris-owner-hotfix");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261212-aeris-owner-hotfix",
  "/js/language/wrong-review-sync.js?release=20261212-aeris-owner-hotfix",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261212-aeris-owner-hotfix"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261212-aeris-owner-hotfix", "/js/account/policy-page.js?release=20261212-aeris-owner-hotfix", "/js/account/policy-version.js?release=20261212-aeris-owner-hotfix", "/js/account/password-policy.js?release=20261212-aeris-owner-hotfix", "/js/account/password-fields.js?release=20261212-aeris-owner-hotfix"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261212-aeris-owner-hotfix", "/js/core/home-floating.js?release=20261212-aeris-owner-hotfix"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261212-aeris-owner-hotfix",
  "/js/tools/room-client.js?release=20261212-aeris-owner-hotfix",
  "/js/tools/room-crypto.js?release=20261212-aeris-owner-hotfix",
  "/js/tools/room-media.js?release=20261212-aeris-owner-hotfix",
  "/js/tools/openpgp-6.3.3.js?release=20261212-aeris-owner-hotfix",
  "/js/tools/room.js?release=20261212-aeris-owner-hotfix",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261212-aeris-owner-hotfix",
  "/js/language/study-planner-view.js?release=20261212-aeris-owner-hotfix",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261212-aeris-owner-hotfix",
  "/share-entry.js?release=20261212-aeris-owner-hotfix",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261212-aeris-owner-hotfix"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261212-aeris-owner-hotfix",
  "/js/tools/workflow-automation.js?release=20261212-aeris-owner-hotfix",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "a13d18bbdf82a599124d2e0d38c028b316352db6cde502ae0db5d7decb96fd9a",
  "/index.html": "a13d18bbdf82a599124d2e0d38c028b316352db6cde502ae0db5d7decb96fd9a",
  "/styles.css?release=20261212-aeris-owner-hotfix": "27759429a0f7710ab372c9a00c2dc7a767e887f907761bf92dcf52d75150eab5",
  "/product-ui.css?release=20261212-aeris-owner-hotfix": "18e499448d1947d31b2e4169637ce02f77f0d3a80fbfc8216959acd3fb10fa37",
  "/design-system.css?release=20261212-aeris-owner-hotfix": "9631b62c791866c2933fcef9fdd3c7cc24b000bd33fb04a3ef6361b2b517c46f",
  "/public-experience.css?release=20261212-aeris-owner-hotfix": "b7c0781ccd1155ee293e6c151c4b68dfbfecf117f5b35a5e64dd1891d8118095",
  "/workspace-experience.css?release=20261212-aeris-owner-hotfix": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261212-aeris-owner-hotfix": "e880253d0dba5bc885caac67ee53c29835985cb163da68c1384704c40354c0e2",
  "/changelog.js?release=20261212-aeris-owner-hotfix": "375dcf9a374244130b4ad45defb02a606df2242dd479455fd8cc7bc2df7dc4a7",
  "/learning-sync.js?release=20261212-aeris-owner-hotfix": "bfb8f0fb10e2d390f53eb6a092e7b7edd90081f2416fb52c0a5c8addcca4be24",
  "/app.js?release=20261212-aeris-owner-hotfix": "5c3e7c1ec74c6d33dd3d00119e684160bcf2899d200cb2e8401414c72de45e10",
  "/js/core/api.js?release=20261212-aeris-owner-hotfix": "0adf2b21850d178974e05ddfaf558f94f89f876f93c26e3fe0f0b1b1475790c0",
  "/js/core/changelog.js?release=20261212-aeris-owner-hotfix": "b3f08317653eda0c15ad48274efa26b6f241aedbe3f58476aa7ba31e0eedc11d",
  "/js/core/capabilities.js?release=20261212-aeris-owner-hotfix": "01a07b545f76a18aa05b1c98589b093f0c4a30597d4acd5a7efc5c9ec1ef2b56",
  "/js/core/config.js?release=20261212-aeris-owner-hotfix": "82ed98c87c4695090f3c617cf206c018bea0e2b8c4047837966378c9219b3ca1",
  "/js/core/router.js?release=20261212-aeris-owner-hotfix": "f4c1e36bb1b2d55df597553491ea718f64b03e86babda3d0f442624dda11ca3d",
  "/js/core/session.js?release=20261212-aeris-owner-hotfix": "e1d4bf8d5579d6ddce438e76b1fb0cec6fcabc7aaf60f610b8df4247587e777c",
  "/js/core/storage.js?release=20261212-aeris-owner-hotfix": "08879c537e0308645e03264fae81fc842995e8fb0198d4c40529475d5dc0e1ba",
  "/js/core/ui.js?release=20261212-aeris-owner-hotfix": "e1c7bdf2514484855b1b84a042a6cf33b0b3d47437fc30962efce999e286db69",
  "/js/core/design-system.js?release=20261212-aeris-owner-hotfix": "d0409ad55d178e25f49483434c3b63805dd6a6449cf272de96402ebce09c7cce",
  "/js/core/public-ui-policy.js?release=20261212-aeris-owner-hotfix": "0ba84e2ad06a282b2805d8eb5886c6fb2779439adb95a2a4d79ea4027898f823",
  "/js/core/download.js?release=20261212-aeris-owner-hotfix": "a6d13a9613c56ea2aefbbb2a6cbceb88ef5d3bfd2eccf2af72dbf8121002b7da",
  "/js/core/perf.js?release=20261212-aeris-owner-hotfix": "add801f4828b3de5510cab3aa278b388ebbfe63ab940afeeb7de0954b4d58779",
  "/js/core/motion.js?release=20261212-aeris-owner-hotfix": "1bfa4f0c0444b3d907571ce7141302de31e3522690ec12fb5ae0d6371df1c2fd",
  "/js/core/keyed-list.js?release=20261212-aeris-owner-hotfix": "1cf314b73c3837702a7ead9bd175a4dd97470d2633a1cb324e6006dcb9201f4d",
  "/js/core/public-experience.js?release=20261212-aeris-owner-hotfix": "302ca3e9fc4c4769b819eb4e557669101d43b19ae2762e33f6779c1cab6e79f5",
  "/js/finance/app.js?release=20261212-aeris-owner-hotfix": "0310457ef1552e0504769e6582de62987e322197e802ecd8cbf2854db5892920",
  "/js/finance/candidates.js?release=20261212-aeris-owner-hotfix": "0d8c45f3166a08eea8997dcb8cd42bf703111e2fde887a73e57d7e47937909c7",
  "/js/finance/disclosure.js?release=20261212-aeris-owner-hotfix": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261212-aeris-owner-hotfix": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261212-aeris-owner-hotfix": "537a93c138f0be244103286c61a1995c46ce4cdbfd3d1ca75c04c54150c95110",
  "/js/transfer/updates.js?release=20261212-aeris-owner-hotfix": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261212-aeris-owner-hotfix": "884f8865aaa39e1f31d6112634d003c019d206ad75163a9515d2e0d4de32b242",
  "/js/language/history.js?release=20261212-aeris-owner-hotfix": "2142c6d4796a61c48140db2de73b037b91b206621a6b0922690aa36ac3be8e8e",
  "/js/language/pdf.js?release=20261212-aeris-owner-hotfix": "59662916aade5334b395563d903780e757d714c36bc6dd0a48a3bb24fb5a17eb",
  "/js/language/mastery.js?release=20261212-aeris-owner-hotfix": "c547dff9d9e72a9a47aba6d31463bfa04a9ee88fda3872118e7b1522fadb8768",
  "/js/language/mastery-state.js?release=20261212-aeris-owner-hotfix": "94dc4e4c9253a9d0fa8aed57ec81b3029926dd8642eec7b3edbbc5808edca478",
  "/js/language/mastery-journal.js?release=20261212-aeris-owner-hotfix": "1c372cbc2e1149bac33e8ad96c29cf9e462d4893141136677ad27faaeb4e97af",
  "/js/language/quiz.js?release=20261212-aeris-owner-hotfix": "cd4546dc7e48876bac503c49e259267bde99b79ab0cf5565cb917c1ed031e3b0",
  "/js/language/speech.js?release=20261212-aeris-owner-hotfix": "a6c7ab6b03d7e8499abef932670e18e013f0e65cb1a4cf6192e67fe50541bf6c",
  "/js/language/speech-rate.js?release=20261212-aeris-owner-hotfix": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261212-aeris-owner-hotfix": "ee48ad7dd751f59570326541dbf9d19d47baecc137d0806786ae522469b51058",
  "/js/language/wrong-book.js?release=20261212-aeris-owner-hotfix": "d305a7d1a8055ce21da094b702ab0f8ba3e2b5ef2dcf1538028dcd5df1ecb204",
  "/js/membership/account.js?release=20261212-aeris-owner-hotfix": "1de5cf231066ad8f8b34607656357699f1ee30b53f7f81e697dc84547b2d3d8c",
  "/js/membership/plans.js?release=20261212-aeris-owner-hotfix": "3636e0bb273f9fb0443c97d0cac48d04d96d1252140cd174cf7661b6e2a5337a",
  "/js/membership/recharge.js?release=20261212-aeris-owner-hotfix": "b2e04cb1a4fdd788f3f5157a5924479389bb93ce4d382c05d525052448508c57",
  "/js/admin/formatters.js?release=20261212-aeris-owner-hotfix": "a9f836b1649a721af2df7d8d9100e10ebfc3cd5563d8de967db8178eca4f5ca9",
  "/tools.js?release=20261212-aeris-owner-hotfix": "1a8ecbe33c9bcf564410c74783f3954b7ab2318b895eb17b38b64b4f2443ae95",
  "/js/tools/catalog.js?release=20261212-aeris-owner-hotfix": "7e25892a12662e167c89cc44e951739fcb69ae982813d335d106522caeef6381",
  "/js/tools/file.js?release=20261212-aeris-owner-hotfix": "c8883aad83781b26105e8bb1a8bb1d4682f493e453a9e4e87e4556ee72a0ba31",
  "/js/tools/image.js?release=20261212-aeris-owner-hotfix": "ba475d175f980d903a66b2d34b86bc236ddbdcd7b020942333e240b08ef2f70f",
  "/js/tools/random.js?release=20261212-aeris-owner-hotfix": "5e3ab30d9a0d1bcf84879f8518b40304f960da5a20c7352ebac27a74cb5e1439",
  "/js/tools/runner.js?release=20261212-aeris-owner-hotfix": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261212-aeris-owner-hotfix": "00d807346ed025da0618c1da40c1973b613782660d888c6c12286a48ea310fa2",
  "/js/tools/text.js?release=20261212-aeris-owner-hotfix": "2d007a130547ba35bcfcfb7cb820ccb1ef97a0d234e80492d29968faf0775028",
  "/workflows.js?release=20261212-aeris-owner-hotfix": "8e41c2b190a878ad7596c0cde55a0817e8af58a478ed5b877ff7c9eafd2bc21c",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261212-aeris-owner-hotfix": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261212-aeris-owner-hotfix": "1e48bb4a3c91025f1761161a76667d860c13ee7a4d49434753c454f1f47cfb40",
  "/js/core/feature-console.js?release=20261212-aeris-owner-hotfix": "d0bea5c5eb5b1d353cab4328d828430c3301b188d70e31661d4ba0648ef1c877",
  "/js/core/startup.js?release=20261212-aeris-owner-hotfix": "3b3fe2af83847cc6eb6357f29e5fa613b27936eca9c68d4630c4fcb99ceceb42",
  "/js/core/home-widget-layout.js?release=20261212-aeris-owner-hotfix": "63839fac62806858e25a1457666379836701d513f33a5600f2dd11bb0ccb3eaf",
  "/js/core/home-widgets.js?release=20261212-aeris-owner-hotfix": "90ae96c92f729547a3fc07470c3e93dc550cc8947f48cace0d15beea3f24a55b",
  "/js/core/home-widget-data.js?release=20261212-aeris-owner-hotfix": "26d7dec47ff09fb418da86bcc97498fc9c0ace9ab03905fcd24687be1886707a",
  "/js/transfer/upload-part.js?release=20261212-aeris-owner-hotfix": "82fd99b7b2afa44d2d6f768dae44eb0c445e87583789d49ab12322c4b137b7a4",
  "/js/core/lazy-controller.js?release=20261212-aeris-owner-hotfix": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261212-aeris-owner-hotfix": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261212-aeris-owner-hotfix": "350e1d7b4fe1c3686917df5f6710069717a33868aa3d720accd9ed6ea47ee07e",
  "/js/finance/format.js?release=20261212-aeris-owner-hotfix": "463d7980631671e5d52bd792c8523ac9992bf6d370e67e373fd2951049cb6051",
  "/js/tools/digest-worker.js?release=20261212-aeris-owner-hotfix": "6ee3c02352fae7752eec23dcce5d38c37400cb604301021b1dd8029bf1f6f5ee",
  "/js/language/wrong-review.js?release=20261212-aeris-owner-hotfix": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261212-aeris-owner-hotfix": "0e66646c9eee54fbf060672585dcf5c7a660722db473fd05dd9e986119d628e8",
  "/js/finance/money.js?release=20261212-aeris-owner-hotfix": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261212-aeris-owner-hotfix": "4d5e2672645c3456112df875acffd60af8f8a2d61f915e40152348e3dd7adc16",
  "/js/account/policy-page.js?release=20261212-aeris-owner-hotfix": "7d54511a956995afc6065f27ccac275dfb6657b3040f51d51ea4d8b8334562da",
  "/js/account/policy-version.js?release=20261212-aeris-owner-hotfix": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261212-aeris-owner-hotfix": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261212-aeris-owner-hotfix": "641f1a6c7167203a54ce8f4bc0393924f39fa8d5207870d3426e57e4358010c0",
  "/js/core/home-preferences.js?release=20261212-aeris-owner-hotfix": "a4051f3096d55b6b5c904d84b662dd535af9ab3f8313b14cad4098f38c3c0614",
  "/js/core/home-floating.js?release=20261212-aeris-owner-hotfix": "b1d6afb8bf8093b886df94495a92383a7f83dffed7f6b4431106bb2b84f8be33",
  "/js/tools/room-store.js?release=20261212-aeris-owner-hotfix": "2715b04aa668705b5ee0878e1cc3c8f0b0932f2a9fe2be1d20184a8e98c45801",
  "/js/tools/room-client.js?release=20261212-aeris-owner-hotfix": "919e44e83222868d33b169c6d67d217306416b943d91f8ca9e6c9059c87d7e13",
  "/js/tools/room-crypto.js?release=20261212-aeris-owner-hotfix": "f7cdd82006cb52b9c4cb284bcfc11f1aac9dc50396e80a0fe72fbfa02e2da051",
  "/js/tools/room-media.js?release=20261212-aeris-owner-hotfix": "a3873e689ea64388f798b8319e91e0b880263104d016658c3cb4105a562e6cca",
  "/js/tools/openpgp-6.3.3.js?release=20261212-aeris-owner-hotfix": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261212-aeris-owner-hotfix": "4ad915699336dd43a124e11d4e74938fa9865797e3e7cdc500215d4acb6ac90d",
  "/js/language/study-plan.js?release=20261212-aeris-owner-hotfix": "52bd8771f8008ef036ca9655af1c585f66812e57b1ef2fed5aec6826ac0338a7",
  "/js/language/study-planner-view.js?release=20261212-aeris-owner-hotfix": "3932006c0b7b657f86122c4d86fba2464d08648572163b968e95a9d62ae62ecf",
  "/js/tools/share-viewer.js?release=20261212-aeris-owner-hotfix": "48ec90cb4e56c27d4fc90db0beefb5ae2bdfd01b3dad04e3b20bbbe4ca3813f6",
  "/share-entry.js?release=20261212-aeris-owner-hotfix": "8900519dffbdb8db95508b7c9f47be2a603886e4489a9026c5c3be42fe81c48c",
  "/js/language/pk.js?release=20261212-aeris-owner-hotfix": "4b90118d93be3dcfd401d4bc9f818a179ee4c4b12c7c031ee33087584c6f2103",
  "/js/tools/workflow-rule.js?release=20261212-aeris-owner-hotfix": "d07ed449085de3e468e4b1ee7873c40fde8b126204472e79b3102fb98221830f",
  "/js/tools/workflow-automation.js?release=20261212-aeris-owner-hotfix": "d27424ce6099ce70173ec0ad2718006c5f2eec5076888537d752e64e12c65fee"
});
const PUBLICATION_HASH = "c40d0cce97f9f41c84246f7f4eaa1b6a3e6712f65dc4b74a31f2c220b9e8f273";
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
