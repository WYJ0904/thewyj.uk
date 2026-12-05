# Aeris 永久注销通知与 DS 恢复重放

Aeris 使用 `task12_users.id` 作为原生 DS Grant 的稳定 subject。自助注销、隐私中心整户注销和管理员永久关闭都将同一行的 `deleted` 从 0 变为 1。迁移 `0049_ds_account_erasure_events.sql` 在该事务中为已经发过原生 Grant 的受众登记事件，并补录有历史 Grant 的已关闭账户。封禁、退出登录、其他安全版本更新和合户协议不触发该转换。未关联过 DS 的账户无需发送外部通知。

事件只记录唯一 ID、签发来源、受众、稳定 subject 和注销时间。自助注销及管理员关闭完成后，Aeris Pages 尝试在后台立即通知当前部署的 DS 受众。现有 Aeris 隐私保留 Worker 定期重试未收到确认的事件，使用同一事件 ID 和事件正文。Aeris 浏览器及原生 Grant 的访问撤销独立于网络投递。

## 回调

发送至精确注册的 DS origin 下的 `POST /api/internal/aeris-account-erasure/v1`。JSON 正文包含 `id`、`issuer`、`subject` 和 `deletedAt`，其中 ID 为 32 位小写十六进制，时间为 UTC ISO 8601。请求头为 `X-DS-Client`、`X-DS-Time`（Unix 秒）和 `X-DS-Proof`。签名是用 UTF-8 独立共享密钥计算的 HMAC-SHA-256，输出为无填充的 base64url。签名内容为以下字段按单个换行拼接。

```text
ds-account-erasure-v1
<canonical Aeris issuer>
<exact recipient DS origin>
<client ID>
<timestamp from X-DS-Time>
<raw JSON body>
```

DS 返回 HTTP 200、JSON `{"status":"complete"}` 后，Aeris 才确认投递。超时、重定向、临时失败及待清理回执都会保持重试。投递日志只保存汇总结果，事件审计保存在授权 D1。

## 注销前核对 DS 余额

已有当前受众原生 Grant 的账户使用签名接口 `POST /api/internal/aeris-account-erasure/wallet-status/v1`，用途为 `ds-account-erasure-wallet-v1`，输入 `issuer` 和 `subject`。响应包含 `requiresAcknowledgement` 和不透明的 `walletRevision`。预检版本保存在本人的 Aeris 预检记录中。页面收到适用的确认要求，账目金额及版本均留在服务端。

提交前，Aeris 使用签名接口 `POST /api/internal/aeris-account-erasure/wallet-prepare/v1`，用途为 `ds-account-erasure-wallet-prepare-v1`。发送相同的 `issuer`、`subject`、既有预检的 `walletRevision`、确认状态 `acknowledged` 及唯一 `intentId`。DS 在同一钱包事务中核对状态并返回原 `intentId` 和 Unix 秒 `expiresAt`。Aeris 在账户关闭、身份撤权和事件入队的同一事务中核对本人预检版本、受众和准备期限。余额或归属变化需重新预检。正余额仍须原有的独立确认，零余额保留常规确认。

旧自助入口在正余额时引导至隐私中心。管理员在正余额时保留待核对账户。两条路径均对已关联的零余额账户在提交前取得准备。未关联账户无需外部调用，关闭事务检查当时仍无对应 Grant。短时准备到期自动释放。DS 收到签名注销事件后继续保留实付、账本和既有义务，撤销新消费权限。注销流程不发起退款。

DS 侧需先具备迁移 `0080_ds_wallet_erasure_preparation.sql` 和配套的两个签名端点。Aeris 沿用本 PR 的 `0049_ds_account_erasure_events.sql` 及现有事务断言。Aeris #192 已合入 `0047_task31_observability.sql`，#197 已应用 `0048_task32_membership_cost_control.sql`。部署前须核对目标环境保留这两项，再追加本迁移 0049。正式发布需另行核对两个仓库的原生 CI 和隔离配对回执。

先部署并核验 DS 查询端，再启用 Aeris 查询端及注销联动配置。

## 隔离恢复

用原有签名的 Aeris 原生身份传输访问 `POST /api/internal/ds-identity/v1`，操作为 `account_erasure_events`，输入为 `{"after":0}` 或 `{"after":n,"through":m}`。响应只提供当前精确受众的样本，包含 `events`（每项额外包含 `sequence`）、`nextAfter` 和 `through`。首个响应固定 `through`，随后按 `nextAfter` 翻页，直至达到该边界。分页包含已经确认投递的注销事件，可用于较旧 DS 备份的访问撤销重放。固定快照之后还须再核对新事件，才可开放恢复目标。

该记录应在所有可能恢复出被注销数据的 DS 备份失效前保持可用。若 Aeris 同时从旧数据库恢复，应从独立保存的较新 Aeris 数据库证据恢复同一份事件序列和事件 ID，再对 DS 重放。不能仅用恢复后的 Aeris 旧快照证明完整性。

## 发布与验收

各环境创建独立的 32 字节随机值并用无填充 base64url 编码。将 `DS_ACCOUNT_ERASURE_SECRET` 作为加密 Secret 配置于同环境的 Aeris Pages、Aeris 隐私保留 Worker 和 DS Pages。它与现有身份协议密钥独立。预览和正式资源使用各自的精确发行者、DS origin 及 client ID。现在的 Preview 配置只处理 Task 05 主注册，单独创建的验收资源应配置其自己的配对来源。

先核对两侧环境和数据库身份，再在隔离环境应用迁移并验证实际 Aeris 注销、DS 会话撤销及接收回执。代码兼容先部署空接收端、再启用通知方。正式资源变更遵循对应发布授权。

- `npm run test:ds-sso` 验证已编译的 Aeris Pages、隔离 D1、真实 Aeris 注销入口、回调失败重试和恢复读取。默认使用模拟回调接收方。
- 将 `DS_TASK31_ROOT` 指向已安装依赖的 DS Task 31 工作树，运行 `node --test qa/ds-sso/account-erasure.test.mjs`，使用实际 Aeris Pages 和 DS API 路由、互相隔离的 D1/R2 和 HTTP 回调验收。测试身份均在隔离运行时生成。
