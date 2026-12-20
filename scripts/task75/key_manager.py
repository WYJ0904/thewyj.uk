"""Cross-platform Task75 key custody, versioning, rotation, and recovery manifests.

Never stores plaintext keys in manifests, Git, logs, or cloud backup directories.
Supports:
- Windows CurrentUser DPAPI (pwsh or Windows PowerShell 5.1 fallback)
- POSIX sealed key files (enforcing 0700 directory / 0600 file permissions)
- Explicit in-memory provider for isolated tests and CI
"""

from __future__ import annotations

import base64
import json
import os
import re
import secrets
import shutil
import stat
import subprocess
import time
from pathlib import Path

from cryptography.exceptions import InvalidTag

from bundle import decrypt, encrypted
from vault import digest, encode, require

GENERATION_RE = re.compile(r"^[1-9][0-9]{0,4}$")
VERSIONS = ("v1", "v2")
MANIFEST_FILE = "keys-manifest.json"
MANIFEST_FORMAT = "task75.keys.manifest.v1"
DEFAULT_ROTATION_DAYS = 90
VALID_STATUSES = frozenset({"active", "retiring", "retired", "revoked"})


def key_fingerprint(raw_key: bytes) -> str:
    """Return a non-reversible truncated SHA-256 fingerprint for safe auditing."""
    require(isinstance(raw_key, (bytes, bytearray)) and len(raw_key) == 32, "key length")
    return digest(b"task75-key-fp:" + bytes(raw_key))[:16]


def validate_generation(generation: str | int) -> str:
    text = str(generation)
    require(bool(GENERATION_RE.match(text)), "invalid key generation")
    return text


def slot_name(generation: str, version: str) -> str:
    gen = validate_generation(generation)
    require(version in VERSIONS, "invalid key version")
    return version if gen == "1" else f"g{gen}-{version}"


def _windows_shell() -> str:
    for candidate in ("pwsh", "powershell.exe", "powershell"):
        found = shutil.which(candidate)
        if found:
            return found
    raise RuntimeError("no PowerShell executable available for DPAPI")


def _dpapi_load(slot: str, create: bool) -> bytes:
    shell = _windows_shell()
    cmd = """
    $ErrorActionPreference='Stop'
    Add-Type -AssemblyName System.Security | Out-Null
    $dir=Join-Path $env:APPDATA 'AerisRecoveryKeys'
    [void][IO.Directory]::CreateDirectory($dir)
    $p=Join-Path $dir 'KEY.dpapi'
    if (!(Test-Path -LiteralPath $p) -and CREATEKEY) {
      $b=New-Object byte[] 32
      [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b)
      $protected=[Security.Cryptography.ProtectedData]::Protect($b,$null,'CurrentUser')
      $f=[IO.File]::Open($p,'CreateNew','Write','None')
      try {$f.Write($protected,0,$protected.Length)} finally {$f.Dispose()}
    }
    if (!(Test-Path -LiteralPath $p)) { throw 'missing key' }
    [Convert]::ToBase64String([Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes($p),$null,'CurrentUser'))
    """
    raw = subprocess.check_output(
        [
            shell,
            "-NoProfile",
            "-NonInteractive",
            "-Command",
            cmd.replace("CREATEKEY", "$true" if create else "$false").replace("KEY", slot),
        ],
        stderr=subprocess.DEVNULL,
    )
    decoded = base64.b64decode(raw.strip(), validate=True)
    require(len(decoded) == 32, "key length")
    return decoded


class KeyProvider:
    """Abstract key custody provider."""

    def load_key(self, generation: str, version: str, *, create: bool = False) -> bytes:
        raise NotImplementedError

    def load_pair(self, generation: str, *, create: bool = False) -> list[bytes]:
        k1 = self.load_key(generation, "v1", create=create)
        k2 = self.load_key(generation, "v2", create=create)
        require(k1 != k2, "key separation")
        return [k1, k2]

    def has_generation(self, generation: str) -> bool:
        try:
            self.load_pair(generation, create=False)
            return True
        except Exception:
            return False

    def check_permissions(self) -> dict:
        return {"ok": True, "backend": type(self).__name__, "issues": []}


class WindowsDpapiProvider(KeyProvider):
    """Uses Windows CurrentUser DPAPI under %APPDATA%/AerisRecoveryKeys."""

    def __init__(self, key_dir: Path | None = None):
        self.key_dir = key_dir or (Path(os.environ.get("APPDATA", ".")) / "AerisRecoveryKeys")

    def load_key(self, generation: str, version: str, *, create: bool = False) -> bytes:
        require(os.name == "nt", "Windows required for DPAPI provider")
        return _dpapi_load(slot_name(generation, version), create=create)

    def check_permissions(self) -> dict:
        issues = []
        if not self.key_dir.exists():
            issues.append("KEY_DIR_MISSING")
        return {
            "ok": not issues,
            "backend": "windows_dpapi",
            "issues": issues,
            "crossHostCustodyVerified": False,
        }


class PosixKeyFileProvider(KeyProvider):
    """Stores separate 32-byte key files with strict 0700/0600 permissions for VPS custody."""

    def __init__(self, key_dir: Path):
        self.key_dir = Path(key_dir)

    def _path(self, generation: str, version: str) -> Path:
        return self.key_dir / f"{slot_name(generation, version)}.key"

    def _verify_dir_mode(self) -> None:
        if os.name == "posix" and self.key_dir.exists():
            mode = stat.S_IMODE(self.key_dir.stat().st_mode)
            require(mode & 0o077 == 0, "insecure key directory permissions")

    def _verify_file_mode(self, path: Path) -> None:
        if os.name == "posix":
            mode = stat.S_IMODE(path.stat().st_mode)
            require(mode & 0o077 == 0, "insecure key file permissions")

    def load_key(self, generation: str, version: str, *, create: bool = False) -> bytes:
        path = self._path(generation, version)
        if not path.exists():
            require(create, "missing key")
            self.key_dir.mkdir(parents=True, exist_ok=True)
            if os.name == "posix":
                os.chmod(self.key_dir, 0o700)
            self._verify_dir_mode()
            raw = secrets.token_bytes(32)
            encoded_key = base64.b64encode(raw)
            flags = os.O_WRONLY | os.O_CREAT | os.O_EXCL
            fd = os.open(str(path), flags, 0o600)
            try:
                with os.fdopen(fd, "wb") as handle:
                    handle.write(encoded_key)
                    handle.flush()
                    os.fsync(handle.fileno())
            except Exception:
                if path.exists():
                    path.unlink()
                raise
            return raw
        self._verify_dir_mode()
        self._verify_file_mode(path)
        decoded = base64.b64decode(path.read_bytes().strip(), validate=True)
        require(len(decoded) == 32, "corrupted key length")
        return decoded

    def check_permissions(self) -> dict:
        issues = []
        if not self.key_dir.exists():
            issues.append("KEY_DIR_MISSING")
            return {"ok": False, "backend": "posix_keyfile", "issues": issues}
        if os.name == "posix":
            if stat.S_IMODE(self.key_dir.stat().st_mode) & 0o077:
                issues.append("KEY_DIR_TOO_PERMISSIVE")
            for f in self.key_dir.glob("*.key"):
                if stat.S_IMODE(f.stat().st_mode) & 0o077:
                    issues.append(f"KEY_FILE_TOO_PERMISSIVE:{f.name}")
        return {
            "ok": not issues,
            "backend": "posix_keyfile",
            "issues": issues,
            "crossHostCustodyVerified": False,
        }


class MemoryKeyProvider(KeyProvider):
    """In-memory key store strictly for isolated unit tests and CI."""

    def __init__(self, initial: dict[str, list[bytes]] | None = None):
        self._store: dict[tuple[str, str], bytes] = {}
        if initial:
            for gen, pair in initial.items():
                require(len(pair) == 2 and pair[0] != pair[1], "key separation")
                g = validate_generation(gen)
                self._store[(g, "v1")] = bytes(pair[0])
                self._store[(g, "v2")] = bytes(pair[1])

    def load_key(self, generation: str, version: str, *, create: bool = False) -> bytes:
        g = validate_generation(generation)
        require(version in VERSIONS, "invalid key version")
        slot = (g, version)
        if slot not in self._store:
            require(create, "missing key")
            self._store[slot] = secrets.token_bytes(32)
        return self._store[slot]


def default_provider() -> KeyProvider:
    """Select the configured custody backend without falling back to weak storage."""
    configured = os.environ.get("T75_KEY_DIR")
    if configured:
        return PosixKeyFileProvider(Path(configured))
    if os.name == "nt":
        return WindowsDpapiProvider()
    raise RuntimeError("T75_KEY_DIR required on non-Windows hosts")


def _atomic_write_json(path: Path, data: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    payload = encode(data)
    with tmp.open("wb") as handle:
        handle.write(payload)
        handle.flush()
        os.fsync(handle.fileno())
    tmp.replace(path)


def load_manifest(vault_dir: Path) -> dict:
    path = Path(vault_dir) / MANIFEST_FILE
    if not path.exists():
        return {"format": MANIFEST_FORMAT, "activeGeneration": None, "generations": {}}
    data = json.loads(path.read_text(encoding="utf-8"))
    require(data.get("format") == MANIFEST_FORMAT, "invalid keys manifest")
    require(isinstance(data.get("generations"), dict), "invalid generations map")
    return data


def save_manifest(vault_dir: Path, manifest: dict) -> None:
    require(manifest.get("format") == MANIFEST_FORMAT, "invalid keys manifest")
    _atomic_write_json(Path(vault_dir) / MANIFEST_FILE, manifest)


def register_generation(
    vault_dir: Path,
    provider: KeyProvider,
    generation: str | int,
    *,
    create: bool = False,
    now: float | None = None,
    retention_days: int = 180,
) -> dict:
    """Initialize/register a key generation without exposing plaintext keys."""
    gen = validate_generation(generation)
    at = time.time() if now is None else now
    pair = provider.load_pair(gen, create=create)
    manifest = load_manifest(vault_dir)
    if gen in manifest["generations"]:
        existing = manifest["generations"][gen]
        actual_fps = [key_fingerprint(pair[0]), key_fingerprint(pair[1])]
        require(existing["fingerprints"] == actual_fps, "key fingerprint mismatch")
        return existing
    entry = {
        "generation": gen,
        "status": "active",
        "createdAt": at,
        "rotatedAt": None,
        "fingerprints": [key_fingerprint(pair[0]), key_fingerprint(pair[1])],
        "retentionUntil": at + retention_days * 86400,
    }
    manifest["generations"][gen] = entry
    if manifest["activeGeneration"] is None:
        manifest["activeGeneration"] = gen
    save_manifest(vault_dir, manifest)
    return entry


def rotate_generation(
    vault_dir: Path,
    provider: KeyProvider,
    *,
    now: float | None = None,
    retention_days: int = 180,
) -> dict:
    """Create a new active generation and mark the previous generation retiring."""
    at = time.time() if now is None else now
    manifest = load_manifest(vault_dir)
    current = manifest.get("activeGeneration")
    existing_nums = [int(g) for g in manifest["generations"]]
    next_gen = str(max(existing_nums, default=0) + 1)
    pair = provider.load_pair(next_gen, create=True)
    new_fps = [key_fingerprint(pair[0]), key_fingerprint(pair[1])]
    # Ensure rotated keys differ from every previously registered generation.
    for info in manifest["generations"].values():
        require(info["fingerprints"] != new_fps, "rotated key reused")
    if current and current in manifest["generations"]:
        old = manifest["generations"][current]
        old["status"] = "retiring"
        old["rotatedAt"] = at
        old["retentionUntil"] = max(old.get("retentionUntil", 0), at + retention_days * 86400)
    entry = {
        "generation": next_gen,
        "status": "active",
        "createdAt": at,
        "rotatedAt": None,
        "fingerprints": new_fps,
        "retentionUntil": at + retention_days * 86400,
    }
    manifest["generations"][next_gen] = entry
    manifest["activeGeneration"] = next_gen
    save_manifest(vault_dir, manifest)
    return {"previous": current, "active": next_gen, "entry": entry}


def rotation_due(vault_dir: Path, now: float | None = None, *, max_age_days: int = DEFAULT_ROTATION_DAYS) -> bool:
    at = time.time() if now is None else now
    manifest = load_manifest(vault_dir)
    active = manifest.get("activeGeneration")
    if not active or active not in manifest["generations"]:
        return True
    created = manifest["generations"][active]["createdAt"]
    return (at - created) >= max_age_days * 86400


def verify_key_pair_against_blob(cipher: bytes, keys: list[bytes]) -> dict:
    """Detect wrong keys or corrupted ciphertext without returning decrypted content."""
    require(len(keys) == 2 and keys[0] != keys[1], "key separation")
    try:
        decrypt(cipher, keys)
    except InvalidTag:
        return {"ok": False, "reason": "WRONG_KEY_OR_CORRUPTED"}
    except Exception:
        return {"ok": False, "reason": "CORRUPTED_CONTAINER"}
    return {"ok": True, "reason": None, "fingerprints": [key_fingerprint(k) for k in keys]}


def probe_roundtrip(keys: list[bytes]) -> bool:
    """Self-test envelope encryption and corruption rejection for a key pair."""
    marker = {"probe": secrets.token_hex(8)}
    blob = encrypted(marker, keys)
    if decrypt(blob, keys) != marker:
        return False
    tampered = bytearray(blob)
    tampered[-1] ^= 0xFF
    return not verify_key_pair_against_blob(bytes(tampered), keys)["ok"]


def build_recovery_manifest(
    vault_dir: Path,
    *,
    root_digest: str | None,
    schema_pair: dict | None,
    stores: list[str],
    now: float | None = None,
    custody_notes: list[str] | None = None,
) -> dict:
    """Create a secret-free manifest listing everything needed for standalone recovery."""
    at = time.time() if now is None else now
    km = load_manifest(vault_dir)
    gens = {
        gen: {
            "status": info["status"],
            "createdAt": info["createdAt"],
            "fingerprints": info["fingerprints"],
            "retentionUntil": info["retentionUntil"],
        }
        for gen, info in km["generations"].items()
    }
    return {
        "format": "task75.recovery_material.v1",
        "generatedAt": at,
        "containsPlaintextKeys": False,
        "containsCredentials": False,
        "containsSnapshotData": False,
        "activeKeyGeneration": km.get("activeGeneration"),
        "keyGenerations": gens,
        "rootDigest": root_digest,
        "destinations": sorted(set(stores)),
        "schemaPair": schema_pair,
        "requiredExternalInputs": [
            "trusted_root_or_pin_receipt",
            "matching_key_generation_v1_and_v2",
            "latest_task73_tombstones_and_revocations",
            "post_freeze_transaction_journal",
            "authorized_r2_or_drive_read_credentials",
        ],
        "custodyNotes": custody_notes or [
            "Keys are never stored alongside R2/Drive backup objects.",
            "Cross-host escrow must be confirmed by the independent custodian before production promotion.",
        ],
        "promotion": False,
    }
