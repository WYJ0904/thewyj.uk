# Finance AI 恢复验收报告（Task32 / P06 遗留恢复）

- **验证日期**：2026-12-03
- **分支 / 基线**：`hydrogen/task32-membership-cost-control`（基于 `main` `4f76790ec83e1c03d64a4c0235890b84800e9d15`）
- **提示词版本**：`finance-assistance-8`（`roles-2` 协议）
- **主选模型**：`@cf/mistralai/mistral-small-3.1-24b-instruct`
- **对照模型**：`@cf/meta/llama-3.3-70b-instruct-fp8-fast`

## 1. 历史暂停原因与根因定位

1. **历史代码缺陷**：
   - `functions/_lib/finance-ai.mjs` 在 `merchant_tokens` 为空时仍向 Workers AI 发送 `merchant_normalized: { type: ['string', 'null'], enum: [null] }`，部分模型输出空字符串 `""` 触发 Schema/规则拒绝。
   - 原系统提示词未约束“所有候选必须精确出现一次”及“显式非净额词（原价/余额/手续费/服务费/优惠/减免/折扣）在任何方向下都不能标为 `unknown`”，导致退款场景 `m1: ['原价']` 或多角色场景校验失败（`finance_ai_rule_conflict`）。
   - `main` 分支缺少 `validateFinanceAiOutput` 与 `js/finance/ai-assistance.js` 对“未选中候选不得赋予无依据净额角色”的双向防线，且 V6.3 `js/finance/candidates.js` 尚未接入 `ai-assistance.js` 控制面板。
   - 历史未在生产/预览环境中配置 `FINANCE_AI_ENABLED`、`FINANCE_AI_KILL_SWITCH` 与 `FINANCE_AI_MODEL`。

2. **修复措施**：
   - 当 `merchant_tokens` 为空时动态收缩 `merchant_normalized` 为 `{ type: 'null', enum: [null] }`。
   - 重构 `roles-2` 提示词为 6 条确定性角色分类与歧义拒答规则，并将 `FINANCE_AI_PROMPT_VERSION` 升级至 `finance-assistance-8`。
   - 在服务端 `validateFinanceAiOutput` 与前端 `financeAiAdvice` 同步强化对未选中候选净额角色的证据校验。
   - 接入 `task32_usage_daily` 真实 Token/Neurons 成本计量、可选预算策略与 Task31 `finance_ai` 遥测。
   - 在 `js/finance/candidates.js` 为缺少金额的待核实通知卡片接入人工触发的 AI 建议区，严格保持 `requires_manual_confirmation: true`（仅填表不自动提交写账）。

## 2. 真实模型在线验收测试结果（Cloudflare Workers AI 实测）

使用 13 个覆盖多币种（CNY/USD/EUR/HKD/GBP/JPY）、多角色（实付/到账/退款/原价/折扣/手续费/余额/通用未知词）、歧义冲突与空商户的脱敏合成场景，在 Cloudflare 账号 `97c274a981e8dd6703aa6388e11c4614` 上直接调用真实模型并通过仓库生产校验器 `normalizeFinanceAiRoles` + `validateFinanceAiOutput` + `financeAiAdvice` 验证：

| 指标 | `@cf/mistralai/mistral-small-3.1-24b-instruct`（主选） | `@cf/meta/llama-3.3-70b-instruct-fp8-fast`（对照） |
| --- | --- | --- |
| 全部 13 场景通过率 | **13 / 13 (100%)** | **13 / 13 (100%)** |
| Eligible 核心场景通过率 | **9 / 9 (100%)** | **9 / 9 (100%)** |
| 校验器/前端拒绝数 | **0** | **0** |
| 平均响应延迟 | **2,664 ms** | **2,637 ms** |
| 13 次合计 Input Tokens | 6,673 | 6,268 |
| 13 次合计 Output Tokens | 1,731 | 997 |
| 13 次合计实测 Neurons | **300.10**（约 23.08/次，占每日免费 10,000 Neurons 的 3.0%） | **371.34**（约 28.56/次） |
| 13 次毛估算费用（按公布单价） | **$0.003303**（在每日免费 Neurons 额度内实际计费 $0） | **$0.004083** |

注：早期 5 模型横向对比中，`@cf/google/gemma-4-26b-a4b-it`（6/6 长度截断循环）、`@cf/zai-org/glm-4.7-flash`（6/6 HTTP 400 AiError）和 `@cf/meta/llama-4-scout-17b-16e-instruct`（3/6 置信度 0 冲突拒答）已明确淘汰。

## 3. 安全与合规约束确认

- 所有 AI 建议必须经用户明确授权（`consent`）、且仅填入人工核对表单，**绝不自动确认入账、不自动篡改权威账本金额或币种**。
- 保留既有的日（20）/ 月（100）/ 单用户日（10）调用配额、`FINANCE_AI_KILL_SWITCH` 开关与会员权益校验（`finance_access`）。
- 启用后 `/api/status` 与 `/api/observability/public` 的 `finance_ai` 组件将由 `paused` 转为如实反映运行状态的 `operational`。
