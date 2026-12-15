# Aeris V6.3 — Task 50 风险清单与非破坏性回滚方案（RISKS_AND_ROLLBACK）

## 1. 风险评估与缓解现状
| 风险项 | 等级 | 缓解策略 | 剩余状态 |
| --- | --- | --- | --- |
| 公开页渲染引入 XSS / 危险外链 | 高 | `js/profile/markdown.js` 零 HTML 透传、禁止外链图片与 `javascript:`/`vbscript:`，严格沿用 `_headers` 的 `script-src 'self'` 与 `img-src 'self' data: blob:` | 已关闭 |
| 非公开内容被缓存或误索引 | 高 | 非公开/未公开/预览请求强制 `Cache-Control: private, no-store` 与 `X-Robots-Tag: noindex, nofollow, noarchive, nosnippet`；`sw.js` 绕过 `/u/*`；SSR/API/Sitemap/RSS 四层统一校验 | 已关闭 |
| 用户误开启公开主页泄漏隐私 | 高 | 默认关闭 (`is_public=0`)，开启需明确勾选二次确认 (`confirm_public=true`)，`handle` 与账户用户名/邮箱/内部 ID 分离 | 已关闭 |
| 无限制写文章与图床造成 R2/D1 成本失控 | 中 | `task50_quota_config` 限额（`free` 50篇/100图/50MiB/日限20篇）、单图体积/像素上界及 Task 32 用量记录、孤立媒体清理 | 已缓解 |
| 生产库迁移后回滚需求 | 低 | `0067_task50_public_profile_blog.sql` 全为新建 `task50_*` 表，不修改任何现有业务表结构或旧数据 | 已控制 |

## 2. 非破坏性应急降级与回滚方案
1. **秒级功能熔断（无需改代码或回滚数据库）**：
   - 将 Cloudflare Pages 环境变量 `TASK50_PUBLIC_PROFILE_ENABLED` 设为 `"false"`（或在运行配置移除开启标志）：
     - `/api/profile/*`、`/api/public/*`、`/api/public-media/:id`、`/api/admin/public-content/*` 立即返回 `503 public_profile_disabled`；
     - `/u/*` 公开 SSR 停止向外暴露用户数据，`sitemap.xml` 与 `rss.xml` 停止输出用户公开条目；
     - 已写入的 `task50_*` 数据完整保存在 D1 与 R2 中，零破坏且随时可重新恢复。
2. **代码发布版本回滚**：
   - 在 Cloudflare Pages 控制台将 Production 指针切回上一已验证部署 `5ab9a959-d2d9-4273-aea2-97393430630b`（`v2026.12.15.1`），同时因 `0067_task50_public_profile_blog.sql` 未改动既有 Task 11–49 任何表结构，旧版本代码可无损无缝继续运行。
3. **非破坏性数据清理（仅在确认永久下线时需要）**：
   - 本次不执行破坏性 `DROP TABLE` 操作以保障历史用户数据零丢失；如需单独清退异常数据，可通过管理下架接口或 `DROP TABLE IF EXISTS task50_audit_logs, task50_reports, task50_media, task50_posts, task50_handle_redirects, task50_profiles, task50_quota_config, task50_metadata;`（不涉及既有核心表）。
