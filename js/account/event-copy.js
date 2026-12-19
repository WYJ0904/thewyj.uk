import { displayLanguage, translate } from '../core/locale.js?release=20261219-aeris-task62-fluid-navigation';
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

export const actionCopy = {
  'security': ["查看安全中心","View security center","セキュリティセンターを表示"],
  'devices': ["检查登录设备","Check signed-in devices","ログイン中の端末を確認"],
  'open': ["前往安全中心","Open security center","セキュリティセンターを開く"],
  'settings': ["核查安全设置","Review security settings","セキュリティ設定を確認"],
  'mfa': ["查看双重验证","View two-factor authentication","2要素認証を確認"],
  'urgent': ["立即核查安全","Review security now","今すぐセキュリティを確認"],
  'reset': ["重新配置安全","Set up security again","セキュリティを再設定"],
  'codes': ["查看恢复码","View recovery codes","リカバリーコードを確認"],
  'sessions': ["管理登录会话","Manage sessions","セッションを管理"],
  'review': ["立即核查设备","Check devices now","今すぐ端末を確認"],
  'active': ["查看活跃会话","View active sessions","有効なセッションを表示"],
  'status': ["核查安全状态","Check security status","セキュリティ状態を確認"],
  'account': ["检查账户安全","Check account security","アカウントの安全性を確認"],
  'accountState': ["查看账户状态","View account status","アカウントの状態を表示"],
  'password': ["前往修改密码","Change password","パスワードを変更"],
  'backups': ["打开备份中心","Open backups","バックアップを開く"],
  'recovery': ["查看恢复中心","View recovery center","復元センターを表示"],
  'recoveryState': ["检查恢复状态","Check restore status","復元状況を確認"],
  'privacy': ["打开隐私中心","Open privacy controls","プライバシー設定を開く"],
  'progress': ["查看处理进度","View progress","進捗を確認"],
  'report': ["查看结果报告","View report","結果レポートを表示"],
  'policy': ["查看隐私政策","View privacy policy","プライバシーポリシーを表示"],
  'benefits': ["查看会员权益","View membership benefits","会員特典を表示"],
  'orders': ["查看充值订单","View top-up orders","チャージ履歴を表示"],
  'renew': ["续费会员方案","Renew membership","会員プランを更新"],
  'plans': ["查看会员方案","View plans","会員プランを表示"],
  'details': ["查看权益明细","View benefit details","特典の詳細を表示"],
  'member': ["查看会员状态","View membership status","会員状況を確認"],
  'current': ["查看已生效权益","View active benefits","有効な特典を表示"],
  'ledger': ["前往核实待处理记录","Review pending entries","確認待ちの記録を表示"],
  'queue': ["打开离线恢复队列","Open offline recovery queue","オフライン復旧キューを開く"],
  'sync': ["查看同步状态","View sync status","同期状態を表示"],
  'service': ["查看服务状态","View service status","稼働状況を表示"],
  'ds': ["打开 DS 后台","Open DS administration","DS管理画面を開く"],
  'feedback': ["查看反馈","View feedback","フィードバックを表示"],
  'workflow': ["查看工作流","View workflows","ワークフローを表示"],
  'language': ["查看学习","View learning","学習画面を表示"],
  'continue': ["继续学习","Continue studying","学習を続ける"],
  'clipboard': ["打开云剪贴板","Open cloud clipboard","クラウドクリップボードを開く"],
};
export const noticeCopy = {
  'advice': ["密码安全建议","Password security advice","パスワードの安全性について"],
  'suggestion': ["您的密码已使用超过 30 天。可考虑更新为独立、足够长的密码。这只是建议，不会令密码到期、锁定账户或影响会员权益。","You’ve used your password for over 30 days. Consider changing to a long, unique password. This is optional. Your password won’t expire, your account won’t be locked and your membership is unaffected.","パスワードの使用期間が30日を超えました。長くて使い回していないパスワードへの変更をおすすめします。変更は任意です。パスワードの失効、アカウントのロック、会員特典への影響はありません。"],
  'replied': ["管理员已回复你的反馈","An admin replied to your feedback","フィードバックに管理者から返信が届きました"],
  'updated': ["反馈处理进度已更新","Feedback status updated","フィードバックの対応状況が更新されました"],
  'follow': ["打开对应反馈查看处理记录和后续安排。","Open the feedback to see the history and next steps.","フィードバックを開くと対応履歴と今後の予定を確認できます。"],
  'expired': ["自动化授权已失效","Automation authorization expired","自動処理の許可が失効しました"],
  'interrupted': ["自动化投递中断","Automation delivery interrupted","自動処理の配信が中断されました"],
  'unfinished': ["自动化未完成","Automation incomplete","自動処理が完了していません"],
  'history': ["请在工作流运行记录里查看原因。","See the workflow run history for details.","ワークフローの実行履歴で原因を確認してください。"],
  'steps': ["请在工作流运行记录中检查未完成的步骤。","Check unfinished steps in the workflow run history.","ワークフローの実行履歴で未完了のステップを確認してください。"],
  'check': ["有一笔记录建议核对","An entry needs review","確認をおすすめする記録があります"],
  'checkBody': ["请打开工作流的运行记录核对来源。建议不会修改账本。","Open the workflow run history to check the source. Suggestions do not change your ledger.","ワークフローの実行履歴で記録元を確認してください。提案によって家計簿が変更されることはありません。"],
  'matched': ["工作流已匹配","Workflow conditions met","ワークフローの条件を満たしました"],
  'reminder': ["工作流提醒","Workflow reminder","ワークフローのリマインダー"],
  'automation': ["已满足你设置的自动化分支，请查看运行记录。","Your automation matched the configured branch. See run history.","設定した自動処理の分岐条件を満たしました。実行履歴をご確認ください。"],
  'battle': ["单词PK 已结算","Vocabulary battle results are ready","単語対戦の結果が出ました"],
  'battleBody': ["可在语言学习的单词PK中查看本场战绩和错题。","Open Vocabulary battle under Language learning to see your results and mistakes.","語学学習の「単語対戦」から今回の結果と間違えた問題を確認できます。"],
  'plan': ["学习提醒","Study reminder","学習リマインダー"],
};
const eventActions = {
  profile_changed: 'security',
  password_changed: 'devices',
  password_reset: 'open',
  password_recovered: 'devices',
  email_changed: 'settings',
  mfa_enabled: 'mfa',
  mfa_disabled: 'urgent',
  mfa_changed: 'mfa',
  mfa_recovered: 'reset',
  recovery_used: 'codes',
  recovery_regenerated: 'security',
  session_revoked: 'sessions',
  refresh_reuse: 'review',
  new_session_login: 'active',
  logout_all: 'open',
  admin_force_logout: 'status',
  login_rate_limited: 'account',
  admin_ban_changed: 'accountState',
  password_advice: 'password',
  backup_export_created: 'backups',
  backup_restore_prechecked: 'backups',
  backup_restore_completed: 'recovery',
  backup_restore_failed: 'recoveryState',
  backup_restore_rolled_back: 'backups',
  privacy_consent_revoked: 'privacy',
  privacy_erasure_requested: 'progress',
  privacy_erasure_completed: 'report',
  privacy_account_erased: 'policy',
  membership_activated: 'benefits',
  membership_renewed: 'benefits',
  payment_order_rejected: 'orders',
  membership_expiring: 'renew',
  membership_expired: 'plans',
  membership_refunded: 'details',
  membership_revoked: 'member',
  entitlement_updated: 'current',
  sync_stalled_hints: 'ledger',
  sync_outbox_failed: 'queue',
  sync_recovered: 'sync',
  service_incident: 'service',
  service_recovered: 'service',
  ds_recharge_review: 'ds',
  workflow_action: 'workflow',
  workflow_status: 'workflow',
  feedback_progress: 'feedback',
  study_reminder: 'continue',
  vocabulary_pk: 'language',
};

// A source event identifies a system template. Only the original, reviewed
// variants qualify. Custom action text and legacy message variants stay intact.
const fixedEvents = {
  password_advice:[['advice','suggestion']],
  feedback_progress:[['replied','follow'],['updated','follow']],
  vocabulary_pk:[['battle','battleBody']],
  workflow_status:[['expired','history'],['unfinished','history'],['interrupted','steps']],
  workflow_action:[['check','checkBody'],['matched','automation'],['reminder','automation']],
};

export function inboxCopy(message, locale=displayLanguage()) {
  if (message.source !== 'security' || (locale !== 'en' && locale !== 'ja')) return message;
  const event=message.source_event || message.template_event || message.type;
  const securityEvent=message.type === 'security' && eventCopy(message.template_event,locale);
  const keys=Object.hasOwn(fixedEvents,event) ? fixedEvents[event] : [];
  const match=keys.find(([title,body])=>message.title===noticeCopy[title][0] && message.body===noticeCopy[body][0]);
  let title=message.title, body=message.body;
  if (securityEvent) {
    title=securityEvent.title;
    body=securityEvent.body;
  } else if (match) {
    title=translate(noticeCopy,match[0],{},locale);
    body=translate(noticeCopy,match[1],{},locale);
  } else if (event==='study_reminder' && message.title===noticeCopy.plan[0]) {
    title=translate(noticeCopy,'plan',{},locale);
  }
  let action_label=message.action_label;
  if (Object.hasOwn(eventActions,event)) {
    const id=eventActions[event];
    if (action_label===actionCopy[id][0]) action_label=translate(actionCopy,id,{},locale);
    else if (event==='password_advice' && action_label===actionCopy.open[0]) action_label=translate(actionCopy,'open',{},locale);
    else if (event==='sync_outbox_failed' && action_label===actionCopy.clipboard[0]) action_label=translate(actionCopy,'clipboard',{},locale);
  }
  return {title,body,action_label};
}
