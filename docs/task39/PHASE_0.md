# Task39 预检与设计依据

2026-12-12，基线 [642aad24](https://github.com/WYJ0904/thewyj.uk/commit/642aad24ef367bccc5157bbcb80212884140bcda)。已读固定目录 AGENTS、Windows 迁移与暂停交接、V6.3 路线图 Task39、P07 视觉报告和当前 design-system.css。仅本任务恢复。固定目录原 Hotfix 不动，独立工作树 aeris-task39，分支 codex/task39-share-experience，基线产物和隔离测试保存在 .wrangler/task39。未操作 DS、Android、权限、数据库迁移或发布指针。

## 原有合同与实查

| 原入口 | 授权及生命周期 | 本轮处理 |
| --- | --- | --- |
| /share/text/:id、/share/qr/:id | Task14 POST /api/share/text/read，密码可选，成功 UPDATE 计次，达到上限或阅后即焚进入待删除 | 保留手动打开，禁止预取和自动重试。纯文本节点、独立滚动、复制反馈。二维码继续用本地 vendor/qrcode.js 编码原文，告知保存后不再受访问密码保护 |
| /share/clipboard/:code | 六位码，POST /api/share/clipboard/read，默认读取后销毁 | 不预读、不显示码、不生成外部摘要。与 Task36 云剪贴板分离 |
| /share/file/:id | Task14 POST /api/share/file/authorize 检查密码、过期、R2 HEAD 和次数，GET /api/share/file/download 持有短时 grant | 明确领取授权计次，再由访客下载。历史文件没有 Task22 的 preview_policy，保持附件下载 |
| /transfer#share=:id | Task22 GET /api/transfer/shares/:id，POST authorize，GET download。Task28 私有附件还要求本人、文件范围和会话绑定 | 片段不上传 Pages。旧网页用 ?password= 请求元数据，现发编码后的专用头，旧请求继续兼容。仅通过 Task28 文件策略且在体积限制内的文本或位图可以按需预览。沿用下载授权，不把 R2 公开。多文件共享授权及一次性限制不变 |
| /share/room/:id#invite=… | [#213](https://github.com/WYJ0904/thewyj.uk/pull/213) 审查 38e2ef62 的 SERVER、SECURITY、room-client 与 room-store，后续更新至 f4b170f3 | 仅通用元数据并交回应用原入口。邀请片段由 Task38 解析，加入由其签名、公钥及服务端成员合同决定。未合并，不能用旧房间或模拟邀请验收 |

Task27 登录由原会话解析，权限不足不额外暴露私有附件。Task30 DATA_CATALOG_AND_RETENTION、privacy-service 的撤回路径覆盖 Task14/22 及下载授权，按原清理策略删除。既有接口有意合并不存在、过期、无权访问等状态的，客户端不猜测具体原因。Task22 主动撤销清理成功后变成 deleted，现有测试规定返回 404，维持此隐私边界。仍处于 revoked 时显示明确撤销反馈，私有附件先执行所有者检查。

既有主页 OG 是产品概览，分享页沿用同一 index 模板，Pages 仅按路由类型重写，使用已有静态 [Aeris 品牌图](https://thewyj.uk/assets/brand/aeris-og.png)。不从路径标识、查询串或片段插入数据。分享页和相关 API 使用 private, no-store 和 X-Robots-Tag，不加入 sitemap。原中间件提供 no-referrer、nosniff、DENY。SW 跳过 API，导航原本失败时回退通用离线壳，绝不把用户响应写入发布清单。noindex 不承担鉴权。

只读核对 Wrangler 4.118.0 的 Pages、Workers Scripts 和 D1 写范围。Cloudflare 控制面 Pages thewyj-uk 正式分支 main，部署 5e66b9c0-0b59-4b68-9870-7c0013177331，Preview 和 Production 的 D1/R2 各自绑定 wyj-cloud-preview 与 wyj-cloud-production。站点 http_request_cache_settings 阶段查询返回 404/10003，无该阶段入口规则集，此结果不代表全部边缘路径实测。未用写操作验证生产权限。已向 Task38 协调，优先其共享环境。测试使用已安装 Chrome、Playwright、Miniflare 和编译的 Pages Worker。只对分享入口使用 Frontend Design、UI UX Pro Max、Taste、Impeccable、Hallmark 的层级、触控、视觉克制及反馈检查项。

## 设计前查阅的公开材料

- [Google Drive](https://support.google.com/drive/answer/6211862)、[Dropbox](https://help.dropbox.com/share/set-link-permissions)、[iCloud Drive](https://support.apple.com/en-asia/guide/iphone/iph17f9f92a6/ios) 供区分持链接、密码和受限访问。文件名与接收动作优先，转发置后，不引入新的申请权限流程。
- [WeTransfer](https://wetransfer.com/help-center/troubleshooting/error-codes) 首页无法直接渲染，补查帮助中心的过期与不完整链接说明。[LocalSend](https://localsend.org/) 供对照接收确认和移动端文件状态。
- [Signal](https://support.signal.org/hc/en-us/articles/360051086971-Group-Link-or-QR-code)、[WhatsApp](https://www.whatsapp.com/security)、[Element](https://element.io/help) 供区分邀请、授权及加密说明。加入前不声称已成为成员或能够阻止系统截图。
- [GitHub Gist](https://gist.github.com/) 供对照纯文本阅读与复制。[Apple HIG](https://developer.apple.com/design/human-interface-guidelines/motion) 和[减少动态效果](https://developer.apple.com/help/app-store-connect/manage-app-accessibility/reduced-motion-evaluation-criteria/)、[One UI](https://www.samsung.com/global/galaxy/apps/one-ui/)、[Linear](https://linear.app/) 供对照缩短过渡、可触达操作及信息排序。视觉采用 Aeris 的字阶、标志、明暗表面和 Motion 变量。
- [Open Graph](https://ogp.me/) 与 [Cloudflare 缓存控制](https://developers.cloudflare.com/cache/concepts/cache-control/) 供核对通用元数据和私有响应策略。没有抓取真实私人链接或复制其他品牌素材。
