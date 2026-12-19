const CACHE = "wyj-shell-20261219-aeris-task55-css-es-modules";
const RELEASE = "20261219-aeris-task55-css";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261219-aeris-task55-css",
  "/product-ui.css?release=20261219-aeris-task55-css",
  "/design-system.css?release=20261219-aeris-task55-css",
  "/public-experience.css?release=20261219-aeris-task55-css",
  "/workspace-experience.css?release=20261219-aeris-task55-css",
  "/spatial-experience.css?release=20261219-aeris-task55-css",
  "/changelog.js?release=20261219-aeris-task55-css",
  "/learning-sync.js?release=20261219-aeris-task55-css",
  "/app.js?release=20261219-aeris-task55-css",
  "/js/core/api.js?release=20261219-aeris-task55-css",
  "/js/core/changelog.js?release=20261219-aeris-task55-css",
  "/js/core/capabilities.js?release=20261219-aeris-task55-css",
  "/js/core/config.js?release=20261219-aeris-task55-css",
  "/js/core/router.js?release=20261219-aeris-task55-css",
  "/js/core/session.js?release=20261219-aeris-task55-css",
  "/js/core/storage.js?release=20261219-aeris-task55-css",
  "/js/core/ui.js?release=20261219-aeris-task55-css",
  "/js/core/design-system.js?release=20261219-aeris-task55-css",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task55-css",
  "/js/core/download.js?release=20261219-aeris-task55-css",
  "/js/core/perf.js?release=20261219-aeris-task55-css",
  "/js/core/motion.js?release=20261219-aeris-task55-css",
  "/js/core/keyed-list.js?release=20261219-aeris-task55-css",
  "/js/core/public-experience.js?release=20261219-aeris-task55-css",
  "/favicon.ico?release=20261219-aeris-task55-css",
  "/assets/brand/favicon-32.png?release=20261219-aeris-task55-css",
  "/assets/brand/apple-touch-icon.png?release=20261219-aeris-task55-css",
  "/assets/brand/aeris-maskable-512.png?release=20261219-aeris-task55-css",
  "/assets/brand/aeris-lockup.png?release=20261219-aeris-task55-css",
  "/icon-192.png?release=20261219-aeris-task55-css",
  "/icon-512.png?release=20261219-aeris-task55-css",
  "/js/finance/app.js?release=20261219-aeris-task55-css",
  "/js/finance/candidates.js?release=20261219-aeris-task55-css",
  "/js/finance/disclosure.js?release=20261219-aeris-task55-css",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task55-css",
  "/js/transfer/app.js?release=20261219-aeris-task55-css",
  "/js/transfer/updates.js?release=20261219-aeris-task55-css",
  "/js/language/achievements.js?release=20261219-aeris-task55-css",
  "/js/language/history.js?release=20261219-aeris-task55-css",
  "/js/language/pdf.js?release=20261219-aeris-task55-css",
  "/js/language/mastery.js?release=20261219-aeris-task55-css",
  "/js/language/mastery-state.js?release=20261219-aeris-task55-css",
  "/js/language/mastery-journal.js?release=20261219-aeris-task55-css",
  "/js/language/quiz.js?release=20261219-aeris-task55-css",
  "/js/language/speech.js?release=20261219-aeris-task55-css",
  "/js/language/speech-rate.js?release=20261219-aeris-task55-css",
  "/js/language/sync-adapter.js?release=20261219-aeris-task55-css",
  "/js/language/wrong-book.js?release=20261219-aeris-task55-css",
  "/js/membership/account.js?release=20261219-aeris-task55-css",
  "/js/membership/plans.js?release=20261219-aeris-task55-css",
  "/js/membership/recharge.js?release=20261219-aeris-task55-css",
  "/js/admin/formatters.js?release=20261219-aeris-task55-css",
  "/tools.js?release=20261219-aeris-task55-css",
  "/js/tools/catalog.js?release=20261219-aeris-task55-css",
  "/js/tools/file.js?release=20261219-aeris-task55-css",
  "/js/tools/image.js?release=20261219-aeris-task55-css",
  "/js/tools/random.js?release=20261219-aeris-task55-css",
  "/js/tools/runner.js?release=20261219-aeris-task55-css",
  "/js/tools/temporary.js?release=20261219-aeris-task55-css",
  "/js/tools/text.js?release=20261219-aeris-task55-css",
  "/workflows.js?release=20261219-aeris-task55-css",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261219-aeris-task55-css",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261219-aeris-task55-css", "/js/core/feature-console.js?release=20261219-aeris-task55-css");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261219-aeris-task55-css");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261219-aeris-task55-css");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261219-aeris-task55-css", "/js/core/home-widget-data.js?release=20261219-aeris-task55-css");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261219-aeris-task55-css");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261219-aeris-task55-css", "/js/core/parked-rows.js?release=20261219-aeris-task55-css", "/js/core/dashboard.js?release=20261219-aeris-task55-css", "/js/finance/format.js?release=20261219-aeris-task55-css", "/js/tools/digest-worker.js?release=20261219-aeris-task55-css");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261219-aeris-task55-css",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task55-css",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261219-aeris-task55-css"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261219-aeris-task55-css", "/js/account/policy-page.js?release=20261219-aeris-task55-css", "/js/account/policy-version.js?release=20261219-aeris-task55-css", "/js/account/password-policy.js?release=20261219-aeris-task55-css", "/js/account/password-fields.js?release=20261219-aeris-task55-css"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261219-aeris-task55-css", "/js/core/home-floating.js?release=20261219-aeris-task55-css"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261219-aeris-task55-css",
  "/js/tools/room-client.js?release=20261219-aeris-task55-css",
  "/js/tools/room-crypto.js?release=20261219-aeris-task55-css",
  "/js/tools/room-media.js?release=20261219-aeris-task55-css",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task55-css",
  "/js/tools/room.js?release=20261219-aeris-task55-css",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261219-aeris-task55-css",
  "/js/language/study-planner-view.js?release=20261219-aeris-task55-css",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261219-aeris-task55-css",
  "/share-entry.js?release=20261219-aeris-task55-css",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261219-aeris-task55-css"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261219-aeris-task55-css",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task55-css",
];
const TASK45_SHELL = [
  "/js/account/event-copy.js?release=20261219-aeris-task55-css",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task55-css",
  "/js/core/locale.js?release=20261219-aeris-task55-css",
  "/js/core/messages.js?release=20261219-aeris-task55-css",
  "/js/core/language-preference.js?release=20261219-aeris-task55-css",
  "/js/core/i18n.js?release=20261219-aeris-task55-css",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL, ...TASK45_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "7b533a4d2ad98cd17b6be52ce574a492a5012b58bced5d836dfac3a80e266768",
  "/index.html": "7b533a4d2ad98cd17b6be52ce574a492a5012b58bced5d836dfac3a80e266768",
  "/styles.css?release=20261219-aeris-task55-css": "cb4dad7abefb9fbf6af98fd4777b810d191c4bb34cea4fda0b5e8378838e217e",
  "/product-ui.css?release=20261219-aeris-task55-css": "f0f79ff3c9d7bbb92d9bc6fc81969f1080e4a73b5c9e9ec4dd87bf0eec45b18e",
  "/design-system.css?release=20261219-aeris-task55-css": "a9fd3c982b960bcd1d3f773237e45c4a240ead20abf3375e2449c7c73cac6822",
  "/public-experience.css?release=20261219-aeris-task55-css": "2535d483b0be92884dd4b8f590d5a6f3edc0b2796da24337b123c64be595b77c",
  "/workspace-experience.css?release=20261219-aeris-task55-css": "7a3c6b9ed556b17aa81c914f186811e90d68474d062b2f9ea96293495091b22e",
  "/spatial-experience.css?release=20261219-aeris-task55-css": "c1e71de0e61e614adde16a8cc9004e33e86ebbfc4ecf0a782d3a607e3e0bc3b3",
  "/changelog.js?release=20261219-aeris-task55-css": "0c81349662bceba2fc9da2f77b4d4a5f5cb16c1254c8a08e911411bff8c81ba5",
  "/learning-sync.js?release=20261219-aeris-task55-css": "c2469b558b8f830d6b17c6a9f6963fa65894161b02d4bea7a4f862faa547ea71",
  "/app.js?release=20261219-aeris-task55-css": "fb13af5a4843c7660bef898f83f0da05f3b86da9b8a60421a3dc600e3db364a5",
  "/js/core/api.js?release=20261219-aeris-task55-css": "a20c27ee8b7e37e9fa88690aef737ebfc81f5d0a3a12bd94feb28d12b87e683c",
  "/js/core/changelog.js?release=20261219-aeris-task55-css": "f0dd670451714b5d502e3eeefffc874233865e70d505208b41e3fc3efa31087c",
  "/js/core/capabilities.js?release=20261219-aeris-task55-css": "4e8bd0da8888fa4df99237271c7d868e684a623f37c033cb67360cabc0174ede",
  "/js/core/config.js?release=20261219-aeris-task55-css": "f92d6e28592da8dc452fef0f9fee0e83db833ea249e828ccfa07c149b58a214c",
  "/js/core/router.js?release=20261219-aeris-task55-css": "c359a84137f86618a485674ecd75446105f3d5050f6f90d9fe63772eff770690",
  "/js/core/session.js?release=20261219-aeris-task55-css": "68e11d989a926fe15ae7b239bf81d4c5f008a5c469d66e3aeaf41ca5f009d533",
  "/js/core/storage.js?release=20261219-aeris-task55-css": "adbc27ddaf7a8a2c6755c900ca696fa0526ef36eb1fe9c87a273054781894dd5",
  "/js/core/ui.js?release=20261219-aeris-task55-css": "ed544c06c757d4cde96ba98d5cd3344fe7cccc77bd8e4acab1e4e4518287e1cd",
  "/js/core/design-system.js?release=20261219-aeris-task55-css": "a5b10463f638bb32e50a5512f9b482d5765b9b42aa5e77a2030cdca4d5a158e4",
  "/js/core/public-ui-policy.js?release=20261219-aeris-task55-css": "c21def9a78b02c45b20e26c597ab06df224e9c746e31f1305aba2691c767a28a",
  "/js/core/download.js?release=20261219-aeris-task55-css": "b9fb1bb992971547d5da468f5b0d130b5b076d0e82e8fb8dc97f44fd36e3df1b",
  "/js/core/perf.js?release=20261219-aeris-task55-css": "d6ba59334ff441a5200975785090e59d33d668d7bd12b02085481b5baeabc15e",
  "/js/core/motion.js?release=20261219-aeris-task55-css": "1e7a1a836691be90ca55921fd5bd2810beeed405a66c2a2330c36e13325925f4",
  "/js/core/keyed-list.js?release=20261219-aeris-task55-css": "c92ee449ec53ea0cc84c4f7e52938f241f2d3a0f332a2f8ef3a854059d79ad1a",
  "/js/core/public-experience.js?release=20261219-aeris-task55-css": "7848278f08826daa9440b957a97a0e32b6ffa7bccefcdb534a2ad7c1798d80d0",
  "/js/finance/app.js?release=20261219-aeris-task55-css": "e46c77740b0cc21816d134fa489d0061a5954b369649df9f7471bf3150acc9c3",
  "/js/finance/candidates.js?release=20261219-aeris-task55-css": "ce1bd88782a9cf6ea73d1d1181a4a013336ce6c6881ecde8a6ec0c6018ec474c",
  "/js/finance/disclosure.js?release=20261219-aeris-task55-css": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261219-aeris-task55-css": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261219-aeris-task55-css": "c2ce7cae87274a7f9d20a72bf515a4c3faacbf7a373f1c7fc1fc13858619ba82",
  "/js/transfer/updates.js?release=20261219-aeris-task55-css": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261219-aeris-task55-css": "c073b74b5050136497b3316eda68ebe32766870bc06eef672173f471cd63f8fe",
  "/js/language/history.js?release=20261219-aeris-task55-css": "156ff314bd89132f14052b3d5b6d25b4bbe6333c41c417b3e345f12f913cfe1e",
  "/js/language/pdf.js?release=20261219-aeris-task55-css": "9ecb78448f80f547a38a84d74a1f10e9967e52e2010d89568d174ddda147ac19",
  "/js/language/mastery.js?release=20261219-aeris-task55-css": "78708e61ce5cc301e119629abb2659568300c24308477ed5caf1b847c8a7e130",
  "/js/language/mastery-state.js?release=20261219-aeris-task55-css": "29f08a90efc4a5b6a34a6c61bc91d400942f53d88566a84e41a501888ed746c4",
  "/js/language/mastery-journal.js?release=20261219-aeris-task55-css": "8384fd138b5854a6fd57fb1713625856425b8f7b693eb12790ec6408c3f35fec",
  "/js/language/quiz.js?release=20261219-aeris-task55-css": "23285d43333e3a71eeff1758150cb8b3c7043e2e566fe20ce58e6da585ab04b6",
  "/js/language/speech.js?release=20261219-aeris-task55-css": "247e80ff17beacb4f45f24fa319188c4eabd9fc45fe98d899220a2705c61de9c",
  "/js/language/speech-rate.js?release=20261219-aeris-task55-css": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261219-aeris-task55-css": "854d6ada4aff0ac82a581c3778edf8b862d54009581461b7b81a18922a990fba",
  "/js/language/wrong-book.js?release=20261219-aeris-task55-css": "a5a0647ef8c6f9d5394266ca7eb4b5e03f8c1638f8829eb58da5a6984b163196",
  "/js/membership/account.js?release=20261219-aeris-task55-css": "d1f3888447046d04696ab5490d93c6bb5834a69f4c0a086aa0162028df29f888",
  "/js/membership/plans.js?release=20261219-aeris-task55-css": "da1d8dd49032a79e766b025380e8d5e26e14327146e583fb00777bd654ffd2e1",
  "/js/membership/recharge.js?release=20261219-aeris-task55-css": "81f2a1a0e260e04d2d67cd103486213868bc08d1e0cdbee5a11767b4be092de3",
  "/js/admin/formatters.js?release=20261219-aeris-task55-css": "f999646bc9cf2f819f22d2a8644e2e40d7a12494d3e75239bd2b623287c57832",
  "/tools.js?release=20261219-aeris-task55-css": "4f16e346ba17b72066196411aa6d29546ef4051ebfbfb84713759a234b74f3a4",
  "/js/tools/catalog.js?release=20261219-aeris-task55-css": "c898dc963d8fce3708d9aa3a249e4652f8503d3aa0b6318acca10723d2841a6e",
  "/js/tools/file.js?release=20261219-aeris-task55-css": "83126ee7c9d259f5660520f2f0ee3953437b85f7542cb02458954d214752ada9",
  "/js/tools/image.js?release=20261219-aeris-task55-css": "997ff8e998aeb694b70899164149264b5b6daba06c6a1ab6078cbbfd2045ab2f",
  "/js/tools/random.js?release=20261219-aeris-task55-css": "e447d392913676ce0724abb16d8b5432ac0e5102dcc2ac86dc70dc2bfeb866ef",
  "/js/tools/runner.js?release=20261219-aeris-task55-css": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261219-aeris-task55-css": "7ec50765342cacb8c9d7b925b8c31b39fa60df00fd118d62cf4e38cb41bfb39f",
  "/js/tools/text.js?release=20261219-aeris-task55-css": "1c24baa98e776433ea45e79652ac705994de5c443631b0082b3b3af4f7ce1e6a",
  "/workflows.js?release=20261219-aeris-task55-css": "5c0d57c283d0a5f330f8418d4c80ddc88d45a26a0447061e2fa9999288d32553",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261219-aeris-task55-css": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261219-aeris-task55-css": "df0af8dd48c96bf28e161b0790eb64e45ea0393d2d1fc270bd32a50021b8a3d3",
  "/js/core/feature-console.js?release=20261219-aeris-task55-css": "bd9303f004cc16f5e4b8afd391e73fb3644883b9d86be4826b4ead6e9a07a3c8",
  "/js/core/startup.js?release=20261219-aeris-task55-css": "d32f6a653bf1bd360ed564267f9f3d27baccf8facaaa7d6ee7c6e7b61f562747",
  "/js/core/home-widget-layout.js?release=20261219-aeris-task55-css": "8d3adea095a69531d6616afb25a9219a6da0d40906e6079c88b2f495312389f0",
  "/js/core/home-widgets.js?release=20261219-aeris-task55-css": "722f35b30a5468dd0d9d653bbea347adfd288399d3b54082d46e9df71d0f372c",
  "/js/core/home-widget-data.js?release=20261219-aeris-task55-css": "d210d7c50c15f556a9ba0fe89d5a2174b0342ea4e5fccc49acfa621c53701c73",
  "/js/transfer/upload-part.js?release=20261219-aeris-task55-css": "11e137553b2bd72eef4b8e2d123288bd4c65eee7e9caf1cc408fdb4438b60508",
  "/js/core/lazy-controller.js?release=20261219-aeris-task55-css": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261219-aeris-task55-css": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261219-aeris-task55-css": "0d5f0cc369d1d1e359de4f154682d814d286bed86d9874a130e8c49bb1cc8a77",
  "/js/finance/format.js?release=20261219-aeris-task55-css": "819d707d921cd59e41be7ff21544e578b6f3cca43a92f301f18bf9f95f103efb",
  "/js/tools/digest-worker.js?release=20261219-aeris-task55-css": "f4d225f202255063b6ce5fb50ad6d51951e37eb7847580de5df4f97f5acb00aa",
  "/js/language/wrong-review.js?release=20261219-aeris-task55-css": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261219-aeris-task55-css": "ba2c0d51b1e300e85c1b81a30a897001d98b655c109564de271a0c002f34800c",
  "/js/finance/money.js?release=20261219-aeris-task55-css": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261219-aeris-task55-css": "0dbeb070ced554bbe94f2143eb09c326d7c4e0ebe39c42be601a795bc7c8e346",
  "/js/account/policy-page.js?release=20261219-aeris-task55-css": "12124a2bd2b40b38bb2a76165f642eaa5ae61919eb8c62b25ad3c904a3b89f07",
  "/js/account/policy-version.js?release=20261219-aeris-task55-css": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261219-aeris-task55-css": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261219-aeris-task55-css": "9b217c261e7a50139e435e8771748730337dc06a40f9c37b70c3af574403babb",
  "/js/core/home-preferences.js?release=20261219-aeris-task55-css": "eedbd795d979ba36c50d2579718fcc154f4ea1ab2f5352733bbf851a04ffce10",
  "/js/core/home-floating.js?release=20261219-aeris-task55-css": "214ae66fc63eadeba9beb9016334cea21616d91bd2a69d1bb32d5959aab9ba37",
  "/js/tools/room-store.js?release=20261219-aeris-task55-css": "2f473a46319a1a182b6bf469777152264ac1b08d360be5f9d8c7c9feadd1f9f6",
  "/js/tools/room-client.js?release=20261219-aeris-task55-css": "8cd4c5a7d5ef40ed16d6a535218bb0a6f6dd697aaae2a6b6afc4932ab1166416",
  "/js/tools/room-crypto.js?release=20261219-aeris-task55-css": "4e9c1d9ed00fde2ad3fbe14cb40c8b7f18f5e3db0bcbea80afeca8834c5cde88",
  "/js/tools/room-media.js?release=20261219-aeris-task55-css": "69e11d0d8f8ba7f1b3efa8c955f47f46a011bfb1cc695ff00987163e539038cd",
  "/js/tools/openpgp-6.3.3.js?release=20261219-aeris-task55-css": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261219-aeris-task55-css": "c820ce61b53b62a239696e2c4bd325f9ac9dbbadce55d6c3209d71de7be69880",
  "/js/language/study-plan.js?release=20261219-aeris-task55-css": "48a6bca8059c273ddbdb13dafc8771a8871721716cd9f06ce334c72e16ccba03",
  "/js/language/study-planner-view.js?release=20261219-aeris-task55-css": "4db1ca45461bb87e1bc991b03f66d6935f4ee6573b97b0b7012d3e8e8b0b2b49",
  "/js/tools/share-viewer.js?release=20261219-aeris-task55-css": "09847c3197d97008c9ce5a28ffe383fa65033b9a5082a5eb2aa649c1302fa62d",
  "/share-entry.js?release=20261219-aeris-task55-css": "59833a5cec4f6ed5d2bd95615ecb49616c076143cb1b7fe1f43d4fef0361f5ef",
  "/js/language/pk.js?release=20261219-aeris-task55-css": "5b2ea514b1e7a93ad1c8cdb4f1698ff38df442b34288581162f7fb79ffb2b2a1",
  "/js/tools/workflow-rule.js?release=20261219-aeris-task55-css": "06f49306ccad8a0ebdba50a01fb37f02d54baad15bd9706d267379a03441d121",
  "/js/tools/workflow-automation.js?release=20261219-aeris-task55-css": "1b3cc1f3d7c1b55233b42490b07e68ab74ec5bd68515b798bf2f4be7768e8481",
  "/js/account/event-copy.js?release=20261219-aeris-task55-css": "f79bef57b4331572cd9f6099167488ca7a9abee9a3d07406535628aba78caa2a",
  "/js/tools/catalog-locales.js?release=20261219-aeris-task55-css": "ac542447807b161524898b8330ec38b9c97d24e03d46b2b7156333da21c47567",
  "/js/core/locale.js?release=20261219-aeris-task55-css": "04acf6668035557d9071b6392af6f46ee1760d3e2d72aeb72744ffc00c868ab3",
  "/js/core/messages.js?release=20261219-aeris-task55-css": "a16b562a59b0426aa9eba90f04a8aa8ff9373d95e5b7017be8811b84130db94b",
  "/js/core/language-preference.js?release=20261219-aeris-task55-css": "94ffb919c061883abff13b109f8f06d0f5bdb417b171cfee2847ae3202448b20",
  "/js/core/i18n.js?release=20261219-aeris-task55-css": "95714eb4337953a6bf196dac851721810954418e891a0dc05a832a11710f49df"
});
const PUBLICATION_HASH = "47ffb343e37ee56ecedd467ab24bff2fb95ae120d2755064f8cdbec462b4a43e";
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
