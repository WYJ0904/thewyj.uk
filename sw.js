const CACHE = "wyj-shell-20261212-aeris-launcher-plus-8-es-modules";
const RELEASE = "20261212-aeris-launcher-plus-8";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261212-aeris-launcher-plus-8",
  "/product-ui.css?release=20261212-aeris-launcher-plus-8",
  "/design-system.css?release=20261212-aeris-launcher-plus-8",
  "/public-experience.css?release=20261212-aeris-launcher-plus-8",
  "/workspace-experience.css?release=20261212-aeris-launcher-plus-8",
  "/spatial-experience.css?release=20261212-aeris-launcher-plus-8",
  "/changelog.js?release=20261212-aeris-launcher-plus-8",
  "/learning-sync.js?release=20261212-aeris-launcher-plus-8",
  "/app.js?release=20261212-aeris-launcher-plus-8",
  "/js/core/api.js?release=20261212-aeris-launcher-plus-8",
  "/js/core/changelog.js?release=20261212-aeris-launcher-plus-8",
  "/js/core/capabilities.js?release=20261212-aeris-launcher-plus-8",
  "/js/core/config.js?release=20261212-aeris-launcher-plus-8",
  "/js/core/router.js?release=20261212-aeris-launcher-plus-8",
  "/js/core/session.js?release=20261212-aeris-launcher-plus-8",
  "/js/core/storage.js?release=20261212-aeris-launcher-plus-8",
  "/js/core/ui.js?release=20261212-aeris-launcher-plus-8",
  "/js/core/design-system.js?release=20261212-aeris-launcher-plus-8",
  "/js/core/public-ui-policy.js?release=20261212-aeris-launcher-plus-8",
  "/js/core/download.js?release=20261212-aeris-launcher-plus-8",
  "/js/core/perf.js?release=20261212-aeris-launcher-plus-8",
  "/js/core/motion.js?release=20261212-aeris-launcher-plus-8",
  "/js/core/keyed-list.js?release=20261212-aeris-launcher-plus-8",
  "/js/core/public-experience.js?release=20261212-aeris-launcher-plus-8",
  "/favicon.ico?release=20261212-aeris-launcher-plus-8",
  "/assets/brand/favicon-32.png?release=20261212-aeris-launcher-plus-8",
  "/assets/brand/apple-touch-icon.png?release=20261212-aeris-launcher-plus-8",
  "/assets/brand/aeris-maskable-512.png?release=20261212-aeris-launcher-plus-8",
  "/assets/brand/aeris-lockup.png?release=20261212-aeris-launcher-plus-8",
  "/icon-192.png?release=20261212-aeris-launcher-plus-8",
  "/icon-512.png?release=20261212-aeris-launcher-plus-8",
  "/js/finance/app.js?release=20261212-aeris-launcher-plus-8",
  "/js/finance/candidates.js?release=20261212-aeris-launcher-plus-8",
  "/js/finance/disclosure.js?release=20261212-aeris-launcher-plus-8",
  "/js/finance/notification-ledger.js?release=20261212-aeris-launcher-plus-8",
  "/js/transfer/app.js?release=20261212-aeris-launcher-plus-8",
  "/js/transfer/updates.js?release=20261212-aeris-launcher-plus-8",
  "/js/language/achievements.js?release=20261212-aeris-launcher-plus-8",
  "/js/language/history.js?release=20261212-aeris-launcher-plus-8",
  "/js/language/pdf.js?release=20261212-aeris-launcher-plus-8",
  "/js/language/mastery.js?release=20261212-aeris-launcher-plus-8",
  "/js/language/mastery-state.js?release=20261212-aeris-launcher-plus-8",
  "/js/language/mastery-journal.js?release=20261212-aeris-launcher-plus-8",
  "/js/language/quiz.js?release=20261212-aeris-launcher-plus-8",
  "/js/language/speech.js?release=20261212-aeris-launcher-plus-8",
  "/js/language/speech-rate.js?release=20261212-aeris-launcher-plus-8",
  "/js/language/sync-adapter.js?release=20261212-aeris-launcher-plus-8",
  "/js/language/wrong-book.js?release=20261212-aeris-launcher-plus-8",
  "/js/membership/account.js?release=20261212-aeris-launcher-plus-8",
  "/js/membership/plans.js?release=20261212-aeris-launcher-plus-8",
  "/js/membership/recharge.js?release=20261212-aeris-launcher-plus-8",
  "/js/admin/formatters.js?release=20261212-aeris-launcher-plus-8",
  "/tools.js?release=20261212-aeris-launcher-plus-8",
  "/js/tools/catalog.js?release=20261212-aeris-launcher-plus-8",
  "/js/tools/file.js?release=20261212-aeris-launcher-plus-8",
  "/js/tools/image.js?release=20261212-aeris-launcher-plus-8",
  "/js/tools/random.js?release=20261212-aeris-launcher-plus-8",
  "/js/tools/runner.js?release=20261212-aeris-launcher-plus-8",
  "/js/tools/temporary.js?release=20261212-aeris-launcher-plus-8",
  "/js/tools/text.js?release=20261212-aeris-launcher-plus-8",
  "/workflows.js?release=20261212-aeris-launcher-plus-8",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261212-aeris-launcher-plus-8",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261212-aeris-launcher-plus-8", "/js/core/feature-console.js?release=20261212-aeris-launcher-plus-8");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261212-aeris-launcher-plus-8");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261212-aeris-launcher-plus-8");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261212-aeris-launcher-plus-8", "/js/core/home-widget-data.js?release=20261212-aeris-launcher-plus-8");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261212-aeris-launcher-plus-8");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261212-aeris-launcher-plus-8", "/js/core/parked-rows.js?release=20261212-aeris-launcher-plus-8", "/js/core/dashboard.js?release=20261212-aeris-launcher-plus-8", "/js/finance/format.js?release=20261212-aeris-launcher-plus-8", "/js/tools/digest-worker.js?release=20261212-aeris-launcher-plus-8");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261212-aeris-launcher-plus-8",
  "/js/language/wrong-review-sync.js?release=20261212-aeris-launcher-plus-8",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261212-aeris-launcher-plus-8"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261212-aeris-launcher-plus-8", "/js/account/policy-page.js?release=20261212-aeris-launcher-plus-8", "/js/account/policy-version.js?release=20261212-aeris-launcher-plus-8", "/js/account/password-policy.js?release=20261212-aeris-launcher-plus-8", "/js/account/password-fields.js?release=20261212-aeris-launcher-plus-8"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261212-aeris-launcher-plus-8", "/js/core/home-floating.js?release=20261212-aeris-launcher-plus-8"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261212-aeris-launcher-plus-8",
  "/js/tools/room-client.js?release=20261212-aeris-launcher-plus-8",
  "/js/tools/room-crypto.js?release=20261212-aeris-launcher-plus-8",
  "/js/tools/room-media.js?release=20261212-aeris-launcher-plus-8",
  "/js/tools/openpgp-6.3.3.js?release=20261212-aeris-launcher-plus-8",
  "/js/tools/room.js?release=20261212-aeris-launcher-plus-8",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261212-aeris-launcher-plus-8",
  "/js/language/study-planner-view.js?release=20261212-aeris-launcher-plus-8",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261212-aeris-launcher-plus-8",
  "/share-entry.js?release=20261212-aeris-launcher-plus-8",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261212-aeris-launcher-plus-8"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261212-aeris-launcher-plus-8",
  "/js/tools/workflow-automation.js?release=20261212-aeris-launcher-plus-8",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "1ab1896fe377dac13085d1db37f21f934c5314d619d9038891401e2988694e87",
  "/index.html": "1ab1896fe377dac13085d1db37f21f934c5314d619d9038891401e2988694e87",
  "/styles.css?release=20261212-aeris-launcher-plus-8": "27759429a0f7710ab372c9a00c2dc7a767e887f907761bf92dcf52d75150eab5",
  "/product-ui.css?release=20261212-aeris-launcher-plus-8": "18e499448d1947d31b2e4169637ce02f77f0d3a80fbfc8216959acd3fb10fa37",
  "/design-system.css?release=20261212-aeris-launcher-plus-8": "c4758650a5c448e5b0ec798a480f2ebb3f49e0e7f4c82fb8728c60d71ec5b376",
  "/public-experience.css?release=20261212-aeris-launcher-plus-8": "b7c0781ccd1155ee293e6c151c4b68dfbfecf117f5b35a5e64dd1891d8118095",
  "/workspace-experience.css?release=20261212-aeris-launcher-plus-8": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261212-aeris-launcher-plus-8": "145c96492fc0a26f878c1befcf11f953bccea88324f9ec54626b58a82627f692",
  "/changelog.js?release=20261212-aeris-launcher-plus-8": "fb1a29ef6a58dce7a593fab86bffb9cfeba154b3952f9a7585b5ac099e993e7f",
  "/learning-sync.js?release=20261212-aeris-launcher-plus-8": "bfb8f0fb10e2d390f53eb6a092e7b7edd90081f2416fb52c0a5c8addcca4be24",
  "/app.js?release=20261212-aeris-launcher-plus-8": "9fd3790e2cb6eaa7a1226abdf96ee22c53f00c833c83dc818d64ad42825c8ed2",
  "/js/core/api.js?release=20261212-aeris-launcher-plus-8": "08c157441ff5b91355b01eb02edd96ee61942ee7ab3a80e8bd03fb48d3f10e04",
  "/js/core/changelog.js?release=20261212-aeris-launcher-plus-8": "b115693db7fa89f562b2464cbf656fbe1958f6b20d04926966db4ec7d7ee9225",
  "/js/core/capabilities.js?release=20261212-aeris-launcher-plus-8": "01a07b545f76a18aa05b1c98589b093f0c4a30597d4acd5a7efc5c9ec1ef2b56",
  "/js/core/config.js?release=20261212-aeris-launcher-plus-8": "80b359a2462c59ac55b450e98fe2b610e221149b0f534bf9cffc49494c108a82",
  "/js/core/router.js?release=20261212-aeris-launcher-plus-8": "f4c1e36bb1b2d55df597553491ea718f64b03e86babda3d0f442624dda11ca3d",
  "/js/core/session.js?release=20261212-aeris-launcher-plus-8": "5c253df3af18f92e30672d6a926964cb0deb16db6af5e8a2100c97c47867cb2d",
  "/js/core/storage.js?release=20261212-aeris-launcher-plus-8": "08879c537e0308645e03264fae81fc842995e8fb0198d4c40529475d5dc0e1ba",
  "/js/core/ui.js?release=20261212-aeris-launcher-plus-8": "6b8cebbc3bb7117126124712e3174d6c9f4cefc2d57af1a837a6c5d2c476a584",
  "/js/core/design-system.js?release=20261212-aeris-launcher-plus-8": "8cd90d91d39d0fd94731ee0afe3b31dbddf053e90d6576c95699d57d53398bfe",
  "/js/core/public-ui-policy.js?release=20261212-aeris-launcher-plus-8": "0ba84e2ad06a282b2805d8eb5886c6fb2779439adb95a2a4d79ea4027898f823",
  "/js/core/download.js?release=20261212-aeris-launcher-plus-8": "a6d13a9613c56ea2aefbbb2a6cbceb88ef5d3bfd2eccf2af72dbf8121002b7da",
  "/js/core/perf.js?release=20261212-aeris-launcher-plus-8": "add801f4828b3de5510cab3aa278b388ebbfe63ab940afeeb7de0954b4d58779",
  "/js/core/motion.js?release=20261212-aeris-launcher-plus-8": "177ab5356475693f918fcad7427247a07ab0d5929d896f90f9ab93df92dbec1b",
  "/js/core/keyed-list.js?release=20261212-aeris-launcher-plus-8": "2523dd08495ab7e9abc270ef3dbf05283d231a94014cd7a190168b8f8fde0718",
  "/js/core/public-experience.js?release=20261212-aeris-launcher-plus-8": "b5b79ca2c16f1570516d26c2dac8d7e3ebb109adf51dabead4f66ae9683b917e",
  "/js/finance/app.js?release=20261212-aeris-launcher-plus-8": "89a62a36174b62f2d4936f38fb70ab2d3237b433d9453ab883fdaa84c36e0307",
  "/js/finance/candidates.js?release=20261212-aeris-launcher-plus-8": "e99ba7f935aa759e38354ce946f8726cec758f5f8592527707f5eab84587d46f",
  "/js/finance/disclosure.js?release=20261212-aeris-launcher-plus-8": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261212-aeris-launcher-plus-8": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261212-aeris-launcher-plus-8": "697103ee725b7bfe70aefbcd6c5b42ad7388eb4fce5b228b7f48744481607f34",
  "/js/transfer/updates.js?release=20261212-aeris-launcher-plus-8": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261212-aeris-launcher-plus-8": "2b2ee4497a3d9f3cbfcc1283ccabe7d52b04b2a0ca60bd951e22753ad301695c",
  "/js/language/history.js?release=20261212-aeris-launcher-plus-8": "080913ec85ed96ae1d32cbf4a46448c67194078f27a443ed6c51a13957155584",
  "/js/language/pdf.js?release=20261212-aeris-launcher-plus-8": "59662916aade5334b395563d903780e757d714c36bc6dd0a48a3bb24fb5a17eb",
  "/js/language/mastery.js?release=20261212-aeris-launcher-plus-8": "0a9166dd3377dd051c35fc2c93117ad19c15477f5f1fb77932b33532c7122520",
  "/js/language/mastery-state.js?release=20261212-aeris-launcher-plus-8": "94dc4e4c9253a9d0fa8aed57ec81b3029926dd8642eec7b3edbbc5808edca478",
  "/js/language/mastery-journal.js?release=20261212-aeris-launcher-plus-8": "ab93cc70112ddff6dd45efc1888ea5ee44b469c0901efdda3f6b5b31e7d571ae",
  "/js/language/quiz.js?release=20261212-aeris-launcher-plus-8": "cd4546dc7e48876bac503c49e259267bde99b79ab0cf5565cb917c1ed031e3b0",
  "/js/language/speech.js?release=20261212-aeris-launcher-plus-8": "a6c7ab6b03d7e8499abef932670e18e013f0e65cb1a4cf6192e67fe50541bf6c",
  "/js/language/speech-rate.js?release=20261212-aeris-launcher-plus-8": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261212-aeris-launcher-plus-8": "e50fcbdd49ba9647ed586894126ca242f10b0dfd60b50e1e0841db9b793c6cb3",
  "/js/language/wrong-book.js?release=20261212-aeris-launcher-plus-8": "1f873d46b83af6c6c0c3b68a1fbdf67ea653b7e2787035cc0ca4bc9156ff8a21",
  "/js/membership/account.js?release=20261212-aeris-launcher-plus-8": "1de5cf231066ad8f8b34607656357699f1ee30b53f7f81e697dc84547b2d3d8c",
  "/js/membership/plans.js?release=20261212-aeris-launcher-plus-8": "3636e0bb273f9fb0443c97d0cac48d04d96d1252140cd174cf7661b6e2a5337a",
  "/js/membership/recharge.js?release=20261212-aeris-launcher-plus-8": "b2e04cb1a4fdd788f3f5157a5924479389bb93ce4d382c05d525052448508c57",
  "/js/admin/formatters.js?release=20261212-aeris-launcher-plus-8": "a9f836b1649a721af2df7d8d9100e10ebfc3cd5563d8de967db8178eca4f5ca9",
  "/tools.js?release=20261212-aeris-launcher-plus-8": "14140a89f4c6b7a75a1a3121da2fb0033e23f7d5251745033ead174e3d90ea97",
  "/js/tools/catalog.js?release=20261212-aeris-launcher-plus-8": "7e25892a12662e167c89cc44e951739fcb69ae982813d335d106522caeef6381",
  "/js/tools/file.js?release=20261212-aeris-launcher-plus-8": "4225184ddc052c6a533e1e14d078b1f85b57bcd32da765ab330bbb6f44dd6b47",
  "/js/tools/image.js?release=20261212-aeris-launcher-plus-8": "b328f57e469f4f27108b86720d56bc54af19eb1eccfbc495987b1654ffbf6a7f",
  "/js/tools/random.js?release=20261212-aeris-launcher-plus-8": "5e3ab30d9a0d1bcf84879f8518b40304f960da5a20c7352ebac27a74cb5e1439",
  "/js/tools/runner.js?release=20261212-aeris-launcher-plus-8": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261212-aeris-launcher-plus-8": "00d807346ed025da0618c1da40c1973b613782660d888c6c12286a48ea310fa2",
  "/js/tools/text.js?release=20261212-aeris-launcher-plus-8": "ce349b1b83742793d9273d8756e1dbae4d332addc45a36a5c43e90e8ee59f3ec",
  "/workflows.js?release=20261212-aeris-launcher-plus-8": "2b55de377954939fe5cf1426c3512a53399e4d6b9268fa077bd2a3a59b724a41",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261212-aeris-launcher-plus-8": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261212-aeris-launcher-plus-8": "c45bcc657c7efcbf08d3e8b9996d111ff86caf4ee98e838bb84c44a5db2939a7",
  "/js/core/feature-console.js?release=20261212-aeris-launcher-plus-8": "175809f83ea1952baddc85535cea724fb85782b3a0ecf3110aaebce978815315",
  "/js/core/startup.js?release=20261212-aeris-launcher-plus-8": "3b3fe2af83847cc6eb6357f29e5fa613b27936eca9c68d4630c4fcb99ceceb42",
  "/js/core/home-widget-layout.js?release=20261212-aeris-launcher-plus-8": "63839fac62806858e25a1457666379836701d513f33a5600f2dd11bb0ccb3eaf",
  "/js/core/home-widgets.js?release=20261212-aeris-launcher-plus-8": "4efa2f4894dd6d8c40516ffaec013a64a1a3d0a5760b0ce8b8302c608b5b703a",
  "/js/core/home-widget-data.js?release=20261212-aeris-launcher-plus-8": "26d7dec47ff09fb418da86bcc97498fc9c0ace9ab03905fcd24687be1886707a",
  "/js/transfer/upload-part.js?release=20261212-aeris-launcher-plus-8": "82fd99b7b2afa44d2d6f768dae44eb0c445e87583789d49ab12322c4b137b7a4",
  "/js/core/lazy-controller.js?release=20261212-aeris-launcher-plus-8": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261212-aeris-launcher-plus-8": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261212-aeris-launcher-plus-8": "a1651f0b2095cfec42164bb8390fbdefc1132f30d925babe19c1b73730fd7a14",
  "/js/finance/format.js?release=20261212-aeris-launcher-plus-8": "7c661d47064050a900d07d072cd407b763f9d90719d7f4768831e2160f23011a",
  "/js/tools/digest-worker.js?release=20261212-aeris-launcher-plus-8": "63875b0d89cc3245f10ab044115c13f43a7598cdd263f6a08bff971402650fc4",
  "/js/language/wrong-review.js?release=20261212-aeris-launcher-plus-8": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261212-aeris-launcher-plus-8": "339ab375d5fd41c790dbe18fa20812ced422f8c08500ced9ab28055fac2201a1",
  "/js/finance/money.js?release=20261212-aeris-launcher-plus-8": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261212-aeris-launcher-plus-8": "ddafddac154d7de505f81b550c2148451c933d2bbbad82b5799444e269484c60",
  "/js/account/policy-page.js?release=20261212-aeris-launcher-plus-8": "7d54511a956995afc6065f27ccac275dfb6657b3040f51d51ea4d8b8334562da",
  "/js/account/policy-version.js?release=20261212-aeris-launcher-plus-8": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261212-aeris-launcher-plus-8": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261212-aeris-launcher-plus-8": "e782861c291f744b10ed2fb1889d06296dd042f06210b3cba0f2701965e91912",
  "/js/core/home-preferences.js?release=20261212-aeris-launcher-plus-8": "d4c9eafdae8570e19eee1684bef86af8f15a67164d53d9b53521faff5d1113fc",
  "/js/core/home-floating.js?release=20261212-aeris-launcher-plus-8": "073de000fd19b194d710efc9d9e8233b85db915e61d0a33747995fd9ad5a8e02",
  "/js/tools/room-store.js?release=20261212-aeris-launcher-plus-8": "2715b04aa668705b5ee0878e1cc3c8f0b0932f2a9fe2be1d20184a8e98c45801",
  "/js/tools/room-client.js?release=20261212-aeris-launcher-plus-8": "d1b2828416f3a409a3376f9a33a0f834a72400c26cbd6afc098e1cb8b411137d",
  "/js/tools/room-crypto.js?release=20261212-aeris-launcher-plus-8": "756fdcccad671fe49bfcf3123cd80741fc50823dcb5d9d0a9cb9f6ee3e3b917a",
  "/js/tools/room-media.js?release=20261212-aeris-launcher-plus-8": "c6338f612871cf8b172a8484e6b0aa2ac4776edcbc7c4ed141797a9cd5eb3803",
  "/js/tools/openpgp-6.3.3.js?release=20261212-aeris-launcher-plus-8": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261212-aeris-launcher-plus-8": "d0e673cb6311cbeed803571a4b4def0f352f29db59e5c05bab535432108e8a37",
  "/js/language/study-plan.js?release=20261212-aeris-launcher-plus-8": "52bd8771f8008ef036ca9655af1c585f66812e57b1ef2fed5aec6826ac0338a7",
  "/js/language/study-planner-view.js?release=20261212-aeris-launcher-plus-8": "e26aa1efd310cd925943dbd01222e416e3fab309653e86014cd966b1385862f0",
  "/js/tools/share-viewer.js?release=20261212-aeris-launcher-plus-8": "3ef48ab2d4f14619f4b4962c43d19b1ecf6592dbf367b7fc22a11b4988dc86ac",
  "/share-entry.js?release=20261212-aeris-launcher-plus-8": "e877d759a61bb174db90e2924e16d9fd6c3cf8ec27380e3f17c31dbe26168b74",
  "/js/language/pk.js?release=20261212-aeris-launcher-plus-8": "6c82a515328ef83a57cd81ce6d6e5931878166b8944b0c6d35c8460d9058fb8b",
  "/js/tools/workflow-rule.js?release=20261212-aeris-launcher-plus-8": "d07ed449085de3e468e4b1ee7873c40fde8b126204472e79b3102fb98221830f",
  "/js/tools/workflow-automation.js?release=20261212-aeris-launcher-plus-8": "e91a4539ec38fa2c49915e8db32273b49e32f8e2c1df76320f7fefcacb1860f9"
});
const PUBLICATION_HASH = "f486e3bc06c3eb8f9c84bafd96f46939d46a5929d6f9ee8f4bb367f93df3e826";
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
