// The existing Chinese template remains the default. Only explicitly structured
// system events opt in. Persist the rendered text, never a second copy of the
// account or its template parameters.
import {formatDateTime,formatNumber} from '../../js/core/locale.js';

export const systemTemplates = {
  processed: [["Payment verified","Payment for order {order} ({plan}) was verified. Sign in to view your membership details."],["お支払いを確認しました","注文 {order}（{plan}）のお支払いを確認しました。会員情報はログインしてご確認ください。"]],
  refund_mail: [["Refund recorded and benefits withdrawn","A refund was recorded for order {order}. The corresponding membership period has been withdrawn. Contact an admin if you have questions."],["返金の記録と特典の取り消し","注文 {order} の返金を記録し、対応する会員期間を取り消しました。ご不明な点は管理者にお問い合わせください。"]],
  login_limit: [["Sign-in temporarily limited","Repeated failed sign-ins triggered rate limiting at {time}. If this wasn’t you, change your password and check your security settings."],["ログインを一時的に制限しました","{time}にログインの失敗が続いたため、試行回数を制限しました。心当たりがない場合は、パスワードを変更し、セキュリティ設定を確認してください。"]],
  logout: [["Signed out on all devices","You signed out on all devices at {time}. All active sessions ended immediately."],["すべての端末からログアウトしました","{time}にすべての端末からログアウトする操作を行いました。すべてのセッションは直ちに終了しました。"]],
  changed: [["Password changed","Your password changed at {time}. Previous sessions were revoked. If this wasn’t you, contact support immediately."],["パスワードが変更されました","{time}にログインパスワードが変更され、以前のセッションは無効になりました。心当たりがない場合は、すぐにサポートにお問い合わせください。"]],
  reset: [["An admin reset your password","An authorized admin reset your password and revoked existing sessions at {time}. Sign in again with your new credentials."],["管理者がパスワードをリセットしました","{time}に権限のある管理者がパスワードをリセットし、以前のセッションを無効にしました。新しい認証情報でログインしてください。"]],
  unblocked: [["Account restriction lifted","The ban on your account was lifted at {time}. You can use your account again."],["アカウントの利用制限が解除されました","{time}に利用停止が解除されました。アカウントを再び利用できます。"]],
  forced: [["An admin signed you out on all devices","An admin ended all your device sessions at {time}. Sign in again and check your account security."],["管理者がすべての端末をログアウトさせました","{time}に管理者がすべての端末のセッションを終了しました。再度ログインして、アカウントの安全を確認してください。"]],
  session: [["New sign-in detected","Your account was accessed through {client} at {time}.{agent} If this wasn’t you, change your password and sign out of other sessions immediately in the security center."],["新しいログインを検出しました","{time}に{client}からログインがありました。{agent}心当たりがない場合は、すぐにセキュリティセンターでパスワードを変更し、ほかのセッションからログアウトしてください。"]],
  activated: [["Membership activated · {plan}","Payment for order {order} ({plan}) was verified at {time}. Your benefits took effect immediately."],["会員プランが有効になりました・{plan}","{time}に注文 {order}（{plan}）のお支払いを確認しました。特典は直ちに有効になりました。"]],
  renewed: [["Membership renewed · {plan}","Payment for order {order} ({plan}) was verified at {time}. Your renewed benefits took effect immediately."],["会員プランを更新しました・{plan}","{time}に注文 {order}（{plan}）のお支払いを確認しました。更新した特典は直ちに有効になりました。"]],
  rejected: [["Payment not verified · {order}","Payment for order {order} ({plan}) could not be verified at {time}. Check the order status or contact support if you have questions."],["お支払いを確認できませんでした・{order}","{time}に注文 {order}（{plan}）のお支払いを確認できませんでした。注文状況を確認するか、サポートにお問い合わせください。"]],
  refunded: [["Refund recorded · {order}","A refund for order {order} was recorded at {time}. The associated membership benefits were withdrawn."],["返金を記録しました・{order}","{time}に注文 {order} の返金を記録し、対応する会員特典を取り消しました。"]],
  membership: [["Membership status updated","Your membership was updated at {time}. Action: {action}. Current plan: {plan}."],["会員情報が変更されました","{time}に会員情報が変更されました。操作：{action}。現在のプラン：{plan}。"]],
  level: [["Membership tier updated","Your membership changed to “{plan}” at {time}."],["会員ランクが変更されました","{time}に会員プランが「{plan}」に変更されました。"]],
  cancelled: [["Membership benefits canceled","Your membership changed to “{plan}” at {time}."],["会員特典が取り消されました","{time}に会員プランが「{plan}」に変更されました。"]],
  rights: [["Feature access updated","Access to “{feature}” changed to “{status}” at {time}."],["機能の利用権限が変更されました","{time}に「{feature}」の利用権限が「{status}」に変更されました。"]],
  expiring: [["Membership expires soon · {plan}","Your “{plan}” membership expires at {time}. Its cloud benefits will end automatically. Your existing local data won’t be deleted."],["会員期限が近づいています・{plan}","「{plan}」の有効期限は{time}です。期限後はクラウド特典が自動的に終了します。端末の既存データは削除されません。"]],
  expired: [["Membership expired · {plan}","Your “{plan}” membership expired at {time}. The paid cloud benefits have ended. Your existing local records are safe."],["会員期限が切れました・{plan}","{time}に「{plan}」の有効期限が切れ、対象の有料クラウド特典が終了しました。端末の記録は保持されています。"]],
  pending: [["Ledger entries awaiting review: {count}","As of {time}, {count} entries have been waiting for review for more than 24 hours. Open Finance to confirm or dismiss them."],["確認待ちの明細が{count}件あります","{time}現在、24時間以上確認されていない明細候補が{count}件あります。家計簿で内容を確認し、確定するか無視してください。"]],
  caught_up: [["Pending entries resolved","The review backlog was cleared at {time}. Cloud sync is back to normal."],["未処理の同期記録が解消されました","{time}に確認待ちの明細がすべて処理され、クラウド同期が正常に戻りました。"]],
  incident: [["Service disruption · {area}","Since {time}, {area} has been slow or intermittently unavailable. Local drafts and queues are unaffected. See the status page for updates."],["サービスの不調・{area}","{time}から{area}で接続が不安定になるか、応答が遅くなる場合があります。端末の下書きとキューには影響ありません。最新情報は稼働状況ページでご確認ください。"]],
  recovered: [["Service restored · {area}","{area} returned to normal at {time}. Changes queued while offline will sync automatically."],["サービスが復旧しました・{area}","{time}に{area}が復旧しました。オフライン中にキューに保存された変更は自動的に同期されます。"]],
  queue_failed: [["Sync needs attention · {operation}","“{operation}” failed to sync after multiple attempts ({time}{code}). Open the offline recovery queue to retry or discard it."],["同期の確認が必要です・{operation}","「{operation}」を繰り返し試みましたが同期できませんでした（{time}{code}）。オフライン復元のキューから再試行または破棄してください。"]],
  queue_done: [["Sync restored · {operation}","“{operation}” was successfully submitted to the cloud at {time}."],["同期が復旧しました・{operation}","{time}に「{operation}」をクラウドに送信しました。"]],
  exported: [["Account data export created","At {time} you exported data in {format} format. Records: {count}. Keep your backup file and passphrase safe."],["アカウントデータを書き出しました","{time}に{format}形式でデータを{count}件書き出しました。バックアップファイルとパスフレーズを安全に保管してください。"]],
  restored: [["Account data restored","Restore job {job} completed at {time}. Added: {count}. Identical records skipped: {skipped}."],["アカウントデータを復元しました","復元ジョブ {job} が{time}に完了しました。追加は{count}件、同一内容のためスキップした記録は{skipped}件です。"]],
  rollback: [["Restore failed and was rolled back","Restore job {job} failed at {time} (code: {error}). Newly created records were rolled back. Existing ledger entries are intact."],["復元に失敗し、変更を取り消しました","復元ジョブ {job} で{time}にエラー（{error}）が発生し、新規作成された記録を元に戻しました。既存の明細には影響ありません。"]],
  feedback_replied: [["An admin replied to your feedback","Open the feedback to see the history and next steps."],["フィードバックに管理者から返信が届きました","フィードバックを開くと対応履歴と今後の予定を確認できます。"]],
  feedback_updated: [["Feedback status updated","Open the feedback to see the history and next steps."],["フィードバックの対応状況が更新されました","フィードバックを開くと対応履歴と今後の予定を確認できます。"]],
  clipboard_sync: [["Cloud clipboard sync needs attention","{label} ({code}). Open Cloud clipboard to check the offline queue or device permissions."],["クラウドクリップボードの同期に確認が必要です","{label}（{code}）。クラウドクリップボードを開いて、オフラインキューや端末の権限を確認してください。"]],
  pk_settled: [["Vocabulary battle results are ready","Open Vocabulary battle under Language learning to see your results and mistakes."],["単語対戦の結果が出ました","語学学習の「単語対戦」から今回の結果と間違えた問題を確認できます。"]],
  workflow_expired: [["Automation authorization expired","See the workflow run history for details."],["自動処理の許可が失効しました","ワークフローの実行履歴で原因を確認してください。"]],
  workflow_unfinished: [["Automation incomplete","See the workflow run history for details."],["自動処理が完了していません","ワークフローの実行履歴で原因を確認してください。"]],
  workflow_interrupted: [["Automation delivery interrupted","Check unfinished steps in the workflow run history."],["自動処理の配信が中断されました","ワークフローの実行履歴で未完了のステップを確認してください。"]],
  workflow_check: [["An entry needs review","Open the workflow run history to check the source. Suggestions do not change your ledger."],["確認をおすすめする記録があります","ワークフローの実行履歴で記録元を確認してください。提案によって家計簿が変更されることはありません。"]],
  workflow_matched: [["Workflow conditions met","Your automation matched the configured branch. See run history."],["ワークフローの条件を満たしました","設定した自動処理の分岐条件を満たしました。実行履歴をご確認ください。"]],
  workflow_reminder: [["Workflow reminder","Your automation matched the configured branch. See run history."],["ワークフローのリマインダー","設定した自動処理の分岐条件を満たしました。実行履歴をご確認ください。"]],
};

const actionLabels = {
  '查看安全中心': ['View security center', 'セキュリティセンターを表示'],
  '检查登录设备': ['Check signed-in devices', 'ログイン中の端末を確認'],
  '前往安全中心': ['Open security center', 'セキュリティセンターを開く'],
  '核查安全设置': ['Review security settings', 'セキュリティ設定を確認'],
  '查看双重验证': ['View two-factor authentication', '2要素認証を確認'],
  '立即核查安全': ['Review security now', '今すぐセキュリティを確認'],
  '重新配置安全': ['Set up security again', 'セキュリティを再設定'],
  '查看恢复码': ['View recovery codes', 'リカバリーコードを確認'],
  '管理登录会话': ['Manage sessions', 'セッションを管理'],
  '立即核查设备': ['Check devices now', '今すぐ端末を確認'],
  '查看活跃会话': ['View active sessions', '有効なセッションを表示'],
  '核查安全状态': ['Check security status', 'セキュリティ状態を確認'],
  '检查账户安全': ['Check account security', 'アカウントの安全性を確認'],
  '查看账户状态': ['View account status', 'アカウントの状態を表示'],
  '前往修改密码': ['Change password', 'パスワードを変更'],
  '打开备份中心': ['Open backups', 'バックアップを開く'],
  '查看恢复中心': ['View recovery center', '復元センターを表示'],
  '检查恢复状态': ['Check restore status', '復元状況を確認'],
  '打开隐私中心': ['Open privacy controls', 'プライバシー設定を開く'],
  '查看处理进度': ['View progress', '進捗を確認'],
  '查看结果报告': ['View report', '結果レポートを表示'],
  '查看隐私政策': ['View privacy policy', 'プライバシーポリシーを表示'],
  '查看会员权益': ['View membership benefits', '会員特典を表示'],
  '查看充值订单': ['View top-up orders', 'チャージ履歴を表示'],
  '续费会员方案': ['Renew membership', '会員プランを更新'],
  '查看会员方案': ['View plans', '会員プランを表示'],
  '查看权益明细': ['View benefit details', '特典の詳細を表示'],
  '查看会员状态': ['View membership status', '会員状況を確認'],
  '查看已生效权益': ['View active benefits', '有効な特典を表示'],
  '前往核实待处理记录': ['Review pending entries', '確認待ちの記録を表示'],
  '打开离线恢复队列': ['Open offline recovery queue', 'オフライン復旧キューを開く'],
  '查看同步状态': ['View sync status', '同期状態を表示'],
  '查看服务状态': ['View service status', '稼働状況を表示'],
  '打开 DS 后台': ['Open DS administration', 'DS管理画面を開く'],
  '查看反馈': ['View feedback', 'フィードバックを表示'],
  '查看工作流': ['View workflows', 'ワークフローを表示'],
  '查看学习': ['View learning', '学習画面を表示'],
  '继续学习': ['Continue studying', '学習を続ける'],
  '打开云剪贴板': ['Open cloud clipboard', 'クラウドクリップボードを開く'],
};

export function systemActionLabel(label, locale) {
  if ((locale !== 'en' && locale !== 'ja') || !Object.hasOwn(actionLabels, label)) return null;
  return actionLabels[label][locale === 'ja' ? 1 : 0];
}

const areas = {
  finance_sync_failure_rate: ['Finance sync','家計簿の同期'],
  r2_storage_errors: ['Secure file transfers','安全なファイル転送'],
  auth_sso_failure_spike: ['Account sign-in','アカウントログイン'],
};

export function systemNotificationText(template, locale, createdAt) {
  if ((locale !== 'en' && locale !== 'ja') || !Object.hasOwn(systemTemplates,template.id)) return null;
  const column = locale === 'ja' ? 1 : 0;
  const params = {...template};
  const instant = new Date(template.at || createdAt);
  if (!Number.isFinite(instant.getTime())) return null;
  params.time = formatDateTime(instant,{
    timeZone:'Asia/Shanghai', year:'numeric',month:'2-digit',day:'2-digit',
    hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23',timeZoneName:'shortOffset',
  },locale);
  if (template.id === 'session') {
    params.client = template.android ? ['the Android app','Android アプリ'][column] : ['a new web session','新しいウェブセッション'][column];
    params.agent = template.agent ? ['\nClient: ','\nクライアント：'][column] + template.agent + '\n' : '';
  }
  if (template.id === 'membership') {
    const actions = {grant:['grant','付与'],extend:['extend','延長'],cancel:['cancel','取り消し'],cancel_all:['cancel all','すべて取り消し']};
    if (Object.hasOwn(actions,template.action)) params.action = actions[template.action][column];
  }
  if (template.id === 'rights') {
    params.status = (template.allowed === false ? ['disabled','無効'] : template.allowed === true ?
      ['granted','許可'] : ['plan default','プランの既定値'])[column];
  }
  if (template.id === 'incident' || template.id === 'recovered') {
    params.area = (Object.hasOwn(areas,template.area) ? areas[template.area] : ['Core cloud services','主要クラウドサービス'])[column];
  }
  if (template.id === 'queue_failed') params.code = template.code ? ' · '+template.code : '';
  if (template.id === 'clipboard_sync' && (!params.label || params.label === '云剪贴板同步异常')) {
    params.label = ['Cloud clipboard sync error','クラウドクリップボード同期エラー'][column];
  }
  const [title,body]=systemTemplates[template.id][column];
  let complete=true;
  const render=text=>text.replace(/\{(\w+)\}/g,(_,key)=>{
    if (!Object.hasOwn(params,key) || params[key]==null) { complete=false; return ''; }
    return typeof params[key]==='number' ? formatNumber(params[key],{},locale) : String(params[key]);
  });
  const result={title:render(title),body:render(body)};
  return complete ? result : null;
}
