"""Local-only Task75 finance transfer journal, separate from either product database."""

import sqlite3
from contextlib import contextmanager

from bundle import load, local
from finance_store import _manifest, _verify, dependencies, publish_pair
from vault import digest, encode, require


def initialize(path):
    # Never silently reinitialize a lost or corrupted catalog during resume.
    with path.open("xb"):
        pass
    with _journal(path) as db:
        db.execute("""CREATE TABLE checkpoints(
            seq INTEGER PRIMARY KEY,
            pin TEXT NOT NULL UNIQUE,
            capture REAL NOT NULL,
            verified INTEGER NOT NULL DEFAULT 0 CHECK(verified IN (0,1))
        ) STRICT""")
        db.execute("CREATE UNIQUE INDEX one_pending ON checkpoints(verified) WHERE verified=0")


@contextmanager
def _journal(path):
    db = sqlite3.connect(path.resolve().as_uri() + "?mode=rw", uri=True, timeout=0)
    try:
        with db:
            db.execute("BEGIN IMMEDIATE")
            yield db
    finally:
        db.close()


def _state(db):
    verified = db.execute(
        "SELECT pin FROM checkpoints WHERE verified=1 ORDER BY seq DESC LIMIT 1"
    ).fetchone()
    pending = db.execute("SELECT pin FROM checkpoints WHERE verified=0").fetchone()
    return (verified[0] if verified else None, pending[0] if pending else None)


def state(path):
    """Private operator information. Check against independent custody before use."""
    with _journal(path) as db:
        return _state(db)


def _check_next(previous, pin, keys):
    report = _verify(pin, local, keys)
    index, ids, _ = _manifest(pin, local, keys)
    if previous is None:
        require(not ids, "missing base")
    else:
        old = _verify(previous, local, keys)
        require(report["capture"] > old["capture"], "older checkpoint")
        if ids:
            prior_index, prior_ids, _ = _manifest(previous, local, keys)
            require(index == prior_index and ids[:-1] == prior_ids, "not next segment")
    return report


def stage(path, previous, pin, keys):
    """Persist the pending pin before any transfer. A new full base starts a new series."""
    with _journal(path) as db:
        active, pending = _state(db)
        require(active == previous, "stale cursor")
        require(pending is None or pending == pin, "resume pending first")
        report = _check_next(previous, pin, keys)
        if pending is None:
            db.execute("INSERT INTO checkpoints(pin,capture) VALUES(?,?)",
                       (pin, report["capture"]))


def resume(path, previous, pin, keys, stores):
    """One owner per journal. A crash before commit leaves the same pending pin."""
    with _journal(path) as db:
        require(_state(db) == (previous, pin) and pin is not None, "stale cursor")
        expected = _check_next(previous, pin, keys)
        stored = db.execute("SELECT capture FROM checkpoints WHERE pin=?", (pin,)).fetchone()
        require(stored == (expected["capture"],), "checkpoint mismatch")
        result = publish_pair(pin, keys, stores)
        if result["verified"]:
            require(all(r == expected for r in result["copies"].values()), "receipt mismatch")
            changed = db.execute(
                "UPDATE checkpoints SET verified=1 WHERE pin=? AND verified=0 AND capture=?",
                (pin, expected["capture"]),
            )
            require(changed.rowcount == 1, "checkpoint mismatch")
        return result


def _inventory(db):
    return db.execute("SELECT seq,pin,capture,verified FROM checkpoints ORDER BY seq").fetchall()


def inventory_digest(path):
    """Checkpoint this value independently when the journal changes, never at deletion time."""
    with _journal(path) as db:
        return digest(encode(_inventory(db)))


def retention_dependencies(path, expected_state, expected_inventory, keys, now):
    """Caller must hold the operator lock across this read and retention planning."""
    protected = set()
    with _journal(path) as db:
        require(_state(db) == expected_state and expected_state != (None, None), "stale cursor")
        rows = _inventory(db)
        require(digest(encode(rows)) == expected_inventory, "inventory mismatch")
        for _, pin, capture, verified in rows:
            require(0 < capture <= now, "clock")
            _, _, tip = _manifest(pin, local, keys)
            days = load(tip, local, keys).get("financeDays", 180)
            require(type(days) is int and 180 <= days <= 36500, "unsafe finance retention")
            if not verified or pin in expected_state or capture > now - days * 86400:
                require(_verify(pin, local, keys)["capture"] == capture, "capture mismatch")
                protected.update(dependencies(pin, local, keys))
    return protected
