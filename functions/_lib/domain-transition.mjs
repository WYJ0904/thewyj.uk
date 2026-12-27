// Serve on the former origin only. Existing installations check /sw.js with their own release query.
export const oldSite = "https://thewyj.uk";
export const newSite = "https://aeris.thewyj.uk";

export const retirementScript = String.raw`"use strict";
self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil((async () => {
  // Stop the previous navigation fallback immediately, including existing tabs.
  // Leave all stores, pending work and publication caches intact for rollback.
  await self.clients.claim();
  await self.registration.unregister();
})()));
// No fetch handler. Neither a failed policy request nor an API call may become a cached SPA shell.
`;

export function retiredWorker(request) {
  const url = new URL(request.url);
  if (url.origin !== oldSite || url.pathname !== "/sw.js") return null;
  if (!["GET","HEAD"].includes(request.method)) return new Response(null,{status:405,headers:{Allow:"GET, HEAD"}});
  return new Response(request.method === "HEAD" ? null : retirementScript, {headers:{
    "Content-Type": "application/javascript; charset=utf-8",
    "Cache-Control": "no-store, no-transform, must-revalidate",
    "X-Content-Type-Options": "nosniff",
    "Service-Worker-Allowed": "/",
  }});
}
