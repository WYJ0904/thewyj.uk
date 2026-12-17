# Aeris 管理后台专项复验

基线为 `0eddf648`，含 Task44 Telegram 投递修复。改动限于后台诊断、Task44 管理区样式、后台标签遮挡、成本用量与状态展示、邮件预览样式。保留 P07 路由、I05 工作区与 KPI 组件、P8 审核权限和 A+ 令牌。构建标识为 `20261213-aeris-admin-console-v2`。其他模块的资源查询串由仓库发布脚本统一更新，离线清单仍是 104 项、95 份摘要。

## 改版对照

同一真实管理页面、隔离登录、相同合成数据。截图按模块定位，首版保留了滚动时透明吸顶栏覆盖标题的现场。

| 视图 | 原页面 | 本次 |
| --- | --- | --- |
| 桌面 1440 | [概览](before-1440.png) | [概览](after-1440.png) |
| 告警 | [逐条展开](before-alerts.png) | [列表](after-alerts.png) · [单行展开](after-detail.png) |
| 手机 390 | [概览](before-390.png) | [概览](after-390-zh-CN.png) · [详情](after-detail-zh-CN.png) |
| Telegram | [原页面](before-telegram.png) | [调整后](after-telegram.png) |

[操作录屏归档](../audit/task51/ARCHIVE_INDEX.md)　[1920 英文](after-1920-en.png)　[2560 日文暗色](after-2560-ja.png)　[短屏](after-390-en.png)　[横屏](after-844-ja.png)　[无告警](after-healthy.png)　[测量数据](metrics.json)

## 产品依据与取舍

- Cloudflare 登录页不含可匿名查看的控制台数据。对照官方 [Analytics](https://developers.cloudflare.com/analytics/)、[实际指标界面](https://github.com/cloudflare/cloudflare-docs/blob/production/src/assets/images/analytics/network-analytics/high-level-metrics.png) 和 [状态码分类](https://github.com/cloudflare/cloudflare-docs/blob/production/src/assets/images/analytics/status-codes.png)，将探针与一小时比率并列，用紧凑选择器切换阶段及服务域的窗口。没有将此窗口应用于队列、告警和最近异常。
- 对照 [Grafana 时间选择](https://grafana.com/docs/grafana/latest/dashboards/use-dashboards/)、[状态历史](https://grafana.com/docs/grafana/latest/alerting/monitor-status/view-alert-state-history/) 及 [开源筛选实现](https://github.com/grafana/grafana/blob/main/public/app/features/alerting/unified/rule-list/hooks/grafanaFilter.ts)，状态、域与严重度取交集。记录按原 API 未恢复优先排序，展开行保留列表上下文。展示首次、最近、确认、静默截止和恢复时间。无完整转换日志时不补造中间节点。
- [Cloud Monitoring](https://cloud.google.com/monitoring) 的指标与告警分区、[Linear 组合过滤](https://linear.app/docs/filters)、[Stripe Dashboard](https://docs.stripe.com/dashboard/basics) 和 [GitHub 审计日志](https://docs.github.com/en/organizations/keeping-your-organization-secure/managing-security-settings-for-your-organization/reviewing-the-audit-log-for-your-organization) 对应读数与事件分离、局部筛选、数列对齐、原始规则及时间可追溯。清理仅在保留策略区提供，清理和手动标记均需确认。

## 四项独立验收

1. **业务。** 本地 Miniflare/D1 8 组，真实接口浏览器 4 组。保留 401/403、七阶段、告警评估、确认与恢复。管理接口复用同一小时已有的两项样本数及公共健康状态算法，增加只读字段，不增加查询。样本为 0 时屏蔽服务端默认百分比及延迟。积压是独立规则，首次摘要不替代最近观测值。静默计入未恢复。已恢复记录若最近值仍达阈值，在筛选外提示复核。手动标记仅提交既有服务端操作。没有改阈值、通知、账本、审计或留存。最多读取 30 条告警及 40 条近期异常。仅保留服务端脱敏摘要，不渲染元数据、操作者或私有字段。
2. **布局与触控。** Chrome 实测 1440 / 1920 / 2560 的内容宽度为 1121 / 1601 / 1720px，阶段行 38px、告警行 43px。390×844、390×667、844×390、320×568 下控件最小高度 44px，移动表格改用带字段名的折行布局。Task44 独立浏览器回归含 740×360、390 两列导航、真实本地二次验证和申诉流程。英文、日文用文档语言测试诊断模块，公共外壳、服务端原文保留当前语言，全站切换归 #226。
3. **视觉。** 实际查看用户、充值、工具统计、反馈与投票、消息、邮件、成本、审计、登录、管理员角色和功能发布。保留各自的列表、筛选或编辑结构，空数据场景只证明空态。Task44 限制与复核、Telegram 的 840px 居中栏和宽松行距改为后台同宽、分隔行、二级标签选中线。未改账号页。
4. **交互和性能。** 30 条合成记录检验排序、组合筛选、详情、Esc 回焦、静默参数、取消恢复和清理、错误重试、慢响应禁用及减少动效。首轮发现筛选后重新出现的同 ID 记录会恢复旧展开状态，现已在记录缺失和接口失败时清空。点击到下一次 requestAnimationFrame 的单次观测见 metrics.json，不含网络，也不代表绘制完成或分位数。刷新由用户触发。排序只替换阶段表，筛选只更新告警列表和数量。

## 托管复验发现的问题

第一版 Preview 4114aa96 在合成监控验收后切换其他后台标签，成本视图出现三次 style-src-attr 拒绝。固定相同的合成 12%、50%、0% 输入，实际宽度均为 100%。成本告警将已确认、静默都错报为已恢复。发送前预览的重复内联样式也触发一次拒绝。改用 P8 工具统计的 DOM 宽度写法、四态映射及既有邮件预览 CSS。加入真实 _headers 策略和读数、标签、换行检查。未发邮件，未改 CSP 策略、计价或预算规则。

[原用量条](before-cost.png)　[修复后](after-cost-meters.png)

## 五项技能复核

| 技能 | 发现、改动与复验 |
| --- | --- |
| frontend-design | 原页标题、长说明和等权操作压低核心指标。标题与状态合并一行，清理移至维护区。1440 截图可同时读到完整七阶段和首批告警。 |
| ui-ux-pro-max | 零样本显示 0 ms 容易误判。改为无样本、缺失读数占位和共用比例的平均/最大延迟条。实测保留数值、触控与排序反馈。 |
| taste-skill（design-taste-frontend） | 重复展示原始规则和三组操作使历史列表难扫描。仅展开选中记录。30 条场景根节点高度从 3627 降至约 2270px。 |
| impeccable | Operate 模式复核发现吸顶透字、刷新上下文和错误恢复问题。使用不透明标签、局部更新、重新加载和键盘焦点恢复。专项检测与明暗主题复查未发现遮挡。 |
| hallmark | 数据图形对照真实尺度。独立片段扫描指出禁用态只改透明度，改用填充、前景及光标，保留原生 disabled。片段仍会报告无品牌注释、缺失值占位、全局样式缺失和间距提示。保留项目令牌和显式无数据语义，不对全站加裁切。 |

复现使用 `node qa/admin-console/browser.mjs`，录屏追加 `--demo`。基线截图使用相同脚本在原版运行 `--before`。测试登录与模拟写操作仅限内存夹具。本报告记录本地证据，远端以 PR、Pages 部署及合并后 Core CI 回执为准。
