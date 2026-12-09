package uk.thewyj.app.task36

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.security.MessageDigest

/**
 * Per-account local cache & idempotent offline outbox for Android Cloud Clipboard.
 * Raw sensitive plaintext is never persisted inside the disk cache.
 */
class CloudClipboardLocalStore(private val rootDir: File) {
    constructor(context: Context) : this(File(context.applicationContext.filesDir, "task36_clipboard"))

    private fun ownerSlug(accountId: String): String {
        val digest = MessageDigest.getInstance("SHA-256")
            .digest(accountId.trim().toByteArray(Charsets.UTF_8))
        return digest.joinToString("") { "%02x".format(it) }.take(32)
    }

    private fun cacheFile(accountId: String): File = File(rootDir, "cache_${ownerSlug(accountId)}.json")
    private fun outboxFile(accountId: String): File = File(rootDir, "outbox_${ownerSlug(accountId)}.json")
    private fun tombstonesFile(accountId: String): File = File(rootDir, "tombstones_${ownerSlug(accountId)}.json")

    @Synchronized
    fun loadCachedItems(accountId: String): Pair<List<ClipboardItemRecord>, String> {
        if (accountId.isBlank()) return emptyList<ClipboardItemRecord>() to ""
        val file = cacheFile(accountId)
        if (!file.exists()) return emptyList<ClipboardItemRecord>() to ""
        return runCatching {
            val obj = JSONObject(file.readText(Charsets.UTF_8))
            val cursor = obj.optString("sync_cursor")
            val arr = obj.optJSONArray("items") ?: JSONArray()
            val list = buildList {
                for (i in 0 until arr.length()) {
                    arr.optJSONObject(i)?.let { add(ClipboardItemRecord.fromJson(it)) }
                }
            }
            list to cursor
        }.getOrDefault(emptyList<ClipboardItemRecord>() to "")
    }

    @Synchronized
    fun saveCachedItems(accountId: String, items: List<ClipboardItemRecord>, syncCursor: String) {
        if (accountId.isBlank()) return
        rootDir.mkdirs()
        val bounded = items
            .filter { !it.localOnly && it.state == "active" }
            .take(120)
        val root = JSONObject()
            .put("saved_at", System.currentTimeMillis())
            .put("sync_cursor", syncCursor)
            .put("items", JSONArray().apply { bounded.forEach { put(it.toCacheJson()) } })
        cacheFile(accountId).writeText(root.toString(), Charsets.UTF_8)
    }

    @Synchronized
    fun loadOutbox(accountId: String): List<ClipboardQueuedOp> {
        if (accountId.isBlank()) return emptyList()
        val file = outboxFile(accountId)
        if (!file.exists()) return emptyList()
        return runCatching {
            val arr = JSONArray(file.readText(Charsets.UTF_8))
            buildList {
                for (i in 0 until arr.length()) {
                    arr.optJSONObject(i)?.let { ClipboardQueuedOp.fromJson(it)?.let(::add) }
                }
            }
        }.getOrDefault(emptyList())
    }

    @Synchronized
    fun enqueueOp(accountId: String, op: ClipboardQueuedOp): List<ClipboardQueuedOp> {
        if (accountId.isBlank()) return emptyList()
        // Never persist unconfirmed sensitive strings to disk outbox.
        if (op.isSensitive && !op.confirmSensitive) return loadOutbox(accountId)
        val current = loadOutbox(accountId).filterNot { it.clientOpId == op.clientOpId }
        val next = (listOf(op) + current).take(50)
        saveOutboxList(accountId, next)
        return next
    }

    @Synchronized
    fun updateOpState(accountId: String, clientOpId: String, state: String, error: String = ""): List<ClipboardQueuedOp> {
        val next = loadOutbox(accountId).map {
            if (it.clientOpId == clientOpId) it.copy(state = state, lastError = error) else it
        }
        saveOutboxList(accountId, next)
        return next
    }

    @Synchronized
    fun removeOp(accountId: String, clientOpId: String): List<ClipboardQueuedOp> {
        val next = loadOutbox(accountId).filterNot { it.clientOpId == clientOpId }
        saveOutboxList(accountId, next)
        return next
    }

    @Synchronized
    private fun saveOutboxList(accountId: String, ops: List<ClipboardQueuedOp>) {
        if (accountId.isBlank()) return
        rootDir.mkdirs()
        val arr = JSONArray().apply { ops.forEach { put(it.toJson()) } }
        outboxFile(accountId).writeText(arr.toString(), Charsets.UTF_8)
    }

    @Synchronized
    fun recordTombstone(accountId: String, itemId: String) {
        if (accountId.isBlank() || itemId.isBlank()) return
        val next = (loadTombstones(accountId) + itemId).toList().takeLast(300)
        rootDir.mkdirs()
        tombstonesFile(accountId).writeText(JSONArray(next).toString(), Charsets.UTF_8)
    }

    @Synchronized
    fun loadTombstones(accountId: String): Set<String> {
        if (accountId.isBlank()) return emptySet()
        val file = tombstonesFile(accountId)
        if (!file.exists()) return emptySet()
        return runCatching {
            val arr = JSONArray(file.readText(Charsets.UTF_8))
            buildSet {
                for (i in 0 until arr.length()) {
                    val v = arr.optString(i)
                    if (v.isNotBlank()) add(v)
                }
            }
        }.getOrDefault(emptySet())
    }

    @Synchronized
    fun clearAccountData(accountId: String) {
        if (accountId.isBlank()) return
        runCatching { cacheFile(accountId).delete() }
        runCatching { outboxFile(accountId).delete() }
        runCatching { tombstonesFile(accountId).delete() }
    }

    @Synchronized
    fun clearAll() {
        runCatching {
            if (rootDir.exists()) rootDir.listFiles()?.forEach { it.delete() }
        }
    }
}
