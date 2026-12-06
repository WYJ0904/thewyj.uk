const CACHE = "wyj-shell-20261206-aeris-task33-es-modules";
const RELEASE = "20261206-aeris-task33";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261206-aeris-task33",
  "/product-ui.css?release=20261206-aeris-task33",
  "/design-system.css?release=20261206-aeris-task33",
  "/public-experience.css?release=20261206-aeris-task33",
  "/workspace-experience.css?release=20261206-aeris-task33",
  "/spatial-experience.css?release=20261206-aeris-task33",
  "/changelog.js?release=20261206-aeris-task33",
  "/learning-sync.js?release=20261206-aeris-task33",
  "/app.js?release=20261206-aeris-task33",
  "/js/core/api.js?release=20261206-aeris-task33",
  "/js/core/changelog.js?release=20261206-aeris-task33",
  "/js/core/capabilities.js?release=20261206-aeris-task33",
  "/js/core/config.js?release=20261206-aeris-task33",
  "/js/core/router.js?release=20261206-aeris-task33",
  "/js/core/session.js?release=20261206-aeris-task33",
  "/js/core/storage.js?release=20261206-aeris-task33",
  "/js/core/ui.js?release=20261206-aeris-task33",
  "/js/core/design-system.js?release=20261206-aeris-task33",
  "/js/core/public-ui-policy.js?release=20261206-aeris-task33",
  "/js/core/download.js?release=20261206-aeris-task33",
  "/js/core/perf.js?release=20261206-aeris-task33",
  "/js/core/motion.js?release=20261206-aeris-task33",
  "/js/core/keyed-list.js?release=20261206-aeris-task33",
  "/js/core/public-experience.js?release=20261206-aeris-task33",
  "/favicon.ico?release=20261206-aeris-task33",
  "/assets/brand/favicon-32.png?release=20261206-aeris-task33",
  "/assets/brand/apple-touch-icon.png?release=20261206-aeris-task33",
  "/assets/brand/aeris-maskable-512.png?release=20261206-aeris-task33",
  "/assets/brand/aeris-lockup.png?release=20261206-aeris-task33",
  "/icon-192.png?release=20261206-aeris-task33",
  "/icon-512.png?release=20261206-aeris-task33",
  "/js/finance/app.js?release=20261206-aeris-task33",
  "/js/finance/candidates.js?release=20261206-aeris-task33",
  "/js/finance/disclosure.js?release=20261206-aeris-task33",
  "/js/finance/notification-ledger.js?release=20261206-aeris-task33",
  "/js/transfer/app.js?release=20261206-aeris-task33",
  "/js/transfer/updates.js?release=20261206-aeris-task33",
  "/js/language/achievements.js?release=20261206-aeris-task33",
  "/js/language/history.js?release=20261206-aeris-task33",
  "/js/language/pdf.js?release=20261206-aeris-task33",
  "/js/language/mastery.js?release=20261206-aeris-task33",
  "/js/language/mastery-state.js?release=20261206-aeris-task33",
  "/js/language/mastery-journal.js?release=20261206-aeris-task33",
  "/js/language/quiz.js?release=20261206-aeris-task33",
  "/js/language/speech.js?release=20261206-aeris-task33",
  "/js/language/speech-rate.js?release=20261206-aeris-task33",
  "/js/language/sync-adapter.js?release=20261206-aeris-task33",
  "/js/language/wrong-book.js?release=20261206-aeris-task33",
  "/js/membership/account.js?release=20261206-aeris-task33",
  "/js/membership/plans.js?release=20261206-aeris-task33",
  "/js/membership/recharge.js?release=20261206-aeris-task33",
  "/js/admin/formatters.js?release=20261206-aeris-task33",
  "/tools.js?release=20261206-aeris-task33",
  "/js/tools/catalog.js?release=20261206-aeris-task33",
  "/js/tools/file.js?release=20261206-aeris-task33",
  "/js/tools/image.js?release=20261206-aeris-task33",
  "/js/tools/random.js?release=20261206-aeris-task33",
  "/js/tools/runner.js?release=20261206-aeris-task33",
  "/js/tools/temporary.js?release=20261206-aeris-task33",
  "/js/tools/text.js?release=20261206-aeris-task33",
  "/workflows.js?release=20261206-aeris-task33",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261206-aeris-task33",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261206-aeris-task33", "/js/core/feature-console.js?release=20261206-aeris-task33");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];
CORE_SHELL.push("/js/core/startup.js?release=20261206-aeris-task33");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261206-aeris-task33");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261206-aeris-task33", "/js/core/home-widget-data.js?release=20261206-aeris-task33");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261206-aeris-task33");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261206-aeris-task33", "/js/core/parked-rows.js?release=20261206-aeris-task33", "/js/core/dashboard.js?release=20261206-aeris-task33", "/js/finance/format.js?release=20261206-aeris-task33", "/js/tools/digest-worker.js?release=20261206-aeris-task33");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261206-aeris-task33",
  "/js/language/wrong-review-sync.js?release=20261206-aeris-task33",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261206-aeris-task33"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261206-aeris-task33", "/js/account/policy-page.js?release=20261206-aeris-task33", "/js/account/policy-version.js?release=20261206-aeris-task33", "/js/account/password-policy.js?release=20261206-aeris-task33", "/js/account/password-fields.js?release=20261206-aeris-task33"];

const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind the current S0 shell plus Task27 additions.
const TASK26_INTEGRITY = Object.freeze({
  "/": "f0d13597fdeab8972199071351c2e35748741a947b3166675d47b4dd65baf370",
  "/index.html": "f0d13597fdeab8972199071351c2e35748741a947b3166675d47b4dd65baf370",
  "/styles.css?release=20261206-aeris-task33": "2ff3d395eb27b4f61c1265008e234cea214d9747da637a42454ba7114d9f4910",
  "/product-ui.css?release=20261206-aeris-task33": "bb0e2293c3efd9cae84dd2386a2ddd39fd156051110d9f9c1725f0f5df6dc34c",
  "/design-system.css?release=20261206-aeris-task33": "1cdb62d8d4601c591713d04ebe9912fbbe0f4a1a975201f505dee007538b6142",
  "/public-experience.css?release=20261206-aeris-task33": "fad78aa4759e13c19050dcd88f98c4126e3b36c3e0d26e5181da8ec6bcf6fead",
  "/workspace-experience.css?release=20261206-aeris-task33": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261206-aeris-task33": "ec0a00b92b57b1c53a090c6f7ea4c0ad80346811f111d7912a3603745fbdf28e",
  "/changelog.js?release=20261206-aeris-task33": "a099c0a865a238407192033c791aebf4328a0334e0ab9b9f65c7d20551022723",
  "/learning-sync.js?release=20261206-aeris-task33": "74ced24b8dab7c8ad16dc6b4b68ff81a89e968d18a607bbba6b066a8bee7727d",
  "/app.js?release=20261206-aeris-task33": "d3439c774b4ea03659a13427aaff98b627cc560206046efa7aa468f4d866d37d",
  "/js/core/api.js?release=20261206-aeris-task33": "49eaf7a2a1c4ce4fe7926fb9ef62123ac574a712cd61c3c7c52212792c50488a",
  "/js/core/changelog.js?release=20261206-aeris-task33": "f3e93f93924ed34e071550250944bcf71526afb42b5dc2b6ae123e05eb91a19e",
  "/js/core/capabilities.js?release=20261206-aeris-task33": "01a07b545f76a18aa05b1c98589b093f0c4a30597d4acd5a7efc5c9ec1ef2b56",
  "/js/core/config.js?release=20261206-aeris-task33": "a64a7ccc04e0df084690c444b90a526214a5be16686f059fd151112a7ba9a79d",
  "/js/core/router.js?release=20261206-aeris-task33": "40389e4002b4011fec70ce34a2e514505c4329cc3167f167077647c44b1f1300",
  "/js/core/session.js?release=20261206-aeris-task33": "2e975846166ad42652fa3ed7aa16e07711e5075179f251c8d98fa3ad86bf20f5",
  "/js/core/storage.js?release=20261206-aeris-task33": "75a1d3864949087208ba834cca03638869c9679cd6f49852855c36d65f8aa32b",
  "/js/core/ui.js?release=20261206-aeris-task33": "5f86785e9c6212c286c3821b47cb8a63ee033694438fdc3e3f98a4c3dabcf27c",
  "/js/core/design-system.js?release=20261206-aeris-task33": "0c9ea4a5c218ed40fb19fc5fc717c4bc3885c12df6f5ed9cba4c9e433b9dbd5a",
  "/js/core/public-ui-policy.js?release=20261206-aeris-task33": "0ba84e2ad06a282b2805d8eb5886c6fb2779439adb95a2a4d79ea4027898f823",
  "/js/core/download.js?release=20261206-aeris-task33": "74f6e124985edae142f0d636f07e25711e74ad2bd738a449ec5f20f82882c0fe",
  "/js/core/perf.js?release=20261206-aeris-task33": "add801f4828b3de5510cab3aa278b388ebbfe63ab940afeeb7de0954b4d58779",
  "/js/core/motion.js?release=20261206-aeris-task33": "b6764808099dd0c76ad6763f95e613dc0bf4935b9d6aa76769263bb5881e76d6",
  "/js/core/keyed-list.js?release=20261206-aeris-task33": "1853c2fbc020eea30f9a9a52a827009017660344d9e0cce9561e81d85970727e",
  "/js/core/public-experience.js?release=20261206-aeris-task33": "5e776b7850bcc194c902190f121bab78764b5da4c3ba15ad2421cfa32345c7c6",
  "/js/finance/app.js?release=20261206-aeris-task33": "6e995a9fe1941bbc102810985e51440ca098b2bd2acc004f9fb74e06642b6a19",
  "/js/finance/candidates.js?release=20261206-aeris-task33": "9447fec40d742aa26ab4f42044cc1ced5531c5b0464fc7b5e1adf84ee2606f0c",
  "/js/finance/disclosure.js?release=20261206-aeris-task33": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261206-aeris-task33": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261206-aeris-task33": "eb791670dd04c4ce4ac5673d82b677eaf4dd217bb3bd9dcdd8683b3a095bdc02",
  "/js/transfer/updates.js?release=20261206-aeris-task33": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261206-aeris-task33": "8011ca9d148ec7afa7b2a7a84bc480cf232fd27d8096158b16878bb8b6d5eacb",
  "/js/language/history.js?release=20261206-aeris-task33": "7d714334c041a61f92a6c417dd355a3a1df099343ac109de3a62c852903128e7",
  "/js/language/pdf.js?release=20261206-aeris-task33": "59662916aade5334b395563d903780e757d714c36bc6dd0a48a3bb24fb5a17eb",
  "/js/language/mastery.js?release=20261206-aeris-task33": "6ee7ddcde25662dec88be01379ce2df8f686c5c8c5f4db03482a97b8f4281af8",
  "/js/language/mastery-state.js?release=20261206-aeris-task33": "94dc4e4c9253a9d0fa8aed57ec81b3029926dd8642eec7b3edbbc5808edca478",
  "/js/language/mastery-journal.js?release=20261206-aeris-task33": "fbcecaeff038594727101c64e360bd23a08c013c06297e0775fa7ac625f99a2d",
  "/js/language/quiz.js?release=20261206-aeris-task33": "cd4546dc7e48876bac503c49e259267bde99b79ab0cf5565cb917c1ed031e3b0",
  "/js/language/speech.js?release=20261206-aeris-task33": "a6c7ab6b03d7e8499abef932670e18e013f0e65cb1a4cf6192e67fe50541bf6c",
  "/js/language/speech-rate.js?release=20261206-aeris-task33": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261206-aeris-task33": "f3a5d2e3249ea65b8f1dfc4453b0120a518089fca37b803149e2faa32ff17dcb",
  "/js/language/wrong-book.js?release=20261206-aeris-task33": "b77d79d3755a20b200946dac421afcfa68820ce672721b19bd433d2c7e001497",
  "/js/membership/account.js?release=20261206-aeris-task33": "1de5cf231066ad8f8b34607656357699f1ee30b53f7f81e697dc84547b2d3d8c",
  "/js/membership/plans.js?release=20261206-aeris-task33": "3636e0bb273f9fb0443c97d0cac48d04d96d1252140cd174cf7661b6e2a5337a",
  "/js/membership/recharge.js?release=20261206-aeris-task33": "b2e04cb1a4fdd788f3f5157a5924479389bb93ce4d382c05d525052448508c57",
  "/js/admin/formatters.js?release=20261206-aeris-task33": "a9f836b1649a721af2df7d8d9100e10ebfc3cd5563d8de967db8178eca4f5ca9",
  "/tools.js?release=20261206-aeris-task33": "2d223090621126958a3ddda2af515b837ba6aac4ee07e4e02280edc4c56580b5",
  "/js/tools/catalog.js?release=20261206-aeris-task33": "0bd0445f4cf9f8bee49e84c887d484d6a23287eba47ed0d26829ea133b8f65f7",
  "/js/tools/file.js?release=20261206-aeris-task33": "97291efa5adf8cac15dc2b8c4734f1000f18c94a6a86a9c79b2d40be3cb892c3",
  "/js/tools/image.js?release=20261206-aeris-task33": "bf1fd66dcf972418c01f39ea68d10bf14d576af0b04308625faa7237fe6d297a",
  "/js/tools/random.js?release=20261206-aeris-task33": "5e3ab30d9a0d1bcf84879f8518b40304f960da5a20c7352ebac27a74cb5e1439",
  "/js/tools/runner.js?release=20261206-aeris-task33": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261206-aeris-task33": "00d807346ed025da0618c1da40c1973b613782660d888c6c12286a48ea310fa2",
  "/js/tools/text.js?release=20261206-aeris-task33": "ce6a56f810d8830ccd658ef0df6966de77ef0ae2bf414f79e3ef167b6d79efad",
  "/workflows.js?release=20261206-aeris-task33": "58e929f75507ab76dbcaa941f6341d1ab176949943cbd92936f5cde9f421c905",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261206-aeris-task33": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261206-aeris-task33": "ca11dcaa2668f9eeb970d6b55390c840a55e31bff5037dcd92fb4e0266fb3fec",
  "/js/core/feature-console.js?release=20261206-aeris-task33": "62f0f512c24d017e49467caba1ba0a4f153f64a9d6becf28b2184ced2442a530",
  "/js/core/startup.js?release=20261206-aeris-task33": "3b3fe2af83847cc6eb6357f29e5fa613b27936eca9c68d4630c4fcb99ceceb42",
  "/js/core/home-widget-layout.js?release=20261206-aeris-task33": "a8d6f280fb30cbff8e5ef1f2432d799c2f7318facdbb1f6437e5c780b88df052",
  "/js/core/home-widgets.js?release=20261206-aeris-task33": "5daedd9932b93fc54e942e4b3ef7819ecb998f86ab8feb59e638e43d1f7a1ef3",
  "/js/core/home-widget-data.js?release=20261206-aeris-task33": "091b780ae73f8bae9a66387273974307ba5cfcaecf784d59de9b4dc6f1824f0c",
  "/js/transfer/upload-part.js?release=20261206-aeris-task33": "82fd99b7b2afa44d2d6f768dae44eb0c445e87583789d49ab12322c4b137b7a4",
  "/js/core/lazy-controller.js?release=20261206-aeris-task33": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261206-aeris-task33": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261206-aeris-task33": "c7ef4621ec64a1ab0e0854c223f81866dbd55f0710fe9e681d29745cac6f1c25",
  "/js/finance/format.js?release=20261206-aeris-task33": "1163f76b7c68a810db68914d70c1402def047094c882d0cce1c46ccbeaef79ea",
  "/js/tools/digest-worker.js?release=20261206-aeris-task33": "8e79ce31ee9946dc5384d486210303c6566dacfec6675daa548585748640229c",
  "/js/language/wrong-review.js?release=20261206-aeris-task33": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261206-aeris-task33": "bc3d3a14ba59110d258675b32c00ddbdec2d919f03d75add7c3b965f1721cf3e",
  "/js/finance/money.js?release=20261206-aeris-task33": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261206-aeris-task33": "56e496e50e28b7cbb721fff8bac2326dd8af6fe78b74eac534cf4de372ad19d1",
  "/js/account/policy-page.js?release=20261206-aeris-task33": "7d54511a956995afc6065f27ccac275dfb6657b3040f51d51ea4d8b8334562da",
  "/js/account/policy-version.js?release=20261206-aeris-task33": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261206-aeris-task33": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261206-aeris-task33": "fc152ed9b4954f9224444c4248695833abae85506566189cd4289312eae3745c"
});
const PUBLICATION_HASH = "60885d0154f7d000558623bc63e9728ebd220dbf7e68012c1c8333079a1b5bf7";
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
