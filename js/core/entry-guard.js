// Independent of the module graph: a failed import cannot run app.js recovery.
(() => {
  const entry = document.querySelector('script[type="module"][src^="/app.js?"]');
  const screen = document.getElementById('entryScreen');
  if (!entry || !screen) return;
  const retry = document.getElementById('entryRetry');
  const label = document.getElementById('entryProblem');
  function offerReload(failed) {
    if (!screen.isConnected || document.documentElement.dataset.bootState) return;
    const language = location.pathname.match(/^\/(en|ja)(?:\/|$)/)?.[1] || navigator.language;
    const [problem, slow, button] = /^ja/i.test(language)
      ? ['ページを読み込めませんでした。', '読み込みに時間がかかっています。', '再読み込み']
      : /^en/i.test(language)
      ? ['Could not load the page.', 'Loading is taking longer than usual.', 'Reload']
      : ['页面资源加载失败。', '页面仍在加载，请稍候。', '重新加载'];
    label.hidden = false;
    label.textContent = failed ? problem : slow;
    retry.textContent = button;
    retry.hidden = false;
    retry.onclick = () => location.reload();
  }
  const timer = setTimeout(() => offerReload(false), 10000);
  entry.addEventListener('error', () => {
    clearTimeout(timer);
    offerReload(true);
  }, { once: true });
  entry.addEventListener('load', () => {
    clearTimeout(timer);
    if (!document.documentElement.dataset.bootState) offerReload(true);
    else {
      label.hidden = true;
      retry.hidden = true;
    }
  }, { once: true });
})();
