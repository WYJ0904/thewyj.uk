# Task60 · 工具箱共享元素转场

从 [Task58 集成验收](https://github.com/WYJ0904/thewyj.uk/pull/255) 后的 main [a3ef3580](https://github.com/WYJ0904/thewyj.uk/commit/a3ef3580db857a189f3fdfc2154243ebd4e4554f) 开始。功能提交 [20005b01](https://github.com/WYJ0904/thewyj.uk/commit/20005b01) 只涉及 [工具箱](../../tools.js)、[路由入口](../../app.js) 和 [动效模块](../../js/core/motion.js)。本报告限定在本地 Web 验收。Draft PR 记录对应提交、Core CI 和 Pages Git Preview。保留 Task26 CLOSED_WITH_OWNER_WAIVER。

[改动前录屏](before.mp4) · [改动后录屏](after.mp4) · [日文暗色工作台](detail.png) · [返回第 11 张卡片](return.png) · [实测数据](results.json) · [复测脚本](../../qa/task60/browser.mjs)

## 交互和取舍

点击 `/tools` 中的目录卡片、搜索结果、收藏或最近使用，进入同一工具的 `/tools/:id`。按返回按钮、Escape 或浏览器后退回到对应入口。搜索框回车后返回搜索框。用同一个工具在不同入口往返，能观察到收回位置的区别。保留原有面板、输入、权限、偏好和文件传输独立路径。

- [Chrome 同文档转场](https://developer.chrome.com/docs/web-platform/view-transitions/same-document) 会先捕获旧视图再调用更新函数。这里工具点击本来就同步切换 URL 和工作台，不能把导航移入异步回调。没有注册 View Transitions，也不依赖该 API。参考 [Chrome Stack Navigator 的前进和后退](https://developer.chrome.com/docs/web-platform/view-transitions/cross-document) 区分方向，用已校验的来源决定能否配对。
- [Jetsnack](https://developer.android.com/develop/ui/compose/animation/shared-elements) 用入口和 ID 区分同一个对象的多个展示位置，并分别处理共享内容和不同内容的容器。这里以容器 ID 加工具 ID 为键，文字相同且均为单行才移动标题。换行、固定前缀等情况只过渡容器。未引入 Android 代码。
- 依据 [I01](../ui-rebuild/i01/DESIGN_SYSTEM.md)、[I07](../ui-rebuild/i07/MOTION_ARCHITECTURE.md)、[Task52](../task52/README.md) 和现有计算样式。frontend-design 保持信息层级，design-taste-frontend 限制为一次用户触发的响应，impeccable 检查中断和可见性，hallmark 只做合成位移和缩放、不逐帧改布局尺寸，ui-ux-pro-max 对照键盘、触屏和降低动效。沿用原有浅色、深色、字体和曲线，未新增组件、词条、动效库或加载请求。

## 接口和清理

1. `createSharedTransition(view)` 位于 Task52 的 `flipLayout` 之后。调用方在真实视图隐藏前调用 `capture(key, surface, label)`，在真实布局、滚动和焦点确定后调用 `play(first, surface, label, returning)`。只读取卡片的视口矩形、背景、边框、阴影、圆角和公开工具名的字形范围。返回方向重新查找列表内的按钮和位置。离屏、缺失或无有效尺寸时直接使用已完成的界面。
2. 过渡层只含空表面与可选工具名，`inert`、`aria-hidden` 和 `pointer-events:none`。工作台、表单、文件和用户输入始终由原控制器持有。复用 `playFlipSnapshot`，打开 300 ms，收回 220 ms，使用 `MOTION.easing`。独立标题避免随整个编辑器拉伸。只取消共享路径上原有的 `dsWorkbenchEnter`，避免其从透明和下移 6px 开始。没有定时导航、第二次 show、业务副本或等待动画完成的交互锁。
3. 中途同键反向先用 `captureFlipSnapshot` 读在途位置和外观，再取消前一实例。旧回调只能释放自己的 scope。换目标、hide、清理账户、隐藏文档、滚动、尺寸变化、切换语言或减少动效均收尾。动画、帧、监听器、观察器和兜底计时器由 FLIP 与 `createMotionScope` 回收。无全局注册、拖动识别或指针捕获。浏览器边缘手势、上层对话框和路由保留原有优先级。
4. 直接打开前存储列表滚动，打开后回到工作台顶部。Task53 的 pushRoute 在列表已缩短时仍能保存原始滚动。历史条目只附加来源列表、工具 ID、两轴滚动和是否来自搜索框，沿用 workspaceEpoch。浏览器前进后退由原路由处理，`captureRoute` 在 Task54 隐藏并停放行之前测量，在 routeGeneration 核验和滚动恢复后完成配对。跨工作空间、完整重载或外部深链不沿用旧几何。支持当前会话刷新后根据历史信息重新定位来源。没有写入新的持久存储。
5. 仅在两个端点均可用时补间。系统 reduce、Android WebView 减少动效标记、P07 disabled、低内存、双核及以下、节流偏好、缺少独立缩放或 WAAPI 时直接切换。浏览器部分支持 WAAPI 但拒绝关键帧时立即清理。接口不接管 Task61 的抽屉或 Task62 的全局交互。

## 本地验收

复用 Task37 Playwright、实际 Pages handlers、一次性 Miniflare D1/R2 与合成账户。系统为 Windows、Chrome 159.0.8154.59 无头模式。录屏单独运行，1280×800 浅色，原速，裁掉登录前段并转为 1152×720 H.264。两次依序打开文本统计、大小写转换、删除重复行，最后通过浏览器后退返回。实际操作和性能测量分开。录屏不是逐个显示刷新周期的证明。

| 范围 | 验证 |
| --- | --- |
| 位置和中断 | 连续点击同一按钮两次同步落在目标 URL，只增加一个历史条目。原位置、约 85 ms 反向、立即再打开三次的 x、y、宽高最大误差均小于 0.01 CSS px。逐帧采样检查打开宽度单调、工作台可见、焦点在内、至多一层且不挡命中。结束后无过渡层或 FLIP 标记。 |
| 多来源 | 在目录、最近、收藏之间往返。删除收藏后立即返回，等待真实移除并核对搜索焦点。搜索 JSON，键盘回车与 Escape、保持查询。通过重排真实卡片验证非索引定位。 |
| 导航 | 打开中后退、前进后再返回，恢复到 220 px。缩放、模拟 pagehide 中断、跨空间中断、最近使用进入后刷新、从地址栏直开再刷新。Task53 的 12 组流程覆盖用户与访客、权限、撤销、草稿、FileList 与参数、语言切换和 Chrome 内 WebView 桥。 |
| 手机和断网 | 390 px 日文暗色触摸，第 11 个入口。工作台回到顶部，原卡片恢复焦点。断网后在已挂载工具给 Aeris 追加感叹号，核对输出、返回入口和点击时的真实滚动。受保护页面离线重载仍走现有会话恢复。 |
| 兼容 | 1024 px 英文，系统减少动效、WebView 减少动效标记、4 倍 CPU 节流加双核提示、移除 animate、仅拒绝共享层 WAAPI、隔离 D1 关闭 P07。每项运行去重工具并验证输出及返回，无共享层。损坏 PNG 由图片压缩工具实际解码失败，显示错误，下载禁用，正常返回。 |
| 交付 | 102 项 Node 测试通过，含动效、工具、本地化、导航、懒加载、发布和离线合同。126 个模块、450 个导入、无环。本机 Pages 白名单构建通过，334 文件、81 核心 URL、140 安装 URL、131 摘要。 |

上表和 results.json 对应首轮静态候选 [5b00446d](https://github.com/WYJ0904/thewyj.uk/commit/5b00446da2ce2d29618485123fa231eeff0cf901)。下述补充修复只改变窄屏 JSON 工具栏，JS 代码与首轮相比只有资源查询串替换。最终版本号、更新日志和集成后的资源标识由统一发布窗口处理。

### 窄屏 JSON 工具栏复验

[修复前](json-before.png) · [修复后](json-after.png) · [按钮文字范围与转场采样](toolbar.json)

Task59 在 Task58 主线上已记录日文收藏按钮重叠。首轮转场提交 471de877 也能复现，390 px 下三个文字范围为 60–190、184–301、295.5–347.5 px。320 px 英文也存在越界。原因是窄屏 JSON 专属两列布局叠加移动端的按钮等宽规则。6d7e7db3 复用原有可换行的 flex 标题栏，让操作组按真实文案宽度换行，标题仍排在按钮之后。没有缩字、截断或更改操作顺序。

在隔离账户从搜索结果进入 JSON 格式化工作台，依次收藏、固定、取消收藏。简中、日文、英文分别检查 320、390、480、600 px。旧版 36 组中 8 组未通过。修复后 36/36 通过，核对文字不越界、互不相交、最小高度 44 px、中心可命中及返回焦点。390 px 日文暗色触摸打开的 63 次采样中，真实标题坐标未移动，焦点始终位于工作台。动画只移动视觉层。

第二轮静态候选 [3c729852](https://github.com/WYJ0904/thewyj.uk/commit/3c7298526fcaa651246174a9c5e91baadde3b5d0)，资源标识 `20261219-aeris-task60-shared-r2`，发布摘要 `8d55eadea760f1df593913bfee4f9e41d15c06c04289e7cbd71c4930490dc021`。加入 CSS 合同后重跑 108 项全通过，重新构建 334 文件并复测 36/36 组。安装清单与超时未改。900 ms 逐请求延迟与 45 秒上限的慢安装以 PR 的原生 CI 日志为准。

## 性能和反例

用 Task54 的 Git 快照按基线、候选、候选、基线的顺序运行。基线为 a3ef3580，候选为 adc2ff16，与 5b00446d 只差 SW 摘要。性能组禁用 SW，共用临时后端，每组新 context。两次预热后 10 次往返，共 20 个点击。每次从 DOM click 调用前开始，记录同步返回耗时和至首个 RAF 回调的耗时，后者包括前者，不代表像素上屏时间。每次固定采样至少 360 ms，帧间隔从第二次回调计算，含动作结束后的静置时间。CDP 基于前后强制 GC 的整段差值，长任务来自 PerformanceObserver。原始逐次数据见 results.json。

| 指标 | 基线 1 | 候选 1 | 候选 2 | 基线 2 |
| --- | ---: | ---: | ---: | ---: |
| 同步处理 p50 / p95 ms | 42.6 / 53.9 | 58 / 69.1 | 40.2 / 53.9 | 39.9 / 52.9 |
| 至首个 RAF p95 ms | 54.8 | 69.7 | 54.6 | 53.5 |
| 帧间隔样本 / p95 / 最大 ms | 1495 / 5.5 / 27.3 | 1365 / 6.6 / 32 | 1512 / 5 / 20.1 | 1509 / 4.6 / 31.2 |
| 间隔超过 25 ms / 长任务数 | 2 / 3 | 4 / 14 | 0 / 5 | 2 / 3 |
| 布局 / 样式重算 | 70 / 876 | 139 / 1306 | 140 / 1365 | 70 / 870 |
| 主线程 / 脚本 ms | 1998 / 271 | 3156 / 303 | 2500 / 233 | 1934 / 263 |
| 堆增量 B | 161672 | 220620 | 215360 | 162500 |
| 节点 / 监听器净增 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |

候选增加布局、主线程工作和堆分配。第一组候选的同步处理和长任务回退更明显。共享机器并发负载有变化，不能把差值全部归因于转场，也不能据此声称提速、无掉帧或长期零泄漏。

- 首版在另一次未配对采样中出现 849 次布局和 19 个长任务。移除逐帧字重插值后，候选两次布局均降至 140 次以内。曾试验给 Task52 传入已测量终点，分段计时发现耗时转移到图层挂载后的点击处理，已撤回，保留既有 API。
- 原有 CSS 入场从透明开始，第一次定格可见空白。现在共享入口只保留一个动效。原生 select 被控件升级移动后曾丢焦，改为聚焦已有设计系统触发器。英日文初始化曾把动态名称覆盖为通用标题，现于绑定占位符之后填入真实名称。
- 离线状态栏改变可视区域，第二次触摸前滚动已变化。改用独立点击监听读取当前位置，核对历史条目和返回值。P07 初次直接改 DOM 标记在真实策略重绘后失效，复测改用临时 D1 的开关。保留既有服务端准入、转场时限和断言。

## 复测与集成

在仓库根目录安装锁定依赖，需要 Chrome 与 Playwright 的录屏组件。before 在基线上仅引入本次 QA 文件运行，record 在最终候选运行。paired 使用本地已提交的 HEAD 和上面的基线对象。probe 主动暂停时钟和效果，仅用于定格检查，性能数据来自未暂停的独立运行。含登录段的原始录像只留在忽略目录。

```sh
node qa/task60/browser.mjs desktop
node qa/task60/browser.mjs mobile
node qa/task60/browser.mjs fallback
node qa/task60/browser.mjs toolbar
node qa/task60/browser.mjs paired
node qa/task60/browser.mjs record
node qa/task60/browser.mjs probe
node qa/task53/browser.mjs flows
node qa/task53/browser.mjs offline
node --test local-backend/test_tools_js.mjs local-backend/test_motion_js.mjs local-backend/test_i07_motion_engine.mjs local-backend/test_i02_css_contracts.mjs qa/task53/navigation.test.mjs qa/task54/lifecycle.test.mjs qa/task54/contracts.test.mjs qa/task57/loading.test.mjs qa/task45/*.test.mjs qa/p07-release/sw-install.test.mjs scripts/test_release_contract.mjs
node scripts/check_js_module_graph.mjs
npm run build
node qa/aeris-release/ci-pages-build.mjs artifacts/task60/pages-rc.json
```

合并时将 20005b01、adc2ff16 的功能变化和 6d7e7db3 的工具栏修复与其他任务的路由、FLIP 调用和懒加载钩子对齐。fcd8b12f 的试验由 a86f90bd 完整撤回。beb9035d、5b00446d 和 3c729852 是分支专用机械变化，集成树应统一运行既有资源和摘要脚本。回退时整体撤回本次调用、视觉层、工具栏样式和专属历史字段，依旧走完整发布验证，无数据库、权限或原生迁移。

未在实体手机、Android 原生 WebView、Safari 或 Firefox 实测。没有生产变更、付费资源或外部用户数据。旧版 PWA 升级、原生 CI 和 Git Preview 的范围以本次 PR 回执为准。
