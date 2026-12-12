package uk.thewyj.app.core.web

import java.net.URI

sealed interface NavigationDecision {
    data object Internal : NavigationDecision
    data object RefreshSession : NavigationDecision
    data object Logout : NavigationDecision
    /** Native dictation playback requested by the trusted web app. */
    data object Speech : NavigationDecision
    /** The web app reports its resolved theme so the shell can match it. */
    data object Theme : NavigationDecision
    data object VerifyPayment : NavigationDecision
    data object CurrencyUpdated : NavigationDecision
    data object Clipboard : NavigationDecision
    data object External : NavigationDecision
    data object Authenticator : NavigationDecision
    data object Blocked : NavigationDecision
}

class WebRoutePolicy(baseUrl: String) {
    private val trusted = URI(baseUrl.trimEnd('/')).also {
        require(
            it.scheme.equals("https", true) && !it.host.isNullOrBlank() && it.userInfo == null &&
                it.rawQuery == null && it.rawFragment == null && it.path.orEmpty().isEmpty()
        ) { "thewyj base URL must be an HTTPS origin" }
    }

    fun decide(rawUrl: String): NavigationDecision {
        val uri = runCatching { URI(rawUrl) }.getOrNull() ?: return NavigationDecision.Blocked
        if (uri.scheme.equals("otpauth", true)) return if (AuthenticatorUri.isAllowed(rawUrl)) NavigationDecision.Authenticator else NavigationDecision.Blocked
        if (uri.scheme.equals("thewyj", ignoreCase = true)) {
            return when (uri.host?.lowercase()) {
                "session" -> when (uri.path) {
                    "/refresh" -> NavigationDecision.RefreshSession
                    "/logout" -> NavigationDecision.Logout
                    else -> NavigationDecision.Blocked
                }
                "speech" -> when (uri.path) {
                    "/speak", "/stop" -> NavigationDecision.Speech
                    else -> NavigationDecision.Blocked
                }
                "theme" -> when (uri.path) {
                    "/dark", "/light" -> NavigationDecision.Theme
                    else -> NavigationDecision.Blocked
                }
                "payment" -> when (uri.path) {
                    "/verify" -> NavigationDecision.VerifyPayment
                    "/currency-updated" -> NavigationDecision.CurrencyUpdated
                    else -> NavigationDecision.Blocked
                }
                "clipboard" -> when (uri.path) {
                    "/open" -> NavigationDecision.Clipboard
                    else -> NavigationDecision.Blocked
                }
                else -> NavigationDecision.Blocked
            }
        }
        if (uri.scheme.equals("https", ignoreCase = true)) {
            if (uri.userInfo != null) return NavigationDecision.Blocked
            return if (uri.host.equals(trusted.host, ignoreCase = true) &&
                effectivePort(uri) == effectivePort(trusted)) {
                NavigationDecision.Internal
            } else {
                NavigationDecision.External
            }
        }
        if (uri.scheme.equals("mailto", true) || uri.scheme.equals("tel", true)) {
            return NavigationDecision.External
        }
        return NavigationDecision.Blocked
    }

    fun urlFor(path: String): String {
        val safePath = if (path.startsWith('/')) path else "/$path"
        return "${trusted.scheme}://${trusted.authority}$safePath"
    }

    internal fun allowsClipboardBridge(sourceUrl: String, isMainFrame: Boolean): Boolean =
        isMainFrame && decide(sourceUrl) == NavigationDecision.Internal

    internal fun isRoomPage(url: String): Boolean {
        val route = spaRoute(url)?.substringBefore('?')?.substringBefore('#') ?: return false
        return route == "/tools/temporary-room" || route.startsWith("/share/room/")
    }

    fun spaRoute(rawUrl: String): String? {
        if (decide(rawUrl) != NavigationDecision.Internal) return null
        val uri = runCatching { URI(rawUrl) }.getOrNull() ?: return null
        if (uri.userInfo != null) return null
        val path = uri.rawPath.orEmpty().ifBlank { "/" }
        val known = path in setOf("/", "/login", "/register", "/trial", "/changelog", "/download", "/status", "/select", "/language", "/finance", "/transfer", "/clipboard", "/account", "/recharge", "/admin", "/tools") ||
            Regex("^/language/(english|japanese)$").matches(path) ||
            Regex("^/tools/[a-z0-9-]+$").matches(path) ||
            Regex("^/share/(text|file|clipboard|qr|room)/[A-Za-z0-9_-]+$").matches(path)
        return if (known) path + uri.rawQuery?.let { "?$it" }.orEmpty() + uri.rawFragment?.let { "#$it" }.orEmpty() else null
    }

    private fun effectivePort(uri: URI): Int = when {
        uri.port > 0 -> uri.port
        uri.scheme.equals("https", true) -> 443
        else -> -1
    }

    companion object {
        // The shared bootstrap has used logical assignment (||=) since before Task38.
        // Chromium WebView added support for that syntax in version 85.
        internal fun cannotParseBootstrap(providerVersion: String?): Boolean {
            val major = providerVersion?.substringBefore('.')?.toIntOrNull() ?: return false
            return major in 1 until 85
        }
    }
}
