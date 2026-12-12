const CACHE = "wyj-shell-20261213-aeris-admin-console-es-modules";
const RELEASE = "20261213-aeris-admin-console";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261213-aeris-admin-console",
  "/product-ui.css?release=20261213-aeris-admin-console",
  "/design-system.css?release=20261213-aeris-admin-console",
  "/public-experience.css?release=20261213-aeris-admin-console",
  "/workspace-experience.css?release=20261213-aeris-admin-console",
  "/spatial-experience.css?release=20261213-aeris-admin-console",
  "/changelog.js?release=20261213-aeris-admin-console",
  "/learning-sync.js?release=20261213-aeris-admin-console",
  "/app.js?release=20261213-aeris-admin-console",
  "/js/core/api.js?release=20261213-aeris-admin-console",
  "/js/core/changelog.js?release=20261213-aeris-admin-console",
  "/js/core/capabilities.js?release=20261213-aeris-admin-console",
  "/js/core/config.js?release=20261213-aeris-admin-console",
  "/js/core/router.js?release=20261213-aeris-admin-console",
  "/js/core/session.js?release=20261213-aeris-admin-console",
  "/js/core/storage.js?release=20261213-aeris-admin-console",
  "/js/core/ui.js?release=20261213-aeris-admin-console",
  "/js/core/design-system.js?release=20261213-aeris-admin-console",
  "/js/core/public-ui-policy.js?release=20261213-aeris-admin-console",
  "/js/core/download.js?release=20261213-aeris-admin-console",
  "/js/core/perf.js?release=20261213-aeris-admin-console",
  "/js/core/motion.js?release=20261213-aeris-admin-console",
  "/js/core/keyed-list.js?release=20261213-aeris-admin-console",
  "/js/core/public-experience.js?release=20261213-aeris-admin-console",
  "/favicon.ico?release=20261213-aeris-admin-console",
  "/assets/brand/favicon-32.png?release=20261213-aeris-admin-console",
  "/assets/brand/apple-touch-icon.png?release=20261213-aeris-admin-console",
  "/assets/brand/aeris-maskable-512.png?release=20261213-aeris-admin-console",
  "/assets/brand/aeris-lockup.png?release=20261213-aeris-admin-console",
  "/icon-192.png?release=20261213-aeris-admin-console",
  "/icon-512.png?release=20261213-aeris-admin-console",
  "/js/finance/app.js?release=20261213-aeris-admin-console",
  "/js/finance/candidates.js?release=20261213-aeris-admin-console",
  "/js/finance/disclosure.js?release=20261213-aeris-admin-console",
  "/js/finance/notification-ledger.js?release=20261213-aeris-admin-console",
  "/js/transfer/app.js?release=20261213-aeris-admin-console",
  "/js/transfer/updates.js?release=20261213-aeris-admin-console",
  "/js/language/achievements.js?release=20261213-aeris-admin-console",
  "/js/language/history.js?release=20261213-aeris-admin-console",
  "/js/language/pdf.js?release=20261213-aeris-admin-console",
  "/js/language/mastery.js?release=20261213-aeris-admin-console",
  "/js/language/mastery-state.js?release=20261213-aeris-admin-console",
  "/js/language/mastery-journal.js?release=20261213-aeris-admin-console",
  "/js/language/quiz.js?release=20261213-aeris-admin-console",
  "/js/language/speech.js?release=20261213-aeris-admin-console",
  "/js/language/speech-rate.js?release=20261213-aeris-admin-console",
  "/js/language/sync-adapter.js?release=20261213-aeris-admin-console",
  "/js/language/wrong-book.js?release=20261213-aeris-admin-console",
  "/js/membership/account.js?release=20261213-aeris-admin-console",
  "/js/membership/plans.js?release=20261213-aeris-admin-console",
  "/js/membership/recharge.js?release=20261213-aeris-admin-console",
  "/js/admin/formatters.js?release=20261213-aeris-admin-console",
  "/tools.js?release=20261213-aeris-admin-console",
  "/js/tools/catalog.js?release=20261213-aeris-admin-console",
  "/js/tools/file.js?release=20261213-aeris-admin-console",
  "/js/tools/image.js?release=20261213-aeris-admin-console",
  "/js/tools/random.js?release=20261213-aeris-admin-console",
  "/js/tools/runner.js?release=20261213-aeris-admin-console",
  "/js/tools/temporary.js?release=20261213-aeris-admin-console",
  "/js/tools/text.js?release=20261213-aeris-admin-console",
  "/workflows.js?release=20261213-aeris-admin-console",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261213-aeris-admin-console",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261213-aeris-admin-console", "/js/core/feature-console.js?release=20261213-aeris-admin-console");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261213-aeris-admin-console");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261213-aeris-admin-console");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261213-aeris-admin-console", "/js/core/home-widget-data.js?release=20261213-aeris-admin-console");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261213-aeris-admin-console");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261213-aeris-admin-console", "/js/core/parked-rows.js?release=20261213-aeris-admin-console", "/js/core/dashboard.js?release=20261213-aeris-admin-console", "/js/finance/format.js?release=20261213-aeris-admin-console", "/js/tools/digest-worker.js?release=20261213-aeris-admin-console");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261213-aeris-admin-console",
  "/js/language/wrong-review-sync.js?release=20261213-aeris-admin-console",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261213-aeris-admin-console"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261213-aeris-admin-console", "/js/account/policy-page.js?release=20261213-aeris-admin-console", "/js/account/policy-version.js?release=20261213-aeris-admin-console", "/js/account/password-policy.js?release=20261213-aeris-admin-console", "/js/account/password-fields.js?release=20261213-aeris-admin-console"];

const TASK37_SHELL = ["/js/core/home-preferences.js?release=20261213-aeris-admin-console", "/js/core/home-floating.js?release=20261213-aeris-admin-console"];
const TASK38_SHELL = [
  "/js/tools/room-store.js?release=20261213-aeris-admin-console",
  "/js/tools/room-client.js?release=20261213-aeris-admin-console",
  "/js/tools/room-crypto.js?release=20261213-aeris-admin-console",
  "/js/tools/room-media.js?release=20261213-aeris-admin-console",
  "/js/tools/openpgp-6.3.3.js?release=20261213-aeris-admin-console",
  "/js/tools/room.js?release=20261213-aeris-admin-console",
];
const TASK40_SHELL = [
  "/js/language/study-plan.js?release=20261213-aeris-admin-console",
  "/js/language/study-planner-view.js?release=20261213-aeris-admin-console",
];

const TASK39_SHELL = [
  "/js/tools/share-viewer.js?release=20261213-aeris-admin-console",
  "/share-entry.js?release=20261213-aeris-admin-console",
];
const TASK41_SHELL = ["/js/language/pk.js?release=20261213-aeris-admin-console"];
const TASK42_SHELL = [
  "/js/tools/workflow-rule.js?release=20261213-aeris-admin-console",
  "/js/tools/workflow-automation.js?release=20261213-aeris-admin-console",
];
const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL, ...TASK37_SHELL, ...TASK38_SHELL, ...TASK40_SHELL, ...TASK39_SHELL, ...TASK41_SHELL, ...TASK42_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind all required text resources to this publication.
const TASK26_INTEGRITY = Object.freeze({
  "/": "0fb8a9e40c857606f640238d593ea96fcf29ccd5c94607891fa1d90f14c26ee0",
  "/index.html": "0fb8a9e40c857606f640238d593ea96fcf29ccd5c94607891fa1d90f14c26ee0",
  "/styles.css?release=20261213-aeris-admin-console": "27759429a0f7710ab372c9a00c2dc7a767e887f907761bf92dcf52d75150eab5",
  "/product-ui.css?release=20261213-aeris-admin-console": "18e499448d1947d31b2e4169637ce02f77f0d3a80fbfc8216959acd3fb10fa37",
  "/design-system.css?release=20261213-aeris-admin-console": "9631b62c791866c2933fcef9fdd3c7cc24b000bd33fb04a3ef6361b2b517c46f",
  "/public-experience.css?release=20261213-aeris-admin-console": "b7c0781ccd1155ee293e6c151c4b68dfbfecf117f5b35a5e64dd1891d8118095",
  "/workspace-experience.css?release=20261213-aeris-admin-console": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261213-aeris-admin-console": "ad9b1574cf1609e9372d408fcf51d6e69d2f3f792a7b1ee11d6c34e3c6064aa5",
  "/changelog.js?release=20261213-aeris-admin-console": "e010614b3888d1df52864a56aeba54aa645a01197cec6a3a5500d842e72da66d",
  "/learning-sync.js?release=20261213-aeris-admin-console": "bfb8f0fb10e2d390f53eb6a092e7b7edd90081f2416fb52c0a5c8addcca4be24",
  "/app.js?release=20261213-aeris-admin-console": "5d73dc4f569168e1a250fce1f8bbf8f59aedef0f076bbe59a21ddc639bd8278d",
  "/js/core/api.js?release=20261213-aeris-admin-console": "6e26017e7da624b932a21ae92624a829ac0c5fd4289908c50031aa23a910ab8a",
  "/js/core/changelog.js?release=20261213-aeris-admin-console": "3da0f9ccc26f098b995a636c1994349c27dd875a92a341042254563661ac8b66",
  "/js/core/capabilities.js?release=20261213-aeris-admin-console": "01a07b545f76a18aa05b1c98589b093f0c4a30597d4acd5a7efc5c9ec1ef2b56",
  "/js/core/config.js?release=20261213-aeris-admin-console": "79ed2c1b8ed2cd4e558268bf8bf4bf8c9a155df34f798de804c520d5dd0d120c",
  "/js/core/router.js?release=20261213-aeris-admin-console": "f4c1e36bb1b2d55df597553491ea718f64b03e86babda3d0f442624dda11ca3d",
  "/js/core/session.js?release=20261213-aeris-admin-console": "bd40f0e858ec51327b2ee7442ab8eb2abf90cf677e51dcad034d87aa01549440",
  "/js/core/storage.js?release=20261213-aeris-admin-console": "08879c537e0308645e03264fae81fc842995e8fb0198d4c40529475d5dc0e1ba",
  "/js/core/ui.js?release=20261213-aeris-admin-console": "d52dd87bdc835e7e9ef3fb56775d91f38e066ff48a9f91f6ab9038cbd1357a09",
  "/js/core/design-system.js?release=20261213-aeris-admin-console": "d0409ad55d178e25f49483434c3b63805dd6a6449cf272de96402ebce09c7cce",
  "/js/core/public-ui-policy.js?release=20261213-aeris-admin-console": "0ba84e2ad06a282b2805d8eb5886c6fb2779439adb95a2a4d79ea4027898f823",
  "/js/core/download.js?release=20261213-aeris-admin-console": "a6d13a9613c56ea2aefbbb2a6cbceb88ef5d3bfd2eccf2af72dbf8121002b7da",
  "/js/core/perf.js?release=20261213-aeris-admin-console": "add801f4828b3de5510cab3aa278b388ebbfe63ab940afeeb7de0954b4d58779",
  "/js/core/motion.js?release=20261213-aeris-admin-console": "1bfa4f0c0444b3d907571ce7141302de31e3522690ec12fb5ae0d6371df1c2fd",
  "/js/core/keyed-list.js?release=20261213-aeris-admin-console": "792a5a2ccd4c8594a48b29f8146c0303e7017ba7fd6b3e9273280455c1c4d29f",
  "/js/core/public-experience.js?release=20261213-aeris-admin-console": "56540cb91d34d794abe5fd067d238535315b98b912173acc1897651a82688c1c",
  "/js/finance/app.js?release=20261213-aeris-admin-console": "9a40cdb07016ca5bdc85c2b5f34afdb58131c57a74afe1ca59d9bae2a6698eff",
  "/js/finance/candidates.js?release=20261213-aeris-admin-console": "9875ca2609bd41d9731a7a30b01834b18d7323dcc4af34108d01065df4e7d53d",
  "/js/finance/disclosure.js?release=20261213-aeris-admin-console": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261213-aeris-admin-console": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261213-aeris-admin-console": "c279a19f69e66792e3b18be92ea9fe2ec0648fce05248d03bec671e3e7d85cf2",
  "/js/transfer/updates.js?release=20261213-aeris-admin-console": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261213-aeris-admin-console": "bb432de10c294358f7b59977f28a27e9bc6ba81dda4404209b148d5b17886d26",
  "/js/language/history.js?release=20261213-aeris-admin-console": "728e696fafe4f829440c2c1e5bbc07a28bfb4db03dba0775b0df75404b988b47",
  "/js/language/pdf.js?release=20261213-aeris-admin-console": "59662916aade5334b395563d903780e757d714c36bc6dd0a48a3bb24fb5a17eb",
  "/js/language/mastery.js?release=20261213-aeris-admin-console": "e990e0d5c4e92cf0e45bfafc4ee7f99a95c60178793d3c326756b16cca4e46f3",
  "/js/language/mastery-state.js?release=20261213-aeris-admin-console": "94dc4e4c9253a9d0fa8aed57ec81b3029926dd8642eec7b3edbbc5808edca478",
  "/js/language/mastery-journal.js?release=20261213-aeris-admin-console": "3277499d1ef95ad17bbb99c67ca86c3d941d4b00e86db3a16dfc496b8bf51e6a",
  "/js/language/quiz.js?release=20261213-aeris-admin-console": "cd4546dc7e48876bac503c49e259267bde99b79ab0cf5565cb917c1ed031e3b0",
  "/js/language/speech.js?release=20261213-aeris-admin-console": "a6c7ab6b03d7e8499abef932670e18e013f0e65cb1a4cf6192e67fe50541bf6c",
  "/js/language/speech-rate.js?release=20261213-aeris-admin-console": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261213-aeris-admin-console": "1a8ef09629d6f322d29fda8f084ebdeec2eb735a5bdb77c182879ab8bac76191",
  "/js/language/wrong-book.js?release=20261213-aeris-admin-console": "6cb78e750f0be0253ac995dc8903c2c0f52245ae6e28705589066a5c82a0d09e",
  "/js/membership/account.js?release=20261213-aeris-admin-console": "1de5cf231066ad8f8b34607656357699f1ee30b53f7f81e697dc84547b2d3d8c",
  "/js/membership/plans.js?release=20261213-aeris-admin-console": "3636e0bb273f9fb0443c97d0cac48d04d96d1252140cd174cf7661b6e2a5337a",
  "/js/membership/recharge.js?release=20261213-aeris-admin-console": "b2e04cb1a4fdd788f3f5157a5924479389bb93ce4d382c05d525052448508c57",
  "/js/admin/formatters.js?release=20261213-aeris-admin-console": "a9f836b1649a721af2df7d8d9100e10ebfc3cd5563d8de967db8178eca4f5ca9",
  "/tools.js?release=20261213-aeris-admin-console": "c4024409d81bdf11c133c86f0c225847ac8c2a31459757a0ae44e751c07aed56",
  "/js/tools/catalog.js?release=20261213-aeris-admin-console": "7e25892a12662e167c89cc44e951739fcb69ae982813d335d106522caeef6381",
  "/js/tools/file.js?release=20261213-aeris-admin-console": "e8c7068638472a90ff4475696f6a0c66dbfbf877fa9a2b7c996053bda1670b0b",
  "/js/tools/image.js?release=20261213-aeris-admin-console": "e95a84f3a48937061e48675d4ce13ec898a18715038f8f66e319d3ea00b9f35b",
  "/js/tools/random.js?release=20261213-aeris-admin-console": "5e3ab30d9a0d1bcf84879f8518b40304f960da5a20c7352ebac27a74cb5e1439",
  "/js/tools/runner.js?release=20261213-aeris-admin-console": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261213-aeris-admin-console": "00d807346ed025da0618c1da40c1973b613782660d888c6c12286a48ea310fa2",
  "/js/tools/text.js?release=20261213-aeris-admin-console": "82e435f117ab52a730253a9273e7817db5abd7e36dc18d30e39dffbf6356eba0",
  "/workflows.js?release=20261213-aeris-admin-console": "b46afb4cce941adebef97de26db2ec360b0ea0c91614fa5432458a9e5d4631da",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261213-aeris-admin-console": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261213-aeris-admin-console": "ac1a16ed3e6e1796ef0fb344ad4eae1d51324a7c32af9824b2c89188cfc4f880",
  "/js/core/feature-console.js?release=20261213-aeris-admin-console": "1675e0427f43e01d9722ae012fb9117ef98d2b249793769cd513cf22957ce17b",
  "/js/core/startup.js?release=20261213-aeris-admin-console": "3b3fe2af83847cc6eb6357f29e5fa613b27936eca9c68d4630c4fcb99ceceb42",
  "/js/core/home-widget-layout.js?release=20261213-aeris-admin-console": "63839fac62806858e25a1457666379836701d513f33a5600f2dd11bb0ccb3eaf",
  "/js/core/home-widgets.js?release=20261213-aeris-admin-console": "148aee09c2e44691d2ad69099a7537306cd33fc54f3f4a43e38aca8e00187e7f",
  "/js/core/home-widget-data.js?release=20261213-aeris-admin-console": "26d7dec47ff09fb418da86bcc97498fc9c0ace9ab03905fcd24687be1886707a",
  "/js/transfer/upload-part.js?release=20261213-aeris-admin-console": "82fd99b7b2afa44d2d6f768dae44eb0c445e87583789d49ab12322c4b137b7a4",
  "/js/core/lazy-controller.js?release=20261213-aeris-admin-console": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261213-aeris-admin-console": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261213-aeris-admin-console": "de6a18feef334defbf93106def966248871e2ccded75124f0c25f6773257f7bc",
  "/js/finance/format.js?release=20261213-aeris-admin-console": "095bec48792ea9868e2ceb6de86192b985d84f528bb64d8a692a872466eb73f8",
  "/js/tools/digest-worker.js?release=20261213-aeris-admin-console": "e674f1075eb8a75e91c13d69b2ffbbc2c265a7c5423d205effb32d106fe1e30c",
  "/js/language/wrong-review.js?release=20261213-aeris-admin-console": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261213-aeris-admin-console": "58bd89619397dca24f2effdd24bec92dfccdb23f1b610adf8996c1f5b0c907d1",
  "/js/finance/money.js?release=20261213-aeris-admin-console": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261213-aeris-admin-console": "780ed543d4f312e0499c92afe9762938da680423f604212bb4ce964b695eb089",
  "/js/account/policy-page.js?release=20261213-aeris-admin-console": "7d54511a956995afc6065f27ccac275dfb6657b3040f51d51ea4d8b8334562da",
  "/js/account/policy-version.js?release=20261213-aeris-admin-console": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261213-aeris-admin-console": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261213-aeris-admin-console": "5b36bdb247cee611629a8f560e55118587009c9f1501ed31fb5a86caf193550d",
  "/js/core/home-preferences.js?release=20261213-aeris-admin-console": "ec96b2977aa60b4aad1e26f676ed3322764d27fe7ae76c3b76468a40c504be5c",
  "/js/core/home-floating.js?release=20261213-aeris-admin-console": "c6b0900d20850a6dab1aad39907c9275afa6c54591effb0626833fa2ee51e93e",
  "/js/tools/room-store.js?release=20261213-aeris-admin-console": "2715b04aa668705b5ee0878e1cc3c8f0b0932f2a9fe2be1d20184a8e98c45801",
  "/js/tools/room-client.js?release=20261213-aeris-admin-console": "6b2af798eca9c6f1a81de418714ff3535a38b35f7392bf6020ede1557a10a2f1",
  "/js/tools/room-crypto.js?release=20261213-aeris-admin-console": "90c8351a462502a4973e5793da81c2f50c3571a885e761ce45069dbdbc71ae1e",
  "/js/tools/room-media.js?release=20261213-aeris-admin-console": "99ca69fd6551f0b1b8963d964981098eb526ba2ee5866bca41f781edbca4f42c",
  "/js/tools/openpgp-6.3.3.js?release=20261213-aeris-admin-console": "5d63085d570ae5daf5541ea1fa862f49b051444f96650a03b640671fea739da7",
  "/js/tools/room.js?release=20261213-aeris-admin-console": "71b5921ad3874be633c4ddf84a9e26df1110a0bae145665a523b2ed189fcf9f1",
  "/js/language/study-plan.js?release=20261213-aeris-admin-console": "52bd8771f8008ef036ca9655af1c585f66812e57b1ef2fed5aec6826ac0338a7",
  "/js/language/study-planner-view.js?release=20261213-aeris-admin-console": "0b548139feda9250faacd63ee31592c6816389c25334457ebbcf4567a65c064e",
  "/js/tools/share-viewer.js?release=20261213-aeris-admin-console": "beecf038bf6da900e86de3ab4603f5523bd385ddb37a297cfa49d6061398062c",
  "/share-entry.js?release=20261213-aeris-admin-console": "d09166b262e813c58feb5b937797be0a53d3798f675b0f979588d89831bafe94",
  "/js/language/pk.js?release=20261213-aeris-admin-console": "b3f33c1a15b161817a3b5bed5e6b91f7b217787720479c5f3c04cbc41445ed6f",
  "/js/tools/workflow-rule.js?release=20261213-aeris-admin-console": "d07ed449085de3e468e4b1ee7873c40fde8b126204472e79b3102fb98221830f",
  "/js/tools/workflow-automation.js?release=20261213-aeris-admin-console": "7d73636b18c57142eea16cc23dd2072daddbd9e1f1a0e714a54b89e861075a97"
});
const PUBLICATION_HASH = "341ce50fe9f25bddef5c5968bc254a07dbfa15fad63b67a5837ef000ba421e98";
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
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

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
