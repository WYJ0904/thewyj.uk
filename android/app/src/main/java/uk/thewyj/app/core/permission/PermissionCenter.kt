package uk.thewyj.app.core.permission

import uk.thewyj.app.R

import android.Manifest
import android.accessibilityservice.AccessibilityServiceInfo
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import android.view.accessibility.AccessibilityManager
import androidx.core.content.ContextCompat
import uk.thewyj.app.task21.ThewyjNotificationListenerService
import uk.thewyj.app.task21.payment.ThewyjPaymentAccessibilityService
import uk.thewyj.app.task21.screenshot.MediaReadCapability
import uk.thewyj.app.task21.screenshot.MediaReadPolicy

/**
 * Real state of every permission the app needs, probed from the platform.
 * Nothing is cached: the permission center re-reads it whenever the screen
 * resumes and after every system settings round trip.
 */
object PermissionCenter {

    fun states(context: Context, resources: android.content.res.Resources = context.resources): List<AppPermissionState> {
        val risk = PermissionDecisions.restrictedSettingsRisk(Build.VERSION.SDK_INT, installerPackage(context))
        val listener = notificationListenerGranted(context)
        val accessibility = accessibilityGranted(context)
        val postNotifications = postNotificationsGranted(context)
        val sms = runtimeGranted(context, Manifest.permission.RECEIVE_SMS)
        val installPackages = canInstallPackages(context)
        val battery = batteryOptimizationIgnored(context)
        val mediaCapability = MediaReadPolicy.current(context)
        return listOf(
            AppPermissionState(
                id = AppPermissionId.NOTIFICATION_LISTENER,
                title = resources.getString(R.string.permit_listener_title),
                purpose = resources.getString(R.string.permit_listener_purpose),
                actionLabel = resources.getString(R.string.permit_settings),
                kind = PermissionKind.SYSTEM_SETTINGS,
                granted = listener,
                statusText = resources.getString(PermissionDecisions.settingsStatus(listener)),
                restrictedSettingsRisk = risk,
                restrictedHint = if (risk && !listener) resources.getString(R.string.permit_restricted_hint) else "",
            ),
            AppPermissionState(
                id = AppPermissionId.ACCESSIBILITY,
                title = resources.getString(R.string.permit_accessibility_title),
                purpose = if (accessibility && !uk.thewyj.app.task21.payment.PaymentAccessibilityStatus.connected) {
                    resources.getString(R.string.permit_accessibility_purpose) + " " + resources.getString(R.string.permit_reconnect)
                } else resources.getString(R.string.permit_accessibility_purpose),
                actionLabel = resources.getString(R.string.permit_settings),
                kind = PermissionKind.SYSTEM_SETTINGS,
                granted = accessibility,
                statusText = resources.getString(if (accessibility && uk.thewyj.app.task21.payment.PaymentAccessibilityStatus.connected) {
                    PermissionDecisions.accessibilityRecognitionStatus(
                        true,
                        uk.thewyj.app.task21.payment.PaymentAccessibilityStatus.currentPhase(true),
                    )
                } else PermissionDecisions.accessibilityStatus(accessibility, uk.thewyj.app.task21.payment.PaymentAccessibilityStatus.connected)),
                restrictedSettingsRisk = risk,
                restrictedHint = if (risk && !accessibility) resources.getString(R.string.permit_restricted_hint) else "",
            ),
            AppPermissionState(
                id = AppPermissionId.POST_NOTIFICATIONS,
                title = resources.getString(R.string.permit_post_notifications_title),
                purpose = resources.getString(R.string.permit_post_notifications_purpose),
                actionLabel = resources.getString(R.string.permit_notifications),
                kind = PermissionKind.RUNTIME,
                granted = postNotifications,
                statusText = resources.getString(PermissionDecisions.runtimeStatus(postNotifications)),
            ),
            AppPermissionState(
                id = AppPermissionId.SCREENSHOT_MEDIA,
                title = resources.getString(R.string.permit_screenshot_media_title),
                purpose = resources.getString(R.string.permit_screenshot_media_purpose),
                actionLabel = resources.getString(R.string.permit_photos),
                kind = PermissionKind.RUNTIME,
                // Selected Photos Access still delivers MediaStore change
                // callbacks, so only the full grant counts as "已开启".
                granted = mediaCapability == MediaReadCapability.FULL,
                statusText = resources.getString(MediaReadPolicy.statusText(mediaCapability)),
            ),
            AppPermissionState(
                id = AppPermissionId.RECEIVE_SMS,
                title = resources.getString(R.string.permit_sms_title),
                purpose = resources.getString(R.string.permit_sms_purpose),
                actionLabel = resources.getString(R.string.permit_sms),
                kind = PermissionKind.RUNTIME,
                granted = sms,
                statusText = resources.getString(PermissionDecisions.runtimeStatus(sms)),
            ),
            AppPermissionState(
                id = AppPermissionId.INSTALL_PACKAGES,
                title = resources.getString(R.string.permit_install_title),
                purpose = resources.getString(R.string.permit_install_purpose),
                actionLabel = resources.getString(R.string.permit_install),
                kind = PermissionKind.SYSTEM_SETTINGS,
                granted = installPackages,
                statusText = resources.getString(PermissionDecisions.settingsStatus(installPackages)),
                restrictedSettingsRisk = risk,
                restrictedHint = if (risk && !installPackages) resources.getString(R.string.permit_restricted_hint) else "",
            ),
            AppPermissionState(
                id = AppPermissionId.BATTERY_OPTIMIZATION,
                title = resources.getString(R.string.permit_battery_title),
                purpose = resources.getString(R.string.permit_battery_purpose),
                actionLabel = resources.getString(R.string.permit_battery),
                kind = PermissionKind.OPTIONAL_SETTINGS,
                granted = battery,
                statusText = resources.getString(PermissionDecisions.optionalStatus(battery)),
            ),
        )
    }

    /** Runtime permissions requested through the normal Android dialog. */
    fun runtimePermissionsFor(id: AppPermissionId): Array<String> = when (id) {
        AppPermissionId.POST_NOTIFICATIONS ->
            if (Build.VERSION.SDK_INT >= 33) arrayOf("android.permission.POST_NOTIFICATIONS") else emptyArray()
        AppPermissionId.RECEIVE_SMS -> arrayOf(Manifest.permission.RECEIVE_SMS)
        // Requested together so Android 14+ shows 允许全部 / 选择照片 / 不允许.
        AppPermissionId.SCREENSHOT_MEDIA -> MediaReadPolicy.runtimeRequest(Build.VERSION.SDK_INT)
        else -> emptyArray()
    }

    fun settingsIntent(context: Context, id: AppPermissionId): Intent? = when (id) {
        AppPermissionId.NOTIFICATION_LISTENER ->
            Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
        AppPermissionId.ACCESSIBILITY ->
            Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)
        AppPermissionId.INSTALL_PACKAGES ->
            Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${context.packageName}"))
        AppPermissionId.BATTERY_OPTIMIZATION ->
            Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)
        AppPermissionId.POST_NOTIFICATIONS -> notificationSettingsIntent(context)
        AppPermissionId.RECEIVE_SMS -> appDetailsIntent(context)
        // Android 13+ exposes the photo/video permission in the app info screen.
        AppPermissionId.SCREENSHOT_MEDIA -> appDetailsIntent(context)
    }?.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)

    /** App info is where Android 13+ exposes "允许受限设置". */
    fun appDetailsIntent(context: Context): Intent =
        Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:${context.packageName}"))
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)

    fun notificationSettingsIntent(context: Context): Intent =
        Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
            .putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)

    fun notificationListenerGranted(context: Context): Boolean {
        val enabled = Settings.Secure.getString(
            context.contentResolver,
            "enabled_notification_listeners",
        ) ?: return false
        val component = ComponentName(context, ThewyjNotificationListenerService::class.java)
        return enabled.split(":").any { ComponentName.unflattenFromString(it) == component }
    }

    fun accessibilityGranted(context: Context): Boolean {
        val manager = context.getSystemService(Context.ACCESSIBILITY_SERVICE) as? AccessibilityManager ?: return false
        val expected = ComponentName(context, ThewyjPaymentAccessibilityService::class.java)
        val services = runCatching {
            manager.getEnabledAccessibilityServiceList(AccessibilityServiceInfo.FEEDBACK_ALL_MASK)
        }.getOrDefault(emptyList())
        return services.any { info ->
            info.resolveInfo?.serviceInfo?.let { serviceInfo ->
                ComponentName(serviceInfo.packageName, serviceInfo.name) == expected
            } ?: false
        }
    }

    fun postNotificationsGranted(context: Context): Boolean =
        if (Build.VERSION.SDK_INT >= 33) {
            runtimeGranted(context, "android.permission.POST_NOTIFICATIONS")
        } else {
            true
        }

    fun runtimeGranted(context: Context, permission: String): Boolean =
        ContextCompat.checkSelfPermission(context, permission) == PackageManager.PERMISSION_GRANTED

    fun canInstallPackages(context: Context): Boolean =
        context.packageManager.canRequestPackageInstalls()

    fun batteryOptimizationIgnored(context: Context): Boolean {
        val power = context.getSystemService(Context.POWER_SERVICE) as? PowerManager ?: return true
        return power.isIgnoringBatteryOptimizations(context.packageName)
    }

    private fun installerPackage(context: Context): String? = runCatching {
        if (Build.VERSION.SDK_INT >= 30) {
            context.packageManager.getInstallSourceInfo(context.packageName).installingPackageName
        } else {
            @Suppress("DEPRECATION")
            context.packageManager.getInstallerPackageName(context.packageName)
        }
    }.getOrNull()
}
