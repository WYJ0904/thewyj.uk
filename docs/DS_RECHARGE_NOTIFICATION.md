# DS 充值审核通知

Aeris 通过私有 Worker 接受 DS 发来的充值审核事件。处理结果进入现有 Task 27 收件箱。Android 用户从原「通知」页查看自己的 DS 审核通知、标记已读或打开 DS 后台。设备侧采用当前会话，没有增加后台任务、系统权限、推送渠道或通知归档记录。

## 服务绑定

- 正式 Worker 名为 thewyj-ds-recharge-notifications-production，配置使用 Aeris Pages 现有的正式 WYJ_DB 声明。DS 用已有的 DS_RECHARGE_REVIEW_AERIS 服务绑定指向该 Worker。Aeris 接收 Worker 禁用 workers.dev 和 Preview URL，配置里没有公网路由。信任来自该私有服务绑定。生产仅接收原始路径，隔离环境仅接收带 /synthetic 的路径。
- 接收端需要独立配置 WYJ_DB、AERIS_DS_SSO_ISSUER、AERIS_DS_RECHARGE_NOTIFICATION_ENABLED 和 AERIS_DS_RECHARGE_NOTIFICATION_SUBJECTS。最后一项是批准的精确 Aeris subject 的 JSON 数组。须核对 DS 财务授权、issuer/subject 和 Aeris 当前账户。名称、邮箱及模糊匹配不参与投递。
- 只接收固定事件字段和允许的支付档位。收件箱只保存订单号、渠道、实付及赠额。正式通知才附带固定的 DS 后台入口，进入后继续校验当前 DS 登录和财务权限。合成通知省略该入口。每个收件人和事件身份只保存一条通知。冲突载荷返回 409，已接受的相同重试返回 204。
- 收件箱复用已有用户隔离、会话失效和阅读回执。收件人从批准范围移除后停止新投递，过去送达的最小通知仍按 Aeris 收件箱策略处理。封禁／删除账户无法接收新事件或凭旧会话读取现有信息。

本分支复用 0035 已有通知表和唯一键，无需迁移。主线 #192 已采用 0047 观测迁移。主线 #197 已采用 0048 成员资格和成本控制迁移。#193 的 0049 注销迁移独立于充值通知。

## 本地验收

先运行 npm run cf:check，再运行 node --test qa/ds-recharge-notification/workerd.test.mjs。将 DS_RECHARGE_SENDER_SOURCE 指向已安装锁定依赖的 DS 冻结候选，可额外运行真实发布器。验收使用合成账户、Workerd 和分别绑定的隔离 DS/Aeris D1。Android 测试使用 :app:testDebugUnitTest --tests '*SessionRepositoryTest' --tests '*RechargeReviewInboxTest'。

隔离回归包含生产形态的路由、issuer、收件人名单及关闭开关。真实账户投递、真机界面和生效后的生产绑定仍为 NOT_TESTED。接收开关默认关闭。发布前核对专用 Worker 绑定的正式 D1、DS 当前正式签发者与明确批准的 DS 财务收件人。真实收款启用前可保持通知投递关闭。
