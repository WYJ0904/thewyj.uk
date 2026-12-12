package uk.thewyj.app.task36

import android.content.res.Configuration
import java.util.Locale
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import uk.thewyj.app.core.network.transferError
import uk.thewyj.app.task22.TransferUsage

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = android.app.Application::class)
class ClipboardLanguageTest {
    @Test fun copyCountsAndWarningsAreLocalizedWithoutExposingTheValue() {
        val app = RuntimeEnvironment.getApplication()
        val raw = JSONObject().put("sync_status", "copied_on_target").put("copied_device_count", 2)
            .put("delivered_device_count", 3).put("sync_label", "legacy")
        val cached = ClipboardItemRecord.fromJson(ClipboardItemRecord.fromJson(raw).toCacheJson())
        assertEquals(2, cached.copiedDeviceCount)
        assertEquals(3, cached.deliveredDeviceCount)
        val marked = SensitiveClipboardDetector.detect("test content", systemSensitive = true)
        assertTrue(marked.sensitive)
        assertEquals("system_sensitive", marked.reason)
        val usage = TransferUsage(1048576L,1048576L,10485760L)
        for ((lang, copied, delivered) in listOf(
            Triple("en", "Receiving devices that copied this: 2", "Devices reached: 3"),
            Triple("ja", "受信端末2台でコピー済み", "3台の端末に配信済み"),
            Triple("zh-CN", "已在 2 台接收设备复制", "已送达 3 台设备"),
        )) {
            val config = Configuration(app.resources.configuration).apply { setLocale(Locale.forLanguageTag(lang)) }
            val resources = app.createConfigurationContext(config).resources
            assertEquals(copied, ClipboardDisplayFormatters.statusBadge(cached, resources))
            assertEquals(delivered, ClipboardDisplayFormatters.statusBadge(cached.copy(syncStatus = "delivered_to_device"), resources))
            assertEquals("legacy", ClipboardDisplayFormatters.statusBadge(cached.copy(copiedDeviceCount = null), resources))
            assertTrue(ClipboardDisplayFormatters.reason(marked, resources).contains("EXTRA_IS_SENSITIVE"))
            assertTrue(resources.transferError("transfer_part_hash_mismatch", "legacy").contains("SHA-256"))
            assertEquals("original", resources.transferError("unknown", "original"))
            assertTrue(usage.label(resources).contains("MiB"))
            assertEquals(2097152L, usage.usedBytes)
        }
    }
}
