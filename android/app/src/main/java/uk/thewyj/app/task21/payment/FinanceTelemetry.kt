package uk.thewyj.app.task21.payment

import org.json.JSONArray
import org.json.JSONObject
import uk.thewyj.app.BuildConfig
import uk.thewyj.app.task21.HttpNotificationIngestTransport
import uk.thewyj.app.task21.NotificationIngestTransport
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.Executors

/**
 * Strictly sanitized Android telemetry emitter for Task31 observability.
 * Never carries notification bodies, titles, merchants, amounts, tokens or PII.
 */
internal object FinanceTelemetry {
    private val executor = Executors.newSingleThreadExecutor { runnable ->
        Thread(runnable, "aeris-telemetry").apply { isDaemon = true }
    }
    private val lastSentAt = ConcurrentHashMap<String, Long>()
    private val safeCode = Regex("[^a-z0-9_.:-]+")

    fun reportStage(
        transport: NotificationIngestTransport,
        sessionToken: String,
        stage: String,
        errorCode: String = "ok",
        severity: String = "info",
        meta: Map<String, Any> = emptyMap(),
    ) {
        if (transport !is HttpNotificationIngestTransport || sessionToken.isBlank()) return
        val cleanStage = stage.lowercase().replace(safeCode, "_").trim('_').ifBlank { "cloud_upload" }.take(48)
        val cleanCode = errorCode.lowercase().replace(safeCode, "_").trim('_').ifBlank { "ok" }.take(64)
        val cleanSeverity = if (severity in setOf("info", "warn", "error", "critical")) severity else "info"
        val key = "$cleanStage|$cleanCode|$cleanSeverity"
        val now = System.currentTimeMillis()
        val prev = lastSentAt[key] ?: 0L
        if (now - prev < 60_000L) return
        lastSentAt[key] = now

        val event = JSONObject()
            .put("domain", "finance_sync")
            .put("stage", cleanStage)
            .put("severity", cleanSeverity)
            .put("error_code", cleanCode)
            .put("platform", "android")
            .put("route_key", "/android/finance/$cleanStage")
            .put("app_version", BuildConfig.VERSION_NAME.take(48))
            .put("summary", "$cleanStage:$cleanCode")
        if (meta.isNotEmpty()) {
            val safeMeta = JSONObject()
            for ((k, v) in meta) safeMeta.put(k, v)
            event.put("meta", safeMeta)
        }
        val body = JSONObject().put("events", JSONArray().put(event)).toString()
        executor.execute {
            runCatching { transport.post("/api/observability/client-events", sessionToken, body) }
        }
    }
}
