# Aeris V6.3 — P0 财务记账专项修复 & Task31 可观测性/状态页验收报告

- **工作分支**: `hydrogen/task31-observability-finance-fix`（基线 `origin/main` `382adf6cd5bdb2ef2aaf930cda7a5033778bd834`）
- **Asset Release**: `20261202-aeris-t31p0`（由 `20261201-aeris-p9-final-v1` 轮换，34 个前端文件，品牌资产零改动）
- **基线保护**: Production D1/R2 未修改；旧工作树与 Android Stable `1.3.41/54` 未覆盖；`FINANCE_AI_ENABLED` 保持关闭

---

## 一、Part A：P0 财务记账故障根因与修复

### 1.1 基础通知记账与 CNY 默认币种失效

- **已核实根因**:
  1. `AndroidPaymentRecognitionHook.identityReviewReason()` 对所有缺少 `MessagingStyle` `messageIdentity` 且正文无单号的通知统一返回 `identity_unproven_notification`，导致主用户空间常见微信支付/支付宝/银行入账通知无法自动入账。
  2. `AndroidPaymentRecognitionHook.outcomeFor()` 仅在 `flushDetailed()` 之后才受 60 秒节流限制异步拉取账户默认币种，冷启动/监听重启或 Web 端刚保存 `CNY` 后首条通知会回落为 `null`/`XXX`。
  3. `CurrencyDecision.nonMoneyMeta` 中的日期正则 `[0-9]{2,4}[年/.-][0-9]{1,2}(?:[月/.-][0-9]{1,2}日?)?` 将带小数点的裸金额（如银行通知 `"消费已扣款34.50"` 中的 `34.50`）误判为日期并清除，导致退化为 `currency_amount_unproven`。
- **实际修复**:
  - `android/app/src/main/java/uk/thewyj/app/task21/payment/AndroidPaymentRecognitionHook.kt`: 仅对非主用户空间（`sourceUid`）或非已知支付应用/短信维持身份复核；主空间已知支付应用与银行通知允许基于明确完成证据自动入账。解析前若未缓存修订版本（`CurrencyRuntimePreferences.hasRevision()`），同步预热默认币种并支持 `force` 强制刷新。
  - `android/app/src/main/java/uk/thewyj/app/finance/CurrencyDecision.kt` & `CurrencyReferenceRepository.kt`: 修复 `nonMoneyMeta` 将点分日期限定为三段 `[0-9]{2,4}\.[0-9]{1,2}\.[0-9]{1,2}`，彻底保留 `34.50` 等小数金额，同时保持日期/卡号/时间/多金额歧义拦截。
  - `android/app/src/main/java/uk/thewyj/app/task21/ThewyjNotificationListenerService.kt`、`MainActivity.kt`、`WebRoutePolicy.kt`、`ThewyjWebView.kt`、`js/finance/app.js`: 增加监听器重连与同步前强制币种刷新，新增 `thewyj://payment/currency-updated` 桥接路由确保 Web 保存默认币种后即时同步到 Android 缓存。

### 1.2 Android 无障碍服务已授权但识别失效

- **已核实根因**:
  1. `ThewyjPaymentAccessibilityService.onAccessibilityEvent()` 对每次 `TYPE_WINDOW_CONTENT_CHANGED` 无条件调用 `pageEvidenceEpoch.invalidate()`，持续打断节点树解析与 MLKit OCR，并迅速耗尽 Room `PaymentPersistedScanBudget` 8 次扫描配额。
  2. `ThewyjPaymentAccessibilityService.apply()` 在微信缺失 `providerReference`（`sourceInstanceUncertain = true`）场景下，对已生效的 `EnrichmentOutcome.Applied` 仍继续重试直至超时报错。
  3. 缺少精细状态模型与瞬态系统浮层（`rootInActiveWindow` 短暂切换）容错，导致界面长期误显示需重新授权。
- **实际修复**:
  - `android/app/src/main/java/uk/thewyj/app/task21/payment/PaymentAccessibilityStatus.kt`: 新增显式 7 态识别模型 `RecognitionPhase`（`UNAUTHORIZED`、`AUTHORIZED_DISCONNECTED`、`CONNECTED_IDLE`、`RECOGNIZING`、`RECOGNITION_SUCCEEDED`、`NO_EVIDENCE_OR_NOT_PAYMENT`、`RUNTIME_ERROR`）。
  - `android/app/src/main/java/uk/thewyj/app/task21/payment/ThewyjPaymentAccessibilityService.kt`: 仅在窗口切换（`TYPE_WINDOW_STATE_CHANGED` / `TYPE_WINDOWS_CHANGED`）时失效证据代际；`EnrichmentOutcome.Applied` 立即收敛；通过 `paymentWindow()` 在系统浮层下回退到已知支付包窗口；严格保留已有包范围与 `ticket` 门禁，未扩大任何采集范围。
  - `android/app/src/main/java/uk/thewyj/app/core/permission/AppPermissions.kt`、`PermissionCenter.kt`、`PermissionCenterScreen.kt`、`ThewyjApp.kt`: 依据 7 态区分“已授权但未连接/断连恢复”与“未授权”，已授权时不重复提示重新授权。

### 1.3 所有财务记录（含待核实）云同步与历史补传

- **已核实根因**:
  1. `NotificationCaptureCoordinator.onNotification()` 在存在 `identityReviewReason`（如 `currency_review_required`）时跳过 `enqueuePendingHint()`，导致待核实记录只停留在本地 `UNPARSED`/Room 队列。
  2. `PaymentHintSync.publishEnrichment()` 遇到非空 `identityReviewReason` 直接放弃上传，且 `sync()` 仅补推 `ENRICHMENT_VERIFIED`，阻止了 `FINANCE_PENDING_CONFIRMATION` 上传云端。
  3. `functions/_lib/task21-hints.mjs` 在初始上传 `"XXX"` 币种随后解析为 `"CNY"` 时抛出 `409 currency_evidence_conflict`，阻碍状态升级。
  4. `LocalPaymentLedger.recover()` 只扫描已入账表，未扫描 `ATTENTION_STATES` 待核实记录，且未校验 `CanonicalPendingCache.closedIds()` 墓碑集合。
- **实际修复**:
  - `android/app/src/main/java/uk/thewyj/app/task21/NotificationCaptureCoordinator.kt` & `NotificationIngestClient.kt`: 非终态/待核实识别统一入 `OfflineNotificationQueue` `/api/notification/hints`，并在合并离线操作时用明确币种升级 `"XXX"`。
  - `android/app/src/main/java/uk/thewyj/app/task21/payment/PaymentHintSync.kt` & `PaymentSyncWorker.kt` & `ThewyjApplication.kt`: 支持 `FINANCE_PENDING_CONFIRMATION` 候选与无障碍/OCR 补全记录增量上传；引入基于 `NetworkType.CONNECTED` 的 WorkManager 恢复任务（`PaymentSyncWorker`），断网重启联网后自动追赶补传。
  - `android/app/src/main/java/uk/thewyj/app/task21/payment/CanonicalPendingCache.kt` & `LocalPaymentLedger.kt`: 在 `recover()` 中增加历史未同步待核实记录扫描与 `enqueuePendingRecordForCloudSync()`，先核对 `closedIds()` 墓碑防复活，不按金额/时间模糊合并。
  - `android/app/src/main/java/uk/thewyj/app/ui/PaymentVerificationScreen.kt` & `NotificationHubScreen.kt`: 业务状态（待核实 / 已入账）与同步状态（已保存至本机，等待同步 / 已同步至云端 / 同步失败，等待重试）完全独立展示。
  - `functions/_lib/task21-hints.mjs`: 允许 `"XXX"` 候选升级为确认币种，并在 `autoBookVerifiedHint()` 中显式阻断带复核原因记录误转正。

---

## 二、Part B：Task31 可观测性、告警与公开 `/status` 状态页

### 2.1 数据模型与迁移

- `cloudflare/migrations/0047_task31_observability.sql`（纯增量 DDL）:
  - `task31_metadata`: 架构版本与上次清理游标。
  - `task31_telemetry_buckets`: 分钟级域/阶段聚合桶（`bucket_key` 主键 upsert，避免正常请求写放大）。
  - `task31_telemetry_events`: 有界脱敏异常与阶段失败事件日志（`severity IN ('info','warn','error','critical')`，仅保存归一化错误码、脱敏路由模板与安全标量元数据）。
  - `task31_alert_rules`: 预置 7 条 SLO 规则（API 5xx 错误率、财务云同步失败率、待核实/离线积压、D1 异常/慢探针、R2/文件中转错误率、Auth/SSO 异常激增、前端运行时错误）。
  - `task31_alert_incidents`: 告警生命周期（`open` / `acknowledged` / `muted` / `resolved`）、冷却期与恢复消息关联。

### 2.2 后端服务、隐私脱敏与告警去重

- `functions/_lib/task31-model.mjs` & `task31-service.mjs` & `task31-api.mjs`:
  - **严格脱敏口径**: 拒绝并剥离任何 `body`/`text`/`title`/`merchant`/`amount`/`cookie`/`token`/`secret`/`screenshot` 字段；正则擦除 `Bearer` token、邮箱、11–19 位长数字串（卡号/手机号）。
  - **分段追踪**: 统一覆盖 `web_api`、`d1_storage`、`r2_storage`、`auth_sso`、`finance_sync`（7 细分阶段：`notification_capture`、`currency_resolve`、`accessibility_scan`、`local_persist`、`cloud_upload`、`cloud_receipt`、`cross_client_sync`）、`file_transfer`、`finance_ai`（正确反映 `paused` 门禁状态）、`frontend_runtime`、`android_client`。
  - **真实探针**: 实时执行 D1 `sqlite_master` 核心表与延迟探针、R2 `WYJ_STORAGE` 绑定与读探针、`FINANCE_AI_ENABLED` 开关核验。
  - **告警去重与恢复**: 冷却期内重复触发仅递增 `trigger_count`；首次触发写入仅限活跃管理员可见的 `admin_messages`（`single`/`multiple` 范围，绝不广播给普通用户）；指标回落低于阈值时自动关闭告警并发送 `[已恢复]` 通知。
  - **保留清理**: `runRetentionCleanup()` 清理超出保留窗口（默认异常事件 14 天、分钟桶 30 天）的历史运维记录。
  - **路由接入**: 在 `functions/api/[[path]].js` 接入 `GET /api/observability/public`、`POST /api/observability/client-events`、`GET /api/admin/observability/overview`、`POST /api/admin/observability/alerts/evaluate`、`POST /api/admin/observability/alerts/action`、`POST /api/admin/observability/retention/cleanup`（严格 `resolveTask12Account` + `isAdminAccount` RBAC 与 `SENSITIVE_ADMIN_ACTIONS` 审计）。

### 2.3 前端 `/status` 状态页、后台诊断面板与客户端采集

- `index.html`、`public-experience.css`、`js/core/router.js`、`android/.../WebRoutePolicy.kt`、`app.js`、`js/core/observability.js`、`js/admin/observability.js`:
  - 新增公开 `/status` 路由及侧边栏入口，展示整体可用性、1 小时 SLO、7 个核心组件健康状态与公开活跃通告。
  - 在 `#adminPanel` 新增「可观测诊断」页签（`#adminObservabilityTab`），支持时间窗口切换（1h / 24h / 7d）、财务同步 7 阶段分布表、告警确认/静默/手动恢复及日志保留清理触发。
  - 安装 `installClientTelemetryReporter()` 捕获前端未捕获异常/Promise 拒绝（30s 去重与每分钟 12 条上限）并严格脱敏上报。
  - Android 端新增 `FinanceTelemetry.kt` 异步非阻塞上报脱敏后的 `cross_client_sync` 阶段结果与 `queue_depth`。

---

## 三、自动化验证与环境范围说明

以下验证均在**本次最终代码修改后**实际执行并观察到完整通过结果：

| 验证项 | 执行命令 / 范围 | 实际结果 | 环境类型 |
| :--- | :--- | :--- | :--- |
| Task31 D1/R2 可观测与告警测试 | `node local-backend/test_task31_observability_js.mjs` | **PASS**（6/6 组：公开脱敏摘要、管理员 RBAC、客户端上报脱敏、API 埋点、告警去重/恢复/通知隔离、保留清理） | 本地 Miniflare D1 + R2 |
| Task21 Pending Hints | `node local-backend/test_task21_hints_js.mjs` | **PASS**（含 `"XXX"` -> `"CNY"` 币种升级与待核实收敛） | 本地 Miniflare D1 |
| Task21 通知归档与账本收敛 | `npm run test:task21-notification` | **PASS** | 本地 Miniflare D1 |
| Task21 会员与支付映射 | `npm run test:task21-payment` | **PASS** | 本地 Miniflare D1 |
| Aeris State Consistency | `npm run test:aeris-state` | **PASS**（13/13 态一致性 + 候选状态 + 本地账本测试） | 本地 Node Test + Miniflare |
| Task16 财务核心 | `npm run test:task16` | **PASS**（11 项 Miniflare/D1 + 9 项 Python 迁移单测） | 本地 Miniflare D1 + Python |
| Task17 / Task18 / Task22 / Task25 / Task27 / Task30 / Task26 | 逐项串行执行 | **全部 PASS** | 本地 Miniflare D1 |
| DS SSO Provider | `npm run test:ds-sso` | **PASS**（Worker 构建 + 29/29 用例通过） | 本地 Miniflare D1 |
| 本地 Wrangler D1 迁移 | `npx wrangler d1 migrations apply WYJ_DB --local --config wrangler.local.jsonc --persist-to .wrangler/state` | **PASS**（`0001`–`0047` 全部应用成功） | 本地 Wrangler SQLite |
| 静态构建与边界门禁 | `cf:check`、`check_js_module_graph.mjs`、`check_storage_contract.mjs`、`check_task15_cloud_only.mjs`、`stage_pages_deploy.mjs`、`test_stage_pages_deploy.mjs` | **全部 PASS**（69 模块/128 依赖无环、31 存储键族、209 云端路由、28/28 staging 安全检验） | 本地静态门禁 |
| Android 全量单测 + Lint + 构建 | `.\gradlew.bat :app:testDebugUnitTest :app:lintDebug :app:assembleDebug :app:assembleDebugAndroidTest --no-daemon` | **PASS**（**838 tests, 0 failures, 0 skipped**, 耗时 `3m40.92s`；含新增 `FinanceP0RepairRegressionTest` 3/3 通过） | Android Robolectric + Debug APK |
| Headless 浏览器 UI E2E | 检查 `playwright` | **NOT_TESTED**（工作区 `node_modules` 未安装 `playwright`，未虚构浏览器测试结果） | — |
| Samsung SM-S9360 (Android 16) 真机验收 | `adb devices -l` 检测到设备 `R5CY22MEHJN` 在线 | **NOT_TESTED**（遵循约束未擅自修改真机权限/数据/覆盖 Stable `1.3.41/54` 或发起真实支付） | 待后续授权集中真机联调 |
| Production / Hosted Preview 远端发布 | 未执行远端迁移或 `pages deploy` | **NOT_RUN**（按基线约束保持远端环境零改动） | — |

---

## 四、Samsung Galaxy S25+（SM-S9360、Android 16）集中真机验收清单

后续授权安装隔离测试包并连接测试账户 + 隔离 Preview 数据库后，建议按下列步骤逐一验收：

1. **基础通知与 CNY 币种识别**: 在 Web `/finance` 设置默认币种 `CNY`，验证 Android 端即时刷新且微信支付/银行通知（含无单号、带时间/尾号、裸数字 `"34.50"`）自动入账 `CNY`，明确外币（如 `USD 50.00`）不被 `CNY` 覆盖；失败/未完成通知（如 `"付款失败 ¥88.00"`）不自动入账。
2. **无障碍 7 态识别与断连恢复**: 开启无障碍授权，确认权限中心不再反复提示授权；停用/重连服务后分别核对「已授权但服务未连接」与「服务已连接」准确展示；打开微信支付/支付宝账单完成页确认 OCR/无障碍识别与单笔去重。
3. **待核实记录全面云同步与跨端收敛**: 断网制造带待核实/已入账记录 -> 重启联网后确认 `PaymentSyncWorker` 自动补传 -> 在 Web `/finance` 查询到同一待核实记录 -> Web 确认后验证 Android 端收敛 -> Android 端忽略后验证不会被旧设备重复复活，且历史遗留本机未同步待核实记录安全补传。
4. **Task31 监控与 `/status`**: 在隔离 Preview 打开 `/status` 核对组件状态；用管理员账号打开 `/admin` ->「可观测诊断」核对 7 个财务同步阶段指标；用普通账号请求 `/api/admin/observability/overview` 确认返回 `403`。

---

## 五、独立回滚方案

- **Part A（财务 P0 修复）独立回滚**:
  - 仅回退 Part A 修改的 Kotlin 文件（`AndroidPaymentRecognitionHook.kt`、`CurrencyDecision.kt`、`CurrencyReferenceRepository.kt`、`ThewyjPaymentAccessibilityService.kt`、`PaymentAccessibilityStatus.kt`、`NotificationCaptureCoordinator.kt`、`NotificationIngestClient.kt`、`PaymentHintSync.kt`、`PaymentSyncWorker.kt`、`LocalPaymentLedger.kt`、`CanonicalPendingCache.kt`、`MainActivity.kt`、`ThewyjApplication.kt`、`ThewyjNotificationListenerService.kt`、`AppPermissions.kt`、`PermissionCenter.kt`、`PermissionCenterScreen.kt`、`PaymentVerificationScreen.kt`、`NotificationHubScreen.kt`、`ThewyjApp.kt`、`ThewyjWebView.kt`、`WebRoutePolicy.kt`）与 `functions/_lib/task21-hints.mjs`、`js/finance/app.js` 即可完整还原 Part A，不影响 `0047_task31_observability.sql` 及 `/status` 监控能力。
- **Part B（Task31 可观测性与状态页）独立回滚**:
  - 移除 `functions/api/[[path]].js` 中的 `handleTask31Request` 与 `recordApiRequestTelemetry` 调用，还原 `index.html`、`app.js`、`public-experience.css`、`js/core/router.js`、`WebRoutePolicy.kt`、`PaymentHintSync.kt` 中 `FinanceTelemetry` 调用，并停用 `task31_alert_rules`（`UPDATE task31_alert_rules SET enabled = 0`）。`0047_task31_observability.sql` 为纯增量新表，无需破坏性删表即可零风险停用，完全不影响 Part A 财务修复。

---

## 六、资源与进程清理记录（Aeris Resource Guard）

- **重型任务清单（严格串行执行，零并发重叠）**:
  1. Android Gradle 定向单测 (`:app:testDebugUnitTest --tests ...`) -> 完成并退出
  2. 13 项 Node/Miniflare 后端回归链 (`task-836`，串行顺序执行) -> 完成并退出
  3. Wrangler 本地 D1 迁移 (`npx wrangler d1 migrations apply ... --local`) -> 完成并退出
  4. `npm run test:task26` 回归套件 (`task-872`) -> 完成并退出
  5. Android Gradle 全量构建与测试 (`:app:testDebugUnitTest :app:lintDebug :app:assembleDebug :app:assembleDebugAndroidTest --no-daemon`) -> 完成并退出
- **后台进程清理**: 会话内所有命令均使用 `--no-daemon` 或自清理 `mf.dispose()`；调用 `adb kill-server` 清理端口 `5037` 上临时启动的 ADB 守护进程，且 `manage_task list` 确认无遗留后台任务。
