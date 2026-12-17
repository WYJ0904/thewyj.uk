# Task38 Android 核查

## Phase 0 · 2026-12-12

检查基线为 `0e6ad204`。本轮未连接实体手机，实体设备和 Samsung One UI 机型验证均为 `NOT_TESTED`。

| 对象 | 核查结果 |
| --- | --- |
| 房间入口 | `tools.js` 的 `renderTemporaryRoom` 和 `showShareViewer` 在 WebView 中运行，路由为 `/tools/temporary-room`、`/share/room/:id`。Android 的 `TransferScreen` 单独负责文件传输。未登录原生壳只允许既有公开传输入口，外部 HTTPS 房间邀请默认仍由浏览器处理。 |
| Web 容器 | `ThewyjWebView.kt` 复用原生会话 Cookie，启用 JS、DOM Storage 与 Safe Browsing，禁止混合内容、第三方 Cookie、文件及内容 URI 访问，发布版禁用调试。现有 `WebRoutePolicy` 按协议、主机和有效端口判断 HTTPS 同源，SPA 允许工具及房间页。基线没有聊天专用桥及安全窗口开关。 |
| 本地身份切换 | `SessionRepository` 的退出、设备失效及跨账户切换调用 `WebSessionBridge.clearAccountData` 清除 Cookie、WebStorage 和 HTTP Auth 缓存。现有 `WebStorage.deleteAllData()` 没有完成回调，不能仅凭该调用宣称所有队列或私钥已即时清除。新的聊天存储也需自行检查账户及有效期。 |
| 加密运行环境 | WebView 使用与浏览器同一份 Web 代码，Web Crypto 依赖安全上下文。API 级别不能代表内置 WebView 的算法支持，需在实际引擎验证加密、解密、持久化和重载。不能把会话 Cookie 或设备 ID 作为解密材料。 |
| 构建与签名 | 本地存在 Android Studio JBR、SDK 36、build-tools 36.0.0、模拟器、adb、sdkmanager、avdmanager，已有 AndroidX WebKit 1.15.0 缓存。签名脚本和指定的两个仓库外签名文件均存在，预检未读取凭据或使用私钥。源码 `uk.thewyj.app` 为 1.3.45 / 58，minSdk 30，targetSdk 36。正式候选编号待 Task37 发布后复核。 |
| 模拟器 | 默认 AVD 目录为空。Task36 的专用 API 36 AVD 位于其原有临时目录，保留不动。SDK 仅安装 Google APIs x86_64 API 36 r7。Task36 的 API 30 记录来自 GitHub，当前 CI 仅指定 FeatureContract 和 CloudClipboard 两类。Google 官方镜像清单显示 API 30 x86_64 r16 为 1,438,186,618 字节，下载地址 HEAD 返回 HTTP 200。本轮须使用隔离 AVD，未将旧结果计为本轮通过。 |
| 资源 | [Task36 原有调度方式](../TASK36_CLOUD_CLIPBOARD_REPORT.md)要求本机重型 Chromium、workerd/Miniflare、Gradle 与模拟器按组串行。预检见其他 workerd 进程，未终止。只按本轮句柄及明确的模拟器序列号清理。 |

### 官方文档与界面参考

- [Android 敏感 Activity 保护](https://developer.android.com/security/fraud-prevention/activities)说明 `FLAG_SECURE` 限制系统截图及非安全显示。旧版 Android 和不同设备的键盘、投屏实现有差异，不能承诺防住外部拍摄、输入法或受损系统。[最近任务开关](https://developer.android.com/reference/android/app/Activity#setRecentsScreenshotEnabled(boolean))只涉及任务缩略图。应分别验证截图、录屏、后台预览及离开房间后恢复。
- [WebViewCompat](https://developer.android.com/reference/androidx/webkit/WebViewCompat) 的消息监听器会注入所有匹配来源的 frame。[WebMessageListener](https://developer.android.com/reference/androidx/webkit/WebViewCompat.WebMessageListener) 另提供主帧标志。桥接需检查支持能力、精确来源、主帧及当前房间路由，且只需处理保护状态。原生无须知道聊天正文或密钥。[WebStorage](https://developer.android.com/reference/android/webkit/WebStorage#deleteAllData()) 与 [SubtleCrypto](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto) 分别用于核对清理接口和安全上下文约束。
- [Samsung One UI 指南第 52–53 页图示](https://design.samsung.com/global/contents/one-ui/download/oneui_design_guide_eng.pdf#page=52)展示横竖屏有键盘时的确认操作和宽屏弹窗。[Samsung 键盘模式截图](https://www.samsung.com/us/support/answer/ANS10001592/)展示标准、单手、浮动及分屏模式。结合 [Compose 键盘动画示例](https://developer.android.com/develop/ui/compose/system/keyboard-animations)，复用现有 `Scaffold.imePadding()`，避免 Web 端重复推算固定键盘高度。在短屏和横屏中单独检查发送按钮是否可见、消息区是否仍可滚动、关闭弹窗是否保持输入焦点。以上为公开参考图，未冒充本机截图。
## 可复现的 Android 验收

- 仅依赖 AndroidX WebKit 现有版本。消息监听器只接受受信 HTTPS 来源、主帧、当前聊天路由上的两个字符串命令。启用时加入 `FLAG_SECURE`，API 33 及以上同时关闭最近任务截图。仅当窗口标志实际生效才回复 `protected`。退出先等待 WebView 更新画面，并使前一房间的延迟回调失效。原生页面和剪贴板覆盖层隐藏 WebView 时恢复普通窗口，Activity 转入后台保留保护。
- [Chromium 实现](https://github.com/chromium/chromium/blob/main/android_webview/java/src/org/chromium/android_webview/AwQuotaManagerBridge.java)列明框架 WebStorage 清理覆盖 IndexedDB。对应实测先写入 `aeris-room-v1` 的合成标记，再通过真实 `WebSessionBridge.clearAccountData()` 核查数据库消失。
- 初次本地单测以 `--offline --no-daemon --no-parallel --max-workers=2` 运行，core.web、WebRoutePolicyClipboardTest、AppNavigationTest 共 13 套、40 项全部通过。普通 Debug 及 AndroidTest APK 构建成功，未签正式版。启动前无其他重任务，启动 13 秒后 Task37 启动了独立 workerd，存在时间交叠，未干预该进程。
- Windows 自动审批以 `blocked by policy` 拒绝 `Remove-Item` 删除本轮临时缓存。保留在忽略目录 `android/build/task38/` 的 `first.bin`（2,048 字节）、`classes.jar`（276,828 字节）和中断的直接下载 `x86_64-30_r16.zip`（128,585,728 字节）。均为公开 Android 组件的缓存或片段，未作部署输入。

运行 [专用验收脚本](../../qa/task38/android.mjs) 前须协调独占本地重任务时段。Windows 需 PowerShell 7、JBR、Android SDK、Chrome 和 FFmpeg。将 `ANDROID_HOME` 指向含平台工具和模拟器的 SDK，`ANDROID_AVD_HOME` 设为本工作树的 `android/build/task38/avd`，用 avdmanager 生成独立的 `aeris-task38-api30` 与 `aeris-task38-api36`（Google APIs x86_64，Pixel 4）。可将 API 30 镜像独立安装到 `android/build/task38/sdk30`。在仓库根目录运行 `node qa/task38/android.mjs 36 30`。

脚本生成仅本次测试进程持有私钥的回环 HTTPS 证书，用 Gradle 临时配置将公开证书限定到调试包的 127.0.0.1。应用 ID 为 `uk.thewyj.app.qa.task38.debug`，不改正式网络策略。每次测试仅操作专用模拟器，串行运行两个系统版本，连接本地合成账号、Miniflare、WebView 与 Chrome。该集成测试必须同时运行客户端与服务端。报告、系统截图和实录写入本工作树忽略目录 `android/build/task38/run-*/api*/`。测试结束关闭浏览器、服务端与专属模拟器。仅在本轮新建的模拟器中清除专用调试包数据。

### API 36 本地模拟器

2026-12-12。Google APIs x86_64 r7，Android WebView 133.0.6943.137。Task37 合入后的本地 HTTPS 集成，运行时使用 Task38 预发布资源。版本 1.3.45-debug / 58，仅为专用调试包。APK SHA-256 为 `efedf88ec4e8a7f678dfecf93f73ff6b19759c59f962c7d1d859dee85dba56ca`。随后房间信息中新增许可链接，未在这次录屏中覆盖。

- [原生仪器测试 2/2](evidence/android-36/instrumentation.txt) 与 [集成检查 15/15](evidence/android-36/checks.json) 均通过。原生仪器检查包含非主帧拒绝、切换普通页面与原生覆盖层、保护状态恢复、系统截图、Activity 重建和 IndexedDB 清理。切换至原生页面的立即截图没有出现旧的颜色标记。该观测无法证明所有合成帧在任一 OEM 系统上都无残留。
- [Web 与 Android 错时收发（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)使用本轮新建的两个本地合成用户。原生登录 HTTP 200，Android 通过邀请加入。通过开发者协议模拟 WebView 离线，Web 发送并收到持久化回执后离线。Android 恢复连接并解密，再次离线输入并点击发送，队列状态可见。恢复连接后，Web 端解密回复。隔离 D1 仅两条消息且均未包含合成正文。未模拟蜂窝基站切换。
- [真实系统键盘（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)弹出时 WebView 高度从 683.2 降至 408 CSS px，输入框和发送按钮仍可见，收起后恢复原高度。记录的 5162 ms 为主机侧从开始真实点击到 ADB 与 WebView 联合观测成立的时间，含 ADB、轮询、模拟器调度和布局变化，不能作为单一界面响应时间。
- 系统截图及录屏使用同一 AVD 的 `screencap`、`screenrecord`。以中央 80% 宽、60% 高区域缩放为 8×8 后核对每帧灰度峰值。下表帧数是静态场景模拟器生成的编码帧数。保护开启期间原生窗口已设置 `FLAG_SECURE`，房间信息仍能从 WebView 正常开关。[最近任务缩略图（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)中卡片为黑色。横竖屏切换后通过最近房间重新进入，确认保护及解密仍然有效。Web 房主关闭房间后 Android 自动离开。

| 情形 | 系统截图 | 系统录屏 | 录屏帧数 | 截图与录屏峰值 |
| --- | --- | --- | ---: | ---: |
| 保护前 | [PNG（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) | [MP4（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) | 3 | 255 |
| 开启保护 | [PNG（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) | [MP4（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) | 3 | 0 |
| 关闭保护 | [PNG（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) | [MP4（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) | 4 | 255 |
| 离开房间 | [PNG（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) | [单帧文件（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) | 1 | 255 |
| 横屏重新进入受保护房间 | [PNG（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) | [MP4（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) | 4 | 0 |

首次模拟器启动在 Vulkan 建立设备时失败。仅调整本轮子进程的渲染器配置。初次仪器页用 `loadDataWithBaseURL` 时没有收到保护回执，改用 WebView 拦截合成 HTTPS 请求并核对实际当前 URL。原生登录后曾因等待可访问性树超时，改为检查真实登录应答与 WebView 页面。初次软键盘检查发现两个 IME 标志互相矛盾，截图上未见键盘，输入失败。后续限定已确认身份的模拟器显示软键盘，使用实际元素坐标、系统输入、视口高度及输入结果联合断言。退出房间时页面静止，首次录屏只有单帧，保留原始结果，后续脚本在该阶段加一次滑动。

### API 30 引擎与切换回归

Google APIs x86_64 r16 出厂内核为 83.0.4103.106。[同机对照](evidence/android-30-stock/startup.json)在相同本地 HTTPS 服务、同一登录会话中依次重新载入当前 Task38、Task37 的 `dd8f352` 和 Task36 的 `0e6ad204` 公开 HTML/JS。三个版本均在 `app.js` 的逻辑或赋值语法处发生 `SyntaxError`，对应 9636、9459、9428 行，页面未进入 SPA。此项为旧引擎实际不兼容，不能按 Android 版本自动判断 WebView 能力。[首次短暂提示截图（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)未见可读提示。该图仅还原了 Windows ADB shell 传输引入的 CRLF 字节，10 个 PNG 区块的 CRC 均正确。

**仅模拟器系统组件更新**。先通过专用 API 36 的 `dumpsys package libraries` 确认版本，再定位对应的实际安装目录。用 Android build-tools 36.0.0 的 aapt2 确认两包版本 133.0.6943.137 / 694313738、minSdk 29、目标 34、x86_64。apksigner 核验 v3 签名和 SourceStamp 均成功。WebView 证书与出厂 83 一致，静态库证书与 WebView 清单内指定的摘要一致。静态库的已安装包与同镜像 `/product/app` 压缩原件解压后完全相同。只在专用 API 30 AVD 更新，APK 位于忽略目录 `android/build/task38/official-webview`，不进入源代码、Aeris 安装包或 Pages。

| 来源包 | APK SHA-256 | 签名证书 SHA-256 |
| --- | --- | --- |
| WebViewGoogle | `f369ca9e7dabe828e2c3a1419d4e1bc165bf75ea98093f8e790e1949818409ce` | `6faf3c4140407473400934d117815a21af1cfefc5c0bee61c858bc3d72ba6fe5` |
| TrichromeLibrary | `2a58eda6dd7239f1fcff7efeb8835f973d52539c237fc5c65aacfa833259069d` | `b6198a8d5689b62b96a0aa3829ce2cc67d59497f78c469f8792b2cd9255490a1` |

首次更新后曾出现系统在下一次开机解析更新包失败而回退到出厂 83。重新用相同已验签包安装，执行 `sync` 后下一次开机实读为 133。验收依据每次系统实际提供方，不按安装命令推断。此测试不更新用户的手机，不分发 Google 组件。

- Android 11 的安全窗口会令 [UiAutomation 无图](evidence/android-30-stock/initial-instrumentation.txt)，[系统截图指令也被拒绝](evidence/android-30-stock/capture-denied.txt)。[Android 11 截图实现](https://github.com/aosp-mirror/platform_frameworks_base/blob/android-11.0.0_r1/cmds/screencap/screencap.cpp#L192-L196)会在截图服务失败时关闭输出并以 1 退出。实际还需同时确认保护开启、系统合成器明确拒绝、录屏遮挡和前后普通截图有效。
- 切换到原生页面时曾发现旧窗口标志清除后，[第一帧仍被拒绝](evidence/android-30-stock/first-frame-denied.txt)，[下一帧却出现已隐藏房间的颜色标记](evidence/android-30-stock/surface-regression-133.txt)。在 API 30 + WebView 133 上复现。修复为等待宿主窗口提交隐藏帧及下一次 vsync，校验同一窗口的当前持有者与请求版本，再清除标志。保留立即取样检查，另要求普通页面最终可截图，增加快速切出再回与重建检查。[该场景修复复验](evidence/android-30-stock/surface-fixed-133.txt)通过。
- Task40 集成的首轮 [键盘截图（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)暴露了普通动效下缺少聊天样式、发送键不可见的问题。原因是学习样式的 reduced-motion 媒体查询少了闭括号，整个房间布局被意外限制。最初两次失败清理曾出现 adb 超时，专属 AVD 已关机，后续重新安装后、测试开始前和结束时均核对调试包数据清理结果。

## 最终本地 WebView 验收

两台模拟器运行同一份包含切页修复的调试 APK，配合 `38e2ef62` 的 `20261212-aeris-temporary-chat38-r2` 资源。测试通过固定 HTTPS 回环站点访问隔离的 D1 和真实房间逻辑，未访问正式用户数据。应用包 SHA-256 为 `ad4294891cee3030919a55bc4547cffd3b3142866964ea6422ae63bfb420fa01`，仪器包为 `75ac25ed5ef6e5c5a4e286d1ec17a7ed130de4f9daecad3068c0bc0e4d5863fa`。增补 WebView 兼容策略后，13 套定向单测共 41 项通过，无失败和跳过。

| 检查 | API 30 / WebView 133 | API 36 / WebView 133 |
| --- | --- | --- |
| 权限、系统窗口、重建、切换、IndexedDB 清理 | [2/2](evidence/android-30/instrumentation.txt) | [2/2](evidence/android-36-r2/instrumentation.txt) |
| 登录、加入、错时收发、断网待发、持久化、关闭及窗口检查 | [15/15](evidence/android-30/checks.json) | [15/15](evidence/android-36-r2/checks.json) |
| 系统键盘弹出及录入、发送可达 | [653.3 → 404.3 CSS px（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) | [683.2 → 408 CSS px（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) |
| 点击至主机侧观察到 IME 且视口缩短 | 1131 ms | 1791 ms |
| 普通房间 | [截图（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) · [5 帧（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) | [截图（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) · [5 帧（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) |
| 保护开启 | [系统拒绝截图](evidence/android-30/checks.json) · [3 帧全黑（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) | [黑屏（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) · [3 帧全黑（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) |
| 最近任务预览 | [空白预览（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) | [黑色预览（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) |
| 房主关闭保护 | [恢复截图（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) · [3 帧（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) | [恢复截图（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) · [3 帧（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) |
| 重新开启、返回工具页并滑动 | [恢复截图（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) · [40 帧（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) | [恢复截图（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) · [61 帧（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) |
| 横屏重新进入保护房间 | [系统拒绝截图](evidence/android-30/checks.json) · [3 帧全黑（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) | [黑屏（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) · [3 帧全黑（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) |

API 30 的受保护横屏和竖屏中，系统截屏命令均以 1 退出，输出 0 字节，SurfaceFlinger 新增 `FB is protected: PERMISSION_DENIED`。系统没有生成 PNG，保留拒绝回执。普通、解除保护和退出房间均采集到实际画面。首次旋转脚本沿用了新版命令，Android 11 不接受。根据 [Android 11 窗口命令源码](https://github.com/aosp-mirror/platform_frameworks_base/blob/android-11.0.0_r1/services/core/java/com/android/server/wm/WindowManagerShellCommand.java#L386)与该 AVD 的 `wm help` 使用 `set-user-rotation` 后完整重跑，保留了原来的横竖屏断言。重新进入通过最近房间入口，未声称旋转时可保留未发送输入。

录屏的帧数仅指输出文件实际包含的帧数。所有录制帧都参与了与前述一致的中心区域检测。两次键盘观测均包含主机 ADB、系统输入法状态读取和 WebView 布局等待，没有把时长归因于某一段动画。断网测试经浏览器调试协议控制网络状态，没有移动运营商切换证据。两台已完成通过测试的模拟器均已清除本轮专用包数据并退出。此处的结果只覆盖本地模拟器，正式签名升级、Hosted 和 Production 回执须独立记录。

### API 30 出厂内核的最终兼容提示

保留独立的 `aeris-task38-api30-stock`，未给它安装 WebView 更新。用 `node qa/task38/android.mjs --stock 30` 单独启动。该命令只检查旧内核的兼容提示和独立的原生仪器用例。Android 11 + 出厂 WebView 83 的 [原生登录 HTTP 200、持续提示与清理记录](evidence/android-30-stock/final-checks.json) 和 [仪器 2/2](evidence/android-30-stock/final-instrumentation.txt) 均通过。两次 UI 树检查之间等待了 4500 ms，[真实截图（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)可见更新 Android System WebView 的提示和底部原生导航。**WebView 83 不支持当前网站，未计为聊天通过。** 本次主流程通过的提供方版本为 133，不能由此推断所有其他版本均兼容。

复现更新后 API 30 时，隔离 SDK 下还需同版本的 platform-tools 和模拟器程序。脚本在本机存在 `official-webview/` 且该专用 AVD 仍使用 83 时，会核对上述两个本地 APK 的 SHA-256，并只在被测试的 AVD 上使用已验证的更新。专用出厂机运行时始终跳过该步骤。两台 API 30 设备按顺序运行，互不复用用户数据。受保护页面拒绝截图时，工具要求独立命令返回 1、没有图像数据，且系统报告新的受保护帧拒绝事件。未将任意失败当作保护生效。

> 历史录屏及图片已移入[私有归档索引](../audit/task51/phase2/ARCHIVE_INDEX.md)，原始路径和哈希可用于恢复。
