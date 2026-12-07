const CACHE = "wyj-shell-20261207-aeris-audit63-es-modules";
const RELEASE = "20261207-aeris-audit63";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261207-aeris-audit63",
  "/product-ui.css?release=20261207-aeris-audit63",
  "/design-system.css?release=20261207-aeris-audit63",
  "/public-experience.css?release=20261207-aeris-audit63",
  "/workspace-experience.css?release=20261207-aeris-audit63",
  "/spatial-experience.css?release=20261207-aeris-audit63",
  "/changelog.js?release=20261207-aeris-audit63",
  "/learning-sync.js?release=20261207-aeris-audit63",
  "/app.js?release=20261207-aeris-audit63",
  "/js/core/api.js?release=20261207-aeris-audit63",
  "/js/core/changelog.js?release=20261207-aeris-audit63",
  "/js/core/capabilities.js?release=20261207-aeris-audit63",
  "/js/core/config.js?release=20261207-aeris-audit63",
  "/js/core/router.js?release=20261207-aeris-audit63",
  "/js/core/session.js?release=20261207-aeris-audit63",
  "/js/core/storage.js?release=20261207-aeris-audit63",
  "/js/core/ui.js?release=20261207-aeris-audit63",
  "/js/core/design-system.js?release=20261207-aeris-audit63",
  "/js/core/public-ui-policy.js?release=20261207-aeris-audit63",
  "/js/core/download.js?release=20261207-aeris-audit63",
  "/js/core/perf.js?release=20261207-aeris-audit63",
  "/js/core/motion.js?release=20261207-aeris-audit63",
  "/js/core/keyed-list.js?release=20261207-aeris-audit63",
  "/js/core/public-experience.js?release=20261207-aeris-audit63",
  "/favicon.ico?release=20261207-aeris-audit63",
  "/assets/brand/favicon-32.png?release=20261207-aeris-audit63",
  "/assets/brand/apple-touch-icon.png?release=20261207-aeris-audit63",
  "/assets/brand/aeris-maskable-512.png?release=20261207-aeris-audit63",
  "/assets/brand/aeris-lockup.png?release=20261207-aeris-audit63",
  "/icon-192.png?release=20261207-aeris-audit63",
  "/icon-512.png?release=20261207-aeris-audit63",
  "/js/finance/app.js?release=20261207-aeris-audit63",
  "/js/finance/candidates.js?release=20261207-aeris-audit63",
  "/js/finance/disclosure.js?release=20261207-aeris-audit63",
  "/js/finance/notification-ledger.js?release=20261207-aeris-audit63",
  "/js/transfer/app.js?release=20261207-aeris-audit63",
  "/js/transfer/updates.js?release=20261207-aeris-audit63",
  "/js/language/achievements.js?release=20261207-aeris-audit63",
  "/js/language/history.js?release=20261207-aeris-audit63",
  "/js/language/pdf.js?release=20261207-aeris-audit63",
  "/js/language/mastery.js?release=20261207-aeris-audit63",
  "/js/language/mastery-state.js?release=20261207-aeris-audit63",
  "/js/language/mastery-journal.js?release=20261207-aeris-audit63",
  "/js/language/quiz.js?release=20261207-aeris-audit63",
  "/js/language/speech.js?release=20261207-aeris-audit63",
  "/js/language/speech-rate.js?release=20261207-aeris-audit63",
  "/js/language/sync-adapter.js?release=20261207-aeris-audit63",
  "/js/language/wrong-book.js?release=20261207-aeris-audit63",
  "/js/membership/account.js?release=20261207-aeris-audit63",
  "/js/membership/plans.js?release=20261207-aeris-audit63",
  "/js/membership/recharge.js?release=20261207-aeris-audit63",
  "/js/admin/formatters.js?release=20261207-aeris-audit63",
  "/tools.js?release=20261207-aeris-audit63",
  "/js/tools/catalog.js?release=20261207-aeris-audit63",
  "/js/tools/file.js?release=20261207-aeris-audit63",
  "/js/tools/image.js?release=20261207-aeris-audit63",
  "/js/tools/random.js?release=20261207-aeris-audit63",
  "/js/tools/runner.js?release=20261207-aeris-audit63",
  "/js/tools/temporary.js?release=20261207-aeris-audit63",
  "/js/tools/text.js?release=20261207-aeris-audit63",
  "/workflows.js?release=20261207-aeris-audit63",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261207-aeris-audit63",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261207-aeris-audit63", "/js/core/feature-console.js?release=20261207-aeris-audit63");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];

CORE_SHELL.push("/js/core/startup.js?release=20261207-aeris-audit63");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261207-aeris-audit63");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261207-aeris-audit63", "/js/core/home-widget-data.js?release=20261207-aeris-audit63");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261207-aeris-audit63");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261207-aeris-audit63", "/js/core/parked-rows.js?release=20261207-aeris-audit63", "/js/core/dashboard.js?release=20261207-aeris-audit63", "/js/finance/format.js?release=20261207-aeris-audit63", "/js/tools/digest-worker.js?release=20261207-aeris-audit63");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261207-aeris-audit63",
  "/js/language/wrong-review-sync.js?release=20261207-aeris-audit63",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261207-aeris-audit63"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261207-aeris-audit63", "/js/account/policy-page.js?release=20261207-aeris-audit63", "/js/account/policy-version.js?release=20261207-aeris-audit63", "/js/account/password-policy.js?release=20261207-aeris-audit63", "/js/account/password-fields.js?release=20261207-aeris-audit63"];

const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind the current S0 shell plus Task27 additions.
const TASK26_INTEGRITY = Object.freeze({
  "/": "452b9271512604c736c40531326961d432a2117a1c7eea93958b188fd25cbba5",
  "/index.html": "452b9271512604c736c40531326961d432a2117a1c7eea93958b188fd25cbba5",
  "/styles.css?release=20261207-aeris-audit63": "2ff3d395eb27b4f61c1265008e234cea214d9747da637a42454ba7114d9f4910",
  "/product-ui.css?release=20261207-aeris-audit63": "3b33cb722ff38e457176173c814263229ec6b9df34da0be4c1f7d633680a1814",
  "/design-system.css?release=20261207-aeris-audit63": "1cdb62d8d4601c591713d04ebe9912fbbe0f4a1a975201f505dee007538b6142",
  "/public-experience.css?release=20261207-aeris-audit63": "77e006b87f0895419687964c8123f8659fdeee98daabf05f13a72ed01d83e06d",
  "/workspace-experience.css?release=20261207-aeris-audit63": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261207-aeris-audit63": "55f3b0e6e0aba29980411af0102f3f2ea309e0dfc97ee7a4ed8083746338c4a4",
  "/changelog.js?release=20261207-aeris-audit63": "79044a30bbe33b5249e55adb3b966c7111a5570a604c89f17223ae531090b4b6",
  "/learning-sync.js?release=20261207-aeris-audit63": "74ced24b8dab7c8ad16dc6b4b68ff81a89e968d18a607bbba6b066a8bee7727d",
  "/app.js?release=20261207-aeris-audit63": "33752bac34935d4f9ecf62a00e372a2b16b08e569de93738465d188b6b3dee23",
  "/js/core/api.js?release=20261207-aeris-audit63": "00f522f257068eb595f38aead8c9097eb136a51633ce32a72d343dcedb946ece",
  "/js/core/changelog.js?release=20261207-aeris-audit63": "bce1ab715673dce1c3f712880377a281fabaf891c9dadcf719af4cb2b8b0e57b",
  "/js/core/capabilities.js?release=20261207-aeris-audit63": "01a07b545f76a18aa05b1c98589b093f0c4a30597d4acd5a7efc5c9ec1ef2b56",
  "/js/core/config.js?release=20261207-aeris-audit63": "77174a492621e4c671314debac87e7509c044c59ee2b1dc1a9036e07d0b37a02",
  "/js/core/router.js?release=20261207-aeris-audit63": "40389e4002b4011fec70ce34a2e514505c4329cc3167f167077647c44b1f1300",
  "/js/core/session.js?release=20261207-aeris-audit63": "83f54293aa1381ee7cf8038438c364515daded831f9a8ce878990768160edbc2",
  "/js/core/storage.js?release=20261207-aeris-audit63": "17cc2ed3a6a0869bd974c4be9808078fdb68586ad26d48f6bbe59bd7785393ab",
  "/js/core/ui.js?release=20261207-aeris-audit63": "52b334d2c42236716d6ece56e94460af6023953f37c35b50545abce38ada35ae",
  "/js/core/design-system.js?release=20261207-aeris-audit63": "8042b3dfcfb1495034734b20885eb0dd0343ebb92284c5eb068f7e60fdd9d25e",
  "/js/core/public-ui-policy.js?release=20261207-aeris-audit63": "0ba84e2ad06a282b2805d8eb5886c6fb2779439adb95a2a4d79ea4027898f823",
  "/js/core/download.js?release=20261207-aeris-audit63": "74f6e124985edae142f0d636f07e25711e74ad2bd738a449ec5f20f82882c0fe",
  "/js/core/perf.js?release=20261207-aeris-audit63": "add801f4828b3de5510cab3aa278b388ebbfe63ab940afeeb7de0954b4d58779",
  "/js/core/motion.js?release=20261207-aeris-audit63": "177ab5356475693f918fcad7427247a07ab0d5929d896f90f9ab93df92dbec1b",
  "/js/core/keyed-list.js?release=20261207-aeris-audit63": "cb52c9dbf8a3b1a6cab9bfb6abe0c091a315ca0f77a90f3b006baf5c2e6b8012",
  "/js/core/public-experience.js?release=20261207-aeris-audit63": "ce08715f8ba2cca4fae46556d999ba2e430c4023392ae9b37187910ca9dbc2b5",
  "/js/finance/app.js?release=20261207-aeris-audit63": "44c7350279c4519def497105165bb852411d02dbe6314c99ae2fad76e746393c",
  "/js/finance/candidates.js?release=20261207-aeris-audit63": "151ef4c37de7f076129090d116f55610fb2f85e61fce7ad01194227e1b07e8ad",
  "/js/finance/disclosure.js?release=20261207-aeris-audit63": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261207-aeris-audit63": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261207-aeris-audit63": "b627b963553302f93706a6afc684d1f95cd7c85008542ebda29ea74a70c479e7",
  "/js/transfer/updates.js?release=20261207-aeris-audit63": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261207-aeris-audit63": "40609514c748bf894187c1e39d1daa6fdc798d8da424b2d24f445d85897a83b8",
  "/js/language/history.js?release=20261207-aeris-audit63": "46de2e834038a1a63877978988e6f60ae277cf782fe8a809062b2b073468151a",
  "/js/language/pdf.js?release=20261207-aeris-audit63": "59662916aade5334b395563d903780e757d714c36bc6dd0a48a3bb24fb5a17eb",
  "/js/language/mastery.js?release=20261207-aeris-audit63": "a19f9d0eab3779ede7b6e733642029dde8f2e878afe719d885a004f94b87a8ca",
  "/js/language/mastery-state.js?release=20261207-aeris-audit63": "94dc4e4c9253a9d0fa8aed57ec81b3029926dd8642eec7b3edbbc5808edca478",
  "/js/language/mastery-journal.js?release=20261207-aeris-audit63": "0dca9c692166d2f0a525cb34ca61ba1ee7a0b1f93e986c5620ee615f8562b551",
  "/js/language/quiz.js?release=20261207-aeris-audit63": "cd4546dc7e48876bac503c49e259267bde99b79ab0cf5565cb917c1ed031e3b0",
  "/js/language/speech.js?release=20261207-aeris-audit63": "a6c7ab6b03d7e8499abef932670e18e013f0e65cb1a4cf6192e67fe50541bf6c",
  "/js/language/speech-rate.js?release=20261207-aeris-audit63": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261207-aeris-audit63": "9a6619daa061acd2acd16b4247cdff3f8e229d7d98346d2a4cc3b12989c236de",
  "/js/language/wrong-book.js?release=20261207-aeris-audit63": "01552a5cce7ec58b6832aae296a8700a5fb230c1bd997aeb11a824630b1453dc",
  "/js/membership/account.js?release=20261207-aeris-audit63": "1de5cf231066ad8f8b34607656357699f1ee30b53f7f81e697dc84547b2d3d8c",
  "/js/membership/plans.js?release=20261207-aeris-audit63": "3636e0bb273f9fb0443c97d0cac48d04d96d1252140cd174cf7661b6e2a5337a",
  "/js/membership/recharge.js?release=20261207-aeris-audit63": "b2e04cb1a4fdd788f3f5157a5924479389bb93ce4d382c05d525052448508c57",
  "/js/admin/formatters.js?release=20261207-aeris-audit63": "a9f836b1649a721af2df7d8d9100e10ebfc3cd5563d8de967db8178eca4f5ca9",
  "/tools.js?release=20261207-aeris-audit63": "1231f92098ee02fbfedf8d9e6d9af82e0def87869353534de2605615c66ce423",
  "/js/tools/catalog.js?release=20261207-aeris-audit63": "0bd0445f4cf9f8bee49e84c887d484d6a23287eba47ed0d26829ea133b8f65f7",
  "/js/tools/file.js?release=20261207-aeris-audit63": "0487df6288e9f5ce88511073a221ad60965cb88811fcf79e906902de79628e28",
  "/js/tools/image.js?release=20261207-aeris-audit63": "1acef1e777055f6f6b2710a9174b058b0c9f54f8fd1b25589b629275e14c7878",
  "/js/tools/random.js?release=20261207-aeris-audit63": "5e3ab30d9a0d1bcf84879f8518b40304f960da5a20c7352ebac27a74cb5e1439",
  "/js/tools/runner.js?release=20261207-aeris-audit63": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261207-aeris-audit63": "00d807346ed025da0618c1da40c1973b613782660d888c6c12286a48ea310fa2",
  "/js/tools/text.js?release=20261207-aeris-audit63": "81120b3a1d9f1f28355566a9e5102119518cf7c6ce361f6211188d0b61e2d193",
  "/workflows.js?release=20261207-aeris-audit63": "58e929f75507ab76dbcaa941f6341d1ab176949943cbd92936f5cde9f421c905",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261207-aeris-audit63": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261207-aeris-audit63": "3ecd96c06c2bbb382f5ede213ce5e77c49e57cfa1c3765eeecd166ab5ff4e9e1",
  "/js/core/feature-console.js?release=20261207-aeris-audit63": "654e61996533b59ce8333325aaa8850120319f90012c844dd25089d52a388e12",
  "/js/core/startup.js?release=20261207-aeris-audit63": "3b3fe2af83847cc6eb6357f29e5fa613b27936eca9c68d4630c4fcb99ceceb42",
  "/js/core/home-widget-layout.js?release=20261207-aeris-audit63": "a8d6f280fb30cbff8e5ef1f2432d799c2f7318facdbb1f6437e5c780b88df052",
  "/js/core/home-widgets.js?release=20261207-aeris-audit63": "4b4cc1535acd6f97e0d9260db3723b9af6344a2d57fd0794cf10794739fbdc6b",
  "/js/core/home-widget-data.js?release=20261207-aeris-audit63": "091b780ae73f8bae9a66387273974307ba5cfcaecf784d59de9b4dc6f1824f0c",
  "/js/transfer/upload-part.js?release=20261207-aeris-audit63": "82fd99b7b2afa44d2d6f768dae44eb0c445e87583789d49ab12322c4b137b7a4",
  "/js/core/lazy-controller.js?release=20261207-aeris-audit63": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261207-aeris-audit63": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261207-aeris-audit63": "ad49e54244bdb5ebe5f0de1b24963901c98ed9b4e497c7e07881da302d10a7e0",
  "/js/finance/format.js?release=20261207-aeris-audit63": "ae858bf1e80c67d0bc1186d10d02e00afa1858cdebcfb2cbd49fc4cd19b8f872",
  "/js/tools/digest-worker.js?release=20261207-aeris-audit63": "68375f7ff375e61888d1937ba2c73bcc4c7b26823e67e4e445789304d78b82b2",
  "/js/language/wrong-review.js?release=20261207-aeris-audit63": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261207-aeris-audit63": "7837e4c177b6e6094881acb7e5e268c2d93f578576b16e2df086cafb999a5999",
  "/js/finance/money.js?release=20261207-aeris-audit63": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261207-aeris-audit63": "13f2b5f53a9ff236c7388eda168f285f0822f4a68e109fc119d68621d9c1fb16",
  "/js/account/policy-page.js?release=20261207-aeris-audit63": "7d54511a956995afc6065f27ccac275dfb6657b3040f51d51ea4d8b8334562da",
  "/js/account/policy-version.js?release=20261207-aeris-audit63": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261207-aeris-audit63": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261207-aeris-audit63": "61eb3a4c158e04dc69daed2d6abd5bc3dc753c8e4772b3360e6ee187f5ebb37b"
});
const PUBLICATION_HASH = "f99d1f7603e2380a72490ea7543a52612a86b566bba26d181d501d9929633852";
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
