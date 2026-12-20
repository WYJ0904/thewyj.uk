"""Windows operator CLI. Emits only aggregate status, never upstream error bodies."""

import argparse
import json
import os
import re
import sys
import time

import source as s
from bundle import create, drill, load, local, parts
from policy import compare, retention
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
        versions = {}
        for line in (vault / "audit.jsonl").read_text().splitlines():
            event = json.loads(line)
            if event["result"] not in ("READY", "VERIFIED"):
                continue
            n = event["root"]
            if n not in versions:
                root = load(n, local, keys)
                versions[n] = {
                    "root": n,
                    "parts": parts(root),
                    "finance": root["finance"],
                    "verified": set(),
                    "at": root["capture"]["start"],
                }
            if event["result"] == "VERIFIED":
                versions[n]["verified"].add(event["destination"])
        record(
            {
                "result": "PLAN",
                "eligible": retention(list(versions.values()), time.time(), set(holds)),
            }
        )
        return True
    if args.mode == "daily":
        require(not tag and not args.store, "options")
        prev = vault / ("latest-" + os.environ.get("T75_KEY_GENERATION", "1"))
        for attempt in range(3):
            try:
                snap = paired()
            except RuntimeError as e:
                if str(e) != "drift" or attempt == 2:
                    raise
                time.sleep(3**attempt)
            else:
                break
        tag = create(snap, keys, prev.read_text() if prev.exists() else None)
        drill(tag, local, keys)
        record({"result": "READY", "root": tag})
        tmp = vault / (tag + ".latest")
        tmp.write_text(tag)
        tmp.replace(prev)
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
    return replicate(
        tag, keys, {args.store: stores[args.store]} if args.store else stores, record
    )


if __name__ == "__main__":
    try:
        ok = main()
    except Exception as error:  # noqa: BLE001 - do not expose database or upstream errors
        ok = False
        record({"result": "FAILED", "stage": "operation", "kind": type(error).__name__})
    sys.exit(0 if ok else 1)
