# Aeris V6.3 — Task 50 UI、UX 与无障碍验收记录（UI_UX_ACCEPTANCE）

## 1. 参考对象与采纳设计原则
根据项目要求，设计参考以下产品的成熟信息架构与排版模式（未复制第三方品牌、受版权保护素材或外部代码）：
- **Apple Human Interface Guidelines**：清晰克制的控件反馈（保存中/已同步/冲突警告状态条与单步明确操作焦点）、足够的负空间以及浅色/深色对比一致性。
- **GitHub Profile / GitHub Pages**：个人身份头部（`@handle`、头像/首字母回退、外链与可选个人网站、置顶条目区分与独立 URL 结构 `/u/{handle}`）。
- **Ghost / Medium**：面向长文阅读的独立文章排版比例、清晰的标题与正文行宽/行高、摘要先导与代码/引用块清晰分界，减少后台卡片的多层无效嵌套与装饰胶囊。
- **Notion Sites**：双栏/编辑/预览自由切换、工具栏快捷插图与断网草稿本地保护同步状态可见。
- **Cloudflare 开发者文档**：侧边清晰的目录结构（TOC）与明确的技术内容可读性规范。

## 2. 已实现页面与视图清单（均继承既有 Aeris 设计令牌与组件规范）
1. **创作者工作台（`/profile` → `#profileStudioPage`）**：
   - 公开资料与权限设置（含用户名查重、默认关闭与公开前明确勾选确认框）
   - 文章管理列表（搜索、状态筛选：`活跃`/`草稿`/`已发布`/`已撤回`/`回收站`、可见性筛选、置顶标识、编辑/撤回/移入回收站/恢复/彻底删除、链接复制）
   - Markdown 文章编辑器（H2/H3/B/I/引用/列表/链接/代码/代码块/表格/分隔线/插图上传进度重试、撤销/重做、编辑/分栏/预览模式切换、字数统计、草稿同步状态与断网重试按钮、未发布变更提示、不公开列出非加密提示）
   - 媒体资源库（预览缩略图、图片维度与容量、复制 Markdown 语法、删除、清理未使用孤立图片）
   - 访客视角预览 Modal（`#profilePreviewModal`）
   - 个人 JSON 导出（`/api/profile/export`）
2. **公开阅读页（`/u/{handle}`、`/u/{handle}/blog`、`/u/{handle}/blog/{slug}` → `#publicProfilePage`）**：
   - 公开主页（作者头图/头像/简介/外链/RSS 链接、置顶与近期公开文章列表）
   - 全量公开 Blog 列表（站内搜索、分类筛选、链接复制、举报入口）
   - 文章阅读页（面包屑导航、发布/更新时间、字数与预计阅读分钟、标题/摘要/封面、自动生成目录 TOC、安全渲染 Markdown 正文、标签、举报 Modal）
   - 隐蔽/关闭/下架/不存在统一友好空错误页
3. **管理后台治理区块（`#adminPanel`）**：
   - 管理员查看公开内容举报队列、执行下架/恢复/驳回并填写不可变审计原因。

## 3. 响应式与无障碍实测证据（Headless Chromium）
- **视口全覆盖实测（`qa/task50/browser-e2e.mjs`）**：
  - 分别对 `320px`、`375px`、`390px`、`768px`、`1024px`、`1440px`、`1920px` 宽度的 **阅读页（reader）** 与 **创作者工作台（studio）** 在 **Light** 和 **Dark** 两种主题下共计 28 个组合逐一校验，全部满足 `document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1`（**0 横向溢出**）。
- **无障碍与偏好支持**：
  - 验证 `reducedMotion: "reduce"` 条件下正常渲染与操作，消费既有 `js/core/motion.js` 系统且不提前引入 Task 53 动效引擎；
  - 验证三语切换键 `nav.profile` 与 `p50pub.*`（`zh-CN`、`en`、`ja`）齐全，未在业务结构中硬编码不可本地化文案；
  - 表单控件配备语义 `<label>`、`role="tablist"`、`aria-selected`、`aria-pressed`、`aria-live`、`role="alert"`；通过既有 `I08` 矢量图标与按钮尺寸测试。
- **已知验证边界**：本次执行环境无可用实体 Android 真机接入 `adb`，Android 客户端原生产物与 WebView 联动仍遵守既有暂停/边界约束，待项目所有者在实体设备上独立验收；Web 移动端排版已通过 `320px/375px/390px` 实机视口参数下的 Chromium 验收。
