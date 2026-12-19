# Task58 回归矩阵

本表记录测试设计。基线执行单独登记。集成候选、Hosted、生产和实体设备不互相替代。复测前保存原始失败作业和复现条件。候选列记录首轮集成与本地复验范围。最终提交、Hosted 和生产结果见 [#255](https://github.com/WYJ0904/thewyj.uk/pull/255)。

| 覆盖 | 本地或 Hosted 断言 | 对应自动化 | 候选 |
| --- | --- | --- | --- |
| 访客、登录、账户和会话 | 访客私有接口被拒，回车登录、重载、撤销、切账号隔离、受限视图 | Task58 browser / guest、应用和云端会话 CI | 本地与 Hosted 应用通过，Preview 匿名通过 |
| 会员、权限 | 免费和会员入口、充值页、受限功能、管理员授权、拒绝与再登录 | 应用 CI、test_membership_js、Task58 browser / plan-labels | 超额返回及三语套餐、账户、结账通过 |
| 工作空间和导航 | 首次选择、历史和深链、刷新与断网、跨空间不丢编辑状态、焦点恢复 | Task53、Task58 browser | 本地 37 组界面和 12 项流程通过 |
| 英日学习和错题本 | 双语入口、答题、错题与设置互切、触摸可见、进度同步与撤销 | 应用 CI、Task40 sync、Task58 browser | 晚到输入和复判刷新修复后通过 |
| 课程和单词 PK | 课程目录、练习、到期复习、对战弹窗、并发结算与隔离 | Task49 curriculum、Task41 fairness、Task58 browser | 本地入口及合同已测，Hosted 课程通过 |
| 工作流和工具箱 | 列表、节点编辑、重复调度、工具切换、上传与下载、返回目录 | Task42 automation、完整工具箱 CI、Task58 browser | 自动化、工具箱与返回路径通过 |
| 文件传输和剪贴板 | 所有权、分片、过期、分享和恢复、失败处理与敏感内容 | 云浏览器、传输合同、Task36、Task52 matrix | 传输合同与 80 行剪贴板实测通过 |
| 临时聊天 | 房间入口、加入、密文收发、成员与过期、附件隔离 | Task38 rooms / files、Task58 browser | 房间及附件合同通过 |
| 知识库 | 列表、批量、文档、恢复与越权，排除真实供应商调用 | Task48 D1 / recovery / security、Task58 browser | 本地与 CI 合同，真实模型未测 |
| 财务 | 仅合成数据，账本显示、精确金额、币种、历史、离线草稿 | finance 合同、离线 fixture、应用 CI、Task58 browser | 临时账本、离线与历史，实付未测 |
| 通知 | 收件箱可达、列表、分类、未读与账户隔离 | Task34、Task44、Task58 browser | 本地收件箱和合同已测 |
| 主页与开发者 API | 工作台、公开与隐私、Token 权限与撤销、配额和 Webhook 拒绝 | Task50 profile、Task47 D1、Task58 browser | 本地与 Hosted 合同，实户未测 |
| 管理与 Telegram | 390px 每个可见标签宽度 ≥120 且不越界，P07 双分支。角色、二次认证、去重、撤销、重定向拒绝 | 应用 CI、Task44 contracts / retention / transport、Task58 browser | 本地 P07 双分支和模拟 Telegram 通过 |
| PWA、安装与回退 | 新旧完整壳、损坏和 503 拒装、旧客户端与离线重载、草稿和队列恢复、重连 | SW 安装、发布和回滚 CI、Task33、Task57、Task58 guest | 本地升级与队列，Preview 访客离线通过 |
| 三语与动态状态 | 简中、英、日切换，作者内容、输入、会话与操作结果不变，三语更新日志可见 | Task45、Task53–57、Task58 browser | Preview 30 项及本地切换通过 |
| 主题、设备与输入 | 明暗、320/390/768/1024/1440/1920、触摸、鼠标、键盘、减少动效、WebView 标记和无 WAAPI | Task52 variants、Task53/55、Task58 browser | Chrome 触摸模拟、键盘、WebView2 入口通过，真机未测 |
| 发布一致性 | Git、Linux 审计、静态白名单、Functions、SW、Preview、生产和版本同源，响应合同不变 | Core CI、Task58 hosted / guest | 首轮 Preview 一致，最终回执见 PR |

## 执行和留证

从仓库根目录执行。运行 Git 提交对应的源码，记录 SHA 与工作树状态。输出在 `artifacts/task58/<label>/`。基线为 base，后续每轮使用单独标签。各任务浏览器验收须查明具体环境，矩阵中的合同测试只代表其实际场景。

- `node qa/task58/browser.mjs <label>` 运行 Chrome 真实页面与临时 D1/R2。六组语言、主题和视口配对，含回车登录和移动触摸。单独用 `admin` 复现 390px P07 两种状态。例外必须留在结果中。服务、浏览器和临时存储随用例关闭。
- `node qa/task58/performance.mjs <label>` 可加第二参数指定基线完整 SHA，交替加载历史和当前 Git 快照。每组五次全新浏览器上下文、禁用 HTTP 缓存与 SW，访问 /trial，等待真实 JSON 工具入口和页面 ready，load 后固定一秒取首屏样本，再操作同一错误输入。桌面 1440×960，移动模拟 390×844、CPU 4 倍节流、80ms 延迟、下载 1500000 B/s、上传 375000 B/s。报告中位数和原始样本。LCP 是采样时值，解码大小不代表传输量，布局变化事件不当作实地 CLS。无真实设备性能结论。
- 下载同一 SHA 的 Pages 审计 artifact，核实两轮清单相同。运行 `node qa/task58/hosted.mjs <origin> <manifest> <sha> <label>` 校验所有 Git blob、每个安装与可选 URL、其余静态文件及四个只读 API。Functions 源码和 _headers 只在离线审计验证，不请求其线上文件。部署元数据单独用 Pages API 核实。
- `node qa/task58/guest.mjs <label> <version> fresh` 使用全新访客上下文。发布前只执行一次 `base 2026.12.19.1 seed`，保留旧生产访客配置。部署后以新标签和版本执行 `upgrade`，确认离线启动旧版、上线后真实更新、断网重载、重连、日文偏好、暗色及控制器。访客配置不提交。
- CI 一旦失败，按 run、attempt、job 留存日志。对比测试前提、实际响应、浏览器状态和断言。记录每次重跑理由、范围和结果。Windows 原始树因 CRLF 有差异，线上字节以对应 Git 与 Linux artifact 为准。
