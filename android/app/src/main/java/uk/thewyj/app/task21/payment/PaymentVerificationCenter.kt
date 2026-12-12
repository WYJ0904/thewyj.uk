package uk.thewyj.app.task21.payment

import uk.thewyj.app.R
import android.content.Context
import kotlinx.coroutines.runBlocking
import uk.thewyj.app.core.auth.SecureCredentialStore
import uk.thewyj.app.core.network.ApiCall
import uk.thewyj.app.core.network.ThewyjApiClient
import uk.thewyj.app.core.network.PendingReviewIdentity
import uk.thewyj.app.task21.FinanceDirection
import uk.thewyj.app.task21.NotificationCapturePipeline
import uk.thewyj.app.task21.NotificationEventType
import uk.thewyj.app.task21.NotificationFingerprint
import uk.thewyj.app.task21.NotificationSessionProvider
import uk.thewyj.app.task21.ParseStatus
import uk.thewyj.app.task21.StructuredEventJson
import uk.thewyj.app.task21.StructuredNotificationEvent
import uk.thewyj.app.task21.QueuedNotificationRequest
import uk.thewyj.app.task21.store.NotificationDatabase
import uk.thewyj.app.task21.store.PaymentRecognitionStoreContract
import uk.thewyj.app.task21.store.RoomPaymentRecognitionStore
import uk.thewyj.app.task21.store.RoomNotificationStore

/**
 * Everything the in-app "待核实 / 待确认交易" surface needs, shared by the
 * notification action and the Compose screen.
 *
 * Booking rules (single ledger, no second bookkeeping system):
 *  - A recognition whose structured event was uploaded (amount known at capture)
 *    is confirmed on the Finance page through the existing Task 16/17 candidate
 *    API. This screen only deep links to it.
 *  - A local-only recognition (amount unknown at capture, then verified by the
 *    90 second Accessibility ticket or typed by the user) is booked by this
 *    device: the structured event is uploaded once, under a deterministic event
 *    id, and the server creates the canonical transaction.
 */
class PaymentVerificationCenter(
    context: Context,
    hintedStore: PaymentRecognitionStoreContract? = null,
    hintedArchive: RoomNotificationStore? = null,
    private val hintedQueuedRequests: (() -> List<QueuedNotificationRequest>)? = null,
    hintedHintSync: PaymentHintSync? = null,
    private val resources: () -> android.content.res.Resources = { context.applicationContext.resources },
) {
    private val app = context.applicationContext
    private val sessions = NotificationSessionProvider(app)
    private val pipeline = NotificationCapturePipeline.create(app, sessions)
    private val store: PaymentRecognitionStoreContract =
        hintedStore ?: RoomPaymentRecognitionStore(NotificationDatabase.get(app))
    private val hook = AndroidPaymentRecognitionHook.get(app)
    private val tickets = PaymentTicketEngine()
    private val hintSync = hintedHintSync ?: PaymentHintSync(app)
    private val api = ThewyjApiClient()
    private val archive by lazy { hintedArchive ?: RoomNotificationStore(NotificationDatabase.get(app)) }

    data class Item(
        val recognitionId: String,
        val candidateId: String,
        val sourcePackage: String,
        val appLabel: String,
        val state: String,
        val amountMinor: Long?,
        val direction: FinanceDirection,
        val merchant: String,
        val hasEdits: Boolean,
        val ocrSuggested: Boolean,
        val uploaded: Boolean,
        val ticketActive: Boolean,
        val occurredAtMs: Long,
        val financeTransactionId: String,
        val syncState: SyncState,
        val authority: Authority,
        val notice: String,
        /** Local queued recovery, displayed separately from canonical pending. */
        val recoveryOnly: Boolean = false,
        /** The exact server identity, shared with Web Finance. */
        val canonicalIdentity: String = "",
        val canonicalState: String = "",
        val eventIds: Set<String> = emptySet(),
        val remoteOnly: Boolean = false,
        val localAmountMinor: Long? = null,
        val localDirection: FinanceDirection = FinanceDirection.UNKNOWN,
        val localEvidencePending: Boolean = false,
        val evidenceConflict: Boolean = false,
        val ticketId: String = "",
        val ticketExpiresAtMs: Long = 0,
        val currency: String = "CNY",
        val localCurrency: String = "CNY",
        val moneyUnitReview: Boolean = false,
        val currencyReviewRequired: Boolean = false,
        val observedAmountDecimal: String? = null,
    ) {
        val displayAmountMinor: Long? get() = amountMinor?.takeIf { it > 0 }
            ?: localAmountMinor.takeUnless { evidenceConflict }
        val displayCurrency: String get() = if (amountMinor != null && amountMinor > 0) currency else localCurrency
        val displayDirection: FinanceDirection get() = if (direction == FinanceDirection.UNKNOWN && !evidenceConflict) localDirection else direction
        val needsAmount: Boolean get() = moneyUnitReview || amountMinor == null || amountMinor <= 0 || currency !in uk.thewyj.app.finance.CurrencyMoney.digits
        val needsVerification: Boolean get() = needsAmount || direction == FinanceDirection.UNKNOWN
        /** This device may create the canonical transaction for the item. */
        val deviceBooks: Boolean get() = authority == Authority.DEVICE
    }

    enum class SyncState { NONE, LOCAL_ONLY, PENDING_SYNC, SYNCED, SYNC_FAILED, SYNC_REJECTED, UNRESOLVED_REMOTE }

    /**
     * Which side owns the booking. A recognition that captured an amount was
     * uploaded and becomes a server candidate (the Finance page confirms it).
     * An amount-unknown hint that this device later verifies remains device
     * owned even though it already has an upload event id: confirmAndBook uses
     * that same id, so the server creates one transaction and atomically closes
     * the pending hint instead of asking the user to type the amount again.
     */
    enum class Authority { NEEDS_AMOUNT, DEVICE, SERVER }

    data class BookResult(
        val ok: Boolean,
        val message: String,
        val transactionId: String = "",
        val syncState: SyncState = SyncState.NONE,
    )

    data class IgnoreResult(
        val ok: Boolean,
        val message: String,
    )

    data class FlushOutcome(val uploaded: Int, val rejected: List<String>)

    /** Creates a fresh 90 second ticket for a recognition the user asked for. */
    fun startVerification(recognitionId: String): PaymentTicket? {
        val account = sessions.currentAccount() ?: return null
        if (!account.financeEntitled) return null
        return runCatching {
            val record = store.recognition(account.accountId, recognitionId) ?: return@runCatching null
            hook.coordinator().restartVerification(account.accountId, recognitionId)?.copy(sourceUid = record.sourceUid)
        }.getOrNull()
    }

    /** Resolve only this account's current ticket; opening never extends its expiry. */
    fun verificationTarget(recognitionId: String): PaymentTicket? {
        val account = sessions.currentAccount()?.takeIf { it.financeEntitled } ?: return null
        val record = store.recognition(account.accountId, recognitionId) ?: return null
        return store.activeTicketForPackage(account.accountId, record.sourcePackage)?.takeIf {
            it.recognitionId == recognitionId && tickets.isActive(it)
        }?.copy(sourceUid = record.sourceUid)
    }

    /** Finance deep link: only an exact pending server event may reopen a ticket. */
    fun startVerificationForEvent(eventId: String): PaymentTicket? {
        val account = sessions.currentAccount() ?: return null
        if (!account.financeEntitled || eventId.isBlank()) return null
        val credentials = SecureCredentialStore(app).loadActive() ?: return null
        val summary = runBlocking { api.pendingReviewSummary(credentials.accessToken, listOf(eventId)) }
        if (summary !is ApiCall.Success) return null
        val pending = summary.value.records.firstOrNull {
            it.state == "pending" && eventId in (it.eventIds + it.eventId)
        } ?: return null
        val archive = RoomNotificationStore(NotificationDatabase.get(app))
        val recognition = (pending.eventIds + pending.eventId).firstNotNullOfOrNull { id ->
            val sourceIds = archive.recognitionSourceEventIds(account.accountId, id)
            sourceIds.firstNotNullOfOrNull { store.recognitionBySourceEvent(account.accountId, it) }
                ?: store.recognitionByUploadEvent(account.accountId, id)
        } ?: return null
        if (recognition.state !in ATTENTION_STATES) return null
        return startVerification(recognition.recognitionId)
    }

    fun account() = runCatching { sessions.currentAccount() }.getOrNull()

    /** The first paint shows only unsent Room work in the separate recovery area. */
    fun localItems(accountId: String): List<Item> = buildItems(accountId, null, includeAllLocal = true)

    fun cachedObservation(accountId: String): PaymentHintSync.Result? = CanonicalPendingCache(app, accountId).observation()

    fun observationIsCurrent(accountId: String, observation: PaymentHintSync.Result): Boolean =
        (observation.accountId.isBlank() || observation.accountId == accountId) &&
            (observation.observationVersion < 0 || CanonicalPendingCache(app, accountId).revision() == observation.observationVersion)

    /** Called only from a background IO coroutine after the first local paint. */
    suspend fun reconcile(accountId: String): PaymentHintSync.Result? {
        val localAccount = sessions.currentAccount()
        if (localAccount?.accountId == accountId && localAccount.financeEntitled) {
            LocalPaymentLedger.recover(app, accountId, localAccount.deviceId)
            pipeline.flushDetailed()
        }
        // Retry enrichment and pull terminal state after the local first paint.
        val pulled = runCatching { hintSync.sync() }.getOrNull()
        val credentials = runCatching { SecureCredentialStore(app).loadActive() }.getOrNull()
        val localBefore = store.recognitionsByState(accountId, ATTENTION_STATES, 200)
        val requested = localBefore.flatMap { recognition ->
            listOf(recognition.uploadEventId) + archive.structuredEventIdsForRecognition(accountId, recognition.sourceEventId)
        }.filter(String::isNotBlank).distinct()
        val cache = CanonicalPendingCache(app, accountId)
        var pullEpoch = cache.beginObservation()
        var summary = if (credentials != null && credentials.accessToken.isNotBlank()) {
            api.pendingReviewSummary(credentials.accessToken, requested)
        } else null
        if (summary is ApiCall.Failure && summary.status == 401 &&
            uk.thewyj.app.AppGraph.sessionRepository.refresh() == uk.thewyj.app.core.session.RefreshWorkResult.SUCCESS) {
            val refreshed = SecureCredentialStore(app).loadActive()
            if (refreshed != null && refreshed.account.id == accountId) {
                pullEpoch = cache.beginObservation()
                summary = api.pendingReviewSummary(refreshed.accessToken, requested)
            }
        }
        return when (summary) {
            is ApiCall.Success -> hintSync.applySummary(accountId, summary.value, pullEpoch)
            else -> pulled?.takeIf { it.completeObservation } ?: cache.observation()?.copy(fromCache = true)
        }
    }

    /** Re-read Room after cloud terminal outcomes have been persisted. */
    fun reconciledItems(accountId: String, observation: PaymentHintSync.Result?): List<Item> =
        if (observation != null && observation.accountId.isNotBlank() && observation.accountId != accountId) emptyList()
        else buildItems(accountId, observation, includeAllLocal = observation?.completeObservation != true)

    private fun buildItems(
        accountId: String,
        observation: PaymentHintSync.Result?,
        includeAllLocal: Boolean,
    ): List<Item> {
        val queued = hintedQueuedRequests?.invoke() ?: pipeline.queuedRequests()
        val queue = queued.map { it.operationId }.toSet()
        val rejections = queued.filter { it.lastError.isNotBlank() }.associate { it.operationId to it.lastError }
        val visible = store.recognitionsByState(accountId, ATTENTION_STATES, 200)
            .distinctBy(::reviewIdentity)
            .mapNotNull { recognition ->
                val identities = listOf(recognition.uploadEventId) +
                    archive.structuredEventIdsForRecognition(accountId, recognition.sourceEventId)
                if (identities.any { observation?.observedStates?.get(it) in setOf("confirmed", "ignored", "rejected", "superseded", "expired", "deleted") })
                    return@mapNotNull null
                val bookingId = bookingEventId(recognition)
                val candidate = store.candidateForRecognition(accountId, recognition.recognitionId)
                val incompleteMoney = !PaymentAutoBook.hasCompleteMoney(candidate?.effectiveAmountMinor ?: recognition.amountMinor,
                    candidate?.effectiveDirection?.takeIf(String::isNotBlank) ?: recognition.direction)
                val unsent = identities.any { it in queue || "hint:$it" in queue } || bookingId in queue ||
                    incompleteMoney ||
                    recognition.state == PaymentRecognitionState.ENRICHMENT_VERIFIED.name ||
                    store.ticketsForRecognition(accountId, recognition.recognitionId).any(tickets::isActive)
                if (includeAllLocal) {
                    if (unsent) recognition to true else null
                } else when (PendingReviewVisibility.classify(
                    identities.filter(String::isNotBlank).toSet(),
                    bookingEventId(recognition),
                    observation?.takeIf { it.completeObservation }?.pendingEventIds,
                    queue,
                )) {
                    PendingReviewVisibility.Placement.CANONICAL -> recognition to false
                    PendingReviewVisibility.Placement.RECOVERY -> recognition to true
                    PendingReviewVisibility.Placement.HIDDEN ->
                        if (incompleteMoney || (unsent && recognition.state == PaymentRecognitionState.ENRICHMENT_VERIFIED.name)) {
                            recognition to true
                        } else null
                }
            }.sortedBy { it.second }
        val localItems = visible.map { (recognition, recoveryOnly) ->
            val candidate = store.candidateForRecognition(accountId, recognition.recognitionId)
            val ticket = store.ticketsForRecognition(accountId, recognition.recognitionId)
                .maxByOrNull { it.createdAtMs }
            val active = ticket != null && tickets.isActive(ticket)
            val uploaded = recognition.uploadEventId.isNotBlank()
            val transactionId = candidate?.financeTransactionId.orEmpty()
            val bookingId = bookingEventId(recognition)
            val bookingAttempted = recognition.uploadEventId == bookingId
            val eventIds = listOf(recognition.uploadEventId) +
                archive.structuredEventIdsForRecognition(accountId, recognition.sourceEventId)
            val queuedId = (eventIds + bookingId).firstOrNull { it in queue || "hint:$it" in queue }.orEmpty()
            val queuedOperation = if (queuedId in queue) queuedId else "hint:$queuedId"
            Item(
                recognitionId = recognition.recognitionId,
                observedAmountDecimal = store.ticketsForRecognition(recognition.accountId,recognition.recognitionId)
                    .maxByOrNull { it.createdAtMs }?.enrichment?.amountDecimalCandidate,
                candidateId = candidate?.candidateId.orEmpty(),
                sourcePackage = recognition.sourcePackage,
                appLabel = appLabelOf(recognition.sourcePackage),
                state = recognition.state,
                amountMinor = candidate?.effectiveAmountMinor ?: recognition.amountMinor,
                moneyUnitReview = (recognition.currency == "JPY" && uk.thewyj.app.finance.CurrencyRuntimePreferences.sourceExponent(app,accountId,recognition.sourceEventId,recognition.currency) != 0) ||
                    (recognition.identityReviewReason in setOf("currency_review_required","currency_symbol_ambiguous","currency_amount_unproven") && candidate?.editedAmountMinor == null),
                currency = hook.effectiveCurrency(recognition),
                currencyReviewRequired = recognition.currencyReviewRequired,
                localCurrency = hook.effectiveCurrency(recognition),
                direction = directionOf(candidate?.effectiveDirection ?: recognition.direction),
                merchant = candidate?.effectiveMerchant.orEmpty().ifBlank { recognition.merchant },
                hasEdits = candidate?.hasEdits == true,
                ocrSuggested = candidate?.let(::requiresManualOcrReview) == true,
                uploaded = uploaded,
                ticketActive = active,
                ticketId = ticket?.ticketId.orEmpty(),
                ticketExpiresAtMs = ticket?.expiresAtMs ?: 0,
                occurredAtMs = candidate?.effectiveOccurredAtMs ?: recognition.createdAtMs,
                financeTransactionId = transactionId,
                syncState = paymentSyncStateFor(
                    recognition.uploadEventId,
                    transactionId,
                    rejections.containsKey(queuedOperation),
                    queuedOperation in queue,
                    bookingAttempted,
                    observation,
                ),
                authority = authorityOf(recognition),
                notice = rejections[queuedOperation] ?: when (candidate?.reason) {
                    "source_instance_unverified" -> resources().getString(R.string.booking_source)
                    "payment_completion_unproven" -> resources().getString(R.string.booking_proof)
                    else -> ""
                },
                recoveryOnly = recoveryOnly,
                eventIds = eventIds.filter(String::isNotBlank).toSet(),
            )
        }
        if (observation?.completeObservation != true) return localItems
        // A full server observation defines every normal pending card. Room is
        // evidence for the matching identity and an independent recovery cache.
        val pending = observation.pendingRecords.filter { it.state == "pending" && it.id.isNotBlank() }
        val canonical = pending.map { record ->
            val aliases = record.eventIds + record.eventId
            val local = localItems.firstOrNull { item ->
                !item.recoveryOnly && record.sourcePackage.isNotBlank() &&
                    item.sourcePackage == record.sourcePackage && item.eventIds.any { it in aliases }
            }
            val matching = localItems.filter { item -> record.sourcePackage.isNotBlank() &&
                item.sourcePackage == record.sourcePackage && item.eventIds.any { it in aliases } }
            val amounts = matching.mapNotNull { it.amountMinor?.takeIf { amount -> amount > 0 } }.distinct()
            val directions = matching.map { it.direction }.filter { it != FinanceDirection.UNKNOWN }.distinct()
            val localAmount = amounts.singleOrNull()
            val localDirection = directions.singleOrNull() ?: FinanceDirection.UNKNOWN
            val serverDirection = directionOf(record.direction)
            val currencies = matching.map { it.currency }.distinct()
            val conflict = amounts.size > 1 || directions.size > 1 || currencies.size > 1 ||
                (local != null && record.currency in uk.thewyj.app.finance.CurrencyMoney.digits && local.currency in uk.thewyj.app.finance.CurrencyMoney.digits && record.currency != local.currency) ||
                (record.amountMinor != null && localAmount != null && record.amountMinor != localAmount) ||
                (serverDirection != FinanceDirection.UNKNOWN && localDirection != FinanceDirection.UNKNOWN && serverDirection != localDirection)
            (local ?: remotePendingItem(record)).copy(
                canonicalIdentity = record.canonicalId,
                canonicalState = record.state,
                sourcePackage = record.sourcePackage,
                appLabel = PaymentAppLabels.known(record.sourcePackage) ?: record.appLabel.ifBlank { record.sourcePackage.ifBlank { "通知" } },
                amountMinor = record.amountMinor,
                currency = record.currency,
                currencyReviewRequired = record.currencyReviewRequired,
                moneyUnitReview = record.currency == "JPY" && record.amountExponent != 0,
                direction = directionOf(record.direction),
                merchant = record.merchant,
                occurredAtMs = record.occurredAtMs,
                syncState = SyncState.PENDING_SYNC,
                ocrSuggested = false,
                uploaded = true,
                eventIds = aliases.filter(String::isNotBlank).toSet(),
                localAmountMinor = localAmount,
                localDirection = localDirection,
                evidenceConflict = conflict,
                localEvidencePending = (record.amountMinor == null && localAmount != null) ||
                    (serverDirection == FinanceDirection.UNKNOWN && localDirection != FinanceDirection.UNKNOWN),
            )
        }.distinctBy { it.canonicalIdentity }
        return canonical + localItems.filter { local -> local.recoveryOnly && canonical.none { cloud ->
            cloud.sourcePackage.isNotBlank() && cloud.sourcePackage == local.sourcePackage && cloud.eventIds.any { it in local.eventIds }
        } }
    }

    private fun remotePendingItem(record: PendingReviewIdentity) = Item(
        recognitionId = "",
        candidateId = if (record.kind == "candidate") record.id else "",
        sourcePackage = "",
        appLabel = "云端待核实交易",
        state = "REMOTE_PENDING",
        amountMinor = null,
        direction = FinanceDirection.UNKNOWN,
        merchant = "",
        hasEdits = false,
        ocrSuggested = false,
        uploaded = true,
        ticketActive = false,
        occurredAtMs = System.currentTimeMillis(),
        financeTransactionId = "",
        syncState = SyncState.PENDING_SYNC,
        authority = Authority.SERVER,
        notice = "",
        remoteOnly = true,
    )

    /**
     * Where an already uploaded candidate is confirmed: the Finance page, which
     * owns the Task 16/17 candidate API. The event id lets the page focus the
     * exact candidate instead of dropping the user on an unfiltered list.
     */
    fun financeCandidateRoute(recognition: PaymentRecognitionRecord): String =
        "/finance?notification_event=" + recognition.uploadEventId.ifBlank { recognition.sourceEventId }

    /**
     * Saves the user's correction. Machine evidence (`amountMinor`, `direction`,
     * `merchant`) is never overwritten; only the `edited*` fields change.
     */
    fun saveCorrection(
        accountId: String,
        candidateId: String,
        recognitionId: String = "",
        amountMinor: Long?,
        direction: String,
        merchant: String,
        currency: String? = null,
    ): Boolean {
        if (currency != null && !hook.chooseMissingCurrency(accountId, recognitionId, currency)) return false
        return runCatching {
            if (candidateId.isNotBlank()) {
                hook.coordinator().editCandidate(
                    accountId = accountId,
                    candidateId = candidateId,
                    amountMinor = amountMinor,
                    direction = direction,
                    merchant = merchant,
                )
            } else if (recognitionId.isNotBlank()) {
                // Amount-unknown captures have no candidate yet; the user's
                // manual amount is what creates it (P0: the flow used to answer
                // 「修改没有保存，请重试」because there was nothing to edit).
                hook.coordinator().ensureCandidateForRecognition(
                    accountId = accountId,
                    recognitionId = recognitionId,
                    amountMinor = amountMinor,
                    direction = direction,
                    merchant = merchant,
                )
            } else {
                null
            }
        }.getOrNull() != null
    }

    /**
     * Confirms the candidate and books it into the real Task 16/17 ledger.
     *
     * The booking payload is derived from the user's values, is idempotent per
     * recognition (stable event id) and is only ever sent once; a queue failure
     * leaves the payload queued and reports PENDING_SYNC instead of pretending
     * the transaction exists.
     */
    fun confirmAndBook(accountId: String, recognitionId: String): BookResult {
        val recognition = store.recognition(accountId, recognitionId)
            ?: return BookResult(false, resources().getString(R.string.booking_missing))
        if (!PaymentEventSafety.canSettle(recognition.financialPhase)) return BookResult(false, resources().getString(R.string.booking_unsettled))
        val manualCandidate = store.candidateForRecognition(accountId, recognitionId)
        val manualCurrencyResolved = manualCandidate?.editedAmountMinor != null && hook.effectiveCurrency(recognition) in uk.thewyj.app.finance.CurrencyMoney.digits &&
            recognition.identityReviewReason in setOf("currency_review_required","currency_symbol_ambiguous","currency_amount_unproven")
        if (recognition.identityReviewReason.isNotBlank() && !recognition.identityReviewReason.startsWith("identity_unproven_") && !manualCurrencyResolved)
            return BookResult(false, resources().getString(R.string.booking_pending))
        if (hook.effectiveCurrency(recognition) == "JPY" &&
            uk.thewyj.app.finance.CurrencyRuntimePreferences.sourceExponent(app,accountId,recognition.sourceEventId,recognition.currency) != 0 && manualCandidate?.editedAmountMinor == null)
            return BookResult(false,resources().getString(R.string.booking_yen))
        if (authorityOf(recognition) == Authority.SERVER) {
            // Captured with an amount, so the server already owns the candidate.
            // Booking again here would create a second transaction for one
            // payment.
            return BookResult(false, resources().getString(R.string.booking_finance))
        }
        var candidate = store.candidateForRecognition(accountId, recognitionId)
        if (candidate == null) {
            return BookResult(false, resources().getString(R.string.booking_no_amount))
        }
        if (requiresManualOcrReview(candidate)) {
            return BookResult(false, resources().getString(R.string.booking_ocr))
        }
        if (recognition.uploadEventId.isNotBlank()) {
            val observation = runCatching { hintSync.sync() }.getOrNull()
            if (observation?.completeObservation == true &&
                observation.observedStates[recognition.uploadEventId] != "pending"
            ) {
                return BookResult(false, resources().getString(R.string.booking_cloud_changed))
            }
        }
        val draft = runCatching {
            hook.coordinator().confirmCandidate(accountId, candidate.candidateId)
        }.getOrNull() ?: return BookResult(false, resources().getString(R.string.booking_failed))
        candidate = store.candidateForRecognition(accountId, recognitionId) ?: candidate
        if (draft.amountMinor <= 0) return BookResult(false, resources().getString(R.string.booking_enter))
        if (draft.direction.isBlank() || draft.direction == FinanceDirection.UNKNOWN.name) {
            return BookResult(false, resources().getString(R.string.booking_choose))
        }

        val eventId = recognition.uploadEventId.ifBlank { bookingEventId(recognition) }
        val direction = runCatching { FinanceDirection.valueOf(draft.direction) }
            .getOrDefault(FinanceDirection.EXPENSE)
        val event = StructuredNotificationEvent(
            eventId = eventId,
            // Content fingerprint of the verified values, not of the raw
            // notification: this event carries the user-confirmed booking and is
            // identified by the stable event id.
            fingerprint = runCatching {
                NotificationFingerprint.fingerprint(
                    recognition.sourcePackage,
                    eventId,
                    draft.direction,
                    draft.amountMinor.toString(),
                    draft.merchant,
                )
            }
                .getOrDefault(eventId),
            sourcePackage = recognition.sourcePackage,
            eventType = if (direction == FinanceDirection.REFUND) NotificationEventType.REFUND else NotificationEventType.TRANSACTION,
            parserVersion = "verified-on-device",
            parseStatus = ParseStatus.PARSED,
            direction = direction,
            amountMinor = draft.amountMinor,
            currency = hook.effectiveCurrency(recognition),
            amountExponent = uk.thewyj.app.finance.CurrencyMoney.digits[hook.effectiveCurrency(recognition)],
            providerReference = recognition.providerReference,
            financialPhase = recognition.financialPhase, lifecycleReference = recognition.lifecycleReference,
            lifecycleOperation = recognition.lifecycleOperation, lifecycleRevision = recognition.lifecycleRevision,
            referenceNamespace = recognition.referenceNamespace, currencyEvidence = recognition.currencyEvidence,
            paymentChannel = recognition.paymentChannel,
            merchant = draft.merchant,
            counterparty = draft.merchant,
            // The user explicitly confirmed the amount, so this is a real
            // booking rather than a guess; the raw evidence rows still record
            // what the machine originally saw.
            confidence = 950,
            occurredAtMs = draft.occurredAtMs,
            receivedAtMs = draft.occurredAtMs,
        )
        val currencyDecision = event.currency != recognition.currency ||
            recognition.identityReviewReason in setOf("currency_review_required","currency_symbol_ambiguous","currency_amount_unproven") ||
            (recognition.currency=="JPY"&&uk.thewyj.app.finance.CurrencyRuntimePreferences.sourceExponent(app,accountId,recognition.sourceEventId,recognition.currency)!=0)
        val operationId=if(currencyDecision)"currency-confirm:$eventId" else eventId
        val enqueued = runCatching {
            if(currencyDecision)pipeline.enqueueCurrencyConfirmation(accountId,operationId,eventId,event.currency,draft.amountMinor,draft.direction,draft.merchant,draft.occurredAtMs)
            else pipeline.enqueue(eventId, StructuredEventJson.ingestPayload("1", accountDeviceId(), eventId, event))
        }.getOrDefault(false)
        if (!enqueued) return BookResult(false, resources().getString(R.string.booking_save_failed))

        if (recognition.uploadEventId.isBlank()) {
            // Remember the identity this local payment was booked under so a
            // second confirm can never create a second transaction.
            runCatching {
                store.saveRecognition(recognition.copy(uploadEventId = eventId, updatedAtMs = System.currentTimeMillis()))
            }
        }

        val flush = runCatching { pipeline.flushDetailed() }.getOrNull()
        val outcome = flush?.outcomes?.firstOrNull { it.operationId == operationId }
        if (outcome?.transactionId?.isNotBlank() == true) {
            CanonicalPendingCache(app, accountId).terminalize(setOf(eventId), "confirmed", outcome.transactionId)
            runCatching {
                hook.coordinator().markFinanceRecorded(accountId, candidate.candidateId, outcome.transactionId)
            }
            return BookResult(true, resources().getString(R.string.recorded), outcome.transactionId, SyncState.SYNCED)
        }
        // The server refused the payload: report the real reason instead of an
        // endless "waiting to sync" that never completes.
        val rejection = flush?.rejected?.firstOrNull { it.operationId == operationId }
        if (rejection != null) {
            return BookResult(
                ok = false,
                message = resources().getString(R.string.booking_rejected, rejection.reason),
                syncState = SyncState.SYNC_REJECTED,
            )
        }
        val stillQueued = pipeline.queuedOperationIds().contains(operationId)
        return if (stillQueued) {
            BookResult(
                true,
                resources().getString(R.string.booking_local),
                "",
                if (flush?.authenticationRequired == true) SyncState.SYNC_FAILED else SyncState.PENDING_SYNC,
            )
        } else {
            BookResult(true, resources().getString(R.string.booking_submitted), "", SyncState.PENDING_SYNC)
        }
    }

    fun ignore(accountId: String, candidateId: String, recognitionId: String): IgnoreResult {
        val recognition = store.recognition(accountId, recognitionId)
            ?: return IgnoreResult(false, resources().getString(R.string.booking_not_found))
        val archiveIds = RoomNotificationStore(NotificationDatabase.get(app))
            .structuredEventIdsForRecognition(accountId, recognition.sourceEventId).distinct()
        val eventId = when {
            archiveIds.size == 1 -> archiveIds.single()
            recognition.sourceEventId.startsWith("notification#event#") ->
                recognition.sourceEventId.removePrefix("notification#event#")
            else -> recognition.uploadEventId.trim()
        }
        if (eventId.isBlank()) {
            return IgnoreResult(false, resources().getString(R.string.booking_legacy))
        }

        // If this review exists in the shared server set, make the remote state
        // terminal first. Never tell the user it was deleted only to let the
        // next Finance refresh resurrect it.
        val remote = hintSync.dismissRemote(accountId, eventId)
        if (!remote.ok) {
            return IgnoreResult(false, remote.message.ifBlank { resources().getString(R.string.booking_not_deleted) })
        }
        CanonicalPendingCache(app, accountId).terminalize(setOf(eventId), "ignored")

        if (candidateId.isNotBlank()) {
            runCatching { hook.coordinator().rejectCandidate(accountId, candidateId) }
        }
        return runCatching {
            store.saveRecognition(
                recognition.copy(state = PaymentRecognitionState.IGNORED.name, updatedAtMs = System.currentTimeMillis()),
            )
            pipeline.cancelQueuedPayment(eventId)
            PaymentReviewSignals.publish()
            IgnoreResult(true, resources().getString(R.string.booking_ignored))
        }.getOrElse {
            IgnoreResult(false, resources().getString(R.string.booking_not_local))
        }
    }

    /** Flushes queued bookings so the cloud ledger catches up. */
    fun flush(): FlushOutcome = runCatching {
        val result = pipeline.flushDetailed()
        FlushOutcome(result.uploaded, result.rejected.map { it.reason }.distinct())
    }.getOrDefault(FlushOutcome(0, emptyList()))

    private fun accountDeviceId(): String = sessions.currentAccount()?.deviceId.orEmpty()

    private fun appLabelOf(sourcePackage: String): String = PaymentAppLabels.resolve(app, sourcePackage)

    private fun directionOf(value: String): FinanceDirection =
        runCatching { FinanceDirection.valueOf(value) }.getOrDefault(FinanceDirection.UNKNOWN)

    companion object {
        fun requiresManualOcrReview(candidate: PaymentCandidate): Boolean =
            candidate.reason == "ocr_amount_suggestion" && candidate.editedAmountMinor == null &&
                !PaymentAutoBook.hasCompleteMoney(candidate.effectiveAmountMinor, candidate.effectiveDirection)

        val ATTENTION_STATES = listOf(
            PaymentRecognitionState.DETECTED_AMOUNT_UNKNOWN.name,
            PaymentRecognitionState.WAITING_FOR_ENRICHMENT.name,
            PaymentRecognitionState.ENRICHMENT_EXPIRED.name,
            PaymentRecognitionState.ENRICHMENT_VERIFIED.name,
            PaymentRecognitionState.FINANCE_PENDING_CONFIRMATION.name,
            PaymentRecognitionState.VERIFICATION_FAILED.name,
        )

        /**
         * Canonical UI/review identity. Two local rows are folded only when
         * they already prove the same structured event; amount/time proximity
         * is deliberately never used as a dedupe heuristic.
         */
        fun reviewIdentity(recognition: PaymentRecognitionRecord): String =
            recognition.uploadEventId.ifBlank { recognition.sourceEventId }.ifBlank { recognition.recognitionId }

        /** Deterministic so a retry can never book the same payment twice. */
        fun bookingEventId(recognition: PaymentRecognitionRecord): String =
            "pay-verify:" + recognition.recognitionId

        /**
         * Amount-unknown captures stay local until this device verifies them;
         * amount-known captures were uploaded and are confirmed on the Finance
         * page. Legacy rows (created before upload identity was persisted) have
         * a candidate for an amount-known capture, so they are treated as
         * server-owned as well.
         */
        fun authorityOf(recognition: PaymentRecognitionRecord): Authority = when (recognition.state) {
            PaymentRecognitionState.DETECTED_AMOUNT_UNKNOWN.name,
            PaymentRecognitionState.WAITING_FOR_ENRICHMENT.name,
            PaymentRecognitionState.ENRICHMENT_EXPIRED.name,
            PaymentRecognitionState.VERIFICATION_FAILED.name,
            -> Authority.NEEDS_AMOUNT
            PaymentRecognitionState.ENRICHMENT_VERIFIED.name -> Authority.DEVICE
            else -> Authority.SERVER
        }
    }
}

internal fun paymentSyncStateFor(
    uploadEventId: String,
    transactionId: String,
    rejected: Boolean,
    queued: Boolean,
    bookingAttempted: Boolean,
    observation: PaymentHintSync.Result?,
): PaymentVerificationCenter.SyncState = when {
    transactionId.isNotBlank() -> PaymentVerificationCenter.SyncState.SYNCED
    rejected -> PaymentVerificationCenter.SyncState.SYNC_REJECTED
    queued -> PaymentVerificationCenter.SyncState.PENDING_SYNC
    uploadEventId.isNotBlank() && observation?.completeObservation == true &&
        observation.observedStates[uploadEventId] != "pending" -> PaymentVerificationCenter.SyncState.UNRESOLVED_REMOTE
    bookingAttempted -> PaymentVerificationCenter.SyncState.SYNC_FAILED
    uploadEventId.isNotBlank() -> PaymentVerificationCenter.SyncState.PENDING_SYNC
    else -> PaymentVerificationCenter.SyncState.LOCAL_ONLY
}
