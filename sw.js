const CACHE = "wyj-shell-20261206-aeris-v63ui-es-modules";
const RELEASE = "20261206-aeris-v63ui";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261206-aeris-v63ui",
  "/product-ui.css?release=20261206-aeris-v63ui",
  "/design-system.css?release=20261206-aeris-v63ui",
  "/public-experience.css?release=20261206-aeris-v63ui",
  "/workspace-experience.css?release=20261206-aeris-v63ui",
  "/spatial-experience.css?release=20261206-aeris-v63ui",
  "/changelog.js?release=20261206-aeris-v63ui",
  "/learning-sync.js?release=20261206-aeris-v63ui",
  "/app.js?release=20261206-aeris-v63ui",
  "/js/core/api.js?release=20261206-aeris-v63ui",
  "/js/core/changelog.js?release=20261206-aeris-v63ui",
  "/js/core/capabilities.js?release=20261206-aeris-v63ui",
  "/js/core/config.js?release=20261206-aeris-v63ui",
  "/js/core/router.js?release=20261206-aeris-v63ui",
  "/js/core/session.js?release=20261206-aeris-v63ui",
  "/js/core/storage.js?release=20261206-aeris-v63ui",
  "/js/core/ui.js?release=20261206-aeris-v63ui",
  "/js/core/design-system.js?release=20261206-aeris-v63ui",
  "/js/core/public-ui-policy.js?release=20261206-aeris-v63ui",
  "/js/core/download.js?release=20261206-aeris-v63ui",
  "/js/core/perf.js?release=20261206-aeris-v63ui",
  "/js/core/motion.js?release=20261206-aeris-v63ui",
  "/js/core/keyed-list.js?release=20261206-aeris-v63ui",
  "/js/core/public-experience.js?release=20261206-aeris-v63ui",
  "/favicon.ico?release=20261206-aeris-v63ui",
  "/assets/brand/favicon-32.png?release=20261206-aeris-v63ui",
  "/assets/brand/apple-touch-icon.png?release=20261206-aeris-v63ui",
  "/assets/brand/aeris-maskable-512.png?release=20261206-aeris-v63ui",
  "/assets/brand/aeris-lockup.png?release=20261206-aeris-v63ui",
  "/icon-192.png?release=20261206-aeris-v63ui",
  "/icon-512.png?release=20261206-aeris-v63ui",
  "/js/finance/app.js?release=20261206-aeris-v63ui",
  "/js/finance/candidates.js?release=20261206-aeris-v63ui",
  "/js/finance/disclosure.js?release=20261206-aeris-v63ui",
  "/js/finance/notification-ledger.js?release=20261206-aeris-v63ui",
  "/js/transfer/app.js?release=20261206-aeris-v63ui",
  "/js/transfer/updates.js?release=20261206-aeris-v63ui",
  "/js/language/achievements.js?release=20261206-aeris-v63ui",
  "/js/language/history.js?release=20261206-aeris-v63ui",
  "/js/language/pdf.js?release=20261206-aeris-v63ui",
  "/js/language/mastery.js?release=20261206-aeris-v63ui",
  "/js/language/mastery-state.js?release=20261206-aeris-v63ui",
  "/js/language/mastery-journal.js?release=20261206-aeris-v63ui",
  "/js/language/quiz.js?release=20261206-aeris-v63ui",
  "/js/language/speech.js?release=20261206-aeris-v63ui",
  "/js/language/speech-rate.js?release=20261206-aeris-v63ui",
  "/js/language/sync-adapter.js?release=20261206-aeris-v63ui",
  "/js/language/wrong-book.js?release=20261206-aeris-v63ui",
  "/js/membership/account.js?release=20261206-aeris-v63ui",
  "/js/membership/plans.js?release=20261206-aeris-v63ui",
  "/js/membership/recharge.js?release=20261206-aeris-v63ui",
  "/js/admin/formatters.js?release=20261206-aeris-v63ui",
  "/tools.js?release=20261206-aeris-v63ui",
  "/js/tools/catalog.js?release=20261206-aeris-v63ui",
  "/js/tools/file.js?release=20261206-aeris-v63ui",
  "/js/tools/image.js?release=20261206-aeris-v63ui",
  "/js/tools/random.js?release=20261206-aeris-v63ui",
  "/js/tools/runner.js?release=20261206-aeris-v63ui",
  "/js/tools/temporary.js?release=20261206-aeris-v63ui",
  "/js/tools/text.js?release=20261206-aeris-v63ui",
  "/workflows.js?release=20261206-aeris-v63ui",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261206-aeris-v63ui",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261206-aeris-v63ui", "/js/core/feature-console.js?release=20261206-aeris-v63ui");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];
CORE_SHELL.push("/js/core/startup.js?release=20261206-aeris-v63ui");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261206-aeris-v63ui");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261206-aeris-v63ui", "/js/core/home-widget-data.js?release=20261206-aeris-v63ui");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261206-aeris-v63ui");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261206-aeris-v63ui", "/js/core/parked-rows.js?release=20261206-aeris-v63ui", "/js/core/dashboard.js?release=20261206-aeris-v63ui", "/js/finance/format.js?release=20261206-aeris-v63ui", "/js/tools/digest-worker.js?release=20261206-aeris-v63ui");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261206-aeris-v63ui",
  "/js/language/wrong-review-sync.js?release=20261206-aeris-v63ui",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261206-aeris-v63ui"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261206-aeris-v63ui", "/js/account/policy-page.js?release=20261206-aeris-v63ui", "/js/account/policy-version.js?release=20261206-aeris-v63ui", "/js/account/password-policy.js?release=20261206-aeris-v63ui", "/js/account/password-fields.js?release=20261206-aeris-v63ui"];

const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind the current S0 shell plus Task27 additions.
const TASK26_INTEGRITY = Object.freeze({
  "/": "ec9056ee43caa18e75997d496225ce53d4f10c47e750a19d37d5a90c87c0748f",
  "/index.html": "ec9056ee43caa18e75997d496225ce53d4f10c47e750a19d37d5a90c87c0748f",
  "/styles.css?release=20261206-aeris-v63ui": "2ff3d395eb27b4f61c1265008e234cea214d9747da637a42454ba7114d9f4910",
  "/product-ui.css?release=20261206-aeris-v63ui": "bb0e2293c3efd9cae84dd2386a2ddd39fd156051110d9f9c1725f0f5df6dc34c",
  "/design-system.css?release=20261206-aeris-v63ui": "1cdb62d8d4601c591713d04ebe9912fbbe0f4a1a975201f505dee007538b6142",
  "/public-experience.css?release=20261206-aeris-v63ui": "fad78aa4759e13c19050dcd88f98c4126e3b36c3e0d26e5181da8ec6bcf6fead",
  "/workspace-experience.css?release=20261206-aeris-v63ui": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261206-aeris-v63ui": "3f2842311905f202fca24ca9e76842cd1f3647f7ec3c056fd20d1c30c7c054d4",
  "/changelog.js?release=20261206-aeris-v63ui": "2bb6c6b61985285e818aebc72fb6f15f54611d2a5fa49ca92aea417164af9082",
  "/learning-sync.js?release=20261206-aeris-v63ui": "74ced24b8dab7c8ad16dc6b4b68ff81a89e968d18a607bbba6b066a8bee7727d",
  "/app.js?release=20261206-aeris-v63ui": "b1c3ec953a2f7a2886cae9ed69385b8af0b570c9b8310e2386c86c70514e3d07",
  "/js/core/api.js?release=20261206-aeris-v63ui": "05e15ffd4de1deef130fff8ef6fc466a730417cd823d5a292aea6ae08b65eb01",
  "/js/core/changelog.js?release=20261206-aeris-v63ui": "5ea24a720e21f3ad05c49779825283cb44933f96c61af7a8faa439854cf93ebb",
  "/js/core/capabilities.js?release=20261206-aeris-v63ui": "01a07b545f76a18aa05b1c98589b093f0c4a30597d4acd5a7efc5c9ec1ef2b56",
  "/js/core/config.js?release=20261206-aeris-v63ui": "9f45a4c681c7882ff816c3b743ff47cfee231e091eb8a6f73ad5c37f53fee448",
  "/js/core/router.js?release=20261206-aeris-v63ui": "40389e4002b4011fec70ce34a2e514505c4329cc3167f167077647c44b1f1300",
  "/js/core/session.js?release=20261206-aeris-v63ui": "64a6e964385b5bfec4837e6c6c32ac25f8ceec6cfd0f8f4644cdabd014e2f93e",
  "/js/core/storage.js?release=20261206-aeris-v63ui": "6dc0175f5f17ad2dc4ff7cb73065b8840062b51f80ffaf32151df059e5cb1200",
  "/js/core/ui.js?release=20261206-aeris-v63ui": "33a58e70e146ee6dcd7aaee40d7215ac192228e4fff3fdbea61d8cda3d89d21b",
  "/js/core/design-system.js?release=20261206-aeris-v63ui": "0c9ea4a5c218ed40fb19fc5fc717c4bc3885c12df6f5ed9cba4c9e433b9dbd5a",
  "/js/core/public-ui-policy.js?release=20261206-aeris-v63ui": "0ba84e2ad06a282b2805d8eb5886c6fb2779439adb95a2a4d79ea4027898f823",
  "/js/core/download.js?release=20261206-aeris-v63ui": "74f6e124985edae142f0d636f07e25711e74ad2bd738a449ec5f20f82882c0fe",
  "/js/core/perf.js?release=20261206-aeris-v63ui": "add801f4828b3de5510cab3aa278b388ebbfe63ab940afeeb7de0954b4d58779",
  "/js/core/motion.js?release=20261206-aeris-v63ui": "b6764808099dd0c76ad6763f95e613dc0bf4935b9d6aa76769263bb5881e76d6",
  "/js/core/keyed-list.js?release=20261206-aeris-v63ui": "b12a4ba1dbaa515cef0fbb08d21579c037c45d7361cf30f7599bbf4642d0da56",
  "/js/core/public-experience.js?release=20261206-aeris-v63ui": "a6b5abaf62aa2d149515348a43d3b5f89a7ad94b1fa0d5b3e755fdfcd001177c",
  "/js/finance/app.js?release=20261206-aeris-v63ui": "aa3c968ed17db13ec08741b6fa557a378d8dff6f38d60a60621988d1f4db8282",
  "/js/finance/candidates.js?release=20261206-aeris-v63ui": "df778adb73cb6973ceeb48ee857cf1a5d6331e95745736a329bafbc98bdb2a12",
  "/js/finance/disclosure.js?release=20261206-aeris-v63ui": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261206-aeris-v63ui": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261206-aeris-v63ui": "3e2087782011ed315a4e93d9daa6ba96bd267e66f6a342b216a2e410449c54b4",
  "/js/transfer/updates.js?release=20261206-aeris-v63ui": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261206-aeris-v63ui": "2a75014b0af9cbe9a02ad11a8a395e763f365c9a6005acc3aac2159349000c6d",
  "/js/language/history.js?release=20261206-aeris-v63ui": "0eb1f877c22f54d58857c1dc2829a6d16ef4f11f3db433c21318ae11e00b8c9a",
  "/js/language/pdf.js?release=20261206-aeris-v63ui": "59662916aade5334b395563d903780e757d714c36bc6dd0a48a3bb24fb5a17eb",
  "/js/language/mastery.js?release=20261206-aeris-v63ui": "a9b47ca59fc8f60db0afb729e57e7080c35f10059ece24915c6eec6283c539bb",
  "/js/language/mastery-state.js?release=20261206-aeris-v63ui": "94dc4e4c9253a9d0fa8aed57ec81b3029926dd8642eec7b3edbbc5808edca478",
  "/js/language/mastery-journal.js?release=20261206-aeris-v63ui": "7d6f130614c1d10f668202188bb46154264453d80d895d3f32ddf748f9b47031",
  "/js/language/quiz.js?release=20261206-aeris-v63ui": "cd4546dc7e48876bac503c49e259267bde99b79ab0cf5565cb917c1ed031e3b0",
  "/js/language/speech.js?release=20261206-aeris-v63ui": "a6c7ab6b03d7e8499abef932670e18e013f0e65cb1a4cf6192e67fe50541bf6c",
  "/js/language/speech-rate.js?release=20261206-aeris-v63ui": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261206-aeris-v63ui": "1e1b3546c4aca61a29c515f006656cbce1cdc2fd71a3aff9bb39bc5124effa53",
  "/js/language/wrong-book.js?release=20261206-aeris-v63ui": "dce0e18ab1669a7c43cc622b52a8a64cc9fdf4a1688dfc1c77a8fdc154909fc5",
  "/js/membership/account.js?release=20261206-aeris-v63ui": "1de5cf231066ad8f8b34607656357699f1ee30b53f7f81e697dc84547b2d3d8c",
  "/js/membership/plans.js?release=20261206-aeris-v63ui": "3636e0bb273f9fb0443c97d0cac48d04d96d1252140cd174cf7661b6e2a5337a",
  "/js/membership/recharge.js?release=20261206-aeris-v63ui": "b2e04cb1a4fdd788f3f5157a5924479389bb93ce4d382c05d525052448508c57",
  "/js/admin/formatters.js?release=20261206-aeris-v63ui": "a9f836b1649a721af2df7d8d9100e10ebfc3cd5563d8de967db8178eca4f5ca9",
  "/tools.js?release=20261206-aeris-v63ui": "0f46a43098ba56c85e260ca054a0fb90b00d8612b482e524ea8f0dc8a521c0b6",
  "/js/tools/catalog.js?release=20261206-aeris-v63ui": "0bd0445f4cf9f8bee49e84c887d484d6a23287eba47ed0d26829ea133b8f65f7",
  "/js/tools/file.js?release=20261206-aeris-v63ui": "4a3256613263317deebb72a9a6666da7df88021d9f41a264fc94b8e1c083f434",
  "/js/tools/image.js?release=20261206-aeris-v63ui": "50edd96ed647a0b69e92890b8401c28810fbdfd3ed0ea980a2422dcf30d605d5",
  "/js/tools/random.js?release=20261206-aeris-v63ui": "5e3ab30d9a0d1bcf84879f8518b40304f960da5a20c7352ebac27a74cb5e1439",
  "/js/tools/runner.js?release=20261206-aeris-v63ui": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261206-aeris-v63ui": "00d807346ed025da0618c1da40c1973b613782660d888c6c12286a48ea310fa2",
  "/js/tools/text.js?release=20261206-aeris-v63ui": "db94cb33b0946542079189554342f961251faaed365e61103852cf2730b5ac0a",
  "/workflows.js?release=20261206-aeris-v63ui": "b6bd02428fdb23fd7f91beb3e05bf13806eb5a596c9f1c63364790798018e3dd",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261206-aeris-v63ui": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261206-aeris-v63ui": "d5614aee59cf1512290bf8b8d744394f869768f9f30f30dc4ae3b2217625e0d2",
  "/js/core/feature-console.js?release=20261206-aeris-v63ui": "61e29d2129626d585db190007373456e9b35efd4b023eb06cde7523ca65d8176",
  "/js/core/startup.js?release=20261206-aeris-v63ui": "3b3fe2af83847cc6eb6357f29e5fa613b27936eca9c68d4630c4fcb99ceceb42",
  "/js/core/home-widget-layout.js?release=20261206-aeris-v63ui": "a8d6f280fb30cbff8e5ef1f2432d799c2f7318facdbb1f6437e5c780b88df052",
  "/js/core/home-widgets.js?release=20261206-aeris-v63ui": "8d0d618fa2bb8981e578e4b6cb8a24cdff0ef4f39e3490f8a6b76d860a3eede5",
  "/js/core/home-widget-data.js?release=20261206-aeris-v63ui": "091b780ae73f8bae9a66387273974307ba5cfcaecf784d59de9b4dc6f1824f0c",
  "/js/transfer/upload-part.js?release=20261206-aeris-v63ui": "82fd99b7b2afa44d2d6f768dae44eb0c445e87583789d49ab12322c4b137b7a4",
  "/js/core/lazy-controller.js?release=20261206-aeris-v63ui": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261206-aeris-v63ui": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261206-aeris-v63ui": "706affb920585f678e9bdeda856e5d5d4cabfc8964d974304b892f1a26ebc7c4",
  "/js/finance/format.js?release=20261206-aeris-v63ui": "69c0c122c5652ac57e24fd452f341b1bc37471d11fc45b38d71eec6323765066",
  "/js/tools/digest-worker.js?release=20261206-aeris-v63ui": "9cc7309303856776140582839cf6e01671b0d61b200d33f73d1f2eecb6d138cf",
  "/js/language/wrong-review.js?release=20261206-aeris-v63ui": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261206-aeris-v63ui": "ee7c1173b91e64ba1097162b83f7a726b8ac6f09d107b90e0785531a8c9565ad",
  "/js/finance/money.js?release=20261206-aeris-v63ui": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261206-aeris-v63ui": "c4f92f4d8f65787026e678ad1d5964e4e6de6fc94b8dd54e6581e3cab6b0d4a6",
  "/js/account/policy-page.js?release=20261206-aeris-v63ui": "7d54511a956995afc6065f27ccac275dfb6657b3040f51d51ea4d8b8334562da",
  "/js/account/policy-version.js?release=20261206-aeris-v63ui": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261206-aeris-v63ui": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261206-aeris-v63ui": "ef1cf61fcbf1ca8efdaee275de151c686c705737514334817fb2b55a157e336f"
});
const PUBLICATION_HASH = "e98cbcee29ded6fc9286627d61acc5ee7afb4e48440015a8f23184198d76c755";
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
