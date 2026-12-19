# Task58 集成交接

基线为 930d7ae8。Task57 的产品提交为 04f5aee9，独立资源标识为 `20261219-aeris-task57-loading`。主干合并、最终版本和发布窗口交给 Task58。未修改 Android、生产绑定、加密配置、共享 Pages 输出位置或发布工作流。Task26 仍为 CLOSED_WITH_OWNER_WAIVER，Task51 既有例外保持原状态。

## 冲突位置

- Task53 导航保留新路由和入口。将 57 的入口重试、导航 generation 与会话检查带到相同挂载点。搜索按钮的触发绑定只保留一套。首个点击或快捷键启动模块加载，后续使用同一实例。保留新工作空间的导航意图和键盘焦点。
- Task54 已确认导出错题移至 js/language/review.js。把 PDF 的按需导入随导出函数移动。对照 js/admin/console.js 的具名静态依赖，检查访客请求中是否又出现 admin/formatters.js。保留 Task54 的工具箱 Proxy 和子模块恢复逻辑。工具箱在真正进入时由 show 完成初始化，悬停只预取文件。合并安全中心时保留 /api/policies 请求复用、失败释放和 404 兼容分支。
- Task55 已确认原 spatial-experience.css 最末的 Task48、49、50 三段边界。基础、公共、工作空间、P07 和物理动效的原始顺序不动。保留 knowledge、curriculum、profile 三份业务 CSS 及显式白名单。/profile 与 /u/ 共用一份。切换顺序和 CSS 失败重入见 qa/task57/routes.mjs、recovery.mjs。
- Task56 保留真实 API 认证、权限、数据与响应。Task37 夹具只加可选静态响应回调，默认行为不变。三语偏好使用已缓存界面，账户同步等验证后启动。若后续修改身份恢复链，复跑 qa/task57/loading.test.mjs 和跨账户测试。

## 离线合同

1. 保留原 81 项 RC5 指纹以及 930d7ae8 的 110 项路径、顺序和已有摘要检查。原 110 项替换版本标识为 RELEASE 后的 JSON 数组 SHA-256 为 `3e101b46353e81fca43c7de89ee9e03fde8f2f3ef77a9f16e670134ee5162567`。
2. Task57 在 REQUIRED_SHELL 和安装层附加启动脚本及 3 份样式，共 114 个 URL、105 项内容摘要。独立分支发布摘要为 `618725eff43278a63ad8ac75981392a4092c9efaa0d62a40817627fc37222d77`。最终整合按历史层加上所有任务的新增层，逐项断言实际顺序和总数。Task57 的 slice(110) 断言在集成时对应新增层的准确位置。禁止删除旧断言或改成宽松下限。
3. 以最终资源标识执行 `node scripts/update_task27_publication.mjs`、`node scripts/check_js_module_graph.mjs`、`node scripts/check_storage_contract.mjs`、`npm run build` 和 `node qa/aeris-release/ci-pages-build.mjs artifacts/task58/pages.json`。离线层、动态入口和回滚产物必须同时对齐。
4. 在整合后的实际提交重跑 [测量方法](METHOD.md) 中的候选组。使用独立输出目录归档 57 对照及 58 全量数据，另行运行 Task58 的 /trial 五轮。若新导航更换了节点，先核对等效业务完成条件，不降低断言。验收还包括控制台异常、登录注册、导航返回、语言、主题、队列、权益和动画。
5. 结合最终 Git SHA 和 Linux Core CI 清单，使用 Task58 的 qa/task58/hosted.mjs 核实 Git Preview、实际部署及 PWA 字节。只读拉取托管资源另作核对。当前分支本地成绩不能代替集成基线或托管验收。
