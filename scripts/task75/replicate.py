"""Private stores. An immutable marker becomes visible after a full remote rehearsal."""

import json
import os
import re
import secrets
import time
import urllib.error
from urllib.parse import urlencode

import source as s
from bundle import drill, load, local, parts
from destinations import BUCKET, obj, private
from vault import digest, encode, require


def retry(fn):
    for attempt in range(4):
        try:
            return fn()
        except urllib.error.HTTPError as e:
            if e.code not in (409, 429, 500, 502, 503, 504):
                raise
        except (TimeoutError, urllib.error.URLError):
            pass
        if attempt < 3:
            time.sleep(2**attempt)
    raise RuntimeError("retry exhausted")


class R2:
    def __init__(self):
        private()

    def read(self, name):
        return obj(BUCKET, "task75/v2/" + name)

    def put(self, name, data):
        try:
            current = self.read(name)
            require(current == data, "conflict")
        except urllib.error.HTTPError as e:
            if e.code != 404:
                raise
            obj(BUCKET, "task75/v2/" + name, data)


class Drive:
    def __init__(self):
        self.folder = os.environ["T75_DRIVE_FOLDER"]
        require(re.fullmatch("[A-Za-z0-9_-]+", self.folder), "folder")
        self.info(self.folder, True)

    def request(self, path, data=None, content=None):
        h = {"Authorization": "Bearer " + os.environ["T75_DRIVE_TOKEN"]}
        if content:
            h["Content-Type"] = content
        r = s.http.Request("https://www.googleapis.com/" + path, data, h)
        with s.http.build_opener(s.Direct).open(r, timeout=90) as resp:
            return resp.read()

    def info(self, id, folder=False):
        m = json.loads(
            self.request(
                "drive/v3/files/"
                + id
                + "?fields=shared,ownedByMe,trashed,mimeType,parents"
            )
        )
        require(m["ownedByMe"] and not m["shared"] and not m["trashed"], "permissions")
        require(
            m["mimeType"] == "application/vnd.google-apps.folder"
            if folder
            else self.folder in m["parents"],
            "parent",
        )

    def find(self, name):
        require(re.fullmatch("[a-f0-9]{64}(?:[.]complete)?", name), "name")
        query = f"'{self.folder}' in parents and name='{name}' and trashed=false"
        res = json.loads(
            self.request(
                "drive/v3/files?"
                + urlencode(
                    {"q": query, "fields": "files(id),nextPageToken,incompleteSearch"}
                )
            )
        )
        require(
            not res.get("nextPageToken")
            and not res.get("incompleteSearch")
            and len(res["files"]) <= 1,
            "ambiguous",
        )
        if res["files"]:
            id = res["files"][0]["id"]
            self.info(id)
            return id

    def read(self, name):
        id = self.find(name)
        require(id, "missing")
        return self.request("drive/v3/files/" + id + "?alt=media")

    def put(self, name, data):
        if self.find(name):
            require(self.read(name) == data, "conflict")
            return
        boundary = secrets.token_hex(20)
        meta = encode({"name": name, "parents": [self.folder]})
        sep = b"--" + boundary.encode()
        body = (
            sep
            + b"\r\nContent-Type: application/json\r\n\r\n"
            + meta
            + b"\r\n"
            + sep
            + b"\r\nContent-Type: application/octet-stream\r\n\r\n"
            + data
            + b"\r\n"
            + sep
            + b"--\r\n"
        )
        self.request(
            "upload/drive/v3/files?uploadType=multipart",
            body,
            "multipart/related; boundary=" + boundary,
        )


def marker(tag):
    return encode({"format": 2, "root": tag})


def recover(store, tag, keys):
    require(re.fullmatch("[a-f0-9]{64}", tag), "root")
    start = time.time()
    require(retry(lambda: store.read(tag + ".complete")) == marker(tag), "incomplete")
    report = drill(tag, lambda n: retry(lambda: store.read(n)), keys)
    return report | {
        "rtoSeconds": time.time() - start,
        "rpoSeconds": start - report["capture"],
    }


def publish(store, tag, keys):
    root = load(tag, local, keys)
    total = 0
    for n in parts(root) + [tag]:
        data = local(n)
        require(digest(data) == n, "local")
        retry(lambda n=n, data=data: store.put(n, data))
        total += len(data)
    start = time.time()
    result = drill(tag, lambda n: retry(lambda: store.read(n)), keys)
    name = tag + ".complete"
    retry(lambda: store.put(name, marker(tag)))
    require(retry(lambda: store.read(name)) == marker(tag), "marker")
    return result | {
        "stored": total + len(marker(tag)),
        "rtoSeconds": time.time() - start,
        "rpoSeconds": start - result["capture"],
    }
