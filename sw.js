const CACHE = "wyj-shell-20261219-aeris-task61-sheet-es-modules";
const RELEASE = "20261219-aeris-task61-sheet";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261219-aeris-task61-sheet",
  "/product-ui.css?release=20261219-aeris-task61-sheet",
  "/design-system.css?release=20261219-aeris-task61-sheet",
  "/public-experience.css?release=20261219-aeris-task61-sheet",
  "/workspace-experience.css?release=20261219-aeris-task61-sheet",
  "/spatial-experience.css?release=20261219-aeris-task61-sheet",
  "/changelog.js?release=20261219-aeris-task61-sheet",
  "/learning-sync.js?release=20261219-aeris-task61-sheet",
  "/app.js?release=20261219-aeris-task61-sheet",
  "/js/core/api.js?release=20261219-aeris-task61-sheet",
  "/js/core/changelog.js?release=20261219-aeris-task61-sheet",
  "/js/core/capabilities.js?release=20261219-aeris-task61-sheet",
  "/js/core/config.js?release=20261219-aeris-task61-sheet",
  "/js/core/router.js?release=20261219-aeris-task61-sheet",
  "/js/core/session.js?release=20261219-aeris-task61-sheet",
  "/js/core/storage.js?release=20261219-aeris-task61-sheet",
  "/js/core/ui.js?release=20261219-aeris-task61-sheet",
  "/js/core/design-system.js?release=20261219-aeris-task61-sheet",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task61-sheet",
  "/js/core/download.js?release=20261219-aeris-task61-sheet",
  "/js/core/perf.js?release=20261219-aeris-task61-sheet",
  "/js/core/motion.js?release=20261219-aeris-task61-sheet",
  "/js/core/keyed-list.js?release=20261219-aeris-task61-sheet",
  "/js/core/public-experience.js?release=20261219-aeris-task61-sheet",
  "/favicon.ico?release=20261219-aeris-task61-sheet",
  "/assets/brand/favicon-32.png?release=20261219-aeris-task61-sheet",
  "/assets/brand/apple-touch-icon.png?release=20261219-aeris-task61-sheet",
  "/assets/brand/aeris-maskable-512.png?release=20261219-aeris-task61-sheet",
  "/assets/brand/aeris-lockup.png?release=20261219-aeris-task61-sheet",
  "/icon-192.png?release=20261219-aeris-task61-sheet",
  "/icon-512.png?release=20261219-aeris-task61-sheet",
  "/js/finance/app.js?release=20261219-aeris-task61-sheet",
  "/js/finance/candidates.js?release=20261219-aeris-task61-sheet",
  "/js/finance/disclosure.js?release=20261219-aeris-task61-sheet",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task61-sheet",
  "/js/transfer/app.js?release=20261219-aeris-task61-sheet",
  "/js/transfer/updates.js?release=20261219-aeris-task61-sheet",
  "/js/language/achievements.js?release=20261219-aeris-task61-sheet",
  "/js/language/history.js?release=20261219-aeris-task61-sheet",
  "/js/language/pdf.js?release=20261219-aeris-task61-sheet",
  "/js/language/mastery.js?release=20261219-aeris-task61-sheet",
  "/js/language/mastery-state.js?release=20261219-aeris-task61-sheet",
  "/js/language/mastery-journal.js?release=20261219-aeris-task61-sheet",
  "/js/language/quiz.js?release=20261219-aeris-task61-sheet",
  "/js/language/speech.js?release=20261219-aeris-task61-sheet",
  "/js/language/speech-rate.js?release=20261219-aeris-task61-sheet",
  "/js/language/sync-adapter.js?release=20261219-aeris-task61-sheet",
  "/js/language/wrong-book.js?release=20261219-aeris-task61-sheet",
  "/js/membership/account.js?release=20261219-aeris-task61-sheet",
  "/js/membership/plans.js?release=20261219-aeris-task61-sheet",
  "/js/membership/recharge.js?release=20261219-aeris-task61-sheet",
  "/js/admin/formatters.js?release=20261219-aeris-task61-sheet",
  "/tools.js?release=20261219-aeris-task61-sheet",
  "/js/tools/catalog.js?release=20261219-aeris-task61-sheet",
  "/js/tools/file.js?release=20261219-aeris-task61-sheet",
  "/js/tools/image.js?release=20261219-aeris-task61-sheet",
  "/js/tools/random.js?release=20261219-aeris-task61-sheet",
  "/js/tools/runner.js?release=20261219-aeris-task61-sheet",
  "/js/tools/temporary.js?release=20261219-aeris-task61-sheet",
  "/js/tools/text.js?release=20261219-aeris-task61-sheet",
  "/workflows.js?release=20261219-aeris-task61-sheet",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261219-aeris-task61-sheet",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261219-aeris-task61-sheet", "/js/core/feature-console.js?release=20261219-aeris-task61-sheet");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261219-aeris-task61-sheet");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261219-aeris-task61-sheet");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261219-aeris-task61-sheet", "/js/core/home-widget-data.js?release=20261219-aeris-task61-sheet");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261219-aeris-task61-sheet");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261219-aeris-task61-sheet", "/js/core/parked-rows.js?release=20261219-aeris-task61-sheet", "/js/core/dashboard.js?release=20261219-aeris-task61-sheet", "/js/finance/format.js?release=20261219-aeris-task61-sheet", "/js/tools/digest-worker.js?release=20261219-aeris-task61-sheet");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261219-aeris-task61-sheet",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task61-sheet",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261219-aeris-task61-sheet"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261219-aeris-task61-sheet", "/js/account/policy-page.js?release=20261219-aeris-task61-sheet", "/js/account/policy-version.js?release=20261219-aeris-task61-sheet", "/js/account/password-policy.js?release=20261219-aeris-task61-sheet", "/js/account/password-fields.js?release=20261219-aeris-task61-sheet"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261219-aeris-task61-sheet", "/js/core/home-floating.js?release=20261219-aeris-task61-sheet"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261219-aeris-task61-sheet",
  "/js/tools/room-client.js?release=20261219-aeris-task61-sheet",
  "/js/tools/room-crypto.js?release=20261219-aeris-task61-sheet",
  "/js/tools/room-media.js?release=20261219-aeris-task61-sheet",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task61-sheet",
  "/js/tools/room.js?release=20261219-aeris-task61-sheet",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261219-aeris-task61-sheet",
  "/js/language/study-planner-view.js?release=20261219-aeris-task61-sheet",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261219-aeris-task61-sheet",
  "/share-entry.js?release=20261219-aeris-task61-sheet",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261219-aeris-task61-sheet"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261219-aeris-task61-sheet",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task61-sheet",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261219-aeris-task61-sheet",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task61-sheet",
  "/js/core/locale.js?release=20261219-aeris-task61-sheet",
  "/js/core/messages.js?release=20261219-aeris-task61-sheet",
  "/js/core/language-preference.js?release=20261219-aeris-task61-sheet",
  "/js/core/i18n.js?release=20261219-aeris-task61-sheet",
];
const TASK54_SHELL = [
  "/js/account/backup-envelope.js?release=20261219-aeris-task61-sheet",
  "/js/account/security-copy.js?release=20261219-aeris-task61-sheet",
  "/js/account/site-messages.js?release=20261219-aeris-task61-sheet",
  "/js/admin/console.js?release=20261219-aeris-task61-sheet",
  "/js/core/html.js?release=20261219-aeris-task61-sheet",
  "/js/core/messages/features.js?release=20261219-aeris-task61-sheet",
  "/js/core/messages/operations.js?release=20261219-aeris-task61-sheet",
  "/js/core/messages/services.js?release=20261219-aeris-task61-sheet",
  "/js/core/messages/workspace.js?release=20261219-aeris-task61-sheet",
  "/js/core/offline-recovery.js?release=20261219-aeris-task61-sheet",
  "/js/core/product-updates.js?release=20261219-aeris-task61-sheet",
  "/js/core/public-trial.js?release=20261219-aeris-task61-sheet",
  "/js/finance/ledger-model.js?release=20261219-aeris-task61-sheet",
  "/js/language/practice.js?release=20261219-aeris-task61-sheet",
  "/js/language/review.js?release=20261219-aeris-task61-sheet",
  "/js/language/session-storage.js?release=20261219-aeris-task61-sheet",
  "/js/language/study-dashboard.js?release=20261219-aeris-task61-sheet",
  "/js/language/sync-controller.js?release=20261219-aeris-task61-sheet",
  "/js/membership/checkout.js?release=20261219-aeris-task61-sheet",
  "/js/tools/file-image-view.js?release=20261219-aeris-task61-sheet",
  "/js/tools/random-view.js?release=20261219-aeris-task61-sheet",
  "/js/tools/text-view.js?release=20261219-aeris-task61-sheet",
  "/js/tools/workflow-edges.js?release=20261219-aeris-task61-sheet",
  "/js/tools/workflow-io.js?release=20261219-aeris-task61-sheet",
  "/js/tools/workflow-runner.js?release=20261219-aeris-task61-sheet",
  "/js/transfer/queue.js?release=20261219-aeris-task61-sheet",
];
const TASK57_SHELL = [
  "/js/core/entry-guard.js?release=20261219-aeris-task61-sheet",
  "/assets/knowledge.css?release=20261219-aeris-task61-sheet",
  "/assets/curriculum.css?release=20261219-aeris-task61-sheet",
  "/assets/profile.css?release=20261219-aeris-task61-sheet",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL, ...TASK54_SHELL, ...TASK57_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "bb76c93339eb08de23bd956b002fa012c2435b90ea19186cdafd506cf587d5fb",
  "/index.html": "bb76c93339eb08de23bd956b002fa012c2435b90ea19186cdafd506cf587d5fb",
  "/styles.css?release=20261219-aeris-task61-sheet": "cb4dad7abefb9fbf6af98fd4777b810d191c4bb34cea4fda0b5e8378838e217e",
  "/product-ui.css?release=20261219-aeris-task61-sheet": "f0f79ff3c9d7bbb92d9bc6fc81969f1080e4a73b5c9e9ec4dd87bf0eec45b18e",
  "/design-system.css?release=20261219-aeris-task61-sheet": "a9fd3c982b960bcd1d3f773237e45c4a240ead20abf3375e2449c7c73cac6822",
  "/public-experience.css?release=20261219-aeris-task61-sheet": "2535d483b0be92884dd4b8f590d5a6f3edc0b2796da24337b123c64be595b77c",
  "/workspace-experience.css?release=20261219-aeris-task61-sheet": "efcad34e4328548afa226656ab01388f2c3c663d291baab28dbdf5431800149e",
  "/spatial-experience.css?release=20261219-aeris-task61-sheet": "e61351b549ddf26171c5d0ff9891e8de2ecacdb8f5a5918fb73d6296f1f31bad",
  "/changelog.js?release=20261219-aeris-task61-sheet": "e998d5b76eb8607b80846a7cd7675179d25cf58798a08766818c4b7aa8f6a1bf",
  "/learning-sync.js?release=20261219-aeris-task61-sheet": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261219-aeris-task61-sheet": "7fb8972a1923c82f6e2d57373f32b8ff0230f2a8395d5f623d02a96b6fb5d199",
  "/js/core/api.js?release=20261219-aeris-task61-sheet": "55646522c5c654792075edf69715323d3331a9321c4d5e7d264de252eea8c557",
  "/js/core/changelog.js?release=20261219-aeris-task61-sheet": "a892bdb54016cdcb372dacb09b8219732393f15b07eb137e9254f5f35732baef",
  "/js/core/capabilities.js?release=20261219-aeris-task61-sheet": "203bbd017b27c5c41b7825bc3527ff41460112673a53153b393b5db033c2db3e",
  "/js/core/config.js?release=20261219-aeris-task61-sheet": "60fc3c4ff1d8a0b506f9b7566edbee8d2239c870f6e3c9c3477c813dd92e7811",
  "/js/core/router.js?release=20261219-aeris-task61-sheet": "706e76374c3253686669233aba056caf3052bd44a37f0250e67ae87e3f968bbb",
  "/js/core/session.js?release=20261219-aeris-task61-sheet": "4744c54edab0610ec7099f50462f2b3ab9fe4ac45b58a7b8ec2153d14f2fffe3",
  "/js/core/storage.js?release=20261219-aeris-task61-sheet": "b4e5867274040b64fa0fa61302700fdc49f3c207294d44404539fdfa8a75ba40",
  "/js/core/ui.js?release=20261219-aeris-task61-sheet": "c30489ab38b6044c15c309f6220749361d44f26c0182d2ee428554ad29064e76",
  "/js/core/design-system.js?release=20261219-aeris-task61-sheet": "922e6bc0bf8b5c43aa997dd8e08b35dd4c962bc0628d0bcab39f8fbd8973ee66",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task61-sheet": "fdd4b9a1bb3ad8c46f3f736dd53e781945bf2c25dd817f3f5cb95ffae092e24f",
  "/js/core/download.js?release=20261219-aeris-task61-sheet": "8ac1f71e1baf4730e572d28cdbc48b91d09157503476c8cbcdeaf0e5e4447416",
  "/js/core/perf.js?release=20261219-aeris-task61-sheet": "7caf4c4d81988f2a89c89fa15257a293ba9dc424e240af556e01b8129858b7ba",
  "/js/core/motion.js?release=20261219-aeris-task61-sheet": "c1e2dbdc83413a9a08a608ecd1ee8ae3e0b7be9455859d6d9b39daa983586c89",
  "/js/core/keyed-list.js?release=20261219-aeris-task61-sheet": "c97a5f71b72c4f65f333351054a251cabada35d72be5bc36a2ab34c6787261eb",
  "/js/core/public-experience.js?release=20261219-aeris-task61-sheet": "b1508162d424d37fa7cbc616f7992a5a3aa2249b5bb575a7c0d4a31fc04876e3",
  "/js/finance/app.js?release=20261219-aeris-task61-sheet": "79c702b9ad245bfc568c505e2d99364caff96ea09e0157c375af3e9391d026c6",
  "/js/finance/candidates.js?release=20261219-aeris-task61-sheet": "6e226e1056ed9bc3c971c693f2bb7ddb15c432615414818a32a842272e7bedb0",
  "/js/finance/disclosure.js?release=20261219-aeris-task61-sheet": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task61-sheet": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261219-aeris-task61-sheet": "fe207ac7d109a79cac26d2a6d6a5a7130b7230ab895d3e19e1a4cf93970c32f7",
  "/js/transfer/updates.js?release=20261219-aeris-task61-sheet": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261219-aeris-task61-sheet": "2051222fbc5e20d108d6c203cd3d4e65f4067b2f15e40a9858cf6319dc405310",
  "/js/language/history.js?release=20261219-aeris-task61-sheet": "4dd6caddda7476940b3deead0e4876b95aa050cbdb096f3de29137507a7aa21e",
  "/js/language/pdf.js?release=20261219-aeris-task61-sheet": "ceddd2f2276536edba7186b471192643a39c40d6ef9410aac44c1a6a57d9b4af",
  "/js/language/mastery.js?release=20261219-aeris-task61-sheet": "f434587bd0f4426bc54a3f0733da571c6b3ef67df71e1cdd609d470da8cd17c4",
  "/js/language/mastery-state.js?release=20261219-aeris-task61-sheet": "4f8bbd5316db3cb16a8a51b601b77fb695df943c0093b328c656e15856732045",
  "/js/language/mastery-journal.js?release=20261219-aeris-task61-sheet": "5b2c367f94d882e6b8fc19ada82b51924cf15e015ab1a8cde9fa9d50847d5217",
  "/js/language/quiz.js?release=20261219-aeris-task61-sheet": "def071562856fac782de4d019a2759a7e6c58281568f3d4c013fca3e65c2b6d3",
  "/js/language/speech.js?release=20261219-aeris-task61-sheet": "b4f90588ebd7e847e5bdb2d8c2e22e1d916c0c5b9ae9fb59d4bc2e307756f4d7",
  "/js/language/speech-rate.js?release=20261219-aeris-task61-sheet": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261219-aeris-task61-sheet": "28f0cbfa7c99bac6eea184c0577699213e95fdf9f5f91dabf2a95f9eefb3a894",
  "/js/language/wrong-book.js?release=20261219-aeris-task61-sheet": "d3d1caf89e8ea96931775689b7112adbd6e7588d8606defb9ead663d919e0876",
  "/js/membership/account.js?release=20261219-aeris-task61-sheet": "5788057214ee856d372f0aea5b8887f165056b99a5e485226d3bb96317fb7f5f",
  "/js/membership/plans.js?release=20261219-aeris-task61-sheet": "fa59fd35398495d58c7dfc9fcaf903436e0e76505ed5f35f8206ba30fe5eb0a2",
  "/js/membership/recharge.js?release=20261219-aeris-task61-sheet": "082cbbe90107f2b7e35b0eeecc3772db1438efea39d3aa6003fc03962357cf69",
  "/js/admin/formatters.js?release=20261219-aeris-task61-sheet": "0cb66d085b987cf20af9ea2d0555dfad445081a921e145d41050ec32c507163b",
  "/tools.js?release=20261219-aeris-task61-sheet": "762a72f78db373cad0d380cd99fbe770b15f0e6c11e9811fea33683a920ba39b",
  "/js/tools/catalog.js?release=20261219-aeris-task61-sheet": "85078fa154aa9c3f62454b0259985aba8b703c082a9cc59ec6882e8bc21e9216",
  "/js/tools/file.js?release=20261219-aeris-task61-sheet": "b2b24b7062798a8969c30baa8d22231cdf6fc5654a87933c2cd54b88b1ffb0e6",
  "/js/tools/image.js?release=20261219-aeris-task61-sheet": "384a0fa331b75cca832b899eae69c4373823b1d977da50a4198a925d213ee4e0",
  "/js/tools/random.js?release=20261219-aeris-task61-sheet": "28252b5a550596cc77c283f45fabb45d846cc745e492133ddf92053d233586d3",
  "/js/tools/runner.js?release=20261219-aeris-task61-sheet": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261219-aeris-task61-sheet": "92585d288bfbe4c5252888e48b97d648e6b1068eaa16d6f875bc685214001516",
  "/js/tools/text.js?release=20261219-aeris-task61-sheet": "3f53f5ee5d69bf686ee6f080e1388fd86e06d15dde5bc5e3cd21d0ba8dd3248f",
  "/workflows.js?release=20261219-aeris-task61-sheet": "a4e375d29a6e9dd5b992729f33f07e1daff74538c334e9555a8d126e174cbc79",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261219-aeris-task61-sheet": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261219-aeris-task61-sheet": "ef193b0510fec740aaf3eef9537b0c747070349f04df834e390ee58b0c966cb4",
  "/js/core/feature-console.js?release=20261219-aeris-task61-sheet": "9c5577f41d9dba4ba0baac9c4cd411342357405b319976f47d7cc6c2e3592557",
  "/js/core/startup.js?release=20261219-aeris-task61-sheet": "c3f58f5e5f2ca512a30759869ac6a1bfcf44876921fb8d9f4ffff402b9f41a73",
  "/js/core/home-widget-layout.js?release=20261219-aeris-task61-sheet": "f96aafba8c164ecb3f4692fca9a00ea74bc0d9424a074296e618e7d89f9fc7e6",
  "/js/core/home-widgets.js?release=20261219-aeris-task61-sheet": "fa675546a72ff8754263ebdc7254107e7a322d3bb4ed323dae9680e6238510d3",
  "/js/core/home-widget-data.js?release=20261219-aeris-task61-sheet": "e4a61eb0a9721d3fa8ef5c24ade40adcafd16287cece42bbc2284a3977a9735f",
  "/js/transfer/upload-part.js?release=20261219-aeris-task61-sheet": "4a31d745ce8fd7be046151919f610eeec301a6389dc29787c1cf0ebb75ba7200",
  "/js/core/lazy-controller.js?release=20261219-aeris-task61-sheet": "05e1e819793b8230383baf3e10cc21ea3a777f94845389f411500fbfdf1695fd",
  "/js/core/parked-rows.js?release=20261219-aeris-task61-sheet": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261219-aeris-task61-sheet": "9c425978c1993a8b2711cd49de6d1ce4aba9cb929fd3f1b238f698a2b0c4c226",
  "/js/finance/format.js?release=20261219-aeris-task61-sheet": "8b89721462226b400b747577f9ca66e1b7664baeaba8895c3b2bf61ea39136a2",
  "/js/tools/digest-worker.js?release=20261219-aeris-task61-sheet": "5dfe17b51d02fa8f79ec3fe242581706319031d8ee69cbbe61bdc390154ec935",
  "/js/language/wrong-review.js?release=20261219-aeris-task61-sheet": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task61-sheet": "c65612fce36864f022a2283ee919c4251a19d202831d53faa75290947ff38ef6",
  "/js/finance/money.js?release=20261219-aeris-task61-sheet": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261219-aeris-task61-sheet": "5413baa53c60d6411e8211b2877a8a60c337faf51fcd9223bb715db121c6cffe",
  "/js/account/policy-page.js?release=20261219-aeris-task61-sheet": "f2db2d5cf921ef9b89a54443ae96da159b59c50b5d8f42f57c1d496c14366a2e",
  "/js/account/policy-version.js?release=20261219-aeris-task61-sheet": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261219-aeris-task61-sheet": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261219-aeris-task61-sheet": "4ae0f19b65f0a5064e6e1656e428c426fd682949af36d7eccba6dc78b01f0308",
  "/js/core/home-preferences.js?release=20261219-aeris-task61-sheet": "126aaeeb3dabdc5ba3b4452d0a526e2b889901efcd6f00521ee13bdcf9e7360f",
  "/js/core/home-floating.js?release=20261219-aeris-task61-sheet": "1bacd3cfb37534399e9ba044894c815ee1aa8c7f1e5cce5f16e79d2e893694fc",
  "/js/tools/room-store.js?release=20261219-aeris-task61-sheet": "bb74a5aac06d3fb5112ce36cd77eec25d80b5a926d6b47f96ec5aa5638e2ad0b",
  "/js/tools/room-client.js?release=20261219-aeris-task61-sheet": "a981f50c867a2ad024dd6291b43148f7dd550ba2f1c468239a5c183b872c8c21",
  "/js/tools/room-crypto.js?release=20261219-aeris-task61-sheet": "b3ed00195d82405e952777b6b6af14d26fddd26ba2a8048d96e542d01d1e7e4b",
  "/js/tools/room-media.js?release=20261219-aeris-task61-sheet": "86e3c9333726b8fb20d20b5b93b5653a17f48ac4210a8b8f2f1abf63df39d292",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task61-sheet": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261219-aeris-task61-sheet": "5d39c4fe45743e7be863e9a05f6c4e1296316af6048eceb18d48dadb993acdad",
  "/js/language/study-plan.js?release=20261219-aeris-task61-sheet": "a45cd14bcb1439f22913ce0be71c2770e53bb05f8f9f0ed93c1a225905bcbc14",
  "/js/language/study-planner-view.js?release=20261219-aeris-task61-sheet": "d0496217064a8566c4ed22a63858129e84631e60ba39c9a24dd37d3f9fa43041",
  "/js/tools/share-viewer.js?release=20261219-aeris-task61-sheet": "318f18e0aba67816d8919c4ada2e5f8eb075e58617baea4a4e8389f43c60243b",
  "/share-entry.js?release=20261219-aeris-task61-sheet": "b3343b878808e564c77f565cc553dc4273bfca7b797f2fea9f9617553932f9cf",
  "/js/language/pk.js?release=20261219-aeris-task61-sheet": "e98a50d00994c3d08e7ccae5d73e0e499675250f31b32a00561b94900a982f2a",
  "/js/tools/workflow-rule.js?release=20261219-aeris-task61-sheet": "52cae5dc739fb12b05f19ec9459a1ca84ada0b6cda039b35e12118828dba20af",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task61-sheet": "c202f7ef8be274b195aaffdbfc71bf8971ce2a906220f03a33c377a1da989ef9",
  "/js/account/event-copy.js?release=20261219-aeris-task61-sheet": "d26efe1cc6d8e8dc78646b7a51477dade1400b52336d03d49c512d9ae1445d6b",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task61-sheet": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261219-aeris-task61-sheet": "04acf6668035557d9071b6392af6f46ee1760d3e2d72aeb72744ffc00c868ab3",
  "/js/core/messages.js?release=20261219-aeris-task61-sheet": "17a319204382ac4ea6eae2a673e7767245eb2d6771b65015c6f16878f2ee5a40",
  "/js/core/language-preference.js?release=20261219-aeris-task61-sheet": "a355aed834c529936c752e66f3de0e33d91a245f306edba8df529f69be991958",
  "/js/core/i18n.js?release=20261219-aeris-task61-sheet": "9d4ad9554dd5e8354708dfa0d37c06fa7aee3c9fc4b4303a5eb60cd8c72f35f0",
  "/js/account/backup-envelope.js?release=20261219-aeris-task61-sheet": "86470e10d1129c1f0e27075c7a7cd9d59a68bf85482c5cca8a9973fd8768912d",
  "/js/account/security-copy.js?release=20261219-aeris-task61-sheet": "58a76ae964e6798de6d7d6aa899b9b881095440b45588817634ceb4e411fd541",
  "/js/account/site-messages.js?release=20261219-aeris-task61-sheet": "d2c14d6b276ccd445692bf4d8dec7ee25b1d6da4c0c3f2d2e469fe1231b56bcf",
  "/js/admin/console.js?release=20261219-aeris-task61-sheet": "4a9ecfd0183f3990ec1736f897fb9e0ba18acebb33a9d7017d556285258a95a4",
  "/js/core/html.js?release=20261219-aeris-task61-sheet": "2e58d0cc769cae7239a37731fe7bae080503b4fb7df170d97cf2704f46c60944",
  "/js/core/messages/features.js?release=20261219-aeris-task61-sheet": "809fbd110a91f55c7fe8be23eb02fca1ed63636b715141202d5f37c89c56d619",
  "/js/core/messages/operations.js?release=20261219-aeris-task61-sheet": "bc288856ca026909514553476d07c364eed08069662d575aa03b0308426694b6",
  "/js/core/messages/services.js?release=20261219-aeris-task61-sheet": "5e0fce1b47c9bb2fc13e22113b3dc1708b85e81168cdf51aca1485ad7ff31025",
  "/js/core/messages/workspace.js?release=20261219-aeris-task61-sheet": "624760c6571db4dd74c5177758d7f39be563208094c9056e8ea2d9da1f04b46f",
  "/js/core/offline-recovery.js?release=20261219-aeris-task61-sheet": "2a7693673a4dbead1391a4a893f300aa6374fa47e1b6fa466a99e67b478dda10",
  "/js/core/product-updates.js?release=20261219-aeris-task61-sheet": "9fc9cacdc20c338d1f5b84c9af3b43485977c319a07c922875da6cbe4d522e8a",
  "/js/core/public-trial.js?release=20261219-aeris-task61-sheet": "b09bd5086877a00b95cd6222483123c65389be542f088c8670bbf11e42cd6525",
  "/js/finance/ledger-model.js?release=20261219-aeris-task61-sheet": "14e726c5c7c70954697d5f361cfce9c339dccb843f27628167175a4dfc72860f",
  "/js/language/practice.js?release=20261219-aeris-task61-sheet": "f8c6a16d39283f4e7eb48e16926a661e88130a2bc5fb1cdffff9d095e4795ac8",
  "/js/language/review.js?release=20261219-aeris-task61-sheet": "627ac27248dcb3b247bdf2a8bd14decb5054461e0e3aaf5278983220bab87bc3",
  "/js/language/session-storage.js?release=20261219-aeris-task61-sheet": "499f6081e449b2c541998cee7ee855556fe88b56667e46acccb35216e4aca0e7",
  "/js/language/study-dashboard.js?release=20261219-aeris-task61-sheet": "15ebb24aa9a4947853ea299ce12f77712373f1c69f01f616f23d70b0c5711eec",
  "/js/language/sync-controller.js?release=20261219-aeris-task61-sheet": "340eb27ee48262240f5b8abb0b74849aa52c62bdc37613e88a51f5a55c79b968",
  "/js/membership/checkout.js?release=20261219-aeris-task61-sheet": "8a3dc2853a4881d9b252f4db076614cd17c1755f8922839964336a2c175a5834",
  "/js/tools/file-image-view.js?release=20261219-aeris-task61-sheet": "6a5a71f75da9a0f787f6cd1fe6fcf19e7ddf30659834cd856654e42b7f405dca",
  "/js/tools/random-view.js?release=20261219-aeris-task61-sheet": "3576791d29f083c5584c4d0bf48febfb20c742271d63ac1ff57d8c988957c871",
  "/js/tools/text-view.js?release=20261219-aeris-task61-sheet": "b3e610e5b55e628aaa5301c378e442a4cd116b2d744b63742359f39da80d4246",
  "/js/tools/workflow-edges.js?release=20261219-aeris-task61-sheet": "73ce3410cb61fb2ddc09f252eff3d346c798ecdf8279d1c83cc2df5c4e91b748",
  "/js/tools/workflow-io.js?release=20261219-aeris-task61-sheet": "811188f24f3f38f4d2b4eecb0f23a1cc503e9ad58ff6b78ad2a94ce3f12d0d3c",
  "/js/tools/workflow-runner.js?release=20261219-aeris-task61-sheet": "abe42a6a0b12d872a8568c5904db86f7981b109bbba13f655665d37ed594aa45",
  "/js/transfer/queue.js?release=20261219-aeris-task61-sheet": "806ad0e094c879242b7b4be97f598c39d5021e516e8b2b9712c8f5e8da96c5ca",
  "/js/core/entry-guard.js?release=20261219-aeris-task61-sheet": "c7b18569fbbbd0ef79ce1fc90671ff36eadc0c82daf6a8c24b6c78935a26fc17",
  "/assets/knowledge.css?release=20261219-aeris-task61-sheet": "7215540826736af0699450ebde1641a5a97c9c24a6e4b4046afc60bbe7a58ec7",
  "/assets/curriculum.css?release=20261219-aeris-task61-sheet": "6c1311a82a9d6bcd95eb388d855ed63777b057e18ccfda58d94378a975952285",
  "/assets/profile.css?release=20261219-aeris-task61-sheet": "832612419e4af339c82b60637f2c9db88fefdd3e36ba762f00c3a951ed122740"
});
const PUBLICATION_HASH = "2cf9b25309d0a1249a5a70800f9577e6d0fd665e7ee6581d90a81263db934128";
const PUBLICATION_CACHE = `${CACHE}-task26-${PUBLICATION_HASH.slice(0, 16)}`;
const PUBLICATION_MARKER = "/__aeris/task26-publication";

async function matchesPublicationAsset(asset, response) {
  const expected = TASK26_INTEGRITY[asset];
  if (!expected) return true;
  const text = (await response.clone().text()).replace(/\r\n?/g, "\n");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, "0")).join("") === expected;
}

// This runs only if even the cached document is unavailable. A worker
// cannot read the account's localStorage, so use the device preferences.
function offlineNavigation() {
  const languages = self.navigator?.languages || [self.navigator?.language];
  const tag = languages.find(value => /^(zh|ja|en)(-|$)/i.test(value));
  const language = tag ? tag.slice(0,2).toLowerCase() : 'zh';
  const message = {
    zh:'网络暂时不可用，请联网后刷新。',
    en:'You’re offline. Reconnect and refresh this page.',
    ja:'ネットワークに接続してから、このページを再読み込みしてください。',
  }[language];
  return new Response(message, {status:503,headers:{
    'Content-Type':'text/plain; charset=utf-8',
    'Content-Language': language==='zh'?'zh-CN':language,
  }});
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
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/") || url.pathname === "/u" || url.pathname.startsWith("/u/")) return;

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
          return cached || offlineNavigation();
        }
      })(),
    );
    return;
  }

  event.respondWith(matchingAsset(request, url));
});
