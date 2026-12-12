package uk.thewyj.app.task36

import uk.thewyj.app.R
import android.content.ClipData
import android.content.ClipboardManager
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.graphics.BitmapFactory
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.provider.OpenableColumns
import androidx.core.content.FileProvider
import java.io.File
import java.util.UUID

data class StagedClipboardImage(
    val bytes: ByteArray,
    val fileName: String,
    val mimeType: String,
    val width: Int,
    val height: Int,
)

object CloudClipboardPlatformBridge {
    private val ALLOWED_MIMES = setOf("image/png", "image/jpeg", "image/webp", "image/gif")
    private const val MAX_IMAGE_BYTES = 10 * 1024 * 1024

    fun readForegroundClipboard(context: Context): Pair<String, Boolean>? {
        val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager ?: return null
        val clip = cm.primaryClip ?: return null
        if (clip.itemCount <= 0) return null
        val text = clip.getItemAt(0)?.coerceToText(context)?.toString().orEmpty()
        if (text.isBlank()) return null
        val markedSensitive = SensitiveClipboardDetector.isClipMarkedSensitive(clip.description)
        return text to markedSensitive
    }

    fun copyPlainText(context: Context, label: String, text: String): Boolean = runCatching {
        val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager ?: return false
        cm.setPrimaryClip(ClipData.newPlainText(label, text))
        true
    }.getOrDefault(false)

    fun readImageFromUri(context: Context, uri: Uri, resources: android.content.res.Resources = context.resources): Result<StagedClipboardImage> = runCatching {
        val resolver = context.contentResolver
        val rawMime = resolver.getType(uri)?.lowercase()?.substringBefore(';')?.trim().orEmpty()
        val displayName = resolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { c ->
            if (c.moveToFirst()) c.getString(0) else null
        }.orEmpty().ifBlank { "clipboard-image" }
        val mime = when {
            rawMime in ALLOWED_MIMES -> rawMime
            displayName.endsWith(".png", true) -> "image/png"
            displayName.endsWith(".jpg", true) || displayName.endsWith(".jpeg", true) -> "image/jpeg"
            displayName.endsWith(".webp", true) -> "image/webp"
            displayName.endsWith(".gif", true) -> "image/gif"
            else -> throw IllegalArgumentException(resources.getString(R.string.clip_format))
        }
        val bytes = resolver.openInputStream(uri)?.use { input ->
            val buf = input.readBytes()
            if (buf.size > MAX_IMAGE_BYTES) {
                throw IllegalArgumentException(resources.getString(R.string.clip_size))
            }
            buf
        } ?: throw IllegalStateException(resources.getString(R.string.clip_read))
        if (bytes.isEmpty()) throw IllegalArgumentException(resources.getString(R.string.clip_image_empty))
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeByteArray(bytes, 0, bytes.size, bounds)
        val normalizedName = if (displayName.contains('.')) displayName else "$displayName.${mime.substringAfter('/')}"
        StagedClipboardImage(
            bytes = bytes,
            fileName = normalizedName.take(120),
            mimeType = mime,
            width = bounds.outWidth.coerceAtLeast(0),
            height = bounds.outHeight.coerceAtLeast(0),
        )
    }

    fun writeCacheImageAndUri(context: Context, bytes: ByteArray, fileName: String, mimeType: String): Uri? = runCatching {
        val dir = File(context.cacheDir, "clipboard_images").apply { mkdirs() }
        // Keep cache bounded to recent images.
        dir.listFiles()?.sortedByDescending { it.lastModified() }?.drop(20)?.forEach { it.delete() }
        val ext = when (mimeType.lowercase()) {
            "image/jpeg" -> "jpg"
            "image/webp" -> "webp"
            "image/gif" -> "gif"
            else -> "png"
        }
        val cleanName = fileName.replace(Regex("[^A-Za-z0-9._-]"), "_").ifBlank { "clip" }.take(64)
        val outFile = File(dir, "${System.currentTimeMillis()}_${cleanName.substringBeforeLast('.')}.$ext")
        outFile.writeBytes(bytes)
        FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", outFile)
    }.getOrNull()

    fun copyImageUriToClipboard(context: Context, uri: Uri): Boolean = runCatching {
        val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager ?: return false
        cm.setPrimaryClip(ClipData.newUri(context.contentResolver, "Aeris Cloud Clipboard", uri))
        true
    }.getOrDefault(false)

    fun saveImageToDownloads(context: Context, bytes: ByteArray, fileName: String, mimeType: String, resources: android.content.res.Resources = context.resources): Result<String> = runCatching {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val values = ContentValues().apply {
                put(MediaStore.MediaColumns.DISPLAY_NAME, fileName.ifBlank { "aeris-clip-${System.currentTimeMillis()}.png" })
                put(MediaStore.MediaColumns.MIME_TYPE, mimeType.ifBlank { "image/png" })
                put(MediaStore.MediaColumns.RELATIVE_PATH, "${Environment.DIRECTORY_PICTURES}/Aeris")
                put(MediaStore.MediaColumns.IS_PENDING, 1)
            }
            val resolver = context.contentResolver
            val uri = resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values)
                ?: throw IllegalStateException(resources.getString(R.string.clip_destination))
            try {
                resolver.openOutputStream(uri)?.use { it.write(bytes) } ?: throw IllegalStateException(resources.getString(R.string.clip_write))
                values.clear()
                values.put(MediaStore.MediaColumns.IS_PENDING, 0)
                resolver.update(uri, values, null, null)
            } catch (e: Throwable) {
                resolver.delete(uri, null, null)
                throw e
            }
            "Pictures/Aeris/$fileName"
        } else {
            val outFile = File(
                context.getExternalFilesDir(Environment.DIRECTORY_PICTURES) ?: context.filesDir,
                fileName.ifBlank { "aeris-clip-${System.currentTimeMillis()}.png" },
            )
            outFile.parentFile?.mkdirs()
            outFile.writeBytes(bytes)
            outFile.absolutePath
        }
    }

    fun launchSystemShareImage(context: Context, uri: Uri, mimeType: String, resources: android.content.res.Resources = context.resources): Boolean = runCatching {
        val intent = Intent(Intent.ACTION_SEND).apply {
            type = mimeType.ifBlank { "image/*" }
            putExtra(Intent.EXTRA_STREAM, uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        val chooser = Intent.createChooser(intent, resources.getString(R.string.clip_image_share)).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(chooser)
        true
    }.getOrDefault(false)

    fun extractSharePayloads(intent: Intent?): List<PendingSharePayload> {
        if (intent == null) return emptyList()
        val action = intent.action.orEmpty()
        if (action != Intent.ACTION_SEND && action != Intent.ACTION_SEND_MULTIPLE) return emptyList()
        val type = intent.type.orEmpty().lowercase()
        val sourceApp = intent.getStringExtra(Intent.EXTRA_PACKAGE_NAME).orEmpty().ifBlank { "android_share" }

        if (action == Intent.ACTION_SEND) {
            if (type.startsWith("image/")) {
                val streamUri: Uri? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    intent.getParcelableExtra(Intent.EXTRA_STREAM, Uri::class.java)
                } else {
                    @Suppress("DEPRECATION")
                    intent.getParcelableExtra(Intent.EXTRA_STREAM)
                }
                if (streamUri != null) {
                    return listOf(
                        PendingSharePayload(
                            id = "share_${UUID.randomUUID()}",
                            itemType = "image",
                            imageUriString = streamUri.toString(),
                            imageMime = type,
                            sourceApp = sourceApp,
                        ),
                    )
                }
            }
            val sharedText = listOfNotNull(
                intent.getStringExtra(Intent.EXTRA_SUBJECT)?.takeIf(String::isNotBlank),
                intent.getCharSequenceExtra(Intent.EXTRA_TEXT)?.toString()?.takeIf(String::isNotBlank),
            ).distinct().joinToString("\n")
            if (sharedText.isNotBlank()) {
                return listOf(
                    PendingSharePayload(
                        id = "share_${UUID.randomUUID()}",
                        itemType = "text",
                        text = sharedText,
                        sourceApp = sourceApp,
                    ),
                )
            }
            return emptyList()
        }

        // ACTION_SEND_MULTIPLE
        val uris: ArrayList<Uri>? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM, Uri::class.java)
        } else {
            @Suppress("DEPRECATION")
            intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM)
        }
        if (!uris.isNullOrEmpty() && type.startsWith("image/")) {
            return uris.take(5).map { uri ->
                PendingSharePayload(
                    id = "share_${UUID.randomUUID()}",
                    itemType = "image",
                    imageUriString = uri.toString(),
                    imageMime = type,
                    sourceApp = sourceApp,
                )
            }
        }
        val texts = intent.getCharSequenceArrayListExtra(Intent.EXTRA_TEXT)
        val joined = texts?.mapNotNull { it?.toString()?.takeIf(String::isNotBlank) }?.joinToString("\n").orEmpty()
        if (joined.isNotBlank()) {
            return listOf(
                PendingSharePayload(
                    id = "share_${UUID.randomUUID()}",
                    itemType = "text",
                    text = joined,
                    sourceApp = sourceApp,
                ),
            )
        }
        return emptyList()
    }
}
