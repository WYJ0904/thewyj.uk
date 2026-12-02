package uk.thewyj.app.task21

import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.nio.file.Files
import java.nio.file.StandardCopyOption
import java.util.Base64
import java.util.concurrent.ConcurrentHashMap
import org.json.JSONObject

data class IngestResponse(val ok: Boolean, val status: Int, val body: String)
data class QueuedNotificationRequest(
    val operationId: String,
    val path: String,
    val body: String,
    /** Upload attempts that ended in a non-retryable server rejection. */
    val attempts: Int = 0,
    /** Server error code/reason of the last rejection, shown to the user. */
    val lastError: String = "",
    /** Durable one-time retry after upgrading the money transport capability. */
    val currencyCapabilityRetry: Int = 0,
)

interface NotificationIngestTransport {
    fun post(path: String, sessionToken: String, body: String): IngestResponse
    fun get(path: String, sessionToken: String): IngestResponse = IngestResponse(false, 405, "{}")
}

internal object StructuredEventJson {
    fun escape(value: String): String = buildString {
        for (ch in value) {
            when (ch) {
                '\\' -> append("\\\\")
                '"' -> append("\\\"")
                '\n' -> append("\\n")
                '\r' -> append("\\r")
                '\t' -> append("\\t")
                else -> if (ch < ' ') append("\\u%04x".format(ch.code)) else append(ch)
            }
        }
    }

    fun eventJson(event: StructuredNotificationEvent): String {
        return buildString {
            append("{")
            append("\"event_id\":\"${escape(event.eventId)}\",")
            append("\"fingerprint\":\"${escape(event.fingerprint)}\",")
            append("\"source_package\":\"${escape(event.sourcePackage)}\",")
            append("\"source_type\":\"notification\",")
            append("\"event_type\":\"${event.eventType.name.lowercase()}\",")
            append("\"parser_version\":\"${escape(event.parserVersion)}\",")
            append("\"parse_status\":\"${event.parseStatus.name.lowercase()}\",")
            append("\"direction\":\"${if (event.direction == FinanceDirection.UNKNOWN) "" else event.direction.name.lowercase()}\",")
            append("\"amount_minor\":${event.amountMinor},")
            append("\"currency\":\"${escape(event.currency)}\",")
            if (event.currency == "JPY") append("\"amount_exponent\":${event.amountExponent ?: "null"},")
            append("\"payment_channel\":\"${escape(event.paymentChannel)}\",")
            append("\"provider_reference\":\"${escape(event.providerReference)}\",")
            append("\"lifecycle_identity\":\"${escape(event.lifecycleIdentity)}\",")
            if (event.financialPhase.isNotBlank() || event.identityReviewReason.isNotBlank() || event.currencyEvidence.isNotBlank() || event.referenceNamespace.isNotBlank()) {
                append("\"lifecycle_operation\":\"${escape(event.lifecycleOperation)}\",")
                append("\"lifecycle_revision\":${event.lifecycleRevision},")
                append("\"financial_phase\":\"${escape(event.financialPhase)}\",")
                append("\"lifecycle_reference\":\"${escape(event.lifecycleReference)}\",")
                append("\"reference_namespace\":\"${escape(event.referenceNamespace)}\",")
                append("\"currency_evidence\":\"${escape(event.currencyEvidence)}\",")
                append("\"identity_review_reason\":\"${escape(event.identityReviewReason)}\",")
            }
            append("\"merchant\":\"${escape(event.merchant)}\",")
            append("\"counterparty\":\"${escape(event.counterparty)}\",")
            append("\"confidence\":${event.confidence},")
            append("\"occurred_at_ms\":${event.occurredAtMs},")
            append("\"received_at_ms\":${event.receivedAtMs}")
            if (event.currencyRolesJson.isNotBlank()) append(",\"currency_roles\":" + uk.thewyj.app.finance.CurrencyDecision.validatedRolesJson(event.currencyRolesJson))
            if (event.currencyReviewRequired) append(",\"currency_review_required\":true,\"currency_decision_source\":\"account_default\"")
            append("}")
        }
    }

    fun ingestPayload(schemaVersion: String, deviceId: String, operationId: String, event: StructuredNotificationEvent): String {
        return """{"schema_version":"$schemaVersion","device_id":"${escape(deviceId)}","operations":[{"operation_id":"${escape(operationId)}","type":"event.ingest","payload":${eventJson(event)}}]}"""
    }

    /**
     * Task 24.1 P0-3: a pending hint for a payment the device recognised but
     * cannot complete. Identity is the structured-event id, so replaying the
     * same capture can never create a second hint server-side.
     */
    fun hintPayload(
        deviceId: String,
        sourceEventId: String,
        sourceType: String,
        sourcePackage: String,
        appLabel: String,
        amountMinor: Long?,
        direction: String,
        merchant: String,
        currency: String,
        confidence: Int,
        recognitionStatus: String,
        reasons: List<String>,
        parserVersion: String,
        providerReference: String = "",
        paymentChannel: String = "",
        lifecycleIdentity: String = "",
        occurredAtMs: Long = 0L,
        amountExponent: Int? = null,
        currencyReviewRequired: Boolean = false,
    ): String {
        val directionValue = if (direction.isBlank() || direction == "UNKNOWN") "" else direction.lowercase()
        val evidence = buildString {
            append("{\"source_type\":\"${escape(sourceType)}\",")
            append("\"confidence\":$confidence,")
            append("\"reasons\":[")
            append(reasons.joinToString(",") { "\"${escape(it)}\"" })
            append("],")
            append("\"parser_version\":\"${escape(parserVersion)}\",")
            append("\"occurred_at_ms\":$occurredAtMs}")
        }
        return buildString {
            append("{\"device_id\":\"${escape(deviceId)}\",\"hints\":[{")
            append("\"source_event_id\":\"${escape(sourceEventId)}\",")
            append("\"source_type\":\"${escape(sourceType)}\",")
            append("\"source_package\":\"${escape(sourcePackage)}\",")
            append("\"provider_reference\":\"${escape(providerReference)}\",")
            append("\"payment_channel\":\"${escape(paymentChannel)}\",")
            append("\"lifecycle_identity\":\"${escape(lifecycleIdentity)}\",")
            append("\"app_label\":\"${escape(appLabel)}\",")
            append("\"amount_minor\":${amountMinor ?: "null"},")
            append("\"direction\":${if (directionValue.isBlank()) "null" else "\"$directionValue\""},")
            append("\"merchant\":\"${escape(merchant)}\",")
            append("\"currency\":\"${escape(currency)}\",")
            if (currency == "JPY" && amountExponent == 0) append("\"amount_exponent\":0,")
            if (currencyReviewRequired) append("\"currency_review_required\":true,\"currency_decision_source\":\"account_default\",")
            append("\"confidence\":$confidence,")
            append("\"recognition_status\":\"${escape(recognitionStatus)}\",")
            append("\"evidence\":$evidence")
            append("}]}")
        }
    }
}

class HttpNotificationIngestTransport(
    private val baseUrl: String,
) : NotificationIngestTransport {
    override fun post(path: String, sessionToken: String, body: String): IngestResponse {
        return request(path, sessionToken) { connection ->
            connection.requestMethod = "POST"
            connection.doOutput = true
            connection.setRequestProperty("Content-Type", "application/json; charset=utf-8")
            connection.outputStream.use { it.write(body.toByteArray(Charsets.UTF_8)) }
        }
    }

    override fun get(path: String, sessionToken: String): IngestResponse {
        return request(path, sessionToken) { connection ->
            connection.requestMethod = "GET"
        }
    }

    private fun request(path: String, sessionToken: String, configure: (HttpURLConnection) -> Unit): IngestResponse {
        return runCatching {
            val connection = URL(baseUrl.trimEnd('/') + path).openConnection() as HttpURLConnection
            try {
                connection.connectTimeout = 15_000
                connection.readTimeout = 20_000
                connection.setRequestProperty("X-Session-Token", sessionToken)
                connection.setRequestProperty("X-Finance-Money-Version", "3")
                configure(connection)
                val status = connection.responseCode
                val stream = if (status in 200..299) connection.inputStream else connection.errorStream
                val responseBody = stream?.bufferedReader(Charsets.UTF_8)?.use { it.readText() } ?: ""
                IngestResponse(status in 200..299, status, responseBody)
            } finally {
                connection.disconnect()
            }
        }.getOrElse {
            IngestResponse(false, 0, "{}")
        }
    }
}

class OfflineNotificationQueue(private val file: File) {
    private val lock = fileLocks.computeIfAbsent(file.canonicalPath) { Any() }

    private fun encode(value: String): String = Base64.getEncoder().encodeToString(value.toByteArray(Charsets.UTF_8))
    private fun decode(value: String): String = String(Base64.getDecoder().decode(value), Charsets.UTF_8)

    fun enqueue(operationId: String, payload: String) {
        enqueueRequest(operationId, INGEST_PATH, payload)
    }

    /** Queues one pending-hint upload (idempotent by operation id). */
    fun enqueueHint(operationId: String, payload: String) {
        synchronized(lock) {
            val entries = readRequestsLocked().toMutableList()
            val index = entries.indexOfFirst { it.operationId == operationId }
            if (index < 0) {
                entries.add(QueuedNotificationRequest(operationId, HINTS_PATH, payload))
            } else {
                val existing = entries[index]
                if (existing.path != HINTS_PATH) return
                val merged = runCatching { mergeHintPayload(existing.body, payload) }.getOrDefault(existing.body)
                if (merged == existing.body) return
                entries[index] = existing.copy(body = merged, attempts = 0, lastError = "")
            }
            writeAllLocked(retainNewest(entries))
        }
    }

    private fun mergeHintPayload(previousBody: String, incomingBody: String): String {
        val previous = JSONObject(previousBody).getJSONArray("hints").getJSONObject(0)
        val incomingEnvelope = JSONObject(incomingBody)
        val incoming = incomingEnvelope.getJSONArray("hints").getJSONObject(0)
        if (previous.optString("source_event_id") != incoming.optString("source_event_id")) return previousBody
        fun known(value: Any?): Boolean {
            val text = value?.toString().orEmpty()
            return value != null && value != JSONObject.NULL && text.isNotBlank() && text != "UNKNOWN"
        }
        for (field in listOf("amount_minor", "direction", "provider_reference", "lifecycle_identity")) {
            val oldValue = previous.opt(field)
            val nextValue = incoming.opt(field)
            if (known(oldValue) && known(nextValue) && oldValue?.toString() != nextValue?.toString()) {
                return previousBody
            }
            if (known(oldValue) && !known(nextValue)) incoming.put(field, oldValue)
        }
        for (field in listOf("merchant", "app_label", "payment_channel")) {
            val oldValue = previous.opt(field)
            if (known(oldValue) && !known(incoming.opt(field))) incoming.put(field, oldValue)
        }
        val oldCurrency = previous.optString("currency")
        val newCurrency = incoming.optString("currency")
        if (oldCurrency.isNotBlank() && oldCurrency != "XXX" && (newCurrency.isBlank() || newCurrency == "XXX")) {
            incoming.put("currency", oldCurrency)
            if (previous.optBoolean("currency_review_required")) {
                incoming.put("currency_review_required", true)
                if (previous.has("currency_decision_source")) {
                    incoming.put("currency_decision_source", previous.optString("currency_decision_source"))
                }
            }
        }
        incoming.put("confidence", maxOf(previous.optInt("confidence"), incoming.optInt("confidence")))
        val statusRank = mapOf("INSUFFICIENT_INFORMATION" to 0, "PAYMENT_LIKELY" to 1, "CONFIRMED_PAYMENT" to 2)
        val oldStatus = previous.optString("recognition_status")
        val newStatus = incoming.optString("recognition_status")
        if ((statusRank[oldStatus] ?: 0) > (statusRank[newStatus] ?: 0)) {
            incoming.put("recognition_status", oldStatus)
        }
        val oldEvidence = previous.optJSONObject("evidence")
        val newEvidence = incoming.optJSONObject("evidence")
        if (oldEvidence != null && newEvidence != null && oldEvidence.optLong("occurred_at_ms") > 0L) {
            val earlier = newEvidence.optLong("occurred_at_ms").takeIf { it > 0L }
                ?.let { minOf(it, oldEvidence.optLong("occurred_at_ms")) }
                ?: oldEvidence.optLong("occurred_at_ms")
            newEvidence.put("occurred_at_ms", earlier)
        }
        return incomingEnvelope.toString()
    }

    fun enqueueRequest(operationId: String, path: String, payload: String) {
        require(path in ALLOWED_PATHS)
        synchronized(lock) {
            val entries = readRequestsLocked().toMutableList()
            if (entries.any { it.operationId == operationId }) return
            entries.add(QueuedNotificationRequest(operationId, path, payload))
            writeAllLocked(retainNewest(entries))
        }
    }

    fun peekAll(): List<Pair<String, String>> {
        synchronized(lock) {
            return readRequestsLocked().map { it.operationId to it.body }
        }
    }

    fun peekRequests(): List<QueuedNotificationRequest> {
        synchronized(lock) {
            return readRequestsLocked()
        }
    }

    /**
     * Records a non-retryable server rejection without deleting the payload.
     * The entry keeps its bytes, reports why it was refused, and is skipped
     * after [MAX_UPLOAD_ATTEMPTS] so a poison payload cannot block the queue.
     */
    fun markRejected(operationId: String, reason: String): QueuedNotificationRequest? {
        synchronized(lock) {
            val entries = readRequestsLocked().toMutableList()
            val index = entries.indexOfFirst { it.operationId == operationId }
            if (index < 0) return null
            val updated = entries[index].copy(
                attempts = entries[index].attempts + 1,
                lastError = reason.take(120),
            )
            entries[index] = updated
            writeAllLocked(entries)
            return updated
        }
    }

    fun remove(operationId: String) {
        synchronized(lock) {
            val remaining = readRequestsLocked().filter { it.operationId != operationId }
            writeAllLocked(remaining)
        }
    }

    fun pendingCount(): Int = synchronized(lock) { readRequestsLocked().size }

    fun retryCurrencyProtocolUpgrades():List<QueuedNotificationRequest> = synchronized(lock) {
        val entries=readRequestsLocked()
        val updated=entries.map { current ->
            if(current.attempts>=MAX_UPLOAD_ATTEMPTS&&current.lastError=="currency_client_upgrade_required"&&current.currencyCapabilityRetry<3)
                current.copy(attempts=0,lastError="",currencyCapabilityRetry=3) else current
        }
        if(updated!=entries)writeAllLocked(updated)
        updated
    }

    fun clearForAccount(accountId: String) {
        synchronized(lock) {
            writeAllLocked(emptyList())
        }
    }

    private fun readRequestsLocked(): List<QueuedNotificationRequest> {
        if (!file.exists()) return emptyList()
        return runCatching { file.readLines(Charsets.UTF_8) }
            .getOrDefault(emptyList())
            .mapNotNull { line ->
                runCatching {
                    val parts = line.split("\t")
                    val operationId = decode(parts[0])
                    val path = if (parts.size <= 2) INGEST_PATH else decode(parts[1])
                    val body = decode(parts[if (parts.size <= 2) 1 else 2])
                    // attempts/lastError are optional trailing columns so
                    // queues written by older builds keep loading.
                    val attempts = parts.getOrNull(3)?.let { decode(it).toIntOrNull() } ?: 0
                    val errorWire = parts.getOrNull(4)?.let { decode(it) }.orEmpty()
                    val metadata=runCatching{JSONObject(errorWire)}.getOrNull()?.takeIf{it.optInt("currency_capability_retry")==3}
                    val lastError=metadata?.optString("reason")?:errorWire
                    require(parts.size in 2..5 && path in ALLOWED_PATHS)
                    QueuedNotificationRequest(operationId, path, body, attempts, lastError,metadata?.optInt("currency_capability_retry")?:0)
                }.getOrNull()
            }
    }

    private fun retainNewest(entries: List<QueuedNotificationRequest>): List<QueuedNotificationRequest> {
        if (entries.size <= MAX_QUEUE_ENTRIES) return entries
        return entries.subList(entries.size - MAX_QUEUE_ENTRIES, entries.size)
    }

    private fun writeAllLocked(entries: List<QueuedNotificationRequest>) {
        file.parentFile?.mkdirs()
        val tmp = File(file.parentFile, file.name + ".tmp")
        val content = entries.joinToString("") {
            encode(it.operationId) + "\t" + encode(it.path) + "\t" + encode(it.body) + "\t" +
                encode(it.attempts.toString()) + "\t" + encode(if(it.currencyCapabilityRetry>0)JSONObject().put("currency_capability_retry",it.currencyCapabilityRetry).put("reason",it.lastError).toString() else it.lastError) + "\n"
        }
        FileOutputStream(tmp).use { output ->
            output.write(content.toByteArray(Charsets.UTF_8))
            output.fd.sync()
        }
        runCatching {
            Files.move(
                tmp.toPath(),
                file.toPath(),
                StandardCopyOption.ATOMIC_MOVE,
                StandardCopyOption.REPLACE_EXISTING,
            )
        }.recoverCatching {
            Files.move(tmp.toPath(), file.toPath(), StandardCopyOption.REPLACE_EXISTING)
        }.recoverCatching {
            tmp.copyTo(file, overwrite = true)
            tmp.delete()
            file.toPath()
        }.getOrThrow()
    }

    companion object {
        private val fileLocks = ConcurrentHashMap<String, Any>()
        const val MAX_QUEUE_ENTRIES = 500
        /** Rejections before a payload is skipped instead of retried forever. */
        const val MAX_UPLOAD_ATTEMPTS = 5
        const val INGEST_PATH = "/api/notification/ingest"
        const val DELETE_PATH = "/api/notification/events/delete"
        /** Unified pending-hint endpoint (Task 24.1 P0-3). */
        const val HINTS_PATH = "/api/notification/hints"
        const val CURRENCY_CONFIRM_PATH = "/api/notification/review/confirm"
        val ALLOWED_PATHS = setOf(INGEST_PATH, DELETE_PATH, HINTS_PATH, CURRENCY_CONFIRM_PATH)
    }
}

object NotificationOfflineQueue {
    fun inDirectory(directory: File, accountId: String): OfflineNotificationQueue {
        val safeAccount = accountId.replace(Regex("""[^A-Za-z0-9._-]"""), "_").take(80)
        return OfflineNotificationQueue(File(directory, "notification-ingest-$safeAccount.queue"))
    }
}
