# Task75 — 双站灾难恢复可执行运行手册

> **安全红线**：本手册及 `scripts/task75/` 工具链**不包含**自动写回生产数据库入口，所有验证与演练均固定 `promotion: false`。生产提升、业务切换及正式自动清理须由 Codex 与所有者联合批准执行。

## 一、日常只读巡检

```powershell
# 1. R2 私有桶策略与 Drive 无人值守授权状态检查
py -3 -B scripts/task75/ops_cli.py r2-config
py -3 -B scripts/task75/ops_cli.py drive-auth

# 2. 动态双仓迁移清单（不硬编码旧版数量）
py -3 -B scripts/task75/ops_cli.py schema-manifest --ds ../ds.theewyj

# 3. Task74 脱敏运行遥测与告警事件导出
py -3 -B scripts/task75/ops_cli.py task74-export --ds ../ds.theewyj --format json
py -3 -B scripts/task75/ops_cli.py task74-export --ds ../ds.theewyj --events
py -3 -B scripts/task75/ops_cli.py task74-export --ds ../ds.theewyj --format markdown

# 4. 调度器状态与密钥元数据检查（不含明文密钥）
py -3 -B scripts/task75/ops_cli.py scheduler-status
py -3 -B scripts/task75/ops_cli.py key-status
```

## 二、高风险变更/资金切换前额外备份

1. 确认无重叠定时备份在运行（互斥锁 `operator.lock` 自动拦截）。
2. 执行 `py -3 -B scripts/task75/run.py daily` 获取最新双库一致快照并记录可信 `RootHash` 回执（独立保管，勿仅信云端文件名）。
3. 如涉及新迁移，先执行 `ops_cli.py recovery-manifest --root $RootHash --ds ../ds.theewyj` 留存无明文恢复材料清单。
4. 确认两端 `VERIFIED` 后再启动变更窗口。

## 三、完整灾难恢复流程（隔离环境）

1. **停写与取证**：立即停止新支付、派发、自动扣费、会员续费、注销及清理任务；导出最新 D1 书签、未决请求、冻结后交易流水、最新 `task73_tombstones` 与已撤销分享集合。
2. **选择恢复点**：仅采用来自独立可信回执的 `RootHash`（及可选小时财务增量 `pin`）。
3. **双云一致性核对与修复（仅补缺失、绝不覆盖冲突）**：
   - 使用 `dual_cloud.compare_stores(...)` 独立检查 `R2` 与 `Drive`。
   - 若单端缺失对象且另一端或本地保险库校验通过，用 `dual_cloud.repair_pair(...)` 补传并复核 `.complete` 标记。
4. **认证解密与隔离重建**：
   - 通过 `restore_pipeline.run_recovery_pipeline(...)` 依次执行：
     1. 校验 `.complete` 标记与根 SHA-256。
     2. 指定对应密钥代号进行双层 AES-256-GCM 解密（错钥或篡改立即中止）。
     3. 在新建内存 SQLite 中重建双库，逐项核验 DDL、rowid、BLOB、生成列、FTS5、外键与 `integrity_check`。
     4. 若包含小时财务链，执行 `audit_delta_sequence` 校验顺序、缺段、重复事件与分录不可变性。
     5. 调用 DS `ledger.reconcile` 与 `ledger.verify_reconstruction`，确认实付/赠额、预占、`unknown` 资金状态保留、Task32/Task77 退款及 `ds_wallet_invite_deliveries` 回执完整。
     6. 传入最新外部墓碑与撤销分享集执行防复活校验；过期赠额保持锁定不可复活。
     7. 校验全部对象包 SHA-256、长度与 DS 加密分片总长。
     8. 使用 `schema_registry` 动态读取联合候选的实际迁移顺序，在**仅回滚事务**内演练待执行迁移并复查完整性与外键。
     9. 输出脱敏 JSON 恢复报告（`promotion: false`）。
5. **人工复核与 Codex 联合回切**：
   - 核对冻结后全部合法交易并按业务键逐笔补偿；严禁直接用旧快照覆盖现有资金库。
   - 要求重新认证（`requiresFreshAuth: true`），严禁派发旧支付意图（`dispatchOldPayments: false`）。
   - 留存完整审计、密钥代号、负责人、时间、RPO/RTO 实测值与批准记录。

## 四、保留清理流程（正式自动清理默认关闭）

- 默认保持 `T75_ENABLE_AUTO_CLEANUP=false`。
- 仅在单独批准清理窗口时：
  1. 用 `cleanup.build_cleanup_plan(...)` 传入 `holds.json`、`finance_journal.retention_dependencies(...)` 与墓碑/撤权保护元数据集合，生成不可变 `planId`。
  2. 先以 `apply=False` 执行 dry-run 复核候选数量与保护计数。
  3. 正式执行前必须复核当前实时 `inventoryDigest` 与 `holdsDigest` 一致（防止 TOCTOU）。
  4. 按 `cleanup.sqlite` 回执执行；若中途中断，使用同一 `planId` 重跑即可幂等续办。

## 五、密钥轮换

```powershell
# 查看当前代号与是否到期（默认 90 天建议轮换）
py -3 -B scripts/task75/ops_cli.py key-status

# 生成新代号并将旧代号标记为 retiring（至少保留至其 180 天留存义务到期）
py -3 -B scripts/task75/ops_cli.py key-rotate
```

轮换后必须立即使用新代号完成一次双端完整备份与回读演练，保留旧代号直至所有引用旧代号的快照与财务链超过保留期。
