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
- [Web 与 Android 错时收发](evidence/android-36/before.png)使用本轮新建的两个本地合成用户。原生登录 HTTP 200，Android 通过邀请加入。通过开发者协议模拟 WebView 离线，Web 发送并收到持久化回执后离线。Android 恢复连接并解密，再次离线输入并点击发送，队列状态可见。恢复连接后，Web 端解密回复。隔离 D1 仅两条消息且均未包含合成正文。未模拟蜂窝基站切换。
- [真实系统键盘](evidence/android-36/keyboard.png)弹出时 WebView 高度从 683.2 降至 408 CSS px，输入框和发送按钮仍可见，收起后恢复原高度。记录的 5162 ms 为主机侧从开始真实点击到 ADB 与 WebView 联合观测成立的时间，含 ADB、轮询、模拟器调度和布局变化，不能作为单一界面响应时间。
- 系统截图及录屏使用同一 AVD 的 `screencap`、`screenrecord`。以中央 80% 宽、60% 高区域缩放为 8×8 后核对每帧灰度峰值。下表帧数是静态场景模拟器生成的编码帧数。保护开启期间原生窗口已设置 `FLAG_SECURE`，房间信息仍能从 WebView 正常开关。[最近任务缩略图](evidence/android-36/overview.png)中卡片为黑色。横竖屏切换后通过最近房间重新进入，确认保护及解密仍然有效。Web 房主关闭房间后 Android 自动离开。

| 情形 | 系统截图 | 系统录屏 | 录屏帧数 | 截图与录屏峰值 |
| --- | --- | --- | ---: | ---: |
| 保护前 | [PNG](evidence/android-36/before.png) | [MP4](evidence/android-36/before.mp4) | 3 | 255 |
| 开启保护 | [PNG](evidence/android-36/secure.png) | [MP4](evidence/android-36/secure.mp4) | 3 | 0 |
| 关闭保护 | [PNG](evidence/android-36/unprotected.png) | [MP4](evidence/android-36/unprotected.mp4) | 4 | 255 |
| 离开房间 | [PNG](evidence/android-36/left.png) | [单帧文件](evidence/android-36/left.mp4) | 1 | 255 |
| 横屏重新进入受保护房间 | [PNG](evidence/android-36/landscape.png) | [MP4](evidence/android-36/landscape.mp4) | 4 | 0 |

首次模拟器启动在 Vulkan 建立设备时失败。仅调整本轮子进程的渲染器配置。初次仪器页用 `loadDataWithBaseURL` 时没有收到保护回执，改用 WebView 拦截合成 HTTPS 请求并核对实际当前 URL。原生登录后曾因等待可访问性树超时，改为检查真实登录应答与 WebView 页面。初次软键盘检查发现两个 IME 标志互相矛盾，截图上未见键盘，输入失败。后续限定已确认身份的模拟器显示软键盘，使用实际元素坐标、系统输入、视口高度及输入结果联合断言。退出房间时页面静止，首次录屏只有单帧，保留原始结果，后续脚本在该阶段加一次滑动。
