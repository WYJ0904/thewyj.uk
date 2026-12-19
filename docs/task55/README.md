# Task55 · Aeris Web CSS 架构与验收

基线 [930d7ae8](https://github.com/WYJ0904/thewyj.uk/commit/930d7ae8f80684e974851e7eedb8dc2a33571181)。[样式提交 7c06aebe](https://github.com/WYJ0904/thewyj.uk/commit/7c06aebe3e732c87e5aac5f86eb303a6e8622899) 只动六份 Web CSS。[生成提交 cc5122a6](https://github.com/WYJ0904/thewyj.uk/commit/cc5122a6d02906c7389c3b1c17621e6b4a4e45da) 单独更新分支资源标识及离线完整性。未改变 API、角色、数据、事件处理、Android 原生代码、线上资源或发布指针。Task58 决定集成和发布。本文给出本地证据，远端状态以相应 PR 提交检查为准。

## 复现与修正

使用 [Task40 本地夹具](../../qa/task40/browser-local.mjs) 和隔离内存 D1、真实 Pages handlers、合成站点所有者，进入 /admin 并等到 aria-busy=false。比较同一组 14 个可见按钮。原始 [应用测试](../../local-backend/test_app_browser.mjs) 要求 390px 下每个按钮左右边界在视口内且宽至少 120px。[Phase 8](../../qa/v63-phase8/verify_phase8_admin.mjs) 另外检查 P07 关闭时的双列。两处测试均保留。没有足够的原始 Hosted 失败上下文将旧 CI 失败归因于此。

| 样本 | 修改前 | 修改后 |
| --- | --- | --- |
| 390px 中文 P07 开，最窄宽 × 高 | [47 × 36](screens/before-admin-zh-CN-light-390.jpg) | [171.5 × 44](screens/after-admin-zh-CN-light-390.jpg) |
| 390px 英文、日文 P07 开，最窄宽 | 57.47、74 | 均为 171.5 |
| 320px 三语 P07 开，最窄宽 | 47、57.47、74 | 均为 136.5 |
| 320px 英文用户行，最右操作边缘 | [344px，文案越界](screens/before-admin-en-light-320-record.jpg) | [274px](screens/after-admin-en-light-320-record.jpg) |
| 768、1024px 英文，最后一个标签右边缘 | 约 974、1230px | 约 464、720px |
| 320px 通知中心标题 | [中文截短](screens/before-inbox-zh-CN-light-320.jpg) | [标题与操作分行](screens/after-inbox-zh-CN-light-320.jpg) |
| 320px 英文个人首页 | [搜索提示省略](screens/before-home-en-dark-320.jpg) | [搜索提示换行](screens/after-home-en-dark-320.jpg) |
| 320px 英文公开首页 | [搜索与试用入口](screens/before-public-en-light-320.jpg) | [允许换行](screens/after-public-en-light-320.jpg) |

- 旧规则先定义双列，再被 P07 的滚动条、分组、成本控制台三套布局依次改写。最终移动规则让按钮按内容收缩，最小宽为 0，高为 36px，文字不换行。现按组使用自适应网格，以 120px 为轨道下限，父级更窄时允许单列。长标签可换行，计数保持独立。平板组内换行，窄屏和短视口不吸顶，桌面保留紧凑标签、选中线和不透明背景。未调整 tab 顺序、权限或事件。
- 用户列表在单列父级里仍指定第二列操作区，长译文挤压身份和权益。480px 以下操作区归入第一列，内部按空间排布。内容可见性优化会让离屏行短暂保留上次宽度。首次全量复测记录了六个 320px 越界候选，保留在本地 verified.log。用同一判据逐行滚入视口，测量每行及两个按钮，随后再检查页面。基线英文仍越界，修改后三语两主题全部通过。
- 通知中心的通用标题曾预留绝对定位关闭键空间，实际工具栏已经有关闭键。将预留限定到相邻关闭键的弹窗，移除旧列表 article 外观对新收件箱的影响。未读标记、分类滚动、详情返回和摘要省略仍保留。普通复选框保持 18px，偏好开关独立保持 44 × 26px，切换时校验轨道颜色和状态。
- 桌面 Chrome 窗口有 15px 滚动条槽。另用 Chrome 触屏模拟验证 390 × 844，P07 开为 [179 × 44](screens/enabled.png)，关为 [174 × 44](screens/disabled.png)。14 个中心命中，左右键、Home、End、首尾循环、充值申请与用户视图、[搜索焦点](screens/focus.png)、[编辑抽屉](screens/drawer.png) 和 Escape 都有交互证据。此测试没有批准充值、保存用户修改或接触真实账户。

## 维护合同

按 [index.html](../../index.html) 的实际 link 顺序维护。I02 早期文档中的顺序与当前实现不同。预览夹具 qa/finance-p04/experience、qa/i07、qa/p07ui 的 CSS 不进页面。六个文件不新增请求，不加构建步骤。

| 顺序 | 文件 | 职责 | 字节变化 | !important 变化 |
| --- | --- | --- | ---: | ---: |
| 1 | styles.css | 层次声明、基础、遗留布局与开关回退 | 69210 → 68977 | 5 → 5 |
| 2 | product-ui.css | 业务布局和旧组件适配、收件箱、偏好开关 | 140809 → 136804 | 9 → 1 |
| 3 | design-system.css | 语义变量、两种主题、共享组件和状态 | 67434 → 69747 | 11 → 11 |
| 4 | public-experience.css | 公开、试用、分享、无脚本入口 | 78664 → 78233 | 19 → 19 |
| 5 | workspace-experience.css | 工作台、表单布局、P07 关闭时的网格 | 48208 → 47931 | 3 → 3 |
| 6 | spatial-experience.css | P07 增强、各业务页面和动效适配 | 729441 → 720387 | 24 → 24 |

1. 依次声明 aeris.tokens、aeris.base、aeris.components、aeris.pages、aeris.compat。新增层承担叠放与字号等变量、收缩和换行默认值、共用控件、公开与紧凑工作台密度及旧版标签适配。使用 :where() 限制选择器权重。已验证的非分层外观继续按原顺序生效，主题、隐藏、动效和关键布局仍可独立工作。旧引擎忽略 @layer 时使用根工作台密度和关键尺寸回退。未经旧版 WebView 真机验证。
2. 设计系统拥有 --ds-*，保留 --color-* 及已有旧名映射。移除 styles.css 中两份互相覆盖的旧色板。深色显式 data-theme 优先，无该属性才用系统偏好。间距、字号、圆角、边框和阴影复用既有角色。弹窗 9000、下拉层相对弹窗 +40、启动与登录过渡 10000、成就 12000、复核弹窗 13000，保留既有层级。JS 写入的 HUD、侧栏、页脚、工作流偏移和方案高度均有静态默认值。
3. 公共按钮、输入框、焦点、弹窗、标签、徽章与反馈由设计系统定义。下拉搜索、动态 listbox、选中、关闭和定位归到同一组件。原 ds-select-list 与 [运行时](../../js/core/design-system.js) 实际创建的 ds-select-listbox 不符。删除空规则、不可达的根元素后代 html、重复隐藏及被同条件后项覆盖的声明。保留仅在异步、拖放、权限和降级状态出现的选择器。未凭一次页面覆盖率删除规则。
4. 业务页规则以页面或组件为边界。新增样式要先检查现有变量与近邻断点，不扩展裸 button、header 或 article。窄屏管理标签沿用 760px，收件箱沿用 767/768px，侧栏沿用 980/981px。滚动容器与整页越界分别测量。各断点出现次数见 [审计数据](audit.json)。
5. 保留 63 处强制声明。设计系统用于 hidden、错误色、减少动效与主题切换。公开层用于无脚本恢复、拖拽、隐藏和大字模式。工作台用于悬停与大字重排。空间层用于页面可见性、滚动边界、减弱动效。旧样式另有成就间距、复选框、越限及隐藏约束。产品层只保留分类栏的指示线抑制。下次修改须验证对应状态。
6. [Task52](../task52/README.md) 的 translate、scale 和业务 transform 各自独立。未改动画 API、拖柄、指针仲裁、临时类或 WAAPI。Task53 负责 workspace-experience.css 尾部导航，Task54 保留动态类与接口，Task57 可在 Task48 注释处拆出末尾三个独占业务段。样式提交未触及该切点之后的内容。Task58 可单取样式和 QA 文档提交，集成树统一用脚本重算资源标识和 SW 摘要。回滚时按集成树还原相应 CSS 并重新生成清单，不复用旧摘要。

## 数据与方法

Git LF 源码 1,133,766 → 1,122,079 B，减少 11,687 B。Node gzip 逐文件相加 171,260 → 170,531 B。排除关键帧步骤后规则 6,896 → 6,832，独立选择器 8,594 → 8,509。带 ID 的选择器 3,223 → 3,208，多个 ID 的选择器 468 → 465。按 ID、类、类型的字典序，最高特异性 (4,1,0) → (3,4,2)，中位 (0,2,1) 和 P95 (2,0,0) 不变。十六进制色值、px、rem 字面量启发式计数 8,844 → 8,694。

同条件链、同选择器、同有序声明的重复非空块 10 → 0。忽略选择器和条件、仅比较两条及以上声明的重复体 619 → 609，其中包括不同组件独立使用的相同布局。空规则 9 → 0，强制声明 71 → 63。完整指标、文件、断点、命中行号和口径见 [audit.json](audit.json) 与 [审计程序](../../qa/task55/audit.mjs)。这次选择渐进迁移，大量历史规则仍未分层。

[MDN 层叠层](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@layer) 说明普通非分层声明高于分层声明，强制声明顺序反转，因此未包裹整份旧文件。[自定义属性](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascading_variables/Using_custom_properties) 与 [:where()](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:where) 用于限定继承范围及控制权重。参考 [Primer](https://primer.style/product/primitives/token-names/) 与 [Carbon](https://carbondesignsystem.com/elements/color/overview/) 的角色命名及主题映射，继续沿用 [Aeris A+](../aeris/A_PLUS.md)、[Task19](../DESIGN_SYSTEM_2.md)、[I01](../ui-rebuild/i01/DESIGN_SYSTEM.md)、[P07](../p07/P07_PHASE1_VISUAL_REWORK_REPORT.md) 和 [Task45](../task45/README.md) 的现有视觉和语言合同。


## 本地证据和复跑

[矩阵 TSV](matrix.tsv) 每行一个场景，记录两张图片的 SHA-256、视口差值、标签下限、裁切候选和小于 44px 的控件名。Chrome 159.0.8154.59，320×640、390×844、768×1024、1024×768、1440×900、1920×1080，zh-CN / en / ja，系统浅、深色。九个实际入口共 324 对。个人首页、通知、学习、工具、财务、知识库、设置及后台使用隔离账户，公开页单独使用游客上下文。语言通过真实选择器切换，登录后核对偏好保存响应。基线读取 Git 中六份原始 CSS，候选读取本地文件。截图保留自然时间与合成状态差异。静态矩阵使用减少动效，另跑正常动效和 [触屏交互](interaction.json)。未宣称逐像素相等或覆盖页面内全部业务状态。

全站根元素没有横向溢出。工具分类、通知分类和英文窄屏账本分段是可横向滚动的局部容器。通知角标本身右移 3px，桌面工具栏保留 1px 剪裁的旧导航，原始候选仍可检索。44px 用于检查目标尺寸，桌面紧凑按钮、内嵌链接、原生开关和部分移动端分类、收藏等仍有较小矩形。未把所有小矩形视作缺陷，也未判定全站可访问性通过。

按 [Task51 留存策略](../audit/task51/phase2/LONG_TERM_STORAGE_POLICY.md) 只将精选合成截图和索引入库。完整对照页在本工作树 .wrangler/task55/compare.html，解压 Task55-visual-evidence.zip 后也可离线打开。包含 648 张矩阵截图、24 张逐行复核截图、4 张交互图及原始数据。ZIP 51,534,355 B，SHA-256 为 `5b219c70963b474d0859083afa4271e43f9c71df79d88dc576fdef505a61e727`。未对外发布大包。对照页按九个入口、语言、主题、宽度切换，点图打开原尺寸。按完整批次读取，管理页使用补充逐行测量的全部 36 个前后场景。

| 其他入口 | 修改前 | 修改后 |
| --- | --- | --- |
| 学习，日文 | [前](screens/before-study-ja-light-390.jpg) | [后](screens/after-study-ja-light-390.jpg) |
| 工具箱，英文 | [前](screens/before-tools-en-light-1024.jpg) | [后](screens/after-tools-en-light-1024.jpg) |
| 设置，英文 | [前](screens/before-settings-en-light-390.jpg) | [后](screens/after-settings-en-light-390.jpg) |
| 知识库，日文 | [前](screens/before-knowledge-ja-dark-390.jpg) | [后](screens/after-knowledge-ja-dark-390.jpg) |
| 财务 | 本地完整包 before/finance-* | 本地完整包 after/finance-* |

```powershell
npm ci
npm install --prefix .wrangler/task55 --ignore-scripts --no-audit --no-fund postcss@8.5.6 postcss-selector-parser@7.1.0 @csstools/selector-specificity@5.0.0
node qa/task55/audit.mjs
node qa/task55/browser.mjs before
node qa/task55/browser.mjs after
node qa/task55/browser.mjs before admin
node qa/task55/browser.mjs after admin
node qa/task55/interaction.mjs
node qa/task55/evidence.mjs
node qa/task52/browser.mjs matrix
node qa/aeris/ux-reliability.mjs chrome
node --test local-backend/test_i02_css_contracts.mjs local-backend/test_home_widgets_js.mjs local-backend/test_i07_motion_engine.mjs local-backend/test_motion_js.mjs qa/task45/*.test.mjs qa/p07-release/sw-install.test.mjs scripts/test_release_contract.mjs
node scripts/check_js_module_graph.mjs
node scripts/check_storage_contract.mjs
py -3 scripts/functional_audit_gate.py
npm run build
```

- 审计使用独立临时目录内三个 CSS 解析包，按 AST 解析媒体条件、嵌套选择器和特异性。没有改项目依赖或运行时。需要本机 Chrome、Node 及上述基线 Git 对象。脚本将刷新审计数据和矩阵索引，运行前保留需要对照的证据。
- 同一套 I02 测试在原始基线有三处失败，涉及变量解析、复选框选择器及 product-ui.css 的 9 处强制声明。修正后原 6 项通过。合并单测 95 项通过，无跳过。Chrome 的 Aeris A+ 回归 19 项通过，覆盖抽屉、搜索、开关、断线、账户和权限入口。模块图 99 文件、315 导入，存储 39 组，功能审计 42 路由、24 流程、104 工具通过。Pages 白名单构建和 verifyRelease 通过，安装 110 项、完整性 101 项、核心 81 项。标识 `20261219-aeris-task55-css`，生成提交的 84 个文件已按原文件替换标识并排除 SW 摘要块做等价检查。
- Task52 原版矩阵前两次等编辑入口超过 8 秒，保留日志。原时限串行复跑通过，拖拽反向不连续量 0.001953125px，含取消、失去捕获、键盘、503 恢复单次写入、80 行列表、日文触屏、英文减弱动效、WebView 标记、低性能与无 WAAPI 模拟。未做真机或真实 WebView 验收。
- frontend-design、design-taste-frontend 对照原有视觉层级与紧凑操作密度，ui-ux-pro-max 检查控件命中、长文案和输入等效。Impeccable 检测提示弹性曲线及课程边线，保留原动效与既有设计。Hallmark 首次直接读取 HTML 未加载绝对路径资源，舍弃该渲染结论。改用隔离 HTTP 地址与全部 CSS 后仍有 867 个 FAIL，其中 750 个是颜色字面量。另有 1440px 语言选框边界对比度约 1.49:1、768px 试用链接换行等提示。保留可读换行，边界对比及其他全站风格提示列为未关闭项，不以扫描结果替代人工验收或据此重做视觉。
