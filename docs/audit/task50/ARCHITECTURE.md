# Aeris V6.3 — Task 50 公开个人主页与轻量 Blog 架构说明（ARCHITECTURE）

## 1. 产品定位与边界
- **定位**：Aeris V6.3 正式核心模块（`/profile` 创作者工作台与 `/u/{handle}` 独立公开主页/轻量 Blog 阅读页），支持原创内容发布、草稿/发布隔离、隐私开关、独立 SEO 收录控制与 R2 私有媒体动态鉴权分发。
- **显式排除的社交功能**：按任务边界，本模块明确**不实现**好友关注、粉丝关系、社交动态 Feed、全站评论系统、私信系统、推荐信息流、广告投放系统及无关社区功能；也不提前实现 Task 51–61。

## 2. 既有能力复用清单
| 基础能力 | 来源模块 | 在 Task 50 中的复用方式 |
| --- | --- | --- |
| 账户与会话鉴权 | `functions/_lib/task12-auth.mjs` / `task12-model.mjs` | 创作者 API (`/api/profile/*`) 与治理 API (`/api/admin/public-content/*`) 会话识别与超管权限检查 |
| 会员档位与权益 | `functions/_lib/task13-service.mjs`、`task48-knowledge-service.mjs` | 复用 `enrichAccountWithTask13` 与 `resolveAccountQuotaTier`（`free` / `member_full` / `admin`），不修改既有价格或订阅定义 |
| 权益成本与计量 | `functions/_lib/task32-service.mjs` | 文章/媒体写入纳入 `recordMeteredUsage` 计量体系 |
| 安全存储与请求读取 | `functions/_lib/secure-file-policy.mjs`、`WYJ_STORAGE` R2 | 复用 `readBoundedBytes`、`readFileJson` 及私有前缀 R2 对象隔离 |
| 隐私注销与保留清理 | `functions/_lib/task30-privacy-service.mjs` | 在 `executeAccountClosureSteps` 与 `runPrivacyRetentionCleanup` 纳入 `task50_*` D1+R2 同步擦除 |
| 幂等键防重 | `functions/_lib/task33-idempotency.mjs` | 文章新建（`task50_post_create`）与发布（`task50_post_publish`）复用 `X-Idempotency-Key` 幂等保障 |
| SEO 与站点地图 | `functions/_lib/seo-manifest.mjs`、`seo-ssr.mjs`、`functions/sitemap.xml.js` | 复用 `HTMLRewriter` 边缘注入、`canonical`/`noindex`/OG 与动态增量 `sitemap.xml` |
| 国际化和交互体系 | `js/core/messages.js`、`js/core/locale.js`、`js/core/motion.js`、`js/core/router.js`、`js/core/api.js` | 三语（zh-CN / en / ja）文案、Toast、Modal、SPA 路由、自定义 HTTP 方法请求 |

## 3. 数据库架构（`cloudflare/migrations/0067_task50_public_profile_blog.sql`）
1. `task50_metadata`：存储 `schema_version = '1'` 状态标记。
2. `task50_quota_config`：按 `tier IN ('free', 'member_full', 'admin')` 配置文章数、图片数、总容量、单图大小与日发布限额。
3. `task50_profiles`：按 `user_id` 关联 `task12_users(id) ON DELETE CASCADE`，强制 `is_public DEFAULT 0`、`allow_search_index DEFAULT 0`，公开用户名 `handle`/`handle_normalized` 与登录用户名/邮箱/ID 严格隔离；包含细粒度公开开关与管理下架状态 `takedown_status`。
4. `task50_handle_redirects`：更名后旧 `old_handle_normalized` 保留 30 天跳转映射。
5. `task50_posts`：通过 `draft_*` 与 `published_*` 分列存储及 `has_unpublished_changes` 标记严格隔离草稿修改与线上版本；支持 `visibility` (`public`/`unlisted`/`private`)、`status` (`draft`/`published`/`withdrawn`/`deleted`)、置顶 `is_pinned` 与乐观锁 `revision`。
6. `task50_media`：记录 R2 私有对象键（`public-profiles/v1/{env}/{userId}/{mediaId}`）、真实解析宽高与 SHA-256、状态（`active`/`orphaned`/`deleted`）。
7. `task50_reports` 与 `task50_audit_logs`：轻量举报记录与公开内容创建/发布/下架/回复不可变审计流水。

## 4. 数据与渲染流转
- **创作者路径**：`/profile` 懒加载 `js/profile/app.js` 与 `js/profile/markdown.js` → 操作 `/api/profile/*`。
- **访客阅读与搜索引擎抓取路径**：请求 `/u/{handle}`、`/u/{handle}/blog`、`/u/{handle}/blog/{slug}` 时，由 `functions/_middleware.js` → `seo-ssr.mjs` → `handlePublicProfileSsr`（`functions/_lib/task50-ssr.mjs`）在 Cloudflare Edge 通过 `HTMLRewriter` 注入首屏 HTML、标题、描述、Canonical、`og:*`、JSON-LD 及 `robots/X-Robots-Tag` 策略；`/u/{handle}/rss.xml` 直接在边缘直出作者 RSS XML；前端在交互接管后可无缝响应站内导航与举报对话框。
