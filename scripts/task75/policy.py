"""Reject stale recovery attempts. This tool never opens traffic or dispatches payments."""

from bundle import finance, references
from vault import require


def compare(old, current, restored, now):
    require(
        old["end"] <= current["start"] <= current["end"] <= now
        and now - current["end"] < 300,
        "freshness",
    )
    require(
        current["before"] == current["after"]
        and len(current["before"]) == 2
        and all(current["before"]),
        "unstable",
    )
    a, d = restored
    subjects = {r[0] for r in a.execute("select id from task12_users where deleted=0")}

    def rows(i, name):
        table = current["images"][i]["data"].get(name)
        if table is None:
            return []
        return [dict(zip(table["columns"], r, strict=True)) for r in table["rows"]]

    live = {r["id"] for r in rows(0, "task12_users") if not r["deleted"]}
    require(subjects <= live, "deleted")
    require(
        not subjects.intersection(r["subject"] for r in rows(0, "task73_tombstones")),
        "tombstone",
    )
    require(
        not any(
            r["subject"] in subjects
            for r in rows(1, "ds_lifecycle_pins")
            if r["sealed_at"] is None
        ),
        "pin",
    )
    require(references(a, d, now) == references(a, d, old["start"]), "expired")
    for past, present in zip(old["images"], current["images"], strict=True):
        require(past["ddl"] == present["ddl"], "schema change")
        for t, v in past["data"].items():
            if any(
                k in t
                for k in (
                    "grant",
                    "session",
                    "token",
                    "payment",
                    "order",
                    "task67_",
                    "task72_",
                    "eviction",
                    "erasure",
                    "share",
                    "library",
                    "original",
                    "knowledge_documents",
                    "media",
                    "identities",
                )
            ):
                require(present["data"][t] == v, "lifecycle drift")
    require(finance(old) == finance(current), "journal drift")
    return {
        "promotion": False,
        "reissue_authorizations": True,
        "payment_dispatch": False,
    }


def retention(history, now, holds, *, finance_dependencies=frozenset()):
    # Return a plan only. Unknown state, an incident hold or missing successor preserves the copy.
    require(isinstance(holds, set), "holds")
    require(isinstance(finance_dependencies, (set, frozenset)), "finance dependencies")
    if not history:
        return []
    ordered = sorted(history, key=lambda x: x["at"])
    require(
        len({r["root"] for r in ordered}) == len(ordered)
        and all(0 < r["at"] <= now for r in ordered),
        "history",
    )
    latest = max(
        (r["at"] for r in ordered if r["verified"] == {"R2", "Drive"}), default=0
    )
    expired = [
        r
        for r in ordered
        if r["at"] < latest
        and r["at"] <= now - 30 * 86400
        and not holds.intersection([r["root"], *r["parts"]])
    ]
    # Each authenticated root names its separate money pack. Never infer
    # the class from object order or silently downgrade an older inventory.
    require(all(r.get("finance") and r["finance"] in r["parts"] for r in ordered),
            "finance inventory")
    keep = {r["finance"] for r in ordered if r["at"] > now - 180 * 86400}
    keep.update(finance_dependencies)
    for r in ordered:
        if r not in expired:
            keep.update([r["root"], *r["parts"]])
    return sorted({p for r in expired for p in [r["root"], *r["parts"]]} - keep)
