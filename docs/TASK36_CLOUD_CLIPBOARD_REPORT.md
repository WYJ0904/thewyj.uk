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
- 接管时实际正式版本为 Web `v2026.12.08.1`、Android Stable `1.3.44 / 57`。Preview 和 Production 的 Task36 schema 标记均为 `1`，迁移 0052 已应用。接管版本无需重新部署留存 Worker。

### Hosted Preview 回归发现

PR #209 的首个隔离 Preview 中，两名合成账户已完成注销，访问会话、Task36 主记录均已清除。D1 只读核对发现两个 Task36 创建幂等记录仍保存非空载荷。新版本只把条目 ID 和去重结果写入该表，重放根据当前账户权限读取实时条目。撤回、清除、过期和数据删除后，重放无法重新取得旧内容。分类清除留下无内容的幂等标记来阻止旧队列重新写入，完整账户注销清除对应标记。

迁移 `0053_task36_minimize_idempotency_responses.sql` 只清除 Task36 既有幂等应答里的冗余快照，保留幂等键和条目引用。兼容代码先发布，再执行该迁移。迁移后的应用层回退须保留安全重放逻辑。 本地 Task36 D1/R2/API 11 组和 Task30 隐私 10 组通过，覆盖迁移前后的活动记录重放、同键冲突、过期与清除后重放、分类与账户删除，以及其他账户和业务范围的隔离。

### 本地验收

实际 Chromium 与本地隔离 D1/R2 通过 10 项业务检查。浏览器在云端复制回执暂缓时已读回准确的系统剪贴板内容，并显示本机复制成功。13 个视口验证亮暗主题、桌面双栏独立滚动和移动端 44px 主操作触控区。移动点按进入详情、返回列表和焦点复位通过。暗色编辑区、历史列表和详情都使用当前主题的抬升表面。减少动态效果模式下，打开面板只保留 90ms 渐显。

本次本地采样中，真实点击至系统剪贴板写入完成为 6.8ms，至本机反馈为 8.1ms，至反馈后绘制帧为 36.9ms，页内 `dataset.lastCopyPerfMs` 计时 3ms。Playwright 外层分段为 1314ms，包含定位和等待。云端回执请求耗时 1384ms，没有触发全表刷新。冷开面板结构出现为 63.6ms，首屏完成同步为 1821.1ms，缓存行显示为 37.8ms。设备和列表请求分别在点击后 534.4ms、534.6ms 发出，列表完成后即可绘制。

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

---

## 六、Aeris Resource Guard 资源与进程管理报告

- **主要重型任务**：Miniflare D1/R2 后端/隐私/搜索测试套件、Chromium CDP 浏览器验收测试及 Gradle Android 构建与单元测试。
- **并发策略**：严格串行执行，每次仅运行 1 组重型浏览器、Miniflare 或 Gradle 任务，前一组完全结束并清理后才启动下一组。
- **进程与后台任务清理**：所有本地临时静态服务器、Miniflare worker、Chromium 浏览器进程及 Gradle 任务均按任务句柄确认退出，未按名称泛杀任何外部进程；不使用未测量的 CPU/内存估算数据。
