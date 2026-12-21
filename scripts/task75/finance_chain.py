"""Offline Task75 financial checkpoints. No scheduler, uploads or production writes."""

from bundle import encrypted, finance_payload, load
from vault import digest, encode, require
from verify import validate
from policy import retention_terms


def _capture(snap):
    start, end = snap["start"], snap["end"]
    require(0 < start <= end and len(snap["images"]) == 2, "capture")
    databases = validate(snap)
    for db in databases:
        db.close()
    payload = finance_payload(snap, True, 3)
    return payload, {
        "format": "task75.finance.v1",
        "financeDays": retention_terms(snap)["financeDays"],
        "start": start,
        "end": end,
        "bookmarks": snap["after"],
        "schema": [digest(encode(site["ddl"])) for site in snap["images"]],
        "result": digest(encode(payload)),
    }


def start_chain(root_id, read, keys):
    """Return an encrypted index. Retain it and the referenced finance pack."""
    root = load(root_id, read, keys)
    require(root["format"] == 2 and root.get("finance_version") == 3
            and root.get("extended") is True, "new full snapshot required")
    payload, header = _capture(root["capture"])
    require(load(root["finance"], read, keys) == payload, "base mismatch")
    return encrypted(dict(header, base=root["finance"], sequence=0), keys)


def _consecutive(prior, current):
    require(prior["schema"] == current["schema"], "schema changed")
    require(prior["end"] <= current["start"] <= current["end"]
            and current["start"] // 3600 == prior["start"] // 3600 + 1, "hour gap")
    require(current["sequence"] == prior["sequence"] + 1 <= 24, "sequence")


def _replay(index_id, segment_ids, expected_tip, read, keys):
    require(len(segment_ids) <= 24, "sequence")
    require((segment_ids[-1] if segment_ids else index_id) == expected_tip, "missing tail")
    index = load(index_id, read, keys)
    require(index["format"] == "task75.finance.v1" and index["sequence"] == 0,
            "finance index")
    payload = load(index["base"], read, keys)
    require(index["start"] == payload["start"]
            and digest(encode(payload)) == index["result"], "base mismatch")
    prior_id, prior = index_id, index
    for segment_id in segment_ids:
        segment = load(segment_id, read, keys)
        require(segment["format"] == index["format"] and segment["index"] == index_id
                and segment["previous"] == prior_id, "broken chain")
        _consecutive(prior, segment)
        for site, changes in zip(payload["tables"], segment["changes"], strict=True):
            require(changes.keys() <= site.keys(), "unexpected table")
            site.update(changes)
        payload["start"] = segment["start"]
        require(digest(encode(payload)) == segment["result"], "replay mismatch")
        prior_id, prior = segment_id, segment
    return payload, prior, index["base"]


def next_segment(index_id, segment_ids, expected_tip, snap, read, keys):
    """Include only replaced financial tables and a receipt even for empty hours."""
    previous, prior, _ = _replay(index_id, segment_ids, expected_tip, read, keys)
    payload, header = _capture(snap)
    header.update(index=index_id, previous=expected_tip, sequence=prior["sequence"] + 1)
    _consecutive(prior, header)
    changes = []
    for i, (old, new) in enumerate(zip(previous["tables"], payload["tables"], strict=True)):
        require(old.keys() == new.keys(), "table inventory")
        delta = {k: v for k, v in new.items() if old[k] != v}
        if delta:
            require(prior["bookmarks"][i] != header["bookmarks"][i], "unchanged bookmark")
        if "ds_wallet_postings" in delta:
            postings = old["ds_wallet_postings"]["rows"]
            require(delta["ds_wallet_postings"]["rows"][:len(postings)] == postings,
                    "posting history changed")
        changes.append(delta)
    return encrypted(dict(header, changes=changes), keys)


def verify_chain(index_id, segment_ids, expected_tip, read, keys):
    """Require an independently retained tip so an omitted tail cannot pass."""
    payload, header, _ = _replay(index_id, segment_ids, expected_tip, read, keys)
    return {"capture": payload["start"], "segments": header["sequence"], "promotion": False}


def protected_objects(index_id, segment_ids, expected_tip, read, keys):
    """Supply the full set of dependencies for a live financial retention hold."""
    _, _, base = _replay(index_id, segment_ids, expected_tip, read, keys)
    return {base, index_id, *segment_ids}
