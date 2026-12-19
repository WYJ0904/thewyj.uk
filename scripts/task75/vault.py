import base64
import concurrent.futures
import hashlib
import json
import os
import re
import secrets
import subprocess
import time
import zlib
from pathlib import Path

from cryptography.hazmat.primitives.ciphers.aead import AESGCM

import source as s


def require(test, label):
    if not test:
        raise RuntimeError(label)


def encode(obj):
    return json.dumps(
        obj, separators=(",", ":"), ensure_ascii=False, allow_nan=False
    ).encode()


def digest(b):
    return hashlib.sha256(b).hexdigest()


def quote(n):
    return '"' + n.replace('"', '""') + '"'


def bookmark(db):
    return s.api("/d1/database/" + db + "/time_travel/bookmark")["bookmark"]


def schema(db):
    shadow = {
        r["name"]
        for r in s.query(db, "select name from pragma_table_list where type='shadow'")
    }
    return [
        r
        for r in s.query(
            db,
            "select type,name,sql from sqlite_schema where sql is not null order by rowid",
        )
        if r["name"]
        not in shadow | {"_cf_KV", "sqlite_sequence", "sqlite_stat1", "sqlite_stat4"}
    ]


def fetch(db, tables):
    sql = ";".join(
        "select "
        + ("" if t == "sqlite_sequence" else "rowid as __rid__,")
        + "* from "
        + quote(t)
        + ("" if t == "sqlite_sequence" else " order by rowid")
        for t in tables
    )
    try:
        results = s.api("/d1/database/" + db + "/raw", {"sql": sql})
        require(len(results) == len(tables), "batch")
    except (s.urllib.error.HTTPError, RuntimeError) as error:
        if (
            len(tables) == 1
            or getattr(error, "code", 400) not in (400, 413)
            or str(error) == "network"
        ):
            raise
        mid = len(tables) // 2
        return fetch(db, tables[:mid]) | fetch(db, tables[mid:])
    out = {}
    for t, r in zip(tables, results):
        require(r["success"] and not r["meta"]["rows_written"], "read")
        obj = r["results"]
        require(len(set(obj["columns"])) == len(obj["columns"]), "columns")
        for row in obj["rows"]:
            require(
                all(not isinstance(v, int) or abs(v) <= 9007199254740991 for v in row),
                "precision",
            )
        out[t] = obj
    return out


def capture(db):
    ddl = schema(db)
    tables = [r["name"] for r in ddl if r["type"] == "table"] + ["sqlite_sequence"]
    with concurrent.futures.ThreadPoolExecutor(3) as ex:
        data = {}
        for group in ex.map(
            lambda i: fetch(db, tables[i : i + 18]), range(0, len(tables), 18)
        ):
            data.update(group)
    require(schema(db) == ddl, "ddl drift")
    return {"ddl": ddl, "data": data}


def key(version, create=False):
    require(version in ("v1", "v2"), "version")
    generation = os.environ.get("T75_KEY_GENERATION", "1")
    require(re.fullmatch("[1-9][0-9]{0,4}", generation), "generation")
    slot = version if generation == "1" else "g" + generation + "-" + version
    cmd = """
    $ErrorActionPreference='Stop'
    $dir=Join-Path $env:APPDATA 'AerisRecoveryKeys'
    [void][IO.Directory]::CreateDirectory($dir)
    $p=Join-Path $dir 'KEY.dpapi'
    if (!(Test-Path -LiteralPath $p) -and CREATEKEY) {
      $b=[Security.Cryptography.RandomNumberGenerator]::GetBytes(32)
      $protected=[Security.Cryptography.ProtectedData]::Protect($b,$null,'CurrentUser')
      $f=[IO.File]::Open($p,'CreateNew','Write','None')
      try {$f.Write($protected)} finally {$f.Dispose()}
    }
    [Convert]::ToBase64String([Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes($p),$null,'CurrentUser'))
    """
    return base64.b64decode(
        subprocess.check_output(
            [
                "pwsh",
                "-NoProfile",
                "-NonInteractive",
                "-Command",
                cmd.replace("CREATEKEY", "$true" if create else "$false").replace(
                    "KEY", slot
                ),
            ],
            stderr=subprocess.DEVNULL,
        )
    )


def seal(payload, k, version=b"v1"):
    header = b"T75A" + version + secrets.token_bytes(12)
    return header + AESGCM(k).encrypt(
        header[6:], zlib.compress(encode(payload)), header
    )


def opened(cipher, k):
    require(cipher[:4] == b"T75A", "format")
    return json.loads(
        zlib.decompress(AESGCM(k).decrypt(cipher[6:18], cipher[18:], cipher[:18]))
    )


vault = Path(os.environ.get("LOCALAPPDATA", ".")) / "AerisVault"


def paired():
    s.login()
    dbs = s.targets()
    with concurrent.futures.ThreadPoolExecutor(2) as ex:

        def both(fn):
            return list(ex.map(fn, dbs))

        start = time.time()
        before = both(bookmark)
        images = both(capture)
        after = both(bookmark)

        require(before == after, "drift")
        return {
            "start": start,
            "end": time.time(),
            "before": before,
            "after": after,
            "images": images,
        }
