# 个人工作台网格与旧版升级验收

[联合 PR #262](https://github.com/WYJ0904/thewyj.uk/pull/262) · [第二阶段登记](SECOND_STAGE.md) · [Task58 生产基线](ACCEPTANCE.md)

## 变更范围

旧入口、折叠区域、模板、三张旧卡片、位置调节及编辑器、返回键分支、挂载和监听代码、专属几何布局计算、样式及 33 个中英日词条随 [53c0daa3](https://github.com/WYJ0904/thewyj.uk/commit/53c0daa3) 移除。删除 js/core/home-floating.js。以往版本的更新日志及历史验收保留原貌。

首页仍通过 dashboard.js 和 home-widgets.js 维护八个网格模块。偏好读写继续使用 home-preferences.js，数据投影使用 home-widget-data.js。保留 Task52 的拖动手柄、指针取消、键盘重排、FLIP、减动效分支、草稿与确认保存。隐藏模块仍参与权限和数据请求过滤。

没有存储清理、批量迁移或服务器结构变更。沿用按账号隔离的 aerisHomeWidgets:v1 和 v2、版本识别、历史桌面与手机布局、模块顺序、隐藏、宽度、密度、快捷入口和隐私设置。旧内容模式的允许取值仍供 Pages Functions 校验。布局坐标不传云端。更高版本和写入冲突仍由现有保护逻辑处理。

## 预演

[bf2ada3d](https://github.com/WYJ0904/thewyj.uk/commit/bf2ada3d2e7d1fd51a4a39dc23c9a0cafa49a494) 使用独立的 20261219-aeris-motion-rc2 标识。[Git Preview](https://458378da.thewyj-uk.pages.dev) 部署 458378da-38fb-4e31-997b-0e3796b64767。334 份 Git 文件与 Linux 双构建对齐。165 个静态 URL 和 4 个公开 API 通过，旧控制器不带参数、带原生产标识和带预演标识均返回 404。

| 检查 | 实测 |
| --- | --- |
| 模块和存储 | 126 个模块、452 条导入、41 组稳定存储键 |
| 旧资源 | Task37 安装层仅留 home-preferences.js。总计 140 个安装 URL、131 个摘要。测试先确认旧地址缺席，再还原其原位置核对 Task52 的两份有序指纹 |
| CSS | Chrome 样式表逐条比较，三份样式表 179 条变更前规则均涉及旧选择器，其他规则未丢失 |
| 本地 | 9 项偏好、隔离 D1、网格及动效测试，15 项页面与外壳测试、31 项 Python 静态、28 项三语和 27 项 SW 测试通过 |

## 复验方法

从仓库根目录在有 Task52 和 Task58 Git 历史的环境运行。旧客户端从对应提交取资源。浏览器使用独立临时账户和本地 D1，生产只进行访客只读核验。

```sh
node qa/task58/workspace-upgrade.mjs
node qa/task52/browser.mjs matrix
node qa/task37/browser.mjs flows
node qa/task57/pwa.mjs
node --test qa/p07-release/sw-install.test.mjs qa/p07-release/b3-presentation.test.mjs
```

第一轮升级脚本切到紧凑模式后尝试点击宽度按钮。旧版在此模式下按设计隐藏宽度按钮，导致等待超时。改为在常规布局设置宽度、再切紧凑并验证按钮隐藏，保留宽度和其他偏好逐项核对。

同一 Chrome 配置实测先在 Task58 的旧编辑器选择错题内容与小尺寸，再更改网格顺序、宽度、密度和隐藏项。启用新版本时服务端 revision 仍为 2，本机完整记录与升级前深度相等。键盘重排并保存后 revision 恰为 3。新版本请求旧控制器 0 次，离线取旧标识时仍可命中逐字节相同的原始版本。离线重载、重连以及再读云端和本地记录通过。

- Task37 本地 D1 和 Chrome 覆盖 320 到 2560 像素的 11 组屏幕、明暗主题、触摸、键盘、权限收回、登出和切换用户。移动端在真实网格底部检查滚动和可点击性，再触摸打开与关闭详情。拖拽观察值 3 ms，单次采样。
- Task52 原矩阵覆盖反向运动、取消、失去指针捕获、键盘焦点、503 后单次保存、触摸、减少动效、WebView 兼容分支、轻量及无 WAAPI 场景。反向位置跳变约 0.0048 px。兼容分支不等于 Android 真机。
- Task52 历史资源取自 Git。503、缺文件和内容损坏均拒绝安装，原控制器继续服务。新版本激活后仍可取到旧版专属文件的历史缓存，日文登录页离线加载、草稿重放、设备与账户隔离通过。
- [第二轮 Hosted](https://github.com/WYJ0904/thewyj.uk/actions/runs/50472610663) 的[应用流程](https://github.com/WYJ0904/thewyj.uk/actions/runs/50472610663/job/155737017216)在移动英语 B 到 C 的切换报告开始按钮不可见。记录仍为 FAIL。保留原始断言，本机同一 Web 树完整运行 24 项通过，追加六次 B 到下一轮的练习切换也通过。尚无足够证据确认原因。后续候选单独验收，不为这一预演重跑刷绿。

生产基线 a3ef3580 重新核对 334 文件、165 静态地址及 4 个公开 API。首次新配置在线等待 60 秒超时。保留该次记录，新配置按原条件通过日文暗色在线、离线重载和重连，留作同配置升级核验。此次预演未发布生产。
