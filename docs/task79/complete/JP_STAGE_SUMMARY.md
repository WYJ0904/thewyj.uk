# Task79-JP 第一阶段（完整日语课程）交付总结

> **状态**：`PARTIAL`（6 个等级独立课程包全部构建完成，离线机检、隔离 D1 6 档权限/到期/撤权/续权、升级与回退、基线无干扰及逐级自审全部通过；真实可播放音频与外部日语教师独立审校仍为 `NOT_RUN`）  
> **分支**：`antigravity/v70-course-growth`  
> **基线**：`9d46189e`（Aeris PR #285）合并 `7ebdd852`（含 `43a9729c` 最新 48 包标题校订与 `kana-scenes-starter-v1`）

---

## 一、6 级课程包交付清单与摘要

| 等级 | 包 ID | 权限 | 单元 | 课节 | 判分题 | 紧凑体积 | Task49 `content_sha256` | 审校报告 |
| --- | --- | --- | ---: | ---: | ---: | ---: | --- | --- |
| `starter` | `jp-complete-starter-v1` | 免费 | 6 | 18 | 74 | 64,657 B | `73a31db9630121d751d681c29d45e91fd4449b80578dc012450761d37d0701df` | `JP_STARTER_REVIEW.md` |
| `jlpt_n5` | `jp-complete-n5-v1` | 免费 | 6 | 24 | 98 | 84,103 B | `0d05af365e63a9fc16e60fbf26967fdc11e598ecef7f75cf7bc0f0b3188bb7b6` | `JP_N5_REVIEW.md` |
| `jlpt_n4` | `jp-complete-n4-v1` | 免费 | 6 | 24 | 98 | 86,398 B | `f8d705614f73d9f161226098bea623e2f2ba1a39e18bff381746eeef474403dc` | `JP_N4_REVIEW.md` |
| `jlpt_n3` | `jp-complete-n3-v1` | 付费 | 6 | 24 | 98 | 85,319 B | `f495c6507425b2f3b1d464f1c8c0b2670316f1216fcde14cbe106322b6c5467e` | `JP_N3_REVIEW.md` |
| `jlpt_n2` | `jp-complete-n2-v1` | 付费 | 6 | 24 | 98 | 84,864 B | `f59319a1d0d42729248f296afdb7e56c91336022bd768652837b03b97a557b28` | `JP_N2_REVIEW.md` |
| `jlpt_n1` | `jp-complete-n1-v1` | 付费 | 6 | 24 | 98 | 83,903 B | `2e7de67d639f594e9b1cab7b906c55e481300dfbd9df48486fae66a31814c14c` | `JP_N1_REVIEW.md` |
| **合计** | **6 个独立包** | **3 免费 + 3 付费** | **36** | **138** | **564** | **489,244 B** | — | — |

> 注：含 `answer_spec` 的编译产物仅保存在 gitignored 路径 `.wrangler/task79-complete/packs/`，**未**提交入 Git、**未**写入 Pages 静态目录。复现命令：`node scripts/task79/complete/build.mjs --level all`。

---

## 二、验证汇总（实测）

- **离线验证**：`node qa/task79/complete-verify.mjs --level all` → `PASS offline: 6 pack(s), 138 lessons, 564 exercises, 564 positive / 1577 negative checks`
  - 题型分布：`single_choice` 350、`vocab_match` 112、`fill_blank` 53、`sentence_order` 27、`multi_choice` 22
  - 零 `audio_text` 字段（递归断言通过）
  - 全部课节 `prerequisite_lesson_id` 为空（支持权限内自由选课）
- **隔离 D1 验证**：
  - 全 6 包通过：幂等导入、无答案泄漏、非顺序完课、6 档权限（免费/工具/日语/英语/双语/全功能）、过期/撤权 403、续权恢复 200
  - 升级与回退：`jp-complete-starter-v1 -> v2 -> v1` 实测保留全部历史进度与作答记录（N3/N2 单包验证阶段亦各自通过升级回退）
  - 基线无干扰：`path-starter` 进度与作答字节级不变
- **Workers 编译**：`npm run cf:check` → `Compiled Worker successfully`

---

## 三、升级与回退方案

1. **命名空间彻底隔离**：新包使用 `jp-complete-<level>` 与 `jpc-<lvl>-*` ID，不改动 `jp-starter-core`、48 包推荐清单（`43a9729c`）及 `kana-scenes-starter-v1`（`7ebdd852`）。
2. **版本化发布**：后续勘误或扩容必须递增 `version`、`version_num` 与包 `id`（`-v2`/`-v3`），禁止同版本异文覆盖。
3. **回退策略**：通过 Task49 管理端将问题版本切换回上一稳定归档版本或停用，不删除任何用户历史作答、错题或复习队列。

---

## 四、诚实局限性与待办清单（`PARTIAL` / `NOT_RUN`）

1. **真实音频与听力播放器**：`NOT_RUN`（Azure 语音到期专项暂缓；全部听力材料为原创纯文本脚本）。
2. **自动发音与口语评分**：`NOT_RUN`（口语与写作明确标注为综合能力，非 JLPT 官方考项）。
3. **外部母语教师独立审校**：`NOT_RUN`（目前为内部规则机检 + AI 独立语义自审，不等同专业教师审定）。
4. **UI/权限接线、真实浏览器体验与生产 D1 导入**：`NOT_RUN`（按职责边界由 Codex Astra 统一负责）。
5. **非官方词表说明**：不虚构 JLPT 官方词汇量/汉字数，不承诺考试分数或通过率。
