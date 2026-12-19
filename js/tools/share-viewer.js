import { t, setMessageText } from '../core/i18n.js?release=20261219-aeris-task62-fluid-navigation';
function qrPngDataUrl(qr, cellSize = 8, quietModules = 4) {
  const moduleCount = qr.getModuleCount();
  const pixels = (moduleCount + quietModules * 2) * cellSize;
  const canvas = document.createElement("canvas");
  canvas.width = pixels;
  canvas.height = pixels;
  const context = canvas.getContext("2d");
  if (!context) throw new Error(t('share.canvas'));
  context.imageSmoothingEnabled = false;
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, pixels, pixels);
  context.fillStyle = "#000000";
  for (let row = 0; row < moduleCount; row += 1) {
    for (let column = 0; column < moduleCount; column += 1) {
      if (!qr.isDark(row, column)) continue;
      context.fillRect(
        (column + quietModules) * cellSize,
        (row + quietModules) * cellSize,
        cellSize,
        cellSize,
      );
    }
  }
  return canvas.toDataURL("image/png");
}

export function showQrCode(target, value) {
  target.innerHTML = "";
  if (typeof window.qrcode !== "function") {
    const fallback = document.createElement("p"); setMessageText(fallback, 'share.qrMissing'); target.appendChild(fallback); return;
  }
  try {
    const utf8Encoder = window.qrcode.stringToBytesFuncs?.["UTF-8"];
    if (utf8Encoder) window.qrcode.stringToBytes = utf8Encoder;
    const qr = window.qrcode(0, "M"); qr.addData(String(value)); qr.make();
    const image = document.createElement("img"); image.src = qrPngDataUrl(qr); image.alt = t('share.qrLabel'); target.appendChild(image);
    const download = document.createElement("a"); download.href = image.src; download.download = `qr-${Date.now()}.png`; setMessageText(download, 'share.downloadQr'); target.appendChild(download);
  } catch (error) {
    const fallback = document.createElement("p"); fallback.textContent = t('share.tooLong',{reason:error.message}); target.appendChild(fallback);
  }
}


const get = id => document.getElementById(id);
let dispose;

export function showTemporaryShare(type, rawId) {
  dispose?.();
  const viewer = get('shareViewer');
  const output = get('shareViewerOutput');
  const extra = get('shareViewerExtra');
  const input = get('sharePasswordInput');
  const open = get('openShareBtn');
  const message = get('shareViewerMessage');
  const meta = get('shareViewerMeta');
  const field = get('sharePasswordField');
  const titles = { workflow:'share.workflow', text:'share.text', clipboard:'share.clipboard', qr:'share.qr', file:'share.file' };
  const controller = new AbortController();
  const { signal } = controller;
  let timer, refreshSummary, refreshTime;
  document.addEventListener('aeris-language-change', () => {
    refreshTime?.();
    refreshSummary?.();
    const qr = extra.querySelector('img');
    if (type === 'qr' && qr) qr.alt = t('share.qrLabel');
  }, {signal});
  function clear() {
    refreshTime = null;
    refreshSummary = null;
    clearInterval(timer);
    output.replaceChildren();
    extra.replaceChildren();
    output.classList.add('hidden');
    input.value = '';
    viewer.removeAttribute('data-open');
  }
  function stop(reason) {
    clear();
    field.classList.add('hidden');
    open.hidden = true;
    setMessageText(meta, reason);
    message.dataset.tone = 'error';
    setMessageText(message, 'share.contact');
  }
  dispose = () => { controller.abort(); clear(); };
  window.addEventListener('pagehide', dispose, {once:true,signal});
  clear();
  viewer.dataset.shareType = type;
  viewer.classList.remove('hidden');
  viewer.setAttribute('aria-hidden','false');
  setMessageText(get('shareViewerTitle'), Object.hasOwn(titles, type) ? titles[type] : 'share.temporary');
  setMessageText(meta, type === 'file' ? 'share.fileHint' : 'share.openHint');
  field.classList.toggle('hidden', type === 'clipboard' || type === 'workflow');
  open.hidden = false;
  open.disabled = false;
  setMessageText(open, type === 'file' ? 'share.getFile' : 'share.view');
  message.textContent = '';
  let id;
  try { id = decodeURIComponent(rawId); } catch { id = ''; }
  if (!Object.hasOwn(titles,type) || !id) { stop('share.incomplete'); return true; }
  input.onkeydown = event => { if (event.key === 'Enter' && !event.isComposing) open.click(); };
  open.onclick = async () => {
    if (open.disabled) return;
    open.disabled = true;
    message.dataset.tone = 'info';
    setMessageText(message, 'share.checking');
    const endpoint = type === 'file' ? '/api/share/file/authorize'
      : type === 'clipboard' ? '/api/share/clipboard/read' : '/api/share/text/read';
    try {
      const response = await fetch(endpoint, {
        method:'POST', cache:'no-store', signal:AbortSignal.any([signal,AbortSignal.timeout(30000)]),
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify(type === 'clipboard' ? {code:id} : {id,password:input.value}),
      });
      const data = await response.json();
      if (signal.aborted) return;
      if (!response.ok) {
        message.dataset.tone = 'error';
        if (data.code === 'share_password_invalid') {
          setMessageText(message, input.value ? 'share.wrong' : 'share.needsPassword');
          input.select();
          input.focus();
        } else if ([400,404,410].includes(response.status)) stop('share.invalid');
        else if ([401,403].includes(response.status)) stop('share.denied');
        else setMessageText(message, response.status === 429 ? 'share.limit' : 'share.down');
        return;
      }
      const item = data.share || data.clipboard || data.download.file;
      input.value = '';
      field.classList.add('hidden');
      open.hidden = true;
      viewer.dataset.open = 'true';
      message.dataset.tone = 'success';
      setMessageText(message, 'share.success');
      if (type === 'file') {
        refreshSummary = () => {
          output.textContent = item.file_name + ' · ' + t('share.bytes', {count:item.size_bytes}) + (item.mime_type ? ' · '+item.mime_type : '');
        };
        refreshSummary();
        const link = document.createElement('a');
        link.download = item.file_name;
        link.href = data.download.url;
        setMessageText(link, 'share.download');
        link.onclick = () => { setMessageText(message, 'share.requested'); };
        extra.append(link);
      } else if (type === 'workflow') {
        const {templateSummary} = await import('./workflow-automation.js?release=20261219-aeris-task62-fluid-navigation');
        const data = JSON.parse(item.content);
        if (data.format !== 'aeris-template-1') return stop('share.invalidTemplate');
        if (signal.aborted) return;
        refreshSummary = () => { output.textContent = templateSummary(data.definition); };
        refreshSummary();
        const link=document.createElement('a');
        link.href='/tools/workflows#template='+encodeURIComponent(id);
        setMessageText(link, 'share.import');
        extra.append(link);
        setMessageText(message, 'share.permissions');
      } else {
        output.textContent = item.content;
        if (type === 'qr') {
          showQrCode(extra,item.content);
          setMessageText(message, 'share.warning');
        }
        const copy = document.createElement('button');
        setMessageText(copy, 'share.copy');
        copy.onclick = async () => {
          setMessageText(copy, 'share.copying');
          try { await navigator.clipboard.writeText(item.content); setMessageText(copy, 'share.copied'); }
          catch { setMessageText(copy, 'share.failed'); }
        };
        extra.append(copy);
      }
      output.classList.remove('hidden');
      const expires = Date.parse(data.download?.expires_at || item.expires_at);
      refreshTime = () => {
        const remaining = Math.ceil((expires-Date.now())/1000);
        if (remaining <= 0) return stop(type === 'file' ? 'share.downloadExpired' : 'share.expired');
        const time = remaining >= 60 ? t('share.minutes', {count: Math.ceil(remaining/60)}) : t('share.seconds', {count:remaining});
        meta.textContent = (item.destroyed ? t('share.last') : '') + t(type === 'file' ? 'share.downloadTime' : 'share.time', {time});
      };
      timer = setInterval(refreshTime,1000);
      refreshTime();
    } catch (error) {
      if (signal.aborted) return;
      message.dataset.tone = 'error';
      setMessageText(message, 'share.network');
    } finally { if (!signal.aborted) open.disabled = false; }
  };
  return true;
}
