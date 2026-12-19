# Task57 测量条件和复验

## 样本

对照是 [930d7ae8](https://github.com/WYJ0904/thewyj.uk/commit/930d7ae8f80684e974851e7eedb8dc2a33571181)。先完成全部基线采集，再修改产品代码。候选为 [04f5aee9](https://github.com/WYJ0904/thewyj.uk/commit/04f5aee9bc9b4061903fa87211736b994a3c08ad)。后续提交增加 QA 和证据。两组浏览器资源均使用同一台 Windows 机器的 CRLF 工作副本。正式样本排除了调整采集器时的试跑及换行方式不同的早期开发构建。所有正式前后组使用相同采集代码、内容、等待条件和顺序。

- Windows，AMD Ryzen 9 6900HX，16 个逻辑处理器，32 GB RAM。Playwright 启动本机无头 Chrome 159.0.8154.59，CDP 记录 V8 和 Performance 数据。三组均用正常动效。主机有并行任务，期间观测到 CPU 达到 100%，未锁频、隔核或进行显著性检验。
- desktop 用简体中文、浅色、1440×960，回环网络，CPU 不节流，每项三轮。mobile 用日文、深色、390×844 触摸模拟，回环网络、CPU 不节流。slow 用英文、深色、390×844 触摸模拟，CDP 延迟 100 ms、下行 400000 B/s、上行 125000 B/s，CPU 4 倍节流。后两组每项一轮，作为覆盖检查，仅报告单样本，不据此推断稳定变化。不同组之间同时改变了多个条件，不能由此分离语言、主题、CPU 或网络的单独影响。
- 真实 Windows WebView2 159 控件以独立临时数据目录、420 px 视窗访问登录并点击注册。时间是同一文档两次探针读到的 performance.now()。这项测试只验证入口切换和策略。没有使用手机、真实移动网络或修改 Android 原生代码。
- Task37 隔离 Miniflare、真实迁移和 Pages API handlers。使用浏览器登录的合成会员及超级管理员，认证状态只存在内存。预置会话用于测量已登录入口的恢复，仍经过健康检查、账户权限、语言偏好读取和功能决策。访客的 /api/auth/session 返回 401 属于无登录状态。首页使用本地 HTML 壳，不含线上 SEO middleware、CDN、TLS 或跨地区网络耗时。
- 每一轮每条路径从新 context 冷开，关闭该页，在同一 context 新开同一 URL 作为热启动。HTML 和无版本资源 no-store，带 release 或 v 的静态资源 max-age=600，JS/CSS/HTML 等采用 gzip，API 沿用 handler 响应。SW 在测量组禁用，避免把原子安装流量与页面流量混算。另行用真实 SW 复验，不将前台节省解释成完整离线包同步缩小。未预填 HTTP 缓存或手动注入业务响应。

## 口径

[原始样本](samples.ndjson) 每行一次导航。[汇总](medians.csv) 的 n 为每行独立轮次，各列分别取中位数。[资源表](resources.csv) 按路径合并 query，列出各页面、状态、资源在每次导航中的请求次数和传输量的中位数。未把不同资源的中位数相加作为页面总量。

| 列 | 定义 |
|---|---|
| lcp / element | PerformanceObserver 在首次测试键盘输入前最后一个 LCP 候选的 startTime（ms）和元素 ID 或标签。可能来自启动或恢复层。 |
| ready | 从导航开始至目标可见、启动层移除、语言匹配、boot 和 session 就绪、策略 enabled、指定业务成功响应到达的实验室时间（ms）。包含自动化轮询与进程往返。财务还要求本地 501 条记录齐全。 |
| cls | 排除最近输入，按间隔不足 1 秒、窗口最长 5 秒计算最大布局偏移分数。 |
| tab | 页面 networkidle 后真实 Tab 键事件时间戳至第二次 RAF 回调的差值（ms），是键盘交互代理。没有采集线上 INP。 |
| requests / wire | Playwright 捕获的 HTTP 响应事件数，含缓存命中。wire 是 Navigation/Resource Timing 的 transferSize 总和（B），含浏览器估算头部。两者采集接口不同。 |
| compileMs / compileEvents | CDP trace 的 v8.compile、v8.compileModule、v8.parseOnBackgroundParsing 完整事件耗时之和（ms）及数量。含流式解析、后台线程与可能重叠的墙钟时间，非独占 CPU 时间，不与 scriptMs 相加。 |
| scriptMs / heap | CDP ScriptDuration（ms）与 JSHeapUsedSize（B），取 networkidle 后、测试按键前，无强制 GC。堆大小不等于进程内存。 |
| longCount / longMs / long | Long Tasks API 次数、总时长和各条时长（ms）。resources 中每项为路径、transferSize、decodedBodySize 和请求时长（ms）。 |

业务成功响应还包括学习同步、工具偏好、财务增量、知识库概览或管理用户列表。首次探测发现财务热启动不再请求完整交易分页，等待全量端点超时。查看同步逻辑后，前后正式采集都校验 /api/finance/changes 和 501 条交易。原始数据可复查冷启动分页。时长包含本地 D1 执行和固定页面内容，不代表真实用户体验分位数。

### 完整性检查

请求事件和 Resource Timing 的截止点不同。学习页有些轮次多一个响应事件，采样时计时表只有第一条学习同步记录，后续同步未计入 wire。桌面前后各六次均有此差异，不能把 wire 当作页面停留期的最终流量。

候选首轮弱网后台冷启动记录了 93 个响应和 90 项资源计时。通知概览、角色和功能开关未全部进入 Resource Timing，报告脚本的完整性检查拒绝该组，见 [未纳入汇总的完整首轮](slow-first.ndjson)。未改测试内容、计时和等待，重新运行整个 slow 组。[第二轮](slow-second.ndjson)后台冷启动 93/93 完整，但热启动为 91/93，缺通知与角色。汇总使用原首轮，唯独后台按每种缓存状态取首个完整的整条记录，冷为第二轮，热为第一轮。因此两项来自不同的冷暖配对，均为各自两次中较慢且传输量较高的一次，不将不完整样本当成节省。每次热启动都由该轮自己的冷启动预热。对比组每项检查 API 路径集合，另校验冷启动交易分页、策略、工具权限和后台功能开关。各 API 的内容、身份、口令和查询参数不进入样本文件。

## 重现

在隔离工作区执行 npm ci。测基线时仅带入本 PR 的 qa/task57 及 qa/task37/fixture.mjs 中可选的静态响应回调，保持产品文件在上述 main 提交。使用相同浏览器和换行设置。脚本逐行追加，请为新一轮保留独立的空输出位置，避免覆盖原始采样。两次测量之间只切换产品候选，保留 .wrangler/task57 下的基线文件。

```powershell
node qa/task57/measure.mjs baseline desktop 3
node qa/task57/measure.mjs baseline slow 1
node qa/task57/measure.mjs baseline mobile 1
node qa/task57/webview.mjs before
node qa/task57/recovery.mjs before
# Switch to the candidate.
node qa/task57/measure.mjs candidate desktop 3
node qa/task57/measure.mjs candidate slow 1
node qa/task57/measure.mjs candidate mobile 1
# Only if the candidate slow admin snapshot has missing responses, retain
# the first set as .wrangler/task57/slow-first.ndjson and rerun the whole
# candidate slow command before reporting. Both runs remain available.
node qa/task57/report.mjs
node qa/task57/webview.mjs after
node qa/task57/recovery.mjs
node qa/task57/policy.mjs
node qa/task57/routes.mjs
node qa/task57/pwa.mjs
```

Windows WebView2 宿主需要本机已安装的 WebView2 Runtime 及 WinForms SDK，可用 WEBVIEW2_SDK_DIR 指定含 Core、WinForms 和 loader 的目录。本次使用 Office 随附的 DLL。PWA 升级脚本需要能读取 930d7ae8 的 Git 对象。录屏由 Playwright 录制，使用本地 FFmpeg 原速转 H.264，合成账户在录制前登录。
