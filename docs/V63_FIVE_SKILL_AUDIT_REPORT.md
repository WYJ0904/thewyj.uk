# Aeris V6.3 — 全站五技能 UI/UX 审查与响应式精修报告

**分支**：`hydrogen/v63-five-skill-audit`  
**基线**：`main`（`de6aa1d39a34a8e56337ed831962b40935071d92`，`v2026.12.07.3`）  
**版本目标**：`v2026.12.07.4`（`2026-12-07-aeris-v63-five-skill-audit` / `20261207-aeris-audit63`）

---

## 1. 五技能全站联合审查维度

对照本工作区全部五套前端设计与交互审查规范，针对已上线版本 `https://thewyj.uk/`（游客 `/`、`/login`、`/changelog`、`/status`、`/download` 以及统一搜索命令面板、`1440x900` / `1280x800` / `390x844` 亮暗主题与动态窗口缩放）执行实机无突变审查并去重收敛：

1. **`frontend-design`**：信息层级、视觉留白与对齐（桌面页脚与侧边栏主内容区中心一致）、文案专业可读性。
2. **`ui-ux-pro-max`**：`>= 44px` 触控热区、状态标签单行防折行（`"badge chip label wraps"`）、控件等高对齐及移动端首屏空间效率。
3. **`design-taste-frontend`**：桌面/移动端容器尺度比例、非模板化克制交互、跨断点无溢出与截断消除。
4. **`impeccable`**：技术审计与 Read / Operate 模式工艺下限——`/changelog` 长文排版（`<code>` 行内代码解析）、响应式断点切换（`#v3Sidebar` 与 `.ds-tab-indicator` 同步）、`overflow-y` 边界防遮挡。
5. **`hallmark`**：样式系统令牌规范与零布局抖动门禁（`--ds-*` tokens、零 `!important` 新增、动态缩放即时快照不滞留）。

---

## 2. 实机发现的真实缺陷与最小修复清单

1. **桌面端 Command Palette 宽度收缩至 `399.1px` 且排序按钮换行/高度膨胀（`44px` vs `26px`）**
   - **根因**：`#commandPaletteModal` 继承 `.modal-layer` 的 `display: grid` 自动列宽，导致 `.v3-cmd-panel` 随内部控件最小宽度收缩；同时 `button.v3-cmd-sort-btn` 在更高优先级规则下膨胀到 `44px` 并折行。
   - **修复**：在 `spatial-experience.css` 为 `html[data-p07-ui="enabled"] #commandPaletteModal` 声明 `display: flex; align-items: flex-start; justify-content: center;` 恢复完整 `660px` 面板宽度，并为 `.v3-cmd-controls .v3-cmd-sort-btn` 指定等高 `28px` 紧凑胶囊高度，使时间范围胶囊与排序按钮在桌面端单行对齐。
2. **动态缩放（`1440x900 -> 390x844 -> 1440x900`）侧边栏滞留 `300px` 且 `.ds-tab-indicator` 错位**
   - **根因**：`js/core/design-system.js` 的 `applySidebarState()` 内 `setDrawerOpen(false)` 清除了行内 `transition` 覆写，使跨响应式断点恢复 `256px` 时仍走 `320ms` 动画，同时 `js/core/motion.js` 的 `resize` 监听器未在布局过渡后对 `.ds-tab-indicator` 执行即时快照对齐。
   - **修复**：在 `js/core/design-system.js` 调整 `crossedBreakpoint` 快照时序（置后于 `setDrawerOpen(false)` 并双 `requestAnimationFrame` 后恢复 `transition`），派发 `aeris:layoutchange`；在 `js/core/motion.js` 新增 `{ snap: true }` 无延迟对齐。
3. **桌面端显示 57px 顶部版本通知横幅时，左侧边栏底部「账户设置」被 `.v3-sidebar-footer` 遮挡**
   - **根因**：`.v3-sidebar-nav` 使用 `flex: 1 1 auto` 且缺少 `min-height: 0`，`.v3-sidebar-footer` 与 `.v3-sidebar-top` 缺少 `flex-shrink: 0`。
   - **修复**：在 `spatial-experience.css` 明确 `.v3-sidebar-nav { flex: 1 1 0%; min-height: 0; }` 与头/搜索/底栏 `flex-shrink: 0`，并在桌面端适度收紧分组间距（`12px` / `34px` 行高）确保 `900px` 高度下「账户设置」完整可见。
4. **桌面端公开页脚 `#siteHelpFooter` 横向跨越左侧边栏，未与主画布居中对齐**
   - **修复**：在 `spatial-experience.css` `@media (min-width: 981px)` 下，当 `#v3Sidebar` 呈现且非 `/login`、非恢复页时，为 `.site-help-footer` 设置 `margin-left: var(--ds-active-sidebar-width, var(--ds-sidebar-width, 256px))` 并保持 `width: auto`，确保页脚与主内容区精确同轴且继续通过全套公布页门禁。
5. **`/changelog` 更新日志列表渲染裸露 Markdown 反引号**
   - **修复**：在 `app.js` 新增纯 DOM 转义函数 `formatChangelogItemMarkup()`，将成对 `` `...` `` 安全渲染为 `<code>` 元素，并在 `public-experience.css` 配以轻量等宽徽章样式，保持原 `.textContent` 与防 XSS 边界不变。
6. **`/status` 服务健康卡片「账户登录与 DS SSO」徽章「运行正常」折行**
   - **修复**：在 `public-experience.css` 将 `.status-components-grid` 最小列宽由 `220px` 调整为 `240px`，并对 `.status-component-card .download-card-head` 设置 `flex-wrap: nowrap` 与末位徽章 `flex-shrink: 0; white-space: nowrap`。
7. **移动端 `390x844` 顶栏换行至 `94.7px` 与部分按钮触控高度不足 `44px`**
   - **修复**：在 `spatial-experience.css` `<= 480px` 断点下保持 `.site-nav-bar { flex-wrap: nowrap; padding-inline: 10px; gap: 4px; }`、主题按钮仅显示图标（保留无障碍 `aria-label`），并将搜索、主题切换、登录/注册按钮统一至 `min-height: 44px`，整体顶栏压缩至单行 `57px` 零溢出。
8. **`p07_accessibility` 启用时公开页操作区 `.button-ghost` 优先级覆盖与启动挂载竞态**
   - **根因**：`spatial-experience.css` 中的 `html[data-p07-ui="enabled"] body[data-experience] .button-ghost { min-height: 36px; }`（优先级 `(0, 3, 2)`）覆盖了 `.public-actions / .action-row` 44px 触控规则（同样 `(0, 3, 2)`），且在 `pointer: coarse` 下仅提升至 `40px`；同时 `qa/aeris/p3-brand-public-browser.mjs` 仅等待 `aerisMotionReady && !entryScreen`，若启动画面 2500ms 期限先于路由挂载触发，可能在 `#publicHome` 仍 `.hidden` 时提前测量按钮坐标。
   - **修复**：将 `36px` 紧凑胶囊规则收敛为 `html[data-p07-ui="enabled"] :where(body[data-experience]) .button-ghost:where(:not(.button-link))`（优先级 `(0, 2, 1)`）并于 `@media (pointer: coarse)` 统一设为 `var(--ds-touch-min)`（`44px`），确保 `#publicDownloadBtn`、`#publicTrialBtn`、`#publicChangelogBtn` 在桌面与移动端均维持 `>= 44px`；同时在 `qa/aeris/p3-brand-public-browser.mjs` 等待 `!document.getElementById('publicHome')?.classList.contains('hidden')` 完成挂载。

---

## 3. 实机与自动化验证记录

- `artifacts/verify-part-c.mjs`（Chromium + Miniflare D1 实机测量）：
  - 桌面 `1440x900`：Command Palette 宽度 `660px`、排序按钮高度 `28px` 且与范围胶囊同排（`top: 216 === 216`）；「账户设置」底边 `806 <=` `.v3-sidebar-footer` 顶边 `831`；页脚左缘 `256 ===` `#v3MainCanvas` 左缘 `256`。
  - 移动 `390x844`：顶栏单行高度 `57px`，登录/搜索按钮高度 `44px`，零水平溢出。
  - 动态缩放 `1440 -> 390 -> 1440`：`#v3Sidebar` 即时回归 `256px`，`.ds-tab-indicator` 坐标对齐（`left 878.98 vs 878.99`、`width 84 vs 84.09`）。
  - `/changelog` 裸露反引号归 `0`（生成 `53` 处 `<code>`），`/status` 全部 `7` 张健康卡片徽章 `0` 折行。
- 回归测试（最新提交）：`node --test local-backend/test_task35_unified_search_js.mjs local-backend/test_motion_js.mjs local-backend/test_i05_workspace_shell.mjs local-backend/test_i06_module_experience.mjs qa/p07-release/sw-install.test.mjs local-backend/test_stage_pages_deploy.mjs`（27/27 PASS）、`node scripts/check_js_module_graph.mjs`、`node scripts/check_storage_contract.mjs`、`python scripts/repository_audit.py`、`python scripts/functional_audit_gate.py`、`python local-backend/test_static.py`（31/31 OK）、`npm run build`、`node qa/aeris-release/ci-pages-build.mjs`（229 files PASS）、`node qa/task35/unified-search-browser.mjs`（8 checks, 5 viewports, 270 screencast frames PASS），以及在本地启用 `p07_accessibility` 的隔离 D1 + Chromium 环境下运行 `node qa/aeris/p3-brand-public-browser.mjs`（`390/1366/1920` 公开按钮高度均 `44–46px`、零错误 PASS）。
