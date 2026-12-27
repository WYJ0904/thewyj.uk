# 两种部署方案与资源上限

**配置评审稿，所有入口默认关闭。** 未创建项目或命名空间、未购买、未改公网路由、未登录 VPS。仅 Cloudflare 路线有冻结代码的本地双脚本验证。VPS 路线是可行性设计，缺少可直接运行的适配器和当前主机证据。

## 1. 共同上线条件

- 使用独立测试域、独立身份、独立合成账号和短时授权的测试设备。先完成隔离审计再允许测试流量，不能以先发消息、随后清空作为证明。
- 站点静态输入必须用仓库现有白名单脚本。不得上传根目录、测试脚本、日志、用户资料或开发工具。R2、KV、Queue、D1、存储型会话、APM、录制和离线队列禁止接入中继。账号、权限、次数和通用限流可以在准入侧单独处理，不含正文、文件、完整信令或私密密钥。
- 配置不得打印 Secret。仅记录环境别名、配置版本、布尔值、计数及签收者。禁用调试、请求镜像、正文采样和异常对象上传。无法取得可信的上游代理、宿主及平台证据时，两条路线都不满足物理零落盘门槛。
- 下列数值是**建议的隔离验证预算**，不是当前可用资源、产品能力或采购授权。首轮限定 1 个测试房间、最多 4 台设备、单人单任务、最多 2 条并发文件流、1 小时窗口。使用来源白名单和试验调度控制；当前程序没有全局并发或费用硬开关，生产前须实证外层配额、拒绝和停用路径。

## 2. Cloudflare 配置

### 2.1 专用私有 Worker

示例路径以仓库根为基准。配置仅供离线审阅；实际独立命名空间需要另行确认。以下 Worker 对外无路由、无 workers.dev、无预览 URL。只给 Pages 私有绑定。首次命名空间注册与后续更新必须区分，禁止重复执行初始化。SQLite 后端是命名空间注册类型；应用不调用 storage，对应托管底层的物理写入仍无法仅由代码排除。

```json
{
  "name": "task38-rc-private-example",
  "main": "cloudflare/task38-live.mjs",
  "compatibility_date": "2026-08-06",
  "workers_dev": false,
  "preview_urls": false,
  "send_metrics": false,
  "logpush": false,
  "observability": {
    "enabled": false,
    "logs": {
      "enabled": false,
      "invocation_logs": false
    },
    "traces": {
      "enabled": false
    }
  },
  "durable_objects": {
    "bindings": [
      {
        "name": "WYJ_LIVE_ROOMS",
        "class_name": "LiveRooms"
      }
    ]
  },
  "migrations": [
    {
      "tag": "rc-live-v1",
      "new_sqlite_classes": [
        "LiveRooms"
      ]
    }
  ]
}
```

### 2.2 独立 Pages 准入

以下是与房间相关的**最小配置示意**，不是整站替换文件。零 UUID 为占位，禁止替换成现有正式/共享测试库。沿用站点经审批的测试身份和 schema，其他依赖默认不连外部。必须核对环境配置覆盖与不可继承项，不能把名称含 preview 当作隔离证明。Pages 不能在本项目内定义对象类，需要绑定独立 Worker 并指明 script_name。[Pages 绑定](https://developers.cloudflare.com/pages/functions/bindings/) · [Wrangler 配置说明](https://developers.cloudflare.com/pages/functions/wrangler-configuration/)

```json
{
  "name": "task38-rc-pages-example",
  "pages_build_output_dir": ".wrangler/pages-output",
  "compatibility_date": "2026-08-06",
  "send_metrics": false,
  "vars": {
    "WYJ_ENVIRONMENT": "preview",
    "WYJ_LIVE_ENABLED": "0",
    "TASK14_CLOUD_READS_ENABLED": "true",
    "TASK14_CLOUD_WRITES_ENABLED": "true",
    "TASK14_TEMPORARY_PRIMARY_ENABLED": "true",
    "TASK14_IMPORT_ENABLED": "false",
    "TASK14_PRODUCTION_IMPORT_ENABLED": "false",
    "TASK14_LEGACY_WRITES_FROZEN": "true",
    "TASK12_CLOUD_ACCOUNTS_ENABLED": "true",
    "D1_RATE_LIMIT_ENABLED": "true",
    "TASK76_GUEST": "0"
  },
  "durable_objects": {
    "bindings": [
      {
        "name": "WYJ_LIVE_ROOMS",
        "class_name": "LiveRooms",
        "script_name": "task38-rc-private-example"
      }
    ]
  },
  "d1_databases": [
    {
      "binding": "WYJ_DB",
      "database_name": "task38-rc-local-example",
      "database_id": "00000000-0000-0000-0000-000000000000"
    }
  ]
}
```

- 本机仓库锁定 Wrangler 4.118.0 已解析两份样例。相对路径在临时目录中按根目录等价换算。解析只验证配置结构，不检查线上权限、套餐、绑定存在性、计费或平台保留。未运行创建命名空间、迁移、上传或发布命令。
- 账号侧依赖现有安全服务与独立合成身份，Task14 的 encrypted_room_protocol 应为 openpgp-v1，room_files 仅在附件验证获批后使用同值。以专用 Secret UI 为各环境独立配置 WYJ_TASK14_TEMPORARY_SECRET，协调器内用于可选口令保护；严禁将值写进示例。试玩默认关闭；获准时另备测试 guestSession、TASK76_SECRET 和独立的测试身份数据。
- WYJ_LIVE_ENABLED 只有字符串 1 才能准入。关停时先禁新建和续租，再确认在场连接、宽限中房间和票据归零。单关开关不会瞬间杀掉已开通道。不要把共享账户开关或共享存储作为房间停写开关。
- WYJ_LIVE_STUN 默认留空，已有解析器只接受至多两个含端口的 STUN URL。若经批准配置，验证 IPv4 和括号 IPv6 形式，核对服务方隐私政策与流量。当前没有 TURN 凭据签发，不能假定有 TURN 可用。直连失败由应用层 WSS 接力。
- 真实预发还需显式关闭 Pages 日志、Traces、Tail、Logpush、缓存覆盖、诊断和 WAF 载荷采样，核对 Access 和上游。不要仅凭 Worker 的 observability=false 推断相邻服务也关闭。响应 POST 应为 private, no-store，101 子协议原样透传，禁止请求 URL 内带凭据或缓存完整升级请求。

### 2.3 容量和成本

- 实现按房间 ID 的两位十六进制分区，最多 256 个名义分区，试用房集中于 00。每分区最多 32 房 × 8 设备，待认证套接字 16、待消费票据 32，试用来源并发上限 4。每连接估算在途上限 1 MiB 或 128 帧，最老未确认约 8 秒触发巡检。应用仅持有计数和期限，底层仍可能缓冲已发送字节。
- **不能把理论 256 个连接当作已验收容量。** 每分区估算信用加总最高 256 MiB，已超过单 isolate 的 128 MB 数量级。它不等于实际 JS 堆占用。原生网络缓冲、对象共用 isolate、GC、数据拷贝等需独立测量。建议 4 台设备试验时先限制在约 4 MiB 应用信用并监测整体，不允许压到平台极限。[Workers 限制](https://developers.cloudflare.com/workers/platform/limits/)
- 普通 accept 的连接在对象活跃期按墙钟计量，同对象多连接共享时长。按官方示例的 0.128 GB 计，一分区一小时约 460.8 GB-s，一天约 11059.2 GB-s，30 天约 331776 GB-s。4 个不同分区各常开一小时约 1843.2 GB-s。关闭时还需考虑其他调用或延迟释放。不要为了节省费用改为持久化休眠附件。[对象计价](https://developers.cloudflare.com/durable-objects/platform/pricing/)
- 按本次核对的官方表，免费计划含 100000 请求/日、13000 GB-s/日；付费计划含 100 万请求/月和 40 万 GB-s/月，超出部分分别按每百万 0.15 美元和 12.50 美元计，另有取整及其他产品费用。WebSocket 入站消息按 20:1 折算，出站消息不按该项计。128 MiB 一次传输若有 8240 个数据帧和同量入站信用确认，单这两类约 824 个计费请求，另计握手、拉取控制、心跳、Pages 和 D1。账户套餐与已用量未核实，不能承诺零费用。[计费对象和边界](https://developers.cloudflare.com/durable-objects/platform/pricing/)
- 采用 5 次 128 MiB 单接收端中继约 0.68 GB 上行加相近下行作预算。三名接收者均拉取约为 2.04 GB 上行与同量下行，建议按至少 5 GB 双向总流量安排隔离窗口，包含协议、重试和余量。该值是网络规划值，不代表 Cloudflare 账单。达到 80% 只做已有连接排空，100% 停止，未取得计量或超额拒绝能力时不得启动公网试验。

## 3. 自有 VPS 配置设计

### 3.1 必须先解决的适配边界

现有 Pages 通过 getByName 调用对象、协调器使用 WebSocketPair，不能直接以 Node、Nginx 或 systemd 执行。冻结版也没有可将 VPS 填入的中继地址字段。若批准后续工作，需要支持的运行时适配、独立的同源 HTTPS/WSS 接入、经过认证的准入交接、单一房间归属和无状态重启验证。不可将私有 reserve 暴露到公网，不向中继复制 Cookie、业务库或账号密钥。保留 16 KiB 准入体上限、Origin、子协议、票据、租约与限流。不得为多进程共享引入 Redis、持久队列或磁盘会话。

- 页面与 WSS 须保持同源。推荐隔离域的自控入口在边界终止 TLS；若继续由 Cloudflare 或第三方终止 TLS，该段仍需提供相同的保留证明。现有 VPS 没有经过本轮 SSH、容量、隔离或可用性核验。
- 历史资料只说明同机有其他工作负载，曾以 380 MiB 限制运行过独立恢复单元。该值不是实时空闲容量或房间配额。不得挤占既有代理、机器人、CI、备份和站点，不改变其服务、权限、内核或日志配置。
- 建议预留 **1 vCPU、512 MiB 独立内存上限、零 Swap、零通信数据盘、至少 100 Mbit/s 可用双向带宽** 给第一阶段试验。可用性示例为单流 6 MiB/s 约 50.3 Mbit/s，双流已约 100.7 Mbit/s，故 100 Mbit/s 条件只测一条全速流或控制两条总速率，双全速流建议至少 150 Mbit/s。建议 MemoryHigh=384M、MemoryMax=512M；≥80% 持续 30 秒、CPU 持续饱和、Swap 或转储计数非零、出口拥塞影响受保护服务，均停止接入并排空。上述预算未在该机验证，原机头寸、流量包、超额费和供应商快照未知。**当前不分配资源，不购买。**

### 3.2 代理审阅片段

仅适用于未来通过安全审查的专用适配器。假定上游 127.0.0.1:8789 仅在本机监听、HTTP 级已有真实 TLS 与授权策略。必须覆盖默认虚拟主机、上游和容器日志。下游应用必须独立验证原 Origin 和预期的公开域名，不可信转发头不可直接参与授权。

```nginx
# http context
map $http_upgrade $task38_connection {
    default upgrade;
    ''      close;
}
# Inside an isolated HTTPS server, with no inherited body capture or mirroring
location = /api/temporary/room/live {
    if ($args != "") { return 400; }
    client_max_body_size 16k;
    client_body_buffer_size 32k;
    client_body_in_file_only off;
    client_body_timeout 10s;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto https;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection $task38_connection;
    proxy_set_header Sec-WebSocket-Protocol $http_sec_websocket_protocol;
    proxy_request_buffering off;
    proxy_buffering off;
    proxy_max_temp_file_size 0;
    proxy_cache off;
    proxy_store off;
    proxy_next_upstream off;
    proxy_read_timeout 75s;
    proxy_send_timeout 15s;
    access_log off;
    error_log /dev/null emerg;
    proxy_pass http://127.0.0.1:8789;
}
```

location 级日志设置不能覆盖请求路由前、TLS、上游缺省错误处理和外部代理。代理进程也必须禁止写临时文件，目录不可写时过载请求应失败关闭，另行核验继承配置及请求镜像。不要对整个现有主机关闭日志。使用不含连接标识、载荷和 URL 的聚合健康计数维持运维可见性。[Nginx 请求和响应缓冲](https://nginx.org/en/docs/http/ngx_http_proxy_module.html) · [WebSocket 升级](https://nginx.org/en/docs/http/websocket.html)

### 3.3 独立服务限制片段

非完整 unit，无 ExecStart；避免造成已有可部署二进制的误解。服务与专用代理均需隔离，合并预算必须覆盖二者。凭据从受控临时来源注入，禁止在命令行、环境转储或日志中显示。

```ini
[Service]
DynamicUser=yes
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateDevices=yes
PrivateTmp=no
InaccessiblePaths=/tmp /var/tmp /dev/shm
RestrictSUIDSGID=yes
CapabilityBoundingSet=
MemoryHigh=384M
MemoryMax=512M
MemorySwapMax=0
CPUQuota=100%
TasksMax=64
LimitNOFILE=1024
LimitCORE=0
StandardOutput=null
StandardError=null
```

运行时若依赖写目录、磁盘缓存、诊断文件或可交换内存，必须停止并重新评估隔离方式，不得为启动擅自放开。核实 cgroup v2 控制器、进程树归属、实际可写挂载、内存压缩/换页、宿主休眠、崩溃收集、内核转储和云快照。LimitCORE=0 单独不能排除管道收集；容器只读也不能证明虚拟化宿主未写盘。[Linux cgroup v2](https://docs.kernel.org/admin-guide/cgroup-v2.html) · [core(5)](https://man7.org/linux/man-pages/man5/core.5.html)

## 4. 验收分层与取证

| 层次 | 最小可核实证据 | 不能推出的结论 |
|---|---|---|
| 应用数据面 | 代码路径、非 SELECT 写拦截、无存储绑定的私有中继、消息/文件正常及失败路径、重启前中后独立统计 | 无法排除供应商内核、日志和调试写入 |
| 边缘和运行环境 | 配置快照摘要、无正文采样、代理临时文件和写字节计数、无磁盘队列、无缓存项、无堆快照、无落地诊断或副本 | 不能证明同主机其他进程、宿主监控或供应商备份没有访问 |
| 主机与供应商 | 专用隔离证明、cgroup 实值和峰值、Swap 及转储监测、快照/备份排除、平台保留策略及可审查的供应商证明 | 缺项必须记为未知，不能由客户端加密或一次未检出推断物理零落盘 |

Cloudflare 同源接入改造较少，平台不可见项更多。VPS 可核对更多 OS 控制，但需要另行开发且同样存在虚拟化边界。当前两种方案均未通过宿主机物理零落盘验收。
