# Aeris V6.3 — Task 50 测试与验收矩阵（TEST_MATRIX）

## A–H 专项验收映射表

| 验收组 | 验证项 | 实际执行测试载体 | 执行结果 |
| --- | --- | --- | --- |
| **A. 公开主页** | 默认关闭（`is_public=0`）、显式确认开启、用户名查重与冲突 `409`、保留词禁用、大小写规范化、未登录访客访问、关闭主页后立即 `404`、私人身份（登录名/ID）零泄露、改名 7 天冷却与旧名 302 重定向 | `local-backend/test_task50_profile_js.mjs` (PASS 2, 6)、`qa/task50/browser-e2e.mjs` (PASS 1, 2)、`qa/task50/preview-acceptance.mjs` | **PASS** |
| **B. Blog 生命周期** | 新建草稿、重复提交幂等（`X-Idempotency-Key`）、编辑与双栏/预览、正式发布、已发布文章修改草稿不泄露未发布内容、撤回发布、软删除回收站与恢复、彻底删除、分类/标签/置顶、多语文本与长文统计 | `local-backend/test_task50_profile_js.mjs` (PASS 1, 4, 5)、`qa/task50/browser-e2e.mjs` (PASS 1, 2) | **PASS** |
| **C. 权限隔离** | 未登录调用管理接口 `401`、跨源 CSRF 拒绝 `403`、账户 B 无法读写删改账户 A 文章（`404`）、`unlisted` 不进列表/RSS/Sitemap、`private` 与撤回文章直链返回 `404`、关闭主页后立即失效、非管理员被拒绝 `403` | `local-backend/test_task50_profile_js.mjs` (PASS 2, 4, 5)、`qa/task50/preview-acceptance.mjs` | **PASS** |
| **D. 图片与存储** | 1x1 PNG 上传与 R2 写入、伪造魔数/SVG XSS 拒绝（`400`）、超宽/超像素 PNG 头拒绝（`400`）、媒体容量与数量配额、预发布仅所有者 `?preview=1` 可读（他人/访客 `404`）、文章/主页公开后可访问、撤回/下架/删除后即时 `404`、孤立清理、`task30` 注销同步删除 R2 | `local-backend/test_task50_profile_js.mjs` (PASS 3, 5, 6)、`qa/task50/browser-e2e.mjs` (PASS 1, 4)、`qa/task50/preview-acceptance.mjs` | **PASS** |
| **E. SEO 与分发** | Edge `HTMLRewriter` 直出正文 HTML、Meta 描述、Canonical URL、OG 与 JSON-LD；动态 `sitemap.xml` 与 `/u/:handle/rss.xml` 仅含公开允许收录项，严格排除草稿/私密/不公开列出/已下架及禁止索引内容 | `local-backend/test_task50_profile_js.mjs` (PASS 4)、`qa/task50/browser-e2e.mjs` (PASS 2)、`qa/task50/preview-acceptance.mjs` | **PASS** |
| **F. UI 与交互** | `320px / 375px / 390px / 768px / 1024px / 1440px / 1920px` 响应式与 Light/Dark 双主题 0 横向溢出；`reduced-motion`；三语翻译；工具栏、撤回确认与同步状态提示；0 未捕获 `pageerror` | `qa/task50/browser-e2e.mjs` (PASS 4)、`local-backend/test_i08_global_polish.mjs` | **PASS** |
| **G. 离线与同步** | 编辑期间断网（`ctx.setOffline(true)`）本地 scoped 草稿留存、恢复联网自动重传与按钮状态反馈、账户登出后本地草稿清理隔离、Service Worker 跳过 `/u/*` | `qa/task50/browser-e2e.mjs` (PASS 3)、`qa/p07-release/sw-install.test.mjs` | **PASS** |
| **H. 全站回归** | Worker 编译 (`cf:check`)、模块依赖图 (`99` 文件 / `315` 导入)、存储契约 (`39` 键族)、功能审计 (`42` 路由 / `24` 流程)、静态站检查 (`test_static.py` `31/31`)、SW 安装测试 (`25/25`)、Python 全套后端测试 (`187` 项)、Task 26 学习与错题全套 (`12` 子套件)、Task 30 隐私擦除 (`10` 组)、Task 35 统一搜索、Task 49 系统课程、I05–I09 UI 回归 | 各命令实跑输出（见第 2 节汇总） | **PASS** |
| **硬件边界** | 实体 Android 真机设备端到端实测 | 本机无实体 Android 设备接入 | **PARTIAL（未在实体真机验证；Web/Chromium 视口覆盖完整）** |

## 已执行的命令实跑记录（本地 + 隔离 Preview）
1. `npm run cf:check` → Exit 0 (`✨ Compiled Worker successfully`)
2. `node scripts/check_js_module_graph.mjs` → Exit 0 (`99 files, 315 imports`)
3. `node scripts/check_storage_contract.mjs` → Exit 0 (`39 stable key families audited`)
4. `py -3 scripts/functional_audit_gate.py` → Exit 0 (`42 routes, 24 app flows, 104 tools, 51 tool modes, 7 checkbox controls, 12 workflow capabilities, 27 workflow flows`)
5. `py -3 scripts/repository_audit.py` → Exit 0 (`3389 tracked and candidate files checked`)
6. `npm run pages:stage` → Exit 0 (`.wrangler/pages-output`)
7. `py -3 -m unittest test_static.py` (`local-backend/`) → Exit 0 (`Ran 31 tests in 0.552s OK`)
8. `node --test qa/p07-release/sw-install.test.mjs` → Exit 0 (`25/25 pass`)
9. `node local-backend/test_task35_unified_search_js.mjs` → Exit 0 (`PASSED`)
10. `npm run test:task30` (`qa/task30/privacy-erasure.mjs`) → Exit 0 (`{"status":"PASS","checks":10}`)
11. `node local-backend/test_task50_profile_js.mjs` → Exit 0 (`PASS 1..6 ALL PASSED`)
12. `node qa/task50/browser-e2e.mjs` (串行运行，单组 `wrangler pages dev` + Headless Chrome) → Exit 0 (`PASS 1..4 ALL PASSED`)
13. `py -3 -m unittest discover -p "test_*.py"` (`local-backend/`) → Exit 0 (`Ran 187 tests in 108.700s OK`)
14. `node local-backend/test_task49_curriculum_js.mjs` → Exit 0 (`PASS`)
15. `npm run test:task26` → Exit 0 (`12` 子脚本全部通过)
16. `node local-backend/test_core_js.mjs`、`node local-backend/test_aeris_public_js.mjs`、`node --test local-backend/test_i05_workspace_shell.mjs local-backend/test_i06_module_experience.mjs local-backend/test_i08_global_polish.mjs local-backend/test_i09_system_feedback.mjs qa/p07-*` → 全部 Exit 0
17. `node qa/task50/preview-acceptance.mjs` against `https://24c70e4f.thewyj-task50-preview.pages.dev` → Exit 0 (`ALL PREVIEW ACCEPTANCE CHECKS PASSED (8 checks)`)
18. `TARGET_MODE=production TARGET_ORIGIN=https://thewyj.uk node qa/task50/preview-acceptance.mjs` against Production (`baf3d9cd`) → Exit 0 (`ALL PRODUCTION ACCEPTANCE CHECKS PASSED (7 checks)`)
