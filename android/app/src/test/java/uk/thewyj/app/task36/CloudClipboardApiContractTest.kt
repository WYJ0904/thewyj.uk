package uk.thewyj.app.task36

import com.sun.net.httpserver.HttpServer
import org.junit.After
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import uk.thewyj.app.core.network.ApiCall
import java.net.InetSocketAddress

class CloudClipboardApiContractTest {
    private lateinit var server: HttpServer
    private var baseUrl: String = ""
    private val seenMethods = mutableListOf<String>()
    private var seenIdemp = ""
    private var seenPartSha = ""
    private var uploadedPartBytes: ByteArray = ByteArray(0)

    @Before fun setUp() {
        server = HttpServer.create(InetSocketAddress("127.0.0.1", 0), 0)
        server.createContext("/") { ex ->
            val path = ex.requestURI.path
            val method = ex.requestMethod
            seenMethods += "$method $path"
            if (ex.requestHeaders.containsKey("X-Idempotency-Key")) {
                seenIdemp = ex.requestHeaders.getFirst("X-Idempotency-Key")
            }
            if (ex.requestHeaders.containsKey("X-Part-Sha256")) {
                seenPartSha = ex.requestHeaders.getFirst("X-Part-Sha256")
            }
            val bodyBytes = ex.requestBody.readBytes()
            val response: Pair<Int, ByteArray> = when {
                method == "POST" && path == "/api/clipboard/images/init" -> {
                    201 to """{"ok":true,"upload":{"file_id":"att_test_1234567890","part_url":"/api/transfer/uploads/att_test_1234567890/files/att_test_1234567890/parts/{part_number}"}}""".toByteArray()
                }
                method == "PUT" && path == "/api/transfer/uploads/att_test_1234567890/files/att_test_1234567890/parts/1" -> {
                    uploadedPartBytes = bodyBytes
                    201 to """{"ok":true,"part_number":1}""".toByteArray()
                }
                method == "POST" && path == "/api/clipboard/images/att_test_1234567890/complete" -> {
                    200 to """{"ok":true}""".toByteArray()
                }
                method == "POST" && path == "/api/clipboard/items" -> {
                    val reqStr = bodyBytes.toString(Charsets.UTF_8)
                    val isImg = reqStr.contains("\"image\"")
                    val json = """{"ok":true,"item":{"id":"clip_srv_1","item_type":"${if (isImg) "image" else "text"}","content_text":"${if (isImg) "" else "hello"}","attachment_file_id":"${if (isImg) "att_test_1234567890" else ""}","image_name":"pic.png","state":"active","sync_status":"synced_to_cloud","sync_label":"已同步至云端","receipts":[]}}"""
                    201 to json.toByteArray()
                }
                method == "POST" && path == "/api/clipboard/images/att_evil/authorize" -> {
                    200 to """{"ok":true,"download":{"url":"https://evil.example/steal.png"}}""".toByteArray()
                }
                else -> 404 to """{"ok":false}""".toByteArray()
            }
            ex.responseHeaders.add("Content-Type", "application/json")
            ex.sendResponseHeaders(response.first, response.second.size.toLong())
            ex.responseBody.use { it.write(response.second) }
        }
        server.start()
        baseUrl = "http://127.0.0.1:${server.address.port}"
    }

    @After fun tearDown() {
        server.stop(0)
    }

    @Test fun uploadsImageUsingFourStepTask28ContractAndRejectsCrossOriginDownload() {
        val client = CloudClipboardApiClient(baseUrl = baseUrl, tokenProvider = { "tok_test_1" })
        val pngBytes = byteArrayOf(0x89.toByte(), 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A)
        val res = client.uploadImageAndCreateItem(
            bytes = pngBytes,
            fileName = "pic.png",
            mimeType = "image/png",
            width = 10,
            height = 10,
            caption = "",
            clientOpId = "op_img_1",
        )
        assertTrue(res is ApiCall.Success)
        assertEquals("image", (res as ApiCall.Success).value.itemType)
        assertEquals("op_img_1", seenIdemp)
        assertEquals(64, seenPartSha.length)
        assertArrayEquals(pngBytes, uploadedPartBytes)
        assertEquals(
            listOf(
                "POST /api/clipboard/images/init",
                "PUT /api/transfer/uploads/att_test_1234567890/files/att_test_1234567890/parts/1",
                "POST /api/clipboard/images/att_test_1234567890/complete",
                "POST /api/clipboard/items",
            ),
            seenMethods,
        )

        val evilDownload = client.downloadImageBytes("att_evil")
        assertTrue(evilDownload is ApiCall.Failure)
        assertEquals("invalid_download_origin", (evilDownload as ApiCall.Failure).code)
    }
}
