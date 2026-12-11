package uk.thewyj.app.task36

import com.sun.net.httpserver.HttpServer
import org.json.JSONArray
import org.json.JSONObject
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import uk.thewyj.app.core.network.ApiCall
import uk.thewyj.app.core.network.ApiFailureKind
import java.net.InetSocketAddress
import java.util.concurrent.LinkedBlockingQueue

/** Exercises the Android HTTP client and payload models against a loopback fixture. */
class CloudClipboardEndToEndTest {
    private lateinit var server: HttpServer
    private lateinit var api: CloudClipboardApiClient
    private val posts = LinkedBlockingQueue<JSONObject>()
    private val text = "Android → Web\n第二行 & 日本語"
    private val sensitiveText = "Marked content from the Web fixture"

    @Before fun startPeer() {
        server = HttpServer.create(InetSocketAddress("127.0.0.1", 0), 0)
        api = CloudClipboardApiClient(baseUrl = "http://127.0.0.1:${server.address.port}", tokenProvider = { "fixture-session" })
        server.createContext("/api/clipboard/items") { request ->
            val (status, response) = when {
                request.requestHeaders.getFirst("X-Session-Token") != "fixture-session" ->
                    401 to JSONObject().put("error", "authentication_required")
                request.requestMethod == "POST" -> {
                    val payload = JSONObject(request.requestBody.bufferedReader(Charsets.UTF_8).use { it.readText() })
                    payload.put("idempotency_header", request.requestHeaders.getFirst("X-Idempotency-Key"))
                    posts.add(payload)
                    201 to JSONObject().put("item", record("android-fixture", payload.getString("content_text")))
                }
                request.requestURI.path == "/api/clipboard/items/sensitive" && request.requestURI.rawQuery == "reveal=1" ->
                    200 to JSONObject().put("item", record("sensitive", sensitiveText).put("is_sensitive", true))
                else -> 200 to JSONObject().put(
                    "items",
                    JSONArray()
                        .put(record("web-fixture", "Web → Android"))
                        .put(record("sensitive", "").put("is_sensitive", true).put("content_masked", true)),
                )
            }
            val bytes = response.toString().toByteArray(Charsets.UTF_8)
            request.responseHeaders.set("Content-Type", "application/json; charset=utf-8")
            request.sendResponseHeaders(status, bytes.size.toLong())
            request.responseBody.use { it.write(bytes) }
        }
        server.start()
    }

    @After fun stopPeer() {
        server.stop(0)
    }

    @Test fun roundTripsUnicodeAndKeepsSensitiveTextOutOfListAndCache() {
        val created = success(api.createTextItem(text, "op-unicode", sourceApp = "android_app"))
        assertEquals(text, created.contentText)
        val sent = posts.remove()
        assertEquals(text, sent.getString("content_text"))
        assertEquals("android", sent.getString("source_platform"))
        assertEquals("op-unicode", sent.getString("client_op_id"))
        assertEquals("op-unicode", sent.getString("idempotency_header"))

        val items = success(api.listItems()).items
        assertEquals("Web → Android", items.first { it.id == "web-fixture" }.contentText)
        val masked = items.first { it.id == "sensitive" }
        assertTrue(masked.isSensitive)
        assertTrue(masked.contentMasked)
        assertEquals("", masked.contentText)

        val revealed = success(api.getItemDetail("sensitive", reveal = true))
        assertEquals(sensitiveText, revealed.contentText)
        assertFalse(revealed.contentMasked)
        val cached = ClipboardItemRecord.fromJson(revealed.toCacheJson())
        assertTrue(cached.contentMasked)
        assertEquals("", cached.contentText)
    }

    @Test fun reportsTransportFailureWithoutTreatingSendAsCommitted() {
        server.stop(0)
        val failed = api.createTextItem(text, "op-disconnect") as ApiCall.Failure
        assertEquals(ApiFailureKind.RETRYABLE, failed.kind)
        assertEquals("network_unavailable", failed.code)
        assertTrue(posts.isEmpty())
    }

    private fun record(id: String, content: String): JSONObject = JSONObject()
        .put("id", id)
        .put("item_type", "text")
        .put("content_text", content)
        .put("state", "active")

    private fun <T> success(call: ApiCall<T>): T {
        assertTrue(call.toString(), call is ApiCall.Success)
        return (call as ApiCall.Success).value
    }
}
