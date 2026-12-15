import { buildSitemapXml, isProductionSeo, NOINDEX_DIRECTIVE } from "./_lib/seo-manifest.mjs";
import { listIndexableSitemapEntries } from "./_lib/task50-profile-service.mjs";

export async function onRequest(context) {
  const method = context.request.method.toUpperCase();
  if (method !== "GET" && method !== "HEAD") {
    return new Response("Method Not Allowed", {
      status: 405,
      headers: { Allow: "GET, HEAD", "X-Robots-Tag": NOINDEX_DIRECTIVE },
    });
  }
  const prod = isProductionSeo(context.request, context.env);
  let dynamicEntries = [];
  if (context.env?.WYJ_DB) {
    dynamicEntries = await listIndexableSitemapEntries(context.env.WYJ_DB).catch(() => []);
  }
  const body = buildSitemapXml(dynamicEntries);
  const headers = new Headers({
    "Content-Type": "application/xml; charset=utf-8",
    "Cache-Control": prod ? "public, max-age=300" : "no-store",
  });
  if (!prod) {
    headers.set("X-Robots-Tag", NOINDEX_DIRECTIVE);
  }
  return new Response(method === "HEAD" ? null : body, { status: 200, headers });
}
