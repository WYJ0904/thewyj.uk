const CACHE = "wyj-shell-20261219-aeris-task57-loading-es-modules";
const RELEASE = "20261219-aeris-task57-loading";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261219-aeris-task57-loading",
  "/product-ui.css?release=20261219-aeris-task57-loading",
  "/design-system.css?release=20261219-aeris-task57-loading",
  "/public-experience.css?release=20261219-aeris-task57-loading",
  "/workspace-experience.css?release=20261219-aeris-task57-loading",
  "/spatial-experience.css?release=20261219-aeris-task57-loading",
  "/changelog.js?release=20261219-aeris-task57-loading",
  "/learning-sync.js?release=20261219-aeris-task57-loading",
  "/app.js?release=20261219-aeris-task57-loading",
  "/js/core/api.js?release=20261219-aeris-task57-loading",
  "/js/core/changelog.js?release=20261219-aeris-task57-loading",
  "/js/core/capabilities.js?release=20261219-aeris-task57-loading",
  "/js/core/config.js?release=20261219-aeris-task57-loading",
  "/js/core/router.js?release=20261219-aeris-task57-loading",
  "/js/core/session.js?release=20261219-aeris-task57-loading",
  "/js/core/storage.js?release=20261219-aeris-task57-loading",
  "/js/core/ui.js?release=20261219-aeris-task57-loading",
  "/js/core/design-system.js?release=20261219-aeris-task57-loading",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task57-loading",
  "/js/core/download.js?release=20261219-aeris-task57-loading",
  "/js/core/perf.js?release=20261219-aeris-task57-loading",
  "/js/core/motion.js?release=20261219-aeris-task57-loading",
  "/js/core/keyed-list.js?release=20261219-aeris-task57-loading",
  "/js/core/public-experience.js?release=20261219-aeris-task57-loading",
  "/favicon.ico?release=20261219-aeris-task57-loading",
  "/assets/brand/favicon-32.png?release=20261219-aeris-task57-loading",
  "/assets/brand/apple-touch-icon.png?release=20261219-aeris-task57-loading",
  "/assets/brand/aeris-maskable-512.png?release=20261219-aeris-task57-loading",
  "/assets/brand/aeris-lockup.png?release=20261219-aeris-task57-loading",
  "/icon-192.png?release=20261219-aeris-task57-loading",
  "/icon-512.png?release=20261219-aeris-task57-loading",
  "/js/finance/app.js?release=20261219-aeris-task57-loading",
  "/js/finance/candidates.js?release=20261219-aeris-task57-loading",
  "/js/finance/disclosure.js?release=20261219-aeris-task57-loading",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task57-loading",
  "/js/transfer/app.js?release=20261219-aeris-task57-loading",
  "/js/transfer/updates.js?release=20261219-aeris-task57-loading",
  "/js/language/achievements.js?release=20261219-aeris-task57-loading",
  "/js/language/history.js?release=20261219-aeris-task57-loading",
  "/js/language/pdf.js?release=20261219-aeris-task57-loading",
  "/js/language/mastery.js?release=20261219-aeris-task57-loading",
  "/js/language/mastery-state.js?release=20261219-aeris-task57-loading",
  "/js/language/mastery-journal.js?release=20261219-aeris-task57-loading",
  "/js/language/quiz.js?release=20261219-aeris-task57-loading",
  "/js/language/speech.js?release=20261219-aeris-task57-loading",
  "/js/language/speech-rate.js?release=20261219-aeris-task57-loading",
  "/js/language/sync-adapter.js?release=20261219-aeris-task57-loading",
  "/js/language/wrong-book.js?release=20261219-aeris-task57-loading",
  "/js/membership/account.js?release=20261219-aeris-task57-loading",
  "/js/membership/plans.js?release=20261219-aeris-task57-loading",
  "/js/membership/recharge.js?release=20261219-aeris-task57-loading",
  "/js/admin/formatters.js?release=20261219-aeris-task57-loading",
  "/tools.js?release=20261219-aeris-task57-loading",
  "/js/tools/catalog.js?release=20261219-aeris-task57-loading",
  "/js/tools/file.js?release=20261219-aeris-task57-loading",
  "/js/tools/image.js?release=20261219-aeris-task57-loading",
  "/js/tools/random.js?release=20261219-aeris-task57-loading",
  "/js/tools/runner.js?release=20261219-aeris-task57-loading",
  "/js/tools/temporary.js?release=20261219-aeris-task57-loading",
  "/js/tools/text.js?release=20261219-aeris-task57-loading",
  "/workflows.js?release=20261219-aeris-task57-loading",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261219-aeris-task57-loading",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261219-aeris-task57-loading", "/js/core/feature-console.js?release=20261219-aeris-task57-loading");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261219-aeris-task57-loading");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261219-aeris-task57-loading");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261219-aeris-task57-loading", "/js/core/home-widget-data.js?release=20261219-aeris-task57-loading");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261219-aeris-task57-loading");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261219-aeris-task57-loading", "/js/core/parked-rows.js?release=20261219-aeris-task57-loading", "/js/core/dashboard.js?release=20261219-aeris-task57-loading", "/js/finance/format.js?release=20261219-aeris-task57-loading", "/js/tools/digest-worker.js?release=20261219-aeris-task57-loading");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261219-aeris-task57-loading",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task57-loading",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261219-aeris-task57-loading"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261219-aeris-task57-loading", "/js/account/policy-page.js?release=20261219-aeris-task57-loading", "/js/account/policy-version.js?release=20261219-aeris-task57-loading", "/js/account/password-policy.js?release=20261219-aeris-task57-loading", "/js/account/password-fields.js?release=20261219-aeris-task57-loading"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261219-aeris-task57-loading", "/js/core/home-floating.js?release=20261219-aeris-task57-loading"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261219-aeris-task57-loading",
  "/js/tools/room-client.js?release=20261219-aeris-task57-loading",
  "/js/tools/room-crypto.js?release=20261219-aeris-task57-loading",
  "/js/tools/room-media.js?release=20261219-aeris-task57-loading",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task57-loading",
  "/js/tools/room.js?release=20261219-aeris-task57-loading",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261219-aeris-task57-loading",
  "/js/language/study-planner-view.js?release=20261219-aeris-task57-loading",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261219-aeris-task57-loading",
  "/share-entry.js?release=20261219-aeris-task57-loading",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261219-aeris-task57-loading"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261219-aeris-task57-loading",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task57-loading",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261219-aeris-task57-loading",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task57-loading",
  "/js/core/locale.js?release=20261219-aeris-task57-loading",
  "/js/core/messages.js?release=20261219-aeris-task57-loading",
  "/js/core/language-preference.js?release=20261219-aeris-task57-loading",
  "/js/core/i18n.js?release=20261219-aeris-task57-loading",
];
const TASK57_SHELL = [
  "/js/core/entry-guard.js?release=20261219-aeris-task57-loading",
  "/assets/knowledge.css?release=20261219-aeris-task57-loading",
  "/assets/curriculum.css?release=20261219-aeris-task57-loading",
  "/assets/profile.css?release=20261219-aeris-task57-loading",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL, ...TASK57_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "778feff03f798abd4cb2a9dce6b324891f3ad4879af9b9cd15e40ed5c46ec242",
  "/index.html": "778feff03f798abd4cb2a9dce6b324891f3ad4879af9b9cd15e40ed5c46ec242",
  "/styles.css?release=20261219-aeris-task57-loading": "6eea35328b59e367cfb2d2005e7ae933e8e21bff1e443894f453d1b7bf968738",
  "/product-ui.css?release=20261219-aeris-task57-loading": "76c7c2432e58b73d93ff645527aec90090956eb3bf2e0ef7adfc4af5decf30d3",
  "/design-system.css?release=20261219-aeris-task57-loading": "e9751c95e136b361b0c5e4315a983d6338dc43ff973037a93f62cad3e99059ae",
  "/public-experience.css?release=20261219-aeris-task57-loading": "dc8bc39fca1580c4d4002751c558f901e6aa56b65458c778f04334790edc2e79",
  "/workspace-experience.css?release=20261219-aeris-task57-loading": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261219-aeris-task57-loading": "5590a5714c97d1350cb0c855bfeeacb990cf028b75331bb0a624caae61bd3656",
  "/changelog.js?release=20261219-aeris-task57-loading": "0c81349662bceba2fc9da2f77b4d4a5f5cb16c1254c8a08e911411bff8c81ba5",
  "/learning-sync.js?release=20261219-aeris-task57-loading": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261219-aeris-task57-loading": "d8ef8dd8d650a61ab9170874e69bed358542625d9eabcf384a5a3a2cc0f8d096",
  "/js/core/api.js?release=20261219-aeris-task57-loading": "fe8203c0c5652877291da933fa7014070a4dd58e69eb261461f3d2a7455cbb5b",
  "/js/core/changelog.js?release=20261219-aeris-task57-loading": "a29ed1eafe79f24477f955571dccf5ec623d884bf57d248a4229f866bd50921d",
  "/js/core/capabilities.js?release=20261219-aeris-task57-loading": "b42cbf2d536cd5451f2e05916e2d869f22f0efcb5b14233d053dce5740491ff9",
  "/js/core/config.js?release=20261219-aeris-task57-loading": "b919a6bdd5e7dc449ba27f494666af4f2bdbf231183a6893ebc74ac408090e75",
  "/js/core/router.js?release=20261219-aeris-task57-loading": "c359a84137f86618a485674ecd75446105f3d5050f6f90d9fe63772eff770690",
  "/js/core/session.js?release=20261219-aeris-task57-loading": "0ee9cdbe4c92c1e9ea610947c441e4c45723dde5a581a44602702ec61e71d475",
  "/js/core/storage.js?release=20261219-aeris-task57-loading": "29db82ad0951692bec56cddd6c8b99ab73ab098c004fc46f09796e71c7cd0cb8",
  "/js/core/ui.js?release=20261219-aeris-task57-loading": "09389540ceb07391aae532ba5daddaf2b6e002ad02e9a89812bf899cb04ee25e",
  "/js/core/design-system.js?release=20261219-aeris-task57-loading": "94cadcdcd7906183f232f2e3a721e2f917cccd2f13e040d13604f13a32dff055",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task57-loading": "1f062db7ac575897fbe48b06a8b0c019c42e0eb1c1b8792884f9020de4ef9659",
  "/js/core/download.js?release=20261219-aeris-task57-loading": "7c9e2aab9a64907df2d5e95ae110fcbc00254c3fc13c88862a652a6ef0faca40",
  "/js/core/perf.js?release=20261219-aeris-task57-loading": "18c2fd5ad0344203502c7c21facc70328d6527ab52b13209fc9f409c6e709d46",
  "/js/core/motion.js?release=20261219-aeris-task57-loading": "3549bdfd766a53750864520f555f04aef1ec348500018c51d5327c2dd158ffa9",
  "/js/core/keyed-list.js?release=20261219-aeris-task57-loading": "0d0d11ba3a971bf7ce7045d61747dc4f8208e17d037ad905467093fa3e52c5cb",
  "/js/core/public-experience.js?release=20261219-aeris-task57-loading": "194d56e736e976c50a726cdd6a4b25b93c3df1e94c2902ef8001162ea1fb1a1f",
  "/js/finance/app.js?release=20261219-aeris-task57-loading": "ebf6ecf1717209dcb811609aea8559845d704acb0edab05bb627c14ea7ba4d5f",
  "/js/finance/candidates.js?release=20261219-aeris-task57-loading": "887a1867abe2b6b925187228c99c09f4074302756751ba7ed80a60581d08d04b",
  "/js/finance/disclosure.js?release=20261219-aeris-task57-loading": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task57-loading": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261219-aeris-task57-loading": "341eaeaa2445b1932fd7d4e9e479ad9495b2aa3f06cfee6905c1bb6691fa829d",
  "/js/transfer/updates.js?release=20261219-aeris-task57-loading": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261219-aeris-task57-loading": "c419384a290c7cfe0f902a37b81a8c6282af01ca261c31c7c6ca7add69e46009",
  "/js/language/history.js?release=20261219-aeris-task57-loading": "dc7fda4a862de6578ef30b59297ca2afcd74075835dbd3f1d1ff9fcb5f619e8c",
  "/js/language/pdf.js?release=20261219-aeris-task57-loading": "131f07e35748f6c246b094bbe3b6e36d2dd62583c8ed2978c12ec2fcd764c3e6",
  "/js/language/mastery.js?release=20261219-aeris-task57-loading": "b41838750f336cdaf749baf1851c365e4af62c57b8d40af646bf068cd6c2917e",
  "/js/language/mastery-state.js?release=20261219-aeris-task57-loading": "a28e7662b94a755408e1b887eb37eb037f6190a424652cc7041783d172b6a3eb",
  "/js/language/mastery-journal.js?release=20261219-aeris-task57-loading": "73f892fc10a52a99a7c05ae8925eba00ffb5f8308009629cc136159afd6483ab",
  "/js/language/quiz.js?release=20261219-aeris-task57-loading": "21acb3707a147d634212c79aba269609e72ce5483621f193c5fd167a12da7aa0",
  "/js/language/speech.js?release=20261219-aeris-task57-loading": "c08f551e6eee36ba0962a6b5da4033e669742eea43a22a139f3146d628945d6d",
  "/js/language/speech-rate.js?release=20261219-aeris-task57-loading": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261219-aeris-task57-loading": "ddb435675c6eae47aaac67b702373cdff7b570e02155c6728d8bb19f0fdfe240",
  "/js/language/wrong-book.js?release=20261219-aeris-task57-loading": "d1b35074f3a506728003f146c276ad3499aabc0c84c0642471fb4d849c2614ce",
  "/js/membership/account.js?release=20261219-aeris-task57-loading": "328c235d731e6bb6f69a557002b3c4135a6ec25ec766f215bb6870ae99d16e07",
  "/js/membership/plans.js?release=20261219-aeris-task57-loading": "f0bf6900c1dbe810b8755592f43aad295557adb64569eb5624f691046d9b1c6a",
  "/js/membership/recharge.js?release=20261219-aeris-task57-loading": "4826cc430c00545f87e8644e7cc6b1425bd9e7bc55dce03c9481f9ad2aa0525f",
  "/js/admin/formatters.js?release=20261219-aeris-task57-loading": "91d6ce29a703daf77c9712cb30c93c541258b1f402529283bac8f405e58cb389",
  "/tools.js?release=20261219-aeris-task57-loading": "d8e6cd6bddc1834fc3969f316b682c7d99303a22963100ca34d0abe7862ef175",
  "/js/tools/catalog.js?release=20261219-aeris-task57-loading": "c05e249fad1c0eb74e9d5b08b5b68ec1c0dee94e49cc1d04d8fde0fa08a75a9b",
  "/js/tools/file.js?release=20261219-aeris-task57-loading": "90b0fc754c3e309ebb5dd59f0ea996dee66581ff04c93d9044cc6c9cf8667e82",
  "/js/tools/image.js?release=20261219-aeris-task57-loading": "2758c7c5737f7e758fec45b1daa21f7e801dd1e18a7b380ae3c8ab4f2df8a632",
  "/js/tools/random.js?release=20261219-aeris-task57-loading": "5a9ea1a43707b21183d4531246e47641f6b52c3ec658fc24ac9225fd4d8dcd38",
  "/js/tools/runner.js?release=20261219-aeris-task57-loading": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261219-aeris-task57-loading": "1238f51e39fd4cb88b51045653f3f60c2078c08fbfe9f0428dd7347ccce26e30",
  "/js/tools/text.js?release=20261219-aeris-task57-loading": "7e404780a5413d182869cbe175e2a77b72bf6862ca7412a20f70104dd783dde0",
  "/workflows.js?release=20261219-aeris-task57-loading": "0aebf1ed1ae12b78f2ff6ad5482bcaf0067af3b06bff04c7d3c54fce68fbd030",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261219-aeris-task57-loading": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261219-aeris-task57-loading": "086576683997e717f9de8d74842f084a83f3ba53432f86bfc269ccfa2dd8998d",
  "/js/core/feature-console.js?release=20261219-aeris-task57-loading": "fed11efd97e537637395970c06664d3b5e06d428943f5a2aae005bbb23f848a1",
  "/js/core/startup.js?release=20261219-aeris-task57-loading": "e41ed7abba75f4334a026ece88491105237d2d6ac40a6158813725830b2e58c6",
  "/js/core/home-widget-layout.js?release=20261219-aeris-task57-loading": "f1442a9cc5f63e0f9920d75e1eb10a0955be6f014d6ad10b18dd7270dee51c9b",
  "/js/core/home-widgets.js?release=20261219-aeris-task57-loading": "de5e26d017ac1c231e27eb12fcffc4fb173f7d036f2d0664c36649a6aab943f5",
  "/js/core/home-widget-data.js?release=20261219-aeris-task57-loading": "95aa503c79e7d2b9e1183b7c8b650c694b5dd971589a2ced66b50927fb453ee3",
  "/js/transfer/upload-part.js?release=20261219-aeris-task57-loading": "77c4e57eca6fecbfc8f1199d5914bcdb25b1d18f4d9c4724ea9d8c900f1bddc9",
  "/js/core/lazy-controller.js?release=20261219-aeris-task57-loading": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261219-aeris-task57-loading": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261219-aeris-task57-loading": "690883526427cfee2a9214ba842d95a40ef2508f4fe1f4d0a4a9e9ae8bb48df9",
  "/js/finance/format.js?release=20261219-aeris-task57-loading": "f4bf560dc3aa8a7a5214dd1de7539caf8ba03c4f787f034c9369b89565bcb18d",
  "/js/tools/digest-worker.js?release=20261219-aeris-task57-loading": "db72ee0a20645191779393326c53726e0f5faeb7bd9e5f25388f9f8ca3cc416b",
  "/js/language/wrong-review.js?release=20261219-aeris-task57-loading": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task57-loading": "d942d166d577a4c580f59ebf214af1265a09485712ba570fe7173cac4f4dd7da",
  "/js/finance/money.js?release=20261219-aeris-task57-loading": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261219-aeris-task57-loading": "8347380ef4af48921c47a06e2a0ba5087778a27675dcafa810ff12878886b1ad",
  "/js/account/policy-page.js?release=20261219-aeris-task57-loading": "320f641239bcd81d2ff3ffb5623c8f3156f54e54560925290d71d852d5433020",
  "/js/account/policy-version.js?release=20261219-aeris-task57-loading": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261219-aeris-task57-loading": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261219-aeris-task57-loading": "6b995e11647a006a71ab66966403f6ff1befa5f048c3dde4427decc38297b409",
  "/js/core/home-preferences.js?release=20261219-aeris-task57-loading": "72327b81736ae4cdc528020c02ae9fe6f1ba41a434a4659ca7b187e577c6cb9a",
  "/js/core/home-floating.js?release=20261219-aeris-task57-loading": "199dbf52463a8f73e0e3e07797f731e70387beba1985abdd76e729dd7aec6dcb",
  "/js/tools/room-store.js?release=20261219-aeris-task57-loading": "0178e890cc06f91417a3204faa0da172197d6e5290560f914a27bf8fdddc8435",
  "/js/tools/room-client.js?release=20261219-aeris-task57-loading": "68c2720408c78c07101f26f2e2c3936732ea0c6e6cd6459fe84c76fb6e8b5bbf",
  "/js/tools/room-crypto.js?release=20261219-aeris-task57-loading": "3664ffd4ca28c0c72a13d9c85b60d63d724e188d147292c535a6f73fcad84ebf",
  "/js/tools/room-media.js?release=20261219-aeris-task57-loading": "ac9d89431cf63de8bf9b0cb67e6c4379c3afd48a4f470b1001fd84a8f254c687",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task57-loading": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261219-aeris-task57-loading": "fe92e144d28f2766d344a5a6262391e2bd8e2450f926c84f360d63b58c953110",
  "/js/language/study-plan.js?release=20261219-aeris-task57-loading": "1498a8ca9e755762468d65ae7c7d517052e525611c7400c0562ee3d3129c5e1d",
  "/js/language/study-planner-view.js?release=20261219-aeris-task57-loading": "c6bdd9c33239a1bfe5ac373693681a2f946f194c3412352810e24dfa6361d24b",
  "/js/tools/share-viewer.js?release=20261219-aeris-task57-loading": "982da1b1f3dfc719093d2024e1538fda3f24b6b691c4b03a635bd5c297cf3ed9",
  "/share-entry.js?release=20261219-aeris-task57-loading": "126b0f94cc8c1b976faf3a3e2b3201394d81c92fc3b170d786d96f2c105da883",
  "/js/language/pk.js?release=20261219-aeris-task57-loading": "13f0cfcb1f43f1080073a1b0611023757eb8927bd2535b758ff5fa772074c675",
  "/js/tools/workflow-rule.js?release=20261219-aeris-task57-loading": "3410f9b69faa880c2ac3feececbc8422e48fc0dd603e1e65a483335ecc92e51e",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task57-loading": "4643e2f2f9cfb493662ec1277954f2c4b76c0bfb1629540bad3e86bc684c9584",
  "/js/account/event-copy.js?release=20261219-aeris-task57-loading": "d2ed0c98880fe5895d35e28795f8b41fe09934f828ae64dc27177de696a999d6",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task57-loading": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261219-aeris-task57-loading": "04acf6668035557d9071b6392af6f46ee1760d3e2d72aeb72744ffc00c868ab3",
  "/js/core/messages.js?release=20261219-aeris-task57-loading": "b92e4fca8d56dc279657579b53ab7213d68419c08ddb07df76eacc5087d5ff53",
  "/js/core/language-preference.js?release=20261219-aeris-task57-loading": "bdf03d3ffb36cd75defdb74518ad145c465e3bcfa173f54da2c1e23c558d4dd4",
  "/js/core/i18n.js?release=20261219-aeris-task57-loading": "964fa4deffc4075a1f3091ff7acd36388b866702bf8e0d152a7d638dec8260b6",
  "/js/core/entry-guard.js?release=20261219-aeris-task57-loading": "c7b18569fbbbd0ef79ce1fc90671ff36eadc0c82daf6a8c24b6c78935a26fc17",
  "/assets/knowledge.css?release=20261219-aeris-task57-loading": "7215540826736af0699450ebde1641a5a97c9c24a6e4b4046afc60bbe7a58ec7",
  "/assets/curriculum.css?release=20261219-aeris-task57-loading": "6c1311a82a9d6bcd95eb388d855ed63777b057e18ccfda58d94378a975952285",
  "/assets/profile.css?release=20261219-aeris-task57-loading": "832612419e4af339c82b60637f2c9db88fefdd3e36ba762f00c3a951ed122740"
});
const PUBLICATION_HASH = "618725eff43278a63ad8ac75981392a4092c9efaa0d62a40817627fc37222d77";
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
