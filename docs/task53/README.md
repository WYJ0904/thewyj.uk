# Task53 · 学习与工具工作空间

基于 [Task52 合并提交 930d7ae8](https://github.com/WYJ0904/thewyj.uk/commit/930d7ae8f80684e974851e7eedb8dc2a33571181)，[主线 Core CI 成功](https://github.com/WYJ0904/thewyj.uk/actions/runs/50448602042)。本分支交付 Web 候选。PR 的 Checks 和交付回执记录对应提交的 Hosted CI、Pages Preview 和待办。集成、最终版本号、路线图、更新日志、上线归 Task58。保留 Task26 CLOSED_WITH_OWNER_WAIVER、Task51 历史例外及 DS Task13 的独立问题。

[操作录屏](navigation.mp4) · [中文首页](home-1440-zh-CN-light.png) · [英文小屏](home-320-en-dark.png) · [日文学习](study-390-ja-dark.png) · [英文工具](tools-1440-en-dark.png) · [手机抽屉](drawer.png) · [偏好](preference.png)

## 行为和取舍

- 原首页和 `/select` 继续承载个人仪表盘、搜索及用户快捷方式。普通登录默认在首页问一次。账户设置的「外观与偏好」可指定本设备登录后打开的空间。显式深链接优先。保留搜索、通知、账户、会员和公共 URL。保留原访客入口。
- 学习包含语言、课程和知识库。工具包含工具箱、工作流、剪贴板、传输和账本。学习初始页是语言选择。工具会员从工具箱开始，其他账户从可用的文件传输开始。访问收费功能仍走原校验。管理员可从账户菜单或公共侧栏进入独立后台。后台不展示两个空间的功能组。
- 桌面侧栏和窄屏抽屉使用同一组真实链接。手机面包屑提供单击切换，保留原生后退手势、抽屉焦点管理和系统返回。P07 关闭时保留侧栏切换。复用 I07、Task52 的页面进入、按压和减弱动效路径，无新动画库，没有加入 Task60 或 Task62。
- `aerisWorkspaceDefault:v1:<id>` 只存本机账户选择。退出、会话撤销及账户变化清空 `aerisWorkspaceVisits:v1` 的标签页访问记录。后者仅保存账户标识、会话代次、已知页面、滚动量和白名单子页信息。课程仅保留合法 course、lesson。分享、管理页和带参数的传输链接不写入该记录。刷新仅对匹配的目标恢复位置。
- 每次用户主动切换新增历史条目，登录落点替换登录项。后退与前进遵循原有 History 入口并检查会话代次。工具正文、文件和输入状态由原编辑器保管。同一用户返回同一局部工具时保留编辑器节点。离开账户时清空它。未提交的答题内容仅在当前文档的学习运行态中恢复。浏览器完整重载后不重新选择本地文件，也不自动重放上传、付款或分享操作。

## 研究与设计审查

[Notion 的空间切换](https://www.notion.com/help/create-delete-and-switch-workspaces) 和 [Slack 的空间入口](https://slack.com/help/articles/1500002200741-Switch-between-workspaces) 提供了固定位置切换的参考。Aeris 只有两个空间，一步切到另一侧即可。[Apple HIG](https://developer.apple.com/design/human-interface-guidelines/tab-bars) 对应各区域保留导航状态，[自适应导航案例](https://developer.android.com/develop/ui/compose/layouts/adaptive/build-adaptive-navigation) 对应按可用宽度替换导航位置，[MDN History API](https://developer.mozilla.org/en-US/docs/Web/API/History_API/Working_with_the_History_API) 对应 push、replace 与 popstate 的职责。

沿用 [I01](../ui-rebuild/i01/DESIGN_SYSTEM.md)、[P07](../p07/P07_PHASE1_VISUAL_REWORK_REPORT.md)、[I07](../ui-rebuild/i07/MOTION_ARCHITECTURE.md)、[Task45](../task45/README.md)、[Task52](../task52/README.md) 和 [Task51](../audit/task51/FINAL_DELIVERY_REPORT.md)。frontend-design 用于入口层级，design-taste-frontend 用于对齐、密度和删减文案，impeccable 用于多尺寸实拍，hallmark 用于保留品牌与既有操作，ui-ux-pro-max 用于触摸、焦点和返回路径。Hallmark 对整份旧页面与样式的独立扫描仍报 12 项失败，涉及既有嵌套、文案、静态图片路径、样式标记和颜色。新控件有五条非四像素间距提示，沿用侧栏和窄屏留白。未把该审查列为通过。既有英文命令和搜索框文字截断由 Task55 处理。

## 可复验的本地证据

使用 Task37 临时 D1、Miniflare 和真实 Pages API 处理器，均为合成账户。Chrome 159.0.8154.59。所有测试均在独立 worktree 的本地回环地址执行。

| 范围 | 结果与边界 |
| --- | --- |
| [视口矩阵](matrix.json) | 320、390、768、1024、1440、1920 × 中英日 × 明暗共 36 组。逐组操作首页、学习、工具，检查页面宽度、唯一当前项、入口大小、切换及手机顶栏。另测触摸抽屉与传输返回。 |
| [操作流程](flows.json) | 键盘、鼠标、双滚动位置、后退前进、刷新、词表、文本工具、实际 FileList 与参数、账本和传输子页、三种默认值、深链接、退出换人、会员拦截、管理员、旧 /select、撤销会话、匿名分享读取。 |
| [离线](offline.json) | 实际 Service Worker 控制下断网重载，受保护页等待会话验证，联网回到工具，返回学习保留词表。 |
| 工程检查 | 路由、核心、I03、I05、I07、动效、仪表盘、旧 UI、工具、会员、语言、SW 共 60 项通过，另有 Task45 的 28 项语言检查通过。模块图 99 文件 315 导入，存储合同 41 个键族。异步反馈、功能覆盖与仓库审计通过。 |
| 证据限制 | 浏览器中的 Android 导航桥、触摸和减弱动效模拟。未在实体手机或原生 WebView 验收。未穷举每个业务编辑器、支付、后台操作或历史客户端。未改 Android、D1 schema、权限、权益、生产配置或 CI 断言。 |

首次 1024px 切换键只有 40px，已提高至 44px 并按原断言复测。320px 主题键换行已修复。前进位置用例最初两个目标都触底到 360px，改成先测得真实位置再滚至其一半，保留两次位置必须不同和恢复偏差小于 3px 的断言。录屏由独立合成浏览器会话产生，去掉启动等待，不含登录输入。

```sh
node --test qa/task53/navigation.test.mjs local-backend/test_core_js.mjs local-backend/test_i03_public_pages.mjs local-backend/test_i05_workspace_shell.mjs local-backend/test_motion_js.mjs local-backend/test_home_widgets_js.mjs local-backend/test_i07_motion_engine.mjs local-backend/test_v6_ui_contracts.mjs local-backend/test_tools_js.mjs local-backend/test_membership_js.mjs local-backend/test_language_js.mjs qa/p07-release/sw-install.test.mjs
node --test qa/task45/locale.test.mjs
node qa/task53/browser.mjs matrix
node qa/task53/browser.mjs flows
node qa/task53/browser.mjs offline
node qa/task53/browser.mjs demo
node scripts/check_js_module_graph.mjs
node scripts/check_storage_contract.mjs
node scripts/audit_async_interactions.mjs
python scripts/functional_audit_gate.py
python scripts/repository_audit.py
npm run build
node qa/aeris-release/ci-pages-build.mjs artifacts/task53/pages.json
```

## 首次 CI 与复核

[首次 Cloud-only 作业](https://github.com/WYJ0904/thewyj.uk/actions/runs/50454209256/job/155679150498) 在 `qa/aeris/home-widgets-browser.mjs:13` 失败。品牌与首页菜单重复标记为 home，第一个链接的 aria-current 为空。保留原断言，侧栏品牌改用顶栏品牌相同的 data-site-nav 链接，首页菜单独占 data-v3-nav 的 home 键。新增浏览器检查验证唯一菜单、切换至更新日志再点品牌返回并恢复选中态。首版的 [Git Preview](https://071442f9.thewyj-uk.pages.dev) 只做匿名检查。附加本地 Chrome 双标签页退出换人和 WebKit 27.2 触摸、草稿、后退前进通过。最终 CI 与 Preview 以 PR 对应提交的回执为准。

Task58 在集成时发现旧分组改名后遗留两条未使用的消息。本分支也复现了 Task45 调用方检查失败，仅删除 nav.productivity 与 nav.devices 两个已无调用的标题。该测试按原断言复跑 28 项通过。

I08 加测发现首版改动影响 17 个旧菜单项固定顺序。按旧 DOM 顺序重新分组，保留全部 SVG 和身份检查。知识库仍属学习空间，工具空间隐藏该项。原样执行 `node --test local-backend/test_i0*.mjs qa/task45/locale.test.mjs qa/task53/navigation.test.mjs`，67/70 通过。三项失败均在 I02，另取 930d7ae8 原测试、6 份 CSS 和 index.html，复现相同的未定义令牌、复选框与单选框样式规则及 product-ui.css 的 9 处 !important 问题。已交 Task55 与 Task58 核对。此项独立于上述 88 项检查，未放宽或跳过断言。

## Task58 集成

主实现 `c8c278a1`，随后 `2d23c5fa` 由既有脚本替换 84 个文件的资源标识并生成摘要。基于 930d7ae8 的构建检查核验 302 个白名单文件、81 个核心资源、110 个安装资源和 101 个摘要，资源标识 `20261219-aeris-task53-navigation`，发布摘要 `15b17273baaaa069666d41bc97a5ed33cd4d1d5018e4ba171cb1f5c6e9ffb2f5`。无二进制资产变化。

合入时按职责迁移 app.js 的会话、路由和启动钩子，保留 tools.js 同一用户编辑器恢复和清理、router.js 状态模型、design-system.js 导航绑定、index.html 控件、三语词典和 workspace-experience.css 的末尾局部样式。与 Task54、55、57 交界为入口、工具延迟加载代理和样式顺序。合并后统一生成发布资源 URL 和完整性摘要，再跑上述浏览器与离线用例。回退时撤销本功能与对应生成改动并由集成方重建同一版本完整资源集。旧客户端忽略新增键，无需数据库回滚。
