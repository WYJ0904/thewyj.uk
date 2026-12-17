# Task37 工程验收

测试日期为 2026 年 12 月 12 日，香港时间。本地与 Hosted 测试使用合成业务记录和独立账户。产品代码基于 `12fc015ed3644fb9b41d37ada4f39554c613f702` 已验收，后续只调整测试和证据。合并和线上回执以 [PR #212](https://github.com/WYJ0904/thewyj.uk/pull/212) 及对应 Core CI 为准。设计依据、数据来源、权限边界和回退方案见 [工程说明](ENGINEERING.md)。

## 四项验收

| 验收 | 结论及证据 |
| --- | --- |
| 业务与权限 | 本地合成数据通过。实测日语 13 题进度、501 笔权威账本汇总、未读消息、剪贴板安全元数据、会员撤权、最近活动和路由。编辑草稿刷新后恢复且无云写入，确认保存后跨设备浏览器上下文和标签页一致。离线保存待同步，恢复联网后云版本推进。账户 B 登录后未显示 A 的资金、活动或会员数据。Hosted 使用普通账户验证无权状态、权限隔离及真实布局保存，不创建会员赠予或付款。 |
| 布局与滚动 | Chromium 实际登录，320、360、384、390、412、768、1024、1280、1440、1920、2560 px 全部通过检查。实测短屏、暗色、侧栏收放、触控滑动与排序按钮、鼠标拖动、键盘方向键与焦点。各视口底部入口均可命中，320px 短屏滚动约 1855px。1280–2560px 的底部入口已在视口内，此步骤的新增位移为 0。 |
| 产品设计 | 视觉核对使用同一浏览器的改前改后截图。保留原头像、导航、快捷入口与搜索，按内容排列学习、金额、活动等模块。移动端单列，宽屏允许双列和宽卡，长用户名换行。原三卡在首页展开，桌面及手机位置各自保存。 |
| 交互与性能 | 浏览器实测编辑、隐藏、恢复、拖动反馈分别为 13、18、22、5 ms。隐藏财务没有新请求，恢复只请求 finance。拖动走现有布局动画，覆盖减少动态效果。主要云数据完成比基线晚，详见同条件对照。 |

[浏览器检查原始结果](evidence/flows/report.json) · [关键操作录屏（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) · [拖动落点（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) · [320px 编辑（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) · [暗色手机（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) · [三悬浮卡设置（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) · [离线待同步（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) · [撤权及侧栏同步（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) · [另一账号（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md)。15.28 秒录屏中显示的是合成账本金额。

| 视口 | 修改前 | 修改后 |
| --- | --- | --- |
| 1440px | [首屏（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) | [首屏（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) |
| 390px | [首屏（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) | [首屏（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) · [财务与学习卡片（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) |

## 同条件性能对比

Chrome 158.0.8127.109，每个视口三次采样取中位数。同机、同合成数据、同脚本，Service Worker 在性能采样中关闭。计时从导航开始，包含启动和会话恢复。最后一项网络完成时间取 Resource Timing，脚本耗时另含 Playwright 等待稳定。触控及功能套件独立运行。[基线样本](evidence/before/report.json) · [候选样本](evidence/after/report.json)

| 指标 | 1440px 基线 → 候选 | 390px 基线 → 候选 |
| --- | ---: | ---: |
| 首页结构及首个快捷入口 | 4093 → 3992 ms | 3936 → 4251 ms |
| 首张有效学习卡 | 无 → 3992 ms | 无 → 4251 ms |
| 同口径会员信息及快捷入口可见 | 4093 → 6117 ms | 3936 → 6397 ms |
| 最后 API 完成 | 4603 → 6110 ms | 4416 → 6388 ms |
| 脚本含导航后等待 | 5140 → 6773 ms | 5100 → 6918 ms |
| 快捷入口编辑反馈 | 18 → 26 ms | 30 → 26 ms |
| 快捷进入工具箱 | 68 → 65 ms | 52 → 65 ms |
| 请求数（全部 / API） | 90 / 10 → 94 / 12 | 90 / 10 → 94 / 12 |
| 无最近输入时的布局位移累计 | 0 → 0.02206 | 0.01043 → 0.01680 |

新增的摘要和偏好请求并行。候选两档视口中，摘要请求中位数 2129 / 2149 ms，偏好 1450 / 1451 ms。首屏能先显示学习与快捷入口，会员和敏感业务等待当前会话的权威响应。这里的三次本机采样不足以估计线上常态延时。Hosted Chrome 一次采样为摘要 1355 ms、偏好 982 ms。

## 测试与发布证据

- 本地完成账户隔离的 D1 专测、19 个布局/偏好/投影契约、Task21 待核实、Task27 身份安全 33 组、Task30 隐私 10 组、Task32 会员与财务 AI 9 项、Task33 恢复 7 组、Task34 消息、Task36 剪贴板 11 组及 Via 标识下的 Chrome 登录恢复 12 项。白名单构建及 PWA 安装/回滚 23 项通过，保留 81 个原核心资源与新增模块在内的 91 个必需资源。旧 I08 独立脚本仍以 10 个导航图标断言当前 16 个，基线同样为 16 个，该脚本不在 Core CI。保留此问题记录。
- PR 的早期运行暴露样式层的旧静态约束和 Task26 本地账户删除夹具缺少两个偏好键。移除新增的 `!important` 后重跑样式约束。更新账户删除夹具后，实测清除本账户 v1/v2 偏好并保留另一账户。相关旧业务测试继续由 Core CI 执行。
- Preview 0054 已执行，D1 和 R2 与 Production 独立绑定。[早一版 Hosted API 通过](evidence/preview-351cd0f4024e48.json)。最新 [Hosted Preview](https://ec4e4c38.thewyj-uk.pages.dev) 校验 11 个关键资源和游客拒绝，复跑中 API 全部通过，组合脚本第一次因本机缺少默认 Playwright Chromium 判为 REVIEW_REQUIRED。[组合运行回执](evidence/preview-1e20f049df4b4c.json)
- 通过已安装的 Chrome 独立复跑该 Preview，验证登录、无财务权限、编辑保存、API 回读及会话重载。[Hosted 浏览器截图（归档）](../audit/task51/phase2/ARCHIVE_INDEX.md) · [浏览器回执](evidence/preview-eedf80d4692c46.json) · [静态资源回执](evidence/preview-static.json)
- Hosted 三次运行共 5 个合成账户已注销，D1 回读无活跃会话、偏好、剪贴板记录、回执、设备偏好、墓碑、剪贴板幂等记录。第三次回读仍有 1 条已撤销的会话元数据，业务 API 已拒绝该会话。安全通知按现有规则保留。Preview 原来的 Task30 界面开关为关闭，使用现有账户删除 API 和 Task27 验证，D1 确认 5 个 Task30 注销完成。
- Task37 不设真机门禁。实体手机、真实付费、真实个人账本与本人日常使用未纳入本轮工程验收。桌面 Chrome 的触控输入、跨浏览器上下文和 Via 标识测试分别作为浏览器证据。Android Stable 沿用 1.3.45 / 58。
- 已退出本地浏览器和隔离测试进程。初次对照的 233 个白名单文件仍位于被 Git 忽略的 .wrangler/task37-qa/baseline。自动审批以 blocked by policy 拒绝递归删除该目录，后续随机 staging 已由测试脚本清理。

> 历史录屏及图片已移入[私有归档索引](../audit/task51/phase2/ARCHIVE_INDEX.md)，原始路径和哈希可用于恢复。
