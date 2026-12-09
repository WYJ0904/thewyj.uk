package uk.thewyj.app.task36

import android.content.ClipDescription
import android.os.Build

object SensitiveClipboardDetector {
    private data class PatternRule(
        val reason: String,
        val label: String,
        val regex: Regex,
    )

    private val RULES = listOf(
        PatternRule(
            reason = "private_key",
            label = "私钥内容",
            regex = Regex("-----BEGIN\\s+(?:RSA\\s+|EC\\s+|DSA\\s+|OPENSSH\\s+|PGP\\s+)?PRIVATE\\s+KEY-----", RegexOption.IGNORE_CASE),
        ),
        PatternRule(
            reason = "api_key",
            label = "API Key / 访问令牌",
            regex = Regex("\\b(?:sk-(?:proj-|live-|test-)?[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9_]{24,}|github_pat_[A-Za-z0-9_]{24,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{30,}|xox[bpoa]-[A-Za-z0-9-]{16,})\\b"),
        ),
        PatternRule(
            reason = "bearer_token",
            label = "Bearer 凭据",
            regex = Regex("\\bBearer\\s+[A-Za-z0-9._~+/-]{20,}=*", RegexOption.IGNORE_CASE),
        ),
        PatternRule(
            reason = "credential_pair",
            label = "密码或凭据字段",
            regex = Regex("(?:^|[\\s;,])(?:[A-Za-z0-9_.-]{0,24}[_-])?(?:password|passwd|passphrase|api[_-]?key|secret[_-]?key|access[_-]?token|refresh[_-]?token|session[_-]?token|cookie|authorization)\\s*[:=]\\s*\\S{6,}", RegexOption.IGNORE_CASE),
        ),
        PatternRule(
            reason = "recovery_code",
            label = "一次性恢复码",
            regex = Regex("(?:[A-Z2-7]{4,8}-[A-Z2-7]{4,8}(?:\\s+|\\n|$)){3,}"),
        ),
        PatternRule(
            reason = "otp_code",
            label = "短信或双重验证验证码",
            regex = Regex("(?:验证码|校验码|动态码|安全码|一次性密码|verification\\s*code|one[-\\s]?time\\s*(?:code|password|pin)|passcode|2fa|mfa|otp)[^\\n]{0,40}?\\b\\d{4,8}\\b|\\b\\d{4,8}\\b[^\\n]{0,24}?(?:验证码|校验码|动态码|verification\\s*code|one[-\\s]?time|passcode|2fa|otp)", RegexOption.IGNORE_CASE),
        ),
    )

    fun detect(text: String, systemSensitive: Boolean = false): SensitiveDetectionResult {
        if (systemSensitive) {
            return SensitiveDetectionResult(
                sensitive = true,
                reason = "system_sensitive",
                label = "系统已标记为敏感内容 (EXTRA_IS_SENSITIVE)",
            )
        }
        val source = text
        if (source.isBlank()) return SensitiveDetectionResult(sensitive = false)
        for (rule in RULES) {
            if (rule.regex.containsMatchIn(source)) {
                return SensitiveDetectionResult(sensitive = true, reason = rule.reason, label = rule.label)
            }
        }
        return SensitiveDetectionResult(sensitive = false)
    }

    fun isClipMarkedSensitive(description: ClipDescription?): Boolean {
        if (description == null) return false
        val extras = description.extras ?: return false
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            extras.getBoolean(ClipDescription.EXTRA_IS_SENSITIVE, false)
        } else {
            extras.getBoolean("android.content.extra.IS_SENSITIVE", false)
        }
    }
}
