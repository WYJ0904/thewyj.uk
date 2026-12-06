const CACHE = "wyj-shell-20261207-aeris-task34-es-modules";
const RELEASE = "20261207-aeris-task34";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261207-aeris-task34",
  "/product-ui.css?release=20261207-aeris-task34",
  "/design-system.css?release=20261207-aeris-task34",
  "/public-experience.css?release=20261207-aeris-task34",
  "/workspace-experience.css?release=20261207-aeris-task34",
  "/spatial-experience.css?release=20261207-aeris-task34",
  "/changelog.js?release=20261207-aeris-task34",
  "/learning-sync.js?release=20261207-aeris-task34",
  "/app.js?release=20261207-aeris-task34",
  "/js/core/api.js?release=20261207-aeris-task34",
  "/js/core/changelog.js?release=20261207-aeris-task34",
  "/js/core/capabilities.js?release=20261207-aeris-task34",
  "/js/core/config.js?release=20261207-aeris-task34",
  "/js/core/router.js?release=20261207-aeris-task34",
  "/js/core/session.js?release=20261207-aeris-task34",
  "/js/core/storage.js?release=20261207-aeris-task34",
  "/js/core/ui.js?release=20261207-aeris-task34",
  "/js/core/design-system.js?release=20261207-aeris-task34",
  "/js/core/public-ui-policy.js?release=20261207-aeris-task34",
  "/js/core/download.js?release=20261207-aeris-task34",
  "/js/core/perf.js?release=20261207-aeris-task34",
  "/js/core/motion.js?release=20261207-aeris-task34",
  "/js/core/keyed-list.js?release=20261207-aeris-task34",
  "/js/core/public-experience.js?release=20261207-aeris-task34",
  "/favicon.ico?release=20261207-aeris-task34",
  "/assets/brand/favicon-32.png?release=20261207-aeris-task34",
  "/assets/brand/apple-touch-icon.png?release=20261207-aeris-task34",
  "/assets/brand/aeris-maskable-512.png?release=20261207-aeris-task34",
  "/assets/brand/aeris-lockup.png?release=20261207-aeris-task34",
  "/icon-192.png?release=20261207-aeris-task34",
  "/icon-512.png?release=20261207-aeris-task34",
  "/js/finance/app.js?release=20261207-aeris-task34",
  "/js/finance/candidates.js?release=20261207-aeris-task34",
  "/js/finance/disclosure.js?release=20261207-aeris-task34",
  "/js/finance/notification-ledger.js?release=20261207-aeris-task34",
  "/js/transfer/app.js?release=20261207-aeris-task34",
  "/js/transfer/updates.js?release=20261207-aeris-task34",
  "/js/language/achievements.js?release=20261207-aeris-task34",
  "/js/language/history.js?release=20261207-aeris-task34",
  "/js/language/pdf.js?release=20261207-aeris-task34",
  "/js/language/mastery.js?release=20261207-aeris-task34",
  "/js/language/mastery-state.js?release=20261207-aeris-task34",
  "/js/language/mastery-journal.js?release=20261207-aeris-task34",
  "/js/language/quiz.js?release=20261207-aeris-task34",
  "/js/language/speech.js?release=20261207-aeris-task34",
  "/js/language/speech-rate.js?release=20261207-aeris-task34",
  "/js/language/sync-adapter.js?release=20261207-aeris-task34",
  "/js/language/wrong-book.js?release=20261207-aeris-task34",
  "/js/membership/account.js?release=20261207-aeris-task34",
  "/js/membership/plans.js?release=20261207-aeris-task34",
  "/js/membership/recharge.js?release=20261207-aeris-task34",
  "/js/admin/formatters.js?release=20261207-aeris-task34",
  "/tools.js?release=20261207-aeris-task34",
  "/js/tools/catalog.js?release=20261207-aeris-task34",
  "/js/tools/file.js?release=20261207-aeris-task34",
  "/js/tools/image.js?release=20261207-aeris-task34",
  "/js/tools/random.js?release=20261207-aeris-task34",
  "/js/tools/runner.js?release=20261207-aeris-task34",
  "/js/tools/temporary.js?release=20261207-aeris-task34",
  "/js/tools/text.js?release=20261207-aeris-task34",
  "/workflows.js?release=20261207-aeris-task34",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261207-aeris-task34",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261207-aeris-task34", "/js/core/feature-console.js?release=20261207-aeris-task34");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];
CORE_SHELL.push("/js/core/startup.js?release=20261207-aeris-task34");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261207-aeris-task34");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261207-aeris-task34", "/js/core/home-widget-data.js?release=20261207-aeris-task34");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261207-aeris-task34");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261207-aeris-task34", "/js/core/parked-rows.js?release=20261207-aeris-task34", "/js/core/dashboard.js?release=20261207-aeris-task34", "/js/finance/format.js?release=20261207-aeris-task34", "/js/tools/digest-worker.js?release=20261207-aeris-task34");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261207-aeris-task34",
  "/js/language/wrong-review-sync.js?release=20261207-aeris-task34",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261207-aeris-task34"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261207-aeris-task34", "/js/account/policy-page.js?release=20261207-aeris-task34", "/js/account/policy-version.js?release=20261207-aeris-task34", "/js/account/password-policy.js?release=20261207-aeris-task34", "/js/account/password-fields.js?release=20261207-aeris-task34"];

const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind the current S0 shell plus Task27 additions.
const TASK26_INTEGRITY = Object.freeze({
  "/": "8057c26f1e0290efe569a83ff0b3c9930946d4bc72ab578d295f807c18ce33ff",
  "/index.html": "8057c26f1e0290efe569a83ff0b3c9930946d4bc72ab578d295f807c18ce33ff",
  "/styles.css?release=20261207-aeris-task34": "2ff3d395eb27b4f61c1265008e234cea214d9747da637a42454ba7114d9f4910",
  "/product-ui.css?release=20261207-aeris-task34": "0b31594201b7b9374b6ff5a2b71da18a66f06015a472bbc481881674a54a1e69",
  "/design-system.css?release=20261207-aeris-task34": "1cdb62d8d4601c591713d04ebe9912fbbe0f4a1a975201f505dee007538b6142",
  "/public-experience.css?release=20261207-aeris-task34": "fad78aa4759e13c19050dcd88f98c4126e3b36c3e0d26e5181da8ec6bcf6fead",
  "/workspace-experience.css?release=20261207-aeris-task34": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261207-aeris-task34": "ec0a00b92b57b1c53a090c6f7ea4c0ad80346811f111d7912a3603745fbdf28e",
  "/changelog.js?release=20261207-aeris-task34": "0c557474c152c736d5ad564e2b7f11a0176089e3a93e5c9245b08bcbba1b4ff8",
  "/learning-sync.js?release=20261207-aeris-task34": "74ced24b8dab7c8ad16dc6b4b68ff81a89e968d18a607bbba6b066a8bee7727d",
  "/app.js?release=20261207-aeris-task34": "fc629efc0f836f6e5ff5505cf0d717f41ec495fc881c7539489aff33c8cdb5ea",
  "/js/core/api.js?release=20261207-aeris-task34": "879b040e2fece56d2c6b131eb795445a72f8ea4db2acc7435241d0f77fd1e861",
  "/js/core/changelog.js?release=20261207-aeris-task34": "bd189653a8050238e0cfdda9bd561adcf034449277a41947d92be04c440800ea",
  "/js/core/capabilities.js?release=20261207-aeris-task34": "01a07b545f76a18aa05b1c98589b093f0c4a30597d4acd5a7efc5c9ec1ef2b56",
  "/js/core/config.js?release=20261207-aeris-task34": "8dfff882a80a3b973b2f240fbdfb165d66e510e79389ad8dae78ce69be80e95e",
  "/js/core/router.js?release=20261207-aeris-task34": "40389e4002b4011fec70ce34a2e514505c4329cc3167f167077647c44b1f1300",
  "/js/core/session.js?release=20261207-aeris-task34": "28f32f683f05fb4090d6d99677ba8ed0bf3638160c4bbf1ffdd4cc16c64beee6",
  "/js/core/storage.js?release=20261207-aeris-task34": "17cc2ed3a6a0869bd974c4be9808078fdb68586ad26d48f6bbe59bd7785393ab",
  "/js/core/ui.js?release=20261207-aeris-task34": "e62fbfbd0100166f05c8b2b30fc7432ad4b00ee6c81c23d90c7fc1b163c42b59",
  "/js/core/design-system.js?release=20261207-aeris-task34": "0c9ea4a5c218ed40fb19fc5fc717c4bc3885c12df6f5ed9cba4c9e433b9dbd5a",
  "/js/core/public-ui-policy.js?release=20261207-aeris-task34": "0ba84e2ad06a282b2805d8eb5886c6fb2779439adb95a2a4d79ea4027898f823",
  "/js/core/download.js?release=20261207-aeris-task34": "74f6e124985edae142f0d636f07e25711e74ad2bd738a449ec5f20f82882c0fe",
  "/js/core/perf.js?release=20261207-aeris-task34": "add801f4828b3de5510cab3aa278b388ebbfe63ab940afeeb7de0954b4d58779",
  "/js/core/motion.js?release=20261207-aeris-task34": "b6764808099dd0c76ad6763f95e613dc0bf4935b9d6aa76769263bb5881e76d6",
  "/js/core/keyed-list.js?release=20261207-aeris-task34": "99101454d4dcd77b81a4d664db4436eb551e142e732f92a0f87fd62a9345859e",
  "/js/core/public-experience.js?release=20261207-aeris-task34": "3ed4f2f1f3646d4966a2dd6750768fd2a6ed83ad31be50a93fe2a5f0d066692d",
  "/js/finance/app.js?release=20261207-aeris-task34": "fe8e3857b5cc4fddc9395ab9959ed98be463d9533c770aa30c3f34db910e2bdf",
  "/js/finance/candidates.js?release=20261207-aeris-task34": "64a6e6382657f1fcc55b0377507cf428589312e48a212ef4e86195a0ac16bbe2",
  "/js/finance/disclosure.js?release=20261207-aeris-task34": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261207-aeris-task34": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261207-aeris-task34": "5493618caa37084d02c5556ea0cd673e43eff81350cc329ea03bc921f6f5ac9f",
  "/js/transfer/updates.js?release=20261207-aeris-task34": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261207-aeris-task34": "226c0e2356446186d06f4bdb9cec50da3bbf46b2ae99826ba765c3e554793940",
  "/js/language/history.js?release=20261207-aeris-task34": "c3638bb2aafb420b72aa10b29ac95aece4817e5cdc0f0bfcae5827cee7cc3979",
  "/js/language/pdf.js?release=20261207-aeris-task34": "59662916aade5334b395563d903780e757d714c36bc6dd0a48a3bb24fb5a17eb",
  "/js/language/mastery.js?release=20261207-aeris-task34": "97dee0fea7167fd5352daaf82dc0aeceba3d28bf617945d5d42e523f60889aaa",
  "/js/language/mastery-state.js?release=20261207-aeris-task34": "94dc4e4c9253a9d0fa8aed57ec81b3029926dd8642eec7b3edbbc5808edca478",
  "/js/language/mastery-journal.js?release=20261207-aeris-task34": "a2aeb0dd4221d2cc75974e5f3852072c1ea99e98db492d76f01e69cc1d2c6742",
  "/js/language/quiz.js?release=20261207-aeris-task34": "cd4546dc7e48876bac503c49e259267bde99b79ab0cf5565cb917c1ed031e3b0",
  "/js/language/speech.js?release=20261207-aeris-task34": "a6c7ab6b03d7e8499abef932670e18e013f0e65cb1a4cf6192e67fe50541bf6c",
  "/js/language/speech-rate.js?release=20261207-aeris-task34": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261207-aeris-task34": "af30e3714bf1ff3f200eba9c5195b8693978c0a5f2b7ba34c7c72b02aedfeeda",
  "/js/language/wrong-book.js?release=20261207-aeris-task34": "e5aefdfdb0c664e1fc60546fc8a19ceadbb9d8cfc9ded7aaef5c76020ea62e76",
  "/js/membership/account.js?release=20261207-aeris-task34": "1de5cf231066ad8f8b34607656357699f1ee30b53f7f81e697dc84547b2d3d8c",
  "/js/membership/plans.js?release=20261207-aeris-task34": "3636e0bb273f9fb0443c97d0cac48d04d96d1252140cd174cf7661b6e2a5337a",
  "/js/membership/recharge.js?release=20261207-aeris-task34": "b2e04cb1a4fdd788f3f5157a5924479389bb93ce4d382c05d525052448508c57",
  "/js/admin/formatters.js?release=20261207-aeris-task34": "a9f836b1649a721af2df7d8d9100e10ebfc3cd5563d8de967db8178eca4f5ca9",
  "/tools.js?release=20261207-aeris-task34": "b9dbf1a185577b6813520ce6d90f689d1a06f4bceb6b85b48d6590847ae89c74",
  "/js/tools/catalog.js?release=20261207-aeris-task34": "0bd0445f4cf9f8bee49e84c887d484d6a23287eba47ed0d26829ea133b8f65f7",
  "/js/tools/file.js?release=20261207-aeris-task34": "be02231cc8a577ff7664ccdcf63c864b36824ac65d4b4fc0af6c5d2155f16dbd",
  "/js/tools/image.js?release=20261207-aeris-task34": "354503616b7a834bf73a69ff03b8071fd1537de79db28c461327e702f6f4cdd9",
  "/js/tools/random.js?release=20261207-aeris-task34": "5e3ab30d9a0d1bcf84879f8518b40304f960da5a20c7352ebac27a74cb5e1439",
  "/js/tools/runner.js?release=20261207-aeris-task34": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261207-aeris-task34": "00d807346ed025da0618c1da40c1973b613782660d888c6c12286a48ea310fa2",
  "/js/tools/text.js?release=20261207-aeris-task34": "969d426f93c932c8941cb0de519b4d97d683e52dc355bddfa98e0330a5837573",
  "/workflows.js?release=20261207-aeris-task34": "58e929f75507ab76dbcaa941f6341d1ab176949943cbd92936f5cde9f421c905",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261207-aeris-task34": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261207-aeris-task34": "0d36dd496dee3aa7bd9e9498861b267767b158bfbe3615758ae7855bb7ba5aef",
  "/js/core/feature-console.js?release=20261207-aeris-task34": "6215db0163f31d53332b9ab21dcdf5694eb51bb339aeff30e97326437d5f215d",
  "/js/core/startup.js?release=20261207-aeris-task34": "3b3fe2af83847cc6eb6357f29e5fa613b27936eca9c68d4630c4fcb99ceceb42",
  "/js/core/home-widget-layout.js?release=20261207-aeris-task34": "a8d6f280fb30cbff8e5ef1f2432d799c2f7318facdbb1f6437e5c780b88df052",
  "/js/core/home-widgets.js?release=20261207-aeris-task34": "f286a069499ba8f413b79b7f950410b1f2b25b751bea22d306b049ddf775150a",
  "/js/core/home-widget-data.js?release=20261207-aeris-task34": "091b780ae73f8bae9a66387273974307ba5cfcaecf784d59de9b4dc6f1824f0c",
  "/js/transfer/upload-part.js?release=20261207-aeris-task34": "82fd99b7b2afa44d2d6f768dae44eb0c445e87583789d49ab12322c4b137b7a4",
  "/js/core/lazy-controller.js?release=20261207-aeris-task34": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261207-aeris-task34": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261207-aeris-task34": "bc1e5ccd927dbc21c6ec7f0f208f61654c50dbc0460322cb8b11e6680b0cdc2c",
  "/js/finance/format.js?release=20261207-aeris-task34": "623728d64672310a6b6b7bd26582396593fd848da5d9e06324aee6c0ed2d75a2",
  "/js/tools/digest-worker.js?release=20261207-aeris-task34": "8bc32c278932550ad0109ab96f46dadb1060316727d59ef62f1e54771d9185bc",
  "/js/language/wrong-review.js?release=20261207-aeris-task34": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261207-aeris-task34": "35f751845d1abc1309d30035f3c3bf3d22b13d707088ed87bd147e8c261f3241",
  "/js/finance/money.js?release=20261207-aeris-task34": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261207-aeris-task34": "7be374e21fa1b71eb41a1eaf669597ea962fdd6cabd4f4af71702a0010be6d56",
  "/js/account/policy-page.js?release=20261207-aeris-task34": "7d54511a956995afc6065f27ccac275dfb6657b3040f51d51ea4d8b8334562da",
  "/js/account/policy-version.js?release=20261207-aeris-task34": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261207-aeris-task34": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261207-aeris-task34": "15c37e72d5ed2a7b320e96178b11954636cd29777f7631fea4b45c297b06e46d"
});
const PUBLICATION_HASH = "c00ff7102c60860a0317240c2c289263c1795c8e2564b9f77689dd5462437d27";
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
