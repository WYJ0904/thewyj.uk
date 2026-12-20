# Task75 双站运维备份与恢复

运维脚本位于 scripts/task75，独立于用户侧 Task29、Pages、Android 和已有 scripts/task75-offline 合成工具。无路由、支付、后台按钮或定时器自动上线。总协调负责联合验收、启用和资金切换。离线恢复程序没有写回生产的入口。

## 已验证的范围

2026-12-19 北京时间 23:44:37 至 23:44:56，Aeris 0067 和 DS 0092 各自的 D1 Time Travel 书签在两库联合读取前后相等。第一次不稳定的采集被排除。书签保留于密文中。此检查证明采集窗口内未观察到书签推进，不能替代跨服务的资金写入冻结。两库通过 Wrangler 登录后直接读取 D1 raw，避免 SQL 明文文件及 D1 导出的临时对象。仅对明确的生产库名和仓库 UUID 工作。

- 两端分别下载并校验 SHA-256、双层 AES-256-GCM 认证、批准的结构摘要、DDL、逐行、rowid、生成列、BLOB、sqlite_sequence、FTS5 完整性、外键和 SQLite integrity_check。排除 _cf_KV、内部统计及重建的 FTS 影子表。恢复数据库只存在于新建内存连接，临时表和日志使用内存。禁止使用转储、调试追踪或命令回显抓取数据。未对主机分页、崩溃转储策略做独立取证。
- 独立资金表副本与完整快照逐项交叉核对。DS 逐主体重算实付、赠额、可用及预占，联查收款凭证与分录、合户状态、审核结果和 Aeris 活跃身份。未明预占原样保留。没有将用户资金记录、真实 ID、书签、Drive 文件 ID 或下载链接放进 Git。
- 最终版本每站存储 14,270,982 字节，含 86 字节完成标记。复用前版 4,340,095 字节文件包，每站新增 9,930,887 字节。早期版本仅用于取证。含早期版本，两目的地各 30,937,296 字节，未计服务商元数据。最终 24 个对象共 8,368,568 字节。按 R2 key、ETag、修改时间、尺寸复用密文包，变更时重读并复核元数据。恢复逐对象核对 SHA-256。覆盖有效分享、知识原件与 D1 索引、资料库、付款凭证、人工核验记录及收款码。收款码只作隔离证据，禁止恢复为付款指令。DS 加密分片核对密文与分片总长，应用解密和外部向量服务未验。仓库配置与锁文件随包加密，云端运行时密钥另管。未完成上传、已删除对象和临时分片不作为有效文件恢复。
- 以发起故障演练时与源快照起点的差为 RPO 样本。R2 132.1 秒，Drive 约 122 秒。完成标记后从读取到隔离校验完成的 RTO，R2 15.806 秒，Drive 约 27 秒，后者包含连接器下载时间。未测业务恢复上线时间，样本不能代表持续 SLA。另一次 R2 CLI 演练耗时 14.651 秒。
- 使用 candidate.py 读取固定 Git 对象，只在恢复副本内对 DS 0093、Aeris 0068 和 0069 做回滚式事务演练，五项对账、逐户余额、原订单 rowid、收款凭证、审核、预占和流水一致。实际生产未迁移。主线以后新增的 0070–0073、0094–0096 未在真实副本演练。未找到 Aeris_Final_Roadmap_Task51-84_2026-12-15.txt，依据任务说明、Task29、DS Task04 及 67–73 候选合同实施。

## 环境和命令

Windows 当前用户，PowerShell 7、Node 24、Wrangler、Python 3.15（含 FTS5 trigram）。按 thewyj.uk 与 ds.theewyj 同级检出双仓，DS 配套 f1a6f81adf81d5173565231efcade5bcbeaf3959。使用项目 npm ci 安装 Wrangler，或将 T75_WRANGLER 指向已审核的本地 wrangler/bin/wrangler.js。不要把生产令牌放入参数。唯一新增 Python 运行依赖 cryptography 使用维护中的 AESGCM 接口，未手写密码算法。

```powershell
py -3 -m pip install --only-binary=:all: -r scripts/task75/requirements.txt
py -3 -B scripts/task75/test_recovery.py
py -3 -B ../ds.theewyj/scripts/task75/test_ledger.py
```

仅在指定值班账户首次创建密钥时使用 init。当前已初始化。DPAPI CurrentUser 封装的两把独立密钥在 %APPDATA%/AerisRecoveryKeys，密文在 %LOCALAPPDATA%/AerisVault。密钥不得复制到任一备份目录。T75_KEY_GENERATION 默认为 1，轮换时在新编号下 init，执行完整双端备份并回读，保留旧编号直至其全部保留义务终止。恢复时指定原编号，缺密钥不会自动创建。旧版单层本地包可用 legacy 加其摘要复查。当前仍依赖这个 Windows 用户和主机，未证明异机密钥托管。上线前须由独立保管人确认跨机恢复与应用密钥恢复。

```powershell
py -3 -B scripts/task75/run.py daily
py -3 -B scripts/task75/run.py resume $RootHash --store Drive
py -3 -B scripts/task75/run.py drill $RootHash --store R2
py -3 -B scripts/task75/run.py drill $RootHash --store Drive
py -3 -B scripts/task75/run.py compare $RootHash
py -3 -B scripts/task75/candidate.py $RootHash $JointDirectory
py -3 -B scripts/task75/run.py plan
```

RootHash 必须取自独立可信回执，不能只信同桶文件名。JointDirectory 包含 aeris 和 ds 两仓及指定提交。按日运行建议为北京时间 03:00 单实例。资金切换前另取一次，勿与自动任务重叠。上线后由现有调度器使用同一受控用户运行 daily，外部授权代理在进程内注入 T75_DRIVE_FOLDER 和短期 T75_DRIVE_TOKEN。禁止把令牌写进任务定义。Drive 须是当前用户独占文件夹，拒绝共享、同名歧义和分页不完整。R2 仅用明确获批的私有证据桶 task75/v2/，检查公开域和生命周期。Drive 实测通过已连接插件上传及回读，本地 REST 无人值守路径缺可续期的凭据，未启用。不得从插件提取凭据。

daily 发现双库书签变化时最多重试三轮。各端独立按摘要上传、回读演练，再写完成标记。中断后使用 READY 事件中的摘要 resume，已有对象必须逐字节相同。无标记不恢复。按包重试，单个大包不做字节级断点。当前单对象读取上限 128 MiB，充值前缀达到 1000 项、结构未经审核、原始整数超过安全精度、关联缺失或旧分享类型未支持时中止。新迁移先用受信任 SQL 在隔离环境逐项审查，确认结构、资金、文件与墓碑合同后再扩展 verify.APPROVED，禁止直接信任新包中的摘要。

审计见本机保险库 audit.jsonl，失败另写 alerts.jsonl 并非零退出。只含阶段、摘要、时间、体积、错误类别和目的地状态。私有外部告警投递尚未配置。值班者需核对两个 VERIFIED、最近演练和超过 24 小时无成功版本的情况。plan 需独立批准的 holds.json 字符串数组，按普通快照与文件 30 天、独立资金包 180 天、双端已验证后继、事故冻结及共享对象引用计算候选。仅输出计划；实际清理需总协调单独批准，重新核对完整云端目录及引用，不能按对象年龄直接删除。未删除真实历史备份。资金包由已认证的根清单单独标识。清理前还需确保资金索引在普通根退出后仍可独立认证和定位，实测恢复并审查每张表的最小留存字段。

## 灾难演练和正式恢复隔离

1. 先停止新支付、派发、自动扣费、会员续费与跨站写入。保存最新书签、未决请求、签名核销证据、账本和冻结后流水。若正处于失联状态，保持只读，先取得独立的最新交易与删除记录。
2. 分别 drill，只验证内存副本。compare 额外读取最新两库，拒绝过时状态、被注销主体、Task73 墓碑、未封存 pin、删除、过期、授权变化、付款变更或资金差异。任何结果均禁止自动提升。真实较早版本在会话和注销队列变化后被拒绝，资金表仍一致。
3. 恢复隔离副本后先按业务键核对全部备份后合法交易，保留新账本、付款凭证和追加式恢复审计。重复、缺失或未明结果交人工复核。禁止用快照覆盖现有资金库。核对 Task72 generation、对象版本和清理回执，使用 Task73 stageRestoredClosures、verifyRestoredSubjects 及 DS 删除回执。清除过期授权，重新认证，不派发旧支付意图。缺最新证据时继续隔离。此工具不提供生产提升或补账接口。
4. 由 Astra 独立确认并留存冻结、增量、回滚、密钥、负责人与时间记录。Time Travel 仅作整库应急能力，无法自动保留书签后的交易。未经单独审批不得执行。

参考 [D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/)、[R2 访问控制](https://developers.cloudflare.com/r2/buckets/public-buckets/)、[Drive 上传](https://developers.google.com/workspace/drive/api/guides/manage-uploads)、[Drive appDataFolder](https://developers.google.com/workspace/drive/api/guides/appdata)。[Restic](https://github.com/restic/restic) 为 BSD-2-Clause，[rclone](https://github.com/rclone/rclone) 为 MIT。两者可用于 Windows，但本机未安装，不直接承担 D1 书签和跨站账本检查。仅借鉴去重、分离存储和回读校验方式，无源码移植。

### 双端成功游标与并发

Windows 运维命令以保险库内 operator.lock 的首字节互斥，进程退出释放。READY 表示本地演练成功，单端 VERIFIED 只对应一个目的地。仅同次 daily 或不带 --store 的 resume 在两端均回读成功后才原子更新 verified-代号。重试使用 READY 的原摘要，较早恢复点不能倒退游标。历史 latest-* 仅为本地记录，不自动升级，首次未找到新游标会重新收集文件。断电或替换失败后仍按同一摘要重试。时间排序以已认证快照中的采集时间为准，不能证明时钟本身正确。未启用定时任务或自动清理。

### 资金包版本

历史根未带 finance_version 时仍按原版比对，不改已有密文或摘要。新增根使用 3，单独纳入 Task32 退款记录的订单、会员、主体、金额、币种、操作人 ID 和时间，排除该表的自由文本原因和用户名。compare 新旧数据库时同时核对退款。旧根缺此资金子表时只能从完整快照核对。恢复工具必须和根的格式匹配，历史工具不能用于新版。合成非零退款及旧根回读已测，真实历史样本的退款表为空，未验真实非零退款。

### 只读健康摘要（Task75-D）

在 Windows 运维账户执行 `py -3 -B scripts/task75/health.py`。仅读取本地 audit.jsonl，输出允许字段中的聚合时间、最近尝试、目的地存储字节数、上次隔离恢复及其耗时。入口不取密钥、不读业务明文、不联网、不推进游标。时间均为 Unix 秒。未观察到显示 null，绝不补零。普通副本按采集时间满 24 小时提示复核，两端同一恢复点的隔离演练按较早回执满 14 天提示复核。不同根不能拼成同一次演练。单端回读、READY 或 ISOLATED 均不能替代两端 VERIFIED。

RECORDED 表示本地日志条件满足。REVIEW 表示缺回执、需复查失败或到期，UNKNOWN 表示日志缺失、损坏或时间异常。后两者退出码 1。所有状态均固定 promotion=false，日志无法证明外部传输、密文目前仍存在、已完成应用回切或真实账款守恒。使用其他受控渠道保存的回执须单独核验，不能手工修改审计文件冒充双云成功。本地摘要尚未接入运维中心，未启用告警或定时清理。

### 计划生成与后继回执

健康摘要和保留计划共用审计解析。每个恢复点的 R2、Drive 分别取最近一次尝试。同一时间存在冲突时失败优先，仅该目的地严格更新的 VERIFIED 能恢复其资格。任一端未解决失败时保留对应根和引用，不能用失败的后继放行旧副本。仅有隔离演练的恢复点也需保护。计划对照解密根的实际采集时间，回执冲突时停止。plan 始终只输出候选，不能据此直接删除。

本地合成回归覆盖双端通过后单端失败、乱序及同时间戳、另一端重试、同端恢复、旧根失败、采集时间不一致及仅演练的记录。无远程调用、实际清理或生产恢复。

### 资金小时增量与独立索引（隔离组件）

scripts/task75/finance_chain.py 复用现有密封、解封、摘要和结构白名单。start_chain 接受已固定的全量根及其第 3 版资金包，验证两库并复算财务投影，返回加密索引。后续回放只需资金基准包、索引、顺序增量、独立保管的可信末端摘要及对应密钥，不需保留全量用户文件。历史第 2 版根继续用原工具，不能推定其具有新版退款证据。

next_segment 从相邻 UTC 小时的一致双库采集产生变化表的完整替换，记录双端书签、前一密文摘要、时间、结构与投影摘要。无变动也产生记录。最多连续 24 段后需新基准。verify_chain 只输出采集时间、段数和禁止提升状态。缺段、尾部缺失、基准丢失、乱序、时钟重叠、结构变化、书签不动但财务改变、历史分录改写或摘要不符时中止。小时槽连续不保证相邻采集恰好相差 3600 秒，也不能还原同一小时内一度发生又被撤销的变化。

保留策略调用方必须收集全部受保护链的 protected_objects 并集作为 retention 的 finance_dependencies。该集合单独保护资金依赖，不延长无关文件期限，事故 holds 仍按原约束保护。依赖不能核实则不得清理。

目前只有隔离组件和合成试验，未接入 run.py 的实际采集、持久化、调度、双端复制、失败恢复、外部末端托管和真实清理。未扩展生产白名单，不启用小时备份。test_finance_chain.py 使用合成表并替换整库验证器以单测增量逻辑，未证明真实 D1 恢复、所有金融字段最小化或可上线。运行 py -3 -B -m unittest test_finance_chain test_recovery test_health。
