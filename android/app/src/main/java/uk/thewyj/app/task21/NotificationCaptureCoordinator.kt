package uk.thewyj.app.task21

import uk.thewyj.app.task21.screenshot.ScreenshotEvidence

/**
 * Device-local notification capture pipeline.
 *
 * Capability split (Task 21 final closure):
 *  - finance_access: memory-only classification for financial recognition,
 *    enrichment and Task 16/17 Finance. Ordinary chat is discarded and never
 *    written to the notification archive.
 *  - notification_archive_access: full local notification history (search,
 *    filters, retention). It does not create finance transactions.
 *  - both / all_features_access: archive + finance together.
 *
 * Full notification content is only ever stored locally; only the structured
 * parser output is queued for backend ingest.
 */
class NotificationCaptureCoordinator(
    private val archiveFor: (accountId: String) -> NotificationArchiveStore,
    private val queueFor: (accountId: String) -> OfflineNotificationQueue,
    private val transport: NotificationIngestTransport,
    private val account: () -> CaptureAccount?,
    private val archiveSink: NotificationArchiveSink? = null,
    private val paymentHook: PaymentRecognitionHook? = null,
    private val paymentLifecycleRegistry: PaymentNotificationLifecycleRegistry =
        InMemoryPaymentNotificationLifecycleRegistry(),
) {
    /**
     * Task 24.1: the raw event feeds two independent pipelines. The archive
     * pipeline owns classification/retention, the payment pipeline owns
     * recognition/Finance. Neither can silently consume the other's decision.
     */
    private val archivePipeline = NotificationArchivePipeline(archiveFor, archiveSink)
    private val paymentPipeline = PaymentRecognitionPipeline(paymentHook)

    data class FlushResult(
        val uploaded: Int,
        val pending: Int,
        val discardedInvalid: Int,
        val authenticationRequired: Boolean,
        val retryableFailures: Int,
        /** One entry per accepted operation: the real ledger identity it produced. */
        val outcomes: List<IngestOutcome> = emptyList(),
        /**
         * Operations the server refused for a non-retryable reason. The payload
         * is kept so nothing is silently lost; the UI reports the reason.
         */
        val rejected: List<RejectedIngest> = emptyList(),
    )

    data class RejectedIngest(val operationId: String, val reason: String, val attempts: Int)

    data class IngestOutcome(
        val operationId: String,
        val eventId: String,
        val transactionId: String,
        val candidateId: String,
    )

    data class CaptureAccount(
        val accountId: String,
        val deviceId: String,
        val sessionToken: String,
        /** finance_access / all_features_access. */
        val financeEntitled: Boolean,
        /** notification_archive_access; defaults to the finance flag. */
        val archiveEntitled: Boolean = financeEntitled,
    ) {
        val anyEntitled: Boolean get() = financeEntitled || archiveEntitled
    }

    /** Legacy positional entry point kept for existing callers and tests. */
    fun onNotification(
        sourcePackage: String,
        title: String,
        text: String,
        bigText: String,
        subText: String,
        receivedAtMs: Long,
    ) = onNotification(
        NotificationCaptureInput(
            sourcePackage = sourcePackage,
            title = title,
            text = text,
            bigText = bigText,
            subText = subText,
            postTime = receivedAtMs,
            receivedAtMs = receivedAtMs,
        ),
    )

    fun onNotification(input: NotificationCaptureInput) {
        val current = account() ?: return
        if (!current.anyEntitled) return
        if (input.sourcePackage.isBlank()) return

        val fingerprint = NotificationFingerprint.fingerprint(
            input.sourcePackage, input.title, input.text, input.bigText, input.subText,
        )
        val parser = if (current.financeEntitled) {
            NotificationParserRegistry.parserFor(input.sourcePackage)
        } else {
            null
        }
        val output = if (current.financeEntitled) {
            parser?.parse(
                ParserInput(
                    sourcePackage = input.sourcePackage,
                    title = input.title,
                    text = input.text,
                    bigText = input.bigText,
                    subText = input.subText,
                    infoText = input.infoText,
                    summaryText = input.summaryText,
                    textLines = input.textLines,
                ),
                input.receivedAtMs,
            ) ?: ParserOutput(
                NotificationEventType.OTHER, ParseStatus.UNPARSED, FinanceDirection.UNKNOWN,
                0, "CNY", "", "", "", 0, input.receivedAtMs,
            )
        } else {
            null
        }

        // Payment apps are classified by the payment parser (one source of
        // truth). Everything else keeps the notification parser. Complete
        // amount and direction use one event id for automatic ledger booking;
        // confidence remains diagnostic evidence.
        var payment = if (current.financeEntitled) paymentHook?.outcomeFor(current.accountId, input)?.let {
            paymentHook.prepareIdentity(current.accountId, input, it) } else null
        // Android apps may update one StatusBarNotification in place while also
        // changing postTime. Payment identity follows the notification slot
        // until onNotificationRemoved, not that mutable timestamp.
        val eventId = if (payment != null) {
            paymentLifecycleRegistry.eventId(current.accountId, input, payment)
        } else {
            NotificationFingerprint.stableEventId()
        }
        val paymentInput = if (payment != null) input.copy(paymentEventId = eventId) else input
        var structured = if (payment != null) {
            val refund = payment.direction == FinanceDirection.REFUND
            val parsedPayment = payment.confirmed && payment.identityReviewReason.isBlank() && payment.amountMinor > 0 &&
                payment.direction != FinanceDirection.UNKNOWN
            StructuredNotificationEvent(
                eventId = eventId,
                fingerprint = fingerprint,
                sourcePackage = input.sourcePackage,
                eventType = if (refund) NotificationEventType.REFUND else NotificationEventType.TRANSACTION,
                parserVersion = payment.parserVersion,
                parseStatus = if (parsedPayment) ParseStatus.PARSED else if (payment.amountMinor > 0 && payment.direction != FinanceDirection.UNKNOWN) ParseStatus.CANDIDATE else ParseStatus.UNPARSED,
                direction = payment.direction,
                amountMinor = payment.amountMinor,
                currency = payment.currency,
                amountExponent = payment.amountExponent,
                paymentChannel = payment.paymentChannel,
                merchant = payment.merchant,
                counterparty = payment.counterparty,
                confidence = payment.confidence.coerceIn(0, 1000),
                occurredAtMs = input.receivedAtMs,
                receivedAtMs = input.receivedAtMs,
                providerReference = payment.providerReference,
                lifecycleIdentity = paymentMessageProof(input),
                lifecycleOperation = payment.lifecycleOperation, lifecycleRevision = payment.lifecycleRevision,
                financialPhase = payment.financialPhase, lifecycleReference = payment.lifecycleReference,
                referenceNamespace = payment.referenceNamespace, currencyEvidence = payment.currencyEvidence,
                identityReviewReason = payment.identityReviewReason,
                currencyRolesJson = payment.currencyRolesJson,
                currencyReviewRequired = payment.currencyReviewRequired, currencyDecisionSource = payment.currencyDecisionSource,
            )
        } else {
            StructuredNotificationEvent(
                eventId = eventId,
                fingerprint = fingerprint,
                sourcePackage = input.sourcePackage,
                eventType = output?.eventType ?: NotificationEventType.OTHER,
                parserVersion = parser?.version ?: "unknown",
                parseStatus = output?.parseStatus ?: ParseStatus.UNPARSED,
                direction = output?.direction ?: FinanceDirection.UNKNOWN,
                amountMinor = output?.amountMinor ?: 0,
                currency = output?.currency ?: "CNY",
                paymentChannel = output?.paymentChannel ?: "",
                merchant = output?.merchant ?: "",
                counterparty = output?.counterparty ?: "",
                confidence = output?.confidence ?: 0,
                occurredAtMs = output?.occurredAtMs ?: input.receivedAtMs,
                receivedAtMs = input.receivedAtMs,
            )
        }

        // Screenshot events (Task 24.1 R4) archive under their evidence identity
        // instead of the platform key: Samsung reuses one notification key for
        // every screenshot, so key-based history silently kept only the first.
        val archiveInput = if (input.screenshotEvent) {
            val auxiliary = ScreenshotEvidence.auxiliaryIdentity(
                input.sourcePackage,
                input.eventTimeMs,
                input.postTime,
            )
            val evidenceIdentity = ScreenshotEvidence.archiveIdentity(input.mediaFingerprint, auxiliary)
            if (evidenceIdentity.isBlank()) input else input.copy(identityOverride = evidenceIdentity)
        } else {
            input
        }

        // Pipeline 1 - Notification Archive (NotiStar-style). The classifier
        // drops ongoing/progress/live readouts here; nothing below this line is
        // allowed to influence it, and it never writes Finance data.
        archivePipeline.consume(
            accountId = current.accountId,
            archiveEntitled = current.archiveEntitled,
            input = archiveInput,
            structured = structured,
            identityKey = archiveInput.identityOverride.ifBlank {
                archiveInput.notificationKey.ifBlank {
                    "${archiveInput.sourcePackage}|${archiveInput.notificationId}|${archiveInput.tag}"
                }
            },
        )

        // Pipeline 2 - Payment Recognition. It runs on every finance-entitled
        // capture, independent of archiving: a finance-only account whose
        // history is not saved still books its payments.
        paymentPipeline.consume(
            accountId = current.accountId,
            financeEntitled = current.financeEntitled,
            input = paymentInput,
            // Every payment capture reaches the server under [eventId]: either as
            // a structured event (amount + direction known) or as a pending hint
            // (incomplete money shape, published below). The recognition must
            // remember that identity for both, otherwise a hint confirmed on Web
            // /finance can never be matched back to the local row and the Android
            // 「待核实 / 待确认」list keeps showing an already confirmed payment
            // (real device evidence 2026-09-12, ¥104.49 / 招商银行).
            uploadEventId = if (payment != null) eventId else "",
        )
        if (!current.financeEntitled) return
        if (payment != null && paymentHook != null) {
            payment = paymentHook.prepareIdentity(current.accountId, paymentInput, payment)
            structured = structured.copy(identityReviewReason = payment.identityReviewReason,
                parseStatus = if (payment.confirmed && payment.identityReviewReason.isBlank() && payment.amountMinor > 0 && payment.direction != FinanceDirection.UNKNOWN)
                    ParseStatus.PARSED else if (payment.amountMinor > 0 && payment.direction != FinanceDirection.UNKNOWN) ParseStatus.CANDIDATE else ParseStatus.UNPARSED)
        }
        if (payment != null) {
            // One trace line per payment event so a real device log shows the
            // exact identity that later has to appear in the finance ledger.
            CaptureTrace.stage(
                CaptureTrace.traceId(input.notificationKey, input.sourcePackage, input.notificationId),
                "finance-parsed",
                "eventId=$eventId pkg=${input.sourcePackage} channel=${input.channelId.ifBlank { "-" }} " +
                    "source=${input.sourceType} amountKnown=${payment.amountMinor > 0} direction=${payment.direction} " +
                    "merchantKnown=${payment.merchant.isNotBlank() || payment.counterparty.isNotBlank()} " +
                    "status=${if (structured.parseStatus == ParseStatus.PARSED) "CONFIRMED_PAYMENT" else "PAYMENT_LIKELY"} " +
                    "confidence=${structured.confidence}",
            )
            // Only a payment with a *complete* money shape may leave the device:
            // the server rejects parsed/candidate events without an amount or a
            // direction (`structured_fields_required`), and an event the server
            // rejects can never become a Finance transaction. Amount-unknown and
            // direction-unknown hints stay local (90 second enrichment ticket)
            // where the user completes them, and the confirmed booking is
            // uploaded afterwards with the real direction.
            if (payment.amountMinor <= 0 || payment.direction == FinanceDirection.UNKNOWN) {
                // Incomplete or currency/identity-unproven payment: publish as a
                // pending hint so /finance and the app share one cloud pending
                // source of truth, and never drop it as unparsed.
                archiveSink?.markFinanceOutcome(current.accountId, eventId, "pending")
                enqueuePendingHint(
                    accountId = current.accountId,
                    sourceEventId = eventId,
                    sourceType = when (input.sourceType) {
                        "sms" -> "sms"
                        "bank" -> "bank"
                        else -> "notification"
                    },
                    sourcePackage = input.sourcePackage,
                    appLabel = paymentHook?.appLabelFor(input).orEmpty(),
                    amountMinor = payment.amountMinor.takeIf { it > 0 },
                    direction = payment.direction.name,
                    merchant = payment.merchant.ifBlank { payment.counterparty },
                    currency = payment.currency,
                    amountExponent = payment.amountExponent,
                    confidence = structured.confidence,
                    recognitionStatus = when {
                        payment.amountMinor > 0 -> "PAYMENT_LIKELY"
                        else -> "INSUFFICIENT_INFORMATION"
                    },
                    reasons = (payment.reasons + listOfNotNull(
                        payment.identityReviewReason.takeIf { it.isNotBlank() },
                        "local_incomplete_payment",
                    )).distinct(),
                    parserVersion = payment.parserVersion,
                    providerReference = payment.providerReference,
                    paymentChannel = payment.paymentChannel,
                    lifecycleIdentity = paymentMessageProof(input),
                    occurredAtMs = input.receivedAtMs,
                    currencyReviewRequired = payment.currencyReviewRequired,
                )
                return
            }
            val payloadForPayment = StructuredEventJson.ingestPayload("1", current.deviceId, eventId, structured)
            // The archive now owns the non-terminal state: pending until the
            // server answers with a transaction id (or fails).
            val localTransactionId = paymentHook?.localFinanceTransactionId(current.accountId, eventId).orEmpty()
            archiveSink?.markFinanceOutcome(current.accountId, eventId,
                if (localTransactionId.isNotBlank()) "confirmed" else "pending", localTransactionId)
            queueFor(current.accountId).enqueue(eventId, payloadForPayment)
            return
        }
        if (output == null) return
        if (output.parseStatus == ParseStatus.UNPARSED && output.eventType !in setOf(
                NotificationEventType.TRANSACTION, NotificationEventType.REFUND,
            )
        ) {
            return
        }
        val payload = StructuredEventJson.ingestPayload("1", current.deviceId, eventId, structured)
        queueFor(current.accountId).enqueue(eventId, payload)
    }

    /**
     * A system notification disappeared. History keeps whatever was captured;
     * only the lifecycle state changes.
     */
    fun onRemoved(input: NotificationCaptureInput) {
        val current = account() ?: return
        if (current.financeEntitled) {
            paymentLifecycleRegistry.markRemoved(current.accountId, input)
        }
        if (current.archiveEntitled) {
            archiveSink?.markRemoved(current.accountId, input)
        }
    }

    /** Drains the current account's offline queue. Retryable failures stay queued. */
    fun flushDetailed(): FlushResult {
        val current = account() ?: return FlushResult(0, 0, 0, authenticationRequired = true, retryableFailures = 0)
        return flushDetailed(current)
    }

    /**
     * Queues one structured event for the current account. Used by the in-app
     * verification screen when a local-only payment is confirmed; the same
     * queue, transport and idempotency rules apply.
     */
    fun enqueue(operationId: String, payload: String): Boolean {
        if (operationId.isBlank() || payload.isBlank()) return false
        val current = account() ?: return false
        if (!current.financeEntitled) return false
        return runCatching { queueFor(current.accountId).enqueue(operationId, payload) }.isSuccess
    }

    /** A manual unit decision never rewrites the original immutable ingest. */
    fun enqueueCurrencyConfirmation(accountId:String,operationId:String,eventId:String,currency:String,amountMinor:Long,
                                    direction:String,merchant:String,occurredAtMs:Long):Boolean {
        val current=account()?:return false
        if(current.accountId!=accountId||!current.financeEntitled||eventId.isBlank()||operationId.isBlank()||
            currency !in uk.thewyj.app.finance.CurrencyMoney.digits||amountMinor !in 1L..10_000_000_000_000L||
            direction.lowercase() !in setOf("expense","income","refund"))return false
        val body=org.json.JSONObject().put("event_id",eventId).put("device_id",current.deviceId).put("edits",org.json.JSONObject()
            .put("currency",currency).put("amount_minor",amountMinor).put("amount_exponent",uk.thewyj.app.finance.CurrencyMoney.digits.getValue(currency))
            .put("direction",direction.lowercase()).put("merchant",merchant).put("occurred_at_ms",occurredAtMs)).toString()
        return runCatching {
            val queue=queueFor(accountId)
            val previous=queue.peekRequests().firstOrNull{it.operationId==operationId}
            if(previous!=null&&(previous.path!=OfflineNotificationQueue.CURRENCY_CONFIRM_PATH||previous.body!=body))return@runCatching false
            queue.enqueueRequest(operationId,OfflineNotificationQueue.CURRENCY_CONFIRM_PATH,body)
            queue.peekRequests().any{it.operationId==operationId&&it.body==body}
        }.getOrDefault(false)
    }

    /** Operation ids still waiting for an upload for the current account. */
    fun queuedOperationIds(): Set<String> {
        val current = account() ?: return emptySet()
        return runCatching {
            queueFor(current.accountId).peekRequests().map { it.operationId }.toSet()
        }.getOrDefault(emptySet())
    }

    /**
     * Task 24.1 P0-3: queues the pending hint for an incomplete payment so the
     * same pending state is visible on Web /finance. Identity is the capture's
     * structured event id, so replays and restarts never duplicate it.
     */
    fun enqueuePendingHint(
        accountId: String,
        sourceEventId: String,
        sourceType: String,
        sourcePackage: String,
        appLabel: String,
        amountMinor: Long?,
        direction: String,
        merchant: String,
        currency: String,
        confidence: Int,
        recognitionStatus: String,
        reasons: List<String>,
        parserVersion: String,
        providerReference: String = "",
        paymentChannel: String = "",
        lifecycleIdentity: String = "",
        occurredAtMs: Long = 0L,
        amountExponent: Int? = null,
        currencyReviewRequired: Boolean = false,
    ): Boolean {
        if (accountId.isBlank() || sourceEventId.isBlank()) return false
        val current = account() ?: return false
        if (!current.financeEntitled) return false
        val payload = StructuredEventJson.hintPayload(
            deviceId = current.deviceId,
            sourceEventId = sourceEventId,
            sourceType = sourceType,
            sourcePackage = sourcePackage,
            appLabel = appLabel,
            amountMinor = amountMinor,
            direction = direction,
            merchant = merchant,
            currency = currency,
            confidence = confidence,
            recognitionStatus = recognitionStatus,
            reasons = reasons,
            parserVersion = parserVersion,
            providerReference = providerReference,
            paymentChannel = paymentChannel,
            lifecycleIdentity = lifecycleIdentity,
            occurredAtMs = occurredAtMs,
            amountExponent = amountExponent,
            currencyReviewRequired = currencyReviewRequired,
        )
        return runCatching {
            queueFor(current.accountId).enqueueHint("hint:$sourceEventId", payload)
        }.isSuccess
    }

    /** Full queued uploads, including the last server rejection reason. */
    fun queuedRequests(): List<QueuedNotificationRequest> {
        val current = account() ?: return emptyList()
        return runCatching { queueFor(current.accountId).peekRequests() }.getOrDefault(emptyList())
    }

    /** Drop only the exact ignored payment's unsent operations, never history. */
    fun cancelQueuedPayment(eventId: String): Int {
        val current = account() ?: return 0
        if (!current.financeEntitled || eventId.isBlank()) return 0
        val queue = queueFor(current.accountId)
        val ids = setOf(eventId, "hint:$eventId")
        val matching = queue.peekRequests().filter { it.operationId in ids }
        matching.forEach { queue.remove(it.operationId) }
        return matching.size
    }

    private fun flushDetailed(current: CaptureAccount): FlushResult {
        val ingestQueue = queueFor(current.accountId)
        if (!current.financeEntitled) {
            return FlushResult(0, ingestQueue.pendingCount(), 0, authenticationRequired = false, retryableFailures = 0)
        }
        paymentHook?.refreshCurrencyContext(current.accountId, current.sessionToken, transport)
        paymentHook?.prepareLocalBookings(current.accountId, current.deviceId)
        var uploaded = 0
        var discardedInvalid = 0
        var authenticationRequired = false
        var retryableFailures = 0
        val outcomes = mutableListOf<IngestOutcome>()
        val rejected = mutableListOf<RejectedIngest>()
        for (request in ingestQueue.retryCurrencyProtocolUpgrades()) {
            // A payload the server already refused repeatedly would spin on
            // every flush; keep it (nothing is deleted) but stop re-uploading
            // until the app is updated or the user removes the account data.
            if (request.attempts >= OfflineNotificationQueue.MAX_UPLOAD_ATTEMPTS) {
                rejected += RejectedIngest(request.operationId, request.lastError.ifBlank { "反复被服务端拒绝" }, request.attempts)
                continue
            }
            val response = runCatching {
                transport.post(request.path, current.sessionToken, request.body)
            }.getOrElse {
                retryableFailures += 1
                break
            }
            when {
                response.ok -> {
                    // Record the backend result for the same event id so the
                    // device log ends with the real transaction id.
                    runCatching {
                        val json = org.json.JSONObject(response.body)
                        if (uk.thewyj.app.task21.payment.PaymentReconciliation.isRequest(request.body)) {
                            if (paymentHook?.onReconciliationReceipt(current.accountId, request.operationId, response.body) == true) {
                                ingestQueue.remove(request.operationId)
                                uploaded += 1
                            } else {
                                val pending = json.optJSONArray("operation_results")?.optJSONObject(0)
                                if (pending?.optString("reconciliation_status") == "pending")
                                    ingestQueue.markRejected(request.operationId, pending.optString("reason", "reconciliation_pending"))
                                else if(pending?.optString("reconciliation_status")=="applied")
                                    ingestQueue.markRejected(request.operationId,"local_reconciliation_receipt_conflict")
                                retryableFailures += 1
                            }
                            return@runCatching
                        }
                        val result = json.optJSONArray("operation_results")?.optJSONObject(0)
                        val transactionId = result?.optString("transaction_id").orEmpty()
                        val candidateId = result?.optString("candidate_id").orEmpty()
                        val eventId = result?.optJSONObject("event")?.optString("event_id").orEmpty()
                        if(request.path==OfflineNotificationQueue.CURRENCY_CONFIRM_PATH) {
                            val intended=org.json.JSONObject(request.body)
                            val edits=intended.getJSONObject("edits")
                            val actual=result?.optJSONObject("transaction")
                            if(transactionId.isBlank()||actual==null){retryableFailures+=1;return@runCatching}
                            if(eventId!=intended.getString("event_id")||actual.optString("currency")!=edits.getString("currency")||
                                actual.optLong("amount_minor")!=edits.getLong("amount_minor")||actual.optString("direction")!=edits.getString("direction")) {
                                val row=ingestQueue.markRejected(request.operationId,"currency_receipt_conflict")
                                rejected+=RejectedIngest(request.operationId,"currency_receipt_conflict",row?.attempts?:1)
                                retryableFailures+=1;return@runCatching
                            }
                        }
                        if (paymentHook?.localFinanceTransactionId(current.accountId, request.operationId)?.isNotBlank() == true &&
                            transactionId.isBlank()) {
                            // An HTTP success without a ledger receipt cannot
                            // acknowledge a locally booked transaction.
                            retryableFailures += 1
                            return@runCatching
                        }
                        outcomes.add(
                            IngestOutcome(
                                operationId = request.operationId,
                                eventId = eventId.ifBlank { request.operationId },
                                transactionId = transactionId,
                                candidateId = candidateId,
                            ),
                        )
                        // P0-2: a booked event closes its local pending state.
                        if (transactionId.isNotBlank()) {
                            paymentHook?.onFinanceOutcome(
                                    accountId = current.accountId,
                                    eventId = eventId.ifBlank { request.operationId },
                                    transactionId = transactionId,
                                )
                        }
                        // Persist the receipt before removing the durable request.
                        ingestQueue.remove(request.operationId)
                        uploaded += 1
                        CaptureTrace.stage(
                            eventId.ifBlank { request.operationId },
                            "finance-api-ok",
                            "transactionId=${transactionId.ifBlank { "-" }} candidateId=${candidateId.ifBlank { "-" }}",
                        )
                    }.onFailure { retryableFailures += 1 }
                }
                response.status in setOf(400, 404, 409) -> {
                    val reason = ingestFailureReason(response)
                    // P0 root cause: a "duplicate" answer used to be trusted on
                    // its own, so an event the server had *seen* but never
                    // actually booked (no transaction, no candidate) was deleted
                    // from the queue - the amount was recognised and the payment
                    // silently never reached Finance. Only a duplicate that
                    // carries a real ledger identity may drop the payload.
                    val localTransactionId = paymentHook?.localFinanceTransactionId(current.accountId, request.operationId).orEmpty()
                    val receipt = runCatching { org.json.JSONObject(response.body).optJSONArray("operation_results")
                        ?.optJSONObject(0)?.optString("transaction_id").orEmpty() }.getOrDefault("")
                    if (ingestWasAlreadyHandled(response.body) && ingestOwnsLedgerIdentity(response.body) &&
                        (localTransactionId.isBlank() || receipt.isNotBlank())) {
                        // The server already has this exact event: nothing to
                        // keep (a replay is not a lost payment).
                        if (receipt.isNotBlank()) paymentHook?.onFinanceOutcome(current.accountId, request.operationId, receipt)
                        ingestQueue.remove(request.operationId)
                        discardedInvalid += 1
                    } else {
                        if (ingestWasAlreadyHandled(response.body)) {
                            CaptureTrace.stage(
                                request.operationId,
                                "finance-api-duplicate-without-ledger",
                                "status=${response.status} reason=$reason",
                            )
                        }
                        // Real client/server contract failure. Never drop the
                        // payload silently: record why and surface it.
                        val updated = ingestQueue.markRejected(request.operationId, reason)
                        if (localTransactionId.isBlank()) archiveSink?.markFinanceOutcome(current.accountId, request.operationId, "failed")
                        rejected += RejectedIngest(
                            operationId = request.operationId,
                            reason = reason,
                            attempts = updated?.attempts ?: (request.attempts + 1),
                        )
                        CaptureTrace.stage(request.operationId, "finance-api-rejected", "status=${response.status} reason=$reason")
                    }
                }
                response.status in setOf(401, 403) -> {
                    authenticationRequired = true
                    break
                }
                else -> {
                    retryableFailures += 1
                    break
                }
            }
        }
        return FlushResult(
            uploaded = uploaded,
            pending = ingestQueue.pendingCount(),
            discardedInvalid = discardedInvalid,
            authenticationRequired = authenticationRequired,
            retryableFailures = retryableFailures,
            outcomes = outcomes,
            rejected = rejected,
        )
    }

    fun flush(): Int = flushDetailed().uploaded

    companion object {
        /**
         * Reads the stable error code the API returns so the user sees
         * 「同步被拒绝：payment_channel_invalid」 instead of an endless
         * 「等待同步」. Falls back to the HTTP status.
         */
        fun ingestFailureReason(response: IngestResponse): String {
            val code = runCatching {
                org.json.JSONObject(response.body).optString("code").orEmpty()
            }.getOrDefault("")
            if (code.isNotBlank()) return code.take(60)
            val error = runCatching {
                org.json.JSONObject(response.body).optString("error").orEmpty()
            }.getOrDefault("")
            return error.ifBlank { "http_${response.status}" }.take(60)
        }

        /**
         * True when a 4xx answer proves the server already owns this event
         * (idempotent replay or an accepted duplicate), which is the only case
         * where removing the queued payload loses nothing.
         */
        fun ingestWasAlreadyHandled(body: String): Boolean = runCatching {
            val json = org.json.JSONObject(body)
            val result = json.optJSONArray("operation_results")?.optJSONObject(0)
            json.optBoolean("duplicate") ||
                result?.optBoolean("duplicate") == true ||
                result?.optBoolean("idempotent_replay") == true
        }.getOrDefault(false)

        /**
         * True only when the server's answer proves it owns a real ledger record
         * for this event (a booked transaction or a reviewable candidate).
         * A bare `duplicate: true` without either id means the event was seen but
         * never persisted, so the device must keep it and report the failure.
         */
        fun ingestOwnsLedgerIdentity(body: String): Boolean = runCatching {
            val json = org.json.JSONObject(body)
            val result = json.optJSONArray("operation_results")?.optJSONObject(0) ?: return@runCatching false
            result.optString("transaction_id").isNotBlank() || result.optString("candidate_id").isNotBlank()
        }.getOrDefault(false)
    }
}
