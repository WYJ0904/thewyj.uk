# Aeris × DS

Clip pages and prompts in Chrome or Edge. Review selected text before handing it to Aeris or DS.

[Source](https://github.com/WYJ0904/thewyj.uk/tree/main/extensions/aeris-ds) · [License](LICENSE) · [Credits](THIRD_PARTY_NOTICES.md) · [Security](https://github.com/WYJ0904/thewyj.uk/blob/main/SECURITY.md)

## Install / 安装

- **Chrome：** 已在 [Chrome Web Store（版本 1.0.1）](https://chromewebstore.google.com/detail/ljcnnhekgbiceoaakhfgiejnkcifjkfo) 正式上线，可直接安装。
- **Edge：** Microsoft Edge Add-ons 尚未确认公开上线；暂可使用下面的开发者模式安装方式。

Chrome 1.0.1 is available in the Chrome Web Store. The Edge Add-ons listing is not yet confirmed public.

### 开发者模式安装 / Developer mode

在 Chrome 或 Edge 的扩展管理页启用开发者模式，选择「加载已解压的扩展程序」，指向本文件所在目录。固定扩展图标。在普通网页点击图标后选择正文、选区或仅链接。切换来源后重新点图标授权。不会读取表单、Cookie 或平台接口。请检查正文及地址路径是否有敏感信息。

商店版的收藏提示词以 AES-GCM 加密保存在扩展本地，密钥由同一浏览器配置保存，勿收藏密钥。草稿只留在当前面板内存，关闭前可导出。站点权限只在点击交接时申请，可在扩展设置撤销。请先登录目标站。选择「在 DS 中分析」只填入空白草稿，用户确认发送时按原有规则计费。知识库接收带分类的 Markdown，须在 Aeris 点击上传并建立索引，检索分类名或正文即可查找。限制由原站决定。未授权、网站变更或额度不足时可保留文件手动导入。

© WYJ0904 · [Aeris](https://www.thewyj.uk) · AGPL-3.0-only。随包提供源文件、LICENSE 和 NOTICE。

## 对话迁移

1.0.1 批量导入最多 1000 个会话。含纯图片、没有可用正文或格式不支持的会话整条跳过，分支损坏或容量超限的会话记为失败。展开「查看原因」按源文件序号核对。成功数仅统计本地解析结果，向原站交接时仍需选择当前会话并确认。文件超过 32 MiB 或 JSON 语法损坏时整份拒绝。

从 DS 交接到 DeepSeek 时，在 ds.thewyj.uk 当前对话页点击扩展图标，选择「读取 DS 当前对话」。要保留 Markdown 原文，优先使用 DS 侧栏「导出 JSON」并在扩展中选取文件。按当前分支及其最新回复还原，不复制思考记录和其他回复。核对角色和勾选范围后点「复制选中对话给 DeepSeek」，自行在官网粘贴、确认、发送。写入剪贴板被拒时可手动复制。此操作仅传递带角色的 Markdown 文本，不同步账号、额度或原生会话状态。

在 chat.deepseek.com 打开一段会话，点击扩展图标 → 对话迁移 → 读取当前对话。只读取已加载的可见消息，通过网页标记识别角色、还原常见 Markdown。虚拟列表、公式、链接、复杂表格和未加载消息可能不完整，须逐条核对。若页面布局变化，改用本地 JSON。原文 Markdown 以文件为准。

- DeepSeek v3 导出 ZIP 在本机解压，选择 chat_sessions 下的单会话 JSON。保留当前分支。若要迁移全部原始分支和附件，请在 DS 原有聊天管理中直接导入官方 ZIP。
- 支持 ChatGPT conversations.json 的当前 mapping 分支、Claude chat_messages 和 Gemini contents/parts 文本。可提供通用文件 `{"title":"示例","messages":[{"role":"user","text":"问题"},{"role":"assistant","text":"**回答**"}]}`。不解析任意 HTML、Takeout 网页、压缩包、图片或引用附件。单文件 32 MiB、单会话 5000 条。仅迁移对话文本，跳过系统与工具消息。请勿提交账号资料。
- 全选或勾选部分消息，可修改角色、标题、文字。原生导入须从用户开始并交替问答。生成的兼容 v3 文件使用新 ID、转换时间和占位用量，不代表来源平台时间、消耗或官方同步。每次重新生成视作新对话，请勿重复导入。非交替片段可用「作为草稿」，此时只是一条带角色标注的文本。
- 点击在 DS 导入，检查目标账号，上传并预览 → 确认导入 → 查看对话，再输入新消息。模型上下文窗口、历史策略、会员、可用性和计费由 DS 原站决定。没有后台同步。Aeris 保存和本地导出都只使用当前勾选的内容，分类写入文件名和正文，在知识库按关键词搜索或下载原件。

## 离线安装与复现 / Offline install and packaging

解压 ZIP 后，在 Chrome 的 `chrome://extensions` 或 Edge 的 `edge://extensions` 启用开发者模式，加载直接包含 `manifest.json` 的目录。此包未由商店签名，不会自动更新。安装后可先用模拟提示词测试收藏、重载和删除。卸载前请备份需要保留的内容。

Extract the ZIP, enable Developer mode in the extensions manager and select **Load unpacked**. Choose the folder containing `manifest.json`. Pin the extension, open it on a regular web page and review the selected text before handing it off. Unpacked installs have their own local storage and require manual updates.

本目录是可直接加载的源码。无需 Node 或编译。在仓库的本目录或解压目录用 Python 3.8+ 运行以下命令。脚本只打包列出的文件，并从仓库根目录补齐署名、贡献与安全文档。已解压的包可独立重建。

Run with Python 3.8+ from this directory or the extracted release. The package uses only the standard library. Compare the printed SHA-256 with the checksum published alongside the release.

```sh
python package.py ../dist
```

[隐私 / Privacy](https://thewyj.uk/extension-privacy) · [贡献 / Contributing](https://github.com/WYJ0904/thewyj.uk/blob/main/CONTRIBUTING.md) · [署名 / Attribution](https://github.com/WYJ0904/thewyj.uk/blob/main/ATTRIBUTION.md) · [NOTICE](NOTICE)

Original software by WYJ0904 — [https://www.thewyj.uk](https://www.thewyj.uk). Preserve the applicable credit under section 7(b) and accurately identify modified versions under section 7(c). Report security issues privately, using synthetic examples only.
