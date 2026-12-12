package uk.thewyj.app.ui

import uk.thewyj.app.R
import androidx.compose.ui.res.stringResource
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.MaterialTheme
import uk.thewyj.app.core.design.ThewyjOutlinedButton as OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import uk.thewyj.app.core.design.ThewyjCard
import uk.thewyj.app.core.design.ThewyjPrimaryButton
import uk.thewyj.app.core.design.ThewyjRadius
import uk.thewyj.app.core.design.ThewyjSpacing
import uk.thewyj.app.core.permission.AppPermissionId
import uk.thewyj.app.core.permission.AppPermissionState
import uk.thewyj.app.core.permission.PermissionCenter
import uk.thewyj.app.core.permission.PermissionKind

/**
 * One place that explains every device capability, what is missing, why the
 * app needs it and which system screen fixes it. States are re-read on resume
 * and after each settings round trip, and granted entries never nag again.
 */
@Composable
fun PermissionCenterScreen(onBack: () -> Unit) {
    val context = LocalContext.current
    val resources = androidx.compose.ui.platform.LocalResources.current
    var states by remember(resources) { mutableStateOf(PermissionCenter.states(context, resources)) }
    fun refresh() {
        states = PermissionCenter.states(context, resources)
    }
    val accessibilityConnected by uk.thewyj.app.task21.payment.PaymentAccessibilityStatus.connection.collectAsStateWithLifecycle()
    val accessibilityPhase by uk.thewyj.app.task21.payment.PaymentAccessibilityStatus.phase.collectAsStateWithLifecycle()
    LaunchedEffect(accessibilityConnected, accessibilityPhase) { refresh() }
    val runtimeLauncher = rememberLauncherForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) {
        refresh()
    }
    val settingsLauncher = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) {
        refresh()
    }
    LifecycleResumeEffect(Unit) {
        refresh()
        onPauseOrDispose { }
    }

    Surface(color = MaterialTheme.colorScheme.background, modifier = Modifier.fillMaxSize()) {
        LazyColumn(
            modifier = Modifier.fillMaxSize().padding(ThewyjSpacing.Lg),
            verticalArrangement = Arrangement.spacedBy(ThewyjSpacing.Md),
        ) {
            item {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(ThewyjSpacing.Md)) {
                    OutlinedButton(onClick = onBack, shape = ThewyjRadius.Medium) { Text(stringResource(R.string.back)) }
                    Column {
                        Text(stringResource(R.string.permissions), style = MaterialTheme.typography.headlineMedium)
                        Text(
                            stringResource(R.string.permission_guide),
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
            }
            item { PermissionSummary(states) }
            items(states, key = { it.id.name }) { state ->
                PermissionCard(
                    state = state,
                    onRequestRuntime = {
                        val permissions = PermissionCenter.runtimePermissionsFor(state.id)
                        if (permissions.isNotEmpty()) runtimeLauncher.launch(permissions) else refresh()
                    },
                    onOpenSettings = {
                        PermissionCenter.settingsIntent(context, state.id)?.let { settingsLauncher.launch(it) } ?: refresh()
                    },
                    onOpenAppInfo = { settingsLauncher.launch(PermissionCenter.appDetailsIntent(context)) },
                )
            }
            item {
                Text(
                    stringResource(R.string.system_confirmation),
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    style = MaterialTheme.typography.bodySmall,
                )
            }
            item { Spacer(Modifier.height(ThewyjSpacing.Lg)) }
        }
    }
}

@Composable
private fun PermissionSummary(states: List<AppPermissionState>) {
    val missing = states.filter { !it.granted && it.kind != PermissionKind.OPTIONAL_SETTINGS }
    ThewyjCard(Modifier.fillMaxWidth()) {
        Column(Modifier.padding(ThewyjSpacing.Lg), verticalArrangement = Arrangement.spacedBy(ThewyjSpacing.Xs)) {
            Text(
                if (missing.isEmpty()) stringResource(R.string.permissions_ready) else stringResource(R.string.permissions_left, missing.size),
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.SemiBold,
            )
            Text(
                if (missing.isEmpty()) {
                    stringResource(R.string.permissions_hint)
                } else {
                    stringResource(R.string.missing_permissions) + missing.joinToString("、") { it.title }
                },
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}

@Composable
private fun PermissionCard(
    state: AppPermissionState,
    onRequestRuntime: () -> Unit,
    onOpenSettings: () -> Unit,
    onOpenAppInfo: () -> Unit,
) {
    ThewyjCard(Modifier.fillMaxWidth()) {
        Column(Modifier.padding(ThewyjSpacing.Lg), verticalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
            FlowRow(
                Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm),
                verticalArrangement = Arrangement.spacedBy(ThewyjSpacing.Xs),
            ) {
                Text(
                    state.title,
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold,
                )
                StatusPill(state)
            }
            Text(state.purpose, color = MaterialTheme.colorScheme.onSurfaceVariant)
            if (state.restrictedHint.isNotBlank()) {
                Text(
                    state.restrictedHint,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            FlowRow(horizontalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
                if (state.granted) {
                    OutlinedButton(onClick = onOpenSettings, shape = ThewyjRadius.Medium) { Text(stringResource(R.string.system_settings)) }
                } else if (state.kind == PermissionKind.RUNTIME) {
                    ThewyjPrimaryButton(text = { Text(state.actionLabel) }, onClick = onRequestRuntime)
                } else {
                    ThewyjPrimaryButton(text = { Text(state.actionLabel) }, onClick = onOpenSettings)
                }
                if (state.restrictedSettingsRisk && !state.granted) {
                    OutlinedButton(onClick = onOpenAppInfo, shape = ThewyjRadius.Medium) { Text(stringResource(R.string.restricted_settings)) }
                }
            }
        }
    }
}

@Composable
private fun StatusPill(state: AppPermissionState) {
    val (container, content) = when {
        state.granted -> MaterialTheme.colorScheme.primaryContainer to MaterialTheme.colorScheme.onPrimaryContainer
        state.kind == PermissionKind.OPTIONAL_SETTINGS ->
            MaterialTheme.colorScheme.surfaceVariant to MaterialTheme.colorScheme.onSurfaceVariant
        else -> MaterialTheme.colorScheme.errorContainer to MaterialTheme.colorScheme.onErrorContainer
    }
    Surface(color = container, contentColor = content, shape = ThewyjRadius.Medium) {
        Text(
            state.statusText,
            modifier = Modifier.padding(horizontal = ThewyjSpacing.Md, vertical = ThewyjSpacing.Xs),
            style = MaterialTheme.typography.labelLarge,
            softWrap = true,
        )
    }
}
