# Task43 产品反馈与公开路线图

## 预检

2026-12-12，固定目录的 Hotfix 修改原样保留。独立分支从 66e10e51 建立，核对 AGENTS、固定工作区说明、迁移报告、暂停交接与桌面 V6.3 路线图第 551–560 行。Task26 仍为 CLOSED_WITH_OWNER_WAIVER。

生产 Pages 4dfcf1cc-9813-479f-b2ae-c4b7eb63e439，公开 changelog.js 首条 2026.12.12.7，D1 正式迁移表已包含 0055、0057、0058、0056，最后一个为加密附件。Android 配置接口及仓库 release-metadata 均为 1.3.46 / 59，2026-12-12，候选 60 不推断上线。未构建 APK。A+ #218 初查为 OPEN，页脚归其负责。

## 交互参考

- [Linear 状态](https://linear.app/docs/issue-status) 和 [GitHub Issues](https://docs.github.com/en/issues/tracking-your-work-with-issues/about-issues) 对应紧凑的分类、状态、关闭与重新打开、详情处理记录。[Plane](https://github.com/makeplane/plane) 的工作项与视图分离用于区分筛选与数据修改。未引入其代码。
- [Canny 实际反馈门户](https://feedback.canny.io/) 将反馈、路线图、日志并列，保留投票入口。[Featurebase](https://www.featurebase.app/) 启发从处理到回执的联动。只向提交者发送处理通知。
- [Cloudflare 日志](https://developers.cloudflare.com/changelog/) 的产品筛选和日期组织对应平台导航、模块过滤和原版本分组。[Apple 列表](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables) 的行式浏览和 [One UI](https://developer.samsung.com/one-ui) 的移动操作用于纵向列表、可折叠详情与可触控控件。

## 数据与验收边界

- 复用 Task6 的 Task11 接口、提交限制、Task33 幂等、投票唯一键和合并流程。0059 为增量迁移，旧状态保留。新进度不自动公开标题。状态、回复、内部备注、优先级和发布版本由管理员操作。回复仅提交人和管理员可查看。每页本人 25、管理 30、每条最近 50 项事件，原记录保留。删除反馈级联删除事件，保留既有审计留存例外。
- Task27 账户、Task18 审计与 Task34 系统偏好沿用原实现。通知按用户发送，回到反馈时用当前会话重新读取。Task35 命令入口进入我的反馈、日志和路线图，不将私有内容送入搜索索引。服务状态沿用 Task31。沿用 Task39 公开页面边界，不向分享元数据写入内容。
- 保留 changelog.js、js/core/changelog.js 和 Task11 seed 合并逻辑。Web 版本与 Android Stable 分开展示。关联仅限服务端核实清单。路线图从已发布的临时房间附件和工作流起步。草稿与内部说明不进入公开投影。撤销后新读取不返回，已打开页面、截图和外部缓存不能远程抹除。
- [原站失败截图](cancel-before.png) 来自 Edge 的触摸取消与跨断点测试。390px 边缘滑动取消，1280px 残留 -82% 位移。折叠后按钮 x=-42.48，宽 44。普通访客桌面点击本身未复现。取消、重新触摸、改变窗口大小时清除手势样式并同步抽屉状态。无法断定是用户当时唯一原因。
- [浏览器脚本](../../qa/task43/browser.mjs) 使用独立 Miniflare、合成用户、真实 Edge 与录屏。计时含自动化等待和网络，不能代表首帧。业务、布局、视觉与动效分开核对。本人验收及 Android 实机均未进行。

## 回滚

记录发布前最新 Pages 部署，若无后续发布可回切该部署，保留 0059 及其数据。存在后来版本时仅反向修复本 PR 的应用变更，重新生成资源校验和发布新版本。保留历史日志、审计和其他任务迁移，不回滚整库。旧应用无法展示新进度，暂停旧后台对相关记录的写操作。
