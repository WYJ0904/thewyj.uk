package uk.thewyj.app.ui

import uk.thewyj.app.R
import androidx.compose.ui.res.stringResource
import android.content.Intent
import android.net.Uri
import android.util.Log
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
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
import androidx.compose.material3.Checkbox
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import uk.thewyj.app.core.design.ThewyjOutlinedButton as OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.repeatOnLifecycle
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import uk.thewyj.app.BuildConfig
import uk.thewyj.app.task22.TransferLinks
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import uk.thewyj.app.core.auth.AccountSnapshot
import uk.thewyj.app.core.design.ThewyjCard
import uk.thewyj.app.core.design.ThewyjPrimaryButton
import uk.thewyj.app.core.design.ThewyjRadius
import uk.thewyj.app.core.design.ThewyjSpacing
import uk.thewyj.app.task22.SafTransferPicker
import uk.thewyj.app.task22.TransferApiClient
import uk.thewyj.app.task22.TransferConfig
import uk.thewyj.app.task22.TransferConfigStore
import uk.thewyj.app.task22.TransferItemStatus
import uk.thewyj.app.task22.TransferQueueStore
import uk.thewyj.app.task22.TransferRecoveryPolicy
import uk.thewyj.app.task22.TransferShare
import uk.thewyj.app.task22.TransferUploadWorker
import uk.thewyj.app.task22.TransferApiException
import uk.thewyj.app.task22.QueuedTransfer
import uk.thewyj.app.task22.TransferOwnerReview
import uk.thewyj.app.task22.TransferCleanupStore
import uk.thewyj.app.task22.TransferOwnerSnapshot
import uk.thewyj.app.task22.TransferUsage
import uk.thewyj.app.task22.formatTransferBytes
import uk.thewyj.app.core.web.ExternalBrowser
import java.util.UUID

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun TransferScreen(account: AccountSnapshot, onBack: () -> Unit) {
    val context = LocalContext.current
    val resources = androidx.compose.ui.platform.LocalResources.current
    val scope = rememberCoroutineScope()
    val queueStore = remember(context, account.id) { TransferQueueStore.inDirectory(context.filesDir, account.id) }
    val configStore = remember(context, account.id) { TransferConfigStore.inDirectory(context.filesDir, account.id) }
    val currentResources = androidx.compose.runtime.rememberUpdatedState(resources)
    val api = remember(context) { TransferApiClient(context) { currentResources.value } }
    val cleanupStore = remember(account.id) { TransferCleanupStore.inDirectory(context.filesDir, account.id) }
    var queue by remember(account.id) { mutableStateOf<List<QueuedTransfer>>(emptyList()) }
    val lifecycle = LocalLifecycleOwner.current.lifecycle
    suspend fun <T> ownerRequest(action: () -> T): T {
        try { return withContext(Dispatchers.IO) { action() } } catch (error: TransferApiException) {
            if (error.status != 401 || uk.thewyj.app.AppGraph.sessionRepository.refresh() !=
                uk.thewyj.app.core.session.RefreshWorkResult.SUCCESS) throw error
            return withContext(Dispatchers.IO) { action() }
        }
    }
    val owner = remember(account.id) { TransferOwnerReview(
        load = {
            ownerRequest {
                val caps = api.capabilities()
                TransferOwnerSnapshot(
                    TransferUsage(caps.optLong("stored_bytes", caps.optLong("used_bytes")),
                        caps.optLong("reserved_bytes"), caps.optLong("storage_limit_bytes")), api.listShares(),
                )
            }
        },
        revokeRemote = { id -> ownerRequest { api.revoke(id) } },
    ) }
    val ownerState by owner.state.collectAsStateWithLifecycle()
    val shares = ownerState.snapshot?.shares.orEmpty()
    var busy by remember { mutableStateOf(false) }
    var message by remember { mutableStateOf("") }
    val quota = ownerState.snapshot?.usage?.label(resources) ?: if (ownerState.failed) resources.getString(R.string.quota_error) else resources.getString(R.string.quota_loading)
    var minutes by remember(account.id) { mutableIntStateOf(1440) }
    var maxDownloads by remember(account.id) { mutableIntStateOf(5) }
    var oneTime by remember(account.id) { mutableStateOf(false) }
    var password by remember(account.id) { mutableStateOf("") }
    var configEdited by remember(account.id) { mutableStateOf(false) }
    val configWrites = remember(account.id) { Mutex() }
    var shareLink by remember { mutableStateOf("") }

    fun currentConfig() = TransferConfig(minutes, maxDownloads, oneTime, password)

    suspend fun saveConfig(config: TransferConfig) = configWrites.withLock {
        withContext(Dispatchers.IO) { configStore.save(config) }
    }

    fun persistConfig() {
        configEdited = true
        val config = currentConfig()
        scope.launch { saveConfig(config) }
    }

    LaunchedEffect(account.id) {
        val stored = withContext(Dispatchers.IO) { configStore.load() }
        if (!configEdited) {
            minutes = stored.minutes
            maxDownloads = stored.maxDownloads
            oneTime = stored.oneTime
            password = stored.password
        }
    }

    val filesLauncher = rememberLauncherForActivityResult(ActivityResultContracts.OpenMultipleDocuments()) { uris ->
        if (uris.isEmpty()) return@rememberLauncherForActivityResult
        scope.launch {
            val sources = withContext(Dispatchers.IO) { uris.mapNotNull { uri ->
                runCatching { context.contentResolver.takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION) }
                SafTransferPicker.documentSource(context, uri)
            }.filter { it.sizeBytes > 0 } }
            if (sources.isEmpty()) { message = resources.getString(R.string.invalid_file); return@launch }
            queue = withContext(Dispatchers.IO) {
                val existing = queueStore.load()
                cleanupStore.add(existing.map { it.sessionId }.filter(String::isNotBlank))
                if (existing.isNotEmpty()) queueStore.resetStaleSessionBatch()
                val items = queueStore.load() + sources.map { source ->
                    QueuedTransfer(localId = UUID.randomUUID().toString(), source = source)
                }
                queueStore.save(items)
                items
            }
            saveConfig(currentConfig())
            TransferUploadWorker.enqueue(context)
        }
    }
    val folderLauncher = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocumentTree()) { tree ->
        if (tree == null) return@rememberLauncherForActivityResult
        scope.launch {
            val sources = withContext(Dispatchers.IO) {
                runCatching { SafTransferPicker.persistAccess(context, tree) }
                SafTransferPicker.treeSources(context, tree).filter { it.sizeBytes > 0 }
            }
            if (sources.isEmpty()) { message = resources.getString(R.string.empty_folder); return@launch }
            queue = withContext(Dispatchers.IO) {
                val existing = queueStore.load()
                cleanupStore.add(existing.map { it.sessionId }.filter(String::isNotBlank))
                if (existing.isNotEmpty()) queueStore.resetStaleSessionBatch()
                val items = queueStore.load() + sources.map { source ->
                    QueuedTransfer(localId = UUID.randomUUID().toString(), source = source)
                }
                queueStore.save(items)
                items
            }
            saveConfig(currentConfig())
            TransferUploadWorker.enqueue(context)
        }
    }

    suspend fun refreshQueue() {
        queue = withContext(Dispatchers.IO) { queueStore.load() }
    }

    LaunchedEffect(account.id, lifecycle) {
        refreshQueue()
        if (withContext(Dispatchers.IO) { cleanupStore.pending().isNotEmpty() } ||
            queue.any { it.status == TransferItemStatus.PENDING || it.status == TransferItemStatus.UPLOADING }) {
            TransferUploadWorker.enqueue(context)
        }
        lifecycle.repeatOnLifecycle(Lifecycle.State.STARTED) {
            refreshQueue()
            owner.refresh()
            var previous = queue.map { it.localId to it.status }
            var lastRemote = System.currentTimeMillis()
            while (true) {
                delay(700)
                refreshQueue()
                val statuses = queue.map { it.localId to it.status }
                if (statuses != previous || System.currentTimeMillis() - lastRemote >= 15_000) {
                    previous = statuses
                    lastRemote = System.currentTimeMillis()
                    owner.refresh()
                }
            }
        }
    }

    fun completeTransfer() {
        val pending = queue.filter { it.status == TransferItemStatus.DONE }
        Log.i("T22UI", "completeTransfer invoked; pending=${pending.size} queue=${queue.map { it.status }}")
        if (pending.isEmpty()) {
            message = resources.getString(R.string.no_uploads)
            return
        }
        busy = true
        scope.launch {
            val result = runCatching {
                val sessionId = pending.first().sessionId
                withContext(Dispatchers.IO) { api.complete(sessionId) }
            }
            result.onSuccess { share ->
                Log.i("T22UI", "complete ok share=${share.id}")
                shareLink = TransferLinks.shareLink(BuildConfig.THEWYJ_BASE_URL, share.id)
                message = resources.getString(R.string.share_success)
                withContext(Dispatchers.IO) {
                    // Remove only the completed batch; preserve concurrent worker updates.
                    pending.forEach { queueStore.remove(it.localId) }
                }
                refreshQueue()
                owner.refresh()
            }.onFailure { error ->
                Log.e("T22UI", "complete failed", error)
                if (error is TransferApiException && TransferRecoveryPolicy.shouldResetCompletion(error.code)) {
                    withContext(Dispatchers.IO) {
                        runCatching { api.abort(pending.first().sessionId) }
                        queueStore.resetStaleSessionBatch()
                    }
                    refreshQueue()
                    TransferUploadWorker.enqueue(context)
                    message = resources.getString(R.string.retry_upload)
                } else {
                    message = if (error is TransferApiException && error.code == "transfer_completion_identity_mismatch")
                        resources.getString(R.string.transfer_receipt_error)
                    else error.message ?: resources.getString(R.string.share_error)
                }
            }
            busy = false
        }
    }

    Surface(color = MaterialTheme.colorScheme.background, modifier = Modifier.fillMaxSize()) {
        LazyColumn(
            modifier = Modifier.fillMaxSize().padding(ThewyjSpacing.Lg),
            verticalArrangement = Arrangement.spacedBy(ThewyjSpacing.Lg),
        ) {
            item {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    OutlinedButton(onClick = onBack, shape = ThewyjRadius.Medium) { Text(resources.getString(R.string.back)) }
                    Spacer(Modifier.width(12.dp))
                    Column(Modifier.weight(1f)) {
                        Text(resources.getString(R.string.transfer), style = MaterialTheme.typography.headlineMedium)
                        Text(quota, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        OutlinedButton(onClick = { scope.launch { owner.refresh() } }, enabled = !ownerState.refreshing) {
                            Text(if (ownerState.refreshing) resources.getString(R.string.refreshing) else resources.getString(R.string.refresh_shares))
                        }
                    }
                }
            }
            if (ownerState.notice != null) {
                item { Text(ownerState.message(resources), color = if (ownerState.failed) MaterialTheme.colorScheme.error
                    else MaterialTheme.colorScheme.primary) }
            }
            item {
                ThewyjCard(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(ThewyjSpacing.Xl), verticalArrangement = Arrangement.spacedBy(ThewyjSpacing.Md)) {
                        Text(resources.getString(R.string.share_settings), style = MaterialTheme.typography.titleMedium)
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(ThewyjSpacing.Md)) {
                            OutlinedButton(onClick = { filesLauncher.launch(arrayOf("*/*")) }, enabled = !busy, shape = ThewyjRadius.Medium) { Text(resources.getString(R.string.choose_files)) }
                            OutlinedButton(onClick = { folderLauncher.launch(null) }, enabled = !busy, shape = ThewyjRadius.Medium) { Text(resources.getString(R.string.choose_folder)) }
                        }
                        HorizontalDivider()
                        Column(verticalArrangement = Arrangement.spacedBy(ThewyjSpacing.Xs)) {
                            Text(resources.getString(R.string.validity), color = MaterialTheme.colorScheme.onSurfaceVariant)
                            FlowRow(horizontalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
                                listOf(60 to resources.getString(R.string.one_hour), 1440 to resources.getString(R.string.one_day), 4320 to resources.getString(R.string.three_days), 10080 to resources.getString(R.string.seven_days)).forEach { (value, label) ->
                                    OutlinedButton(
                                        onClick = { minutes = value; persistConfig() },
                                        shape = ThewyjRadius.Small,
                                        colors = if (minutes == value) ButtonDefaults.outlinedButtonColors()
                                        else ButtonDefaults.outlinedButtonColors(contentColor = MaterialTheme.colorScheme.onSurfaceVariant),
                                    ) { Text(label, maxLines = 1, softWrap = false) }
                                }
                            }
                        }
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(resources.getString(R.string.max_downloads), Modifier.width(96.dp), color = MaterialTheme.colorScheme.onSurfaceVariant)
                            OutlinedTextField(
                                value = maxDownloads.toString(),
                                onValueChange = { value -> value.toIntOrNull()?.takeIf { it in 1..100 }?.let { maxDownloads = it; persistConfig() } },
                                modifier = Modifier.width(120.dp),
                            )
                        }
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Checkbox(checked = oneTime, onCheckedChange = { oneTime = it; persistConfig() })
                            Text(resources.getString(R.string.single_use))
                        }
                        OutlinedTextField(
                            value = password,
                            onValueChange = { password = it.take(120); persistConfig() },
                            modifier = Modifier.fillMaxWidth(),
                            label = { Text(resources.getString(R.string.share_password)) },
                        )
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
                            Text(resources.getString(R.string.upload_queue), style = MaterialTheme.typography.titleMedium)
                            ThewyjPrimaryButton(
                                text = { Text(if (busy) resources.getString(R.string.processing) else resources.getString(R.string.create_share)) },
                                enabled = !busy && queue.any { it.status == TransferItemStatus.DONE },
                                onClick = { completeTransfer() },
                            )
                        }
                        if (queue.isEmpty()) {
                            Text(resources.getString(R.string.upload_hint), color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                }
            }
            items(queue, key = { it.localId }) { item ->
                TransferItemRow(
                    item = item,
                    enabled = !busy,
                    onPause = {
                        scope.launch {
                            withContext(Dispatchers.IO) {
                                queueStore.update(item.localId) { it.copy(status = TransferItemStatus.PAUSED) }
                            }
                            refreshQueue()
                        }
                    },
                    onResume = {
                        scope.launch {
                            withContext(Dispatchers.IO) {
                                queueStore.update(item.localId) { it.copy(status = TransferItemStatus.PENDING, errorMessage = "") }
                            }
                            refreshQueue()
                            TransferUploadWorker.enqueue(context)
                        }
                    },
                    onCancel = {
                        scope.launch {
                            val sessions = withContext(Dispatchers.IO) {
                                val ids = queueStore.load().map { it.sessionId }.filter(String::isNotBlank).distinct()
                                cleanupStore.add(ids)
                                queueStore.update(item.localId) { it.copy(status = TransferItemStatus.CANCELLED) }
                                queueStore.remove(item.localId)
                                queueStore.resetStaleSessionBatch()
                                ids
                            }
                            refreshQueue()
                            val release = runCatching { withContext(Dispatchers.IO) {
                                sessions.forEach { id -> api.releaseSession(id); cleanupStore.complete(id) }
                            } }
                            message = if (release.isSuccess) resources.getString(R.string.released) else
                                resources.getString(R.string.release_pending, release.exceptionOrNull()?.message.orEmpty())
                            owner.refresh()
                            TransferUploadWorker.enqueue(context)
                        }
                    },
                )
            }
            if (shareLink.isNotBlank()) {
                item {
                    ThewyjCard(Modifier.fillMaxWidth()) {
                        Column(Modifier.padding(ThewyjSpacing.Xl), verticalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
                            Text(resources.getString(R.string.share_created), style = MaterialTheme.typography.titleMedium)
                            Text(shareLink)
                            OutlinedButton(
                                onClick = { ExternalBrowser.open(context, shareLink) },
                                shape = ThewyjRadius.Medium,
                            ) { Text(resources.getString(R.string.open_browser)) }
                        }
                    }
                }
            }
            if (shares.isNotEmpty()) {
                item {
                    ThewyjCard(Modifier.fillMaxWidth()) {
                        Column(Modifier.padding(ThewyjSpacing.Xl), verticalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
                            Text(resources.getString(R.string.my_shares), style = MaterialTheme.typography.titleMedium)
                            shares.forEach { share ->
                                Row(
                                    Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    Column(Modifier.weight(1f)) {
                                        Text(resources.getString(R.string.share_total, share.fileCount, formatBytes(share.totalBytes)))
                                        Text(resources.getString(R.string.download_count, share.downloadCount, share.maxDownloads), color = MaterialTheme.colorScheme.onSurfaceVariant)
                                        ownerState.errors[share.id]?.let { Text(ownerState.revokeError(resources, it), color = MaterialTheme.colorScheme.error) }
                                    }
                                    Spacer(Modifier.width(12.dp))
                                    OutlinedButton(
                                        onClick = {
                                            scope.launch {
                                                if (owner.revoke(share.id)) {
                                                    if (shareLink == TransferLinks.shareLink(BuildConfig.THEWYJ_BASE_URL, share.id)) {
                                                        shareLink = ""
                                                    }
                                                    message = resources.getString(R.string.revoked)
                                                }
                                            }
                                        },
                                        enabled = share.id !in ownerState.revoking,
                                        shape = ThewyjRadius.Small,
                                        colors = ButtonDefaults.outlinedButtonColors(contentColor = MaterialTheme.colorScheme.error),
                                    ) { Text(if (share.id in ownerState.revoking) resources.getString(R.string.revoking) else resources.getString(R.string.revoke)) }
                                }
                            }
                        }
                    }
                }
            }
            if (message.isNotBlank()) {
                item { Text(message, color = MaterialTheme.colorScheme.error) }
            }
        }
    }
}

@Composable
private fun TransferItemRow(
    item: QueuedTransfer,
    enabled: Boolean = true,
    onPause: () -> Unit,
    onResume: () -> Unit,
    onCancel: () -> Unit,
) {
    val percent = if (item.source.sizeBytes > 0) ((item.uploadedBytes * 100) / item.source.sizeBytes).toInt() else 0
    Surface(
        color = MaterialTheme.colorScheme.surfaceVariant,
        shape = ThewyjRadius.Small,
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(Modifier.padding(ThewyjSpacing.Md), verticalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
            Text(item.source.relativePath, style = MaterialTheme.typography.titleSmall)
            Text(
                "${formatBytes(item.uploadedBytes)} / ${formatBytes(item.source.sizeBytes)} · ${when (item.status) {
                    TransferItemStatus.PENDING -> stringResource(R.string.waiting_upload)
                    TransferItemStatus.UPLOADING -> stringResource(R.string.uploading)
                    TransferItemStatus.PAUSED -> stringResource(R.string.paused)
                    TransferItemStatus.DONE -> stringResource(R.string.uploaded)
                    TransferItemStatus.ERROR -> stringResource(R.string.upload_failed)
                    TransferItemStatus.CANCELLED -> stringResource(R.string.cancelled)
                }}${if (item.errorMessage.isNotBlank()) " · ${item.errorMessage}" else ""}",
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            LinearProgressIndicator(progress = { percent / 100f }, modifier = Modifier.fillMaxWidth())
            Row(horizontalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
                if (item.status == TransferItemStatus.PAUSED || item.status == TransferItemStatus.ERROR || item.status == TransferItemStatus.PENDING) {
                    OutlinedButton(onClick = onResume, enabled = enabled, shape = ThewyjRadius.Small) { Text(if (item.status == TransferItemStatus.ERROR) stringResource(R.string.retry) else stringResource(R.string.resume)) }
                } else if (item.status == TransferItemStatus.UPLOADING) {
                    OutlinedButton(onClick = onPause, enabled = enabled, shape = ThewyjRadius.Small) { Text(stringResource(R.string.pause)) }
                }
                OutlinedButton(
                    onClick = onCancel,
                    enabled = enabled,
                    shape = ThewyjRadius.Small,
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = MaterialTheme.colorScheme.error),
                ) { Text(stringResource(R.string.cancel)) }
            }
        }
    }
}

private fun formatBytes(bytes: Long): String = formatTransferBytes(bytes)
