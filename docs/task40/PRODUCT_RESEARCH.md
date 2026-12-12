# Task40 设计前研究

2026-12-12，基于 Aeris `0e6ad204`。以下为研究结论和拟采用方案。是否落地、交互耗时和可访问性以 Task40 的实现及验收证据为准。

**优先让用户知道今天还要做什么。** 在当前语言下先给出真实剩余量和一个可执行的下一步。进度回答「做了多少」，连续天数回答「哪些天学过」，目标状态回答「按当时的计划是否达标」。三者分别计算。打开日历、进入练习或查看消息均不增加进度。

## 公开产品和实查范围

通过公开网页和官方说明核对以下产品。浏览器中实际查看了 Duolingo 练习与错题两张界面截图、Anki 统计窗口、GitHub 深色文章内的贡献图，以及 Linear 官网演示。未登录第三方账户，未新建任务或开通任何通知。Duolingo 首页、Cloudflare 控制台、To Do 入口未返回可用的登录后画面，Google Calendar 入口和 Apple 提醒事项通用指南未能直接读取，相应操作均以表内官方资料为据。

| 依据 | 观察 | 拟用于 Aeris |
| --- | --- | --- |
| Duolingo [连续学习实验](https://blog.duolingo.com/improving-the-streak/)、[每日任务排序](https://blog.duolingo.com/time-spent-learning-well/)、[练习入口截图](https://blog.duolingo.com/guide-to-duolingo-practice-hub/) | 每天完成一次学习即可延续记录，目标进度另算。每日任务优先给出容易开始的一项。实看练习页上方只有一个重点练习，下方短列表含错题和词汇。错题页先列本次范围和开始按钮，再展开具体题目。 | 有到期项时优先提供复习入口，正常学习仍可达。有有效作答即可显示「今天已学习」，全部适用目标达到后再显示「今日达标」。用原位文字和一次短反馈，保留继续学习。不引入吉祥物、积分、连胜保护或额外打卡。 |
| Anki [产品说明](https://apps.ankiweb.net/)、[今日队列](https://docs.ankiweb.net/manual/studying)、[统计窗口](https://docs.ankiweb.net/manual/stats)、[同步冲突](https://docs.ankiweb.net/manual/syncing) | 按当前牌组分列新卡、学习中、到期。统计截图把作答量、卡片状态和间隔分开展示。两端独立复习同一卡片可以各留一次记录。 | 明确语言和学习档案。到期数展示当前队列，已练数量只读真实作答。每轮按稳定标识去重，允许同题新一轮。用现有错题复习和 Task26 结果，不能把一条作答及其派生状态算成两次。 |
| GitHub [贡献日历操作](https://docs.github.com/en/account-and-profile/how-tos/contribution-settings/viewing-contributions-on-your-profile)、[键盘与读屏示例](https://github.blog/changelog/2023-03-02-accessibility-improvements-for-the-contribution-graph/) | 截图上沿标月，格子深浅表达活动量，右下角有图例。高亮格显示具体日期与数量。方向键移动，回车筛选下方活动，可切换年份。 | 以七列月历作为可操作主视图，年度概览按月进入。深浅仅映射实答量，用文字或勾号另示达标，今天与选中日用不同标记。触摸和键盘都能打开原位详情，日期、数量和状态提供可读标签，避免依赖悬停。 |
| Apple [Fitness+](https://www.apple.com/apple-fitness-plus/)、[每日与分星期目标](https://support.apple.com/en-ie/guide/watch/apd29b30023c/watchos)、[周回顾和日期详情](https://support.apple.com/en-asia/guide/watch/apd3bf6d85a6/watchos) | 目标与当日实际量同屏，可按星期调整。周回顾和单日记录由摘要进一步进入。超过目标仍能看出实际量。 | 以「已完成 / 目标」显示原始数量，进度条可封顶。七日状态旁显示本周已学和剩余量。保存时写清生效日，不用最新目标重算上月成绩。沿用站内强调色，不复制多色圆环。 |
| Google Calendar [日期导航](https://support.google.com/calendar/answer/37034?hl=en)、[时区与旅行](https://support.google.com/calendar/answer/37064?hl=en)、[通知设置](https://support.google.com/calendar/answer/37242?hl=en) | 返回今天、翻到下一周期、切换月视图各有直接操作。主时区可单独设置，旅行会影响当地显示，通知有独立开关。 | 月份标题旁保留前后翻月及「今天」，切月后更新选中日和详情。在提醒时间旁显示账户学习时区，旅行不随设备自动改写历史。按日历日期移动，不以固定 24 小时作为本地一天。 |
| Apple [提醒事项的完成与撤回](https://support.apple.com/en-lamr/guide/reminders/remndbeda47c/7.0/mac/27) | 已完成条目可以再展开。完成重复事项时，当期移到已完成列表，下期独立出现。 | 分开处理已完成记录、下期计划和关闭提醒。只允许原学习记录的合法撤销影响统计。撤销后重算当日、当周及连续记录，避免出现第二个手工完成入口。 |
| Microsoft To Do [我的一天](https://support.microsoft.com/en-us/todo/my-day-and-suggestions)、[计划、提醒与重复](https://support.microsoft.com/en-us/todo/add-due-dates-and-reminders-in-microsoft-to-do) | 每日列表换日后刷新，未完成任务仍可在原列表找到。计划日期、提醒时间、重复日分别设置。 | 换日刷新今日视图，不删除过往记录。学习日与提醒开关独立，提醒关闭不取消目标。跨日到期量从当前复习队列读取，避免每天复制欠账。 |
| Samsung [One UI](https://www.samsung.com/global/galaxy/apps/one-ui/)、[布局指南第 7 页](https://design.samsung.com/global/contents/one-ui/download/oneui_design_guide_eng.pdf#page=7)、[底部操作](https://developer.samsung.com/one-ui/comp/bottom-bar.html)、[动作反馈](https://developer.samsung.com/one-ui/motion/basic.html) | 上部容纳可读信息，下部适合选中后的动作。图标配文字，过渡表现层级关系。 | 手机优先单列，保留七列完整月历。高级设置按需打开，可复用现有底部面板，保存和取消在短屏、键盘弹起后仍可滚动到达。避免固定操作栏盖住最后一行。 |
| Linear [公开演示](https://linear.app/)、[显示选项](https://linear.app/docs/display-options) | 实际在官网演示把 Code 切到 Issue，选中项随之改变，局部出现标题、描述与属性，后面的项目仍在原位。显示哪些字段和筛选哪些项目是两种操作。 | 切换日历、统计或日期时保留语言与当前上下文，先反馈选中状态，再更新对应数据。切换显示方式不写计划或重置练习。 |
| Cloudflare [分析控制台文档与图示](https://developers.cloudflare.com/analytics/network-analytics/understand/main-dashboard/) | 概览指标、时间范围、维度筛选和下方图表关联。 | 周、月趋势明确标注时间范围与语言，与日期详情共享同一份聚合数据。刷新失败保留上次成功结果和同步提示，避免把无数据权限或失败显示成零。 |
| ChatGPT [计划任务和通知](https://help.openai.com/en/articles/10291617-scheduled-tasks-in-chatgpt) | 在任务面板审阅、编辑、暂停任务，通知渠道由设置管理，浏览器和手机权限影响送达。 | 在计划旁编辑未达标或到期复习提醒，明确写出「站内消息」。复用 Task34，去重以账户和提醒周期为准。未验证的浏览器推送、Android 系统通知与本机提醒均不承诺。 |

## 开源实现核对

实读 [ankitects/anki 固定版本](https://github.com/ankitects/anki/tree/2f4046bf069d729c3ca9607769e57045b29647f1)。[许可证](https://github.com/ankitects/anki/blob/2f4046bf069d729c3ca9607769e57045b29647f1/LICENSE)列出 AGPL-3.0-or-later 及若干例外。以下源码头均标明 AGPL 第 3 版或更高版本。本次仅借鉴交互和数据组织，未复制源码、素材、翻译或调度算法，也无需为此引入 Svelte 或 D3。

- [统计上下文](https://github.com/ankitects/anki/blob/2f4046bf069d729c3ca9607769e57045b29647f1/rslib/src/stats/graphs/mod.rs#L41-L75)先按范围取得数据，再分别生成今日、到期和复习统计。[复习分类](https://github.com/ankitects/anki/blob/2f4046bf069d729c3ca9607769e57045b29647f1/rslib/src/stats/graphs/reviews.rs#L10-L43)排除手动变更和重排后分类累计。Aeris 应在已有学习来源筛选有效事件，保留自身判定和时间合同。
- [日历数据映射](https://github.com/ankitects/anki/blob/2f4046bf069d729c3ca9607769e57045b29647f1/ts/routes/graphs/calendar.ts#L48-L151)消费每日计数，结合周首日和换日规则补齐格子，区别明暗主题。[日期点击](https://github.com/ankitects/anki/blob/2f4046bf069d729c3ca9607769e57045b29647f1/ts/routes/graphs/calendar.ts#L184-L203)转为当日查询。Aeris 可在已加载范围内按日期索引读详情，缺失历史范围单独提示，不按每个格子发请求。

## 与现有产品的衔接

1. [学习核查](LEARNING_AUDIT.md)说明现有历史记录可证明实答和轮次，缺少首次学会的词身份。默认指标宜用「实答题数」「错题练习」「有效轮次」。不得根据打开页面的时长推算学习时长。[历史统计](../../js/language/history.js#L53-L81)允许今天尚未学习时从昨天倒数，沿用该规则并明确休息日不会自动制造记录。
2. [同步与消息核查](INTEGRATION_AUDIT.md)说明 Task34 的站内消息和现有调度窗口。用户关闭、达标或队列清空后，补偿重试也需重查适用条件。设置离线待同步时须告知服务端尚未收到更改。
3. 依照 [Aeris 工作区设计规范](../ui-rebuild/v63-anti-template/DESIGN_SYSTEM_DECISIONS.md)和 [Motion](../../js/core/motion.js) 使用现有表面、分隔线、数字对齐、焦点环和可中断反馈。减弱动态效果时保留选中、达标与失败文字。验证时应让用户从今日任务进入练习、完成后继续、选日查看详情并修改计划，再观察同步失败、恢复与撤销后的变化。
