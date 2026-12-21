# 听读、学习诊断与补弱计划联合接入

本次基于已发布的 f1b073e1，分别取自 #298 的 7e1b4f3b 和 #304 的 a63ce485。原候选编号 0090、0092 已被生产存储服务使用。先执行 0093_task81_listening_speaking.sql，再执行 0094_task82_diagnosis_completion.sql，历史迁移保持原样。不得再次直接合并候选 SQL。

- 语言学习页的听读与跟读保留本地录音、播放与隐私控制。用户主动同步后才保存练习文本及进度。保存录音需单独同意，复用私有快传 7 天及共享空间限制。撤回授权、删除录音、删除训练记录分别处理。
- 学习页的诊断区按语言、时间、技能与目标等级显示免费统计。自评、文本对齐、服务端判分、声学证据分开。没有声学评分时保留空值。预览补弱计划后可选练习，确认后再写入。计划可返回原听读会话，完成后可对比。
- AI 报告先报价再确认，按账户和语言保存未确认回执的原操作号。报价复用当前可用额度与计价倍率，预占超过确认上限时中止。报告历史保留比较、下载、核对和删除。不得为核对不明操作重新派发模型。
- 部署前验证 TASK81_SHADOWING、TASK81_CLOUD_SAVE、TASK82_DIAGNOSIS_ENABLED、TASK82_ACTIONS_ENABLED 与语言权益、学习功能开关。现有语音额度与限制继续生效，不因界面增加而开通任何收费供应商。未配置识别及声学能力时仅显示不可用。
- 复核命令为 node qa/task81-browser.mjs、node qa/task82-browser.mjs 和 node --test --test-concurrency=1 qa/task81/backend.test.mjs qa/task82/completion.test.mjs qa/task82/integration.test.mjs。浏览器使用隔离 D1、合成麦克风和模型，不能代替真人发音或真实付费证明。回退应保留新增表及已发生账本，停止对应写入后回到兼容版本。
