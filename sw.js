const CACHE = "wyj-shell-20261212-aeris-temporary-chat38-r2-es-modules";
const RELEASE = "20261212-aeris-temporary-chat38-r2";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261212-aeris-temporary-chat38-r2",
  "/product-ui.css?release=20261212-aeris-temporary-chat38-r2",
  "/design-system.css?release=20261212-aeris-temporary-chat38-r2",
  "/public-experience.css?release=20261212-aeris-temporary-chat38-r2",
  "/workspace-experience.css?release=20261212-aeris-temporary-chat38-r2",
  "/spatial-experience.css?release=20261212-aeris-temporary-chat38-r2",
  "/changelog.js?release=20261212-aeris-temporary-chat38-r2",
  "/learning-sync.js?release=20261212-aeris-temporary-chat38-r2",
  "/app.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/core/api.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/core/changelog.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/core/capabilities.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/core/config.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/core/router.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/core/session.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/core/storage.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/core/ui.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/core/design-system.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/core/public-ui-policy.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/core/download.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/core/perf.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/core/motion.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/core/keyed-list.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/core/public-experience.js?release=20261212-aeris-temporary-chat38-r2",
  "/favicon.ico?release=20261212-aeris-temporary-chat38-r2",
  "/assets/brand/favicon-32.png?release=20261212-aeris-temporary-chat38-r2",
  "/assets/brand/apple-touch-icon.png?release=20261212-aeris-temporary-chat38-r2",
  "/assets/brand/aeris-maskable-512.png?release=20261212-aeris-temporary-chat38-r2",
  "/assets/brand/aeris-lockup.png?release=20261212-aeris-temporary-chat38-r2",
  "/icon-192.png?release=20261212-aeris-temporary-chat38-r2",
  "/icon-512.png?release=20261212-aeris-temporary-chat38-r2",
  "/js/finance/app.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/finance/candidates.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/finance/disclosure.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/finance/notification-ledger.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/transfer/app.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/transfer/updates.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/language/achievements.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/language/history.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/language/pdf.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/language/mastery.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/language/mastery-state.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/language/mastery-journal.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/language/quiz.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/language/speech.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/language/speech-rate.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/language/sync-adapter.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/language/wrong-book.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/membership/account.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/membership/plans.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/membership/recharge.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/admin/formatters.js?release=20261212-aeris-temporary-chat38-r2",
  "/tools.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/tools/catalog.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/tools/file.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/tools/image.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/tools/random.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/tools/runner.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/tools/temporary.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/tools/text.js?release=20261212-aeris-temporary-chat38-r2",
  "/workflows.js?release=20261212-aeris-temporary-chat38-r2",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261212-aeris-temporary-chat38-r2",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261212-aeris-temporary-chat38-r2", "/js/core/feature-console.js?release=20261212-aeris-temporary-chat38-r2");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261212-aeris-temporary-chat38-r2");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261212-aeris-temporary-chat38-r2");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261212-aeris-temporary-chat38-r2", "/js/core/home-widget-data.js?release=20261212-aeris-temporary-chat38-r2");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261212-aeris-temporary-chat38-r2");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261212-aeris-temporary-chat38-r2", "/js/core/parked-rows.js?release=20261212-aeris-temporary-chat38-r2", "/js/core/dashboard.js?release=20261212-aeris-temporary-chat38-r2", "/js/finance/format.js?release=20261212-aeris-temporary-chat38-r2", "/js/tools/digest-worker.js?release=20261212-aeris-temporary-chat38-r2");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/language/wrong-review-sync.js?release=20261212-aeris-temporary-chat38-r2",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261212-aeris-temporary-chat38-r2"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261212-aeris-temporary-chat38-r2", "/js/account/policy-page.js?release=20261212-aeris-temporary-chat38-r2", "/js/account/policy-version.js?release=20261212-aeris-temporary-chat38-r2", "/js/account/password-policy.js?release=20261212-aeris-temporary-chat38-r2", "/js/account/password-fields.js?release=20261212-aeris-temporary-chat38-r2"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261212-aeris-temporary-chat38-r2", "/js/core/home-floating.js?release=20261212-aeris-temporary-chat38-r2"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/tools/room-client.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/tools/room-crypto.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/tools/openpgp-6.3.3.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/tools/room.js?release=20261212-aeris-temporary-chat38-r2",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261212-aeris-temporary-chat38-r2",
  "/js/language/study-planner-view.js?release=20261212-aeris-temporary-chat38-r2",
];

const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "9f0b97aa0a2cab68233b693fe5ac552a66cd508f80dd56dd140a46159ebaf9c4",
  "/index.html": "9f0b97aa0a2cab68233b693fe5ac552a66cd508f80dd56dd140a46159ebaf9c4",
  "/styles.css?release=20261212-aeris-temporary-chat38-r2": "2ff3d395eb27b4f61c1265008e234cea214d9747da637a42454ba7114d9f4910",
  "/product-ui.css?release=20261212-aeris-temporary-chat38-r2": "3b33cb722ff38e457176173c814263229ec6b9df34da0be4c1f7d633680a1814",
  "/design-system.css?release=20261212-aeris-temporary-chat38-r2": "1cdb62d8d4601c591713d04ebe9912fbbe0f4a1a975201f505dee007538b6142",
  "/public-experience.css?release=20261212-aeris-temporary-chat38-r2": "77e006b87f0895419687964c8123f8659fdeee98daabf05f13a72ed01d83e06d",
  "/workspace-experience.css?release=20261212-aeris-temporary-chat38-r2": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261212-aeris-temporary-chat38-r2": "13c7b2dbffe7ef91f9382c793e04c163bcbe931c9bb0cb740a4b976e4cf0038c",
  "/changelog.js?release=20261212-aeris-temporary-chat38-r2": "f495481762c95c288d1f3ceebfcce9d6bd6d2687f8aa33721baaec5a98d4c9c4",
  "/learning-sync.js?release=20261212-aeris-temporary-chat38-r2": "bfb8f0fb10e2d390f53eb6a092e7b7edd90081f2416fb52c0a5c8addcca4be24",
  "/app.js?release=20261212-aeris-temporary-chat38-r2": "5f62ab316ebe6508868dd3c806a8804e9d304f1df21e0d1c9b0eed5cd9e39d77",
  "/js/core/api.js?release=20261212-aeris-temporary-chat38-r2": "14811d82c3b47142e5a40f46c69cdd3b391539068f17ad79a8647773a70dd0cd",
  "/js/core/changelog.js?release=20261212-aeris-temporary-chat38-r2": "66f6d9e9e528e8c46f44c3a97d0f20bcda77de68473816dae83bac013bd6d26a",
  "/js/core/capabilities.js?release=20261212-aeris-temporary-chat38-r2": "01a07b545f76a18aa05b1c98589b093f0c4a30597d4acd5a7efc5c9ec1ef2b56",
  "/js/core/config.js?release=20261212-aeris-temporary-chat38-r2": "7f6532256ec8fd7cb9c29a70132504ac6e27d259d8e3a51e8b2c7e6699d1809f",
  "/js/core/router.js?release=20261212-aeris-temporary-chat38-r2": "f4c1e36bb1b2d55df597553491ea718f64b03e86babda3d0f442624dda11ca3d",
  "/js/core/session.js?release=20261212-aeris-temporary-chat38-r2": "eb1b1ddd65f533b5f22d9c8c3616e259c3be7106e9557bb6c6f5e7bd625481e7",
  "/js/core/storage.js?release=20261212-aeris-temporary-chat38-r2": "08879c537e0308645e03264fae81fc842995e8fb0198d4c40529475d5dc0e1ba",
  "/js/core/ui.js?release=20261212-aeris-temporary-chat38-r2": "76cf0623c093017b4e8c552fdd55cb6e2a25e606cd66158a41416b95e2ecb2b2",
  "/js/core/design-system.js?release=20261212-aeris-temporary-chat38-r2": "a6406a195992cbf807fa0ebc283beddabc8406557722fa79784f9483da996855",
  "/js/core/public-ui-policy.js?release=20261212-aeris-temporary-chat38-r2": "0ba84e2ad06a282b2805d8eb5886c6fb2779439adb95a2a4d79ea4027898f823",
  "/js/core/download.js?release=20261212-aeris-temporary-chat38-r2": "74f6e124985edae142f0d636f07e25711e74ad2bd738a449ec5f20f82882c0fe",
  "/js/core/perf.js?release=20261212-aeris-temporary-chat38-r2": "add801f4828b3de5510cab3aa278b388ebbfe63ab940afeeb7de0954b4d58779",
  "/js/core/motion.js?release=20261212-aeris-temporary-chat38-r2": "177ab5356475693f918fcad7427247a07ab0d5929d896f90f9ab93df92dbec1b",
  "/js/core/keyed-list.js?release=20261212-aeris-temporary-chat38-r2": "1b8e955783b7df916f1caf42c4b2497e94fc8b307b6ea6da81de75a41dc529c0",
  "/js/core/public-experience.js?release=20261212-aeris-temporary-chat38-r2": "37680aba31a59b841c89ea2172162c4a8411c4ea89964ee979d57a98b215f535",
  "/js/finance/app.js?release=20261212-aeris-temporary-chat38-r2": "fde3a2ab9e43e5414a3d62dc73936bdd5b1137cba2af749b6865c6320a3495ca",
  "/js/finance/candidates.js?release=20261212-aeris-temporary-chat38-r2": "83679f44dfa1020dd2e61b2dd176d8db1ae4c42625d487c1db2b998013f4a63d",
  "/js/finance/disclosure.js?release=20261212-aeris-temporary-chat38-r2": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261212-aeris-temporary-chat38-r2": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261212-aeris-temporary-chat38-r2": "1b27376969cdfd1c347e571b962f59e62e76826d71a01dcb58f23a43bb150b68",
  "/js/transfer/updates.js?release=20261212-aeris-temporary-chat38-r2": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261212-aeris-temporary-chat38-r2": "b9c73ea84b853fd85c2c174a2bca1d98c11eac3bd2f72c0c2c65f6aa8c3d0bde",
  "/js/language/history.js?release=20261212-aeris-temporary-chat38-r2": "7d6b1b4fd52bc87b09687743e847d601e7850313ad94a648f264875fedeb3d8a",
  "/js/language/pdf.js?release=20261212-aeris-temporary-chat38-r2": "59662916aade5334b395563d903780e757d714c36bc6dd0a48a3bb24fb5a17eb",
  "/js/language/mastery.js?release=20261212-aeris-temporary-chat38-r2": "57660ff929fd61fec37cb18122da293d8daddb8fb65552f181ed303c74c9ece7",
  "/js/language/mastery-state.js?release=20261212-aeris-temporary-chat38-r2": "94dc4e4c9253a9d0fa8aed57ec81b3029926dd8642eec7b3edbbc5808edca478",
  "/js/language/mastery-journal.js?release=20261212-aeris-temporary-chat38-r2": "5ded45d5e6deb412914b1f3e84f82c60376a3cc3d8660b9dab0b6a22829d58ac",
  "/js/language/quiz.js?release=20261212-aeris-temporary-chat38-r2": "cd4546dc7e48876bac503c49e259267bde99b79ab0cf5565cb917c1ed031e3b0",
  "/js/language/speech.js?release=20261212-aeris-temporary-chat38-r2": "a6c7ab6b03d7e8499abef932670e18e013f0e65cb1a4cf6192e67fe50541bf6c",
  "/js/language/speech-rate.js?release=20261212-aeris-temporary-chat38-r2": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261212-aeris-temporary-chat38-r2": "926c49b24a1ef3b5a7b69339b08f7d9ca8b2b211a82e8ad9665e5f31c26b72b1",
  "/js/language/wrong-book.js?release=20261212-aeris-temporary-chat38-r2": "30adba3bf08b41607f5944c41b0db0b318e1863fa5f911d9ca48246246c3b63f",
  "/js/membership/account.js?release=20261212-aeris-temporary-chat38-r2": "1de5cf231066ad8f8b34607656357699f1ee30b53f7f81e697dc84547b2d3d8c",
  "/js/membership/plans.js?release=20261212-aeris-temporary-chat38-r2": "3636e0bb273f9fb0443c97d0cac48d04d96d1252140cd174cf7661b6e2a5337a",
  "/js/membership/recharge.js?release=20261212-aeris-temporary-chat38-r2": "b2e04cb1a4fdd788f3f5157a5924479389bb93ce4d382c05d525052448508c57",
  "/js/admin/formatters.js?release=20261212-aeris-temporary-chat38-r2": "a9f836b1649a721af2df7d8d9100e10ebfc3cd5563d8de967db8178eca4f5ca9",
  "/tools.js?release=20261212-aeris-temporary-chat38-r2": "4932bec19331ee18d2be2569694f099cb58cc4cdf02ccb86e673d9e1ee651eb7",
  "/js/tools/catalog.js?release=20261212-aeris-temporary-chat38-r2": "7e25892a12662e167c89cc44e951739fcb69ae982813d335d106522caeef6381",
  "/js/tools/file.js?release=20261212-aeris-temporary-chat38-r2": "00d97b28c1c2bd80c9a20c110f6008bf9a5f8a7facb35139df2ff0100f27886c",
  "/js/tools/image.js?release=20261212-aeris-temporary-chat38-r2": "a388ea9d51aa764d76134ac84be97513dcbbd1145786888119bb620e776717c3",
  "/js/tools/random.js?release=20261212-aeris-temporary-chat38-r2": "5e3ab30d9a0d1bcf84879f8518b40304f960da5a20c7352ebac27a74cb5e1439",
  "/js/tools/runner.js?release=20261212-aeris-temporary-chat38-r2": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261212-aeris-temporary-chat38-r2": "00d807346ed025da0618c1da40c1973b613782660d888c6c12286a48ea310fa2",
  "/js/tools/text.js?release=20261212-aeris-temporary-chat38-r2": "d2cb666a5cf083f8acb20c9d64cf152318630cb1b101b830b11c894798aae33d",
  "/workflows.js?release=20261212-aeris-temporary-chat38-r2": "58e929f75507ab76dbcaa941f6341d1ab176949943cbd92936f5cde9f421c905",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261212-aeris-temporary-chat38-r2": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261212-aeris-temporary-chat38-r2": "68f3231c4b869f04d5ea588aca389da974dced9fecebe6a89a5cee1e83141d76",
  "/js/core/feature-console.js?release=20261212-aeris-temporary-chat38-r2": "eecec4b1e914094dde1f4f49173b6318640d527e4692845fbe3797ba73c6b8f3",
  "/js/core/startup.js?release=20261212-aeris-temporary-chat38-r2": "3b3fe2af83847cc6eb6357f29e5fa613b27936eca9c68d4630c4fcb99ceceb42",
  "/js/core/home-widget-layout.js?release=20261212-aeris-temporary-chat38-r2": "63839fac62806858e25a1457666379836701d513f33a5600f2dd11bb0ccb3eaf",
  "/js/core/home-widgets.js?release=20261212-aeris-temporary-chat38-r2": "e4cfe71e0dc258c6524616b11ddefd019ce6dac0a21c36c81fa2e416d04efc37",
  "/js/core/home-widget-data.js?release=20261212-aeris-temporary-chat38-r2": "26d7dec47ff09fb418da86bcc97498fc9c0ace9ab03905fcd24687be1886707a",
  "/js/transfer/upload-part.js?release=20261212-aeris-temporary-chat38-r2": "82fd99b7b2afa44d2d6f768dae44eb0c445e87583789d49ab12322c4b137b7a4",
  "/js/core/lazy-controller.js?release=20261212-aeris-temporary-chat38-r2": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261212-aeris-temporary-chat38-r2": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261212-aeris-temporary-chat38-r2": "f22d32ab5e3befa6e268234098c0997185ebf1c13e53aeea4725bc2b96fd6b3b",
  "/js/finance/format.js?release=20261212-aeris-temporary-chat38-r2": "a150e2e358264863b531195c5194f5f5f350102e9e17773dec4f2fa471a06ce3",
  "/js/tools/digest-worker.js?release=20261212-aeris-temporary-chat38-r2": "8c8c63bb602b19966304eb2dcb2b61a4ff9bf6fe744c399235cd28132139b07d",
  "/js/language/wrong-review.js?release=20261212-aeris-temporary-chat38-r2": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261212-aeris-temporary-chat38-r2": "8b6dcb090d6a70cab8927faf1a3c822481042f3dba10997f26610a4f5d69fa96",
  "/js/finance/money.js?release=20261212-aeris-temporary-chat38-r2": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261212-aeris-temporary-chat38-r2": "68c6d21007d7569b47513eed9767889795094389f6d260ab3441a100c7b1e504",
  "/js/account/policy-page.js?release=20261212-aeris-temporary-chat38-r2": "7d54511a956995afc6065f27ccac275dfb6657b3040f51d51ea4d8b8334562da",
  "/js/account/policy-version.js?release=20261212-aeris-temporary-chat38-r2": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261212-aeris-temporary-chat38-r2": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261212-aeris-temporary-chat38-r2": "48438ef08179ddf668b6c322dd7943e5ea8458fbd9fd8826ea56f7accfb9a176",
  "/js/core/home-preferences.js?release=20261212-aeris-temporary-chat38-r2": "ef69851f98f2f6e6857d4245102be4beb605ba761901eef512d8aee4e8af87ba",
  "/js/core/home-floating.js?release=20261212-aeris-temporary-chat38-r2": "d8fcf52b0a926c3061e69f81f4e0febbddd0507601b3bd47773c35877060ecdf",
  "/js/tools/room-store.js?release=20261212-aeris-temporary-chat38-r2": "f22031adcba10236d8ce17b1d2686736385709f2d062e62bb135a4ed7f7b5c4a",
  "/js/tools/room-client.js?release=20261212-aeris-temporary-chat38-r2": "c69100f3dbf72eb94deb6bbc1978c2c1aa4d5258f6a240b48b22a6cbee25f042",
  "/js/tools/room-crypto.js?release=20261212-aeris-temporary-chat38-r2": "0b026d01f6295f84aaa6acef79810cb832d14af297a9967d0cad932f5332b75f",
  "/js/tools/openpgp-6.3.3.js?release=20261212-aeris-temporary-chat38-r2": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261212-aeris-temporary-chat38-r2": "62c4a452bce474d693e8f1f99fdd29ee17df82c6c57def9f704671d4dbdf2699",
  "/js/language/study-plan.js?release=20261212-aeris-temporary-chat38-r2": "52bd8771f8008ef036ca9655af1c585f66812e57b1ef2fed5aec6826ac0338a7",
  "/js/language/study-planner-view.js?release=20261212-aeris-temporary-chat38-r2": "617494c6bd2bbbcfcf9b24a888ee51905b59ac85586d149231d1ead8aca199dd"
});
const PUBLICATION_HASH = "90b3a92c757c746bcc43167f7425ea3a96210787d346c9066120fb3bf9daa2a8";
const PUBLICATION_CACHE = `${CACHE}-task26-${PUBLICATION_HASH.slice(0, 16)}`;
const PUBLICATION_MARKER = "/__aeris/task26-publication";

async function matchesPublicationAsset(asset, response) {
  const expected = TASK26_INTEGRITY[asset];
  if (!expected) return true;
  const text = (await response.clone().text()).replace(/\r\n?/g, "\n");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, "0")).join("") === expected;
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

async function shellRelease(response) {
  const text = await response.clone().text();
  const source = text.match(/\bsrc=["'](\/app\.js\?[^"']+)["']/)?.[1];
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
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const response = await fetchWithDeadline(request, NAVIGATION_TIMEOUT_MS, { cache: 'no-store' });
          if (!response.ok) throw new Error('Navigation unavailable');
          const release = await shellRelease(response);
          if (release) observedShellReleases.add(release);
          if (release === RELEASE) {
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
          return cached || new Response("网络暂时不可用，请联网后刷新。", {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          });
        }
      })(),
    );
    return;
  }

  event.respondWith(matchingAsset(request, url));
});
