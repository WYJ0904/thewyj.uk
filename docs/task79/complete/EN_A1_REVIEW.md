# `en-complete-a1`（CEFR A1 完整英语入门课程）语义审校报告

> **包标识**：`en-complete-a1-v1`（`pack_key: en-complete-a1`，`version: 1.0.0`，`version_num: 1`）  
> **权限级别**：免费（FREE）  
> **规模**：6 单元、24 课、98 道系统判分题（单选 51 / 词义配对 19 / 填空 18 / 语序重组 7 / 多选 3）  
> **紧凑 JSON 大小**：86,293 字节（远低于 Task49 的 512 KB 上限）  
> **Task49 规范化内容摘要**：`eaf6c9fd57e5f9b0de44cce56afa6784bb5f147a29b4309409c3951ee986e3d8`  
> **状态**：`PARTIAL`（结构、判分、升级回退与基线无干扰验证通过；真实音频与外部教师独立审校尚未执行）

---

## 一、逐维度语言学与教学语义审校

| 检查项 | 审校结果 | 核查明细与依据 |
| --- | --- | --- |
| 问候拼写、代词、`be` 与 `there be` | PASS（自审） | `J /dʒeɪ/` vs `G /dʒiː/`、肯定简答不可缩略（`Yes, I am.`）、`its` vs `it's`、`this/that/these/those`、`There is/are`（纠错误用 `have`）全部准确 |
| 冠词、复数词尾音变与报时 | PASS（自审） | 按实际音素选冠词（`an hour` / `a university` / `a uniform`）；复数词尾 `/s/ /z/ /ɪz/` 与不规则 `children/women(/ˈwɪmɪn/)`；`-teen` vs `-ty` 重音及 `past/to` 报时核对无误 |
| 一般现在时、`do/does`、频率与 `can` | PASS（自审） | 三单 `has/studies`、`doesn't + 原形`、频度副词“be 后实前”、`can + 原形`（无三单变形）、`at/on/in` 时间介词准确 |
| 购物、点餐、指路、标牌、听辨与表单 | PASS（自审） | `by card / in cash`、`receipt (/rɪˈsiːt/)`、`queue (/kjuː/)`、不可数 `bread/water`、`Out of order`、`a small black bag`（大小在颜色前）、社区通知与邀约邮件细节均无歧义 |
| 英语判分器与 `audio_text` 禁令 | PASS（机检+自审） | 全 18 道 `fill_blank` 显式 `mode: 'word'`，全 7 道 `sentence_order` 显式 `separator: ' '`；递归检查零 `audio_text`；全部原创内容 |

## 二、局限性与待补事项

1. **真实音频与发音评估**：`NOT_RUN`（Azure 语音到期专项暂缓；短元音最小对、复数词尾与车站听辨脚本均为文本形式）。
2. **外部英语教师独立审校**：`NOT_RUN`。
3. **官方认证说明**：不虚构 CEFR 官方认证、固定词汇量或考试分数保证。
4. **生产导入与浏览器体验验收**：`NOT_RUN`（由 Codex Astra 统一负责）。

## 三、升级与回退方案

- 独立 `pack_key: en-complete-a1`，不改动任何既有 48 推荐包。
- 隔离 D1 已实测通过 `en-complete-a1-v1 -> v2 -> v1` 升级与回退，进度与作答记录完整保留。
