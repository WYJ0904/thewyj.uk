# Task38 在线加密通信交付与测试报告

2026-12-27，Windows 本地候选，分支 `codex/rooms-volatile-p2p`。源码基线 130a240d，最终测量源码 102f745d。见 [开发记录](LIVE.md)、[威胁模型与安全审计](thewyj.uk-threat-model.md)、[迁移、运行前检查和回滚](LIVE-MIGRATION.md)。

## 结论

现有 Task38 Web、PWA 与 Task14 临时剪贴板入口共用同一在线加密路径。经本地两端和三端验证，支持 WebRTC 直连、受限时 WSS 密文中继、隐私强制中继、接收端验签回执、文件按需传送和同一会话内暂停及续传。旧写端即使在新绑定缺失时也返回 426。实时服务缺失时拒绝准入。

**只通过本地候选验证。** 生产零持久化尚未验收。没有部署、推送、改线上资源、购买服务、运行远程迁移或接触真实文件、账号内容、设备及签名。未改支付和会员产品、数据库迁移、Android 或正式环境配置。此分支的通信行为变化需要联动发布，单独发布 Pages 将导致旧入口被关闭而新服务不可用。

## 测试矩阵

下表的脚本位于 qa/task38，除单独标注之外均使用合成内容。

| 项目 | 结果与覆盖 |
|---|---|
| live-boundary、live-admission | 15 个旧 HTTP 入口在读取正文或存储绑定前拒绝，旧导入阻断，升级 Origin、协议头和查询参数校验，中间件保留 WebSocket |
| live-server、live-pressure | 一次性票据、过期、访客并发、角色越权拒绝、冒充外层 ID 无效、令牌和账户不符拒绝、撤销后未消费票据失效、离开与销毁、无 ACK 的慢端隔离、重建实例无状态 |
| crypto、file-crypto、live-crypto | 现有库分发字节一致、原 v1 信封和附件、三人目录、错误签名、篡改、截断、替换、错误密钥、过大解压、收件人变动、签名用途及目标、非法名称在读文件前被拒 |
| live-retry | 回执丢失后同一标识只加密一次。隐私连接即使传入合成 IPv4、IPv6 STUN 配置也不构造 WebRTC、不发候选 |
| 上述 8 个脚本 + qa/task45/locale.test.mjs + qa/p07-release/sw-install.test.mjs | 最终 **73/73**，其中本地化 28、Service Worker 28，保留 Task52 历史指纹并逐一验证新增模块缺损时的拒绝安装 |
| live-workerd | 实际打包的 Pages 路由、中间件与协调器在 Miniflare/workerd 执行。错误协议、额外正文、错误邀请被拒。两端完成 OpenPGP 加解密；主动切断套接字、恢复请求失败；再次收发后更换运行实例，旧票据返回关闭码 4003，旧成员无法恢复。合成账号对照记录仍在 |
| live-ui | Chrome 三个独立上下文，390×844，真实聊天组件。复制保留首尾空白，第三人无历史，移除和清空有效，模拟唤醒可收发，刷新房主后关闭。房主强制隐私下三端均零 WebRTC 实例 |
| live-routes | Chrome 完整站点 /trial → 邀请分享页 → 送达，URL 片段移除，无聊天正文进入被观察的 HTTP 请求，未回退旧通信 API |
| live-pwa | 实际 Chrome 服务工作线程安装、接管、刷新及离线模块加载，8 个房间模块在缓存，API 条目为 0，离线发送拒绝 |
| live-browser | 独立浏览器上下文、真实 HTTPS、WSS、WebRTC、OpenPGP。并发接收大文件及 3 字节文件，暂停、继续、逐字节核对，检查端侧大密文清理。9 MiB 故障场景重复首条密文、丢一个二进制帧、主动取消、断开接收端并自动重新加入成功。403 是预期的旧连接会话拒绝，随后用仍有效的邀请重新验证 |
| 旧集成回归 | Task14 D1/R2 合成集成 13 项、Task33 7 类离线检查、Python 导入 6 项、旧 Python HTTP 临时工具生命周期 1 项通过。Python 3.15 对部分负例 HTTPError 报 ResourceWarning，断言通过 |
| 静态与本地构建 | JS 143 个模块、495 条导入，无环或反向核心依赖。前端 41 组存储合同通过。Wrangler 4.118.0 本地 Pages Functions build 成功。当前 SW 157 个安装资源、148 个指纹；真实部署、CI 和整站全量回归未运行 |

### 零持久化证据范围

- 专用试用路径启用测试拦截器，只允许 SELECT，拒绝写 SQL、batch、exec 和任何 R2 访问。写入触发数为 0。真实测试中使用独立合成账号夹具，关闭常规 D1 限流记账，以便严格拒绝所有数据面写入。正常生产准入仍有既有的账号、次数与固定路由限流计数。
- 正常收发后、异常断线后、替换 workerd 实例后，查询 task38_rooms、task38_members、task38_messages、task38_files、task38_file_parts、task14_shares、task14_room_messages、task76_rooms、task33_idempotency_records 全为 0，隔离 R2 列举无对象。大文件另在传输完成、关闭前核对八张通信表和 R2。没有把清理后的空表当成唯一证据。
- 协调器源码不调用存储、日志、持久队列、对象存储或 WebSocket 休眠接口，测试套接字断开后释放成员。额外的 Miniflare 调试存储检查器尝试未返回，已停止，未作为通过证据。没有逐页取证进程内存、文件系统、平台内部缓冲、日志归档、交换区、快照或核心转储。
- 历史房间、历史密文对象、旧临时剪贴板和备份不在本次删除范围。没有证据证明线上不存在旧副本。Task36 云剪贴板、Task22 常规分享和普通临时文本文件保持原数据合同。

## 性能实测

Chrome、同一台 Windows 机器的两个隔离浏览器上下文、回环 TLS 和本地 workerd。两端同时在线。最终同一测试脚本串行测两种模式，分别取一次，文件为 128 MiB 合成二进制和 3 字节小文件。未引入公网 STUN/TURN 或付费流量。

| 指标 | 自动直连 | 隐私中继 |
|---|---:|---:|
| 从加入到双方目标路径可用 | 2,511 ms | 353 ms |
| 文字发送到显示及收件端签名回执 | 15 ms | 29 ms |
| 加密、暂存及两个描述可见 | 4,264 ms | 4,354 ms |
| 拉取、暂停 200 ms、解密验签与逐字节核对 | 47,481 ms | 19,914 ms |
| 上述阶段有效吞吐 | 2.70 MiB/s | 6.43 MiB/s |
| 准备与核对合计 | 51,745 ms | 24,268 ms |
| 两端浏览器进程 CPU 时间合计 | 122.700 CPU 秒 | 37.429 CPU 秒 |
| 该测试 workerd 进程 CPU 时间增量 | 0.016 CPU 秒 | 9.797 CPU 秒 |
| workerd 进程峰值工作集 | 124.9 MiB | 269.1 MiB |
| 发送端 / 接收端 JS 堆采样峰值 | 150.3 / 62.7 MiB | 150.4 / 72.4 MiB |
| 两端单次显式 Blob.arrayBuffer 最大读取 | 8 MiB | 8 MiB |
| 文件阶段两个客户端 WebSocket 上行载荷合计 | 18 B | 135,404,716 B |

计时包含浏览器自动化和验证开销，非网络 RTT。CPU 来自测试浏览器全部进程累计 CPU 差值及按当前测试 Node 父进程筛选的本机 workerd 进程，含渲染、测试代码、流量观测与本地平台成本，多核 CPU 秒可高于墙钟时间。服务器峰值工作集为整个测试进程自启动最大值，含运行时、模块、绑定和回收前对象，不能等同中继在途数据。JS 峰值为 performance.memory 约 50 ms 采样，不包含全部系统开销。大文件以流读入、加密写端侧 OPFS、分片取摘要、分窗收取，解密结果由浏览器管理为 Blob。未见整文件显式 ArrayBuffer 读取，不能据此保证浏览器总内存低于文件大小。低内存真机仍需独立验收。

带宽仅计 Playwright 的 framesent 载荷，不含 TLS、控制帧、HTTP、WebRTC 或供应商额外计量。单收件人中继还需要约一个文件大小的下行，多人按实际拉取次数增长。直连省转发带宽，本机耗时与浏览器 CPU 却高于中继。未核实套餐、地域费率、持续活跃对象时长与公网流量，不能给出金额或承诺零成本。

### 对照与故障

- 基线是 D1 轮询与 R2 发布下载，无可比的直接 WebRTC 路径。历史 [ATTACHMENTS.md](ATTACHMENTS.md) 中的本地 128 MiB 数据使用刷新续传和持久对象，语义、机器负载与计时边界不同，未当作同条件提速依据。
- 首版在线路径 128 MiB 拉取核对分别为 49.895、19.399 秒；低水位回调与直连窗口调整后的最终样本为 47.481、19.914 秒。单次差异小，未证明通用提速。优先直连是为减少中继依赖与流量。
- 最终 Firefox 自动直连 9 MiB + 13 B 的接收验证 2.871 秒，Edge 隐私中继相同大小 1.825 秒。Windows Playwright WebKit 没有 RTCPeerConnection，强制等待直连超时，自动回退测试 1 MiB + 13 B 接收验证 1.297 秒。该用例额外等待 7.5 秒检查持续回退，不能把该等待计为协商时延。此前 Edge 直连、Firefox 及 WebKit 隐私中继文字收发也通过。
- Chrome 9 MiB 故障注入的接收验证 6.044 秒。模拟断网时先出现状态仍在线的失败，修复后断网明确离线，双端各重复通知联网，仍每端一个 PeerConnection 并恢复收发。测试含 500 ms 固定观察，不能当作实际移动切网时间。
- 未覆盖运营商 IPv4/IPv6、真实 NAT 矩阵、真实 VPN 和 Wi-Fi/蜂窝切换、内核级丢包与实际弱网、手机后台冻结和锁屏、Android WebView、iOS、Safari 真机、跨引擎互通矩阵、长时间浸泡、平台重启和多地域负载。Playwright WebKit 不是 Safari。后台可能暂停计时器与连接，应用不保证常驻。

## 本地复现

在仓库根目录，以项目已有 Node、Miniflare、esbuild、Playwright 和 ws 运行。浏览器脚本使用回环自签名 HTTPS、独立账户与数据，不使用用户浏览器目录。仅测试进程忽略合成证书。不要把测试夹具配置用于线上。

```powershell
node --test qa/task38/crypto.mjs qa/task38/file-crypto.mjs qa/task38/live-admission.mjs qa/task38/live-boundary.mjs qa/task38/live-server.mjs qa/task38/live-crypto.mjs qa/task38/live-pressure.mjs qa/task38/live-retry.mjs qa/task45/locale.test.mjs qa/p07-release/sw-install.test.mjs
node qa/task38/live-workerd.mjs
node qa/task38/live-routes.mjs
node qa/task38/live-ui.mjs
node qa/task38/live-pwa.mjs
node qa/task38/live-browser.mjs chrome auto 128
node qa/task38/live-browser.mjs chrome relay 128
node qa/task38/live-browser.mjs chrome fault 9
node qa/task38/live-browser.mjs firefox auto 9
node qa/task38/live-browser.mjs msedge relay 9
node qa/task38/live-browser.mjs webkit fallback 1
node scripts/check_js_module_graph.mjs
node scripts/check_storage_contract.mjs
```

旧 rooms.mjs、files.mjs、file-ui.mjs、task76-room.mjs 等历史套件覆盖原轮询、R2 发布、离线恢复和旧额度，旧写入成功断言不适用于实时服务。保留作历史参照，未将其计入通过。Hosted 套件未运行。
