const CACHE = "wyj-shell-20261219-aeris-motion-rc1-es-modules";
const RELEASE = "20261219-aeris-motion-rc1";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261219-aeris-motion-rc1",
  "/product-ui.css?release=20261219-aeris-motion-rc1",
  "/design-system.css?release=20261219-aeris-motion-rc1",
  "/public-experience.css?release=20261219-aeris-motion-rc1",
  "/workspace-experience.css?release=20261219-aeris-motion-rc1",
  "/spatial-experience.css?release=20261219-aeris-motion-rc1",
  "/changelog.js?release=20261219-aeris-motion-rc1",
  "/learning-sync.js?release=20261219-aeris-motion-rc1",
  "/app.js?release=20261219-aeris-motion-rc1",
  "/js/core/api.js?release=20261219-aeris-motion-rc1",
  "/js/core/changelog.js?release=20261219-aeris-motion-rc1",
  "/js/core/capabilities.js?release=20261219-aeris-motion-rc1",
  "/js/core/config.js?release=20261219-aeris-motion-rc1",
  "/js/core/router.js?release=20261219-aeris-motion-rc1",
  "/js/core/session.js?release=20261219-aeris-motion-rc1",
  "/js/core/storage.js?release=20261219-aeris-motion-rc1",
  "/js/core/ui.js?release=20261219-aeris-motion-rc1",
  "/js/core/design-system.js?release=20261219-aeris-motion-rc1",
  "/js/core/public-ui-policy.js?release=20261219-aeris-motion-rc1",
  "/js/core/download.js?release=20261219-aeris-motion-rc1",
  "/js/core/perf.js?release=20261219-aeris-motion-rc1",
  "/js/core/motion.js?release=20261219-aeris-motion-rc1",
  "/js/core/keyed-list.js?release=20261219-aeris-motion-rc1",
  "/js/core/public-experience.js?release=20261219-aeris-motion-rc1",
  "/favicon.ico?release=20261219-aeris-motion-rc1",
  "/assets/brand/favicon-32.png?release=20261219-aeris-motion-rc1",
  "/assets/brand/apple-touch-icon.png?release=20261219-aeris-motion-rc1",
  "/assets/brand/aeris-maskable-512.png?release=20261219-aeris-motion-rc1",
  "/assets/brand/aeris-lockup.png?release=20261219-aeris-motion-rc1",
  "/icon-192.png?release=20261219-aeris-motion-rc1",
  "/icon-512.png?release=20261219-aeris-motion-rc1",
  "/js/finance/app.js?release=20261219-aeris-motion-rc1",
  "/js/finance/candidates.js?release=20261219-aeris-motion-rc1",
  "/js/finance/disclosure.js?release=20261219-aeris-motion-rc1",
  "/js/finance/notification-ledger.js?release=20261219-aeris-motion-rc1",
  "/js/transfer/app.js?release=20261219-aeris-motion-rc1",
  "/js/transfer/updates.js?release=20261219-aeris-motion-rc1",
  "/js/language/achievements.js?release=20261219-aeris-motion-rc1",
  "/js/language/history.js?release=20261219-aeris-motion-rc1",
  "/js/language/pdf.js?release=20261219-aeris-motion-rc1",
  "/js/language/mastery.js?release=20261219-aeris-motion-rc1",
  "/js/language/mastery-state.js?release=20261219-aeris-motion-rc1",
  "/js/language/mastery-journal.js?release=20261219-aeris-motion-rc1",
  "/js/language/quiz.js?release=20261219-aeris-motion-rc1",
  "/js/language/speech.js?release=20261219-aeris-motion-rc1",
  "/js/language/speech-rate.js?release=20261219-aeris-motion-rc1",
  "/js/language/sync-adapter.js?release=20261219-aeris-motion-rc1",
  "/js/language/wrong-book.js?release=20261219-aeris-motion-rc1",
  "/js/membership/account.js?release=20261219-aeris-motion-rc1",
  "/js/membership/plans.js?release=20261219-aeris-motion-rc1",
  "/js/membership/recharge.js?release=20261219-aeris-motion-rc1",
  "/js/admin/formatters.js?release=20261219-aeris-motion-rc1",
  "/tools.js?release=20261219-aeris-motion-rc1",
  "/js/tools/catalog.js?release=20261219-aeris-motion-rc1",
  "/js/tools/file.js?release=20261219-aeris-motion-rc1",
  "/js/tools/image.js?release=20261219-aeris-motion-rc1",
  "/js/tools/random.js?release=20261219-aeris-motion-rc1",
  "/js/tools/runner.js?release=20261219-aeris-motion-rc1",
  "/js/tools/temporary.js?release=20261219-aeris-motion-rc1",
  "/js/tools/text.js?release=20261219-aeris-motion-rc1",
  "/workflows.js?release=20261219-aeris-motion-rc1",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261219-aeris-motion-rc1",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261219-aeris-motion-rc1", "/js/core/feature-console.js?release=20261219-aeris-motion-rc1");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261219-aeris-motion-rc1");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261219-aeris-motion-rc1");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261219-aeris-motion-rc1", "/js/core/home-widget-data.js?release=20261219-aeris-motion-rc1");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261219-aeris-motion-rc1");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261219-aeris-motion-rc1", "/js/core/parked-rows.js?release=20261219-aeris-motion-rc1", "/js/core/dashboard.js?release=20261219-aeris-motion-rc1", "/js/finance/format.js?release=20261219-aeris-motion-rc1", "/js/tools/digest-worker.js?release=20261219-aeris-motion-rc1");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261219-aeris-motion-rc1",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-motion-rc1",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261219-aeris-motion-rc1"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261219-aeris-motion-rc1", "/js/account/policy-page.js?release=20261219-aeris-motion-rc1", "/js/account/policy-version.js?release=20261219-aeris-motion-rc1", "/js/account/password-policy.js?release=20261219-aeris-motion-rc1", "/js/account/password-fields.js?release=20261219-aeris-motion-rc1"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261219-aeris-motion-rc1", "/js/core/home-floating.js?release=20261219-aeris-motion-rc1"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261219-aeris-motion-rc1",
  "/js/tools/room-client.js?release=20261219-aeris-motion-rc1",
  "/js/tools/room-crypto.js?release=20261219-aeris-motion-rc1",
  "/js/tools/room-media.js?release=20261219-aeris-motion-rc1",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-motion-rc1",
  "/js/tools/room.js?release=20261219-aeris-motion-rc1",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261219-aeris-motion-rc1",
  "/js/language/study-planner-view.js?release=20261219-aeris-motion-rc1",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261219-aeris-motion-rc1",
  "/share-entry.js?release=20261219-aeris-motion-rc1",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261219-aeris-motion-rc1"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261219-aeris-motion-rc1",
  "/js/tools/workflow-automation.js?release=20261219-aeris-motion-rc1",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261219-aeris-motion-rc1",
  "/js/tools/catalog-locales.js?release=20261219-aeris-motion-rc1",
  "/js/core/locale.js?release=20261219-aeris-motion-rc1",
  "/js/core/messages.js?release=20261219-aeris-motion-rc1",
  "/js/core/language-preference.js?release=20261219-aeris-motion-rc1",
  "/js/core/i18n.js?release=20261219-aeris-motion-rc1",
];
const TASK54_SHELL = [
  "/js/account/backup-envelope.js?release=20261219-aeris-motion-rc1",
  "/js/account/security-copy.js?release=20261219-aeris-motion-rc1",
  "/js/account/site-messages.js?release=20261219-aeris-motion-rc1",
  "/js/admin/console.js?release=20261219-aeris-motion-rc1",
  "/js/core/html.js?release=20261219-aeris-motion-rc1",
  "/js/core/messages/features.js?release=20261219-aeris-motion-rc1",
  "/js/core/messages/operations.js?release=20261219-aeris-motion-rc1",
  "/js/core/messages/services.js?release=20261219-aeris-motion-rc1",
  "/js/core/messages/workspace.js?release=20261219-aeris-motion-rc1",
  "/js/core/offline-recovery.js?release=20261219-aeris-motion-rc1",
  "/js/core/product-updates.js?release=20261219-aeris-motion-rc1",
  "/js/core/public-trial.js?release=20261219-aeris-motion-rc1",
  "/js/finance/ledger-model.js?release=20261219-aeris-motion-rc1",
  "/js/language/practice.js?release=20261219-aeris-motion-rc1",
  "/js/language/review.js?release=20261219-aeris-motion-rc1",
  "/js/language/session-storage.js?release=20261219-aeris-motion-rc1",
  "/js/language/study-dashboard.js?release=20261219-aeris-motion-rc1",
  "/js/language/sync-controller.js?release=20261219-aeris-motion-rc1",
  "/js/membership/checkout.js?release=20261219-aeris-motion-rc1",
  "/js/tools/file-image-view.js?release=20261219-aeris-motion-rc1",
  "/js/tools/random-view.js?release=20261219-aeris-motion-rc1",
  "/js/tools/text-view.js?release=20261219-aeris-motion-rc1",
  "/js/tools/workflow-edges.js?release=20261219-aeris-motion-rc1",
  "/js/tools/workflow-io.js?release=20261219-aeris-motion-rc1",
  "/js/tools/workflow-runner.js?release=20261219-aeris-motion-rc1",
  "/js/transfer/queue.js?release=20261219-aeris-motion-rc1",
];
const TASK57_SHELL = [
  "/js/core/entry-guard.js?release=20261219-aeris-motion-rc1",
  "/assets/knowledge.css?release=20261219-aeris-motion-rc1",
  "/assets/curriculum.css?release=20261219-aeris-motion-rc1",
  "/assets/profile.css?release=20261219-aeris-motion-rc1",
];
const TASK59_SHELL = ["/js/core/status-capsule.js?release=20261219-aeris-motion-rc1"];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL, ...TASK54_SHELL, ...TASK57_SHELL, ...TASK59_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "22903728065aebf7863f87fdb2653f09788b8f24d6fffb44900cfc47da369776",
  "/index.html": "22903728065aebf7863f87fdb2653f09788b8f24d6fffb44900cfc47da369776",
  "/styles.css?release=20261219-aeris-motion-rc1": "cb4dad7abefb9fbf6af98fd4777b810d191c4bb34cea4fda0b5e8378838e217e",
  "/product-ui.css?release=20261219-aeris-motion-rc1": "ec6f585e03013ea0d3230656ea0b6ffd8dd3204bf5b09d22985d2c7592fe969c",
  "/design-system.css?release=20261219-aeris-motion-rc1": "63a09682a82a661b11d63ac6ee2c9df08eee2fc1d3ecff41d195fbd7d3255ef8",
  "/public-experience.css?release=20261219-aeris-motion-rc1": "2535d483b0be92884dd4b8f590d5a6f3edc0b2796da24337b123c64be595b77c",
  "/workspace-experience.css?release=20261219-aeris-motion-rc1": "6e8f1f3275875ef20551b296be394f2f34e111b1925624c2d2206452e29658c4",
  "/spatial-experience.css?release=20261219-aeris-motion-rc1": "330dd7e0c07dbed25f8f9b0af9655b5cd47e101464f78b81da905cdfa8063e8d",
  "/changelog.js?release=20261219-aeris-motion-rc1": "e998d5b76eb8607b80846a7cd7675179d25cf58798a08766818c4b7aa8f6a1bf",
  "/learning-sync.js?release=20261219-aeris-motion-rc1": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261219-aeris-motion-rc1": "6b3497816db0ee93d8091f15a9067503f0d27b2d4fba65f286d78e3e8f75bfe9",
  "/js/core/api.js?release=20261219-aeris-motion-rc1": "4e1c967ad83928fa86a3ee652c1f45560ed2c214e1348ba513a52215cab4a350",
  "/js/core/changelog.js?release=20261219-aeris-motion-rc1": "c310c95fb4ea57ddca47a227c1fd01a6bae47f74cced98fa238ed1e4783ccd59",
  "/js/core/capabilities.js?release=20261219-aeris-motion-rc1": "3047b0540d817e91e25d4127c57dd97d948ba235d348d9dd3f59cefc1bd1cef4",
  "/js/core/config.js?release=20261219-aeris-motion-rc1": "ad56e2942f751c4ef1a6e73e6bab33b495700bf9c41ad57e1d1059419085d23b",
  "/js/core/router.js?release=20261219-aeris-motion-rc1": "706e76374c3253686669233aba056caf3052bd44a37f0250e67ae87e3f968bbb",
  "/js/core/session.js?release=20261219-aeris-motion-rc1": "6a43549cb476859929e0a30fdbaeefa9d835bb2311a4aad81d7f66d1f45374cc",
  "/js/core/storage.js?release=20261219-aeris-motion-rc1": "62820b486af90c7c655a2089511f337cc720b4b4a63c35b5dfa4bd472973cb6e",
  "/js/core/ui.js?release=20261219-aeris-motion-rc1": "af3dfb59b27cb14e5f558b852cdec8b2aa74011f2e44fb6bce3cb2d9e4b7e262",
  "/js/core/design-system.js?release=20261219-aeris-motion-rc1": "bc893cb15eacbc75ebc7734b11921e7ae681b3a751cc2751a019fa0ca9b81746",
  "/js/core/public-ui-policy.js?release=20261219-aeris-motion-rc1": "77cc98f737dcd6664f377f305bccb30ee7642ca0d2cc0456c719d41d36641090",
  "/js/core/download.js?release=20261219-aeris-motion-rc1": "c6ff58874e9a5e1bf7a9fb215bfb965508aa637e472c575279c886c516aaac6f",
  "/js/core/perf.js?release=20261219-aeris-motion-rc1": "0c111e578b724054171eab2b827096ac1d73cf2ba86681b4af7d22281bd9fe57",
  "/js/core/motion.js?release=20261219-aeris-motion-rc1": "081bd1c3724912e8c31dc72af39dbcdc5fa6347bcda1e5d50e829225f9c31731",
  "/js/core/keyed-list.js?release=20261219-aeris-motion-rc1": "074a0ab36861fc433afba452c146a7b86e0888a7e0e6dc09d21cfcf6d94ae183",
  "/js/core/public-experience.js?release=20261219-aeris-motion-rc1": "744f3e1efea5c2ea35194b729fda03dd474f49cab98413846ae69fbde6fa6d47",
  "/js/finance/app.js?release=20261219-aeris-motion-rc1": "fe9993651eebc19ba8e693ee1f280d7738607132fe085eadc992de35b433a9ca",
  "/js/finance/candidates.js?release=20261219-aeris-motion-rc1": "fcb0b5fb6a8ff376a7adb710908927176ba3a329c5c15eb0321eb5777429bf7c",
  "/js/finance/disclosure.js?release=20261219-aeris-motion-rc1": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261219-aeris-motion-rc1": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261219-aeris-motion-rc1": "6e03ee29867c5186428bd38d985210b3192f0efdeb67c387d755f82c6ed811ef",
  "/js/transfer/updates.js?release=20261219-aeris-motion-rc1": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261219-aeris-motion-rc1": "80adcad710f66de981c30c4a49197bf61174ea099bf2fbcac56968432ee38211",
  "/js/language/history.js?release=20261219-aeris-motion-rc1": "2a1583cb8baec5b18a4379f677cd2047e75451dc273a322ca5fe19f29f88435c",
  "/js/language/pdf.js?release=20261219-aeris-motion-rc1": "f95ae83793e27964fed682623ee7d843faf272a894bdea7e353fb315f357d34b",
  "/js/language/mastery.js?release=20261219-aeris-motion-rc1": "fbe3d83c2b03b6a91c71887bbd715d90d31d50f67c735ea10882e03ba4554db0",
  "/js/language/mastery-state.js?release=20261219-aeris-motion-rc1": "5fdca8a42451ca4a1ef8b362bfeffb35da27bae9fef4c255c1879197b536e5f6",
  "/js/language/mastery-journal.js?release=20261219-aeris-motion-rc1": "4dc9c7bdf0111baf598a604c185c305c498d5670816614486f55550c3c6448e7",
  "/js/language/quiz.js?release=20261219-aeris-motion-rc1": "96b7471505caee0b90ceb436807eab0a97f153a47827de0fdbc29d943ddf203b",
  "/js/language/speech.js?release=20261219-aeris-motion-rc1": "a1cab753d233998be5f06555408063f06b93270feea1aeafc5874a9d90c765cb",
  "/js/language/speech-rate.js?release=20261219-aeris-motion-rc1": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261219-aeris-motion-rc1": "fe32788e11b3255744b92fe274a63a58c3690e59e1059b39de7dfdcd4b160408",
  "/js/language/wrong-book.js?release=20261219-aeris-motion-rc1": "36135d53bc39f7d00a7c14ff41cdef0b409a020821d4c4c5b422a240356593ca",
  "/js/membership/account.js?release=20261219-aeris-motion-rc1": "3c68ce0a8c87e3e465f8f8c69158438265dc96b983699aacfea18dc378c04830",
  "/js/membership/plans.js?release=20261219-aeris-motion-rc1": "652bb1c852fa590c36659a9cac052450cac200503d772798cc92495acdebb17d",
  "/js/membership/recharge.js?release=20261219-aeris-motion-rc1": "c7c9e669105614a8123adab82eb048e82c6f1781f3db3850ab76dbc280f36382",
  "/js/admin/formatters.js?release=20261219-aeris-motion-rc1": "c31d2f640922be1fc8a07f72afc9b05266456b42a506e1757432db8d62c01c08",
  "/tools.js?release=20261219-aeris-motion-rc1": "3cbb30294cb8157380b5d291024baabf991891efadcda8e2e04fbcd7329c154d",
  "/js/tools/catalog.js?release=20261219-aeris-motion-rc1": "b80848397175242a97f67a2d820d4afbf26ebe99469bc6b459b3b5d2249874e7",
  "/js/tools/file.js?release=20261219-aeris-motion-rc1": "2f7f8383ad06141b1aa34062e7b0c50c1b294ad6b67a86991fbf1cb1f21959a7",
  "/js/tools/image.js?release=20261219-aeris-motion-rc1": "72e55566ae1552d7a3ab0287f534d0722b3e8abaafb0cf25155f2a00114c4f76",
  "/js/tools/random.js?release=20261219-aeris-motion-rc1": "07a909b54d85e22ed13c2747a864e2227eeb67bd8679eafd7ae10bf950ff6fad",
  "/js/tools/runner.js?release=20261219-aeris-motion-rc1": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261219-aeris-motion-rc1": "faa0d608e744ac898a87c3e58ea1eb55a4f2eaba3bb52ef3ea882a444940a3f9",
  "/js/tools/text.js?release=20261219-aeris-motion-rc1": "2165af37647e8409a448497e92de9a661b2317fdb2705370049851c209aa20ca",
  "/workflows.js?release=20261219-aeris-motion-rc1": "97deaa2baaf3b251e95b95c8d184de73822489c7dd95ef45d904c026d1fbdf5a",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261219-aeris-motion-rc1": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261219-aeris-motion-rc1": "ec62cedeb822935378d4d447ca63f485304a766ef8b47b3d043964c42e54b7f8",
  "/js/core/feature-console.js?release=20261219-aeris-motion-rc1": "c21e082bb3a07795e9857e23c861d68eefea93119dc63495e6b7699e104a0064",
  "/js/core/startup.js?release=20261219-aeris-motion-rc1": "e24fd82ec5cebf001f7f49bc24845032fc2df833d91b34bc7e159f7d3e9521c5",
  "/js/core/home-widget-layout.js?release=20261219-aeris-motion-rc1": "de2252dfe8cf2a411d08f1634f2f5f69282713653e53a7523888a0d9377a22f7",
  "/js/core/home-widgets.js?release=20261219-aeris-motion-rc1": "239774037e5b04d89e552ca9a6f0d3a7b115fc39437efdc7ffb201261d01dbd7",
  "/js/core/home-widget-data.js?release=20261219-aeris-motion-rc1": "421742e8a493518083f61a2388c2905eda0e9d2ff027d31d25b72f2adb27e403",
  "/js/transfer/upload-part.js?release=20261219-aeris-motion-rc1": "7ef6c48e63d8e2c76da555ba4af275a06221f5e1c370b4d71aa2513b45d03129",
  "/js/core/lazy-controller.js?release=20261219-aeris-motion-rc1": "05e1e819793b8230383baf3e10cc21ea3a777f94845389f411500fbfdf1695fd",
  "/js/core/parked-rows.js?release=20261219-aeris-motion-rc1": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261219-aeris-motion-rc1": "829c3f2c455d82a5d878dc14cd02397c23c5e8f0953bc6edb88f7f61da7553bb",
  "/js/finance/format.js?release=20261219-aeris-motion-rc1": "f5b7641bab4823994c75f8b2174c3e63e8d980dedb4fcf1a2472b1404b7b1c90",
  "/js/tools/digest-worker.js?release=20261219-aeris-motion-rc1": "546f94d121f3396cc345a72a3f06763f9484e7b6b7dd5c1e0a72651fbe6f62d1",
  "/js/language/wrong-review.js?release=20261219-aeris-motion-rc1": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-motion-rc1": "a61811631df799617fb74eae4326592ca55188fcb7a23184ffb7d1700198d842",
  "/js/finance/money.js?release=20261219-aeris-motion-rc1": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261219-aeris-motion-rc1": "69d307d8ab8d8c7e825e1bf23ca598ff2dbd25248d5d04f15e5e7244d211a92f",
  "/js/account/policy-page.js?release=20261219-aeris-motion-rc1": "9455c1b3e5b0e405dd22c6615a78a63ae8c24d94be6cad9d1b916c6872600e4e",
  "/js/account/policy-version.js?release=20261219-aeris-motion-rc1": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261219-aeris-motion-rc1": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261219-aeris-motion-rc1": "fc3e78b34defc4e78a9bf4dc791140ba1ce32c33df14ed4ee69885368e4711a6",
  "/js/core/home-preferences.js?release=20261219-aeris-motion-rc1": "c3e6dbe5097e99c4752eb74a4cace6a6de8730e2762d0ec0abb222ddae8b69b2",
  "/js/core/home-floating.js?release=20261219-aeris-motion-rc1": "be4799dcb47b6f77361cbd5f5c07e49c1c6d88d32716038f7ec94d79de85ddaf",
  "/js/tools/room-store.js?release=20261219-aeris-motion-rc1": "5ada6b76c7af62fdcf64e8abfeff3bd1c889634ebe3adbbff51c24e38336a4b7",
  "/js/tools/room-client.js?release=20261219-aeris-motion-rc1": "8b7d3745d56adc4cafce429b87f0e891f090a884730ec647cabf904258dfe666",
  "/js/tools/room-crypto.js?release=20261219-aeris-motion-rc1": "697905620577a864615d281e2e41cacec8822c17b5664863b3b52f5abbdff6de",
  "/js/tools/room-media.js?release=20261219-aeris-motion-rc1": "9fd3724a5c5d26e1f91d53781c1edf299d811821f916b7cd541348a13b1db5d8",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-motion-rc1": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261219-aeris-motion-rc1": "984e853a899ef7db17d95d9831c9370698435193a810b635b2985a97f2923aed",
  "/js/language/study-plan.js?release=20261219-aeris-motion-rc1": "2a530dee97592e4f4b947afb607d988168595c7c657d1587909ee3d543cc6cc7",
  "/js/language/study-planner-view.js?release=20261219-aeris-motion-rc1": "3e87bb00d7c801a521ec55fac9b4df71cebd483551460defb3a838f7fc150645",
  "/js/tools/share-viewer.js?release=20261219-aeris-motion-rc1": "c778fab1cdc2813b8a1574e074027bbcf0a8fe08cf204bbd4c9ac999cfc14ca7",
  "/share-entry.js?release=20261219-aeris-motion-rc1": "4d62eb02b7322bba3dd6d266c8cfd92a7077d8b70dbf72b7d02cc018cf534952",
  "/js/language/pk.js?release=20261219-aeris-motion-rc1": "71b6d6af27ba2a21a9305bf7f8d1785a6fa001c51863575f3676437670d7be01",
  "/js/tools/workflow-rule.js?release=20261219-aeris-motion-rc1": "db863123260a940be91cb12e94e15017dd3a984986cd9318fea158a2eca96048",
  "/js/tools/workflow-automation.js?release=20261219-aeris-motion-rc1": "4325a7d6f09f1f037af4216dc311a40b193e50a0acb5cc79970702ca9e223b4a",
  "/js/account/event-copy.js?release=20261219-aeris-motion-rc1": "d845512a5526743677949e1349d1b261245d49379a5809a0af32f9abb7c1a0e9",
  "/js/tools/catalog-locales.js?release=20261219-aeris-motion-rc1": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261219-aeris-motion-rc1": "04acf6668035557d9071b6392af6f46ee1760d3e2d72aeb72744ffc00c868ab3",
  "/js/core/messages.js?release=20261219-aeris-motion-rc1": "d3c3695db601e4d6c83f6150a49fa97691c28c86db3b26b76a2f08924f4e9724",
  "/js/core/language-preference.js?release=20261219-aeris-motion-rc1": "c0ceeb6208b746e7925f962fd6c9cd6d88c0eb3d4040caa084b1b338f117ba16",
  "/js/core/i18n.js?release=20261219-aeris-motion-rc1": "3777e5a50042439730bb9a9a95c39f29021e85f459b4c6911289bb8c03bf9f94",
  "/js/account/backup-envelope.js?release=20261219-aeris-motion-rc1": "3cfd4d90337ca188c5b6e419dcb57dd0377fa16a1825eb0824ddd54385af0ef0",
  "/js/account/security-copy.js?release=20261219-aeris-motion-rc1": "02d45364ae5d18ba30925f98d5dfdfc8a13ce88b91b2ffb0ecf53b3f25217c6c",
  "/js/account/site-messages.js?release=20261219-aeris-motion-rc1": "07f12bc175a33436330a053f8d6527c57b52bab7e93cd1e8566f7b1817d2f88e",
  "/js/admin/console.js?release=20261219-aeris-motion-rc1": "d6ce50ce7c013c9e23ef4f8a47145d8422d56545f88deed4050ee999108ed73b",
  "/js/core/html.js?release=20261219-aeris-motion-rc1": "2e58d0cc769cae7239a37731fe7bae080503b4fb7df170d97cf2704f46c60944",
  "/js/core/messages/features.js?release=20261219-aeris-motion-rc1": "809fbd110a91f55c7fe8be23eb02fca1ed63636b715141202d5f37c89c56d619",
  "/js/core/messages/operations.js?release=20261219-aeris-motion-rc1": "bc288856ca026909514553476d07c364eed08069662d575aa03b0308426694b6",
  "/js/core/messages/services.js?release=20261219-aeris-motion-rc1": "5e0fce1b47c9bb2fc13e22113b3dc1708b85e81168cdf51aca1485ad7ff31025",
  "/js/core/messages/workspace.js?release=20261219-aeris-motion-rc1": "a421d5324d7ccae592d5561da9dd44417007c7c76a526b4dd8910f7b24dbf985",
  "/js/core/offline-recovery.js?release=20261219-aeris-motion-rc1": "3a7a3d52301fa8a2caf16d2a7ecbac805ce126c2d02f5e5e11fbb058f375b096",
  "/js/core/product-updates.js?release=20261219-aeris-motion-rc1": "5be4a50a202a0c5f91069e603a1576674f1a240a32aba9f15f97ba869dcef83d",
  "/js/core/public-trial.js?release=20261219-aeris-motion-rc1": "46bf6814362f37f6ac52621e4f169a1d52198229a890ef58cf984013f4789393",
  "/js/finance/ledger-model.js?release=20261219-aeris-motion-rc1": "c74003ff4792d4caa71431a19ae4e35fcc1748ec1f14b01525255858bc14af19",
  "/js/language/practice.js?release=20261219-aeris-motion-rc1": "4278e18bcf40c7e05a5603ea442a601b4c9909099ff2458d9630da8d8b9bc2cc",
  "/js/language/review.js?release=20261219-aeris-motion-rc1": "5b8c0e6afc1198648defb73c5f2f94c1ad7a05294e95e215c0236e3e4fea98ec",
  "/js/language/session-storage.js?release=20261219-aeris-motion-rc1": "c4de65b4b24b68f2c30c409ad497d0677f22a4ecb68d6f131765dbd10853d89d",
  "/js/language/study-dashboard.js?release=20261219-aeris-motion-rc1": "b359c180bb01c21918c787896eabc066093af5f73bdbc2166f69aa1d83a69465",
  "/js/language/sync-controller.js?release=20261219-aeris-motion-rc1": "1d9438ee36225199febdb04fcc2e85353812fb5e360548734582f1dc2e3770fd",
  "/js/membership/checkout.js?release=20261219-aeris-motion-rc1": "bacc1a56f990b12e1c3d5b2ee4c367130254e45d006755032ef2d7caef42b344",
  "/js/tools/file-image-view.js?release=20261219-aeris-motion-rc1": "c4d8ea33b8808f26c254f43e16a0f4e96b599a9f1608c3bcf89e99c130dea085",
  "/js/tools/random-view.js?release=20261219-aeris-motion-rc1": "718f02a6f1ee748bf9949de2987571f2b16fa513ce78058204864f32e3d1f9fd",
  "/js/tools/text-view.js?release=20261219-aeris-motion-rc1": "16626de905890f29c621168a58aee0d2f8961209acb428893316f96ca8e29191",
  "/js/tools/workflow-edges.js?release=20261219-aeris-motion-rc1": "73ce3410cb61fb2ddc09f252eff3d346c798ecdf8279d1c83cc2df5c4e91b748",
  "/js/tools/workflow-io.js?release=20261219-aeris-motion-rc1": "811188f24f3f38f4d2b4eecb0f23a1cc503e9ad58ff6b78ad2a94ce3f12d0d3c",
  "/js/tools/workflow-runner.js?release=20261219-aeris-motion-rc1": "abe42a6a0b12d872a8568c5904db86f7981b109bbba13f655665d37ed594aa45",
  "/js/transfer/queue.js?release=20261219-aeris-motion-rc1": "806ad0e094c879242b7b4be97f598c39d5021e516e8b2b9712c8f5e8da96c5ca",
  "/js/core/entry-guard.js?release=20261219-aeris-motion-rc1": "c7b18569fbbbd0ef79ce1fc90671ff36eadc0c82daf6a8c24b6c78935a26fc17",
  "/assets/knowledge.css?release=20261219-aeris-motion-rc1": "7215540826736af0699450ebde1641a5a97c9c24a6e4b4046afc60bbe7a58ec7",
  "/assets/curriculum.css?release=20261219-aeris-motion-rc1": "e6bcab389fbaaf72e23a2ecbe04f3a0ea96aa6369e3d0c719e43eae4184c98c4",
  "/assets/profile.css?release=20261219-aeris-motion-rc1": "832612419e4af339c82b60637f2c9db88fefdd3e36ba762f00c3a951ed122740",
  "/js/core/status-capsule.js?release=20261219-aeris-motion-rc1": "13b1d6a4af33d992d9c973bb8c7662bca423eb10e9098b9ba85d4b6be7b1d2e3"
});
const PUBLICATION_HASH = "dbd0ae3afadb6d6dbb8ccbb2c4228cde2e0fd1fafbfb39cd6c38edd680587950";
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
