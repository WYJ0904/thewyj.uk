# Aeris V6.3 Phase 9 — Service Worker 发布清单与安全回滚验证

## 1. 发布标识与完整性清单

- **`ASSET_RELEASE`**：`20261201-aeris-p9-final-v1`（通过 `node scripts/update_asset_release.mjs 20261201-aeris-p9-final-v1` 统一更新 33 处引用，`brandAssetBytesChanged: false`）。
- **Task 26 Publication 清单**（`npm run task27:publication`）：
  - `publication_hash`: `c2de0888aa552449f83897c8e39a1923404155e39999bf812800365b22c1fadd`
  - `integrity_entries`: `80`
  - `install_shell_total`: `89`
  - `prior_core_shell_preserved`: `true`
- **allowlist staging 与构建校验**：
  - `npm run pages:stage` 输出 `.wrangler/pages-output/`（仅白名单允许产物，未上传开发目录与敏感文件）。
  - `npm run cf:check` 编译 Cloudflare Pages Functions 成功，无残留 `20261128-aeris-p8-admin-v2` 引用。
  - `qa/p07-release/sw-install-browser.mjs` 7/7 浏览器安装与恢复场景通过（`normal`、`slow`、`failure-retry`、`body-timeout`、`warm`、`task26-failure`、`stale-task26`）。

## 2. Hosted Preview 一致性与别名保留

- `https://v63-phase9.thewyj-v63-p6p9-preview.pages.dev/sw.js` 实测 `const RELEASE = "20261201-aeris-p9-final-v1"`，CSP 头含 `style-src 'self'` 与 `script-src 'self'`。
- 原 P6、P7、P8 Preview 别名经 `v63-phase9` 部署后复核均保持 `HTTP 200`：
  - `v63-phase6.thewyj-v63-p6p9-preview.pages.dev` -> `200`
  - `v63-phase7.thewyj-v63-p6p9-preview.pages.dev` -> `200`
  - `v63-phase8.thewyj-v63-p6p9-preview.pages.dev` -> `200`

## 3. 安全回滚与 Android 兼容性边界

- `qa/p07-release/rollback-browser.mjs`：通过 **7/7** 场景（`forward real login`、`rollback ordinary reload`、`old open client offline`、`rollback offline reload & retry`、`rollback slow recovery never displays cached other-account data`、`roll forward preserves storage`、`fresh rollback profile`）；本轮复核中发现 `readTask12AuthContext` 早期 `Promise.all` 在第 4 步离线重连突发下易引发 `workerd` D1 RPC 断连，重构为单条 `_root LEFT JOIN` SQL 后彻底恢复 7/7 稳定通过（配合仓库 CI 同款 `qa/ci/wrangler-local-disconnect.mjs` 本地 `ProxyWorker` 断连保护，最终提交 SHA 复跑校验无误）。
- `qa/p07-release/publication-browser.mjs`：验证 guest（3 项）、7 大认证工作区、6 项主题一致性全部 `PASS`。
- Android 客户端：执行 `check_android_release_consistency.py`（36/36）、`check_task20_android.py` 及 `.\gradlew.bat :app:testDebugUnitTest :app:lintDebug :app:assembleDebug --no-daemon` 通过；真机设备 `NOT_TESTED`（0 台连接设备）；未更改 Production Stable 指针或暂停中的 Android Hotfix。
