# Aeris V6.3 本人验收 Hotfix

基线 main 50c0150edfa3d60e4d379df75803992517c4888c，Pages 43852612-caff-42ce-9786-9d0c8dd526cb，Web 2026.12.12.9，生产 D1 0059，Android Stable 1.3.47 / 60。候选 Web 2026.12.12.10。沿用 Pages 白名单及 104 项离线安装清单。无生产迁移、APK 或财务改动。Task31 财务同步和积压告警按原口径独立处理。

## 临时聊天

[旧缓存复现](before-room-stale.png) · [相同旧缓存修复后](after-room-old.png)

Chrome 390×844 在 3bb7ebf3 的真实已激活 .8 Service Worker 下打开新邀请。Pages 根据 Task39 合同将 app.js 改成 share-entry.js。旧 Worker 仅从 app.js 识别发布号，将六份新 CSS、分享入口、学习同步和更新日志全部拒为 503。原始 HTML 的 9 月版本占位随之暴露。全新上下文正常。这能复现反馈症状，无法确认本人当时的浏览器版本。

分享响应保留不执行的 data-shell-src 供已安装 Worker 判断版本。新 Worker 从分享入口直接识别版本。动态分享文档保持 no-store，普通壳沿用摘要校验。未将授权转入查询参数，未更改邀请签名、访客准入、密钥或附件合同。

qa/owner1212/room.mjs 使用真实 Pages HTMLRewriter、隔离 D1/R2 和正式 UI，Python zxing-cpp 与 Pillow 仅用于内存解码。比较二维码、链接框和复制动作送到隔离剪贴板的内容。全新、旧缓存、当前缓存三组独立浏览器均加载六份 CSS 和分享入口，访客加入后验证双向文字、刷新后重新打开、原图和 PDF 下载字节、撤销、过期。首次发送未等待四人名单收敛而超时，重测先核对双方成员数。没有录制二维码或私密邀请。实体扫码、Android WebView 与本人复验 NOT_TESTED。

## 单词 PK

[复现](before-pk390-1.png) · [修复](after-pk390-1.png) · [实际操作录屏归档](../audit/task51/ARCHIVE_INDEX.md)

原生 select 由设计系统增强，弹层原挂在 body。showModal 后该区域 inert，选项中心命中测试失败。菜单现属于所在 dialog，支持时进入浏览器顶层并在弹窗关闭时清理。桌面 1440×900、手机 390×844、短屏 740×360，明暗主题逐项操作题库、模式、题型、数量与时间，验证值、键盘、触控、外部关闭和 Esc。Android Stable 60 通过 WYJAndroidNavigation.back 处理返回。首次实测此接口在菜单打开时返回 false，可能触发 WebView 后退。现在先收起菜单并还原焦点，再次返回关闭 PK。回归使用浏览器原有 native-navigation 入口。Task41 两名合成用户完成英语实时、日语异步两场平局，既有计分权限逻辑未修改。

## 个人仪表盘

[原始统计](before-metrics.json) · [修复后统计](after-metrics.json) · [降速前后录屏与恢复方法](../audit/task51/phase3/ARCHIVE_INDEX.md#个人仪表盘录屏)

参考 [dnd kit 输入及碰撞检测](https://github.com/clauderic/dnd-kit)、[Pragmatic 事件节流](https://atlassian.design/components/pragmatic-drag-and-drop/core-package/events)、[SortableJS 换位动画](https://github.com/SortableJS/Sortable) 和 [Linear 手动排序](https://linear.app/docs/display-options)。保留原有 requestAnimationFrame 与 FLIP。Trace 显示旧代码刚写 transform 就读取同级卡片几何，导致同步样式重算。现在开始时测量，换位后刷新，滚动和尺寸变化时失效。支持时采用 moveBefore 保留节点状态。无新增运行时依赖。

Chrome 同一学习卡移至账本位置，每组 54 次移动，桌面鼠标、390px CDP 触控，均开启视频和 Performance Trace。下表时间为毫秒，箭头表示修复前后。首反馈从首个移动事件至 rAF 观察到拖动状态。保存从 pointerup 到点击原保存按钮后收到成功响应，含测试驱动时间。

|视口和 CPU|首反馈|帧间隔 P95 / 最大|拖动回调内同步样式更新|布局事件|超过 50ms 的拖动回调|保存|
|---|---|---|---|---|---|---|
|1440 正常|9.5→18.4|4.3 / 8.4→4.3 / 12.4|57→2|11→12|0→0|564→557|
|390 正常|31.7→25.2|4.3 / 16.7→4.3 / 8.3|56→2|7→7|0→0|522→452|
|390 四倍降速|115→98.5|12.5 / 112.5→8.6 / 70.8|56→2|6→6|2→1|716→741|

每组只有一次节点换位，卡片内容子树变更 0，拖动 API 请求 0，显式保存 POST 1。桌面首反馈和部分保存耗时没有改善。降速仍有一次 56.1ms 换位回调。单次样本不代表全设备帧率，回调计数不等于浏览器全部长任务。原始 trace 在忽略目录 .wrangler/owner 下，避免上传可能带请求信息的原始日志。

补充对照在相同候选页面只替换 motion.js，保持版本查询与页面一致，使用 PerformanceObserver 记录实际 longtask。桌面和正常手机在拖动期间均为 0，四倍降速前后均有两次，持续时间从 73、83ms 变为 66、67ms。两组数据分别保留，不能据此推断所有卡顿已消失。见[原版](baseline-longtask.json)与[修复版](candidate-longtask.json)。

本地独立移动 WebKit 也完成同一二维码的访客加入、加密双向文字、刷新、PNG 与 PDF、撤销和过期。Task39 受控 SW、分享接收和 40 项视口检查通过。Task37 既有 11 档视口、草稿与丢弃、恢复、账户隔离、金额隐藏和保存通过。Task38 房间、附件、到期清理和 Task41 公平性回归通过。

## 发布门禁

隔离 wyj-cloud-preview 补齐既有 0055、0056、0058、0059。远程验收、合并 SHA、最终 CI 和发布回执以本 PR 下单独记录为准。回滚前确认无后续部署并核对基线，沿用既有安全回滚构建，不回退 D1。
