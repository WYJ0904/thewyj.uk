# Task58 后续协调 · 59 至 66

基线为 [Task58](ACCEPTANCE.md) 的 a3ef3580。主线 CI 和生产验收完成后开放第二阶段。工作树位于 %USERPROFILE%/.codex/worktrees/aeris-taskNN/thewyj.uk，开发登记按既有协调线程 / 专用执行线程记录。Task59 由集成负责人实施，独立 QA 在同一工作树仅写其专属的测试和报告文件。

| 任务 | 对接 | 分支 | 接口和约束 | 提交和门禁 |
| --- | --- | --- | --- | --- |
| 59 状态胶囊 | 58 / 59 | codex/task59-status-capsule | 文件、离线队列、学习同步和知识库，只读状态投影和原动作入口 | [#256](https://github.com/WYJ0904/thewyj.uk/pull/256) / [ede45284](https://github.com/WYJ0904/thewyj.uk/commit/ede45284a7da8971f69e1d7dd44f3284e7c1205b) / [CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/50471632314) |
| 60 工具卡片连续转场 | 54 / 60 | codex/task60-shared-transition | tools.js、app.js 工具路由与共享元素，离场、计时和竞态 | [#260](https://github.com/WYJ0904/thewyj.uk/pull/260) / [5ca811fb](https://github.com/WYJ0904/thewyj.uk/commit/5ca811fbf0107e6939bf5b6e1b81609bc291ab85) / [CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/50468943592) |
| 61 底部面板 | 55 / 61 | codex/task61-bottom-sheet | 原 sheet 适配器、焦点、滚动锁与关闭回调 | [#261](https://github.com/WYJ0904/thewyj.uk/pull/261) / [670f00d6](https://github.com/WYJ0904/thewyj.uk/commit/670f00d635ce832255becb52c8eb667a64316afc) / [CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/50468591263) |
| 62 流体导航 | 53 / 62 | codex/task62-fluid-navigation | 导航、分段控件指示器、选中态与头部高度观察 | [#259](https://github.com/WYJ0904/thewyj.uk/pull/259) / [e533c6a3](https://github.com/WYJ0904/thewyj.uk/commit/e533c6a34aa750e1bf70509fab829a4c75c26fbe) / [CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/50467611433) |
| 63 列表连续布局 | 55 / 63 | codex/task63-list-motion | 依赖 Task61。财务及通用列表，禁止改金额、写入或撤销语义 | [#264](https://github.com/WYJ0904/thewyj.uk/pull/264) / [02227491](https://github.com/WYJ0904/thewyj.uk/commit/02227491c6d1b61af864609565fdeb2677559aca) / [CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/50474494118) |
| 64 滑动快捷操作 | 53 / 64 | codex/task64-swipe-actions | 依赖 Task62。通知和财务横向操作，复用确认与撤销 | [#263](https://github.com/WYJ0904/thewyj.uk/pull/263) / [dcaebf10](https://github.com/WYJ0904/thewyj.uk/commit/dcaebf105ffcc4f5007cae9b5ddd45e656d0e2c2) / [CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/50472783907) |
| 65 下拉刷新 | 56 / 65 | codex/task65-pull-refresh | 状态页和 Web 更新日志、触摸取消、重试与失效响应 | [#257](https://github.com/WYJ0904/thewyj.uk/pull/257) / [b3e2f5b4](https://github.com/WYJ0904/thewyj.uk/commit/b3e2f5b4f61eea3f459adcc33d5c14c5baed29c0) / [CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/50467836737) |
| 66 日语学习卡 | 57 / 66 | codex/task66-learning-card-motion | 课程词汇块，保留列表、读音和练习同步，英语回归 | [#258](https://github.com/WYJ0904/thewyj.uk/pull/258) / [8e0e2168](https://github.com/WYJ0904/thewyj.uk/commit/8e0e21688b10a2aa71d486779fe5b4fc434f8762) / [CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/50467703262) |

集成分支 codex/aeris-motion-integration 在独立 worktree 内保留所有来源提交和 Task58 的正式验收回执。每次以原始分支 HEAD 为父提交，对齐资源查询后复核源码差异，最终统一生成版本和摘要。没有独立业务部署权限的分支保持 Draft。原生产版本在审核完成前不动。

## 交叉检查

- Task59 的胶囊和 Task65 的手势必须在 hidePrimaryScreens 中分别收起和释放。Task60 使用工具界面捕获，Task61 接管原 sheet，Task62 接管原指示器，Task65 仅挂在支持刷新且只读的页面。
- 首次组合发现 Task65 六个动态词条无法由静态调用检查确认。保留原断言，改为明确状态映射。
- Task66 首版单列 cards.js，离线校验和 Hosted 静态检查发现未安装模块。已收回现有课程入口，不增加独立安装模块，原合同通过。保留原课程冷离线会话恢复限制。
- Task63 与 64 各有独立前置条件。Task67 及后续商业任务未授权。

## 联合候选 v2026.12.19.3

- [工作台退役与升级实测](WORKSPACE_GRID.md) 随第二阶段同窗验收。保留 Task52 网格动画和偏好协议，移除专属控制器和对应 SW 成员。最终列表 140 个必需地址，131 项完整性校验。三语更新日志保留旧版历史。
- 预演修正 Task59 的页面位置恢复时序和触控尺寸。独立候选的 Maven Central 429 两次都保留了日志，只有失败的依赖构建定向重跑，第三次成功。Task59 的新配置访客首轮超时，原条件复测通过。
- 合并 Task64 时保留 Task65 下拉刷新，两者与 Task52 拖拽共用手势所有权。集成前一轮组合中 22 项单测、滑动、故障恢复和生命周期通过。Task63 在列表控件更新时维护分页、等待状态和撤销，更新后由 Task64 复核当前行。关闭搜索时同时保留立即离场、终止重排和清空查询。
- Task63 本地 Node 转发 D1 的超时保留在[来源报告](../task63/README.md)，编译后的 Pages Functions 测试独立记录。
- 本轮只从仓库根目录构建。在全部门禁核实前维持 a3ef3580 的 v2026.12.19.2，回滚部署为 30d47223-6a22-4174-8293-17b217d89ab8。联合候选的 Hosted、Git Preview、正式发布和主线验收分别记入 [#262](https://github.com/WYJ0904/thewyj.uk/pull/262)。
