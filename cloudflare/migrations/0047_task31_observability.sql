/* Task31: Unified Observability, Tiered Alerts & Public Status Summary */

CREATE TABLE IF NOT EXISTS task31_metadata (
    key TEXT PRIMARY KEY CHECK (length(key) BETWEEN 1 AND 80),
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

INSERT OR IGNORE INTO task31_metadata (key, value, updated_at)
VALUES ('schema_version', 'task31-observability-1', '2026-12-02T00:00:00.000Z');

CREATE TABLE IF NOT EXISTS task31_telemetry_buckets (
    bucket_key TEXT PRIMARY KEY CHECK (length(bucket_key) BETWEEN 1 AND 180),
    bucket_minute TEXT NOT NULL CHECK (length(bucket_minute) BETWEEN 10 AND 32),
    domain TEXT NOT NULL CHECK (domain IN (
        'web_api', 'd1_storage', 'r2_storage', 'auth_sso',
        'finance_sync', 'file_transfer', 'finance_ai',
        'frontend_runtime', 'android_client'
    )),
    stage TEXT NOT NULL DEFAULT 'request' CHECK (length(stage) BETWEEN 1 AND 64),
    status TEXT NOT NULL CHECK (status IN ('ok', 'degraded', 'error')),
    detail_code TEXT NOT NULL DEFAULT '' CHECK (length(detail_code) <= 64),
    sample_count INTEGER NOT NULL DEFAULT 0 CHECK (sample_count >= 0),
    error_count INTEGER NOT NULL DEFAULT 0 CHECK (error_count >= 0),
    total_latency_ms INTEGER NOT NULL DEFAULT 0 CHECK (total_latency_ms >= 0),
    max_latency_ms INTEGER NOT NULL DEFAULT 0 CHECK (max_latency_ms >= 0),
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_task31_buckets_minute
ON task31_telemetry_buckets (bucket_minute DESC, domain, stage);

CREATE TABLE IF NOT EXISTS task31_telemetry_events (
    id TEXT PRIMARY KEY CHECK (length(id) BETWEEN 1 AND 80),
    created_at TEXT NOT NULL,
    bucket_minute TEXT NOT NULL CHECK (length(bucket_minute) BETWEEN 10 AND 32),
    domain TEXT NOT NULL CHECK (domain IN (
        'web_api', 'd1_storage', 'r2_storage', 'auth_sso',
        'finance_sync', 'file_transfer', 'finance_ai',
        'frontend_runtime', 'android_client'
    )),
    stage TEXT NOT NULL DEFAULT 'request' CHECK (length(stage) BETWEEN 1 AND 64),
    severity TEXT NOT NULL CHECK (severity IN ('info', 'warn', 'error', 'critical')),
    error_code TEXT NOT NULL DEFAULT 'ok' CHECK (length(error_code) BETWEEN 1 AND 64),
    platform TEXT NOT NULL DEFAULT 'edge' CHECK (platform IN ('edge', 'web', 'android')),
    route_key TEXT NOT NULL DEFAULT '' CHECK (length(route_key) <= 120),
    http_status INTEGER NOT NULL DEFAULT 0 CHECK (http_status BETWEEN 0 AND 599),
    latency_ms INTEGER NOT NULL DEFAULT 0 CHECK (latency_ms BETWEEN 0 AND 600000),
    request_id TEXT NOT NULL DEFAULT '' CHECK (length(request_id) <= 120),
    app_version TEXT NOT NULL DEFAULT '' CHECK (length(app_version) <= 48),
    summary TEXT NOT NULL DEFAULT '' CHECK (length(summary) <= 200),
    meta_json TEXT NOT NULL DEFAULT '{}' CHECK (length(meta_json) <= 1024),
    account_digest TEXT NOT NULL DEFAULT '' CHECK (length(account_digest) <= 32)
);

CREATE INDEX IF NOT EXISTS idx_task31_events_created
ON task31_telemetry_events (created_at DESC, domain, severity);

CREATE INDEX IF NOT EXISTS idx_task31_events_digest
ON task31_telemetry_events (account_digest, created_at DESC);

CREATE TABLE IF NOT EXISTS task31_alert_rules (
    rule_key TEXT PRIMARY KEY CHECK (length(rule_key) BETWEEN 1 AND 64),
    title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 120),
    domain TEXT NOT NULL,
    metric TEXT NOT NULL,
    threshold_num REAL NOT NULL,
    window_minutes INTEGER NOT NULL CHECK (window_minutes BETWEEN 1 AND 1440),
    severity TEXT NOT NULL CHECK (severity IN ('warn', 'error', 'critical')),
    cooldown_minutes INTEGER NOT NULL CHECK (cooldown_minutes BETWEEN 1 AND 1440),
    enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1)),
    updated_at TEXT NOT NULL
);

INSERT OR IGNORE INTO task31_alert_rules (
    rule_key, title, domain, metric, threshold_num, window_minutes, severity, cooldown_minutes, enabled, updated_at
) VALUES
    ('api_5xx_rate_high', 'API 5xx 错误率过高', 'web_api', 'error_rate_pct', 5.0, 15, 'critical', 30, 1, '2026-12-02T00:00:00.000Z'),
    ('finance_sync_failure_rate', '财务云同步失败率升高', 'finance_sync', 'error_rate_pct', 5.0, 30, 'critical', 20, 1, '2026-12-02T00:00:00.000Z'),
    ('finance_backlog_stalled', '待核实或离线同步积压异常', 'finance_sync', 'backlog_events', 10.0, 60, 'warn', 60, 1, '2026-12-02T00:00:00.000Z'),
    ('d1_probe_slow_or_failed', 'D1 数据库健康异常或高延迟', 'd1_storage', 'error_count', 1.0, 15, 'critical', 15, 1, '2026-12-02T00:00:00.000Z'),
    ('r2_storage_errors', 'R2 对象存储或文件中转异常', 'file_transfer', 'error_rate_pct', 10.0, 30, 'error', 30, 1, '2026-12-02T00:00:00.000Z'),
    ('auth_sso_failure_spike', '登录或 DS SSO 认证失败激增', 'auth_sso', 'error_count', 15.0, 15, 'warn', 30, 1, '2026-12-02T00:00:00.000Z'),
    ('frontend_runtime_errors', '前端运行时异常增加', 'frontend_runtime', 'error_count', 10.0, 30, 'warn', 30, 1, '2026-12-02T00:00:00.000Z');

CREATE TABLE IF NOT EXISTS task31_alert_incidents (
    id TEXT PRIMARY KEY CHECK (length(id) BETWEEN 1 AND 80),
    rule_key TEXT NOT NULL CHECK (length(rule_key) BETWEEN 1 AND 64),
    status TEXT NOT NULL CHECK (status IN ('open', 'acknowledged', 'muted', 'resolved')),
    severity TEXT NOT NULL CHECK (severity IN ('warn', 'error', 'critical')),
    title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 120),
    summary TEXT NOT NULL DEFAULT '' CHECK (length(summary) <= 400),
    observed_value REAL NOT NULL DEFAULT 0,
    threshold_num REAL NOT NULL DEFAULT 0,
    trigger_count INTEGER NOT NULL DEFAULT 1 CHECK (trigger_count >= 1),
    opened_at TEXT NOT NULL,
    last_triggered_at TEXT NOT NULL,
    cooldown_until TEXT NOT NULL,
    acknowledged_at TEXT NOT NULL DEFAULT '',
    acknowledged_by TEXT NOT NULL DEFAULT '',
    resolved_at TEXT NOT NULL DEFAULT '',
    notified_message_id TEXT NOT NULL DEFAULT '',
    recovery_message_id TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL,
    FOREIGN KEY (rule_key) REFERENCES task31_alert_rules(rule_key) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_task31_incidents_rule_status
ON task31_alert_incidents (rule_key, status, last_triggered_at DESC);
