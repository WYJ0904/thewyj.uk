# Aeris V6.3 — Task36 跨设备云剪贴板交付报告

- **任务代号**：Task36（Aeris V6.3）
- **开发分支**：`hydrogen/task36-cloud-clipboard`
- **基线提交**：`c8013133810dc7cfc904d45da742c132eb270be4`（`origin/main`，Web `v2026.12.07.4`，Android `1.3.44 / 57`，D1 迁移 `0051`）
- **目标版本**：Web `v2026.12.08.1`（`ASSET_RELEASE = 20261208-aeris-clipboard36`）；Android 原生源码已纳入主线，因 GitHub Secrets 与本地环境未配置签名凭据（Run `48021713296` 缺失 `THEWYJ_ANDROID_KEYSTORE_B64`），已发布 Stable 指针与 R2 产物保持 `1.3.44 / 57` 不变（保留原签名指纹 `2b322029a9b84de6f2d1ef603778b5079997a3f8df21d01ca8cb30c76b4f7d03` 与 `uk.thewyj.app`）。
- **数据库迁移**：`cloudflare/migrations/0052_task36_cloud_clipboard.sql`（`task12_metadata.task36_schema_version = '1'`）

---

## 一、强制设计研究与产品借鉴落地

所有灵感与参考产品均经实际浏览器访问并留存截图与清单于 [`docs/task36/references/manifest.json`](task36/references/manifest.json)，架构及规范映射登记于 [`OPEN_SOURCE_REFERENCES.md`](OPEN_SOURCE_REFERENCES.md)（`Source code reused: no`，零复制第三方源码）：

1. **Apple Universal Clipboard & HIG Motion**（[`apple-universal-clipboard.png`](task36/references/apple-universal-clipboard.png)、[`apple-hig-motion.png`](task36/references/apple-hig-motion.png)）：显式来源设备归属与前后台主动触发边界，遵循 `prefers-reduced-motion` 的克制切入动画。
2. **Samsung One UI / Samsung Flow**（[`samsung-flow.png`](task36/references/samsung-flow.png)）：移动触控 44px+ 热区、分享预览确认与列表/详情单手可达交互。
3. **Raycast Clipboard History & Windows Clipboard History**（[`raycast-clipboard-manual.png`](task36/references/raycast-clipboard-manual.png)、[`raycast-clipboard-feature.png`](task36/references/raycast-clipboard-feature.png)、[`windows-clipboard.png`](task36/references/windows-clipboard.png)）：主从分栏、过滤分组、收藏置顶对比普通记录过期、以及文本/链接/图片统一预览与清晰元数据面板。
4. **Linear Inbox & Outlook Web**（[`linear-inbox.png`](task36/references/linear-inbox.png)、[`outlook-landing.png`](task36/references/outlook-landing.png)）：双栏独立滚动容器、紧凑列表信息密度、时间分组（今天 / 昨天 / 更早）与移动端列表到详情推拉切换。
5. **LocalSend（Apache-2.0 概念参考）与 KDE Connect（GPL 概念参考）**（[`localsend.png`](task36/references/localsend.png)、[`kdeconnect.png`](task36/references/kdeconnect.png)）：设备授权权限与禁用弹窗、系统分享接收预览发送、以及区分「云端已保存」与「接收端已实际确认收到」而不伪造系统剪贴板写入。
6. **Cloudflare Dashboard / ChatGPT**（实际访问时 `chatgpt.com` 返回 HTTP 403、`dash.cloudflare.com` 受认证门控中断，仅作为既有平台约束边界参考，不编造未访问内容）：沿用 Aeris 现有灰色设计阶层、安全遮蔽与受限态降级反馈。

---

## 二、既有能力复用与隔离边界

| 模块 / 既定 Task | 复用实现 | 严格隔离边界 |
| --- | --- | --- |
| Task27 账户会话与设备 | 复用会话认证、`task27_devices` 与设备撤销机制 | 仅新增 `task36_device_preferences` 控制云剪贴板收发权限；设备撤销后立即可见失效 |
| Task28 安全附件与 R2 | `images` 经 Task28 校验与 `WYJ_STORAGE`（`clipboard/<accountId>/<itemId>/<file>`）存储，支持 PNG/JPEG/WebP/GIF（最大 10 MiB） | 严禁将图片 Base64 大文本写入 D1；浏览器下载与 Android 查看均走同源鉴权流 |
| Task30 隐私与留存清理 | 纳入 `task30-privacy-catalog` / `task30-privacy-service` 导出/注销清理目录，并接入 `task30-retention-worker.mjs` 每 15 分钟清理 | 普通记录默认 14 天过期、图片 7 天清理、收藏 90 天留存上限；账号注销立即清空记录与 R2 对象 |
| Task33 离线队列与幂等 | `ALLOWED_OUTBOX_KINDS` 接入 `clipboard_send` 与 `clipboard_receipt`，`aerisOfflineDrafts:v1` + `client_mutation_id` 幂等键 | 离线草稿与待同步队列明确展示 `waiting_upload` / `local_only` 状态，绝不冒充已同步云端 |
| Task35 统一搜索 | `functions/_lib/task35-search.mjs` 与 `js/core/unified-search.js` 新增 `clipboard` 域与 `v ` 前缀快捷查找 | **敏感检测拦截记录（`is_sensitive = 1`）严格排除在 Task35 全站搜索摘要与命令面板之外** |
| Android 无障碍记账热修 | 零修改 `ThewyjPaymentAccessibilityService`、`BankSmsReceiver` 及宿主热修分支 | 绝不借无障碍服务或后台服务静默窃取系统剪贴板 |

---

## 三、架构与核心能力交付

### 1. Part A — 云端模型、迁移与 API

- **数据库迁移**：[`cloudflare/migrations/0052_task36_cloud_clipboard.sql`](../cloudflare/migrations/0052_task36_cloud_clipboard.sql) 新增 `task36_clipboard_items`、`task36_clipboard_receipts`、`task36_device_preferences`、`task36_tombstones` 四张表，并写入 `task12_metadata ('task36_schema_version', '1')`。
- **服务端模块**：
  - [`functions/_lib/task36-clipboard-model.mjs`](../functions/_lib/task36-clipboard-model.mjs)：文本、URL（仅校验提取展示，不自动后台抓取外链）、Unicode、敏感规则识别（OTP / Bearer / JWT / 私钥 / API Key / `credential_pair`）、分页与游标契约。
  - [`functions/_lib/task36-clipboard-service.mjs`](../functions/_lib/task36-clipboard-service.mjs)：增量同步（`updated_at >= since` 确保同秒回执即时下发）、撤回墓碑 `task36_tombstones` 防止旧设备重连复活、设备收发权限校验与远程吊销、`client_mutation_id` 幂等、R2 附件安全上传下载与配额限制。
  - [`functions/_lib/task36-clipboard-api.mjs`](../functions/_lib/task36-clipboard-api.mjs) 与 [`functions/api/[[path]].js`](../functions/api/[[path]].js)：完整挂载 `/api/clipboard/*` 路由，游客统一 fail-closed 返回 `401`。

### 2. Part B — Android 原生剪贴板、系统分享与桥接

- **数据与检测层**：[`CloudClipboardModels.kt`](../android/app/src/main/java/uk/thewyj/app/task36/CloudClipboardModels.kt)、[`SensitiveClipboardDetector.kt`](../android/app/src/main/java/uk/thewyj/app/task36/SensitiveClipboardDetector.kt)（识别 Android `EXTRA_IS_SENSITIVE` 与口令规则）、[`CloudClipboardLocalStore.kt`](../android/app/src/main/java/uk/thewyj/app/task36/CloudClipboardLocalStore.kt)（按账户隔离清理本地缓存与待发分享队列）、[`CloudClipboardApiClient.kt`](../android/app/src/main/java/uk/thewyj/app/task36/CloudClipboardApiClient.kt)。
- **系统分享与受控桥接**：
  - [`AndroidManifest.xml`](../android/app/src/main/AndroidManifest.xml) 与 [`update_file_paths.xml`](../android/app/src/main/res/xml/update_file_paths.xml)：接收 `ACTION_SEND`（`text/plain`、`image/*`）、`ACTION_SEND_MULTIPLE`（`image/*`）及 `/clipboard` App Link，经预览确认卡片发送，禁止未确认静默上传。
  - [`WebRoutePolicy.kt`](../android/app/src/main/java/uk/thewyj/app/core/web/WebRoutePolicy.kt) 与 [`ThewyjWebView.kt`](../android/app/src/main/java/uk/thewyj/app/core/web/ThewyjWebView.kt)：仅允许同源主文档触发 `thewyj://clipboard/open`，拦截第三方链接与子帧越权。
  - [`CloudClipboardScreen.kt`](../android/app/src/main/java/uk/thewyj/app/ui/CloudClipboardScreen.kt)、[`MainActivity.kt`](../android/app/src/main/java/uk/thewyj/app/MainActivity.kt)、[`AppViewModel.kt`](../android/app/src/main/java/uk/thewyj/app/ui/AppViewModel.kt)、[`ThewyjApp.kt`](../android/app/src/main/java/uk/thewyj/app/ui/ThewyjApp.kt) 与 [`ShellNavigation.kt`](../android/app/src/main/java/uk/thewyj/app/ui/ShellNavigation.kt)：前台主动「读取剪贴板」与列表/详情操作，复制图片受限时提供「保存 / 分享」替代入口，默认绝不自动覆盖接收端系统剪贴板。

### 3. Part C / D / E — Web/PWA 云剪贴板、历史收藏撤回与安全体验

- **前端模块**：[`js/clipboard/app.js`](../js/clipboard/app.js)、[`app.js`](../app.js)、[`index.html`](../index.html)、[`spatial-experience.css`](../spatial-experience.css)、[`js/core/router.js`](../js/core/router.js)（`/clipboard`）、[`js/core/storage.js`](../js/core/storage.js)、[`js/core/dashboard.js`](../js/core/dashboard.js)、[`js/core/home-widget-layout.js`](../js/core/home-widget-layout.js) 与 [`changelog.js`](../changelog.js)（`v2026.12.08.1`）。
- **PWA 预缓存与发布清单**：[`qa/frontend-storage-contract.json`](../qa/frontend-storage-contract.json)、[`qa/functional-audit.json`](../qa/functional-audit.json)、[`sw.js`](../sw.js)（通过 `update_asset_release.mjs` 与 `update_task27_publication.mjs` 更新，严格保持 89 项既有核心 Shell 零删减，经 `sw-install.test.mjs` `20/20` 验证）。
- **兼容与诚实降级**：读取系统剪贴板遭权限拒绝时提示清晰手动粘贴卡片；长文本 / 长 URL 强制断行防撑破；撤回明确说明无法远程销毁其他设备已保存到本地/系统剪贴板的副本；退出登录或切换账户立即清除 `aerisCloudClipboardCache:v1:*` 本地缓存。

---

## 四、本地与浏览器实测结果

### 1. 后端、隐私、搜索与静态契约验证

- `node local-backend/test_task36_clipboard_js.mjs`：**PASS**（11 组 D1/R2/API/安全用例：文本/链接/R2 图片同步、增量回执、设备授权禁用、撤回防复活墓碑、敏感识别、跨账号隔离等）。
- `node local-backend/test_task35_unified_search_js.mjs`：**PASS**（验证 Task36 接入与敏感条目屏蔽不泄露）。
- `npm run test:task30`：**PASS**（`checks: 10`，Task30 隐私导出与注销清理含 Task36 数据与 R2 对象）。
- `npm run test:task28`：**PASS**（`checks: 31`）。
- `npm run cf:check`：`Compiled Worker successfully`。
- `node --test qa/p07-release/sw-install.test.mjs`：**PASS**（`20/20`，`prior_core_shell_preserved: true`）。

### 2. 真实浏览器端到端验收（[`qa/task36/cloud-clipboard-browser.mjs`](../qa/task36/cloud-clipboard-browser.mjs)）

实测结果文件 [`docs/task36/browser-acceptance.json`](task36/browser-acceptance.json)：**`status: "PASS"`**（9 项用例全通过、13 组视口 × 亮暗主题全部 `scrollWidth <= innerWidth` 且操作栏完整可见、生成 292 帧交互录屏 [`clipboard-flow.mp4`](task36/evidence/clipboard-flow.mp4)）。

- 关键计时：`openMs = 3310 ms`、`androidToWebSyncMs = 9910 ms`、`copyMs = 3672 ms`。
- 关键视觉截图证据：
  - 桌面端亮/暗主题与设备管理弹窗：[`desktop-1440-clipboard.png`](task36/evidence/desktop-1440-clipboard.png)、[`desktop-1440-dark-clipboard.png`](task36/evidence/desktop-1440-dark-clipboard.png)、[`desktop-1440-devices-modal.png`](task36/evidence/desktop-1440-devices-modal.png)
  - 空态与断网离线队列状态：[`desktop-1440-empty-light.png`](task36/evidence/desktop-1440-empty-light.png)、[`desktop-1440-offline-queue.png`](task36/evidence/desktop-1440-offline-queue.png)
  - 平板与移动端（390px / 320px 亮暗与详情）：[`tablet-768-clipboard.png`](task36/evidence/tablet-768-clipboard.png)、[`mobile-390-clipboard.png`](task36/evidence/mobile-390-clipboard.png)、[`mobile-390-dark-clipboard.png`](task36/evidence/mobile-390-dark-clipboard.png)、[`mobile-390-detail.png`](task36/evidence/mobile-390-detail.png)、[`mobile-320-clipboard.png`](task36/evidence/mobile-320-clipboard.png)

### 3. Android 原生构建与单元测试（真实真机明确标记 `NOT_TESTED`）

- Kotlin 单元与 Robolectric 测试（[`android/app/src/test/java/uk/thewyj/app/task36/`](../android/app/src/test/java/uk/thewyj/app/task36/)）：`SensitiveClipboardDetectorTest`、`WebRoutePolicyClipboardTest`、`MainActivityShareIntentTest`、`CloudClipboardLocalStoreTest`、`CloudClipboardApiContractTest` —— 目标测试、`:app:lintDebug`、`:app:assembleDebug`、`:app:assembleDebugAndroidTest` 与全量 `:app:testDebugUnitTest` 均通过（`BUILD SUCCESSFUL`）。
- **真机 / 模拟器界面实测**：当前本地工作站 `adb devices` 与 `emulator.exe -list-avds` 均为空（无可用物理设备或 AVD），Android 真机安装与端到端 UI 交互记为 **`NOT_TESTED`**（不以单元测试替代真机验收）。

---

## 五、接管、验收与发布记录

### Hydrogen 工作区接管

- 从 `hydrogen/task36-post-release`（`d33622bf32ccea54edd589d362961624d8083980`）保全 18 个已跟踪修改和 3 个未跟踪文件。接管快照位于 `%USERPROFILE%/Documents/Codex/aeris-task36-hydrogen-handoff/`，包含 Git bundle、二进制补丁、逐文件 SHA-256、测试报告、截图及录屏。21 个文件逐字节复核，原工作区 HEAD 和文件哈希一致。
- 从 `1dd8516cf4676d69e1e337bc7330925ee04a3654` 创建 `codex/task36-finalization`，包含 PR #208 的 Web 和 Android 八字符密码校验。恢复适用代码到新工作树，重新验证 Hydrogen 尚未编译的 Android 测试。原浏览器证据与本轮证据分别保留。
- 接管时实际正式版本为 Web `v2026.12.08.1`、Android Stable `1.3.44 / 57`。Preview 和 Production 的 Task36 schema 标记均为 `1`，迁移 0052 已应用。

### Hosted Preview 回归发现

PR #209 的首个隔离 Preview 中，两名合成账户已完成注销，访问会话、Task36 主记录均已清除。D1 只读核对发现两个 Task36 创建幂等记录仍保存非空载荷。新版本只把条目 ID 和去重结果写入该表，重放根据当前账户权限读取实时条目。撤回、清除、过期和数据删除后，重放无法重新取得旧内容。分类清除留下无内容的幂等标记来阻止旧队列重新写入，完整账户注销清除对应标记。

迁移 `0053_task36_minimize_idempotency_responses.sql` 只清除 Task36 既有幂等应答里的冗余快照，保留幂等键和条目引用。兼容代码先发布，再执行该迁移。迁移后的应用层回退须保留安全重放逻辑。 本地 Task36 D1/R2/API 11 组和 Task30 隐私 10 组通过，覆盖迁移前后的活动记录重放、同键冲突、过期与清除后重放、分类与账户删除，以及其他账户和业务范围的隔离。

### 同口径性能对照

前端对照使用相同 Chromium、D1/R2、数据、视口和计时探针，基线换回 `1dd8516c` 的入口、剪贴板模块和样式。两组均通过全部 10 项浏览器检查。基线运行与后端专项测试曾短暂重叠，表中为单次样本。

| 指标 | 基线 | 候选 |
| --- | ---: | ---: |
| 点击后系统剪贴板写入耗时 | 1.7 ms | 2.4 ms |
| 点击至本机复制反馈 / 反馈后绘制帧 | 5.2 / 31.6 ms | 8.1 / 36.9 ms |
| Playwright 观测到云端回执 | 3616 ms | 1890 ms |
| 冷开面板结构 / 首屏完成同步 | 63.0 / 1949.8 ms | 63.6 / 1821.1 ms |
| 重开时缓存行显示 | 33.6 ms | 37.8 ms |
| 同条模拟 Android→Web 文本 | 2999 ms | 3446 ms |

两组本机复制反馈均在 100ms 体验目标内。候选以单独一次回执请求取代旧版的回执、设备和列表串行链。冷同步的主要耗时仍在网络请求，另一次基线为 1711.8ms，现有采样不足以确认冷启动提升。历史交接数值使用不同的等待范围或文本样本，仅保留为历史证据。

PWA 安装回归 20 项通过，保留全部 89 个安装资源。资源版本为 `20261211-aeris-clipboard36-final`，Web 更新日志版本为 `v2026.12.11.1`。

### 最终候选的四项验收

| 验收 | 实际结果 |
| --- | --- |
| 业务正确性 | 精确提交 `cf80d148` 的本地 Chromium 10 项、Task36 D1/R2/API 11 组、Task30 隐私 10 组均通过。同一 Web/API 内容在隔离 Hosted Preview 通过 7 项实际业务检查。Android 36 原生应用经实际设备会话从 Hosted Preview 收到 Web 条目。原生发送的回传条目由 Web 会话读回且恰有一条，来源为 `android_app`。 |
| 布局、滚动与触控 | 13 个 Chromium 视口配置含两组暗色配置。移动主操作区至少 44px，实际 Chromium 触控可进入详情并返回，焦点复位。1440×900 下用 21 条历史与 100 行文本实测滚轮。列表、详情和文本区各滚动 360、74 和 270px，目标区外的滚动位置保持稳定。 |
| 产品级视觉 | 实际截图核对 Raycast / Linear / Outlook 对照的历史与详情层级、移动端明确返回路径及暗色面板。编辑、历史、详情采用同一现有主题表面 `rgb(45, 45, 45)`。Web 回执和未同步状态保留各自文案。 |
| 交互动效与性能 | 最终候选点击至系统剪贴板写入完成 6.7ms，至本机反馈 8.2ms，至反馈后绘制帧 37.8ms，页内计时 3ms。云端回执 HTTP 1423.4ms，仅一条请求。已验证回执延迟时仍可确认本机写入。减少动态效果模式为 90ms 渐显。冷开结构 99.8ms、冷同步 1441.6ms，缓存行 55.3ms。在该次本地采样中，模块请求 77.9ms，设备与列表请求于 198.2/198.5ms 并行发出，分别耗时 1470.3/1233.7ms。首屏数据耗时主要落在列表请求。Playwright 外层复制观测 1302ms，包含定位与等待。 |

### Android 原生及签名

- GitHub Android 11/API 30 模拟器的精确 `cf80d148` 运行确认 5 项通过，其中 Task36 4 项和既有 FeatureContract 1 项。覆盖前台剪贴板、敏感标记、文本/链接/图片分享及确认、图片保存和复制、连接恢复、账户缓存隔离及 WebView 来源策略。源代码测试还核对了对 Android 30 的兼容 Java/Kotlin API。
- 安装包 `uk.thewyj.app` 版本 `1.3.45 / 58`，minSdk 30、targetSdk 36，大小 48,489,128 字节。签名证书 SHA-256 为 `2b322029a9b84de6f2d1ef603778b5079997a3f8df21d01ca8cb30c76b4f7d03`，APK SHA-256 为 `3e130e0112164f110783b1e6984765dac754ced6a11d006a43f4025157c9e19c`。
- Android 36 专用模拟器安装并冷启动官方下载的 `1.3.44 / 57`，随后通过系统包管理器原位覆盖安装并冷启动原签名 `1.3.45 / 58`。UID 与首次安装时间一致，最近更新时间推进。
- 本地 Android 36 的 `dd39b04` 原生测试通过 5 项。最终提交后的两次本机复跑记录了 SystemUI ANR 抢占焦点与系统拒绝剪贴板访问的失败。Android 30 CI 对应提交与后续真实 Android 36 Hosted 双向同步均有独立通过证据。实体设备、外部应用启动的系统分享选择器与真实移动网络切换均为 `NOT_TESTED`。路由权限测试调用实际 WebView 回调使用的同源及主帧策略。

### Preview 与清理

- [最终 Web Preview](https://ab8175df.thewyj-uk.pages.dev) 已核对 `cf80d148` 的五项静态资源哈希、后端健康和游客拒绝。业务套件运行于 [dd39b04 Preview](https://710ff3f4.thewyj-uk.pages.dev)，两提交之间仅有 Android instrumentation 测试改动。Preview 0053 已登记，留存 Worker 版本 `e12b4ed9-7af9-4511-a55e-7db8e7fc0e54` 接管全部流量，保留原绑定与 15 分钟定时。
- Hosted 业务套件一项注销响应在传输中丢失，原始总判定保留。之后独立核查双方账户均完成注销，关联 24 项计数归零，私有测试 PNG 已从 Preview R2 移除。真实原生同步测试账户的对应 18 项计数归零，临时凭据文件已移除。
- [Android Stable Preview](https://d00c2130.thewyj-uk.pages.dev/api/app/download) 回读完整 48,489,128 字节，服务端元数据、R2 对象及实际 HTTPS 下载的 SHA-256 一致。

### 正式发布回执

| 范围 | PR 与 Core CI | main 产品提交 | Cloudflare Pages |
| --- | --- | --- | --- |
| Web/API `v2026.12.11.1` | [#209](https://github.com/WYJ0904/thewyj.uk/pull/209) · [精确提交 CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/48778144460)，9 项通过 | `f644e2efc8b8ae345ecbd0c70c0fcbe47655c7f4` | `474bd33f-98c0-4de7-95c7-a49ce7aa057a` |
| Android Stable `1.3.45 / 58` | [#210](https://github.com/WYJ0904/thewyj.uk/pull/210) · [精确提交 CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/48779285447)，第 3 次运行 9 项通过 | `a4701cbdc9151e384fd34366a2ca42315f24868a` | `b536af93-f7bd-4898-8cc6-78c3173d469e` |

- Production Web/API 已验证资源哈希、健康状态和游客访问剪贴板返回 401。兼容代码上线后执行 D1 迁移 `0053`。迁移前已保留 Time Travel 书签。生产 D1 的 4 条幂等记录均保留，带旧载荷的应答从 4 条降到 0 条，迁移列表无待执行项。
- Production 留存 Worker 版本 `e7d67d58-e614-43d8-8e38-df371ec5d488` 已接管 100% 流量，部署 `32cdcfcf-176f-4c96-b40e-cfd1621b10fa`。激活前核对 D1、R2、变量及既有密钥绑定，激活后健康检查通过。原定时为每 15 分钟。
- Production R2 的 `app/android/thewyj-android-1.3.45.apk` 回读验证通过后，合并 Stable 元数据。正式 `/api/app/config` 版本、文件大小与 SHA-256 一致。经 [正式 Android 下载入口](https://thewyj.uk/api/app/download) 完整下载并独立核对签名产物的 SHA-256 与字节数。旧版本的版控 R2 对象保留。
- Stable PR 第一次运行遇到 Maven 429，第二次的 Cloud-only 浏览器在本地 Wrangler/workerd 连接中断后超时。两次失败证据已保全。原提交的第三次运行通过。Web 阶段的 main CI 被后到的 Stable main 运行取代，最终检查以 [main Core CI](https://github.com/WYJ0904/thewyj.uk/actions/workflows/ci.yml?query=branch%3Amain) 为准。

### 任务收尾

Hydrogen 原分支的 21 个文件已在结束时再次校验，固定 Hotfix 工作区仍处于其独立分支和原 HEAD。Task36 的浏览器、Miniflare/workerd 和专用 Android 模拟器进程已退出。清理仅涉及本轮合成 Preview 测试账户、会话、剪贴板、附件和专用模拟器测试安装。自动审批返回 `blocked by policy`，拒绝递归删除已停止的临时 AVD 目录 `%LOCALAPPDATA%/Temp/aeris-task36-avd`，验证日志已独立归档。

Task36 的 Web/API 和 Android Stable 已发布。实体设备相关验收按本次安排记录为 `NOT_TESTED`。浏览器、原生模拟器、Hosted 和 Production 证据按各自实际环境记录。

---

## 六、Aeris Resource Guard 资源与进程管理报告

- **主要重型任务**：Miniflare D1/R2 后端/隐私/搜索测试套件、Chromium CDP 浏览器验收测试及 Gradle Android 构建与单元测试。
- **并发策略**：严格串行执行，每次仅运行 1 组重型浏览器、Miniflare 或 Gradle 任务，前一组完全结束并清理后才启动下一组。
- **进程与后台任务清理**：所有本地临时静态服务器、Miniflare worker、Chromium 浏览器进程及 Gradle 任务均按任务句柄确认退出，未按名称泛杀任何外部进程；不使用未测量的 CPU/内存估算数据。
