"""Dual-cloud backup verification, unattended Drive auth check, parity diff, and safe repair.

Reuses authorized resources only:
- Private R2 bucket `aeris-task51-private-evidence-archive` under `task75/v2/`
- Dedicated private Google Drive folder owned by the authorized account

Never extracts plugin internal tokens, never widens OAuth scopes, and never
overwrites conflicting immutable objects.
"""

from __future__ import annotations

import json
import os
import re
from pathlib import Path

from bundle import load, parts
from destinations import BUCKET
from replicate import marker, retry
from vault import digest, require

R2_PREFIX = "task75/v2/"
DIGEST_RE = re.compile(r"^[a-f0-9]{64}$")
FOLDER_RE = re.compile(r"^[A-Za-z0-9_-]+$")
STORES = ("R2", "Drive")
ALLOWED_DRIVE_SCOPES = frozenset({
    "https://www.googleapis.com/auth/drive.file",
    "https://www.googleapis.com/auth/drive",
})


def check_drive_auth(env: dict[str, str] | None = None) -> dict:
    """Inspect explicit unattended Google Drive auth configuration without reading plugin tokens."""
    source = os.environ if env is None else env
    folder = source.get("T75_DRIVE_FOLDER", "").strip()
    token = source.get("T75_DRIVE_TOKEN", "").strip()
    cred_path = source.get("T75_DRIVE_CREDENTIALS_FILE", "").strip()

    if not folder:
        return {
            "ready": False,
            "mode": "none",
            "status": "MISSING_FOLDER",
            "gap": "T75_DRIVE_FOLDER is not configured for the dedicated private Drive folder.",
            "extractsPluginToken": False,
        }
    if not FOLDER_RE.match(folder):
        return {
            "ready": False,
            "mode": "invalid",
            "status": "INVALID_CONFIG",
            "gap": "T75_DRIVE_FOLDER format is invalid.",
            "extractsPluginToken": False,
        }
    if token:
        return {
            "ready": True,
            "mode": "short_lived_token",
            "status": "CONFIGURED_TOKEN",
            "gap": "Short-lived bearer token present; unattended renewal requires OAuth refresh or service account.",
            "extractsPluginToken": False,
        }
    if cred_path:
        path = Path(cred_path)
        if not path.is_file():
            return {
                "ready": False,
                "mode": "credentials_file",
                "status": "INVALID_CONFIG",
                "gap": "T75_DRIVE_CREDENTIALS_FILE does not exist.",
                "extractsPluginToken": False,
            }
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return {
                "ready": False,
                "mode": "credentials_file",
                "status": "INVALID_CONFIG",
                "gap": "T75_DRIVE_CREDENTIALS_FILE is not readable JSON.",
                "extractsPluginToken": False,
            }
        cred_type = data.get("type")
        if cred_type == "service_account" and data.get("client_email") and data.get("private_key"):
            return {
                "ready": True,
                "mode": "service_account",
                "status": "CONFIGURED_SERVICE_ACCOUNT",
                "gap": None,
                "extractsPluginToken": False,
            }
        if (
            data.get("refresh_token")
            and data.get("client_id")
            and data.get("client_secret")
        ):
            scopes = set(data.get("scopes") or [])
            if scopes and not scopes <= ALLOWED_DRIVE_SCOPES:
                return {
                    "ready": False,
                    "mode": "oauth_refresh",
                    "status": "SCOPE_EXCEEDS_POLICY",
                    "gap": "Configured OAuth credentials request scopes wider than Drive backup policy.",
                    "extractsPluginToken": False,
                }
            return {
                "ready": True,
                "mode": "oauth_refresh",
                "status": "CONFIGURED_OAUTH_REFRESH",
                "gap": None,
                "extractsPluginToken": False,
            }
        return {
            "ready": False,
            "mode": "credentials_file",
            "status": "INVALID_CONFIG",
            "gap": "Credentials file lacks supported service_account or oauth_refresh fields.",
            "extractsPluginToken": False,
        }

    return {
        "ready": False,
        "mode": "interactive_plugin_only",
        "status": "MISSING_UNATTENDED_CREDENTIALS",
        "gap": (
            "No unattended REST credentials (T75_DRIVE_TOKEN or T75_DRIVE_CREDENTIALS_FILE). "
            "Interactive plugin auth is not exported or reused for unattended automation."
        ),
        "extractsPluginToken": False,
    }


def check_r2_config(env: dict[str, str] | None = None) -> dict:
    """Validate fixed private R2 destination contract."""
    source = os.environ if env is None else env
    bucket = source.get("T75_R2_BUCKET", BUCKET).strip()
    prefix = source.get("T75_R2_PREFIX", R2_PREFIX).strip()
    if bucket != BUCKET or not prefix.startswith("task75/"):
        return {
            "ready": False,
            "status": "POLICY_VIOLATION",
            "bucket": BUCKET,
            "prefix": R2_PREFIX,
            "gap": "R2 destination must remain the authorized private bucket under task75/.",
        }
    return {
        "ready": True,
        "status": "CONFIGURED",
        "bucket": bucket,
        "prefix": prefix,
        "gap": None,
    }


def _read_optional(store, name: str) -> tuple[str, bytes | None]:
    """Return ('ok', bytes), ('missing', None), or ('error', None)."""
    try:
        data = retry(lambda: store.read(name))
        return "ok", data
    except (FileNotFoundError, KeyError):
        return "missing", None
    except Exception as exc:
        if getattr(exc, "code", None) == 404 or str(exc) == "missing":
            return "missing", None
        return "error", None


def _expected_objects(tag: str, local_reader, keys: list[bytes]) -> list[str]:
    root = load(tag, local_reader, keys)
    return list(dict.fromkeys([*parts(root), tag]))


def compare_stores(
    tag: str,
    r2_store,
    drive_store,
    keys: list[bytes],
    *,
    expected_objects: list[str] | None = None,
    local_reader=None,
) -> dict:
    """Independently inspect R2 and Drive for completeness, SHA-256 integrity, and parity."""
    require(bool(DIGEST_RE.match(tag)), "invalid root digest")
    if expected_objects is None:
        require(local_reader is not None, "local reader or object list required")
        expected_objects = _expected_objects(tag, local_reader, keys)
    marker_name = f"{tag}.complete"
    expected_marker = marker(tag)
    all_names = [*expected_objects, marker_name]

    results = {"R2": {"missing": [], "corrupted": [], "errors": [], "ok": 0, "bytes": 0},
               "Drive": {"missing": [], "corrupted": [], "errors": [], "ok": 0, "bytes": 0}}
    mismatches: list[str] = []
    pair_map = {"R2": r2_store, "Drive": drive_store}

    for name in all_names:
        seen_data: dict[str, bytes] = {}
        for store_name in STORES:
            store = pair_map[store_name]
            status, payload = _read_optional(store, name)
            bucket = results[store_name]
            if status == "missing":
                bucket["missing"].append(name)
                continue
            if status == "error" or payload is None:
                bucket["errors"].append(name)
                continue
            valid = (payload == expected_marker) if name == marker_name else (digest(payload) == name)
            if not valid:
                bucket["corrupted"].append(name)
                continue
            bucket["ok"] += 1
            bucket["bytes"] += len(payload)
            seen_data[store_name] = payload
        if len(seen_data) == 2 and seen_data["R2"] != seen_data["Drive"]:
            mismatches.append(name)

    any_issue = bool(mismatches) or any(
        r["missing"] or r["corrupted"] or r["errors"] for r in results.values()
    )
    any_error = any(r["errors"] for r in results.values())
    status = "PARITY_OK" if not any_issue else ("STORE_UNAVAILABLE" if any_error else "DIFF_DETECTED")
    return {
        "status": status,
        "root": tag,
        "expectedCount": len(all_names),
        "stores": results,
        "mismatches": mismatches,
        "promotion": False,
    }


def repair_pair(
    tag: str,
    r2_store,
    drive_store,
    keys: list[bytes],
    *,
    local_reader,
    expected_objects: list[str] | None = None,
) -> dict:
    """Re-upload missing objects only (never overwrite conflicts) and re-verify parity."""
    require(bool(DIGEST_RE.match(tag)), "invalid root digest")
    objects = expected_objects or _expected_objects(tag, local_reader, keys)
    marker_name = f"{tag}.complete"
    expected_marker = marker(tag)
    before = compare_stores(tag, r2_store, drive_store, keys, expected_objects=objects)

    repaired: dict[str, list[str]] = {"R2": [], "Drive": []}
    blocked: list[str] = []
    store_map = {"R2": r2_store, "Drive": drive_store}

    for store_name in STORES:
        info = before["stores"][store_name]
        if info["corrupted"] or info["errors"]:
            blocked.append(f"{store_name}:corrupted_or_error")
            continue
        store = store_map[store_name]
        peer = store_map["Drive" if store_name == "R2" else "R2"]
        for name in info["missing"]:
            if name == marker_name:
                continue
            data = None
            status, peer_data = _read_optional(peer, name)
            if status == "ok" and peer_data is not None and digest(peer_data) == name:
                data = peer_data
            else:
                local_data = local_reader(name)
                if digest(local_data) == name:
                    data = local_data
            if data is None:
                blocked.append(f"{store_name}:unrecoverable:{name[:12]}")
                continue
            retry(lambda s=store, n=name, d=data: s.put(n, d))
            # Verify read-back immediately after upload.
            check_status, back = _read_optional(store, name)
            require(check_status == "ok" and back == data, "repair read-back mismatch")
            repaired[store_name].append(name)

        # Write completion marker only if all content objects are now verified on this store.
        if marker_name in info["missing"]:
            all_present = True
            for obj_name in objects:
                st, body = _read_optional(store, obj_name)
                if st != "ok" or body is None or digest(body) != obj_name:
                    all_present = False
                    break
            if all_present:
                retry(lambda s=store: s.put(marker_name, expected_marker))
                st, back = _read_optional(store, marker_name)
                require(st == "ok" and back == expected_marker, "repair marker mismatch")
                repaired[store_name].append(marker_name)

    after = compare_stores(tag, r2_store, drive_store, keys, expected_objects=objects)
    return {
        "repaired": repaired,
        "blocked": blocked,
        "beforeStatus": before["status"],
        "afterStatus": after["status"],
        "bothVerified": after["status"] == "PARITY_OK" and not blocked,
        "promotion": False,
    }


class SimulatedStore:
    """Isolated in-memory destination store supporting fault injection for tests."""

    def __init__(self, name: str):
        self.name = name
        self.objects: dict[str, bytes] = {}
        self.deleted: list[str] = []

    def read(self, name: str) -> bytes:
        if name not in self.objects:
            raise FileNotFoundError(name)
        return self.objects[name]

    def put(self, name: str, data: bytes) -> None:
        if name in self.objects and self.objects[name] != data:
            raise RuntimeError("conflict")
        self.objects[name] = bytes(data)

    def delete(self, name: str) -> bool:
        if name not in self.objects:
            return False
        del self.objects[name]
        self.deleted.append(name)
        return True

    def list_names(self) -> list[str]:
        return sorted(self.objects)
