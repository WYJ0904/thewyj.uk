package uk.thewyj.app.ui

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
    var statusText by remember { mutableStateOf("准备就绪") }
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
                val res = withContext(Dispatchers.IO) { CloudClipboardPlatformBridge.readImageFromUri(context, uri) }
                res.onSuccess {
                    stagedImage = it
                }.onFailure { err ->
                    onNotify(err.message ?: "无法读取所选图片")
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
        statusText = "正在同步云剪贴板…"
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
                    statusText = "已同步 · $activeDevices 台授权设备"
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
                        listRes.message
                    } else {
                        "离线缓存模式 · ${listRes.message}"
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
                CloudClipboardPlatformBridge.readImageFromUri(context, Uri.parse(share.imageUriString))
            }
            loaded.onSuccess { activeShareStagedImage = it }
                .onFailure { onNotify(it.message ?: "无法读取分享的图片") }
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
            onNotify("检测到疑似${detection.label}，请确认后再发送")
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
                    onNotify("已发送至云剪贴板")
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
                            lastError = res.message,
                            createdAtIso = Instant.now().toString(),
                        )
                        queuedOps = withContext(Dispatchers.IO) { localStore.enqueueOp(account.id, queued) }
                        onDone()
                        onNotify("网络不可用，已保存至本机待发送队列，联网后自动同步")
                    } else {
                        onNotify(res.message)
                    }
                }
            }
            busy = false
        }
    }

    fun sendImagePayload(image: StagedClipboardImage, caption: String, sourceApp: String, onDone: () -> Unit) {
        scope.launch {
            busy = true
            statusText = "正在上传图片至 Task28 私有存储…"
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
                    statusText = "图片已安全同步至云剪贴板"
                    statusKind = "success"
                    onNotify(statusText)
                }
                is ApiCall.Failure -> {
                    statusText = res.message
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
                sourceDeviceLabel = currentDevice?.deviceLabel ?: "本机（等待上传）",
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
                syncLabel = if (op.state == "failed") "同步失败" else "等待上传",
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
                        Text("跨设备云剪贴板", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.SemiBold)
                        Text(
                            "仅在您主动读取或系统分享时同步，绝不后台静默读取本机剪贴板",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    TextButton(onClick = onBack) { Text("返回") }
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
                        TextButton(onClick = { showDevicesDialog = true }) { Text("设备与权限") }
                    }
                }
                if (busy) LinearProgressIndicator(modifier = Modifier.fillMaxWidth())
            }

            val pendingShare = activeShareConfirm
            if (pendingShare != null) {
                item {
                    ThewyjCard(Modifier.fillMaxWidth()) {
                        Column(Modifier.padding(ThewyjSpacing.Lg), verticalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
                            Text("收到系统分享 · 请确认后再同步", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                            if (pendingShare.itemType == "image") {
                                val img = activeShareStagedImage
                                if (img != null) {
                                    Text("图片：${img.fileName} · ${ClipboardDisplayFormatters.formatBytes(img.bytes.size.toLong())} (${img.width}×${img.height})")
                                    val bmp = remember(img.fileName, img.bytes.size) {
                                        BitmapFactory.decodeByteArray(img.bytes, 0, img.bytes.size)?.asImageBitmap()
                                    }
                                    if (bmp != null) {
                                        Image(
                                            bitmap = bmp,
                                            contentDescription = "待确认发送的分享图片",
                                            modifier = Modifier.fillMaxWidth().heightIn(max = 180.dp),
                                            contentScale = ContentScale.Fit,
                                        )
                                    }
                                    Row(horizontalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
                                        ThewyjPrimaryButton(
                                            text = { Text("确认上传至云剪贴板") },
                                            enabled = !busy,
                                            onClick = {
                                                sendImagePayload(img, "", pendingShare.sourceApp) {
                                                    onDismissShare(pendingShare.id)
                                                }
                                            },
                                        )
                                        OutlinedButton(onClick = { onDismissShare(pendingShare.id) }) { Text("取消") }
                                    }
                                } else {
                                    Text("正在读取分享的图片文件…", style = MaterialTheme.typography.bodySmall)
                                }
                            } else {
                                val shareDet = SensitiveClipboardDetector.detect(pendingShare.text)
                                Text(
                                    if (shareDet.sensitive && !activeShareSensitiveConfirm) "••••••••（检测到疑似${shareDet.label}，默认已遮蔽）" else pendingShare.text,
                                    maxLines = 6,
                                    overflow = TextOverflow.Ellipsis,
                                )
                                FlowRow(horizontalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
                                    if (shareDet.sensitive && !activeShareSensitiveConfirm) {
                                        OutlinedButton(onClick = { activeShareSensitiveConfirm = true }) { Text("确认这是我本人要发送的敏感内容") }
                                    } else {
                                        ThewyjPrimaryButton(
                                            text = { Text("确认发送至云剪贴板") },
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
                                    OutlinedButton(onClick = { onDismissShare(pendingShare.id) }) { Text("忽略") }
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
                            label = { Text("输入文本、粘贴链接或点击下方读取系统剪贴板") },
                            modifier = Modifier.fillMaxWidth().heightIn(min = 96.dp),
                            maxLines = 6,
                        )
                        stagedImage?.let { img ->
                            Text(
                                "已选图片：${img.fileName} (${ClipboardDisplayFormatters.formatBytes(img.bytes.size.toLong())})",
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
                                    Text("检测到疑似${compDet.label}，默认暂停自动上传。", fontWeight = FontWeight.Medium)
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        OutlinedButton(onClick = { confirmSensitiveSend = true }) { Text("确认仍要发送") }
                                        TextButton(onClick = { composerText = ""; composerSystemSensitive = false }) { Text("清空") }
                                    }
                                }
                            }
                        }
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm), verticalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
                            OutlinedButton(onClick = {
                                val clip = CloudClipboardPlatformBridge.readForegroundClipboard(context)
                                if (clip == null) {
                                    onNotify("当前系统剪贴板无可读文本（Android 仅允许在前台读取）")
                                } else {
                                    composerText = clip.first
                                    composerSystemSensitive = clip.second
                                    confirmSensitiveSend = false
                                    onNotify(if (clip.second) "已读取系统剪贴板（系统已标记为敏感内容）" else "已从系统剪贴板读取，可核对后发送")
                                }
                            }) { Text("读取系统剪贴板") }
                            OutlinedButton(onClick = { imagePicker.launch("image/*") }) { Text("选择图片") }
                            ThewyjPrimaryButton(
                                text = { Text("发送到云端") },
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
                            "all" to "全部 (${counts.all})",
                            "text" to "文本 (${counts.text})",
                            "link" to "链接 (${counts.link})",
                            "image" to "图片 (${counts.image})",
                            "favorite" to "收藏 (${counts.favorite})",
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
                            label = { Text("搜索内容、域名或来源设备") },
                            singleLine = true,
                            modifier = Modifier.weight(1f),
                        )
                        OutlinedButton(onClick = { scope.launch { refreshAll(incremental = false) } }) { Text("刷新") }
                        TextButton(onClick = { confirmClearDialog = true }) { Text("清空历史") }
                    }
                }
            }

            if (combinedItems.isEmpty()) {
                item {
                    ThewyjCard(Modifier.fillMaxWidth()) {
                        Column(Modifier.padding(ThewyjSpacing.Lg)) {
                            Text("暂无匹配的云剪贴板记录", fontWeight = FontWeight.Medium)
                            Spacer(Modifier.height(4.dp))
                            Text(
                                "可在上方读取系统剪贴板、直接输入发送，或在任意应用中选择「分享 -> Aeris」发送到其他设备。",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    }
                }
            } else {
                items(combinedItems, key = { it.id }) { item ->
                    val badge = ClipboardDisplayFormatters.statusBadge(item)
                    val title = when {
                        item.isSensitive && revealedTextMap[item.id] == null -> "••••••••（敏感内容已隐藏）"
                        item.itemType == "image" -> item.imageName.ifBlank { "图片记录" }
                        else -> item.contentPreview.ifBlank { item.contentText.take(120) }
                    }
                    ThewyjCard(
                        Modifier.fillMaxWidth().clickable { detailItem = item },
                    ) {
                        Column(Modifier.padding(ThewyjSpacing.Md), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                Text(
                                    (if (item.isFavorite) "★ " else "") + when (item.itemType) {
                                        "link" -> "链接"
                                        "image" -> "图片"
                                        else -> "文本"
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
                                                    onNotify("已复制到系统剪贴板")
                                                    if (!item.localOnly) {
                                                        scope.launch {
                                                            withContext(Dispatchers.IO) { api.ackReceipts(listOf(item.id), "copied") }
                                                        }
                                                    }
                                                }
                                            },
                                            contentPadding = PaddingValues(horizontal = 8.dp, vertical = 2.dp),
                                        ) { Text("复制") }
                                    }
                                    TextButton(
                                        onClick = { detailItem = item },
                                        contentPadding = PaddingValues(horizontal = 8.dp, vertical = 2.dp),
                                    ) { Text("详情") }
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
                    onNotify(res.message)
                }
            }
        }

        AlertDialog(
            onDismissRequest = { detailItem = null },
            title = {
                Text(
                    when (activeItem.itemType) {
                        "link" -> "链接详情"
                        "image" -> "图片详情"
                        else -> "文本详情"
                    },
                )
            },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
                    if (activeItem.isSensitive && activeItem.contentMasked && revealedTextMap[activeItem.id] == null) {
                        Text("疑似敏感内容默认遮蔽。确认需查看或复制时请点击下方按钮从云端解密读取。")
                        OutlinedButton(onClick = {
                            scope.launch {
                                val res = withContext(Dispatchers.IO) { api.getItemDetail(activeItem.id, reveal = true) }
                                if (res is ApiCall.Success) revealedTextMap[activeItem.id] = res.value
                                else if (res is ApiCall.Failure) onNotify(res.message)
                            }
                        }) { Text("显示敏感原内容") }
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
                            Text("正在通过 Task28 私有授权加载图片…", style = MaterialTheme.typography.bodySmall)
                        }
                    } else {
                        Text(activeItem.contentText.ifBlank { activeItem.contentPreview })
                        if (activeItem.itemType == "link" && activeItem.normalizedUrl.isNotBlank()) {
                            Text("外部链接仅在您点击「打开链接」时访问，不自动抓取。", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                    HorizontalDivider()
                    Text("来源设备：${activeItem.sourceDeviceLabel} (${activeItem.sourcePlatform})", style = MaterialTheme.typography.bodySmall)
                    Text("同步状态：${ClipboardDisplayFormatters.statusBadge(activeItem)}", style = MaterialTheme.typography.bodySmall)
                    if (activeItem.receipts.isNotEmpty()) {
                        Text(
                            "回执：${activeItem.receipts.joinToString("；") { "${it.deviceLabel}(${if (it.copiedAt.isNotBlank()) "已复制" else "已收到"})" }}",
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
                                    onNotify("已复制图片内容到系统剪贴板")
                                    scope.launch { withContext(Dispatchers.IO) { api.ackReceipts(listOf(activeItem.id), "copied") } }
                                } else {
                                    onNotify("当前系统环境不支持直接写入图片剪贴板，请使用保存或分享")
                                }
                            }) { Text("复制图片") }
                            TextButton(onClick = {
                                CloudClipboardPlatformBridge.saveImageToDownloads(
                                    context, rawBytes, activeItem.imageName, activeItem.imageMime,
                                ).onSuccess { path -> onNotify("已保存至 $path") }
                                    .onFailure { err -> onNotify(err.message ?: "保存失败") }
                            }) { Text("保存") }
                            TextButton(onClick = {
                                val uri = CloudClipboardPlatformBridge.writeCacheImageAndUri(
                                    context, rawBytes, activeItem.imageName, activeItem.imageMime,
                                )
                                if (uri != null) CloudClipboardPlatformBridge.launchSystemShareImage(context, uri, activeItem.imageMime)
                            }) { Text("分享") }
                        }
                    } else if (!activeItem.contentMasked || revealedTextMap[activeItem.id] != null) {
                        TextButton(onClick = {
                            if (CloudClipboardPlatformBridge.copyPlainText(context, "Aeris", activeItem.contentText)) {
                                onNotify("已复制到系统剪贴板")
                                if (!activeItem.localOnly) {
                                    scope.launch { withContext(Dispatchers.IO) { api.ackReceipts(listOf(activeItem.id), "copied") } }
                                }
                            }
                        }) { Text("复制") }
                        if (activeItem.itemType == "link" && activeItem.normalizedUrl.startsWith("https://")) {
                            TextButton(onClick = { ExternalBrowser.open(context, activeItem.normalizedUrl) }) { Text("打开链接") }
                        }
                    }
                    if (!activeItem.localOnly) {
                        TextButton(onClick = {
                            scope.launch {
                                val res = withContext(Dispatchers.IO) { api.toggleFavorite(activeItem.id, !activeItem.isFavorite) }
                                if (res is ApiCall.Success) {
                                    serverItems = serverItems.map { if (it.id == activeItem.id) res.value else it }
                                    detailItem = res.value
                                    onNotify(if (res.value.isFavorite) "已收藏置顶（90天留存）" else "已取消收藏")
                                }
                            }
                        }) { Text(if (activeItem.isFavorite) "取消收藏" else "收藏") }
                        TextButton(onClick = {
                            scope.launch {
                                val res = withContext(Dispatchers.IO) { api.recallItem(activeItem.id) }
                                if (res is ApiCall.Success) {
                                    withContext(Dispatchers.IO) { localStore.recordTombstone(account.id, activeItem.id) }
                                    serverItems = serverItems.filterNot { it.id == activeItem.id }
                                    detailItem = null
                                    onNotify("已撤回云端记录（其他设备无法再拉取，已本机复制副本除外）")
                                } else if (res is ApiCall.Failure) {
                                    onNotify(res.message)
                                }
                            }
                        }) { Text("撤回") }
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
                                onNotify("已删除记录")
                            } else if (res is ApiCall.Failure) {
                                onNotify(res.message)
                            }
                        }
                    }) { Text("删除") }
                }
            },
            dismissButton = { TextButton(onClick = { detailItem = null }) { Text("关闭") } },
        )
    }

    if (showDevicesDialog) {
        AlertDialog(
            onDismissRequest = { showDevicesDialog = false },
            title = { Text("已授权设备与同步权限") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
                    Text("关闭某设备的「允许同步」将阻止该设备拉取或上传云剪贴板。彻底撤销设备会话请前往账户安全中心。", style = MaterialTheme.typography.bodySmall)
                    devices.forEach { dev ->
                        Row(
                            Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Column(Modifier.weight(1f)) {
                                Text(dev.deviceLabel.ifBlank { dev.deviceKey }, fontWeight = FontWeight.Medium)
                                Text(if (dev.current) "当前设备 · ${dev.platform}" else dev.platform, style = MaterialTheme.typography.labelSmall)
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
                                Text("同步", style = MaterialTheme.typography.bodySmall)
                            }
                        }
                    }
                }
            },
            confirmButton = { TextButton(onClick = { showDevicesDialog = false }) { Text("完成") } },
        )
    }

    if (confirmClearDialog) {
        AlertDialog(
            onDismissRequest = { confirmClearDialog = false },
            title = { Text("清空普通剪贴板历史") },
            text = { Text("将删除所有未收藏的云剪贴板记录及关联图片，收藏条目将保留。") },
            confirmButton = {
                TextButton(onClick = {
                    confirmClearDialog = false
                    scope.launch {
                        val res = withContext(Dispatchers.IO) { api.clearHistory(includeFavorites = false) }
                        if (res is ApiCall.Success) {
                            serverItems = serverItems.filter { it.isFavorite }
                            onNotify("已清空 ${res.value} 条普通历史记录")
                        } else if (res is ApiCall.Failure) {
                            onNotify(res.message)
                        }
                    }
                }) { Text("确认清空") }
            },
            dismissButton = { TextButton(onClick = { confirmClearDialog = false }) { Text("取消") } },
        )
    }
}
