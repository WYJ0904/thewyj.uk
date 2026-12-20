"""Durable Task75 backup & drill scheduler (cross-platform: Windows + POSIX VPS).

Supports:
- `daily_full`: full paired backup every 24h (scheduled 03:00 UTC+8)
- `hourly_finance`: hourly critical finance delta checkpoint every UTC hour
- `biweekly_drill`: paired isolated recovery drill every 14 days
- `pre_risk_backup`: extra pinned snapshot before high-risk migrations or fund cutovers

Guarantees:
- Exclusive mutex lock (`operator.lock`) preventing overlapping runs
- Durable SQLite job state (`scheduler.sqlite`, strictly separate from product DBs)
- Timeout enforcement, exponential-backoff retries, and crash recovery of stale running jobs
- Resumable checkpoint preservation (`resume_ref` holds exact READY root or pending pin)
- Formal production registration templates live under `ops/task75/` and stay disabled by default
"""

from __future__ import annotations

import json
import os
import sqlite3
import time
from concurrent.futures import ThreadPoolExecutor, TimeoutError as FutureTimeout
from contextlib import contextmanager
from pathlib import Path

from vault import encode, require

JOB_TYPES = ("daily_full", "hourly_finance", "biweekly_drill", "pre_risk_backup")

DEFAULT_INTERVALS = {
    "daily_full": 86400,
    "hourly_finance": 3600,
    "biweekly_drill": 14 * 86400,
    "pre_risk_backup": 0,  # triggered explicitly
}

DEFAULT_TIMEOUTS = {
    "daily_full": 1800,
    "hourly_finance": 300,
    "biweekly_drill": 900,
    "pre_risk_backup": 1800,
}


@contextmanager
def file_mutex(lock_path: Path):
    """Cross-platform non-blocking advisory mutex released automatically on exit/crash."""
    lock_path = Path(lock_path)
    lock_path.parent.mkdir(parents=True, exist_ok=True)
    handle = lock_path.open("a+b")
    try:
        if os.name == "nt":
            import msvcrt

            handle.seek(0)
            msvcrt.locking(handle.fileno(), msvcrt.LK_NBLCK, 1)
        else:
            import fcntl

            fcntl.flock(handle.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
        try:
            yield handle
        finally:
            if os.name == "nt":
                import msvcrt

                handle.seek(0)
                msvcrt.locking(handle.fileno(), msvcrt.LK_UNLCK, 1)
            else:
                import fcntl

                fcntl.flock(handle.fileno(), fcntl.LOCK_UN)
    finally:
        handle.close()


def init_scheduler_db(path: Path) -> None:
    path = Path(path)
    if path.exists():
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    with _db(path) as db:
        db.execute("""CREATE TABLE jobs(
            job_id TEXT PRIMARY KEY,
            job_type TEXT NOT NULL CHECK(job_type IN ('daily_full','hourly_finance','biweekly_drill','pre_risk_backup')),
            status TEXT NOT NULL CHECK(status IN ('running','succeeded','failed','interrupted_recoverable','timed_out')),
            resume_ref TEXT,
            reason TEXT,
            pid INTEGER,
            attempt INTEGER NOT NULL DEFAULT 1,
            max_attempts INTEGER NOT NULL DEFAULT 3,
            started_at REAL NOT NULL,
            lease_expires_at REAL NOT NULL,
            finished_at REAL,
            next_retry_at REAL,
            error_kind TEXT
        ) STRICT""")
        db.execute("CREATE INDEX idx_jobs_type_time ON jobs(job_type, started_at DESC)")


@contextmanager
def _db(path: Path):
    conn = sqlite3.connect(str(path), timeout=5)
    try:
        with conn:
            conn.execute("BEGIN IMMEDIATE")
            yield conn
    finally:
        conn.close()


def recover_stale_jobs(db_path: Path, now: float | None = None) -> int:
    """Transition crashed/expired `running` jobs into `interrupted_recoverable`."""
    init_scheduler_db(db_path)
    ts = time.time() if now is None else now
    recovered = 0
    with _db(db_path) as db:
        rows = db.execute(
            "SELECT job_id, resume_ref, lease_expires_at FROM jobs WHERE status='running'"
        ).fetchall()
        for job_id, _, lease_expires in rows:
            if lease_expires <= ts:
                db.execute(
                    """UPDATE jobs
                       SET status='interrupted_recoverable', finished_at=?, next_retry_at=?, error_kind='LEASE_EXPIRED'
                       WHERE job_id=? AND status='running'""",
                    (ts, ts, job_id),
                )
                recovered += 1
    return recovered


def is_due(db_path: Path, job_type: str, now: float | None = None, *, interval: int | None = None) -> bool:
    require(job_type in JOB_TYPES, "unknown job type")
    if job_type == "pre_risk_backup":
        return False
    init_scheduler_db(db_path)
    ts = time.time() if now is None else now
    period = DEFAULT_INTERVALS[job_type] if interval is None else interval
    with _db(db_path) as db:
        pending = db.execute(
            """SELECT next_retry_at FROM jobs
               WHERE job_type=? AND status IN ('interrupted_recoverable','failed','timed_out')
                 AND attempt < max_attempts
               ORDER BY started_at DESC LIMIT 1""",
            (job_type,),
        ).fetchone()
        if pending and (pending[0] is None or pending[0] <= ts):
            return True
        last_ok = db.execute(
            "SELECT finished_at FROM jobs WHERE job_type=? AND status='succeeded' ORDER BY finished_at DESC LIMIT 1",
            (job_type,),
        ).fetchone()
    if last_ok is None or last_ok[0] is None:
        return True
    return (ts - last_ok[0]) >= period


def latest_resumable(db_path: Path, job_type: str) -> dict | None:
    init_scheduler_db(db_path)
    with _db(db_path) as db:
        row = db.execute(
            """SELECT job_id, status, resume_ref, attempt, max_attempts, next_retry_at
               FROM jobs
               WHERE job_type=? AND status IN ('interrupted_recoverable','failed','timed_out')
                 AND attempt < max_attempts
               ORDER BY started_at DESC LIMIT 1""",
            (job_type,),
        ).fetchone()
    if not row:
        return None
    return {
        "jobId": row[0],
        "status": row[1],
        "resumeRef": row[2],
        "attempt": row[3],
        "maxAttempts": row[4],
        "nextRetryAt": row[5],
    }


def _record_audit(audit_path: Path | None, event: dict) -> None:
    if audit_path is None:
        return
    audit_path.parent.mkdir(parents=True, exist_ok=True)
    with audit_path.open("ab") as handle:
        handle.write(encode(dict(at=time.time(), **event)) + b"\n")
        handle.flush()
        os.fsync(handle.fileno())


def run_job(
    db_path: Path,
    lock_path: Path,
    job_type: str,
    worker_fn,
    *,
    reason: str | None = None,
    timeout_seconds: int | None = None,
    max_attempts: int = 3,
    audit_path: Path | None = None,
    now_fn=time.time,
    retry_base_seconds: int = 60,
) -> dict:
    """Run a scheduled Task75 job with mutex, lease, timeout, crash recovery, and resume."""
    require(job_type in JOB_TYPES, "unknown job type")
    if job_type == "pre_risk_backup":
        require(bool(reason and reason.strip()), "pre_risk_backup requires reason")
    init_scheduler_db(db_path)
    timeout = DEFAULT_TIMEOUTS[job_type] if timeout_seconds is None else timeout_seconds
    require(timeout > 0, "invalid timeout")

    with file_mutex(lock_path):
        ts = now_fn()
        recover_stale_jobs(db_path, now=ts)
        prior = latest_resumable(db_path, job_type)
        resume_ref = prior["resumeRef"] if prior else None
        attempt = (prior["attempt"] + 1) if prior else 1
        job_id = prior["jobId"] if prior else f"{job_type}-{int(ts * 1000)}-{os.getpid()}"

        with _db(db_path) as db:
            if prior:
                db.execute(
                    """UPDATE jobs
                       SET status='running', pid=?, attempt=?, started_at=?, lease_expires_at=?, error_kind=NULL
                       WHERE job_id=?""",
                    (os.getpid(), attempt, ts, ts + timeout, job_id),
                )
            else:
                db.execute(
                    """INSERT INTO jobs(job_id,job_type,status,resume_ref,reason,pid,attempt,max_attempts,started_at,lease_expires_at)
                       VALUES(?,?,'running',NULL,?,?,?, ?,?,?)""",
                    (job_id, job_type, reason, os.getpid(), attempt, max_attempts, ts, ts + timeout),
                )

        def set_resume_ref(ref: str) -> None:
            with _db(db_path) as db:
                db.execute("UPDATE jobs SET resume_ref=? WHERE job_id=?", (ref, job_id))

        try:
            with ThreadPoolExecutor(max_workers=1) as pool:
                future = pool.submit(worker_fn, resume_ref, set_resume_ref)
                result = future.result(timeout=timeout)
        except FutureTimeout:
            end = now_fn()
            next_retry = end + retry_base_seconds * (2 ** (attempt - 1)) if attempt < max_attempts else None
            with _db(db_path) as db:
                db.execute(
                    """UPDATE jobs SET status='timed_out', finished_at=?, next_retry_at=?, error_kind='TIMEOUT'
                       WHERE job_id=?""",
                    (end, next_retry, job_id),
                )
            _record_audit(audit_path, {"result": "JOB_TIMED_OUT", "jobType": job_type, "attempt": attempt})
            return {"ok": False, "jobId": job_id, "jobType": job_type, "status": "timed_out",
                    "attempt": attempt, "nextRetryAt": next_retry, "promotion": False}
        except Exception as exc:  # noqa: BLE001 - persist resumable state without leaking secrets
            end = now_fn()
            kind = type(exc).__name__
            next_retry = end + retry_base_seconds * (2 ** (attempt - 1)) if attempt < max_attempts else None
            with _db(db_path) as db:
                db.execute(
                    """UPDATE jobs SET status='failed', finished_at=?, next_retry_at=?, error_kind=?
                       WHERE job_id=?""",
                    (end, next_retry, kind, job_id),
                )
            _record_audit(audit_path, {"result": "JOB_FAILED", "jobType": job_type, "attempt": attempt, "kind": kind})
            return {"ok": False, "jobId": job_id, "jobType": job_type, "status": "failed",
                    "attempt": attempt, "errorKind": kind, "nextRetryAt": next_retry, "promotion": False}

        end = now_fn()
        with _db(db_path) as db:
            db.execute(
                """UPDATE jobs SET status='succeeded', finished_at=?, next_retry_at=NULL, error_kind=NULL
                   WHERE job_id=?""",
                (end, job_id),
            )
        _record_audit(audit_path, {
            "result": "JOB_SUCCEEDED",
            "jobType": job_type,
            "attempt": attempt,
            "durationSeconds": round(end - ts, 3),
        })
        return {
            "ok": True,
            "jobId": job_id,
            "jobType": job_type,
            "status": "succeeded",
            "attempt": attempt,
            "durationSeconds": end - ts,
            "detail": result,
            "promotion": False,
        }


def scheduler_status(db_path: Path, now: float | None = None) -> dict:
    """Summarize scheduler health for Task74 telemetry without leaking sensitive refs."""
    path = Path(db_path)
    ts = time.time() if now is None else now
    if not path.exists():
        return {"present": False, "interruptedJobs": 0, "jobs": {}, "due": {jt: (jt != "pre_risk_backup") for jt in JOB_TYPES}}
    with _db(path) as db:
        interrupted = db.execute(
            "SELECT count(*) FROM jobs WHERE status='interrupted_recoverable'"
        ).fetchone()[0]
        jobs = {}
        for jt in JOB_TYPES:
            row = db.execute(
                """SELECT status, attempt, started_at, finished_at, next_retry_at, error_kind
                   FROM jobs WHERE job_type=? ORDER BY started_at DESC LIMIT 1""",
                (jt,),
            ).fetchone()
            jobs[jt] = None if not row else {
                "status": row[0],
                "attempt": row[1],
                "startedAt": row[2],
                "finishedAt": row[3],
                "nextRetryAt": row[4],
                "errorKind": row[5],
            }
    return {
        "present": True,
        "interruptedJobs": interrupted,
        "jobs": jobs,
        "due": {jt: is_due(path, jt, now=ts) for jt in JOB_TYPES},
    }


def load_schedule_contract(path: Path) -> dict:
    """Load declarative schedule contract from `ops/task75/aeris-task75-schedule.json`."""
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    require(data.get("format") == "task75.schedule.v1", "invalid schedule contract")
    require(data.get("autoCleanupEnabled") is False, "auto cleanup must remain disabled in contract")
    return data
