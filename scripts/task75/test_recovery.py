import copy
import json
import os
import sqlite3
import tempfile
import time
import unittest
from pathlib import Path
from unittest.mock import patch

from cryptography.exceptions import InvalidTag

import bundle
import policy
import replicate
import run
import verify


class Memory:
    def __init__(self):
        self.data = {}

    def read(self, name):
        return self.data[name]

    def put(self, name, data):
        if self.data.setdefault(name, data) != data:
            raise ValueError()


class Recovery(unittest.TestCase):
    def setUp(self):
        self.keys = [b"a" * 32, b"b" * 32]
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        for module in (bundle, run):
            p = patch.object(module, "vault", Path(self.tmp.name))
            p.start()
            self.addCleanup(p.stop)

    def test_envelope(self):
        payload = {"data": "synthetic marker"}
        a = bundle.encrypted(payload, self.keys)
        self.assertNotIn(b"synthetic marker", a)
        self.assertNotEqual(a, bundle.encrypted(payload, self.keys))
        self.assertEqual(bundle.decrypt(a, self.keys), payload)
        for k in ([b"c" * 32, self.keys[1]], [self.keys[0], b"c" * 32]):
            with self.assertRaises(InvalidTag):
                bundle.decrypt(a, k)
        for off in (5, 8, -1):
            data = bytearray(a)
            data[off] ^= 1
            with self.assertRaises(InvalidTag):
                bundle.decrypt(bytes(data), self.keys)

    def test_sql(self):
        im = {
            "ddl": [
                {
                    "type": "table",
                    "name": "t",
                    "sql": "CREATE TABLE t(id INTEGER PRIMARY KEY, n BLOB, x INTEGER GENERATED ALWAYS AS (id*2))",
                }
            ],
            "data": {
                "t": {
                    "columns": ["__rid__", "id", "n", "x"],
                    "rows": [[9, 9, [0, 255], 18]],
                }
            },
        }
        db = verify.restore(im)
        self.addCleanup(db.close)
        self.assertEqual(db.execute("select n from t").fetchone()[0], b"\0\xff")
        with self.assertRaises(sqlite3.OperationalError):
            db.execute("delete from t")
        im["data"]["t"]["rows"][0][-1] = 0
        with self.assertRaises(RuntimeError):
            verify.restore(im)

    def test_refund_ledger_versions(self):
        snap = {"start": 1, "images": [{"data": {}}, {"data": {}}]}
        with self.assertRaisesRegex(RuntimeError, "refund ledger"):
            bundle.finance_payload(snap, True, 3)
        refund = {
            "columns": ["id", "payment_order_id", "user_id", "user_membership_id",
                        "refund_amount_cents", "currency", "reason", "actor_user_id",
                        "actor_username", "refunded_at"],
            "rows": [["r", "o", "u", "m", 800, "CNY", "private note", "a", "staff", "now"]],
        }
        snap["images"][0]["data"]["task32_membership_refunds"] = refund
        self.assertEqual(bundle.finance_payload(snap, True, 2)["tables"], [{}, {}])
        payload = bundle.finance_payload(snap, True, 3)
        rows = payload["tables"][0]["task32_membership_refunds"]["rows"]
        self.assertEqual(rows, [["r", "o", "u", "m", 800, "CNY", "a", "now"]])
        refund["rows"][0][4] = 799
        self.assertNotEqual(payload, bundle.finance_payload(snap, True, 3))
        with self.assertRaisesRegex(RuntimeError, "finance version"):
            bundle.finance_payload(snap, True, 4)

    def test_retries(self):
        with patch("replicate.time.sleep") as wait:
            from unittest.mock import Mock

            f = Mock(side_effect=[TimeoutError(), TimeoutError(), 7])
            self.assertEqual(replicate.retry(f), 7)
            self.assertEqual(wait.call_count, 2)

    def test_resume_partial(self):
        part = bundle.persist(bundle.encrypted({"data": 1}, self.keys))
        root = bundle.persist(
            bundle.encrypted({"files": [], "finance": part}, self.keys)
        )
        first, second = Memory(), Memory()
        events = []

        def drill(tag, read, keys):
            bundle.load(tag, read, keys)
            bundle.load(part, read, keys)
            return {"capture": time.time()}

        with patch("replicate.drill", side_effect=drill):
            put = second.put

            def interrupt(n, b):
                if n == root:
                    raise ValueError("sensitive")
                put(n, b)

            second.put = interrupt
            self.assertFalse(
                run.replicate(
                    root,
                    self.keys,
                    {"R2": lambda: first, "Drive": lambda: second},
                    events.append,
                )
            )
            self.assertNotIn("sensitive", json.dumps(events))
            self.assertIn(root + ".complete", first.data)
            self.assertEqual(list(second.data), [part])
            second.put = put
            replicate.publish(second, root, self.keys)
            self.assertEqual(first.data, second.data)
            second.data[part] = b"broken"
            with self.assertRaises(RuntimeError):
                replicate.recover(second, root, self.keys)

    def test_reuse(self):
        stamp = ["etag", "time", 1]
        with (
            patch("bundle.version", return_value=stamp),
            patch("bundle.obj", return_value=b"x") as fetch,
        ):
            first = bundle.pack_files([("b", "k")], self.keys, [])
            self.assertEqual(first, bundle.pack_files([("b", "k")], self.keys, first))
            self.assertEqual(fetch.call_count, 1)

    @unittest.skipUnless(os.name == "nt", "Windows operator lock")
    def test_operator_lock(self):
        import msvcrt

        with patch("sys.argv", ["run.py", "daily"]), patch("run.execute", return_value=True) as execute:
            with (run.vault / "operator.lock").open("a+b") as other:
                msvcrt.locking(other.fileno(), msvcrt.LK_NBLCK, 1)
                with self.assertRaises(OSError):
                    run.main()
                execute.assert_not_called()
            self.assertTrue(run.main())
            execute.assert_called_once()

    def test_verified_cursor(self):
        cursor = run.vault / "verified-1"
        stores = {"R2": Memory, "Drive": Memory}
        events = []
        old, new = [
            bundle.persist(bundle.encrypted({"capture": {"start": t}}, self.keys))
            for t in (10, 20)
        ]

        def send(tag, targets=stores):
            return run.publish_snapshot(tag, self.keys, targets, events.append, cursor)

        with patch("run.publish", return_value={}):
            self.assertTrue(send(old, {"R2": Memory}))
            self.assertFalse(cursor.exists())
            self.assertTrue(send(old))
            self.assertEqual(cursor.read_text(), old)
            with patch("run.publish", side_effect=[{}, TimeoutError()]):
                self.assertFalse(send(new))
            self.assertEqual(cursor.read_text(), old)
            with patch("pathlib.Path.replace", side_effect=OSError()), self.assertRaises(OSError):
                send(new)
            self.assertEqual(cursor.read_text(), old)
            self.assertTrue(send(new))
            self.assertTrue(send(new))
            self.assertTrue(send(old))
            self.assertEqual(cursor.read_text(), new)
        self.assertEqual([e["root"] for e in events if e["result"] == "BOTH_VERIFIED"], [old, new])

    def test_plan_rejects_stale_success_and_protects_failed_copy(self):
        from argparse import Namespace

        day = 86400
        clock = 200 * day
        def snapshot(at):
            return bundle.persist(bundle.encrypted({
                "files": [], "finance": bundle.persist(bundle.encrypted({"start": at}, self.keys)),
                "capture": {"start": at},
            }, self.keys))

        old, new = snapshot(day), snapshot(clock - 50)
        (run.vault / "holds.json").write_text("[]")
        events = [{"result": "READY", "root": old, "at": day + 1}]
        def event(root, store, outcome):
            events.append({"root": root, "destination": store, "result": outcome,
                           "at": clock - 30 + len(events),
                           "promotion": False, "objects": 0, "bytes": 0, "stored": 82,
                           "capture": day if root == old else clock - 50})

        def plan():
            (run.vault / "audit.jsonl").write_text("\n".join(map(json.dumps, events)))
            with patch("run.key", side_effect=self.keys), patch("run.record") as record, patch("run.time.time", return_value=clock):
                run.execute(Namespace(mode="plan", store=None), None)
                return record.call_args.args[0]["eligible"]

        event(new, "R2", "VERIFIED")
        event(new, "Drive", "VERIFIED")
        self.assertIn(old, plan())
        event(new, "Drive", "FAILED")
        self.assertEqual(plan(), [])
        events[-2], events[-1] = events[-1], events[-2]
        self.assertEqual(plan(), [])
        events[-1]["at"] = events[-2]["at"]
        self.assertEqual(plan(), [])
        event(new, "R2", "VERIFIED")
        self.assertEqual(plan(), [])
        event(new, "Drive", "VERIFIED")
        self.assertIn(old, plan())
        event(old, "Drive", "FAILED")
        self.assertEqual(plan(), [])
        event(old, "Drive", "VERIFIED")
        self.assertIn(old, plan())
        events[-1]["capture"] += 1
        with self.assertRaisesRegex(RuntimeError, "capture"):
            plan()
        events.pop()
        events.pop()
        events[0].update(result="ISOLATED", destination="Drive", rtoSeconds=0,
                         rpoSeconds=1, objects=0, bytes=0, capture=day, promotion=False)
        self.assertEqual(plan(), [])

    def test_retention(self):
        now = 40 * 86400
        history = [
            {
                "at": 10 * 86400,
                "root": "old",
                "parts": ["shared", "unique", "money"],
                "finance": "money",
                "verified": set(),
            },
            {"at": now, "root": "new", "parts": ["shared", "new-money"], "finance": "new-money", "verified": {"R2"}},
        ]
        self.assertFalse(policy.retention(history, now, set()))
        history[1]["verified"].add("Drive")
        self.assertFalse(policy.retention(history, now, {"unique"}))
        self.assertEqual(policy.retention(history, now, set()), ["old", "unique"])

        deadline = history[0]["at"] + 180 * 86400
        self.assertEqual(policy.retention(history, deadline - 1, set()), ["old", "unique"])
        self.assertEqual(policy.retention(history, deadline, set()), ["money", "old", "unique"])
        self.assertFalse(policy.retention(history, deadline, {"money"}))
        history[1]["parts"].append("money")
        self.assertEqual(policy.retention(history, deadline, set()), ["old", "unique"])
        del history[0]["finance"]
        with self.assertRaisesRegex(RuntimeError, "finance inventory"):
            policy.retention(history, deadline, set())

    def test_fences(self):
        a = sqlite3.connect(":memory:")
        self.addCleanup(a.close)
        a.executescript(
            "create table task12_users(id,deleted);insert into task12_users values('u',0)"
        )
        past = {
            "start": 1,
            "end": 2,
            "images": [
                {
                    "ddl": [],
                    "data": {
                        "task12_users": {
                            "columns": ["id", "deleted"],
                            "rows": [["u", 0]],
                        },
                        "task13_payment_orders": {
                            "columns": ["state"],
                            "rows": [["pending"]],
                        },
                    },
                },
                {"ddl": [], "data": {}},
            ],
        }
        current = copy.deepcopy(past)
        current.update(start=3, end=4, before=["a", "d"], after=["a", "d"])

        def check():
            return policy.compare(past, current, (a, None), 5)

        with patch("policy.references", return_value={}):
            self.assertFalse(check()["promotion"])
            t = current["images"][0]["data"]
            t["task73_tombstones"] = {"columns": ["subject"], "rows": [["u"]]}
            with self.assertRaisesRegex(RuntimeError, "tombstone"):
                check()
            del t["task73_tombstones"]
            t["task13_payment_orders"]["rows"] = [["cancelled"]]
            with self.assertRaisesRegex(RuntimeError, "lifecycle"):
                check()
            t["task13_payment_orders"]["rows"] = [["pending"]]
            current["images"][1]["data"]["ds_wallet_postings"] = {
                "columns": ["id"],
                "rows": [["later"]],
            }
            with self.assertRaisesRegex(RuntimeError, "journal"):
                check()
        with (
            patch("policy.references", side_effect=[{}, {"expired": 1}]),
            self.assertRaisesRegex(RuntimeError, "expired"),
        ):
            check()

    def test_schema_drift(self):
        with self.assertRaisesRegex(RuntimeError, "unreviewed"):
            verify.validate(
                {
                    "before": ["a", "b"],
                    "after": ["a", "b"],
                    "images": [{"ddl": []}, {"ddl": []}],
                }
            )
        with self.assertRaisesRegex(RuntimeError, "drift"):
            verify.validate({"before": ["a", "b"], "after": ["a", "c"]})

    def test_drive_permissions(self):
        with (
            patch.dict("os.environ", T75_DRIVE_FOLDER="private"),
            patch.object(
                replicate.Drive,
                "request",
                return_value=b'{"shared":true,"ownedByMe":true}',
            ),
            self.assertRaisesRegex(RuntimeError, "permissions"),
        ):
            replicate.Drive()

    def test_r2_permissions(self):
        import destinations

        with (
            patch.object(destinations.s, "api", return_value={"enabled": True}),
            self.assertRaisesRegex(RuntimeError, "privacy"),
        ):
            destinations.private()

    def test_private_alert(self):
        run.record({"result": "FAILED", "stage": "fixture"})
        self.assertEqual(
            (run.vault / "alerts.jsonl").read_bytes(),
            (run.vault / "audit.jsonl").read_bytes(),
        )


if __name__ == "__main__":
    unittest.main()
