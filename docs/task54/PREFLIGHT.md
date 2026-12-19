# Task54 · 修改前登记

基线为 930d7ae8f80684e974851e7eedb8dc2a33571181（远端 main，PR #249 已合并）。2026-12-19 核对 [发布回执](https://github.com/WYJ0904/thewyj.uk/pull/249) 和公开 /sw.js，Task52 的 20261219-aeris-task52-motion、发布摘要 adb39a19b78de78fa0ceef642c146c846535b3fa4e95569db9bddfd7f5a3503b 一致。main CI 50448602042 第三次尝试通过。保留 Task51 历史例外、Task26 CLOSED_WITH_OWNER_WAIVER。

## 预检范围与发现

- 按 Pages 白名单统计浏览器 JS，包括根入口、SW、worker、js/ 与 vendor/qrcode.js。后端 Functions、开发脚本、原生端不属于浏览器模块图。按 Git LF 计字节。第三方二维码与 OpenPGP 只计规模。见 [排行及首屏静态闭包](before/files.tsv)、[逐边图](before/imports.tsv)、[统计](before/summary.json)。现有 Task09 检查 99 文件 315 边通过，扩展扫描覆盖模板路径和 classic script。无环。specifier 是延迟导入器形参，不是额外文件。
- [全局读写](before/globals.tsv) 与 [状态访问候选](before/state.tsv) 按源码位置复查。app 直接经 WYJTools/WYJWorkflows 路由并分发 outbox，工具与工作流互访，工作流从全局获取 perf、motion 和工具原语。统一搜索依赖可选工作流与动效。Android 桥、经典脚本学习同步和 QA 入口存在外部消费者。account/session、admin 列表、会员订单及学习运行态在根入口闭包混用，异步切换中不得快照可变值。并非所有同名属性都是跨域违规。
- [重复函数](before/duplicates.tsv) 按命名函数体空白折叠后相同且至少 80 字符计。三组 escapeHtml，先核对默认值与实体。重复初始化风险在 tools.init 重复绑定搜索、键盘、语言监听，及 lazy tools 对已加载 workflows 的再次 init。后者有 initialized 守卫。语言更新和两组 online/offline 监听分别负责重绘、视口及恢复，不能仅凭事件名合并。
- [监听、挂载、定时器和清理调用](before/lifecycle.tsv) 共六处 interval。app 的后台刷新与安全中心角标属于文档，PK 属于对局，临时分享及传输倒计时属于接收视图，骰子属于动画。检查组件隐藏、重复进入、重试和过期路径。静态调用点不能等同于存活监听数。
- 首屏静态加载账户安全、词库、学习、会员和 dashboard。财务主控制器、传输、工具、工作流、知识库等按入口加载。内层静态 import 失败会被浏览器按 URL 缓存，单重试父入口未必恢复。浏览器样本另列实际下载路径。

## 并行接口

已向 Task53/55/57 登记。Task53 保留 router、导航、会话与设置，Task55 保留 CSS 和动态类名，Task57 控制入口懒加载及独占 CSS。Task54 拆分 app、工具、工作流及大型领域模块内部，保留原始入口参数、同步接口和 motion.js，新增模块按原所有者加载。涉及 js/core/messages.js 的结构调整保持原 ID、内容和 API。只通过既有更新脚本切分支资源标识，独立提交便于排除机械差异。Task58 负责整合后的发布标识、哈希与验收。
