# Aeris V6.3 — Task 50 SEO 与搜索引擎索引验证（SEO_VERIFICATION）

## 1. SEO 实现机制
1. **边缘真实 SSR（非空壳客户端渲染）**：
   - `functions/_middleware.js` → `seo-ssr.mjs` 对 `/u/:handle`、`/u/:handle/blog`、`/u/:handle/blog/:slug` 请求加载 `HTMLRewriter` 转换，通过 `functions/_lib/task50-ssr.mjs` 在 HTML 内直出 `#publicProfilePage` 正文（显示 `is-visible`/移除 `hidden` 并标记 `data-ssr-hydrated="true"`）、`<title>`、`<meta name="description">`、`<link rel="canonical">`、Open Graph (`og:title`/`og:description`/`og:type`/`og:url`/`og:image`) 与 JSON-LD（`ProfilePage` / `CollectionPage` / `BlogPosting` 含 `datePublished` 与 `dateModified`）。
2. **收录控制与访问控制的严格分离**：
   - **允许收录条件**：`WYJ_ENVIRONMENT === 'production'` 且用户显式开启 `is_public = 1` 与 `allow_search_index = 1`；文章需为 `status = 'published'`、`visibility = 'public'`、`moderation_status = 'active'` 且单篇 `allow_search_index = 1`。
   - **禁止索引（仍可凭证/链接访问）**：`unlisted`（不公开列出）文章及作者主动关闭索引的内容统一输出 `<meta name="robots" content="noindex, nofollow, noarchive, nosnippet" />` 与响应头 `X-Robots-Tag: noindex, nofollow, noarchive, nosnippet`，且严格排除出 `/sitemap.xml`、公开文章列表与 `/u/:handle/rss.xml`。
   - **禁止访问（非仅依赖 noindex）**：`is_public = 0`（默认关闭主页）、`draft`、`private`、`withdrawn`、`deleted` 及管理员下架内容直接返回 **HTTP 404**，不提供正文数据及媒体读取权限。
   - **更名旧链接跳转**：旧 `handle` 在 30 天保留期内如原用户主页仍保持公开，SSR 返回 **HTTP 302** 重定向至规范新 URL 并附带 `X-Robots-Tag: noindex`。
3. **增量 Sitemap 与作者 RSS**：
   - `functions/sitemap.xml.js` 调用 `listIndexableSitemapEntries` 动态合并仅满足全量公开且允许索引条件的主页与文章地址。
   - `/u/:handle/rss.xml` 仅当 `is_public = 1` 且 `show_rss = 1` 时输出规范 XML（强制 `WHERE status = 'published' AND visibility = 'public' AND moderation_status = 'active'`），零第三方大型库依赖。

## 2. 验证证据摘要
- **`test_task50_profile_js.mjs` PASS 4**：验证动态 `sitemap.xml` 包含 `/u/alice-dev` 与 `/u/alice-dev/blog/cf-arch-notes`，并严格排除 `unlisted-secret`、`private-diary`、`public-noindex`；验证 `rss.xml` 排除未发布草稿更改、`unlisted` 与 `private`。
- **`browser-e2e.mjs` PASS 2**：在 `wrangler pages dev`（真实 Edge `HTMLRewriter`）下直接 `fetch` 验证：
  - `/u/e2e-alice` 与 `/u/e2e-alice/blog/edge-ssr-pipeline` 首屏 HTML 直出完整标题、简介与正文章节且不含未发布草稿；
  - `/u/e2e-alice/blog/unlisted-e2e` 返回 `200` 且携带 `X-Robots-Tag: noindex`；
  - `/u/e2e-alice/blog/private-e2e` 返回 `404`。
- **Preview 验收（`58398eea.thewyj-task50-preview.pages.dev`）**：验证 Preview 非生产环境全站正确输出 `noindex` 防止预览站点被收录，同时公开页 SSR、RSS 与非公开 404 状态准确无误。
