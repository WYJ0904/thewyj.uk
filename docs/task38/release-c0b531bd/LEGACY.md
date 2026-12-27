# 停止旧通信写入与历史副本处置

**仅供审批。未在生产停写、扫描内容、导出、删除、恢复或改变保留策略。** 本次确认的生产 Pages 指针仍为 `130a240d`，未启用 V2。历史架构支持持久化，不能把候选里的 426 当作生产已停写，也不能由表存在推断当前留存数量。

## 一、停写顺序

| 顺序 | 操作负责人 | 待批准操作及放行证据 |
|---|---|---|
| 1 范围冻结 | 产品、数据、运维 | 列出域名、旧部署可访问地址、Preview、旧 Python 服务、临时工具、客户端版本、管理导入、后台重试、同步和恢复任务。确认处置范围、责任人和保留例外。固定时间基准，禁止制作新的通信副本作为“回滚备份” |
| 2 阻断新写 | 入口与应用负责人 | 在任何新版本开放之前，对下表的旧路径设置明确拒绝，停止上传、续传、发布与导入。保持新 live 准入关闭。拦截既有 URL 别名和绕过默认入口的旧部署，限制错误页、WAF 和代理的请求体记录。不得停用全站共用的会员、支付或文件服务 |
| 3 排空 | 运行负责人 | 拒绝新票、暂停相关消息写队列，核对已有上传会话、在途请求、分片提交、旧客户端回放、Service Worker 和旧部署直达路径。必要时等现有会话失效；关开关不等同于现存 WSS 全部关断。需观察未完成数量、写入计数与实际最长租约/重试周期 |
| 4 证明 | QA、数据负责人 | 先在独立合成环境模拟旧版、丢应答、重试、实例重建。真实环境只在另获许可后作不带内容的状态核验及聚合读回。对照停写前、在途排空后、跨最长重试周期和定时任务后的记录。任何新增、异常范围变化或无法解释的差异均保持关闭 |
| 5 隔离存量 | 数据负责人 | 对依赖、备份持有方、最长保留期和恢复操作建账。禁止原数据进入新通信服务。清理器本身可能发生删除，不在未授权时主动调用。没有核实用途或存在保留义务的记录只限权隔离，注明例外、到期与复审时间 |
| 6 另行处置 | 数据所有者明确批准后 | 确认具体环境、数据类别、数量上限、时间范围、删除窗口、对账人及不可逆后果。先做无内容的合成演练，批准后按小批次核对。生产发布确认不能自动授权历史删除 |
| 7 关账 | 独立复核人 | 逐项收齐源表、对象、分片、缓存、备份、日志、导入和恢复隔离证据。运营系统保留非敏感计数与签收，任何未到期或未举证副本标记为未验收；不得发布“历史已全部擦除” |

## 二、接口与产品边界

- HTTP 旧入口集共 15 项。POST `/api/temporary/room`、`/api/temporary/clipboard`、`/api/share/clipboard/read`、`/api/share/room/read`、`/api/share/room/post`，以及 `/api/temporary/room/` 下的 create、join、sync、send、file、part、publish、download、report、manage。part 使用 PUT，其余 POST。目标响应 426 与 `room_upgrade_required`，即使旧数据库没有 0055 也应阻断。旧剪贴板读可触发阅后删除，同样阻断。
- `/api/temporary/room/live` 是新版独立通道，不在上述集合中。发布前禁止开启。历史 `/api/temporary/room/clear` 是有权限的破坏性操作，不作为验证手段。停写审批需单列是否临时限制清空、自动过期、隐私清理、定时留存与历史回滚操作，不擅自改写既有合规任务。
- Task14 管理导入必须拒绝 room、room_messages 和 clipboard；不得放开旧 Python 服务、迁移脚本或历史回放器。禁止将旧消息转存为普通临时文本、云剪贴板、文件分享、邮件或客服附件。
- **排除** Task36 账户云剪贴板、Task22 普通网盘、常规临时文本/二维码和文件、会员、订单、支付、账户安全记录。不做整个数据库、表、桶或前缀的无差别处置。

## 三、存量盘点与依赖

| 类别 | 核对位置 | 关键防误删边界 |
|---|---|---|
| 明文旧房间和临时剪贴板 | 0007 的 task14_shares 仅限 room / clipboard、task14_room_messages；旧 SQLite 的 temporary_rooms、temporary_room_messages、temporary_clipboards | 不抽查正文、口令或可识别链接，不影响其他 share_type |
| 加密房间 | 0055 的 task38_rooms、task38_members、task38_messages、task38_revoked_invites、task38_reports，以及 0076 的 task76_rooms | 区分活跃、关闭、已过期、空密文去重标志。房间关闭或删除可能级联清除成员、报告、试用关系并改变附件状态 |
| 附件 | 0056 的 task38_files、task38_file_parts，以及 R2 精确环境下的 `room-files/v1/<environment>/`。核对未完成多段上传、已完成对象、孤儿、待清、重试失败、未知分配 | 不能仅凭前缀删除。先在受控边界内建立行、对象和上传会话对应，保留关联直至处理结果确认。upload_id 为 NULL 可能仍有未确认分配；达到八次重试的记录需人工复核。禁止把完整键、上传 ID、文件名或内容写入工单 |
| 幂等与导入 | 0050 的 task33_idempotency_records 仅限 share_room_post 与 temporary_clipboard；核对旧导入状态、离线待发箱和备份重放入口 | 0055 的历史回执最小化不能证明备份已消失。0053 针对 task36_clipboard_create，不得混入本次处置 |
| 计量 | 0071 的 chat 存储视图与 0072 的 task72_meter_task38_files 系列触发器 | 附件状态、归属、到期、删除可触发计量样本。计量期内需专人逐批比对会员权益、配额、用量和账单，不改触发器，不手工回填支付或计量记录 |
| 历史副本 | D1 Time Travel、人工快照、独立 Task75 备份、R2/Drive、旧源库、备份暂存、恢复演练、HTTP 缓存、日志、追踪、队列、转储及第三方托管 | 先确认是否包含相关数据。无法立即清除的不可变备份隔离到期，记录实际最迟可恢复日；恢复时必须先在隔离区排除通信数据并重新应用撤销与处置清单，禁止旧写端和存量重新上线 |
| 端点 | 旧版 IndexedDB 密钥、草稿、待发消息、OPFS、下载文件、二维码和 OS 剪贴板 | 提供用户自主清除说明。服务器无法远程收回收件方已保存的副本，不能擅自操作手机或浏览器资料 |

### 只读汇总样例

只在本地 **合成 D1** 验证以下 16 个字段可查询。正式环境需先按授权确认迁移和表结构，评估 COUNT 的读成本，表缺失记为未知，不能以零代替。查询只返回数量，非空密文条件用于区分去重空行。没有在生产执行此查询。

```sql
SELECT
  (SELECT COUNT(*) FROM task14_shares WHERE share_type='room') AS legacy_rooms,
  (SELECT COUNT(*) FROM task14_shares WHERE share_type='clipboard') AS temporary_clips,
  (SELECT COUNT(*) FROM task14_room_messages) AS legacy_messages,
  (SELECT COUNT(*) FROM task33_idempotency_records WHERE scope='share_room_post') AS post_receipts,
  (SELECT COUNT(*) FROM task33_idempotency_records WHERE scope='temporary_clipboard') AS clip_receipts,
  (SELECT COUNT(*) FROM task38_rooms) AS rooms,
  (SELECT COUNT(*) FROM task38_members) AS members,
  (SELECT COUNT(*) FROM task38_messages) AS message_rows,
  (SELECT COUNT(*) FROM task38_messages WHERE ciphertext<>'') AS nonempty_envelopes,
  (SELECT COUNT(*) FROM task38_reports) AS reports,
  (SELECT COUNT(*) FROM task38_revoked_invites) AS revoked_invites,
  (SELECT COUNT(*) FROM task76_rooms) AS trial_rooms,
  (SELECT COUNT(*) FROM task38_files) AS file_rows,
  (SELECT COUNT(*) FROM task38_files WHERE state IN ('allocating','uploading','ready')) AS unfinished,
  (SELECT COUNT(*) FROM task38_files WHERE state='purge' AND attempts>=8) AS manual_review,
  (SELECT COUNT(*) FROM task38_file_parts) AS parts;
```

聚合数量不变不能排除一次写入后又删除。还需校验调用路径、写计数、后台任务、对象版本与历史保留机制。只允许保存批次号、时间、环境别名、类别、计数、结果和审核签收，不附消息摘要、完整哈希、令牌、截图或用户标识。

## 四、停止与回退

任何范围不符、真实用户数据进入测试、意外计量变化、写入计数增加、清理任务失联或证据不足，立即停止后续步骤并维持停写。已授权执行的不可逆清理不能靠恢复旧通信内容回滚。服务故障只能回退至已验证的同协议版本，或保持入口关闭；不得回滚到允许持久化的旧通信流程。
