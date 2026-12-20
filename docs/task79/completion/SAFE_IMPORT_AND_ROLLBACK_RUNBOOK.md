# Task79 · 安全导入、版本升级与回退操作手册

> **适用范围**：Aeris Task49 课程包导入引擎与受控本地/管理环境（**禁止**直接向正式生产 D1 手工写入 SQL，**禁止**将含答案 JSON 提交至 Git 或 Pages 静态目录）。

---

## 一、前置安全门禁

1. **受控材料来源**：所有含 `answer_spec` 的课程包、清单与生成源码仅存放于仓库外受控本地目录（本轮路径：`C:\Users\78252\Desktop\编程\private-task79-controlled\`）或所有者授权的私有存储。
2. **导入前完整性校验**：
   ```powershell
   node scripts/task79/import-manifest-verify.mjs `
     --manifest "<controlled-dir>\audit-79\controlled-manifest.json" `
     --base-dir "<controlled-dir>"
   ```
   确认返回 `"ok": true`、`"confidential_overlap_count": 0`、`"error_count": 0`。
3. **公开产物防泄漏扫描**（每次构建/staging/提 PR 前执行）：
   ```powershell
   node scripts/task79/check-public-leak.mjs `
     --confidential-dir "<controlled-dir>\confidential-packs" `
     --target "<pages-staging-dir>" `
     --target "sw.js" `
     --target "docs/task79/completion"
   ```
   确认 `"ok": true`、`"hits": []`。
4. **确认服务端权限保护已部署**：导入任何高级课程包（`jlpt_n3/n2/n1`、`cefr_b1/b2/c1/c2`）前，必须先确认目标环境已部署含 `curriculumAccess()` 强校验与 `no-store` 响应头的 `functions/_lib/task49-curriculum-service.mjs` 与 `task49-curriculum-api.mjs`。

---

## 二、按等级与授权范围独立导入

1. **逐包串行导入**：通过管理后台 `POST /api/admin/curriculum/packs/import`（仅 `admin`/`super_admin` 且同源有效会话）逐包提交 JSON；**不要**并发导入同一 `pack_key`（Task49 单批 100 条语句内具备原子回滚，超大包仍应串行核对回执）。
2. **幂等重导保护**：
   - 同 `id` + 同 `version_num` + 同 `content_sha256` 重导：返回 `imported: false`，不修改状态（若管理员已停用，重导**不会**重新启用）；
   - 同 `pack_key` + 同 `version_num` 但内容摘要不同：返回 HTTP `409 curriculum_pack_version_conflict`；
   - 已停用包尝试直接导入更高版本：返回 HTTP `409`，必须先由管理员显式重新启用或单独核实。
3. **按需分批上线**：成熟且已通过验收的等级（例如免费入门级）可独立导入上线，不必等待全部十二级完成。
4. **禁止装入首屏或 SW 预缓存**：`scripts/stage_pages_deploy.mjs` 白名单与 `sw.js` 均不得包含任何课程包 JSON；前端仅按用户登录态和权益实时向受保护 API 按课节拉取，且响应已剥离 `answer_spec`。

---

## 三、版本升级与进度迁移原则

1. **稳定标识**：同一课程线的升级必须保持 `pack_key`、`course.id`、`unit.id`、`lesson.id` 与未变更语义的 `exercise.id` 稳定，仅递增：
   - 顶层 `id`（例如 `-v1` → `-v2`）
   - 语义化 `version`（例如 `1.0.0` → `1.0.1`）
   - 严格递增正整数 `version_num`（例如 `1` → `2`）
2. **禁止语义偷换**：若题目文本或答案语义发生实质改变，应分配新题 ID，旧题停用（`status = 'disabled'`）而非 `DELETE`，确保历史作答记录仍精确指向原题面。
3. **Task76 游客摘录保护**：若需升级 `jp-starter`、`path-starter`、`path-jlpt-n5`、`path-jlpt-n4`、`path-cefr-a1` 或 `path-cefr-a2`，必须同步评估 `functions/_lib/task76-lessons.mjs` 中硬编码的 `content_sha256` 指纹；未完成同步验收前**不得**替换上述六个包。

---

## 四、回退与应急停用

1. **回退至已归档旧版**：调用 `POST /api/admin/curriculum/packs/:oldPackId/rollback`，服务端重新物化归档版本并将新版本置为 `archived`，**不删除** `task49_user_lesson_progress`、`task49_user_exercise_attempts`、`task49_user_enrollments` 或 `task26_mastery_states`。
2. **无旧版时立即下线**：调用 `POST /api/admin/curriculum/packs/:packId/status` 传入 `{ "status": "disabled" }`，学员端立即不可见、不可作答，但历史进度与错题记录完整保留。
3. **代码回退顺序**：严禁在高级课程包仍处于 `active` 状态时先回退至不具备 `curriculumAccess()` 保护的旧版 Worker 代码；正确顺序为**先停用新包 → 核对目录 → 再评估代码回退**。
4. **回退后必检项**：核对活跃包摘要、免费/付费各档权限（工具会员仍为 `locked`）、已完课用户进度计数一致、游客体验课无异常。
