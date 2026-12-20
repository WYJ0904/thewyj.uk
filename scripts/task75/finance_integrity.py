"""Financial delta sequence auditing, unknown-state preservation, and anti-resurrection checks.

Reuses existing finance_chain / finance_store / finance_journal primitives without
mutating product databases or discarding unknown funds.
"""

from __future__ import annotations

from bundle import load
from vault import digest, encode, require


def audit_delta_sequence(index_id: str, segment_ids: list[str], expected_tip: str, read, keys: list[bytes]) -> dict:
    """Validate ordering, gaps, duplicates, broken links, and append-only posting integrity."""
    issues: list[str] = []
    if len(segment_ids) != len(set(segment_ids)):
        issues.append("DUPLICATE_SEGMENT_ID")
    if len(segment_ids) > 24:
        issues.append("SEQUENCE_EXCEEDS_24H")
    actual_tip = segment_ids[-1] if segment_ids else index_id
    if actual_tip != expected_tip:
        issues.append("MISSING_TAIL")

    try:
        index = load(index_id, read, keys)
    except Exception:
        return {"ok": False, "issues": [*issues, "INDEX_UNREADABLE"], "segments": 0, "gaps": []}

    if index.get("format") != "task75.finance.v1" or index.get("sequence") != 0:
        issues.append("INVALID_INDEX_HEADER")
        return {"ok": False, "issues": issues, "segments": 0, "gaps": []}

    try:
        payload = load(index["base"], read, keys)
    except Exception:
        return {"ok": False, "issues": [*issues, "BASE_MISSING_OR_CORRUPTED"], "segments": 0, "gaps": []}

    if index.get("start") != payload.get("start") or digest(encode(payload)) != index.get("result"):
        issues.append("BASE_DIGEST_MISMATCH")

    prior_id = index_id
    prior = index
    gaps: list[dict] = []
    event_ids_seen: set[str] = set()
    duplicate_events: list[str] = []

    for pos, seg_id in enumerate(segment_ids, start=1):
        try:
            seg = load(seg_id, read, keys)
        except Exception:
            issues.append(f"SEGMENT_UNREADABLE:{pos}")
            break
        if seg.get("previous") != prior_id:
            issues.append(f"BROKEN_PREVIOUS_LINK:{pos}")
        if seg.get("index") != index_id:
            issues.append(f"WRONG_INDEX:{pos}")
        if seg.get("sequence") != prior.get("sequence", -1) + 1:
            issues.append(f"SEQUENCE_MISMATCH:{pos}")
        if seg.get("schema") != prior.get("schema"):
            issues.append(f"SCHEMA_CHANGED:{pos}")

        prev_hour = prior["start"] // 3600
        curr_hour = seg["start"] // 3600
        if curr_hour != prev_hour + 1:
            gaps.append({"afterSequence": prior["sequence"], "fromHour": prev_hour, "toHour": curr_hour})
            issues.append(f"HOUR_GAP:{pos}")

        for site_idx, (site, changes) in enumerate(zip(payload["tables"], seg.get("changes", []), strict=False)):
            if not set(changes.keys()) <= set(site.keys()):
                issues.append(f"UNEXPECTED_TABLE:{pos}:{site_idx}")
                continue
            if "ds_wallet_postings" in changes and "ds_wallet_postings" in site:
                old_rows = site["ds_wallet_postings"]["rows"]
                new_rows = changes["ds_wallet_postings"]["rows"]
                if new_rows[: len(old_rows)] != old_rows:
                    issues.append(f"POSTING_HISTORY_MUTATED:{pos}")
                # Track duplicate posting IDs (first column is id if present).
                cols = changes["ds_wallet_postings"].get("columns", [])
                if "id" in cols:
                    id_col = cols.index("id")
                    for row in new_rows[len(old_rows):]:
                        eid = str(row[id_col])
                        if eid in event_ids_seen:
                            duplicate_events.append(eid)
                        event_ids_seen.add(eid)
            site.update(changes)

        payload["start"] = seg["start"]
        if digest(encode(payload)) != seg.get("result"):
            issues.append(f"REPLAY_DIGEST_MISMATCH:{pos}")
        prior_id = seg_id
        prior = seg

    if duplicate_events:
        issues.append("DUPLICATE_FINANCIAL_EVENT")

    return {
        "ok": not issues,
        "issues": issues,
        "segments": len(segment_ids),
        "gaps": gaps,
        "duplicateEventCount": len(duplicate_events),
        "lastCapture": payload.get("start"),
        "promotion": False,
    }


def extract_unknown_holds(ds_tables: dict) -> list[dict]:
    """Identify holds in `unknown` state so recovery never drops or zeros them."""
    table = ds_tables.get("ds_wallet_holds")
    if not table:
        return []
    cols = table["columns"]
    if "state" not in cols:
        return []
    state_idx = cols.index("state")
    id_idx = cols.index("id") if "id" in cols else None
    amt_idx = cols.index("maximum_micros") if "maximum_micros" in cols else None
    unknown = []
    for row in table["rows"]:
        if row[state_idx] == "unknown":
            unknown.append({
                "id": row[id_idx] if id_idx is not None else None,
                "maximumMicros": row[amt_idx] if amt_idx is not None else None,
            })
    return unknown


def check_anti_resurrection(
    restored_aeris_conn,
    restored_ds_conn,
    *,
    external_tombstones: set[str] | frozenset[str] = frozenset(),
    external_revoked_shares: set[str] | frozenset[str] = frozenset(),
    now_ms: int | None = None,
) -> dict:
    """Reject restored state that would resurrect deleted accounts, revoked shares, or expired gifts."""
    violations: list[str] = []

    live_users = {
        row[0] for row in restored_aeris_conn.execute("select id from task12_users where deleted=0")
    }
    resurrected_accounts = sorted(live_users & set(external_tombstones))
    if resurrected_accounts:
        violations.append("RESURRECTED_TOMBSTONED_ACCOUNT")

    def table_exists(conn, name: str) -> bool:
        return bool(conn.execute("select 1 from sqlite_schema where name=?", (name,)).fetchone())

    if table_exists(restored_aeris_conn, "task73_tombstones"):
        local_tombs = {row[0] for row in restored_aeris_conn.execute("select subject from task73_tombstones")}
        if live_users & local_tombs:
            violations.append("ACTIVE_USER_HAS_LOCAL_TOMBSTONE")

    resurrected_shares: list[str] = []
    if external_revoked_shares and table_exists(restored_aeris_conn, "task22_shares"):
        active_shares = {
            row[0]
            for row in restored_aeris_conn.execute(
                "select id from task22_shares where state='active' and coalesce(deleted_at,'')=''"
            )
        }
        resurrected_shares = sorted(active_shares & set(external_revoked_shares))
        if resurrected_shares:
            violations.append("RESURRECTED_REVOKED_SHARE")

    expired_gift_violations = 0
    if now_ms is not None and table_exists(restored_ds_conn, "ds_wallet_lot_funds"):
        # Verify expired gift lots cannot leak into available balances.
        for remaining, locked, expires_at in restored_ds_conn.execute(
            "select remaining, locked, expires_at from ds_wallet_lot_funds"
        ):
            if expires_at is not None and expires_at <= now_ms and locked > remaining:
                expired_gift_violations += 1
        if expired_gift_violations:
            violations.append("EXPIRED_GIFT_LOCK_CORRUPTION")

    unknown_holds_count = 0
    if table_exists(restored_ds_conn, "ds_wallet_effective_holds"):
        unknown_holds_count = restored_ds_conn.execute(
            "select count(*) from ds_wallet_effective_holds where state='unknown'"
        ).fetchone()[0]

    return {
        "ok": not violations,
        "violations": violations,
        "resurrectedAccountCount": len(resurrected_accounts),
        "resurrectedShareCount": len(resurrected_shares),
        "expiredGiftViolations": expired_gift_violations,
        "unknownHoldsPreserved": unknown_holds_count,
        "promotion": False,
    }


def check_finance_payload_completeness(payload: dict) -> dict:
    """Confirm critical financial tables are present in a v3 financial payload."""
    require(isinstance(payload, dict) and len(payload.get("tables", [])) == 2, "invalid finance payload")
    aeris_tables = set(payload["tables"][0].keys())
    ds_tables = set(payload["tables"][1].keys())
    required_aeris = {"task32_membership_refunds"}
    required_ds = {
        "ds_wallet_orders",
        "ds_wallet_postings",
        "ds_wallet_holds",
        "ds_wallet_funding_receipts",
        "ds_wallet_owners",
        "aeris_identities",
    }
    missing_aeris = sorted(required_aeris - aeris_tables)
    missing_ds = sorted(required_ds - ds_tables)
    return {
        "ok": not missing_aeris and not missing_ds,
        "missingAeris": missing_aeris,
        "missingDs": missing_ds,
        "aerisTableCount": len(aeris_tables),
        "dsTableCount": len(ds_tables),
    }
