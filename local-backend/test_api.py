import json
import base64
import hashlib
import hmac
import os
import tempfile
import threading
import time
import unittest
import urllib.error
import urllib.parse
import urllib.request
import uuid
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from unittest import mock


TEMPORARY = tempfile.TemporaryDirectory()
ROOT = Path(TEMPORARY.name)
os.environ["VOCAB_USERS_DB"] = str(ROOT / "data" / "users.sqlite3")
os.environ["VOCAB_USERS_TXT"] = str(ROOT / "users.txt")
PAYMENT_QR_ROOT = ROOT / "payment-qrs"
PAYMENT_QR_ROOT.mkdir(parents=True, exist_ok=True)
os.environ["VOCAB_PAYMENT_QR_DIR"] = str(PAYMENT_QR_ROOT)
TINY_PNG = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="
)
PAYMENT_PLAN_CODES = (
    "trial_single_language",
    "finance_monthly",
    "notification_archive_access",
    "dual_language_monthly",
    "tools_monthly",
    "all_access_monthly",
    "japanese_lifetime",
    "all_access_lifetime",
)
for payment_method in ("wechat", "alipay"):
    for payment_plan_code in PAYMENT_PLAN_CODES:
        (PAYMENT_QR_ROOT / f"{payment_method}_{payment_plan_code}.png").write_bytes(TINY_PNG)

import server  # noqa: E402
from account_store import ADMIN_SECRET  # noqa: E402


def cloud_identity_headers(method, path, user_id, username, secret):
    issued_at = int(time.time())
    request_id = "task12-api-bridge-request-001"
    canonical = "\n".join(
        (
            "wyj-legacy-identity-v1",
            str(issued_at),
            request_id,
            method.upper(),
            path,
            user_id,
            username,
        )
    )
    signature = base64.urlsafe_b64encode(
        hmac.new(secret.encode(), canonical.encode(), hashlib.sha256).digest()
    ).decode("ascii").rstrip("=")
    return {
        "X-WYJ-Proxy": "pages",
        "X-WYJ-Identity-Version": "1",
        "X-WYJ-Identity-User-ID": urllib.parse.quote(user_id),
        "X-WYJ-Identity-Username": urllib.parse.quote(username),
        "X-WYJ-Identity-Issued-At": str(issued_at),
        "X-WYJ-Identity-Request-ID": request_id,
        "X-WYJ-Identity-Signature": signature,
    }


class AccountApiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.httpd = server.VocabServer(("127.0.0.1", 0), server.VocabHandler)
        cls.base = f"http://127.0.0.1:{cls.httpd.server_port}"
        cls.thread = threading.Thread(target=cls.httpd.serve_forever, daemon=True)
        cls.thread.start()
        status, admin = cls.request("POST", "/api/login", {"username": "wyj", "secret": ADMIN_SECRET})
        assert status == 200, admin
        cls.admin_session = admin["session"]

    @classmethod
    def tearDownClass(cls):
        cls.httpd.shutdown()
        cls.httpd.server_close()
        cls.thread.join(timeout=5)
        TEMPORARY.cleanup()

    def setUp(self):
        # Each unittest simulates a fresh client window. Keep rate-limit state local
        # to the scenario so the full suite cannot exhaust a later test's fixture.
        server.REGISTER_ATTEMPTS.clear()
        server.FEEDBACK_REQUESTS.clear()
        server.LEARNING_SYNC_REQUESTS.clear()

    @staticmethod
    def workflow_config(name="API 文本工作流"):
        return {
            "schema_version": 1,
            "id": "wf_apitest0001",
            "name": name,
            "created_at": "2026-08-11T00:00:00Z",
            "updated_at": "2026-08-11T00:00:00Z",
            "steps": [
                {
                    "id": "step_decode0001",
                    "tool_id": "text-encoding",
                    "enabled": True,
                    "config": {"encoding": "utf-8"},
                },
                {
                    "id": "step_dedupe0001",
                    "tool_id": "dedupe-lines",
                    "enabled": True,
                    "config": {},
                },
            ],
        }

    @classmethod
    def request(cls, method, path, payload=None, session="", extra_headers=None):
        headers = {"Content-Type": "application/json"}
        if session:
            headers["X-Session-Token"] = session
        if extra_headers:
            headers.update(extra_headers)
        data = None if payload is None else json.dumps(payload).encode("utf-8")
        request = urllib.request.Request(cls.base + path, data=data, headers=headers, method=method)
        try:
            with urllib.request.urlopen(request, timeout=15) as response:
                return response.status, json.loads(response.read().decode("utf-8"))
        except urllib.error.HTTPError as error:
            return error.code, json.loads(error.read().decode("utf-8"))

    @classmethod
    def request_raw(cls, method, path, payload=None, session=""):
        headers = {"Content-Type": "application/json"}
        if session:
            headers["X-Session-Token"] = session
        data = None if payload is None else json.dumps(payload).encode("utf-8")
        request = urllib.request.Request(cls.base + path, data=data, headers=headers, method=method)
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                return response.status, dict(response.headers.items()), response.read()
        except urllib.error.HTTPError as error:
            return error.code, dict(error.headers.items()), error.read()

    def new_user(self):
        username = "u" + uuid.uuid4().hex[:10]
        status, data = self.request(
            "POST",
            "/api/register",
            {"username": username, "secret": "ABC1234", "confirm_secret": "ABC1234"},
        )
        self.assertEqual(status, 201, data)
        status, login = self.request("POST", "/api/login", {"username": username, "secret": "ABC1234"})
        self.assertEqual(status, 200, login)
        return username, login["account"], login["session"]

    def test_wrong_book_sanitizer_keeps_newest_entries(self):
        source = {
            f"word-{index}": {"wrong_count": index, "correct_answer": f"meaning-{index}"}
            for index in range(server.MAX_WRONG_BOOK_ITEMS + 10)
        }
        cleaned = server.sanitize_wrong_book(source)
        self.assertEqual(len(cleaned), server.MAX_WRONG_BOOK_ITEMS)
        self.assertNotIn("word-0", cleaned)
        self.assertIn(f"word-{server.MAX_WRONG_BOOK_ITEMS + 9}", cleaned)

    def test_japanese_cognate_meaning_accepts_clear_chinese_synonym(self):
        rubric = {
            "language": "日语",
            "gloss": "植物的花",
            "accepted": ["花朵", "花儿", "花卉"],
            "reading": "はな",
        }
        result = server.judge_answer("花", "花", rubric, "strict")
        self.assertTrue(result["correct"], result)

    def test_ollama_ready_result_is_briefly_cached(self):
        response = mock.MagicMock()
        response.status = 200
        opener = mock.MagicMock()
        opener.open.return_value.__enter__.return_value = response
        server.OLLAMA_READY_CACHE.update({"checked_at": 0.0, "value": False})
        with mock.patch("server.urllib.request.build_opener", return_value=opener):
            self.assertTrue(server.ollama_is_ready())
            self.assertTrue(server.ollama_is_ready())
        self.assertEqual(opener.open.call_count, 1)

    def test_registration_rate_limiter_uses_client_address(self):
        handler = mock.MagicMock()
        handler.headers = {}
        handler.client_address = ("203.0.113.7", 12345)
        server.REGISTER_ATTEMPTS.clear()

    def test_rate_limit_key_ignores_spoofed_forwarded_for_without_cloudflare(self):
        handler = mock.MagicMock()
        handler.headers = {"X-Forwarded-For": "198.51.100.99"}
        handler.client_address = ("203.0.113.7", 12345)
        self.assertEqual(server.request_client_key(handler), "203.0.113.7")
        handler.headers = {"CF-Connecting-IP": "198.51.100.10"}
        self.assertEqual(server.request_client_key(handler), "198.51.100.10")
        with mock.patch.object(server, "REGISTER_MAX_ATTEMPTS", 2):
            self.assertFalse(server.register_limited(handler, record=True))
            self.assertTrue(server.register_limited(handler, record=True))
            self.assertTrue(server.register_limited(handler))
        server.REGISTER_ATTEMPTS.clear()

    def test_status_endpoint_handles_concurrent_burst(self):
        with mock.patch("server.ollama_is_ready", return_value=True):
            with ThreadPoolExecutor(max_workers=32) as pool:
                results = list(pool.map(lambda _: self.request("GET", "/api/status"), range(300)))
        self.assertTrue(all(status == 200 and data.get("ok") for status, data in results))
        self.assertTrue(all(data.get("build") == server.APP_BUILD for _, data in results))

    def test_pdf_export_returns_structurally_valid_multilingual_document(self):
        _, _, session = self.new_user()
        wrong_book = {
            f"word-{index}-\u5b66\u6821": {
                "wrong_count": (index % 4) + 1,
                "last_answer": "\u5b66\u6821 / \u304c\u3063\u3053\u3046",
                "correct_answer": "school; \u5b66\u6821",
                "accepted": ["school", "\u5b66\u6821"],
                "last_time": "2026-07-15 17:00:00",
            }
            for index in range(36)
        }
        status, headers, content = self.request_raw(
            "POST",
            "/api/export-pdf",
            {
                "wrongBook": wrong_book,
                "title": "WYJ\u7684\u7f51\u7ad9\u591a\u8bed\u8a00\u9519\u9898\u672c",
                "meta": {
                    "profile": "PDF \u6d4b\u8bd5",
                    "scope": "\u5386\u53f2\u9519\u9898",
                    "language": "japanese",
                    "practice_mode": "dictation",
                    "grading_mode": "strict",
                },
            },
            session,
        )
        self.assertEqual(status, 200)
        self.assertIn("application/pdf", headers.get("Content-Type", ""))
        self.assertIn("attachment;", headers.get("Content-Disposition", ""))
        self.assertTrue(content.startswith(b"%PDF-1.4"))
        self.assertTrue(content.rstrip().endswith(b"%%EOF"))
        self.assertGreater(len(content), 1000)
        xref_offset = int(content.rsplit(b"startxref\n", 1)[1].splitlines()[0])
        self.assertEqual(content[xref_offset:xref_offset + 5], b"xref\n")

    def test_pdf_export_handles_parallel_requests(self):
        _, _, session = self.new_user()
        payload = {
            "wrongBook": {
                f"parallel-{index}-学校": {
                    "wrong_count": index + 1,
                    "last_answer": "がっこう",
                    "correct_answer": "学校; school",
                    "accepted": ["学校", "school"],
                }
                for index in range(8)
            },
            "title": "WYJ的网站并发 PDF 验收",
            "meta": {"language": "japanese", "practice_mode": "dictation"},
        }

        with ThreadPoolExecutor(max_workers=12) as pool:
            results = list(pool.map(
                lambda _: self.request_raw("POST", "/api/export-pdf", payload, session),
                range(24),
            ))

        for status, headers, content in results:
            self.assertEqual(status, 200)
            self.assertIn("application/pdf", headers.get("Content-Type", ""))
            self.assertTrue(content.startswith(b"%PDF-1.4"))
            self.assertTrue(content.rstrip().endswith(b"%%EOF"))

    def test_admin_login_is_strict_and_admin_api_is_protected(self):
        status, _ = self.request("POST", "/api/login", {"username": "WYJ", "secret": ADMIN_SECRET})
        self.assertEqual(status, 403)
        status, users = self.request("GET", "/api/admin/users", session=self.admin_session)
        self.assertEqual(status, 200, users)
        self.assertTrue(any(item["username"] == "wyj" for item in users["users"]))
        _, _, normal_session = self.new_user()
        status, data = self.request("GET", "/api/admin/users", session=normal_session)
        self.assertEqual(status, 403, data)

    def test_admin_user_api_never_exposes_login_secrets(self):
        username, account, _ = self.new_user()
        replacement = "Api-Reset-Secret-789!"
        status, response = self.request(
            "POST",
            "/api/admin/secret",
            {"user_id": account["id"], "secret": replacement},
            self.admin_session,
        )
        self.assertEqual(status, 200, response)
        self.assertNotIn("secret", response)
        status, users = self.request("GET", "/api/admin/users", session=self.admin_session)
        self.assertEqual(status, 200, users)
        target = next(item for item in users["users"] if item["username"] == username)
        self.assertNotIn("secret", target)
        serialized = json.dumps(users, ensure_ascii=False)
        self.assertNotIn("ABC1234", serialized)
        self.assertNotIn(replacement, serialized)

    def test_admin_user_search_is_server_side_paginated_and_literal(self):
        timestamp = "2026-09-01T00:00:00Z"
        rows = []
        for index in range(23):
            suffix = f"{index:02d}"
            rows.append((
                f"task19-search-id-{suffix}",
                f"task19search{suffix}",
                f"task19search{suffix}",
                "test-only-unusable-hash",
                timestamp,
                timestamp,
                timestamp,
            ))
        with server.ACCOUNT_STORE.connect() as connection:
            connection.executemany(
                """
                INSERT INTO users (
                    id, username, username_normalized, secret, role, membership,
                    registered_at, created_at, updated_at
                ) VALUES (?, ?, ?, ?, 'user', 'free', ?, ?, ?)
                """,
                rows,
            )

        first_query = urllib.parse.urlencode({
            "q": "task19search",
            "match": "partial",
            "page": 1,
            "limit": 10,
        })
        status, first_page = self.request(
            "GET", f"/api/admin/users?{first_query}", session=self.admin_session,
        )
        self.assertEqual(status, 200, first_page)
        self.assertEqual(first_page["total"], 23)
        self.assertEqual(len(first_page["users"]), 10)
        self.assertTrue(first_page["has_more"])

        final_query = urllib.parse.urlencode({
            "q": "task19search",
            "match": "partial",
            "page": 3,
            "limit": 10,
        })
        status, final_page = self.request(
            "GET", f"/api/admin/users?{final_query}", session=self.admin_session,
        )
        self.assertEqual(status, 200, final_page)
        self.assertEqual(len(final_page["users"]), 3)
        self.assertFalse(final_page["has_more"])

        exact_query = urllib.parse.urlencode({
            "q": "TASK19SEARCH07",
            "match": "exact",
            "page": 1,
            "limit": 10,
        })
        status, exact = self.request(
            "GET", f"/api/admin/users?{exact_query}", session=self.admin_session,
        )
        self.assertEqual(status, 200, exact)
        self.assertEqual(exact["total"], 1)
        self.assertEqual(exact["users"][0]["id"], "task19-search-id-07")
        serialized = json.dumps(exact, ensure_ascii=False)
        for forbidden in ("test-only-unusable-hash", "secret", "token_digest"):
            self.assertNotIn(forbidden, serialized)

        wildcard_query = urllib.parse.urlencode({"q": "%", "match": "partial"})
        status, wildcard = self.request(
            "GET", f"/api/admin/users?{wildcard_query}", session=self.admin_session,
        )
        self.assertEqual(status, 200, wildcard)
        self.assertEqual(wildcard["total"], 0)

    def test_login_audit_records_network_context_and_is_admin_only(self):
        username = "audit" + uuid.uuid4().hex[:8]
        status, registered = self.request(
            "POST",
            "/api/register",
            {"username": username, "secret": "Audit123", "confirm_secret": "Audit123"},
        )
        self.assertEqual(status, 201, registered)
        headers = {
            "X-WYJ-Proxy": "pages",
            "X-WYJ-Client-IP": "203.0.113.88",
            "X-WYJ-Client-Country": "CN",
            "X-WYJ-Client-Region": "Guangdong",
            "X-WYJ-Client-City": "Shenzhen",
            "User-Agent": "Audit-Browser/1.0",
        }
        status, _ = self.request("POST", "/api/login", {"username": username, "secret": "wrong-value"}, extra_headers=headers)
        self.assertEqual(status, 403)
        status, login = self.request("POST", "/api/login", {"username": username, "secret": "Audit123"}, extra_headers=headers)
        self.assertEqual(status, 200, login)
        status, denied = self.request("GET", "/api/admin/login-logs", session=login["session"])
        self.assertEqual(status, 403, denied)
        status, data = self.request("GET", "/api/admin/login-logs", session=self.admin_session)
        self.assertEqual(status, 200, data)
        matching = [item for item in data["logs"] if item["username"] == username]
        self.assertGreaterEqual(len(matching), 2)
        self.assertTrue(matching[0]["success"])
        self.assertEqual(matching[0]["ip_address"], "203.0.113.88")
        self.assertEqual(matching[0]["city"], "Shenzhen")
        self.assertIn("Audit-Browser/1.0", matching[0]["user_agent"])
        serialized = json.dumps(matching, ensure_ascii=False)
        self.assertNotIn("Audit123", serialized)
        self.assertNotIn("wrong-value", serialized)

    def test_registration_duplicate_case_and_reserved_name(self):
        username, _, _ = self.new_user()
        status, _ = self.request(
            "POST",
            "/api/register",
            {"username": username.upper(), "secret": "SECOND7", "confirm_secret": "SECOND7"},
        )
        self.assertEqual(status, 409)
        status, _ = self.request(
            "POST",
            "/api/register",
            {"username": "WyJ", "secret": "SECOND7", "confirm_secret": "SECOND7"},
        )
        self.assertEqual(status, 409)

    def test_free_account_allows_15_and_blocks_16_server_side(self):
        _, _, session = self.new_user()
        words15 = [f"word{i}" for i in range(15)]
        status, data = self.request(
            "POST", "/api/quiz/start", {"language": "english", "words": words15}, session
        )
        self.assertEqual(status, 200, data)
        self.assertEqual(data["max_words"], 15)
        status, data = self.request(
            "POST", "/api/quiz/start", {"language": "english", "words": words15 + ["word15"]}, session
        )
        self.assertEqual(status, 403, data)
        self.assertEqual(data["code"], "membership_required")

    def test_anonymous_trial_cannot_reach_account_or_member_apis(self):
        requests = (
            ("GET", "/api/tools/access", None),
            ("POST", "/api/tools/recent", {"tool_id": "text-stats"}),
            ("POST", "/api/temporary/text", {"content": "anonymous"}),
            ("POST", "/api/recharge/request", {"plan": "tools_monthly"}),
            (
                "POST",
                "/api/admin/membership/manage",
                {"user_id": "anonymous", "action": "grant", "plan_code": "tools_monthly"},
            ),
            ("POST", "/api/quiz/start", {"language": "english", "words": ["hello"]}),
        )
        for method, path, payload in requests:
            with self.subTest(path=path):
                status, data = self.request(method, path, payload)
                self.assertEqual(status, 401, data)
                self.assertTrue(data.get("error"), data)

    def test_single_language_plan_is_public_and_recharge_requires_a_language(self):
        status, data = self.request("GET", "/api/membership/plans")
        self.assertEqual(status, 200, data)
        plan = next(item for item in data["plans"] if item["code"] == "trial_single_language")
        self.assertEqual(plan["price_cents"], 800)
        self.assertEqual(plan["price"], "8")
        self.assertTrue(plan["purchasable"])
        self.assertNotIn("tools_access", plan["entitlements"])

        _, _, session = self.new_user()
        status, invalid = self.request(
            "POST",
            "/api/recharge/request",
            {"plan": "trial_single_language", "payment_method": "wechat"},
            session,
        )
        self.assertEqual(status, 400, invalid)
        self.assertEqual(invalid["code"], "trial_language_invalid")
        status, created = self.request(
            "POST",
            "/api/recharge/request",
            {
                "plan": "trial_single_language",
                "payment_method": "wechat",
                "trial_language": "english",
            },
            session,
        )
        self.assertEqual(status, 201, created)
        self.assertEqual(created["request"]["amount_cents"], 800)
        self.assertEqual(created["request"]["trial_language"], "english")

    def test_legacy_roadmap_has_no_published_cloud_items(self):
        status, data = self.request("GET", "/api/roadmap")
        self.assertEqual(status, 200, data)
        self.assertEqual(data, {"ok": True, "legacy_only": True, "items": []})

    def test_legacy_temporary_capabilities_selects_non_cloud_transport(self):
        status, data = self.request("GET", "/api/temporary/capabilities")
        self.assertEqual(status, 200, data)
        self.assertTrue(data["ok"])
        self.assertTrue(data["legacy_only"])
        self.assertFalse(data["cloud_upload"])
        self.assertFalse(data["temporary_primary"])
        self.assertEqual(data["limits"]["file_bytes"], 20 * 1024 * 1024)
        self.assertIn("zip", data["file_extensions"])

    def test_ai_vocabulary_suggestion_levels_and_membership_limit(self):
        _, _, session = self.new_user()
        with mock.patch("server.search_vocabulary_sources") as search:
            status, data = self.request(
                "POST",
                "/api/vocabulary/suggest",
                {"language": "english", "level": "middle_1", "count": 16},
                session,
            )
        self.assertEqual(status, 403, data)
        self.assertEqual(data["code"], "membership_required")
        search.assert_not_called()

        source = {
            "online": True,
            "candidates": [],
            "snippets": [{"title": "初一词汇", "description": "school study future careful important"}],
            "sources": [{"title": "课程词汇", "url": "https://example.test/words"}],
        }
        with mock.patch.object(
            server.LOCAL_VOCABULARY_INDEX, "search", return_value=[]
        ), mock.patch.object(
            server.LOCAL_VOCABULARY_INDEX, "accepts_stage", return_value=True
        ), mock.patch("server.search_vocabulary_sources", return_value=source), mock.patch(
            "server.call_ollama",
            return_value=json.dumps({"words": ["school", "study", "future", "careful", "important"]}),
        ):
            status, data = self.request(
                "POST",
                "/api/vocabulary/suggest",
                {"language": "english", "level": "middle_1", "count": 5},
                self.admin_session,
            )
        self.assertEqual(status, 200, data)
        self.assertEqual(data["level_label"], "初中一年级")
        self.assertEqual(len(data["words"]), 5)
        self.assertTrue(data["online"])

        status, data = self.request(
            "POST",
            "/api/vocabulary/suggest",
            {"language": "english", "level": "not-a-level", "count": 5},
            self.admin_session,
        )
        self.assertEqual(status, 400, data)
        self.assertEqual(data["code"], "suggest_level_invalid")

    def test_ai_vocabulary_suggestion_excludes_existing_words(self):
        source = {
            "online": True,
            "candidates": [],
            "snippets": [{"title": "初一词汇", "description": "school study future careful important"}],
            "sources": [{"title": "课程词汇", "url": "https://example.test/words"}],
        }
        responses = [
            json.dumps({"words": ["school", "study", "future"]}),
            json.dumps({"words": ["future", "careful", "important"]}),
        ]
        with mock.patch.object(
            server.LOCAL_VOCABULARY_INDEX, "search", return_value=[]
        ), mock.patch.object(
            server.LOCAL_VOCABULARY_INDEX, "accepts_stage", return_value=True
        ), mock.patch("server.search_vocabulary_sources", return_value=source), mock.patch(
            "server.call_ollama", side_effect=responses
        ):
            status, data = self.request(
                "POST",
                "/api/vocabulary/suggest",
                {
                    "language": "english",
                    "level": "middle_1",
                    "count": 3,
                    "exclude": ["school", "study"],
                },
                self.admin_session,
            )
        self.assertEqual(status, 200, data)
        self.assertEqual(data["words"], ["future", "careful", "important"])
        self.assertNotIn("school", data["words"])
        self.assertNotIn("study", data["words"])

    def test_large_vocabulary_request_is_filled_in_batches(self):
        source = {"online": True, "candidates": [], "readings": {}, "snippets": [], "sources": []}
        pool = [f"word{chr(97 + first)}{chr(97 + second)}" for first in range(8) for second in range(26)]

        def batch(_language, _label, count, _source, exclude=None, batch_index=0):
            excluded = {str(word).casefold() for word in exclude or []}
            available = [word for word in pool if word.casefold() not in excluded]
            return available[:count]

        with mock.patch.object(
            server.LOCAL_VOCABULARY_INDEX, "search", return_value=[]
        ), mock.patch.object(
            server.LOCAL_VOCABULARY_INDEX, "accepts_stage", return_value=True
        ), mock.patch("server.search_vocabulary_sources", return_value=source), mock.patch(
            "server.ai_vocabulary_batch", side_effect=batch
        ) as generate:
            status, data = self.request(
                "POST",
                "/api/vocabulary/suggest",
                {"language": "english", "level": "cet_4", "count": 200},
                self.admin_session,
            )
        self.assertEqual(status, 200, data)
        self.assertEqual(len(data["words"]), 200)
        self.assertEqual(len(set(data["words"])), 200)
        self.assertEqual(generate.call_count, 4)

    def test_japanese_suggestion_stays_inside_online_jlpt_candidates(self):
        candidates = ["食べる", "見る", "行く", "来る", "話す"]
        source = {
            "online": True,
            "candidates": candidates,
            "snippets": [],
            "sources": [{"title": "Jisho JLPT N5", "url": "https://jisho.org/search/%23jlpt-n5"}],
        }
        with mock.patch.object(
            server.LOCAL_VOCABULARY_INDEX, "search", return_value=[]
        ), mock.patch("server.search_vocabulary_sources", return_value=source), mock.patch(
            "server.call_ollama", return_value=json.dumps({"words": ["食べる", "東京", "見る"]})
        ):
            status, data = self.request(
                "POST",
                "/api/vocabulary/suggest",
                {"language": "japanese", "level": "n5", "count": 5},
                self.admin_session,
            )
        self.assertEqual(status, 200, data)
        self.assertEqual(len(data["words"]), 5)
        self.assertEqual(set(data["words"]), set(candidates))

    def test_japanese_suggestion_and_reading_endpoint_return_kana(self):
        source = {
            "online": True,
            "candidates": ["学校", "食べる"],
            "readings": {"学校": "がっこう", "食べる": "たべる"},
            "written_forms": {"学校": "学校", "食べる": "食べる"},
            "snippets": [],
            "sources": [{"title": "Jisho JLPT N5", "url": "https://jisho.org/search/%23jlpt-n5"}],
        }
        with mock.patch.object(
            server.LOCAL_VOCABULARY_INDEX, "search", return_value=[]
        ), mock.patch("server.search_vocabulary_sources", return_value=source), mock.patch(
            "server.call_ollama", return_value=json.dumps({"words": ["学校", "食べる"]})
        ):
            status, data = self.request(
                "POST",
                "/api/vocabulary/suggest",
                {"language": "japanese", "level": "n5", "count": 2},
                self.admin_session,
            )
        self.assertEqual(status, 200, data)
        self.assertEqual(data["readings"], {"学校": "がっこう", "食べる": "たべる"})
        self.assertEqual(data["written_forms"], {"学校": "学校", "食べる": "食べる"})

        status, started = self.request(
            "POST",
            "/api/quiz/start",
            {"language": "japanese", "words": ["学校", "がっこう", "コーヒー"]},
            self.admin_session,
        )
        self.assertEqual(status, 200, started)
        resolved = (
            {"学校": "がっこう", "がっこう": "がっこう", "コーヒー": "コーヒー"},
            {"学校": "学校", "がっこう": "学校", "コーヒー": "コーヒー"},
        )
        with mock.patch("server.resolve_japanese_forms", return_value=resolved):
            status, readings = self.request(
                "POST",
                "/api/japanese/readings",
                {"words": ["学校", "がっこう", "コーヒー"], "quiz_session": started["quiz_session"]},
                self.admin_session,
            )
        self.assertEqual(status, 200, readings)
        self.assertEqual(readings["readings"]["がっこう"], "がっこう")
        self.assertEqual(readings["written_forms"]["がっこう"], "学校")
        self.assertEqual(readings["written_forms"]["コーヒー"], "コーヒー")

        status, denied = self.request(
            "POST",
            "/api/japanese/readings",
            {"words": ["東京"], "quiz_session": started["quiz_session"]},
            self.admin_session,
        )
        self.assertEqual(status, 403, denied)
        self.assertEqual(denied["code"], "word_not_authorized")

    def test_jisho_keeps_common_katakana_without_forcing_rare_kanji(self):
        payload = {
            "data": [
                {
                    "jlpt": ["jlpt-n5"],
                    "japanese": [{"word": "珈琲", "reading": "コーヒー"}],
                },
                {
                    "jlpt": ["jlpt-n5"],
                    "japanese": [{"word": "学校", "reading": "がっこう"}],
                },
            ]
        }
        with mock.patch("server.web_get", return_value=json.dumps(payload).encode("utf-8")):
            candidates, readings, written_forms = server.jisho_level_candidates("n5", 2)
        self.assertEqual(set(candidates), {"コーヒー", "学校"})
        self.assertEqual(readings["コーヒー"], "コーヒー")
        self.assertEqual(written_forms["コーヒー"], "コーヒー")

    def test_jisho_exact_lookup_adds_common_kanji_for_hiragana_input(self):
        payload = {
            "data": [
                {
                    "is_common": True,
                    "japanese": [{"word": "水", "reading": "みず"}],
                    "senses": [{"tags": []}],
                }
            ]
        }
        with server.STATE_LOCK:
            server.JAPANESE_FORM_CACHE.clear()
        with mock.patch("server.web_get", return_value=json.dumps(payload).encode("utf-8")), mock.patch(
            "server.ai_japanese_form_batch"
        ) as ai:
            readings, written_forms = server.resolve_japanese_forms(["みず"])
        self.assertEqual(readings["みず"], "みず")
        self.assertEqual(written_forms["みず"], "水")
        ai.assert_not_called()

    def test_jisho_exact_lookup_keeps_katakana_without_network_or_ai(self):
        with server.STATE_LOCK:
            server.JAPANESE_FORM_CACHE.clear()
        with mock.patch("server.web_get") as web, mock.patch("server.ai_japanese_form_batch") as ai:
            readings, written_forms = server.resolve_japanese_forms(["コーヒー"])
        self.assertEqual(readings["コーヒー"], "コーヒー")
        self.assertEqual(written_forms["コーヒー"], "コーヒー")
        web.assert_not_called()
        ai.assert_not_called()

    def test_ai_resolves_kanji_and_kana_inputs_without_manual_pairs(self):
        response = {
            "readings": {
                "学校": "がっこう",
                "がっこう": "がっこう",
                "テレビ": "テレビ",
            },
            "written_forms": {
                "学校": "学校",
                "がっこう": "学校",
                "テレビ": "テレビ",
            },
        }
        with mock.patch("server.call_ollama", return_value=json.dumps(response, ensure_ascii=False)):
            readings, written_forms = server.ai_japanese_form_batch(["学校", "がっこう", "テレビ"])
        self.assertEqual(readings["学校"], "がっこう")
        self.assertEqual(written_forms["がっこう"], "学校")
        self.assertEqual(written_forms["テレビ"], "テレビ")

    def test_ai_rechecks_hiragana_that_was_copied_as_written_form(self):
        first = {
            "readings": {"みず": "みず"},
            "written_forms": {"みず": "みず"},
        }
        corrected = {"written_forms": {"みず": "水"}}
        with mock.patch(
            "server.call_ollama",
            side_effect=[json.dumps(first, ensure_ascii=False), json.dumps(corrected, ensure_ascii=False)],
        ) as ollama:
            readings, written_forms = server.ai_japanese_form_batch(["みず"])
        self.assertEqual(readings["みず"], "みず")
        self.assertEqual(written_forms["みず"], "水")
        self.assertEqual(ollama.call_count, 2)

    def test_vocabulary_source_cache_refetches_for_larger_japanese_request(self):
        first = ["一", "二", "三", "四", "五"]
        larger = first + ["六", "七", "八", "九", "十"]
        with server.STATE_LOCK:
            server.VOCABULARY_SOURCE_CACHE.clear()
        with mock.patch("server.jisho_level_candidates", side_effect=[first, larger]) as jisho:
            small = server.search_vocabulary_sources("japanese", "n5", 5)
            cached = server.search_vocabulary_sources("japanese", "n5", 5)
            expanded = server.search_vocabulary_sources("japanese", "n5", 10)
        self.assertEqual(small["candidates"], first)
        self.assertEqual(cached["candidates"], first)
        self.assertEqual(expanded["candidates"], larger)
        self.assertEqual(jisho.call_count, 2)
        with server.STATE_LOCK:
            server.VOCABULARY_SOURCE_CACHE.clear()

    def test_logout_invalidates_persistent_session(self):
        _, _, session = self.new_user()
        status, data = self.request("POST", "/api/logout", {}, session)
        self.assertEqual(status, 200, data)
        status, _ = self.request("GET", "/api/me", session=session)
        self.assertEqual(status, 401)

    def test_cloud_identity_bridge_replaces_legacy_session_when_cloud_is_primary(self):
        username, account, legacy_session = self.new_user()
        bridge_secret = "task12-api-bridge-secret-0123456789"
        headers = cloud_identity_headers(
            "GET", "/api/me", account["id"], username, bridge_secret
        )
        with mock.patch.dict(
            os.environ,
            {
                "VOCAB_LEGACY_IDENTITY_BRIDGE_SECRET": bridge_secret,
                "VOCAB_CLOUD_ACCOUNT_PRIMARY": "true",
            },
        ):
            status, _ = self.request("GET", "/api/me", session=legacy_session)
            self.assertEqual(status, 401)
            status, bridged = self.request("GET", "/api/me", extra_headers=headers)
            self.assertEqual(status, 200, bridged)
            self.assertEqual(bridged["account"]["id"], account["id"])
            status, blocked = self.request(
                "POST", "/api/login", {"username": username, "secret": "ABC1234"}
            )
            self.assertEqual(status, 409, blocked)
            self.assertEqual(blocked["code"], "cloud_account_primary")

    def test_task12_secret_verifier_requires_signed_identity_and_rejects_plaintext(self):
        username, account, _ = self.new_user()
        bridge_secret = "task12-secret-verifier-bridge-0123456789"
        path = "/api/internal/task12/verify-secret"
        headers = cloud_identity_headers("POST", path, account["id"], username, bridge_secret)
        with mock.patch.dict(
            os.environ,
            {"VOCAB_LEGACY_IDENTITY_BRIDGE_SECRET": bridge_secret},
        ):
            status, verified = self.request(
                "POST", path, {"secret": "ABC1234"}, extra_headers=headers
            )
            self.assertEqual(status, 200, verified)
            self.assertTrue(verified["valid"])
            self.assertNotIn("ABC1234", json.dumps(verified))

            status, rejected = self.request(
                "POST", path, {"secret": "wrong-secret"}, extra_headers=headers
            )
            self.assertEqual(status, 200, rejected)
            self.assertFalse(rejected["valid"])

            status, unsigned = self.request("POST", path, {"secret": "ABC1234"})
            self.assertEqual(status, 403, unsigned)
            self.assertEqual(unsigned["code"], "identity_assertion_invalid")

            tampered = dict(headers)
            tampered["X-WYJ-Identity-Signature"] = "tampered"
            status, invalid = self.request(
                "POST", path, {"secret": "ABC1234"}, extra_headers=tampered
            )
            self.assertEqual(status, 403, invalid)

            plaintext_username, plaintext_account, _ = self.new_user()
            with server.ACCOUNT_STORE.connect() as connection:
                connection.execute(
                    "UPDATE users SET secret = ? WHERE id = ?",
                    ("legacy-plaintext-must-not-verify", plaintext_account["id"]),
                )
            plaintext_headers = cloud_identity_headers(
                "POST", path, plaintext_account["id"], plaintext_username, bridge_secret
            )
            status, plaintext = self.request(
                "POST",
                path,
                {"secret": "legacy-plaintext-must-not-verify"},
                extra_headers=plaintext_headers,
            )
            self.assertEqual(status, 200, plaintext)
            self.assertFalse(plaintext["valid"])

    def test_ai_unavailable_is_retryable_service_unavailable(self):
        _, _, session = self.new_user()
        status, started = self.request(
            "POST", "/api/quiz/start", {"language": "english", "words": ["apple"]}, session
        )
        self.assertEqual(status, 200, started)
        with mock.patch("server.ai_build_rubric", side_effect=server.AiUnavailable("AI timeout")):
            status, data = self.request(
                "POST",
                "/api/rubric",
                {"word": "apple", "quiz_session": started["quiz_session"]},
                session,
            )
        self.assertEqual(status, 503, data)
        self.assertTrue(data["retryable"])

    def test_trial_language_and_immediate_downgrade(self):
        _, account, session = self.new_user()
        status, data = self.request(
            "POST",
            "/api/admin/membership",
            {"user_id": account["id"], "membership": "trial_single_language", "trial_language": "english"},
            self.admin_session,
        )
        self.assertEqual(status, 200, data)
        words = [f"word{i}" for i in range(16)]
        status, _ = self.request("POST", "/api/quiz/start", {"language": "english", "words": words}, session)
        self.assertEqual(status, 200)
        status, _ = self.request("POST", "/api/quiz/start", {"language": "japanese", "words": words}, session)
        self.assertEqual(status, 403)
        status, _ = self.request(
            "POST", "/api/admin/membership", {"user_id": account["id"], "membership": "free"}, self.admin_session
        )
        self.assertEqual(status, 200)
        status, me = self.request("GET", "/api/me", session=session)
        self.assertEqual(status, 200, me)
        self.assertEqual(me["account"]["membership"], "free")

    def test_ban_secret_change_delete_and_txt_sync(self):
        username, account, session = self.new_user()
        status, _ = self.request(
            "POST", "/api/admin/ban", {"user_id": account["id"], "banned": True}, self.admin_session
        )
        self.assertEqual(status, 200)
        status, _ = self.request("GET", "/api/me", session=session)
        self.assertEqual(status, 401)
        status, _ = self.request("POST", "/api/login", {"username": username, "secret": "ABC1234"})
        self.assertEqual(status, 403)
        self.request("POST", "/api/admin/ban", {"user_id": account["id"], "banned": False}, self.admin_session)
        _, login = self.request("POST", "/api/login", {"username": username, "secret": "ABC1234"})
        session = login["session"]
        status, _ = self.request(
            "POST", "/api/admin/secret", {"user_id": account["id"], "secret": "NEW7890"}, self.admin_session
        )
        self.assertEqual(status, 200)
        status, _ = self.request("GET", "/api/me", session=session)
        self.assertEqual(status, 401)
        status, login = self.request("POST", "/api/login", {"username": username, "secret": "NEW7890"})
        self.assertEqual(status, 200)
        status, _ = self.request(
            "POST", "/api/account/delete", {"secret": "NEW7890"}, login["session"]
        )
        self.assertEqual(status, 200)
        text = (ROOT / "users.txt").read_text(encoding="utf-8")
        self.assertNotIn(f"username={username}", text)

    def test_recharge_requires_manual_admin_processing_and_deduplicates(self):
        _, account, session = self.new_user()
        payload = {"plan": "all_access_monthly", "payment_method": "wechat"}
        status, first = self.request("POST", "/api/recharge/request", payload, session)
        self.assertEqual(status, 201, first)
        status, second = self.request("POST", "/api/recharge/request", payload, session)
        self.assertEqual(status, 200, second)
        self.assertFalse(second["created"])
        status, me = self.request("GET", "/api/me", session=session)
        self.assertEqual(me["account"]["membership"], "free")
        status, processed = self.request(
            "POST",
            "/api/admin/recharge/process",
            {"request_id": first["request"]["id"], "action": "approve"},
            self.admin_session,
        )
        self.assertEqual(status, 409, processed)
        self.assertEqual(processed["code"], "request_already_processed")
        status, confirmed = self.request(
            "POST",
            "/api/recharge/confirm",
            {"request_id": first["request"]["id"]},
            session,
        )
        self.assertEqual(status, 200, confirmed)
        status, processed = self.request(
            "POST",
            "/api/admin/recharge/process",
            {"request_id": first["request"]["id"], "action": "approve"},
            self.admin_session,
        )
        self.assertEqual(status, 200, processed)
        status, me = self.request("GET", "/api/me", session=session)
        self.assertEqual(me["account"]["membership"], "monthly")
        status, tools = self.request("GET", "/api/tools/access", session=session)
        self.assertEqual(status, 200, tools)
        self.assertTrue(tools["account"]["tools_access"])

    def test_wechat_and_alipay_orders_restore_before_user_confirmation(self):
        for method in ("wechat", "alipay"):
            with self.subTest(method=method):
                _, _, session = self.new_user()
                status, created = self.request(
                    "POST",
                    "/api/recharge/request",
                    {"plan": "tools_monthly", "payment_method": method},
                    session,
                )
                self.assertEqual(status, 201, created)
                order = created["request"]
                self.assertEqual(order["payment_method"], method)
                self.assertEqual(order["status"], "pending_payment")
                self.assertEqual(order["user_confirmed_at"], "")

                status, mine = self.request("GET", "/api/recharge/mine", session=session)
                self.assertEqual(status, 200, mine)
                restored = next(item for item in mine["requests"] if item["id"] == order["id"])
                self.assertEqual(restored["payment_method"], method)
                self.assertEqual(restored["status"], "pending_payment")
                self.assertEqual(
                    restored["qr_resource_id"],
                    f"qr-v1:{method}:tools_monthly",
                )

                status, confirmed = self.request(
                    "POST",
                    "/api/recharge/confirm",
                    {"request_id": order["id"]},
                    session,
                )
                self.assertEqual(status, 200, confirmed)
                self.assertEqual(confirmed["request"]["payment_method"], method)
                self.assertEqual(confirmed["request"]["status"], "user_paid")

    def test_admin_self_protection(self):
        status, admin = self.request("GET", "/api/me", session=self.admin_session)
        admin_id = admin["account"]["id"]
        paths = (
            ("/api/admin/ban", {"user_id": admin_id, "banned": True}),
            ("/api/admin/delete-user", {"user_id": admin_id}),
            ("/api/admin/membership", {"user_id": admin_id, "membership": "free"}),
            ("/api/admin/secret", {"user_id": admin_id, "secret": "NEW"}),
        )
        for path, payload in paths:
            status, data = self.request("POST", path, payload, self.admin_session)
            self.assertEqual(status, 403, data)

    def test_membership_catalog_prices_and_order_confirmation(self):
        status, plans = self.request("GET", "/api/membership/plans")
        self.assertEqual(status, 200, plans)
        by_code = {item["code"]: item for item in plans["plans"]}
        self.assertEqual(by_code["trial_single_language"]["price_cents"], 800)
        self.assertEqual(by_code["finance_monthly"]["price_cents"], 800)
        self.assertEqual(by_code["finance_monthly"]["name"], "财务会员")
        self.assertEqual(by_code["notification_archive_access"]["price_cents"], 800)
        self.assertEqual(by_code["notification_archive_access"]["name"], "通知保存")
        self.assertEqual(by_code["tools_monthly"]["price_cents"], 2000)
        self.assertEqual(by_code["dual_language_monthly"]["price_cents"], 2000)
        self.assertEqual(by_code["dual_language_monthly"]["name"], "双语言包月")
        self.assertEqual(by_code["all_access_monthly"]["price_cents"], 3000)
        self.assertEqual(by_code["japanese_lifetime"]["price_cents"], 7000)
        self.assertEqual(by_code["japanese_lifetime"]["name"], "双语言双项永久会员")
        self.assertEqual(by_code["all_access_lifetime"]["price_cents"], 10000)
        self.assertIn("tools_access", by_code["tools_monthly"]["entitlements"])
        self.assertNotIn("language_all_access", by_code["tools_monthly"]["entitlements"])
        self.assertIn("language_all_access", by_code["dual_language_monthly"]["entitlements"])
        self.assertNotIn("tools_access", by_code["dual_language_monthly"]["entitlements"])
        self.assertIn("language_japanese_access", by_code["japanese_lifetime"]["entitlements"])
        self.assertIn("language_english_access", by_code["japanese_lifetime"]["entitlements"])
        self.assertIn("language_all_access", by_code["japanese_lifetime"]["entitlements"])
        self.assertNotIn("tools_access", by_code["japanese_lifetime"]["entitlements"])
        self.assertEqual(by_code["finance_monthly"]["entitlements"], ["finance_access"])
        self.assertEqual(by_code["notification_archive_access"]["entitlements"], ["notification_archive_access"])
        self.assertIn("notification_archive_access", by_code["all_access_monthly"]["entitlements"])
        self.assertIn("notification_archive_access", by_code["all_access_lifetime"]["entitlements"])
        self.assertNotIn("dual_language_lifetime", by_code)
        self.assertEqual(
            {item["code"] for item in plans["payment_methods"]},
            {"wechat", "alipay"},
        )
        self.assertEqual(
            set(by_code),
            {
                "trial_single_language",
                "finance_monthly",
                "notification_archive_access",
                "tools_monthly",
                "dual_language_monthly",
                "all_access_monthly",
                "japanese_lifetime",
                "all_access_lifetime",
            },
        )

        status, rejected = self.request(
            "POST",
            "/api/recharge/request",
            {"plan": "dual_language_lifetime", "payment_method": "wechat"},
            self.new_user()[2],
        )
        self.assertEqual(status, 400, rejected)
        self.assertEqual(rejected["code"], "plan_retired")
        self.assertIn("已停止销售", rejected["error"])

        _, _, session = self.new_user()
        status, order = self.request(
            "POST",
            "/api/recharge/request",
            {"plan": "all_access_lifetime", "payment_method": "alipay"},
            session,
        )
        self.assertEqual(status, 201, order)
        self.assertEqual(order["request"]["amount_cents"], 10000)
        self.assertRegex(order["request"]["order_number"], r"^WYJ-\d{8}-[A-F0-9]{8}$")
        status, confirmed = self.request(
            "POST", "/api/recharge/confirm", {"request_id": order["request"]["id"]}, session
        )
        self.assertEqual(status, 200, confirmed)
        self.assertEqual(confirmed["request"]["status"], "user_paid")
        status, legacy = self.request("POST", "/api/recharge/request", {"plan": "monthly"}, session)
        self.assertEqual(status, 400, legacy)
        self.assertEqual(legacy["code"], "plan_invalid")

    def test_admin_api_rejects_new_hidden_memberships(self):
        _, account, _session = self.new_user()
        for action in ("grant", "extend"):
            status, rejected = self.request(
                "POST",
                "/api/admin/membership/manage",
                {
                    "user_id": account["id"],
                    "action": action,
                    "plan_code": "dual_language_lifetime",
                },
                self.admin_session,
            )
            self.assertEqual(status, 400, rejected)
            self.assertEqual(rejected["code"], "plan_retired")

        status, users = self.request("GET", "/api/admin/users", session=self.admin_session)
        self.assertEqual(status, 200, users)
        target = next(item for item in users["users"] if item["id"] == account["id"])
        self.assertEqual(target["memberships"], [])

    def test_payment_order_uses_server_locked_snapshots_and_public_fields(self):
        _, _, session = self.new_user()
        status, invalid = self.request(
            "POST",
            "/api/recharge/request",
            {"plan": "all_access_monthly", "payment_method": "cash"},
            session,
        )
        self.assertEqual(status, 400, invalid)
        self.assertEqual(invalid["code"], "payment_method_invalid")

        status, created = self.request(
            "POST",
            "/api/recharge/request",
            {
                "plan": "all_access_monthly",
                "payment_method": "wechat",
                "amount_cents": 1,
                "currency": "USD",
                "plan_name": "tampered",
                "qr_resource_id": "../../private.png",
                "contact": "attacker-controlled",
            },
            session,
        )
        self.assertEqual(status, 201, created)
        order = created["request"]
        self.assertEqual(order["amount_cents"], 3000)
        self.assertEqual(order["currency"], "CNY")
        self.assertEqual(order["payment_method"], "wechat")
        self.assertEqual(
            order["qr_resource_id"],
            "qr-v1:wechat:all_access_monthly",
        )
        serialized = json.dumps(order, ensure_ascii=False)
        for forbidden in (
            "contact",
            "attacker-controlled",
            "../../",
            str(PAYMENT_QR_ROOT),
            "private.png",
        ):
            self.assertNotIn(forbidden, serialized)

    def test_payment_qr_is_authenticated_owned_status_gated_and_private(self):
        _, _, session = self.new_user()
        _, _, other_session = self.new_user()
        status, created = self.request(
            "POST",
            "/api/recharge/request",
            {"plan": "tools_monthly", "payment_method": "alipay"},
            session,
        )
        self.assertEqual(status, 201, created)
        request_id = created["request"]["id"]
        qr_path = f"/api/recharge/qr?request_id={request_id}"

        status, _headers, _body = self.request_raw("GET", qr_path)
        self.assertEqual(status, 401)
        status, _headers, _body = self.request_raw(
            "GET", qr_path, session=other_session
        )
        self.assertEqual(status, 404)

        status, headers, body = self.request_raw("GET", qr_path, session=session)
        self.assertEqual(status, 200)
        normalized_headers = {key.lower(): value for key, value in headers.items()}
        self.assertEqual(normalized_headers["content-type"], "image/png")
        self.assertIn("private", normalized_headers["cache-control"])
        self.assertIn("no-store", normalized_headers["cache-control"])
        self.assertEqual(normalized_headers["pragma"], "no-cache")
        self.assertEqual(
            normalized_headers["cross-origin-resource-policy"],
            "same-origin",
        )
        self.assertTrue(body.startswith(b"\x89PNG\r\n\x1a\n"))

        status, _confirmed = self.request(
            "POST",
            "/api/recharge/confirm",
            {"request_id": request_id},
            session,
        )
        self.assertEqual(status, 200)
        status, _headers, body = self.request_raw("GET", qr_path, session=session)
        self.assertEqual(status, 200)
        self.assertTrue(body.startswith(b"\x89PNG\r\n\x1a\n"))
        status, _processed = self.request(
            "POST",
            "/api/admin/recharge/process",
            {"request_id": request_id, "action": "reject", "admin_note": "test"},
            self.admin_session,
        )
        self.assertEqual(status, 200)
        status, _headers, body = self.request_raw("GET", qr_path, session=session)
        self.assertEqual(status, 409)
        self.assertEqual(json.loads(body.decode("utf-8"))["code"], "payment_qr_status_invalid")

    def test_payment_method_change_requires_pending_order_cancellation(self):
        _, _, session = self.new_user()
        status, first = self.request(
            "POST",
            "/api/recharge/request",
            {"plan": "dual_language_monthly", "payment_method": "wechat"},
            session,
        )
        self.assertEqual(status, 201, first)
        status, conflict = self.request(
            "POST",
            "/api/recharge/request",
            {"plan": "dual_language_monthly", "payment_method": "alipay"},
            session,
        )
        self.assertEqual(status, 409, conflict)
        self.assertEqual(conflict["code"], "payment_order_conflict")
        status, cancelled = self.request(
            "POST",
            "/api/recharge/cancel",
            {"request_id": first["request"]["id"]},
            session,
        )
        self.assertEqual(status, 200, cancelled)
        self.assertEqual(cancelled["request"]["status"], "cancelled")
        status, replacement = self.request(
            "POST",
            "/api/recharge/request",
            {"plan": "dual_language_monthly", "payment_method": "alipay"},
            session,
        )
        self.assertEqual(status, 201, replacement)
        self.assertNotEqual(first["request"]["id"], replacement["request"]["id"])

    def test_qr_resource_mismatch_is_rejected_without_path_disclosure(self):
        _, _, session = self.new_user()
        status, created = self.request(
            "POST",
            "/api/recharge/request",
            {"plan": "all_access_lifetime", "payment_method": "wechat"},
            session,
        )
        self.assertEqual(status, 201, created)
        request_id = created["request"]["id"]
        with server.ACCOUNT_STORE.connect() as connection:
            connection.execute(
                "UPDATE payment_requests SET qr_resource_id = ? WHERE id = ?",
                ("qr-v1:wechat:tools_monthly", request_id),
            )
        status, _headers, body = self.request_raw(
            "GET",
            f"/api/recharge/qr?request_id={request_id}",
            session=session,
        )
        self.assertEqual(status, 409)
        error = json.loads(body.decode("utf-8"))
        self.assertEqual(error["code"], "payment_qr_mismatch")
        self.assertNotIn(str(PAYMENT_QR_ROOT), json.dumps(error, ensure_ascii=False))

    def test_local_search_query_never_calls_network_or_ollama(self):
        with mock.patch("server.search_vocabulary_sources") as online, mock.patch(
            "server.call_ollama"
        ) as ollama:
            status, data = self.request(
                "POST",
                "/api/vocabulary/suggest",
                {
                    "language": "english",
                    "level": "primary_3",
                    "query": "apples",
                    "count": 5,
                },
                self.admin_session,
            )
        self.assertEqual(status, 200, data)
        self.assertEqual(data["selection_source"], "local")
        self.assertFalse(data["online"])
        self.assertEqual(data["words"][0], "apple")
        self.assertEqual(data["matches"][0]["match_type"], "morphology")
        online.assert_not_called()
        ollama.assert_not_called()

    def test_tools_access_uses_merged_server_entitlements(self):
        _, account, session = self.new_user()
        status, denied = self.request("GET", "/api/tools/access", session=session)
        self.assertEqual(status, 403, denied)

        status, _ = self.request(
            "POST",
            "/api/admin/membership/manage",
            {"user_id": account["id"], "action": "grant", "plan_code": "japanese_lifetime"},
            self.admin_session,
        )
        self.assertEqual(status, 200)
        status, _ = self.request("GET", "/api/tools/access", session=session)
        self.assertEqual(status, 403)

        status, granted = self.request(
            "POST",
            "/api/admin/membership/manage",
            {"user_id": account["id"], "action": "grant", "plan_code": "all_access_monthly"},
            self.admin_session,
        )
        self.assertEqual(status, 200, granted)
        status, access = self.request("GET", "/api/tools/access", session=session)
        self.assertEqual(status, 200, access)
        self.assertTrue(access["account"]["tools_access"])

        status, _ = self.request(
            "POST", "/api/tools/favorite", {"tool_id": "json-format", "favorite": True, "pinned": True}, session
        )
        self.assertEqual(status, 200)
        status, _ = self.request("POST", "/api/tools/recent", {"tool_id": "json-format"}, session)
        self.assertEqual(status, 200)
        status, preferences = self.request("GET", "/api/tools/preferences", session=session)
        self.assertEqual(status, 200, preferences)
        self.assertEqual(preferences["favorites"][0]["tool_id"], "json-format")
        self.assertEqual(preferences["recent"][0]["tool_id"], "json-format")

        status, _ = self.request(
            "POST",
            "/api/admin/membership/manage",
            {"user_id": account["id"], "action": "cancel", "plan_code": "all_access_monthly"},
            self.admin_session,
        )
        self.assertEqual(status, 200)
        status, me = self.request("GET", "/api/me", session=session)
        self.assertIn("language_japanese_access", me["account"]["entitlements"])
        self.assertNotIn("tools_access", me["account"]["entitlements"])
        status, _ = self.request("GET", "/api/tools/access", session=session)
        self.assertEqual(status, 403)

    def test_workflow_cloud_configs_require_server_entitlements_and_valid_schema(self):
        _, account, session = self.new_user()
        workflow = self.workflow_config()
        request = {"tool_id": "workflow", "name": workflow["name"], "config": workflow}

        status, denied = self.request("POST", "/api/tools/config/save", request, session)
        self.assertEqual(status, 403, denied)

        status, granted = self.request(
            "POST",
            "/api/admin/membership/manage",
            {"user_id": account["id"], "action": "grant", "plan_code": "tools_monthly"},
            self.admin_session,
        )
        self.assertEqual(status, 200, granted)
        status, saved = self.request("POST", "/api/tools/config/save", request, session)
        self.assertEqual(status, 200, saved)
        config_id = saved["id"]

        status, preferences = self.request("GET", "/api/tools/preferences", session=session)
        self.assertEqual(status, 200, preferences)
        stored = next(item for item in preferences["configs"] if item["id"] == config_id)
        self.assertEqual(stored["tool_id"], "workflow")
        self.assertEqual(stored["config"], workflow)

        invalid = self.workflow_config("伪造权限工作流")
        invalid["entitlements"] = ["tools_batch_access"]
        status, rejected = self.request(
            "POST",
            "/api/tools/config/save",
            {"tool_id": "workflow", "name": invalid["name"], "config": invalid},
            session,
        )
        self.assertEqual(status, 400, rejected)
        self.assertEqual(rejected["code"], "workflow_fields_invalid")

        status, override = self.request(
            "POST",
            "/api/admin/entitlement",
            {
                "user_id": account["id"],
                "entitlement": "save_tool_config",
                "allowed": False,
                "note": "workflow permission regression",
            },
            self.admin_session,
        )
        self.assertEqual(status, 200, override)
        status, denied = self.request("POST", "/api/tools/config/save", request, session)
        self.assertEqual(status, 403, denied)
        status, denied = self.request(
            "POST", "/api/tools/config/delete", {"id": config_id}, session
        )
        self.assertEqual(status, 403, denied)

        status, _ = self.request(
            "POST",
            "/api/admin/entitlement",
            {"user_id": account["id"], "entitlement": "save_tool_config", "allowed": None},
            self.admin_session,
        )
        self.assertEqual(status, 200)
        status, deleted = self.request(
            "POST", "/api/tools/config/delete", {"id": config_id}, session
        )
        self.assertEqual(status, 200, deleted)
        status, preferences = self.request("GET", "/api/tools/preferences", session=session)
        self.assertFalse(any(item["id"] == config_id for item in preferences["configs"]))

    def test_new_twenty_cny_monthly_plans_are_enforced_by_api(self):
        _, account, session = self.new_user()
        words = [f"word{index}" for index in range(16)]
        status, granted = self.request(
            "POST",
            "/api/admin/membership/manage",
            {"user_id": account["id"], "action": "grant", "plan_code": "tools_monthly"},
            self.admin_session,
        )
        self.assertEqual(status, 200, granted)
        status, _ = self.request("GET", "/api/tools/access", session=session)
        self.assertEqual(status, 200)
        status, denied = self.request("POST", "/api/quiz/start", {"language": "english", "words": words}, session)
        self.assertEqual(status, 403, denied)

        self.request(
            "POST",
            "/api/admin/membership/manage",
            {"user_id": account["id"], "action": "cancel", "plan_code": "tools_monthly"},
            self.admin_session,
        )
        status, granted = self.request(
            "POST",
            "/api/admin/membership/manage",
            {"user_id": account["id"], "action": "grant", "plan_code": "dual_language_monthly"},
            self.admin_session,
        )
        self.assertEqual(status, 200, granted)
        status, _ = self.request("POST", "/api/quiz/start", {"language": "english", "words": words}, session)
        self.assertEqual(status, 200)
        status, _ = self.request("POST", "/api/quiz/start", {"language": "japanese", "words": words}, session)
        self.assertEqual(status, 200)
        status, denied = self.request("GET", "/api/tools/access", session=session)
        self.assertEqual(status, 403, denied)

    def test_own_secret_change_rejects_mismatched_confirmation(self):
        username, _account, session = self.new_user()
        status, data = self.request(
            "POST",
            "/api/account/secret",
            {"current_secret": "ABC1234", "new_secret": "Changed123", "confirm_secret": "Different123"},
            session,
        )
        self.assertEqual(status, 400, data)
        self.assertEqual(data["code"], "secret_mismatch")
        status, _ = self.request("POST", "/api/login", {"username": username, "secret": "ABC1234"})
        self.assertEqual(status, 200)

    def test_tool_history_handles_concurrent_writes(self):
        _, account, session = self.new_user()
        status, _ = self.request(
            "POST",
            "/api/admin/membership/manage",
            {"user_id": account["id"], "action": "grant", "plan_code": "all_access_lifetime"},
            self.admin_session,
        )
        self.assertEqual(status, 200)

        with ThreadPoolExecutor(max_workers=24) as pool:
            results = list(
                pool.map(
                    lambda index: self.request(
                        "POST", "/api/tools/recent", {"tool_id": f"stress-tool-{index}"}, session
                    ),
                    range(200),
                )
            )

        self.assertTrue(all(status == 200 for status, _data in results), results)
        status, preferences = self.request("GET", "/api/tools/preferences", session=session)
        self.assertEqual(status, 200, preferences)
        self.assertEqual(len(preferences["recent"]), 30)

    def test_temporary_text_file_clipboard_and_room_lifecycle(self):
        _, account, session = self.new_user()
        status, _ = self.request(
            "POST",
            "/api/admin/membership/manage",
            {"user_id": account["id"], "action": "grant", "plan_code": "all_access_lifetime"},
            self.admin_session,
        )
        self.assertEqual(status, 200)

        status, created = self.request(
            "POST",
            "/api/temporary/text",
            {"content": "临时内容", "password": "secret", "minutes": 5, "max_views": 2, "destroy_after_read": True},
            session,
        )
        self.assertEqual(status, 201, created)
        share_id = created["share"]["id"]
        status, _ = self.request("POST", "/api/share/text/read", {"id": share_id, "password": "wrong"})
        self.assertEqual(status, 403)
        status, opened = self.request("POST", "/api/share/text/read", {"id": share_id, "password": "secret"})
        self.assertEqual(status, 200, opened)
        self.assertEqual(opened["share"]["content"], "临时内容")
        status, _ = self.request("POST", "/api/share/text/read", {"id": share_id, "password": "secret"})
        self.assertEqual(status, 404)

        encoded = base64.b64encode(b"safe file").decode("ascii")
        status, file_created = self.request(
            "POST",
            "/api/temporary/file",
            {"file_name": "../../safe.txt", "mime_type": "text/plain", "base64": encoded, "minutes": 5, "max_downloads": 1},
            session,
        )
        self.assertEqual(status, 201, file_created)
        status, file_opened = self.request(
            "POST", "/api/share/file/read", {"id": file_created["file"]["id"]}
        )
        self.assertEqual(status, 200, file_opened)
        self.assertEqual(file_opened["file"]["file_name"], "safe.txt")
        self.assertEqual(base64.b64decode(file_opened["file"]["base64"]), b"safe file")

        status, rejected_file = self.request(
            "POST",
            "/api/temporary/file",
            {
                "file_name": "fake.png",
                "mime_type": "image/png",
                "base64": base64.b64encode(b"not a png").decode("ascii"),
                "minutes": 5,
            },
            session,
        )
        self.assertEqual(status, 400, rejected_file)
        self.assertEqual(rejected_file["code"], "file_signature_invalid")

        status, clipboard = self.request(
            "POST", "/api/temporary/clipboard", {"content": "跨设备", "minutes": 5, "destroy_after_read": True}, session
        )
        self.assertEqual(status, 201, clipboard)
        self.assertRegex(clipboard["clipboard"]["code"], r"^\d{6}$")
        status, clip_read = self.request(
            "POST", "/api/share/clipboard/read", {"code": clipboard["clipboard"]["code"]}
        )
        self.assertEqual(status, 200, clip_read)
        self.assertEqual(clip_read["clipboard"]["content"], "跨设备")

        status, room = self.request(
            "POST", "/api/temporary/room", {"password": "room-pass", "minutes": 5, "max_messages": 3}, session
        )
        self.assertEqual(status, 201, room)
        room_id = room["room"]["id"]
        status, posted = self.request(
            "POST", "/api/share/room/post", {"id": room_id, "password": "room-pass", "author": "访客", "message": "你好"}
        )
        self.assertEqual(status, 201, posted)
        self.assertEqual(posted["room"]["messages"][0]["message"], "你好")

    def test_temporary_file_twenty_megabyte_round_trip_and_limit(self):
        _, account, session = self.new_user()
        status, _ = self.request(
            "POST",
            "/api/admin/membership/manage",
            {"user_id": account["id"], "action": "grant", "plan_code": "all_access_lifetime"},
            self.admin_session,
        )
        self.assertEqual(status, 200)
        content = (b"WYJ-20MB\n" * ((20 * 1024 * 1024) // 9 + 1))[: 20 * 1024 * 1024]
        status, created = self.request(
            "POST",
            "/api/temporary/file",
            {
                "file_name": "twenty-megabytes.txt",
                "mime_type": "text/plain",
                "base64": base64.b64encode(content).decode("ascii"),
                "minutes": 5,
                "max_downloads": 2,
            },
            session,
        )
        self.assertEqual(status, 201, created)
        self.assertEqual(created["file"]["size_bytes"], len(content))
        status, opened = self.request("POST", "/api/share/file/read", {"id": created["file"]["id"]})
        self.assertEqual(status, 200, opened)
        restored = base64.b64decode(opened["file"]["base64"])
        self.assertEqual(len(restored), 20 * 1024 * 1024)
        self.assertEqual(restored[:64], content[:64])
        self.assertEqual(restored[-64:], content[-64:])
        with self.assertRaises(server.AccountError) as raised:
            server.TEMPORARY_STORE.validate_file(
                "too-large.txt", "text/plain", b"x" * (20 * 1024 * 1024 + 1)
            )
        self.assertEqual(raised.exception.code, "file_too_large")

    def test_large_json_allowance_is_scoped_to_temporary_file_uploads(self):
        status, response = self.request(
            "POST",
            "/api/login",
            {"username": "x" * (server.MAX_JSON_BYTES + 1), "secret": "not-used"},
        )
        self.assertEqual(status, 413, response)
        self.assertLess(server.MAX_JSON_BYTES, server.MAX_TEMP_FILE_JSON_BYTES)

    def test_temporary_room_two_clients_keep_unique_ordered_messages(self):
        _, account, session = self.new_user()
        status, _ = self.request(
            "POST",
            "/api/admin/membership/manage",
            {"user_id": account["id"], "action": "grant", "plan_code": "all_access_lifetime"},
            self.admin_session,
        )
        self.assertEqual(status, 200)
        status, created = self.request(
            "POST", "/api/temporary/room", {"password": "two-clients", "minutes": 5, "max_messages": 60}, session
        )
        self.assertEqual(status, 201, created)
        room_id = created["room"]["id"]
        expected = [f"{author}-{index:02d}" for index in range(12) for author in ("甲", "乙")]

        def post_message(message):
            return self.request(
                "POST",
                "/api/share/room/post",
                {"id": room_id, "password": "two-clients", "author": message[0], "message": message},
            )

        with ThreadPoolExecutor(max_workers=8) as pool:
            results = list(pool.map(post_message, expected))
        self.assertTrue(all(status == 201 for status, _ in results), results)
        status, opened = self.request(
            "POST", "/api/share/room/read", {"id": room_id, "password": "two-clients"}
        )
        self.assertEqual(status, 200, opened)
        messages = opened["room"]["messages"]
        self.assertEqual(len(messages), len(expected))
        self.assertEqual({message["message"] for message in messages}, set(expected))
        self.assertEqual(len({message["id"] for message in messages}), len(messages))
        timestamps = [message["created_at"] for message in messages]
        self.assertEqual(timestamps, sorted(timestamps))

    def test_feedback_api_is_private_and_feature_votes_are_anonymous(self):
        first_name, _, first_session = self.new_user()
        _, _, second_session = self.new_user()
        payload = {
            "type": "feature_suggestion",
            "title": "API feedback board",
            "content": "Add a compact filter to the feedback board.",
            "route": "/select",
            "tool_id": "",
            "app_version": "2026.08.11",
            "browser_info": "TestBrowser/1.0",
            "error_code": "",
        }
        status, anonymous = self.request("POST", "/api/feedback", payload)
        self.assertEqual(status, 401, anonymous)
        status, created = self.request("POST", "/api/feedback", payload, first_session)
        self.assertEqual(status, 201, created)
        feedback_id = created["feedback"]["id"]

        status, first_items = self.request("GET", "/api/feedback/mine", session=first_session)
        self.assertEqual(status, 200, first_items)
        self.assertEqual([item["id"] for item in first_items["feedback"]], [feedback_id])
        status, second_items = self.request("GET", "/api/feedback/mine", session=second_session)
        self.assertEqual(status, 200, second_items)
        self.assertEqual(second_items["feedback"], [])
        status, forbidden = self.request("GET", "/api/admin/feedback", session=first_session)
        self.assertEqual(status, 403, forbidden)

        status, admin_items = self.request(
            "GET",
            "/api/admin/feedback?query=API%20feedback&type=feature_suggestion&status=pending",
            session=self.admin_session,
        )
        self.assertEqual(status, 200, admin_items)
        item = next(entry for entry in admin_items["feedback"] if entry["id"] == feedback_id)
        self.assertEqual(item["username"], first_name)
        status, updated = self.request(
            "POST",
            "/api/admin/feedback/update",
            {
                "feedback_id": feedback_id,
                "action": "update",
                "status": "accepted",
                "admin_note": "Accepted by API regression test",
            },
            self.admin_session,
        )
        self.assertEqual(status, 200, updated)

        status, voting = self.request("GET", "/api/feedback/voting", session=second_session)
        self.assertEqual(status, 200, voting)
        suggestion = next(entry for entry in voting["suggestions"] if entry["id"] == feedback_id)
        self.assertNotIn("content", suggestion)
        self.assertNotIn("username", suggestion)
        for _ in range(2):
            status, voted = self.request(
                "POST",
                "/api/feedback/vote",
                {"feedback_id": feedback_id, "voted": True},
                second_session,
            )
            self.assertEqual(status, 200, voted)
            self.assertEqual(voted["suggestion"]["vote_count"], 1)
            self.assertTrue(voted["suggestion"]["voted"])
        status, cancelled = self.request(
            "POST",
            "/api/feedback/vote",
            {"feedback_id": feedback_id, "voted": False},
            second_session,
        )
        self.assertEqual(status, 200, cancelled)
        self.assertEqual(cancelled["suggestion"]["vote_count"], 0)
        self.assertFalse(cancelled["suggestion"]["voted"])
        status, extra_vote_field = self.request(
            "POST",
            "/api/feedback/vote",
            {"feedback_id": feedback_id, "voted": True, "content": "must not be accepted"},
            second_session,
        )
        self.assertEqual(status, 400, extra_vote_field)
        self.assertEqual(extra_vote_field["code"], "feedback_vote_fields_forbidden")

        status, audits = self.request("GET", "/api/admin/audit", session=self.admin_session)
        self.assertEqual(status, 200, audits)
        self.assertTrue(any(entry["action"] == "feedback_update" for entry in audits["logs"]))

    def test_feedback_api_rejects_sensitive_fields_and_rate_limits_submissions(self):
        _, _, session = self.new_user()
        status, forbidden = self.request(
            "POST",
            "/api/feedback",
            {
                "type": "other",
                "title": "Forbidden field",
                "content": "This payload must be rejected.",
                "payment_info": "not allowed",
            },
            session,
        )
        self.assertEqual(status, 400, forbidden)
        self.assertEqual(forbidden["code"], "feedback_fields_forbidden")
        status, sensitive = self.request(
            "POST",
            "/api/feedback",
            {
                "type": "account_issue",
                "title": "Sensitive value",
                "content": "token=VerySensitiveToken123",
            },
            session,
        )
        self.assertEqual(status, 400, sensitive)
        self.assertEqual(sensitive["code"], "feedback_sensitive_data")

        server.FEEDBACK_REQUESTS.clear()
        try:
            with mock.patch.object(server, "FEEDBACK_SUBMIT_MAX_REQUESTS", 2):
                for index in range(2):
                    status, created = self.request(
                        "POST",
                        "/api/feedback",
                        {
                            "type": "other",
                            "title": f"Rate test {index}",
                            "content": "A bounded feedback submission.",
                        },
                        session,
                    )
                    self.assertEqual(status, 201, created)
                status, limited = self.request(
                    "POST",
                    "/api/feedback",
                    {
                        "type": "other",
                        "title": "Rate test blocked",
                        "content": "This request should be rate limited.",
                    },
                    session,
                )
                self.assertEqual(status, 429, limited)
                self.assertEqual(limited["code"], "feedback_rate_limited")
        finally:
            server.FEEDBACK_REQUESTS.clear()

    def test_cross_origin_post_is_rejected(self):
        status, data = self.request(
            "POST",
            "/api/login",
            {"username": "nobody", "secret": "bad"},
            extra_headers={"Origin": "https://evil.example"},
        )
        self.assertEqual(status, 403, data)
        self.assertEqual(data["code"], "origin_forbidden")

    def test_learning_sync_api_requires_session_and_isolates_users(self):
        _, _, first_session = self.new_user()
        _, _, second_session = self.new_user()
        record_id = "v1|history|cHJvZmls|cm91bmQtYXBp"
        payload = {
            "schema_version": 1,
            "client_id": "client-api-first",
            "client_version": "api-test",
            "since_version": 0,
            "changes": [{
                "data_type": "test_history",
                "record_id": record_id,
                "payload": {"id": "round-api", "total": 5, "correct": 4},
                "updated_at": "2026-08-11T00:00:00Z",
                "deleted": False,
                "base_server_version": 0,
            }],
        }
        status, unauthenticated = self.request("POST", "/api/learning/sync", payload)
        self.assertEqual(status, 401, unauthenticated)
        status, synced = self.request("POST", "/api/learning/sync", payload, first_session)
        self.assertEqual(status, 200, synced)
        self.assertEqual(synced["results"][0]["record_id"], record_id)
        status, isolated = self.request(
            "POST",
            "/api/learning/sync",
            {**payload, "client_id": "client-api-second", "changes": []},
            second_session,
        )
        self.assertEqual(status, 200, isolated)
        self.assertEqual(isolated["changes"], [])
        self.assertEqual(isolated["server_version"], 0)

    def test_learning_sync_api_validates_fields_sizes_and_rate(self):
        _, _, session = self.new_user()
        base = {
            "schema_version": 1,
            "client_id": "client-api-limits",
            "client_version": "api-test",
            "since_version": 0,
            "changes": [],
        }
        status, forbidden = self.request(
            "POST",
            "/api/learning/sync",
            {**base, "session": "must-not-be-accepted"},
            session,
        )
        self.assertEqual(status, 400, forbidden)
        self.assertEqual(forbidden["code"], "learning_sync_fields_forbidden")

        server.LEARNING_SYNC_REQUESTS.clear()
        oversized = {
            **base,
            "changes": [{
                "data_type": "learning_config",
                "record_id": "v1|config|bGFyZ2U",
                "payload": {"text": "x" * 120_001},
                "updated_at": "2026-08-11T00:00:00Z",
                "deleted": False,
                "base_server_version": 0,
            }],
        }
        status, too_large = self.request("POST", "/api/learning/sync", oversized, session)
        self.assertEqual(status, 413, too_large)
        self.assertEqual(too_large["code"], "learning_sync_record_too_large")

        server.LEARNING_SYNC_REQUESTS.clear()
        try:
            with mock.patch.object(server, "LEARNING_SYNC_MAX_REQUESTS", 2):
                for _ in range(2):
                    status, result = self.request("POST", "/api/learning/sync", base, session)
                    self.assertEqual(status, 200, result)
                status, limited = self.request("POST", "/api/learning/sync", base, session)
                self.assertEqual(status, 429, limited)
                self.assertEqual(limited["code"], "learning_sync_rate_limited")
        finally:
            server.LEARNING_SYNC_REQUESTS.clear()


if __name__ == "__main__":
    unittest.main()
