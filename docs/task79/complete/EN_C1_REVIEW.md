# `en-complete-c1`（CEFR C1 完整英语高级课程）语义审校报告

> **包标识**：`en-complete-c1-v1`（`pack_key: en-complete-c1`，`version: 1.0.0`，`version_num: 1`）  
> **权限级别**：会员（英语 / 双语言 / 全功能权益）  
> **规模**：6 单元、24 课、98 道系统判分题（单选 49 / 填空 24 / 词义配对 21 / 语序重组 2 / 多选 2）  
> **紧凑 JSON 大小**：93,953 字节（远低于 Task49 的 512 KB 上限）  
> **Task49 规范化内容摘要**：`0c693444e13ee8850d4d968e8a9f4f82bc20aa9dfd4bdfe62631727d933590b8`  
> **状态**：`PARTIAL`（结构、判分、6 档权限、到期/撤权/续权、升级回退与基线无干扰验证通过；真实音频与外部教师独立审校尚未执行）

---

## 一、逐维度语言学与教学语义审校

| 检查项 | 审校结果 | 核查明细与依据 |
| --- | --- | --- |
| 名词化、语域调控、重音移位与范围限定 | PASS（自审） | “有效回指名词化 vs 官僚腔”、“名前动后”移位（`ˈrecord/reˈcord`、`ˈcontract/conˈtract`、`ˈobject/obˈject`、`ˈpermit/perˈmit`、`ˈattribute/atˈtribute`）、`insofar as / to the extent that / caveat / contingent on` 全部准确 |
| 倒装强调、条件省略与独立主格 | PASS（自审） | `Not only` 仅前半句倒装、`Only when` 主句倒装、`No sooner ... than`、`Had it not been for`、`Should/Were/Had` 无 if 倒装、`with + O + p.p.` 与 `pending` 核对无误 |
| 隐含立场、公共卫生风险与法律合规条款 | PASS（自审） | `claim` + 引号质疑 vs `demonstrate`；相对风险（+20%）vs 绝对风险（5→6/万）；`shall`（强制）vs `may`（酌情）；`comply with / subject to / liable for` 严谨无歧义 |
| 跨文化磋商、政策摘要、易混词与精简保真 | PASS（自审） | `mandate / impasse / concession`、`imply/infer`、`disinterested/uninterested`、`complement/compliment`、`stem from/hinge on/belie/corroborate`、`false analogy`、删脂肪保骨头（保留 `only / up to / excluding`）全部准确 |
| 英语判分器与 `audio_text` 禁令 | PASS（机检+自审） | 全 24 道 `fill_blank` 显式 `mode: 'word'`，全 2 道 `sentence_order` 显式 `separator: ' '`；递归检查零 `audio_text` |

## 二、局限性与待补事项

1. **真实音频与发音评估**：`NOT_RUN`（Azure 语音到期专项暂缓；名动重音移位与非结构化管理讲座均为文本形式）。
2. **外部英语教师独立审校**：`NOT_RUN`。
3. **生产导入与浏览器体验验收**：`NOT_RUN`（由 Codex Astra 统一负责）。

## 三、升级与回退方案

- 独立 `pack_key: en-complete-c1`，不改动任何既有 48 推荐包。
- 隔离 D1 已实测通过 6 档权限隔离（免费/工具/仅日语 403；英语/双语/全功能 200）、过期/撤权 403、续权恢复 200 及 `v1 -> v2 -> v1` 升级回退。
