# Task63 · 财务流水、剪贴板与统一搜索的连续布局

[账本原速录屏 · 15.64 秒](ledger.mp4) · [搜索和剪贴板原速片段 · 7.04 秒](search-clipboard.mp4) · [日文深色](ja-dark-390.png) · [英文浅色](en-light-390.png) · [36 组布局](matrix.tsv) · [逐轮指标及合同结果](results.json)

从 [Task58 主线 a3ef3580](https://github.com/WYJ0904/thewyj.uk/pull/255) 独立开发。前置 [Task61 #261](https://github.com/WYJ0904/thewyj.uk/pull/261) 由集成负责人确认验收。产品提交 `8c972a8e`，测试提交 `139bd018`。录屏来自本机真实页面、合成账户和临时 D1。第二段剪去中间的合成压力夹具和加载页。浏览器录制不包含口令输入。所有时间均保持原速。

## 业务与动效边界

- [财务](../../js/finance/app.js) 使用交易 ID。原有按发生时间和 ID 排序、金额精度、币种、方向、日期、状态机、版本递增、同步队列、冲突处理、撤销和财务计算保持原逻辑。动效代码没有写入账本。仍由原业务在本地生成删除标记并排队。列表和月份计数将待确认行留在当前账目，显示三语“删除待同步”和撤销。汇总继续采用原有本地投影。队列已满时在操作前提示。按 Task16 批次顺序核对对应回执的 ID、删除状态和返回的操作 ID。500、503、断网、缺失或错误回执保留待同步状态。只有确认删除的可见行才进入退出分支，筛选、换账户和撤销不会伪造删除成功。
- [剪贴板](../../js/clipboard/app.js) 的项目键是业务 ID，分组键使用置顶和香港日期区间的固定代号。切换语言更新标题，组键不随文案改变。上下键跟随置顶后的视觉顺序，按选中 ID 恢复焦点。
- [统一搜索](../../js/core/unified-search.js) 为条目与组标题使用两个键空间。键盘序号只用于已有的选中与 ARIA 导航。相同账户、语言、范围和查询的排序保持已有行，等待最新应答后再重排。清空、关闭及更新查询会使旧应答失效。未新增搜索域或更改匹配、排名、权限及缓存有效期。
- [Task52 引擎](../../js/core/motion.js) 和 [稳定键渲染器](../../js/core/keyed-list.js) 仅对这些单列列表启用新路径。批读首帧，采样并取消旧动画，集中更新控件和行，批读目标位置，最后提交 WAAPI。使用列表内坐标，滚动和提示栏移动不会重复叠加。独立 translate 与 opacity 保留既有 transform。可见新行先使用实际内容高度，结束或中断后解除临时设置。重排留出空间后才显示新行，整组替换则立即可见。仅同步版本变化时不替换行。
- 初始位置按纵向区间定位，每次最多采样 40 行，剪贴板取实际滚动面板交集。80 行起、低内存、双核或省流量偏好使用 140 ms 双关键帧预算。既有键和签名核对仍遍历数据。退出使用原行，剥离业务操作标记，设置 inert、aria-hidden 和 pointer-events，再脱离文档流短暂淡出。无 inert 时直接移除。子页切换、路由隐藏、账户变化、后台及减少动效处理均沿用原生命周期。没有新增常驻滚动监听器。
- 保持 Task55 的 Aeris A 布局、层次与明暗令牌。frontend-design、design-taste-frontend 和 Hallmark 用于检视列表外观和层级。ui-ux-pro-max 用于输入等效与中断。Impeccable 的第二轮独立逐帧复核确认，清空搜索、撤销及新增时的文字叠印、横幅遮挡和回执后重复移动已解决。该复核只覆盖本地财务录屏和采样。

## 验证与限制

| 项目 | 本地实测 |
| --- | --- |
| 数据完整性 | 原有 501 行全部翻页，比对页面 ID 顺序和 D1。筛选前后逐行比对存储与 D1。删除与撤销后只有预期的版本、更新时间和同步版本变化。三批各 4 条，含同毫秒交易，每批连续发 5 次应用同步信号，检查新增字段、原 501 行不变及最终前 100 行顺序。 |
| 失败和恢复 | 使用请求拦截注入 500、503 和 HTTP 200 错误实体回执，随后浏览器断网。每次检查同一操作 ID、原 D1 行、可见待同步行、无成功消息及无退出。恢复后真实 Pages handler 写入，队列清空，退出一次，140 ms。最后一轮从恢复联网到同步状态成功 2141 ms。 |
| 中断与离开 | 连续筛选 50 ms 中途反向，原节点保留，瞬时差 0.00134 px。切换到分析页的 7 个动画立即清零，首页导航前的 8 个移动节点全部脱离且无遗留动画。 |
| 通用列表 | 80 条剪贴板加载、置顶、键盘、分组和筛选。统一搜索延迟 400 ms 后的旧响应不能覆盖已清空的查询。三个结果连续切换排序 10 次，键与焦点关联正确。 |
| 合成长列表 | 2000 个按钮，滚动到中段，24 次交替滚动、批量重排和节点替换，每轮最多 96 次行几何读取，最多 2 行同时运动。保留焦点与 46000 px 滚动位置，结束时动画与标记均为 0。该压力样本与真实 501 行账本单列记录。 |
| 兼容性 | 中文、英文、日文 × 明暗 × 320、390、768、1024、1440、1920 CSS px，36 组账本筛选、顺序、可视宽度与焦点。鼠标删除和撤销、触摸模拟编辑、键盘 Esc、方向键、系统 reduce、Android 减少动效属性、P07 关闭、无 WAAPI、双核提示均单独覆盖。实际 Windows WebView2 159 宽 420，100 行中 3 行移动，稳定及减少动效时均为 0。 |
| 数据合同 | Task16 D1 11 组与迁移工具 9 项、Task17 客户端及 D1、Task33–36 隔离测试通过。动效、财务、交互、离线夹具与三语组合 65 项通过。模块图 126 个模块、449 条导入、无环，存储合同 41 个键族。 |
| 保留失败 | 原 Task37 Node handler 经 Miniflare 代理传递 D1 请求。重连后先做 bootstrap 和六页回读，10 秒断言多次超时。一次跟踪中 bootstrap 4034 ms，首个分页 2804 ms，10 秒时尚未发出写入。后来已见 sync 响应，约 20 秒时仍未观察到最终同步成功标记。该路径保留 FAIL。编译 Pages 后在 workerd 内访问同一临时 D1 通过相同 10 秒断言，不外推到生产网络。 |
| 视觉观察 | 初版量到内容可见性占位 115 px、真实行高 61 px，反向曾跳变 54 px。修复后原小于 1 px 断言通过。访客搜索从工具切到导航时，修复整组消失的空白帧。Impeccable 最终普通录制 9 帧，182 个首帧差异，最大为列表位置 34 px，减少动效 9 帧无标记。不同结果集及弹窗尺寸改变仍可见，未声称零位移。 |

未接触生产账本、共享 Preview 数据、实体手机、原生 Android WebView 或真实支付。没有新增依赖、付费资源、数据库迁移或 Android 改动。共享额度与发布由 Task58 协调，Task26 保持 CLOSED_WITH_OWNER_WAIVER。

## 同环境性能对照

同一 Windows 无头 Chrome 159，1440 × 960，关闭 SW，编译的本地 Pages fixture。基线读取 a3ef3580 白名单 Git 文件，候选使用当前 Web 源码。均为 501 条合成数据，初始渲染 100 行。每轮原生 change 事件交替切换支出与全部 24 次，前 12 次间隔 60 ms，后 12 次 380 ms。切换后的断言检查第一条 ID 和行数。每组 3 轮，下表取逐轮中位数。RAF 包含间隔，主线程和脚本是 CDP 整轮差值，筛选事件耗时单独测量，内存及监听器取前后强制 GC 差值。

| 指标 | a3ef3580 | Task63 |
| --- | ---: | ---: |
| 布局次数 / 样式重算 | 60 / 60 | 114 / 329 |
| 主线程任务 / JS 脚本 ms | 896.82 / 58.24 | 1382.10 / 89.51 |
| 筛选事件 p50 / p95 ms | 1.9 / 2.7 | 20.1 / 26.8 |
| RAF 样本 / p50 / p95 / 最大间隔 ms | 527 / 9.6 / 15.9 / 28.3 | 547 / 10.3 / 16.6 / 37.3 |
| 超过 25 ms / 60 Hz 估算漏帧 / 长任务 | 2 / 2 / 0 | 10 / 10 / 0 |
| JS 堆增量 B / 节点增量 / 监听器增量 | 9536 / 0 / 0 | 28856 / 0 / 0 |
| 同时动画行峰值 | 0 | 8 |

连续性有可测成本。初版三轮布局均为 132，样式重算 709、701、710。合并控件写入并对长列表使用短路径后，布局和样式重算降到表中水平，仍高于无动画基线。共享主机负载会变化。没有观察到监听器净增长，短时 GC 差值不能证明长期无泄漏。

## 复验与集成

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run cf:check
node qa/task63/browser.mjs before
node qa/task63/browser.mjs after
node qa/task63/browser.mjs flows
node qa/task63/browser.mjs lists
node qa/task63/browser.mjs matrix
node qa/task63/browser.mjs movie
node qa/task63/webview.mjs
npm run test:task16
npm run test:task17
node local-backend/test_task33_offline_recovery_js.mjs
node local-backend/test_task34_notification_center_js.mjs
node local-backend/test_task35_unified_search_js.mjs
node local-backend/test_task36_clipboard_js.mjs
node --test local-backend/test_motion_js.mjs local-backend/test_i07_motion_engine.mjs local-backend/test_interaction_feedback_js.mjs local-backend/test_home_widgets_js.mjs local-backend/test_finance_candidates_js.mjs local-backend/test_finance_js.mjs local-backend/test_finance_history_js.mjs local-backend/test_finance_disclosure_js.mjs local-backend/test_notification_local_ledger_js.mjs qa/p07-final/finance-offline-fixture.test.mjs qa/task45/*.test.mjs
node scripts/check_js_module_graph.mjs
node scripts/check_storage_contract.mjs
node scripts/audit_async_interactions.mjs
npm run build
node qa/aeris-release/ci-pages-build.mjs artifacts/task63/pages.json
```

WebView2 脚本使用 Windows PowerShell 与 Task57 相同的 SDK。测试将日志和临时文件放到忽略的 `.wrangler/task63`。设置 `TASK63_TRACE=1` 记录 API 时长，`TASK63_NODE=1` 可重放原 Node 代理路径。Windows 的 python 应指向实际解释器。

与 Task64 的 `dcaebf10` 做本地 merge-tree 检查，冲突在 keyed-list、unified-search 和 finance/app 的导入，以及财务行渲染尾部。合并时保留 `cancelFlips` 和 `attachSwipeActions`。在 `reconcileKeyedRows` 返回后保留 `ledgerSwipe?.reconcile()`，翻页和忙碌状态已经在 `updateControls` 写入。列表外层 FLIP 与子元素横滑保持分离，退出时两边都要清理。保留 Task61 的关闭流程。无新安装 URL。统一候选重新生成资源标识和离线摘要。

本分支只交付 Draft PR。最终提交的原生 Core CI 作业、Git Preview 和产物身份由对应 PR 正文和检查页记录。发布、主线和回滚留给 Task58。若需撤回，在联合分支移除本任务功能差异并重新计算资源摘要，不需回退数据。
