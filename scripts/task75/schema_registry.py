"""Dynamic migration ordering and schema digest registry for Aeris and DS.

Never hardcodes legacy migration counts. Reads actual ordered SQL migration
files from a trusted local checkout or pinned Git revision and builds
canonical SHA-256 manifests for rollback-only rehearsals and validation.
"""

from __future__ import annotations

import re
import sqlite3
import subprocess
from pathlib import Path

from vault import digest, encode, require

MIGRATION_NAME_RE = re.compile(r"^(\d{4})_[A-Za-z0-9_.-]+\.sql$")
EXCLUDED_TABLES = frozenset({"_cf_KV", "sqlite_sequence", "sqlite_stat1", "sqlite_stat4"})


def list_migration_files(migrations_dir: Path) -> list[Path]:
    """Return all numbered *.sql migration files in strict numeric order."""
    directory = Path(migrations_dir)
    require(directory.is_dir(), "migrations directory missing")
    entries: list[tuple[int, str, Path]] = []
    for path in directory.iterdir():
        if not path.is_file():
            continue
        match = MIGRATION_NAME_RE.match(path.name)
        if not match:
            continue
        entries.append((int(match.group(1)), path.name, path))
    require(entries, "no migrations found")
    entries.sort(key=lambda item: (item[0], item[1]))
    seen_nums: set[int] = set()
    for num, _, _ in entries:
        require(num not in seen_nums, f"duplicate migration number: {num:04d}")
        seen_nums.add(num)
    return [item[2] for item in entries]


def list_git_migrations(repo_dir: Path, rev: str, subdir: str) -> list[str]:
    """List numbered migration paths in a trusted Git revision without checking it out."""
    require(re.fullmatch(r"[0-9a-fA-F]{7,40}|[A-Za-z0-9._/-]+", rev), "invalid revision")
    output = subprocess.check_output(
        ["git", "-C", str(repo_dir), "ls-tree", "--name-only", rev, subdir.rstrip("/") + "/"],
        stderr=subprocess.DEVNULL,
    ).decode("utf-8")
    items: list[tuple[int, str]] = []
    for line in output.splitlines():
        name = Path(line.strip()).name
        match = MIGRATION_NAME_RE.match(name)
        if match:
            items.append((int(match.group(1)), line.strip()))
    require(items, "no migrations in revision")
    items.sort(key=lambda item: (item[0], item[1]))
    seen_nums: set[int] = set()
    for num, _ in items:
        require(num not in seen_nums, f"duplicate migration number: {num:04d}")
        seen_nums.add(num)
    return [path for _, path in items]


def read_git_blob(repo_dir: Path, rev: str, rel_path: str) -> bytes:
    """Read raw bytes of a pinned Git object."""
    return subprocess.check_output(
        ["git", "-C", str(repo_dir), "show", f"{rev}:{rel_path}"],
        stderr=subprocess.DEVNULL,
    )


def migration_manifest(migrations_dir: Path, *, max_number: int | None = None) -> dict:
    """Build an ordered SHA-256 manifest of SQL migrations."""
    files = list_migration_files(migrations_dir)
    if max_number is not None:
        files = [f for f in files if int(f.name[:4]) <= max_number]
    require(files, "empty migration selection")
    items = []
    for f in files:
        raw = f.read_bytes()
        items.append({
            "number": int(f.name[:4]),
            "name": f.name,
            "sha256": digest(raw),
            "bytes": len(raw),
        })
    return {
        "count": len(items),
        "first": items[0]["name"],
        "last": items[-1]["name"],
        "lastNumber": items[-1]["number"],
        "manifestDigest": digest(encode(items)),
        "items": items,
    }


def migration_manifest_from_git(repo_dir: Path, rev: str, subdir: str, *, max_number: int | None = None) -> dict:
    """Build an ordered SHA-256 manifest from a pinned Git revision."""
    paths = list_git_migrations(repo_dir, rev, subdir)
    if max_number is not None:
        paths = [p for p in paths if int(Path(p).name[:4]) <= max_number]
    require(paths, "empty migration selection")
    items = []
    for p in paths:
        name = Path(p).name
        raw = read_git_blob(repo_dir, rev, p)
        items.append({
            "number": int(name[:4]),
            "name": name,
            "sha256": digest(raw),
            "bytes": len(raw),
        })
    return {
        "count": len(items),
        "first": items[0]["name"],
        "last": items[-1]["name"],
        "lastNumber": items[-1]["number"],
        "manifestDigest": digest(encode(items)),
        "items": items,
    }


def pending_migrations(current_last_number: int, candidate_dir: Path) -> list[Path]:
    """Return ordered migrations strictly newer than current_last_number."""
    require(isinstance(current_last_number, int) and current_last_number >= 0, "migration number")
    return [f for f in list_migration_files(candidate_dir) if int(f.name[:4]) > current_last_number]


def extract_ddl_from_connection(db: sqlite3.Connection) -> list[dict]:
    """Match vault.schema() canonical DDL extraction on an in-memory SQLite connection."""
    shadow = {
        row[0]
        for row in db.execute("select name from pragma_table_list where type='shadow'")
    }
    skip = shadow | EXCLUDED_TABLES
    rows = db.execute(
        "select type,name,sql from sqlite_schema where sql is not null order by rowid"
    ).fetchall()
    return [
        {"type": r[0], "name": r[1], "sql": r[2]}
        for r in rows
        if r[1] not in skip
    ]


def ddl_digest(ddl: list[dict]) -> str:
    """Compute canonical SHA-256 digest of a DDL list."""
    return digest(encode(ddl))


def build_schema_digest_from_migrations(migrations_dir: Path, *, max_number: int | None = None) -> dict:
    """Apply ordered migrations to a fresh in-memory SQLite DB and return its DDL digest."""
    files = list_migration_files(migrations_dir)
    if max_number is not None:
        files = [f for f in files if int(f.name[:4]) <= max_number]
    require(files, "empty migration selection")
    db = sqlite3.connect(":memory:")
    try:
        db.executescript(
            "pragma temp_store=memory;pragma journal_mode=memory;pragma foreign_keys=on;"
        )
        applied = []
        for f in files:
            sql_text = f.read_bytes().decode("utf-8-sig")
            db.executescript(sql_text)
            applied.append({"name": f.name, "number": int(f.name[:4]), "sha256": digest(f.read_bytes())})
        ddl = extract_ddl_from_connection(db)
        return {
            "count": len(applied),
            "last": applied[-1]["name"],
            "lastNumber": applied[-1]["number"],
            "ddlDigest": ddl_digest(ddl),
            "manifestDigest": digest(encode(applied)),
        }
    finally:
        db.close()


def detect_applied_number_from_ddl(ddl: list[dict], migrations_dir: Path) -> int | None:
    """Find the highest migration prefix whose resulting table/index names are compatible."""
    target = ddl_digest(ddl)
    files = list_migration_files(migrations_dir)
    db = sqlite3.connect(":memory:")
    try:
        db.executescript(
            "pragma temp_store=memory;pragma journal_mode=memory;pragma foreign_keys=on;"
        )
        for f in files:
            db.executescript(f.read_bytes().decode("utf-8-sig"))
            if ddl_digest(extract_ddl_from_connection(db)) == target:
                return int(f.name[:4])
        return None
    finally:
        db.close()


def build_pair_manifest(aeris_dir: Path, ds_dir: Path) -> dict:
    """Build combined Aeris + DS migration manifest without hardcoding counts."""
    aeris_m = migration_manifest(Path(aeris_dir) / "cloudflare" / "migrations")
    ds_m = migration_manifest(Path(ds_dir) / "migrations")
    return {
        "format": "task75.schema_pair.v1",
        "aeris": aeris_m,
        "ds": ds_m,
        "pairDigest": digest(encode([aeris_m["manifestDigest"], ds_m["manifestDigest"]])),
    }


def verify_migrations_against_manifest(migrations_dir: Path, expected: dict) -> bool:
    """Verify local SQL migration bytes match a pinned manifest."""
    actual = migration_manifest(migrations_dir)
    return (
        actual["count"] == expected["count"]
        and actual["manifestDigest"] == expected["manifestDigest"]
    )
