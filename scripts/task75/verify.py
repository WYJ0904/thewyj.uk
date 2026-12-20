import os
import sqlite3
import sys
from pathlib import Path

from vault import digest, encode, key, opened, quote, require


def restore(im):
    db = sqlite3.connect(":memory:")
    try:
        return populate(db, im)
    except Exception:
        db.close()
        raise


def populate(db, im):
    db.executescript(
        "pragma temp_store=memory;pragma journal_mode=memory;pragma foreign_keys=off;pragma trusted_schema=off"
    )
    for r in im["ddl"]:
        if r["type"] == "table":
            require(
                r["sql"].upper().startswith(("CREATE TABLE", "CREATE VIRTUAL TABLE")),
                "schema",
            )
            db.execute(r["sql"])
    for t, v in im["data"].items():
        q = quote(t)
        if t == "sqlite_sequence":
            db.execute("delete from sqlite_sequence")
        cols = ["rowid" if c == "__rid__" else c for c in v["columns"]]
        writable = {
            r[1] for r in db.execute("pragma table_xinfo(" + q + ")") if r[6] == 0
        } | {"rowid"}
        ids = [i for i, c in enumerate(cols) if c in writable]
        sql = (
            "insert into "
            + q
            + "("
            + ",".join(quote(cols[i]) for i in ids)
            + ") values("
            + ",".join("?" for i in ids)
            + ")"
        )

        def values(row, ids=ids):
            return [bytes(row[i]) if isinstance(row[i], list) else row[i] for i in ids]

        db.executemany(sql, map(values, v["rows"]))
    for kind in ["view", "index", "trigger"]:
        for r in im["ddl"]:
            if r["type"] == kind:
                db.execute(r["sql"])
    db.commit()
    for r in im["ddl"]:
        require(
            db.execute(
                "select sql from sqlite_schema where type=? and name=?",
                (r["type"], r["name"]),
            ).fetchone()
            == (r["sql"],),
            "ddl",
        )
        if r["sql"].upper().startswith("CREATE VIRTUAL TABLE"):
            q = quote(r["name"])
            db.execute(f"insert into {q}({q},rank) values('integrity-check',1)")
    for t, v in im["data"].items():
        rows = db.execute(
            "select "
            + ("" if t == "sqlite_sequence" else "rowid,")
            + "* from "
            + quote(t)
            + " order by rowid"
        )
        actual = [[list(x) if isinstance(x, bytes) else x for x in row] for row in rows]
        require(actual == v["rows"], "data")
    require(db.execute("pragma integrity_check").fetchall() == [("ok",)], "integrity")
    require(not db.execute("pragma foreign_key_check").fetchone(), "fk")
    db.execute("pragma query_only=on")
    return db


def check(a, d):
    sys.path.insert(
        0,
        os.environ.get(
            "T75_DS",
            str(Path(__file__).resolve().parents[3] / "ds.theewyj/scripts/task75"),
        ),
    )
    from ledger import reconcile

    return reconcile(a, d)


def validate(obj):
    require(
        len(obj["before"]) == 2
        and all(obj["before"])
        and obj["before"] == obj["after"],
        "drift",
    )
    # Pin the reviewed schema pair before executing any archived DDL.
    require(
        [digest(encode(im["ddl"])) for im in obj["images"]] in APPROVED,
        "unreviewed schema",
    )
    a, d = map(restore, obj["images"])
    check(a, d)
    return a, d


def verify(p):
    cipher = p.read_bytes()
    require(digest(cipher) == p.name, "digest")
    return validate(opened(cipher, key(cipher[4:6].decode())))


APPROVED = [
    # Full production readback after 0088, 0089 and 0090. DS remains at 0098.
    [
        "cfc306b9080aad2680c3f086e6aa3ae0daec740b08ff1bcb794f3e11c981b17b",
        "163a1af14bd651de84d0d47ed91a455a8496b7f0d96ce5a1f34163cc564919c3",
    ],
    # Reviewed full-table projection after 0087 / 0098.
    [
        "4dd4da22ead79d798434e07a22c9fdda8e148b668d6faeb9f15545d2f89c6940",
        "163a1af14bd651de84d0d47ed91a455a8496b7f0d96ce5a1f34163cc564919c3",
    ],
    # V7 production pair after 0086 / 0097, verified against the signed-off migration set.
    [
        "58b6fd6bb96c020bbbea4588e99803fee5f70cd20d3f3952d558ad2b23f9b331",
        "e3ed398aeab9b9baa2222412f7796872b41082318a6402379b2eab8c6ed20db7",
    ],
    [
        "60a2983fc482682df7f91595bdc5fce2af9998914d915311d46cbeeddd3b1b71",
        "1fc3fbe90eccfbbd7f8d7c368221d713f439ae5e2032c7ed089ef39ffb7c664e",
    ]
]
