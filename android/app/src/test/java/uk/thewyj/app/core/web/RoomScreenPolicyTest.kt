package uk.thewyj.app.core.web

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class RoomScreenPolicyTest {
    private val policy = WebRoutePolicy("https://preview.example:444")

    @Test fun onlyKnownPreLogicalAssignmentProvidersRequireTheUpdateNotice() {
        assertTrue(WebRoutePolicy.cannotParseBootstrap("83.0.4103.106"))
        assertTrue(WebRoutePolicy.cannotParseBootstrap("84"))
        assertFalse(WebRoutePolicy.cannotParseBootstrap("85"))
        assertFalse(WebRoutePolicy.cannotParseBootstrap("133.0.6943.137"))
        assertFalse(WebRoutePolicy.cannotParseBootstrap(null))
    }

    @Test fun exactRoomPagesAllowQueryAndFragment() {
        assertTrue(policy.isRoomPage("https://preview.example:444/tools/temporary-room?from=tool"))
        assertTrue(policy.isRoomPage("https://preview.example:444/share/room/A_z-7#invitation"))
    }

    @Test fun rejectOtherOriginsMalformedLinksAndUnrelatedPages() {
        listOf(
            "http://preview.example:444/tools/temporary-room",
            "https://preview.example/tools/temporary-room",
            "https://preview.example.attacker.example:444/tools/temporary-room",
            "https://guest@preview.example:444/share/room/abc",
            "https://preview.example:444/share/room/",
            "https://preview.example:444/share/room/abc/extra",
            "https://preview.example:444/share/room/abc%2fextra",
            "https://preview.example:444/share/text/abc",
            "https://preview.example:444/tools/temporary-room-other",
            "https://preview.example:444/finance?next=/tools/temporary-room",
            "https://preview.example:444/clipboard",
            "https://preview.example:444/language/english",
            "thewyj://room/protect",
        ).forEach { assertFalse(it, policy.isRoomPage(it)) }
    }
}
