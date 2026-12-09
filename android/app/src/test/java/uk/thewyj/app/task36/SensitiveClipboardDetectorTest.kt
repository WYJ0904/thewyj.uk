package uk.thewyj.app.task36

import android.app.Application
import android.content.ClipDescription
import android.os.PersistableBundle
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = Application::class)
class SensitiveClipboardDetectorTest {
    @Test fun detectsOtpApiKeyPrivateKeyAndCredentialPairs() {
        val otp = SensitiveClipboardDetector.detect("【Aeris】您的登录验证码是 492815，请在5分钟内输入。")
        assertTrue(otp.sensitive)
        assertEquals("otp_code", otp.reason)

        val apiKey = SensitiveClipboardDetector.detect("export OPENAI_API_KEY=" + "sk-" + "proj-abc12345678901234567890")
        assertTrue(apiKey.sensitive)

        val privKey = SensitiveClipboardDetector.detect("-----BEGIN " + "OPENSSH PRIVATE KEY-----\nabc\n-----END " + "OPENSSH PRIVATE KEY-----")
        assertTrue(privKey.sensitive)
        assertEquals("private_key", privKey.reason)

        val bearer = SensitiveClipboardDetector.detect("Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.abc")
        assertTrue(bearer.sensitive)

        val passwordPair = SensitiveClipboardDetector.detect("db_password=SuperSecretValue99!")
        assertTrue(passwordPair.sensitive)
    }

    @Test fun recognizesSystemSensitiveClipExtraAndAllowsNormalText() {
        val desc = ClipDescription("OTP", arrayOf(ClipDescription.MIMETYPE_TEXT_PLAIN)).apply {
            extras = PersistableBundle().apply {
                putBoolean(ClipDescription.EXTRA_IS_SENSITIVE, true)
            }
        }
        assertTrue(SensitiveClipboardDetector.isClipMarkedSensitive(desc))
        val byExtra = SensitiveClipboardDetector.detect("918273", systemSensitive = true)
        assertTrue(byExtra.sensitive)
        assertEquals("system_sensitive", byExtra.reason)

        val normal = SensitiveClipboardDetector.detect("明天上午十点开会\nhttps://thewyj.uk/tools\n日本語テスト")
        assertFalse(normal.sensitive)
    }
}
