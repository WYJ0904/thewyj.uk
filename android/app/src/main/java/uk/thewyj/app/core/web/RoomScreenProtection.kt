package uk.thewyj.app.core.web

import android.app.Activity
import android.os.Build
import android.view.View
import android.view.WindowManager.LayoutParams.FLAG_SECURE
import android.webkit.WebView
import androidx.webkit.WebMessageCompat
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import uk.thewyj.app.R

/** One WebView and its host window. No room identifiers, text or keys cross this bridge. */
internal class RoomScreenProtection(
    private val activity: Activity,
    private val policy: WebRoutePolicy,
) {
    private var active = true
    private var requested = false
    private val owner = Any()
    private var windowRevision = 0L
    private var disposed = false
    private var replacingDocument = false
    private var revision = 0L

    fun install(view: WebView) {
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) return
        WebViewCompat.addWebMessageListener(
            view, "WYJRoomScreen", setOf(policy.urlFor("/").trimEnd('/')),
        ) { source, message, origin, mainFrame, reply ->
            if (disposed || !mainFrame || policy.decide(origin.toString()) != NavigationDecision.Internal ||
                !policy.isRoomPage(source.url.orEmpty()) || message.type != WebMessageCompat.TYPE_STRING
            ) return@addWebMessageListener
            when (message.data) {
                "protect" -> {
                    revision++
                    replacingDocument = false
                    requested = true
                    updateWindow()
                    if (isSecure()) reply.postMessage("protected")
                }
                "release" -> releaseAfterDraw(source) { reply.postMessage("released") }
            }
        }
    }

    fun setActive(value: Boolean) {
        if (disposed || value == active) return
        active = value
        updateWindow()
    }

    fun documentStarted() {
        replacingDocument = requested
    }

    fun documentVisible(view: WebView) {
        if (replacingDocument) releaseAfterDraw(view)
        replacingDocument = false
    }

    fun routeChanged(view: WebView, url: String) {
        if (requested && !replacingDocument && !policy.isRoomPage(url)) releaseAfterDraw(view)
    }

    // The page removes sensitive content before requesting release. Chromium
    // may still be presenting the old surface. Wait for the new frame, and
    // ignore a stale callback if another room requested protection meanwhile.
    private fun releaseAfterDraw(view: WebView, done: () -> Unit = {}) {
        if (!requested) return done()
        view.postVisualStateCallback(++revision, object : WebView.VisualStateCallback() {
            override fun onComplete(requestId: Long) {
                view.postOnAnimation {
                    if (requestId == revision) {
                        requested = false
                        updateWindow(done)
                    }
                }
            }
        })
    }

    fun dispose(view: WebView) {
        view.visibility = View.INVISIBLE
        disposed = true
        revision++
        requested = false
        updateWindow()
    }

    private fun isSecure() = activity.window.attributes.flags and FLAG_SECURE != 0

    private fun updateWindow(done: () -> Unit = {}) {
        val window = activity.window
        val decor = window.decorView
        val current = decor.getTag(R.id.room_screen_owner)
        val ticket = ++windowRevision
        if (requested && active) {
            // An unrelated owner may have secured the window before us.
            if (isSecure() && current == null) return
            decor.setTag(R.id.room_screen_owner, owner)
            if (isSecure()) return
            window.addFlags(FLAG_SECURE)
            if (Build.VERSION.SDK_INT >= 33) activity.setRecentsScreenshotEnabled(false)
            return
        }
        if (current !== owner) return done()

        // INVISIBLE only requests a new frame. Releasing in that same callback
        // can expose the previous surface on Android 11. Wait for the host's
        // frame, even when the hidden WebView itself is no longer drawing.
        val release = Runnable {
            if (ticket == windowRevision && decor.getTag(R.id.room_screen_owner) === owner) {
                decor.setTag(R.id.room_screen_owner, null)
                window.clearFlags(FLAG_SECURE)
                if (Build.VERSION.SDK_INT >= 33) activity.setRecentsScreenshotEnabled(true)
                done()
            }
        }
        if (decor.isHardwareAccelerated) {
            decor.viewTreeObserver.registerFrameCommitCallback { decor.postOnAnimation(release) }
        } else {
            decor.postOnAnimation { decor.postOnAnimation(release) }
        }
        decor.postInvalidateOnAnimation()
    }
}
