package uk.thewyj.app.core.web

import android.annotation.SuppressLint
import android.graphics.BitmapFactory
import android.graphics.Color
import android.os.Build
import android.os.ParcelFileDescriptor
import android.os.SystemClock
import android.view.View
import android.view.WindowManager.LayoutParams.FLAG_SECURE
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.lifecycle.Lifecycle
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

/** Real WebView/Window, isolated HTTPS document. No remote server or user account required. */
@RunWith(AndroidJUnit4::class)
class RoomScreenInstrumentedTest {
    private val instrumentation = InstrumentationRegistry.getInstrumentation()
    private val origin = "https://room.example"
    private lateinit var scenario: ActivityScenario<ComponentActivity>
    private lateinit var view: WebView
    private lateinit var screen: RoomScreenProtection

    @Before fun start() {
        check(instrumentation.targetContext.packageName.endsWith(".debug"))
        scenario = ActivityScenario.launch(ComponentActivity::class.java)
        open()
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun open() {
        val ready = CountDownLatch(1)
        scenario.onActivity { activity ->
            screen = RoomScreenProtection(activity, WebRoutePolicy(origin))
            view = WebView(activity).apply {
                settings.javaScriptEnabled = true
                settings.domStorageEnabled = true
                screen.install(this)
                webViewClient = object : WebViewClient() {
                    override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse {
                        val html = """<body style="background:#12c8ad"><iframe srcdoc="<p>child</p>"></iframe></body>"""
                        return WebResourceResponse("text/html", "UTF-8", html.byteInputStream())
                    }
                    override fun doUpdateVisitedHistory(view: WebView, url: String?, isReload: Boolean) {
                        screen.routeChanged(view, url.orEmpty())
                    }
                    override fun onPageFinished(view: WebView, url: String?) = ready.countDown()
                }
            }
            activity.setContentView(view)
            view.loadUrl("$origin/tools/temporary-room")
        }
        assertTrue(ready.await(20, TimeUnit.SECONDS))
        scenario.onActivity { assertEquals("$origin/tools/temporary-room", view.url) }
        assertEquals("true", js("window.isSecureContext && !!window.crypto.subtle && !!window.WYJRoomScreen"))
        js("WYJRoomScreen.onmessage = e => window.receipt = e.data")
    }

    @After fun close() {
        if (::scenario.isInitialized) {
            scenario.onActivity {
                screen.dispose(view)
                it.setContentView(View(it))
                view.destroy()
            }
            scenario.close()
        }
    }

    @Test fun secureWindowFollowsRoomAndSurvivesResumeAndRecreation() {
        waitFor { markerVisible() }
        assertEquals("true", js("frames[0].WYJRoomScreen.postMessage('protect'); true"))
        js("WYJRoomScreen.postMessage('unknown')")
        assertFalse(secure())
        request("protect", "protected")
        assertTrue(secure())
        waitFor { !markerVisible() }
        scenario.moveToState(Lifecycle.State.CREATED)
        scenario.moveToState(Lifecycle.State.RESUMED)
        assertTrue(secure())
        val returned = CountDownLatch(1)
        scenario.onActivity {
            view.visibility = View.INVISIBLE
            screen.setActive(false)
            screen.setActive(true)
            view.visibility = View.VISIBLE
            view.postOnAnimation { view.postOnAnimation { view.postOnAnimation { returned.countDown() } } }
        }
        assertTrue(returned.await(5, TimeUnit.SECONDS))
        assertTrue("A stale release cleared the resumed room", secure())
        assertFalse(markerVisible())
        scenario.onActivity {
            view.visibility = View.INVISIBLE
            screen.setActive(false)
        }
        assertFalse("Protected surface still visible when switching to native content", markerVisible())
        // The compositor may still deny the first capture after clearFlags.
        // Require an actual unprotected frame and reject any old room pixels.
        waitFor {
            val capture = capture()
            assertFalse(capture == Capture.MARKER)
            !secure() && capture == Capture.OTHER
        }
        scenario.onActivity {
            screen.setActive(true)
            view.visibility = View.VISIBLE
        }
        assertTrue(secure())
        assertFalse(markerVisible())
        request("release", "released")
        assertFalse(secure())
        waitFor { markerVisible() }
        request("protect", "protected")
        js("history.pushState(null, '', '/clipboard')")
        waitFor { !secure() }
        js("WYJRoomScreen.postMessage('protect')")
        assertFalse(secure())
        js("history.pushState(null, '', '/share/room/test')")
        request("protect", "protected")
        scenario.onActivity { screen.dispose(view) }
        scenario.recreate()
        open()
        request("protect", "protected")
        assertTrue(secure())
        waitFor { !markerVisible() }
        request("release", "released")
        waitFor { markerVisible() }
    }

    @Test fun nativeAccountClearRemovesRoomIndexedDb() {
        js("""
            const req = indexedDB.open('aeris-room-v1', 1)
            req.onupgradeneeded = () => req.result.createObjectStore('synthetic')
            req.onsuccess = () => {
              const db = req.result, tx = db.transaction('synthetic', 'readwrite')
              tx.objectStore('synthetic').put('test', 'sentinel')
              tx.oncomplete = () => { db.close(); window.saved = true }
            }
        """.trimIndent())
        waitFor { js("window.saved") == "true" }
        val exists = "indexedDB.databases().then(list => window.present = list.some(db => db.name === 'aeris-room-v1'))"
        js(exists)
        waitFor { js("window.present") == "true" }
        runBlocking { WebSessionBridge(instrumentation.targetContext, origin).clearAccountData() }
        waitFor {
            js(exists)
            js("window.present") == "false"
        }
    }

    private fun request(action: String, receipt: String) {
        js("window.receipt = ''; WYJRoomScreen.postMessage('$action')")
        waitFor("No $receipt reply") { js("window.receipt") == "\"$receipt\"" }
    }

    private fun secure(): Boolean {
        var value = false
        scenario.onActivity { value = it.window.attributes.flags and FLAG_SECURE != 0 }
        return value
    }

    private enum class Capture { MARKER, OTHER, REFUSED }

    private fun markerVisible() = capture() == Capture.MARKER

    private fun capture(): Capture {
        // Android 11 may deny capture entirely instead of returning black
        // pixels. Require a secure window and the system's explicit refusal.
        val image = instrumentation.uiAutomation.takeScreenshot() ?: run {
            val pipe = instrumentation.uiAutomation.executeShellCommand("screencap -p")
            val bytes = ParcelFileDescriptor.AutoCloseInputStream(pipe).use { it.readBytes() }
            if (bytes.isEmpty() && Build.VERSION.SDK_INT == 30) {
                val events = instrumentation.uiAutomation.executeShellCommand("logcat -b all -d -s SurfaceFlinger:W")
                val refused = ParcelFileDescriptor.AutoCloseInputStream(events).bufferedReader().useLines { lines ->
                    lines.any { "FB is protected: PERMISSION_DENIED" in it }
                }
                check(refused) { "Capture produced no pixels without a SurfaceFlinger refusal" }
                return Capture.REFUSED
            }
            checkNotNull(BitmapFactory.decodeByteArray(bytes, 0, bytes.size))
        }
        val pixel = image.getPixel(image.width / 2, image.height / 2)
        image.recycle()
        val marker = Color.red(pixel) < 40 && Color.green(pixel) > 180 && Color.blue(pixel) in 150..195
        return if (marker) Capture.MARKER else Capture.OTHER
    }

    private fun js(script: String): String {
        val done = CountDownLatch(1)
        var result = ""
        scenario.onActivity {
            view.evaluateJavascript(script) { value ->
                result = value.orEmpty()
                done.countDown()
            }
        }
        assertTrue(done.await(5, TimeUnit.SECONDS))
        return result
    }

    private fun waitFor(reason: String = "WebView condition timed out", condition: () -> Boolean) {
        val deadline = SystemClock.elapsedRealtime() + 8_000
        while (!condition()) {
            check(SystemClock.elapsedRealtime() < deadline) { reason }
            SystemClock.sleep(100)
        }
    }
}
