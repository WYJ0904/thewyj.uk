# Aeris 界面语言维护说明

草稿集成。这里说明运行时合同和复测方法，发布状态以对应提交的 CI、部署回执和实际测试记录为准。

## 语言选择

- 访客按本机明确选择、已有安装的原体验、浏览器首选语言、简体中文的顺序选择。登录后使用账户自己的缓存和服务端偏好，旧账户未选择时维持简体中文。访客与不同账户使用独立存储键。
- `GET /api/account/display-language` 读取当前账户的 `owner_id`、`locale` 和 `revision`。未设置时后两项为 null 和 0。`POST` 同一路径提交 `owner_id`、`locale` 和 `base_revision`。服务端校验会话、所属账户、支持的语言和版本。冲突由使用者选择保留本机或其他设备的设置。重放同一成功请求不重复递增版本。
- `0061_task45_display_language.sql` 是在 0060 之后新增的偏好表。注销时随软删除触发器或外键级联清除。退出登录、切换显示语言和代码回滚都不应删除偏好表。
- 独立分享页和政策页使用接收浏览器的本机偏好。Android 系统界面采用系统的语言设置。登录后的应用内 Compose 显示区域跟随当前 Web 会话报告的界面语言，避免为了切换语言重建 WebView。

## 添加文案

1. 选择与业务含义一致的稳定 ID。通用文案见 [messages.js](../../js/core/messages.js)。独立模块的词库随其模块加载。三列固定按 `zh-CN`、`en`、`ja` 排列，选项写作简体中文、English 和日本語。
2. 静态节点用 `data-msg` 绑定单个文本或明确的属性。动态提示使用 `setMessageText` 或组件的显示方法。账户或页面状态变化需要重新取数时，沿用原业务入口。语言变更只更新文案，不重复提交、加入房间、申请授权或触发下载。
3. 用 `translate` 插入参数，复数使用 `count` 和各语言的复数类别。用户内容使用文本节点或按已有上下文转义。不要将用户输入、凭据或私人数据填进词库。保留学习材料、政策正文、订单及审核原文。未知语言值回退至简体中文，缺少整个 ID 或参数会在调用处暴露错误，须在构建前处理。
4. 时间和金额通过 [locale.js](../../js/core/locale.js) 和已有业务格式化器显示。时区、账本原币和最小单位、题目语言与判卷规则仍取业务字段。权限、重试和跳转依据状态码、枚举或布尔值。
5. API 仍返回原来的 `error`、`code`、HTTP 状态和重试标记。部分限制可通过附加的 `message_params` 说明数值、类型或未满足的口令规则 ID。旧接口、未知变体或缺少必要参数时保留原提示。不得将口令、验证码、题目正文或文件内容作为这些参数。
6. Android 使用同名 `values`、`values-en` 和 `values-ja` 字符串，保留格式参数的位置和类型。变更 Web 模块后重新生成发布清单及摘要，并复验旧 Worker 升级和资源失败路径。

## 本地回归

在仓库根目录使用隔离夹具。重型浏览器、Android 和数据库任务串行执行。

```powershell
node --test qa/task45/*.test.mjs
node scripts/check_js_module_graph.mjs
node scripts/check_storage_contract.mjs
py -3 scripts/functional_audit_gate.py
node qa/task45/d1.mjs
node qa/task45/browser.mjs
node qa/task45/exercise.mjs
node qa/task45/finance.mjs
node qa/task45/active.mjs
node qa/task45/workflow.mjs
node qa/task45/checkout.mjs
node qa/task45/feedback.mjs
node qa/task45/status.mjs
node qa/task45/moderation.mjs
node qa/task45/privacy.mjs
node qa/task45/routes.mjs
node qa/task45/pwa.mjs
npm run cf:check
npm run build
node qa/task39/browser.mjs --locales
```

PWA 对照需要能读取 Git 历史中的 `8e5bbe64`。这些脚本的截图、结构化计时和测试输出写入忽略目录。入口到达、排版、交互、业务正确性和内容审核分开记录。翻译目录键齐全不能证明所有动态状态已覆盖。
