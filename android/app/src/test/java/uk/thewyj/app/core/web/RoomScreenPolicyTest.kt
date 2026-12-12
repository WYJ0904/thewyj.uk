package uk.thewyj.app.core.web

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class RoomScreenPolicyTest {
    private val policy = WebRoutePolicy("https://preview.example:444")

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
