# Task79-EN 第二阶段（完整英语课程）交付总结

> **状态**：`PARTIAL`（6 个 CEFR 等级独立课程包全部构建完成，离线机检、隔离 D1 6 档权限/到期/撤权/续权、升级与回退、基线无干扰及逐级自审全部通过；真实可播放音频与外部英语教师独立审校仍为 `NOT_RUN`）  
> **分支**：`antigravity/v70-course-growth`  
> **基线**：`9d46189e`（Aeris PR #285）合并 `7ebdd852`（含 `43a9729c` 最新 48 包标题校订，保留 `path-cefr-c2-v3` 3 处标题校订）

---

## 一、6 级课程包交付清单与摘要

| 等级 | 包 ID | 权限 | 单元 | 课节 | 判分题 | 紧凑体积 | Task49 `content_sha256` | 审校报告 |
| --- | --- | --- | ---: | ---: | ---: | ---: | --- | --- |
| `cefr_a1` | `en-complete-a1-v1` | 免费 | 6 | 24 | 98 | 86,293 B | `eaf6c9fd57e5f9b0de44cce56afa6784bb5f147a29b4309409c3951ee986e3d8` | `EN_A1_REVIEW.md` |
| `cefr_a2` | `en-complete-a2-v1` | 免费 | 6 | 24 | 98 | 88,672 B | `58bf1198df27ab0e2b62b5dc56771bb56cbe5cbdb1cefccd3f85aa15cb99f442` | `EN_A2_REVIEW.md` |
| `cefr_b1` | `en-complete-b1-v1` | 付费 | 6 | 24 | 98 | 91,304 B | `c390a44699504b15115281555dcb960ca2d9b327205860288f93ac2a0b183ecb` | `EN_B1_REVIEW.md` |
| `cefr_b2` | `en-complete-b2-v1` | 付费 | 6 | 24 | 98 | 93,000 B | `57a531e9faf3cf534bed61bb90f2ab487c6198fefea5503ce9f9586c2ca38f2a` | `EN_B2_REVIEW.md` |
| `cefr_c1` | `en-complete-c1-v1` | 付费 | 6 | 24 | 98 | 93,953 B | `0c693444e13ee8850d4d968e8a9f4f82bc20aa9dfd4bdfe62631727d933590b8` | `EN_C1_REVIEW.md` |
| `cefr_c2` | `en-complete-c2-v1` | 付费 | 6 | 24 | 98 | 93,158 B | `b4e633186313229fcb7382267274a3a6b6660a8d212649bce2911f8b5d7043a7` | `EN_C2_REVIEW.md` |
| **英语合计** | **6 个独立包** | **2 免费 + 4 付费** | **36** | **144** | **588** | **546,380 B** | — | — |
| **日英总计** | **12 个独立包** | **5 免费 + 7 付费** | **72** | **282** | **1,152** | **1,035,624 B** | — | — |

> 注：含 `answer_spec` 的编译产物仅保存在 gitignored 路径 `.wrangler/task79-complete/packs/`，**未**提交入 Git、**未**写入 Pages 静态目录。复现命令：`node scripts/task79/complete/build.mjs --level all`。

---

## 二、验证汇总（实测）

- **全量 12 包联合离线验证**（`task-390`）：`node qa/task79/complete-verify.mjs --level all` → `PASS offline: 12 pack(s), 282 lessons, 1152 exercises, 1177 positive / 2957 negative checks`
  - 英语 6 包题型分布：`single_choice` 301、`vocab_match` 127、`fill_blank` 126（全显式 `mode: 'word'`）、`sentence_order` 21（全显式 `separator: ' '`）、`multi_choice` 13
  - 日英 12 包合计题型：`single_choice` 651、`vocab_match` 239、`fill_blank` 179、`sentence_order` 48、`multi_choice` 35
  - 零 `audio_text` 字段（递归断言通过）
  - 全部课节 `prerequisite_lesson_id` 为空（支持权限内自由选课）
- **全量 12 包隔离 D1 验证**：
  - 全 12 包通过幂等导入、无答案泄漏、非顺序完课、6 档权限（免费/工具/仅日语/仅英语/双语/全功能）、过期/撤权 403、续权恢复 200
  - 升级与回退：各英语包在单包验证阶段均实测通过 `v1 -> v2 -> v1` 进度与作答完整保留；联合跑亦通过 `jp-complete-starter-v1 -> v2 -> v1`
  - 基线无干扰：`path-starter` 进度与作答字节级不变
- **Workers 编译**：`npm run cf:check` → `Compiled Worker successfully`

---

## 三、升级与回退方案

1. **命名空间彻底隔离**：新包使用 `en-complete-<lvl>` 与 `enc-<lvl>-*` ID，`sort_order` `31–36`，不改动任何既有 48 个推荐包（含 `path-cefr-c2-v3` `43a9729c` 标题校订）及 6 个日语完整包。
2. **版本化发布**：后续勘误、英美拼写体例统一或扩容必须递增 `version`、`version_num` 与包 `id`（`-v2`/`-v3`），禁止同版本异文覆盖。
3. **回退策略**：通过 Task49 管理端切换回上一稳定归档版本或停用，不删除任何用户历史作答、错题或复习队列。

---

## 四、诚实局限性与待办清单（`PARTIAL` / `NOT_RUN`）

1. **真实音频与听力播放器**：`NOT_RUN`（Azure 语音到期专项暂缓；全部发音规则以 IPA+重音呈现，听力均为原创纯文本脚本）。
2. **自动发音与口语评分**：`NOT_RUN`。
3. **外部英语母语教师/专家独立审校**：`NOT_RUN`（目前为内部规则机检 + AI 独立语义自审，不等同专业教师审定）。
4. **UI/权限接线、真实浏览器体验与生产 D1 导入**：`NOT_RUN`（按职责边界由 Codex Astra 统一负责）。
5. **非官方声明**：不虚构官方 CEFR/IELTS/TOEFL 认证、固定词汇量或任何考试分数保证。
6. **英美体例备注**：部分低阶课文混用通用英音 IPA 与常见美式拼写（如 `traveled`），教学语义无歧义，可在 v2 统一体例。
