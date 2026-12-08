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
                    Text(current.message)
                    ThewyjPrimaryButton(text = { Text("重试恢复会话") }, onClick = viewModel::retryRestore)
                }
            }
            is SessionState.SignedOut -> AuthScreen(
                message = current.message,
                busy = authBusy,
                onLogin = viewModel::login,
                onRegister = viewModel::register,
            )
            is SessionState.VerificationRequired -> AuthenticationVerificationScreen(
                state = current, busy = authBusy, onVerify = viewModel::verifyAuthentication,
                onChangePassword = viewModel::completeTemporaryPassword, onCancel = viewModel::cancelAuthentication,
            )
            is SessionState.Authenticated -> AuthenticatedShell(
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
                onRefresh = viewModel::refreshSession,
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
        SnackbarHost(hostState = snackbar, modifier = Modifier.align(Alignment.BottomCenter))
    }
}

/** A recipient needs only the public share route, even while session recovery runs. */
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
            Text("正在安全恢复会话", color = MaterialTheme.colorScheme.onSurfaceVariant)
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
                Text("测试环境：${Uri.parse(BuildConfig.THEWYJ_BASE_URL).host}", style = MaterialTheme.typography.bodySmall)
            }
            Text(
                "学习、工具、财务与分享，一个账户自然衔接。",
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                style = MaterialTheme.typography.bodyLarge,
            )
            Spacer(Modifier.height(ThewyjSpacing.Xl))
            ThewyjCard(Modifier.fillMaxWidth()) {
                Column(Modifier.padding(ThewyjSpacing.Xl)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(ThewyjSpacing.Sm)) {
                        AuthModeButton("登录", !registerMode) { registerMode = false }
                        AuthModeButton("注册", registerMode) { registerMode = true }
                    }
                    Spacer(Modifier.height(ThewyjSpacing.Xl))
                    Text(
                        if (registerMode) "创建 Aeris 账户" else "欢迎回来",
                        style = MaterialTheme.typography.titleLarge,
                    )
                    Spacer(Modifier.height(ThewyjSpacing.Lg))
                    OutlinedTextField(
                        value = username,
                        onValueChange = { if (it.length <= 40) username = it },
                        modifier = Modifier.fillMaxWidth(),
                        label = { Text("用户名") },
                        singleLine = true,
                        shape = ThewyjRadius.Medium,
                    )
                    Spacer(Modifier.height(ThewyjSpacing.Md))
                    OutlinedTextField(
                        value = secret,
                        onValueChange = { if (it.codePointCount(0,it.length) <= 128 && '\n' !in it && '\r' !in it) secret = it },
                        modifier = Modifier.fillMaxWidth(),
                        label = { Text("登录密钥") },
                        supportingText = { Text(if (registerMode) "新密码至少 9 位，包含大小写字母、数字和特殊符号" else "输入现有密钥，仅用于本次验证；旧密码继续有效") },
                        singleLine = true,
                        visualTransformation = if (secretVisible) VisualTransformation.None else PasswordVisualTransformation(),
                        trailingIcon = { TextButton(onClick = { secretVisible = !secretVisible }) { Text(if (secretVisible) "隐藏" else "显示") } },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password, autoCorrectEnabled = false),
                        shape = ThewyjRadius.Medium,
                    )
                    if (message.isNotBlank()) {
                        Spacer(Modifier.height(ThewyjSpacing.Md))
                        StatusPanel(message, "error")
                    }
                    if (registerMode) {
                        AuthInputPolicy.requirements(secret).forEach { requirement ->
                            Text("${if (requirement.satisfied) "✓" else "○"} ${requirement.label}", style = MaterialTheme.typography.bodySmall)
                        }
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Checkbox(checked = termsAccepted, onCheckedChange = { termsAccepted = it }, enabled = !busy)
                            Text("我已阅读并同意《Aeris 使用条款》，并已获提供《Aeris 隐私政策》和《Aeris 安全与隐私说明》。", style = MaterialTheme.typography.bodySmall)
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            TextButton(onClick = { uriHandler.openUri("${BuildConfig.THEWYJ_BASE_URL}/terms") }, modifier = Modifier.weight(1f)) { Text("使用条款") }
                            TextButton(onClick = { uriHandler.openUri("${BuildConfig.THEWYJ_BASE_URL}/privacy") }, modifier = Modifier.weight(1f)) { Text("隐私政策") }
                            TextButton(onClick = { uriHandler.openUri("${BuildConfig.THEWYJ_BASE_URL}/security-privacy") }, modifier = Modifier.weight(1f)) { Text("安全与隐私") }
                        }
                    } else {
                        TextButton(onClick = { uriHandler.openUri("${BuildConfig.THEWYJ_BASE_URL}/forgot-password") }) { Text("忘记密码或无法使用验证器？") }
                    }
                    Spacer(Modifier.height(ThewyjSpacing.Xl))
                    ThewyjPrimaryButton(
                        text = { Text(if (registerMode) "注册并登录" else "安全登录") },
                        onClick = {
                            if (registerMode) onRegister(username, secret, termsAccepted) else onLogin(username, secret)
                            secret = ""
                        },
                        modifier = Modifier.fillMaxWidth().height(ThewyjTouch.Minimum),
                        enabled = valid && !busy && (!registerMode || termsAccepted),
                    )
                    Spacer(Modifier.height(ThewyjSpacing.Md))
                    Text(
                        "长期会话由 Android Keystore 保护。网络变化或短暂离线不会清除登录。",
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
            Text(if (change) "设置新的登录密码" else "完成登录双重验证", style = MaterialTheme.typography.headlineSmall)
            Text(if (change) "临时密码不提供业务访问权限。设置新密码后请重新登录。"
                else if (state.challenge.method == "email") "请输入绑定邮箱收到的六位验证码。"
                else "请输入当前 TOTP 验证码，或一个未使用的一次性恢复码。")
            Spacer(Modifier.height(16.dp))
            if (change) {
                OutlinedTextField(value = password, onValueChange = { if (it.codePointCount(0,it.length) <= 128) password = it }, label = { Text("新密码（至少 9 位混合密码）") }, visualTransformation = if (newPasswordVisible) VisualTransformation.None else PasswordVisualTransformation(), trailingIcon = { TextButton(onClick = { newPasswordVisible = !newPasswordVisible }) { Text(if (newPasswordVisible) "隐藏" else "显示") } }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                AuthInputPolicy.requirements(password).forEach { requirement -> Text("${if (requirement.satisfied) "✓" else "○"} ${requirement.label}", style = MaterialTheme.typography.bodySmall) }
                OutlinedTextField(value = confirmation, onValueChange = { if (it.codePointCount(0,it.length) <= 128) confirmation = it }, label = { Text("再次输入新密码") }, visualTransformation = if (newPasswordVisible) VisualTransformation.None else PasswordVisualTransformation(), modifier = Modifier.fillMaxWidth(), singleLine = true)
            } else {
                OutlinedTextField(value = code, onValueChange = { if (it.length <= 80) code = it }, label = { Text("验证码或恢复码") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
            }
            if (state.message.isNotBlank()) StatusPanel(state.message, "error")
            Spacer(Modifier.height(16.dp))
            ThewyjPrimaryButton(text = { Text(if (change) "设置密码" else "验证并登录") }, enabled = !busy && if (change) AuthInputPolicy.isNewSecretValid(password) && password == confirmation else code.isNotBlank(), onClick = {
                if (change) { onChangePassword(password, confirmation); password = ""; confirmation = "" }
                else { onVerify(code); code = "" }
            })
            TextButton(onClick = onCancel, enabled = !busy) { Text("取消并重新登录") }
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
    val scope = androidx.compose.runtime.rememberCoroutineScope()
    val paymentState = remember(state.account.id) {
        PaymentVerificationState(context, state.account.id)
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
                onThemeChanged = onWebThemeChanged,
                onOpenClipboard = { overlays = overlays.copy(clipboard = true) },
                onVerifyPayment = { eventId ->
                    scope.launch {
                        val ticket = withContext(Dispatchers.IO) {
                            PaymentVerificationCenter(context).startVerificationForEvent(eventId)
                        }
                        if (ticket == null) {
                            onWebError("这笔交易无法在本机核实；请在收到通知的设备上操作，或刷新待处理状态")
                        } else {
                            overlays = overlays.copy(paymentVerification = true)
                            if (!SourceAppLauncher.launch(context, ticket)) {
                                onWebError("无法自动打开确切的来源应用或分身，请在 90 秒内手动打开同一笔交易的付款或收款页面")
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
                    message = state.message,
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
                    text = state.message.ifBlank { "当前离线，本地功能仍可使用" },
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
                label = { Text(item.label) },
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
                Text("我的", style = MaterialTheme.typography.headlineMedium)
                Text("同一个账户，连接 thewyj.uk 的全部服务", color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            ThewyjCard(Modifier.fillMaxWidth()) {
                Column(Modifier.padding(ThewyjSpacing.Lg)) {
                    Text(account.username, style = MaterialTheme.typography.titleLarge)
                    Text(
                        account.membershipLabel.ifBlank { "普通用户" },
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    Spacer(Modifier.height(ThewyjSpacing.Md))
                    StatusPanel(
                        text = when (mode) {
                            ConnectionMode.ONLINE -> "账户与云端已连接"
                            ConnectionMode.OFFLINE -> message.ifBlank { "离线模式，登录状态已保留" }
                            ConnectionMode.RECOVERING -> "正在恢复连接"
                        },
                        kind = if (mode == ConnectionMode.ONLINE) "success" else "warning",
                    )
                }
            }
            ThewyjCard(Modifier.fillMaxWidth()) {
                Column(Modifier.padding(ThewyjSpacing.Lg)) {
                    SettingsAction("账户设置", "修改密钥、会话与账户资料") { onOpenRoute("/account") }
                    HorizontalDivider()
                    SettingsAction("会员与充值", "查看合并权益与服务端套餐") { onOpenRoute("/recharge") }
                    if (account.isAdmin) {
                        HorizontalDivider()
                        SettingsAction("管理后台", "角色、消息、订单与审计") { onOpenRoute("/admin") }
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
                        Text("体验通道", style = MaterialTheme.typography.titleMedium)
                        Text("Beta 和 Experimental 可接收开放的预览功能。尚未发布的 APK 不会替换正式版本。")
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
                                    if (featureState.snapshot?.channel == channel) Text("已选", style = MaterialTheme.typography.labelLarge)
                                }
                            }
                        }
                        if (featureState.enabled("aeris_experimental_badge")) Text("预览体验已开放")
                        if (featureState.message.isNotBlank()) Text(featureState.message)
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
            Text("App 更新", style = MaterialTheme.typography.titleMedium)
            Text(
                "当前 ${BuildConfig.VERSION_NAME} (${BuildConfig.VERSION_CODE})",
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            val detail = when (updateState) {
                is UpdateUiState.UpToDate -> "当前已是最新版。"
                is UpdateUiState.Available ->
                    "新版本 v${updateState.versionName} (${updateState.versionCode})" +
                        if (updateState.notes.isNotBlank()) "\n更新说明：${updateState.notes}" else ""
                is UpdateUiState.NeedsInstallPermission ->
                    "请先允许 Aeris 安装应用；返回应用后继续更新流程。"
                is UpdateUiState.ReadyToInstall -> "安装包已通过 SHA-256 校验，即将打开系统安装器。"
                is UpdateUiState.Failed -> updateState.message
                else -> "更新使用官网正式地址，下载完成后由 Android 系统安装器确认安装。"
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
                    Text("检查更新")
                }
                when (updateState) {
                    is UpdateUiState.Available -> ThewyjPrimaryButton(
                        text = { Text("下载并安装") },
                        onClick = onStartUpdate,
                    )
                    is UpdateUiState.ReadyToInstall -> ThewyjPrimaryButton(
                        text = { Text("打开系统安装器") },
                        onClick = onInstallUpdate,
                    )
                    is UpdateUiState.NeedsInstallPermission -> ThewyjPrimaryButton(
                        text = { Text("去允许安装") },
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
                if (expanded) "收起" else "展开",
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
        append(if (notificationAccess) "通知访问已开启" else "通知访问未开启")
        append(" · ")
        val phase = if (accessibilityGranted) {
            if (accessibilityConnected) accessibilityPhase else PaymentAccessibilityStatus.currentPhase(true)
        } else PaymentAccessibilityStatus.RecognitionPhase.UNGRANTED
        append("无障碍：${PermissionDecisions.accessibilityRecognitionStatus(accessibilityGranted, phase)}")
    }
    MyCollapsibleSection(title = "Android 能力", status = status, initiallyExpanded = true) {
        ThewyjCard(Modifier.fillMaxWidth()) {
            Column(Modifier.padding(ThewyjSpacing.Lg)) {
                SettingsAction("通知保存", "通知权限、本机历史与自动记账候选") { onOpenNotifications() }
                HorizontalDivider()
                SettingsAction("云剪贴板", "读取本机剪贴板、接收系统分享与多设备历史") { onOpenClipboard() }
                HorizontalDivider()
                SettingsAction("文件传输", "SAF 大文件分片上传、续传与链接分享") { onOpenTransfer() }
                HorizontalDivider()
                SettingsAction("权限中心", "通知访问、无障碍、短信与安装权限的逐项说明") { onOpenPermissions() }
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
        title = "更新与高级",
        status = "版本检查、会话同步与退出登录",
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
            OutlinedButton(onClick = onRefresh, shape = ThewyjRadius.Medium) { Text("立即同步会话") }
            OutlinedButton(
                onClick = onLogout,
                shape = ThewyjRadius.Medium,
                colors = ButtonDefaults.outlinedButtonColors(contentColor = MaterialTheme.colorScheme.error),
            ) { Text("退出登录") }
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
