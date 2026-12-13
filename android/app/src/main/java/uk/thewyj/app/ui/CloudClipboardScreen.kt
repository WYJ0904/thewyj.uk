package uk.thewyj.app.ui

import uk.thewyj.app.R
import android.graphics.BitmapFactory
import android.net.Uri
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Checkbox
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import uk.thewyj.app.core.auth.AccountSnapshot
import uk.thewyj.app.core.design.ThewyjCard
import uk.thewyj.app.core.design.ThewyjOutlinedButton as OutlinedButton
import uk.thewyj.app.core.design.ThewyjPrimaryButton
import uk.thewyj.app.core.design.ThewyjRadius
import uk.thewyj.app.core.design.ThewyjSpacing
import uk.thewyj.app.core.design.statusContainerColor
import uk.thewyj.app.core.design.statusContentColor
import uk.thewyj.app.core.network.ApiCall
import uk.thewyj.app.core.web.ExternalBrowser
import uk.thewyj.app.task36.ClipboardCounts
import uk.thewyj.app.task36.ClipboardDevicePref
import uk.thewyj.app.task36.ClipboardDisplayFormatters
import uk.thewyj.app.task36.ClipboardItemRecord
import uk.thewyj.app.task36.ClipboardQueuedOp
import uk.thewyj.app.core.network.transferError
import uk.thewyj.app.task36.CloudClipboardApiClient
import uk.thewyj.app.task36.CloudClipboardLocalStore
import uk.thewyj.app.task36.CloudClipboardPlatformBridge
import uk.thewyj.app.task36.PendingSharePayload
import uk.thewyj.app.task36.SensitiveClipboardDetector
import uk.thewyj.app.task36.StagedClipboardImage
import java.time.Instant
import java.util.UUID

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun CloudClipboardScreen(
    account: AccountSnapshot,
    pendingShares: List<PendingSharePayload>,
    syncPulse: Int,
    onDismissShare: (String) -> Unit,
    onNotify: (String) -> Unit,
    onBack: () -> Unit,
    apiClient: CloudClipboardApiClient? = null,
) {
    val context = LocalContext.current
    val resources = androidx.compose.ui.platform.LocalResources.current
    var maxTextBytes by remember(account.id) { androidx.compose.runtime.mutableIntStateOf(0) }
    fun ApiCall.Failure.explanation(@androidx.annotation.StringRes network: Int = R.string.clip_connection_lost): String = when (code) {
        "network_unavailable" -> resources.getString(network)
        "clipboard_text_too_large" -> if (maxTextBytes > 0 && maxTextBytes % 1024 == 0)
            resources.getString(R.string.clip_text_limit, maxTextBytes / 1024) else message
        "invalid_server_response" -> resources.getString(R.string.clip_response)
        "invalid_upload_init" -> resources.getString(R.string.clip_upload_init)
        "missing_download_url" -> resources.getString(R.string.clip_download_url)
        "invalid_download_origin" -> resources.getString(R.string.clip_bad_origin)
        "authentication_required" -> resources.getString(R.string.clip_no_session)
        else -> resources.transferError(code, message)
    }
    val scope = rememberCoroutineScope()
    val api = remember(context, apiClient) { apiClient ?: CloudClipboardApiClient(context) }
    val localStore = remember { CloudClipboardLocalStore(context) }

    var composerText by remember { mutableStateOf("") }
    var composerSystemSensitive by remember { mutableStateOf(false) }
    var confirmSensitiveSend by remember { mutableStateOf(false) }
    var stagedImage by remember { mutableStateOf<StagedClipboardImage?>(null) }

    var activeShareConfirm by remember(pendingShares) { mutableStateOf(pendingShares.firstOrNull()) }
    var activeShareSensitiveConfirm by remember { mutableStateOf(false) }
    var activeShareStagedImage by remember(activeShareConfirm?.id) { mutableStateOf<StagedClipboardImage?>(null) }

    var filterType by remember { mutableStateOf("all") }
    var searchQuery by remember { mutableStateOf("") }
    var counts by remember { mutableStateOf(ClipboardCounts()) }
    var serverItems by remember { mutableStateOf<List<ClipboardItemRecord>>(emptyList()) }
    var queuedOps by remember { mutableStateOf<List<ClipboardQueuedOp>>(emptyList()) }
    var syncCursor by remember { mutableStateOf("") }
    var currentDevice by remember { mutableStateOf<ClipboardDevicePref?>(null) }
    var devices by remember { mutableStateOf<List<ClipboardDevicePref>>(emptyList()) }
    var statusText by remember { mutableStateOf(resources.getString(R.string.ready)) }
    var statusKind by remember { mutableStateOf("info") }
    var busy by remember { mutableStateOf(false) }
    var showDevicesDialog by remember { mutableStateOf(false) }
    var confirmClearDialog by remember { mutableStateOf(false) }
    var detailItem by remember { mutableStateOf<ClipboardItemRecord?>(null) }
    val revealedTextMap = remember { mutableStateMapOf<String, ClipboardItemRecord>() }
    val imageBytesCache = remember { mutableStateMapOf<String, ByteArray>() }
    val imageBitmapsCache = remember { mutableStateMapOf<String, ImageBitmap>() }

    val imagePicker = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri: Uri? ->
        if (uri != null) {
            scope.launch {
                val res = withContext(Dispatchers.IO) { CloudClipboardPlatformBridge.readImageFromUri(context, uri, resources) }
                res.onSuccess {
                    stagedImage = it
                }.onFailure { err ->
                    onNotify(err.message ?: resources.getString(R.string.image_read_failed))
                }
            }
        }
    }

    suspend fun flushOutboxInternal() {
        val currentOps = withContext(Dispatchers.IO) { localStore.loadOutbox(account.id) }
        for (op in currentOps) {
            withContext(Dispatchers.IO) { localStore.updateOpState(account.id, op.clientOpId, "syncing") }
            val result = withContext(Dispatchers.IO) {
                api.createTextItem(
                    contentText = op.contentText,
                    clientOpId = op.clientOpId,
                    sourceApp = op.sourceApp,
                    isSensitive = op.isSensitive,
                    sensitiveReason = if (op.isSensitive) "sensitive" else "",
                    confirmSensitive = op.confirmSensitive,
                )
            }
            when (result) {
                is ApiCall.Success -> withContext(Dispatchers.IO) {
                    localStore.removeOp(account.id, op.clientOpId)
                }
                is ApiCall.Failure -> withContext(Dispatchers.IO) {
                    localStore.updateOpState(account.id, op.clientOpId, "failed", result.message)
                }
            }
        }
        queuedOps = withContext(Dispatchers.IO) { localStore.loadOutbox(account.id) }
    }

    suspend fun refreshAll(incremental: Boolean = false) {
        busy = true
        statusText = resources.getString(R.string.clipboard_syncing)
        statusKind = "info"
        try {
            flushOutboxInternal()
            val needCaps = !incremental || currentDevice == null || devices.isEmpty()
            val (capsRes, listRes) = coroutineScope {
                val capsDeferred = if (needCaps) async(Dispatchers.IO) { api.fetchCapabilities() } else null
                val listDeferred = async(Dispatchers.IO) {
                    api.listItems(
                        limit = 50,
                        offset = 0,
                        query = searchQuery,
                        since = if (incremental && searchQuery.isBlank()) syncCursor else "",
                    )
                }
                Pair(capsDeferred?.await(), listDeferred.await())
            }
            if (capsRes is ApiCall.Success) {
                maxTextBytes = capsRes.value.maxTextBytes
                currentDevice = capsRes.value.currentDevice
                devices = capsRes.value.devices
            }
            when (listRes) {
                is ApiCall.Success -> {
                    val tombstones = withContext(Dispatchers.IO) {
                        localStore.loadTombstones(account.id) + listRes.value.tombstoneIds
                    }
                    val merged = if (incremental && syncCursor.isNotBlank() && searchQuery.isBlank()) {
                        val map = serverItems.filterNot { it.id in tombstones }.associateBy { it.id }.toMutableMap()
                        listRes.value.items.forEach { map[it.id] = it }
                        map.values.sortedWith(compareByDescending<ClipboardItemRecord> { it.isFavorite }.thenByDescending { it.createdAt })
                    } else {
                        listRes.value.items.filterNot { it.id in tombstones }
                    }
                    serverItems = merged
                    counts = listRes.value.counts
                    if (listRes.value.syncCursor.isNotBlank()) syncCursor = listRes.value.syncCursor
                    withContext(Dispatchers.IO) { localStore.saveCachedItems(account.id, merged, syncCursor) }
                    val activeDevices = devices.count { it.syncEnabled }.coerceAtLeast(1)
                    statusText = resources.getString(R.string.clipboard_synced, activeDevices)
                    statusKind = "success"

                    val curKey = currentDevice?.deviceKey.orEmpty()
                    val toAck = merged
                        .filter { it.sourceDeviceId.isNotBlank() && it.sourceDeviceId != curKey }
                        .filter { rec -> rec.receipts.none { it.deviceId == curKey } }
                        .take(30)
                        .map { it.id }
                    if (toAck.isNotEmpty()) {
                        withContext(Dispatchers.IO) { api.ackReceipts(toAck, "received") }
                    }
                }
                is ApiCall.Failure -> {
                    statusText = if (listRes.code == "clipboard_device_disabled") {
                        listRes.explanation()
                    } else {
                        resources.getString(R.string.clipboard_offline, listRes.explanation())
                    }
                    statusKind = "warning"
                }
            }
        } finally {
            busy = false
        }
    }

    LaunchedEffect(account.id) {
        val (cached, cursor) = withContext(Dispatchers.IO) { localStore.loadCachedItems(account.id) }
        serverItems = cached
        syncCursor = cursor
        queuedOps = withContext(Dispatchers.IO) { localStore.loadOutbox(account.id) }
        refreshAll(incremental = false)
    }

    LaunchedEffect(syncPulse) {
        if (syncPulse > 0) refreshAll(incremental = true)
    }

    LaunchedEffect(activeShareConfirm?.id) {
        activeShareSensitiveConfirm = false
        val share = activeShareConfirm
        if (share != null && share.itemType == "image" && share.imageUriString.isNotBlank()) {
            val loaded = withContext(Dispatchers.IO) {
                CloudClipboardPlatformBridge.readImageFromUri(context, Uri.parse(share.imageUriString), resources)
            }
            loaded.onSuccess { activeShareStagedImage = it }
                .onFailure { onNotify(it.message ?: resources.getString(R.string.shared_image_error)) }
        }
    }

    suspend fun applyCreatedItem(item: ClipboardItemRecord) {
        if (serverItems.none { it.id == item.id }) {
            counts = counts.copy(
                all = counts.all + 1,
                text = counts.text + if (item.itemType == "text") 1 else 0,
                link = counts.link + if (item.itemType == "link") 1 else 0,
                image = counts.image + if (item.itemType == "image") 1 else 0,
                favorite = counts.favorite + if (item.isFavorite) 1 else 0,
            )
        }
        serverItems = listOf(item) + serverItems.filterNot { it.id == item.id }
        withContext(Dispatchers.IO) { localStore.saveCachedItems(account.id, serverItems, syncCursor) }
    }

    fun sendTextPayload(
        rawText: String,
        sourceApp: String,
        systemSensitive: Boolean,
        confirmedSensitive: Boolean,
        onDone: () -> Unit,
    ) {
        val text = rawText
        if (text.isBlank()) return
        val detection = SensitiveClipboardDetector.detect(text, systemSensitive)
        if (detection.sensitive && !confirmedSensitive) {
            onNotify(resources.getString(R.string.confirm_sensitive, ClipboardDisplayFormatters.reason(detection, resources)))
            return
        }
        scope.launch {
            busy = true
            val opId = "clipop_${UUID.randomUUID()}"
            val res = withContext(Dispatchers.IO) {
                api.createTextItem(
                    contentText = text,
                    clientOpId = opId,
                    sourceApp = sourceApp,
                    isSensitive = detection.sensitive,
                    sensitiveReason = detection.reason,
                    confirmSensitive = confirmedSensitive,
                )
            }
            when (res) {
                is ApiCall.Success -> {
                    applyCreatedItem(res.value)
                    onDone()
                    onNotify(resources.getString(R.string.clip_sent))
                }
                is ApiCall.Failure -> {
                    if (res.kind.name == "RETRYABLE" && !detection.sensitive) {
                        val queued = ClipboardQueuedOp(
                            clientOpId = opId,
                            itemType = "auto",
                            contentText = text,
                            sourceApp = sourceApp,
                            isSensitive = false,
                            confirmSensitive = false,
                            state = "queued",
                            lastError = res.explanation(R.string.clip_connection),
                            createdAtIso = Instant.now().toString(),
                        )
                        queuedOps = withContext(Dispatchers.IO) { localStore.enqueueOp(account.id, queued) }
                        onDone()
                        onNotify(resources.getString(R.string.clip_queued))
                    } else {
                        onNotify(res.explanation())
                    }
                }
            }
            busy = false
        }
    }

    fun sendImagePayload(image: StagedClipboardImage, caption: String, sourceApp: String, onDone: () -> Unit) {
        scope.launch {
            busy = true
            statusText = resources.getString(R.string.private_upload)
            val opId = "clipop_${UUID.randomUUID()}"
            val res = withContext(Dispatchers.IO) {
                api.uploadImageAndCreateItem(
                    bytes = image.bytes,
                    fileName = image.fileName,
                    mimeType = image.mimeType,
                    width = image.width,
                    height = image.height,
                    caption = caption,
                    clientOpId = opId,
                    sourceApp = sourceApp,
                )
            }
            when (res) {
                is ApiCall.Success -> {
                    applyCreatedItem(res.value)
                    onDone()
                    statusText = resources.getString(R.string.clip_image_sent)
                    statusKind = "success"
                    onNotify(statusText)
                }
                is ApiCall.Failure -> {
                    statusText = res.explanation(R.string.clip_image_upload)
                    statusKind = "warning"
                    onNotify(statusText)
                }
            }
            busy = false
        }
    }

    BackHandler {
        if (detailItem != null) detailItem = null
        else onBack()
    }

    val combinedItems = remember(serverItems, queuedOps, filterType, searchQuery) {
        val localPending = queuedOps.map { op ->
            ClipboardItemRecord(
                id = op.clientOpId,
                itemType = "text",
                contentText = op.contentText,
                contentPreview = op.contentText.take(160),
                contentMasked = false,
                isSensitive = op.isSensitive,
                sensitiveReason = "",
                normalizedUrl = "",
                linkHost = "",
                charCount = op.contentText.length,
                byteSize = op.contentText.toByteArray(Charsets.UTF_8).size.toLong(),
                contentSha256 = "",
                isFavorite = false,
                favoriteUpdatedAt = "",
                sourceDeviceId = currentDevice?.deviceKey ?: "android-local",
                sourceDeviceLabel = currentDevice?.deviceLabel ?: resources.getString(R.string.clip_local),
                sourcePlatform = "android",
                sourceApp = op.sourceApp,
                attachmentFileId = "",
                imageMime = "",
                imageName = "",
                imageWidth = 0,
                imageHeight = 0,
                state = "active",
                syncRevision = 0L,
                clientOpId = op.clientOpId,
                createdAt = op.createdAtIso,
                updatedAt = op.createdAtIso,
                expiresAt = "",
                syncStatus = op.state,
                syncLabel = if (op.state == "failed") resources.getString(R.string.sync_failed) else resources.getString(R.string.waiting_upload),
                localOnly = true,
                localState = op.state,
            )
        }
        (localPending + serverItems).filter { item ->
            when (filterType) {
                "text", "link", "image" -> item.itemType == filterType
                "favorite" -> item.isFavorite
                else -> true
            }
        }.filter { item ->
            val q = searchQuery.trim().lowercase()
            if (q.isBlank()) true
            else if (item.isSensitive) false
            else "${item.contentText} ${item.linkHost} ${item.imageName} ${item.sourceDeviceLabel}".lowercase().contains(q)
        }
    }

    Surface(color = MaterialTheme.colorScheme.background, modifier = Modifier.fillMaxSize()) {
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(ThewyjSpacing.Lg),
            verticalArrangement = Arrangement.spacedBy(ThewyjSpacing.Md),
        ) {
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(Modifier.weight(1f)) {
                        Text(resources.getString(R.string.clipboard_title), style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.SemiBold)
                        Text(
                            resources.getString(R.string.clipboard_privacy),
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    TextButton(onClick = onBack) { Text(resources.getString(R.string.back)) }
                }
            }

            item {
                Surface(
                    color = statusContainerColor(MaterialTheme.colorScheme, statusKind),
                    contentColor = statusContentColor(MaterialTheme.colorScheme, statusKind),
                    shape = ThewyjRadius.Medium,
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = ThewyjSpacing.Md, vertical = ThewyjSpacing.Sm),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(statusText, style = MaterialTheme.typography.bodySmall, modifier = Modifier.weight(1f))
                        TextButton(onClick = { showDevicesDialog = true }) { Text(resources.getString(R.string.devices_permissions)) }
                    }
                }
                if (busy) LinearProgressIndicator(modifier = Modifier.fillMaxWidth())
            }

            val pendingShare = activeShareConfirm
            if (pendingShare != null) {
                item {
                    ThewyjCard(Modifier.fillMaxWidth()) {
                        Column(Modifier.padding(ThewyjSpacing.Lg), verticalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
                            Text(resources.getString(R.string.share_received), style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                            if (pendingShare.itemType == "image") {
                                val img = activeShareStagedImage
                                if (img != null) {
                                    Text(resources.getString(R.string.shared_image, img.fileName, ClipboardDisplayFormatters.formatBytes(img.bytes.size.toLong()), img.width, img.height))
                                    val bmp = remember(img.fileName, img.bytes.size) {
                                        BitmapFactory.decodeByteArray(img.bytes, 0, img.bytes.size)?.asImageBitmap()
                                    }
                                    if (bmp != null) {
                                        Image(
                                            bitmap = bmp,
                                            contentDescription = resources.getString(R.string.image_confirmation),
                                            modifier = Modifier.fillMaxWidth().heightIn(max = 180.dp),
                                            contentScale = ContentScale.Fit,
                                        )
                                    }
                                    Row(horizontalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
                                        ThewyjPrimaryButton(
                                            text = { Text(resources.getString(R.string.confirm_upload)) },
                                            enabled = !busy,
                                            onClick = {
                                                sendImagePayload(img, "", pendingShare.sourceApp) {
                                                    onDismissShare(pendingShare.id)
                                                }
                                            },
                                        )
                                        OutlinedButton(onClick = { onDismissShare(pendingShare.id) }) { Text(resources.getString(R.string.cancel)) }
                                    }
                                } else {
                                    Text(resources.getString(R.string.reading_image), style = MaterialTheme.typography.bodySmall)
                                }
                            } else {
                                val shareDet = SensitiveClipboardDetector.detect(pendingShare.text)
                                Text(
                                    if (shareDet.sensitive && !activeShareSensitiveConfirm) resources.getString(R.string.sensitive_hidden, ClipboardDisplayFormatters.reason(shareDet, resources)) else pendingShare.text,
                                    maxLines = 6,
                                    overflow = TextOverflow.Ellipsis,
                                )
                                FlowRow(horizontalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
                                    if (shareDet.sensitive && !activeShareSensitiveConfirm) {
                                        OutlinedButton(onClick = { activeShareSensitiveConfirm = true }) { Text(resources.getString(R.string.confirm_owner)) }
                                    } else {
                                        ThewyjPrimaryButton(
                                            text = { Text(resources.getString(R.string.confirm_send)) },
                                            enabled = !busy,
                                            onClick = {
                                                sendTextPayload(
                                                    rawText = pendingShare.text,
                                                    sourceApp = pendingShare.sourceApp,
                                                    systemSensitive = false,
                                                    confirmedSensitive = shareDet.sensitive,
                                                ) { onDismissShare(pendingShare.id) }
                                            },
                                        )
                                    }
                                    OutlinedButton(onClick = { onDismissShare(pendingShare.id) }) { Text(resources.getString(R.string.ignore)) }
                                }
                            }
                        }
                    }
                }
            }

            item {
                ThewyjCard(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(ThewyjSpacing.Lg), verticalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
                        val compDet = SensitiveClipboardDetector.detect(composerText, composerSystemSensitive)
                        OutlinedTextField(
                            value = composerText,
                            onValueChange = {
                                composerText = it
                                confirmSensitiveSend = false
                                if (it.isBlank()) composerSystemSensitive = false
                            },
                            label = { Text(resources.getString(R.string.clip_placeholder)) },
                            modifier = Modifier.fillMaxWidth().heightIn(min = 96.dp),
                            maxLines = 6,
                        )
                        stagedImage?.let { img ->
                            Text(
                                resources.getString(R.string.selected_image, img.fileName, ClipboardDisplayFormatters.formatBytes(img.bytes.size.toLong())),
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.primary,
                            )
                        }
                        if (compDet.sensitive && stagedImage == null) {
                            Surface(
                                color = statusContainerColor(MaterialTheme.colorScheme, "warning"),
                                contentColor = statusContentColor(MaterialTheme.colorScheme, "warning"),
                                shape = ThewyjRadius.Medium,
                                modifier = Modifier.fillMaxWidth(),
                            ) {
                                Column(Modifier.padding(ThewyjSpacing.Md), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                    Text(resources.getString(R.string.sensitive_paused, ClipboardDisplayFormatters.reason(compDet, resources)), fontWeight = FontWeight.Medium)
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        OutlinedButton(onClick = { confirmSensitiveSend = true }) { Text(resources.getString(R.string.send_anyway)) }
                                        TextButton(onClick = { composerText = ""; composerSystemSensitive = false }) { Text(resources.getString(R.string.clear)) }
                                    }
                                }
                            }
                        }
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm), verticalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
                            OutlinedButton(onClick = {
                                val clip = CloudClipboardPlatformBridge.readForegroundClipboard(context)
                                if (clip == null) {
                                    onNotify(resources.getString(R.string.clip_empty))
                                } else {
                                    composerText = clip.first
                                    composerSystemSensitive = clip.second
                                    confirmSensitiveSend = false
                                    onNotify(if (clip.second) resources.getString(R.string.clip_marked) else resources.getString(R.string.clip_loaded))
                                }
                            }) { Text(resources.getString(R.string.read_clipboard)) }
                            OutlinedButton(onClick = { imagePicker.launch("image/*") }) { Text(resources.getString(R.string.choose_image)) }
                            ThewyjPrimaryButton(
                                text = { Text(resources.getString(R.string.send_cloud)) },
                                enabled = !busy && (stagedImage != null || composerText.isNotBlank()) && (!compDet.sensitive || confirmSensitiveSend),
                                onClick = {
                                    val img = stagedImage
                                    if (img != null) {
                                        sendImagePayload(img, composerText.trim(), "android_app") {
                                            stagedImage = null
                                            composerText = ""
                                        }
                                    } else {
                                        sendTextPayload(composerText, "android_app", composerSystemSensitive, confirmSensitiveSend) {
                                            composerText = ""
                                            composerSystemSensitive = false
                                            confirmSensitiveSend = false
                                        }
                                    }
                                },
                            )
                        }
                    }
                }
            }

            item {
                Column(verticalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
                    Row(
                        modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm),
                    ) {
                        listOf(
                            "all" to resources.getString(R.string.all_count, counts.all),
                            "text" to resources.getString(R.string.text_count, counts.text),
                            "link" to resources.getString(R.string.link_count, counts.link),
                            "image" to resources.getString(R.string.image_count, counts.image),
                            "favorite" to resources.getString(R.string.favorite_count, counts.favorite),
                        ).forEach { (key, label) ->
                            FilterChip(
                                selected = filterType == key,
                                onClick = { filterType = key },
                                label = { Text(label) },
                            )
                        }
                    }
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        OutlinedTextField(
                            value = searchQuery,
                            onValueChange = { searchQuery = it },
                            label = { Text(resources.getString(R.string.search_clip)) },
                            singleLine = true,
                            modifier = Modifier.weight(1f),
                        )
                        OutlinedButton(onClick = { scope.launch { refreshAll(incremental = false) } }) { Text(resources.getString(R.string.refresh)) }
                        TextButton(onClick = { confirmClearDialog = true }) { Text(resources.getString(R.string.clear_history)) }
                    }
                }
            }

            if (combinedItems.isEmpty()) {
                item {
                    ThewyjCard(Modifier.fillMaxWidth()) {
                        Column(Modifier.padding(ThewyjSpacing.Lg)) {
                            Text(resources.getString(R.string.no_matches), fontWeight = FontWeight.Medium)
                            Spacer(Modifier.height(4.dp))
                            Text(
                                resources.getString(R.string.clip_help),
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    }
                }
            } else {
                items(combinedItems, key = { it.id }) { item ->
                    val badge = ClipboardDisplayFormatters.statusBadge(item, resources)
                    val title = when {
                        item.isSensitive && revealedTextMap[item.id] == null -> resources.getString(R.string.masked_content)
                        item.itemType == "image" -> item.imageName.ifBlank { resources.getString(R.string.image_record) }
                        else -> item.contentPreview.ifBlank { item.contentText.take(120) }
                    }
                    ThewyjCard(
                        Modifier.fillMaxWidth().clickable { detailItem = item },
                    ) {
                        Column(Modifier.padding(ThewyjSpacing.Md), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                Text(
                                    (if (item.isFavorite) "★ " else "") + when (item.itemType) {
                                        "link" -> resources.getString(R.string.link)
                                        "image" -> resources.getString(R.string.image)
                                        else -> resources.getString(R.string.text)
                                    },
                                    style = MaterialTheme.typography.labelMedium,
                                    color = MaterialTheme.colorScheme.primary,
                                )
                                Text(badge, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                            Text(title, maxLines = 3, overflow = TextOverflow.Ellipsis, style = MaterialTheme.typography.bodyMedium)
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text(
                                    item.sourceDeviceLabel.ifBlank { item.sourcePlatform },
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    if (item.itemType != "image" && (!item.isSensitive || revealedTextMap[item.id] != null)) {
                                        TextButton(
                                            onClick = {
                                                val actual = revealedTextMap[item.id]?.contentText ?: item.contentText
                                                if (CloudClipboardPlatformBridge.copyPlainText(context, "Aeris", actual)) {
                                                    onNotify(resources.getString(R.string.copied_to_device))
                                                    if (!item.localOnly) {
                                                        scope.launch {
                                                            withContext(Dispatchers.IO) { api.ackReceipts(listOf(item.id), "copied") }
                                                        }
                                                    }
                                                }
                                            },
                                            contentPadding = PaddingValues(horizontal = 8.dp, vertical = 2.dp),
                                        ) { Text(resources.getString(R.string.copy)) }
                                    }
                                    TextButton(
                                        onClick = { detailItem = item },
                                        contentPadding = PaddingValues(horizontal = 8.dp, vertical = 2.dp),
                                    ) { Text(resources.getString(R.string.details)) }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    detailItem?.let { current ->
        val activeItem = revealedTextMap[current.id] ?: current
        if (activeItem.itemType == "image" && activeItem.attachmentFileId.isNotBlank() && imageBytesCache[activeItem.attachmentFileId] == null) {
            LaunchedEffect(activeItem.attachmentFileId) {
                val res = withContext(Dispatchers.IO) { api.downloadImageBytes(activeItem.attachmentFileId) }
                if (res is ApiCall.Success) {
                    imageBytesCache[activeItem.attachmentFileId] = res.value
                    BitmapFactory.decodeByteArray(res.value, 0, res.value.size)?.asImageBitmap()?.let {
                        imageBitmapsCache[activeItem.attachmentFileId] = it
                    }
                } else if (res is ApiCall.Failure) {
                    onNotify(res.explanation(R.string.clip_image_download))
                }
            }
        }

        AlertDialog(
            onDismissRequest = { detailItem = null },
            title = {
                Text(
                    when (activeItem.itemType) {
                        "link" -> resources.getString(R.string.link_details)
                        "image" -> resources.getString(R.string.image_details)
                        else -> resources.getString(R.string.text_details)
                    },
                )
            },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
                    if (activeItem.isSensitive && activeItem.contentMasked && revealedTextMap[activeItem.id] == null) {
                        Text(resources.getString(R.string.sensitive_hint))
                        OutlinedButton(onClick = {
                            scope.launch {
                                val res = withContext(Dispatchers.IO) { api.getItemDetail(activeItem.id, reveal = true) }
                                if (res is ApiCall.Success) revealedTextMap[activeItem.id] = res.value
                                else if (res is ApiCall.Failure) onNotify(res.explanation())
                            }
                        }) { Text(resources.getString(R.string.reveal_sensitive)) }
                    } else if (activeItem.itemType == "image") {
                        val bmp = imageBitmapsCache[activeItem.attachmentFileId]
                        if (bmp != null) {
                            Image(
                                bitmap = bmp,
                                contentDescription = activeItem.imageName,
                                modifier = Modifier.fillMaxWidth().heightIn(max = 220.dp),
                                contentScale = ContentScale.Fit,
                            )
                        } else {
                            Text(resources.getString(R.string.private_image), style = MaterialTheme.typography.bodySmall)
                        }
                    } else {
                        Text(activeItem.contentText.ifBlank { activeItem.contentPreview })
                        if (activeItem.itemType == "link" && activeItem.normalizedUrl.isNotBlank()) {
                            Text(resources.getString(R.string.external_link), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                    HorizontalDivider()
                    Text(resources.getString(R.string.source_device, activeItem.sourceDeviceLabel, activeItem.sourcePlatform), style = MaterialTheme.typography.bodySmall)
                    Text(resources.getString(R.string.sync_state, ClipboardDisplayFormatters.statusBadge(activeItem, resources)), style = MaterialTheme.typography.bodySmall)
                    if (activeItem.receipts.isNotEmpty()) {
                        Text(
                            resources.getString(R.string.receipts) + "${activeItem.receipts.joinToString("；") { "${it.deviceLabel}(${if (it.copiedAt.isNotBlank()) resources.getString(R.string.copied) else resources.getString(R.string.received)})" }}",
                            style = MaterialTheme.typography.bodySmall,
                        )
                    }
                }
            },
            confirmButton = {
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    if (activeItem.itemType == "image") {
                        val rawBytes = imageBytesCache[activeItem.attachmentFileId]
                        if (rawBytes != null) {
                            TextButton(onClick = {
                                val uri = CloudClipboardPlatformBridge.writeCacheImageAndUri(
                                    context, rawBytes, activeItem.imageName, activeItem.imageMime,
                                )
                                if (uri != null && CloudClipboardPlatformBridge.copyImageUriToClipboard(context, uri)) {
                                    onNotify(resources.getString(R.string.copied_image))
                                    scope.launch { withContext(Dispatchers.IO) { api.ackReceipts(listOf(activeItem.id), "copied") } }
                                } else {
                                    onNotify(resources.getString(R.string.copy_unsupported))
                                }
                            }) { Text(resources.getString(R.string.copy_image)) }
                            TextButton(onClick = {
                                CloudClipboardPlatformBridge.saveImageToDownloads(
                                    context, rawBytes, activeItem.imageName, activeItem.imageMime, resources,
                                ).onSuccess { path -> onNotify(resources.getString(R.string.saved_path, path)) }
                                    .onFailure { err -> onNotify(err.message ?: resources.getString(R.string.save_failed)) }
                            }) { Text(resources.getString(R.string.save)) }
                            TextButton(onClick = {
                                val uri = CloudClipboardPlatformBridge.writeCacheImageAndUri(
                                    context, rawBytes, activeItem.imageName, activeItem.imageMime,
                                )
                                if (uri != null) CloudClipboardPlatformBridge.launchSystemShareImage(context, uri, activeItem.imageMime, resources)
                            }) { Text(resources.getString(R.string.share)) }
                        }
                    } else if (!activeItem.contentMasked || revealedTextMap[activeItem.id] != null) {
                        TextButton(onClick = {
                            if (CloudClipboardPlatformBridge.copyPlainText(context, "Aeris", activeItem.contentText)) {
                                onNotify(resources.getString(R.string.copied_to_device))
                                if (!activeItem.localOnly) {
                                    scope.launch { withContext(Dispatchers.IO) { api.ackReceipts(listOf(activeItem.id), "copied") } }
                                }
                            }
                        }) { Text(resources.getString(R.string.copy)) }
                        if (activeItem.itemType == "link" && activeItem.normalizedUrl.startsWith("https://")) {
                            TextButton(onClick = { ExternalBrowser.open(context, activeItem.normalizedUrl) }) { Text(resources.getString(R.string.open_link)) }
                        }
                    }
                    if (!activeItem.localOnly) {
                        TextButton(onClick = {
                            scope.launch {
                                val res = withContext(Dispatchers.IO) { api.toggleFavorite(activeItem.id, !activeItem.isFavorite) }
                                if (res is ApiCall.Success) {
                                    serverItems = serverItems.map { if (it.id == activeItem.id) res.value else it }
                                    detailItem = res.value
                                    onNotify(if (res.value.isFavorite) resources.getString(R.string.clip_pinned) else resources.getString(R.string.unstarred))
                                }
                            }
                        }) { Text(if (activeItem.isFavorite) resources.getString(R.string.remove_favorite) else resources.getString(R.string.favorite)) }
                        TextButton(onClick = {
                            scope.launch {
                                val res = withContext(Dispatchers.IO) { api.recallItem(activeItem.id) }
                                if (res is ApiCall.Success) {
                                    withContext(Dispatchers.IO) { localStore.recordTombstone(account.id, activeItem.id) }
                                    serverItems = serverItems.filterNot { it.id == activeItem.id }
                                    detailItem = null
                                    onNotify(resources.getString(R.string.recalled))
                                } else if (res is ApiCall.Failure) {
                                    onNotify(res.explanation())
                                }
                            }
                        }) { Text(resources.getString(R.string.recall)) }
                    }
                    TextButton(onClick = {
                        scope.launch {
                            if (activeItem.localOnly) {
                                queuedOps = withContext(Dispatchers.IO) { localStore.removeOp(account.id, activeItem.clientOpId) }
                                detailItem = null
                                return@launch
                            }
                            val res = withContext(Dispatchers.IO) { api.deleteItem(activeItem.id) }
                            if (res is ApiCall.Success) {
                                withContext(Dispatchers.IO) { localStore.recordTombstone(account.id, activeItem.id) }
                                serverItems = serverItems.filterNot { it.id == activeItem.id }
                                detailItem = null
                                onNotify(resources.getString(R.string.item_deleted))
                            } else if (res is ApiCall.Failure) {
                                onNotify(res.explanation())
                            }
                        }
                    }) { Text(resources.getString(R.string.delete)) }
                }
            },
            dismissButton = { TextButton(onClick = { detailItem = null }) { Text(resources.getString(R.string.close)) } },
        )
    }

    if (showDevicesDialog) {
        AlertDialog(
            onDismissRequest = { showDevicesDialog = false },
            title = { Text(resources.getString(R.string.devices_title)) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
                    Text(resources.getString(R.string.devices_help), style = MaterialTheme.typography.bodySmall)
                    devices.forEach { dev ->
                        Row(
                            Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Column(Modifier.weight(1f)) {
                                Text(dev.deviceLabel.ifBlank { dev.deviceKey }, fontWeight = FontWeight.Medium)
                                Text(if (dev.current) resources.getString(R.string.current_device, dev.platform) else dev.platform, style = MaterialTheme.typography.labelSmall)
                            }
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Checkbox(
                                    checked = dev.syncEnabled,
                                    onCheckedChange = { checked ->
                                        scope.launch {
                                            val res = withContext(Dispatchers.IO) {
                                                api.updateDevicePreference(dev.deviceKey, syncEnabled = checked)
                                            }
                                            if (res is ApiCall.Success) {
                                                devices = devices.map { if (it.deviceKey == dev.deviceKey) res.value else it }
                                            }
                                        }
                                    },
                                )
                                Text(resources.getString(R.string.sync), style = MaterialTheme.typography.bodySmall)
                            }
                        }
                    }
                }
            },
            confirmButton = { TextButton(onClick = { showDevicesDialog = false }) { Text(resources.getString(R.string.done)) } },
        )
    }

    if (confirmClearDialog) {
        AlertDialog(
            onDismissRequest = { confirmClearDialog = false },
            title = { Text(resources.getString(R.string.clear_regular)) },
            text = { Text(resources.getString(R.string.clear_confirmation)) },
            confirmButton = {
                TextButton(onClick = {
                    confirmClearDialog = false
                    scope.launch {
                        val res = withContext(Dispatchers.IO) { api.clearHistory(includeFavorites = false) }
                        if (res is ApiCall.Success) {
                            serverItems = serverItems.filter { it.isFavorite }
                            onNotify(resources.getString(R.string.cleared, res.value))
                        } else if (res is ApiCall.Failure) {
                            onNotify(res.explanation())
                        }
                    }
                }) { Text(resources.getString(R.string.confirm_clear)) }
            },
            dismissButton = { TextButton(onClick = { confirmClearDialog = false }) { Text(resources.getString(R.string.cancel)) } },
        )
    }
}
