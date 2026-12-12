# Task39 独立接收页验收

状态 PARTIAL。基线 642aad24，独立工作树按白名单构建。详见[预检](PHASE_0.md)。不包含 Task38 最终邀请、实体手机、所有者验收、正式合并或 Production。

## 四项独立结果

1. 业务与访问控制。本机编译的 Pages Worker + Miniflare D1/R2 + Chrome 使用临时合成用户、访客、真实上传分片和下载流。已登录用户通过真实浏览器会话请求元数据，同批上传的 [PNG 可预览，HTML 只允许下载](evidence/image.png)。旧文本、二维码、一次性剪贴板、Task14 文件、Task22 文件通过。测试覆盖密码错误、未授权元数据与下载、领取后预览再下载只计 1 次、逐字节核对、撤销后原 grant 返回 403、新打开无下载入口、R2 对象删除、到期拒绝、返回发送页。文本中脚本标签不执行，实际剪贴板按 Windows CRLF 核对。未对既有账户修改密码，分享合同无在线改密入口。Task28 31 项含私有访问、会话失效、HTML/SVG 附件隔离、删除失败和撤销。Task30 10 项含账户注销、撤回、清理重试。Task14 13 项、Task22 原集成测试通过。测试数据均在独立内存环境，退出时销毁。
2. 布局、滚动与触控。Chrome [40 组实测](evidence/matrix.json)，320、360、390、412、768、1024、1280、1440、1920、2560 px，密码入口、长文本、文件、撤销四态无文档横向溢出。含 768×360 横屏、暗色及 reduced-motion。核对独立文本滚动、长文件名换行、44px 下载操作和密码表单。真实手机键盘遮挡、系统触控与其他浏览器未测。
3. 视觉专项。原[首屏](evidence/before-locked.png)、[文件页](evidence/before-transfer.png)包含登录导航或转发内容优先。现[首屏](evidence/after-locked.png)、[密码](evidence/after-password.png)、[暗色文件](evidence/files-360.png)、[横屏文本](evidence/text-768.png)、[桌面](evidence/locked-1440.png)、[二维码](evidence/qr.png)、[失效](evidence/revoked-320.png)使用原标志、P07 表面和操作层级。首次截图发现接收页仍显示无效导航和读取设置提示，已移除。下载置于转发二维码之前。未登记所有者视觉验收。
4. 动效及性能。[真实操作录屏](evidence/recipient.webm)、[之前](evidence/before-metrics.json)、[之后](evidence/after-metrics.json)。本机单次记录，非分位数。文本首次内容绘制 1196 → 896 ms，请求 82 → 8，已完成资源 encodedBodySize 合计 870924 → 300680 字节。文件页 1012 → 544 ms，83 → 28，3430688 → 688940 字节，候选额外执行一次错误密码。资源统计截止可用内容出现，包含缓存与并发时序差异。旧文本初始空节点过早触发可见记录，不能把该值作为有效预览。候选点击到文本出现 298.2 ms，密码提交到文件列表 261.3 ms，含网络与渲染。点击到本地 DOM 反馈分别为打开 2.4、复制 1.2、密码 2.9、下载 4.3 ms，不代表绘制帧、剪贴板写入完成或网络耗时。无计入脚本等待的体验承诺。

## 安全、缓存与回滚

六类页面源码测试仅通用标题、同站 OG 图、无 ID 的固定 URL、robots、no-referrer。校验历史路径、合成秘密标记未进入源码、无需预取正文。临时页使用显式领取，文件预览复用原下载凭据，仅 Task28 策略允许且验证过的小文本（≤256 KiB）、PNG/JPEG/WebP（≤4 MiB）。不支持的类型仍是附件。已交给访客或其保存的副本不能追回。原生浏览器下载交接后不宣称下载完成。

受控 SW 真实浏览器重开过期分享失败，Cache Storage 共 193 条，未发现 /share/ 或 /api/。安装 23/23、独立回滚测试 2/2、允许列表、工具、队列、进度与隔离测试通过。原 81 项核心图不变，当前 95 项必需资源，86 项文本完整性。I05、I06、I09 通过。额外 I08 检查在基线已含 16 个侧栏图标时仍断言 10 个，保持 RED，未改变导航或降低断言。

复验采用 npm run cf:check、node scripts/stage_pages_deploy.mjs、node qa/task39/browser.mjs。基线模式 --before 需先将同一基线编译输出 index.js 和白名单输出保存在 .wrangler/task39/base.js、.wrangler/task39/base。录屏与截图只含本机合成样例。

回滚以最终发布前含 Task38 的版本为基线，仅撤回 Task39 差异，重建同一版本的 Pages 函数与静态资源，执行 scripts/update_task27_publication.mjs、原子安装及回滚测试，重新走允许列表和隔离 Preview。保留 Task38 密文协议、D1、R2、既有授权和 Android Stable。不可用旧明文房间构建回滚。当前无新增迁移。

## 未完成

#213 最终合入后的冲突处理、邀请加入与加密通信、撤销/过期/关闭、两方权限、最终版本和完整回归、最终 Hosted Preview 与发布回执待补。本地另用 Chrome、Firefox 和 WebKit 在打开文本或预览文件、跳离页面后使文本过期或撤销文件，后退均未恢复正文、密码、文件名或下载按钮。当前本机证据不覆盖生产、第三方社交爬虫真实抓取或已登录用户全部页面。
