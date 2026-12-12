package uk.thewyj.app.core.session

import uk.thewyj.app.R
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import uk.thewyj.app.core.auth.CredentialStore
import uk.thewyj.app.core.auth.CredentialStorageException
import uk.thewyj.app.core.auth.DeviceCredentials
import uk.thewyj.app.core.auth.DeviceIdentity
import uk.thewyj.app.core.auth.PendingLogout
import uk.thewyj.app.core.network.AccountApi
import uk.thewyj.app.core.network.ApiCall
import uk.thewyj.app.core.network.ApiFailureKind
import uk.thewyj.app.core.network.AppConfig
import uk.thewyj.app.core.network.RechargeReviewInbox
import uk.thewyj.app.core.web.WebSessionController
import uk.thewyj.app.core.web.WebSessionException
import java.util.UUID
import uk.thewyj.app.core.features.FeatureSnapshot
import uk.thewyj.app.core.features.ReleaseChannel

class SessionRepository(
    private val store: CredentialStore,
    private val deviceIdentity: DeviceIdentity,
    private val api: AccountApi,
    private val webSession: WebSessionController,
    private val now: () -> Long = System::currentTimeMillis,
) {
    private val mutex = Mutex()
    private val mutableState = MutableStateFlow<SessionState>(SessionState.Initializing)
    val state: StateFlow<SessionState> = mutableState.asStateFlow()
    private val mutableWebSessionEpoch = MutableStateFlow(0)
    val webSessionEpoch = mutableWebSessionEpoch.asStateFlow()
    @Volatile
    private var lastSyncedAtEpochMs: Long = 0L

    suspend fun syncAccountIfStale(minIntervalMs: Long = 60_000L): Boolean = guarded(false) {
        if (now() - lastSyncedAtEpochMs < minIntervalMs) return@guarded false
        mutex.withLock {
            if (now() - lastSyncedAtEpochMs < minIntervalMs) return@withLock false
            val credentials = store.loadActive() ?: return@withLock false
            when (val result = api.currentAccount(credentials.accessToken)) {
                is ApiCall.Success -> {
                    val changed = result.value != credentials.account
                    if (changed) {
                        activate(credentials.copy(account = result.value), forceWebReload = false)
                    } else {
                        lastSyncedAtEpochMs = now()
                    }
                    changed
                }
                is ApiCall.Failure -> {
                    if (result.kind == ApiFailureKind.AUTHENTICATION) {
                        refreshLocked(credentials, forceWebReload = false)
                    }
                    false
                }
            }
        }
    }

    suspend fun restore() = guarded(Unit) { mutex.withLock {
        flushPendingLogout()
        val credentials = store.loadActive()
        when (StartupPolicy.choose(
            hasCredentials = credentials != null,
            accessExpiresAt = credentials?.accessExpiresAtEpochMs ?: 0L,
            refreshExpiresAt = credentials?.refreshExpiresAtEpochMs ?: 0L,
            now = now(),
        )) {
            StartupAction.SIGNED_OUT -> mutableState.value = SessionState.SignedOut()
            StartupAction.REAUTHENTICATE -> terminate("登录有效期已结束，请重新登录", R.string.session_login_expired)
            StartupAction.REFRESH_ACCESS -> refreshLocked(credentials!!)
            StartupAction.VERIFY_ACCESS -> verifyLocked(credentials!!)
        }
    } }

    suspend fun login(username: String, secret: String) = guarded(Unit) { mutex.withLock {
        flushPendingLogout()
        when (val result = api.login(username.trim(), secret, deviceIdentity.getOrCreate())) {
            is ApiCall.Success -> activate(result.value)
            is ApiCall.Failure -> acceptAuthenticationFailure(result)
        }
    } }

    suspend fun register(username: String, secret: String, termsAccepted: Boolean = false) = guarded(Unit) { mutex.withLock {
        flushPendingLogout()
        when (val result = api.registerConsented(username.trim(), secret, termsAccepted)) {
            is ApiCall.Success -> when (val login = api.login(username.trim(), secret, deviceIdentity.getOrCreate())) {
                is ApiCall.Success -> activate(login.value)
                is ApiCall.Failure -> acceptAuthenticationFailure(login)
            }
            is ApiCall.Failure -> mutableState.value = SessionState.SignedOut(result.message, sessionMessageResource(result.code))
        }
    } }

    private suspend fun acceptAuthenticationFailure(result: ApiCall.Failure) {
        val challenge = result.authenticationChallenge
        if (challenge != null) {
            store.clearActive()
            webSession.clearAccountData()
            mutableState.value = SessionState.VerificationRequired(challenge)
        } else mutableState.value = SessionState.SignedOut(result.message, sessionMessageResource(result.code))
    }

    suspend fun verifyAuthentication(code: String) = guarded(Unit) { mutex.withLock {
        val current = mutableState.value as? SessionState.VerificationRequired ?: return@withLock
        if (current.challenge.passwordChangeRequired) return@withLock
        when (val result = api.verifyLogin(current.challenge.token, code.trim(), deviceIdentity.getOrCreate())) {
            is ApiCall.Success -> activate(result.value)
            is ApiCall.Failure -> if (result.authenticationChallenge != null) acceptAuthenticationFailure(result)
                else mutableState.value = current.copy(message = result.message, messageRes = sessionMessageResource(result.code, verifying = true))
        }
    } }

    suspend fun completeTemporaryPassword(secret: String, confirmation: String) = guarded(Unit) { mutex.withLock {
        val current = mutableState.value as? SessionState.VerificationRequired ?: return@withLock
        if (!current.challenge.passwordChangeRequired) return@withLock
        when (val result = api.completeTemporaryPassword(current.challenge.token, secret, confirmation)) {
            is ApiCall.Success -> terminate("密码已修改，请使用新密码重新登录", R.string.session_password_updated)
            is ApiCall.Failure -> mutableState.value = current.copy(message = result.message, messageRes = sessionMessageResource(result.code, verifying = true))
        }
    } }

    fun cancelAuthentication() { mutableState.value = SessionState.SignedOut("请重新登录", R.string.session_login_again) }

    suspend fun refresh(forceWebReload: Boolean = false): RefreshWorkResult = guarded(RefreshWorkResult.RETRY) { mutex.withLock {
        val credentials = store.loadActive()
            ?: return@withLock RefreshWorkResult.SIGNED_OUT.also {
                // A background refresh must not dismiss an in-progress MFA
                // challenge. It still has no credentials to refresh or expose.
                if (mutableState.value !is SessionState.VerificationRequired) {
                    mutableState.value = SessionState.SignedOut()
                }
            }
        refreshLocked(credentials, forceWebReload)
    } }

    suspend fun logout() = guarded(Unit) { mutex.withLock {
        val credentials = store.loadActive()
        val deviceId = deviceIdentity.getOrCreate()
        if (credentials != null) {
            store.savePendingLogout(PendingLogout(credentials.refreshToken, deviceId))
            api.logout(credentials.refreshToken, credentials.accessToken, deviceId).also {
                if (!it.shouldRetry()) store.clearPendingLogout()
            }
        }
        store.clearActive()
        webSession.clearAccountData()
        mutableState.value = SessionState.SignedOut()
    } }

    private suspend fun <T> guarded(fallback: T, action: suspend () -> T): T = try {
        action()
    } catch (error: CredentialStorageException) {
        mutableState.value = SessionState.StorageUnavailable(error.message.orEmpty(), R.string.session_secret_blocked)
        fallback
    } catch (error: WebSessionException) {
        mutableState.value = SessionState.StorageUnavailable(error.message.orEmpty(), R.string.session_web_pending)
        fallback
    }

    suspend fun appConfig(): ApiCall<AppConfig> = api.appConfig()

    suspend fun featureSnapshot(): ApiCall<FeatureSnapshot> {
        val credentials = store.loadActive() ?: return ApiCall.Failure("authentication_required", "请先登录", ApiFailureKind.AUTHENTICATION)
        return api.featureSnapshot(credentials.accessToken, credentials.account.id)
    }

    suspend fun setReleaseChannel(channel: ReleaseChannel, revision: Int): ApiCall<FeatureSnapshot> {
        val credentials = store.loadActive() ?: return ApiCall.Failure("authentication_required", "请先登录", ApiFailureKind.AUTHENTICATION)
        return api.setReleaseChannel(credentials.accessToken, credentials.account.id, channel, revision)
    }

    suspend fun rechargeReviewInbox(accountId: String, page: Int): ApiCall<RechargeReviewInbox> =
        withCurrentAccount(accountId) { api.rechargeReviewInbox(it, page) }

    suspend fun markRechargeReviewRead(accountId: String, id: String): ApiCall<Unit> =
        withCurrentAccount(accountId) { api.markRechargeReviewRead(it, id) }

    private suspend fun <T> withCurrentAccount(accountId: String, action: suspend (String) -> ApiCall<T>): ApiCall<T> {
        val signedOut = ApiCall.Failure("authentication_required", "请先登录", ApiFailureKind.AUTHENTICATION)
        return guarded<ApiCall<T>>(signedOut) {
            if ((mutableState.value as? SessionState.Authenticated)?.account?.id != accountId) return@guarded signedOut
            val credentials = store.loadActive()?.takeIf { it.account.id == accountId } ?: return@guarded signedOut
            val result = action(credentials.accessToken)
            if ((mutableState.value as? SessionState.Authenticated)?.account?.id == accountId &&
                store.loadActive()?.deviceSessionId == credentials.deviceSessionId
            ) result else signedOut
        }
    }

    private suspend fun verifyLocked(credentials: DeviceCredentials, forceWebReload: Boolean = false): RefreshWorkResult {
        val hadCookie = webSession.hasAccessCookie()
        val wasAuthenticatedRecovering = (mutableState.value as? SessionState.Authenticated)?.let {
            it.mode != ConnectionMode.ONLINE || !hadCookie
        } ?: false
        webSession.installAccessCookie(credentials.accessToken, credentials.accessExpiresAtEpochMs)
        return when (val result = api.currentAccount(credentials.accessToken)) {
            is ApiCall.Success -> {
                activate(credentials.copy(account = result.value), forceWebReload = forceWebReload || wasAuthenticatedRecovering)
                RefreshWorkResult.SUCCESS
            }
            is ApiCall.Failure -> when (result.kind) {
                ApiFailureKind.RETRYABLE -> {
                    mutableState.value = SessionState.Authenticated(
                        credentials.account,
                        ConnectionMode.OFFLINE,
                        result.message,
                        sessionMessageResource(result.code),
                    )
                    RefreshWorkResult.RETRY
                }
                ApiFailureKind.AUTHENTICATION -> refreshLocked(credentials, forceWebReload)
                ApiFailureKind.VALIDATION -> {
                    mutableState.value = SessionState.Authenticated(
                        credentials.account,
                        ConnectionMode.RECOVERING,
                        result.message,
                        sessionMessageResource(result.code),
                    )
                    RefreshWorkResult.RETRY
                }
            }
        }
    }

    private suspend fun refreshLocked(original: DeviceCredentials, forceWebReload: Boolean = false): RefreshWorkResult {
        if (original.refreshExpiresAtEpochMs <= now()) {
            terminate("登录有效期已结束，请重新登录", R.string.session_login_expired)
            return RefreshWorkResult.SIGNED_OUT
        }
        // A cold-start WebView must not request authentication before its cookie exists.
        if (mutableState.value is SessionState.Authenticated) {
            mutableState.value = SessionState.Authenticated(
                original.account,
                ConnectionMode.RECOVERING,
                "正在恢复连接",
                R.string.reconnecting,
            )
        }
        val rotationKey = original.pendingRotationKey.ifBlank { UUID.randomUUID().toString() }
        val pending = original.copy(pendingRotationKey = rotationKey)
        store.saveActive(pending)
        return when (val result = api.refresh(pending, deviceIdentity.getOrCreate(), rotationKey)) {
            is ApiCall.Success -> {
                activate(result.value.copy(pendingRotationKey = ""), forceWebReload = forceWebReload)
                RefreshWorkResult.SUCCESS
            }
            is ApiCall.Failure -> when (result.kind) {
                ApiFailureKind.RETRYABLE, ApiFailureKind.VALIDATION -> {
                    mutableState.value = SessionState.Authenticated(
                        original.account,
                        ConnectionMode.OFFLINE,
                        result.message,
                        sessionMessageResource(result.code),
                    )
                    RefreshWorkResult.RETRY
                }
                ApiFailureKind.AUTHENTICATION -> {
                    terminate(result.message, sessionMessageResource(result.code))
                    RefreshWorkResult.SIGNED_OUT
                }
            }
        }
    }

    private suspend fun activate(credentials: DeviceCredentials, forceWebReload: Boolean = false) {
        val previous = store.loadActive()
        if (previous != null && previous.account.id != credentials.account.id) {
            webSession.clearAccountData()
        }
        store.saveActive(credentials)
        lastSyncedAtEpochMs = now()
        webSession.installAccessCookie(credentials.accessToken, credentials.accessExpiresAtEpochMs)
        val tokenRotated = previous != null && previous.accessToken != credentials.accessToken
        if (forceWebReload || tokenRotated) {
            mutableWebSessionEpoch.value += 1
        }
        mutableState.value = SessionState.Authenticated(credentials.account, ConnectionMode.ONLINE)
    }

    private suspend fun terminate(message: String, @androidx.annotation.StringRes messageRes: Int?) {
        store.clearActive()
        webSession.clearAccountData()
        mutableState.value = SessionState.SignedOut(message, messageRes)
    }

    private suspend fun flushPendingLogout() {
        val pending = store.loadPendingLogout() ?: return
        if (!api.logout(pending.refreshToken, "", pending.deviceId).shouldRetry()) {
            store.clearPendingLogout()
        }
    }

    private fun ApiCall<Unit>.shouldRetry(): Boolean =
        this is ApiCall.Failure && kind == ApiFailureKind.RETRYABLE
}
