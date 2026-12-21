> 联合接收记录。以下是交付分支当时的说明。生产已执行至 0092，最终按 0093 Task81、0094 Task82 的顺序应用，保留历史迁移。

# Task82 学习诊断与个性化补弱 — 后端补齐与覆盖矩阵报告

## 1. 基线、分支与迁移协调

- **仓库**：`WYJ0904/thewyj.uk`
- **基线**：`origin/main` = `e5e9e950`（PR #301 merged）
- **独立分支**：`antigravity/task82-diagnosis-completion`
- **独立 Worktree**：`C:\Users\78252\Desktop\编程\worktrees\task82-diagnosis-completion`
- **关联 PR 核对**：
  - **Task81 PR #298** (`antigravity/task81-listening-speaking`)：当前仍为 `OPEN`，**尚未合入 `main`**，且其迁移文件 `0090_task81_listening_speaking.sql` 与 `origin/main` 上已合入的 `0090_task72_interval_sources.sql` 编号冲突。本分支**不重复合入 PR #298**，仅通过 `sqlite_master` 动态探测 `task81_progress_events` / `task81_attempts` / `task81_sessions`，在未迁移时诚实返回 `status: "module_not_migrated"`。
  - **PR #302 / PR #303**：占用 `0091_v70_admin_backend_completion.sql`。
  - **本分支新增迁移**：`cloudflare/migrations/0092_task82_diagnosis_completion.sql`（纯增量，保留 `0082` 与 `0085`，无编号冲突，未干扰 Codex 分支或工作树）。

## 2. 原始需求逐项覆盖矩阵

| 需求域 | 子项 | 审查前状态 | 本轮后状态 | 说明 |
| --- | --- | --- | --- | --- |
| **统一学习数据诊断** | Task26 自适应与掌握度 | 已实现且可用 | 已保留并扩展 | 保留既有 `diagnosisProgress` 与 `task82_actions`；新增掌握度快照分类（mastered/needs_review/weak） |
| | Task49 英/日系统课程 | 未实现 | 已实现 | 接入 `task49_courses` / `enrollments` / `attempts`，按 `task26_event_id` 去重防双计 |
| | 单词学习、例句与复习记录 | 未实现 | 已实现 | 接入 `task11_learning_sync_records`（`test_history`/`daily_goal`/`language_settings`/`wrong_book`），明确标注 `self_rated` |
| | Task80 文档制卡与复习历史 | 未实现 | 已实现 | 接入 `task80_learning_history` / `task80_review`，统计 `sources_deleted_count` |
| | Task81 听读/口语/对齐 | 未实现 | 部分实现（动态兼容） | 代码已完整兼容 `task81_progress_events` & `task81_attempts` 并严格区分 `text_alignment` 与 `acoustic_assessment`；待 PR #298 重编号迁移合入后自动激活 |
| | 错题、测验与阶段性评估 | 未实现 | 已实现 | 接入 `task26_wrong_review_events`（剔除已被 `correction` 修正的历史错误）及活跃 `task15_quiz_sessions` |
| | 7/30/90 天与自定义时间窗 | 部分实现 | 已实现 | 支持 `days=1..366` 与 `from`/`to`（校验起止、跨度 ≤366 天、禁未来超前） |
| | 6 项技能拆分与证据区分 | 部分实现 | 已实现 | 固定 `vocabulary/grammar/reading/listening/speaking/writing`；无数据时 `accuracy: null`、`status: "no_data"`，绝不视为零分 |
| | 事件去重 & 只读不篡改 | 已实现且可用 | 已强化 | 跨表 `seenEventIds` 去重；纯 SELECT 读取，绝不改写历史或掌握度 |
| **个性化报告生成** | 结构化报告 8 项必选模块 | 部分实现 | 已实现 | `task82.report.v2`：活动概览、技能表现、错误模式、已掌握/薄弱、等级差距、来源与置信度、免费规则建议、历史对比 |
| | 免费统计与付费 AI 严格分离 | 已实现且可用 | 已强化 | `GET /overview`、报告查询/比较/导出、`POST /plans/preview` 零 AI 调用；生成前强制 `/quote` + `confirm: true` |
| | AI 输出结构与接地校验 | 部分实现 | 已强化 | 升级 4 字段 JSON schema + 防提示注入（全局正则脱敏）+ 防泄漏/URL/HTML + 零声学样本时拦截编造发音分数 |
| **补弱计划闭环** | 多源资源推荐与权限校验 | 部分实现 | 已实现 | 从 Task26/49/wrong_book/Task80/Task81 推荐实时有效资源，adopt 时二次重验防伪造注入 |
| | 预览/采纳/拒绝/修改/取消 | 部分实现 | 已实现 | 完整状态机与乐观锁（`expected_revision`），未确认绝不更改学习计划 |
| | 跨设备恢复、去重与前后对比 | 部分实现 | 已实现 | `operation_id` 幂等 + `plan_key` 活跃去重 + `GET /plans/:id/compare` |
| | 来源删除/撤权处理 | 未实现 | 已实现 | `task82_revoke_on_doc_delete` 触发器将未完成项置 `source_deleted` 并清空引用，保留已完成记录 |
| **统一计费与权限** | 复用 Task67/68/69/70 | 已实现且可用 | 已强化 | 严格复用 `membershipForBilling`、`resourceBilling`、`lockQuote`、`metered`、`recoverAi`，无第二套钱包 |
| | 报价、确认、缓存与隔离 | 部分实现 | 已实现 | 新增 `task82_quotes`、`task82_ai_cache`（按 `user_id` 强隔离，命中 0 费用）及 `recover` 入口 |
| **历史报告与数据管理** | 分页、详情、对比、删除 | 部分实现 | 已实现 | 新增 `/reports`、`/:id`、`/:id/compare`、`DELETE /:id`（级联清理，保留账本与已完成计划） |
| | JSON / CSV / Markdown 导出 | 部分实现 | 已实现 | 新增服务端导出，CSV 防公式注入（CWE-1236），MD 缩进防活动链接 |
| | 英语/日语隔离、保留期、源撤销 | 部分实现 | 已实现 | 默认 365 天保留期、`task82_report_sources` 实时撤销标记 |
| | Task30 / Task72 / Task73 / Task75 联动 | 部分实现 | 已实现 | 已补全 Task30 catalog/erasure 清单、Task72 保护期读/导出/删/取消放行、Task73 注销触发器；Task75 动态迁移清单自动兼容 `0092` |
| **供应商与安全异常** | 超时/坏 JSON/幻觉/注入/越权/并发 | 部分实现 | 已验证（模拟） | 详见隔离单测与 Miniflare 集成测试 |
| **真实外部供应商验收** | 真实 Workers AI / DeepSeek / Gemini / Azure | 依赖外部条件 | 未验证（外部条件） | 仅使用模拟供应商与隔离 D1，未开启生产收费，未触碰 GPT 赠额 / \$100 上限 / Azure 到期专项 |

## 3. 迁移与回滚说明

### 3.1 应用顺序
1. 保持既有 `0082_learning_diagnosis.sql`、`0085_task82_actions.sql` 与 `0090_task72_interval_sources.sql`。
2. 应用 `0092_task82_diagnosis_completion.sql`（若 PR #302/#303 的 `0091` 先合入，则自然按 `0090 -> 0091 -> 0092` 顺序执行；若 `0091` 暂未合入，本迁移仍无任何表依赖冲突）。
3. 全部新增表均为 `STRICT`，外键与触发器均已定义；不修改任何历史表结构或已有数据。

### 3.2 回滚方案
1. 立即关闭 `TASK82_DIAGNOSIS_ENABLED`（及 `TASK82_ACTIONS_ENABLED`），撤下所有新入口。
2. 检查是否存在 `status IN ('processing','review')` 的 `task82_reports` 记录；按 `operation_id` 对照 `task70_ai` 逐笔核对结清。
3. 保留 `0092` 新增表与全部账本证据，禁止在未核对在途交易前执行 `DROP TABLE` 或重派发。

## 4. 未验证与外部依赖清单

- **未验证（需后续联合环境 / Codex 前端）**：
  - 真实 Cloudflare Workers AI / DeepSeek / Gemini / GPT 模型调用、输出质量与真实账单。
  - 前端 UI、三语界面文案渲染、移动端窄屏布局与 Service Worker 清单更新（本轮严格未修改前端代码）。
  - 真实 Task72 存储超限保护期跨站联调（代码已调用 `protectedStorage` 并保留读/导出/删除/取消/恢复路径）。
- **外部依赖（暂不启动）**：
  - Task81 PR #298 合入及迁移编号调整（0090 冲突）。
  - GPT 赠额周期、双站 \$100 上限专项、Azure 到期专项（按 owner 指示继续暂缓）。
