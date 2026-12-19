const CACHE = "wyj-shell-20261219-aeris-hotfix-66-es-modules";
const RELEASE = "20261219-aeris-hotfix-66";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261219-aeris-hotfix-66",
  "/product-ui.css?release=20261219-aeris-hotfix-66",
  "/design-system.css?release=20261219-aeris-hotfix-66",
  "/public-experience.css?release=20261219-aeris-hotfix-66",
  "/workspace-experience.css?release=20261219-aeris-hotfix-66",
  "/spatial-experience.css?release=20261219-aeris-hotfix-66",
  "/changelog.js?release=20261219-aeris-hotfix-66",
  "/learning-sync.js?release=20261219-aeris-hotfix-66",
  "/app.js?release=20261219-aeris-hotfix-66",
  "/js/core/api.js?release=20261219-aeris-hotfix-66",
  "/js/core/changelog.js?release=20261219-aeris-hotfix-66",
  "/js/core/capabilities.js?release=20261219-aeris-hotfix-66",
  "/js/core/config.js?release=20261219-aeris-hotfix-66",
  "/js/core/router.js?release=20261219-aeris-hotfix-66",
  "/js/core/session.js?release=20261219-aeris-hotfix-66",
  "/js/core/storage.js?release=20261219-aeris-hotfix-66",
  "/js/core/ui.js?release=20261219-aeris-hotfix-66",
  "/js/core/design-system.js?release=20261219-aeris-hotfix-66",
  "/js/core/public-ui-policy.js?release=20261219-aeris-hotfix-66",
  "/js/core/download.js?release=20261219-aeris-hotfix-66",
  "/js/core/perf.js?release=20261219-aeris-hotfix-66",
  "/js/core/motion.js?release=20261219-aeris-hotfix-66",
  "/js/core/keyed-list.js?release=20261219-aeris-hotfix-66",
  "/js/core/public-experience.js?release=20261219-aeris-hotfix-66",
  "/favicon.ico?release=20261219-aeris-hotfix-66",
  "/assets/brand/favicon-32.png?release=20261219-aeris-hotfix-66",
  "/assets/brand/apple-touch-icon.png?release=20261219-aeris-hotfix-66",
  "/assets/brand/aeris-maskable-512.png?release=20261219-aeris-hotfix-66",
  "/assets/brand/aeris-lockup.png?release=20261219-aeris-hotfix-66",
  "/icon-192.png?release=20261219-aeris-hotfix-66",
  "/icon-512.png?release=20261219-aeris-hotfix-66",
  "/js/finance/app.js?release=20261219-aeris-hotfix-66",
  "/js/finance/candidates.js?release=20261219-aeris-hotfix-66",
  "/js/finance/disclosure.js?release=20261219-aeris-hotfix-66",
  "/js/finance/notification-ledger.js?release=20261219-aeris-hotfix-66",
  "/js/transfer/app.js?release=20261219-aeris-hotfix-66",
  "/js/transfer/updates.js?release=20261219-aeris-hotfix-66",
  "/js/language/achievements.js?release=20261219-aeris-hotfix-66",
  "/js/language/history.js?release=20261219-aeris-hotfix-66",
  "/js/language/pdf.js?release=20261219-aeris-hotfix-66",
  "/js/language/mastery.js?release=20261219-aeris-hotfix-66",
  "/js/language/mastery-state.js?release=20261219-aeris-hotfix-66",
  "/js/language/mastery-journal.js?release=20261219-aeris-hotfix-66",
  "/js/language/quiz.js?release=20261219-aeris-hotfix-66",
  "/js/language/speech.js?release=20261219-aeris-hotfix-66",
  "/js/language/speech-rate.js?release=20261219-aeris-hotfix-66",
  "/js/language/sync-adapter.js?release=20261219-aeris-hotfix-66",
  "/js/language/wrong-book.js?release=20261219-aeris-hotfix-66",
  "/js/membership/account.js?release=20261219-aeris-hotfix-66",
  "/js/membership/plans.js?release=20261219-aeris-hotfix-66",
  "/js/membership/recharge.js?release=20261219-aeris-hotfix-66",
  "/js/admin/formatters.js?release=20261219-aeris-hotfix-66",
  "/tools.js?release=20261219-aeris-hotfix-66",
  "/js/tools/catalog.js?release=20261219-aeris-hotfix-66",
  "/js/tools/file.js?release=20261219-aeris-hotfix-66",
  "/js/tools/image.js?release=20261219-aeris-hotfix-66",
  "/js/tools/random.js?release=20261219-aeris-hotfix-66",
  "/js/tools/runner.js?release=20261219-aeris-hotfix-66",
  "/js/tools/temporary.js?release=20261219-aeris-hotfix-66",
  "/js/tools/text.js?release=20261219-aeris-hotfix-66",
  "/workflows.js?release=20261219-aeris-hotfix-66",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261219-aeris-hotfix-66",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261219-aeris-hotfix-66", "/js/core/feature-console.js?release=20261219-aeris-hotfix-66");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261219-aeris-hotfix-66");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261219-aeris-hotfix-66");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261219-aeris-hotfix-66", "/js/core/home-widget-data.js?release=20261219-aeris-hotfix-66");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261219-aeris-hotfix-66");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261219-aeris-hotfix-66", "/js/core/parked-rows.js?release=20261219-aeris-hotfix-66", "/js/core/dashboard.js?release=20261219-aeris-hotfix-66", "/js/finance/format.js?release=20261219-aeris-hotfix-66", "/js/tools/digest-worker.js?release=20261219-aeris-hotfix-66");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261219-aeris-hotfix-66",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-hotfix-66",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261219-aeris-hotfix-66"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261219-aeris-hotfix-66", "/js/account/policy-page.js?release=20261219-aeris-hotfix-66", "/js/account/policy-version.js?release=20261219-aeris-hotfix-66", "/js/account/password-policy.js?release=20261219-aeris-hotfix-66", "/js/account/password-fields.js?release=20261219-aeris-hotfix-66"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261219-aeris-hotfix-66"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261219-aeris-hotfix-66",
  "/js/tools/room-client.js?release=20261219-aeris-hotfix-66",
  "/js/tools/room-crypto.js?release=20261219-aeris-hotfix-66",
  "/js/tools/room-media.js?release=20261219-aeris-hotfix-66",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-hotfix-66",
  "/js/tools/room.js?release=20261219-aeris-hotfix-66",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261219-aeris-hotfix-66",
  "/js/language/study-planner-view.js?release=20261219-aeris-hotfix-66",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261219-aeris-hotfix-66",
  "/share-entry.js?release=20261219-aeris-hotfix-66",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261219-aeris-hotfix-66"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261219-aeris-hotfix-66",
  "/js/tools/workflow-automation.js?release=20261219-aeris-hotfix-66",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261219-aeris-hotfix-66",
  "/js/tools/catalog-locales.js?release=20261219-aeris-hotfix-66",
  "/js/core/locale.js?release=20261219-aeris-hotfix-66",
  "/js/core/messages.js?release=20261219-aeris-hotfix-66",
  "/js/core/language-preference.js?release=20261219-aeris-hotfix-66",
  "/js/core/i18n.js?release=20261219-aeris-hotfix-66",
];
const TASK54_SHELL = [
  "/js/account/backup-envelope.js?release=20261219-aeris-hotfix-66",
  "/js/account/security-copy.js?release=20261219-aeris-hotfix-66",
  "/js/account/site-messages.js?release=20261219-aeris-hotfix-66",
  "/js/admin/console.js?release=20261219-aeris-hotfix-66",
  "/js/core/html.js?release=20261219-aeris-hotfix-66",
  "/js/core/messages/features.js?release=20261219-aeris-hotfix-66",
  "/js/core/messages/operations.js?release=20261219-aeris-hotfix-66",
  "/js/core/messages/services.js?release=20261219-aeris-hotfix-66",
  "/js/core/messages/workspace.js?release=20261219-aeris-hotfix-66",
  "/js/core/offline-recovery.js?release=20261219-aeris-hotfix-66",
  "/js/core/product-updates.js?release=20261219-aeris-hotfix-66",
  "/js/core/public-trial.js?release=20261219-aeris-hotfix-66",
  "/js/finance/ledger-model.js?release=20261219-aeris-hotfix-66",
  "/js/language/practice.js?release=20261219-aeris-hotfix-66",
  "/js/language/review.js?release=20261219-aeris-hotfix-66",
  "/js/language/session-storage.js?release=20261219-aeris-hotfix-66",
  "/js/language/study-dashboard.js?release=20261219-aeris-hotfix-66",
  "/js/language/sync-controller.js?release=20261219-aeris-hotfix-66",
  "/js/membership/checkout.js?release=20261219-aeris-hotfix-66",
  "/js/tools/file-image-view.js?release=20261219-aeris-hotfix-66",
  "/js/tools/random-view.js?release=20261219-aeris-hotfix-66",
  "/js/tools/text-view.js?release=20261219-aeris-hotfix-66",
  "/js/tools/workflow-edges.js?release=20261219-aeris-hotfix-66",
  "/js/tools/workflow-io.js?release=20261219-aeris-hotfix-66",
  "/js/tools/workflow-runner.js?release=20261219-aeris-hotfix-66",
  "/js/transfer/queue.js?release=20261219-aeris-hotfix-66",
];
const TASK57_SHELL = [
  "/js/core/entry-guard.js?release=20261219-aeris-hotfix-66",
  "/assets/knowledge.css?release=20261219-aeris-hotfix-66",
  "/assets/curriculum.css?release=20261219-aeris-hotfix-66",
  "/assets/profile.css?release=20261219-aeris-hotfix-66",
];
const TASK59_SHELL = ["/js/core/status-capsule.js?release=20261219-aeris-hotfix-66"];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL, ...TASK54_SHELL, ...TASK57_SHELL, ...TASK59_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "7d56c159494907892decf1082b1b5276f2b4335e643aef8fdc35b52a76e6c740",
  "/index.html": "7d56c159494907892decf1082b1b5276f2b4335e643aef8fdc35b52a76e6c740",
  "/styles.css?release=20261219-aeris-hotfix-66": "cb4dad7abefb9fbf6af98fd4777b810d191c4bb34cea4fda0b5e8378838e217e",
  "/product-ui.css?release=20261219-aeris-hotfix-66": "841326a40373ed3f1165b40bc85f342cdf0ef386193077a71c97fd25fe220fb7",
  "/design-system.css?release=20261219-aeris-hotfix-66": "c307b853f72a951907d1cad1110d6128bc4376752f524f5a67a927ed7d103ee9",
  "/public-experience.css?release=20261219-aeris-hotfix-66": "b4aa864de06416fa27b1eedb770012a758d7421acea75a4f41233a79e0b072f9",
  "/workspace-experience.css?release=20261219-aeris-hotfix-66": "707c37ba4ae5580b491d46e447d36ce30c61aa005f9fa581860068af2480b4bc",
  "/spatial-experience.css?release=20261219-aeris-hotfix-66": "ee46afa1f9b8d96c578835e5eb4f946cb222fde6c30c10018c3add5aa0b4d36a",
  "/changelog.js?release=20261219-aeris-hotfix-66": "519cfdb043b729ed3e817bf8ff44005a60125e3ef5e7b435d44a357b086f582c",
  "/learning-sync.js?release=20261219-aeris-hotfix-66": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261219-aeris-hotfix-66": "264229b53df17ae78dc3917ef3917f5d5803d4b0593d43b84680cb64fe0a2883",
  "/js/core/api.js?release=20261219-aeris-hotfix-66": "73fe20208ee0503692290c859e0191ef109c2b58fa0217c6a4ea4c6f5051f7f7",
  "/js/core/changelog.js?release=20261219-aeris-hotfix-66": "5446fad64997055956d9c5d8cd3a27acb2d837994f54f5ac265281a937e6ce06",
  "/js/core/capabilities.js?release=20261219-aeris-hotfix-66": "e1f6f07f64f38e2db388051ab1f77cd434de40d8a5ddb62cf6d4cb6df90877d6",
  "/js/core/config.js?release=20261219-aeris-hotfix-66": "3e2870b8d5749f7a5dc5cb95e5476af64e4a6eb9bad1751e35a161f5de4cd4c1",
  "/js/core/router.js?release=20261219-aeris-hotfix-66": "706e76374c3253686669233aba056caf3052bd44a37f0250e67ae87e3f968bbb",
  "/js/core/session.js?release=20261219-aeris-hotfix-66": "35b18d79b273a7fd765bd2eb21fd0870ebb4261797d2d6b1f24913ca24c75302",
  "/js/core/storage.js?release=20261219-aeris-hotfix-66": "ab5897faf666a99a12de081023686403d44843420dac45befb4926f681869498",
  "/js/core/ui.js?release=20261219-aeris-hotfix-66": "420c32cf2d02ebf8f99cc0eccf528a703b73018f10d5f58a7a3f798446637832",
  "/js/core/design-system.js?release=20261219-aeris-hotfix-66": "8b13fdf3a6ff07553e1ec6f33483a2b38dbc25cff27dedbfe91d747214e9fc40",
  "/js/core/public-ui-policy.js?release=20261219-aeris-hotfix-66": "e349895c3fbe0a2bb9e4f4a8174e2ee3dfe7047474b4c281c7d58a44bc600e36",
  "/js/core/download.js?release=20261219-aeris-hotfix-66": "0a46a4699a7ea448a7cc1003eb09eb4a5127e78cb3605b77fcdef37a926a57eb",
  "/js/core/perf.js?release=20261219-aeris-hotfix-66": "2bce4076735960ae51b8f104580499caee7b4d53b88c7599e8cb77418bddfcc1",
  "/js/core/motion.js?release=20261219-aeris-hotfix-66": "bb30456214b837231e3971d907d428e13dcdf0ea4bb97c1fa8c7638e10e9a1f3",
  "/js/core/keyed-list.js?release=20261219-aeris-hotfix-66": "e54c060423adc448ab3f29d98158f27051db8e3702519eafcf2359f908e61d0c",
  "/js/core/public-experience.js?release=20261219-aeris-hotfix-66": "76df03a54aa62f5b61d395baa9a7951713c25a77394230b19bb32ce8d2d32dd7",
  "/js/finance/app.js?release=20261219-aeris-hotfix-66": "d74f99a250dcd080ca163569a427bb0b1be5fb26df76677ba7bdeda674d1f599",
  "/js/finance/candidates.js?release=20261219-aeris-hotfix-66": "c73a11d0b324286ee141ce4221d0c4d1c51c482b69cf38c00b1dfe4e8842fb30",
  "/js/finance/disclosure.js?release=20261219-aeris-hotfix-66": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261219-aeris-hotfix-66": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261219-aeris-hotfix-66": "bbea1667a2621c7d1a216d377caac08eec9d5e92294a39f178f237ca60054b73",
  "/js/transfer/updates.js?release=20261219-aeris-hotfix-66": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261219-aeris-hotfix-66": "d2f923970ba6f6377dbe599eae9536c9a2281264b22acc088f6056ae3c5ee2c0",
  "/js/language/history.js?release=20261219-aeris-hotfix-66": "6f05b267d80e0be5fbbaac3951c0c380f917de10bb76a5418c50fe56bf45b948",
  "/js/language/pdf.js?release=20261219-aeris-hotfix-66": "061c5c5c95394d0f0f68a83a6702fc448329be6c741fd3277427585678db17e6",
  "/js/language/mastery.js?release=20261219-aeris-hotfix-66": "c53ce105a8756c755563e772e929d3b4440ccebb4d3845a97135af0ac1f0798f",
  "/js/language/mastery-state.js?release=20261219-aeris-hotfix-66": "57f39641db3c71b5ce2502f8d7f46cf51467f86ed5a9213848d0285407f515f4",
  "/js/language/mastery-journal.js?release=20261219-aeris-hotfix-66": "73eaa97c19d13224870813c61675157aedc11f7bea431b22213c0e3abddd730d",
  "/js/language/quiz.js?release=20261219-aeris-hotfix-66": "df0523c870b19b6cb0bca6cef6b60f8339f9fc298d5407bb34deb0b07f41b501",
  "/js/language/speech.js?release=20261219-aeris-hotfix-66": "2d1e01af9a7ab98d88a1636b1a54a4d26f317bcdbce80f9e829279d212dbc48a",
  "/js/language/speech-rate.js?release=20261219-aeris-hotfix-66": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261219-aeris-hotfix-66": "b96a746537334dab8f1c745e2419b68a2496c403f8cd1288d146ec0e222bc190",
  "/js/language/wrong-book.js?release=20261219-aeris-hotfix-66": "9446b207ad47206814b2c46ba348de7932d21f6c103e5db640233a43df43755f",
  "/js/membership/account.js?release=20261219-aeris-hotfix-66": "7bf4bde764c1c7969de3f1ba22ba71adca92ff32792fe061f232ca4b548e3711",
  "/js/membership/plans.js?release=20261219-aeris-hotfix-66": "84dbeff74162d39e7f8034fa7163551c6aabf28e38632d07c0e61b4ca39c146a",
  "/js/membership/recharge.js?release=20261219-aeris-hotfix-66": "c49e252c5963ef1a40a20753f589826354bf4aaaf68b4160acbb998b836880ab",
  "/js/admin/formatters.js?release=20261219-aeris-hotfix-66": "c0106199fd6589adc881d3a63dcd69c55225f6a934e808dc1524b65247e9845b",
  "/tools.js?release=20261219-aeris-hotfix-66": "7b158d61a538e87f3529093b34af84ae01f79e1208201e79d2aefa8f88a7bd9f",
  "/js/tools/catalog.js?release=20261219-aeris-hotfix-66": "066a6eada70356342143252567bd4d00e564fadf1e735211030a3060734bb5eb",
  "/js/tools/file.js?release=20261219-aeris-hotfix-66": "03e3f120751a95770ded7fef8a73bbd4736bdfb3e2753e23a22a673577ac8249",
  "/js/tools/image.js?release=20261219-aeris-hotfix-66": "23bc22ae165998f03904eb4a355c52bc802dd943b767201e009d5c1b459639cd",
  "/js/tools/random.js?release=20261219-aeris-hotfix-66": "757745af1d7ac12168ca5a777b08cb464aa242ec8d445e653e9caf694bfe1e0f",
  "/js/tools/runner.js?release=20261219-aeris-hotfix-66": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261219-aeris-hotfix-66": "c70c3724d9a291ff7d56bd19125943bbb9a8b58831684528e8a9c23a170dbad4",
  "/js/tools/text.js?release=20261219-aeris-hotfix-66": "ae06480eacbd09e848f621268ac68aa23cf48df1e4e54d5e9e989a2ea2da6239",
  "/workflows.js?release=20261219-aeris-hotfix-66": "b0c479f08dcc5ea9e8f26c81a26dbd9c62e24adbf27824d07d53aea10c401c4d",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261219-aeris-hotfix-66": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261219-aeris-hotfix-66": "3ae5d17e909b7fdc91e6bdf93f5d8db799555f2dc351c3b2919801ebc2e4fcdd",
  "/js/core/feature-console.js?release=20261219-aeris-hotfix-66": "7b322f02037bda8c3f203db9f6caa1eabd0311df6ab27eadb9300baa83bbb00a",
  "/js/core/startup.js?release=20261219-aeris-hotfix-66": "3b107aacc09968519376efcce3281374d734f0f5954f9e0b619ce65cd34187f0",
  "/js/core/home-widget-layout.js?release=20261219-aeris-hotfix-66": "35b21926af5e1761c9484d3483408df21720145ee8432f673261ddbea0b8ba01",
  "/js/core/home-widgets.js?release=20261219-aeris-hotfix-66": "c8dc93f7ebac213857e64e8a6d4a737bbe593b150260f99126cf79f8cd3a496f",
  "/js/core/home-widget-data.js?release=20261219-aeris-hotfix-66": "5260256bcb4756aea82e3da18fd21ef082058a4b35f3a6fe0aadee194ffd1cad",
  "/js/transfer/upload-part.js?release=20261219-aeris-hotfix-66": "eced04869cdbce95328258e01cbcead4e951575c22b26d73425a7cfe726e8e06",
  "/js/core/lazy-controller.js?release=20261219-aeris-hotfix-66": "05e1e819793b8230383baf3e10cc21ea3a777f94845389f411500fbfdf1695fd",
  "/js/core/parked-rows.js?release=20261219-aeris-hotfix-66": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261219-aeris-hotfix-66": "d502f628c18bff74627dcf917bb297f4f1392b4867d98fd9cf1d2cdab1b8f467",
  "/js/finance/format.js?release=20261219-aeris-hotfix-66": "f1c788483e7490143559a00a3e0db3c927666c6455f11db60f6a3879d426e422",
  "/js/tools/digest-worker.js?release=20261219-aeris-hotfix-66": "62db0af6171844aa5238e68eb9b35492ef60405fad117b572e5f576ef00fab6b",
  "/js/language/wrong-review.js?release=20261219-aeris-hotfix-66": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-hotfix-66": "6545eb4cd88b731c1f1a3ebc2e52fe90b160c0ee5bbfc66423e24c89ed051848",
  "/js/finance/money.js?release=20261219-aeris-hotfix-66": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261219-aeris-hotfix-66": "df3412358e81695556c4e01dad1fa5730626cecefe1aad45c14716618639c9ef",
  "/js/account/policy-page.js?release=20261219-aeris-hotfix-66": "a3cd3f3576d907273864ec580e5505752aafa304af27bf48e63badeddcaf6805",
  "/js/account/policy-version.js?release=20261219-aeris-hotfix-66": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261219-aeris-hotfix-66": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261219-aeris-hotfix-66": "16d7dac968545eba4879653ecb3e6ebdd635bbcd06eda5ab719283b7442f8e8d",
  "/js/core/home-preferences.js?release=20261219-aeris-hotfix-66": "4272f6c207f0589e403bd65b3d0a100d0d1e37019eaefe0ae4025fa3eb15b2be",
  "/js/tools/room-store.js?release=20261219-aeris-hotfix-66": "829be95be8d54f9d723b5607803d90e718ace044ce7ce9c58fca79ce90777c30",
  "/js/tools/room-client.js?release=20261219-aeris-hotfix-66": "f3ca66786ecaf8174c1b08e231e68692218d96fc9ff140f99e7f172936eab251",
  "/js/tools/room-crypto.js?release=20261219-aeris-hotfix-66": "1dc0af62d6504813e7389e5c56c97033644fb98ee0f4f4de9daaf05b3bc00de9",
  "/js/tools/room-media.js?release=20261219-aeris-hotfix-66": "5075817d5f7149f602e4de0d1ff19baa3fc01089621f8eec77b4a02d4ff4f656",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-hotfix-66": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261219-aeris-hotfix-66": "e3c9c67a3aaf62e0d466bf3f3adbfe585ea7db8ee260f333d6ab3820dc5c976c",
  "/js/language/study-plan.js?release=20261219-aeris-hotfix-66": "1760fd620c2176ac30e1e9eccc56c2f950e7fe8729ebe28086c99d717110c1c1",
  "/js/language/study-planner-view.js?release=20261219-aeris-hotfix-66": "b2f01e59ad1e7e5dcfff78c424934332185199ea123c8d3fb8b764206f165e7b",
  "/js/tools/share-viewer.js?release=20261219-aeris-hotfix-66": "ad0ed58b9f980cf4d3a8d5fd4132f63516930af09092f1ba2ac97203abec8a92",
  "/share-entry.js?release=20261219-aeris-hotfix-66": "0cd128738ed09332a9faede679a56f37d1f784d9c3d8df0e666d9994bebb9dcd",
  "/js/language/pk.js?release=20261219-aeris-hotfix-66": "486165d348ff7e6552e47e389c6b08b8ab3200b31f31ffe3698f1a80894d4a49",
  "/js/tools/workflow-rule.js?release=20261219-aeris-hotfix-66": "dddec639529e5724332fa36707f9464164f0ddcba5fe1ac150839567b74d5dad",
  "/js/tools/workflow-automation.js?release=20261219-aeris-hotfix-66": "f018bd17d291af1857f1f8eb2030a7d27ef9d2572c47b7d209db8827fa4c3914",
  "/js/account/event-copy.js?release=20261219-aeris-hotfix-66": "9c9ba6ad07842a89b7e153e80e7d51137e7e079294dc5e980a8d74db0885a81a",
  "/js/tools/catalog-locales.js?release=20261219-aeris-hotfix-66": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261219-aeris-hotfix-66": "04acf6668035557d9071b6392af6f46ee1760d3e2d72aeb72744ffc00c868ab3",
  "/js/core/messages.js?release=20261219-aeris-hotfix-66": "ab0bcfffd99ffa2783efc78fc625827f6e3fe5c54bda5b07c568c743c41d02f4",
  "/js/core/language-preference.js?release=20261219-aeris-hotfix-66": "a71b60422074e8b5d0f89e888c4a81dbf661a1e4e8abea9d0c1c1edc14c6c56f",
  "/js/core/i18n.js?release=20261219-aeris-hotfix-66": "2a52208abadfb2a830757d022a9f8bbbe6cf3421878d38c0e77475aaec7a380d",
  "/js/account/backup-envelope.js?release=20261219-aeris-hotfix-66": "ca1b628d5d69cea2403ba5fd1d1e97804d2d2b21169a26bca67490266389fa3e",
  "/js/account/security-copy.js?release=20261219-aeris-hotfix-66": "6ba3658fa68b5248c946da4bed2863cf03b3f32fda6dc5aae78e5b0f6828d53f",
  "/js/account/site-messages.js?release=20261219-aeris-hotfix-66": "121b6eb12e1bd7360316fb9a4c924e7c319df4ec16fc526c70c4787fbe1fabba",
  "/js/admin/console.js?release=20261219-aeris-hotfix-66": "2b7d376575a02321ef0f1dc8c1bd4dfcbbf95fc89f124792c8c4d8af879ec0b0",
  "/js/core/html.js?release=20261219-aeris-hotfix-66": "2e58d0cc769cae7239a37731fe7bae080503b4fb7df170d97cf2704f46c60944",
  "/js/core/messages/features.js?release=20261219-aeris-hotfix-66": "19e2b33c9f48509b618ef91b060eac1af719be1e9045a255804dd74e7a69ce88",
  "/js/core/messages/operations.js?release=20261219-aeris-hotfix-66": "bdb5c97c63856ab7212318a70e6bb30ca4b4bfdad2de85ba3c5ad42a6398a93a",
  "/js/core/messages/services.js?release=20261219-aeris-hotfix-66": "5e0fce1b47c9bb2fc13e22113b3dc1708b85e81168cdf51aca1485ad7ff31025",
  "/js/core/messages/workspace.js?release=20261219-aeris-hotfix-66": "71fdccb797e1bb6831a3e205321930e6f2dc100f54360c30341386119a42e52e",
  "/js/core/offline-recovery.js?release=20261219-aeris-hotfix-66": "c0c4e82ef939447b5780338cfa5936033307038ae15f9fd6a78fe839e4c25bc5",
  "/js/core/product-updates.js?release=20261219-aeris-hotfix-66": "af363cdff59ad58bd3c0cca6a3171746c3584b375524879ab8a50fd215537305",
  "/js/core/public-trial.js?release=20261219-aeris-hotfix-66": "b6f64ee9d076d87f93962682c1489daace802137113a2ee8a34726b85d44affa",
  "/js/finance/ledger-model.js?release=20261219-aeris-hotfix-66": "8a69ea2d119ed263ff1757d49241fae318a435c8caeaa3a65e4024ca7a89c89d",
  "/js/language/practice.js?release=20261219-aeris-hotfix-66": "0d6f9d190a1ef1846f142314b98910d8d53deddad5dfb417688dddb1367b4b99",
  "/js/language/review.js?release=20261219-aeris-hotfix-66": "62b46d3de793eb3c048b099b7ccadcaeb397e9449bc6335fc4d1d354034bac77",
  "/js/language/session-storage.js?release=20261219-aeris-hotfix-66": "05e1b6a724e3b6d07507bdbc00c00d95b9e7a0e49ccc68dd8f21f54f327e7be6",
  "/js/language/study-dashboard.js?release=20261219-aeris-hotfix-66": "114fbc96c4e511d6659ec9c2f91c0171afca35fa84249f37e56d10eb0883e234",
  "/js/language/sync-controller.js?release=20261219-aeris-hotfix-66": "a0624f4805552db118244403fb176f814c8f4e9d20ed957ea84f114236977406",
  "/js/membership/checkout.js?release=20261219-aeris-hotfix-66": "2e9b577e6f07f303ab11dabd78a78033a53d2b9f31493d4248991ca9a5110d39",
  "/js/tools/file-image-view.js?release=20261219-aeris-hotfix-66": "1d4fc0528a06340d2e07981aa004a30b50048a5a656fc1218ae8baeb89c953e5",
  "/js/tools/random-view.js?release=20261219-aeris-hotfix-66": "371650d7f33c08dbb903851102f1c3d62b4215fc47b5906e01de5345d0664cac",
  "/js/tools/text-view.js?release=20261219-aeris-hotfix-66": "d181ed0acde629403ab8a47465ec9b3581cb0ca2aade7ea2cb5286096a0e98e5",
  "/js/tools/workflow-edges.js?release=20261219-aeris-hotfix-66": "73ce3410cb61fb2ddc09f252eff3d346c798ecdf8279d1c83cc2df5c4e91b748",
  "/js/tools/workflow-io.js?release=20261219-aeris-hotfix-66": "811188f24f3f38f4d2b4eecb0f23a1cc503e9ad58ff6b78ad2a94ce3f12d0d3c",
  "/js/tools/workflow-runner.js?release=20261219-aeris-hotfix-66": "abe42a6a0b12d872a8568c5904db86f7981b109bbba13f655665d37ed594aa45",
  "/js/transfer/queue.js?release=20261219-aeris-hotfix-66": "806ad0e094c879242b7b4be97f598c39d5021e516e8b2b9712c8f5e8da96c5ca",
  "/js/core/entry-guard.js?release=20261219-aeris-hotfix-66": "c7b18569fbbbd0ef79ce1fc90671ff36eadc0c82daf6a8c24b6c78935a26fc17",
  "/assets/knowledge.css?release=20261219-aeris-hotfix-66": "7215540826736af0699450ebde1641a5a97c9c24a6e4b4046afc60bbe7a58ec7",
  "/assets/curriculum.css?release=20261219-aeris-hotfix-66": "e6bcab389fbaaf72e23a2ecbe04f3a0ea96aa6369e3d0c719e43eae4184c98c4",
  "/assets/profile.css?release=20261219-aeris-hotfix-66": "832612419e4af339c82b60637f2c9db88fefdd3e36ba762f00c3a951ed122740",
  "/js/core/status-capsule.js?release=20261219-aeris-hotfix-66": "f8265b9b7475fe739fcad8ff9fb70773af53e16e50192fc8f08b56b0b3a857bd"
});
const PUBLICATION_HASH = "623fcc080347071da6ffa8aeda102e777f562e878f3564e32bc13f12b122386a";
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
