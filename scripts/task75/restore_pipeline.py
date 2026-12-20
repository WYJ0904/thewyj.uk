"""End-to-end isolated Task75 recovery toolchain.

Pipeline stages:
1. select_recovery_point
2. download_and_verify (checks .complete marker + SHA-256)
3. decrypt_authenticated (double-layer AES-256-GCM, exact key generation)
4. rebuild_databases (in-memory SQLite, DDL/rowid/BLOB/FTS5/FK/integrity)
5. replay_finance_deltas (optional ordered hourly chain replay + gap/dup checks)
6. verify_ledger_and_fences (DS reconciliation + anti-resurrection + unknown holds)
7. verify_objects (content pack SHA-256, byte length, DS chunk lengths)
8. rehearse_candidate_migrations (dynamic ordered migrations, rollback-only!)
9. emit_recovery_report (sanitized report, promotion always False)

This toolchain has NO write-back path to production D1, R2, or business traffic.
"""

from __future__ import annotations

import base64
import json
import os
import re
import sys
import time
from pathlib import Path

from bundle import load, references
from finance_integrity import audit_delta_sequence, check_anti_resurrection
from replicate import marker, retry
from schema_registry import ddl_digest, list_migration_files, pending_migrations
from vault import digest, require
from verify import restore

DIGEST_RE = re.compile(r"^[a-f0-9]{64}$")


def _load_ds_ledger(ds_scripts_dir: Path | None = None):
    target = str(
        ds_scripts_dir
        or os.environ.get(
            "T75_DS",
            str(Path(__file__).resolve().parents[3] / "ds.theewyj" / "scripts" / "task75"),
        )
    )
    if target not in sys.path:
        sys.path.insert(0, target)
    import ledger  # type: ignore

    return ledger


def select_recovery_point(trusted_pin: str, store_name: str) -> dict:
    """Validate an externally supplied root digest and destination."""
    require(isinstance(trusted_pin, str) and bool(DIGEST_RE.match(trusted_pin)), "invalid trusted root digest")
    require(store_name in ("R2", "Drive"), "invalid destination")
    return {"root": trusted_pin, "destination": store_name}


def verify_marker_and_load_root(store, tag: str, keys: list[bytes]) -> tuple[dict, bytes]:
    """Download completion marker and encrypted root; authenticate both."""
    require(retry(lambda: store.read(f"{tag}.complete")) == marker(tag), "missing or mismatched completion marker")
    raw_root = retry(lambda: store.read(tag))
    require(digest(raw_root) == tag, "root sha mismatch")
    root = load(tag, lambda n: raw_root if n == tag else retry(lambda: store.read(n)), keys)
    return root, raw_root


def verify_object_packs(root: dict, aeris_db, ds_db, read, keys: list[bytes]) -> dict:
    """Verify every referenced object pack, SHA-256 hash, size, and DS chunk length."""
    snap = root["capture"]
    refs = references(aeris_db, ds_db, snap["start"], root.get("collection"))
    sizes: dict[str, int] = {}
    pack_ids = {r["pack"] for r in root.get("files", [])}
    for pack_id in sorted(pack_ids):
        pack = load(pack_id, read, keys)
        for rec in root["files"]:
            if rec["pack"] != pack_id:
                continue
            data = base64.b64decode(pack[rec["sha"]], validate=True)
            expected_size, expected_sha = refs.pop((rec["bucket"], rec["key"]))
            require(
                digest(data) == rec["sha"]
                and len(data) == int(rec["stamp"][2])
                and (expected_size is None or expected_size == len(data))
                and (not expected_sha or digest(data) == expected_sha),
                "object verification failed",
            )
            sizes[rec["key"]] = len(data)
    require(not refs, "missing referenced objects")

    for fid, total_bytes in ds_db.execute("select id,bytes from ds_library_files where state='ready'"):
        chunk_total = sum(
            sizes[k] - 28
            for (k,) in ds_db.execute(
                "select object_key from ds_library_chunks where file_id=? and stored=1",
                (fid,),
            )
        )
        require(chunk_total == total_bytes, "ds encrypted chunk total mismatch")

    return {"objects": len(sizes), "bytes": sum(sizes.values()), "packs": len(pack_ids)}


def rehearse_candidate_migrations(
    aeris_db,
    ds_db,
    *,
    aeris_migrations_dir: Path,
    ds_migrations_dir: Path,
    aeris_current_last: int,
    ds_current_last: int,
) -> dict:
    """Apply pending ordered migrations inside rollback-only transactions on in-memory DBs."""
    for db in (aeris_db, ds_db):
        require(db.execute("pragma database_list").fetchall()[0][2] == "", "in-memory database required")

    aeris_pending = pending_migrations(aeris_current_last, aeris_migrations_dir)
    ds_pending = pending_migrations(ds_current_last, ds_migrations_dir)

    aeris_applied = []
    ds_applied = []
    try:
        aeris_db.commit()
        ds_db.commit()
        aeris_db.execute("pragma query_only=off")
        ds_db.execute("pragma query_only=off")
        aeris_db.execute("pragma foreign_keys=on")
        ds_db.execute("pragma foreign_keys=on")
        aeris_script = "\n;\n".join(m.read_bytes().decode("utf-8-sig") for m in aeris_pending)
        ds_script = "\n;\n".join(m.read_bytes().decode("utf-8-sig") for m in ds_pending)
        if aeris_pending:
            aeris_db.executescript("BEGIN;\n" + aeris_script)
            aeris_applied = [m.name for m in aeris_pending]
        else:
            aeris_db.execute("BEGIN")
        if ds_pending:
            ds_db.executescript("BEGIN;\n" + ds_script)
            ds_applied = [m.name for m in ds_pending]
        else:
            ds_db.execute("BEGIN")

        require(aeris_db.in_transaction and ds_db.in_transaction, "transaction aborted")
        for label, db in (("aeris", aeris_db), ("ds", ds_db)):
            require(db.execute("pragma integrity_check").fetchall() == [("ok",)], f"{label} integrity failed")
            require(not db.execute("pragma foreign_key_check").fetchone(), f"{label} fk check failed")

        return {
            "ok": True,
            "rolledBack": True,
            "aerisPendingCount": len(aeris_applied),
            "dsPendingCount": len(ds_applied),
            "aerisApplied": aeris_applied,
            "dsApplied": ds_applied,
            "aerisLatestAvailable": list_migration_files(aeris_migrations_dir)[-1].name,
            "dsLatestAvailable": list_migration_files(ds_migrations_dir)[-1].name,
        }
    finally:
        for db in (aeris_db, ds_db):
            if db.in_transaction:
                db.rollback()
            db.execute("pragma query_only=on")


def run_recovery_pipeline(
    trusted_root: str,
    store,
    store_name: str,
    keys: list[bytes],
    *,
    approved_schema_pairs: list[list[str]] | None = None,
    finance_chain: dict | None = None,
    external_tombstones: set[str] | frozenset[str] = frozenset(),
    external_revoked_shares: set[str] | frozenset[str] = frozenset(),
    candidate_migrations: dict | None = None,
    ds_scripts_dir: Path | None = None,
    now: float | None = None,
) -> dict:
    """Execute full isolated end-to-end recovery verification without touching production."""
    started = time.time() if now is None else now
    selection = select_recovery_point(trusted_root, store_name)
    root, _ = verify_marker_and_load_root(store, selection["root"], keys)
    require(root.get("format") == 2 and root.get("config"), "unsupported root format")

    snap = root["capture"]
    require(
        len(snap["before"]) == 2 and all(snap["before"]) and snap["before"] == snap["after"],
        "snapshot bookmark drift",
    )
    pair_digests = [ddl_digest(im["ddl"]) for im in snap["images"]]
    if approved_schema_pairs is not None:
        require(pair_digests in approved_schema_pairs, "unreviewed schema pair")

    reader = lambda name: retry(lambda: store.read(name))
    aeris_db, ds_db = restore(snap["images"][0]), restore(snap["images"][1])
    try:
        ledger = _load_ds_ledger(ds_scripts_dir)
        ledger_stats = ledger.reconcile(aeris_db, ds_db)

        reconstruction = None
        if hasattr(ledger, "verify_reconstruction"):
            reconstruction = ledger.verify_reconstruction(
                aeris_db,
                ds_db,
                external_tombstones=external_tombstones,
                external_revoked_shares=external_revoked_shares,
                now_ms=int(started * 1000),
            )

        anti_res = check_anti_resurrection(
            aeris_db,
            ds_db,
            external_tombstones=external_tombstones,
            external_revoked_shares=external_revoked_shares,
            now_ms=int(started * 1000),
        )
        require(anti_res["ok"], f"anti-resurrection blocked: {anti_res['violations']}")

        delta_audit = None
        if finance_chain is not None:
            delta_audit = audit_delta_sequence(
                finance_chain["index"],
                finance_chain["segments"],
                finance_chain["tip"],
                reader,
                keys,
            )
            require(delta_audit["ok"], f"finance delta audit failed: {delta_audit['issues']}")

        objects_report = verify_object_packs(root, aeris_db, ds_db, reader, keys)

        migration_report = None
        if candidate_migrations is not None:
            migration_report = rehearse_candidate_migrations(
                aeris_db,
                ds_db,
                aeris_migrations_dir=Path(candidate_migrations["aerisDir"]),
                ds_migrations_dir=Path(candidate_migrations["dsDir"]),
                aeris_current_last=candidate_migrations["aerisCurrentLast"],
                ds_current_last=candidate_migrations["dsCurrentLast"],
            )

        finished = time.time() if now is None else now
        return {
            "schema": "task75.recovery_report.v1",
            "ok": True,
            "destination": store_name,
            "rootPrefix": trusted_root[:12],
            "captureStart": snap["start"],
            "rpoSeconds": max(0.0, started - snap["start"]),
            "rtoSeconds": max(0.0, finished - started),
            "schemaPairDigests": pair_digests,
            "ledger": ledger_stats,
            "reconstruction": reconstruction,
            "antiResurrection": anti_res,
            "financeDeltaAudit": delta_audit,
            "objects": objects_report,
            "migrationRehearsal": migration_report,
            "appCompatibility": {
                "requiresFreshAuth": True,
                "dispatchOldPayments": False,
                "reconcilePostFreezeEvents": True,
            },
            "promotion": False,
        }
    finally:
        aeris_db.close()
        ds_db.close()


def write_recovery_report(report: dict, output_path: Path) -> None:
    """Persist a sanitized JSON recovery report."""
    require(report.get("promotion") is False, "promotion must stay false")
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(
        json.dumps(report, indent=2, ensure_ascii=False, allow_nan=False) + "\n",
        encoding="utf-8",
    )
