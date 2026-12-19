const CACHE = "wyj-shell-20261219-aeris-commerce-integration-es-modules";
const RELEASE = "20261219-aeris-commerce-integration";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261219-aeris-commerce-integration",
  "/product-ui.css?release=20261219-aeris-commerce-integration",
  "/design-system.css?release=20261219-aeris-commerce-integration",
  "/public-experience.css?release=20261219-aeris-commerce-integration",
  "/workspace-experience.css?release=20261219-aeris-commerce-integration",
  "/spatial-experience.css?release=20261219-aeris-commerce-integration",
  "/changelog.js?release=20261219-aeris-commerce-integration",
  "/learning-sync.js?release=20261219-aeris-commerce-integration",
  "/app.js?release=20261219-aeris-commerce-integration",
  "/js/core/api.js?release=20261219-aeris-commerce-integration",
  "/js/core/changelog.js?release=20261219-aeris-commerce-integration",
  "/js/core/capabilities.js?release=20261219-aeris-commerce-integration",
  "/js/core/config.js?release=20261219-aeris-commerce-integration",
  "/js/core/router.js?release=20261219-aeris-commerce-integration",
  "/js/core/session.js?release=20261219-aeris-commerce-integration",
  "/js/core/storage.js?release=20261219-aeris-commerce-integration",
  "/js/core/ui.js?release=20261219-aeris-commerce-integration",
  "/js/core/design-system.js?release=20261219-aeris-commerce-integration",
  "/js/core/public-ui-policy.js?release=20261219-aeris-commerce-integration",
  "/js/core/download.js?release=20261219-aeris-commerce-integration",
  "/js/core/perf.js?release=20261219-aeris-commerce-integration",
  "/js/core/motion.js?release=20261219-aeris-commerce-integration",
  "/js/core/keyed-list.js?release=20261219-aeris-commerce-integration",
  "/js/core/public-experience.js?release=20261219-aeris-commerce-integration",
  "/favicon.ico?release=20261219-aeris-commerce-integration",
  "/assets/brand/favicon-32.png?release=20261219-aeris-commerce-integration",
  "/assets/brand/apple-touch-icon.png?release=20261219-aeris-commerce-integration",
  "/assets/brand/aeris-maskable-512.png?release=20261219-aeris-commerce-integration",
  "/assets/brand/aeris-lockup.png?release=20261219-aeris-commerce-integration",
  "/icon-192.png?release=20261219-aeris-commerce-integration",
  "/icon-512.png?release=20261219-aeris-commerce-integration",
  "/js/finance/app.js?release=20261219-aeris-commerce-integration",
  "/js/finance/candidates.js?release=20261219-aeris-commerce-integration",
  "/js/finance/disclosure.js?release=20261219-aeris-commerce-integration",
  "/js/finance/notification-ledger.js?release=20261219-aeris-commerce-integration",
  "/js/transfer/app.js?release=20261219-aeris-commerce-integration",
  "/js/transfer/updates.js?release=20261219-aeris-commerce-integration",
  "/js/language/achievements.js?release=20261219-aeris-commerce-integration",
  "/js/language/history.js?release=20261219-aeris-commerce-integration",
  "/js/language/pdf.js?release=20261219-aeris-commerce-integration",
  "/js/language/mastery.js?release=20261219-aeris-commerce-integration",
  "/js/language/mastery-state.js?release=20261219-aeris-commerce-integration",
  "/js/language/mastery-journal.js?release=20261219-aeris-commerce-integration",
  "/js/language/quiz.js?release=20261219-aeris-commerce-integration",
  "/js/language/speech.js?release=20261219-aeris-commerce-integration",
  "/js/language/speech-rate.js?release=20261219-aeris-commerce-integration",
  "/js/language/sync-adapter.js?release=20261219-aeris-commerce-integration",
  "/js/language/wrong-book.js?release=20261219-aeris-commerce-integration",
  "/js/membership/account.js?release=20261219-aeris-commerce-integration",
  "/js/membership/plans.js?release=20261219-aeris-commerce-integration",
  "/js/membership/recharge.js?release=20261219-aeris-commerce-integration",
  "/js/admin/formatters.js?release=20261219-aeris-commerce-integration",
  "/tools.js?release=20261219-aeris-commerce-integration",
  "/js/tools/catalog.js?release=20261219-aeris-commerce-integration",
  "/js/tools/file.js?release=20261219-aeris-commerce-integration",
  "/js/tools/image.js?release=20261219-aeris-commerce-integration",
  "/js/tools/random.js?release=20261219-aeris-commerce-integration",
  "/js/tools/runner.js?release=20261219-aeris-commerce-integration",
  "/js/tools/temporary.js?release=20261219-aeris-commerce-integration",
  "/js/tools/text.js?release=20261219-aeris-commerce-integration",
  "/workflows.js?release=20261219-aeris-commerce-integration",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261219-aeris-commerce-integration",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261219-aeris-commerce-integration", "/js/core/feature-console.js?release=20261219-aeris-commerce-integration");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261219-aeris-commerce-integration");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261219-aeris-commerce-integration");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261219-aeris-commerce-integration", "/js/core/home-widget-data.js?release=20261219-aeris-commerce-integration");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261219-aeris-commerce-integration");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261219-aeris-commerce-integration", "/js/core/parked-rows.js?release=20261219-aeris-commerce-integration", "/js/core/dashboard.js?release=20261219-aeris-commerce-integration", "/js/finance/format.js?release=20261219-aeris-commerce-integration", "/js/tools/digest-worker.js?release=20261219-aeris-commerce-integration");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261219-aeris-commerce-integration",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-commerce-integration",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261219-aeris-commerce-integration"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261219-aeris-commerce-integration", "/js/account/policy-page.js?release=20261219-aeris-commerce-integration", "/js/account/policy-version.js?release=20261219-aeris-commerce-integration", "/js/account/password-policy.js?release=20261219-aeris-commerce-integration", "/js/account/password-fields.js?release=20261219-aeris-commerce-integration"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261219-aeris-commerce-integration"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261219-aeris-commerce-integration",
  "/js/tools/room-client.js?release=20261219-aeris-commerce-integration",
  "/js/tools/room-crypto.js?release=20261219-aeris-commerce-integration",
  "/js/tools/room-media.js?release=20261219-aeris-commerce-integration",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-commerce-integration",
  "/js/tools/room.js?release=20261219-aeris-commerce-integration",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261219-aeris-commerce-integration",
  "/js/language/study-planner-view.js?release=20261219-aeris-commerce-integration",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261219-aeris-commerce-integration",
  "/share-entry.js?release=20261219-aeris-commerce-integration",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261219-aeris-commerce-integration"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261219-aeris-commerce-integration",
  "/js/tools/workflow-automation.js?release=20261219-aeris-commerce-integration",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261219-aeris-commerce-integration",
  "/js/tools/catalog-locales.js?release=20261219-aeris-commerce-integration",
  "/js/core/locale.js?release=20261219-aeris-commerce-integration",
  "/js/core/messages.js?release=20261219-aeris-commerce-integration",
  "/js/core/language-preference.js?release=20261219-aeris-commerce-integration",
  "/js/core/i18n.js?release=20261219-aeris-commerce-integration",
];
const TASK54_SHELL = [
  "/js/account/backup-envelope.js?release=20261219-aeris-commerce-integration",
  "/js/account/security-copy.js?release=20261219-aeris-commerce-integration",
  "/js/account/site-messages.js?release=20261219-aeris-commerce-integration",
  "/js/admin/console.js?release=20261219-aeris-commerce-integration",
  "/js/core/html.js?release=20261219-aeris-commerce-integration",
  "/js/core/messages/features.js?release=20261219-aeris-commerce-integration",
  "/js/core/messages/operations.js?release=20261219-aeris-commerce-integration",
  "/js/core/messages/services.js?release=20261219-aeris-commerce-integration",
  "/js/core/messages/workspace.js?release=20261219-aeris-commerce-integration",
  "/js/core/offline-recovery.js?release=20261219-aeris-commerce-integration",
  "/js/core/product-updates.js?release=20261219-aeris-commerce-integration",
  "/js/core/public-trial.js?release=20261219-aeris-commerce-integration",
  "/js/finance/ledger-model.js?release=20261219-aeris-commerce-integration",
  "/js/language/practice.js?release=20261219-aeris-commerce-integration",
  "/js/language/review.js?release=20261219-aeris-commerce-integration",
  "/js/language/session-storage.js?release=20261219-aeris-commerce-integration",
  "/js/language/study-dashboard.js?release=20261219-aeris-commerce-integration",
  "/js/language/sync-controller.js?release=20261219-aeris-commerce-integration",
  "/js/membership/checkout.js?release=20261219-aeris-commerce-integration",
  "/js/tools/file-image-view.js?release=20261219-aeris-commerce-integration",
  "/js/tools/random-view.js?release=20261219-aeris-commerce-integration",
  "/js/tools/text-view.js?release=20261219-aeris-commerce-integration",
  "/js/tools/workflow-edges.js?release=20261219-aeris-commerce-integration",
  "/js/tools/workflow-io.js?release=20261219-aeris-commerce-integration",
  "/js/tools/workflow-runner.js?release=20261219-aeris-commerce-integration",
  "/js/transfer/queue.js?release=20261219-aeris-commerce-integration",
];
const TASK57_SHELL = [
  "/js/core/entry-guard.js?release=20261219-aeris-commerce-integration",
  "/assets/knowledge.css?release=20261219-aeris-commerce-integration",
  "/assets/curriculum.css?release=20261219-aeris-commerce-integration",
  "/assets/profile.css?release=20261219-aeris-commerce-integration",
];
const TASK59_SHELL = ["/js/core/status-capsule.js?release=20261219-aeris-commerce-integration"];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL, ...TASK54_SHELL, ...TASK57_SHELL, ...TASK59_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "7776439559ff43c04c83b8a1c2396a78c448ae283815aeaae39a792738f54da2",
  "/index.html": "7776439559ff43c04c83b8a1c2396a78c448ae283815aeaae39a792738f54da2",
  "/styles.css?release=20261219-aeris-commerce-integration": "cb4dad7abefb9fbf6af98fd4777b810d191c4bb34cea4fda0b5e8378838e217e",
  "/product-ui.css?release=20261219-aeris-commerce-integration": "841326a40373ed3f1165b40bc85f342cdf0ef386193077a71c97fd25fe220fb7",
  "/design-system.css?release=20261219-aeris-commerce-integration": "c307b853f72a951907d1cad1110d6128bc4376752f524f5a67a927ed7d103ee9",
  "/public-experience.css?release=20261219-aeris-commerce-integration": "b4aa864de06416fa27b1eedb770012a758d7421acea75a4f41233a79e0b072f9",
  "/workspace-experience.css?release=20261219-aeris-commerce-integration": "10b6b835875f265a4381701fb5016a4c42adee63233230e15bd90693d560d4e2",
  "/spatial-experience.css?release=20261219-aeris-commerce-integration": "d1483d854820fec6ce3cc8551261334031c74f071354200d19b1e364506ca75d",
  "/changelog.js?release=20261219-aeris-commerce-integration": "519cfdb043b729ed3e817bf8ff44005a60125e3ef5e7b435d44a357b086f582c",
  "/learning-sync.js?release=20261219-aeris-commerce-integration": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261219-aeris-commerce-integration": "18a3d0bfe12ac0129f24792349e0f0a25568f436f91104d63cbd95abe2167b61",
  "/js/core/api.js?release=20261219-aeris-commerce-integration": "21cd9fbd617bfaf946d623750d2296163225bab8ccc1f6c1363b8b20a6125678",
  "/js/core/changelog.js?release=20261219-aeris-commerce-integration": "eb278fda642f9ec4d977b8d5846f2ccf1c8369c783f6e223ecc82d5dd2ba2683",
  "/js/core/capabilities.js?release=20261219-aeris-commerce-integration": "87be8e52164edc07b95ed0ddf0e355a1d93e436024dd1f47f82313c60516d6aa",
  "/js/core/config.js?release=20261219-aeris-commerce-integration": "77490ec518763b86787eab9067e68714f38e8bb87c337debd723890d5d7dcf27",
  "/js/core/router.js?release=20261219-aeris-commerce-integration": "706e76374c3253686669233aba056caf3052bd44a37f0250e67ae87e3f968bbb",
  "/js/core/session.js?release=20261219-aeris-commerce-integration": "871edb736b34df9965a9019c54bf371775c36643d7f48861f3c71c6b41a176a7",
  "/js/core/storage.js?release=20261219-aeris-commerce-integration": "8e7caab28ef71cdfb5e83838760601e68a5e0a9465da15f96575b1ca9d65f313",
  "/js/core/ui.js?release=20261219-aeris-commerce-integration": "ab46627b3e2f200b32e890ce367518159526c5728e62eea9e7fa928d3354baa9",
  "/js/core/design-system.js?release=20261219-aeris-commerce-integration": "d1b0dfbffab41026e55d54a0c185b8743da3ce225115e5a8fe4182c78ea4db0a",
  "/js/core/public-ui-policy.js?release=20261219-aeris-commerce-integration": "327836cfbc3755bb5620ec2490fbbf9f5d046c54121bfe578e26c6dc001c2cd2",
  "/js/core/download.js?release=20261219-aeris-commerce-integration": "49db8a0de31c6b824d1ee44d6373f7762e1b16f9e03ea9d0916d8913ea451be8",
  "/js/core/perf.js?release=20261219-aeris-commerce-integration": "85cd6a30e97e71d3fae62cd6e18265a3a9be58c9b4ab73b41436e8a9f9182973",
  "/js/core/motion.js?release=20261219-aeris-commerce-integration": "a2fb52d76ead5af4dc673dd316e3950c4d61ef901ebe1b7b45fafec34bb7b6d6",
  "/js/core/keyed-list.js?release=20261219-aeris-commerce-integration": "0d8d598b8d959aff93da9a83850022e7d44369a45ed419b9a924757f1970e59e",
  "/js/core/public-experience.js?release=20261219-aeris-commerce-integration": "2c24b2fa095b346a68bb5c293bd8dfd3b5638ecbbed020aa8ac64b54cb681f37",
  "/js/finance/app.js?release=20261219-aeris-commerce-integration": "cba78732d7aece2bf6b86bf917c3908132177b7071aa9766bb663389fc2cb5ed",
  "/js/finance/candidates.js?release=20261219-aeris-commerce-integration": "281dea06956b24187656e850d6bd1cd033be1995aca560b8e3abaa9b61daa5f2",
  "/js/finance/disclosure.js?release=20261219-aeris-commerce-integration": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261219-aeris-commerce-integration": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261219-aeris-commerce-integration": "09c1d769579ffc83f7b88a75bacfd32bed7159e360908fb40a905bc68e3d0dfb",
  "/js/transfer/updates.js?release=20261219-aeris-commerce-integration": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261219-aeris-commerce-integration": "1d958c750b593139678ecc22944736409d3b2caf373ffe90a08ce9aaad98bb6f",
  "/js/language/history.js?release=20261219-aeris-commerce-integration": "591872e85ae08101378bc8b9e94ee4168e294a3b72afaeca7143c166bf61e327",
  "/js/language/pdf.js?release=20261219-aeris-commerce-integration": "882a70cb694148ed4e1018521d6c79f9992aa61d2de28a0dae353582359f2ba4",
  "/js/language/mastery.js?release=20261219-aeris-commerce-integration": "487e535bdcefe70f084ff20902c0135642c93757ff6ef196667c52c6ecdca31a",
  "/js/language/mastery-state.js?release=20261219-aeris-commerce-integration": "32e77b31ecff981e6edbee5282a7316ad8611f933ba750dd3b17f5e7cab219f8",
  "/js/language/mastery-journal.js?release=20261219-aeris-commerce-integration": "a8d7ed770428bc0242dcb1b361d203c93e8859c5723263017f2f3dee8253f12f",
  "/js/language/quiz.js?release=20261219-aeris-commerce-integration": "8a6e299d6d53a66c3c70357c0c9b873c9b00443899b18c8ea0138b647fbfd09a",
  "/js/language/speech.js?release=20261219-aeris-commerce-integration": "ea9f0f2b3461b21fc392f1e3f3191ee5af8f4387e0ce18a9c9971389ca1a2782",
  "/js/language/speech-rate.js?release=20261219-aeris-commerce-integration": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261219-aeris-commerce-integration": "72a1bef472309fc504740815f8b4e490884b357fad72dfc3a21797fc5556de94",
  "/js/language/wrong-book.js?release=20261219-aeris-commerce-integration": "39e30bf6423045e1d357a55823ac820e90397b98d473fb6abae3568bee5c1c14",
  "/js/membership/account.js?release=20261219-aeris-commerce-integration": "e5243ab609869cdded5730d8841b1419882e8346eca9ddcfbfae77e8a64000c4",
  "/js/membership/plans.js?release=20261219-aeris-commerce-integration": "94fd07402f30bed6b80c464d6638dc6ced63222bc794b7f62ed219ff7bb43178",
  "/js/membership/recharge.js?release=20261219-aeris-commerce-integration": "b2ea82acc0864e8ded57ec953ef3079a16b32ab6f192eb6a0507666b7467d05b",
  "/js/admin/formatters.js?release=20261219-aeris-commerce-integration": "a69e5084ab423bd2b7ad2c2b5d0e2c98952a181d526a0d3826b1897ffa27c726",
  "/tools.js?release=20261219-aeris-commerce-integration": "fcc9526790c90f3569dbc2fafafc3b44d0b910b3c471e29b969598777a48d7a2",
  "/js/tools/catalog.js?release=20261219-aeris-commerce-integration": "63475404f34045badd42bf2d53301dad6c5a1a933ee8f8aeea48d2c4a2d14f26",
  "/js/tools/file.js?release=20261219-aeris-commerce-integration": "f8b21addc8d4596884fe6606edc5e217181e8819a5c871cdaed87c1c6824f253",
  "/js/tools/image.js?release=20261219-aeris-commerce-integration": "6367832836ce847ae3faf7d750fb71f10c90360bdce9150413de03dc65790d9e",
  "/js/tools/random.js?release=20261219-aeris-commerce-integration": "9d63e8fc63e85f8b74e949c8e104299f6c852839e8f0b54a7f08344262daddc3",
  "/js/tools/runner.js?release=20261219-aeris-commerce-integration": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261219-aeris-commerce-integration": "59b63d01242731f7d7014ce2448789b26c88062850193c8fcb2a9061d8ae967c",
  "/js/tools/text.js?release=20261219-aeris-commerce-integration": "1f71f9efc57650d33c5dba948abf7ffc820dd98c22c18aecc60c59ab09875c1b",
  "/workflows.js?release=20261219-aeris-commerce-integration": "c218b2051420e14d0d61caac6cb2af8aca23b634a12689ef1b2e540f87711b99",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261219-aeris-commerce-integration": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261219-aeris-commerce-integration": "9cc1f5173fd82ab9bc01eebeeb5d966142aa7676bff79b239c306743111b315c",
  "/js/core/feature-console.js?release=20261219-aeris-commerce-integration": "b06e81733baa86998fd3d726a5522fc1733b79688709fdb42949fb07f152eff7",
  "/js/core/startup.js?release=20261219-aeris-commerce-integration": "1ef638f10f6fae8028368bab8cfee66cf75e92cda033645bdecf2f3034a7b859",
  "/js/core/home-widget-layout.js?release=20261219-aeris-commerce-integration": "7aace5d14e89f0437ebea512cc7611705f389b47e92c9bd438cce31d7eb30d97",
  "/js/core/home-widgets.js?release=20261219-aeris-commerce-integration": "f263d572cc580f758f0119a4d222ae3846122020dd3bdc0eeaa89da3750cf3f8",
  "/js/core/home-widget-data.js?release=20261219-aeris-commerce-integration": "ab94f0221e6a02f5fc197b208d47d8d60952ddf26cf7626f282d063f06f1c781",
  "/js/transfer/upload-part.js?release=20261219-aeris-commerce-integration": "2ef057b5173eee6ccb0014fcd9980131cbbde4ee57119dec1cb9faf31fea2e09",
  "/js/core/lazy-controller.js?release=20261219-aeris-commerce-integration": "05e1e819793b8230383baf3e10cc21ea3a777f94845389f411500fbfdf1695fd",
  "/js/core/parked-rows.js?release=20261219-aeris-commerce-integration": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261219-aeris-commerce-integration": "57be2a5194e3f435bda56ff061189e757a9646c47ace8cb9d3063f07a4c3d799",
  "/js/finance/format.js?release=20261219-aeris-commerce-integration": "4dd2937f04874f5effc47ee56fceb0d3d031a6a7fd89be467e4a5788833783e4",
  "/js/tools/digest-worker.js?release=20261219-aeris-commerce-integration": "35956f708d5bfd97b70bf2f20787d4342c2387948b3769a8865b6ddad88601a0",
  "/js/language/wrong-review.js?release=20261219-aeris-commerce-integration": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-commerce-integration": "1728ae79d1e35b738b2075591704b8e1504b1d04cd0bb027deee1bd788229691",
  "/js/finance/money.js?release=20261219-aeris-commerce-integration": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261219-aeris-commerce-integration": "571a9817935a9b5e79f3dc2b0adb6e76c66babe860646bb3da066dbccf85282d",
  "/js/account/policy-page.js?release=20261219-aeris-commerce-integration": "94d06dff8e8db0124d9a64d7117f389e71da730f18ccf7c74e512617bac4cd73",
  "/js/account/policy-version.js?release=20261219-aeris-commerce-integration": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261219-aeris-commerce-integration": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261219-aeris-commerce-integration": "5f283f2e3cd270e82181feb72e91776e3851e583f7be5df2fd59b69bdcbee89f",
  "/js/core/home-preferences.js?release=20261219-aeris-commerce-integration": "131628c35520e1b9b3e0b2503156c9cfc23ba57440f773955aa411fcdbc1168c",
  "/js/tools/room-store.js?release=20261219-aeris-commerce-integration": "f99cbecea8785f92b8063af0dc5822b3cbefb6fe1110252edd8f396d438697ff",
  "/js/tools/room-client.js?release=20261219-aeris-commerce-integration": "a53d849b7de98e411681db2390ca7756e81678ca4b6ede6b0e30b9da3c4a7a88",
  "/js/tools/room-crypto.js?release=20261219-aeris-commerce-integration": "e9029b1c68e647c6ccfe6013c3a768d08fc3ca94c7082ad1159e6a0cb65166ad",
  "/js/tools/room-media.js?release=20261219-aeris-commerce-integration": "8719dff39ebfb33776e04b6616ab46b79f0c5808ff69dc11e96d15eb09514363",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-commerce-integration": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261219-aeris-commerce-integration": "8a162d6de6d77db902564fbcb91282583b34dc6ee2c9bb2bc1dd1b7033dad317",
  "/js/language/study-plan.js?release=20261219-aeris-commerce-integration": "368bd8497b0cf493bca623dce4e6b89c98de3d62b5a68a582639162e399763cc",
  "/js/language/study-planner-view.js?release=20261219-aeris-commerce-integration": "8a652265d652b3a1ab61955f0fc6528f814a0a4f7587efbfa6e3544375788855",
  "/js/tools/share-viewer.js?release=20261219-aeris-commerce-integration": "01761d8c083823cbb3c6b76db10326f88c0d71b0e4c8f69b516b1e12784422f9",
  "/share-entry.js?release=20261219-aeris-commerce-integration": "9921697cd4b6d59422d472c934d2702be998e4aa3cde48356cd9fa9c9a013610",
  "/js/language/pk.js?release=20261219-aeris-commerce-integration": "928aa74f894d200e29c44feee6433fc198fd8cfbeb373d0afd43f7eed9c1ed45",
  "/js/tools/workflow-rule.js?release=20261219-aeris-commerce-integration": "f3803f853aa34b503d8feeb2789b8b9de03cb63217424b90cf8a95798950e3cc",
  "/js/tools/workflow-automation.js?release=20261219-aeris-commerce-integration": "6d1d5e7194dbbc0f2521ea09f7db0491cbd0c0e6ed8db70914d359ac2b9a7637",
  "/js/account/event-copy.js?release=20261219-aeris-commerce-integration": "40636c3600a6785c2a5effd2f94b89738e1c08b0aadf27672acbf932ca84d39b",
  "/js/tools/catalog-locales.js?release=20261219-aeris-commerce-integration": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261219-aeris-commerce-integration": "af35494211424b88b8ab5eba5ba4f56843ed89a8be1e1b001c34120e0d11e1d0",
  "/js/core/messages.js?release=20261219-aeris-commerce-integration": "7336a13143aaba10dc21d221de8bdd433c1b58ecebb910ef3d19cc1c685897c7",
  "/js/core/language-preference.js?release=20261219-aeris-commerce-integration": "b5d9e9d564a90a96d10ca5e0cb507eeed055c95c59aca6d811efee35a3313cb1",
  "/js/core/i18n.js?release=20261219-aeris-commerce-integration": "0e3c6fb6ae48ac2e2a9f5fbf6eba087b813239b9c5a4678cfb86f4f39539ec45",
  "/js/account/backup-envelope.js?release=20261219-aeris-commerce-integration": "dc074a67d1cdada15736e145d741b72643e42afa2b30efe57c6240fc7b78deb2",
  "/js/account/security-copy.js?release=20261219-aeris-commerce-integration": "3b8d90f46feaad1e83def03af0c93638f718144227f7b3c585d819b95bfb5d6d",
  "/js/account/site-messages.js?release=20261219-aeris-commerce-integration": "9add38f38dacfb8af05ce69ddaa828a4e38dd3f8a25d24013f672fae517e65a1",
  "/js/admin/console.js?release=20261219-aeris-commerce-integration": "4bd0c7df30f613752ce4547a5f46ec4bdf56110f551d39cab1881ea22a3dbaff",
  "/js/core/html.js?release=20261219-aeris-commerce-integration": "2e58d0cc769cae7239a37731fe7bae080503b4fb7df170d97cf2704f46c60944",
  "/js/core/messages/features.js?release=20261219-aeris-commerce-integration": "41cfa62777374815b9f133528bf7e628bed75d95fbff94715e9329f62215c672",
  "/js/core/messages/operations.js?release=20261219-aeris-commerce-integration": "a3054b07659d8f9d5aa1c01fb946de8d3657812a199f227543db3c796ea49abf",
  "/js/core/messages/services.js?release=20261219-aeris-commerce-integration": "5e0fce1b47c9bb2fc13e22113b3dc1708b85e81168cdf51aca1485ad7ff31025",
  "/js/core/messages/workspace.js?release=20261219-aeris-commerce-integration": "a7080082122df5ca3625ff0e59582e350a6bdd173041cc8613057e4c620da2dc",
  "/js/core/offline-recovery.js?release=20261219-aeris-commerce-integration": "05ad9f2746201fe09c451f85f7a8a1d645f38695ed4449ca253ec12b34e90375",
  "/js/core/product-updates.js?release=20261219-aeris-commerce-integration": "899ea0483bdc86e5d55d0bd8df1b894affc6e4451ae0bafdb3a8af64d8ea531b",
  "/js/core/public-trial.js?release=20261219-aeris-commerce-integration": "0c6055b26863eb709150a17f290ba6bab7c491c7e37c1ac3068843a4b7b2fb0f",
  "/js/finance/ledger-model.js?release=20261219-aeris-commerce-integration": "1d24f3404d54cb020ffb7cd5c05f6f1ec29cc23846fdb8a16b9113a612f3427b",
  "/js/language/practice.js?release=20261219-aeris-commerce-integration": "877d44f0b71e3330cca64b319a881b9eac99a952fa99655a8e6ccbe3d6444806",
  "/js/language/review.js?release=20261219-aeris-commerce-integration": "741c3b0164b2e3fcb11ce45368da4e446da801a6cd324576d59fea6be43b903a",
  "/js/language/session-storage.js?release=20261219-aeris-commerce-integration": "3c48f2e2f926be2fe4cf2f158f6a4b5b794b538bd0fcdc866511efd5d58118fa",
  "/js/language/study-dashboard.js?release=20261219-aeris-commerce-integration": "548719f20543eaaf2db25a2238cfbab0930d73a2e9c80c559fbc286d2d0117e9",
  "/js/language/sync-controller.js?release=20261219-aeris-commerce-integration": "3b7fbb8ed69f34f1dbcb39004116c888e89ad31b94ba617a7612ca901ef97543",
  "/js/membership/checkout.js?release=20261219-aeris-commerce-integration": "2c2568070a9b45558a6543ce6baec4f6b3128d78e45095bc51e5bb0dd1b82f5a",
  "/js/tools/file-image-view.js?release=20261219-aeris-commerce-integration": "c7c54c66cf559d2502c31ab568a52f3385ba3bfa77454a5e2b5b2cda2148e738",
  "/js/tools/random-view.js?release=20261219-aeris-commerce-integration": "3a17666d7afa6d29f71f30af4e66487e721d9dd19d7b533a4502cce55f33831f",
  "/js/tools/text-view.js?release=20261219-aeris-commerce-integration": "6f47735438ab49d2c0403bc59c305fafc171ff8e561731cab659a476f93ad19e",
  "/js/tools/workflow-edges.js?release=20261219-aeris-commerce-integration": "73ce3410cb61fb2ddc09f252eff3d346c798ecdf8279d1c83cc2df5c4e91b748",
  "/js/tools/workflow-io.js?release=20261219-aeris-commerce-integration": "811188f24f3f38f4d2b4eecb0f23a1cc503e9ad58ff6b78ad2a94ce3f12d0d3c",
  "/js/tools/workflow-runner.js?release=20261219-aeris-commerce-integration": "abe42a6a0b12d872a8568c5904db86f7981b109bbba13f655665d37ed594aa45",
  "/js/transfer/queue.js?release=20261219-aeris-commerce-integration": "806ad0e094c879242b7b4be97f598c39d5021e516e8b2b9712c8f5e8da96c5ca",
  "/js/core/entry-guard.js?release=20261219-aeris-commerce-integration": "c7b18569fbbbd0ef79ce1fc90671ff36eadc0c82daf6a8c24b6c78935a26fc17",
  "/assets/knowledge.css?release=20261219-aeris-commerce-integration": "7215540826736af0699450ebde1641a5a97c9c24a6e4b4046afc60bbe7a58ec7",
  "/assets/curriculum.css?release=20261219-aeris-commerce-integration": "e6bcab389fbaaf72e23a2ecbe04f3a0ea96aa6369e3d0c719e43eae4184c98c4",
  "/assets/profile.css?release=20261219-aeris-commerce-integration": "832612419e4af339c82b60637f2c9db88fefdd3e36ba762f00c3a951ed122740",
  "/js/core/status-capsule.js?release=20261219-aeris-commerce-integration": "918a95d8a65978b76fc083b1bd1d4c30e7ecd38379f495b5cc2acb5b6e13bbd1"
});
const PUBLICATION_HASH = "9da4926090cc6467274e232eade1fed83441ed30e45c4dbfb15daa5be761e9f8";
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
