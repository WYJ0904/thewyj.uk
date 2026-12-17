# Task38-A · 临时聊天加密附件

2026-12-12，香港。工程核查使用独立账户、合成文件和私有存储，个人使用验收延后。

## 基线与容量

开工核对到 main `27f9a47c`，包含 #213 的文字房间和 #217 的分享页。随后合入 #216 的 `19380ae3`。原有热修复与 #215 均在其他工作树。两个环境的 `wyj_d1_migrations` 开工时最新为 0055。新增 0056，独立于单词 PK 的 0057。未修改 CI 配置或增加运行依赖。

| 限制 | 实现依据 |
| --- | --- |
| 每件 1 B 至 128 MiB，密文上限 129 MiB | 客户端以 Web Streams 读写，最大 17 个传输分片。原始数据不转码。Chrome 128 MiB 完整回读见验收记录。设备储存不足、编解码限制或极大成员目录仍可能导致失败。 |
| 最多 10 件待发 | 串行加密与上传，限制同时在内存处理的附件数量。每件独立发布、独立重试和滚动淘汰。每件保留同一批次的可选说明。 |
| 每房间 500 MiB 有效密文 | 取 Task22 普通账户的存储上限作为单房间的上限。另受房主原有总额度限制，普通账户 500 MiB、工具权益 2 GiB、站点所有者 5 GiB。已发布、有效上传及普通传输共同计入。访客使用房间的额度，按件消耗房主原有每日 100 次创建额度，不要求注册。 |
| 每片 8 MiB，最后一片按实际大小 | 复用 Task22 的范围计算、Task28 有界读取和 SHA-256 校验。小于原 16 MiB 常规分片，降低移动端瞬时缓冲。满足 [R2 分片规则](https://developers.cloudflare.com/r2/objects/upload-objects/)及 [Workers 请求体与 128 MB 内存限制](https://developers.cloudflare.com/workers/platform/limits/)。 |
| 上传窗口最长一小时 | 取房间到期与预留后一小时的较早者。限制失败和未发布的资源占用。正式消息仍按原有房间寿命及容量保存。 |
| 加密开销 | 双设备样本的 9,000,004 字节文件增加 2,863 字节。隔离 Preview 的 9,440,189 字节对象分成 8,388,608 与 1,051,581 字节。开销随设备数、签名和包边界变化，服务按实际密文字节预留。 |

Task14 原分享期限与会员创建条件、Task22 公开分享及 [Task28 单账户私有文件](../task28/SERVICE_CONTRACT.md)的授权检查保持原状。Task28 文件级 bearer 在期限内有独立效力，房间下载需要每次重新核对成员，故复用其存储、验证和清理基础，不向访客发放私有文件凭证。

## 协议和访问控制

- [Task38 原有信任边界](SECURITY.md)继续适用。复用固定版本 [OpenPGP.js](https://github.com/openpgpjs/openpgpjs/tree/v6.3.3) 和 [RFC 9580](https://www.rfc-editor.org/rfc/rfc9580.html)。先核对房主、邀请签名、设备主密钥和加密子密钥。文件是独立、带签名的 OpenPGP 二进制消息，采用 v6 多收件人 PKESK 和 v2 SEIPD，AES-256/GCM，AEAD 参数 10。文件名在 literal 包内留空。每件使用库生成的新加密材料。
- 8 MiB 切分只作用于完整 OpenPGP 密文。签名加密的消息沿用 `text-v1`，在旧客户端可显示的升级提示之后增加 `file-v1` 描述，包含名称、MIME、大小、说明、可选 JPEG 缩略图、密文长度与有序密文分片摘要。签名同时覆盖房间、发送设备、消息 ID 及成员版本。密文摘要还在上传阶段供服务检查，无法由其恢复密钥。
- D1 持有随机对象标识、房间与消息关联、成员和资源归属、大小、密文分片摘要、上传及清理状态。R2 对象键只在服务器从已验证的环境、房间和服务器生成的对象 ID 推导。两个桶均核查到托管公开访问关闭，自定义公开域名为零。访问时间、流量、大小和目录仍可观察。管理员、搜索、Task39 预览和通用恢复队列没有附件解密入口。
- `/api/temporary/room/file` 用于预留、查询已确认的分片、完成或取消。PUT `part` 的房间参数在请求头，密文在请求体。第一片比对 PKESK 指纹集合和版本，全部分片逐片校验。R2 合并后重新读取持久化的对象标识和大小。已合并且回执丢失时先查原对象。只有 ready 状态能通过 `publish`，写入再次核对成员、设备令牌摘要、会话、成员版本、有效期和全部收件人。D1 触发器让发布和消息插入同一事务完成。原消息 ID 继续约束重复投递。
- `download` 为带设备凭据的同源 POST，不发公开链接。每次检查账户、成员、入房序号、房间状态和仍可见的对应消息。新成员无法领取历史，撤销后拒绝后续请求。已开始传输的字节、已解密的内容、截图、外部查看器及另存副本无法远程收回。
- 接收端先打开签名描述，按顺序核对实际密文摘要，再流式解密。核对版本、完整长度、签名数量和对应发送设备签名之后才交付。图片、GIF、MP4、WebM、WAV、OGG、MP3 等按文件头、扩展名和声明类型选择本机解码器。无匹配解码器时可下载。PDF、Word、Excel、ZIP、未知二进制、SVG、HTML 和脚本均不在同源页面内执行。服务没有明文病毒扫描能力。缩略图在发送设备生成，收件端只在点击后下载原件。
- [Task33 合同](../TASK33_PWA_OFFLINE_RECOVERY_REPORT.md)继续排除通用二进制自动重放。房间本机库仅附加完整密文 Blob 和密文描述。重新进入时验证本机发件签名，再由用户确认续传。密文不完整、不能保存、过期或成员变更时需重新选择。在线恢复、重试与文字发送相互独立。没有承诺浏览器关闭后持续上传。服务工作线程继续跳过所有 API。
- Android 继续使用系统文件选择器。WebView Blob 无法交给现有 HTTPS 下载器，新增保存通道限定精确来源、主帧及当前房间路由。用户通过 [Storage Access Framework](https://developer.android.com/training/data-storage/shared/documents-files)选择输出位置，只接受该次系统返回的 content URI。已验证的文件按 256 KiB 二进制消息逐次确认写入，无密钥或会话交给原生下载器。导航和释放时取消。保护仍由同一 WebView 窗口承担。旧版应用缺少保存通道时显示升级提示。Web 端没有系统级截图保护。

## 清理与回滚

[Task30 留存](../task30/DATA_CATALOG_AND_RETENTION.md)每 15 分钟处理到期房间和待删文件。清空、容量淘汰、关闭、注销及成员版本变化在对应数据库事务内撤回可见性或取消未完成预留。继续有效的其他成员可阅读被移除设备已正常发送的历史，注销清除本人发送的内容。过期拒绝直接依据时钟。保留已删除消息的去重标记到房间到期。

清理只处理 `room-files/v1/<环境>/<房间>/<随机对象>`。默认一轮最多 25 项、40 个 R2 操作。失败按退避重试，8 次后保留待核查记录。未收到 R2 创建回执且没有 MPU ID 时保留意图，核查桶规则为未完成上传 7 天后自动中止。不会据此直接标记物理删除完成。对象没有写入 Task29 备份。D1 [Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/) 依计划可保留 7 或 30 天，恢复历史快照后须先重施撤销与清理状态。

如需单独停用附件，在核对环境及备份后执行以下语句，并通过新同步、下载及文字收发验证。保留 0056、当前 Task38 服务端和留存 Worker。已在传输中的请求可能完成。

```sql
UPDATE task14_metadata SET value='disabled'
WHERE key='room_files' AND value='openpgp-v1';
```

恢复前检查清理队列和权限，再将同一行从 `disabled` 恢复为 `openpgp-v1`。禁止将密文改走普通分享或回退到明文写入。

## 公开界面与源码审查

实查各项目的文件和许可。Telegram Web K 在本机网络只得到空的启动画面，Web A 到登录二维码页，未进入任何人的账户。产品观察结合 [Telegram 官方相册演示](https://telegram.org/blog/albums-saved-messages)中实际播放的全屏照片、序号和导航，以及[共享媒体说明](https://telegram.org/blog/shared-media-scrolling-calendar-join-requests-and-more)。未把需要登录的界面记为实操通过。

| 参考 | 具体采用与取舍 |
| --- | --- |
| [Web K 输入框](https://github.com/morethanwords/tweb/blob/9d427e76a688569596e495ab43873bf05513c45e/src/components/chat/input.ts)、[拖放](https://github.com/morethanwords/tweb/blob/9d427e76a688569596e495ab43873bf05513c45e/src/components/chat/dragAndDrop.ts)、[发送预览](https://github.com/morethanwords/tweb/blob/9d427e76a688569596e495ab43873bf05513c45e/src/components/popups/newMedia.tsx) | 输入旁的回形针打开两个入口。拖入、粘贴和系统选择汇合到预览，可补充或移除。保留原件，没有压缩和编辑开关。 |
| [Web K 文件行](https://github.com/morethanwords/tweb/blob/9d427e76a688569596e495ab43873bf05513c45e/src/components/wrappers/document.ts)、[环形进度](https://github.com/morethanwords/tweb/blob/9d427e76a688569596e495ab43873bf05513c45e/src/components/progressRing.tsx)、[查看器动画](https://github.com/morethanwords/tweb/blob/9d427e76a688569596e495ab43873bf05513c45e/src/components/mediaViewer/mediaViewer.scss) | 图标与名称、大小分列。SVG 圆周表示字节进度，取消独立可点。保留 Aeris 快速淡入与位移，隐私遮挡即时生效。 |
| [Web A 附件菜单](https://github.com/Ajaxy/telegram-tt/blob/37a8b9bbb9e62ca712076eb5a40799ebfd5405e9/src/components/middle/composer/AttachMenu.tsx)、[弹窗样式](https://github.com/Ajaxy/telegram-tt/blob/37a8b9bbb9e62ca712076eb5a40799ebfd5405e9/src/components/middle/composer/AttachmentModal.module.scss)、[多图](https://github.com/Ajaxy/telegram-tt/blob/37a8b9bbb9e62ca712076eb5a40799ebfd5405e9/src/components/middle/message/Album.tsx) | 窄屏限制确认弹窗高度，选择列表独立滚动。多图按选取顺序独立验证并发送，查看器连续切换。没有合并为单条相册，防止部分成功时误报整组已发送。 |
| [Web A 查看器](https://github.com/Ajaxy/telegram-tt/blob/37a8b9bbb9e62ca712076eb5a40799ebfd5405e9/src/components/mediaViewer/MediaViewerSlides.tsx)、[过渡](https://github.com/Ajaxy/telegram-tt/blob/37a8b9bbb9e62ca712076eb5a40799ebfd5405e9/src/components/mediaViewer/MediaViewer.scss)、[进度](https://github.com/Ajaxy/telegram-tt/blob/37a8b9bbb9e62ca712076eb5a40799ebfd5405e9/src/components/ui/ProgressSpinner.scss) | 全屏暗背景、左右滑动、键盘、放大后改为平移。一次只保留一份正在查看的解密结果。切换时终止旧请求，释放播放器和对象 URL。 |
| [Android 选择面板](https://github.com/DrKLO/Telegram/blob/4a0740dc2a41e53bbb563eee9dafdcf3999bb8d7/TMessagesProj/src/main/java/org/telegram/ui/Components/ChatAttachAlert.java)、[相册顺序](https://github.com/DrKLO/Telegram/blob/4a0740dc2a41e53bbb563eee9dafdcf3999bb8d7/TMessagesProj/src/main/java/org/telegram/ui/Components/ChatAttachAlertPhotoLayout.java)、[文档入口](https://github.com/DrKLO/Telegram/blob/4a0740dc2a41e53bbb563eee9dafdcf3999bb8d7/TMessagesProj/src/main/java/org/telegram/ui/Components/ChatAttachAlertDocumentLayout.java)、[上传回调](https://github.com/DrKLO/Telegram/blob/4a0740dc2a41e53bbb563eee9dafdcf3999bb8d7/TMessagesProj/src/main/java/org/telegram/messenger/FileUploadOperation.java) | 分开媒体和文档选择，显示顺序与实际字节。沿用 WebView 系统选择器。未新增图库扫描权限或外部查看 Activity。 |
| [Signal](https://signal.org/)、[LocalSend](https://github.com/localsend/localsend/blob/6220ad62af652cb72d4cac0b466ef505230877f2/app/lib/pages/progress_page.dart)、[Apple 信息](https://support.apple.com/en-us/104972)、[One UI](https://design.samsung.com/global/contents/one-ui/download/oneui_design_guide_eng.pdf) | 参考附件的发送前确认、进度与操作分离、消息方向区分和小屏触控目标。沿用 Aeris 令牌、焦点、可见视口与浅深主题。 |

Web K 与 A 的 LICENSE 为 GPL v3，Android 仓库包含 GPL v2 文本，所查 Java 源文件注明 v2 或更新版本。直接并入需处理许可兼容、相应源代码提供及相应的分发义务，仓库公开不足以判定符合。Solid、Teact、原生 Telegram UI 还依赖各自的状态管理和消息模型。本次按交互独立实现，未复制代码、图标、样式或动画资源，未引入 MTProto、Telegram 服务或新密码库。原有 [OpenPGP 分发说明](../../vendor/openpgp-NOTICE.txt)保留。

## 业务与安全证据

- 本机运行 `node qa/task38/file-crypto.mjs`，验证双设备解密、错签名、错密钥、篡改、截断、替换、不同消息 ID 与成员版本。再次加密同一原件产生不同密文。另跑原 Task38 文字及房间测试，分别登记。
- `node qa/task38/files.mjs` 经真实路由访问独立 Miniflare D1/R2。访客发送 9 MiB 以上的合成二进制，错误摘要遭拒，缺片无法完成，查询返回已确认的第一片。完成和发布重试均幂等。检查存储字节等于原密文，D1 没有文件名和说明。核查非成员、伪造令牌、新成员和撤销成员的拒绝。测试取消、未发布、容量淘汰、清空、过期、R2 删除故障和成功重试，另一前缀的对照对象保留。
- [首轮完整隔离 Preview 回执](attachments/preview-350dd857.json)来自 [530aa81b](https://530aa81b.thewyj-task38-rooms.pages.dev)。R2 对象 9,440,189 字节经下载接口回读，SHA-256 和原始密文一致，再由另一设备解密并比对原件。早期 822b3cdb 在两个分片均成功后遇到 503，核查 R2 实际已有正确大小和标识，改为读取持久化 head 后再确认。未放松原有所有权和大小检查。
- [第二轮隔离 Preview 到期前记录](attachments/preview-e3477662-pre-expiry.json)来自 [b0acdbf1](https://b0acdbf1.thewyj-task38-rooms.pages.dev)。前两片耗时 2668 与 2707 ms，9,440,189 字节回读 83,473 ms，受本机当时网络影响。OpenGraph 未见本次名称或密文，未入房、晚加入、撤销、关房和自然到期后分别拒绝下载。最后的到期请求于香港时间 15:14:07 后返回 403。测试账号清理期间管理 API 返回 7403，按合成 ID、创建时间及测试会员来源核对后单独清理，账户、会话、会员及两类使用计数合计 0。15:15 计划任务后复查 6 个独立测试房间，R2 前缀均为空，仍有两条去重标记等待原房间期限。包含未发布对象及较早的失败样本。
- 0056 与并行任务会使 Task30 表目录超过 D1 单语句绑定参数限制，故用单个 JSON 数组查询已存在的表。旧版升级测试仍先覆盖迁移前的房间行为，再顺序执行 0055 起的迁移。

## 四项 UI 专项

[操作录屏（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)来自本机 Chrome 390 × 844 触控模拟，47.68 秒，VP9。测试数据为两张合成路线图、FFmpeg 测试视频、音频、合成 PDF 与 ZIP 等。录屏未包含主人登录和邀请凭据。以下为工程验收，个人使用验收延后。

| 维度 | 证据与结论 |
| --- | --- |
| 业务正确性 | [旧输入区（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)与[新菜单（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)取自同一轮。旧版实际解出[升级提示（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)。选择原图、添加和移除、说明、发送方离线后下载原图、访客回传文档与视频、GIF 和 WAV、拖放、剪贴板、SVG 仅保存、离线恢复均由 `qa/task38/file-ui.mjs` 操作。128 MiB 的第二片模拟断网，刷新后经用户确认继续，17 个不同分片共 18 次请求，最后保存原件逐字节一致。期间单独发送文字。 |
| 布局、滚动与触控 | 实测[窄屏（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)、[横屏（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)和 390 宽，附件按钮宽 44 CSS px，消息区域无横向溢出，与编辑框间隔 9 px。740 × 320 时列表仍高约 177 px。真实触屏与厂商输入法另计。 |
| 产品视觉 | [桌面菜单（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)、[多图确认（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)、[文件确认（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)、[原图消息（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)、[文件与视频（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)、[全屏图（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)、[视频播放（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)。首轮视频缩略图为黑帧，改为读取解码后的前段帧，复测出现合成视频画面。浅深模式下时间、文件名和发送结果分开排列。 |
| 动效与性能 | [上传进度（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)、[断网反馈（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)、[采样记录](attachments/results.json)。菜单点击到 DOM 变化 6.6 ms，到下一次帧回调 7 ms。128 MiB 确认到加密提示 12.7 ms，加密、摘要及本机持久化合计约 2292 ms。续传到发布约 17.21 秒。请求下载至解密阶段约 3.97 秒，摘要、解密、验签与类型检查约 2.49 秒。CDP 每 120 ms 采样 JS 已用堆峰值约 18.0 MiB，外部 backing storage 约 138.1 MiB，两者不等同进程或系统峰值。未以 JS 堆证明手机内存上限。 |

测量基于本机 Chrome 和本机隔离服务的一次运行。下一帧回调不代表物理显示，真实网络及用户设备的时延需独立测量。

## 联合发布复核

Web 候选 v2026.12.12.7，叠加 #221 的 f4cfa2c8 与 #219 的 c349134f。104 项安装资源、95 项文本指纹，保留 TASK41_SHELL、TASK42_SHELL、Task42 定时任务开关和 Task30 查询失败时中止清理的保护。三项生产发布分开执行。

- [e8efc2b1 绑定与 API 回执](attachments/preview-e8efc2b1.json)。[独立 Preview](https://7f330f72.thewyj-task38-rooms.pages.dev) 34 次调用，密文 8,391,839 B。两次 Node 上传的第一个 8 MiB 请求超时，改用独立 HTTP 客户端传同规格密文，分片分别 31.565 和 2.545 秒，下载 40.174 秒。上传合并、服务器确认、重复发布、解密、权限及自然过期均实测。15:45 [定时任务后复查](attachments/preview-retention.json)，10 个合成房间含失败用例的 D1 记录与对应 R2 前缀都已清空。
- 独立关停与账号清理在 Miniflare 实测。关停后下载与确认接口返回 503，同时原文字可收发。开启后原附件仍可下载。账号注销后，既有 Task12 合同使已删除账号返回 403 `account_deleted`。首次测试错误预期 401，复核 Task12 代码后改为断言该状态和错误码。完整对象与未完成分片均进入待删，留存后无对象。另跑 DS 账号注销回调与恢复测试，仅使用隔离接收端。
- 预集成保留 #219、#221 的 PK、事件工作流、专用定时任务、迁移与 PWA 模块。正式顺序由各自合并提交和部署回执确认。0056 只依赖已上线的 0055 与更早的基础表，可在独立的 0057、0058 后应用。I08 非 CI 单测仍在旧侧栏图标数量上提前失败，基线和当前都是 16，旧断言要求 10。没有改这个与附件无关的断言。

## Android 专项

[本地候选元数据](attachments/candidate-60.json)。开工 Stable 1.3.45 / 58。并行线程合入 #216 后从正式 HTTPS 下载回读 48,505,564 字节，SHA-256 为 `5d2ce2cba7c09735bb0508fd8ff6591b65adea0922900575e8cf10a10b2caa5d`，与 1.3.46 / 59 一致。使用现有 Gradle 候选构建参数生成 1.3.47 / 60，原证书一致。检查 DEX 同时存在房间保护及保存通道。专用模拟器从正式 59 原地升级到 60，冷启动、UID 及首次安装时间均核对。没有将 60 上传或发布。

文件收发使用回环 HTTPS 调试包、WebView 133、API 36 专用模拟器与 Chrome。与签名覆盖升级分开记录。[原生窗口与存储测试](attachments/android-instrumentation.txt)通过。Web → Android 的 800,000 B 文件经系统保存，逐字节比对一致。[系统双选（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)后在预览中移除一项并发送，Android → Web 下载字节一致。受保护的[查看器截图（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)与[录屏（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)采样全黑。此前有系统弹窗阻塞、冷启动超时、点击系统预览进入打开方式和 Web 管理对话框未关闭的失败，重跑保留全部内容及截图断言。未在实体设备或 Samsung One UI 实测。

[API 36 合并验收数据](attachments/android36.json)记录了原地升级、双向收发、受保护查看器、横屏和重新进入的结果。第一次[系统相册（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)打开时未找到可选择的合成图片，该步骤只证明能打开系统相册。普通文件多选和图片查看另有成功记录。

在 e8efc2b1 上 [Core CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/48947016146) 8 个适用作业通过。后续集成以实际候选为准。15:45 的[留存复查](attachments/preview-retention.json)核对十个合成房间前缀、D1 房间、成员、消息与文件，全部为零。

## 组合候选与相册复测

- [c622c2ae 的隔离 Pages](https://d1e316a6.thewyj-task38-rooms.pages.dev)使用本任务单独的 D1 与 R2，迁移覆盖 0056、0057、0058。保留原定时任务，留存 Worker 版本 `46b30a1f-8286-42e8-8e3e-bc3052c4830e`。第一次 Pages 上传在提交 Functions 后超时，核查没有新部署，按相同候选重新提交并核对实际资源。[34 次 API 与密文回读](attachments/combined-preview.json)和[真实 Chrome 访客双向收发](attachments/combined-browser.json)均已通过。Chrome 发送 PNG，房主使用自己的密钥读取并逐字节比对，房主回传合成二进制后也经浏览器保存并比对。两轮合成账户清理余量均为 0。
- [组合版浏览器采样](attachments/combined-local.json)再次以 128 MiB 合成文件中断刷新，实际 18 次分片请求，去掉失败请求后 17 片。菜单到下一帧 7 ms，提交到加密提示 16.1 ms，加密、摘要及本机保存约 3.94 秒，恢复到消息可见约 23.28 秒，下载开始至解密提示约 7.29 秒，解密验证阶段约 3.80 秒。采样的 JS 已用堆峰值 18,818,080 B，外部 backing storage 峰值 99,271,324 B。两次测量环境负载有差异，不能外推为外网或真机性能。
- [真实 Service Worker 和独立账户检查](attachments/office-and-cache.json)。从访客端上传新生成的 DOCX、XLSX、PDF、ZIP 及 [23,909,435 B H.264 视频（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)。打开前下载请求为零，五个原件下载逐字节相同。取消下载后实际退出再换账户，两个缓存没有 API 条目，房间本机库无上一个账户的记录。PWA 安装与回滚 26 项通过。Task30 标签目录在合入另外两个任务后仍能执行附件注销与 DS 注销回调测试。
- Android 复验首次从相机目录选中 11,401 字节的 PNG 后，WebView 133 [将文件视为空（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)。相同版本下系统普通文档可用。仅对房间内多选图片和视频改用 ACTION_OPEN_DOCUMENT，并把初始位置设为[系统图片目录（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)，无需读取整库。未调整空文件限制。使用同一测试 PNG 从[相机相册（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)选择，成功[预览（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)并发送，Web 回读和原图一致。另验证 [Android WebView 本地 MP4 播放（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)和[房间关闭及退出](attachments/media36-checks.json)。图片选择修复后重新生成本地原签名候选。

- 16:15 [合并版本留存回执](attachments/combined-retention.json)确认三个隔离测试房间在定时任务之后的 D1 房间、成员、消息、附件、待清理数和 R2 对象全部归零。测试包括已关闭、自然到期及已存储但未发布的密文。上述 Web、API、SQL 及留存代码与后续 Android 图片选择修正独立。修正后的最终 60 候选 [再次从 59 原地升级](attachments/upgrade-r2.json)，原证书、应用 ID、UID 及首次安装时间一致。仅使用仓库外原有签名材料，APK 未上传。

> 历史录屏及图片已移入[私有归档索引](../audit/task51/phase2/ARCHIVE_INDEX.md)，原始路径和哈希可用于恢复。
