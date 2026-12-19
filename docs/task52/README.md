# Task52 · Aeris Advanced Motion

Web 版本 v2026.12.19.1，资源标识 `20261219-aeris-task52-motion`。基线 [bdada2f0](https://github.com/WYJ0904/thewyj.uk/commit/bdada2f0254ffe4701552d3686ebcf1ffa2cf45a)。[本次 PR 与发布记录](https://github.com/WYJ0904/thewyj.uk/pull/249) 承载最终提交、原生 Core CI、Pages Preview、合并与生产烟测回执。本文记录本地验收，不能单独证明已发布。沿用 Task26 CLOSED_WITH_OWNER_WAIVER、Task51 历史例外及 DS Task13 独立缺陷。无 Android 原生改动、真机结论或后续任务。

[录屏，24.84 秒](editor.mp4) · [中文拖拽](drag.png) · [日文深色触摸](touch.png) · [英文减少动效](reduced.png) · [保存待同步](pending.png) · [剪贴板列表](list.png) · [测量数据](results.json)

## 选型和合同

遵循 [P07](../p07/P07_PHASE1_VISUAL_REWORK_REPORT.md)、[I01](../ui-rebuild/i01/DESIGN_SYSTEM.md) 和 [I07](../ui-rebuild/i07/MOTION_ARCHITECTURE.md)。核读 [Motion 文档](https://motion.dev/docs)、[仓库](https://github.com/motiondivision/motion)、[弹簧](https://motion.dev/docs/spring) 和 [惯性实现](https://github.com/motiondivision/motion/blob/main/packages/motion-dom/src/animation/generators/inertia.ts)，采用绝对时间及边界处保留速度的思路。对照 [Popmotion 求解器](https://github.com/Popmotion/popmotion/blob/master/packages/popmotion/src/animations/generators/spring.ts) 检查三种阻尼、速度及停止条件。[Motion](https://github.com/motiondivision/motion/blob/main/LICENSE.md) 和 [Popmotion](https://github.com/Popmotion/popmotion/blob/master/packages/popmotion/package.json) 核心均为 MIT。前者有成熟手势和播放控制，后者提供独立生成器。两者接入均需增加分发、版本审查及离线资源维护，现有 Scope、Pointer Events、WAAPI 可满足范围。独立实现，无代码移植，无新依赖或启动请求。

[Apple HIG](https://developer.apple.com/design/human-interface-guidelines/motion) 对应可中断操作及非位移反馈。[Pointer Events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events) 对应主指针、稳定容器捕获、取消与滚动让行。[Web Animations](https://developer.mozilla.org/en-US/docs/Web/API/Web_Animations_API) 对应合成播放、当前时间和可取消句柄。

五项 UI 审查覆盖 frontend-design 的原有层级、design-taste-frontend 的克制反馈、impeccable 的焦点及中断、hallmark 的品牌一致性、ui-ux-pro-max 的输入等效与减少动效。对照实拍页面保留既有卡片、边框、阴影、拖柄、上下移和保存状态，未增主题或改 CSS。更新日志通过 Task45 字典提供中英日文。

## API 与生命周期

从 [motion.js](../../js/core/motion.js) 导入。位置用 CSS px，速度用 px/s，物理时间用秒，事件时间戳与 WAAPI 用毫秒。

- `springAt(seconds, position, velocity=0, target=0, profile=MOTION.physics)` 返回 position、velocity、done。解析求解欠阻尼、临界与过阻尼。负值及非有限时间按起点处理，长间隔直接求值。
- `createMotionTrack(position, velocity, {min,max,snaps,profile})` 返回按绝对秒数采样的函数。按指数衰减投影，选择最近吸附点并限制目标，短暂滑行或触界后携带速度回弹。调用方传递有序边界、正质量/刚度/摩擦、非负阻尼和完整 profile。
- `createVelocitySampler()(value, timeStamp)` 每轴一个实例，最多 12 点，反向截断历史，长停顿清零。`resistBounds(value,min,max,radius)` 在边界外逐渐增阻。
- 继承 pressed 80、fast/skeleton 140、expand 200、page/toastIn 220、toastOut 180、sheet 280、container 420、distance 8、pressedScale/Opacity 及原有 easing、easingEmphasized、spring、decelerate。新增 drop 240、reorder 300、sampleMs 10、visibleLimit 40。physics 的质量 1、刚度 625、阻尼 42、停止距离 0.15、停止速度 3、阻力半径 56、摩擦 18、滑行 0.025 秒、速度上限 2400。gesture 的位移 6、快速阈值 650、速度窗口 70 ms、触屏边缘 18。
- `captureFlipSnapshot` 批读视觉位置与在途速度后取消旧实例。`playFlipSnapshot` 批读目标、预采样关键帧、交给浏览器插值。保留 `flipLayout(container, mutate, options)`、显式 easing 及 doubleRaf。返回 animatedCount、finished、cancel。老句柄不能清理新动画。`cancelFlip(node)`、`cancelFlips(container,selector)` 在节点替换、路由隐藏时清理。使用独立 translate/scale 通道，业务 transform 保持原值。长列表跳过前后均在视口外的行。
- `createDragSortController` 按文档仲裁，忽略非主指针、编辑框和边缘触摸。按位移或至少半阈值的快速输入识别方向，单轴不匹配即让行。沿用专用拖柄 touch-action，容器捕获指针，普通页面滚动、返回、导航仍归浏览器。RAF 合并移动，缓存槽位，换位、滚动或缩放后再测量。方向键等效，保留焦点。Esc、丢捕获、取消、失焦回退，reset 在隐藏时同步清理，dispose 释放 Scope。页面后台取消动画。排序以命中槽位为准，惯性只参与视觉归位，顺序未变不提交。
- 仪表盘 [home-widgets](../../js/core/home-widgets.js) 保持草稿和显式保存，原有账户、版本冲突与同步逻辑不变。[keyed-list](../../js/core/keyed-list.js) 和 [剪贴板](../../js/clipboard/app.js) 按稳定键重排，替换前取消旧行。既有 I07 抽屉仅统一阈值、修正重复 RAF 和旧完成回调，未引入新弹窗功能。
- 系统 reduce、WebView 标记或 P07 disabled 跳过空间补间，仍有直接拖动、焦点、状态及上下移按钮。无 WAAPI 直接完成布局。低内存、低并发或节流偏好使用 140 ms 双关键帧。事件监听、帧及动画由原有 createMotionScope 和实例清理回收。

## 自动化验收

复用 Task37 Playwright、Miniflare、实际 Pages handlers 和临时 D1。使用 Chrome，串行运行以下命令。before 在基线引入同一 QA 文件后运行，保持原产品源码。证据来自隔离合成账户，录屏裁掉登录段并转为 H.264，原速。保留小型录屏用于复审核对移动过程。

```sh
node qa/task52/browser.mjs before
node qa/task52/browser.mjs after
node qa/task52/browser.mjs matrix
node --test local-backend/test_home_widgets_js.mjs local-backend/test_i07_motion_engine.mjs local-backend/test_motion_js.mjs qa/p07-release/sw-install.test.mjs
node scripts/check_js_module_graph.mjs
npm run build
node qa/aeris-release/ci-pages-build.mjs artifacts/task52/pages.json
```

| 场景 | 本地证据 |
|---|---|
| 慢拖、快甩、反向、中断 | 35 步、2 步、鼠标反向，连续 10 组键盘反向，单次 55 ms 中途反转位置差 0.0047 px，保留布局 transform |
| 取消、焦点、离开页面 | Escape、pointercancel、显式释放捕获后原序和保存按钮状态恢复，动画中进入剪贴板后无仪表盘动画标记 |
| 延时与失败 | 400 ms 延时，首次 POST 503，待同步时 D1 无记录，重连后 1 次成功，revision 1，重载顺序一致 |
| 长列表 | 实际两页 80 条剪贴板数据，置顶后检查 FLIP 运行与首行 ID |
| 设备及无障碍 | 中文桌面鼠标，日文 390 px 暗色 CDP 触摸，英文浅色键盘，系统 reduce、模拟 WebView 属性、移除 animate、4 倍 CPU 节流加双核提示。未测实体手机或原生 WebView |
| 生命周期与 PWA | 41/41 测试通过，含过期句柄、双 RAF、卸载、升级与损坏资源拒绝。99 个模块，315 条导入，无环。302 文件白名单，110 安装 URL、101 条完整性摘要，原核心保留。Hosted 浏览器与生产另见 PR |

## 性能

同一 Windows Chrome 159 无头、1440×960、无 SW、8 次首卡与次卡换位，每次 12 步及 500 ms 等待。RAF 间隔包含等待，CDP 指标为整段差值，前后强制 GC。单轮观测不代表设备刷新率或统计显著加速。

| 指标 | bdada2f0 | Task52 |
|---|---:|---:|
| RAF 样本 / p50 / p95 / 最大 ms | 1184 / 4.2 / 4.3 / 8.4 | 1202 / 4.2 / 4.3 / 12.6 |
| 超过 25 ms / 按 60 Hz 估算漏帧 / 长任务 | 0 / 0 / 0 | 0 / 0 / 0 |
| 布局 / 样式重算 | 112 / 807 | 104 / 793 |
| 主线程任务 / 脚本 ms | 1112.8 / 35.7 | 1222.6 / 46.1 |
| JS 堆增量 B / 节点 / 监听器 | 329712 / 17 / 0 | 416076 / 17 / 0 |

布局次数下降，脚本、主线程和堆增量增加。没有观察到监听器净增长；一次 GC 差值不足以排除长期泄漏。所有 context、浏览器和本地 fixture 在 finally 关闭，无新增云资源。原始缓存与重建日志在忽略目录。

## 回归记录

首轮 Hosted [50446261294](https://github.com/WYJ0904/thewyj.uk/actions/runs/50446261294/job/155654050375) 的 P6 在关闭 P07 时测得普通 expand 0 ms（期望 200）。本地隔离 D1 关闭 P07，原浏览器断言复现。将 P07 限定于空间补间和阻力，保持全局偏好仅反映系统与 WebView。新增关闭 P07 时的 0 → 200 ms 恢复及无 FLIP 回归测试。报告内录屏和性能对照来自启用 P07 的首版候选。最终提交校验见 PR。

## 发布和回滚

沿用 Task51 Core CI、Pages Git Preview 和 main 自动发布。核验同一提交的完整性、版本、公开页面及离线重载。若需紧急回退，确认部署仍为本轮版本，在 Pages 选择已核实的上一个生产部署 `106aa973-3c67-40f5-8dcb-3d80878ccfc3`，核对原资源 `20261215-aeris-task50-profile-blog`、SW 更新、离线重载和 API 状态。通过独立 revert PR 恢复 main，重新执行发布校验。无 D1、R2、权限、签名或原生回退步骤。
