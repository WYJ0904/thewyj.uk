# Task72 共享容量扩容与保护

依据 2026-12-15 开发书 Task67–72。此分支只供隔离联调。无生产账期、已批准的容量档位、计量流水、真实资金恢复或线上清理验收。没有内置套餐，不以付款到期日推导 Cloudflare 服务周期。Android 不变。

## 接线与依赖

1. 沿用 Task68 权威 DS 钱包和 Task69 resource.v1，既有收费、自动扣费、实付与赠额分账保持不变。先完成受控加密快照、隔离恢复、双站身份及逐户账本核对，再按协调分配执行 DS 0093、Aeris 0068 至 0071、DS 0094、Aeris 0072 和 DS 0095。DS 0095 新增按对象认领记录、版本和清理回执，依赖 0094。迁移与启用分开。现有未决预占不得消失。
2. 先核实 Task71 shared storage 可用、写入已排空、维护与旧淘汰已禁用、D1 和 R2 清单一致。Aeris TASK72_STORAGE 和 DS_TASK72_STORAGE 默认关闭。隔离联调均采用字符串 1。保护检查调用 storage.v1。已保存量超过授权立即禁止相关新增、修改和 AI 读取，保留本人导出、下载与删除。管理员仍有技术保护。知识库检索也暂时受限，避免向量查询发出供应商请求。
3. task72_cycles 只接收来自对应 Cloudflare 账户 R2 的真实服务起止毫秒、原始凭证 SHA256、核实时间与可信期限，左闭右开。冲突周期拒绝。task72_offers 由可信配置写入不可复用 code、kind、bytes 及 enabled。fixed 固定，once 单次，transfer 周期，metered 按量上界。禁止凭空写档位。接入者须验证来源和授权，当前支持经只读订阅接口核验导入，见 [联调验收](ACCEPTANCE.md)。缺少有效周期、定价、FX 或 Task72 收费开关时不能下单。
4. TASK72_BILLING 默认关闭。只允许同源账户在快传页面发起 POST /api/transfer/expansion，操作 quote、confirm、schedule、retain。用户不能传入主体、金额、计量证据和账期。容量按 Task69 已核实 R2 GB-month 价格、十进制 GB 和实际周期保留分数，固定和周期按二倍折算，首次与升级只计剩余时长和新增字节，最终按微元上取整一次。报价锁定起点，超过有效期须重新报价。下期切换或取消不冲销当期。只可保留本人有效非单次私有快传，不能展期公开链接或知识库文件。保留开关不覆盖下载次数、撤销与业务权限。已选择随套餐保留的私有原件在付费截止后预留 30 天，发生超额时延至保护截止后一天，持续超额时滚动延后，避免按到期整批删除。Task22 定时入口先核对保护和续费，原到期路径不会绕过未决任务及保护。
5. 另需 TASK72_METERING 为 1 才开放按量。仅在经核准的计量合同使用扩容二倍率、计量单位与本实现相容时启用。按上界预占后才授予限额，收期时从 task72_measurements 获取按订单核实的超出免费量的实际字节毫秒十进制整数字符串及证据摘要。缺证据或超过预占上界保持未决。账单和计量仍分开核对。0072 在开通、快传、房间、公开媒体、DS 签名库存和授权写入时，同一事务采集已存字节与其他授权的变化，排除预占。task72-meter.mjs 的 sealMeter 要求后台 verifiedIntervals 提供独立核实的完整分段、到期变化、基础权益及证据摘要。使用整数计算字节毫秒，拒绝缺段、越界、重复冲突和样本漂移。尚无生产核实来源，不接受用户提交记录。
6. 维护入口 functions/_lib/task72-maintenance.mjs 的 renewalPage 与 protectionPage 仅供可信后台调用，依次传入 {db,env} 和上一页 after，直到 after 为 null。监控 blocked 并逐项处理。计划版本和未决操作互斥，账本结算成功后在同一次 SQL 更新中写入授权与计划。未决只按原操作号查询和重放。停止扣款后仍须对账。复用 Task22 定时入口，TASK72_MAINTENANCE 默认关闭，按 task72_checkpoint 持久游标逐页推进。保护时钟从首次确认超限开始，不倒推，漏扫会延迟清理。权威事件记录与连续超额校验尚需在生产前接入。

## 清理安全边界

TASK72_CLEANUP 默认关闭。cleanupStep 要求调用方提供真实冻结锁、完整清单、连续超额证明、所有权校验、删除与独立回执。30×24 小时内不得处理。无在途上传时按单文件字节降序，再按可信创建时间降序及稳定键排序。每次只派发一个完整文件，重算后决定是否继续。回执丢失先核验原任务，不得连删。恢复容量后不得继续旧批次。在 withFrozenInventory 的受控范围内用 task72-objects.mjs 的 storageCleanupPorts 提供 deleteOwned 和 verifyReceipt。Aeris 逐文件撤销快传授权、保留同分享其他文件，清空指定房间附件消息，撤回媒体及封面引用，移除知识库文档、分块、FTS 和向量。DS_TASK72_CLEANUP 和 DS_TASK72_STORAGE 默认关闭，DS 0095 的 cleanupSharedObject 和 sharedCleanupReceipt 作为 dsRemove 和 dsReceipt 接口，覆盖资料库分片、渲染副本、历史原件及旧记录。两站核对首次捕获的 R2 版本，检测到替换即停。已撤销逻辑引用的任务仅核销其原清单，不补发新删除。

生产前必须提供可信的跨站冻结和排空机制、连续超额证据、完整库存与创建时间、经鉴权的双站维护通道及 purgeDerived 和 verifyDerived 的真实缓存、缩略图及外部副本回执。重复调用需幂等，任意一步不明均保留未决。可信联合后台可循环调用 cleanupPage，每页最多五户，每户最多五次，每个文件前重新冻结、校验与计量。直到 after 为空，blocked 非零需核查未决后再启动下一轮。缺少可信冻结适配器则拒绝执行。只有合成夹具接入清理，无公开清理入口和生产清理调度。暂停新派发后核清未决，保留旧订单、授权、账表、映射和撤销记录，禁止用旧备份覆盖新写入。

## 本地复验

在 PowerShell 中设置 TASK67_AERIS、TASK68_AERIS 为当前 Aeris 绝对路径，TASK68_DS、TASK69_DS、TASK71_DS 为对应 DS 路径。执行 node --test --test-concurrency=1 qa/task72-renewals.mjs qa/task72-period.mjs qa/task72-objects.mjs qa/task71-storage.mjs qa/task71-migration.mjs local-backend/test_task69_billing.mjs local-backend/test_task69_joint.mjs。执行 node qa/task72-browser.mjs，实际本地登录后进入快传，检查中英日、390 和 1366 宽度、超额提示及缺少可信账期时无报价。截图保留在 .wrangler/task72。DS 验证见其 docs/task72/PROTECTION.md。全部为合成账户、隔离 D1/R2 或模拟凭据，无真实支付或删除。
