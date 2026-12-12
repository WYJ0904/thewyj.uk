package uk.thewyj.app.ui

import android.content.Intent
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import uk.thewyj.app.AppGraph
import uk.thewyj.app.BuildConfig
import uk.thewyj.app.core.network.ApiCall
import uk.thewyj.app.core.network.AppConfig
import uk.thewyj.app.core.session.RefreshWorkResult
import uk.thewyj.app.core.session.SessionState
import uk.thewyj.app.core.session.ConnectionMode
import uk.thewyj.app.core.update.UpdateFlow
import uk.thewyj.app.core.update.UpdateUiState
import uk.thewyj.app.core.web.NavigationDecision
import uk.thewyj.app.core.web.WebRoutePolicy
import uk.thewyj.app.core.features.FeatureRepository
import uk.thewyj.app.core.features.ReleaseChannel
import uk.thewyj.app.task36.PendingSharePayload

enum class AppDestination(@param:androidx.annotation.StringRes val label: Int, val route: String?) {
    HOME(uk.thewyj.app.R.string.tab_home, "/select"),
    LEARNING(uk.thewyj.app.R.string.tab_learning, "/language"),
    TOOLS(uk.thewyj.app.R.string.tab_tools, "/tools"),
    FINANCE(uk.thewyj.app.R.string.tab_finance, "/finance"),
    NOTIFICATIONS(uk.thewyj.app.R.string.tab_notifications, null),
    MY(uk.thewyj.app.R.string.tab_my, null),
}

fun destinationForRoute(route: String): AppDestination = when {
    route.startsWith("/language") -> AppDestination.LEARNING
    route.startsWith("/tools") -> AppDestination.TOOLS
    route.startsWith("/finance") -> AppDestination.FINANCE
    else -> AppDestination.HOME
}

/** Only this public route may be shown by the native shell without a session. */
fun isPublicTransferRoute(route: String): Boolean {
    val uri = runCatching { java.net.URI(route) }.getOrNull() ?: return false
    return uri.scheme == null && uri.rawAuthority == null && uri.rawPath == "/transfer"
}

class AppViewModel : ViewModel() {
    private val repository = AppGraph.sessionRepository
    private val webRoutePolicy = WebRoutePolicy(BuildConfig.THEWYJ_BASE_URL)
    private val webObservation = WebNavigationObservation()
    val session: StateFlow<SessionState> = repository.state
    private val featureRepository = FeatureRepository(repository::featureSnapshot, repository::setReleaseChannel)
    val features = featureRepository.state
    private var featuresActive = false
    private var featureJob: Job? = null

    private val mutableDestination = MutableStateFlow(AppDestination.HOME)
    val destination = mutableDestination.asStateFlow()

    private val mutableWebRoute = MutableStateFlow(AppDestination.HOME.route!!)
    val webRoute = mutableWebRoute.asStateFlow()

    val webEpoch = repository.webSessionEpoch
    private val mutableNavigationEpoch = MutableStateFlow(0)
    val navigationEpoch = mutableNavigationEpoch.asStateFlow()

    private val mutableNotice = MutableStateFlow("")
    val notice = mutableNotice.asStateFlow()

    /**
     * Set when the user taps the payment notification or its「核实交易金额」
     * action. The shell opens the native pending-verification surface so the
     * promise made by the notification always has a destination.
     */
    private val mutablePaymentVerification = MutableStateFlow<String?>(null)
    val paymentVerification = mutablePaymentVerification.asStateFlow()

    fun openPaymentVerification(recognitionId: String) {
        mutablePaymentVerification.value = recognitionId
    }

    fun closePaymentVerification() {
        mutablePaymentVerification.value = null
    }

    private val mutablePendingShares = MutableStateFlow<List<PendingSharePayload>>(emptyList())
    val pendingShares = mutablePendingShares.asStateFlow()

    private val mutableClipboardSyncPulse = MutableStateFlow(0)
    val clipboardSyncPulse = mutableClipboardSyncPulse.asStateFlow()

    private val mutableOpenClipboardRequest = MutableStateFlow(0)
    val openClipboardRequest = mutableOpenClipboardRequest.asStateFlow()

    fun enqueuePendingShares(items: List<PendingSharePayload>) {
        if (items.isEmpty()) return
        mutablePendingShares.value = (items + mutablePendingShares.value).take(8)
        mutableOpenClipboardRequest.value += 1
    }

    fun dismissPendingShare(id: String) {
        mutablePendingShares.value = mutablePendingShares.value.filterNot { it.id == id }
    }

    fun triggerClipboardSync() {
        mutableClipboardSyncPulse.value += 1
    }

    fun openNativeClipboard() {
        mutableOpenClipboardRequest.value += 1
    }

    /** Resolved web theme; null until the page reports it. */
    private val mutableNativeDark = MutableStateFlow<Boolean?>(null)
    val nativeDark = mutableNativeDark.asStateFlow()

    fun onWebThemeChanged(dark: Boolean) {
        mutableNativeDark.value = dark
    }

    private val updateInstaller = AppGraph.updateInstaller
    private val mutableUpdateState = MutableStateFlow<UpdateUiState>(UpdateUiState.Idle)
    val updateState = mutableUpdateState.asStateFlow()
    private var latestConfig: AppConfig? = null

    private val mutableAuthBusy = MutableStateFlow(false)
    val authBusy = mutableAuthBusy.asStateFlow()
    private var refreshJob: Job? = null
    private var networkRecoveryJob: Job? = null
    private var updateJob: Job? = null

    init {
        viewModelScope.launch { repository.restore() }
        viewModelScope.launch {
            var previousAccountId = ""
            session.collectLatest { current ->
                val currentAccountId = (current as? SessionState.Authenticated)?.account?.id.orEmpty()
                if (previousAccountId.isNotBlank() && currentAccountId != previousAccountId) {
                    runCatching { AppGraph.clipboardLocalStore.clearAccountData(previousAccountId) }
                }
                previousAccountId = currentAccountId
                featureRepository.bind(currentAccountId)
                if (featuresActive) resumeFeatures()
            }
        }
    }

    fun resumeFeatures() {
        featuresActive = true
        featureJob?.cancel()
        featureJob = viewModelScope.launch {
            val current = session.value as? SessionState.Authenticated
            featureRepository.bind(current?.account?.id.orEmpty())
            if (current?.mode != ConnectionMode.ONLINE) { featureRepository.invalidate(); return@launch }
            do {
                featureRepository.refresh()
                if (!features.value.available) break
                val expiry = features.value.snapshot?.expiresAtMs ?: (System.currentTimeMillis() + 30_000)
                delay((expiry - System.currentTimeMillis()).coerceIn(1, 30_000))
            } while (featuresActive)
        }
    }

    fun pauseFeatures() {
        featuresActive = false; featureJob?.cancel(); featureRepository.invalidate()
    }

    fun selectReleaseChannel(channel: ReleaseChannel) {
        featureJob?.cancel()
        featureJob = viewModelScope.launch {
            featureRepository.select(channel)
            if (featuresActive) resumeFeatures()
        }
    }

    fun login(username: String, secret: String) {
        if (mutableAuthBusy.value) return
        viewModelScope.launch {
            mutableAuthBusy.value = true
            try { repository.login(username, secret) } finally { mutableAuthBusy.value = false }
        }
    }

    fun register(username: String, secret: String, termsAccepted: Boolean) {
        if (mutableAuthBusy.value) return
        viewModelScope.launch {
            mutableAuthBusy.value = true
            try { repository.register(username, secret, termsAccepted) } finally { mutableAuthBusy.value = false }
        }
    }

    fun verifyAuthentication(code: String) {
        if (mutableAuthBusy.value) return
        viewModelScope.launch { mutableAuthBusy.value = true
            try { repository.verifyAuthentication(code) } finally { mutableAuthBusy.value = false }
        }
    }

    fun completeTemporaryPassword(secret: String, confirmation: String) {
        if (mutableAuthBusy.value) return
        viewModelScope.launch { mutableAuthBusy.value = true
            try { repository.completeTemporaryPassword(secret, confirmation) } finally { mutableAuthBusy.value = false }
        }
    }

    fun cancelAuthentication() = repository.cancelAuthentication()

    fun logout() {
        viewModelScope.launch { repository.logout() }
    }

    fun refreshSession(restoredMessage: String) {
        if (refreshJob?.isActive == true) return
        refreshJob = viewModelScope.launch {
            if (repository.refresh(forceWebReload = true) == RefreshWorkResult.SUCCESS) {
                mutableNotice.value = restoredMessage
            }
        }
    }

    fun onNetworkAvailable() {
        triggerClipboardSync()
        val current = repository.state.value
        if (current !is SessionState.Authenticated) return
        if (current.mode == ConnectionMode.ONLINE) return
        if (networkRecoveryJob?.isActive == true) return
        networkRecoveryJob = viewModelScope.launch {
            repository.restore()
        }
    }

    fun select(destination: AppDestination) {
        mutableDestination.value = destination
        destination.route?.let(::requestRoute)
        viewModelScope.launch { repository.syncAccountIfStale() }
    }

    fun openRoute(route: String) {
        val normalized = if (route.startsWith('/')) route else "/$route"
        val safeRoute = webRoutePolicy.spaRoute(webRoutePolicy.urlFor(normalized)) ?: return
        requestRoute(safeRoute)
        mutableDestination.value = destinationForRoute(safeRoute)
    }

    fun retryRestore() {
        viewModelScope.launch { repository.restore() }
    }

    private fun requestRoute(route: String) {
        if (mutableWebRoute.value == route) return
        webObservation.requested(route)
        mutableWebRoute.value = route
        mutableNavigationEpoch.value += 1
    }

    fun onWebRouteChanged(url: String) {
        val uri = runCatching { java.net.URI(url) }.getOrNull() ?: return
        if (webRoutePolicy.decide(url) != NavigationDecision.Internal) return
        val route = uri.rawPath.orEmpty().ifBlank { "/" } + uri.rawQuery?.let { "?$it" }.orEmpty() +
            uri.rawFragment?.let { "#$it" }.orEmpty()
        if (!webObservation.accept(route)) return
        mutableWebRoute.value = route
        mutableDestination.value = webObservationDestination(mutableDestination.value, route)
    }

    fun setNotice(message: String) {
        mutableNotice.value = message
    }

    fun clearNotice() {
        mutableNotice.value = ""
    }

    fun checkForUpdate() {
        if (updateJob?.isActive == true) return
        updateJob = viewModelScope.launch {
            mutableUpdateState.value = UpdateUiState.Checking
            when (val result = repository.appConfig()) {
                is ApiCall.Success -> {
                    latestConfig = result.value
                    mutableUpdateState.value = UpdateFlow.checkResult(
                        BuildConfig.VERSION_CODE,
                        BuildConfig.VERSION_NAME,
                        result.value,
                    )
                }
                is ApiCall.Failure -> {
                    mutableUpdateState.value = UpdateUiState.Failed(result.message)
                    mutableNotice.value = result.message
                }
            }
        }
    }

    /** Downloads the official APK and verifies the published SHA-256. */
    fun startUpdate() {
        val config = latestConfig ?: return
        if (updateJob?.isActive == true) return
        updateJob = viewModelScope.launch {
            try {
                if (!updateInstaller.canInstallPackages()) {
                    mutableUpdateState.value = UpdateUiState.NeedsInstallPermission(config.latestVersionName)
                    return@launch
                }
                val downloadId = updateInstaller.enqueueDownload(config)
                val completed = updateInstaller.awaitDownload(downloadId) { progress ->
                    mutableUpdateState.value = progress
                }
                if (!completed) {
                    mutableUpdateState.value = UpdateFlow.downloadFailed("")
                    return@launch
                }
                mutableUpdateState.value = UpdateUiState.Verifying(config.latestVersionName)
                val verified = updateInstaller.verify(config)
                mutableUpdateState.value = UpdateFlow.afterDownload(
                    config.latestVersionName,
                    updateInstaller.canInstallPackages(),
                    verified,
                )
            } catch (error: Throwable) {
                mutableUpdateState.value = UpdateFlow.downloadFailed(error.message.orEmpty())
            }
        }
    }

    /**
     * Opens the Android package installer, or the "install unknown apps"
     * settings screen when that permission is still missing. The caller starts
     * the returned intent.
     */
    fun prepareInstall(): Intent? {
        val config = latestConfig ?: return null
        if (!updateInstaller.canInstallPackages()) {
            mutableUpdateState.value = UpdateUiState.NeedsInstallPermission(config.latestVersionName)
            return updateInstaller.installPermissionIntent()
        }
        mutableUpdateState.value = UpdateUiState.ReadyToInstall(config.latestVersionName)
        return updateInstaller.installIntent(config)
    }

    /** Re-reads the install permission after the user returns from settings. */
    fun refreshUpdatePermission() {
        val config = latestConfig ?: return
        if (mutableUpdateState.value is UpdateUiState.NeedsInstallPermission && updateInstaller.canInstallPackages()) {
            mutableUpdateState.value = UpdateFlow.afterDownload(config.latestVersionName, true, verified = true)
        }
    }

}
