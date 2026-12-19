# Task54 · Aeris Web JavaScript 架构

基线为 [930d7ae8](https://github.com/WYJ0904/thewyj.uk/commit/930d7ae8f80684e974851e7eedb8dc2a33571181)，候选的 Web 资源提交为 c5216b5f。Task58 负责集成与发布。没有改 Android、DS、财务 AI、Functions、数据库、生产配置或 CI 调度。Task26 仍为 CLOSED_WITH_OWNER_WAIVER。

[预检登记](PREFLIGHT.md) · [检测报告](REPORT.md) · [改前依赖图](before/imports.tsv) · [改后依赖图](after/imports.tsv) · [交替冷启动](paired.json)

## 模块与接口

下图显示主要调用方向。实线表示静态引用，虚线表示按需加载或注入的回调。完整图按源文件、边类别、目标及行号列在 TSV 中，保留重导出及同一目标的多个调用点。

```mermaid
flowchart TD
  page[index.html] --> app[app.js]
  page --> classic[changelog.js / learning-sync.js]
  app --> core[core · 配置 / API / 路由 / 会话 / 语言 / motion]
  app --> web[core · public-trial / product-updates / offline-recovery]
  app --> acct[account · security-center / site-messages]
  acct --> backup[security-copy / backup-envelope]
  app --> study[language · session-storage / sync-controller / study-dashboard / practice / review]
  app --> checkout[membership · checkout]
  app --> admin[admin · console]
  admin -.-> panels[moderation / observability / cost-control]
  app -.-> tools[tools.js]
  tools --> views[text-view / random-view / file-image-view]
  app -.-> wf[workflows.js]
  wf --> model[workflow-runner · schema / execution]
  wf --> ui[workflow-io / workflow-edges]
  app -.-> transfer[transfer · app]
  transfer --> queue[queue / upload-part / updates]
  app -.-> finance[finance · app]
  finance --> ledger[ledger-model / money / format]
  app -.-> other[clipboard / knowledge / curriculum / profile]
  core --> messages[messages.js → messages/ 11 个主题]
```

- **装配和会话**。app.js 保留路由、会话恢复、启动次序和原生桥接。控制器工厂通过参数取得稳定对象与命令。延迟创建或会替换的对象通过访问器读取当前值，避免把登录时的账户或上一次请求状态带入后续操作。core 只依赖 core，业务模块只导入同域及 core。跨域通知与动作由入口传入。
- **存储与恢复**。studySync 维护学习同步会话，studySession 处理草稿与题目恢复。offlineRecovery 持有原有 outbox、草稿存储及退避定时器，按原所有者和幂等键分派回执。siteMessages 管理展示与确认。切换账户时仍由原会话路径协调清理。没有改变存储键、同步内容或授权判断。
- **页面与模型**。练习、复核、学习仪表盘分别维护本域交互。checkout 负责订单历史和取消加载，adminConsole 管理筛选、分页、搜索计时器与面板绑定。传输队列、账本模型、账户文案和备份实现保留历史入口重导出。HTML 文本编码集中至 core/html.js，独立 SSR Markdown 保持原实现。
- **兼容入口**。工具与工作流仍按需载入。入口内部使用 installLazyTools 返回的同一代理。旧代码继续通过 WYJTools、WYJWorkflows 和 WYJLearningSync 调用。工作流校验、执行、输入、预览 URL 和连线帧各有独立实现。隐藏时取消连线帧；重复 init 不重复注册工具箱监听。motion.js 只有导入的版本查询串变化。
- **加载与失败**。createRetryableImport 合并同一波并发加载，失败仍抛给调用方。下次显式进入时保留原 release 并增加 module_retry，成功后沿用成功 URL。原有 hide、账户重置及过期 show 保护继续有效。管理员面板在等待加载后重新检查原权限，通过同一控制器处理重复进入。没有自动循环重试。
- **语言与发布**。messages.js 以基线顺序组合 4 个文件中的 11 个主题，并保留 named export。新 JS 均在 TASK54_SHELL，走原有 REQUIRED_SHELL、摘要和原子安装。没有更改 SW 的发布、回退、清理逻辑。新词条可加到对应主题，避免在两个文件中重复定义 ID。

## 集成交界

| 负责方 | 合并时核对 |
| --- | --- |
| Task53 | 保留 app.js 中导航、会话及工作空间钩子。工具草稿沿用 tools.js 提供的读写函数，文本视图在 js/tools/text-view.js。 |
| Task55 | 无样式或动态类名改动。仅版本生成步骤涉及 index.html。 |
| Task57 | 保留模块入口和首屏加载策略的单一负责人。PDF 调用在 js/language/review.js，后台登录格式化函数在 js/admin/console.js，邮件入口仍在 app.js。合并延迟加载时一并核对这些静态导入。工具预取操作同一 toolbox 代理。 |
| Task58 | 资源标识机械更新单独在 d94fb8c9。合并分支资源清单后用统一标识执行 update_asset_release.mjs 与 update_task27_publication.mjs，检查所有相对路径、懒加载、兼容入口、分支间字典及最终构建，复验旧 SW 升级。 |

## 复测

下方不带 --paced 的 browser.mjs 命令保留突发访问反例，可能非零退出。单独执行其他命令并按报告区分结果。在仓库根目录先运行 npm ci --ignore-scripts --no-audit --no-fund。结构扫描单独使用 TypeScript 5.9.3 解析 JS，安装到忽略目录，不进入产品依赖或构建。审计 before 只在基线源码上运行。paired 以已提交的 HEAD 资源和基线做交替比较。

```sh
npm install --prefix .wrangler/task54 --ignore-scripts --no-audit --no-fund typescript@5.9.3
node qa/task54/inventory.mjs after
node scripts/check_js_module_graph.mjs
node local-backend/test_module_graph_js.mjs
node scripts/check_storage_contract.mjs
node scripts/check_task15_cloud_only.mjs
node scripts/audit_async_interactions.mjs
python scripts/functional_audit_gate.py
python local-backend/test_static.py
node --test qa/task54/*.test.mjs qa/task45/locale.test.mjs scripts/test_release_contract.mjs
node local-backend/test_workflows_js.mjs
node local-backend/test_aeris_p5_js.mjs
node qa/task54/retry.mjs
node qa/task54/limit-return.mjs
node qa/task54/paired.mjs
node qa/task54/browser.mjs after
node qa/task54/browser.mjs after --lifecycle-only --paced
node qa/task45/pwa.mjs
npm run build
node qa/aeris-release/ci-pages-build.mjs artifacts/task54/pages.json
```

恢复代码时以整个 Web 资源树与匹配的 SW 为单位。保留原版本缓存、草稿和账户数据。不得单独回退某个带新 import 的文件。
