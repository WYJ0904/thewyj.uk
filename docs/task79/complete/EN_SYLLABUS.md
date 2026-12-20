# Task79-EN 完整英语课程审计与总大纲（版本化）

> **版本**：`1.0.0`（2026-12-20 北京时间）  
> **分支**：`antigravity/v70-course-growth`（基线 `9d46189e` + 合并 `7ebdd852` / 含 `43a9729c` 最新 48 包标题校订）  
> **状态说明**：本大纲保留既有 24 个英语推荐基线包，并规划 6 个独立版本的完整英语课程包（`en-complete-a1`、`en-complete-a2`、`en-complete-b1`、`en-complete-b2`、`en-complete-c1`、`en-complete-c2`）。在真实可播放音频（Azure TTS 暂缓）与外部英语教师独立审校完成前，相应等级最高状态保持为 `PARTIAL`，不得冒充“全部终验完成”。

---

## 一、既有英语课程精确审计（程序实测）

以下数据通过 `scripts/task79/title-errata.mjs`（`editions()`，对应 `docs/task79/recommended.json` `43a9729c`）实测统计得出，无估算：

| 等级 | 权限 | 既有包（版本, 课节/题数） | 包数 | 单元数 | 课节数 | 判分题数 | 主要缺口 |
| --- | --- | --- | ---: | ---: | ---: | ---: | --- |
| `cefr_a1` | 免费 | `path-cefr-a1-v2`(1.0.1,6/18)、`stage-cefr-a1-v1`(1.0.0,2/8)、`studio-cefr-a1-v1`(1.0.0,1/4)、`bridge-cefr-a1-v1`(1.0.0,2/6) | 4 | 5 | 11 | 36 | 缺系统代词/冠词/复数词尾音变/日常作息/购物问路/失物表/慢速听辨文本与阶段总测 |
| `cefr_a2` | 免费 | `path-cefr-a2-v1`(1.0.0,6/18)、`stage-cefr-a2-v1`(1.0.0,2/8)、`studio-cefr-a2-v1`(1.0.0,1/4)、`bridge-cefr-a2-v2`(1.0.1,2/6) | 4 | 5 | 11 | 36 | 缺规则过去式 `/t/ /d/ /ɪd/` 与不规则变化、过去进行时、比较级/最高级、数量词、将来表达对比、弱读缩略、收据/退换邮件与服务协商 |
| `cefr_b1` | 英语/双语/全功能 | `path-cefr-b1-v2`(1.0.1,6/18)、`stage-cefr-b1-v1`(1.0.0,2/8)、`studio-cefr-b1-v1`(1.0.0,1/4)、`transfer-cefr-b1-v1`(1.0.0,2/6) | 4 | 5 | 11 | 36 | 缺现在完成时 vs 一般过去时、限定/非限定定语从句、第一/第二条件句、被动语态、间接引语、词重音与连读、事故报告与换班协商 |
| `cefr_b2` | 英语/双语/全功能 | `path-cefr-b2-v1`(1.0.0,6/18)、`stage-cefr-b2-v1`(1.0.0,2/8)、`studio-cefr-b2-v1`(1.0.0,1/4)、`transfer-cefr-b2-v1`(1.0.0,2/6) | 4 | 5 | 11 | 36 | 缺第三/混合条件句、情态推测过去、分裂句强调、分词结构、让步转折、意群对比重音、图文互证与方案比较写作 |
| `cefr_c1` | 英语/双语/全功能 | `path-cefr-c1-v1`(1.0.0,6/18)、`read-cefr-c1-v1`(1.0.0,3/12)、`studio-cefr-c1-v1`(1.0.0,1/4)、`transfer-cefr-c1-v1`(1.0.0,2/6) | 4 | 5 | 12 | 40 | 缺名词化精简、谨慎限定/scope hedging、倒装强调、名动重音移位、隐含立场解码、跨文化磋商与政策摘要 |
| `cefr_c2` | 英语/双语/全功能 | `path-cefr-c2-v3`(1.0.2,6/18)、`read-cefr-c2-v1`(1.0.0,3/12)、`studio-cefr-c2-v1`(1.0.0,1/4)、`transfer-cefr-c2-v1`(1.0.0,2/6) | 4 | 5 | 12 | 40 | 缺反事实倒装、语用反转（`if anything`/反讽/低调陈述）、多重歧义消解、异文对读、重叠对话听辨稿与多源校注写作 |
| **既有英语总计** | — | — | **24** | **30** | **68** | **224** | **保留 `43a9729c` 对 `path-cefr-c2-v3`（`l1`/`l3`/`l5`）的 3 处标题校订** |

---

## 二、CEFR 参考框架与声明边界

- **参考框架**：
  - 欧洲委员会（Council of Europe）：[CEFR Global Scale (Table 1 - 3.3)](https://www.coe.int/en/web/common-european-framework-reference-languages/table-1-cefr-3.3-common-reference-levels-global-scale)
  - 词义、音标（IPA）、主重音（`ˈ`）与常见搭配参考 Cambridge Dictionary / Oxford Learner's Dictionaries 公开通用规范（课程例句、语篇、对话与练习均为原创编写）。
- **明确边界声明**：
  - **不虚构**官方 CEFR / IELTS / TOEFL / 剑桥认证资格。
  - **不虚构**固定官方词汇量标准（CEFR 是能力描述框架而非固定词表）。
  - **不承诺**任何考试分数、通过率或教学效果保证。
  - **零**商业教材复制、**零**历年官方真题抄录、**零**未经授权音频。
  - **零 `audio_text` 字段**：Azure 语音到期专项暂缓；全部发音规则以 IPA + 重音文字说明呈现，听力训练以原创纯文本听辨脚本 + 同伴朗读策略呈现（真实音频 `NOT_RUN`）。
  - **高级课程原则**：B2/C1/C2 必须真正考查语篇连贯、语域得体、谨慎限定（hedging）、逻辑论证、证据边界、隐含立场、反讽与歧义消解，而非简单堆砌生僻词或拉长句子。

---

## 三、版本化课程规划（6 等级独立包）

| 等级 | `pack_key` | 版本 | 权限 | 单元 | 课节 | 题数目标 | 当前状态 |
| --- | --- | --- | --- | ---: | ---: | ---: | --- |
| `cefr_a1` | `en-complete-a1` | `1.0.0` | 免费 | 6 | 24 | 98 | `PARTIAL`（已交付+机检/D1/回退/自审通过；真实音频与外审待补） |
| `cefr_a2` | `en-complete-a2` | `1.0.0` | 免费 | 6 | 24 | 98 | `PARTIAL`（已交付+机检/D1/回退/自审通过；真实音频与外审待补） |
| `cefr_b1` | `en-complete-b1` | `1.0.0` | 英语/双语/全功能 | 6 | 24 | 98 | `PARTIAL`（已交付+机检/6档ACL/回退/自审通过；真实音频与外审待补） |
| `cefr_b2` | `en-complete-b2` | `1.0.0` | 英语/双语/全功能 | 6 | 24 | 98 | `PARTIAL`（已交付+机检/6档ACL/回退/自审通过；真实音频与外审待补） |
| `cefr_c1` | `en-complete-c1` | `1.0.0` | 英语/双语/全功能 | 6 | 24 | 98 | `PARTIAL`（已交付+机检/6档ACL/回退/自审通过；真实音频与外审待补） |
| `cefr_c2` | `en-complete-c2` | `1.0.0` | 英语/双语/全功能 | 6 | 24 | 98 | `PARTIAL`（已交付+机检/6档ACL/回退/自审通过；真实音频与外审待补） |

### 工程兼容性与升级/回退规范

1. **ID 命名空间隔离**：
   - `pack_key`: `en-complete-<lvl>`（`a1`..`c2`）；单包严格 `< 512 KB`。
   - `course.id`: `enc-<lvl>-core`；`unit.id`: `enc-<lvl>-u<n>`；`lesson.id`: `enc-<lvl>-u<n>-l<m>`；`exercise.id`: `enc-<lvl>-u<n>-l<m>-q<k>`；`knowledge_id`: `english:enc:<lvl>:<topic>`。
   - `sort_order` 使用 `taxonomy.order + 20`（`31`–`36`），与全部 48 个基线包及 6 个日语新包零 ID 冲突。
2. **英语判分器约定**：
   - 所有 `fill_blank` 题显式设置 `mode: 'word'`，确保走 `normalizeWord(val, 'english')`。
   - 所有 `sentence_order` 题显式设置 `separator: ' '`，确保英文词块按空格拼接。
3. **自由学习**：所有课节 `prerequisite_lesson_id` 留空。
4. **答案隔离**：含 `answer_spec` 的编译 JSON 仅输出至 `.wrangler/task79-complete/packs/`（已 `.gitignore`），绝不放入 Pages 静态目录或提交进 Git。
5. **版本升级与回退**：后续修订必须递增 `version`、`version_num` 与包 `id`（`-v2`/`-v3`）；禁止同版本异文覆盖；问题包可通过 Task49 归档版本回退或停用，不删除任何学习记录。
