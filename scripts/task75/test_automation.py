"""Comprehensive isolated tests for Task75 automation modules.

Uses synthetic fixtures and in-memory stores only. Never contacts cloud services
or mutates product databases.
"""

from __future__ import annotations

import base64
import json
import sqlite3
import tempfile
import time
import unittest
from pathlib import Path
from unittest.mock import patch

import alerts
import bundle
import cleanup
from policy import retention_terms
import dual_cloud
import finance_chain as chain
import finance_integrity
import key_manager
import restore_pipeline
import scheduler
import schema_registry
from replicate import marker
from vault import digest


class CapturedRetentionTests(unittest.TestCase):
    def test_locked_horizons_and_dependencies(self):
        day = 86400
        terms = retention_terms({"images":[{"data":{"task74_config_versions":{
            "columns":["status","config_json"],"rows":[["draft","{}"],["active",
            json.dumps({"retention":{"backupGeneralDays":37,"backupFinanceDays":193}})]]}}}]})
        self.assertEqual(terms, {"generalDays":37,"financeDays":193})
        history = [
            dict(root="old", at=day, parts=["file","money"], finance="money", verified={"R2","Drive"}, **terms),
            dict(root="new", at=2*day, parts=["live"], finance="live", verified={"R2","Drive"}),
        ]
        def eligible(days):
            return cleanup.build_cleanup_plan(history,days*day,set())["candidates"]
        self.assertEqual(eligible(37),[])
        self.assertEqual(eligible(38),["file","old"])
        self.assertEqual(eligible(193),["file","old"])
        self.assertEqual(eligible(194),["file","money","old"])
        history[0]["generalDays"]=29
        with self.assertRaises(RuntimeError):
            eligible(194)


class SchemaRegistryTests(unittest.TestCase):
    def test_dynamic_migration_manifest_and_pending(self):
        with tempfile.TemporaryDirectory() as tmp:
            mdir = Path(tmp) / "migrations"
            mdir.mkdir()
            (mdir / "0001_init.sql").write_text("CREATE TABLE t1(id INTEGER PRIMARY KEY);", encoding="utf-8")
            (mdir / "0002_next.sql").write_text("CREATE TABLE t2(id INTEGER PRIMARY KEY, t1_id INTEGER REFERENCES t1(id));", encoding="utf-8")
            manifest = schema_registry.migration_manifest(mdir)
            self.assertEqual(manifest["count"], 2)
            self.assertEqual(manifest["lastNumber"], 2)
            self.assertEqual([p.name for p in schema_registry.pending_migrations(1, mdir)], ["0002_next.sql"])
            built = schema_registry.build_schema_digest_from_migrations(mdir)
            self.assertEqual(built["count"], 2)
            self.assertEqual(len(built["ddlDigest"]), 64)
            self.assertTrue(schema_registry.verify_migrations_against_manifest(mdir, manifest))
            (mdir / "0002_dup.sql").write_text("SELECT 1;", encoding="utf-8")
            with self.assertRaisesRegex(RuntimeError, "duplicate migration"):
                schema_registry.list_migration_files(mdir)

    def test_real_repo_migrations_are_ordered(self):
        aeris_root = Path(__file__).resolve().parents[2]
        m = schema_registry.migration_manifest(aeris_root / "cloudflare" / "migrations")
        self.assertGreater(m["count"], 50)
        self.assertTrue(m["first"].startswith("0001_"))
        self.assertTrue(m["last"].endswith(".sql"))


class KeyManagerTests(unittest.TestCase):
    def test_register_rotate_and_recovery_manifest(self):
        with tempfile.TemporaryDirectory() as tmp:
            vdir = Path(tmp)
            provider = key_manager.MemoryKeyProvider()
            g1 = key_manager.register_generation(vdir, provider, 1, create=True, now=1000)
            self.assertEqual(g1["status"], "active")
            self.assertFalse(key_manager.rotation_due(vdir, now=1000 + 89 * 86400))
            self.assertTrue(key_manager.rotation_due(vdir, now=1000 + 91 * 86400))

            keys1 = provider.load_pair("1")
            self.assertTrue(key_manager.probe_roundtrip(keys1))
            blob = bundle.encrypted({"synthetic": True}, keys1)
            self.assertTrue(key_manager.verify_key_pair_against_blob(blob, keys1)["ok"])

            rot = key_manager.rotate_generation(vdir, provider, now=2000)
            self.assertEqual(rot["previous"], "1")
            self.assertEqual(rot["active"], "2")
            manifest = key_manager.load_manifest(vdir)
            self.assertEqual(manifest["generations"]["1"]["status"], "retiring")
            self.assertEqual(manifest["generations"]["2"]["status"], "active")

            keys2 = provider.load_pair("2")
            self.assertFalse(key_manager.verify_key_pair_against_blob(blob, keys2)["ok"])

            rec_manifest = key_manager.build_recovery_manifest(
                vdir, root_digest="a" * 64, schema_pair=None, stores=["R2", "Drive"], now=3000
            )
            self.assertFalse(rec_manifest["containsPlaintextKeys"])
            self.assertFalse(rec_manifest["containsCredentials"])
            self.assertFalse(rec_manifest["promotion"])
            self.assertEqual(rec_manifest["activeKeyGeneration"], "2")

    def test_posix_key_provider_roundtrip(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = key_manager.PosixKeyFileProvider(Path(tmp) / "keys")
            pair = p.load_pair("1", create=True)
            self.assertEqual(pair, p.load_pair("1", create=False))
            self.assertTrue(p.check_permissions()["ok"])


class DualCloudTests(unittest.TestCase):
    def test_drive_auth_gap_classification(self):
        self.assertEqual(dual_cloud.check_drive_auth({})["status"], "MISSING_FOLDER")
        self.assertEqual(
            dual_cloud.check_drive_auth({"T75_DRIVE_FOLDER": "privFolder123"})["status"],
            "MISSING_UNATTENDED_CREDENTIALS",
        )
        self.assertFalse(
            dual_cloud.check_drive_auth({"T75_DRIVE_FOLDER": "privFolder123"})["extractsPluginToken"]
        )
        self.assertEqual(
            dual_cloud.check_drive_auth({"T75_DRIVE_FOLDER": "privFolder123", "T75_DRIVE_TOKEN": "tok"})["status"],
            "CONFIGURED_TOKEN",
        )
        with tempfile.TemporaryDirectory() as tmp:
            cred = Path(tmp) / "cred.json"
            cred.write_text(json.dumps({
                "type": "service_account",
                "client_email": "svc@example.iam.gserviceaccount.com",
                "private_key": "placeholder",
            }), encoding="utf-8")
            self.assertEqual(
                dual_cloud.check_drive_auth({
                    "T75_DRIVE_FOLDER": "privFolder123",
                    "T75_DRIVE_CREDENTIALS_FILE": str(cred),
                })["status"],
                "CONFIGURED_SERVICE_ACCOUNT",
            )
            cred.write_text(json.dumps({
                "client_id": "id",
                "client_secret": "sec",
                "refresh_token": "ref",
                "scopes": ["https://mail.google.com/"],
            }), encoding="utf-8")
            self.assertEqual(
                dual_cloud.check_drive_auth({
                    "T75_DRIVE_FOLDER": "privFolder123",
                    "T75_DRIVE_CREDENTIALS_FILE": str(cred),
                })["status"],
                "SCOPE_EXCEEDS_POLICY",
            )

    def test_r2_policy_enforcement(self):
        self.assertTrue(dual_cloud.check_r2_config({})["ready"])
        self.assertFalse(dual_cloud.check_r2_config({"T75_R2_BUCKET": "other"})["ready"])
        self.assertFalse(dual_cloud.check_r2_config({"T75_R2_PREFIX": "public/"})["ready"])

    def test_parity_diff_and_repair(self):
        keys = [b"1" * 32, b"2" * 32]
        local_objs: dict[str, bytes] = {}
        part_blob = bundle.encrypted({"part": 1}, keys)
        part_id = digest(part_blob)
        local_objs[part_id] = part_blob
        root_blob = bundle.encrypted({"files": [], "finance": part_id}, keys)
        root_id = digest(root_blob)
        local_objs[root_id] = root_blob

        r2 = dual_cloud.SimulatedStore("R2")
        drive = dual_cloud.SimulatedStore("Drive")
        for k, v in local_objs.items():
            r2.put(k, v)
        r2.put(root_id + ".complete", marker(root_id))

        diff = dual_cloud.compare_stores(root_id, r2, drive, keys, local_reader=local_objs.__getitem__)
        self.assertEqual(diff["status"], "DIFF_DETECTED")
        self.assertEqual(len(diff["stores"]["Drive"]["missing"]), 3)

        repaired = dual_cloud.repair_pair(root_id, r2, drive, keys, local_reader=local_objs.__getitem__)
        self.assertTrue(repaired["bothVerified"])
        self.assertEqual(repaired["afterStatus"], "PARITY_OK")

        # Corrupt Drive object and confirm repair refuses to overwrite it.
        drive.objects[part_id] = b"corrupted"
        blocked = dual_cloud.repair_pair(root_id, r2, drive, keys, local_reader=local_objs.__getitem__)
        self.assertFalse(blocked["bothVerified"])
        self.assertIn("Drive:corrupted_or_error", blocked["blocked"])


class CleanupTests(unittest.TestCase):
    def test_synthetic_cleanup_lifecycle_and_protections(self):
        day = 86400
        now = 200 * day
        old_root = "1" * 64
        new_root = "2" * 64
        shared = "3" * 64
        old_unique = "4" * 64
        old_money = "5" * 64
        new_money = "6" * 64
        tomb_meta = "7" * 64
        hold_obj = "8" * 64

        held_root = "9" * 64
        history = [
            {
                "at": 5 * day,
                "root": held_root,
                "parts": [hold_obj, old_money],
                "finance": old_money,
                "verified": {"R2", "Drive"},
            },
            {
                "at": 10 * day,
                "root": old_root,
                "parts": [shared, old_unique, old_money, tomb_meta],
                "finance": old_money,
                "verified": {"R2", "Drive"},
            },
            {
                "at": now - 10,
                "root": new_root,
                "parts": [shared, new_money],
                "finance": new_money,
                "verified": {"R2", "Drive"},
            },
        ]
        # After 190 days, old_money would normally expire, but finance_dependencies keeps it.
        # held_root is protected in full because hold_obj is in holds.
        plan = cleanup.build_cleanup_plan(
            history,
            now,
            holds={hold_obj},
            finance_dependencies={old_money},
            protected_metadata={tomb_meta},
        )
        self.assertEqual(plan["candidates"], [old_root, old_unique])

        with tempfile.TemporaryDirectory() as tmp:
            jpath = Path(tmp) / "cleanup.sqlite"
            apath = Path(tmp) / "cleanup_audit.jsonl"
            r2 = dual_cloud.SimulatedStore("R2")
            drive = dual_cloud.SimulatedStore("Drive")
            for obj_id in [old_root, old_unique, shared, old_money, tomb_meta, hold_obj, new_root, new_money]:
                r2.put(obj_id, b"data")
                drive.put(obj_id, b"data")
            # Pre-remove old_unique from Drive to test already_absent idempotency.
            drive.delete(old_unique)

            # Policy gate blocks production apply when T75_ENABLE_AUTO_CLEANUP is false.
            with self.assertRaisesRegex(RuntimeError, "disabled by policy"):
                cleanup.execute_cleanup(
                    plan,
                    {"R2": r2, "Drive": drive},
                    jpath,
                    current_inventory_digest=plan["inventoryDigest"],
                    current_holds_digest=plan["holdsDigest"],
                    apply=True,
                    synthetic_test=False,
                    env={"T75_ENABLE_AUTO_CLEANUP": "false"},
                )

            # Inject transient failure on Drive old_root deletion, then resume.
            orig_del = drive.delete
            fail_once = {"hit": True}

            def flaky_delete(name):
                if name == old_root and fail_once["hit"]:
                    fail_once["hit"] = False
                    raise RuntimeError("transient")
                return orig_del(name)

            drive.delete = flaky_delete
            res1 = cleanup.execute_cleanup(
                plan,
                {"R2": r2, "Drive": drive},
                jpath,
                current_inventory_digest=plan["inventoryDigest"],
                current_holds_digest=plan["holdsDigest"],
                audit_path=apath,
                apply=True,
                synthetic_test=True,
                now=now,
            )
            self.assertEqual(res1["status"], "PARTIAL_FAILED")
            self.assertEqual(res1["failed"], 1)

            res2 = cleanup.execute_cleanup(
                plan,
                {"R2": r2, "Drive": drive},
                jpath,
                current_inventory_digest=plan["inventoryDigest"],
                current_holds_digest=plan["holdsDigest"],
                audit_path=apath,
                apply=True,
                synthetic_test=True,
                now=now + 1,
            )
            self.assertEqual(res2["status"], "COMPLETED")
            self.assertEqual(res2["alreadyAbsent"], 1)
            for protected in (shared, old_money, tomb_meta, hold_obj, new_root, new_money):
                self.assertIn(protected, r2.objects)
                self.assertIn(protected, drive.objects)
            self.assertNotIn(old_root, r2.objects)
            self.assertNotIn(old_root, drive.objects)


class FinanceIntegrityTests(unittest.TestCase):
    def test_delta_sequence_gap_and_anti_resurrection(self):
        keys = [b"k" * 32, b"m" * 32]
        store: dict[str, bytes] = {}
        snap = {
            "start": 3601, "end": 3602, "before": ["a", "d"], "after": ["a", "d"],
            "images": [
                {"ddl": [], "data": {
                    "task32_membership_refunds": {
                        "columns": ["id", "payment_order_id", "user_id", "user_membership_id",
                                    "refund_amount_cents", "currency", "actor_user_id", "refunded_at", "reason"],
                        "rows": [],
                    },
                }},
                {"ddl": [], "data": {
                    "ds_wallet_postings": {"columns": ["id", "amount_micros"], "rows": [["p1", 10]]},
                }},
            ],
        }
        with patch("finance_chain.validate", return_value=[]):
            base = digest(b := bundle.encrypted(bundle.finance_payload(snap, True, 3), keys))
            store[base] = b
            daily = digest(d := bundle.encrypted({"format": 2, "finance_version": 3, "extended": True, "capture": snap, "finance": base}, keys))
            store[daily] = d
            idx = digest(i := bundle.encrypted({"format": "task75.finance.v1", "start": 3601, "end": 3602,
                                                "bookmarks": ["a", "d"], "schema": [digest(b"[]"), digest(b"[]")],
                                                "result": digest(json.dumps(bundle.finance_payload(snap, True, 3), separators=(",", ":"), ensure_ascii=False, allow_nan=False).encode()),
                                                "base": base, "sequence": 0}, keys))
            store[idx] = i
            seg_snap = json.loads(json.dumps(snap))
            seg_snap.update(start=7201, end=7202, before=["a", "e"], after=["a", "e"])
            seg_snap["images"][1]["data"]["ds_wallet_postings"]["rows"].append(["p2", 20])
            seg = digest(s := chain.next_segment(idx, [], idx, seg_snap, store.__getitem__, keys))
            store[seg] = s

        res = finance_integrity.audit_delta_sequence(idx, [seg], seg, store.__getitem__, keys)
        self.assertTrue(res["ok"])
        self.assertEqual(res["segments"], 1)
        bad = finance_integrity.audit_delta_sequence(idx, [seg, seg], seg, store.__getitem__, keys)
        self.assertFalse(bad["ok"])
        self.assertIn("DUPLICATE_SEGMENT_ID", bad["issues"])

        a = sqlite3.connect(":memory:")
        d_conn = sqlite3.connect(":memory:")
        self.addCleanup(a.close)
        self.addCleanup(d_conn.close)
        a.executescript("CREATE TABLE task12_users(id,deleted); INSERT INTO task12_users VALUES('u1',0); CREATE TABLE task22_shares(id,state,deleted_at); INSERT INTO task22_shares VALUES('s1','active','');")
        d_conn.executescript("CREATE TABLE ds_wallet_effective_holds(state); INSERT INTO ds_wallet_effective_holds VALUES('unknown');")
        ok = finance_integrity.check_anti_resurrection(a, d_conn)
        self.assertTrue(ok["ok"])
        self.assertEqual(ok["unknownHoldsPreserved"], 1)
        blocked = finance_integrity.check_anti_resurrection(a, d_conn, external_tombstones={"u1"}, external_revoked_shares={"s1"})
        self.assertFalse(blocked["ok"])
        self.assertIn("RESURRECTED_TOMBSTONED_ACCOUNT", blocked["violations"])
        self.assertIn("RESURRECTED_REVOKED_SHARE", blocked["violations"])


class AlertsTests(unittest.TestCase):
    def test_telemetry_redaction_and_honest_unconfigured_delivery(self):
        tel = alerts.build_task74_telemetry(
            {
                "status": "REVIEW",
                "issues": ["DAILY_OVERDUE", "CHECK_DRILLS"],
                "pairedVerifiedAt": None,
                "pairedCapture": None,
                "lastFailure": 100,
                "pairedDrillOldestAt": None,
                "latestAttempt": {"R2": None, "Drive": None},
                "lastIsolated": {"R2": None, "Drive": None},
            },
            drive_auth=dual_cloud.check_drive_auth({}),
            r2_config=dual_cloud.check_r2_config({}),
            parity_status="DIFF_DETECTED",
            cleanup_stats={"failedReceipts": 1, "partialFailedPlans": 0},
            key_rotation_due=True,
            now=2000,
        )
        self.assertEqual(tel["overallStatus"], "ALERT")
        self.assertFalse(tel["promotion"])
        events = alerts.to_task74_alert_events(tel)
        self.assertTrue(any(e["dedupKey"] == "task75:backup_overdue" for e in events))
        self.assertTrue(any(e["dedupKey"] == "task75:drive_auth_missing" for e in events))
        self.assertTrue(any(e["dedupKey"] == "task75:retention_cleanup_anomaly" for e in events))

        with tempfile.TemporaryDirectory() as tmp:
            qpath = Path(tmp) / "in_app.jsonl"
            deliv = alerts.dispatch_alert(
                {"severity": "error", "title": "Bearer secretToken123456", "summary": "a" * 64},
                env={},
                in_app_log=qpath,
            )
            by_ch = {d["channel"]: d["status"] for d in deliv}
            self.assertEqual(by_ch["in_app"], "sent")
            self.assertEqual(by_ch["telegram"], "skipped_unconfigured")
            self.assertEqual(by_ch["email"], "skipped_unconfigured")
            written = qpath.read_text(encoding="utf-8")
            self.assertNotIn("secretToken123456", written)
            self.assertNotIn("a" * 64, written)

        csv_out = alerts.export_redacted_report(tel, fmt="csv")
        self.assertIn("BACKUP_OVERDUE", csv_out)
        md_out = alerts.export_redacted_report(tel, fmt="markdown")
        self.assertIn("Promotion allowed: `False`", md_out)


class SchedulerTests(unittest.TestCase):
    def test_crash_recovery_resume_and_timeout(self):
        with tempfile.TemporaryDirectory() as tmp:
            db_path = Path(tmp) / "scheduler.sqlite"
            lock_path = Path(tmp) / "operator.lock"
            audit_path = Path(tmp) / "audit.jsonl"

            # First attempt sets a resume_ref and crashes.
            def crash_worker(resume_ref, set_ref):
                set_ref("f" * 64)
                raise RuntimeError("boom")

            r1 = scheduler.run_job(db_path, lock_path, "daily_full", crash_worker, audit_path=audit_path)
            self.assertFalse(r1["ok"])
            self.assertEqual(r1["status"], "failed")

            seen = []

            def resume_worker(resume_ref, set_ref):
                seen.append(resume_ref)
                return {"resumed": True}

            r2 = scheduler.run_job(db_path, lock_path, "daily_full", resume_worker, audit_path=audit_path)
            self.assertTrue(r2["ok"])
            self.assertEqual(seen, ["f" * 64])
            self.assertFalse(scheduler.is_due(db_path, "daily_full"))

            # Pre-risk backup requires a reason.
            with self.assertRaisesRegex(RuntimeError, "reason"):
                scheduler.run_job(db_path, lock_path, "pre_risk_backup", lambda *_: True)

            # Timeout transitions cleanly.
            def slow_worker(resume_ref, set_ref):
                time.sleep(0.5)
                return True

            r3 = scheduler.run_job(db_path, lock_path, "hourly_finance", slow_worker, timeout_seconds=0.05)
            self.assertFalse(r3["ok"])
            self.assertEqual(r3["status"], "timed_out")

            # Schedule contract sanity check.
            contract_path = Path(__file__).resolve().parents[2] / "ops" / "task75" / "aeris-task75-schedule.json"
            contract = scheduler.load_schedule_contract(contract_path)
            self.assertFalse(contract["enabled"])
            self.assertFalse(contract["autoCleanupEnabled"])


class RestorePipelineTests(unittest.TestCase):
    def test_end_to_end_isolated_recovery_and_rollback_migration(self):
        keys = [b"x" * 32, b"y" * 32]
        with tempfile.TemporaryDirectory() as tmp:
            aeris_migs = Path(tmp) / "aeris_migs"
            ds_migs = Path(tmp) / "ds_migs"
            aeris_migs.mkdir()
            ds_migs.mkdir()
            (aeris_migs / "0001_init.sql").write_text(
                "CREATE TABLE task12_users(id TEXT PRIMARY KEY, deleted INTEGER NOT NULL);", encoding="utf-8"
            )
            (aeris_migs / "0002_extra.sql").write_text(
                "CREATE TABLE extra_a(id TEXT PRIMARY KEY);", encoding="utf-8"
            )
            (ds_migs / "0001_init.sql").write_text(
                "CREATE TABLE ds_wallet_owners(user_id INTEGER PRIMARY KEY, owner_id INTEGER NOT NULL);", encoding="utf-8"
            )
            (ds_migs / "0002_extra.sql").write_text(
                "CREATE TABLE extra_d(id TEXT PRIMARY KEY);", encoding="utf-8"
            )

            snap = {
                "start": 1000,
                "end": 1001,
                "before": ["ba", "bd"],
                "after": ["ba", "bd"],
                "images": [
                    {
                        "ddl": [
                            {"type": "table", "name": "task12_users", "sql": "CREATE TABLE task12_users(id TEXT PRIMARY KEY, deleted INTEGER NOT NULL)"},
                            {"type": "table", "name": "task22_shares", "sql": "CREATE TABLE task22_shares(id TEXT PRIMARY KEY, state TEXT, deleted_at TEXT, expires_at TEXT)"},
                            {"type": "table", "name": "task50_media", "sql": "CREATE TABLE task50_media(r2_key TEXT, byte_size INTEGER, sha256 TEXT, deleted_at TEXT, status TEXT)"},
                            {"type": "table", "name": "task48_knowledge_documents", "sql": "CREATE TABLE task48_knowledge_documents(share_id TEXT, file_id TEXT, size_bytes INTEGER, sha256_hex TEXT, status TEXT, deleted_at TEXT)"},
                            {"type": "table", "name": "task22_share_files", "sql": "CREATE TABLE task22_share_files(share_id TEXT, file_id TEXT, object_key TEXT, size_bytes INTEGER, sha256_hex TEXT, integrity_status TEXT)"},
                            {"type": "table", "name": "task14_shares", "sql": "CREATE TABLE task14_shares(r2_object_key TEXT)"},
                        ],
                        "data": {
                            "task12_users": {"columns": ["__rid__", "id", "deleted"], "rows": [[1, "u1", 0]]},
                            "task22_shares": {"columns": ["__rid__", "id", "state", "deleted_at", "expires_at"], "rows": []},
                            "task50_media": {"columns": ["__rid__", "r2_key", "byte_size", "sha256", "deleted_at", "status"], "rows": []},
                            "task48_knowledge_documents": {"columns": ["__rid__", "share_id", "file_id", "size_bytes", "sha256_hex", "status", "deleted_at"], "rows": []},
                            "task22_share_files": {"columns": ["__rid__", "share_id", "file_id", "object_key", "size_bytes", "sha256_hex", "integrity_status"], "rows": []},
                            "task14_shares": {"columns": ["__rid__", "r2_object_key"], "rows": []},
                        },
                    },
                    {
                        "ddl": [
                            {"type": "table", "name": "ds_wallet_owners", "sql": "CREATE TABLE ds_wallet_owners(user_id INTEGER PRIMARY KEY, owner_id INTEGER NOT NULL)"},
                            {"type": "table", "name": "ds_library_files", "sql": "CREATE TABLE ds_library_files(id TEXT PRIMARY KEY, bytes INTEGER, state TEXT)"},
                            {"type": "table", "name": "ds_library_chunks", "sql": "CREATE TABLE ds_library_chunks(file_id TEXT, part INTEGER, object_key TEXT, hash TEXT, stored INTEGER)"},
                            {"type": "table", "name": "ds_library_renditions", "sql": "CREATE TABLE ds_library_renditions(file_id TEXT, object_key TEXT, bytes INTEGER)"},
                            {"type": "table", "name": "ds_history_originals", "sql": "CREATE TABLE ds_history_originals(object_key TEXT, state TEXT)"},
                        ],
                        "data": {
                            "ds_wallet_owners": {"columns": ["__rid__", "user_id", "owner_id"], "rows": [[1, 1, 1]]},
                            "ds_library_files": {"columns": ["__rid__", "id", "bytes", "state"], "rows": []},
                            "ds_library_chunks": {"columns": ["__rid__", "file_id", "part", "object_key", "hash", "stored"], "rows": []},
                            "ds_library_renditions": {"columns": ["__rid__", "file_id", "object_key", "bytes"], "rows": []},
                            "ds_history_originals": {"columns": ["__rid__", "object_key", "state"], "rows": []},
                        },
                    },
                ],
            }
            payload = b"hello"
            sha = digest(payload)
            pack_blob = bundle.encrypted({sha: base64.b64encode(payload).decode()}, keys)
            pack_id = digest(pack_blob)
            root_blob = bundle.encrypted({
                "format": 2,
                "config": {"ok": True},
                "capture": snap,
                "files": [],
                "finance": pack_id,
            }, keys)
            root_id = digest(root_blob)

            store = dual_cloud.SimulatedStore("R2")
            store.put(pack_id, pack_blob)
            store.put(root_id, root_blob)
            store.put(root_id + ".complete", marker(root_id))

            class FakeLedger:
                @staticmethod
                def reconcile(a, d):
                    return {"owners": 1, "links": 1, "active": 1}

                @staticmethod
                def verify_reconstruction(a, d, **_):
                    return {"owners": 1, "unknownHoldsPreserved": 0, "promotion": False}

            with patch.object(restore_pipeline, "_load_ds_ledger", return_value=FakeLedger):
                report = restore_pipeline.run_recovery_pipeline(
                    root_id,
                    store,
                    "R2",
                    keys,
                    candidate_migrations={
                        "aerisDir": aeris_migs,
                        "dsDir": ds_migs,
                        "aerisCurrentLast": 1,
                        "dsCurrentLast": 1,
                    },
                    now=1050.0,
                )
            self.assertTrue(report["ok"])
            self.assertFalse(report["promotion"])
            self.assertTrue(report["migrationRehearsal"]["rolledBack"])
            self.assertEqual(report["migrationRehearsal"]["aerisApplied"], ["0002_extra.sql"])
            self.assertEqual(report["migrationRehearsal"]["dsApplied"], ["0002_extra.sql"])
            self.assertEqual(report["rpoSeconds"], 50.0)


if __name__ == "__main__":
    unittest.main()
