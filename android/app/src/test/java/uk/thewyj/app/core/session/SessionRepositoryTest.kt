package uk.thewyj.app.core.session

import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.CoroutineStart
import kotlinx.coroutines.launch
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import uk.thewyj.app.core.auth.AccountSnapshot
import uk.thewyj.app.core.auth.CredentialStore
import uk.thewyj.app.core.auth.DeviceCredentials
import uk.thewyj.app.core.auth.DeviceIdentity
import uk.thewyj.app.core.auth.PendingLogout
import uk.thewyj.app.core.network.AccountApi
import uk.thewyj.app.core.network.ApiCall
import uk.thewyj.app.core.network.ApiFailureKind
import uk.thewyj.app.core.network.AppConfig
import uk.thewyj.app.core.network.AuthenticationChallenge
import uk.thewyj.app.core.network.RechargeReviewInbox
import uk.thewyj.app.core.network.RechargeReviewNotice
import uk.thewyj.app.core.web.WebSessionController

class SessionRepositoryTest {
    private val now = 1_000_000L
    private val account = AccountSnapshot("stable-user-id", "alice", "user", "普通用户", emptySet())

    @Test
    fun mfaChallengeNeverPersistsOrInstallsFullCredentials() = runBlocking {
        val store = FakeStore(null)
        val web = FakeWebSession()
        val challenge = AuthenticationChallenge("synthetic-pre-auth-challenge", "totp", false, "2030-01-01T00:00:00Z")
        val api = FakeApi().apply { loginResult = ApiCall.Failure("authentication_challenge_required", "", ApiFailureKind.VALIDATION, authenticationChallenge = challenge) }
        val repository = repository(store, api, web)
        repository.login("alice", "synthetic-password")
        assertTrue(repository.state.value is SessionState.VerificationRequired)
        assertNull(store.loadActive())
        assertEquals("", web.installedAccess)
        assertEquals(RefreshWorkResult.SIGNED_OUT, repository.refresh())
        assertTrue(repository.state.value is SessionState.VerificationRequired)
        repository.cancelAuthentication()
        assertTrue(repository.state.value is SessionState.SignedOut)
        assertNull(store.loadActive())
    }

    @Test
    fun incorrectMfaCodeKeepsChallengeAndOnlySuccessfulVerificationActivates() = runBlocking {
        val store = FakeStore(null)
        val web = FakeWebSession()
        val challenge = AuthenticationChallenge("synthetic-pre-auth-challenge", "email", false, "2030-01-01T00:00:00Z")
        val api = FakeApi().apply { loginResult = ApiCall.Failure("authentication_challenge_required", "", ApiFailureKind.VALIDATION, authenticationChallenge = challenge) }
        val repository = repository(store, api, web)
        repository.login("alice", "synthetic-password")
        repository.verifyAuthentication("000000")
        assertTrue(repository.state.value is SessionState.VerificationRequired)
        assertNull(store.loadActive())
        assertEquals("", web.installedAccess)
        api.verificationResult = ApiCall.Success(credentials())
        repository.verifyAuthentication("123456")
        assertTrue(repository.state.value is SessionState.Authenticated)
        assertEquals("access-old", store.loadActive()?.accessToken)
        assertEquals("access-old", web.installedAccess)
    }

    @Test
    fun temporaryPasswordRemainsRestrictedAfterMfaUntilNewPasswordIsSet() = runBlocking {
        val store = FakeStore(null)
        val web = FakeWebSession()
        val mfa = AuthenticationChallenge("synthetic-mfa", "totp", false, "2030-01-01T00:00:00Z")
        val change = AuthenticationChallenge("synthetic-change", "", true, "2030-01-01T00:00:00Z")
        val api = FakeApi().apply {
            loginResult = ApiCall.Failure("authentication_challenge_required", "", ApiFailureKind.VALIDATION, authenticationChallenge = mfa)
            verificationResult = ApiCall.Failure("authentication_challenge_required", "", ApiFailureKind.VALIDATION, authenticationChallenge = change)
        }
        val repository = repository(store, api, web)
        repository.login("alice", "temporary-password")
        repository.verifyAuthentication("123456")
        assertTrue((repository.state.value as SessionState.VerificationRequired).challenge.passwordChangeRequired)
        assertNull(store.loadActive())
        repository.completeTemporaryPassword("new-password", "new-password")
        assertTrue(repository.state.value is SessionState.SignedOut)
        assertNull(store.loadActive())
        assertEquals("", web.installedAccess)
    }

    @Test
    fun registrationRequiresExplicitConsentBeforeApiOrCredentialActivation() = runBlocking {
        val store = FakeStore(null)
        val api = FakeApi().apply { loginResult = ApiCall.Success(credentials()) }
        val repository = repository(store, api, FakeWebSession())
        repository.register("alice", "new-password", false)
        assertEquals(0, api.registerCalls)
        assertTrue(repository.state.value is SessionState.SignedOut)
        assertNull(store.loadActive())
        repository.register("alice", "new-password", true)
        assertEquals(1, api.registerCalls)
        assertTrue(repository.state.value is SessionState.Authenticated)
    }

    @Test
    fun coldExpiredSessionDoesNotMountWebViewBeforeRefreshAndCookieComplete() = runBlocking {
        val gate = CompletableDeferred<Unit>()
        val api = FakeApi().apply {
            refreshGate = gate
            refreshResult = ApiCall.Success(credentials("new-access", "new-refresh"))
        }
        val web = FakeWebSession()
        val repository = repository(FakeStore(credentials(accessExpiry = now - 1)), api, web)
        val startup = launch(start = CoroutineStart.UNDISPATCHED) { repository.restore() }
        assertTrue(repository.state.value is SessionState.Initializing)
        assertEquals("", web.installedAccess)
        gate.complete(Unit)
        startup.join()
        assertTrue(repository.state.value is SessionState.Authenticated)
        assertEquals("new-access", web.installedAccess)
        assertEquals(1, api.rotationKeys.size)
    }

    @Test
    fun newRepositoryRestoresDurableLoginWithoutRefreshAndLogoutRemainsTerminal() = runBlocking {
        val store = FakeStore(null)
        val api = FakeApi().apply {
            loginResult = ApiCall.Success(credentials())
            currentResult = ApiCall.Success(account)
        }
        repository(store, api, FakeWebSession()).login("alice", "123456")
        val web = FakeWebSession()
        val restarted = repository(store, api, web)
        restarted.restore()
        assertTrue(restarted.state.value is SessionState.Authenticated)
        assertEquals("access-old", web.installedAccess)
        assertEquals(0, api.rotationKeys.size)
        assertEquals(0, restarted.webSessionEpoch.value)
        restarted.logout()
        val afterLogout = repository(store, api, FakeWebSession())
        afterLogout.restore()
        assertTrue(afterLogout.state.value is SessionState.SignedOut)
    }

    @Test
    fun restorationDoesNotReplayWebRefreshButTokenRotationDoesExactlyOnce() = runBlocking {
        val store = FakeStore(credentials())
        val api = FakeApi().apply {
            currentResult = ApiCall.Success(account)
            refreshResult = ApiCall.Success(credentials("rotated", "rotated-refresh"))
        }
        val repository = repository(store, api, FakeWebSession())
        repeat(3) { repository.restore() }
        assertEquals(0, repository.webSessionEpoch.value)
        repository.refresh()
        assertEquals(1, repository.webSessionEpoch.value)
        repeat(3) { repository.restore() }
        assertEquals(1, repository.webSessionEpoch.value)
    }

    @Test
    fun temporaryStorageFailureNeverBecomesLogoutOrDeletesCredentials() = runBlocking {
        val store = FakeStore(credentials()).apply { failRead = true }
        val api = FakeApi().apply { currentResult = ApiCall.Success(account) }
        val web = FakeWebSession()
        val repository = repository(store, api, web)
        repository.restore()
        assertTrue(repository.state.value is SessionState.StorageUnavailable)
        assertEquals(credentials(), store.active)
        assertEquals(0, web.clearCount)
        store.failRead = false
        repository.restore()
        assertTrue(repository.state.value is SessionState.Authenticated)
    }

    @Test
    fun validSessionRestoresSameAccountAndCookie() = runBlocking {
        val store = FakeStore(credentials())
        val api = FakeApi().apply { currentResult = ApiCall.Success(account) }
        val web = FakeWebSession()
        val repository = repository(store, api, web)

        repository.restore()

        val state = repository.state.value as SessionState.Authenticated
        assertEquals(ConnectionMode.ONLINE, state.mode)
        assertEquals("stable-user-id", state.account.id)
        assertEquals("access-old", web.installedAccess)
    }

    @Test
    fun offlineVerificationKeepsCredentialAndEntersSafeOfflineMode() = runBlocking {
        val original = credentials()
        val store = FakeStore(original)
        val api = FakeApi().apply { currentResult = retryable() }
        val repository = repository(store, api, FakeWebSession())

        repository.restore()

        val state = repository.state.value as SessionState.Authenticated
        assertEquals(ConnectionMode.OFFLINE, state.mode)
        assertEquals(original, store.active)
    }

    @Test
    fun expiredAccessSilentlyRotatesWithoutPassword() = runBlocking {
        val store = FakeStore(credentials(accessExpiry = now - 1))
        val api = FakeApi().apply { refreshResult = ApiCall.Success(credentials("access-new", "refresh-new")) }
        val web = FakeWebSession()
        val repository = repository(store, api, web)

        repository.restore()

        assertEquals("access-new", store.active?.accessToken)
        assertEquals("access-new", web.installedAccess)
        assertEquals(ConnectionMode.ONLINE, (repository.state.value as SessionState.Authenticated).mode)
    }

    @Test
    fun ambiguousRefreshKeepsOneRotationKeyForIdempotentRetry() = runBlocking {
        val store = FakeStore(credentials(accessExpiry = now - 1))
        val api = FakeApi().apply { refreshResult = retryable() }
        val repository = repository(store, api, FakeWebSession())

        assertEquals(RefreshWorkResult.RETRY, repository.refresh())
        val firstKey = store.active!!.pendingRotationKey
        assertTrue(firstKey.isNotBlank())
        api.refreshResult = ApiCall.Success(credentials("access-new", "refresh-new"))
        assertEquals(RefreshWorkResult.SUCCESS, repository.refresh())

        assertEquals(firstKey, api.rotationKeys[0])
        assertEquals(firstKey, api.rotationKeys[1])
        assertEquals("", store.active!!.pendingRotationKey)
    }

    @Test
    fun revokedRefreshIsTheOnlyNetworkFailureThatClearsLogin() = runBlocking {
        val store = FakeStore(credentials(accessExpiry = now - 1))
        val api = FakeApi().apply {
            refreshResult = ApiCall.Failure(
                "app_session_revoked",
                "设备会话已撤销",
                ApiFailureKind.AUTHENTICATION,
                401,
            )
        }
        val web = FakeWebSession()
        val repository = repository(store, api, web)

        assertEquals(RefreshWorkResult.SIGNED_OUT, repository.refresh())

        assertNull(store.active)
        assertTrue(web.clearCount > 0)
        assertTrue(repository.state.value is SessionState.SignedOut)
    }

    @Test
    fun switchingAccountsClearsWebDataBeforeInstallingNewCookie() = runBlocking {
        val store = FakeStore(credentials())
        val second = account.copy(id = "second-user-id", username = "bob")
        val api = FakeApi().apply {
            loginResult = ApiCall.Success(credentials("second-access", "second-refresh", second))
        }
        val web = FakeWebSession()
        val repository = repository(store, api, web)

        repository.login("bob", "correct-secret")

        assertEquals("second-user-id", store.active?.account?.id)
        assertEquals(1, web.clearCount)
        assertEquals("second-access", web.installedAccess)
    }

    @Test
    fun offlineLogoutClearsLocalAccountAndQueuesServerRevocation() = runBlocking {
        val store = FakeStore(credentials())
        val api = FakeApi().apply { logoutResult = retryable() }
        val web = FakeWebSession()
        val repository = repository(store, api, web)

        repository.logout()

        assertNull(store.active)
        assertEquals("refresh-old", store.pending?.refreshToken)
        assertTrue(repository.state.value is SessionState.SignedOut)
        assertEquals(1, web.clearCount)
    }

    @Test
    fun pendingLogoutSurvivesOnlyRetryableFailures() = runBlocking {
        val store = FakeStore(credentials()).apply {
            pending = PendingLogout("old-refresh", "663a75e0-0c27-4c0b-9ed7-608a8d05c235")
        }
        val api = FakeApi().apply {
            logoutResult = retryable()
            currentResult = ApiCall.Success(account)
        }
        val repository = repository(store, api, FakeWebSession())

        repository.restore()
        assertEquals("old-refresh", store.pending?.refreshToken)

        api.logoutResult = ApiCall.Failure(
            "app_session_revoked",
            "设备会话已撤销",
            ApiFailureKind.AUTHENTICATION,
            401,
        )
        repository.restore()
        assertNull(store.pending)
        assertTrue(repository.state.value is SessionState.Authenticated)
    }

    @Test
    fun rechargeInboxRejectsAnotherAccountAndDropsALateResultAfterLogout() = runBlocking {
        val gate = CompletableDeferred<Unit>()
        val api = FakeApi().apply {
            currentResult = ApiCall.Success(account)
            inboxGate = gate
        }
        val repository = repository(FakeStore(credentials()), api, FakeWebSession())
        repository.restore()
        val wrongOwner = repository.rechargeReviewInbox("another-owner", 1)
        assertEquals("authentication_required", (wrongOwner as ApiCall.Failure).code)
        assertEquals(0, api.inboxCalls)

        var result: ApiCall<RechargeReviewInbox>? = null
        val pending = launch(start = CoroutineStart.UNDISPATCHED) {
            result = repository.rechargeReviewInbox(account.id, 1)
        }
        assertEquals(1, api.inboxCalls)
        repository.logout()
        gate.complete(Unit)
        pending.join()
        assertEquals("authentication_required", (result as ApiCall.Failure).code)
    }

    private fun repository(store: FakeStore, api: FakeApi, web: FakeWebSession) = SessionRepository(
        store = store,
        deviceIdentity = DeviceIdentity { "663a75e0-0c27-4c0b-9ed7-608a8d05c235" },
        api = api,
        webSession = web,
        now = { now },
    )

    private fun credentials(
        access: String = "access-old",
        refresh: String = "refresh-old",
        accountValue: AccountSnapshot = account,
        accessExpiry: Long = now + 60_000,
    ) = DeviceCredentials(
        accessToken = access,
        accessExpiresAtEpochMs = accessExpiry,
        refreshToken = refresh,
        refreshExpiresAtEpochMs = now + 10_000_000,
        deviceSessionId = "device-session-id",
        account = accountValue,
    )

    private fun retryable() = ApiCall.Failure(
        "network_unavailable",
        "网络暂时不可用",
        ApiFailureKind.RETRYABLE,
    )
}

private class FakeStore(initial: DeviceCredentials?) : CredentialStore {
    var failRead = false
    var active: DeviceCredentials? = initial
    var pending: PendingLogout? = null
    override fun loadActive(): DeviceCredentials? {
        if (failRead) throw uk.thewyj.app.core.auth.CredentialStorageException()
        return active
    }
    override fun saveActive(credentials: DeviceCredentials) { active = credentials }
    override fun clearActive() { active = null }
    override fun loadPendingLogout() = pending
    override fun savePendingLogout(pending: PendingLogout) { this.pending = pending }
    override fun clearPendingLogout() { pending = null }
}

private class FakeWebSession : WebSessionController {
    var installedAccess = ""
    var clearCount = 0
    override suspend fun installAccessCookie(accessToken: String, expiresAtEpochMs: Long) {
        installedAccess = accessToken
    }
    override suspend fun clearAccountData() { clearCount += 1 }
}

private class FakeApi : AccountApi {
    var registerCalls = 0
    var verificationResult: ApiCall<DeviceCredentials> = ApiCall.Failure("security_verification_failed", "验证无效", ApiFailureKind.VALIDATION)
    var refreshGate: CompletableDeferred<Unit>? = null
    var loginResult: ApiCall<DeviceCredentials> = ApiCall.Failure("unused", "unused", ApiFailureKind.VALIDATION)
    var refreshResult: ApiCall<DeviceCredentials> = ApiCall.Failure("unused", "unused", ApiFailureKind.VALIDATION)
    var currentResult: ApiCall<AccountSnapshot> = ApiCall.Failure("unused", "unused", ApiFailureKind.VALIDATION)
    var logoutResult: ApiCall<Unit> = ApiCall.Success(Unit)
    var inboxGate: CompletableDeferred<Unit>? = null
    var inboxCalls = 0
    val rotationKeys = mutableListOf<String>()

    override suspend fun register(username: String, secret: String): ApiCall<Unit> { registerCalls += 1; return ApiCall.Success(Unit) }
    override suspend fun verifyLogin(challenge: String, code: String, deviceId: String) = verificationResult
    override suspend fun completeTemporaryPassword(challenge: String, secret: String, confirmation: String): ApiCall<Unit> = ApiCall.Success(Unit)
    override suspend fun login(username: String, secret: String, deviceId: String) = loginResult
    override suspend fun refresh(credentials: DeviceCredentials, deviceId: String, rotationKey: String): ApiCall<DeviceCredentials> {
        rotationKeys += rotationKey
        refreshGate?.await()
        return refreshResult
    }
    override suspend fun currentAccount(accessToken: String) = currentResult
    override suspend fun logout(refreshToken: String, accessToken: String, deviceId: String) = logoutResult
    override suspend fun appConfig() = ApiCall.Success(AppConfig(1, "1.0.0", 1, ""))

    override suspend fun rechargeReviewInbox(accessToken: String, page: Int): ApiCall<RechargeReviewInbox> {
        inboxCalls += 1
        inboxGate?.await()
        return ApiCall.Success(RechargeReviewInbox(listOf(RechargeReviewNotice("notice", "DS", "synthetic", false)), 1, page))
    }

    override suspend fun pendingCandidateCount(accessToken: String) = ApiCall.Success(0)
}
