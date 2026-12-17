# Task38 验收与发布记录

## 当前证据

| 环境 | 已验证内容 |
| --- | --- |
| 本地 D1，提交 `61cdf263` | 六组通过。覆盖旧回执清除、原房间读及清空、匿名加入、权限和口令、错时解密、4096 字节、错密钥、篡改、并发、防重复、容量清理、当前成员校验、分页、账号清除及过期。 |
| 本地 Chromium，开发阶段 | 隔离用户端双向加密，错时及离线发送、缓存读回、丢失回执后只有一条消息、移除后拒绝、实际关闭与清除。桌面、平板、移动和横屏均有操作截图。此运行早于后续存储竞态修复。 |
| 本地 Android | 41 项定向 JVM 测试通过。API 30 和 API 36 使用官方 WebView 133，r2 均通过 15 项全链路和 2 项原生仪器。切页旧画面泄露及合并造成的布局回归已修复并复验。API 30 原厂 WebView 83 实见持续升级提示。见 [API 30](evidence/android-30/checks.json)、[API 36](evidence/android-36-r2/checks.json)和[原厂更新提示（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)。 |
| 独立 Hosted Preview，提交 `38e2ef62` | [r2 隔离部署](https://286c8168.thewyj-task38-rooms.pages.dev)。16 次 API 响应符合预期，D1 密文等于实际提交，测试账号、会话及房间清零。回读 8 个运行文件及 CSS SHA-256，许可文件已在 `2b27e7a7` 的同一套许可原文上回读。见 [r2 API 回执](evidence/preview-38e2ef62.json)、[CSS 回读](evidence/preview-r2-css-hash.json)和[合并 Task40 的回执](evidence/preview-2b27e7a7.json)。 |
| 独立留存 Worker | 首轮版本 `aee27e7c-f8cb-4a77-b66f-1caf982cd540`，合并后版本 `fba6b910-36b7-4621-b856-7e4d1ef5f4f6`。每 15 分钟运行，D1 和 R2 绑定仅为 `aeris-task38-rooms`。[健康检查](https://thewyj-task38-rooms-retention-preview.wyj20090904.workers.dev/health) 返回 Preview、schema_ready。两轮均实测房间到期读写返回 410，其三条房间、成员和密文记录分别在 10:00、11:00 的 cron 后归零。[首轮](evidence/preview-expiry-cron.json) · [合并后](evidence/preview-expiry-2b27e7a7.json) |
| Production | 仍受 Task37 发布顺序及 Task38 工程验收门禁约束。 |

[日志抽查](evidence/preview-log-probe.json)捕获独立 Pages Preview 的两次负例调用及状态。日志样本中没有合成正文标记和合成设备令牌。已读回正式 Android 1.3.45 / 58，完整 48,489,128 字节和配置公布的 SHA-256 相符，APK v2 签名验证成功，原证书指纹一致。此后仍需复查发布时的 Stable。

Task37 已通过 #212 合并至 `dd8f352381edac0b882167219f2c9ddb3628d48c`。通过 Cloudflare 复核正式 Pages 部署 `9d19108e-2bd2-4d1d-9d2a-737800e26b7b` 已对应这个提交，Production 记录最新迁移 0054。Task38 保留两项 Task37 安装文件和原有安装图，共 96 项。其独立 Preview 保留原 0055 记录并补入互不依赖的 0054，最终生产顺序为 0054 后应用 0055。参见 [Task37 主线 CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/48918368207) 和 [Task38 合并后分支 CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/48918681328)。

Task40 随 #214 合并至 `642aad24ef367bccc5157bbcb80212884140bcda`，Cloudflare 正式部署为 `5e66b9c0-0b59-4b68-9870-7c0013177331`。Task38 最终 Web 候选取版本 v2026.12.12.3，PWA 98 项。已保留 Task40 学习计划、提醒与留存 Worker 的合并改动。隔离留存 Worker 对应新版 `fba6b910-36b7-4621-b856-7e4d1ef5f4f6`。生产主线工作时段在 [Task40 main Core CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/48920865018) 完成后移交。

候选 `2b27e7a7` 的现有大文件回归已核对两个完整文件及哈希，随后读取下载计数时 Wrangler 本地代理断连，响应无法按 JSON 解析。保留这轮失败和[脱敏定位](evidence/ci-2b27e7a7-transfer-failure.json)，没有减去文件回归断言。截图窗口修复提交重新执行完整 Core CI。

候选 `38e2ef62` 的 [Core CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/48923457555) 已重新通过文件回归。随后 P1 作业中的 P5 浏览器检查仍以 Task40 的 84 个文本指纹为基数。Task38 新增五项，现精确检查总计 89 个，保留原层的逐项校验和房间两种动效模式的布局断言。

Web 发布候选 `f4b170f3` 与 r2 Preview 的 Web、Worker 及 Android 运行源码一致。其合成回滚包按 98 个资源和 89 个文本指纹核对，安装与回滚测试 26/26。实际回滚只切换展示层，仍使用需要设备授权的房间协议。该轮 [Web 候选 Core CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/48925289310) 和 [Android 元数据 CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/48925740201) 在最后的更新日志浏览器用例失败。用例要求 Task40 排在第一条，现已明确检查 Task38 标题、构建号、发布日期与版本，并验证 Task40 和原来 19 条历史均可见。

Android 独立 [Stable 草稿 #216](https://github.com/WYJ0904/thewyj.uk/pull/216) 使用 `1.3.46 / 59` 候选，APK 大小 48,505,564 字节，SHA-256 为 `5d2ce2cba7c09735bb0508fd8ff6591b65adea0922900575e8cf10a10b2caa5d`，原签名证书与发布元数据 46 项核对通过。专用 API 36 模拟器实际以正式 `1.3.45 / 58` 覆盖升级，确认前后冷启动、UID 与首次安装时间。镜像内测试安装已移除。[覆盖升级回执](evidence/android-signed-upgrade.json) · [Stable 候选 CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/48925740201)。

r2 Preview 与生产旧版分享入口还实测了 CSP、Referrer-Policy 和外部脚本数量，两套入口均限制脚本同源且未引用外部脚本。[响应头回执](evidence/preview-runtime-headers.json)

## 测量口径

早期本机 Chromium 样本中，启动创建请求至对话框显示约 1780 ms。点击发送至局部消息呈现约 7–10 ms，下一帧约 11–22 ms。服务处理分别约 262–439 ms，与本机反馈分开。B 恢复网络至解密并显示落在 542 ms 的单次采样。Hosted 合成测试正常发送的 HTTP 请求约 354–365 ms。以上数据不推断生产耗时分布。

同一桌面视口和首条文本样本，使用旧 Web 和切换前的兼容路由对照。点击创建到窗口可见约 1048 → 1739 ms，新增设备生成与第一次目录验证。点击到列表变更约 453 → 4.9 ms，首次帧回调约 458 → 8.4 ms。此时旧版已经返回服务结果，新版展示本地待发，后续再显示服务端确认。首条服务处理约 444 → 346 ms，新版七次发送处理 261–350 ms。两设备十次短消息采样的加密 0.6–0.8 ms，解密 0.5–1.0 ms。模拟遗失发送应答至另一端显示约 4235 ms，异步离线补收约 524 ms。见 [原始对照数据](evidence/browser-comparison.json)。

原与新路径共用一个 Miniflare D1 实例，访客、无房间口令、相同的一条消息，关闭应用级限流以隔离业务。首次发送的 D1 绑定调用 8 → 2，SQL 9 → 4。空闲读取的 D1 绑定调用 3 → 2，SQL 3 → 5，包含权限和条件心跳。一个 batch 计作一次绑定调用。指标不包含触发器中的执行数、网络往返时间或计费读写行。新路径已验证稳定游标、25 条分页、消息 ID 去重和仅补收变化。

旧版说是 24 小时草稿，实际存储包装器忽略传入 TTL 并使用通用默认值。升级保留原有旧草稿的主动复制入口，草稿不会进入新房。新稿只在本机加密保留，最长 24 小时或随房间更早到期。

## 验收和安全回滚

1. 保留 Task37 更新及其已登记迁移。确认 DS Task38 身份 API 兼容，按冲突检查实际文件。重新生成静态发布号与 hash，验证新旧全部 PWA 资源。同步当前 main 后在隔离 Pages 部署，用相同运行时与全量 Core CI 核对。
2. 核对当前生产 D1 编号、旧房间和回执聚合，记录 Time Travel 书签。校验留存 Worker 的 D1/R2、现有变量、DS 标识、密钥绑定与 Cron。新 Worker 可在迁移前启动，它会跳过尚未创建的房间表。验收通过的 PR 合并后 Git 触发 Pages 自动部署，先核对正式提交号及新 API 的 `room_schema_not_ready`，确认兼容版本生效，再执行本轮唯一待执行的迁移。随后立即复核五张新表、六个触发器、协议标记、旧回执擦除和旧写入的 426。旧房间依原时限退场。
3. 如果前端回退，必须配合同协议的服务端与留存路径，保留加密房间和旧明文创建、发帖的拒绝条件。未满足时采取临时停止房间写入的向前修复，不公开启用可重新发明文的旧 API。关闭、成员移除和过期状态不得被备份恢复重新开放。
4. Android 复用 `build_android_signed_candidate.ps1` 和既有证书。读回 Stable 后确定下一个版本。验证签名、覆盖升级、冷启动和包名，上传版本化 R2 对象后校验字节及 SHA-256，再推广 Stable 元数据并通过正式下载完整读回。旧 APK 版本对象保留。需要回退下载指针时，只回退版本元数据及关联配置。已安装新版本的设备需原签名更高版本修复，下载指针回退不会降级设备。
5. 合并前保留 Draft PR，直到工程门禁全部满足。正式部署后独立验收及清理合成账号，不把所有者和实体设备未执行的验收记为通过。

[Draft PR #213](https://github.com/WYJ0904/thewyj.uk/pull/213) · [服务端说明](SERVER.md) · [加密和威胁模型](SECURITY.md) · [UI 验收](UX.md) · [Android 核查](ANDROID.md)

> 历史录屏及图片已移入[私有归档索引](../audit/task51/phase2/ARCHIVE_INDEX.md)，原始路径和哈希可用于恢复。
