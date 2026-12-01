# Aeris V6.3 Phase 8 管理员后台交付报告

## 分支与验收地址

- P8 分支 `hydrogen/v63-phase8-admin-redesign`。Antigravity 原始产品提交为 `e542b90995046224a5e4c0f78dbd7090b19fff47`，其直接父提交为指定的 P7 基线 `2027572e64cddabf3383d1d36db37f95f45a983c`。Stacked Draft PR 以 `hydrogen/v63-phase7-account-redesign` 为基分支。 [P8 Draft PR #190](https://github.com/WYJ0904/thewyj.uk/pull/190) · [P7 Draft PR #188](https://github.com/WYJ0904/thewyj.uk/pull/188)
- Hosted Preview 管理后台和不可变部署地址。 [P8 管理后台](https://v63-phase8.thewyj-v63-p6p9-preview.pages.dev/admin) · [修复版部署 912c7d00](https://912c7d00.thewyj-v63-p6p9-preview.pages.dev/admin)
- 现行隔离项目为 `thewyj-v63-p6p9-preview`，分支 `v63-phase8`，源提交为 `181af602ef1581664127825feedce11a1a81ccbe`。隔离 D1 为 `aeris-v63-p6p9-preview`，R2 为 `aeris-v63-p6p9-storage`，AI bindings 为 0，Workers AI 和外发邮件均禁用。 [修复版部署回执](evidence/hosted-preview-deploy.json) · [Antigravity 原部署回执](evidence/hosted-preview-deploy-v1.json)
- 两个线上地址各有 97 个可直接取回的 allowlist 静态文件通过字节比对，覆盖 P8 改动的全部 34 个静态文件。部署 staging 的 214 个文件均与产品提交一致，文本比较允许 Git 的 Windows 换行转换。116 个 Functions 源文件与 P7 的对应内容相同，线上 `/api/status` 返回 HTTP 200 和 `environment=preview`。
- P6 和 P7 原别名各返回 HTTP 200，分别提供 `20261127-aeris-p6-transfer-v2` 和 `20261128-aeris-p7-account-v4`。
- `ASSET_RELEASE` 为 `20261128-aeris-p8-admin-v2`。对照 Git 与隔离 Preview 资源复算的 `PUBLICATION_HASH` 为 `76e554356152965db5374f4baa09c2b0d957d10644d52558c1508f87a4dce873`。80 个 Service Worker 完整性条目全部匹配，安装 shell 为 89 项。原 v1 内容与接管初始代码字节一致，等到原生 CI 实证发现 CSP 问题后才更新隔离 Preview。

## 功能与既有验证

- 用户管理、充值审核、工具统计、反馈、站内消息、邮件中心、审计日志、登录记录、角色管理和功能发布控制台共十个管理模块。保留服务端权限、会员 SKU、Task27 二次验证和既有 API。差异核对确认 Functions、迁移、Wrangler 配置、Android 和 GitHub 工作流在 P7→P8 区间与基线相同。 [功能保留矩阵](FEATURE_INVENTORY_MATRIX.md) · [参考映射](REFERENCE_MAPPING.md)
- Antigravity 的最终本地 Miniflare 与 Chromium 在原 `20261128-aeris-p8-admin-v1` 上通过 8 组后台场景。原发布哈希为 `7ed26b6567f5de1b26e60205a9be439622184196e0f2d2ac830d00b26ca5a97e`。保留 14 张截图和 4 段本地合成夹具录屏，覆盖后台表格与抽屉、会员操作、充值审核、反馈、消息、角色、功能控制台及 320–2560 px 响应式。报告中的后台入口样本为 1085 ms，低于原测试 4 秒门槛，高于文档 1 秒目标。标签切换为 33 ms。 [本地浏览器报告](evidence/verify-report.json)
- 五项技能审计保留原始发现和复测记录。P8 样式区 Hallmark 静态扫描为 0 项，三个认证后台快照复测清除了 Gate 40 输入边框对比问题。Hallmark 独立快照全项扫描仍各报 22 项并退出 1，保留该结果。复制检查保留邮件模板语法导致的既有 1 FAIL / 1 WARN，也保留早期阶段的静态发现。 [五项技能审计](FIVE_SKILLS_AUDIT.md)
- 原发布回归通过 Service Worker 浏览器场景 7/7、Python 静态 31/31、Node 单元 29/29 和功能保留检查。仓库审计曾因报告内个人绝对路径失败，路径修正后原复测与接管复核均通过。
- 接管复核通过 ES 模块图 67 个文件、121 项导入，存储契约 31 类，I05 shell 静态与单元测试 3 项，Service Worker 发布与安装单元测试 24 项。原 I05 全套浏览器测试卡在登录后的模块选择环节，随后修复本地夹具绑定的诊断已到达 `/select`。该旧套件全量重跑未有完成回执。
- 原产品提交的 CSS 末尾空白行被 `git diff --check` 标记。沿用该 CSS 文件，线上内容与对应完整性清单吻合。

## 原生 CI 发现及修复

- 初版提交 `56f8697b4c9b2f2c29661a6194f2cf788963c71d` 的两项原生浏览器作业均因工具统计比例条的内联宽度触发 `style-src 'self'`。浏览器报告的 SHA-256 与 `width:100%` 一致。原本地 P8 静态服务未启用该 CSP。 [Application 失败步骤](https://github.com/WYJ0904/thewyj.uk/actions/runs/46134785985/job/140949675569) · [Cloud-only 失败步骤](https://github.com/WYJ0904/thewyj.uk/actions/runs/46134785985/job/140949675575)
- 修复后在渲染完成时通过 DOM 样式属性设置比例宽度，沿用既有 CSP、比例计算和统计数据。在本机 Chrome 对相同严格 CSP 做前后对照，原实现触发 3 次违规，三条宽度均为 0。修复版宽度分别为 100%、60%、2%，违规为 0。复测模块图、仓库审计及 24 项 Service Worker 测试通过。
- 安全修复只改变工具统计比例条的渲染。发布标识更新和完整性清单根据现有脚本重新生成，允许清单 staging 仅上传变更的 33 个静态文件，并按同一隔离绑定编译、上传 Functions。

## Hosted Preview 权限验收

2026-11-28 18:11 HKT，在原部署上使用真实登录表单和会话 API 验证四个账号。功能发布控制台沿用 P7 的管理员权限，角色管理沿用所有者权限。保留原站点所有者、免费用户和永久会员账号。仅在核对隔离绑定后创建独立的委派测试账号，使用站点所有者二次验证执行授权，其余权限检查读取既有状态或验证拒绝路径。所有测试会话退出成功，Chrome 无未捕获运行时异常。 [v1 线上验收回执](evidence/hosted-preview-roles.json)

| 验收身份 | 后台页面 | 用户列表 | 角色管理读取 | 功能开关读取 | 所有者状态 | 账本 |
| --- | --- | --- | --- | --- | --- | --- |
| 站点所有者 | 可进入，角色管理可见 | 200 | 200 | 200 | 200 | 200 |
| 委派管理员 | 可进入，角色管理隐藏 | 200 | 403 | 200 | 403 | 403 |
| 免费用户 | 返回首页，后台入口隐藏 | 403 | 403 | 403 | 403 | 403 |
| 全功能永久会员 | 返回首页，后台入口隐藏 | 403 | 403 | 403 | 403 | 200 |

访客打开 `/admin` 跳转至 `/login`，读取用户列表返回 401。委派管理员完成二次验证后尝试角色变更仍返回 403。所有者和委派管理员的后台用户 KPI 均与 API 总数一致。实际浏览器确认所有者后台在 1440 和 390 px 无横向溢出。免费与会员页保留相应的权益标识与账本权限。四组凭据交由所有者通过本机权限保护文件读取。

2026-11-28 18:38 HKT，修复版上复用同一组四个账号，前表的权限和真实登录均通过。管理员与委派管理员的工具统计 API 返回 200，两者浏览器打开工具统计前后 CSP 违规均为 0。隔离库没有工具使用记录，页面显示真实空状态。比例条的有数据验证来自上述本机严格 CSP 夹具及原生 CI，线上该子项标记为 `NOT_TESTED_NO_LIVE_STATS`。本轮八个会话退出成功。 [v2 线上复验回执](evidence/hosted-preview-roles-v2.json)

2026-12-01T07:42Z（HKT 15:42），再次对现行 `https://v63-phase8.thewyj-v63-p6p9-preview.pages.dev` 复核并留存真机视口截图：确认 `v63-phase6`/`v63-phase7`/`v63-phase8` 均返回 HTTP 200；验证访客 `401`、免费用户 `403`、委派管理员 `v63p8_admin` 读取 `/api/admin/roles` 返回 `403`、所有者用户总计 KPI 与接口一致（`7 === 7`）；实测 `hostedAdminEntryMs: 7014`、`1440 px` 与 `390 px` 无横向溢出、`runtimeErrors: []`。 [线上截图复核回执](evidence/hosted-preview.json) · [桌面 1440px 截图](evidence/hosted-admin-1440.png) · [移动 390px 截图](evidence/hosted-admin-mobile-390.png)

## 远程 CI 与交付边界

使用仓库现有 Core CI 的 `pull_request` 触发器，检查交付提交 SHA 对应的原生结果。Draft PR 的 Checks 页提供实际运行及各项结论。 [P8 Core CI 运行列表](https://github.com/WYJ0904/thewyj.uk/actions/workflows/ci.yml?query=branch%3Ahydrogen%2Fv63-phase8-admin-redesign)

接管沿用既有 Antigravity 工作树，保留原报告、截图、录屏和历史失败记录。Aeris Resource Guard 下，本机 Chrome 验收按顺序执行，同一时间仅运行一组，静态比对使用现有 staging，独立 GitHub runner 执行 CI。验收会话和进程已退出。Windows 工具策略拦截了删除临时 Chrome 配置目录，目录留在受权限保护的本机路径。交付范围到 P8 Draft PR 和隔离 Preview 验收为止。
