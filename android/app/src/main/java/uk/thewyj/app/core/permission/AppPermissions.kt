package uk.thewyj.app.core.permission

import uk.thewyj.app.R

/**
 * Every device capability the app actually uses, with the real Android
 * mechanism needed to grant it. The UI must never show a bare R.string.permit_off state:
 * each item carries what is missing, why it is needed and where to fix it.
 */
enum class PermissionKind {
    /** Managed with the normal runtime permission dialog. */
    RUNTIME,

    /** Only the system settings screen can grant it (listener/accessibility). */
    SYSTEM_SETTINGS,

    /** Real settings screen, but the app works without it. */
    OPTIONAL_SETTINGS,
}

enum class AppPermissionId {
    POST_NOTIFICATIONS,
    NOTIFICATION_LISTENER,
    ACCESSIBILITY,
    /** Screenshot archive: full photo read (Android 14+ Selected Photos aware). */
    SCREENSHOT_MEDIA,
    RECEIVE_SMS,
    INSTALL_PACKAGES,
    BATTERY_OPTIMIZATION,
}

data class AppPermissionState(
    val id: AppPermissionId,
    val title: String,
    val purpose: String,
    val actionLabel: String,
    val kind: PermissionKind,
    val granted: Boolean,
    val statusText: String,
    /** True when Android 13+ "restricted settings" can block the toggle. */
    val restrictedSettingsRisk: Boolean = false,
    val restrictedHint: String = "",
)

/**
 * Pure decision helpers, kept out of the Android probes so they can be unit
 * tested without a device.
 */
object PermissionDecisions {
    @androidx.annotation.StringRes
    fun runtimeStatus(granted: Boolean): Int = if (granted) R.string.permit_on else R.string.permit_off

    @androidx.annotation.StringRes
    fun settingsStatus(granted: Boolean): Int =
        if (granted) R.string.permit_on else R.string.permit_system

    @androidx.annotation.StringRes
    fun optionalStatus(granted: Boolean): Int = if (granted) R.string.permit_on else R.string.permit_optional

    /**
     * Status line for the payment AccessibilityService.
     *
     * The system grant is the only authority for "on/off" (it is what the
     * permission center and the platform settings screen report). The in-process
     * connection flag may only add detail: right after a cold start, or after the
     * service instance was destroyed without the user touching the setting, that
     * flag is still false even though the capability is enabled. Deriving the
     * headline from the flag made「我的 → Android 能力」contradict the permission
     * center ("无障碍未连接" while the system reports 已开启).
     */
    @androidx.annotation.StringRes
    fun accessibilityStatus(granted: Boolean, connected: Boolean): Int = when {
        !granted -> R.string.permit_a11y_off
        connected -> R.string.permit_a11y_active
        else -> R.string.permit_a11y_pending
    }

    @androidx.annotation.StringRes
    fun accessibilityRecognitionStatus(
        granted: Boolean,
        phase: uk.thewyj.app.task21.payment.PaymentAccessibilityStatus.RecognitionPhase,
    ): Int = when (if (!granted) uk.thewyj.app.task21.payment.PaymentAccessibilityStatus.RecognitionPhase.UNGRANTED else phase) {
        uk.thewyj.app.task21.payment.PaymentAccessibilityStatus.RecognitionPhase.UNGRANTED -> R.string.permit_denied
        uk.thewyj.app.task21.payment.PaymentAccessibilityStatus.RecognitionPhase.GRANTED_DISCONNECTED -> R.string.permit_disconnected
        uk.thewyj.app.task21.payment.PaymentAccessibilityStatus.RecognitionPhase.CONNECTED -> R.string.permit_connected
        uk.thewyj.app.task21.payment.PaymentAccessibilityStatus.RecognitionPhase.RECOGNIZING -> R.string.permit_recognizing
        uk.thewyj.app.task21.payment.PaymentAccessibilityStatus.RecognitionPhase.RECOGNITION_SUCCEEDED -> R.string.permit_recognized
        uk.thewyj.app.task21.payment.PaymentAccessibilityStatus.RecognitionPhase.NO_VALID_PAGE_OR_EVIDENCE -> R.string.permit_no_evidence
        uk.thewyj.app.task21.payment.PaymentAccessibilityStatus.RecognitionPhase.RUNTIME_ERROR -> R.string.permit_runtime
    }

    /**
     * Android 13+ blocks accessibility for apps installed outside a store until
     * the user allows restricted settings. We can only detect the sideload
     * source, never the toggle itself, so the hint is shown for sideloaded
     * builds on API 33+.
     */
    fun restrictedSettingsRisk(apiLevel: Int, installerPackage: String?): Boolean {
        if (apiLevel < 33) return false
        val installer = installerPackage.orEmpty()
        if (installer.isEmpty()) return true
        return !installer.contains("vending") && !installer.contains("google")
    }
}
