package uk.thewyj.app.ui

import uk.thewyj.app.R
import androidx.compose.ui.res.stringResource
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import uk.thewyj.app.core.design.ThewyjButton as Button
import androidx.compose.material3.Checkbox
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import uk.thewyj.app.core.design.ThewyjIconButton as IconButton
import androidx.compose.material3.MaterialTheme
import uk.thewyj.app.core.design.ThewyjOutlinedButton as OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import uk.thewyj.app.core.design.ThewyjTextButton as TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material3.Surface
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.semantics.Role
import uk.thewyj.app.core.design.ThewyjHapticPolicy
import uk.thewyj.app.core.design.ThewyjHapticEvent
import uk.thewyj.app.core.design.thewyjPressedFeedback
import uk.thewyj.app.core.design.ThewyjSwipeReveal
import kotlinx.coroutines.launch
import kotlinx.coroutines.flow.collectLatest
import uk.thewyj.app.core.auth.AccountSnapshot
import uk.thewyj.app.core.permission.PermissionCenter
import uk.thewyj.app.core.design.ThewyjRadius
import uk.thewyj.app.core.design.ThewyjCard
import uk.thewyj.app.core.design.ThewyjPrimaryButton
import uk.thewyj.app.task21.store.NotificationHistoryItem
import uk.thewyj.app.task21.store.NotificationRevisionEntity
import uk.thewyj.app.task21.store.NotificationRepository
import uk.thewyj.app.task21.store.NotificationRuleEntity
import uk.thewyj.app.task21.NotificationMediaPresentation
import uk.thewyj.app.task21.payment.PaymentReviewSignals
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.UUID

/**
 * Native「通知」destination. It is the NotiStar-style hub: history, per-app
 * selector, keyword rules and retention. Raw notification content only exists
 * in this local database.
 */
@Composable
fun NotificationHubScreen(
    account: AccountSnapshot,
    onOpenPermissions: () -> Unit = {},
    onOpenFinance: () -> Unit = {},
    onOpenPaymentVerification: () -> Unit = {},
    modifier: Modifier = Modifier,
) {
    val entitled = account.hasEntitlement("notification_archive_access")
    if (!entitled) {
        Column(modifier) {
            RechargeReviewInboxEntry(account.id)
            NotificationEntitlementGate(Modifier.fillMaxSize())
        }
        return
    }
    val context = LocalContext.current
    val resources = androidx.compose.runtime.rememberUpdatedState(androidx.compose.ui.platform.LocalResources.current)
    val state = remember(account.id) { NotificationHubState(context, account.id, resources = { resources.value }) }
    val scope = rememberCoroutineScope()
    val view = LocalView.current
    val haptic = remember(view) { ThewyjHapticPolicy() }
    val snackbar = remember { SnackbarHostState() }
    LaunchedEffect(state.actionMessage) {
        if (state.actionMessage.isNotBlank()) {
            snackbar.showSnackbar(state.actionMessage)
            state.clearActionMessage()
        }
    }
    var tab by remember { mutableIntStateOf(0) }
    var notificationAccess by remember { mutableStateOf(PermissionCenter.notificationListenerGranted(context)) }
    var pendingResumeEpoch by remember { mutableIntStateOf(0) }

    LifecycleResumeEffect(Unit) {
        notificationAccess = PermissionCenter.notificationListenerGranted(context)
        pendingResumeEpoch += 1
        onPauseOrDispose { }
    }

    LaunchedEffect(account.id) {
        // Snapshot semantics: entering the page loads once. While the user stays
        // here the list never auto-refreshes (no flicker, no scroll jump); new
        // notifications keep being stored in the background.
        state.refreshApps()
        state.refreshRules()
    }
    LaunchedEffect(pendingResumeEpoch) { state.refreshPendingPayments() }
    LaunchedEffect(account.id) { PaymentReviewSignals.changes.collect { state.refreshPendingPayments() } }

    // The header scrolls with history, while only visible history rows are composed.
    val header: @Composable () -> Unit = {
        RechargeReviewInboxEntry(account.id)
        Text(
            stringResource(R.string.history),
            style = MaterialTheme.typography.headlineSmall,
            fontWeight = FontWeight.SemiBold,
            modifier = Modifier.padding(start = 16.dp, top = 16.dp, end = 16.dp),
        )
        Text(
            stringResource(R.string.history_stats, state.stats.activeCount,state.stats.storedCharacters / 1024),
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.padding(horizontal = 16.dp, vertical = 4.dp),
        )
        if (!notificationAccess) {
            ThewyjCard(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 4.dp)) {
                Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text(stringResource(R.string.access_off), fontWeight = FontWeight.SemiBold)
                    Text(
                        stringResource(R.string.notification_hint),
                        style = MaterialTheme.typography.bodySmall,
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(onClick = onOpenPermissions) { Text(stringResource(R.string.enable)) }
                        TextButton(onClick = { notificationAccess = PermissionCenter.notificationListenerGranted(context) }) {
                            Text(stringResource(R.string.recheck))
                        }
                    }
                }
            }
        }
        if (state.pendingPayments > 0 || !state.pendingSyncCurrent) {
            ThewyjCard(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 4.dp)) {
                Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text(
                        if (state.pendingSyncCurrent) stringResource(R.string.history_checked, state.pendingPayments)
                        else if (state.pendingObservationAt.isNotBlank()) stringResource(R.string.history_checking, state.pendingPayments)
                        else stringResource(R.string.history_review),
                        fontWeight = FontWeight.SemiBold,
                    )
                    Text(
                        stringResource(R.string.history_ledger),
                        style = MaterialTheme.typography.bodySmall,
                    )
                    Text(
                        if (state.pendingSyncCurrent) {
                            stringResource(R.string.history_matches)
                        } else {
                            stringResource(R.string.history_unverified)
                        },
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(
                            onClick = if (state.sharedPendingPayments > 0) onOpenPaymentVerification else onOpenFinance,
                        ) { Text(stringResource(R.string.handle)) }
                        TextButton(onClick = onOpenPaymentVerification) { Text(stringResource(R.string.verify_local)) }
                    }
                }
            }
        }
        if (state.localOnlyPendingPayments > 0) {
            ThewyjCard(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 4.dp)) {
                Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text(stringResource(R.string.history_local, state.localOnlyPendingPayments), fontWeight = FontWeight.SemiBold)
                    Text(stringResource(R.string.history_upload),
                        style = MaterialTheme.typography.bodySmall)
                    TextButton(onClick = onOpenPaymentVerification) { Text(stringResource(R.string.view_sync)) }
                }
            }
        }
        TabRow(selectedTabIndex = tab) {
            listOf(stringResource(R.string.history_tab), stringResource(R.string.apps_tab), stringResource(R.string.retention_tab)).forEachIndexed { index, label ->
                Tab(
                    selected = tab == index,
                    onClick = { if (tab != index) haptic.perform(view, ThewyjHapticEvent.Tab); tab = index },
                    text = { Text(label) },
                )
            }
        }
    }
    Box(modifier.fillMaxSize()) {
        if (tab == 0) {
            NotificationHistorySection(state, header)
        } else {
            Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())
                .background(MaterialTheme.colorScheme.background)) {
                header()
                when (tab) {
                    1 -> NotificationAppsSection(state, scope)
                    else -> NotificationRulesSection(state, scope)
                }
            }
        }
        // Detail overlay: renders only from the already-loaded safe DTO, so a
        // malformed/null field can never crash the process.
        state.detail?.let { item ->
            NotificationDetailOverlay(
                item = item,
                revisions = state.detailRevisions,
                onMoreRevisions = { scope.launch { state.loadMoreRevisions() } },
                onClose = state::closeDetail,
                onTogglePinned = { scope.launch { state.togglePinned(item) } },
                pinEnabled = !state.actionPending(item),
                loadMedia = { path -> state.mediaFile(path) },
            )
        }
        SnackbarHost(snackbar, modifier = Modifier.align(Alignment.BottomCenter))
    }
}

@Composable
private fun NotificationDetailOverlay(
    item: NotificationHistoryItem,
    revisions: List<NotificationRevisionEntity> = emptyList(),
    onMoreRevisions: () -> Unit = {},
    onClose: () -> Unit,
    onTogglePinned: () -> Unit = {},
    pinEnabled: Boolean = true,
    loadMedia: suspend (String) -> java.io.File? = { null },
) {
    val context = LocalContext.current
    val screenshotLabel = stringResource(R.string.screenshot)
    val unknownLabel = stringResource(R.string.unknown_application)
    val appName = remember(screenshotLabel, unknownLabel, item.sourcePackage, item.mediaOrigin, item.title, item.text) {
        notificationHistorySourceLabel(
            screenshotLabel = screenshotLabel,
            unknownLabel = unknownLabel,
            mediaOrigin = item.mediaOrigin,
            sourcePackage = item.sourcePackage,
            title = item.title,
            text = item.text,
            resolvedAppLabel = uk.thewyj.app.task21.payment.PaymentAppLabels.resolve(context, item.sourcePackage),
        )
    }
    var bitmap by remember(item.revisionId) { mutableStateOf<android.graphics.Bitmap?>(null) }
    val mediaPresentation = remember(item.revisionId, item.mediaState, item.mediaOrigin) {
        NotificationMediaPresentation.presentationState(
            item.mediaState,
            item.mediaOrigin,
            item.title,
            item.text,
            item.bigText,
        )
    }
    var mediaUnavailable by remember(item.revisionId) {
        mutableStateOf(mediaPresentation == NotificationMediaPresentation.UNAVAILABLE)
    }
    var revisionsExpanded by remember(item.instanceId) { mutableStateOf(false) }
    LaunchedEffect(item.revisionId) {
        if (mediaPresentation != NotificationMediaPresentation.AVAILABLE || item.mediaPath.isBlank()) return@LaunchedEffect
        val file = runCatching { loadMedia(item.mediaPath) }.getOrNull()
        val decoded = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) {
            file?.let { android.graphics.BitmapFactory.decodeFile(it.absolutePath) }
        }
        bitmap = decoded
        if (decoded == null) mediaUnavailable = true
    }
    BackHandler(enabled = true) { onClose() }
    Surface(color = MaterialTheme.colorScheme.background, modifier = Modifier.fillMaxSize()) {
        Column(
            Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                OutlinedButton(onClick = onClose, shape = ThewyjRadius.Medium) { Text(stringResource(R.string.back)) }
                Spacer(Modifier.width(12.dp))
                Text(
                    appName,
                    style = MaterialTheme.typography.titleMedium,
                    maxLines = 1,
                )
            }
            Text(
                formatTime(item.postTime),
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            if (item.revisionCount > 1) {
                OutlinedButton(onClick = { revisionsExpanded = !revisionsExpanded }, shape = ThewyjRadius.Medium) {
                    Text(if (revisionsExpanded) stringResource(R.string.collapse_history) else stringResource(R.string.view_history))
                }
                if (revisionsExpanded) {
                    Text(
                        stringResource(R.string.snapshots, revisions.size),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    revisions.forEach { revision ->
                        Surface(
                            color = MaterialTheme.colorScheme.surfaceVariant,
                            shape = ThewyjRadius.Small,
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Column(Modifier.padding(8.dp)) {
                                Text(formatTime(revision.capturedAt), style = MaterialTheme.typography.labelSmall)
                                Text(
                                    revision.bigText.ifBlank { revision.text }.ifBlank { revision.title }
                                        .ifBlank { stringResource(R.string.snapshot_empty) },
                                    style = MaterialTheme.typography.bodySmall,
                                    maxLines = 3,
                                )
                            }
                        }
                    }
                    if (revisions.size < item.revisionCount) {
                        OutlinedButton(onClick = onMoreRevisions) { Text(stringResource(R.string.earlier)) }
                    }
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedButton(onClick = onTogglePinned, enabled = pinEnabled, shape = ThewyjRadius.Medium) {
                    Text(if (item.pinned) stringResource(R.string.remove_favorite) else stringResource(R.string.save_notification))
                }
                Text(
                    if (item.pinned) stringResource(R.string.notification_pinned) else stringResource(R.string.pin_tip),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.align(Alignment.CenterVertically),
                )
            }
            if (item.status == "removed") {
                Surface(
                    color = MaterialTheme.colorScheme.surfaceVariant,
                    contentColor = MaterialTheme.colorScheme.onSurfaceVariant,
                    shape = ThewyjRadius.Small,
                ) {
                    Text(
                        stringResource(R.string.removed),
                        style = MaterialTheme.typography.labelSmall,
                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
                    )
                }
            }
            if (item.title.isNotBlank()) DetailField(stringResource(R.string.title), item.title)
            val readableBody = item.bigText.ifBlank { item.text }.ifBlank { item.summaryText }
                .ifBlank { item.infoText }.ifBlank { item.textLines.joinToString("\n") }
            if (readableBody.isNotBlank()) {
                DetailField(stringResource(R.string.body), readableBody)
            } else if (mediaPresentation == NotificationMediaPresentation.NONE) {
                DetailField(
                    if (item.isGroupSummary) stringResource(R.string.group_summary) else stringResource(R.string.notification_body),
                    if (item.isGroupSummary) stringResource(R.string.empty_group) else stringResource(R.string.empty_notification),
                )
            }
            // Task 24.1 P0-1: the picture Android exposed is shown here; when it
            // could not be read the notification still exists and says so.
            when {
                bitmap != null -> Column(Modifier.fillMaxWidth()) {
                    Text(stringResource(R.string.image), style = MaterialTheme.typography.labelLarge)
                    androidx.compose.foundation.Image(
                        bitmap = bitmap!!.asImageBitmap(),
                        contentScale = androidx.compose.ui.layout.ContentScale.Fit,
                        contentDescription = stringResource(R.string.notification_image),
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(top = 4.dp),
                    )
                }
                mediaPresentation == NotificationMediaPresentation.UNAVAILABLE || mediaUnavailable ->
                    DetailField(
                        stringResource(R.string.image_unavailable),
                        stringResource(R.string.image_missing) +
                            stringResource(R.string.metadata_saved),
                    )
                else -> Unit
            }
            if (item.subText.isNotBlank()) DetailField(stringResource(R.string.subtitle), item.subText)
            if (item.summaryText.isNotBlank()) DetailField(stringResource(R.string.summary), item.summaryText)
            if (item.textLines.isNotEmpty()) DetailField(stringResource(R.string.multiline), item.textLines.joinToString("\n"))
            if (item.merchant.isNotBlank() || item.amountMinor > 0 || item.parseStatus != "UNPARSED") {
                DetailField(
                    stringResource(R.string.recognition),
                    buildString {
                        append(item.parseStatus.ifBlank { "UNPARSED" })
                        if (item.direction.isNotBlank() && item.direction != "UNKNOWN") append(" · ${item.direction}")
                        if (item.amountMinor > 0) append(" · ${formatMinor(item.amountMinor, item.currency)}")
                        if (item.merchant.isNotBlank()) append(" · ${item.merchant}")
                        if (item.financeLinked) append(stringResource(R.string.linked_suffix))
                    },
                )
            }
            DetailField(stringResource(R.string.source_app), appName)
            if (appName != item.sourcePackage && item.sourcePackage.isNotBlank()) {
                DetailField(stringResource(R.string.package_id), item.sourcePackage)
            }
            if (item.sourceEventId.isNotBlank()) DetailField(stringResource(R.string.event_id), item.sourceEventId)
        }
    }
}

@Composable
private fun DetailField(label: String, value: String) {
    Column(Modifier.fillMaxWidth()) {
        Text(label, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Text(
            value.ifBlank { stringResource(R.string.empty) },
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurface,
        )
    }
}

private fun formatMinor(amountMinor: Long, currency: String): String {
    return uk.thewyj.app.finance.CurrencyMoney.format(amountMinor, currency)
}

@Composable
private fun NotificationEntitlementGate(modifier: Modifier) {
    Column(
        modifier.fillMaxSize().padding(24.dp),
        verticalArrangement = Arrangement.Center,
    ) {
        Text(stringResource(R.string.no_archive), style = MaterialTheme.typography.titleLarge)
        Spacer(Modifier.height(8.dp))
        Text(
            stringResource(R.string.no_archive_hint),
            style = MaterialTheme.typography.bodyMedium,
        )
    }
}

@OptIn(ExperimentalLayoutApi::class, ExperimentalMaterial3Api::class)
@Composable
private fun NotificationHistorySection(state: NotificationHubState, header: @Composable () -> Unit) {
    val scope = rememberCoroutineScope()
    var revealedRevision by remember { mutableStateOf<String?>(null) }
    val search = remember(state, scope) {
        NotificationSearchController(scope, state::setSearchText, state::refresh)
    }
    DisposableEffect(search) { onDispose { search.cancel() } }
    LaunchedEffect(state) { state.refreshIfNeeded() }

    val appLabels = remember { mutableStateMapOf<String, String>() }
    var filterSheet by remember { mutableStateOf(false) }
    var refreshing by remember { mutableStateOf(false) }
    val itemPackages = remember(state.items.toList()) {
        state.items.map { it.sourcePackage }.distinct()
    }
    val filterPackages = remember(itemPackages) { itemPackages.take(12) }
    LaunchedEffect(itemPackages) {
        itemPackages.forEach { packageName ->
            if (!appLabels.containsKey(packageName)) appLabels[packageName] = state.appLabel(packageName)
        }
    }

    fun manualRefresh() {
        search.cancel()
        scope.launch {
            refreshing = true
            state.refresh()
            state.refreshApps()
            state.refreshPendingPayments()
            refreshing = false
        }
    }

    LazyColumn(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {
        item(key = "hub-header", contentType = "header") { header() }
        item(key = "history-controls", contentType = "controls") {
            Column(Modifier.fillMaxWidth()) {
                Row(
                    Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    OutlinedTextField(
                        value = state.search,
                        onValueChange = search::submit,
                        label = { Text(stringResource(R.string.search_history)) },
                        singleLine = true,
                        modifier = Modifier.weight(1f),
                    )
                    OutlinedButton(onClick = { filterSheet = true }, shape = ThewyjRadius.Medium) {
                        Text(if (state.appFilter.isBlank()) stringResource(R.string.filters) else stringResource(R.string.filtered))
                    }
                    OutlinedButton(onClick = { manualRefresh() }, enabled = !refreshing, shape = ThewyjRadius.Medium) {
                        Text(if (refreshing) stringResource(R.string.refreshing) else stringResource(R.string.refresh))
                    }
                }
                FlowRow(
                    Modifier.fillMaxWidth().padding(horizontal = 16.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Text(stringResource(R.string.include_removed), style = MaterialTheme.typography.bodySmall)
                    Switch(
                        checked = state.includeRemoved,
                        onCheckedChange = { value ->
                            search.cancel()
                            state.includeRemoved = value
                            scope.launch { state.refresh() }
                        },
                    )
                    if (state.selected.isEmpty()) {
                        OutlinedButton(onClick = { state.selectAll() }) { Text(stringResource(R.string.select_all)) }
                    } else {
                        OutlinedButton(onClick = { state.clearSelection() }) { Text(stringResource(R.string.cancel_selection)) }
                    }
                    if (state.selected.isNotEmpty()) {
                        Button(onClick = { scope.launch { state.deleteSelected() } }) {
                            Text(stringResource(R.string.selected_delete, state.selected.size))
                        }
                        OutlinedButton(onClick = { scope.launch { state.clearAll() } }) { Text(stringResource(R.string.clear_all)) }
                    }
                }
                if (state.appFilter.isNotBlank()) {
                    Row(
                        Modifier.fillMaxWidth().padding(horizontal = 16.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(
                            stringResource(R.string.filtered_app, appLabels[state.appFilter] ?: state.appFilter),
                            style = MaterialTheme.typography.bodySmall,
                            modifier = Modifier.weight(1f),
                        )
                        TextButton(onClick = { search.cancel(); scope.launch { state.setAppFilter("") } }) { Text(stringResource(R.string.clear_filter)) }
                    }
                }
                if (filterSheet) {
                    ModalBottomSheet(onDismissRequest = { filterSheet = false }) {
                        Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text(stringResource(R.string.filter_by_app), style = MaterialTheme.typography.titleMedium)
                            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                FilterChip(
                                    selected = state.appFilter.isBlank(),
                                    onClick = { search.cancel(); scope.launch { state.setAppFilter("") } },
                                    label = { Text(stringResource(R.string.all_apps), maxLines = 1, softWrap = false) },
                                )
                                filterPackages.forEach { packageName ->
                                    FilterChip(
                                        selected = state.appFilter == packageName,
                                        onClick = {
                                            search.cancel()
                                            scope.launch {
                                                state.setAppFilter(if (state.appFilter == packageName) "" else packageName)
                                            }
                                        },
                                        label = { Text(appLabels[packageName] ?: packageName, maxLines = 1, softWrap = false) },
                                    )
                                }
                            }
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Text(stringResource(R.string.include_removed), modifier = Modifier.weight(1f))
                                Switch(
                                    checked = state.includeRemoved,
                                    onCheckedChange = { value ->
                                        search.cancel()
                                        state.includeRemoved = value
                                        scope.launch { state.refresh() }
                                    },
                                )
                            }
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                OutlinedButton(onClick = {
                                    search.cancel()
                                    state.includeRemoved = true
                                    scope.launch { state.setAppFilter("") }
                                }) { Text(stringResource(R.string.reset)) }
                                ThewyjPrimaryButton(text = { Text(stringResource(R.string.done)) }, onClick = { filterSheet = false })
                            }
                        }
                    }
                }
            }
        }
        items(state.items, key = { it.revisionId }, contentType = { "notification" }) { item ->
            Box(Modifier.fillMaxWidth().padding(horizontal = 12.dp)) {
                NotificationHistoryCard(
                    state = state,
                    item = item,
                    appLabel = notificationHistorySourceLabel(
                        screenshotLabel = stringResource(R.string.screenshot),
                        unknownLabel = stringResource(R.string.unknown_application),
                        mediaOrigin = item.mediaOrigin,
                        sourcePackage = item.sourcePackage,
                        title = item.title,
                        text = item.text,
                        resolvedAppLabel = appLabels[item.sourcePackage] ?: item.sourcePackage,
                    ),
                    onOpen = { scope.launch { state.openDetail(item) } },
                    onDelete = { scope.launch { state.deleteOne(item.revisionId) } },
                    revealed = revealedRevision == item.revisionId,
                    onReveal = { open -> revealedRevision = if (open) item.revisionId else null },
                )
            }
        }
        item(key = "history-footer", contentType = "footer") {
            when {
                state.loading -> Box(Modifier.fillMaxWidth().padding(24.dp), contentAlignment = Alignment.Center) {
                    Text(stringResource(R.string.read_history))
                }
                state.error.isNotBlank() -> Box(Modifier.fillMaxWidth().padding(24.dp), contentAlignment = Alignment.Center) { Text(state.error) }
                state.items.isEmpty() -> Box(Modifier.fillMaxWidth().padding(24.dp), contentAlignment = Alignment.Center) {
                    Text(stringResource(R.string.no_history))
                }
            }
            if (state.hasMore) {
                OutlinedButton(
                    onClick = { scope.launch { state.loadMore() } },
                    enabled = !state.loading && !state.loadingMore,
                    modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 8.dp),
                ) { Text(if (state.loadingMore) stringResource(R.string.read_history) else stringResource(R.string.more_notifications)) }
            }
        }
    }
}

internal fun notificationHistorySourceLabel(
    mediaOrigin: String,
    sourcePackage: String,
    title: String,
    text: String,
    resolvedAppLabel: String,
    screenshotLabel: String = "屏幕截图",
    unknownLabel: String = "未知应用",
): String {
    val origin = mediaOrigin.trim().lowercase()
    val packageName = sourcePackage.trim().lowercase()
    val screenshotPackage = packageName in setOf(
        "com.samsung.android.app.smartcapture",
        "com.samsung.android.screenshot",
        "com.android.systemui",
    )
    val screenshotText = screenshotPackage && uk.thewyj.app.task21.screenshot.ScreenshotEvidence.isScreenshotEvent(
        sourcePackage = sourcePackage,
        channelId = "",
        title = title,
        text = text,
        bigText = "",
        hasMedia = origin == "media_store" || origin == "media_store+notification",
    )
    return when {
        screenshotText -> screenshotLabel
        else -> resolvedAppLabel.ifBlank { unknownLabel }
    }
}

@Composable
private fun NotificationHistoryCard(
    state: NotificationHubState,
    item: NotificationHistoryItem,
    appLabel: String,
    onOpen: () -> Unit,
    onDelete: () -> Unit,
    revealed: Boolean = false,
    onReveal: (Boolean) -> Unit = {},
) {
    val scope = rememberCoroutineScope()
    val view = LocalView.current
    val haptic = remember(view) { ThewyjHapticPolicy() }
    val interaction = remember(item.revisionId) { MutableInteractionSource() }
    val selected by remember(state, item.revisionId) {
        derivedStateOf { state.selected.contains(item.revisionId) }
    }

    val mediaPresentation = remember(item.revisionId, item.mediaState, item.mediaOrigin) {
        NotificationMediaPresentation.presentationState(
            item.mediaState,
            item.mediaOrigin,
            item.title,
            item.text,
            item.bigText,
        )
    }
    val readableBody = item.bigText.ifBlank { item.text }.ifBlank { item.summaryText }
        .ifBlank { item.infoText }.ifBlank { item.textLines.joinToString("\n") }
    val noReadableText = item.title.isBlank() && readableBody.isBlank() && item.textLines.isEmpty()
    ThewyjSwipeReveal(
        identity = item.revisionId,
        revealed = revealed,
        onReveal = onReveal,
        onThreshold = { haptic.perform(view, ThewyjHapticEvent.SwipeThreshold) },
        actions = {
            TextButton(onClick = {
                scope.launch { state.togglePinned(item) }
                haptic.perform(view, ThewyjHapticEvent.ImportantToggle)
                onReveal(false)
            }, enabled = !state.actionPending(item)) { Text(if (item.pinned) stringResource(R.string.remove_favorite) else stringResource(R.string.favorite)) }
        },
    ) {
    Surface(modifier = Modifier.fillMaxWidth().padding(vertical = 1.dp)
        .semantics { this.selected = selected }
        .thewyjPressedFeedback(interaction, surfaceOnly = true)
        .combinedClickable(interactionSource = interaction, indication = androidx.compose.material3.ripple(), role = Role.Button,
            hapticFeedbackEnabled = false, // The shared policy owns long-press feedback.
            onClickLabel = stringResource(R.string.notification_open), onClick = onOpen,
            onLongClickLabel = stringResource(R.string.notification_select), onLongClick = {
                scope.launch { state.toggleSelection(item.revisionId) }
                haptic.perform(view, ThewyjHapticEvent.LongPressSelection)
            }),
        shape = ThewyjRadius.Small,
        color = if (selected) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surface,
    ) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 4.dp, vertical = 8.dp), verticalAlignment = Alignment.Top) {
            Checkbox(
                checked = selected,
                onCheckedChange = { scope.launch { state.toggleSelection(item.revisionId) } },
            )
            Column(Modifier.weight(1f)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        appLabel,
                        modifier = Modifier.weight(1f),
                        style = MaterialTheme.typography.labelLarge,
                        maxLines = 1,
                        softWrap = false,
                        overflow = TextOverflow.Ellipsis,
                    )
                    Text(formatTime(item.postTime), style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                if (item.title.isNotBlank()) {
                    Text(
                        item.title,
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.Medium,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
                if (readableBody.isNotBlank()) {
                    Text(readableBody, style = MaterialTheme.typography.bodySmall, maxLines = 2, overflow = TextOverflow.Ellipsis)
                } else if (mediaPresentation == NotificationMediaPresentation.AVAILABLE) {
                    Text(stringResource(R.string.image_only), style = MaterialTheme.typography.bodySmall)
                } else if (noReadableText) {
                    Text(
                        if (item.isGroupSummary) stringResource(R.string.no_group_text) else stringResource(R.string.no_original_text),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                if (item.collapsedUpdates && item.revisionCount > 1 || item.financeLinked) Text(
                    listOfNotNull(
                        stringResource(R.string.status_updated).takeIf { item.collapsedUpdates && item.revisionCount > 1 },
                        stringResource(R.string.linked).takeIf { item.financeLinked },
                    ).joinToString(" · "),
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                if (item.pinned) {
                    Surface(
                        color = MaterialTheme.colorScheme.primaryContainer,
                        contentColor = MaterialTheme.colorScheme.onPrimaryContainer,
                        shape = ThewyjRadius.Small,
                        modifier = Modifier.padding(top = 2.dp),
                    ) {
                        Text(
                            stringResource(R.string.pinned),
                            style = MaterialTheme.typography.labelSmall,
                            modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp),
                        )
                    }
                }
                if (mediaPresentation != NotificationMediaPresentation.NONE) {
                    Surface(
                        color = MaterialTheme.colorScheme.surfaceVariant,
                        contentColor = MaterialTheme.colorScheme.onSurfaceVariant,
                        shape = ThewyjRadius.Small,
                        modifier = Modifier.padding(top = 2.dp),
                    ) {
                        Text(
                            if (mediaPresentation == NotificationMediaPresentation.AVAILABLE) stringResource(R.string.has_image) else stringResource(R.string.image_unavailable),
                            style = MaterialTheme.typography.labelSmall,
                            modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp),
                        )
                    }
                }
                // History keeps removed notifications; the state is shown as a
                // readable low-weight badge instead of nearly invisible text.
                if (item.status == "removed") {
                    Surface(
                        color = MaterialTheme.colorScheme.surfaceVariant,
                        contentColor = MaterialTheme.colorScheme.onSurfaceVariant,
                        shape = ThewyjRadius.Small,
                        modifier = Modifier.padding(top = 2.dp),
                    ) {
                        Text(
                            stringResource(R.string.removed),
                            style = MaterialTheme.typography.labelSmall,
                            modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp),
                        )
                    }
                }
            }
            IconButton(onClick = onDelete, enabled = !state.actionPending(item), modifier = Modifier.size(48.dp)) {
                Icon(
                    androidx.compose.material.icons.Icons.Default.Delete,
                    contentDescription = stringResource(R.string.notification_delete),
                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
    }
    }
}

private fun formatTime(value: Long): String =
    SimpleDateFormat("MM-dd HH:mm", Locale.getDefault()).format(Date(value))

@Composable
private fun NotificationAppsSection(state: NotificationHubState, scope: kotlinx.coroutines.CoroutineScope) {
    Column(Modifier.fillMaxWidth()) {
        FlowRow(Modifier.fillMaxWidth().padding(16.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Button(onClick = { scope.launch { state.setAllAppPolicies(true) } }) { Text(stringResource(R.string.select_all)) }
            OutlinedButton(onClick = { scope.launch { state.setAllAppPolicies(false) } }) { Text(stringResource(R.string.select_none)) }
            OutlinedButton(onClick = { scope.launch { state.refreshApps() } }) { Text(stringResource(R.string.refresh)) }
        }
        Text(
            stringResource(R.string.selection_hint),
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.padding(horizontal = 16.dp),
        )
        Column(Modifier.fillMaxWidth().padding(horizontal = 12.dp)) {
            state.appEntries.forEach { entry ->
                Row(
                    Modifier.fillMaxWidth().padding(vertical = 6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(Modifier.weight(1f)) {
                        Text(entry.label, style = MaterialTheme.typography.bodyLarge)
                        if (!entry.installed) {
                            Text(stringResource(R.string.uninstalled), style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.outline)
                        }
                    }
                    Switch(
                        checked = entry.enabled,
                        onCheckedChange = { value -> scope.launch { state.setAppPolicy(entry.packageName, value) } },
                    )
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
private fun NotificationRulesSection(state: NotificationHubState, scope: kotlinx.coroutines.CoroutineScope) {
    var includeKeywords by remember { mutableStateOf("") }
    var excludeKeywords by remember { mutableStateOf("") }
    var ruleName by remember { mutableStateOf("") }
    // Task 24.1: 7 天 / 30 天 / 90 天 / 1 年 / 永久（0 = 不自动删除）。
    val defaultRuleName = stringResource(R.string.untitled_rule)
    val retentionOptions: List<Pair<Int, String>> = listOf(
        7 to stringResource(R.string.seven_days_label),
        30 to stringResource(R.string.thirty_days),
        90 to stringResource(R.string.ninety_days),
        365 to stringResource(R.string.year),
        NotificationRepository.PERMANENT_RETENTION_DAYS to stringResource(R.string.permanent),
    )

    Column(Modifier.fillMaxWidth().padding(16.dp)) {
        Text(stringResource(R.string.retention), style = MaterialTheme.typography.titleMedium)
        FlowRow(
            Modifier.fillMaxWidth().padding(vertical = 8.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            retentionOptions.forEach { (days, label) ->
                if (state.settingsRetentionDays == days) {
                    Button(onClick = {}) { Text(label, maxLines = 1, softWrap = false) }
                } else {
                    OutlinedButton(onClick = { scope.launch { state.updateRetention(days) } }) {
                        Text(label, maxLines = 1, softWrap = false)
                    }
                }
            }
        }
        Text(
            stringResource(R.string.retention_hint) +
                if (state.pinnedCount > 0) stringResource(R.string.pinned_count, state.pinnedCount) else "",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Text(
            if (state.settingsRetentionDays == NotificationRepository.PERMANENT_RETENTION_DAYS) {
                stringResource(R.string.permanent_hint)
            } else {
                stringResource(R.string.retention_stats, state.settingsRetentionDays, state.stats.storedCharacters / 1024, state.stats.revisionCount)
            },
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Spacer(Modifier.height(16.dp))
        Text(stringResource(R.string.rules), style = MaterialTheme.typography.titleMedium)
        OutlinedTextField(
            value = ruleName,
            onValueChange = { ruleName = it },
            label = { Text(stringResource(R.string.rule_name)) },
            singleLine = true,
            modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp),
        )
        OutlinedTextField(
            value = includeKeywords,
            onValueChange = { includeKeywords = it },
            label = { Text(stringResource(R.string.include)) },
            singleLine = true,
            modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp),
        )
        OutlinedTextField(
            value = excludeKeywords,
            onValueChange = { excludeKeywords = it },
            label = { Text(stringResource(R.string.exclude)) },
            singleLine = true,
            modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp),
        )
        Button(onClick = {
            scope.launch {
                state.saveRule(
                    NotificationRuleEntity(
                        ruleId = "rule-" + UUID.randomUUID(),
                        accountId = state.accountId,
                        name = ruleName.ifBlank { defaultRuleName },
                        enabled = 1,
                        appScope = "*",
                        includeKeywords = includeKeywords,
                        excludeKeywords = excludeKeywords,
                        matchAll = 0,
                        updatedAt = System.currentTimeMillis(),
                    ),
                )
            }
        }) { Text(stringResource(R.string.save_rule)) }
        Spacer(Modifier.height(12.dp))
        Column(Modifier.fillMaxWidth()) {
            state.rules.forEach { rule ->
                Row(Modifier.fillMaxWidth().padding(vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text(rule.name, style = MaterialTheme.typography.bodyLarge)
                        Text(
                            stringResource(R.string.keywords, rule.includeKeywords.ifBlank { "—" }, rule.excludeKeywords.ifBlank { "—" }),
                            style = MaterialTheme.typography.labelSmall,
                        )
                    }
                    OutlinedButton(onClick = { scope.launch { state.deleteRule(rule.ruleId) } }) { Text(stringResource(R.string.delete)) }
                }
            }
        }
    }
}
