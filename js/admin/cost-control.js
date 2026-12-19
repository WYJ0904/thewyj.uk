import { escapeHtml } from "../core/html.js?release=20261220-aeris-acceptance-84";
import { displayLanguage, translate, formatNumber } from '../core/locale.js?release=20261220-aeris-acceptance-84';
import { t as commonText } from '../core/i18n.js?release=20261220-aeris-acceptance-84';
export const costCopy = {
  'calls': ["AI 调用","AI calls","AI呼び出し"],
  'unit': ["次","calls","回"],
  'operations': ["R2 操作","R2 operations","R2操作"],
  'tts': ["TTS 字符","TTS characters","音声合成文字数"],
  'characters': ["字","characters","文字"],
  'mail': ["邮件投递","Email deliveries","メール配信"],
  'messages': ["封","emails","通"],
  'overview': ["全站总览","Site overview","サイト全体"],
  'totalHint': ["汇总 Aeris Workers AI / R2 / D1 / TTS 本月估算超额开销","Estimated monthly overages for Aeris Workers AI, R2, D1 and TTS","AerisのWorkers AI、R2、D1、TTSの今月の超過額の見積もり"],
  'models': ["财务 AI 与学习工具模型推理；每天前 10,000 Neurons 免费","Finance and learning AI inference. First 10,000 Neurons per day included.","家計簿AIと学習ツールの推論。1日10,000 Neuronsまで無料"],
  'bucket': ["wyj-cloud 对象存储容量、Class A/B 请求（免费 10 GB / 月）","wyj-cloud storage and Class A/B requests (10 GB free per month)","wyj-cloudのストレージとクラスA・Bのリクエスト（月10 GBまで無料）"],
  'db': ["Aeris 主库存储空间与读写行数（免费 5 GB 存储 / Paid 含额度）","Aeris primary storage and row reads/writes (5 GB free storage, paid plan allowance)","AerisのメインDBの容量と行の読み書き（無料ストレージ5 GB、有料プランの利用枠）"],
  'alerts': ["仅通知管理员（Alert only）","Notify admins only","管理者への通知のみ"],
  'throttle': ["仅超限后限制非核心 AI（保留基础账本/文件/登录）","Limit nonessential AI only above the cap. Keep basic ledger, files and sign-in available.","上限超過時のみ、必須でないAIを制限。基本の家計簿、ファイル、ログインは維持"],
  'noLimit': ["未设强制上限","No enforced cap","強制上限なし"],
  'over': ["已超预算阈值","Budget threshold exceeded","予算しきい値を超過"],
  'near': ["接近预警线","Near warning threshold","警告しきい値に接近"],
  'within': ["预算内","Within budget","予算内"],
  'open': ["告警中","Alert active","アラート発生中"],
  'acknowledged': ["已确认","Acknowledged","確認済み"],
  'muted': ["静默中","Muted","ミュート中"],
  'resolved': ["已恢复","Resolved","復旧済み"],
  'unknown': ["未知","Unknown","不明"],
  'noFinance': ["财务 AI 暂无真实模型调用","No actual finance AI model calls yet","家計簿AIのモデル呼び出しはまだありません"],
  'current': ["当前统计窗口","Current reporting window","現在の集計期間"],
  'metric': ["指标","Metric","指標"],
  'peak': ["峰值：","Peak:","ピーク："],
  'days': ["活跃天数：","Active days:","稼働日数："],
  'loading': ["正在加载 Aeris 隔离成本与用量控制台…","Loading Aeris usage and costs…","Aerisの利用状況とコストを読み込み中…"],
  'unavailable': ["读写行数未知（需 Cloudflare Analytics Token）","Read/write counts unknown (requires Cloudflare Analytics Token)","読み書き行数は不明です（Cloudflare Analytics Tokenが必要）"],
  'live': ["Aeris R2 桶实时扫描","Live Aeris R2 bucket scan","Aeris R2バケットのリアルタイムスキャン"],
  'local': ["本地文件记录统计","Local file records","ローカルファイルの統計"],
  'scope': ["Aeris 独立核算 · 不含 DS / CI / GCB","Aeris only · Excludes DS, CI and GCB","Aeris単独集計・DS、CI、GCBは対象外"],
  'title': ["云资源用量、预算与成本治理","Cloud usage, budgets and costs","クラウド利用状況と予算・コスト管理"],
  'window': ["统计窗口","Reporting window","集計期間"],
  'duration': ["成本统计天数","Number of days to report","コストの集計日数"],
  'seven': ["最近 7 天","Last 7 days","過去7日間"],
  'thirty': ["最近 30 天","Last 30 days","過去30日間"],
  'sixty': ["最近 60 天","Last 60 days","過去60日間"],
  'monthly': ["本月核心成本与免费额度概览","Monthly costs and free allowances","今月のコストと無料枠"],
  'estimate': ["本月估算超额支出","Estimated overages this month","今月の超過額の見積もり"],
  'bill': ["实际账单：未知（未接入账号账单 API）","Actual bill unknown (billing API not connected)","実際の請求額は不明です（請求API未接続）"],
  'inference': ["Workers AI 推理消耗","Workers AI inference usage","Workers AIの推論使用量"],
  'storage': ["R2 对象存储（wyj-cloud）","R2 object storage (wyj-cloud)","R2オブジェクトストレージ（wyj-cloud）"],
  'database': ["D1 数据库（Aeris 专属）","D1 database (Aeris only)","D1データベース（Aeris専用）"],
  'chartHint': ["点击切换指标曲线，悬停或聚焦数据点查看每日准确统计","Choose a metric. Hover over or focus a point for exact daily counts.","指標を選択し、データ点にカーソルを合わせるかフォーカスして日別の値を確認"],
  'metricSwitch': ["趋势指标切换","Choose chart metric","グラフの指標を選択"],
  'details': ["Workers AI 模型消耗明细","Workers AI model usage","Workers AIモデル別使用量"],
  'prefix': ["R2 桶前缀分布与附加业务用量","R2 usage by prefix and other services","R2のプレフィックス別使用量と付随サービス"],
  'azure': ["Azure TTS 语音合成","Azure text to speech","Azure音声合成"],
  'email': ["邮件发送（Email Center）","Outgoing email (Email Center)","メール送信（メールセンター）"],
  'rate': ["单价状态：未知（沿用当前账户邮件通道额度）","Unit price unknown (current account mail allowance applies)","単価不明（現在のアカウントのメール利用枠を適用）"],
  'budget': ["预算阈值与超额保护策略","Budget thresholds and overage policy","予算しきい値と超過時の対応"],
  'protection': ["安全保护配额与计费参数口径","Safety limits and pricing assumptions","保護上限と料金の前提"],
  'global': ["Task15 AI 全局日限","Task15 daily AI limit, site-wide","Task15 AIの全体の日次上限"],
  'perUser': ["Task15 单用户日限","Task15 daily limit per user","Task15のユーザー別日次上限"],
  'financeUser': ["财务 AI 单用户日限","Daily finance AI limit per user","家計簿AIのユーザー別日次上限"],
  'output': ["单次输出上限","Output limit per request","1回の出力上限"],
  'audit': ["预算告警与调整审计记录","Budget alerts and change history","予算アラートと変更履歴"],
  'auditHint': ["Task31 成本告警状态与最近 20 条预算配置变更","Task31 cost alerts and the last 20 budget changes","Task31のコストアラートと直近20件の予算変更"],
  'direct': ["Cloudflare GraphQL 已直连","Connected to Cloudflare GraphQL","Cloudflare GraphQLに接続済み"],
  'app': ["应用内计量 + 存储快照","In-app metering and storage snapshots","アプリ内計測とストレージのスナップショット"],
  'refreshing': ["刷新中…","Refreshing…","更新中…"],
  'reload': ["刷新数据","Refresh data","データを更新"],
  'additional': ["存在超额估算","Estimated overage","超過見込み"],
  'free': ["免费额度覆盖","Covered by free allowance","無料枠内"],
  'overNeurons': ["超出免费 Neurons","Free Neurons exceeded","無料Neuronsを超過"],
  'included': ["免费额度内","Within free allowance","無料枠内"],
  'partial': ["部分未知","Partly unknown","一部不明"],
  'aligned': ["已对齐统计","Metrics aligned","集計済み"],
  'empty': ["当前统计窗口内暂无每日记录。","No daily records in this period.","集計期間内の日別記録はありません。"],
  'date': ["日期","Date","日付"],
  'gross': ["AI 毛估(USD)","Gross AI estimate (USD)","AI概算総額（USD）"],
  'sent': ["已发邮件","Sent email","送信済みメール"],
  'noCalls': ["窗口期内暂无真实 Workers AI 调用记录。","No actual Workers AI calls in this period.","この期間にWorkers AIの実際の呼び出しはありません。"],
  'primary': ["当前财务 AI 主力模型：","Primary finance AI model:","家計簿AIの主なモデル："],
  'guard': ["· 状态受 Task25/预算策略保护。","· Subject to Task25 and budget policies.","・Task25と予算ポリシーの対象です。"],
  'model': ["模型","Model","モデル"],
  'area': ["业务域","Service","対象機能"],
  'grossUsd': ["毛估 (USD)","Gross estimate (USD)","概算総額（USD）"],
  'learning': ["学习","Learning","学習"],
  'knowledge': ["知识库","Knowledge","ナレッジ"],
  'embedding': ["向量化","Embeddings","ベクトル化"],
  'speech': ["语音","Speech","音声"],
  'aiMeasured': ["{calls} 次，缓存 {hits} 次，待核 {pending} 次。标准等效 {equivalent}，已计量 {usd}，{unconfirmed} 次无美元凭证。","{calls} requests, {hits} cached, {pending} pending. Standard equivalent {equivalent}, measured {usd}, {unconfirmed} without USD evidence.","{calls} 件、キャッシュ {hits} 件、確認中 {pending} 件。標準換算 {equivalent}、計測済み {usd}、米ドル証憑なし {unconfirmed} 件。"],
  'finance': ["财务 AI","Finance AI","家計簿AI"],
  'noObjects': ["当前环境暂无已扫描的 R2 对象前缀记录。","No scanned R2 object prefixes in this environment.","この環境にはスキャン済みのR2プレフィックスがありません。"],
  'unlimited': ["未设置上限（Alert only）","No cap (alert only)","上限なし（通知のみ）"],
  'used': ["本月已计入超额 / 上限","Monthly overage so far / cap","今月の超過額 / 上限"],
  'cap': ["月度上限 (USD)","Monthly cap (USD)","月額上限（USD）"],
  'blank': ["留空不设限","Leave blank for no cap","空欄で上限なし"],
  'warn': ["预警百分比","Warning threshold (%)","警告しきい値（%）"],
  'alert': ["超限告警百分比","Overage alert threshold (%)","超過アラートしきい値（%）"],
  'policy': ["超额处理策略","Overage policy","超過時の対応"],
  'notify': ["仅通知管理员（不主动限制服务）","Notify admins only (no service restrictions)","管理者に通知のみ（サービスの制限なし）"],
  'pause': ["超限后暂停非核心 AI 推理（保留基础记账与文件服务）","Pause nonessential AI above the cap. Basic bookkeeping and files remain available.","超過時に必須でないAI推論を一時停止。基本の記帳とファイル機能は維持"],
  'note': ["治理备注","Budget notes","予算メモ"],
  'optional': ["可选：记录预算调整原因、测试豁免或关联工单","Optional reason, test exemption or related ticket","任意・変更理由、テストの例外、関連チケットを記録"],
  'monitor': ["启用此预算阈值监测与 Task31 告警","Monitor this budget and enable Task31 alerts","この予算の監視とTask31アラートを有効にする"],
  'save': ["保存预算","Save budget","予算を保存"],
  'noAlerts': ["暂无触发过成本预算告警。","No budget alerts yet.","予算アラートはまだありません。"],
  'noCap': ["未设上限","No cap","上限なし"],
  'on': ["已启用","Enabled","有効"],
  'off': ["未启用","Disabled","無効"],
  'update': ["更新","Updated","更新"],
  'saved': ["预算阈值已保存","Budget thresholds saved","予算しきい値を保存しました"],
  'error': ["未知错误","Unknown error","不明なエラー"],
  'split': ["财务 AI（Mistral 24B）与学习助手分开计量，计入每日 10,000 Neurons 免费额度对比","Finance AI (Mistral 24B) and the study assistant are metered separately against the 10,000 daily free Neurons.","家計簿AI（Mistral 24B）と学習アシスタントを別々に計測し、1日10,000 Neuronsの無料枠と比較します"],
  'splitStorage': ["按对象路径归类 Aeris 专属存储占用，并汇总 Azure TTS 与邮件通道投递量","Aeris storage by path, plus Azure TTS usage and email deliveries.","パスごとのAeris専用ストレージ使用量とAzure TTS・メール配信の合計"],
  'policyHint': ["留空月度上限即仅做统计与展示；超限后仅按下方策略告警或限制非核心 AI，绝不因预算停用基础记账、通知与登录","Leave the monthly cap blank for reporting only. Overages can trigger alerts or limit nonessential AI. Basic bookkeeping, notifications and sign-in stay available.","月額上限が空欄の場合は集計のみです。超過時は通知または必須でないAIの制限を行います。基本の記帳、通知、ログインは停止しません"],
  'only': ["仅统计 wyj-cloud / thewyj.uk 专属资源。","Only resources dedicated to wyj-cloud and thewyj.uk are counted.","wyj-cloudとthewyj.uk専用のリソースのみを集計します。"],
  'lastStudy': ["Task15 最近调用：{date}","Last Task15 call: {date}","Task15最終呼び出し：{date}"],
  'lastFinance': ["财务 AI 最近调用：{date}","Last finance AI call: {date}","家計簿AI最終呼び出し：{date}"],
  'lastEmail': ["最近邮件投递：{date}","Last email delivery: {date}","最終メール配信：{date}"],
  'zero': ["{range}内「{series}」为 0（{history}）。系统严格展示真实计数，不绘制占位数据。","{range} · {series}: 0 ({history}). Only recorded counts are plotted.","{range}の「{series}」は0です（{history}）。記録された値のみを表示します。"],
  'noUsage': ["当前时间窗暂无 {metric} 活跃记录","No {metric} activity in this period","この期間に{metric}の記録はありません"],
  'daily': ["{active} / {total} 天","{active} / {total} days","{active} / {total}日"],
  'trend': ["{metric}趋势图","{metric} trend","{metric}の推移"],
  'rows': ["读 {read} 行 / 写 {written} 行","Rows read: {read} / written: {written}","読み取り {read}行 / 書き込み {written}行"],
  'grossValue': ["含免费额度等效估值：","Estimated value including free allowance: ","無料枠を含む換算額："],
  'perMonth': [" 次/月"," calls/month","回/月"],
  'today': ["今日：","Today: ","本日："],
  'month': ["本月：","Month: ","今月："],
  'objects': ["{count} 个对象 · 免费额度 {gb} GB/月","Objects: {count} · Free: {gb} GB/month","オブジェクト {count}件・無料枠 {gb} GB/月"],
  'storageLimit': ["免费存储上限：{gb} GB · 按 4KB 页估算","Free storage: {gb} GB · Estimated using 4 KB pages","無料ストレージ：{gb} GB・4 KBページで推定"],
  'period': ["每日资源消耗趋势（{days} 天）","Daily usage ({days} days)","日別の利用推移（{days}日）"],
  'raw': ["查看每日原始统计明细（{count} 条记录）","View daily data ({count} records)","日別の元データを表示（{count}件）"],
  'windowCount': ["窗口调用 ({days}天)","Calls ({days} days)","呼び出し（{days}日）"],
  'objectCount': ["{count} 个对象","Objects: {count}","オブジェクト {count}件"],
  'chars': [" 字符"," characters","文字"],
  'allowance': [" 次 · 免费 500k 字符/月 · 超额 "," calls · 500k free characters/month · Overage: ","回・月50万文字まで無料・超過額 "],
  'price': ["${limit} / 月","${limit} / month","月額 ${limit}"],
  'policyLabel': ["当前超额策略：","Current overage policy: ","現在の超過時の対応："],
  'documentation': ["计价标准依据供应商公开文档","Pricing based on vendor documentation","料金は提供元の公開資料に基づきます"],
  'perDay': [" 次/天"," calls/day","回/日"],
  'dailyLimit': ["{count} 次/天（全站 {global}）","{count} calls/day (site limit: {global})","1日{count}回（全体で{global}回）"],
  'pricing': ["Workers AI：超过每日 {free} Neurons 后按 ${rate} / 1k Neurons 估算；R2 免费 10 GB 存储、1M Class A、10M Class B；D1 免费 5 GB 存储；Azure TTS 免费 500,000 标准字符/月。","Workers AI over {free} Neurons per day is estimated at ${rate} per 1k Neurons. Free allowances: R2 10 GB, 1M Class A and 10M Class B operations, D1 5 GB, Azure TTS 500,000 standard characters per month.","Workers AIは1日{free} Neuronsを超える分を1,000 Neuronsあたり${rate}で試算します。無料枠はR2が10 GBとクラスA 100万回・クラスB 1,000万回、D1が5 GB、Azure TTSが月50万標準文字です。"],
  'limit': ["上限 ${value}","Cap ${value}","上限 ${value}"],
  'saveError': ["保存失败：{error}","Save failed: {error}","保存できませんでした：{error}"],
  'loadError': ["加载成本治理面板失败：{error}","Could not load cost controls: {error}","コスト管理を読み込めませんでした：{error}"],
};
const ui = (id, params) => id.startsWith('cost.')
  ? translate(costCopy, id.slice(5), params) : commonText(id,params);
const SERIES_OPTIONS = Object.freeze([
  { key: "ai_calls", get label(){return ui('cost.calls')}, get unit(){return ui('cost.unit')}, format: (v) => `${Math.round(v)} ${ui('cost.unit')}`, color: "var(--ds-info)" },
  { key: "ai_neurons", label: "Neurons", unit: "N", format: (v) => `${fmtInt(v)} N`, color: "var(--ds-brand)" },
  { key: "r2_ops", get label(){return ui('cost.operations')}, get unit(){return ui('cost.unit')}, format: (v) => `${fmtInt(v)} ${ui('cost.unit')}`, color: "var(--ds-success)" },
  { key: "tts_chars", get label(){return ui('cost.tts')}, get unit(){return ui('cost.characters')}, format: (v) => `${fmtInt(v)} ${ui('cost.characters')}`, color: "var(--ds-warning)" },
  { key: "email_sent", get label(){return ui('cost.mail')}, get unit(){return ui('cost.messages')}, format: (v) => `${Math.round(v)} ${ui('cost.messages')}`, color: "var(--ds-text-secondary)" },
]);

const BUDGET_META = Object.freeze({
  aeris_total_monthly: {
    get scope(){return ui('cost.overview')},
    get desc(){return ui('cost.totalHint')},
  },
  aeris_ai_monthly: {
    scope: "Workers AI",
    get desc(){return ui('cost.models')},
  },
  aeris_r2_monthly: {
    scope: "Cloudflare R2",
    get desc(){return ui('cost.bucket')},
  },
  aeris_d1_monthly: {
    scope: "Cloudflare D1",
    get desc(){return ui('cost.db')},
  },
});

const POLICY_LABELS = Object.freeze({
  get alert_only(){return ui('cost.alerts')},
  get throttle_non_core_ai(){return ui('cost.throttle')},
});


function fmtUsd(value, digits = 4) {
  const num = Number(value || 0);
  if (!Number.isFinite(num)) return "$0.00";
  if (num > 0 && num < 0.0001) return `< $0.0001`;
  return `$${num.toFixed(digits)}`;
}

function fmtBytes(bytes) {
  const value = Math.max(0, Number(bytes || 0));
  if (value >= 1024 ** 3) return `${(value / 1024 ** 3).toFixed(2)} GB`;
  if (value >= 1024 ** 2) return `${(value / 1024 ** 2).toFixed(2)} MB`;
  if (value >= 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${Math.round(value)} B`;
}

function fmtInt(value) {
  return formatNumber(Math.round(Number(value || 0)));
}

function budgetSpentUsd(key, metrics) {
  if (!metrics) return 0;
  if (key === "aeris_total_monthly") return Number(metrics.estimated_mtd_usd || 0);
  if (key === "aeris_ai_monthly") return Number(metrics.ai?.estimated_overage_usd || 0);
  if (key === "aeris_r2_monthly") return Number(metrics.r2?.estimated_overage_usd || 0);
  if (key === "aeris_d1_monthly") return Number(metrics.d1?.estimated_overage_usd || 0);
  return 0;
}

function budgetStatusMeta(budget, metrics) {
  const limit = budget.monthly_limit_usd === null || budget.monthly_limit_usd === ""
    ? null
    : Number(budget.monthly_limit_usd);
  if (!budget.enabled || limit === null || !(limit > 0)) {
    return { label: ui('cost.noLimit'), tone: "neutral", ratioPct: null };
  }
  const spent = budgetSpentUsd(budget.budget_key, metrics);
  const ratioPct = (spent / limit) * 100;
  if (ratioPct >= Number(budget.critical_pct || 100)) {
    return { label: ui('cost.over'), tone: "danger", ratioPct };
  }
  if (ratioPct >= Number(budget.warn_pct || 80)) {
    return { label: ui('cost.near'), tone: "warn", ratioPct };
  }
  return { label: ui('cost.within'), tone: "ok", ratioPct };
}

function shortModelName(modelSlug) {
  const raw = String(modelSlug || "");
  if (!raw) return "unknown";
  const parts = raw.split("/");
  return parts[parts.length - 1] || raw;
}

function alertBadge(status) {
  const states = {
    open: ["danger", ui('cost.open')], acknowledged: ["brand", ui('cost.acknowledged')],
    muted: ["warn", ui('cost.muted')], resolved: ["ok", ui('cost.resolved')],
  };
  const [tone, label] = Object.hasOwn(states, status) ? states[status] : ["warn", ui('cost.unknown')];
  return `<span class="status-badge" data-tone="${tone}">${label}</span>`;
}

function renderProgressBar(used, limit, tone = "brand") {
  const safeLimit = Math.max(1e-9, Number(limit || 1));
  const pct = Math.max(0, Math.min(100, (Math.max(0, Number(used || 0)) / safeLimit) * 100));
  return `<div class="admin-cost-meter" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct.toFixed(0)}">
    <span class="admin-cost-meter-fill" data-tone="${escapeHtml(tone)}" data-percent="${pct.toFixed(1)}"></span>
  </div>`;
}

function buildEmptyDiagnostic(metrics, seriesKey) {
  const hist = metrics?.historical_latest || {};
  const bits = [];
  if (hist.task15_ai_date) bits.push(ui('cost.lastStudy', {date:hist.task15_ai_date}));
  if (hist.finance_ai_date) bits.push(ui('cost.lastFinance', {date:hist.finance_ai_date}));
  else bits.push(ui('cost.noFinance'));
  if (hist.email_sent_date) bits.push(ui('cost.lastEmail', {date:hist.email_sent_date}));
  const rangeText = metrics?.window_start ? `${metrics.window_start} ~ ${metrics.today || ""}` : ui('cost.current');
  const seriesLabel = SERIES_OPTIONS.find((item) => item.key === seriesKey)?.label || ui('cost.metric');
  return ui('cost.zero', {range:rangeText,series:seriesLabel,history:bits.join(displayLanguage()==='en'?' / ':'；')});
}

function buildSvgChart(series, seriesKey, metrics) {
  const option = SERIES_OPTIONS.find((item) => item.key === seriesKey) || SERIES_OPTIONS[0];
  const rows = Array.isArray(series) ? series : [];
  const points = rows.map((day) => ({
    date: String(day.date || ""),
    value: Math.max(0, Number(day[option.key] || 0)),
    raw: day,
  }));
  const maxVal = points.reduce((acc, p) => Math.max(acc, p.value), 0);
  const nonZeroCount = points.filter((p) => p.value > 0).length;

  if (!points.length || maxVal <= 0) {
    return `<div class="admin-cost-chart-empty">
      <p class="admin-cost-chart-empty-title">${escapeHtml(ui('cost.noUsage', {metric:option.label}))}</p>
      <p class="admin-cost-chart-empty-desc">${escapeHtml(buildEmptyDiagnostic(metrics, option.key))}</p>
    </div>`;
  }

  const width = 760;
  const height = 216;
  const padL = 44;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const denom = Math.max(1, points.length - 1);

  const coords = points.map((p, idx) => {
    const x = points.length === 1 ? padL + innerW / 2 : padL + (idx / denom) * innerW;
    const y = padT + innerH - (p.value / maxVal) * innerH;
    return { ...p, x, y, idx };
  });

  const linePath = coords.map((p, idx) => `${idx === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const areaPath = coords.length === 1
    ? `M${(coords[0].x - 14).toFixed(1)},${(padT + innerH).toFixed(1)} L${(coords[0].x - 14).toFixed(1)},${coords[0].y.toFixed(1)} L${(coords[0].x + 14).toFixed(1)},${coords[0].y.toFixed(1)} L${(coords[0].x + 14).toFixed(1)},${(padT + innerH).toFixed(1)} Z`
    : `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${(padT + innerH).toFixed(1)} L${coords[0].x.toFixed(1)},${(padT + innerH).toFixed(1)} Z`;

  const gridLevels = [0, 0.5, 1].map((ratio) => {
    const val = maxVal * ratio;
    const y = padT + innerH - ratio * innerH;
    const label = val >= 1000 ? `${(val / 1000).toFixed(val >= 10000 ? 0 : 1)}k` : String(Math.round(val));
    return { y, label };
  });

  const xLabels = coords.length <= 2
    ? coords
    : [coords[0], coords[Math.floor((coords.length - 1) / 2)], coords[coords.length - 1]];

  const colW = Math.max(12, Math.min(36, innerW / Math.max(1, coords.length)));

  return `<div class="admin-cost-chart-stage" data-series-key="${escapeHtml(option.key)}">
    <div class="admin-cost-chart-meta">
      <span>${escapeHtml(ui('cost.peak'))}<strong>${escapeHtml(option.format(maxVal))}</strong></span>
      <span>${escapeHtml(ui('cost.days'))}<strong>${escapeHtml(ui('cost.daily', {active:nonZeroCount,total:points.length}))}</strong></span>
    </div>
    <svg class="admin-cost-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHtml(ui('cost.trend', {metric:option.label}))}">
      <defs>
        <linearGradient id="t32SeriesFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${escapeHtml(option.color)}" stop-opacity="0.24" />
          <stop offset="100%" stop-color="${escapeHtml(option.color)}" stop-opacity="0.02" />
        </linearGradient>
      </defs>
      ${gridLevels.map((g) => `<g>
        <line x1="${padL}" y1="${g.y.toFixed(1)}" x2="${width - padR}" y2="${g.y.toFixed(1)}" class="admin-cost-gridline" />
        <text x="${padL - 8}" y="${(g.y + 4).toFixed(1)}" text-anchor="end" class="admin-cost-axis-label">${escapeHtml(g.label)}</text>
      </g>`).join("")}
      ${coords.length > 1 ? `<path d="${areaPath}" fill="url(#t32SeriesFill)" />` : ""}
      ${coords.length > 1 ? `<path d="${linePath}" fill="none" stroke="${escapeHtml(option.color)}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />` : `<rect x="${(coords[0].x - 14).toFixed(1)}" y="${coords[0].y.toFixed(1)}" width="28" height="${Math.max(4, padT + innerH - coords[0].y).toFixed(1)}" rx="5" fill="${escapeHtml(option.color)}" opacity="0.88" />`}
      ${coords.map((p) => `<g class="admin-cost-point-group" data-point-idx="${p.idx}">
        <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${p.value > 0 ? "3.8" : "2.2"}" fill="${p.value > 0 ? escapeHtml(option.color) : "var(--ds-border-strong)"}" stroke="var(--ds-surface)" stroke-width="1.5" />
        <rect x="${(p.x - colW / 2).toFixed(1)}" y="${padT}" width="${colW.toFixed(1)}" height="${innerH}" fill="transparent" tabindex="0"
          data-chart-date="${escapeHtml(p.date)}" data-chart-val="${escapeHtml(option.format(p.value))}"
          aria-label="${escapeHtml(`${p.date} ${option.label} ${option.format(p.value)}`)}"></rect>
      </g>`).join("")}
      ${xLabels.map((p) => `<text x="${p.x.toFixed(1)}" y="${height - 8}" text-anchor="middle" class="admin-cost-axis-label">${escapeHtml(p.date.slice(5))}</text>`).join("")}
    </svg>
    <div class="admin-cost-chart-tooltip hidden" id="t32ChartTooltip" aria-live="polite"></div>
  </div>`;
}

export function createAdminCostController({ root, apiGet, apiPost, getOwner, onNotify }) {
  let latestData = null;
  let loadedBy;
  let currentDays = 30;
  let activeSeries = "ai_calls";
  let loading = false;

  function render() {
    if (!root) return;
    if (!latestData) {
      root.innerHTML = `<section class="admin-card admin-cost-loading-card">
        <p class="admin-cost-muted">${escapeHtml(ui('cost.loading'))}</p>
      </section>`;
      return;
    }

    const metrics = latestData.metrics || {};
    const budgets = Array.isArray(latestData.budgets) ? latestData.budgets : [];
    const alerts = Array.isArray(latestData.alerts) ? latestData.alerts : [];
    const auditLogs = Array.isArray(latestData.audit_logs) ? latestData.audit_logs : [];
    const pricing = latestData.pricing_catalog || {};
    const safety = latestData.safety_limits || {};
    const businessLabel = {learning:'cost.learning',finance:'cost.finance',knowledge:'cost.knowledge',
      embedding:'cost.embedding',speech:'cost.speech'};
    const models = Array.isArray(metrics.ai?.models) ? metrics.ai.models : [];
    const prefixes = Array.isArray(metrics.r2?.prefixes) ? metrics.r2.prefixes : [];
    const series = Array.isArray(metrics.daily_series) ? metrics.daily_series : [];

    const cfConnected = metrics.analytics_source === "cloudflare_graphql_scoped";
    const d1OpsLabel = metrics.d1?.rows_read === null || metrics.d1?.rows_read === undefined
      ? ui('cost.unavailable')
      : ui('cost.rows', {read:metrics.d1.rows_read,written:metrics.d1.rows_written});
    const r2SourceText = metrics.r2?.storage_source === "cloudflare_graphql"
      ? "Cloudflare Analytics (R2)"
      : metrics.r2?.storage_source === "r2_bucket_scan"
        ? ui('cost.live')
        : ui('cost.local');

    const d1LimitGb = pricing.services?.d1?.free_storage_gb_month || 5;
    const r2LimitGb = pricing.services?.r2?.free_storage_gb_month || 10;
    const aiDailyFree = metrics.ai?.free_daily_neurons || 10000;
    const aiTodayNeurons = Number(metrics.ai?.neurons_today || 0);

    root.innerHTML = `
      <div class="admin-cost-shell">
        <header class="admin-cost-header">
          <div class="admin-cost-title-block">
            <div class="admin-cost-badge-row">
              <span class="status-badge admin-cost-scope-badge" data-tone="brand">${escapeHtml(ui('cost.scope'))}</span>
              <span class="status-badge admin-cost-source-badge" data-tone="${cfConnected ? "ok" : "neutral"}">
                ${escapeHtml(cfConnected ? ui('cost.direct') : ui('cost.app'))}
              </span>
              <span class="admin-cost-month-pill">${escapeHtml(metrics.month || "")}</span>
            </div>
            <h3>${escapeHtml(ui('cost.title'))}</h3>
            <p class="admin-cost-subtitle">${escapeHtml(metrics.analytics_note || ui('cost.only'))}</p>
          </div>
          <div class="admin-cost-toolbar">
            <label class="admin-cost-select-wrap">
              <span>${escapeHtml(ui('cost.window'))}</span>
              <select id="t32DaysSelect" name="cost_days" aria-label="${escapeHtml(ui('cost.duration'))}">
                <option value="7" ${currentDays === 7 ? "selected" : ""}>${escapeHtml(ui('cost.seven'))}</option>
                <option value="30" ${currentDays === 30 ? "selected" : ""}>${escapeHtml(ui('cost.thirty'))}</option>
                <option value="60" ${currentDays === 60 ? "selected" : ""}>${escapeHtml(ui('cost.sixty'))}</option>
              </select>
            </label>
            <button type="button" class="button-secondary" id="t32RefreshBtn"${loading ? " disabled" : ""}>${loading ? ui('cost.refreshing') : ui('cost.reload')}</button>
          </div>
        </header>

        <section class="admin-cost-kpi-grid" aria-label="${escapeHtml(ui('cost.monthly'))}">
          <article class="admin-cost-kpi-card">
            <div class="admin-cost-kpi-top">
              <span class="admin-cost-kpi-label">${escapeHtml(ui('cost.estimate'))}</span>
              <span class="status-badge" data-tone="${Number(metrics.estimated_mtd_usd || 0) > 0 ? "warn" : "ok"}">${Number(metrics.estimated_mtd_usd || 0) > 0 ? ui('cost.additional') : ui('cost.free')}</span>
            </div>
            <div class="admin-cost-kpi-value">${escapeHtml(fmtUsd(metrics.estimated_mtd_usd || 0, 4))}</div>
            <div class="admin-cost-kpi-meta">
              <span>${escapeHtml(ui('cost.grossValue'))}${escapeHtml(fmtUsd(metrics.gross_equivalent_mtd_usd || 0, 4))}</span>
              <span>${escapeHtml(ui('cost.bill'))}</span>
            </div>
          </article>

          <article class="admin-cost-kpi-card">
            <div class="admin-cost-kpi-top">
              <span class="admin-cost-kpi-label">${escapeHtml(ui('cost.inference'))}</span>
              <span class="status-badge" data-tone="${metrics.ai?.free_tier_covered === false ? "warn" : "ok"}">${metrics.ai?.free_tier_covered === false ? ui('cost.overNeurons') : ui('cost.included')}</span>
            </div>
            <div class="admin-cost-kpi-value">${fmtInt(metrics.ai?.calls_month || 0)} <small>${escapeHtml(ui('cost.perMonth'))}</small></div>
            ${renderProgressBar(aiTodayNeurons, aiDailyFree, aiTodayNeurons > aiDailyFree ? "warn" : "info")}
            <div class="admin-cost-kpi-meta">
              <span>${escapeHtml(ui('cost.today'))}${fmtInt(aiTodayNeurons)} / ${fmtInt(aiDailyFree)} Neurons</span>
              <span>${escapeHtml(ui('cost.month'))}${fmtInt(metrics.ai?.neurons_month || 0)} N · Token ${fmtInt((metrics.ai?.input_tokens_month || 0) + (metrics.ai?.output_tokens_month || 0))}</span>
            </div>
          </article>

          <article class="admin-cost-kpi-card">
            <div class="admin-cost-kpi-top">
              <span class="admin-cost-kpi-label">${escapeHtml(ui('cost.storage'))}</span>
              <span class="status-badge" data-tone="neutral">${escapeHtml(r2SourceText)}</span>
            </div>
            <div class="admin-cost-kpi-value">${escapeHtml(fmtBytes(metrics.r2?.storage_bytes || 0))}</div>
            ${renderProgressBar(metrics.r2?.storage_gb || 0, r2LimitGb, "ok")}
            <div class="admin-cost-kpi-meta">
              <span>${escapeHtml(ui('cost.objects', {count:metrics.r2?.object_count||0,gb:r2LimitGb}))}</span>
              <span>Class A ${fmtInt(metrics.r2?.class_a_ops || 0)} / Class B ${fmtInt(metrics.r2?.class_b_ops || 0)} ${escapeHtml(ui('cost.unit'))}</span>
            </div>
          </article>

          <article class="admin-cost-kpi-card">
            <div class="admin-cost-kpi-top">
              <span class="admin-cost-kpi-label">${escapeHtml(ui('cost.database'))}</span>
              <span class="status-badge" data-tone="${metrics.d1?.rows_read === null ? "neutral" : "ok"}">${metrics.d1?.rows_read === null ? ui('cost.partial') : ui('cost.aligned')}</span>
            </div>
            <div class="admin-cost-kpi-value">${escapeHtml(fmtBytes(metrics.d1?.storage_bytes || 0))}</div>
            ${renderProgressBar(metrics.d1?.storage_gb || 0, d1LimitGb, "brand")}
            <div class="admin-cost-kpi-meta">
              <span>${escapeHtml(ui('cost.storageLimit', {gb:d1LimitGb}))}</span>
              <span>${escapeHtml(d1OpsLabel)}</span>
            </div>
          </article>
        </section>

        <section class="admin-card admin-cost-chart-card">
          <div class="admin-cost-section-head">
            <div>
              <h4>${escapeHtml(ui('cost.period', {days:currentDays}))}</h4>
              <p class="admin-cost-muted">${escapeHtml(ui('cost.chartHint'))}</p>
            </div>
            <div class="admin-cost-series-tabs" role="tablist" aria-label="${escapeHtml(ui('cost.metricSwitch'))}">
              ${SERIES_OPTIONS.map((opt) => `<button type="button" role="tab" class="admin-cost-series-tab${activeSeries === opt.key ? " active" : ""}" aria-selected="${activeSeries === opt.key ? "true" : "false"}" data-cost-series="${escapeHtml(opt.key)}">${escapeHtml(opt.label)}</button>`).join("")}
            </div>
          </div>
          ${buildSvgChart(series, activeSeries, metrics)}
          <details class="admin-cost-daily-details">
            <summary>${escapeHtml(ui('cost.raw', {count:series.length}))}</summary>
            <div class="admin-cost-table-wrap">
              ${series.length === 0 ? `<p class="admin-cost-muted">${escapeHtml(ui('cost.empty'))}</p>` : `
              <table class="admin-cost-table">
                <thead>
                  <tr><th>${escapeHtml(ui('cost.date'))}</th><th>${escapeHtml(ui('cost.calls'))}</th><th>Neurons</th><th>${escapeHtml(ui('cost.gross'))}</th><th>${escapeHtml(ui('cost.tts'))}</th><th>${escapeHtml(ui('cost.operations'))}</th><th>${escapeHtml(ui('cost.sent'))}</th></tr>
                </thead>
                <tbody>
                  ${series.slice(-21).reverse().map((row) => `<tr>
                    <td><code>${escapeHtml(row.date)}</code></td>
                    <td>${fmtInt(row.ai_calls)}</td>
                    <td>${fmtInt(row.ai_neurons)}</td>
                    <td>${escapeHtml(fmtUsd(row.ai_gross_usd, 6))}</td>
                    <td>${fmtInt(row.tts_chars)}</td>
                    <td>${fmtInt(row.r2_ops)}</td>
                    <td>${fmtInt(row.email_sent)}</td>
                  </tr>`).join("")}
                </tbody>
              </table>`}
            </div>
          </details>
        </section>

        <div class="admin-cost-split-grid">
          <section class="admin-card admin-cost-panel">
            <div class="admin-cost-section-head">
              <div>
                <h4>${escapeHtml(ui('cost.details'))}</h4>
                <p class="admin-cost-muted">${escapeHtml(ui('cost.split'))}</p>
              </div>
            </div>
            <div class="admin-cost-table-wrap">
              ${models.length === 0 ? `
                <div class="admin-cost-empty-box">
                  <p>${escapeHtml(ui('cost.noCalls'))}</p>
                  <p class="admin-cost-muted">${escapeHtml(ui('cost.primary'))}<code>@cf/mistralai/mistral-small-3.1-24b-instruct</code> ${escapeHtml(ui('cost.guard'))}</p>
                </div>
              ` : `
                <table class="admin-cost-table">
                  <thead>
                    <tr><th>${escapeHtml(ui('cost.model'))}</th><th>${escapeHtml(ui('cost.area'))}</th><th>${escapeHtml(ui('cost.windowCount', {days:currentDays}))}</th><th>Input / Output Tokens</th><th>Neurons</th><th>${escapeHtml(ui('cost.grossUsd'))}</th></tr>
                  </thead>
                  <tbody>
                    ${models.map((m) => `<tr>
                      <td>
                        <div class="admin-cost-model-cell">
                          <strong>${escapeHtml(shortModelName(m.model))}</strong>
                          <code>${escapeHtml(m.model)}</code>
                        </div>
                      </td>
                      <td>${escapeHtml(m.service === "workers_ai_finance" ? ui('cost.finance') : m.service === "workers_ai_task15" ? "Task15 AI" : m.service)}</td>
                      <td>${fmtInt(m.calls)}</td>
                      <td><code>${fmtInt(m.input_tokens)} / ${fmtInt(m.output_tokens)}</code></td>
                      <td>${fmtInt(m.neurons)}</td>
                      <td>${escapeHtml(fmtUsd(m.estimated_gross_usd, 6))}</td>
                    </tr>`).join("")}
                  </tbody>
                </table>
              `}
            </div>
          </section>

          <section class="admin-card admin-cost-panel">
            <div class="admin-cost-section-head">
              <div>
                <h4>${escapeHtml(ui('cost.prefix'))}</h4>
                <p class="admin-cost-muted">${escapeHtml(ui('cost.splitStorage'))}</p>
              </div>
            </div>
            <div class="admin-cost-prefix-list">
              ${prefixes.length === 0
                ? `<p class="admin-cost-muted">${escapeHtml(ui('cost.noObjects'))}</p>`
                : prefixes.map((p) => {
                    const totalBytes = Math.max(1, Number(metrics.r2?.storage_bytes || 1));
                    const sharePct = Math.min(100, (Number(p.bytes || 0) / totalBytes) * 100);
                    return `<div class="admin-cost-prefix-row">
                      <div class="admin-cost-prefix-info">
                        <strong>${escapeHtml(p.label)}</strong>
                        <span>${escapeHtml(ui('cost.objectCount', {count:p.objects}))} · ${escapeHtml(fmtBytes(p.bytes))} (${sharePct.toFixed(1)}%)</span>
                      </div>
                      ${renderProgressBar(p.bytes || 0, totalBytes, p.prefix === "app" ? "brand" : p.prefix === "payments" ? "ok" : "info")}
                    </div>`;
                  }).join("")}
            </div>
            <dl class="admin-cost-addon-grid">
              <div>
                <dt>${escapeHtml(ui('cost.azure'))}</dt>
                <dd><strong>${fmtInt(metrics.tts?.chars_synthesized || 0)}${escapeHtml(ui('cost.chars'))}</strong><small>${fmtInt(metrics.tts?.calls_month || 0)}${escapeHtml(ui('cost.allowance'))}${escapeHtml(fmtUsd(metrics.tts?.estimated_overage_usd || 0, 4))}</small></dd>
              </div>
              <div>
                <dt>${escapeHtml(ui('cost.email'))}</dt>
                <dd><strong>${fmtInt(metrics.email?.sent_month || 0)} ${escapeHtml(ui('cost.messages'))}</strong><small>${escapeHtml(ui('cost.rate'))}</small></dd>
              </div>
            </dl>
          </section>
        </div>

        <section class="admin-card admin-cost-budget-section">
          <div class="admin-cost-section-head">
            <div>
              <h4>${escapeHtml(ui('cost.budget'))}</h4>
              <p class="admin-cost-muted">${escapeHtml(ui('cost.policyHint'))}</p>
            </div>
          </div>
          <div class="admin-cost-budget-list">
            ${budgets.map((b) => {
              const meta = BUDGET_META[b.budget_key] || { scope: "Aeris", desc: b.label || "" };
              const status = budgetStatusMeta(b, metrics);
              const spent = budgetSpentUsd(b.budget_key, metrics);
              const limitNum = b.monthly_limit_usd !== null && b.monthly_limit_usd !== "" ? Number(b.monthly_limit_usd) : null;
              const limitDisplay = limitNum !== null && limitNum > 0 ? ui('cost.price', {limit:limitNum.toFixed(2)}) : ui('cost.unlimited');
              const policyText = POLICY_LABELS[b.overage_policy] || POLICY_LABELS.alert_only;
              return `<form class="admin-cost-budget-item" data-budget-key="${escapeHtml(b.budget_key)}">
                <div class="admin-cost-budget-top">
                  <div class="admin-cost-budget-ident">
                    <div class="admin-cost-budget-badges">
                      <span class="admin-cost-scope-chip">${escapeHtml(meta.scope)}</span>
                      <span class="status-badge" data-tone="${escapeHtml(status.tone)}">${escapeHtml(status.label)}</span>
                    </div>
                    <h5>${escapeHtml(b.label || b.budget_key)}</h5>
                    <p class="admin-cost-muted">${escapeHtml(meta.desc)}</p>
                  </div>
                  <div class="admin-cost-budget-summary">
                    <div class="admin-cost-budget-stat">
                      <span>${escapeHtml(ui('cost.used'))}</span>
                      <strong>${escapeHtml(fmtUsd(spent, 4))} / ${escapeHtml(limitDisplay)}</strong>
                    </div>
                    <small class="admin-cost-muted">${escapeHtml(ui('cost.policyLabel'))}${escapeHtml(policyText)}</small>
                  </div>
                </div>
                <div class="admin-cost-budget-form">
                  <div class="admin-cost-budget-fields">
                    <label class="admin-cost-field">
                      <span class="admin-cost-field-label">${escapeHtml(ui('cost.cap'))}</span>
                      <div class="admin-cost-input-group">
                        <span class="admin-cost-affix">$</span>
                        <input type="number" step="0.01" min="0" name="monthly_limit_usd" value="${b.monthly_limit_usd ?? ""}" placeholder="${escapeHtml(ui('cost.blank'))}" />
                      </div>
                    </label>
                    <label class="admin-cost-field">
                      <span class="admin-cost-field-label">${escapeHtml(ui('cost.warn'))}</span>
                      <div class="admin-cost-input-group">
                        <input type="number" min="1" max="500" name="warn_pct" value="${Number(b.warn_pct || 80)}" />
                        <span class="admin-cost-affix">%</span>
                      </div>
                    </label>
                    <label class="admin-cost-field">
                      <span class="admin-cost-field-label">${escapeHtml(ui('cost.alert'))}</span>
                      <div class="admin-cost-input-group">
                        <input type="number" min="1" max="1000" name="critical_pct" value="${Number(b.critical_pct || 100)}" />
                        <span class="admin-cost-affix">%</span>
                      </div>
                    </label>
                  </div>
                  <label class="admin-cost-field admin-cost-field-full">
                    <span class="admin-cost-field-label">${escapeHtml(ui('cost.policy'))}</span>
                    <select name="overage_policy">
                      <option value="alert_only" ${b.overage_policy === "alert_only" ? "selected" : ""}>${escapeHtml(ui('cost.notify'))}</option>
                      <option value="throttle_non_core_ai" ${b.overage_policy === "throttle_non_core_ai" ? "selected" : ""}>${escapeHtml(ui('cost.pause'))}</option>
                    </select>
                  </label>
                  <label class="admin-cost-field admin-cost-field-full">
                    <span class="admin-cost-field-label">${escapeHtml(ui('cost.note'))}</span>
                    <textarea name="notes" rows="2" placeholder="${escapeHtml(ui('cost.optional'))}">${escapeHtml(b.notes || "")}</textarea>
                  </label>
                  <div class="admin-cost-budget-actions">
                    <label class="admin-cost-switch-label">
                      <input type="checkbox" name="enabled" ${Number(b.enabled) ? "checked" : ""} />
                      <span>${escapeHtml(ui('cost.monitor'))}</span>
                    </label>
                    <button type="submit" class="button-primary">${escapeHtml(ui('cost.save'))}</button>
                  </div>
                </div>
              </form>`;
            }).join("")}
          </div>
        </section>

        <div class="admin-cost-gov-grid">
          <section class="admin-card admin-cost-panel">
            <div class="admin-cost-section-head">
              <div>
                <h4>${escapeHtml(ui('cost.protection'))}</h4>
                <p class="admin-cost-muted">${escapeHtml(ui('cost.documentation'))} (${escapeHtml(pricing.effective_date || "2026-12-03")})</p>
              </div>
            </div>
            <dl class="admin-cost-quota-grid">
              ${latestData.ai_usage ? latestData.ai_usage.map(row=>`<div><dt>${escapeHtml(row.model)} · ${escapeHtml(ui(businessLabel[row.business]))}</dt>
                <dd>${escapeHtml(ui('cost.aiMeasured',{calls:row.requests,hits:row.cache_hits,pending:row.pending,
                  equivalent:'¥'+((row.equivalent_micros||0)/1e6).toFixed(6),
                  usd:row.measured_usd_micros==null?'—':fmtUsd(row.measured_usd_micros/1e6,6),
                  unconfirmed:row.without_usd_receipt}))}</dd></div>`).join('') : `
              <div><dt>${escapeHtml(ui('cost.global'))}</dt><dd>${fmtInt(safety.task15_ai_global_daily_limit ?? 0)}${escapeHtml(ui('cost.perDay'))}</dd></div>
              <div><dt>${escapeHtml(ui('cost.perUser'))}</dt><dd>${fmtInt(safety.task15_ai_user_daily_limit ?? 0)}${escapeHtml(ui('cost.perDay'))}</dd></div>
              <div><dt>${escapeHtml(ui('cost.financeUser'))}</dt><dd>${escapeHtml(ui('cost.dailyLimit', {count:safety.finance_ai_user_daily_limit ?? 10,global:safety.finance_ai_daily_limit ?? 20}))}</dd></div>
              `}
              <div><dt>${escapeHtml(ui('cost.output'))}</dt><dd>${fmtInt(safety.finance_ai_max_output_tokens ?? 512)} Tokens</dd></div>
            </dl>
            <p class="admin-cost-catalog-note">
              ${escapeHtml(ui('cost.pricing', {free:aiDailyFree,rate:Number(pricing.services?.workers_ai?.overage_per_1k_neurons_usd || 0.011).toFixed(3)}))}
            </p>
          </section>

          <section class="admin-card admin-cost-panel">
            <div class="admin-cost-section-head">
              <div>
                <h4>${escapeHtml(ui('cost.audit'))}</h4>
                <p class="admin-cost-muted">${escapeHtml(ui('cost.auditHint'))}</p>
              </div>
            </div>
            <div class="admin-cost-timeline">
              ${alerts.length > 0 ? alerts.map((a) => `<div class="admin-cost-timeline-item" data-severity="${escapeHtml(a.severity || "warn")}">
                <div>
                  <strong>${escapeHtml(a.title || a.rule_key)}</strong>
                  <p>${escapeHtml(a.summary || "")}</p>
                </div>
                ${alertBadge(a.status)}
              </div>`).join("") : `<p class="admin-cost-muted">${escapeHtml(ui('cost.noAlerts'))}</p>`}
              ${auditLogs.length > 0 ? `<ul class="admin-cost-audit-list">
                ${auditLogs.slice(0, 8).map((log) => {
                  const limitText = log.after?.monthly_limit_usd !== null && log.after?.monthly_limit_usd !== undefined
                    ? ui('cost.limit', {value:Number(log.after.monthly_limit_usd).toFixed(2)})
                    : ui('cost.noCap');
                  const stateText = log.after?.enabled ? ui('cost.on') : ui('cost.off');
                  const summary = [stateText, limitText, log.note].filter(Boolean).join(" · ");
                  return `<li>
                    <code>${escapeHtml(String(log.created_at || "").slice(0, 16).replace("T", " "))}</code>
                    <span><strong>${escapeHtml(log.actor_username || "admin")}</strong> ${escapeHtml(ui('cost.update'))} <code>${escapeHtml(log.target_key)}</code>：${escapeHtml(summary)}</span>
                  </li>`;
                }).join("")}
              </ul>` : ""}
            </div>
          </section>
        </div>
      </div>
    `;

    for (const fill of root.querySelectorAll(".admin-cost-meter-fill")) {
      fill.style.width = `${fill.dataset.percent}%`;
    }
    root.querySelector("#t32DaysSelect")?.addEventListener("change", (event) => {
      currentDays = Number(event.target.value || 30);
      void load(currentDays);
    });
    root.querySelector("#t32RefreshBtn")?.addEventListener("click", () => {
      void load(currentDays);
    });
    for (const tab of root.querySelectorAll("[data-cost-series]")) {
      tab.addEventListener("click", () => {
        activeSeries = tab.getAttribute("data-cost-series") || "ai_calls";
        render();
      });
    }

    const tooltip = root.querySelector("#t32ChartTooltip");
    const stage = root.querySelector(".admin-cost-chart-stage");
    const showTip = (el) => {
      if (!tooltip || !stage || !el) return;
      const date = el.getAttribute("data-chart-date") || "";
      const val = el.getAttribute("data-chart-val") || "";
      tooltip.textContent = `${date} · ${val}`;
      tooltip.classList.remove("hidden");
      const stageRect = stage.getBoundingClientRect();
      const targetRect = el.getBoundingClientRect();
      const left = Math.max(8, Math.min(stageRect.width - 150, targetRect.left - stageRect.left + targetRect.width / 2 - 64));
      tooltip.style.left = `${left}px`;
    };
    const hideTip = () => tooltip?.classList.add("hidden");
    for (const hit of root.querySelectorAll("[data-chart-date]")) {
      hit.addEventListener("mouseenter", () => showTip(hit));
      hit.addEventListener("focus", () => showTip(hit));
      hit.addEventListener("click", () => showTip(hit));
      hit.addEventListener("mouseleave", hideTip);
      hit.addEventListener("blur", hideTip);
    }

    for (const form of root.querySelectorAll("form[data-budget-key]")) {
      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const key = form.getAttribute("data-budget-key");
        const limitRaw = form.elements.monthly_limit_usd.value.trim();
        const payload = {
          budget_key: key,
          monthly_limit_usd: limitRaw === "" ? null : Number(limitRaw),
          warn_pct: Number(form.elements.warn_pct.value || 80),
          critical_pct: Number(form.elements.critical_pct.value || 100),
          overage_policy: form.elements.overage_policy.value,
          enabled: Boolean(form.elements.enabled.checked),
          notes: form.elements.notes.value.trim(),
        };
        try {
          await apiPost("/api/admin/cost/budget", payload);
          if (typeof onNotify === "function") onNotify(ui('cost.saved'));
          await load(currentDays);
        } catch (err) {
          if (typeof onNotify === "function") onNotify(ui('cost.saveError', {error:err?.message || ui('cost.error')}), "error");
        }
      });
    }
  }

  async function load(days = currentDays) {
    if (!root || loading) return;
    currentDays = Number(days || 30);
    loading = true;
    render();
    try {
      const owner = getOwner?.();
      const data = await apiGet(`/api/admin/cost/overview?days=${encodeURIComponent(currentDays)}`);
      if (owner !== getOwner?.()) { loading = false; return; }
      latestData = data;
      loadedBy = owner;
    } catch (err) {
      loadedBy = null;
      root.innerHTML = `<section class="admin-card admin-cost-loading-card"><p class="admin-cost-error">${escapeHtml(ui('cost.loadError', {error:err?.message || ui('cost.error')}))}</p></section>`;
      loading = false;
      return;
    }
    loading = false;
    render();
  }

  root?.ownerDocument?.addEventListener("aeris-language-change", () => {
    if (!loadedBy || getOwner() !== loadedBy || !root.getClientRects().length || loading) return;
    const forms = new Map(Array.from(root.querySelectorAll("form[data-budget-key]"), form => [form.dataset.budgetKey, form]));
    const expanded = Array.from(root.querySelectorAll("details"), node => node.open);
    render();
    root.querySelectorAll("details").forEach((node, index) => { node.open = expanded[index]; });
    for (const form of root.querySelectorAll("form[data-budget-key]")) {
      const previous = forms.get(form.dataset.budgetKey);
      if (!previous) continue;
      // Keep the original controls, including unfinished numeric input.
      for (const field of form.querySelectorAll("input,textarea")) {
        const original = previous.elements.namedItem(field.name);
        original.placeholder = field.placeholder;
        field.replaceWith(original);
      }
      form.elements.overage_policy.value = previous.elements.overage_policy.value;
    }
  });
  return Object.freeze({ load });
}
