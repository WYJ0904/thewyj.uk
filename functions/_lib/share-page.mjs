const titles = new Map([
  ['pk', '单词PK邀请'], ['workflow', '工作流模板'], ['text', '临时文本'], ['file', '临时文件'], ['qr', '二维码分享'],
  ['clipboard', '临时剪贴板'], ['room', '临时聊天邀请'], ['transfer', '文件分享'],
]);

// Fragments never reach Pages. Both sender and recipient use the same /transfer document.
export function shareResponse(response, path) {
  const type = path === '/transfer' ? 'transfer' : /^\/share\/([^/]+)\//.exec(path)?.[1];
  if (!type && !/^\/api\/(share\/|transfer\/shares(?:\/|$))/.test(path)) return response;
  response.headers.set('Cache-Control', 'private, no-store, no-transform');
  response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive, nosnippet');
  if (!type || !response.ok || !response.headers.get('Content-Type')?.includes('text/html')) return response;
  const title = 'Aeris · ' + (titles.get(type) || '临时分享');
  const description = '请在 Aeris 打开链接。访问权限和有效期由分享者设置。';
  const image = 'https://aeris.thewyj.uk/assets/brand/aeris-og.png';
  const meta = value => ({element(el) { el.setAttribute('content', value); }});
  const rewrite = new HTMLRewriter()
    .on('title', {element(el) { el.setInnerContent(title); }})
    .on('meta[property="og:title"],meta[name="twitter:title"]', meta(title))
    .on('meta[property="og:description"],meta[name="twitter:description"],meta[name="description"]', meta(description))
    .on('meta[property="og:url"]', meta(type === 'transfer' ? 'https://aeris.thewyj.uk/transfer' : 'https://aeris.thewyj.uk/'))
    .on('meta[property="og:image"]', meta(image))
    .on('link[rel="canonical"],link[rel="alternate"][hreflang],script[type="application/ld+json"],meta[name="robots"],meta[property="og:locale:alternate"]', {element(el) { el.remove(); }})
    .on('head', {element(el) {
      el.append(`<meta name="robots" content="noindex,nofollow,noarchive,nosnippet"><meta name="twitter:image" content="${image}">`, {html:true});
    }})
    .on('script[src^="/app.js?"]', {element(el) {
      // Installed workers discover a newer publication from /app.js in a
      // src suffix. Keep that metadata without loading the authenticated app.
      el.setAttribute('data-shell-src', el.getAttribute('src'));
      el.setAttribute('src', el.getAttribute('src').replace('/app.js', '/share-entry.js'));
    }});
  if (type !== 'pk' && type !== 'transfer' && type !== 'room') {
    const remove = {element(el) { el.remove(); }};
    rewrite.on('main > :not(#v3AppFrame),#v3AppFrame > :not(#v3MainCanvas),#v3MainCanvas > :not(#shareViewer),body > :not(main):not(script)', remove)
      .on('script:not([type="module"]):not([src^="/vendor/qrcode"])', remove)
      .on('link[rel="stylesheet"]:not([href^="/design-system.css"]):not([href^="/public-experience.css"])', remove);
    if (type !== 'qr') rewrite.on('script[src^="/vendor/qrcode"]', remove);
  }
  return rewrite.transform(response);
}
