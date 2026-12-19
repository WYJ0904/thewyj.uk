const CACHE = "wyj-shell-20261219-aeris-task52-motion-es-modules";
const RELEASE = "20261219-aeris-task52-motion";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261219-aeris-task52-motion",
  "/product-ui.css?release=20261219-aeris-task52-motion",
  "/design-system.css?release=20261219-aeris-task52-motion",
  "/public-experience.css?release=20261219-aeris-task52-motion",
  "/workspace-experience.css?release=20261219-aeris-task52-motion",
  "/spatial-experience.css?release=20261219-aeris-task52-motion",
  "/changelog.js?release=20261219-aeris-task52-motion",
  "/learning-sync.js?release=20261219-aeris-task52-motion",
  "/app.js?release=20261219-aeris-task52-motion",
  "/js/core/api.js?release=20261219-aeris-task52-motion",
  "/js/core/changelog.js?release=20261219-aeris-task52-motion",
  "/js/core/capabilities.js?release=20261219-aeris-task52-motion",
  "/js/core/config.js?release=20261219-aeris-task52-motion",
  "/js/core/router.js?release=20261219-aeris-task52-motion",
  "/js/core/session.js?release=20261219-aeris-task52-motion",
  "/js/core/storage.js?release=20261219-aeris-task52-motion",
  "/js/core/ui.js?release=20261219-aeris-task52-motion",
  "/js/core/design-system.js?release=20261219-aeris-task52-motion",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task52-motion",
  "/js/core/download.js?release=20261219-aeris-task52-motion",
  "/js/core/perf.js?release=20261219-aeris-task52-motion",
  "/js/core/motion.js?release=20261219-aeris-task52-motion",
  "/js/core/keyed-list.js?release=20261219-aeris-task52-motion",
  "/js/core/public-experience.js?release=20261219-aeris-task52-motion",
  "/favicon.ico?release=20261219-aeris-task52-motion",
  "/assets/brand/favicon-32.png?release=20261219-aeris-task52-motion",
  "/assets/brand/apple-touch-icon.png?release=20261219-aeris-task52-motion",
  "/assets/brand/aeris-maskable-512.png?release=20261219-aeris-task52-motion",
  "/assets/brand/aeris-lockup.png?release=20261219-aeris-task52-motion",
  "/icon-192.png?release=20261219-aeris-task52-motion",
  "/icon-512.png?release=20261219-aeris-task52-motion",
  "/js/finance/app.js?release=20261219-aeris-task52-motion",
  "/js/finance/candidates.js?release=20261219-aeris-task52-motion",
  "/js/finance/disclosure.js?release=20261219-aeris-task52-motion",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task52-motion",
  "/js/transfer/app.js?release=20261219-aeris-task52-motion",
  "/js/transfer/updates.js?release=20261219-aeris-task52-motion",
  "/js/language/achievements.js?release=20261219-aeris-task52-motion",
  "/js/language/history.js?release=20261219-aeris-task52-motion",
  "/js/language/pdf.js?release=20261219-aeris-task52-motion",
  "/js/language/mastery.js?release=20261219-aeris-task52-motion",
  "/js/language/mastery-state.js?release=20261219-aeris-task52-motion",
  "/js/language/mastery-journal.js?release=20261219-aeris-task52-motion",
  "/js/language/quiz.js?release=20261219-aeris-task52-motion",
  "/js/language/speech.js?release=20261219-aeris-task52-motion",
  "/js/language/speech-rate.js?release=20261219-aeris-task52-motion",
  "/js/language/sync-adapter.js?release=20261219-aeris-task52-motion",
  "/js/language/wrong-book.js?release=20261219-aeris-task52-motion",
  "/js/membership/account.js?release=20261219-aeris-task52-motion",
  "/js/membership/plans.js?release=20261219-aeris-task52-motion",
  "/js/membership/recharge.js?release=20261219-aeris-task52-motion",
  "/js/admin/formatters.js?release=20261219-aeris-task52-motion",
  "/tools.js?release=20261219-aeris-task52-motion",
  "/js/tools/catalog.js?release=20261219-aeris-task52-motion",
  "/js/tools/file.js?release=20261219-aeris-task52-motion",
  "/js/tools/image.js?release=20261219-aeris-task52-motion",
  "/js/tools/random.js?release=20261219-aeris-task52-motion",
  "/js/tools/runner.js?release=20261219-aeris-task52-motion",
  "/js/tools/temporary.js?release=20261219-aeris-task52-motion",
  "/js/tools/text.js?release=20261219-aeris-task52-motion",
  "/workflows.js?release=20261219-aeris-task52-motion",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261219-aeris-task52-motion",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261219-aeris-task52-motion", "/js/core/feature-console.js?release=20261219-aeris-task52-motion");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261219-aeris-task52-motion");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261219-aeris-task52-motion");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261219-aeris-task52-motion", "/js/core/home-widget-data.js?release=20261219-aeris-task52-motion");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261219-aeris-task52-motion");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261219-aeris-task52-motion", "/js/core/parked-rows.js?release=20261219-aeris-task52-motion", "/js/core/dashboard.js?release=20261219-aeris-task52-motion", "/js/finance/format.js?release=20261219-aeris-task52-motion", "/js/tools/digest-worker.js?release=20261219-aeris-task52-motion");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261219-aeris-task52-motion",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task52-motion",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261219-aeris-task52-motion"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261219-aeris-task52-motion", "/js/account/policy-page.js?release=20261219-aeris-task52-motion", "/js/account/policy-version.js?release=20261219-aeris-task52-motion", "/js/account/password-policy.js?release=20261219-aeris-task52-motion", "/js/account/password-fields.js?release=20261219-aeris-task52-motion"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261219-aeris-task52-motion", "/js/core/home-floating.js?release=20261219-aeris-task52-motion"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261219-aeris-task52-motion",
  "/js/tools/room-client.js?release=20261219-aeris-task52-motion",
  "/js/tools/room-crypto.js?release=20261219-aeris-task52-motion",
  "/js/tools/room-media.js?release=20261219-aeris-task52-motion",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task52-motion",
  "/js/tools/room.js?release=20261219-aeris-task52-motion",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261219-aeris-task52-motion",
  "/js/language/study-planner-view.js?release=20261219-aeris-task52-motion",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261219-aeris-task52-motion",
  "/share-entry.js?release=20261219-aeris-task52-motion",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261219-aeris-task52-motion"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261219-aeris-task52-motion",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task52-motion",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261219-aeris-task52-motion",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task52-motion",
  "/js/core/locale.js?release=20261219-aeris-task52-motion",
  "/js/core/messages.js?release=20261219-aeris-task52-motion",
  "/js/core/language-preference.js?release=20261219-aeris-task52-motion",
  "/js/core/i18n.js?release=20261219-aeris-task52-motion",
];
const TASK54_SHELL = [
  "/js/account/backup-envelope.js?release=20261219-aeris-task52-motion",
  "/js/account/security-copy.js?release=20261219-aeris-task52-motion",
  "/js/account/site-messages.js?release=20261219-aeris-task52-motion",
  "/js/admin/console.js?release=20261219-aeris-task52-motion",
  "/js/core/html.js?release=20261219-aeris-task52-motion",
  "/js/core/messages/access.js?release=20261219-aeris-task52-motion",
  "/js/core/messages/admin.js?release=20261219-aeris-task52-motion",
  "/js/core/messages/checkout.js?release=20261219-aeris-task52-motion",
  "/js/core/messages/extensions.js?release=20261219-aeris-task52-motion",
  "/js/core/messages/journey.js?release=20261219-aeris-task52-motion",
  "/js/core/messages/navigation.js?release=20261219-aeris-task52-motion",
  "/js/core/messages/operations.js?release=20261219-aeris-task52-motion",
  "/js/core/messages/practice.js?release=20261219-aeris-task52-motion",
  "/js/core/messages/records.js?release=20261219-aeris-task52-motion",
  "/js/core/messages/toolbox.js?release=20261219-aeris-task52-motion",
  "/js/core/messages/validation.js?release=20261219-aeris-task52-motion",
  "/js/core/offline-recovery.js?release=20261219-aeris-task52-motion",
  "/js/core/product-feedback.js?release=20261219-aeris-task52-motion",
  "/js/core/public-trial.js?release=20261219-aeris-task52-motion",
  "/js/core/release-notes.js?release=20261219-aeris-task52-motion",
  "/js/finance/ledger-model.js?release=20261219-aeris-task52-motion",
  "/js/language/practice.js?release=20261219-aeris-task52-motion",
  "/js/language/review.js?release=20261219-aeris-task52-motion",
  "/js/language/session-storage.js?release=20261219-aeris-task52-motion",
  "/js/language/study-dashboard.js?release=20261219-aeris-task52-motion",
  "/js/language/sync-controller.js?release=20261219-aeris-task52-motion",
  "/js/membership/checkout.js?release=20261219-aeris-task52-motion",
  "/js/tools/file-image-view.js?release=20261219-aeris-task52-motion",
  "/js/tools/random-view.js?release=20261219-aeris-task52-motion",
  "/js/tools/text-view.js?release=20261219-aeris-task52-motion",
  "/js/tools/workflow-edges.js?release=20261219-aeris-task52-motion",
  "/js/tools/workflow-input.js?release=20261219-aeris-task52-motion",
  "/js/tools/workflow-output.js?release=20261219-aeris-task52-motion",
  "/js/tools/workflow-runner.js?release=20261219-aeris-task52-motion",
  "/js/tools/workflow-schema.js?release=20261219-aeris-task52-motion",
  "/js/transfer/queue.js?release=20261219-aeris-task52-motion",
];
const TASK57_SHELL = [
  "/js/core/entry-guard.js?release=20261219-aeris-task52-motion",
  "/assets/knowledge.css?release=20261219-aeris-task52-motion",
  "/assets/curriculum.css?release=20261219-aeris-task52-motion",
  "/assets/profile.css?release=20261219-aeris-task52-motion",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL, ...TASK54_SHELL, ...TASK57_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "5234427318410de8cbd5cb0fa963ff40a7b64d74dfa65b148b4771ba1c160db8",
  "/index.html": "5234427318410de8cbd5cb0fa963ff40a7b64d74dfa65b148b4771ba1c160db8",
  "/styles.css?release=20261219-aeris-task52-motion": "cb4dad7abefb9fbf6af98fd4777b810d191c4bb34cea4fda0b5e8378838e217e",
  "/product-ui.css?release=20261219-aeris-task52-motion": "f0f79ff3c9d7bbb92d9bc6fc81969f1080e4a73b5c9e9ec4dd87bf0eec45b18e",
  "/design-system.css?release=20261219-aeris-task52-motion": "a9fd3c982b960bcd1d3f773237e45c4a240ead20abf3375e2449c7c73cac6822",
  "/public-experience.css?release=20261219-aeris-task52-motion": "2535d483b0be92884dd4b8f590d5a6f3edc0b2796da24337b123c64be595b77c",
  "/workspace-experience.css?release=20261219-aeris-task52-motion": "d4b8991857ec03941b2939934891f00ae5127541e29fd6e45553f3006e043f71",
  "/spatial-experience.css?release=20261219-aeris-task52-motion": "58a8c0c0dc1a823db654f3f7b6b885b2a75e5032411ed51b779f7bb3b12927f4",
  "/changelog.js?release=20261219-aeris-task52-motion": "0c81349662bceba2fc9da2f77b4d4a5f5cb16c1254c8a08e911411bff8c81ba5",
  "/learning-sync.js?release=20261219-aeris-task52-motion": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261219-aeris-task52-motion": "14d223f62be76f2f9ede293f4f0b5f15e84ff1f7192d930972727161cec3f8c6",
  "/js/core/api.js?release=20261219-aeris-task52-motion": "cee97be297ddccad69360aa0f8b2f5cf4271f07f2c785542fe49dc33899b8a8f",
  "/js/core/changelog.js?release=20261219-aeris-task52-motion": "bc84d9c6ea499f00827b5ba2f11e2cda3491faca171a3983887bfba49937f9ab",
  "/js/core/capabilities.js?release=20261219-aeris-task52-motion": "326fb8d84b3b385be32a2a15f9982bde36f19b3fd16003164b92e417a04a111a",
  "/js/core/config.js?release=20261219-aeris-task52-motion": "996d7da2e953c110dd496e5541de1ffc83c591da4619d0cff326f4f884971d86",
  "/js/core/router.js?release=20261219-aeris-task52-motion": "706e76374c3253686669233aba056caf3052bd44a37f0250e67ae87e3f968bbb",
  "/js/core/session.js?release=20261219-aeris-task52-motion": "4c552d8e8236ca587a5d0640095ab1e3111ac102529e426a23736c5b23644ea6",
  "/js/core/storage.js?release=20261219-aeris-task52-motion": "ce98cd337ad75908f5f9b318d5ff6941a342b7123c11bcd9b9ae34194ab3d7c6",
  "/js/core/ui.js?release=20261219-aeris-task52-motion": "18514eb044135a040c473507fb57f26d8d5b1e35cd6cee20e2363ffae6293579",
  "/js/core/design-system.js?release=20261219-aeris-task52-motion": "7b13a5717aba70ac5603526567c852b9f87b43e627478d7418e113d145c77a9a",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task52-motion": "9e256d70b3bcb3496a49b3e017f5bcbb8193d997b0a492f08301e38a544afbd0",
  "/js/core/download.js?release=20261219-aeris-task52-motion": "8a0eb66f69c083016bfa458741c563c413d7d4fefbfcee0bc38618212a7ea865",
  "/js/core/perf.js?release=20261219-aeris-task52-motion": "36800369ae21f7d45ddfee38d2989599c66a5c17a6045ce01fe045b1367ecc4f",
  "/js/core/motion.js?release=20261219-aeris-task52-motion": "ef4dfb13b3d835457f559aba7d6dcb0ea37d97aa13eef8eccaefdac19c9354b9",
  "/js/core/keyed-list.js?release=20261219-aeris-task52-motion": "cf24b5c485cb2c5c0fea6d02c528529717ad84e3c448e185ab5e3d9faba698fd",
  "/js/core/public-experience.js?release=20261219-aeris-task52-motion": "d9bbebc02c575ad2bf3b85beb35ca970e43d9be6e59cae7883f6707e34d0dacc",
  "/js/finance/app.js?release=20261219-aeris-task52-motion": "97cadaf309e36498de25ce9ceec01e9775d407d9258e9320da521eccda6394de",
  "/js/finance/candidates.js?release=20261219-aeris-task52-motion": "3fa97ae52bf8f2b0cae51377a632474b45bf0966e65896af04c9117f1c89d1a7",
  "/js/finance/disclosure.js?release=20261219-aeris-task52-motion": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task52-motion": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261219-aeris-task52-motion": "a1b71fe6ba53703264591f2941ab8e976cf934accfbe95eb00bfbf38f9625025",
  "/js/transfer/updates.js?release=20261219-aeris-task52-motion": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261219-aeris-task52-motion": "ce005f94effffb7cc67f7c76a3389f4827094eb3db795f57429399c1d9b3834b",
  "/js/language/history.js?release=20261219-aeris-task52-motion": "64d2c584e089f0ee66603298120b51be58162d4866f4ed271572e16fd9e501cb",
  "/js/language/pdf.js?release=20261219-aeris-task52-motion": "9758104ead792ab573ea63044b840cec2c14473ae924e61a0a4f3d5962e7a939",
  "/js/language/mastery.js?release=20261219-aeris-task52-motion": "6b77757574b40435ddb961285e89812623e00185362adc044d7d4a58645ac933",
  "/js/language/mastery-state.js?release=20261219-aeris-task52-motion": "4308dd4534337484ba0ce1c2fc262bab3af505b78bd7ac2c50dc89d5d6eabff8",
  "/js/language/mastery-journal.js?release=20261219-aeris-task52-motion": "1c3f9522f2265b1cbcff9d5074c6382f1ee78fed941b3dff384f37c8112d3f27",
  "/js/language/quiz.js?release=20261219-aeris-task52-motion": "91d531efeb2cf0610ac98461e138e56b9ccc23ff8cbf91ce9e3b48177c17300f",
  "/js/language/speech.js?release=20261219-aeris-task52-motion": "d4fd88c1a9a8381927fd5481cb3c847159043a878754a97cde9ff1c7897c0f64",
  "/js/language/speech-rate.js?release=20261219-aeris-task52-motion": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261219-aeris-task52-motion": "023316d21bf56dfe1ba2e004e5a2a4f77f325707fa147f2e5d5c4337f205f491",
  "/js/language/wrong-book.js?release=20261219-aeris-task52-motion": "6164d97f29f195ffb566da3b22a110bcc673f804154b0c0d08ba641d1809b449",
  "/js/membership/account.js?release=20261219-aeris-task52-motion": "5575f9cfb3ffd6b4cef54aa57a36097324069be9a7128688aab209dfa992bad5",
  "/js/membership/plans.js?release=20261219-aeris-task52-motion": "556aa18accf3cab68db413dceaf72acf1d50179fd69bc658bb5623225567761a",
  "/js/membership/recharge.js?release=20261219-aeris-task52-motion": "066e10b5ee0fbb6d6803e719e219eb9cc89aef368c463203318f28cb37a5f4df",
  "/js/admin/formatters.js?release=20261219-aeris-task52-motion": "bfbeedfbd8b63bbe0c4ccc43ceaf2972bcf1b634771984e962b1585bf5f37178",
  "/tools.js?release=20261219-aeris-task52-motion": "9dda8220cbf1178de2a01b34a17b4556edbe0a1dcad7aade7dc39ff68ac66646",
  "/js/tools/catalog.js?release=20261219-aeris-task52-motion": "24633526028327c0ccba2b19a517b23ba5af2620537e8036746777d1480d5f24",
  "/js/tools/file.js?release=20261219-aeris-task52-motion": "715323977a1c311d8960d117319cbaddb07f251ad336986f32780326069b6654",
  "/js/tools/image.js?release=20261219-aeris-task52-motion": "a5023a65460e22f10d89ed94e9ffa79edea23d8d2e6a24b7245c183a7e66c2e0",
  "/js/tools/random.js?release=20261219-aeris-task52-motion": "bef9c73bf993659028c1a0a60af2d36ef4892fe747369212b1a1383c01d5bebb",
  "/js/tools/runner.js?release=20261219-aeris-task52-motion": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261219-aeris-task52-motion": "666bb41c966e73ed86d7aaec3c593457f940aacd8b05f4267895a4f4c55da97a",
  "/js/tools/text.js?release=20261219-aeris-task52-motion": "2a605888a19a756fd7bb7aaca2cde5de2cf6e0325107b6005e124602ff011194",
  "/workflows.js?release=20261219-aeris-task52-motion": "adc40990fe8cdaaa6fbce24daa6bf2529240a4457a3227019af667a10fea49cf",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261219-aeris-task52-motion": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261219-aeris-task52-motion": "341d2084a944a36450f285ea4c3d0ae6052a0d08d66de49393be5b89cced724c",
  "/js/core/feature-console.js?release=20261219-aeris-task52-motion": "0af00edf5fc1b12c0e06c7953c14aa6915fd89c42a0995b1f3692ba526689ddb",
  "/js/core/startup.js?release=20261219-aeris-task52-motion": "61f595a936ae76f7b7da2c46dacfa434224252e6b55933acccd6147eebd61d34",
  "/js/core/home-widget-layout.js?release=20261219-aeris-task52-motion": "cb6141bf56a99ba5e1f794f61ef10ba2e328b134e9292dacc308bb2ed71955a5",
  "/js/core/home-widgets.js?release=20261219-aeris-task52-motion": "fd1fd79f6a3b0cf165ab5c85a5be65a3be93ded257f540f44347d5ad5bcc47c7",
  "/js/core/home-widget-data.js?release=20261219-aeris-task52-motion": "f73293dd3ae725ed33702dfaffef5c45a13c2bb175a0c0a26396c1aa7906b0c7",
  "/js/transfer/upload-part.js?release=20261219-aeris-task52-motion": "3b0f14157e2b0ac2c18504c73460d07c882f46f72f7ad91c7428947ad303f35b",
  "/js/core/lazy-controller.js?release=20261219-aeris-task52-motion": "05e1e819793b8230383baf3e10cc21ea3a777f94845389f411500fbfdf1695fd",
  "/js/core/parked-rows.js?release=20261219-aeris-task52-motion": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261219-aeris-task52-motion": "8900a6db561636218d10de976a80ee4e6e4938c88450d10ae623fbb793dac07f",
  "/js/finance/format.js?release=20261219-aeris-task52-motion": "51a979e254e421b11b900da64e29b5ace35c6c944ae6ba1d9a45cfe99a9a2aa2",
  "/js/tools/digest-worker.js?release=20261219-aeris-task52-motion": "80deee64a991a1fcd8b2c0136f51ca603b5617ebee954f3311a18bc6a5d53741",
  "/js/language/wrong-review.js?release=20261219-aeris-task52-motion": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task52-motion": "0216f08351e1032774f970cf3b56eb6134f0124013269a26759a3fdc940138a7",
  "/js/finance/money.js?release=20261219-aeris-task52-motion": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261219-aeris-task52-motion": "e05049b3352c52c03fe8bd4a8c50d63907aab8cbdbaadc065dd4c8da0b58b760",
  "/js/account/policy-page.js?release=20261219-aeris-task52-motion": "4e128e9f74338c0fb8fd126f6e2dae7b6a58d1058b9d56271b2358cb418a59a1",
  "/js/account/policy-version.js?release=20261219-aeris-task52-motion": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261219-aeris-task52-motion": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261219-aeris-task52-motion": "7837b6c3027ec2a6eccfabf2dfc69c724c098dec798653a8b0a5ad6edd247dbf",
  "/js/core/home-preferences.js?release=20261219-aeris-task52-motion": "c8dc41805905da4a30c41994605965045d2401fa90a50e00773ff4aefce0fa1f",
  "/js/core/home-floating.js?release=20261219-aeris-task52-motion": "8767cbbe11111f595e708fc311e4df84b949082ef409468bef728e57858f3f5f",
  "/js/tools/room-store.js?release=20261219-aeris-task52-motion": "2078b58d74930598cde24f2366861d620621516ac2a69fe361063ca65df23442",
  "/js/tools/room-client.js?release=20261219-aeris-task52-motion": "b7344451f83d866ee7e5cacc206ef54db0a2210b725e747ad323668bfa029965",
  "/js/tools/room-crypto.js?release=20261219-aeris-task52-motion": "fb661a9fe29244cd7afef7e5ed78cb88fe64ba37f649e7d6d268263c03eeede7",
  "/js/tools/room-media.js?release=20261219-aeris-task52-motion": "01197a480f237a339172347d52c72974dba062161c0eeb3744e763d42ab55d96",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task52-motion": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261219-aeris-task52-motion": "7e6f3c5c5054eb0d59f7dd78602a8570a87e1991e592b46022e5845bd0c8cea0",
  "/js/language/study-plan.js?release=20261219-aeris-task52-motion": "58a35b65267bab047b5a18267f7fe5dd524afe74ccd5063bca1a7af1c20695af",
  "/js/language/study-planner-view.js?release=20261219-aeris-task52-motion": "f96f7a280fef22a9660ba35cdd0745fa29baf0208898325befd01dcdfc195649",
  "/js/tools/share-viewer.js?release=20261219-aeris-task52-motion": "0ffbddb5d3d635bf08c4efefbede99c612badc7e605cbe20a4f1eb4634e348ee",
  "/share-entry.js?release=20261219-aeris-task52-motion": "46fee0e0484be82892215f3d9a276c779f3a2de9a8d0efe850ec3076653827dc",
  "/js/language/pk.js?release=20261219-aeris-task52-motion": "5dfd05bac04fc407c8ddd8dc1981e98047ccd32f9685f78290ec024954e5a35e",
  "/js/tools/workflow-rule.js?release=20261219-aeris-task52-motion": "321d073b5e9cde0893753de35bfdd1f30a1650920be2f3715a3d978120c5afc3",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task52-motion": "b74cf21ab60963f3ef992643fb9c4ba6981e9f53e4136887c55e5fad1f641df9",
  "/js/account/event-copy.js?release=20261219-aeris-task52-motion": "feebe77688e9c945cf5482240f6c95da22e442116da99ceb2dd34fe7f14ff745",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task52-motion": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261219-aeris-task52-motion": "04acf6668035557d9071b6392af6f46ee1760d3e2d72aeb72744ffc00c868ab3",
  "/js/core/messages.js?release=20261219-aeris-task52-motion": "01a2e8023836a7e90c4230feca369057a312b1b9b461aa3464a87da9c2d7a440",
  "/js/core/language-preference.js?release=20261219-aeris-task52-motion": "54ff0a1adf6b3c47d6403dc11950bfc0a1226d64c902178eecdfc59b677bf25c",
  "/js/core/i18n.js?release=20261219-aeris-task52-motion": "8f1af855e5fefbe5e64dbf5db904504209fe65d447cab506fc83a295464d805c",
  "/js/account/backup-envelope.js?release=20261219-aeris-task52-motion": "0879e991e445128d292d152bfcd504119b8b4d83dc18e3df08adde23de03215c",
  "/js/account/security-copy.js?release=20261219-aeris-task52-motion": "1445677bdc063f198f8065d33f57f48269265ac9112e3f7f821f132d76264449",
  "/js/account/site-messages.js?release=20261219-aeris-task52-motion": "bb220cee9f831a89bebfacb02ede08ad1e601b040562e051ea6175b9e47315a9",
  "/js/admin/console.js?release=20261219-aeris-task52-motion": "8fc38d97666aa270e3add93a771153c369c1f4f117c2b971b8b3c328b477fb07",
  "/js/core/html.js?release=20261219-aeris-task52-motion": "2e58d0cc769cae7239a37731fe7bae080503b4fb7df170d97cf2704f46c60944",
  "/js/core/messages/access.js?release=20261219-aeris-task52-motion": "6816e2b9830e761e88e72029b77e4834a15a09cde843c15969c13d86c18baf73",
  "/js/core/messages/admin.js?release=20261219-aeris-task52-motion": "13c6189cda1c38446f0839ad2c1e76e9c6cade9d632309835cd78c5d57b31d48",
  "/js/core/messages/checkout.js?release=20261219-aeris-task52-motion": "5e2762813e0e95a0b8cd730fec12730617a119958306df68bbb204176be82985",
  "/js/core/messages/extensions.js?release=20261219-aeris-task52-motion": "b398fc3de36ada2475fd1d85a21e808bce847b5a471c234ef4dcf65571fa3fcd",
  "/js/core/messages/journey.js?release=20261219-aeris-task52-motion": "118b1b8878b5e4d60ecb7f8c94ea58470ba8fddbd0e396ef5ab03c38e04849fc",
  "/js/core/messages/navigation.js?release=20261219-aeris-task52-motion": "56166e98e0516cef8d28ac4eec7d119fd1e7f7f772b61c70e05a7d4d469d117f",
  "/js/core/messages/operations.js?release=20261219-aeris-task52-motion": "7845067f59a326baa6480e59c3f018fe5a5d0c1da148c5bb550d6f0ea0faf8d5",
  "/js/core/messages/practice.js?release=20261219-aeris-task52-motion": "136df74b293c71699556e4211049c876966f087e9a387dc284a79c14cf53ae1c",
  "/js/core/messages/records.js?release=20261219-aeris-task52-motion": "dc14ba486e8da5bd2ae11b69e610475dbcf328f2ecf05adcb036dd277dad070a",
  "/js/core/messages/toolbox.js?release=20261219-aeris-task52-motion": "54ee3bc0d38f95e6c06665525a940e966d6713188f1e2308e5d9ff297ce310a6",
  "/js/core/messages/validation.js?release=20261219-aeris-task52-motion": "742ab63aaccb4b5a4042e1081d3791c67a036d203a57bbf56af35f918d3a5e2f",
  "/js/core/offline-recovery.js?release=20261219-aeris-task52-motion": "0d17f4507a49eeac9669c225f493f4b62de43bf7ce72f1f4284266e5c6996323",
  "/js/core/product-feedback.js?release=20261219-aeris-task52-motion": "5089de73b852354a43e4ab263ef06088e838f0ec74e5022a0842681d46434867",
  "/js/core/public-trial.js?release=20261219-aeris-task52-motion": "e0b156d660ed357891ca848ad7826a12eae00a367abe1c7976eb25c3ca1cef72",
  "/js/core/release-notes.js?release=20261219-aeris-task52-motion": "c456e5107f9d580d9e477dadf715e4ecdad03d333c8c1de3c7d4d36a75901c57",
  "/js/finance/ledger-model.js?release=20261219-aeris-task52-motion": "8ff1d225752c3feb2d641a4755a3cf4d9666bba49ea935649874fc267d1888bc",
  "/js/language/practice.js?release=20261219-aeris-task52-motion": "5663a7cd15671a29b9af025dbbddd4c6bd3d9419682c3aec40f31a36dcb36860",
  "/js/language/review.js?release=20261219-aeris-task52-motion": "8b7dab7ed482eb105ab6b2c4a12996e4b69d234c299458514f75791d32391366",
  "/js/language/session-storage.js?release=20261219-aeris-task52-motion": "a6005ef534dba7ae3c71032fb5c059ef26e0a0474bbb242aabb9a5c5162054fd",
  "/js/language/study-dashboard.js?release=20261219-aeris-task52-motion": "920dc75003d8d79abdb3d726cf6bbf4d1e217e2f9df581f823d16eeb22d76c5b",
  "/js/language/sync-controller.js?release=20261219-aeris-task52-motion": "7a842eea88ddeda4ccc74900aed8791d1d2ca893cda47ce2633981669d0e8b30",
  "/js/membership/checkout.js?release=20261219-aeris-task52-motion": "1418c86feee47add95f80d2772ecc7c149d7cffac2da64b664fabdb61774ea42",
  "/js/tools/file-image-view.js?release=20261219-aeris-task52-motion": "d7d345a98d48e5a71693e850b5e625f9d50e41bc5aa027f8ada31f5f1652a8fb",
  "/js/tools/random-view.js?release=20261219-aeris-task52-motion": "cf5c41e97c242030595f3b8ccf8d82dca2b9e125e22543eb1373d2bbd369123e",
  "/js/tools/text-view.js?release=20261219-aeris-task52-motion": "950551ac35c32dc17feac178b0c886655e372b20dfd2754939cd63acdd80296e",
  "/js/tools/workflow-edges.js?release=20261219-aeris-task52-motion": "73ce3410cb61fb2ddc09f252eff3d346c798ecdf8279d1c83cc2df5c4e91b748",
  "/js/tools/workflow-input.js?release=20261219-aeris-task52-motion": "6bc75ef24d14fbd568bb459ea07d794d879605553869ba319888389b985c83de",
  "/js/tools/workflow-output.js?release=20261219-aeris-task52-motion": "4219830066b4391ca7f7a67036c3f407c183b1b8285b611ab543d3b42e59e7dd",
  "/js/tools/workflow-runner.js?release=20261219-aeris-task52-motion": "06036f3a9718e1d7aff3fb083db27be63f794162d9c279e9fdb6e83c2dbc5889",
  "/js/tools/workflow-schema.js?release=20261219-aeris-task52-motion": "f69f747aac8eb4602a489cdc9e08a2ee6b09d0f8969ad01c707c4fd3b56ebf90",
  "/js/transfer/queue.js?release=20261219-aeris-task52-motion": "806ad0e094c879242b7b4be97f598c39d5021e516e8b2b9712c8f5e8da96c5ca",
  "/js/core/entry-guard.js?release=20261219-aeris-task52-motion": "c7b18569fbbbd0ef79ce1fc90671ff36eadc0c82daf6a8c24b6c78935a26fc17",
  "/assets/knowledge.css?release=20261219-aeris-task52-motion": "7215540826736af0699450ebde1641a5a97c9c24a6e4b4046afc60bbe7a58ec7",
  "/assets/curriculum.css?release=20261219-aeris-task52-motion": "6c1311a82a9d6bcd95eb388d855ed63777b057e18ccfda58d94378a975952285",
  "/assets/profile.css?release=20261219-aeris-task52-motion": "832612419e4af339c82b60637f2c9db88fefdd3e36ba762f00c3a951ed122740"
});
const PUBLICATION_HASH = "74193017afe9b0c19fe16f9cef565cf3b55e4d93ff6268e66143e7048577ed15";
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
