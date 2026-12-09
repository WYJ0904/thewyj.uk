package uk.thewyj.app.task36

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import uk.thewyj.app.core.web.NavigationDecision
import uk.thewyj.app.core.web.WebRoutePolicy

class WebRoutePolicyClipboardTest {
    private val policy = WebRoutePolicy("https://thewyj.uk")

    @Test fun allowsOnlyExactClipboardOpenBridgeAndClipboardSpaRoute() {
        assertEquals(NavigationDecision.Clipboard, policy.decide("thewyj://clipboard/open"))
        assertEquals(NavigationDecision.Blocked, policy.decide("thewyj://clipboard/read"))
        assertEquals(NavigationDecision.Blocked, policy.decide("thewyj://clipboard/write?text=x"))
        assertEquals("/clipboard", policy.spaRoute("https://thewyj.uk/clipboard"))
        assertEquals(NavigationDecision.Internal, policy.decide("https://thewyj.uk/clipboard"))
        assertNull(policy.spaRoute("https://evil.example/clipboard"))
    }
}
