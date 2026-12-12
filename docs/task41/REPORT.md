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
