const CACHE = "wyj-shell-20261219-aeris-motion-rc2-es-modules";
const RELEASE = "20261219-aeris-motion-rc2";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261219-aeris-motion-rc2",
  "/product-ui.css?release=20261219-aeris-motion-rc2",
  "/design-system.css?release=20261219-aeris-motion-rc2",
  "/public-experience.css?release=20261219-aeris-motion-rc2",
  "/workspace-experience.css?release=20261219-aeris-motion-rc2",
  "/spatial-experience.css?release=20261219-aeris-motion-rc2",
  "/changelog.js?release=20261219-aeris-motion-rc2",
  "/learning-sync.js?release=20261219-aeris-motion-rc2",
  "/app.js?release=20261219-aeris-motion-rc2",
  "/js/core/api.js?release=20261219-aeris-motion-rc2",
  "/js/core/changelog.js?release=20261219-aeris-motion-rc2",
  "/js/core/capabilities.js?release=20261219-aeris-motion-rc2",
  "/js/core/config.js?release=20261219-aeris-motion-rc2",
  "/js/core/router.js?release=20261219-aeris-motion-rc2",
  "/js/core/session.js?release=20261219-aeris-motion-rc2",
  "/js/core/storage.js?release=20261219-aeris-motion-rc2",
  "/js/core/ui.js?release=20261219-aeris-motion-rc2",
  "/js/core/design-system.js?release=20261219-aeris-motion-rc2",
  "/js/core/public-ui-policy.js?release=20261219-aeris-motion-rc2",
  "/js/core/download.js?release=20261219-aeris-motion-rc2",
  "/js/core/perf.js?release=20261219-aeris-motion-rc2",
  "/js/core/motion.js?release=20261219-aeris-motion-rc2",
  "/js/core/keyed-list.js?release=20261219-aeris-motion-rc2",
  "/js/core/public-experience.js?release=20261219-aeris-motion-rc2",
  "/favicon.ico?release=20261219-aeris-motion-rc2",
  "/assets/brand/favicon-32.png?release=20261219-aeris-motion-rc2",
  "/assets/brand/apple-touch-icon.png?release=20261219-aeris-motion-rc2",
  "/assets/brand/aeris-maskable-512.png?release=20261219-aeris-motion-rc2",
  "/assets/brand/aeris-lockup.png?release=20261219-aeris-motion-rc2",
  "/icon-192.png?release=20261219-aeris-motion-rc2",
  "/icon-512.png?release=20261219-aeris-motion-rc2",
  "/js/finance/app.js?release=20261219-aeris-motion-rc2",
  "/js/finance/candidates.js?release=20261219-aeris-motion-rc2",
  "/js/finance/disclosure.js?release=20261219-aeris-motion-rc2",
  "/js/finance/notification-ledger.js?release=20261219-aeris-motion-rc2",
  "/js/transfer/app.js?release=20261219-aeris-motion-rc2",
  "/js/transfer/updates.js?release=20261219-aeris-motion-rc2",
  "/js/language/achievements.js?release=20261219-aeris-motion-rc2",
  "/js/language/history.js?release=20261219-aeris-motion-rc2",
  "/js/language/pdf.js?release=20261219-aeris-motion-rc2",
  "/js/language/mastery.js?release=20261219-aeris-motion-rc2",
  "/js/language/mastery-state.js?release=20261219-aeris-motion-rc2",
  "/js/language/mastery-journal.js?release=20261219-aeris-motion-rc2",
  "/js/language/quiz.js?release=20261219-aeris-motion-rc2",
  "/js/language/speech.js?release=20261219-aeris-motion-rc2",
  "/js/language/speech-rate.js?release=20261219-aeris-motion-rc2",
  "/js/language/sync-adapter.js?release=20261219-aeris-motion-rc2",
  "/js/language/wrong-book.js?release=20261219-aeris-motion-rc2",
  "/js/membership/account.js?release=20261219-aeris-motion-rc2",
  "/js/membership/plans.js?release=20261219-aeris-motion-rc2",
  "/js/membership/recharge.js?release=20261219-aeris-motion-rc2",
  "/js/admin/formatters.js?release=20261219-aeris-motion-rc2",
  "/tools.js?release=20261219-aeris-motion-rc2",
  "/js/tools/catalog.js?release=20261219-aeris-motion-rc2",
  "/js/tools/file.js?release=20261219-aeris-motion-rc2",
  "/js/tools/image.js?release=20261219-aeris-motion-rc2",
  "/js/tools/random.js?release=20261219-aeris-motion-rc2",
  "/js/tools/runner.js?release=20261219-aeris-motion-rc2",
  "/js/tools/temporary.js?release=20261219-aeris-motion-rc2",
  "/js/tools/text.js?release=20261219-aeris-motion-rc2",
  "/workflows.js?release=20261219-aeris-motion-rc2",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261219-aeris-motion-rc2",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261219-aeris-motion-rc2", "/js/core/feature-console.js?release=20261219-aeris-motion-rc2");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261219-aeris-motion-rc2");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261219-aeris-motion-rc2");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261219-aeris-motion-rc2", "/js/core/home-widget-data.js?release=20261219-aeris-motion-rc2");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261219-aeris-motion-rc2");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261219-aeris-motion-rc2", "/js/core/parked-rows.js?release=20261219-aeris-motion-rc2", "/js/core/dashboard.js?release=20261219-aeris-motion-rc2", "/js/finance/format.js?release=20261219-aeris-motion-rc2", "/js/tools/digest-worker.js?release=20261219-aeris-motion-rc2");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261219-aeris-motion-rc2",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-motion-rc2",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261219-aeris-motion-rc2"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261219-aeris-motion-rc2", "/js/account/policy-page.js?release=20261219-aeris-motion-rc2", "/js/account/policy-version.js?release=20261219-aeris-motion-rc2", "/js/account/password-policy.js?release=20261219-aeris-motion-rc2", "/js/account/password-fields.js?release=20261219-aeris-motion-rc2"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261219-aeris-motion-rc2"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261219-aeris-motion-rc2",
  "/js/tools/room-client.js?release=20261219-aeris-motion-rc2",
  "/js/tools/room-crypto.js?release=20261219-aeris-motion-rc2",
  "/js/tools/room-media.js?release=20261219-aeris-motion-rc2",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-motion-rc2",
  "/js/tools/room.js?release=20261219-aeris-motion-rc2",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261219-aeris-motion-rc2",
  "/js/language/study-planner-view.js?release=20261219-aeris-motion-rc2",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261219-aeris-motion-rc2",
  "/share-entry.js?release=20261219-aeris-motion-rc2",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261219-aeris-motion-rc2"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261219-aeris-motion-rc2",
  "/js/tools/workflow-automation.js?release=20261219-aeris-motion-rc2",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261219-aeris-motion-rc2",
  "/js/tools/catalog-locales.js?release=20261219-aeris-motion-rc2",
  "/js/core/locale.js?release=20261219-aeris-motion-rc2",
  "/js/core/messages.js?release=20261219-aeris-motion-rc2",
  "/js/core/language-preference.js?release=20261219-aeris-motion-rc2",
  "/js/core/i18n.js?release=20261219-aeris-motion-rc2",
];
const TASK54_SHELL = [
  "/js/account/backup-envelope.js?release=20261219-aeris-motion-rc2",
  "/js/account/security-copy.js?release=20261219-aeris-motion-rc2",
  "/js/account/site-messages.js?release=20261219-aeris-motion-rc2",
  "/js/admin/console.js?release=20261219-aeris-motion-rc2",
  "/js/core/html.js?release=20261219-aeris-motion-rc2",
  "/js/core/messages/features.js?release=20261219-aeris-motion-rc2",
  "/js/core/messages/operations.js?release=20261219-aeris-motion-rc2",
  "/js/core/messages/services.js?release=20261219-aeris-motion-rc2",
  "/js/core/messages/workspace.js?release=20261219-aeris-motion-rc2",
  "/js/core/offline-recovery.js?release=20261219-aeris-motion-rc2",
  "/js/core/product-updates.js?release=20261219-aeris-motion-rc2",
  "/js/core/public-trial.js?release=20261219-aeris-motion-rc2",
  "/js/finance/ledger-model.js?release=20261219-aeris-motion-rc2",
  "/js/language/practice.js?release=20261219-aeris-motion-rc2",
  "/js/language/review.js?release=20261219-aeris-motion-rc2",
  "/js/language/session-storage.js?release=20261219-aeris-motion-rc2",
  "/js/language/study-dashboard.js?release=20261219-aeris-motion-rc2",
  "/js/language/sync-controller.js?release=20261219-aeris-motion-rc2",
  "/js/membership/checkout.js?release=20261219-aeris-motion-rc2",
  "/js/tools/file-image-view.js?release=20261219-aeris-motion-rc2",
  "/js/tools/random-view.js?release=20261219-aeris-motion-rc2",
  "/js/tools/text-view.js?release=20261219-aeris-motion-rc2",
  "/js/tools/workflow-edges.js?release=20261219-aeris-motion-rc2",
  "/js/tools/workflow-io.js?release=20261219-aeris-motion-rc2",
  "/js/tools/workflow-runner.js?release=20261219-aeris-motion-rc2",
  "/js/transfer/queue.js?release=20261219-aeris-motion-rc2",
];
const TASK57_SHELL = [
  "/js/core/entry-guard.js?release=20261219-aeris-motion-rc2",
  "/assets/knowledge.css?release=20261219-aeris-motion-rc2",
  "/assets/curriculum.css?release=20261219-aeris-motion-rc2",
  "/assets/profile.css?release=20261219-aeris-motion-rc2",
];
const TASK59_SHELL = ["/js/core/status-capsule.js?release=20261219-aeris-motion-rc2"];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL, ...TASK54_SHELL, ...TASK57_SHELL, ...TASK59_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "6d1f2604475b1e7ba7bd8e866e7e95d38c7a559f63b28aca318e91e9f8f08a32",
  "/index.html": "6d1f2604475b1e7ba7bd8e866e7e95d38c7a559f63b28aca318e91e9f8f08a32",
  "/styles.css?release=20261219-aeris-motion-rc2": "cb4dad7abefb9fbf6af98fd4777b810d191c4bb34cea4fda0b5e8378838e217e",
  "/product-ui.css?release=20261219-aeris-motion-rc2": "ec6f585e03013ea0d3230656ea0b6ffd8dd3204bf5b09d22985d2c7592fe969c",
  "/design-system.css?release=20261219-aeris-motion-rc2": "b65c4fadf0f6b92115b8720e82a4f7f1d94a35472a215595a7b2dec5d0bba640",
  "/public-experience.css?release=20261219-aeris-motion-rc2": "b4aa864de06416fa27b1eedb770012a758d7421acea75a4f41233a79e0b072f9",
  "/workspace-experience.css?release=20261219-aeris-motion-rc2": "6e8f1f3275875ef20551b296be394f2f34e111b1925624c2d2206452e29658c4",
  "/spatial-experience.css?release=20261219-aeris-motion-rc2": "dd114fd611c2638f7c6eda2d8b8a312f173001540a8ac2f078d8e717b5c6b466",
  "/changelog.js?release=20261219-aeris-motion-rc2": "e998d5b76eb8607b80846a7cd7675179d25cf58798a08766818c4b7aa8f6a1bf",
  "/learning-sync.js?release=20261219-aeris-motion-rc2": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261219-aeris-motion-rc2": "434451a7b5c20be40df0494df4a011f4aa7b6ed1e7fc4fc4e1dc3a81661e5717",
  "/js/core/api.js?release=20261219-aeris-motion-rc2": "93490093060c9ae94a30f1fe2d0b8b9ae635a7ab6767ee1f1e9daca1ec2ad7a4",
  "/js/core/changelog.js?release=20261219-aeris-motion-rc2": "64bf80dcf5c8dcd78208b6dc9a35996b6bff4e10c20ad8f953b5daa46d5f7923",
  "/js/core/capabilities.js?release=20261219-aeris-motion-rc2": "0eb3e34f2ee0511c6ec9440ced5a72f3d710f1f903c17959981adcc9b6c61868",
  "/js/core/config.js?release=20261219-aeris-motion-rc2": "18dd1376f06530a36d3d48c96b93ce6a259d85decc85e99b067cb3ae7e36743f",
  "/js/core/router.js?release=20261219-aeris-motion-rc2": "706e76374c3253686669233aba056caf3052bd44a37f0250e67ae87e3f968bbb",
  "/js/core/session.js?release=20261219-aeris-motion-rc2": "f5439210c9d977e764142cf569836a3d0518fd7e986461a6a92cf9c3850da7a6",
  "/js/core/storage.js?release=20261219-aeris-motion-rc2": "28c2ed745592b3ac407ec8f04da5ee0f8f3606390215956e4c277dd73f54db2a",
  "/js/core/ui.js?release=20261219-aeris-motion-rc2": "e2e5046e3335cee9c24f1c2985afd92766587d6bec61c4f4db4ca76b774d68f5",
  "/js/core/design-system.js?release=20261219-aeris-motion-rc2": "37a86af6cbad49c6149bb16c7555a1cc63be47f9c96e1416544e2e272d3090cb",
  "/js/core/public-ui-policy.js?release=20261219-aeris-motion-rc2": "6a7ff6cd291658663be0f75978948a384b40bf261df987093e5326e3c579a4af",
  "/js/core/download.js?release=20261219-aeris-motion-rc2": "03104d26c961dc41d35be10afcde4adf3f582004177313b7cc385d9cc693ce03",
  "/js/core/perf.js?release=20261219-aeris-motion-rc2": "77d6293dfe4f9ef34d6383b9a51ec2bc21dc9fde2b8209bfbe8da0e2e3733b60",
  "/js/core/motion.js?release=20261219-aeris-motion-rc2": "1aa3cbc170cfbca1e93919ed1f4fa762a9e58255e04ec12c7cd2be0b207203c1",
  "/js/core/keyed-list.js?release=20261219-aeris-motion-rc2": "59e27324fb02cda77325fe8baae3bd8d2b35490fe1a9cec698691457ad5db5c8",
  "/js/core/public-experience.js?release=20261219-aeris-motion-rc2": "da5f6c36e4d9a4a8975257ead03d63b7935a76c4e552d1d372f47e165bfe48ed",
  "/js/finance/app.js?release=20261219-aeris-motion-rc2": "d4d80d4776a4dbf3c3e9fef1329467c3a5b31974d171be7fb7db37e42e907f5b",
  "/js/finance/candidates.js?release=20261219-aeris-motion-rc2": "afa7b9338626878cbd1cd3527d965895a5b6995683b7f2e1292f43826221c0b2",
  "/js/finance/disclosure.js?release=20261219-aeris-motion-rc2": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261219-aeris-motion-rc2": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261219-aeris-motion-rc2": "b4270f84f919412ce4d669d840c66533a67c15ae5a1d88816b1cbe2bf04e154a",
  "/js/transfer/updates.js?release=20261219-aeris-motion-rc2": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261219-aeris-motion-rc2": "2bca0ad6dc7807699a34ac004cec4e310a8ba11d70d81e2e455a11dac730e9b3",
  "/js/language/history.js?release=20261219-aeris-motion-rc2": "acaecc24185c292d706e23eb7551281cc7c494c285308f825d45da52bff1994a",
  "/js/language/pdf.js?release=20261219-aeris-motion-rc2": "4d8e259969838c961c387b71c15f095106489bd6ea557585064736d504d19b59",
  "/js/language/mastery.js?release=20261219-aeris-motion-rc2": "07322ea9d859e89cdaf09dc4f2bed71cd3410773d1c038cab8297ed471169108",
  "/js/language/mastery-state.js?release=20261219-aeris-motion-rc2": "2bbe52c1732b494c9292ad860191521a0bf7d18ef4f500fe88d17835a7bb6a90",
  "/js/language/mastery-journal.js?release=20261219-aeris-motion-rc2": "eda7fa78458804219f35f2761d05f577accd9b9f9ea42b7731f812dd116a413d",
  "/js/language/quiz.js?release=20261219-aeris-motion-rc2": "afdd511b37043d1615db8cbb63c8326846232b2a93129e44572ab4751b5dfd26",
  "/js/language/speech.js?release=20261219-aeris-motion-rc2": "c638a0bcc0b5bd6ec528ed71e3edf0f09735367532ce6e6968279d58fc44e948",
  "/js/language/speech-rate.js?release=20261219-aeris-motion-rc2": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261219-aeris-motion-rc2": "bc95ec8c8e6642742f7d6875081bcd7d80212e0155b16a58543734a69ac4f2ce",
  "/js/language/wrong-book.js?release=20261219-aeris-motion-rc2": "fa1f9ac60e9e5e6a2b38c0f7a99b1a3947b13a95644460d9fe4fcb50569ced96",
  "/js/membership/account.js?release=20261219-aeris-motion-rc2": "64fb9c52efb90775544914ddd6f2325092e03beddde2750ca5a92f7f88a820d6",
  "/js/membership/plans.js?release=20261219-aeris-motion-rc2": "6b312e7d94b1f3ed11d350f13ee5073efbafea5c6bc1eea3af3294a75e0a6635",
  "/js/membership/recharge.js?release=20261219-aeris-motion-rc2": "3cddf6bf249c29cc9015d279897eede3e94c42ea9b246335ba91cb364a771a4f",
  "/js/admin/formatters.js?release=20261219-aeris-motion-rc2": "15203f03ba4d4f54e188f27f2a8fc4e4bfcdc2d879bd756de99af33dd655d79c",
  "/tools.js?release=20261219-aeris-motion-rc2": "7544500c2b95150df53aa04fbfeff0cc38b329d40d2081c8da448a7f1f854497",
  "/js/tools/catalog.js?release=20261219-aeris-motion-rc2": "2c65ebb3068e12a364deb7b6fe1d59f28cab5daa50300bc2247a3e4370eee1f3",
  "/js/tools/file.js?release=20261219-aeris-motion-rc2": "bee1beb40a403313e6d21b7123d62cd456d565a1b7620fbf20117f6781f85cfb",
  "/js/tools/image.js?release=20261219-aeris-motion-rc2": "288c2e31a6bbc91fe3ce7c9b902d93b854332eff84b8acac3d5c9880a8f6cbfb",
  "/js/tools/random.js?release=20261219-aeris-motion-rc2": "a34fdd71c132e384314deb6feb5ae0c5d087a7fd3af9fff165375a94a36e241f",
  "/js/tools/runner.js?release=20261219-aeris-motion-rc2": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261219-aeris-motion-rc2": "19e5b59f943792724d193657b42e28defa6f8460a5593db6fa8fdb3bf5ff2276",
  "/js/tools/text.js?release=20261219-aeris-motion-rc2": "521eafaad285e7182505122a8207445c7a16687f44d08307b63f2de88717e546",
  "/workflows.js?release=20261219-aeris-motion-rc2": "13614ce0b46dcaab049ef70b587091b92087165e91a2f638528adfc7e7c403d9",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261219-aeris-motion-rc2": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261219-aeris-motion-rc2": "8e404cca54efb62d40db7363941d892a0623d1c2b215c40642938bf4fd3a25ec",
  "/js/core/feature-console.js?release=20261219-aeris-motion-rc2": "1d9f55d3e184c3ca1a369478ce424cd630950758097bbade0576b839a7f0a939",
  "/js/core/startup.js?release=20261219-aeris-motion-rc2": "502cc84b91dc1cef053c55879d8b9b5672e0eeee9a9da17275dfe2042f2df4e3",
  "/js/core/home-widget-layout.js?release=20261219-aeris-motion-rc2": "3032038c8962aa62780536b7ac71718051868bc8ebfe7ba3fe4a089bee5f104a",
  "/js/core/home-widgets.js?release=20261219-aeris-motion-rc2": "8129d477f0ac61c57c6c32bd67e410a116611f04d172fb243185893c9efa0039",
  "/js/core/home-widget-data.js?release=20261219-aeris-motion-rc2": "1cc52476a7af428a49fc92a11eeeb3c5aaf7221b9ff086a14d91b52215d1dcb8",
  "/js/transfer/upload-part.js?release=20261219-aeris-motion-rc2": "0e5c788bc3581cff674411f64d8124092d3422860258d64ffeac3238b7975afd",
  "/js/core/lazy-controller.js?release=20261219-aeris-motion-rc2": "05e1e819793b8230383baf3e10cc21ea3a777f94845389f411500fbfdf1695fd",
  "/js/core/parked-rows.js?release=20261219-aeris-motion-rc2": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261219-aeris-motion-rc2": "fd46491aed43cdc80423db3e27df01152639ac7683ae8046f7fff673cc2749e0",
  "/js/finance/format.js?release=20261219-aeris-motion-rc2": "89408b08868b8f863688cd8e0b749dbf50cd76a04021d36b3237e74f37c21ac9",
  "/js/tools/digest-worker.js?release=20261219-aeris-motion-rc2": "032dd366aad921962f9af408f0b8b1eed9a1715e2f153ea918cc6936ce11ea8a",
  "/js/language/wrong-review.js?release=20261219-aeris-motion-rc2": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-motion-rc2": "256f30b94a5a2a288dbb6fca54620ce73db8100a14db92f442295424dabda9c4",
  "/js/finance/money.js?release=20261219-aeris-motion-rc2": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261219-aeris-motion-rc2": "2ac5f2d8437b51966eda2c42e3226b34a20ede149a461b018307d12aed95e011",
  "/js/account/policy-page.js?release=20261219-aeris-motion-rc2": "e677fdf27bae79252c1279f9160235f5e2abf88b0e4d0767a36b8a71918c9ada",
  "/js/account/policy-version.js?release=20261219-aeris-motion-rc2": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261219-aeris-motion-rc2": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261219-aeris-motion-rc2": "63fc7bf3bd2e554bb3526ca197962749cc165212b6da1c2273801642cdb25e98",
  "/js/core/home-preferences.js?release=20261219-aeris-motion-rc2": "794a484e27e0e2bdef74bc534950eec5068a171e07fb2571579ec1a3f0652a94",
  "/js/tools/room-store.js?release=20261219-aeris-motion-rc2": "343a497b2e06952a844e6c10fd6a764c5f0c2b704c88f1a54ef51d6cedabb836",
  "/js/tools/room-client.js?release=20261219-aeris-motion-rc2": "295ff2a2862e220e73ed8397f9cc57ef884e638cf1fea4becb26f3f3f766f0a7",
  "/js/tools/room-crypto.js?release=20261219-aeris-motion-rc2": "e8c6eb6e2225a859b270308404ee94d14234a7f4b9a4e075bfa9c3172af98764",
  "/js/tools/room-media.js?release=20261219-aeris-motion-rc2": "5c0cb57e0a177033ad4e81d7e9576cb1be645c874ea4becdb1fe32a250c364d3",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-motion-rc2": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261219-aeris-motion-rc2": "10240160b7cb261fb8119c6e8ebfe5c597b6dae9b0cbc3ab479bb8a762fd106e",
  "/js/language/study-plan.js?release=20261219-aeris-motion-rc2": "a3f4d42039971d7aee0202c8bb7c7272329af899026760c93655b8e3d21e51b8",
  "/js/language/study-planner-view.js?release=20261219-aeris-motion-rc2": "76ee958b2c96e5a19ea09bae331437a1dde147eb14ef3850f4296343a6224c68",
  "/js/tools/share-viewer.js?release=20261219-aeris-motion-rc2": "f217e997358dcb2f6a7d3feabe9d2c73568575dccdfd2f495f6f154af22f3d44",
  "/share-entry.js?release=20261219-aeris-motion-rc2": "c42eb7d63ca6f030d83796595d41dca61e37d6a2d05f075cd73930410b45c489",
  "/js/language/pk.js?release=20261219-aeris-motion-rc2": "5484df51ee5b4f88564330228eaa9635d846308f54e1e9f9dd784cee6d065bcd",
  "/js/tools/workflow-rule.js?release=20261219-aeris-motion-rc2": "6399fc9ff44933ad7039eb84a1a76671208b9eb795bd03ef7a6fb6bfb82afa30",
  "/js/tools/workflow-automation.js?release=20261219-aeris-motion-rc2": "52eda06afda44cb93fc6576870df3de972653112bbd08d32225e2bd6c0fb5a7a",
  "/js/account/event-copy.js?release=20261219-aeris-motion-rc2": "5c14e891d026b05398450e86e1a77b248ea1daa81a48b457783a8771d743ff55",
  "/js/tools/catalog-locales.js?release=20261219-aeris-motion-rc2": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261219-aeris-motion-rc2": "04acf6668035557d9071b6392af6f46ee1760d3e2d72aeb72744ffc00c868ab3",
  "/js/core/messages.js?release=20261219-aeris-motion-rc2": "e73f1741fbe8e2aff0b693d972c0fa212bdd3e8763c26a19394bbfd63bea53dc",
  "/js/core/language-preference.js?release=20261219-aeris-motion-rc2": "4a4209033843fb5956728844dda0e6c4e0170df87e9bb26a121de5c42dd0a8e0",
  "/js/core/i18n.js?release=20261219-aeris-motion-rc2": "3b114942452df422b9e6bcffc68a63c69f9013847e5ee89c2f691a092c2c35b8",
  "/js/account/backup-envelope.js?release=20261219-aeris-motion-rc2": "aff9f78b02b0ef47ae5e6197cb027ac13640391eff9a52b16bd58627ba39d117",
  "/js/account/security-copy.js?release=20261219-aeris-motion-rc2": "7a1fed69958e39def7c190f2ef2257eadcec6558a0b72e178ebe5713fd42fe96",
  "/js/account/site-messages.js?release=20261219-aeris-motion-rc2": "ee31d884686fdb80e5c02c10ed304e9b961bcbbd289432d83eee2db5703e266e",
  "/js/admin/console.js?release=20261219-aeris-motion-rc2": "34e48112638273e4818f05be5b66fa06f6150d1debbafdaaa4d431ddf00cbc8d",
  "/js/core/html.js?release=20261219-aeris-motion-rc2": "2e58d0cc769cae7239a37731fe7bae080503b4fb7df170d97cf2704f46c60944",
  "/js/core/messages/features.js?release=20261219-aeris-motion-rc2": "37b2d3f6f7c31e266a37528e4988812fb9df59e654714bac01f76d6da634f28d",
  "/js/core/messages/operations.js?release=20261219-aeris-motion-rc2": "bc288856ca026909514553476d07c364eed08069662d575aa03b0308426694b6",
  "/js/core/messages/services.js?release=20261219-aeris-motion-rc2": "5e0fce1b47c9bb2fc13e22113b3dc1708b85e81168cdf51aca1485ad7ff31025",
  "/js/core/messages/workspace.js?release=20261219-aeris-motion-rc2": "74ea98febff97e58906f88ec572cc2a4089bd9e30f68a0878c2ce6d98358ba24",
  "/js/core/offline-recovery.js?release=20261219-aeris-motion-rc2": "baf1cb6652da2744dac7b7e6d804395eb2151decb0066a3ee81f33f74e32bf55",
  "/js/core/product-updates.js?release=20261219-aeris-motion-rc2": "ebda51603fda5fce438c3e5fe4fcc4cfcc5656574c9f2329a69972f41e91592a",
  "/js/core/public-trial.js?release=20261219-aeris-motion-rc2": "f6bbf243f6760d3e05439a4e6974c37d5d892e9946d760929e12855c06092c77",
  "/js/finance/ledger-model.js?release=20261219-aeris-motion-rc2": "e3fbd900e21b02e8092fcdcef585be69f12cc8d443fd97131a0ba4d62435d775",
  "/js/language/practice.js?release=20261219-aeris-motion-rc2": "4c76fcb38437c69e262508e5a5d825ee63f53edcce4d79e1613c742cd82baede",
  "/js/language/review.js?release=20261219-aeris-motion-rc2": "09e7aad11fd1bc65c53910a599db0dc8a839be8a18a27f13df86329c4a9b8780",
  "/js/language/session-storage.js?release=20261219-aeris-motion-rc2": "d46c70c4a5c2f5eef053ac1d83c119af5b07298cf2695742ff04f453d832b8dd",
  "/js/language/study-dashboard.js?release=20261219-aeris-motion-rc2": "c52924691b8862042ad7e4dbae8208b5a7c2346166823ccef71134adeb1e17a5",
  "/js/language/sync-controller.js?release=20261219-aeris-motion-rc2": "a12867cabcb964b9d85e632bf20497d794a042a5e9476f7c582c34a94e03d2ed",
  "/js/membership/checkout.js?release=20261219-aeris-motion-rc2": "f88084ff15dd82daa4b305225d397438c72c4cfe03f467a84c726ca657e92b7b",
  "/js/tools/file-image-view.js?release=20261219-aeris-motion-rc2": "7799e26b419d90ce6c3c81750a4df39edb6f55efa8d14ae35f57fbd72c599bcb",
  "/js/tools/random-view.js?release=20261219-aeris-motion-rc2": "810aa5c15202ac26043de5618a9145affb7a60fdd721c42f17e7ba3110a05c75",
  "/js/tools/text-view.js?release=20261219-aeris-motion-rc2": "5681ded5811548aaf8e56bfa7ac06994ae62f5823c806ce01c3c8fdf00dd5ee7",
  "/js/tools/workflow-edges.js?release=20261219-aeris-motion-rc2": "73ce3410cb61fb2ddc09f252eff3d346c798ecdf8279d1c83cc2df5c4e91b748",
  "/js/tools/workflow-io.js?release=20261219-aeris-motion-rc2": "811188f24f3f38f4d2b4eecb0f23a1cc503e9ad58ff6b78ad2a94ce3f12d0d3c",
  "/js/tools/workflow-runner.js?release=20261219-aeris-motion-rc2": "abe42a6a0b12d872a8568c5904db86f7981b109bbba13f655665d37ed594aa45",
  "/js/transfer/queue.js?release=20261219-aeris-motion-rc2": "806ad0e094c879242b7b4be97f598c39d5021e516e8b2b9712c8f5e8da96c5ca",
  "/js/core/entry-guard.js?release=20261219-aeris-motion-rc2": "c7b18569fbbbd0ef79ce1fc90671ff36eadc0c82daf6a8c24b6c78935a26fc17",
  "/assets/knowledge.css?release=20261219-aeris-motion-rc2": "7215540826736af0699450ebde1641a5a97c9c24a6e4b4046afc60bbe7a58ec7",
  "/assets/curriculum.css?release=20261219-aeris-motion-rc2": "e6bcab389fbaaf72e23a2ecbe04f3a0ea96aa6369e3d0c719e43eae4184c98c4",
  "/assets/profile.css?release=20261219-aeris-motion-rc2": "832612419e4af339c82b60637f2c9db88fefdd3e36ba762f00c3a951ed122740",
  "/js/core/status-capsule.js?release=20261219-aeris-motion-rc2": "fee1fd56cfd870ca54ebd9d05e81d26f78ed288f5fb43a2d6b448c64dd8d2dc4"
});
const PUBLICATION_HASH = "a08370b0341f26e019423a4dc04c1e6d828bd89497106a6cff55a85f27fe582a";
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
