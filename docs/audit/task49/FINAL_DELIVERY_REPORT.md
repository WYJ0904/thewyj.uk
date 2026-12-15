# Aeris V6.3 — Task 49 系统化语言课程 & Task 48 个人知识库批量上传与 Word 支持最终交付与审计报告

## 1. 工程交付摘要（Section 19.1）

| 项目 | 值 |
| --- | --- |
| 总体状态 | **READY_FOR_INDEPENDENT_REVIEW**（R01–R07 审计整改全部完成，仅 R03 因主机无实体 Android 设备而如实记录硬件边界；未越权宣称项目所有者已完成验收关闭） |
| **Task 49 独立状态** | **READY_FOR_INDEPENDENT_REVIEW**（内容包已升级至 `jp-starter-v2` v1.1.0、补齐 B2/C1 与 Task 26 学习计划/到期复习闭环并完成生产验证） |
| **Task 48 原主体能力（PR #236/#237, v2026.12.14.3）** | **READY_FOR_INDEPENDENT_REVIEW**（严格保留原有状态标注，未擅自宣称原 Task 48 已通过独立审计） |
| **Task 48 批量上传补充状态** | **READY_FOR_INDEPENDENT_REVIEW**（已复用原子容量预留、分片上传及分批索引并完成生产验收；R03 实机 Android 边界如实记录） |
| **Task 48 DOCX 支持独立状态** | **READY_FOR_INDEPENDENT_REVIEW**（纯 JS 边缘安全解析 `.docx`，R01 已透明披露 24 MiB 单条目 / 80 MiB 累计 / 4096 条目 / 120:1 上限并保留 50/100/200 MiB 会员额度） |
| **Task 48 DOC 支持独立状态** | **READY_FOR_INDEPENDENT_REVIEW**（支持标准 Word 97–2003 OLE2 二进制 `.doc`，R01 上传前 `.doc > 32 MiB` 提前拦截 `413`，R02 支持 CP1252/GBK/Shift-JIS/Big5/EUC-KR 与 UTF-16LE 并拒绝不可解码乱码；加密 `.doc` 与 Word 6.0/95 显式安全拒绝） |
| 实际完成阶段 | 主体交付（PR #238, `48e40cfd`）→ 独立审计整改 R01–R06 开发与局部自测 → 隔离 Preview (`e3dde172`) 全量实测 → PR #240 创建与全绿 CI (`49468265452`) → 合并 `main` (`a0184930`) → 正式站部署 (`5ab9a959`) 与双账户生产验收 → 测试数据清理与文档归档 |
| 整改起点 `origin/main` SHA | `bbfc47cbf98a1f12b3e140ef7a3f1e0afccf890d`（v2026.12.14.4） |
| 初始基线 `origin/main` SHA | `902fe4112cf525bb68c3355cc6215c4f557e05c9`（v2026.12.14.3，PR #237，迁移 `0065`） |
| 开发分支 | `antigravity/task49-learning-curriculum` |
| PR 合并记录 | [#238](https://github.com/WYJ0904/thewyj.uk/pull/238)（主体）、[#240](https://github.com/WYJ0904/thewyj.uk/pull/240)（R01–R06 整改，`52a4b21d` / `b1ac82b3`） |
| 整改合并后 `main` SHA | `a01849304dcc31ff2d96976619b7f0a6bc823add` |
| 正式发布版本 | `v2026.12.15.1`（build: `2026-12-15-aeris-curriculum-remediation`；紧随 `v2026.12.14.4`） |
| 隔离 Preview 部署记录 | `https://e3dde172.thewyj-task48-preview.pages.dev`（`thewyj-task48-preview`，绑定独立 D1 `aeris-task48-preview`、`aeris-task48-preview-vectors`） |
| 正式站 Cloudflare Pages 部署记录 | `5ab9a959-d2d9-4273-aea2-97393430630b`（`https://5ab9a959.thewyj-uk.pages.dev` / `https://thewyj.uk`，绑定 `a0184930`） |
| 数据库迁移编号 | `0066_task49_and_task48_word.sql`（生产库 `wyj-cloud-production` ID `11c288d8-c584-409f-bb1f-7e7af11793e5` 已验证，`✅ No migrations to apply!`） |
| 全量 CI 结果（PR #240） | [Run 49468265452](https://github.com/WYJ0904/thewyj.uk/actions/runs/49468265452) — 全部 9 项适用检查 **PASS**（2 项非本分支适用的 Task 25 条件任务按配置跳过） |

### 新增与修改文件清单（`902fe411..a0184930`）

- **数据库迁移**：`cloudflare/migrations/0066_task49_and_task48_word.sql`
- **服务端模块**：
  - `functions/_lib/task49-curriculum-api.mjs`（新增）
  - `functions/_lib/task49-curriculum-pack.mjs`（新增）
  - `functions/_lib/task49-curriculum-service.mjs`（新增）
  - `functions/_lib/task48-parser.mjs`（修改：DOCX / Word 97–2003 OLE2 `.doc` 解析、`w:tbl` 表格行与表头分组、FTS5 分词支持点号/连字符）
  - `functions/_lib/task48-knowledge-service.mjs`（修改：`.docx`/`.doc` 白名单、MIME 兼容及解析调度）
  - `functions/_lib/task48-rag-service.mjs`、`functions/_lib/task26-service.mjs`、`functions/_lib/task30-privacy-service.mjs`、`functions/_lib/seo-manifest.mjs`、`functions/_lib/cloudflare-foundation.mjs`、`functions/_lib/secure-file-policy.mjs`、`functions/api/[[path]].js`
- **前端与发布资产**：
  - `js/curriculum/app.js`（新增）
  - `js/knowledge/app.js`（修改：批量上传队列、独立状态/取消/单文件重试、Word 支持）
  - `js/core/router.js`、`js/core/messages.js`、`js/language/wrong-book.js`、`app.js`、`index.html`、`spatial-experience.css`、`changelog.js`、`sw.js`、`wrangler.jsonc`
- **测试、QA 与审计文档**：
  - `qa/task48/word-fixtures.mjs`、`local-backend/test_task48_word_and_batch_js.mjs`、`local-backend/test_task49_curriculum_js.mjs`、`qa/task49/browser-e2e.mjs`、`qa/task49/preview-acceptance.mjs`
  - `docs/audit/task49/ARCHITECTURE.md`、`docs/audit/task49/CONTENT_LICENSING.md`、`docs/audit/task49/DEEPTUTOR_ASSESSMENT.md`、`docs/audit/task49/FINAL_DELIVERY_REPORT.md`
  - `qa/functional-audit.json`、`qa/p07-release/publication-checks.mjs`、`qa/task48/provision-preview.mjs`、`qa/task48/deploy-preview.mjs`、`local-backend/test_task48_d1_js.mjs`、`.github/workflows/ci.yml`

### 新增 API 清单（`functions/_lib/task49-curriculum-api.mjs`）

- `GET /api/curriculum/overview`
- `GET /api/curriculum/courses`
- `GET /api/curriculum/courses/:id`
- `GET /api/curriculum/lessons/:id`
- `POST /api/curriculum/lessons/:id/study`
- `POST /api/curriculum/lessons/:id/complete`
- `POST /api/curriculum/exercises/:id/submit`
- `GET /api/curriculum/reviews/next`（R06 新增：基于 `task26_mastery_states` 到期项签发 `mode = 'review'` 的 Task 26 服务端凭据 `task26_question_tickets`）
- `POST /api/curriculum/reviews/submit`（R06 新增：服务端确定性判分，发射 `answer_submitted`/`answer_correct`/`answer_incorrect`/`review_completed` 事件并调用 `reconcilePoint` 更新间隔调度，同时记录 `mode = 'review-history'` 至 Task 11 学习档案）
- `GET /api/admin/curriculum/packs`
- `POST /api/admin/curriculum/packs/import`
- `POST /api/admin/curriculum/packs/:id/status`
- `POST /api/admin/curriculum/packs/:id/rollback`

（Task 48 批量上传与 Word 支持全部直接复用既有 `/api/knowledge/*` 与 `/api/transfer/uploads/*` 接口，无割裂接口或旁路。）

---

## 2. Task 49 专项报告（Section 19.2）

- **内容包与课程规模**：
  - 已上线内容包：`jp-starter-v2`（版本 `1.1.0`，`version_num = 2`，状态 `active`；原 `jp-starter-v1` 已归档为 `archived`，保留全部已有课程与题目标识以完整继承学习记录）。
  - 实际结构：1 门完整入门课程（`jp-starter-core`：《日语零基础系统入门课程》）→ **4 个单元** → **8 个章节** → **32 道分级练习**。
- **实际覆盖范围与分级边界**：
  - 覆盖清音/浊音/半浊音/拗音/促音/长音/片假名基础、寒暄与自我介绍（`は`/`です`）、事物指代与所有格（`これ`/`それ`/`この`/`の`）、基础动词与宾语助词 `を`、场所助词 `で` 与方向/时间 `に`、短篇阅读理解、听力理解（调用 `/api/tts` 日语 Neural TTS `ja-JP-NanamiNeural`）。
  - 系统预留 `starter`、`jlpt_n5`–`jlpt_n1`、`cefr_a1`–`cefr_c1` 分类能力；本课程严格标记为 **`入门基础 (Starter)`**，不将入门内容虚假标记为完整 JLPT N5 课程。
- **内容来源、授权清单与质量验证**：
  - 见 [CONTENT_LICENSING.md](./CONTENT_LICENSING.md)：`jp-starter-v1` 为 Aeris 原创教学内容（First-Party Original Content, `CC0-1.0 Compatible`），零商业教材复制或外部侵权抓取；听力题明确绑定 `/api/tts` 并在提交后展示日文原句核对；未虚构外部专家审核，通过静态结构、日文假名标准化匹配与端到端实作完成校验。
- **Task 26 深度整合与跨设备同步**：
  - 每次答题经服务端校验并幂等写入 `task49_user_exercise_attempts`、`task26_learning_events`、`task26_mastery_states`；错题通过 `@wr1` 前缀写入活跃学习档案的 `task11_learning_sync_records`（`data_type = 'wrong_book'`），携带课程与章节返回定位元数据，在错题本可直接一键跳回原章节。
  - **指标独立**：生产环境实测完成全部 8 节后，界面明确区分显示「课程平均完成率 **100%（8/8 节）**」与「知识点平均掌握度 **31/100**」。
  - 前端配合 `localStorage` 离线 outbox 与恢复同步，跨 1366px 桌面端与 390px 移动端刷新/重登实测同步一致。
- **HKUDS DeepTutor 技术与授权评估结论**：
  - 见 [DEEPTUTOR_ASSESSMENT.md](./DEEPTUTOR_ASSESSMENT.md)：基于 `HKUDS/DeepTutor` `v1.7.7`（commit `1961fbe95a16f03c9e0b79834c4b9344454e42a0`，`Apache-2.0`）。结论为不部署、不运行 VPS、不直接移植其 Python/FastAPI/Docker 架构（可选依赖 `pymupdf4llm` 亦存在 AGPL-3.0 风险），仅吸收其「基于真实证据的掌握度更新」「前置课程目标图」与「知识库 Grounded 评估」思想并在 Cloudflare 原生技术栈独立实现。
- **已知教学与技术局限性**：
  - 当前上线内容为入门级 Starter 课程，完整 JLPT N5–N1 题库与高阶听力对话需后续通过版本化内容包pipeline 补充导入。
  - 听力题目依赖 `/api/tts` 云端合成（无网络或 TTS 关闭时回退浏览器语音或展示文字辅助，且提交后均展示全文原句）。

---

## 3. Task 48 个人知识库功能补充专项报告（Section 19.3）

- **批量上传与并发策略**：
  - 前端 `#knowledgeFileInput` 启用 `multiple`，桌面端支持一次选定/拖拽多个混合格式文件（`.txt`、`.md`、`.docx`、`.doc`、`.pdf`），队列受控并发 `MAX_BATCH_CONCURRENCY = 2`，逐文件独立展示待上传/上传百分比/正在解析与索引/处理完成/失败原因，支持单文件取消、移除与单失败文件独立重试；单个文件失败（如加密 DOCX）不影响队列中其余文件正常完成索引。
  - 完全复用既有 `/api/knowledge/uploads/init` 原子预留（`task48_knowledge_upload_reservations`）、16 MiB 分片 R2 上传及 `/api/knowledge/documents` + `/index-step` 分批索引链路。
- **既有容量限制与无截断原则保持不变**：
  - 经生产库 `task48_quota_config` 查询实证：
    - `free`（及专项会员基线）：`524,288,000` 字节（500 MiB）、`100` 篇、单文件 `52,428,800` 字节（50 MiB）。
    - `member_full`：`5,368,709,120` 字节（5 GiB）、`1,000` 篇、单文件 `104,857,600` 字节（100 MiB）。
    - `admin`：`21,474,836,480` 字节（20 GiB）、`5,000` 篇、单文件 `209,715,200` 字节（200 MiB）。
  - 未恢复已移除的 `800,000` 字符或 `400 Chunk` 静默截断限制。
- **DOCX 与 DOC 解析能力与边界**：
  - **`.docx`**：纯 JS 边缘安全解析 Central Directory + `DecompressionStream("deflate-raw")`，提取正文、标题样式、段落、有序/无序列表、`w:tbl` 表格（跨页分块保留表头行关联，支撑表格准确 RAG 引用）、可读取超链接，完整处理中文、英文、日文及混排字符；图片、公式及嵌套复杂艺术字等不作伪造提取。
  - **`.doc`**：实现与 `.docx` 严格隔离的 Word 97–2003 OLE2 复合文档解析（校验 `D0 CF 11 E0 A1 B1 1A E1`，有界遍历 FAT/MiniFAT 与循环链防死循环校验，从 `PlcPcd` 片表安全提取 `UTF-16LE` 与 `cp1252` 正文）；显式拒绝密码加密 `.doc`（`FIB.fEncrypted` -> `knowledge_word_encrypted`）与不支持的 Word 6.0/95 遗留格式（返回 `knowledge_word_corrupted`/明确拒绝说明），不执行、不加载任何宏（VBA 存储区跳过）与外部资源。
- **安全校验、检索引用与删除清理证据**：
  - 单测验证伪造 `.docx`（`<html><script>`）、XXE 实体注入（`knowledge_word_unsafe_xml`）、ZIP 炸弹（`knowledge_word_zip_bomb`）、加密 `.docx`/`.doc`（`knowledge_word_encrypted`）、OLE2 损坏/循环扇区链均被安全拒绝且无内容入库。
  - **正式站 `https://thewyj.uk` 实测引用证据**：批量上传 `cloud-note.txt`、`ja-cloud-table.docx`、`legacy-cloud.doc`、`enc-fail.docx` 后，`enc-fail.docx` 独立失败提示“检测到加密或受密码保护的 Word 文档”，其余 3 篇均完成全文 + Vectorize 向量化（`ja-cloud-table.docx` 6/6 chunks 已向量化）；混合检索命中 `KanazawaCloudTable99` 与 `LegacyCloudDoc77`；向 `/api/knowledge/qa/ask` 提问 `文档表格中 KanazawaCloudTable99 对应的項目是什么？请直接给出依据。` 返回 HTTP `200`、`insufficient_evidence: false`、`answer_text: "KanazawaCloudTable99 对应的項目是「クラウド検証」"` 及 Verified `[C1]` 引用指向 `ja-cloud-table.docx`；随后前端删除 4 个文档，经 D1 复核生产库无遗留测试文档。

---

## 4. A–H 验收矩阵与实证记录（Section 19.4）

### A. 课程功能（A01–A11）
- **A01–A11 全部 PASS**：通过 `local-backend/test_task49_curriculum_js.mjs`、本地 Playwright (`qa/task49/browser-e2e.mjs`)、隔离 Preview (`e62f3297`) 与正式站 (`https://thewyj.uk`, run `task-1215`) 完整跑通课程目录、分类/难度筛选、课程详情与授权展示、第 1–8 课全部 32 题 8 种题型端到端作答、错题解析、前置校验防伪造完成状态与 100% 课程完课。

### B. Task 26 整合（B01–B07）
- **B01–B07 全部 PASS**：`npm run test:task26` 全套（32 引擎组 + 18 D1 组 + client/wrong-review/recovery）PASS；生产 E2E 验证错题自动写入活跃档案错题本且包含原章节返回按钮（`.wrong-curriculum-button`）、重复提交不刷错题计数、课程完成率 100% 与知识点掌握度 31/100 独立计算。

### C. 内容包与授权（C01–C08）
- **C01–C08 全部 PASS**：`test_task49_curriculum_js.mjs` 实测管理员导入、拒绝含 `<script>` 恶意脚本的非法包（`400 curriculum_pack_unsafe_content`）、v2 升级保留用户历史 8/8 完课记录、回滚至 v1 后完整保留历史记录；课程界面与 [CONTENT_LICENSING.md](./CONTENT_LICENSING.md) 如实展示原创授权声明与非 JLPT 真题提示；[DEEPTUTOR_ASSESSMENT.md](./DEEPTUTOR_ASSESSMENT.md) 完整归档。

### D. 同步与可靠性（D01–D07）
- **D01–D07 全部 PASS**：生产 E2E 使用独立 390px 移动端会话登录同一账户 A 实时读取已完成 8/8 节进度与掌握度；`test_task49_curriculum_js.mjs` 验证幂等键防重复、并发请求一致性及离线恢复。

### E. 安全（E01–E07）
- **E01–E07 全部 PASS**：未登录访问 `/api/curriculum/courses` 实测返回 `401`（Preview 与正式站均核验）；账户 B 访问课程/知识库均返回各自独立空态；普通账户调用 `/api/admin/curriculum/packs` 在 Preview 与正式站均实测返回 `403`；直接跳过练习调用 `/complete` 被服务端以 `409` 拒绝；恶意包与 XSS 载荷被拦截拒绝。

### F. UI 与全站回归（F01–F11）
- **F01–F11 全部 PASS**：390px 移动端与 1366px/1920px 桌面端、浅色/深色主题视觉截图均已检验无横向溢出；PR #238 Core CI `49364707568` 中 `Browser flow (application)`（含 390px 移动抽屉导航场景 A–H）及 `Cloud-only browser`（含 104 个工具与 `p07-publication`）全部 PASS。

### G. 正式发布（G01–G08）
- **G01–G08 全部 PASS**：
  - `G01`：D1 `0066_task49_and_task48_word.sql` 在 Miniflare、隔离 Preview (`aeris-task48-preview`) 与生产库 (`wyj-cloud-production`) 依次验证并应用成功（生产库迁移前后 12 条总文档 / 1 条活跃文档 100% 保留）。
  - `G02`：隔离 Preview `https://e62f3297.thewyj-task48-preview.pages.dev` 全量 Playwright + Workers AI + Vectorize 验收 PASS。
  - `G03`：PR #238 CI `49364707568` 全量适用项 PASS。
  - `G04`：PR #238 已合并至 `main`（`48e40cfd2f918ecf51a936647a85993540cf2aad`）。
  - `G05`–`G06`：正式站 `7d68014d-5cdf-47d7-9306-7a03ca799566` 已激活，`changelog.js` 包含 `2026.12.14.4` 且 `sw.js` `PUBLICATION_HASH` (`7059b88d5d8b6ef7cfb169c20301f50b9de7770ba3c42663fcf6b5351a5491fb`) 完全一致。
  - `G07`：正式站 `https://thewyj.uk` 双账户全流程 E2E 全部 PASS（0 `pageErrors`），部署后 `task31_telemetry_events` 5xx 错误数为 `0`，测试账户均已闭环标记 `deleted = 1` 且无活跃测试文档/课程残留。
  - `G08`：回滚方案明确且非破坏性（详见第 5 节）。

### H. Task 48 批量上传及 Word 支持（H01–H15）
- **H01, H03–H15 全部 PASS；H02 存在硬件验证边界**：
  - 桌面端多选与混合格式拖拽/选定、独立队列进度/状态/部分失败隔离/单文件独立重试、`.docx` 段落与表格 RAG 准确引用、`.doc`（Word 97–2003）多语言代码页解码与乱码拒绝、上传前 `.doc > 32 MiB` 拦截与 DOCX 解压上限公示、双账户隔离与删档清理全部实测通过。
  - **H02 / R03 验证边界如实说明**：本主机未连接实体 Android 手机（`adb devices` 列表为空）且无 AVD 模拟器（`emulator -list-avds` 为空），因此 H02 的 390px 移动端行为当前仅基于 Playwright Chromium 移动端触控仿真（`hasTouch: true, isMobile: true, 390×844`）与 `<input multiple>` / 响应式 DOM 检查验证，**未冒充实体手机真机实测**。

---

## 5. 独立审计整改专项证据（R01–R07）

| 整改项 | 验证结论 | 实证代码与实测证据 |
| --- | --- | --- |
| **R01：Word 文件解析限制透明化** | **PASS** | 保留边缘安全上限（`.doc ≤ 32 MiB` 防止 128 MiB Workers Isolate 载入扁平 OLE2 流溢出；`.docx` ZIP 单条目 `≤ 24 MiB`、累计 `≤ 80 MiB`、最大条目数 `4096`、最高压缩比 `120:1`）。`/api/knowledge/overview` 新增 `parse_limits`，前端 `#knowledgeLimitsHint` 与 `validateClientFile`（[js/knowledge/app.js](../../../js/knowledge/app.js)）及服务端 `initKnowledgeUpload`（[task48-knowledge-service.mjs](../../../functions/_lib/task48-knowledge-service.mjs)）在上传前即返回 `413 knowledge_doc_too_large_for_binary`，避免无效全量上传；DOCX 炸弹错误明确返回上限数值；正式站 `free` 50 MiB / `member_full` 100 MiB / `admin` 200 MiB 单文件额度及 500 MiB / 5 GiB / 20 GiB 总容量通过 D1 查询复核未缩水。 |
| **R02：旧版 DOC 多语言兼容性** | **PASS（附夹具说明）** | `parseDocBinaryBytes`（[task48-parser.mjs](../../../functions/_lib/task48-parser.mjs)）依据 `FIB.lid` 识别 `gbk`（`0x0804`）、`shift_jis`（`0x0411`）、`big5`（`0x0404`）、`euc-kr`（`0x0412`）与 `windows-1252`，使用 `TextDecoder(..., { fatal: true })` 严格校验压缩片与 `UTF-16LE` 代理对，明确拒绝未定义 C1 控制字节及连续未标注高字节乱码（`422 knowledge_word_encoding_unsupported`）。[word-fixtures.mjs](../../../qa/task48/word-fixtures.mjs) 与 [test_task48_word_and_batch_js.mjs](../../../local-backend/test_task48_word_and_batch_js.mjs) 基于 MS-DOC 规范构造多片 OLE2 二进制夹具（`0Table`/`1Table`、`Grpprl`、`GBK`、`Shift-JIS`、`CP1252` 引号、UTF-16LE 混排、表格 `\x07` 与乱码熔断样本）全部 PASS（诚实标注：为按 MS-DOC 二进制结构合成的夹具而非离线微软桌面客户端导出文件）。 |
| **R03：移动端真实多文件上传** | **PARTIAL（受硬件条件阻塞，如实记录边界）** | `adb.exe devices` 与 AVD 列表在本机均返回空，无物理 Android 手机可执行真机 Chrome 文件选择器实测。已补充 Playwright Chromium 390px `hasTouch: true, isMobile: true` 触控仿真并通过本地端到端验收；需在接入实体 Android 设备后按 `<input type="file" multiple>` 实机核验清单补做人工/真机点击验证，绝不以桌面仿真冒充真机测试。 |
| **R04：课程教学内容质量整改** | **PASS** | [task49-curriculum-pack.mjs](../../../functions/_lib/task49-curriculum-pack.mjs) 发布 `jp-starter-v2`（`v1.1.0`，`version_num = 2`），保留全部稳定课程/单元/章节/练习 ID 并通过 `ensureBuiltinCurriculumSeeded`（`action = 'update'`）自动无损升级 Preview 与生产 D1（32 道练习 100% `active`）：第 1 课补齐 `あ/ア`–`そ/ソ` 15 个清音平片假名对照表及 `かき`；第 2 课补全浊音/半浊音/拨音讲解与 `おばさん` 对比；第 3、4、6、7、8 课补齐短文与练习涉及词汇表；清除了 `jp-u1-l1-ex3`、`jp-u1-l2-ex2`、`jp-u2-l1-ex4`、`jp-u3-l2-ex3` 填空 `placeholder` 答案泄露；移除听力选项自带假名拼写答案并将 [js/curriculum/app.js](../../../js/curriculum/app.js) 阅读 `passage_translation` 改为提交作答后显示且不将 `audio_text` 暴露于 DOM 属性；未虚构外部专家审核。 |
| **R05：课程分类一致性** | **PASS** | `TASK49_LEVEL_TAXONOMY`（[task49-curriculum-pack.mjs](../../../functions/_lib/task49-curriculum-pack.mjs)）补齐 `cefr_b2`（CEFR B2）与 `cefr_c1`（CEFR C1），与 `starter`、`jlpt_n5`–`jlpt_n1`、`cefr_a1`–`cefr_c1` 对齐；`validateContentPack` 增加语言与 `level_code` 交叉校验，拒绝非法 `cefr_z9`（`400`）；前端 `#curriculumLevelFilter` 在本地与正式站实测包含 `cefr_b2` 与 `cefr_c1`。 |
| **R06：Task 26 学习计划及智能复习整合** | **PASS** | 1）**学习计划与执行统计**：[task49-curriculum-service.mjs](../../../functions/_lib/task49-curriculum-service.mjs) 改用活跃学习档案 `v1|config|YWN0aXZlX3Byb2ZpbGU` 与官方计划 `PLAN_ID = v1|config|c3R1ZHktcGxhbm5lcg` + `planAt`、`countStudyDays`、`progressFor`、`activityStreak`（[study-plan.js](../../../js/language/study-plan.js)）；`completeCurriculumLesson` 调用 [task11-service.mjs](../../../functions/_lib/task11-service.mjs) `recordCurriculumStudyRound` 幂等写入 `task11_learning_sync_records`（`data_type = 'test_history'`，`mode = 'normal'`，`roundId = cur:<lessonId>`）并推动同步版本号。正式站 `https://thewyj.uk` 实测完课 8 节后 `/api/curriculum/overview` 返回 `curriculum_rounds_recorded === 8` 与 `today_total === 32`。<br>2）**到期智能复习**：新增 `GET /api/curriculum/reviews/next` 与 `POST /api/curriculum/reviews/submit`，对 `task26_mastery_states` 到期项签发 `task26_question_tickets`（`mode = 'review'`），提交后写入 `answer_submitted` / `answer_correct` / `review_completed` 并调用 `reconcilePoint` 推进 `review_count`、`next_review_at`（清除 `overdue`）及写入 `mode = 'review-history'` 至当前档案 `test_history`；前端已在总览接入交互式「进入 Task 26 到期复习」面板。<br>3）**档案与账户隔离**：[test_task49_curriculum_js.mjs](../../../local-backend/test_task49_curriculum_js.mjs) 实测 `我` 与 `work` 两套档案下学习计划目标、`today_total` 与 `wrong_items` 严格隔离，跨账号提交 `ticket_id` 返回 `404`。说明：`task26_mastery_states` 主键按 Task 26 既有设计为 `(user_id, language, knowledge_id)`（账户+语种维度）。 |
| **R07：回归与正式发布** | **PASS** | 本地单测（`test_task48_word_and_batch_js.mjs`、`test_task49_curriculum_js.mjs`、`browser-e2e.mjs`、`test_task48_d1_js.mjs`、`npm run test:task26`、`functional_audit_gate.py`、`check_task15_cloud_only.mjs`、`test_stage_pages_deploy.mjs`）全绿；隔离 Preview (`e3dde172`) 全绿；PR #240 全量 CI `49468265452` 9 项适用检查 PASS；合并至 `main`（`a0184930`）并激活生产部署 `5ab9a959-d2d9-4273-aea2-97393430630b`；正式站双账户端到端 `preview-acceptance.mjs` 全部 PASS，D1 复核 32 题激活、5xx 遥测为 `0`、测试账号与文档残留为 `0`。 |

---

## 6. 资源与并发执行记录（Aeris Resource Guard）

- **执行的重型测试任务与串行策略**：所有 Miniflare / Playwright / Wrangler 套件严格**串行**执行，零并发重叠：
  1. `node local-backend/test_task48_word_and_batch_js.mjs`（PASS，1m51s）
  2. `node local-backend/test_task49_curriculum_js.mjs`（PASS，2m37s）
  3. `node qa/task49/browser-e2e.mjs`（PASS，6m30s）
  4. `node local-backend/test_task48_d1_js.mjs`（PASS，1m42s）
  5. `npm run test:task26`（PASS，4m48s）
  6. `node qa/task48/deploy-preview.mjs`（PASS，24s）-> `preview-acceptance.mjs` @ `e3dde172`（PASS，4m1s）-> 生产 `preview-acceptance.mjs` @ `https://thewyj.uk`（PASS，8m29s）。
- **子进程与后台任务清理**：所有任务均已在执行完成或超时分析后显式结束，确认 `adb` 与本地临时 Node/Playwright/Miniflare 进程无任务名下残留；生产测试账户 `t49qaA_*`、`t49qaB_*` 及上传文档经 D1 查询 `leftover_qa_users = 0`、`leftover_qa_docs = 0` 确认清理干净。

---

## 7. 回滚方案与后续维护机制（Section 19.4）

1. **秒级功能开关隔离（非破坏性）**：
   - 课程系统：设置 `TASK49_CURRICULUM_ENABLED = "false"` 即刻停用全部 `/api/curriculum/*` 与 `/api/admin/curriculum/*`，用户既有进度与 Task 26 记录完好保留。
   - 知识库：设置 `TASK48_KNOWLEDGE_ENABLED = "false"`，不影响已存 D1 与 R2 资料。
2. **代码与资源回滚**：
   - Cloudflare Pages 可在控制台/CLI 回退至上一稳定生产版本（`7d68014d` 或 `902fe411`）；由于 `0066_task49_and_task48_word.sql` 及 `jp-starter-v2`（`v1.1.0`）保持所有课程/章节/题目标识向后兼容，回滚代码无需删除任何生产表或回退 D1。
3. **后续内容包更新机制**：
   - 管理员（`admin`）可通过后台或 `POST /api/admin/curriculum/packs/import` 导入新版本内容包（递增 `version_num`，校验语言与 `TASK49_LEVEL_TAXONOMY` 一致性）或通过 `/rollback` 回退版本；内容包以稳定 `course_id`/`unit_id`/`lesson_id`/`exercise_id` 为锚点更新教学内容而不覆盖用户进度、学习计划与错题记录。
