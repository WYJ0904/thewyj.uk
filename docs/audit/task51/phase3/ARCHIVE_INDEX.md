# Task 51 三期：私有历史媒体恢复索引

本批仅包括四个旧录屏，共 2,328,150 字节。未归档运行时资源、QA 夹具、基线、配置或报告。沿用前两期私有 R2 Bucket：已实测 `r2.dev` 禁用，且没有自定义域名。上传后使用独立的授权下载核对 ZIP SHA-256、CRC、成员清单及每个成员的长度和 SHA-256。没有重写 Git 历史。

## 恢复

1. 从现有受控发布回执取得私有 Bucket 名称，从本目录的 `ARCHIVE_MANIFEST.json` 取得对象键。
2. 使用既有授权的 `wrangler r2 object get '<private-bucket>/<key>' --remote --file '<new-file.zip>'` 下载；先核对 ZIP 的 SHA-256，再解到空目录并逐个核对成员后才恢复原路径。
3. 离线可从清单记录的 `source_commit` 和 `path` 读取 Git blob：`git cat-file blob '<source_commit>:<path>'`。写文件时使用二进制安全的重定向并核对 SHA-256。

不要添加公开对象 URL 或传播凭据。前两期的归档清单和历史大小基线保持不变。

## 个人仪表盘录屏

- 修复前：`docs/owner1212/before-drag.webm`
- 修复后：`docs/owner1212/after-drag.webm`

## Task 41 对战录屏

- `docs/task41/evidence/battle.mp4`

## Task 43 侧边栏录屏

- `docs/task43/sidebar-combined.webm`
