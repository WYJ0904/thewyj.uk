# Aeris V6.3 — P0 财务记账专项修复 & Task31 可观测性/状态页最终验收报告

- **工作分支**: `hydrogen/task31-observability-finance-fix`（基线 `origin/main` `382adf6cd5bdb2ef2aaf930cda7a5033778bd834`）
- **PR #192**: `https://github.com/WYJ0904/thewyj.uk/pull/192`
- **Asset Release**: `20261202-aeris-t31p0`（品牌资产字节未变更）
- **历史发布约束核对**:
  - 严格遵守 `AGENTS.md` 边界：旧 Android Hotfix 分支/工作树保持暂停与隔离，未混合合并；`FINANCE_AI_ENABLED` 保持关闭（`paused`）；Task 26 保持 `CLOSED_WITH_OWNER_WAIVER`；未触碰/覆盖真机现有 Android Stable `1.3.41/54`。
  - 仅在所有者明确授权范围内执行 Task31 + Finance P0 PR #192 合并、Web Production 迁移部署与后续独立 Android `1.3.42 / 55` 签名发布。

---

## 一、Part A：P0 财务记账专项修复根因与改动

### 1.1 基础通知记账与 CNY 默认币种失效

- **已核实根因**:
  1. `AndroidPaymentRecognitionHook.identityReviewReason()` 对缺少 `MessagingStyle` `messageIdentity` 且正文无单号的主用户空间通知返回 `identity_unproven_notification`，阻断常规微信支付/支付宝/银行入账通知自动记账。
  2. `AndroidPaymentRecognitionHook.outcomeFor()` 仅在 `flushDetailed()` 之后受 60 秒节流限制异步刷新账户默认币种，冷启动或 Web 刚保存 `CNY` 后首条通知易落空。
  3. `CurrencyDecision.nonMoneyMeta` 点分日期正则错误匹配两段小数裸金额（如 `"消费已扣款34.50"` 中的 `34.50`），导致退化为 `currency_amount_unproven`。
- **实际修复**:
  - `android/app/src/main/java/uk/thewyj/app/task21/payment/AndroidPaymentRecognitionHook.kt`: 保持非主用户空间（`sourceUid`）与非可信包名校验；主空间已知支付应用与银行通知基于明确完成证据自动入账；冷启动或缺失修订版本时预热/强制刷新默认币种。
  - `android/app/src/main/java/uk/thewyj/app/finance/CurrencyDecision.kt` & `CurrencyReferenceRepository.kt`: 点分日期正则限定三段 `[0-9]{2,4}\.[0-9]{1,2}\.[0-9]{1,2}`，保留 `34.50` 等小数金额并维持日期/卡号/时间/多金额歧义拦截及外币显式保护。
  - `ThewyjNotificationListenerService.kt`、`MainActivity.kt`、`WebRoutePolicy.kt`、`ThewyjWebView.kt`、`js/finance/app.js`: 新增监听重连刷新与 `thewyj://payment/currency-updated` 桥接。

### 1.2 Android 无障碍服务已授权但识别失效

- **已核实根因**:
  1. `ThewyjPaymentAccessibilityService.onAccessibilityEvent()` 对每次 `TYPE_WINDOW_CONTENT_CHANGED` 无条件失效 `pageEvidenceEpoch`，不断打断节点解析/OCR 并耗尽 `PaymentPersistedScanBudget` 8 次配额。
  2. 微信缺少 `providerReference` 时对已生效的 `EnrichmentOutcome.Applied` 仍继续重试直至超时。
  3. 缺少 7 态识别模型与瞬态系统浮层回退。
- **实际修复**:
  - `PaymentAccessibilityStatus.kt`、`ThewyjPaymentAccessibilityService.kt`、`AppPermissions.kt`、`PermissionCenter.kt`、`PermissionCenterScreen.kt`、`ThewyjApp.kt`: 新增 7 态 `RecognitionPhase`，仅窗口切换失效证据代际，`EnrichmentOutcome.Applied` 立即收敛，已授权不重复催促授权，严格保留既有包范围与扫描门禁。

### 1.3 所有财务记录（含待核实）云同步、历史补传与 Worker 阻塞修复

- **已核实根因**:
  1. `NotificationCaptureCoordinator.onNotification()` 与 `PaymentHintSync.publishEnrichment()` 遇到非空 `identityReviewReason` 跳过上传/补传，导致 `FINANCE_PENDING_CONFIRMATION` 滞留本机。
  2. `functions/_lib/task21-hints.mjs` 在 `"XXX"` -> `"CNY"` 升级时返回 `409 currency_evidence_conflict`。
  3. `LocalPaymentLedger.recover()` 未扫描 `ATTENTION_STATES` 且未校验 `CanonicalPendingCache.closedIds()`。
  4. **真机实测新发现**: `OfflineNotificationQueue` 保留达 `MAX_UPLOAD_ATTEMPTS`（5 次）永久拒绝条目供 UI 展示，`PaymentSyncWorker` 直接统计总 `flush.pending` 导致在只剩永久拒绝项时无限 `Result.retry()`。
- **实际修复**:
  - `NotificationCaptureCoordinator.kt`、`NotificationIngestClient.kt`、`PaymentHintSync.kt`、`PaymentSyncWorker.kt`、`LocalPaymentLedger.kt`、`CanonicalPendingCache.kt`、`PaymentVerificationScreen.kt`、`NotificationHubScreen.kt`、`functions/_lib/task21-hints.mjs`: 实现待核实全量云同步、WorkManager 联网追赶、历史未同步补传与墓碑防复活、业务/同步状态分离展示，并在 `PaymentSyncWorker.shouldRetryFlush()` 中扣除 `flush.rejected.size` 避免永久拒绝条目导致无限重试。

---

## 二、Part B：Task31 可观测性、告警与公开 `/status` 状态页

- **增量迁移 (`cloudflare/migrations/0047_task31_observability.sql`)**: 新增 `task31_metadata`、`task31_telemetry_buckets`、`task31_telemetry_events`、`task31_alert_rules`（7 条 SLO 规则）、`task31_alert_incidents`。
- **隐私脱敏与分段追踪 (`functions/_lib/task31-model.mjs`, `task31-service.mjs`, `task31-api.mjs`)**: 剥离敏感字段（`body`/`text`/`title`/`merchant`/`amount`/`cookie`/`token`/`secret`/`screenshot`），擦除长数字串/邮箱/Token；覆盖财务同步 7 阶段与实时 D1/R2/`FINANCE_AI_ENABLED=paused` 探针。
- **无人值守告警评价、委派管理员投递与 Cron 兜底**:
  - 通过原子租约 `claimMetadataLease` + `scheduleUnattendedMaintenance` 在 `recordTelemetry`、`recordClientEvents`、`GET /api/observability/public` 中 via `waitUntil` 自动触发 `evaluateAlerts(..., { triggerRecovery: true })` 与 24h 保留清理。
  - 复用 `cloudflare/task30-retention-worker.mjs` 与 `wrangler.task30-retention.jsonc`（`*/15 * * * *` 调度，不改动 Task30 原有隐私清理逻辑），确保零 HTTP 访问期间仍执行告警评估、恢复与日志保留清理。
  - 修复 `dispatchAdminAlertMessage` 查询，通过 `LEFT JOIN task18_admin_roles` 同时投递给主管理员与委派管理员，严格限定仅活跃管理员可见，不向普通用户广播。
- **前端与端上采集**: 公开 `/status` 页、管理员「可观测诊断」面板（`/admin` RBAC 保护）、前端去重异常上报及 Android `FinanceTelemetry.kt`。

---

## 三、完整验收结论（严格区分实测通过与所有者豁免项）

### 3.1 已完成并验证通过项（`PASS`）

| 验证项 | 验证范围与观察输出 | 环境 |
| :--- | :--- | :--- |
| GitHub Native CI（Run `47031600796`, SHA `d7a28162e7d461fda44c4632f7ea18931e37ebaa`） | `Android unit, lint and APK`、`JavaScript and static site checks`、`Browser flow (application)`、`Cloud-only browser, canonical session and toolbox`、`Python syntax and unittest`（Ubuntu & Windows）、`Pages build and publish allowlist`、`Sensitive files and static naming`、`Cloudflare Pages` **全部 PASS** | GitHub Actions |
| 本地后端 / Task31 / 浏览器 / 静态门禁 | `node local-backend/test_task31_observability_js.mjs`（8/8 组含无人值守 `waitUntil`、委派管理员投递、0 HTTP Cron 兜底）、`node local-backend/test_task31_browser_e2e_js.mjs`（4/4 Playwright `/status` + `/admin` RBAC + 移动端 + `/finance` 同步展示）、`npm run test:task30`（10/10）、`npm run cf:check`、`check_js_module_graph.mjs`（69 文件/126 依赖）、`check_task15_cloud_only.mjs`（209 路由）、`repository_audit.py`（2739 文件）**全部 PASS** | 本地 Miniflare D1/R2 + Chromium |
| Android 单元回归、Lint 与 Room 迁移兼容 | `.\gradlew.bat :app:testDebugUnitTest :app:lintDebug --no-daemon`：**122 个测试套件、840 项单元测试（含 `CurrencyCloseoutHistoryTest` / `CurrencyLedgerMigrationTest` / `CurrencyReviewMigrationTest` Room Schema 14→18 升级测试及 `FinanceP0RepairRegressionTest`）0 失败、0 跳过；Lint BUILD SUCCESSFUL** | Robolectric + JDK 21 |
| Hosted Preview 无人值守告警与恢复 | 部署 `https://bfebd2b4.thewyj-uk.pages.dev` 与 `thewyj-task30-retention-preview`（`*/15 * * * *`）；零手动 `/alerts/evaluate` 调用下，`POST /api/observability/client-events` 自动打开 `r2_storage_errors` 并投递至 `task18-preview-owner` 与 `t31_preview_admin`，清除误差后 `GET /api/observability/public` 自动收敛至 `overall_status = operational` | Cloudflare Preview (`wyj-cloud-preview`) |
| Samsung SM-S9360 硬件 OCR 实测 | `PaymentOcrDeviceProbeTest` 调用手机端 `MlKitOcrEngine` 解析合成微信账单截图：**`OK (1 test)`（`0.321s`）**，输出 `amountMinor=2680 agreed=true confidence=820`，临时文件已清理 | SM-S9360 (`R5CY22MEHJN`, Android 16) |
| Samsung SM-S9360 财务 P0 + 云同步 + WorkManager 闭环 | `Task31FinanceP0DeviceAcceptanceTest` 对接 `https://bfebd2b4.thewyj-uk.pages.dev`：**`OK (2 tests)`（`145.604s`）**，验证 7 状态模型、`PaymentPageEvidenceEpoch`、`USD <-> CNY` 同步、无单号微信 `¥34.00`、裸小数 `34.50`、外币 `USD 50.00` 保护、失败交易拦截、非主 UID 隔离、多源去重、真实 HTTPS 上传（8 项上传，5 笔入账验证）与零重复、Web 确认收敛、历史补传与墓碑防复活、断网 `503` 后 OS `WorkManager` 追赶成功（`workerCatchup=synced`）、多账号隔离、Task31 Android 遥测上报与零 PII 泄漏（`PII_LEAKS: []`） | SM-S9360 + `wyj-cloud-preview` |
| WebView `/status` 与 `/finance` 初始真机检视 | 通过 `uk.thewyj.app.debug` WebView CDP（`https://7f0dcdc2.thewyj-uk.pages.dev` 基线）验证 `/status`（8 张组件卡片、`sw=384, iw=384` 无横向溢出）与 `/finance`（`展示币种：CNY`、`0 项本地修改正在同步`）正常渲染 | SM-S9360 Android WebView |

### 3.2 所有者明确豁免项（`NOT_TESTED / WAIVED_BY_OWNER`）

以下真机手工场景由项目所有者于 2026-12-03 明确确认跳过，**不计为 PASS**：

- **真实微信 / 支付宝客户端已支付账单详情页识别**: `NOT_TESTED / WAIVED_BY_OWNER`（未连接真实支付 App 界面抓取节点或实景截图；真实界面排版依赖离线单测及上述 SM-S9360 合成账单 MlKit 硬件探测）。
- **真机系统「受限设置 → 无障碍服务」手工开启与断连/重连操作**: `NOT_TESTED / WAIVED_BY_OWNER`（7 态模型、`PermissionCenter` 状态读取及 `PaymentPageEvidenceEpoch` 已在 SM-S9360 通过，系统无障碍手工开关未实操）。
- **`bfebd2b4` 更新包 WebView CDP 二次复核**: `NOT_TESTED / WAIVED_BY_OWNER`（`MainActivity` WebView 检视在 `7f0dcdc2` 完成，`bfebd2b4` 仅通过端到端 Android 单元测试与 Hosted Preview Playwright 复验）。
- **真机覆盖安装现有 Stable `1.3.41/54` 的手工升级体验**: `NOT_TESTED / WAIVED_BY_OWNER`（签名证书 SHA-256 连续性与 Room 14→18 自动迁移已通过自动化校验，未向手机覆盖安装或改动现有 Stable）。

---

## 四、独立回滚方案

1. **Production Web Pages 回滚**:
   - 部署前正式线上 Pages 部署 ID 为 `98bfb7d9-844d-4167-a503-88fd4a5b3b92`（`382adf6`）。如需紧急回退前端/Functions，可在 Cloudflare Pages 控制台或 Wrangler 将 `98bfb7d9-844d-4167-a503-88fd4a5b3b92` 设为当前 Production 部署。
2. **Production Cron Worker (`thewyj-task30-retention-production`) 回滚**:
   - 部署前 Production Cron Worker 版本 ID 为 `8062ea5e-ea50-46d0-bd28-b2557c1ceb3d`（`2026-11-18T10:14:56.295Z`）。回滚该版本或还原 `cloudflare/task30-retention-worker.mjs` 与 `wrangler.task30-retention.jsonc` 即可恢复原 Task30 单一清理逻辑。
3. **Production D1 (`wyj-cloud-production`) 迁移与数据安全边界**:
   - `0047_task31_observability.sql` 为纯增量 DDL，仅创建 `task31_*` 新表，不修改任何业务/财务/账户旧表；部署前已记录 Time Travel 书签 `00002027-0000009a-00005136-052d44db4262bbb5a985419122964721`（`2026-12-03T08:05:25Z`）。严禁为回滚 Task31 对生产库执行破坏性全库回档或删表；仅需 `UPDATE task31_alert_rules SET enabled = 0` 并回退 Pages/Cron 部署即可无损隔离 Task31，保留业务写入与 Part A 财务修复。
4. **Part A（财务 P0 修复）与 Android 版本回滚**:
   - 若仅 Part A 出现异常，可独立回退 `task21`/`finance` 修复文件及 `functions/_lib/task21-hints.mjs`；R2 上既有的 `app/android/thewyj-android-1.3.41.apk`（`dec1a789ca082ff8848cf5e0d21f8f4e5e99d66fdaf7367eb9f62a9a1f7accfa`）保持不可变留存，随时可将 `wrangler.jsonc` / `release-metadata.json` 指针切回，但禁止对已升级设备执行降级安装。

---

## 五、资源与后台进程清理记录（Aeris Resource Guard）

- **执行模式**: 所有 Gradle 编译/单测/APK 构建、Miniflare D1/R2 套件、Playwright 浏览器测试、Cloudflare `wrangler` 远端部署与 ADB 硬件测试均**严格串行执行**，无重型并发重叠。
- **数据与环境清理**: 真机实测产生的 Preview 合成财务流水与钻演告警已清理；无后台常驻子进程或未关闭调试守护留存；未编造任何未测量的 CPU/内存占用数值。
