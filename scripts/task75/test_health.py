import json
import unittest

from health import summary


class Status(unittest.TestCase):
    now = 2000000

    def event(self, store, action="VERIFIED", root="a", at=1999990, **extra):
        return json.dumps(dict({
            "result": action, "destination": store, "root": root * 64,
            "at": at, "objects": 5, "bytes": 30, "stored": 40, "capture": 1999900,
            "promotion": False, "rpoSeconds": 75, "rtoSeconds": 15,
            "note": "must not appear", "subject": "private",
        }, **extra))

    def test_missing_is_unknown_not_zero(self):
        result = summary([], self.now)
        self.assertEqual(result["status"], "REVIEW")
        self.assertIsNone(result["latestAttempt"]["Drive"])
        self.assertIsNone(result["pairedCapture"])
        self.assertIn("CHECK_DRILLS", result["issues"])

    def test_independent_drill_is_not_publication(self):
        events = [self.event("R2"), self.event("Drive", "ISOLATED")]
        result = summary(events, self.now)
        self.assertIn("NO_PAIRED_RECEIPT", result["issues"])
        self.assertIsNone(result["latestAttempt"]["Drive"])

    def test_cross_root_cannot_prove_pair(self):
        events = [self.event("R2"), self.event("Drive", root="b"),
                  self.event("R2", "ISOLATED"), self.event("Drive", "ISOLATED", "b")]
        result = summary(events, self.now)
        self.assertIn("NO_PAIRED_RECEIPT", result["issues"])
        self.assertIn("CHECK_DRILLS", result["issues"])

    def test_failure_replay_and_redaction(self):
        events = [self.event(s, a) for s in ("R2", "Drive") for a in ("VERIFIED", "ISOLATED")]
        events.append(self.event("Drive", "FAILED", at=self.now - 2))
        self.assertIn("FAILURE_AFTER_VERIFICATION", summary(events, self.now)["issues"])
        events.append(self.event("Drive", at=self.now - 1))
        result = summary(events, self.now)
        self.assertEqual(result["status"], "RECORDED")
        self.assertFalse(result["promotion"])
        for text in ("a" * 64, "private", "must not appear"):
            self.assertNotIn(text, json.dumps(result))
        events.append(self.event("R2", "READY", "b", at=self.now))
        self.assertIn("CHECK_LATEST_ATTEMPT", summary(events, self.now)["issues"])

    def test_age_uses_capture_not_retry(self):
        events = [self.event(s, capture=self.now - 86400) for s in ("R2","Drive")]
        self.assertIn("DAILY_OVERDUE", summary(events, self.now)["issues"])

    def test_reject_untrusted_fields_and_inconsistent_totals(self):
        for fields in [{"at": True}, {"at": self.now + 1}, {"bytes": 55}, {"stored": -1},
                       {"promotion": True}, {"capture": 1999991}, {"at": float("nan")}]:
            with self.assertRaises(ValueError):
                summary([self.event("R2"), self.event("Drive", **fields)], self.now)
        with self.assertRaises(ValueError):
            summary(["{"], self.now)
