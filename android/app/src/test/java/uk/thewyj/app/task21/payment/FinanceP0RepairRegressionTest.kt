package uk.thewyj.app.task21.payment

import android.app.Application
import android.view.accessibility.AccessibilityEvent
import androidx.room.Room
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import uk.thewyj.app.core.permission.PermissionDecisions
import uk.thewyj.app.finance.CurrencyRuntimePreferences
import uk.thewyj.app.task21.CaptureTrace
import uk.thewyj.app.task21.FinanceDirection
import uk.thewyj.app.task21.IngestResponse
import uk.thewyj.app.task21.LocalNotificationArchive
import uk.thewyj.app.task21.NotificationArchiveSink
import uk.thewyj.app.task21.NotificationCaptureCoordinator
import uk.thewyj.app.task21.NotificationCaptureInput
import uk.thewyj.app.task21.NotificationIngestTransport
import uk.thewyj.app.task21.NotificationOfflineQueue
import uk.thewyj.app.task21.OfflineNotificationQueue
import uk.thewyj.app.task21.ParseStatus
import uk.thewyj.app.task21.StructuredNotificationEvent
import uk.thewyj.app.task21.screenshot.ScreenshotArchiveOutcome
import uk.thewyj.app.task21.ScreenshotMediaEvent
import uk.thewyj.app.task21.store.NotificationDatabase
import uk.thewyj.app.task21.store.RoomNotificationStore
import uk.thewyj.app.task21.store.RoomPaymentRecognitionStore
import java.io.File
import java.util.UUID

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = Application::class)
class FinanceP0RepairRegressionTest {
    private val zh get() = context.createConfigurationContext(android.content.res.Configuration(context.resources.configuration).apply { setLocale(java.util.Locale.SIMPLIFIED_CHINESE) }).resources
    private val context get() = RuntimeEnvironment.getApplication()
    private val notifier = object : PaymentStatusNotifier {
        override fun notify(message: PaymentStatusNotificationMessage) = true
        override fun cancel(notificationId: Int) = Unit
    }

    @Test
    fun basicWechatAndBankNotificationsWithDefaultCnyAutoBookWithoutOrderId() {
        val db = Room.inMemoryDatabaseBuilder(context, NotificationDatabase::class.java).allowMainThreadQueries().build()
        val dir = File(context.cacheDir, "p0-autobook-${UUID.randomUUID()}").apply { mkdirs() }
        try {
            val owner = "p0-cny-owner"
            CurrencyRuntimePreferences.save(context, owner, "CNY")
            val store = RoomPaymentRecognitionStore(db)
            val archiveStore = RoomNotificationStore(db)
            val archive = object : NotificationArchiveSink {
                override fun store(accountId: String, input: NotificationCaptureInput, parsed: StructuredNotificationEvent?) = true
                override fun markRemoved(accountId: String, input: NotificationCaptureInput) = Unit
                override fun storeMediaStoreScreenshot(accountId: String, event: ScreenshotMediaEvent) = ScreenshotArchiveOutcome.SKIPPED
                override fun markFinanceOutcome(accountId: String, sourceEventId: String, state: String, transactionId: String) =
                    archiveStore.markFinanceOutcome(accountId, sourceEventId, state, transactionId)
                override fun recognitionSourceEventIds(accountId: String, sourceEventId: String) =
                    archiveStore.recognitionSourceEventIds(accountId, sourceEventId)
            }
            val hook = AndroidPaymentRecognitionHook(context, archive, store, testing = true, notifierOverride = notifier)
            val queue = OfflineNotificationQueue(File(dir, "queue.jsonl"))
            val coordinator = NotificationCaptureCoordinator(
                archiveFor = { LocalNotificationArchive.inDirectory(dir, it) },
                queueFor = { queue },
                transport = object : NotificationIngestTransport {
                    override fun post(path: String, sessionToken: String, body: String) = IngestResponse(false, 503, "{}")
                },
                account = { NotificationCaptureCoordinator.CaptureAccount(owner, "device-p0", "token-p0", true, true) },
                archiveSink = archive,
                paymentHook = hook,
                paymentLifecycleRegistry = AndroidPaymentNotificationLifecycleRegistry(context),
            )

            // 1) Basic WeChat payment without providerReference and without MessagingStyle
            coordinator.onNotification(
                NotificationCaptureInput(
                    sourcePackage = "com.tencent.mm",
                    notificationKey = "p0-wechat-basic",
                    notificationId = 101,
                    title = "微信支付",
                    text = "已支付¥34.00",
                    postTime = 1_791_024_978_000L,
                    receivedAtMs = 1_791_024_978_000L,
                )
            )
            // 2) Basic bank notification with card tail + timestamp and bare amount under CNY default
            coordinator.onNotification(
                NotificationCaptureInput(
                    sourcePackage = "com.icbc",
                    notificationKey = "p0-icbc-basic",
                    notificationId = 102,
                    title = "中国工商银行",
                    text = "您尾号8848卡12月02日14:32消费已扣款34.50",
                    postTime = 1_791_024_988_000L,
                    receivedAtMs = 1_791_024_988_000L,
                )
            )
            // 3) Explicit foreign currency must NOT be overwritten by default CNY
            coordinator.onNotification(
                NotificationCaptureInput(
                    sourcePackage = "com.eg.android.AlipayGphone",
                    notificationKey = "p0-usd-explicit",
                    notificationId = 103,
                    title = "支付宝",
                    text = "付款成功 USD 50.00",
                    postTime = 1_791_024_998_000L,
                    receivedAtMs = 1_791_024_998_000L,
                )
            )
            // 4) Failed/incomplete notification must NOT auto-book
            coordinator.onNotification(
                NotificationCaptureInput(
                    sourcePackage = "com.tencent.mm",
                    notificationKey = "p0-failed",
                    notificationId = 104,
                    title = "微信支付",
                    text = "付款失败 ¥88.00",
                    postTime = 1_791_025_008_000L,
                    receivedAtMs = 1_791_025_008_000L,
                )
            )

            val bookings = store.localBookings(owner).sortedBy { it.createdAtMs }
            val allRecs = listOf("p0-wechat-basic", "p0-icbc-basic", "p0-usd-explicit", "p0-failed")
                .map { key -> key to store.recognitionBySourceEvent(owner, "notification#$key|101|")?.state }
            val pendingRecs = store.recognitionsByState(owner, PaymentVerificationCenter.ATTENTION_STATES + listOf("FINANCE_RECORDED"))
            assertEquals("bookings=$bookings pendingRecs=$pendingRecs all=$allRecs", 3, bookings.size)
            assertEquals(listOf("CNY", "CNY", "USD"), bookings.map { it.currency })
            assertEquals(listOf(3400L, 3450L, 5000L), bookings.map { it.amountMinor })
            assertTrue(bookings.all { it.syncState == "pending" })
            val queuedRequests = queue.peekRequests()
            assertTrue(queuedRequests.size >= 3)
            val ingestedPayloads = queuedRequests
                .filter { it.path == OfflineNotificationQueue.INGEST_PATH }
                .map { JSONObject(it.body).getJSONArray("operations").getJSONObject(0).getJSONObject("payload") }
            assertEquals(3, ingestedPayloads.count { it.getString("parse_status") == "parsed" })
            assertEquals(1, ingestedPayloads.count { it.getString("parse_status") == "candidate" })
        } finally {
            dir.deleteRecursively()
            db.close()
        }
    }

    @Test
    fun unresolvedAndPendingRecordsQueueAndBackfillToCloudWithoutResurrection() {
        val db = Room.inMemoryDatabaseBuilder(context, NotificationDatabase::class.java).allowMainThreadQueries().build()
        val dir = context.filesDir
        val accountId = "p0-backfill-${UUID.randomUUID()}"
        val queue = NotificationOfflineQueue.inDirectory(dir, accountId)
        try {
            val store = RoomPaymentRecognitionStore(db)
            val archiveStore = RoomNotificationStore(db)
            // Pending recognition with unknown currency + no uploadEventId (legacy local-only state)
            store.saveRecognition(
                PaymentRecognitionRecord(
                    recognitionId = "rec-pending-local-1",
                    accountId = accountId,
                    state = PaymentRecognitionState.FINANCE_PENDING_CONFIRMATION.name,
                    notificationId = 201,
                    sourcePackage = "com.tencent.mm",
                    sourceType = "NOTIFICATION",
                    sourceEventId = "notification#legacy-key#201",
                    uploadEventId = "",
                    paymentChannel = "wechat",
                    amountMinor = 2500L,
                    currency = "CNY",
                    direction = "EXPENSE",
                    merchant = "Coffee",
                    providerReference = "",
                    createdAtMs = 2000L,
                    updatedAtMs = 2000L,
                    completionConfirmed = false,
                    identityReviewReason = "source_instance_unverified",
                )
            )
            // Another pending incomplete hint with no amount
            store.saveRecognition(
                PaymentRecognitionRecord(
                    recognitionId = "rec-pending-incomplete-2",
                    accountId = accountId,
                    state = PaymentRecognitionState.DETECTED_AMOUNT_UNKNOWN.name,
                    notificationId = 202,
                    sourcePackage = "com.tencent.mm",
                    sourceType = "NOTIFICATION",
                    sourceEventId = "notification#legacy-key#202",
                    uploadEventId = "",
                    paymentChannel = "wechat",
                    amountMinor = null,
                    currency = "XXX",
                    direction = "EXPENSE",
                    merchant = "",
                    providerReference = "",
                    createdAtMs = 3000L,
                    updatedAtMs = 3000L,
                    completionConfirmed = false,
                )
            )

            // Backfill into durable queue
            LocalPaymentLedger.recover(context, accountId, "device-p0", db, PaymentRecognitionCoordinator(store))
            val ops = queue.peekRequests().map { it.operationId }.toSet()
            assertTrue("pending complete candidate must enter ingest queue", "pay-verify:rec-pending-local-1" in ops)
            assertTrue("pending incomplete hint must enter hint queue", "hint:pay-verify:rec-pending-incomplete-2" in ops)

            val candidateReq = queue.peekRequests().single { it.operationId == "pay-verify:rec-pending-local-1" }
            val payload = JSONObject(candidateReq.body).getJSONArray("operations").getJSONObject(0).getJSONObject("payload")
            assertEquals("candidate", payload.getString("parse_status"))
            assertEquals("source_instance_unverified", payload.getString("identity_review_reason"))

            // Clearing queue + marking one closed in CanonicalPendingCache must NOT resurrect it
            queue.peekRequests().forEach { queue.remove(it.operationId) }
            CanonicalPendingCache(context, accountId).terminalize(setOf("pay-verify:rec-pending-local-1"), "ignored")
            LocalPaymentLedger.recover(context, accountId, "device-p0", db, PaymentRecognitionCoordinator(store))
            val afterOps = queue.peekRequests().map { it.operationId }.toSet()
            assertFalse("ignored tombstone must never resurrect", "pay-verify:rec-pending-local-1" in afterOps)
            assertTrue("hint:pay-verify:rec-pending-incomplete-2" in afterOps)
        } finally {
            File(dir, "task21-notifications/$accountId").deleteRecursively()
            db.close()
        }
    }

    @Test
    fun accessibilityReportsAllSevenExplicitRecognitionStatesAndIgnoresContentNoise() {
        PaymentAccessibilityStatus.onDisconnected()
        assertEquals("未授权", zh.getString(PermissionDecisions.accessibilityRecognitionStatus(false, PaymentAccessibilityStatus.currentPhase(false))))
        assertEquals("已授权但服务未连接", zh.getString(PermissionDecisions.accessibilityRecognitionStatus(true, PaymentAccessibilityStatus.currentPhase(true))))

        PaymentAccessibilityStatus.onConnected()
        assertEquals("服务已连接", zh.getString(PermissionDecisions.accessibilityRecognitionStatus(true, PaymentAccessibilityStatus.currentPhase(true))))

        PaymentAccessibilityStatus.onRecognitionStarted()
        assertEquals("正在识别", zh.getString(PermissionDecisions.accessibilityRecognitionStatus(true, PaymentAccessibilityStatus.currentPhase(true))))

        PaymentAccessibilityStatus.onNoValidPageOrEvidence("no_text")
        assertEquals("无有效支付页面或缺少必要证据", zh.getString(PermissionDecisions.accessibilityRecognitionStatus(true, PaymentAccessibilityStatus.currentPhase(true))))

        PaymentAccessibilityStatus.onRecognitionSucceeded()
        assertEquals("识别成功", zh.getString(PermissionDecisions.accessibilityRecognitionStatus(true, PaymentAccessibilityStatus.currentPhase(true))))

        PaymentAccessibilityStatus.onRuntimeError("SecurityException")
        assertEquals("真实运行异常", zh.getString(PermissionDecisions.accessibilityRecognitionStatus(true, PaymentAccessibilityStatus.currentPhase(true))))

        // Also ensure PaymentPageEvidenceEpoch does not invalidate inside service on content change alone
        val controller = Robolectric.buildService(ThewyjPaymentAccessibilityService::class.java).create()
        try {
            val epochField = ThewyjPaymentAccessibilityService::class.java.getDeclaredField("pageEvidenceEpoch").apply { isAccessible = true }
            val epoch = epochField.get(controller.get()) as PaymentPageEvidenceEpoch
            val tokenBefore = epoch.capture()
            controller.get().onAccessibilityEvent(AccessibilityEvent.obtain(AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED).apply {
                packageName = "com.tencent.mm"
                className = "android.widget.TextView"
            })
            assertTrue("normal content change without active ticket or window switch stays valid", epoch.current(tokenBefore))
        } finally {
            controller.destroy()
            PaymentAccessibilityStatus.onDisconnected()
        }
    }

    @Test
    fun primaryProfileDedupRejectionAndCrossAccountIsolation() {
        val db = Room.inMemoryDatabaseBuilder(context, NotificationDatabase::class.java).allowMainThreadQueries().build()
        val dir = File(context.cacheDir, "p0-isolation-${UUID.randomUUID()}").apply { mkdirs() }
        try {
            val accountA = "p0-account-a"
            val accountB = "p0-account-b"
            var activeAccount = accountA
            CurrencyRuntimePreferences.save(context, accountA, "CNY")
            // accountB has NO default currency configured

            val store = RoomPaymentRecognitionStore(db)
            val archiveStore = RoomNotificationStore(db)
            val archive = object : NotificationArchiveSink {
                override fun store(accountId: String, input: NotificationCaptureInput, parsed: StructuredNotificationEvent?) = true
                override fun markRemoved(accountId: String, input: NotificationCaptureInput) = Unit
                override fun storeMediaStoreScreenshot(accountId: String, event: ScreenshotMediaEvent) = ScreenshotArchiveOutcome.SKIPPED
                override fun markFinanceOutcome(accountId: String, sourceEventId: String, state: String, transactionId: String) =
                    archiveStore.markFinanceOutcome(accountId, sourceEventId, state, transactionId)
                override fun recognitionSourceEventIds(accountId: String, sourceEventId: String) =
                    archiveStore.recognitionSourceEventIds(accountId, sourceEventId)
            }
            val hook = AndroidPaymentRecognitionHook(context, archive, store, testing = true, notifierOverride = notifier)
            val coordinator = NotificationCaptureCoordinator(
                archiveFor = { LocalNotificationArchive.inDirectory(dir, it) },
                queueFor = { OfflineNotificationQueue(File(dir, "queue-$it.jsonl")) },
                transport = object : NotificationIngestTransport {
                    override fun post(path: String, sessionToken: String, body: String) = IngestResponse(false, 503, "{}")
                },
                account = { NotificationCaptureCoordinator.CaptureAccount(activeAccount, "dev-$activeAccount", "tok-$activeAccount", true, true) },
                archiveSink = archive,
                paymentHook = hook,
                paymentLifecycleRegistry = AndroidPaymentNotificationLifecycleRegistry(context),
            )

            // 1) Duplicate delivery of identical primary-profile WeChat notification -> single booking only
            val wechatInput = NotificationCaptureInput(
                sourcePackage = "com.tencent.mm",
                notificationKey = "dup-wechat-1",
                notificationId = 201,
                title = "微信支付",
                text = "已支付¥66.00",
                postTime = 1_791_025_100_000L,
                receivedAtMs = 1_791_025_100_000L,
            )
            coordinator.onNotification(wechatInput)
            coordinator.onNotification(wechatInput)
            assertEquals(1, store.localBookings(accountA).size)

            // 2) Chat sender prefix, marketing voucher, and incomplete payment must NOT book
            coordinator.onNotification(
                NotificationCaptureInput(
                    sourcePackage = "com.tencent.mm",
                    notificationKey = "chat-fake",
                    notificationId = 202,
                    title = "好友张三",
                    text = "张三：已支付¥66.00",
                    postTime = 1_791_025_110_000L,
                    receivedAtMs = 1_791_025_110_000L,
                )
            )
            coordinator.onNotification(
                NotificationCaptureInput(
                    sourcePackage = "com.eg.android.AlipayGphone",
                    notificationKey = "voucher-fake",
                    notificationId = 203,
                    title = "支付宝",
                    text = "满100元立减券已到账50元优惠券",
                    postTime = 1_791_025_120_000L,
                    receivedAtMs = 1_791_025_120_000L,
                )
            )
            coordinator.onNotification(
                NotificationCaptureInput(
                    sourcePackage = "com.tencent.mm",
                    notificationKey = "pending-incomplete",
                    notificationId = 204,
                    title = "微信支付",
                    text = "等待付款 ¥99.00",
                    postTime = 1_791_025_130_000L,
                    receivedAtMs = 1_791_025_130_000L,
                )
            )
            assertEquals(1, store.localBookings(accountA).size)

            // 3) Switch to accountB: zero cross-account leakage (neither bookings, recognitions, nor CNY default)
            activeAccount = accountB
            assertEquals(0, store.localBookings(accountB).size)
            assertEquals(0, store.recognitionsByState(accountB, PaymentVerificationCenter.ATTENTION_STATES + listOf("FINANCE_RECORDED")).size)

            coordinator.onNotification(
                NotificationCaptureInput(
                    sourcePackage = "com.tencent.mm",
                    notificationKey = "b-no-default",
                    notificationId = 301,
                    title = "微信支付",
                    text = "已支付¥18.00",
                    postTime = 1_791_025_140_000L,
                    receivedAtMs = 1_791_025_140_000L,
                )
            )
            assertEquals(0, store.localBookings(accountB).size)
            val bRecs = store.recognitionsByState(accountB, PaymentVerificationCenter.ATTENTION_STATES)
            assertEquals(1, bRecs.size)
            assertEquals("currency_review_required", bRecs.single().identityReviewReason)
            assertEquals(1, store.localBookings(accountA).size)
        } finally {
            dir.deleteRecursively()
            db.close()
        }
    }

    @Test
    fun syncWorkerDoesNotInfiniteRetryPermanentRejections() {
        val permanentOnly = NotificationCaptureCoordinator.FlushResult(
            uploaded = 0,
            pending = 1,
            discardedInvalid = 0,
            authenticationRequired = false,
            retryableFailures = 0,
            rejected = listOf(NotificationCaptureCoordinator.RejectedIngest("op-1", "operation_id_conflict", 5)),
        )
        assertFalse(shouldRetryFlush(permanentOnly))
        assertTrue(shouldRetryFlush(null))
        assertTrue(shouldRetryFlush(permanentOnly.copy(pending = 2)))
        assertFalse(shouldRetryFlush(permanentOnly.copy(pending = 2, authenticationRequired = true)))
    }
}
