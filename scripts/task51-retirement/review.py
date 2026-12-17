#!/usr/bin/env python3
"""Bounded, read-only review of one linked Windows Git worktree's node_modules."""

import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import stat
import subprocess
import sys

TARGET = "node_modules"
LOCK = "package-lock.json"
MANIFEST = "package.json"
MAX_ENTRIES = 20_000
MAX_FILE_BYTES = 8 * 1024**2
MAX_DEPTH = 48
MARKERS = (
    "locked", "index.lock", "HEAD.lock", "MERGE_HEAD", "REBASE_HEAD", "rebase-apply",
    "rebase-merge", "sequencer", "CHERRY_PICK_HEAD", "REVERT_HEAD", "BISECT_LOG",
)
OTHER_CONFIG = (".npmrc", "npm-shrinkwrap.json", "yarn.lock", "pnpm-lock.yaml", "bun.lock", "bun.lockb")


class Blocked(Exception):
    """Only stable, non-sensitive reason codes should be stored here."""


def local_path(raw):
    # Refuse device/UNC paths, relative names, aliases containing traversal,
    # and ADS, before any filesystem access.
    if not re.match(r"^[A-Za-z]:[\\/]", raw):
        raise Blocked("local_absolute_drive_path_required")
    parts = re.split(r"[\\/]", raw[3:])
    for p in parts:
        if (not p or p in (".", "..") or p.endswith((".", " ")) or
                re.search(r'[<>:"|?*\x00-\x1f]', p) or
                re.fullmatch(r"(?:CON|PRN|AUX|NUL|COM[1-9¹²³]|LPT[1-9¹²³])", p.split(".")[0].rstrip(), re.I)):
            raise Blocked("literal_normalized_path_required")
    return Path(raw)


def probe(path):
    """Inspect ancestors first. Do not continue beneath a known reparse node."""
    for p in (*reversed(path.parents), path):
        try:
            s = p.lstat()
        except FileNotFoundError:
            return "missing", None
        if s.st_file_attributes & stat.FILE_ATTRIBUTE_REPARSE_POINT:
            return "reparse", None
        if p != path and not stat.S_ISDIR(s.st_mode):
            return "non_directory_ancestor", None
    state = "directory" if stat.S_ISDIR(s.st_mode) else "file" if stat.S_ISREG(s.st_mode) else "other"
    return state, s


def ordinary_bytes(path, limit=MAX_FILE_BYTES):
    state, info = probe(path)
    if state != "file" or info.st_size > limit or info.st_nlink != 1:
        raise Blocked("required_file_not_ordinary_bounded_and_unshared")
    with path.open("rb") as stream:
        data = stream.read(limit + 1)
    if len(data) > limit:
        raise Blocked("required_file_exceeds_limit")
    return data


def git_context(root):
    pointer_path = root / ".git"
    kind, _ = probe(pointer_path)
    if kind != "file":
        raise Blocked("only_linked_worktrees_with_ordinary_git_pointer_supported")
    pointer = ordinary_bytes(pointer_path, 4096).decode("utf-8-sig").strip()
    if not pointer.startswith("gitdir: "):
        raise Blocked("invalid_git_pointer")
    admin = local_path(os.path.abspath(root / pointer.removeprefix("gitdir: ")))
    if probe(admin)[0] != "directory":
        raise Blocked("git_admin_path_unavailable_or_reparse")
    raw_common = ordinary_bytes(admin / "commondir", 4096).decode("utf-8-sig").strip()
    common = local_path(os.path.abspath(admin / raw_common))
    if probe(common)[0] != "directory" or admin.parent != common / "worktrees":
        raise Blocked("unexpected_git_common_directory_layout")
    for p in (admin / "HEAD", admin / "index", admin / "commondir", admin / "gitdir", common / "config"):
        if probe(p)[0] != "file":
            raise Blocked("git_metadata_missing_or_reparse")
    for p in (root / ".gitignore", common / "info" / "exclude", admin / "config.worktree"):
        if probe(p)[0] not in ("file", "missing"):
            raise Blocked("git_configuration_or_ignore_path_not_ordinary")
    return admin, common


def git_runner(root):
    # Git is an installed prerequisite. Do not search the selected worktree.
    executable = next((str(candidate) for part in os.get_exec_path() if os.path.isabs(part)
                       and (candidate := Path(part) / "git.exe").is_file()), None)
    if not executable:
        raise Blocked("installed_git_not_found")
    env = {k: v for k, v in os.environ.items() if not k.upper().startswith("GIT_")}
    env.update(GIT_OPTIONAL_LOCKS="0", GIT_CONFIG_NOSYSTEM="1", GIT_CONFIG_GLOBAL=os.devnull,
               GIT_NO_LAZY_FETCH="1", GIT_NO_REPLACE_OBJECTS="1", GIT_TERMINAL_PROMPT="0",
               GIT_ATTR_NOSYSTEM="1", NoDefaultCurrentDirectoryInExePath="1")

    def git(*args, valid=(0,)):
        result = subprocess.run(
            [executable, "--no-optional-locks", "-c", f"core.excludesFile={os.devnull}",
             "-c", "core.fsmonitor=false", "-c", "core.hooksPath=NUL", "-C", str(root), *args],
            env=env, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
            timeout=8, check=False,
        )
        if result.returncode not in valid:
            raise Blocked("git_read_failed")
        return result.returncode, result.stdout

    return git


def registration(git, root):
    listing = git("worktree", "list", "--porcelain", "-z")[1]
    for row in listing.decode("utf-8").split("\0\0"):
        fields = dict((part.split(" ", 1) + [None])[:2] for part in row.split("\0") if part)
        if fields.get("worktree") and Path(fields["worktree"]) == root:
            return fields
    raise Blocked("exact_root_not_registered")


def git_blob_match(git, name, data):
    entries = git("ls-files", "-v", "--stage", "-z", "--", name)[1]
    match = re.fullmatch(rb"H (100(?:644|755)) ([0-9a-f]{40}|[0-9a-f]{64}) 0\t" + name.encode("ascii") + rb"\0", entries)
    if not match:
        return {"tracked_regular_stage_zero": False, "index_matches_head": False, "bytes_match_head": False}
    mode, index_oid = match.groups()
    entry = git("ls-tree", "-z", "HEAD", "--", name)[1]
    same = entry == mode + b" blob " + index_oid + b"\t" + name.encode("ascii") + b"\0"
    if not same:
        return {"tracked_regular_stage_zero": True, "index_matches_head": False, "bytes_match_head": False}
    oid = index_oid.decode("ascii")
    size = int(git("cat-file", "-s", oid)[1])
    exact = size == len(data) and size <= MAX_FILE_BYTES and git("cat-file", "blob", oid)[1] == data
    return {"tracked_regular_stage_zero": True, "index_matches_head": True, "bytes_match_head": exact}


def scan_dependencies(root):
    summary = {"entries_checked": 0, "reparse_encountered": False, "hardlink_encountered": False,
               "complete": False, "entry_cap": MAX_ENTRIES, "depth_cap": MAX_DEPTH}
    pending = [(root, 0)]
    while pending:
        path, depth = pending.pop()
        kind, _ = probe(path)
        if kind != "directory":
            summary["reparse_encountered"] = kind == "reparse"
            return summary, "dependency_path_changed_unavailable_or_reparse"
        with os.scandir(path) as entries:
            for entry in entries:
                if summary["entries_checked"] >= MAX_ENTRIES or depth >= MAX_DEPTH:
                    return summary, "dependency_scan_limit_reached"
                summary["entries_checked"] += 1
                # On Windows DirEntry.stat() reports zero for st_nlink. Use
                # a direct lstat to distinguish ordinary files from aliases.
                info = os.lstat(entry.path)
                if info.st_file_attributes & stat.FILE_ATTRIBUTE_REPARSE_POINT:
                    summary["reparse_encountered"] = True
                    return summary, "dependency_tree_contains_reparse"
                if stat.S_ISDIR(info.st_mode):
                    pending.append((Path(entry.path), depth + 1))
                elif not stat.S_ISREG(info.st_mode):
                    return summary, "dependency_tree_contains_non_regular_entry"
                elif info.st_nlink != 1:
                    summary["hardlink_encountered"] = True
                    return summary, "dependency_tree_contains_hardlink"
    summary["complete"] = True
    return summary, None


def lock_signals(manifest_bytes, lock_bytes, hidden_bytes):
    manifest, lock, hidden = (json.loads(x) for x in (manifest_bytes, lock_bytes, hidden_bytes))
    packages = lock["packages"]
    installed = hidden["packages"]
    root_package = packages[""]
    specs = ("dependencies", "devDependencies", "optionalDependencies", "peerDependencies")
    return {
        "supported_lock_version": lock["lockfileVersion"] in (2, 3) and hidden["lockfileVersion"] in (2, 3),
        "manifest_specs_match_lock": all((manifest.get(k) or {}) == (root_package.get(k) or {}) for k in specs),
        "standalone_npm": not manifest.get("workspaces") and str(manifest.get("packageManager", "npm@")).startswith("npm@"),
        "linked_or_local_sources": sum(bool(p.get("link")) or str(p.get("resolved", "")).startswith(("file:", "link:", "workspace:"))
                                       for p in packages.values()),
        "non_public_or_unpinned_sources": sum(not re.fullmatch(r"https://registry\.npmjs\.org/[^?#]+\.tgz", str(p.get("resolved", "")))
                                              or not isinstance(p.get("integrity"), str)
                                              for key, p in packages.items() if key),
        "installed_keys_not_in_project_lock": len(set(installed) - set(packages)),
        "installed_version_disagreements": sum(installed[k].get("version") != packages[k].get("version")
                                               for k in (installed.keys() & packages.keys()) if k),
        "entries_with_install_hooks": sum(bool(p.get("hasInstallScript")) for p in packages.values()),
    }


def review(args):
    report = {"schema": 1, "mode": "DRY_RUN_ONLY", "scope": TARGET, "activity": "UNVERIFIED_NOT_PROBED",
              "worktree_wide_source_state": "NOT_EXAMINED", "dependency_contents_match_lock": "UNVERIFIED",
              "decision": "NO_ACTION_TAKEN_OR_AUTHORIZED", "ownership_and_approval": "NOT_ATTESTED",
              "volume_free_bytes_before": None, "bytes_reclaimed": 0, "blockers": []}
    blockers = report["blockers"]
    try:
        if os.name != "nt":
            raise Blocked("windows_required")
        root = local_path(args.worktree)
        if probe(root)[0] != "directory":
            raise Blocked("worktree_path_missing_not_directory_or_reparse")
        if not (args.owner_attested and args.approval_recorded):
            blockers.append("owner_and_prior_approval_attestations_required")
        else:
            report["ownership_and_approval"] = "OPERATOR_ATTESTED_NOT_VERIFIED"
        admin, common = git_context(root)
        git = git_runner(root)
        observed = registration(git, root)
        report["registered"] = True
        if any(k in observed for k in ("locked", "prunable", "detached")) or not observed.get("branch", "").startswith("refs/heads/"):
            raise Blocked("registration_locked_prunable_detached_or_unbound")
        if any(probe(admin / marker)[0] != "missing" for marker in MARKERS) or probe(common / "packed-refs.lock")[0] != "missing":
            raise Blocked("git_operation_or_lock_marker_present")
        head = git("rev-parse", "--verify", "HEAD")[1].decode("ascii").strip()
        report["head_matches_expected"] = head == args.expected_head == observed.get("HEAD")
        if not report["head_matches_expected"]:
            raise Blocked("head_mismatch")
        report["head_in_local_origin_main"] = git("merge-base", "--is-ancestor", head, "refs/remotes/origin/main", valid=(0, 1))[0] == 0
        if not report["head_in_local_origin_main"]:
            blockers.append("head_not_merged_into_local_origin_main")
        node = root / TARGET
        report["target_state"] = probe(node)[0]
        if report["target_state"] != "directory":
            raise Blocked("dependency_root_absent_not_directory_or_reparse")
        report["target_tracked_entries"] = sum(bool(x) for x in git("ls-files", "-z", "--", TARGET)[1].split(b"\0"))
        report["target_ignored"] = git("check-ignore", "-q", "--no-index", "--", TARGET + "/", valid=(0, 1))[0] == 0
        if report["target_tracked_entries"] or not report["target_ignored"]:
            raise Blocked("dependency_root_tracked_or_not_ignored")
        if any(probe(root / name)[0] != "missing" for name in OTHER_CONFIG):
            raise Blocked("alternate_dependency_config_or_manager_requires_manual_review")
        manifest, lock = (ordinary_bytes(root / n) for n in (MANIFEST, LOCK))
        report["manifest_git"] = git_blob_match(git, MANIFEST, manifest)
        report["lock_git"] = git_blob_match(git, LOCK, lock)
        report["lock_sha256"] = hashlib.sha256(lock).hexdigest()
        report["lock_sha256_matches_expected"] = report["lock_sha256"] == args.expected_lock_sha256
        if not (all(report["manifest_git"].values()) and all(report["lock_git"].values()) and report["lock_sha256_matches_expected"]):
            raise Blocked("manifest_or_lock_not_exact_tracked_expected_bytes")
        report["scan"], failure = scan_dependencies(node)
        if failure:
            raise Blocked(failure)
        report["npm"] = lock_signals(manifest, lock, ordinary_bytes(node / ".package-lock.json"))
        npm = report["npm"]
        if not (npm["supported_lock_version"] and npm["manifest_specs_match_lock"] and npm["standalone_npm"]) or any(
            npm[k] for k in ("linked_or_local_sources", "non_public_or_unpinned_sources", "installed_keys_not_in_project_lock", "installed_version_disagreements")
        ):
            raise Blocked("lock_or_installed_metadata_requires_manual_review")
        if probe(node)[0] != "directory" or any(probe(admin / marker)[0] != "missing" for marker in MARKERS) or (
            git("rev-parse", "--verify", "HEAD")[1].decode("ascii").strip() != head or
            hashlib.sha256(ordinary_bytes(root / LOCK)).hexdigest() != report["lock_sha256"] or
            ordinary_bytes(root / MANIFEST) != manifest
        ):
            raise Blocked("metadata_changed_during_review")
        report["volume_free_bytes_before"] = shutil.disk_usage(root.anchor).free
    except Blocked as error:
        blockers.append(str(error))
    except subprocess.TimeoutExpired:
        blockers.append("git_read_timed_out")
    except OSError:
        blockers.append("filesystem_or_git_access_failed")
    except (ValueError, KeyError, TypeError, AttributeError):
        blockers.append("invalid_or_unsupported_metadata")
    report["metadata_review"] = "BLOCKED" if blockers else "CONSISTENT_ONLY"
    return report


def hex_value(*lengths):
    def parse(value):
        if len(value) not in lengths or not re.fullmatch(r"[0-9a-fA-F]+", value):
            raise argparse.ArgumentTypeError("expected a full hexadecimal digest")
        return value.lower()
    return parse


def main():
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("--worktree", required=True, help="literal absolute local linked worktree root, not a node_modules path")
    parser.add_argument("--expected-head", required=True, type=hex_value(40, 64))
    parser.add_argument("--expected-lock-sha256", required=True, type=hex_value(64))
    parser.add_argument("--owner-attested", action="store_true", help="operator confirmed exact worktree ownership with the owner")
    parser.add_argument("--approval-recorded", action="store_true", help="separate owner approval is on record privately; not execution permission")
    report = review(parser.parse_args())
    print(json.dumps(report, indent=2))
    return int(bool(report["blockers"]))


if __name__ == "__main__":
    sys.exit(main())
