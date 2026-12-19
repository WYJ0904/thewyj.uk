# Task61 · Aeris 移动底部面板

从 [Task58 合入提交 a3ef3580](https://github.com/WYJ0904/thewyj.uk/pull/255) 建独立工作树。功能提交 `1580958e`。只改 Web，未改账户、权限、数据合同、Android 或共享配置。发布由 Task58 统一协调。沿用 Task26 CLOSED_WITH_OWNER_WAIVER、Task50 验收缺口和 Task51 历史例外。

[原速录屏](sheets.mp4) · [中文工作台](detail.png) · [英文深色搜索](search.png) · [三语矩阵](matrix.tsv) · [测量数据](results.json) · [本地脚本](../../qa/task61/browser.mjs) · [访客 Preview](../../qa/task61/preview.mjs)

## 使用与退出

- 工作台卡片的“详情”和全站搜索在 760 CSS px 及以下支持多档拖动。常用位置占可视高度的 56%，至少留 388px 给操作内容。展开时搜索使用 88dvh 以内，短详情上限 640px，均受实际可视高度和安全区限制。两档不足 80px 时仅留可用的一档，保留关闭键。761px 起仍用桌面弹窗。
- 拖柄是 104×44px 的按钮。点按、Enter、空格、上下方向键或面板内 Alt+↑/↓ 可切换高度。搜索输入框原有 Tab 切换范围、方向键选结果与 Enter 执行不变。关闭键和 Esc 走原弹窗栈。拖动中 Esc 只取消本次拖动。
- 拖柄外的整个内容区始终归浏览器，滑到列表顶部也不会接管下拉。保留水平滚动、缩放、系统边缘手势。阻力、动量和吸附都不调用业务操作。只有明确下拖越过低档、满足位移和速度条件，且回弹期间没有被打断，才向仍处于最上层的宿主请求关闭。搜索通过原控制器取消防抖和请求。
- 既有单档滑动保留在剪贴板设备、付费协议和主页预览。其他未纳入的面板保留原显示方式及显式退出流程。旧通用回调的立即关闭会跳过管理员脏表单的非立即关闭检查，故由宿主明确列出可滑动关闭的面板。编辑、确认、站内消息、凭据与危险弹窗均不经过滑动回调。没有改写原按钮、Esc、放弃确认、提交或同步规则。

## 交互与实现

[Android 部分展开示例](https://developer.android.com/develop/ui/compose/components/bottom-sheets-partial) 提供分档参照。[React Aria](https://react-aria.adobe.com/examples/sheet) 用于核对位移、速度与遮罩。[W3C 模态对话框](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)、[拖动替代](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html)、[指针取消](https://www.w3.org/WAI/WCAG22/Understanding/pointer-cancellation.html) 和 [焦点不被遮挡](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html) 指导初始焦点、关闭恢复、点按替代和取消。依 [touch-action](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/touch-action) 在起手前区分拖柄与滚动区。无移植代码、第三方依赖或新安装 URL。

- [适配器](../../js/core/motion.js) 沿用 `attachSheetAdapter`。新增 `resizable` 和 `swipeDismiss` 选项，布局与退出分开判断。每次打开新建 `createMotionScope`，关闭时解绑，复用 WeakMap 控制器。只在主指针从拖柄起手且无其他 `gestureOwners` 时捕获。处理反向、第二指、失焦、丢捕获、页面隐藏、尺寸变化和取消后的合成点击。原生返回/路由关闭会同步撤销未完成的动作。
- 复用 [Task52](../task52/README.md) 的 `createVelocitySampler`、`resistBounds`、`createMotionTrack` 与 `springAt`。位移用 px，速度用 px/s，绝对时间采样。每帧合并指针更新。过拉时保留操作区位置，停止后恢复滚动容器尺寸。接手动画时用最后绘制的坐标。系统 reduce、Android 减少动效标记或 P07 关闭时保留直接操控，跳过空间补间。
- [Task55](../task55/README.md) 的文件职责、加载顺序与 Aeris A 变量沿用。工作台样式维护共享面板，空间层适配搜索。复用设计系统的 `--ds-overlay-height`、`--ds-overlay-top` 和安全区，仅重算可用档位。保留弹窗栈的 inert、焦点、背景锁和三语标签。没有缩放应用根节点。
- frontend-design、design-taste-frontend 和 Hallmark 用于对照原应用密度、层级、按钮、令牌和边界。ui-ux-pro-max 用于命中区域和等效操作。Impeccable 检查普通与减少动效。其固定视口工具无法测出嵌入页面内的 RAF 时间，另用 Playwright 控制时钟采同一访客搜索面板。普通模式拖柄 y 从 335px 到 92.2px，280ms 约越过 1.2px，减少动效在首个 16ms 采样点已到位。独立复核发现过拉时操作区上移，复拍两个位置均固定在 y=779–822px。机械扫描基线 32 项，当前 33 项，多一个重复的 modal-panel 底部间距提示，未标具体弹窗。其他全站提示保留，未据此重做视觉。

## 本地验收

使用 Chrome 159、Task37 临时 D1、真实 Pages handlers 和合成账户。录屏使用另一个已登录页面，不含登录输入。矩阵逐行核对两个面板的位置、命中、文字溢出、命名和背景锁。

| 场景 | 结论与边界 |
| --- | --- |
| 语言与布局 | 中文、英文、日文 × 明暗 × 320、390、640、760、761、768、1024、1440、1920px × 两类面板。初版 320px 下详情的六个组合没有第二档，已修正。筛选标签改为原生横向滚动，保留选中项可见。 |
| 操作 | 390×844 实测慢拖、越界、反向、快速关闭、回弹中接手、Esc、失焦、丢捕获、pointercancel、横移和边缘触摸。125px 上拉越界约移动 38.67px。接手同事件前后差 0px。修复 Esc 后在遮罩上松手产生的误关，后续正常点击遮罩仍可关闭。 |
| 滚动与焦点 | 28 条搜索结果，正反滚动不带动背景。取消前后列表末尾均为 scrollTop 1163，修复早期丢失 10px。Tab 循环、键盘选项、初始焦点和关闭后回到入口，旋转跨断点保持查询，切到日语更新标签。模拟 338px 视觉视口和 43px 偏移，面板底边 y=381。 |
| 退出安全 | 真实管理员编辑合成用户备注，下拉仍在，Esc 进入嵌套确认。下拉不确认，取消后原备注和背景锁均在。管理员非 GET 请求为 0。 |
| 生命周期 | 12 次开关、快速重开、模拟原生返回、Android 减少动效标记、系统 reduce、隔离 P07 关闭。强制 GC 后第 3 和第 12 次事件监听器均为 1089。单次结果不能证明长期无泄漏。 |

## Android WebView

[旧版键盘原状](ime-before.png) · [兼容后](ime-after.png) · [展开详情](webview-detail.png)

独立冷启动 Android 16 API 36 x86_64 模拟器，系统 WebView 133.0.6943.137，412×915 CSS px。使用本机临时测试壳和 adb 反向映射的隔离站点，未使用 Aeris APK、实体手机或真实账户。首轮系统无响应、登录等待超时。系统恢复后实测触摸打开详情、半屏上拖全展开、取消后保持展开、关闭、搜索、原生输入法、系统 Back、列表滚动和解锁。测试后回收转发、临时壳和模拟器。

[Android 窗口边衬说明](https://developer.android.com/develop/ui/views/layout/webapps/understand-window-insets?hl=zh-CN) 记录 WebView 从 139 开始按输入法调整视觉视口。133 实测键盘显示时可视高度仍为 915px，VirtualKeyboard 矩形高度为 0。搜索在此类旧版 WebView 初始展开，输入框上沿从约 460px 提至 167px，首条结果底边约 422px，四项完整可见。键盘仍会覆盖屏幕下部，可按系统返回收起。此次未测试实体系统手势分发、原生外壳、TalkBack、iOS 或新版 Android WebView。浏览器测试的边缘触摸不代表物理返回手势。

## 性能与复现

同一 Chrome 159、390×844、触屏模拟、无 SW，工作台学习详情打开后，鼠标下移 42px 分 12 步，停 95ms，释放等 500ms，重复八组。断言实际位移和归位。CDP 整段差值，RAF 包含等待，前后强制 GC。登录、启动和录屏不计入。单轮对照在共享主机进行，不能外推设备帧率。

| 指标 | a3ef3580 | 1580958e |
| --- | ---: | ---: |
| 帧间隔样本 | 1289 | 1391 |
| p50 / p95 / 最大，ms | 4.2 / 8.4 / 20.9 | 4.2 / 4.3 / 10.2 |
| 超过 25ms / 估算漏帧（60Hz）/ 长任务 | 0 / 0 / 0 | 0 / 0 / 0 |
| 布局 / 样式重算 | 16 / 494 | 32 / 1637 |
| 主线程任务 / 脚本，ms | 1197.7 / 87.5 | 1706.0 / 94.3 |
| JS 堆增量，B | 73332 | 113008 |
| 监听器 / DOM 节点增量 | 0 / 0 | 0 / 0 |

本次 p95 较低，实际布局、样式、主线程和堆开销升高。两档切换需要重设滚动容器，拖动及回弹按帧更新面板和操作区位移。尚不能声称整体加速。移动矩阵测得详情和搜索底部内边距分别为 20px 和 8px。录屏保留 14.36 秒原速交互，去掉前 6.2 秒冷启动。冷启动中出现连接慢提示，随后自动进入首页。早期失败和原始采样留在忽略目录 `.wrangler/task61`。

```sh
# 在 a3ef3580 仅放入同一 QA 脚本做 before，候选执行其余命令
node qa/task61/browser.mjs before
node qa/task61/browser.mjs after
node qa/task61/browser.mjs gestures
node qa/task61/browser.mjs admin
node qa/task61/browser.mjs recovery
node qa/task61/browser.mjs matrix
node qa/task61/browser.mjs record
node local-backend/test_task35_unified_search_js.mjs
node --test local-backend/test_home_widgets_js.mjs local-backend/test_i07_motion_engine.mjs local-backend/test_motion_js.mjs local-backend/test_i02_css_contracts.mjs qa/task45/*.test.mjs qa/task54/*.test.mjs qa/task57/*.test.mjs scripts/test_release_contract.mjs qa/p07-release/sw-install.test.mjs
node scripts/check_js_module_graph.mjs
node scripts/check_storage_contract.mjs
npm run build
node qa/aeris-release/ci-pages-build.mjs artifacts/task61/pages.json
node qa/task61/preview.mjs "$PREVIEW_ORIGIN"
```

## 集成与回退

独立分支 `codex/task61-bottom-sheet`。原生 CI、Git Preview、Linux 清单及最终 SHA 记录在本分支 PR，以上本地数据不替代托管验收。版本生成单独提交，集成时使用最终资源标识重新执行 `scripts/update_asset_release.mjs` 和 `scripts/update_task27_publication.mjs`。无需新增安装资源、数据库迁移、远端开关或原生改动。若需回退，在集成分支还原功能提交并重新生成对应版本摘要，复跑构建与验收。不要将候选单独合入 main。
