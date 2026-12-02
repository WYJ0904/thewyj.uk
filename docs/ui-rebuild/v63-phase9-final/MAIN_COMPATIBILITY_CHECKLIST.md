# Aeris V6.3 Phase 9 — `main` 兼容性与分支同步核查清单

## 1. 基线与合并记录

- **初始分支**：`hydrogen/v63-phase8-admin-redesign`（原基线 `aa9f76c87a7bfc56c9f748a23879a6a1bafb227a`，随后于提交 `df7eec4b` 安全同步最新 P8 HEAD `1ba96ebac427a10064a0dfe2d8ea33afae087c1f`）。
- **合并 `origin/main`**：提交 `5c5e651d`（基于 `origin/main` `a458c847`），零冲突完成三路集成，未回退或覆盖任何 `main` 新增功能。
- **未改动边界**：`main` 分支、Production D1/R2、Android Stable 指针、暂停中的 Android Hotfix 及金融 AI（`WORKERS_AI_ENABLED=false`）均保持原状。

## 2. `aa9f76c8..origin/main` 新增提交逐项兼容核查

| Commit | 内容 | Phase 9 影响范围与兼容验证 | 状态 |
| --- | --- | --- | --- |
| `5be4fe46` / `740ec7cc` | DS OAuth 授权在原 Aeris 源会话内平滑续期，新增 `cloudflare/migrations/0046_ds_grant_renewal.sql` | 保留全部 `aeris_ds_sso_grants` 续期列与校验逻辑；`npm run test:ds-sso`（29 项）全数通过；已为 `aeris-v63-p6p9-preview` 非破坏性应用 `0046_ds_grant_renewal.sql`。 | PASS |
| `55f2874c` / `4e85e89c` / `a458c847` | 恢复 Web 持久化会话、统一 8 位高强度密码策略（大小写字母、数字、特殊符号）并对齐浏览器验收夹具 | 完整保留 `functions/_lib/task12-*.mjs`、`js/account/password-policy.js` 与 `app.js` 持久会话恢复；`test:task27`（33 组）与 `test:task27:runtime`（6 项）通过。 | PASS |
| `578d61c9` | 注册 Web 会话恢复路由供原生审计验证 | 路由注册与 `sessionRecovery` 壳层保留；`test:aeris-state`（13 项）与 `test:task20`（18/18）通过。 | PASS |
| `3cb5ec32` | Android Gradle 通过 Maven Central 镜像解析 Robolectric SDK | 完整保留构建配置；本机执行 `.\gradlew.bat :app:testDebugUnitTest :app:lintDebug :app:assembleDebug --no-daemon` 通过；真实设备 `NOT_TESTED`（0 台 `adb` 设备）。 | PASS（构建与单测） |

## 3. P8 更新基线增量（`aa9f76c8..1ba96eba`）核查

- `3f90c0d8` & `1ba96eba`：仅增加 `docs/ui-rebuild/v63-phase8-admin/PHASE8_REPORT.md` 与 `evidence/{hosted-preview.json,hosted-admin-1440.png,hosted-admin-mobile-390.png}`，无产品代码变更。已无冲突同步至 `df7eec4b`。
- P8 遗留线上 `/admin` 入口样本（`7014 ms`）与本机历史样本（`1085 ms`）已纳入 `PERFORMANCE_ACCESSIBILITY_REPORT.md` 分环境拆解。
