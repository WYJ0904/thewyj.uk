"""Windows operator CLI. Emits only aggregate status, never upstream error bodies."""

import argparse
import json
import os
import re
import sys
import time

import source as s
from bundle import create, drill, load, local, parts
from health import STORES, read_audit
from policy import compare, retention, retention_terms
from replicate import R2, Drive, publish, recover
from vault import encode, key, paired, require, vault
from verify import validate


def record(event):
    payload = encode(dict(at=time.time(), **event)) + b"\n"
    with (vault / "audit.jsonl").open("ab") as f:
        f.write(payload)
        f.flush()
        os.fsync(f.fileno())
    print(encode(event).decode(), flush=True)
    if event["result"] == "FAILED":
        # Local private alert, picked up by Task Scheduler's nonzero exit and the operator.
        with (vault / "alerts.jsonl").open("ab") as f:
            f.write(payload)


def replicate(tag, keys, stores, report):
    failed = False
    for name, factory in stores.items():
        try:
            stats = publish(factory(), tag, keys)
        except Exception:  # noqa: BLE001 - redact transport errors and continue the other store
            failed = True
            report({"result": "FAILED", "destination": name, "root": tag})
        else:
            report(dict(result="VERIFIED", destination=name, root=tag, **stats))
    return not failed


def publish_snapshot(tag, keys, stores, report, cursor):
    if not replicate(tag, keys, stores, report):
        return False
    if set(stores) != {"R2", "Drive"}:
        return True

    # Resume may replay an older READY entry. Only compare authenticated times.
    current = load(tag, local, keys)["capture"]["start"]
    if cursor.exists():
        previous = load(cursor.read_text(), local, keys)["capture"]["start"]
        if current <= previous:
            return True
    tmp = cursor.with_suffix(".tmp")
    with tmp.open("w", encoding="ascii") as out:
        out.write(tag)
        out.flush()
        os.fsync(out.fileno())
    tmp.replace(cursor)
    report({"result": "BOTH_VERIFIED", "root": tag})
    return True


def main():
    p = argparse.ArgumentParser()
    p.add_argument(
        "mode",
        choices=["plan", "daily", "resume", "drill", "compare", "legacy", "init"],
    )
    p.add_argument(
        "tag",
        nargs="?",
        type=lambda t: (
            t if re.fullmatch("[a-f0-9]{64}", t) else p.error("invalid digest")
        ),
    )
    p.add_argument("--store", choices=["Drive", "R2"])
    args = p.parse_args()
    tag = args.tag
    require(os.name == "nt" and "LOCALAPPDATA" in os.environ, "Windows")
    vault.mkdir(exist_ok=True)
    import msvcrt

    # Windows releases the byte range on close, including process termination.
    with (vault / "operator.lock").open("a+b") as lock:
        lock.seek(0)
        msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
        return execute(args, tag)


def execute(args, tag):
    if args.mode == "drill":
        require(args.store, "destination")
    keys = [key(v, args.mode == "init") for v in ("v1", "v2")]
    require(len(set(keys)) == 2, "key separation")
    if args.mode == "init":
        return True
    if args.mode == "plan":
        holds = json.loads((vault / "holds.json").read_text())
        require(
            isinstance(holds, list)
            and all(re.fullmatch("[a-f0-9]{64}", n) for n in holds),
            "holds",
        )
        now = time.time()
        with (vault / "audit.jsonl").open(encoding="utf-8") as stream:
            copies, captures, ready, *_ = read_audit(stream, now)
        versions = []
        protected = set(holds)
        for n in set(ready) | set(captures) | {root for root, _ in copies}:
            root = load(n, local, keys)
            at = root["capture"]["start"]
            if n in captures:
                require(captures[n][0] == at, "capture mismatch")
            verified = set()
            for store in STORES:
                attempt = copies.get((n, store))
                if attempt and attempt["result"] == "VERIFIED":
                    verified.add(store)
                elif attempt:
                    protected.add(n)
            # A drill can refer to shared objects but cannot authorize retirement.
            if n not in ready and not verified:
                protected.add(n)
            versions.append({
                "root": n, "parts": parts(root), "finance": root["finance"],
                "verified": verified, "at": at,
                # Pre-v3 archives predate commercial policy snapshots.
                **(retention_terms(root["capture"]) if root.get("finance_version", 2) >= 3 else {}),
            })
        record(
            {
                "result": "PLAN",
                "eligible": retention(versions, now, protected),
            }
        )
        return True
    generation = os.environ.get("T75_KEY_GENERATION", "1")
    cursor = vault / ("verified-" + generation)
    if args.mode == "daily":
        require(not tag and not args.store, "options")
        # Legacy latest-* was written before upload. It is not a verified root.
        for attempt in range(3):
            try:
                snap = paired()
            except RuntimeError as e:
                if str(e) != "drift" or attempt == 2:
                    raise
                time.sleep(3**attempt)
            else:
                break
        tag = create(snap, keys, cursor.read_text() if cursor.exists() else None)
        drill(tag, local, keys)
        record({"result": "READY", "root": tag})
    require(tag, "tag")
    if args.mode == "legacy":
        from verify import verify

        verify(vault / tag)
        record({"result": "LEGACY_ISOLATED", "root": tag})
        return True
    if args.mode == "compare":
        root = load(tag, local, keys)
        drill(tag, local, keys)
        current = paired()
        validate(current)
        stats = compare(
            root["capture"], current, validate(root["capture"]), time.time()
        )
        record(dict(result="COMPARED", root=tag, **stats))
        return True

    def r2():
        s.login()
        return R2()

    stores = {"R2": r2, "Drive": Drive}
    if args.mode == "drill":
        stats = recover(stores[args.store](), tag, keys)
        record(dict(result="ISOLATED", root=tag, destination=args.store, **stats))
        return True
    return publish_snapshot(
        tag, keys, {args.store: stores[args.store]} if args.store else stores, record, cursor
    )


if __name__ == "__main__":
    try:
        ok = main()
    except Exception as error:  # noqa: BLE001 - do not expose database or upstream errors
        ok = False
        record({"result": "FAILED", "stage": "operation", "kind": type(error).__name__})
    sys.exit(0 if ok else 1)
