# Task38 临时聊天交互预检

2026-12-12，基线 `0e6ad204`。以下是实现前代码检查与公开资料调研。未使用其他产品的账号，未把产品页面当作 Aeris 功能验收。

## 旧版入口和行为

- 工具箱 `/tools/temporary-room` 通过 `js/tools/catalog.js`、`tools.js` 的 `renderTemporaryRoom` 创建、复制分享链接、在本机绘制二维码、按 ID 和可选密码进入、发送文本及清空。参数预设支持分钟数与消息容量。共用表单还显示“首次读取后销毁”，但房间请求从未发送此字段，Task14 房间也没有这个语义。
- `/share/room/:id` 先走 `app.js` 的 `showShareRoute`，再调用 `tools.js` 的 `showShareViewer`，允许访客凭分享凭据进入。两条链路使用不同的表单与消息渲染。分享页把所有留言拼成一个 `pre`，工具箱按 ID 去重、按时间排序，列表变化时重建所有留言，距底部 32 px 内跟随。缺少向上阅读时的新消息入口。
- `functions/_lib/task14-{model,service}.mjs` 的房间存续 1 至 10080 分钟，默认 60 分钟。容量 1 至 200 条，默认 50 条，超量删除最早的消息。显示名称至多 30 字符，文本框至多 4000 字符，服务端上限为 4096 个 UTF-8 字节。要单独检查多字节文本。房间没有文件消息入口或附件字段，Task28 的独立文件传输不应绕过房间授权。
- `startRoomPolling` 每 4 秒取整间房的消息，错误后按 8、16、30 秒退避，隐藏时仅跳过请求。每小时可见空闲标签理论上约 900 次拉取，未计请求耗时。发送需等服务端响应再显示。AbortError 分支直接返回，后续没有再调度。投递状态与断线后的补收进度无法独立判断。这些是代码推导，耗时、请求数和断网复现需要另测。
- Task33 对旧留言使用 `room:workbench:…`、`room:share:…` 等草稿键，以明文保存。虽然旧房间调用处传了 24 小时参数，`saveToolDraft` 只转发标签，实际使用通用默认 30 天。稳定幂等键只覆盖本次发送尝试。通用出站队列不接收聊天消息。新密文队列应按账号、设备和房间隔离，只有用户点发送才入队。消息、密钥和邀请不进入参数预设、搜索、通用草稿或遥测。
- `_headers` 限制脚本、样式和网络请求同源，设置 `no-referrer`。入口脚本均来自本站。邀请中的秘密不应进入路径、查询字符串或路由状态。进入页面即从地址栏移除，仅交给当前房间。展示消息使用文本节点，避免以 HTML 渲染解密结果。复制与二维码都由用户主动操作，二维码需按凭据对待。
- `js/core/motion.js` 已有 `createMotionScope`、`motionDuration`、`prefersReducedMotion`，可随路由卸载取消动画、监听和定时器，兼容系统与 Android 减弱动效。应保留可读的文字状态。原有 `hidePrimaryScreens` 调用 `WYJTools.hide`，可以在这里同步销毁订阅、消息视图和系统保护请求。

## 实际查阅的产品资料和采用范围

| 产品与官方资料 | 看到的行为 | 对应设计 |
| --- | --- | --- |
| [Signal](https://signal.org/) 的[投递状态](https://support.signal.org/hc/en-us/articles/360007320751-How-do-I-know-if-my-message-was-delivered-or-read)及[消失消息](https://support.signal.org/hc/en-us/articles/360007320771-Set-and-manage-disappearing-messages) | 发送中、服务已接收、设备已收到与已读有不同的依据。消失计时有自己的提示，无法约束对方另行拍照。 | 在自己的气泡边展示等待同步、发送中、服务端已保存或失败。没有接收回执就不展示已读。注明消息随房间到期和已另存副本的限制。 |
| [WhatsApp 消息界面](https://www.whatsapp.com/messaging)、[群组管理](https://about.fb.com/news/2023/03/new-groups-features-on-whatsapp/)、[连接排查](https://faq.whatsapp.com/852892549070029/)与[回执](https://faq.whatsapp.com/665923838265756/) | 群组邀请和管理权限相关，连接等待状态靠近单条消息。帮助中心动态页面部分内容从官方搜索摘录核对。 | 群内管理与输入区分开。房主在成员列表旁处理移除，在邀请旁撤销。弱网中保持输入可用，在具体失败消息旁给出重试。 |
| [Telegram](https://telegram.org/) 的[限时邀请和自动删除](https://telegram.org/blog/autodelete-inv2/) | 邀请时限和消息计时分开管理，管理员从群资料进入。 | 区分邀请过期、撤销与整间房关闭。仅参考入口和状态，不推断 Telegram 普通群聊具备端到端加密。 |
| [Element](https://element.io/) 的[设备验证](https://docs.element.io/latest/element-support/device-verification/how-to-verify-devices/)与[解密问题](https://docs.element.io/latest/element-support/quick-start-guide/frequently-asked-questions/) | 设备信任和历史密钥可用性各有条件。恢复依赖其他设备或已有恢复凭据。 | 分开显示连接失败和无法解密。提示密钥遗失的实际限制，不能暗示仅凭账号就能从服务器找回历史消息。 |
| Apple Messages [气泡与传输能力](https://support.apple.com/en-us/104972)、[追看未读消息](https://support.apple.com/en-ie/guide/iphone/iphe9b48b89e/27/ios/27)与[信息效果](https://support.apple.com/en-gb/104970) | 直接读到气泡和回执差异说明。后两页直连在检索工具报错，从官方检索摘录核对了跳往未读消息与减少动态效果选项。 | 气泡对齐辅助区分发言人，用文字表达状态。上翻时保留阅读位置，提供新消息入口。减弱动效时跳过位移，仍更新状态。 |
| Samsung One UI [Galaxy 手机和平板键盘模式](https://www.samsung.com/us/support/answer/ANS10001592/) | 键盘可切换单手、浮动和横屏分拆模式，高度和占位随设备及设置改变。 | 不预设键盘高度。按可见视口布置消息区和可增高的输入行，检查窄屏、横屏、键盘组合输入、发送和收起。普通模拟器不能证明三星实体键盘表现。 |
| Linear [实时同步与离线](https://linear.app/docs/get-the-app) | 同步慢或积压时显示同步字样和待发数，恢复连接后发送本地变更。 | 本地提交先反馈，显示尚未确认的具体条目。列表按稳定 ID 更新，避免轮询时反复重排或抢焦点。 |
| Cloudflare [D1 重试](https://developers.cloudflare.com/d1/best-practices/retry-queries/)与[退避边界](https://developers.cloudflare.com/durable-objects/best-practices/automatic-retries/) | 响应丢失无法判定写入失败。可重试写入需要相同标识和参数。不同错误的重试条件有区别。 | 区分重连与永久拒绝。保留同一密文和标识，通过游标补收。仅参考退避原则，不假设 Pages HTTP 具有 Durable Objects 的自动重试能力。 |

## 验收口径

官方页面保留了浏览器截图和[首次访问记录](evidence/references/sites.json)。已保存 [WhatsApp 邀请与群组管理（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)、[Telegram 邀请与自动删除（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)、[Apple Messages 消息类型（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)、[Linear 同步与离线文档（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)和 [Cloudflare 重试文档（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)。首次对 Signal、Samsung 的导航及 Element 的截图有超时。随后从 [Signal 官方首页（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)、[Samsung 官方 One UI 设计页（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)及 [Element 设备验证（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)取得真实浏览器截图。[补拍记录](evidence/references/fallback-sites.json)

业务上分别验证创建、邀请、刷新、离线与错时收发、撤销和关闭。布局上独立检查短屏横屏、虚拟键盘、长消息、滚动锚点、焦点和返回。视觉检查使用真实操作的明暗主题截图，关注状态层级、气泡分组和控件可读性。动效与性能检查使用真实录屏、浏览器时间线与网络数据，分开报告本地响应、加解密、服务端确认和另一设备补收。浏览器、WebView 模拟器和实体设备分别登记。
## 两个入口共用一个聊天视图

`tools.js` 在原工具和分享路由挂载 `js/tools/room.js`，仅接受旧房间的查阅和房主清空。原预设继续保存分钟、消息容量及可选保护偏好。房间名称、显示名称、密码、链接和聊天正文都不进入预设。房间名称和显示名称属于服务可见的房间元数据。

打开房间后，标题附近展示剩余时间、同步状态、加密模式和本机截图保护能力。管理与邀请独立打开，只有房主看到邀请操作。查看二维码时才本机生成，关闭时清空二维码和邀请框。成员身份以设备为单位。完整指纹可展开核对，同名时追加短标记用于区分。短标记不能代替其他可信渠道上的完整指纹核验。签名无效时阻止发送与重试，房主可以移除对应设备。已关闭、被移除、主动退出等状态清空视图；普通返回保留本机重进凭据。损坏的本机密钥须二次确认才丢弃，普通连接失败没有此入口。

旧版本机草稿在原恢复中心保留到原定过期或用户手动清除。仅在点击“复制旧版留言草稿”时重新按当前账号与草稿 ID 读取并复制。旧版访客分享页只提供与该房间 ID 匹配的本机访客草稿复制。旧内容不会自动带入新房间或自动发送。

输入框保留原草稿功能，250 毫秒停止输入后用本机不可导出包装密钥和独立随机 IV 加密。账号、房间、成员和草稿到期均参与认证。有效期取 24 小时与房间到期的较早者。空白删除、确认提交、到期、登录退出或房间清理会移除对应草稿。明确离开视图时尝试写入最后一次编辑，突然杀进程或储存失败可能失去尚未落盘的内容。恢复草稿不会触发发送。

聊天弹窗使用现有设计令牌和 `--ds-overlay-height`、`--ds-overlay-top` 适配可见视口。桌面 Enter 发送，Shift+Enter 换行，组合输入按键期间不发送。触控键盘可直接换行，单独提供发送按钮。已启用保护的房间在页面隐藏时遮挡视图，普通浏览器明确提示「此设备不支持系统级截图保护。」此遮挡无法阻止系统截图、屏幕录制、浏览器扩展或外部设备拍摄。

## 第一轮本地浏览器检查

在首轮浏览器产物 `.wrangler/task38/browser-1797038896625` 中检查了工作台、桌面、平板、手机、离线、横屏、长消息和成员面板共八张操作图。桌面浅色中消息分列，成员名称和发送状态独立成行。手机深色中，离线等待与服务器保存两种结果在同一气泡下方更新；截图能力文案与连接状态分开。长消息在气泡内换行，滚动时标题与输入保留。观察到 390 像素视口右侧保留 15 像素全站滚动条槽，平板浮层贴边，成员面板保护文字最后两个字换行。针对当前房间调整了全屏滚动条槽、平板及桌面边距和资料字号，保留其他页面既有布局。

该次点击至首个消息列表 DOM 变更样本为 8.1、10.2、7.1 毫秒，对应下一帧回调为 13.3、21.7、10.9 毫秒。创建到窗口可见 1779.7 毫秒，错时上线到补收 542.2 毫秒。这些是 Chrome 和隔离本地模拟服务的单次观察，下一帧回调未测量物理屏幕显示时间。这些数据不代表真实移动网络或正式环境。
## 专项复验及原始证据

本机 Chrome 和独立 Miniflare D1，使用两个合成身份。执行 [room-ui.mjs](../../qa/task38/room-ui.mjs)，第二轮 13 组通过。[脱敏记录及各视口尺寸](evidence/room-ui.json) · [访客操作原始录屏（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)。录屏时长 35.8 秒，390 × 844，VP9，25 fps。访客在减弱动效模式下加入、收发、打开资料、举报并退出。保留等待时间，未录入房主的登录表单、邀请面板或二维码。截图中的房间 ID 与设备公钥指纹均来自隔离测试，房间已关闭。

| 验收维度 | 观察、实测与边界 |
| --- | --- |
| 业务正确性 | 访客通过邀请加入，能看到自己的[离线待发状态（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)和重新联网后的[服务端已保存（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)。本机加密草稿在邀请轮换后可恢复，清空编辑框同步清除草稿。旧版草稿只在主动点击后复制，此项使用隔离的剪贴板替身。举报只写对应成员及原因。向测试页提供错误设备签名后，发送按钮禁用并标出错误设备。断网不显示清密钥入口。破坏本机测试密钥后，用户可取消或明确清除，房主仍能关房。 |
| 布局、滚动与触控 | 五个视口逐一核对主要返回、房间信息和发送按钮均至少 44 × 44 CSS 像素。对话框、编辑框与滚动区不互相遮挡。[窄屏（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)五行编辑框约 136 像素，[横屏（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)限高后约 77 像素，消息列表仍约 145 像素。输入组合中的 Enter 不发送，桌面 Enter 与访客触控提交各自生效。使用浏览器触控模拟与合成组合键事件；Android 系统输入法另验。 |
| 产品视觉 | 逐张查看本轮八张图。移动端右侧空槽已消失，[平板（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)保留外边距，[桌面（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)标题、连接和能力说明分层。[资料页（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)能区分房主、本人、展开的公钥指纹和举报操作。气泡内的 `<b>` 是专门输入的测试文本，已确认没有生成真实 HTML 元素。此次仅记录工程审查，所有者视觉验收未进行。 |
| 动效与性能 | 核查减弱动效模式仍显示逐条状态与保护能力变化。35 条已持久化消息的[长列表（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)在 60 个动画帧间隔内用脚本滚动 2371 CSS 像素，Chrome 无头环境中用时 250.6 毫秒，最长回调间隔 8.6 毫秒。这是脚本滚动采样，不能换算为真机帧率。没有以缩短等待或减少列表项达标。 |

第一轮在 `pageshow` 后的即时可见性检查失败。发布前复测再次捕获遮罩已移除而消息区仍为隐藏的状态。窄范围探针在模拟 Android 减弱动效时，连续 20 次观察到房间子元素的可见性被 CSS 过渡延迟。r3 对房间子元素应用减弱动效时关闭过渡，三种动效设置各 20 轮隐藏和恢复均即时生效。浏览器房间专项 13/13，额外断言 Android 减弱动效属性下的即时隐藏和恢复。这项复验覆盖网页遮挡，系统截图保护另见 Android 实测。[专项结果](evidence/room-ui-r3.json) · [修复前后探针](evidence/veil-motion-r3.json)

> 历史录屏及图片已移入[私有归档索引](../audit/task51/phase2/ARCHIVE_INDEX.md)，原始路径和哈希可用于恢复。
