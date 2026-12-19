# Task83-B 网页账单导入

基于 1c87ed26。仅覆盖 Web 财务，未变动 Android、通知、无障碍、生产数据和供应商费率。新功能默认关闭，不新增迁移或收费通道。保留 Task26 CLOSED_WITH_OWNER_WAIVER 与历史限制。

## CSV

TASK83B_IMPORT=1 后，拥有财务访问权的账户完成财务页初始化可看到“导入账单”。仅在浏览器内解析 UTF-8 或 GB18030 的微信支付、支付宝中文 CSV。支持前导说明、标准双引号、订单尾制表符及带千分位的金额。文件上限 2 MB，一次最多 500 个候选，受原同步队列剩余容量限制。

要求交易时间、交易对方、收/支、金额、状态和交易单号或订单号。按设备本地时间解释，无法识别的状态、退款、不计收支等不自动入账。订单内容冲突时整批拒绝。未注明币种时须用户为该批缺失项明确选择，元、¥、￥均不推断为 CNY。不同币种混合且未标明时先拆分文件。金额沿用账本的正整数最小单位、日元零小数位及其他支持币种两位小数规则。

先核对明细，再点“确认入账”。确认后按手工记账进入 Task16 同步队列。账户 ID 与平台订单号或截图原文件摘要生成稳定账目 ID，重传不会覆盖已有账目。相同时间、商户、收支、币种和金额亦视为疑似重复并跳过，可能漏掉同一秒的同额同商户交易。重新裁剪截图且更改内容后仍需人工排重。原 CSV 和订单号不随账目上传。

## 截图

仅允许 Workers AI。除了导入开关，须有财务 AI 和 Task70 开关、AI 绑定、单独的 TASK83B_VISION_REVIEWED=1、有效期内的审核价格、用户可用的财务 AI 授权和本次明确上传操作。当前 Task69 目录缺少视觉模型价格，所有开关都启用仍会拒绝真实调用。未代为同意模型条款。核准前需复核 [Cloudflare 视觉模型接口及许可](https://developers.cloudflare.com/workers-ai/models/llama-3.2-11b-vision-instruct/)、供应商实际回传的输入输出 token、报价上限和故障结算。无调用证据不得将合成测试视为真实计量验收。

只选择已遮盖隐私的单笔 PNG 或 JPEG，最多 6 MB、1600 万像素。客户端重编码后预览，明确发送才上传。服务器限制大小、检查 JPEG 头和尺寸、拒绝 EXIF 并移除 Edge 写入的 ICC 颜色配置。不持久化图片。Task70 负责报价、准入、预占和结算。模型返回仅生成候选，符号不作为币种证据，时间须手填。识别结果可编辑，编辑后必须重新核对，确认才入账。识别请求可能计费，撤销预览不撤销已发送的识别请求。

## 本地复验和回退

- node --test qa/task83b.test.mjs qa/task45/locale.test.mjs
- node local-backend/test_finance_js.mjs
- node local-backend/test_task16_d1_js.mjs
- node qa/task83b-browser.mjs
- npm run cf:check 和 npm run build

浏览器使用 Edge、合成账户、隔离 Miniflare D1，截图识别通过合成供应商和授权桩。截图保留于 .wrangler/task83b/。未连接真实账本或外部 AI。联合发布前补入 js/finance/bill-dialog.js 与 js/finance/bill-import.js 并重算 SW。回退时关闭开关、刷新财务页，保留已确认的账目、同步队列和用量记录。
