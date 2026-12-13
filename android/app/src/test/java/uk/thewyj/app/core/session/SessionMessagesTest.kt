package uk.thewyj.app.core.session

import android.content.Context
import android.content.res.Configuration
import java.util.Locale
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import uk.thewyj.app.R

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = android.app.Application::class)
class SessionMessagesTest {
    @Test fun systemLanguageChangesAreDeliveredToTheLiveActivity() {
        val app = RuntimeEnvironment.getApplication()
        val component = android.content.ComponentName(app, uk.thewyj.app.MainActivity::class.java)
        @Suppress("DEPRECATION") // Robolectric implements the integer overload.
        val changes = app.packageManager.getActivityInfo(component, 0).configChanges
        assertTrue(changes and android.content.pm.ActivityInfo.CONFIG_LOCALE != 0)
        assertTrue(changes and android.content.pm.ActivityInfo.CONFIG_LAYOUT_DIRECTION != 0)
    }

    @Test fun resourceSelectionPreservesChallengeMeaningAndUnknownErrors() {
        val context: Context = RuntimeEnvironment.getApplication()
        assertNull(sessionMessageResource("future_code"))
        assertNull(sessionMessageResource("unused", verifying = true))
        for ((language, login, verification) in listOf(
            Triple("zh-CN", "用户名或登录密码错误", "验证未通过"),
            Triple("en", "Incorrect username or password.", "Verification failed."),
            Triple("ja", "ユーザー名またはパスワードが正しくありません。", "認証に失敗しました。"),
        )) {
            val configuration = Configuration(context.resources.configuration).apply {
                setLocale(Locale.forLanguageTag(language))
            }
            val resources = context.createConfigurationContext(configuration).resources
            assertEquals(login, resources.getString(requireNotNull(sessionMessageResource("invalid_credentials"))))
            assertEquals(verification, resources.getString(requireNotNull(sessionMessageResource("invalid_credentials", true))))
            assertTrue(resources.getString(R.string.apk_digest_failed).contains("SHA-256"))
            assertTrue(resources.getString(R.string.clip_size).contains("10 MB"))
            val spoken = resources.getString(R.string.speech_japanese)
            assertEquals(3, resources.getString(R.string.speech_data, spoken).split(spoken).size)
        }
    }
}
