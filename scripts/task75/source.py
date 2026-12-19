import json
import os
import subprocess
import time
import urllib.error
import urllib.request as http
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def login():
    global token, base
    cli = Path(
        os.environ.get("T75_WRANGLER", ROOT / "node_modules/wrangler/bin/wrangler.js")
    )
    info = json.loads(
        subprocess.check_output(
            ["node", cli, "auth", "token", "--json"],
            cwd=cli.parents[3],
            stderr=subprocess.DEVNULL,
            timeout=45,
        )
    )
    token = info.get("token") or info.get("oauth_token") or info["api_token"]
    import re

    base = "https://api.cloudflare.com/client/v4/accounts/" + re.search(
        r'"EMAIL_CLOUDFLARE_ACCOUNT_ID":\s*"([a-f0-9]{32})"',
        (ROOT / "wrangler.jsonc").read_text(),
    ).group(1)


class Direct(http.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def api(path, data=None):
    req = http.Request(
        base + path,
        None if data is None else json.dumps(data).encode(),
        {"Authorization": "Bearer " + token, "Content-Type": "application/json"},
    )
    for i in range(4):
        try:
            with http.build_opener(Direct).open(req, timeout=60) as res:
                out = json.load(res)
                if not out["success"]:
                    raise ValueError("api")
                return out["result"]
        except urllib.error.HTTPError as e:
            if e.code < 500 and e.code != 429:
                raise
        except (TimeoutError, urllib.error.URLError):
            pass
        time.sleep(2**i)
    raise RuntimeError("network")


def query(db, sql):
    if not sql.lower().startswith("select ") or ";" in sql:
        raise ValueError("read only")
    results = api("/d1/database/" + db + "/query", {"sql": sql})
    if not all(r["success"] and not r["meta"]["rows_written"] for r in results):
        raise RuntimeError("read")
    return results[0]["results"]


def targets():
    found = {x["name"]: x["uuid"] for x in api("/d1/database?per_page=100")}
    import re

    dbs = [found[n] for n in ("wyj-cloud-production", "ds-db-production")]
    for db, path in zip(
        dbs,
        [
            ROOT / "wrangler.jsonc",
            ROOT.parent / "ds.theewyj/wrangler.ds-billing-production.jsonc",
        ],
        strict=True,
    ):
        if db not in re.findall(
            r'"database_id"\s*:\s*"([a-f0-9-]+)"', path.read_text(encoding="utf8")
        ):
            raise RuntimeError("unexpected database")
    return dbs
