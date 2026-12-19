const CACHE = "wyj-shell-20261220-aeris-joint-83-84-es-modules";
const RELEASE = "20261220-aeris-joint-83-84";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261220-aeris-joint-83-84",
  "/product-ui.css?release=20261220-aeris-joint-83-84",
  "/design-system.css?release=20261220-aeris-joint-83-84",
  "/public-experience.css?release=20261220-aeris-joint-83-84",
  "/workspace-experience.css?release=20261220-aeris-joint-83-84",
  "/spatial-experience.css?release=20261220-aeris-joint-83-84",
  "/changelog.js?release=20261220-aeris-joint-83-84",
  "/learning-sync.js?release=20261220-aeris-joint-83-84",
  "/app.js?release=20261220-aeris-joint-83-84",
  "/js/core/api.js?release=20261220-aeris-joint-83-84",
  "/js/core/changelog.js?release=20261220-aeris-joint-83-84",
  "/js/core/capabilities.js?release=20261220-aeris-joint-83-84",
  "/js/core/config.js?release=20261220-aeris-joint-83-84",
  "/js/core/router.js?release=20261220-aeris-joint-83-84",
  "/js/core/session.js?release=20261220-aeris-joint-83-84",
  "/js/core/storage.js?release=20261220-aeris-joint-83-84",
  "/js/core/ui.js?release=20261220-aeris-joint-83-84",
  "/js/core/design-system.js?release=20261220-aeris-joint-83-84",
  "/js/core/public-ui-policy.js?release=20261220-aeris-joint-83-84",
  "/js/core/download.js?release=20261220-aeris-joint-83-84",
  "/js/core/perf.js?release=20261220-aeris-joint-83-84",
  "/js/core/motion.js?release=20261220-aeris-joint-83-84",
  "/js/core/keyed-list.js?release=20261220-aeris-joint-83-84",
  "/js/core/public-experience.js?release=20261220-aeris-joint-83-84",
  "/favicon.ico?release=20261220-aeris-joint-83-84",
  "/assets/brand/favicon-32.png?release=20261220-aeris-joint-83-84",
  "/assets/brand/apple-touch-icon.png?release=20261220-aeris-joint-83-84",
  "/assets/brand/aeris-maskable-512.png?release=20261220-aeris-joint-83-84",
  "/assets/brand/aeris-lockup.png?release=20261220-aeris-joint-83-84",
  "/icon-192.png?release=20261220-aeris-joint-83-84",
  "/icon-512.png?release=20261220-aeris-joint-83-84",
  "/js/finance/app.js?release=20261220-aeris-joint-83-84",
  "/js/finance/candidates.js?release=20261220-aeris-joint-83-84",
  "/js/finance/disclosure.js?release=20261220-aeris-joint-83-84",
  "/js/finance/notification-ledger.js?release=20261220-aeris-joint-83-84",
  "/js/transfer/app.js?release=20261220-aeris-joint-83-84",
  "/js/transfer/updates.js?release=20261220-aeris-joint-83-84",
  "/js/language/achievements.js?release=20261220-aeris-joint-83-84",
  "/js/language/history.js?release=20261220-aeris-joint-83-84",
  "/js/language/pdf.js?release=20261220-aeris-joint-83-84",
  "/js/language/mastery.js?release=20261220-aeris-joint-83-84",
  "/js/language/mastery-state.js?release=20261220-aeris-joint-83-84",
  "/js/language/mastery-journal.js?release=20261220-aeris-joint-83-84",
  "/js/language/quiz.js?release=20261220-aeris-joint-83-84",
  "/js/language/speech.js?release=20261220-aeris-joint-83-84",
  "/js/language/speech-rate.js?release=20261220-aeris-joint-83-84",
  "/js/language/sync-adapter.js?release=20261220-aeris-joint-83-84",
  "/js/language/wrong-book.js?release=20261220-aeris-joint-83-84",
  "/js/membership/account.js?release=20261220-aeris-joint-83-84",
  "/js/membership/plans.js?release=20261220-aeris-joint-83-84",
  "/js/membership/recharge.js?release=20261220-aeris-joint-83-84",
  "/js/admin/formatters.js?release=20261220-aeris-joint-83-84",
  "/tools.js?release=20261220-aeris-joint-83-84",
  "/js/tools/catalog.js?release=20261220-aeris-joint-83-84",
  "/js/tools/file.js?release=20261220-aeris-joint-83-84",
  "/js/tools/image.js?release=20261220-aeris-joint-83-84",
  "/js/tools/random.js?release=20261220-aeris-joint-83-84",
  "/js/tools/runner.js?release=20261220-aeris-joint-83-84",
  "/js/tools/temporary.js?release=20261220-aeris-joint-83-84",
  "/js/tools/text.js?release=20261220-aeris-joint-83-84",
  "/workflows.js?release=20261220-aeris-joint-83-84",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261220-aeris-joint-83-84",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261220-aeris-joint-83-84", "/js/core/feature-console.js?release=20261220-aeris-joint-83-84");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261220-aeris-joint-83-84");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261220-aeris-joint-83-84");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261220-aeris-joint-83-84", "/js/core/home-widget-data.js?release=20261220-aeris-joint-83-84");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261220-aeris-joint-83-84");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261220-aeris-joint-83-84", "/js/core/parked-rows.js?release=20261220-aeris-joint-83-84", "/js/core/dashboard.js?release=20261220-aeris-joint-83-84", "/js/finance/format.js?release=20261220-aeris-joint-83-84", "/js/tools/digest-worker.js?release=20261220-aeris-joint-83-84");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261220-aeris-joint-83-84",
  "/js/language/wrong-review-sync.js?release=20261220-aeris-joint-83-84",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261220-aeris-joint-83-84"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261220-aeris-joint-83-84", "/js/account/policy-page.js?release=20261220-aeris-joint-83-84", "/js/account/policy-version.js?release=20261220-aeris-joint-83-84", "/js/account/password-policy.js?release=20261220-aeris-joint-83-84", "/js/account/password-fields.js?release=20261220-aeris-joint-83-84"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261220-aeris-joint-83-84"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261220-aeris-joint-83-84",
  "/js/tools/room-client.js?release=20261220-aeris-joint-83-84",
  "/js/tools/room-crypto.js?release=20261220-aeris-joint-83-84",
  "/js/tools/room-media.js?release=20261220-aeris-joint-83-84",
  "/js/tools/openpgp-6.3.3.js?release=20261220-aeris-joint-83-84",
  "/js/tools/room.js?release=20261220-aeris-joint-83-84",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261220-aeris-joint-83-84",
  "/js/language/study-planner-view.js?release=20261220-aeris-joint-83-84",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261220-aeris-joint-83-84",
  "/share-entry.js?release=20261220-aeris-joint-83-84",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261220-aeris-joint-83-84"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261220-aeris-joint-83-84",
  "/js/tools/workflow-automation.js?release=20261220-aeris-joint-83-84",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261220-aeris-joint-83-84",
  "/js/tools/catalog-locales.js?release=20261220-aeris-joint-83-84",
  "/js/core/locale.js?release=20261220-aeris-joint-83-84",
  "/js/core/messages.js?release=20261220-aeris-joint-83-84",
  "/js/core/language-preference.js?release=20261220-aeris-joint-83-84",
  "/js/core/i18n.js?release=20261220-aeris-joint-83-84",
];
const TASK54_SHELL = [
  "/js/account/backup-envelope.js?release=20261220-aeris-joint-83-84",
  "/js/account/security-copy.js?release=20261220-aeris-joint-83-84",
  "/js/account/site-messages.js?release=20261220-aeris-joint-83-84",
  "/js/admin/console.js?release=20261220-aeris-joint-83-84",
  "/js/core/html.js?release=20261220-aeris-joint-83-84",
  "/js/core/messages/features.js?release=20261220-aeris-joint-83-84",
  "/js/core/messages/operations.js?release=20261220-aeris-joint-83-84",
  "/js/core/messages/services.js?release=20261220-aeris-joint-83-84",
  "/js/core/messages/workspace.js?release=20261220-aeris-joint-83-84",
  "/js/core/offline-recovery.js?release=20261220-aeris-joint-83-84",
  "/js/core/product-updates.js?release=20261220-aeris-joint-83-84",
  "/js/core/public-trial.js?release=20261220-aeris-joint-83-84",
  "/js/finance/ledger-model.js?release=20261220-aeris-joint-83-84",
  "/js/language/practice.js?release=20261220-aeris-joint-83-84",
  "/js/language/review.js?release=20261220-aeris-joint-83-84",
  "/js/language/session-storage.js?release=20261220-aeris-joint-83-84",
  "/js/language/study-dashboard.js?release=20261220-aeris-joint-83-84",
  "/js/language/sync-controller.js?release=20261220-aeris-joint-83-84",
  "/js/membership/checkout.js?release=20261220-aeris-joint-83-84",
  "/js/tools/file-image-view.js?release=20261220-aeris-joint-83-84",
  "/js/tools/random-view.js?release=20261220-aeris-joint-83-84",
  "/js/tools/text-view.js?release=20261220-aeris-joint-83-84",
  "/js/tools/workflow-edges.js?release=20261220-aeris-joint-83-84",
  "/js/tools/workflow-io.js?release=20261220-aeris-joint-83-84",
  "/js/tools/workflow-runner.js?release=20261220-aeris-joint-83-84",
  "/js/transfer/queue.js?release=20261220-aeris-joint-83-84",
];
const TASK57_SHELL = [
  "/js/core/entry-guard.js?release=20261220-aeris-joint-83-84",
  "/assets/knowledge.css?release=20261220-aeris-joint-83-84",
  "/assets/curriculum.css?release=20261220-aeris-joint-83-84",
  "/assets/profile.css?release=20261220-aeris-joint-83-84",
];
const TASK59_SHELL = ["/js/core/status-capsule.js?release=20261220-aeris-joint-83-84"];
const TASK77_SHELL = [
  "/js/core/progress-poster.js?release=20261220-aeris-joint-83-84",
  "/js/membership/invites.js?release=20261220-aeris-joint-83-84",
];
const LEARNING_SHELL = [
  "/js/language/listening.js?release=20261220-aeris-joint-83-84",
  "/js/core/zip.js?release=20261220-aeris-joint-83-84",
  "/js/language/diagnosis.js?release=20261220-aeris-joint-83-84",
  "/js/language/diagnosis-files.js?release=20261220-aeris-joint-83-84",
];
const IMPORT_SHELL = [
  "/js/finance/bill-dialog.js?release=20261220-aeris-joint-83-84",
  "/js/finance/bill-import.js?release=20261220-aeris-joint-83-84",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL, ...TASK54_SHELL, ...TASK57_SHELL, ...TASK59_SHELL, ...TASK77_SHELL, ...LEARNING_SHELL, ...IMPORT_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "7ced49bd6aa455498bd0f55bb9d0f8c7db099869793bf7b564e467aae2a5fcfe",
  "/index.html": "7ced49bd6aa455498bd0f55bb9d0f8c7db099869793bf7b564e467aae2a5fcfe",
  "/styles.css?release=20261220-aeris-joint-83-84": "01a51bd66b3092cd17066115b6eb84155270d0086d6a391fbff9aa6618c81c00",
  "/product-ui.css?release=20261220-aeris-joint-83-84": "841326a40373ed3f1165b40bc85f342cdf0ef386193077a71c97fd25fe220fb7",
  "/design-system.css?release=20261220-aeris-joint-83-84": "c307b853f72a951907d1cad1110d6128bc4376752f524f5a67a927ed7d103ee9",
  "/public-experience.css?release=20261220-aeris-joint-83-84": "b4aa864de06416fa27b1eedb770012a758d7421acea75a4f41233a79e0b072f9",
  "/workspace-experience.css?release=20261220-aeris-joint-83-84": "10b6b835875f265a4381701fb5016a4c42adee63233230e15bd90693d560d4e2",
  "/spatial-experience.css?release=20261220-aeris-joint-83-84": "67f1b415454d3f45e5ea40abccf1b052bfafac879990d4cd66766dc20c4ba378",
  "/changelog.js?release=20261220-aeris-joint-83-84": "519cfdb043b729ed3e817bf8ff44005a60125e3ef5e7b435d44a357b086f582c",
  "/learning-sync.js?release=20261220-aeris-joint-83-84": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261220-aeris-joint-83-84": "0a3fe8a52705ff05b260a087f113eca1ff91652b01ff17b24e605f30edad758c",
  "/js/core/api.js?release=20261220-aeris-joint-83-84": "1f473aa8bd0613e5d365d1e4c507156ce98666daa7e641d7ac0112d946694262",
  "/js/core/changelog.js?release=20261220-aeris-joint-83-84": "69a88f8ff3dff19ea60153455b2abb31d43d8e4b4091cd43d8bc0b2b7cb76d7c",
  "/js/core/capabilities.js?release=20261220-aeris-joint-83-84": "5327ee4008a9694758bd1cdfd02c10737f5480f84c9dff16a8a158bde25f8ef3",
  "/js/core/config.js?release=20261220-aeris-joint-83-84": "c74f8c1445ef28bb4e581ec7cef100e5390a4f8a47e6c03f663e3fdcea464d1b",
  "/js/core/router.js?release=20261220-aeris-joint-83-84": "706e76374c3253686669233aba056caf3052bd44a37f0250e67ae87e3f968bbb",
  "/js/core/session.js?release=20261220-aeris-joint-83-84": "9ef5f88fcdafcb395ce4c0624f6b6de9bb4ddd703d75c53dc061368d647ca1f2",
  "/js/core/storage.js?release=20261220-aeris-joint-83-84": "5c93e588cd4575472aa64b3655ca9183fbd9b1cb1ef98382381901298b9d8b60",
  "/js/core/ui.js?release=20261220-aeris-joint-83-84": "70263499dd74de307748a6955ce6da36dd5e1c65bdf2cd4252d627aa312a91e8",
  "/js/core/design-system.js?release=20261220-aeris-joint-83-84": "4499101a5275e9114f281ac61d5ad3242cbb246a6d759a6b0e7e80c68733b2c1",
  "/js/core/public-ui-policy.js?release=20261220-aeris-joint-83-84": "60fc5f5f6827516d0518a037fd2409e072f885715000f86fce46de757cd0e656",
  "/js/core/download.js?release=20261220-aeris-joint-83-84": "3e8f146ddf3111cce683f654ac52a0b5811347044a27c8747e5a97e24b618ea8",
  "/js/core/perf.js?release=20261220-aeris-joint-83-84": "229062d34e591a5a62dca64fd9910000d15d503381f22d074873f47af5c1c4a3",
  "/js/core/motion.js?release=20261220-aeris-joint-83-84": "1b60d28b37a70c20f35b5ff93639092e9e23687c2336f88b4756b307a9e12e79",
  "/js/core/keyed-list.js?release=20261220-aeris-joint-83-84": "1b2eacc80dc5e215fb1bbda2873db20d4b14e35169231a998ff3bb9a7a90f79c",
  "/js/core/public-experience.js?release=20261220-aeris-joint-83-84": "3667a3e9fb0eff0c0de82d51ef89885191aa5ecd031e12b4c0a502ba0acb8556",
  "/js/finance/app.js?release=20261220-aeris-joint-83-84": "eb4ffe09bf47da8b4f32b1f599b6950ee9e903c2eeff8effb8e1e7db47f5520e",
  "/js/finance/candidates.js?release=20261220-aeris-joint-83-84": "21749fd4fdea9d7bdbb2abd73204b0f484852b3a7cc54beedd373455df6ddbda",
  "/js/finance/disclosure.js?release=20261220-aeris-joint-83-84": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261220-aeris-joint-83-84": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261220-aeris-joint-83-84": "e969c8e178b331a2cba2546e67d68830568dfbe2caf671464ce6a52f58aca54d",
  "/js/transfer/updates.js?release=20261220-aeris-joint-83-84": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261220-aeris-joint-83-84": "facbc7273e746ee344170a83de83bef34e63c6d2e17e2cc7f9383f3ccb3585e2",
  "/js/language/history.js?release=20261220-aeris-joint-83-84": "40aa6fb15029b829c880cc8e24c116f33dd5dff20953bfad3f057ecc8aa59dbf",
  "/js/language/pdf.js?release=20261220-aeris-joint-83-84": "87e19796ba38de2f3667bdf5d0e9ac49b7206f81559d2c668c161189e9551281",
  "/js/language/mastery.js?release=20261220-aeris-joint-83-84": "e8ce7ac5587c7c18ded6b1c8267ddedcb045e1ebd7915929dca849c8f33f3894",
  "/js/language/mastery-state.js?release=20261220-aeris-joint-83-84": "486a4e65750d8b5672d1beb03775ce97e5b4a4f794dbd96cd47a5ee2cb352562",
  "/js/language/mastery-journal.js?release=20261220-aeris-joint-83-84": "f0eb8ecea77134d74f7b316ce4aa94503ff4ed8be3896cb96918ebf887c10f31",
  "/js/language/quiz.js?release=20261220-aeris-joint-83-84": "5217e5a77225c45c4bfbce1c755f4b94cd4dda13f1ac2b2c4372ea8eaa5db55b",
  "/js/language/speech.js?release=20261220-aeris-joint-83-84": "8c7b8896d3865c7518d7e0070e09bb83d418c296e5c88cd6ae291647f0687e1f",
  "/js/language/speech-rate.js?release=20261220-aeris-joint-83-84": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261220-aeris-joint-83-84": "d5dd3ba716251227c6eb1166a2e611ac6def5aac7d5aebadf0a39cbcf0d2d9d2",
  "/js/language/wrong-book.js?release=20261220-aeris-joint-83-84": "7d2da0ad88a3493fa9d8609bb28c3142d386a2b98649b50de405b57ef6d1b042",
  "/js/membership/account.js?release=20261220-aeris-joint-83-84": "c9d7cbd8f00da522b30a8edbe1f55760a26634601ae4bc4588ac896490178845",
  "/js/membership/plans.js?release=20261220-aeris-joint-83-84": "26027b2b47eab7406f1be5b201d989f381e472e5747f3e4850967c6743f0cdc9",
  "/js/membership/recharge.js?release=20261220-aeris-joint-83-84": "69d306f8c46cb82c88bac4abb4c1c5908328902eaf40106360d88d11e96b84c8",
  "/js/admin/formatters.js?release=20261220-aeris-joint-83-84": "fea4e92e1987c127dfd02f62e4dce7606e1b24a9015705c50384feb0e7f01ee7",
  "/tools.js?release=20261220-aeris-joint-83-84": "ffbd6d6ae4030678ef18b3f50cfce618c17a6a9c4740b81309c30a90084c7d3a",
  "/js/tools/catalog.js?release=20261220-aeris-joint-83-84": "84626145b367523b1c4d464eb81f6aaddfd2f3c2dd606d6e3952745649b71662",
  "/js/tools/file.js?release=20261220-aeris-joint-83-84": "0088b65f2f983b0bfd17182fad5f340b94e29170a8473f956be3da7ca0a035c6",
  "/js/tools/image.js?release=20261220-aeris-joint-83-84": "b682a71715bc75bc8dd3b8159a078f89dc6246ccaaca7f5156b7b6a749212cc5",
  "/js/tools/random.js?release=20261220-aeris-joint-83-84": "763b3b984502b61b404f56be907bd5eadba90aa7876749acf46ea0c3de19fc72",
  "/js/tools/runner.js?release=20261220-aeris-joint-83-84": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261220-aeris-joint-83-84": "5ad201a1a173309cf69e4b4d7f2b593249cc10dedbbd2397566476adaeadf534",
  "/js/tools/text.js?release=20261220-aeris-joint-83-84": "da6c97696f6adbb30259682043d6f88554e7c31d44b70a5784ea59a3d2e45c8e",
  "/workflows.js?release=20261220-aeris-joint-83-84": "b9c5b029912c8de9f7bedc910849c3fac0a6cb8a2802f2b550bd354f2e6ecacf",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261220-aeris-joint-83-84": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261220-aeris-joint-83-84": "50f11deb790218bf65098260049ed14eaebaaa87bdb2a63b5d8e0125bdcf4c63",
  "/js/core/feature-console.js?release=20261220-aeris-joint-83-84": "e4528ec9b1a34f0464123159ae3f6a6c5c32d8708cfe7bebf6040257531fc18c",
  "/js/core/startup.js?release=20261220-aeris-joint-83-84": "dbdee103f5953a47c0650a7083f5ed0d0853a38203ab3ad292b8101ac6f34655",
  "/js/core/home-widget-layout.js?release=20261220-aeris-joint-83-84": "b749e1350c1f29f44256e9d8a34eb15fd13b93111646b8fe4c024dcede496473",
  "/js/core/home-widgets.js?release=20261220-aeris-joint-83-84": "9da656bd49a8d16516eac5ace6ec52697a6f2c72694f478736a905c8632350f3",
  "/js/core/home-widget-data.js?release=20261220-aeris-joint-83-84": "cfd41a1d709e0f71a725564ab74c8362e28070ca821d759c51e689505c145bae",
  "/js/transfer/upload-part.js?release=20261220-aeris-joint-83-84": "9e398c9282e15a6860c4f98b795d8124c5b91a1b7a144d49d94ea97094bf008f",
  "/js/core/lazy-controller.js?release=20261220-aeris-joint-83-84": "05e1e819793b8230383baf3e10cc21ea3a777f94845389f411500fbfdf1695fd",
  "/js/core/parked-rows.js?release=20261220-aeris-joint-83-84": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261220-aeris-joint-83-84": "10d89c5a5ce9049c4e1773c34603e112db41795c3cde7ef6ced6691b2fece3db",
  "/js/finance/format.js?release=20261220-aeris-joint-83-84": "f2367aecb3df6a67d306cf5e0a793d22ee68e135741cb9ababe90088d847759d",
  "/js/tools/digest-worker.js?release=20261220-aeris-joint-83-84": "840d63acf119b72d57b29e3df3d3ab939984b6a3d6b62711343cd7b27d52b7e5",
  "/js/language/wrong-review.js?release=20261220-aeris-joint-83-84": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261220-aeris-joint-83-84": "b34079cf52365a568675791a03a3f2feffc4d8b9b320713c4fea434f222c9f24",
  "/js/finance/money.js?release=20261220-aeris-joint-83-84": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261220-aeris-joint-83-84": "922c638ea4e8cf84a54bea60c59908865e6d419a1308857cc6defc402db91920",
  "/js/account/policy-page.js?release=20261220-aeris-joint-83-84": "585ef1ac44367d33eb4810fe5cc06d6e7e68623b652db6e7f1edc520b07dbb59",
  "/js/account/policy-version.js?release=20261220-aeris-joint-83-84": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261220-aeris-joint-83-84": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261220-aeris-joint-83-84": "97926eadbcd7954f689524656cef646cb2f921b772c86a5f335a7a42e15d9fc2",
  "/js/core/home-preferences.js?release=20261220-aeris-joint-83-84": "161f3f28315023c6a5baa2b5c736fd574964ed7b9fef9f30346092f41b7d3cb5",
  "/js/tools/room-store.js?release=20261220-aeris-joint-83-84": "f6ad03e729564e9fc6a11464513ef781d0ea7ea85bd2325a58e12315023e46f8",
  "/js/tools/room-client.js?release=20261220-aeris-joint-83-84": "259dc7ba8751e3a44ee221065ca33aeda9c39eaaa56336af5614e9ab01edfbec",
  "/js/tools/room-crypto.js?release=20261220-aeris-joint-83-84": "c72a8dcaf8d50c780977f07ba661bd60b1d217d10648bc3d8bf3ce3799f72b3e",
  "/js/tools/room-media.js?release=20261220-aeris-joint-83-84": "6e6a7b3740c8e63106ccfce54e0500a69994d24b0f9c6012ad3fc583f72d0dc6",
  "/js/tools/openpgp-6.3.3.js?release=20261220-aeris-joint-83-84": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261220-aeris-joint-83-84": "33d524922674fc4edcbf5f1992f2c7cdf0d37c2a84ff6e29918fda867a66551d",
  "/js/language/study-plan.js?release=20261220-aeris-joint-83-84": "158d523dddb35047e05a754abba0db59e6f7fc687b2ed4066828383b9564cd70",
  "/js/language/study-planner-view.js?release=20261220-aeris-joint-83-84": "9b7157a7c234f82bbd458a95bc05c37d6e744459932e6fab0e2640e20b91c11a",
  "/js/tools/share-viewer.js?release=20261220-aeris-joint-83-84": "ade5443abbcb38276a2e31f8ba30f5d5d7ac55c97a4806b333e871ecd88ff23d",
  "/share-entry.js?release=20261220-aeris-joint-83-84": "4c12a10bd869700736d72ed04aaa5cce9fdf8dc9dac398dd2ac755544cc49e36",
  "/js/language/pk.js?release=20261220-aeris-joint-83-84": "b3dfbf88b8c253c29790acd6b1ecf0eef59cb6817e78c4239a8eec02003ff7cb",
  "/js/tools/workflow-rule.js?release=20261220-aeris-joint-83-84": "22972da5f58d6d58dd820902bf50bd0578a836eacc17b797ece0d8b5bf49ac8b",
  "/js/tools/workflow-automation.js?release=20261220-aeris-joint-83-84": "960efd5e0725552d286a33835e322692eb8da2c7858ef79c6d0299723b4f66b3",
  "/js/account/event-copy.js?release=20261220-aeris-joint-83-84": "b2726f4b8d5eef53f3d6e3257281981cea76ff135e7fa86e26c6d3aba7fb0161",
  "/js/tools/catalog-locales.js?release=20261220-aeris-joint-83-84": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261220-aeris-joint-83-84": "74afae07cbbfd4232739d5536e2963fdce4c0a7c2e161e598b40498deb6f9212",
  "/js/core/messages.js?release=20261220-aeris-joint-83-84": "8fc8f29ce43a2c3869975060ad4f41c628f60d4ecfa38eaf63745cf971829197",
  "/js/core/language-preference.js?release=20261220-aeris-joint-83-84": "d10f6b1c292cee82f9ffc9aeb142d2ce59fee78fc0125567285da4a158fb69fa",
  "/js/core/i18n.js?release=20261220-aeris-joint-83-84": "2dfed8f1431df26676af154d91cf8a08b22c446b0928d1b729813d658b8179a6",
  "/js/account/backup-envelope.js?release=20261220-aeris-joint-83-84": "896ce1845ef4e4ff0259ca6ba06c10c88db96145ab756bae47433c77c2e3d239",
  "/js/account/security-copy.js?release=20261220-aeris-joint-83-84": "66493b01bc089e35a150b49e2a7be63efe09bfae3ebe5429285207c12fba9fa8",
  "/js/account/site-messages.js?release=20261220-aeris-joint-83-84": "c73cfbf515e59a206df2f82ec157a01117e84a26b6122b7f22ba24d745fec48c",
  "/js/admin/console.js?release=20261220-aeris-joint-83-84": "bce347de53657f6aabbbe7898060653c7e3c5d4d97456c72b87d601826d21b4f",
  "/js/core/html.js?release=20261220-aeris-joint-83-84": "2e58d0cc769cae7239a37731fe7bae080503b4fb7df170d97cf2704f46c60944",
  "/js/core/messages/features.js?release=20261220-aeris-joint-83-84": "41cfa62777374815b9f133528bf7e628bed75d95fbff94715e9329f62215c672",
  "/js/core/messages/operations.js?release=20261220-aeris-joint-83-84": "a3054b07659d8f9d5aa1c01fb946de8d3657812a199f227543db3c796ea49abf",
  "/js/core/messages/services.js?release=20261220-aeris-joint-83-84": "cc5bafe26f60e5f27697ca472f9926cd273ee1447f410025927b852e9b81606e",
  "/js/core/messages/workspace.js?release=20261220-aeris-joint-83-84": "f91c770e6d0494e2dc416deb893099d68247fe33c9669978ce7613fa88e8f490",
  "/js/core/offline-recovery.js?release=20261220-aeris-joint-83-84": "e3f3e57b3fbff247c77a008e2e02d4b90934b69965c57f9895792c36ca3543bf",
  "/js/core/product-updates.js?release=20261220-aeris-joint-83-84": "0297bfbf587a54bb7dd95e1a1952022b0bf49c9c61dc9c6d9abbd1013eeab54f",
  "/js/core/public-trial.js?release=20261220-aeris-joint-83-84": "105800bdace639254b854c1ad864b5aa26f53beca6f25c2ff71cd96f1cebe408",
  "/js/finance/ledger-model.js?release=20261220-aeris-joint-83-84": "25f1fe71d3163eee0676536286dce82e7b4f53700b74b243961baad8e68b2942",
  "/js/language/practice.js?release=20261220-aeris-joint-83-84": "53a1f05b8fa349ff88c49c30b547ae653b3dd0a409235117ef4919994cc017a1",
  "/js/language/review.js?release=20261220-aeris-joint-83-84": "09862790058d12e355748e7f1f1aa7a860dc0d88d60f9c16aeb3644bc6012b74",
  "/js/language/session-storage.js?release=20261220-aeris-joint-83-84": "e2ca6876960b44c34d7855bae4ddb3164bca778457c6149f9fb4030fb75abd68",
  "/js/language/study-dashboard.js?release=20261220-aeris-joint-83-84": "5ab4d1905946e24caea3a15df9472d7557b25dc798ab294deb22cb13ca934161",
  "/js/language/sync-controller.js?release=20261220-aeris-joint-83-84": "aeb659e3c23893d0c9422372d99f399c4bf1485754ed60fe0c5f55019f5ab67f",
  "/js/membership/checkout.js?release=20261220-aeris-joint-83-84": "412ebdbb230e0876bccb6a743d95f8da4140bc081c38f035ef02e39b95e4c522",
  "/js/tools/file-image-view.js?release=20261220-aeris-joint-83-84": "890fa38ada2774370b9f91020e4beabdbbc1b5de73b63c985374242754bbf83d",
  "/js/tools/random-view.js?release=20261220-aeris-joint-83-84": "bd1de92db63ef55bced530946b984a3fb551eb8d60962948f97d73718783e50f",
  "/js/tools/text-view.js?release=20261220-aeris-joint-83-84": "d3daccc6726401b6f980cd8d1a59e1755e5069bc724b81f3be78d030e1c5fa6f",
  "/js/tools/workflow-edges.js?release=20261220-aeris-joint-83-84": "73ce3410cb61fb2ddc09f252eff3d346c798ecdf8279d1c83cc2df5c4e91b748",
  "/js/tools/workflow-io.js?release=20261220-aeris-joint-83-84": "811188f24f3f38f4d2b4eecb0f23a1cc503e9ad58ff6b78ad2a94ce3f12d0d3c",
  "/js/tools/workflow-runner.js?release=20261220-aeris-joint-83-84": "abe42a6a0b12d872a8568c5904db86f7981b109bbba13f655665d37ed594aa45",
  "/js/transfer/queue.js?release=20261220-aeris-joint-83-84": "806ad0e094c879242b7b4be97f598c39d5021e516e8b2b9712c8f5e8da96c5ca",
  "/js/core/entry-guard.js?release=20261220-aeris-joint-83-84": "c7b18569fbbbd0ef79ce1fc90671ff36eadc0c82daf6a8c24b6c78935a26fc17",
  "/assets/knowledge.css?release=20261220-aeris-joint-83-84": "d3fe8ffe1964ad8a9d6034c512f2f36ea7bc108972237e9ced712531553e5d91",
  "/assets/curriculum.css?release=20261220-aeris-joint-83-84": "e6bcab389fbaaf72e23a2ecbe04f3a0ea96aa6369e3d0c719e43eae4184c98c4",
  "/assets/profile.css?release=20261220-aeris-joint-83-84": "f4bebfe67e52cf5349686320dc52e9bc053791abed9105b677cb08974605c32f",
  "/js/core/status-capsule.js?release=20261220-aeris-joint-83-84": "ce49fe79c1250192e189dbf1b0d28385f9c3144c071d9146f0ed2a571ba98895",
  "/js/core/progress-poster.js?release=20261220-aeris-joint-83-84": "5d9dce4cc23cf205f51df252bec434a961145ea0a8c7bd5f00706a6b7c2c469b",
  "/js/membership/invites.js?release=20261220-aeris-joint-83-84": "9301c109f6871925793d55ad244b7885543c110e69bb4e2f3086de8d7009cd96",
  "/js/language/listening.js?release=20261220-aeris-joint-83-84": "386747d631a07fe530fed09dfdd618446c6c50fcec247e80365b10c9d3d1cd33",
  "/js/core/zip.js?release=20261220-aeris-joint-83-84": "db6ec62f356d82494e1fc76786b8ec900970862440a5d9c06d1598cb8408ba43",
  "/js/language/diagnosis.js?release=20261220-aeris-joint-83-84": "49aa1d5dbc71f086ec370129417a1e97ea9ae87ebc0efff4e216e49d2332f81c",
  "/js/language/diagnosis-files.js?release=20261220-aeris-joint-83-84": "7c175a6cd14220860da6526921d0bee314019db97e407ade4321e27368d427d8",
  "/js/finance/bill-dialog.js?release=20261220-aeris-joint-83-84": "bb7e26014955ccfb93c8fd71fcd12aa45135087c19b3387b7fb5d95d5f4e7a56",
  "/js/finance/bill-import.js?release=20261220-aeris-joint-83-84": "0b4df98044442124ba658100491dac9877b5d62bdc7c8602bf2819b6d4edf76d"
});
const PUBLICATION_HASH = "905e5affbb6ea2dfc36e7851714a96466c99cfe84e571ae04018f7a8010fbba5";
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
              await fetchWithDeadline(asset, ASSET_TIMEOUT_MS, { cache: 'no-store', priority: 'high' }, async response => {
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

// Task83A. Never persist shares to CacheStorage, IndexedDB, URL, or an account.
const pendingClips = new Map();
async function receiveClip(event) {
  const request=event.request;
  const back=id=>Response.redirect(self.location.origin+"/knowledge?clip83="+id,303);
  try {
    const origin=request.headers.get("origin");
    if(request.mode!=="navigate" || (origin && origin!=="null" && origin!==self.location.origin) ||
      !request.headers.get("content-type")?.startsWith("multipart/form-data;") ||
      Number(request.headers.get("content-length"))>5*1024*1024 || pendingClips.size>=3) return back("error");
    const config=await fetch("/clip-manifest",{cache:"no-store",credentials:"omit"});
    if(!config.ok || !config.headers.get("content-type")?.includes("manifest+json"))return back("error");
    const reader=request.body.getReader(),parts=[];
    let total=0;
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      total+=value.byteLength;
      if(total>5242880){await reader.cancel();return back("error");}
      parts.push(value);
    }
    const input=await new Response(new Blob(parts),{headers:{"Content-Type":request.headers.get("content-type")}}).formData();
    const data={title:input.get("title")||"",url:input.get("url")||"",body:input.get("text")||""};
    if([data.title,data.url,data.body].some(v=>typeof v!=="string") ||
      data.title.length>300 || data.url.length>4096 || data.body.length>60000)return back("error");
    const images=input.getAll("image").filter(x=>x?.size);
    if(images.length>1 || images.some(x=>x.size>4194304 || !["image/png","image/jpeg"].includes(x.type)))return back("error");
    if(images.length)data.image=images[0];
    const id=crypto.randomUUID();
    const entry={data,until:Date.now()+60000,client:event.resultingClientId};
    pendingClips.set(id,entry);
    event.waitUntil(new Promise(resolve=>{
      const timer=setTimeout(()=>{pendingClips.delete(id);resolve();},60000);
      entry.finish=()=>{clearTimeout(timer);resolve();};
    }));
    return back(id);
  }catch{return back("error");}
}
self.addEventListener("message",event=>{
  if(event.data?.type!=="task83-claim" || !event.ports[0])return;
  const id=event.data.id;
  const entry=pendingClips.get(id);
  const url=new URL(event.source.url);
  if(!entry || entry.until<Date.now() || url.origin!==self.location.origin ||
    (entry.client!==event.source.id && url.searchParams.get("clip83")!==id))return event.ports[0].postMessage(null);
  pendingClips.delete(id);
  event.ports[0].postMessage(entry.data);
  entry.finish();
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if(request.method==="POST" && request.url===self.location.origin+"/clip-target"){
    event.respondWith(receiveClip(event));
    return;
  }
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

  if(request.destination==="manifest" && url.pathname==="/manifest.webmanifest"){
    event.respondWith(fetch("/clip-manifest",{cache:"no-store"}).then(r=>
      r.ok && r.headers.get("content-type")?.includes("manifest+json")?r:matchingAsset(request,url)
    ).catch(()=>matchingAsset(request,url)));
    return;
  }
  event.respondWith(matchingAsset(request, url));
});
