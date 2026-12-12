package uk.thewyj.app.core.web

import android.content.ContentResolver
import android.net.Uri
import android.webkit.WebView
import androidx.webkit.JavaScriptReplyProxy
import androidx.webkit.WebMessageCompat
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeout

/** Only the user-selected SAF destination is writable. No paths or remote
 * URLs are accepted, and each binary message waits for the preceding write. */
internal class RoomFileSave(
    private val policy: WebRoutePolicy,
    private val resolver: ContentResolver,
    private val scope: CoroutineScope,
) {
    private class Export(
        val view: WebView,
        val url: String,
        val sender: JavaScriptReplyProxy,
        val size: Int,
    ) {
        val chunks = Channel<ByteArray>(1)
        var writer: Job? = null
        var ready = false
    }

    private var pending: Export? = null
    private var choosing = false

    fun install(view: WebView, choose: (String) -> Unit) {
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER) ||
            !WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_ARRAY_BUFFER)
        ) return
        WebViewCompat.addWebMessageListener(
            view, "WYJRoomSave", setOf(policy.urlFor("/").trimEnd('/')),
        ) { source, message, origin, mainFrame, sender ->
            val url = source.url.orEmpty()
            if (!mainFrame || policy.decide(origin.toString()) != NavigationDecision.Internal ||
                !policy.isRoomPage(url)
            ) return@addWebMessageListener
            val current = pending
            if (message.type == WebMessageCompat.TYPE_STRING) {
                val data = message.data.orEmpty()
                if (data == "cancel") {
                    if (current?.sender === sender) cancel()
                    return@addWebMessageListener
                }
                val size = data.substringBefore(':').toIntOrNull()
                val name = data.substringAfter(':', "")
                if (current != null || choosing || size == null || size !in 1..134217728 ||
                    name.isBlank() || name.length > 255 || name.all { it == '.' } ||
                    name.any { it == '/' || it == '\\' || it.isISOControl() }
                ) {
                    sender.postMessage("failed")
                    return@addWebMessageListener
                }
                pending = Export(source, url, sender, size)
                choosing = true
                try {
                    choose(name)
                } catch (_: android.content.ActivityNotFoundException) {
                    choosing = false
                    cancel()
                    sender.postMessage("failed")
                }
            } else if (message.type == WebMessageCompat.TYPE_ARRAY_BUFFER && current?.sender === sender) {
                val bytes = message.arrayBuffer
                if (current.url != url || !current.ready || bytes.size !in 1..262144 ||
                    !current.chunks.trySend(bytes).isSuccess
                ) {
                    cancel()
                    sender.postMessage("failed")
                } else current.ready = false
            }
        }
    }

    fun selected(uri: Uri?) {
        choosing = false
        val task = pending ?: return
        if (uri == null || uri.scheme != ContentResolver.SCHEME_CONTENT || task.view.url != task.url) {
            cancel()
            task.sender.postMessage("cancelled")
            return
        }
        task.writer = scope.launch {
            try {
                withContext(Dispatchers.IO) {
                    requireNotNull(resolver.openOutputStream(uri, "wt")).use { stream ->
                        var left = task.size
                        while (left > 0) {
                            withContext(Dispatchers.Main) {
                                check(task === pending && task.view.url == task.url)
                                task.ready = true
                                task.sender.postMessage("next")
                            }
                            val data = withTimeout(30000) { task.chunks.receive() }
                            require(data.size <= left)
                            stream.write(data)
                            left -= data.size
                        }
                    }
                }
                if (task === pending) task.sender.postMessage("saved")
            } catch (error: Exception) {
                if (task === pending) task.sender.postMessage("failed")
                if (error is CancellationException) throw error
            } finally {
                if (task === pending) pending = null
                task.chunks.close()
            }
        }
    }

    fun cancel() {
        val task = pending ?: return
        pending = null
        task.writer?.cancel()
        task.chunks.cancel()
    }
}
