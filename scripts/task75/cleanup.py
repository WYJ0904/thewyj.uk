"""Task75 retention execution engine with idempotent receipts and strict safety gates.

Formal production auto-cleanup is DISABLED by default (`T75_ENABLE_AUTO_CLEANUP=false`).
Enforces:
- Normal snapshots & files retained 30 days
- Critical finance packs & finance chains retained 180 days
- Shared objects referenced by any retained recovery point are protected
- Incident holds, tombstones, revocations, and required transaction metadata are protected
- Full TOCTOU re-check before deleting each plan
- Per-object idempotent receipt journal for crash/failure recovery
"""

from __future__ import annotations

import json
import os
import sqlite3
import time
from contextlib import contextmanager
from pathlib import Path

from policy import retention
from vault import digest, encode, require

STORES = ("R2", "Drive")
PLAN_FORMAT = "task75.cleanup_plan.v1"


def auto_cleanup_enabled(env: dict[str, str] | None = None) -> bool:
    source = os.environ if env is None else env
    return source.get("T75_ENABLE_AUTO_CLEANUP", "false").strip().lower() == "true"


def build_cleanup_plan(
    history: list[dict],
    now: float,
    holds: set[str],
    *,
    finance_dependencies: set[str] | frozenset[str] = frozenset(),
    protected_metadata: set[str] | frozenset[str] = frozenset(),
    stores: tuple[str, ...] = STORES,
    inventory_digest: str | None = None,
) -> dict:
    """Compute an immutable retention cleanup plan with SHA-256 planId."""
    require(isinstance(holds, set), "holds")
    require(isinstance(finance_dependencies, (set, frozenset)), "finance_dependencies")
    require(isinstance(protected_metadata, (set, frozenset)), "protected_metadata")
    combined_deps = set(finance_dependencies) | set(protected_metadata)
    eligible = retention(history, now, holds, finance_dependencies=combined_deps)
    # Double-check none of the explicit protected sets can ever slip through.
    safe_eligible = sorted(set(eligible) - holds - combined_deps)
    effective_inventory = inventory_digest or digest(encode(sorted(
        (r["root"], r["at"], sorted(r["verified"]), r["finance"], sorted(r["parts"]), r.get("generalDays", 30), r.get("financeDays", 180))
        for r in history
    )))
    body = {
        "format": PLAN_FORMAT,
        "generatedAt": now,
        "normalRetentionDays": max((r.get("generalDays", 30) for r in history), default=30),
        "financeRetentionDays": max((r.get("financeDays", 180) for r in history), default=180),
        "inventoryDigest": effective_inventory,
        "holdsDigest": digest(encode(sorted(holds))),
        "financeDepsDigest": digest(encode(sorted(finance_dependencies))),
        "protectedMetadataDigest": digest(encode(sorted(protected_metadata))),
        "stores": list(stores),
        "candidates": safe_eligible,
        "candidateCount": len(safe_eligible),
        "protectedCount": len(holds | combined_deps),
        "autoCleanupFlag": auto_cleanup_enabled(),
    }
    plan_id = digest(encode(body))
    return dict(body, planId=plan_id)


def init_receipt_journal(path: Path) -> None:
    """Create a dedicated local SQLite journal for cleanup receipts."""
    path = Path(path)
    if path.exists():
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    with _db(path) as db:
        db.execute("""CREATE TABLE cleanup_plans(
            plan_id TEXT PRIMARY KEY,
            inventory_digest TEXT NOT NULL,
            holds_digest TEXT NOT NULL,
            created_at REAL NOT NULL,
            status TEXT NOT NULL CHECK(status IN ('running','completed','partial_failed'))
        ) STRICT""")
        db.execute("""CREATE TABLE cleanup_receipts(
            plan_id TEXT NOT NULL,
            store TEXT NOT NULL,
            object_id TEXT NOT NULL,
            status TEXT NOT NULL CHECK(status IN ('pending','deleted','already_absent','failed','skipped_protected')),
            attempts INTEGER NOT NULL DEFAULT 0,
            updated_at REAL NOT NULL,
            error_kind TEXT,
            PRIMARY KEY(plan_id, store, object_id)
        ) STRICT""")


@contextmanager
def _db(path: Path):
    conn = sqlite3.connect(str(path), timeout=5)
    try:
        with conn:
            conn.execute("BEGIN IMMEDIATE")
            yield conn
    finally:
        conn.close()


def _append_audit(audit_path: Path | None, event: dict) -> None:
    if audit_path is None:
        return
    audit_path.parent.mkdir(parents=True, exist_ok=True)
    line = encode(dict(at=time.time(), **event)) + b"\n"
    with audit_path.open("ab") as handle:
        handle.write(line)
        handle.flush()
        os.fsync(handle.fileno())


def _verify_plan_integrity(plan: dict) -> None:
    require(plan.get("format") == PLAN_FORMAT, "invalid plan format")
    plan_id = plan.get("planId")
    body = {k: v for k, v in plan.items() if k != "planId"}
    require(plan_id == digest(encode(body)), "plan digest mismatch")


def execute_cleanup(
    plan: dict,
    stores: dict,
    journal_path: Path,
    *,
    current_inventory_digest: str,
    current_holds_digest: str,
    protected_now: set[str] | frozenset[str] = frozenset(),
    audit_path: Path | None = None,
    apply: bool = False,
    synthetic_test: bool = False,
    env: dict[str, str] | None = None,
    now: float | None = None,
) -> dict:
    """Execute or dry-run a verified cleanup plan with crash recovery and idempotent receipts."""
    _verify_plan_integrity(plan)
    require(current_inventory_digest == plan["inventoryDigest"], "stale inventory")
    require(current_holds_digest == plan["holdsDigest"], "holds changed")
    ts = time.time() if now is None else now

    if apply and not synthetic_test:
        require(auto_cleanup_enabled(env), "auto cleanup disabled by policy")

    plan_id = plan["planId"]
    candidates = plan["candidates"]
    target_stores = [s for s in plan["stores"] if s in stores]
    require(len(target_stores) == len(plan["stores"]), "missing target store")

    if not apply:
        _append_audit(audit_path, {
            "result": "CLEANUP_DRY_RUN",
            "planId": plan_id[:16],
            "candidateCount": len(candidates),
            "stores": target_stores,
            "autoCleanupEnabled": auto_cleanup_enabled(env),
        })
        return {
            "mode": "dry_run",
            "planId": plan_id,
            "candidateCount": len(candidates),
            "deleted": 0,
            "alreadyAbsent": 0,
            "failed": 0,
            "skippedProtected": len(set(candidates) & set(protected_now)),
            "status": "DRY_RUN",
            "promotion": False,
        }

    init_receipt_journal(journal_path)
    with _db(journal_path) as db:
        db.execute(
            """INSERT OR IGNORE INTO cleanup_plans(plan_id,inventory_digest,holds_digest,created_at,status)
               VALUES(?,?,?,?, 'running')""",
            (plan_id, plan["inventoryDigest"], plan["holdsDigest"], ts),
        )
        for store_name in target_stores:
            for obj_id in candidates:
                db.execute(
                    """INSERT OR IGNORE INTO cleanup_receipts(plan_id,store,object_id,status,attempts,updated_at)
                       VALUES(?,?,?,'pending',0,?)""",
                    (plan_id, store_name, obj_id, ts),
                )

    counts = {"deleted": 0, "alreadyAbsent": 0, "failed": 0, "skippedProtected": 0}
    for store_name in target_stores:
        store = stores[store_name]
        for obj_id in candidates:
            with _db(journal_path) as db:
                row = db.execute(
                    "SELECT status, attempts FROM cleanup_receipts WHERE plan_id=? AND store=? AND object_id=?",
                    (plan_id, store_name, obj_id),
                ).fetchone()
                status, attempts = row
                if status in ("deleted", "already_absent", "skipped_protected"):
                    if status == "deleted":
                        counts["deleted"] += 1
                    elif status == "already_absent":
                        counts["alreadyAbsent"] += 1
                    else:
                        counts["skippedProtected"] += 1
                    continue
                if obj_id in protected_now:
                    db.execute(
                        "UPDATE cleanup_receipts SET status='skipped_protected', updated_at=?, error_kind='protected_now' WHERE plan_id=? AND store=? AND object_id=?",
                        (ts, plan_id, store_name, obj_id),
                    )
                    counts["skippedProtected"] += 1
                    continue

            try:
                removed = store.delete(obj_id)
                new_status = "deleted" if removed else "already_absent"
                with _db(journal_path) as db:
                    db.execute(
                        "UPDATE cleanup_receipts SET status=?, attempts=?, updated_at=?, error_kind=NULL WHERE plan_id=? AND store=? AND object_id=?",
                        (new_status, attempts + 1, ts, plan_id, store_name, obj_id),
                    )
                counts["deleted" if removed else "alreadyAbsent"] += 1
            except Exception as exc:  # noqa: BLE001 - record failure and allow idempotent resume
                kind = type(exc).__name__
                with _db(journal_path) as db:
                    db.execute(
                        "UPDATE cleanup_receipts SET status='failed', attempts=?, updated_at=?, error_kind=? WHERE plan_id=? AND store=? AND object_id=?",
                        (attempts + 1, ts, kind, plan_id, store_name, obj_id),
                    )
                counts["failed"] += 1

    final_status = "completed" if counts["failed"] == 0 else "partial_failed"
    with _db(journal_path) as db:
        db.execute("UPDATE cleanup_plans SET status=? WHERE plan_id=?", (final_status, plan_id))

    _append_audit(audit_path, {
        "result": "CLEANUP_EXECUTED" if final_status == "completed" else "CLEANUP_PARTIAL_FAILED",
        "planId": plan_id[:16],
        "synthetic": synthetic_test,
        **counts,
    })
    return {
        "mode": "synthetic_apply" if synthetic_test else "production_apply",
        "planId": plan_id,
        "candidateCount": len(candidates),
        "status": final_status.upper(),
        **counts,
        "promotion": False,
    }


def cleanup_summary(journal_path: Path) -> dict:
    """Summarize cleanup history without exposing object IDs."""
    path = Path(journal_path)
    if not path.exists():
        return {"present": False, "plans": 0, "failedReceipts": 0, "deletedReceipts": 0}
    with _db(path) as db:
        plans = db.execute("SELECT count(*) FROM cleanup_plans").fetchone()[0]
        failed = db.execute("SELECT count(*) FROM cleanup_receipts WHERE status='failed'").fetchone()[0]
        deleted = db.execute("SELECT count(*) FROM cleanup_receipts WHERE status='deleted'").fetchone()[0]
        partial = db.execute("SELECT count(*) FROM cleanup_plans WHERE status='partial_failed'").fetchone()[0]
    return {
        "present": True,
        "plans": plans,
        "partialFailedPlans": partial,
        "failedReceipts": failed,
        "deletedReceipts": deleted,
    }


def dump_receipts(journal_path: Path, plan_id: str) -> list[dict]:
    with _db(Path(journal_path)) as db:
        rows = db.execute(
            "SELECT store, object_id, status, attempts, error_kind FROM cleanup_receipts WHERE plan_id=? ORDER BY store, object_id",
            (plan_id,),
        ).fetchall()
    return [
        {"store": r[0], "objectId": r[1], "status": r[2], "attempts": r[3], "errorKind": r[4]}
        for r in rows
    ]


def load_holds_file(path: Path) -> set[str]:
    if not Path(path).exists():
        return set()
    raw = json.loads(Path(path).read_text(encoding="utf-8"))
    require(isinstance(raw, list) and all(isinstance(x, str) and len(x) == 64 for x in raw), "invalid holds")
    return set(raw)
