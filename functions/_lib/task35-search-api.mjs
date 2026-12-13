import {
  apiError,
  classifyCloudError,
  enforceD1RateLimit,
  featureFlags,
  jsonResponse,
} from "./cloudflare-foundation.mjs";
import { resolveTask12Account } from "./task12-auth.mjs";
import { enrichAccountWithTask13 } from "./task13-service.mjs";
import {
  SEARCH_RANGES,
  SEARCH_SORTS,
  SEARCH_TYPES,
  Task35SearchError,
  searchUserBusinessData,
} from "./task35-search.mjs";

const SEARCH_ROUTE = "GET /api/search";
const ALLOWED_PARAMS = new Set(["q", "type", "range", "sort", "limit"]);

function parseSearchParams(url) {
  for (const key of url.searchParams.keys()) {
    if (!ALLOWED_PARAMS.has(key) || url.searchParams.getAll(key).length > 1) {
      throw new Task35SearchError("搜索参数无效", 400, "search_invalid_input");
    }
  }
  const q = String(url.searchParams.get("q") || "");
  const type = String(url.searchParams.get("type") || "all").trim().toLowerCase();
  const range = String(url.searchParams.get("range") || "all").trim().toLowerCase();
  const sort = String(url.searchParams.get("sort") || "relevance").trim().toLowerCase();
  const limitRaw = url.searchParams.get("limit");
  const limit = limitRaw ? Number.parseInt(limitRaw, 10) : 24;
  if (!SEARCH_TYPES.includes(type)) throw new Task35SearchError("搜索类型无效", 400, "search_type_invalid");
  if (!SEARCH_RANGES.includes(range)) throw new Task35SearchError("时间范围无效", 400, "search_range_invalid");
  if (!SEARCH_SORTS.includes(sort)) throw new Task35SearchError("排序方式无效", 400, "search_sort_invalid");
  if (limitRaw && (!Number.isInteger(limit) || limit < 1 || limit > 40)) {
    throw new Task35SearchError("返回条数范围无效", 400, "search_limit_invalid");
  }
  return { q, type, range, sort, limit };
}

export async function handleTask35SearchRequest(context) {
  const url = new URL(context.request.url);
  if (url.pathname !== SEARCH_ROUTE.slice(4)) return null;
  const requestId = context.data?.requestId || "";
  const method = context.request.method.toUpperCase();
  if (method !== "GET" && method !== "HEAD") {
    return apiError("method_not_allowed", "仅支持 GET 请求", 405, requestId, { headers: { Allow: "GET, HEAD" } });
  }
  const flags = featureFlags(context.env);
  if (!flags.cloudFoundation || !flags.cloudReads || !flags.task12CloudAccounts) {
    return apiError("search_unavailable", "云端统一搜索服务暂不可用", 503, requestId, { retryable: true });
  }
  try {
    const auth = await resolveTask12Account(context, { touch: false });
    if (!auth.authenticated) {
      return apiError(auth.code || "authentication_required", "请先登录后搜索账户业务数据", auth.status || 401, requestId);
    }
    const db = context.env.WYJ_DB;
    const actor = await enrichAccountWithTask13(db, auth.account);
    const rate = await enforceD1RateLimit(context, {
      enabled: flags.d1RateLimit,
      limit: 120,
      windowSeconds: 60,
      scope: "task35:GET:/api/search",
      subject: actor.id,
    });
    if (!rate.allowed) {
      return apiError("search_rate_limited", "搜索请求过于频繁，请稍后重试", 429, requestId, {
        retryable: true,
        headers: { "Retry-After": String(rate.retryAfter || 60) },
      });
    }
    const params = parseSearchParams(url);
    const locale = context.request.headers.get("X-Aeris-Display-Language");
    const result = await searchUserBusinessData(db, actor, { ...params, locale });
    return jsonResponse(result, 200, requestId, {
      "Cache-Control": "no-store",
    });
  } catch (error) {
    if (error instanceof Task35SearchError) {
      return apiError(error.code, error.message, error.status, requestId, { retryable: error.retryable });
    }
    const classified = classifyCloudError(error);
    return apiError(classified.code, classified.message, classified.status, requestId, { retryable: classified.retryable });
  }
}
