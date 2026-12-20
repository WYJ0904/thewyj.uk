"""Unified Task75 operations & automation CLI (read-only/isolated defaults).

Does not alter existing `run.py` or `health.py` entry points and never writes to
production D1/R2 or enables auto-cleanup by default.
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import time
from pathlib import Path

from alerts import (
    build_task74_telemetry,
    export_redacted_report,
    to_task74_alert_events,
)
from cleanup import auto_cleanup_enabled, cleanup_summary
from dual_cloud import check_drive_auth, check_r2_config
from health import summary as health_summary
from key_manager import (
    build_recovery_manifest,
    default_provider,
    load_manifest,
    rotate_generation,
    rotation_due,
)
from scheduler import scheduler_status
from schema_registry import build_pair_manifest


def _vault_dir() -> Path:
    return Path(os.environ.get("LOCALAPPDATA", ".")) / "AerisVault"


def _load_health(vault_dir: Path) -> dict:
    audit_path = vault_dir / "audit.jsonl"
    if not audit_path.exists():
        return {"status": "UNKNOWN", "issues": ["AUDIT_UNAVAILABLE"], "promotion": False}
    try:
        with audit_path.open(encoding="utf-8") as stream:
            return health_summary(stream, time.time())
    except Exception:
        return {"status": "UNKNOWN", "issues": ["AUDIT_UNAVAILABLE"], "promotion": False}


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Task75 automation & Task74 telemetry CLI")
    sub = parser.add_subparsers(dest="command", required=True)

    sub.add_parser("drive-auth", help="Inspect unattended Google Drive auth readiness")
    sub.add_parser("r2-config", help="Validate private R2 bucket/prefix policy")

    p_schema = sub.add_parser("schema-manifest", help="Emit dynamic Aeris+DS migration manifest")
    p_schema.add_argument("--aeris", type=Path, default=Path(__file__).resolve().parents[2])
    p_schema.add_argument("--ds", type=Path, required=True)

    p_t74 = sub.add_parser("task74-export", help="Build sanitized Task74 telemetry/alert report")
    p_t74.add_argument("--format", choices=("json", "csv", "markdown"), default="json")
    p_t74.add_argument("--events", action="store_true", help="Emit Task74 alert event list instead")
    p_t74.add_argument("--ds", type=Path, default=None)

    p_sched = sub.add_parser("scheduler-status", help="Inspect scheduler job states and due windows")
    p_sched.add_argument("--db", type=Path, default=None)

    sub.add_parser("key-status", help="Inspect key generation metadata (no plaintext keys)")
    sub.add_parser("key-rotate", help="Create a new key generation and mark previous retiring")

    p_rec = sub.add_parser("recovery-manifest", help="Generate secret-free recovery material manifest")
    p_rec.add_argument("--root", default=None)
    p_rec.add_argument("--ds", type=Path, default=None)

    args = parser.parse_args(argv)
    vdir = _vault_dir()

    if args.command == "drive-auth":
        out = check_drive_auth()
        print(json.dumps(out, indent=2, ensure_ascii=False))
        return 0 if out["ready"] else 1

    if args.command == "r2-config":
        out = check_r2_config()
        print(json.dumps(out, indent=2, ensure_ascii=False))
        return 0 if out["ready"] else 1

    if args.command == "schema-manifest":
        out = build_pair_manifest(args.aeris, args.ds)
        print(json.dumps(out, indent=2, ensure_ascii=False))
        return 0

    if args.command == "scheduler-status":
        db_path = args.db or (vdir / "scheduler.sqlite")
        print(json.dumps(scheduler_status(db_path), indent=2, ensure_ascii=False))
        return 0

    if args.command == "key-status":
        manifest = load_manifest(vdir)
        out = {
            "activeGeneration": manifest.get("activeGeneration"),
            "rotationDue": rotation_due(vdir),
            "generations": {
                g: {k: v for k, v in info.items()}
                for g, info in manifest["generations"].items()
            },
        }
        print(json.dumps(out, indent=2, ensure_ascii=False))
        return 0

    if args.command == "key-rotate":
        provider = default_provider()
        out = rotate_generation(vdir, provider)
        print(json.dumps(out, indent=2, ensure_ascii=False))
        return 0

    if args.command == "recovery-manifest":
        pair = None
        if args.ds is not None:
            pair = build_pair_manifest(Path(__file__).resolve().parents[2], args.ds)
        out = build_recovery_manifest(
            vdir,
            root_digest=args.root,
            schema_pair=pair,
            stores=["R2", "Drive"],
        )
        print(json.dumps(out, indent=2, ensure_ascii=False))
        return 0

    if args.command == "task74-export":
        mig_head = None
        if args.ds is not None:
            pair = build_pair_manifest(Path(__file__).resolve().parents[2], args.ds)
            mig_head = {
                "aerisCount": pair["aeris"]["count"],
                "aerisLast": pair["aeris"]["last"],
                "dsCount": pair["ds"]["count"],
                "dsLast": pair["ds"]["last"],
                "pairDigest": pair["pairDigest"],
            }
        cln = cleanup_summary(vdir / "cleanup.sqlite")
        cln["autoCleanupEnabled"] = auto_cleanup_enabled()
        telemetry = build_task74_telemetry(
            _load_health(vdir),
            drive_auth=check_drive_auth(),
            r2_config=check_r2_config(),
            cleanup_stats=cln,
            scheduler_status=scheduler_status(vdir / "scheduler.sqlite"),
            key_rotation_due=rotation_due(vdir),
            migration_head=mig_head,
        )
        if args.events:
            print(json.dumps(to_task74_alert_events(telemetry), indent=2, ensure_ascii=False))
        else:
            print(export_redacted_report(telemetry, fmt=args.format))
        return 0

    return 2


if __name__ == "__main__":
    sys.exit(main())
