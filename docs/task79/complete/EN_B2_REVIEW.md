# `en-complete-b2`（CEFR B2 完整英语中高级课程）语义审校报告

> **包标识**：`en-complete-b2-v1`（`pack_key: en-complete-b2`，`version: 1.0.0`，`version_num: 1`）  
> **权限级别**：会员（英语 / 双语言 / 全功能权益）  
> **规模**：6 单元、24 课、98 道系统判分题（单选 49 / 填空 22 / 词义配对 22 / 语序重组 3 / 多选 2）  
> **紧凑 JSON 大小**：93,000 字节（远低于 Task49 的 512 KB 上限）  
> **Task49 规范化内容摘要**：`57a531e9faf3cf534bed61bb90f2ab487c6198fefea5503ce9f9586c2ca38f2a`  
> **状态**：`PARTIAL`（结构、判分、6 档权限、到期/撤权/续权、升级回退与基线无干扰验证通过；真实音频与外部教师独立审校尚未执行）

---

## 一、逐维度语言学与教学语义审校

| 检查项 | 审校结果 | 核查明细与依据 |
| --- | --- | --- |
| 第三/混合条件句与过去情态推测 | PASS（自审） | 禁 `if ... would have`；混合条件句跨时间（`had invested ... would be today`）；强否定推断固定 `can't have / couldn't have`（禁 `mustn't have`）；`should have` vs `needn't have` 区分清晰 |
| 分裂句、分词从句、让步对比与使役 | PASS（自审） | `It was not until ... that`、`What matters most is ...`、无悬垂分词（主语一致性）、`albeit` 仅接短语、`whereas`、`nevertheless`、`have/get + 物 + p.p.` 全部准确 |
| 图文互证、论证假设、语气副词与方案对比 | PASS（自审） | 小基数百分比陷阱（+100% 净增 10 单 vs +10% 净增 100 单）、`correlation ≠ causation`、`allegedly/ostensibly/undeniably`、`preliminary/suggest/may`、`provided that` 附条件推荐与热泵补贴评论无歧义 |
| 审校发现并修正问题 | FIXED | 修正 `enc-b2-u6-l4-q2` 第 1 项草稿残留文本（改为规范的 `"Nobody can have changed the settings that day."` 并重写清晰解析），且已重新运行构建与 D1 全量验证 |
| 英语判分器与 `audio_text` 禁令 | PASS（机检+自审） | 全 22 道 `fill_blank` 显式 `mode: 'word'`，全 3 道 `sentence_order` 显式 `separator: ' '`；递归检查零 `audio_text` |

## 二、局限性与待补事项

1. **真实音频与发音评估**：`NOT_RUN`（Azure 语音到期专项暂缓；意群对比重音与城市交通演讲均为文本形式）。
2. **外部英语教师独立审校**：`NOT_RUN`。
3. **生产导入与浏览器体验验收**：`NOT_RUN`（由 Codex Astra 统一负责）。

## 三、升级与回退方案

- 独立 `pack_key: en-complete-b2`，不改动任何既有 48 推荐包。
- 隔离 D1 已实测通过 6 档权限隔离（免费/工具/仅日语 403；英语/双语/全功能 200）、过期/撤权 403、续权恢复 200 及 `v1 -> v2 -> v1` 升级回退。
