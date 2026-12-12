package uk.thewyj.app

import android.os.Bundle
import android.os.SystemClock
import android.view.accessibility.AccessibilityEvent
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import androidx.work.WorkInfo
import androidx.work.WorkManager
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Test
import org.junit.runner.RunWith
import uk.thewyj.app.core.auth.SecureCredentialStore
import uk.thewyj.app.core.permission.PermissionCenter
import uk.thewyj.app.core.permission.PermissionDecisions
import uk.thewyj.app.finance.CurrencyRuntimePreferences
import uk.thewyj.app.task21.HttpNotificationIngestTransport
import uk.thewyj.app.task21.IngestResponse
import uk.thewyj.app.task21.LocalNotificationArchive
import uk.thewyj.app.task21.NotificationCaptureCoordinator
import uk.thewyj.app.task21.NotificationCaptureInput
import uk.thewyj.app.task21.NotificationCapturePipeline
import uk.thewyj.app.task21.NotificationIngestTransport
import uk.thewyj.app.task21.NotificationOfflineQueue
import uk.thewyj.app.task21.NotificationSessionProvider
import uk.thewyj.app.task21.payment.AndroidPaymentNotificationLifecycleRegistry
import uk.thewyj.app.task21.payment.AndroidPaymentRecognitionHook
import uk.thewyj.app.task21.payment.AndroidPaymentStatusNotifier
import uk.thewyj.app.task21.payment.CanonicalPendingCache
import uk.thewyj.app.task21.payment.FinanceTelemetry
import uk.thewyj.app.task21.payment.LocalPaymentLedger
import uk.thewyj.app.task21.payment.PaymentAccessibilityStatus
import uk.thewyj.app.task21.payment.PaymentEnrichment
import uk.thewyj.app.task21.payment.PaymentEvidenceSource
import uk.thewyj.app.task21.payment.PaymentHintSync
import uk.thewyj.app.task21.payment.PaymentPageEvidenceEpoch
import uk.thewyj.app.task21.payment.PaymentRecognitionRecord
import uk.thewyj.app.task21.payment.PaymentRecognitionState
import uk.thewyj.app.task21.payment.PaymentSyncWorker
import uk.thewyj.app.task21.payment.PaymentVerificationCenter
import uk.thewyj.app.task21.payment.EnrichmentOutcome
import uk.thewyj.app.task21.FinanceDirection
import uk.thewyj.app.task21.payment.ThewyjPaymentAccessibilityService
import uk.thewyj.app.task21.store.NotificationArchiveSinkFactory
import uk.thewyj.app.task21.store.NotificationDatabase
import uk.thewyj.app.task21.store.RoomPaymentRecognitionStore
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.util.UUID

/**
 * Opt-in SM-S9360 hardware acceptance for Task31 + Finance P0 against Hosted Preview.
 * Never runs in CI or against Production/Stable; operates strictly on the Preview QA account.
 */
@RunWith(AndroidJUnit4::class)
class Task31FinanceP0DeviceAcceptanceTest {
    private val zh get() = context.createConfigurationContext(android.content.res.Configuration(context.resources.configuration).apply { setLocale(java.util.Locale.SIMPLIFIED_CHINESE) }).resources
    private val instrumentation get() = InstrumentationRegistry.getInstrumentation()
    private val context get() = instrumentation.targetContext

    private fun proof(key: String, value: String) {
        instrumentation.sendStatus(0, Bundle().apply { putString(key, value) })
    }

    private fun previewApi(
        route: String,
        token: String,
        method: String = "GET",
        body: JSONObject? = null,
    ): Pair<Int, JSONObject> {
        val conn = (URL(BuildConfig.THEWYJ_BASE_URL + route).openConnection() as HttpURLConnection).apply {
            connectTimeout = 20_000
            readTimeout = 20_000
            requestMethod = method
            instanceFollowRedirects = false
            setRequestProperty("Origin", BuildConfig.THEWYJ_BASE_URL)
            setRequestProperty("X-Session-Token", token)
            setRequestProperty("X-Finance-Money-Version", "3")
            setRequestProperty("User-Agent", "Thewyj-Android/${BuildConfig.VERSION_NAME}")
            if (body != null) {
                setRequestProperty("Content-Type", "application/json")
                doOutput = true
            }
        }
        return try {
            if (body != null) conn.outputStream.use { it.write(body.toString().toByteArray()) }
            val status = conn.responseCode
            val stream = if (status in 200..299) conn.inputStream else conn.errorStream
            val text = stream?.bufferedReader()?.use { it.readText() }.orEmpty().ifBlank { "{}" }
            status to JSONObject(text)
        } finally {
            conn.disconnect()
        }
    }

    private fun cleanLocalFixtures(accountId: String, db: NotificationDatabase, prefix: String) {
        val sqlDb = db.openHelper.writableDatabase
        sqlDb.execSQL("DELETE FROM local_payment_bookings WHERE accountId = ?", arrayOf(accountId))
        sqlDb.execSQL("DELETE FROM payment_candidates WHERE accountId = ?", arrayOf(accountId))
        sqlDb.execSQL("DELETE FROM payment_tickets WHERE accountId = ?", arrayOf(accountId))
        sqlDb.execSQL("DELETE FROM payment_event_aliases WHERE accountId = ?", arrayOf(accountId))
        sqlDb.execSQL("DELETE FROM payment_recognitions WHERE accountId = ?", arrayOf(accountId))
        val q = NotificationOfflineQueue.inDirectory(context.filesDir, accountId)
        q.peekRequests().forEach { q.remove(it.operationId) }
        context.getSharedPreferences("wyj-payment-notification-lifecycles", android.content.Context.MODE_PRIVATE).edit().clear().commit()
        runCatching { WorkManager.getInstance(context).cancelAllWork().result.get() }
    }

    @Test
    fun deviceAccessibilitySevenStatesAndContentNoise() {
        val args = InstrumentationRegistry.getArguments()
        assumeTrue(args.getString("t31DeviceAccept") == "true")
        assertTrue(BuildConfig.DEBUG)
        assertEquals("uk.thewyj.app.debug", context.packageName)

        // 1. Verify all 7 explicit Accessibility RecognitionPhase labels on real Android 16 hardware
        PaymentAccessibilityStatus.onDisconnected()
        assertEquals("未授权", zh.getString(PermissionDecisions.accessibilityRecognitionStatus(false, PaymentAccessibilityStatus.currentPhase(false))))
        assertEquals("已授权但服务未连接", zh.getString(PermissionDecisions.accessibilityRecognitionStatus(true, PaymentAccessibilityStatus.currentPhase(true))))

        PaymentAccessibilityStatus.onConnected()
        assertEquals("服务已连接", zh.getString(PermissionDecisions.accessibilityRecognitionStatus(true, PaymentAccessibilityStatus.currentPhase(true))))

        PaymentAccessibilityStatus.onRecognitionStarted()
        assertEquals("正在识别", zh.getString(PermissionDecisions.accessibilityRecognitionStatus(true, PaymentAccessibilityStatus.currentPhase(true))))

        PaymentAccessibilityStatus.onNoValidPageOrEvidence("chat_only")
        assertEquals("无有效支付页面或缺少必要证据", zh.getString(PermissionDecisions.accessibilityRecognitionStatus(true, PaymentAccessibilityStatus.currentPhase(true))))

        PaymentAccessibilityStatus.onRecognitionSucceeded()
        assertEquals("识别成功", zh.getString(PermissionDecisions.accessibilityRecognitionStatus(true, PaymentAccessibilityStatus.currentPhase(true))))

        PaymentAccessibilityStatus.onRuntimeError("SecurityException")
        assertEquals("真实运行异常", zh.getString(PermissionDecisions.accessibilityRecognitionStatus(true, PaymentAccessibilityStatus.currentPhase(true))))

        PaymentAccessibilityStatus.onConnected()
        assertEquals("服务已连接", zh.getString(PermissionDecisions.accessibilityRecognitionStatus(true, PaymentAccessibilityStatus.currentPhase(true))))
        PaymentAccessibilityStatus.onDisconnected()

        // 2. Verify real PermissionCenter state matches OS AccessibilityManager
        val permStates = PermissionCenter.states(context, zh)
        val a11yState = permStates.first { it.id == uk.thewyj.app.core.permission.AppPermissionId.ACCESSIBILITY }
        if (a11yState.granted) {
            assertFalse("granted accessibility must not keep prompting user for grant", a11yState.statusText == "未授权")
        } else {
            assertEquals("无障碍未开启", a11yState.statusText)
        }

        // 3. Verify PaymentPageEvidenceEpoch stability against content-change noise
        val epoch = PaymentPageEvidenceEpoch()
        val token = epoch.capture()
        assertTrue(epoch.current(token))
        epoch.invalidate()
        assertFalse(epoch.current(token))

        proof("t31Accessibility", "sevenStates=true permissionCenterChecked=true a11yGranted=${a11yState.granted}")
    }

    @Test
    fun deviceFinanceP0AndCloudSyncEndToEnd() {
        val args = InstrumentationRegistry.getArguments()
        assumeTrue(args.getString("t31DeviceAccept") == "true")
        assertTrue(BuildConfig.DEBUG)
        assertEquals("uk.thewyj.app.debug", context.packageName)
        assertTrue(
            "Tests must target isolated Preview, not Production",
            BuildConfig.THEWYJ_BASE_URL.endsWith(".pages.dev"),
        )

        val cred = SecureCredentialStore(context).loadActive()
        assertNotNull("Test APK must be signed in on Preview QA account", cred)
        val account = NotificationSessionProvider(context).currentAccount()
        assertNotNull(account)
        val accountId = account!!.accountId
        val token = account.sessionToken
        assertEquals("Expected isolated preview VIP account", "t31_preview_vip", cred!!.account.username)

        val db = NotificationDatabase.get(context)
        val store = RoomPaymentRecognitionStore(db)
        val hook = AndroidPaymentRecognitionHook.get(context)
        val transport = HttpNotificationIngestTransport(BuildConfig.THEWYJ_BASE_URL)
        val pipeline = NotificationCapturePipeline.create(context, NotificationSessionProvider(context))

        val runTag = "t31dev-${UUID.randomUUID().toString().take(8)}"
        val createdTxIds = mutableListOf<String>()
        val createdPendingItems = mutableListOf<Pair<String, String>>() // kind to id

        try {
            proof("step", "0:cleanLocalFixtures")
            cleanLocalFixtures(accountId, db, runTag)
            proof("step", "1:currencySync")
            fun awaitDefaultCurrency(expected: String): String? {
                val dl = SystemClock.uptimeMillis() + 8_000L
                while (SystemClock.uptimeMillis() < dl) {
                    val cur = CurrencyRuntimePreferences.defaultCurrency(context, accountId)
                    if (cur == expected) return cur
                    SystemClock.sleep(100)
                }
                return CurrencyRuntimePreferences.defaultCurrency(context, accountId)
            }
            val (_, pref0) = previewApi("/api/finance/currencies", token)
            val rev0 = pref0.getJSONObject("preferences").getLong("revision")
            val (sUsd, pUsd) = previewApi("/api/finance/currencies", token, "POST", JSONObject().put("default_currency", "USD").put("revision", rev0))
            assertEquals(200, sUsd)
            hook.refreshCurrencyContext(accountId, token, transport, force = true)
            val usdActual = awaitDefaultCurrency("USD")
            assertEquals("async refresh USD failed; rawGet=${transport.get("/api/finance/currencies?money_version=2", token).body}", "USD", usdActual)
            val rev1 = pUsd.getJSONObject("preferences").getLong("revision")
            val (sCny, _) = previewApi("/api/finance/currencies", token, "POST", JSONObject().put("default_currency", "CNY").put("revision", rev1))
            assertEquals(200, sCny)
            hook.refreshCurrencyContext(accountId, token, transport, force = true)
            assertEquals("CNY", awaitDefaultCurrency("CNY"))

            proof("step", "2:notificationsFeed")
            val baseNow = System.currentTimeMillis()
            val notifBase = kotlin.random.Random.nextInt(100_000, 900_000)
            // 2. Basic WeChat without orderId -> CNY
            val wechatKey = "$runTag-wechat"
            pipeline.onNotification(NotificationCaptureInput(
                sourcePackage = "com.tencent.mm",
                notificationKey = wechatKey,
                notificationId = notifBase + 1,
                title = "微信支付",
                text = "已支付¥34.00",
                postTime = baseNow,
                receivedAtMs = baseNow,
            ))
            // 3. Bare decimal bank notification ("34.50") must NOT be misparsed as date
            val bankKey = "$runTag-icbc"
            pipeline.onNotification(NotificationCaptureInput(
                sourcePackage = "com.icbc",
                notificationKey = bankKey,
                notificationId = notifBase + 2,
                title = "中国工商银行",
                text = "您尾号8848卡12月03日10:15消费已扣款34.50",
                postTime = baseNow + 1000,
                receivedAtMs = baseNow + 1000,
            ))
            // 4. Explicit foreign currency USD 50.00 must NOT be overwritten by default CNY
            val usdKey = "$runTag-usd"
            pipeline.onNotification(NotificationCaptureInput(
                sourcePackage = "com.eg.android.AlipayGphone",
                notificationKey = usdKey,
                notificationId = notifBase + 3,
                title = "支付宝",
                text = "付款成功 USD 50.00",
                postTime = baseNow + 2000,
                receivedAtMs = baseNow + 2000,
            ))
            // 5. Failed payment must NOT auto-book
            val failKey = "$runTag-fail"
            pipeline.onNotification(NotificationCaptureInput(
                sourcePackage = "com.tencent.mm",
                notificationKey = failKey,
                notificationId = notifBase + 4,
                title = "微信支付",
                text = "付款失败 ¥88.00",
                postTime = baseNow + 3000,
                receivedAtMs = baseNow + 3000,
            ))
            // 6. Non-primary profile UID must stay held for review (never silent auto-book)
            val nonPrimaryKey = "$runTag-nonprimary"
            pipeline.onNotification(NotificationCaptureInput(
                sourcePackage = "com.tencent.mm",
                notificationKey = nonPrimaryKey,
                notificationId = notifBase + 5,
                title = "微信支付",
                text = "已支付¥19.00",
                postTime = baseNow + 4000,
                receivedAtMs = baseNow + 4000,
                sourceUid = 10_000_123,
            ))

            val allRecs = store.recognitionsByState(
                accountId,
                PaymentRecognitionState.entries.map { it.name },
                200,
            )
            val allBookings = store.localBookings(accountId)

            val bookingWechat = allBookings.single { it.amountMinor == 3400L && it.currency == "CNY" && it.sourcePackage == "com.tencent.mm" }
            val bookingBank = allBookings.single { it.amountMinor == 3450L && it.currency == "CNY" && it.sourcePackage == "com.icbc" }
            val bookingUsd = allBookings.single { it.amountMinor == 5000L && it.currency == "USD" && it.sourcePackage == "com.eg.android.AlipayGphone" }
            val recWechat = store.recognition(accountId, bookingWechat.recognitionId)!!
            val recBank = store.recognition(accountId, bookingBank.recognitionId)!!
            val recUsd = store.recognition(accountId, bookingUsd.recognitionId)!!
            val recFail = allRecs.firstOrNull { it.amountMinor == 8800L }
            val recNonPrimary = allRecs.first { it.amountMinor == 1900L }

            assertTrue(recFail == null || allBookings.none { it.recognitionId == recFail.recognitionId })
            assertEquals("identity_unproven_notification", recNonPrimary.identityReviewReason)
            assertTrue(allBookings.none { it.recognitionId == recNonPrimary.recognitionId })
            assertEquals(3400L, bookingWechat.amountMinor)
            assertEquals("CNY", bookingWechat.currency)
            assertEquals(3450L, bookingBank.amountMinor)
            assertEquals("CNY", bookingBank.currency)
            assertEquals(5000L, bookingUsd.amountMinor)
            assertEquals("USD", bookingUsd.currency)

            // 7. Multi-source dedup: trigger accessibility enrichment on same WeChat recognition
            val ticketId = store.activeTicketForPackage(accountId, "com.tencent.mm")?.ticketId
            if (ticketId != null) {
                hook.onAccessibilityEnrichment(accountId, PaymentEnrichment(
                    sourcePackage = "com.tencent.mm",
                    amountMinor = 3400L,
                    currency = "CNY",
                    direction = FinanceDirection.EXPENSE,
                    merchant = "微信支付",
                    counterparty = "",
                    providerReference = "",
                    occurredAtMs = baseNow,
                    confidence = 900,
                    evidenceSource = PaymentEvidenceSource.ACCESSIBILITY,
                    completionConfirmed = true,
                ), ticketId)
            }
            assertEquals(1, store.localBookings(accountId).count { it.recognitionId == recWechat.recognitionId })

            proof("step", "8:flush1")
            // 8. Real HTTPS flush -> Hosted Preview D1 -> verify transactions exist & zero duplicates on repeat flush
            val flush1 = pipeline.flushDetailed()
            proof("step", "8b:flush1Done uploaded=${flush1.uploaded} pending=${flush1.pending}")
            assertTrue("Expected >= 3 uploaded bookings, got ${flush1.uploaded}, rejected=${flush1.rejected}", flush1.uploaded >= 3)
            val syncedWechat = store.localBookings(accountId).single { it.recognitionId == recWechat.recognitionId }
            val syncedBank = store.localBookings(accountId).single { it.recognitionId == recBank.recognitionId }
            val syncedUsd = store.localBookings(accountId).single { it.recognitionId == recUsd.recognitionId }
            assertEquals("synced", syncedWechat.syncState)
            assertEquals("synced", syncedBank.syncState)
            assertEquals("synced", syncedUsd.syncState)
            assertTrue(syncedWechat.transactionId.isNotBlank())
            createdTxIds += listOf(syncedWechat.transactionId, syncedBank.transactionId, syncedUsd.transactionId)

            // Allow any async enrichment hint from step 7 to settle & flush, pull pending cache, then assert repeat flush is 0 and creates zero duplicate cloud transactions
            SystemClock.sleep(600)
            pipeline.flushDetailed()
            proof("step", "8c:hintSync1")
            PaymentHintSync(context).sync()
            proof("step", "8d:verifyCloudTx")
            val (txStatus, txJson) = previewApi("/api/finance/transactions?limit=50", token)
            assertEquals(200, txStatus)
            val cloudTxIds = mutableSetOf<String>()
            val txArr = txJson.getJSONArray("transactions")
            for (i in 0 until txArr.length()) cloudTxIds += txArr.getJSONObject(i).getString("id")
            assertTrue(syncedWechat.transactionId in cloudTxIds)
            assertTrue(syncedBank.transactionId in cloudTxIds)
            assertTrue(syncedUsd.transactionId in cloudTxIds)

            // Repeat sync idempotency check
            val flushRepeat = pipeline.flushDetailed()
            assertEquals(0, flushRepeat.uploaded)
            PaymentHintSync(context).sync()
            val (txStatus2, txJson2) = previewApi("/api/finance/transactions?limit=50", token)
            assertEquals(200, txStatus2)
            assertEquals(txArr.length(), txJson2.getJSONArray("transactions").length())

            proof("step", "9:pendingAndTombstones")
            // 9. Pending candidate + historical unsynced hint backfill -> Preview D1 -> Web confirm/ignore -> Android convergence + Tombstone anti-resurrection
            val pendingRecId = "$runTag-pending-confirm"
            val pendingEvId = "notification#$runTag-pending-1|9010|"
            val pendingUploadId = "$runTag-cand-confirm"
            store.saveRecognition(PaymentRecognitionRecord(
                recognitionId = pendingRecId,
                accountId = accountId,
                state = PaymentRecognitionState.FINANCE_PENDING_CONFIRMATION.name,
                notificationId = 9010,
                sourcePackage = "com.tencent.mm",
                sourceType = "NOTIFICATION",
                sourceEventId = pendingEvId,
                uploadEventId = pendingUploadId,
                paymentChannel = "wechat",
                amountMinor = 4250L,
                currency = "CNY",
                direction = "EXPENSE",
                merchant = "真机待核实确认商户",
                providerReference = "",
                createdAtMs = baseNow,
                updatedAtMs = baseNow,
                completionConfirmed = false,
                identityReviewReason = "identity_unproven_notification",
            ))
            val ignoredRecId = "$runTag-pending-ignore"
            val ignoredUploadId = "pay-verify:$ignoredRecId"
            store.saveRecognition(PaymentRecognitionRecord(
                recognitionId = ignoredRecId,
                accountId = accountId,
                state = PaymentRecognitionState.DETECTED_AMOUNT_UNKNOWN.name,
                notificationId = 9011,
                sourcePackage = "com.tencent.mm",
                sourceType = "NOTIFICATION",
                sourceEventId = "notification#$runTag-pending-2|9011|",
                uploadEventId = "",
                paymentChannel = "wechat",
                amountMinor = null,
                currency = "XXX",
                direction = "EXPENSE",
                merchant = "真机忽略防复活商户",
                providerReference = "",
                createdAtMs = baseNow + 500,
                updatedAtMs = baseNow + 500,
                completionConfirmed = false,
            ))

            // Historical unsynced pending backfill (no uploadEventId initially on ignoredRecId)
            LocalPaymentLedger.recover(context, accountId, account.deviceId)
            assertEquals(ignoredUploadId, store.recognition(accountId, ignoredRecId)!!.uploadEventId)
            val flushPending = pipeline.flushDetailed()
            assertTrue("Expected pending records backfilled >= 2, uploaded=${flushPending.uploaded}", flushPending.uploaded >= 2)
            PaymentHintSync(context).sync()

            val encodedIds = URLEncoder.encode("$pendingUploadId,$ignoredUploadId", "UTF-8")
            val (psCode, psJson) = previewApi("/api/notification/pending-summary?event_ids=$encodedIds", token)
            assertEquals(200, psCode)
            val recs = psJson.getJSONArray("records")
            var confirmKind = ""
            var confirmHintId = ""
            var ignoreKind = ""
            var ignoreHintId = ""
            for (i in 0 until recs.length()) {
                val r = recs.getJSONObject(i)
                when (r.getString("event_id")) {
                    pendingUploadId -> {
                        assertEquals("pending", r.getString("state"))
                        assertEquals(4250L, r.getLong("amount_minor"))
                        confirmKind = r.optString("kind", "hint")
                        confirmHintId = r.getString("id")
                    }
                    ignoredUploadId -> {
                        assertEquals("pending", r.getString("state"))
                        ignoreKind = r.optString("kind", "hint")
                        ignoreHintId = r.getString("id")
                    }
                }
            }
            assertTrue(confirmHintId.isNotBlank() && ignoreHintId.isNotBlank())
            createdPendingItems += listOf(confirmKind to confirmHintId, ignoreKind to ignoreHintId)

            // Confirm one via Web endpoint & reject/ignore one via Web endpoint
            val (confCode, confJson) = if (confirmKind == "candidate") {
                previewApi("/api/notification/candidates/confirm", token, "POST", JSONObject().put("candidate_id", confirmHintId).put("device_id", account.deviceId))
            } else {
                previewApi("/api/notification/hints/confirm", token, "POST", JSONObject().put("hint_id", confirmHintId).put("device_id", account.deviceId))
            }
            assertEquals(200, confCode)
            val confirmedTxId = confJson.optJSONObject("transaction")?.optString("id").orEmpty()
                .ifBlank { confJson.optJSONObject("candidate")?.optString("finance_transaction_id").orEmpty() }
            if (confirmedTxId.isNotBlank()) createdTxIds += confirmedTxId

            val (ignCode, _) = if (ignoreKind == "candidate") {
                previewApi("/api/notification/candidates/reject", token, "POST", JSONObject().put("candidate_id", ignoreHintId))
            } else {
                previewApi("/api/notification/hints/ignore", token, "POST", JSONObject().put("hint_id", ignoreHintId))
            }
            assertEquals(200, ignCode)

            // Web -> Android convergence + tombstone anti-resurrection check
            val syncAfterWeb = PaymentHintSync(context).sync()
            assertTrue(syncAfterWeb.ok || syncAfterWeb.completeObservation)
            val closedIds = CanonicalPendingCache(context, accountId).closedIds()
            assertTrue("Confirmed event must close locally", pendingUploadId in closedIds)
            assertTrue("Ignored tombstone must exist locally", ignoredUploadId in closedIds)

            // Re-run LocalPaymentLedger.recover() and ensure dismissed record NEVER resurrects
            LocalPaymentLedger.recover(context, accountId, account.deviceId)
            val queueAfterRecover = NotificationOfflineQueue.inDirectory(context.filesDir, accountId).peekRequests().map { it.operationId }.toSet()
            assertFalse("Ignored tombstone must NOT re-enqueue on recover()", queueAfterRecover.any { it.contains(ignoredRecId) || it.contains(ignoredUploadId) })

            proof("step", "10:offlineAndWorkManager")
            // 10. Offline local save + real WorkManager PaymentSyncWorker catch-up
            val offlineQueue = NotificationOfflineQueue.inDirectory(context.filesDir, accountId)
            val offlineCoordinator = NotificationCaptureCoordinator(
                archiveFor = { acc -> LocalNotificationArchive.inDirectory(context.filesDir, acc) },
                queueFor = { offlineQueue },
                transport = object : NotificationIngestTransport {
                    override fun post(path: String, sessionToken: String, body: String) = IngestResponse(false, 503, "{}")
                },
                account = { account },
                archiveSink = NotificationArchiveSinkFactory.forContext(context),
                paymentHook = hook,
                paymentLifecycleRegistry = AndroidPaymentNotificationLifecycleRegistry(context),
            )
            val offlineKey = "$runTag-offline"
            offlineCoordinator.onNotification(NotificationCaptureInput(
                sourcePackage = "com.tencent.mm",
                notificationKey = offlineKey,
                notificationId = notifBase + 20,
                title = "微信支付",
                text = "已支付¥12.30",
                postTime = baseNow + 6000,
                receivedAtMs = baseNow + 6000,
            ))
            val offlineBooking = store.localBookings(accountId).single { it.amountMinor == 1230L && it.currency == "CNY" }
            val offlineRec = store.recognition(accountId, offlineBooking.recognitionId)!!
            assertEquals("pending", offlineBooking.syncState)
            assertEquals(1230L, offlineBooking.amountMinor)
            assertEquals(
                PaymentVerificationCenter.SyncState.PENDING_SYNC,
                uk.thewyj.app.task21.payment.paymentSyncStateFor(offlineRec.uploadEventId, "", false, queued = true, bookingAttempted = true, observation = null),
            )

            // Enqueue real OS WorkManager PaymentSyncWorker & await SUCCEEDED
            PaymentSyncWorker.enqueueConnected(context)
            val wm = WorkManager.getInstance(context)
            val deadline = SystemClock.uptimeMillis() + 60_000L
            var workerSucceeded = false
            var lastStates = ""
            while (SystemClock.uptimeMillis() < deadline) {
                val infos = wm.getWorkInfosForUniqueWork("thewyj-payment-cloud-sync-connected").get()
                lastStates = infos.joinToString { "${it.state}(attempt=${it.runAttemptCount},stop=${it.stopReason})" }
                if (infos.any { it.state == WorkInfo.State.SUCCEEDED }) {
                    workerSucceeded = true
                    break
                }
                SystemClock.sleep(500)
            }
            val bookingCheck = store.localBookings(accountId).singleOrNull { it.recognitionId == offlineRec.recognitionId }
            val qDump = offlineQueue.peekRequests().joinToString { "${it.operationId}:att=${it.attempts}:err=${it.lastError}" }
            assertTrue(
                "PaymentSyncWorker must finish SUCCEEDED on connected network; states=[$lastStates] offlineSyncState=${bookingCheck?.syncState} queue=[$qDump]",
                workerSucceeded,
            )
            val afterWorkerBooking = store.localBookings(accountId).single { it.recognitionId == offlineRec.recognitionId }
            assertEquals("synced", afterWorkerBooking.syncState)
            assertTrue(afterWorkerBooking.transactionId.isNotBlank())
            createdTxIds += afterWorkerBooking.transactionId

            // 11. Cross-account isolation
            val otherAccountId = "t31-other-isolated-$runTag"
            assertTrue(store.localBookings(otherAccountId).isEmpty())
            assertTrue(PaymentVerificationCenter(context).localItems(otherAccountId).isEmpty())

            // 12. Task31 real Android sanitized telemetry -> Preview /api/observability/client-events
            val telRes = transport.post(
                "/api/observability/client-events",
                token,
                JSONObject().put("events", JSONArray().put(
                    JSONObject()
                        .put("domain", "finance_sync")
                        .put("stage", "cross_client_sync")
                        .put("severity", "info")
                        .put("error_code", "ok")
                        .put("platform", "android")
                        .put("route_key", "/android/finance/cross_client_sync")
                        .put("app_version", BuildConfig.VERSION_NAME)
                        .put("summary", "cross_client_sync:ok")
                )).toString(),
            )
            assertTrue("Telemetry post failed: ${telRes.status}", telRes.ok)

            proof(
                "t31FinanceE2E",
                "cny=true bare3450=true usdProtected=true failedBlocked=true nonPrimaryHeld=true dedup=true uploaded=${createdTxIds.size} pendingConfirmed=true tombstoneSafe=true workerCatchup=${afterWorkerBooking.syncState} isolation=true telemetryOk=true",
            )
        } finally {
            // Best-effort cleanup of synthetic cloud & local test records
            runCatching {
                createdPendingItems.forEach { (kind, itemId) ->
                    if (kind == "candidate") {
                        previewApi("/api/notification/candidates/reject", token, "POST", JSONObject().put("candidate_id", itemId))
                    } else {
                        previewApi("/api/notification/hints/ignore", token, "POST", JSONObject().put("hint_id", itemId))
                    }
                }
                if (createdTxIds.isNotEmpty()) {
                    val (_, txListJson) = previewApi("/api/finance/transactions?limit=100", token)
                    val revById = mutableMapOf<String, Long>()
                    val listArr = txListJson.optJSONArray("transactions") ?: JSONArray()
                    for (i in 0 until listArr.length()) {
                        val obj = listArr.getJSONObject(i)
                        revById[obj.getString("id")] = obj.optLong("revision", 1L)
                    }
                    val ops = JSONArray()
                    createdTxIds.distinct().forEachIndexed { idx, txId ->
                        val rev = revById[txId] ?: 1L
                        ops.put(
                            JSONObject()
                                .put("operation_id", "$runTag-del-$idx")
                                .put("entity_id", txId)
                                .put("type", "transaction.delete")
                                .put("base_revision", rev),
                        )
                    }
                    previewApi("/api/finance/sync", token, "POST", JSONObject().put("device_id", account.deviceId).put("operations", ops))
                }
                previewApi("/api/finance/currencies", token, "POST", JSONObject().put("default_currency", "CNY").put("revision", previewApi("/api/finance/currencies", token).second.getJSONObject("preferences").getLong("revision")))
            }
            cleanLocalFixtures(accountId, db, runTag)
        }
    }
}
