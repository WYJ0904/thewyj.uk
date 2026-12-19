# Task58 · Aeris Web 集成验收与发布记录

**集成候选与验收记录。** [#255 的主线 CI 和部署回执](https://github.com/WYJ0904/thewyj.uk/pull/255) 是最终发布依据。 2026-12-19 14:04 北京时间首次登记。目标截止为 12 月 20 日 08:00。最终证据按候选、PR、合入后主线、部署和访客验收分别登记。测试日志与合成数据留在各 worktree 忽略路径，禁止把配置文件、浏览器用户目录或原始请求上传。

## 起点与历史门禁

- 已核对固定工作区说明、暂停交接、路线图和 Task51、Task52 记录。此次恢复范围为 Aeris Web。Task26 保留 `CLOSED_WITH_OWNER_WAIVER`，Task50 独立验收未关闭、实体 Android PARTIAL，Task51 历史例外继续保留，DS Task13 遗留问题独立。无原生、DS、财务 AI 或 Task67 及以后授权。
- [PR #249](https://github.com/WYJ0904/thewyj.uk/pull/249) 的 `05b2c0bc` 合并为 [930d7ae8](https://github.com/WYJ0904/thewyj.uk/commit/930d7ae8f80684e974851e7eedb8dc2a33571181)。无未解决 review thread。开放的旧 issue #2 与本轮分开。[PR CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/50447100860) 八项适用、两项条件跳过。[主线 CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/50448602042) 三次尝试合计十项成功。Task52 线程已关闭。
- Task52 初版 P6 失败后修复。主线首次 Maven 429、390px 管理页标签几何、工具箱返回超时，第二次英语 setupView 触摸可见性失败，第三次通过。五份日志已保存。P07 开启时标签最窄 47px 的既有问题交 Task55 核查。未把三个浏览器失败归为基础设施。
- 只读 Pages 项目核查确认 Git 生产部署 `d9c3cf74-35bb-446c-8426-7b9ee9197217` 对应上述 merge，完成于 13:24:33 北京时间。v2026.12.19.1，资源 `20261219-aeris-task52-motion`。[主线 Linux 审计](https://github.com/WYJ0904/thewyj.uk/actions/runs/50448602042/artifacts/17293582976) 的 302 项与 Git blob 一致，树摘要 `666dd873acdef2b4e8e7ca1073a63324c734ff9d4efb228a5634fa35f521fffc`。线上 135 个 URL 原始字节全部一致。访客 status 200、匿名 auth/session 401。Windows CRLF 树摘要另计。白名单、Functions 构建、99 个模块 315 条导入无环、28 条 SW 与二进制合同本地通过。

## 开发登记

各 worktree 位于 `%USERPROFILE%/.codex/worktrees/aeris-taskNN/thewyj.uk`，NN 取下表编号。以下为候选检查点，基线均为 `930d7ae8`。未提交的文件不纳入候选。

| 任务 | 分支 | 接口和文件责任 | PR / Hosted CI / Preview |
| --- | --- | --- | --- |
| 56 | codex/task56-server-common | Functions 请求、验证、错误、日志与 D1 公共层。维持 API 状态、字段、认证及幂等 | [#250](https://github.com/WYJ0904/thewyj.uk/pull/250) 6142d9f2 · [CI 通过](https://github.com/WYJ0904/thewyj.uk/actions/runs/50453858665) · [Preview](https://c73d7ff9.thewyj-uk.pages.dev) |
| 54 | codex/task54-js-architecture | app.js 模块提取、初始化、导出和销毁。与 53 保留路由语义，与 57 保留加载入口 | [#253](https://github.com/WYJ0904/thewyj.uk/pull/253) 7c2f1b5e · [CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/50458696903) · [Preview](https://d06c050c.thewyj-uk.pages.dev) |
| 55 | codex/task55-css-architecture | CSS 层次、变量、响应式和管理页。保留导航专属样式及加载顺序 | [#252](https://github.com/WYJ0904/thewyj.uk/pull/252) f54b0940 · [CI 第二次通过](https://github.com/WYJ0904/thewyj.uk/actions/runs/50454631198) · [Preview](https://170983fb.thewyj-uk.pages.dev) |
| 53 | codex/task53-workspace-navigation | router、design-system、工作空间 HTML、历史与草稿恢复。保持原深链接和权限 | [#251](https://github.com/WYJ0904/thewyj.uk/pull/251) 3c6988bb · [CI 通过](https://github.com/WYJ0904/thewyj.uk/actions/runs/50456072081) · [Preview](https://ceaee5b9.thewyj-uk.pages.dev) |
| 57 | codex/task57-loading-performance | 初始化时机、动态入口、SW 安装与缓存、弱网和失败恢复 | [#254](https://github.com/WYJ0904/thewyj.uk/pull/254) ac2a7fda · [CI 通过](https://github.com/WYJ0904/thewyj.uk/actions/runs/50455852304) · [Preview](https://3809bea3.thewyj-uk.pages.dev) |
| 58 | codex/task58-integration | 逐项集成、公共冲突解决、发布版本、三语日志、最终资产、路线图、验收和唯一发布窗口 | [#255 验收和发布回执](https://github.com/WYJ0904/thewyj.uk/pull/255) |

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

## 候选检查点

2026-12-19 14:58 北京时间。集成分支由主线 930d7ae8 建立。各来源原始提交作为祖先保留，合并前仅在本地子提交中对齐静态版本和生成摘要。未向共享 Preview 发布这些过渡提交。架构代码、导航、样式和加载策略逐项合并后统一生成资源标识。所有源 PR 独立保留，最终回执在集成 PR 更新。

- Task56 纳入 435f54e8。合入后 23 项服务端及 D1 专项通过，147 个 405 响应摘要与原始基线相同，Functions 编译通过。维护 Worker 的源码与健康检查纳入合同复测，无部署或定时运行。
- Task53 原 [50454209256](https://github.com/WYJ0904/thewyj.uk/actions/runs/50454209256/job/155679150498) 识别到侧栏品牌与首页菜单共用身份，已分离。两个过期分组词条触发原语言测试，核对调用后移除。恢复原 17 项 DOM 与键盘顺序，保留按工作空间过滤。原 I08 和语言测试通过。
- Task54 模块提取与 Task53 的集成保留了未提交答案仅驻内存、同账户编辑器复用与切换清理。Task57 的政策重试依赖 Task54 已移除的超时常量，恢复导入后原 23 项通过。管理页标签最窄 179px / 174px，分别为 P07 开启和关闭。Task55 合入后的 I02 本地 6/6 通过。
- Task54 [首次慢网安装](https://github.com/WYJ0904/thewyj.uk/actions/runs/50455735654/job/155683915851) 超出 45 秒。减少十个模块请求后，集成保留原 110 个 URL、101 条完整性键的有序指纹，另有 26 项架构和 4 项加载资源。对照保留的 4574 个三语词条内容一致，新增 13 项。e7b43a86 本地原 slow 测试为 44164 ms，余量很小。旧 SW 在样式 503 和词库缺失、损坏时均保留，正确安装后离线可启动，草稿恢复、队列一次同步及账户与设备隔离已测。
- Task55 [首次工具箱作业](https://github.com/WYJ0904/thewyj.uk/actions/runs/50454631198/job/155680472945) 记录偏好接口 HTTP 500。来源线程已定向重跑一次。服务端记录的 146 个请求为 200，代理断连没有可关联 ID，尚不能确认因果。保留原记录和断言。
- Task57 原路由测试揭示普通会员访问管理路径时提前请求 console.js，未见管理 API 请求。后台模块改为权限判断后按需加载，复核请求代次和会话。集成额外复测模块 503 后后台保持关闭、用户重试一次且同版本加载。
- 73292df1 为 v2026.12.19.2 代码候选，资源 `20261219-aeris-task58-workspaces`，334 个白名单文件，140 个必需 URL，131 条摘要。发布摘要 `4efa4aa0cdbca0c2e614a33c510bd13a519e3979e0ff46414d5087380b4a1fb9`。正式门禁以最终提交和实际主线、Pages 回执为准。

### Preview 数据库修复

旧 Task52、Task53 和 Task56 Git Preview 的匿名 GET /api/v1/tools 均返回 503 task47_schema_not_ready。Task56 首次关联号为 `a6cb3f6d-4180-46e5-914c-94a38c642a8d`。项目 Preview 指向 wyj-cloud-preview，区别于生产。经 Pages 资源核查仅四个 Preview 环境复用此库。wyj_d1_migrations 停在 0061，Task47 元数据、表和触发器均缺失。隔离 SQLite 重放前 61 个脚本并重复执行 0062，无已有对象变更和外键错误。Task47 Miniflare 套件通过。仅在 Preview 用限定单文件的 Wrangler 迁移计划应用原 0062，复核架构版本 1。三处原路径均恢复 401 bearer_token_required，Task56 复测关联号 `652f3dc2-7e00-4680-bfb2-2c9eb36d36f9`。生产前后均为 401。未改配置、密钥、开关或生产数据。未把共享 Preview 的 0063–0067 当作已应用，依赖这些表的认证场景使用隔离数据。

## 集成复验

[集成 PR #255](https://github.com/WYJ0904/thewyj.uk/pull/255) 记录最终 SHA、各次 CI 与实际部署。以下代码点用于区分修复前后。更新索引不会追认未测项目。

- [83878e6b](https://github.com/WYJ0904/thewyj.uk/commit/83878e6bd3822693ab30eb490038da8f09235c68) 的 [首轮 CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/50457341393) 为 7 项成功、1 项失败、2 项按原规则跳过。浏览器和 Pages 成功，[JavaScript 作业](https://github.com/WYJ0904/thewyj.uk/actions/runs/50457341393/job/155688778985) 在 Task26 账户删除脚本失败。原脚本仍从 app.js 提取迁出的函数。另行复现错题复判的旧函数定位错误。采用 c8e79ea8 调用真实会话清理函数并验证复判源码非空，保留原业务断言并增加本人和他人草稿隔离。完整 `npm run test:task26` 本地通过。该结果不改变 Task26 的历史例外。
- 首轮 [Git Preview](https://c92d06f0.thewyj-uk.pages.dev) 对照 Git 和 Linux 两次构建的 334 行，165 个静态 URL 与 4 个 API 通过。五个访客页面各测 3 种语言和 2 种宽度主题组合，30 项通过。核对三语更新日志、上一版本、无水平溢出、试用页 JSON 输入与动态错误、离线重载与重连。仅测访客。
- [#253 应用作业](https://github.com/WYJ0904/thewyj.uk/actions/runs/50457868916/job/155690687221) 曾在免费用户关闭单词上限提示后停留于会员页。首轮集成应用作业通过，但在临时 D1 加入迟到 input 后用原 8 秒上限复现。进入会员页后语言已清空，隐藏视图刷新仍抢占提示记录。c5216b5f 仅允许已选择学习语言时自动提示，保持 15 词限制、服务端拒绝和用户草稿。最终复测见 PR。
- [Task55 首轮](https://github.com/WYJ0904/thewyj.uk/actions/runs/50454631198/attempts/1) 的 500 与服务端同一请求未能关联。[第二次尝试](https://github.com/WYJ0904/thewyj.uk/actions/runs/50454631198/attempts/2) 及首轮集成原工具箱作业均通过。原线程无完整因果证据时已定向重试一次，没有因此认定为已证实的基础设施故障。
- Task54 直接突发调用工具箱的高压样本在原基线及来源分支均观察到请求超时。逐次等待的 20 次均成功。保留 [来源记录](../task54/REPORT.md) 和正常路由下的独立结果。

### 访客试用页冷启动

[交替实测样本](performance.json) 使用相同后端、临时 D1、Chrome 159 和相同的 JSON 校验操作。对比 930d7ae8 与 cc2cb649 两个前端快照，后者和首轮集成 83878e6b 的公开字节相同，早于最后的提示守卫。每组五次，中位数如下。

| 环境 | ready ms | FCP ms | 采样 LCP ms | JS/CSS 请求 | 解码字节 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1440 浅色，基线 | 1799 | 1812 | 1812 | 74 | 3975805 |
| 1440 浅色，集成 | 1734 | 1740 | 1740 | 86 | 3458702 |
| 390 暗色、受限网络和 CPU，基线 | 8422 | 8424 | 8424 | 74 | 3975805 |
| 390 暗色、受限网络和 CPU，集成 | 9025 | 9020 | 9020 | 87 | 3737740 |

桌面 ready 中位数缩短约 65 ms，节流组增加约 603 ms。拆分减少首屏解码字节，增加了同步图中的请求，额外往返在延迟较高时可能抵消字节收益。主机仍有并发负载，不能据此作因果或全站加速结论。未测实体设备。

### R2 发布候选

代码提交 `49172e9bb7621757d61c4714e6a4d42ab4441171`，Web v2026.12.19.2，资源 `20261219-aeris-task58-workspaces-r2`。本地白名单 334 项，核心 81、安装 140、摘要 131。发布摘要 `8be4e4b191737c6cb4be161997035805b417db5b75cda1e87eac4ace5fdd91ee`。与首轮集成共用业务基线，本次修正迟到事件触发重复会员提示，重生成独立标识，不复用首轮缓存。

首轮本地 Chrome 六组路由共 130 项通过，含管理标签 P07 开关。R2 原 8 秒超额返回用例已通过，单独补发隐藏输入事件，在 P07 开关两种条件下均回到英语页面，实际开局请求均保持 403。Task54 新增的回归另验证同步复判刷新、两次返回、保留 16 个原词且未开局。没有修改额度、语言会员或授权判断。

最终 CI、Preview、主线合并和生产验收按 [#255 的回执](https://github.com/WYJ0904/thewyj.uk/pull/255) 逐项判定。R2 记录不代表已经发布。

### R3 发布候选

R2 [7e6ab016 的 Core CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/50459027965) 已通过，八项成功、两项按原条件跳过。[Preview](https://e743405b.thewyj-uk.pages.dev) 的 334 行构建清单、165 个静态 URL、四个 API、30 个访客组合和日文离线重载均核对通过。本地 130 个路由与操作检查、324 组布局和 81 个组合测试通过，Task26 套件与原 Task33 的八个恢复场景再度通过。布局断言未覆盖文案翻译。人工检查英文 320px 截图发现已购套餐保留中文，进一步实测发现账户页切换语言后仍保留旧名称。未把 R2 作为正式发布版本。

- fc2f05ad 让仪表盘、侧栏和账户详情复用已审核的名称映射。仅在套餐代码与原文相符时翻译，自定义名称保留原文。未改账户、套餐、定价、购买、会员权限和数据表。隔离本地 D1 的内置及自定义套餐各切换三种语言，两个页面和侧栏全部通过。原结账语言回归和会员测试通过。
- 代码 `5b8829f01075789d3e64dee2256e6d00bd8981bd`，资源 `20261219-aeris-task58-workspaces-r3`。126 个 ES 模块、448 条导入、41 个存储键族。334 个白名单文件、81 个核心 URL、140 个安装 URL、131 条完整性摘要。发布摘要 `6bb87c887f36d8877e8f1220e38ec5141269fa482542745a5ca4cd0860496aa9`。
- 五项来源 PR 的最新提交均已通过适用的原生 Core CI。最终 R3 门禁需独立核对 [#255](https://github.com/WYJ0904/thewyj.uk/pull/255)。合入后以该 PR 的生产回执核实部署和主线结果，不能用来源或 R2 结果替代。

### R3 的测试修正

[66bc03bc 的 Hosted CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/50460595566) 通过七项，两项条件跳过。[JavaScript 作业](https://github.com/WYJ0904/thewyj.uk/actions/runs/50460595566/job/155699027388) 在 07:43:00.616 UTC 记录 Task47 第七次请求返回 200，预期为 429。原测试跨真实时钟执行，未固定 60 秒窗口。该次 Hosted 日志没有逐请求窗口，不能直接证明每个请求的时间。

隔离 D1 将六次请求放入同一窗口，账户计数为 6，两个令牌分别为 3。第七次请求跨过 1 ms 的窗口边界后复现原失败，数据库新增下个窗口两个计数 1。修正测试仅固定 Date，保留所有 HTTP 状态、每账户及每令牌限额、每日配额、重试字段与 D1 操作。第七次先在同一窗口验证拒绝，再跨到下一窗口验证恢复。完整 Task47 本地套件通过。没有修改服务端限流、计费或生产数据。

R3 Preview 前两轮只读校验分别出现一次首页连接重置和一次启动图下载超时。保留原始失败，未改时限。第三轮原样 165 个 URL 及四个 API 一次通过。访客三语 30 项、SW 控制、日文离线与恢复均通过。后续仅修测试和记录，发布前仍核实最终 SHA 的独立 CI 与 Git Preview。
