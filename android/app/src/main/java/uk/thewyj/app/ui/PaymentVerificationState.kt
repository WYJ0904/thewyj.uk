package uk.thewyj.app.ui

import uk.thewyj.app.R
import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import uk.thewyj.app.task21.payment.PaymentVerificationCenter
import uk.thewyj.app.task21.payment.PaymentHintSync
import uk.thewyj.app.task21.payment.PendingReconciliationPolicy
import uk.thewyj.app.task21.payment.PaymentCountdown

/**
 * Screen state for "待核实 / 待确认交易". All work happens off the main thread:
 * Room, Keystore and the network are never touched from a Compose frame.
 */
class PaymentVerificationState(
    context: Context,
    val accountId: String,
    private val center: PaymentVerificationCenter = PaymentVerificationCenter(context.applicationContext),
    private val resources: () -> android.content.res.Resources = { context.applicationContext.resources },
    private val reconcileOverride: (suspend (String) -> PaymentHintSync.Result?)? = null,
) {
    private var editBaseline: List<String>? = null
    private val reconciliationMutex = Mutex()
    @Volatile private var reconciliationRequested = false
    private var lastCompleteObservation: PaymentHintSync.Result? = null
    private var canonicalMutation = 0L
    private var displayGeneration = 0L
    private var lifecycleGeneration = 0L
    private var active = true
    private val countdown = PaymentCountdown()
    var observationAtMs by mutableStateOf(0L)
    var canonicalObserved by mutableStateOf(false)
    var canonicalCurrent by mutableStateOf(false)
    var reconciling by mutableStateOf(false)

    var items by mutableStateOf<List<PaymentVerificationCenter.Item>>(emptyList())
    var loading by mutableStateOf(true)
    var error by mutableStateOf("")
    var message by mutableStateOf("")
    var editingRecognitionId by mutableStateOf("")
    var amountText by mutableStateOf("")
    var direction by mutableStateOf("EXPENSE")
    var currency by mutableStateOf("")
    var merchantText by mutableStateOf("")
    var busyRecognitionId by mutableStateOf("")
    var busyAction by mutableStateOf("")
    private var refreshGeneration = 0

    fun activate() { active = true; lifecycleGeneration += 1 }
    fun deactivate() { active = false; lifecycleGeneration += 1; displayGeneration += 1 }
    fun remainingMs(item: PaymentVerificationCenter.Item, wallMs: Long = System.currentTimeMillis(),
        elapsedMs: Long = android.os.SystemClock.elapsedRealtime()): Long =
        countdown.remainingMs(item.ticketId, item.ticketExpiresAtMs, wallMs, elapsedMs)

    private fun current(lifecycle: Long, observation: PaymentHintSync.Result? = null): Boolean =
        active && lifecycle == lifecycleGeneration && (observation == null || center.observationIsCurrent(accountId, observation))

    suspend fun refresh() {
        if (!active) return
        val generation = ++refreshGeneration
        val lifecycle = lifecycleGeneration
        val display = displayGeneration
        loading = items.isEmpty()
        error = ""
        try {
            val cached = withContext(Dispatchers.IO) { center.cachedObservation(accountId) }
            val snapshot = cached ?: lastCompleteObservation
            val refreshed = withContext(Dispatchers.IO) {
                if (snapshot != null) center.reconciledItems(accountId, snapshot)
                else center.localItems(accountId)
            }
            if (generation == refreshGeneration && display == displayGeneration && current(lifecycle, snapshot)) {
                // A local signal must not repaint a stale server snapshot over
                // a card that this UI just terminalized. The cloud set changes
                // only when a fresh summary arrives through reconcile().
                val retained = items.filterNot { it.recoveryOnly }.map { it.canonicalIdentity }.toSet()
                items = if (cached != null || snapshot == null) refreshed else
                    refreshed.filter { it.recoveryOnly || it.canonicalIdentity in retained }
                if (snapshot != null) {
                    lastCompleteObservation = snapshot; canonicalObserved = true
                    observationAtMs = snapshot.observedAtMs
                    if (snapshot.fromCache) canonicalCurrent = false
                }
            }
        } catch (cancellation: CancellationException) {
            // Leaving this Compose surface (for example opening WeChat) is a
            // normal lifecycle cancellation, never a user-facing error.
            throw cancellation
        } catch (failure: Throwable) {
            if (generation == refreshGeneration && current(lifecycle)) error = failure.message ?: resources().getString(R.string.check_read_failed)
        } finally {
            if (generation == refreshGeneration && current(lifecycle)) loading = false
        }
    }

    /** Cloud work starts only after the local list has been returned to Compose. */
    suspend fun reconcile() {
        if (!active) return
        val lifecycle = lifecycleGeneration
        reconciliationRequested = true
        reconciliationMutex.withLock {
            if (!current(lifecycle) || !reconciliationRequested) return
            try {
                reconciling = true
                var attempt = 0
                do {
                    reconciliationRequested = false
                    val generation = canonicalMutation
                    val observation = withContext(Dispatchers.IO) {
                        if (reconcileOverride != null) reconcileOverride.invoke(accountId) else center.reconcile(accountId)
                    }
                    if (!current(lifecycle)) return
                    if (generation != canonicalMutation || (observation != null && !current(lifecycle, observation))) {
                        reconciliationRequested = true
                    } else if (observation?.completeObservation == true) {
                        val display = ++displayGeneration
                        val refreshed = withContext(Dispatchers.IO) { center.reconciledItems(accountId, observation) }
                        if (generation == canonicalMutation && display == displayGeneration && current(lifecycle, observation)) {
                            lastCompleteObservation = observation
                            items = refreshed
                            displayGeneration += 1
                            canonicalObserved = true
                            canonicalCurrent = !observation.fromCache
                            observationAtMs = observation.observedAtMs
                            error = ""
                        } else reconciliationRequested = true
                    } else {
                        canonicalCurrent = false
                        error = resources().getString(R.string.check_list_partial)
                    }
                    attempt += 1
                } while (reconciliationRequested && attempt < 2)
            } catch (cancellation: CancellationException) {
                throw cancellation
            } catch (_: Throwable) {
                if (current(lifecycle)) {
                    canonicalCurrent = false
                    error = resources().getString(R.string.check_state_failed)
                }
                // Keep the already rendered local Room result when cloud is slow,
                // unauthorized or unavailable. The next explicit/bounded pull retries.
            } finally {
                reconciling = false
            }
        }
    }

    /** Starts a fresh 90 second enrichment ticket for one recognition. */
    suspend fun startVerification(item: PaymentVerificationCenter.Item) {
        val ticket = withContext(Dispatchers.IO) { center.startVerification(item.recognitionId) }
        message = if (ticket == null) {
            resources().getString(R.string.check_start_failed)
        } else {
            resources().getString(R.string.check_monitor, item.appLabel)
        }
        refresh()
    }

    suspend fun flush() {
        val outcome = withContext(Dispatchers.IO) { center.flush() }
        message = when {
            outcome.rejected.isNotEmpty() ->
                resources().getString(R.string.check_rejected, outcome.rejected.size, outcome.rejected.first())
            outcome.uploaded > 0 -> resources().getString(R.string.check_uploaded, outcome.uploaded)
            else -> resources().getString(R.string.check_no_uploads)
        }
        refresh()
    }

    fun beginEdit(item: PaymentVerificationCenter.Item) {
        editingRecognitionId = item.recognitionId
        currency = item.displayCurrency.takeIf { it in uk.thewyj.app.finance.CurrencyMoney.digits }.orEmpty()
        amountText = item.amountMinor?.takeUnless { item.moneyUnitReview }?.let { runCatching { formatMinor(it, currency) }.getOrNull() }.orEmpty()
        direction = item.direction.name.ifBlank { "EXPENSE" }
        merchantText = item.merchant
        editBaseline = listOf(currency, amountText, direction, merchantText)
    }

    fun cancelEdit() {
        editingRecognitionId = ""
    }

    /** Saves the user's values and, when they are complete, books the payment. */
    suspend fun saveAndConfirm(item: PaymentVerificationCenter.Item, confirm: Boolean) {
        if (currency !in uk.thewyj.app.finance.CurrencyMoney.digits) { message = resources().getString(R.string.check_currency_first); return }
        val amount = parseMinor(amountText, currency)
        if (confirm && (amount == null || amount <= 0)) {
            message = resources().getString(R.string.check_valid_amount)
            return
        }
        if (confirm && direction == "UNKNOWN") {
            message = resources().getString(R.string.check_direction_first)
            return
        }
        val saved = withContext(Dispatchers.IO) {
            center.saveCorrection(
                accountId = accountId,
                candidateId = item.candidateId,
                recognitionId = item.recognitionId,
                amountMinor = amount,
                direction = direction,
                merchant = merchantText.trim(),
                currency = currency,
            )
        }
        if (!saved) {
            message = resources().getString(R.string.check_not_saved)
            return
        }
        editingRecognitionId = ""
        if (!confirm) {
            message = resources().getString(R.string.check_edited)
            refresh()
            return
        }
        // A successful explicit edit is the user's conflict resolution. The
        // display annotation alone must never authorize one-click booking.
        confirm(item.copy(evidenceConflict = false))
    }

    suspend fun confirm(item: PaymentVerificationCenter.Item) {
        if (item.evidenceConflict) { message = resources().getString(R.string.check_conflict); return }
        canonicalMutation += 1
        displayGeneration += 1
        val result = withContext(Dispatchers.IO) { center.confirmAndBook(accountId, item.recognitionId) }
        message = result.message
        if (result.ok && result.syncState == PaymentVerificationCenter.SyncState.SYNCED)
            items = items.filterNot { it.recognitionId == item.recognitionId }
        refresh()
        if (result.ok) reconcile()
    }

    suspend fun ignore(item: PaymentVerificationCenter.Item) {
        if (busyRecognitionId.isNotBlank()) return
        busyRecognitionId = item.recognitionId
        canonicalMutation += 1
        displayGeneration += 1
        busyAction = "ignore"
        error = ""
        message = resources().getString(R.string.check_ignoring)
        try {
            val result = withContext(Dispatchers.IO) {
                center.ignore(accountId, item.candidateId, item.recognitionId)
            }
            if (result.ok) {
                error = ""
                message = result.message
                // The terminal local state is already persisted by center.ignore().
                // Remove the card immediately instead of making the user wait for
                // the follow-up network reconciliation before the UI reacts.
                items = items.filterNot { it.recognitionId == item.recognitionId }
            } else {
                message = ""
                error = result.message
            }
            refresh()
            if (result.ok) reconcile()
        } catch (cancellation: CancellationException) {
            throw cancellation
        } catch (failure: Throwable) {
            message = ""
            error = failure.message ?: resources().getString(R.string.check_ignore_failed)
        } finally {
            busyRecognitionId = ""
            busyAction = ""
        }
    }

    fun reportOpenAppFailure(appLabel: String) {
        message = ""
        error = resources().getString(R.string.check_app_failed, appLabel)
    }

    fun reportOpenAppStarted() {
        error = ""
    }

    fun isBusy(item: PaymentVerificationCenter.Item, action: String): Boolean =
        busyRecognitionId == item.recognitionId && busyAction == action

    /**
     * Task 24 reopen #4: bounded catch-up while records that the server owns stay
     * on screen. A Web-side confirm reaches the device on the next pull; without
     * this, "next pull" only happened when the user left and reopened the screen.
     *
     * The loop stops by itself ([PendingReconciliationPolicy]) and is cancelled
     * with the screen, so it can never become a background poll.
     */
    suspend fun catchUpReconciliation() {
        var attempt = 0
        while (true) {
            val delayMs = PendingReconciliationPolicy.nextDelayMs(attempt, syncStates())
                ?: return
            kotlinx.coroutines.delay(delayMs)
            reconcile()
            attempt += 1
        }
    }

    /** Server-owned states of the records currently on screen. */
    fun syncStates(): List<String> = if (!canonicalCurrent) listOf("UNRESOLVED_REMOTE") else items.map { it.syncState.name }

    companion object {
        fun formatMinor(amountMinor: Long, currency: String = "CNY"): String = uk.thewyj.app.finance.CurrencyMoney.decimalText(amountMinor, currency)
        fun parseMinor(text: String, currency: String = "CNY"): Long? = runCatching {
            uk.thewyj.app.finance.CurrencyMoney.parse(text, currency).takeIf { it in -10_000_000_000_000L..10_000_000_000_000L }
        }.getOrNull()
    }
}
