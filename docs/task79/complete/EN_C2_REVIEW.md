# `en-complete-c2`（CEFR C2 完整英语精通课程）语义审校报告

> **包标识**：`en-complete-c2-v1`（`pack_key: en-complete-c2`，`version: 1.0.0`，`version_num: 1`）  
> **权限级别**：会员（英语 / 双语言 / 全功能权益）  
> **规模**：6 单元、24 课、98 道系统判分题（单选 50 / 填空 23 / 词义配对 22 / 多选 2 / 语序重组 1）  
> **紧凑 JSON 大小**：93,158 字节（远低于 Task49 的 512 KB 上限）  
> **Task49 规范化内容摘要**：`b4e633186313229fcb7382267274a3a6b6660a8d212649bce2911f8b5d7043a7`  
> **状态**：`PARTIAL`（结构、判分、6 档权限、到期/撤权/续权、升级回退与基线无干扰验证通过；真实音频与外部教师独立审校尚未执行）

---

## 一、逐维度语言学与教学语义审校

| 检查项 | 审校结果 | 核查明细与依据 |
| --- | --- | --- |
| 语用反转、曲言低调陈述、反讽与跨变体词 | PASS（自审） | `if anything`、`much less`、`not so much A as B`、`far from`、`no small feat` vs `less than candid`、`table a motion`（UK 提议 vs US 搁置）、`none the wiser`、`at once A and B` 全部核对无误 |
| 歧义消解、否定辖域、反事实与熟词生义 | PASS（自审） | `certified teachers and nurses` 挂载歧义、代词先行词歧义、`Not all`（部分否定）vs `No`、`only` 精准贴位、`But for / Had it not been for`、`even though` vs `even if`、`qualify/temper/currency/arrest` 准确 |
| 异文对读、证言等级、重叠对话与引文完整性 | PASS（自审） | `shall→should ideally` / `independent` 删除 / `material change` vs `cosmetic edit`；`hearsay` vs `contemporaneous`；`walk back / put on record`；`cherry-picking / verbatim / mischaracterize` 无歧义 |
| 中立调解、校注备忘录、外交保留与逻辑谬误 | PASS（自审） | `reframe / impartial / red tape`、`superseded (-sede)` 留痕溯源、`without prejudice to / reserve the right to / fall short of`、`absent = without`、`straw man / false dilemma / raises vs begs the question / tautology / parallelism / proportionate` 全部准确 |
| 英语判分器与 `audio_text` 禁令 | PASS（机检+自审） | 全 23 道 `fill_blank` 显式 `mode: 'word'`，全 1 道 `sentence_order` 显式 `separator: ' '`；递归检查零 `audio_text`；保留 `43a9729c` 对 `path-cefr-c2-v3` 标题校订 |

## 二、局限性与待补事项

1. **真实音频与发音评估**：`NOT_RUN`（Azure 语音到期专项暂缓；语调反讽与三人重叠对话脚本均为文本形式）。
2. **外部英语母语教师/专家独立审校**：`NOT_RUN`。
3. **生产导入与浏览器体验验收**：`NOT_RUN`（由 Codex Astra 统一负责）。

## 三、升级与回退方案

- 独立 `pack_key: en-complete-c2`，不改动任何既有 48 推荐包（含 `path-cefr-c2-v3` 标题校订）。
- 隔离 D1 已实测通过 6 档权限隔离（免费/工具/仅日语 403；英语/双语/全功能 200）、过期/撤权 403、续权恢复 200 及 `v1 -> v2 -> v1` 升级回退。
