package uk.thewyj.app.core.permission

import android.Manifest
import android.content.Context
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = android.app.Application::class)
class PermissionCenterTest {
    private val zh get() = context.createConfigurationContext(android.content.res.Configuration(context.resources.configuration).apply { setLocale(java.util.Locale.SIMPLIFIED_CHINESE) }).resources
    private val context: Context = RuntimeEnvironment.getApplication()

    @Test fun languageChangesOnlyCopyAndKeepsTheSystemPermissionStates() {
        val original = PermissionCenter.states(context, zh)
        for ((language, expected) in listOf("zh-CN" to "通知访问", "en" to "Notification access", "ja" to "通知へのアクセス")) {
            val config = android.content.res.Configuration(context.resources.configuration).apply {
                setLocale(java.util.Locale.forLanguageTag(language))
            }
            val resources = context.createConfigurationContext(config).resources
            val localized = PermissionCenter.states(context, resources)
            assertEquals(expected, localized.first { it.id == AppPermissionId.NOTIFICATION_LISTENER }.title)
            assertEquals(original.map { it.id to it.granted }, localized.map { it.id to it.granted })
            assertEquals(original.map { it.kind to it.restrictedSettingsRisk }, localized.map { it.kind to it.restrictedSettingsRisk })
            localized.forEach {
                assertTrue(it.purpose.isNotBlank() && it.actionLabel.isNotBlank() && it.statusText.isNotBlank())
                if (language == "en") assertFalse((it.title + it.purpose + it.actionLabel + it.statusText + it.restrictedHint).any { c -> c in '一'..'龥' })
            }
        }
    }

    @Test fun catalogCoversEveryPermissionTheAppActuallyUses() {
        val states = PermissionCenter.states(context, zh)
        assertEquals(AppPermissionId.entries.toSet(), states.map { it.id }.toSet())
        val listener = states.first { it.id == AppPermissionId.NOTIFICATION_LISTENER }
        assertEquals(PermissionKind.SYSTEM_SETTINGS, listener.kind)
        assertNotNull(PermissionCenter.settingsIntent(context, listener.id))
        val runtime = states.first { it.id == AppPermissionId.RECEIVE_SMS }
        assertEquals(PermissionKind.RUNTIME, runtime.kind)
        assertTrue(PermissionCenter.runtimePermissionsFor(runtime.id).contains(Manifest.permission.RECEIVE_SMS))
        val battery = states.first { it.id == AppPermissionId.BATTERY_OPTIMIZATION }
        assertEquals(PermissionKind.OPTIONAL_SETTINGS, battery.kind)
    }

    @Test fun everyItemExplainsWhatIsMissingAndWhereToFixIt() {
        PermissionCenter.states(context, zh).forEach { state ->
            assertTrue("${state.id} needs a title", state.title.isNotBlank())
            assertTrue("${state.id} needs a purpose", state.purpose.isNotBlank())
            assertTrue("${state.id} needs an action label", state.actionLabel.isNotBlank())
            assertTrue("${state.id} needs a status", state.statusText.isNotBlank())
            if (!state.granted) {
                assertTrue("${state.id} must explain where to fix it", state.statusText != "未开启" || state.kind == PermissionKind.RUNTIME)
            }
        }
    }

    @Test fun runtimeStateFollowsTheSystemGrant() {
        val application = context as android.app.Application
        assertFalse(PermissionCenter.runtimeGranted(context, Manifest.permission.RECEIVE_SMS))
        shadowOf(application).grantPermissions(Manifest.permission.RECEIVE_SMS)
        assertTrue(PermissionCenter.runtimeGranted(context, Manifest.permission.RECEIVE_SMS))
        val sms = PermissionCenter.states(context, zh).first { it.id == AppPermissionId.RECEIVE_SMS }
        assertTrue(sms.granted)
        assertEquals("已开启", sms.statusText)
    }

    @Test fun notificationListenerIntentTargetsTheSystemListenerScreen() {
        val intent = PermissionCenter.settingsIntent(context, AppPermissionId.NOTIFICATION_LISTENER)
        assertEquals("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS", intent?.action)
        val install = PermissionCenter.settingsIntent(context, AppPermissionId.INSTALL_PACKAGES)
        assertEquals(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, install?.action)
        assertEquals("package:${context.packageName}", install?.data?.toString())
    }

    @Test fun restrictedSettingsHintOnlyAppliesToSideloadedModernAndroid() {
        assertFalse(PermissionDecisions.restrictedSettingsRisk(32, "com.android.vending"))
        assertFalse(PermissionDecisions.restrictedSettingsRisk(34, "com.android.vending"))
        assertTrue(PermissionDecisions.restrictedSettingsRisk(34, null))
        assertTrue(PermissionDecisions.restrictedSettingsRisk(34, "com.example.filemanager"))
    }

    /**
     * Real-device regression: after a cold start (or after the service instance
     * was destroyed) the in-process connection flag is false while the system
     * setting is still enabled.「我的 → Android 能力」must report the system
     * grant, and may only use the flag as extra detail - otherwise the same app
     * shows「无障碍未连接」next to a permission center that says 已开启.
     */
    @Test fun accessibilityStatusFollowsTheSystemGrantNotOnlyTheLiveConnection() {
        assertEquals("无障碍未开启", zh.getString(PermissionDecisions.accessibilityStatus(granted = false, connected = false)))
        assertEquals(
            "系统未授权时永远不能声称已连接",
            "无障碍未开启",
            zh.getString(PermissionDecisions.accessibilityStatus(granted = false, connected = true)),
        )
        assertEquals(
            "无障碍已开启、服务待连接",
            zh.getString(PermissionDecisions.accessibilityStatus(granted = true, connected = false)),
        )
        assertEquals("无障碍已连接", zh.getString(PermissionDecisions.accessibilityStatus(granted = true, connected = true)))
    }
}
