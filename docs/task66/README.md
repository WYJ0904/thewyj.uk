# Task66 日语课程词卡

在「系统课程」打开日语入门课，找到一组词汇，选择「用词卡学习」。默认仍显示原词表。第一课的两个词组可以独立复习。点卡面或「翻转」可查看读音和释义，左右拖动「翻转」可慢慢翻面。横拖卡面或用「上一张」「下一张」切换同组词条，首尾不循环。焦点在词卡区时可按左右键，Enter 或空格激活当前按钮，Esc 取消拖动。

[录屏](study.mp4) · [触屏深色](touch.png) · [窄屏减少动效](reduce.png) · [桌面键盘](keyboard.png) · [WebView](webview.png) · [测量记录](results.json)

## 范围和依据

- 基于 Task58 [#255](https://github.com/WYJ0904/thewyj.uk/pull/255) 验收后的 `a3ef3580db857a189f3fdfc2154243ebd4e4554f`。保留 Task26 CLOSED_WITH_OWNER_WAIVER 及既有例外。无 Android 原生、数据库、开关、权限、计费、AI 和商业任务变更。
- [Task49](../audit/task49/ARCHITECTURE.md) 的日语课程已有 9 个 vocab_table，原本可查看 term、reading、meaning 并朗读。词卡只改变同一组材料的呈现方式，朗读仍由原函数处理。普通测验和错题复习的「下一题」只在判卷后可用，且无上一题命令。未给这些流程、PK、课程练习或跨章节导航绑定卡片手势。词卡不读取答案规格、草稿、评分、票据或计时值，不派发业务事件，无 API、存储或学习进度写入。
- 参考 [Quizlet](https://help.quizlet.com/hc/en-au/articles/360030988091-Studying-with-Flashcards) 的点击翻面、按钮与方向键等效，[Anki](https://docs.ankiweb.net/manual/studying) 的揭示内容与评分分离。遵循 [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/motion) 的可选和跟手反馈、[Android Animatable](https://developer.android.com/reference/kotlin/androidx/compose/animation/core/Animatable) 的中断连续性及 [WCAG 2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html) 的单点替代。不引入第三方 UI、动效库、资源或自评模型。
- 结合 [I01](../ui-rebuild/i01/DESIGN_SYSTEM.md)、[I07](../ui-rebuild/i07/MOTION_ARCHITECTURE.md) 和 [Task52](../task52/README.md)。frontend-design 将假名置于中央，design-taste-frontend 仅给正在操作的词卡动效，hallmark 复用现有颜色、字体、阴影和焦点环，impeccable 保持操作区固定、卡面切换可中断，ui-ux-pro-max 用于触摸目标、系统边缘、滚动让行和替代输入检查。
- 稳定按钮承载可视卡面，非当前项与反面标记 aria-hidden，面内只有文本。序号、当前面、内容和动作构成可访问名称。按钮保留焦点，边界使用 aria-disabled 并检查目标是否存在。界面文字跟随 Task45 事件，课程原文保持不变。卡序与翻面仅存在本次课程视图内，同课提交重绘保留，离课或切换账户清除。整页重载回词表，按原流程恢复已保存的课程数据。
- [课程按需入口](../../js/curriculum/app.js) 内的 mountVocabulary 仅为日语词表挂载。使用 Task52 的 createVelocitySampler、resistBounds、createMotionTrack、springAt 和 createMotionScope。慢拖以卡宽 25% 和 112px 的较小值为切换门槛。快甩至少 18px 且达到 650px/s，强反向回到原卡。只算相邻一项，速度只影响吸附轨迹。翻面拖动过半才切面。手势合帧更新，释放后使用预采样 transform 关键帧，按正在播放的时间取位移与速度。减少动效、WebView 减少动效标志、P07 关闭或低性能提示时跳过空间补间。没有 WAAPI 时直接完成。课程隐藏、不可见、失焦、指针取消和释放捕获时清理。

## 验收记录

使用 Windows 本机 Chrome 159 和 Task40 的一次性 Miniflare D1、Pages handlers、合成账户。实际课程为 jp-starter-core 第一课。录屏裁掉开场加载，余下 21.36 秒以原速从词表进入词卡，慢翻、短拖、切换、中途折返、快甩、按钮切换、返回词表并作答。没有使用真实用户数据。录屏和桌面压力测试在机械标识替换前，六组配置及 SW 复测在替换后。

| 项目 | 证据 |
| --- | --- |
| 操作 | 真实鼠标慢拖到 90°、原路反向、边界、短拖回弹、快甩、Esc、pointercancel、键盘翻面及箭头。触摸在浏览器中用 CDP 派发。操作期间选项仍被选中，结果区空白，课程 POST 和尝试表新增均为零。另一组词操作不改变第一组。|
| 同步 | 断网时已加载的词卡可用。主动提交一道选择题后队列 1，D1 尝试 0。在线重放注入一次 503 后仍为 1 和 0，课内刷新重试后变为 0 和 1，评分正确。刷新可恢复已提交选项，仍为 1 次。Task40 另测回执丢失与跨设备冲突。|
| 测验 | 日语与英语各一轮真实听写，变更练习模式、语速和界面语言，未提交答案保持不变。横拖题面未显结果或解锁下一题。两轮均正确 1/1，各一次 test_history，同步 HTTP 200。未对生产账户作答。|
| 浏览器 | 390 日文深色触摸、320 英文浅色触摸减少动效、768 中文深色触摸 WebView 减少动效属性、1024 日文浅色四倍 CPU 节流加双核提示、1440 英文深色键盘、1920 中文浅色关闭 P07。均检查正反切换、边界、两个词组、无水平溢出与 44px 控件。配对覆盖，不宣称全笛卡尔积。|
| Android | 临时隔离 API 36 模拟器的系统 WebView 133，412 CSS px。独立空白测试容器经 adb reverse 连接同一隔离服务，真实登录加载课程。触控正面 あ / ア → 背面读音及释义 → い / イ，页面横向溢出 0。已保存系统截图、UA 和触控轨迹。没有实机、Aeris 原生容器、TalkBack 或所有者验收。|
| 合同 | Task26 全套通过。Task49 本地 8 课 32 练习、计划与到期复习通过。Task40 同步、Task41 公平性、15 项原动效测试、43 项语言与词卡测试、27 项 SW 合同均通过。|
| 构建 | 模块图 126 文件 448 导入，无环。存储合同 41 组。Pages 两轮 334 项白名单一致，Functions 编译成功。候选 `20261219-aeris-task66-cards`，原 140 项安装集和 131 条摘要。产品提交 `15b6feee`，机械替换与摘要 `f7a675f1`。最终版在原课程入口内加载，无新增静态路径。|

### 帧间隔和中断

在 1366×880 Chrome 无头页面，按每个 requestAnimationFrame 一次 DOM 按钮激活，在第一、二张间反复交替切换和翻转，共 320 次。帧间隔从第一帧计至最后一次操作的下一帧，另等 800ms 检查残留。CDP 指标包含收尾，前后执行 GC，长任务来自 PerformanceObserver。该压力测试针对实际 DOM 及动画状态，不等同于 320 次物理触摸。原始样本见 results.json。

| 测量 | 首轮 | 减少静态按钮文本替换后 |
| --- | ---: | ---: |
| 320 次耗时 ms | 7045.7 | 4479.2 |
| 帧间隔 p50 / p95 / 最大 ms | 20.8 / 33.3 / 112.5 | 12.5 / 20.9 / 66.6 |
| 超过 25 ms / 长任务 | 60 / 1 | 7 / 0 |
| 布局 / 样式重算 | 321 / 1011 | 327 / 1013 |
| JS 堆增量 B / 节点 / 监听器 | 289276 / 1 / 2 | 318648 / 0 / 0 |
| 错序 / 残留动画 / 新答题 | 0 / 0 / 0 | 0 / 0 / 0 |

首轮有模拟器和其他并行测试，后续负载不同。存在长帧，布局次数与堆增量未下降，不推断稳定帧率或因果加速。

### 失败与限制

- PR 初版 eacb634d 将卡片放在单独的 JS 文件，Task54 合同复现新模块离线安装次数 0，要求 1。将同一实现移回课程延迟入口，保留独立函数与销毁逻辑。未改原测试，Task54 两项、语言和卡片合计 45 项通过。重新生成 SW 摘要后哈希不变。图像、录屏、WebView 和压力样本来自模块合并前的相同交互代码。最终候选复验和部署证据见 PR。

- 首轮同步重试用例选择了目录页专属按钮，改用课内刷新。首卡边界检查改为验证禁用语义后按 Enter。宽度 608px 时慢拖 100px 低于门槛，切换检查改用 123px，另保留 102px 回弹单测。普通听写检查改以实际题面定位。高负载下曾进入会话恢复页，原超时值复跑。滚动条导致原始宽差为 −15px，采用与 Task58 相同的非负溢出量，并记录两个原始宽度。
- WebView 首次滑动未切换且模拟器系统无响应。复测得到完整触控和正确读数，第一次截图仍有系统弹窗。最终重复验证后用 adb 获得无遮挡截图。清理中曾有 adb 连接断开，附加 CDP 截屏未完成，手动终止测试脚本，另行卸载测试容器、关闭并删除本次临时 AVD。保留可核对的结果，不将脚本退出状态计作全绿。
- 冷离线按基线与候选分别实测。原安装清单仅包含课程 CSS，整页断网重载均转入会话恢复，联网后才可重新打开课程。已载入页面可离线学习和排队。未增加离线账户通路，未保存未提交草稿到新存储。

## 复测与发布

```sh
node --test qa/task54/contracts.test.mjs qa/task66/cards.test.mjs qa/task45/locale.test.mjs qa/task45/messages.test.mjs
node qa/task66/browser.mjs study
node qa/task66/browser.mjs quiz
node qa/task66/browser.mjs matrix
node qa/task66/browser.mjs stress
node qa/task66/browser.mjs movie
node qa/task66/offline.mjs after
npm run test:task26
node local-backend/test_task49_curriculum_js.mjs
node qa/task40/sync.mjs
node qa/task41/fairness.mjs
node --test local-backend/test_i07_motion_engine.mjs local-backend/test_motion_js.mjs qa/p07-release/sw-install.test.mjs
node scripts/check_js_module_graph.mjs
node scripts/check_storage_contract.mjs
npm run build
node qa/aeris-release/ci-pages-build.mjs artifacts/task66/pages.json
npm run cf:check
```

基线对照在 a3ef3580 只加入 fixture.mjs 与 offline.mjs 后执行 `node qa/task66/offline.mjs before`。输出到忽略目录 artifacts/task66。使用现有发布脚本更新标识和摘要，不混入产品提交。完整 CI、Git Preview、集成和生产状态以本分支 PR 正文的固定提交及回执为准。由统一发布窗口合入，再核对 Git、Pages、Linux 制品、线上脚本与 CSS 字节、SW 完整性及离线升级。需回滚时先确认当前部署和上一版，再由窗口负责人恢复整版并复测，代码按独立 revert PR 处理，无数据迁移回退。
