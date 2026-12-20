"""Task75 alert center, Task74 ops telemetry contract, and redacted report exporter.

Honest delivery semantics:
- When Telegram / email credentials are missing, records `skipped_unconfigured`.
  Never fabricates `sent`.
- All exported events and reports redact tokens, raw secrets, full 64-hex vault IDs,
  and Drive identifiers, matching Task74 `task74-alerts.mjs` conventions.
"""

from __future__ import annotations

import csv
import io
import json
import os
import re
import time
import urllib.request
from pathlib import Path

from vault import encode

SEVERITY_RANK = {"info": 1, "warn": 2, "error": 3, "critical": 4}
VALID_CHANNELS = ("in_app", "telegram", "email")
SOURCE_DOMAIN = "backup_dr"


def sanitize_text(value: object, *, limit: int = 360) -> str:
    text = str(value or "")
    text = re.sub(r"Bearer\s+[A-Za-z0-9._-]+", "[REDACTED_TOKEN]", text, flags=re.IGNORECASE)
    text = re.sub(r"\b[a-f0-9]{64}\b", "[REDACTED_DIGEST]", text)
    text = re.sub(r"[A-Za-z0-9_-]{36,}", "[REDACTED]", text)
    return text[:limit]


def _csv_safe(value: object) -> str:
    text = "" if value is None else str(value)
    if text and text[0] in ("=", "+", "-", "@", "\t", "\r"):
        return "'" + text
    return text


def build_task74_telemetry(
    health_summary: dict,
    *,
    drive_auth: dict,
    r2_config: dict,
    parity_status: str = "UNKNOWN",
    finance_status: dict | None = None,
    cleanup_stats: dict | None = None,
    scheduler_status: dict | None = None,
    key_rotation_due: bool = False,
    migration_head: dict | None = None,
    now: float | None = None,
) -> dict:
    """Build the sanitized telemetry payload consumed by Task74 operations backend."""
    at = time.time() if now is None else now
    issues = list(health_summary.get("issues") or [])
    anomalies: list[dict] = []

    def add_anomaly(code: str, severity: str, summary: str) -> None:
        anomalies.append({
            "dedupKey": f"task75:{code.lower()}",
            "code": code,
            "severity": severity,
            "summary": sanitize_text(summary),
        })

    if "NO_PAIRED_RECEIPT" in issues:
        add_anomaly("NO_PAIRED_RECEIPT", "critical", "No paired R2+Drive verified backup receipt found.")
    if "DAILY_OVERDUE" in issues:
        add_anomaly("BACKUP_OVERDUE", "error", "Paired daily backup is older than 24 hours.")
    if "FAILURE_AFTER_VERIFICATION" in issues or "CHECK_LATEST_ATTEMPT" in issues:
        add_anomaly("BACKUP_FAILED", "error", "Recent backup failure or unverified latest attempt requires review.")
    if "CHECK_DRILLS" in issues:
        add_anomaly("DRILL_OVERDUE", "warn", "Paired isolated recovery drill is missing or older than 14 days.")
    if not drive_auth.get("ready"):
        add_anomaly("DRIVE_AUTH_MISSING", "warn", drive_auth.get("gap") or "Drive unattended auth missing.")
    if not r2_config.get("ready"):
        add_anomaly("R2_POLICY_VIOLATION", "critical", r2_config.get("gap") or "R2 configuration violates policy.")
    if parity_status in ("DIFF_DETECTED", "STORE_UNAVAILABLE"):
        add_anomaly("STORE_PARITY_DIFF", "error", f"Dual-cloud parity check returned {parity_status}.")

    fin = finance_status or {}
    if fin.get("pendingFailed"):
        add_anomaly("FINANCE_CHECKPOINT_FAILED", "critical", "Pending hourly finance checkpoint failed replication.")
    if fin.get("overdue"):
        add_anomaly("FINANCE_CHECKPOINT_OVERDUE", "error", "Hourly finance checkpoint is overdue.")

    cln = cleanup_stats or {}
    if cln.get("failedReceipts", 0) > 0 or cln.get("partialFailedPlans", 0) > 0:
        add_anomaly("RETENTION_CLEANUP_ANOMALY", "error", "Retention cleanup has failed or partial-failed receipts.")

    sch = scheduler_status or {}
    if sch.get("interruptedJobs", 0) > 0:
        add_anomaly("SCHEDULER_CRASH_RECOVERED", "warn", "Scheduler detected interrupted job(s) ready to resume.")

    if key_rotation_due:
        add_anomaly("KEY_ROTATION_DUE", "warn", "Active backup encryption key generation is due for rotation.")

    latest_attempt = health_summary.get("latestAttempt") or {}
    last_isolated = health_summary.get("lastIsolated") or {}

    def dest_view(name: str, extra: dict) -> dict:
        att = latest_attempt.get(name) or {}
        iso = last_isolated.get(name) or {}
        return {
            "status": att.get("result") or "UNKNOWN",
            "lastAttemptAt": att.get("at"),
            "storedBytes": att.get("stored"),
            "lastIsolatedAt": iso.get("at"),
            "lastRtoSeconds": iso.get("rtoSeconds"),
            "lastRpoSeconds": iso.get("rpoSeconds"),
            **extra,
        }

    return {
        "schema": "task75.task74_telemetry.v1",
        "generatedAt": at,
        "overallStatus": "ALERT" if any(a["severity"] in ("critical", "error") for a in anomalies) else (
            "REVIEW" if anomalies else "HEALTHY"
        ),
        "lastSuccessBackupAt": health_summary.get("pairedVerifiedAt"),
        "lastSuccessCaptureAt": health_summary.get("pairedCapture"),
        "lastFailureAt": health_summary.get("lastFailure"),
        "destinations": {
            "R2": dest_view("R2", {
                "authStatus": r2_config.get("status"),
                "bucket": r2_config.get("bucket"),
                "prefix": r2_config.get("prefix"),
            }),
            "Drive": dest_view("Drive", {
                "authStatus": drive_auth.get("status"),
                "authReady": bool(drive_auth.get("ready")),
            }),
            "parityStatus": parity_status,
        },
        "financeCheckpoint": {
            "activePresent": bool(fin.get("activePresent")),
            "pendingPresent": bool(fin.get("pendingPresent")),
            "lastCaptureAt": fin.get("lastCaptureAt"),
            "segments": fin.get("segments"),
            "overdue": bool(fin.get("overdue")),
            "pendingFailed": bool(fin.get("pendingFailed")),
        },
        "coverage": {
            "migrationHead": migration_head,
            "normalRetentionDays": 30,
            "financeRetentionDays": 180,
            "autoCleanupEnabled": bool(cln.get("autoCleanupEnabled", False)),
            "cleanupFailedReceipts": cln.get("failedReceipts", 0),
        },
        "lastDrill": {
            "pairedOldestAt": health_summary.get("pairedDrillOldestAt"),
            "overdue": "CHECK_DRILLS" in issues,
            "R2": last_isolated.get("R2"),
            "Drive": last_isolated.get("Drive"),
        },
        "anomalies": anomalies,
        "promotion": False,
    }


def to_task74_alert_events(telemetry: dict) -> list[dict]:
    """Convert telemetry anomalies into Task74 `task74_alert_events` shape."""
    now = telemetry["generatedAt"]
    events = []
    for item in telemetry.get("anomalies", []):
        events.append({
            "dedupKey": item["dedupKey"],
            "sourceDomain": SOURCE_DOMAIN,
            "severity": item["severity"],
            "status": "open",
            "title": sanitize_text(f"Task75 DR: {item['code']}", limit=120),
            "summary": sanitize_text(item["summary"]),
            "observedAt": now,
        })
    return events


def dispatch_alert(
    event: dict,
    *,
    channels: tuple[str, ...] = VALID_CHANNELS,
    env: dict[str, str] | None = None,
    in_app_log: Path | None = None,
    transport=None,
    email_sender=None,
) -> list[dict]:
    """Deliver a single sanitized alert event with honest unconfigured reporting."""
    source = os.environ if env is None else env
    results = []
    text = f"[{event['severity'].upper()}] {sanitize_text(event['title'])}\n{sanitize_text(event['summary'])}"

    for channel in channels:
        if channel not in VALID_CHANNELS:
            continue
        if channel == "in_app":
            if in_app_log is None:
                results.append({"channel": "in_app", "status": "skipped_unconfigured", "errorCode": "NO_QUEUE_PATH"})
                continue
            in_app_log.parent.mkdir(parents=True, exist_ok=True)
            with in_app_log.open("ab") as handle:
                sanitized = dict(
                    event,
                    title=sanitize_text(event.get("title"), limit=120),
                    summary=sanitize_text(event.get("summary")),
                )
                handle.write(encode(sanitized) + b"\n")
            results.append({"channel": "in_app", "status": "sent", "errorCode": None})
            continue

        if channel == "telegram":
            bot_token = source.get("TASK44_TELEGRAM_BOT_TOKEN", "").strip()
            chat_id = source.get("TASK75_ALERT_TELEGRAM_CHAT_ID", "").strip()
            if not bot_token or not chat_id:
                results.append({
                    "channel": "telegram",
                    "status": "skipped_unconfigured",
                    "errorCode": "MISSING_TELEGRAM_CREDENTIALS",
                })
                continue
            try:
                body = json.dumps({"chat_id": chat_id, "text": text}).encode("utf-8")
                if transport is not None:
                    ok = transport(f"https://api.telegram.org/bot{bot_token}/sendMessage", body)
                    results.append({
                        "channel": "telegram",
                        "status": "sent" if ok else "failed",
                        "errorCode": None if ok else "TRANSPORT_REJECTED",
                    })
                else:
                    req = urllib.request.Request(
                        f"https://api.telegram.org/bot{bot_token}/sendMessage",
                        data=body,
                        headers={"Content-Type": "application/json"},
                        method="POST",
                    )
                    with urllib.request.urlopen(req, timeout=15) as resp:
                        ok = 200 <= resp.status < 300
                    results.append({
                        "channel": "telegram",
                        "status": "sent" if ok else "failed",
                        "errorCode": None if ok else f"HTTP_{resp.status}",
                    })
            except Exception as exc:  # noqa: BLE001
                results.append({"channel": "telegram", "status": "failed", "errorCode": type(exc).__name__})
            continue

        if channel == "email":
            recipient = source.get("TASK75_ALERT_EMAIL_TO", "").strip()
            if not recipient or email_sender is None:
                results.append({
                    "channel": "email",
                    "status": "skipped_unconfigured",
                    "errorCode": "MISSING_EMAIL_CREDENTIALS",
                })
                continue
            try:
                email_sender(to=recipient, subject=sanitize_text(event["title"], limit=120), body=text)
                results.append({"channel": "email", "status": "sent", "errorCode": None})
            except Exception as exc:  # noqa: BLE001
                results.append({"channel": "email", "status": "failed", "errorCode": type(exc).__name__})

    return results


def export_redacted_report(telemetry: dict, *, fmt: str = "json") -> str:
    """Export a sanitized operational report as JSON, CSV, or Markdown."""
    if fmt == "json":
        return json.dumps(telemetry, indent=2, ensure_ascii=False, allow_nan=False)
    if fmt == "csv":
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow(["code", "severity", "dedupKey", "summary"])
        for a in telemetry.get("anomalies", []):
            writer.writerow([_csv_safe(a["code"]), _csv_safe(a["severity"]),
                             _csv_safe(a["dedupKey"]), _csv_safe(a["summary"])])
        if not telemetry.get("anomalies"):
            writer.writerow(["NONE", "info", "task75:healthy", "No active backup or DR anomalies."])
        return buf.getvalue()
    if fmt == "markdown":
        lines = [
            "# Task75 Backup & DR Operational Report (Redacted)",
            "",
            f"- Overall status: `{telemetry['overallStatus']}`",
            f"- Last paired backup verified: `{telemetry['lastSuccessBackupAt']}`",
            f"- R2 status: `{telemetry['destinations']['R2']['status']}`",
            f"- Drive status: `{telemetry['destinations']['Drive']['status']}` (auth: `{telemetry['destinations']['Drive']['authStatus']}`)",
            f"- Parity status: `{telemetry['destinations']['parityStatus']}`",
            f"- Auto cleanup enabled: `{telemetry['coverage']['autoCleanupEnabled']}`",
            f"- Promotion allowed: `{telemetry['promotion']}`",
            "",
            "## Anomalies",
            "",
        ]
        if not telemetry.get("anomalies"):
            lines.append("- None")
        else:
            for a in telemetry["anomalies"]:
                lines.append(f"- **[{a['severity'].upper()}] {a['code']}**: {a['summary']}")
        return "\n".join(lines) + "\n"
    raise ValueError(f"unsupported export format: {fmt}")
