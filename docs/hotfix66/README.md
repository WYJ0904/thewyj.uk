# Aeris Web Hotfix-66 · v2026.12.19.4

基线 [fe5afc31](https://github.com/WYJ0904/thewyj.uk/commit/fe5afc31f1bff243e76d1c07193057c28c4b1613) 来自 #262。回滚锚点为 Pages Production `0f2e08f9-e857-4253-8f16-b6e060c03fae`。旧版在独立 Chrome 配置中验证了日文深色在线、离线和重连。新构建使用 `20261219-aeris-hotfix-66-r2`，发布和原生 CI 回执以关联 PR 为准。

## 实录和原始结果

[桌面修复前](before/desktop.mp4) · [桌面修复后](after/desktop.mp4) · [手机视口修复前](before/mobile.mp4) · [手机视口修复后](after/mobile.mp4)

[修复前结果](before/results.json) · [修复后结果](after/results.json) · [基线帧样本](before/frames.json) · [修复后帧样本](after/frames.json) · [顶栏矩阵](matrix.json) · [320px 日文](ja-320.png)

| 操作 | 基线 | 修复后 |
| --- | --- | --- |
| 19px 范围内反复越过列间隙，20 次移动采样 | 10 次变序，宽 463 / 500px | 0 次变序，宽 500px |
| 静止 26 帧 / 连续反向 48 次采样 | 0 / 6 次变序 | 0 / 6 次变序 |
| 靠近下边缘后停留，41 次采样 | 无自动滚动 | 滚动 181px，纵向抓点最大误差低于 0.1px |
| 交错滚动时纵向抓点最大误差 | 8px | 低于 0.1px |
| 390px 草稿顶栏 | 搜索及主题下移 48px | 全部同排 |
| 归档待回执时打开详情 / 点击已归档后看到旧列表 | 均可复现 | 均未复现 |
| 图片筛选及无结果搜索仍能删除 | 均可复现 | 均未复现 |
| 语音认证失败 | 绿色完成 | 红色错误，保留诊断码 |
| 338px 模拟键盘可视高度下结果区 | 119.81px | 185.81px |
| 刷新提示高度 | 56px | 40px |

Chrome 录屏使用本地隔离 Pages 处理器和临时 D1。手机用触摸视口，键盘用 VisualViewport 尺寸事件，语音用受控 503。归档延迟真实本地写入 1400ms，触碰并激活原行，核对 D1 再切分类。动作轨迹以 pointermove 后的 RAF 和定点 RAF 采样，非全程帧率统计。各次加载耗时和滚动距离可变。所有者已报告原版桌面及 W01–W09、A01–A05 通过，此处无新版实体手机结论。

## 实现与验证

- 工作台沿用原卡片和容器捕获。以网格内初始布局矩形命中，留出边缘缓冲，用当前滚动容器和抓点定位。重排保留业务 transform，反向时丢弃背离新目标的速度。无额外占位副本。Task52 取消、反向、丢失捕获、触摸、键盘、减动效、无 WAAPI 通过。键盘反向跳变 0.005px。[列表与搜索](lists.json) 覆盖 2000 行、24 次替换、保焦及迟到回包。
- 顶栏用短状态和完整可访问名称保留恢复入口。初测 320px 的 24 组仍换行，修正层叠优先级后，六宽度 × 三语 × 双主题 × 草稿、排队、同步、失败共 144 组通过。Task59、62 及 Task61 手势、焦点、原生滚动和键盘视口通过。键盘压缩时横向滚动可达时间和排序。[刷新](pull.json) 保留 88px 阈值，覆盖取消、嵌套、500、503、离线恢复。
- [归档及恢复](swipe.json) 按消息键锁定行和详情，验证响应动作、来源和 ID 后退出。切换时仅显示匹配缓存或加载态。[失败](archive-errors.json) 五类各一次请求，含无效回执、403、503、离线及超时。[Windows WebView2](webview.json) 覆盖横滑和编辑入口。
- 剪贴板空态清掉选择和可操作内容，过滤后重选有效项，挡住过期查询和跨账户返回。设备标签本地化并区分重复选项。公共提示兼容原字符串和对象调用，成就明确标为成功，失败、注意、信息、处理中独立。仅可重试且仍在原题时提供语音重试。
- 25 项单元、38 项构建合同、模块图 126 文件 / 454 导入、41 组存储合同、功能审计、Functions 构建和 334 文件白名单构建通过。Task58 从保留浮卡的版本升级，偏好、旧缓存、离线重载和重连通过，旧渲染器请求 0。Task65 两条 PWA 路径通过。

## 设计依据和复跑

采用现有 Aeris A 的字体、表面、语义色和焦点环。frontend-design、design-taste-frontend 用于核对原界面层级与文案，Hallmark、Impeccable、ui-ux-pro-max 用于检查层叠、手势中断、错误恢复及窄屏。Hallmark 独立文件渲染缺少站点样式，报告 30 FAIL、8 REFLEX，Impeccable 全文件检测 29 warning、6 advisory。保留工具结果限制，实际页面以 HTTP 浏览器测试为据，未重设计既有其他页面。

[MDN Pointer Capture](https://developer.mozilla.org/en-US/docs/Web/API/Element/setPointerCapture) 用于稳定容器捕获。[dnd-kit 矩形排序](https://github.com/clauderic/dnd-kit/blob/master/packages/sortable/src/strategies/rectSorting.ts) 用于分离命中矩形与视觉位移。[MDN VisualViewport](https://developer.mozilla.org/en-US/docs/Web/API/VisualViewport) 用于沿用底部面板的短视口判断。[WAI Alert](https://www.w3.org/WAI/ARIA/apg/patterns/alert/) 用于错误播报不抢焦点。无新增依赖。

在干净基线执行 `npm run build`，将白名单产物保留为本地 `.wrangler/hf-base`。在候选目录使用该基线产物依次运行 `node qa/hotfix66/browser.mjs before`、`node qa/hotfix66/browser.mjs after`、`node qa/hotfix66/matrix.mjs` 和 `node qa/hotfix66/races.mjs`。需要 Chrome、Playwright 和 ffmpeg。

## 发布候选修订

[首轮 CI 的三语检查](https://github.com/WYJ0904/thewyj.uk/actions/runs/50486135794/job/155778479198) 发现草稿短标签的英文及日文缺少数量占位符，拼接键也无法核对引用。R2 统一数量和换行，显式引用六个词条，保留原断言。三语合同 28 项和 144 组矩阵重新通过。录屏、[拖拽基准](performance.json) 及 [PWA 负例](pwa.json) 来自首轮中文流程或对应的原始自动化，R2 结果单独核验。Hallmark 在实际 HTTP 的首轮 Preview 和原生产访客首页均报告同样两项 FAIL，分别为桌面语言下拉框边界对比度和 768px 试用入口两行文本，未改动这些既有样式。
