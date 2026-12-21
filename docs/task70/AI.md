# Task70 · AI 供应商及统一额度

从 Hotfix-66 后的 ddb89470 建独立工作树，合入 Task67 9605e164（含 Task68 1ecd65f4）及 Task69 9ad2747b 作为依赖。Task70 自身改动始于 fa728139 之后。对应 [DS #94](https://github.com/WYJ0904/ds.thewyj.uk/pull/94)。Dot 负责两端联合集成、单独核价、迁移、放量和回退。保留 Dot 最新发布资产版本并重新执行 node scripts/update_task27_publication.mjs。Task71 使用独立迁移 0071。没有 Android 变更、远端迁移、充值、真实供应商推理或生产开关操作。

## 规则及决定

复核原始《最新新任务》SHA-256 82378ebef51f8e23671ceec96f2bb3d8676b2e8d04075ffa74ad55b991809537 第 171、179、183–189、255 行和《最新完整》第 128、194–195 行。身份由 Task12 鉴权，Task67 membership.v1 决定付费会员、全功能和有效权益。按业务归并学习（含双语）、财务、工具箱（Task48 知识库）各一组。专项组合不重复。通知单项和普通月等效 ¥2，有一至三组权益 ¥4/6/8，全功能月付或永久 ¥15。周额度按月等效 ×12/52 四舍五入到微元，分别为 461538、923077、1384615、1846154、3461538。原文未给周切点，采用北京时间周一零点。普通另受滚动 5 小时 100000 微元限制，临界时刻剔除。会员免短窗口，升级不清历史。管理员和所有者钱包豁免，照记用量、照受供应商和技术限制。角色本身不构成 Aeris GPT 会员资格。

只给基础 Cloudflare 文本与 BGE-M3 免费额度。平台免费资源耗尽不改变个人抵扣。高级 Cloudflare、DeepSeek、Gemini、GPT 和云端语音不抵扣。单次按最大成本预占，余额或可用免费量不足覆盖最坏情况时可提前拒绝。Task69 的 allowanceMicros 在精确合计后、倍率前抵扣，余量按普通 ×2、会员 ×1.6 结算。DS 使用独立峰值 ×2、原授权及原钱包。Task68 模型赠额限制不变。关闭自动扣款或产品上限为零时只允许完全免费的操作。操作号绑定主体、请求键、业务和子任务。相同键不得重派发，丢回执按原号恢复。独立重试须复用 X-Idempotency-Key，未带键的写请求按独立关联号处理。

## 调用点清单

| 入口 | 路径与行为 |
| --- | --- |
| 学习 | task15-service 的 rubric、readings、vocabulary、judge 和 task26-api 的错题讲解汇入 task15-ai。保留租约、输入、输出和超时保护。规则、本地词库免扣。缓存键加入主体和模型，命中按原用量并记录供应商零增量。 |
| 财务 | finance-ai 的证据和规则不收费，推理保留同意、脱敏、单事件防重、结果复核与超时。仅使用 Cloudflare，外部选择不扩展同意范围。历史决策重读无二次派发。 |
| 知识库 | task48-rag-service 的上传、重建和增量向量化按批次，语义查询按 query，问答按生成分别计量。去掉旧日商业次数，保留权限、分块、范围、取消、证据引用和 FTS。GET 重试复用请求键。 |
| 语音 | 练习和课程走 tts-api。按学习语音计字符，按账户隔离 R2，命中按等效量。启用新合同要求有效账户及请求键。保留资源限流。Azure 到期处置暂缓，不将 Task32 估价直接用作收费凭据。 |
| 统计与配置 | task31 只读就绪状态。task32 继续平台统计，并按模型和业务区分标准等效、供应商计量、无凭据、缓存、豁免、在途和净收。账户 → 会员与权益使用 GET/POST /api/ai/settings，只允许本人选择模型与更新版本化的消费策略。无长期画像。 |
| DS | ds-chat/routes 的聊天、模型测试、工具上下文、文件问答复用原预占。ds-intelligent-memory 的提取、压缩与解释须有同一项目预算，缺少项目守卫的后台 GPT 不可调用。ds-models/discovery 为模型发现，ds-billing 为账单读取。DeepSeek 语音、搜索、视频、文档，Gemini 文件、语音及其他 DS 工具沿用 ds-usage 和 DS 钱包，禁止二次扣款。 |

## 供应商与证据

2026-12-19 核对实际 Cloudflare 模型清单、schema 和 [官方定价](https://developers.cloudflare.com/workers-ai/platform/pricing/)，价格正文 SHA-256 与 Task69 一致。Qwen3 30B 仍有价格但未在可用清单，基础选支持结构化输出的 Granite 4.0 H Micro，高级为 GLM 4.7 Flash、Llama 3.3 70B。模型支持仍需联合环境真实推理确认。参考 [Workers AI JSON](https://developers.cloudflare.com/workers-ai/features/json-mode/)、[DeepSeek JSON](https://api-docs.deepseek.com/guides/json_mode/)、[Gemini 计量](https://ai.google.dev/gemini-api/docs/tokens)、[Azure 字符](https://learn.microsoft.com/en-us/azure/cognitive-services/speech-service/text-to-speech)、[LiteLLM](https://docs.litellm.ai/docs/proxy/users/) 的预占与 [TigerBeetle](https://docs.tigerbeetle.com/coding/two-phase-transfers/) 的确认和撤销，未引入依赖。

[OpenAI 订阅赠额](https://developers.openai.com/api/docs/guides/chatgpt-api-credits)随符合条件的订阅续订。已只读核对相同组织，当前无有效赠额，供应商未给出该笔精确到期时刻。不得据下次扣款日期推算周期。由 DS 已核实的真实起止、已用、可用余额和原限制共同约束，单周期双端合计最大 100 美元，含管理员。外部工具的额外消耗不受两站的 D1 事务控制，必须隔离或一并对账。预占按最坏费率，结算按冻结价格与返回用量，和最终账单分开。无有效证明禁止开启。

## 联合验收与回退

- 顺序为 DS 0093、Aeris 0068/0069、0070_task70_ai.sql。两侧 TASK70_AI_ENABLED 和 Aeris TASK70_PAID_ENABLED 均默认关闭。沿用 Task68 的签名受众与隔离密钥，AI 使用独立 purpose。外部模型需对应 TASK70_OPENAI_KEY、TASK70_GEMINI_KEY、TASK70_DEEPSEEK_KEY 及 DS 已复核目录。Azure 需经审核的 TASK70_AZURE_REVIEW（Task69 单个价格对象，azure、speech、azure/speech-neural、characters、character，美元）。缺少凭据、价格或时效则停用相关调用。Task69 快照在 2027-01-01 UTC 前需复核。
- 本地 npm run build、npm run cf:check、npm run test:tts、node --test local-backend/test_task69_billing.mjs、node qa/task70/browser.mjs。跨仓设置 TASK67_AERIS 和 TASK68_AERIS 为本工作树，TASK68_DS 和 TASK69_DS 为 DS Task70 工作树，TASK70_JOINT=1，执行 node --test local-backend/test_task69_joint.mjs。使用内存 D1、合成资金和随机签名，无真实调用。Pages Preview 仅验证默认关闭路径，不能据此认定真实账单或付费验收通过。
- 暂停新请求后，联查 task70_ai.id、task69_usage.operation_id、钱包 status 和 DS 请求号 aeris: 加原始 id。已发出无凭据保留 review，不按超时释放。recoverAi 仅供可信后端按原主体和 ID 重放结算。失败或取消需逐项实际金额与凭证，确认零成本才释放。对 dispatching 等不明确状态先按 Task69 手册核实，禁止换单。查清在途后再关闭双方功能并回退代码，保留账本与证据。

## 本地验收记录

- Task69＋70 使用 Miniflare、合成供应商响应和模拟钱包。另在两套真实迁移的内存 D1 中通过签名调用 DS Worker，验证错误签名、无有效周期、重复派发、冻结费率结算、同一会员的模型钱包扣费及通知。联合用例的资金时钟跟随 D1 当前时间，价格是固定的合成快照。没有把这些结果当成真实供应商账单。
- 另以 Task32 和 Task48 原隔离场景开启 Task70 进行补充试验。固定测试汇率 7，财务模型 460 输入与 130 输出计 157 微元，保留人工确认。在旧问答日次数耗尽时，向量查询计 2 微元、问答计 102 微元，FTS 不增加记录。这些为单独的本地验证，非 Hosted 验收。
- Edge 360 与 1440 视口使用本地认证、真实设置路由和内存数据库，检查三语切换、未保存选择、会员限制、禁用自动扣费及零上限，刷新确认持久化。真实模型质量、实际外部成本与远程账本需 Dot 另行验收。订阅者计划续订不构成已到账凭证。只用已核实的 Pro 赠额，不以现金补足。

## DS #111 联合维护

付费会员的 GPT 选项沿用 Task70 开关与管理员原规则。选项上的 notice 只说明当前状态，不参与授权。签名 catalog 先检查主体及周期，派发前仍需价格、受控项目密钥、原钱包授权、共享原子预占。只有白名单错误可进入用户提示。已发出的未知费用仍进入 review，未决预占不得人工清除。

隔离验收沿用上方命令。联合用例需要两仓当前代码和随机签名。浏览器测试在 360 和 1440 px 覆盖付费会员与无资格账户、语言切换、已用完和待核验状态。合成数据不代表真实赠额。

发布前要求双仓原生 CI 通过。先发布 DS 再发布 Aeris，复核两边的部署版本、模型入口和只读状态。无迁移，无需改动账本或开关。无有效周期时不得为验收补写额度或向供应商发请求。恢复须由管理员对照供应商实际剩余、同项目其他消耗和未决预占，按原流程核验后启用。两站共用不超过已核验赠额和 100 美元中较低者。

若需回退，暂停新增派发，按上方流程检查在途账本，再依次恢复 Aeris、DS 先前已验证的 Pages 制品。检查原绑定和未决条目，保留所有历史证据。
