# Aeris V6.3 · Task37 个人空间

## 开发前核查

从 0e6ad204a9ed3b2a9dd8ee71b6f124c43ac20bb3 开始。固定工作区有未提交 Android Hotfix，因此使用独立 Git 工作树。基线线上 Pages 343b7334-1868-4259-b355-e66cb639acec 对应同一提交，Web v2026.12.11.1。Preview 和 Production 绑定不同的 D1、R2，两个 wyj_d1_migrations 最新登记均为 0053。Web 变更沿用白名单构建，Android Stable 1.3.45 / 58 保持原状。

核对 V6.3 路线图 Task03、P07-03、Task33–37、现有发布报告及源代码。登录后 #publicHome 里的 #authHomeLauncher 实际只挂载问候、会员摘要、统一搜索、可选入口和继续测试。I04 的六卡编辑控制器仍在，但缺少挂载点会进入空实现。三卡的 v1/v2 归一化及几何函数仍在，原编辑器可从 I04 前的版本恢复。旧版偏好仅按账户写入本地，不同写入者可能相互丢弃字段。Task33 草稿接口已存在，编辑路径未持续写入，重置直接持久化。Task34 未读、Task36 卡片、确认后的跨设备偏好和按权限裁剪的月度财务摘要均缺失。

## 设计依据及取舍

开工前访问了下列页面和公开实现。需要登录或仅有 JavaScript 外壳的产品以官方文档补充。没有使用真实个人收件箱、Cloudflare 私有图表、第三方品牌资产或新 UI 依赖。

| 公开资料 | 采用的做法 |
| --- | --- |
| [Apple Widgets](https://developer.apple.com/design/human-interface-guidelines/widgets) · [编辑小组件](https://support.apple.com/en-us/118610) · [Motion](https://developer.apple.com/design/human-interface-guidelines/motion) | 首层只放状态、一个主要值和可执行入口。编辑时显示移动、宽度、移除、完成与取消。敏感值不进入文本和标题。运动仅服务位置变化，保留减少动态效果。 |
| [One UI](https://www.samsung.com/global/galaxy/apps/one-ui/) 原链接跳转，补读 [Galaxy 桌面组件](https://www.samsung.com/us/support/answer/ANS10000945/) | 手机单列、触控尺寸、可通过按钮调整顺序，悬浮卡在独立流式槽位中调节。 |
| [Home Assistant](https://www.home-assistant.io/dashboards/) · [Sections](https://www.home-assistant.io/dashboards/sections/) · [公开演示](https://demo.home-assistant.io/) · [前端仓库](https://github.com/home-assistant/frontend) 的 [分区视图](https://github.com/home-assistant/frontend/blob/dev/src/panels/lovelace/views/hui-sections-view.ts) 与 [排序组件](https://github.com/home-assistant/frontend/blob/dev/src/components/ha-sortable.ts) | 分区以网格容器承载，拖动仅从手柄开始，排序和内容操作分开。使用 Aeris 已有 FLIP 和拖放控制器，未移植第三方源码。 |
| [Cloudflare Dashboard](https://dash.cloudflare.com/) 公开壳及 [Zone Analytics](https://developers.cloudflare.com/analytics/account-and-zone-analytics/zone-analytics/) | 标注月度窗口、最新读取时间、权限/不可用状态。只展示有权威依据的数据，分币种展示，不画推测趋势。 |
| [Notion 帮助](https://www.notion.com/help) · [侧栏组织](https://www.notion.com/help/home-and-my-tasks) · [ChatGPT 公开页](https://chatgpt.com/) | 保留个人工作区唯一入口、搜索和常用入口，模块可收起和重排，二级内容进入现有详情弹窗。 |
| [Linear](https://linear.app/) · [上下文菜单](https://linear.app/now/invisible-details) · [shadcn 仪表盘演示](https://ui.shadcn.com/examples/dashboard) | 活动条目有动作、来源和时间，支持直接跳转。编辑控件按上下文出现，状态文字与操作分层。 |
| [Outlook](https://outlook.live.com/mail/) 仅提供脚本壳，补读 [重点收件箱](https://support.microsoft.com/en-us/outlook/mail/focused-inbox-for-outlook) | 未读与重要、安全、同步分类分开，避免在首页重复一套收件箱。 |

## 数据流与边界

- 学习取当前档案的 studyRecords、错题本、词表练习结果、学习目标和进行中的英语/日语测试。未设目标显示未设置，不创建每日计划。工具与活动读取现有按账户隔离的工具、工作流投影和学习记录，不采集浏览轨迹。传输只显示现有控制器知道的任务。
- GET /api/dashboard 读取当前会话，按显示模块选择数据。各模块单独处理失败。财务走 Task13/16 授权，按用户本地月界在 D1 汇总有效交易，排除待核实的币种和单位，分币种计入退款，待核实来自 Task21。金额默认不查询。只有主动显示或已确认的偏好允许读取金额。无交易、无权、不可用、等待和离线分别表示。未写入账本。
- 会员基于只读的 Task13/32 快照。隐藏会员时其余需要授权的卡只取权益。没有通过 UI 修改业务授权。消息使用 Task34 收件范围内未归档未读统计，不读取 Android 本地通知原文。剪贴板使用 Task36 设备策略，只取当前账户近期三条有效非敏感记录的类型、来源平台、时间、待收状态。发送队列只计当前账户非敏感待发送项。首页不返回剪贴板原文、交易备注和消息正文。
- 所有数据仅在当前首页生效，离开、切换账户和页面隐藏会终止旧请求并清空私有视图。隐私开关用于控制显示，不提供截图防护或加密。近期条目在下次读取时反映其他设备撤回、删除及权限变化，不轮询。
- 继续使用 v2 与 v1 键和原 Bento schema，缺少新增模块时保留原顺序和隐藏列表，追加消息和剪贴板。Task33 未确认草稿保存在本机。仅保存后的卡片顺序、隐藏、宽度、密度、快捷入口、三卡内容和隐私选项进入按账户单行的偏好接口。桌面/手机几何、本机最近命令和业务内容不上传。同步检查 owner 与 revision，冲突时显示本机/云端选择。

## 发布和独立回退

0054_task37_home_preferences.sql 只新增偏好表和随账户软删除清理的触发器。先在隔离 Preview 应用 0054 并核验。当前 Pages 自动发布 main。PR Core CI 和工程门禁通过后，在合并前核对 Production 迁移队列、记录 Time Travel 书签并执行同一增量，使新站点上线时表已就绪。旧 Web 版本不依赖该表。应用若需回退，恢复本次部署前已验证的 Pages 版本，保留新增表、清理触发器和用户偏好。若后续有其他业务版本，基于最新 main 单独撤回本次产品差异并按新资源版本重建。不要整库回滚、删除用户布局或回退其他任务。Android、R2、DS、业务权限和既有账本均不在回滚范围内。
