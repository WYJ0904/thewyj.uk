# 临时房间的加密选择和信任边界

## 2026-12-12 的预检

基线为 `0e6ad204`。工作区与 Task37、DS 身份变更分开。查看了 V6.3 路线图、Task27 身份与设备安全、Task28 私有文件、Task30 留存与撤销、Task33 本机恢复及 Task36 清理幂等副本合同。[服务端清单](SERVER.md)、[产品调研](UX.md)和[原生核查](ANDROID.md)记录旧实现。现有附件能力属于单独文件分享，留言房间只支持文字。本次没有给聊天开放 R2 读写。

Cloudflare API 只读查到 Pages 项目 thewyj-uk 的两个环境分别绑定 wyj-cloud-preview 和 wyj-cloud-production 的 D1、R2。Task14 清理及 Task30 留存各有 Preview 与 Production 两个 Worker。本机锁定 Wrangler 4.118.0，登录显示 pages、d1、workers_scripts 写权限。未用写操作验证生产权限。生产 D1 聚合查询仅返回最新迁移 0053、有效 room 0、旧 room_messages 0 和超过十字节的 share_room_post 响应 0。只代表查询时点，无权推断历史备份没有这类数据。

## 协议与实现选择

| 实际查看的资料 | 适用于本项目的结论 |
| --- | --- |
| [Signal 规范](https://signal.org/docs/) 和 [Sesame](https://signal.org/docs/specifications/sesame/) | 多设备异步通信可通过预先发布的公钥材料实现。设备变化必须使旧的发送目标失效。引入完整预密钥服务、会话棘轮与重发机制会改变现有临时访客的接入方式。 |
| [Matrix 客户端规范](https://spec.matrix.org/latest/client-server-api/#device-management)、[Rust SDK](https://github.com/matrix-org/matrix-rust-sdk) 和 [crypto crate](https://docs.rs/matrix-sdk-crypto/latest/matrix_sdk_crypto/) | 设备列表和增量游标需要共同演进，离线设备无法靠重新登录凭空解开历史。OlmMachine 还需处理 to-device 分发、会话存储和设备查询。未引入 Matrix 后端或其 Apache-2.0 SDK。 |
| [MLS，RFC 9420](https://www.rfc-editor.org/rfc/rfc9420) | Add、Remove 经 Commit 建立新 epoch，可提供前向保密和失陷后安全。当前访客直接通过邀请加入，服务还没有 KeyPackage、Welcome 和一致的群组提交状态。本文的 epoch 仅是成员变更计数。 |
| [libsodium](https://doc.libsodium.org/) 和 [浏览器实现](https://github.com/jedisct1/libsodium.js) | ISC 许可，提供 JS/WASM 及跨平台底层原语。需要另行定义签名、多接收方密钥分发和密文格式，故未采用。 |
| [OpenPGP RFC 9580 §2](https://www.rfc-editor.org/rfc/rfc9580.html#section-2)、[OpenPGP.js v6.3.3](https://github.com/openpgpjs/openpgpjs/releases/tag/v6.3.3)、[安全审计记录](https://github.com/openpgpjs/openpgpjs/wiki/Cure53-security-audit)、[安全公告](https://github.com/openpgpjs/openpgpjs/security) | 直接复用多接收方加密包、签名和校验。每封消息独立产生会话密钥，每位在场设备各有一个公钥加密会话密钥包。消息开销随人数线性增加。这与短期文字房间、HTTP 异步投递和无独立常驻通信进程相容。 |

唯一新增直接运行依赖为 npm openpgp 6.3.3，LGPL-3.0+。浏览器加载独立、可替换的原版 dist/openpgp.min.mjs，改文件名为 js/tools/openpgp-6.3.3.js，包内版权头保留。房间信息提供[许可与对应源码说明](../../vendor/openpgp-NOTICE.txt)，站点一并分发 [LGPL v3](../../vendor/openpgp-LICENSE.txt) 和 [GPL v3](../../vendor/openpgp-GPL.txt)。上游标签 v6.3.3 对应提交 `804cf464668fa088e20f7d3fe4501e39aa4cd4e1`，说明附源码归档、构建方法与应用源码入口。用 qa/task38/crypto.mjs 比较实际分发字节和 npm 安装字节。npm audit --omit=dev 本次返回 0 项已知问题。历史审计没有覆盖本项目的成员授权与离线队列，当前集成未受独立密码学审计。

## 哪些材料到达服务器

- 创建房间时，每个浏览器或 WebView 为这个房间生成独立 v6 Ed25519 主密钥及 X25519 加密子密钥。账号会话决定创建权限，访客可使用有效邀请和可选口令。服务仅保存设备访问令牌与邀请凭据的摘要。访问密码交由原 Task14 确认，不参与消息加解密。
- 邀请链接的片段含随机通行凭据、房主主密钥指纹、只有签名用途的临时邀请私钥和房主的授权签名。邀请私钥无加密子密钥，不能解密消息。链接经可信渠道传递，浏览器取到片段后立即从当前历史条目去掉，不放入路由参数、服务日志或通用草稿。显式复制、粘贴和外部应用可能留下副本。拥有完整邀请者可在撤销前授权新设备，房主应保护它。
- 客户端用 OpenPGP 分离签名验证房主对房间和邀请签名密钥的授权，再验证该邀请对成员 ID 和设备指纹的签名，最后核验设备公钥的签名及加密子密钥。邀请授权语义属于本应用。服务只接收公钥和签名，不接收邀请签名私钥。成员可异渠道核对指纹。昵称不证明现实身份，设备证书也不证明持有人姓名。
- 每条消息由 OpenPGP.js 同时签名并加密给当前所有成员设备及发送设备。签名覆盖消息类型、房间、发件设备、消息 ID、成员版本与文本。接收方须通过完整性检查、预期设备签名验证及上述上下文一致性检查，失败显示验证错误。客户端将解压后的数据限制在 32 KiB，测试覆盖了小密文解压后越界的情况。服务校验标准 v6 PKESK 接收者指纹集合与 v2 SEIPD 包结构，不能判断用户自己在密文里输入了什么，也不能代替接收端验签。
- 设备被移除后，服务撤销邀请并改变成员版本，旧版本或带有被移除子密钥的信封不得入库。待发时版本已变则暂停，用户核对后重新加密。新加入者的访问从入房后开始。已经解密、截图或另存的内容不可远程收回。
- 队列仅包含密文和投递标识。设备私钥、本人设备令牌与房主邀请保存在仅本机可用的 IndexedDB 中，用不可导出的 Web Crypto AES-GCM 密钥保护。该保护仅用于本机存储。同源恶意代码仍可能调用密钥，操作系统或完整浏览器配置被攻陷时没有硬件隔离保证。退出登录、房间关闭、撤销和到期触发清理。断网设备只能在重新同步或本地到期时获知撤销。换机、清除网站数据或注销后不能通过服务端找回历史，需要有效邀请重新加入。房主丢失本地密钥后可登录关房。
- 服务可见房名、成员昵称、登录关联、时序、长度、设备指纹和举报原因。举报仅有预置类别和成员标识。备份不进入 Task29。D1 的 [Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/) 当前 Free 和 Paid 分别最多 7 天与 30 天，线上立即拒绝和行清理均不能证明备份瞬间擦除。

## 不能承诺的保护

HTTPS 保护链路。客户端加密另外限制数据库、管理员和 Worker 单独取得正文的能力。主动控制服务者仍可能拒绝投递、隐藏成员变更、复制旧目录或提供恶意应用更新。访客间存在邀请转交风险，授权和最新成员状态依赖诚实的访问控制及可信客户端分发。静态房间私钥失陷后，历史中为该密钥加密的内容可能被打开，没有棘轮前向保密或失陷后安全。Signal 的 PQXDH 是独立协议，选定配置没有后量子交换或抗量子承诺。

现有 CSP 限制 script-src、connect-src 为同源，禁止对象和嵌入，Referrer-Policy 为 no-referrer。无需第三方脚本或放宽 eval。解密文本走转义后的气泡模板。Service Worker 跳过 /api/，安装校验包含新模块及浏览器加密库。普通 Web/PWA 无系统级禁截屏能力，不能靠屏蔽复制、右键或键盘伪造保护。Android 系统能力和限制见原生证据。

## 兼容和安全回退

新表和接口独立于原明文房间。迁移前新客户端不得改发明文，迁移后旧客户端创建与发帖得到 426，旧房间继续读和清空至原到期。保留最小去重标识并清除旧回执副本。回退时保留迁移、新房间访问检查和旧写入阻断，优先停止新建及发送，保留原密文、过期拒绝和留存清理，恢复经验证的同协议客户端与 Worker。不得向旧表回填消息或回退到可重新创建明文房间的写端，恢复备份后先重新应用关闭、撤销与删除记录并核对，再开放访问。
