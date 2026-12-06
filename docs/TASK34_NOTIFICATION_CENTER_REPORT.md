# Aeris V6.3 — Task34 统一系统通知与用户消息中心交付报告

- **任务代号**：Task34（Aeris V6.3）
- **开发分支**：`hydrogen/task34-notification-center`
- **基线提交**：`d8322a80967acd1121244045b50161448de83daa`（`origin/main`）
- **发布版本**：Web `v2026.12.07.1`（`ASSET_RELEASE = 20261207-aeris-task34`），Android Native 保持 `1.3.44 / 57` 零改动向后兼容
- **数据库迁移**：`cloudflare/migrations/0051_task34_notification_center.sql`

---

## 一、Part A — 现有通知能力审计与缺项矩阵

| 领域 / 既有 Task | 已有可靠实现（本轮直接复用） | 审计发现缺项 | Task34 解决方案 |
| --- | --- | --- | --- |
| Task18 站内消息 (`admin_messages`, `admin_message_recipients`, `admin_message_receipts`) | 管理员定向单人/多人/全员发送、广播 vs 个人收件箱、`requires_confirmation`、幂等键与 XSS 防护 | 缺乏用户侧统一业务分类（`category`）、优先级（`priority`）、动作跳转路由、用户归档/软删除与内部告警标识隔离 | 扩展 `admin_messages` 与 `admin_message_receipts`；新增 `action_route` 站内白名单校验与 `is_internal_alert` 标记 |
| Task27 安全中心与收件箱 (`task27_notifications`, `GET /api/notifications`) | `task27_notifications` 事件去重键（`event_key`）、安全事件记录、阅读/全部已读挑战 | 登录新会话、登出全部、限流等部分事件未进入个人收件箱；无分类筛选、日期分组、偏好表与投递补偿重试 | 新增 `functions/_lib/task34-notifications.mjs`，对接全部安全事件、投递失败队列与新设备/会话登录检测 |
| Task21 Android 通知链路 | `RechargeReviewInbox.kt` (`GET /api/notifications?type=ds_recharge_review`)；本地 Room 存储第三方原始通知归档 | Android 第三方应用原始通知正文不得混入系统消息模型，也不得破坏 `ds_recharge_review` 字段契约 | 严格保持 Android Room 原文与云端系统通知隔离；保留 `source: "security"`, `type: "ds_recharge_review"`, `review_url` 响应 |
| Task13 / Task32 会员系统 | `expireMemberships`、支付订单开通/续费/拒绝/退款、管理员授权与权益校验 | 会员状态变更仅写数据库，未系统性向用户发送开通/续费/即将到期/正式到期/退款/撤销通知 | 接入所有会员事件；`evaluateMembershipExpiryNotices` 按 7 天窗口提醒且严格排除永久会员与 `super_admin` |
| Task29 备份与恢复 & Task30 隐私 | Task29 备份恢复执行事件；Task30 数据目录与一键账户安全删除 | 备份预检/恢复/隐私同意撤回未纳入用户统一通知中心分类、偏好开关与 Task30 删除清单 | 路由至 `emitSystemNotification`（尊重 `backup_notices` 偏好，失败/回滚保持必达），并将 `task34_*` 纳入 Task30 清理目录 |
| Task31 可观测性与状态页 | `task31_alert_incidents`、`admin_messages (request_id='task31-alert')`、公开 `/status` 汇总 | 缺少管理员内部诊断告警与面向普通用户的脱敏服务中断/恢复通知之清晰分层 | 将 `task31-alert` 标记 `is_internal_alert=1` 仅管理员可见；仅映射公开服务故障为脱敏用户通知（排除 `cost_budget_*` 与内部堆栈） |
| Task33 离线队列与恢复 | `aerisOfflineDrafts:v1`、`aeris-offline-outbox-v1`、`message_receipt` 离线回执排队 | 收件箱单条已读 (`notification_read`) 在断网/5xx 时无离线排队与多标签页协同 | 在 `ALLOWED_OUTBOX_KINDS` 注册 `notification_read`，接入 `BroadcastChannel('aeris-notification-sync')` 同步未读数 |

---

## 二、Part B — 系统消息事件与渠道清单

| 分类 (`category`) | 事件标识 (`source_event`) | 触发源 | 优先级 | 上下文入口 | 可退订 (`pref_key`) |
| --- | --- | --- | --- | --- | --- |
| `security` | `new_session_login`, `password_changed`, `password_reset`, `password_recovered`, `email_changed`, `mfa_enabled`, `mfa_disabled`, `mfa_changed`, `mfa_recovered`, `recovery_used`, `recovery_regenerated`, `session_revoked`, `refresh_reuse`, `logout_all`, `admin_force_logout`, `login_rate_limited`, `admin_ban_changed`, `privacy_consent_revoked`, `privacy_erasure_*`, `privacy_account_erased` | Task12 / Task20 / Task27 / Task30 | `normal` / `high` / `urgent`（建议类 `low`） | `/account#security` | 不可关闭（必要安全通知） |
| `membership` | `membership_activated`, `membership_renewed`, `membership_expiring`, `membership_expired`, `membership_refunded`, `membership_revoked`, `entitlement_updated`, `payment_order_rejected`, `ds_recharge_review` | Task13 / Task32 / DS | `normal` / `high` | `/recharge` / `/account#membership` / `ds.thewyj.uk/admin` | `membership_expiring` 受 `membership_expiry` 控制 |
| `sync` | `sync_stalled_hints`, `sync_outbox_failed`, `sync_recovered` | Task21 长期未核实 / Task33 客户端连续失败与恢复 | `normal` / `high` | `/finance` / `/account#sync` | 受 `sync_alerts` 控制 |
| `backup` | `backup_export_created`, `backup_restore_prechecked`, `backup_restore_completed`, `backup_restore_failed`, `backup_restore_rolled_back` | Task29 备份与恢复服务 | `low` / `normal` / `high` | `/account#data` | 成功/预检受 `backup_notices` 控制；失败与回滚强制保留 |
| `system` | `service_incident`, `service_recovered`, `system_notice`, 管理员发送的公告与收件箱消息 | Task18 / Task31 公开服务事件 | `low` ~ `urgent` | `/status` 或白名单路由 | 常规公告受 `system_announcements` 控制 |

---

## 三、Part C — 数据模型、已读状态与可靠性设计

1. **数据库扩展（`0051_task34_notification_center.sql`）**：
   - `task27_notifications`：增量增加 `category`, `priority`, `source_event`, `action_route`, `action_label`, `expires_at`, `archived_at`, `deleted_at`, `updated_at` 与复合索引 `idx_task27_notifications_user_list`、`idx_task27_notifications_expires`。
   - `admin_messages` & `admin_message_receipts`：增加 `category`, `priority`, `action_route`, `action_label`, `is_internal_alert` 与收件人级 `archived_at`, `deleted_at`。
   - `task34_notification_preferences`：保存用户可选类别偏好与可选邮件开关。
   - `task34_notification_deliveries`：记录事件去重投递状态（`delivered` / `pending` / `failed` / `skipped_pref`）、重试次数及载荷快照，配合 `/api/admin/notifications/overview`、`/api/admin/notifications/retry` 与 `task30-retention-worker.mjs` 定时补偿。
   - 通过 `hasTask34(db)` 检查 `task12_metadata.task34_schema_version === '1'`，向后兼容预 `0051` 测试与灰度升级。
2. **权威已读、离线恢复与防刷屏**：
   - 服务端为权威已读状态源；支持单条标记已读、预览计数 + 二次确认全部标记已读、归档、移出归档与软删除（未确认的 `requires_confirmation` 消息禁止删除，返回 409）。
   - 浏览器断网或服务端 5xx 时，已读操作加入 `offlineOutbox`（`kind: "notification_read"`），界面诚实显示 `待联网同步` 徽标与离线缓存提示，绝不伪造云端已确认；联网后自动重放并广播收敛。
   - 通过 `BroadcastChannel('aeris-notification-sync')`（Node 环境安全 `.unref?.()` 防止阻塞进程退出）实现同源多标签页未读计数与列表实时联动。
   - 相同事件通过 `(user_id, event_key)` 原子去重（`ON CONFLICT DO NOTHING` 并准确返回实际 `changes` 判断是否去重）；敏感字段（Token/Secret/Cookie/Password/Bearer）进入通知前统一正则脱敏 `[已脱敏]`。

---

## 四、Part D — 通知偏好与隐私权限边界

- 整合进既有账户设置「外观与偏好」面板（`#accountNotificationPrefsSection`），无重复设置页。
- **必要 vs 可选严格分离**：服务端接口 `POST /api/notifications/preferences` 仅允许修改 `membership_expiry`, `sync_alerts`, `backup_notices`, `system_announcements`, `email_optional_enabled`，任何修改锁定安全策略的请求均被拒绝（HTTP 400）；邮件服务 (`email-service.mjs`) 对可选业务邮件先校验 `isOptionalEmailAllowed`。
- **渠道如实标注**：站内消息中心与已验证邮箱可选通知明确显示状态；Web Push 明确标注「当前未启用且不强迫授权」，不擅自弹窗索要浏览器推送权限。
- **权限与隐私隔离**：跨账户单条已读/归档/删除返回 `404`；普通用户访问 `/api/admin/notifications/*` 返回 `403`；管理员诊断视图仅暴露聚合计数与脱敏状态元信息，严禁调阅普通用户私密通知正文。

---

## 五、Part E — 产品级 UI/UX 设计落实

充分借鉴 Apple（分级分组、iOS 设置卡片列表与分段控件）、Samsung One UI（移动端底部弹窗手势条与 44px+ 触控热区）、ChatGPT/OpenAI（克制灰阶语义体系 `Design System 2.0` 与明暗高对比度）以及 Cloudflare Dashboard（运营投递状态指标条与事件分类筛选项）：
- **全局入口复用**：顶栏铃铛 `#notificationBellBtn`、未读徽章 `#notificationUnreadCount` 与账户菜单入口 `#menuNotificationBadge` 保持状态同步，首屏非阻塞异步刷新。
- **主从响应式消息中心**：桌面/平板（≥768px）采用左列表 + 右详情双栏架构，按「今天 / 昨天 / 更早」日期分组，配置 SVG 分类色标、优先级胶囊、快捷已读/确认按钮与唯一主业务入口 CTA；移动端（<768px）自动切换为列表 <-> 详情带返回条的单页视图，兼容 320px 极窄视口无横向溢出。
- **真实截图证据**（保存于 `docs/task34/screenshots/`）：
  - [desktop-1440-light-inbox.png](task34/screenshots/desktop-1440-light-inbox.png)
  - [desktop-1440-dark-inbox.png](task34/screenshots/desktop-1440-dark-inbox.png)
  - [desktop-1440-offline-queue.png](task34/screenshots/desktop-1440-offline-queue.png)
  - [desktop-1440-light-prefs.png](task34/screenshots/desktop-1440-light-prefs.png)
  - [desktop-1440-admin-messages.png](task34/screenshots/desktop-1440-admin-messages.png)
  - [desktop-1440-dark-admin-messages.png](task34/screenshots/desktop-1440-dark-admin-messages.png)
  - [tablet-768-light-inbox.png](task34/screenshots/tablet-768-light-inbox.png)
  - [mobile-390-light-inbox.png](task34/screenshots/mobile-390-light-inbox.png)
  - [mobile-390-detail.png](task34/screenshots/mobile-390-detail.png)
  - [mobile-390-dark-inbox.png](task34/screenshots/mobile-390-dark-inbox.png)
  - [mobile-320-light-inbox.png](task34/screenshots/mobile-320-light-inbox.png)

---

## 六、本地与 CI 验证汇总

- `node local-backend/test_task34_notification_center_js.mjs`：通过（覆盖 `0051` 与预 `0051` 降级、永久会员/所有者免到期提醒、新会话登录去重、凭据脱敏、Task31 内部告警隔离、客户端同步去重、偏好锁定与跳过、投递队列重试恢复、跨账户 404/403 隔离、全部已读/归档/删除/过期清理与 Android `ds_recharge_review` 契约）。
- `node qa/task34/notification-center-browser.mjs`：通过（6 项端到端用例、11 种标准与极窄视口 × 亮暗主题共 20 次无溢出布局检查、11 张真实截图与 `BroadcastChannel` + 离线队列同步收敛验证，详见 [browser-acceptance.json](task34/browser-acceptance.json)）。
- 回归通过套件：`check_js_module_graph`（70 文件 / 127 导入）、`check_storage_contract`（36 族）、`sw-install.test.mjs`（20/20）、`test_static.py`（31/31）、`repository_audit.py`（2791 文件）、`functional_audit_gate.py`、`cf:check`、`pages:stage`、`test_stage_pages_deploy.mjs`（28/28）、`test:task18`（8 组）、`test:task27`（33 组）、`test:task27:owner`、`test:task27:login-guard`（9 项）、`test:task27:upgrade`（11 项）、`test_task27_web_notification_js.mjs`（8 组）、`test_task31_observability_js.mjs`（8 组）、`test_task32_cost_and_membership_js.mjs`（9 组）、`test_task33_offline_recovery_js.mjs`（7 组）、`test:task29`（7 组）、`test:task30`（10 项）、`test_task13_d1_js.mjs`（17 项）、`test_task12_d1_js.mjs`（15 项）、`test_task20_d1_js.mjs`（18 项）、`test_task21_notification_js.mjs`、`qa/p0-login-persistence/browser.mjs`（12 项）。
- 既有一项前置差异记录：`qa/task27/web-notification-browser.mjs`（未纳入 Core CI）仍断言 Task33 之前的旧文案 `'未保存'`，而 `main` 基线 Task33 已将其升级为 `'将在联网后自动同步'`；`qa/task33/offline-recovery-browser.mjs` 末尾升级后退出重登步骤在 Windows 本地跑出一次超时（Core CI 的 Task33 单元测试已通过）。
- Hosted Preview（`wyj-cloud-preview` 已执行 `0051` ✅）：公开接口 `/api/status`、`/api/policies`、`/api/observability/public` 与静态资源 200，受保护接口 `/api/health`、`/api/notifications`、`/api/notifications/preferences`、`/api/admin/notifications/overview` 未鉴权均 fail-closed 返回 401。

---

## 七、Aeris Resource Guard 资源与进程管理报告

- **主要重型任务**：Miniflare D1/R2 集成套件及无头 Chrome/CDP 浏览器验收套件（`test_task34_notification_center_js`、`qa/task34/notification-center-browser`、各 Task 回归集）。
- **并发策略**：严格串行执行，每次最多运行 1 组重型浏览器或 Miniflare 集成测试，前一进程退出及清理完成后再启动下一组。
- **进程与后台任务清理**：所有由本任务启动的 Chrome CDP 子进程、临时用户目录、HTTP 夹具服务器与 Miniflare worker 均在 `finally` 块中完成定向终止与回收，无宽泛按名称强杀进程，任务结束前确认无本任务残留后台进程或定时器。
