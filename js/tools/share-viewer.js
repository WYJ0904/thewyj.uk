function qrPngDataUrl(qr, cellSize = 8, quietModules = 4) {
  const moduleCount = qr.getModuleCount();
  const pixels = (moduleCount + quietModules * 2) * cellSize;
  const canvas = document.createElement("canvas");
  canvas.width = pixels;
  canvas.height = pixels;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("当前浏览器无法绘制二维码");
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
    const fallback = document.createElement("p"); fallback.textContent = "二维码组件未加载，请复制链接"; target.appendChild(fallback); return;
  }
  try {
    const utf8Encoder = window.qrcode.stringToBytesFuncs?.["UTF-8"];
    if (utf8Encoder) window.qrcode.stringToBytes = utf8Encoder;
    const qr = window.qrcode(0, "M"); qr.addData(String(value)); qr.make();
    const image = document.createElement("img"); image.src = qrPngDataUrl(qr); image.alt = "分享二维码"; target.appendChild(image);
    const download = document.createElement("a"); download.href = image.src; download.download = `qr-${Date.now()}.png`; download.textContent = "下载二维码"; target.appendChild(download);
  } catch (error) {
    const fallback = document.createElement("p"); fallback.textContent = `内容过长，无法生成二维码：${error.message}`; target.appendChild(fallback);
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
  const titles = { workflow:'工作流模板', text:'临时文本', clipboard:'临时剪贴板', qr:'二维码分享', file:'临时文件' };
  const controller = new AbortController();
  const { signal } = controller;
  let timer;
  function clear() {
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
    meta.textContent = reason;
    message.dataset.tone = 'error';
    message.textContent = '如需再次访问，请联系分享者。';
  }
  dispose = () => { controller.abort(); clear(); };
  window.addEventListener('pagehide', dispose, {once:true,signal});
  clear();
  viewer.dataset.shareType = type;
  viewer.classList.remove('hidden');
  viewer.setAttribute('aria-hidden','false');
  get('shareViewerTitle').textContent = titles[type] || '临时分享';
  meta.textContent = type === 'file' ? '验证后获取文件信息。打开会占用一次下载授权。' : '打开会计入读取次数，内容可能在本次读取后销毁。';
  field.classList.toggle('hidden', type === 'clipboard' || type === 'workflow');
  open.hidden = false;
  open.disabled = false;
  open.textContent = type === 'file' ? '获取文件' : '打开内容';
  message.textContent = '';
  let id;
  try { id = decodeURIComponent(rawId); } catch { id = ''; }
  if (!Object.hasOwn(titles,type) || !id) { stop('分享链接不完整。'); return true; }
  input.onkeydown = event => { if (event.key === 'Enter' && !event.isComposing) open.click(); };
  open.onclick = async () => {
    if (open.disabled) return;
    open.disabled = true;
    message.dataset.tone = 'info';
    message.textContent = '正在验证访问权限…';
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
          message.textContent = input.value ? '密码错误，请重新输入。' : '此分享需要访问密码。';
          input.select();
          input.focus();
        } else if ([400,404,410].includes(response.status)) stop('链接无效、已过期或已被撤销。');
        else if ([401,403].includes(response.status)) stop('当前无法访问此分享。');
        else message.textContent = response.status === 429 ? '访问频繁，请稍后重试。' : '服务暂时不可用，请稍后重试。';
        return;
      }
      const item = data.share || data.clipboard || data.download.file;
      input.value = '';
      field.classList.add('hidden');
      open.hidden = true;
      viewer.dataset.open = 'true';
      message.dataset.tone = 'success';
      message.textContent = '打开成功';
      if (type === 'file') {
        output.textContent = item.file_name + ' · ' + item.size_bytes.toLocaleString() + ' 字节' + (item.mime_type ? ' · '+item.mime_type : '');
        const link = document.createElement('a');
        link.download = item.file_name;
        link.href = data.download.url;
        link.textContent = '下载文件';
        link.onclick = () => { message.textContent = '已请求下载，请查看浏览器下载列表。'; };
        extra.append(link);
      } else if (type === 'workflow') {
        const {templateSummary} = await import('./workflow-automation.js?release=20261213-aeris-admin-console-v2');
        const data = JSON.parse(item.content);
        if (data.format !== 'aeris-template-1') return stop('无效的工作流模板');
        output.textContent = templateSummary(data.definition);
        const link=document.createElement('a');
        link.href='/tools/workflows#template='+encodeURIComponent(id);
        link.textContent='在工作流中导入草稿';
        extra.append(link);
        message.textContent='登录后按自己的权限配置。也可以在工作流中输入分享码。';
      } else {
        output.textContent = item.content;
        if (type === 'qr') {
          showQrCode(extra,item.content);
          message.textContent = '二维码包含上方原文。保存或转发后，接收者无需访问密码即可扫码读取。';
        }
        const copy = document.createElement('button');
        copy.textContent = '复制文本';
        copy.onclick = async () => {
          copy.textContent = '复制中…';
          try { await navigator.clipboard.writeText(item.content); copy.textContent = '已复制'; }
          catch { copy.textContent = '复制失败，请手动选择'; }
        };
        extra.append(copy);
      }
      output.classList.remove('hidden');
      const expires = Date.parse(data.download?.expires_at || item.expires_at);
      const tick = () => {
        const remaining = Math.ceil((expires-Date.now())/1000);
        if (remaining <= 0) return stop(type === 'file' ? '下载授权已过期。' : '分享已过期。');
        meta.textContent = (item.destroyed ? '本次为最后一次读取 · ' : '') + (type === 'file' ? '下载授权' : '本页内容') +
          '剩余 ' + (remaining >= 60 ? Math.ceil(remaining/60)+' 分钟' : remaining+' 秒');
      };
      timer = setInterval(tick,1000);
      tick();
    } catch (error) {
      if (signal.aborted) return;
      message.dataset.tone = 'error';
      message.textContent = '未收到完整响应，请检查网络。重试可能再次计入次数。';
    } finally { if (!signal.aborted) open.disabled = false; }
  };
  return true;
}
