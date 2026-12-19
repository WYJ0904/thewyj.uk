from urllib.parse import quote as escape

import source as s
from vault import require

BUCKET = "aeris-task51-private-evidence-archive"


def private():
    base = "/r2/buckets/" + BUCKET
    require(
        s.api(base + "/domains/managed")["enabled"] is False
        and s.api(base + "/domains/custom")["domains"] == [],
        "privacy",
    )
    for r in s.api(base + "/lifecycle")["rules"]:
        require(not r["enabled"] or "deleteObjectsTransition" not in r, "lifecycle")


def obj(bucket, name, body=None):
    require(body is None or (bucket == BUCKET and name.startswith("task75/")), "prefix")
    require(not any(p in ("", ".", "..") for p in name.split("/")), "object")
    url = s.base + "/r2/buckets/" + bucket + "/objects/" + escape(name, safe="/")
    headers = {
        "Authorization": "Bearer " + s.token,
        "Content-Type": "application/octet-stream",
    }
    req = s.http.Request(url, body, headers, method="GET" if body is None else "PUT")
    with s.http.build_opener(s.Direct).open(req, timeout=90) as res:
        return res.read()
