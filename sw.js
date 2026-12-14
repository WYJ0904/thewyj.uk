const CACHE = "wyj-shell-20261214-aeris-task47-devapi-es-modules";
const RELEASE = "20261214-aeris-task47-devapi";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261214-aeris-task47-devapi",
  "/product-ui.css?release=20261214-aeris-task47-devapi",
  "/design-system.css?release=20261214-aeris-task47-devapi",
  "/public-experience.css?release=20261214-aeris-task47-devapi",
  "/workspace-experience.css?release=20261214-aeris-task47-devapi",
  "/spatial-experience.css?release=20261214-aeris-task47-devapi",
  "/changelog.js?release=20261214-aeris-task47-devapi",
  "/learning-sync.js?release=20261214-aeris-task47-devapi",
  "/app.js?release=20261214-aeris-task47-devapi",
  "/js/core/api.js?release=20261214-aeris-task47-devapi",
  "/js/core/changelog.js?release=20261214-aeris-task47-devapi",
  "/js/core/capabilities.js?release=20261214-aeris-task47-devapi",
  "/js/core/config.js?release=20261214-aeris-task47-devapi",
  "/js/core/router.js?release=20261214-aeris-task47-devapi",
  "/js/core/session.js?release=20261214-aeris-task47-devapi",
  "/js/core/storage.js?release=20261214-aeris-task47-devapi",
  "/js/core/ui.js?release=20261214-aeris-task47-devapi",
  "/js/core/design-system.js?release=20261214-aeris-task47-devapi",
  "/js/core/public-ui-policy.js?release=20261214-aeris-task47-devapi",
  "/js/core/download.js?release=20261214-aeris-task47-devapi",
  "/js/core/perf.js?release=20261214-aeris-task47-devapi",
  "/js/core/motion.js?release=20261214-aeris-task47-devapi",
  "/js/core/keyed-list.js?release=20261214-aeris-task47-devapi",
  "/js/core/public-experience.js?release=20261214-aeris-task47-devapi",
  "/favicon.ico?release=20261214-aeris-task47-devapi",
  "/assets/brand/favicon-32.png?release=20261214-aeris-task47-devapi",
  "/assets/brand/apple-touch-icon.png?release=20261214-aeris-task47-devapi",
  "/assets/brand/aeris-maskable-512.png?release=20261214-aeris-task47-devapi",
  "/assets/brand/aeris-lockup.png?release=20261214-aeris-task47-devapi",
  "/icon-192.png?release=20261214-aeris-task47-devapi",
  "/icon-512.png?release=20261214-aeris-task47-devapi",
  "/js/finance/app.js?release=20261214-aeris-task47-devapi",
  "/js/finance/candidates.js?release=20261214-aeris-task47-devapi",
  "/js/finance/disclosure.js?release=20261214-aeris-task47-devapi",
  "/js/finance/notification-ledger.js?release=20261214-aeris-task47-devapi",
  "/js/transfer/app.js?release=20261214-aeris-task47-devapi",
  "/js/transfer/updates.js?release=20261214-aeris-task47-devapi",
  "/js/language/achievements.js?release=20261214-aeris-task47-devapi",
  "/js/language/history.js?release=20261214-aeris-task47-devapi",
  "/js/language/pdf.js?release=20261214-aeris-task47-devapi",
  "/js/language/mastery.js?release=20261214-aeris-task47-devapi",
  "/js/language/mastery-state.js?release=20261214-aeris-task47-devapi",
  "/js/language/mastery-journal.js?release=20261214-aeris-task47-devapi",
  "/js/language/quiz.js?release=20261214-aeris-task47-devapi",
  "/js/language/speech.js?release=20261214-aeris-task47-devapi",
  "/js/language/speech-rate.js?release=20261214-aeris-task47-devapi",
  "/js/language/sync-adapter.js?release=20261214-aeris-task47-devapi",
  "/js/language/wrong-book.js?release=20261214-aeris-task47-devapi",
  "/js/membership/account.js?release=20261214-aeris-task47-devapi",
  "/js/membership/plans.js?release=20261214-aeris-task47-devapi",
  "/js/membership/recharge.js?release=20261214-aeris-task47-devapi",
  "/js/admin/formatters.js?release=20261214-aeris-task47-devapi",
  "/tools.js?release=20261214-aeris-task47-devapi",
  "/js/tools/catalog.js?release=20261214-aeris-task47-devapi",
  "/js/tools/file.js?release=20261214-aeris-task47-devapi",
  "/js/tools/image.js?release=20261214-aeris-task47-devapi",
  "/js/tools/random.js?release=20261214-aeris-task47-devapi",
  "/js/tools/runner.js?release=20261214-aeris-task47-devapi",
  "/js/tools/temporary.js?release=20261214-aeris-task47-devapi",
  "/js/tools/text.js?release=20261214-aeris-task47-devapi",
  "/workflows.js?release=20261214-aeris-task47-devapi",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261214-aeris-task47-devapi",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261214-aeris-task47-devapi", "/js/core/feature-console.js?release=20261214-aeris-task47-devapi");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261214-aeris-task47-devapi");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261214-aeris-task47-devapi");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261214-aeris-task47-devapi", "/js/core/home-widget-data.js?release=20261214-aeris-task47-devapi");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261214-aeris-task47-devapi");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261214-aeris-task47-devapi", "/js/core/parked-rows.js?release=20261214-aeris-task47-devapi", "/js/core/dashboard.js?release=20261214-aeris-task47-devapi", "/js/finance/format.js?release=20261214-aeris-task47-devapi", "/js/tools/digest-worker.js?release=20261214-aeris-task47-devapi");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261214-aeris-task47-devapi",
  "/js/language/wrong-review-sync.js?release=20261214-aeris-task47-devapi",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261214-aeris-task47-devapi"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261214-aeris-task47-devapi", "/js/account/policy-page.js?release=20261214-aeris-task47-devapi", "/js/account/policy-version.js?release=20261214-aeris-task47-devapi", "/js/account/password-policy.js?release=20261214-aeris-task47-devapi", "/js/account/password-fields.js?release=20261214-aeris-task47-devapi"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261214-aeris-task47-devapi", "/js/core/home-floating.js?release=20261214-aeris-task47-devapi"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261214-aeris-task47-devapi",
  "/js/tools/room-client.js?release=20261214-aeris-task47-devapi",
  "/js/tools/room-crypto.js?release=20261214-aeris-task47-devapi",
  "/js/tools/room-media.js?release=20261214-aeris-task47-devapi",
  "/js/tools/openpgp-6.3.3.js?release=20261214-aeris-task47-devapi",
  "/js/tools/room.js?release=20261214-aeris-task47-devapi",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261214-aeris-task47-devapi",
  "/js/language/study-planner-view.js?release=20261214-aeris-task47-devapi",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261214-aeris-task47-devapi",
  "/share-entry.js?release=20261214-aeris-task47-devapi",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261214-aeris-task47-devapi"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261214-aeris-task47-devapi",
  "/js/tools/workflow-automation.js?release=20261214-aeris-task47-devapi",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261214-aeris-task47-devapi",
  "/js/tools/catalog-locales.js?release=20261214-aeris-task47-devapi",
  "/js/core/locale.js?release=20261214-aeris-task47-devapi",
  "/js/core/messages.js?release=20261214-aeris-task47-devapi",
  "/js/core/language-preference.js?release=20261214-aeris-task47-devapi",
  "/js/core/i18n.js?release=20261214-aeris-task47-devapi",
];
const TASK48_SHELL = ["/js/knowledge/app.js?release=20261214-aeris-task47-devapi"];
const TASK49_SHELL = ["/js/curriculum/app.js?release=20261214-aeris-task47-devapi"];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL, ...TASK48_SHELL, ...TASK49_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "39ae42a1cbc631c7340029df3d03cad84f824504356ab189f267fda42a69e497",
  "/index.html": "39ae42a1cbc631c7340029df3d03cad84f824504356ab189f267fda42a69e497",
  "/styles.css?release=20261214-aeris-task47-devapi": "6eea35328b59e367cfb2d2005e7ae933e8e21bff1e443894f453d1b7bf968738",
  "/product-ui.css?release=20261214-aeris-task47-devapi": "76c7c2432e58b73d93ff645527aec90090956eb3bf2e0ef7adfc4af5decf30d3",
  "/design-system.css?release=20261214-aeris-task47-devapi": "e9751c95e136b361b0c5e4315a983d6338dc43ff973037a93f62cad3e99059ae",
  "/public-experience.css?release=20261214-aeris-task47-devapi": "dc8bc39fca1580c4d4002751c558f901e6aa56b65458c778f04334790edc2e79",
  "/workspace-experience.css?release=20261214-aeris-task47-devapi": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261214-aeris-task47-devapi": "28bb1fc4672c525f876f20c3e85a5488275c7df60a91a88aad5087db488e7aed",
  "/changelog.js?release=20261214-aeris-task47-devapi": "c33ce9c94b4cbd60064f55853f3eba6c587a551837beceaf2bd40b00ccf77d7a",
  "/learning-sync.js?release=20261214-aeris-task47-devapi": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261214-aeris-task47-devapi": "62366bde0d1041ea6daaddf66fd474b7c3cc254e09f8929f49f321beac9dbbf2",
  "/js/core/api.js?release=20261214-aeris-task47-devapi": "599ce8b2ef0b1a999e6738b81f9ea9cbc4f470d4bd41f471424a91c93a369ed5",
  "/js/core/changelog.js?release=20261214-aeris-task47-devapi": "3f84ffe0de21d54bf5c69063a83182e9e60d390a8b39eb161498ea2eb2bc79bb",
  "/js/core/capabilities.js?release=20261214-aeris-task47-devapi": "41a15e25beda2d65b18805319b0b2801fcbe816a81307af63a397464ba61c869",
  "/js/core/config.js?release=20261214-aeris-task47-devapi": "0c0620d334157d9711445accd9ef15bafd8f3aff217661f00311bcf8bb1ad34c",
  "/js/core/router.js?release=20261214-aeris-task47-devapi": "b53989252da5cde628f49e129e0503168f6c7916b2bb876d39059f383dcafaef",
  "/js/core/session.js?release=20261214-aeris-task47-devapi": "b589d02b8e9a2bab50d2d1d0b92491b6422b8810e3a703692a9e76e3ecabd347",
  "/js/core/storage.js?release=20261214-aeris-task47-devapi": "69d58704a06e9ff369b68e6a831b53ff9541b6faceafe384fa140bfa278f7f36",
  "/js/core/ui.js?release=20261214-aeris-task47-devapi": "349557a62523658c01fc7cf9c4bb87c28819dbe9f62c47ebe9e8f8794c104b47",
  "/js/core/design-system.js?release=20261214-aeris-task47-devapi": "63c7d8d19e51bcd93f985c3f400a8d5e4923809417a0c5c88fc32099f10f2067",
  "/js/core/public-ui-policy.js?release=20261214-aeris-task47-devapi": "bbe10b0de3622ab53900c512fe1f1b3016801d140919022223ce9df782cd3fae",
  "/js/core/download.js?release=20261214-aeris-task47-devapi": "506b4b5e8f808a4cee3faae40760c7782412fe3d6c8cf3d42978f7d9c68c1376",
  "/js/core/perf.js?release=20261214-aeris-task47-devapi": "65ec962ccd22912618658722ea1431ace8ae015c559c066e22d27624ee9e55ca",
  "/js/core/motion.js?release=20261214-aeris-task47-devapi": "e58deb0351438830262c4b5d4b8cc1c7427661fac304537ef786a1d2e9aa5dbd",
  "/js/core/keyed-list.js?release=20261214-aeris-task47-devapi": "9b8921de399a954e16f17abf840bf45b3ea63f09ba2319398f87279b73692756",
  "/js/core/public-experience.js?release=20261214-aeris-task47-devapi": "8fbcb3a4396e4ff3b237d2973a35076177a4c7c75e4fb66e73b6f8e9d6016859",
  "/js/finance/app.js?release=20261214-aeris-task47-devapi": "92cc49bb8ace6ddeaf5d54ed9f1a0b41ef898d662262109fab1476c3591bdd34",
  "/js/finance/candidates.js?release=20261214-aeris-task47-devapi": "f4689b21a8e5da6edb58366c98698dc415804380e85e76afe8482a3cce642df5",
  "/js/finance/disclosure.js?release=20261214-aeris-task47-devapi": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261214-aeris-task47-devapi": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261214-aeris-task47-devapi": "d7233753fc9b9beb31af72e5c9fc500a36d513d767bcc6f08d1303b0819da633",
  "/js/transfer/updates.js?release=20261214-aeris-task47-devapi": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261214-aeris-task47-devapi": "2eca6b44fca52d3817295da80ddce966b4329ad8534d98cfe1e6f254f322be54",
  "/js/language/history.js?release=20261214-aeris-task47-devapi": "dd0b429509f65e584f61756c98c794fd9c42cfba439a38acc671b3456943557c",
  "/js/language/pdf.js?release=20261214-aeris-task47-devapi": "bfac58f87e81d0c3db594aa226879570c760ed0943dbb636f9fd9e58adcd9f6a",
  "/js/language/mastery.js?release=20261214-aeris-task47-devapi": "2e32447a4e1f67b791f649209b99ea71ea0669570df9788e966f0f9e397b9269",
  "/js/language/mastery-state.js?release=20261214-aeris-task47-devapi": "8977121ea4282e28c7043143fc8e80f01fa2ba14b19d20eac3e8cd40e39bcd3d",
  "/js/language/mastery-journal.js?release=20261214-aeris-task47-devapi": "fc1dc5b0a555db3a1e531dea5cc6c820dc45977d58a4a13688c6a283022db1eb",
  "/js/language/quiz.js?release=20261214-aeris-task47-devapi": "858afcdf123506a5edb4a342701a4aa7a579dec0883328b9f9d3a423bd752676",
  "/js/language/speech.js?release=20261214-aeris-task47-devapi": "8acefe470658ee27c44a46d245e1d964ed21b716c04ce78f87c0bc1f18bfd473",
  "/js/language/speech-rate.js?release=20261214-aeris-task47-devapi": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261214-aeris-task47-devapi": "8ce3bb011850489407b38393d16dbeb1a8a85e8511145ad61ce377a1f3ab9725",
  "/js/language/wrong-book.js?release=20261214-aeris-task47-devapi": "d87f250daedcd82053d35a31e890520af2dfa483f53c1ec2350c5c6134c01399",
  "/js/membership/account.js?release=20261214-aeris-task47-devapi": "467e555df35478c077369c7e023aacd181aad88cb2270558d1ddfa05fd2871b1",
  "/js/membership/plans.js?release=20261214-aeris-task47-devapi": "906bc841ab7f1883f644a387f4e4de6ce39b79075619f3637b02d422ab910c8d",
  "/js/membership/recharge.js?release=20261214-aeris-task47-devapi": "1391822359d81d8ef7946b9f414219c06369dd212fd74bf41257bacba845f09b",
  "/js/admin/formatters.js?release=20261214-aeris-task47-devapi": "fbbd94c55a6b4ba9a3952052704e9409eaf615a09d48fd4b11ecb215070a5d68",
  "/tools.js?release=20261214-aeris-task47-devapi": "b4fd3a71a1f7f7ac51dd4a9c315cd10fdf6195b55356371fb0577b6f30816fd1",
  "/js/tools/catalog.js?release=20261214-aeris-task47-devapi": "b131c7ab841a36a1e0d5abfa9da73b0e44d00defb94cca38f314185bce41485d",
  "/js/tools/file.js?release=20261214-aeris-task47-devapi": "ab843077973d6a230699957ee26aa19a10872f82a44eef6f531e53f1b8f9f2bf",
  "/js/tools/image.js?release=20261214-aeris-task47-devapi": "9aeb93ce907c6c353cdf847f47d69d55970ca03f5652f92cf8be4a232b78f224",
  "/js/tools/random.js?release=20261214-aeris-task47-devapi": "f1643a7272c4f142606a48536106112741089ba3c10737f6c0e2409ca2230f18",
  "/js/tools/runner.js?release=20261214-aeris-task47-devapi": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261214-aeris-task47-devapi": "16836884f48c47ee48a40168d4a7edfdfa5adc7d0f3db1a59b74313e7b0c2736",
  "/js/tools/text.js?release=20261214-aeris-task47-devapi": "79056a28607be97386a809ce0e3944c6dee8f4ac486d247afdcde2c5e91381e0",
  "/workflows.js?release=20261214-aeris-task47-devapi": "1e012cb12a25148f760f90c7dcc2061c94ce1e4ffc16939f430fa6a3248c68f1",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261214-aeris-task47-devapi": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261214-aeris-task47-devapi": "c1abaa12c8096a947dc3d92fd5343aadf8bc80a902f8c6ae7e92202d353fa516",
  "/js/core/feature-console.js?release=20261214-aeris-task47-devapi": "a3537dfaf3ff6818314e7bbfd2fe8b856dd8c41d2ef58e88e417acb353bf1d2c",
  "/js/core/startup.js?release=20261214-aeris-task47-devapi": "5d627362441abebeca15908776aa7c067c19eb031ba325e20cb7c2fcb7ae797b",
  "/js/core/home-widget-layout.js?release=20261214-aeris-task47-devapi": "e99cb22f13ee1396d7069089a5c2a691ca17c925631a3671918bd02477bdd264",
  "/js/core/home-widgets.js?release=20261214-aeris-task47-devapi": "11a5c25b8f0d7a0bbdfce423d8e4ef5999cba54273dd280dbc94f16cbdc19ac5",
  "/js/core/home-widget-data.js?release=20261214-aeris-task47-devapi": "aada6ff3e08a07719c5d88aa062c8e7a574a4f7a4ba784083dfda2ec1bb6ef36",
  "/js/transfer/upload-part.js?release=20261214-aeris-task47-devapi": "c0dbf04b16faa55b5239d34fc3cd8544ef5df40dd94e10d85dc817e145907f0f",
  "/js/core/lazy-controller.js?release=20261214-aeris-task47-devapi": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261214-aeris-task47-devapi": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261214-aeris-task47-devapi": "e0ea08df94ce1ec2390c9b073979578546cd75852689cdcdfe4ed7efb5760760",
  "/js/finance/format.js?release=20261214-aeris-task47-devapi": "d7df6cabba398d15c8b1af4d486ba9b8cba0757fb24e6165ecd7c16e07fd635b",
  "/js/tools/digest-worker.js?release=20261214-aeris-task47-devapi": "451e18e2a60ab8491b2b45002223c86d56059b7d548bc2f614a7af3686e8223d",
  "/js/language/wrong-review.js?release=20261214-aeris-task47-devapi": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261214-aeris-task47-devapi": "21a4cea5cc063e3533e645656a68249b0b240e109b40f7eab72e5a7ba4fef45c",
  "/js/finance/money.js?release=20261214-aeris-task47-devapi": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261214-aeris-task47-devapi": "9cb7f2d7cfdad45879a7ca7eac7f1e165dc9a3eb587952800e83de9525709a17",
  "/js/account/policy-page.js?release=20261214-aeris-task47-devapi": "1eb39242d60d57017154bbe71f68667599aff763f015594e0a9cbf8e0e1e5702",
  "/js/account/policy-version.js?release=20261214-aeris-task47-devapi": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261214-aeris-task47-devapi": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261214-aeris-task47-devapi": "9802844ea92856f98a3c861c7d37c46b56dc1088be67d0c40a43af09ec330381",
  "/js/core/home-preferences.js?release=20261214-aeris-task47-devapi": "3e0cce0dd52ec7210748eb703cd9877bcc0c670a2870c9e99be08fc0490b7265",
  "/js/core/home-floating.js?release=20261214-aeris-task47-devapi": "6775874c94a36a083c98a32c75990fdca285cb9ebab1307ab6d259095c244aad",
  "/js/tools/room-store.js?release=20261214-aeris-task47-devapi": "4e12e9ed5ad8dd5a89f2c57824dac99c17d71f2beef1d5e07eed552c0b1e5294",
  "/js/tools/room-client.js?release=20261214-aeris-task47-devapi": "11b1ab1e17a6b1d6f4eb01cd7e50f275746160edb0784efdcf0515dd3c953ffb",
  "/js/tools/room-crypto.js?release=20261214-aeris-task47-devapi": "ddd4f4495301599a712ae7212f2750edd517361f72facb6dc7b54da55858144b",
  "/js/tools/room-media.js?release=20261214-aeris-task47-devapi": "3140587026acfa2a9ed35c10bc74d6535f6caddb12b98dd886421543a75a5aee",
  "/js/tools/openpgp-6.3.3.js?release=20261214-aeris-task47-devapi": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261214-aeris-task47-devapi": "950a289947d781490d5be2e06396d34ccf41c8e2436d56b396df30a54427a50d",
  "/js/language/study-plan.js?release=20261214-aeris-task47-devapi": "d95da536319c2108bc990ed7e0791f60d556b495c98ded35fe4ececa39053938",
  "/js/language/study-planner-view.js?release=20261214-aeris-task47-devapi": "a87544d7bc70115e598c104231c3c77a0af519af8b9307b0c57678e035eac9fe",
  "/js/tools/share-viewer.js?release=20261214-aeris-task47-devapi": "1e1500fc918582eacc40ed2d9633cffac7c3d9482c0522700c1e456348b470c2",
  "/share-entry.js?release=20261214-aeris-task47-devapi": "999639d806c24370cd1c17b942fcecce92507d149ddb483d60f6c1b0a2489ab0",
  "/js/language/pk.js?release=20261214-aeris-task47-devapi": "55384ea59f21b8948955ac8b212864560bbd5976d80a1161a116eae17f5b1dcd",
  "/js/tools/workflow-rule.js?release=20261214-aeris-task47-devapi": "5284773189b5ddd64f191961d1b0de2a0eef8983cb0a05abdc5cedba84d6fa60",
  "/js/tools/workflow-automation.js?release=20261214-aeris-task47-devapi": "ee4e8e7487081ef5fc85dd1d509ec366e53f324a85cfd4c9f009471eaa4dcb65",
  "/js/account/event-copy.js?release=20261214-aeris-task47-devapi": "d9abeae95015934cb6fa6ba8326fd4a37680b7add25718e964f24cedcbf888a5",
  "/js/tools/catalog-locales.js?release=20261214-aeris-task47-devapi": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261214-aeris-task47-devapi": "04acf6668035557d9071b6392af6f46ee1760d3e2d72aeb72744ffc00c868ab3",
  "/js/core/messages.js?release=20261214-aeris-task47-devapi": "64a968b9386f787ccfc79052a9a10d58309d6983eaaaf298060270500206bab6",
  "/js/core/language-preference.js?release=20261214-aeris-task47-devapi": "8b41f164c00dc711f7cda8aa627133dee143a7097b613d74b20c149e884ecb92",
  "/js/core/i18n.js?release=20261214-aeris-task47-devapi": "ecfb7ec7fb7a7371fb608014f26b8336a3bf1fcbb8caacbd23837cb8546e34a6",
  "/js/knowledge/app.js?release=20261214-aeris-task47-devapi": "fbd31797bd56a6dc16f7b91afd1b6ddd0683a071d80bdde080f56ee0ad101ab0",
  "/js/curriculum/app.js?release=20261214-aeris-task47-devapi": "bd7ec06407f01c242c23fb3a06951055421562767f165a4858542822d7701fe9"
});
const PUBLICATION_HASH = "716ea5c6f43c96f04c2e39a2e3bd124267d875abc7606ca94cc55c7abf4dfb78";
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
          return cached || offlineNavigation();
        }
      })(),
    );
    return;
  }

  event.respondWith(matchingAsset(request, url));
});
