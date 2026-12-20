# `en-complete-a2`（CEFR A2 完整英语基础进阶课程）语义审校报告

> **包标识**：`en-complete-a2-v1`（`pack_key: en-complete-a2`，`version: 1.0.0`，`version_num: 1`）  
> **权限级别**：免费（FREE）  
> **规模**：6 单元、24 课、98 道系统判分题（单选 50 / 词义配对 21 / 填空 20 / 语序重组 5 / 多选 2）  
> **紧凑 JSON 大小**：88,672 字节（远低于 Task49 的 512 KB 上限）  
> **Task49 规范化内容摘要**：`58bf1198df27ab0e2b62b5dc56771bb56cbe5cbdb1cefccd3f85aa15cb99f442`  
> **状态**：`PARTIAL`（结构、判分、升级回退与基线无干扰验证通过；真实音频与外部教师独立审校尚未执行）

---

## 一、逐维度语言学与教学语义审校

| 检查项 | 审校结果 | 核查明细与依据 |
| --- | --- | --- |
| 一般过去时、`-ed` 音变、过去进行时与弱读 | PASS（自审） | `worked(/t/) / played(/d/) / wanted(/ɪd/)`、`stopped` 双写、`didn't + 原形`、不规则 `bought/caught/left/took`、`while + 进行 / when + 打断` 及弱读 `was /wəz/` / `of /əv/` 准确 |
| 比较级/最高级、数量词、将来表达与情态规则 | PASS（自审） | 禁止 `more cheaper`、`bad→worse→the worst`、不可数 `luggage/advice/information/traffic`、`a few` vs `a little`、`going to` vs `will`、`won't(/wəʊnt/)` 及 `mustn't（严禁）` vs `don't have to（不必）` 全部核对无误 |
| 旅行、住宿、餐饮、就医、售后与短语动词 | PASS（自审） | `miss` vs `lose`、`quiet` vs `quite`、`allergic to`、`twice a day`（2×2=4 片）、`refund/exchange/within 30 days`、`look forward to hearing`、`on foot / get off / turn off` 无歧义 |
| 电话留言、行程确认、礼貌语用与连接词 | PASS（自审） | `call back / instead`、`non-refundable` 取消政策、`I'm afraid ... / Actually, ...`、`because/so` 与 `although/but` 禁叠用原则准确 |
| 英语判分器与 `audio_text` 禁令 | PASS（机检+自审） | 全 20 道 `fill_blank` 显式 `mode: 'word'`，全 5 道 `sentence_order` 显式 `separator: ' '`；递归检查零 `audio_text` |

## 二、局限性与待补事项

1. **真实音频与发音评估**：`NOT_RUN`（Azure 语音到期专项暂缓）。
2. **外部英语教师独立审校**：`NOT_RUN`。
3. **英美拼写提示**：部分课程混用常见通用英音 IPA 与美式常用拼写（如 `traveled`），均在语义与教学上自然可接受；后续如有统一英式/美式体例要求可在 v2 版本规范。
4. **生产导入与浏览器体验验收**：`NOT_RUN`（由 Codex Astra 统一负责）。

## 三、升级与回退方案

- 独立 `pack_key: en-complete-a2`，不改动任何既有 48 推荐包。
- 隔离 D1 已实测通过 `en-complete-a2-v1 -> v2 -> v1` 升级与回退，进度与作答记录完整保留。
