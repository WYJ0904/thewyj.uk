# Task65 · Aeris 下拉刷新

从 [Task58 验收主线 a3ef3580](https://github.com/WYJ0904/thewyj.uk/commit/a3ef3580db857a189f3fdfc2154243ebd4e4554f) 独立开发。仅向两条只读路由开放。提交供 Task58 集成，生产发布、用户版本号和三语发布日志归统一窗口。

[原速录屏，20.64 秒](pull.mp4) · [日文深色阈值](armed.png) · [弱网中切换英文](pending.png) · [减少动效](reduced.png) · [请求与时序](matrix.json) · [性能原始值](performance.json)

录屏来自 Windows Chrome 159 移动触摸模拟，390×844。剪去启动等待，依次为中文系统状态与日文 Web 更新。每段含未达阈值、松开刷新、等待真实 200、再次刷新遇到注入的 503 和复位。[录屏请求记录](record.json) 中 200 由隔离 Pages handler 返回，测试在发出请求前加 1200 ms 等待。未用独立演示页、真实用户数据或生产接口。

## 页面与接口

| 页面 | 读取与状态 | 原有合同 |
| --- | --- | --- |
| 系统运行状态 `/status` | GET `/api/observability/public`，原 6 秒超时。保留原“刷新状态”按钮 | 显示服务器检测时间与可用性，服务降级也可成功读取。失败保留上次摘要和时间，首次失败保留原错误页。复用 Task57 的模块加载失败重试 |
| Web 更新日志 `/changelog` | GET `/api/changelog`，原 3.5 秒超时。导航旁增加“刷新”按钮 | 仅合并清洗后的非空远端记录。同 build 静态审定内容优先。复用正在进行的启动读取，完成后下一次需重新联网。旧内容可用不表示本次刷新成功。保留选择、锚点和版本链接焦点 |

两条请求继续走 `fetchWithTimeout`、同源凭据与 no-store，解析正文和更新视图后才能报告成功。不主动修改 URL、重新加载文档、重置滚动、提交表单或触发队列。公开路线图与 Android Stable 子视图、试用、课程、答题、账户、财务、编辑、上传等页面均未挂载。Task33 的草稿、Outbox、幂等键、重连和账户隔离，Task56 的 API 合同、鉴权、限流与缓存策略不变。无需服务器、D1、原生、权限、开关或新增第三方依赖。

## 手势与清理

- [app.js](../../app.js) 仅在可用页面挂载 [attachPullRefresh(page, button, refresh)](../../js/core/motion.js)。业务回调接收 AbortSignal 并返回异步布尔结果。初始读取、按钮和触摸共享等待状态，未返回时拒绝第二次触发。按钮支持点击、Enter、空格，保留焦点。成功短暂反馈期间重复下拉不发新请求。
- 非被动 touchmove 只注册在挂载的 section。单指从顶部出发，避让系统边缘、横拖、上滑、交互元素、嵌套滚动和已占用手势。达到 Task52 方向距离且纵向向下占优才占用原 gestureOwners 并取消该次原生移动。无全站 touch-action 或 overscroll 覆盖。未触达 Task61 面板、Task64 行手势和 Task66 卡片。
- 48 CSS px 以内跟手，之后使用 resistBounds 默认半径 56。按手指实际 88 px 判断阈值，速度不替代距离。反向退回阈值内松手取消。createVelocitySampler 采样阻力后的显示位移，springAt 按绝对时间归位。发起时收至 16 px，成功反馈 800 ms、失败提示 2200 ms 后回到原位。这两个时长只控制结果展示。
- 第二指、touchcancel、失焦或窗口大小变化取消拉动。Escape 可中止请求。页面隐藏、离开和路由切换清理在途交互，旧回调按请求身份失效。hidePrimaryScreens 释放 createMotionScope、计时器、帧、节点和手势占用。
- 五项 UI 审查沿用 Aeris A。frontend-design 保留原公共标题层级，design-taste-frontend 只在现有留白内反馈，hallmark 复用主题令牌，impeccable 检查逐帧连续性，ui-ux-pro-max 检查按钮替代、焦点和状态播报。系统 reduce、WebView 减少动效标记或 P07 关闭时保留三语状态文字，取消位移和旋转。

## 本地验证

[浏览器测试](../../qa/task65/browser.mjs) 复用 Task37 隔离 Miniflare、临时 D1/R2、真实 Pages handlers 与 Chrome CDP。更新日志库注入单条合成记录，在读取前由夹具改变标题，检查新内容可见。网络摘要只保存请求类别、路径、方法、状态、耗时和匿名时序。耗时包含拦截等待。两条目标路径均只读 GET。排除了既有遥测 POST 和 UI 策略读取，不能据此断言服务端没有内部维护或限流写入。

| 检查 | 观测 |
| --- | --- |
| [交互矩阵](matrix.json) | 19 组。两页分别测慢拖、快甩、阈值撤销、横向、非顶部、原生滚动、嵌套滚动、第二指、取消、Escape 和失焦。嵌套滚动口为真实页面内注入的测试容器。无效拉动零刷新 |
| 弱网 | 延迟期间连续下拉、点击并切换英文。两个页面各 1 次 GET。按同一文档 Performance 时间轴，系统状态 responseEnd 16844.3 ms、成功 16871.5 ms，更新日志 11541.2 ms、成功 11662.6 ms |
| 失败与恢复 | 分别注入 500、503，浏览器真实离线 ERR_INTERNET_DISCONNECTED，取消 ERR_ABORTED。核实保留内容，恢复网络后手动刷新 200。Task33 幂等记录为 0 |
| [PWA](pwa.json) | 两页安装后断网重载均由 SW 返回。新文档可能仍报告在线，此时显示“刷新失败，请重试”。状态模块离线加载失败不产生状态 GET。恢复联网后直接下拉各一次 200，未重载 |
| [生命周期](lifecycle.json) | 请求中离开页面，旧请求确实中止。再连续 6 次 SPA 往返，始终只有一个提示节点，7 个 GC 后监听器样本均为 1051 |
| [设备降级](variants.json) 与 [桌面](desktop.json) | 两页 320px 暗色，日文 reduce、英文 WebView 标记、中文 P07 关闭，无位移或旋转。1440px 英文桌面键盘重复触发各 1 次，焦点保留 |

## 性能对照

[同一脚本](../../qa/task65/performance.mjs) 交替读取主线 a3ef3580 与功能提交 55538c62 的 Git 静态快照，共四轮。每轮新上下文，390×844、禁用 SW，打开更新日志并预热一次。在同一文档上重复 12 次 42 px 下拉，每次六步、释放后等 450 ms。基线无自定义反馈。RAF 统计含等待，堆和节点在两端主动 GC 后计数。时长为整轮 CDP 指标差值。

| 轮次 | RAF 样本 | p95 / 最大 ms | 主线程 / 脚本 ms | 布局 / 样式重算 | 堆增量 B |
| --- | ---: | ---: | ---: | ---: | ---: |
| 主线 1 | 1574 | 4.3 / 41.7 | 618 / 44 | 0 / 0 | 224272 |
| 候选 1 | 1541 | 4.3 / 25.1 | 2043 / 142 | 48 / 660 | 141872 |
| 候选 2 | 1529 | 4.3 / 33.3 | 2283 / 188 | 48 / 662 | 253312 |
| 主线 2 | 1772 | 4.3 / 29.1 | 712 / 59 | 0 / 0 | 111912 |

每轮恰有一次 RAF 间隔超过 25 ms，无观察到的长任务，节点与监听器净增均为 0。滚动位置为 0，日志接口仅启动读取一次。增加跟手和回弹后主线程、脚本和样式工作量明显上升。另测临时 will-change 提示，主线程两轮分别变慢、变快，未保留。主机存在并行工作负载，样本量有限，无法推出真机帧率或排除长期泄漏。

## 复验、限制与集成

从工作树根目录使用锁定依赖和 Chrome 顺序运行。性能脚本读取 HEAD。原始日志、逐帧材料与临时视频在忽略目录 artifacts/task65。仅测试用的合成行、网络故障与临时账户随 fixture 销毁。

```powershell
foreach ($mode in 'matrix','variants','desktop','lifecycle','pwa','record') {
  node qa/task65/browser.mjs $mode
}
node qa/task65/performance.mjs
node --test local-backend/test_motion_js.mjs local-backend/test_i07_motion_engine.mjs local-backend/test_task33_offline_recovery_js.mjs qa/p07-release/sw-install.test.mjs
node qa/task45/status.mjs
node scripts/check_js_module_graph.mjs
node scripts/check_storage_contract.mjs
node scripts/audit_async_interactions.mjs
npm run build
npm run cf:check
```

- 开发期间 43 项动效、离线恢复、安装合同及 Task45 状态页回归通过。最终模块图 126 文件、449 导入，无环；存储合同 41 个键族。异步反馈审计、白名单构建和 Functions 编译通过。各组按开发时点采样，最终 Git Preview 与原生 CI 以 PR 回执为准。
- 首次嵌套样本的内联高度受 CSP 限制，修复为 CSSOM 设置并校验实际滚动。离线策略提示使固定坐标失效，现定位实际标题。瞬态成功改为逐帧观测，同时核对第二次完整响应。排除页启动读取与取消区分统计。一次状态初载在原 6 秒超时处中止，后续原条件复测通过，未调整超时。
- 首轮离线冷启动的状态模块无法取得，重试复用 Task57 createRetryableImport。保持相同安装 URL 数。断网新文档即使 navigator.onLine 为真也需显示失败，已加载页面收到 offline 事件时另测离线专属提示。三语切换现在会同步刷新上次状态摘要，并保留 aria-busy。
- 静态设计扫描对整份 index.html 报出 28 项提示，含对比度、图片、间距、进度条及阴影，未把整站审计标为通过。另用真实触摸逐帧复核本次控件。未实测实体设备、Android WebView、iOS Safari 或生产。
- 首版 96bff021 的 Task57 PWA 升级回归通过。损坏、缺失与 503 保留旧壳，正常升级后离线登录、草稿恢复、收藏离线 0 条、联网后 1 条，账户和设备隔离通过。首轮 Preview 记录保留在 PR。Task58 组合复核时发现动态拼接的六个文案键未通过 Task45 调用审计。本分支在 `node --test qa/task45/locale.test.mjs` 复现 pull.drag 失败，改为实际使用的显式映射，未改测试。
- 最后单独运行 `node scripts/update_asset_release.mjs 20261219-aeris-task65-pull-refresh-r2` 与 `node scripts/update_task27_publication.mjs`。合并时保留功能改动，统一重新生成发布标识和摘要。81 核心、140 安装、131 摘要，未追加安装项。回退时撤销本功能与挂载，按集成版本重建资源并复验旧壳升级。无数据迁移或原生回退。
