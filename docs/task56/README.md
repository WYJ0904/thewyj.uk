# Task56 服务端公共层

基线为 Task52 [#249](https://github.com/WYJ0904/thewyj.uk/pull/249) 合并后的 `930d7ae8f80684e974851e7eedb8dc2a33571181`。分支 `codex/task56-server-common` 从当时的远端 main 独立建立。以 [路线图](../ROADMAP_STATUS.md) 的 10–18、27–32、44、45、47 身份及 [Task51 D1 合同](../../qa/aeris-release/d1-statements.test.mjs) 为边界。历史状态沿用原记录，Task26 仍为 CLOSED_WITH_OWNER_WAIVER。

## 预检与决定

| 检查对象 | 本轮复用 | 保留在原入口的约束 |
| --- | --- | --- |
| Pages HTTP | [server-http](../../functions/_lib/server-http.mjs) 复用 foundation 的 jsonResponse、apiError、enforceD1RateLimit。按声明顺序生成 Allow，保留 request_id 和多值响应头 | 网关分发顺序、跨域检查、CSP、Cookie、HEAD、SSR、下载与 Range、公共变更日志缓存和管理员私有缓存 |
| 输入 | 9 组 JSON 读取器共用声明长度和实际字节上限、空正文、类型检查与领域异常。Task11 保留句号，12/13/18 的零上限跳过读取，21 继续检查深度 | 25 空正文拒绝、31 trim、27/28/29/30 流式或独立限制、签名正文、文件上传、Task38 加密信封各自处理 |
| 身份 | [Task12](../../functions/_lib/task12-auth.mjs) 对已解析身份做公共拒绝映射，11/13/14 共用 owner 和 admin 检查 | 先判断公开访问及 14 可选令牌，保留 11 服务开关与异常转换。12/15/20 的撤销文案、touch、20 设备令牌、18 失败审计、22 访客和 27 二次认证不变。未缓存角色或会话 |
| 错误与语言 | 仅对入口已识别的领域异常输出原有 message_params。沿用 Task45 文案 | 支付 committed、16/21 嵌套 details、邮件 Retry-After、47 版本头与独立 scope、不同 401/403/428 及降级逻辑不变 |
| D1 | 在 [Task51 原模块](../../functions/_lib/d1-statements.mjs) 共享 prepare/bind。9 个服务或导入模块使用 guardedStatements，保留各自的缺失绑定错误、空参数 bind、原始 first、results 回退和 run 元数据 | 原 firstRow/allRows/runSql 保持零参数不 bind。未改 SQL、参数、batch 边界、Task27 atomic、CAS、收据、精确金额、账户过滤或额度条件。未将 11 的数组兼容及 32/47 的可选绑定并入强制绑定 |
| 限流与内部调用 | 13 个入口共用路由限额参数映射，scope 和 subject 由调用者提供 | 维持检查顺序、窗口、失败策略与重试头。27/29 的限流不可用拒绝、33 幂等认领和等待、DS 签名及回执、邮件投递、AI/TTS 超时、Telegram 拒绝重定向和重试不变，未加通用重试 |
| 异常与审计 | [server-log](../../functions/_lib/server-log.mjs) 只记录固定事件、已匹配的路由或类别、有限错误名/环境/分类和 UUID v4 请求号。去掉 21/48/50 原始错误文本。22 用模板，29 用动作名。25 诊断加载器同步更新注入点 | 客户传入的其他合法请求号仍原样回给客户端，但不出现在这些异常日志中。27 密码恢复只保留受限邮件诊断字段。18 持久化管理审计、31 遥测脱敏、47 调用审计保持专用合同 |
| Worker | 14、22、30 共用 [GET /health](../../cloudflare/maintenance-health.mjs)、no-store、nosniff 及异常日志 | 30 仅有效健康请求探测 schema。清理批次、waitUntil、邮件入站与 DS 通知 Worker 的独立协议、Task44 绑定与命令权限不变 |

### 可复核的数量

`node qa/task56/duplicates.mjs` 统计 functions 与 cloudflare 中全部 JS/MJS。逐行 trim、去空行，取连续 5 行，按不同文件计数，同一窗口在同一文件只算一次。窗口允许重叠，不能直接当作删除行数。

| 口径 | 基线 | Task56 |
| --- | ---: | ---: |
| 服务端源码文件 | 174 | 177 |
| 在多个文件出现的窗口种类 | 327 | 257 |
| 额外副本，按每类文件数减一求和 | 651 | 361 |
| 本次涉及的通用模块 | 3 | 6 |
| 9 个模块各自实现的 first/all/run | 27 | 0 |
| 相同的路由方法索引循环 | 12 | 1 |

模块口径仅包括原 cloudflare-foundation、task12-auth、d1-statements 及新增 server-http、server-log、maintenance-health。专用业务模块未计入。

## 合同与安全证据

Windows Node 24.18.1，Miniflare、隔离 D1/R2、合成身份、真实 Request/Response 和本地回环 HTTP。没有读取生产凭据、用户数据或调用真实支付、邮件及 Telegram。仅在原 GitHub Hosted 测试步骤增加两条命令，未新增 runner、服务或部署作业。

- `node qa/task56/compatibility.mjs` 在两版分别构造 PATCH。12 张静态路由表、147 个表内路径的 405、Allow、全部响应头及正文一致。表摘要 `75b2ee3b0201d4b1784593cffa1679a68b85d2c51e5217514cfc29cbac8aac3c`，回执摘要 `bc483736405d2aa89101bcff547e83233cf379b23cfd05cf8babd5f2280c2469`。此数不涵盖所有合法业务路径、动态下载或 v1。
- `node --test qa/aeris-release/d1-statements.test.mjs qa/task56/*.test.mjs` 共 23 项通过。覆盖 prepare/bind/执行失败、真假长度、UTF-8、空正文、过深对象、Cookie、翻译参数、跨域、匿名、管理员与所有者、并发同键异载荷 201/409、重放同 ID、账户隔离、事务失败回滚、撤销后两次 401、429 精确等待秒数、503 不自动重试、500 安全头和 Worker 健康探针。
- 基线回放 requests.test 的三组断言，身份与并发、限流两组通过。第三组的 503 正文正确，但合成异常名原样出现在日志中，隐私断言失败。新版三组均通过。首轮新夹具没有所有者，Task18 正确返回 503。保留该断言，再加入唯一合成所有者验证普通用户 403。
- 开发中原合同通过，含 foundation、Task11–18、20–22、25 诊断加载、27 安全、28 文件、29 备份、31 观察、32 会员成本、38 房间与文件、44 合同/维护/本地 workerd 传输、45 语言、47 开发者 API 和 50 主页。各轮运行时点不同。最后一次本地专项 23 项、方法回执、Pages 构建、Task11 API 与 cloud-only 检查均通过。PR 的固定提交 Hosted 结果与补充测试单列在 PR。
- 旧端依据 Task17/20/21/22 合同及 `node qa/finance-p04/contracts.mjs` 的模拟客户端。候选版 P04 全部 39 组通过，覆盖日元列表、预算、通知、原币单位确认及旧收据，保留 409 currency_client_upgrade_required。实体 Android、安装升级、真实支付、生产和 Hosted 登录验收不在本轮本地证据内。

## 本地性能

`qa/task56/benchmark.mjs` 单次查询取 Task13 schema 标记。响应计时从调用 GET /api/membership/plans 的 handler 至正文读取完成，包含 3 次 prepare，未包含 Request 构造、网络、Pages 中间件或限流写入。只在基准夹具关闭限流。每版每轮预热 10 次，随后各 100 次，最近秩分位，单位 ms。比较模式交替 AB/BA，使用同一进程、同一个隔离库。每次正文 3350 字节，SHA-256 `5f8d0b5aa6ff334223e296ccb6c9396fb0787d1965e0a15d0a117b19377e5d3e`。

| 轮次 | 旧查询 p50/p95 | 新查询 p50/p95 | 旧响应 p50/p95 | 新响应 p50/p95 |
| --- | ---: | ---: | ---: | ---: |
| 分开运行，开发中 | 76.45/86.70 | 86.42/109.10 | 229.92/245.92 | 263.08/296.69 |
| 交替 1 | 87.39/106.79 | 87.63/105.99 | 274.84/328.69 | 268.08/373.57 |
| 交替 2 | 84.51/103.69 | 81.58/101.31 | 247.82/312.08 | 246.76/292.43 |
| 交替 3 | 89.83/119.45 | 90.26/129.19 | 266.76/339.76 | 265.78/320.44 |

同机有其他隔离测试，分开运行较慢。交替测量中响应中位数接近，首轮新版响应 p95 增加 44.88 ms，另两轮下降。查询次数未增加，没有据此推断生产加速或排除尾延迟风险。

```powershell
New-Item -ItemType Directory -Force .wrangler/task56/bench-base
git archive --format=tar --output=.wrangler/task56/modules.tar 930d7ae8 -- functions/_lib js changelog.js
tar -xf .wrangler/task56/modules.tar -C .wrangler/task56/bench-base
node qa/task56/benchmark.mjs .wrangler/task56/bench-base
```

## Task58 集成

仅提交独立 Draft PR。保留主线配置、绑定、迁移、静态资源、版本和路线图。合入时核对 CI 测试行、Task25 诊断注入点、服务端入口和 Worker 相对导入，重跑专项测试及完整集成 CI。若回退，在集成分支整体撤回本 PR，并复测原合同，不涉及数据回滚。部署、生产冒烟与发布由 Task58 统一处理。Task65 依赖 Task58 验收，已有独立任务，未在此分支开始。
