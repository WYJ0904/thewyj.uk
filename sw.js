const CACHE = "wyj-shell-20261219-aeris-task62-fluid-navigation-es-modules";
const RELEASE = "20261219-aeris-task62-fluid-navigation";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261219-aeris-task62-fluid-navigation",
  "/product-ui.css?release=20261219-aeris-task62-fluid-navigation",
  "/design-system.css?release=20261219-aeris-task62-fluid-navigation",
  "/public-experience.css?release=20261219-aeris-task62-fluid-navigation",
  "/workspace-experience.css?release=20261219-aeris-task62-fluid-navigation",
  "/spatial-experience.css?release=20261219-aeris-task62-fluid-navigation",
  "/changelog.js?release=20261219-aeris-task62-fluid-navigation",
  "/learning-sync.js?release=20261219-aeris-task62-fluid-navigation",
  "/app.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/core/api.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/core/changelog.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/core/capabilities.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/core/config.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/core/router.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/core/session.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/core/storage.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/core/ui.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/core/design-system.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/core/download.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/core/perf.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/core/motion.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/core/keyed-list.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/core/public-experience.js?release=20261219-aeris-task62-fluid-navigation",
  "/favicon.ico?release=20261219-aeris-task62-fluid-navigation",
  "/assets/brand/favicon-32.png?release=20261219-aeris-task62-fluid-navigation",
  "/assets/brand/apple-touch-icon.png?release=20261219-aeris-task62-fluid-navigation",
  "/assets/brand/aeris-maskable-512.png?release=20261219-aeris-task62-fluid-navigation",
  "/assets/brand/aeris-lockup.png?release=20261219-aeris-task62-fluid-navigation",
  "/icon-192.png?release=20261219-aeris-task62-fluid-navigation",
  "/icon-512.png?release=20261219-aeris-task62-fluid-navigation",
  "/js/finance/app.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/finance/candidates.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/finance/disclosure.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/transfer/app.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/transfer/updates.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/language/achievements.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/language/history.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/language/pdf.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/language/mastery.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/language/mastery-state.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/language/mastery-journal.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/language/quiz.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/language/speech.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/language/speech-rate.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/language/sync-adapter.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/language/wrong-book.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/membership/account.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/membership/plans.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/membership/recharge.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/admin/formatters.js?release=20261219-aeris-task62-fluid-navigation",
  "/tools.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/tools/catalog.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/tools/file.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/tools/image.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/tools/random.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/tools/runner.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/tools/temporary.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/tools/text.js?release=20261219-aeris-task62-fluid-navigation",
  "/workflows.js?release=20261219-aeris-task62-fluid-navigation",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261219-aeris-task62-fluid-navigation",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261219-aeris-task62-fluid-navigation", "/js/core/feature-console.js?release=20261219-aeris-task62-fluid-navigation");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261219-aeris-task62-fluid-navigation");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261219-aeris-task62-fluid-navigation");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261219-aeris-task62-fluid-navigation", "/js/core/home-widget-data.js?release=20261219-aeris-task62-fluid-navigation");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261219-aeris-task62-fluid-navigation");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261219-aeris-task62-fluid-navigation", "/js/core/parked-rows.js?release=20261219-aeris-task62-fluid-navigation", "/js/core/dashboard.js?release=20261219-aeris-task62-fluid-navigation", "/js/finance/format.js?release=20261219-aeris-task62-fluid-navigation", "/js/tools/digest-worker.js?release=20261219-aeris-task62-fluid-navigation");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task62-fluid-navigation",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261219-aeris-task62-fluid-navigation"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261219-aeris-task62-fluid-navigation", "/js/account/policy-page.js?release=20261219-aeris-task62-fluid-navigation", "/js/account/policy-version.js?release=20261219-aeris-task62-fluid-navigation", "/js/account/password-policy.js?release=20261219-aeris-task62-fluid-navigation", "/js/account/password-fields.js?release=20261219-aeris-task62-fluid-navigation"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261219-aeris-task62-fluid-navigation", "/js/core/home-floating.js?release=20261219-aeris-task62-fluid-navigation"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/tools/room-client.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/tools/room-crypto.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/tools/room-media.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/tools/room.js?release=20261219-aeris-task62-fluid-navigation",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/language/study-planner-view.js?release=20261219-aeris-task62-fluid-navigation",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261219-aeris-task62-fluid-navigation",
  "/share-entry.js?release=20261219-aeris-task62-fluid-navigation",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261219-aeris-task62-fluid-navigation"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task62-fluid-navigation",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/core/locale.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/core/messages.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/core/language-preference.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/core/i18n.js?release=20261219-aeris-task62-fluid-navigation",
];
const TASK54_SHELL = [
  "/js/account/backup-envelope.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/account/security-copy.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/account/site-messages.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/admin/console.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/core/html.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/core/messages/features.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/core/messages/operations.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/core/messages/services.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/core/messages/workspace.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/core/offline-recovery.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/core/product-updates.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/core/public-trial.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/finance/ledger-model.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/language/practice.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/language/review.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/language/session-storage.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/language/study-dashboard.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/language/sync-controller.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/membership/checkout.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/tools/file-image-view.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/tools/random-view.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/tools/text-view.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/tools/workflow-edges.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/tools/workflow-io.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/tools/workflow-runner.js?release=20261219-aeris-task62-fluid-navigation",
  "/js/transfer/queue.js?release=20261219-aeris-task62-fluid-navigation",
];
const TASK57_SHELL = [
  "/js/core/entry-guard.js?release=20261219-aeris-task62-fluid-navigation",
  "/assets/knowledge.css?release=20261219-aeris-task62-fluid-navigation",
  "/assets/curriculum.css?release=20261219-aeris-task62-fluid-navigation",
  "/assets/profile.css?release=20261219-aeris-task62-fluid-navigation",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL, ...TASK54_SHELL, ...TASK57_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "5394b413fa604dcb6791d36bc56f453dedd1168a63591bde36fdbbc3977e2a97",
  "/index.html": "5394b413fa604dcb6791d36bc56f453dedd1168a63591bde36fdbbc3977e2a97",
  "/styles.css?release=20261219-aeris-task62-fluid-navigation": "cb4dad7abefb9fbf6af98fd4777b810d191c4bb34cea4fda0b5e8378838e217e",
  "/product-ui.css?release=20261219-aeris-task62-fluid-navigation": "f0f79ff3c9d7bbb92d9bc6fc81969f1080e4a73b5c9e9ec4dd87bf0eec45b18e",
  "/design-system.css?release=20261219-aeris-task62-fluid-navigation": "63a09682a82a661b11d63ac6ee2c9df08eee2fc1d3ecff41d195fbd7d3255ef8",
  "/public-experience.css?release=20261219-aeris-task62-fluid-navigation": "2535d483b0be92884dd4b8f590d5a6f3edc0b2796da24337b123c64be595b77c",
  "/workspace-experience.css?release=20261219-aeris-task62-fluid-navigation": "d4b8991857ec03941b2939934891f00ae5127541e29fd6e45553f3006e043f71",
  "/spatial-experience.css?release=20261219-aeris-task62-fluid-navigation": "2cac32b1f444a83abd91f19807cdf33ac2a08c1909bc7a27ae9cacb671d831e6",
  "/changelog.js?release=20261219-aeris-task62-fluid-navigation": "e998d5b76eb8607b80846a7cd7675179d25cf58798a08766818c4b7aa8f6a1bf",
  "/learning-sync.js?release=20261219-aeris-task62-fluid-navigation": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261219-aeris-task62-fluid-navigation": "49859b328efb4f4fa382430d406c72b4d2a3ba098096a0bbb1c06d5fcc1fb3f7",
  "/js/core/api.js?release=20261219-aeris-task62-fluid-navigation": "7059f3a7388ae50bb16d54ff3cbae962ca910d0a31b794956a32622cf6b8066e",
  "/js/core/changelog.js?release=20261219-aeris-task62-fluid-navigation": "be2684b70d1c8a39f3f1048cf70f4794a949fa488b97d40b7e53da64e87d7505",
  "/js/core/capabilities.js?release=20261219-aeris-task62-fluid-navigation": "69d6c1b5b8e1add85bffd984ee4639554c04740f94ead42d7d9752435d7f437d",
  "/js/core/config.js?release=20261219-aeris-task62-fluid-navigation": "a622dcd3e59dcc8c19e6450df3d5396852112cf822c94644f4726fad5ac61c53",
  "/js/core/router.js?release=20261219-aeris-task62-fluid-navigation": "706e76374c3253686669233aba056caf3052bd44a37f0250e67ae87e3f968bbb",
  "/js/core/session.js?release=20261219-aeris-task62-fluid-navigation": "aefdcf26ddbbad6b76ee8cd7a58ec56ca538869b1582e4a1e152478ae3c95353",
  "/js/core/storage.js?release=20261219-aeris-task62-fluid-navigation": "284b2f5e42d9e3d077036d13421e21841b21f792bdcff1b097d09e825ab99ea4",
  "/js/core/ui.js?release=20261219-aeris-task62-fluid-navigation": "6f6804eb51baceef6c6824acc4a7fc23258c2e556c45336c122649c5ee4b08a2",
  "/js/core/design-system.js?release=20261219-aeris-task62-fluid-navigation": "a25889ee8bfd9ecd416bd44e15af6e228bce28449f2c759756c1f1d348e74850",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task62-fluid-navigation": "0e046d45a6dee0bda17ec08705a1ed34b2000196b947dc779acaad16ff56a964",
  "/js/core/download.js?release=20261219-aeris-task62-fluid-navigation": "751cf0c9ca80ac267604ad14a08e5f2ec2cedcb5803c15d307855eb7774524ed",
  "/js/core/perf.js?release=20261219-aeris-task62-fluid-navigation": "affb826c857e22e9203734156a54b155c4d51b8fc5e69893a06426db9c02b569",
  "/js/core/motion.js?release=20261219-aeris-task62-fluid-navigation": "90614388ed819e9aad640da64a8c382a8c5bba5204ced7b87dcea2bb275c31d2",
  "/js/core/keyed-list.js?release=20261219-aeris-task62-fluid-navigation": "caf9d26f796e371c6c807190b5437fb0d4d5334f2bddcddd11bb47eaaa9a0c37",
  "/js/core/public-experience.js?release=20261219-aeris-task62-fluid-navigation": "7c71adf8bce1fd8a368ea10a33f67cc72e225d6f2ef8668cc9ca759050ef3e9c",
  "/js/finance/app.js?release=20261219-aeris-task62-fluid-navigation": "641cec6359d31785bfc4cf9c7a47ad290c15e7a1e8edc123c4c78ab81a5649bd",
  "/js/finance/candidates.js?release=20261219-aeris-task62-fluid-navigation": "a06ef8fd0a1ef8622bde00f220317fbdfeb4786b153fd0717339210485601e7b",
  "/js/finance/disclosure.js?release=20261219-aeris-task62-fluid-navigation": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task62-fluid-navigation": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261219-aeris-task62-fluid-navigation": "87ec6a888c6eff3991fd7ede16f83cb7c94387feeeb1342176ae3f91f5174418",
  "/js/transfer/updates.js?release=20261219-aeris-task62-fluid-navigation": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261219-aeris-task62-fluid-navigation": "67d517d65edcd47b3069b2369fa526e26fd3b3d786746b895cefaadc2c9ea7ec",
  "/js/language/history.js?release=20261219-aeris-task62-fluid-navigation": "447084638464e4d243d65ea74ae8dcc7f0ed4d2bee9be59a7a37f11c8fe76c72",
  "/js/language/pdf.js?release=20261219-aeris-task62-fluid-navigation": "0197ccb307e921269fbf96d9c0558aa440081112b123b8c55dd4384d010b00a5",
  "/js/language/mastery.js?release=20261219-aeris-task62-fluid-navigation": "5a14eb4eeb30f2149a6ecd901dbdaabee478ed96e9c44bee3238caf9efded7d7",
  "/js/language/mastery-state.js?release=20261219-aeris-task62-fluid-navigation": "0cd4fa1aa20f9d98b03e0c4b84619f147280202722866f29160fb4eab17ea89f",
  "/js/language/mastery-journal.js?release=20261219-aeris-task62-fluid-navigation": "e0d628880d364dc8ce1781adf23de4752fa204a58836c9238a1a217fa69f2499",
  "/js/language/quiz.js?release=20261219-aeris-task62-fluid-navigation": "e3a17606d2edcee71b8e86f3e550ed8abea78d7517be54b051587a75efaddcd1",
  "/js/language/speech.js?release=20261219-aeris-task62-fluid-navigation": "4b92bcbabeb29b20a8313e260d68048dc5d82476bca7f04a48387766857ef987",
  "/js/language/speech-rate.js?release=20261219-aeris-task62-fluid-navigation": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261219-aeris-task62-fluid-navigation": "5bedd8087537edabdc25c8989d5e27fc6c815f7dd11b6c98464bae176642c104",
  "/js/language/wrong-book.js?release=20261219-aeris-task62-fluid-navigation": "08de0b8a2fb687c19e5ddadb35369e3d69e93ee2931ea6e38f6134ed44c4ec1e",
  "/js/membership/account.js?release=20261219-aeris-task62-fluid-navigation": "d54377aee41111475ece2913f9064d98a78361da3c5867b67ccc11b2372f195d",
  "/js/membership/plans.js?release=20261219-aeris-task62-fluid-navigation": "cd1452e0e83b29cf7c79557ff1b721e80b3cd3352e3865eb8d16d49ea4810935",
  "/js/membership/recharge.js?release=20261219-aeris-task62-fluid-navigation": "beb957b1c6127a54466194e3c9ff85373a48856344a957a81b12a87eaceb533e",
  "/js/admin/formatters.js?release=20261219-aeris-task62-fluid-navigation": "ba04b15baf77b2591f9dc7cfdb366594dcf30fe4255adf5a402221b1763e7aa9",
  "/tools.js?release=20261219-aeris-task62-fluid-navigation": "77e757c746a5a862110edf68dd68861154415d097a5c41eeb0b83cc5bea68982",
  "/js/tools/catalog.js?release=20261219-aeris-task62-fluid-navigation": "36451768bc5930ba77921a876d37ba9436bf701bd695ea38836ba800fb77bee0",
  "/js/tools/file.js?release=20261219-aeris-task62-fluid-navigation": "1c0755c659de470c127f025eadc9ec27c660efd07a82c4413cf800330ca83102",
  "/js/tools/image.js?release=20261219-aeris-task62-fluid-navigation": "ee329026cd4c5606a5ab66c1173180daf35c3d73979e9c0d5a2d26cea01c2ead",
  "/js/tools/random.js?release=20261219-aeris-task62-fluid-navigation": "8e9ac64b988207c6191383f8f1bbe0311fa537ffa27d4a1512593d13ea8d2e56",
  "/js/tools/runner.js?release=20261219-aeris-task62-fluid-navigation": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261219-aeris-task62-fluid-navigation": "968191ac7122981781bb99d8163893d518400c9e53b94735228830c2fc59dfb5",
  "/js/tools/text.js?release=20261219-aeris-task62-fluid-navigation": "aebd06511eff1597dafc6e717b878ae7b086ee5479390549fc028a1cb0b879dc",
  "/workflows.js?release=20261219-aeris-task62-fluid-navigation": "3059b425bca1fdff9de35662f0fc914d50590f2537594a20a5b3ae2e1309c0c9",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261219-aeris-task62-fluid-navigation": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261219-aeris-task62-fluid-navigation": "48cdaf952825eaf30799d6093ee6d81462912fe5813066b833e6dbaff8a70f75",
  "/js/core/feature-console.js?release=20261219-aeris-task62-fluid-navigation": "27e4243090e7f8f7a571527e286099285cfc709a995320822c1514bf6dda9069",
  "/js/core/startup.js?release=20261219-aeris-task62-fluid-navigation": "3ae4ce4ca13ff1392dc466eb15f51d9496dc20fd2bb7823d137ece1cb8f0ea3f",
  "/js/core/home-widget-layout.js?release=20261219-aeris-task62-fluid-navigation": "36a27b4e5fc5030535177472d8029819471a32a396e6c577dd69ae4ff25017ef",
  "/js/core/home-widgets.js?release=20261219-aeris-task62-fluid-navigation": "9509f575797a9880622fca4349658c5a5aa05e9dfbfd439e91ab33c917bd3e95",
  "/js/core/home-widget-data.js?release=20261219-aeris-task62-fluid-navigation": "2003b5a7f384a0ea70cd97ab098faab23d8d551f2879efba9355bf4a9c72186a",
  "/js/transfer/upload-part.js?release=20261219-aeris-task62-fluid-navigation": "d95c74598b66e63afbbee7f1b95d1372bd34abccfcae50673f687fd6763cf713",
  "/js/core/lazy-controller.js?release=20261219-aeris-task62-fluid-navigation": "05e1e819793b8230383baf3e10cc21ea3a777f94845389f411500fbfdf1695fd",
  "/js/core/parked-rows.js?release=20261219-aeris-task62-fluid-navigation": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261219-aeris-task62-fluid-navigation": "303d8920ee8937bf0414091cd0bbcd8a14644182925e8470553d225cae40d7ba",
  "/js/finance/format.js?release=20261219-aeris-task62-fluid-navigation": "caa8bddc0f313b1408c7b9308a339c828beb4190498e4a05bc7278bcdeda58da",
  "/js/tools/digest-worker.js?release=20261219-aeris-task62-fluid-navigation": "6238e0786eb9a03a0d79b41e485f6f70432f5d4639accfed0fb2ac29cc548ad5",
  "/js/language/wrong-review.js?release=20261219-aeris-task62-fluid-navigation": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task62-fluid-navigation": "bdcfada23e4ca01fdadd06f0b99f0aeab95145c2715c09f773e052ff43e3ee49",
  "/js/finance/money.js?release=20261219-aeris-task62-fluid-navigation": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261219-aeris-task62-fluid-navigation": "e2d0fda336613252a10db945a487b3f428afd85e4a1930fcac1c18cc1766aa44",
  "/js/account/policy-page.js?release=20261219-aeris-task62-fluid-navigation": "55ff1e3e63a03ae4dd71c6c0c9fd30a8ed426863a9d29919f5e7c232de6ded3c",
  "/js/account/policy-version.js?release=20261219-aeris-task62-fluid-navigation": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261219-aeris-task62-fluid-navigation": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261219-aeris-task62-fluid-navigation": "296abfa98ae973bd8b42cc305665ec9a1305fd535d6b1873625efd547b3ef334",
  "/js/core/home-preferences.js?release=20261219-aeris-task62-fluid-navigation": "93ab283dbbefee74633e99eab5338c9b215f39c5c1ef19fcdb3ec5934fb63ae8",
  "/js/core/home-floating.js?release=20261219-aeris-task62-fluid-navigation": "789430c6e0e9b0674126b72f52ece11a29cd3fb3a182d2ea437e2496be7028fc",
  "/js/tools/room-store.js?release=20261219-aeris-task62-fluid-navigation": "eb4bff5c36c2a280ad00267843622661cd5ef8eda14b075ba8742ac83db233f8",
  "/js/tools/room-client.js?release=20261219-aeris-task62-fluid-navigation": "46f910778ad9507b5cefb93bdd5295f384c2af7d30f3a903fe14cd02519d3400",
  "/js/tools/room-crypto.js?release=20261219-aeris-task62-fluid-navigation": "99ffda7fd91dcf8f198659bdede47c6f099f7983e9bb6bba6d43ed39f0f8c4d9",
  "/js/tools/room-media.js?release=20261219-aeris-task62-fluid-navigation": "8eba6c965627e4cab57c697983bfc644dea51c864ed5629e96f18d37ef4bd434",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task62-fluid-navigation": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261219-aeris-task62-fluid-navigation": "0da37a77e3bea6f815d1070e022027c758cad12a4d679d5de71a40c774c1c4cc",
  "/js/language/study-plan.js?release=20261219-aeris-task62-fluid-navigation": "eba9cb34fcbf3cf9bae6c8ca067d3c4f74ceba00183f80cc131b9f888a5f1e7c",
  "/js/language/study-planner-view.js?release=20261219-aeris-task62-fluid-navigation": "4da42c8d4aed9831cafe847019fd2770f0780362b2cd629ebdfd0e79f8d515b6",
  "/js/tools/share-viewer.js?release=20261219-aeris-task62-fluid-navigation": "39a44629b48db1532bacd46ed4e78cf1930dd507eb77d12ad3fa6efe7815184f",
  "/share-entry.js?release=20261219-aeris-task62-fluid-navigation": "f07f92c3397b055e83335ff65247042c4b71671ac6c4a828262b879181f7d08b",
  "/js/language/pk.js?release=20261219-aeris-task62-fluid-navigation": "7ec72389e53a4485f9d8d7c9adc89130e3a9125c674b3b172e229fbb6af20bfe",
  "/js/tools/workflow-rule.js?release=20261219-aeris-task62-fluid-navigation": "6e340d9ef8071c1b3cc7f98ee5c46aafe376600f1a093459679a58949e8c4d75",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task62-fluid-navigation": "d719cb82ac8c34bfe55921a054368c9b2defac2d05b49af57aaf35b495f23b06",
  "/js/account/event-copy.js?release=20261219-aeris-task62-fluid-navigation": "559c3d81bcf04a69bfa6f59a5a7b11eaaa567a8cf948e0da66fe2220b3f14c9b",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task62-fluid-navigation": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261219-aeris-task62-fluid-navigation": "04acf6668035557d9071b6392af6f46ee1760d3e2d72aeb72744ffc00c868ab3",
  "/js/core/messages.js?release=20261219-aeris-task62-fluid-navigation": "1937c61d3cd912d169357fcd16a52d7b4673a61e2857b019517544472ab64cbb",
  "/js/core/language-preference.js?release=20261219-aeris-task62-fluid-navigation": "0896e762ac4be21c9b5ca929a5bec0265cf8675b08078b6ee82f9ffeffee4281",
  "/js/core/i18n.js?release=20261219-aeris-task62-fluid-navigation": "a197b9c0d2fbe44060caf3fb96e7c781246cc184e773c3eaa963f4a9dfaf69cd",
  "/js/account/backup-envelope.js?release=20261219-aeris-task62-fluid-navigation": "d303d92d3e0caa8415a03529670be4e347ce9234f972b91592f2dcb598eabdde",
  "/js/account/security-copy.js?release=20261219-aeris-task62-fluid-navigation": "3715a8c72a7b3a5182e1859d3b346d3b941e89a1b9dd4dd7a7a233711391c5f3",
  "/js/account/site-messages.js?release=20261219-aeris-task62-fluid-navigation": "68b3e6b7dc73e20ae5af28d6c9853063d90d1e98d6b15e360e4c723368b1ffa4",
  "/js/admin/console.js?release=20261219-aeris-task62-fluid-navigation": "d479d065b55ea545f01462ba66d553d830e2646c10567e4b831db08a3ae8d41b",
  "/js/core/html.js?release=20261219-aeris-task62-fluid-navigation": "2e58d0cc769cae7239a37731fe7bae080503b4fb7df170d97cf2704f46c60944",
  "/js/core/messages/features.js?release=20261219-aeris-task62-fluid-navigation": "809fbd110a91f55c7fe8be23eb02fca1ed63636b715141202d5f37c89c56d619",
  "/js/core/messages/operations.js?release=20261219-aeris-task62-fluid-navigation": "bc288856ca026909514553476d07c364eed08069662d575aa03b0308426694b6",
  "/js/core/messages/services.js?release=20261219-aeris-task62-fluid-navigation": "5e0fce1b47c9bb2fc13e22113b3dc1708b85e81168cdf51aca1485ad7ff31025",
  "/js/core/messages/workspace.js?release=20261219-aeris-task62-fluid-navigation": "e0f7ae85a9a984f506a5b85eee0c6ed96de0eb3d45f5b281aa2a62697c0da597",
  "/js/core/offline-recovery.js?release=20261219-aeris-task62-fluid-navigation": "0e7958d86389aa49948778c20402e2f1f12acd8fc469cf9293f19e86916667fc",
  "/js/core/product-updates.js?release=20261219-aeris-task62-fluid-navigation": "14359b14c94918e1b7dbbcc8019668efdd8ef03ff0e4d2bba8e2a4ce0b415e49",
  "/js/core/public-trial.js?release=20261219-aeris-task62-fluid-navigation": "ee08b4c01dfc1e37bc336894878f065f0bfb4fd6cd5f95675d5858865fc4c724",
  "/js/finance/ledger-model.js?release=20261219-aeris-task62-fluid-navigation": "83424d88ecd27b5aa697f3abbd8a8e9af29b6d22e1f87ad1c028fcff4c9a4d44",
  "/js/language/practice.js?release=20261219-aeris-task62-fluid-navigation": "f23c8922d7d73c07dee4d495a49521c36733bff3b0ae308382fd07a6f67b6269",
  "/js/language/review.js?release=20261219-aeris-task62-fluid-navigation": "91f570ea02b8db92e4bd6d1f65cd9e3314baf51a3235df3aff35875777f2465f",
  "/js/language/session-storage.js?release=20261219-aeris-task62-fluid-navigation": "575069684a711c3438ff533cad730685b60c25c69347c1063f75b5185ec2ad32",
  "/js/language/study-dashboard.js?release=20261219-aeris-task62-fluid-navigation": "40f6b1432b4a0518553555a6bc9c77ff5be872ea55ce8d9c1576ddb992adffe2",
  "/js/language/sync-controller.js?release=20261219-aeris-task62-fluid-navigation": "20dd983ad5741f1059e47270ad909640fa9b809e46153ec34680de6b712bb05f",
  "/js/membership/checkout.js?release=20261219-aeris-task62-fluid-navigation": "be5b2bac3181912db63de4f9568e2ca2db4c64ab7da498f2bd400efb93bbf911",
  "/js/tools/file-image-view.js?release=20261219-aeris-task62-fluid-navigation": "05aa1263ea72ee5c5a683bf8e82620ed7fb127293ec73e71b1c302b43b6571f9",
  "/js/tools/random-view.js?release=20261219-aeris-task62-fluid-navigation": "9a186d328cbd83cd9fdbf1d0153d73ed7772554c8932416a4ee690d2fb836895",
  "/js/tools/text-view.js?release=20261219-aeris-task62-fluid-navigation": "36a0849ce595e5659311fe9f88aab5a89c550f854edd38c27db196e52fdd45b2",
  "/js/tools/workflow-edges.js?release=20261219-aeris-task62-fluid-navigation": "73ce3410cb61fb2ddc09f252eff3d346c798ecdf8279d1c83cc2df5c4e91b748",
  "/js/tools/workflow-io.js?release=20261219-aeris-task62-fluid-navigation": "811188f24f3f38f4d2b4eecb0f23a1cc503e9ad58ff6b78ad2a94ce3f12d0d3c",
  "/js/tools/workflow-runner.js?release=20261219-aeris-task62-fluid-navigation": "abe42a6a0b12d872a8568c5904db86f7981b109bbba13f655665d37ed594aa45",
  "/js/transfer/queue.js?release=20261219-aeris-task62-fluid-navigation": "806ad0e094c879242b7b4be97f598c39d5021e516e8b2b9712c8f5e8da96c5ca",
  "/js/core/entry-guard.js?release=20261219-aeris-task62-fluid-navigation": "c7b18569fbbbd0ef79ce1fc90671ff36eadc0c82daf6a8c24b6c78935a26fc17",
  "/assets/knowledge.css?release=20261219-aeris-task62-fluid-navigation": "7215540826736af0699450ebde1641a5a97c9c24a6e4b4046afc60bbe7a58ec7",
  "/assets/curriculum.css?release=20261219-aeris-task62-fluid-navigation": "6c1311a82a9d6bcd95eb388d855ed63777b057e18ccfda58d94378a975952285",
  "/assets/profile.css?release=20261219-aeris-task62-fluid-navigation": "832612419e4af339c82b60637f2c9db88fefdd3e36ba762f00c3a951ed122740"
});
const PUBLICATION_HASH = "2cac32dbee10b264bbeb5c87ce80cf4eb57db894eb4b9a648c770cba87ad56b5";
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
