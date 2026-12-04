package uk.thewyj.app.core.auth

import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class AccountEntitlementConsistencyTest {
    @Test
    fun delegatedAdminWithoutEntitlementsDoesNotBypass() {
        val account = AccountSnapshot(
            id = "u-admin",
            username = "ops_admin",
            role = "admin",
            membershipLabel = "普通用户",
            entitlements = emptySet(),
            isSuperAdminFlag = false,
            revokedEntitlements = emptySet(),
        )
        assertTrue(account.isAdmin)
        assertFalse(account.isSuperAdmin)
        assertFalse(account.hasEntitlement("finance_access"))
        assertFalse(account.hasEntitlement("notification_archive_access"))
        assertFalse(account.hasEntitlement("tools_access"))
    }

    @Test
    fun superAdminRetainsAuthoritativeBypass() {
        val owner = AccountSnapshot(
            id = "u-owner",
            username = "owner",
            role = "super_admin",
            membershipLabel = "超级管理员",
            entitlements = emptySet(),
            isSuperAdminFlag = true,
            revokedEntitlements = setOf("finance_access"),
        )
        assertTrue(owner.isSuperAdmin)
        assertTrue(owner.hasEntitlement("finance_access"))
        assertTrue(owner.hasEntitlement("notification_archive_access"))
    }

    @Test
    fun financeAndNotificationEntitlementsAreStrictlyIsolated() {
        val financeOnly = AccountSnapshot(
            id = "u-fin",
            username = "fin_user",
            role = "user",
            membershipLabel = "财务会员",
            entitlements = setOf("finance_access"),
        )
        assertTrue(financeOnly.hasEntitlement("finance_access"))
        assertFalse(financeOnly.hasEntitlement("notification_archive_access"))

        val notifyOnly = AccountSnapshot(
            id = "u-noti",
            username = "noti_user",
            role = "user",
            membershipLabel = "通知保存会员",
            entitlements = setOf("notification_archive_access"),
        )
        assertTrue(notifyOnly.hasEntitlement("notification_archive_access"))
        assertFalse(notifyOnly.hasEntitlement("finance_access"))
    }

    @Test
    fun revokedEntitlementOverridesAllFeaturesAndSurvivesJsonRoundTrip() {
        val payload = JSONObject()
            .put("id", "u-1")
            .put("username", "member1")
            .put("role", "user")
            .put("is_super_admin", false)
            .put("membership_label", "全功能会员")
            .put("entitlements", JSONArray(listOf("all_features_access", "tools_access")))
            .put("revoked_entitlements", JSONArray(listOf("finance_access")))

        val parsed = AccountSnapshot.fromJson(payload)
        assertFalse(parsed.hasEntitlement("finance_access"))
        assertTrue(parsed.hasEntitlement("notification_archive_access"))
        assertTrue(parsed.hasEntitlement("tools_access"))

        val reloaded = AccountSnapshot.fromJson(parsed.toJson())
        assertEquals(parsed, reloaded)
        assertFalse(reloaded.hasEntitlement("finance_access"))
        assertTrue(reloaded.hasEntitlement("notification_archive_access"))
    }
}
