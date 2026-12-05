const CACHE = "wyj-shell-20261205-aeris-ds-recharge-es-modules";
const RELEASE = "20261205-aeris-ds-recharge";
const OWNED_PREFIX = "wyj-shell-";
const observedShellReleases = new Set();
const NAVIGATION_TIMEOUT_MS = 5000;
const ASSET_TIMEOUT_MS = 10000;
// Do not spend every resource's deadline waiting in the browser connection queue.
const INSTALL_CONCURRENCY = 6;
const CORE_SHELL = [
  "/",
  "/index.html",
  "/styles.css?release=20261205-aeris-ds-recharge",
  "/product-ui.css?release=20261205-aeris-ds-recharge",
  "/design-system.css?release=20261205-aeris-ds-recharge",
  "/public-experience.css?release=20261205-aeris-ds-recharge",
  "/workspace-experience.css?release=20261205-aeris-ds-recharge",
  "/spatial-experience.css?release=20261205-aeris-ds-recharge",
  "/changelog.js?release=20261205-aeris-ds-recharge",
  "/learning-sync.js?release=20261205-aeris-ds-recharge",
  "/app.js?release=20261205-aeris-ds-recharge",
  "/js/core/api.js?release=20261205-aeris-ds-recharge",
  "/js/core/changelog.js?release=20261205-aeris-ds-recharge",
  "/js/core/capabilities.js?release=20261205-aeris-ds-recharge",
  "/js/core/config.js?release=20261205-aeris-ds-recharge",
  "/js/core/router.js?release=20261205-aeris-ds-recharge",
  "/js/core/session.js?release=20261205-aeris-ds-recharge",
  "/js/core/storage.js?release=20261205-aeris-ds-recharge",
  "/js/core/ui.js?release=20261205-aeris-ds-recharge",
  "/js/core/design-system.js?release=20261205-aeris-ds-recharge",
  "/js/core/public-ui-policy.js?release=20261205-aeris-ds-recharge",
  "/js/core/download.js?release=20261205-aeris-ds-recharge",
  "/js/core/perf.js?release=20261205-aeris-ds-recharge",
  "/js/core/motion.js?release=20261205-aeris-ds-recharge",
  "/js/core/keyed-list.js?release=20261205-aeris-ds-recharge",
  "/js/core/public-experience.js?release=20261205-aeris-ds-recharge",
  "/favicon.ico?release=20261205-aeris-ds-recharge",
  "/assets/brand/favicon-32.png?release=20261205-aeris-ds-recharge",
  "/assets/brand/apple-touch-icon.png?release=20261205-aeris-ds-recharge",
  "/assets/brand/aeris-maskable-512.png?release=20261205-aeris-ds-recharge",
  "/assets/brand/aeris-lockup.png?release=20261205-aeris-ds-recharge",
  "/icon-192.png?release=20261205-aeris-ds-recharge",
  "/icon-512.png?release=20261205-aeris-ds-recharge",
  "/js/finance/app.js?release=20261205-aeris-ds-recharge",
  "/js/finance/candidates.js?release=20261205-aeris-ds-recharge",
  "/js/finance/disclosure.js?release=20261205-aeris-ds-recharge",
  "/js/finance/notification-ledger.js?release=20261205-aeris-ds-recharge",
  "/js/transfer/app.js?release=20261205-aeris-ds-recharge",
  "/js/transfer/updates.js?release=20261205-aeris-ds-recharge",
  "/js/language/achievements.js?release=20261205-aeris-ds-recharge",
  "/js/language/history.js?release=20261205-aeris-ds-recharge",
  "/js/language/pdf.js?release=20261205-aeris-ds-recharge",
  "/js/language/mastery.js?release=20261205-aeris-ds-recharge",
  "/js/language/mastery-state.js?release=20261205-aeris-ds-recharge",
  "/js/language/mastery-journal.js?release=20261205-aeris-ds-recharge",
  "/js/language/quiz.js?release=20261205-aeris-ds-recharge",
  "/js/language/speech.js?release=20261205-aeris-ds-recharge",
  "/js/language/speech-rate.js?release=20261205-aeris-ds-recharge",
  "/js/language/sync-adapter.js?release=20261205-aeris-ds-recharge",
  "/js/language/wrong-book.js?release=20261205-aeris-ds-recharge",
  "/js/membership/account.js?release=20261205-aeris-ds-recharge",
  "/js/membership/plans.js?release=20261205-aeris-ds-recharge",
  "/js/membership/recharge.js?release=20261205-aeris-ds-recharge",
  "/js/admin/formatters.js?release=20261205-aeris-ds-recharge",
  "/tools.js?release=20261205-aeris-ds-recharge",
  "/js/tools/catalog.js?release=20261205-aeris-ds-recharge",
  "/js/tools/file.js?release=20261205-aeris-ds-recharge",
  "/js/tools/image.js?release=20261205-aeris-ds-recharge",
  "/js/tools/random.js?release=20261205-aeris-ds-recharge",
  "/js/tools/runner.js?release=20261205-aeris-ds-recharge",
  "/js/tools/temporary.js?release=20261205-aeris-ds-recharge",
  "/js/tools/text.js?release=20261205-aeris-ds-recharge",
  "/workflows.js?release=20261205-aeris-ds-recharge",
  "/vendor/qrcode.js?v=2.0.4",
  "/vendor/opencc-st-characters.txt",
  "/vendor/opencc-ts-characters.txt",
  "/manifest.webmanifest?release=20261205-aeris-ds-recharge",
  "/icon-192.png",
  "/icon-512.png"
];
CORE_SHELL.push("/js/core/feature-flags.js?release=20261205-aeris-ds-recharge", "/js/core/feature-console.js?release=20261205-aeris-ds-recharge");
const OPTIONAL_BRAND_ASSETS = ["/assets/logo.png"];
CORE_SHELL.push("/js/core/startup.js?release=20261205-aeris-ds-recharge");
CORE_SHELL.push("/js/core/home-widget-layout.js?release=20261205-aeris-ds-recharge");
CORE_SHELL.push("/js/core/home-widgets.js?release=20261205-aeris-ds-recharge", "/js/core/home-widget-data.js?release=20261205-aeris-ds-recharge");
CORE_SHELL.push("/js/transfer/upload-part.js?release=20261205-aeris-ds-recharge");
CORE_SHELL.push("/js/core/lazy-controller.js?release=20261205-aeris-ds-recharge", "/js/core/parked-rows.js?release=20261205-aeris-ds-recharge", "/js/core/dashboard.js?release=20261205-aeris-ds-recharge", "/js/finance/format.js?release=20261205-aeris-ds-recharge", "/js/tools/digest-worker.js?release=20261205-aeris-ds-recharge");

// Keep the independently fingerprinted 81-resource RC5 shell intact. Task26
// extends its required graph; these imports are never best-effort artwork.
const TASK26_SHELL = [
  "/js/language/wrong-review.js?release=20261205-aeris-ds-recharge",
  "/js/language/wrong-review-sync.js?release=20261205-aeris-ds-recharge",
];
// Finance formatting statically imports money.js. A fresh installation must
// include it before publishing HTML, while retaining the original RC5 layer.
const FINANCE_SHELL = ["/js/finance/money.js?release=20261205-aeris-ds-recharge"];
const TASK27_SHELL = ["/js/account/security-center.js?release=20261205-aeris-ds-recharge", "/js/account/policy-page.js?release=20261205-aeris-ds-recharge", "/js/account/policy-version.js?release=20261205-aeris-ds-recharge", "/js/account/password-policy.js?release=20261205-aeris-ds-recharge", "/js/account/password-fields.js?release=20261205-aeris-ds-recharge"];

const REQUIRED_SHELL = [...CORE_SHELL, ...TASK26_SHELL, ...FINANCE_SHELL, ...TASK27_SHELL];
const INSTALL_SHELL = REQUIRED_SHELL;
// Canonical UTF-8 hashes bind the current S0 shell plus Task27 additions.
const TASK26_INTEGRITY = Object.freeze({
  "/": "32584bc475310d32e1f563d1f999ced9c0864298bf9690856a7b799d1722fde4",
  "/index.html": "32584bc475310d32e1f563d1f999ced9c0864298bf9690856a7b799d1722fde4",
  "/styles.css?release=20261205-aeris-ds-recharge": "2ff3d395eb27b4f61c1265008e234cea214d9747da637a42454ba7114d9f4910",
  "/product-ui.css?release=20261205-aeris-ds-recharge": "bb0e2293c3efd9cae84dd2386a2ddd39fd156051110d9f9c1725f0f5df6dc34c",
  "/design-system.css?release=20261205-aeris-ds-recharge": "1cdb62d8d4601c591713d04ebe9912fbbe0f4a1a975201f505dee007538b6142",
  "/public-experience.css?release=20261205-aeris-ds-recharge": "fad78aa4759e13c19050dcd88f98c4126e3b36c3e0d26e5181da8ec6bcf6fead",
  "/workspace-experience.css?release=20261205-aeris-ds-recharge": "713896d0d192154aadeee6278fd7fd216dfb1e46a96a4c84c580044f09e422ae",
  "/spatial-experience.css?release=20261205-aeris-ds-recharge": "86fc2f09c091194f535012c78b0a00482156e947a4814c19267b2dc3d1845648",
  "/changelog.js?release=20261205-aeris-ds-recharge": "7b41b630ed52d121e89250f831793626b6830c20ef4b8158cb1c66a4f6c04b32",
  "/learning-sync.js?release=20261205-aeris-ds-recharge": "74ced24b8dab7c8ad16dc6b4b68ff81a89e968d18a607bbba6b066a8bee7727d",
  "/app.js?release=20261205-aeris-ds-recharge": "a99197dcd69e345454b85a96ac512b36ff5e55d7e591854ca487d96f65966c0b",
  "/js/core/api.js?release=20261205-aeris-ds-recharge": "bc92507436482b0fc6b7a581d9250d61f336e9c8ec34cbf0598c765ce248053e",
  "/js/core/changelog.js?release=20261205-aeris-ds-recharge": "6cee6d221a6875ac55c82692acd8af7d01e6f244e728dd15f49782733fbc7976",
  "/js/core/capabilities.js?release=20261205-aeris-ds-recharge": "01a07b545f76a18aa05b1c98589b093f0c4a30597d4acd5a7efc5c9ec1ef2b56",
  "/js/core/config.js?release=20261205-aeris-ds-recharge": "24d0144df2e2e2be083dd8885d1c6900a22338ca07f30e2a86c3456c1e2498b9",
  "/js/core/router.js?release=20261205-aeris-ds-recharge": "40389e4002b4011fec70ce34a2e514505c4329cc3167f167077647c44b1f1300",
  "/js/core/session.js?release=20261205-aeris-ds-recharge": "a9bafa3d01c098c78469cafe895fe9788f67f7baea7554322c20a5136d981909",
  "/js/core/storage.js?release=20261205-aeris-ds-recharge": "6dc0175f5f17ad2dc4ff7cb73065b8840062b51f80ffaf32151df059e5cb1200",
  "/js/core/ui.js?release=20261205-aeris-ds-recharge": "f1aa7f2bb9036fa4ce1c38699ccce99800542bec7ef911da790588fdab80482a",
  "/js/core/design-system.js?release=20261205-aeris-ds-recharge": "0c9ea4a5c218ed40fb19fc5fc717c4bc3885c12df6f5ed9cba4c9e433b9dbd5a",
  "/js/core/public-ui-policy.js?release=20261205-aeris-ds-recharge": "0ba84e2ad06a282b2805d8eb5886c6fb2779439adb95a2a4d79ea4027898f823",
  "/js/core/download.js?release=20261205-aeris-ds-recharge": "74f6e124985edae142f0d636f07e25711e74ad2bd738a449ec5f20f82882c0fe",
  "/js/core/perf.js?release=20261205-aeris-ds-recharge": "add801f4828b3de5510cab3aa278b388ebbfe63ab940afeeb7de0954b4d58779",
  "/js/core/motion.js?release=20261205-aeris-ds-recharge": "b6764808099dd0c76ad6763f95e613dc0bf4935b9d6aa76769263bb5881e76d6",
  "/js/core/keyed-list.js?release=20261205-aeris-ds-recharge": "6ce5b70694515be17c058049e57985b6a2d9917f0840e2676a722883e0dcc133",
  "/js/core/public-experience.js?release=20261205-aeris-ds-recharge": "768ffd7172d9320ff400d332392f888a81aa48409d3e73095c2d270752abb601",
  "/js/finance/app.js?release=20261205-aeris-ds-recharge": "b9862cb26b5582a5510c26a3324258faa4e948ae26a571ad9a2335d421afa041",
  "/js/finance/candidates.js?release=20261205-aeris-ds-recharge": "9200b03f03bb6776183e62abd9a812b4f89738801233ec2fd6404d7b7f713310",
  "/js/finance/disclosure.js?release=20261205-aeris-ds-recharge": "b4032c25e57ec04b72d4d5141e5a857dd6e96e34e9cb5edc1526f3e5640a2c62",
  "/js/finance/notification-ledger.js?release=20261205-aeris-ds-recharge": "9c25fec579c578af82b5d996679c5ee6f1ecf83902e5346e9963c995d22aacd5",
  "/js/transfer/app.js?release=20261205-aeris-ds-recharge": "84dffe39eb183ffcc871d055ea7289bd9cde5189da1ea0571010855af1a93ea1",
  "/js/transfer/updates.js?release=20261205-aeris-ds-recharge": "cc1dd699f5587366f72fa0e3dbc49d308685a3e44f69f5bd4f9a9bf8b863167a",
  "/js/language/achievements.js?release=20261205-aeris-ds-recharge": "175d2acb9fae05299b3b531deefe6a107cd45a08126d4f2a529b7265b4c860bf",
  "/js/language/history.js?release=20261205-aeris-ds-recharge": "6383b4462a655e416065bb80ce7761a778aa8460f9f0d58a24ea7dc5a9b701c0",
  "/js/language/pdf.js?release=20261205-aeris-ds-recharge": "59662916aade5334b395563d903780e757d714c36bc6dd0a48a3bb24fb5a17eb",
  "/js/language/mastery.js?release=20261205-aeris-ds-recharge": "62f3fb13ad37f9a57ac77ddf04d8bc76454ab3713527d9278c428ac7fbf8a347",
  "/js/language/mastery-state.js?release=20261205-aeris-ds-recharge": "94dc4e4c9253a9d0fa8aed57ec81b3029926dd8642eec7b3edbbc5808edca478",
  "/js/language/mastery-journal.js?release=20261205-aeris-ds-recharge": "256f00825f177c53a1f66a507fde3090eecc9792467e61a59063772d41a824a2",
  "/js/language/quiz.js?release=20261205-aeris-ds-recharge": "cd4546dc7e48876bac503c49e259267bde99b79ab0cf5565cb917c1ed031e3b0",
  "/js/language/speech.js?release=20261205-aeris-ds-recharge": "a6c7ab6b03d7e8499abef932670e18e013f0e65cb1a4cf6192e67fe50541bf6c",
  "/js/language/speech-rate.js?release=20261205-aeris-ds-recharge": "375d7100787d437854bfae0496783ecabbc65781c351cbe70f1edf272021cf48",
  "/js/language/sync-adapter.js?release=20261205-aeris-ds-recharge": "b0d68295de9e70948780801e4ff99d9351d3e935438b2b928692d3bd1e47747d",
  "/js/language/wrong-book.js?release=20261205-aeris-ds-recharge": "c974ba1e8025b462721d17d54bc26789c1bfbc79bf81feda0c8c1e5fb3b1d3d0",
  "/js/membership/account.js?release=20261205-aeris-ds-recharge": "1de5cf231066ad8f8b34607656357699f1ee30b53f7f81e697dc84547b2d3d8c",
  "/js/membership/plans.js?release=20261205-aeris-ds-recharge": "3636e0bb273f9fb0443c97d0cac48d04d96d1252140cd174cf7661b6e2a5337a",
  "/js/membership/recharge.js?release=20261205-aeris-ds-recharge": "b2e04cb1a4fdd788f3f5157a5924479389bb93ce4d382c05d525052448508c57",
  "/js/admin/formatters.js?release=20261205-aeris-ds-recharge": "a9f836b1649a721af2df7d8d9100e10ebfc3cd5563d8de967db8178eca4f5ca9",
  "/tools.js?release=20261205-aeris-ds-recharge": "1685214a333a09e40418b5c9d2c7983cc2b2b981a0efbb115371d2fe2fe91a8c",
  "/js/tools/catalog.js?release=20261205-aeris-ds-recharge": "0bd0445f4cf9f8bee49e84c887d484d6a23287eba47ed0d26829ea133b8f65f7",
  "/js/tools/file.js?release=20261205-aeris-ds-recharge": "85d036ddfa11d4ab404ed9540679faef435ff44b9e9f53b1b0594ce43df73523",
  "/js/tools/image.js?release=20261205-aeris-ds-recharge": "9aac9420cf7f008308b09993d9b50671ad713be064ea1579cba3b054a2cfe7e9",
  "/js/tools/random.js?release=20261205-aeris-ds-recharge": "5e3ab30d9a0d1bcf84879f8518b40304f960da5a20c7352ebac27a74cb5e1439",
  "/js/tools/runner.js?release=20261205-aeris-ds-recharge": "b0f0370cbb72b57b082016dc67802688652e08816a8c7a134538db2bdd123220",
  "/js/tools/temporary.js?release=20261205-aeris-ds-recharge": "00d807346ed025da0618c1da40c1973b613782660d888c6c12286a48ea310fa2",
  "/js/tools/text.js?release=20261205-aeris-ds-recharge": "ff916fb157c2747256deb58b4348fa638b71aa87301e4882af773c1e9c83592b",
  "/workflows.js?release=20261205-aeris-ds-recharge": "40171be8fc5441cd0e1d19872197a4a83693c52cf5dbd6231c0aea2ae2220bf2",
  "/vendor/qrcode.js?v=2.0.4": "79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c",
  "/vendor/opencc-st-characters.txt": "81c27e6364fd164181276197b9215cf95f7f12a050aa207375248a5badf8d6fc",
  "/vendor/opencc-ts-characters.txt": "737c21c66f55a419dd6956cb3089476cdefc5a36877452631617696df1e5d925",
  "/manifest.webmanifest?release=20261205-aeris-ds-recharge": "27bf1b56cc0927aa3a62940127a29cefd0a861e01a9810eb7bf8d58c2e73ce5f",
  "/js/core/feature-flags.js?release=20261205-aeris-ds-recharge": "33a3532205694046828bf3142b3bb46f396cf7691eb42f739706cc633556e60f",
  "/js/core/feature-console.js?release=20261205-aeris-ds-recharge": "c46c69849dc30d5805ccba99cdc26baa1525be51ca7e1934edf713b8fced7a7c",
  "/js/core/startup.js?release=20261205-aeris-ds-recharge": "3b3fe2af83847cc6eb6357f29e5fa613b27936eca9c68d4630c4fcb99ceceb42",
  "/js/core/home-widget-layout.js?release=20261205-aeris-ds-recharge": "a8d6f280fb30cbff8e5ef1f2432d799c2f7318facdbb1f6437e5c780b88df052",
  "/js/core/home-widgets.js?release=20261205-aeris-ds-recharge": "5540af3bd690bcf9d6e961109c0b6871d4152d4e30466dc2d9ef51eb63140345",
  "/js/core/home-widget-data.js?release=20261205-aeris-ds-recharge": "091b780ae73f8bae9a66387273974307ba5cfcaecf784d59de9b4dc6f1824f0c",
  "/js/transfer/upload-part.js?release=20261205-aeris-ds-recharge": "82fd99b7b2afa44d2d6f768dae44eb0c445e87583789d49ab12322c4b137b7a4",
  "/js/core/lazy-controller.js?release=20261205-aeris-ds-recharge": "5baddd29157f65e032a333f4192abd20ccb4512df713d4afe948b281df387637",
  "/js/core/parked-rows.js?release=20261205-aeris-ds-recharge": "dba6e9fe3ee28d55727cc3bb80edeb6b9ba421021efbc4aaa03995f75d3b2c10",
  "/js/core/dashboard.js?release=20261205-aeris-ds-recharge": "d19ed57668444ec374a6f208661180904f1c6832d3ef03b301efe41befd4b985",
  "/js/finance/format.js?release=20261205-aeris-ds-recharge": "0c4d822518ee1587058e219a3230240193657379d454eeed847d847a06aa26a3",
  "/js/tools/digest-worker.js?release=20261205-aeris-ds-recharge": "b1fe30dc1bdb19401fd1fb3752a221fbfd6d5f12713bd62e85b6c5e80d721b91",
  "/js/language/wrong-review.js?release=20261205-aeris-ds-recharge": "d77ec0816756cf4a65a7c4f804ea80d6c17aee4757524bcee7ba2aca558c3a25",
  "/js/language/wrong-review-sync.js?release=20261205-aeris-ds-recharge": "5b8af2ad8e18ebeb76d210b353dce019175e5f537e3b5d151b9c52125882412d",
  "/js/finance/money.js?release=20261205-aeris-ds-recharge": "f1172d6c74835784bd1a6629d48c1884f46c14d9825f9f8308a07d3542214277",
  "/js/account/security-center.js?release=20261205-aeris-ds-recharge": "959c0af3509c94a50a736ecafb4028e8177b3a5a16d0dbf48bcaba9da807f8ca",
  "/js/account/policy-page.js?release=20261205-aeris-ds-recharge": "7d54511a956995afc6065f27ccac275dfb6657b3040f51d51ea4d8b8334562da",
  "/js/account/policy-version.js?release=20261205-aeris-ds-recharge": "601fb007c886c38a71c45afc216e79a9923c86ccd7883c26316e638767c8323e",
  "/js/account/password-policy.js?release=20261205-aeris-ds-recharge": "aa39ef05e893d18804e712ba56412001d57bcf2d36c6a1f545337cfa809a4edc",
  "/js/account/password-fields.js?release=20261205-aeris-ds-recharge": "d3a69073602e75b0ddb8521454cd89bb14cd3c747170df17a1544bd4cbf49505"
});
const PUBLICATION_HASH = "0e9b93303d572fdf1d8e5754d7d4d18b1472781083f651bc9544d0cd6b6ab592";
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
