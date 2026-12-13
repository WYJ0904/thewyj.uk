package uk.thewyj.app.ui

import uk.thewyj.app.R
import androidx.compose.ui.res.stringResource
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import uk.thewyj.app.core.design.ThewyjOutlinedButton as OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import uk.thewyj.app.core.design.ThewyjTextButton as TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.LifecycleResumeEffect
import kotlinx.coroutines.launch
import uk.thewyj.app.core.design.ThewyjCard
import uk.thewyj.app.core.design.ThewyjPrimaryButton
import uk.thewyj.app.core.design.ThewyjRadius
import uk.thewyj.app.core.design.ThewyjSpacing
import uk.thewyj.app.core.design.statusContainerColor
import uk.thewyj.app.core.design.statusContentColor
import uk.thewyj.app.task21.payment.PaymentVerificationCenter
import uk.thewyj.app.task21.payment.PaymentReviewSignals

/**
 * In-app "待核实 / 待确认交易" surface.
 *
 * Everything the user was promised by the payment status notification lives
 * here: the pending record itself, the target app, the remaining 90 second
 * window, editing before booking, and the real booking state (本机 / 待同步 /
 * 已记录到财务). It never shows a success state that the ledger did not report.
 */
@Composable
fun PaymentVerificationScreen(
    state: PaymentVerificationState,
    onBack: () -> Unit,
    onOpenFinance: () -> Unit,
    onOpenApp: suspend (PaymentVerificationCenter.Item) -> Boolean,
) {
    val scope = rememberCoroutineScope()
    var tick by remember { mutableStateOf(0) }
    var resumed by remember { mutableStateOf(false) }
    LifecycleResumeEffect(state) {
        state.activate()
        resumed = true
        onPauseOrDispose { resumed = false; state.deactivate() }
    }
    LaunchedEffect(state, resumed) {
        // StateFlow emits the latest invalidation on every resume, including
        // changes that happened with no subscriber or while a pull was slow.
        if (resumed) PaymentReviewSignals.changes.collect { state.refresh(); state.reconcile() }
    }
    // #4: bounded catch-up for records the server still owns (Web confirm → this
    // screen). It restarts when the set of pending records changes and stops by
    // itself after PendingReconciliationPolicy.windowMs.
    val pendingKey = "${state.canonicalObserved}:${state.canonicalCurrent}:" + state.items.joinToString("|") { "${it.canonicalIdentity.ifBlank { it.recognitionId }}:${it.syncState}" }
    LaunchedEffect(pendingKey, resumed) { if (resumed) state.catchUpReconciliation() }
    // Countdown display only; no background polling of Room or the network.
    LaunchedEffect(tick, state.items, resumed) {
        if (resumed && state.items.any { it.ticketActive && state.remainingMs(it) > 0 }) {
            kotlinx.coroutines.delay(1_000)
            tick += 1
        }
    }

    BackHandler(enabled = true) { onBack() }
    Surface(color = MaterialTheme.colorScheme.background, modifier = Modifier.fillMaxSize()) {
        Column(
            Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(ThewyjSpacing.Lg),
            verticalArrangement = Arrangement.spacedBy(ThewyjSpacing.Md),
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                OutlinedButton(onClick = onBack, shape = ThewyjRadius.Medium) { Text(stringResource(R.string.back)) }
                Spacer(Modifier.width(ThewyjSpacing.Md))
                Text(stringResource(R.string.review_title), style = MaterialTheme.typography.titleLarge)
            }
            Text(
                stringResource(R.string.review_hint),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            if (state.message.isNotBlank()) {
                Surface(
                    color = statusContainerColor(MaterialTheme.colorScheme, "info"),
                    contentColor = statusContentColor(MaterialTheme.colorScheme, "info"),
                    shape = ThewyjRadius.Medium,
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Text(state.message, Modifier.padding(ThewyjSpacing.Md), style = MaterialTheme.typography.bodyMedium)
                }
            }
            if (state.error.isNotBlank()) {
                Surface(
                    color = statusContainerColor(MaterialTheme.colorScheme, "error"),
                    contentColor = statusContentColor(MaterialTheme.colorScheme, "error"),
                    shape = ThewyjRadius.Medium,
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Text(state.error, Modifier.padding(ThewyjSpacing.Md), style = MaterialTheme.typography.bodyMedium)
                }
            }
            if (!state.canonicalCurrent && state.observationAtMs > 0) {
                Text(stringResource(R.string.review_last, reviewTime(state.observationAtMs)),
                    style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            Row(horizontalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
                TextButton(onClick = { scope.launch { state.refresh(); state.reconcile() } }) { Text(stringResource(R.string.refresh)) }
                TextButton(onClick = { scope.launch { state.flush() } }) { Text(stringResource(R.string.ledger_sync)) }
                TextButton(onClick = onOpenFinance) { Text(stringResource(R.string.open_finance)) }
            }
            if (state.loading && state.items.isEmpty()) {
                Text(stringResource(R.string.review_loading), color = MaterialTheme.colorScheme.onSurfaceVariant)
            } else if (!state.canonicalObserved) {
                Text(if (state.reconciling) stringResource(R.string.review_cloud) else stringResource(R.string.review_refresh),
                    color = MaterialTheme.colorScheme.onSurfaceVariant)
            } else if (state.items.isEmpty()) {
                ThewyjCard(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(ThewyjSpacing.Lg), verticalArrangement = Arrangement.spacedBy(ThewyjSpacing.Xs)) {
                        Text(stringResource(R.string.review_empty), fontWeight = FontWeight.SemiBold)
                        Text(
                            if (state.canonicalCurrent) stringResource(R.string.review_none) else stringResource(R.string.review_previous),
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
            }
            val canonicalCount = state.items.count { !it.recoveryOnly }
            if (canonicalCount > 0) {
                Text(stringResource(R.string.review_count, canonicalCount), style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold)
            }
            state.items.forEachIndexed { index, item ->
                val remainingMs = state.remainingMs(item)
                val ticketActive = item.ticketActive && remainingMs > 0
                if (item.recoveryOnly && (index == 0 || !state.items[index - 1].recoveryOnly)) {
                    Text(
                        stringResource(R.string.review_unsynced),
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.SemiBold,
                    )
                }
                ThewyjCard(Modifier.fillMaxWidth()) {
                    Column(
                        Modifier.padding(ThewyjSpacing.Lg),
                        verticalArrangement = Arrangement.spacedBy(ThewyjSpacing.Xs),
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(item.appLabel, fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f))
                            Text(
                                stateLabel(item),
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                        Text(
                            amountLine(item),
                            style = MaterialTheme.typography.titleMedium,
                        )
                        Text(
                            sourceLine(item),
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                        if (item.canonicalIdentity.isNotBlank()) {
                            Text(stringResource(R.string.review_id, item.canonicalIdentity),
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        if (item.ocrSuggested) {
                            Text(
                                stringResource(R.string.review_ocr),
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.error,
                            )
                        }
                        if (item.evidenceConflict) {
                            Text(stringResource(R.string.review_conflict) +
                                (item.localAmountMinor?.let { stringResource(R.string.local_amount, uk.thewyj.app.finance.CurrencyMoney.format(it, item.localCurrency)) } ?: ""),
                                color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall)
                        } else if (item.localEvidencePending) {
                            Text(stringResource(R.string.review_local), style = MaterialTheme.typography.bodySmall)
                        }
                        if (ticketActive) {
                            Text(
                                stringResource(R.string.review_wait, item.appLabel, (remainingMs / 1000).coerceAtLeast(0)),
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.primary,
                            )
                        }
                        if (item.ticketActive && !ticketActive) Text(stringResource(R.string.review_expired), style = MaterialTheme.typography.bodySmall)
                        if (item.authority == PaymentVerificationCenter.Authority.NEEDS_AMOUNT && !ticketActive) {
                            Text(
                                stringResource(R.string.review_stay),
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                        syncLine(item)?.let { line ->
                            Text(line, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        if (!item.hasEdits && !item.remoteOnly) {
                            Text(stringResource(R.string.review_no_match), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        if (item.remoteOnly) {
                            Text(
                                stringResource(R.string.review_remote),
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                            ThewyjPrimaryButton(text = { Text(stringResource(R.string.review_in_finance)) }, onClick = onOpenFinance)
                        } else if (state.editingRecognitionId == item.recognitionId) {
                            OutlinedTextField(
                                value = state.amountText,
                                onValueChange = { state.amountText = it.take(12) },
                                label = { Text(stringResource(R.string.amount_unit, state.currency.ifBlank { stringResource(R.string.currency_pending) })) },
                                singleLine = true,
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                                shape = ThewyjRadius.Medium,
                                modifier = Modifier.fillMaxWidth(),
                            )
                            Text(stringResource(R.string.currency_original, state.currency.ifBlank { stringResource(R.string.pending) }))
                            if (item.currency !in uk.thewyj.app.finance.CurrencyMoney.digits) {
                                Row(horizontalArrangement = Arrangement.spacedBy(ThewyjSpacing.Xs)) {
                                    uk.thewyj.app.finance.CurrencyMoney.digits.keys.forEach { code ->
                                        TextButton(onClick = { state.currency = code; state.amountText = "" }) { Text(code) }
                                    }
                                }
                            }
                            Row(horizontalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
                                DirectionChoice(stringResource(R.string.expense), state.direction == "EXPENSE") { state.direction = "EXPENSE" }
                                DirectionChoice(stringResource(R.string.income), state.direction == "INCOME") { state.direction = "INCOME" }
                                DirectionChoice(stringResource(R.string.refund), state.direction == "REFUND") { state.direction = "REFUND" }
                            }
                            OutlinedTextField(
                                value = state.merchantText,
                                onValueChange = { state.merchantText = it.take(60) },
                                label = { Text(stringResource(R.string.merchant)) },
                                singleLine = true,
                                shape = ThewyjRadius.Medium,
                                modifier = Modifier.fillMaxWidth(),
                            )
                            Row(horizontalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
                                ThewyjPrimaryButton(
                                    text = { Text(stringResource(R.string.record_and_save)) },
                                    onClick = { scope.launch { state.saveAndConfirm(item, confirm = true) } },
                                )
                                TextButton(onClick = { state.cancelEdit() }) { Text(stringResource(R.string.cancel)) }
                            }
                        } else {
                            Row(horizontalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
                                if (item.ocrSuggested || item.evidenceConflict) {
                                    ThewyjPrimaryButton(
                                        text = { Text(stringResource(R.string.confirm_amount)) },
                                        onClick = { state.beginEdit(item) },
                                    )
                                } else if (item.needsVerification) {
                                    ThewyjPrimaryButton(
                                        text = { Text(if (ticketActive) stringResource(R.string.verify_again) else stringResource(R.string.verify_transaction)) },
                                        onClick = { scope.launch { state.startVerification(item) } },
                                    )
                                } else if (item.deviceBooks) {
                                    ThewyjPrimaryButton(
                                        text = { Text(stringResource(R.string.record_entry)) },
                                        onClick = { scope.launch { state.confirm(item) } },
                                    )
                                } else {
                                    // Amount-known captures were uploaded: the
                                    // Finance page owns confirmation, so this
                                    // never books a second transaction.
                                    ThewyjPrimaryButton(text = { Text(stringResource(R.string.confirm_finance)) }, onClick = onOpenFinance)
                                }
                                TextButton(onClick = { state.beginEdit(item) }) {
                                    Text(if (item.needsAmount) stringResource(R.string.enter_amount) else stringResource(R.string.edit))
                                }
                                if (ticketActive) {
                                    TextButton(
                                        onClick = { scope.launch {
                                            if (onOpenApp(item)) {
                                                state.reportOpenAppStarted()
                                            } else {
                                                state.reportOpenAppFailure(item.appLabel)
                                            }
                                        } },
                                    ) { Text(stringResource(R.string.open_app)) }
                                }
                            }
                            val ignoring = state.isBusy(item, "ignore")
                            TextButton(
                                onClick = { scope.launch { state.ignore(item) } },
                                enabled = !ignoring,
                            ) {
                                Text(if (ignoring) stringResource(R.string.ignoring) else stringResource(R.string.ignore_transaction))
                            }
                        }
                    }
                }
            }
            Spacer(Modifier.height(ThewyjSpacing.Xl))
        }
    }
}

@Composable
private fun DirectionChoice(label: String, selected: Boolean, onClick: () -> Unit) {
    if (selected) {
        ThewyjPrimaryButton(text = { Text(label) }, onClick = onClick)
    } else {
        OutlinedButton(onClick = onClick, shape = ThewyjRadius.Medium) { Text(label) }
    }
}

@Composable
private fun stateLabel(item: PaymentVerificationCenter.Item): String = when {
    item.evidenceConflict -> stringResource(R.string.check_details)
    item.localEvidencePending -> stringResource(R.string.local_sync_pending)
    item.canonicalIdentity.isNotBlank() && item.needsAmount -> stringResource(R.string.check_amount)
    item.canonicalIdentity.isNotBlank() && item.direction == uk.thewyj.app.task21.FinanceDirection.UNKNOWN -> stringResource(R.string.check_direction)
    item.canonicalIdentity.isNotBlank() -> stringResource(R.string.cloud_unconfirmed)
    item.syncState == PaymentVerificationCenter.SyncState.SYNCED -> stringResource(R.string.recorded)
    item.syncState == PaymentVerificationCenter.SyncState.UNRESOLVED_REMOTE -> stringResource(R.string.check_link)
    item.ocrSuggested -> stringResource(R.string.check_suggestion)
    item.direction == uk.thewyj.app.task21.FinanceDirection.UNKNOWN && !item.needsAmount -> stringResource(R.string.check_direction)
    item.needsAmount -> stringResource(R.string.check_amount)
    item.syncState == PaymentVerificationCenter.SyncState.LOCAL_ONLY -> stringResource(R.string.check_local)
    item.authority == PaymentVerificationCenter.Authority.SERVER -> stringResource(R.string.waiting_finance)
    item.state == "ENRICHMENT_EXPIRED" -> stringResource(R.string.check_amount)
    item.state == "ENRICHMENT_VERIFIED" -> stringResource(R.string.verified_amount)
    item.state == "VERIFICATION_FAILED" -> stringResource(R.string.verification_failed)
    else -> stringResource(R.string.await_confirmation)
}

@Composable
private fun amountLine(item: PaymentVerificationCenter.Item): String {
    if (item.moneyUnitReview) return item.observedAmountDecimal?.let { stringResource(R.string.candidate_amount, it) } ?: stringResource(R.string.check_units)
    val amount = item.displayAmountMinor
    if (amount == null || amount <= 0) return item.observedAmountDecimal?.let { stringResource(R.string.candidate_amount, it) } ?: stringResource(R.string.no_amount)
    val direction = when (item.displayDirection.name) {
        "INCOME" -> stringResource(R.string.income)
        "REFUND" -> stringResource(R.string.refund)
        "EXPENSE" -> stringResource(R.string.expense)
        else -> ""
    }
    return "$direction ${uk.thewyj.app.finance.CurrencyMoney.format(amount, item.displayCurrency)}".trim() +
        if (item.currencyReviewRequired) stringResource(R.string.check_default) else ""
}

@Composable
private fun sourceLine(item: PaymentVerificationCenter.Item): String {
    val time = if (item.occurredAtMs > 0L) reviewTime(item.occurredAtMs) else stringResource(R.string.time_pending)
    val merchant = item.merchant.ifBlank { stringResource(R.string.no_merchant) }
    val edited = if (item.hasEdits) stringResource(R.string.edited) else ""
    return "$time · $merchant$edited"
}

@Composable
private fun syncLine(item: PaymentVerificationCenter.Item): String? = when {
    item.canonicalIdentity.isNotBlank() && item.localEvidencePending -> stringResource(R.string.pending_local)
    item.canonicalIdentity.isNotBlank() -> stringResource(R.string.pending_synced)
    item.syncState == PaymentVerificationCenter.SyncState.SYNCED ->
        if (item.financeTransactionId.isNotBlank()) stringResource(R.string.synced_id, item.financeTransactionId.take(18)) else stringResource(R.string.recorded_synced)
    item.syncState == PaymentVerificationCenter.SyncState.PENDING_SYNC -> stringResource(R.string.local_pending)
    item.syncState == PaymentVerificationCenter.SyncState.SYNC_FAILED -> stringResource(R.string.sync_retry)
    item.syncState == PaymentVerificationCenter.SyncState.SYNC_REJECTED ->
        stringResource(R.string.reject_cloud, if (item.notice.isNotBlank()) "（${item.notice}）" else "")
    item.syncState == PaymentVerificationCenter.SyncState.UNRESOLVED_REMOTE ->
        stringResource(R.string.pending_reconcile)
    item.syncState == PaymentVerificationCenter.SyncState.LOCAL_ONLY ->
        stringResource(R.string.pending_local)
    else -> null
}

@Composable
private fun reviewTime(epochMs: Long): String {
    val locale = androidx.compose.ui.platform.LocalConfiguration.current.locales[0]
    val pattern = android.text.format.DateFormat.getBestDateTimePattern(locale, "MMddHHmmss")
    return java.text.SimpleDateFormat(pattern, locale).format(java.util.Date(epochMs))
}
