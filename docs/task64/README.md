# Task64 · Aeris 列表滑动快捷操作

[正常动效录屏](swipe.mp4) · [减少动效录屏](reduced.mp4) · [触摸采样](flow.json) · [设备和语言](matrix.json) · [错误路径](failures.json) · [生命周期及性能](lifecycle.json) · [Windows WebView2](windows.json)

在通知中心或账本的活动流水上向左滑。松手只会露出按钮，点按钮才归档、移出归档或打开原编辑器。反向滑动、点行内容、切换列表项或按 Escape 收起。桌面仍可直接使用通知详情和流水的原按钮。编辑器继续要求显式保存。滑动入口不做删除、记账、退款、确认回执或本地撤销。

## 集成边界

基线为 [Task58 #255](https://github.com/WYJ0904/thewyj.uk/pull/255) 的 `a3ef3580`。Task58 确认 [Task62 #259](https://github.com/WYJ0904/thewyj.uk/pull/259) 的 `e533c6a3` 通过前置 Web 验收后建树。候选独立评审，生产窗口由 Task58 安排。

- Task63 仍拥有流水列表的稳定键、顺序、增删、FLIP、行根 `translate` 和 `scale`。Task64 在 `#financeTransactionList` 委托监听，沿用 `[data-finance-transaction]` 和原 `[data-finance-edit]`。不改键、签名、行模板和 API。仅当前行临时追加一个原生按钮，用 `--swipe-x` 平移行内直接子元素。后台重绘后核对节点身份，保留未变化的行，替换或权限变化时清理。子页切换、hide、resetAccount 和服务端拒绝时先 reset，再停放、隐藏或清空。集成时合并 motion 导入，保留 Task63 的 cancelFlips 和两边清理。
- Task34 以 `source:id` 识别收件箱消息。监听器挂在持久化内容宿主，筛选、重绘、语言切换、关闭及账户变化时清理。仅手指或笔从行内容发起，跳过操作按钮、链接、表单与系统边缘。普通滚动、Task53 侧栏、Task61 面板和 Task65 下拉刷新保持各自手势。Task66 的课程不在两个监听容器内。
- 复用 Task52 现有 `motion.js` 内的按文档手势所有权、速度采样、边界阻力、物理轨迹和生命周期作用域。滑到最远也只展开。原标准入口与键盘保留，手势进度不写历史或账户存储。

## 交互依据

按 [Apple HIG 手势](https://developer.apple.com/design/human-interface-guidelines/gestures) 和 [列表](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables) 保留系统返回、原点击选择、聚焦和显式按钮。参考 [Ionic 滑动项](https://ionicframework.com/docs/api/item-sliding) 的尾侧动作、按拖动比例显示和一次收起其他项。[WCAG 2.2 拖动替代入口](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html) 对应标准按钮可单击操作。[touch-action](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/touch-action) 只设在适用行，保留纵向平移和双指缩放。未引入新依赖。

1. [手势控制器](../../js/core/motion.js) 按 6 px 起判，横向位移须大于纵向的 1.35 倍，左侧保留 28 px 给 Task53，右侧保留 Task52 的 18 px。只有已认领横滑才捕获指针和拦截单指 touchmove。Chrome 曾在甩动后收到下一次按下和抬起却不派发 click，保留原失败记录，修正后仍只接受独立 click。
2. 首次激活时批量读取按钮宽度、标题起点与通知元信息高度。移动按帧合并，越界按半径 24 px 增阻。超过半个按钮宽度或至少 16 px 且速度达到 650 px/s 时按位置或最新速度方向吸附。反向截断采样历史。松手后按 Task52 轨迹回弹，可中断。系统或 WebView 减少动效、P07 关闭及低性能路径即时落位。取消、丢捕获、滚动、失焦、历史返回和隐藏释放临时监听、指针与帧。
3. [通知](../../js/account/security-center.js) 沿用当前会话的 `POST /api/notifications/archive`。校验 `ok`、来源、消息 ID 和 archive/unarchive，成功才刷新。按账户和消息锁定进行中的请求，详情和快捷取同一锁。失效旧账户回调不更新新页面。失败保留原行和错误提示。断网快照不开放归档，网络在操作中失效不自动回放。只有已归档列表使用服务端实际支持的移出归档。
4. [流水](../../js/finance/app.js) 仅在当前账本、当前账户、授权有效、记录可编辑时复用原编辑按钮。已删除、原生待同步、不可用状态不展示入口。展开期间隐藏原行操作，防止删除目标移动到手指下方。未改 Task17 权益、金额、精度、版本、同步队列、恢复或二次验证。

## 视觉与复核

以 [Aeris A+](../aeris/A_PLUS.md)、[I01](../ui-rebuild/i01/DESIGN_SYSTEM.md)、[Task34](../TASK34_UI_UX_HOTFIX_REPORT.md) 的现有列表为准。frontend-design 和 design-taste-frontend 用于维持行密度、控件层级和品牌色。ui-ux-pro-max 用于单指替代、触摸面积与焦点。Impeccable 的独立逐帧复核发现首字被裁，改为保留操作对象开头、尾部省略，复拍两种模式后确认修复。英文时间与优先级曾重叠，现保留原头部高度，放不下的时间换行并裁切，收起即恢复。窄屏堆叠账本保留金额符号与时间。Hallmark 的 index.html 和 product-ui.css 静态扫描在基线和候选各报 151 项 FAIL，包含渲染的检查报 168 项。整页设计扫描仍有遗留问题，不列为通过。

录屏取自本机 Chrome 的实际产品页面，390 × 844，CDP 触摸，30 fps，原速 H.264，普通 21.97 秒，减少动效 20 秒。登录后开始，数据由临时 D1 生成。正常和减少动效使用同一编辑、反向、归档和移出归档流程。无生产账户或真实流水。

[英文窄屏通知](english.png) · [日文暗色流水](japanese.png)

## 验收和生命周期

[浏览器脚本](../../qa/task64/browser.mjs) 使用 Task37 的临时 Miniflare D1/R2、实际 Pages handlers、独立合成会员及免费账户。所有请求落在本机回环地址。WebView 流程使用 Windows WebView2 和 CDP 触摸输入，临时密码经 stdin 传入。脚本在 finally 关闭 context、浏览器和本地服务。录屏不含登录或凭据。网络故障由 Playwright 在本机注入。

| 场景 | 验收内容 |
| --- | --- |
| 跟手、速度和反向 | 拖动 12 / 25 / 40 / 55 / 70 px，实测内容偏移相符，按钮透明度从 0.15 增至 0.875。90 px 输入受阻后约 87 px。相同 32 px 慢滑回弹，30 ms 快滑展开。反向、取消、Escape、两侧边缘、点原行收起，均未提交。 |
| 动作与错误 | 归档与移出归档分别核对一次 POST 和 D1 的 archived_at。拒绝 403、503、200 错误消息 ID、断网、原生 30 s 超时各只尝试一次。原行高度、可见性、焦点、错误状态和 D1 未写入均有断言。详情和手势入口同时点击同一消息也仅发一个请求。 |
| 流水 | 501 条合成数据，首批渲染 100 行。长滑没有写请求，展开后原删除按钮不可见，取消后可见，编辑器 ID 与滑动行一致。未执行真实保存、退款或删除。 |
| 作用域 | 首屏 30 通知，纵滑后面板滚动 329 px，抽屉保留。账本纵滑改变页面位置。切设置、切学习再返回、浏览器返回和前进时，收起快捷项且还原账本子页。A 展开后退出，B 无 A 行和展开状态。用 B 的原登录上下文尝试归档 A 消息返回 404，读取账本返回 403，A 的记录未变。 |
| 输入与布局 | 320 日文暗色减少动效、390 英文浅色 WebView 属性、390 中文暗色 P07 关闭、1440 英文暗色混合触摸及鼠标键盘，检查文案、时间与徽标无相交、标题左留白和按钮点击区域。另测 390 中文浅色正常及减少动效。桌面原详情归档和财务编辑保留。 |
| WebView | Windows WebView2 159.0.4402.55，420 px，通过 CDP 注入触摸事件后每个列表各出现一个 80 px 按钮。关闭通知会清理，点编辑进入已有记录。未测 Android 原生 WebView、实体触屏、真人读屏及实际 iOS 系统边缘返回。 |

早期测试保留了几类失败。首次把登录站内消息回执误计为滑动请求，现从打开列表开始记录全部相关写入。切回账本后后台同步曾清空未变更的行，现按真实节点核验。首次跨账户探针漏掉上下文导致两次 401，第二次复用 POST 正文发送 GET 导致夹具 500。现分别复用 B 的真实同源 GET 与 POST，严格断言 404 和 403。纵向惯性未结束时首个横拖被滚动取消，独立手势测试等待浏览器 scrollend 并验证真实滚动距离。WebView 首次过早点击账本，现等待页面启动完成与账本面板可见。

### 性能

Windows Chrome 159 无头，390 × 844，CDP，服务工作线程关闭。预热后 3 批各 8 次连续展开与反向收起。每批强制 GC 后采样。含自动化等待、采样开销和空闲帧。全程 2,245 个帧间隔，p50 为 9.7 ms，p95 为 15.6 ms，最大 81.4 ms，10 次超过 25 ms。Long Task API 未记录长任务。布局计数增加 72，样式重算增加 858，脚本耗时增加 0.583 s，任务耗时增加 6.828 s。并非实际设备刷新率或相对提速结论。

| 累计轮次 | DOM 节点 | 监听器 | JS 堆 B |
| ---: | ---: | ---: | ---: |
| 0 | 20,771 | 1,127 | 8,779,948 |
| 8 | 20,771 | 1,127 | 8,833,376 |
| 16 | 20,771 | 1,127 | 8,863,304 |
| 24 | 20,771 | 1,127 | 8,876,888 |

快捷按钮峰值 1，结束后按钮和活动标记均为 0。节点、监听器未净增。JS 堆增量 96,940 B，包含探针保存的帧间隔，本轮不能排除长时间运行泄漏。

## 构建、复验和发布

功能提交 `fe69363b`，资源标识 `28f88b34`，布局修正 `f06e99a1`，清理调用对齐 `9261e427`，最后刷新摘要 `423d9aae`。功能改动涉及 [动效](../../js/core/motion.js)、[收件箱](../../js/account/security-center.js)、[账本](../../js/finance/app.js) 和 [既有样式](../../product-ui.css)。其余运行时差异由原资源脚本生成。以 Task62 的 `b6d5e9d4` 和 12 月 19 日 17:43 的 Task63 在制快照对四个文件归一化资源查询后做了本地合并预演，三份 JS 语法通过，账本两边各有 5 个清理调用。此预演不代表联合运行或最终验收。Task58 负责集成并统一生成最终资源查询和 SW 摘要。

[本地构建摘要](build.json) 记录 334 文件两次生成一致，81 个核心 URL，140 安装 URL、131 条完整性摘要。Pages Functions 编译、126 个模块 449 条导入、41 存储键族、功能审计与 49 个组合测试通过。合成 D1 的 Task34 通知、Task16 的 11 项及 Task17 客户端模型和权限合同通过。900 ms 延迟下本地 Chrome 安装 44,368 ms，随后 140 项离线内容与预期匹配。距离 45 秒上限仅 632 ms，联合候选须重测。

```sh
node qa/task64/browser.mjs flow
node qa/task64/browser.mjs matrix
node qa/task64/browser.mjs failures
node qa/task64/browser.mjs lifecycle
node qa/task64/browser.mjs webview
node qa/task64/browser.mjs demo
node local-backend/test_task34_notification_center_js.mjs
node local-backend/test_task16_d1_js.mjs
npm run test:task17
node --test local-backend/test_i07_motion_engine.mjs local-backend/test_motion_js.mjs local-backend/test_home_widgets_js.mjs qa/task54/lifecycle.test.mjs qa/task54/contracts.test.mjs qa/p07-release/sw-install.test.mjs
npm run build
node qa/aeris-release/ci-pages-build.mjs artifacts/task64/pages.json
npm run cf:check
node qa/p07-release/sw-install-browser.mjs --source HEAD --base a3ef3580 --cases slow --out artifacts/task64/slow-review
```

本节仅记录本地证据。独立 Draft PR 正文记录最终 SHA、GitHub Hosted、Git Preview 及 Task58 集成进度。不单独推送 main 或部署生产。无 Android、数据库、开关、生产账本、付费资源或权限变更。回退由 Task58 按实际联合部署选择上一已核实版本，代码回退移除手势挂载、归档改动及样式，按原脚本统一重建摘要。保留 Task26 CLOSED_WITH_OWNER_WAIVER、Task50 验收不足、Task51 既有例外和 DS 独立遗留问题。
