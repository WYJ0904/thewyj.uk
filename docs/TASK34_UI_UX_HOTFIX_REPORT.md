# Task34 消息与通知中心 UI/UX 紧急热修报告

- 分支：`hydrogen/task34-ui-ux-hotfix`（基于 `origin/main` `ea4c32f7950ece49fa9b6c3c10221db73a66c611`）
- 版本：`v2026.12.07.2`（`2026-12-07-aeris-task34-ui-ux-hotfix`）
- 基准证据：`docs/task34/hotfix-evidence/before/` 与 `docs/task34/hotfix-evidence/after/`

## 一、核心根因与修复详情

1. **消息列表与超长详情无法滚动及底部裁切**
   - 根因：`.notification-inbox-panel` 使用 `display: flex; flex-direction: column; overflow: hidden;` 约束高度，但其直接内容宿主 `[data-task27-body]` 缺少 `flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; overflow: hidden;`，导致 `.nc-shell`、`.nc-list-pane`、`.nc-detail-scroll` 在桌面端、短屏与移动端均撑开至约 `3656px` 后被父容器裁切，`scrollHeight === clientHeight`、`canScroll === false`。
   - 移动端手势拦截：在 `<= 760px` 抽屉模式下，`js/core/motion.js` 的 `attachSheetAdapter` 仅判断外层 `panelEl.scrollTop`，未检测嵌套滚动容器（`.nc-list-pane`、`.nc-detail-scroll`），导致向上下滑浏览消息时被识别为关闭抽屉手势。
   - 顶栏铃铛回归：`index.html` 中 `#notificationBellBtn` 误带 `.home-search` 类，在 `<= 980px` 视口被 `public-experience.css` 隐藏。
   - 修复：重建全链路 Flex 高度约束（`.notification-inbox-panel` -> `[data-task27-body]` -> `.nc-root` -> `.nc-shell` -> `.nc-list-col`/`.nc-list-pane` 与 `.nc-detail-pane`/`.nc-detail-scroll`），移除 `#notificationBellBtn` 的 `.home-search` 误标，并在 `attachSheetAdapter` 中加入 `findScrollableAncestor` 识别嵌套滚动容器。

2. **切换慢、白屏闪烁与并发竞态**
   - 根因：`renderInboxState` 每次筛选或选中消息都销毁并重建 `[data-task27-body]` 全部 DOM，重置滚动条且丢失 `.ds-tab-indicator` 动效状态；点击未读消息串行等待 `POST /api/notifications/read`（2 次请求）；且后端 `markRead` 忽略激活中的 `filter`/`category`/`page` 返回全部列表并顺带执行 `maybePasswordAdvice` 与全量 `evaluate*` 扫描。
   - 修复：改造成持久化 `.nc-root` 壳层与增量局部更新；引入 `inboxCache` + 会话快照、`0ms` 乐观选中与状态投影、`readPersistChain` 串行队列消除快速连击竞态；后端 `/api/notifications/read` 透传 `filter`/`category`/`page` 并附带 `summary=1` 跳过非必要扫描。

3. **产品级 UI 重构与动效**
   - 研究参考：实际浏览器调研 Apple HIG、Samsung One UI、shadcn/ui Mail、Novu Inbox、Linear Inbox 与 GitHub Primer（记录于 `docs/OPEN_SOURCE_REFERENCES.md`）。
   - 视觉重构：保留 Aeris 视觉体系，消除冗余嵌套灰底卡片与密集胶囊墙，拆分状态分段筛选（`.nc-status-tabs.ds-segmented`）与横向类别筛选栏（`.nc-cat-bar`），桌面端 `328px` 主列表 + `1fr` 细节栏，移动端列表至详情平滑推拉，正交区分未读蓝点（`var(--ds-info)`）与选中高对比左指示条。
   - 动效反馈：接入可中断 WAAPI 过渡（打开/关闭弹窗、详情进入、筛选渐入、移动端 push/pop、行标记已读/归档收起、未读角标脉冲），严格遵守 `prefers-reduced-motion` 并支持 `↑`/`↓`/`j`/`k`/`Escape` 快捷键。

## 二、真实浏览器优化前后量化对比（模拟网络延迟 `180ms`）

| 指标 | 修复前 (`before`) | 修复后 (`after`) | 变化 |
| --- | --- | --- | --- |
| 桌面端 (`1280x760`) 列表可滚动 (`canScroll`) | `false` (`scrollHeight=3656, clientHeight=3656, scrollTopMax=0`) | `true` (`scrollHeight=2040, clientHeight=572, scrollTopMax=1468`) | 恢复独立滚动 |
| 桌面端最后一条消息底部可见 | `false` (`3792.97px > 702px`) | `true` (`717.08px <= 730px`) | 完整可达 |
| 桌面端详情区可滚动 (`canScroll`) | `false` (`scrollHeight=3654, clientHeight=3654`) | `true` (`scrollHeight=1603, clientHeight=572, scrollTopMax=1031`) | 恢复独立滚动 |
| 短屏 (`1280x620`) 列表可达末尾 | `false` (`3726.97px > 592px`) | `true` (`591.08px <= 604px`) | 恢复独立滚动 |
| 移动端 (`390x844`) 列表可达末尾 | `false` (`3922.25px > 844px`) | `true` (`830.61px <= 844px`) | 恢复触控滚动 |
| 移动端 (`390x844`) 详情及操作栏可达 | `false` (`actionsBottom=917.03px > 844px`) | `true` (`scrollTopMax=1947, actionsBottom=819px <= 844px`) | 完整可达 |
| 首次打开消息中心耗时 | `4590ms` | `3244ms` | `-29.3%` |
| 点击未读消息反馈耗时 & 请求数 | `2337ms` / `2 req` | `41ms` / `1 req` | `-98.2%` |
| 点击已读消息切换耗时 & 请求数 | `1141ms` / `2 req` | `964ms` / `0 req` | `-100%` 网络请求 |
| 切换筛选状态反馈耗时 | `3486ms` (`1 req`) | `59ms` (`1 req`) | `-98.3%` |

录屏与截图证据：
- 修复前：`docs/task34/hotfix-evidence/before/desktop-flow.mp4`、`docs/task34/hotfix-evidence/before/mobile-flow.mp4`
- 修复后：`docs/task34/hotfix-evidence/after/desktop-flow.mp4`、`docs/task34/hotfix-evidence/after/mobile-flow.mp4`

## 三、§6 上轮遗留回归核查

1. **Main Core CI Run `47696513192`**：已确认最终结论为 `completed` / `success`（`headSha: ea4c32f7950ece49fa9b6c3c10221db73a66c611`）。
2. **Production Cron 实际运行核验**：Worker `thewyj-task30-retention-production` 最新部署 `d9c1cd4a-db18-45f9-87ef-9b5563583a63`；线上 `wyj-cloud-production` `task30_cleanup_runs` 显示每 15 分钟 `scheduled` 正常 `completed`，`task12_metadata.task34_schema_version = '1'`，`task31_metadata.last_auto_eval_at = '2026-12-07T05:46:29.290Z'`，`task34_notification_deliveries` 待重试/失败数为 `0`。
3. **Task27 `qa/task27/web-notification-browser.mjs` 旧文案断言**：确认为 Task33 引入的离线自动同步提示 `'将在联网后自动同步'` 与旧文案 `'未保存'` 差异所致；已同步更新测试断言并实测通过。
4. **Task33 `qa/task33/offline-recovery-browser.mjs` 第 486 行退出重登超时**：定位到 `clearAccountSessionStorage()` 未 `await deleteSessionDb()` 且 `performBackendRefresh()` 恢复会话后未通知 `publicUiPolicyController?.updateAccount()` 导致 `/login` 卡在 `boot="recovering"`。已在 `js/core/session.js` 与 `app.js` 实施最小修复，并复验通过。
