package uk.thewyj.app.core.auth

import androidx.annotation.StringRes
import uk.thewyj.app.R

object AuthInputPolicy {
    const val NEW_PASSWORD_MIN_LENGTH = 8
    data class Requirement(@param:StringRes val labelRes: Int, val satisfied: Boolean)
    private val common = setOf("password1!", "password123!", "password1234!", "qwerty123!", "welcome1!", "admin123!", "aeris12345!", "changeme1!")
    fun requirements(secret: String): List<Requirement> = listOf(
        Requirement(R.string.password_length, secret.codePointCount(0, secret.length) >= NEW_PASSWORD_MIN_LENGTH),
        Requirement(R.string.password_upper, secret.any { it in 'A'..'Z' }),
        Requirement(R.string.password_lower, secret.any { it in 'a'..'z' }),
        Requirement(R.string.password_digit, secret.any { it in '0'..'9' }),
        Requirement(R.string.password_symbol, Regex("[\\p{P}\\p{S}]").containsMatchIn(secret)),
    )
    fun isNewSecretValid(secret: String): Boolean = requirements(secret).all { it.satisfied } &&
        secret.codePointCount(0, secret.length) <= 128 && !Regex("[\\x00-\\x1f\\x7f]").containsMatchIn(secret) &&
        java.text.Normalizer.normalize(secret, java.text.Normalizer.Form.NFKC).lowercase(java.util.Locale.ROOT) !in common
    fun canSubmit(username: String, secret: String, registering: Boolean): Boolean =
        username.isNotBlank() && if (registering) isNewSecretValid(secret) else secret.isNotEmpty()
}
