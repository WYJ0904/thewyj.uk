"""Small local Windows fixtures. Never point these tests at a real checkout."""

import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

import review


@unittest.skipUnless(os.name == "nt" and shutil.which("git.exe"), "needs Windows and Git for Windows")
class RetirementReviewTests(unittest.TestCase):
    def git(self, root, *args):
        return subprocess.run(
            ["git.exe", "-C", str(root), "-c", "core.autocrlf=false", "-c", "core.hooksPath=NUL", *args],
            capture_output=True, check=True, timeout=10, env=self.env,
        ).stdout.decode("utf-8").strip()

    def setUp(self):
        self.scratch = tempfile.TemporaryDirectory(prefix="task51-retirement-fixture-")
        self.addCleanup(self.scratch.cleanup)
        base = Path(self.scratch.name)
        self.env = {k: v for k, v in os.environ.items() if not k.upper().startswith("GIT_")}
        self.env.update(GIT_CONFIG_NOSYSTEM="1", GIT_CONFIG_GLOBAL=os.devnull, GIT_TERMINAL_PROMPT="0")
        self.main = base / "main"
        self.main.mkdir()
        self.worktree = base / "fixture-工作区"
        self.git(self.main, "init", "--initial-branch=main")
        (self.main / ".gitignore").write_bytes(b"/node_modules/\n")
        (self.main / "package.json").write_bytes(b'{"name":"fixture","version":"1.0.0","dependencies":{"example":"1.0.0"}}\n')
        package = {"version": "1.0.0", "resolved": "https://registry.npmjs.org/example/-/example-1.0.0.tgz", "integrity":"sha512-fixture"}
        self.installed = {"lockfileVersion": 3, "packages": {"node_modules/example": package}}
        lock = {"lockfileVersion": 3, "packages": {"": {"dependencies": {"example":"1.0.0"}}, **self.installed["packages"]}}
        (self.main / review.LOCK).write_bytes(json.dumps(lock).encode())
        self.git(self.main, "add", ".")
        self.git(self.main, "-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "commit", "-m", "Synthetic input")
        self.head = self.git(self.main, "rev-parse", "HEAD")
        self.git(self.main, "update-ref", "refs/remotes/origin/main", self.head)
        self.git(self.main, "worktree", "add", "-b", "fixture-retired", str(self.worktree), self.head)
        self.node = self.worktree / review.TARGET
        self.node.mkdir()
        (self.node / "example").mkdir()
        self.payload = self.node / "example" / "index.js"
        self.payload.write_bytes(b"synthetic\n")
        (self.node / ".package-lock.json").write_bytes(json.dumps(self.installed).encode())
        self.sha = hashlib.sha256((self.worktree / review.LOCK).read_bytes()).hexdigest()

    def command(self, *extra, worktree=None, sha=None, approvals=True):
        result = subprocess.run([
            sys.executable, "-B", str(Path(review.__file__).resolve()),
            "--worktree", str(worktree or self.worktree), "--expected-head", self.head,
            "--expected-lock-sha256", sha or self.sha,
            *(["--owner-attested", "--approval-recorded"] if approvals else []), *extra,
        ], capture_output=True, timeout=25)
        return result

    def report(self, **kwargs):
        result = self.command(**kwargs)
        self.assertEqual(result.stderr, b"")
        self.assertNotIn(str(self.worktree.name).encode("utf8"), result.stdout)
        data = json.loads(result.stdout)
        self.assertEqual(data["activity"], "UNVERIFIED_NOT_PROBED")
        self.assertEqual(data["decision"], "NO_ACTION_TAKEN_OR_AUTHORIZED")
        self.assertEqual(data["bytes_reclaimed"], 0)
        return result.returncode, data

    def block(self, code, **kwargs):
        status, data = self.report(**kwargs)
        self.assertEqual(status, 1, data)
        self.assertIn(code, data["blockers"], data)
        return data

    def test_consistent_metadata_does_not_mutate_fixture(self):
        root = Path(self.scratch.name)
        def snapshot():
            return {p.relative_to(root): (p.stat().st_mtime_ns, hashlib.sha256(p.read_bytes()).digest())
                    for p in root.rglob("*") if p.is_file()}
        before = snapshot()
        code, data = self.report()
        self.assertEqual(code, 0, data)
        self.assertEqual(data["metadata_review"], "CONSISTENT_ONLY")
        self.assertTrue(data["target_ignored"])
        self.assertEqual(data["target_tracked_entries"], 0)
        self.assertEqual(data["lock_sha256"], self.sha)
        self.assertTrue(data["scan"]["complete"])
        self.assertGreater(data["volume_free_bytes_before"], 0)
        self.assertEqual(before, snapshot())

    def test_approval_and_ownership_are_not_inferred(self):
        data = self.block("owner_and_prior_approval_attestations_required", approvals=False)
        self.assertEqual(data["ownership_and_approval"], "NOT_ATTESTED")

    def test_edited_lock_bytes_are_rejected_even_with_new_expected_hash(self):
        lock = self.worktree / review.LOCK
        lock.write_bytes(lock.read_bytes() + b"\n")
        data = self.block("manifest_or_lock_not_exact_tracked_expected_bytes", sha=hashlib.sha256(lock.read_bytes()).hexdigest())
        self.assertTrue(data["lock_sha256_matches_expected"])
        self.assertFalse(data["lock_git"]["bytes_match_head"])

    def test_wrong_expected_lock_sha_is_rejected(self):
        data = self.block("manifest_or_lock_not_exact_tracked_expected_bytes", sha="0" * 64)
        self.assertTrue(data["lock_git"]["bytes_match_head"])
        self.assertFalse(data["lock_sha256_matches_expected"])

    def test_ignored_directory_can_still_have_tracked_content(self):
        self.git(self.worktree, "add", "-f", "node_modules/example/index.js")
        data = self.block("dependency_root_tracked_or_not_ignored")
        self.assertEqual(data["target_tracked_entries"], 1)

    def test_locked_worktree_is_refused(self):
        self.git(self.main, "worktree", "lock", str(self.worktree))
        self.block("registration_locked_prunable_detached_or_unbound")

    def test_hardlinks_are_blocked(self):
        os.link(self.payload, self.node / "alias.js")
        data = self.block("dependency_tree_contains_hardlink")
        self.assertTrue(data["scan"]["hardlink_encountered"])

    def test_junctions_are_not_traversed(self):
        import _winapi
        outside = Path(self.scratch.name) / "outside"
        outside.mkdir()
        sentinel = outside / "sentinel"
        sentinel.write_bytes(b"private fixture sentinel")
        child = self.node / "link"
        _winapi.CreateJunction(str(outside), str(child))
        self.addCleanup(child.rmdir)
        data = self.block("dependency_tree_contains_reparse")
        self.assertTrue(data["scan"]["reparse_encountered"])
        alias = Path(self.scratch.name) / "worktree-alias"
        _winapi.CreateJunction(str(self.worktree), str(alias))
        self.addCleanup(alias.rmdir)
        self.block("worktree_path_missing_not_directory_or_reparse", worktree=alias)
        self.assertEqual(sentinel.read_bytes(), b"private fixture sentinel")

    def test_budget_fails_closed(self):
        with patch.object(review, "MAX_ENTRIES", 1):
            data, error = review.scan_dependencies(self.node)
        self.assertEqual(error, "dependency_scan_limit_reached")
        self.assertFalse(data["complete"])
        self.assertEqual(data["entries_checked"], 1)

    def test_no_apply_mode_and_no_primary_checkout(self):
        self.assertEqual(self.command("--apply").returncode, 2)
        self.block("only_linked_worktrees_with_ordinary_git_pointer_supported", worktree=self.main)


if __name__ == "__main__":
    unittest.main()
