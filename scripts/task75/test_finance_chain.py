import copy
import unittest
import tempfile
import sqlite3
from pathlib import Path
from unittest.mock import patch

from cryptography.exceptions import InvalidTag

import bundle
import finance_chain as chain
import finance_store as transfer
import finance_journal as journal
from policy import retention
from vault import digest


class Replica:
    def __init__(self):
        self.objects = {}

    def put(self, name, data):
        if self.objects.setdefault(name, data) != data:
            raise RuntimeError("conflict")

    def read(self, name):
        return self.objects[name]


class Chain(unittest.TestCase):
    def setUp(self):
        self.keys = [b"1"*32, b"2"*32]
        self.store = {}
        self.read = self.store.__getitem__
        self.snap = {
            "start": 3601, "end": 3602, "before": ["a", "d"], "after": ["a", "d"],
            "images": [
                {"ddl": [], "data": {
                    "task32_membership_refunds": {
                        "columns": ["id", "payment_order_id", "user_id", "user_membership_id",
                                    "refund_amount_cents", "currency", "actor_user_id",
                                    "refunded_at", "reason"],
                        "rows": [],
                    },
                    "task48_knowledge_documents": {"private": "not financial"},
                }},
                {"ddl": [], "data": {"ds_wallet_postings": {
                    "columns": ["id", "amount_micros"], "rows": [["p1", 10]]}}},
            ],
        }
        # Fixture isolates chaining logic. Production calls verify.validate for
        # every incoming full capture before constructing any encrypted segment.
        self.check = self.enterContext(patch("finance_chain.validate", return_value=[]))
        payload = bundle.finance_payload(self.snap, True, 3)
        self.base = self.keep(bundle.encrypted(payload, self.keys))
        self.root = {"format": 2, "finance_version": 3, "extended": True,
                     "capture": copy.deepcopy(self.snap), "finance": self.base}
        self.daily = self.keep(bundle.encrypted(self.root, self.keys))
        self.index = self.keep(chain.start_chain(self.daily, self.read, self.keys))
        self.snap["start"] += 3600
        self.snap["end"] += 3600

    def keep(self, data):
        name = digest(data)
        self.store[name] = data
        return name

    def append(self, ids, tip):
        return self.keep(chain.next_segment(self.index, ids, tip, self.snap, self.read, self.keys))

    def test_replay_without_daily_root(self):
        del self.store[self.daily]
        silent = self.append([], self.index)
        self.assertEqual(bundle.load(silent, self.read, self.keys)["changes"], [{}, {}])
        self.snap.update(start=10801, end=10802, before=["b","e"], after=["b","e"])
        self.snap["images"][1]["data"]["ds_wallet_postings"]["rows"].append(["p2", 30])
        self.snap["images"][0]["data"]["task32_membership_refunds"]["rows"].append(
            ["r", "o", "u", "m", 50, "CNY", "a", "now", "private reason"])
        latest = self.append([silent], silent)
        delta = bundle.load(latest, self.read, self.keys)
        self.assertNotIn("private", str(delta))
        self.assertNotIn("task48", str(delta))
        self.assertEqual(chain.verify_chain(self.index, [silent, latest], latest, self.read, self.keys),
                         {"capture": 10801, "segments": 2, "promotion": False})
        held = chain.protected_objects(self.index, [silent, latest], latest, self.read, self.keys)
        self.assertEqual(held, {self.base, self.index, silent, latest})
        now = 182 * 86400
        history = [
            {"root": self.daily, "at": 3601, "verified": {"R2", "Drive"},
             "finance": self.base, "parts": [self.base, "private-file"]},
            {"root": "new", "at": now, "verified": {"R2", "Drive"},
             "finance": "new-money", "parts": ["new-money"]},
        ]
        self.assertEqual(set(retention(history, now, set(), finance_dependencies=held)),
                         {self.daily, "private-file"})
        self.assertIn(self.base, retention(history, now, set()))
        for ids in ([latest], [latest, silent], [silent, silent], [silent], []):
            with self.assertRaises(RuntimeError):
                chain.verify_chain(self.index, ids, latest, self.read, self.keys)
        with self.assertRaisesRegex(RuntimeError, "missing tail"):
            self.append([], silent)
        delta["changes"][1]["ds_wallet_postings"]["rows"].pop()
        invalid = self.keep(bundle.encrypted(delta, self.keys))
        with self.assertRaisesRegex(RuntimeError, "replay mismatch"):
            chain.verify_chain(self.index, [silent, invalid], invalid, self.read, self.keys)

    def test_bad_clock_and_schema(self):
        for start in (3601, 10801):
            self.snap.update(start=start, end=start+1)
            with self.assertRaisesRegex(RuntimeError, "hour gap"):
                self.append([], self.index)
        self.snap.update(start=7201, end=7202)
        self.snap["images"][0]["ddl"].append("changed")
        with self.assertRaisesRegex(RuntimeError, "schema"):
            self.append([], self.index)

    def test_immutable_and_version_evidence(self):
        self.snap["images"][1]["data"]["ds_wallet_postings"]["rows"][0][1] = 9
        with self.assertRaisesRegex(RuntimeError, "bookmark"):
            self.append([], self.index)
        self.snap.update(before=["a","e"], after=["a","e"])
        with self.assertRaisesRegex(RuntimeError, "posting history"):
            self.append([], self.index)
        self.check.side_effect = RuntimeError("drift")
        with self.assertRaisesRegex(RuntimeError, "drift"):
            self.append([], self.index)

    def test_pin_and_key(self):
        with self.assertRaises(InvalidTag):
            chain.verify_chain(self.index, [], self.index, self.read, self.keys[::-1])
        self.store[self.base] += b"x"
        with self.assertRaisesRegex(RuntimeError, "sha"):
            chain.verify_chain(self.index, [], self.index, self.read, self.keys)

    def test_day_rollover_and_missing_base(self):
        ids = []
        tip = self.index
        for _ in range(24):
            tip = self.append(ids, tip)
            ids.append(tip)
            self.snap["start"] += 3600
            self.snap["end"] += 3600
        self.assertEqual(chain.verify_chain(self.index, ids, tip, self.read, self.keys)["segments"], 24)
        with self.assertRaisesRegex(RuntimeError, "sequence"):
            self.append(ids, tip)
        del self.store[self.base]
        with self.assertRaises(KeyError):
            chain.protected_objects(self.index, ids, tip, self.read, self.keys)

    def test_full_base_required(self):
        self.root["finance_version"] = 2
        legacy = self.keep(bundle.encrypted(self.root, self.keys))
        with self.assertRaisesRegex(RuntimeError, "new full"):
            chain.start_chain(legacy, self.read, self.keys)

    def setup_replicas(self):
        path = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.enterContext(patch.object(bundle, "vault", path))
        for tag, data in self.store.items():
            self.assertEqual(bundle.persist(data), tag)
        base = transfer.prepare_base(self.daily, self.keys)
        self.snap["images"][1]["data"]["ds_wallet_postings"]["rows"].append(["p2", 99])
        self.snap.update(before=["a", "e"], after=["a", "e"])
        pin = transfer.prepare_hour(base, self.snap, self.keys)
        first, second = Replica(), Replica()
        return base, pin, first, second, {"R2": lambda: first, "Drive": lambda: second}

    def test_transfer_interrupted_and_resumed(self):
        base, pin, first, second, stores = self.setup_replicas()
        marker = pin + ".complete"
        original = second.put

        def fail_manifest(name, data):
            if name == pin:
                raise RuntimeError("private upstream detail")
            original(name, data)

        with patch.object(second, "put", side_effect=fail_manifest):
            result = transfer.publish_pair(pin, self.keys, stores)
        self.assertFalse(result["verified"])
        self.assertNotIn("private", str(result))
        self.assertIn(marker, first.objects)
        self.assertNotIn(marker, second.objects)
        with self.assertRaises(KeyError):
            transfer.recover(second, pin, self.keys)
        written = dict(first.objects)
        result = transfer.publish_pair(pin, self.keys, stores)
        self.assertTrue(result["verified"])
        self.assertFalse(result["promotion"])
        self.assertEqual(first.objects, written)
        self.assertEqual(first.objects, second.objects)
        self.assertNotIn(self.daily, written)
        self.assertNotIn(base, written)
        with patch.object(transfer, "local", side_effect=AssertionError("no local fallback")):
            for store in (first, second):
                self.assertEqual(transfer.dependencies(pin, store.read, self.keys), set(written) - {marker})
                self.assertEqual(transfer.recover(store, pin, self.keys),
                                 {"capture": 7201, "segments": 1, "promotion": False})

    def test_transfer_refuses_bad_copy_before_marker(self):
        _, pin, first, second, stores = self.setup_replicas()
        with patch.object(first, "read", return_value=b"corrupt"):
            result = transfer.publish_pair(pin, self.keys, stores)
        self.assertFalse(result["verified"])
        self.assertNotIn(pin + ".complete", first.objects)
        self.assertIn(pin + ".complete", second.objects)
        second.objects[self.base] = b"conflict"
        self.assertFalse(transfer.publish_pair(pin, self.keys, stores)["verified"])
        self.assertEqual(second.objects[self.base], b"conflict")
        with self.assertRaisesRegex(RuntimeError, "sha"):
            transfer.recover(second, pin, self.keys)

    def test_marker_is_scoped_to_finance_and_pin(self):
        base, pin, first, _, stores = self.setup_replicas()
        with self.assertRaisesRegex(RuntimeError, "destinations"):
            transfer.publish_pair(pin, self.keys, {"R2": stores["R2"]})
        self.assertFalse(first.objects)
        duplicate = {"R2": stores["R2"], "Drive": stores["R2"]}
        self.assertFalse(transfer.publish_pair(pin, self.keys, duplicate)["verified"])
        transfer.publish(first, pin, self.keys)
        first.objects[pin + ".complete"] = transfer._marker(base)
        with self.assertRaisesRegex(RuntimeError, "incomplete"):
            transfer.recover(first, pin, self.keys)
        with self.assertRaisesRegex(RuntimeError, "pin"):
            transfer.recover(first, "../other", self.keys)

    def test_marker_ack_loss_does_not_advance_pair(self):
        _, pin, first, second, stores = self.setup_replicas()
        read = second.read

        def lose_ack(name):
            if name.endswith(".complete"):
                raise TimeoutError()
            return read(name)

        with patch.object(second, "read", side_effect=lose_ack), patch("replicate.time.sleep") as sleep:
            result = transfer.publish_pair(pin, self.keys, stores)
            self.assertEqual(sleep.call_count, 3)
        self.assertEqual(first.objects, second.objects)
        self.assertFalse(result["verified"])
        self.assertIsNone(result["copies"]["Drive"])
        self.assertTrue(transfer.publish_pair(pin, self.keys, stores)["verified"])

    def test_journal_restart_and_dual_success_only(self):
        base, pin, first, second, stores = self.setup_replicas()
        path = bundle.vault / "transfer.sqlite"
        journal.initialize(path)
        with self.assertRaises(FileExistsError):
            journal.initialize(path)
        with self.assertRaisesRegex(RuntimeError, "missing base"):
            journal.stage(path, None, pin, self.keys)
        journal.stage(path, None, base, self.keys)
        self.assertEqual(journal.state(path), (None, base))
        with patch.object(second, "put", side_effect=RuntimeError("offline")):
            receipt = journal.resume(path, None, base, self.keys, stores)
        self.assertFalse(receipt["verified"])
        self.assertEqual(journal.state(path), (None, base))
        self.assertTrue(journal.resume(path, None, base, self.keys, stores)["verified"])
        self.assertEqual(journal.state(path), (base, None))
        journal.stage(path, base, pin, self.keys)
        journal.stage(path, base, pin, self.keys)
        with self.assertRaisesRegex(RuntimeError, "resume pending first"):
            journal.stage(path, base, base, self.keys)
        with self.assertRaisesRegex(RuntimeError, "stale cursor"):
            journal.resume(path, None, pin, self.keys, stores)
        with patch.object(first, "put", side_effect=KeyboardInterrupt):
            with self.assertRaises(KeyboardInterrupt):
                journal.resume(path, base, pin, self.keys, stores)
        self.assertEqual(journal.state(path), (base, pin))
        self.assertTrue(journal.resume(path, base, pin, self.keys, stores)["verified"])
        self.assertEqual(journal.state(path), (pin, None))
        with self.assertRaisesRegex(RuntimeError, "older checkpoint"):
            journal.stage(path, pin, base, self.keys)

    def test_journal_prevents_fork_and_overlapping_transfer(self):
        base, pin, _, _, stores = self.setup_replicas()
        path = bundle.vault / "finance.sqlite"
        journal.initialize(path)
        journal.stage(path, None, base, self.keys)
        journal.resume(path, None, base, self.keys, stores)
        self.snap.update(start=10801, end=10802)
        skipped = transfer.prepare_hour(pin, self.snap, self.keys)
        with self.assertRaisesRegex(RuntimeError, "not next segment"):
            journal.stage(path, base, skipped, self.keys)
        with journal._journal(path):
            with self.assertRaises(sqlite3.OperationalError):
                journal.stage(path, base, pin, self.keys)
        self.assertEqual(journal.state(path), (base, None))
        with self.assertRaises(sqlite3.OperationalError):
            journal.state(bundle.vault / "absent.sqlite")

    def test_journal_retains_both_active_and_pending_dependency_sets(self):
        base, pin, _, _, stores = self.setup_replicas()
        path = bundle.vault / "finance.sqlite"
        journal.initialize(path)
        journal.stage(path, None, base, self.keys)
        journal.resume(path, None, base, self.keys, stores)
        journal.stage(path, base, pin, self.keys)
        inventory = journal.inventory_digest(path)
        now = 190 * 86400
        expected = (transfer.dependencies(base, bundle.local, self.keys)
                    | transfer.dependencies(pin, bundle.local, self.keys))
        self.assertEqual(journal.retention_dependencies(path, (base, pin), inventory, self.keys, now), expected)
        with self.assertRaisesRegex(RuntimeError, "stale cursor"):
            journal.retention_dependencies(path, (base, None), inventory, self.keys, now)
        with self.assertRaisesRegex(RuntimeError, "clock"):
            journal.retention_dependencies(path, (base, pin), inventory, self.keys, 7200)
        with journal._journal(path) as db:
            db.execute("UPDATE checkpoints SET capture=1 WHERE verified=0")
        with patch("finance_journal.publish_pair") as publish:
            with self.assertRaisesRegex(RuntimeError, "checkpoint mismatch"):
                journal.resume(path, base, pin, self.keys, stores)
            publish.assert_not_called()
        self.assertEqual(journal.state(path), (base, pin))
        with self.assertRaisesRegex(RuntimeError, "inventory mismatch"):
            journal.retention_dependencies(path, (base, pin), inventory, self.keys, now)
        # Even a matching catalog cannot supersede the encrypted receipt.
        inventory = journal.inventory_digest(path)
        with self.assertRaisesRegex(RuntimeError, "capture mismatch"):
            journal.retention_dependencies(path, (base, pin), inventory, self.keys, now)
