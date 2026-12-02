# Aeris V6.3 Phase 9 — 全站功能保留与逐模块回归矩阵

依据实际仓库功能清单、`scripts/functional_audit_gate.py`（27 路由、24 流程、104 工具）及 P1–P8 用户验收标准，确认全部既有功能、权限边界与 API 契约完整保留：

| 模块 | 已验证的核心能力与冻结结构 | 本地自动化与脚本证据 | Hosted Preview (`v63-phase9`) 实测 |
| --- | --- | --- | --- |
| **P1 全局框架** | 游客/登录后首页、256px ↔ 64px 桌面侧边栏折叠动画、内容相对 `#v3MainCanvas` 居中（`centerDelta: 0`）、移动端抽屉、`Ctrl K` Command Palette、主题切换、公告与底部支持页脚 | `qa/i05/browser-acceptance.mjs` (13/13)、`local-backend/test_app_browser.mjs`、`qa/v63-phase9/verify_phase9_final.mjs` | Guest `/`、`Ctrl K`、折叠侧边栏、390px/1440px 实测通过 |
| **P2 财务账本** | 概览/流水/预算/分析四标签、筛选、新增/编辑、通知导入、金额隐私遮罩、加密备份入口；**财务 AI 保持暂停** | `test:task16`、`qa/aeris/state-consistency-browser.mjs` (6/6)、`qa/i05/browser-acceptance.mjs`、`qa/v63-phase9/verify_phase9_final.mjs` | VIP `/finance` 可见且 0 溢出；Free 正确受限 |
| **P3 工具箱** | 104 款在线工具真实注册表、`functional_audit_gate.py`、搜索、分类、收藏、最近使用、本地处理与下载校验 | `local-backend/test_tools_browser.mjs`（104/104 工具在浏览器运行通过；本地 `verify_tool_artifacts.py` 因本机 Python 缺少 `cv2` 退出 1，将由 Core CI Linux 环境复核） | VIP `/tools` 104 工具列表渲染通过且 0 溢出 |
| **P4 语言学习** | 英语/日语入口（`#projectPicker`）、词库管理、沉浸答题、错题本、FSRS 自适应复习与音频缓存/TTS | `test:task26`、`test:tts`、`test:tts:runtime`、`qa/tts/browser.mjs` (14/14)、`test_app_browser.mjs` | VIP `/language` 入口与零溢出实测通过 |
| **P5 工作流** | 桌面自由 2D 画布（节点拖拽、连线、运行、批量文件处理）与移动端纵向布局均完整保留 | `workflows.js`（空列表时动态移除 `role="list"` 消除 axe 严重违规）、`qa/i05/browser-acceptance.mjs`、`verify_phase9_final.mjs` | VIP `/workflows` 入口正常 |
| **P6 文件传输** | 多文件拖拽、分片上传、暂停/恢复、私有附件授权、分享、有效期、配额、下载历史 | `test:task14`、`test:task22`、`test:task28`、`test:task28:runtime`、`qa/task28/browser.mjs`、`test_tools_browser.mjs` (transfer e2e) | VIP `/transfer` 工作台正常 |
| **P7 账户与会员** | 账户 6 分类标签、登录/注册/找回密码、Task27 安全中心与 2FA、Task29 加密备份、Task30 隐私与注销；**GPT 样式 3↔4 同排套餐卡片（`single` → `tools` → `bilingual` → `all`）、8 个真实 SKU、卡内滑块、唯一推荐描边、完整权益勾选与双栏结账协议门禁** | `test:task12`、`test:task13`、`test:task27` (33/33)、`test:task29`、`test:task30`、`qa/task27/browser.mjs` (11/11)、`qa/task27/web-notification-browser.mjs`、`qa/task29/browser.mjs` (5/5)、`qa/task30/browser.mjs` (4/4)、`verify_phase9_final.mjs` (`tops3: [153,153,153]`, `tops4: [153,153,153,153]`, `skuCount: 8`) | Free 用户 `/recharge` 4 卡展开、`/account`、VIP 权益与全功能卡状态实测通过 |
| **P8 管理后台** | 10 个管理模块、搜索分页、详情抽屉、充值审核、反馈、消息、邮件中心、管理员角色（Owner 专属）、功能发布控制台（委派管理员可访问）、Task27 step-up 与严格 CSP 工具统计比例条 | `test:task18`、`test:task25` (12/12 + 19 向量)、`qa/task25/feature-flags-browser.mjs`、`qa/i05/browser-acceptance.mjs`、`verify_phase9_final.mjs`（真实 D1 种子统计比例条 `317px > 158px > 79px`，CSP 违规 = 0） | 访客 `401`、Free/VIP `403`、委派管理员用户 `200` / 功能发布 `200` / 角色 `403`、1440px & 390px 零溢出 |
