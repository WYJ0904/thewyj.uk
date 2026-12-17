# Task41 单词PK工程记录

2026-12-12 香港。个人验收延后，真机、ADB、Android 构建不在本次 Web 验收内。Task26 保持 CLOSED_WITH_OWNER_WAIVER。

## 基线和参考

固定目录有未提交 Hotfix，另建 codex/task41-vocabulary-pk。路线图 L527–533 要求私人邀请、计时、结算、排名和举报。开工 main 27f9a47c，Pages 96327758，Web 2026.12.12.4，/api/app/config Stable 1.3.45 / 58。wyj_d1_migrations 实查 Preview 0054、生产 0055，Task38-A 工作树占用 0056，本次单独使用 0057。#215、#216、#218 独立推进。

| 查阅资料 | 采用的交互 |
|---|---|
| [Kahoot 演示流程](https://support.kahoot.com/hc/en-us/articles/29968568026131-How-to-preview-and-test-your-kahoot-before-hosting-live) | 邀请码、大厅、双方准备、计时 |
| [Wayground](https://wayground.com/) 与 [Duolingo](https://blog.duolingo.com/duolingo-101-how-to-learn-a-language-on-duolingo/) | 独立进度、短轮次、结算回顾 |
| [Lichess 断线说明](https://lichess.org/page/disconnection-faq)、[Challenge.scala](https://github.com/lichess-org/lila/blob/master/modules/challenge/src/main/Challenge.scala) | 阅读 active、accepted、canceled、expiresAt，断线与主动弃权分开，未复制 AGPL 源码 |
| [Quizlet](https://help.quizlet.com/hc/en-us/articles/360030645752-Studying-with-Spell-mode) | 释义与词形分练 |
| [Apple](https://developer.apple.com/help/app-store-connect/manage-app-accessibility/reduced-motion-evaluation-criteria/)、[One UI](https://developer.samsung.com/one-ui/accessibility/layout-and-typo.html)、[Linear](https://linear.app/now/behind-the-latest-design-refresh) | Motion 减弱动效、触控间距、稳定操作位置 |

## 合同

Task12/27 会话及 Task13 语言权益逐请求验证。Task38 的加密成员证明不适用于 PK。沿用 Task39 私有分享响应，邀请仅在片段和加入正文中传递。Task35 仍只搜索原有学习记录，不索引邀请和题目。Task11 同步档案轮次，Task15 常规测验接受用户词表，Task26 的旧票据与本轮四选一不兼容。复用 Task26 catalog、gradeQuestion 与服务端快照，英语 primary_3 共 24 项，日语 N5 共 32 项。PK 以对战、席位、题票唯一定位实答，独立于 Mastery 和 Task40 目标。Task37 不变。

实时邀请半小时，异步一天。双方就绪后共用时钟，异步各自启动。每题 10/20/30 秒，5/10/15 题。答对一分，无速度加分，超时计零，断线不暂停。双方作答或到时推进，服务端按请求处理时刻裁决。异步结束前不展示得分。双方开始后弃权判负，之前取消或过期不计战绩。按单场双方有效结算排名，同分并列，弃权另标。准确率按总题数计算。历史按账户查询，打开对战时补算超时，无后台常驻进程。

D1 单行版本条件更新原子写入锁定答案、比分与唯一结算。相同题票同答案重放不计分。仅成功结算写入方派发 Task34 可选通知，遵循系统公告开关。举报仅含场次、举报者、预设原因、版本和时刻。固定昵称只用于本场。限流、创建数量上限和不可修改的提交降低滥用风险，无法杜绝查词、外部协助和自动答题。学习数据清除会移除参与的共享对战。

## 验证与回滚

本地 node qa/task41/fairness.mjs 验证并发答题、唯一结算、胜负、越权、过期、超时、撤销、弃权、举报、通知与学习隔离。node qa/task41/browser.mjs 使用两个独立 Chrome 上下文与隔离 Miniflare D1，英语实时与日语异步各一场，双方选择同一选项验证平局。线上状态以发布记录为准。

回滚使用发布前最近成功的 Pages 制品，若已有后续发布则仅还原 PK 改动并重新生成资源清单。保留增量表和已生效迁移，禁止回退整个 D1 或覆盖其他任务。

## 四项专项验收

- 业务。两名独立普通用户由隔离环境授予语言权益。双端各十次提交，第二题模拟 D1 已写入而回执丢失，刷新重开异步房间，离线再上线继续。两场、四条通知。初次加刷新测试时内存计时数组丢失，保留每人十次断言并在刷新前取样后复验。服务端测试另用明确答案验证 5 比 0，错答、超时不计分。
- 布局与触控。[本地记录](evidence/browser.json)覆盖 320、360、390、412、768、1024、1280、1440、1920、2560 两主题，检查创建页无横溢出与按钮最小 44px。768×360 检查短横屏。弹窗限制高度并允许纵向滚动。浏览器模拟不等同实体手机。
- 视觉。[窄屏浅色](evidence/light320.png)、[宽屏深色](evidence/dark1440.png)、[大厅](evidence/live-lobby.png)、[答题](evidence/live-question.png)、[结算](evidence/async-result.png)、[历史](evidence/history.png)。首轮窄屏题库选项截断，缩短为英语 P3 和日语 N5。复用站点色彩、按钮和等宽时间数字。
- 交互与性能。[本地对战录像（私有归档）](../audit/task51/phase3/ARCHIVE_INDEX.md#task-41-对战录屏)截取首版双人流程，后续增加双方逐题进度和上题结果。Motion fast 控制过渡，原生按钮禁用即时锁定，状态播报与连接恢复分开。首次网络确认慢，后续使用既有 Task13 只读批量查询并与限流并行。

| 隔离 Chrome + Miniflare 指标 | 实测毫秒 |
|---|---|
| 创建、加入请求至响应头 | 368–399、407–442 |
| 点击事件至禁用按钮，20 次 | 0–0.1，受时钟精度影响，未计绘制 |
| 答题至响应头，19 次，另一次主动丢弃 | 410–1392 |
| 同步请求含恢复，11 次 | 349–2349 |
| 对应资源响应完成至题面或比分 DOM 变化 | 12.4–67.7 |
| 两场双端结算画面响应完成至 DOM | 11.8–18.9 |

数据来自 Playwright request timing、Resource Timing 和 MutationObserver。同步间隔、动画、自动化等待、跨端网络不计入本地反馈。D1 以 PK 路径 prepare 调用分类，非实际计费行数。创建 3 读 2 写，加入、准备、普通答题各 4 读 2 写，普通同步 4 读 1 写（含限流），历史 5 读 1 写，含通知的结算 12 读 6 写。局部采样不承诺网络上限。

## 集成记录

[PR #219](https://github.com/WYJ0904/thewyj.uk/pull/219)。首轮 CI 发现 PK 误入 Task40 资源组，拆为独立层，保持旧层断言，离线安装 24/24。[26e5158b Preview](https://09a40a77.thewyj-uk.pages.dev) 只增量应用 0057，两个独立 Chrome 会话完成链接加入、英语实时和日语异步。每场 revision 14，四条通知，清理后账户、对战、会话、通知合计为零。[原始网络时间](evidence/preview-26e5158b.json)含 6354ms 长尾。同步 #216 后 main 19380ae3，Stable 实测 1.3.46 / 59。[6216ae4e Preview](https://5f79d513.thewyj-uk.pages.dev) 复验两场双人流程、邀请链接和 Chromium IME 合成输入，四条通知，清理计数为零。[答题页 20 组布局及网络记录](evidence/preview-6216ae4e.json)显示按钮最低 62px、最大横溢出 0px。触控用真实浏览器 tap。该轮答题 905–6164ms，有长尾。复查发现跨标签会话切换尚待验证时应立即清空弹窗，已加入离线切换测试并通过。最终发布凭据另见交付记录。
