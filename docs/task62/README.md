# Task62 · Aeris 流体导航

[慢速演示](slow.mp4) · [连续操作](continuous.mp4) · [360 次分段切换](performance.json) · [320 次路由切换](history.json) · [Chrome](chrome.json) · [WebKit](webkit.json)

从 [Task58 #255](https://github.com/WYJ0904/thewyj.uk/pull/255) 已验收的 `a3ef3580` 创建分支，包含 [Task53 #251](https://github.com/WYJ0904/thewyj.uk/pull/251) 的 `3c6988bb`。合入主线的 [Core CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/50463051184) 成功后收到 Task58 放行。功能提交 `b6d5e9d4`，独立资源提交 `65a4374d`。本文记录本地结果。Draft PR 正文另列对应提交的 Hosted CI 和 Pages Git Preview。由 Task58 协调集成与生产发布。

[320px 英文](english-320.png) · [日文](japanese-320.png) · [普通逐帧](motion.png) · [减少动效](reduced.png)

## 行为与接口

[导航](../../js/core/design-system.js) 仍按 Task53 的真实路由设置唯一的 `aria-current="page"`。原有 17 个链接、桌面侧栏和移动抽屉共用同一个标记。工作空间切换键保留为操作。登录、学习和试用区继续由原控件处理快捷键，避免同一事件既激活原处理器又触发一次模拟点击。剪贴板、搜索及动态收件箱的筛选支持方向键、Home、End 移动焦点，Enter、空格交给原生按钮。切换焦点不发起检索或归档。选中项是 Tab 顺序入口，焦点环独立显示。

[动效引擎](../../js/core/motion.js) 的 `placeSelectionIndicator(marker, selected, box)` 接受装饰节点、已选目标和容器局部坐标，空几何会取消并隐藏。指示器不接收点击，标记为 aria-hidden。普通标签、分段和侧栏共用实现。先写真实终点，再在独立 translate、scale 通道播放偏差。背景随位置和尺寸变化，文字与点击区保持原位。用 Task52 的 flipTrack 和 springAt 按 10 ms 步长预采样，标准时长 240 ms。反向时读取浏览器当前插值并带入在途速度。旧动画只能清理自己的引用。低并发、低内存或节流偏好采用 140 ms 两帧。系统或 WebView 减少动态效果、P07 关闭、无 WAAPI 或无独立变换时直接定位。

沿用 installMotionSystem 单次安装与 createMotionScope。每个列表复用一个标记，动态移除时取消动画、撤销观察并丢弃待执行任务。尺寸、字体、文案或方向变化合并到下一帧。隐藏侧栏不循环申请帧，恢复后按真实目标定位。页面隐藏、偏好切换及销毁释放在途动画。无新导航层、依赖、存储键和手势识别器，不捕获指针。触摸滚动、抽屉、原生返回和 Task52 拖动保留原有优先级。未改路由写入、工作空间访问记录、草稿、权限或服务端合同。

## 设计依据

- 对照 [React Aria Tabs](https://react-aria.adobe.com/Tabs) 和 [Material UI Tabs](https://mui.com/material-ui/react-tabs/) 区分焦点移动和激活。按 [WAI-ARIA Tabs](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/) 保留现有快速面板的直接激活，并为可能加载远程数据的筛选采用手动激活。
- [ARIA26](https://www.w3.org/WAI/WCAG22/Techniques/aria/ARIA26)、[焦点可见](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html) 和 [交互动效](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html) 分别用于当前页面、键盘验证与即时降级。中断采样使用 [Animation.currentTime](https://developer.mozilla.org/en-US/docs/Web/API/Animation/currentTime)。
- 依照 [Aeris A+](../aeris/A_PLUS.md)、[I01](../ui-rebuild/i01/DESIGN_SYSTEM.md) 与 [Task52](../task52/README.md)。frontend-design 和 design-taste-frontend 用于保留原有字体、品牌色、间距与反馈密度，ui-ux-pro-max 复核触摸、历史与焦点。Impeccable 正常及减少动效各采 9 帧。普通模式背景移动约 184 px，最大越过终点约 1.1 px。切换实际面板时六个祖先容器高度变化被报告，控件本身位置稳定。减少动效为 0 ms。复核发现按压透明度跳变和悬停底色重叠，修复后重新采样，仅标记的位移和缩放参与动画。
- Hallmark 对 index.html、design-system.css、spatial-experience.css 同口径静态扫描，基线 218 项 FAIL，候选 214 项，减少四处指示器宽高补间。含渲染的候选扫描有 215 项 FAIL，不宣称整站审查通过。Impeccable 另报六个原有弹性曲线提示。未重做全站视觉。

## 实测

使用隔离 Miniflare、临时 D1/R2、真实 Pages 处理器和合成账号。Chrome 159 与 Playwright WebKit 27.2 测试三语切换、320/844/1024/1440 px、390px 暗色触摸模拟、折叠和抽屉、延迟状态、纵向动态列表、隐藏后恢复和卸载、焦点、历史和降级。Chrome 附加双核提示及 4 倍 CPU 节流，搜索和通知筛选键盘路径。两引擎静止几何误差均不超过 0.41 CSS px。通过 Playwright 可访问性快照检查选中语义，未用真人读屏器、实体手机、原生 WebView 或实际低端硬件。

- 在英文试用页将真实动画定位到 40 ms，立即反向，对比旧动画当前位置、宽高与新动画首帧。Chrome 最大误差 0.0043 px 以内，WebKit 0.0043 px 以内。侧栏用 50 ms 实际中间位置返回再前进。诊断定位仅用于中断断言，性能测试保持原速。
- Task53 原有 36 组尺寸、语言、主题组合及触摸抽屉通过，另有 12 个流程通过。包含跨空间双滚动位置、词表、文本工具、FileList 与参数、传输和账本子页、换号、权限拒绝、会话撤销、带查询与锚点的深链。Task54 免费超额提示、隐藏输入、返回与草稿回归通过。79 项既有组合测试及 27 项 SW 安装测试通过，Task53 受保护页面断网重载、联网恢复和另一空间草稿回归通过，126 个模块、449 条导入、41 个前端键族。
- 首轮压力测试发现刷新账户时重复写入相同 P07 值导致 360 次均无动画，改为策略变化才写入。窄屏截图发现英文长词重叠，改用自然换行并逐个断言文字不溢出。WebKit 最初报告 ResizeObserver 循环，基线三次也可复现。单独延后顶栏高度写入后消失，最终将它合入已有的视口更新帧，删除重复观察器。原断言复跑通过。

## 性能与资源

同机 Chrome、1440×960、禁用 SW。依次以主线 Git 静态资源与本分支资源驱动同一真实试用页。预热 18 次后，每组 60 次，共六组，每次触发真实点击并采两帧，逐次检查面板与选中项。组间等待 650 ms 后强制回收，再读取 CDP 计数。帧间隔不包含批次间等待。点击耗时只覆盖同步处理，布局和任务计数覆盖整个采样区间。

| 指标 | a3ef3580 | 65a4374d |
|---|---:|---:|
| 帧间隔 p50 / p95 / 最大 ms | 12.4 / 29.2 / 58.4 | 12.4 / 25.1 / 33.4 |
| 720 次采样中超过 25 ms | 75 | 43 |
| 点击同步处理 p50 / p95 ms | 18.4 / 28.8 | 14.3 / 19.0 |
| 布局 / 样式重算次数 | 1399 / 2581 | 1080 / 1959 |
| 脚本 / 主线程任务 ms | 1158 / 9610 | 1256 / 9143 |
| JS 堆增量 B | 164956 | 208304 |
| 单标记并行动画峰值 | 2 | 1 |
| 监听器 / DOM 节点 / 残留动画净增 | 0 / 0 / 0 | 0 / 0 / 0 |

360 次均观测到在途动画，各批次停止后为零。对应 65a4374d 的试用页监听器为 1,037 个，DOM 节点为 17,661 个，分批回收后数量不变。最终样本脚本耗时、堆增量均有上升。中间版本同口径帧间隔 p95 为基线 41.7、候选 50.0 ms，主机同时有多项开发任务，单轮变化不足以证明普遍加速或永久无泄漏。另用同一文档做 8 批各 40 次实际登录/注册路由切换，批次间隔 31 秒以遵守浏览器历史写入频率。逐次检查真实 URL、选中状态、面板，分批核对输入草稿，最后后退、前进。逐批计数见 history.json。

## 复现与集成

```sh
node qa/task62/browser.mjs
node qa/task62/browser.mjs webkit
node qa/task62/performance.mjs
node qa/task62/history.mjs
node qa/task62/demo.mjs
node qa/task53/browser.mjs flows
node qa/task53/browser.mjs matrix
node qa/task53/browser.mjs offline
node qa/task54/limit-return.mjs
node --test local-backend/test_i0*.mjs local-backend/test_motion_js.mjs local-backend/test_core_js.mjs local-backend/test_home_widgets_js.mjs local-backend/test_v6_ui_contracts.mjs local-backend/test_tools_js.mjs local-backend/test_membership_js.mjs local-backend/test_language_js.mjs qa/task45/locale.test.mjs qa/task53/navigation.test.mjs qa/p07-release/sw-install.test.mjs
node scripts/check_js_module_graph.mjs
node scripts/check_storage_contract.mjs
node scripts/audit_async_interactions.mjs
npm run build
node qa/aeris-release/ci-pages-build.mjs artifacts/task62/pages.json
node qa/p07-release/sw-install-browser.mjs --source HEAD --label task62 --out artifacts/task62/sw-fresh --cases slow
```

测试产物写入忽略路径。慢速演示 8.72 秒，仅在录屏上下文把指示器播放速率设为 0.25，业务即时执行。连续操作 14.84 秒，使用正常播放速率，登录在独立上下文完成。两段均裁去开头等待并转为 H.264。

资源标识 `20261219-aeris-task62-fluid-navigation`，独立生成 102 个文件的版本引用及摘要。保留 81 个核心资源、140 个必需 URL 和 131 个摘要。本地 Pages 白名单两次构建比对通过，共 334 个文件。原 900 ms 延迟、45 秒限制的本地安装为 44,491 ms，余量 509 ms。集成时取功能和验收改动，合并共享文件时保留各自的生命周期清理，最后统一重建版本与 SW 摘要。回退可移除功能改动并重新生成整套静态发布资源。无需更改数据库、业务状态、权限或 Android。Task26 保留 CLOSED_WITH_OWNER_WAIVER，Task50、Task51 和 DS 历史问题另计。
