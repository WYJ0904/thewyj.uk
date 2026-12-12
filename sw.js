const CACHE = "wyj-shell-20261212-aeris-temp-chat38-rc1-es-modules";
const RELEASE = "20261212-aeris-temp-chat38-rc1";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261212-aeris-temp-chat38-rc1",
  "/product-ui.css?release=20261212-aeris-temp-chat38-rc1",
  "/design-system.css?release=20261212-aeris-temp-chat38-rc1",
  "/public-experience.css?release=20261212-aeris-temp-chat38-rc1",
  "/workspace-experience.css?release=20261212-aeris-temp-chat38-rc1",
  "/spatial-experience.css?release=20261212-aeris-temp-chat38-rc1",
  "/changelog.js?release=20261212-aeris-temp-chat38-rc1",
  "/learning-sync.js?release=20261212-aeris-temp-chat38-rc1",
  "/app.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/core/api.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/core/changelog.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/core/capabilities.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/core/config.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/core/router.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/core/session.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/core/storage.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/core/ui.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/core/design-system.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/core/public-ui-policy.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/core/download.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/core/perf.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/core/motion.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/core/keyed-list.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/core/public-experience.js?release=20261212-aeris-temp-chat38-rc1",
  "/favicon.ico?release=20261212-aeris-temp-chat38-rc1",
  "/assets/brand/favicon-32.png?release=20261212-aeris-temp-chat38-rc1",
  "/assets/brand/apple-touch-icon.png?release=20261212-aeris-temp-chat38-rc1",
  "/assets/brand/aeris-maskable-512.png?release=20261212-aeris-temp-chat38-rc1",
  "/assets/brand/aeris-lockup.png?release=20261212-aeris-temp-chat38-rc1",
  "/icon-192.png?release=20261212-aeris-temp-chat38-rc1",
  "/icon-512.png?release=20261212-aeris-temp-chat38-rc1",
  "/js/finance/app.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/finance/candidates.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/finance/disclosure.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/finance/notification-ledger.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/transfer/app.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/transfer/updates.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/language/achievements.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/language/history.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/language/pdf.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/language/mastery.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/language/mastery-state.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/language/mastery-journal.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/language/quiz.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/language/speech.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/language/speech-rate.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/language/sync-adapter.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/language/wrong-book.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/membership/account.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/membership/plans.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/membership/recharge.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/admin/formatters.js?release=20261212-aeris-temp-chat38-rc1",
  "/tools.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/tools/catalog.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/tools/file.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/tools/image.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/tools/random.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/tools/runner.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/tools/temporary.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/tools/text.js?release=20261212-aeris-temp-chat38-rc1",
  "/workflows.js?release=20261212-aeris-temp-chat38-rc1",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261212-aeris-temp-chat38-rc1",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261212-aeris-temp-chat38-rc1", "/js/core/feature-console.js?release=20261212-aeris-temp-chat38-rc1");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261212-aeris-temp-chat38-rc1");
const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261212-aeris-temp-chat38-rc1", "/js/core/home-floating.js?release=20261212-aeris-temp-chat38-rc1"];
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261212-aeris-temp-chat38-rc1");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261212-aeris-temp-chat38-rc1", "/js/core/home-widget-data.js?release=20261212-aeris-temp-chat38-rc1");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261212-aeris-temp-chat38-rc1");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261212-aeris-temp-chat38-rc1", "/js/core/parked-rows.js?release=20261212-aeris-temp-chat38-rc1", "/js/core/dashboard.js?release=20261212-aeris-temp-chat38-rc1", "/js/finance/format.js?release=20261212-aeris-temp-chat38-rc1", "/js/tools/digest-worker.js?release=20261212-aeris-temp-chat38-rc1");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/language/wrong-review-sync.js?release=20261212-aeris-temp-chat38-rc1",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261212-aeris-temp-chat38-rc1"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261212-aeris-temp-chat38-rc1", "/js/account/policy-page.js?release=20261212-aeris-temp-chat38-rc1", "/js/account/policy-version.js?release=20261212-aeris-temp-chat38-rc1", "/js/account/password-policy.js?release=20261212-aeris-temp-chat38-rc1", "/js/account/password-fields.js?release=20261212-aeris-temp-chat38-rc1"];

const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/tools/room-client.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/tools/room-crypto.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/tools/openpgp-6.3.3.js?release=20261212-aeris-temp-chat38-rc1",
  "/js/tools/room.js?release=20261212-aeris-temp-chat38-rc1",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind the current S0 shell plus Task27 additions.
const TASK26_INTEGRITY = Object.freeze({
  "/": "280c541434cd27fa52bef40110f5d9cb54361125105a16a02efaa6c493143461",
  "/index.html": "280c541434cd27fa52bef40110f5d9cb54361125105a16a02efaa6c493143461",
  "/styles.css?release=20261212-aeris-temp-chat38-rc1": "2ff3d395eb27b4f61c1265008e234cea214d9747da637a42454ba7114d9f4910",
  "/product-ui.css?release=20261212-aeris-temp-chat38-rc1": "3b33cb722ff38e457176173c814263229ec6b9df34da0be4c1f7d633680a1814",
  "/design-system.css?release=20261212-aeris-temp-chat38-rc1": "1cdb62d8d4601c591713d04ebe9912fbbe0f4a1a975201f505dee007538b6142",
  "/public-experience.css?release=20261212-aeris-temp-chat38-rc1": "77e006b87f0895419687964c8123f8659fdeee98daabf05f13a72ed01d83e06d",
  "/workspace-experience.css?release=20261212-aeris-temp-chat38-rc1": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261212-aeris-temp-chat38-rc1": "9dbfa3f9131518fefc592ff5e6471c470777ce4b93607d8ce4802ba6ba7930fa",
  "/changelog.js?release=20261212-aeris-temp-chat38-rc1": "9e06982b705bd60ad58229f5a4c37d053858e362df64bdd088b32977dbfaa2de",
  "/learning-sync.js?release=20261212-aeris-temp-chat38-rc1": "74ced24b8dab7c8ad16dc6b4b68ff81a89e968d18a607bbba6b066a8bee7727d",
  "/app.js?release=20261212-aeris-temp-chat38-rc1": "a2dbeef4ba31828c06d2407c659c7baa3518415a534bc98077255d6438dba5c1",
  "/js/core/api.js?release=20261212-aeris-temp-chat38-rc1": "48de947e57b207e76badda32b04fce10abed9dc24d57b0201eb6b0b9cdf65352",
  "/js/core/changelog.js?release=20261212-aeris-temp-chat38-rc1": "bd32be8f44b5b9c7bd77aed63e320e0d6f1e752deb74ee9961e7ef8dadb53125",
  "/js/core/capabilities.js?release=20261212-aeris-temp-chat38-rc1": "01a07b545f76a18aa05b1c98589b093f0c4a30597d4acd5a7efc5c9ec1ef2b56",
  "/js/core/config.js?release=20261212-aeris-temp-chat38-rc1": "a8eca3c8bfa60f78bdf1b831e3cf9f957bb6ae071197fb101dc39bb6c3c7b6e1",
  "/js/core/router.js?release=20261212-aeris-temp-chat38-rc1": "f4c1e36bb1b2d55df597553491ea718f64b03e86babda3d0f442624dda11ca3d",
  "/js/core/session.js?release=20261212-aeris-temp-chat38-rc1": "5463e182ce7a261557dafa6f6ed4840c9aad0a2da0d94e1e3872d9b5b4d3928d",
  "/js/core/storage.js?release=20261212-aeris-temp-chat38-rc1": "08879c537e0308645e03264fae81fc842995e8fb0198d4c40529475d5dc0e1ba",
  "/js/core/ui.js?release=20261212-aeris-temp-chat38-rc1": "af8ce6fd9d5b418d1a253966c80cdfadfaf1d8d32855e90f89165c4dca2e5069",
  "/js/core/design-system.js?release=20261212-aeris-temp-chat38-rc1": "a6406a195992cbf807fa0ebc283beddabc8406557722fa79784f9483da996855",
  "/js/core/public-ui-policy.js?release=20261212-aeris-temp-chat38-rc1": "0ba84e2ad06a282b2805d8eb5886c6fb2779439adb95a2a4d79ea4027898f823",
  "/js/core/download.js?release=20261212-aeris-temp-chat38-rc1": "74f6e124985edae142f0d636f07e25711e74ad2bd738a449ec5f20f82882c0fe",
  "/js/core/perf.js?release=20261212-aeris-temp-chat38-rc1": "add801f4828b3de5510cab3aa278b388ebbfe63ab940afeeb7de0954b4d58779",
  "/js/core/motion.js?release=20261212-aeris-temp-chat38-rc1": "177ab5356475693f918fcad7427247a07ab0d5929d896f90f9ab93df92dbec1b",
  "/js/core/keyed-list.js?release=20261212-aeris-temp-chat38-rc1": "6f5f9a8d171c1f2664e8e01c9f2611dc4fd0c2216bfc53456cc9560526ab7280",
  "/js/core/public-experience.js?release=20261212-aeris-temp-chat38-rc1": "fc3726357d982c8d089cdf3c5199b441aa61e45c0a5da74e456774d918588036",
  "/js/finance/app.js?release=20261212-aeris-temp-chat38-rc1": "686f993f427d3b793ea35addea76231b836f2911c4f31343d5d6955c4b0a35dc",
  "/js/finance/candidates.js?release=20261212-aeris-temp-chat38-rc1": "6407ab00e18a1f06b60ee2cc7bb946365b94443c3713467461d43849d9a51e5a",
  "/js/finance/disclosure.js?release=20261212-aeris-temp-chat38-rc1": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261212-aeris-temp-chat38-rc1": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261212-aeris-temp-chat38-rc1": "13304f95bd117adc90779f055457f6383fcd249e900464cbe0e8f8efadf1f85e",
  "/js/transfer/updates.js?release=20261212-aeris-temp-chat38-rc1": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261212-aeris-temp-chat38-rc1": "bb77dda53bb83c6c3cc3e0cb1113476b0f3b44aebea205704d806bd2611500ca",
  "/js/language/history.js?release=20261212-aeris-temp-chat38-rc1": "2734502879276afec424ac1b90cfbb10f3b550dd2fcfda24e159410d53c04889",
  "/js/language/pdf.js?release=20261212-aeris-temp-chat38-rc1": "59662916aade5334b395563d903780e757d714c36bc6dd0a48a3bb24fb5a17eb",
  "/js/language/mastery.js?release=20261212-aeris-temp-chat38-rc1": "c8d5b1c2ae186d86fe278522a1d655b5ada2413dfb4079eef46503883233b78b",
  "/js/language/mastery-state.js?release=20261212-aeris-temp-chat38-rc1": "94dc4e4c9253a9d0fa8aed57ec81b3029926dd8642eec7b3edbbc5808edca478",
  "/js/language/mastery-journal.js?release=20261212-aeris-temp-chat38-rc1": "1a3987a4e79e871d8ab6599589cd5ce183086d721e47b37126ff55e4d77dfd4e",
  "/js/language/quiz.js?release=20261212-aeris-temp-chat38-rc1": "cd4546dc7e48876bac503c49e259267bde99b79ab0cf5565cb917c1ed031e3b0",
  "/js/language/speech.js?release=20261212-aeris-temp-chat38-rc1": "a6c7ab6b03d7e8499abef932670e18e013f0e65cb1a4cf6192e67fe50541bf6c",
  "/js/language/speech-rate.js?release=20261212-aeris-temp-chat38-rc1": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261212-aeris-temp-chat38-rc1": "94182678982fd3968ad2828549a8bfc4acb000d217750e57d4f7b743dde5a090",
  "/js/language/wrong-book.js?release=20261212-aeris-temp-chat38-rc1": "d870d202af878e077050c16bf938e349ce3d9d7c2a967b4d7b6ad939738218e8",
  "/js/membership/account.js?release=20261212-aeris-temp-chat38-rc1": "1de5cf231066ad8f8b34607656357699f1ee30b53f7f81e697dc84547b2d3d8c",
  "/js/membership/plans.js?release=20261212-aeris-temp-chat38-rc1": "3636e0bb273f9fb0443c97d0cac48d04d96d1252140cd174cf7661b6e2a5337a",
  "/js/membership/recharge.js?release=20261212-aeris-temp-chat38-rc1": "b2e04cb1a4fdd788f3f5157a5924479389bb93ce4d382c05d525052448508c57",
  "/js/admin/formatters.js?release=20261212-aeris-temp-chat38-rc1": "a9f836b1649a721af2df7d8d9100e10ebfc3cd5563d8de967db8178eca4f5ca9",
  "/tools.js?release=20261212-aeris-temp-chat38-rc1": "6e620ff6c50dc09584e1a27642c5f26b4d6dad3aef63da28313c09c7f982fa47",
  "/js/tools/catalog.js?release=20261212-aeris-temp-chat38-rc1": "7e25892a12662e167c89cc44e951739fcb69ae982813d335d106522caeef6381",
  "/js/tools/file.js?release=20261212-aeris-temp-chat38-rc1": "81d4e4bb776d5d688604f8290a36556ea8316f57ed370277bf4d0ed7ea86d6c9",
  "/js/tools/image.js?release=20261212-aeris-temp-chat38-rc1": "faabe126ec0b5def40e9346b50ab356834c8eb4a733a194b77136c782bac0611",
  "/js/tools/random.js?release=20261212-aeris-temp-chat38-rc1": "5e3ab30d9a0d1bcf84879f8518b40304f960da5a20c7352ebac27a74cb5e1439",
  "/js/tools/runner.js?release=20261212-aeris-temp-chat38-rc1": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261212-aeris-temp-chat38-rc1": "00d807346ed025da0618c1da40c1973b613782660d888c6c12286a48ea310fa2",
  "/js/tools/text.js?release=20261212-aeris-temp-chat38-rc1": "c969a5f2f5ea555c9b35d688bc2e4a08105928e9276478d1680615b33bf00ac9",
  "/workflows.js?release=20261212-aeris-temp-chat38-rc1": "58e929f75507ab76dbcaa941f6341d1ab176949943cbd92936f5cde9f421c905",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261212-aeris-temp-chat38-rc1": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261212-aeris-temp-chat38-rc1": "79301211805bd7afd5aaed17e3693188a56abc61a7fb09fbb87f2797b3d18729",
  "/js/core/feature-console.js?release=20261212-aeris-temp-chat38-rc1": "9a02feb4dc836f43902c1eeda1295b3a65dd51b55978b27cebee5626b9f66910",
  "/js/core/startup.js?release=20261212-aeris-temp-chat38-rc1": "3b3fe2af83847cc6eb6357f29e5fa613b27936eca9c68d4630c4fcb99ceceb42",
  "/js/core/home-widget-layout.js?release=20261212-aeris-temp-chat38-rc1": "63839fac62806858e25a1457666379836701d513f33a5600f2dd11bb0ccb3eaf",
  "/js/core/home-widgets.js?release=20261212-aeris-temp-chat38-rc1": "937d3b4e7d2fa4e61e9068490d1d289bc3b7199e5ece5d7e98727cf9c1d0aefa",
  "/js/core/home-widget-data.js?release=20261212-aeris-temp-chat38-rc1": "b6a3bf14c3e585c76d07545d9fd7d320d05e68d69effe60f3ffdd51f5c9280e5",
  "/js/transfer/upload-part.js?release=20261212-aeris-temp-chat38-rc1": "82fd99b7b2afa44d2d6f768dae44eb0c445e87583789d49ab12322c4b137b7a4",
  "/js/core/lazy-controller.js?release=20261212-aeris-temp-chat38-rc1": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261212-aeris-temp-chat38-rc1": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261212-aeris-temp-chat38-rc1": "85f5ef74de9a7d761ad1748ec4d46a216cde29632700b4adab09ea19f8d99f90",
  "/js/finance/format.js?release=20261212-aeris-temp-chat38-rc1": "637ed7bd35eb0a64747f80ebb101ffe0a26b73e133a4ed73fa25f96c0a8d1d77",
  "/js/tools/digest-worker.js?release=20261212-aeris-temp-chat38-rc1": "c4d55cf0a5aad799809a6978ef9383ee8f16f164f5980453dcb758084886f8ed",
  "/js/language/wrong-review.js?release=20261212-aeris-temp-chat38-rc1": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261212-aeris-temp-chat38-rc1": "5f2466155d7713d1a9bec31b2da2a46150123e7c9079e391c1691f5467fd087d",
  "/js/finance/money.js?release=20261212-aeris-temp-chat38-rc1": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261212-aeris-temp-chat38-rc1": "ad2df344d4fe3b8671da65d63f35ef085453476617d76d5631fdab686abafe72",
  "/js/account/policy-page.js?release=20261212-aeris-temp-chat38-rc1": "7d54511a956995afc6065f27ccac275dfb6657b3040f51d51ea4d8b8334562da",
  "/js/account/policy-version.js?release=20261212-aeris-temp-chat38-rc1": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261212-aeris-temp-chat38-rc1": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261212-aeris-temp-chat38-rc1": "37edb24452657715bc4bf27ce98426776cb27bf7d44508fc7ed7d56cd264637f",
  "/js/core/home-preferences.js?release=20261212-aeris-temp-chat38-rc1": "7ff5e78714eefcabe1196485b131fae66c1f989aac6c2e126b66f2070270a9a2",
  "/js/core/home-floating.js?release=20261212-aeris-temp-chat38-rc1": "5d7ca7d2acdffd34b4d76bdae87f32397b6e936f1822de59f3a8a3eb4749b2fc",
  "/js/tools/room-store.js?release=20261212-aeris-temp-chat38-rc1": "f22031adcba10236d8ce17b1d2686736385709f2d062e62bb135a4ed7f7b5c4a",
  "/js/tools/room-client.js?release=20261212-aeris-temp-chat38-rc1": "ca1a5269092c83ae633b9fa5bb6788738295e0eb68b8f39729c500a1fbbc8561",
  "/js/tools/room-crypto.js?release=20261212-aeris-temp-chat38-rc1": "9d826f3088b9afa71b66b61f75daf63acdcf6480f0e78916ea7dc3fe2c2cce14",
  "/js/tools/openpgp-6.3.3.js?release=20261212-aeris-temp-chat38-rc1": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261212-aeris-temp-chat38-rc1": "82d0bcb74f178ea03a9504d06965ab0c83be62f74a3512a475a6e58b86fed651"
});
const PUBLICATION_HASH = "bf0b76c630278b28384a2d3c2b8e44cad45ab247c33ef7a55d9840c521a86431";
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
