/* Task32: Membership Refund Ledger, Cost Metering, Budget Config & Cost Alerts */

CREATE TABLE IF NOT EXISTS task32_metadata (
    key TEXT PRIMARY KEY CHECK (length(key) BETWEEN 1 AND 80),
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

INSERT OR IGNORE INTO task32_metadata (key, value, updated_at) VALUES
    ('schema_version', 'task32-cost-control-1', '2026-12-03T00:00:00Z'),
    ('pricing_catalog_version', '2026-12-03', '2026-12-03T00:00:00Z');

CREATE TABLE IF NOT EXISTS task32_membership_refunds (
    id TEXT PRIMARY KEY CHECK (length(id) BETWEEN 1 AND 80),
    payment_order_id TEXT NOT NULL UNIQUE,
    user_id TEXT NOT NULL CHECK (length(user_id) BETWEEN 1 AND 80),
    user_membership_id TEXT NOT NULL DEFAULT '' CHECK (length(user_membership_id) <= 80),
    refund_amount_cents INTEGER NOT NULL CHECK (refund_amount_cents >= 0),
    currency TEXT NOT NULL DEFAULT 'CNY' CHECK (currency = 'CNY'),
    reason TEXT NOT NULL DEFAULT '' CHECK (length(reason) <= 500),
    actor_user_id TEXT NOT NULL CHECK (length(actor_user_id) BETWEEN 1 AND 80),
    actor_username TEXT NOT NULL CHECK (length(actor_username) BETWEEN 1 AND 80),
    refunded_at TEXT NOT NULL,
    FOREIGN KEY (payment_order_id) REFERENCES task13_payment_orders(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES task12_users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_task32_refunds_user
ON task32_membership_refunds (user_id, refunded_at DESC);

CREATE TABLE IF NOT EXISTS task32_usage_daily (
    usage_date TEXT NOT NULL CHECK (length(usage_date) = 10),
    service_key TEXT NOT NULL CHECK (service_key IN (
        'workers_ai_finance',
        'workers_ai_task15',
        'tts_azure',
        'tts_cache',
        'r2_ops',
        'email_sending'
    )),
    model_or_op TEXT NOT NULL DEFAULT '' CHECK (length(model_or_op) <= 160),
    call_count INTEGER NOT NULL DEFAULT 0 CHECK (call_count >= 0),
    unit_count INTEGER NOT NULL DEFAULT 0 CHECK (unit_count >= 0),
    input_tokens INTEGER NOT NULL DEFAULT 0 CHECK (input_tokens >= 0),
    output_tokens INTEGER NOT NULL DEFAULT 0 CHECK (output_tokens >= 0),
    neurons REAL NOT NULL DEFAULT 0 CHECK (neurons >= 0),
    bytes_total INTEGER NOT NULL DEFAULT 0 CHECK (bytes_total >= 0),
    updated_at TEXT NOT NULL,
    PRIMARY KEY (usage_date, service_key, model_or_op)
);

CREATE INDEX IF NOT EXISTS idx_task32_usage_date
ON task32_usage_daily (usage_date DESC, service_key);

CREATE TABLE IF NOT EXISTS task32_budget_configs (
    budget_key TEXT PRIMARY KEY CHECK (budget_key IN (
        'aeris_total_monthly',
        'aeris_ai_monthly',
        'aeris_r2_monthly',
        'aeris_d1_monthly'
    )),
    label TEXT NOT NULL CHECK (length(label) BETWEEN 1 AND 80),
    scope TEXT NOT NULL DEFAULT 'aeris_product' CHECK (scope = 'aeris_product'),
    monthly_limit_usd REAL CHECK (monthly_limit_usd IS NULL OR monthly_limit_usd >= 0),
    warn_pct INTEGER NOT NULL DEFAULT 80 CHECK (warn_pct BETWEEN 1 AND 100),
    critical_pct INTEGER NOT NULL DEFAULT 100 CHECK (critical_pct BETWEEN 1 AND 200),
    overage_policy TEXT NOT NULL DEFAULT 'alert_only'
        CHECK (overage_policy IN ('alert_only', 'throttle_nonessential_ai')),
    enabled INTEGER NOT NULL DEFAULT 0 CHECK (enabled IN (0, 1)),
    notes TEXT NOT NULL DEFAULT '' CHECK (length(notes) <= 500),
    updated_by TEXT NOT NULL DEFAULT '' CHECK (length(updated_by) <= 80),
    updated_at TEXT NOT NULL
);

INSERT OR IGNORE INTO task32_budget_configs (
    budget_key, label, scope, monthly_limit_usd, warn_pct, critical_pct, overage_policy, enabled, notes, updated_by, updated_at
) VALUES
    ('aeris_total_monthly', 'Aeris 产品月度总预算', 'aeris_product', NULL, 80, 100, 'alert_only', 0, '未配置强制月度上限；仅统计真实用量与参考估算成本，独立于 DS / CI / GCB。', 'system', '2026-12-03T00:00:00Z'),
    ('aeris_ai_monthly', 'Workers AI 月度预算', 'aeris_product', NULL, 80, 100, 'alert_only', 0, '保留 P06 与 Task15 既有日/月调用上限及免费 Neurons 额度。', 'system', '2026-12-03T00:00:00Z'),
    ('aeris_r2_monthly', 'R2 对象存储月度预算', 'aeris_product', NULL, 80, 100, 'alert_only', 0, '仅统计 Aeris 专属 R2 桶与文件分享/传输/语音缓存业务。', 'system', '2026-12-03T00:00:00Z'),
    ('aeris_d1_monthly', 'D1 数据库月度预算', 'aeris_product', NULL, 80, 100, 'alert_only', 0, '仅统计 Aeris 专属 D1 库，不影响核心记账与账户登录。', 'system', '2026-12-03T00:00:00Z');

CREATE TABLE IF NOT EXISTS task32_cost_audit_logs (
    id TEXT PRIMARY KEY CHECK (length(id) BETWEEN 1 AND 80),
    actor_user_id TEXT NOT NULL CHECK (length(actor_user_id) BETWEEN 1 AND 80),
    actor_username TEXT NOT NULL CHECK (length(actor_username) BETWEEN 1 AND 80),
    action TEXT NOT NULL CHECK (length(action) BETWEEN 1 AND 80),
    target_key TEXT NOT NULL DEFAULT '' CHECK (length(target_key) <= 80),
    before_json TEXT NOT NULL DEFAULT '{}' CHECK (length(before_json) <= 4000),
    after_json TEXT NOT NULL DEFAULT '{}' CHECK (length(after_json) <= 4000),
    note TEXT NOT NULL DEFAULT '' CHECK (length(note) <= 500),
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_task32_cost_audit_created
ON task32_cost_audit_logs (created_at DESC, id DESC);

INSERT OR IGNORE INTO task31_alert_rules (
    rule_key, title, domain, metric, threshold_num, window_minutes, severity, cooldown_minutes, enabled, updated_at
) VALUES
    ('cost_budget_warning', 'Aeris 月度成本接近已配置预算阈值', 'cost_control', 'budget_utilization_pct', 80.0, 60, 'warn', 360, 1, '2026-12-03T00:00:00.000Z'),
    ('cost_budget_exceeded', 'Aeris 月度成本已达到或超过已配置预算', 'cost_control', 'budget_utilization_pct', 100.0, 60, 'critical', 180, 1, '2026-12-03T00:00:00.000Z');
