const CACHE = "wyj-shell-20261207-aeris-task35-es-modules";
const RELEASE = "20261207-aeris-task35";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261207-aeris-task35",
  "/product-ui.css?release=20261207-aeris-task35",
  "/design-system.css?release=20261207-aeris-task35",
  "/public-experience.css?release=20261207-aeris-task35",
  "/workspace-experience.css?release=20261207-aeris-task35",
  "/spatial-experience.css?release=20261207-aeris-task35",
  "/changelog.js?release=20261207-aeris-task35",
  "/learning-sync.js?release=20261207-aeris-task35",
  "/app.js?release=20261207-aeris-task35",
  "/js/core/api.js?release=20261207-aeris-task35",
  "/js/core/changelog.js?release=20261207-aeris-task35",
  "/js/core/capabilities.js?release=20261207-aeris-task35",
  "/js/core/config.js?release=20261207-aeris-task35",
  "/js/core/router.js?release=20261207-aeris-task35",
  "/js/core/session.js?release=20261207-aeris-task35",
  "/js/core/storage.js?release=20261207-aeris-task35",
  "/js/core/ui.js?release=20261207-aeris-task35",
  "/js/core/design-system.js?release=20261207-aeris-task35",
  "/js/core/public-ui-policy.js?release=20261207-aeris-task35",
  "/js/core/download.js?release=20261207-aeris-task35",
  "/js/core/perf.js?release=20261207-aeris-task35",
  "/js/core/motion.js?release=20261207-aeris-task35",
  "/js/core/keyed-list.js?release=20261207-aeris-task35",
  "/js/core/public-experience.js?release=20261207-aeris-task35",
  "/favicon.ico?release=20261207-aeris-task35",
  "/assets/brand/favicon-32.png?release=20261207-aeris-task35",
  "/assets/brand/apple-touch-icon.png?release=20261207-aeris-task35",
  "/assets/brand/aeris-maskable-512.png?release=20261207-aeris-task35",
  "/assets/brand/aeris-lockup.png?release=20261207-aeris-task35",
  "/icon-192.png?release=20261207-aeris-task35",
  "/icon-512.png?release=20261207-aeris-task35",
  "/js/finance/app.js?release=20261207-aeris-task35",
  "/js/finance/candidates.js?release=20261207-aeris-task35",
  "/js/finance/disclosure.js?release=20261207-aeris-task35",
  "/js/finance/notification-ledger.js?release=20261207-aeris-task35",
  "/js/transfer/app.js?release=20261207-aeris-task35",
  "/js/transfer/updates.js?release=20261207-aeris-task35",
  "/js/language/achievements.js?release=20261207-aeris-task35",
  "/js/language/history.js?release=20261207-aeris-task35",
  "/js/language/pdf.js?release=20261207-aeris-task35",
  "/js/language/mastery.js?release=20261207-aeris-task35",
  "/js/language/mastery-state.js?release=20261207-aeris-task35",
  "/js/language/mastery-journal.js?release=20261207-aeris-task35",
  "/js/language/quiz.js?release=20261207-aeris-task35",
  "/js/language/speech.js?release=20261207-aeris-task35",
  "/js/language/speech-rate.js?release=20261207-aeris-task35",
  "/js/language/sync-adapter.js?release=20261207-aeris-task35",
  "/js/language/wrong-book.js?release=20261207-aeris-task35",
  "/js/membership/account.js?release=20261207-aeris-task35",
  "/js/membership/plans.js?release=20261207-aeris-task35",
  "/js/membership/recharge.js?release=20261207-aeris-task35",
  "/js/admin/formatters.js?release=20261207-aeris-task35",
  "/tools.js?release=20261207-aeris-task35",
  "/js/tools/catalog.js?release=20261207-aeris-task35",
  "/js/tools/file.js?release=20261207-aeris-task35",
  "/js/tools/image.js?release=20261207-aeris-task35",
  "/js/tools/random.js?release=20261207-aeris-task35",
  "/js/tools/runner.js?release=20261207-aeris-task35",
  "/js/tools/temporary.js?release=20261207-aeris-task35",
  "/js/tools/text.js?release=20261207-aeris-task35",
  "/workflows.js?release=20261207-aeris-task35",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261207-aeris-task35",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261207-aeris-task35", "/js/core/feature-console.js?release=20261207-aeris-task35");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];
const TASK35_SHELL = ["/js/core/unified-search.js?release=20261207-aeris-task35"];
CORE_SHELL.push("/js/core/startup.js?release=20261207-aeris-task35");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261207-aeris-task35");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261207-aeris-task35", "/js/core/home-widget-data.js?release=20261207-aeris-task35");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261207-aeris-task35");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261207-aeris-task35", "/js/core/parked-rows.js?release=20261207-aeris-task35", "/js/core/dashboard.js?release=20261207-aeris-task35", "/js/finance/format.js?release=20261207-aeris-task35", "/js/tools/digest-worker.js?release=20261207-aeris-task35");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261207-aeris-task35",
  "/js/language/wrong-review-sync.js?release=20261207-aeris-task35",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261207-aeris-task35"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261207-aeris-task35", "/js/account/policy-page.js?release=20261207-aeris-task35", "/js/account/policy-version.js?release=20261207-aeris-task35", "/js/account/password-policy.js?release=20261207-aeris-task35", "/js/account/password-fields.js?release=20261207-aeris-task35"];

const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind the current S0 shell plus Task27 additions.
const TASK26_INTEGRITY = Object.freeze({
  "/": "332fb3ba2939a0dd52b45f626d0778ef176c053995ce02cb1f1cb6462fefb7e8",
  "/index.html": "332fb3ba2939a0dd52b45f626d0778ef176c053995ce02cb1f1cb6462fefb7e8",
  "/styles.css?release=20261207-aeris-task35": "2ff3d395eb27b4f61c1265008e234cea214d9747da637a42454ba7114d9f4910",
  "/product-ui.css?release=20261207-aeris-task35": "3b33cb722ff38e457176173c814263229ec6b9df34da0be4c1f7d633680a1814",
  "/design-system.css?release=20261207-aeris-task35": "1cdb62d8d4601c591713d04ebe9912fbbe0f4a1a975201f505dee007538b6142",
  "/public-experience.css?release=20261207-aeris-task35": "fad78aa4759e13c19050dcd88f98c4126e3b36c3e0d26e5181da8ec6bcf6fead",
  "/workspace-experience.css?release=20261207-aeris-task35": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261207-aeris-task35": "97117e71042cc3d07ef84a7c958b8b09c09acf10e6d37e98f4a392af3871f28c",
  "/changelog.js?release=20261207-aeris-task35": "7659c59d020ad21eb09ebaf192daabccb255e348f35e03d56827b005264fd314",
  "/learning-sync.js?release=20261207-aeris-task35": "74ced24b8dab7c8ad16dc6b4b68ff81a89e968d18a607bbba6b066a8bee7727d",
  "/app.js?release=20261207-aeris-task35": "ac0aa47a895fa53750b778ccc4d104bf36c776a70dc85aa053586809ad553da2",
  "/js/core/api.js?release=20261207-aeris-task35": "375e6993970c07ca3044d74ba09eadfe3b0339da1ebe17d2b4c4a0fcba281f67",
  "/js/core/changelog.js?release=20261207-aeris-task35": "e68164b8b981abb5cef3a9438c105e799741dc931b795e1156a10118ca2287bc",
  "/js/core/capabilities.js?release=20261207-aeris-task35": "01a07b545f76a18aa05b1c98589b093f0c4a30597d4acd5a7efc5c9ec1ef2b56",
  "/js/core/config.js?release=20261207-aeris-task35": "e53488efa1ca766fab64bf579171d16356505c8510100fa77e190c26490f9167",
  "/js/core/router.js?release=20261207-aeris-task35": "40389e4002b4011fec70ce34a2e514505c4329cc3167f167077647c44b1f1300",
  "/js/core/session.js?release=20261207-aeris-task35": "da52dcdc88c84c17f438bad0f1de9007265854c866c16da5d133baf195f1af4a",
  "/js/core/storage.js?release=20261207-aeris-task35": "17cc2ed3a6a0869bd974c4be9808078fdb68586ad26d48f6bbe59bd7785393ab",
  "/js/core/ui.js?release=20261207-aeris-task35": "883eb56d7e68e6a52c1d4b4681475b6db00349e57b7fafb27d76228385f45fd6",
  "/js/core/design-system.js?release=20261207-aeris-task35": "0c9ea4a5c218ed40fb19fc5fc717c4bc3885c12df6f5ed9cba4c9e433b9dbd5a",
  "/js/core/public-ui-policy.js?release=20261207-aeris-task35": "0ba84e2ad06a282b2805d8eb5886c6fb2779439adb95a2a4d79ea4027898f823",
  "/js/core/download.js?release=20261207-aeris-task35": "74f6e124985edae142f0d636f07e25711e74ad2bd738a449ec5f20f82882c0fe",
  "/js/core/perf.js?release=20261207-aeris-task35": "add801f4828b3de5510cab3aa278b388ebbfe63ab940afeeb7de0954b4d58779",
  "/js/core/motion.js?release=20261207-aeris-task35": "46de3835febf85adc1b030a62d091ff4256e771099f3a467eb0a2002f309e796",
  "/js/core/keyed-list.js?release=20261207-aeris-task35": "eab217d49c8eb25464a1600854b78d618d534dba99b19574380dd9a85bf87f62",
  "/js/core/public-experience.js?release=20261207-aeris-task35": "5eae06a91cb28f3dca1f83a5cebf69e31fd7a2ef5bc8cf1f40c6cfd679647ebc",
  "/js/finance/app.js?release=20261207-aeris-task35": "9c069c1338f83bf02e4077700903277b391c8c2442be091a1135caca85c21c8b",
  "/js/finance/candidates.js?release=20261207-aeris-task35": "5bc0a579cfec1bd429c5cc7cbb63c32ac714d0aa7b0d0795bd7027b6ad08419d",
  "/js/finance/disclosure.js?release=20261207-aeris-task35": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261207-aeris-task35": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261207-aeris-task35": "267906f4310b6a39a782f75e6f218403f17fd5426c40469820a8b91cd6bec6b3",
  "/js/transfer/updates.js?release=20261207-aeris-task35": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261207-aeris-task35": "f0d087e8666da03850b02a7370dc49ec454f4b055870da8e512342f924b46f86",
  "/js/language/history.js?release=20261207-aeris-task35": "cd52993861ecd506ff2a1bbd3a317039e8c72387a308a92581fdd2e21807be60",
  "/js/language/pdf.js?release=20261207-aeris-task35": "59662916aade5334b395563d903780e757d714c36bc6dd0a48a3bb24fb5a17eb",
  "/js/language/mastery.js?release=20261207-aeris-task35": "715197ddd5f589f3916baadf27ec0b530fa60fa2c362696885af433906c9e425",
  "/js/language/mastery-state.js?release=20261207-aeris-task35": "94dc4e4c9253a9d0fa8aed57ec81b3029926dd8642eec7b3edbbc5808edca478",
  "/js/language/mastery-journal.js?release=20261207-aeris-task35": "b064c4a1256640150a4b1906d5165c55dab555a54c62227de1094582889c0225",
  "/js/language/quiz.js?release=20261207-aeris-task35": "cd4546dc7e48876bac503c49e259267bde99b79ab0cf5565cb917c1ed031e3b0",
  "/js/language/speech.js?release=20261207-aeris-task35": "a6c7ab6b03d7e8499abef932670e18e013f0e65cb1a4cf6192e67fe50541bf6c",
  "/js/language/speech-rate.js?release=20261207-aeris-task35": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261207-aeris-task35": "2e6d87cb3f9cceaa0f6395d272ed44a33da4b7a6c3940eccdcfaf60292033862",
  "/js/language/wrong-book.js?release=20261207-aeris-task35": "2ad391067c9c89e83adbee6bd7dded891120da099d81a1d79106b230002a72b7",
  "/js/membership/account.js?release=20261207-aeris-task35": "1de5cf231066ad8f8b34607656357699f1ee30b53f7f81e697dc84547b2d3d8c",
  "/js/membership/plans.js?release=20261207-aeris-task35": "3636e0bb273f9fb0443c97d0cac48d04d96d1252140cd174cf7661b6e2a5337a",
  "/js/membership/recharge.js?release=20261207-aeris-task35": "b2e04cb1a4fdd788f3f5157a5924479389bb93ce4d382c05d525052448508c57",
  "/js/admin/formatters.js?release=20261207-aeris-task35": "a9f836b1649a721af2df7d8d9100e10ebfc3cd5563d8de967db8178eca4f5ca9",
  "/tools.js?release=20261207-aeris-task35": "17a710eb3c5d17c730c266a07b50ef5891804383939294c3d7eebf8220b63906",
  "/js/tools/catalog.js?release=20261207-aeris-task35": "0bd0445f4cf9f8bee49e84c887d484d6a23287eba47ed0d26829ea133b8f65f7",
  "/js/tools/file.js?release=20261207-aeris-task35": "03165793b914c53a79d13d050f2beb596e04b4181d75f2bf349e2f9b84df82e0",
  "/js/tools/image.js?release=20261207-aeris-task35": "289635a14db87c912708d84948aa0460113dd5ecea17f77071b1ac2247610109",
  "/js/tools/random.js?release=20261207-aeris-task35": "5e3ab30d9a0d1bcf84879f8518b40304f960da5a20c7352ebac27a74cb5e1439",
  "/js/tools/runner.js?release=20261207-aeris-task35": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261207-aeris-task35": "00d807346ed025da0618c1da40c1973b613782660d888c6c12286a48ea310fa2",
  "/js/tools/text.js?release=20261207-aeris-task35": "0eb86d3abd24c5dde59e8dac6102a3b04ecf7de123b957150891de8ac7fcfd6f",
  "/workflows.js?release=20261207-aeris-task35": "58e929f75507ab76dbcaa941f6341d1ab176949943cbd92936f5cde9f421c905",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261207-aeris-task35": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261207-aeris-task35": "614c88c61f3268722a6671459acbfe1586695b9be05a9ba3d7d162d85fe043ee",
  "/js/core/feature-console.js?release=20261207-aeris-task35": "ac7bc6d0e6629ba75449bd43d4f1f1a294ba4f20816bb27b42a560f3c1699db2",
  "/js/core/startup.js?release=20261207-aeris-task35": "3b3fe2af83847cc6eb6357f29e5fa613b27936eca9c68d4630c4fcb99ceceb42",
  "/js/core/home-widget-layout.js?release=20261207-aeris-task35": "a8d6f280fb30cbff8e5ef1f2432d799c2f7318facdbb1f6437e5c780b88df052",
  "/js/core/home-widgets.js?release=20261207-aeris-task35": "b936f12bb3fb261535c7a7b55cbee1099764be95807299bbe39afc07cedd71b8",
  "/js/core/home-widget-data.js?release=20261207-aeris-task35": "091b780ae73f8bae9a66387273974307ba5cfcaecf784d59de9b4dc6f1824f0c",
  "/js/transfer/upload-part.js?release=20261207-aeris-task35": "82fd99b7b2afa44d2d6f768dae44eb0c445e87583789d49ab12322c4b137b7a4",
  "/js/core/lazy-controller.js?release=20261207-aeris-task35": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261207-aeris-task35": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261207-aeris-task35": "7065131a1329ce072dd82fa0f57fe45019dbbdc362ed06c20fae7c9daaa1f185",
  "/js/finance/format.js?release=20261207-aeris-task35": "ec28d51b436dab46a561bd730f40d7f27ea9e60fdb6f4bc2406e58b2463dbac9",
  "/js/tools/digest-worker.js?release=20261207-aeris-task35": "8d493b18292c315bff588f57d1e6ca6aeef3fedd9d8937859f23a3320cf08a56",
  "/js/language/wrong-review.js?release=20261207-aeris-task35": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261207-aeris-task35": "548eb5ffbaf783492b27b809df2359d53d3da21589920696dec4e2d68c099aeb",
  "/js/finance/money.js?release=20261207-aeris-task35": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261207-aeris-task35": "479b5dd8c3950e151bd7ccdbfed22ab86b781f0d09cf67e0dda8ae22b0c73977",
  "/js/account/policy-page.js?release=20261207-aeris-task35": "7d54511a956995afc6065f27ccac275dfb6657b3040f51d51ea4d8b8334562da",
  "/js/account/policy-version.js?release=20261207-aeris-task35": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261207-aeris-task35": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261207-aeris-task35": "af2eafd3a0015d608659ad2ebe67f7019594250f126f6364d82344c57281b33f"
});
const PUBLICATION_HASH = "328b9d768c7050292768c4079f164c6ea4c4253b4637f90426eca942d5283753";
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
        await Promise.allSettled([...OPTIONAL_BRAND_ASSETS, ...TASK35_SHELL].map(asset => cacheAssetSafely(staging, asset)));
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
