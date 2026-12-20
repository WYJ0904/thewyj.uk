# Task75 × Task74 运维后台对接合同

> 本文档定义 Task75（备份与灾难恢复）向 Task74（运营后台后端与 Codex UI）提供的只读脱敏数据与告警事件合同。Task75 不重复开发 Task74 后端路由，不修改 `0087`/`0098` 迁移，不包含任何 UI/CSS 代码。

## 一、遥测摘要结构 (`task75.task74_telemetry.v1`)

由 `py -3 -B scripts/task75/ops_cli.py task74-export --ds <ds_path> --format json` 或 Python `alerts.build_task74_telemetry(...)` 生成。

| 字段 | 类型 | 说明 |
|---|---|---|
| `schema` | string | 固定 `"task75.task74_telemetry.v1"` |
| `generatedAt` | number | Unix 秒 |
| `overallStatus` | `"HEALTHY" \| "REVIEW" \| "ALERT"` | 存在 `critical`/`error` 异常为 `ALERT`；仅 `warn` 为 `REVIEW` |
| `lastSuccessBackupAt` | number \| null | 最近一次双端（R2 + Drive）共同验证通过的时间（Unix 秒） |
| `lastSuccessCaptureAt` | number \| null | 最近一次双端验证备份的采集时间（Unix 秒） |
| `lastFailureAt` | number \| null | 最近一次失败时间戳 |
| `destinations.R2` | object | `{ status, lastAttemptAt, storedBytes, lastIsolatedAt, lastRtoSeconds, lastRpoSeconds, authStatus, bucket, prefix }` |
| `destinations.Drive` | object | `{ status, lastAttemptAt, storedBytes, lastIsolatedAt, lastRtoSeconds, lastRpoSeconds, authStatus, authReady }` |
| `destinations.parityStatus` | string | `"PARITY_OK" \| "DIFF_DETECTED" \| "STORE_UNAVAILABLE" \| "UNKNOWN"` |
| `financeCheckpoint` | object | `{ activePresent, pendingPresent, lastCaptureAt, segments, overdue, pendingFailed }` |
| `coverage` | object | `{ migrationHead, normalRetentionDays: 30, financeRetentionDays: 180, autoCleanupEnabled, cleanupFailedReceipts }` |
| `lastDrill` | object | `{ pairedOldestAt, overdue, R2, Drive }` |
| `anomalies` | array | `[{ dedupKey, code, severity, summary }]`（已脱敏，不含密钥/完整摘要/Drive ID） |
| `promotion` | boolean | 恒为 `false` |

## 二、Task74 告警中心事件映射 (`sourceDomain: "backup_dr"`)

由 `ops_cli.py task74-export --events` 或 `alerts.to_task74_alert_events(telemetry)` 输出，直接对齐 `task74_alert_events` 表与 `task74-alerts.mjs`：

- `dedupKey`：`task75:<code>`（例如 `task75:no_paired_receipt`、`task75:backup_overdue`、`task75:backup_failed`、`task75:drive_auth_missing`、`task75:store_parity_diff`、`task75:finance_checkpoint_failed`、`task75:finance_checkpoint_overdue`、`task75:drill_overdue`、`task75:retention_cleanup_anomaly`、`task75:key_rotation_due`、`task75:scheduler_crash_recovered`）
- `sourceDomain`：`"backup_dr"`
- `severity`：`"info" | "warn" | "error" | "critical"`
- `status`：`"open"`
- `title` / `summary`：已脱敏（自动清除 `Bearer`、64 位十六进制摘要、36+ 长串）

## 三、三渠道投递状态语义

`alerts.dispatch_alert(...)` 对齐 Task74 约定：
- `in_app`：写入受控队列文件后返回 `sent`；未提供路径返回 `skipped_unconfigured`
- `telegram`：需要 `TASK44_TELEGRAM_BOT_TOKEN` 与 `TASK75_ALERT_TELEGRAM_CHAT_ID`；缺失时返回 `skipped_unconfigured`
- `email`：需要 `TASK75_ALERT_EMAIL_TO` 与注入的 `email_sender`；缺失时返回 `skipped_unconfigured`
- **禁止**在未实际发出时伪造 `sent`

## 四、脱敏报告导出

`ops_cli.py task74-export --format json|csv|markdown`：
- CSV 自动中和 `=`, `+`, `-`, `@`, `\t`, `\r` 公式注入前缀。
- 所有格式均不含明文密钥、生产令牌、完整 64-hex 快照 ID、Drive 文件 ID 或用户 PII。
