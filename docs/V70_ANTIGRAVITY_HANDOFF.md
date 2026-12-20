# Aeris V7.0 Antigravity 独立开发交接报告

> **致**：Codex Astra（总协调与唯一正式发布负责人）  
> **仓库 / 分支**：`WYJ0904/thewyj.uk` — `antigravity/v70-course-growth`  
> **基线祖先**：`9d46189e`（`origin/codex/v70-joint-review` / Aeris PR #285），合并 `7ebdd852`（含 `43a9729c` 最新 48 包标题校订与 `kana-scenes-starter-v1`）  
> **执行方式**：单一 Antigravity 会话严格按序执行（Task79-JP → Task79-EN → Task77 → Task78），无并发开发线程  
> **发布声明**：未合并 `main`、未执行生产迁移、未启用真实扣费、未独立发布生产、未修改任何 UI/CSS/Android/已应用迁移（`0001`–`0085`）

---

## 一、分阶段完成总览

| 阶段 | 状态 | 关键提交 | 核心交付 |
| --- | --- | --- | --- |
| Task79-JP（完整日语课程） | `PARTIAL`（内容与隔离 D1 全通；无真实音频/外部教师审校） | `e389ee6a`..`fa5ea658` | 6 个独立包（Starter/N5/N4 免费 + N3/N2/N1 付费），36 单元 / 138 课节 / 564 判分题 / 489,244 B |
| Task79-EN（完整英语课程） | `PARTIAL`（内容与隔离 D1 全通；无真实音频/外部教师审校） | `2441d536`..`b21f6626` | 6 个独立包（A1/A2 免费 + B1/B2/C1/C2 付费），36 单元 / 144 课节 / 588 判分题 / 546,380 B |
| Task77（邀请奖励跨仓闭环） | `CROSS_REPO_LOCAL_PASS`（Aeris 接收端与 `#290` 对齐且修复 `#288` 循环依赖；DS 独立分支补齐查询/重放与真实双 D1 E2E；生产启用待 Astra 核定） | `b1d2f7b5`, `e53f2d1b` + 本轮提交 | Aeris `0086` 与 DS `0097` 均保留（零新增迁移）；详见 [`docs/task77/BACKEND_COMPLETION.md`](task77/BACKEND_COMPLETION.md) |
| Task78（公开学习内容治理后端） | `DONE`（后端合同与隔离 D1 全通；UI 接线归 Astra） | `ee73bb45` | 11/11 后端需求 PASS，零新增迁移，独立复制归因/媒体剥离/Task72 保护/举报去重/重开审计 |

---

## 二、Stage 1 — Task79-JP 完整日语课程

详见 [`docs/task79/complete/JP_STAGE_SUMMARY.md`](task79/complete/JP_STAGE_SUMMARY.md)、[`JP_SYLLABUS.md`](task79/complete/JP_SYLLABUS.md) 与 [`JP_COVERAGE_MATRIX.tsv`](task79/complete/JP_COVERAGE_MATRIX.tsv)。

| 等级 | 包 ID | 权限 | 单元 | 课节 | 判分题 | 体积 | Task49 `content_sha256` |
| --- | --- | --- | ---: | ---: | ---: | ---: | --- |
| `starter` | `jp-complete-starter-v1` | 免费 | 6 | 18 | 74 | 64,657 B | `73a31db9630121d751d681c29d45e91fd4449b80578dc012450761d37d0701df` |
| `jlpt_n5` | `jp-complete-n5-v1` | 免费 | 6 | 24 | 98 | 84,103 B | `0d05af365e63a9fc16e60fbf26967fdc11e598ecef7f75cf7bc0f0b3188bb7b6` |
| `jlpt_n4` | `jp-complete-n4-v1` | 免费 | 6 | 24 | 98 | 86,398 B | `f8d705614f73d9f161226098bea623e2f2ba1a39e18bff381746eeef474403dc` |
| `jlpt_n3` | `jp-complete-n3-v1` | 付费 | 6 | 24 | 98 | 85,319 B | `f495c6507425b2f3b1d464f1c8c0b2670316f1216fcde14cbe106322b6c5467e` |
| `jlpt_n2` | `jp-complete-n2-v1` | 付费 | 6 | 24 | 98 | 84,864 B | `f59319a1d0d42729248f296afdb7e56c91336022bd768652837b03b97a557b28` |
| `jlpt_n1` | `jp-complete-n1-v1` | 付费 | 6 | 24 | 98 | 83,903 B | `2e7de67d639f594e9b1cab7b906c55e481300dfbd9df48486fae66a31814c14c` |
| **合计** | **6 个独立包** | **3 免费 + 3 付费** | **36** | **138** | **564** | **489,244 B** | — |

- 题型分布：`single_choice` 350、`vocab_match` 112、`fill_blank` 53、`sentence_order` 27、`multi_choice` 22。
- 命名空间完全隔离（`jp-complete-<level>` / `jpc-<lvl>-*`），保留 `jp-starter-core`、48 包推荐清单及 `kana-scenes-starter-v1`。
- 明确区分 JLPT 官方考查范围与口语/写作等综合语言能力；不虚构官方词表数量或分数保证。

---

## 三、Stage 2 — Task79-EN 完整英语课程

详见 [`docs/task79/complete/EN_STAGE_SUMMARY.md`](task79/complete/EN_STAGE_SUMMARY.md)、[`EN_SYLLABUS.md`](task79/complete/EN_SYLLABUS.md) 与 [`EN_COVERAGE_MATRIX.tsv`](task79/complete/EN_COVERAGE_MATRIX.tsv)。

| 等级 | 包 ID | 权限 | 单元 | 课节 | 判分题 | 体积 | Task49 `content_sha256` |
| --- | --- | --- | ---: | ---: | ---: | ---: | --- |
| `cefr_a1` | `en-complete-a1-v1` | 免费 | 6 | 24 | 98 | 86,293 B | `eaf6c9fd57e5f9b0de44cce56afa6784bb5f147a29b4309409c3951ee986e3d8` |
| `cefr_a2` | `en-complete-a2-v1` | 免费 | 6 | 24 | 98 | 88,672 B | `58bf1198df27ab0e2b62b5dc56771bb56cbe5cbdb1cefccd3f85aa15cb99f442` |
| `cefr_b1` | `en-complete-b1-v1` | 付费 | 6 | 24 | 98 | 91,304 B | `c390a44699504b15115281555dcb960ca2d9b327205860288f93ac2a0b183ecb` |
| `cefr_b2` | `en-complete-b2-v1` | 付费 | 6 | 24 | 98 | 93,000 B | `57a531e9faf3cf534bed61bb90f2ab487c6198fefea5503ce9f9586c2ca38f2a` |
| `cefr_c1` | `en-complete-c1-v1` | 付费 | 6 | 24 | 98 | 93,953 B | `0c693444e13ee8850d4d968e8a9f4f82bc20aa9dfd4bdfe62631727d933590b8` |
| `cefr_c2` | `en-complete-c2-v1` | 付费 | 6 | 24 | 98 | 93,158 B | `b4e633186313229fcb7382267274a3a6b6660a8d212649bce2911f8b5d7043a7` |
| **英语合计** | **6 个独立包** | **2 免费 + 4 付费** | **36** | **144** | **588** | **546,380 B** | — |
| **日英总计** | **12 个独立包** | **5 免费 + 7 付费** | **72** | **282** | **1,152** | **1,035,624 B** | — |

- 题型分布（英语）：`single_choice` 301、`vocab_match` 127、`fill_blank` 126（全显式 `mode: 'word'`）、`sentence_order` 21（全显式 `separator: ' '`）、`multi_choice` 13。
- 联合验证（`node qa/task79/complete-verify.mjs --level all`）：`PASS offline: 12 pack(s), 282 lessons, 1152 exercises, 1177 positive / 2957 negative checks`（`single_choice:651, multi_choice:35, fill_blank:179, vocab_match:239, sentence_order:48`）；零 `audio_text`；全部 12 包通过隔离 D1 6 档权限、到期/撤权/续权、幂等导入、无答案泄漏、非顺序完课、`v1 -> v2 -> v1` 升级回退及 `path-starter` 无干扰检查。
- 保留 `43a9729c` 对 `path-cefr-c2-v3` 的 3 处标题校订。
- **答案包隔离**：编译产物仅保存在 gitignored 路径 `.wrangler/task79-complete/packs/`，`git ls-files .wrangler` 确认为空。复现命令：`node scripts/task79/complete/build.mjs --level all`。

---

## 四、Stage 3A — Task77 邀请奖励后端补全

详见 [`docs/task77/BACKEND_COMPLETION.md`](task77/BACKEND_COMPLETION.md)。

- 新增纯增量迁移 `cloudflare/migrations/0086_task77_invite_events.sql`（无触发器；`e53f2d1b` 已移除首行 `--` 注释以兼容 `qa/task40/browser-local.mjs` 单行 `db.exec()` 执行器），新增 `task77_signed_events` 与 `task77_audit_events`。
- 10 项需求全部在 Aeris 隔离 D1 覆盖并通过：可信首购、HMAC-SHA256 + `reserveNonce` 跨站接收端点 `POST /api/internal/ds-invites/v1`、双方各 3 天全功能奖励、月度 3 次/9 天上限、并发/丢回执/重放防护、全额退款精准撤销未用时段（已用不追缴、部分退款转人工复核、未确认忽略）、永久会员与专项会员兼容、容量/AI 权益联动 Task72 30 天保护期、退款重购防刷与无指纹 `abuse_review_flagged` 告警、挂载于 Task74 `readOperations().aeris.invites` 的去标识化审计。
- 实测修复了 `SELECT` 占位符绑定错误、`abuse_review_flagged` 审计 ID 去标识化（移除 `row.inviter`）、`readOperations` 今日告警实时可见性（`stopIso: null`）。
- 回归测试：`qa/task77-invites.mjs`、`qa/task77-backend-complete.test.mjs`、`qa/task74-retention.test.mjs` 全部 PASS。

---

## 五、Stage 3B — Task78 公开学习内容治理后端补全

详见 [`docs/task78/BACKEND_COMPLETION.md`](task78/BACKEND_COMPLETION.md)。

- 零新增数据库迁移（复用 Task50/Task71/Task72 表结构）。
- 11/11 后端需求覆盖并通过：公开词单/学习笔记检索分类筛选、独立复制私有草稿 + `source_attribution` + `post_copied_from_public` 审计、服务层配额与 Task72 `storage_protected` `403` fail-closed 保护、复制时剥离 Markdown 图片/链接/裸 `/api/public-media/...` 引用、幂等重放与 `409` 冲突、原作者撤回/软删/硬删与副本完全独立、举报后轻量脚本筛查保持政治批评/粗俗词/解剖学/常规教学词汇为 `clear`（含 `"transfer money"` 等字面诈骗行为词仅转人工复核，绝不自动删除）、10 分钟同主体无补充细节重复举报去重（有 `details` 或不同 `reason` 仍建新单）、人工 `takedown_post`/`restore_post`/`reopen_report` 及审计链、未列出/私有内容与 RSS/sitemap/`Cache-Control: no-store` 隔离、跨源 CSRF `403`（顶层 `code: "cross_origin_rejected"`）。
- 回归测试：`qa/task78/public.test.mjs`（2/2 PASS，22.09s）、`qa/task78/backend-complete.test.mjs`（2/2 PASS，24.07s）、`npm run cf:check`（PASS）。

---

## 六、提交记录（`9d46189e..HEAD`）

- `ee73bb45` feat(task78): harden copy attribution/media stripping, quota guard, report dedup, and reopen audit
- `e53f2d1b` fix(task77): remove leading SQL comments in 0086 migration for single-line exec runners
- `b1d2f7b5` feat(task77): complete signed DS refund events, unused-only revocation, Task72 protection, and Task74 audit
- `b21f6626` docs(task79-en): finalize Stage 2 English curriculum delivery summary
- `f79cb71a` feat(task79-en): add complete CEFR C2 curriculum pack, QA, and semantic review
- `3702e2e4` feat(task79-en): add complete CEFR C1 curriculum pack, QA, and semantic review
- `2a2fc41e` feat(task79-en): add complete CEFR B2 curriculum pack, QA, and semantic review
- `86317c14` feat(task79-en): add complete CEFR B1 curriculum pack, QA, and semantic review
- `26171afd` feat(task79-en): add complete CEFR A2 curriculum pack, QA, and semantic review
- `a8e4b7bf` feat(task79-en): add complete CEFR A1 curriculum pack, QA, and semantic review
- `2441d536` docs(task79-en): add English curriculum audit, CEFR master syllabus, and coverage matrix
- `fa5ea658` feat(task79-jp): add complete JLPT N1 curriculum pack and finalize Stage 1 Japanese delivery
- `1418d7de` feat(task79-jp): add complete JLPT N2 curriculum pack, QA, and semantic review
- `0b2c9caf` feat(task79-jp): add complete JLPT N3 curriculum pack, ACL/rollback QA, and semantic review
- `c0467783` feat(task79-jp): add complete JLPT N4 curriculum pack, QA, and semantic review
- `f52308f4` feat(task79-jp): add complete JLPT N5 curriculum pack, QA, and semantic review
- `a48c786e` feat(task79-jp): add complete Starter (Kana & Foundations) curriculum pack, QA, and semantic review
- `e389ee6a` docs(task79): add Japanese curriculum audit, master syllabus, coverage matrix, and complete pack toolchain
- `846dcde2` Merge Task79 title errata (`43a9729c`) and syllabus baseline (`7ebdd852`) into `antigravity/v70-course-growth`

---

## 七、`PARTIAL`、`BLOCKED`、`NOT_RUN` 与实际限制

| 类别 | 项目 | 说明 |
| --- | --- | --- |
| `NOT_RUN` | 真实可播放音频与听力播放器 | Azure 语音到期专项暂缓；全部 12 包零 `audio_text`，听力/口语材料均为原创文字脚本。 |
| `NOT_RUN` | 自动发音评估与口语评分 | 需后续语音服务恢复及专项立项。 |
| `NOT_RUN` | 外部专业日/英语教师独立审校 | 当前仅完成规则机检与 AI 语义自审，不等同专业教师审定。 |
| `PARTIAL` | DS 侧钱包退款事件发射器 | `ds.thewyj.uk` 本地目录为早期快照，未改动；`invites.v1` 契约已冻结，待 Astra 跨仓接入。 |
| `NOT_RUN` | UI / UX / CSS / 浏览器端 E2E / Android | 按协作边界由 Codex Astra 统一负责，本次未改动相关代码。 |
| `NOT_RUN` | 生产 D1 导入、生产迁移、生产开关、真实扣费与发布 | 未执行任何生产变更。 |
| 保留历史状态 | Task26 `CLOSED_WITH_OWNER_WAIVER` | 原样保留，未重新标注为 PASS。 |

---

## 八、依赖、集成与回退说明（供 Codex Astra）

1. **Task79 导入**：使用 `node scripts/task79/complete/build.mjs --level all` 在受控环境生成 `.wrangler/task79-complete/packs/*.json` 后经 Task49 管理端导入；回退时切换版本或停用，不删历史作答/错题/复习队列。
2. **Task77 启用前置**：
   - 应用纯增量迁移 `0086_task77_invite_events.sql`；
   - 在双端注入独立 43 位 opaque 密钥 `DS_INVITE_EVENTS_SECRET`（严禁复用既有密钥）；
   - 在 `ds.thewyj.uk` 接入 `invites.v1` 退款事件发射器并确认自然月口径/名额不补位/部分退款策略；
   - 回退：关闭 `TASK77_INVITES=1`（新表保留不影响旧代码）。
3. **Task78 集成**：
   - 无新增迁移；UI 侧可消费 `source_attribution` 展示与 `reopen_report` 后台操作；
   - 启用 `TASK72_STORAGE=1` 的环境须保证 `task71_control.enabled=1`（`protectedStorage` 按设计 fail-closed）；
   - 回退：关闭 `TASK78_PUBLIC_STUDY=0`。

---

## 九、Aeris Resource Guard 资源与并发报告

- **执行过的重型任务**：
  1. `node qa/task79/complete-verify.mjs --level all`（12 包联合离线 + 隔离 D1 验证，EXIT 0）
  2. `npm run cf:check`（Wrangler 4.118.0 Workers 构建校验，EXIT 0）
  3. `node --test qa/task77-invites.mjs`（隔离 D1，EXIT 0）
  4. `node --test qa/task77-backend-complete.test.mjs`（隔离 D1，EXIT 0）
  5. `node --test qa/task74-retention.test.mjs`（隔离 D1，EXIT 0）
  6. `node --test qa/task78/public.test.mjs`（隔离 D1/R2，`task-517`，22.09s，EXIT 0）
  7. `node --test qa/task78/backend-complete.test.mjs`（隔离 D1/R2，`task-569`，24.07s，EXIT 0）
- **并发配置**：全部重型 Node / Miniflare / Wrangler 验证严格**串行执行**，无并发重叠。
- **进程与后台任务清理**：任务结束后无遗留后台任务或子进程（未按进程名宽泛杀进程）。
- **指标说明**：未采集且**未编造**任何 CPU 或内存占用数字。

---

## 十、Google AI Pro 额度状态

- **实时剩余额度**：**不可通过 CLI 或当前工具读取**，因此本报告**不编造任何剩余百分比**。全部阶段已完成可独立交付状态并冻结检查点提交。
