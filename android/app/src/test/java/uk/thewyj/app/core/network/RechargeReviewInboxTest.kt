package uk.thewyj.app.core.network

import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class RechargeReviewInboxTest {
    private val noticeId = "5946ced8-9c7c-4098-8531-794866342441"

    @Test
    fun parsesScopedInboxPageAndReadReceipt() {
        val page = RechargeReviewInbox.fromJson(payload("ds_recharge_review"))
        assertTrue(page.hasNextPage)
        assertEquals(31, page.total)
        assertEquals(listOf(RechargeReviewNotice(noticeId, "DS 充值待审核", "合成订单", true)), page.notices)
    }

    @Test
    fun onlyTheCanonicalReviewLinkIsExposed() {
        val own = payload("ds_recharge_review")
        val message = own.getJSONArray("messages").getJSONObject(0)
        message.put("review_url", "https://ds.thewyj.uk/admin")
        assertEquals("https://ds.thewyj.uk/admin", RechargeReviewInbox.fromJson(own).notices.single().reviewUrl)
        message.put("review_url", "https://elsewhere.invalid/admin")
        assertNull(RechargeReviewInbox.fromJson(own).notices.single().reviewUrl)
    }

    @Test(expected = IllegalArgumentException::class)
    fun anUnrelatedInboxTypeIsNotDisplayedAsARechargeReview() {
        RechargeReviewInbox.fromJson(payload("security"))
    }

    private fun payload(type: String) = JSONObject()
        .put("page", 1)
        .put("total", 31)
        .put("messages", JSONArray().put(JSONObject()
            .put("id", noticeId)
            .put("source", "security")
            .put("type", type)
            .put("title", "DS 充值待审核")
            .put("body", "合成订单")
            .put("read_at", "2026-12-02T00:00:00Z")))
}
