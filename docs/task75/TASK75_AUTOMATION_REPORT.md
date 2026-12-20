# Task75 — 双站自动备份与灾难恢复工程补全报告

**日期**：2026-12-21（UTC+8）
**分支**：双仓独立分支 `antigravity/task75-automation`
**基线 SHA**：
- Aeris (`WYJ0904/thewyj.uk`): `origin/codex/v70-1216-growth-review` @ `0321d932e700b9dbd1ed66bb66023ed0c3b3af5b`（迁移 `0001`–`0086`，81 个编号文件）
- DS (`WYJ0904/ds.thewyj.uk`): `origin/codex/joint-task72-75-20261219` @ `106f88239c12c4cbc68e655e170222902c81f2e6`（迁移 `0001`–`0097`，97 个编号文件）

**协调说明**：
- Task74 尚未并入上述联合基线，其后端在独立分支 `antigravity/task74-admin-backend` / `codex/task74-admin-console` 上。
- 本轮 **未新增任何 D1 迁移**，未占用 Task74 预留编号 `0087`（Aeris）或 `0098`（DS）。
- 本轮 **未修改** UI、CSS、HTML、前端 JS、动效、Android 原生代码或 Task74 既有后端实现。
- 复用并保留全部既有 Task75 成果（`run.py`、`vault.py`、`bundle.py`、`replicate.py`、`policy.py`、`health.py`、`finance_chain.py`、`finance_store.py`、`finance_journal.py`、#289 灾备增量及 DS `ledger.py`）。

## 一、逐项需求完成矩阵

| 需求项 | 已实现 | 已验收（隔离/CI） | 外部条件受限 | 正式启用 | 实现文件与说明 |
|---|---|---|---|---|---|
| 1. 自动备份调度 | 是 | 是（单元测试 + 模板干跑） | 是（需值班主机/VPS 授权启用） | 否（默认关闭） | `scripts/task75/scheduler.py`、`ops/task75/aeris-task75-schedule.json`、`ops/task75/systemd/*`、`ops/task75/windows/register-tasks.ps1`。支持每日全量、每小时财务增量、每两周隔离演练、高风险前强制说明备份、互斥锁、租约崩溃恢复、超时、指数退避重试及断点 `resume_ref`。 |
| 2. 双云备份自动化 | 是 | 是（模拟双存储差异/修复/冲突拒写） | 是（Drive 缺无人值守凭据） | 否（仅手工/受控 R2） | `scripts/task75/dual_cloud.py`。继续使用 `aeris-task51-private-evidence-archive/task75/v2/` 与私有 Drive 目录；实现双端独立 SHA-256 与 `.complete` 校验、差异识别、仅补缺失对象修复（拒绝覆盖冲突）、游标保护及 Drive 无人值守授权诊断。 |
| 3. 保留策略及自动清理 | 是 | 是（合成对象真实删除 + 中断续跑） | 否 | 否（`T75_ENABLE_AUTO_CLEANUP=false`） | `scripts/task75/cleanup.py`。30 天普通/180 天财务、共享对象保护、事故冻结、墓碑/撤权/必要交易元数据保护、TOCTOU 摘要复核、`cleanup.sqlite` 幂等回执与失败续跑、脱敏审计。 |
| 4. 财务增量及恢复完整性 | 是 | 是（Aeris + DS 合成与重建测试） | 否 | 否（待联合窗口挂载） | Aeris `scripts/task75/finance_integrity.py` + DS `scripts/task75/ledger.py` (`verify_reconstruction`)。覆盖订单、实付/赠额、预占、`unknown` 资金状态保留、Task32/Task77 退款及 `ds_wallet_invite_deliveries` 回执、身份映射、签名收款凭证、增量顺序/缺段/重复事件及防复活（墓碑/撤权分享/过期赠额）。 |
| 5. 独立恢复及密钥管理 | 是 | 是（轮换/错钥/损坏/权限/清单） | 是（异机独立托管未实证） | 否 | `scripts/task75/key_manager.py`。兼容 Windows DPAPI（`pwsh`/`powershell.exe`）与 POSIX `0700`/`0600` 密钥文件，提供代号注册、安全轮换、退旧保留、错钥与篡改检测及无明文恢复材料清单。 |
| 6. 告警及 Task74 对接 | 是 | 是（遥测合同/脱敏/未配置诚实返回） | 是（缺 Telegram/邮件生产凭据） | 否（未挂接 UI） | `scripts/task75/alerts.py` + `docs/task75/TASK74_INTEGRATION_CONTRACT.md`。输出最近成功备份时间、R2/Drive 独立状态、财务增量、覆盖与动态迁移头、恢复耗时、演练结果、异常枚举、脱敏 JSON/CSV/Markdown 导出及三渠道投递器（缺凭据诚实返回 `skipped_unconfigured`）。 |
| 7. 完整恢复工具链 | 是 | 是（端到端合成恢复 + 动态回滚迁移） | 是（生产提升仅交 Codex） | 否（固定 `promotion=false`） | `scripts/task75/restore_pipeline.py` + `scripts/task75/schema_registry.py` + `scripts/task75/ops_cli.py`。不硬编码旧迁移数量，动态读取最新联合候选顺序迁移并在内存副本回滚演练。 |

## 二、Google Drive 无人值守授权核查缺口

- 当前环境插件账户（`gdrive`）仅以交互式 OAuth 连接到 `wyj20090904@gmail.com`（`drive.file` / `drive`）。
- **严格遵守安全边界**：本轮未读取、未导出、未复用任何插件内部令牌，未扩大账户权限。
- 实际执行 `py -3 -B scripts/task75/ops_cli.py drive-auth` 返回：
  - `status: "MISSING_FOLDER"` / 注入 `T75_DRIVE_FOLDER` 后返回 `MISSING_UNATTENDED_CREDENTIALS`。
- 启用无人值守 Drive 自动化前，须由账户所有者通过官方途径注入：
  1. `T75_DRIVE_FOLDER`（独占私有目录 ID，拒绝共享/同名歧义）
  2. `T75_DRIVE_CREDENTIALS_FILE`（受控 Service Account 或仅含 `drive.file`/`drive` 范围的 OAuth Refresh JSON）或由外部授权代理在进程内注入短期 `T75_DRIVE_TOKEN`。

## 三、配置与调度合同

见 `ops/task75/aeris-task75-schedule.json`：
- `enabled: false`（默认关闭）
- `autoCleanupEnabled: false`（正式自动清理关闭）
- `promotionAllowed: false`（禁止自动写回生产）
- `daily_full`：每日 `03:00 Asia/Shanghai`（超时 1800s，最多 3 次）
- `hourly_finance`：每小时 `:05 UTC`（超时 300s，最多 3 次）
- `biweekly_drill`：每月 1、15 日 `04:00 Asia/Shanghai`（超时 900s，最多 2 次）
- `pre_risk_backup`：人工触发，必须提供 `--reason`（超时 1800s，最多 3 次）
- 模板：`ops/task75/systemd/*.{service,timer}`（VPS）与 `ops/task75/windows/register-tasks.ps1`（默认 dry-run，带 `-Apply` 在缺授权时明确拒绝自动注册）。

## 四、本机验证实测摘要（全部串行）

- Aeris `py -3 -B -m unittest discover -s scripts/task75 -p "test_*.py" -v`：**46/46 PASS**（3.029s，包含既有 34 项 + 新增 12 项自动化测试）
- DS `py -3 -B scripts/task75/test_ledger.py`：**3/3 PASS**（0.008s，含既有 2 项 + 新增 `test_reconstruction_and_anti_resurrection`）
- Aeris `py -3 -B -m compileall -q scripts/task75`：**PASS**
- Aeris `ops_cli.py task74-export --ds <ds> --format json`：**PASS**（真实读取本机 `audit.jsonl` 只读生成脱敏摘要：Aeris 81 迁移至 `0086_task77_invite_events.sql`、DS 97 迁移至 `0097_ds_invite_refund_delivery.sql`、`pairDigest` `625a061e70e49400b3ff5d2f68d07974846c96a3cec1bdfc0c1e86441be64f7a`，`R2` `VERIFIED`，`Drive` 诚实报告 `MISSING_FOLDER`，`promotion: false`）
- `ops/task75/windows/register-tasks.ps1` dry-run：**PASS**（未创建或启用任何计划任务）

## 五、未启用事项与交接清单

1. **正式自动调度未启用**：等待 owners 确认值班主机/VPS 与无人值守 Drive 凭据后启用。
2. **正式自动清理未启用**：保持 `T75_ENABLE_AUTO_CLEANUP=false`，待真实云端目录复核及单独批准后放行。
3. **外部告警投递未启用**：待配置 `TASK44_TELEGRAM_BOT_TOKEN`、`TASK75_ALERT_TELEGRAM_CHAT_ID` 及邮件发送绑定。
4. **异机密钥托管未实证**：当前 DPAPI 密钥绑定原 Windows 用户；上线前需独立保管人确认跨机恢复。
5. **生产提升与业务回切**：工具链固定 `promotion=false`，由 Codex 联合执行并验收。
6. **UI 接入**：由 Codex 参照 `docs/task75/TASK74_INTEGRATION_CONTRACT.md` 完成管理后台界面。

## 六、Aeris Resource Guard 资源与清理报告

- **主要重型任务**：无 Chromium/Playwright/Miniflare/Wrangler 本地栈启动；仅串行执行 Python `unittest`（Aeris 46 项、DS 3 项）、`compileall`、`ops_cli.py` 只读导出与 PowerShell dry-run。
- **并发状态**：严格串行，无并发重型任务。
- **进程与后台任务清理**：无残留后台任务或子进程（命令均为短时同步退出）。
- **性能指标声明**：未虚构或估算任何未测量的 CPU/内存数据。
