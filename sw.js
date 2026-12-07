const CACHE = "wyj-shell-20261207-aeris-t34hotfix-es-modules";
const RELEASE = "20261207-aeris-t34hotfix";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261207-aeris-t34hotfix",
  "/product-ui.css?release=20261207-aeris-t34hotfix",
  "/design-system.css?release=20261207-aeris-t34hotfix",
  "/public-experience.css?release=20261207-aeris-t34hotfix",
  "/workspace-experience.css?release=20261207-aeris-t34hotfix",
  "/spatial-experience.css?release=20261207-aeris-t34hotfix",
  "/changelog.js?release=20261207-aeris-t34hotfix",
  "/learning-sync.js?release=20261207-aeris-t34hotfix",
  "/app.js?release=20261207-aeris-t34hotfix",
  "/js/core/api.js?release=20261207-aeris-t34hotfix",
  "/js/core/changelog.js?release=20261207-aeris-t34hotfix",
  "/js/core/capabilities.js?release=20261207-aeris-t34hotfix",
  "/js/core/config.js?release=20261207-aeris-t34hotfix",
  "/js/core/router.js?release=20261207-aeris-t34hotfix",
  "/js/core/session.js?release=20261207-aeris-t34hotfix",
  "/js/core/storage.js?release=20261207-aeris-t34hotfix",
  "/js/core/ui.js?release=20261207-aeris-t34hotfix",
  "/js/core/design-system.js?release=20261207-aeris-t34hotfix",
  "/js/core/public-ui-policy.js?release=20261207-aeris-t34hotfix",
  "/js/core/download.js?release=20261207-aeris-t34hotfix",
  "/js/core/perf.js?release=20261207-aeris-t34hotfix",
  "/js/core/motion.js?release=20261207-aeris-t34hotfix",
  "/js/core/keyed-list.js?release=20261207-aeris-t34hotfix",
  "/js/core/public-experience.js?release=20261207-aeris-t34hotfix",
  "/favicon.ico?release=20261207-aeris-t34hotfix",
  "/assets/brand/favicon-32.png?release=20261207-aeris-t34hotfix",
  "/assets/brand/apple-touch-icon.png?release=20261207-aeris-t34hotfix",
  "/assets/brand/aeris-maskable-512.png?release=20261207-aeris-t34hotfix",
  "/assets/brand/aeris-lockup.png?release=20261207-aeris-t34hotfix",
  "/icon-192.png?release=20261207-aeris-t34hotfix",
  "/icon-512.png?release=20261207-aeris-t34hotfix",
  "/js/finance/app.js?release=20261207-aeris-t34hotfix",
  "/js/finance/candidates.js?release=20261207-aeris-t34hotfix",
  "/js/finance/disclosure.js?release=20261207-aeris-t34hotfix",
  "/js/finance/notification-ledger.js?release=20261207-aeris-t34hotfix",
  "/js/transfer/app.js?release=20261207-aeris-t34hotfix",
  "/js/transfer/updates.js?release=20261207-aeris-t34hotfix",
  "/js/language/achievements.js?release=20261207-aeris-t34hotfix",
  "/js/language/history.js?release=20261207-aeris-t34hotfix",
  "/js/language/pdf.js?release=20261207-aeris-t34hotfix",
  "/js/language/mastery.js?release=20261207-aeris-t34hotfix",
  "/js/language/mastery-state.js?release=20261207-aeris-t34hotfix",
  "/js/language/mastery-journal.js?release=20261207-aeris-t34hotfix",
  "/js/language/quiz.js?release=20261207-aeris-t34hotfix",
  "/js/language/speech.js?release=20261207-aeris-t34hotfix",
  "/js/language/speech-rate.js?release=20261207-aeris-t34hotfix",
  "/js/language/sync-adapter.js?release=20261207-aeris-t34hotfix",
  "/js/language/wrong-book.js?release=20261207-aeris-t34hotfix",
  "/js/membership/account.js?release=20261207-aeris-t34hotfix",
  "/js/membership/plans.js?release=20261207-aeris-t34hotfix",
  "/js/membership/recharge.js?release=20261207-aeris-t34hotfix",
  "/js/admin/formatters.js?release=20261207-aeris-t34hotfix",
  "/tools.js?release=20261207-aeris-t34hotfix",
  "/js/tools/catalog.js?release=20261207-aeris-t34hotfix",
  "/js/tools/file.js?release=20261207-aeris-t34hotfix",
  "/js/tools/image.js?release=20261207-aeris-t34hotfix",
  "/js/tools/random.js?release=20261207-aeris-t34hotfix",
  "/js/tools/runner.js?release=20261207-aeris-t34hotfix",
  "/js/tools/temporary.js?release=20261207-aeris-t34hotfix",
  "/js/tools/text.js?release=20261207-aeris-t34hotfix",
  "/workflows.js?release=20261207-aeris-t34hotfix",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261207-aeris-t34hotfix",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261207-aeris-t34hotfix", "/js/core/feature-console.js?release=20261207-aeris-t34hotfix");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];
CORE_SHELL.push("/js/core/startup.js?release=20261207-aeris-t34hotfix");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261207-aeris-t34hotfix");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261207-aeris-t34hotfix", "/js/core/home-widget-data.js?release=20261207-aeris-t34hotfix");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261207-aeris-t34hotfix");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261207-aeris-t34hotfix", "/js/core/parked-rows.js?release=20261207-aeris-t34hotfix", "/js/core/dashboard.js?release=20261207-aeris-t34hotfix", "/js/finance/format.js?release=20261207-aeris-t34hotfix", "/js/tools/digest-worker.js?release=20261207-aeris-t34hotfix");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261207-aeris-t34hotfix",
  "/js/language/wrong-review-sync.js?release=20261207-aeris-t34hotfix",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261207-aeris-t34hotfix"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261207-aeris-t34hotfix", "/js/account/policy-page.js?release=20261207-aeris-t34hotfix", "/js/account/policy-version.js?release=20261207-aeris-t34hotfix", "/js/account/password-policy.js?release=20261207-aeris-t34hotfix", "/js/account/password-fields.js?release=20261207-aeris-t34hotfix"];

const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind the current S0 shell plus Task27 additions.
const TASK26_INTEGRITY = Object.freeze({
  "/": "87a0dfc55d63f4228c6177f084a06f8e64237d2da884fc6afaaa87923237f294",
  "/index.html": "87a0dfc55d63f4228c6177f084a06f8e64237d2da884fc6afaaa87923237f294",
  "/styles.css?release=20261207-aeris-t34hotfix": "2ff3d395eb27b4f61c1265008e234cea214d9747da637a42454ba7114d9f4910",
  "/product-ui.css?release=20261207-aeris-t34hotfix": "3b33cb722ff38e457176173c814263229ec6b9df34da0be4c1f7d633680a1814",
  "/design-system.css?release=20261207-aeris-t34hotfix": "1cdb62d8d4601c591713d04ebe9912fbbe0f4a1a975201f505dee007538b6142",
  "/public-experience.css?release=20261207-aeris-t34hotfix": "fad78aa4759e13c19050dcd88f98c4126e3b36c3e0d26e5181da8ec6bcf6fead",
  "/workspace-experience.css?release=20261207-aeris-t34hotfix": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261207-aeris-t34hotfix": "ec0a00b92b57b1c53a090c6f7ea4c0ad80346811f111d7912a3603745fbdf28e",
  "/changelog.js?release=20261207-aeris-t34hotfix": "c96d0f0e3d80cf72a137e79405c36113bdebd46409c93955f0f9d68c57ac77b1",
  "/learning-sync.js?release=20261207-aeris-t34hotfix": "74ced24b8dab7c8ad16dc6b4b68ff81a89e968d18a607bbba6b066a8bee7727d",
  "/app.js?release=20261207-aeris-t34hotfix": "feda8c288bd7e4a2ff78fbed9a7f4853ef39c64e6052fb176bb3e7baf29ff5bc",
  "/js/core/api.js?release=20261207-aeris-t34hotfix": "97a72cbe008d0513c0d59e4feca81fa9d74c3d59d842ab76fa4d2928376b9f1b",
  "/js/core/changelog.js?release=20261207-aeris-t34hotfix": "fd52fb65f85704aa3b8dae911cd5a75b252b6506c2723b14f83c4a8525acc800",
  "/js/core/capabilities.js?release=20261207-aeris-t34hotfix": "01a07b545f76a18aa05b1c98589b093f0c4a30597d4acd5a7efc5c9ec1ef2b56",
  "/js/core/config.js?release=20261207-aeris-t34hotfix": "a7c6e97b92e2298fe7125bc67464d8c28851a16c7d2c35e7efe80d651e85bcd3",
  "/js/core/router.js?release=20261207-aeris-t34hotfix": "40389e4002b4011fec70ce34a2e514505c4329cc3167f167077647c44b1f1300",
  "/js/core/session.js?release=20261207-aeris-t34hotfix": "e8dc01c1c1c0d19dccad33265bddff919f871076bdcb58cda95e02a5d37671a5",
  "/js/core/storage.js?release=20261207-aeris-t34hotfix": "17cc2ed3a6a0869bd974c4be9808078fdb68586ad26d48f6bbe59bd7785393ab",
  "/js/core/ui.js?release=20261207-aeris-t34hotfix": "c95f30b3bfadd244a5d4ec6e6c8fda648e3dbbac4847a33b125619784cfa162a",
  "/js/core/design-system.js?release=20261207-aeris-t34hotfix": "0c9ea4a5c218ed40fb19fc5fc717c4bc3885c12df6f5ed9cba4c9e433b9dbd5a",
  "/js/core/public-ui-policy.js?release=20261207-aeris-t34hotfix": "0ba84e2ad06a282b2805d8eb5886c6fb2779439adb95a2a4d79ea4027898f823",
  "/js/core/download.js?release=20261207-aeris-t34hotfix": "74f6e124985edae142f0d636f07e25711e74ad2bd738a449ec5f20f82882c0fe",
  "/js/core/perf.js?release=20261207-aeris-t34hotfix": "add801f4828b3de5510cab3aa278b388ebbfe63ab940afeeb7de0954b4d58779",
  "/js/core/motion.js?release=20261207-aeris-t34hotfix": "46de3835febf85adc1b030a62d091ff4256e771099f3a467eb0a2002f309e796",
  "/js/core/keyed-list.js?release=20261207-aeris-t34hotfix": "44c4784296f442229c998a94e9760f1ddd622a17e50cf800973d47f561cb4d9a",
  "/js/core/public-experience.js?release=20261207-aeris-t34hotfix": "f887c9d6d2f6ba31d1262152c59c6c9008cfbb9e8a836f830559f3b94b6760d5",
  "/js/finance/app.js?release=20261207-aeris-t34hotfix": "f2b349226615153ff5c4f58e43230f5c218d797b70233fdca4330aeef9a1749d",
  "/js/finance/candidates.js?release=20261207-aeris-t34hotfix": "38b6e56e5a55cf5c37834de0bc4ad72518a634debcef55cc494f98e7955b3bf3",
  "/js/finance/disclosure.js?release=20261207-aeris-t34hotfix": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261207-aeris-t34hotfix": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261207-aeris-t34hotfix": "97adce429bceed354f1458af4cf7b1e12dec4c0d182b03924f0c536e04855104",
  "/js/transfer/updates.js?release=20261207-aeris-t34hotfix": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261207-aeris-t34hotfix": "73bb84022dcd63a6d174e536cd241aaa3e8f0677a78f95ecc9362ee8a0babaee",
  "/js/language/history.js?release=20261207-aeris-t34hotfix": "daaa0aaa3597f37a0ee227a83bb426c2a9f06162199b11f3d29d0262433cbfdd",
  "/js/language/pdf.js?release=20261207-aeris-t34hotfix": "59662916aade5334b395563d903780e757d714c36bc6dd0a48a3bb24fb5a17eb",
  "/js/language/mastery.js?release=20261207-aeris-t34hotfix": "4601fe52cb870f828f09722eaca3a0212a62f060a60b402700273c59ded2af1e",
  "/js/language/mastery-state.js?release=20261207-aeris-t34hotfix": "94dc4e4c9253a9d0fa8aed57ec81b3029926dd8642eec7b3edbbc5808edca478",
  "/js/language/mastery-journal.js?release=20261207-aeris-t34hotfix": "059da83255895de346fcc2b321dfbc14ca16d26f71b4bd702a034dc7ff0ffb7c",
  "/js/language/quiz.js?release=20261207-aeris-t34hotfix": "cd4546dc7e48876bac503c49e259267bde99b79ab0cf5565cb917c1ed031e3b0",
  "/js/language/speech.js?release=20261207-aeris-t34hotfix": "a6c7ab6b03d7e8499abef932670e18e013f0e65cb1a4cf6192e67fe50541bf6c",
  "/js/language/speech-rate.js?release=20261207-aeris-t34hotfix": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261207-aeris-t34hotfix": "46fa86cb4b5e2ffe93f6978dfb7d1fa09059c6c4197eece7b65b9541adde6bcc",
  "/js/language/wrong-book.js?release=20261207-aeris-t34hotfix": "752e8f7af1cdc65f0a718fee9ff101c2a17ccdcb58b021dc4f878183efae9e78",
  "/js/membership/account.js?release=20261207-aeris-t34hotfix": "1de5cf231066ad8f8b34607656357699f1ee30b53f7f81e697dc84547b2d3d8c",
  "/js/membership/plans.js?release=20261207-aeris-t34hotfix": "3636e0bb273f9fb0443c97d0cac48d04d96d1252140cd174cf7661b6e2a5337a",
  "/js/membership/recharge.js?release=20261207-aeris-t34hotfix": "b2e04cb1a4fdd788f3f5157a5924479389bb93ce4d382c05d525052448508c57",
  "/js/admin/formatters.js?release=20261207-aeris-t34hotfix": "a9f836b1649a721af2df7d8d9100e10ebfc3cd5563d8de967db8178eca4f5ca9",
  "/tools.js?release=20261207-aeris-t34hotfix": "9ad456af4bc3f61aae40416dd8add8fcbfb12d436d361666ef3b624a67b7c3db",
  "/js/tools/catalog.js?release=20261207-aeris-t34hotfix": "0bd0445f4cf9f8bee49e84c887d484d6a23287eba47ed0d26829ea133b8f65f7",
  "/js/tools/file.js?release=20261207-aeris-t34hotfix": "17edb5fe6fcdf04a79775970e014b61318c7152eca27083a0c30629fa3e75197",
  "/js/tools/image.js?release=20261207-aeris-t34hotfix": "f79d9b25aee2dc4913343a3154f49f9cd4ad94cc2c52aedfdb1d33dc59c1eda6",
  "/js/tools/random.js?release=20261207-aeris-t34hotfix": "5e3ab30d9a0d1bcf84879f8518b40304f960da5a20c7352ebac27a74cb5e1439",
  "/js/tools/runner.js?release=20261207-aeris-t34hotfix": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261207-aeris-t34hotfix": "00d807346ed025da0618c1da40c1973b613782660d888c6c12286a48ea310fa2",
  "/js/tools/text.js?release=20261207-aeris-t34hotfix": "397f79f1332e19bd9e2317fe763facf7178a1c92d50a8992e2b436621cf66a58",
  "/workflows.js?release=20261207-aeris-t34hotfix": "58e929f75507ab76dbcaa941f6341d1ab176949943cbd92936f5cde9f421c905",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261207-aeris-t34hotfix": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261207-aeris-t34hotfix": "6a7d54a417d6ccde6078841ba4e15a1d085f86dbd286a29f07db010d05db0e7e",
  "/js/core/feature-console.js?release=20261207-aeris-t34hotfix": "70afa2214312c972213449dd6d711136da2aa81b258aece4f01adb733fbe1948",
  "/js/core/startup.js?release=20261207-aeris-t34hotfix": "3b3fe2af83847cc6eb6357f29e5fa613b27936eca9c68d4630c4fcb99ceceb42",
  "/js/core/home-widget-layout.js?release=20261207-aeris-t34hotfix": "a8d6f280fb30cbff8e5ef1f2432d799c2f7318facdbb1f6437e5c780b88df052",
  "/js/core/home-widgets.js?release=20261207-aeris-t34hotfix": "60ee2c8d4517298dc039a5158b60a89c079d6c534d6a4d179380c471234a930b",
  "/js/core/home-widget-data.js?release=20261207-aeris-t34hotfix": "091b780ae73f8bae9a66387273974307ba5cfcaecf784d59de9b4dc6f1824f0c",
  "/js/transfer/upload-part.js?release=20261207-aeris-t34hotfix": "82fd99b7b2afa44d2d6f768dae44eb0c445e87583789d49ab12322c4b137b7a4",
  "/js/core/lazy-controller.js?release=20261207-aeris-t34hotfix": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261207-aeris-t34hotfix": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261207-aeris-t34hotfix": "ec3e57b753e0b2836f887b0bb5062972590c08269939a6bcabed73d7e3316140",
  "/js/finance/format.js?release=20261207-aeris-t34hotfix": "0629378cd913bb8a1f2874f5347df8457847c82482f4c8aa47a33e70188caffc",
  "/js/tools/digest-worker.js?release=20261207-aeris-t34hotfix": "d14da2ed5dbcf84a7b3bfadbbc24b91e2cdd053dfff3ead5550ab54b12f31e10",
  "/js/language/wrong-review.js?release=20261207-aeris-t34hotfix": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261207-aeris-t34hotfix": "24bb626edd41d71b0cecba370754f37f33a25d44bd9085f925b8885a245aa9ef",
  "/js/finance/money.js?release=20261207-aeris-t34hotfix": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261207-aeris-t34hotfix": "9abc8c61d0e7d7937137bd2741a8fb21ba906580777b33d3a73709f95e388845",
  "/js/account/policy-page.js?release=20261207-aeris-t34hotfix": "7d54511a956995afc6065f27ccac275dfb6657b3040f51d51ea4d8b8334562da",
  "/js/account/policy-version.js?release=20261207-aeris-t34hotfix": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261207-aeris-t34hotfix": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261207-aeris-t34hotfix": "6e1459cfc1b5e9630368e56b1df72b0b8dcb7a01ab457b9cdae51adfb0d468ea"
});
const PUBLICATION_HASH = "5323a716dc4b2792e102eaf56e4c9e9d58eaeacc13ac554be22d0f24575ab67e";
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
