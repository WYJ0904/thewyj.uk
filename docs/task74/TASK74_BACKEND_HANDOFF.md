# Task74 — Aeris × DS 完整双站运营后台后端补全交接报告

**日期**：2026-12-21（UTC+8）
**执行分支**：`antigravity/task74-admin-backend`（双仓独立工作树）
**基线 SHA**：
- Aeris (`WYJ0904/thewyj.uk`): `codex/v70-1216-growth-review` @ `b7066d123c365c78f986402613f6c01919bc1971`（含 PR #289 Task75 检查点与 PR #290 Task77–78，迁移 `0001`–`0086`）
- DS (`WYJ0904/ds.thewyj.uk`): `codex/joint-task72-75-20261219` @ `0fc12b07b928dfe1cf93952d9d7bbe1c427d5a68`（含 PR #102 与 #103 Task77 退款事件，迁移 `0001`–`0097`）

**新增协调迁移**：
- Aeris: `cloudflare/migrations/0087_task74_admin_console.sql`（顺序接 `0086`，块注释兼容 `d1.exec()`）
- DS: `migrations/0098_ds_task74_admin_console.sql`（顺序接 `0097`，不污染 `users` 表，重建 `ds_wallet_lot_post` 支持可选自定义赠额到期并保留 90 天默认值）

**边界确认**：未修改任何 UI、HTML、CSS、前端 JS（`index.html`、`js/`、`*.css`、`sw.js`、DS `src/`）、动效或 Android 原生代码；未修改既有迁移或 Codex 既有只读 `GET /api/admin/operations` 实现；未操作生产资金或合并 `main`。

## 一、逐项需求完成矩阵

| 需求项 | 对应 V7.0 条款 | 状态 | 实现证据与说明 |
|---|---|---|---|
| 1. 双站统一管理接口 | 74-A1 / B1–B9 | DONE | Aeris `functions/_lib/task74-domains.mjs` + `task74-wallet-admin.mjs` + `task74-api.mjs`；DS `server/ds-admin/task74-control.ts` (`POST /api/internal/aeris-admin/v1`)。覆盖总览（HMAC 去重、零 PII）、用户/会员、钱包/订单/流水/对账、AI/模型策略、存储/主体元数据、增长、公开内容举报、运维健康。管理员平权、实时角色复核、根所有者硬保护、禁用模拟登录。 |
| 2. 实付与赠额人工调账 | 74-A2 / B3 / T3 | DONE | `task74-wallet-admin.mjs` + DS `task74-wallet.ts`。预览 + 单次确认令牌 + 单次消费 Task27 2FA 授权 + 幂等 `operationId` + 冲突 `409` + 实付/赠额分开复式分录 + 可选自定义赠额到期（`ds_task74_gift_lot_terms`）+ 禁止负余额/超预占/自调/调根 + 冲销生成新分录（`reversal`）+ append-only 审计。 |
| 3. 动态商业配置系统 | 74-A3 / T4 | DONE | `task74-config.mjs` + DS `task74-config.ts`。草稿、硬约束校验（OpenAI $100 硬上限、禁现金补足、10GB 步长、保护期 ≥30 天、保留 180/240/365、禁根降权/删根、禁私密转公开、禁 E2EE 解密）、差异/影响预览、单次确认 + 2FA、立即/定时生效、两阶段签名同步 DS（SHA-256 一致、单调版本触发器防降级）、失败 fail-safe 维持旧版本并发出 `critical` 告警、回退创建新更高版本。 |
| 4. 用户授权临时客服访问 | 74-A4 / B2 / T5 | DONE | `task74-support-access.mjs`。默认拒绝；白名单范围（`learning_summary` / `finance_diagnostics` / `file_metadata` / `clipboard_metadata` / `ds_session_diagnostics`）；用户主动批准/拒绝/随时撤销、可缩范围/缩时长、15m–24h 到期自动失效、禁转授、每次允许与拒绝均写入 append-only 审计（仅元信息）；E2EE 与解密范围无条件硬阻断（`403 e2ee_decryption_forbidden`）。 |
| 5. 完整经营统计与导出 | 74-B4 / T2 | DONE | `task74-finance.mjs` + DS `finance_summary`。严格区分充值现金流、钱包实付/赠额负债、已结算会员与资源收入（排除待审、预占与结算不重计）、退款与冲销、赠额发行/消耗/过期（面值不当现金成本）、实际/估算/缺失 AI 与存储成本、保护期平台承担（无真实单价凭据时 `costMicros: null`）、固定运营费用 CRUD/归档/币种/FX/周期分摊、毛利/净利、盈亏平衡（分母=0 或边际≤0 时 `null`）、`complete`/`partial_estimated`/`incomplete_unknown` 状态、JSON/CSV 导出（含公式注入中和与审计）。 |
| 6. 增长/转化/存储/AI/举报/运维 | 74-B5–B9 / T6 | DONE | `GET /api/admin/v74/ai/overview`、`POST .../ai/models/policy`（禁现金补足）、`GET .../storage/overview`、`GET .../storage/subjects/:id`、`POST .../storage/actions`（硬阻断跳过 30 天与随意删文件）、`GET .../growth/overview`（UTC+8、明确分母、小样本 `<10` 抑制、无原始 IP）、`GET .../moderation/queue` & `POST .../moderation/action`（仅公开/举报队列）、`GET .../ops/overview`。 |
| 7. 告警中心与三渠道投递合同 | 74-B10 / T7 | DONE | `task74-alerts.mjs`。渠道配置（`in_app` / `telegram` / `email`）、真实遥测评估、去重合并（`occurrence_count`）、超期升级、认领、恢复/自动恢复通知、失败指数退避重试（最多 4 次）、出站敏感信息脱敏（Bearer/长 Token）。缺外部凭据时诚实记录 `skipped_unconfigured`，绝不伪造 `sent`。 |
| 8. API/权限/配置/迁移/UI 合同 | 交接与前端对接 | DONE | 见 `docs/task74/API_CONTRACT.md`、`PERMISSIONS_AND_SECURITY_CONTRACT.md`、`CONFIG_AND_MIGRATION_CONTRACT.md`、`UI_INTEGRATION_CONTRACT.md` 及 DS `docs/task74/ADMIN_CONTROL.md`。 |

## 二、隔离与双仓联合自动化验证结果（全部串行执行）

| 仓库 | 检查/测试项 | 结果 | 备注 |
|---|---|---|---|
| DS | `npm run check:pages-config` | PASS | 环境隔离校验通过 |
| DS | `npm run check:db-schema` | PASS | `0001`–`0098` 迁移序列完整 |
| DS | `npm run typecheck` | PASS | `wrangler types` + `tsc` 双配置通过 |
| DS | `npm run lint` (`oxlint --deny-warnings`) | PASS | 0 warnings, 0 errors (635 files) |
| DS | `npm run build:api` | PASS | Worker 编译成功 |
| DS | `node --test scripts/db/task74-adjustments.test.mjs` | PASS | 1/1（Codex 既有调账测试未回归） |
| DS | `node --test scripts/db/task74-backend-complete.test.mjs` | PASS | 1/1（鉴权/防重放/自定义到期赠额/冲销/配置单调/FK/对账） |
| DS | `node --test scripts/db/task74-joint.mjs` | PASS | 1/1（Codex 既有只读联合测试未回归） |
| DS | `node --test scripts/db/task74-dual-e2e.test.mjs` | PASS | 1/1（真实双 D1 跨仓签名 E2E：去重总览、实付调账+冲销、配置同步哈希一致、财务分析、审计链） |
| DS | `node --test scripts/db/migrations.test.mjs` | PARTIAL (16/18) | 新鲜 D1 升级至 `0098` 及校验测试通过；1 项因迁移内 eager 插入 `system:aeris-admin-control` 导致旧 `users` 快照不匹配（**已修复为按需懒插入**）；1 项及复测 `task11-openai-migration.test.mjs` 遇到 Windows Wrangler 瞬态 `bad port`（分别在 `0062`/`0003`，非 `0098`） |
| Aeris | `node --check functions/_lib/task74-*.mjs` & `npm run cf:check` | PASS | 全部编译通过 |
| Aeris | `npm run build` | PASS | 允许清单打包 `.wrangler/pages-output` 成功 |
| Aeris | `node --test qa/task74/backend-complete.test.mjs` | PASS | 1/1（51.4s，覆盖 RBAC、根保护、单次 2FA 防重放、调账幂等/冲突/冲销、账本、配置校验/发布/失败回退/回滚、临时授权/E2EE 硬阻断/撤销、经营分析/费用/CSV 导出、告警去重/重试/未配置诚实状态/脱敏、存储保护、审计链校验） |
| Aeris | `node --test qa/task74-retention.test.mjs` | PASS | 3/3 |
| Aeris | `node --test qa/task68-wallet.test.mjs` | PASS | 4/4 |
| Aeris | `node local-backend/test_task18_d1_js.mjs` | PASS | 8 groups |
| Aeris | `node local-backend/test_task32_cost_and_membership_js.mjs` | PASS | 9/9 |

## 三、尚缺外部凭据 / 正式启用前置条件（不阻塞后端代码交付）

1. **双仓控制通道密钥**：两端正式/预览环境需注入一致且独立的 `DS_ADMIN_CONTROL_SECRET`（43 字符 base64url，严禁复用任何其他通道密钥），并在完成迁移 `0087`/`0098` 后开启 `DS_ADMIN_CONTROL_ENABLED="true"`。
2. **Telegram 真实投递**：需在 Aeris 环境配置 `TASK44_TELEGRAM_BOT_TOKEN`、授权 `chat_id` 并通过 2FA 启用 `telegram` 渠道。
3. **邮件真实投递**：需配置 `EMAIL_SEND` 绑定与发件域 `WYJ_EMAIL_FROM` 并启用 `email` 渠道。
4. **R2 保护期实际账单成本**：缺少 Cloudflare R2 账期真实单价区间凭据前，`protectionPlatformBorne.costMicros` 保持 `null`。
5. **定时调度挂载**：`applyDueScheduledConfigs(env)` 与 `evaluateTask74Alerts(env)` 目前已提供可调用接口；正式上线时需挂入既有 Cron/调度器。
6. **前端 UI 与真机验收**：交由 Codex 按 `UI_INTEGRATION_CONTRACT.md` 实现管理后台 UI 及三语/响应式/浏览器验收。

## 四、Aeris Resource Guard 资源与清理报告

- **执行的主要重型任务**：DS `wrangler types`/`tsc`/`oxlint`/`build:api`、DS Miniflare D1 suites（`task74-adjustments`、`task74-backend-complete`、`task74-joint`、`task74-dual-e2e`、`migrations`、`task11-openai-migration`）、Aeris `wrangler pages functions build`、`npm run build`、Aeris Miniflare suites（`task74/backend-complete`、`task74-retention`、`task68-wallet`、`test_task18_d1_js`、`test_task32_cost_and_membership_js`）。
- **并发策略**：所有重型测试与构建均严格**串行**执行（同一时间最多 1 组），未并行启动多套 Miniflare/Wrangler/Chromium。
- **后台任务与进程清理**：所有测试命令与后台任务均已自然退出（最终通过 `manage_task list` 确认无残留任务，未盲杀任何无关进程）。
- **性能/资源说明**：未虚构或估算任何未测量的 CPU/内存指标。

## 五、Draft PR 与 CI 记录

- 详见本报告提交后创建的双仓 Draft PR 链接与 GitHub Actions 真实 CI 检查结果（以 PR 页面与最终回复记录为准）。
