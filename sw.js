const CACHE = "wyj-shell-20261220-aeris-joint-76-78-es-modules";
const RELEASE = "20261220-aeris-joint-76-78";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261220-aeris-joint-76-78",
  "/product-ui.css?release=20261220-aeris-joint-76-78",
  "/design-system.css?release=20261220-aeris-joint-76-78",
  "/public-experience.css?release=20261220-aeris-joint-76-78",
  "/workspace-experience.css?release=20261220-aeris-joint-76-78",
  "/spatial-experience.css?release=20261220-aeris-joint-76-78",
  "/changelog.js?release=20261220-aeris-joint-76-78",
  "/learning-sync.js?release=20261220-aeris-joint-76-78",
  "/app.js?release=20261220-aeris-joint-76-78",
  "/js/core/api.js?release=20261220-aeris-joint-76-78",
  "/js/core/changelog.js?release=20261220-aeris-joint-76-78",
  "/js/core/capabilities.js?release=20261220-aeris-joint-76-78",
  "/js/core/config.js?release=20261220-aeris-joint-76-78",
  "/js/core/router.js?release=20261220-aeris-joint-76-78",
  "/js/core/session.js?release=20261220-aeris-joint-76-78",
  "/js/core/storage.js?release=20261220-aeris-joint-76-78",
  "/js/core/ui.js?release=20261220-aeris-joint-76-78",
  "/js/core/design-system.js?release=20261220-aeris-joint-76-78",
  "/js/core/public-ui-policy.js?release=20261220-aeris-joint-76-78",
  "/js/core/download.js?release=20261220-aeris-joint-76-78",
  "/js/core/perf.js?release=20261220-aeris-joint-76-78",
  "/js/core/motion.js?release=20261220-aeris-joint-76-78",
  "/js/core/keyed-list.js?release=20261220-aeris-joint-76-78",
  "/js/core/public-experience.js?release=20261220-aeris-joint-76-78",
  "/favicon.ico?release=20261220-aeris-joint-76-78",
  "/assets/brand/favicon-32.png?release=20261220-aeris-joint-76-78",
  "/assets/brand/apple-touch-icon.png?release=20261220-aeris-joint-76-78",
  "/assets/brand/aeris-maskable-512.png?release=20261220-aeris-joint-76-78",
  "/assets/brand/aeris-lockup.png?release=20261220-aeris-joint-76-78",
  "/icon-192.png?release=20261220-aeris-joint-76-78",
  "/icon-512.png?release=20261220-aeris-joint-76-78",
  "/js/finance/app.js?release=20261220-aeris-joint-76-78",
  "/js/finance/candidates.js?release=20261220-aeris-joint-76-78",
  "/js/finance/disclosure.js?release=20261220-aeris-joint-76-78",
  "/js/finance/notification-ledger.js?release=20261220-aeris-joint-76-78",
  "/js/transfer/app.js?release=20261220-aeris-joint-76-78",
  "/js/transfer/updates.js?release=20261220-aeris-joint-76-78",
  "/js/language/achievements.js?release=20261220-aeris-joint-76-78",
  "/js/language/history.js?release=20261220-aeris-joint-76-78",
  "/js/language/pdf.js?release=20261220-aeris-joint-76-78",
  "/js/language/mastery.js?release=20261220-aeris-joint-76-78",
  "/js/language/mastery-state.js?release=20261220-aeris-joint-76-78",
  "/js/language/mastery-journal.js?release=20261220-aeris-joint-76-78",
  "/js/language/quiz.js?release=20261220-aeris-joint-76-78",
  "/js/language/speech.js?release=20261220-aeris-joint-76-78",
  "/js/language/speech-rate.js?release=20261220-aeris-joint-76-78",
  "/js/language/sync-adapter.js?release=20261220-aeris-joint-76-78",
  "/js/language/wrong-book.js?release=20261220-aeris-joint-76-78",
  "/js/membership/account.js?release=20261220-aeris-joint-76-78",
  "/js/membership/plans.js?release=20261220-aeris-joint-76-78",
  "/js/membership/recharge.js?release=20261220-aeris-joint-76-78",
  "/js/admin/formatters.js?release=20261220-aeris-joint-76-78",
  "/tools.js?release=20261220-aeris-joint-76-78",
  "/js/tools/catalog.js?release=20261220-aeris-joint-76-78",
  "/js/tools/file.js?release=20261220-aeris-joint-76-78",
  "/js/tools/image.js?release=20261220-aeris-joint-76-78",
  "/js/tools/random.js?release=20261220-aeris-joint-76-78",
  "/js/tools/runner.js?release=20261220-aeris-joint-76-78",
  "/js/tools/temporary.js?release=20261220-aeris-joint-76-78",
  "/js/tools/text.js?release=20261220-aeris-joint-76-78",
  "/workflows.js?release=20261220-aeris-joint-76-78",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261220-aeris-joint-76-78",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261220-aeris-joint-76-78", "/js/core/feature-console.js?release=20261220-aeris-joint-76-78");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261220-aeris-joint-76-78");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261220-aeris-joint-76-78");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261220-aeris-joint-76-78", "/js/core/home-widget-data.js?release=20261220-aeris-joint-76-78");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261220-aeris-joint-76-78");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261220-aeris-joint-76-78", "/js/core/parked-rows.js?release=20261220-aeris-joint-76-78", "/js/core/dashboard.js?release=20261220-aeris-joint-76-78", "/js/finance/format.js?release=20261220-aeris-joint-76-78", "/js/tools/digest-worker.js?release=20261220-aeris-joint-76-78");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261220-aeris-joint-76-78",
  "/js/language/wrong-review-sync.js?release=20261220-aeris-joint-76-78",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261220-aeris-joint-76-78"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261220-aeris-joint-76-78", "/js/account/policy-page.js?release=20261220-aeris-joint-76-78", "/js/account/policy-version.js?release=20261220-aeris-joint-76-78", "/js/account/password-policy.js?release=20261220-aeris-joint-76-78", "/js/account/password-fields.js?release=20261220-aeris-joint-76-78"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261220-aeris-joint-76-78"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261220-aeris-joint-76-78",
  "/js/tools/room-client.js?release=20261220-aeris-joint-76-78",
  "/js/tools/room-crypto.js?release=20261220-aeris-joint-76-78",
  "/js/tools/room-media.js?release=20261220-aeris-joint-76-78",
  "/js/tools/openpgp-6.3.3.js?release=20261220-aeris-joint-76-78",
  "/js/tools/room.js?release=20261220-aeris-joint-76-78",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261220-aeris-joint-76-78",
  "/js/language/study-planner-view.js?release=20261220-aeris-joint-76-78",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261220-aeris-joint-76-78",
  "/share-entry.js?release=20261220-aeris-joint-76-78",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261220-aeris-joint-76-78"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261220-aeris-joint-76-78",
  "/js/tools/workflow-automation.js?release=20261220-aeris-joint-76-78",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261220-aeris-joint-76-78",
  "/js/tools/catalog-locales.js?release=20261220-aeris-joint-76-78",
  "/js/core/locale.js?release=20261220-aeris-joint-76-78",
  "/js/core/messages.js?release=20261220-aeris-joint-76-78",
  "/js/core/language-preference.js?release=20261220-aeris-joint-76-78",
  "/js/core/i18n.js?release=20261220-aeris-joint-76-78",
];
const TASK54_SHELL = [
  "/js/account/backup-envelope.js?release=20261220-aeris-joint-76-78",
  "/js/account/security-copy.js?release=20261220-aeris-joint-76-78",
  "/js/account/site-messages.js?release=20261220-aeris-joint-76-78",
  "/js/admin/console.js?release=20261220-aeris-joint-76-78",
  "/js/core/html.js?release=20261220-aeris-joint-76-78",
  "/js/core/messages/features.js?release=20261220-aeris-joint-76-78",
  "/js/core/messages/operations.js?release=20261220-aeris-joint-76-78",
  "/js/core/messages/services.js?release=20261220-aeris-joint-76-78",
  "/js/core/messages/workspace.js?release=20261220-aeris-joint-76-78",
  "/js/core/offline-recovery.js?release=20261220-aeris-joint-76-78",
  "/js/core/product-updates.js?release=20261220-aeris-joint-76-78",
  "/js/core/public-trial.js?release=20261220-aeris-joint-76-78",
  "/js/finance/ledger-model.js?release=20261220-aeris-joint-76-78",
  "/js/language/practice.js?release=20261220-aeris-joint-76-78",
  "/js/language/review.js?release=20261220-aeris-joint-76-78",
  "/js/language/session-storage.js?release=20261220-aeris-joint-76-78",
  "/js/language/study-dashboard.js?release=20261220-aeris-joint-76-78",
  "/js/language/sync-controller.js?release=20261220-aeris-joint-76-78",
  "/js/membership/checkout.js?release=20261220-aeris-joint-76-78",
  "/js/tools/file-image-view.js?release=20261220-aeris-joint-76-78",
  "/js/tools/random-view.js?release=20261220-aeris-joint-76-78",
  "/js/tools/text-view.js?release=20261220-aeris-joint-76-78",
  "/js/tools/workflow-edges.js?release=20261220-aeris-joint-76-78",
  "/js/tools/workflow-io.js?release=20261220-aeris-joint-76-78",
  "/js/tools/workflow-runner.js?release=20261220-aeris-joint-76-78",
  "/js/transfer/queue.js?release=20261220-aeris-joint-76-78",
];
const TASK57_SHELL = [
  "/js/core/entry-guard.js?release=20261220-aeris-joint-76-78",
  "/assets/knowledge.css?release=20261220-aeris-joint-76-78",
  "/assets/curriculum.css?release=20261220-aeris-joint-76-78",
  "/assets/profile.css?release=20261220-aeris-joint-76-78",
];
const TASK59_SHELL = ["/js/core/status-capsule.js?release=20261220-aeris-joint-76-78"];
const TASK77_SHELL = [
  "/js/core/progress-poster.js?release=20261220-aeris-joint-76-78",
  "/js/membership/invites.js?release=20261220-aeris-joint-76-78",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL, ...TASK54_SHELL, ...TASK57_SHELL, ...TASK59_SHELL, ...TASK77_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "c6da8d9e6e9cac37e55d55daf68e2a39b6f697bbebe3265bf17d7e2fad60f68d",
  "/index.html": "c6da8d9e6e9cac37e55d55daf68e2a39b6f697bbebe3265bf17d7e2fad60f68d",
  "/styles.css?release=20261220-aeris-joint-76-78": "cb4dad7abefb9fbf6af98fd4777b810d191c4bb34cea4fda0b5e8378838e217e",
  "/product-ui.css?release=20261220-aeris-joint-76-78": "841326a40373ed3f1165b40bc85f342cdf0ef386193077a71c97fd25fe220fb7",
  "/design-system.css?release=20261220-aeris-joint-76-78": "c307b853f72a951907d1cad1110d6128bc4376752f524f5a67a927ed7d103ee9",
  "/public-experience.css?release=20261220-aeris-joint-76-78": "b4aa864de06416fa27b1eedb770012a758d7421acea75a4f41233a79e0b072f9",
  "/workspace-experience.css?release=20261220-aeris-joint-76-78": "10b6b835875f265a4381701fb5016a4c42adee63233230e15bd90693d560d4e2",
  "/spatial-experience.css?release=20261220-aeris-joint-76-78": "ddb80f089694d0a480e40f28061357987985839e73adb2135f6c05a7eecf39c9",
  "/changelog.js?release=20261220-aeris-joint-76-78": "519cfdb043b729ed3e817bf8ff44005a60125e3ef5e7b435d44a357b086f582c",
  "/learning-sync.js?release=20261220-aeris-joint-76-78": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261220-aeris-joint-76-78": "7f100048136ecb93000987d4fe9d93d608eada04b3672f6b316bf2795e2d9905",
  "/js/core/api.js?release=20261220-aeris-joint-76-78": "668eb8cd86ce546f165982cbc9c699421480ae9e7dfcf0704f370388fb0aab29",
  "/js/core/changelog.js?release=20261220-aeris-joint-76-78": "32715e7ab97c28c4e4655b24778c60f30f0465730ea32b9f7e1953551235817a",
  "/js/core/capabilities.js?release=20261220-aeris-joint-76-78": "3366ec5ba5d68289ad1949bf7159b247171394cf15a9f84727256ef4b085006d",
  "/js/core/config.js?release=20261220-aeris-joint-76-78": "80bb6630bc4d3b88137ab4a3fdb4ee90d89ab5610720ef90657f6204e0959558",
  "/js/core/router.js?release=20261220-aeris-joint-76-78": "706e76374c3253686669233aba056caf3052bd44a37f0250e67ae87e3f968bbb",
  "/js/core/session.js?release=20261220-aeris-joint-76-78": "c05878c214d1ff8c05e35e14b1e237ae363ab80b49e46fe3b3f2c89081c0a832",
  "/js/core/storage.js?release=20261220-aeris-joint-76-78": "c0e3a643c0f73b1a1cd0434de6aab073f898ca34428236b481eed25121658c9c",
  "/js/core/ui.js?release=20261220-aeris-joint-76-78": "ebe9263d92bff9106fd98946b259d6b22e12574e06bcd022d5d183aabd7363c1",
  "/js/core/design-system.js?release=20261220-aeris-joint-76-78": "361dada7d4eecc4cbace6de222ed8b635fd39ee7310d4fff6810d784828d1bf6",
  "/js/core/public-ui-policy.js?release=20261220-aeris-joint-76-78": "e7ed24acb5b5ba7ec846c0491066d006f96f083c7003c3ab55728d4c8f8b3b69",
  "/js/core/download.js?release=20261220-aeris-joint-76-78": "8cc00c7e1037658bfc41f7535e822b51275a705f80d5978ba7e898bb2990b910",
  "/js/core/perf.js?release=20261220-aeris-joint-76-78": "838549c6b58f1d0d66f8c65ce9d1f8cd522dea00368370a9d2e657269e83ac98",
  "/js/core/motion.js?release=20261220-aeris-joint-76-78": "b85d7b7ab42c1a002987c72aea87086470cdac3109a838bbf14cf10c5f405612",
  "/js/core/keyed-list.js?release=20261220-aeris-joint-76-78": "ab3e5f8f55258a83e6477bbf41711954392c61240c81c0d9db32dce2e430585a",
  "/js/core/public-experience.js?release=20261220-aeris-joint-76-78": "eed6af717a102ed521bc4d00234c8b6a269f7c00d68e893bbc0131d5c6b03981",
  "/js/finance/app.js?release=20261220-aeris-joint-76-78": "2447c02d916762b655c5b838f0994c9c3a3b9566d7155e5b609079a6051c9e1a",
  "/js/finance/candidates.js?release=20261220-aeris-joint-76-78": "7123bf32340537c9864a12981717363e534a9d0b43ba9d7b5bce06142e14e200",
  "/js/finance/disclosure.js?release=20261220-aeris-joint-76-78": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261220-aeris-joint-76-78": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261220-aeris-joint-76-78": "c30c38c842206c3593a8fb47c4a3fb78e7057d5db072ea2887f9ca84f342cfc7",
  "/js/transfer/updates.js?release=20261220-aeris-joint-76-78": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261220-aeris-joint-76-78": "a81d3fc0bedd627b41fa909fee2d5b4ad500b2c9c0bba075c5d88c3f693d0562",
  "/js/language/history.js?release=20261220-aeris-joint-76-78": "da1966a5863f5210beb268529a7f324ae38423da800f8b2ff85a28823e30f10c",
  "/js/language/pdf.js?release=20261220-aeris-joint-76-78": "e25300aab41c32ef98e6c320fa84ee410a5f14515bf16daaa8359abdcadb9a28",
  "/js/language/mastery.js?release=20261220-aeris-joint-76-78": "0b4c2ec1219a982c6481f78826c48fcbefb761616a8b959ff12e0b640520f7e8",
  "/js/language/mastery-state.js?release=20261220-aeris-joint-76-78": "04706946f44e51067b127540afe93b5eb08b8a3ff738d5590eca3a78576f1ac9",
  "/js/language/mastery-journal.js?release=20261220-aeris-joint-76-78": "9d9073bb794c6cdde7755ac74cece0e3fdb473fb5dc3c173c210c5d969aa4e68",
  "/js/language/quiz.js?release=20261220-aeris-joint-76-78": "62077b4d8e07b931f57b19181f39136c8c381acbf97708491243be958c479aaa",
  "/js/language/speech.js?release=20261220-aeris-joint-76-78": "0e1058b763ebf65dbf24f37a1b74539ba0b4b5297a33f809de40eb2992dc5cb7",
  "/js/language/speech-rate.js?release=20261220-aeris-joint-76-78": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261220-aeris-joint-76-78": "7d1c208573fbcf1b8db73504ab19e015b4668195a917e82be5f680a066fdf6bc",
  "/js/language/wrong-book.js?release=20261220-aeris-joint-76-78": "bc4e7a6a286588255895ee16e69a75ead3e44ef97f5dad3a21c3cab660aadde1",
  "/js/membership/account.js?release=20261220-aeris-joint-76-78": "a333eb783e715780b37d36138ae0daef1b6d36155b77ef3e2ac47785490d4014",
  "/js/membership/plans.js?release=20261220-aeris-joint-76-78": "5c094d25bebf497b762702966d12a462c73740c4717050801fc78de2c1bec0f2",
  "/js/membership/recharge.js?release=20261220-aeris-joint-76-78": "e89c127467db97129b061e431c0db0e403d0247f1f05a303569f135360ac335b",
  "/js/admin/formatters.js?release=20261220-aeris-joint-76-78": "0145941e89420c781544a191c295353a9b5d022824f5ddb474fb3ed26fba9db8",
  "/tools.js?release=20261220-aeris-joint-76-78": "ac92dc24cfd47dc2b30067ac4abfb5a0f4b00042523423ef44f02658d28dfd6f",
  "/js/tools/catalog.js?release=20261220-aeris-joint-76-78": "25caa367aa97b3257ecbc51f142458e26f8de2e3fb743977a80f755520dea0ba",
  "/js/tools/file.js?release=20261220-aeris-joint-76-78": "d48bab4735dfd3986e99d29e0c04b69559aacd583b596906d75624dd36a28bf3",
  "/js/tools/image.js?release=20261220-aeris-joint-76-78": "1a88fab21ca18d28d79398456232964a51400a2236a0ac2f640de5a603ab54a2",
  "/js/tools/random.js?release=20261220-aeris-joint-76-78": "2570ae0b669a324752bebcd71411288f60f2b9414807c6870a2b2ee493e08e2d",
  "/js/tools/runner.js?release=20261220-aeris-joint-76-78": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261220-aeris-joint-76-78": "6b6228746da39f49a40f183d382d43870ac7840c023fbe4fcf1073338a916de7",
  "/js/tools/text.js?release=20261220-aeris-joint-76-78": "3fba10a10db3ea11f4b767e0d83ff5b40e1247fd07bbdf0f10f8f7b84b2211a5",
  "/workflows.js?release=20261220-aeris-joint-76-78": "e5e1fca1743c77437f1e80a5a3c810e5a92a9d15cf285a3ad30a6b8e926f7a43",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261220-aeris-joint-76-78": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261220-aeris-joint-76-78": "a8e5fa2150530cbb8aa162532410c2b02be87c5819ab8fb57c3704933b4aace5",
  "/js/core/feature-console.js?release=20261220-aeris-joint-76-78": "09f36a8654075990ab11ba71e66ad1c972047a220aafb32dc45e48558eab3668",
  "/js/core/startup.js?release=20261220-aeris-joint-76-78": "69a865b418d4860ec732f059a9d07729d044cb1daec204da5e3c803c8951ec2e",
  "/js/core/home-widget-layout.js?release=20261220-aeris-joint-76-78": "21ce69226c6aa9cc2322444434f5b704a67aec79e5fae91964cb2334c4ea9579",
  "/js/core/home-widgets.js?release=20261220-aeris-joint-76-78": "03854bf36fae6d57ca4bb8e2c93c7e9dc11a47a9d114bf764659dcb96d736080",
  "/js/core/home-widget-data.js?release=20261220-aeris-joint-76-78": "8d37c29678472c63a4113b17edef517765272448f771801ab4398b66b5d8c66b",
  "/js/transfer/upload-part.js?release=20261220-aeris-joint-76-78": "5e567fd4b6ea9077dee65e20d2ff0026694d6a22c8d940e7d088b0b7db05cd2c",
  "/js/core/lazy-controller.js?release=20261220-aeris-joint-76-78": "05e1e819793b8230383baf3e10cc21ea3a777f94845389f411500fbfdf1695fd",
  "/js/core/parked-rows.js?release=20261220-aeris-joint-76-78": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261220-aeris-joint-76-78": "f16c527c191f175ba4db5d98179ae743fd77dafd8a20ec919cb82a1d02b94e66",
  "/js/finance/format.js?release=20261220-aeris-joint-76-78": "8ec747962cfe7fe392a93ab6e0ee40f85358306e3f417e0c9c4c03cbc1520354",
  "/js/tools/digest-worker.js?release=20261220-aeris-joint-76-78": "b168b77c086a0d70bc525122792434b8f550da7ed77365aefdf37716756240b8",
  "/js/language/wrong-review.js?release=20261220-aeris-joint-76-78": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261220-aeris-joint-76-78": "02620ef7700366482d2a1a9edfabcd53f80410be540d64f8abd653e1b8deae83",
  "/js/finance/money.js?release=20261220-aeris-joint-76-78": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261220-aeris-joint-76-78": "ae4162fd7bd3f1ae2d0e7381a077c47d1237aaaa554f88d3336ab3542482ddac",
  "/js/account/policy-page.js?release=20261220-aeris-joint-76-78": "c14eb6a74df48ecbb8ea45e3d5dfb47d1e16da3326d9a64ad9dd5ad8522b4b29",
  "/js/account/policy-version.js?release=20261220-aeris-joint-76-78": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261220-aeris-joint-76-78": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261220-aeris-joint-76-78": "40aa5790716dc6ef0322101ce6c56d1380f45c0995f4ac95477f0ef6d6dbf7e1",
  "/js/core/home-preferences.js?release=20261220-aeris-joint-76-78": "17e039370abb699793a9ce7d04c22eba2af2f3f0db7602e1dc7c7d8f320fce5a",
  "/js/tools/room-store.js?release=20261220-aeris-joint-76-78": "336a287c6e372870a11751fee5549b767166d3a39333e6c0a12dd6e022e35c45",
  "/js/tools/room-client.js?release=20261220-aeris-joint-76-78": "ba3a188cdfd2d7d72f1c536946d14c65268e0c5dd1006ac24dffc2d783bc6389",
  "/js/tools/room-crypto.js?release=20261220-aeris-joint-76-78": "61676562d1cf9dac919c5774fc5d8a0ba67eb9c823a7ec4114e4f9dba880d7ad",
  "/js/tools/room-media.js?release=20261220-aeris-joint-76-78": "e7a85380aff8c7f861da7057d6ea0028b5ab89c429b5b21c9b18543cf0b94d70",
  "/js/tools/openpgp-6.3.3.js?release=20261220-aeris-joint-76-78": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261220-aeris-joint-76-78": "e65f9a902f34a54755cd972d9f94fcc1de658aadd399a913d4572fff00af4611",
  "/js/language/study-plan.js?release=20261220-aeris-joint-76-78": "54238588c1078b9b3bb4ee07f5e3db65dddc6aa86bc97c9910be6a7e8210fd56",
  "/js/language/study-planner-view.js?release=20261220-aeris-joint-76-78": "248b1df8bd7ef292bcf0baaa9209285833337087abd404b3868cf0c12e8f644d",
  "/js/tools/share-viewer.js?release=20261220-aeris-joint-76-78": "7ac5c4db7a7bfbf37cccbb04ac93908a3f05bebeea2d78e59c78b456479d4349",
  "/share-entry.js?release=20261220-aeris-joint-76-78": "44952f65e80f2582f89fba82d88f0c64f9a409b8323dcb84138671ec56c89bbc",
  "/js/language/pk.js?release=20261220-aeris-joint-76-78": "fc136c62f74799760ddc09beb3244c764219b4f6a6c1f18282dcb23cf96f2073",
  "/js/tools/workflow-rule.js?release=20261220-aeris-joint-76-78": "57b87bda861b67cf35599694080332322d488edcefb223c040543b97e935d845",
  "/js/tools/workflow-automation.js?release=20261220-aeris-joint-76-78": "425671e9edcd7e1260c04b2a2cb84fbeffcc4a062ae96f78e21407eba2022bc5",
  "/js/account/event-copy.js?release=20261220-aeris-joint-76-78": "a1391ee3d558a18e031f05a99b1ccaf8387ab994a66e21f76a0dc99ea3b717e0",
  "/js/tools/catalog-locales.js?release=20261220-aeris-joint-76-78": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261220-aeris-joint-76-78": "74afae07cbbfd4232739d5536e2963fdce4c0a7c2e161e598b40498deb6f9212",
  "/js/core/messages.js?release=20261220-aeris-joint-76-78": "bff8c30c441b36575133c14c14a819b61f24169aec1493ede5e86e126595d8e0",
  "/js/core/language-preference.js?release=20261220-aeris-joint-76-78": "44c7cd0418f6c6b36db5e23efffd76a82c03024e715c3e75b315823ca08a4c41",
  "/js/core/i18n.js?release=20261220-aeris-joint-76-78": "a1c78b213c2bb4e352949769ea0182d02a9660427c3cd4f72c40764a47dc539f",
  "/js/account/backup-envelope.js?release=20261220-aeris-joint-76-78": "c4d0cbdf3917eab41aec0712016b656135efb306292a0ba8a4d37aa19585aa92",
  "/js/account/security-copy.js?release=20261220-aeris-joint-76-78": "fd8bac222478c7900809e0cc4de349eb69177628391a0ab89a2c9cdd81d0e8a9",
  "/js/account/site-messages.js?release=20261220-aeris-joint-76-78": "b53d853a627ec4271482844b45561580829e34cb0bbc5bcb0f65236f1afe819d",
  "/js/admin/console.js?release=20261220-aeris-joint-76-78": "275187204adc72eb844d924ba8da9df5cdca37208b4bc31fd68187c6a44e6548",
  "/js/core/html.js?release=20261220-aeris-joint-76-78": "2e58d0cc769cae7239a37731fe7bae080503b4fb7df170d97cf2704f46c60944",
  "/js/core/messages/features.js?release=20261220-aeris-joint-76-78": "41cfa62777374815b9f133528bf7e628bed75d95fbff94715e9329f62215c672",
  "/js/core/messages/operations.js?release=20261220-aeris-joint-76-78": "a3054b07659d8f9d5aa1c01fb946de8d3657812a199f227543db3c796ea49abf",
  "/js/core/messages/services.js?release=20261220-aeris-joint-76-78": "cc5bafe26f60e5f27697ca472f9926cd273ee1447f410025927b852e9b81606e",
  "/js/core/messages/workspace.js?release=20261220-aeris-joint-76-78": "f91c770e6d0494e2dc416deb893099d68247fe33c9669978ce7613fa88e8f490",
  "/js/core/offline-recovery.js?release=20261220-aeris-joint-76-78": "f32337b643938b0601bd00cc3e1c60becc0aa4a9025b1dd1a3f653f4f7660a94",
  "/js/core/product-updates.js?release=20261220-aeris-joint-76-78": "4a2fe24368f9918a8805745459d8fea00c6c5047d5cc8e66a8f193997d2f7234",
  "/js/core/public-trial.js?release=20261220-aeris-joint-76-78": "427a27b5ec35ddbf10ea11228a426fc02818dad2c1ef324d0484f3568e87e131",
  "/js/finance/ledger-model.js?release=20261220-aeris-joint-76-78": "4d637021775202531d96ff1609ebbf037bba27de25c708d1b0a290f087f137d8",
  "/js/language/practice.js?release=20261220-aeris-joint-76-78": "50170dfb291f98ea6b12101b70195c62713e7650e1a17a27caa2d9cd7989d540",
  "/js/language/review.js?release=20261220-aeris-joint-76-78": "f574fcace34539b851844a1e519486cdec11affbd2bdc82c0b94a4925c826c01",
  "/js/language/session-storage.js?release=20261220-aeris-joint-76-78": "92521a5b243a0ec6546563468aa371b47d0c7dfdefbcd49fa93138a0011787f6",
  "/js/language/study-dashboard.js?release=20261220-aeris-joint-76-78": "07880aa76a0f0ec25d1e15ea3c59399c6d62d642ccf8503c786c7b7228697946",
  "/js/language/sync-controller.js?release=20261220-aeris-joint-76-78": "374d48783e8d5e8481cc6256b57287a4aea67fc86d26ce09df2c2b15afef91c8",
  "/js/membership/checkout.js?release=20261220-aeris-joint-76-78": "c9c4bd9105f598acdd8423452ac0a843f573e4cddb6571db940a9c52079020ae",
  "/js/tools/file-image-view.js?release=20261220-aeris-joint-76-78": "94d47c9ad468d4aa8445d6f896a15682217ac1966489d173dbd1b2df2dc89b20",
  "/js/tools/random-view.js?release=20261220-aeris-joint-76-78": "3709cb10cfba9c99d02a1e5c6ebe988116ec37ffe7199497a193a6f5ea3e70c6",
  "/js/tools/text-view.js?release=20261220-aeris-joint-76-78": "b2c55a3e3f8635bd52d0b2470e28e3cc0372aaf210a866c23053c424dee429a2",
  "/js/tools/workflow-edges.js?release=20261220-aeris-joint-76-78": "73ce3410cb61fb2ddc09f252eff3d346c798ecdf8279d1c83cc2df5c4e91b748",
  "/js/tools/workflow-io.js?release=20261220-aeris-joint-76-78": "811188f24f3f38f4d2b4eecb0f23a1cc503e9ad58ff6b78ad2a94ce3f12d0d3c",
  "/js/tools/workflow-runner.js?release=20261220-aeris-joint-76-78": "abe42a6a0b12d872a8568c5904db86f7981b109bbba13f655665d37ed594aa45",
  "/js/transfer/queue.js?release=20261220-aeris-joint-76-78": "806ad0e094c879242b7b4be97f598c39d5021e516e8b2b9712c8f5e8da96c5ca",
  "/js/core/entry-guard.js?release=20261220-aeris-joint-76-78": "c7b18569fbbbd0ef79ce1fc90671ff36eadc0c82daf6a8c24b6c78935a26fc17",
  "/assets/knowledge.css?release=20261220-aeris-joint-76-78": "7215540826736af0699450ebde1641a5a97c9c24a6e4b4046afc60bbe7a58ec7",
  "/assets/curriculum.css?release=20261220-aeris-joint-76-78": "e6bcab389fbaaf72e23a2ecbe04f3a0ea96aa6369e3d0c719e43eae4184c98c4",
  "/assets/profile.css?release=20261220-aeris-joint-76-78": "f4bebfe67e52cf5349686320dc52e9bc053791abed9105b677cb08974605c32f",
  "/js/core/status-capsule.js?release=20261220-aeris-joint-76-78": "0cbf22a66e2efeffc35abc4bcd6607cff84289a3658510cb4745dadf4431854c",
  "/js/core/progress-poster.js?release=20261220-aeris-joint-76-78": "5669f27f0b7c801f2c286a03f97a8cfbd485aa1c57e938bc83870568ca270391",
  "/js/membership/invites.js?release=20261220-aeris-joint-76-78": "3029314d88696d2e13539d35749710bdee30cf4c6d33e5b0a2914f21419f4a3d"
});
const PUBLICATION_HASH = "aac802b5e17303cbe9cf22ff5ebea5eef245097408e52cd7f521b4260d378489";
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
