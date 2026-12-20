# `en-complete-b1`（CEFR B1 完整英语进阶课程）语义审校报告

> **包标识**：`en-complete-b1-v1`（`pack_key: en-complete-b1`，`version: 1.0.0`，`version_num: 1`）  
> **权限级别**：会员（英语 / 双语言 / 全功能权益）  
> **规模**：6 单元、24 课、98 道系统判分题（单选 52 / 词义配对 22 / 填空 19 / 语序重组 3 / 多选 2）  
> **紧凑 JSON 大小**：91,304 字节（远低于 Task49 的 512 KB 上限）  
> **Task49 规范化内容摘要**：`c390a44699504b15115281555dcb960ca2d9b327205860288f93ac2a0b183ecb`  
> **状态**：`PARTIAL`（结构、判分、6 档权限、到期/撤权/续权、升级回退与基线无干扰验证通过；真实音频与外部教师独立审校尚未执行）

---

## 一、逐维度语言学与教学语义审校

| 检查项 | 审校结果 | 核查明细与依据 |
| --- | --- | --- |
| 现在完成时 vs 一般过去时、`for/since`、`been/gone`、`used to` | PASS（自审） | `two hours ago / yesterday` 禁搭完成时；`been to`（去过已回）vs `gone to`（去了未回）；`used to + 原形` vs `be/get used to + V-ing` 与 `didn't use to` 全部核对无误 |
| 定语从句、第一/第二条件句与被动语态 | PASS（自审） | 非限定性逗号后禁用 `that`、`whose` 所属、`where` vs `which`；“主将从现”与 `unless` 不叠加否定；`If I were you, I would`；`happen` 无被动、完成时被动 `has been + p.p.` 准确 |
| 间接引语、动名词/不定式、故障排查与换班协商 | PASS（自审） | `tell sb` vs `say`、间接疑问陈述语序、时态回退；`suggest doing`（禁 `sb to do`）、`avoid + V-ing`、`remember to do` vs `doing`；`keep freezing`、`I was wondering if ... / in return` 均自然地道 |
| 逻辑衔接、事故报告、访谈听辨、时间线与语用 | PASS（自审） | `although + 句子` vs `despite + 名词（禁 of）`、`affect`（动）vs `effect`（名）、倒叙时间线重建（2:00→3:45→4:30）、`agree` 无 `be`、`-ed` vs `-ing`、可分短语代词放中间、`make progress`（不可数）无歧义 |
| 审校发现并修正问题 | FIXED | 修正 `enc-b1-u1-l1-q4` 词义配对中右侧文本重复（`一般过去时`/`现在完成时`各出现两次，已补全各自具体语境说明以保证唯一配对） |
| 英语判分器与 `audio_text` 禁令 | PASS（机检+自审） | 全 19 道 `fill_blank` 显式 `mode: 'word'`，全 3 道 `sentence_order` 显式 `separator: ' '`；递归检查零 `audio_text` |

## 二、局限性与待补事项

1. **真实音频与发音评估**：`NOT_RUN`（Azure 语音到期专项暂缓；词重音、辅元连读及社区访谈听辨脚本均为文本形式）。
2. **外部英语教师独立审校**：`NOT_RUN`。
3. **生产导入与浏览器体验验收**：`NOT_RUN`（由 Codex Astra 统一负责）。

## 三、升级与回退方案

- 独立 `pack_key: en-complete-b1`，不改动任何既有 48 推荐包。
- 隔离 D1 已实测通过 6 档权限隔离（免费/工具/仅日语 403；英语/双语/全功能 200）、过期/撤权 403、续权恢复 200 及 `v1 -> v2 -> v1` 升级回退。
