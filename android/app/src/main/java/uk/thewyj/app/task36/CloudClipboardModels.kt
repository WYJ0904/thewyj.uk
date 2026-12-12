package uk.thewyj.app.task36

import android.content.res.Resources
import uk.thewyj.app.R

import org.json.JSONArray
import org.json.JSONObject

data class SensitiveDetectionResult(
    val sensitive: Boolean,
    val reason: String = "",
    val label: String = "",
)

data class ClipboardDevicePref(
    val deviceKey: String,
    val platform: String,
    val deviceLabel: String,
    val syncEnabled: Boolean,
    val autoWriteClipboard: Boolean,
    val current: Boolean,
    val lastSeenAt: String,
) {
    fun toJson(): JSONObject = JSONObject()
        .put("device_key", deviceKey)
        .put("platform", platform)
        .put("device_label", deviceLabel)
        .put("sync_enabled", syncEnabled)
        .put("auto_write_clipboard", autoWriteClipboard)
        .put("current", current)
        .put("last_seen_at", lastSeenAt)

    companion object {
        fun fromJson(obj: JSONObject): ClipboardDevicePref = ClipboardDevicePref(
            deviceKey = obj.optString("device_key"),
            platform = obj.optString("platform", "web"),
            deviceLabel = obj.optString("device_label"),
            syncEnabled = obj.optBoolean("sync_enabled", true),
            autoWriteClipboard = obj.optBoolean("auto_write_clipboard", false),
            current = obj.optBoolean("current", false),
            lastSeenAt = obj.optString("last_seen_at"),
        )
    }
}

data class ClipboardReceiptInfo(
    val deviceId: String,
    val deviceLabel: String,
    val platform: String,
    val receivedAt: String,
    val copiedAt: String,
) {
    fun toJson(): JSONObject = JSONObject()
        .put("device_id", deviceId)
        .put("device_label", deviceLabel)
        .put("platform", platform)
        .put("received_at", receivedAt)
        .put("copied_at", copiedAt)

    companion object {
        fun fromJson(obj: JSONObject): ClipboardReceiptInfo = ClipboardReceiptInfo(
            deviceId = obj.optString("device_id"),
            deviceLabel = obj.optString("device_label"),
            platform = obj.optString("platform", "web"),
            receivedAt = obj.optString("received_at"),
            copiedAt = obj.optString("copied_at"),
        )
    }
}

data class ClipboardItemRecord(
    val id: String,
    val itemType: String,
    val contentText: String,
    val contentPreview: String,
    val contentMasked: Boolean,
    val isSensitive: Boolean,
    val sensitiveReason: String,
    val normalizedUrl: String,
    val linkHost: String,
    val charCount: Int,
    val byteSize: Long,
    val contentSha256: String,
    val isFavorite: Boolean,
    val favoriteUpdatedAt: String,
    val sourceDeviceId: String,
    val sourceDeviceLabel: String,
    val sourcePlatform: String,
    val sourceApp: String,
    val attachmentFileId: String,
    val imageMime: String,
    val imageName: String,
    val imageWidth: Int,
    val imageHeight: Int,
    val state: String,
    val syncRevision: Long,
    val clientOpId: String,
    val createdAt: String,
    val updatedAt: String,
    val expiresAt: String,
    val syncStatus: String,
    val syncLabel: String,
    val receipts: List<ClipboardReceiptInfo> = emptyList(),
    val localOnly: Boolean = false,
    val localState: String = "",
    val deliveredDeviceCount: Int? = null,
    val copiedDeviceCount: Int? = null,
) {
    fun toCacheJson(): JSONObject = JSONObject()
        .put("id", id)
        .put("item_type", itemType)
        // Never persist revealed sensitive plaintext in local cache.
        .put("content_text", if (isSensitive) "" else contentText)
        .put("content_preview", if (isSensitive) "[已隐藏疑似敏感内容，按需联网查看]" else contentPreview)
        .put("content_masked", isSensitive || contentMasked)
        .put("is_sensitive", isSensitive)
        .put("sensitive_reason", sensitiveReason)
        .put("normalized_url", if (isSensitive) "" else normalizedUrl)
        .put("link_host", if (isSensitive) "" else linkHost)
        .put("char_count", charCount)
        .put("byte_size", byteSize)
        .put("content_sha256", contentSha256)
        .put("is_favorite", isFavorite)
        .put("favorite_updated_at", favoriteUpdatedAt)
        .put("source_device_id", sourceDeviceId)
        .put("source_device_label", sourceDeviceLabel)
        .put("source_platform", sourcePlatform)
        .put("source_app", sourceApp)
        .put("attachment_file_id", attachmentFileId)
        .put("image_mime", imageMime)
        .put("image_name", imageName)
        .put("image_width", imageWidth)
        .put("image_height", imageHeight)
        .put("state", state)
        .put("sync_revision", syncRevision)
        .put("client_op_id", clientOpId)
        .put("created_at", createdAt)
        .put("updated_at", updatedAt)
        .put("expires_at", expiresAt)
        .put("sync_status", syncStatus)
        .put("sync_label", syncLabel)
        .putOpt("delivered_device_count", deliveredDeviceCount)
        .putOpt("copied_device_count", copiedDeviceCount)
        .put("receipts", JSONArray().apply { receipts.forEach { put(it.toJson()) } })

    companion object {
        fun fromJson(obj: JSONObject): ClipboardItemRecord {
            val receiptArr = obj.optJSONArray("receipts") ?: JSONArray()
            val receipts = buildList {
                for (i in 0 until receiptArr.length()) {
                    receiptArr.optJSONObject(i)?.let { add(ClipboardReceiptInfo.fromJson(it)) }
                }
            }
            return ClipboardItemRecord(
                id = obj.optString("id"),
                itemType = obj.optString("item_type", "text"),
                contentText = obj.optString("content_text"),
                contentPreview = obj.optString("content_preview"),
                contentMasked = obj.optBoolean("content_masked", false),
                isSensitive = obj.optBoolean("is_sensitive", false),
                sensitiveReason = obj.optString("sensitive_reason"),
                normalizedUrl = obj.optString("normalized_url"),
                linkHost = obj.optString("link_host"),
                charCount = obj.optInt("char_count", 0),
                byteSize = obj.optLong("byte_size", 0L),
                contentSha256 = obj.optString("content_sha256"),
                isFavorite = obj.optBoolean("is_favorite", false),
                favoriteUpdatedAt = obj.optString("favorite_updated_at"),
                sourceDeviceId = obj.optString("source_device_id"),
                sourceDeviceLabel = obj.optString("source_device_label"),
                sourcePlatform = obj.optString("source_platform", "web"),
                sourceApp = obj.optString("source_app"),
                attachmentFileId = obj.optString("attachment_file_id"),
                imageMime = obj.optString("image_mime"),
                imageName = obj.optString("image_name"),
                imageWidth = obj.optInt("image_width", 0),
                imageHeight = obj.optInt("image_height", 0),
                state = obj.optString("state", "active"),
                syncRevision = obj.optLong("sync_revision", 1L),
                clientOpId = obj.optString("client_op_id"),
                createdAt = obj.optString("created_at"),
                updatedAt = obj.optString("updated_at"),
                expiresAt = obj.optString("expires_at"),
                syncStatus = obj.optString("sync_status", "synced_to_cloud"),
                syncLabel = obj.optString("sync_label", "已同步至云端"),
                receipts = receipts,
                deliveredDeviceCount = obj.optInt("delivered_device_count", -1).takeIf { it >= 0 },
                copiedDeviceCount = obj.optInt("copied_device_count", -1).takeIf { it >= 0 },
            )
        }
    }
}

data class ClipboardCounts(
    val all: Int = 0,
    val text: Int = 0,
    val link: Int = 0,
    val image: Int = 0,
    val favorite: Int = 0,
) {
    companion object {
        fun fromJson(obj: JSONObject?): ClipboardCounts = if (obj == null) ClipboardCounts() else ClipboardCounts(
            all = obj.optInt("all", 0),
            text = obj.optInt("text", 0),
            link = obj.optInt("link", 0),
            image = obj.optInt("image", 0),
            favorite = obj.optInt("favorite", 0),
        )
    }
}

data class ClipboardCapabilitiesPayload(
    val schemaReady: Boolean,
    val currentDevice: ClipboardDevicePref?,
    val devices: List<ClipboardDevicePref>,
    val maxTextBytes: Int,
    val maxImageBytes: Long,
)

data class ClipboardListResponse(
    val items: List<ClipboardItemRecord>,
    val tombstoneIds: Set<String>,
    val counts: ClipboardCounts,
    val hasMore: Boolean,
    val nextOffset: Int,
    val syncCursor: String,
)

data class ClipboardQueuedOp(
    val clientOpId: String,
    val itemType: String,
    val contentText: String,
    val sourceApp: String,
    val isSensitive: Boolean,
    val confirmSensitive: Boolean,
    val state: String, // queued | syncing | failed
    val lastError: String = "",
    val createdAtIso: String,
) {
    fun toJson(): JSONObject = JSONObject()
        .put("client_op_id", clientOpId)
        .put("item_type", itemType)
        .put("content_text", contentText)
        .put("source_app", sourceApp)
        .put("is_sensitive", isSensitive)
        .put("confirm_sensitive", confirmSensitive)
        .put("state", state)
        .put("last_error", lastError)
        .put("created_at", createdAtIso)

    companion object {
        fun fromJson(obj: JSONObject): ClipboardQueuedOp? {
            val opId = obj.optString("client_op_id").trim()
            if (opId.isBlank()) return null
            return ClipboardQueuedOp(
                clientOpId = opId,
                itemType = obj.optString("item_type", "auto"),
                contentText = obj.optString("content_text"),
                sourceApp = obj.optString("source_app"),
                isSensitive = obj.optBoolean("is_sensitive", false),
                confirmSensitive = obj.optBoolean("confirm_sensitive", false),
                state = obj.optString("state", "queued"),
                lastError = obj.optString("last_error"),
                createdAtIso = obj.optString("created_at"),
            )
        }
    }
}

data class PendingSharePayload(
    val id: String,
    val itemType: String, // text | image
    val text: String = "",
    val imageUriString: String = "",
    val imageMime: String = "",
    val imageName: String = "",
    val sourceApp: String = "android_share",
    val receivedAtMs: Long = System.currentTimeMillis(),
)

object ClipboardDisplayFormatters {
    fun statusBadge(item: ClipboardItemRecord, resources: Resources): String = when {
        item.localOnly && item.localState == "syncing" -> resources.getString(R.string.syncing)
        item.localOnly && item.localState == "failed" -> resources.getString(R.string.sync_failed)
        item.localOnly -> resources.getString(R.string.waiting_upload)
        item.syncStatus == "recalled" -> resources.getString(R.string.clip_recalled)
        item.syncStatus == "deleted" -> resources.getString(R.string.clip_deleted)
        item.syncStatus == "expired" -> resources.getString(R.string.clip_expired)
        item.syncStatus == "synced_to_cloud" -> resources.getString(R.string.clip_cloud)
        item.syncStatus == "copied_on_target" && item.copiedDeviceCount != null ->
            resources.getString(R.string.clip_copied, item.copiedDeviceCount)
        item.syncStatus == "delivered_to_device" && item.deliveredDeviceCount != null ->
            resources.getString(R.string.clip_delivered, item.deliveredDeviceCount)
        else -> item.syncLabel.ifBlank { resources.getString(R.string.clip_cloud) }
    }

    fun reason(result: SensitiveDetectionResult, resources: Resources): String = when (result.reason) {
        "system_sensitive" -> resources.getString(R.string.clip_reason_system)
        "private_key" -> resources.getString(R.string.clip_reason_private)
        "api_key" -> resources.getString(R.string.clip_reason_api)
        "bearer_token" -> resources.getString(R.string.clip_reason_bearer)
        "credential_pair" -> resources.getString(R.string.clip_reason_pair)
        "recovery_code" -> resources.getString(R.string.clip_reason_recovery)
        "otp_code" -> resources.getString(R.string.clip_reason_otp)
        else -> result.label
    }

    fun formatBytes(bytes: Long): String = when {
        bytes <= 0L -> "0 B"
        bytes < 1024L -> "$bytes B"
        bytes < 1024L * 1024L -> String.format("%.1f KB", bytes / 1024.0)
        else -> String.format("%.2f MB", bytes / (1024.0 * 1024.0))
    }
}
