import { cloudMiddleware } from "./_lib/cloudflare-foundation.mjs";

import { retiredWorker } from "./_lib/domain-transition.mjs";
import { hasHop, restoreLegacy } from "./_lib/domain-gateway.mjs";

export async function onRequest(context) {
  if (hasHop(context.request)) {
    const request = await restoreLegacy(context.request, context.env);
    if (!request) return new Response(null, {status: 403, headers: {"Cache-Control":"no-store"}});
    return cloudMiddleware({...context, request, next: () => context.next(request)});
  }
  return retiredWorker(context.request) || cloudMiddleware(context);
}
