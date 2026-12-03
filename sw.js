const CACHE = "wyj-shell-20261203-aeris-ds-erasure-v2-es-modules";
const RELEASE = "20261203-aeris-ds-erasure-v2";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261203-aeris-ds-erasure-v2",
  "/product-ui.css?release=20261203-aeris-ds-erasure-v2",
  "/design-system.css?release=20261203-aeris-ds-erasure-v2",
  "/public-experience.css?release=20261203-aeris-ds-erasure-v2",
  "/workspace-experience.css?release=20261203-aeris-ds-erasure-v2",
  "/spatial-experience.css?release=20261203-aeris-ds-erasure-v2",
  "/changelog.js?release=20261203-aeris-ds-erasure-v2",
  "/learning-sync.js?release=20261203-aeris-ds-erasure-v2",
  "/app.js?release=20261203-aeris-ds-erasure-v2",
  "/js/core/api.js?release=20261203-aeris-ds-erasure-v2",
  "/js/core/changelog.js?release=20261203-aeris-ds-erasure-v2",
  "/js/core/capabilities.js?release=20261203-aeris-ds-erasure-v2",
  "/js/core/config.js?release=20261203-aeris-ds-erasure-v2",
  "/js/core/router.js?release=20261203-aeris-ds-erasure-v2",
  "/js/core/session.js?release=20261203-aeris-ds-erasure-v2",
  "/js/core/storage.js?release=20261203-aeris-ds-erasure-v2",
  "/js/core/ui.js?release=20261203-aeris-ds-erasure-v2",
  "/js/core/design-system.js?release=20261203-aeris-ds-erasure-v2",
  "/js/core/public-ui-policy.js?release=20261203-aeris-ds-erasure-v2",
  "/js/core/download.js?release=20261203-aeris-ds-erasure-v2",
  "/js/core/perf.js?release=20261203-aeris-ds-erasure-v2",
  "/js/core/motion.js?release=20261203-aeris-ds-erasure-v2",
  "/js/core/keyed-list.js?release=20261203-aeris-ds-erasure-v2",
  "/js/core/public-experience.js?release=20261203-aeris-ds-erasure-v2",
  "/favicon.ico?release=20261203-aeris-ds-erasure-v2",
  "/assets/brand/favicon-32.png?release=20261203-aeris-ds-erasure-v2",
  "/assets/brand/apple-touch-icon.png?release=20261203-aeris-ds-erasure-v2",
  "/assets/brand/aeris-maskable-512.png?release=20261203-aeris-ds-erasure-v2",
  "/assets/brand/aeris-lockup.png?release=20261203-aeris-ds-erasure-v2",
  "/icon-192.png?release=20261203-aeris-ds-erasure-v2",
  "/icon-512.png?release=20261203-aeris-ds-erasure-v2",
  "/js/finance/app.js?release=20261203-aeris-ds-erasure-v2",
  "/js/finance/candidates.js?release=20261203-aeris-ds-erasure-v2",
  "/js/finance/disclosure.js?release=20261203-aeris-ds-erasure-v2",
  "/js/finance/notification-ledger.js?release=20261203-aeris-ds-erasure-v2",
  "/js/transfer/app.js?release=20261203-aeris-ds-erasure-v2",
  "/js/transfer/updates.js?release=20261203-aeris-ds-erasure-v2",
  "/js/language/achievements.js?release=20261203-aeris-ds-erasure-v2",
  "/js/language/history.js?release=20261203-aeris-ds-erasure-v2",
  "/js/language/pdf.js?release=20261203-aeris-ds-erasure-v2",
  "/js/language/mastery.js?release=20261203-aeris-ds-erasure-v2",
  "/js/language/mastery-state.js?release=20261203-aeris-ds-erasure-v2",
  "/js/language/mastery-journal.js?release=20261203-aeris-ds-erasure-v2",
  "/js/language/quiz.js?release=20261203-aeris-ds-erasure-v2",
  "/js/language/speech.js?release=20261203-aeris-ds-erasure-v2",
  "/js/language/speech-rate.js?release=20261203-aeris-ds-erasure-v2",
  "/js/language/sync-adapter.js?release=20261203-aeris-ds-erasure-v2",
  "/js/language/wrong-book.js?release=20261203-aeris-ds-erasure-v2",
  "/js/membership/account.js?release=20261203-aeris-ds-erasure-v2",
  "/js/membership/plans.js?release=20261203-aeris-ds-erasure-v2",
  "/js/membership/recharge.js?release=20261203-aeris-ds-erasure-v2",
  "/js/admin/formatters.js?release=20261203-aeris-ds-erasure-v2",
  "/tools.js?release=20261203-aeris-ds-erasure-v2",
  "/js/tools/catalog.js?release=20261203-aeris-ds-erasure-v2",
  "/js/tools/file.js?release=20261203-aeris-ds-erasure-v2",
  "/js/tools/image.js?release=20261203-aeris-ds-erasure-v2",
  "/js/tools/random.js?release=20261203-aeris-ds-erasure-v2",
  "/js/tools/runner.js?release=20261203-aeris-ds-erasure-v2",
  "/js/tools/temporary.js?release=20261203-aeris-ds-erasure-v2",
  "/js/tools/text.js?release=20261203-aeris-ds-erasure-v2",
  "/workflows.js?release=20261203-aeris-ds-erasure-v2",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261203-aeris-ds-erasure-v2",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261203-aeris-ds-erasure-v2", "/js/core/feature-console.js?release=20261203-aeris-ds-erasure-v2");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];
CORE_SHELL.push("/js/core/startup.js?release=20261203-aeris-ds-erasure-v2");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261203-aeris-ds-erasure-v2");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261203-aeris-ds-erasure-v2", "/js/core/home-widget-data.js?release=20261203-aeris-ds-erasure-v2");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261203-aeris-ds-erasure-v2");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261203-aeris-ds-erasure-v2", "/js/core/parked-rows.js?release=20261203-aeris-ds-erasure-v2", "/js/core/dashboard.js?release=20261203-aeris-ds-erasure-v2", "/js/finance/format.js?release=20261203-aeris-ds-erasure-v2", "/js/tools/digest-worker.js?release=20261203-aeris-ds-erasure-v2");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261203-aeris-ds-erasure-v2",
  "/js/language/wrong-review-sync.js?release=20261203-aeris-ds-erasure-v2",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261203-aeris-ds-erasure-v2"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261203-aeris-ds-erasure-v2", "/js/account/policy-page.js?release=20261203-aeris-ds-erasure-v2", "/js/account/policy-version.js?release=20261203-aeris-ds-erasure-v2", "/js/account/password-policy.js?release=20261203-aeris-ds-erasure-v2", "/js/account/password-fields.js?release=20261203-aeris-ds-erasure-v2"];

const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind the current S0 shell plus Task27 additions.
const TASK26_INTEGRITY = Object.freeze({
  "/": "30d0183d42718a1cfc863bb603fe1611337560f811095d601608e52d91682000",
  "/index.html": "30d0183d42718a1cfc863bb603fe1611337560f811095d601608e52d91682000",
  "/styles.css?release=20261203-aeris-ds-erasure-v2": "2ff3d395eb27b4f61c1265008e234cea214d9747da637a42454ba7114d9f4910",
  "/product-ui.css?release=20261203-aeris-ds-erasure-v2": "bb0e2293c3efd9cae84dd2386a2ddd39fd156051110d9f9c1725f0f5df6dc34c",
  "/design-system.css?release=20261203-aeris-ds-erasure-v2": "1cdb62d8d4601c591713d04ebe9912fbbe0f4a1a975201f505dee007538b6142",
  "/public-experience.css?release=20261203-aeris-ds-erasure-v2": "fad78aa4759e13c19050dcd88f98c4126e3b36c3e0d26e5181da8ec6bcf6fead",
  "/workspace-experience.css?release=20261203-aeris-ds-erasure-v2": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261203-aeris-ds-erasure-v2": "0f553e700538b7d233b05cc8957d844af3288a72daae29333c61920649fe8e47",
  "/changelog.js?release=20261203-aeris-ds-erasure-v2": "e7dfbb4fc6c7c9fbdf2a677b6036bd895003a197d08908ee225aa40cce88eb4e",
  "/learning-sync.js?release=20261203-aeris-ds-erasure-v2": "74ced24b8dab7c8ad16dc6b4b68ff81a89e968d18a607bbba6b066a8bee7727d",
  "/app.js?release=20261203-aeris-ds-erasure-v2": "3ae7c3c34a524b058bac017d87ace158889443ed3077e059788e1d166b04fe5e",
  "/js/core/api.js?release=20261203-aeris-ds-erasure-v2": "ae050262e37dd7f4207869675509e3cad6e55fb0072d4fe926f247b12a3ee7c6",
  "/js/core/changelog.js?release=20261203-aeris-ds-erasure-v2": "84e52216fd58a6f7527ed5ca35756bf046b23148e46a1a083923fa6b686d0e33",
  "/js/core/capabilities.js?release=20261203-aeris-ds-erasure-v2": "01a07b545f76a18aa05b1c98589b093f0c4a30597d4acd5a7efc5c9ec1ef2b56",
  "/js/core/config.js?release=20261203-aeris-ds-erasure-v2": "d026e4a9e1bc0988572cab998f4c4018983ff48c820a4b70f7d7a790b5b29230",
  "/js/core/router.js?release=20261203-aeris-ds-erasure-v2": "40389e4002b4011fec70ce34a2e514505c4329cc3167f167077647c44b1f1300",
  "/js/core/session.js?release=20261203-aeris-ds-erasure-v2": "05062eb9ca6e72166d5cfd56dde1fdd8261a7c52b116118515bc2fabb352efe2",
  "/js/core/storage.js?release=20261203-aeris-ds-erasure-v2": "6dc0175f5f17ad2dc4ff7cb73065b8840062b51f80ffaf32151df059e5cb1200",
  "/js/core/ui.js?release=20261203-aeris-ds-erasure-v2": "55d0b9ce744ded740d73b13f75dffe9d919ec2a826b8e1893f0fb4f29015cec7",
  "/js/core/design-system.js?release=20261203-aeris-ds-erasure-v2": "0c9ea4a5c218ed40fb19fc5fc717c4bc3885c12df6f5ed9cba4c9e433b9dbd5a",
  "/js/core/public-ui-policy.js?release=20261203-aeris-ds-erasure-v2": "0ba84e2ad06a282b2805d8eb5886c6fb2779439adb95a2a4d79ea4027898f823",
  "/js/core/download.js?release=20261203-aeris-ds-erasure-v2": "74f6e124985edae142f0d636f07e25711e74ad2bd738a449ec5f20f82882c0fe",
  "/js/core/perf.js?release=20261203-aeris-ds-erasure-v2": "add801f4828b3de5510cab3aa278b388ebbfe63ab940afeeb7de0954b4d58779",
  "/js/core/motion.js?release=20261203-aeris-ds-erasure-v2": "b6764808099dd0c76ad6763f95e613dc0bf4935b9d6aa76769263bb5881e76d6",
  "/js/core/keyed-list.js?release=20261203-aeris-ds-erasure-v2": "48a32b8ddc6251416bfa7ce13f0fed2cfa03cac3a1bc05c12fc82bbd9ae580d5",
  "/js/core/public-experience.js?release=20261203-aeris-ds-erasure-v2": "a466c2dce1ccacefd47efe4ba5d9e54ecedbdf298efe522dd78742634987370e",
  "/js/finance/app.js?release=20261203-aeris-ds-erasure-v2": "74506e88fd0118b6f243097d8226444dc9ce00aa1b619118471f29c41a84b3e9",
  "/js/finance/candidates.js?release=20261203-aeris-ds-erasure-v2": "fc5d54d118e415658f149f66797c7c871ff446ba31d65c7912aa7b542bbeb4c2",
  "/js/finance/disclosure.js?release=20261203-aeris-ds-erasure-v2": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261203-aeris-ds-erasure-v2": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261203-aeris-ds-erasure-v2": "938b75ee0a89c476b5780a9e39898684c361e050db7ce895d27dcaf3a4d29186",
  "/js/transfer/updates.js?release=20261203-aeris-ds-erasure-v2": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261203-aeris-ds-erasure-v2": "4bea98f979b6b43f5793c55fcfadeed2f104de8fbd09d36b740e5d68f00cf64a",
  "/js/language/history.js?release=20261203-aeris-ds-erasure-v2": "7ae700bdbf11aaf116ca80e19f4b05dcbcae8d2a3ef5feaac141b3d6534adf9b",
  "/js/language/pdf.js?release=20261203-aeris-ds-erasure-v2": "59662916aade5334b395563d903780e757d714c36bc6dd0a48a3bb24fb5a17eb",
  "/js/language/mastery.js?release=20261203-aeris-ds-erasure-v2": "74e7aa98f8b2f1c1f36e48237fe6ba0e5fcf4f38082f68f6838c85939d99c946",
  "/js/language/mastery-state.js?release=20261203-aeris-ds-erasure-v2": "94dc4e4c9253a9d0fa8aed57ec81b3029926dd8642eec7b3edbbc5808edca478",
  "/js/language/mastery-journal.js?release=20261203-aeris-ds-erasure-v2": "9d00440d524702bc6187342e2a43234047cb24ea97b4ce3badc86b0585fc900c",
  "/js/language/quiz.js?release=20261203-aeris-ds-erasure-v2": "cd4546dc7e48876bac503c49e259267bde99b79ab0cf5565cb917c1ed031e3b0",
  "/js/language/speech.js?release=20261203-aeris-ds-erasure-v2": "a6c7ab6b03d7e8499abef932670e18e013f0e65cb1a4cf6192e67fe50541bf6c",
  "/js/language/speech-rate.js?release=20261203-aeris-ds-erasure-v2": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261203-aeris-ds-erasure-v2": "9d997ad7e273a72e82a5d62a55724220fc359811bb5ccbc3efc436a4f4a3182e",
  "/js/language/wrong-book.js?release=20261203-aeris-ds-erasure-v2": "03d7102172bba7de0aedbfc6679aee37b0fce5b1547c02e58eafa0e8e4347935",
  "/js/membership/account.js?release=20261203-aeris-ds-erasure-v2": "b262fb48b08381f6e4a6849c5ad83f05748a5e8a2a3f54fc1705d53141b9b493",
  "/js/membership/plans.js?release=20261203-aeris-ds-erasure-v2": "3636e0bb273f9fb0443c97d0cac48d04d96d1252140cd174cf7661b6e2a5337a",
  "/js/membership/recharge.js?release=20261203-aeris-ds-erasure-v2": "b2e04cb1a4fdd788f3f5157a5924479389bb93ce4d382c05d525052448508c57",
  "/js/admin/formatters.js?release=20261203-aeris-ds-erasure-v2": "a9f836b1649a721af2df7d8d9100e10ebfc3cd5563d8de967db8178eca4f5ca9",
  "/tools.js?release=20261203-aeris-ds-erasure-v2": "6661d931ca04affd853fc0771a62559710e91c905aa971872f6d04861ba52ee1",
  "/js/tools/catalog.js?release=20261203-aeris-ds-erasure-v2": "0bd0445f4cf9f8bee49e84c887d484d6a23287eba47ed0d26829ea133b8f65f7",
  "/js/tools/file.js?release=20261203-aeris-ds-erasure-v2": "59eb69300a16479abdad1049e252df763a6005fa4b988bfc05655236254ea956",
  "/js/tools/image.js?release=20261203-aeris-ds-erasure-v2": "bd7b02d0ae89b3685d2e7e9647ad23e50a1d45a08947c0f507022450a05c26d8",
  "/js/tools/random.js?release=20261203-aeris-ds-erasure-v2": "5e3ab30d9a0d1bcf84879f8518b40304f960da5a20c7352ebac27a74cb5e1439",
  "/js/tools/runner.js?release=20261203-aeris-ds-erasure-v2": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261203-aeris-ds-erasure-v2": "00d807346ed025da0618c1da40c1973b613782660d888c6c12286a48ea310fa2",
  "/js/tools/text.js?release=20261203-aeris-ds-erasure-v2": "92de382b7795bdf5da9ae60016b65e9f261ce71eceb4e0392a6c5c8b52e4fcb0",
  "/workflows.js?release=20261203-aeris-ds-erasure-v2": "40171be8fc5441cd0e1d19872197a4a83693c52cf5dbd6231c0aea2ae2220bf2",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261203-aeris-ds-erasure-v2": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261203-aeris-ds-erasure-v2": "c6454706cc30ccd123f899db2d2908dc0217625ecd70dbfbe1185f3057556ccd",
  "/js/core/feature-console.js?release=20261203-aeris-ds-erasure-v2": "85ae4e78f8a1e8940d4d7c77b1b072557b02d2f2f63484f8accefb50f6c391eb",
  "/js/core/startup.js?release=20261203-aeris-ds-erasure-v2": "3b3fe2af83847cc6eb6357f29e5fa613b27936eca9c68d4630c4fcb99ceceb42",
  "/js/core/home-widget-layout.js?release=20261203-aeris-ds-erasure-v2": "a8d6f280fb30cbff8e5ef1f2432d799c2f7318facdbb1f6437e5c780b88df052",
  "/js/core/home-widgets.js?release=20261203-aeris-ds-erasure-v2": "062d26ed2a658f52409e1cb0bbaad825cf7e13b93468582382515d0b7565fa23",
  "/js/core/home-widget-data.js?release=20261203-aeris-ds-erasure-v2": "091b780ae73f8bae9a66387273974307ba5cfcaecf784d59de9b4dc6f1824f0c",
  "/js/transfer/upload-part.js?release=20261203-aeris-ds-erasure-v2": "82fd99b7b2afa44d2d6f768dae44eb0c445e87583789d49ab12322c4b137b7a4",
  "/js/core/lazy-controller.js?release=20261203-aeris-ds-erasure-v2": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261203-aeris-ds-erasure-v2": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261203-aeris-ds-erasure-v2": "203e25fcaf0fc4fcc64e28d0394c101e1841a44d7f9563f09dd59edb6e18e0e3",
  "/js/finance/format.js?release=20261203-aeris-ds-erasure-v2": "d80b4ceccea5e5c20c068f66e8367f9b1e61652284171d7fddf05790cac65504",
  "/js/tools/digest-worker.js?release=20261203-aeris-ds-erasure-v2": "40d2df209f70d04b8e51a462a9bca5be30dd48e219e516eaca4d707e39a32695",
  "/js/language/wrong-review.js?release=20261203-aeris-ds-erasure-v2": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261203-aeris-ds-erasure-v2": "999e1a7f09773f2518d67c3270c6cebff1ff3314bc1e786d08542ad060cac9bf",
  "/js/finance/money.js?release=20261203-aeris-ds-erasure-v2": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261203-aeris-ds-erasure-v2": "50a7c5a16b9e62ddeddb8f71d6663b43de77c9656d42e6d73287229eed19b1f1",
  "/js/account/policy-page.js?release=20261203-aeris-ds-erasure-v2": "7d54511a956995afc6065f27ccac275dfb6657b3040f51d51ea4d8b8334562da",
  "/js/account/policy-version.js?release=20261203-aeris-ds-erasure-v2": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261203-aeris-ds-erasure-v2": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261203-aeris-ds-erasure-v2": "89d6c66f06e59bf01be5f993345a358a313abee2809b6bbd5058695c03fde148"
});
const PUBLICATION_HASH = "89f4dfb710b7d49c9660d4588b054990b89aa432fc02bf5f0bd7740bfecbe147";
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
