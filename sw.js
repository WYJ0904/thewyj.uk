const CACHE = "wyj-shell-20261206-aeris-p0login-es-modules";
const RELEASE = "20261206-aeris-p0login";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261206-aeris-p0login",
  "/product-ui.css?release=20261206-aeris-p0login",
  "/design-system.css?release=20261206-aeris-p0login",
  "/public-experience.css?release=20261206-aeris-p0login",
  "/workspace-experience.css?release=20261206-aeris-p0login",
  "/spatial-experience.css?release=20261206-aeris-p0login",
  "/changelog.js?release=20261206-aeris-p0login",
  "/learning-sync.js?release=20261206-aeris-p0login",
  "/app.js?release=20261206-aeris-p0login",
  "/js/core/api.js?release=20261206-aeris-p0login",
  "/js/core/changelog.js?release=20261206-aeris-p0login",
  "/js/core/capabilities.js?release=20261206-aeris-p0login",
  "/js/core/config.js?release=20261206-aeris-p0login",
  "/js/core/router.js?release=20261206-aeris-p0login",
  "/js/core/session.js?release=20261206-aeris-p0login",
  "/js/core/storage.js?release=20261206-aeris-p0login",
  "/js/core/ui.js?release=20261206-aeris-p0login",
  "/js/core/design-system.js?release=20261206-aeris-p0login",
  "/js/core/public-ui-policy.js?release=20261206-aeris-p0login",
  "/js/core/download.js?release=20261206-aeris-p0login",
  "/js/core/perf.js?release=20261206-aeris-p0login",
  "/js/core/motion.js?release=20261206-aeris-p0login",
  "/js/core/keyed-list.js?release=20261206-aeris-p0login",
  "/js/core/public-experience.js?release=20261206-aeris-p0login",
  "/favicon.ico?release=20261206-aeris-p0login",
  "/assets/brand/favicon-32.png?release=20261206-aeris-p0login",
  "/assets/brand/apple-touch-icon.png?release=20261206-aeris-p0login",
  "/assets/brand/aeris-maskable-512.png?release=20261206-aeris-p0login",
  "/assets/brand/aeris-lockup.png?release=20261206-aeris-p0login",
  "/icon-192.png?release=20261206-aeris-p0login",
  "/icon-512.png?release=20261206-aeris-p0login",
  "/js/finance/app.js?release=20261206-aeris-p0login",
  "/js/finance/candidates.js?release=20261206-aeris-p0login",
  "/js/finance/disclosure.js?release=20261206-aeris-p0login",
  "/js/finance/notification-ledger.js?release=20261206-aeris-p0login",
  "/js/transfer/app.js?release=20261206-aeris-p0login",
  "/js/transfer/updates.js?release=20261206-aeris-p0login",
  "/js/language/achievements.js?release=20261206-aeris-p0login",
  "/js/language/history.js?release=20261206-aeris-p0login",
  "/js/language/pdf.js?release=20261206-aeris-p0login",
  "/js/language/mastery.js?release=20261206-aeris-p0login",
  "/js/language/mastery-state.js?release=20261206-aeris-p0login",
  "/js/language/mastery-journal.js?release=20261206-aeris-p0login",
  "/js/language/quiz.js?release=20261206-aeris-p0login",
  "/js/language/speech.js?release=20261206-aeris-p0login",
  "/js/language/speech-rate.js?release=20261206-aeris-p0login",
  "/js/language/sync-adapter.js?release=20261206-aeris-p0login",
  "/js/language/wrong-book.js?release=20261206-aeris-p0login",
  "/js/membership/account.js?release=20261206-aeris-p0login",
  "/js/membership/plans.js?release=20261206-aeris-p0login",
  "/js/membership/recharge.js?release=20261206-aeris-p0login",
  "/js/admin/formatters.js?release=20261206-aeris-p0login",
  "/tools.js?release=20261206-aeris-p0login",
  "/js/tools/catalog.js?release=20261206-aeris-p0login",
  "/js/tools/file.js?release=20261206-aeris-p0login",
  "/js/tools/image.js?release=20261206-aeris-p0login",
  "/js/tools/random.js?release=20261206-aeris-p0login",
  "/js/tools/runner.js?release=20261206-aeris-p0login",
  "/js/tools/temporary.js?release=20261206-aeris-p0login",
  "/js/tools/text.js?release=20261206-aeris-p0login",
  "/workflows.js?release=20261206-aeris-p0login",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261206-aeris-p0login",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261206-aeris-p0login", "/js/core/feature-console.js?release=20261206-aeris-p0login");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];
CORE_SHELL.push("/js/core/startup.js?release=20261206-aeris-p0login");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261206-aeris-p0login");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261206-aeris-p0login", "/js/core/home-widget-data.js?release=20261206-aeris-p0login");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261206-aeris-p0login");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261206-aeris-p0login", "/js/core/parked-rows.js?release=20261206-aeris-p0login", "/js/core/dashboard.js?release=20261206-aeris-p0login", "/js/finance/format.js?release=20261206-aeris-p0login", "/js/tools/digest-worker.js?release=20261206-aeris-p0login");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261206-aeris-p0login",
  "/js/language/wrong-review-sync.js?release=20261206-aeris-p0login",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261206-aeris-p0login"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261206-aeris-p0login", "/js/account/policy-page.js?release=20261206-aeris-p0login", "/js/account/policy-version.js?release=20261206-aeris-p0login", "/js/account/password-policy.js?release=20261206-aeris-p0login", "/js/account/password-fields.js?release=20261206-aeris-p0login"];

const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind the current S0 shell plus Task27 additions.
const TASK26_INTEGRITY = Object.freeze({
  "/": "a567773524a66d75e4f946ec2a96e267fe85dbc2deb77bf38e096f01ede4b8ef",
  "/index.html": "a567773524a66d75e4f946ec2a96e267fe85dbc2deb77bf38e096f01ede4b8ef",
  "/styles.css?release=20261206-aeris-p0login": "2ff3d395eb27b4f61c1265008e234cea214d9747da637a42454ba7114d9f4910",
  "/product-ui.css?release=20261206-aeris-p0login": "bb0e2293c3efd9cae84dd2386a2ddd39fd156051110d9f9c1725f0f5df6dc34c",
  "/design-system.css?release=20261206-aeris-p0login": "1cdb62d8d4601c591713d04ebe9912fbbe0f4a1a975201f505dee007538b6142",
  "/public-experience.css?release=20261206-aeris-p0login": "fad78aa4759e13c19050dcd88f98c4126e3b36c3e0d26e5181da8ec6bcf6fead",
  "/workspace-experience.css?release=20261206-aeris-p0login": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261206-aeris-p0login": "819b4ea8011471d2e4a2d71031a762bcb78de2bf7b968c06e477759a74bf444a",
  "/changelog.js?release=20261206-aeris-p0login": "07e897989527b5254cd14bf080ee21fc5a9e9c4d2c69053ad7fc93ef68b4b51b",
  "/learning-sync.js?release=20261206-aeris-p0login": "74ced24b8dab7c8ad16dc6b4b68ff81a89e968d18a607bbba6b066a8bee7727d",
  "/app.js?release=20261206-aeris-p0login": "645ca61089284fc37ecab41786fb0e963ed38bb6da0265176d322a10cf121fa7",
  "/js/core/api.js?release=20261206-aeris-p0login": "5750dbb6a8259615e68608ee6717c155b1d3319346e0c62c81092ed2f3016714",
  "/js/core/changelog.js?release=20261206-aeris-p0login": "14c18abb57553500d6321a7b1b14bf03673422c711fe233461d32e85bea0d525",
  "/js/core/capabilities.js?release=20261206-aeris-p0login": "01a07b545f76a18aa05b1c98589b093f0c4a30597d4acd5a7efc5c9ec1ef2b56",
  "/js/core/config.js?release=20261206-aeris-p0login": "aed300ef00dc916d0f0aaf4c6ec5f2b2ea27e9236fea731a8d83e9820c7a0da8",
  "/js/core/router.js?release=20261206-aeris-p0login": "40389e4002b4011fec70ce34a2e514505c4329cc3167f167077647c44b1f1300",
  "/js/core/session.js?release=20261206-aeris-p0login": "67350fa55188713598cde9a18684921e11d4f673f35304464aea3a61958db92a",
  "/js/core/storage.js?release=20261206-aeris-p0login": "6dc0175f5f17ad2dc4ff7cb73065b8840062b51f80ffaf32151df059e5cb1200",
  "/js/core/ui.js?release=20261206-aeris-p0login": "0bd27638f9555da889732ae85ff0c47ed531714b278ef459e33e6ad66b1c1557",
  "/js/core/design-system.js?release=20261206-aeris-p0login": "0c9ea4a5c218ed40fb19fc5fc717c4bc3885c12df6f5ed9cba4c9e433b9dbd5a",
  "/js/core/public-ui-policy.js?release=20261206-aeris-p0login": "0ba84e2ad06a282b2805d8eb5886c6fb2779439adb95a2a4d79ea4027898f823",
  "/js/core/download.js?release=20261206-aeris-p0login": "74f6e124985edae142f0d636f07e25711e74ad2bd738a449ec5f20f82882c0fe",
  "/js/core/perf.js?release=20261206-aeris-p0login": "add801f4828b3de5510cab3aa278b388ebbfe63ab940afeeb7de0954b4d58779",
  "/js/core/motion.js?release=20261206-aeris-p0login": "b6764808099dd0c76ad6763f95e613dc0bf4935b9d6aa76769263bb5881e76d6",
  "/js/core/keyed-list.js?release=20261206-aeris-p0login": "ce50b1a4c5efc4e54cfb3d97811d57de585f5c5383cccf007e7a8362ca546115",
  "/js/core/public-experience.js?release=20261206-aeris-p0login": "b13303020d42a1760f0d95eb51c9edf357bb9760686f13812089fe7a07d30cb2",
  "/js/finance/app.js?release=20261206-aeris-p0login": "8b9eebb9e847647b41b9d9324f0d7c07d761d173f5ea2c36c09154e1e13bbc3c",
  "/js/finance/candidates.js?release=20261206-aeris-p0login": "7d118b35acb8aa6e4f387462f3153fa34984c660335b6beacc412f7c5653fdad",
  "/js/finance/disclosure.js?release=20261206-aeris-p0login": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261206-aeris-p0login": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261206-aeris-p0login": "80b84bd9887ba6e140b509d65b289cdde06a8d224edb85c4743d10d88581ba99",
  "/js/transfer/updates.js?release=20261206-aeris-p0login": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261206-aeris-p0login": "f7c7b0386839ff2168fd24abfccf11583b8941f914abda2d562b397bf5de4e80",
  "/js/language/history.js?release=20261206-aeris-p0login": "48c316202eb91cfbfe5ce47cae30ce404c60572faeaf74de14f51db32f0a05f1",
  "/js/language/pdf.js?release=20261206-aeris-p0login": "59662916aade5334b395563d903780e757d714c36bc6dd0a48a3bb24fb5a17eb",
  "/js/language/mastery.js?release=20261206-aeris-p0login": "68324804cc4becf5baaa920373d3c433bae8a47327e2cfae7f421ca52f095be5",
  "/js/language/mastery-state.js?release=20261206-aeris-p0login": "94dc4e4c9253a9d0fa8aed57ec81b3029926dd8642eec7b3edbbc5808edca478",
  "/js/language/mastery-journal.js?release=20261206-aeris-p0login": "28ff1785a110202acf717205c0b8a04e9dc6feb7c94fbcdfaedec3c546d8d903",
  "/js/language/quiz.js?release=20261206-aeris-p0login": "cd4546dc7e48876bac503c49e259267bde99b79ab0cf5565cb917c1ed031e3b0",
  "/js/language/speech.js?release=20261206-aeris-p0login": "a6c7ab6b03d7e8499abef932670e18e013f0e65cb1a4cf6192e67fe50541bf6c",
  "/js/language/speech-rate.js?release=20261206-aeris-p0login": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261206-aeris-p0login": "239b7d9b5eaf2ce176c0662c6d143ba820870d177a6cc2b0f2f716a35efabada",
  "/js/language/wrong-book.js?release=20261206-aeris-p0login": "3af36648e4f9e17b522b076e76de51ef69396a6c019c87c20f46cc1be3ff38d3",
  "/js/membership/account.js?release=20261206-aeris-p0login": "1de5cf231066ad8f8b34607656357699f1ee30b53f7f81e697dc84547b2d3d8c",
  "/js/membership/plans.js?release=20261206-aeris-p0login": "3636e0bb273f9fb0443c97d0cac48d04d96d1252140cd174cf7661b6e2a5337a",
  "/js/membership/recharge.js?release=20261206-aeris-p0login": "b2e04cb1a4fdd788f3f5157a5924479389bb93ce4d382c05d525052448508c57",
  "/js/admin/formatters.js?release=20261206-aeris-p0login": "a9f836b1649a721af2df7d8d9100e10ebfc3cd5563d8de967db8178eca4f5ca9",
  "/tools.js?release=20261206-aeris-p0login": "02e24244dee4f5686e8ef5fb1bcee94efade205e81bba5da0137ac6e04f93a3f",
  "/js/tools/catalog.js?release=20261206-aeris-p0login": "0bd0445f4cf9f8bee49e84c887d484d6a23287eba47ed0d26829ea133b8f65f7",
  "/js/tools/file.js?release=20261206-aeris-p0login": "bab32b67c92aa98f203d7c85d712b0ecffe5202d6e13e0f7b1cfba190ef5b03e",
  "/js/tools/image.js?release=20261206-aeris-p0login": "9d7c596a34a3a803739e9a3fe7f9f0490d72b78e84e18e4c7077c3649c1183ba",
  "/js/tools/random.js?release=20261206-aeris-p0login": "5e3ab30d9a0d1bcf84879f8518b40304f960da5a20c7352ebac27a74cb5e1439",
  "/js/tools/runner.js?release=20261206-aeris-p0login": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261206-aeris-p0login": "00d807346ed025da0618c1da40c1973b613782660d888c6c12286a48ea310fa2",
  "/js/tools/text.js?release=20261206-aeris-p0login": "8166d8a3abdfa9e12a5e42f31e61fd0f0ee744d929a5b6f619e7c732e84ad9db",
  "/workflows.js?release=20261206-aeris-p0login": "40171be8fc5441cd0e1d19872197a4a83693c52cf5dbd6231c0aea2ae2220bf2",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261206-aeris-p0login": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261206-aeris-p0login": "aae9c999a0e5a2103c5d28d2105edb9aa99fc7eca8843b2a55444de5da7a8378",
  "/js/core/feature-console.js?release=20261206-aeris-p0login": "bbbade7c3f7a7f4f714f2ee25276512ab54e4c43916493242713609d341ff05e",
  "/js/core/startup.js?release=20261206-aeris-p0login": "3b3fe2af83847cc6eb6357f29e5fa613b27936eca9c68d4630c4fcb99ceceb42",
  "/js/core/home-widget-layout.js?release=20261206-aeris-p0login": "a8d6f280fb30cbff8e5ef1f2432d799c2f7318facdbb1f6437e5c780b88df052",
  "/js/core/home-widgets.js?release=20261206-aeris-p0login": "aa534c98ce3c3c293809051d0c79a7a389c1b3b94cb422ee2e5b26f9970f1ed3",
  "/js/core/home-widget-data.js?release=20261206-aeris-p0login": "091b780ae73f8bae9a66387273974307ba5cfcaecf784d59de9b4dc6f1824f0c",
  "/js/transfer/upload-part.js?release=20261206-aeris-p0login": "82fd99b7b2afa44d2d6f768dae44eb0c445e87583789d49ab12322c4b137b7a4",
  "/js/core/lazy-controller.js?release=20261206-aeris-p0login": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261206-aeris-p0login": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261206-aeris-p0login": "467f3f28d5b345115c7f57521ce1ab569b07dfb60a4e70ea7400e5cba8af6b80",
  "/js/finance/format.js?release=20261206-aeris-p0login": "4096cb648a10600b559380a313308f3174cd70147e4610ec60e11544b637a551",
  "/js/tools/digest-worker.js?release=20261206-aeris-p0login": "86610dcfb2f27fbc3c4c602c47197143df87946c343f21cf3c715f409a631c0a",
  "/js/language/wrong-review.js?release=20261206-aeris-p0login": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261206-aeris-p0login": "953a58544fe1c6ccfc4b8c79cd2c6cb9160917dd01f77775523a0cf7e5f5a2de",
  "/js/finance/money.js?release=20261206-aeris-p0login": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261206-aeris-p0login": "c6bf25b6dc71d9917ebcc69c813e9905ef5cf6542ba89f57815566991c0f1b8e",
  "/js/account/policy-page.js?release=20261206-aeris-p0login": "7d54511a956995afc6065f27ccac275dfb6657b3040f51d51ea4d8b8334562da",
  "/js/account/policy-version.js?release=20261206-aeris-p0login": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261206-aeris-p0login": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261206-aeris-p0login": "c7370ea0f3ac28effdb8263d967c1333c111019be0dd4deffc499028999f88ce"
});
const PUBLICATION_HASH = "8023280d73c3a31c9877f7413971da2c0676d614a290fb0a8f5d3b2baf274c16";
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
