// Maintenance Workers expose only GET /health. Schema probes must run after
// this check and must never trigger scheduled work.
export function isHealthRequest(request) {
  return request.method === "GET" && new URL(request.url).pathname === "/health";
}

export function healthResponse(service, env, fields = {}) {
  return Response.json({
    ok: true,
    service,
    environment: String(env?.WYJ_ENVIRONMENT || "development"),
    ...fields,
  }, { headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
}
