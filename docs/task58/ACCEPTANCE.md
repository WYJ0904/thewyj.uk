# Task58 · Aeris Web 集成验收与正式发布回执

[线上更新日志](https://thewyj.uk/changelog) · [统一发布 PR #255](https://github.com/WYJ0904/thewyj.uk/pull/255) · [开发登记、冲突和回滚方案](README.md) · [回归矩阵](MATRIX.md)

## 生产身份

2026-12-19 北京时间 16:03:18，集成 PR 以 merge commit 方式合入 main。16:04:01 Cloudflare Pages 的 Git 自动部署完成。只更新 main 一次，GitHub 同时识别五个来源 PR 已被合入。未手动上传工作区，未独立部署维护 Worker。无生产 D1、R2、密钥、开关、签名和 Android 发布变更。

| 项目 | 实际回执 |
| --- | --- |
| 线上版本 | v2026.12.19.2 |
| 代码候选 | [c655a45ce9f934ffca53d124a588df7befb06d53](https://github.com/WYJ0904/thewyj.uk/commit/c655a45ce9f934ffca53d124a588df7befb06d53) |
| 合入主线 | [a3ef3580db857a189f3fdfc2154243ebd4e4554f](https://github.com/WYJ0904/thewyj.uk/commit/a3ef3580db857a189f3fdfc2154243ebd4e4554f) |
| Git 树 | e788c3e08d353f586f5641f7e6474b7dfc9accb5，候选、模拟合并、实际主线一致 |
| Git Preview | [f1363c89-a266-4e81-8964-20673e211e4a](https://f1363c89.thewyj-uk.pages.dev) |
| Git 生产部署 | [30d47223-6a22-4174-8293-17b217d89ab8](https://30d47223.thewyj-uk.pages.dev) |
| 回滚锚点 | [d9c3cf74-35bb-446c-8426-7b9ee9197217](https://d9c3cf74.thewyj-uk.pages.dev)，930d7ae8，未执行生产回滚 |
| 构建 | 根目录 npm run build → .wrangler/pages-output，Functions 编译、白名单与双构建一致性通过 |
| Linux 产物 | [PR 17298887753](https://github.com/WYJ0904/thewyj.uk/actions/runs/50461737898/artifacts/17298887753) 与 [主线 17299836487](https://github.com/WYJ0904/thewyj.uk/actions/runs/50463051184/artifacts/17299836487) 的路径、长度和 SHA-256 共 334 行逐项一致，12549043 B |
| 清单摘要 | 3dfe5cbc20a07d1a37dfbac6f32aa5acd56cfb5fa6e11ec220d44038fbe01fd6 |
| SW 资源标识 | 20261219-aeris-task58-workspaces-r3，81 个核心、140 个必需、1 个可选、131 个文本摘要 |
| 发布摘要 | 6bb87c887f36d8877e8f1220e38ec5141269fa482542745a5ca4cd0860496aa9 |

## 开发和验证

| 来源 | 固定提交 | Hosted Core CI | Git Preview |
| --- | --- | --- | --- |
| Task56 [#250](https://github.com/WYJ0904/thewyj.uk/pull/250) | 6142d9f2 | [通过](https://github.com/WYJ0904/thewyj.uk/actions/runs/50453858665) | [c73d7ff9](https://c73d7ff9.thewyj-uk.pages.dev) |
| Task54 [#253](https://github.com/WYJ0904/thewyj.uk/pull/253) | 7c2f1b5e | [通过](https://github.com/WYJ0904/thewyj.uk/actions/runs/50458696903) | [d06c050c](https://d06c050c.thewyj-uk.pages.dev) |
| Task55 [#252](https://github.com/WYJ0904/thewyj.uk/pull/252) | f54b0940 | [第二次通过](https://github.com/WYJ0904/thewyj.uk/actions/runs/50454631198) | [170983fb](https://170983fb.thewyj-uk.pages.dev) |
| Task53 [#251](https://github.com/WYJ0904/thewyj.uk/pull/251) | 3c6988bb | [通过](https://github.com/WYJ0904/thewyj.uk/actions/runs/50456072081) | [ceaee5b9](https://ceaee5b9.thewyj-uk.pages.dev) |
| Task57 [#254](https://github.com/WYJ0904/thewyj.uk/pull/254) | ac2a7fda | [通过](https://github.com/WYJ0904/thewyj.uk/actions/runs/50455852304) | [3809bea3](https://3809bea3.thewyj-uk.pages.dev) |

五条分支的完整 SHA 已逐项核实为候选祖先。来源 PR 变更历史、主线与 Preview 的失败和取消记录保留。[PR CI 50461737898](https://github.com/WYJ0904/thewyj.uk/actions/runs/50461737898) 八项适用作业均首次通过，Task25 凭据发现和 Android 运行时按 PR 条件跳过。

[主线 CI 50463051184](https://github.com/WYJ0904/thewyj.uk/actions/runs/50463051184) 于北京时间 16:16:59 完成。首次尝试十个作业全部成功，另有 Cloudflare Pages 检查成功。16:17 再次核实生产 canonical 仍为 30d47223，对应 a3ef3580。Task58 Web 已验收发布。

## 实测结果

| 环境 | 结果 | 证据范围 |
| --- | --- | --- |
| 本地构建 | 通过 | 根目录构建，126 个模块、448 条导入、41 个存储键族。81 项组合测试通过，Functions 编译与白名单通过。 |
| 临时 D1/R2、Chrome 159 | 通过 | 130 项账户、路由和交互检查，324 组布局，37 组导航界面，12 个工作空间流程。含原 17 个菜单顺序、移动窄屏标签、输入和文件选择、切账号、会话撤销、前进后退。 |
| 会员、登录与学习 | 通过 | 临时账户原始 16 词保留，迟到输入和复判刷新均不再重开会员页。P07 双状态下，服务端仍拒绝超额开局。本人草稿删除和他人数据隔离、错题复判、课程与 PK 另有合同测试。 |
| 三语和输入 | 通过 | 简中、英、日，明暗、320 至 1920px，键盘、触摸模拟、鼠标、减少动效、无 WAAPI。修复内置套餐标题后保留自定义名称。登录与注册另测 Windows WebView2。 |
| 业务 | 通过，限已测范围 | 工作流、工具箱、传输、剪贴板、资料库、临时聊天、合成账本、通知、公开主页、开发者 API 和后台。管理员加载 503 后仅在重试时打开。Telegram 只验证模拟传输与授权合同。详见 [逐项矩阵](MATRIX.md)。 |
| PWA | 通过 | 旧控制器在新资产 503、字典 404 或摘要损坏时继续服务。正常更新后离线重启、草稿恢复、一次回放、断网用户和设备隔离。原安装 45 秒时限不变。 |
| Git Preview | 复测通过 | 首轮扫描启动图超时。原时限重测 165/165 个 URL 和 4 个只读 API 全部通过。访客 30 项，日文暗色离线和恢复通过。 |
| 生产公开入口 | 复测通过 | 两轮并发扫描仅启动图超时。单独请求 200，1597593 B，6.85 秒，摘要与基线相同。第三轮原条件完整扫描 165/165 个 URL 匹配。status、OpenAPI 200，匿名 session 和 tools 401。主页、登录、状态、更新日志、试用页三语及两种布局共 30 项通过。 |
| 实际旧版升级 | 通过 | 发布前在独立 Chrome 访客配置安装旧版。发布后同源离线启动旧版，联网后更新至 v2026.12.19.2，断网重载来自新 SW，恢复网络后保持 ja、暗色与版本，未见页面异常。 |
| 全新生产访客 | 复测通过 | 首次在线组合检查 60 秒超时，未收集到能定位该次失败的详细请求。随后带诊断和原脚本各完整通过一次。无缩短断言、改超时或修改服务端。 |

[开发登记与原始失败分析](README.md) 保留了主线历史、早期候选、定向重试和修复原因。Task55 单次 500 未能关联同一请求，不能断言根因。原慢网安装、会员返回、Task26 源码边界和 Task47 固定窗口问题均保持原业务约束。Task54 直接突发访问反例在前后两版均有记录，正常使用路径另测。

## 性能与限制

固定同一后端，/trial 两个 Git 前端快照交替冷启动，禁用 SW 与 HTTP 缓存，每组五次。最终试验的中位数如下。

| 配置 | ready ms | FCP / 采样 LCP ms | JS/CSS 请求 | JS/CSS 解码 B |
| --- | ---: | ---: | ---: | ---: |
| 基线桌面 | 1617 | 1624 / 1624 | 74 | 3975805 |
| 发布桌面 | 1685 | 1696 / 1696 | 86 | 3459636 |
| 基线移动节流 | 7188 | 7192 / 7192 | 74 | 3975805 |
| 发布移动节流 | 6965 | 6964 / 6964 | 87 | 3738776 |

最终桌面 ready 增加约 68 ms，移动节流减少约 223 ms。前一轮同口径测量为桌面减少约 65 ms、移动增加约 603 ms。拆分后请求更多、解码字节减少。并发负载和轮次差异较大，不能从单页推断全站提速。实体设备、Android 原生 WebView、真实支付、真实消息外发、真实用户账本和在线模型未测。

## 保留事项与资源

- Task26 保留 CLOSED_WITH_OWNER_WAIVER。Task50 独立验收不足，Task51 历史例外和 DS 独立问题保留。主线 CI 自带的模拟器作业不构成实体设备验收。
- 仅对共享 Preview 应用历史 0062，未在该环境补 0063–0067。相关认证场景在隔离数据中测试。未增加付费资源，未更改生产数据库、手机数据或权限。
- 隔离测试服务与临时 D1、R2 随测试关闭。自动审批以设备策略拒绝递归永久删除后，四个专用浏览器配置和六套重建的回退测试副本均已移至 Windows 回收站。六份回退清单已另存并校验。未清空回收站。
- 本机证据位于本工作树忽略目录 `artifacts/task58`。主要目录为 `ci`、`web3`、`web3-extra`、`web3-supplement`、`web3-unit`、`final-paired`、`preview-final`、`production`、`prod-check` 及 `prod-final`。原始登录配置不进 Git。
