const CACHE = "wyj-shell-20261219-aeris-task66-cards-es-modules";
const RELEASE = "20261219-aeris-task66-cards";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261219-aeris-task66-cards",
  "/product-ui.css?release=20261219-aeris-task66-cards",
  "/design-system.css?release=20261219-aeris-task66-cards",
  "/public-experience.css?release=20261219-aeris-task66-cards",
  "/workspace-experience.css?release=20261219-aeris-task66-cards",
  "/spatial-experience.css?release=20261219-aeris-task66-cards",
  "/changelog.js?release=20261219-aeris-task66-cards",
  "/learning-sync.js?release=20261219-aeris-task66-cards",
  "/app.js?release=20261219-aeris-task66-cards",
  "/js/core/api.js?release=20261219-aeris-task66-cards",
  "/js/core/changelog.js?release=20261219-aeris-task66-cards",
  "/js/core/capabilities.js?release=20261219-aeris-task66-cards",
  "/js/core/config.js?release=20261219-aeris-task66-cards",
  "/js/core/router.js?release=20261219-aeris-task66-cards",
  "/js/core/session.js?release=20261219-aeris-task66-cards",
  "/js/core/storage.js?release=20261219-aeris-task66-cards",
  "/js/core/ui.js?release=20261219-aeris-task66-cards",
  "/js/core/design-system.js?release=20261219-aeris-task66-cards",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task66-cards",
  "/js/core/download.js?release=20261219-aeris-task66-cards",
  "/js/core/perf.js?release=20261219-aeris-task66-cards",
  "/js/core/motion.js?release=20261219-aeris-task66-cards",
  "/js/core/keyed-list.js?release=20261219-aeris-task66-cards",
  "/js/core/public-experience.js?release=20261219-aeris-task66-cards",
  "/favicon.ico?release=20261219-aeris-task66-cards",
  "/assets/brand/favicon-32.png?release=20261219-aeris-task66-cards",
  "/assets/brand/apple-touch-icon.png?release=20261219-aeris-task66-cards",
  "/assets/brand/aeris-maskable-512.png?release=20261219-aeris-task66-cards",
  "/assets/brand/aeris-lockup.png?release=20261219-aeris-task66-cards",
  "/icon-192.png?release=20261219-aeris-task66-cards",
  "/icon-512.png?release=20261219-aeris-task66-cards",
  "/js/finance/app.js?release=20261219-aeris-task66-cards",
  "/js/finance/candidates.js?release=20261219-aeris-task66-cards",
  "/js/finance/disclosure.js?release=20261219-aeris-task66-cards",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task66-cards",
  "/js/transfer/app.js?release=20261219-aeris-task66-cards",
  "/js/transfer/updates.js?release=20261219-aeris-task66-cards",
  "/js/language/achievements.js?release=20261219-aeris-task66-cards",
  "/js/language/history.js?release=20261219-aeris-task66-cards",
  "/js/language/pdf.js?release=20261219-aeris-task66-cards",
  "/js/language/mastery.js?release=20261219-aeris-task66-cards",
  "/js/language/mastery-state.js?release=20261219-aeris-task66-cards",
  "/js/language/mastery-journal.js?release=20261219-aeris-task66-cards",
  "/js/language/quiz.js?release=20261219-aeris-task66-cards",
  "/js/language/speech.js?release=20261219-aeris-task66-cards",
  "/js/language/speech-rate.js?release=20261219-aeris-task66-cards",
  "/js/language/sync-adapter.js?release=20261219-aeris-task66-cards",
  "/js/language/wrong-book.js?release=20261219-aeris-task66-cards",
  "/js/membership/account.js?release=20261219-aeris-task66-cards",
  "/js/membership/plans.js?release=20261219-aeris-task66-cards",
  "/js/membership/recharge.js?release=20261219-aeris-task66-cards",
  "/js/admin/formatters.js?release=20261219-aeris-task66-cards",
  "/tools.js?release=20261219-aeris-task66-cards",
  "/js/tools/catalog.js?release=20261219-aeris-task66-cards",
  "/js/tools/file.js?release=20261219-aeris-task66-cards",
  "/js/tools/image.js?release=20261219-aeris-task66-cards",
  "/js/tools/random.js?release=20261219-aeris-task66-cards",
  "/js/tools/runner.js?release=20261219-aeris-task66-cards",
  "/js/tools/temporary.js?release=20261219-aeris-task66-cards",
  "/js/tools/text.js?release=20261219-aeris-task66-cards",
  "/workflows.js?release=20261219-aeris-task66-cards",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261219-aeris-task66-cards",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261219-aeris-task66-cards", "/js/core/feature-console.js?release=20261219-aeris-task66-cards");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261219-aeris-task66-cards");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261219-aeris-task66-cards");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261219-aeris-task66-cards", "/js/core/home-widget-data.js?release=20261219-aeris-task66-cards");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261219-aeris-task66-cards");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261219-aeris-task66-cards", "/js/core/parked-rows.js?release=20261219-aeris-task66-cards", "/js/core/dashboard.js?release=20261219-aeris-task66-cards", "/js/finance/format.js?release=20261219-aeris-task66-cards", "/js/tools/digest-worker.js?release=20261219-aeris-task66-cards");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261219-aeris-task66-cards",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task66-cards",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261219-aeris-task66-cards"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261219-aeris-task66-cards", "/js/account/policy-page.js?release=20261219-aeris-task66-cards", "/js/account/policy-version.js?release=20261219-aeris-task66-cards", "/js/account/password-policy.js?release=20261219-aeris-task66-cards", "/js/account/password-fields.js?release=20261219-aeris-task66-cards"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261219-aeris-task66-cards", "/js/core/home-floating.js?release=20261219-aeris-task66-cards"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261219-aeris-task66-cards",
  "/js/tools/room-client.js?release=20261219-aeris-task66-cards",
  "/js/tools/room-crypto.js?release=20261219-aeris-task66-cards",
  "/js/tools/room-media.js?release=20261219-aeris-task66-cards",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task66-cards",
  "/js/tools/room.js?release=20261219-aeris-task66-cards",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261219-aeris-task66-cards",
  "/js/language/study-planner-view.js?release=20261219-aeris-task66-cards",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261219-aeris-task66-cards",
  "/share-entry.js?release=20261219-aeris-task66-cards",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261219-aeris-task66-cards"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261219-aeris-task66-cards",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task66-cards",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261219-aeris-task66-cards",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task66-cards",
  "/js/core/locale.js?release=20261219-aeris-task66-cards",
  "/js/core/messages.js?release=20261219-aeris-task66-cards",
  "/js/core/language-preference.js?release=20261219-aeris-task66-cards",
  "/js/core/i18n.js?release=20261219-aeris-task66-cards",
];
const TASK54_SHELL = [
  "/js/account/backup-envelope.js?release=20261219-aeris-task66-cards",
  "/js/account/security-copy.js?release=20261219-aeris-task66-cards",
  "/js/account/site-messages.js?release=20261219-aeris-task66-cards",
  "/js/admin/console.js?release=20261219-aeris-task66-cards",
  "/js/core/html.js?release=20261219-aeris-task66-cards",
  "/js/core/messages/features.js?release=20261219-aeris-task66-cards",
  "/js/core/messages/operations.js?release=20261219-aeris-task66-cards",
  "/js/core/messages/services.js?release=20261219-aeris-task66-cards",
  "/js/core/messages/workspace.js?release=20261219-aeris-task66-cards",
  "/js/core/offline-recovery.js?release=20261219-aeris-task66-cards",
  "/js/core/product-updates.js?release=20261219-aeris-task66-cards",
  "/js/core/public-trial.js?release=20261219-aeris-task66-cards",
  "/js/finance/ledger-model.js?release=20261219-aeris-task66-cards",
  "/js/language/practice.js?release=20261219-aeris-task66-cards",
  "/js/language/review.js?release=20261219-aeris-task66-cards",
  "/js/language/session-storage.js?release=20261219-aeris-task66-cards",
  "/js/language/study-dashboard.js?release=20261219-aeris-task66-cards",
  "/js/language/sync-controller.js?release=20261219-aeris-task66-cards",
  "/js/membership/checkout.js?release=20261219-aeris-task66-cards",
  "/js/tools/file-image-view.js?release=20261219-aeris-task66-cards",
  "/js/tools/random-view.js?release=20261219-aeris-task66-cards",
  "/js/tools/text-view.js?release=20261219-aeris-task66-cards",
  "/js/tools/workflow-edges.js?release=20261219-aeris-task66-cards",
  "/js/tools/workflow-io.js?release=20261219-aeris-task66-cards",
  "/js/tools/workflow-runner.js?release=20261219-aeris-task66-cards",
  "/js/transfer/queue.js?release=20261219-aeris-task66-cards",
];
const TASK57_SHELL = [
  "/js/core/entry-guard.js?release=20261219-aeris-task66-cards",
  "/assets/knowledge.css?release=20261219-aeris-task66-cards",
  "/assets/curriculum.css?release=20261219-aeris-task66-cards",
  "/assets/profile.css?release=20261219-aeris-task66-cards",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL, ...TASK54_SHELL, ...TASK57_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "f337e778a732ff623adae42470bd728a02d21d6cc01ce85dcf7b582d56b65b39",
  "/index.html": "f337e778a732ff623adae42470bd728a02d21d6cc01ce85dcf7b582d56b65b39",
  "/styles.css?release=20261219-aeris-task66-cards": "cb4dad7abefb9fbf6af98fd4777b810d191c4bb34cea4fda0b5e8378838e217e",
  "/product-ui.css?release=20261219-aeris-task66-cards": "f0f79ff3c9d7bbb92d9bc6fc81969f1080e4a73b5c9e9ec4dd87bf0eec45b18e",
  "/design-system.css?release=20261219-aeris-task66-cards": "a9fd3c982b960bcd1d3f773237e45c4a240ead20abf3375e2449c7c73cac6822",
  "/public-experience.css?release=20261219-aeris-task66-cards": "2535d483b0be92884dd4b8f590d5a6f3edc0b2796da24337b123c64be595b77c",
  "/workspace-experience.css?release=20261219-aeris-task66-cards": "d4b8991857ec03941b2939934891f00ae5127541e29fd6e45553f3006e043f71",
  "/spatial-experience.css?release=20261219-aeris-task66-cards": "58a8c0c0dc1a823db654f3f7b6b885b2a75e5032411ed51b779f7bb3b12927f4",
  "/changelog.js?release=20261219-aeris-task66-cards": "e998d5b76eb8607b80846a7cd7675179d25cf58798a08766818c4b7aa8f6a1bf",
  "/learning-sync.js?release=20261219-aeris-task66-cards": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261219-aeris-task66-cards": "6988809fb14098c2b3535fd457f485f9258740f891248a86660df3a362ca17c8",
  "/js/core/api.js?release=20261219-aeris-task66-cards": "ac7b767a09a88ca26a0f8ec35cde4265bf804de0d5afb0d7c039911c31377956",
  "/js/core/changelog.js?release=20261219-aeris-task66-cards": "398afea48016fd6dbcb4daa6c8af53f6233a3a73d1b5bf79f6e311994e598fd9",
  "/js/core/capabilities.js?release=20261219-aeris-task66-cards": "2821fe3d52d028884395ebac38b4ef216ba3664bf5e5edfc54b77f32d34fdc3e",
  "/js/core/config.js?release=20261219-aeris-task66-cards": "2f47d17a768c69849807253ccb5497c5bfe91a9748eba3e97cd20b4da7a9991f",
  "/js/core/router.js?release=20261219-aeris-task66-cards": "706e76374c3253686669233aba056caf3052bd44a37f0250e67ae87e3f968bbb",
  "/js/core/session.js?release=20261219-aeris-task66-cards": "500eb607ec6447268a02d964820ad982adededf7b4afb5da76cb6f898989459c",
  "/js/core/storage.js?release=20261219-aeris-task66-cards": "7664405f05a7a592800d389fb5784996390626578d4961b10c6158056187e959",
  "/js/core/ui.js?release=20261219-aeris-task66-cards": "b44c1de89d9d242f90bc040eec1305e3ff3c543bd23612e761983212121bd30e",
  "/js/core/design-system.js?release=20261219-aeris-task66-cards": "074161fac636063108aa237b1812a3ccd8deb37a281d21aaf6468c887ec59e80",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task66-cards": "219894050f5afbc88f3284703988b292df48810b3665424339a4cf614e5baacb",
  "/js/core/download.js?release=20261219-aeris-task66-cards": "11f706e7074ddc8d921adbfa309bf19de94ade1b9f140d272858ef7b55e7d283",
  "/js/core/perf.js?release=20261219-aeris-task66-cards": "4e4c558260c3fc8deb8955f07f61af8639a9f3f03ca42696263ed3a4b3036b7e",
  "/js/core/motion.js?release=20261219-aeris-task66-cards": "1be7cf9ae4dbe65b6e2fd2da047c0eb6c5820403e7f9d5860d0c1299d5672cc7",
  "/js/core/keyed-list.js?release=20261219-aeris-task66-cards": "e2769fd1d6031b9c0f6a38842653f0f4deb8474878a93167fb78ef950cbd60ea",
  "/js/core/public-experience.js?release=20261219-aeris-task66-cards": "8f78447cfcb9911c9c340669b417b617df6cd6d43502f3b38e2a0af7ad6691a2",
  "/js/finance/app.js?release=20261219-aeris-task66-cards": "69789e261174e46d9e49fbe1e4cd1a14072869ffa4bfe6648344d3202c03e1ca",
  "/js/finance/candidates.js?release=20261219-aeris-task66-cards": "6380b75a456ed5886fb14adb63587219eaea4a8146648d7726888e95c1b3a5de",
  "/js/finance/disclosure.js?release=20261219-aeris-task66-cards": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task66-cards": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261219-aeris-task66-cards": "6743e247930c64849aa9826ec4c1bf9d66f474dbc7294be613bb3a5c7d3a00a2",
  "/js/transfer/updates.js?release=20261219-aeris-task66-cards": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261219-aeris-task66-cards": "daaa6aab94a8883f6a10ba0df5ae86b8b12b2ed03103690d6d27725feb88d8dc",
  "/js/language/history.js?release=20261219-aeris-task66-cards": "2d97f650b9f39250e6e4f560a155ea360395b0371274802e905428fd51df732f",
  "/js/language/pdf.js?release=20261219-aeris-task66-cards": "2789ad83f5c06169c6bfb5f810e72dbaa52a2ce1ec9d08788fe2c634f3a8c298",
  "/js/language/mastery.js?release=20261219-aeris-task66-cards": "840908ca96790f84340d7569587273c84ef3de3117f2b6a6700f5420bdcdc83e",
  "/js/language/mastery-state.js?release=20261219-aeris-task66-cards": "1dc6bae0e1cef41c48f96fd28fb8fd79011d8952d09c13548ad50cb50be7c215",
  "/js/language/mastery-journal.js?release=20261219-aeris-task66-cards": "7d4fba8efae3d4a107b8800026bea41a26ef69fbf5dd3c5da555ad9e94266d29",
  "/js/language/quiz.js?release=20261219-aeris-task66-cards": "7803a3bf99fbc16e916b353f6dd9256ba63a6d880977df2948c35f9f04208dce",
  "/js/language/speech.js?release=20261219-aeris-task66-cards": "4f8e5e72f7523b58d6eb566b891369613f9d2e37ba3b5b0d4b10dbea87347ea7",
  "/js/language/speech-rate.js?release=20261219-aeris-task66-cards": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261219-aeris-task66-cards": "3dd6a5e320b984274082624ed8f34c31edf26394f68ee67d287bb1721213474d",
  "/js/language/wrong-book.js?release=20261219-aeris-task66-cards": "45de57acff4ea640c67ccb9ca58866f08e6e268ed48e51a315c2b8ce0ef0efbc",
  "/js/membership/account.js?release=20261219-aeris-task66-cards": "0ba2ceced19dd145d7ecc473af39e4b0ef0375490e96fb2b2ff5e3ebc7d2ead0",
  "/js/membership/plans.js?release=20261219-aeris-task66-cards": "adfa7ae52124bd6ad64bb7725b46c2290f2668662e354ce6d43b9b5e508f2329",
  "/js/membership/recharge.js?release=20261219-aeris-task66-cards": "5afb66896e52016c3d6c4edbc0ec13ffc2f680dea5b90f94775736715e910cc8",
  "/js/admin/formatters.js?release=20261219-aeris-task66-cards": "ad12052829a3f49805f7698900eec7cbae3f2da13ddb78c867bafd623e700c86",
  "/tools.js?release=20261219-aeris-task66-cards": "4f19eca6465e243e488b4c68a7a3f7f6ceb6189e49b1c3450967554ec05a33e1",
  "/js/tools/catalog.js?release=20261219-aeris-task66-cards": "75f074a1ad4ab624c126fc762d8eafd807f24531e63c402f31c0c8e06395d395",
  "/js/tools/file.js?release=20261219-aeris-task66-cards": "a096d5b30ea4d7fde1896fcc39b47cbc98a48a1f0cf0e1147c0df0d98d3ecadf",
  "/js/tools/image.js?release=20261219-aeris-task66-cards": "d638c0c0e8b876c74cc1755391f0778414d5e04d8ecf981b7843d0a113845feb",
  "/js/tools/random.js?release=20261219-aeris-task66-cards": "ef484145acadc51357dc88e8004049a4b40772cc13e39592720ce5eef616d7f2",
  "/js/tools/runner.js?release=20261219-aeris-task66-cards": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261219-aeris-task66-cards": "c226e7f5ce256961c94f5f179c4468e97f89ae250c9705095029c0bf2aaccf1c",
  "/js/tools/text.js?release=20261219-aeris-task66-cards": "2a8fe22e1509d198f6becf42a656b465747f6369a9c2784e29606b8c6b217bf4",
  "/workflows.js?release=20261219-aeris-task66-cards": "ae0beeee19d58fd4c71c2b3c48aa7de710d9dd05ac094d75bb5a69de4e24aa84",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261219-aeris-task66-cards": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261219-aeris-task66-cards": "e4f8790a169de4e7b71401d9254fe50b0a1a1c74e8a0bda3b41026b931bb1de1",
  "/js/core/feature-console.js?release=20261219-aeris-task66-cards": "cc5db18be61f6f83fd5e9d59f709e6c6ec619b65163e00dd5eb708c84d29c960",
  "/js/core/startup.js?release=20261219-aeris-task66-cards": "ad5db018652b79d974c4590f963d39944df4e980d2c7e449378ef0d901894aed",
  "/js/core/home-widget-layout.js?release=20261219-aeris-task66-cards": "409fe039116b7e1c923a0c705a874824b654f0f84b2db0131bb7a7c44e410964",
  "/js/core/home-widgets.js?release=20261219-aeris-task66-cards": "4b5aaded195e33b9941fef4699b74622beb61f1a555954b03eaf38bcf7632a4a",
  "/js/core/home-widget-data.js?release=20261219-aeris-task66-cards": "b6d3918da1401eb4be9429c42f8ef749f27cf2a18f619e535c8592cadcc65b01",
  "/js/transfer/upload-part.js?release=20261219-aeris-task66-cards": "f4acfe2267a1fbe55e4b4c6673b959167555705ffb0bb67804ae1b4b481b4d20",
  "/js/core/lazy-controller.js?release=20261219-aeris-task66-cards": "05e1e819793b8230383baf3e10cc21ea3a777f94845389f411500fbfdf1695fd",
  "/js/core/parked-rows.js?release=20261219-aeris-task66-cards": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261219-aeris-task66-cards": "5822ad0bd974825668617e70353869d05a4fad4a18c55d435425df8c44820692",
  "/js/finance/format.js?release=20261219-aeris-task66-cards": "3c8fa64faf905fe43ed648497f450c27e6de4a20e18370188dcc68161e3333db",
  "/js/tools/digest-worker.js?release=20261219-aeris-task66-cards": "a4deb83b4c5fed7f4a979d0e128297f109bf44c734846b3a1d97d5ce4fc59cbf",
  "/js/language/wrong-review.js?release=20261219-aeris-task66-cards": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task66-cards": "1912096944a53f8661b340e88786cfa04aa96cd4d44f95720007278ece183fb4",
  "/js/finance/money.js?release=20261219-aeris-task66-cards": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261219-aeris-task66-cards": "cf332fb69c54432339bfa302a1e80b5535375ad6c3d47e1c4924198f913a4388",
  "/js/account/policy-page.js?release=20261219-aeris-task66-cards": "1c4bc9a410b7361473c4accb3004c1ece6a0727822a9ec45b13f1a96616fa9b7",
  "/js/account/policy-version.js?release=20261219-aeris-task66-cards": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261219-aeris-task66-cards": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261219-aeris-task66-cards": "8249690e10ab31399ec47334f7a962a2dfee1da0719bb60af3db5c0585cd9ebb",
  "/js/core/home-preferences.js?release=20261219-aeris-task66-cards": "e050ba7f4a2155138a7ac5361e0fd83a46e31ece287b02a759e1adbb761d6064",
  "/js/core/home-floating.js?release=20261219-aeris-task66-cards": "d2f6568ea161813edf02bb91aea79a33a40b3284bb816b43b725e6c45e578e61",
  "/js/tools/room-store.js?release=20261219-aeris-task66-cards": "8bc2937031f701e6246e14c6a75c2df2f0b015144428a8b960bafc1436c78e5a",
  "/js/tools/room-client.js?release=20261219-aeris-task66-cards": "a15df11dc6e5acfced695e060e405e2a400a339b4852f8c6e59cbf11e4d0fe98",
  "/js/tools/room-crypto.js?release=20261219-aeris-task66-cards": "b82485fc382b7b6474cbd09a93bd762e154db9e408c2a877dbd672c791bfcd0d",
  "/js/tools/room-media.js?release=20261219-aeris-task66-cards": "484de8937d794ff057c9480f43baad38ddb8938d3a1900f59f794a49a8effb06",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task66-cards": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261219-aeris-task66-cards": "9886f0203eb098dede8e34e593dc75f3a96ff02fc295794a58d93b2fc7b840fb",
  "/js/language/study-plan.js?release=20261219-aeris-task66-cards": "714903f2f96f12e3ee625350d907846a1809b2af571fb6fbcc6aebc69f747587",
  "/js/language/study-planner-view.js?release=20261219-aeris-task66-cards": "f54dd1be90f0bd6f00cc6d30d1fae4afca9ba55f7a5629f6a878b39493bb0463",
  "/js/tools/share-viewer.js?release=20261219-aeris-task66-cards": "bb857060e34a27035ffee8473a583805c7e10f88769436b8eed42c5d63ed802a",
  "/share-entry.js?release=20261219-aeris-task66-cards": "9f4f8eea6f1082dfa184f46a8dd9ecaa066856f0a743b60caf31cbf9245b9aa2",
  "/js/language/pk.js?release=20261219-aeris-task66-cards": "5979cf056784da9a348cf1780865645b6facaa5082be859aa88e571cedc34b87",
  "/js/tools/workflow-rule.js?release=20261219-aeris-task66-cards": "699df068a4fa55b73fc7d1fa374479d7b18d80c64addabd751e9b76ed9c83467",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task66-cards": "e8570defd51ce9a8b74f433ead802a9d725516992e5d9be02a1deafe05601e18",
  "/js/account/event-copy.js?release=20261219-aeris-task66-cards": "7a1f225dbbb98758d1c1fc99d0a083a95a9f9a0e8701e39ebd38b80801b7c970",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task66-cards": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261219-aeris-task66-cards": "04acf6668035557d9071b6392af6f46ee1760d3e2d72aeb72744ffc00c868ab3",
  "/js/core/messages.js?release=20261219-aeris-task66-cards": "b4a7360e373c1b06aca4588962fa8d897641f646ef3391165e3c20dec5598ca4",
  "/js/core/language-preference.js?release=20261219-aeris-task66-cards": "fa91c22fec060ee1e13378d8581c03f32a79feeabe1b042d1affb829df1a34d4",
  "/js/core/i18n.js?release=20261219-aeris-task66-cards": "09c599785839f82ac827d542fc09dea0a0160cbe20fca99a5f31bcffe44b6577",
  "/js/account/backup-envelope.js?release=20261219-aeris-task66-cards": "b7700a9cf89c11119491fbff619fce5c453d8e55325a84ffd02bf8b45f7a48c2",
  "/js/account/security-copy.js?release=20261219-aeris-task66-cards": "448e4aefe4e06495148a23f7a4849207d87a2181542c01b08e1937f0caf7dcc7",
  "/js/account/site-messages.js?release=20261219-aeris-task66-cards": "c403938352f94315b83267bfa9cd13a2775e11ead547c5b5cf9975714d8c820c",
  "/js/admin/console.js?release=20261219-aeris-task66-cards": "939b090a954fd10f87400373ba159a37e186a48504b498be2f4219fd7d66041d",
  "/js/core/html.js?release=20261219-aeris-task66-cards": "2e58d0cc769cae7239a37731fe7bae080503b4fb7df170d97cf2704f46c60944",
  "/js/core/messages/features.js?release=20261219-aeris-task66-cards": "809fbd110a91f55c7fe8be23eb02fca1ed63636b715141202d5f37c89c56d619",
  "/js/core/messages/operations.js?release=20261219-aeris-task66-cards": "bc288856ca026909514553476d07c364eed08069662d575aa03b0308426694b6",
  "/js/core/messages/services.js?release=20261219-aeris-task66-cards": "5e0fce1b47c9bb2fc13e22113b3dc1708b85e81168cdf51aca1485ad7ff31025",
  "/js/core/messages/workspace.js?release=20261219-aeris-task66-cards": "e0f7ae85a9a984f506a5b85eee0c6ed96de0eb3d45f5b281aa2a62697c0da597",
  "/js/core/offline-recovery.js?release=20261219-aeris-task66-cards": "25d8c4818d61a060ebfdc818a0052a4b90d6dfe3fc7d86a46e72ebd2bdd0f613",
  "/js/core/product-updates.js?release=20261219-aeris-task66-cards": "1f351d5c43c32d15e32fb6eda36708f2b6a6c8d02ad165c4e8a2660e3383c8b1",
  "/js/core/public-trial.js?release=20261219-aeris-task66-cards": "46097b5644e5cf544b7fa19e3baf5f1e33bb9e3f2d6caee32f3bacf508604d01",
  "/js/finance/ledger-model.js?release=20261219-aeris-task66-cards": "90d475fa3d1c1fe9f8b3236d571a5b0f06c4773093b94e5090554c8c1b6499c9",
  "/js/language/practice.js?release=20261219-aeris-task66-cards": "bcedd3d48c98e2f1ef087f6b6b1d624a61090552a728fbdcaebcff82de49c643",
  "/js/language/review.js?release=20261219-aeris-task66-cards": "65199c031a813631b3ae0edc7ffcf2ceef1f7b05766e11c77879d4cc9c04d448",
  "/js/language/session-storage.js?release=20261219-aeris-task66-cards": "aaae661bc24da9e82b7b3b77cda7bcc80c10009053710263cbb19cdd9b01c8dd",
  "/js/language/study-dashboard.js?release=20261219-aeris-task66-cards": "52235fa93b11088574a8135900aa0f0ab4aa585c06e772b059ba78d491f757b2",
  "/js/language/sync-controller.js?release=20261219-aeris-task66-cards": "44173d27517376654a7cc4c173db25538a581f32f2e9a1e8bb9ab3940a65eeb8",
  "/js/membership/checkout.js?release=20261219-aeris-task66-cards": "33e7e98b3d4680747214edbf0f258e028b411c54c6428b4f2efc428080388920",
  "/js/tools/file-image-view.js?release=20261219-aeris-task66-cards": "c8b8ebc31fe0dfd3d302b60c94e6d86fd47bddaf1bd346e5670e4b6a322a23a0",
  "/js/tools/random-view.js?release=20261219-aeris-task66-cards": "46e9d8d7e1815378e12bf10f367a40691551c57d1087103193f3d7fd7de3ce0b",
  "/js/tools/text-view.js?release=20261219-aeris-task66-cards": "0bebacbe6461cae89cef3a54499f0d249314a985bdc14c70e78645917ab9a9f1",
  "/js/tools/workflow-edges.js?release=20261219-aeris-task66-cards": "73ce3410cb61fb2ddc09f252eff3d346c798ecdf8279d1c83cc2df5c4e91b748",
  "/js/tools/workflow-io.js?release=20261219-aeris-task66-cards": "811188f24f3f38f4d2b4eecb0f23a1cc503e9ad58ff6b78ad2a94ce3f12d0d3c",
  "/js/tools/workflow-runner.js?release=20261219-aeris-task66-cards": "abe42a6a0b12d872a8568c5904db86f7981b109bbba13f655665d37ed594aa45",
  "/js/transfer/queue.js?release=20261219-aeris-task66-cards": "806ad0e094c879242b7b4be97f598c39d5021e516e8b2b9712c8f5e8da96c5ca",
  "/js/core/entry-guard.js?release=20261219-aeris-task66-cards": "c7b18569fbbbd0ef79ce1fc90671ff36eadc0c82daf6a8c24b6c78935a26fc17",
  "/assets/knowledge.css?release=20261219-aeris-task66-cards": "7215540826736af0699450ebde1641a5a97c9c24a6e4b4046afc60bbe7a58ec7",
  "/assets/curriculum.css?release=20261219-aeris-task66-cards": "e6bcab389fbaaf72e23a2ecbe04f3a0ea96aa6369e3d0c719e43eae4184c98c4",
  "/assets/profile.css?release=20261219-aeris-task66-cards": "832612419e4af339c82b60637f2c9db88fefdd3e36ba762f00c3a951ed122740"
});
const PUBLICATION_HASH = "d3b53e44d1247ba6e49863173adb16301db393e289cd4d91153b17bbe6711e5e";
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
