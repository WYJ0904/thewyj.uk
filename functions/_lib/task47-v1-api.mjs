import { apiError, jsonResponse } from "./cloudflare-foundation.mjs";
import {
  TASK47_API_VERSION,
  Task47Error,
  v1VersionHeaders,
} from "./task47-api-tokens-model.mjs";
import {
  authenticateAndAuthorizeV1Request,
  isDeveloperApiFeatureEnabled,
  recordTask47CallLog,
} from "./task47-api-tokens-service.mjs";
import { buildTask47OpenApiSpec } from "./task47-openapi.mjs";
import {
  PUBLIC_TOOL_CATALOG_BASE,
  PUBLIC_TOOL_MAP,
  VALID_TOOL_CATEGORIES,
  serializePublicTool,
} from "./task47-tools-catalog.mjs";

const ALLOWED_LANGS = new Set(["zh-CN", "en", "ja"]);
const V1_READ_ROUTES = new Map([
  ["/api/v1/tools", "tools:read"],
  ["/api/v1/favorites", "favorites:read"],
]);

function parseStrictQueryParams(searchParams, allowedKeys) {
  for (const key of searchParams.keys()) {
    if (!allowedKeys.has(key)) {
      throw new Task47Error(`不支持的查询参数: ${key}`, 400, "invalid_query_parameter");
    }
    if (searchParams.getAll(key).length > 1) {
      throw new Task47Error(`查询参数重复: ${key}`, 400, "invalid_query_parameter");
    }
  }
}

function parseLangParam(searchParams) {
  const raw = searchParams.get("lang");
  if (raw === null || raw === "") return "zh-CN";
  if (!ALLOWED_LANGS.has(raw)) {
    throw new Task47Error("lang 参数仅支持 zh-CN、en 或 ja", 400, "invalid_query_parameter");
  }
  return raw;
}

async function queryToolsCatalog(searchParams) {
  parseStrictQueryParams(searchParams, new Set(["lang", "category", "q", "limit"]));
  const lang = parseLangParam(searchParams);
  const category = searchParams.get("category") ?? "";
  if (category && !VALID_TOOL_CATEGORIES.includes(category)) {
    throw new Task47Error("category 参数无效", 400, "invalid_query_parameter");
  }
  const q = String(searchParams.get("q") || "").trim();
  if ([...q].length > 80) {
    throw new Task47Error("q 查询关键词不能超过 80 个字符", 400, "invalid_query_parameter");
  }
  const rawLimit = searchParams.get("limit");
  let limit = PUBLIC_TOOL_CATALOG_BASE.length;
  if (rawLimit !== null && rawLimit !== "") {
    if (!/^\d+$/.test(rawLimit)) {
      throw new Task47Error("limit 必须为正整数", 400, "invalid_query_parameter");
    }
    limit = Number.parseInt(rawLimit, 10);
    if (limit < 1 || limit > 200) {
      throw new Task47Error("limit 必须在 1 至 200 之间", 400, "invalid_query_parameter");
    }
  }

  const normalizedQ = q.toLocaleLowerCase();
  const tools = [];
  for (const item of PUBLIC_TOOL_CATALOG_BASE) {
    if (category && item.category !== category) continue;
    const serialized = serializePublicTool(item, lang);
    if (normalizedQ) {
      const hay = `${serialized.id} ${serialized.name} ${serialized.description} ${serialized.category_name}`.toLocaleLowerCase();
      if (!hay.includes(normalizedQ)) continue;
    }
    tools.push(serialized);
    if (tools.length >= limit) break;
  }

  return {
    ok: true,
    api_version: TASK47_API_VERSION,
    lang,
    total: tools.length,
    tools,
  };
}

async function queryPersonalFavorites(db, account, searchParams) {
  parseStrictQueryParams(searchParams, new Set(["lang", "pinned_only"]));
  const lang = parseLangParam(searchParams);
  const pinnedOnlyRaw = searchParams.get("pinned_only");
  if (pinnedOnlyRaw !== null && !["true", "false"].includes(pinnedOnlyRaw)) {
    throw new Task47Error("pinned_only 仅支持 true 或 false", 400, "invalid_query_parameter");
  }
  const pinnedOnly = pinnedOnlyRaw === "true";

  let rows = [];
  try {
    const sql = pinnedOnly
      ? `SELECT tool_id, pinned, created_at, updated_at
         FROM task15_tool_favorites
         WHERE user_id = ?1 AND pinned = 1
         ORDER BY updated_at DESC
         LIMIT 200`
      : `SELECT tool_id, pinned, created_at, updated_at
         FROM task15_tool_favorites
         WHERE user_id = ?1
         ORDER BY pinned DESC, updated_at DESC
         LIMIT 200`;
    const res = await db.prepare(sql).bind(account.id).all();
    rows = Array.isArray(res?.results) ? res.results : [];
  } catch (error) {
    if (/no such table:\s*task15_tool_favorites/i.test(String(error?.message || error || ""))) {
      rows = [];
    } else {
      throw error;
    }
  }

  const favorites = [];
  for (const row of rows) {
    const toolId = String(row.tool_id || "").trim();
    const base = PUBLIC_TOOL_MAP.get(toolId);
    if (!base) continue;
    const serialized = serializePublicTool(base, lang);
    favorites.push({
      tool_id: serialized.id,
      pinned: Boolean(row.pinned),
      tool_name: serialized.name,
      category: serialized.category,
      web_path: serialized.web_path,
      favorited_at: String(row.created_at || ""),
      updated_at: String(row.updated_at || ""),
    });
  }

  return {
    ok: true,
    api_version: TASK47_API_VERSION,
    lang,
    total: favorites.length,
    favorites,
  };
}

export async function handleTask47V1Request(context) {
  const url = new URL(context.request.url);
  const pathname = url.pathname;
  if (pathname !== "/api/v1" && !pathname.startsWith("/api/v1/")) return null;

  const requestId = context.data?.requestId || "";
  const method = context.request.method.toUpperCase();
  const startedAt = Date.now();

  if (pathname === "/api/v1/openapi.json") {
    if (!["GET", "HEAD"].includes(method)) {
      return apiError("method_not_allowed", "只读接口仅支持 GET 或 HEAD", 405, requestId, {
        headers: v1VersionHeaders({ Allow: "GET, HEAD" }),
      });
    }
    const feature = await isDeveloperApiFeatureEnabled(context.env, context.env?.WYJ_DB);
    if (!feature.enabled) {
      return apiError("developer_api_disabled", "开发者 API 当前未启用", 503, requestId, {
        headers: v1VersionHeaders(),
      });
    }
    parseStrictQueryParams(url.searchParams, new Set());
    const spec = buildTask47OpenApiSpec(url.origin);
    if (method === "HEAD") {
      return new Response(null, {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
          ...v1VersionHeaders(),
        },
      });
    }
    return jsonResponse(spec, 200, "", v1VersionHeaders());
  }

  const requiredScope = V1_READ_ROUTES.get(pathname);
  if (!requiredScope) {
    return apiError("api_route_not_found", "只读 API v1 路径不存在", 404, requestId, {
      headers: v1VersionHeaders(),
    });
  }

  if (!["GET", "HEAD"].includes(method)) {
    return apiError("method_not_allowed", "v1 API 当前仅提供只读 GET/HEAD 访问", 405, requestId, {
      headers: v1VersionHeaders({ Allow: "GET, HEAD" }),
    });
  }

  let authCtx = null;
  try {
    authCtx = await authenticateAndAuthorizeV1Request(context, requiredScope);
    const payload = pathname === "/api/v1/tools"
      ? await queryToolsCatalog(url.searchParams)
      : await queryPersonalFavorites(context.env.WYJ_DB, authCtx.account, url.searchParams);

    const latencyMs = Math.max(0, Date.now() - startedAt);
    await recordTask47CallLog(context.env.WYJ_DB, {
      ...authCtx.logBase,
      statusCode: 200,
      outcome: "ok",
      errorCode: "",
      latencyMs,
    });

    const headers = v1VersionHeaders(authCtx.quotaHeaders);
    if (method === "HEAD") {
      return new Response(null, {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
          ...headers,
        },
      });
    }
    return jsonResponse(payload, 200, requestId, headers);
  } catch (error) {
    if (error instanceof Task47Error) {
      if (authCtx?.logBase && error.status === 400) {
        await recordTask47CallLog(context.env.WYJ_DB, {
          ...authCtx.logBase,
          statusCode: error.status,
          outcome: "bad_request",
          errorCode: error.code,
          latencyMs: Math.max(0, Date.now() - startedAt),
        });
      }
      return apiError(error.code, error.message, error.status, requestId, {
        retryable: error.retryable,
        details: error.details,
        headers: v1VersionHeaders(error.headers || {}),
      });
    }
    console.error(JSON.stringify({
      event: "task47_v1_api_error",
      request_id: requestId,
      route: pathname,
      error_name: String(error?.name || "Error"),
    }));
    return apiError("developer_api_unavailable", "只读 API 服务暂不可用，请稍后重试", 503, requestId, {
      retryable: true,
      headers: v1VersionHeaders(),
    });
  }
}
