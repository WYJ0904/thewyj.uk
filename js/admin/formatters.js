import { displayLanguage, translate, formatDateTime } from '../core/locale.js?release=20261212-aeris-task45-local';
import { t as commonText } from '../core/i18n.js?release=20261212-aeris-task45-local';
export const mailCopy = {
  'login': ["登录成功","Signed in","ログイン成功"],
  'banned': ["账户已封禁","Account suspended","アカウント停止中"],
  'limit': ["请求过于频繁","Too many requests","リクエストが多すぎます"],
  'loginFailed': ["登录失败","Sign-in failed","ログイン失敗"],
  'network': ["未知网络位置","Unknown network location","ネットワークの所在地不明"],
  'sending': ["发送中","Sending","送信中"],
  'accepted': ["服务商报告已投递（未确认收件箱）","Provider reports delivery (inbox unconfirmed)","サービス側で配信済み（受信箱への到着は未確認）"],
  'queued': ["已排队等待投递（非最终送达）","Queued for delivery (unconfirmed)","配信待ち（到着は未確認）"],
  'failed': ["发送失败","Send failed","送信に失敗しました"],
  'rejected': ["永久拒收/退信","Permanent rejection or bounce","恒久的な拒否・配信不能"],
  'suppressed': ["服务商抑制","Suppressed by provider","サービス側で送信を抑止"],
  'uncertain': ["投递结果未知（禁止自动重发）","Unknown outcome (no automatic retries)","結果不明（自動再送禁止）"],
  'unknown': ["未知","Unknown","不明"],
  'open': ["待处理","Open","未対応"],
  'replied': ["已回复","Replied","返信済み"],
  'pending': ["处理中","In progress","対応中"],
  'closed': ["已关闭","Closed","対応完了"],
  'archived': ["已归档","Archived","アーカイブ済み"],
  'safe': ["安全校验通过","Security check passed","セキュリティ確認済み"],
  'quarantined': ["已隔离可疑内容","Suspicious content isolated","不審な内容を隔離済み"],
  'automatic': ["自动回复/系统退信","Automatic reply or bounce","自動返信・配信不能通知"],
  'invalid': ["无效发件人已拒绝","Invalid sender rejected","無効な送信者を拒否しました"],
  'oversize': ["超大邮件已拒绝","Oversized message rejected","サイズ超過のメールを拒否しました"],
  'load': ["加载邮件中心数据失败","Could not load the email center","メールセンターを読み込めませんでした"],
  'retained': ["已配置保留","Retention configured","保持設定済み"],
  'unverified': ["未验证","Unverified","未確認"],
  'external': ["未验证（独立 Worker 托管）","Unverified (separate Worker)","未確認（別のWorkerで管理）"],
  'toggle': ["发送开关","Sending","送信設定"],
  'transport': ["发信传输通道","Delivery channel","配信経路"],
  'permission': ["support@ 发件授权","support@ sender authorization","support@ 送信権限"],
  'routing': ["入站路由与转发","Inbound routing and forwarding","受信ルーティングと転送"],
  'delivered': ["已送达 (delivered)","Delivered","配信済み（delivered）"],
  'queue': ["排队中 (queued)","Queued","配信待ち（queued）"],
  'failures': ["失败 / 拒收","Failed / Rejected","失敗 / 拒否"],
  'threads': ["客服待处理 / 总会话","Open tickets / All tickets","未対応 / 全お問い合わせ"],
  'enabled': ["已开启","On","オン"],
  'authorized': ["已授权","Authorized","許可済み"],
  'fallback': ["尚未配置（降级 noreply@）","Not configured (using noreply@)","未設定（noreply@ を使用）"],
  'owner': ["超级管理员 (super_admin)","Super admin (super_admin)","最高管理者（super_admin）"],
  'admin': ["普通管理员 (admin)","Admin (admin)","管理者（admin）"],
  'full': ["已开启 support@thewyj.uk 发件身份授权，超级管理员可直接选择 support@thewyj.uk 或 noreply@thewyj.uk 发信。","Authorized to send as support@thewyj.uk. Super admins may choose support@thewyj.uk or noreply@thewyj.uk.","support@thewyj.uk が許可されています。最高管理者は support@thewyj.uk または noreply@thewyj.uk を選べます。"],
  'limited': ["已开启 support@thewyj.uk 发件身份授权；普通管理员可在「客服邮件及回复」使用官方回复身份，或在「新建邮件」向指定已验证用户发送服务通知（不可群发全站）。","Admins can reply as support@thewyj.uk in support tickets or send service notices to selected verified users in Compose. Site-wide sending is unavailable.","管理者はお問い合わせに support@thewyj.uk で返信するか、新規作成で確認済みの指定ユーザーにサービス通知を送れます。一斉送信はできません。"],
  'environment': ["support@thewyj.uk 直接发件身份尚未在环境配置授权（EMAIL_SUPPORT_SENDER_AUTHORIZED=true），与账户管理员角色无关；所有发信及客服回复将安全降级为 From: noreply@thewyj.uk + Reply-To: support@thewyj.uk。","The environment has not authorized support@thewyj.uk (EMAIL_SUPPORT_SENDER_AUTHORIZED=true). This applies to all roles. Mail and replies use noreply@thewyj.uk with Reply-To: support@thewyj.uk.","環境で support@thewyj.uk が許可されていません（EMAIL_SUPPORT_SENDER_AUTHORIZED=true が必要です）。権限にかかわらず送信元は noreply@thewyj.uk、返信先は support@thewyj.uk になります。"],
  'manage': ["超级管理员 · 用户邮箱绑定与验证管理","Super admin · Linked emails and verification","最高管理者・メールアドレスの登録と確認"],
  'security': ["说明：启用 Task27 账户安全中心后，邮箱验证与变更统一由用户在安全中心通过所有权验证码完成，后台不再绕过校验代签。","With the security center enabled, users verify ownership by code to link or change their email. Admins cannot bypass verification.","セキュリティセンターが有効な場合は、本人が認証コードでメールアドレスを登録・変更します。管理者はこの確認を省略できません。"],
  'user': ["用户 ID","User ID","ユーザーID"],
  'email': ["绑定邮箱","Linked email","登録メールアドレス"],
  'verify': ["标记为已验证绑定邮箱","Mark linked email as verified","登録メールアドレスを確認済みにする"],
  'save': ["保存绑定状态","Save verification status","登録状態を保存"],
  'testSend': ["超级管理员 · 受控测试发信","Super admin · Restricted test email","最高管理者・宛先限定テスト送信"],
  'testAddress': ["测试收件邮箱","Test recipient","テスト送信先"],
  'testSubject': ["测试主题","Test subject","テスト件名"],
  'test': ["发送测试邮件","Send test email","テストメールを送信"],
  'allow': ["未限制（仅限授权测试地址）","No additional limit (approved test addresses only)","追加制限なし（許可されたテストアドレスのみ）"],
  'role': ["普通管理员视图：可管理授权范围内的手写通知与客服会话回复；全站已验证用户群发、测试发信与绑定管理仅限超级管理员。","Admins may manage authorized notices and ticket replies. Only super admins can email all verified users, send tests or manage email links.","管理者は許可された通知とお問い合わせへの返信を管理できます。全確認済みユーザーへの送信、テスト送信、メール登録の管理は最高管理者のみ可能です。"],
  'restrictedSender': ["support@thewyj.uk（直接外发/群发仅限超级管理员）","support@thewyj.uk (super admins only for direct and bulk mail)","support@thewyj.uk（直接・一斉送信は最高管理者のみ）"],
  'supportSender': ["support@thewyj.uk（官方客服发件身份·已授权）","support@thewyj.uk (authorized support address)","support@thewyj.uk（公式サポート・許可済み）"],
  'noSender': ["support@thewyj.uk（发件身份尚未配置授权·需 EMAIL_SUPPORT_SENDER_AUTHORIZED=true）","support@thewyj.uk (requires EMAIL_SUPPORT_SENDER_AUTHORIZED=true)","support@thewyj.uk（未許可・EMAIL_SUPPORT_SENDER_AUTHORIZED=true が必要）"],
  'adminCompose': ["当前为普通管理员：可使用 noreply@thewyj.uk 向指定已验证收件人发送通知；如需以客服名义回复用户工单，请前往「客服邮件及回复」。","As an admin, send from noreply@thewyj.uk to selected verified recipients. To reply as support, use Support tickets.","管理者は noreply@thewyj.uk から確認済みの指定ユーザーに送信できます。サポートとして返信する場合はお問い合わせ画面を開いてください。"],
  'canChoose': ["已识别超级管理员权限且 support@thewyj.uk 发件身份已授权，可根据需要选择发件身份。","Super admin verified. The support@thewyj.uk address is authorized. Choose a sender.","最高管理者権限を確認しました。support@thewyj.uk が許可されているため、送信元を選べます。"],
  'noChoice': ["已识别超级管理员权限；当前提示 support@ 不可选是因为环境尚未配置 EMAIL_SUPPORT_SENDER_AUTHORIZED=true（非账户权限不足），已自动降级使用 noreply@thewyj.uk + Reply-To: support@thewyj.uk。","Super admin verified. This environment lacks EMAIL_SUPPORT_SENDER_AUTHORIZED=true. Mail will use noreply@thewyj.uk with Reply-To: support@thewyj.uk.","最高管理者権限を確認しました。環境に EMAIL_SUPPORT_SENDER_AUTHORIZED=true が設定されていないため、送信元は noreply@thewyj.uk、返信先は support@thewyj.uk になります。"],
  'step1': ["1. 发件身份与收件范围","1. Sender and recipients","1. 送信元と宛先"],
  'sender': ["发件身份","Sender","送信元"],
  'default': ["noreply@thewyj.uk（系统默认，Reply-To: support@thewyj.uk）","noreply@thewyj.uk (default, Reply-To: support@thewyj.uk)","noreply@thewyj.uk（既定、返信先：support@thewyj.uk）"],
  'audience': ["收件对象模式","Recipient group","送信対象"],
  'single': ["指定单个已验证用户","One verified user","確認済みユーザー1人"],
  'multi': ["指定多个已验证用户（上限 20 人）","Multiple verified users (up to 20)","複数の確認済みユーザー（20人まで）"],
  'from': ["当前显示发件人：","From:","送信元："],
  'reply': ["· 回复地址（Reply-To）：","· Reply-To:","・返信先（Reply-To）："],
  'step2': ["2. 编辑邮件正文与预览","2. Write and preview","2. 本文の編集とプレビュー"],
  'useTemplate': ["套用管理员通知模板（仅服务通知类，不含客服回复模板）","Apply a service notice template (support replies excluded)","サービス通知テンプレートを適用（お問い合わせへの返信は対象外）"],
  'custom': ["-- 自定义正文 --","-- Custom message --","-- 手動で入力 --"],
  'subject': ["邮件主题","Subject","件名"],
  'short': ["请输入简明清晰的邮件主题","Enter a short, clear subject","簡潔でわかりやすい件名を入力"],
  'body': ["纯文本正文（系统将自动生成安全转义 HTML 邮件版式，禁止脚本注入）","Plain text (escaped HTML is generated automatically. Scripts are prohibited.)","プレーンテキスト（安全にエスケープしたHTMLを自動生成します。スクリプトは禁止です）"],
  'content': ["请输入发送给用户的通知内容...","Enter the notification text…","通知の内容を入力…"],
  'draft': ["保存草稿","Save draft","下書きを保存"],
  'preview': ["生成发送预览","Preview delivery","送信プレビュー"],
  'all': ["全站已验证用户（高风险·限超级管理员）","All verified users (high risk, super admins only)","全確認済みユーザー（高リスク・最高管理者のみ）"],
  'danger': ["高风险操作提醒：全站投递仅发送给已绑定且已验证邮箱、未封禁/未注销的活跃用户（单批上限 50 人，60 分钟冷却一次），预览确认后须输入确认口令与超管密码。","High risk. Site-wide mail goes only to active users with a verified email who have not been suspended or deleted. Limit 50 per batch, once per 60 minutes. Check the preview, then enter the confirmation phrase and super admin password.","高リスクの操作です。一斉送信の対象はメール確認済みで利用停止・退会していない有効なユーザーのみです。1回50人まで、60分に1回です。プレビューを確認し、確認フレーズと最高管理者のパスワードを入力してください。"],
  'search': ["按用户名或邮箱搜索站内用户","Search users by name or email","ユーザー名またはメールで検索"],
  'onlyVerified': ["仅已验证绑定邮箱","Verified emails only","メール確認済みのみ"],
  'everyone': ["全部用户","All users","すべてのユーザー"],
  'unverifiedEmail': ["未验证邮箱","Unverified email","メール未確認"],
  'noEmail': ["未绑定邮箱","No linked email","メール未登録"],
  'filter': ["搜索筛选","Search and filter","検索・絞り込み"],
  'none': ["未找到匹配用户","No matching users","該当するユーザーはいません"],
  'verified': ["已验证","Verified","確認済み"],
  'blocked': ["未验证（不可发送）","Unverified (cannot send)","未確認（送信不可）"],
  'unlinked': ["未绑定","Not linked","未登録"],
  'notSelected': ["尚未选择","None selected","未選択"],
  'step3': ["3. 发送前预览与确认","3. Preview and confirm","3. プレビューと送信の確認"],
  'eligible': ["实际有效收件人数","Eligible recipients","有効な宛先数"],
  'recipients': ["预览有效收件对象","Recipient preview","宛先のプレビュー"],
  'confirm': ["我已核对发件身份、有效人数与邮件内容，确认立即发送","I checked the sender, recipient count and message. Send now.","送信元、有効な宛先数、内容を確認し、今すぐ送信することに同意します"],
  'review': ["全站群发高风险复核说明","Site-wide email confirmation","一斉送信の再確認"],
  'phrase': ["全站群发二次确认短语","Site-wide confirmation phrase","一斉送信用の確認フレーズ"],
  'checkPassword': ["超级管理员登录密码复核","Confirm super admin password","最高管理者パスワードの確認"],
  'enterPassword': ["输入您当前的超级管理员登录密码","Enter your current super admin password","現在の最高管理者パスワードを入力"],
  'submitting': ["正在提交投递…","Submitting…","送信を依頼中…"],
  'send': ["确认并投递邮件","Confirm and send email","確認してメールを送信"],
  'lookup': ["搜索主题、收件人或记录 ID","Search by subject, recipient or record ID","件名、宛先、記録IDで検索"],
  'statuses': ["全部投递状态","All delivery statuses","すべての配信状況"],
  'reported': ["服务商报告已投递 (delivered)","Provider reports delivery (delivered)","サービス側で配信済み（delivered）"],
  'queueFilter': ["队列中 (queued)","Queued","配信待ち（queued）"],
  'sendingFilter': ["发送中 (sending)","Sending","送信中（sending）"],
  'uncertainFilter': ["结果未知 (unknown)","Unknown result","結果不明（unknown）"],
  'errorFilter': ["发送失败 (failed)","Failed","送信失敗（failed）"],
  'rejectedFilter': ["永久拒收 (rejected)","Permanently rejected","恒久的な拒否（rejected）"],
  'channels': ["全部来源通道","All channels","すべての経路"],
  'transaction': ["自动事务邮件","Transactional email","自動送信メール"],
  'manual': ["管理员手动发送","Sent by admin","管理者による送信"],
  'support': ["客服回复","Support reply","サポート返信"],
  'refresh': ["刷新记录","Refresh records","記録を更新"],
  'empty': ["暂无符合权限范围的发信记录。","No delivery records available for your permissions.","権限の範囲内に送信記録はありません。"],
  'redacted': ["敏感码已脱敏","Sensitive codes redacted","機密コードはマスク済み"],
  'tickets': ["搜索客服来信主题、发件人或会话 ID","Search subject, sender or ticket ID","件名、送信者、チケットIDで検索"],
  'ticketStatuses': ["全部工单状态","All ticket statuses","すべての対応状況"],
  'unanswered': ["待处理 (open)","Open","未対応（open）"],
  'answered': ["已回复 (replied)","Replied","返信済み（replied）"],
  'done': ["已关闭 (closed)","Closed","対応完了（closed）"],
  'reload': ["刷新收件箱","Refresh inbox","受信箱を更新"],
  'noThreads': ["暂无发往 support@thewyj.uk 的入站会话。","No messages to support@thewyj.uk yet.","support@thewyj.uk 宛てのお問い合わせはありません。"],
  'choose': ["请在左侧选择一个客服邮件会话以查看往来详情并从正式域名人工回复。","Select a support ticket to see the conversation and reply from the official domain.","お問い合わせを選択すると、履歴を表示して公式ドメインから返信できます。"],
  'working': ["标记处理中","Mark in progress","対応中にする"],
  'close': ["关闭工单","Close ticket","対応を完了"],
  'reopen': ["重开","Reopen","再開"],
  'official': ["正式域名人工回复","Reply from the official domain","公式ドメインから返信"],
  'outside': ["外部或未验证邮箱发件人","External or unverified sender","外部またはメール未確認の送信者"],
  'delete': ["删除记录","Delete record","記録を削除"],
  'expand': ["展开历史引用原文","Show original quoted text","引用された原文を表示"],
  'apply': ["套用客服回复模板（可选，自动绑定当前会话编号与支持邮箱）","Apply a support reply template (ticket number and support address filled automatically)","返信テンプレートを適用（任意・チケット番号とサポートアドレスを自動入力）"],
  'free': ["-- 手动填写回复 --","-- Write a reply --","-- 手動で返信 --"],
  'strategy': ["发件身份策略","Sender policy","送信元の設定"],
  'replySubject': ["回复主题","Reply subject","返信の件名"],
  'replyBody': ["回复正文","Reply body","返信の本文"],
  'replyPlaceholder': ["请输入对用户的客服回复内容...","Write a support reply…","返信内容を入力…"],
  'checked': ["我已确认回复收件人、主题、引用线程和正式域名发信身份","I checked the recipient, subject, thread and official sender address.","宛先、件名、引用スレッド、公式ドメインの送信元を確認しました"],
  'auto': ["自动策略（当前已授权，使用 support@thewyj.uk）","Automatic (authorized, uses support@thewyj.uk)","自動（許可済み、support@thewyj.uk を使用）"],
  'autoFallback': ["自动策略（当前未授权 support@，安全降级 noreply@ + Reply-To）","Automatic (support@ unavailable, uses noreply@ with Reply-To)","自動（support@ 未許可、noreply@ と返信先を使用）"],
  'supportReady': ["support@thewyj.uk（已授权官方客服发件身份）","support@thewyj.uk (authorized support sender)","support@thewyj.uk（公式サポート・許可済み）"],
  'supportInvalid': ["support@thewyj.uk（发件身份尚未配置授权·请选自动策略或 noreply@）","support@thewyj.uk (not authorized, use automatic or noreply@)","support@thewyj.uk（未許可、自動または noreply@ を選択）"],
  'replyHint': ["发件身份已就绪：普通管理员与超级管理员均可在客服工单内使用经服务端校验的 support@thewyj.uk 或安全降级身份回复，并保留 In-Reply-To / References 线程引用。","Admins and super admins can reply to tickets using the verified support@thewyj.uk address or the fallback sender. In-Reply-To and References are preserved.","管理者と最高管理者は、サーバーで確認済みの support@thewyj.uk または代替の送信元から返信できます。In-Reply-To と References は維持されます。"],
  'replyDefault': ["提示：当前环境尚未启用 EMAIL_SUPPORT_SENDER_AUTHORIZED=true（非账户权限问题），使用自动策略将安全通过 noreply@thewyj.uk 回复并设定 Reply-To: support@thewyj.uk。","This environment lacks EMAIL_SUPPORT_SENDER_AUTHORIZED=true. Automatic replies use noreply@thewyj.uk with Reply-To: support@thewyj.uk regardless of account role.","環境に EMAIL_SUPPORT_SENDER_AUTHORIZED=true が未設定です。権限にかかわらず、自動選択では noreply@thewyj.uk から返信し、返信先を support@thewyj.uk に設定します。"],
  'replying': ["正在发送客服回复…","Sending reply…","返信を送信中…"],
  'submit': ["确认发送客服回复","Confirm and send reply","確認して返信"],
  'key': ["键名：","Key:","キー："],
  'builtIn': ["系统内置事务模板","Built-in transactional template","組み込みの自動送信テンプレート"],
  'notice': ["服务通知模板","Service notice template","サービス通知テンプレート"],
  'enable': ["启用","Enable","有効化"],
  'disable': ["停用","Disable","無効化"],
  'edit': ["新增或更新服务模板（超级管理员）","Create or update service template (super admins)","通知テンプレートの作成・更新（最高管理者）"],
  'templateKey': ["模板键名 (template_key)","Template key (template_key)","テンプレートキー（template_key）"],
  'templateName': ["模板名称","Template name","テンプレート名"],
  'maintenance': ["系统维护通知模板","Maintenance notification template","メンテナンス通知テンプレート"],
  'category': ["分类","Category","カテゴリ"],
  'templateSubject': ["主题模板","Subject template","件名テンプレート"],
  'maintenanceTitle': ["Aeris 服务维护通知","Aeris maintenance notice","Aerisメンテナンスのお知らせ"],
  'templateBody': ["正文模板","Body template","本文テンプレート"],
  'saveTemplate': ["保存模板","Save template","テンプレートを保存"],
  'access': ["普通管理员视图：可查看并套用现有已启用的客服与通知模板；新增或修改全局及系统模板仅限超级管理员。","Admins may view and use enabled support and notice templates. Only super admins can create or edit global and system templates.","管理者は有効なサポートと通知のテンプレートを表示・適用できます。全体およびシステムのテンプレートの作成・変更は最高管理者のみ可能です。"],
  'updateError': ["更新绑定失败","Could not update linked email","登録メールアドレスを更新できませんでした"],
  'testFailed': ["测试发信失败","Test email failed","テスト送信に失敗しました"],
  'filterError': ["筛选失败","Could not filter","絞り込みに失敗しました"],
  'searchError': ["搜索失败","Search failed","検索に失敗しました"],
  'draftError': ["草稿保存失败","Could not save draft","下書きを保存できませんでした"],
  'ready': ["已生成发送前预览，请核对有效人数后确认发送。","Preview ready. Check the recipient count before sending.","プレビューを作成しました。有効な宛先数を確認してから送信してください。"],
  'previewError': ["生成预览失败","Could not generate preview","プレビューを作成できませんでした"],
  'confirmRequired': ["请先勾选确认复选框再提交发送","Select the confirmation checkbox before sending.","送信前に確認欄にチェックを入れてください"],
  'refreshError': ["刷新失败","Refresh failed","更新に失敗しました"],
  'retryError': ["重试失败","Retry failed","再試行に失敗しました"],
  'loadError': ["加载失败","Could not load","読み込みに失敗しました"],
  'conversationError': ["加载会话失败","Could not load thread","スレッドを読み込めませんでした"],
  'ticketError': ["更新工单状态失败","Could not update ticket status","対応状況を更新できませんでした"],
  'replyCheck': ["发送客服回复前请勾选确认发件身份与引用线程","Confirm the sender and thread before sending your reply.","返信前に送信元と引用スレッドの確認欄にチェックを入れてください"],
  'replyError': ["发送客服回复失败","Could not send support reply","サポートの返信を送信できませんでした"],
  'saveError': ["保存模板失败","Could not save template","テンプレートを保存できませんでした"],
  'overview': ["邮件概览","Email overview","メール概要"],
  'compose': ["新建邮件","Compose","新規作成"],
  'history': ["已发送记录","Sent mail","送信履歴"],
  'inbox': ["客服邮件及回复","Support tickets","お問い合わせと返信"],
  'templates': ["模板管理","Templates","テンプレート管理"],
  'sections': ["邮件中心子模块","Email center sections","メールセンターのメニュー"],
  'rights': ["当前账户权限：","Account role: ","アカウントの権限："],
  'statusNote': ["投递状态说明：Cloudflare 返回","When Cloudflare returns","Cloudflare の応答が"],
  'statusBody': ["表示已接收进入异步投递队列，不等同于用户收件箱最终送达；OTP 与安全验证码日志均自动脱敏。","the email is queued for asynchronous delivery. Inbox delivery is unconfirmed. One-time passwords and security codes are automatically redacted in logs.","の場合、非同期配信の待ち行列に入った段階で、受信箱への到着は未確認です。ログのワンタイムパスワードと認証コードは自動でマスクされます。"],
  'routingNote': ["配置边界说明：发信能力由 Pages 环境管理；客服入站接收、Email Routing 规则与 Gmail 转发目标由独立 Email Worker（","Pages manages outgoing email. Incoming support mail, routing rules and Gmail forwarding are managed by a separate Email Worker (","送信はPagesで管理します。受信、ルーティングルール、Gmailの転送先は独立したEmail Worker（"],
  'routingState': ["）托管，当前入站观测状态为","). Observed inbound status:","）で管理します。受信状態："],
  'routingHint': ["（Pages 侧无法直接读取外部 Worker 私密转发地址时显示「未验证」，不代表缺失配置）。",". “Unverified” may simply mean Pages cannot read the Worker’s private forwarding address.","。「未確認」はPagesからWorkerの非公開の転送先を参照できない場合にも表示されます。設定漏れとは限りません。"],
  'allowed': ["白名单测试收件人：","Approved test recipients: ","テスト送信を許可した宛先："],
  'suspended': [" · 已封禁"," · Suspended","・利用停止中"],
  'selected': ["已选择收件人（{count} 名）：","Selected recipients ({count}): ","選択済みの宛先（{count}人）："],
  'excluded': ["人（剔除无效/重复/未验证 {count} 条）","(excluded as invalid, duplicate or unverified: {count})","人（無効・重複・未確認の{count}件を除外）"],
  'reason': ["已过滤收件人原因：","Reasons for exclusion: ","除外の理由："],
  'enter': ["：请先在下方输入界面显示的固定",". First enter the exact ","。まず画面に表示された"],
  'purpose': ["），该短语仅作防误触确认文本，","). This phrase only prevents accidental sending. It is ","）を入力してください。誤送信防止のための文字列です。"],
  'not': ["不是","not","次の情報とは異なります"],
  'challenge': ["超级管理员登录密码、Cloudflare API Token 或验证码；随后请在右侧使用您当前超级管理员登录密码完成服务端身份复核。"," your super admin password, Cloudflare API token or verification code. Then enter your current super admin password for server verification.","：最高管理者パスワード、Cloudflare APIトークン、認証コード。その後、現在の最高管理者パスワードでサーバーの本人確認を行ってください。"],
  'repeat': ["全站群发二次确认短语（照此输入：{phrase}）","Site-wide confirmation phrase (type {phrase})","一斉送信用の確認フレーズ（{phrase} と入力）"],
  'type': ["请输入界面显示的短语 {phrase}","Enter the displayed phrase {phrase}","表示されたフレーズ {phrase} を入力"],
  'batch': ["最近投递结果回执（批次 {batch}）","Latest delivery results (batch {batch})","最新の配信結果（バッチ {batch}）"],
  'total': ["总计：","Total: ","合計："],
  'received': ["服务商报告已投递（未确认收件箱）：","Provider reports delivery (inbox unconfirmed): ","配信済み（受信箱は未確認）："],
  'queuedCount': ["排队中：","Queued: ","配信待ち："],
  'suppressedCount': ["拒收/抑制：","Rejected or suppressed: ","拒否・抑止："],
  'failureCount': ["失败：","Failed: ","失敗："],
  'record': ["记录 ","Record ","記録 "],
  'error': ["错误 ","Error ","エラー "],
  'retry': ["安全重试","Retry safely","安全に再試行"],
  'matched': ["已绑定用户 ","Linked user: ","登録ユーザー："],
  'unmatched': [" · 未绑定用户"," · No linked user","・登録ユーザーなし"],
  'senderLabel': ["来信方：","Sender: ","送信者："],
  'thread': ["会话：","Ticket: ","チケット："],
  'linked': ["关联站内用户：","Linked user: ","関連ユーザー："],
  'outgoing': ["正式回复 · ","Support reply · ","公式返信・"],
  'incoming': ["用户来信 · ","Incoming · ","受信・"],
  'forward': ["Gmail 转发: ","Gmail forwarding: ","Gmailへの転送："],
  'categoryLabel': ["分类：","Category: ","カテゴリ："],
  'subjectLabel': ["主题模板：","Subject template: ","件名テンプレート："],
  'example': ["您好，\\n\\n请填写通知模板内容。","Hello,\\n\\nEnter your notification template.","こんにちは。\\n\\n通知テンプレートを入力してください。"],
  'updated': ["已更新用户 {user} 的绑定邮箱状态","Updated linked email status for {user}.","{user} のメール登録状態を更新しました"],
  'testResult': ["测试邮件状态：{status}（队列投递不等同最终送达）","Test email status: {status}. Queuing does not confirm delivery.","テスト送信の状態：{status}（配信待ちは到着を保証しません）"],
  'saved': ["草稿 {id} 已保存","Draft {id} saved.","下書き {id} を保存しました"],
  'sent': ["发送请求已执行：送达 {delivered}，排队 {queued}","Request processed. Reported delivered: {delivered}. Queued: {queued}.","送信依頼を処理しました。配信済み報告 {delivered} 件、配信待ち {queued} 件"],
  'retryResult': ["重试结果：{status}","Retry result: {status}","再試行結果：{status}"],
  'changed': ["工单状态已更新 ({status})","Ticket status updated ({status}).","対応状況を更新しました（{status}）"],
  'replyResult': ["客服回复状态：{status}","Reply status: {status}","返信状況：{status}"],
  'stored': ["模板 {key} 已保存","Template {key} saved.","テンプレート {key} を保存しました"],
};
const ui = (id, params) => id.startsWith('mail.')
  ? translate(mailCopy, id.slice(5), params) : commonText(id,params);
export function loginReasonLabel(reason) {
  return {
    success: ui('mail.login'),
    invalid_credentials: ui('error.invalid_credentials'),
    account_banned: ui('mail.banned'),
    login_rate_limited: ui('mail.limit'),
  }[reason] || reason || ui('mail.loginFailed');
}

export function loginLocationLabel(log, locale = displayLanguage()) {
  let country = String(log?.country || "").toUpperCase();
  if (/^[A-Z]{2}$/.test(country) && typeof Intl.DisplayNames === "function") {
    try {
      country = new Intl.DisplayNames([locale], { type: "region" }).of(country) || country;
    } catch (_) {
      // Older WebViews retain the ISO country code.
    }
  }
  return [...new Set([log?.city, log?.region, country].map((item) => String(item || "").trim()).filter(Boolean))].join(" / ") || ui('mail.network');
}

export function membershipDateValue(value, formatDate) {
  if (!value) return "";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "" : formatDate(parsed);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function deliveryStatusBadge(status) {
  const map = {
    sending: [ui('mail.sending'), "is-queued"],
    delivered: [ui('mail.accepted'), "is-success"],
    queued: [ui('mail.queued'), "is-queued"],
    failed: [ui('mail.failed'), "is-error"],
    rejected: [ui('mail.rejected'), "is-error"],
    suppressed: [ui('mail.suppressed'), "is-warn"],
    unknown: [ui('mail.uncertain'), "is-warn"],
  };
  const [label, cls] = map[String(status || "")] || [String(status || ui('mail.unknown')), "is-muted"];
  return `<span class="admin-email-badge ${cls}">${escapeHtml(label)}</span>`;
}

function inboundStatusBadge(status) {
  const map = {
    open: [ui('mail.open'), "is-warn"],
    replied: [ui('mail.replied'), "is-success"],
    pending: [ui('mail.pending'), "is-queued"],
    closed: [ui('mail.closed'), "is-muted"],
    archived: [ui('mail.archived'), "is-muted"],
  };
  const [label, cls] = map[String(status || "")] || [String(status || ui('mail.open')), "is-muted"];
  return `<span class="admin-email-badge ${cls}">${escapeHtml(label)}</span>`;
}

function securityStatusLabel(status) {
  const map = {
    ok: ui('mail.safe'),
    quarantined: ui('mail.quarantined'),
    auto_submitted: ui('mail.automatic'),
    rejected_invalid: ui('mail.invalid'),
    oversize_rejected: ui('mail.oversize'),
  };
  return map[String(status || "ok")] || String(status || "ok");
}

function formatTime(iso) {
  if (!iso) return "-";
  try {
    return formatDateTime(new Date(iso),{dateStyle:'short',timeStyle:'medium',hour12:false});
  } catch {
    return String(iso);
  }
}

function parseTimelineTimestamp(iso) {
  if (!iso) return 0;
  const ms = Date.parse(String(iso));
  return Number.isFinite(ms) ? ms : 0;
}

export function buildInboundTimeline(inboundMessages = [], outboundReplies = []) {
  const items = [];
  (Array.isArray(inboundMessages) ? inboundMessages : []).forEach((item, index) => {
    items.push({
      kind: "inbound",
      kindOrder: 0,
      index,
      timeMs: parseTimelineTimestamp(item?.received_at),
      item,
    });
  });
  (Array.isArray(outboundReplies) ? outboundReplies : []).forEach((item, index) => {
    items.push({
      kind: "outbound",
      kindOrder: 1,
      index,
      timeMs: parseTimelineTimestamp(item?.created_at || item?.sent_at),
      item,
    });
  });
  items.sort((a, b) => {
    if (a.timeMs !== b.timeMs) return a.timeMs - b.timeMs;
    if (a.kindOrder !== b.kindOrder) return a.kindOrder - b.kindOrder;
    return a.index - b.index;
  });
  return items;
}

export function splitQuotedEmailBody(rawText) {
  const normalized = String(rawText ?? "").replace(/\r\n?/g, "\n");
  if (!normalized.trim()) {
    return { mainText: normalized.trimEnd(), quotedText: "", hasQuote: false };
  }
  const lines = normalized.split("\n");
  let splitIndex = -1;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    const next = i + 1 < lines.length ? lines[i + 1].trim() : "";
    const next2 = i + 2 < lines.length ? lines[i + 2].trim() : "";
    if (!line) continue;

    const isZhAttribution =
      /^.{1,160}(?:于|於)\s*\d{4}\s*年.{0,80}(?:写道|寫道)[:：]\s*$/.test(line)
      || (/^.{1,160}(?:于|於)\s*\d{4}\s*年.{0,80}$/.test(line) && /^.{0,80}(?:写道|寫道)[:：]\s*$/.test(next))
      || /^在\s*\d{4}.{0,120}(?:写道|寫道)[:：]\s*$/.test(line);

    const isEnAttribution =
      /^On\s+.{4,180}\bwrote:\s*$/i.test(line)
      || (/^On\s+(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun|\d{4}|.{0,80}<[^>]+>|.{0,80}\d{1,2}:\d{2}).{0,180}$/i.test(line)
        && /^.{0,120}\bwrote:\s*$/i.test(next));

    const isDividerHeader =
      /^-{2,}\s*(?:Original Message|Forwarded message|原始邮件|转发的邮件)\s*-{2,}\s*$/i.test(line)
      || (/^_{10,}\s*$/.test(line) && /^(?:From|Sent|Date|发件人|发送时间|日期)\s*[:：]/i.test(next || next2))
      || (/^(?:From|发件人)\s*[:：]\s*.+$/i.test(line) && /^(?:Sent|Date|发送时间|日期)\s*[:：]\s*.+$/i.test(next || next2));

    if (isZhAttribution || isEnAttribution || isDividerHeader) {
      if (!lines.slice(0, i).join("\n").trim()) {
        return { mainText: normalized.trimEnd(), quotedText: "", hasQuote: false };
      }
      splitIndex = i;
      break;
    }
  }

  if (splitIndex < 0) {
    let trailingQuoteStart = -1;
    for (let i = lines.length - 1; i >= 1; i -= 1) {
      const trimmed = lines[i].trim();
      if (!trimmed) continue;
      if (/^>/.test(trimmed)) {
        trailingQuoteStart = i;
      } else {
        break;
      }
    }
    if (trailingQuoteStart > 0 && lines.slice(0, trailingQuoteStart).join("\n").trim()) {
      splitIndex = trailingQuoteStart;
    }
  }

  if (splitIndex > 0) {
    const mainText = lines.slice(0, splitIndex).join("\n").trimEnd();
    const quotedText = lines.slice(splitIndex).join("\n").trim();
    if (mainText.trim() && quotedText) {
      return { mainText, quotedText, hasQuote: true };
    }
  }

  return { mainText: normalized.trimEnd(), quotedText: "", hasQuote: false };
}

export function createAdminEmailCenter({ root, apiGet, apiPost, getAccount }) {
  if (!root) return null;

  const state = {
    tab: "overview",
    overview: null,
    recipients: [],
    recipientSearch: "",
    recipientFilter: "verified",
    selectedRecipients: new Map(),
    targetMode: "single",
    senderKind: "noreply",
    composeTemplateKey: "",
    subject: "",
    body: "",
    draftId: "",
    preview: null,
    sendResult: null,
    deliveries: [],
    deliveryStatusFilter: "",
    deliveryChannelFilter: "",
    deliverySearch: "",
    inboundThreads: [],
    inboundStatusFilter: "",
    inboundSearch: "",
    activeThreadDetail: null,
    replyTemplateKey: "",
    replySubject: "",
    replyBody: "",
    replyFromMode: "auto",
    replyPreviewConfirmed: false,
    replyRequestKey: "",
    submittingSend: false,
    submittingReply: false,
    templates: [],
    message: "",
    error: "",
    busy: false,
  };

  function generateClientKey() {
    if (typeof crypto?.randomUUID === "function") {
      return crypto.randomUUID().replace(/-/g, "").slice(0, 24);
    }
    return `rk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }

  function ensureReplyRequestKey() {
    if (!state.replyRequestKey) state.replyRequestKey = generateClientKey();
    return state.replyRequestKey;
  }

  function currentActor() {
    const client = getAccount?.();
    const server = state.overview?.status?.actor;
    if (server && (!client || !client.id || server.user_id === client.id)) {
      return server;
    }
    return client || null;
  }

  function isSuperAdmin() {
    const actor = currentActor();
    return Boolean(actor?.is_super_admin || actor?.role === "super_admin");
  }

  function supportSenderAuthorized() {
    return Boolean(state.overview?.status?.support_sender_authorized);
  }

  function setFeedback({ message = "", error = "" }) {
    state.message = message;
    state.error = error;
    const msgEl = root.querySelector("#adminEmailCenterStatus");
    const errEl = root.querySelector("#adminEmailCenterError");
    if (msgEl) msgEl.textContent = message;
    if (errEl) errEl.textContent = error;
  }

  async function loadOverview() {
    const data = await apiGet("/api/admin/email/overview");
    state.overview = data;
  }

  async function loadRecipients() {
    const qs = new URLSearchParams({
      q: state.recipientSearch,
      verified: state.recipientFilter,
      limit: "40",
    });
    const data = await apiGet(`/api/admin/email/recipients?${qs.toString()}`);
    state.recipients = Array.isArray(data.recipients) ? data.recipients : [];
  }

  async function loadDeliveries() {
    const qs = new URLSearchParams({
      status: state.deliveryStatusFilter,
      channel: state.deliveryChannelFilter,
      q: state.deliverySearch,
      limit: "40",
    });
    const data = await apiGet(`/api/admin/email/deliveries?${qs.toString()}`);
    state.deliveries = Array.isArray(data.deliveries) ? data.deliveries : [];
  }

  async function loadInboundList() {
    const qs = new URLSearchParams({
      status: state.inboundStatusFilter,
      q: state.inboundSearch,
      limit: "40",
    });
    const data = await apiGet(`/api/admin/email/inbound?${qs.toString()}`);
    state.inboundThreads = Array.isArray(data.threads) ? data.threads : [];
  }

  async function loadInboundThread(threadId) {
    if (!threadId) return;
    const data = await apiGet(`/api/admin/email/inbound?thread_id=${encodeURIComponent(threadId)}`);
    state.activeThreadDetail = data;
    state.replyTemplateKey = "";
    state.replyRequestKey = "";
    state.replySubject = data?.thread?.normalized_subject
      ? `Re: ${data.thread.normalized_subject}`
      : "Re: Aeris 客服回复";
    state.replyPreviewConfirmed = false;
  }

  async function loadTemplates() {
    const data = await apiGet("/api/admin/email/templates");
    state.templates = Array.isArray(data.templates) ? data.templates : [];
  }

  async function refreshCurrentTab() {
    state.busy = true;
    setFeedback({ message: "", error: "" });
    const client = getAccount?.();
    const serverUserId = state.overview?.status?.actor?.user_id;
    const needOverview = !state.overview || (client?.id && serverUserId && client.id !== serverUserId);
    try {
      if (state.tab === "overview") {
        await loadOverview();
      } else if (state.tab === "compose") {
        await Promise.all([
          needOverview ? loadOverview() : Promise.resolve(),
          loadRecipients(),
          state.templates.length ? Promise.resolve() : loadTemplates(),
        ]);
      } else if (state.tab === "deliveries") {
        await Promise.all([
          needOverview ? loadOverview() : Promise.resolve(),
          loadDeliveries(),
        ]);
      } else if (state.tab === "inbound") {
        await Promise.all([
          needOverview ? loadOverview() : Promise.resolve(),
          loadInboundList(),
          state.templates.length ? Promise.resolve() : loadTemplates(),
        ]);
        if (state.activeThreadDetail?.thread?.thread_id) {
          await loadInboundThread(state.activeThreadDetail.thread.thread_id);
        }
      } else if (state.tab === "templates") {
        await Promise.all([
          needOverview ? loadOverview() : Promise.resolve(),
          loadTemplates(),
        ]);
      }
    } catch (err) {
      state.error = err?.message || ui('mail.load');
    } finally {
      state.busy = false;
      render();
    }
  }

  function normalizeEditorTemplateText(value) {
    return String(value ?? "")
      .replace(/\\r\\n/g, "\n")
      .replace(/\\n/g, "\n")
      .replace(/\r\n/g, "\n");
  }

  function renderOverview() {
    const st = state.overview?.status || {};
    const stats = state.overview?.stats || {};
    const superAdmin = isSuperAdmin();
    const inboundSummary = st.inbound_forwarding_summary
      || (st.inbound_forwarding_configured === true
        ? ui('mail.retained')
        : st.inbound_forwarding_configured === false
          ? ui('mail.unverified')
          : ui('mail.external'));
    return `
      <div class="admin-email-section">
        <div class="admin-email-stats-grid">
          <div class="admin-email-stat-card"><span>${escapeHtml(ui('mail.toggle'))}</span><strong>${st.email_sending_enabled ? ui('mail.enabled') : ui('mail.closed')}</strong></div>
          <div class="admin-email-stat-card"><span>${escapeHtml(ui('mail.transport'))}</span><strong>${escapeHtml(st.transport || "unconfigured")}</strong></div>
          <div class="admin-email-stat-card"><span>${escapeHtml(ui('mail.permission'))}</span><strong>${st.support_sender_authorized ? ui('mail.authorized') : ui('mail.fallback')}</strong></div>
          <div class="admin-email-stat-card"><span>${escapeHtml(ui('mail.routing'))}</span><strong>${escapeHtml(inboundSummary)}</strong></div>
        </div>
        <div class="admin-email-stats-grid">
          <div class="admin-email-stat-card"><span>${escapeHtml(ui('mail.delivered'))}</span><strong>${Number(stats.delivered || 0)}</strong></div>
          <div class="admin-email-stat-card"><span>${escapeHtml(ui('mail.queue'))}</span><strong>${Number(stats.queued || 0)}</strong></div>
          <div class="admin-email-stat-card"><span>${escapeHtml(ui('mail.failures'))}</span><strong>${Number(stats.failed || 0)} / ${Number(stats.rejected || 0)}</strong></div>
          <div class="admin-email-stat-card"><span>${escapeHtml(ui('mail.threads'))}</span><strong>${Number(stats.inbound_open_threads || 0)} / ${Number(stats.inbound_threads_total || 0)}</strong></div>
        </div>
        <div class="admin-email-alert ${st.support_sender_authorized ? "" : "is-warn"}">
          <strong>${escapeHtml(ui('mail.rights'))}${superAdmin ? ui('mail.owner') : ui('mail.admin')}</strong> ·
          ${st.support_sender_authorized
            ? (superAdmin
              ? ui('mail.full')
              : ui('mail.limited'))
            : ui('mail.environment')}
        </div>
        <p class="meta-line">${escapeHtml(ui('mail.statusNote'))} <code>queued</code> ${escapeHtml(ui('mail.statusBody'))}</p>
        <p class="meta-line">${escapeHtml(ui('mail.routingNote'))}<code>thewyj-support-inbound</code>${escapeHtml(ui('mail.routingState'))} <code>${escapeHtml(st.inbound_routing_state || "unverified")}</code> / <code>${escapeHtml(st.inbound_forwarding_state || "unverified")}</code>${escapeHtml(ui('mail.routingHint'))}</p>
        ${superAdmin ? `
          <div class="admin-email-dual-cards">
            <div class="admin-email-card">
              <h3>${escapeHtml(ui('mail.manage'))}</h3>
              <p class="meta-line">${escapeHtml(ui('mail.security'))}</p>
              <div class="admin-email-form-grid">
                <label class="field-label"><span>${escapeHtml(ui('mail.user'))}</span><input id="adminEmailBindUserId" placeholder="user_..." /></label>
                <label class="field-label"><span>${escapeHtml(ui('mail.email'))}</span><input id="adminEmailBindAddress" type="email" placeholder="name@example.com" /></label>
                <label class="admin-checkbox"><input id="adminEmailBindVerified" type="checkbox" checked /> ${escapeHtml(ui('mail.verify'))}</label>
              </div>
              <div class="action-row"><button class="primary" id="adminEmailBindSaveBtn" type="button">${escapeHtml(ui('mail.save'))}</button></div>
            </div>
            <div class="admin-email-card">
              <h3>${escapeHtml(ui('mail.testSend'))}</h3>
              <p class="meta-line">${escapeHtml(ui('mail.allowed'))}${escapeHtml((st.test_recipients || []).join(", ") || ui('mail.allow'))}</p>
              <div class="admin-email-form-grid">
                <label class="field-label"><span>${escapeHtml(ui('mail.testAddress'))}</span><input id="adminEmailTestRecipient" type="email" value="${escapeHtml((st.test_recipients || [])[0] || "")}" placeholder="support@thewyj.uk" /></label>
                <label class="field-label"><span>${escapeHtml(ui('mail.testSubject'))}</span><input id="adminEmailTestSubject" value="Aeris Cloudflare Email 连通性测试" /></label>
              </div>
              <div class="action-row"><button id="adminEmailTestSendBtn" type="button">${escapeHtml(ui('mail.test'))}</button></div>
            </div>
          </div>
        ` : `<p class="meta-line">${escapeHtml(ui('mail.role'))}</p>`}
      </div>
    `;
  }

  function renderCompose() {
    const superAdmin = isSuperAdmin();
    const supportAuthorized = supportSenderAuthorized();
    const supportAllowed = Boolean(supportAuthorized && superAdmin);
    if (!supportAllowed && state.senderKind === "support") {
      state.senderKind = "noreply";
    }
    const senderEmail = state.senderKind === "support" && supportAllowed ? "support@thewyj.uk" : "noreply@thewyj.uk";
    const supportOptionLabel = !superAdmin
      ? ui('mail.restrictedSender')
      : supportAuthorized
        ? ui('mail.supportSender')
        : ui('mail.noSender');
    const senderHelpText = !superAdmin
      ? ui('mail.adminCompose')
      : supportAuthorized
        ? ui('mail.canChoose')
        : ui('mail.noChoice');
    const selectedList = Array.from(state.selectedRecipients.values());
    const serviceTemplates = state.templates.filter((t) => t.enabled !== 0 && String(t.category || "") === "admin_service");

    return `
      <div class="admin-email-section">
        <div class="admin-email-card">
          <h3>${escapeHtml(ui('mail.step1'))}</h3>
          <div class="admin-email-form-grid">
            <label class="field-label">
              <span>${escapeHtml(ui('mail.sender'))}</span>
              <select id="adminEmailSenderKind">
                <option value="noreply" ${state.senderKind === "noreply" ? "selected" : ""}>${escapeHtml(ui('mail.default'))}</option>
                <option value="support" ${state.senderKind === "support" ? "selected" : ""} ${supportAllowed ? "" : "disabled"}>${escapeHtml(supportOptionLabel)}</option>
              </select>
            </label>
            <label class="field-label">
              <span>${escapeHtml(ui('mail.audience'))}</span>
              <select id="adminEmailTargetMode">
                <option value="single" ${state.targetMode === "single" ? "selected" : ""}>${escapeHtml(ui('mail.single'))}</option>
                <option value="multiple" ${state.targetMode === "multiple" ? "selected" : ""}>${escapeHtml(ui('mail.multi'))}</option>
                ${superAdmin ? `<option value="all_verified" ${state.targetMode === "all_verified" ? "selected" : ""}>${escapeHtml(ui('mail.all'))}</option>` : ""}
              </select>
            </label>
          </div>
          <p class="meta-line">${escapeHtml(ui('mail.from'))}<strong>${escapeHtml(senderEmail)}</strong> ${escapeHtml(ui('mail.reply'))}<strong>support@thewyj.uk</strong></p>
          <p class="meta-line">${escapeHtml(senderHelpText)}</p>
          ${state.targetMode === "all_verified" ? `
            <div class="admin-email-alert is-warn">${escapeHtml(ui('mail.danger'))}</div>
          ` : `
            <div class="admin-email-recipient-picker">
              <div class="admin-toolbar">
                <input id="adminEmailRecipientSearchInput" type="search" value="${escapeHtml(state.recipientSearch)}" placeholder="${escapeHtml(ui('mail.search'))}" />
                <select id="adminEmailRecipientFilter">
                  <option value="verified" ${state.recipientFilter === "verified" ? "selected" : ""}>${escapeHtml(ui('mail.onlyVerified'))}</option>
                  <option value="all" ${state.recipientFilter === "all" ? "selected" : ""}>${escapeHtml(ui('mail.everyone'))}</option>
                  <option value="unverified" ${state.recipientFilter === "unverified" ? "selected" : ""}>${escapeHtml(ui('mail.unverifiedEmail'))}</option>
                  <option value="unbound" ${state.recipientFilter === "unbound" ? "selected" : ""}>${escapeHtml(ui('mail.noEmail'))}</option>
                </select>
                <button id="adminEmailRecipientRefreshBtn" type="button">${escapeHtml(ui('mail.filter'))}</button>
              </div>
              <div class="admin-email-recipient-grid" id="adminEmailRecipientList">
                ${state.recipients.length === 0 ? `<p class="meta-line">${escapeHtml(ui('mail.none'))}</p>` : state.recipients.map((user) => {
                  const checked = state.selectedRecipients.has(user.user_id);
                  const selectable = Boolean(user.verified && !user.banned);
                  const emailLabel = user.has_email ? escapeHtml(user.email || user.email_masked) : ui('mail.noEmail');
                  return `
                    <label class="admin-email-recipient-item ${checked ? "is-selected" : ""} ${selectable ? "" : "is-disabled"}">
                      <input type="checkbox" data-select-recipient="${escapeHtml(user.user_id)}" ${checked ? "checked" : ""} ${selectable ? "" : "disabled"} />
                      <span>
                        <strong>${escapeHtml(user.username)}</strong>
                        <small>${emailLabel} · ${user.verified ? ui('mail.verified') : user.has_email ? ui('mail.blocked') : ui('mail.unlinked')}${user.banned ? ui('mail.suspended') : ""}</small>
                      </span>
                    </label>
                  `;
                }).join("")}
              </div>
              <p class="meta-line">${escapeHtml(ui('mail.selected', {count:selectedList.length}))}${selectedList.map((u) => escapeHtml(u.username)).join("、") || ui('mail.notSelected')}</p>
            </div>
          `}
        </div>

        <div class="admin-email-card">
          <h3>${escapeHtml(ui('mail.step2'))}</h3>
          <div class="admin-email-form-grid">
            <label class="field-label">
              <span>${escapeHtml(ui('mail.useTemplate'))}</span>
              <select id="adminEmailTemplateFill">
                <option value="">${escapeHtml(ui('mail.custom'))}</option>
                ${serviceTemplates.map((t) => `<option value="${escapeHtml(t.template_key)}" ${state.composeTemplateKey === t.template_key ? "selected" : ""}>${escapeHtml(t.title)} (${escapeHtml(t.template_key)})</option>`).join("")}
              </select>
            </label>
            <label class="field-label">
              <span>${escapeHtml(ui('mail.subject'))}</span>
              <input id="adminEmailSubjectInput" maxlength="180" value="${escapeHtml(state.subject)}" placeholder="${escapeHtml(ui('mail.short'))}" />
            </label>
          </div>
          <label class="field-label">
            <span>${escapeHtml(ui('mail.body'))}</span>
            <textarea id="adminEmailBodyInput" rows="6" maxlength="20000" placeholder="${escapeHtml(ui('mail.content'))}">${escapeHtml(state.body)}</textarea>
          </label>
          <div class="action-row">
            <button id="adminEmailSaveDraftBtn" type="button">${escapeHtml(ui('mail.draft'))}</button>
            <button class="primary" id="adminEmailPreviewBtn" type="button">${escapeHtml(ui('mail.preview'))}</button>
          </div>
        </div>

        ${state.preview ? `
          <div class="admin-email-card admin-email-preview-box" id="adminEmailPreviewCard">
            <h3>${escapeHtml(ui('mail.step3'))}</h3>
            <dl class="admin-email-meta-dl">
              <dt>${escapeHtml(ui('mail.sender'))}</dt><dd>${escapeHtml(state.preview.from_email)} (${escapeHtml(state.preview.from_name || "Aeris")})</dd>
              <dt>Reply-To</dt><dd>${escapeHtml(state.preview.reply_to)}</dd>
              <dt>${escapeHtml(ui('mail.eligible'))}</dt><dd><strong>${Number(state.preview.effective_recipient_count || 0)}</strong> ${escapeHtml(ui('mail.excluded', {count:Number(state.preview.excluded_count || 0)}))}</dd>
              <dt>${escapeHtml(ui('mail.recipients'))}</dt><dd>${(state.preview.recipients_preview || []).map((r) => `${escapeHtml(r.username)} (${escapeHtml(r.email_masked)})`).join("、") || "-"}</dd>
              <dt>${escapeHtml(ui('mail.subject'))}</dt><dd>${escapeHtml(state.preview.subject)}</dd>
            </dl>
            <div class="admin-email-body-preview" style="white-space: pre-wrap;">${escapeHtml(state.preview.body).replace(/\n/g, "<br>")}</div>
            ${state.preview.excluded_recipients?.length ? `<p class="meta-line">${escapeHtml(ui('mail.reason'))}${state.preview.excluded_recipients.map((e) => `${escapeHtml(e.username || e.user_id)}:${escapeHtml(e.reason)}`).join(", ")}</p>` : ""}
            <label class="admin-checkbox"><input id="adminEmailConfirmCheckbox" type="checkbox" /> ${escapeHtml(ui('mail.confirm'))}</label>
            ${state.preview.high_risk_all_verified ? `
              <div class="admin-email-alert is-warn">
                <strong>${escapeHtml(ui('mail.review'))}</strong>${escapeHtml(ui('mail.enter'))}<strong>${escapeHtml(ui('mail.phrase'))}</strong>${displayLanguage()==='en'?' (':'（'}<code>${escapeHtml(state.preview.confirm_phrase_required || "CONFIRM-ALL-VERIFIED")}</code>${escapeHtml(ui('mail.purpose'))}<strong>${escapeHtml(ui('mail.not'))}</strong>${escapeHtml(ui('mail.challenge'))}
              </div>
              <div class="admin-email-form-grid">
                <label class="field-label"><span>${escapeHtml(ui('mail.repeat', {phrase:state.preview.confirm_phrase_required || "CONFIRM-ALL-VERIFIED"}))}</span><input id="adminEmailConfirmPhrase" autocomplete="off" placeholder="${escapeHtml(ui('mail.type', {phrase:state.preview.confirm_phrase_required || "CONFIRM-ALL-VERIFIED"}))}" /></label>
                <label class="field-label"><span>${escapeHtml(ui('mail.checkPassword'))}</span><input id="adminEmailAdminPassword" type="password" autocomplete="current-password" placeholder="${escapeHtml(ui('mail.enterPassword'))}" /></label>
              </div>
            ` : ""}
            <div class="action-row"><button class="primary" id="adminEmailConfirmSendBtn" type="button" ${state.submittingSend ? "disabled" : ""}>${state.submittingSend ? ui('mail.submitting') : ui('mail.send')}</button></div>
          </div>
        ` : ""}

        ${state.sendResult ? `
          <div class="admin-email-card">
            <h3>${escapeHtml(ui('mail.batch', {batch:state.sendResult.batch_id || "-"}))}</h3>
            <p class="meta-line">${escapeHtml(ui('mail.total'))}${Number(state.sendResult.summary?.total || 0)} · ${escapeHtml(ui('mail.received'))}${Number(state.sendResult.summary?.delivered || 0)} · ${escapeHtml(ui('mail.queuedCount'))}${Number(state.sendResult.summary?.queued || 0)} · ${escapeHtml(ui('mail.suppressedCount'))}${Number(state.sendResult.summary?.rejected || 0) + Number(state.sendResult.summary?.suppressed || 0)} · ${escapeHtml(ui('mail.failureCount'))}${Number(state.sendResult.summary?.failed || 0)}</p>
            <div class="admin-email-card-list">
              ${(state.sendResult.results || []).map((r) => `
                <div class="admin-email-row-item">
                  <span><strong>${escapeHtml(r.username || r.user_id)}</strong> (${escapeHtml(r.recipient_masked)})</span>
                  <span>${deliveryStatusBadge(r.delivery_status)} ${r.error_message ? `<small>${escapeHtml(r.error_message)}</small>` : ""}</span>
                </div>
              `).join("")}
            </div>
          </div>
        ` : ""}
      </div>
    `;
  }

  function renderDeliveries() {
    return `
      <div class="admin-email-section">
        <div class="admin-toolbar">
          <input id="adminEmailDeliverySearch" type="search" value="${escapeHtml(state.deliverySearch)}" placeholder="${escapeHtml(ui('mail.lookup'))}" />
          <select id="adminEmailDeliveryStatusFilter">
            <option value="">${escapeHtml(ui('mail.statuses'))}</option>
            <option value="delivered" ${state.deliveryStatusFilter === "delivered" ? "selected" : ""}>${escapeHtml(ui('mail.reported'))}</option>
            <option value="queued" ${state.deliveryStatusFilter === "queued" ? "selected" : ""}>${escapeHtml(ui('mail.queueFilter'))}</option>
            <option value="sending" ${state.deliveryStatusFilter === "sending" ? "selected" : ""}>${escapeHtml(ui('mail.sendingFilter'))}</option>
            <option value="unknown" ${state.deliveryStatusFilter === "unknown" ? "selected" : ""}>${escapeHtml(ui('mail.uncertainFilter'))}</option>
            <option value="failed" ${state.deliveryStatusFilter === "failed" ? "selected" : ""}>${escapeHtml(ui('mail.errorFilter'))}</option>
            <option value="rejected" ${state.deliveryStatusFilter === "rejected" ? "selected" : ""}>${escapeHtml(ui('mail.rejectedFilter'))}</option>
          </select>
          <select id="adminEmailDeliveryChannelFilter">
            <option value="">${escapeHtml(ui('mail.channels'))}</option>
            <option value="transactional" ${state.deliveryChannelFilter === "transactional" ? "selected" : ""}>${escapeHtml(ui('mail.transaction'))}</option>
            <option value="admin_manual" ${state.deliveryChannelFilter === "admin_manual" ? "selected" : ""}>${escapeHtml(ui('mail.manual'))}</option>
            <option value="support_reply" ${state.deliveryChannelFilter === "support_reply" ? "selected" : ""}>${escapeHtml(ui('mail.support'))}</option>
          </select>
          <button id="adminEmailDeliveryRefreshBtn" type="button">${escapeHtml(ui('mail.refresh'))}</button>
        </div>
        <div class="admin-email-card-list">
          ${state.deliveries.length === 0 ? `<p class="meta-line">${escapeHtml(ui('mail.empty'))}</p>` : state.deliveries.map((d) => `
            <article class="admin-email-card">
              <header class="admin-email-card-header">
                <div>
                  <strong>${escapeHtml(d.subject)}</strong>
                  <p class="meta-line">${escapeHtml(d.kind)} · ${escapeHtml(d.channel)} · ${escapeHtml(d.from_email)} → ${escapeHtml(d.recipient_email || d.recipient_masked)} ${d.body_redacted ? `<span class="admin-email-badge is-muted">${escapeHtml(ui('mail.redacted'))}</span>` : ""}</p>
                </div>
                <div>${deliveryStatusBadge(d.delivery_status)}</div>
              </header>
              <p class="admin-email-excerpt">${escapeHtml(d.body_preview)}</p>
              <footer class="admin-email-card-footer">
                <small>${escapeHtml(ui('mail.record'))}${escapeHtml(d.delivery_id)} · ${escapeHtml(formatTime(d.created_at))}${d.error_message ? ` · ${escapeHtml(ui('mail.error'))}[${escapeHtml(d.error_code || "err")}]: ${escapeHtml(d.error_message)}` : ""}</small>
                ${d.retryable ? `<button data-retry-delivery="${escapeHtml(d.delivery_id)}" type="button">${escapeHtml(ui('mail.retry'))} (${Number(d.retry_count)}/${Number(d.max_retries)})</button>` : ""}
              </footer>
            </article>
          `).join("")}
        </div>
      </div>
    `;
  }

  function renderInbound() {
    const detail = state.activeThreadDetail;
    const thread = detail?.thread;
    return `
      <div class="admin-email-section">
        <div class="admin-toolbar">
          <input id="adminEmailInboundSearch" type="search" value="${escapeHtml(state.inboundSearch)}" placeholder="${escapeHtml(ui('mail.tickets'))}" />
          <select id="adminEmailInboundStatusFilter">
            <option value="">${escapeHtml(ui('mail.ticketStatuses'))}</option>
            <option value="open" ${state.inboundStatusFilter === "open" ? "selected" : ""}>${escapeHtml(ui('mail.unanswered'))}</option>
            <option value="replied" ${state.inboundStatusFilter === "replied" ? "selected" : ""}>${escapeHtml(ui('mail.answered'))}</option>
            <option value="closed" ${state.inboundStatusFilter === "closed" ? "selected" : ""}>${escapeHtml(ui('mail.done'))}</option>
          </select>
          <button id="adminEmailInboundRefreshBtn" type="button">${escapeHtml(ui('mail.reload'))}</button>
        </div>
        <div class="admin-email-inbound-layout">
          <div class="admin-email-thread-list">
            ${state.inboundThreads.length === 0 ? `<p class="meta-line">${escapeHtml(ui('mail.noThreads'))}</p>` : state.inboundThreads.map((t) => `
              <button class="admin-email-thread-item ${thread?.thread_id === t.thread_id ? "active" : ""}" data-open-thread="${escapeHtml(t.thread_id)}" type="button">
                <div class="admin-email-thread-top">
                  <strong>${escapeHtml(t.original_subject)}</strong>
                  ${inboundStatusBadge(t.status)}
                </div>
                <small>${escapeHtml(t.sender_email)}${t.matched_username ? ` · ${escapeHtml(ui('mail.matched'))}${escapeHtml(t.matched_username)}` : ui('mail.unmatched')} · ${escapeHtml(formatTime(t.last_message_at))}</small>
              </button>
            `).join("")}
          </div>
          <div class="admin-email-thread-detail">
            ${!thread ? `<p class="meta-line">${escapeHtml(ui('mail.choose'))}</p>` : `
              <div class="admin-email-card">
                <header class="admin-email-card-header">
                  <div>
                    <h3>${escapeHtml(thread.original_subject)}</h3>
                    <p class="meta-line">${escapeHtml(ui('mail.senderLabel'))}${escapeHtml(thread.sender_email)} · ${escapeHtml(ui('mail.thread'))}${escapeHtml(thread.thread_id)} · ${thread.matched_username ? `${escapeHtml(ui('mail.linked'))}${escapeHtml(thread.matched_username)}` : ui('mail.outside')}</p>
                  </div>
                  <div class="action-row">
                    ${inboundStatusBadge(thread.status)}
                    <button data-thread-status="pending" data-thread-id="${escapeHtml(thread.thread_id)}" type="button">${escapeHtml(ui('mail.working'))}</button>
                    <button data-thread-status="closed" data-thread-id="${escapeHtml(thread.thread_id)}" type="button">${escapeHtml(ui('mail.close'))}</button>
                    <button data-thread-status="open" data-thread-id="${escapeHtml(thread.thread_id)}" type="button">${escapeHtml(ui('mail.reopen'))}</button>
                    ${isSuperAdmin() ? `<button data-thread-status="delete" data-thread-id="${escapeHtml(thread.thread_id)}" type="button">${escapeHtml(ui('mail.delete'))}</button>` : ""}
                  </div>
                </header>
                <div class="admin-email-timeline">
                  ${buildInboundTimeline(detail.inbound_messages, detail.outbound_replies).map((entry) => {
                    if (entry.kind === "outbound") {
                      const r = entry.item;
                      return `
                    <div class="admin-email-msg is-outbound">
                      <div class="admin-email-msg-meta">
                        <strong>${escapeHtml(ui('mail.outgoing'))}${escapeHtml(r.from_email)} (Reply-To: ${escapeHtml(r.reply_to || "support@thewyj.uk")})</strong>
                        <span>${deliveryStatusBadge(r.status)} · ${escapeHtml(formatTime(r.created_at || r.sent_at))}</span>
                      </div>
                      <pre class="admin-email-pre">${escapeHtml(r.body_preview)}</pre>
                    </div>`;
                    }
                    const m = entry.item;
                    const parsedBody = splitQuotedEmailBody(m.text_excerpt);
                    return `
                    <div class="admin-email-msg is-inbound">
                      <div class="admin-email-msg-meta">
                        <strong>${escapeHtml(ui('mail.incoming'))}${escapeHtml(m.sender_email)}</strong>
                        <span>${escapeHtml(securityStatusLabel(m.security_status))} · ${escapeHtml(ui('mail.forward'))}${escapeHtml(m.forward_status)}${m.forward_error ? ` (${escapeHtml(m.forward_error)})` : ""} · ${escapeHtml(formatTime(m.received_at))}</span>
                      </div>
                      <pre class="admin-email-pre">${escapeHtml(parsedBody.mainText)}</pre>
                      ${parsedBody.hasQuote ? `
                      <details class="admin-email-quote">
                        <summary>${escapeHtml(ui('mail.expand'))}</summary>
                        <pre class="admin-email-pre admin-email-pre-quoted">${escapeHtml(parsedBody.quotedText)}</pre>
                      </details>` : ""}
                    </div>`;
                  }).join("")}
                </div>
                <div class="admin-email-reply-box">
                  <h4>${escapeHtml(ui('mail.official'))}</h4>
                  ${(() => {
                    const supportTemplates = state.templates.filter((t) => t.enabled !== 0 && String(t.category || "") === "support_reply");
                    return supportTemplates.length ? `
                      <label class="field-label">
                        <span>${escapeHtml(ui('mail.apply'))}</span>
                        <select id="adminEmailReplyTemplateFill">
                          <option value="">${escapeHtml(ui('mail.free'))}</option>
                          ${supportTemplates.map((t) => `<option value="${escapeHtml(t.template_key)}" ${state.replyTemplateKey === t.template_key ? "selected" : ""}>${escapeHtml(t.title)} (${escapeHtml(t.template_key)})</option>`).join("")}
                        </select>
                      </label>
                    ` : "";
                  })()}
                  ${(() => {
                    const supportAuthorized = supportSenderAuthorized();
                    if (!supportAuthorized && state.replyFromMode === "support") {
                      state.replyFromMode = "auto";
                    }
                    return `
                  <div class="admin-email-form-grid">
                    <label class="field-label">
                      <span>${escapeHtml(ui('mail.strategy'))}</span>
                      <select id="adminEmailReplyFromMode">
                        <option value="auto" ${state.replyFromMode === "auto" ? "selected" : ""}>${supportAuthorized ? ui('mail.auto') : ui('mail.autoFallback')}</option>
                        <option value="noreply" ${state.replyFromMode === "noreply" ? "selected" : ""}>noreply@thewyj.uk（Reply-To: support@thewyj.uk）</option>
                        <option value="support" ${state.replyFromMode === "support" ? "selected" : ""} ${supportAuthorized ? "" : "disabled"}>${supportAuthorized ? ui('mail.supportReady') : ui('mail.supportInvalid')}</option>
                      </select>
                    </label>
                    <label class="field-label"><span>${escapeHtml(ui('mail.replySubject'))}</span><input id="adminEmailReplySubject" value="${escapeHtml(state.replySubject)}" maxlength="180" /></label>
                  </div>
                  <p class="meta-line">${supportAuthorized ? ui('mail.replyHint') : ui('mail.replyDefault')}</p>
                  <label class="field-label"><span>${escapeHtml(ui('mail.replyBody'))}</span><textarea id="adminEmailReplyBody" rows="4" maxlength="20000" placeholder="${escapeHtml(ui('mail.replyPlaceholder'))}">${escapeHtml(state.replyBody)}</textarea></label>
                  <label class="admin-checkbox"><input id="adminEmailReplyConfirmCheck" type="checkbox" ${state.replyPreviewConfirmed ? "checked" : ""} /> ${escapeHtml(ui('mail.checked'))}</label>
                  <div class="action-row"><button class="primary" id="adminEmailSendReplyBtn" type="button" ${state.submittingReply ? "disabled" : ""}>${state.submittingReply ? ui('mail.replying') : ui('mail.submit')}</button></div>
                    `;
                  })()}
                </div>
              </div>
            `}
          </div>
        </div>
      </div>
    `;
  }

  function renderTemplates() {
    const superAdmin = isSuperAdmin();
    return `
      <div class="admin-email-section">
        <div class="admin-email-card-list">
          ${state.templates.map((tpl) => `
            <article class="admin-email-card">
              <header class="admin-email-card-header">
                <div>
                  <strong>${escapeHtml(tpl.title)}</strong>
                  <p class="meta-line">${escapeHtml(ui('mail.key'))}<code>${escapeHtml(tpl.template_key)}</code> · ${escapeHtml(ui('mail.categoryLabel'))}${escapeHtml(tpl.category)} · ${Number(tpl.is_system) === 1 ? ui('mail.builtIn') : ui('mail.notice')}</p>
                </div>
                <span class="admin-email-badge ${Number(tpl.enabled) === 1 ? "is-success" : "is-muted"}">${Number(tpl.enabled) === 1 ? ui('mail.enable') : ui('mail.disable')}</span>
              </header>
              <p class="meta-line">${escapeHtml(ui('mail.subjectLabel'))}${escapeHtml(tpl.subject_template)}</p>
              <pre class="admin-email-pre">${escapeHtml(tpl.body_template)}</pre>
            </article>
          `).join("")}
        </div>
        ${superAdmin ? `
          <div class="admin-email-card">
            <h3>${escapeHtml(ui('mail.edit'))}</h3>
            <div class="admin-email-form-grid">
              <label class="field-label"><span>${escapeHtml(ui('mail.templateKey'))}</span><input id="adminEmailTplKey" placeholder="service_maintenance_v2" /></label>
              <label class="field-label"><span>${escapeHtml(ui('mail.templateName'))}</span><input id="adminEmailTplTitle" placeholder="${escapeHtml(ui('mail.maintenance'))}" /></label>
              <label class="field-label"><span>${escapeHtml(ui('mail.category'))}</span><input id="adminEmailTplCategory" value="admin_service" /></label>
              <label class="field-label"><span>${escapeHtml(ui('mail.templateSubject'))}</span><input id="adminEmailTplSubject" placeholder="${escapeHtml(ui('mail.maintenanceTitle'))}" /></label>
            </div>
            <label class="field-label"><span>${escapeHtml(ui('mail.templateBody'))}</span><textarea id="adminEmailTplBody" rows="4" placeholder="${escapeHtml(ui('mail.example'))}"></textarea></label>
            <div class="action-row"><button class="primary" id="adminEmailTplSaveBtn" type="button">${escapeHtml(ui('mail.saveTemplate'))}</button></div>
          </div>
        ` : `<p class="meta-line">${escapeHtml(ui('mail.access'))}</p>`}
      </div>
    `;
  }

  function bindEvents() {
    root.querySelectorAll("[data-email-subtab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.tab = btn.dataset.emailSubtab;
        state.sendResult = null;
        refreshCurrentTab();
      });
    });

    if (state.tab === "overview") {
      root.querySelector("#adminEmailBindSaveBtn")?.addEventListener("click", async () => {
        try {
          const res = await apiPost("/api/admin/email/user-binding", {
            user_id: root.querySelector("#adminEmailBindUserId")?.value || "",
            email: root.querySelector("#adminEmailBindAddress")?.value || "",
            verified: Boolean(root.querySelector("#adminEmailBindVerified")?.checked),
          });
          setFeedback({ message: ui('mail.updated',{user:res.username}), error: "" });
          await loadOverview();
          render();
        } catch (err) {
          setFeedback({ message: "", error: err?.message || ui('mail.updateError') });
        }
      });

      root.querySelector("#adminEmailTestSendBtn")?.addEventListener("click", async () => {
        try {
          const res = await apiPost("/api/admin/email/test-send", {
            recipient: root.querySelector("#adminEmailTestRecipient")?.value || "",
            subject: root.querySelector("#adminEmailTestSubject")?.value || "",
          });
          setFeedback({
            message: ui('mail.testResult',{status:res.result?.delivery_status || 'unknown'}),
            error: "",
          });
          await loadOverview();
          render();
        } catch (err) {
          setFeedback({ message: "", error: err?.message || ui('mail.testFailed') });
        }
      });
    }

    if (state.tab === "compose") {
      root.querySelector("#adminEmailSenderKind")?.addEventListener("change", (e) => {
        state.senderKind = e.target.value;
        state.preview = null;
        render();
      });
      root.querySelector("#adminEmailTargetMode")?.addEventListener("change", (e) => {
        state.targetMode = e.target.value;
        state.preview = null;
        render();
      });
      root.querySelector("#adminEmailRecipientSearchInput")?.addEventListener("input", (e) => {
        state.recipientSearch = e.target.value;
      });
      root.querySelector("#adminEmailRecipientFilter")?.addEventListener("change", (e) => {
        state.recipientFilter = e.target.value;
        loadRecipients().then(render).catch((err) => setFeedback({ error: err?.message || ui('mail.filterError') }));
      });
      root.querySelector("#adminEmailRecipientRefreshBtn")?.addEventListener("click", () => {
        loadRecipients().then(render).catch((err) => setFeedback({ error: err?.message || ui('mail.searchError') }));
      });
      root.querySelectorAll("[data-select-recipient]").forEach((cb) => {
        cb.addEventListener("change", () => {
          const uid = cb.dataset.selectRecipient;
          const user = state.recipients.find((u) => u.user_id === uid);
          if (state.targetMode === "single") {
            state.selectedRecipients.clear();
          }
          if (cb.checked && user) {
            state.selectedRecipients.set(uid, user);
          } else {
            state.selectedRecipients.delete(uid);
          }
          state.preview = null;
          render();
        });
      });
      root.querySelector("#adminEmailTemplateFill")?.addEventListener("change", (e) => {
        const key = e.target.value;
        state.composeTemplateKey = key || "";
        const tpl = state.templates.find((t) => t.template_key === key && String(t.category || "") === "admin_service");
        if (tpl) {
          const existingBody = normalizeEditorTemplateText(state.body || "").trim();
          const rawSub = normalizeEditorTemplateText(tpl.subject_template || state.subject || "");
          const rawBody = normalizeEditorTemplateText(tpl.body_template || state.body || "");
          state.subject = rawSub.replace(/\{\{\s*support_email\s*\}\}/gi, "support@thewyj.uk");
          state.body = rawBody
            .replace(/\{\{\s*support_email\s*\}\}/gi, "support@thewyj.uk")
            .replace(/\{\{\s*body\s*\}\}/gi, existingBody || "请在此填写通知正文内容。");
          state.preview = null;
          render();
        }
      });
      root.querySelector("#adminEmailSubjectInput")?.addEventListener("input", (e) => {
        state.subject = e.target.value;
        state.preview = null;
      });
      root.querySelector("#adminEmailBodyInput")?.addEventListener("input", (e) => {
        state.body = e.target.value;
        state.preview = null;
      });
      root.querySelector("#adminEmailSaveDraftBtn")?.addEventListener("click", async () => {
        try {
          const res = await apiPost("/api/admin/email/drafts", {
            draft_id: state.draftId || undefined,
            target_mode: state.targetMode,
            recipient_user_ids: Array.from(state.selectedRecipients.keys()),
            subject: state.subject,
            body: state.body,
            sender_kind: state.senderKind,
          });
          state.draftId = res.draft_id;
          setFeedback({ message: ui('mail.saved',{id:res.draft_id}), error: "" });
        } catch (err) {
          setFeedback({ error: err?.message || ui('mail.draftError') });
        }
      });
      root.querySelector("#adminEmailPreviewBtn")?.addEventListener("click", async () => {
        try {
          const preview = await apiPost("/api/admin/email/preview", {
            draft_id: state.draftId || undefined,
            template_key: state.composeTemplateKey || undefined,
            target_mode: state.targetMode,
            recipient_user_ids: Array.from(state.selectedRecipients.keys()),
            sender_kind: state.senderKind,
            subject: state.subject,
            body: state.body,
          });
          state.preview = preview;
          state.sendResult = null;
          setFeedback({ message: ui('mail.ready'), error: "" });
          render();
        } catch (err) {
          setFeedback({ error: err?.message || ui('mail.previewError') });
        }
      });
      root.querySelector("#adminEmailConfirmSendBtn")?.addEventListener("click", async () => {
        if (state.submittingSend) return;
        const confirmed = Boolean(root.querySelector("#adminEmailConfirmCheckbox")?.checked);
        if (!confirmed) {
          setFeedback({ error: ui('mail.confirmRequired') });
          return;
        }
        state.submittingSend = true;
        const btn = root.querySelector("#adminEmailConfirmSendBtn");
        if (btn) btn.disabled = true;
        try {
          const res = await apiPost("/api/admin/email/send", {
            preview_token: state.preview.preview_token,
            template_key: state.composeTemplateKey || undefined,
            confirmed: true,
            subject: state.preview.subject,
            body: state.preview.body,
            confirm_phrase: root.querySelector("#adminEmailConfirmPhrase")?.value || undefined,
            admin_password: root.querySelector("#adminEmailAdminPassword")?.value || undefined,
          });
          state.sendResult = res;
          state.preview = null;
          setFeedback({ message: ui('mail.sent',{delivered:res.summary?.delivered || 0,queued:res.summary?.queued || 0}), error: "" });
          render();
        } catch (err) {
          setFeedback({ error: err?.message || ui('mail.failed') });
        } finally {
          state.submittingSend = false;
          if (btn && btn.isConnected) btn.disabled = false;
        }
      });
    }

    if (state.tab === "deliveries") {
      root.querySelector("#adminEmailDeliverySearch")?.addEventListener("input", (e) => {
        state.deliverySearch = e.target.value;
      });
      root.querySelector("#adminEmailDeliveryStatusFilter")?.addEventListener("change", (e) => {
        state.deliveryStatusFilter = e.target.value;
        loadDeliveries().then(render).catch((err) => setFeedback({ error: err?.message || ui('mail.refreshError') }));
      });
      root.querySelector("#adminEmailDeliveryChannelFilter")?.addEventListener("change", (e) => {
        state.deliveryChannelFilter = e.target.value;
        loadDeliveries().then(render).catch((err) => setFeedback({ error: err?.message || ui('mail.refreshError') }));
      });
      root.querySelector("#adminEmailDeliveryRefreshBtn")?.addEventListener("click", () => {
        loadDeliveries().then(render).catch((err) => setFeedback({ error: err?.message || ui('mail.refreshError') }));
      });
      root.querySelectorAll("[data-retry-delivery]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          try {
            const res = await apiPost("/api/admin/email/deliveries/retry", {
              delivery_id: btn.dataset.retryDelivery,
            });
            setFeedback({
              message: ui('mail.retryResult',{status:res.retry_result?.delivery_status || 'unknown'}),
              error: "",
            });
            await loadDeliveries();
            render();
          } catch (err) {
            setFeedback({ error: err?.message || ui('mail.retryError') });
          }
        });
      });
    }

    if (state.tab === "inbound") {
      root.querySelector("#adminEmailInboundSearch")?.addEventListener("input", (e) => {
        state.inboundSearch = e.target.value;
      });
      root.querySelector("#adminEmailInboundStatusFilter")?.addEventListener("change", (e) => {
        state.inboundStatusFilter = e.target.value;
        loadInboundList().then(render).catch((err) => setFeedback({ error: err?.message || ui('mail.loadError') }));
      });
      root.querySelector("#adminEmailInboundRefreshBtn")?.addEventListener("click", () => {
        refreshCurrentTab();
      });
      root.querySelectorAll("[data-open-thread]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          try {
            await loadInboundThread(btn.dataset.openThread);
            render();
          } catch (err) {
            setFeedback({ error: err?.message || ui('mail.conversationError') });
          }
        });
      });
      root.querySelectorAll("[data-thread-status]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          try {
            const action = btn.dataset.threadStatus;
            await apiPost("/api/admin/email/inbound/status", {
              thread_id: btn.dataset.threadId,
              action,
            });
            if (action === "delete") state.activeThreadDetail = null;
            else await loadInboundThread(btn.dataset.threadId);
            await loadInboundList();
            setFeedback({ message: ui('mail.changed',{status:action}), error: "" });
            render();
          } catch (err) {
            setFeedback({ error: err?.message || ui('mail.ticketError') });
          }
        });
      });
      root.querySelector("#adminEmailReplyTemplateFill")?.addEventListener("change", (e) => {
        const key = e.target.value;
        state.replyTemplateKey = key || "";
        const thread = state.activeThreadDetail?.thread;
        const tpl = state.templates.find((t) => t.template_key === key && String(t.category || "") === "support_reply");
        if (tpl && thread) {
          const existingReply = normalizeEditorTemplateText(state.replyBody || "").trim();
          const baseSubject = thread.original_subject || thread.normalized_subject || "Aeris 客服回复";
          state.replySubject = normalizeEditorTemplateText(tpl.subject_template || "Re: {{subject}}")
            .replace(/\{\{\s*subject\s*\}\}/gi, baseSubject)
            .replace(/\{\{\s*thread_id\s*\}\}/gi, thread.thread_id || "")
            .replace(/\{\{\s*support_email\s*\}\}/gi, "support@thewyj.uk");
          state.replyBody = normalizeEditorTemplateText(tpl.body_template || "{{body}}")
            .replace(/\{\{\s*thread_id\s*\}\}/gi, thread.thread_id || "")
            .replace(/\{\{\s*subject\s*\}\}/gi, baseSubject)
            .replace(/\{\{\s*support_email\s*\}\}/gi, "support@thewyj.uk")
            .replace(/\{\{\s*body\s*\}\}/gi, existingReply || "您好，感谢联系 Aeris。");
          state.replyPreviewConfirmed = false;
          render();
        }
      });
      root.querySelector("#adminEmailReplyFromMode")?.addEventListener("change", (e) => {
        state.replyFromMode = e.target.value;
        state.replyRequestKey = "";
      });
      root.querySelector("#adminEmailReplySubject")?.addEventListener("input", (e) => {
        state.replySubject = e.target.value;
        state.replyRequestKey = "";
      });
      root.querySelector("#adminEmailReplyBody")?.addEventListener("input", (e) => {
        state.replyBody = e.target.value;
        state.replyRequestKey = "";
      });
      root.querySelector("#adminEmailReplyConfirmCheck")?.addEventListener("change", (e) => {
        state.replyPreviewConfirmed = Boolean(e.target.checked);
      });
      root.querySelector("#adminEmailSendReplyBtn")?.addEventListener("click", async () => {
        if (state.submittingReply) return;
        const threadId = state.activeThreadDetail?.thread?.thread_id;
        if (!threadId) return;
        if (!state.replyPreviewConfirmed) {
          setFeedback({ error: ui('mail.replyCheck') });
          return;
        }
        state.submittingReply = true;
        const btn = root.querySelector("#adminEmailSendReplyBtn");
        if (btn) btn.disabled = true;
        const replyKey = ensureReplyRequestKey();
        try {
          const res = await apiPost("/api/admin/email/inbound/reply", {
            thread_id: threadId,
            from_mode: state.replyFromMode,
            subject: state.replySubject,
            body: state.replyBody,
            idempotency_key: replyKey,
            confirmed: true,
          });
          state.replyBody = "";
          state.replyPreviewConfirmed = false;
          state.replyRequestKey = "";
          setFeedback({ message: ui('mail.replyResult',{status:res.delivery?.delivery_status || 'sent'}), error: "" });
          await Promise.all([loadInboundList(), loadInboundThread(threadId)]);
          render();
        } catch (err) {
          setFeedback({ error: err?.message || ui('mail.replyError') });
        } finally {
          state.submittingReply = false;
          if (btn && btn.isConnected) btn.disabled = false;
        }
      });
    }

    if (state.tab === "templates") {
      root.querySelector("#adminEmailTplSaveBtn")?.addEventListener("click", async () => {
        try {
          const res = await apiPost("/api/admin/email/templates", {
            template_key: root.querySelector("#adminEmailTplKey")?.value || "",
            title: root.querySelector("#adminEmailTplTitle")?.value || "",
            category: root.querySelector("#adminEmailTplCategory")?.value || "admin_service",
            subject_template: root.querySelector("#adminEmailTplSubject")?.value || "",
            body_template: root.querySelector("#adminEmailTplBody")?.value || "",
          });
          setFeedback({ message: ui('mail.stored',{key:res.template?.template_key}), error: "" });
          await loadTemplates();
          render();
        } catch (err) {
          setFeedback({ error: err?.message || ui('mail.saveError') });
        }
      });
    }
  }

  function render() {
    const subtabs = [
      ["overview", ui('mail.overview')],
      ["compose", ui('mail.compose')],
      ["deliveries", ui('mail.history')],
      ["inbound", ui('mail.inbox')],
      ["templates", ui('mail.templates')],
    ];

    let bodyHtml = "";
    if (state.tab === "overview") bodyHtml = renderOverview();
    else if (state.tab === "compose") bodyHtml = renderCompose();
    else if (state.tab === "deliveries") bodyHtml = renderDeliveries();
    else if (state.tab === "inbound") bodyHtml = renderInbound();
    else bodyHtml = renderTemplates();

    root.innerHTML = `
      <div class="admin-email-subtabs" role="tablist" aria-label="${escapeHtml(ui('mail.sections'))}">
        ${subtabs.map(([key, label]) => `
          <button class="${state.tab === key ? "active" : ""}" data-email-subtab="${key}" type="button" role="tab" aria-selected="${state.tab === key}">${label}</button>
        `).join("")}
      </div>
      <p class="meta-line" id="adminEmailCenterStatus" aria-live="polite">${escapeHtml(state.message)}</p>
      <p class="error" id="adminEmailCenterError" aria-live="polite">${escapeHtml(state.error)}</p>
      ${bodyHtml}
    `;
    bindEvents();
  }

  return {
    async load(tab = null) {
      if (tab) state.tab = tab;
      await refreshCurrentTab();
    },
    render,
  };
}
