# Task40 集中预检

2026-12-12（香港） · 开发基线 `0e6ad204a9ed3b2a9dd8ee71b6f124c43ac20bb3`

从固定 Windows 工作区读取 AGENTS、迁移、暂停交接及《Aeris V6.3 完整功能开发路线图》L515–525。按本次授权只处理 Task40，固定目录在 `e2febc6d`，原未提交内容留在原处。独立 `codex/task40-study-planner` 工作树和 `.wrangler/task40` 用于本次实现、允许列表基线、隔离的浏览器与数据库证据。添加工作树时 Git 对旧工作树元数据报告权限警告，未清理或修复其他工作树。Task37、38 仍在原分支。本轮无真机、APK、财务 AI、旧 Hotfix 或其他产品开发。

## 九项核对

1. [Task26 验收和源码](LEARNING_AUDIT.md)及[所有者关闭记录](../releases/task26/2026-10-15-owner-closure/TASK26_PRODUCTION_RELEASE_CLOSURE.md)已读。保留 CLOSED_WITH_OWNER_WAIVER，既有豁免不计通过。旧票据仅做恢复，不重启已退出的独立课程面板。
2. 现有英语、日语共用释义、听写、错题、档案与轮次。沿用原权限。
3. 复用学习统计、每日目标、导出和清除。按真实作答题数、其中的错题练习和周轮次设目标，不推断首次认识的词或有效时长。
4. 已复现 500 轮裁剪触发误删、全跳过延长连续天数、未来时间未校验。计划配置并发覆盖也已复现。详见两份审计。
5. [Task33 和 Task11](INTEGRATION_AUDIT.md)已保留学习专用离线队列。计划拟使用账户级 learning_config，分档案语言及生效日保留目标版本，避免另存事件。首次设置后固定 IANA 时区，默认 Asia/Hong_Kong。
6. Task34 已有消息与去重，实查两个环境 Task30 Worker 均为 `*/15 * * * *`。复用调度发送站内提醒，失败时重新判断当下是否应发。没有通用 Android 学习提醒、Web Push 或本机闹钟。参见[定时触发](https://developers.cloudflare.com/workers/configuration/cron-triggers/)。
7. Task37 未提交的首页正在使用 `dashboardGoal` 和 `configured`。提供兼容摘要，保留首页归属。其本地迁移为 0054，本轮沿用现有表。Task38 的 Android 及依赖变更不纳入本次工作。
8. [基线 CI](https://github.com/WYJ0904/thewyj.uk/actions/runs/48785617999) 10/10 成功。GitHub 连接有 push/admin，Wrangler 显示 Pages、Workers Scripts、D1 写入范围。Cloudflare 控制面实查 Pages 项目 `thewyj-uk` 正式分支 main，部署 `343b7334-1868-4259-b355-e66cb639acec` 对应该基线。Preview 和 Production 的 WYJ_DB、WYJ_STORAGE 分别绑定各自环境，两个真实迁移账本末项均为 0053。正式 status 200 且 backend_ready，app/config 200 对应 1.3.45/58，SW 资源 `20261211-aeris-clipboard36-final`，游客 Mastery 摘要 401。检查 Task36 的 Preview 合成注册、登录和擦除路径，本阶段未用真实帐号也未验证新测试账号登录。发布前须重查环境、[独立 Preview](https://developers.cloudflare.com/pages/configuration/preview-deployments/) 和串行发布状态。
9. Node 24.18.1、Python 3.12.14、Wrangler 4.118.0、Playwright 1.65.2、Miniflare、系统 Chrome、Edge、ffmpeg 可用。按锁文件安装 36 个包。五项 UI 技能已安装，选用 Frontend Design 与 UI UX Pro Max 定向核查文字状态和移动触控。已观察到 Task37 workerd，独立排队运行重任务，不终止其他会话进程。

## 设计与实施范围

[11 个产品和 Anki 源码研究](PRODUCT_RESEARCH.md)已在设计前完成。沿用站内字体、主题表面、正文、分隔线和强调色。浅色基值来自 styles.css 的 #ffffff、#111827、#657282、#d8e0e7、#0f766e，实际使用主题变量。保留学习模块原有五个入口，在统计页上方加入今日任务与一周进度，右侧月历在窄屏落到下方。实答数量决定热度，达标另标勾，文本呈现休息、未设置和未学习。高级配置按需展开。周一到周日按自然日计，日历与历史详情共用日聚合。新目标从同步接受日起生效，已过日期不变。避免堆叠新的统计卡片。

预检未发现需所有者补充的外部权限、账户或重大决策。以上为预检记录，正式验收和个人试用均未在本阶段登记。
