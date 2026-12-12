// Only for immutable Task27 security templates. The stored originals remain authoritative.
const events = {
  profile_changed: {
    en: ["Profile updated","Your Aeris username has changed."],
    ja: ["アカウント情報を変更しました","Aeris のユーザー名が変更されました。"],
  },
  password_changed: {
    en: ["Password changed","Your password was changed and previous sessions were revoked."],
    ja: ["パスワードを変更しました","パスワードが変更され、それまでのセッションは無効になりました。"],
  },
  password_reset: {
    en: ["Password reset","An administrator reset your password. Previous sessions were revoked. Complete your existing two-factor check at next sign-in, then set a new password."],
    ja: ["パスワードがリセットされました","管理者がパスワードをリセットし、それまでのセッションを無効にしました。次回ログイン時は従来の2要素認証を完了してから新しいパスワードを設定してください。"],
  },
  password_recovered: {
    en: ["Password recovered","Your password was changed through account recovery. Your two-factor settings are unchanged. Previous sessions were revoked."],
    ja: ["パスワードを再設定しました","アカウントの復旧手続きでパスワードが変更されました。2要素認証の設定は維持され、それまでのセッションは無効になりました。"],
  },
  email_changed: {
    en: ["Linked email changed","Your verified email address changed and previous sessions were revoked. Contact support if you didn’t do this."],
    ja: ["登録メールアドレスを変更しました","確認済みのメールアドレスが変更され、それまでのセッションは無効になりました。心当たりがない場合はサポートにご連絡ください。"],
  },
  mfa_enabled: {
    en: ["Two-factor authentication enabled","Two-factor authentication was enabled and previous sessions were revoked."],
    ja: ["2要素認証を有効にしました","2要素認証が有効になり、それまでのセッションは無効になりました。"],
  },
  mfa_disabled: {
    en: ["Two-factor authentication disabled","Two-factor authentication was disabled and previous sessions were revoked. Contact support if you didn’t do this."],
    ja: ["2要素認証を無効にしました","2要素認証とそれまでのセッションが無効になりました。心当たりがない場合はサポートにご連絡ください。"],
  },
  mfa_changed: {
    en: ["Two-factor method changed","Your two-factor authentication method changed and previous sessions were revoked."],
    ja: ["2要素認証の方法を変更しました","2要素認証の方法が変更され、それまでのセッションは無効になりました。"],
  },
  mfa_recovered: {
    en: ["Two-factor authentication disabled through recovery","Your password and a single-use recovery code were used to recover your account. Previous sessions and recovery codes were revoked."],
    ja: ["復旧手続きで2要素認証を解除しました","パスワードと使い捨てのリカバリーコードでアカウントを復旧しました。それまでのセッションとリカバリーコードは無効になりました。"],
  },
  recovery_used: {
    en: ["Recovery code used","A single-use code was used to verify your account. That code is no longer valid."],
    ja: ["リカバリーコードが使用されました","本人確認に使い捨てのリカバリーコードが使用されました。このコードは再利用できません。"],
  },
  recovery_regenerated: {
    en: ["Recovery codes regenerated","All old recovery codes were revoked. Keep the newly displayed codes safe."],
    ja: ["リカバリーコードを再発行しました","以前のリカバリーコードはすべて無効になりました。今回表示された新しいコードを安全に保管してください。"],
  },
  session_revoked: {
    en: ["Session revoked","Your selected session was revoked on the server."],
    ja: ["セッションを無効にしました","選択したセッションをサーバー上で無効にしました。"],
  },
  refresh_reuse: {
    en: ["Refresh credential reused","A device refresh credential was reused. The affected device session was revoked. Review your signed-in devices."],
    ja: ["更新用認証情報の再使用を検出しました","端末の更新用認証情報が再使用されたため、該当のセッションを無効にしました。ログイン中の端末を確認してください。"],
  },
  backup_export_created: {
    en: ["Account data export or encrypted backup created","A structured data export or encrypted backup was created for your account. Keep the file and passphrase safe."],
    ja: ["データの書き出しまたは暗号化バックアップが完了しました","このアカウントの構造化データまたは暗号化バックアップを作成しました。ファイルとパスフレーズを安全に保管してください。"],
  },
  backup_restore_prechecked: {
    en: ["Restore preview completed","The backup was checked and compared in read-only mode. No entries were written."],
    ja: ["復元前の確認が完了しました","読み取り専用でバックアップの検証と差分の確認を行いました。記録の書き込みはありません。"],
  },
  backup_restore_completed: {
    en: ["Backup restored","Your encrypted backup was restored after verification. Duplicates were skipped and conflict protection remained in place."],
    ja: ["バックアップを復元しました","本人確認後に暗号化バックアップを復元しました。重複をスキップし、競合からデータを保護しました。"],
  },
  backup_restore_failed: {
    en: ["Restore failed","The restore could not finish. Writing has stopped. Check the restore report."],
    ja: ["復元に失敗しました","復元が完了しなかったため書き込みを中断しました。復元レポートをご確認ください。"],
  },
  backup_restore_rolled_back: {
    en: ["Restore failed and was rolled back","An error occurred during restore. New entries from this attempt were removed. Existing entries were preserved."],
    ja: ["復元に失敗し、変更を取り消しました","復元中にエラーが発生したため、今回追加した記録を取り消しました。既存の記録は変更されていません。"],
  },
  privacy_consent_revoked: {
    en: ["Optional consent withdrawn","You withdrew optional data processing consent or access. Related processing stopped and applicable sharing links were revoked."],
    ja: ["任意の同意を撤回しました","任意のデータ処理への同意またはアクセス許可を撤回しました。関連する処理を停止し、該当する共有リンクを無効にしました。"],
  },
  privacy_erasure_requested: {
    en: ["Data deletion request accepted","Additional verification succeeded. Related access was revoked immediately. Secure deletion is in progress."],
    ja: ["データ削除の申請を受け付けました","追加認証が完了し、関連するアクセス権を直ちに無効にしました。安全な削除処理を進めています。"],
  },
  privacy_erasure_completed: {
    en: ["Secure data deletion completed","D1 and R2 cleanup and protection against data reappearing are complete. View the report in privacy settings."],
    ja: ["データの安全な削除が完了しました","D1 と R2 の削除処理とデータの復活防止処理が完了しました。プライバシー設定で結果をご確認ください。"],
  },
  privacy_account_erased: {
    en: ["Account closed and data erasure started","Your account was closed and all sessions and device access were revoked. Related data is being erased under the privacy policy."],
    ja: ["アカウントを閉鎖し、データ削除を開始しました","アカウントを閉鎖し、すべてのセッションと端末の権限を無効にしました。プライバシーポリシーに従って関連データを削除しています。"],
  },
};

export function eventCopy(event, locale) {
  if (!Object.hasOwn(events,event) || (locale !== 'en' && locale !== 'ja')) return null;
  const [title,body] = events[event][locale];
  return { title, body };
}
