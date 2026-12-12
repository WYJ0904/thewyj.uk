# Task40 学习数据预检

2026-12-12，基线 `0e6ad204a9ed3b2a9dd8ee71b6f124c43ac20bb3`。下列行号指向该提交。本节区分基线行为、复现问题及 Task40 的接入建议，不代表新功能验收。

## 学习事实和去重

| 来源 | 基线事实 | 接入边界 |
| --- | --- | --- |
| 普通测验和错题复习 | `js/language/quiz.js:5–12,184–209` 支持英语、日语，均有释义和听写。`app.js:9302–9321,9625–9667,8055–8075` 在完成非旧票据轮次时按 roundId 替换记录，Task11 以账户、档案和轮次 ID 同步 test_history。 | 每个有效轮次计一次，实际作答为 total 减 skipped。normal 与 review-current、review-history 分列，同题新轮次仍可计数。缺少词身份和逐题时间，不能标为首次学会的不同单词。全跳过、开页、出题、未结束草稿不构成完成轮次。 |
| 旧课程 Mastery | `functions/_lib/task26-service.mjs:51–77,97–128`、`cloudflare/migrations/0025_adaptive_learning_mastery.sql:26–53` 按用户和事件 ID 去重，服务器决定 accepted_at，票据仅有一次结果。`js/language/mastery.js:31–80,93–107` 恢复原票据和回执，完成时不创建 test_history。 | 如展示此类活动，只认 answer_submitted。answer_correct、answer_incorrect、review_completed 是同次答题的派生事件。旧记录没有档案维度，勿向每个档案复制。保留按账户与语言的课程统计。 |
| 错题证据 | `app.js:9413–9492,9730–9758` 在异步前保存 event_id 和 roundId:index 形式的 attempt_id，普通错题会同时进入本轮和历史错题本。`cloudflare/migrations/0026_wrong_book_review.sql:2–33` 对每账户的这两种 ID 均有唯一约束。 | 不把错题本副本、mistake、answer、correction 或掌握度增量再加到轮次上。错题事件也可能源于跳过。`functions/_lib/task26-wrong-review.mjs:19–51,68–82,97–126` 处理冲突、原错题删除、纠正引用和重放。改判更新原轮次，见 `app.js:9994–10005,10132–10141`。 |

## 复习入口与权限

- `functions/_lib/task26-mastery.mjs:17–74`、`functions/_lib/task26-api.mjs:13–19,92–106,125–135` 已实现 mastery-v1、到期、冷却、当日证据上限及分语言课程摘要。复用已有 summary、projection_pending、overdue 和 review_priority，保持原有 UTC 证据日及评分规则。
- `app.js:10341–10367`、`js/language/wrong-review.js:85–147` 按历史错题调用 wrongReviewView、orderWrongReview 与 startWrongReview。历史队列有到期项时优先仅出到期项，未到期时可主动巩固。普通作答、到期状态、掌握状态分别展示。既有历史轮次未保存作答前的到期状态，不可把所有复习回填成到期复习。
- `js/language/wrong-review-sync.js:62–93,95–164` 只在账户具有适用语言权益且 adaptive_learning、mastery_score、adaptive_review 全开时同步智能复习。保留关闭时的普通复习和未确认提示，不用权限错误推导零到期。`qa/task26/wrong-review-browser.mjs:67–72` 明确检查旧独立 Mastery 表单已退出 UI。

## 目标、历史与同步

- `app.js:676–711,758–771,918–938,2332–2339,8033–8116` 已有按账户、档案、语言的 daily_goal（1 至 500 题），未设置时旧界面显示 20。旧进度按 total 计算，累计实答按 total 减 skipped 计算。旧默认值不能证明用户设置过计划。`js/language/achievements.js:38–74` 使用当前目标回看历史，不提供历史计划版本。周目标、学习日、提醒和生效日期需补足。durationSec 直接取轮次起止墙钟差，不能当作有效时长目标。
- `js/language/history.js:34–81` 的日期跟随设备，连续日从今天倒数，今天尚未学习则从昨天开始。最长连续按相邻公历日计算。`js/core/config.js:13` 有业务时区 Asia/Hong_Kong，学习模块未见统一账户时区。建议用固定账户学习时区及日期边界区分连续活动、达标、休息、未计划，保留原先今日缓冲。跨午夜普通测验按完成时点归日。
- `learning-sync.js:19–40,507–550,625–681,718–787`、`functions/_lib/task11-model.mjs:211–289,414–492` 已有 learning_config、版本、删除标记、持久待同步和冲突处理。一般配置依更新时间和客户端 ID 决胜，不自动保存历史版本。计划变更应保留生效日期、取消意图及旧周期，跨设备冲突需要单独验证。`app.js:8193–8200` 清除指定语言统计时保留错题及成就。不得从变更日志或错题副本恢复被清除的轮次。
- `js/language/wrong-review-sync.js:3–31,95–164` 先同步 Task11 记录，再按账户提交 IndexedDB 中符合条件的错题，忽略其他档案的迟到回执。`functions/_lib/task30-privacy-service.mjs:1746–1756` 已有账户删除范围。任何额外持久数据都应核查注销、删除、导出与恢复的覆盖范围。

## 本次纯内存复现

使用 Node 直接导入基线模块，合成数据和内存存储，关闭网络传输。以下均为基线结果，未连接 D1 或实际账户。

| 输入与路径 | 观察 | 必要验证 |
| --- | --- | --- |
| 连续 501 天、每天 1 题且全跳过。先将首轮放入 LearningSyncManager，再对 sanitizeStudyRecords 截取的记录调用 replaceGroup | 保留 500 条，首轮出现 1 个待同步删除标记。`js/language/history.js:3–7`、`app.js:918–931,997–1002`、`learning-sync.js:659–681` | 显示裁剪不能触发云端删除。验证第 501 轮、跨设备拉取、显式清除和旧记录不复活。服务端 test_history 数量上限为 5000，新增记录检查含删除标记，见 `functions/_lib/task11-model.mjs:12–18`、`functions/_lib/task11-service.mjs:502–525`。 |
| 同一组数据，以最后一天为当前日调用 calculateStudyStreak | 旧函数得到 500 天 | 传入连续日计算前剔除零实答日。 |
| validateLearningSyncRequest 的 updated_at 为 2025-12-01，payload.finishedAt 为 2099-01-01 | 通用模型接受了该 payload，未实际写库 | 聚合入口核对有效语言、轮次身份、数量和时间。旧离线轮次时间来自客户端，不能称为服务器认证。保持 Task26 服务端受理时点不变，不开放任意修改完成日期。 |

## 历史证据和回归范围

- `docs/TASK26_WINDOWS_ACCEPTANCE.md:25–35`、`docs/TASK26_SAMSUNG_ACCEPTANCE.md:3–15` 有历史 Hosted 和独立 Samsung Preview 证据。`docs/releases/task26/2026-10-15-owner-closure/TASK26_PRODUCTION_RELEASE_CLOSURE.md:5–14` 记载 CLOSED_WITH_OWNER_WAIVER，普通会员试用参与授权、分阶段观察和 App50 隔离写入仍为 WAIVED_BY_OWNER。`docs/task26/TASK26_FINAL_CONVERGENCE_REPORT.md:1–25` 另记后续错题范围 Samsung 延后。未发现需要重开历史豁免的依赖。
- 关联回归包括 `local-backend/test_task26_engine.mjs:24–42`、`local-backend/test_task26_d1_js.mjs:82–157`、`qa/task26/wrong-review-d1.mjs:55–123`、`qa/task26/wrong-review-client.mjs:15–42`、`local-backend/test_learning_sync_js.mjs` 和 `local-backend/test_app_browser.mjs:1025–1065,1917–1918`。本预检只检查其合同，未重新执行完整套件。