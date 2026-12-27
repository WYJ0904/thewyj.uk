# Task38 V2 · Cloudflare 生产只读核验与 VPS 可行性

核验日期 2026-12-27，香港时间。仅对已连接账号的 thewyj.uk 区域、thewyj-uk 项目及其相关设置发起 Cloudflare API GET。只提取白名单状态、计数和错误码。没有查询 D1 业务记录、列举 R2 内容、调取通信日志或跟踪样本，没有输出环境变量值、认证材料、存储 ID、用户内容或完整信令。没有向生产发合成消息，也没有调用部署、配置修改、清理、恢复、启停或购买接口。

**结论：生产仍运行旧版。应用层零写验证只适用于本地候选。托管层零落盘和旧数据清除均未验收，阻断发布。**

## 只读证据

| 核验面 | 本次实际返回 | 判定 |
|---|---|---|
| Pages 生产指针 | canonical deployment 的 environment 为 production，stage 为 success，commit 为 130a240d，modified_on 为 2026-12-26T07:28:07.193769Z，包含 thewyj.uk 自定义域 | 当前线上无本轮版本。基线仍有 D1 和 R2 通信写入设计；未读取真实内容，不能推断线上实际行数 |
| 生产绑定 | 可见 1 个 D1、1 个 R2，未见 WYJ_LIVE_ROOMS 和 WYJ_LIVE_ENABLED。脚本清单 23 个，按 Task38/room-live/live-room 名称筛选唯一结果为留存 Preview | 该预览脚本的 logpush=false、tail 数量 0 不能用于证明生产设置。按脚本名查找也不能穷尽其他代理 |
| 站点与账号日志出口 | 账号及区域 logpush/jobs 均为 0；区域 logpush/edge/jobs 为 0；账号 Workers Observability destinations 为 0 | 证明本次返回中未列出这些托运任务。不证明源日志、实时尾随、外部监控或历史副本不存在 |
| 日志保留和调试 | 区域 logs/control/retention/flag 返回 401/10000。Pages 项目和部署响应未提供可核实的 observability、traces 或 tail_consumers。按 Pages 同名普通 Worker settings 查询为 404/10007。区域 development_mode=off | 日志保留、Workers 调试、Tail、采样、异常捕获、WAF 请求样本均未验收。开发模式关闭只是一项缓存设置 |
| 边缘和代理 | websockets=on，response_buffering=off，always_online=off。Worker 路由清单有 1 项，本次根域匹配 0 项 | 核实区域响应缓冲开关。未证明请求体缓冲、WSS 内部队列、边缘/源站临时文件、平台换页、崩溃转储、进程快照或内部诊断策略 |
| 缓存 | cache_level=aggressive，browser_cache_ttl=14400 秒。活动 Page Rules 为 0；区域 rulesets 返回 6 项，无 http_request_cache_settings 阶段。该阶段入口 404/10003，账号缓存规则入口 400 | 不能由区域默认值推出单个路由已绕过所有缓存。必须独立验证端到端响应头、重定向和边缘规则 |
| 分层缓存 | 通用 settings/tiered_caching 返回 400/1003，改查专用 argo/tiered_caching 得到 off。Cache Reserve 与 Regional Tiered Cache 各为 403/1135 | 分层缓存专用开关已核验，两个受限产品均未验收，不把权限拒绝视作关闭 |
| D1 备份 | 当前生产绑定的 time_travel/bookmark 可用，仅判断是否存在，不读取/保存书签值；read_replication.mode=disabled | 时间点恢复能力存在，关闭读复制不代表关闭备份。区域产品为 Free Website，但账号订阅查询返回 403/10000，不能据此认定 Workers 套餐或精确保留期 |
| R2 和独立备份 | 生产绑定桶生命周期返回 1 条启用的全桶规则，未完成多段上传 604800 秒后中止，未见完整对象自动删除期限 | 不能保证已发布对象过期即物理清空。Task75 有独立双云恢复设计，见仓库 docs/task75/TASK75_AUTOMATION_REPORT.md。未查历史快照或外部备份内容。不得将旧通信存量导入新服务 |

检查中个别未配置阶段返回 404，授权错误仅在上述范围解释。没有尝试绕过权限。生产现有缺口只能在取得明确证据后改变状态。

## 官方机制与约束

- 默认缓存规则排除非 GET 等请求，定制缓存策略仍需逐条核对。实时票据 POST 返回 private, no-store，WebSocket 升级不携带 URL 凭据，Service Worker 在本地验证没有缓存 API。不能据此断言网关内部没有缓冲副本。[Cloudflare 缓存行为](https://developers.cloudflare.com/cache/concepts/default-cache-behavior/)
- 日志和跟踪各有独立生命周期。文档给出的 Workers Logs 最长保留和 Workers Traces 保留均涉及 7 天。具体是否启用、是否采集消息和实际留存仍须核验。[Workers Logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/) · [Traces](https://developers.cloudflare.com/workers/observability/traces/)
- D1 Time Travel 的套餐窗口分别为 7 天和 30 天。写入再删除仍然不满足 P0。R2 的中止分片规则不能替代从未写入的要求。[Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/)
- 使用非休眠 WebSocket 以便内存随实例丢失。普通 accept 在连接保持期间产生对象持续时长，多个连接共享同一活跃对象的墙钟时间。不能在无法确认休眠状态保存机制时，为节省时长切至休眠。[生命周期](https://developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle/) · [计价口径](https://developers.cloudflare.com/durable-objects/platform/pricing/)

## 现有 VPS 与 Cloudflare 对照

| 维度 | Cloudflare Pages + 内存协调器 | 现有 VPS 的只评估方案 |
|---|---|---|
| 当前证据 | 本地 workerd 的真实路由、WSS 与断线测试。没有部署本轮线上服务 | 查阅本机既有基础设施交接资料和 Task75 报告。历史 Hostodo 快照约 934 MiB 可用内存，同机有业务和控制面，独立恢复任务曾受 380 MiB 内存限制。两者均不能代表当前可分配内存。本次无已核实的只读主机管理入口，未 SSH、未运行远端测试 |
| 性能 | 本地 128 MiB 单接收者中继有效吞吐中位数 6.13 MiB/s；不能外推为边缘性能 | 无公网测量。单节点中继会受两端到该区域的 RTT、丢包、出口速率和 TLS 开销限制。不能用本机测试代替 VPS 实测 |
| 资源与费用 | 128 MiB 中继文件阶段客户端合计上行约 135.4 MB。每多一个实际接收端需再发送一份。计费还需考虑活跃分区和消息数量 | 若已有主机的 CPU、内存、流量和端口余量足够，未必需要新增实例。未核实当前带宽包、超额费、共享 CPU 与流量账单，不能承诺零增量费用 |
| 隐私与保留 | 平台可见地址及元数据，宿主磁盘、故障采集和换页不能由应用证明 | 自控进程可收紧缓存、代理和转储。宿主机、虚拟化快照、供应商日志及上游 TLS 终止仍需要独立证明。再经过未核实的代理将重新引入同一缺口 |
| 改造代价 | 保留当前私有绑定和身份校验，需对部署域、访问控制、日志和长连接成本独立验收 | 程序目前依赖 WebSocketPair 和私有对象绑定。需要受支持的 WebSocket 运行时适配、同源升级、账号授权交接、原子归属和重启清除验证。不能把现有脚本直接复制到 VPS 运行 |

**成本示例，仅用于决策。** 按官方对象计价，WebSocket 入站消息按 20:1 折算请求，出站消息不计为此类请求。每次测试中继有 8,240 个文件数据帧，逐帧回收信用另约 8,240 个入站确认，单此两类约 824 个折算请求，未含请求窗口、准入及心跳。一个常驻非休眠分区按 128 MB 和 30 天估算约 331,776 GB-s，付费套餐含量、其他负载、超额进位和账户状态均会影响账单。不能据此报价或开通。[Durable Objects 计价](https://developers.cloudflare.com/durable-objects/platform/pricing/)

**建议**：保留本地候选，对两条路径都不做生产承诺。若必须取得可独立检查的主机级控制，优先评审受隔离的自管节点。现有 VPS 仅可列作候选，不能抢占既有代理、机器人、备份或 CI 资源。任何 VPS 验收需有真实空闲资源快照，确认只读根、无持久卷、请求和响应磁盘缓冲关闭、无日志正文、无临时文件、Swap 禁止且监测为零、无 core 收集器、无云快照及内存转储。单设内存上限不能禁止换页，单设 core 大小也不能排除管道收集。[Linux cgroup v2](https://www.kernel.org/doc/html/latest/admin-guide/cgroup-v2.html) · [core(5)](https://man7.org/linux/man-pages/man5/core.5.html)
