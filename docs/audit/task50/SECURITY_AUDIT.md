# Aeris V6.3 — Task 50 专项安全与隐私审计（SECURITY_AUDIT）

## 1. 安全控制矩阵与验证结论

| 威胁类别 | 实现防护措施 | 自动化验证位置 |
| --- | --- | --- |
| XSS / 恶意 Markdown / HTML 注入 | `js/profile/markdown.js` 全量 HTML 转义、零原始标签透传、禁用 `javascript:`/`vbscript:`/`data:text/html` 及不安全属性；支持平衡括号链接；CSP 维持 `script-src 'self'` 与 `img-src 'self' data: blob:` 不放宽 | `test_task50_profile_js.mjs` PASS 1、`browser-e2e.mjs` PASS 2 |
| SSRF 与访客 IP 追踪像素泄露 | `sanitizeImageSrc` 在 SSR 与客户端双重限制图片 `src` 仅允许同源 `/api/public-media/...` 与 `/assets/...`（编辑器本地预览允许 `blob:`），外链图片降级为带 `rel="noopener noreferrer nofollow ugc"` 的外链，禁止加载第三方图片 | `test_task50_profile_js.mjs` PASS 1 |
| CSRF 跨站请求伪造 | 所有非 GET/HEAD 接口通过 `sameOriginResult(context.request)` 拒绝跨源变更，返回 `403 cross_origin_rejected` | `test_task50_profile_js.mjs` PASS 2 |
| IDOR / 越权读写删 | 所有创作者写删改查均以 `WHERE id = ?1 AND user_id = ?2` 为条件绑定当前认证账户；跨账户访问文章与媒体均返回 `404`；跨账户媒体引用校验 `user_id` 归属返回 `403` | `test_task50_profile_js.mjs` PASS 4、`preview-acceptance.mjs` |
| 草稿泄露与未发布更改暴露 | `draft_*` 与 `published_*` 独立存储；未发布编辑置位 `has_unpublished_changes = 1`，公开 API 与 SSR 严格只读 `published_*` 与 `status = 'published'` | `test_task50_profile_js.mjs` PASS 4、`browser-e2e.mjs` PASS 1/2 |
| 私有/撤回媒体残留访问 | R2 Bucket 不对外公开，媒体通过 `/api/public-media/:id` 动态鉴权；绑定草稿、私密/已撤回/已删除/被下架文章或关闭主页后，公开与非所有者访问立即 `404` 并下发 `Cache-Control: private, no-store` | `test_task50_profile_js.mjs` PASS 3/5、`preview-acceptance.mjs` |
| 图片上传攻击（伪装扩展/SVG XSS/解压炸弹） | 服务端魔数校验仅放行 PNG/JPEG/WebP/GIF，拒绝 SVG/HTML 伪装字节流；解析文件头尺寸强制 `width, height <= 8192` 且总像素 `<= 40,000,000` 并限制单图体积与账户总量 | `test_task50_profile_js.mjs` PASS 3 |
| 个人身份 PII 泄露 | `task50_profiles.handle` 与 `task12_users.username`（登录用户名/邮箱/内部 ID）物理分离；公开接口及 SSR 严格仅投影授权的公开字段 | `test_task50_profile_js.mjs` PASS 2、`preview-acceptance.mjs` |
| 用户名冒用、路径冲突与滥用 | `RESERVED_HANDLES` 禁用系统路径及保留词（如 `admin`/`api`/`login`/`study`/`profile`/`__` 等），拒绝 `admin-*` 前缀，3–32 位格式规范化、唯一约束与 7 天改名冷却 | `test_task50_profile_js.mjs` PASS 2/6 |
| 并发冲突与重复提交 | 新建与发布接入 Task 33 幂等表；编辑与发布携带 `expected_revision` 在数据库 `WHERE revision = ?` 原子校验并返还 `409 Conflict` | `test_task50_profile_js.mjs` PASS 4 |
| PWA 缓存与多账户草稿污染 | `sw.js` `fetch` 监听强制跳过 `/u` 及 `/u/` 路由；本地离线草稿键携带 `accountId`，切换账户与登出调用 `clearAccountProfileDrafts` 清空上一账户草稿 | `sw.js`、`browser-e2e.mjs` PASS 3 |
| 管理员权限边界与审计 | `/api/admin/public-content/*` 强制校验管理员角色，且只返回举报记录及已公开字段，不开放读取他人私密草稿；下架/恢复强制必填理由并记录至 `task50_audit_logs` | `test_task50_profile_js.mjs` PASS 5 |
| 账户注销与隐私擦除 | Task 30 `executeAccountClosureSteps` 与 `runPrivacyRetentionCleanup` 同步销毁用户在 `task50_*` 表及 R2 的全部内容与媒体文件 | `test:task30` (10/10 PASS)、`test_task50_profile_js.mjs` PASS 6 |
