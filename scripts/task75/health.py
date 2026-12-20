"""Read-only Task75 audit summary. Never opens a snapshot or contacts a store."""

import json
import math
import os
import re
import time
from pathlib import Path

STORES = ("R2", "Drive")


def number(value):
    if type(value) not in (int, float) or not math.isfinite(value) or value < 0:
        raise ValueError("invalid measurement")
    return value


def read_audit(lines, now):
    number(now)
    if not now:
        raise ValueError("clock")
    copies = {}
    drills = {}
    captures = {}
    rehearsals = {}
    ready = {}
    last_error = None
    for line in lines:
        event = json.loads(line)
        when = number(event["at"])
        if not 0 < when <= now:
            raise ValueError("audit clock")
        action = event["result"]
        if action in ("PLAN", "LEGACY_ISOLATED", "BOTH_VERIFIED"):
            continue
        root = event.get("root")
        store = event.get("destination")
        if action == "FAILED":
            last_error = max(last_error or 0, when)
            if root is None and store is None:
                continue
        if not isinstance(root, str) or not re.fullmatch("[a-f0-9]{64}", root):
            raise ValueError("unknown root")
        if action == "READY":
            ready[root] = max(when, ready.get(root, 0))
            continue
        if store not in STORES or action not in ("VERIFIED", "ISOLATED", "FAILED"):
            raise ValueError("unknown event")
        key = (root, store)
        if action == "FAILED":
            if copies.get(key, {}).get("at", 0) <= when:
                copies[key] = {"at": when, "result": action}
            continue
        capture = number(event["capture"])
        if not 0 < capture <= when or event["promotion"] is not False:
            raise ValueError("invalid rehearsal")
        if any(type(event[k]) is not int or event[k] < 0 for k in ("objects", "bytes")):
            raise ValueError("invalid sizes")
        signature = (capture, event["objects"], event["bytes"])
        if captures.setdefault(root, signature) != signature:
            raise ValueError("conflicting copies")
        if action == "ISOLATED":
            rehearsals[key] = max(when, rehearsals.get(key, 0))
            if drills.get(store, {}).get("at", 0) <= when:
                drills[store] = {"at": when, "capture": capture,
                                 "rtoSeconds": number(event["rtoSeconds"]),
                                 "rpoSeconds": number(event["rpoSeconds"])}
            continue
        if type(event["stored"]) is not int or event["stored"] <= 0:
            raise ValueError("invalid stored bytes")
        # A success must be strictly newer than a failure to clear it.
        if copies.get(key, {}).get("at", 0) < when:
            copies[key] = {"at": when, "result": action, "stored": event["stored"]}

    return copies, captures, ready, drills, rehearsals, last_error


def summary(lines, now):
    copies, captures, ready, drills, rehearsals, last_error = read_audit(lines, now)
    newest = max(((at, root) for root, at in ready.items()), default=None)
    paired = []
    for root, (capture, _, _) in captures.items():
        entries = [copies.get((root, store), {}) for store in STORES]
        if all(e.get("result") == "VERIFIED" for e in entries):
            paired.append((capture, max(e["at"] for e in entries), root))
    best = max(paired, default=None)
    latest = max(((e["at"], root) for (root, _), e in copies.items()), default=None)
    if newest and (not latest or newest[0] > latest[0]):
        latest = newest
    current = latest[1] if latest else None
    if newest and newest[1] not in {r[2] for r in paired}:
        current = newest[1]
    issues = []
    if not best:
        issues.append("NO_PAIRED_RECEIPT")
    elif now - best[0] >= 86400:
        issues.append("DAILY_OVERDUE")
    if current and (not best or current != best[2]):
        issues.append("CHECK_LATEST_ATTEMPT")
    if last_error and (not best or last_error >= best[1]):
        issues.append("FAILURE_AFTER_VERIFICATION")
    last_drill = max((min(rehearsals.get((root, store), 0) for store in STORES)
                      for root in captures), default=0)
    if not last_drill or now - last_drill >= 14 * 86400:
        issues.append("CHECK_DRILLS")
    return {
        "status": "REVIEW" if issues else "RECORDED",
        "issues": issues,
        "pairedCapture": best[0] if best else None,
        "pairedVerifiedAt": best[1] if best else None,
        "latestAttempt": {store: copies.get((current, store)) for store in STORES},
        "lastFailure": last_error,
        "pairedDrillOldestAt": last_drill or None,
        "lastIsolated": {store: drills.get(store) for store in STORES},
        "promotion": False,
    }


def main():
    try:
        audit = Path(os.environ["LOCALAPPDATA"]) / "AerisVault" / "audit.jsonl"
        with audit.open(encoding="utf-8") as stream:
            result = summary(stream, time.time())
    except (OSError, KeyError, TypeError, ValueError, OverflowError):
        result = {"status": "UNKNOWN", "issues": ["AUDIT_UNAVAILABLE"], "promotion": False}
    print(json.dumps(result, allow_nan=False))
    return 0 if result["status"] == "RECORDED" else 1


if __name__ == "__main__":
    raise SystemExit(main())
