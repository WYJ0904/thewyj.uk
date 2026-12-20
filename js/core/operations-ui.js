const lang = () => document.documentElement.lang.slice(0,2);
export const tr = (zh,en,ja) => lang()==='ja' ? ja : lang()==='en' ? en : zh;
export function element(tag,cls,...children) {
  const el=document.createElement(tag);
  if(cls) el.className=cls;
  el.append(...children.filter(v=>v!=null));
  return el;
}
export function button(text,click,cls='button-secondary'){
  const b=element('button',cls,text);
  b.type='button';
  b.addEventListener('click',click);
  return b;
}
export function scopes(){
  return {
    learning_summary:tr('学习摘要','Learning summary','学習概要'),
    finance_diagnostics:tr('财务诊断','Finance diagnostics','家計の診断'),
    file_metadata:tr('文件元数据','File metadata','ファイル情報'),
    clipboard_metadata:tr('剪贴板元数据','Clipboard metadata','クリップボード情報'),
    ds_session_diagnostics:tr('DS 会话诊断','DS session diagnostics','DS セッション診断'),
  };
}
export function readableDate(date){
  return date && Number.isFinite(Date.parse(date)) ? new Date(date).toLocaleString(document.documentElement.lang) : '—';
}
export function stateLabel(value){
  return ({
    requested:tr('待确认','Requested','承認待ち'),active:tr('生效中','Active','有効'),expired:tr('已过期','Expired','期限切れ'),
    revoked:tr('已撤销','Revoked','取消済み'),rejected:tr('已拒绝','Rejected','拒否済み'),
    allowed:tr('允许','Allowed','許可'),denied:tr('拒绝','Denied','拒否'),
    sent:tr('已发送','Sent','送信済み'),failed:tr('失败','Failed','失敗'),
    skipped_unconfigured:tr('未配置，已跳过','Skipped · not configured','未設定のためスキップ'),
    approved:tr('已批准','Approved','承認済み'),cancelled:tr('已取消','Cancelled','キャンセル済み'),
    reconcile_required:tr('需要对账','Reconciliation required','照合が必要'),
    posted:tr('已入账','Posted','記帳済み'),complete:tr('完整','Complete','完了'),
    partial_estimated:tr('部分估算','Partly estimated','一部推計'),incomplete_unknown:tr('缺少凭据','Incomplete evidence','証跡不足'),
    draft:tr('草稿','Draft','下書き'),scheduled:tr('已预约','Scheduled','予約済み'),
    pending:tr('待处理','Pending','保留中'),resolved:tr('已解决','Resolved','解決済み'),open:tr('未解决','Open','未解決'),
  })[value] ?? value;
}
