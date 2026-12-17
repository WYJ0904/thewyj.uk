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

## 专项证据

- [PR #222](https://github.com/WYJ0904/thewyj.uk/pull/222) 的 d03d3260 首次 Core CI 静态 ID 合同失败。动态表单改为编辑器内查询，原静态断言不变。343614f7 的 0059 迁移和新接口已在专用 Preview 上复验。使用独立 Pages 项目和独立 D1，无共享 Preview 或生产数据。[初版接口记录](hosted-initial.json)与[补充说明接口记录](hosted-supplement.json)保留 HTTP 状态。分支验证不等于生产。
- 业务验证使用 Task11 真实 Miniflare 接口，两个用户及一个管理员。提交、限流、一人一票、权限、重复保存、公开确认、草稿隐藏、撤销、关闭与重开、正式版本白名单、用户补充与审计均有断言。补充使用单独的所有者校验语句，不能传处理字段。Task33 重放测试通过。Task30 删除支持数据时清空对应重试正文，保留重放保护，注销时删除该用户的对应重试记录。类别删除不删除历史管理审计。
- 布局与触控见[表单](mobile-form.png)、[回执](mobile-reply.png)、[用户补充](mobile-supplement.png)、[投票](mobile-vote.png)。手机深色 390×844 真实 Edge 触摸仿真，通过通知中心进入本人反馈，实际补充、投票、取消投票并重开抽屉。对比首轮，三个反馈标签改为同一行，筛选默认折叠，采纳状态使用明暗主题的语义色。移动端不要求横向拖动。
- 视觉专项以截图核查可读性、状态文本、字段分离和滚动。桌面[Web](web.png)、[Android](android.png)、[路线图](plans.png)、[管理员处理](review.png)、[发布预览](editor.png)，平板[路线图](plans-768.png)，手机[路线图](plans-390.png)。未登记本人视觉通过。
- 交互与动效见[隔离 Preview 侧边栏录屏归档](../audit/task51/ARCHIVE_INDEX.md)和[恢复截图](cancel-preview.png)。同一手势中断后，1280px 宽度的展开按钮 x=201，折叠后 x=10、宽 44。键盘折叠、刷新、跨页面恢复、六次命中与点击、再切手机暗色减少动效后三次触控均验证。未把桌面浏览器当成 Android 实机。
- 性能按[自动化总耗时](timings.json)与[点击到下一次 requestAnimationFrame](mobile-frames.json)分别记录。合并候选本地录屏包含全页导航、网络与自动化等待，日志 1674 ms、路线图 1630 ms、筛选 250 ms、反馈 789 ms、管理员保存 2356 ms。后续手机 14 次点击至下一帧回调均值 15.4 ms，最高 51.9 ms。回调不证明最终像素已呈现或网络请求在 100 ms 内完成。

## 发布协调与复测

1. #223 合并到 c4fa3527，生产 Pages fcd40124 与 [main CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/48960855847) 已核对。正式 /api/app/config 及下载的 1.3.47 / 60 APK 对应 SHA-256 209b0393b704323cea6f9208248603ac59217f01266367602650fd23fea2fdbd。历史 1.3.46 / 59 保留。仅与正式版本名、版本号、文件摘要同时匹配的条目标记当前 Stable。
2. 本地 Android 36 独立 AVD 安装原 Stable 60，核实系统 WebView 133 与应用版本。只到达原生登录页。自动审批拒绝了 ADB 打开公开网页的操作，未给出具体理由。因此 Android 原生 WebView 侧边栏和实体手机均为 NOT_TESTED。已关停并删除独立模拟器和临时 APK。
3. 343614f7 的浏览器回归发现旧 Python 服务没有公开路线图接口。已在无 D1 的旧服务返回明确的本地模式和空条目，保留原 HTTP 错误断言。[ab103f45 Core CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/48960406762) 通过。Windows 本地静态 31 项、Task11 模型 7 项、接口 10 项、D1 11 组、Task30 删除恢复 10 组和 Task33 离线 7 组通过。
4. 与 #218 c220a0ad 本地合并时只需重新生成 sw.js 的完整性清单，保留 104 项安装资源。4b2288ed 隔离 [Preview 访问记录](combined-preview.json) 与[录屏（私有归档）](../audit/task51/phase3/ARCHIVE_INDEX.md#task-43-侧边栏录屏)对应 442dc3d9。六次切换的页脚高度 63px，中心偏差 0px。[布局检查](layout.json) 在 390、768、1440px 共 39 个样本，Web、Android 与路线图明暗主题均无横向溢出，三档页脚偏差均 0px，高度依次为 146.59、107、63px。使用真实 Edge，无远程用户内容。
5. 正式版本登记沿用 task11_metadata。只在确认生产 Pages 与域名版本或正式 APK 后登记 task43.release. 前缀和可读版本，值为公开 build 标识。管理员只能关联已登记版本。未发布的预览构建不写入清单。撤销公开不撤销已经发生的发布。管理历史显示最近 100 条审计中的对应操作。

## 最终主线

#218 通过 [第二次 Core CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/48960949446)，普通合并到 3bb7ebf3。核实 Pages 24eb536a-fd29-47af-aec4-129f4ba19c8d 与正式域名 Web 2026.12.12.8 后才将该版本加入关联清单。Task43 候选 Web 2026.12.12.9。生产迁移、合并、正式域名回读和最终 main CI 的回执以 [#222](https://github.com/WYJ0904/thewyj.uk/pull/222) 的发布记录为准。回滚基准为上述 .8 部署，前提是期间没有其他后续发布。

### 桌面滚动回归

正式 .8 的更新日志滚到底部后，sticky 侧边栏受到工作区底边约束，按钮 y 从 126 降至 30.69，中心命中 versionNotice。自动化工具默认点击前会滚动，易遗漏。现用工作区实际可见高度收紧侧边栏，保留页脚布局。回归先检查 elementFromPoint，再以真实鼠标坐标点击，分别验证展开和折叠，禁止自动滚动代替命中检查。见[正式站复现](scroll-before.png)与[本地修复](scroll-after-bottom.png)。两项复现均无法代替本人实际验收。
