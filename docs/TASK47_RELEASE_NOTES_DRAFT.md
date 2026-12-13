# Aeris Task 47 — Web 更新日志拟稿（待正式发布授权后再写入 `changelog.js`）

> 说明：按 Task 47 要求，本轮仅在代码和发布回执中备好文案，**不提前写入 `/changelog` (`changelog.js`)**，待正式发布授权后随对应版本号加入。

## 简体中文条目拟稿（`changelog.js` 格式）

```json
{
  "version": "2026.12.14.1",
  "build": "2026-12-14-aeris-developer-api",
  "date": "2026-12-14",
  "title": "Aeris V6.3 — 开发者中心与只读开放接口（v1）",
  "features": [
    "账户设置新增「开发者 API」入口（/account#developer 与 /developer）：支持创建、命名、限定最小权限 Scope（tools:read、favorites:read）、设置有效期、查看配额与近期调用日志，以及一键吊销个人只读 Token。",
    "上线首批低敏只读接口 /api/v1/tools（公开工具目录）与 /api/v1/favorites（本人收藏工具），并配套 OpenAPI 3.1 文档（/api/v1/openapi.json）、可运行 curl 示例与纯合成数据沙箱。"
  ],
  "improvements": [
    "支持中英日三语界面、Token 创建一次性明文展示与复制反馈、吊销二次确认以及按账户与 Token 双层限流和日配额提示（HTTP 429 与 Retry-After）。"
  ],
  "fixes": [],
  "security": [
    "第三方只读接口严格仅接受 Authorization: Bearer Token，拒绝 Cookie 与 URL 查询参数传递凭据；服务端仅保存不可逆校验值与脱敏前缀，每次请求实时校验作用域、账户状态与权益，吊销立即生效。",
    "调用日志仅保留时间、接口路径、脱敏前缀、状态码与耗时（保留 14 天），不记录 Token 明文或请求响应正文；财务、通知、剪贴板、私有分享、会话及管理员数据保持不开放。"
  ]
}
```

## English Summary Draft

- **Title**: Aeris V6.3 — Developer Center & Read-Only API (`v1`)
- **Features**:
  - Added Developer API management in Account Settings (`/account#developer` & `/developer`) to create, scope (`tools:read`, `favorites:read`), expire, monitor, and revoke read-only Personal Access Tokens.
  - Added low-sensitivity read-only endpoints `GET /api/v1/tools` and `GET /api/v1/favorites`, OpenAPI 3.1 spec (`/api/v1/openapi.json`), runnable `curl` examples, and a synthetic-only sandbox.
- **Security**:
  - `/api/v1/*` accepts `Authorization: Bearer` tokens only (cookies and URL query tokens are rejected). Tokens are shown once at creation, stored as irreversible SHA-256 digests, verified live on every request, and invalidated immediately upon revocation or account closure.

## 日本語ドラフト

- **タイトル**: Aeris V6.3 — 開発者センターと読み取り専用 API（v1）
- **新機能**:
  - アカウント設定に「開発者 API」（`/account#developer`・`/developer`）を追加し、最小権限スコープ（`tools:read`・`favorites:read`）と有効期限を指定した読み取り専用トークンの発行・使用量と履歴の確認・即時失効に対応しました。
  - 低機微の読み取り専用エンドポイント `GET /api/v1/tools` および `GET /api/v1/favorites`、OpenAPI 3.1 仕様（`/api/v1/openapi.json`）、curl サンプル、合成データ専用サンドボックスを公開しました。
- **セキュリティ**:
  - `/api/v1/*` は `Authorization: Bearer` トークンのみを受け付け、Cookie および URL クエリでの認証情報送信を拒否します。トークン平文は作成時に一度だけ表示され、サーバーには不可逆なハッシュのみ保存され、失効は即座に反映されます。
