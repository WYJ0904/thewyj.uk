package uk.thewyj.app.task36

import android.content.Context
import android.os.Build
import org.json.JSONArray
import org.json.JSONObject
import uk.thewyj.app.BuildConfig
import uk.thewyj.app.core.auth.SecureCredentialStore
import uk.thewyj.app.core.network.ApiCall
import uk.thewyj.app.core.network.ApiFailureKind
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URI
import java.net.URL
import java.net.URLEncoder
import java.security.MessageDigest

class CloudClipboardApiClient(
    private val baseUrl: String = BuildConfig.THEWYJ_BASE_URL.trimEnd('/'),
    private val tokenProvider: () -> String?,
    private val userAgent: String = "thewyj-android/${BuildConfig.VERSION_NAME} Android/${Build.VERSION.SDK_INT}",
) {
    constructor(context: Context) : this(
        baseUrl = BuildConfig.THEWYJ_BASE_URL.trimEnd('/'),
        tokenProvider = { readActiveToken(context.applicationContext) },
    )

    private val origin: String = URI(baseUrl).let {
        "${it.scheme}://${it.host}${if (it.port > 0) ":${it.port}" else ""}"
    }

    fun fetchCapabilities(): ApiCall<ClipboardCapabilitiesPayload> {
        return requestJson("GET", "/api/clipboard/capabilities", null).map { payload ->
            val current = payload.optJSONObject("current_device")?.let { ClipboardDevicePref.fromJson(it) }
            val devArr = payload.optJSONArray("devices") ?: JSONArray()
            val devices = buildList {
                for (i in 0 until devArr.length()) {
                    devArr.optJSONObject(i)?.let { add(ClipboardDevicePref.fromJson(it)) }
                }
            }
            val limits = payload.optJSONObject("limits") ?: JSONObject()
            ClipboardCapabilitiesPayload(
                schemaReady = payload.optBoolean("schema_ready", true),
                currentDevice = current,
                devices = devices,
                maxTextBytes = limits.optInt("max_text_bytes", 102_400),
                maxImageBytes = limits.optLong("max_image_bytes", 10L * 1024L * 1024L),
            )
        }
    }

    fun listItems(
        limit: Int = 40,
        offset: Int = 0,
        range: String = "all",
        query: String = "",
        since: String = "",
    ): ApiCall<ClipboardListResponse> {
        val qs = buildList {
            add("limit=${limit.coerceIn(1, 100)}")
            add("offset=${offset.coerceAtLeast(0)}")
            if (range != "all" && range.isNotBlank()) add("range=${encodeParam(range)}")
            if (query.isNotBlank()) add("q=${encodeParam(query.trim())}")
            if (since.isNotBlank() && query.isBlank() && offset == 0) add("since=${encodeParam(since)}")
        }.joinToString("&")
        return requestJson("GET", "/api/clipboard/items?$qs", null).map { payload ->
            val itemArr = payload.optJSONArray("items") ?: JSONArray()
            val items = buildList {
                for (i in 0 until itemArr.length()) {
                    itemArr.optJSONObject(i)?.let { add(ClipboardItemRecord.fromJson(it)) }
                }
            }
            val tombArr = payload.optJSONArray("tombstones") ?: JSONArray()
            val tombIds = buildSet {
                for (i in 0 until tombArr.length()) {
                    tombArr.optJSONObject(i)?.optString("item_id")?.takeIf(String::isNotBlank)?.let(::add)
                }
            }
            ClipboardListResponse(
                items = items,
                tombstoneIds = tombIds,
                counts = ClipboardCounts.fromJson(payload.optJSONObject("counts")),
                hasMore = payload.optBoolean("has_more", false),
                nextOffset = payload.optInt("next_offset", 0),
                syncCursor = payload.optString("sync_cursor"),
            )
        }
    }

    fun getItemDetail(id: String, reveal: Boolean = true): ApiCall<ClipboardItemRecord> {
        val path = "/api/clipboard/items/${encodeParam(id)}${if (reveal) "?reveal=1" else ""}"
        return requestJson("GET", path, null).map { payload ->
            ClipboardItemRecord.fromJson(payload.getJSONObject("item"))
        }
    }

    fun createTextItem(
        contentText: String,
        clientOpId: String,
        sourceApp: String = "",
        isSensitive: Boolean = false,
        sensitiveReason: String = "",
        confirmSensitive: Boolean = false,
    ): ApiCall<ClipboardItemRecord> {
        val body = JSONObject()
            .put("item_type", "auto")
            .put("content_text", contentText)
            .put("client_op_id", clientOpId)
            .put("source_platform", "android")
            .put("source_app", sourceApp)
        if (isSensitive) {
            body.put("is_sensitive", true)
            body.put("sensitive_reason", sensitiveReason)
            body.put("confirm_sensitive", confirmSensitive)
        }
        return requestJson(
            method = "POST",
            path = "/api/clipboard/items",
            body = body,
            extraHeaders = mapOf("X-Idempotency-Key" to clientOpId),
        ).map { payload -> ClipboardItemRecord.fromJson(payload.getJSONObject("item")) }
    }

    fun uploadImageAndCreateItem(
        bytes: ByteArray,
        fileName: String,
        mimeType: String,
        width: Int,
        height: Int,
        caption: String,
        clientOpId: String,
        sourceApp: String = "android_share",
    ): ApiCall<ClipboardItemRecord> {
        val initBody = JSONObject()
            .put("file_name", fileName.ifBlank { "clipboard-image.png" }.take(120))
            .put("mime_type", mimeType)
            .put("size_bytes", bytes.size)
            .put("idempotency_key", "${clientOpId}_img")
        val initRes = requestJson("POST", "/api/clipboard/images/init", initBody)
        if (initRes is ApiCall.Failure) return initRes
        val uploadObj = (initRes as ApiCall.Success).value.optJSONObject("upload")
            ?: return ApiCall.Failure("invalid_upload_init", "图片上传会话初始化失败", ApiFailureKind.RETRYABLE)
        val fileId = uploadObj.optString("file_id")
        val partTemplate = uploadObj.optString("part_url")
        if (fileId.isBlank() || partTemplate.isBlank()) {
            return ApiCall.Failure("invalid_upload_init", "图片上传地址缺失", ApiFailureKind.RETRYABLE)
        }
        val partPath = partTemplate.replace("{part_number}", "1")
        val partSha256 = sha256Hex(bytes)
        val putRes = putBinaryPart(partPath, bytes, partSha256)
        if (putRes is ApiCall.Failure) return putRes
        val completeRes = requestJson(
            "POST",
            "/api/clipboard/images/${encodeParam(fileId)}/complete",
            JSONObject(),
        )
        if (completeRes is ApiCall.Failure) return completeRes
        val createBody = JSONObject()
            .put("item_type", "image")
            .put("attachment_file_id", fileId)
            .put("image_width", width)
            .put("image_height", height)
            .put("caption", caption.take(500))
            .put("client_op_id", clientOpId)
            .put("source_platform", "android")
            .put("source_app", sourceApp)
        return requestJson(
            method = "POST",
            path = "/api/clipboard/items",
            body = createBody,
            extraHeaders = mapOf("X-Idempotency-Key" to clientOpId),
        ).map { payload -> ClipboardItemRecord.fromJson(payload.getJSONObject("item")) }
    }

    fun downloadImageBytes(fileId: String): ApiCall<ByteArray> {
        val authRes = requestJson(
            "POST",
            "/api/clipboard/images/${encodeParam(fileId)}/authorize",
            JSONObject(),
        )
        if (authRes is ApiCall.Failure) return authRes
        val urlPath = (authRes as ApiCall.Success).value
            .optJSONObject("download")
            ?.optString("url")
            .orEmpty()
        if (urlPath.isBlank()) {
            return ApiCall.Failure("missing_download_url", "图片下载授权地址无效", ApiFailureKind.RETRYABLE)
        }
        return getBinary(urlPath)
    }

    fun toggleFavorite(id: String, favorite: Boolean): ApiCall<ClipboardItemRecord> {
        val body = JSONObject().put("favorite", favorite)
        return requestJson("POST", "/api/clipboard/items/${encodeParam(id)}/favorite", body)
            .map { ClipboardItemRecord.fromJson(it.getJSONObject("item")) }
    }

    fun recallItem(id: String): ApiCall<Unit> =
        requestJson("POST", "/api/clipboard/items/${encodeParam(id)}/recall", JSONObject()).map { Unit }

    fun deleteItem(id: String): ApiCall<Unit> =
        requestJson("POST", "/api/clipboard/items/${encodeParam(id)}/delete", JSONObject()).map { Unit }

    fun ackReceipts(itemIds: List<String>, event: String = "received"): ApiCall<Unit> {
        if (itemIds.isEmpty()) return ApiCall.Success(Unit)
        val body = JSONObject()
            .put("item_ids", JSONArray(itemIds.take(30)))
            .put("event", event)
        return requestJson("POST", "/api/clipboard/receipts/ack", body).map { Unit }
    }

    fun clearHistory(includeFavorites: Boolean = false): ApiCall<Int> {
        val body = JSONObject().put("include_favorites", includeFavorites)
        return requestJson("POST", "/api/clipboard/clear", body)
            .map { it.optInt("cleared_count", 0) }
    }

    fun updateDevicePreference(
        deviceKey: String,
        syncEnabled: Boolean? = null,
        autoWriteClipboard: Boolean? = null,
    ): ApiCall<ClipboardDevicePref> {
        val body = JSONObject().put("device_key", deviceKey)
        if (syncEnabled != null) body.put("sync_enabled", syncEnabled)
        if (autoWriteClipboard != null) body.put("auto_write_clipboard", autoWriteClipboard)
        return requestJson("POST", "/api/clipboard/devices/preferences", body)
            .map { ClipboardDevicePref.fromJson(it.getJSONObject("device")) }
    }

    internal fun resolveTargetUrl(pathOrUrl: String): String =
        if (pathOrUrl.startsWith("https://") || pathOrUrl.startsWith("http://")) {
            pathOrUrl
        } else {
            baseUrl + (if (pathOrUrl.startsWith("/")) pathOrUrl else "/$pathOrUrl")
        }

    private fun requestJson(
        method: String,
        path: String,
        body: JSONObject?,
        extraHeaders: Map<String, String> = emptyMap(),
    ): ApiCall<JSONObject> {
        val token = tokenProvider()
            ?: return ApiCall.Failure("authentication_required", "登录会话未就绪", ApiFailureKind.AUTHENTICATION, 401)
        val connection = URL(resolveTargetUrl(path)).openConnection() as HttpURLConnection
        return try {
            connection.requestMethod = method
            connection.connectTimeout = 12_000
            connection.readTimeout = 20_000
            connection.setRequestProperty("Accept", "application/json")
            connection.setRequestProperty("X-Session-Token", token)
            connection.setRequestProperty("User-Agent", userAgent)
            connection.setRequestProperty("Origin", origin)
            extraHeaders.forEach { (k, v) -> connection.setRequestProperty(k, v) }
            if (body != null) {
                connection.setRequestProperty("Content-Type", "application/json; charset=utf-8")
                val bytes = body.toString().toByteArray(Charsets.UTF_8)
                connection.doOutput = true
                connection.setFixedLengthStreamingMode(bytes.size)
                connection.outputStream.use { it.write(bytes) }
            }
            val status = connection.responseCode
            val stream = if (status in 200..299) connection.inputStream else connection.errorStream
            val text = stream?.bufferedReader(Charsets.UTF_8)?.use { it.readText() }.orEmpty()
            val payload = runCatching { JSONObject(text) }.getOrElse { JSONObject() }
            if (status in 200..299) {
                ApiCall.Success(payload)
            } else {
                parseFailure(status, payload)
            }
        } catch (_: IOException) {
            ApiCall.Failure("network_unavailable", "网络连接暂时不可用，内容将保留在本地队列", ApiFailureKind.RETRYABLE)
        } catch (_: Exception) {
            ApiCall.Failure("invalid_server_response", "云剪贴板响应暂时无法解析", ApiFailureKind.RETRYABLE)
        } finally {
            connection.disconnect()
        }
    }

    private fun putBinaryPart(pathOrUrl: String, bytes: ByteArray, sha256: String): ApiCall<Unit> {
        val token = tokenProvider()
            ?: return ApiCall.Failure("authentication_required", "登录会话未就绪", ApiFailureKind.AUTHENTICATION, 401)
        val connection = URL(resolveTargetUrl(pathOrUrl)).openConnection() as HttpURLConnection
        return try {
            connection.requestMethod = "PUT"
            connection.connectTimeout = 15_000
            connection.readTimeout = 30_000
            connection.setRequestProperty("X-Session-Token", token)
            connection.setRequestProperty("User-Agent", userAgent)
            connection.setRequestProperty("Origin", origin)
            connection.setRequestProperty("Content-Type", "application/octet-stream")
            connection.setRequestProperty("X-Part-Sha256", sha256)
            connection.doOutput = true
            connection.setFixedLengthStreamingMode(bytes.size)
            connection.outputStream.use { it.write(bytes) }
            val status = connection.responseCode
            if (status in 200..299) {
                ApiCall.Success(Unit)
            } else {
                val errText = connection.errorStream?.bufferedReader(Charsets.UTF_8)?.use { it.readText() }.orEmpty()
                val errJson = runCatching { JSONObject(errText) }.getOrElse { JSONObject() }
                parseFailure(status, errJson)
            }
        } catch (_: IOException) {
            ApiCall.Failure("network_unavailable", "图片分片上传网络中断，请稍后重试", ApiFailureKind.RETRYABLE)
        } finally {
            connection.disconnect()
        }
    }

    private fun getBinary(pathOrUrl: String): ApiCall<ByteArray> {
        val token = tokenProvider()
            ?: return ApiCall.Failure("authentication_required", "登录会话未就绪", ApiFailureKind.AUTHENTICATION, 401)
        val target = resolveTargetUrl(pathOrUrl)
        val parsed = runCatching { URI(target) }.getOrNull()
        val expectedOrigin = URI(origin)
        if (parsed == null || !parsed.host.equals(expectedOrigin.host, ignoreCase = true)) {
            return ApiCall.Failure("invalid_download_origin", "图片下载地址域名校验未通过", ApiFailureKind.VALIDATION)
        }
        val connection = URL(target).openConnection() as HttpURLConnection
        return try {
            connection.requestMethod = "GET"
            connection.connectTimeout = 15_000
            connection.readTimeout = 30_000
            connection.setRequestProperty("X-Session-Token", token)
            connection.setRequestProperty("User-Agent", userAgent)
            val status = connection.responseCode
            if (status in 200..299) {
                val data = connection.inputStream.use { it.readBytes() }
                ApiCall.Success(data)
            } else {
                val errText = connection.errorStream?.bufferedReader(Charsets.UTF_8)?.use { it.readText() }.orEmpty()
                val errJson = runCatching { JSONObject(errText) }.getOrElse { JSONObject() }
                parseFailure(status, errJson)
            }
        } catch (_: IOException) {
            ApiCall.Failure("network_unavailable", "图片下载失败，请检查网络连接", ApiFailureKind.RETRYABLE)
        } finally {
            connection.disconnect()
        }
    }

    private fun parseFailure(status: Int, payload: JSONObject): ApiCall.Failure {
        val errObj = payload.optJSONObject("error")
        val code = errObj?.optString("code")?.takeIf(String::isNotBlank)
            ?: payload.optString("code", "http_$status")
        val message = errObj?.optString("message")?.takeIf(String::isNotBlank)
            ?: payload.optString("message")?.takeIf(String::isNotBlank)
            ?: payload.optString("error")?.takeIf(String::isNotBlank)
            ?: "请求未完成 ($status)"
        val kind = when {
            status == 401 -> ApiFailureKind.AUTHENTICATION
            status == 408 || status == 429 || status >= 500 || payload.optBoolean("retryable", false) -> ApiFailureKind.RETRYABLE
            else -> ApiFailureKind.VALIDATION
        }
        return ApiCall.Failure(code, message, kind, status)
    }

    private fun encodeParam(v: String): String = URLEncoder.encode(v, "UTF-8")

    private fun sha256Hex(bytes: ByteArray): String =
        MessageDigest.getInstance("SHA-256").digest(bytes).joinToString("") { "%02x".format(it) }

    private inline fun <T, R> ApiCall<T>.map(transform: (T) -> R): ApiCall<R> = when (this) {
        is ApiCall.Success -> kotlin.runCatching { ApiCall.Success(transform(value)) }.getOrElse {
            ApiCall.Failure("invalid_server_response", "云剪贴板数据格式不完整", ApiFailureKind.RETRYABLE)
        }
        is ApiCall.Failure -> this
    }

    companion object {
        private fun readActiveToken(appContext: Context): String? =
            kotlin.runCatching { SecureCredentialStore(appContext).loadActive()?.accessToken }
                .getOrNull()
                ?.takeIf(String::isNotBlank)
    }
}
