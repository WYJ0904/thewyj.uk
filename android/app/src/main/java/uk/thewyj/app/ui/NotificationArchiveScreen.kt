package uk.thewyj.app.ui

import uk.thewyj.app.R
import androidx.compose.ui.res.stringResource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import uk.thewyj.app.core.design.ThewyjOutlinedButton as OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import uk.thewyj.app.BuildConfig
import uk.thewyj.app.core.auth.AccountSnapshot
import uk.thewyj.app.core.design.ThewyjCard
import uk.thewyj.app.core.design.ThewyjPrimaryButton
import uk.thewyj.app.core.design.ThewyjRadius
import uk.thewyj.app.core.design.ThewyjSpacing
import uk.thewyj.app.task21.CaptureCapability
import uk.thewyj.app.task21.CapabilityState
import uk.thewyj.app.task21.FinanceDirection
import uk.thewyj.app.task21.HttpNotificationIngestTransport
import uk.thewyj.app.task21.LocalNotificationArchive
import uk.thewyj.app.task21.LocalNotificationRecord
import uk.thewyj.app.task21.NotificationAccessGateway
import uk.thewyj.app.task21.NotificationCaptureCoordinator
import uk.thewyj.app.task21.NotificationOfflineQueue
import uk.thewyj.app.task21.NotificationSessionProvider
import uk.thewyj.app.task21.OfflineNotificationQueue
import uk.thewyj.app.task21.ParseStatus
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Native notification archive screen. Full notification text is read only from
 * the app-private local archive; the network fetch only returns structured
 * event/candidate status and is never used to re-download raw content.
 */
@Composable
fun NotificationArchiveScreen(account: AccountSnapshot, onBack: () -> Unit) {
    val context = LocalContext.current
    val resources = androidx.compose.ui.platform.LocalResources.current
    val scope = rememberCoroutineScope()
    var refreshKey by remember { mutableIntStateOf(0) }
    var loading by remember { mutableStateOf(true) }
    var records by remember { mutableStateOf<List<LocalNotificationRecord>>(emptyList()) }
    var loadError by remember { mutableStateOf("") }
    var permissionState by remember { mutableStateOf(CapabilityState.NOT_GRANTED) }
    var serverEvents by remember { mutableStateOf<Map<String, JSONObject>>(emptyMap()) }
    var candidates by remember { mutableStateOf<List<JSONObject>>(emptyList()) }
    var candidatesLoading by remember { mutableStateOf(false) }
    var busyCandidateIds by remember { mutableStateOf<Set<String>>(emptySet()) }
    var pendingQueueCount by remember { mutableIntStateOf(0) }
    var queueMessage by remember { mutableStateOf("") }
    var queueRetrying by remember { mutableStateOf(false) }

    val archive = remember(context, account.id) { LocalNotificationArchive.inDirectory(context.filesDir, account.id) }
    val queue = remember(context, account.id) { NotificationOfflineQueue.inDirectory(context.filesDir, account.id) }
    val sessionProvider = remember(context) { NotificationSessionProvider(context) }
    val gateway = remember(context) { NotificationAccessGateway(context) }
    val transport = remember { HttpNotificationIngestTransport(BuildConfig.THEWYJ_BASE_URL) }
    val coordinator = remember(context, account.id, sessionProvider, transport) {
        NotificationCaptureCoordinator(
            archiveFor = { LocalNotificationArchive.inDirectory(context.filesDir, it) },
            queueFor = { NotificationOfflineQueue.inDirectory(context.filesDir, it) },
            transport = transport,
            account = sessionProvider::currentAccount,
        )
    }
    val entitled = account.hasEntitlement("notification_archive_access")

    fun reload() {
        refreshKey += 1
    }

    fun flushMessage(result: NotificationCaptureCoordinator.FlushResult): String {
        return when {
            result.authenticationRequired -> resources.getString(R.string.archive_session, result.pending)
            result.retryableFailures > 0 -> resources.getString(R.string.archive_retry, result.pending)
            result.pending > 0 -> resources.getString(R.string.archive_pending, result.pending)
            result.discardedInvalid > 0 -> resources.getString(R.string.archive_invalid, result.discardedInvalid)
            result.uploaded > 0 -> resources.getString(R.string.archive_synced, result.uploaded)
            else -> resources.getString(R.string.synced)
        }
    }

    fun retryQueue() {
        if (queueRetrying) return
        queueRetrying = true
        scope.launch {
            if (sessionProvider.currentAccount() == null) {
                pendingQueueCount = withContext(Dispatchers.IO) { queue.pendingCount() }
                queueMessage = resources.getString(R.string.archive_session, pendingQueueCount)
                queueRetrying = false
                return@launch
            }
            val result = withContext(Dispatchers.IO) { coordinator.flushDetailed() }
            pendingQueueCount = result.pending
            queueMessage = flushMessage(result)
            queueRetrying = false
            reload()
        }
    }

    fun deleteRecord(record: LocalNotificationRecord) {
        scope.launch {
            val result = runCatching {
                withContext(Dispatchers.IO) {
                    archive.delete(record.id)
                    queue.enqueueRequest(
                        operationId = "delete-" + record.eventId,
                        path = OfflineNotificationQueue.DELETE_PATH,
                        payload = JSONObject().put("event_id", record.eventId).toString(),
                    )
                    val flushed = coordinator.flushDetailed()
                    if (flushed.authenticationRequired && flushed.pending == 0) {
                        flushed.copy(pending = queue.pendingCount())
                    } else {
                        flushed
                    }
                }
            }
            result.onSuccess {
                pendingQueueCount = it.pending
                queueMessage = flushMessage(it)
                reload()
            }.onFailure {
                records = withContext(Dispatchers.IO) { archive.listRecent(500) }
                pendingQueueCount = withContext(Dispatchers.IO) { queue.pendingCount() }
                loadError = resources.getString(R.string.archive_deleted)
            }
        }
    }

    LaunchedEffect(refreshKey, account.id, entitled) {
        loading = true
        loadError = ""
        serverEvents = emptyMap()
        candidates = emptyList()
        val localData = withContext(Dispatchers.IO) {
            runCatching { archive.listRecent(500) to queue.pendingCount() }
        }
        localData.onSuccess {
            records = it.first
            pendingQueueCount = it.second
        }.onFailure {
            records = emptyList()
            pendingQueueCount = 0
            loadError = resources.getString(R.string.archive_read_failed)
        }
        permissionState = gateway.state(CaptureCapability.NOTIFICATION_ACCESS)
        val captureAccount = sessionProvider.currentAccount()
        if (entitled && captureAccount != null) {
            candidatesLoading = true
            val token = captureAccount.sessionToken
            val results = withContext(Dispatchers.IO) {
                val events = transport.get("/api/notification/events?limit=500", token)
                val candidatesResponse = transport.get("/api/notification/candidates?status=pending&limit=100", token)
                events to candidatesResponse
            }
            val eventMap = mutableMapOf<String, JSONObject>()
            if (results.first.ok) {
                runCatching {
                    val eventsJson = JSONObject(results.first.body)
                    val items = eventsJson.optJSONArray("events") ?: JSONArray()
                    for (index in 0 until items.length()) {
                        val item = items.optJSONObject(index) ?: continue
                        eventMap[item.optString("event_id")] = item
                    }
                }.onFailure {
                    loadError = resources.getString(R.string.notification_invalid)
                }
            } else {
                loadError = resources.getString(R.string.notification_unavailable)
            }
            serverEvents = eventMap
            if (results.second.ok) {
                runCatching {
                    val candidatesJson = JSONObject(results.second.body)
                    val items = candidatesJson.optJSONArray("candidates") ?: JSONArray()
                    buildList {
                        for (index in 0 until items.length()) {
                            items.optJSONObject(index)?.let(::add)
                        }
                    }
                }.onSuccess { candidates = it }.onFailure {
                    loadError = resources.getString(R.string.candidate_invalid)
                }
            } else if (loadError.isBlank()) {
                loadError = resources.getString(R.string.candidate_unavailable)
            }
            candidatesLoading = false
        } else if (entitled) {
            loadError = resources.getString(R.string.archive_waiting)
        }
        loading = false
    }

    fun decideCandidate(candidateId: String, confirm: Boolean) {
        if (candidateId in busyCandidateIds) return
        busyCandidateIds = busyCandidateIds + candidateId
        scope.launch {
            val captureAccount = sessionProvider.currentAccount()
            val result = withContext(Dispatchers.IO) {
                val body = if (confirm) {
                    JSONObject()
                        .put("candidate_id", candidateId)
                        .put("device_id", captureAccount?.deviceId ?: "android-unknown")
                        .toString()
                } else {
                    JSONObject().put("candidate_id", candidateId).toString()
                }
                transport.post(
                    if (confirm) "/api/notification/candidates/confirm" else "/api/notification/candidates/reject",
                    captureAccount?.sessionToken ?: "",
                    body,
                )
            }
            busyCandidateIds = busyCandidateIds - candidateId
            if (!result.ok) loadError = resources.getString(if (confirm) R.string.confirm_failed else R.string.reject_failed, result.status)
            reload()
        }
    }

    Surface(color = MaterialTheme.colorScheme.background, modifier = Modifier.fillMaxSize()) {
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(ThewyjSpacing.Lg),
            verticalArrangement = Arrangement.spacedBy(ThewyjSpacing.Lg),
        ) {
            item {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    OutlinedButton(onClick = onBack, shape = ThewyjRadius.Medium) { Text(resources.getString(R.string.back)) }
                    Spacer(Modifier.width(12.dp))
                    Column {
                        Text(resources.getString(R.string.archive), style = MaterialTheme.typography.headlineMedium)
                        Text(
                            resources.getString(R.string.archive_privacy),
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
            }

            item {
                ThewyjCard(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(ThewyjSpacing.Xl), verticalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
                        Text(resources.getString(R.string.access_plan), style = MaterialTheme.typography.titleMedium)
                        Text(
                            when (permissionState) {
                                CapabilityState.GRANTED -> resources.getString(R.string.archive_on)
                                CapabilityState.NOT_GRANTED -> resources.getString(R.string.archive_off)
                                CapabilityState.NOT_IMPLEMENTED -> resources.getString(R.string.unsupported)
                            },
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                        Text(
                            if (entitled) resources.getString(R.string.archive_allowed) else resources.getString(R.string.archive_blocked),
                            color = if (entitled) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                        Row(horizontalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
                            OutlinedButton(
                                onClick = { gateway.openSystemSettings(CaptureCapability.NOTIFICATION_ACCESS) },
                                shape = ThewyjRadius.Medium,
                            ) { Text(resources.getString(R.string.grant)) }
                            OutlinedButton(onClick = { reload() }, shape = ThewyjRadius.Medium) { Text(resources.getString(R.string.refresh_status)) }
                        }
                    }
                }
            }

            item {
                ThewyjCard(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(ThewyjSpacing.Xl), verticalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
                        Text(resources.getString(R.string.queue), style = MaterialTheme.typography.titleMedium)
                        Text(
                            if (pendingQueueCount > 0) resources.getString(R.string.queue_count, pendingQueueCount)
                            else resources.getString(R.string.synced),
                            color = if (pendingQueueCount > 0) MaterialTheme.colorScheme.tertiary
                            else MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                        if (queueMessage.isNotBlank()) {
                            Text(queueMessage, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        OutlinedButton(
                            onClick = { retryQueue() },
                            enabled = entitled && !queueRetrying,
                            shape = ThewyjRadius.Medium,
                        ) { Text(if (queueRetrying) resources.getString(R.string.syncing) else resources.getString(R.string.retry_now)) }
                    }
                }
            }

            if (entitled) {
                item {
                    ThewyjCard(Modifier.fillMaxWidth()) {
                        Column(Modifier.padding(ThewyjSpacing.Xl), verticalArrangement = Arrangement.spacedBy(ThewyjSpacing.Md)) {
                            Text(resources.getString(R.string.review_entries), style = MaterialTheme.typography.titleMedium)
                            if (candidatesLoading) {
                                CircularProgressIndicator(Modifier.height(24.dp))
                            } else if (candidates.isEmpty()) {
                                Text(resources.getString(R.string.no_pending), color = MaterialTheme.colorScheme.onSurfaceVariant)
                            } else {
                                candidates.forEach { candidate ->
                                    val candidateId = candidate.optString("id")
                                    val direction = candidate.optString("direction")
                                    val amountMinor = candidate.optLong("amount_minor")
                                    val currency = candidate.optString("currency", "CNY")
                                    val merchant = candidate.optString("merchant").ifBlank { candidate.optString("counterparty") }
                                    val confidence = candidate.optInt("confidence")
                                    val busy = candidateId in busyCandidateIds
                                    Column(Modifier.fillMaxWidth()) {
                                        Text(
                                            "${directionLabel(direction)} · ${money(amountMinor, currency)} · ${merchant.ifBlank { stringResource(R.string.unknown_source) }}",
                                            style = MaterialTheme.typography.bodyLarge,
                                        )
                                        Text(
                                            resources.getString(R.string.confidence, confidence),
                                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                                        )
                                        Row(horizontalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
                                            ThewyjPrimaryButton(
                                                text = { Text(if (busy) resources.getString(R.string.processing) else resources.getString(R.string.record_entry)) },
                                                enabled = !busy,
                                                onClick = { decideCandidate(candidateId, confirm = true) },
                                            )
                                            OutlinedButton(
                                                onClick = { decideCandidate(candidateId, confirm = false) },
                                                shape = ThewyjRadius.Medium,
                                                colors = ButtonDefaults.outlinedButtonColors(contentColor = MaterialTheme.colorScheme.error),
                                            ) { Text(if (busy) resources.getString(R.string.processing) else resources.getString(R.string.reject)) }
                                        }
                                        HorizontalDivider(Modifier.padding(vertical = ThewyjSpacing.Sm))
                                    }
                                }
                            }
                        }
                    }
                }
            }

            item {
                ThewyjCard(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(ThewyjSpacing.Xl), verticalArrangement = Arrangement.spacedBy(ThewyjSpacing.Md)) {
                        Row(
                            Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Column {
                                Text(resources.getString(R.string.local_notifications), style = MaterialTheme.typography.titleMedium)
                                Text(resources.getString(R.string.only_local), color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                            OutlinedButton(
                                onClick = {
                                    scope.launch {
                                        withContext(Dispatchers.IO) { archive.clearForAccount(account.id) }
                                        reload()
                                    }
                                },
                                shape = ThewyjRadius.Medium,
                                colors = ButtonDefaults.outlinedButtonColors(contentColor = MaterialTheme.colorScheme.error),
                            ) { Text(resources.getString(R.string.clear_history)) }
                        }
                        if (loadError.isNotBlank()) {
                            Text(loadError, color = MaterialTheme.colorScheme.error)
                        }
                        when {
                            loading -> CircularProgressIndicator(Modifier.height(24.dp))
                            records.isEmpty() -> Text(
                                resources.getString(R.string.no_notifications),
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    }
                }
            }

            items(records, key = { it.id }) { record ->
                val server = serverEvents[record.eventId]
                NotificationHistoryRow(
                    record = record,
                    server = server,
                    onDelete = { deleteRecord(record) },
                )
            }
        }
    }
}

@Composable
private fun NotificationHistoryRow(
    record: LocalNotificationRecord,
    server: JSONObject?,
    onDelete: () -> Unit,
) {
    val statusText = when {
        server != null && server.optString("finance_transaction_id").isNotBlank() -> stringResource(R.string.auto_recorded)
        server != null && server.optString("candidate_id").isNotBlank() -> stringResource(R.string.candidate_pending)
        record.parseStatus == ParseStatus.PARSED -> stringResource(R.string.parsed)
        record.parseStatus == ParseStatus.CANDIDATE -> stringResource(R.string.unconfirmed)
        else -> stringResource(R.string.unrecognized)
    }
    Surface(
        color = MaterialTheme.colorScheme.surfaceVariant,
        shape = ThewyjRadius.Medium,
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(Modifier.padding(ThewyjSpacing.Lg), verticalArrangement = Arrangement.spacedBy(ThewyjSpacing.Xs)) {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Text(record.sourcePackage.ifBlank { stringResource(R.string.unknown_app) }, style = MaterialTheme.typography.labelLarge)
                Text(
                    SimpleDateFormat("MM-dd HH:mm", Locale.CHINA).format(Date(record.receivedAtMs)),
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            Text(record.title.ifBlank { stringResource(R.string.no_title) }, style = MaterialTheme.typography.titleSmall)
            Text(record.text.ifBlank { record.bigText }.ifBlank { record.subText }.ifBlank { stringResource(R.string.no_body) })
            Row(horizontalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm), verticalAlignment = Alignment.CenterVertically) {
                Text(statusText, color = MaterialTheme.colorScheme.primary)
                if (record.direction != FinanceDirection.UNKNOWN && record.amountMinor > 0) {
                    Text(
                        "${directionLabel(record.direction.name.lowercase())} ${money(record.amountMinor, record.currency)}",
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                if (record.merchant.isNotBlank()) {
                    Text(record.merchant, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                Spacer(Modifier.weight(1f))
                OutlinedButton(
                    onClick = onDelete,
                    shape = ThewyjRadius.Small,
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = MaterialTheme.colorScheme.error),
                ) { Text(stringResource(R.string.delete)) }
            }
        }
    }
}

@Composable
private fun directionLabel(direction: String): String = when (direction) {
    "income" -> stringResource(R.string.income)
    "expense" -> stringResource(R.string.expense)
    "refund" -> stringResource(R.string.refund)
    else -> stringResource(R.string.unrecognized)
}

private fun money(minor: Long, currency: String): String =
    uk.thewyj.app.finance.CurrencyMoney.format(minor, currency)
