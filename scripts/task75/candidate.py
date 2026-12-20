"""Offline, rollback-only migration rehearsal against pinned candidate Git blobs."""

import subprocess
import sys
from pathlib import Path

from bundle import load, local
from vault import key, require
from verify import check, validate

AERIS = "ed096addd8754cabcc56766fd8856f860acca50c"
DS = "5b2598292b88941ecbd53111a5af455bd8a32ade"


def sql(root, site, rev, file):
    return subprocess.check_output(
        ["git", "-C", str(root / site), "show", rev + ":" + file],
        stderr=subprocess.DEVNULL,
    ).decode("utf-8-sig")


def rehearsal(tag, root):
    snap = load(tag, local, [key("v1"), key("v2")])["capture"]
    a, d = validate(snap)
    try:
        for db in (a, d):
            require(db.execute("pragma database_list").fetchall()[0][2] == "", "memory")
            db.commit()
            db.execute("pragma query_only=off")
            db.execute("pragma foreign_keys=on")

        def ledger():
            return [
                d.execute("select rowid,* from " + t + " order by rowid").fetchall()
                for t in [
                    "ds_wallet_orders",
                    "ds_wallet_postings",
                    "ds_wallet_holds",
                    "ds_wallet_funding_receipts",
                    "ds_wallet_order_reviews",
                ]
            ] + [
                d.execute(
                    "select owner_id,balance_micros,reserved_micros,available_micros,paid_micros,gift_micros,paid_reserved_micros,gift_reserved_micros,frozen_micros from ds_wallet_split_balances order by owner_id"
                ).fetchall()
            ]

        before = ledger()
        d.executescript(
            "BEGIN;\n" + sql(root, "ds", DS, "migrations/0093_ds_shared_wallet.sql")
        )
        a.executescript(
            "BEGIN;\n"
            + sql(
                root, "aeris", AERIS, "cloudflare/migrations/0068_task67_membership.sql"
            )
            + "\n"
            + sql(
                root,
                "aeris",
                AERIS,
                "cloudflare/migrations/0069_task69_resource_billing.sql",
            )
        )
        require(a.in_transaction and d.in_transaction, "transaction")
        for db in (a, d):
            require(
                db.execute("pragma integrity_check").fetchall() == [("ok",)]
                and not db.execute("pragma foreign_key_check").fetchone(),
                "integrity",
            )
        checks = sql(root, "ds", DS, "docs/task68/reconcile.sql").split(";")[:5]
        require(
            len(checks) == 5 and all(d.execute(q).fetchall() == [(0,)] for q in checks),
            "reconcile",
        )
        check(a, d)
        require(before == ledger(), "immutable")
        print(
            "isolated integrity, five checks, identity, orders, postings, holds and receipts passed"
        )
    finally:
        for db in (a, d):
            db.rollback()
            db.close()


if __name__ == "__main__":
    try:
        rehearsal(sys.argv[1], Path(sys.argv[2]))
    except Exception as e:  # noqa: BLE001 - no row contents in diagnostics
        print("BLOCKED", type(e).__name__, getattr(e, "sqlite_errorname", None))
        sys.exit(1)
