package uk.thewyj.app.core.network

import org.json.JSONObject

data class RechargeReviewNotice(
    val id: String,
    val title: String,
    val body: String,
    val read: Boolean,
    val reviewUrl: String? = null,
)

data class RechargeReviewInbox(
    val notices: List<RechargeReviewNotice>,
    val total: Int,
    val page: Int,
) {
    val hasNextPage: Boolean get() = page * PAGE_SIZE < total

    companion object {
        private const val PAGE_SIZE = 30
        private val uuid = Regex("^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$")

        internal fun fromJson(value: JSONObject): RechargeReviewInbox {
            val rows = value.getJSONArray("messages")
            val total = value.getInt("total")
            val page = value.getInt("page")
            require(rows.length() <= PAGE_SIZE && total >= rows.length() && page in 1..999_999)
            val notices = List(rows.length()) { position ->
                val row = rows.getJSONObject(position)
                val id = row.getString("id")
                val title = row.getString("title")
                val body = row.getString("body")
                require(row.getString("source") == "security" && row.getString("type") == "ds_recharge_review" &&
                    uuid.matches(id) && title.length in 1..120 && body.length in 1..4000)
                val reviewUrl = row.optString("review_url").takeIf { it == "https://ds.thewyj.uk/admin" }
                RechargeReviewNotice(id, title, body, row.getString("read_at").isNotEmpty(), reviewUrl)
            }
            return RechargeReviewInbox(notices, total, page)
        }
    }
}
