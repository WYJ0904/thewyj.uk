package uk.thewyj.app.task21.payment

import android.content.Context
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import uk.thewyj.app.BuildConfig
import uk.thewyj.app.task21.HttpNotificationIngestTransport
import uk.thewyj.app.task21.NotificationCaptureCoordinator
import uk.thewyj.app.task21.NotificationCapturePipeline
import uk.thewyj.app.task21.NotificationSessionProvider
import java.util.concurrent.TimeUnit

/**
 * Guaranteed connected-network catch-up for local finance bookings and pending
 * review records, even after process restart or offline-to-online transitions.
 */
internal fun shouldRetryFlush(flush: NotificationCaptureCoordinator.FlushResult?): Boolean {
    if (flush == null) return true
    val retryablePending = (flush.pending - flush.rejected.size).coerceAtLeast(0)
    return flush.retryableFailures > 0 || (retryablePending > 0 && !flush.authenticationRequired)
}

class PaymentSyncWorker(
    appContext: Context,
    params: WorkerParameters,
) : CoroutineWorker(appContext, params) {
    override suspend fun doWork(): Result {
        val sessions = NotificationSessionProvider(applicationContext)
        val account = sessions.currentAccount() ?: return Result.success()
        if (!account.financeEntitled) return Result.success()

        if (account.sessionToken.isNotBlank()) {
            AndroidPaymentRecognitionHook.get(applicationContext).refreshCurrencyContext(
                account.accountId,
                account.sessionToken,
                HttpNotificationIngestTransport(BuildConfig.THEWYJ_BASE_URL),
                force = false,
            )
        }
        val flush = runCatching {
            NotificationCapturePipeline.create(applicationContext, sessions).flushDetailed()
        }.getOrNull()
        runCatching { PaymentHintSync(applicationContext).sync() }
        PaymentReviewSignals.publish()

        if (shouldRetryFlush(flush)) {
            return Result.retry()
        }
        return Result.success()
    }

    companion object {
        private const val PERIODIC_WORK_NAME = "thewyj-payment-cloud-sync-periodic"
        private const val CONNECTED_WORK_NAME = "thewyj-payment-cloud-sync-connected"

        fun schedulePeriodic(context: Context) {
            runCatching {
                val request = PeriodicWorkRequestBuilder<PaymentSyncWorker>(15, TimeUnit.MINUTES)
                    .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
                    .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.SECONDS)
                    .build()
                WorkManager.getInstance(context.applicationContext).enqueueUniquePeriodicWork(
                    PERIODIC_WORK_NAME,
                    ExistingPeriodicWorkPolicy.KEEP,
                    request,
                )
            }
        }

        fun enqueueConnected(context: Context) {
            runCatching {
                val request = OneTimeWorkRequestBuilder<PaymentSyncWorker>()
                    .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
                    .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 15, TimeUnit.SECONDS)
                    .build()
                WorkManager.getInstance(context.applicationContext).enqueueUniqueWork(
                    CONNECTED_WORK_NAME,
                    ExistingWorkPolicy.REPLACE,
                    request,
                )
            }
        }
    }
}
