# Task42 工作流与私人模板预检

2026-12-12 香港时间。依据桌面目录《Aeris_v6_3_full_roadmap_motion_2026-11-05》Task08、P07-09、Task42 和本轮专项授权。已查固定目录 AGENTS、迁移报告和暂停交接。固定目录 e2febc6d 的 Android Hotfix 工作区保持原状，Task26 仍为 CLOSED_WITH_OWNER_WAIVER。独立分支从 27f9a47c 建立，已纳入 #216 的 19380ae3。基线 [Core CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/48940406893) 成功，正式 status 为 production、backend_ready，Pages 96327758-0ce6-44f4-9644-3e4f7460992c 与 share39 相符。读 wyj_d1_migrations 得到正式 0055、共享预览 0054。Task38-A 与 Task41 的本地候选占 0056 和 0057，本分支使用 0058。未在共享 Preview 补跑其他迁移。独立 D1 首次装载 623 条语句成功。

## 现有能力和缺项

- [Phase5 合同](../ui-rebuild/v63-phase5-workflow/WORKFLOW_RETENTION_MATRIX.md)、workflows.js 与 test_workflows_js.mjs 保留 12 个本地能力、4 个内置模板、20 步顺序校验、48 KiB 导入、文件策略、取消、会话、视口、节点偏移与 Task15 云端配置。Task33 手动离线队列不承载后台授权、分享或重试。自动化以 v2 数据接入原列表、顶栏、画布、缩放与搜索，分支不是通用 DAG。
- Task16 的 active 交易是账本事实。confirmed、保存、进入复核、分类改变分开处理。仅使用拥有者下的记录，不读取 Task21 原文或银行应用。沿用 P04 六币种、精度与复核标记。无无人值守财务写入授权，建议仅为待核对站内消息。Task34 实际类别为安全、会员与支付、同步、备份、系统，无独立财务类别。未把所有广播或设备事件算作个人站内消息。
- Task12/27 会话与政策、Task13/32 真实权益及撤权、Task30 分类清理与定时任务、Task34 原子条件投递、Task14 临时文本和 Task39 只读分享页提供基础。增加版本、授权、事件引用、步骤回执、模板与链接映射。不调用 AI，无第三方发信和资金操作。Task37 保留原摘要。Task35 使用当前账户已载入的名称。
- #215、#218、Task38-A、Task41 可能共同涉及资源和入口。发布前复查 main、账本、Worker、Android 元数据和资源哈希。重型本机任务串行，无按进程名清理。

## 设计研究

- [n8n 产品演示](https://n8n.io/)、[画布实现](https://github.com/n8n-io/n8n/blob/master/packages/frontend/editor-ui/src/features/workflows/canvas/components/Canvas.vue)与[单流程执行](https://docs.n8n.io/workflows/executions/single-workflow-executions/)区分编辑、连接与执行版本。采用原快照重试和明确的节点顺序。[许可](https://github.com/n8n-io/n8n/blob/master/LICENSE.md)含 Sustainable Use 限制和企业例外，不按 MIT 使用，未复制实现。
- [Node-RED 节点](https://nodered.org/docs/user-guide/editor/workspace/nodes)和 [Apache-2.0 编辑器源码](https://github.com/node-red/node-red/blob/master/packages/node_modules/%40node-red/editor-client/src/js/ui/view.js)区分端口和画布拖动。[Make 路由示例](https://help.make.com/router)中未匹配路径独立展示，因此将“否则”置于动作下方，连接由结构生成。
- [Apple 快捷指令](https://support.apple.com/guide/shortcuts/enable-or-disable-a-personal-automation-apd602971e63/ios)分开配置和启用。[Samsung 操作图](https://www.samsung.com/us/support/answer/ANS10002624/)用 If 和 Then 组织移动操作。同一规则在窄屏纵向排列，敏感操作显式授权。[Zapier 测试](https://help.zapier.com/hc/en-us/articles/8496288648461-Schedule-Zaps-to-run-at-specific-intervals)启发样例与真实派发分离。
- [GitHub Actions](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/re-run-workflows-and-jobs)提供失败重跑的参照。按步骤显示送达回执并从未确认位置恢复。[Linear](https://linear.app/docs/display-options)用于区分紧凑列表和详情。[Cloudflare Logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/)参考后台汇总，只输出计数和异常类型。[Apple HIG](https://developer.apple.com/design/human-interface-guidelines/motion)参考降低动态效果，保留原画布动效与操作反馈。
