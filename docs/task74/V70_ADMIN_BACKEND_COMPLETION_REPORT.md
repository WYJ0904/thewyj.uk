# Aeris × DS V7.0 后端完整整改交付报告（Task68 共享钱包 / Task74 双站运营后台）

**日期**：2026-12-21（UTC+8）
**执行分支**：`antigravity/v70-admin-backend-completion`
**基线 SHA**：
- Aeris (`WYJ0904/thewyj.uk`): `origin/main` @ `e5e9e950`
- DS (`WYJ0904/ds.thewyj.uk`): `origin/main` @ `d0d00237`

**新增协调迁移**：
- Aeris: `cloudflare/migrations/0091_v70_admin_backend_completion.sql`（接 `0090_task72_interval_sources.sql`；未改写任何历史迁移）
- DS: `migrations/0099_ds_v70_admin_backend_completion.sql`（接 `0098_ds_task74_admin_console.sql`；未改写任何历史迁移）

**边界确认**：未修改任何 UI、HTML、CSS、前端 JS、Android 原生代码或 Windows 计划任务；未合入 `#288`；未操作生产 D1/R2 或真实客户资金；未合并 `main` 或正式部署。

## 一、五阶段逐项完成矩阵

| 阶段 / 需求 | 状态 | 核心实现 |
|---|---|---|
| **阶段一：Task68 共享钱包初始化修复** | DONE | DS `0099` 新增 `ds_shared_wallet_accounts` + `sharedWalletOwnerEligible` + `server/ds-wallet/shared-init.ts`；Aeris-only 用户无需先访问/注册/使用 DS 即可在首次访问钱包（`GET /api/account/wallet`）、首次合法钱包业务（`task67-commerce` / `task69-billing`）或管理员受控初始化（`POST /api/admin/v74/wallet/initialize`）时幂等初始化，DS 账本保持唯一资金权威且不绕过 DS 邮箱/年龄准入（`users.status='pending'`）；并发初始化仅产生 1 条映射、0 资金分录；复用原映射与钱包，严禁未验证邮箱/用户名自动合并；覆盖封禁、注销墓碑、合并锁、资金冻结、身份冲突、测试账户限制。前端返回 `walletEligible`、`walletInitialized`、`sharedSubjectStatus`、`errorCode`。 |
| **阶段二：Task74 人工调账完整修复** | DONE | 修复 ISO 8601 字符串 / `YYYY-MM-DD` / 毫秒整数统一解析（`parseGiftExpiryMs`）；预览或首次执行时固定默认 90 天（或动态配置 `recharge.defaultGiftExpiryDays`）到期时间戳；Aeris + DS 全 10 字段幂等比对（主体/操作者/产品/资金类型/方向/金额/币种/有效期/理由/来源凭据）；新增服务器端未决清单（`GET .../adjustments/pending`）、原操作号查询与核对（`GET .../adjustments/:operationId`）、回执丢失无重复入账恢复与受控重放（`POST .../adjustments/:operationId/reconcile`）及 append-only 操作事件表 `task74_wallet_operation_events`；冲销路径补齐权限/根保护/自调/冻结/合并锁/重复冲销（`idx_task74_adj_single_reversal` & `ds_task74_adj_single_reversal`）校验。 |
| **阶段三：动态商业配置接入真实业务** | DONE | 新增 `functions/_lib/task74-config-runtime.mjs` 并在 `GET /api/admin/v74/config` 输出 32 字段完整注册表（`editable` vs `immutable_security` vs `locked_contract`）；实际接入：会员套餐目录与新建订单（`task13-service.mjs`，历史订单保持锁价）、资源/AI/存储倍率报价（`task69-pricing.mjs`，在途报价锁定版本）、游客 AI 日/月限额与预算（`task76-api.mjs` / `task76-permissions.mjs`）、存储扩容上下限与保护期（`task72-renewals.mjs`，保护期 ≥30 天）、账户保留与提醒提前天数（`task73-lifecycle.mjs` + 同步 `task73_policy`，保留 ≥180/240/365 天）、备份保留天数（`task74-domains.mjs` `recoverySnapshot`）及默认赠额有效期（`task74-wallet-admin.mjs` / DS `task74-wallet.ts`）。移除前序硬编码 `configuration_read_only` 阻断；保留草稿→校验→预览→二次验证→即时/定时生效→双站 SHA-256 同步→审计→新版本回退；硬锁不可变安全字段（永久公售、OpenAI `$100` 上限、禁现金补足、10GB 步长、禁根降权/删根、密码 ≥8 位、禁配置公开私人内容、禁管理员 E2EE 解密）。 |
| **阶段四：经营统计修复（DS 成本入账）** | DONE | DS `finance_summary` 聚合 `ds_supplier_calls`（关联 `ds_supplier_call_reviews`）真实实际/估算成本，按 CNY / USD、供应商（`deepseek`/`openai`/`google`）、模态（`text`/`embedding`/`vision`/`speech`/`storage`）、免费用户与管理员豁免分项输出，并输出按日收入与成本序列。Aeris `task74-finance.mjs` 升级至 `task74.finance.v2`，用 `finance-fx.mjs` 汇率换算 USD 成本；任何存在未核价调用、未换算 USD、缺失 Aeris 成本、缺失固定费用汇率或 DS 失联时，强制标记 `completeness: 'incomplete_unknown'`、`profitability.isComplete: false` 并将 `grossProfitMicros`/`netProfitMicros` 置为 `null`（仅另列 `knownGrossProfitMicros`/`knownNetProfitMicros` 局部参考），严禁将缺失成本按零展示为完整利润。新增 `dailyTrend`、`monthlyTrend` 及 `export?format=csv|json&granularity=summary|daily|monthly`。 |
| **阶段五：Task74 剩余后端补齐** | DONE | 补齐双站用户详情（含 `highestTier` 与 Task73 `lifecycle` 保留期限/预计注销时间）、`membership_grant`（复用 2FA 与审计）、管理员钱包用户搜索（`GET /api/admin/v74/wallet/users`）、钱包状态（`POST .../wallet/status`）、钱包初始化（`POST .../wallet/initialize`）、充值原订单详情（`GET .../wallet/orders/:id`）、增长 D7/D30 留存队列与续费数（UTC+8、`<10` 小样本抑制）、运维接入活动配置备份保留期及 DS 审计直查（`GET /api/admin/v74/audit/ds`）。保留自动删除关闭与 Task75 真实备份只读回执接入，未触碰 Windows 调度器。 |

## 二、新增 / 变更 API 与前端合同

- `GET /api/account/wallet`：新增返回 `walletEligible`, `walletInitialized`, `sharedSubjectStatus`, `errorCode`（合规 Aeris-only 用户首次访问自动幂等初始化）。
- `GET /api/admin/v74/wallet/users?q=&page=&limit=`：管理员用户搜索及双站钱包状态/余额概览。
- `POST /api/admin/v74/wallet/status`：`{ targetUserId }` 查询目标账户共享钱包资格与初始化状态。
- `POST /api/admin/v74/wallet/initialize`：`{ targetUserId, reason? }` 管理员受控幂等初始化共享钱包。
- `GET /api/admin/v74/wallet/orders/:id`：查询 DS 充值原订单、流水凭证、争议与审核人详情。
- `GET /api/admin/v74/wallet/adjustments/pending`：服务端未决/待对账人工调账清单（支持跨设备恢复）。
- `GET /api/admin/v74/wallet/adjustments/:operationId`：原操作号状态查询与 DS 实时核对（含 `events` 时间线、`canReconcile`、`canReplay`）。
- `POST /api/admin/v74/wallet/adjustments/:operationId/reconcile`：回执丢失恢复或受控原参数重放（`{ replay?: boolean, grant?: string }`）。
- `POST /api/admin/v74/wallet/adjustments/preview`：`giftExpiresAt` 支持 ISO 8601、YYYY-MM-DD、毫秒整数；自动固定实际默认期限返回 `preview.giftExpiresAt` / `giftExpiresAtIso`；未初始化时返回 `404 wallet_not_initialized` 且 `canInitialize: true`。
- `GET /api/admin/v74/config`：返回 `editable: true`, `connected: true`, `fieldRegistry`（32 字段逐项分类）。
- `GET /api/admin/v74/finance/analytics`：升级 `task74.finance.v2`，含 DS 供应商成本、`profitability.isComplete`、`dailyTrend`、`monthlyTrend`。
- `GET /api/admin/v74/finance/export?format=csv|json&granularity=summary|daily|monthly`：支持日报/月报/汇总导出。
- `POST /api/admin/v74/users/:id/action`：新增 `membership_grant`（需 2FA 与根保护）。
- `GET /api/admin/v74/audit/ds`：查询 DS 侧 append-only `ds_task74_admin_audit`。

## 三、隔离与跨仓联合验证结果（全部串行执行）

| 仓库 | 检查/测试项 | 结果 | 备注 |
|---|---|---|---|
| DS | `npm run check:pages-config` | PASS | 环境隔离校验通过 |
| DS | `npm run check:db-schema` | PASS | `0001`–`0099` 迁移序列完整 |
| DS | `npm run typecheck` | PASS | `wrangler types` + `tsc` 双配置通过 |
| DS | `npm run lint` | PASS | `0 warnings, 0 errors` (638 files) |
| DS | `npm run build:api` | PASS | Worker 编译成功 |
| DS | `scripts/db/v70-backend-completion.test.mjs` | PASS (1/1) | 并发初始化、墓碑/封禁阻断、ISO 期限、90 天重试不漂移、lookup、单次冲销、配置安全底线、DS 供应商成本聚合、审计列表 |
| DS | `scripts/db/task68-wallet.test.mjs` | PASS (7/7) | 既有共享钱包合同无回归 |
| DS | `scripts/db/task74-adjustments.test.mjs` | PASS (1/1) | 既有人工调账合同无回归 |
| DS | `scripts/db/task74-backend-complete.test.mjs` | PASS (1/1) | 已按阶段三更新配置启用预期并验证安全底线拒写 |
| Aeris | `node --check` (17 modules) + `npm run cf:check` | PASS | Worker Functions 编译成功 |
| Aeris | `npm run build` | PASS | 允许清单打包 `.wrangler/pages-output` 成功 |
| Aeris | `qa/task74/v70-backend-completion.test.mjs` | PASS (2/2) | `parseGiftExpiryMs`、管理员搜索/初始化、预检提示、回执丢失跨设备恢复无重入账、10 字段冲突 `409`、动态配置真实改变套餐价/游客额度/`lockQuote` 倍率且锁住历史订单、DS 成本入账与缺成本置 `null`、日报 CSV 导出 |
| Aeris | `qa/task74/backend-complete.test.mjs` + `qa/task68-wallet.test.mjs` | PASS (5/5) | 既有 Task74 与 Task68 合同无回归 |
| 双仓 | `ds/scripts/db/task74-dual-e2e.test.mjs` | PASS (1/1) | 真实双 D1 跨仓签名联合 E2E（指向当前两工作树） |

## 四、回滚方案

1. **功能开关降级**：如需应急停止动态配置写入或跨仓控制，可在环境中置 `DS_ADMIN_CONTROL_ENABLED="false"`（Aeris 自动降级 `dsStatus: "unavailable"`，不影响普通业务与现有账本）。
2. **动态配置回退**：通过 `POST /api/admin/v74/config/rollback` 生成更高单调版本号恢复历史快照或 `0` 基线（不删除历史、不降低版本号）。
3. **数据库迁移**：`0091`（Aeris）与 `0099`（DS）均为纯新增表与部分唯一索引，未修改任何既有表数据或历史迁移；保留向后兼容，可安全回退应用代码版本而无需破坏性删表。

## 五、尚未满足的外部条件（不得标为生产通过）

1. 本次全部为隔离 D1、合成钱包及专用测试账户验证，**不得**将模拟验收视为生产通过。
2. 正式上线需先按顺序执行加密备份与隔离恢复演练，协调 Astra 完成 `0091`/`0099` 迁移与双仓 `DS_ADMIN_CONTROL_ENABLED` + `DS_ADMIN_CONTROL_SECRET` 配置。
3. DS `recharge.standardBonus888Micros` / `memberBonus888Micros` 已通过 `ds_task74_config_versions` 暴露动态规则读取 helper（`getActiveRechargeBonusRule`），历史固定 `888 -> 112/122` 订单快照约束（`0093` CHECK 触发器）按“历史订单不重定价”保留；如需开放非 112 元的新 888 充值赠额写入 `ds_wallet_orders`，需由 Astra 协同评估后续独立增量迁移重建约束。
4. R2 保护期实际账单成本仍缺 Cloudflare 真实账期单价凭据，继续保持 `protectionPlatformBorne.costMicros: null`。
5. Telegram / Email 真实外部告警投递需生产/预览凭据及授权收件渠道；未配置时诚实记录 `skipped_unconfigured`。
6. Task72 自动物理清理在未满足真实冻结/回执门禁前继续保持关闭；Windows 本机计划任务由 Codex Astra 另行整改。
