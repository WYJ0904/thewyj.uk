// Public store disclosure. No account, script, tracking pixel or consent mutation.
const page = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>Aeris × DS 浏览器扩展隐私政策 · Extension Privacy Policy</title>
<link rel="icon" href="/favicon.ico">
<link rel="stylesheet" href="/styles.css">
<link rel="stylesheet" href="/design-system.css">
<link rel="stylesheet" href="/product-ui.css">
</head>
<body class="policy-document">
<header class="policy-nav"><a href="/">Aeris × DS</a><nav><a href="#zh">简体中文</a><a href="#en" lang="en">English</a></nav></header>
<main class="policy-article">
<article id="zh">
<h1>Aeris × DS 浏览器扩展隐私政策</h1>
<p>适用于 Chrome 和 Microsoft Edge 版 1.0.1。2026 年 12 月 27 日生效。发布方为 WYJ0904。扩展免费，关联网站的会员、存储或 AI 服务可能收费。扩展与 DeepSeek 无官方合作关系。</p>
<h2>何时读取数据</h2>
<p>点击浏览器工具栏的图标打开侧栏。只有选择读取操作时，扩展才按所选方式读取当前标签页的标题、去掉查询参数和片段的地址、选区或可见正文。在 DS 或 DeepSeek 对话页选择读取对话时，扩展只提取已加载的可见问答。扩展不持续监控浏览记录，不读取密码输入框、Cookie、登录令牌或平台 API 密钥，也不调用其他平台的私有接口。</p>
<p>你选中的网页、地址路径、提示词和对话可能包含个人信息或敏感内容，包括通信记录。扩展不能识别所有出现在正文里的秘密。请在交接前检查并删除不应分享的内容，只处理你有权使用的信息。</p>
<h2>本地文件、收藏和删除</h2>
<p>你主动选择的 JSON 文件在本机解析。预览、分类和未发送的草稿只在当前侧栏内存中处理。点击「清空草稿」或关闭面板可清除这些内容。商店版收藏的提示词以 AES-GCM 加密保存在本机扩展存储中，密钥由同一浏览器配置保存。能使用该配置的人仍可通过侧栏查看收藏。收藏会保留，直到你删除收藏或清除扩展数据。扩展没有后台同步、广告或使用分析。</p>
<p>导出的文件由你保存在设备上，需自行删除。只有点击复制时才将勾选的 Markdown 文本写入系统剪贴板。扩展不读取剪贴板。系统可能保留或同步剪贴板历史，请按设备设置自行清除。向 DeepSeek 官网交接需你自行粘贴、核对并发送，扩展不自动提交消息或同步原生会话。</p>
<h2>何时向网站交接</h2>
<p>点击交接按钮并允许相应站点权限后，扩展打开目标 HTTPS 页面。交给 Aeris 时，标题、分类及所选资料（如链接、剪藏正文或对话）组成 Markdown 文件放入知识库待上传队列。交给 DS 时，所选文本与提示词进入草稿，或将选中的问答整理为 JSON 放入历史导入界面。此时目标页面即可访问这些数据。扩展不代你点击上传、确认导入或发送。</p>
<p>网站打开时会收到常规网络请求及浏览器按站点规则携带的会话信息。网站自己的草稿、存储、保留和删除规则自交接起适用。你确认发送 AI 请求后，相关网站可将必要的上下文交给所选模型的服务提供商处理。请在目标网站管理已交接的资料，参阅 <a href="/privacy">Aeris 隐私政策</a>和 <a href="https://ds.thewyj.uk/privacy">DS 隐私政策</a>。卸载扩展不会删除网站记录。可在浏览器的扩展管理页撤销对两个站点的授权。</p>
<h2>使用限制与联系</h2>
<p>数据仅用于你请求的剪藏、整理和上下文交接。扩展不出售用户数据，不用于广告、信用评估或贷款，不将资料用于无关目的。扩展对用户数据的使用和转移遵循 Chrome 网上应用店用户数据政策及其受限使用要求。涉及网站端的访问、更正、删除或隐私问题，请联系 <a href="mailto:support@thewyj.uk">support@thewyj.uk</a>。请勿通过邮件发送密码、验证码或密钥。</p>
</article>
<hr>
<article id="en" lang="en">
<h1>Aeris × DS extension privacy policy</h1>
<p>Effective December 27, 2026. This policy covers version 1.0.1 for Chrome and Microsoft Edge, published by WYJ0904. The extension is free. Memberships, storage and AI services on linked sites may cost money. This extension is independent of DeepSeek.</p>
<h2>When the extension reads data</h2>
<p>Click the toolbar icon to open the panel. Only when you choose a capture action does the extension read the active tab’s title, URL without query or fragment, selection or visible article text, depending on your choice. On DS or DeepSeek, the conversation action extracts visible turns already loaded on the page. The extension does not monitor browsing history in the background, read password fields, cookies, sign-in tokens or platform API keys, or call private platform interfaces.</p>
<p>Page text, URL paths, prompts and conversations may include personal information, correspondence or sensitive details. The extension cannot identify every secret embedded in text. Review and remove sensitive material before sharing. Only process information you have permission to use.</p>
<h2>Local files, favorites and deletion</h2>
<p>JSON files you choose are parsed locally. Previews, categories and unsent drafts are processed in panel memory. Clear the draft or close the panel to discard them. The store build encrypts favorite prompts with AES-GCM in local extension storage. The same browser profile holds the key. Anyone using that profile can still view favorites in the panel. Favorites remain until you remove them or clear that data. There is no background synchronization, advertising or extension analytics.</p>
<p>Delete exported files from your device yourself. Copying explicitly writes selected Markdown text to the system clipboard. The extension does not read the clipboard. Your operating system may keep or sync clipboard history. You can clear it in system settings. On DeepSeek, you paste, review and send the text yourself. The extension does not submit messages or synchronize native sessions.</p>
<h2>What reaches a website</h2>
<p>When you request a handoff and grant the relevant site permission, the extension opens the destination over HTTPS. Aeris receives a Markdown file with the title, category and selected link, text or conversation in its knowledge base upload queue. DS receives selected text and prompts as a draft, or selected turns as a JSON file in its history importer. The destination page can access this material at that point. The extension does not click upload, confirm import or send on your behalf.</p>
<p>Opening a site sends normal network requests, including the session information the browser supplies to that site. Site-specific draft, storage, retention and deletion practices apply from handoff. If you send an AI request, the site may provide necessary context to the selected model provider. Manage shared content on the destination site. See the <a href="/privacy">Aeris privacy policy</a> and <a href="https://ds.thewyj.uk/privacy">DS privacy policy</a>. Removing the extension does not delete website records. You can revoke site permissions in the browser extension manager.</p>
<h2>Limited use and contact</h2>
<p>The extension uses data only to capture, organize and transfer context as you request. It does not sell data or use it for ads, credit assessment, lending or unrelated purposes. Its use and transfer of user data follows the Chrome Web Store User Data Policy, including the Limited Use requirements. For privacy, access, correction or deletion requests, contact <a href="mailto:support@thewyj.uk">support@thewyj.uk</a>. Never email passwords, verification codes or keys.</p>
</article>
</main>
<footer class="site-help-footer"><a href="https://www.thewyj.uk">© WYJ0904 · Aeris</a> · <a href="https://github.com/WYJ0904/thewyj.uk">AGPL-3.0-only</a></footer>
</body></html>`;

export function onRequestGet() {
  return new Response(page, { headers: {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "public, max-age=300",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
  } });
}

export function onRequestHead() {
  return new Response(null, { headers: onRequestGet().headers });
}
