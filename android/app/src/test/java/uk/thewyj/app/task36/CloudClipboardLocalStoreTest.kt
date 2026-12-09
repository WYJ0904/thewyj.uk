package uk.thewyj.app.task36

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder

class CloudClipboardLocalStoreTest {
    @Rule @JvmField val tempFolder = TemporaryFolder()

    @Test fun isolatesAccountsMasksSensitiveCacheAndWipesOnClear() {
        val store = CloudClipboardLocalStore(tempFolder.newFolder("clip_store"))
        val secret = "sk-" + "proj-secret1234567890abcdefg"
        val normalItem = ClipboardItemRecord(
            id = "clip_norm_1",
            itemType = "text",
            contentText = "Hello Aeris",
            contentPreview = "Hello Aeris",
            contentMasked = false,
            isSensitive = false,
            sensitiveReason = "",
            normalizedUrl = "",
            linkHost = "",
            charCount = 11,
            byteSize = 11L,
            contentSha256 = "h1",
            isFavorite = false,
            favoriteUpdatedAt = "",
            sourceDeviceId = "dev_a",
            sourceDeviceLabel = "Pixel",
            sourcePlatform = "android",
            sourceApp = "",
            attachmentFileId = "",
            imageMime = "",
            imageName = "",
            imageWidth = 0,
            imageHeight = 0,
            state = "active",
            syncRevision = 1L,
            clientOpId = "op1",
            createdAt = "2026-12-08T10:00:00Z",
            updatedAt = "2026-12-08T10:00:00Z",
            expiresAt = "2026-12-22T10:00:00Z",
            syncStatus = "synced_to_cloud",
            syncLabel = "已同步至云端",
        )
        val sensitiveItem = normalItem.copy(
            id = "clip_sens_1",
            contentText = secret,
            isSensitive = true,
            sensitiveReason = "api_key",
        )

        store.saveCachedItems("user_a", listOf(normalItem, sensitiveItem), "rev-2")
        val (loadedA, cursorA) = store.loadCachedItems("user_a")
        assertEquals("rev-2", cursorA)
        assertEquals(2, loadedA.size)
        val sensLoaded = loadedA.first { it.id == "clip_sens_1" }
        assertEquals("", sensLoaded.contentText)
        assertTrue(sensLoaded.contentMasked)

        val (loadedB, _) = store.loadCachedItems("user_b")
        assertTrue(loadedB.isEmpty())

        // Unconfirmed sensitive outbox write is refused
        store.enqueueOp(
            "user_a",
            ClipboardQueuedOp("op_s", "auto", secret, "", isSensitive = true, confirmSensitive = false, state = "queued", createdAtIso = "2026-12-08T10:00:00Z"),
        )
        assertTrue(store.loadOutbox("user_a").isEmpty())

        // Non-sensitive outbox + tombstone lifecycle + wipe
        store.enqueueOp(
            "user_a",
            ClipboardQueuedOp("op_ok", "auto", "Queued message", "", isSensitive = false, confirmSensitive = false, state = "queued", createdAtIso = "2026-12-08T10:00:00Z"),
        )
        assertEquals(1, store.loadOutbox("user_a").size)
        store.recordTombstone("user_a", "clip_norm_1")
        assertTrue("clip_norm_1" in store.loadTombstones("user_a"))

        store.clearAccountData("user_a")
        assertTrue(store.loadCachedItems("user_a").first.isEmpty())
        assertTrue(store.loadOutbox("user_a").isEmpty())
        assertFalse("clip_norm_1" in store.loadTombstones("user_a"))
    }
}
