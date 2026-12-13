package uk.thewyj.app.ui

import android.content.Intent
import android.net.Uri
import androidx.compose.material3.Checkbox
import androidx.compose.ui.platform.LocalUriHandler
import androidx.activity.compose.BackHandler
import androidx.activity.compose.LocalActivity
import androidx.compose.foundation.Image
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.PressInteraction
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.consumeWindowInsets
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.List
import androidx.compose.material.icons.filled.Build
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.Person
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import uk.thewyj.app.core.design.ThewyjOutlinedButton as OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import uk.thewyj.app.core.design.ThewyjTextButton as TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import uk.thewyj.app.core.design.ThewyjHapticEvent
import uk.thewyj.app.core.design.ThewyjHapticPolicy
import uk.thewyj.app.core.design.thewyjPressedFeedback
import kotlinx.coroutines.flow.collectLatest
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.compose.LifecycleResumeEffect
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import uk.thewyj.app.BuildConfig
import uk.thewyj.app.R
import uk.thewyj.app.core.auth.AccountSnapshot
import uk.thewyj.app.core.auth.AuthInputPolicy
import uk.thewyj.app.core.design.ThewyjCard
import uk.thewyj.app.core.design.ThewyjPrimaryButton
import uk.thewyj.app.core.design.ThewyjRadius
import uk.thewyj.app.core.design.ThewyjSpacing
import uk.thewyj.app.core.design.ThewyjTouch
import uk.thewyj.app.core.design.statusContainerColor
import uk.thewyj.app.core.design.statusContentColor
import uk.thewyj.app.core.session.ConnectionMode
import uk.thewyj.app.core.permission.PermissionCenter
import uk.thewyj.app.core.permission.PermissionDecisions
import uk.thewyj.app.task21.payment.PaymentAccessibilityStatus
import uk.thewyj.app.task21.payment.SourceAppLauncher
import uk.thewyj.app.task21.payment.PaymentVerificationCenter
import uk.thewyj.app.core.session.SessionState
import uk.thewyj.app.core.update.UpdateUiState
import uk.thewyj.app.core.web.ThewyjWebView
import uk.thewyj.app.core.web.webContentActive
import kotlinx.coroutines.flow.StateFlow
import uk.thewyj.app.core.features.FeatureUiState
import uk.thewyj.app.core.features.ReleaseChannel
import uk.thewyj.app.task36.PendingSharePayload

@Composable
fun ThewyjApp(viewModel: AppViewModel) {
    val session by viewModel.session.collectAsStateWithLifecycle()
    val destination by viewModel.destination.collectAsStateWithLifecycle()
    val webRoute by viewModel.webRoute.collectAsStateWithLifecycle()
    val webEpoch by viewModel.webEpoch.collectAsStateWithLifecycle()
    val navigationEpoch by viewModel.navigationEpoch.collectAsStateWithLifecycle()
    val notice by viewModel.notice.collectAsStateWithLifecycle()
    val nativeDark by viewModel.nativeDark.collectAsStateWithLifecycle()
    val authBusy by viewModel.authBusy.collectAsStateWithLifecycle()
    val paymentVerification by viewModel.paymentVerification.collectAsStateWithLifecycle()
    val pendingShares by viewModel.pendingShares.collectAsStateWithLifecycle()
    val clipboardSyncPulse by viewModel.clipboardSyncPulse.collectAsStateWithLifecycle()
    val openClipboardRequest by viewModel.openClipboardRequest.collectAsStateWithLifecycle()
    val features by viewModel.features.collectAsStateWithLifecycle()
    val snackbar = remember { SnackbarHostState() }
    val context = androidx.compose.ui.platform.LocalContext.current

    LifecycleResumeEffect(Unit) {
        viewModel.refreshUpdatePermission()
        viewModel.resumeFeatures()
        onPauseOrDispose { viewModel.pauseFeatures() }
    }

    LaunchedEffect(notice) {
        if (notice.isNotBlank()) {
            snackbar.showSnackbar(notice)
            viewModel.clearNotice()
        }
    }

    Box(Modifier.fillMaxSize()) {
        if (isPublicTransferRoute(webRoute) && session !is SessionState.Authenticated) {
            PublicTransferShell(
                route = webRoute,
                webEpoch = webEpoch,
                navigationEpoch = navigationEpoch,
                onRouteChanged = viewModel::onWebRouteChanged,
                onLeave = { viewModel.openRoute("/login") },
                onWebError = viewModel::setNotice,
                onThemeChanged = viewModel::onWebThemeChanged,
            )
        } else when (val current = session) {
            SessionState.Initializing -> LoadingScreen()
            is SessionState.StorageUnavailable -> Surface(Modifier.fillMaxSize()) {
                Column(Modifier.padding(24.dp), verticalArrangement = Arrangement.Center) {
                    Text(current.messageRes?.let { stringResource(it) } ?: current.message)
                    ThewyjPrimaryButton(text = { Text(stringResource(R.string.retry_session)) }, onClick = viewModel::retryRestore)
                }
            }
            is SessionState.SignedOut -> AuthScreen(
                message = current.messageRes?.let { stringResource(it) } ?: current.message,
                busy = authBusy,
                onLogin = viewModel::login,
                onRegister = viewModel::register,
            )
            is SessionState.VerificationRequired -> AuthenticationVerificationScreen(
                state = current, busy = authBusy, onVerify = viewModel::verifyAuthentication,
                onChangePassword = viewModel::completeTemporaryPassword, onCancel = viewModel::cancelAuthentication,
            )
            is SessionState.Authenticated -> {
                var displayLanguage by remember(current.account.id) { mutableStateOf<String?>(null) }
                AccountLanguage(displayLanguage) {
                    val restoredMessage = stringResource(R.string.connection_restored)
                    AuthenticatedShell(
                        onDisplayLanguage = { displayLanguage = it },
                        state = current,
                        destination = destination,
                        webRoute = webRoute,
                        webEpoch = webEpoch,
                        navigationEpoch = navigationEpoch,
                        updateState = viewModel.updateState,
                        featureState = features,
                        onSelectChannel = viewModel::selectReleaseChannel,
                        onDestination = viewModel::select,
                        onOpenRoute = viewModel::openRoute,
                        onWebRouteChanged = viewModel::onWebRouteChanged,
                        onRefresh = { viewModel.refreshSession(restoredMessage) },
                        onLogout = viewModel::logout,
                        onCheckUpdate = viewModel::checkForUpdate,
                        onStartUpdate = viewModel::startUpdate,
                        onWebThemeChanged = viewModel::onWebThemeChanged,
                        paymentVerificationRecognitionId = paymentVerification,
                        onClosePaymentVerification = viewModel::closePaymentVerification,
                        pendingShares = pendingShares,
                        clipboardSyncPulse = clipboardSyncPulse,
                        openClipboardRequest = openClipboardRequest,
                        onDismissPendingShare = viewModel::dismissPendingShare,
                        onInstallUpdate = {
                            viewModel.prepareInstall()?.let { intent ->
                                runCatching { context.startActivity(intent) }
                            }
                        },
                        onWebError = viewModel::setNotice,
                    )
                }
            }
        }
        SnackbarHost(hostState = snackbar, modifier = Modifier.align(Alignment.BottomCenter))
    }
}

/** A recipient needs only the public share route, even while session recovery runs. */
// Keep the host Activity, remembered WebView and pending file chooser alive.
// Only the signed-in composition follows the account language.
@Composable
private fun AccountLanguage(language: String?, content: @Composable () -> Unit) {
    val context = LocalContext.current
    val configuration = androidx.compose.ui.platform.LocalConfiguration.current
    val localized = remember(configuration, language) {
        android.content.res.Configuration(configuration).apply {
            if (language != null) setLocale(java.util.Locale.forLanguageTag(language))
        }
    }
    val resources = remember(context, localized) { context.createConfigurationContext(localized).resources }
    androidx.compose.runtime.CompositionLocalProvider(
        androidx.compose.ui.platform.LocalConfiguration provides localized,
        androidx.compose.ui.platform.LocalResources provides resources,
        content = content,
    )
}

@Composable
private fun PublicTransferShell(
    route: String,
    webEpoch: Int,
    navigationEpoch: Int,
    onRouteChanged: (String) -> Unit,
    onLeave: () -> Unit,
    onWebError: (String) -> Unit,
    onThemeChanged: (Boolean) -> Unit,
) {
    var backRequest by remember { mutableIntStateOf(0) }
    BackHandler { backRequest += 1 }
    ThewyjWebView(
        route = route,
        navigationEpoch = navigationEpoch,
        sessionEpoch = webEpoch,
        backNavigationRequest = backRequest,
        onRefreshSession = {},
        onLogout = onLeave,
        onRouteChanged = onRouteChanged,
        onCanGoBackChanged = {},
        onMainFrameError = onWebError,
        onThemeChanged = onThemeChanged,
        onUnhandledBack = onLeave,
    )
}

@Composable
private fun LoadingScreen() {
    Surface(color = MaterialTheme.colorScheme.background, modifier = Modifier.fillMaxSize()) {
        Column(
            modifier = Modifier.fillMaxSize(),
            verticalArrangement = Arrangement.Center,
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Text("Aeris", style = MaterialTheme.typography.titleMedium)
            Spacer(Modifier.height(ThewyjSpacing.Md))
            CircularProgressIndicator(modifier = Modifier.size(20.dp), strokeWidth = 2.dp)
            Spacer(Modifier.height(ThewyjSpacing.Md))
            Text(stringResource(R.string.restore_session), color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}

@Composable
private fun AuthScreen(
    message: String,
    busy: Boolean,
    onLogin: (String, String) -> Unit,
    onRegister: (String, String, Boolean) -> Unit,
) {
    var username by remember { mutableStateOf("") }
    var secret by remember { mutableStateOf("") }
    var secretVisible by remember { mutableStateOf(false) }
    var registerMode by remember { mutableStateOf(false) }
    var termsAccepted by remember { mutableStateOf(false) }
    val uriHandler = LocalUriHandler.current
    val valid = AuthInputPolicy.canSubmit(username, secret, registerMode)

    Surface(color = MaterialTheme.colorScheme.background, modifier = Modifier.fillMaxSize()) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .imePadding()
                .padding(horizontal = 24.dp, vertical = 40.dp),
            verticalArrangement = Arrangement.Center,
        ) {
            Image(painterResource(R.drawable.ic_launcher), contentDescription = "Aeris", modifier = Modifier.size(64.dp))
            Spacer(Modifier.height(ThewyjSpacing.Lg))
            Text("Aeris", style = MaterialTheme.typography.displaySmall)
            if (BuildConfig.DEBUG) {
                Text(stringResource(R.string.test_host, Uri.parse(BuildConfig.THEWYJ_BASE_URL).host.orEmpty()), style = MaterialTheme.typography.bodySmall)
            }
            Text(
                stringResource(R.string.auth_intro),
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                style = MaterialTheme.typography.bodyLarge,
            )
            Spacer(Modifier.height(ThewyjSpacing.Xl))
            ThewyjCard(Modifier.fillMaxWidth()) {
                Column(Modifier.padding(ThewyjSpacing.Xl)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
                        AuthModeButton(stringResource(R.string.sign_in), !registerMode) { registerMode = false }
                        AuthModeButton(stringResource(R.string.sign_up), registerMode) { registerMode = true }
                    }
                    Spacer(Modifier.height(ThewyjSpacing.Xl))
                    Text(
                        if (registerMode) stringResource(R.string.create_account) else stringResource(R.string.welcome),
                        style = MaterialTheme.typography.titleLarge,
                    )
                    Spacer(Modifier.height(ThewyjSpacing.Lg))
                    OutlinedTextField(
                        value = username,
                        onValueChange = { if (it.length <= 40) username = it },
                        modifier = Modifier.fillMaxWidth(),
                        label = { Text(stringResource(R.string.username)) },
                        singleLine = true,
                        shape = ThewyjRadius.Medium,
                    )
                    Spacer(Modifier.height(ThewyjSpacing.Md))
                    OutlinedTextField(
                        value = secret,
                        onValueChange = { if (it.codePointCount(0,it.length) <= 128 && '\n' !in it && '\r' !in it) secret = it },
                        modifier = Modifier.fillMaxWidth(),
                        label = { Text(stringResource(R.string.password)) },
                        supportingText = { Text(if (registerMode) stringResource(R.string.password_hint, AuthInputPolicy.NEW_PASSWORD_MIN_LENGTH) else stringResource(R.string.existing_password)) },
                        singleLine = true,
                        visualTransformation = if (secretVisible) VisualTransformation.None else PasswordVisualTransformation(),
                        trailingIcon = { TextButton(onClick = { secretVisible = !secretVisible }) { Text(if (secretVisible) stringResource(R.string.hide) else stringResource(R.string.show)) } },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password, autoCorrectEnabled = false),
                        shape = ThewyjRadius.Medium,
                    )
                    if (message.isNotBlank()) {
                        Spacer(Modifier.height(ThewyjSpacing.Md))
                        StatusPanel(message, "error")
                    }
                    if (registerMode) {
                        AuthInputPolicy.requirements(secret).forEach { requirement ->
                            Text("${if (requirement.satisfied) "✓" else "○"} ${stringResource(requirement.labelRes, AuthInputPolicy.NEW_PASSWORD_MIN_LENGTH)}", style = MaterialTheme.typography.bodySmall)
                        }
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Checkbox(checked = termsAccepted, onCheckedChange = { termsAccepted = it }, enabled = !busy)
                            Text(stringResource(R.string.policy_consent), style = MaterialTheme.typography.bodySmall)
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            TextButton(onClick = { uriHandler.openUri("${BuildConfig.THEWYJ_BASE_URL}/terms") }, modifier = Modifier.weight(1f)) { Text(stringResource(R.string.terms)) }
                            TextButton(onClick = { uriHandler.openUri("${BuildConfig.THEWYJ_BASE_URL}/privacy") }, modifier = Modifier.weight(1f)) { Text(stringResource(R.string.privacy)) }
                            TextButton(onClick = { uriHandler.openUri("${BuildConfig.THEWYJ_BASE_URL}/security-privacy") }, modifier = Modifier.weight(1f)) { Text(stringResource(R.string.security)) }
                        }
                    } else {
                        TextButton(onClick = { uriHandler.openUri("${BuildConfig.THEWYJ_BASE_URL}/forgot-password") }) { Text(stringResource(R.string.forgot)) }
                    }
                    Spacer(Modifier.height(ThewyjSpacing.Xl))
                    ThewyjPrimaryButton(
                        text = { Text(if (registerMode) stringResource(R.string.create_and_sign_in) else stringResource(R.string.secure_sign_in)) },
                        onClick = {
                            if (registerMode) onRegister(username, secret, termsAccepted) else onLogin(username, secret)
                            secret = ""
                        },
                        modifier = Modifier.fillMaxWidth().height(ThewyjTouch.Minimum),
                        enabled = valid && !busy && (!registerMode || termsAccepted),
                    )
                    Spacer(Modifier.height(ThewyjSpacing.Md))
                    Text(
                        stringResource(R.string.session_privacy),
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        style = MaterialTheme.typography.bodyMedium,
                    )
                }
            }
        }
    }
}

@Composable
private fun AuthenticationVerificationScreen(
    state: SessionState.VerificationRequired,
    busy: Boolean,
    onVerify: (String) -> Unit,
    onChangePassword: (String, String) -> Unit,
    onCancel: () -> Unit,
) {
    var code by remember(state.challenge.token) { mutableStateOf("") }
    var password by remember(state.challenge.token) { mutableStateOf("") }
    var confirmation by remember(state.challenge.token) { mutableStateOf("") }
    var newPasswordVisible by remember(state.challenge.token) { mutableStateOf(false) }
    val change = state.challenge.passwordChangeRequired
    BackHandler(enabled = !busy, onBack = onCancel)
    Surface(Modifier.fillMaxSize()) {
        Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).imePadding().padding(24.dp), verticalArrangement = Arrangement.Center) {
            Text(if (change) stringResource(R.string.set_password) else stringResource(R.string.complete_mfa), style = MaterialTheme.typography.headlineSmall)
            Text(if (change) stringResource(R.string.temporary_password)
                else if (state.challenge.method == "email") stringResource(R.string.email_otp)
                else stringResource(R.string.totp_or_recovery))
            Spacer(Modifier.height(16.dp))
            if (change) {
                OutlinedTextField(value = password, onValueChange = { if (it.codePointCount(0,it.length) <= 128) password = it }, label = { Text(stringResource(R.string.new_password, AuthInputPolicy.NEW_PASSWORD_MIN_LENGTH)) }, visualTransformation = if (newPasswordVisible) VisualTransformation.None else PasswordVisualTransformation(), trailingIcon = { TextButton(onClick = { newPasswordVisible = !newPasswordVisible }) { Text(if (newPasswordVisible) stringResource(R.string.hide) else stringResource(R.string.show)) } }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                AuthInputPolicy.requirements(password).forEach { requirement -> Text("${if (requirement.satisfied) "✓" else "○"} ${stringResource(requirement.labelRes, AuthInputPolicy.NEW_PASSWORD_MIN_LENGTH)}", style = MaterialTheme.typography.bodySmall) }
                OutlinedTextField(value = confirmation, onValueChange = { if (it.codePointCount(0,it.length) <= 128) confirmation = it }, label = { Text(stringResource(R.string.confirm_password)) }, visualTransformation = if (newPasswordVisible) VisualTransformation.None else PasswordVisualTransformation(), modifier = Modifier.fillMaxWidth(), singleLine = true)
            } else {
                OutlinedTextField(value = code, onValueChange = { if (it.length <= 80) code = it }, label = { Text(stringResource(R.string.verification_code)) }, modifier = Modifier.fillMaxWidth(), singleLine = true)
            }
            if (state.message.isNotBlank()) StatusPanel(state.messageRes?.let { stringResource(it) } ?: state.message, "error")
            Spacer(Modifier.height(16.dp))
            ThewyjPrimaryButton(text = { Text(if (change) stringResource(R.string.save_password) else stringResource(R.string.verify_sign_in)) }, enabled = !busy && if (change) AuthInputPolicy.isNewSecretValid(password) && password == confirmation else code.isNotBlank(), onClick = {
                if (change) { onChangePassword(password, confirmation); password = ""; confirmation = "" }
                else { onVerify(code); code = "" }
            })
            TextButton(onClick = onCancel, enabled = !busy) { Text(stringResource(R.string.cancel_sign_in)) }
        }
    }
}

@Composable
private fun AuthModeButton(label: String, selected: Boolean, onClick: () -> Unit) {
    if (selected) {
        ThewyjPrimaryButton(text = { Text(label) }, onClick = onClick)
    } else {
        OutlinedButton(onClick = onClick, shape = ThewyjRadius.Medium) { Text(label) }
    }
}

@Composable
private fun AuthenticatedShell(
    state: SessionState.Authenticated,
    destination: AppDestination,
    webRoute: String,
    webEpoch: Int,
    navigationEpoch: Int,
    updateState: StateFlow<UpdateUiState>,
    featureState: FeatureUiState,
    onSelectChannel: (ReleaseChannel) -> Unit,
    onDestination: (AppDestination) -> Unit,
    onOpenRoute: (String) -> Unit,
    onWebRouteChanged: (String) -> Unit,
    onRefresh: () -> Unit,
    onLogout: () -> Unit,
    onCheckUpdate: () -> Unit,
    onStartUpdate: () -> Unit,
    onDisplayLanguage: (String) -> Unit = {},
    onWebThemeChanged: (Boolean) -> Unit = {},
    onInstallUpdate: () -> Unit,
    onWebError: (String) -> Unit,
    paymentVerificationRecognitionId: String? = null,
    onClosePaymentVerification: () -> Unit = {},
    pendingShares: List<PendingSharePayload> = emptyList(),
    clipboardSyncPulse: Int = 0,
    openClipboardRequest: Int = 0,
    onDismissPendingShare: (String) -> Unit = {},
) {
    val activity = LocalActivity.current
    var backNavigationRequest by remember { mutableIntStateOf(0) }
    var overlays by remember { mutableStateOf(ShellOverlayState()) }
    val context = androidx.compose.ui.platform.LocalContext.current
    val resources = androidx.compose.ui.platform.LocalResources.current
    val scope = androidx.compose.runtime.rememberCoroutineScope()
    val paymentResources = androidx.compose.runtime.rememberUpdatedState(resources)
    val paymentState = remember(state.account.id) {
        PaymentVerificationState(
            context, state.account.id,
            center = uk.thewyj.app.task21.payment.PaymentVerificationCenter(context.applicationContext, resources = { paymentResources.value }),
            resources = { paymentResources.value },
        )
    }
    LaunchedEffect(paymentVerificationRecognitionId) {
        if (paymentVerificationRecognitionId != null) overlays = overlays.copy(paymentVerification = true)
    }
    LaunchedEffect(pendingShares, openClipboardRequest) {
        if (pendingShares.isNotEmpty() || openClipboardRequest > 0) {
            overlays = overlays.copy(clipboard = true)
        }
    }
    BackHandler {
        if (overlays.anyVisible) overlays = ShellOverlayState()
        else if (destination.route == null) onDestination(AppDestination.HOME)
        else backNavigationRequest += 1
    }
    Scaffold(
        modifier = Modifier.imePadding(),
        containerColor = MaterialTheme.colorScheme.background,
        bottomBar = {
            ThewyjBottomNavigation(destination) { item ->
                val selection = bottomNavigationSelection(item, overlays)
                overlays = selection.overlays
                onDestination(selection.destination)
            }
        },
    ) { padding ->
        Box(Modifier.fillMaxSize().padding(padding).consumeWindowInsets(padding)) {
            ThewyjWebView(
                route = webRoute,
                active = webContentActive(destination.route == null, overlays.anyVisible),
                navigationEpoch = navigationEpoch,
                sessionEpoch = webEpoch,
                backNavigationRequest = backNavigationRequest,
                onRefreshSession = onRefresh,
                onLogout = onLogout,
                onRouteChanged = onWebRouteChanged,
                onCanGoBackChanged = {},
                onMainFrameError = onWebError,
                onDisplayLanguage = onDisplayLanguage,
                onThemeChanged = onWebThemeChanged,
                onOpenClipboard = { overlays = overlays.copy(clipboard = true) },
                onVerifyPayment = { eventId ->
                    scope.launch {
                        val ticket = withContext(Dispatchers.IO) {
                            PaymentVerificationCenter(context).startVerificationForEvent(eventId)
                        }
                        if (ticket == null) {
                            onWebError(resources.getString(R.string.verify_on_source))
                        } else {
                            overlays = overlays.copy(paymentVerification = true)
                            if (!SourceAppLauncher.launch(context, ticket)) {
                                onWebError(resources.getString(R.string.open_source))
                            }
                        }
                    }
                },
                onUnhandledBack = {
                    if (destination != AppDestination.HOME) onDestination(AppDestination.HOME)
                    else activity?.moveTaskToBack(true)
                },
            )
            if (destination == AppDestination.MY) {
                MyScreen(
                    account = state.account,
                    mode = state.mode,
                    message = state.messageRes?.let { stringResource(it) } ?: state.message,
                    updateStateFlow = updateState,
                    featureState = featureState,
                    onSelectChannel = onSelectChannel,
                    onOpenRoute = onOpenRoute,
                    onOpenNotifications = { onDestination(AppDestination.NOTIFICATIONS) },
                    onOpenClipboard = { overlays = overlays.copy(clipboard = true) },
                    onOpenTransfer = { overlays = overlays.copy(transfer = true) },
                    onOpenPermissions = { overlays = overlays.copy(permissions = true) },
                    onRefresh = onRefresh,
                    onCheckUpdate = onCheckUpdate,
                    onStartUpdate = onStartUpdate,
                    onInstallUpdate = onInstallUpdate,
                    onLogout = onLogout,
                )
            } else if (destination == AppDestination.NOTIFICATIONS) {
                NotificationHubScreen(
                    account = state.account,
                    onOpenPermissions = { overlays = overlays.copy(permissions = true) },
                    onOpenFinance = { onOpenRoute("/finance") },
                    onOpenPaymentVerification = { overlays = overlays.copy(paymentVerification = true) },
                    modifier = Modifier.fillMaxSize(),
                )
            } else if (state.mode != ConnectionMode.ONLINE) {
                StatusPanel(
                    text = state.messageRes?.let { stringResource(it) } ?: state.message.ifBlank { stringResource(R.string.offline_local) },
                    kind = "warning",
                    modifier = Modifier.fillMaxWidth().padding(ThewyjSpacing.Md),
                )
            }
            if (overlays.archive) {
                NotificationArchiveScreen(
                    account = state.account,
                    onBack = { overlays = overlays.copy(archive = false) },
                )
            }
            if (overlays.transfer) {
                TransferScreen(
                    account = state.account,
                    onBack = { overlays = overlays.copy(transfer = false) },
                )
            }
            if (overlays.clipboard) {
                CloudClipboardScreen(
                    account = state.account,
                    pendingShares = pendingShares,
                    syncPulse = clipboardSyncPulse,
                    onDismissShare = onDismissPendingShare,
                    onNotify = onWebError,
                    onBack = { overlays = overlays.copy(clipboard = false) },
                )
            }
            if (overlays.permissions) {
                PermissionCenterScreen(onBack = { overlays = overlays.copy(permissions = false) })
            }
            if (overlays.paymentVerification) {
                PaymentVerificationScreen(
                    state = paymentState,
                    onBack = {
                        overlays = overlays.copy(paymentVerification = false)
                        onClosePaymentVerification()
                    },
                    onOpenFinance = {
                        overlays = overlays.copy(paymentVerification = false)
                        onClosePaymentVerification()
                        onOpenRoute("/finance")
                    },
                    onOpenApp = { item ->
                        val ticket = withContext(Dispatchers.IO) {
                            PaymentVerificationCenter(context).verificationTarget(item.recognitionId)
                        }
                        ticket != null && SourceAppLauncher.launch(context, ticket)
                    },
                )
            }
        }
    }
}

/** Press preview is confined to the footer. It never routes before a completed click. */
@Composable
private fun ThewyjBottomNavigation(destination: AppDestination, onSelect: (AppDestination) -> Unit) {
    val view = LocalView.current
    val haptic = remember(view) { ThewyjHapticPolicy() }
    var preview by remember { mutableStateOf<AppDestination?>(null) }
    LaunchedEffect(destination) { if (preview == destination) preview = null }
    NavigationBar(containerColor = MaterialTheme.colorScheme.surface) {
        AppDestination.entries.forEach { item ->
            val source = remember(item) { MutableInteractionSource() }
            LaunchedEffect(source) {
                source.interactions.collectLatest { interaction ->
                    when (interaction) {
                        is PressInteraction.Press -> preview = item
                        is PressInteraction.Cancel -> if (preview == item) preview = null
                        is PressInteraction.Release -> { kotlinx.coroutines.delay(80); if (preview == item) preview = null }
                    }
                }
            }
            NavigationBarItem(
                selected = (preview ?: destination) == item,
                onClick = {
                    if (destination != item) haptic.perform(view, ThewyjHapticEvent.Destination)
                    onSelect(item)
                },
                modifier = Modifier.thewyjPressedFeedback(source, surfaceOnly = true),
                interactionSource = source,
                icon = { Icon(destinationIcon(item), contentDescription = null) },
                label = { Text(stringResource(item.label), maxLines = 2) },
            )
        }
    }
}

@Composable
private fun MyScreen(
    account: AccountSnapshot,
    mode: ConnectionMode,
    message: String,
    updateStateFlow: StateFlow<UpdateUiState>,
    featureState: FeatureUiState,
    onSelectChannel: (ReleaseChannel) -> Unit,
    onOpenRoute: (String) -> Unit,
    onOpenNotifications: () -> Unit,
    onOpenClipboard: () -> Unit,
    onOpenTransfer: () -> Unit,
    onOpenPermissions: () -> Unit,
    onRefresh: () -> Unit,
    onCheckUpdate: () -> Unit,
    onStartUpdate: () -> Unit,
    onInstallUpdate: () -> Unit,
    onLogout: () -> Unit,
) {
    val updateState by updateStateFlow.collectAsStateWithLifecycle()
    Surface(color = MaterialTheme.colorScheme.background, modifier = Modifier.fillMaxSize()) {
        Column(
            modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(ThewyjSpacing.Lg),
            verticalArrangement = Arrangement.spacedBy(ThewyjSpacing.Lg),
        ) {
            Column {
                Text(stringResource(R.string.profile), style = MaterialTheme.typography.headlineMedium)
                Text(stringResource(R.string.account_services), color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            ThewyjCard(Modifier.fillMaxWidth()) {
                Column(Modifier.padding(ThewyjSpacing.Lg)) {
                    Text(account.username, style = MaterialTheme.typography.titleLarge)
                    Text(
                        account.membershipLabel.ifBlank { stringResource(R.string.standard_user) },
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    Spacer(Modifier.height(ThewyjSpacing.Md))
                    StatusPanel(
                        text = when (mode) {
                            ConnectionMode.ONLINE -> stringResource(R.string.account_connected)
                            ConnectionMode.OFFLINE -> message.ifBlank { stringResource(R.string.session_offline) }
                            ConnectionMode.RECOVERING -> stringResource(R.string.reconnecting)
                        },
                        kind = if (mode == ConnectionMode.ONLINE) "success" else "warning",
                    )
                }
            }
            ThewyjCard(Modifier.fillMaxWidth()) {
                Column(Modifier.padding(ThewyjSpacing.Lg)) {
                    SettingsAction(stringResource(R.string.account_settings), stringResource(R.string.manage_account)) { onOpenRoute("/account") }
                    HorizontalDivider()
                    SettingsAction(stringResource(R.string.membership), stringResource(R.string.plan_details)) { onOpenRoute("/recharge") }
                    if (account.isAdmin) {
                        HorizontalDivider()
                        SettingsAction(stringResource(R.string.admin), stringResource(R.string.admin_tools)) { onOpenRoute("/admin") }
                    }
                }
            }
            // Mobile information hierarchy (Task 24.1 §6): the account card above
            // stays visible; device capability status is one line, and the rare
            // actions live in a collapsed section instead of a second full page
            // of cards.
            MyAndroidCapabilitySection(
                onOpenNotifications = onOpenNotifications,
                onOpenClipboard = onOpenClipboard,
                onOpenTransfer = onOpenTransfer,
                onOpenPermissions = onOpenPermissions,
            )
            if (featureState.available) {
                ThewyjCard(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(ThewyjSpacing.Lg), verticalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
                        Text(stringResource(R.string.channel), style = MaterialTheme.typography.titleMedium)
                        Text(stringResource(R.string.channel_hint))
                        ReleaseChannel.entries.forEach { channel ->
                            OutlinedButton(
                                onClick = { onSelectChannel(channel) },
                                enabled = !featureState.loading && featureState.snapshot != null,
                                shape = ThewyjRadius.Medium,
                                contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 12.dp, vertical = 8.dp),
                                modifier = Modifier.fillMaxWidth().heightIn(min = ThewyjTouch.Minimum),
                            ) {
                                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
                                    Text(channel.label, modifier = Modifier.weight(1f), softWrap = true)
                                    if (featureState.snapshot?.channel == channel) Text(stringResource(R.string.selected), style = MaterialTheme.typography.labelLarge)
                                }
                            }
                        }
                        if (featureState.enabled("aeris_experimental_badge")) Text(stringResource(R.string.preview))
                        if (featureState.message.isNotBlank()) Text(featureState.messageRes?.let { stringResource(it) } ?: featureState.message)
                    }
                }
            }
            MyAdvancedSection(
                updateState = updateState,
                onCheckUpdate = onCheckUpdate,
                onStartUpdate = onStartUpdate,
                onInstallUpdate = onInstallUpdate,
                onRefresh = onRefresh,
                onLogout = onLogout,
            )
            Spacer(Modifier.height(ThewyjSpacing.Xl))
        }
    }
}

/**
 * Real in-app update flow: check, download with progress, SHA-256 verification,
 * then the official Android package installer (or the "install unknown apps"
 * settings screen when that permission is missing).
 */
@Composable
private fun AppUpdateCard(
    updateState: UpdateUiState,
    onCheckUpdate: () -> Unit,
    onStartUpdate: () -> Unit,
    onInstallUpdate: () -> Unit,
) {
    val busy = updateState is UpdateUiState.Checking ||
        updateState is UpdateUiState.Downloading ||
        updateState is UpdateUiState.Verifying
    ThewyjCard(Modifier.fillMaxWidth()) {
        Column(Modifier.padding(ThewyjSpacing.Xl), verticalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
            Text(stringResource(R.string.update_title), style = MaterialTheme.typography.titleMedium)
            Text(
                stringResource(R.string.current_version, BuildConfig.VERSION_NAME, BuildConfig.VERSION_CODE),
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            val detail = when (updateState) {
                is UpdateUiState.UpToDate -> stringResource(R.string.up_to_date)
                is UpdateUiState.Available ->
                    stringResource(R.string.new_version, updateState.versionName, updateState.versionCode) +
                        if (updateState.notes.isNotBlank()) stringResource(R.string.release_notes, updateState.notes) else ""
                is UpdateUiState.NeedsInstallPermission ->
                    stringResource(R.string.allow_install)
                is UpdateUiState.ReadyToInstall -> stringResource(R.string.verified_installer)
                is UpdateUiState.Failed -> updateState.messageRes?.let { stringResource(it) } ?: updateState.message
                else -> stringResource(R.string.update_info)
            }
            Text(detail, color = MaterialTheme.colorScheme.onSurfaceVariant)
            when (updateState) {
                is UpdateUiState.Downloading -> LinearProgressIndicator(
                    progress = { updateState.percent / 100f },
                    modifier = Modifier.fillMaxWidth(),
                )
                is UpdateUiState.Verifying -> LinearProgressIndicator(modifier = Modifier.fillMaxWidth())
                else -> Unit
            }
            Row(horizontalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
                OutlinedButton(onClick = onCheckUpdate, shape = ThewyjRadius.Medium, enabled = !busy) {
                    Text(stringResource(R.string.check_update))
                }
                when (updateState) {
                    is UpdateUiState.Available -> ThewyjPrimaryButton(
                        text = { Text(stringResource(R.string.download_install)) },
                        onClick = onStartUpdate,
                    )
                    is UpdateUiState.ReadyToInstall -> ThewyjPrimaryButton(
                        text = { Text(stringResource(R.string.installer)) },
                        onClick = onInstallUpdate,
                    )
                    is UpdateUiState.NeedsInstallPermission -> ThewyjPrimaryButton(
                        text = { Text(stringResource(R.string.permission_install)) },
                        onClick = onInstallUpdate,
                    )
                    else -> Unit
                }
            }
        }
    }
}

@Composable
private fun StatusPanel(text: String, kind: String, modifier: Modifier = Modifier) {
    Surface(
        modifier = modifier,
        color = statusContainerColor(MaterialTheme.colorScheme, kind),
        contentColor = statusContentColor(MaterialTheme.colorScheme, kind),
        shape = ThewyjRadius.Medium,
    ) {
        Text(text, modifier = Modifier.padding(horizontal = ThewyjSpacing.Md, vertical = ThewyjSpacing.Sm))
    }
}

private fun destinationIcon(destination: AppDestination): ImageVector = when (destination) {
    AppDestination.HOME -> Icons.Default.Home
    AppDestination.LEARNING -> Icons.Default.Edit
    AppDestination.TOOLS -> Icons.Default.Build
    AppDestination.FINANCE -> Icons.AutoMirrored.Filled.List
    AppDestination.NOTIFICATIONS -> Icons.Default.Email
    AppDestination.MY -> Icons.Default.Person
}
/**
 * Light mobile section: a header row with a chevron and a one-line status,
 * then the content. Hierarchy comes from spacing and a divider, so the phone
 * layout is not a stack of nested cards (Task 24.1 §6.3).
 */
@Composable
private fun MyCollapsibleSection(
    title: String,
    status: String,
    initiallyExpanded: Boolean,
    content: @Composable () -> Unit,
) {
    var expanded by rememberSaveable { mutableStateOf(initiallyExpanded) }
    Column(Modifier.fillMaxWidth()) {
        Row(
            Modifier
                .fillMaxWidth()
                .clickable { expanded = !expanded }
                .padding(vertical = ThewyjSpacing.Md),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column(Modifier.weight(1f)) {
                Text(title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                if (status.isNotBlank()) {
                    Text(
                        status,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
            Text(
                if (expanded) stringResource(R.string.collapse) else stringResource(R.string.expand),
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.primary,
            )
        }
        HorizontalDivider()
        if (expanded) {
            Spacer(Modifier.height(ThewyjSpacing.Sm))
            content()
        }
    }
}

/** Real device/permission status, so「我的」never claims a capability it lacks. */
@Composable
private fun MyAndroidCapabilitySection(
    onOpenNotifications: () -> Unit,
    onOpenClipboard: () -> Unit,
    onOpenTransfer: () -> Unit,
    onOpenPermissions: () -> Unit,
) {
    val context = androidx.compose.ui.platform.LocalContext.current
    val resources = androidx.compose.ui.platform.LocalResources.current
    var notificationAccess by remember { mutableStateOf(PermissionCenter.notificationListenerGranted(context)) }
    var accessibilityGranted by remember { mutableStateOf(PermissionCenter.accessibilityGranted(context)) }
    val accessibilityConnected by PaymentAccessibilityStatus.connection.collectAsStateWithLifecycle()
    val accessibilityPhase by PaymentAccessibilityStatus.phase.collectAsStateWithLifecycle()
    LifecycleResumeEffect(Unit) {
        notificationAccess = PermissionCenter.notificationListenerGranted(context)
        accessibilityGranted = PermissionCenter.accessibilityGranted(context)
        onPauseOrDispose { }
    }
    val status = buildString {
        append(if (notificationAccess) resources.getString(R.string.access_on) else resources.getString(R.string.access_off))
        append(" · ")
        val phase = if (accessibilityGranted) {
            if (accessibilityConnected) accessibilityPhase else PaymentAccessibilityStatus.currentPhase(true)
        } else PaymentAccessibilityStatus.RecognitionPhase.UNGRANTED
        append(resources.getString(R.string.accessibility_state, resources.getString(PermissionDecisions.accessibilityRecognitionStatus(accessibilityGranted, phase))))
    }
    MyCollapsibleSection(title = stringResource(R.string.native_features), status = status, initiallyExpanded = true) {
        ThewyjCard(Modifier.fillMaxWidth()) {
            Column(Modifier.padding(ThewyjSpacing.Lg)) {
                SettingsAction(stringResource(R.string.archive), stringResource(R.string.archive_details)) { onOpenNotifications() }
                HorizontalDivider()
                SettingsAction(stringResource(R.string.clipboard), stringResource(R.string.clipboard_details)) { onOpenClipboard() }
                HorizontalDivider()
                SettingsAction(stringResource(R.string.transfer), stringResource(R.string.transfer_details)) { onOpenTransfer() }
                HorizontalDivider()
                SettingsAction(stringResource(R.string.permissions), stringResource(R.string.permissions_details)) { onOpenPermissions() }
            }
        }
    }
}

@Composable
private fun MyAdvancedSection(
    updateState: UpdateUiState,
    onCheckUpdate: () -> Unit,
    onStartUpdate: () -> Unit,
    onInstallUpdate: () -> Unit,
    onRefresh: () -> Unit,
    onLogout: () -> Unit,
) {
    MyCollapsibleSection(
        title = stringResource(R.string.advanced),
        status = stringResource(R.string.session_settings),
        initiallyExpanded = false,
    ) {
        AppUpdateCard(
            updateState = updateState,
            onCheckUpdate = onCheckUpdate,
            onStartUpdate = onStartUpdate,
            onInstallUpdate = onInstallUpdate,
        )
        Spacer(Modifier.height(ThewyjSpacing.Md))
        Row(horizontalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
            OutlinedButton(onClick = onRefresh, shape = ThewyjRadius.Medium) { Text(stringResource(R.string.sync_session)) }
            OutlinedButton(
                onClick = onLogout,
                shape = ThewyjRadius.Medium,
                colors = ButtonDefaults.outlinedButtonColors(contentColor = MaterialTheme.colorScheme.error),
            ) { Text(stringResource(R.string.sign_out)) }
        }
    }
}

@Composable
private fun SettingsAction(title: String, subtitle: String, onClick: () -> Unit) {
    TextButton(
        onClick = onClick,
        modifier = Modifier.fillMaxWidth().heightIn(min = 56.dp),
        contentPadding = PaddingValues(vertical = ThewyjSpacing.Md),
    ) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f), horizontalAlignment = Alignment.Start) {
                Text(title, color = MaterialTheme.colorScheme.onSurface, fontWeight = FontWeight.SemiBold)
                Text(subtitle, color = MaterialTheme.colorScheme.onSurfaceVariant, style = MaterialTheme.typography.bodySmall,
                    maxLines = 2, overflow = TextOverflow.Ellipsis)
            }
            Text("›", color = MaterialTheme.colorScheme.onSurfaceVariant, style = MaterialTheme.typography.titleLarge,
                modifier = Modifier.padding(start = ThewyjSpacing.Md))
        }
    }
}
