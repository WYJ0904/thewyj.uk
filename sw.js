const CACHE = "wyj-shell-20261219-aeris-task53-navigation-es-modules";
const RELEASE = "20261219-aeris-task53-navigation";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261219-aeris-task53-navigation",
  "/product-ui.css?release=20261219-aeris-task53-navigation",
  "/design-system.css?release=20261219-aeris-task53-navigation",
  "/public-experience.css?release=20261219-aeris-task53-navigation",
  "/workspace-experience.css?release=20261219-aeris-task53-navigation",
  "/spatial-experience.css?release=20261219-aeris-task53-navigation",
  "/changelog.js?release=20261219-aeris-task53-navigation",
  "/learning-sync.js?release=20261219-aeris-task53-navigation",
  "/app.js?release=20261219-aeris-task53-navigation",
  "/js/core/api.js?release=20261219-aeris-task53-navigation",
  "/js/core/changelog.js?release=20261219-aeris-task53-navigation",
  "/js/core/capabilities.js?release=20261219-aeris-task53-navigation",
  "/js/core/config.js?release=20261219-aeris-task53-navigation",
  "/js/core/router.js?release=20261219-aeris-task53-navigation",
  "/js/core/session.js?release=20261219-aeris-task53-navigation",
  "/js/core/storage.js?release=20261219-aeris-task53-navigation",
  "/js/core/ui.js?release=20261219-aeris-task53-navigation",
  "/js/core/design-system.js?release=20261219-aeris-task53-navigation",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task53-navigation",
  "/js/core/download.js?release=20261219-aeris-task53-navigation",
  "/js/core/perf.js?release=20261219-aeris-task53-navigation",
  "/js/core/motion.js?release=20261219-aeris-task53-navigation",
  "/js/core/keyed-list.js?release=20261219-aeris-task53-navigation",
  "/js/core/public-experience.js?release=20261219-aeris-task53-navigation",
  "/favicon.ico?release=20261219-aeris-task53-navigation",
  "/assets/brand/favicon-32.png?release=20261219-aeris-task53-navigation",
  "/assets/brand/apple-touch-icon.png?release=20261219-aeris-task53-navigation",
  "/assets/brand/aeris-maskable-512.png?release=20261219-aeris-task53-navigation",
  "/assets/brand/aeris-lockup.png?release=20261219-aeris-task53-navigation",
  "/icon-192.png?release=20261219-aeris-task53-navigation",
  "/icon-512.png?release=20261219-aeris-task53-navigation",
  "/js/finance/app.js?release=20261219-aeris-task53-navigation",
  "/js/finance/candidates.js?release=20261219-aeris-task53-navigation",
  "/js/finance/disclosure.js?release=20261219-aeris-task53-navigation",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task53-navigation",
  "/js/transfer/app.js?release=20261219-aeris-task53-navigation",
  "/js/transfer/updates.js?release=20261219-aeris-task53-navigation",
  "/js/language/achievements.js?release=20261219-aeris-task53-navigation",
  "/js/language/history.js?release=20261219-aeris-task53-navigation",
  "/js/language/pdf.js?release=20261219-aeris-task53-navigation",
  "/js/language/mastery.js?release=20261219-aeris-task53-navigation",
  "/js/language/mastery-state.js?release=20261219-aeris-task53-navigation",
  "/js/language/mastery-journal.js?release=20261219-aeris-task53-navigation",
  "/js/language/quiz.js?release=20261219-aeris-task53-navigation",
  "/js/language/speech.js?release=20261219-aeris-task53-navigation",
  "/js/language/speech-rate.js?release=20261219-aeris-task53-navigation",
  "/js/language/sync-adapter.js?release=20261219-aeris-task53-navigation",
  "/js/language/wrong-book.js?release=20261219-aeris-task53-navigation",
  "/js/membership/account.js?release=20261219-aeris-task53-navigation",
  "/js/membership/plans.js?release=20261219-aeris-task53-navigation",
  "/js/membership/recharge.js?release=20261219-aeris-task53-navigation",
  "/js/admin/formatters.js?release=20261219-aeris-task53-navigation",
  "/tools.js?release=20261219-aeris-task53-navigation",
  "/js/tools/catalog.js?release=20261219-aeris-task53-navigation",
  "/js/tools/file.js?release=20261219-aeris-task53-navigation",
  "/js/tools/image.js?release=20261219-aeris-task53-navigation",
  "/js/tools/random.js?release=20261219-aeris-task53-navigation",
  "/js/tools/runner.js?release=20261219-aeris-task53-navigation",
  "/js/tools/temporary.js?release=20261219-aeris-task53-navigation",
  "/js/tools/text.js?release=20261219-aeris-task53-navigation",
  "/workflows.js?release=20261219-aeris-task53-navigation",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261219-aeris-task53-navigation",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261219-aeris-task53-navigation", "/js/core/feature-console.js?release=20261219-aeris-task53-navigation");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261219-aeris-task53-navigation");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261219-aeris-task53-navigation");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261219-aeris-task53-navigation", "/js/core/home-widget-data.js?release=20261219-aeris-task53-navigation");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261219-aeris-task53-navigation");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261219-aeris-task53-navigation", "/js/core/parked-rows.js?release=20261219-aeris-task53-navigation", "/js/core/dashboard.js?release=20261219-aeris-task53-navigation", "/js/finance/format.js?release=20261219-aeris-task53-navigation", "/js/tools/digest-worker.js?release=20261219-aeris-task53-navigation");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261219-aeris-task53-navigation",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task53-navigation",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261219-aeris-task53-navigation"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261219-aeris-task53-navigation", "/js/account/policy-page.js?release=20261219-aeris-task53-navigation", "/js/account/policy-version.js?release=20261219-aeris-task53-navigation", "/js/account/password-policy.js?release=20261219-aeris-task53-navigation", "/js/account/password-fields.js?release=20261219-aeris-task53-navigation"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261219-aeris-task53-navigation", "/js/core/home-floating.js?release=20261219-aeris-task53-navigation"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261219-aeris-task53-navigation",
  "/js/tools/room-client.js?release=20261219-aeris-task53-navigation",
  "/js/tools/room-crypto.js?release=20261219-aeris-task53-navigation",
  "/js/tools/room-media.js?release=20261219-aeris-task53-navigation",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task53-navigation",
  "/js/tools/room.js?release=20261219-aeris-task53-navigation",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261219-aeris-task53-navigation",
  "/js/language/study-planner-view.js?release=20261219-aeris-task53-navigation",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261219-aeris-task53-navigation",
  "/share-entry.js?release=20261219-aeris-task53-navigation",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261219-aeris-task53-navigation"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261219-aeris-task53-navigation",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task53-navigation",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261219-aeris-task53-navigation",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task53-navigation",
  "/js/core/locale.js?release=20261219-aeris-task53-navigation",
  "/js/core/messages.js?release=20261219-aeris-task53-navigation",
  "/js/core/language-preference.js?release=20261219-aeris-task53-navigation",
  "/js/core/i18n.js?release=20261219-aeris-task53-navigation",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "3987cbb01c05239e357fd0e207f7e15c1c6700d313334096c5a65723bc197054",
  "/index.html": "3987cbb01c05239e357fd0e207f7e15c1c6700d313334096c5a65723bc197054",
  "/styles.css?release=20261219-aeris-task53-navigation": "6eea35328b59e367cfb2d2005e7ae933e8e21bff1e443894f453d1b7bf968738",
  "/product-ui.css?release=20261219-aeris-task53-navigation": "76c7c2432e58b73d93ff645527aec90090956eb3bf2e0ef7adfc4af5decf30d3",
  "/design-system.css?release=20261219-aeris-task53-navigation": "e9751c95e136b361b0c5e4315a983d6338dc43ff973037a93f62cad3e99059ae",
  "/public-experience.css?release=20261219-aeris-task53-navigation": "dc8bc39fca1580c4d4002751c558f901e6aa56b65458c778f04334790edc2e79",
  "/workspace-experience.css?release=20261219-aeris-task53-navigation": "a37109b4976adfd62ad4a8aac0b8377292528df888a177f8a892ea345015a19e",
  "/spatial-experience.css?release=20261219-aeris-task53-navigation": "28de273a785e2c27cffb12596f3e4823845a2ae9a2f260ef29fcc591eb96b895",
  "/changelog.js?release=20261219-aeris-task53-navigation": "0c81349662bceba2fc9da2f77b4d4a5f5cb16c1254c8a08e911411bff8c81ba5",
  "/learning-sync.js?release=20261219-aeris-task53-navigation": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261219-aeris-task53-navigation": "ff6c17536b94f13c9c0ba51fb5c2d2f2116307b36616d23845d6939f2cee45bc",
  "/js/core/api.js?release=20261219-aeris-task53-navigation": "183fd9969869892a7cb54247d4c2b93d453d8bcd5928de9ad48941449e6fe15b",
  "/js/core/changelog.js?release=20261219-aeris-task53-navigation": "19b1142b453c5b11a004966b7a1dc79c7c1fcc81ea51798a1bdb39bd0fcd2172",
  "/js/core/capabilities.js?release=20261219-aeris-task53-navigation": "7cba403298b6b0f3bbcae328ab38ebbdd35f3cc375677b6f002aee5f394a1281",
  "/js/core/config.js?release=20261219-aeris-task53-navigation": "e7b99f357aa8a2c87109f6d03903cb6eff32a4284ab90e49817ab930ad817435",
  "/js/core/router.js?release=20261219-aeris-task53-navigation": "706e76374c3253686669233aba056caf3052bd44a37f0250e67ae87e3f968bbb",
  "/js/core/session.js?release=20261219-aeris-task53-navigation": "e9571d47229417c08f74befb784843fc797d475ea7dbf82b29d391f5ece11005",
  "/js/core/storage.js?release=20261219-aeris-task53-navigation": "c3848cff0cd658b335e8482bfbcd4797df0716fc23e88b7575edd5d410f6051f",
  "/js/core/ui.js?release=20261219-aeris-task53-navigation": "f944bbdb36fb6e46da85d210eee04232f52d3edcf96b2c0e408c162fc625b6b6",
  "/js/core/design-system.js?release=20261219-aeris-task53-navigation": "f9ebebb98040db218343158903a920f36ae9029da28c30a6e1a0e96ec2ebc8b4",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task53-navigation": "b87281ca4f3b6bdb1f843725074e308be9f7ee3aa965f1510d9ac4ba042e0175",
  "/js/core/download.js?release=20261219-aeris-task53-navigation": "13561ae2ee2c4ceec7bf8c8f70892a22fb8cd4d004e52a30cbb3a1f77e8957af",
  "/js/core/perf.js?release=20261219-aeris-task53-navigation": "15c2e649dbf1bd6721164829f14b03e2d13234507a2167caec33ae8b37802bc7",
  "/js/core/motion.js?release=20261219-aeris-task53-navigation": "6b72ea4af882b7a3706e62e7ff74c77d593369c73acf128358b95b0774e6beb9",
  "/js/core/keyed-list.js?release=20261219-aeris-task53-navigation": "27fdd2d304a02c613d7cc85e444574bf43d383f093c3653c5e11267804a55354",
  "/js/core/public-experience.js?release=20261219-aeris-task53-navigation": "7f6ecb4237aaffa3d84f497961f175e721fe983ea93a48ae54329702079833d3",
  "/js/finance/app.js?release=20261219-aeris-task53-navigation": "ab11cbe816c5488f831075f067b69dad1874e86c58666d424992811ec8ad4414",
  "/js/finance/candidates.js?release=20261219-aeris-task53-navigation": "a69126b25400846021017c6ad9be8bc2b74fefaf6768ed5714033c0ba46d14a9",
  "/js/finance/disclosure.js?release=20261219-aeris-task53-navigation": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task53-navigation": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261219-aeris-task53-navigation": "1e5a369d4d1de46ff27f4d2304bd158512183a650590bceb9ab11a7cb15a02aa",
  "/js/transfer/updates.js?release=20261219-aeris-task53-navigation": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261219-aeris-task53-navigation": "3f78c648576a33e69aabf2b590786a2c94a53bfc1d10284fbc37d4e059300704",
  "/js/language/history.js?release=20261219-aeris-task53-navigation": "06418d4fa022bfcc687226d7503ea3a6e80b8e4ceabf254c479a2541acfbc2a2",
  "/js/language/pdf.js?release=20261219-aeris-task53-navigation": "aee1529b1a1d6a1a16130a1107a971cf4ac3d0aa693dfd2d66a081bd1ebd2f0a",
  "/js/language/mastery.js?release=20261219-aeris-task53-navigation": "19f2c37cec763e193084557743c0b7459ca626c0b7c813226ceb6b5a37908edc",
  "/js/language/mastery-state.js?release=20261219-aeris-task53-navigation": "3d274007dd9cab8496f47e08c1c82a0122b5d71ccdbc0b8bb9410340293a8fb3",
  "/js/language/mastery-journal.js?release=20261219-aeris-task53-navigation": "9ec62899b3575a788682369e4163b62f22a7db12c0092c2c6377c83d0643d6d7",
  "/js/language/quiz.js?release=20261219-aeris-task53-navigation": "35cfd806e7e7ffd15a89d46117c339400822add48bf35d452b51ddebd5462220",
  "/js/language/speech.js?release=20261219-aeris-task53-navigation": "bae07711de787e8dbfaca9cbaaa2c32f3c341427d35de4de7abda5028d72f775",
  "/js/language/speech-rate.js?release=20261219-aeris-task53-navigation": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261219-aeris-task53-navigation": "fb7ab0275075420745008cce8681c63e9b0abc585730a391ff7391092676ae56",
  "/js/language/wrong-book.js?release=20261219-aeris-task53-navigation": "91312896341fde44ff879aef327c0eb3d8acd7d5409970f60d784185c77ae300",
  "/js/membership/account.js?release=20261219-aeris-task53-navigation": "cbb7fc7e96e0fccdd7c5d2533df18fd714d0176102da8490f248978e85612ff3",
  "/js/membership/plans.js?release=20261219-aeris-task53-navigation": "8731b9d4134211d7421f1185838569960173817158e5daf62381f2a79388c27f",
  "/js/membership/recharge.js?release=20261219-aeris-task53-navigation": "d9113931e8717b800a0adebf2c51da47ead5f62889e0f6ffbbcee7f4816018c3",
  "/js/admin/formatters.js?release=20261219-aeris-task53-navigation": "8ed40015acbebacdb0ecf8aa6558c493c5a84f837623a808c6055f1e54f7581c",
  "/tools.js?release=20261219-aeris-task53-navigation": "09a25284e6a6bee253d29e46268880b242aabbf8d2606fa26b4d777bae6623fb",
  "/js/tools/catalog.js?release=20261219-aeris-task53-navigation": "adb2e0c63b13c41a8c32bcad9deb017e63f8e43385eaa7767ae0b69d44cf1e0b",
  "/js/tools/file.js?release=20261219-aeris-task53-navigation": "573e7272e6a39570918cb18453cb82be70dc44033ce2e1fe283dba61a4d3aae9",
  "/js/tools/image.js?release=20261219-aeris-task53-navigation": "445479f864f9b166bbcb803abdb9726d0081430dc27a9fa5ba5ef615df41065f",
  "/js/tools/random.js?release=20261219-aeris-task53-navigation": "85d9f6f8c905d33f846abc7478bdca97524017122065f1429a4f701f40cfa070",
  "/js/tools/runner.js?release=20261219-aeris-task53-navigation": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261219-aeris-task53-navigation": "70e7e26aeccc9730a9c09c89a1f38f1b775e39c99663e98dfdac6bfe92efa1d1",
  "/js/tools/text.js?release=20261219-aeris-task53-navigation": "814d48c37ad980ea486f6eb83bc124d6ed9bdbe268e68c3b663806469911176c",
  "/workflows.js?release=20261219-aeris-task53-navigation": "028fa265e8db1f49e0942ad1b5494d1572175ca2f748f650b794e7aa1f929b25",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261219-aeris-task53-navigation": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261219-aeris-task53-navigation": "05fd7f6a29c4054540c7002ef1a8779857a8e1ce12c2902fd95960d4e7113713",
  "/js/core/feature-console.js?release=20261219-aeris-task53-navigation": "74c093a82300a91ad6f087d3ff5b89da364f355f8b618cc8797031a70c3ed72b",
  "/js/core/startup.js?release=20261219-aeris-task53-navigation": "d1c42a787e3400143d9cb6a629c14c3a9a457d84c314b6fe48335a2f18260189",
  "/js/core/home-widget-layout.js?release=20261219-aeris-task53-navigation": "1553f9d9afb054ee8e8b6fe0f5bdfc1aa2876eb918a2ad63d6c8eb050aac8e00",
  "/js/core/home-widgets.js?release=20261219-aeris-task53-navigation": "cf23eab82764801b45122e53d2a3cc967047ff85bffde529a6d10aca846b61fa",
  "/js/core/home-widget-data.js?release=20261219-aeris-task53-navigation": "138dc9f7b31a9b496b4eb3a0fa90c8db659553b0be17614f458381d276e81c3e",
  "/js/transfer/upload-part.js?release=20261219-aeris-task53-navigation": "5660afc7c4ecb52c71a2b1f98d5d8cea8c1721b08af89dc54a44a752ed618884",
  "/js/core/lazy-controller.js?release=20261219-aeris-task53-navigation": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261219-aeris-task53-navigation": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261219-aeris-task53-navigation": "a799e7b68182e61bc3734e6ae089d4f3e0fc2813bf52202ccdb7d82ff7c2eb12",
  "/js/finance/format.js?release=20261219-aeris-task53-navigation": "0877d6c77336259888c051094afb28931d242e314570c62f87c35ba88bc4a6d6",
  "/js/tools/digest-worker.js?release=20261219-aeris-task53-navigation": "e4de30b8b11556793c592ebd9774f0eaffd6d8fc2d2fe8ca44b074a5af2cfe94",
  "/js/language/wrong-review.js?release=20261219-aeris-task53-navigation": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task53-navigation": "fff28d3f2ba44af91730dd073c7c0caaa148ac360f7c93b001f5bf443032c5ae",
  "/js/finance/money.js?release=20261219-aeris-task53-navigation": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261219-aeris-task53-navigation": "cfc4b6114168444a49aa207094af50fd75263bf55a959005fe1b272e86a98ec2",
  "/js/account/policy-page.js?release=20261219-aeris-task53-navigation": "813cc40d35d87af71a94eb0be686936c2b8a7bda24441d5dd5e4c60df0795c38",
  "/js/account/policy-version.js?release=20261219-aeris-task53-navigation": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261219-aeris-task53-navigation": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261219-aeris-task53-navigation": "ff657c3aa052fae780f32dbc64506699d77bfd970fdf184e6cc82ddd703f49a0",
  "/js/core/home-preferences.js?release=20261219-aeris-task53-navigation": "04c45324ce1a9dca60f860d0fa8c1aa668f724ccc7ad3c7e044091339393ae7a",
  "/js/core/home-floating.js?release=20261219-aeris-task53-navigation": "4fcb5caaaba8fa69f3c12d227e854f264ca871aa9abf702db558537e33b32c1a",
  "/js/tools/room-store.js?release=20261219-aeris-task53-navigation": "311de84e7ffad01f0b2a2458be6117fbd27cb885df61138b7a31fdc6f843189b",
  "/js/tools/room-client.js?release=20261219-aeris-task53-navigation": "a2381871a7fd20c494e1f4fa3288bf86703293c3887fc5d97ba531ec1eb2ce89",
  "/js/tools/room-crypto.js?release=20261219-aeris-task53-navigation": "30266650fe14d3a5954c37e27d95f3e2cae55377bae1dcfa4d7288f5d82974d7",
  "/js/tools/room-media.js?release=20261219-aeris-task53-navigation": "816ac7a68a081f802b06cea9796a0be6899384e2bca6cd967e6ba095796686ab",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task53-navigation": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261219-aeris-task53-navigation": "675403038fc9816d587a1b31ad8836ec5e4d1e65b3fde0e6ee304d9775a099aa",
  "/js/language/study-plan.js?release=20261219-aeris-task53-navigation": "70b4ec6fa006013336d83269c17b015bf9cad7e456ed082b20b98ea8fa09ebf8",
  "/js/language/study-planner-view.js?release=20261219-aeris-task53-navigation": "8756d205880bccf47fa3b30d329b0e4447f4a2b77402f86296db838816416b25",
  "/js/tools/share-viewer.js?release=20261219-aeris-task53-navigation": "09045f15d888b8a2e0bf1dba3b3bf61e699db5b1ca21f5c2dc0ebaf98d3057dd",
  "/share-entry.js?release=20261219-aeris-task53-navigation": "8e360c98a00cc7d08c99843ef736055ebe4a0468bcff022b323ea58a40d54dd5",
  "/js/language/pk.js?release=20261219-aeris-task53-navigation": "266fe8985122bafe0cce004a4f3cf09c259ba60e207b724cad3c092e096fc8d2",
  "/js/tools/workflow-rule.js?release=20261219-aeris-task53-navigation": "4092bf63cde295b6ebf138c064c3d4a16ce8cccf9dcaf30f19974f83fba39b22",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task53-navigation": "264f2f41f36cd81cbbb0e02804c84e0661e2fdbd429f1488138ec1deee6486c1",
  "/js/account/event-copy.js?release=20261219-aeris-task53-navigation": "102b4312c540affedd14d23ca3c70d74135d5d3e9b2125883226eb70c7729309",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task53-navigation": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261219-aeris-task53-navigation": "04acf6668035557d9071b6392af6f46ee1760d3e2d72aeb72744ffc00c868ab3",
  "/js/core/messages.js?release=20261219-aeris-task53-navigation": "1d1d2fa25f4e4d7cd4b32f8e562f74ac2ac3adfc04ed810292f427f96f0423ca",
  "/js/core/language-preference.js?release=20261219-aeris-task53-navigation": "22d0d9d83960781aae19a486aeb379aadfe97f7989679cc79fb5e02acbc6138d",
  "/js/core/i18n.js?release=20261219-aeris-task53-navigation": "fb4a667a009cf3ccbcb95d254562166ca77191ced1b13c7ff745a5c9bd6844f5"
});
const PUBLICATION_HASH = "7780a57f86fb982cd1f74f878e7e32e2f71678eecb25c41664871bbba382ca55";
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
