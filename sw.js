const CACHE = "wyj-shell-20261219-aeris-task65-pull-refresh-es-modules";
const RELEASE = "20261219-aeris-task65-pull-refresh";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261219-aeris-task65-pull-refresh",
  "/product-ui.css?release=20261219-aeris-task65-pull-refresh",
  "/design-system.css?release=20261219-aeris-task65-pull-refresh",
  "/public-experience.css?release=20261219-aeris-task65-pull-refresh",
  "/workspace-experience.css?release=20261219-aeris-task65-pull-refresh",
  "/spatial-experience.css?release=20261219-aeris-task65-pull-refresh",
  "/changelog.js?release=20261219-aeris-task65-pull-refresh",
  "/learning-sync.js?release=20261219-aeris-task65-pull-refresh",
  "/app.js?release=20261219-aeris-task65-pull-refresh",
  "/js/core/api.js?release=20261219-aeris-task65-pull-refresh",
  "/js/core/changelog.js?release=20261219-aeris-task65-pull-refresh",
  "/js/core/capabilities.js?release=20261219-aeris-task65-pull-refresh",
  "/js/core/config.js?release=20261219-aeris-task65-pull-refresh",
  "/js/core/router.js?release=20261219-aeris-task65-pull-refresh",
  "/js/core/session.js?release=20261219-aeris-task65-pull-refresh",
  "/js/core/storage.js?release=20261219-aeris-task65-pull-refresh",
  "/js/core/ui.js?release=20261219-aeris-task65-pull-refresh",
  "/js/core/design-system.js?release=20261219-aeris-task65-pull-refresh",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task65-pull-refresh",
  "/js/core/download.js?release=20261219-aeris-task65-pull-refresh",
  "/js/core/perf.js?release=20261219-aeris-task65-pull-refresh",
  "/js/core/motion.js?release=20261219-aeris-task65-pull-refresh",
  "/js/core/keyed-list.js?release=20261219-aeris-task65-pull-refresh",
  "/js/core/public-experience.js?release=20261219-aeris-task65-pull-refresh",
  "/favicon.ico?release=20261219-aeris-task65-pull-refresh",
  "/assets/brand/favicon-32.png?release=20261219-aeris-task65-pull-refresh",
  "/assets/brand/apple-touch-icon.png?release=20261219-aeris-task65-pull-refresh",
  "/assets/brand/aeris-maskable-512.png?release=20261219-aeris-task65-pull-refresh",
  "/assets/brand/aeris-lockup.png?release=20261219-aeris-task65-pull-refresh",
  "/icon-192.png?release=20261219-aeris-task65-pull-refresh",
  "/icon-512.png?release=20261219-aeris-task65-pull-refresh",
  "/js/finance/app.js?release=20261219-aeris-task65-pull-refresh",
  "/js/finance/candidates.js?release=20261219-aeris-task65-pull-refresh",
  "/js/finance/disclosure.js?release=20261219-aeris-task65-pull-refresh",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task65-pull-refresh",
  "/js/transfer/app.js?release=20261219-aeris-task65-pull-refresh",
  "/js/transfer/updates.js?release=20261219-aeris-task65-pull-refresh",
  "/js/language/achievements.js?release=20261219-aeris-task65-pull-refresh",
  "/js/language/history.js?release=20261219-aeris-task65-pull-refresh",
  "/js/language/pdf.js?release=20261219-aeris-task65-pull-refresh",
  "/js/language/mastery.js?release=20261219-aeris-task65-pull-refresh",
  "/js/language/mastery-state.js?release=20261219-aeris-task65-pull-refresh",
  "/js/language/mastery-journal.js?release=20261219-aeris-task65-pull-refresh",
  "/js/language/quiz.js?release=20261219-aeris-task65-pull-refresh",
  "/js/language/speech.js?release=20261219-aeris-task65-pull-refresh",
  "/js/language/speech-rate.js?release=20261219-aeris-task65-pull-refresh",
  "/js/language/sync-adapter.js?release=20261219-aeris-task65-pull-refresh",
  "/js/language/wrong-book.js?release=20261219-aeris-task65-pull-refresh",
  "/js/membership/account.js?release=20261219-aeris-task65-pull-refresh",
  "/js/membership/plans.js?release=20261219-aeris-task65-pull-refresh",
  "/js/membership/recharge.js?release=20261219-aeris-task65-pull-refresh",
  "/js/admin/formatters.js?release=20261219-aeris-task65-pull-refresh",
  "/tools.js?release=20261219-aeris-task65-pull-refresh",
  "/js/tools/catalog.js?release=20261219-aeris-task65-pull-refresh",
  "/js/tools/file.js?release=20261219-aeris-task65-pull-refresh",
  "/js/tools/image.js?release=20261219-aeris-task65-pull-refresh",
  "/js/tools/random.js?release=20261219-aeris-task65-pull-refresh",
  "/js/tools/runner.js?release=20261219-aeris-task65-pull-refresh",
  "/js/tools/temporary.js?release=20261219-aeris-task65-pull-refresh",
  "/js/tools/text.js?release=20261219-aeris-task65-pull-refresh",
  "/workflows.js?release=20261219-aeris-task65-pull-refresh",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261219-aeris-task65-pull-refresh",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261219-aeris-task65-pull-refresh", "/js/core/feature-console.js?release=20261219-aeris-task65-pull-refresh");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261219-aeris-task65-pull-refresh");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261219-aeris-task65-pull-refresh");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261219-aeris-task65-pull-refresh", "/js/core/home-widget-data.js?release=20261219-aeris-task65-pull-refresh");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261219-aeris-task65-pull-refresh");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261219-aeris-task65-pull-refresh", "/js/core/parked-rows.js?release=20261219-aeris-task65-pull-refresh", "/js/core/dashboard.js?release=20261219-aeris-task65-pull-refresh", "/js/finance/format.js?release=20261219-aeris-task65-pull-refresh", "/js/tools/digest-worker.js?release=20261219-aeris-task65-pull-refresh");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261219-aeris-task65-pull-refresh",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task65-pull-refresh",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261219-aeris-task65-pull-refresh"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261219-aeris-task65-pull-refresh", "/js/account/policy-page.js?release=20261219-aeris-task65-pull-refresh", "/js/account/policy-version.js?release=20261219-aeris-task65-pull-refresh", "/js/account/password-policy.js?release=20261219-aeris-task65-pull-refresh", "/js/account/password-fields.js?release=20261219-aeris-task65-pull-refresh"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261219-aeris-task65-pull-refresh", "/js/core/home-floating.js?release=20261219-aeris-task65-pull-refresh"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261219-aeris-task65-pull-refresh",
  "/js/tools/room-client.js?release=20261219-aeris-task65-pull-refresh",
  "/js/tools/room-crypto.js?release=20261219-aeris-task65-pull-refresh",
  "/js/tools/room-media.js?release=20261219-aeris-task65-pull-refresh",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task65-pull-refresh",
  "/js/tools/room.js?release=20261219-aeris-task65-pull-refresh",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261219-aeris-task65-pull-refresh",
  "/js/language/study-planner-view.js?release=20261219-aeris-task65-pull-refresh",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261219-aeris-task65-pull-refresh",
  "/share-entry.js?release=20261219-aeris-task65-pull-refresh",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261219-aeris-task65-pull-refresh"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261219-aeris-task65-pull-refresh",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task65-pull-refresh",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261219-aeris-task65-pull-refresh",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task65-pull-refresh",
  "/js/core/locale.js?release=20261219-aeris-task65-pull-refresh",
  "/js/core/messages.js?release=20261219-aeris-task65-pull-refresh",
  "/js/core/language-preference.js?release=20261219-aeris-task65-pull-refresh",
  "/js/core/i18n.js?release=20261219-aeris-task65-pull-refresh",
];
const TASK54_SHELL = [
  "/js/account/backup-envelope.js?release=20261219-aeris-task65-pull-refresh",
  "/js/account/security-copy.js?release=20261219-aeris-task65-pull-refresh",
  "/js/account/site-messages.js?release=20261219-aeris-task65-pull-refresh",
  "/js/admin/console.js?release=20261219-aeris-task65-pull-refresh",
  "/js/core/html.js?release=20261219-aeris-task65-pull-refresh",
  "/js/core/messages/features.js?release=20261219-aeris-task65-pull-refresh",
  "/js/core/messages/operations.js?release=20261219-aeris-task65-pull-refresh",
  "/js/core/messages/services.js?release=20261219-aeris-task65-pull-refresh",
  "/js/core/messages/workspace.js?release=20261219-aeris-task65-pull-refresh",
  "/js/core/offline-recovery.js?release=20261219-aeris-task65-pull-refresh",
  "/js/core/product-updates.js?release=20261219-aeris-task65-pull-refresh",
  "/js/core/public-trial.js?release=20261219-aeris-task65-pull-refresh",
  "/js/finance/ledger-model.js?release=20261219-aeris-task65-pull-refresh",
  "/js/language/practice.js?release=20261219-aeris-task65-pull-refresh",
  "/js/language/review.js?release=20261219-aeris-task65-pull-refresh",
  "/js/language/session-storage.js?release=20261219-aeris-task65-pull-refresh",
  "/js/language/study-dashboard.js?release=20261219-aeris-task65-pull-refresh",
  "/js/language/sync-controller.js?release=20261219-aeris-task65-pull-refresh",
  "/js/membership/checkout.js?release=20261219-aeris-task65-pull-refresh",
  "/js/tools/file-image-view.js?release=20261219-aeris-task65-pull-refresh",
  "/js/tools/random-view.js?release=20261219-aeris-task65-pull-refresh",
  "/js/tools/text-view.js?release=20261219-aeris-task65-pull-refresh",
  "/js/tools/workflow-edges.js?release=20261219-aeris-task65-pull-refresh",
  "/js/tools/workflow-io.js?release=20261219-aeris-task65-pull-refresh",
  "/js/tools/workflow-runner.js?release=20261219-aeris-task65-pull-refresh",
  "/js/transfer/queue.js?release=20261219-aeris-task65-pull-refresh",
];
const TASK57_SHELL = [
  "/js/core/entry-guard.js?release=20261219-aeris-task65-pull-refresh",
  "/assets/knowledge.css?release=20261219-aeris-task65-pull-refresh",
  "/assets/curriculum.css?release=20261219-aeris-task65-pull-refresh",
  "/assets/profile.css?release=20261219-aeris-task65-pull-refresh",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL, ...TASK54_SHELL, ...TASK57_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "9466ea173737df6070930a41f5f76c6ec4e2aae43e2af5ef7bcb947fe49b6c67",
  "/index.html": "9466ea173737df6070930a41f5f76c6ec4e2aae43e2af5ef7bcb947fe49b6c67",
  "/styles.css?release=20261219-aeris-task65-pull-refresh": "cb4dad7abefb9fbf6af98fd4777b810d191c4bb34cea4fda0b5e8378838e217e",
  "/product-ui.css?release=20261219-aeris-task65-pull-refresh": "ec6f585e03013ea0d3230656ea0b6ffd8dd3204bf5b09d22985d2c7592fe969c",
  "/design-system.css?release=20261219-aeris-task65-pull-refresh": "a9fd3c982b960bcd1d3f773237e45c4a240ead20abf3375e2449c7c73cac6822",
  "/public-experience.css?release=20261219-aeris-task65-pull-refresh": "2535d483b0be92884dd4b8f590d5a6f3edc0b2796da24337b123c64be595b77c",
  "/workspace-experience.css?release=20261219-aeris-task65-pull-refresh": "d4b8991857ec03941b2939934891f00ae5127541e29fd6e45553f3006e043f71",
  "/spatial-experience.css?release=20261219-aeris-task65-pull-refresh": "58a8c0c0dc1a823db654f3f7b6b885b2a75e5032411ed51b779f7bb3b12927f4",
  "/changelog.js?release=20261219-aeris-task65-pull-refresh": "e998d5b76eb8607b80846a7cd7675179d25cf58798a08766818c4b7aa8f6a1bf",
  "/learning-sync.js?release=20261219-aeris-task65-pull-refresh": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261219-aeris-task65-pull-refresh": "85b4a3619a5772a3770737d164724b029a56cabb91a0843b8bb3520ac7efd171",
  "/js/core/api.js?release=20261219-aeris-task65-pull-refresh": "bc36f0fd634d8632953c02d828025bdaae3ab18b0c93ae862a5d90af6b37b6fe",
  "/js/core/changelog.js?release=20261219-aeris-task65-pull-refresh": "aed8fb952a8aa62471a0f8bd3e45c4d11e7c859ae8c27f2a29cffbb258065f8c",
  "/js/core/capabilities.js?release=20261219-aeris-task65-pull-refresh": "70208af3e8cd92d48d933b3467f36a87439d654ae609cf70360428fa1c9e53b8",
  "/js/core/config.js?release=20261219-aeris-task65-pull-refresh": "975050993ada9d30ca782490f7edbf5469e0106475bf3a21fe57ea51726629ea",
  "/js/core/router.js?release=20261219-aeris-task65-pull-refresh": "706e76374c3253686669233aba056caf3052bd44a37f0250e67ae87e3f968bbb",
  "/js/core/session.js?release=20261219-aeris-task65-pull-refresh": "6d458655b223e555c7e25166dce10b967ccb16140b6cb1d70d096e72536da160",
  "/js/core/storage.js?release=20261219-aeris-task65-pull-refresh": "40a5a9506d4ebed94ad1340445ef61ac2e981a1651ead227df645c03342eca00",
  "/js/core/ui.js?release=20261219-aeris-task65-pull-refresh": "74ac47855865a2a6c985d77bcc8aab11cc4a3acc3c5a6741867b81313f49b662",
  "/js/core/design-system.js?release=20261219-aeris-task65-pull-refresh": "bf236764e57c399dd6156c01f6d6b6f4eec5ad0a9baad34835191e62ebd6cbe0",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task65-pull-refresh": "363c3dfb4f1e7ad93701efd27c981b3817f6c95f49adb233a619c3f1a6e3bb8d",
  "/js/core/download.js?release=20261219-aeris-task65-pull-refresh": "aef3ddc5a4b03c67c5bfaff82aa4819a333e0bdb2fbbbe3711ba68aaea144edb",
  "/js/core/perf.js?release=20261219-aeris-task65-pull-refresh": "f7fece18fea805ab9688f8f8dff9c7c4ff123638f03b8135cbf7cec270e9e42c",
  "/js/core/motion.js?release=20261219-aeris-task65-pull-refresh": "766f630d5612fd47f9bd87b28237e1cb04815d94ca0b479fe85ec13dc5fd8e3d",
  "/js/core/keyed-list.js?release=20261219-aeris-task65-pull-refresh": "161e206a0573721c058ef6c20c22725979fcf815952faf31ba33853d6aa265ed",
  "/js/core/public-experience.js?release=20261219-aeris-task65-pull-refresh": "0869e006b5dec93b6c95c53ae5b4be0f0915f01c25658201b6a36c46c8d6b4e8",
  "/js/finance/app.js?release=20261219-aeris-task65-pull-refresh": "95019413ddc9bce8dd5a9917b8a632e12c021dac1b570cafaede8222bd01d795",
  "/js/finance/candidates.js?release=20261219-aeris-task65-pull-refresh": "48500c1c690d01cb0039ea6146d360949465f1c5e5e82682aff7178089db1981",
  "/js/finance/disclosure.js?release=20261219-aeris-task65-pull-refresh": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task65-pull-refresh": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261219-aeris-task65-pull-refresh": "ce0b36ee240f377a193f347f6dfde3ec972fb822100f2eefab5a8927fc04ab7e",
  "/js/transfer/updates.js?release=20261219-aeris-task65-pull-refresh": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261219-aeris-task65-pull-refresh": "63507d4ca1e3d505e17b75765bf65e31b4c6ebf3bf3448bbfdccc3215ae89555",
  "/js/language/history.js?release=20261219-aeris-task65-pull-refresh": "b4eacf571a7ed08f38cfe60a273ac79c55a157684effea503ac2b08398155efd",
  "/js/language/pdf.js?release=20261219-aeris-task65-pull-refresh": "d7ec85818585c0a9bdeec9d087b5ecd9f81cd93884bb423333362d9987306a52",
  "/js/language/mastery.js?release=20261219-aeris-task65-pull-refresh": "713e3203ab38f805441073697cad5f8caa499b2e2510dfaec027ddf2b24a2a37",
  "/js/language/mastery-state.js?release=20261219-aeris-task65-pull-refresh": "fc2d0d4d0243e062300a8f8068b077cbae5976a0dd880afc43332c75e96ffd3e",
  "/js/language/mastery-journal.js?release=20261219-aeris-task65-pull-refresh": "a47a8cab69adbf8fe0e5c2c357b984ddffa8636a45e356058f66f0d0d6891e7b",
  "/js/language/quiz.js?release=20261219-aeris-task65-pull-refresh": "0e1523702dba8d531755eba102d2e97ac7280647e6c10363f8884906cdf8923b",
  "/js/language/speech.js?release=20261219-aeris-task65-pull-refresh": "a2726de99c6e4dcb11278b445f3ce01c853745629d561880a487e96295be1fd0",
  "/js/language/speech-rate.js?release=20261219-aeris-task65-pull-refresh": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261219-aeris-task65-pull-refresh": "b391942754d8861a5e7b462d86a70ff714a8b49bbb80ba0391fdefe92337caa2",
  "/js/language/wrong-book.js?release=20261219-aeris-task65-pull-refresh": "46837637604f0a4032fbafa3856371ff5e6e701f9b1a6297e5b659d7e0a5882a",
  "/js/membership/account.js?release=20261219-aeris-task65-pull-refresh": "ce86db94c66b5f96561399f58c756a35a5fd01ba84b4a8cf057e28345bdfe119",
  "/js/membership/plans.js?release=20261219-aeris-task65-pull-refresh": "e3bf528938da09eb568086abd9c7a53c002c19b433fe4ad4800fd44edefcde59",
  "/js/membership/recharge.js?release=20261219-aeris-task65-pull-refresh": "b65bdb7207802672475b62a610766aac720ae955ba09100314f90aa0dff4b93b",
  "/js/admin/formatters.js?release=20261219-aeris-task65-pull-refresh": "ee12bf44ebad355bc3be8aea2f03f4b769afcfdf9cc83677f550d7c420c7ca97",
  "/tools.js?release=20261219-aeris-task65-pull-refresh": "4b5443e4a3d9c3039188bbdac60753c107363285bd63a3643ba14f67e32a9e14",
  "/js/tools/catalog.js?release=20261219-aeris-task65-pull-refresh": "139c2ea8c8000bc0d792a301382b91fc59283cfeb9da1aa22b12b791672bad15",
  "/js/tools/file.js?release=20261219-aeris-task65-pull-refresh": "ced23147aba2446b56b4a8a079e348041ffeed8f69ba14c97ee235c69e299155",
  "/js/tools/image.js?release=20261219-aeris-task65-pull-refresh": "bbb59f6e4bafac12572e615ee70973a46966485096d7de0843cbcc91ad835a7e",
  "/js/tools/random.js?release=20261219-aeris-task65-pull-refresh": "f2c1454c5eaf9693d9f7ef3b9adbab67ec2a3f38590b174c20271551cbcc052d",
  "/js/tools/runner.js?release=20261219-aeris-task65-pull-refresh": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261219-aeris-task65-pull-refresh": "35e14dfeba9ae538cf2c2d360a6cc635919172a16c440b59f032353339ad12e4",
  "/js/tools/text.js?release=20261219-aeris-task65-pull-refresh": "7a9c2a417e381982a96e4e86b2ad4aea3cce7b4395babd40823d900bbfa6ced3",
  "/workflows.js?release=20261219-aeris-task65-pull-refresh": "70fab315eec8427d142fdf8679927186e1646f4c6a77c84446c5a43e5bbb6bbf",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261219-aeris-task65-pull-refresh": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261219-aeris-task65-pull-refresh": "dd1d45d3527c6606f7092e683c8614d70d4c4d03e9f796b03e4652871534fe3a",
  "/js/core/feature-console.js?release=20261219-aeris-task65-pull-refresh": "f9f42b1f6fe44667921214b660c18bf14d0d9a6ecd90d019398065eaacd05d31",
  "/js/core/startup.js?release=20261219-aeris-task65-pull-refresh": "dbbfa5c6af1e7df4cfb29c2cbe35a4e83f6585aafc7ac821ceb8c16546a19b46",
  "/js/core/home-widget-layout.js?release=20261219-aeris-task65-pull-refresh": "15fd1509f925c77521c1dac0f43ccfb7f5c4b5ee41b407d45b01e2c0f1e7a481",
  "/js/core/home-widgets.js?release=20261219-aeris-task65-pull-refresh": "372a1d7fd9ba35888898044a291d716d9addeaefb032956541b05ee37973b2cc",
  "/js/core/home-widget-data.js?release=20261219-aeris-task65-pull-refresh": "2ae1e39b558ec0a4fa4638975437835b1c6fd359522f32a6f8201dfd8fb00e86",
  "/js/transfer/upload-part.js?release=20261219-aeris-task65-pull-refresh": "2b5453a2d9ef3162afd4b6c2cc855e17c837c595672f8c951d969670f354012a",
  "/js/core/lazy-controller.js?release=20261219-aeris-task65-pull-refresh": "05e1e819793b8230383baf3e10cc21ea3a777f94845389f411500fbfdf1695fd",
  "/js/core/parked-rows.js?release=20261219-aeris-task65-pull-refresh": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261219-aeris-task65-pull-refresh": "67eb1f67de046ad43386db3d4cdd7379e845c6f6cfe10445be20bf293b9bbedb",
  "/js/finance/format.js?release=20261219-aeris-task65-pull-refresh": "0be9e3035d1c40c30d6bfc1c1a13488b7dd6b6eedd399b355559a0ff070dd284",
  "/js/tools/digest-worker.js?release=20261219-aeris-task65-pull-refresh": "4ed78cbd09406029607b8ad8843e980bbac822195ef20de4f30cbd8886485716",
  "/js/language/wrong-review.js?release=20261219-aeris-task65-pull-refresh": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task65-pull-refresh": "47fa0bac5d0ad80f2921d689b138e519fa4aded51dcb26c0e0b1e927be5a2da3",
  "/js/finance/money.js?release=20261219-aeris-task65-pull-refresh": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261219-aeris-task65-pull-refresh": "e8eb13af011a51d8cdcd41a57b663c65ad8d3bf4ed49a2dafcc45d6c56a174d5",
  "/js/account/policy-page.js?release=20261219-aeris-task65-pull-refresh": "531de562922d1624596d5322202721bfa5c98c6d419984a5c369059c467aae30",
  "/js/account/policy-version.js?release=20261219-aeris-task65-pull-refresh": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261219-aeris-task65-pull-refresh": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261219-aeris-task65-pull-refresh": "c45ae8b0b317ce54d10f881178795f33da1bea4665bc32db711847b4697d4fe8",
  "/js/core/home-preferences.js?release=20261219-aeris-task65-pull-refresh": "bcb1aeaf86e720a8d092e67535db183222c9559fde0685bac2b56ca96dc799c9",
  "/js/core/home-floating.js?release=20261219-aeris-task65-pull-refresh": "6093c311a5cc536d6b4fa111fd23a1c8986cad4fd98bca37d47e48a653631922",
  "/js/tools/room-store.js?release=20261219-aeris-task65-pull-refresh": "3cc241f67bb249a60e32aee01b22b1c6d9dc86a0e68aa9717ffc63a91c7a3ac3",
  "/js/tools/room-client.js?release=20261219-aeris-task65-pull-refresh": "72965aa5aabdad3e868804316d8d9326251430a21d28ba1e1013ae395962c259",
  "/js/tools/room-crypto.js?release=20261219-aeris-task65-pull-refresh": "ac9c671b1ef0acb61c37e479f410f6ca01d5dcac2d4ea21d61946abab0475772",
  "/js/tools/room-media.js?release=20261219-aeris-task65-pull-refresh": "7961df2e9d0172b2312b7cf79c08a997ca9611c158b181ea2bf472927c458cb0",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task65-pull-refresh": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261219-aeris-task65-pull-refresh": "d1218178e356e4a1d8f7b870f15a99eb381f847ab1b0d19c19a45f6e59d35cbc",
  "/js/language/study-plan.js?release=20261219-aeris-task65-pull-refresh": "04f176fbd1d36e14a9c4539a609933fbfed434811c5b33234252538a179946c9",
  "/js/language/study-planner-view.js?release=20261219-aeris-task65-pull-refresh": "bc74520ee3de96935dddf5635270f6304c3b1a5b4c5e229cdb683b84758a30fb",
  "/js/tools/share-viewer.js?release=20261219-aeris-task65-pull-refresh": "2af208656e8ac130e9284480a2abe8fd8e1e17024ba21ec443158d2fd140ba70",
  "/share-entry.js?release=20261219-aeris-task65-pull-refresh": "752ca8fdeca56dca940d263154f11e2fcfca17d8642abfde5a3e90a0751358ea",
  "/js/language/pk.js?release=20261219-aeris-task65-pull-refresh": "1232cbf7c1aa1f3d10e091840e3bfddc0b1eb2d6d415d75a1144470086e9354a",
  "/js/tools/workflow-rule.js?release=20261219-aeris-task65-pull-refresh": "1adb20bbfb56feff976ea7fc70f9285a2893c1a6d4e6e6931135830697850324",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task65-pull-refresh": "a0a0064469b4e8036d1c14ef4c7eb9de86999818571fd0ecf958ac4c43cba2dd",
  "/js/account/event-copy.js?release=20261219-aeris-task65-pull-refresh": "742d65fcf5b31f67e625dad95da0e85b805172325bc924867e77140a5c652d6e",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task65-pull-refresh": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261219-aeris-task65-pull-refresh": "04acf6668035557d9071b6392af6f46ee1760d3e2d72aeb72744ffc00c868ab3",
  "/js/core/messages.js?release=20261219-aeris-task65-pull-refresh": "6361b858553b1a1fc69671dfbe3cfe3d42467e9db451276a9d05a5eb6d8f9c36",
  "/js/core/language-preference.js?release=20261219-aeris-task65-pull-refresh": "22a55fec9822d6b75e55e687b0061230742fdc5bc002d7dbba61eaaa6b05d66f",
  "/js/core/i18n.js?release=20261219-aeris-task65-pull-refresh": "f8a1f0666abb8d9473e114d1629d4eb67b2ecd172372cd012fb7431984d4373e",
  "/js/account/backup-envelope.js?release=20261219-aeris-task65-pull-refresh": "4a97c59186626d5590253c073fd34af0937d8ecc6779cd14908c985182c0546f",
  "/js/account/security-copy.js?release=20261219-aeris-task65-pull-refresh": "5465daa28777ea1b3918c5330c6f1dc49b857dedbf55aff8d899efc92157fbfa",
  "/js/account/site-messages.js?release=20261219-aeris-task65-pull-refresh": "158385cf301767ab0a6ed3e19a50a2832cff2ea64c9367ddbb0f0b302338d816",
  "/js/admin/console.js?release=20261219-aeris-task65-pull-refresh": "2f4acc4d62c44fe16d1c6d4637faa49bf5ebc8fadfd6a015d460048ecef785fc",
  "/js/core/html.js?release=20261219-aeris-task65-pull-refresh": "2e58d0cc769cae7239a37731fe7bae080503b4fb7df170d97cf2704f46c60944",
  "/js/core/messages/features.js?release=20261219-aeris-task65-pull-refresh": "809fbd110a91f55c7fe8be23eb02fca1ed63636b715141202d5f37c89c56d619",
  "/js/core/messages/operations.js?release=20261219-aeris-task65-pull-refresh": "bc288856ca026909514553476d07c364eed08069662d575aa03b0308426694b6",
  "/js/core/messages/services.js?release=20261219-aeris-task65-pull-refresh": "5e0fce1b47c9bb2fc13e22113b3dc1708b85e81168cdf51aca1485ad7ff31025",
  "/js/core/messages/workspace.js?release=20261219-aeris-task65-pull-refresh": "78fa8043a30dbddb93187b102b3acda9f702f0ab26c3670af1e5891a9c54912e",
  "/js/core/offline-recovery.js?release=20261219-aeris-task65-pull-refresh": "05cb0f61955dfc2a1541ac06771206cf3ad16bd74e7847bc57e20ea8db6a7380",
  "/js/core/product-updates.js?release=20261219-aeris-task65-pull-refresh": "baf0363cdda8d4a1ccf34ae8f4c705c1dd7f7ea312e280ab8c0b146d3d0e5ba1",
  "/js/core/public-trial.js?release=20261219-aeris-task65-pull-refresh": "3b7720666f14bb282485a9d0bedb24083363487c57ca860cf260cdf3054fdc01",
  "/js/finance/ledger-model.js?release=20261219-aeris-task65-pull-refresh": "604be031fb03e110f863f6b2aac51b63f8f28b677d1e77ea6248a688e3399d01",
  "/js/language/practice.js?release=20261219-aeris-task65-pull-refresh": "949291fbb210344122a5f0e681869f4908c9790efa2d47b7fca08052c150ae6e",
  "/js/language/review.js?release=20261219-aeris-task65-pull-refresh": "ed70052763f914c615670222373ff8237450e7bca3d3688b0a09f339f05c4963",
  "/js/language/session-storage.js?release=20261219-aeris-task65-pull-refresh": "2f96948203340ebc791e2d5d2f6ca889a32e58ff6d63713257871e23d8f542e6",
  "/js/language/study-dashboard.js?release=20261219-aeris-task65-pull-refresh": "fe82471d02e6ef292c0e9c1c4b35e5414c0c2b8ed3a5d1d4de1641cff144ed35",
  "/js/language/sync-controller.js?release=20261219-aeris-task65-pull-refresh": "628a7f6552348ecba2bcc83d871c514754f40419d7d379232dcd478743222c04",
  "/js/membership/checkout.js?release=20261219-aeris-task65-pull-refresh": "dba9b063b06da6d34a32996db593ddbd8cdcbd2ae1af147c803bdafb6b2d8de5",
  "/js/tools/file-image-view.js?release=20261219-aeris-task65-pull-refresh": "0bb2ecfc6c21220f065c1a74aa247633b4418c49010d6e0c5abac0c2574023f1",
  "/js/tools/random-view.js?release=20261219-aeris-task65-pull-refresh": "8464cc3e82f7240cc51e67e7760ff15f2b8453cbf15b6541a9f346539ea22103",
  "/js/tools/text-view.js?release=20261219-aeris-task65-pull-refresh": "20cbf3a289b7aaf9114efbc8ca77a671eea5e6408145433a57bb4864406d8c2c",
  "/js/tools/workflow-edges.js?release=20261219-aeris-task65-pull-refresh": "73ce3410cb61fb2ddc09f252eff3d346c798ecdf8279d1c83cc2df5c4e91b748",
  "/js/tools/workflow-io.js?release=20261219-aeris-task65-pull-refresh": "811188f24f3f38f4d2b4eecb0f23a1cc503e9ad58ff6b78ad2a94ce3f12d0d3c",
  "/js/tools/workflow-runner.js?release=20261219-aeris-task65-pull-refresh": "abe42a6a0b12d872a8568c5904db86f7981b109bbba13f655665d37ed594aa45",
  "/js/transfer/queue.js?release=20261219-aeris-task65-pull-refresh": "806ad0e094c879242b7b4be97f598c39d5021e516e8b2b9712c8f5e8da96c5ca",
  "/js/core/entry-guard.js?release=20261219-aeris-task65-pull-refresh": "c7b18569fbbbd0ef79ce1fc90671ff36eadc0c82daf6a8c24b6c78935a26fc17",
  "/assets/knowledge.css?release=20261219-aeris-task65-pull-refresh": "7215540826736af0699450ebde1641a5a97c9c24a6e4b4046afc60bbe7a58ec7",
  "/assets/curriculum.css?release=20261219-aeris-task65-pull-refresh": "6c1311a82a9d6bcd95eb388d855ed63777b057e18ccfda58d94378a975952285",
  "/assets/profile.css?release=20261219-aeris-task65-pull-refresh": "832612419e4af339c82b60637f2c9db88fefdd3e36ba762f00c3a951ed122740"
});
const PUBLICATION_HASH = "bb7047082eb4191adb8bc944a3721c5d60f5469b322dbde16a9315e76417021f";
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
