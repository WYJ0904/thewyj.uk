# Task79 · 权益权限验证与旧题 ID / 进度迁移映射报告

> **验证环境**：隔离内存 Miniflare D1（全量执行 81 份仓库迁移文件），未连接任何生产或远端数据库。  
> **脱敏声明**：不列举任何保密测评内部包 ID、课节 ID、题干或答案。

---

## 一、全十二级权益矩阵隔离 D1 实测结果

验证工具：`qa/task79/isolated-d1-acceptance.mjs`

| 模式 | 结果 | 关键断言 |
| --- | :---: | --- |
| 合成 12 级夹具（CI 可复现） | `PASS` | 81 份迁移、12 包幂等重导、12×7 权益矩阵、自由跳转、无答案泄漏、到期锁定/保留/恢复、跨账户隔离、升级/冲突/回退/停用、Task76 游客摘要锁定 |
| 受控真实 12 个保密测评包（仓库外 `--controlled-dir`） | `PASS` | 全 12 个真实受控保密包在隔离 D1 完成完全相同的 12×7 权益、判分、升级/回退与停用门禁验证 |

### 八类账户实测访问矩阵

| 账户类型 | 日语免费 (`starter/n5/n4`) | 英语免费 (`a1/a2`) | 高级日语 (`n3/n2/n1`) | 高级英语 (`b1/b2/c1/c2`) | 管理导入/回滚 |
| --- | :---: | :---: | :---: | :---: | :---: |
| 未登录游客 | 仅 Task76 固定摘录 | 仅 Task76 固定摘录 | HTTP 401 | HTTP 401 | HTTP 401 |
| 普通注册用户 | `free` | `free` | `locked`（HTTP 403） | `locked`（HTTP 403） | HTTP 403 |
| 仅工具会员（`tools_pro_access`） | `free` | `free` | `locked`（HTTP 403） | `locked`（HTTP 403） | HTTP 403 |
| 仅日语会员（`language_japanese_access`） | `free` | `free` | `member` | `locked`（HTTP 403） | HTTP 403 |
| 仅英语会员（`language_english_access`） | `free` | `free` | `locked`（HTTP 403） | `member` | HTTP 403 |
| 双语言会员（`ja + en`） | `free` | `free` | `member` | `member` | HTTP 403 |
| 全功能会员（`language_all_access`） | `free` | `free` | `member` | `member` | HTTP 403 |
| 管理员（含单语言撤权覆盖） | `free` | `free` | 撤权时 `locked` | 未撤权时 `member` | 允许 |

### 核心边界验证摘要

1. **剥离答案**：`GET /api/curriculum/lessons/:id` 与服务层 `getCurriculumLesson` 均**不含** `answer_spec` 或 `answer_spec_json`。
2. **自由跳转**：所有新建 12 个保密测评包 `prerequisite_lesson_id = ""`，可直接进入末课作答并完成课节。
3. **到期锁定与恢复**：撤去高级语言权益后，直接读课返回 HTTP 403，目录显示 `access = 'locked'` 且 `completed_lessons` **完整保留**；重新恢复权益后，原完成状态立即可继续访问。
4. **跨账户隔离**：另一账户查看同一课程时 `completed_lessons = 0`，无进度串户。
5. **版本升级、冲突与回退**：
   - `v1 (1.0.0, num=1)` → `v2 (1.0.1, num=2)` 升级后历史完成状态保留；
   - 同 `version_num` 异文重导返回 HTTP `409 curriculum_pack_version_conflict`；
   - 显式 `rollback` 回退至 `v1` 后历史完成状态保留；
   - 包停用期间尝试直接导入更高版本 `v3` 返回 HTTP `409`，不会绕过停用状态；
   - 同 `id` + 同 `content_sha256` 幂等重导返回 `imported: false`。
6. **Task76 游客体验课**：内置 `jp-starter-u1-l1` 摘要锁定未受任何影响（`visible=1`）。

---

## 二、既有课程 ID 与版本迁移映射表

本轮采用**命名空间严格隔离**策略：所有既有公开课程与 Task49/Task26 学习记录**零改写、零删除**；新建 12 个保密测评包使用完全独立的新命名空间，因此不会覆盖任何既有题 ID、已提交答案、分数或复习队列。

| 课程体系 / 包族 | 既有 `pack_key` / 版本 | 目标处置 | 旧题 ID 兼容性 | 用户进度迁移影响 |
| --- | --- | --- | --- | --- |
| 内置入门课 | `jp-starter` `1.1.0` (`num=2`) | 保持原版不动（`PUBLIC_BUILTIN`） | 32 题 ID 完全不变 | 零迁移；Task76 摘要锁定保持一致 |
| Codex 推荐基线 48 包 | `path-*`, `read-*`, `bridge-*`, `stage-*`, `studio-*`, `transfer-*`（对照 `recommended.json`） | 保持原版不动（`PUBLIC_EXPOSED_PRACTICE`） | 498 题 ID 完全不变 | 零迁移；继续服务普通练习与 Task76 游客课 |
| Codex 补充 6 包 v2 | `kana-scenes-starter` 等 6 包 `1.0.1` (`num=2`) | 1 包标公开练习、5 包标待复核练习 | 74 题 ID 沿用 v2 稳定键（`1.0.0 → 1.0.1` 仅修讲解/选项顺序） | 已有 `1.0.0` 环境按原版升级流程递增导入，保留历史成绩 |
| Antigravity PR #288 12 包 | `jp-complete-*`, `en-complete-*` `1.0.0` (`num=1`) | **不合并主干**；仓库外保留参考（`PUBLIC_EXPOSED_PRACTICE`） | 不与生产/Codex 键冲突 | 未导入生产，零迁移影响 |
| 本轮新增保密测评 12 包 | 匿名槽位 `confidential-slot-01..12`（`1.0.0`, `num=1`；实际内部键仅存仓库外受控目录） | 仓库外受控交付（`CONFIDENTIAL_ASSESSMENT`） | 全新独立 ID（0 冲突） | 全新导入零覆盖，仅在具备授权环境按需分批上线 |

> **说明**：若后续需要升级历史内置 `jp-starter-v2`（清理其中 5 处 `audio_text` 与 7 处旧前置链），必须在 `jp-starter-v3`（`version_num: 3`）中保留全部既有题 ID 并同步更新 `functions/_lib/task76-lessons.mjs` 中的固定摘要，经独立验收后方可切换。
