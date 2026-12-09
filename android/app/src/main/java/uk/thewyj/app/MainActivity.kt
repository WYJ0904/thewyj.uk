package uk.thewyj.app

import android.content.Context
import android.content.Intent
import android.net.ConnectivityManager
import android.net.Network
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.getValue
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import uk.thewyj.app.core.design.ThewyjTheme
import uk.thewyj.app.ui.AppViewModel
import uk.thewyj.app.ui.ThewyjApp

class MainActivity : ComponentActivity() {
    private val paymentSyncRunning = java.util.concurrent.atomic.AtomicBoolean(false)
    private val viewModel by viewModels<AppViewModel>()
    private val connectivityManager by lazy { getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager }
    private val networkCallback = object : ConnectivityManager.NetworkCallback() {
        override fun onAvailable(network: Network) {
            viewModel.onNetworkAvailable()
            syncPayments()
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        routeIntent(intent)
        setContent {
            val webDark by viewModel.nativeDark.collectAsStateWithLifecycle()
            ThewyjTheme(darkTheme = webDark ?: isSystemInDarkTheme()) {
                ThewyjApp(viewModel)
            }
        }
    }

    override fun onStart() {
        super.onStart()
        runCatching { connectivityManager.registerDefaultNetworkCallback(networkCallback) }
        // P0-2/P0-3: cold start and resume both reconcile the shared pending-hint
        // state, so web-side confirmations reach the app without a manual refresh.
        syncPayments()
        viewModel.triggerClipboardSync()
    }

    private fun syncPayments() {
        if (!paymentSyncRunning.compareAndSet(false, true)) return
        Thread {
            try {
                runCatching {
                    val sessions = uk.thewyj.app.task21.NotificationSessionProvider(applicationContext)
                    sessions.currentAccount()?.takeIf { it.financeEntitled && it.sessionToken.isNotBlank() }?.let { acc ->
                        uk.thewyj.app.task21.payment.AndroidPaymentRecognitionHook.get(applicationContext)
                            .refreshCurrencyContext(acc.accountId, acc.sessionToken,
                                uk.thewyj.app.task21.HttpNotificationIngestTransport(BuildConfig.THEWYJ_BASE_URL), force = true)
                    }
                    uk.thewyj.app.task21.NotificationCapturePipeline.create(applicationContext, sessions).flushDetailed()
                    uk.thewyj.app.task21.payment.PaymentHintSync(applicationContext).sync()
                    uk.thewyj.app.task21.payment.PaymentReviewSignals.publish()
                }
            } finally { paymentSyncRunning.set(false) }
        }.start()
    }

    override fun onStop() {
        runCatching { connectivityManager.unregisterNetworkCallback(networkCallback) }
        super.onStop()
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        routeIntent(intent)
    }

    private fun routeIntent(intent: Intent?) {
        val shares = uk.thewyj.app.task36.CloudClipboardPlatformBridge.extractSharePayloads(intent)
        if (shares.isNotEmpty()) {
            viewModel.enqueuePendingShares(shares)
            return
        }
        val uri = intent?.data
        if (uri?.scheme.equals("thewyj", ignoreCase = true) && uri?.host.equals("clipboard", ignoreCase = true) && uri?.encodedPath == "/open") {
            viewModel.openNativeClipboard()
            return
        }
        // Payment recognition notifications deep link into the finance page so
        // the user can review the candidate or re-verify the amount.
        val verifyRecognitionId = intent?.getStringExtra(PAYMENT_VERIFY_EXTRA).orEmpty()
        val notificationRecognitionId = intent?.getStringExtra(PAYMENT_NOTIFICATION_EXTRA).orEmpty()
        val decision = uk.thewyj.app.task21.payment.NotificationRoutePolicy.resolve(
            verifyRecognitionId = verifyRecognitionId,
            notificationRecognitionId = notificationRecognitionId,
            uriScheme = uri?.scheme,
            uriHost = uri?.host,
            uriPath = uri?.encodedPath,
            routeParam = uri?.getQueryParameter("route"),
            uriQuery = uri?.encodedQuery,
            uriFragment = uri?.encodedFragment,
            uriUserInfo = uri?.userInfo,
            uriPort = uri?.port ?: -1,
        )
        when (decision) {
            is uk.thewyj.app.task21.payment.NotificationRoutePolicy.Target.Payment -> {
            // 「核实交易金额」 must really start a new 90 second ticket: the
            // notification used to open /finance and do nothing, which is why
            // the pending payment flow never closed. The ticket is created off
            // the main thread, then the native pending surface is shown.
            Thread {
                runCatching {
                    val center = uk.thewyj.app.task21.payment.PaymentVerificationCenter(applicationContext)
                    if (decision.verify) center.startVerification(decision.recognitionId)
                }
                runOnUiThread {
                    viewModel.openPaymentVerification(decision.recognitionId)
                }
            }.start()
            }
            is uk.thewyj.app.task21.payment.NotificationRoutePolicy.Target.Route ->
                viewModel.openRoute(decision.path)
            uk.thewyj.app.task21.payment.NotificationRoutePolicy.Target.None -> Unit
        }
    }

    companion object {
        const val PAYMENT_NOTIFICATION_EXTRA = "thewyj_recognition_id"
        const val PAYMENT_VERIFY_EXTRA = "thewyj_verify_recognition_id"
    }
}
