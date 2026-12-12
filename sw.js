const CACHE = "wyj-shell-20261211-aeris-clipboard36-final-es-modules";
const RELEASE = "20261211-aeris-clipboard36-final";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261211-aeris-clipboard36-final",
  "/product-ui.css?release=20261211-aeris-clipboard36-final",
  "/design-system.css?release=20261211-aeris-clipboard36-final",
  "/public-experience.css?release=20261211-aeris-clipboard36-final",
  "/workspace-experience.css?release=20261211-aeris-clipboard36-final",
  "/spatial-experience.css?release=20261211-aeris-clipboard36-final",
  "/changelog.js?release=20261211-aeris-clipboard36-final",
  "/learning-sync.js?release=20261211-aeris-clipboard36-final",
  "/app.js?release=20261211-aeris-clipboard36-final",
  "/js/core/api.js?release=20261211-aeris-clipboard36-final",
  "/js/core/changelog.js?release=20261211-aeris-clipboard36-final",
  "/js/core/capabilities.js?release=20261211-aeris-clipboard36-final",
  "/js/core/config.js?release=20261211-aeris-clipboard36-final",
  "/js/core/router.js?release=20261211-aeris-clipboard36-final",
  "/js/core/session.js?release=20261211-aeris-clipboard36-final",
  "/js/core/storage.js?release=20261211-aeris-clipboard36-final",
  "/js/core/ui.js?release=20261211-aeris-clipboard36-final",
  "/js/core/design-system.js?release=20261211-aeris-clipboard36-final",
  "/js/core/public-ui-policy.js?release=20261211-aeris-clipboard36-final",
  "/js/core/download.js?release=20261211-aeris-clipboard36-final",
  "/js/core/perf.js?release=20261211-aeris-clipboard36-final",
  "/js/core/motion.js?release=20261211-aeris-clipboard36-final",
  "/js/core/keyed-list.js?release=20261211-aeris-clipboard36-final",
  "/js/core/public-experience.js?release=20261211-aeris-clipboard36-final",
  "/favicon.ico?release=20261211-aeris-clipboard36-final",
  "/assets/brand/favicon-32.png?release=20261211-aeris-clipboard36-final",
  "/assets/brand/apple-touch-icon.png?release=20261211-aeris-clipboard36-final",
  "/assets/brand/aeris-maskable-512.png?release=20261211-aeris-clipboard36-final",
  "/assets/brand/aeris-lockup.png?release=20261211-aeris-clipboard36-final",
  "/icon-192.png?release=20261211-aeris-clipboard36-final",
  "/icon-512.png?release=20261211-aeris-clipboard36-final",
  "/js/finance/app.js?release=20261211-aeris-clipboard36-final",
  "/js/finance/candidates.js?release=20261211-aeris-clipboard36-final",
  "/js/finance/disclosure.js?release=20261211-aeris-clipboard36-final",
  "/js/finance/notification-ledger.js?release=20261211-aeris-clipboard36-final",
  "/js/transfer/app.js?release=20261211-aeris-clipboard36-final",
  "/js/transfer/updates.js?release=20261211-aeris-clipboard36-final",
  "/js/language/achievements.js?release=20261211-aeris-clipboard36-final",
  "/js/language/history.js?release=20261211-aeris-clipboard36-final",
  "/js/language/pdf.js?release=20261211-aeris-clipboard36-final",
  "/js/language/mastery.js?release=20261211-aeris-clipboard36-final",
  "/js/language/mastery-state.js?release=20261211-aeris-clipboard36-final",
  "/js/language/mastery-journal.js?release=20261211-aeris-clipboard36-final",
  "/js/language/quiz.js?release=20261211-aeris-clipboard36-final",
  "/js/language/speech.js?release=20261211-aeris-clipboard36-final",
  "/js/language/speech-rate.js?release=20261211-aeris-clipboard36-final",
  "/js/language/sync-adapter.js?release=20261211-aeris-clipboard36-final",
  "/js/language/wrong-book.js?release=20261211-aeris-clipboard36-final",
  "/js/membership/account.js?release=20261211-aeris-clipboard36-final",
  "/js/membership/plans.js?release=20261211-aeris-clipboard36-final",
  "/js/membership/recharge.js?release=20261211-aeris-clipboard36-final",
  "/js/admin/formatters.js?release=20261211-aeris-clipboard36-final",
  "/tools.js?release=20261211-aeris-clipboard36-final",
  "/js/tools/catalog.js?release=20261211-aeris-clipboard36-final",
  "/js/tools/file.js?release=20261211-aeris-clipboard36-final",
  "/js/tools/image.js?release=20261211-aeris-clipboard36-final",
  "/js/tools/random.js?release=20261211-aeris-clipboard36-final",
  "/js/tools/runner.js?release=20261211-aeris-clipboard36-final",
  "/js/tools/temporary.js?release=20261211-aeris-clipboard36-final",
  "/js/tools/text.js?release=20261211-aeris-clipboard36-final",
  "/workflows.js?release=20261211-aeris-clipboard36-final",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261211-aeris-clipboard36-final",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261211-aeris-clipboard36-final", "/js/core/feature-console.js?release=20261211-aeris-clipboard36-final");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261211-aeris-clipboard36-final");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261211-aeris-clipboard36-final");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261211-aeris-clipboard36-final", "/js/core/home-widget-data.js?release=20261211-aeris-clipboard36-final");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261211-aeris-clipboard36-final");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261211-aeris-clipboard36-final", "/js/core/parked-rows.js?release=20261211-aeris-clipboard36-final", "/js/core/dashboard.js?release=20261211-aeris-clipboard36-final", "/js/finance/format.js?release=20261211-aeris-clipboard36-final", "/js/tools/digest-worker.js?release=20261211-aeris-clipboard36-final");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261211-aeris-clipboard36-final",
  "/js/language/wrong-review-sync.js?release=20261211-aeris-clipboard36-final",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261211-aeris-clipboard36-final"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261211-aeris-clipboard36-final", "/js/account/policy-page.js?release=20261211-aeris-clipboard36-final", "/js/account/policy-version.js?release=20261211-aeris-clipboard36-final", "/js/account/password-policy.js?release=20261211-aeris-clipboard36-final", "/js/account/password-fields.js?release=20261211-aeris-clipboard36-final"];

const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261211-aeris-clipboard36-final",
  "/js/tools/room-client.js?release=20261211-aeris-clipboard36-final",
  "/js/tools/room-crypto.js?release=20261211-aeris-clipboard36-final",
  "/js/tools/openpgp-6.3.3.js?release=20261211-aeris-clipboard36-final",
  "/js/tools/room.js?release=20261211-aeris-clipboard36-final",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK38_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind the current S0 shell plus Task27 additions.
const TASK26_INTEGRITY = Object.freeze({
  "/": "467ad0ddfd8d4850ea51f23bcccf285e3fd6ba5452915b0c8daf65a92e40de5a",
  "/index.html": "467ad0ddfd8d4850ea51f23bcccf285e3fd6ba5452915b0c8daf65a92e40de5a",
  "/styles.css?release=20261211-aeris-clipboard36-final": "2ff3d395eb27b4f61c1265008e234cea214d9747da637a42454ba7114d9f4910",
  "/product-ui.css?release=20261211-aeris-clipboard36-final": "3b33cb722ff38e457176173c814263229ec6b9df34da0be4c1f7d633680a1814",
  "/design-system.css?release=20261211-aeris-clipboard36-final": "1cdb62d8d4601c591713d04ebe9912fbbe0f4a1a975201f505dee007538b6142",
  "/public-experience.css?release=20261211-aeris-clipboard36-final": "77e006b87f0895419687964c8123f8659fdeee98daabf05f13a72ed01d83e06d",
  "/workspace-experience.css?release=20261211-aeris-clipboard36-final": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261211-aeris-clipboard36-final": "8cdace4fc30e143880fdbc1f19c712c328ca5c93f8c4667d1409efb487db719d",
  "/changelog.js?release=20261211-aeris-clipboard36-final": "19d907886d2e50b44da1e5245a41b7909cb60eba1ac96d9ad3d82f68265a9d4d",
  "/learning-sync.js?release=20261211-aeris-clipboard36-final": "74ced24b8dab7c8ad16dc6b4b68ff81a89e968d18a607bbba6b066a8bee7727d",
  "/app.js?release=20261211-aeris-clipboard36-final": "436345377885896b12291be25dade5a35a9b2ae3ea4b8956a619d9cfc53682ea",
  "/js/core/api.js?release=20261211-aeris-clipboard36-final": "855a8a4c9787ec0aef69feea241fcacb39c282a1564a4d3012c8fbb80089bd53",
  "/js/core/changelog.js?release=20261211-aeris-clipboard36-final": "0351a985ecc67f4d8d3ac0bbfeb76e37faa674a69eff31df974a5626cabe4217",
  "/js/core/capabilities.js?release=20261211-aeris-clipboard36-final": "01a07b545f76a18aa05b1c98589b093f0c4a30597d4acd5a7efc5c9ec1ef2b56",
  "/js/core/config.js?release=20261211-aeris-clipboard36-final": "1cb6d851124f6bcd89bdb9b168f726be1192d2f823454388803f097b8bc580e2",
  "/js/core/router.js?release=20261211-aeris-clipboard36-final": "f4c1e36bb1b2d55df597553491ea718f64b03e86babda3d0f442624dda11ca3d",
  "/js/core/session.js?release=20261211-aeris-clipboard36-final": "366885fecaccf9c2713b96db3a118eb96c0e5a1c796e46643d71bf479ea5029b",
  "/js/core/storage.js?release=20261211-aeris-clipboard36-final": "08879c537e0308645e03264fae81fc842995e8fb0198d4c40529475d5dc0e1ba",
  "/js/core/ui.js?release=20261211-aeris-clipboard36-final": "ac0039052738cdacc89826c22b65187f59ea0334c273be4e99b40ab71730fc1c",
  "/js/core/design-system.js?release=20261211-aeris-clipboard36-final": "a6406a195992cbf807fa0ebc283beddabc8406557722fa79784f9483da996855",
  "/js/core/public-ui-policy.js?release=20261211-aeris-clipboard36-final": "0ba84e2ad06a282b2805d8eb5886c6fb2779439adb95a2a4d79ea4027898f823",
  "/js/core/download.js?release=20261211-aeris-clipboard36-final": "74f6e124985edae142f0d636f07e25711e74ad2bd738a449ec5f20f82882c0fe",
  "/js/core/perf.js?release=20261211-aeris-clipboard36-final": "add801f4828b3de5510cab3aa278b388ebbfe63ab940afeeb7de0954b4d58779",
  "/js/core/motion.js?release=20261211-aeris-clipboard36-final": "177ab5356475693f918fcad7427247a07ab0d5929d896f90f9ab93df92dbec1b",
  "/js/core/keyed-list.js?release=20261211-aeris-clipboard36-final": "c20306dd61fa947edb0450a5e9a799fb55a26880893b5bf7a52213b4105bc8b1",
  "/js/core/public-experience.js?release=20261211-aeris-clipboard36-final": "12651a4dd17a196fd76bf8ce9d06c6cd5ddd530a05a9f1d43025eb6eaa52c8a5",
  "/js/finance/app.js?release=20261211-aeris-clipboard36-final": "fd397148bca912445da14a6397739fc590b7dcf779f0afc5d98b9c9da2a16c41",
  "/js/finance/candidates.js?release=20261211-aeris-clipboard36-final": "1a944f87788b4679e0395ba411f0484c0cac8bdb9193ac85d7e78d7716388cf7",
  "/js/finance/disclosure.js?release=20261211-aeris-clipboard36-final": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261211-aeris-clipboard36-final": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261211-aeris-clipboard36-final": "720803695c8e8b0e278ca390503b9ebb694baa16d5d3be4ab638cd8b9b8ca0b6",
  "/js/transfer/updates.js?release=20261211-aeris-clipboard36-final": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261211-aeris-clipboard36-final": "3c4fbded7d6666fd1f7c697a802ffc8bc4b31359a8181a681fa29ad54b44a76e",
  "/js/language/history.js?release=20261211-aeris-clipboard36-final": "45a027db442ef256172769f42cb01d8815d9279bdb446a807a71d1f16283e215",
  "/js/language/pdf.js?release=20261211-aeris-clipboard36-final": "59662916aade5334b395563d903780e757d714c36bc6dd0a48a3bb24fb5a17eb",
  "/js/language/mastery.js?release=20261211-aeris-clipboard36-final": "a13d277292f643bace814d2bd84bbf2fa2151cbbad0f47bd789285a9ea0b7e0f",
  "/js/language/mastery-state.js?release=20261211-aeris-clipboard36-final": "94dc4e4c9253a9d0fa8aed57ec81b3029926dd8642eec7b3edbbc5808edca478",
  "/js/language/mastery-journal.js?release=20261211-aeris-clipboard36-final": "1a79f28420431ecfd60d9f98dc9e5edddad1b6743dd84f9fc3efc73d5e6ee4ff",
  "/js/language/quiz.js?release=20261211-aeris-clipboard36-final": "cd4546dc7e48876bac503c49e259267bde99b79ab0cf5565cb917c1ed031e3b0",
  "/js/language/speech.js?release=20261211-aeris-clipboard36-final": "a6c7ab6b03d7e8499abef932670e18e013f0e65cb1a4cf6192e67fe50541bf6c",
  "/js/language/speech-rate.js?release=20261211-aeris-clipboard36-final": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261211-aeris-clipboard36-final": "483ce584356386e883642bbbb5578574fc71c4df845b9abf5508ea552f6b8aa1",
  "/js/language/wrong-book.js?release=20261211-aeris-clipboard36-final": "91ad131bdbfb02acaeead707970d1406a23fc9441f1f4f3788e615c8955fd428",
  "/js/membership/account.js?release=20261211-aeris-clipboard36-final": "1de5cf231066ad8f8b34607656357699f1ee30b53f7f81e697dc84547b2d3d8c",
  "/js/membership/plans.js?release=20261211-aeris-clipboard36-final": "3636e0bb273f9fb0443c97d0cac48d04d96d1252140cd174cf7661b6e2a5337a",
  "/js/membership/recharge.js?release=20261211-aeris-clipboard36-final": "b2e04cb1a4fdd788f3f5157a5924479389bb93ce4d382c05d525052448508c57",
  "/js/admin/formatters.js?release=20261211-aeris-clipboard36-final": "a9f836b1649a721af2df7d8d9100e10ebfc3cd5563d8de967db8178eca4f5ca9",
  "/tools.js?release=20261211-aeris-clipboard36-final": "4bc3793569e29165212375a372dce8dacd831c4535e342f148ff387d1bfcce7c",
  "/js/tools/catalog.js?release=20261211-aeris-clipboard36-final": "7e25892a12662e167c89cc44e951739fcb69ae982813d335d106522caeef6381",
  "/js/tools/file.js?release=20261211-aeris-clipboard36-final": "562d6b43649834a98de7aee3b960d638c93d7237ee09099d7be545e9893ca30f",
  "/js/tools/image.js?release=20261211-aeris-clipboard36-final": "d6a8c12144ab04479b403ccc1697ae25348afad1177da52347c6dc02dc472e33",
  "/js/tools/random.js?release=20261211-aeris-clipboard36-final": "5e3ab30d9a0d1bcf84879f8518b40304f960da5a20c7352ebac27a74cb5e1439",
  "/js/tools/runner.js?release=20261211-aeris-clipboard36-final": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261211-aeris-clipboard36-final": "00d807346ed025da0618c1da40c1973b613782660d888c6c12286a48ea310fa2",
  "/js/tools/text.js?release=20261211-aeris-clipboard36-final": "f66ed66be770324928174656125d4a9ab31a1a5578fda3b460a8eef589147e75",
  "/workflows.js?release=20261211-aeris-clipboard36-final": "58e929f75507ab76dbcaa941f6341d1ab176949943cbd92936f5cde9f421c905",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261211-aeris-clipboard36-final": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261211-aeris-clipboard36-final": "46d47a647cd0df8b3ee091d11f442060ef80a970262fd2fafd06cec5d0e4350d",
  "/js/core/feature-console.js?release=20261211-aeris-clipboard36-final": "27374563dd7de7342a3d377299c56f449e0b0d5f5731781fd50a7b2073230bbc",
  "/js/core/startup.js?release=20261211-aeris-clipboard36-final": "3b3fe2af83847cc6eb6357f29e5fa613b27936eca9c68d4630c4fcb99ceceb42",
  "/js/core/home-widget-layout.js?release=20261211-aeris-clipboard36-final": "ea9e70eee35319463316d6bebbd93299009a8c5013c5f4e857494e69f7ca7673",
  "/js/core/home-widgets.js?release=20261211-aeris-clipboard36-final": "b5bfdcb68eeb028ac3df8d4677c66ae62b688a16b62068faeb176e83c7709876",
  "/js/core/home-widget-data.js?release=20261211-aeris-clipboard36-final": "091b780ae73f8bae9a66387273974307ba5cfcaecf784d59de9b4dc6f1824f0c",
  "/js/transfer/upload-part.js?release=20261211-aeris-clipboard36-final": "82fd99b7b2afa44d2d6f768dae44eb0c445e87583789d49ab12322c4b137b7a4",
  "/js/core/lazy-controller.js?release=20261211-aeris-clipboard36-final": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261211-aeris-clipboard36-final": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261211-aeris-clipboard36-final": "cf84d989afc214cf9227be25ee894ce05fc034372c0808bc5570cddeacab9ba9",
  "/js/finance/format.js?release=20261211-aeris-clipboard36-final": "dd856d7029e20c872f0982f781e6e1700170f1415b4a79bb86e2d075e26a1379",
  "/js/tools/digest-worker.js?release=20261211-aeris-clipboard36-final": "89b00029ff2268bb3136f268fc875efa35b108dbe28b9b8f87b3e69a1be119e6",
  "/js/language/wrong-review.js?release=20261211-aeris-clipboard36-final": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261211-aeris-clipboard36-final": "9b1c551190609071d4547ef7c5dcfa089890b2fb263a7860d840db2287537695",
  "/js/finance/money.js?release=20261211-aeris-clipboard36-final": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261211-aeris-clipboard36-final": "c1f064c3a2eeb68ef320744983e45e800fc1286cf9cd56e34ae2d9f0d5592800",
  "/js/account/policy-page.js?release=20261211-aeris-clipboard36-final": "7d54511a956995afc6065f27ccac275dfb6657b3040f51d51ea4d8b8334562da",
  "/js/account/policy-version.js?release=20261211-aeris-clipboard36-final": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261211-aeris-clipboard36-final": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261211-aeris-clipboard36-final": "2b6bdfc6be51a56fad4a439ebd7a4729e2168c43ca1fb48529828ae718598009",
  "/js/tools/room-store.js?release=20261211-aeris-clipboard36-final": "f22031adcba10236d8ce17b1d2686736385709f2d062e62bb135a4ed7f7b5c4a",
  "/js/tools/room-client.js?release=20261211-aeris-clipboard36-final": "b2b9dc67d29330eb29a2f56c66d41814871a327d4045323f583da677d3ea8dcc",
  "/js/tools/room-crypto.js?release=20261211-aeris-clipboard36-final": "36a89f2411eddfabc4b91d78ec5c54e73d7b1e7b7138aaad0c7a8e4190f1f524",
  "/js/tools/openpgp-6.3.3.js?release=20261211-aeris-clipboard36-final": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261211-aeris-clipboard36-final": "8b3ce042fc98d6ef9163b808fcbf84f4ae643e53ba93111841b2f5cfb6ef17e7"
});
const PUBLICATION_HASH = "dd554e4ecdf25974b52c143184565dab3778ab02cb158e52f814aeeb2f14a1b1";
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
