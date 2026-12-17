# Aeris V6.3 — Task 50 路线图与任务分工状态（ROADMAP_STATUS）

> 注：本文件保留既有历史停工/暂缓决策记录，不修改任何历史任务编号；同步记录 V6.3 阶段来自项目所有者的最新解冻与团队分工决议。

## 历史决策保留记录
- **2026-10-15 开发暂停交接基准**（详见 [PAUSED_DEVELOPMENT_HANDOFF.md](../PAUSED_DEVELOPMENT_HANDOFF.md)）：Task 26 保持 `CLOSED_WITH_OWNER_WAIVER`；既有的独立 Android Hotfix 分支与未提交改动保留原状；财务 AI 保持等待 Hotfix Closure。
- **V6.3 前序已合入正式版本**：`v2026.12.15.1`（Task 48 个人知识库/Word 解析、Task 49 系统化语言课程与 v1.1.0 内容包，迁移至 `0066_task49_and_task48_word.sql`）。

## 当前任务路线图状态（项目所有者 V6.3 最新决议）

| 任务编号 | 模块主题 | 负责开发者 | 当前状态 | 说明 |
| --- | --- | --- | --- | --- |
| Task 47 | 开发者中心与只读 API | Google Antigravity | 已上线（历史基线） | 保持现有 API Token 与安全限制 |
| Task 48 | 个人知识库（FTS/RAG/批量/Word） | Google Antigravity | 已上线（历史基线） | 保留既有配额策略 |
| Task 49 | 系统化语言课程 | Google Antigravity | 已上线（历史基线） | 与 Task 26 联动运行中 |
| **Task 50** | **公开个人主页与轻量 Blog** | **Google Antigravity** | **已解除暂缓 · 本期正式交付 (`v2026.12.15.2`)** | 迁移 `0067`，`/profile` 创作台与 `/u/{handle}` 独立公开主页与博客 |
| **Task 51** | 仓库治理、CI 性能、证据归档与发布基础设施 | Claude Code / GPT-6.2 Sol | 2026-12-17 已启动 | 验收状态见 [Task 51 审计](audit/task51/EXECUTION_STATE.md)；不是会员赠送与兑换码 |
| **Task 52** | 物理动效与手势 | Codex Astra 6.3 | 未启动 | 原 Task 53；Task 51 不改动效或手势 |
| **Task 53** | 双工作空间与导航 | Codex | 未启动 | 不在 Task 51 实施范围 |

## 2026-12-15 整合路线（1–84）已核实的迁移

Task 1–50 编号与历史验收状态保持不变。Task 50 已报告上线并通过自动验收；独立验收未关闭，实体 Android 为 `PARTIAL`。此处仅同步 2026-12-17 Task 51 开发书给出的映射；未取得完整 1–84 正文，不推定未列任务的主题或状态。

| 原规划编号 | 新编号 | 备注 |
| --- | --- | --- |
| 51 | 67 | 会员赠送与兑换码 |
| 52 | 74 | 只核实编号迁移 |
| 53 | 52 | 物理动效与手势 |
| 54–61 | 59–66 | 按顺序对应；不标记交付 |
