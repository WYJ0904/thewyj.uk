package uk.thewyj.app.task36

import android.app.Application
import android.content.Intent
import android.net.Uri
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import uk.thewyj.app.ui.AppDestination
import uk.thewyj.app.ui.ShellOverlayState
import uk.thewyj.app.ui.bottomNavigationSelection

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = Application::class)
class MainActivityShareIntentTest {
    @Test fun extractsSingleTextLinkAndImageSharePayloads() {
        val textIntent = Intent(Intent.ACTION_SEND).apply {
            type = "text/plain"
            putExtra(Intent.EXTRA_SUBJECT, "Documentation")
            putExtra(Intent.EXTRA_TEXT, "https://thewyj.uk/clipboard")
        }
        val parsedText = CloudClipboardPlatformBridge.extractSharePayloads(textIntent)
        assertEquals(1, parsedText.size)
        assertEquals("text", parsedText[0].itemType)
        assertTrue(parsedText[0].text.contains("https://thewyj.uk/clipboard"))

        val imgUri = Uri.parse("content://media/external/images/media/42")
        val imgIntent = Intent(Intent.ACTION_SEND).apply {
            type = "image/png"
            putExtra(Intent.EXTRA_STREAM, imgUri)
        }
        val parsedImg = CloudClipboardPlatformBridge.extractSharePayloads(imgIntent)
        assertEquals(1, parsedImg.size)
        assertEquals("image", parsedImg[0].itemType)
        assertEquals(imgUri.toString(), parsedImg[0].imageUriString)
    }

    @Test fun extractsMultipleImagesAndClosesOverlayOnBottomNavTap() {
        val multiIntent = Intent(Intent.ACTION_SEND_MULTIPLE).apply {
            type = "image/*"
            putParcelableArrayListExtra(
                Intent.EXTRA_STREAM,
                arrayListOf(
                    Uri.parse("content://media/1"),
                    Uri.parse("content://media/2"),
                ),
            )
        }
        val parsedMulti = CloudClipboardPlatformBridge.extractSharePayloads(multiIntent)
        assertEquals(2, parsedMulti.size)

        val cleared = bottomNavigationSelection(AppDestination.TOOLS, ShellOverlayState(clipboard = true))
        assertEquals(AppDestination.TOOLS, cleared.destination)
        assertFalse(cleared.overlays.anyVisible)
    }
}
