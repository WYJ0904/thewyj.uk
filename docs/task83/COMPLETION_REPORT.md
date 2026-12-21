# Task83 网页剪藏与财务智能导入 — 后端完整整改报告

- **分支**：`antigravity/task83-import-completion`
- **基线**：`origin/main`（`f1b073e1`，PR #305 合并后）
- **新增迁移**：`cloudflare/migrations/0095_task83_import_completion.sql`
  - 迁移编号说明：`0090` 为 `0090_task72_interval_sources.sql`（`origin/main`），`0091` 为 `0091_v70_admin_backend_completion.sql`（`origin/main`），`0092` 为 `0092_v70_protection_terms.sql`（`origin/main`），`0093` 为 `0093_task81_listening_speaking.sql`（Codex PR #307 联合集成），`0094` 为 `0094_task82_diagnosis_completion.sql`（Codex PR #307 联合集成）。Task83 使用 `0095_task83_import_completion.sql`，纯增量追加，不覆盖任何历史迁移，全部注释使用 `/* ... */` 块注释以兼容单行 SQL 执行器。
- **边界遵守**：未修改 UI、CSS、动效、前端交互、`sw.js` 或 Android 原生代码；未修改 Codex 工作树；未合并 `main`；未改动生产数据库；未绕过 Cloudflare 视觉模型 403/5016 许可限制。

## 一、原始需求逐项覆盖矩阵

### Task83-A：网页剪藏完整闭环

| 需求项 | 现有基线 | 本轮补齐 | 状态 |
| --- | --- | --- | --- |
| 标题/正文/选区/图片/来源地址保存 | 前端书签与 Share Target + Task48 上传（TXT/DOCX） | 新增 `task83_clips` 元数据注册表，严格 HTTP(S) 去查询/片段/拒凭据校验 | 后端完成（待 Codex 接入） |
| 摘要、重复识别与跨设备并发保护 | 前端确定性文件名 | `url_hash + content_sha256` 部分唯一索引 + `idempotency_key` 并发竞争捕获 | 后端完成（已测并发竞态） |
| 同一网页不同内容版本管理 | 缺失 | `version_number` + `parent_clip_id` 版本链，`GET /clips/:id/versions` | 后端完成（已测） |
| 上传失败/中断/丢失回执恢复 | 仅 Task48 预占 | `pending_upload` → `attach` / `abort`（联动释放 Task48/Task71 预占） | 后端完成（已测） |
| 知识库联动（搜索/标签/分类/收藏/归档/进度） | 仅 Task48 基础列表与单笔记 | 复用 Task48 FTS5 + `tags`/`category`/`favorite`/`archived`/`reading_progress`/`last_chunk_id` | 后端完成（已测） |
| 笔记与标注持久化 | `0084` 单笔记 | 保留 `task83_clip_notes` 并新增 `task83_clip_annotations` 乐观锁 CRUD | 后端完成（已测） |
| 原始来源跳转安全 | 前端 `safeSource` | 后端 `sanitizeSourceUrl` 拒 `javascript:`/`data:`/凭据/控制字符 | 后端完成（已测） |
| 删除原文后级联与墓碑 | 仅 `0084` 删除笔记 | 迁移 `0095` 触发器清空摘要/链接/标注并向 `task83_clip_sync_changes` 写入删除墓碑 | 后端完成（已测） |
| 离线与跨设备增量同步 | 仅单条 `POST /clip-note` | `GET /clips/sync` 游标拉取 + `POST /clips/sync` 幂等重放、冲突细节、墓碑下发（明确不承诺离线实时撤权） | 后端完成（已测） |
| 离线加密容器 / 冷启动 / 系统分享菜单 | 已有 `kb.clip.offline.v1` + SW Share Target | 维持不变；实机冷启动与系统菜单需 Codex / 真机验证 | 依赖前端/真机 |
| Task71/72 容量与保护期 | Task48 既有接入 | 保护期禁写（`403 storage_protected`），保留读/导出/取消/删除 | 后端完成 |
| Task30 隐私清除与 Task73 注销 | `task83_clip_notes` 漏登记 | 登记全部 `task83_*` 表至 Task30 `ALL_MANAGED_TABLES`、`eraseLearningCategory` 及 Task73 注销触发器 | 后端完成（已测触发器） |

### Task83-B：财务文件导入与截图识别

| 需求项 | 现有基线 | 本轮补齐 | 状态 |
| --- | --- | --- | --- |
| 微信/支付宝/通用 CSV 本地解析兼容 | `js/finance/bill-import.js`（UTF-8/BOM/GB18030、多行引号、转义、精度） | 保留浏览器本地解析原则，后端不强制上传原始 CSV；支持 `wechat_csv`/`alipay_csv`/`generic_csv`/`receipt_image` | 保留并扩展后端校验 |
| 导入批次事务闭环（预览→确认→提交→恢复） | 前端直推 Task16 | 新增 `task83b_import_batches` / `task83b_import_rows`，确认前绝不写入 `task16_finance_transactions`；支持 `idempotency_key`、逐行状态、`retry_failed` | 后端完成（已测） |
| 批次/单行撤销 | 缺失 | `POST /batches/:id/undo` 仅软删除 `import_source_key = batch_id` 的本批次记录，绝不误删历史账目，联动 Task16 changes 与 Task30 软墓碑 | 后端完成（已测） |
| 重复交易三态区分 | 前端基础fingerprint | 明确区分 `confirmed_duplicate`、`suspected_duplicate`（默认不勾选）、`independent`；不同订单号同时间金额仅标疑似 | 后端完成（已测） |
| 商户规范化、历史规则与规则隔离 | 前端仅唯一历史分类 | `task83b_merchant_rules` 按 `user_id` 隔离的 `exact`/`prefix`/`contains` CRUD、纠错保存 `save_rule`、商户归并建议 | 后端完成（已测） |
| 免费优先与付费 AI 分类 | 缺失 | 优先规则/历史；`POST /classify-ai` 需 `confirm: true`，严格复用 Task70 `metered()` | 后端完成（已测桩） |
| 截图识别安全与门禁 | `task83b.mjs` JPEG 校验 | 新增 PNG 校验拒伪造 MIME、置信度与 `unrecognized_fields`、提示注入清洗、按账户隔离 `task83b_receipt_cache`、重复/疑似裁图提示、状态查询与 `recoverAi` 恢复；保持真实视觉关闭 | 后端完成（模拟验证） |
| CSV 公式注入与安全 | 前端部分拦截 | 后端创建/编辑拒 `^[=+\-@\t\r]`，CSV 导出强制 `neutralizeCsvCell` 中和 | 后端完成（已测） |
| Task72 保护期与 Task30/73 生命周期 | 缺失 | 保护期禁写保留读/导出/取消/撤销；全部 `task83b_*` 表接入 Task30 `eraseFinanceCategory` 与 Task73 注销触发器 | 后端完成（已测触发器） |

## 二、未验证与外部依赖

1. **Cloudflare 视觉模型 403/5016 许可限制**：未代所有者同意协议，未向 `task69-catalog.mjs` 添加未核价视觉模型；真实截图识别保持关闭，仅完成门禁、校验与模拟供应商测试。
2. **真实脱敏账单与真实供应商账单**：未读取真实用户账单，未产生真实外部 AI 调用费用。
3. **前端接入与真机验收**：Codex 需按 [API_AND_FRONTEND_CONTRACT.md](API_AND_FRONTEND_CONTRACT.md) 完成前端对接、三语 UI、SW 资源摘要重算、PWA 离线冷启动与 Android/iOS 系统分享菜单实机验证。
4. **Task81/Task82/Task83 合并顺序**：Codex PR #307（`codex/v70-learning-integration`）已接管 Task81（`0093`）与 Task82（`0094`）；本 PR（Task83）已将未执行候选迁移重编号为 `0095`，无编号冲突。

## 三、历史豁免与冻结保留

Task26 `CLOSED_WITH_OWNER_WAIVER`、GPT 赠额专项、Azure 到期专项及 Android Hotfix 冻结均保持原状，本轮未变动。
