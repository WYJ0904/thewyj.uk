import { translate } from '../core/locale.js?release=20261219-aeris-task57-loading';
export const securityCopy = {
  'noRecord': ["尚无记录","No records yet","記録はありません"],
  'off': ["未开启","Off","オフ"],
  'email': ["邮箱验证码","Email code","メール認証コード"],
  'totp': ["TOTP 验证器","Authenticator app (TOTP)","認証アプリ（TOTP）"],
  'passwordChanged': ["登录密码已修改","Password changed","パスワードを変更しました"],
  'passwordReset': ["管理员已重置密码","Password reset by an administrator","管理者がパスワードをリセットしました"],
  'recovered': ["账户密码已恢复","Account password recovered","アカウントのパスワードを復旧しました"],
  'emailChanged': ["绑定邮箱已变更","Linked email changed","登録メールアドレスを変更しました"],
  'enabled': ["双重验证已开启","Two-factor authentication enabled","2要素認証を有効にしました"],
  'disabled': ["双重验证已关闭","Two-factor authentication disabled","2要素認証を無効にしました"],
  'methodChanged': ["双重验证方式已变更","Two-factor authentication method changed","2要素認証の方法を変更しました"],
  'mfaRecovered': ["已通过独立程序恢复双重验证","Two-factor authentication restored through a separate recovery process","専用の復旧手続きで2要素認証を復元しました"],
  'used': ["一次性恢复码已使用","Single-use recovery code used","使い捨てのリカバリーコードを使用しました"],
  'regenerated': ["恢复码已重新生成","Recovery codes regenerated","リカバリーコードを再発行しました"],
  'revoked': ["登录会话已撤销","Session revoked","セッションを取り消しました"],
  'reuse': ["检测到刷新凭据重复使用","Refresh credential reuse detected","更新用の認証情報の再使用を検出しました"],
  'draft': ["草稿","Draft","下書き"],
  'sending': ["处理中，结果待核实","Processing · Unconfirmed","処理中・結果は未確認"],
  'sent': ["已提交邮件服务","Submitted to email service","メールサービスに送信依頼済み"],
  'partial': ["部分投递待处理","Some deliveries pending","一部の配信が保留中"],
  'accepted': ["服务已接受","Accepted by service","サービスで受け付け済み"],
  'queued': ["服务排队中","Queued by service","サービスで処理待ち"],
  'delivered': ["收件服务器已接受","Accepted by recipient server","受信サーバーで受け付け済み"],
  'failed': ["发送失败，可受控重试","Send failed · Restricted retry available","送信失敗・条件付きで再試行可能"],
  'rejected': ["服务已拒绝","Rejected by service","サービスが拒否"],
  'unknown': ["发送结果未知，需人工核实","Unknown result · Check manually","送信結果不明・手動確認が必要"],
  'pending': ["待发送","Pending","送信待ち"],
  'length': ["备份口令需在 10 到 256 个字符之间","Use 10–256 characters for the backup passphrase.","バックアップのパスフレーズは10～256文字で入力してください"],
  'limit': ["备份体积超过 16 MiB 单包上限","Backup exceeds the 16 MiB limit per package.","バックアップが1ファイルあたりの上限16 MiBを超えています"],
  'invalid': ["不是有效的 Aeris 加密备份容器","Invalid encrypted Aeris backup container.","Aerisの暗号化バックアップ形式が無効です"],
  'version': ["不支持的加密容器版本：{version}","Unsupported encrypted container version: {version}","未対応の暗号化形式のバージョン：{version}"],
  'passphrase': ["请输入至少 10 位解密口令","Enter a decryption passphrase of at least 10 characters.","復号用のパスフレーズを10文字以上で入力してください"],
  'metadata': ["加密算法 metadata 无效","Invalid encryption metadata.","暗号化方式のメタデータが無効です"],
  'kdf': ["KDF 迭代参数不在安全允许范围内","KDF iterations outside the permitted range.","鍵導出関数の反復回数が安全な範囲外です"],
  'header': ["加密容器头部参数损坏","Encrypted container header is damaged.","暗号化ファイルのヘッダーが破損しています"],
  'decrypt': ["本地解密验证失败：备份口令错误、密文或认证标签已损坏","Local decryption check failed. The passphrase is incorrect or the ciphertext or authentication tag is damaged.","端末で復号を確認できませんでした。パスフレーズが違うか、暗号文または認証タグが破損しています"],
  'format': ["解密后的备份数据格式损坏","The decrypted backup format is damaged.","復号したバックアップの形式が破損しています"],
  'digest': ["清单摘要与加密容器头签名不匹配","Manifest digest does not match the encrypted container header signature.","マニフェストのダイジェストが暗号化ファイルのヘッダー署名と一致しません"],
  'owner': ["账户已切换，请重新打开账户安全中心","Account changed. Reopen account security.","アカウントが変わりました。アカウントのセキュリティを開き直してください"],
  'cancelled': ["已取消当前验证步骤，未保存任何更改（当前登录状态保持不变）。","Verification cancelled. No changes were saved. You’re still signed in.","認証をキャンセルしました。変更は保存されず、ログイン状態も変わりません。"],
  'failure': ["操作失败","Action failed","操作に失敗しました"],
  'next': ["继续","Continue","続行"],
  'verify': ["完成安全验证","Verify your identity","本人確認"],
  'code': ["六位验证器验证码或一次性恢复码","Six-digit authenticator code or single-use recovery code","認証アプリの6桁のコードまたは使い捨てリカバリーコード"],
  'mailCode': ["六位邮件验证码","Six-digit email code","メールに届いた6桁の認証コード"],
  'check': ["验证码已交给邮件服务发送，请检查绑定邮箱。有效期约五分钟。","The code was submitted to the mail service. Check your linked inbox. It expires in about five minutes.","メールサービスに送信を依頼しました。登録済みの受信箱をご確認ください。有効期間は約5分です。"],
  'codeHint': ["请输入验证器当前验证码；无法使用验证器时，可输入一个未使用的恢复码。","Enter the current authenticator code. If you cannot use the app, enter an unused recovery code.","認証アプリの現在のコードを入力してください。アプリを使えない場合は未使用のリカバリーコードを入力してください。"],
  'stepUp': ["重新验证身份","Verify your identity again","本人確認をもう一度行う"],
  'password': ["当前登录密码","Current password","現在のパスワード"],
  'once': ["本次授权仅用于当前操作，约五分钟有效，只能使用一次。","This authorization is for this action only. It expires in about five minutes and can be used once.","この認証は今回の操作にのみ使用できます。有効期間は約5分で、1回限り有効です。"],
  'restart': ["账户已切换，请重新开始","Account changed. Start again.","アカウントが変わりました。最初からやり直してください"],
  'login': ["登录双重验证","Two-factor sign-in","ログイン時の2要素認証"],
  'set': ["设置新的登录密码","Set a new password","新しいパスワードを設定"],
  'newPassword': ["新密码（至少 8 位混合密码）","New password (at least 8 characters, mixed types)","新しいパスワード（複数の文字種を組み合わせて8文字以上）"],
  'repeat': ["再次输入新密码","Confirm new password","新しいパスワードを再入力"],
  'temporary': ["临时密码只能用于设置新密码。完成后请重新登录。","Use the temporary password only to set a new password. Sign in again afterwards.","仮パスワードは新しいパスワードの設定にのみ使用できます。完了後に再度ログインしてください。"],
  'changed': ["密码已修改，请使用新密码重新登录","Password changed. Sign in again with your new password.","パスワードを変更しました。新しいパスワードで再度ログインしてください"],
  'safe': ["妥善保存一次性恢复码","Keep your single-use recovery codes safe","使い捨てリカバリーコードの保管"],
  'codesHint': ["恢复码只显示这一次。每个码只能使用一次；重新生成会撤销全部旧码。请保存到安全位置。","These codes are shown only once. Each can be used once. Regenerating them revokes all previous codes. Store them securely.","コードは今回のみ表示され、各コードは1回しか使えません。再発行すると以前のコードはすべて無効になります。安全な場所に保管してください。"],
  'copy': ["复制恢复码","Copy recovery codes","リカバリーコードをコピー"],
  'saved': ["我已安全保存恢复码","I’ve stored the recovery codes securely","リカバリーコードを安全に保管しました"],
  'copied': ["已复制，请保存到安全位置。","Copied. Store them securely.","コピーしました。安全な場所に保管してください。"],
  'manual': ["无法复制，请手动安全保存。","Could not copy. Save them securely by hand.","コピーできませんでした。手動で安全に保管してください。"],
  'firstTest': ["步骤 1/3：请输入要绑定的邮箱。完成身份验证并输入 6 位邮箱验证码前，邮箱不会保存。（注意：当前测试环境启用了收件人白名单限制，仅授权测试邮箱可收信。）","Step 1 of 3. Enter an email address. It won’t be saved until you verify your identity and enter the six-digit email code. Only approved test addresses can receive mail in this environment.","ステップ1/3。登録するメールアドレスを入力してください。本人確認と6桁のメール認証コードの入力が完了するまでは保存されません。このテスト環境では許可されたアドレスにのみ送信できます。"],
  'first': ["步骤 1/3：请输入要绑定的邮箱。完成身份验证并输入 6 位邮箱验证码前，邮箱不会保存。","Step 1 of 3. Enter an email address. It won’t be saved until you verify your identity and enter the six-digit email code.","ステップ1/3。登録するメールアドレスを入力してください。本人確認と6桁のメール認証コードの入力が完了するまでは保存されません。"],
  'bind': ["绑定并验证邮箱","Link and verify email","メールアドレスを登録・確認"],
  'address': ["新邮箱地址","New email address","新しいメールアドレス"],
  'identity': ["下一步：验证身份","Next: verify identity","次へ（本人確認）"],
  'sendingCode': ["步骤 2/3：已完成身份验证，正在向 {email} 请求发送 6 位验证码（当前尚未绑定邮箱），请稍候。","Step 2 of 3. Identity verified. Requesting a six-digit code for {email}. This address is not linked yet. Please wait.","ステップ2/3。本人確認が完了し、{email}宛てに6桁のコードの送信を依頼しています。メールアドレスはまだ未登録です。しばらくお待ちください。"],
  'delivery': ["步骤 3/3：验证码已提交邮件服务（状态：{status}，尚未确认送达收件箱）。请输入发往 {email} 的 6 位数字验证码确认绑定；取消不会保存。","Step 3 of 3. Code submitted to the mail service ({status}). Inbox delivery is unconfirmed. Enter the six-digit code for {email} to link it. Cancelling saves nothing.","ステップ3/3。メールサービスに送信を依頼しました（{status}）。受信箱への到着は未確認です。{email}宛ての6桁のコードで登録を確定してください。キャンセルすると保存されません。"],
  'confirmEmail': ["步骤 3/3：确认邮箱验证码","Step 3 of 3. Confirm email code","ステップ3/3。メール認証コードの確認"],
  'bound': ["邮箱已验证并更新，旧会话已撤销，请重新登录","Email verified and updated. Previous sessions revoked. Sign in again.","メールアドレスを確認し更新しました。以前のセッションを取り消したため、再度ログインしてください"],
  'require': ["无法切换为邮箱双重验证：请先点击“绑定并验证邮箱”。现有双重验证保持不变，请勿提前删除验证器。","Link and verify your email before switching to email authentication. Your current method is unchanged. Do not remove your authenticator yet.","先にメールアドレスを登録・確認してください。現在の2要素認証は変わりません。まだ認証アプリの登録を削除しないでください。"],
  'sendEnable': ["步骤 2/3：已完成身份验证，正在向已验证邮箱 {email} 请求发送开启验证码（当前双重验证方式尚未变更），请稍候。","Step 2 of 3. Identity verified. Requesting an activation code for {email}. Your current method has not changed. Please wait.","ステップ2/3。本人確認が完了し、確認済みの{email}宛てに有効化コードの送信を依頼しています。現在の認証方法は変わっていません。しばらくお待ちください。"],
  'badConfig': ["验证器配置无效，请重新开始","Invalid authenticator setup. Start again.","認証アプリの設定が無効です。最初からやり直してください"],
  'setup': ["绑定 TOTP 验证器","Set up an authenticator app (TOTP)","認証アプリ（TOTP）を登録"],
  'six': ["验证器当前六位验证码","Current six-digit authenticator code","認証アプリの現在の6桁のコード"],
  'options': ["任选二维码、验证器链接或手动密钥添加账户。输入正确验证码后才会启用；取消不会改变现有登录保护。","Add your account by QR code, authenticator link or manual key. Enter a valid code to enable it. Cancelling keeps your current protection.","QRコード、認証アプリのリンク、手動設定キーのいずれかでアカウントを追加してください。正しいコードの入力後に有効になります。キャンセルしても現在の保護は変わりません。"],
  'open': ["在验证器 App 中打开","Open in authenticator app","認証アプリで開く"],
  'fallback': ["如未打开验证器或提示没有可处理的应用，请扫描二维码，或复制下面密钥手动添加。","If the app does not open or no compatible app is found, scan the QR code or copy the key below to set it up manually.","アプリが開かない場合や対応アプリがない場合は、QRコードをスキャンするか、以下のキーをコピーして手動で追加してください。"],
  'issuer': ["账户标签：Aeris · ","Account label: Aeris · ","アカウント名：Aeris・"],
  'parameters': ["参数：TOTP · SHA-1 · 6 位验证码 · 30 秒周期","TOTP · SHA-1 · 6 digits · 30-second period","TOTP・SHA-1・6桁・30秒間隔"],
  'copySecret': ["复制设置密钥","Copy setup key","設定キーをコピー"],
  'clock': ["若复制不可用，可选中密钥手动复制；添加后验证码仍不匹配时，请确认验证器时间自动同步并重新输入当前验证码。","If copying fails, select the key and copy manually. If codes still do not match, enable automatic time sync on the authenticator and enter the current code.","コピーできない場合はキーを選択して手動でコピーしてください。コードが一致しない場合は認証アプリの時刻の自動同期を確認し、現在のコードを入力し直してください。"],
  'qr': ["Aeris 验证器绑定二维码","Aeris authenticator setup QR code","Aeris認証アプリ設定用QRコード"],
  'qrError': ["二维码暂不可用，请使用验证器链接或手动密钥。","QR code unavailable. Use the app link or manual key.","QRコードを利用できません。リンクまたは手動設定キーを使用してください。"],
  'requested': ["已请求系统打开验证器；如没有打开，请使用二维码或手动复制密钥。此步骤尚未启用双重验证。","Requested the authenticator app. If it doesn’t open, use the QR code or copy the key manually. Two-factor authentication is not enabled by this step.","認証アプリの起動を要求しました。開かない場合はQRコードか設定キーを使用してください。この段階ではまだ2要素認証は有効になりません。"],
  'secretCopied': ["设置密钥已复制。请在验证器中手动添加 Aeris 账户，然后输入当前六位验证码。","Setup key copied. Add Aeris manually in your authenticator and enter the current six-digit code.","設定キーをコピーしました。認証アプリにAerisを手動で追加し、現在の6桁のコードを入力してください。"],
  'selectKey': ["当前环境无法自动复制，请选中上方设置密钥手动复制。","Automatic copying is unavailable. Select the key above and copy manually.","自動コピーできません。上のキーを選択して手動でコピーしてください。"],
  'switchCode': ["步骤 3/3：验证码已提交邮件服务（状态：{status}，尚未确认送达收件箱），请输入发往 {email} 的 6 位验证码确认切换；确认前原有双重验证不会改变。","Step 3 of 3. Code submitted to the mail service ({status}). Inbox delivery is unconfirmed. Enter the six-digit code for {email} to switch. Your current method remains in place until confirmed.","ステップ3/3。メールサービスに送信を依頼しました（{status}）。受信箱への到着は未確認です。{email}宛ての6桁のコードで変更を確定してください。確定までは現在の認証方法が維持されます。"],
  'confirmEnable': ["步骤 3/3：确认开启邮箱双重验证","Step 3 of 3. Enable email two-factor authentication","ステップ3/3。メールでの2要素認証を有効化"],
  'updated': ["双重验证已更新，请重新登录","Two-factor authentication updated. Sign in again.","2要素認証を更新しました。再度ログインしてください"],
  'security': ["账户安全","Account security","アカウントのセキュリティ"],
  'loading': ["正在读取安全状态…","Loading security status…","セキュリティ状態を読み込み中…"],
  'secret': ["登录密码","Password","ログインパスワード"],
  'advice': ["30 天提醒仅为个人安全建议，不强制修改。","The 30-day reminder is advice only. Password changes are optional.","30日ごとの通知は目安です。変更は必須ではありません。"],
  'change': ["修改密码","Change password","パスワードを変更"],
  'linked': ["绑定邮箱","Linked email","登録メールアドレス"],
  'mfa': ["双重验证","Two-factor authentication","2要素認証"],
  'method': ["当前方式：","Current method: ","現在の方法："],
  'optional': ["普通用户自主开启，不影响会员权益。","Optional for regular users. Membership benefits are unaffected.","一般ユーザーは任意で設定できます。会員特典に影響はありません。"],
  'codes': ["一次性恢复码","Single-use recovery codes","使い捨てリカバリーコード"],
  'backup': ["数据导出与加密备份","Export and encrypted backup","データのエクスポートと暗号化バックアップ"],
  'export': ["导出云端财务账目、审核候选与云端结构化通知（不含 Android 本地原始正文），支持加密恢复与只读预检。","Export cloud ledger entries, review candidates and structured cloud notifications. Original text on Android is excluded. Encrypted restore and read-only checks are available.","クラウドの家計簿、確認候補、構造化された通知をエクスポートします。Android端末内の原文は含みません。暗号化バックアップの復元と読み取り専用の事前確認に対応しています。"],
  'backupCenter': ["打开数据备份中心","Open backups","バックアップを開く"],
  'privacy': ["隐私与数据管理","Privacy and data controls","プライバシーとデータ管理"],
  'privacyHelp': ["查看云端与设备端数据分类、撤回可选处理授权、发起不可逆安全删除并查看结果报告。","Review cloud and device data categories, withdraw optional processing consent, request permanent deletion and view reports.","クラウドと端末上のデータ分類の確認、任意の処理への同意の撤回、取り消せないデータ削除の申請、結果の確認ができます。"],
  'privacyCenter': ["打开隐私控制中心","Open privacy controls","プライバシー設定を開く"],
  'devices': ["登录设备与会话","Devices and sessions","ログイン中の端末とセッション"],
  'models': ["Web 会话显示可确认的客户端类型，不推测具体设备型号。","Web sessions show the known client type. Device models are never inferred.","ウェブでは確認できたクライアントの種類を表示します。端末の機種は推測しません。"],
  'others': ["退出其他设备","Sign out other devices","ほかの端末からログアウト"],
  'all': ["退出全部设备","Sign out all devices","すべての端末からログアウト"],
  'activity': ["最近安全活动","Recent security activity","最近のセキュリティ履歴"],
  'last': ["最近修改：{time}","Last changed: {time}","最終変更：{time}"],
  'unavailable': ["历史修改时间未知，从功能启用后开始计算提醒。","Last change unknown. Reminders start when this feature is enabled.","前回の変更時刻は不明です。機能の有効化後から日数を計算します。"],
  'noEmail': ["尚未绑定已验证邮箱","No verified email linked","確認済みメールアドレスは未登録です"],
  'test': ["测试环境仅允许向授权测试邮箱发送验证码。","In this environment only approved test addresses can receive codes.","テスト環境では許可されたアドレスにのみ認証コードを送信できます。"],
  'changeEmail': ["更换邮箱","Change email","メールアドレスを変更"],
  'need': ["需先完成“绑定并验证邮箱”，才能切换为邮箱双重验证。","Link and verify an email address before switching to email authentication.","メール認証に切り替える前に、メールアドレスを登録・確認してください。"],
  'useEmail': ["使用邮箱","Use email","メールを使う"],
  'useApp': ["使用验证器","Use authenticator app","認証アプリを使う"],
  'notAvailable': ["新的验证方式设置尚未开放。","New authentication methods are not available yet.","新しい認証方法はまだ設定できません。"],
  'disable': ["关闭双重验证","Turn off two-factor authentication","2要素認証をオフ"],
  'remaining': ["剩余 {count} 个；已有恢复码无法再次查看。","Remaining: {count}. Existing codes cannot be viewed again.","残り{count}件。発行済みのコードは再表示できません。"],
  'turnOn': ["开启 TOTP 后可获得恢复码。","Enable TOTP to get recovery codes.","TOTPを有効にするとリカバリーコードが発行されます。"],
  'regenerate': ["重新生成恢复码","Regenerate recovery codes","リカバリーコードを再発行"],
  'created': ["创建：","Created: ","作成："],
  'seen': ["最近活动：","Last active: ","最終利用："],
  'logout': ["退出此会话","Sign out this session","このセッションからログアウト"],
  'browser': ["浏览器会话","Browser session","ブラウザセッション"],
  'thisSession': [" · 当前会话"," · Current session","・現在のセッション"],
  'noSessions': ["暂无有效会话。","No active sessions.","有効なセッションはありません。"],
  'event': ["账户安全操作","Account security action","アカウントのセキュリティ操作"],
  'noEvents': ["暂无记录","No records","記録はありません"],
  'profile': ["账户资料","Profile","プロフィール"],
  'rename': ["修改账号名","Change username","ユーザー名を変更"],
  'newName': ["新账号名","New username","新しいユーザー名"],
  'changedName': ["账号名已更新，下次登录请使用新账号名。","Username updated. Use it next time you sign in.","ユーザー名を変更しました。次回から新しいユーザー名でログインしてください。"],
  'changePassword': ["修改登录密码","Change password","ログインパスワードを変更"],
  'reauth': ["密码已修改，请重新登录","Password changed. Sign in again.","パスワードを変更しました。再度ログインしてください"],
  'confirmDisable': ["确认关闭双重验证","Turn off two-factor authentication?","2要素認証をオフにしますか？"],
  'agree': ["我确认关闭双重验证","I want to turn off two-factor authentication","2要素認証をオフにすることを確認しました"],
  'continue': ["继续验证","Continue verification","認証を続ける"],
  'disabledLogin': ["双重验证已关闭，请重新登录","Two-factor authentication turned off. Sign in again.","2要素認証をオフにしました。再度ログインしてください"],
  'confirmLogout': ["确认退出登录会话","Confirm sign-out","ログアウトの確認"],
  'logoutSelected': ["我确认退出所选设备","Sign me out on the selected devices","選択した端末からログアウトします"],
  'signIn': ["会话已退出，请重新登录","Session ended. Sign in again.","セッションを終了しました。再度ログインしてください"],
  'username': ["账号名","Username","ユーザー名"],
  'passwordState': ["登录密码状态","Password status","パスワードの状態"],
  'below': ["前往下方修改","Change below","下のフォームで変更"],
  'verifyEmail': ["绑定邮箱与验证","Email and verification","メールアドレスの登録と確認"],
  'twoFactor': ["双重验证（2FA）","Two-factor authentication (2FA)","2要素認証（2FA）"],
  'active': ["登录设备与活跃会话","Signed-in devices and active sessions","ログイン中の端末と有効なセッション"],
  'activeHint': ["仅显示可确认的客户端类型与活动时间，不推测未知设备型号。","Only confirmed client types and activity times are shown. Device models are never inferred.","確認できたクライアントの種類と利用時刻のみ表示します。端末の機種は推測しません。"],
  'history': ["密码、邮箱、双重验证与会话撤销记录（仅展示本人账户）。","Password, email, two-factor and session revocation history for your account only.","自分のアカウントのパスワード、メール、2要素認証、セッションの取り消しの履歴のみ表示します。"],
  'recovery': ["账户恢复入口","Account recovery","アカウントの復旧"],
  'locked': ["当前不可自助修改","Self-service changes unavailable","現在ご自身での変更はできません"],
  'strength': ["历史修改时间未知，建议定期检查强度（30 天提醒仅作参考）。","Last change unknown. Review password strength regularly. The 30-day reminder is optional guidance.","前回の変更時刻は不明です。定期的に強度を確認してください。30日ごとの通知は目安です。"],
  'verified': ["（已验证）"," (verified)","（確認済み）"],
  'restricted': [" · 当前环境仅允许授权测试收件邮箱"," · Approved test recipients only","・許可されたテストアドレスのみ"],
  'emailFirst': [" · 开启邮箱验证需先绑定并验证邮箱"," · Link and verify an email address first","・先にメールアドレスの登録と確認が必要です"],
  'setupApp': ["配置验证器","Set up authenticator app","認証アプリを設定"],
  'emailVerify': ["使用邮箱验证","Verify by email","メールで認証"],
  'notYet': ["暂未开放","Not available yet","現在利用できません"],
  'unused': ["当前剩余 {count} 个未使用的恢复码；已有恢复码无法再次查看。","Unused recovery codes: {count}. Existing codes cannot be viewed again.","未使用のリカバリーコードは残り{count}件です。発行済みのコードは再表示できません。"],
  'automatic': ["开启 TOTP 验证器后将自动生成一次性恢复码。","Enabling TOTP automatically generates single-use recovery codes.","TOTPを有効にすると使い捨てリカバリーコードが自動発行されます。"],
  'newCodes': ["重新生成","Regenerate","再発行"],
  'required': ["需先开启 TOTP","Enable TOTP first","先にTOTPを有効にしてください"],
  'signedIn': ["登录：","Signed in: ","ログイン："],
  'current': ["当前会话","Current session","現在のセッション"],
  'android': ["Android 客户端","Android app","Androidアプリ"],
  'web': ["Web 浏览器","Web browser","ウェブブラウザ"],
  'noActive': ["暂无有效登录会话。","No active sign-in sessions.","有効なログインセッションはありません。"],
  'empty': ["暂无安全事件记录","No security events","セキュリティ履歴はありません"],
  'cancel': ["已取消验证，安全设置未改变。","Verification cancelled. Your security settings are unchanged.","認証をキャンセルしました。セキュリティ設定は変更されていません。"],
  'signedOut': ["未登录","Signed out","未ログイン"],
  'read': ["读取中…","Loading…","読み込み中…"],
  'reading': ["正在读取账户安全状态…","Loading account security…","アカウントのセキュリティ状態を読み込み中…"],
  'basic': ["基础模式","Basic mode","基本モード"],
  'basicHint': ["当前运行环境仅启用基础密码管理，可使用下方表单修改密码。","Only basic password management is available here. Change your password using the form below.","この環境では基本的なパスワード管理のみ利用できます。下のフォームでパスワードを変更できます。"],
  'readError': ["读取失败","Could not load","読み込みに失敗しました"],
  'reload': ["重新加载安全状态","Reload security status","セキュリティ状態を再読み込み"],
  'failedOverview': ["无法读取账户安全概览，请稍后重试。","Cannot load account security. Try again later.","アカウントのセキュリティ情報を読み込めません。しばらくしてからお試しください。"],
  'policy': ["无法读取当前政策版本，请稍后重试","Cannot load current policies. Try again later.","現行のポリシーを読み込めません。しばらくしてからお試しください"],
  'consent': ["请主动勾选同意使用条款","Select the checkbox to agree to the terms.","利用規約への同意にチェックを入れてください"],
  'update': ["确认更新后的政策","Review updated policies","更新されたポリシーを確認"],
  'ack': ["我已阅读并同意当前使用条款，并已获提供隐私政策及安全与隐私说明。","I have read and agree to the current terms of use and have been provided with the privacy policy and security and privacy information.","現行の利用規約を読み、同意します。プライバシーポリシーとセキュリティおよびプライバシーに関する説明の提供を受けました。"],
  'forgot': ["找回密码与账户恢复","Password and account recovery","パスワードとアカウントの復旧"],
  'forgotHelp': ["普通密码重置保留已有双重验证。若同时丢失所有恢复方式，请联系 support@thewyj.uk。","A normal password reset keeps two-factor authentication enabled. If you have lost all recovery methods, contact support@thewyj.uk.","通常のパスワード再設定では既存の2要素認証が維持されます。すべての復旧手段を失った場合は support@thewyj.uk までご連絡ください。"],
  'reset': ["重置密码","Reset password","パスワードを再設定"],
  'lost': ["丢失验证器：独立恢复","Lost authenticator? Recover separately","認証アプリを紛失した場合の復旧"],
  'request': ["申请重置密码","Request password reset","パスワード再設定を申請"],
  'verifiedAddress': ["绑定的已验证邮箱","Linked verified email","登録済みの確認済みメールアドレス"],
  'choose': ["恢复方式","Recovery method","復旧方法"],
  'byEmail': ["已验证邮箱","Verified email","確認済みのメールアドレス"],
  'privacyHint': ["选择“已验证邮箱”时必须填写与该用户名绑定的邮箱；仅当信息完全匹配且满足发送条件时才会尝试发信，响应不泄露账户状态。","For email recovery, enter the address linked to this username. We only attempt delivery if all details match and sending is allowed. The response does not reveal account status.","メールで復旧する場合はこのユーザー名に登録したアドレスを入力してください。情報が完全に一致し、送信条件を満たす場合のみ送信を試みます。応答にアカウントの状態は含まれません。"],
  'resetVerify': ["验证并设置新密码","Verify and set a new password","認証して新しいパスワードを設定"],
  'digits': ["六位 TOTP 验证码","Six-digit TOTP code","6桁のTOTPコード"],
  'new': ["新密码","New password","新しいパスワード"],
  'resetDone': ["密码已重置，原双重验证保留。请关闭此窗口并重新登录。","Password reset. Your two-factor settings remain in place. Close this window and sign in again.","パスワードを再設定しました。2要素認証は維持されています。このウィンドウを閉じて再度ログインしてください。"],
  'separate': ["独立恢复双重验证","Recover two-factor authentication separately","2要素認証の専用復旧手続き"],
  'currentPassword': ["当前密码","Current password","現在のパスワード"],
  'separateHint': ["此流程需要当前密码及一个未使用的恢复码，成功后关闭原验证器并撤销全部旧会话。","Enter your current password and one unused recovery code. Success disables the previous authenticator and revokes all previous sessions.","現在のパスワードと未使用のリカバリーコードが1件必要です。成功すると以前の認証アプリが無効になり、以前のセッションがすべて取り消されます。"],
  'verifyCode': ["验证一次性恢复码","Verify single-use recovery code","使い捨てリカバリーコードを確認"],
  'recoveryCode': ["恢复码","Recovery code","リカバリーコード"],
  'restored': ["双重验证已通过独立程序恢复。请重新登录并重新配置。","Two-factor authentication recovered through the separate recovery process. Sign in and set it up again.","専用の手続きで2要素認証を復旧しました。再度ログインして設定し直してください。"],
  'categories': ["全部类别","All categories","すべてのカテゴリ"],
  'membership': ["会员权益","Membership benefits","会員特典"],
  'sync': ["同步恢复","Sync and recovery","同期と復旧"],
  'backups': ["备份隐私","Backups and privacy","バックアップとプライバシー"],
  'system': ["系统公告","Announcements","システムのお知らせ"],
  'admin': ["运营告警","Operational alerts","運用アラート"],
  'today': ["今天","Today","今日"],
  'yesterday': ["昨天","Yesterday","昨日"],
  'earlier': ["更早","Earlier","それ以前"],
  'expired': ["该通知操作已过期","This notification action has expired.","この通知の操作は期限切れです"],
  'adminOnly': ["仅授权管理员可访问 DS 后台","Only authorized administrators can access DS administration.","DSの管理画面には許可された管理者のみアクセスできます"],
  'snapshot': ["通知中心离线快照","Offline notification snapshot","通知のオフライン保存"],
  'receipt': ["同步个人通知已读状态","Sync notification read status","通知の既読状態を同期"],
  'inbox': ["消息与通知中心","Messages and notifications","メッセージと通知"],
  'readAll': ["全部标记已读","Mark all as read","すべて既読にする"],
  'total': ["全部已读 ({count})","Mark all read ({count})","すべて既読（{count}）"],
  'preferences': ["通知偏好","Notification preferences","通知設定"],
  'refresh': ["刷新通知","Refresh notifications","通知を更新"],
  'filter': ["通知状态筛选","Filter by read status","既読状態で絞り込み"],
  'category': ["业务分类筛选","Filter by category","カテゴリで絞り込み"],
  'list': ["通知列表","Notifications","通知一覧"],
  'previous': ["上一页","Previous page","前のページ"],
  'page': ["第 {page} 页","Page {page}","{page}ページ"],
  'nextPage': ["下一页","Next page","次のページ"],
  'detail': ["通知详情","Notification details","通知の詳細"],
  'any': ["全部","All","すべて"],
  'unread': ["未读","Unread","未読"],
  'readStatus': ["已读","Read","既読"],
  'archived': ["已归档","Archived","アーカイブ済み"],
  'acknowledge': ["明确确认消息","Acknowledge message","メッセージの確認"],
  'acknowledged': ["我已阅读并明确确认这条消息","I have read and acknowledge this message","このメッセージを読み、内容を確認しました"],
  'confirmRead': ["确认全部已读","Mark all as read?","すべて既読にしますか？"],
  'markCount': ["将 {count} 条消息标记为已读","Mark as read: {count}","{count}件を既読にする"],
  'readHint': ["此操作只更新普通阅读状态。需要明确确认的消息仍需逐条确认。","This updates read status only. Messages requiring acknowledgement must still be confirmed individually.","既読状態のみを更新します。確認が必要なメッセージは個別に確認してください。"],
  'readButton': ["确认标记已读","Confirm and mark as read","確認して既読にする"],
  'unreadTotal': ["{count} 条未读","Unread: {count}","未読{count}件"],
  'allRead': ["已全部阅读","All caught up","すべて既読です"],
  'countAll': ["全部标记已读 ({count})","Mark all as read ({count})","すべて既読にする（{count}）"],
  'countUnread': ["未读 ({count})","Unread ({count})","未読（{count}）"],
  'offline': ["当前处于离线或网络受限状态，正在展示本机最近缓存；标记已读将加入离线队列，联网后自动提交云端确认。","Your connection is offline or limited. Showing the latest local copy. Read receipts are queued and will sync when you reconnect.","オフラインまたは接続が制限されているため、端末に保存した最新の内容を表示します。既読状態は接続後に自動で同期します。"],
  'pendingSync': ["有 {count} 条已读状态正在等待后台队列同步至云端。","Read receipts waiting to sync: {count}.","既読状態の同期を待っている通知が{count}件あります。"],
  'pick': ["选择左侧一条通知，查看完整事件详情与快捷操作。","Select a notification to view details and actions.","通知を選択して詳細と操作を表示します。"],
  'localRead': ["已读（待同步）","Read (sync pending)","既読（同期待ち）"],
  'back': ["← 返回列表","← Back to list","← 一覧に戻る"],
  'sentTime': ["发送时间：","Sent: ","送信日時："],
  'urgent': ["紧急","Urgent","緊急"],
  'high': ["重要","Important","重要"],
  'expires': [" · 有效期至："," · Expires: ","・有効期限："],
  'action': ["前往处理","Take action","対応する"],
  'mark': ["标记已读","Mark as read","既読にする"],
  'explicit': ["明确确认","Acknowledge","確認する"],
  'restore': ["移出归档","Unarchive","アーカイブを解除"],
  'archive': ["归档","Archive","アーカイブ"],
  'emptyUnread': ["太好了，当前没有未读通知。","No unread notifications.","未読の通知はありません。"],
  'emptyArchive': ["暂无已归档的历史通知。","No archived notifications.","アーカイブ済みの通知はありません。"],
  'emptyCategory': ["「{category}」分类下暂无通知。","No notifications in “{category}”.","「{category}」の通知はありません。"],
  'emptyAll': ["暂无个人系统通知。","No personal system notifications.","個人宛てのシステム通知はありません。"],
  'notification': ["通知","Notification","通知"],
  'wait': ["待联网同步","Waiting to reconnect","接続後に同期"],
  'confirmed': ["已确认","Acknowledged","確認済み"],
  'localOnly': ["已标记本地已读，联网后将同步云端","Marked as read locally. Will sync when connected.","端末で既読にしました。接続後に同期します"],
  'readFailure': ["标记已读失败","Could not mark as read","既読にできませんでした"],
  'retry': ["重试加载","Try again","読み込みを再試行"],
  'syncFailure': ["无法同步通知列表，请检查网络连接。","Could not sync notifications. Check your connection.","通知を同期できません。接続を確認してください。"],
  'loadingPrefs': ["正在读取通知偏好设置…","Loading notification preferences…","通知設定を読み込み中…"],
  'prefsFailure': ["读取通知偏好失败","Could not load notification preferences","通知設定を読み込めませんでした"],
  'boundTo': ["已绑定 {email}","Linked to {email}","登録済み：{email}"],
  'unbound': ["未绑定已验证邮箱（可选邮件将不发送）","No verified address linked. Optional emails will not be sent.","確認済みのアドレスがないため、任意のメールは送信されません"],
  'renew': ["会员到期与续费提醒","Membership expiration and renewal","会員期限と更新のリマインダー"],
  'renewHint': ["在会员即将到期时于站内提醒；永久会员不受影响。","Receive an in-app reminder before expiry. Lifetime memberships are unaffected.","有効期限が近づくとサイト内でお知らせします。永久会員は対象外です。"],
  'issues': ["同步异常与离线恢复提醒","Sync issues and offline recovery","同期エラーとオフラインからの復旧"],
  'issuesHint': ["仅在持续同步积压或队列多次重试失败时提醒，不打扰正常自动同步。","Only receive alerts for persistent backlogs or repeated failures, never routine syncing.","同期が滞っている場合や再試行が続けて失敗した場合のみお知らせします。通常の自動同期では通知しません。"],
  'results': ["数据导出与备份结果通知","Export and backup results","エクスポートとバックアップの結果"],
  'resultsHint': ["包含加密备份导出与数据恢复完成通知；失败与回滚始终保留提醒。","Includes encrypted backup exports and completed restores. Failure and rollback alerts are always on.","暗号化バックアップのエクスポートと復元完了を通知します。失敗とロールバックの通知は常に有効です。"],
  'announcements': ["系统公告与服务状态通知","Announcements and service status","システムのお知らせと稼働状況"],
  'announcementHint': ["接收非强制性系统公告及服务恢复说明；重大政策或紧急事件仍按规范展示。","Receive optional announcements and service recovery updates. Critical policies and emergencies are still shown as required.","任意のお知らせやサービス復旧の案内を受け取ります。重要なポリシーや緊急のお知らせは引き続き表示されます。"],
  'optionalEmail': ["通过已验证邮箱接收上述可选提醒","Send these optional alerts to my verified email","上記の任意の通知を確認済みのメールでも受け取る"],
  'emailState': ["当前邮箱状态：{email}","Email status: {email}","メールの状態：{email}"],
  'essential': ["账户与安全必要通知（始终开启）","Essential account and security notices (always on)","必須のアカウント・セキュリティ通知（常にオン）"],
  'mandatory': ["新设备或新会话登录、密码变更、MFA 变更、会话撤销与隐私数据擦除通知不可退订。","You cannot disable alerts about new devices or sessions, password or MFA changes, revoked sessions or personal data erasure.","新しい端末やセッションでのログイン、パスワードや多要素認証の変更、セッションの取り消し、個人データの消去に関する通知は無効にできません。"],
  'fixed': ["必要通知 · 不可关闭","Required · Cannot be disabled","必須・オフにできません"],
  'channels': ["投递渠道说明：站内消息中心已启用；浏览器后台推送当前未启用且不强迫授权。","In-app notifications are on. Background browser push is off and permission is optional.","サイト内通知は有効です。ブラウザのバックグラウンド通知は無効で、許可は任意です。"],
  'saving': ["正在保存通知偏好…","Saving notification preferences…","通知設定を保存中…"],
  'savedPrefs': ["通知偏好已保存。","Notification preferences saved.","通知設定を保存しました。"],
  'saveError': ["保存失败","Could not save","保存できませんでした"],
  'notificationBadge': ["个人通知，{count} 条未读","Personal notifications, unread: {count}","個人宛ての通知、未読{count}件"],
  'emailReceived': ["已受理恢复请求，这不表示验证码已发送或送达。仅当用户名与该账户已验证绑定邮箱完全一致且符合发送条件时，才会尝试发送验证码；未收到时请核对信息或改用 TOTP / 一次性恢复码。","Request accepted. This does not confirm that a code was sent or delivered. We only attempt delivery when the username and verified email match and sending is allowed. If nothing arrives, check your details or use TOTP or a single-use recovery code.","申請を受け付けました。送信や到着を確認したわけではありません。ユーザー名と登録済みの確認済みアドレスが一致し、送信条件を満たす場合のみ送信を試みます。届かない場合は入力内容を確認するか、TOTPまたは使い捨てリカバリーコードをご利用ください。"],
  'recoveryReceived': ["已受理恢复请求。若账户存在且符合所选验证方式，请继续输入验证码并设置新密码。","Request accepted. If your account exists and supports this method, enter the code and set a new password.","申請を受け付けました。アカウントが存在し、選択した認証方法を利用できる場合はコードを入力し、新しいパスワードを設定してください。"],
};
const ui = (id, params) => id.startsWith('security.')
  ? translate(securityCopy, id.slice(9), params) : t(id,params);
import { t } from '../core/i18n.js?release=20261219-aeris-task57-loading';
import { inboxCopy } from './event-copy.js?release=20261219-aeris-task57-loading';
import { displayLanguage, formatDateTime } from '../core/locale.js?release=20261219-aeris-task57-loading';

import { updateCopyrightYear } from './policy-page.js?release=20261219-aeris-task57-loading';
import { POLICY_VERSIONS } from './policy-version.js?release=20261219-aeris-task57-loading';
import { wireNewPasswordField,wirePasswordVisibility } from './password-fields.js?release=20261219-aeris-task57-loading';
import { prefersReducedMotion } from '../core/motion.js?release=20261219-aeris-task57-loading';

const esc=value=>String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date=value=>value && Number.isFinite(Date.parse(value)) ? formatDateTime(new Date(value),{dateStyle:'short',timeStyle:'medium'}) : ui('security.noRecord');
const labels={get none(){return ui('security.off')},get email(){return ui('security.email')},get totp(){return ui('security.totp')}};
const eventLabels={get password_changed(){return ui('security.passwordChanged')},get password_reset(){return ui('security.passwordReset')},get password_recovered(){return ui('security.recovered')},get email_changed(){return ui('security.emailChanged')},get mfa_enabled(){return ui('security.enabled')},get mfa_disabled(){return ui('security.disabled')},get mfa_changed(){return ui('security.methodChanged')},get mfa_recovered(){return ui('security.mfaRecovered')},get recovery_used(){return ui('security.used')},get recovery_regenerated(){return ui('security.regenerated')},get session_revoked(){return ui('security.revoked')},get refresh_reuse(){return ui('security.reuse')}};
const mailLabels={get draft(){return ui('security.draft')},get sending(){return ui('security.sending')},get sent(){return ui('security.sent')},get partial(){return ui('security.partial')},get accepted(){return ui('security.accepted')},get queued(){return ui('security.queued')},get provider_delivered(){return ui('security.delivered')},get failed(){return ui('security.failed')},get rejected(){return ui('security.rejected')},get unknown(){return ui('security.unknown')},get pending(){return ui('security.pending')}};

export const privacyGlossary = {
  account_security: {
    title: ["Account details, sessions and permissions","アカウント情報・セッション・許可"],
    summary: ["Profile, sign-in credential digests, Web and Android sessions, TOTP, recovery codes and high-risk action audits.","プロフィール、認証情報のダイジェスト、ウェブ・Androidセッション、TOTP、リカバリーコード、重要な操作の監査記録。"],
    retention_policy: ["While your account exists. Challenges and expired sessions are cleared on expiry. Closing your account immediately revokes sessions and removes login credentials and two-factor keys.","アカウントの存続中は保持し、認証要求と期限切れのセッションは期限に従い削除します。退会時は全セッションを直ちに取り消し、ログイン情報と2要素認証鍵を消去します。"],
    retention_badge: ["Account lifetime · Sessions expire separately","アカウント存続中・セッションなどは期限あり"],
    residency_label: ["D1 for account and security data, device caches, session cookies and Android Keystore.","D1（アカウントと安全情報）、端末キャッシュ、セッションCookie、Android Keystore。"],
  },
  finance: {
    title: ["Ledger, categories and budgets","家計簿・カテゴリ・予算"],
    summary: ["Entries, income and expense categories, budgets, reference rates, AI-assisted decisions and device sync cursors.","帳簿、収支カテゴリ、予算、参考為替レート、AIによる判定、端末間同期の進捗情報。"],
    retention_policy: ["Retained at your discretion while the account exists, with no mandatory expiry. You can request permanent removal of cloud entries and AI observation records. Deletion markers prevent old copies from reappearing.","アカウント存続中は本人の希望に従って保持し、強制的な期限はありません。クラウドの帳簿とAIの観測記録はいつでも削除を申請でき、削除済みの印により再登録を防ぎます。"],
    retention_badge: ["Long term · Deletion available","長期保持・随時消去可能"],
    residency_label: ["D1 for the authoritative ledger and sync cursors, plus the offline device cache.","D1（正式な帳簿と同期の進捗情報）、端末のオフラインキャッシュ。"],
  },
  notifications_cloud: {
    title: ["Cloud payment notifications and reviews","クラウドの支払い通知と確認候補"],
    summary: ["Structured payment events, pending hints, review candidates, reconciliation evidence and aliases. Excludes full unrelated notifications and long AI text.","構造化された支払いイベント、確認待ちの情報、確認候補、照合データと別名です。支払いと無関係な通知全文やAIの長文は含まれません。"],
    retention_policy: ["Stop sync and clear structured cloud notifications and review hints at any time. Deletion markers prevent reappearance. Local Android Room history follows device settings of 7, 30, 90 or 365 days or unlimited (0), with legacy 1- and 3-day settings supported. Starred items are exempt.","クラウドの構造化通知と確認情報はいつでも同期停止・一括削除が可能です。削除済みの印で再登録を防ぎます。AndroidのRoom履歴は端末設定（7・30・90・365日または無期限の0、旧1・3日に対応）に従い、スター付きは自動削除されません。"],
    retention_badge: ["Cloud deletion · Independent local retention","クラウドは消去可能・端末は個別に保持"],
    residency_label: ["D1 for structured payment events and pending hints only, plus Android Room for local notification history.","D1（構造化された支払いイベントと確認情報のみ）、Android端末の通知履歴用Room。"],
  },
  files: {
    title: ["Private files, multipart uploads and access grants","非公開ファイル・分割アップロード・アクセス権限"],
    summary: ["Private file metadata, multipart sessions, sharing codes, download grants and Cloudflare R2 file data.","非公開ファイルの情報、分割アップロードのセッション、共有コード、ダウンロード権限とCloudflare R2のファイル本体。"],
    retention_policy: ["Retained until the chosen expiry date or revocation. Task22 and Task28 workers regularly remove revoked or expired objects and overdue incomplete multipart uploads.","指定した期限または取り消しまで保持します。取り消し済み・期限切れのオブジェクトと期限を超えた未完了の分割アップロードはTask22・Task28の定期処理で削除します。"],
    retention_badge: ["Share or file expiry, or manual deletion","共有・ファイルの期限または手動削除"],
    residency_label: ["D1 for metadata and grants, Cloudflare R2 for files and incomplete upload parts.","D1（メタデータと権限）、Cloudflare R2（ファイルとアップロード中の分割データ）。"],
  },
  temporary: {
    title: ["Temporary text, clipboard, rooms and sharing","一時テキスト・クリップボード・ルームと共有"],
    summary: ["Temporary shares, earlier room messages, encrypted room data, member public keys, invitation credential digests, report categories and linked temporary files.","一時共有、旧ルームのメッセージ、暗号文、メンバーの公開鍵、招待情報のダイジェスト、通報カテゴリ、関連する一時ファイル。"],
    retention_policy: ["Encrypted messages expire with the room or when its rolling limit is exceeded. Reports contain only member ID, time and category and are cleared at room closure or expiry. Other temporary items expire on their own schedules. Clipboard defaults are 14 days for regular items, 90 for favorites and 7 for images. Scheduled cleanup removes D1 and R2 content. Revoke, delete individually or clear all at any time.","暗号化メッセージはルームの期限切れまたは保持上限を超えると失効します。通報にはメンバーID、時刻、カテゴリのみ記録し、ルーム終了・期限切れの際に削除します。ほかの一時データは各項目の期限に従います。クリップボードは通常14日、お気に入り90日、画像7日です。定期処理でD1とR2から削除します。随時取り消し、個別削除、一括消去が可能です。"],
    retention_badge: ["Short term · Cleared after expiry","短期保持・期限後に削除"],
    residency_label: ["D1 for share metadata and room messages, Cloudflare R2 for temporary files.","D1（共有情報とルームメッセージ）、Cloudflare R2（一時共有ファイル）。"],
  },
  backups: {
    title: ["Encrypted backup and restore activity","暗号化バックアップと復元履歴"],
    summary: ["Export history, temporary restore plans including batch confirmations, and restore audits. The server never hosts your .wyjbackup files or backup passphrase.","出力履歴、バッチの確認結果を含む復元計画、復元監査記録。サーバーは.wyjbackupファイルやバックアップのパスフレーズを保管しません。"],
    retention_policy: ["Unsubmitted restore previews expire with the job. You can clear export and restore history metadata by category.","未送信の復元プレビューはジョブの期限に従い削除します。出力と復元の履歴情報はカテゴリ別に削除できます。"],
    retention_badge: ["Preview expires · History can be cleared","事前確認は期限あり・履歴は削除可能"],
    residency_label: ["D1 for job and history metadata only. Your offline .wyjbackup files are stored locally.","D1（ジョブと履歴のメタデータのみ）、本人が端末に保存するオフラインの.wyjbackupファイル。"],
  },
  support: {
    title: ["Support, email and feedback","お問い合わせ・メール・フィードバック"],
    summary: ["Security and support threads, email delivery status, feedback, votes and membership payment reconciliation.","セキュリティ関連メールと問い合わせスレッド、配信状況、フィードバック、投票、会員料金の照合。"],
    retention_policy: ["Incoming support threads are retained for 180 days by default and processed by scheduled cleanup after expiry. Membership orders and security delivery records are retained as needed for compliance and reconciliation. You can clear product feedback.","問い合わせの受信スレッドは既定で180日保持し、期限後に定期削除します。会員注文とセキュリティ関連の配信記録は法令遵守と照合に必要な範囲で保持します。フィードバックはご自身で消去できます。"],
    retention_badge: ["Email threads 180 days · Order exceptions apply","メールは180日・注文と照合に例外あり"],
    residency_label: ["D1 for compliance, security audits and support conversations.","D1（法令遵守、セキュリティ監査、お問い合わせ）。"],
  },
  learning: {
    title: ["Study profiles, reviews, workflows and cloud caches","学習プロフィール・復習・ワークフロー・クラウドキャッシュ"],
    summary: ["Adaptive English and math practice, review events, mastery, favorite tools, automation grants, run history, private templates and cached Workers AI explanations.","英語・数学の学習記録、復習イベント、習得状況、お気に入りのツール、自動処理の許可、実行履歴、非公開テンプレート、Workers AIの解説キャッシュ。"],
    retention_policy: ["Retained while your account exists to maintain progress. Temporary practice sessions and AI explanation caches expire. Clearing this category removes all study and review data, including shared battles and reports, deletes automations and private templates, and revokes shares. Run history is kept for 30 days.","進捗を維持するためアカウント存続中は保持します。一時練習セッションとAI解説キャッシュは期限後に削除します。このカテゴリの消去では、共有の対戦と通報を含む学習・復習データ、自動処理、非公開テンプレートを削除し、共有を取り消します。実行履歴は30日間保持します。"],
    retention_badge: ["Long term · Sessions and AI caches expire","長期保持・セッションとAIキャッシュは期限あり"],
    residency_label: ["D1 for synced data and AI cache, plus browser and device offline storage.","D1（同期データとAIキャッシュ）、ブラウザと端末内のオフライン保存。"],
  },
  finance_ai_assistance: {
    title: ["Finance AI verification (Workers AI)","家計簿AIによる確認（Workers AI）"],
    description: ["Only when local rules cannot determine the amount paid, submit redacted candidate amounts and limited merchant labels to Cloudflare Workers AI. Never send full notification text.","端末のルールで実際の支払額を特定できない場合に限り、機密情報を除いた金額候補と制限付きの店舗ラベルをCloudflare Workers AIに送信します。通知全文は送信しません。"],
    revoke_effect: ["Stops new finance AI calls immediately and invalidates pending suggestions. Confirmed entries are unchanged.","家計簿AIの新たな呼び出しを直ちに停止し、未確定の提案を無効化します。確定した記帳には影響しません。"],
  },
  cloud_notification_sync: {
    title: ["Structured notification and review sync","構造化された通知と確認待ちデータの同期"],
    description: ["Allow authorized devices to sync redacted or structured payment events, unconfirmed amounts and review results.","許可した端末から、機密情報を除去または構造化した支払いイベント、未確定の金額情報、確認結果を同期します。"],
    revoke_effect: ["Immediately blocks new uploads and incremental writes to notification and pending review endpoints. Existing entries remain unchanged.","通知および確認待ちのAPIへの新規アップロードと差分書き込みを直ちに停止します。既存の帳簿は変わりません。"],
    os_action_notice: ["Withdrawing consent here stops new cloud collection and storage of structured notifications and pending hints immediately. Disable Android notification access and accessibility, or clear local Room history, separately in system or app settings.","ここで同意を撤回すると、新たな認識イベントや確認情報のクラウドでの受信と保存が直ちに停止します。Androidの通知へのアクセスとユーザー補助の停止、端末のRoom履歴の削除は、端末またはアプリの設定で別途行ってください。"],
  },
  learning_ai_explanation: {
    title: ["AI study explanations and cache","学習AIによる解説とキャッシュ"],
    description: ["Use cloud AI for study and review explanations, and cache redacted solutions.","学習と復習にクラウドAIの解説を利用し、機密情報を除いた解説を保存します。"],
    revoke_effect: ["Stops creating new personal explanation caches. Basic practice and manual review remain available.","個人用のAI解説キャッシュの新規作成を停止します。基本練習と手動復習は引き続き利用できます。"],
  },
  active_shares_and_grants: {
    title: ["Active shares and file download grants","有効な共有とファイルダウンロード権限"],
    description: ["Revoke all your active temporary links and private file sharing and download tokens at once.","有効な一時共有リンクと非公開ファイルの共有・ダウンロードトークンをまとめて取り消します。"],
    revoke_effect: ["Immediately revokes active shares, room access and download grants. Old links stop working.","有効な共有、ルームへのアクセス、ダウンロード権限を直ちに取り消します。以前のリンクは使用できなくなります。"],
  },
  android_notification_listener: {
    title: ["Android notification access (NotificationListenerService)","Androidの通知へのアクセス（NotificationListenerService）"],
    how_to_revoke: ["In Android settings, open Privacy, Security or Special app access, then Notification access and turn off Aeris / WYJ. The website cannot change system permissions remotely.","端末の設定で「プライバシー」「セキュリティ」「特別なアプリアクセス」などから通知へのアクセスを開き、Aeris / WYJをオフにします。ウェブから遠隔変更はできません。"],
    platform: ["Android settings","Androidのシステム設定"],
  },
  android_accessibility_service: {
    title: ["Android accessibility for transaction verification (AccessibilityService)","取引確認のためのAndroidユーザー補助（AccessibilityService）"],
    how_to_revoke: ["Turn off the service in Settings → Accessibility → Downloaded services. Withdrawing cloud consent online only turns off cloud sync. It does not disable device accessibility.","「設定 → ユーザー補助 → ダウンロードしたサービス」でオフにしてください。ウェブでの同意撤回はクラウド同期のみ停止し、端末のユーザー補助設定は変更しません。"],
    platform: ["Android settings","Androidのシステム設定"],
  },
  android_local_room_retention: {
    title: ["Local Android notification history retention","Android端末の通知履歴の保持日数"],
    note: ["Choose 7, 30, 90 or 365 days or unlimited (0). Earlier 1- and 3-day settings are supported. Starred notifications are exempt from automatic cleanup. Change settings or clear data on the device.","7・30・90・365日または無期限（0）から選択します。以前の1・3日設定にも対応します。スター付きの通知は自動削除されません。削除や設定の変更は端末で行ってください。"],
    platform: ["Android app database on this device","Android端末のアプリ内データベース"],
  },
  auth_session_security: {
    title: ["Authentication, sessions and two-factor security","認証・セッション・2要素認証の保護"],
    description: ["Maintains sign-in, verifies passwords and TOTP, issues short-lived sessions and prevents unauthorized access across accounts. Close your account to end this processing.","ログイン維持、パスワード・TOTPの確認、短期セッションの発行、他アカウントへの不正アクセス防止に必要です。アカウント削除で終了できます。"],
    basis: ["Required for account operation, separate from optional marketing and AI consent","アカウント運用に必要な処理（任意のマーケティングやAI利用への同意とは別です）"],
  },
  rate_limit_abuse_defense: {
    title: ["Rate limits and basic error protection","利用制限と基本的なエラー対策"],
    description: ["Short request windows help prevent password guessing and API abuse.","短い時間枠でリクエスト数を制限し、パスワードの総当たりやAPIの不正利用を防止します。"],
    basis: ["Required for security and availability","安全性と可用性に必要な処理"],
  },
  infrastructure_snapshot_boundary: {
    title: ["Infrastructure recovery snapshot limits","インフラの復旧用スナップショットの制限"],
    description: ["Individual entries cannot be edited by users in underlying Cloudflare D1 or R2 disaster recovery snapshots or edge caches. Deletion immediately and persistently disables primary access, download grants, sync and backup restoration for erased data.","Cloudflare D1・R2の復旧用スナップショットやエッジキャッシュは個別に編集できません。削除したデータの主要アクセス、ダウンロード権限、同期、バックアップからの復元は直ちに永続的に無効になります。"],
    basis: ["Infrastructure operations boundary","インフラの運用上の制限"],
  },
  security_audit_minimization: {
    label: ["Essential security and sign-in audits","必要最小限のセキュリティ・ログイン監査"],
    user_facing_reason: ["A minimal immutable audit summary is retained for sign-ins, identity checks and deletion requests. Password hashes, email addresses and secret credentials are removed.","ログイン、追加認証、削除申請の監査には必要最小限の変更不可な概要を保持します。パスワードハッシュ、メールアドレス、秘密の認証情報は削除します。"],
  },
  admin_governance_guard: {
    label: ["Administrator role protection","管理者権限の保護"],
    user_facing_reason: ["The site owner and active administrators must transfer their responsibilities before using self-service account deletion.","サイト所有者と管理者権限のあるアカウントは、権限の引き継ぎを完了するまで自分で削除できません。"],
  },
  payment_order_settlement: {
    label: ["Membership orders and reconciliation","会員注文と照合"],
    user_facing_reason: ["Ledger deletion removes personal entries, budgets, transaction records and notification reconciliation links. Membership orders are retained.","家計簿の削除では個人の記帳、予算、取引履歴、通知との照合情報を消去します。会員プランの購入記録は保持します。"],
  },
  sync_tombstone_minimization: {
    label: ["Deletion markers and sync cursors","削除済みの印と同期の進捗情報"],
    user_facing_reason: ["The server retains de-identified transaction IDs and source event hashes only to block old sync packets and backup restoration. No readable merchant names, notes or amounts are included.","古い同期データやバックアップの復元を防ぐため、サーバーは匿名化した取引IDと元イベントのハッシュのみを保持します。店舗名、メモ、金額の平文は含みません。"],
  },
  android_local_room_boundary: {
    label: ["Separate Android notification history","Android端末の通知履歴は別管理"],
    user_facing_reason: ["Web deletion clears structured payment notifications and hints in the cloud only. It cannot erase Android Room data or revoke notification or accessibility permissions in system settings.","ウェブで削除できるのはクラウドの構造化支払い通知と確認情報のみです。Android端末のRoomデータやシステムの通知・ユーザー補助権限は変更しません。"],
  },
  cdn_edge_cache_window: {
    label: ["Private download authorization","非公開ダウンロードの認証と経路の分離"],
    user_facing_reason: ["Private downloads require a session and database grant. Links expire immediately on revocation or deletion. R2 cleanup retries after temporary failures until removal is confirmed.","非公開のダウンロードにはセッションとデータベースの権限が必要です。取り消しや削除の開始でリンクは直ちに失効します。R2の削除で一時的な障害が発生した場合、完了を確認するまで再試行します。"],
  },
  user_held_offline_backup_boundary: {
    label: ["Offline backups you control","本人が管理するオフラインバックアップ"],
    user_facing_reason: ["Only you control .wyjbackup files on your devices or cloud drives. This site cannot erase them remotely. Restoring permanently deleted data with deletion markers is blocked both during preview and submission.","端末やオンラインストレージの.wyjbackupファイルは本人が管理し、サイトから遠隔削除はできません。完全消去済みの印があるデータの復元は事前確認時と送信時の両方で拒否されます。"],
  },
  support_thread_retention_180d: {
    label: ["Support mail retention (180 days) and delivery audits","サポートメールの180日間の保持と配信監査"],
    user_facing_reason: ["Support threads and delivery records cannot be immediately deleted by users during the retention period. Scheduled cleanup removes expired records.","保持期間中の問い合わせと配信記録はユーザーが即時削除できません。期限後に定期処理で削除します。"],
  },
  payment_order_audit_retention: {
    label: ["Membership payments and benefit records","会員料金の支払いと特典付与の記録"],
    user_facing_reason: ["Payment orders must be retained for reconciliation and cannot be erased through self-service deletion.","支払い注文は照合のために保持が必要です。自分で削除することはできません。"],
  },
};

export function privacyField(item, field, version, language=displayLanguage()) {
  const key=item.key || item.code;
  if (version !== '2026-11-18-v1' || (language !== 'ja' && language !== 'en') || !item[field] || !Object.hasOwn(privacyGlossary,key)) return item[field];
  return privacyGlossary[key][field]?.[language==='en'?0:1] || item[field];
}

export const dataUICopy = {
  'added': ["将新增（Added）","To add","追加予定"],
  'skipped': ["将跳过相同项（Skipped）","Identical records to skip","一致するためスキップ"],
  'conflict': ["冲突已拦截（Conflict）","Conflicts blocked","競合のため停止"],
  'rejected': ["不合法已拒绝（Rejected）","Invalid entries rejected","無効なため拒否"],
  'omitted': ["……该类别其余 {a} 条省略展示","… {a} more records in this category are not shown.","…このカテゴリの残り{a}件は省略しています"],
  'diff': ["备份差异明细","Backup differences","バックアップの差分"],
  'identical': ["该备份与当前云端数据一致，无新增或变更差异。","Backup matches current cloud data. Nothing to add or change.","バックアップは現在のクラウドデータと一致しています。追加や変更はありません。"],
  'backup': ["数据导出、加密备份与可验证恢复","Export, encrypted backup and verified restore","エクスポート・暗号化バックアップ・検証付き復元"],
  'loading': ["正在读取当前账户的数据范围与导出摘要…","Loading data scope and export summary…","データ範囲とエクスポートの概要を読み込み中…"],
  'unavailable': ["无法读取备份范围","Cannot load backup scope","バックアップ範囲を取得できません"],
  'notice': ["隐私边界声明","Privacy information","プライバシーに関する説明"],
  'boundary': ["云端与本地隐私边界声明","Cloud and local data","クラウドと端末内のデータ"],
  'include': ["已包含","Included","対象"],
  'exclude': ["不包含","Excluded","対象外"],
  'local': ["Android 设备本地 Room 原始通知标题与正文、短信原文、验证码原文及本地截图（从未上传至云端，不会伪造已备份）。","Original Android Room notification titles and bodies, original SMS and verification codes, and local screenshots are never uploaded to the cloud and are not backed up.","Androidの端末内Roomにある元の通知の件名と本文、SMSや認証コードの原文、端末のスクリーンショットはクラウドに送信されず、バックアップの対象外です。"],
  'export': ["1. 导出当前账户数据","1. Export account data","1. アカウントデータをエクスポート"],
  'jsonHint': ["JSON 与加密备份包包含完整校验清单与关系外键；CSV 仅供查看与统计分析（已防公式注入与浮点误差），不可直接无损恢复。","JSON and encrypted backups include the complete verification manifest and foreign keys. CSV is for viewing and analysis only, with formula injection and rounding protections. It cannot restore all relationships.","JSONと暗号化バックアップには検証用の一覧と外部キーが含まれます。CSVは数式の挿入や浮動小数点誤差を防止した閲覧・分析用で、完全な復元には使用できません。"],
  'scope': ["选择导出数据范围","Choose data to export","出力範囲を選択"],
  'finance': ["财务账目与规则（{a}）","Ledger and rules ({a})","家計簿とルール（{a}件）"],
  'candidate': ["财务审核候选与待确认（{a}）","Review candidates and pending entries ({a})","家計簿の確認候補と未確認の記録（{a}件）"],
  'notification': ["云端结构化通知事件（{a}）","Structured cloud notifications ({a})","クラウドの構造化通知（{a}件）"],
  'format': ["导出格式","Export format","出力形式"],
  'encrypted': ["加密备份包 (.aeris-backup.json · 推荐)","Encrypted backup (.aeris-backup.json, recommended)","暗号化バックアップ（.aeris-backup.json・推奨）"],
  'json': ["结构化 JSON (.json · 明文归档)","Structured JSON (.json, unencrypted)","構造化JSON（.json・暗号化なし）"],
  'csv': ["CSV 表格 (.csv · 仅分析不可恢复)","CSV (.csv, analysis only, cannot restore)","CSV（.csv・分析専用、復元不可）"],
  'passphrase': ["设置备份口令（至少 10 个字符）","Backup passphrase (at least 10 characters)","バックアップのパスフレーズ（10文字以上）"],
  'forEncryption': ["用于本地 Web Crypto AES-256-GCM 加密","Used locally by Web Crypto for AES-256-GCM","端末内でWeb CryptoのAES-256-GCM暗号化に使用"],
  'repeat': ["再次确认备份口令","Confirm backup passphrase","パスフレーズを再入力"],
  'keep': ["请牢记口令，系统不存储、无法找回","Remember your passphrase. It is never stored and cannot be recovered.","パスフレーズは保存も復旧もできません。忘れないようにしてください"],
  'security': ["加密密钥在浏览器本地通过 Web Crypto API (PBKDF2-HMAC-SHA256 + AES-256-GCM) 派生，口令绝不上传或写入服务器。遗失口令后无法解密或恢复。","Web Crypto derives keys locally in your browser using PBKDF2-HMAC-SHA256 and AES-256-GCM. Your passphrase is never uploaded or stored on the server. Without it you cannot decrypt or restore this backup.","ブラウザ内のWeb Cryptoで鍵を導出し、暗号化します（PBKDF2-HMAC-SHA256 + AES-256-GCM）。パスフレーズがサーバーに送信・保存されることはありません。紛失した場合は復号も復元もできません。"],
  'create': ["生成并下载导出文件","Create and download export","ファイルを作成してダウンロード"],
  'restore': ["2. 验证、预检与可控制恢复","2. Verify, preview and restore","2. 検証・事前確認・復元"],
  'restoreHint': ["上传备份文件后先执行严格只读模拟预检，确认差异预览后再通过 Step-up 身份核验写入。同账户重复恢复严格幂等，冲突项默认拒绝覆盖。","The uploaded backup is checked in read-only mode. Review differences and verify your identity again before any write. Repeating the same restore on the same account will not duplicate records. Conflicts are blocked by default.","バックアップの送信後は読み取り専用で検証します。差分を確認し、再度本人確認を行ってから書き込みます。同じアカウントへの同一の復元では重複記録を作成しません。競合時は既定で上書きを禁止します。"],
  'select': ["选择备份文件 (.aeris-backup.json 或 .json)","Choose backup (.aeris-backup.json or .json)","バックアップを選択（.aeris-backup.jsonまたは.json）"],
  'decrypt': ["解密口令（若为加密备份包）","Decryption passphrase (encrypted backup)","復号用パスフレーズ（暗号化バックアップの場合）"],
  'enter': ["加密备份包需输入导出时的口令","Use the passphrase set at export","出力時のパスフレーズを入力"],
  'policy': ["冲突处理策略","Conflict policy","競合時の処理"],
  'stop': ["仅跳过一致记录，发现冲突则拦截恢复（推荐）","Skip identical entries and block restore on conflict (recommended)","一致する記録をスキップし、競合時は復元を停止（推奨）"],
  'skip': ["跳过所有已存在/冲突记录（绝不静默覆盖）","Skip all existing or conflicting entries. Never overwrite silently.","既存・競合する記録をすべてスキップ（無断で上書きしません）"],
  'precheck': ["验证并预览恢复结果（只读预检）","Verify and preview (read only)","検証して復元結果をプレビュー（読み取り専用）"],
  'accept': ["我已核对预检差异结果，确认通过身份重新验证后仅写入新增项（绝不覆盖现有记录）。","I reviewed the differences. After verifying my identity, add new entries only. Never overwrite existing records.","差分を確認しました。本人確認後、新規項目のみを追加し、既存の記録は一切上書きしないことに同意します。"],
  'confirm': ["确认身份并执行恢复","Verify identity and restore","本人確認して復元"],
  'cancel': ["取消预检作业","Cancel preview","事前確認をキャンセル"],
  'choose': ["请至少勾选一个导出范围。","Select at least one export category.","出力範囲を1つ以上選択してください。"],
  'short': ["备份口令长度不能少于 10 个字符。","Use at least 10 characters for the backup passphrase.","バックアップのパスフレーズは10文字以上で入力してください。"],
  'mismatch': ["两次输入的备份口令不一致，请检查后重试。","Passphrases do not match. Try again.","パスフレーズが一致しません。再入力してください。"],
  'snapshot': ["正在获取账户一致快照并校验隐私边界…","Getting a consistent snapshot and checking privacy limits…","アカウントの整合性のあるスナップショットを取得し、プライバシーの範囲を確認中…"],
  'pack': ["正在浏览器本地使用 Web Crypto AES-256-GCM 加密打包…","Encrypting in this browser with Web Crypto AES-256-GCM…","このブラウザでWeb Crypto AES-256-GCMを使って暗号化中…"],
  'encryptedFile': ["已生成并下载加密备份包 {a}（共 {b} 条记录）。口令未上传服务器。","Encrypted backup {a} downloaded. Records: {b}. Your passphrase was not uploaded.","暗号化バックアップ{a}（{b}件）をダウンロードしました。パスフレーズは送信されていません。"],
  'download': ["加密备份包已通过浏览器 Web Crypto 生成并触发下载，请妥善保管备份文件与口令。","Encrypted backup created in the browser and download started. Store the file and passphrase securely.","ブラウザで暗号化バックアップを作成し、ダウンロードを開始しました。ファイルとパスフレーズは安全に保管してください。"],
  'csvFile': ["已下载 CSV {a}（仅供分析查看，不可直接无损恢复复杂关系）。","CSV {a} downloaded for analysis only. Complex relationships cannot be restored without loss.","CSV {a}をダウンロードしました。分析専用で、複雑な関連付けの完全な復元には使用できません。"],
  'csvHint': ["CSV 文件已下载。请注意 CSV 仅用于查看统计，完整恢复请使用加密备份包。","CSV downloaded for viewing and analysis. Use an encrypted backup for a full restore.","CSVをダウンロードしました。閲覧・分析専用です。完全な復元には暗号化バックアップを使用してください。"],
  'jsonFile': ["已下载结构化 JSON {a}（共 {b} 条记录）。","Structured JSON {a} downloaded. Records: {b}.","構造化JSON {a}（{b}件）をダウンロードしました。"],
  'jsonDone': ["结构化 JSON 归档已下载。","Structured JSON archive downloaded.","構造化JSONをダウンロードしました。"],
  'exportFailed': ["导出失败","Export failed","エクスポートに失敗しました"],
  'pick': ["请先选择要预检的备份文件。","Choose a backup to check.","事前確認するバックアップを選択してください。"],
  'large': ["备份文件超过 16 MiB 安全大小限制，已拒绝读取。","Backup exceeds the 16 MiB safety limit and was not read.","安全上の制限16 MiBを超えたため、バックアップを読み込みませんでした。"],
  'wrongFormat': ["所选文件为 CSV 分析导出文件，不支持无损关系恢复；请选择加密备份包 (.aeris-backup.json) 或结构化 JSON。","CSV exports are for analysis and cannot restore relationships. Select an encrypted backup (.aeris-backup.json) or structured JSON.","CSVは分析用のため関連付けを復元できません。暗号化バックアップ（.aeris-backup.json）または構造化JSONを選択してください。"],
  'invalid': ["备份文件不是有效的 JSON / 加密容器格式。","Invalid JSON or encrypted container format.","有効なJSONまたは暗号化バックアップではありません。"],
  'add': ["将新增","To add","追加予定"],
  'same': ["跳过一致","Skip identical","一致のためスキップ"],
  'blocked': ["冲突拦截","Conflicts","競合で停止"],
  'bad': ["不合法拒绝","Rejected","無効で拒否"],
  'previewHint': ["预检提示与 P03-P06 范围说明","Preview notes and P03–P06 coverage","事前確認の注意事項とP03～P06の対象範囲"],
  'verified': ["只读预检完成：校验与账户归属全部通过，可勾选确认后执行 Step-up 恢复。","Read-only checks and account ownership verification passed. Select the checkbox and reauthenticate to restore.","読み取り専用の検証とアカウント所有者の確認が完了しました。確認欄にチェックを入れ、再認証して復元できます。"],
  'notVerified': ["只读预检完成：存在冲突或校验未通过项目，已阻止写入（不会破坏当前账户任何账目）。","Read-only checks found conflicts or invalid items. Writes are blocked. Your current ledger is unchanged.","読み取り専用の検証で競合または不正な項目を検出しました。書き込みを停止し、現在の家計簿を維持しています。"],
  'checkFailed': ["预检失败","Preview failed","事前確認に失敗しました"],
  'job': ["作业编号：","Job ID:","ジョブID："],
  'revision': ["· 财务同步版本：","· Ledger sync version:","・家計簿の同期バージョン："],
  'written': ["新写入：","Added:","追加："],
  'unchanged': ["条 · 跳过一致：","· Identical entries skipped:","件・一致でスキップ："],
  'conflicts': ["条 · 跳过冲突：","· Conflicts skipped:","件・競合でスキップ："],
  'refused': ["条 · 拒绝：","· Rejected:","件・拒否："],
  'entries': ["条","records","件"],
  'replay': ["幂等重放完成（未重复记账）","Restore replayed without duplicate entries","重複記帳なしで再実行しました"],
  'done': ["备份恢复已完成","Backup restored","復元が完了しました"],
  'replayed': ["该备份已执行过相同恢复，本次为幂等重放，未生成重复账目或消耗额外配额。","This backup was already restored. Replaying it created no duplicate entries and used no additional quota.","このバックアップは復元済みです。再実行での重複記帳や追加の利用枠消費はありません。"],
  'success': ["数据恢复成功！已保留原有记录并同步推进版本号。","Restore complete. Existing records were kept and sync versions advanced.","復元が完了しました。既存の記録を保持し、同期バージョンを更新しました。"],
  'noWrite': ["已取消身份核验，未写入任何数据。","Identity verification cancelled. No data written.","本人確認をキャンセルしました。データは書き込まれていません。"],
  'failed': ["恢复提交失败","Restore submission failed","復元の送信に失敗しました"],
  'cancelled': ["已取消该次预检作业，未写入任何业务数据。","Preview cancelled. No business data written.","事前確認をキャンセルしました。業務データは書き込まれていません。"],
  'cancelFailed': ["取消作业失败","Could not cancel preview","事前確認をキャンセルできませんでした"],
  'emailUnavailable': ["邮件中心尚未就绪，请稍后重试","Email center is not ready. Try again later.","メールセンターの準備ができていません。しばらくしてからお試しください"],
  'email': ["服务邮件管理","Service email management","サービスメールの管理"],
  'loadingMail': ["正在读取发送记录…","Loading delivery records…","送信履歴を読み込み中…"],
  'from': ["发件：{a} · 回复：{b}","From: {a} · Reply-To: {b}","送信元：{a}・返信先：{b}"],
  'mailHint': ["仅向已验证邮箱发送必要的服务通信，每次最多 20 个账户。发送状态不代表抵达收件箱。当前没有站内入站邮件读取功能。","Send essential service messages only to verified addresses, up to 20 accounts at once. Send status does not confirm inbox delivery. Incoming mail is not available here.","確認済みのメールアドレスのみに、必要なサービス連絡を1回20アカウントまで送信できます。送信状態は受信箱への到着を保証しません。ここでは受信メールを閲覧できません。"],
  'search': ["搜索已验证邮箱的用户","Search users with verified email","メール確認済みのユーザーを検索"],
  'searchUsers': ["搜索用户","Search users","ユーザーを検索"],
  'subject': ["主题","Subject","件名"],
  'body': ["正文（纯文本）","Body (plain text)","本文（プレーンテキスト）"],
  'saveDraft': ["保存草稿","Save draft","下書きを保存"],
  'drafts': ["草稿与发送记录","Drafts and delivery records","下書きと送信履歴"],
  'recipients': ["{a} · {b} 个收件用户","{a} · Recipients: {b}","{a}・宛先 {b}人"],
  'mailId': ["通信编号：{a}","Message ID: {a}","メッセージID：{a}"],
  'attempts': ["{a} · 尝试 {b}/3{c}","{a} · Attempt {b}/3{c}","{a}・試行 {b}/3{c}"],
  'preview': ["预览{a}","Preview{a}","プレビュー{a}"],
  'retry': ["与受控重试"," and retry under controls","して条件付きで再送"],
  'send': ["并发送"," and send","して送信"],
  'noMail': ["暂无草稿或发送记录。","No drafts or delivery records.","下書きや送信履歴はありません。"],
  'noUsers': ["没有符合条件的已验证邮箱账户。","No matching accounts with verified email.","該当するメール確認済みのアカウントはありません。"],
  'controlled': ["确认受控重试","Confirm retry","再送を確認"],
  'service': ["确认发送服务邮件","Confirm service email","サービスメール送信の確認"],
  'mailConfirm': ["确认向 {a} 个已验证邮箱发送","Confirm sending to {a} verified addresses","確認済みの{a}件のアドレスに送信します"],
  'mailWarning': ["已接受、排队或结果未知的投递不会重复发送。失败投递至少等待一分钟，最多尝试三次。","Accepted, queued and unconfirmed deliveries will not be resent. Failed deliveries require a one-minute wait and allow up to three attempts.","受付済み、待機中、結果不明のメールは再送しません。失敗した場合は1分以上待ち、最大3回まで試行できます。"],
  'reauth': ["继续身份验证","Continue verification","本人確認を続ける"],
  'prepared': ["已预览待确认","Previewed, awaiting confirmation","プレビュー済み・確認待ち"],
  'authorized': ["身份已核验","Identity verified","本人確認済み"],
  'revoked': ["主访问已立即撤销","Primary access revoked immediately","主要アクセスを即時停止済み"],
  'cleaning': ["正在异步安全清理","Secure cleanup in progress","安全な削除処理を実行中"],
  'deleted': ["已完成安全删除","Secure deletion complete","安全な削除が完了しました"],
  'pendingR2': ["访问已禁用 · R2 清理待重试","Access disabled · R2 cleanup pending retry","アクセス停止済み・R2削除の再試行待ち"],
  'partial': ["部分清理（含法定/安全保留例外）","Partially cleared (legal or security exceptions)","一部削除済み（法令・安全上の保持例外あり）"],
  'retained': ["受保留例外保护（已按规则保留）","Retained under an applicable exception","例外規定に基づき保持"],
  'cleanupFailed': ["清理失败","Cleanup failed","削除処理に失敗しました"],
  'stopped': ["已取消","Cancelled","キャンセル済み"],
  'reading': ["正在读取当前账户的数据目录、授权状态与删除记录…","Loading data categories, permissions and deletion history…","データの分類、許可状態、削除履歴を読み込み中…"],
  'readError': ["无法读取隐私与数据管理信息","Could not load privacy and data controls","プライバシーとデータ管理を読み込めません"],
  'data': ["我的数据","My data","自分のデータ"],
  'consent': ["授权和同意","Permissions and consent","許可と同意"],
  'erase': ["删除我的数据","Delete my data","自分のデータを削除"],
  'requests': ["数据请求记录","Data requests","データ申請履歴"],
  'sections': ["隐私与数据管理功能分组","Privacy and data controls","プライバシーとデータ管理のメニュー"],
  'baseline': ["基线政策版本：","Policy version:","基準ポリシーのバージョン："],
  'account': ["· 账号：","· Account:","・アカウント："],
  'isolated': ["（仅展示本人账号数据，严格隔离）。","Only your account data is shown.","自分のアカウントのデータのみ表示されます。"],
  'scheduled': ["最近定期保留清理：{a} · 完成于 {b}","Last scheduled cleanup: {a} · Finished {b}","直近の定期削除：{a}・完了日時 {b}"],
  'location': ["存储位置：","Stored in:","保存場所："],
  'cloudCount': ["云端计数：","Cloud count:","クラウドの件数："],
  'count': ["{a} 项（{b}）","{a} items ({b})","{a}件（{b}）"],
  'retention': ["留存策略：","Retention:","保持方針："],
  'deleteCategory': ["前往删除此类别","Delete this category","このカテゴリの削除へ"],
  'keepPolicy': ["按规则保留","Retained by policy","規定により保持"],
  'zero': ["0 项","0 items","0件"],
  'generation': ["已执行安全删除代际：v{a}（{b}）","Deletion generation: v{a} ({b})","削除済み世代：v{a}（{b}）"],
  'active': ["存在进行中/待处理请求：{a}","Active or pending request: {a}","処理中または保留中の申請：{a}"],
  'exceptions': ["留存例外：","Retention exceptions:","保持の例外："],
  'backupLink': ["用 Task29 导出备份","Export a backup with Task29","Task29でバックアップを出力"],
  'optional': ["可选授权与同意（可随时在网页撤回）","Optional permissions and consent (withdraw anytime on the web)","任意の許可と同意（ウェブでいつでも撤回可能）"],
  'device': ["Android 系统与本机设备权限（不能由网页远程修改）","Android and device permissions (cannot be changed remotely from the web)","Androidと端末の権限（ウェブから遠隔変更はできません）"],
  'essential': ["账户运行必需处理与底层边界","Essential account processing and limits","アカウントの運用に必要な処理と制限"],
  'effect': ["撤回效果：","Effect of withdrawal:","撤回した場合："],
  'on': ["已启用/有效","Enabled or active","有効"],
  'off': ["已撤回/未启用","Withdrawn or disabled","撤回済み・無効"],
  'shares': ["当前有效数量：临时分享 {a} · 私有文件分享 {b} · 上传会话 {c}","Active temporary shares: {a} · Private file shares: {b} · Upload sessions: {c}","有効な一時共有 {a}件・非公開ファイル共有 {b}件・アップロードセッション {c}件"],
  'deviceScope': ["设备权限边界：","Device permission scope:","端末の権限の範囲："],
  'revokeAll': ["一键撤销全部有效分享与下载授权","Revoke all active shares and download grants","有効な共有とダウンロード権限をすべて取り消す"],
  'revoke': ["立即撤回此授权","Withdraw now","今すぐ撤回"],
  'allow': ["开启此可选授权","Enable this optional permission","この任意の許可を有効にする"],
  'basis': ["依据：","Basis:","根拠："],
  'scopeSelect': ["选择要安全删除的数据范围","Choose data to delete securely","安全に削除する範囲を選択"],
  'consequences': ["安全删除会先立即切断主业务读取与分享下载入口，再执行异步清理。财务与云端通知彻底清除后将写入永久防复活墓碑，旧设备或旧加密备份不可再次复活。","Deletion immediately blocks primary access and shared downloads. Cleanup then runs in the background. After erasure, permanent deletion markers prevent old devices or encrypted backups from restoring ledger and cloud notification data.","削除すると主要な読み取りと共有ダウンロードを直ちに停止し、その後バックグラウンドで削除処理を行います。家計簿とクラウド通知を消去すると、古い端末や暗号化バックアップから復元されないよう、削除済みの印を恒久的に保存します。"],
  'byCategory': ["按数据类别删除（保留账号登录态，未选类别不受影响）","Delete selected categories (stay signed in, other categories unaffected)","カテゴリを選んで削除（ログイン状態と未選択のカテゴリは維持）"],
  'close': ["永久注销账户并擦除全部可删关联数据","Permanently close the account and erase all eligible linked data","アカウントを永久に削除し、削除可能な関連データをすべて消去"],
  'step1': ["第 1 步：生成删除影响预检报告","Step 1. Preview the effects of deletion","ステップ1・削除の影響を事前確認"],
  'before': ["删除前用 Task29 导出加密备份","Export an encrypted backup with Task29 before deleting","削除前にTask29で暗号化バックアップを出力"],
  'cloud': ["（云端 {a} 项）"," (cloud items: {a})","（クラウド {a}件）"],
  'impact': ["不可逆安全删除影响预检报告","Preview of irreversible deletion","取り消せない削除の影響"],
  'warning': ["此操作不可撤销！请核实影响范围后再通过身份核验提交。","This cannot be undone. Check the affected data before verifying your identity and submitting.","この操作は取り消せません。対象範囲を確認した後に本人確認を行い、申請してください。"],
  'scopeLabel': ["范围：","Scope:","対象範囲："],
  'objects': ["待清理 R2 对象：","R2 objects to remove:","削除予定のR2オブジェクト："],
  'uploads': ["分片上传：","Multipart uploads:","分割アップロード："],
  'exact': ["输入准确确认口令：","Enter the exact confirmation phrase:","確認フレーズを正確に入力："],
  'step2': ["第 2 步：完成身份验证并不可逆删除","Step 2. Verify identity and delete permanently","ステップ2・本人確認して完全に削除"],
  'abort': ["取消此次删除请求","Cancel deletion request","この削除申請をキャンセル"],
  'protected': ["管理员角色保护：此账号持有管理员权限，禁止通过自助注销接口直接删除账户。","Admin protection. This account has administrator privileges and cannot be deleted through self-service.","管理者権限のあるアカウントは保護されているため、ご自身でアカウントを削除することはできません。"],
  'retainedReason': ["明确留存例外说明：","Retention exceptions and reasons:","保持の例外と理由："],
  'wallet': ["注销后将无法登录 DS，余额无法继续使用，也不会自动退款。实付余额及未结资金事项会保留，可联系 support@thewyj.uk 核对。","Closing your account prevents sign-in to DS. Your balance will be unusable and will not be refunded automatically. Paid balances and unsettled financial matters will be retained. Contact support@thewyj.uk for review.","アカウントを削除するとDSにログインできなくなり、残高は使用できません。自動返金はありません。支払い済みの残高と未精算の取引は保持されます。確認は support@thewyj.uk までご連絡ください。"],
  'understand': ["我已了解 DS 注销后的余额处理方式","I understand how my DS balance will be handled after account closure","アカウント削除後のDS残高の扱いを理解しました"],
  'refresh': ["刷新最新处理进度与结果报告","Refresh progress and results","進捗と結果を更新"],
  'history': ["删除与授权撤销请求记录","Deletion and permission withdrawal requests","削除と許可の撤回の履歴"],
  'exports': ["我的数据导出记录（Task29）","My exports (Task29)","自分のエクスポート履歴（Task29）"],
  'requestId': ["请求编号：","Request ID:","申請ID："],
  'categories': ["· 类别：{a}","· Categories: {a}","・カテゴリ：{a}"],
  'submitted': ["提交时间：{a}{b}{c}","Submitted: {a}{b}{c}","申請日時：{a}{b}{c}"],
  'view': ["查看可核验结果详情","View verifiable results","検証可能な結果を表示"],
  'withdrawal': ["同意/授权撤回","Consent or permission withdrawal","同意・許可の撤回"],
  'erasure': ["账户注销与全量清除","Account closure and full erasure","アカウント削除と全データ消去"],
  'categoryErase': ["分类安全删除","Secure category deletion","カテゴリ別の安全な削除"],
  'lostAccess': ["· 访问失效：{a}","· Access revoked: {a}","・アクセス停止：{a}"],
  'completed': ["· 完成时间：{a}","· Completed: {a}","・完了：{a}"],
  'reasons': ["留存例外说明：{a}","Retention exceptions: {a}","保持の例外：{a}"],
  'retryNow': ["立即重试清理待完成项","Retry remaining cleanup now","未完了の削除を今すぐ再試行"],
  'empty': ["暂无隐私删除或授权撤销记录。","No deletion or withdrawal requests.","削除または許可の撤回の履歴はありません。"],
  'exportFormat': ["{a} 导出","{a} export","{a}のエクスポート"],
  'selectedScope': ["导出范围：{a}","Export scope: {a}","出力範囲：{a}"],
  'emptyExports': ["暂无加密备份或结构化导出历史。","No encrypted backup or structured export history.","暗号化バックアップや構造化データの出力履歴はありません。"],
  'confirmRevoke': ["确认撤回可选授权","Confirm permission withdrawal","任意の許可の撤回を確認"],
  'ack': ["我理解撤回后将立即停止对应云端处理或废除有效分享链接","I understand that withdrawal immediately stops this cloud processing or invalidates active share links","撤回すると該当するクラウド処理が直ちに停止するか、有効な共有リンクが無効になることを理解しました"],
  'yes': ["确认撤回","Confirm withdrawal","撤回を確定"],
  'enabled': ["已重新开启可选授权。","Optional permission enabled again.","任意の許可を再度有効にしました。"],
  'withdrawn': ["授权已撤回并在服务端立即生效（若涉及 Android 系统权限请在手机设置中确认）。","Permission withdrawn immediately on the server. Check any related Android permissions in device settings.","サーバーの許可を直ちに撤回しました。Androidの関連権限は端末の設定で確認してください。"],
  'created': ["已生成不可逆删除影响预检报告，请在核对范围与例外后确认执行。","Deletion preview ready. Check the scope and retention exceptions before confirming irreversible deletion.","削除の影響を確認できます。対象と保持の例外を確認してから、取り消せない削除を確定してください。"],
  'noChanges': ["已取消该删除预览请求，业务数据保持原样。","Deletion preview cancelled. Your data is unchanged.","削除の事前確認をキャンセルしました。データは変更されていません。"],
  'enterExact': ["请准确输入确认口令：{a}","Enter the exact confirmation phrase: {a}","確認フレーズを正確に入力してください：{a}"],
  'confirmWallet': ["请确认已了解 DS 注销后的余额处理方式","Confirm that you understand how your DS balance will be handled after account closure.","アカウント削除後のDS残高の扱いを確認してください"],
  'erased': ["账户已安全注销并撤销所有登录会话，关联数据清理已启动。","Account closed and all sessions revoked. Cleanup of associated data has started.","アカウントとすべてのセッションを無効にしました。関連データの削除を開始しました。"],
  'accepted': ["删除请求已提交，当前状态：{a}","Deletion request submitted. Status: {a}","削除申請を送信しました。現在の状態：{a}"],
  'retried': ["重试完成，状态：{a}","Retry complete. Status: {a}","再試行が完了しました。状態：{a}"],
  'includedData': ["云端财务账目与汇总规则（{finance} 条） / 审核候选与提示（{review} 条） / 云端结构化通知事件摘要（{events} 条）","Cloud ledger entries and summary rules ({finance}) / review candidates and hints ({review}) / structured cloud notification summaries ({events})","クラウドの家計簿と集計ルール（{finance}件）/ 確認候補とヒント（{review}件）/ クラウドの構造化通知の概要（{events}件）"],
  'files': ["{a} 个","{a}","{a}件"],
};
const dataText = (id,params) => translate(dataUICopy,id.slice(7),params);
const BACKUP_FORMAT='aeris-encrypted-backup';
const BACKUP_CONTAINER_VER=1;
const BACKUP_SCHEMA_VER='aeris.backup.v1';
const BACKUP_MAX_BYTES=16*1024*1024;
const backupEnc=new TextEncoder();
const backupDec=new TextDecoder('utf-8',{fatal:true});

function backupCanonicalJson(value) {
  if(value===null||typeof value!=='object')return JSON.stringify(value);
  if(Array.isArray(value))return `[${value.map(backupCanonicalJson).join(',')}]`;
  const pairs=[];
  for(const k of Object.keys(value).sort()) {
    if(value[k]===undefined)continue;
    pairs.push(`${JSON.stringify(k)}:${backupCanonicalJson(value[k])}`);
  }
  return `{${pairs.join(',')}}`;
}
async function backupSha256Hex(input) {
  const bytes=typeof input==='string'?backupEnc.encode(input):new Uint8Array(input);
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
}
function backupBytesToB64(bytes) {
  const view=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);
  let bin='';
  for(let i=0;i<view.length;i+=0x8000)bin+=String.fromCharCode(...view.subarray(i,i+0x8000));
  return btoa(bin);
}
function backupB64ToBytes(b64) {
  const bin=atob(String(b64||'').trim());
  const bytes=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i+=1)bytes[i]=bin.charCodeAt(i);
  return bytes;
}
function backupAad(h) {
  return backupEnc.encode(backupCanonicalJson({
    format:String(h.format||''),
    container_version:Number(h.container_version||0),
    schema_version:String(h.schema_version||''),
    account_id_sha256:String(h.account_id_sha256||''),
    export_id:String(h.export_id||''),
    created_at:String(h.created_at||''),
    manifest_sha256:String(h.manifest_sha256||''),
  }));
}
async function deriveClientBackupKey(passphrase,salt,iterations,usages) {
  if(iterations<=100000) {
    const base=await crypto.subtle.importKey('raw',backupEnc.encode(passphrase),'PBKDF2',false,['deriveKey']);
    return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations},base,{name:'AES-GCM',length:256},false,usages);
  }
  let rem=iterations,cur=backupEnc.encode(passphrase);
  while(rem>0) {
    const chunk=Math.min(100000,rem);
    const key=await crypto.subtle.importKey('raw',cur,'PBKDF2',false,['deriveBits']);
    cur=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:chunk},key,256));
    rem-=chunk;
  }
  return crypto.subtle.importKey('raw',cur,{name:'AES-GCM',length:256},false,usages);
}
async function clientEncryptEnvelope(envelope,passphrase) {
  if(typeof passphrase!=='string'||passphrase.length<10||passphrase.length>256)throw new Error(ui('security.length'));
  const salt=crypto.getRandomValues(new Uint8Array(16));
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const iterations=100000;
  const key=await deriveClientBackupKey(passphrase,salt,iterations,['encrypt']);
  const header={
    format:BACKUP_FORMAT,
    container_version:BACKUP_CONTAINER_VER,
    schema_version:String(envelope.schema_version||BACKUP_SCHEMA_VER),
    account_id_sha256:String(envelope.account_binding?.account_id_sha256||''),
    export_id:String(envelope.export_id||''),
    created_at:String(envelope.created_at||''),
    manifest_sha256:String(envelope.manifest_sha256||''),
  };
  const plain=backupEnc.encode(JSON.stringify(envelope));
  if(plain.byteLength>BACKUP_MAX_BYTES)throw new Error(ui('security.limit'));
  const cipherBuf=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:backupAad(header),tagLength:128},key,plain);
  return {
    format:BACKUP_FORMAT,
    container_version:BACKUP_CONTAINER_VER,
    schema_version:header.schema_version,
    export_id:header.export_id,
    created_at:header.created_at,
    account_binding:{account_id_sha256:header.account_id_sha256,binding_version:1},
    manifest_sha256:header.manifest_sha256,
    privacy_declaration:envelope.privacy_declaration||{},
    crypto:{
      cipher:'AES-256-GCM',
      kdf:'PBKDF2-HMAC-SHA256',
      iterations,
      salt_b64:backupBytesToB64(salt),
      iv_b64:backupBytesToB64(iv),
      tag_bits:128,
      aad_fields:['format','container_version','schema_version','account_id_sha256','export_id','created_at','manifest_sha256'],
    },
    ciphertext_b64:backupBytesToB64(new Uint8Array(cipherBuf)),
  };
}
async function clientDecryptContainer(container,passphrase) {
  if(!container||container.format!==BACKUP_FORMAT)throw new Error(ui('security.invalid'));
  if(container.container_version!==BACKUP_CONTAINER_VER)throw new Error(ui('security.version',{version:container.container_version}));
  if(typeof passphrase!=='string'||passphrase.length<10)throw new Error(ui('security.passphrase'));
  const cm=container.crypto||{};
  if(cm.cipher!=='AES-256-GCM'||cm.kdf!=='PBKDF2-HMAC-SHA256')throw new Error(ui('security.metadata'));
  const iterations=Number(cm.iterations);
  if(!Number.isSafeInteger(iterations)||iterations<100000||iterations>600000)throw new Error(ui('security.kdf'));
  const salt=backupB64ToBytes(cm.salt_b64),iv=backupB64ToBytes(cm.iv_b64),cipher=backupB64ToBytes(container.ciphertext_b64);
  if(salt.byteLength!==16||iv.byteLength!==12||cipher.byteLength<16)throw new Error(ui('security.header'));
  const aad=backupAad({
    format:container.format,
    container_version:container.container_version,
    schema_version:container.schema_version,
    account_id_sha256:container.account_binding?.account_id_sha256,
    export_id:container.export_id,
    created_at:container.created_at,
    manifest_sha256:container.manifest_sha256,
  });
  const key=await deriveClientBackupKey(passphrase,salt,iterations,['decrypt']);
  let buf;
  try{buf=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:aad,tagLength:128},key,cipher);}
  catch(_){throw new Error(ui('security.decrypt'));}
  let env;
  try{env=JSON.parse(backupDec.decode(new Uint8Array(buf)));}
  catch(_){throw new Error(ui('security.format'));}
  const recomputedManifest=await backupSha256Hex(backupCanonicalJson(env.manifest));
  if(recomputedManifest!==container.manifest_sha256)throw new Error(ui('security.digest'));
  return env;
}
function triggerBrowserDownload(filename,content,mime) {
  const blob=new Blob([content],{type:mime});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;a.download=filename;a.rel='noopener';
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),4000);
}

export function ownerBoundRequest(request,getOwner) {
  const changed=()=>{const error=new Error(ui('security.owner'));error.code='account_changed';return error;};
  return async(...args)=>{const owner=getOwner();try{const result=await request(...args);if(owner!==getOwner())throw changed();return result;}catch(error){if(owner!==getOwner())throw changed();throw error;}};
}

export function createSecurityCenter({
  api,
  apiGet,
  publicApi,
  getSession,
  getAccount,
  openModal,
  closeModal,
  onInvalidated,
  onNativeLogout=()=>{},
  onRoomsErased=()=>{},
  offlineOutbox=null,
  offlineDrafts=null,
  getOfflineOwner=()=>'',
  registerBackgroundSync=()=>{},
  showToast=()=>{},
  onNavigateAction=null,
  openAccountTab=null,
}) {
  const $=id=>document.getElementById(id);
  let pendingPrompt=null,owner='',badgeAt=0,badgePromise=null,filter='all',category='',page=1,selectedKey='',inboxSeq=0,inboxState=null,inboxOffline=false,mailState=null,policyConfig=null,consentPromise=null,backupPrecheckState=null,privacyState=null,privacyPreviewState=null,privacyRequestsState=null,privacyTab='data',prefsState=null,prefsPromise=null;
  const inboxCache=new Map();
  let activeDetailAnim=null,activeListAnim=null,activeSwipeAnim=null,inboxShellBound=false;
  const inboxCacheKey=(f=filter,c=category,p=page)=>`${f}|${c}|${p}`;
  const key=()=>`${getSession() || ''}:${getAccount()?.id || ''}`;
  api=ownerBoundRequest(api,key);apiGet=ownerBoundRequest(apiGet,key);
  let notifChannel=null;
  try {
    if(typeof BroadcastChannel==='function'){
      notifChannel=new BroadcastChannel('aeris-notification-sync');
      notifChannel.unref?.();
      notifChannel.addEventListener('message',event=>{
        const msg=event?.data;
        if(!msg||msg.owner!==key()||!getSession()||!getAccount())return;
        if(typeof msg.unread_count==='number')setBadge(msg.unread_count);
        inboxCache.clear();
        const inboxEl=$('task27Inbox');
        if(inboxEl&&!inboxEl.classList.contains('hidden'))void drawInbox({silent:true}).catch(()=>{});
        void refreshBadge(true);
      });
    }
  }catch(_){notifChannel=null;}
  function broadcastNotifSync(unreadCount=null){
    try{notifChannel?.postMessage({owner:key(),unread_count:unreadCount,at:Date.now()});}catch(_){}
  }
  function modal(id,title) {
    let node=$(id);
    if (!node) {
      node=document.createElement('div');node.id=id;node.className='modal-layer hidden task27-modal';node.setAttribute('aria-hidden','true');
      const panelCls=id==='task27Inbox'?'modal-panel task27-panel notification-inbox-panel':'modal-panel task27-panel';
      if(id==='task27Inbox'){
        node.innerHTML=`<section class="${panelCls}" role="dialog" aria-modal="true" aria-labelledby="${id}Title"><div data-task27-body></div></section>`;
      }else{
        node.innerHTML=`<section class="${panelCls}" role="dialog" aria-modal="true" aria-labelledby="${id}Title"><button class="modal-close" type="button" data-task27-close aria-label="${esc(ui('common.close'))}">×</button><h2 id="${id}Title">${esc(title)}</h2><p class="error task27-status" data-task27-status data-tone="error" role="status" aria-live="polite" hidden></p><div data-task27-body></div></section>`;
        node.querySelector('[data-task27-close]').addEventListener('click',()=>closeModal(id,true));
      }
      document.body.append(node);
      new MutationObserver(()=>{if(node.classList.contains('hidden')){if(id==='task27Prompt'&&pendingPrompt){pendingPrompt.reject(Object.assign(new Error(t('connection.cancel')),{code:'security_prompt_cancelled'}));pendingPrompt=null;}node.querySelectorAll('input[type=password],input[autocomplete=one-time-code]').forEach(input=>{input.value='';});if(id==='task29BackupModal'){backupPrecheckState=null;const fi=node.querySelector('#backupRestoreFileInput');if(fi)fi.value='';}if(id==='task27Secrets'||id==='task27Prompt')node.querySelector('[data-task27-body]').replaceChildren();}}).observe(node,{attributes:true,attributeFilter:['class']});
    }
    return node;
  }
  const body=node=>node.querySelector('[data-task27-body]');
  const status=(node,text,tone='error')=>{const box=node?.querySelector?.('[data-task27-status]');if(!box)return;box.textContent=text||'';box.dataset.tone=tone;box.className=tone==='info'?'task27-status is-info':'error task27-status is-error';box.hidden=!text;if(text){const panel=node.querySelector('.modal-panel');if(panel)panel.scrollTop=0;if(typeof box.scrollIntoView==='function')box.scrollIntoView({block:'nearest'});}};
  function bind(node,selector,callback) {node.querySelectorAll(selector).forEach(button=>button.addEventListener('click',async()=>{if(button.disabled)return;button.disabled=true;status(node,'');try{await callback(button);}catch(error){const cancelled=error?.code === 'security_prompt_cancelled';status(node,cancelled?ui('security.cancelled'):(error?.message||ui('security.failure')),cancelled?'info':'error');}finally{if(button.isConnected)button.disabled=false;}}));}
  async function prompt(title,fields,{message='',content='',button=ui('security.next'),onMount=null}={}) {
    if(pendingPrompt){pendingPrompt.reject(Object.assign(new Error(t('connection.cancel')),{code:'security_prompt_cancelled'}));pendingPrompt=null;}
    const node=modal('task27Prompt',title);$('task27PromptTitle').textContent=title;status(node,'');
    body(node).innerHTML=`${message?`<p>${esc(message)}</p>`:''}${content}<form class="stack-form">${fields.map(field=>`<label class="field-label"><span>${esc(field.label)}</span><input name="${esc(field.name)}" type="${field.type || 'text'}" ${field.type==='checkbox'?'':'maxlength="256"'} ${field.autocomplete?`autocomplete="${esc(field.autocomplete)}"`:'autocomplete="off"'} ${field.required===false?'':'required'}></label>`).join('')}<button class="primary" type="submit">${esc(button)}</button></form>`;
    const promise=new Promise((resolve,reject)=>{pendingPrompt={resolve,reject};});
    body(node).querySelector('form').addEventListener('submit',event=>{event.preventDefault();const values={};for(const field of fields){const input=body(node).querySelector(`[name="${field.name}"]`);values[field.name]=field.type==='checkbox'?input.checked:input.value;}body(node).querySelectorAll('select[name]').forEach(select=>{values[select.name]=select.value;});const waiting=pendingPrompt;pendingPrompt=null;body(node).querySelectorAll('input').forEach(input=>{input.value='';input.checked=false;});closeModal('task27Prompt',true);waiting?.resolve(values);});
    body(node).querySelectorAll('input[type=password]').forEach(input=>{if(input.name==='new_secret')wireNewPasswordField(input);else wirePasswordVisibility(input);});
    if(typeof onMount==='function')onMount(body(node));
    openModal('task27Prompt');return promise;
  }
  async function codePrompt(method,title=ui('security.verify')) {return (await prompt(title,[{name:'code',label:method==='totp'?ui('security.code'):ui('security.mailCode'),autocomplete:'one-time-code'}],{message:method==='email'?ui('security.check'):ui('security.codeHint')})).code.trim();}
  async function stepup(scope,password) {
    const snapshot=key();
    if(password===undefined)password=(await prompt(ui('security.stepUp'),[{name:'password',label:ui('security.password'),type:'password',autocomplete:'current-password'}],{message:ui('security.once')})).password;
    let result=await api('/api/security/stepup',{password,scope});password='';
    if(result.challenge)result=await api('/api/security/stepup/verify',{challenge:result.challenge,code:await codePrompt(result.method)});
    if(snapshot!==key())throw new Error(ui('security.restart'));
    return result.grant;
  }
  async function completeLogin(result) {
    if(result.mfa_required)result=await publicApi('/api/security/login/verify',{challenge:result.challenge,code:await codePrompt(result.method,ui('security.login'))});
    if(result.password_change_required){
      const values=await prompt(ui('security.set'),[{name:'new_secret',label:ui('security.newPassword'),type:'password',autocomplete:'new-password'},{name:'confirm_secret',label:ui('security.repeat'),type:'password',autocomplete:'new-password'}],{message:ui('security.temporary')});
      await publicApi('/api/security/password/complete',{challenge:result.password_change_token,...values});
      throw new Error(ui('security.changed'));
    }
    return result;
  }
  async function showCodes(codes) {
    const node=modal('task27Secrets',ui('security.safe'));
    body(node).innerHTML=`<p>${esc(ui('security.codesHint'))}</p><pre class="task27-codes" tabindex="0">${codes.map(esc).join('\n')}</pre><button type="button" data-copy-codes>${esc(ui('security.copy'))}</button><label class="admin-checkbox"><input type="checkbox" data-saved-codes>${esc(ui('security.saved'))}</label><button type="button" class="primary" data-finish-codes disabled>${esc(ui('clip.done'))}</button>`;
    status(node,'');
    body(node).querySelector('[data-copy-codes]').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(codes.join('\n'));status(node,ui('security.copied'));}catch(_){status(node,ui('security.manual'));}});
    const done=body(node).querySelector('[data-finish-codes]');body(node).querySelector('[data-saved-codes]').addEventListener('change',event=>{done.disabled=!event.target.checked;});
    const finished=new Promise(resolve=>{const observer=new MutationObserver(()=>{if(node.classList.contains('hidden')){observer.disconnect();resolve();}});observer.observe(node,{attributes:true,attributeFilter:['class']});done.addEventListener('click',()=>closeModal('task27Secrets',true));});
    openModal('task27Secrets');await finished;
  }
  async function invalidate(result,message) {
    for(const id of ['task27Security','task27Inbox','task27Mail','task30PrivacyModal'])if($(id))closeModal(id,true);
    privacyState=null;privacyPreviewState=null;privacyRequestsState=null;
    onInvalidated(message,{deferNative:Boolean(result.recovery_codes?.length)});
    if(result.recovery_codes?.length){await showCodes(result.recovery_codes);onNativeLogout();}
  }
  async function handleEmailChangeFlow(data, statusTarget) {
    const allowlistHint=data.email_test_allowlist_active?ui('security.firstTest'):ui('security.first');
    const email=(await prompt(ui('security.bind'),[{name:'email',label:ui('security.address'),type:'email',autocomplete:'email'}],{message:allowlistHint,button:ui('security.identity')})).email;
    const grant=await stepup('email_change');
    status(statusTarget,ui('security.sendingCode',{email}),'info');
    const start=await api('/api/security/email/start',{email,grant});
    const sentHint=ui('security.delivery',{status:start.delivery_status||'accepted',email});
    status(statusTarget,sentHint,'info');
    const result=await api('/api/security/email/confirm',{challenge:start.challenge,code:await codePrompt('email',ui('security.confirmEmail'))});
    await invalidate(result,ui('security.bound'));
  }

  async function handleMfaSetupFlow(data, method, statusTarget) {
    if(method==='email'&&!data.email){status(statusTarget,ui('security.require'),'error');return;}
    const grant=await stepup('mfa_change');
    if(method==='email')status(statusTarget,ui('security.sendEnable',{email:data.email}),'info');
    const start=await api('/api/security/mfa/start',{method,grant});
    let code;
    if(method==='totp') {
      const uri=new URL(start.otpauth_uri);
      if(uri.protocol!=='otpauth:'||uri.hostname!=='totp'||uri.searchParams.get('secret')!==start.secret||uri.searchParams.get('issuer')!=='Aeris'||uri.searchParams.get('algorithm')!=='SHA1'||uri.searchParams.get('digits')!=='6'||uri.searchParams.get('period')!=='30')throw new Error(ui('security.badConfig'));
      const answer=prompt(ui('security.setup'),[{name:'code',label:ui('security.six'),autocomplete:'one-time-code'}],{message:ui('security.options'),content:`<div class="task27-qr" id="task27TotpQr"></div><p><a id="task27OpenAuthenticator" rel="noreferrer noopener" class="button-secondary">${esc(ui('security.open'))}</a></p><p id="task27AuthenticatorFallback" role="status">${esc(ui('security.fallback'))}</p><p>${esc(ui('security.issuer'))}${esc(getAccount()?.username || '')}<br>${esc(ui('security.parameters'))}</p><p class="task27-key" tabindex="0">${esc(start.secret)}</p><button type="button" id="task27CopyTotpSecret">${esc(ui('security.copySecret'))}</button><p class="meta-line">${esc(ui('security.clock'))}</p>`});
      const target=$('task27TotpQr');
      if(typeof window.qrcode==='function'){const qr=window.qrcode(0,'M');qr.addData(start.otpauth_uri);qr.make();target.innerHTML=qr.createSvgTag({cellSize:4,margin:16});target.setAttribute('role','img');target.setAttribute('aria-label',ui('security.qr'));}
      else target.textContent=ui('security.qrError');
      $('task27OpenAuthenticator').href=start.otpauth_uri;
      $('task27OpenAuthenticator').addEventListener('click',()=>{$('task27AuthenticatorFallback').textContent=ui('security.requested');});
      $('task27CopyTotpSecret').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(start.secret);$('task27AuthenticatorFallback').textContent=ui('security.secretCopied');}catch(_){$('task27AuthenticatorFallback').textContent=ui('security.selectKey');}});
      code=(await answer).code;
    } else {
      status(statusTarget,ui('security.switchCode',{status:start.delivery_status||'accepted',email:data.email}),'info');
      code=await codePrompt('email',ui('security.confirmEnable'));
    }
    const result=await api('/api/security/mfa/confirm',{challenge:start.challenge,code:code.trim()});
    await invalidate(result,ui('security.updated'));
  }

  async function openSecurity() {
    const snapshot=key(),node=modal('task27Security',ui('security.security'));body(node).textContent=ui('security.loading');status(node,'');openModal('task27Security');
    try {
      const data=await apiGet('/api/security/overview');if(snapshot!==key())return;
      const valid=data.sessions.filter(session=>session.valid);
      body(node).innerHTML=`<div class="task27-security-summary"><article><h3>${esc(ui('security.secret'))}</h3><p>${data.password_changed_at?esc(ui('security.last',{time:date(data.password_changed_at)})):ui('security.unavailable')}</p><p>${esc(ui('security.advice'))}</p><button type="button" data-security-password>${esc(ui('security.change'))}</button></article><article><h3>${esc(ui('security.linked'))}</h3><p>${esc(data.email || ui('security.noEmail'))}</p>${data.email_test_allowlist_active?`<p class="task27-note">${esc(ui('security.test'))}</p>`:''}<button type="button" data-security-email>${data.email?ui('security.changeEmail'):ui('security.bind')}</button></article><article><h3>${esc(ui('security.mfa'))}</h3><p>${esc(ui('security.method'))}${esc(labels[data.mfa_method])}</p><p>${esc(ui('security.optional'))}</p>${data.enrollment_enabled&&!data.email?`<p class="task27-note">${esc(ui('security.need'))}</p>`:''}<div class="action-row">${data.enrollment_enabled?`<button type="button" data-security-mfa="email">${esc(ui('security.useEmail'))}</button><button type="button" data-security-mfa="totp">${esc(ui('security.useApp'))}</button>`:`<p>${esc(ui('security.notAvailable'))}</p>`}${data.mfa_method!=='none'?`<button type="button" data-security-disable>${esc(ui('security.disable'))}</button>`:''}</div></article><article><h3>${esc(ui('security.codes'))}</h3><p>${data.mfa_method==='totp'?esc(ui('security.remaining',{count:Number(data.recovery_codes_remaining)})):ui('security.turnOn')}</p>${data.mfa_method==='totp'?`<button type="button" data-security-recovery>${esc(ui('security.regenerate'))}</button>`:''}</article><article><h3>${esc(ui('security.backup'))}</h3><p>${esc(ui('security.export'))}</p><button type="button" data-security-backup>${esc(ui('security.backupCenter'))}</button></article><article><h3>${esc(ui('security.privacy'))}</h3><p>${esc(ui('security.privacyHelp'))}</p><button type="button" data-security-privacy>${esc(ui('security.privacyCenter'))}</button></article></div><h3>${esc(ui('security.devices'))}</h3><p>${esc(ui('security.models'))}</p><div class="task27-session-list">${valid.map(session=>`<article><div><strong>${esc(session.client || ui('security.browser'))}${session.current?ui('security.thisSession'):''}</strong><p>${esc(ui('security.created'))}${esc(date(session.created_at))}<br>${esc(ui('security.seen'))}${esc(date(session.last_seen_at))}</p></div><button type="button" data-revoke-id="${esc(session.id)}" data-kind="${session.kind}">${esc(ui('security.logout'))}</button></article>`).join('') || `<p>${esc(ui('security.noSessions'))}</p>`}</div><div class="action-row"><button type="button" data-revoke-mode="others">${esc(ui('security.others'))}</button><button type="button" data-revoke-mode="all">${esc(ui('security.all'))}</button></div><h3>${esc(ui('security.activity'))}</h3><ul>${data.events.map(event=>`<li>${esc(eventLabels[event.event_type] || ui('security.event'))} · ${esc(date(event.created_at))}</li>`).join('') || `<li>${esc(ui('security.noEvents'))}</li>`}</ul>`;
      const summary = body(node).querySelector('.task27-security-summary');
      void apiGet('/api/account/profile').then(profile => {
        if (!summary?.isConnected || snapshot !== key()) return;
        const card = document.createElement('article');
        const heading = document.createElement('h3');
        const current = document.createElement('p');
        const edit = document.createElement('button');
        heading.textContent = ui('security.profile');
        current.textContent = profile.username;
        edit.type = 'button';
        edit.textContent = ui('security.rename');
        edit.dataset.securityProfile = '';
        card.append(heading, current);
        if (profile.username_editable) card.append(edit);
        summary.prepend(card);
        bind(node, '[data-security-profile]', async () => {
          const latest = await apiGet('/api/account/profile');
          const values = await prompt(ui('security.rename'), [{name:'username',label:ui('security.newName'),autocomplete:'username'}]);
          const grant = await stepup('profile_change');
          const saved = await api('/api/account/profile', { username: values.username, expected_revision: latest.revision, grant });
          if (snapshot === key()) current.textContent = saved.username;
          status(node, ui('security.changedName'));
        });
      }).catch(() => {});
      bind(node,'[data-security-password]',async()=>{
        const grant=await stepup('password_change');
        const values=await prompt(ui('security.changePassword'),[{name:'new_secret',label:ui('security.newPassword'),type:'password',autocomplete:'new-password'},{name:'confirm_secret',label:ui('security.repeat'),type:'password',autocomplete:'new-password'}]);
        await invalidate(await api('/api/account/secret',{grant,...values}),ui('security.reauth'));
      });
      bind(node,'[data-security-email]',()=>handleEmailChangeFlow(data,node));
      bind(node,'[data-security-mfa]',button=>handleMfaSetupFlow(data,button.dataset.securityMfa,node));
      bind(node,'[data-security-disable]',async()=>{await prompt(ui('security.confirmDisable'),[{name:'confirm',label:ui('security.agree'),type:'checkbox'}],{button:ui('security.continue')});await invalidate(await api('/api/security/mfa/disable',{grant:await stepup('mfa_change')}),ui('security.disabledLogin'));});
      bind(node,'[data-security-recovery]',async()=>{const result=await api('/api/security/recovery/regenerate',{grant:await stepup('recovery_regenerate')});await showCodes(result.recovery_codes);});
      bind(node,'[data-security-backup]',()=>{closeModal('task27Security',true);void openBackupCenter();});
      bind(node,'[data-security-privacy]',()=>{closeModal('task27Security',true);void openPrivacyCenter();});
      const revoke=async payload=>{await prompt(ui('security.confirmLogout'),[{name:'confirm',label:ui('security.logoutSelected'),type:'checkbox'}]);const result=await api('/api/security/sessions/revoke',{...payload,grant:await stepup('sessions_revoke')});if(result.session_invalidated)await invalidate(result,ui('security.signIn'));else await openSecurity();};
      bind(node,'[data-revoke-id]',button=>revoke({mode:'single',id:button.dataset.revokeId,kind:button.dataset.kind}));
      bind(node,'[data-revoke-mode]',button=>revoke({mode:button.dataset.revokeMode}));
    } catch(error){status(node,error.message);}
  }
  const NC_CATEGORIES = [
    { key: '', get label(){return ui('security.categories')} },
    { key: 'security', get label(){return ui('security.security')} },
    { key: 'membership', get label(){return ui('security.membership')} },
    { key: 'sync', get label(){return ui('security.sync')} },
    { key: 'backup', get label(){return ui('security.backups')} },
    { key: 'system', get label(){return ui('security.system')} },
  ];
  const NC_CAT_LABELS = { get security(){return ui('security.security')}, get membership(){return ui('security.membership')}, get sync(){return ui('security.sync')}, get backup(){return ui('security.backups')}, get system(){return ui('security.system')}, get admin(){return ui('security.admin')} };
  const NC_CAT_ICONS = {
    security: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/></svg>',
    membership: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2Z"/></svg>',
    sync: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>',
    backup: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/></svg>',
    system: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg>',
    admin: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg>',
  };
  const msgKey = m => `${m.source}:${m.id}`;
  function shanghaiDayKey(iso){
    try{
      const d=iso?new Date(iso):new Date();
      return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);
    }catch(_){return String(iso||'').slice(0,10);}
  }
  function dateGroupLabel(iso){
    const day=shanghaiDayKey(iso), today=shanghaiDayKey(new Date().toISOString()), yest=shanghaiDayKey(new Date(Date.now()-86400000).toISOString());
    if(day===today)return ui('security.today');
    if(day===yest)return ui('security.yesterday');
    return ui('security.earlier');
  }
  function formatTimeShort(iso){
    if(!iso)return '';
    try{
      return formatDateTime(new Date(iso),{timeZone:'Asia/Shanghai',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
    }catch(_){return String(iso);}
  }
  function isActionUnavailable(msg){
    if(!msg?.action_route)return {disabled:true,reason:''};
    if(msg.expires_at&&Number.isFinite(Date.parse(msg.expires_at))&&Date.parse(msg.expires_at)<=Date.now()){
      return {disabled:true,reason:ui('security.expired')};
    }
    if(msg.action_route.startsWith('https://ds.thewyj.uk/')&&!getAccount()?.is_admin){
      return {disabled:true,reason:ui('security.adminOnly')};
    }
    return {disabled:false,reason:''};
  }
  function cacheInboxSnapshot(data){
    const offOwner=getOfflineOwner();
    if(!offlineDrafts||!offOwner)return;
    try{
      offlineDrafts.set(offOwner,'notifications:inbox','notifications',{
        filter,category,page,unread_count:data.unread_count,unread_by_category:data.unread_by_category||{},
        total:data.total,messages:(data.messages||[]).slice(0,30),cached_at:new Date().toISOString(),
      },{label:ui('security.snapshot')});
    }catch(_){}
  }
  function readCachedInboxSnapshot(){
    const offOwner=getOfflineOwner();
    if(!offlineDrafts||!offOwner)return null;
    try{return offlineDrafts.get(offOwner,'notifications:inbox')?.data||null;}catch(_){return null;}
  }
  async function pendingReadQueueSet(){
    const offOwner=getOfflineOwner();
    if(!offlineOutbox||!offOwner)return new Set();
    try{
      const rows=await offlineOutbox.list(offOwner);
      return new Set(rows.filter(r=>r.kind==='notification_read'&&r.state!=='synced').map(r=>`${r.payload?.source}:${r.payload?.id}`));
    }catch(_){return new Set();}
  }
  async function queueOfflineReadReceipt(source,id){
    const offOwner=getOfflineOwner();
    if(!offlineOutbox||!offOwner)return false;
    await offlineOutbox.enqueue({
      ownerId:offOwner,
      kind:'notification_read',
      payload:{source,id},
      label:ui('security.receipt'),
      refKey:`notif_read:${source}:${id}`,
      opId:crypto.randomUUID(),
    });
    registerBackgroundSync();
    return true;
  }
  const NC_CHECK_ICON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
  const NC_CHECK_ALL_ICON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 7 17l-5-5"/><path d="m22 10-7.5 7.5L13 16"/></svg>';
  const NC_PREFS_ICON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>';
  const NC_REFRESH_ICON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>';
  let lastInboxSyncAt=0,inboxPendingReadKeys=new Set(),readSeq=0,readPersistChain=Promise.resolve();

  function animateElement(el,keyframes,durationMs,easing='cubic-bezier(0.16, 1, 0.3, 1)',prevAnimRef=null){
    if(prevAnimRef){try{prevAnimRef.cancel();}catch(_){}}
    if(!el||prefersReducedMotion(window)||typeof el.animate!=='function')return null;
    try{
      const anim=el.animate(keyframes,{duration:durationMs,easing,fill:'none'});
      anim.finished?.catch?.(()=>{});
      return anim;
    }catch(_){return null;}
  }

  function ensureInboxShell(node){
    const host=body(node);
    let root=host.querySelector('.nc-root');
    if(root?.lang===displayLanguage())return root;
    const cats=[...NC_CATEGORIES,...(getAccount()?.is_admin?[{key:'admin',label:ui('security.admin')}]:[])];
    host.innerHTML=`
      <div class="nc-root" lang="${displayLanguage()}">
        <header class="nc-header">
          <div class="nc-header-title-wrap">
            <h2 id="task27InboxTitle">${esc(ui('security.inbox'))}</h2>
            <span class="nc-header-summary" data-nc-summary></span>
          </div>
          <div class="nc-header-actions">
            <button type="button" class="button-ghost nc-header-action-btn" data-read-all disabled aria-label="${esc(ui('security.readAll'))}" title="${esc(ui('security.readAll'))}">${NC_CHECK_ALL_ICON}<span class="nc-btn-label">${esc(ui('security.total',{count:0}))}</span></button>
            <button type="button" class="button-ghost nc-header-action-btn" data-inbox-prefs aria-label="${esc(ui('security.preferences'))}" title="${esc(ui('security.preferences'))}">${NC_PREFS_ICON}<span class="nc-btn-label">${esc(ui('security.preferences'))}</span></button>
            <button type="button" class="button-ghost nc-icon-btn" data-inbox-refresh aria-label="${esc(ui('security.refresh'))}" title="${esc(ui('common.refresh'))}">${NC_REFRESH_ICON}</button>
            <button type="button" class="modal-close nc-close-btn" data-task27-close aria-label="${esc(ui('common.close'))}">×</button>
          </div>
        </header>
        <div class="nc-progress-line" data-nc-progress hidden aria-hidden="true"></div>
        <p class="error task27-status" data-task27-status data-tone="error" role="status" aria-live="polite" hidden></p>
        <div class="nc-filter-bar" data-nc-filter-bar>
          <div class="nc-status-tabs ds-segmented" role="tablist" aria-label="${esc(ui('security.filter'))}" data-indicator-style="pill">
            ${[['all',ui('security.any')],['unread',ui('security.unread')],['read',ui('security.readStatus')],['archived',ui('security.archived')]].map(([v,lbl])=>`<button type="button" role="tab" aria-selected="${filter===v?'true':'false'}" class="nc-seg-btn${filter===v?' is-active':''}" data-nc-filter="${v}">${esc(lbl)}</button>`).join('')}
          </div>
          <div class="nc-cat-bar" role="tablist" aria-label="${esc(ui('security.category'))}">
            ${cats.map(c=>`<button type="button" role="tab" aria-selected="${category===c.key?'true':'false'}" class="nc-cat-chip${category===c.key?' is-active':''}" data-nc-cat="${esc(c.key)}">${esc(c.label)}</button>`).join('')}
          </div>
        </div>
        <div class="nc-banners" data-nc-banners hidden></div>
        <div class="nc-shell" data-nc-shell>
          <section class="nc-list-col" aria-label="${esc(ui('security.list'))}">
            <div class="nc-list-pane" data-nc-list-pane tabindex="-1"></div>
            <div class="nc-pagination" data-nc-pagination hidden>
              <button type="button" class="button-ghost" data-inbox-prev disabled>${esc(ui('security.previous'))}</button>
              <span class="meta-line" data-nc-page-label>${esc(ui('security.page',{page:1}))}</span>
              <button type="button" class="button-ghost" data-inbox-next disabled>${esc(ui('security.nextPage'))}</button>
            </div>
          </section>
          <section class="nc-detail-pane" data-nc-detail-pane aria-label="${esc(ui('security.detail'))}"></section>
        </div>
      </div>`;
    root=host.querySelector('.nc-root');
    if(!inboxShellBound){
      inboxShellBound=true;
      host.addEventListener('click',event=>{
        const target=event.target;
        if(!(target instanceof Element))return;
        if(target.closest('[data-task27-close]')){closeModal('task27Inbox');return;}
        const filterBtn=target.closest('[data-nc-filter]');
        if(filterBtn){
          const nextFilter=filterBtn.dataset.ncFilter||'all';
          if(nextFilter===filter&&page===1)return;
          filter=nextFilter;page=1;selectedKey='';
          void switchInboxView(node);
          return;
        }
        const catBtn=target.closest('[data-nc-cat]');
        if(catBtn){
          const nextCat=catBtn.dataset.ncCat||'';
          if(nextCat===category&&page===1)return;
          category=nextCat;page=1;selectedKey='';
          void switchInboxView(node);
          return;
        }
        if(target.closest('[data-nc-back]')){
          selectedKey='';
          syncMobileDetailState(node,false);
          const listPane=root.querySelector('[data-nc-list-pane]');
          activeSwipeAnim=animateElement(listPane,[{opacity:0.45,transform:'translate3d(-14px,0,0)'},{opacity:1,transform:'translate3d(0,0,0)'}],170,'cubic-bezier(0.16, 1, 0.3, 1)',activeSwipeAnim);
          return;
        }
        if(target.closest('[data-inbox-prefs]')){
          closeModal('task27Inbox',true);
          if(typeof openAccountTab==='function')openAccountTab('preferences');
          return;
        }
        if(target.closest('[data-inbox-refresh]')){
          void drawInbox({animateList:true,forceNetwork:true}).catch(e=>status(node,e.message));
          return;
        }
        if(target.closest('[data-inbox-retry]')){
          renderInboxSkeleton(node);
          void drawInbox({animateList:true,forceNetwork:true}).catch(e=>status(node,e.message));
          return;
        }
        const readBtn=target.closest('[data-read-id]');
        if(readBtn&&!readBtn.disabled){
          void handleMarkReadAction(node,readBtn.dataset.readSource,readBtn.dataset.readId,readBtn);
          return;
        }
        const ackBtn=target.closest('[data-ack-id]');
        if(ackBtn&&!ackBtn.disabled){
          void runInboxButton(node,ackBtn,async()=>{
            await prompt(ui('security.acknowledge'),[{name:'confirm',label:ui('security.acknowledged'),type:'checkbox'}]);
            await api('/api/messages/receipt',{message_id:ackBtn.dataset.ackId,action:'acknowledge'});
            inboxCache.clear();broadcastNotifSync();await drawInbox({forceNetwork:true});
          });
          return;
        }
        const archBtn=target.closest('[data-archive-id]');
        if(archBtn&&!archBtn.disabled){
          const s=archBtn.dataset.archiveSource,id=archBtn.dataset.archiveId,nextArch=archBtn.dataset.archiveNext==='true';
          void runInboxButton(node,archBtn,async()=>{
            await animateItemDismiss(node,`${s}:${id}`);
            await api('/api/notifications/archive',{source:s,id,archived:nextArch});
            if(selectedKey===`${s}:${id}`)selectedKey='';
            inboxCache.clear();broadcastNotifSync();await drawInbox({forceNetwork:true});
          });
          return;
        }
        const delBtn=target.closest('[data-delete-id]');
        if(delBtn&&!delBtn.disabled){
          const s=delBtn.dataset.deleteSource,id=delBtn.dataset.deleteId;
          void runInboxButton(node,delBtn,async()=>{
            await animateItemDismiss(node,`${s}:${id}`);
            await api('/api/notifications/delete',{source:s,id});
            if(selectedKey===`${s}:${id}`)selectedKey='';
            inboxCache.clear();broadcastNotifSync();await drawInbox({forceNetwork:true});
          });
          return;
        }
        const readAllBtn=target.closest('[data-read-all]');
        if(readAllBtn&&!readAllBtn.disabled){
          void runInboxButton(node,readAllBtn,async()=>{
            const preview=await api('/api/notifications/read-all/preview',{});
            if(!preview.count){inboxCache.clear();await drawInbox({forceNetwork:true});return;}
            await prompt(ui('security.confirmRead'),[{name:'confirm',label:ui('security.markCount',{count:preview.count}),type:'checkbox'}],{message:ui('security.readHint'),button:ui('security.readButton')});
            const res=await api('/api/notifications/read-all',{confirmation:preview.confirmation,confirm:true});
            inboxCache.clear();broadcastNotifSync(res.unread_count);await drawInbox({forceNetwork:true});
          });
          return;
        }
        const actionBtn=target.closest('[data-nc-action-route]');
        if(actionBtn){
          const route=actionBtn.dataset.ncActionRoute||'';
          if(!route)return;
          if(route.startsWith('https://')){window.open(route,'_blank','noopener,noreferrer');return;}
          closeModal('task27Inbox',true);
          if(typeof onNavigateAction==='function')onNavigateAction(route);
          return;
        }
        const prevBtn=target.closest('[data-inbox-prev]');
        if(prevBtn&&!prevBtn.disabled){page=Math.max(1,page-1);selectedKey='';void switchInboxView(node);return;}
        const nextBtn=target.closest('[data-inbox-next]');
        if(nextBtn&&!nextBtn.disabled){page+=1;selectedKey='';void switchInboxView(node);return;}
        const hitBtn=target.closest('[data-select-id]');
        if(hitBtn){
          void selectMessageInPlace(node,hitBtn.dataset.selectSource,hitBtn.dataset.selectId);
        }
      });
      node.addEventListener('keydown',event=>{
        if(node.classList.contains('hidden'))return;
        if(event.key==='Escape'&&window.innerWidth<768&&root.classList.contains('is-detail-open')){
          event.preventDefault();event.stopPropagation();
          selectedKey='';syncMobileDetailState(node,false);return;
        }
        if(['ArrowDown','ArrowUp','j','k'].includes(event.key)&&!event.metaKey&&!event.ctrlKey&&!event.altKey){
          const activeTag=document.activeElement?.tagName;
          if(activeTag==='INPUT'||activeTag==='TEXTAREA'||activeTag==='SELECT')return;
          const items=inboxState?.messages||[];
          if(!items.length)return;
          event.preventDefault();
          const idx=items.findIndex(m=>msgKey(m)===selectedKey);
          const delta=(event.key==='ArrowDown'||event.key==='j')?1:-1;
          const nextIdx=idx<0?0:Math.max(0,Math.min(items.length-1,idx+delta));
          const targetItem=items[nextIdx];
          if(targetItem&&msgKey(targetItem)!==selectedKey){
            void selectMessageInPlace(node,targetItem.source,targetItem.id);
            const rowEl=root.querySelector(`.nc-item[data-nc-key="${CSS.escape(msgKey(targetItem))}"]`);
            rowEl?.scrollIntoView?.({block:'nearest'});
          }
        }
      });
    }
    return root;
  }

  async function runInboxButton(node,button,callback){
    if(button.disabled)return;
    button.disabled=true;status(node,'');
    try{await callback();}
    catch(error){
      const cancelled=error?.code === 'security_prompt_cancelled';
      status(node,cancelled?ui('security.cancelled'):(error?.message||ui('security.failure')),cancelled?'info':'error');
    }finally{if(button.isConnected)button.disabled=false;}
  }

  async function animateItemDismiss(node,itemKey){
    const row=node.querySelector(`.nc-item[data-nc-key="${CSS.escape(itemKey)}"]`);
    if(!row||prefersReducedMotion(window)||typeof row.animate!=='function')return;
    const h=row.getBoundingClientRect().height;
    try{
      await row.animate([
        {opacity:1,transform:'translate3d(0,0,0)',maxHeight:`${h}px`},
        {opacity:0,transform:'translate3d(-12px,0,0)',maxHeight:'0px',paddingTop:'0px',paddingBottom:'0px'},
      ],{duration:180,easing:'cubic-bezier(0.16, 1, 0.3, 1)',fill:'forwards'}).finished;
    }catch(_){}
  }

  function setInboxLoading(node,loading){
    const bar=node?.querySelector?.('[data-nc-progress]');
    const refBtn=node?.querySelector?.('[data-inbox-refresh]');
    if(bar)bar.hidden=!loading;
    if(refBtn)refBtn.classList.toggle('is-spinning',Boolean(loading));
  }

  function syncMobileDetailState(node,open){
    const root=node?.querySelector?.('.nc-root');
    const shell=node?.querySelector?.('[data-nc-shell]');
    if(shell)shell.classList.toggle('has-selection',Boolean(open));
    if(root)root.classList.toggle('is-detail-open',Boolean(open));
    node?.querySelectorAll?.('.nc-item.is-selected').forEach(el=>{
      if(!open)el.classList.remove('is-selected');
    });
  }

  function syncInboxControls(node,data,offline,pendingCount){
    const root=ensureInboxShell(node);
    const unreadTotal=Number(data?.unread_count||0);
    const summaryEl=root.querySelector('[data-nc-summary]');
    if(summaryEl)summaryEl.textContent=unreadTotal?ui('security.unreadTotal',{count:unreadTotal}):ui('security.allRead');
    const readAllBtn=root.querySelector('[data-read-all]');
    if(readAllBtn){
      const labelSpan=readAllBtn.querySelector('.nc-btn-label');
      if(labelSpan)labelSpan.textContent=ui('security.total',{count:unreadTotal});
      readAllBtn.setAttribute('aria-label',ui('security.countAll',{count:unreadTotal}));
      readAllBtn.title=ui('security.countAll',{count:unreadTotal});
      readAllBtn.disabled=!unreadTotal||offline;
    }
    const refreshBtn=root.querySelector('[data-inbox-refresh]');
    if(refreshBtn)refreshBtn.disabled=Boolean(offline);
    root.querySelectorAll('[data-nc-filter]').forEach(btn=>{
      const v=btn.dataset.ncFilter||'all',active=filter===v;
      btn.classList.toggle('is-active',active);
      btn.setAttribute('aria-selected',active?'true':'false');
      if(v==='unread')btn.textContent=unreadTotal?ui('security.countUnread',{count:unreadTotal}):ui('security.unread');
    });
    const cats=[...NC_CATEGORIES,...(getAccount()?.is_admin?[{key:'admin',label:ui('security.admin')}]:[])];
    root.querySelectorAll('[data-nc-cat]').forEach(btn=>{
      const cKey=btn.dataset.ncCat||'',active=category===cKey;
      const meta=cats.find(c=>c.key===cKey);
      const cnt=cKey?Number(data?.unread_by_category?.[cKey]||0):0;
      btn.classList.toggle('is-active',active);
      btn.setAttribute('aria-selected',active?'true':'false');
      btn.innerHTML=`${esc(meta?.label||cKey)}${cnt>0?` <span>${cnt}</span>`:''}`;
    });
    const bannerHost=root.querySelector('[data-nc-banners]');
    if(bannerHost){
      const lines=[];
      if(offline)lines.push(`<p class="task27-status is-info">${esc(ui('security.offline'))}</p>`);
      if(pendingCount&&!offline)lines.push(`<p class="task27-status is-info">${esc(ui('security.pendingSync',{count:pendingCount}))}</p>`);
      bannerHost.innerHTML=lines.join('');
      bannerHost.hidden=!lines.length;
    }
  }

  function renderDetailMarkup(selected,offline){
    if(!selected){
      return `<div class="nc-detail-empty"><div class="nc-empty-ghost-rows" aria-hidden="true"><span></span><span></span><span></span></div><p>${esc(ui('security.pick'))}</p></div>`;
    }
    const cat=selected.category||'security',prio=selected.priority||'normal';
    const actionCheck=isActionUnavailable(selected);
    const copy=inboxCopy(selected);
    const isArchived=Boolean(selected.archived_at);
    const readLabel=selected._pending_sync?ui('security.localRead'):selected.read_at?ui('security.readStatus'):ui('security.unread');
    return `
      <div class="nc-detail-topbar">
        <button type="button" class="button-ghost" data-nc-back>${esc(ui('security.back'))}</button>
        <span class="nc-detail-read-state">${esc(readLabel)}</span>
      </div>
      <div class="nc-detail-scroll">
        <div class="nc-detail-card">
          <div class="nc-detail-head">
            <div class="nc-detail-badges">
              <span class="nc-detail-cat is-${esc(cat)}">${NC_CAT_ICONS[cat]||''}<span>${esc(NC_CAT_LABELS[cat]||selected.type)}</span></span>
              ${prio==='urgent'?`<span class="nc-prio is-urgent">${esc(ui('security.urgent'))}</span>`:prio==='high'?`<span class="nc-prio is-high">${esc(ui('security.high'))}</span>`:''}
              <span class="nc-detail-read-state">${esc(readLabel)}</span>
              ${isArchived?`<span class="status-badge">${esc(ui('security.archived'))}</span>`:''}
            </div>
            <h3>${esc(copy.title)}</h3>
            <p class="nc-detail-meta">${esc(ui('security.sentTime'))}${esc(date(selected.created_at))}${selected.expires_at?`${esc(ui('security.expires'))}${esc(date(selected.expires_at))}`:''}</p>
          </div>
          <div class="task27-message-body nc-detail-body">${esc(copy.body)}</div>
          <div class="nc-detail-actions">
            ${selected.action_route?(actionCheck.disabled?`<span class="meta-line">${esc(actionCheck.reason)}</span>`:`<button type="button" class="primary" data-nc-action-route="${esc(selected.action_route)}">${esc(copy.action_label||ui('security.action'))}</button>`):''}
            ${!selected.read_at&&!selected._pending_sync?`<button type="button" class="button-secondary" data-read-source="${esc(selected.source)}" data-read-id="${esc(selected.id)}">${esc(ui('security.mark'))}</button>`:''}
            ${selected.requires_confirmation&&!selected.acknowledged_at?`<button type="button" class="primary" data-ack-id="${esc(selected.id)}">${esc(ui('security.explicit'))}</button>`:''}
            ${!offline?`<button type="button" class="button-ghost" data-archive-source="${esc(selected.source)}" data-archive-id="${esc(selected.id)}" data-archive-next="${isArchived?'false':'true'}">${isArchived?ui('security.restore'):ui('security.archive')}</button>`:''}
            ${!offline&&!(selected.requires_confirmation&&!selected.acknowledged_at)?`<button type="button" class="button-ghost danger-text" data-delete-source="${esc(selected.source)}" data-delete-id="${esc(selected.id)}">${esc(ui('common.delete'))}</button>`:''}
          </div>
        </div>
      </div>`;
  }

  function renderDetailPane(node,selected,offline,{animate=false,mobileSlide=false}={}){
    const root=ensureInboxShell(node);
    const pane=root.querySelector('[data-nc-detail-pane]');
    if(!pane)return;
    pane.innerHTML=renderDetailMarkup(selected,offline);
    const scrollEl=pane.querySelector('.nc-detail-scroll');
    if(scrollEl)scrollEl.scrollTop=0;
    if(mobileSlide){
      activeSwipeAnim=animateElement(pane,[{opacity:0.4,transform:'translate3d(18px,0,0)'},{opacity:1,transform:'translate3d(0,0,0)'}],190,'cubic-bezier(0.16, 1, 0.3, 1)',activeSwipeAnim);
    }else if(animate){
      const card=pane.querySelector('.nc-detail-card');
      activeDetailAnim=animateElement(card,[{opacity:0.35,transform:'translate3d(0,6px,0)'},{opacity:1,transform:'translate3d(0,0,0)'}],150,'cubic-bezier(0.16, 1, 0.3, 1)',activeDetailAnim);
    }
  }

  function renderInboxSkeleton(node){
    const root=ensureInboxShell(node);
    const listPane=root.querySelector('[data-nc-list-pane]');
    if(listPane)listPane.innerHTML='<div class="nc-skeleton-list"><div class="nc-skeleton-row"></div><div class="nc-skeleton-row"></div><div class="nc-skeleton-row"></div><div class="nc-skeleton-row"></div></div>';
    renderDetailPane(node,null,false);
  }

  async function renderInboxState(node,data,{offline=false,animateList=false,preserveScroll=true}={}){
    const root=ensureInboxShell(node);
    const listPane=root.querySelector('[data-nc-list-pane]');
    const prevScrollTop=preserveScroll&&listPane?listPane.scrollTop:0;
    inboxState=data;inboxOffline=offline;setBadge(data.unread_count);
    const pendingSet=await pendingReadQueueSet();
    inboxPendingReadKeys=pendingSet;
    const messages=(data.messages||[]).map(m=>pendingSet.has(msgKey(m))?{...m,_pending_sync:true}:m);
    inboxState={...data,messages};
    let selected=messages.find(m=>msgKey(m)===selectedKey)||null;
    if(!selected&&messages.length&&window.innerWidth>=768){selected=messages[0];selectedKey=msgKey(selected);}
    syncInboxControls(node,inboxState,offline,pendingSet.size);
    syncMobileDetailState(node,Boolean(selectedKey&&selected));

    const groups=[];
    for(const m of messages){
      const lbl=dateGroupLabel(m.created_at);
      let g=groups.find(x=>x.label===lbl);
      if(!g){g={label:lbl,items:[]};groups.push(g);}
      g.items.push(m);
    }
    const emptyText=filter==='unread'?ui('security.emptyUnread'):filter==='archived'?ui('security.emptyArchive'):category?ui('security.emptyCategory',{category:NC_CAT_LABELS[category]||category}):ui('security.emptyAll');
    const listHtml=groups.length?groups.map(g=>`<div class="nc-date-group"><div class="nc-date-heading">${esc(g.label)}</div>${g.items.map(m=>{
      const k=msgKey(m),unread=!m.read_at&&!m._pending_sync,sel=selected&&msgKey(selected)===k;
      const cat=m.category||'security',prio=m.priority||'normal';
      const copy=inboxCopy(m);
      const snippet=String(copy.body||'').replace(/\s+/g,' ').trim().slice(0,84);
      return `<article class="nc-item${unread?' is-unread':''}${sel?' is-selected':''}" data-nc-key="${esc(k)}">
        <button type="button" class="nc-item-hit" data-select-id="${esc(m.id)}" data-select-source="${esc(m.source)}">
          <span class="nc-item-icon-wrap"><span class="nc-item-icon is-${esc(cat)}">${NC_CAT_ICONS[cat]||NC_CAT_ICONS.security}</span></span>
          <span class="nc-item-main">
            <span class="nc-item-top">
              <span class="nc-item-cat">${esc(NC_CAT_LABELS[cat]||m.type||ui('security.notification'))}</span>
              ${prio==='urgent'?`<span class="nc-prio is-urgent">${esc(ui('security.urgent'))}</span>`:prio==='high'?`<span class="nc-prio is-high">${esc(ui('security.high'))}</span>`:''}
              ${m._pending_sync?`<span class="nc-sync-pill">${esc(ui('security.wait'))}</span>`:''}
              ${m.acknowledged_at?`<span class="nc-ack-tag">${esc(ui('security.confirmed'))}</span>`:''}
              <time class="tabular-nums">${esc(formatTimeShort(m.created_at))}</time>
            </span>
            <span class="nc-item-title-row">
              ${unread?`<span class="nc-unread-dot" aria-label="${esc(ui('security.unread'))}"></span>`:''}
              <strong class="nc-item-title">${esc(copy.title)}</strong>
            </span>
            <span class="nc-item-snippet">${esc(snippet)}</span>
          </span>
        </button>
        ${(unread||(m.requires_confirmation&&!m.acknowledged_at))?`<div class="nc-item-trailing">
          ${unread?`<button type="button" class="button-ghost nc-quick-read-btn" data-read-source="${esc(m.source)}" data-read-id="${esc(m.id)}" aria-label="${esc(ui('security.mark'))}" title="${esc(ui('security.mark'))}">${NC_CHECK_ICON}</button>`:''}
          ${m.requires_confirmation&&!m.acknowledged_at?`<button type="button" class="primary nc-quick-ack-btn" data-ack-id="${esc(m.id)}">${esc(ui('shell.confirm'))}</button>`:''}
        </div>`:''}
      </article>`;
    }).join('')}</div>`).join(''):`<div class="nc-empty"><div class="nc-empty-ghost-rows" aria-hidden="true"><span></span><span></span><span></span></div><div class="nc-empty-icon">${NC_CAT_ICONS[category||'system']||NC_CAT_ICONS.system}</div><p>${esc(emptyText)}</p></div>`;

    if(listPane){
      listPane.innerHTML=`<div class="task27-inbox-list">${listHtml}</div>`;
      listPane.scrollTop=preserveScroll?prevScrollTop:0;
      if(animateList){
        const listWrap=listPane.querySelector('.task27-inbox-list');
        activeListAnim=animateElement(listWrap,[{opacity:0.5,transform:'translate3d(0,4px,0)'},{opacity:1,transform:'translate3d(0,0,0)'}],140,'cubic-bezier(0.16, 1, 0.3, 1)',activeListAnim);
      }
    }
    const pagEl=root.querySelector('[data-nc-pagination]');
    if(pagEl){
      const total=Number(data.total||messages.length||0);
      const showPag=page>1||total>30||messages.length>=30;
      pagEl.hidden=!showPag;
      if(showPag){
        const prevB=pagEl.querySelector('[data-inbox-prev]'),nextB=pagEl.querySelector('[data-inbox-next]'),lblEl=pagEl.querySelector('[data-nc-page-label]');
        if(prevB)prevB.disabled=page<=1||offline;
        if(nextB)nextB.disabled=messages.length<30||offline;
        if(lblEl)lblEl.textContent=ui('security.page',{page});
      }
    }
    renderDetailPane(node,selected,offline,{animate:animateList});
  }

  function applyLocalReadPatch(node,source,id,{pendingSync=false}={}){
    if(!inboxState)return null;
    const k=`${source}:${id}`;
    const now=new Date().toISOString();
    let changedMsg=null;
    const nextMessages=(inboxState.messages||[]).map(m=>{
      if(msgKey(m)!==k)return m;
      const wasUnread=!m.read_at&&!m._pending_sync;
      changedMsg={...m,read_at:pendingSync?m.read_at:now,_pending_sync:pendingSync||m._pending_sync,_wasUnread:wasUnread};
      return changedMsg;
    });
    if(!changedMsg)return null;
    const nextUnreadByCat={...(inboxState.unread_by_category||{})};
    let nextUnread=Number(inboxState.unread_count||0);
    if(changedMsg._wasUnread&&!pendingSync){
      nextUnread=Math.max(0,nextUnread-1);
      const cat=changedMsg.category||'security';
      if(nextUnreadByCat[cat])nextUnreadByCat[cat]=Math.max(0,Number(nextUnreadByCat[cat])-1);
    }
    inboxState={...inboxState,unread_count:nextUnread,unread_by_category:nextUnreadByCat,messages:nextMessages};
    setBadge(nextUnread);
    syncInboxControls(node,inboxState,inboxOffline,inboxPendingReadKeys.size);
    const rowEl=node.querySelector(`.nc-item[data-nc-key="${CSS.escape(k)}"]`);
    if(rowEl){
      if(!pendingSync){
        rowEl.classList.remove('is-unread');
        rowEl.querySelector('.nc-unread-dot')?.remove();
        rowEl.querySelector('[data-read-id]')?.remove();
      }else{
        rowEl.classList.remove('is-unread');
        rowEl.querySelector('.nc-unread-dot')?.remove();
        rowEl.querySelector('[data-read-id]')?.remove();
        const topEl=rowEl.querySelector('.nc-item-top');
        if(topEl&&!topEl.querySelector('.nc-sync-pill')){
          const pill=document.createElement('span');
          pill.className='nc-sync-pill';pill.textContent=ui('security.wait');
          const timeEl=topEl.querySelector('time');
          if(timeEl)topEl.insertBefore(pill,timeEl);else topEl.append(pill);
        }
      }
    }
    // Keep cache consistent
    for(const [cKey,cVal] of inboxCache.entries()){
      if(!cVal)continue;
      const updatedMsgs=(cVal.messages||[]).map(m=>msgKey(m)===k?{...m,read_at:changedMsg.read_at,_pending_sync:changedMsg._pending_sync}:m);
      inboxCache.set(cKey,{...cVal,unread_count:nextUnread,unread_by_category:nextUnreadByCat,messages:updatedMsgs});
    }
    return changedMsg;
  }

  function persistReadReceipt(node,source,id){
    const snapshot=key(),opSeq=++readSeq;
    const task=readPersistChain.then(async()=>{
      if(snapshot!==key())return;
      try{
        if(navigator.onLine===false)throw Object.assign(new Error('offline'),{status:0});
        const res=await api('/api/notifications/read',{source,id,filter,category,page:String(page)});
        if(snapshot!==key())return;
        lastInboxSyncAt=Date.now();
        inboxState=inboxState?{...inboxState,unread_count:res.unread_count,unread_by_category:res.unread_by_category||inboxState.unread_by_category}:res;
        inboxCache.set(inboxCacheKey(),res);
        cacheInboxSnapshot(res);
        setBadge(res.unread_count);
        broadcastNotifSync(res.unread_count);
        if(opSeq===readSeq){
          syncInboxControls(node,inboxState,false,inboxPendingReadKeys.size);
          if(selectedKey===`${source}:${id}`){
            const currentSelected=(inboxState.messages||[]).find(m=>msgKey(m)===selectedKey);
            if(currentSelected)renderDetailPane(node,currentSelected,false,{animate:false});
          }
        }
      }catch(err){
        if(snapshot!==key())return;
        if(navigator.onLine===false||!err?.status||err.status>=500){
          if(await queueOfflineReadReceipt(source,id)){
            inboxPendingReadKeys.add(`${source}:${id}`);
            applyLocalReadPatch(node,source,id,{pendingSync:true});
            showToast(ui('security.localOnly'),{tone:'info'});
            if(selectedKey===`${source}:${id}`){
              const currentSelected=(inboxState?.messages||[]).find(m=>msgKey(m)===selectedKey);
              if(currentSelected)renderDetailPane(node,currentSelected,navigator.onLine===false||inboxOffline,{animate:false});
            }
            return;
          }
        }
        throw err;
      }
    });
    readPersistChain=task.catch(()=>{});
    return task;
  }

  async function selectMessageInPlace(node,source,id){
    const nextKey=`${source}:${id}`;
    const prevKey=selectedKey;
    selectedKey=nextKey;
    const isMobile=window.innerWidth<768;
    const wasDetailOpen=node.querySelector('.nc-root')?.classList.contains('is-detail-open');
    node.querySelectorAll('.nc-item.is-selected').forEach(el=>el.classList.remove('is-selected'));
    node.querySelector(`.nc-item[data-nc-key="${CSS.escape(nextKey)}"]`)?.classList.add('is-selected');
    syncMobileDetailState(node,true);
    let clicked=(inboxState?.messages||[]).find(m=>msgKey(m)===nextKey)||null;
    const wasUnread=Boolean(clicked&&!clicked.read_at&&!clicked._pending_sync);
    if(wasUnread){
      clicked=applyLocalReadPatch(node,source,id,{pendingSync:false})||clicked;
    }
    renderDetailPane(node,clicked,inboxOffline,{
      animate:prevKey!==nextKey,
      mobileSlide:isMobile&&!wasDetailOpen,
    });
    if(wasUnread){
      void persistReadReceipt(node,source,id).catch(()=>{});
    }
  }

  async function handleMarkReadAction(node,source,id,button){
    if(button)button.disabled=true;
    applyLocalReadPatch(node,source,id,{pendingSync:false});
    if(selectedKey===`${source}:${id}`){
      const currentSelected=(inboxState?.messages||[]).find(m=>msgKey(m)===selectedKey);
      if(currentSelected)renderDetailPane(node,currentSelected,inboxOffline,{animate:false});
    }
    try{
      await persistReadReceipt(node,source,id);
    }catch(error){
      status(node,error?.message||ui('security.readFailure'));
    }finally{
      if(button?.isConnected)button.disabled=false;
    }
  }

  function buildOptimisticFilteredView(){
    const baseAll=inboxCache.get('all||1');
    if(!baseAll||Number(baseAll.total||0)>30||filter==='archived'||page!==1)return null;
    const filtered=(baseAll.messages||[]).filter(m=>{
      if(filter==='unread'&&(m.read_at||m._pending_sync))return false;
      if(filter==='read'&&!m.read_at)return false;
      if(category&&(m.category||'security')!==category)return false;
      return true;
    });
    return {...baseAll,messages:filtered,total:filtered.length,page:1};
  }

  async function switchInboxView(node){
    const cKey=inboxCacheKey();
    const cached=inboxCache.get(cKey)||buildOptimisticFilteredView();
    syncInboxControls(node,cached||inboxState||{unread_count:0,unread_by_category:{}},inboxOffline,inboxPendingReadKeys.size);
    if(cached){
      await renderInboxState(node,cached,{offline:inboxOffline,animateList:true,preserveScroll:false});
    }
    try{
      await drawInbox({silent:Boolean(cached),animateList:!cached,preserveScroll:false});
    }catch(error){
      if(!cached)status(node,error.message);
    }
  }

  async function drawInbox({silent=false,animateList=false,preserveScroll=true,forceNetwork=false}={}) {
    const seq=++inboxSeq,snapshot=key(),node=modal('task27Inbox',ui('security.inbox'));
    ensureInboxShell(node);
    if(!silent)status(node,'');
    setInboxLoading(node,true);
    const params=new URLSearchParams({filter,page:String(page)});
    if(category)params.set('category',category);
    try{
      if(navigator.onLine===false)throw Object.assign(new Error('offline'),{status:0});
      const data=await apiGet(`/api/notifications?${params.toString()}`);
      if(snapshot!==key()||seq!==inboxSeq)return;
      lastInboxSyncAt=Date.now();
      inboxCache.set(inboxCacheKey(),data);
      if(filter==='all'&&!category&&page===1)cacheInboxSnapshot(data);
      await renderInboxState(node,data,{offline:false,animateList,preserveScroll});
    }catch(error){
      if(snapshot!==key()||seq!==inboxSeq)return;
      const cached=inboxCache.get(inboxCacheKey())||(filter==='all'&&!category&&page===1?readCachedInboxSnapshot():null)||readCachedInboxSnapshot();
      if(cached&&(navigator.onLine===false||!error?.status||error.status>=500)){
        await renderInboxState(node,cached,{offline:true,animateList,preserveScroll});
        return;
      }
      if(!silent){
        const listPane=node.querySelector('[data-nc-list-pane]');
        if(listPane)listPane.innerHTML=`<div class="nc-empty"><p>${esc(error?.message||ui('security.syncFailure'))}</p><button type="button" class="button-secondary" data-inbox-retry>${esc(ui('security.retry'))}</button></div>`;
      }
      throw error;
    }finally{
      if(seq===inboxSeq)setInboxLoading(node,false);
    }
  }

  async function openInbox({initialFilter='',initialCategory='',selectId='',selectSource=''}={}){
    if(initialFilter)filter=initialFilter;
    if(initialCategory!==undefined&&initialCategory!=='')category=initialCategory;
    if(selectId)selectedKey=`${selectSource||'inbox'}:${selectId}`;
    const node=modal('task27Inbox',ui('security.inbox'));
    ensureInboxShell(node);
    const memCached=inboxCache.get(inboxCacheKey());
    const diskCached=!memCached&&filter==='all'&&!category&&page===1?readCachedInboxSnapshot():null;
    const warm=memCached||diskCached;
    if(warm){
      await renderInboxState(node,warm,{offline:navigator.onLine===false,animateList:false,preserveScroll:true});
    }else{
      renderInboxSkeleton(node);
    }
    openModal('task27Inbox');
    try{await drawInbox({silent:Boolean(warm),animateList:!warm,preserveScroll:Boolean(warm)});}catch(error){if(!warm)status(node,error.message);}
    if(selectId&&selectedKey){
      const row=node.querySelector(`[data-nc-key="${CSS.escape(selectedKey)}"]`);
      if(row){
        row.scrollIntoView({block:'nearest',behavior:'smooth'});
        row.classList.add('is-search-focus');
        window.setTimeout(()=>row.classList.remove('is-search-focus'),2200);
      }
    }
  }
  function cachedNotifications(){
    if(!getSession()||!getAccount())return [];
    const seen=new Set();
    const out=[];
    const collect=(list)=>{
      if(!Array.isArray(list))return;
      for(const item of list){
        if(!item||!item.id)continue;
        const k=msgKey(item);
        if(seen.has(k))continue;
        seen.add(k);
        out.push(item);
      }
    };
    collect(inboxCache.get(inboxCacheKey())?.messages);
    for(const entry of inboxCache.values())collect(entry?.messages);
    collect(readCachedInboxSnapshot()?.messages);
    return out;
  }
  async function loadNotificationPreferences({force=false}={}) {
    const section=$('accountNotificationPrefsSection'),container=$('accountNotificationPrefsBody');
    if(!section||!container)return null;
    if(!getSession()||!getAccount()){section.classList.add('hidden');return null;}
    const snapshot=key();
    const supported=await isSupported().catch(()=>false);
    if(snapshot!==key())return null;
    section.classList.toggle('hidden',!supported);
    if(!supported)return null;
    if(!force&&prefsState&&snapshot===owner){renderNotificationPreferences(container,prefsState);return prefsState;}
    if(prefsPromise&&!force)return prefsPromise;
    container.innerHTML=`<p class="meta-line">${esc(ui('security.loadingPrefs'))}</p>`;
    prefsPromise=(async()=>{
      const [prefs,sec]=await Promise.all([apiGet('/api/notifications/preferences'),apiGet('/api/security/overview').catch(()=>null)]);
      if(snapshot!==key())return null;
      prefsState={...prefs,verified_email:sec?.email||''};
      renderNotificationPreferences(container,prefsState);
      return prefsState;
    })().catch(error=>{
      if(snapshot===key())container.innerHTML=`<p class="error">${esc(error?.message||ui('security.prefsFailure'))}</p>`;
      return null;
    }).finally(()=>{prefsPromise=null;});
    return prefsPromise;
  }
  function renderNotificationPreferences(container,prefs){
    const emailLabel=prefs.verified_email?ui('security.boundTo',{email:prefs.verified_email}):ui('security.unbound');
    const items=[
      ['membership_expiry',ui('security.renew'),ui('security.renewHint')],
      ['sync_alerts',ui('security.issues'),ui('security.issuesHint')],
      ['backup_notices',ui('security.results'),ui('security.resultsHint')],
      ['system_announcements',ui('security.announcements'),ui('security.announcementHint')],
      ['email_optional_enabled',ui('security.optionalEmail'),ui('security.emailState',{email:emailLabel})],
    ];
    container.innerHTML=`
      <p class="task27-status is-info" id="accountNotifPrefStatus" hidden role="status" aria-live="polite"></p>
      <div class="nc-pref-list">
        <div class="nc-pref-row is-locked">
          <div class="account-setting-main">
            <strong>${esc(ui('security.essential'))}</strong>
            <small>${esc(ui('security.mandatory'))}</small>
          </div>
          <span class="status-badge">${esc(ui('security.fixed'))}</span>
        </div>
        ${items.map(([k,title,desc])=>`
          <label class="nc-pref-row">
            <span class="account-setting-main">
              <strong>${esc(title)}</strong>
              <small>${esc(desc)}</small>
            </span>
            <input type="checkbox" class="nc-pref-toggle" data-notif-pref="${esc(k)}" ${prefs[k]?'checked':''}>
          </label>`).join('')}
      </div>
      <p class="meta-line">${esc(ui('security.channels'))}</p>`;
    const prefStatus=$('accountNotifPrefStatus');
    container.querySelectorAll('[data-notif-pref]').forEach(input=>input.addEventListener('change',async()=>{
      const field=input.dataset.notifPref,nextVal=input.checked,snapshot=key();
      input.disabled=true;
      if(prefStatus){prefStatus.hidden=false;prefStatus.className='task27-status is-info';prefStatus.textContent=ui('security.saving');}
      try{
        const updated=await api('/api/notifications/preferences',{[field]:nextVal});
        if(snapshot!==key())return;
        prefsState={...prefsState,...updated};
        if(prefStatus){prefStatus.hidden=false;prefStatus.textContent=ui('security.savedPrefs');}
      }catch(err){
        input.checked=!nextVal;
        if(prefStatus){prefStatus.hidden=false;prefStatus.className='error task27-status is-error';prefStatus.textContent=err?.message||ui('security.saveError');}
      }finally{
        if(input.isConnected)input.disabled=false;
      }
    }));
  }
  function onOutboxSynced(item,result){
    if(item?.kind!=='notification_read')return;
    inboxCache.clear();
    const unread=typeof result?.unread_count==='number'?result.unread_count:null;
    if(unread!==null)setBadge(unread);
    broadcastNotifSync(unread);
    const inboxEl=$('task27Inbox');
    if(inboxEl&&!inboxEl.classList.contains('hidden'))void drawInbox({silent:true}).catch(()=>{});
    void refreshBadge(true);
  }
  function renderBackupDiffItems(preview) {
    const groups=[
      ['added',dataText('dataUI.added'),'is-add'],
      ['skipped_identical',dataText('dataUI.skipped'),'is-skip'],
      ['conflicts',dataText('dataUI.conflict'),'is-conflict'],
      ['rejected',dataText('dataUI.rejected'),'is-reject'],
    ];
    const html=[];
    for(const [k,label,cls] of groups) {
      const list=Array.isArray(preview?.[k])?preview[k]:[];
      for(const item of list.slice(0,25)) {
        const desc=item.detail||`${item.summary||item.section} ${item.currency||''} ${item.amount_minor??''}`;
        html.push(`<li class="sc-backup-diff-item ${cls}"><span class="sc-backup-badge ${cls}">${esc(label)}</span><strong>${esc(item.section)}</strong> <code>${esc(item.id)}</code> — <span>${esc(desc)}</span></li>`);
      }
      if(list.length>25)html.push(`<li class="sc-backup-diff-item">${esc(dataText('dataUI.omitted', {a:list.length-25}))}</li>`);
    }
    return html.length?`<ul class="sc-backup-diff-list" tabindex="0" aria-label="${esc(dataText('dataUI.diff'))}">${html.join('')}</ul>`:`<p class="task27-note">${esc(dataText('dataUI.identical'))}</p>`;
  }
  async function openBackupCenter() {
    const snapshot=key();
    const node=modal('task29BackupModal',dataText('dataUI.backup'));
    backupPrecheckState=null;
    body(node).innerHTML=`<p class="task27-note">${esc(dataText('dataUI.loading'))}</p>`;
    status(node,'');
    openModal('task29BackupModal');
    let overview;
    try {
      overview=await apiGet('/api/backup/v1/scopes');
      if(snapshot!==key())return;
    } catch(error) {
      status(node,error?.message||dataText('dataUI.unavailable'));
      return;
    }
    const counts=overview.scope_counts||{};
    const notice=overview.privacy_declaration?.notice||'';
    body(node).innerHTML=`
      <div class="sc-backup-privacy-banner" role="note" aria-label="${esc(dataText('dataUI.notice'))}">
        <strong>${esc(dataText('dataUI.boundary'))}</strong>
        <p>${esc(notice)}</p>
        <ul>
          <li><span class="sc-backup-badge is-add">${esc(dataText('dataUI.include'))}</span> ${esc(dataText('dataUI.includedData', {finance:Number(counts.finance_core?.total||0),review:Number(counts.finance_review?.total||0),events:Number(counts.notifications_cloud?.total||0)}))}</li>
          <li><span class="sc-backup-badge is-reject">${esc(dataText('dataUI.exclude'))}</span> ${esc(dataText('dataUI.local'))}</li>
        </ul>
      </div>
      <div class="sc-backup-grid">
        <section class="sc-backup-card" aria-labelledby="backupExportHeading">
          <h3 id="backupExportHeading">${esc(dataText('dataUI.export'))}</h3>
          <p class="task27-note">${esc(dataText('dataUI.jsonHint'))}</p>
          <fieldset class="sc-backup-scopes">
            <legend>${esc(dataText('dataUI.scope'))}</legend>
            <label class="admin-checkbox"><input type="checkbox" id="backupScopeFinanceCore" checked> ${esc(dataText('dataUI.finance', {a:Number(counts.finance_core?.total||0)}))}</label>
            <label class="admin-checkbox"><input type="checkbox" id="backupScopeFinanceReview" checked> ${esc(dataText('dataUI.candidate', {a:Number(counts.finance_review?.total||0)}))}</label>
            <label class="admin-checkbox"><input type="checkbox" id="backupScopeNotificationsCloud" checked> ${esc(dataText('dataUI.notification', {a:Number(counts.notifications_cloud?.total||0)}))}</label>
          </fieldset>
          <label class="field-label"><span>${esc(dataText('dataUI.format'))}</span>
            <select id="backupExportFormat">
              <option value="encrypted">${esc(dataText('dataUI.encrypted'))}</option>
              <option value="json">${esc(dataText('dataUI.json'))}</option>
              <option value="csv">${esc(dataText('dataUI.csv'))}</option>
            </select>
          </label>
          <div id="backupExportPassphraseBox" class="stack-form">
            <label class="field-label"><span>${esc(dataText('dataUI.passphrase'))}</span>
              <input id="backupExportPassphrase" type="password" minlength="10" maxlength="256" autocomplete="new-password" placeholder="${esc(dataText('dataUI.forEncryption'))}">
            </label>
            <label class="field-label"><span>${esc(dataText('dataUI.repeat'))}</span>
              <input id="backupExportPassphraseConfirm" type="password" minlength="10" maxlength="256" autocomplete="new-password" placeholder="${esc(dataText('dataUI.keep'))}">
            </label>
            <p class="task27-note">${esc(dataText('dataUI.security'))}</p>
          </div>
          <div class="action-row">
            <button type="button" class="primary" id="backupExportSubmitBtn">${esc(dataText('dataUI.create'))}</button>
          </div>
          <p class="task27-note" id="backupExportStatus" role="status" aria-live="polite"></p>
        </section>

        <section class="sc-backup-card" aria-labelledby="backupRestoreHeading">
          <h3 id="backupRestoreHeading">${esc(dataText('dataUI.restore'))}</h3>
          <p class="task27-note">${esc(dataText('dataUI.restoreHint'))}</p>
          <label class="field-label"><span>${esc(dataText('dataUI.select'))}</span>
            <input id="backupRestoreFileInput" type="file" accept=".json,.aeris-backup.json,application/json">
          </label>
          <label class="field-label"><span>${esc(dataText('dataUI.decrypt'))}</span>
            <input id="backupRestorePassphrase" type="password" maxlength="256" autocomplete="off" placeholder="${esc(dataText('dataUI.enter'))}">
          </label>
          <label class="field-label"><span>${esc(dataText('dataUI.policy'))}</span>
            <select id="backupConflictPolicy">
              <option value="skip_identical_reject_conflict">${esc(dataText('dataUI.stop'))}</option>
              <option value="skip_all_existing">${esc(dataText('dataUI.skip'))}</option>
            </select>
          </label>
          <div class="action-row">
            <button type="button" id="backupPrecheckBtn">${esc(dataText('dataUI.precheck'))}</button>
          </div>
          <div id="backupPrecheckResult" hidden>
            <div class="sc-backup-summary-grid" id="backupPrecheckSummary"></div>
            <div id="backupPrecheckWarnings"></div>
            <div id="backupPrecheckDiffList"></div>
            <label class="admin-checkbox"><input type="checkbox" id="backupConfirmCheckbox"> ${esc(dataText('dataUI.accept'))}</label>
            <div class="action-row">
              <button type="button" class="primary" id="backupCommitRestoreBtn" disabled>${esc(dataText('dataUI.confirm'))}</button>
              <button type="button" id="backupCancelJobBtn">${esc(dataText('dataUI.cancel'))}</button>
            </div>
          </div>
          <div id="backupRestoreReport" hidden></div>
        </section>
      </div>
    `;

    const exportPassBox=$('backupExportPassphraseBox');
    const formatSel=$('backupExportFormat');
    const togglePassBox=()=>{if(exportPassBox)exportPassBox.hidden=formatSel.value!=='encrypted';};
    formatSel.addEventListener('change',togglePassBox);
    togglePassBox();
    wirePasswordVisibility($('backupExportPassphrase'));
    wirePasswordVisibility($('backupExportPassphraseConfirm'));
    wirePasswordVisibility($('backupRestorePassphrase'));

    const selectedScopes=()=>{
      const out=[];
      if($('backupScopeFinanceCore')?.checked)out.push('finance_core');
      if($('backupScopeFinanceReview')?.checked)out.push('finance_review');
      if($('backupScopeNotificationsCloud')?.checked)out.push('notifications_cloud');
      return out;
    };

    $('backupExportSubmitBtn').addEventListener('click',async()=>{
      const btn=$('backupExportSubmitBtn');
      const expStatus=$('backupExportStatus');
      const fmt=formatSel.value;
      const scopes=selectedScopes();
      if(!scopes.length){status(node,dataText('dataUI.choose'));return;}
      let passphrase='',confirmPass='';
      if(fmt==='encrypted'){
        passphrase=$('backupExportPassphrase').value;
        confirmPass=$('backupExportPassphraseConfirm').value;
        if(passphrase.length<10){status(node,dataText('dataUI.short'));return;}
        if(passphrase!==confirmPass){status(node,dataText('dataUI.mismatch'));return;}
      }
      btn.disabled=true;status(node,'');
      if(expStatus)expStatus.textContent=dataText('dataUI.snapshot');
      try {
        if(fmt==='encrypted'){
          const res=await api('/api/backup/v1/export',{format:'json',scopes});
          if(snapshot!==key())return;
          if(expStatus)expStatus.textContent=dataText('dataUI.pack');
          const container=await clientEncryptEnvelope(res.envelope,passphrase);
          if(snapshot!==key())return;
          const filename=`aeris-encrypted-backup-${String(res.export_id||'').slice(0,12)}.aeris-backup.json`;
          triggerBrowserDownload(filename,JSON.stringify(container,null,2),'application/json; charset=utf-8');
          if(expStatus)expStatus.textContent=dataText('dataUI.encryptedFile',{a:filename,b:Number(res.manifest?.total_records||0)});
          status(node,dataText('dataUI.download'),'info');
          $('backupExportPassphrase').value='';$('backupExportPassphraseConfirm').value='';
        } else if(fmt==='csv'){
          const res=await api('/api/backup/v1/export',{format:'csv',scopes});
          if(snapshot!==key())return;
          triggerBrowserDownload(res.filename,res.csv,'text/csv; charset=utf-8');
          if(expStatus)expStatus.textContent=dataText('dataUI.csvFile',{a:res.filename});
          status(node,dataText('dataUI.csvHint'),'info');
        } else {
          const res=await api('/api/backup/v1/export',{format:'json',scopes});
          if(snapshot!==key())return;
          triggerBrowserDownload(res.filename,JSON.stringify(res.envelope,null,2),'application/json; charset=utf-8');
          if(expStatus)expStatus.textContent=dataText('dataUI.jsonFile',{a:res.filename,b:Number(res.manifest?.total_records||0)});
          status(node,dataText('dataUI.jsonDone'),'info');
        }
      } catch(error) {
        if(expStatus)expStatus.textContent='';
        status(node,error?.message||dataText('dataUI.exportFailed'));
      } finally {
        if(btn.isConnected)btn.disabled=false;
      }
    });

    const commitBtn=$('backupCommitRestoreBtn');
    const confirmCb=$('backupConfirmCheckbox');
    const updateCommitEnabled=()=>{
      if(!commitBtn)return;
      commitBtn.disabled=!(backupPrecheckState?.can_restore && backupPrecheckState?.job_id && confirmCb?.checked);
    };
    confirmCb?.addEventListener('change',updateCommitEnabled);

    $('backupPrecheckBtn').addEventListener('click',async()=>{
      const btn=$('backupPrecheckBtn');
      const file=$('backupRestoreFileInput')?.files?.[0];
      const pass=$('backupRestorePassphrase')?.value||'';
      const policy=$('backupConflictPolicy')?.value||'skip_identical_reject_conflict';
      if(!file){status(node,dataText('dataUI.pick'));return;}
      if(file.size>BACKUP_MAX_BYTES){status(node,dataText('dataUI.large'));return;}
      btn.disabled=true;status(node,'');
      $('backupRestoreReport').hidden=true;
      try {
        const rawText=await file.text();
        if(snapshot!==key())return;
        const cleanText=rawText.replace(/^\uFEFF/,'').trim();
        if(cleanText.startsWith('record_section,')){
          throw new Error(dataText('dataUI.wrongFormat'));
        }
        let parsed;
        try{parsed=JSON.parse(cleanText);}catch(_){throw new Error(dataText('dataUI.invalid'));}
        let pkgForPrecheck=parsed;
        if(parsed?.format===BACKUP_FORMAT){
          pkgForPrecheck=await clientDecryptContainer(parsed,pass);
          if(snapshot!==key())return;
        }
        const precheck=await api('/api/backup/v1/precheck',{package:pkgForPrecheck,conflict_policy:policy,create_job:true});
        if(snapshot!==key())return;
        backupPrecheckState=precheck;
        const sum=precheck.summary||{};
        $('backupPrecheckSummary').innerHTML=`
          <article><span>${esc(dataText('dataUI.add'))}</span><strong>${Number(sum.added||0)}</strong></article>
          <article><span>${esc(dataText('dataUI.same'))}</span><strong>${Number(sum.skipped_identical||0)}</strong></article>
          <article><span>${esc(dataText('dataUI.blocked'))}</span><strong>${Number(sum.conflicts||0)}</strong></article>
          <article><span>${esc(dataText('dataUI.bad'))}</span><strong>${Number(sum.rejected||0)}</strong></article>
        `;
        const warnList=[...(precheck.warnings||[]).map(w=>w.detail),...(precheck.limitations||[])];
        $('backupPrecheckWarnings').innerHTML=warnList.length?`<div class="sc-backup-limitations"><strong>${esc(dataText('dataUI.previewHint'))}</strong><ul>${warnList.map(w=>`<li>${esc(w)}</li>`).join('')}</ul></div>`:'';
        $('backupPrecheckDiffList').innerHTML=renderBackupDiffItems(precheck.diff_preview);
        confirmCb.checked=false;
        $('backupPrecheckResult').hidden=false;
        updateCommitEnabled();
        status(node,precheck.can_restore?dataText('dataUI.verified'):dataText('dataUI.notVerified'),precheck.can_restore?'info':'error');
      } catch(error) {
        backupPrecheckState=null;
        $('backupPrecheckResult').hidden=true;
        status(node,error?.message||dataText('dataUI.checkFailed'));
      } finally {
        if(btn.isConnected)btn.disabled=false;
      }
    });

    commitBtn.addEventListener('click',async()=>{
      if(!backupPrecheckState?.job_id||!backupPrecheckState?.can_restore)return;
      const jobId=backupPrecheckState.job_id;
      commitBtn.disabled=true;status(node,'');
      try {
        const grant=await stepup(`backup_restore:${jobId}`);
        if(snapshot!==key())return;
        const result=await api(`/api/backup/v1/restore/jobs/${encodeURIComponent(jobId)}/commit`,{grant});
        if(snapshot!==key())return;
        const rs=result.result_summary||{};
        $('backupRestoreReport').hidden=false;
        $('backupRestoreReport').innerHTML=`
          <div class="sc-backup-privacy-banner" role="status">
            <strong>${result.idempotent_replay?dataText('dataUI.replay'):dataText('dataUI.done')}</strong>
            <p>${esc(dataText('dataUI.job'))}<code>${esc(result.job_id)}</code> ${esc(dataText('dataUI.revision'))}<code>v${Number(rs.finance_server_version||0)}</code></p>
            <p>${esc(dataText('dataUI.written'))}<strong>${Number(rs.inserted_total||0)}</strong> ${esc(dataText('dataUI.unchanged'))}<strong>${Number(rs.skipped_identical||0)}</strong> ${esc(dataText('dataUI.conflicts'))}<strong>${Number(rs.conflicts_skipped||0)}</strong> ${esc(dataText('dataUI.refused'))}<strong>${Number(rs.rejected||0)}</strong> ${esc(dataText('dataUI.entries'))}</p>
          </div>
        `;
        $('backupRestorePassphrase').value='';
        confirmCb.checked=false;
        updateCommitEnabled();
        window.dispatchEvent(new CustomEvent('aeris:finance-data-restored',{detail:result}));
        status(node,result.idempotent_replay?dataText('dataUI.replayed'):dataText('dataUI.success'),'info');
      } catch(error) {
        status(node,error?.code === 'security_prompt_cancelled'?dataText('dataUI.noWrite'):(error?.message||dataText('dataUI.failed')));
        updateCommitEnabled();
      }
    });

    $('backupCancelJobBtn').addEventListener('click',async()=>{
      if(!backupPrecheckState?.job_id)return;
      const btn=$('backupCancelJobBtn');btn.disabled=true;
      try {
        await api(`/api/backup/v1/restore/jobs/${encodeURIComponent(backupPrecheckState.job_id)}/cancel`,{});
        if(snapshot!==key())return;
        backupPrecheckState=null;
        $('backupPrecheckResult').hidden=true;
        status(node,dataText('dataUI.cancelled'),'info');
      } catch(error) {
        status(node,error?.message||dataText('dataUI.cancelFailed'));
      } finally {
        if(btn.isConnected)btn.disabled=false;
      }
    });
  }
  let lastBadge=0;
  function setBadge(count){
    lastBadge=count;
    const bell=$('notificationBellBtn'),badge=$('notificationUnreadCount'),menuBadge=$('menuNotificationBadge');
    const n=Math.max(0,Number(count)||0),text=n>99?'99+':String(n);
    const prev=badge?.textContent||'';
    if(bell&&badge){
      badge.textContent=text;badge.classList.toggle('hidden',!n);bell.classList.toggle('has-unread',n>0);
      bell.setAttribute('aria-label',n?ui('security.notificationBadge',{count:n}):t('nav.noAlerts'));
      if(n>0&&prev!==text)animateElement(badge,[{transform:'scale(0.84)'},{transform:'scale(1.12)'},{transform:'scale(1)'}],180);
    }
    if(menuBadge){menuBadge.textContent=text;menuBadge.classList.toggle('hidden',!n);}
  }
  async function refreshBadge(force=false) {
    if(!getSession()||!getAccount()||document.hidden)return;
    const capabilityOwner=key();
    let supported;try{supported=await isSupported();}catch(_){return;}
    if(!supported||capabilityOwner!==key()||!getSession()||!getAccount())return;
    if(badgePromise)return badgePromise;
    const recent=Date.now()-Math.max(badgeAt,lastInboxSyncAt);
    if((!force&&recent<30000)||(force&&recent<1500))return;
    const snapshot=key();badgeAt=Date.now();
    badgePromise=apiGet('/api/notifications?filter=unread&summary=1').then(data=>{if(snapshot===key())setBadge(data.unread_count);}).catch(()=>{}).finally(()=>{badgePromise=null;});return badgePromise;
  }
  let inlineSecurityPromise=null,inlineSecurityData=null,inlineProfileData=null;
  function setOverviewEmailLabel(text){
    const el=$('accountOverviewEmailStatus');
    if(el)el.textContent=text;
  }
  function inlineStatus(text,tone='error'){
    const box=$('accountSecurityInlineStatus');
    if(!box)return;
    box.textContent=text||'';
    box.dataset.tone=tone;
    box.className=tone==='info'?'task27-status is-info':'error task27-status is-error';
    box.hidden=!text;
  }
  globalThis.document?.addEventListener?.('aeris-language-change',()=>{
    setBadge(lastBadge);
    if (!owner || owner!==key()) return;
    const preferences=$('accountNotificationPrefsBody');
    if (preferences && prefsState && !preferences.querySelector('[data-notif-pref]:disabled')) renderNotificationPreferences(preferences,prefsState);
    const inbox=$('task27Inbox');
    if (inboxState && inbox && !inbox.classList.contains('hidden')) void renderInboxState(inbox,inboxState,{offline:inboxOffline});
    if (inlineSecurityData) {
      setOverviewEmailLabel(inlineSecurityData.email?t('global.verified',{email:inlineSecurityData.email}):t('global.notBound'));
      renderInlineSecurity(inlineSecurityData, inlineProfileData);
    }
  });
  function renderInlineSecurity(data,profile){
    const container=$('accountSecurityInlineBody');
    if(!container||!data)return;
    const valid=(data.sessions||[]).filter(session=>session.valid);
    const currentSessions=valid.filter(s=>s.current);
    const otherSessions=valid.filter(s=>!s.current);
    const sortedSessions=[...currentSessions,...otherSessions];
    const events=Array.isArray(data.events)?data.events:[];
    container.innerHTML=`
      <p class="error task27-status" id="accountSecurityInlineStatus" data-tone="error" role="status" aria-live="polite" hidden></p>
      <div class="account-security-rows">
        <div class="account-setting-item">
          <div class="account-setting-main">
            <strong>${esc(ui('security.username'))}</strong>
            <small id="accountInlineUsernameText">${esc(profile?.username || getAccount()?.username || '-')}</small>
          </div>
          ${profile?.username_editable?`<button class="button-secondary" type="button" data-inline-security-profile>${esc(ui('security.rename'))}</button>`:`<span class="meta-line">${esc(ui('security.locked'))}</span>`}
        </div>
        <div class="account-setting-item">
          <div class="account-setting-main">
            <strong>${esc(ui('security.passwordState'))}</strong>
            <small>${data.password_changed_at?esc(ui('security.last',{time:date(data.password_changed_at)})):ui('security.strength')}</small>
          </div>
          <button class="button-ghost" type="button" data-inline-focus-password>${esc(ui('security.below'))}</button>
        </div>
        <div class="account-setting-item">
          <div class="account-setting-main">
            <strong>${esc(ui('security.verifyEmail'))}</strong>
            <small>${data.email?`${esc(data.email)}${esc(ui('security.verified'))}`:ui('security.noEmail')}${data.email_test_allowlist_active?ui('security.restricted'):''}</small>
          </div>
          <button class="button-secondary" type="button" data-inline-security-email>${data.email?ui('security.changeEmail'):ui('security.bind')}</button>
        </div>
        <div class="account-setting-item">
          <div class="account-setting-main">
            <strong>${esc(ui('security.twoFactor'))}</strong>
            <small>${esc(ui('security.method'))}${esc(labels[data.mfa_method] || ui('security.off'))}${data.enrollment_enabled&&!data.email?ui('security.emailFirst'):''}</small>
          </div>
          <div class="action-row compact">
            ${data.enrollment_enabled?`<button class="button-secondary" type="button" data-inline-security-mfa="totp">${esc(ui('security.setupApp'))}</button><button class="button-secondary" type="button" data-inline-security-mfa="email">${esc(ui('security.emailVerify'))}</button>`:`<span class="meta-line">${esc(ui('security.notYet'))}</span>`}
            ${data.mfa_method!=='none'?`<button class="button-ghost danger-text" type="button" data-inline-security-disable>${esc(ui('security.disable'))}</button>`:''}
          </div>
        </div>
        <div class="account-setting-item">
          <div class="account-setting-main">
            <strong>${esc(ui('security.codes'))}</strong>
            <small>${data.mfa_method==='totp'?esc(ui('security.unused',{count:Number(data.recovery_codes_remaining)})):ui('security.automatic')}</small>
          </div>
          ${data.mfa_method==='totp'?`<button class="button-secondary" type="button" data-inline-security-recovery>${esc(ui('security.newCodes'))}</button>`:`<span class="meta-line">${esc(ui('security.required'))}</span>`}
        </div>
      </div>
      <div class="account-security-subsection">
        <div class="account-group-head">
          <div>
            <h3>${esc(ui('security.active'))}</h3>
            <p class="meta-line">${esc(ui('security.activeHint'))}</p>
          </div>
          <div class="action-row compact">
            <button class="button-secondary" type="button" data-inline-revoke-mode="others" ${otherSessions.length?'':'disabled'}>${esc(ui('security.others'))}</button>
            <button class="button-ghost danger-text" type="button" data-inline-revoke-mode="all" ${valid.length?'':'disabled'}>${esc(ui('security.all'))}</button>
          </div>
        </div>
        <div class="account-session-list">
          ${sortedSessions.map(session=>`<article class="account-session-row${session.current?' is-current':''}">
            <div class="account-session-meta">
              <div class="account-session-title">
                <strong>${esc(session.client || ui('security.browser'))}</strong>
                ${session.current?`<span class="status-badge">${esc(ui('security.current'))}</span>`:''}
                <span class="meta-line">${session.kind==='android'?ui('security.android'):ui('security.web')}</span>
              </div>
              <small>${esc(ui('security.signedIn'))}${esc(date(session.created_at))} · ${esc(ui('security.seen'))}${esc(date(session.last_seen_at))}</small>
            </div>
            <button class="button-ghost" type="button" data-inline-revoke-id="${esc(session.id)}" data-kind="${esc(session.kind)}">${esc(ui('security.logout'))}</button>
          </article>`).join('') || `<p class="meta-line">${esc(ui('security.noActive'))}</p>`}
        </div>
      </div>
      <div class="account-security-subsection">
        <div class="account-group-head">
          <div>
            <h3>${esc(ui('security.activity'))}</h3>
            <p class="meta-line">${esc(ui('security.history'))}</p>
          </div>
          <button class="button-ghost" type="button" data-inline-forgot-password>${esc(ui('security.recovery'))}</button>
        </div>
        <ul class="account-security-events">
          ${events.slice(0,12).map(event=>`<li><span>${esc(eventLabels[event.event_type] || ui('security.event'))}</span><time>${esc(date(event.created_at))}</time></li>`).join('') || `<li class="meta-line">${esc(ui('security.empty'))}</li>`}
        </ul>
      </div>
    `;
    const proxyHost={querySelector:sel=>sel==='[data-task27-status]'?$('accountSecurityInlineStatus'):container.querySelector(sel)};
    const bindInline=(selector,fn)=>{
      container.querySelectorAll(selector).forEach(btn=>btn.addEventListener('click',async()=>{
        if(btn.disabled)return;
        btn.disabled=true;inlineStatus('');
        try{await fn(btn);}
        catch(err){const cancelled=err?.code === 'security_prompt_cancelled';inlineStatus(cancelled?ui('security.cancel'):(err?.message||ui('security.failure')),cancelled?'info':'error');}
        finally{if(btn.isConnected)btn.disabled=false;}
      }));
    };
    bindInline('[data-inline-focus-password]',()=>{
      const form=$('changeSecretForm');
      form?.scrollIntoView?.({behavior:'smooth',block:'nearest'});
      $('currentSecretInput')?.focus();
    });
    bindInline('[data-inline-forgot-password]',()=>forgotPassword());
    bindInline('[data-inline-security-profile]',async()=>{
      const snapshot=key();
      const latest=await apiGet('/api/account/profile');
      const values=await prompt(ui('security.rename'),[{name:'username',label:ui('security.newName'),autocomplete:'username'}]);
      const grant=await stepup('profile_change');
      const saved=await api('/api/account/profile',{username:values.username,expected_revision:latest.revision,grant});
      if(snapshot===key()){
        inlineProfileData=saved;
        const nameEl=$('accountInlineUsernameText');if(nameEl)nameEl.textContent=saved.username;
        const headerName=$('accountProfileUsername');if(headerName)headerName.textContent=saved.username;
        inlineStatus(ui('security.changedName'),'info');
      }
    });
    bindInline('[data-inline-security-email]',()=>handleEmailChangeFlow(data,proxyHost));
    bindInline('[data-inline-security-mfa]',btn=>handleMfaSetupFlow(data,btn.dataset.inlineSecurityMfa,proxyHost));
    bindInline('[data-inline-security-disable]',async()=>{
      await prompt(ui('security.confirmDisable'),[{name:'confirm',label:ui('security.agree'),type:'checkbox'}],{button:ui('security.continue')});
      await invalidate(await api('/api/security/mfa/disable',{grant:await stepup('mfa_change')}),ui('security.disabledLogin'));
    });
    bindInline('[data-inline-security-recovery]',async()=>{
      const result=await api('/api/security/recovery/regenerate',{grant:await stepup('recovery_regenerate')});
      await showCodes(result.recovery_codes);
      await loadInlineSecurity({force:true});
    });
    const revokeInline=async payload=>{
      await prompt(ui('security.confirmLogout'),[{name:'confirm',label:ui('security.logoutSelected'),type:'checkbox'}]);
      const result=await api('/api/security/sessions/revoke',{...payload,grant:await stepup('sessions_revoke')});
      if(result.session_invalidated)await invalidate(result,ui('security.signIn'));
      else await loadInlineSecurity({force:true});
    };
    bindInline('[data-inline-revoke-id]',btn=>revokeInline({mode:'single',id:btn.dataset.inlineRevokeId,kind:btn.dataset.kind}));
    bindInline('[data-inline-revoke-mode]',btn=>revokeInline({mode:btn.dataset.inlineRevokeMode}));
  }
  async function loadInlineSecurity({force=false}={}) {
    const container=$('accountSecurityInlineBody');
    if(!getSession()||!getAccount()){
      setOverviewEmailLabel(ui('security.signedOut'));
      if(container)container.innerHTML='';
      return null;
    }
    const snapshot=key();
    if(!force && inlineSecurityData && snapshot===owner){
      setOverviewEmailLabel(inlineSecurityData.email?t('global.verified',{email:inlineSecurityData.email}):t('global.notBound'));
      renderInlineSecurity(inlineSecurityData,inlineProfileData);
      return inlineSecurityData;
    }
    if(inlineSecurityPromise && !force)return inlineSecurityPromise;
    setOverviewEmailLabel(ui('security.read'));
    if(container && !inlineSecurityData)container.innerHTML=`<p class="meta-line">${esc(ui('security.reading'))}</p>`;
    inlineSecurityPromise=(async()=>{
      const supported=await isSupported();
      if(snapshot!==key())return null;
      if(!supported){
        setOverviewEmailLabel(ui('security.basic'));
        if(container)container.innerHTML=`<p class="meta-line">${esc(ui('security.basicHint'))}</p>`;
        return null;
      }
      const [overviewRes,profileRes]=await Promise.allSettled([apiGet('/api/security/overview'),apiGet('/api/account/profile')]);
      if(snapshot!==key())return null;
      if(overviewRes.status==='rejected')throw overviewRes.reason;
      inlineSecurityData=overviewRes.value;
      inlineProfileData=profileRes.status==='fulfilled'?profileRes.value:null;
      setOverviewEmailLabel(inlineSecurityData.email?t('global.verified',{email:inlineSecurityData.email}):t('global.notBound'));
      renderInlineSecurity(inlineSecurityData,inlineProfileData);
      return inlineSecurityData;
    })().catch(error=>{
      if(snapshot===key()){
        setOverviewEmailLabel(ui('security.readError'));
        if(container)container.innerHTML=`<p class="error">${esc(error?.message||ui('security.failedOverview'))}</p><button class="button-secondary" type="button" id="retryInlineSecurityBtn">${esc(ui('security.reload'))}</button>`;
        $('retryInlineSecurityBtn')?.addEventListener('click',()=>{void loadInlineSecurity({force:true});});
      }
      return null;
    }).finally(()=>{inlineSecurityPromise=null;});
    return inlineSecurityPromise;
  }
  function updateAccount(){const current=key();if(current!==owner){owner=current;badgeAt=0;lastInboxSyncAt=0;selectedKey='';inboxState=null;inboxOffline=false;inboxCache.clear();inboxPendingReadKeys=new Set();prefsState=null;prefsPromise=null;mailState=null;backupPrecheckState=null;privacyState=null;privacyPreviewState=null;privacyRequestsState=null;inlineSecurityData=null;inlineProfileData=null;inlineSecurityPromise=null;setBadge(0);setOverviewEmailLabel(getSession()&&getAccount()?ui('security.read'):ui('security.signedOut'));for(const id of ['task27Security','task27Inbox','task27Mail','task27Prompt','task27Secrets','task29BackupModal','task30PrivacyModal'])if($(id))closeModal(id,true);}
    void isSupported().then(supported=>{if(current!==key())return;const authenticated=Boolean(getSession()&&getAccount());$('notificationBellBtn')?.classList.toggle('hidden',!authenticated||!supported);$('securityCenterMenuBtn')?.classList.toggle('hidden',!authenticated||!supported);$('openSecurityCenterBtn')?.classList.toggle('hidden',!supported);$('accountBackupOpen')?.classList.toggle('hidden',!authenticated);$('accountPrivacyOpen')?.classList.toggle('hidden',!authenticated);$('finOpenBackupBtn')?.classList.toggle('hidden',!authenticated);$('task27MailOpenBtn')?.classList.toggle('hidden',!getAccount()?.is_admin||!supported||policyConfig?.mail_center_integrated===true);$('forgotPasswordBtn')?.classList.toggle('hidden',!supported);$('adminNewSecretInput')?.closest('.admin-secret-field')?.classList.toggle('hidden',supported);$('adminNewSecretInput')?.closest('.admin-secret-field')?.setAttribute('aria-hidden',String(supported));$('generateAdminSecretBtn')?.classList.toggle('hidden',supported);if($('generateAdminSecretBtn'))$('generateAdminSecretBtn').disabled=supported;if(authenticated&&supported)void refreshBadge();if(authenticated&&!$('accountModal')?.classList.contains('hidden'))void loadInlineSecurity();}).catch(()=>{});}
  let policyRequest = null;
  async function policies() {
    if (policyConfig) return policyConfig;
    if (!policyRequest) {
      policyRequest = fetch('/api/policies', { cache: 'no-store' }).then(async response => {
        if (response.status === 404) return { legacy: true, versions: POLICY_VERSIONS, security_center_ready: false };
        if (!response.ok) throw new Error(ui('security.policy'));
        return response.json();
      }).then(config => {
        policyConfig = config;
        return config;
      }).finally(() => { policyRequest = null; });
    }
    return policyRequest;
  }
  async function isSupported(){return (await policies()).security_center_ready===true;}
  async function registrationConsent(){if(!$('registerTermsConsent')?.checked)throw new Error(ui('security.consent'));return {terms_accepted:true,policy_versions:(await policies()).versions};}
  async function reaccept(){if(consentPromise)return consentPromise;consentPromise=(async()=>{const config=await policies();await prompt(ui('security.update'),[{name:'terms_accepted',label:ui('security.ack'),type:'checkbox'}],{content:`<p><a href="/terms" target="_blank" rel="noopener">${esc(ui('policy.terms'))}</a> · <a href="/privacy" target="_blank" rel="noopener">${esc(ui('policy.privacy'))}</a> · <a href="/security-privacy" target="_blank" rel="noopener">${esc(ui('policy.security'))}</a></p>`});await api('/api/policies/accept',{terms_accepted:true,policy_versions:config.versions});})().finally(()=>{consentPromise=null;});return consentPromise;}
  async function forgotPassword(){
    const node=modal('task27Recovery',ui('security.forgot'));body(node).innerHTML=`<p>${esc(ui('security.forgotHelp'))}</p><button type="button" data-forgot-password>${esc(ui('security.reset'))}</button><button type="button" data-lost-mfa>${esc(ui('security.lost'))}</button>`;status(node,'');openModal('task27Recovery');
    bind(node,'[data-forgot-password]',async()=>{
      const values=await prompt(ui('security.request'),[{name:'username',label:ui('auth.user'),autocomplete:'username'},{name:'email',label:ui('security.verifiedAddress'),type:'email',autocomplete:'email'}],{
        content:`<label>${esc(ui('security.choose'))} <select name="method" id="task27ResetMethod"><option value="email">${esc(ui('security.byEmail'))}</option><option value="totp">${esc(ui('security.totp'))}</option><option value="recovery">${esc(ui('security.codes'))}</option></select></label><p class="task27-note">${esc(ui('security.privacyHint'))}</p>`,
        onMount:panel=>{
          const select=panel.querySelector('#task27ResetMethod'),emailInput=panel.querySelector('[name="email"]'),emailWrap=emailInput?.closest('label');
          const sync=()=>{const byEmail=(select?.value||'email')==='email';if(emailInput){emailInput.required=byEmail;if(!byEmail)emailInput.value='';}if(emailWrap)emailWrap.hidden=!byEmail;};
          select?.addEventListener('change',sync);sync();
        }
      });
      const method=values.method || 'email';
      const start=await publicApi('/api/security/password/request',{username:values.username,email:method==='email'?(values.email||''):'',method});
      const result=await prompt(ui('security.resetVerify'),[{name:'code',label:method==='email'?ui('security.mailCode'):method==='totp'?ui('security.digits'):ui('security.codes'),autocomplete:'one-time-code'},{name:'new_secret',label:ui('security.new'),type:'password',autocomplete:'new-password'},{name:'confirm_secret',label:ui('security.repeat'),type:'password',autocomplete:'new-password'}],{message:start.request_accepted===true ? (method==='email'?ui('security.emailReceived'):ui('security.recoveryReceived')):start.message});
      await publicApi('/api/security/password/reset',{challenge:start.challenge,...result});status(node,ui('security.resetDone'),'info');
    });
    bind(node,'[data-lost-mfa]',async()=>{const values=await prompt(ui('security.separate'),[{name:'username',label:ui('auth.user')},{name:'password',label:ui('security.currentPassword'),type:'password',autocomplete:'current-password'}],{message:ui('security.separateHint')});const start=await publicApi('/api/security/mfa/recover/request',values);const code=(await prompt(ui('security.verifyCode'),[{name:'code',label:ui('security.recoveryCode'),autocomplete:'one-time-code'}])).code;await publicApi('/api/security/mfa/recover/confirm',{challenge:start.challenge,code});status(node,ui('security.restored'));});
  }
  async function openMail(){
    if((await policies()).mail_center_integrated){
      const tab=document.querySelector('[data-admin-view="adminEmailView"]');
      if(!tab||!policyConfig.mail_center_ready)throw new Error(dataText('dataUI.emailUnavailable'));
      tab.click();return;
    }
    const node=modal('task27Mail',dataText('dataUI.email'));openModal('task27Mail');body(node).textContent=dataText('dataUI.loadingMail');status(node,'');
    try{mailState=await apiGet('/api/admin/email/drafts');await renderMail(node);}catch(error){status(node,error.message);}
  }
  async function renderMail(node){
    body(node).innerHTML=`<p>${esc(dataText('dataUI.from', {a:mailState.from,b:mailState.reply_to}))}</p><p>${esc(dataText('dataUI.mailHint'))}</p><form class="stack-form" id="task27MailForm"><label class="field-label"><span>${esc(dataText('dataUI.search'))}</span><input id="task27MailSearch" type="search" maxlength="40"></label><button type="button" data-mail-search>${esc(dataText('dataUI.searchUsers'))}</button><div class="task27-mail-recipients" id="task27MailRecipients"></div><label class="field-label"><span>${esc(dataText('dataUI.subject'))}</span><input name="subject" maxlength="120" required></label><label class="field-label"><span>${esc(dataText('dataUI.body'))}</span><textarea name="body" maxlength="4000" required></textarea></label><button class="primary" type="submit">${esc(dataText('dataUI.saveDraft'))}</button></form><h3>${esc(dataText('dataUI.drafts'))}</h3><div class="task27-mail-records">${mailState.drafts.map(draft=>`<article><h4>${esc(draft.subject)}</h4><p>${esc(dataText('dataUI.recipients', {a:mailLabels[draft.status],b:draft.recipient_ids.length}))}</p><p>${esc(dataText('dataUI.mailId', {a:draft.thread_id}))}</p><div>${mailState.jobs.filter(job=>job.draft_id===draft.id).map(job=>`<p>${esc(dataText('dataUI.attempts', {a:mailLabels[job.status],b:job.attempts,c:job.error_code?' · '+job.error_code:''}))}</p>`).join('')}</div>${draft.status==='draft'||draft.status==='partial'?`<button type="button" data-mail-preview="${esc(draft.id)}">${esc(dataText('dataUI.preview', {a:draft.status==='partial'?dataText('dataUI.retry'):dataText('dataUI.send')}))}</button>`:''}</article>`).join('') || `<p>${esc(dataText('dataUI.noMail'))}</p>`}</div>`;
    bind(node,'[data-mail-search]',async()=>{const result=await apiGet(`/api/admin/email/recipients?q=${encodeURIComponent($('task27MailSearch').value)}`);$('task27MailRecipients').innerHTML=result.recipients.map(user=>`<label class="admin-checkbox"><input type="checkbox" value="${esc(user.id)}">${esc(user.username)}</label>`).join('')||`<p>${esc(dataText('dataUI.noUsers'))}</p>`;});
    $('task27MailForm').addEventListener('submit',async event=>{event.preventDefault();const button=event.submitter;button.disabled=true;try{const form=new FormData(event.currentTarget);await api('/api/admin/email/drafts',{subject:form.get('subject'),body:form.get('body'),recipient_ids:[...$('task27MailRecipients').querySelectorAll('input:checked')].map(input=>input.value)});await openMail();}catch(error){status(node,error.message);}finally{button.disabled=false;}});
    bind(node,'[data-mail-preview]',async button=>{const preview=await api('/api/admin/email/preview',{id:button.dataset.mailPreview});const draft=preview.draft;await prompt(draft.status==='partial'?dataText('dataUI.controlled'):dataText('dataUI.service'),[{name:'confirm',label:dataText('dataUI.mailConfirm',{a:preview.recipients.length}),type:'checkbox'}],{get message(){return dataText('dataUI.mailWarning')},content:`<article><h3>${esc(draft.subject)}</h3><p>${preview.recipients.map(r=>esc(r.username+' · '+r.email_masked)).join('<br>')}</p><p class="task27-message-body">${esc(draft.body)}</p></article>`,button:dataText('dataUI.reauth')});await api('/api/admin/email/send',{id:draft.id,revision:draft.revision,preview:preview.preview,confirm:true,retry:draft.status==='partial',grant:await stepup(`email_send:${draft.id}:${draft.revision}`)});await openMail();});
  }
  const privacyStatusLabels={
    get requested(){return dataText('dataUI.prepared')},
    get verified(){return dataText('dataUI.authorized')},
    get access_revoked(){return dataText('dataUI.revoked')},
    get cleanup_pending(){return dataText('dataUI.cleaning')},
    get completed(){return dataText('dataUI.deleted')},
    get retry_pending(){return dataText('dataUI.pendingR2')},
    get partially_completed(){return dataText('dataUI.partial')},
    get blocked_by_retention(){return dataText('dataUI.retained')},
    get failed(){return dataText('dataUI.cleanupFailed')},
    get cancelled(){return dataText('dataUI.stopped')},
  };
  const privacyCountSummary=(counts={})=>Object.entries(counts).filter(([k])=>k!=='total_items').map(([k,v])=>`${k}: ${v}`).join(' · ');
  async function loadPrivacyData() {
    const [overview,requests]=await Promise.all([apiGet('/api/privacy/v1/overview'),apiGet('/api/privacy/v1/requests')]);
    privacyState=overview;privacyRequestsState=requests;
    return overview;
  }
  async function openPrivacyCenter(initialTab='') {
    if(initialTab)privacyTab=initialTab;
    const snapshot=key(),node=modal('task30PrivacyModal',ui('security.privacy'));
    privacyPreviewState=null;
    body(node).innerHTML=`<p class="task27-note">${esc(dataText('dataUI.reading'))}</p>`;
    status(node,'');
    openModal('task30PrivacyModal');
    try {
      await loadPrivacyData();
      if(snapshot!==key())return;
      renderPrivacyCenter(node);
    } catch(error) {
      status(node,error?.message||dataText('dataUI.readError'));
    }
  }
  function renderPrivacyCenter(node) {
    if(!privacyState)return;
    const field=(item,key)=>privacyField(item,key,privacyState.catalog_version);
    const tabs=[
      ['data',dataText('dataUI.data')],
      ['consents',dataText('dataUI.consent')],
      ['erasure',dataText('dataUI.erase')],
      ['requests',dataText('dataUI.requests')],
    ];
    const navHtml=`<div class="sc-privacy-tabs" role="tablist" aria-label="${esc(dataText('dataUI.sections'))}">${tabs.map(([id,label])=>`<button type="button" role="tab" aria-selected="${privacyTab===id?'true':'false'}" class="sc-privacy-tab ${privacyTab===id?'is-active':''}" data-privacy-tab="${id}">${esc(label)}</button>`).join('')}</div>`;
    let panelHtml='';
    if(privacyTab==='data') {
      panelHtml=`<div class="sc-privacy-banner"><p>${esc(dataText('dataUI.baseline'))}<strong>${esc(privacyState.policy_version)}</strong> ${esc(dataText('dataUI.account'))}<strong>${esc(privacyState.account?.username||'')}</strong>${esc(dataText('dataUI.isolated'))}</p>${privacyState.last_cleanup_run?`<p class="task27-note">${esc(dataText('dataUI.scheduled', {a:privacyState.last_cleanup_run.status,b:date(privacyState.last_cleanup_run.finished_at||privacyState.last_cleanup_run.started_at)}))}</p>`:''}</div>
        <div class="sc-privacy-grid">${(privacyState.categories||[]).map(cat=>`<article class="sc-privacy-card" data-privacy-category="${esc(cat.key)}">
          <div class="sc-privacy-card-head"><h3>${esc(field(cat,'title'))}</h3><span class="sc-privacy-pill">${esc(field(cat,'retention_badge')||dataText('dataUI.keepPolicy'))}</span></div>
          <p>${esc(field(cat,'summary'))}</p>
          <p class="task27-note"><strong>${esc(dataText('dataUI.location'))}</strong>${esc(field(cat,'residency_label'))}</p>
          <p class="task27-note"><strong>${esc(dataText('dataUI.cloudCount'))}</strong>${esc(dataText('dataUI.count', {a:Number(cat.cloud_counts?.total_items||0),b:privacyCountSummary(cat.cloud_counts)||dataText('dataUI.zero')}))}</p>
          <p class="task27-note"><strong>${esc(dataText('dataUI.retention'))}</strong>${esc(field(cat,'retention_policy'))}</p>
          ${cat.erasure_generation?`<p class="task27-note">${esc(dataText('dataUI.generation', {a:Number(cat.erasure_generation),b:date(cat.last_erasure_at)}))}</p>`:''}
          ${cat.active_request?`<p class="sc-privacy-active-tag">${esc(dataText('dataUI.active', {a:privacyStatusLabels[cat.active_request.status]||cat.active_request.status}))}</p>`:''}
          ${(cat.retention_exceptions||[]).length?`<p class="task27-note"><strong>${esc(dataText('dataUI.exceptions'))}</strong>${cat.retention_exceptions.map(e=>esc(field(e,'label'))).join('、')}</p>`:''}
          <div class="action-row">${cat.can_export_via_task29?`<button type="button" class="button-secondary" data-privacy-open-backup>${esc(dataText('dataUI.backupLink'))}</button>`:''}<button type="button" class="button-secondary" data-privacy-goto-erase="${esc(cat.key)}">${esc(dataText('dataUI.deleteCategory'))}</button></div>
        </article>`).join('')}</div>`;
    } else if(privacyTab==='consents') {
      const consents=privacyState.consents||[];
      const deviceDisclosures=privacyState.device_permissions_disclosure||[];
      const essential=privacyState.essential_processing||[];
      panelHtml=`<section class="sc-privacy-section"><h3>${esc(dataText('dataUI.optional'))}</h3>
        <div class="sc-privacy-list">${consents.map(c=>`<article class="sc-privacy-card" data-consent-card="${esc(c.key)}">
          <div class="sc-privacy-card-head"><h4>${esc(field(c,'title'))}</h4><span class="sc-privacy-pill ${c.granted?'is-on':'is-off'}">${c.granted?dataText('dataUI.on'):dataText('dataUI.off')}</span></div>
          <p>${esc(field(c,'description'))}</p>
          <p class="task27-note"><strong>${esc(dataText('dataUI.effect'))}</strong>${esc(field(c,'revoke_effect'))}</p>
          ${c.key==='active_shares_and_grants'?`<p class="task27-note">${esc(dataText('dataUI.shares', {a:Number(c.active_temporary_shares||0),b:Number(c.active_file_shares||0),c:Number(c.active_upload_sessions||0)}))}</p>`:''}
          ${c.requires_os_action?`<p class="sc-privacy-warn-inline"><strong>${esc(dataText('dataUI.deviceScope'))}</strong>${esc(field(c,'os_action_notice'))}</p>`:''}
          <div class="action-row">
            ${c.key==='active_shares_and_grants'?`<button type="button" data-privacy-consent="${esc(c.key)}" data-next-granted="false" ${Number(c.total_active_grants||0)>0?'':'disabled'}>${esc(dataText('dataUI.revokeAll'))}</button>`:
              `<button type="button" data-privacy-consent="${esc(c.key)}" data-next-granted="${c.granted?'false':'true'}">${c.granted?dataText('dataUI.revoke'):dataText('dataUI.allow')}</button>`}
          </div>
        </article>`).join('')}</div></section>
        <section class="sc-privacy-section"><h3>${esc(dataText('dataUI.device'))}</h3>
        <div class="sc-privacy-list">${deviceDisclosures.map(d=>`<article class="sc-privacy-card">
          <div class="sc-privacy-card-head"><h4>${esc(field(d,'title'))}</h4><span class="sc-privacy-pill">${esc(field(d,'platform'))}</span></div>
          <p class="task27-note">${esc(field(d,'how_to_revoke')||field(d,'note')||'')}</p>
        </article>`).join('')}</div></section>
        <section class="sc-privacy-section"><h3>${esc(dataText('dataUI.essential'))}</h3>
        <div class="sc-privacy-list">${essential.map(e=>`<article class="sc-privacy-card">
          <h4>${esc(field(e,'title'))}</h4><p class="task27-note"><strong>${esc(dataText('dataUI.basis'))}</strong>${esc(field(e,'basis'))}</p><p>${esc(field(e,'description'))}</p>
        </article>`).join('')}</div></section>`;
    } else if(privacyTab==='erasure') {
      const cats=privacyState.categories||[];
      const prev=privacyPreviewState;
      panelHtml=`<section class="sc-privacy-section"><h3>${esc(dataText('dataUI.scopeSelect'))}</h3>
        <p class="task27-note">${esc(dataText('dataUI.consequences'))}</p>
        <div class="sc-privacy-erase-options">
          <label class="admin-checkbox"><input type="radio" name="privacyEraseScope" value="category" ${!prev||prev.scope_type==='category'?'checked':''}> ${esc(dataText('dataUI.byCategory'))}</label>
          <label class="admin-checkbox"><input type="radio" name="privacyEraseScope" value="account" ${prev?.scope_type==='account'?'checked':''}> ${esc(dataText('dataUI.close'))}</label>
        </div>
        <div class="sc-privacy-cat-checks" id="privacyCategoryCheckboxes">${cats.map(cat=>`<label class="admin-checkbox"><input type="checkbox" value="${esc(cat.key)}" ${prev?.categories?.includes(cat.key)?'checked':''}> <span><strong>${esc(field(cat,'title'))}</strong>${esc(dataText('dataUI.cloud', {a:Number(cat.cloud_counts?.total_items||0)}))}</span></label>`).join('')}</div>
        <div class="action-row"><button type="button" class="primary" data-privacy-preview>${esc(dataText('dataUI.step1'))}</button><button type="button" class="button-secondary" data-privacy-open-backup>${esc(dataText('dataUI.before'))}</button></div>
        ${prev?`<div class="sc-privacy-preview-box" id="privacyPreviewBox">
          <h4>${esc(dataText('dataUI.impact'))}</h4>
          <p class="danger-note">${esc(dataText('dataUI.warning'))}</p>
          <p><strong>${esc(dataText('dataUI.scopeLabel'))}</strong>${esc(prev.categories.join(', '))} · <strong>${esc(dataText('dataUI.objects'))}</strong>${esc(dataText('dataUI.files', {a:Number(prev.r2_objects_count||0)}))} · <strong>${esc(dataText('dataUI.uploads'))}</strong>${esc(dataText('dataUI.files', {a:Number(prev.multipart_uploads_count||0)}))}</p>
          ${prev.admin_protected?`<p class="sc-privacy-warn-inline">${esc(dataText('dataUI.protected'))}</p>`:''}
          ${(prev.impact_summary||[]).map(i=>`<p class="task27-note">· <strong>${esc(i.title)}：</strong>${esc(i.immediate_effect)}</p>`).join('')}
          ${(prev.retention_exceptions||[]).length?`<div class="sc-privacy-warn-inline"><strong>${esc(dataText('dataUI.retainedReason'))}</strong><ul>${prev.retention_exceptions.map(e=>`<li>${esc(field(e,'label'))}：${esc(field(e,'user_facing_reason'))}</li>`).join('')}</ul></div>`:''}
          <label class="field-label"><span>${esc(dataText('dataUI.exact'))}<code>${esc(prev.required_confirmation)}</code></span><input id="privacyConfirmInput" type="text" maxlength="80" placeholder="${esc(prev.required_confirmation)}" autocomplete="off"></label>
          ${prev.ds_wallet_acknowledgement_required?`<p class="danger-note" id="dsErasureWalletNotice">${esc(dataText('dataUI.wallet'))}</p>
          <label class="admin-checkbox"><input type="checkbox" id="dsErasureWalletAcknowledgement" aria-describedby="dsErasureWalletNotice"> ${esc(dataText('dataUI.understand'))}</label>`:''}
          <div class="action-row"><button type="button" class="primary" data-privacy-commit>${esc(dataText('dataUI.step2'))}</button><button type="button" class="button-secondary" data-privacy-cancel-preview>${esc(dataText('dataUI.abort'))}</button></div>
        </div>`:''}
      </section>`;
    } else if(privacyTab==='requests') {
      const reqs=privacyRequestsState?.requests||privacyState.recent_requests||[];
      const exports=privacyRequestsState?.exports||[];
      panelHtml=`<section class="sc-privacy-section">
        <div class="action-row"><button type="button" class="button-secondary" data-privacy-refresh>${esc(dataText('dataUI.refresh'))}</button></div>
        <h3>${esc(dataText('dataUI.history'))}</h3>
        <div class="sc-privacy-list">${reqs.map(r=>`<article class="sc-privacy-card" data-privacy-req="${esc(r.id)}">
          <div class="sc-privacy-card-head"><strong>${esc(r.request_type==='consent_revocation'?dataText('dataUI.withdrawal'):r.request_type==='account_erasure'?dataText('dataUI.erasure'):dataText('dataUI.categoryErase'))}</strong><span class="sc-privacy-pill ${r.status==='completed'?'is-on':r.status==='retry_pending'||r.status==='failed'?'is-warn':''}">${esc(privacyStatusLabels[r.status]||r.status)}</span></div>
          <p class="task27-note">${esc(dataText('dataUI.requestId'))}<code>${esc(r.id)}</code> ${esc(dataText('dataUI.categories', {a:(r.categories||[]).join(', ')}))}</p>
          <p class="task27-note">${esc(dataText('dataUI.submitted', {a:date(r.created_at),b:r.access_revoked_at?' '+dataText('dataUI.lostAccess',{a:date(r.access_revoked_at)}):'',c:r.completed_at?' '+dataText('dataUI.completed',{a:date(r.completed_at)}):''}))}</p>
          ${r.error_message?`<p class="sc-privacy-warn-inline">${esc(r.error_message)}</p>`:''}
          ${(r.exceptions||[]).length?`<p class="task27-note">${esc(dataText('dataUI.reasons', {a:r.exceptions.map(e=>field(e,'label')).join('、')}))}</p>`:''}
          <div class="action-row">
            <button type="button" class="button-secondary" data-privacy-detail="${esc(r.id)}">${esc(dataText('dataUI.view'))}</button>
            ${r.status==='retry_pending'?`<button type="button" class="primary" data-privacy-retry="${esc(r.id)}">${esc(dataText('dataUI.retryNow'))}</button>`:''}
          </div>
          <div class="sc-privacy-detail-slot" data-privacy-detail-slot="${esc(r.id)}" hidden></div>
        </article>`).join('')||`<p class="task27-note">${esc(dataText('dataUI.empty'))}</p>`}</div>
        <h3>${esc(dataText('dataUI.exports'))}</h3>
        <div class="sc-privacy-list">${exports.map(ex=>`<article class="sc-privacy-card">
          <p><strong>${esc(dataText('dataUI.exportFormat', {a:String(ex.format||'').toUpperCase()}))}</strong> · <code>${esc(ex.id)}</code> · ${esc(date(ex.created_at))}</p>
          <p class="task27-note">${esc(dataText('dataUI.selectedScope', {a:(ex.scopes||[]).join(', ')}))}</p>
        </article>`).join('')||`<p class="task27-note">${esc(dataText('dataUI.emptyExports'))}</p>`}</div>
      </section>`;
    }
    body(node).innerHTML=`${navHtml}<div class="sc-privacy-panel">${panelHtml}</div>`;
    bind(node,'[data-privacy-tab]',async b=>{privacyTab=b.dataset.privacyTab||'data';renderPrivacyCenter(node);});
    bind(node,'[data-privacy-open-backup]',()=>{closeModal('task30PrivacyModal',true);void openBackupCenter();});
    bind(node,'[data-privacy-goto-erase]',b=>{privacyTab='erasure';privacyPreviewState={scope_type:'category',categories:[b.dataset.privacyGotoErase],required_confirmation:`DELETE ${String(b.dataset.privacyGotoErase||'').toUpperCase()}`,stepup_scope:'privacy_data_delete',impact_summary:[],retention_exceptions:[]};renderPrivacyCenter(node);const cb=node.querySelector(`#privacyCategoryCheckboxes input[value="${CSS.escape(b.dataset.privacyGotoErase||'')}"]`);if(cb)cb.checked=true;});
    bind(node,'[data-privacy-consent]',async b=>{
      const consentKey=b.dataset.privacyConsent,nextGranted=b.dataset.nextGranted==='true';
      if(!nextGranted){await prompt(dataText('dataUI.confirmRevoke'),[{name:'confirm',get label(){return dataText('dataUI.ack')},type:'checkbox'}],{button:dataText('dataUI.yes')});}
      await api('/api/privacy/v1/consents',{consent_key:consentKey,granted:nextGranted});
      if(consentKey==='active_shares_and_grants'&&!nextGranted) await onRoomsErased(true);
      await loadPrivacyData();
      renderPrivacyCenter(node);
      status(node,nextGranted?dataText('dataUI.enabled'):dataText('dataUI.withdrawn'),'info');
    });
    const scopeRadios=node.querySelectorAll('input[name="privacyEraseScope"]');
    scopeRadios.forEach(r=>r.addEventListener('change',()=>{
      const isAcc=node.querySelector('input[name="privacyEraseScope"]:checked')?.value==='account';
      const boxWrap=$('privacyCategoryCheckboxes');
      if(boxWrap)boxWrap.querySelectorAll('input').forEach(cb=>{cb.disabled=isAcc;if(isAcc)cb.checked=true;});
    }));
    bind(node,'[data-privacy-preview]',async()=>{
      const scopeType=node.querySelector('input[name="privacyEraseScope"]:checked')?.value||'category';
      const checked=[...node.querySelectorAll('#privacyCategoryCheckboxes input:checked')].map(i=>i.value);
      const res=await api('/api/privacy/v1/erasure/preview',{scope_type:scopeType,categories:scopeType==='account'?['account_security']:checked});
      privacyPreviewState=res.preview;
      renderPrivacyCenter(node);
      status(node,dataText('dataUI.created'),'info');
    });
    bind(node,'[data-privacy-cancel-preview]',async()=>{
      if(!privacyPreviewState?.request_id)return;
      await api('/api/privacy/v1/erasure/cancel',{request_id:privacyPreviewState.request_id});
      privacyPreviewState=null;
      await loadPrivacyData();
      renderPrivacyCenter(node);
      status(node,dataText('dataUI.noChanges'),'info');
    });
    bind(node,'[data-privacy-commit]',async()=>{
      if(!privacyPreviewState)return;
      const conf=$('privacyConfirmInput')?.value?.trim()||'';
      if(conf!==privacyPreviewState.required_confirmation)throw new Error(dataText('dataUI.enterExact',{a:privacyPreviewState.required_confirmation}));
      const walletAck=$('dsErasureWalletAcknowledgement');
      if(walletAck && !walletAck.checked){walletAck.focus();throw new Error(dataText('dataUI.confirmWallet'));}
      const grant=await stepup(privacyPreviewState.stepup_scope||'privacy_data_delete');
      const res=await api('/api/privacy/v1/erasure/commit',{
        scope_type:privacyPreviewState.scope_type,
        categories:privacyPreviewState.categories,
        preview_request_id:privacyPreviewState.request_id||'',
        confirmation_text:conf,
        ...(walletAck?.checked?{ds_wallet_acknowledged:true}:{}),
        idempotency_key:`ui-${crypto.randomUUID()}`,
        grant,
      });
      if(!res.account_deleted&&privacyPreviewState.categories?.includes('temporary')) await onRoomsErased(false);
      privacyPreviewState=null;
      if(res.account_deleted){
        await invalidate(res,dataText('dataUI.erased'));
        return;
      }
      privacyTab='requests';
      await loadPrivacyData();
      renderPrivacyCenter(node);
      status(node,dataText('dataUI.accepted',{a:privacyStatusLabels[res.request?.status]||res.request?.status}),'info');
    });
    bind(node,'[data-privacy-refresh]',async()=>{await loadPrivacyData();renderPrivacyCenter(node);});
    bind(node,'[data-privacy-retry]',async b=>{
      const res=await api('/api/privacy/v1/erasure/retry',{request_id:b.dataset.privacyRetry});
      await loadPrivacyData();
      renderPrivacyCenter(node);
      status(node,dataText('dataUI.retried',{a:privacyStatusLabels[res.request?.status]||res.request?.status}),'info');
    });
    bind(node,'[data-privacy-detail]',async b=>{
      const id=b.dataset.privacyDetail;
      const slot=node.querySelector(`[data-privacy-detail-slot="${CSS.escape(id)}"]`);
      if(!slot)return;
      const detail=await apiGet(`/api/privacy/v1/requests/detail?request_id=${encodeURIComponent(id)}`);
      slot.innerHTML=`<pre class="sc-privacy-json">${esc(JSON.stringify({status:detail.request?.status,result:detail.request?.result,tasks:detail.tasks,audit:detail.audit_trail},null,2))}</pre>`;
      slot.hidden=false;
    });
  }
  $('notificationBellBtn')?.addEventListener('click',()=>void openInbox());
  wirePasswordVisibility($('secretInput'));wireNewPasswordField($('registerSecretInput'));wirePasswordVisibility($('registerConfirmInput'));wireNewPasswordField($('newSecretInput'));
  $('securityCenterMenuBtn')?.addEventListener('click',()=>void openSecurity());$('openSecurityCenterBtn')?.addEventListener('click',()=>void openSecurity());
  $('accountBackupOpen')?.addEventListener('click',()=>void openBackupCenter());$('finOpenBackupBtn')?.addEventListener('click',()=>void openBackupCenter());
  $('accountPrivacyOpen')?.addEventListener('click',()=>void openPrivacyCenter());
  $('forgotPasswordBtn')?.addEventListener('click',()=>void forgotPassword());$('task27MailOpenBtn')?.addEventListener('click',()=>void openMail());
  $('accountPrefsOpenInboxBtn')?.addEventListener('click',()=>void openInbox());
  window.addEventListener('focus',()=>void refreshBadge(true));document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refreshBadge(true);});window.setInterval(()=>void refreshBadge(),60000);
  updateCopyrightYear();
  return {stepup,completeLogin,openSecurity,loadInlineSecurity,loadNotificationPreferences,onOutboxSynced,openBackupCenter,openPrivacyCenter,openInbox,cachedNotifications,updateAccount,registrationConsent,reaccept,forgotPassword,openMail,refreshBadge,isSupported};
}

// Private moderation receipts stay in the account security surface.
const restrictionEndpoint='/api/account/restrictions';
const restrictionTime=value=>formatDateTime(new Date(value), {dateStyle:'medium',timeStyle:'long',hourCycle:'h23'});

export async function loadRestrictions({root,api,apiGet,escapeHtml:e,valid}){
  root.textContent=t('moderation.reading');
  try{
    const {cases}=await apiGet(restrictionEndpoint);
    if(!valid())return;
    root.innerHTML=cases.map((c,i)=>{
      const active=c.state==='active'&&c.until_ms>Date.now();
      const label=t(active?'moderation.limited':c.state==='released'?'moderation.released':'moderation.expired');
      return `<article><strong>${label} · ${e(c.reason)}</strong>
        <p>${restrictionTime(c.starts)} — ${restrictionTime(c.until_ms)}</p>
        ${c.appeal?'<p>'+e(t('moderation.appeal'))+' · '+e(c.appeal)+'</p><p>'+(c.reply?e(t('moderation.response'))+' · '+e(c.reply):e(t('moderation.waiting')))+'</p>':
        `<form data-case="${i}"><label>${e(t('moderation.private'))}<textarea name="message" maxlength="800" rows="3" required></textarea></label>
          <button type="submit">${e(t('moderation.send'))}</button><p role="status"></p></form>`}</article>`;
    }).join('')||'<p>'+e(t('moderation.empty'))+'</p>';
    for(const form of root.querySelectorAll('form'))form.addEventListener('submit',async event=>{
      event.preventDefault();
      const {id,revision}=cases[Number(form.dataset.case)];
      const status=form.querySelector('[role=status]'),button=form.querySelector('button');
      if(!valid()||button.disabled)return;
      button.disabled=true;
      status.textContent=t('moderation.sending');
      try{
        await api(restrictionEndpoint,{op:'appeal',id,revision,message:form.elements.message.value.trim()});
        if(valid())await loadRestrictions({root,api,apiGet,escapeHtml:e,valid});
      }catch(error){button.disabled=false;status.textContent=error.message}
    });
  }catch(error){if(valid())root.textContent=error.message}
}
