import copy
import unittest
from unittest.mock import patch

from cryptography.exceptions import InvalidTag

import bundle
import finance_chain as chain
from policy import retention
from vault import digest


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
