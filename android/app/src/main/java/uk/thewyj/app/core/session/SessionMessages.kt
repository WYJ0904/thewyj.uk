package uk.thewyj.app.core.session

import androidx.annotation.StringRes
import uk.thewyj.app.R

@StringRes
internal fun sessionMessageResource(code: String, verifying: Boolean = false): Int? = when (code) {
    "invalid_credentials" -> if (verifying) R.string.session_verification else R.string.session_invalid_credentials
    "login_rate_limited" -> R.string.session_login_rate_limited
    "login_guard_unavailable" -> R.string.session_login_guard_unavailable
    "account_banned" -> R.string.session_account_banned
    "account_changed_during_login" -> R.string.session_account_changed_during_login
    "account_rate_limited" -> R.string.session_account_rate_limited
    "task27_rate_limited" -> R.string.session_task27_rate_limited
    "login_client_mismatch" -> R.string.session_login_client_mismatch
    "canonical_session_invalid" -> R.string.session_canonical_session_invalid
    "password_reset_required" -> R.string.session_password_reset_required
    "password_change_required" -> R.string.session_password_change_required
    "password_unchanged" -> R.string.session_password_unchanged
    "reserved_username" -> R.string.session_reserved_username
    "username_exists" -> R.string.session_username_exists
    "username_invalid" -> R.string.session_username_invalid
    "username_required" -> R.string.session_username_required
    "username_too_long" -> R.string.session_username_too_long
    "secret_required" -> R.string.session_secret_required
    "secret_mismatch" -> R.string.session_secret_mismatch
    "secret_too_long" -> R.string.session_secret_too_long
    "account_temporarily_restricted" -> R.string.session_account_temporarily_restricted
    "account_unavailable" -> R.string.session_account_unavailable
    "account_deleted" -> R.string.session_account_deleted
    "session_generation_invalid" -> R.string.session_session_generation_invalid
    "app_refresh_invalid" -> R.string.session_app_refresh_invalid
    "app_session_revoked" -> R.string.session_app_session_revoked
    "app_refresh_expired" -> R.string.session_app_refresh_expired
    "app_refresh_reuse_detected" -> R.string.session_app_refresh_reuse_detected
    "app_refresh_incomplete" -> R.string.session_app_refresh_incomplete
    "task27_unavailable" -> R.string.session_task27_unavailable
    "policy_consent_required" -> R.string.session_policy_consent_required
    "network_unavailable" -> R.string.session_network_unavailable
    "invalid_server_response" -> R.string.session_invalid_server_response
    "policy_unavailable" -> R.string.session_policy_unavailable
    "app_device_mismatch" -> R.string.session_app_device_mismatch
    "authentication_required" -> R.string.session_authentication_required
    else -> null
}
