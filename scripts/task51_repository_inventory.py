"""Repeatable logical Git tree inventory; no file contents or checkout needed."""
import argparse
from collections import Counter
import json
from pathlib import PurePosixPath
import subprocess


def git(*args):
    return subprocess.check_output(["git", *args])


def category(path):
    first = path.split("/", 1)[0]
    suffix = PurePosixPath(path).suffix.lower()
    if first == "docs":
        if suffix in {".png", ".jpg", ".jpeg", ".gif", ".webp", ".mp4", ".webm", ".zip", ".log", ".trace"}:
            return "HISTORICAL_EVIDENCE"
        if suffix not in {".md", ".rst", ".txt"}:
            return "UNKNOWN_PROTECTED"
        return "ACTIVE_DOCUMENTATION"
    if first in {"qa", "local-backend"}:
        return "ACTIVE_TEST"
    if first == "android":
        return "ACTIVE_ANDROID"
    if first in {"scripts", ".github"}:
        return "ACTIVE_BUILD"
    if first in {"js", "functions", "cloudflare", "assets", "vendor"} or suffix in {".js", ".html", ".css", ".ico", ".png", ".webmanifest"}:
        return "ACTIVE_RUNTIME"
    if suffix in {".json", ".jsonc", ".toml", ".yml"} or path in {"_headers", ".gitignore", ".gitattributes"}:
        return "ACTIVE_CONFIG"
    if suffix == ".md":
        return "ACTIVE_DOCUMENTATION"
    return "UNKNOWN_PROTECTED"


def inventory(revision):
    commit = git("rev-parse", "--verify", "--end-of-options", revision + "^{commit}").decode().strip()
    rows = []
    nonblob = 0
    for raw in git("ls-tree", "-rlz", commit).split(b"\0"):
        if not raw:
            continue
        entry, name = raw.split(b"\t", 1)
        mode, kind, oid, size = entry.decode("ascii").split()
        if kind != "blob":
            nonblob += 1
            continue
        path = name.decode("utf-8")
        rows.append({"path": path, "bytes": int(size), "blob": oid, "mode": mode, "category": category(path)})
    counts = Counter(row["category"] for row in rows)
    sizes = Counter()
    for row in rows:
        sizes[row["category"]] += row["bytes"]
    return {
        "revision": commit, "method": "git ls-tree -rlz: logical blob bytes per tracked path; excludes the Git object store, untracked caches and staged build output",
        "files": len(rows), "non_blob_entries": nonblob, "bytes": sum(sizes.values()),
        "categories": {kind: {"files": counts[kind], "bytes": sizes[kind]} for kind in sorted(counts)},
        "largest_50": sorted(rows, key=lambda row: (-row["bytes"], row["path"]))[:50],
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("revision", nargs="?", default="HEAD")
    args = parser.parse_args()
    print(json.dumps(inventory(args.revision), indent=2, ensure_ascii=True))
