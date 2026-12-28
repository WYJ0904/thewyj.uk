"""Build the unpacked MV3 source archive with Python 3.8+ (standard library)."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo
import hashlib
import json
import sys

ROOT = Path(__file__).resolve().parent
FILES = (
    "manifest.json", "_locales/en/messages.json", "_locales/zh_CN/messages.json",
    "icon16.png", "icon.png", "icon48.png", "icon128.png",
    "panel.html", "panel.css", "panel.mjs", "worker.js", "bridge.mjs",
    "conversation.mjs", "deepseek.mjs", "favorites.mjs",
    "LICENSE", "NOTICE", "README.md", "THIRD_PARTY_NOTICES.md", "package.py",
    "ATTRIBUTION.md", "CONTRIBUTING.md", "SECURITY.md",
)


def build(output):
    files = {}
    for name in FILES:
        source = ROOT / name
        if name in ("ATTRIBUTION.md", "CONTRIBUTING.md", "SECURITY.md") and not source.exists():
            source = ROOT.parent.parent / name
        data = source.read_bytes()
        files[name] = data if name.endswith(".png") else data.replace(b"\r\n", b"\n")
    manifest = json.loads(files["manifest.json"])
    if manifest["manifest_version"] != 3 or "key" in manifest or "update_url" in manifest:
        raise ValueError("Expected a portable Manifest V3 extension")
    version = manifest["version"]
    if not all(part.isascii() and part.isdecimal() for part in version.split(".")):
        raise ValueError("Invalid extension version")
    output.mkdir(parents=True, exist_ok=True)
    archive = output / f"Aeris-DS-{version}.zip"
    with ZipFile(archive, "w") as package:
        for name, data in sorted(files.items()):
            info = ZipInfo(name)
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            package.writestr(info, data)
    print(hashlib.sha256(archive.read_bytes()).hexdigest(), archive.name)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python package.py OUTPUT_DIRECTORY")
    build(Path(sys.argv[1]))
