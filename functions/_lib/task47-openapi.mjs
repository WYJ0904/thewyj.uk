import { TASK47_API_VERSION, TASK47_SCOPES } from "./task47-api-tokens-model.mjs";

export function buildTask47OpenApiSpec(origin = "https://aeris.thewyj.uk") {
  const safeOrigin = String(origin || "https://aeris.thewyj.uk").replace(/\/+$/, "");
  return {
    openapi: "3.1.0",
    info: {
      title: "Aeris Read-Only Developer API",
      version: "1.0.0",
      description:
        "Scoped, read-only v1 API for low-sensitivity Aeris resources (tool catalog and personal tool favorites). Requires an Authorization: Bearer Personal Access Token created in the Aeris Developer Center. Cookies and URL query tokens are strictly rejected.",
      contact: {
        name: "Aeris Support",
        email: "support@thewyj.uk",
      },
    },
    servers: [
      {
        url: safeOrigin,
        description: "Current Aeris deployment",
      },
    ],
    security: [{ BearerAuth: [] }],
    paths: {
      "/api/v1/tools": {
        get: {
          operationId: "listPublicTools",
          summary: "List Aeris tool directory entries",
          description:
            "Returns the public, non-retired Aeris tool directory with localized titles and descriptions. Requires scope tools:read.",
          security: [{ BearerAuth: [] }],
          "x-required-scope": TASK47_SCOPES["tools:read"].scope,
          parameters: [
            {
              name: "X-Aeris-API-Version",
              in: "header",
              required: false,
              schema: { type: "string", enum: ["1", "v1"], default: TASK47_API_VERSION },
              description: "Optional API version negotiation header.",
            },
            {
              name: "lang",
              in: "query",
              required: false,
              schema: { type: "string", enum: ["zh-CN", "en", "ja"], default: "zh-CN" },
              description: "Response localization language for tool and category labels.",
            },
            {
              name: "category",
              in: "query",
              required: false,
              schema: { type: "string", enum: ["text", "file", "image", "random", "temporary"] },
              description: "Optional category slug filter.",
            },
            {
              name: "q",
              in: "query",
              required: false,
              schema: { type: "string", maxLength: 80 },
              description: "Optional case-insensitive keyword filter against tool id, name, and description.",
            },
            {
              name: "limit",
              in: "query",
              required: false,
              schema: { type: "integer", minimum: 1, maximum: 200, default: 120 },
              description: "Maximum number of tools to return.",
            },
          ],
          responses: {
            200: {
              description: "Tool directory listing",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ToolsResponse" },
                  example: {
                    ok: true,
                    api_version: "1",
                    lang: "en",
                    total: 1,
                    tools: [
                      {
                        id: "json-format",
                        category: "text",
                        category_name: "Text tools",
                        name: "JSON formatter",
                        description: "Validate and indent JSON for readability.",
                        web_path: "/tools/json-format",
                        execution_mode: "local",
                      },
                    ],
                  },
                },
              },
            },
            400: { $ref: "#/components/responses/ErrorResponse" },
            401: { $ref: "#/components/responses/ErrorResponse" },
            403: { $ref: "#/components/responses/ErrorResponse" },
            429: { $ref: "#/components/responses/RateLimitedResponse" },
            503: { $ref: "#/components/responses/ErrorResponse" },
          },
        },
      },
      "/api/v1/favorites": {
        get: {
          operationId: "listPersonalFavorites",
          summary: "List your favorited tools",
          description:
            "Returns the authenticated account's active favorited and pinned tool IDs (strictly tool_id and pinned). Requires scope favorites:read and active tools_access entitlement. Never exposes user_id, names, categories, paths, timestamps, saved tool configs, or recent history.",
          security: [{ BearerAuth: [] }],
          "x-required-scope": TASK47_SCOPES["favorites:read"].scope,
          parameters: [
            {
              name: "X-Aeris-API-Version",
              in: "header",
              required: false,
              schema: { type: "string", enum: ["1", "v1"], default: TASK47_API_VERSION },
            },
            {
              name: "lang",
              in: "query",
              required: false,
              schema: { type: "string", enum: ["zh-CN", "en", "ja"], default: "zh-CN" },
            },
            {
              name: "pinned_only",
              in: "query",
              required: false,
              schema: { type: "string", enum: ["true", "false"], default: "false" },
            },
          ],
          responses: {
            200: {
              description: "Account-scoped favorite tools",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/FavoritesResponse" },
                  example: {
                    ok: true,
                    api_version: "1",
                    lang: "en",
                    total: 1,
                    favorites: [
                      {
                        tool_id: "json-format",
                        pinned: true,
                      },
                    ],
                  },
                },
              },
            },
            400: { $ref: "#/components/responses/ErrorResponse" },
            401: { $ref: "#/components/responses/ErrorResponse" },
            403: { $ref: "#/components/responses/ErrorResponse" },
            429: { $ref: "#/components/responses/RateLimitedResponse" },
            503: { $ref: "#/components/responses/ErrorResponse" },
          },
        },
      },
      "/api/v1/openapi.json": {
        get: {
          operationId: "getOpenApiSpec",
          summary: "Get OpenAPI 3.1 specification",
          security: [],
          responses: {
            200: {
              description: "OpenAPI 3.1 JSON document",
              content: { "application/json": { schema: { type: "object" } } },
            },
          },
        },
      },
    },
    components: {
      securitySchemes: {
        BearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "aeris_pat",
          description: "Personal Access Token passed via Authorization: Bearer aeris_pat_...",
        },
      },
      responses: {
        ErrorResponse: {
          description: "Standard error response",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ApiError" },
            },
          },
        },
        RateLimitedResponse: {
          description: "Rate limit or daily quota exceeded",
          headers: {
            "Retry-After": {
              schema: { type: "integer" },
              description: "Seconds to wait before retrying.",
            },
          },
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ApiError" },
            },
          },
        },
      },
      schemas: {
        ToolEntry: {
          type: "object",
          required: ["id", "category", "category_name", "name", "description", "web_path", "execution_mode"],
          properties: {
            id: { type: "string" },
            category: { type: "string", enum: ["text", "file", "image", "random", "temporary"] },
            category_name: { type: "string" },
            name: { type: "string" },
            description: { type: "string" },
            web_path: { type: "string" },
            execution_mode: { type: "string", enum: ["local", "cloud"] },
          },
        },
        ToolsResponse: {
          type: "object",
          required: ["ok", "api_version", "lang", "total", "tools"],
          properties: {
            ok: { type: "boolean", const: true },
            api_version: { type: "string", const: "1" },
            lang: { type: "string", enum: ["zh-CN", "en", "ja"] },
            total: { type: "integer" },
            tools: { type: "array", items: { $ref: "#/components/schemas/ToolEntry" } },
            request_id: { type: "string" },
          },
        },
        FavoriteEntry: {
          type: "object",
          additionalProperties: false,
          required: ["tool_id", "pinned"],
          properties: {
            tool_id: { type: "string" },
            pinned: { type: "boolean" },
          },
        },
        FavoritesResponse: {
          type: "object",
          required: ["ok", "api_version", "lang", "total", "favorites"],
          properties: {
            ok: { type: "boolean", const: true },
            api_version: { type: "string", const: "1" },
            lang: { type: "string", enum: ["zh-CN", "en", "ja"] },
            total: { type: "integer" },
            favorites: { type: "array", items: { $ref: "#/components/schemas/FavoriteEntry" } },
            request_id: { type: "string" },
          },
        },
        ApiError: {
          type: "object",
          required: ["ok", "error", "code", "retryable"],
          properties: {
            ok: { type: "boolean", const: false },
            error: { type: "string" },
            code: { type: "string" },
            retryable: { type: "boolean" },
            request_id: { type: "string" },
          },
        },
      },
    },
  };
}

export function buildSyntheticSandboxPayload(endpoint = "tools", lang = "zh-CN") {
  const safeLang = ["zh-CN", "en", "ja"].includes(lang) ? lang : "zh-CN";
  if (endpoint === "favorites") {
    return {
      ok: true,
      sandbox: true,
      synthetic_only: true,
      api_version: TASK47_API_VERSION,
      lang: safeLang,
      total: 2,
      favorites: [
        {
          tool_id: "json-format",
          pinned: true,
        },
        {
          tool_id: "text-diff",
          pinned: false,
        },
      ],
    };
  }
  const sample = {
    "zh-CN": { cat: "文本处理工具箱", name: "JSON 格式化", desc: "校验并缩进 JSON，便于阅读和排查。" },
    en: { cat: "Text tools", name: "JSON formatter", desc: "Validate and indent JSON for readability." },
    ja: { cat: "テキストツール", name: "JSON 整形", desc: "JSON を検証し、インデントを付けて読みやすくします。" },
  }[safeLang];
  return {
    ok: true,
    sandbox: true,
    synthetic_only: true,
    api_version: TASK47_API_VERSION,
    lang: safeLang,
    total: 1,
    tools: [
      {
        id: "json-format",
        category: "text",
        category_name: sample.cat,
        name: sample.name,
        description: sample.desc,
        web_path: "/tools/json-format",
        execution_mode: "local",
      },
    ],
  };
}
