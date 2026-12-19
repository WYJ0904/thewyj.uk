# Task58 · Aeris Web 集成验收与发布记录

**状态为准备中，生产窗口关闭。** 2026-12-19 14:04 北京时间首次登记。目标截止为 12 月 20 日 08:00。最终证据按候选、PR、合入后主线、部署和访客验收分别登记。测试日志与合成数据留在各 worktree 忽略路径，禁止把配置文件、浏览器用户目录或原始请求上传。

## 起点与历史门禁

- 已核对固定工作区说明、暂停交接、路线图和 Task51、Task52 记录。此次恢复范围为 Aeris Web。Task26 保留 `CLOSED_WITH_OWNER_WAIVER`，Task50 独立验收未关闭、实体 Android PARTIAL，Task51 历史例外继续保留，DS Task13 遗留问题独立。无原生、DS、财务 AI 或 Task67 及以后授权。
- [PR #249](https://github.com/WYJ0904/thewyj.uk/pull/249) 的 `05b2c0bc` 合并为 [930d7ae8](https://github.com/WYJ0904/thewyj.uk/commit/930d7ae8f80684e974851e7eedb8dc2a33571181)。无未解决 review thread。开放的旧 issue #2 与本轮分开。[PR CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/50447100860) 八项适用、两项条件跳过。[主线 CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/50448602042) 三次尝试合计十项成功。Task52 线程已关闭。
- Task52 初版 P6 失败后修复。主线首次 Maven 429、390px 管理页标签几何、工具箱返回超时，第二次英语 setupView 触摸可见性失败，第三次通过。五份日志已保存。P07 开启时标签最窄 47px 的既有问题交 Task55 核查。未把三个浏览器失败归为基础设施。
- 只读 Pages 项目核查确认 Git 生产部署 `d9c3cf74-35bb-446c-8426-7b9ee9197217` 对应上述 merge，完成于 13:24:33 北京时间。v2026.12.19.1，资源 `20261219-aeris-task52-motion`。[主线 Linux 审计](https://github.com/WYJ0904/thewyj.uk/actions/runs/50448602042/artifacts/17293582976) 的 302 项与 Git blob 一致，树摘要 `666dd873acdef2b4e8e7ca1073a63324c734ff9d4efb228a5634fa35f521fffc`。线上 135 个 URL 原始字节全部一致。访客 status 200、匿名 auth/session 401。Windows CRLF 树摘要另计。白名单、Functions 构建、99 个模块 315 条导入无环、28 条 SW 与二进制合同本地通过。

## 开发登记

各 worktree 位于 `%USERPROFILE%/.codex/worktrees/aeris-taskNN/thewyj.uk`，NN 取下表编号。以下是首次只读登记，基线均为 `930d7ae8`。未提交的文件不纳入候选。

| 任务 | 分支 | 接口和文件责任 | PR / Hosted CI / Preview |
| --- | --- | --- | --- |
| 56 | codex/task56-server-common | Functions 请求、验证、错误、日志与 D1 公共层。维持 API 状态、字段、认证及幂等 | 开发中，均待交付 |
| 54 | codex/task54-js-architecture | app.js 模块提取、初始化、导出和销毁。与 53 保留路由语义，与 57 保留加载入口 | 开发中，均待交付 |
| 55 | codex/task55-css-architecture | CSS 层次、变量、响应式和管理页。保留导航专属样式及加载顺序 | 开发中，均待交付 |
| 53 | codex/task53-workspace-navigation | router、design-system、工作空间 HTML、历史与草稿恢复。保持原深链接和权限 | 开发中，均待交付 |
| 57 | codex/task57-loading-performance | 初始化时机、动态入口、SW 安装与缓存、弱网和失败恢复 | 开发中，均待交付 |
| 58 | codex/task58-integration | 逐项集成、公共冲突解决、发布版本、三语日志、最终资产、路线图、验收和唯一发布窗口 | 准备中，均待交付 |

## 集成与停止条件

1. 锁定每项 Draft PR 的基线、提交和测试结果，复核源码与断言。暂按表中顺序在集成分支合入，变更顺序需记录原因。每次核对最新 main 和候选父提交。禁止重写分支。机械版本替换独立审查，保留新模块、动态入口和每个业务修改。勿整文件采用单边版本。
2. 合并 app.js、index.html 和 CSS 时先核实启动顺序、路由事件、组件类名、加载依赖。SW 必须按最终代码重新生成摘要，检查离线清单增减、字典、三语日志及同版本不可变性。由仓库根目录运行 `npm run build`、`npm run cf:check` 和 Pages 审计。构建输出固定为 `.wrangler/pages-output`。
3. [验收矩阵](MATRIX.md) 全部复核。锁定最终 SHA、Hosted CI、Git Preview ID 和 Linux 清单。保存失败作业日志，产品问题修复后重新验证。只有确证的基础设施失败可有限定向重跑。真实门禁未关则停止发布，继续安全工作。
4. Git main 已开启自动部署。五个来源 PR 不分别发版。满足门禁后仅一次合入集成 PR，锁定前重核基线、生产 SHA 和回滚目标。预留至少 90 分钟做主线 CI、部署、烟测或恢复，最晚 06:30 北京时间评估是否仍可开窗。期间冻结其他生产动作。不能以截止时间代替验收。
5. 生产核对 merge tree、每个 CI 作业、Pages 部署 ID 和来源、版本、公开端点、所有静态字节、访客页和已安装旧 SW 离线升级。未完成则不得关闭。生产禁止实户写入。回收本任务的临时浏览器与隔离资源，保留审计和回执。
6. 若出现资源混版、旧 SW 无法升级、启动失败、鉴权或关键业务回归，冻结新发布。先核对当前生产仍为本次上线及前一成功部署仍为登记目标，保留日志，用 Pages 恢复已验证的完整前版，复跑原资产、API、访客、旧缓存和离线检查。以独立 revert PR 同步 main，另行协调其自动部署，禁止强推或数据库回退。涉及不可逆数据、密钥或重大风险时仅暂停该操作。

## 后续线程

Task58 完整验收前不启动第二阶段。已核对用户另建的 59–66 专用线程，避免双重建树和重复提交。58 负责 59 和统一发布，54 对接 60，55 对接 61 再 63，53 对接 62 再 64，56 对接 65，57 对接 66。专用线程已知悉等待边界。共享额度初查剩余 98%，余量 10% 停接新任务，5% 停模型密集工作。

## 首轮基线，2026-12-19 14:15 北京时间

- 仅访客的生产 Chrome 配置已封存于忽略目录。日文、暗色、减少动效、390px，旧版在线加载、离线由原 SW 响应 200、恢复在线且语言和版本一致。没有生产账户写入。实际升级仍待候选上线。
- 隔离 Chrome 159.0.8154.59 试跑 23 项，22 成功，P07 开启时中文 390px 管理标签几何失败，最窄 47px。关闭时 172px。原断言要求全宽可见且各自至少 120px，已交 Task55。英语错题与设置触摸切换以及临时聊天返回工具箱通过，未重现历史 CI 的完整失败序列。
- Task38 rooms / files、Task40 sync、Task41 fairness、Task42 automation、Task44 contracts / transport / retention 共八个本地脚本均成功。使用模拟 Telegram 传输，未投递真实消息。Task33 原离线恢复脚本八个场景通过，临时副本只调整 Windows 启动和截图输出位置，九张历史截图未改动。
- Chrome 冷启动 /trial 首轮各五次。桌面 ready、FCP、采样 LCP 中位数分别为 2061、1948、2072 ms，移动节流分别为 11808、11632、11824 ms，两组均为 74 份 JS/CSS、解码 4064319 B 中位数。主机同时运行多线程测试且观察到 CPU 满载，不从这些时间单独推断性能变化。移动有两次采样时只有 72 份 JS/CSS。记录原始网络条目，并在同一条件下复测。
- 记录位于本机本 worktree 的 artifacts/task58。checkpoint.json 保存线程与起始生产元数据，status 下有各次工作树、PR、CI 快照，base 下有各次主线 job 记录、五份失败日志、Linux 清单和基线原始样本。CI 输出和 Chrome 配置不进入版本库。
