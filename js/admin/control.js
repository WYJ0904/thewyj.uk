import {t} from '../core/i18n.js?release=20261221-aeris-v70-accounts';
import {tr,element as el,button,scopes,stateLabel,readableDate} from '../core/operations-ui.js?release=20261221-aeris-v70-accounts';

const base='/api/admin/v74/';
const id=encodeURIComponent;
const labels={
  scheduler:'备份计划|Backup schedule|バックアップ予定',nextRunAt:'下一次计划|Next scheduled run|次の予定',
  lastFinanceAt:'财务检查点|Finance checkpoint|財務記録',lastFullAt:'全量备份|Full backup|完全バックアップ',
  lastLocalDrillAt:'本机隔离恢复|Local restore drill|ローカル復元テスト',endedAt:'上次结束|Last completed|前回終了',
  exitCode:'退出码|Exit code|終了コード',overdue:'计划逾期|Overdue|期限超過',driveCloudConfirmed:'Drive 云端已独立验证|Drive cloud independently verified|Drive クラウドを独立検証済み',
  last_run_verified:'上次运行已验证|Last run verified|前回の実行を検証済み',stale:'尚未收到新回执|No fresh receipt|新しい記録なし',
  capture:'快照采集失败|Snapshot capture failed|取得失敗',checkpoint:'备份验证失败|Backup verification failed|検証失敗',
  process:'进程退出异常|Process failed|プロセス異常終了',timeout:'执行超时|Timed out|タイムアウト',
  disasterRecovery:'灾备回执快照|Recovery receipt snapshot|復旧記録のスナップショット',
  lastCaptureAt:'备份数据截止时间|Capture time|取得日時',
  lastBackupAt:'双副本验证时间|Both copies verified|両コピーの検証日時',
  lastDrillAt:'异机恢复演练|Off-site restore drill|別環境での復元テスト',
  verifiedAt:'副本回读时间|Copy checked|コピー確認日時',
  backupOverdue:'每日备份逾期|Daily backup overdue|日次バックアップ期限超過',
  drillOverdue:'恢复演练逾期|Restore drill overdue|復元テスト期限超過',
  financeOverdue:'财务增量逾期|Hourly finance checkpoint overdue|財務差分の期限超過',
  autoCleanupEnabled:'启用自动清理|Automatic cleanup enabled|自動削除が有効',
  connected:'已连接业务|Connected to business logic|業務に接続済み',
  abuse_flags:'异常标记|Abuse flags|不正フラグ',
  acknowledged:'已确认|Acknowledged|確認済み',
  activeConfig:'配置快照（仅供参考）|Reference snapshot|設定の参考値',
  activeConfigVersion:'配置版本|Active Config Version|設定版',
  activeSessions:'活跃会话|Active Sessions|セッション数',
  activeWowDelta:'活跃变化|Active Wow Delta|前期比',
  aerisActiveUsers:'Aeris活跃用户|Aeris Active Users|Aeris利用者',
  aerisActualMicros:'Aeris实际成本|Aeris Actual Micros|Aeris実費',
  aerisEstimatedMicros:'Aeris估算成本|Aeris Estimated Micros|Aeris推計費用',
  aerisMissingCount:'Aeris缺价数|Aeris Missing Count|Aeris単価不明',
  aerisPendingMembershipOps:'待处理会员操作|Aeris Pending Membership Ops|会員処理待ち',
  aerisPendingUsage:'待结算用量|Aeris Pending Usage|未精算の使用量',
  aerisReports:'Aeris举报|Aeris Reports|Aeris通報',
  aerisTotal:'Aeris用户数|Aeris Total|Aeris利用者数',
  aerisUsagePaidGrossMicros:'Aeris实付消费|Aeris Usage Paid Gross Micros|Aeris実利用額',
  aerisUsers:'Aeris用户|Aeris Users|Aeris利用者',
  aiActualMicros:'AI实际成本|Ai Actual Micros|AI実費',
  aiBillingMultiplier:'AI计费倍数|Ai Billing Multiplier|AI課金倍率',
  aiCalls:'AI调用次数|Ai Calls|AI呼び出し',
  aiEstimatedMicros:'AI估算成本|Ai Estimated Micros|AI推計費用',
  allAccessMonthlyCents:'全功能月费（分）|All Access Monthly Cents|全機能月額（分）',
  allowCashBackfillForOpenAiGrant:'允许现金补足|Allow Cash Backfill For Open Ai Grant|現金補填を許可',
  allowE2eeDecryptionByAdmin:'允许管理员解密|Allow E2ee Decryption By Admin|管理者による復号',
  allowPrivateToPublicByConfig:'允许配置公开私有数据|Allow Private To Public By Config|非公開情報の公開設定',
  allowRootDeletion:'允许删除所有者|Allow Root Deletion|所有者削除',
  allowRootDemotion:'允许所有者降级|Allow Root Demotion|所有者降格',
  applied:'已应用|Applied|適用済み',
  approved:'已批准|Approved|承認済み',
  arbitraryAccountFileDeletionAllowed:'任意删除文件|Arbitrary Account File Deletion Allowed|任意ファイル削除',
  arpuMicros:'每付费用户收入|Arpu Micros|支払者当たり収益',
  assumptions:'计算依据|Assumptions|計算根拠',
  audits:'审计记录|Audits|監査記録',
  backupFinanceDays:'财务备份天数|Backup Finance Days|財務バックアップ日数',
  backupGeneralDays:'常规备份天数|Backup General Days|一般バックアップ日数',
  banned:'已封禁|Banned|利用停止',
  billingMultiplier:'计费倍数|Billing Multiplier|課金倍率',
  blocked:'已阻止|Blocked|ブロック済み',
  byModel:'按模型|By Model|モデル別',
  bypass30DayProtectionAllowed:'允许绕过30天保护|Bypass30Day Protection Allowed|保護期間の無効化',
  calls:'调用次数|Calls|呼び出し回数',
  cap_reached_events:'达上限次数|Cap reached events|上限到達回数',
  checked:'已检查|Checked|已検証',
  cleanupQueue:'清理队列|Cleanup Queue|削除待ち',
  completeness:'数据完整度|Completeness|データ完全性',
  configSha256:'配置摘要|Config Sha256|設定ハッシュ',
  configured:'已配置|Configured|設定済み',
  contributionPerUserMicros:'每人贡献毛利|Contribution Per User Micros|一人当たり限界利益',
  costMicros:'成本|Cost Micros|費用',
  defaultGiftExpiryDays:'默认赠额天数|Default Gift Expiry Days|付与有効日数',
  deleted:'已注销|Deleted|削除済み',
  denominatorApprovedOrders:'已核准订单数|Denominator Approved Orders|承認済み注文数',
  denominatorPayingUsers:'去重付费人数|Denominator Paying Users|支払者数',
  deviceFingerprintCollected:'收集设备指纹|Device Fingerprint Collected|端末識別情報の収集',
  disclaimer:'口径说明|Disclaimer|集計条件',
  dsActiveUsers:'DS活跃用户|Ds Active Users|DS利用者',
  dsAdminControl:'DS管理连接|Ds Admin Control|DS管理接続',
  dsOperations:'DS运营连接|Ds Operations|DS運用接続',
  dsReports:'DS举报|Ds Reports|DS通報',
  dsTotal:'DS用户数|Ds Total|DS利用者数',
  dsUnknownHolds:'未明预占|Ds Unknown Holds|未確定保留',
  dsUnpricedCalls:'未核价调用|Ds Unpriced Calls|単価不明の呼び出し',
  dsUsagePaidGrossMicros:'DS实付消费|Ds Usage Paid Gross Micros|DS実利用額',
  dsUsers:'DS用户|Ds Users|DS利用者',
  dsWalletMismatches:'钱包差异|Ds Wallet Mismatches|ウォレット不一致',
  dualLanguageMonthlyCents:'双语言月费（分）|Dual Language Monthly Cents|二言語月額（分）',
  endIso:'截止时间|End Iso|終了日時',
  entries:'明细|Entries|明細',
  escalated:'已升级|Escalated|エスカレーション済み',
  exactCrossSiteDedup:'完成跨站去重|Exact Cross Site Dedup|重複除外済み',
  expansionStepGb:'扩容步长（GB）|Expansion Step Gb|拡張単位（GB）',
  featureFlags:'功能开关|Feature Flags|機能フラグ',
  fixedByCategory:'按分类统计|Fixed By Category|分類別',
  fixedExpensesMissingFx:'缺汇率费用|Fixed Expenses Missing Fx|為替不明の費用',
  fixedPackageMultiplier:'固定套餐倍数|Fixed Package Multiplier|固定倍率',
  flagKey:'开关标识|Flag Key|フラグ',
  freeDays:'普通账户保留天数|Free Days|無料保持日数',
  fullMonthlyDays:'全功能保留天数|Full Monthly Days|全機能保持日数',
  guestDailyIpCostCents:'游客每日IP成本（分）|Guest Daily Ip Cost Cents|ゲスト日別IP原価（分）',
  guestDailyIpLimit:'游客每日IP次数|Guest Daily Ip Limit|ゲスト日別IP上限',
  guestPlatformDailyBudgetCents:'游客日预算（分）|Guest Platform Daily Budget Cents|ゲスト日予算（分）',
  guestPlatformMonthlyBudgetCents:'游客月预算（分）|Guest Platform Monthly Budget Cents|ゲスト月予算（分）',
  guestTrial:'游客体验|Guest Trial|ゲスト体験',
  hashedRateLimitBuckets:'匿名限流分组|Hashed Rate Limit Buckets|匿名制限単位',
  headHash:'链头摘要|Head Hash|先頭ハッシュ',
  highestTier:'历史最高等级|Highest Tier|最高ランク',
  inventoryByDomain:'各类容量|Inventory By Domain|種別容量',
  invites:'邀请|Invites|招待',
  isRootOwner:'根所有者|Is Root Owner|所有者',
  killSwitch:'紧急停用|Kill Switch|緊急停止',
  lastLoginAt:'上次登录|Last Login At|最終ログイン',
  lifetimePublicSaleEnabled:'永久会员公开销售|Lifetime Public Sale Enabled|永久会員の販売',
  maxExpansionGb:'最大扩容（GB）|Max Expansion Gb|最大拡張（GB）',
  memberBonus888Micros:'会员888档赠额（微元）|Member Bonus888Micros|会員888元特典（マイクロ元）',
  memberDiscountMultiplier:'会员折扣|Member Discount Multiplier|会員割引',
  memberMeteredMultiplier:'会员按量费率倍数|Member Metered Multiplier|会員従量倍率',
  membership:'会员|Membership|会員',
  membershipGrossMicros:'会员收入合计|Membership Gross Micros|会員総収入',
  membershipNetMicros:'会员净收入|Membership Net Micros|会員純収入',
  membershipRefundsMicros:'会员退款|Membership Refunds Micros|会員返金',
  method:'方式|Method|方法',
  metricVersion:'指标版本|Metric Version|指標版',
  minExpansionGb:'最小扩容（GB）|Min Expansion Gb|最小拡張（GB）',
  minPasswordLength:'最短密码长度|Min Password Length|最小文字数',
  minimumProtectionDays:'最短保护天数|Minimum Protection Days|最小保護日数',
  nearestDeadline:'最近截止日|Nearest Deadline|直近の期限',
  observedAt:'统计时间|Observed At|観測時刻',
  open:'未关闭|Open|未解決',
  openIncidents:'处理中事件|Open Incidents|未解決事象',
  openPublicReports:'待处理举报|Open Public Reports|通報対応待ち',
  openaiGrantHardCapUsd:'GPT赠额硬上限（美元）|Openai Grant Hard Cap Usd|GPT付与上限（米ドル）',
  ownerRoleProtected:'所有者受保护|Owner Role Protected|所有者保護',
  page:'页码|Page|ページ',
  partial_refund_reviews:'部分退款复核|Partial refund reviews|一部返金審査',
  pending:'待处理|Pending|保留',
  pendingAdjustments:'待处理调账|Pending Adjustments|残高調整待ち',
  pendingMembershipOps:'待处理会员操作|Pending Membership Ops|会員処理待ち',
  pendingMembershipOrdersCents:'待审订单金额|Pending Membership Orders Cents|審査待ち金額',
  pendingMembershipOrdersCount:'待审订单数|Pending Membership Orders Count|審査待ち件数',
  pendingMemberships:'会员待处理|Pending Memberships|会員処理待ち',
  pendingOperations:'待处理操作|Pending Operations|保留操作',
  pendingReview:'待审核|Pending Review|審査待ち',
  pendingUsage:'用量待结算|Pending Usage|精算待ち',
  privacy:'隐私|Privacy|プライバシー',
  protectedAccounts:'保护期账户|Protected Accounts|保護対象',
  protectedBytes:'保护容量|Protected Bytes|保護容量',
  protection:'保护期|Protection|保護期間',
  protectionDays:'保护天数|Protection Days|保護日数',
  protectionPlatformBorne:'平台承担的保护成本|Protection Platform Borne|保護費用（運営負担）',
  range:'统计范围|Range|集計期間',
  reachable:'可连接|Reachable|接続可能',
  recharge:'充值|Recharge|チャージ',
  redacted:'已脱敏|Redacted|マスク済み',
  refundCashOutMicros:'退款流出|Refund Cash Out Micros|返金支出',
  retention:'数据保留|Retention|保持期間',
  reversed:'已冲正|Reversed|取消済み',
  reversing:'冲正中|Reversing|取消処理中',
  reviewCount:'待复核|Review Count|確認待ち',
  revision:'修订号|Revision|改訂番号',
  rolloutBasisPoints:'放量基点|Rollout Basis Points|公開割合（ベーシスポイント）',
  schemaVersion:'架构版本|Schema Version|スキーマ版',
  scopeNote:'范围说明|Scope Note|対象範囲',
  security:'安全|Security|セキュリティ',
  sharedStorageEnabled:'共享存储|Shared Storage Enabled|共有ストレージ',
  smallSampleFloor:'最小样本数|Small Sample Floor|最小件数',
  specialtyDays:'专项保留天数|Specialty Days|専門保持日数',
  specialtyMonthlyCents:'专项月费（分）|Specialty Monthly Cents|専門月額（分）',
  standardBonus888Micros:'标准888档赠额（微元）|Standard Bonus888Micros|標準888元特典（マイクロ元）',
  startIso:'开始时间|Start Iso|開始日時',
  startMs:'开始毫秒|Start Ms|開始時刻',
  stopIso:'截止时间|Stop Iso|終了日時',
  stopMs:'截止毫秒|Stop Ms|終了時刻',
  storageActualMicros:'存储实际成本|Storage Actual Micros|ストレージ実費',
  storageEstimatedMicros:'存储估算成本|Storage Estimated Micros|ストレージ推計',
  storageReservedBytes:'预占容量|Storage Reserved Bytes|予約容量',
  storageSharedEnabled:'共享存储已启用|Storage Shared Enabled|共有有効',
  subjectId:'主体标识|Subject Id|主体ID',
  supportGrants:'支持授权|Support Grants|サポート許可',
  task31OpenIncidents:'未结事件|Task31Open Incidents|未解決事象',
  task74Alerts:'告警|Task74Alerts|アラート',
  telegram:'Telegram|Telegram|Telegram',
  timezone:'时区|Timezone|タイムゾーン',
  total:'总计|Total|合計',
  totalCostMicros:'总成本|Total Cost Micros|合計費用',
  total_sales:'总成交|Total sales|成約数',
  unconfirmed_refunds:'未确认退款|Unconfirmed refunds|未確認返金',
  unit:'单位|Unit|単位',
  updatedAt:'更新于|Updated At|更新日時',
  updatedBy:'更新人|Updated By|更新者',
  user:'用户|User|ユーザー',
  valid:'有效|Valid|有効',
  value:'数值|Value|値',
  variableCostPerUserMicros:'每人变动成本|Variable Cost Per User Micros|一人当たり変動費',
  versions:'版本履历|Versions|バージョン履歴',
  waivedAiActualMicros:'豁免AI实际成本|Waived Ai Actual Micros|免除AI実費',
  waivedAiEstimatedMicros:'豁免AI估算成本|Waived Ai Estimated Micros|免除AI推計',
  walletRefundsPaidMicros:'钱包退款|Wallet Refunds Paid Micros|ウォレット返金',
  walletReversedPaidMicros:'钱包冲正|Wallet Reversed Paid Micros|取消仕訳',
  walletUsageNetMicros:'钱包净消费|Wallet Usage Net Micros|純利用額',
  warningDaysBeforeDeletion:'提前提醒天数|Warning Days Before Deletion|事前通知日数',
  aerisOrders:'会员订单|Aeris Orders|会員注文',
  aerisRefunds:'会员退款|Aeris Refunds|会員返金',
  dsOrders:'DS充值订单|Ds Orders|DS入金注文',
  planCode:'套餐|Plan Code|プラン',
  amountCents:'金额|Amount Cents|金額',
  requestedAt:'申请时间|Requested At|申請日時',
  reviewedAt:'审核时间|Reviewed At|審査日時',
  createdAt:'创建时间|Created At|作成時刻',
  expiresAt:'截止时间|Expires At|有効期限',
  grantedToAdminId:'获授权管理员|Granted To Admin Id|担当管理者',
  requestedByAdminId:'申请管理员|Requested By Admin Id|申請管理者',
  scopes:'授权范围|Scopes|許可範囲',
  requiresDsSync:'需要DS同步|Requires Ds Sync|DS同期が必要',
  historicalOrdersAffected:'影响历史订单|Historical Orders Affected|過去の注文への影響',
  inFlightQuotesAffected:'影响在途报价|In Flight Quotes Affected|見積への影響',
  destructiveDeletionTriggered:'触发删除|Destructive Deletion Triggered|削除処理',
  baseVersion:'基准版本|Base Version|基準版',
  draftId:'草稿ID|Draft Id|下書きID',
  before:'变更前|Before|変更前',
  after:'变更后|After|変更後',
  path:'设置项|Path|設定項目',
  monthly:'每月|Monthly|月額',
  quarterly:'每季度|Quarterly|四半期',
  yearly:'每年|Yearly|年額',
  one_time:'一次性|One time|一回',
  server:'服务器|Server|サーバー',
  domainName:'域名|Domain Name|ドメイン',
  other:'其他|Other|その他',
  immediate:'即时|Immediate|即時',
  digest:'摘要|Digest|ダイジェスト',
  info:'信息|Info|情報',
  warn:'警告|Warn|警告',
  error:'错误|Error|エラー',
  critical:'严重|Critical|重大',
  overview:'总览|Overview|概要',users:'双站账户与会员|Linked accounts & plans|両サイトの会員',wallet:'钱包|Wallet|ウォレット',orders:'订单|Orders|注文',
  ledger:'账本|Ledger|元帳',reconciliation:'对账|Reconcile|照合',adjustments:'调账|Adjustments|残高調整',
  finance:'经营分析|Business results|経営分析',expenses:'固定费用|Expenses|固定費',ai:'AI 资源|AI resources|AI リソース',
  storage:'存储|Storage|ストレージ',growth:'增长|Growth|成長',moderation:'公开内容审核|Public reports|公開通報',
  ops:'运维|Operations|運用',alerts:'告警|Alerts|アラート',config:'商业配置|Business settings|事業設定',
  granularity:'报表粒度|Report interval|集計単位',summary:'汇总|Summary|集計',daily:'日报|Daily|日別',
  pendingIntegration:'暂不可修改，当前业务仍有固定限制|Unavailable under current service rules|現在の業務制約により変更不可',
  fixedRule:'固定约束|Fixed safeguard|固定制約',saveDraft:'保存草稿|Save draft|下書きを保存',
  configSearch:'查找参数|Find a setting|設定を検索',dsSyncStatus:'DS 同步|DS sync|DS 同期',
  dailyTrend:'每日趋势|Daily trend|日別推移',monthlyTrend:'每月趋势|Monthly trend|月別推移',
  dsKnownActualCnyMicros:'DS 已知实际成本|Known DS cost|DS 実費',dsKnownEstimatedCnyMicros:'DS 估算成本|Estimated DS cost|DS 推定費用',
  dsUnpricedCalls:'DS 未核价调用|Unpriced DS calls|DS 未評価の呼び出し',dsUsdUnconvertedMicros:'DS 未换算美元|Unconverted DS costs|DS 未換算の米ドル',audit:'双站审计|Cross-site audit|両サイトの監査',
  support:'支持授权|Support access|サポート権限',refresh:'刷新|Refresh|更新',all:'全部|All|すべて',both:'双站|Both sites|両サイト',
  days:'天数|Days|日数',product:'产品|Product|製品',q:'用户名或 ID|Username or ID|名前または ID',subject:'主体 ID|Subject ID|主体 ID',
  userId:'用户 ID|User ID|ユーザー ID',reason:'理由|Reason|理由',name:'名称|Name|名称',scope:'范围|Scope|範囲',
  operationId:'操作号|Operation ID|操作 ID',orderId:'订单号|Order ID|注文 ID',decision:'处理结果|Decision|判定',note:'备注|Note|メモ',
  holdId:'预占 ID|Hold ID|保留 ID',evidenceDigest:'证据 SHA-256|Evidence SHA-256|証跡 SHA-256',sourceRef:'来源凭据|Source reference|出所',
  amountMicros:'金额|Amount|金額',amountYuan:'金额（人民币元）|Amount (CNY)|金額（人民元）',
  balanceMicros:'总余额|Balance|合計残高',giftReservedMicros:'赠额预占|Gift holds|付与保留額',paidReservedMicros:'实付预占|Paid holds|支払保留額',
  paidMicros:'实付余额|Paid balance|支払残高',giftMicros:'赠额余额|Gift balance|付与残高',availableMicros:'可用余额|Available|利用可能額',
  paidAvailableMicros:'实付可用|Paid available|支払利用可能額',giftAvailableMicros:'赠额可用|Gift available|付与利用可能額',
  frozenMicros:'冻结金额|Frozen|凍結額',balance:'余额|Balance|残高',balanceAfter:'变更后|After|変更後',
  flags:'账户限制|Account restrictions|アカウント制限',ownerId:'钱包主体|Wallet owner|ウォレット所有者',errorCode:'错误代码|Error code|エラーコード',
  initialized:'已初始化|Initialized|初期化済み',missing:'未关联|Not linked|未連携',eligible:'符合资格|Eligible|利用可能',
  giftExpiresAtIso:'到期时间|Expiry|有効期限',walletOnlyInit:'仅钱包已开通|Wallet only|ウォレットのみ',
  dsOnboardingComplete:'DS 注册完成|DS registration complete|DS 登録済み',erased:'已擦除|Erased|消去済み',
  erasureFenced:'注销冻结|Erasure lock|退会処理中',mergeLocked:'合并冻结|Merge lock|統合中',identityConflict:'身份冲突|Identity conflict|ID 競合',
  suspended:'已停用|Suspended|停止中',testRestricted:'测试限制|Test restriction|テスト制限',isPrivileged:'特权账户|Privileged account|特権アカウント',
  walletInitialized:'钱包已初始化|Wallet initialized|ウォレット初期化済み',walletEligible:'钱包资格|Wallet eligibility|ウォレット利用資格',
  sharedSubjectStatus:'共享身份|Shared identity|共有 ID',hasDsAccount:'已关联 DS 账户|Linked DS account|DS アカウント連携',
  initialize:'初始化共享钱包|Initialize shared wallet|共有ウォレットを初期化',expiryMode:'赠额期限|Gift validity|付与期間',
  defaultExpiry:'默认（90 天）|Default (90 days)|標準（90 日）',customExpiry:'自定义|Custom|指定',
  originalOperation:'查询原操作号|Find original operation|元の操作を検索',recoverReceipt:'恢复回执|Recover receipt|記録を復元',
  replayOriginal:'按原操作号重试|Retry original operation|元の操作 ID で再試行',pendingList:'未决操作|Pending operations|保留中の操作',
  changeUser:'更换用户|Change user|ユーザーを変更',chooseUser:'选择用户|Select user|ユーザーを選択',
  receipt:'回执|Receipt|処理結果',resolutionStatus:'核对结果|Resolution|照合結果',currency:'币种|Currency|通貨',direction:'方向|Direction|増減',
  paid:'实付|Paid|支払済み',gift:'赠额|Gift|付与',credit:'增加|Credit|加算',debit:'扣减|Debit|減算',shared:'共享|Shared|共通',
  fundType:'资金类型|Fund type|資金種別',giftExpiresAt:'赠额到期|Gift expiry|付与期限',targetUserId:'目标用户 ID|Target user ID|対象ユーザー ID',
  purpose:'排查用途|Purpose|調査目的',durationMinutes:'时长（分钟）|Duration (min)|期間（分）',status:'状态|Status|状態',
  approve:'批准|Approve|承認',ban:'封禁|Ban|利用停止',unban:'解封|Unban|停止解除',revoke_sessions:'撤销会话|Revoke sessions|セッション終了',
  ds_restrict:'限制 DS|Restrict DS|DS を制限',ds_unrestrict:'解除 DS 限制|Restore DS|DS 制限解除',membership_revoke:'撤销会员|Revoke plan|会員権取消',
  gift_code_revoke:'撤销兑换码|Revoke code|コード取消',codeId:'兑换码 ID|Code ID|コード ID',membershipId:'会员记录 ID|Membership ID|会員記録 ID',
  action:'操作|Action|操作',confirm:'确认执行|Confirm|実行を確認',preview:'预览|Preview|プレビュー',cancel:'取消|Cancel|キャンセル',
  resolve_dispute:'解决争议|Resolve dispute|異議解決',refund_required:'需退款|Refund required|要返金',reverse:'冲正|Reverse|取消仕訳',
  release:'凭证确认未计费后释放|Release with evidence of no charge|未請求の証跡を確認して解除',
  amountMinor:'最小货币单位金额|Amount in minor units|最小通貨単位の金額',category:'分类|Category|分類',allocationStart:'分摊开始|Allocation start|配賦開始',
  allocationEnd:'分摊结束|Allocation end|配賦終了',billingCycle:'账期|Billing cycle|請求周期',fxRateToCny:'兑人民币汇率|Rate to CNY|対人民元レート',
  fxSource:'汇率来源|Rate source|レート出典',fxObservedAt:'汇率时间|Rate timestamp|観測時刻',evidenceRef:'凭据编号|Evidence reference|証憑番号',
  save:'保存|Save|保存',edit:'编辑|Edit|編集',archive:'归档|Archive|アーカイブ',modelId:'模型 ID|Model ID|モデル ID',enabled:'启用|Enabled|有効',
  resolve:'解决|Resolve|解決',dismiss:'驳回|Dismiss|却下',claim:'认领|Claim|担当する',acknowledge:'确认收到|Acknowledge|確認済み',escalate:'升级|Escalate|上位へ通知',
  severity:'级别|Severity|重要度',minSeverity:'最低级别|Minimum severity|最低重要度',mode:'方式|Mode|方式',recipients:'收件人（逗号分隔）|Recipients (comma separated)|宛先（カンマ区切り）',
  escalationMinutes:'升级间隔（分）|Escalation (min)|通知間隔（分）',throttleMinutes:'限频间隔（分）|Throttle (min)|抑制間隔（分）',
  effectiveAt:'生效时间（留空立即生效）|Effective time (blank for now)|発効時刻（空欄は即時）',rollback:'回滚为新版本|Restore as new version|新しい版として復元',
  dsAudit:'DS 审计|DS audit|DS 監査',domain:'业务域|Domain|業務区分',verify:'验证审计链|Verify audit chain|監査チェーン検証',publish:'发布|Publish|公開',view:'查看|View|表示',
  cashflow:'现金流|Cash flow|キャッシュフロー',liability:'钱包负债|Wallet liability|ウォレット負債',revenue:'已确认收入|Realized revenue|認識済み収益',
  gifts:'赠额面值|Gift face value|付与額',costs:'成本|Costs|費用',profitability:'利润|Profit|利益',breakEven:'盈亏平衡|Break-even|損益分岐点',
  breakEvenPayingUsers:'盈亏平衡付费人数|Paying users to break even|損益分岐の支払者数',grossProfitMicros:'毛利润|Gross profit|粗利益',netProfitMicros:'净利润|Net profit|純利益',
  directKnownCostMicros:'已知直接成本|Known direct cost|直接費',fixedOperatingMicros:'固定运营费用|Fixed expenses|固定費',totalRealizedRevenueMicros:'已确认收入合计|Realized revenue|認識済み収益合計',
  activeHolds:'在途预占|Active holds|保留中',giftLots:'赠额批次|Gift lots|付与ロット',balanceBefore:'变更前|Before|変更前',projectedAfter:'变更后|Projected|変更後',
  diff:'变更对比|Changes|変更点',impact:'影响范围|Impact|影響',grants:'授权|Grants|許可',channels:'投递渠道|Channels|通知経路',events:'事件|Events|イベント',
  signups:'注册|Signups|登録',dedup:'跨站去重|Cross-site reach|重複除外',deduplicatedActiveUsers:'活跃用户|Active users|アクティブユーザー',sharedActiveUsers:'两站均活跃|Active on both|両サイトで利用',
  paidMembershipOrders:'已付会员订单|Paid plans|支払済み注文',openTask74Alerts:'未关闭告警|Open alerts|未解決アラート',risks:'需关注|Needs attention|要確認',
  guardrails:'安全限制|Safeguards|保護条件',ordersTotal:'订单合计|Order count|注文合計',versionNumber:'版本|Version|版',active:'当前生效|Active|適用中',
  storageUsedBytes:'已用容量|Used storage|使用量',pendingReviewOrders:'待审核订单|Pending orders|審査待ち注文',funnel:'转化漏斗|Funnel|転換率',
  applicants:'申请人数|Applicants|申請者',buyers:'购买人数|Buyers|購入者',conversionRate:'申请至购买|Applicant to buyer|申請から購入',signupToBuyerRate:'注册至购买|Signup to buyer|登録から購入',
  username:'用户名|Username|ユーザー名',role:'角色|Role|ロール',registeredAt:'注册时间|Registered|登録日',memberships:'会员记录|Plans|会員履歴',recentOrders:'最近订单|Recent orders|最近の注文',
  rechargeDepositCashMicros:'充值现金流|Deposits|入金',directMembershipCashMicros:'直接购买会员|Direct plan sales|会員直接購入',paidWalletLiabilityMicros:'实付负债|Paid liability|支払残高',
  giftWalletLiabilityMicros:'赠额负债|Gift liability|付与残高',reservedMicros:'预占|Reserved|保留額',in_app:'站内|In-app|アプリ内',email:'邮件|Email|メール',
  auditTrail:'操作记录|Activity|操作履歴',search:'查询|Search|検索',aeris:'Aeris|Aeris|Aeris',ds:'DS|DS|DS',
};
const label=k=>Object.hasOwn(labels,k)?tr(...labels[k].split('|')):Object.hasOwn(scopes(),k)?scopes()[k]:String(k).replace(/_/g,' ').replace(/([a-z])([A-Z])/g,'$1 $2');
const hide=/^ok$|request_id|token|secret|password|proof|cookie|(?:Json|_json)$|^impersonationAvailable$|^rawGuestIpStored$/i;
function show(k,v){
  if(v==null||v==='')return '—';
  if(k==='path')return v.split('.').map(label).join(' / ');
  if(k==='method'&&v==='hmac_subject_digest_zero_pii')return tr('匿名主体摘要','Pseudonymous digest','匿名化した識別子');
  if(typeof v==='boolean')return v?tr('是','Yes','はい'):tr('否','No','いいえ');
  if(typeof v==='number'){
    if(/(?:At|_at|deadline)$/i.test(k)&&v>1e11)return readableDate(new Date(v).toISOString());
    if(/(?:Micros|_micros|Cents)$/.test(k))return (/usd/i.test(k)?'US$':'¥')+(v/(/Cents$/.test(k)?100:1e6)).toLocaleString(document.documentElement.lang,{minimumFractionDigits:2,maximumFractionDigits:6});
    if(/bytes$/i.test(k))return v.toLocaleString()+' B';
    return v.toLocaleString();
  }
  if(/^\d{4}-\d\d-\d\dT/.test(v))return readableDate(v);
  if(['sharedSubjectStatus','direction','product','fundType','currency','scope'].includes(k)&&Object.hasOwn(labels,v))return label(v);
  return String(stateLabel(v));
}
function summary(title,...children){return el('details','ctl-fold',el('summary','',title),...children);}
function record(item){
  if(Array.isArray(item)){
    if(!item.length)return el('p','meta-line',tr('暂无记录','No records','データなし'));
    if(item.every(v=>typeof v!=='object'))return el('span','',item.map(label).join(' · '));
    return el('div','ctl-list',...item.map((v,i)=>summary(v?.username||v?.title||v?.name||v?.id||v?.action||'#'+(i+1),record(v))));
  }
  if(!item||typeof item!=='object')return el('span','',show('',item));
  if(item.status==='suppressed_small_sample')return el('span','ctl-chip',tr('样本不足 10，隐藏比率','Rate hidden · fewer than 10','10 件未満のため非表示'));
  if(item.status==='missing_denominator')return el('span','','—');
  if(item.status==='available'&&typeof item.value==='number')return el('span','',(100*item.value).toFixed(1)+'% · n='+item.sampleSize);
  const grid=el('div','ctl-metrics');
  for(const [k,v] of Object.entries(item)){
    if(hide.test(k)||k==='dsStatus')continue;
    if(v&&typeof v==='object')grid.append(el('section','ctl-group',el('h4','',label(k)),record(v)));
    else grid.append(el('div','ctl-metric',el('span','',label(k)),el('strong','',show(k,v))));
  }
  return grid;
}
const text=(key,required=true,type='text',value='')=>({key,type,required,value});
const select=(key,options,value)=>({key,options,value});
const num=(key,value='',min=1)=>({...text(key,true,'number',value),min});
const check=(key,value=false)=>({...text(key,false,'checkbox',value)});
const note=()=>({...text('reason'),minLength:5,maxLength:500});
const instant=k=>text(k,false,'datetime-local');
const range=['7','30','90','365'],products=['all','aeris','ds'];
const pages={
  overview:'overview',users:'users',wallet:'wallet/overview',orders:'wallet/orders',ledger:'wallet/ledger',
  reconciliation:'wallet/reconciliation',adjustments:'wallet/adjustments',finance:'finance/analytics',expenses:'finance/expenses',
  ai:'ai/overview',storage:'storage/overview',growth:'growth/overview',moderation:'moderation/queue',ops:'ops/overview',
  alerts:'alerts',config:'config',audit:'audit',dsAudit:'audit/ds',support:'support-access'
};
function inputFor(spec){
  const {key,options,value,type}=spec;
  const field=el('label',type==='checkbox'?'ctl-check':'',el('span','',spec.title||label(key)));
  const node=el(options?'select':'input');
  node.name=key;
  if(options)for(const v of options)node.append(new Option(label(v),v));
  else node.type=type;
  if(type==='checkbox')node.checked=!!value;
  else if(value!=null)node.value=String(value);
  for(const p of ['required','min','max','minLength','maxLength','step','readOnly'])if(spec[p]!=null)node[p]=spec[p];
  field.append(node);
  return field;
}
import { accountSessionHeaders } from '../core/session.js?release=20261221-aeris-v70-accounts';

export function parseAdjustmentYuan(value){
  const match=/^(\d{1,7})(?:\.(\d{1,6}))?$/.exec(value);
  if(!match)return null;
  const amount=Number(match[1]+(match[2]||'').padEnd(6,'0'));
  return amount>0 && amount<=1_000_000_000_000?amount:null;
}
function walletFailure(code){
  switch(String(code||'').toUpperCase()){
    case 'USER_NOT_FOUND':return tr('找不到用户。','User not found.','ユーザーが見つかりません。');
    case 'TARGET_DELETED':case 'ACCOUNT_DELETED':case 'ACCOUNT_ERASED':return tr('账户已注销。','Account closed.','退会済みです。');
    case 'TARGET_SUSPENDED':case 'ACCOUNT_SUSPENDED':case 'WALLET_FROZEN':case 'TARGET_UNAVAILABLE':return tr('账户已停用或钱包被冻结。','Account suspended or wallet frozen.','アカウント停止またはウォレット凍結中です。');
    case 'FORBIDDEN':case 'ADMIN_REQUIRED':return tr('权限不足。','Insufficient permissions.','権限がありません。');
    case 'TARGET_NOT_FOUND':case 'WALLET_NOT_INITIALIZED':return tr('共享钱包尚未初始化。','Shared wallet not initialized.','共有ウォレットが未初期化です。');
    case 'INSUFFICIENT_FUNDS':return tr('可用余额不足，请核对预占。','Insufficient available funds. Check holds.','利用可能残高が不足しています。保留額を確認してください。');
    case 'DS_ONBOARDING_PENDING':return tr('DS 账户尚未完成注册。','DS registration is incomplete.','DS の登録が未完了です。');
    case 'MERGE_LOCKED':case 'ERASURE_FENCED':return tr('账户合并或注销处理中，钱包操作暂停。','Wallet locked during account merge or closure.','統合・退会処理中のため操作できません。');
    case 'IDENTITY_CONFLICT':return tr('两站身份冲突，请先核对关联。','Check the conflicting account link.','連携アカウントが一致しません。');
    case 'WALLET_INELIGIBLE':case 'INELIGIBLE':return tr('该账户没有共享钱包资格。','Account not eligible for a shared wallet.','共有ウォレットの利用資格がありません。');
    case 'INVALID_GIFT_EXPIRY':return tr('请选择 1 天至 10 年内的到期时间。','Choose an expiry between 1 day and 10 years away.','有効期限は1日後から10年後までです。');
    case 'UNAVAILABLE':case 'DS_UNAVAILABLE':case 'SERVICE_UNAVAILABLE':return tr('DS 服务暂不可用。','DS service unavailable.','DS サービスを利用できません。');
    default:if(/signature|signed_request/i.test(code))return tr('跨站签名未通过。','Cross-site signature rejected.','サイト間署名が無効です。');
  }
}

export function mountControlCenter(root,host,switchAdminView){
  if(!root||root.childElementCount)return;
  const {api,apiGet,isAdmin,state}=host;
  const navigation=el('nav','ctl-nav'),filters=el('div'),body=el('div','ctl-body'),status=el('p','ctl-status');
  const groups={
    adminOverviewView:['overview'],
    adminGrowthView:['growth'],adminStorageView:['storage'],adminAiView:['ai'],
    adminUsersView:['directory','users','support'],
    adminRechargeView:['requests','wallet','orders','ledger','reconciliation','adjustments'],
    adminCostView:['costs','finance','expenses'],
    adminPublicContentView:['public','moderation'],
    adminObservabilityView:['monitor','ops','alerts'],
    adminAuditView:['history','audit','dsAudit','config'],
  };
  const original={
    directory:'用户管理|User directory|ユーザー管理',requests:'admin.requests',
    costs:'admin.cost',public:'内容管理|Manage content|コンテンツ管理',
    monitor:'admin.diagnostics',history:'站内日志|Site logs|サイトログ',
  };
  root.append(navigation,filters,status,body);status.role='status';
  const admin=document.getElementById('adminPanel');
  let selected,section,target,page=1,query={},epoch=0,busy=false,modal,owner;
  const valid=run=>run===epoch && !admin.classList.contains('hidden') && root.closest('.admin-view.active') && owner===state.session && isAdmin();
  let pendingPage=1;
  const lockKey=()=> 'aeris.v74.pending.'+state.account.id;
  function reset(){
    epoch++;modal?.close();modal?.remove();modal=null;
    body.removeAttribute('aria-busy');body.replaceChildren();filters.replaceChildren();status.textContent='';busy=false;
  }
  function failure(e){
    const protectedMessage=tr('安全规则禁止此操作。','This action is protected.','保護された操作です。');
    const msg={
      root_protected:tr('不能修改所有者权限。','Owner access is protected.','所有者権限は変更できません。'),
      impersonation_forbidden:protectedMessage,e2ee_decryption_forbidden:protectedMessage,e2ee_forbidden:protectedMessage,
      storage_guardrail_violation:tr('不可绕过存储保护。','Storage protection cannot be bypassed.','保護期間は無効化できません。'),
      confirmation_token_stale:tr('预览已失效，请重新预览。','Preview expired. Preview again.','再度プレビューしてください。'),
      ds_config_sync_failed:tr('DS 同步失败，保留原配置。','DS sync failed. Previous settings remain active.','DS 同期失敗。旧設定を維持します。'),
      security_prompt_cancelled:tr('已取消','Cancelled','キャンセル済み'),
    };
    return e.status===401?tr('请重新登录','Sign in again','再ログインしてください'):msg[e.code]||walletFailure(e.code)||e.message||tr('请求失败','Request failed','失敗しました');
  }
  function say(text){status.textContent=text;}
  function task(fn){
    const run=epoch;
    return async()=>{
      if(!valid(run)||busy)return;
      busy=true;body.setAttribute('aria-busy','true');
      try{await fn(run);}
      catch(e){if(valid(run)){say(failure(e));status.scrollIntoView({block:'nearest'});}}
      finally{if(run===epoch){busy=false;body.removeAttribute('aria-busy');}}
    };
  }
  const act=(txt,fn,cls)=>button(txt,task(fn),cls);
  function form(specs,submit,fn){
    const f=el('form','ctl-form',...specs.map(inputFor));
    const send=el('button','button-secondary',submit);send.type='submit';f.append(send);
    f.addEventListener('submit',e=>{
      e.preventDefault();
      const data={};
      for(const spec of specs){
        const n=f.elements.namedItem(spec.key);
        if(n.disabled)continue;
        const v=n.value.trim();
        if(n.type==='checkbox')data[n.name]=n.checked;
        else if(v||n.required)data[n.name]=n.type==='number'?Number(v):n.type==='datetime-local'?new Date(v).toISOString():v;
      }
      task(run=>fn(data,run,f))();
    });
    return f;
  }
  function confirmSheet(head,data,send){
    const run=epoch;
    const box=el('dialog','ctl-dialog'),title=el('h2','',head),agree=inputFor({...check('confirm'),title:tr('我已核对变更及影响','I reviewed the changes and impact','変更内容と影響を確認しました')});
    const cancel=button(label('cancel'),()=>box.close(),'button-ghost');
    const submit=act(label('confirm'),async()=>{
      if(!agree.querySelector('input').checked||!valid(run))return;
      box.close();
      await send();
    });
    submit.disabled=true;
    agree.onchange=()=>{submit.disabled=!agree.querySelector('input').checked;};
    box.append(title,record(data),agree,el('div','action-row compact',cancel,submit));
    box.setAttribute('aria-label',head);box.addEventListener('close',()=>box.remove(),{once:true});
    title.tabIndex=-1;title.autofocus=true;
    root.append(box);modal=box;box.showModal();title.focus();box.scrollTop=0;
  }
  async function write(path,payload={},scope,method='POST',operation){
    const run=epoch;
    if(!valid(run))return;
    const key=lockKey();
    if(operation&&localStorage.getItem(key))throw Error(stateLabel('reconcile_required'));
    const grant=scope?await host.task27Ui.stepup(scope):undefined;
    if(!valid(run))return;
    if(operation){
      if(localStorage.getItem(key))throw Error(stateLabel('reconcile_required'));
      localStorage.setItem(key,operation);
    }
    try{
      const data=await api(base+path,{...payload,grant},{method});
      if(operation&&!['posted','reversed','failed'].includes(data.state)){if(valid(run)){await load();say(stateLabel(data.state)+' · '+operation);}return;}
      if(operation&&localStorage.getItem(key)===operation)localStorage.removeItem(key);
      if(!valid(run))return;
      await load();
      if(!valid(run+1))return;
      if(operation){
        const receipt=summary(label('receipt')+' · '+operation,record(data));
        receipt.open=true;body.prepend(receipt);
      }
      if(!status.textContent)say(data.state?stateLabel(data.state):tr('操作已完成','Saved','完了'));
    }catch(e){
      const unknown=operation&&(!e.status||e.status>=500||e.retryable||e.code==='reconcile_required');
      if(operation&&!unknown&&localStorage.getItem(key)===operation)localStorage.removeItem(key);
      if(!valid(run))return;
      if(unknown){await load();say(stateLabel('reconcile_required')+' · '+operation);return;}
      if(scope&&['stepup_required','stepup_invalid'].includes(e.code)){
        say(tr('授权已失效，请重新验证并提交。','Grant expired. Verify and submit again.','再認証して送信してください。'));
        return;
      }
      throw e;
    }
  }
  function mutate(path,title,specs,scope,prepare=x=>x,method='POST'){
    return form(specs,title,p=>{
      const data=prepare(p);
      confirmSheet(title,data,()=>write(path,data,typeof scope==='function'?scope(data):scope,method));
    });
  }
  function tabs(){
    navigation.hidden=groups[section]?.length===1;
    navigation.setAttribute('aria-label',document.querySelector('[data-admin-view="'+section+'"]')?.textContent.trim()||'');
    navigation.replaceChildren(...(groups[section]||[]).map(k=>{
      const title=original[k];
      const b=button(!title?label(k):title.startsWith('admin.')?t(title):tr(...title.split('|')),()=>{if(!busy)go(k);},'button-ghost');
      b.dataset.section=k;b.setAttribute('aria-current',String(k===selected));return b;
    }));
  }
  function showAdminSection(view,tab,params){
    reset();
    section=view;pendingPage=1;
    selected=groups[view]?.includes(tab)?tab:groups[view]?.[0];target=params?.target;query={};page=1;
    if(!selected){root.hidden=true;return;}
    document.getElementById(view).prepend(root);
    root.hidden=false;
    void load();
  }
  function go(k,params={}){
    if(!groups[section]?.includes(k))return;
    target=undefined;
    selected=k;page=pendingPage=1;query=params;load();
  }
  const degraded=()=>tr('DS 暂不可用，仅显示可核实的数据。','DS unavailable. Only verified data is shown.','DS に接続できません。確認できるデータを表示します。');
  function requestParams(){
    if(selected!=='finance'||!query.from||!query.to)return query;
    const from=new Date(query.from+'T00:00:00+08:00').toISOString();
    const to=new Date(Date.parse(query.to+'T00:00:00+08:00')+86400000).toISOString();
    return {from,to};
  }
  async function load(){
    reset();tabs();
    owner=state.session;
    const run=epoch,k=selected;
    root.classList.toggle('ctl-extra',!!pages[k] && k!=='overview');
    if(!pages[k]||!valid(run))return;
    const specs=[];
    if(['overview','ai','growth','finance'].includes(k))specs.push(select('days',range,'30'));
    if(['overview','users','orders'].includes(k))specs.push(select('product',products,'all'));
    if(k==='finance')specs.push({...text('from',false,'date'),title:tr('起始日','From','開始日')},{...text('to',false,'date'),title:tr('结束日','To','終了日')});
    if(k==='users')specs.push(text('q',false));
    if(k==='ledger')specs.push(text('subject',false));
    if(k==='audit')specs.push(text('domain',false));
    if(k==='support')specs.push(text('userId',false),select('status',['all','active','requested','revoked','rejected','expired']));
    if(k==='moderation')specs.push(select('status',['open','resolved','dismissed','all']));
    if(k==='alerts')specs.push(select('severity',['all','info','warn','error','critical']),select('status',['all','open','acknowledged','escalated','resolved']));
    for(const spec of specs){
      spec.value=query[spec.key]??spec.value??spec.options?.[0];
      if(spec.value)query[spec.key]=spec.value;
    }
    const controls=form(specs,label('refresh'),p=>{
      if(k==='finance'&&(!!p.from!==!!p.to||p.from&&p.from>p.to))throw Error(tr('请填写完整且有效的日期范围。','Enter a complete date range.','正しい日付範囲を指定してください。'));
      query=p;page=1;return load();
    });
    filters.append(controls);
    say(tr('加载中…','Loading…','読み込み中…'));
    try{
      const data=await apiGet(base+pages[k]+'?'+new URLSearchParams({...requestParams(),page,limit:20}));
      if(!valid(run))return;
      say(data.dsStatus==='unavailable'?degraded():'');
      await render(k,data);
      if(!valid(run))return;
      if(data.page){
        const next=act(tr('下一页','Next','次へ'),()=>{page++;return load();});
        const prev=act(tr('上一页','Previous','前へ'),()=>{page--;return load();});
        prev.disabled=page<=1;next.disabled=!Object.values(data).some(a=>Array.isArray(a)&&a.length>=data.limit);
        body.append(el('div','action-row compact',prev,String(page),next));
      }
    }catch(e){if(valid(run))say(failure(e));}
  }
  function people(data){
    for(const [name,users] of [['Aeris',data.aerisUsers],['DS',data.dsUsers]]){
      if(!users||!users.length)continue;
      body.append(el('h3','',name));
      for(const u of users){
        const subject=name==='Aeris'?u.id:u.subject||u.aerisSubject;
        const row=summary(u.username||u.displayName||subject||u.id,record(u));
        body.append(row);
        if(!subject)continue;
        row.append(act(label('view'),async run=>{
          const path='users/'+id(subject);
          const detail=await apiGet(base+path);
          if(!valid(run))return;
          const user=detail.aeris.user;
          row.replaceChildren(el('summary','',user.username||subject),record(detail));
          if(detail.dsStatus==='unavailable')row.append(el('p','',degraded()));
          row.append(act(label('support'),()=>go('support',{userId:subject})));
          if(user.isRootOwner||user.deleted||user.id===state.account.id)return;
          row.append(act(label('adjustments'),()=>switchAdminView('adminRechargeView','adjustments',{target:{id:subject,username:user.username}})));
          const actions=[user.banned?'unban':'ban','revoke_sessions','membership_revoke','gift_code_revoke'];
          if(detail.dsStatus==='available')actions.push('ds_restrict','ds_unrestrict');
          const f=mutate(path+'/action',label('confirm'),[select('action',actions),text('membershipId'),text('codeId'),note()],
            p=>'user_action:'+p.action+':'+subject,p=>({...p,operationId:crypto.randomUUID()}));
          const change=()=>{for(const [field,action] of [['membershipId','membership_revoke'],['codeId','gift_code_revoke']]){
            const input=f.elements.namedItem(field);
            input.disabled=f.elements.namedItem('action').value!==action;input.parentElement.hidden=input.disabled;
          }};
          change();f.onchange=change;row.append(f);
        }));
      }
    }
    if(!data.aerisUsers?.length&&!data.dsUsers?.length)body.append(record([]));
  }
  function adjustmentForm(user){
    const f=form([select('product',['shared','aeris','ds']),select('fundType',['paid','gift']),select('direction',['credit','debit']),
      {...text('amountYuan'),maxLength:14},select('expiryMode',['defaultExpiry','customExpiry']),text('giftExpiresAt',true,'datetime-local'),
      {...text('sourceRef',false),maxLength:160},note()],label('preview'),async(p,run)=>{
      const amountMicros=parseAdjustmentYuan(p.amountYuan);
      if(!amountMicros)throw Error(tr('请输入大于 0 且不超过 100 万的金额，最多 6 位小数。','Enter up to CNY 1,000,000, greater than zero, with at most 6 decimals.','100 万元以下の正の金額を小数点以下 6 桁までで入力してください。'));
      if(p.reason.length<5)throw Error(tr('理由至少 5 个字。','Give a reason of at least 5 characters.','理由を5文字以上入力してください。'));
      const data={targetUserId:user.id,amountMicros,product:p.product,fundType:p.fundType,direction:p.direction,
        currency:'CNY',reason:p.reason,sourceRef:p.sourceRef||''};
      if(p.giftExpiresAt)data.giftExpiresAt=Date.parse(p.giftExpiresAt);
      const value=await api(base+'wallet/adjustments/preview',data);
      if(!valid(run))return;
      const {giftExpiresAtIso,...preview}=value.preview;
      if(!preview.eligible){
        result.replaceChildren(el('p','ctl-status',walletFailure(preview.errorCode)||preview.errorCode||label('error')),record(preview));return;
      }
      if(preview.targetUserId!==user.id||preview.amountMicros!==amountMicros||preview.fundType!==p.fundType||preview.direction!==p.direction||!value.confirmationToken)
        throw Error(tr('预览与输入不符。','Preview does not match the request.','入力とプレビューが一致しません。'));
      if(p.expiryMode){
        if(!Number.isSafeInteger(preview.giftExpiresAt))throw Error(walletFailure('invalid_gift_expiry'));
        data.giftExpiresAt=preview.giftExpiresAt;
      }
      const operationId=crypto.randomUUID();
      confirmSheet(label('adjustments')+' · '+user.username,{operationId,...preview,expiresAt:value.expiresAt},()=>write('wallet/adjustments',
        {...data,operationId,confirm:true,confirmationToken:value.confirmationToken},'wallet_adjust:'+operationId,'POST',operationId));
    });
    const result=el('div');
    f.elements.amountYuan.inputMode='decimal';
    f.elements.amountYuan.placeholder='10.00';
    const update=()=>{
      result.replaceChildren();
      const gift=f.elements.fundType.value==='gift'&&f.elements.direction.value==='credit';
      const choice=f.elements.expiryMode,date=f.elements.giftExpiresAt;
      choice.closest('label').hidden=choice.disabled=!gift;
      date.closest('label').hidden=date.disabled=!gift||choice.value!=='customExpiry';
    };
    f.dataset.draft='adjustment';f.onchange=update;update();body.append(f,result);
  }

  async function walletTarget(run){
    if(!target){
      body.append(form([text('q')],label('search'),async({q},r)=>{
        if(!q)return;
        const data=await apiGet(base+'wallet/users?'+new URLSearchParams({q,limit:25}));
        if(!valid(r))return;
        results.replaceChildren();
        for(const u of data.users){
          const pick=act(u.username+' · '+u.id,()=>{target={id:u.id,username:u.username};return load();});
          pick.disabled=u.isRootOwner||u.id===state.account.id;
          results.append(pick);
        }
        if(!data.users.length)results.append(record([]));
        if(data.total>data.users.length)results.append(el('p','',tr('请缩小范围或输入完整 ID。','Refine your search or enter the exact ID.','検索条件を絞るか ID を指定してください。')));
      }));
      const results=el('div','ctl-list');body.append(results);return;
    }
    const user=target;
    body.append(el('h3','',user.username+' · '+user.id),act(label('changeUser'),()=>{target=undefined;return load();},'button-ghost'));
    const info=await api(base+'wallet/status',{targetUserId:user.id});
    if(!valid(run))return;
    if(info.targetUserId!==user.id)throw Error(label('error'));
    const {userId,ownerId,flags,balance,sharedSubjectStatus,walletInitialized,walletEligible,hasDsAccount}=info;
    body.append(record({sharedSubjectStatus,walletEligible,walletInitialized,hasDsAccount}));
    if(balance)body.append(record(balance));
    if(flags)body.append(summary(label('flags'),record({userId,ownerId,...flags})));
    if(info.errorCode)body.append(el('p','ctl-status',walletFailure(info.errorCode)||info.errorCode));
    if(info.dsStatus!=='available'||info.walletEligible!==true||user.id===state.account.id)return;
    if(info.walletInitialized===false){
      body.append(form([note()],label('initialize'),p=>{
        const request={targetUserId:user.id,...p};
        confirmSheet(label('initialize'),{username:user.username,...request},()=>write('wallet/initialize',request));
      }));
    }else if(info.walletInitialized===true){
      const settings=await apiGet(base+'config');
      if(!valid(run))return;
      adjustmentForm(user);
      const choice=body.querySelector('[name=expiryMode]');
      const days=settings.connected?settings.active.config.recharge.defaultGiftExpiryDays:90;
      if(Number.isSafeInteger(days))choice.options[0].text=tr('默认（'+days+' 天）','Default ('+days+' days)','標準（'+days+' 日）');
    }
  }

  async function adjustments(d,run){
    const pending=localStorage.getItem(lockKey());
    const lookup=el('div'),list=el('div','ctl-list');
    const showOperation=async(operation,r)=>{
      const value=await apiGet(base+'wallet/adjustments/'+id(operation));
      if(!valid(r))return;
      const op=value.operationId;
      lookup.replaceChildren(record(value));
      if(value.local&&value.dsStatus==='available'&&(value.canReconcile||value.canReplay)){
        const replay=value.canReplay===true&&!value.canReconcile;
        const action=label(replay?'replayOriginal':'recoverReceipt');
        lookup.append(act(action,()=>confirmSheet(action,{operationId:op,...value.local},()=>write('wallet/adjustments/'+id(op)+'/reconcile',
          {replay,confirm:true},replay?'wallet_replay:'+op:null))));
      }
      if(pending&&pending===op&&['posted','failed','reversed'].includes(value.local?.state)&&!value.canReconcile&&value.dsStatus==='available'){
        lookup.append(act(tr('确认对账结果','Acknowledge result','照合結果を確認'),()=>{
          if(localStorage.getItem(lockKey())===op)localStorage.removeItem(lockKey());
          return load();
        }));
      }
      lookup.scrollIntoView({block:'nearest'});
    };
    if(pending)body.append(el('strong','ctl-chip',stateLabel('reconcile_required')+' · '+pending),act(label('reconciliation'),()=>go('reconciliation')));
    body.append(form([text('operationId',true,'text',pending||'')],label('originalOperation'),(p,r)=>showOperation(p.operationId,r)),lookup,list);
    const data=await apiGet(base+'wallet/adjustments/pending?limit=50&page='+pendingPage);
    if(!valid(run))return;
    const ops=data.pending;
    if(ops.length)list.append(el('h3','',label('pendingList')));
    for(const op of ops)list.append(act(op.operationId+' · '+op.targetUserId+' · '+show('amountMicros',op.amountMicros),r=>showOperation(op.operationId,r)));
    if(pendingPage>1)list.append(act(tr('上一页未决操作','Previous pending operations','前の保留一覧'),()=>{pendingPage--;return load();}));
    if(ops.length===50)list.append(act(tr('下一页未决操作','Next pending operations','次の保留一覧'),()=>{pendingPage++;return load();}));
    const blocked=pending||pendingPage>1||ops.length===50||ops.some(o=>o.actorUserId===state.account.id||o.actor_user_id===state.account.id);
    if(blocked&&!pending)list.append(el('p','ctl-status',tr('请先核对未决操作。','Review pending operations first.','先に保留中の操作を確認してください。')));
    if(!blocked)await walletTarget(run);
    if(!valid(run))return;
    body.append(el('h3','',tr('调账历史','Adjustment history','調整履歴')));
    for(const item of d.adjustments){
      const op=item.operationId||item.operation_id;
      const row=summary(op+' · '+stateLabel(item.state)+' · '+show('amountMicros',item.amountMicros??item.amount_micros),record(item),
        act(label('receipt'),r=>showOperation(op,r)));
      if(item.state==='posted'&&!blocked&&!item.source_posting_id&&!item.sourcePostingId)row.append(form([note()],label('reverse'),p=>{
        const operationId=crypto.randomUUID();
        confirmSheet(label('reverse'),{...item,...p,operationId},()=>write('wallet/adjustments/'+id(item.id)+'/reverse',{...p,operationId},'wallet_reverse:'+item.id,'POST',operationId));
      }));
      body.append(row);
    }
    if(!d.adjustments.length)body.append(record([]));
  }
  async function wallet(k,d){
    if(k==='adjustments')return adjustments(d,epoch);
    if(k==='wallet'||k==='reconciliation')body.append(act(label('adjustments'),()=>go('adjustments')));
    if(k==='orders'&&d.dsStatus==='available'){
      const result=el('div');
      const detail=async(orderId,run)=>{
        const data=await apiGet(base+'wallet/orders/'+id(orderId));
        if(!valid(run))return;
        result.replaceChildren(record(data),mutate('wallet/orders/review',label('confirm'),[
          {...text('orderId',true,'text',orderId),readOnly:true},select('decision',['resolve_dispute','refund_required','cancel']),text('note')],p=>'recharge_review:'+p.orderId));
        result.scrollIntoView({block:'nearest'});
      };
      body.append(form([text('orderId')],tr('查询 DS 订单','Find DS order','DS 注文検索'),(p,run)=>detail(p.orderId,run)),result);
      for(const order of d.dsOrders||[])body.append(act(order.orderId+' · '+show('amountMicros',order.amountMicros),r=>detail(order.orderId,r),'button-ghost'));
      body.append(record({aerisOrders:d.aerisOrders,aerisRefunds:d.aerisRefunds}));return;
    }
    if(k==='reconciliation'&&d.dsStatus==='available')body.append(summary(label('release'),
      mutate('wallet/reconciliation/resolve',label('confirm'),[text('holdId'),{...text('evidenceDigest'),minLength:64,maxLength:64},note()],p=>'reconcile:'+p.holdId,p=>({...p,resolution:'release_no_charge'}))));
    body.append(record(d));
  }
  function commercialSettings(d){
    const active=d.active;
    const fields=d.fieldRegistry;
    const editor=el('div');
    body.append(el('h3','',label('active')+' · v'+active.versionNumber),record({
      status:active.status,scope:active.scope,effectiveAt:active.effectiveAt,dsSyncStatus:active.dsSyncStatus,
    }),editor);
    function edit(version){
      const draft=version.status==='draft';
      const changes=[];
      const f=form([{...note(),value:draft?version.reason:''}],label('saveDraft'),async(p,run)=>{
        const patch={};
        for(const {entry,key,field} of changes){
          let value=field.valueAsNumber;
          if(entry.unit==='CNY_micros'){
            const match=/^(\d{1,10})(?:\.(\d{1,2}))?$/.exec(field.value);
            if(!match)throw Error(label(key));
            value=Number(match[1]+(match[2]||'').padEnd(2,'0'))*10000;
          }
          if(!Number.isFinite(value)||!field.checkValidity())throw Error(label(key));
          if(value!==active.config[entry.module][key]){
            patch[entry.module]??={};patch[entry.module][key]=value;
          }
        }
        if(!Object.keys(patch).length)throw Error(tr('未修改参数。','No changes.','変更がありません。'));
        const saved=await api(base+'config/drafts',{scope:'both',patch,reason:p.reason,draftId:draft?version.id:undefined});
        if(!valid(run))return;
        await load();
        if(valid(run+1)){
          const row=Array.from(body.querySelectorAll('[data-version]')).find(n=>n.dataset.version===saved.id);
          if(row){row.open=true;row.scrollIntoView({block:'nearest'});}
        }
      });
      f.dataset.draft='settings-'+version.id;
      const search=inputFor(text('configSearch',false,'search'));
      const groups=new Map();
      for(const entry of fields){
        const [group,key]=entry.key.split('.');
        if(group!==entry.module||!Object.hasOwn(version.config[group]||{},key))continue;
        const value=version.config[group][key];
        if(!groups.has(group))groups.set(group,el('fieldset','ctl-settings',el('legend','',label(group))));
        const title=label(key)+' · '+show(key,active.config[group][key]);
        let row;
        if(entry.editable===true&&entry.classification==='editable'&&typeof value==='number'){
          const decimal=/factor|multiplier/.test(entry.unit);
          const yuan=entry.unit==='CNY_micros';
          row=inputFor(yuan?{...num(entry.key,(value/1e6).toFixed(2),0),
            title:tr(key==='memberBonus888Micros'?'会员 888 元档赠额（元）':'普通 888 元档赠额（元）',
              key==='memberBonus888Micros'?'Member bonus (CNY)':'Standard bonus (CNY)',
              key==='memberBonus888Micros'?'会員特典（元）':'通常特典（元）')+' · '+show(key,active.config[group][key]),max:entry.max/1e6,step:0.01}
            :{...num(entry.key,value,entry.min??(decimal?0.000001:0)),title:title+' ('+entry.unit+')',max:entry.max,step:decimal?'any':['minExpansionGb','maxExpansionGb'].includes(key)?10:1});
          const field=row.querySelector('input');
          changes.push({entry,key,field});
        }else row=el('p','meta-line',title+' · '+label('fixedRule'));
        row.dataset.search=(entry.key+' '+title+' '+label(group)).toLocaleLowerCase();
        groups.get(group).append(row);
      }
      search.oninput=()=>{
        const q=search.querySelector('input').value.trim().toLocaleLowerCase();
        for(const group of groups.values()){
          for(const row of group.querySelectorAll('[data-search]'))row.hidden=!row.dataset.search.includes(q);
          group.hidden=!group.querySelector('[data-search]:not([hidden])');
        }
      };
      f.addEventListener('invalid',()=>{search.querySelector('input').value='';search.oninput();},true);
      f.prepend(...groups.values());
      editor.replaceChildren(el('h4','',label('edit')+' · v'+version.versionNumber),
        el('p','ctl-status',tr('888 元档按下单时的 Aeris 计费会员资格确定赠额。账户保留期及通知提前量仅根所有者可修改。',
          'The CNY 888 bonus uses Aeris billing eligibility at order creation. Only the root owner may change account retention or notice periods.',
          '888 元の特典は注文時の Aeris 課金会員資格で決まります。アカウント保持・通知期間の変更はオーナー限定です。')),search,f);
    }
    edit(active);
    const history=[...d.versions];
    if(active.versionNumber>0&&d.baseline)history.push({versionNumber:0,config:d.baseline,status:'baseline',scope:'both'});
    for(const version of history){
      const row=summary('v'+version.versionNumber+' · '+stateLabel(version.status)+' · '+label(version.scope),
        record({reason:version.reason,effectiveAt:version.effectiveAt,dsSyncStatus:version.dsSyncStatus,
          createdBy:version.createdBy,publishedBy:version.publishedBy,diff:version.diff,impact:version.impact}));
      row.dataset.version=version.id;
      if(version.status==='draft'){
        row.append(act(label('edit'),()=>{edit(version);editor.scrollIntoView({block:'start'});}));
        const preview=form([instant('effectiveAt'),{...note(),value:version.reason}],label('preview'),async(p,run)=>{
          if(p.effectiveAt&&Date.parse(p.effectiveAt)<=Date.now())throw Error(tr('请选择未来时间或留空。','Choose a future time or leave blank.','未来の日時を指定するか空欄にしてください。'));
          const data=await api(base+'config/drafts/'+id(version.id)+'/preview',{effectiveAt:p.effectiveAt||''});
          if(!valid(run))return;
          if(data.preview.baseVersion!==active.versionNumber||data.preview.configSha256!==version.configSha256||!data.confirmationToken)
            throw Error(tr('版本已变动，请刷新后重新核对。','Version changed. Refresh and review.','版が変わりました。更新して確認してください。'));
          confirmSheet(label('publish'),{...data.preview,reason:p.reason},()=>write('config/publish',{
            ...p,draftId:version.id,confirmationToken:data.confirmationToken,confirm:true},'config_publish:'+version.id));
        });
        preview.dataset.draft='publish-'+version.id;row.append(preview);
      }else if(version.status==='baseline'||version.status==='superseded'&&version.publishedAt){
        row.append(form([note()],label('rollback'),p=>{
          const diff=[];
          for(const {key:path} of fields){
            const [group,key]=path.split('.');
            const before=active.config[group]?.[key],after=version.config[group]?.[key];
            if(before!==after)diff.push({path,before,after});
          }
          const targetVersionNumber=version.versionNumber;
          confirmSheet(label('rollback'),{...p,targetVersionNumber,diff},()=>write('config/rollback',{...p,targetVersionNumber,confirm:true},'config_rollback:'+targetVersionNumber));
        }));
      }
      body.append(row);
    }
    body.append(summary(label('auditTrail'),record(d.audits)));
  }
  function config(d){
    if(d.editable===true&&d.connected===true&&Array.isArray(d.fieldRegistry))return commercialSettings(d);
    body.append(el('p','ctl-status',tr(
      '仅供核对。下列配置尚未接入业务，无法编辑。实际收费、权益和保留期限以对应业务规则为准。',
      'Read only. These reference values are not connected to live services. Each service applies its own billing, access and retention rules.',
      '参照専用です。各設定は業務に未接続で、編集できません。課金、権利、保持期間には各サービスの規則が適用されます。'
    )),summary(label('activeConfig')+' · v'+d.active.versionNumber,record(d.active.config)));
    for(const v of d.versions)body.append(summary('v'+v.versionNumber+' · '+v.scope,record(v.config)));
    body.append(summary(label('auditTrail'),record(d.audits)));
  }
  function finance(k,d){
    if(k==='finance'){
      const hasDsCosts=d.dsStatus==='available'&&Number.isFinite(d.costs?.dsTotalCalls);
      const complete=hasDsCosts&&d.profitability?.isComplete===true;
      if(!complete)body.append(el('p','ctl-status',tr('成本不完整，暂不计算双站利润和盈亏平衡。','Costs are incomplete. Combined profit and break-even are unavailable.','費用が不明のため両サイトの利益と損益分岐点は表示できません。')));
      body.append(el('strong','ctl-chip',stateLabel(complete?d.completeness:'incomplete_unknown')),el('p','meta-line',tr('充值属于负债，赠额面值不计入收入。经营统计不用于报税。','Deposits are liabilities. Gifts are excluded from revenue. For operations only.','入金は負債です。付与額は収益に含めません。経営管理用の集計です。')));
      const line=el('div','action-row compact');
      const granularity=inputFor(select('granularity',['summary','daily','monthly']));
      if(hasDsCosts)line.append(granularity);
      if(hasDsCosts)for(const fmt of ['csv','json'])line.append(act(tr('导出 ','Export ','出力 ')+fmt.toUpperCase(),async run=>{
        const r=await fetch(base+'finance/export?'+new URLSearchParams({...requestParams(),format:fmt,granularity:granularity.querySelector('select').value}),{cache:'no-store',redirect:'error',headers:accountSessionHeaders(owner)});
        if(!r.ok)throw Object.assign(Error(r.statusText),{status:r.status});
        const file=await r.blob();
        if(!valid(run))return;
        const link=el('a');link.href=URL.createObjectURL(file);link.download='aeris-'+query.days+'d.'+fmt;link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      }));
      body.append(line);
      const sections=['cashflow','liability','revenue','gifts','costs'];
      if(complete)sections.push('profitability','breakEven');
      for(const section of sections)body.append(el('h3','',label(section)),record(d[section]));
      for(const key of ['dailyTrend','monthlyTrend'])if(d[key])body.append(summary(label(key),record(d[key])));
      return;
    }
    function expense(x={}){
      const specs=[text('name'),select('category',['server','cloudflare','chatgpt','google_ai_pro','domain','email','other']),num('amountMinor'),
        select('currency',['CNY','USD','JPY','EUR']),text('fxRateToCny',false),text('fxSource',false),instant('fxObservedAt'),
        select('billingCycle',['monthly','one_time','quarterly','yearly']),text('allocationStart',true,'datetime-local'),
        text('allocationEnd',true,'datetime-local'),text('evidenceRef',false),text('note',false)];
      for(const spec of specs){
        const v=x[spec.key];
        if(v==null||v==='')continue;
        if(spec.type==='datetime-local'){
          const date=new Date(v);if(Number.isFinite(+date))spec.value=new Date(+date-date.getTimezoneOffset()*60000).toISOString().slice(0,16);
        }else spec.value=v;
      }
      const f=mutate('finance/expenses'+(x.id?'/'+id(x.id):''),label('save'),specs,null,p=>p,x.id?'PATCH':'POST');
      f.dataset.draft='expense-'+(x.id||'new');return f;
    }
    body.append(summary(tr('新增费用','Add expense','費用を登録'),expense()));
    for(const item of d.expenses){
      const row=summary(item.name+' · '+stateLabel(item.status),record(item));
      if(item.status==='active')row.append(summary(label('edit'),expense(item)),mutate('finance/expenses/'+id(item.id)+'/archive',label('archive'),[note()]));
      body.append(row);
    }
  }
  function alerts(d){
    const actions=el('div','action-row compact');
    for(const [path,title] of [['evaluate',tr('评估告警','Evaluate alerts','アラート評価')],['deliveries/retry',tr('重试失败投递','Retry failures','送信再試行')]])
      actions.append(act(title,()=>confirmSheet(title,{},()=>write('alerts/'+path))));
    body.append(actions);
    for(const c of d.channels){
      const row=summary(label(c.channel)+' · '+(c.enabled?label('enabled'):tr('未启用','Off','無効')),record({...c,recipients:undefined}));
      const external=c.channel!=='in_app';
      const telegram=c.channel==='telegram';
      if(external){
        if(!d.providers?.[c.channel])row.append(el('p','ctl-status',tr('发送服务未配置，启用后也无法投递。','Delivery service unavailable, even if enabled.','送信サービス未設定のため配信できません。')));
        if(!c.recipients.length)row.append(el('p','ctl-status',tr('未设置授权收件人','No authorized recipient','承認済みの宛先なし')));
        row.append(el('p','meta-line',tr('仅填写已授权的接收地址。启用后，告警可能发送到站外。','Use an authorized destination only. Enabling sends alerts off-site.','承認済みの宛先のみ指定してください。有効にすると外部に通知されます。')));
      }
      const recipient=external?{...text('recipients',false,telegram?'text':'email',c.recipients.join(',')),
        title:telegram?tr('Telegram 数字会话 ID','Telegram numeric chat ID','Telegram 数字チャット ID'):tr('告警邮箱','Alert email','通知先メール')}:
        text('recipients',false,'text',c.recipients.join(','));
      const timing=external?[]:[select('mode',['immediate','digest'],c.mode),num('escalationMinutes',c.escalationMinutes),num('throttleMinutes',c.throttleMinutes)];
      const editor=mutate('alerts/channels/'+c.channel,label(c.channel)+' · '+label('save'),[check('enabled',c.enabled),select('minSeverity',['info','warn','error','critical'],c.minSeverity),...timing,
        recipient],'alert_channel:'+c.channel,p=>{
          const recipients=(p.recipients||'').split(',').map(x=>x.trim()).filter(Boolean);
          if(external&&(recipients.length>1||p.enabled&&!recipients.length||telegram&&recipients.length&&!/^-?[1-9]\d{0,18}$/.test(recipients[0])))
            throw Error(tr('请填写一个有效的授权接收人。','Enter one authorized recipient.','承認済みの宛先を1件入力してください。'));
          return {mode:c.mode,escalationMinutes:c.escalationMinutes,throttleMinutes:c.throttleMinutes,...p,recipients};
        },'PUT');
      if(external)editor.dataset.channel=c.channel;
      row.append(editor);
      body.append(row);
    }
    for(const a of d.events){
      const row=summary(a.severity+' · '+(a.title||a.summary||a.id)+' · '+stateLabel(a.status),record(a));
      if(a.status!=='resolved')row.append(mutate('alerts/'+id(a.id)+'/action',label('confirm'),[select('action',['claim','acknowledge','escalate','resolve']),text('note',false)]));
      if(a.deliveries?.some(v=>v.status==='failed'))row.append(act(tr('重试投递','Retry delivery','再送'),()=>confirmSheet(a.id,{eventId:a.id},()=>write('alerts/deliveries/retry',{eventId:a.id}))));
      body.append(row);
    }
    if(!d.events.length)body.append(record([]));
  }
  function support(d){
    const specs=[text('userId',true,'text',query.userId),{...text('purpose'),minLength:5},{...num('durationMinutes',60,15),max:1440},
      ...Object.keys(scopes()).map(k=>check(k))];
    const request=mutate('support-access/request',tr('申请临时授权','Request access','許可を申請'),specs,null,p=>{
      const selected=Object.keys(scopes()).filter(s=>p[s]);
      if(!selected.length)throw Error(tr('请选择授权范围','Choose a scope','範囲を選択してください'));
      return {userId:p.userId,purpose:p.purpose,durationMinutes:p.durationMinutes,scopes:selected};
    });
    request.dataset.draft='support';body.append(request);
    for(const g of d.grants){
      const path='support-access/'+id(g.id);
      const row=summary(stateLabel(g.status)+' · '+g.purpose,record(g));
      if(g.status==='active'&&g.grantedToAdminId===state.account.id){
        const result=el('div');
        row.append(form([select('scope',g.scopes)],label('view'),async(p,run)=>{
          const value=await api(base+path+'/inspect',p);
          if(valid(run))result.replaceChildren(record(value));
        }),result);
      }
      if(['active','requested'].includes(g.status))row.append(mutate(path+'/revoke',tr('撤销','Revoke','取消'),[note()]));
      body.append(row);
    }
  }
  async function render(k,d){
    if(k==='overview'){
      const top=el('div','ctl-headline');
      for(const [field,v] of [['deduplicatedActiveUsers',d.dedup.deduplicatedActiveUsers],['sharedActiveUsers',d.dedup.sharedActiveUsers],
        ['paidMembershipOrders',d.aeris?.paidMembershipOrders],['openTask74Alerts',d.risks.openTask74Alerts]]){
        top.append(el('div','',el('span','',label(field)),el('strong','',show(field,v))));
      }
      body.append(top,record({aeris:d.aeris,ds:d.ds,risks:d.risks}),summary(label('dedup'),record(d.dedup)));
    }else if(k==='users')people(d);
    else if(['wallet','orders','ledger','adjustments','reconciliation'].includes(k))await wallet(k,d);
    else if(k==='config')config(d);
    else if(['expenses','finance'].includes(k))finance(k,d);
    else if(k==='alerts')alerts(d);
    else if(k==='support')support(d);
    else if(k==='ai'){
      body.append(el('p','ctl-chip',tr('GPT 赠额硬上限','GPT grant cap','GPT 付与上限')+' · US$'+d.guardrails.openaiGrantHardCapUsd+' · '+tr('禁止现金补足','No cash backfill','現金補填なし')),record(d));
      if(d.dsStatus==='available'&&d.ds?.models?.length){
        const models=d.ds.models;
        const f=mutate('ai/models/policy',label('save'),[select('modelId',models.map(m=>m.id)),check('enabled'),note()],p=>'model_policy:'+p.modelId);
        const update=()=>{f.elements.enabled.checked=!!models.find(m=>m.id===f.elements.modelId.value)?.enabled;};
        f.elements.modelId.addEventListener('change',update);update();body.prepend(f);
      }
    }else if(k==='storage'){
      const result=el('div');
      body.append(record(d),form([text('subject')],label('search'),async(p,run)=>{
        const x=await apiGet(base+'storage/subjects/'+id(p.subject));
        if(valid(run))result.replaceChildren(record(x));
      }),act(tr('预检清理条件','Check cleanup eligibility','削除条件の確認'),async run=>{
        const x=await api(base+'storage/actions',{action:'dry_run_cleanup_check'});
        if(valid(run))result.replaceChildren(record(x));
      }),result);
    }else if(k==='moderation'){
      body.append(el('p','',tr('仅展示公开内容及举报','Only public and reported content','公開・通報コンテンツのみ')));
      for(const [source,items] of [['aeris',d.aerisReports],['ds',d.dsReports]]){
        for(const item of items??[]){
          const row=summary(label(source)+' · '+(item.reason||item.id),record(item));
          if(item.status==='open')row.append(mutate('moderation/action',label('confirm'),[select('decision',source==='ds'?['resolve']:['resolve','dismiss']),text('note')],null,p=>({...p,source,reportId:item.id})));
          body.append(row);
        }
      }
      if(!d.aerisReports?.length&&!d.dsReports?.length)body.append(record([]));
    }else if(k==='audit'){
      const output=el('strong','ctl-chip');
      body.append(act(label('verify'),async run=>{
        const x=await apiGet(base+'audit/verify');
        if(valid(run))output.textContent=(x.valid?tr('验证通过','Verified','検証済み'):tr('校验失败','Invalid','検証失敗'))+' · '+x.checked+(x.brokenSeq?' / '+x.brokenSeq:'');
      }),output,record(d.entries));
    }else if(k==='dsAudit')body.append(record(d.entries));
    else if(k==='ops'){
      const {disasterRecovery:dr,scheduler,...other}=d;
      body.append(el('h3','',label('scheduler')));
      if(scheduler?.endedAt){
        const {reason,status,releases,...times}=scheduler;
        body.append(el('strong','ctl-chip',label(status)+(scheduler.exitCode?' · '+label(reason):'')),record(times));
        body.append(el('h3','',tr('主线检查与生产部署','Main branch checks and production','メインブランチの検証と本番環境')),
          el('p','meta-line',tr('每小时采集，观察时间','Hourly observation','毎時の確認時刻')+' · '+show('observedAt',scheduler.observedAt)));
        if(scheduler.overdue)body.append(el('strong','ctl-status',label('stale')));
        for(const [site,repo] of [['aeris','thewyj.uk'],['ds','ds.thewyj.uk']]){
          const release=releases?.[site],missing=tr('未获取','Unavailable','未取得');
          const title=el('h4','',site==='aeris'?'Aeris':'DS');
          const ci=el('a','button-link',release?.run?'CI · '+release.ci+' · '+release.sha.slice(0,8):'CI · '+missing);
          ci.href='https://github.com/WYJ0904/'+repo+'/actions'+(release?.run?'/runs/'+release.run:'');
          ci.target='_blank';ci.rel='noopener noreferrer';
          const pages=el('span','',release?.version?'Pages · '+release.pages+' · '+release.deployed.slice(0,8)+' · '+release.version.slice(0,8):'Pages · '+missing);
          body.append(el('div','action-row compact',title,ci,pages));
          if(release?.sha&&release?.deployed&&release.sha!==release.deployed)
            body.append(el('p','ctl-status',tr('主线检查与线上提交不同。','CI and production commits differ.','検証と本番のコミットが異なります。')));
        }
      }else body.append(el('p','ctl-status',tr('未收到可验证的调度回执。','No verifiable scheduler receipt.','検証可能な実行記録がありません。')));
      body.append(record(other),el('h3','',label('disasterRecovery')),
        el('p','ctl-status',tr('历史回执不代表当前调度健康。','Past receipts do not establish current scheduler health.','過去の記録から現在の稼働状況は判断できません。')),record(dr));
    }else body.append(record(d));
  }
  new MutationObserver(()=>{
    if(admin.classList.contains('hidden')){reset();root.hidden=true;selected=section=undefined;query={};page=1;}
  }).observe(admin,{attributes:true,attributeFilter:['class']});
  new MutationObserver(async()=>{
    if(!section)return;
    tabs();
    if(!valid(epoch))return;
    const drafts=[];
    for(const form of body.querySelectorAll('form[data-draft]')){
      drafts.push([form.dataset.draft,Array.from(form.elements).filter(n=>n.name).map(n=>[n.name,n.value,n.checked])]);
    }
    const next=epoch+1;
    await load();
    if(!valid(next))return;
    for(const [key,values] of drafts){
      const f=Array.from(body.querySelectorAll('form[data-draft]')).find(n=>n.dataset.draft===key);
      if(!f)continue;
      for(const [name,value,checked] of values){
        const n=f.elements.namedItem(name);
        if(!n)continue;
        if(n.type==='checkbox')n.checked=checked;
        else n.value=value;
        if(n.tagName==='SELECT')n.dispatchEvent(new Event('change',{bubbles:true}));
      }
      f.closest('details.ctl-fold')?.setAttribute('open','');
    }
  }).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  return showAdminSection;
}
