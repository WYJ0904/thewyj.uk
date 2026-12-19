# Task58 后续协调 · 59 至 66

基线为 [Task58](ACCEPTANCE.md) 的 a3ef3580。主线 CI 和生产验收完成后开放第二阶段。工作树位于 %USERPROFILE%/.codex/worktrees/aeris-taskNN/thewyj.uk，开发登记按既有协调线程 / 专用执行线程记录。Task59 由集成负责人实施，独立 QA 在同一工作树仅写其专属的测试和报告文件。

| 任务 | 对接 | 分支 | 接口和约束 | 提交和门禁 |
| --- | --- | --- | --- | --- |
| 59 状态胶囊 | 58 / 59 | codex/task59-status-capsule | 文件、离线队列、学习同步和知识库，只读状态投影和原动作入口 | [#256](https://github.com/WYJ0904/thewyj.uk/pull/256) / b5e91374 / [CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/50468353592) |
| 60 工具卡片连续转场 | 54 / 60 | codex/task60-shared-transition | tools.js、app.js 工具路由与共享元素，离场、计时和竞态 | [#260](https://github.com/WYJ0904/thewyj.uk/pull/260) / 5ca811fb / [CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/50468943592) |
| 61 底部面板 | 55 / 61 | codex/task61-bottom-sheet | 原 sheet 适配器、焦点、滚动锁与关闭回调 | [#261](https://github.com/WYJ0904/thewyj.uk/pull/261) / 670f00d6 / [CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/50468591263) |
| 62 流体导航 | 53 / 62 | codex/task62-fluid-navigation | 导航、分段控件指示器、选中态与头部高度观察 | [#259](https://github.com/WYJ0904/thewyj.uk/pull/259) / e533c6a3 / [CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/50467611433) |
| 63 列表连续布局 | 55 / 63 | codex/task63-list-motion | 依赖 Task61。财务及通用列表，禁止改金额、写入或撤销语义 | 等待 61 |
| 64 滑动快捷操作 | 53 / 64 | codex/task64-swipe-actions | 依赖 Task62。通知和财务横向操作，复用确认与撤销 | 已按 62 验收放行，开发中 |
| 65 下拉刷新 | 56 / 65 | codex/task65-pull-refresh | 状态页和 Web 更新日志、触摸取消、重试与失效响应 | [#257](https://github.com/WYJ0904/thewyj.uk/pull/257) / b3e2f5b4 / [CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/50467836737) |
| 66 日语学习卡 | 57 / 66 | codex/task66-learning-card-motion | 课程词汇块，保留列表、读音和练习同步，英语回归 | [#258](https://github.com/WYJ0904/thewyj.uk/pull/258) / 8e0e2168 / [CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/50467703262) |

集成分支 codex/aeris-motion-integration 在独立 worktree 内保留所有来源提交和 Task58 的正式验收回执。每次以原始分支 HEAD 为父提交，对齐资源查询后复核源码差异，最终统一生成版本和摘要。没有独立业务部署权限的分支保持 Draft。原生产版本在审核完成前不动。

## 交叉检查

- Task59 的胶囊和 Task65 的手势必须在 hidePrimaryScreens 中分别收起和释放。Task60 使用工具界面捕获，Task61 接管原 sheet，Task62 接管原指示器，Task65 仅挂在支持刷新且只读的页面。
- 首次组合发现 Task65 六个动态词条无法由静态调用检查确认。保留原断言，改为明确状态映射。
- Task66 首版单列 cards.js，离线校验和 Hosted 静态检查发现未安装模块。已收回现有课程入口，不增加独立安装模块，原合同通过。保留原课程冷离线会话恢复限制。
- Task63 与 64 各有独立前置条件。Task67 及后续商业任务未授权。
