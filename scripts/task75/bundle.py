"""Content-addressed encrypted sets. Only complete, externally pinned roots can be opened."""

import base64
import concurrent.futures
import os
import secrets

import source as s
from destinations import escape, obj
from vault import digest, opened, require, seal, vault
from verify import validate

A = "wyj-cloud-production"
D = "ds-task15-chat-file-staging-production"
O = "ds-task17-import-originals-production"


def references(a, d, at, collection=None):
    refs = {}

    def add(bucket, k, size=None, sha=None):
        require(k and (bucket, k) not in refs, "duplicate")
        refs[bucket, k] = (size, sha)

    for k, n, h in a.execute(
        """select f.object_key,f.size_bytes,case when f.integrity_status='full_sha256_verified' then f.sha256_hex end
      from task22_share_files f join task22_shares s on s.id=f.share_id
      where s.state='active' and coalesce(s.deleted_at,'')='' and datetime(s.expires_at)>datetime(?,'unixepoch')""",
        (at,),
    ):
        add(A, k, n, h)
    for k, n, h in a.execute(
        "select r2_key,byte_size,sha256 from task50_media where deleted_at is null and status='active'"
    ):
        add(A, k, n, h)
    for (
        k,
    ) in a.execute("""select f.object_key from task48_knowledge_documents k left join task22_share_files f
      on f.share_id=k.share_id and f.file_id=k.file_id and f.size_bytes=k.size_bytes and f.sha256_hex=k.sha256_hex
      where k.status='indexed' and k.deleted_at is null"""):
        require((A, k) in refs, "knowledge")
    for (k,) in a.execute(
        "select r2_object_key from task14_shares where r2_object_key is not null"
    ):
        require(not k, "legacy requires lifecycle review")
    for fid, n in d.execute(
        "select id,bytes from ds_library_files where state='ready'"
    ):
        chunks = d.execute(
            "select part,object_key,hash from ds_library_chunks where file_id=? and stored=1 order by part",
            (fid,),
        ).fetchall()
        require(
            chunks
            and all(
                i == part and k.endswith("/" + h)
                for i, (part, k, h) in enumerate(chunks)
            ),
            "chunks",
        )
        for _, k, _ in chunks:
            add(D, k)
        for k, size in d.execute(
            "select object_key,bytes from ds_library_renditions where file_id=?", (fid,)
        ):
            add(D, k, size)
    for (k,) in d.execute(
        "select object_key from ds_history_originals where state in ('staged','ready')"
    ):
        add(O, k)
    if collection is not None:
        require(
            len(collection) == len(set(collection)) and len(collection) < 1000,
            "listing",
        )
        for k, h in d.execute(
            "select payment_evidence_key,payment_evidence_sha256 from ds_recharge_order_flow where payment_evidence_key is not null"
        ):
            require(
                k in collection and k.startswith("recharge/collection/evidence/"),
                "payment evidence",
            )
            add(D, k, None, h)
        for h, provider, tx in d.execute(
            "select r.verification_digest,o.provider,r.transaction_digest from ds_wallet_order_reviews r join ds_wallet_orders o on r.order_id=o.id where r.decision='confirmed'"
        ):
            manual = "recharge/collection/manual-receiving/" + h + ".json"
            imported = "recharge/collection/receiving/" + provider + "/" + tx + ".json"
            require(manual in collection or imported in collection, "receipt")
            if manual in collection:
                add(D, manual, None, h)
            if imported in collection:
                add(D, imported)
        for k in collection:
            if k.startswith("recharge/collection/qr/"):
                add(D, k)
            require((D, k) in refs, "unmatched payment object")
    return refs


def version(pair):
    bucket, k = pair
    listing = s.api("/r2/buckets/" + bucket + "/objects?prefix=" + escape(k, safe=""))
    rows = [r for r in listing if r["key"] == k]
    require(len(rows) == 1 and rows[0]["etag"], "missing")
    return [rows[0][x] for x in ("etag", "last_modified", "size")]


def encrypted(value, keys):
    inner = seal(value, keys[0])
    return seal({"inner": base64.b64encode(inner).decode()}, keys[1], b"v2")


def decrypt(data, keys):
    return opened(
        base64.b64decode(opened(data, keys[1])["inner"], validate=True), keys[0]
    )


def persist(data):
    tag = digest(data)
    p = vault / tag
    if not p.exists():
        tmp = vault / (tag + "." + secrets.token_hex(6) + ".part")
        with tmp.open("xb") as f:
            f.write(data)
            f.flush()
            os.fsync(f.fileno())
        tmp.replace(p)
    require(digest(p.read_bytes()) == tag, "storage")
    return tag


def local(tag):
    return (vault / tag).read_bytes()


def load(tag, read, keys):
    require(len(tag) == 64 and all(c in "0123456789abcdef" for c in tag), "id")
    data = read(tag)
    require(digest(data) == tag, "sha")
    return decrypt(data, keys)


def pack_files(refs, keys, prior):
    previous = {(r["bucket"], r["key"]): r for r in prior}

    def fetch(pair):
        bucket, k = pair
        stamp = version(pair)
        old = previous.get(pair)
        if old and old["stamp"] == stamp:
            return old, None
        require(int(stamp[2]) <= 128 * 1024**2, "size")
        data = obj(bucket, k)
        require(version(pair) == stamp and len(data) == int(stamp[2]), "file drift")
        return {"bucket": bucket, "key": k, "stamp": stamp, "sha": digest(data)}, data

    records = []
    batch = {}
    size = 0

    def flush():
        if not batch:
            return
        tag = persist(encrypted(batch, keys))
        for r in records:
            if "pack" not in r:
                r["pack"] = tag
        batch.clear()

    with concurrent.futures.ThreadPoolExecutor(3) as ex:
        for r, data in ex.map(fetch, refs):
            if data is not None:
                if size + len(data) > 8 * 1024**2:
                    flush()
                    size = 0
                batch[r["sha"]] = base64.b64encode(data).decode()
                size += len(data)
            records.append(r)
    flush()
    return records


def finance(snap, extended=True, *, include_refunds=True):
    tables = [
        {
            t: v
            for t, v in im["data"].items()
            if t.startswith(
                (
                    "ds_wallet_",
                    "ds_recharge_",
                    "task13_",
                    "task67_",
                    "task69_",
                    "task72_orders",
                    "aeris_identities",
                    "ds_account_merge",
                    "ds_supplier_dispatch",
                    "ds_generation_events",
                    "ds_tool_charge_events",
                    "ds_unbilled_usage",
                )
                + (("task21_payment_",) if extended else ())
            )
        }
        for im in snap["images"]
    ]
    if include_refunds:
        refunds = snap["images"][0]["data"].get("task32_membership_refunds")
        if refunds is not None:
            # Retain the ledger linkage, not free-text reasons or display names.
            columns = ["id", "payment_order_id", "user_id", "user_membership_id",
                       "refund_amount_cents", "currency", "actor_user_id", "refunded_at"]
            positions = [refunds["columns"].index(c) for c in columns]
            tables[0]["task32_membership_refunds"] = {
                "columns": columns,
                "rows": [[row[i] for i in positions] for row in refunds["rows"]],
            }
    return tables


def finance_payload(snap, extended, version):
    require(version in (2, 3), "finance version")
    if version == 3:
        require("task32_membership_refunds" in snap["images"][0]["data"], "refund ledger")
    return {
        "start": snap["start"],
        "tables": finance(snap, extended, include_refunds=version == 3),
    }


def create(snap, keys, prev=None):
    a, d = validate(snap)
    collection = sorted(
        r["key"]
        for r in s.api(
            "/r2/buckets/" + D + "/objects?prefix=recharge%2Fcollection%2F&limit=1000"
        )
    )
    refs = references(a, d, snap["start"], collection)
    a.close()
    d.close()
    prior = load(prev, local, keys)["files"] if prev else []
    records = pack_files(refs, keys, prior)
    cfg = {}
    for root in [s.ROOT, s.ROOT.parent / "ds.theewyj"]:
        for file in [
            root / "wrangler.jsonc",
            root / "package-lock.json",
            *root.glob("wrangler.*production.jsonc"),
        ]:
            cfg[root.name + "/" + file.name] = file.read_text(encoding="utf8")
    money = persist(encrypted(finance_payload(snap, True, 3), keys))
    return persist(
        encrypted(
            {
                "format": 2,
                "generation": os.environ.get("T75_KEY_GENERATION", "1"),
                "collection": collection,
                "extended": True,
                "finance_version": 3,
                "capture": snap,
                "files": records,
                "config": cfg,
                "finance": money,
            },
            keys,
        )
    )


def parts(root):
    return list(dict.fromkeys([r["pack"] for r in root["files"]] + [root["finance"]]))


def drill(tag, read, keys):
    root = load(tag, read, keys)
    require(root["format"] == 2 and root["config"], "format")
    snap = root["capture"]
    a, d = validate(snap)
    require(
        load(root["finance"], read, keys)
        == finance_payload(snap, root.get("extended", False), root.get("finance_version", 2)),
        "finance",
    )
    refs = references(a, d, snap["start"], root.get("collection"))
    sizes = {}
    for p in {r["pack"] for r in root["files"]}:
        pack = load(p, read, keys)
        for r in root["files"]:
            if p != r["pack"]:
                continue
            data = base64.b64decode(pack[r["sha"]], validate=True)
            n, h = refs.pop((r["bucket"], r["key"]))
            require(
                digest(data) == r["sha"]
                and len(data) == int(r["stamp"][2])
                and (n is None or n == len(data))
                and (not h or digest(data) == h),
                "file",
            )
            sizes[r["key"]] = len(data)
    require(not refs, "incomplete")
    for fid, n in d.execute(
        "select id,bytes from ds_library_files where state='ready'"
    ):
        require(
            sum(
                sizes[k] - 28
                for (k,) in d.execute(
                    "select object_key from ds_library_chunks where file_id=? and stored=1",
                    (fid,),
                )
            )
            == n,
            "length",
        )
    a.close()
    d.close()
    return {
        "objects": len(sizes),
        "bytes": sum(sizes.values()),
        "capture": snap["start"],
        "promotion": False,
    }
