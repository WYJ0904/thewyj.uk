package uk.thewyj.app.task36

import android.content.ClipData
import android.content.ClipboardManager
import android.content.ContentUris
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.content.res.Resources
import android.graphics.Bitmap
import android.graphics.Color
import android.net.Uri
import android.os.PersistableBundle
import android.provider.MediaStore
import android.security.NetworkSecurityPolicy
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalResources
import androidx.compose.ui.test.ComposeTimeoutException
import androidx.compose.ui.test.SemanticsNodeInteraction
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.hasAnyAncestor
import androidx.compose.ui.test.hasScrollToIndexAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.isDialog
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollToNode
import androidx.compose.ui.test.printToString
import androidx.core.content.FileProvider
import androidx.lifecycle.ViewModelProvider
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.json.JSONArray
import org.json.JSONObject
import org.junit.After
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import uk.thewyj.app.MainActivity
import uk.thewyj.app.R
import uk.thewyj.app.core.auth.AccountSnapshot
import uk.thewyj.app.core.web.NavigationDecision
import uk.thewyj.app.core.web.WebRoutePolicy
import uk.thewyj.app.ui.AppViewModel
import uk.thewyj.app.ui.CloudClipboardScreen
import java.io.ByteArrayOutputStream
import java.io.DataInputStream
import java.io.File
import java.io.InputStream
import java.net.InetAddress
import java.net.ServerSocket
import java.net.Socket
import java.net.SocketException
import java.util.Locale
import java.util.UUID
import java.util.concurrent.CopyOnWriteArrayList
import java.util.concurrent.Executors

/** Native Android APIs and Compose UI with an isolated HTTP peer. */
@RunWith(AndroidJUnit4::class)
class CloudClipboardInstrumentedTest {
    @get:Rule
    val composeRule = createEmptyComposeRule()

    private val instrumentation = InstrumentationRegistry.getInstrumentation()
    private val context = instrumentation.targetContext
    private val clipboard = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
    private val store = CloudClipboardLocalStore(context)
    private val account = AccountSnapshot(
        id = "test-clipboard-${UUID.randomUUID()}",
        username = "clipboard-test",
        role = "user",
        membershipLabel = "",
        entitlements = emptySet(),
    )
    private val otherAccountId = "${account.id}-other"
    private val pendingShares = mutableStateOf<List<PendingSharePayload>>(emptyList())
    private val syncPulse = mutableStateOf(0)
    private val notices = CopyOnWriteArrayList<String>()
    private val fixtureFiles = mutableListOf<File>()
    private val savedImageName = "${account.id}.png"
    private var peer: ClipboardPeer? = null
    private var screen: ActivityScenario<ComponentActivity>? = null

    @After fun cleanFixtures() {
        peer?.close()
        store.clearAccountData(account.id)
        store.clearAccountData(otherAccountId)
        fixtureFiles.forEach(File::delete)
        savedImageUri()?.let { context.contentResolver.delete(it, null, null) }
        instrumentation.runOnMainSync {
            if (clipboard.primaryClipDescription?.label?.toString() in setOf(TEST_CLIP_LABEL, "Aeris", "Aeris Cloud Clipboard")) {
                clipboard.clearPrimaryClip()
            }
        }
        screen?.close()
    }

    @Test fun foregroundReadReceiveCopyAndSensitiveProtection() {
        val server = openScreen()
        val localText = "Android 前台剪贴板\n第二行"
        installSystemClip(localText)
        assertTrue(server.items.isEmpty())
        scrollTo("读取系统剪贴板").performClick()
        scrollTo("发送到云端").performClick()
        composeRule.waitUntil(10_000) { "已发送至云剪贴板" in notices }
        assertEquals(localText, server.items.single().getString("content_text"))
        assertEquals("android", server.items.single().getString("source_platform"))
        scrollTo("全部 (1)").assertIsDisplayed()

        val peerText = "Web → Android clipboard"
        server.addWebText("web-clip", peerText)
        scrollTo("刷新").performClick()
        composeRule.waitUntil(10_000) { "web-clip:received" in server.receipts }
        assertEquals(localText, readSystemClip())
        scrollTo(peerText).assertIsDisplayed().performClick()
        composeRule.onNode(hasText("复制") and hasAnyAncestor(isDialog())).performClick()
        composeRule.waitUntil(10_000) { "web-clip:copied" in server.receipts }
        assertEquals(peerText, readSystemClip())
        composeRule.onNodeWithText("关闭").performClick()

        // An OS sensitivity mark must block even ordinary text that has no suspicious pattern.
        val markedText = "OS-marked clipboard fixture"
        installSystemClip(markedText, sensitive = true)
        scrollTo("读取系统剪贴板").performClick()
        scrollTo("确认仍要发送").assertIsDisplayed()
        scrollTo("发送到云端").assertIsNotEnabled()
        assertTrue(server.items.none { it.optString("content_text") == markedText })
        assertTrue(store.loadOutbox(account.id).isEmpty())
    }

    @Test fun systemShareShowsTextLinkAndImageBeforeConfirmationAndSavesImage() {
        val text = "Shared plain text"
        val link = "https://example.invalid/clipboard"
        val png = ByteArrayOutputStream().use { buffer ->
            val bitmap = Bitmap.createBitmap(2, 2, Bitmap.Config.ARGB_8888)
            bitmap.eraseColor(Color.BLUE)
            assertTrue(bitmap.compress(Bitmap.CompressFormat.PNG, 100, buffer))
            bitmap.recycle()
            buffer.toByteArray()
        }
        val file = File(File(context.cacheDir, "clipboard_images").apply { mkdirs() }, savedImageName)
        fixtureFiles += file
        file.writeBytes(png)
        val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file)
        val intents = listOf(
            Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text),
            Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, link),
            Intent(Intent.ACTION_SEND).setType("image/png").putExtra(Intent.EXTRA_STREAM, uri)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION),
        )
        for (intent in intents) {
            intent.setPackage(context.packageName)
            val receiver = context.packageManager.resolveActivity(intent, PackageManager.MATCH_DEFAULT_ONLY)
            assertEquals(MainActivity::class.java.name, receiver?.activityInfo?.name)
            intent.setClass(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        // Exercise a cold delivery and the singleTask activity's subsequent onNewIntent deliveries.
        val shareActivity = instrumentation.startActivitySync(intents.first()) as MainActivity
        val incomingShares = try {
            lateinit var model: AppViewModel
            instrumentation.runOnMainSync {
                model = ViewModelProvider(shareActivity)[AppViewModel::class.java]
            }
            assertEquals(text, model.pendingShares.value.single().text)
            intents.drop(1).forEachIndexed { index, intent ->
                context.startActivity(intent)
                // Enqueue publishes the list first, then the navigation request.
                // Observe both before asserting on the completed delivery.
                composeRule.waitUntil(10_000) {
                    model.pendingShares.value.size == index + 2 &&
                        model.openClipboardRequest.value == index + 2
                }
            }
            assertEquals(intents.size, model.openClipboardRequest.value)
            model.pendingShares.value.reversed()
        } finally {
            instrumentation.runOnMainSync(shareActivity::finish)
            instrumentation.waitForIdleSync()
        }
        val server = openScreen()
        composeRule.runOnIdle { pendingShares.value = incomingShares }
        scrollTo("收到系统分享 · 请确认后再同步").assertIsDisplayed()
        scrollTo(text).assertIsDisplayed()
        assertTrue(server.items.isEmpty())
        scrollTo("确认发送至云剪贴板").performClick()
        composeRule.waitUntil(10_000) { server.items.any { it.optString("content_text") == text } }
        waitForText(link)
        assertTrue(server.items.none { it.optString("content_text") == link })
        scrollTo("确认发送至云剪贴板").performClick()
        composeRule.waitUntil(10_000) { server.items.any { it.optString("content_text") == link } }

        waitForText("确认上传至云剪贴板")
        composeRule.onNodeWithContentDescription("待确认发送的分享图片").assertIsDisplayed()
        assertEquals(null, server.uploadedImage)
        scrollTo("确认上传至云剪贴板").performClick()
        composeRule.waitUntil(10_000) { "图片已安全同步至云剪贴板" in notices }
        assertEquals("image", server.items.first().getString("item_type"))
        assertArrayEquals(png, server.uploadedImage)
        scrollTo("全部 (3)").assertIsDisplayed()
        scrollTo("图片已安全同步至云剪贴板").assertIsDisplayed()

        scrollTo(savedImageName).performClick()
        composeRule.waitUntil(10_000) { server.imageDownloads > 0 }
        composeRule.waitUntil(10_000) {
            composeRule.onAllNodesWithText("正在通过 Task28 私有授权加载图片…").fetchSemanticsNodes().isEmpty()
        }
        composeRule.onNodeWithText("保存").performClick()
        composeRule.waitUntil(10_000) { notices.any { it == "已保存至 Pictures/Aeris/$savedImageName" } }
        val saved = requireNotNull(savedImageUri())
        assertArrayEquals(png, context.contentResolver.openInputStream(saved)?.use { it.readBytes() })
        composeRule.onNodeWithText("复制图片").performClick()
        composeRule.waitUntil(10_000) { "已复制图片内容到系统剪贴板" in notices }
        val copied = requireNotNull(clipboard.primaryClip?.getItemAt(0)?.uri)
        assertArrayEquals(png, context.contentResolver.openInputStream(copied)?.use { it.readBytes() })
        fixtureFiles += File(file.parentFile, requireNotNull(copied.lastPathSegment))
    }

    @Test fun retryableDisconnectReplaysOnlyOwnerOutboxAfterSyncPulse() {
        val server = openScreen()
        val offlineText = "Owner pending while connection is unavailable"
        val otherText = "Other account pending"
        store.enqueueOp(
            otherAccountId,
            ClipboardQueuedOp(
                clientOpId = "other-account-op",
                itemType = "auto",
                contentText = otherText,
                sourceApp = "android_app",
                isSensitive = false,
                confirmSensitive = false,
                state = "queued",
                createdAtIso = "2026-12-11T00:00:00Z",
            ),
        )
        server.disconnect = true
        installSystemClip(offlineText)
        scrollTo("读取系统剪贴板").performClick()
        scrollTo("发送到云端").performClick()
        composeRule.waitUntil(10_000) { notices.any { it.startsWith("网络不可用，已保存至本机待发送队列") } }
        val queued = store.loadOutbox(account.id).single()
        assertEquals(offlineText, queued.contentText)
        assertEquals(otherText, store.loadOutbox(otherAccountId).single().contentText)
        assertTrue(server.items.isEmpty())

        server.disconnect = false
        composeRule.runOnIdle { syncPulse.value++ }
        composeRule.waitUntil(10_000) {
            server.items.any { it.optString("content_text") == offlineText } &&
                store.loadOutbox(account.id).isEmpty()
        }
        assertEquals(queued.clientOpId, server.items.single().getString("client_op_id"))
        assertEquals(listOf(queued.clientOpId), server.idempotencyKeys.toList())
        assertEquals(otherText, store.loadOutbox(otherAccountId).single().contentText)
        assertFalse(store.loadCachedItems(otherAccountId).first.any { it.contentText == offlineText })
        scrollTo(offlineText).assertIsDisplayed()
    }

    @Test fun trilingualClipboardAuthorizationReceiveCopyAndShareFlow() {
        data class LocaleFlow(
            val tag: String,
            val expectedSynced: String,
            val expectedReadBtn: String,
            val expectedSendBtn: String,
            val expectedSentNotice: String,
            val expectedRefreshBtn: String,
            val expectedCopyBtn: String,
            val expectedCopiedNotice: String,
            val expectedCloseBtn: String,
            val expectedShareHeader: String,
            val expectedShareConfirmBtn: String,
        )
        val flows = listOf(
            LocaleFlow(
                tag = "zh-CN",
                expectedSynced = "已同步 · 1 台授权设备",
                expectedReadBtn = "读取系统剪贴板",
                expectedSendBtn = "发送到云端",
                expectedSentNotice = "已发送至云剪贴板",
                expectedRefreshBtn = "刷新",
                expectedCopyBtn = "复制",
                expectedCopiedNotice = "已复制到系统剪贴板",
                expectedCloseBtn = "关闭",
                expectedShareHeader = "收到系统分享 · 请确认后再同步",
                expectedShareConfirmBtn = "确认发送至云剪贴板",
            ),
            LocaleFlow(
                tag = "en",
                expectedSynced = "Synced · Authorized devices: 1",
                expectedReadBtn = "Read clipboard",
                expectedSendBtn = "Send to cloud",
                expectedSentNotice = "Sent to cloud clipboard",
                expectedRefreshBtn = "Refresh",
                expectedCopyBtn = "Copy",
                expectedCopiedNotice = "Copied to clipboard",
                expectedCloseBtn = "Close",
                expectedShareHeader = "Shared content received. Confirm to sync.",
                expectedShareConfirmBtn = "Send to cloud clipboard",
            ),
            LocaleFlow(
                tag = "ja",
                expectedSynced = "同期済み・許可済み端末1台",
                expectedReadBtn = "クリップボードを読み取る",
                expectedSendBtn = "クラウドに送信",
                expectedSentNotice = "クラウドクリップボードに送信しました",
                expectedRefreshBtn = "更新",
                expectedCopyBtn = "コピー",
                expectedCopiedNotice = "クリップボードにコピーしました",
                expectedCloseBtn = "閉じる",
                expectedShareHeader = "共有された内容を受け取りました。同期する前に確認してください。",
                expectedShareConfirmBtn = "クラウドクリップボードに送信",
            ),
        )
        for (flow in flows) {
            val res = localizedResources(flow.tag)
            // Verify resolved locale and resource strings before asserting UI nodes.
            assertEquals(Locale.forLanguageTag(flow.tag).language, res.configuration.locales[0].language)
            assertEquals(flow.expectedSynced, res.getString(R.string.clipboard_synced, 1))
            assertEquals(flow.expectedReadBtn, res.getString(R.string.read_clipboard))
            assertEquals(flow.expectedShareConfirmBtn, res.getString(R.string.confirm_send))

            val server = openScreen(flow.tag, flow.expectedSynced)
            try {
                scrollTo(res.getString(R.string.devices_permissions)).performClick()
                waitForText(res.getString(R.string.devices_title))
                composeRule.onNodeWithText(res.getString(R.string.done)).performClick()

                val clipText = "Trilingual-${flow.tag}-${UUID.randomUUID()}"
                installSystemClip(clipText)
                scrollTo(flow.expectedReadBtn).performClick()
                scrollTo(flow.expectedSendBtn).performClick()
                composeRule.waitUntil(10_000) { flow.expectedSentNotice in notices }

                val peerText = "Peer-${flow.tag}-${UUID.randomUUID()}"
                server.addWebText("web-${flow.tag}", peerText)
                scrollTo(flow.expectedRefreshBtn).performClick()
                composeRule.waitUntil(10_000) { "web-${flow.tag}:received" in server.receipts }
                scrollTo(peerText).assertIsDisplayed().performClick()
                composeRule.onNode(hasText(flow.expectedCopyBtn) and hasAnyAncestor(isDialog())).performClick()
                composeRule.waitUntil(10_000) { flow.expectedCopiedNotice in notices }
                assertEquals(peerText, readSystemClip())
                composeRule.onNodeWithText(flow.expectedCloseBtn).performClick()

                val sharedText = "Share-${flow.tag}-${UUID.randomUUID()}"
                composeRule.runOnIdle {
                    pendingShares.value = listOf(
                        PendingSharePayload(
                            id = "share-${flow.tag}",
                            itemType = "text",
                            text = sharedText,
                            sourceApp = "android_share",
                        ),
                    )
                }
                scrollTo(flow.expectedShareHeader).assertIsDisplayed()
                scrollTo(flow.expectedShareConfirmBtn).performClick()
                composeRule.waitUntil(10_000) { server.items.any { it.optString("content_text") == sharedText } }
            } finally {
                composeRule.runOnIdle { pendingShares.value = emptyList() }
                notices.clear()
                screen?.close()
                screen = null
                peer?.close()
                peer = null
                store.clearAccountData(account.id)
            }
        }
    }

    @Test fun clipboardWebViewRouteUsesTrustedMainFrameAndExposesOnlyOpen() {
        val policy = WebRoutePolicy("https://thewyj.uk")
        assertEquals("/clipboard", policy.spaRoute("https://thewyj.uk/clipboard"))
        assertEquals(NavigationDecision.Clipboard, policy.decide("thewyj://clipboard/open"))
        assertEquals(NavigationDecision.Blocked, policy.decide("thewyj://clipboard/read"))
        assertEquals(NavigationDecision.Blocked, policy.decide("thewyj://clipboard/write"))
        assertTrue(policy.allowsClipboardBridge("https://thewyj.uk/clipboard", isMainFrame = true))
        assertFalse(policy.allowsClipboardBridge("https://thewyj.uk/clipboard", isMainFrame = false))
        assertFalse(policy.allowsClipboardBridge("https://external.invalid/clipboard", isMainFrame = true))
        assertFalse(policy.allowsClipboardBridge("https://thewyj.uk:444/clipboard", isMainFrame = true))
    }

    private fun localizedConfiguration(languageTag: String): Configuration =
        Configuration(context.resources.configuration).apply {
            setLocale(Locale.forLanguageTag(languageTag))
        }

    private fun localizedResources(languageTag: String): Resources =
        context.createConfigurationContext(localizedConfiguration(languageTag)).resources

    private fun openScreen(
        languageTag: String = "zh-CN",
        expectedSyncedText: String = "已同步 · 1 台授权设备",
    ): ClipboardPeer {
        val localizedConfig = localizedConfiguration(languageTag)
        val localizedRes = context.createConfigurationContext(localizedConfig).resources
        // Verify active fixture locale before launching Compose UI assertions.
        assertEquals(Locale.forLanguageTag(languageTag).language, localizedRes.configuration.locales[0].language)
        assertEquals(expectedSyncedText, localizedRes.getString(R.string.clipboard_synced, 1))

        val server = ClipboardPeer().also { peer = it }
        assertTrue(NetworkSecurityPolicy.getInstance().isCleartextTrafficPermitted("127.0.0.1"))
        val api = CloudClipboardApiClient(baseUrl = server.baseUrl, tokenProvider = { TEST_SESSION })
        screen = ActivityScenario.launch(ComponentActivity::class.java).also { scenario ->
            scenario.onActivity { activity ->
                activity.setContent {
                    CompositionLocalProvider(
                        LocalConfiguration provides localizedConfig,
                        LocalResources provides localizedRes,
                    ) {
                        CloudClipboardScreen(
                            account = account,
                            pendingShares = pendingShares.value,
                            syncPulse = syncPulse.value,
                            onDismissShare = { id -> pendingShares.value = pendingShares.value.filterNot { it.id == id } },
                            onNotify = { notices.add(it) },
                            onBack = {},
                            apiClient = api,
                        )
                    }
                }
            }
        }
        // Wait for the Compose screen's actual requests, without warming the HTTP pool with probe requests.
        composeRule.waitUntil(35_000) {
            server.syncReads.containsAll(listOf("GET /api/clipboard/capabilities", "GET /api/clipboard/items"))
        }
        waitForText(expectedSyncedText)
        return server
    }

    private fun scrollTo(text: String): SemanticsNodeInteraction {
        composeRule.onNode(hasScrollToIndexAction()).performScrollToNode(hasText(text))
        return composeRule.onNodeWithText(text)
    }

    private fun waitForText(text: String) {
        try {
            composeRule.waitUntil(10_000) { composeRule.onAllNodesWithText(text).fetchSemanticsNodes().isNotEmpty() }
        } catch (error: ComposeTimeoutException) {
            throw AssertionError("Missing text '$text'. ${composeRule.onRoot().printToString(maxDepth = 4)}", error)
        }
    }

    private fun installSystemClip(text: String, sensitive: Boolean = false) {
        instrumentation.runOnMainSync {
            val clip = ClipData.newPlainText(TEST_CLIP_LABEL, text)
            if (sensitive) {
                clip.description.extras = PersistableBundle().apply {
                    putBoolean("android.content.extra.IS_SENSITIVE", true)
                }
            }
            clipboard.setPrimaryClip(clip)
        }
    }

    private fun readSystemClip(): String? = clipboard.primaryClip?.getItemAt(0)?.coerceToText(context)?.toString()

    private fun savedImageUri(): Uri? {
        val collection = MediaStore.Images.Media.EXTERNAL_CONTENT_URI
        return context.contentResolver.query(
            collection,
            arrayOf(MediaStore.Images.Media._ID),
            "${MediaStore.MediaColumns.DISPLAY_NAME} = ? AND ${MediaStore.MediaColumns.RELATIVE_PATH} = ?",
            arrayOf(savedImageName, "Pictures/Aeris/"),
            null,
        )?.use { rows ->
            if (rows.moveToFirst()) ContentUris.withAppendedId(collection, rows.getLong(0)) else null
        }
    }

    private inner class ClipboardPeer : AutoCloseable {
        private val listener = ServerSocket(0, 8, InetAddress.getByName("127.0.0.1"))
        private val workers = Executors.newFixedThreadPool(2)
        private val acceptor = Thread {
            try {
                while (!listener.isClosed) {
                    val client = listener.accept()
                    workers.execute { client.use(::respond) }
                }
            } catch (error: SocketException) {
                if (!listener.isClosed) throw error
            }
        }.apply { start() }

        val baseUrl = "http://127.0.0.1:${listener.localPort}"
        val items = CopyOnWriteArrayList<JSONObject>()
        val receipts = CopyOnWriteArrayList<String>()
        val idempotencyKeys = CopyOnWriteArrayList<String>()
        val syncReads = CopyOnWriteArrayList<String>()

        @Volatile var disconnect = false
        @Volatile var uploadedImage: ByteArray? = null
            private set
        @Volatile var imageDownloads = 0
            private set

        fun addWebText(id: String, text: String) {
            items.add(0, item(id, "text", text, "web"))
        }

        private fun respond(socket: Socket) {
            if (disconnect) return
            socket.soTimeout = 5_000
            val input = socket.getInputStream().buffered()
            val request = input.asciiLine().split(" ")
            if (request.size < 2) return
            val headers = mutableMapOf<String, String>()
            while (true) {
                val line = input.asciiLine()
                if (line.isBlank()) break
                headers[line.substringBefore(':').lowercase()] = line.substringAfter(':').trim()
            }
            val body = ByteArray(headers["content-length"]?.toInt() ?: 0)
            DataInputStream(input).readFully(body)
            if (headers["x-session-token"] != TEST_SESSION) {
                socket.send(401, """{"ok":false,"code":"authentication_required"}""".toByteArray())
                return
            }
            val route = "${request[0]} ${request[1].substringBefore('?')}"
            var type = "application/json"
            val (status, response) = when (route) {
                "GET /api/clipboard/capabilities" -> {
                    val device = JSONObject()
                        .put("device_key", "android-fixture")
                        .put("platform", "android")
                        .put("current", true)
                        .put("sync_enabled", true)
                    200 to JSONObject().put("current_device", device).put("devices", JSONArray().put(device)).toBytes()
                }
                "GET /api/clipboard/items" -> 200 to JSONObject()
                    .put("items", JSONArray(items.toList()))
                    .put("counts", JSONObject().put("all", items.size))
                    .put("sync_cursor", "test-cursor")
                    .toBytes()
                "POST /api/clipboard/items" -> {
                    val payload = JSONObject(body.toString(Charsets.UTF_8))
                    val text = payload.optString("content_text")
                    val kind = when {
                        payload.getString("item_type") == "image" -> "image"
                        text.startsWith("https://") -> "link"
                        else -> "text"
                    }
                    val op = payload.getString("client_op_id")
                    val created = item("item-$op", kind, text, payload.getString("source_platform"))
                        .put("client_op_id", op)
                    if (kind == "image") {
                        created.put("attachment_file_id", payload.getString("attachment_file_id"))
                            .put("image_mime", "image/png")
                            .put("image_name", savedImageName)
                    }
                    idempotencyKeys.add(headers["x-idempotency-key"].orEmpty())
                    items.add(0, created)
                    201 to JSONObject().put("item", created).toBytes()
                }
                "POST /api/clipboard/images/init" -> 201 to
                    """{"upload":{"file_id":"fixture-image","part_url":"/api/transfer/uploads/fixture-image/files/fixture-image/parts/{part_number}"}}""".toByteArray()
                "PUT /api/transfer/uploads/fixture-image/files/fixture-image/parts/1" -> {
                    uploadedImage = body
                    201 to "{}".toByteArray()
                }
                "POST /api/clipboard/images/fixture-image/complete" -> 200 to "{}".toByteArray()
                "POST /api/clipboard/images/fixture-image/authorize" -> 200 to
                    """{"download":{"url":"/api/clipboard/test-image"}}""".toByteArray()
                "GET /api/clipboard/test-image" -> {
                    type = "image/png"
                    imageDownloads++
                    200 to requireNotNull(uploadedImage)
                }
                "POST /api/clipboard/receipts/ack" -> {
                    val payload = JSONObject(body.toString(Charsets.UTF_8))
                    val ids = payload.getJSONArray("item_ids")
                    val event = payload.getString("event")
                    for (index in 0 until ids.length()) receipts.add("${ids.getString(index)}:$event")
                    200 to "{}".toByteArray()
                }
                else -> 404 to """{"ok":false}""".toByteArray()
            }
            socket.send(status, response, type)
            if (status == 200 && (route == "GET /api/clipboard/capabilities" || route == "GET /api/clipboard/items")) {
                syncReads.addIfAbsent(route)
            }
        }

        private fun item(id: String, kind: String, text: String, platform: String): JSONObject = JSONObject()
            .put("id", id)
            .put("item_type", kind)
            .put("content_text", text)
            .put("content_preview", text)
            .put("source_device_id", if (platform == "web") "web-fixture" else "android-fixture")
            .put("source_platform", platform)
            .put("state", "active")
            .put("sync_status", "synced_to_cloud")

        private fun InputStream.asciiLine(): String = ByteArrayOutputStream().let { bytes ->
            var byte = read()
            while (byte >= 0 && byte != 10) {
                if (byte != 13) bytes.write(byte)
                byte = read()
            }
            bytes.toString("US-ASCII")
        }

        private fun JSONObject.toBytes(): ByteArray = toString().toByteArray(Charsets.UTF_8)

        private fun Socket.send(status: Int, body: ByteArray, contentType: String = "application/json") {
            val head = "HTTP/1.1 $status Fixture\r\nContent-Type: $contentType\r\nContent-Length: ${body.size}\r\nConnection: close\r\n\r\n"
            getOutputStream().use { output ->
                output.write(head.toByteArray(Charsets.US_ASCII))
                output.write(body)
            }
        }

        override fun close() {
            listener.close()
            acceptor.join(5_000)
            workers.shutdownNow()
        }
    }

    private companion object {
        const val TEST_SESSION = "task36-local-instrumentation"
        const val TEST_CLIP_LABEL = "Aeris instrumentation"
    }
}
