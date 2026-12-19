const CACHE = "wyj-shell-20261220-aeris-joint-79-82-es-modules";
const RELEASE = "20261220-aeris-joint-79-82";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261220-aeris-joint-79-82",
  "/product-ui.css?release=20261220-aeris-joint-79-82",
  "/design-system.css?release=20261220-aeris-joint-79-82",
  "/public-experience.css?release=20261220-aeris-joint-79-82",
  "/workspace-experience.css?release=20261220-aeris-joint-79-82",
  "/spatial-experience.css?release=20261220-aeris-joint-79-82",
  "/changelog.js?release=20261220-aeris-joint-79-82",
  "/learning-sync.js?release=20261220-aeris-joint-79-82",
  "/app.js?release=20261220-aeris-joint-79-82",
  "/js/core/api.js?release=20261220-aeris-joint-79-82",
  "/js/core/changelog.js?release=20261220-aeris-joint-79-82",
  "/js/core/capabilities.js?release=20261220-aeris-joint-79-82",
  "/js/core/config.js?release=20261220-aeris-joint-79-82",
  "/js/core/router.js?release=20261220-aeris-joint-79-82",
  "/js/core/session.js?release=20261220-aeris-joint-79-82",
  "/js/core/storage.js?release=20261220-aeris-joint-79-82",
  "/js/core/ui.js?release=20261220-aeris-joint-79-82",
  "/js/core/design-system.js?release=20261220-aeris-joint-79-82",
  "/js/core/public-ui-policy.js?release=20261220-aeris-joint-79-82",
  "/js/core/download.js?release=20261220-aeris-joint-79-82",
  "/js/core/perf.js?release=20261220-aeris-joint-79-82",
  "/js/core/motion.js?release=20261220-aeris-joint-79-82",
  "/js/core/keyed-list.js?release=20261220-aeris-joint-79-82",
  "/js/core/public-experience.js?release=20261220-aeris-joint-79-82",
  "/favicon.ico?release=20261220-aeris-joint-79-82",
  "/assets/brand/favicon-32.png?release=20261220-aeris-joint-79-82",
  "/assets/brand/apple-touch-icon.png?release=20261220-aeris-joint-79-82",
  "/assets/brand/aeris-maskable-512.png?release=20261220-aeris-joint-79-82",
  "/assets/brand/aeris-lockup.png?release=20261220-aeris-joint-79-82",
  "/icon-192.png?release=20261220-aeris-joint-79-82",
  "/icon-512.png?release=20261220-aeris-joint-79-82",
  "/js/finance/app.js?release=20261220-aeris-joint-79-82",
  "/js/finance/candidates.js?release=20261220-aeris-joint-79-82",
  "/js/finance/disclosure.js?release=20261220-aeris-joint-79-82",
  "/js/finance/notification-ledger.js?release=20261220-aeris-joint-79-82",
  "/js/transfer/app.js?release=20261220-aeris-joint-79-82",
  "/js/transfer/updates.js?release=20261220-aeris-joint-79-82",
  "/js/language/achievements.js?release=20261220-aeris-joint-79-82",
  "/js/language/history.js?release=20261220-aeris-joint-79-82",
  "/js/language/pdf.js?release=20261220-aeris-joint-79-82",
  "/js/language/mastery.js?release=20261220-aeris-joint-79-82",
  "/js/language/mastery-state.js?release=20261220-aeris-joint-79-82",
  "/js/language/mastery-journal.js?release=20261220-aeris-joint-79-82",
  "/js/language/quiz.js?release=20261220-aeris-joint-79-82",
  "/js/language/speech.js?release=20261220-aeris-joint-79-82",
  "/js/language/speech-rate.js?release=20261220-aeris-joint-79-82",
  "/js/language/sync-adapter.js?release=20261220-aeris-joint-79-82",
  "/js/language/wrong-book.js?release=20261220-aeris-joint-79-82",
  "/js/membership/account.js?release=20261220-aeris-joint-79-82",
  "/js/membership/plans.js?release=20261220-aeris-joint-79-82",
  "/js/membership/recharge.js?release=20261220-aeris-joint-79-82",
  "/js/admin/formatters.js?release=20261220-aeris-joint-79-82",
  "/tools.js?release=20261220-aeris-joint-79-82",
  "/js/tools/catalog.js?release=20261220-aeris-joint-79-82",
  "/js/tools/file.js?release=20261220-aeris-joint-79-82",
  "/js/tools/image.js?release=20261220-aeris-joint-79-82",
  "/js/tools/random.js?release=20261220-aeris-joint-79-82",
  "/js/tools/runner.js?release=20261220-aeris-joint-79-82",
  "/js/tools/temporary.js?release=20261220-aeris-joint-79-82",
  "/js/tools/text.js?release=20261220-aeris-joint-79-82",
  "/workflows.js?release=20261220-aeris-joint-79-82",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261220-aeris-joint-79-82",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261220-aeris-joint-79-82", "/js/core/feature-console.js?release=20261220-aeris-joint-79-82");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261220-aeris-joint-79-82");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261220-aeris-joint-79-82");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261220-aeris-joint-79-82", "/js/core/home-widget-data.js?release=20261220-aeris-joint-79-82");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261220-aeris-joint-79-82");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261220-aeris-joint-79-82", "/js/core/parked-rows.js?release=20261220-aeris-joint-79-82", "/js/core/dashboard.js?release=20261220-aeris-joint-79-82", "/js/finance/format.js?release=20261220-aeris-joint-79-82", "/js/tools/digest-worker.js?release=20261220-aeris-joint-79-82");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261220-aeris-joint-79-82",
  "/js/language/wrong-review-sync.js?release=20261220-aeris-joint-79-82",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261220-aeris-joint-79-82"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261220-aeris-joint-79-82", "/js/account/policy-page.js?release=20261220-aeris-joint-79-82", "/js/account/policy-version.js?release=20261220-aeris-joint-79-82", "/js/account/password-policy.js?release=20261220-aeris-joint-79-82", "/js/account/password-fields.js?release=20261220-aeris-joint-79-82"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261220-aeris-joint-79-82"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261220-aeris-joint-79-82",
  "/js/tools/room-client.js?release=20261220-aeris-joint-79-82",
  "/js/tools/room-crypto.js?release=20261220-aeris-joint-79-82",
  "/js/tools/room-media.js?release=20261220-aeris-joint-79-82",
  "/js/tools/openpgp-6.3.3.js?release=20261220-aeris-joint-79-82",
  "/js/tools/room.js?release=20261220-aeris-joint-79-82",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261220-aeris-joint-79-82",
  "/js/language/study-planner-view.js?release=20261220-aeris-joint-79-82",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261220-aeris-joint-79-82",
  "/share-entry.js?release=20261220-aeris-joint-79-82",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261220-aeris-joint-79-82"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261220-aeris-joint-79-82",
  "/js/tools/workflow-automation.js?release=20261220-aeris-joint-79-82",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261220-aeris-joint-79-82",
  "/js/tools/catalog-locales.js?release=20261220-aeris-joint-79-82",
  "/js/core/locale.js?release=20261220-aeris-joint-79-82",
  "/js/core/messages.js?release=20261220-aeris-joint-79-82",
  "/js/core/language-preference.js?release=20261220-aeris-joint-79-82",
  "/js/core/i18n.js?release=20261220-aeris-joint-79-82",
];
const TASK54_SHELL = [
  "/js/account/backup-envelope.js?release=20261220-aeris-joint-79-82",
  "/js/account/security-copy.js?release=20261220-aeris-joint-79-82",
  "/js/account/site-messages.js?release=20261220-aeris-joint-79-82",
  "/js/admin/console.js?release=20261220-aeris-joint-79-82",
  "/js/core/html.js?release=20261220-aeris-joint-79-82",
  "/js/core/messages/features.js?release=20261220-aeris-joint-79-82",
  "/js/core/messages/operations.js?release=20261220-aeris-joint-79-82",
  "/js/core/messages/services.js?release=20261220-aeris-joint-79-82",
  "/js/core/messages/workspace.js?release=20261220-aeris-joint-79-82",
  "/js/core/offline-recovery.js?release=20261220-aeris-joint-79-82",
  "/js/core/product-updates.js?release=20261220-aeris-joint-79-82",
  "/js/core/public-trial.js?release=20261220-aeris-joint-79-82",
  "/js/finance/ledger-model.js?release=20261220-aeris-joint-79-82",
  "/js/language/practice.js?release=20261220-aeris-joint-79-82",
  "/js/language/review.js?release=20261220-aeris-joint-79-82",
  "/js/language/session-storage.js?release=20261220-aeris-joint-79-82",
  "/js/language/study-dashboard.js?release=20261220-aeris-joint-79-82",
  "/js/language/sync-controller.js?release=20261220-aeris-joint-79-82",
  "/js/membership/checkout.js?release=20261220-aeris-joint-79-82",
  "/js/tools/file-image-view.js?release=20261220-aeris-joint-79-82",
  "/js/tools/random-view.js?release=20261220-aeris-joint-79-82",
  "/js/tools/text-view.js?release=20261220-aeris-joint-79-82",
  "/js/tools/workflow-edges.js?release=20261220-aeris-joint-79-82",
  "/js/tools/workflow-io.js?release=20261220-aeris-joint-79-82",
  "/js/tools/workflow-runner.js?release=20261220-aeris-joint-79-82",
  "/js/transfer/queue.js?release=20261220-aeris-joint-79-82",
];
const TASK57_SHELL = [
  "/js/core/entry-guard.js?release=20261220-aeris-joint-79-82",
  "/assets/knowledge.css?release=20261220-aeris-joint-79-82",
  "/assets/curriculum.css?release=20261220-aeris-joint-79-82",
  "/assets/profile.css?release=20261220-aeris-joint-79-82",
];
const TASK59_SHELL = ["/js/core/status-capsule.js?release=20261220-aeris-joint-79-82"];
const TASK77_SHELL = [
  "/js/core/progress-poster.js?release=20261220-aeris-joint-79-82",
  "/js/membership/invites.js?release=20261220-aeris-joint-79-82",
];
const LEARNING_SHELL = [
  "/js/language/listening.js?release=20261220-aeris-joint-79-82",
  "/js/core/zip.js?release=20261220-aeris-joint-79-82",
  "/js/language/diagnosis.js?release=20261220-aeris-joint-79-82",
  "/js/language/diagnosis-files.js?release=20261220-aeris-joint-79-82",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL, ...TASK54_SHELL, ...TASK57_SHELL, ...TASK59_SHELL, ...TASK77_SHELL, ...LEARNING_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "e66445d23fa7bb2052ef3c548eaa7c32429aeb8e52f32b9339c50880b925dd7c",
  "/index.html": "e66445d23fa7bb2052ef3c548eaa7c32429aeb8e52f32b9339c50880b925dd7c",
  "/styles.css?release=20261220-aeris-joint-79-82": "01a51bd66b3092cd17066115b6eb84155270d0086d6a391fbff9aa6618c81c00",
  "/product-ui.css?release=20261220-aeris-joint-79-82": "841326a40373ed3f1165b40bc85f342cdf0ef386193077a71c97fd25fe220fb7",
  "/design-system.css?release=20261220-aeris-joint-79-82": "c307b853f72a951907d1cad1110d6128bc4376752f524f5a67a927ed7d103ee9",
  "/public-experience.css?release=20261220-aeris-joint-79-82": "b4aa864de06416fa27b1eedb770012a758d7421acea75a4f41233a79e0b072f9",
  "/workspace-experience.css?release=20261220-aeris-joint-79-82": "10b6b835875f265a4381701fb5016a4c42adee63233230e15bd90693d560d4e2",
  "/spatial-experience.css?release=20261220-aeris-joint-79-82": "90d409e71b0608a6c299a4c1bd639c707ab27afcf0b61ad32950a28ef9552199",
  "/changelog.js?release=20261220-aeris-joint-79-82": "519cfdb043b729ed3e817bf8ff44005a60125e3ef5e7b435d44a357b086f582c",
  "/learning-sync.js?release=20261220-aeris-joint-79-82": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261220-aeris-joint-79-82": "1685d42ae2759f5867466a70d3f5e15417c004a9b5ff37514469a5143e94ae35",
  "/js/core/api.js?release=20261220-aeris-joint-79-82": "e6a70293ba1d5e5bac7e93273fd3f8ad1bd3434995406d9034c71b913b85ec96",
  "/js/core/changelog.js?release=20261220-aeris-joint-79-82": "bedf210d33e6bfba318023e705c6d780544506bdf9156211ba447d14e3ea7b42",
  "/js/core/capabilities.js?release=20261220-aeris-joint-79-82": "5ef381e5a4403b55c4fea328749f2fb731af1df38dbd20b8e6c512d358d96ea8",
  "/js/core/config.js?release=20261220-aeris-joint-79-82": "222635b6357b15d0860e3f3e02c8cc0ae5a7087e49db41a67699550fe5a8dbb3",
  "/js/core/router.js?release=20261220-aeris-joint-79-82": "706e76374c3253686669233aba056caf3052bd44a37f0250e67ae87e3f968bbb",
  "/js/core/session.js?release=20261220-aeris-joint-79-82": "21e8457bc41849f0ee580c0973983f5579fc3cf16b51dcab7044f6d100f0b42d",
  "/js/core/storage.js?release=20261220-aeris-joint-79-82": "47eb6812e168cda2061c545ef5d04c5611695191ddf54e43024d66d9a01e7366",
  "/js/core/ui.js?release=20261220-aeris-joint-79-82": "9f5a1ed988036800a131d91b6bf4edf857f71569706b3e23606540701005e4d4",
  "/js/core/design-system.js?release=20261220-aeris-joint-79-82": "a3fbc6a2e1f0fdf50408bc356872737dceb4ceb68796ac05a1bcffed921a530c",
  "/js/core/public-ui-policy.js?release=20261220-aeris-joint-79-82": "d02df5aafcfb46b711b6c1f3f4a15a98d9b4ea3bb388cc423b60c14d167e69cd",
  "/js/core/download.js?release=20261220-aeris-joint-79-82": "887f91537dc45075b88f682782b481b94340149a0da4d4b446818b84bd69548a",
  "/js/core/perf.js?release=20261220-aeris-joint-79-82": "751c12f32d826bf276610de74b701bc7fd5c51e3bf8cac8f28aa12437dcf43af",
  "/js/core/motion.js?release=20261220-aeris-joint-79-82": "373c8a588edf06b1a9807ce01ef2c8bb2933d8efa5bcd004c673477de91a3a1a",
  "/js/core/keyed-list.js?release=20261220-aeris-joint-79-82": "35c13836c6d6c65a25cb713a8c46157b430a68531af81767fbec8769bac44ac5",
  "/js/core/public-experience.js?release=20261220-aeris-joint-79-82": "45adcec012bedee4341d0aba99ca4caa821f6fef18917dac108f59f0dcc48ed3",
  "/js/finance/app.js?release=20261220-aeris-joint-79-82": "0815a615ab8c13926ab98c71f14e3a27d3d9eee46a00145f53780155ec9ae149",
  "/js/finance/candidates.js?release=20261220-aeris-joint-79-82": "0c6edfa6083a953154502f120ed75e42d776ff8296707528ae771c4c41580127",
  "/js/finance/disclosure.js?release=20261220-aeris-joint-79-82": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261220-aeris-joint-79-82": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261220-aeris-joint-79-82": "f5b482921dda30e68bcb3ea80b267c8ad6be63c721e5bae734306eed1493abd2",
  "/js/transfer/updates.js?release=20261220-aeris-joint-79-82": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261220-aeris-joint-79-82": "d26d1be8470f0233721beca64ce274d54965e185be2ed0fc1dbc874ce80ff55e",
  "/js/language/history.js?release=20261220-aeris-joint-79-82": "1fd4c2893d974160261431266a79ca3dd0321dbd26af54667fa61613bccb9f91",
  "/js/language/pdf.js?release=20261220-aeris-joint-79-82": "56447d5dbb3811cac13f0e5c552cade19cddda9670e285dd4da8c56114d21d74",
  "/js/language/mastery.js?release=20261220-aeris-joint-79-82": "3cbb84f6a406414d47245d682482a6de4e7a9f4db8c79c8626cf3be85f217bd5",
  "/js/language/mastery-state.js?release=20261220-aeris-joint-79-82": "94f272baa6546a8a5ac6f1a517073387ae08dc01e1f92f06e852da15dc6fe0b1",
  "/js/language/mastery-journal.js?release=20261220-aeris-joint-79-82": "adfe2ef56bccaeb1c3256fc9902d32a3564a82a47726ba3f33ba443033815b86",
  "/js/language/quiz.js?release=20261220-aeris-joint-79-82": "ccf994d63caab129e11f77149ccd4355ab493dde648ddcb1efd686ded5e9eb2c",
  "/js/language/speech.js?release=20261220-aeris-joint-79-82": "14ebc955b802202cb12dfc1ba3730336fb2854b58924471a982b6f0418a78760",
  "/js/language/speech-rate.js?release=20261220-aeris-joint-79-82": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261220-aeris-joint-79-82": "3b64e3bb9c77c6c74b642defa0db793babffbcff5ce6e16dbbd34233929c2d8c",
  "/js/language/wrong-book.js?release=20261220-aeris-joint-79-82": "457298bfd33ba85416e23ea3cc9a88b194d9be964e1081eb069b908ceacc6662",
  "/js/membership/account.js?release=20261220-aeris-joint-79-82": "99ecc393a50c72d586d83c2da36fa433f0afcd9c235b45e0eb877d48bfb9b807",
  "/js/membership/plans.js?release=20261220-aeris-joint-79-82": "4392e3a0d9e2f1add7f53c8e04ea4b6de751828ff911a7725aa3edd9113ec6a8",
  "/js/membership/recharge.js?release=20261220-aeris-joint-79-82": "657b0d239ca01af8ae3e45e5c7a9da062c9ea5d2e0abbc038efd0e8e9a0c6a24",
  "/js/admin/formatters.js?release=20261220-aeris-joint-79-82": "9bd23cf83a35758ff1e05f3fe93b77d3762cb8843e6cdf95d1967535d0672d76",
  "/tools.js?release=20261220-aeris-joint-79-82": "186271e07e3c40dbb7db52071f0d9d10a38eaee3f8f26c392d458d03ea765012",
  "/js/tools/catalog.js?release=20261220-aeris-joint-79-82": "f4f2c086497716c1bd52a152f7a2effcde31d8ff0edab6dceeb6aabbbf1522c5",
  "/js/tools/file.js?release=20261220-aeris-joint-79-82": "5fec762e2434a08039fc42c2c563a34f458c8fffdefbda78973952c346d4fada",
  "/js/tools/image.js?release=20261220-aeris-joint-79-82": "ea7464e04105f264fb1aa36e56acb2731ec049695769e4362dea78854b259976",
  "/js/tools/random.js?release=20261220-aeris-joint-79-82": "1112e8094050651efb090944bd9ba0b11fbe3830a52751072849fa5a62c84eb6",
  "/js/tools/runner.js?release=20261220-aeris-joint-79-82": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261220-aeris-joint-79-82": "f31741694d15d6f168067700a4b3757ba7b603f56ad62869df54194a9b0987a8",
  "/js/tools/text.js?release=20261220-aeris-joint-79-82": "160d2d82da1f0bb4d0274e095de333fba3cc6622c9ad5eb9d3a84b585581e0a6",
  "/workflows.js?release=20261220-aeris-joint-79-82": "152fc32d5a7fe9a3764f25632425a6e08347e0d9c1a00e107fc7fc999def4004",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261220-aeris-joint-79-82": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261220-aeris-joint-79-82": "ce9fe8bb86ea107f891be477ea08fd60bcd79db7250a0e5b043b9da110d1ad8a",
  "/js/core/feature-console.js?release=20261220-aeris-joint-79-82": "658e6dbafb308aafb0b4885282c3c42d8dedf29aa9e9f1ce1b3f60ac0738e32e",
  "/js/core/startup.js?release=20261220-aeris-joint-79-82": "98e0c9cf34c8ad96d5fbd31f3e85271926a5d0f8270289d352e9d1f8da8e4aa8",
  "/js/core/home-widget-layout.js?release=20261220-aeris-joint-79-82": "8ee2319bf34c6cca66575acd33bf051675c7a7ee704e162261e6a97af88051e9",
  "/js/core/home-widgets.js?release=20261220-aeris-joint-79-82": "08d01f657618de8c7bd0fd8f43bc76f19e6c84583ba9caf95b974a103f8be93b",
  "/js/core/home-widget-data.js?release=20261220-aeris-joint-79-82": "1958c5ca8e565c66ac8218c5b67e6a80efee708bd2bd25d9ad41b4853ab0dbc2",
  "/js/transfer/upload-part.js?release=20261220-aeris-joint-79-82": "f735b49852c99f7b6e2fb73e5ade2a1caa6d1d9bcf5ae994e16dea73e743c4bb",
  "/js/core/lazy-controller.js?release=20261220-aeris-joint-79-82": "05e1e819793b8230383baf3e10cc21ea3a777f94845389f411500fbfdf1695fd",
  "/js/core/parked-rows.js?release=20261220-aeris-joint-79-82": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261220-aeris-joint-79-82": "498b1806c40f44d46e4aea7c230d797d28293034051588cee836e688d4426cb9",
  "/js/finance/format.js?release=20261220-aeris-joint-79-82": "d97758b90a8df87bb8cebf379ed66de86f77fa6b8202d3fbbfa8d1883c8f7f1c",
  "/js/tools/digest-worker.js?release=20261220-aeris-joint-79-82": "a72131d5d882956352ccddad312bd74c524e26ffa6dbf7409de98a61331ae14e",
  "/js/language/wrong-review.js?release=20261220-aeris-joint-79-82": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261220-aeris-joint-79-82": "4a5bca7dc32846683eccf18be6f1fd1d39cd0cba604b847aaeaf068133ae279a",
  "/js/finance/money.js?release=20261220-aeris-joint-79-82": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261220-aeris-joint-79-82": "48e0f9dcbd89e291564778abfd97ba4f97f8d9890492c93ec5ef58f97393c0f9",
  "/js/account/policy-page.js?release=20261220-aeris-joint-79-82": "821dbad6f2a7e273e06dd19ba8793b5c0c6a55bbc63ca3a0de4ccef4740fce97",
  "/js/account/policy-version.js?release=20261220-aeris-joint-79-82": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261220-aeris-joint-79-82": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261220-aeris-joint-79-82": "5d8b1952456323892d9dcfaeceaba52e4994e57d95f6405e159e27b2e2f09e6a",
  "/js/core/home-preferences.js?release=20261220-aeris-joint-79-82": "38c1509c403b0a0eca5168cece4c640c0ab6f7faa8b047f5eed927987973d39c",
  "/js/tools/room-store.js?release=20261220-aeris-joint-79-82": "454c8f46711202dd9a1315d695db9969387ee092aab0557aab660a77d210d085",
  "/js/tools/room-client.js?release=20261220-aeris-joint-79-82": "1513485adbde1bef395c9759cc858da66080c7df398d999d18510abe01f617fa",
  "/js/tools/room-crypto.js?release=20261220-aeris-joint-79-82": "f40bc8d55cc65519aebc6a24856361db9cec11f8a51384ff3d40ae3da741cdaf",
  "/js/tools/room-media.js?release=20261220-aeris-joint-79-82": "e67a92721acbe0e7959573893e8192500d2a706a0dbc6fc4339d02f4992ac4c2",
  "/js/tools/openpgp-6.3.3.js?release=20261220-aeris-joint-79-82": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261220-aeris-joint-79-82": "b4ba7fb858245487408fc61829584054fd884f4f1018f2047dd401436f7b61d5",
  "/js/language/study-plan.js?release=20261220-aeris-joint-79-82": "10c4986267991780ba547085583a5d7507aff9edfba89dc25fb7006bc0ee1296",
  "/js/language/study-planner-view.js?release=20261220-aeris-joint-79-82": "9a6d22b873e76a5eddcc3f1bcb55bf5a2b65dbdc076f5c42e43e8658db053269",
  "/js/tools/share-viewer.js?release=20261220-aeris-joint-79-82": "eaf35b25309544a13745152ef0455ae07e41e71f179395f32e205c21a8e40f68",
  "/share-entry.js?release=20261220-aeris-joint-79-82": "e17260c4c0f166feef0fa860ffb9c74112cf85a2fe7b1ad817d23a7d261110e6",
  "/js/language/pk.js?release=20261220-aeris-joint-79-82": "03fc62dce5f6b75d48bc13ef1e8cbdda5d0eca56f68666c0a852ca26036bd6d5",
  "/js/tools/workflow-rule.js?release=20261220-aeris-joint-79-82": "2ae6d1a6eef5364c64e43047655af91f3e70a574960d1e0b3eced7ec0dd3c07a",
  "/js/tools/workflow-automation.js?release=20261220-aeris-joint-79-82": "418afaae386f23f4c16aa564553efaf41b5e00e4c9435b15afc4b06b87ae26c1",
  "/js/account/event-copy.js?release=20261220-aeris-joint-79-82": "110fa47ab2f5f027361fbbf639dbe5f72a30f56ba620b5c6f104dd43f63f7397",
  "/js/tools/catalog-locales.js?release=20261220-aeris-joint-79-82": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261220-aeris-joint-79-82": "74afae07cbbfd4232739d5536e2963fdce4c0a7c2e161e598b40498deb6f9212",
  "/js/core/messages.js?release=20261220-aeris-joint-79-82": "206cf976bc845fd3a3257ca75882b66f601920c27a6988e0b9c2beb405f3e509",
  "/js/core/language-preference.js?release=20261220-aeris-joint-79-82": "91534b7e329173f94345846495fdad1ecb98048caed284bbd63cb8b3382d22eb",
  "/js/core/i18n.js?release=20261220-aeris-joint-79-82": "cd4d35129779c84953f66b332121104eacb0f9faafb2313637cb22a7a1f48419",
  "/js/account/backup-envelope.js?release=20261220-aeris-joint-79-82": "bb82d606ca27e8a4e8f0f38a023b4905f826c8a6988ad3be2bb940dd7b24c0e8",
  "/js/account/security-copy.js?release=20261220-aeris-joint-79-82": "6ad85458d22f21420e2084fd3831b48e0c439fa342b17085ec05de581388f0b6",
  "/js/account/site-messages.js?release=20261220-aeris-joint-79-82": "9fa5e6efe6cfb6db4c4f2606943a12a9a584b96f5e6d89871a9b8bad6f17e613",
  "/js/admin/console.js?release=20261220-aeris-joint-79-82": "cc34b094c60c0ade978037a039a308f2a88cc24c1f72d2508123aebfa150e130",
  "/js/core/html.js?release=20261220-aeris-joint-79-82": "2e58d0cc769cae7239a37731fe7bae080503b4fb7df170d97cf2704f46c60944",
  "/js/core/messages/features.js?release=20261220-aeris-joint-79-82": "41cfa62777374815b9f133528bf7e628bed75d95fbff94715e9329f62215c672",
  "/js/core/messages/operations.js?release=20261220-aeris-joint-79-82": "a3054b07659d8f9d5aa1c01fb946de8d3657812a199f227543db3c796ea49abf",
  "/js/core/messages/services.js?release=20261220-aeris-joint-79-82": "cc5bafe26f60e5f27697ca472f9926cd273ee1447f410025927b852e9b81606e",
  "/js/core/messages/workspace.js?release=20261220-aeris-joint-79-82": "f91c770e6d0494e2dc416deb893099d68247fe33c9669978ce7613fa88e8f490",
  "/js/core/offline-recovery.js?release=20261220-aeris-joint-79-82": "28a5f7882b3a838e23ad4f2504566cc096103c382c2980fbfc7ab9157895d999",
  "/js/core/product-updates.js?release=20261220-aeris-joint-79-82": "60fb69647fb72527d92d4990fee98aaa2c8204e604000f2869d5b30fffa22d0a",
  "/js/core/public-trial.js?release=20261220-aeris-joint-79-82": "6f70d3ae90e111ac738a5ae18aed8291990b0300ece0d3b59bd35bfd2b2243fa",
  "/js/finance/ledger-model.js?release=20261220-aeris-joint-79-82": "0cf236107eb197619196ba3fd2d3403147ba301a7ca36cbaae694a8c294f3af3",
  "/js/language/practice.js?release=20261220-aeris-joint-79-82": "439106a22691c9c5312d7a1f6ca271e87fd752cd6b18415ad40844cf35e15258",
  "/js/language/review.js?release=20261220-aeris-joint-79-82": "8b1b06011517524880d083e9a11bc78e8cda12284287bfc398ccb23b86e82ca7",
  "/js/language/session-storage.js?release=20261220-aeris-joint-79-82": "c9f8829d98a95ee729c7a71290b81dac0f07e725a52013c5937ce47686f54050",
  "/js/language/study-dashboard.js?release=20261220-aeris-joint-79-82": "5294a979281117302233ba056d08ae7502ac975f8133238ef020ffe3062f0d49",
  "/js/language/sync-controller.js?release=20261220-aeris-joint-79-82": "1e9065f53e9c29ac78592ca3b8584fdde2adca4ffa7165f55013bda5e58ce16d",
  "/js/membership/checkout.js?release=20261220-aeris-joint-79-82": "c0fff4fe6c713c764e8146139303a71797f4f8cc06fb6f5d89dbb2a55fc32a48",
  "/js/tools/file-image-view.js?release=20261220-aeris-joint-79-82": "2155c220bc3da440bc74f3da822605fffd1880815edccea0dfc67236929c7d17",
  "/js/tools/random-view.js?release=20261220-aeris-joint-79-82": "52d675b61fdf3f100993b8937da0f33497a94bbb64166c52e4ad297305f94a64",
  "/js/tools/text-view.js?release=20261220-aeris-joint-79-82": "7a2e6ca0a25a2a35c8a351b56bb02ba56d0fbeb63bc92dd0d2506f0ab5f53a7c",
  "/js/tools/workflow-edges.js?release=20261220-aeris-joint-79-82": "73ce3410cb61fb2ddc09f252eff3d346c798ecdf8279d1c83cc2df5c4e91b748",
  "/js/tools/workflow-io.js?release=20261220-aeris-joint-79-82": "811188f24f3f38f4d2b4eecb0f23a1cc503e9ad58ff6b78ad2a94ce3f12d0d3c",
  "/js/tools/workflow-runner.js?release=20261220-aeris-joint-79-82": "abe42a6a0b12d872a8568c5904db86f7981b109bbba13f655665d37ed594aa45",
  "/js/transfer/queue.js?release=20261220-aeris-joint-79-82": "806ad0e094c879242b7b4be97f598c39d5021e516e8b2b9712c8f5e8da96c5ca",
  "/js/core/entry-guard.js?release=20261220-aeris-joint-79-82": "c7b18569fbbbd0ef79ce1fc90671ff36eadc0c82daf6a8c24b6c78935a26fc17",
  "/assets/knowledge.css?release=20261220-aeris-joint-79-82": "2abcd413f177249283482c25e58212c72af42e0067aa2d5158750e6bf3907c94",
  "/assets/curriculum.css?release=20261220-aeris-joint-79-82": "e6bcab389fbaaf72e23a2ecbe04f3a0ea96aa6369e3d0c719e43eae4184c98c4",
  "/assets/profile.css?release=20261220-aeris-joint-79-82": "f4bebfe67e52cf5349686320dc52e9bc053791abed9105b677cb08974605c32f",
  "/js/core/status-capsule.js?release=20261220-aeris-joint-79-82": "0d9cd809077387ddb286fcff92453206aef392460f7867dbe8ff5d6c3c8882d0",
  "/js/core/progress-poster.js?release=20261220-aeris-joint-79-82": "856687fa83709e6bf6248bf58e45d468b292bd825b2454314882ff25969be136",
  "/js/membership/invites.js?release=20261220-aeris-joint-79-82": "3f003ac82b9b4500c4064cede1154d977670ca7d98ffb2cd22e2a0f41fd9d490",
  "/js/language/listening.js?release=20261220-aeris-joint-79-82": "7c1027251b7cc40006b58fa62b059e06551a9a7799ed51e69ea79188ac92261f",
  "/js/core/zip.js?release=20261220-aeris-joint-79-82": "db6ec62f356d82494e1fc76786b8ec900970862440a5d9c06d1598cb8408ba43",
  "/js/language/diagnosis.js?release=20261220-aeris-joint-79-82": "19721520de5156d77f58383ca56594b5243642462eb4db4da797946a1e9b2995",
  "/js/language/diagnosis-files.js?release=20261220-aeris-joint-79-82": "addab24ffcf9626ed6d33b0acfbcbfbe18a893c2fad9a92e754d52a5dff4c59b"
});
const PUBLICATION_HASH = "172e8f8e0c5594580dac601d546f996ea33a5ffdcc6fe54705cac37d81e8b7d2";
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
