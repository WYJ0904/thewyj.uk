export function createWorkflowSchema(host) {
  const {
    root,
  } = host;
  const SCHEMA_VERSION = 1;
  const MAX_WORKFLOW_BYTES = 48 * 1024;
  const MAX_WORKFLOWS = 50;
  const MAX_STEPS = 20;

  const WORKFLOW_TOOL_ID = "workflow";
  const ID_PATTERN = /^(?:wf|step)_[a-z0-9][a-z0-9_-]{5,63}$/;
  // This file also runs in the offline engine test VM, before the UI is attached.
  const workflowCopy = {
    'tools': ["支持批量与云端配置","Batch processing and cloud settings available","一括処理・クラウド設定に対応"],
    'local': ["支持本地工作流","Local workflows available","端末でのワークフローに対応"],
    'locked': ["无工作流权限","Workflow access required","ワークフローの利用権限が必要です"],
    'offline': ["离线本地运行","Run locally offline","端末内でオフライン実行"],
    'verify': ["需要联网验证","Connect to verify access","接続して権限を確認してください"],
    'empty': ["还没有保存的工作流。可以从空白画布创建，或直接选用下方内置模板。","No workflows saved yet. Start from scratch or choose a template below.","保存したワークフローはありません。空のキャンバスから始めるか、下のテンプレートを選んでください。"],
    'inputText': ["文本文件","Text file","テキストファイル"],
    'image': ["单张图片","Single image","画像1枚"],
    'images': ["批量图片","Image batch","複数の画像"],
    'files': ["多文件","Multiple files","複数ファイル"],
    'archive': ["ZIP 压缩包","ZIP archive","ZIP ファイル"],
    'decode': ["读取文本编码","Decode text","文字コードを読み取る"],
    'remove': ["删除空行","Remove blank lines","空行を削除"],
    'duplicate': ["删除重复行","Remove duplicate lines","重複行を削除"],
    'sort': ["文本排序","Sort lines","行を並べ替え"],
    'csv': ["CSV 转 JSON","CSV to JSON","CSV から JSON へ"],
    'json': ["JSON 转 CSV","JSON to CSV","JSON から CSV へ"],
    'split': ["文本分割","Split text","テキストを分割"],
    'resize': ["图片尺寸调整","Resize image","画像サイズ変更"],
    'convert': ["图片格式转换","Convert image","画像形式を変換"],
    'watermark': ["文本水印","Text watermark","文字の透かし"],
    'exif': ["删除 EXIF","Remove EXIF","EXIF を削除"],
    'zip': ["打包为 ZIP","Create ZIP","ZIP を作成"],
    'publish': ["图片发布处理","Prepare an image for publishing","公開用の画像を作成"],
    'publishSteps': ["调整尺寸 → WebP → 文字水印 → 删除 EXIF","Resize → WebP → Text watermark → Remove EXIF","サイズ変更 → WebP → 文字の透かし → EXIF 削除"],
    'batch': ["图片批量发布","Prepare multiple images","複数の画像を公開用に処理"],
    'batchSteps': ["批量调整尺寸 → WebP → 删除 EXIF → ZIP","Batch resize → WebP → Remove EXIF → ZIP","一括リサイズ → WebP → EXIF 削除 → ZIP"],
    'clean': ["文本清理排序","Clean and sort text","テキストの整理と並べ替え"],
    'cleanSteps': ["读取编码 → 删除空行 → 去重 → 排序","Decode → Remove blank lines → Remove duplicates → Sort","文字コード読み取り → 空行削除 → 重複削除 → 並べ替え"],
    'normalize': ["CSV 规范转换","Normalize CSV","CSV の正規化"],
    'normalizeSteps': ["读取 CSV → 结构化 JSON → 规范 CSV","Read CSV → Structured JSON → Normalized CSV","CSV 読み込み → 構造化 JSON → CSV 正規化"],
    'waiting': ["等待","Waiting","待機中"],
    'success': ["完成","Completed","完了"],
    'failed': ["失败","Failed","失敗"],
    'runLabel': ["运行状态：","Status: ","実行状態："],
    'running': ["运行中","Running","実行中"],
    'skipped': ["已跳过","Skipped","スキップ済み"],
    'cancelled': ["已取消","Cancelled","キャンセル済み"],
    'none': ["无需额外参数","No extra parameters","追加パラメータなし"],
    'missing': ["未配置","Not configured","未設定"],
    'incompatible': ["不兼容","Incompatible","互換性なし"],
    'locally': ["本地已保存，点击保存可同步云端","Saved locally. Select Save to sync.","端末に保存済みです。「保存」で同期できます"],
    'resetFilter': ["清空筛选","Clear filters","絞り込みを解除"],
    'edit': ["编辑","Edit","編集"],
    'menu': ["工作流操作","Workflow actions","ワークフローの操作"],
    'draft': ["本机草稿","Local draft","端末の下書き"],
    'fromTemplate': ["已从模板创建，点击保存可同步云端","Created from template. Select Save to sync.","テンプレートから作成しました。「保存」で同期できます"],
    'created': ["已新建空白工作流","Blank workflow created","空のワークフローを作成しました"],
    'canConnect': ["可与当前流程衔接","Compatible with this workflow","このワークフローに接続できます"],
    'cannotMove': ["无法调整节点顺序","Can’t reorder nodes","ノードの順序を変更できません"],
    'insert': ["在此处插入节点","Insert node here","ここにノードを追加"],
    'enable': ["启用此步骤","Enable step","このステップを有効にする"],
    'nodeParams': ["节点参数","Node parameters","ノードのパラメータ"],
    'params': ["参数配置","Parameters","パラメータの設定"],
    'nodeOps': ["节点操作","Node actions","ノード操作"],
    'nodes': ["节点管理","Manage nodes","ノードの管理"],
    'earlier': ["前移一步","Move earlier","前に移動"],
    'later': ["后移一步","Move later","後ろに移動"],
    'clone': ["复制节点","Duplicate node","ノードを複製"],
    'delete': ["删除节点","Delete node","ノードを削除"],
    'noParams': ["此节点无需额外配置参数，将直接按当前顺序执行。","No additional settings. This node runs in the current order.","追加設定は不要です。現在の順序で実行します。"],
    'rows': ["每份行数","Lines per part","分割ごとの行数"],
    'format': ["输出格式","Output format","出力形式"],
    'quality': ["质量（0.1 - 1）","Quality (0.1–1)","画質（0.1～1）"],
    'offlineHint': ["离线时可运行手动流程，联网后再管理自动化与私人模板。","Manual workflows work offline. Reconnect to manage automations and private templates.","手動ワークフローはオフラインで実行できます。自動処理と非公開テンプレートの管理には接続が必要です。"],
    'text': ["文本","Text","テキスト"],
    'new': ["新建空白工作流","Start from scratch","空のワークフローを作成"],
    'sourceEncoding': ["源文本编码","Source encoding","元の文字コード"],
    'sortMode': ["排序方式","Sort order","並べ替え"],
    'ascending': ["升序","Ascending","昇順"],
    'descending': ["降序","Descending","降順"],
    'width': ["宽度","Width","幅"],
    'height': ["高度","Height","高さ"],
    'markText': ["水印文字","Watermark text","透かしのテキスト"],
    'markColor': ["水印颜色","Watermark color","透かしの色"],
    'offlineAutomation': ["请联网后管理自动化与私人模板","Connect to manage automations and private templates.","自動処理と非公開テンプレートの管理には接続が必要です"],
    'importedManual': ["导入的手动模板","Imported manual template","インポートした手動テンプレート"],
    'object': ["{a}必须是对象","{a} must be an object.","{a}はオブジェクトである必要があります"],
    'unknownField': ["{a}包含未知字段：{b}","Unknown field in {a}: {b}","{a}に不明な項目があります：{b}"],
    'unknownTool': ["未注册的工作流工具：{a}","Unregistered workflow tool: {a}","未登録のワークフローツール：{a}"],
    'configuration': ["{a} 配置","{a} settings","{a}の設定"],
    'invalidValue': ["{a}.{b} 取值无效","Invalid value for {a}.{b}","{a}.{b}の値が無効です"],
    'outOfRange': ["{a}.{b} 超出范围","{a}.{b} is out of range.","{a}.{b}が範囲外です"],
    'badLength': ["{a}.{b} 长度无效","Invalid length for {a}.{b}","{a}.{b}の長さが無効です"],
    'badColor': ["{a}.{b} 颜色无效","Invalid color for {a}.{b}","{a}.{b}の色が無効です"],
    'badStep': ["步骤“{a}”与上一步输出类型不兼容","“{a}” is incompatible with the previous output.","「{a}」は前のステップの出力形式に対応していません"],
    'tooLarge': ["工作流 JSON 不能超过 {a} KB","Workflow JSON must be at most {a} KB.","ワークフローのJSONは{a} KB以内にしてください"],
    'workflow': ["工作流","Workflow","ワークフロー"],
    'version': ["不支持的工作流版本：{a}","Unsupported workflow version: {a}","未対応のワークフローバージョン：{a}"],
    'id': ["工作流 ID 无效","Invalid workflow ID","ワークフローIDが無効です"],
    'nameLength': ["工作流名称必须为 1 至 80 个字符","Use 1–80 characters for the workflow name.","ワークフロー名は1～80文字で入力してください"],
    'date': ["工作流时间格式无效","Invalid workflow timestamp","ワークフローの日時が無効です"],
    'stepLimit': ["工作流最多包含 {a} 个步骤","A workflow can contain up to {a} steps.","ワークフローは{a}ステップまでです"],
    'nth': ["第 {a} 步","Step {a}","ステップ{a}"],
    'stepId': ["第 {a} 步 ID 无效","Invalid ID for step {a}","ステップ{a}のIDが無効です"],
    'duplicateId': ["步骤 ID 重复：{a}","Duplicate step ID: {a}","ステップIDが重複しています：{a}"],
    'enabledState': ["第 {a} 步启用状态无效","Invalid enabled state for step {a}","ステップ{a}の有効状態が無効です"],
    'untitled': ["未命名工作流","Untitled workflow","無題のワークフロー"],
    'missingTemplate': ["工作流模板不存在","Workflow template not found","ワークフローテンプレートが見つかりません"],
    'storage': ["浏览器未允许本地保存，当前修改只在本页有效","Local storage blocked. Changes are available only on this page.","ブラウザが端末への保存を許可していません。変更はこのページでのみ利用できます"],
    'accessOffline': ["离线权限缓存已过期或不包含{a}，请联网重新验证会员","Cached access expired or does not include {a}. Reconnect to verify membership.","保存した権限が期限切れか、{a}が含まれていません。再接続して会員情報を確認してください"],
    'access': ["当前会员不包含{a}","Your plan does not include {a}.","現在のプランには{a}が含まれていません"],
    'cancelledRun': ["工作流已取消","Workflow cancelled","ワークフローをキャンセルしました"],
    'primitive': ["工具运行原语不可用：{a}","Tool operation unavailable: {a}","ツールの操作を利用できません：{a}"],
    'csvHeader': ["CSV 表头存在重复字段","Duplicate field in CSV header","CSVの見出しに重複があります"],
    'objectList': ["JSON 步骤需要对象数组","This JSON step requires an array of objects.","JSONのステップにはオブジェクトの配列が必要です"],
    'emptyRows': ["没有可拆分的数据行","No rows to split","分割する行がありません"],
    'batchFailed': ["批量步骤中的所有图片均处理失败","All images in this batch failed.","一括処理したすべての画像で失敗しました"],
    'noOutput': ["没有可打包的成功结果","No successful results to package","圧縮できる処理結果がありません"],
    'runner': ["工作流工具没有运行器：{a}","No runner for workflow tool: {a}","このツールの実行機能がありません：{a}"],
    'needStep': ["请至少启用一个步骤","Enable at least one step.","1つ以上のステップを有効にしてください"],
    'runPermission': ["工作流运行权限","workflow execution","ワークフローの実行権限"],
    'batchPermission': ["批量处理权限","batch processing","一括処理権限"],
    'firstType': ["首个步骤不接受 {a} 输入","The first step does not accept {a} input.","最初のステップは{a}の入力に対応していません"],
    'inputType': ["步骤“{a}”不接受 {b} 输入","“{a}” does not accept {b} input.","「{a}」は{b}の入力に対応していません"],
    'busy': ["工作流已经在运行，请先取消或等待完成","A workflow is running. Cancel it or wait until it finishes.","実行中のワークフローをキャンセルするか完了までお待ちください"],
    'fileUnits': ["个文件","files","ファイル"],
    'manualEnable': ["请先添加并启用处理节点","Add and enable a node first.","先にノードを追加して有効にしてください"],
    'needNode': ["请先在画布中添加并启用至少一个处理节点。","Add at least one enabled processing node to the canvas.","キャンバスに処理ノードを1つ以上追加し、有効にしてください"],
    'setup': ["请先配置节点","Set up a node first","ノードを設定してください"],
    'incompatibleNodes': ["节点连接不兼容","Incompatible nodes","ノードを接続できません"],
    'sequence': ["当前启用节点序列不兼容：{a}","Incompatible sequence of active nodes: {a}","有効なノードの組み合わせに互換性がありません：{a}"],
    'adjust': ["请调整节点顺序","Reorder the nodes.","ノードの順序を調整してください"],
    'selectFiles': ["选择或追加多文件（最多 {a} 个）","Choose or add files (up to {a})","ファイルを選択・追加（最大{a}件）"],
    'fileHint': ["首步输入：{a}；支持单次或分次多选，最多 {b} 个文件且总计不超过 {c} MB。","Input: {a}. Choose files together or in batches. Limit {b} files, {c} MB total.","入力：{a}。一括でも分けてでも選択できます。最大{b}件、合計{c} MBまでです。"],
    'dropFiles': ["或拖拽到此处（最多 {a} 个，支持追加）","Or drop files here (add up to {a})","またはここにドロップ（追加可・最大{a}件）"],
    'imageUnits': ["张图片","images","画像"],
    'selectImages': ["选择图片（支持批量，最多 {a} 张）","Choose images (up to {a})","画像を選択（最大{a}枚）"],
    'oneImage': ["选择单张图片（最多 1 张）","Choose one image","画像を1枚選択"],
    'imageHint': ["首步输入：{a}；支持多选、拖拽及分次追加，最多 {b} 张图片，总计不超过 {c} MB。","Input: {a}. Select, drop or add up to {b} images, {c} MB total.","入力：{a}。複数選択、ドロップ、追加が可能です。最大{b}枚、合計{c} MBまでです。"],
    'singleHint': ["首步输入：{a}；当前工作流仅支持单张图片（1 张），不超过 {b} MB。","Input: {a}. Choose one image up to {b} MB.","入力：{a}。画像1枚、{b} MBまでです。"],
    'dropImages': ["或拖拽到此处（最多 {a} 张，支持多选与追加）","Or drop images here (add up to {a})","または画像をここにドロップ（追加可・最大{a}枚）"],
    'dropImage': ["或拖拽 1 张图片到此处","Or drop one image here","または画像を1枚ここにドロップ"],
    'textUnits': ["个文本文件","text files","テキストファイル"],
    'chooseText': ["选择 1 个文本或数据文件","Choose one text or data file","テキストまたはデータファイルを1件選択"],
    'textHint': ["首步输入：{a}；当前工作流仅支持 1 个文件（.txt/.csv/.json），不超过 {b} MB。","Input: {a}. Choose one .txt, .csv or .json file up to {b} MB.","入力：{a}。.txt、.csv、.jsonのいずれか1件、{b} MBまでです。"],
    'dropText': ["或拖拽 1 个文本/CSV/JSON 文件到此处","Or drop one text, CSV or JSON file here","またはテキスト・CSV・JSONを1件ここにドロップ"],
    'blocks': ["段文本","text blocks","テキスト"],
    'textInput': ["输入文本","Enter text","テキストを入力"],
    'paste': ["首步输入：{a}；请在下方文本框输入或粘贴内容。","Input: {a}. Type or paste in the box below.","入力：{a}。下の欄に入力または貼り付けてください。"],
    'convertFirst': ["首节点需要前置输入转换","Convert the input before the first node.","最初のノードの前に入力を変換してください"],
    'addInput': ["首个启用节点需要 {a}，请在其前方添加对应的输入步骤。","The first active node needs {a}. Add the appropriate input step before it.","最初の有効なノードには{a}が必要です。対応する入力ステップを前に追加してください。"],
    'invalidFile': ["文件无效","Invalid file","無効なファイル"],
    'notImage': ["格式不符（需 PNG/JPG/WebP 图片）","Expected PNG, JPG or WebP","PNG、JPG、WebPのいずれかが必要です"],
    'notText': ["格式不符（需文本/CSV/JSON 文件）","Expected text, CSV or JSON","テキスト、CSV、JSONのいずれかが必要です"],
    'noFile': ["当前工作流不需要文件输入","No file input needed","ファイルの入力は不要です"],
    'notReady': ["当前工作流尚未就绪","This workflow is not ready.","ワークフローの準備ができていません"],
    'pickImage': ["请选择输入图片","Choose an input image.","入力画像を選択してください"],
    'pickFile': ["请选择输入文件","Choose an input file.","入力ファイルを選択してください"],
    'unsupported': ["有 {a} 个文件格式与当前工作流不兼容：{b}{c}","Files with unsupported formats: {a}. {b}{c}","形式が未対応のファイルが{a}件あります：{b}{c}"],
    'etc': ["等"," and others","ほか"],
    'only': ["当前工作流仅支持 1 {a}，已多出 {b} 个；超限文件未加入待执行队列，请移除多余项。","Only one input is allowed ({a}). Remove the {b} extra items. They were not queued.","入力は1件のみです（{a}）。超過分{b}件はキューに追加されていません。削除してください。"],
    'tooMany': ["已选择 {a} {b}，超出上限 {c} {d}（多出 {e} 项）；超限文件未加入待执行队列，请移除多余项。","Selected: {a} {b}. Limit: {c} {d}. Remove the {e} extra items. They were not queued.","選択：{a} {b}、上限：{c} {d}。超過分{e}件はキューに追加されていません。削除してください。"],
    'tooBig': ["总大小 {a} 超出上限 {b}（超出 {c}）；超限文件未加入待执行队列，请移除部分文件。","Total {a} exceeds the {b} limit by {c}. Extra files were not queued. Remove some files.","合計{a}で上限{b}を{c}超えています。超過分はキューに追加されていません。一部を削除してください。"],
    'onlyImage': ["当前工作流仅支持单张图片","Only one image is supported.","画像は1枚のみ選択できます"],
    'incompatibleInput': ["所选文件类型与首个步骤不兼容","File type incompatible with the first step","ファイル形式が最初のステップに対応していません"],
    'textTools': ["文本处理","Text processing","テキスト処理"],
    'readText': ["按指定字符编码读取本地文本或表格文件，输出标准 UTF-8 文本。","Read a local text file or table in the selected encoding.","指定した文字コードで端末内のテキストや表を読み込みます。"],
    'blank': ["移除所有空白行，保留有效文本行顺序。","Remove blank lines and keep the original order.","空行を削除し、ほかの行の順序は維持します。"],
    'unique': ["按首次出现顺序去除完全重复的行。","Keep the first occurrence of each identical line.","重複した行は最初に出現した行のみ残します。"],
    'reorder': ["对全部文本行执行升序或降序排列。","Sort all lines in ascending or descending order.","すべての行を昇順または降順に並べ替えます。"],
    'data': ["数据转换","Data conversion","データ変換"],
    'csvRead': ["将带表头的 CSV 文本解析为结构化 JSON 对象数组。","Parse CSV with headers as structured JSON.","見出し付きのCSVを構造化されたJSONに変換します。"],
    'jsonRead': ["将 JSON 对象数组序列化为标准逗号分隔 CSV 文本。","Convert a JSON object array to comma-separated CSV.","JSONオブジェクトの配列をカンマ区切りのCSVに変換します。"],
    'archiveTools': ["文件打包","File packaging","ファイルの圧縮"],
    'splitLines': ["按指定行数切分长文本，并打包为多文件 ZIP 压缩包。","Split text by line count and package the files as a ZIP.","指定行数でテキストを分割し、複数ファイルをZIPにまとめます。"],
    'imageTools': ["图片处理","Image processing","画像処理"],
    'resizeHelp': ["按目标像素宽高重新调整单张或批量图片尺寸。","Resize single or multiple images to specified pixel dimensions.","1枚または複数の画像を指定したピクセル数に変更します。"],
    'convertHelp': ["将图片转换为 PNG、JPG 或 WebP，并可调节输出质量。","Convert images to PNG, JPG or WebP.","画像をPNG、JPG、WebPに変換します。"],
    'markHelp': ["在图片右下角叠加半透明文字水印与指定颜色。","Add a translucent text watermark in the lower right in your chosen color.","指定色の半透明の文字を画像の右下に重ねます。"],
    'stripHelp': ["清除图片中的 EXIF 元数据与拍摄隐私信息。","Remove EXIF metadata and location information.","画像のEXIF情報や位置情報を削除します。"],
    'zipHelp': ["将多文件或批量图片结果就地打包为单个 ZIP 文件。","Package files or processed images into one ZIP locally.","複数のファイルや処理済みの画像を端末内で1つのZIPにまとめます。"],
    'all': ["全部","All","すべて"],
    'now': ["刚刚","Just now","たった今"],
    'encoding': ["编码 {a}","Encoding: {a}","文字コード {a}"],
    'rowsEach': ["每份 {a} 行","Lines per file: {a}","1件あたり{a}行"],
    'qualityLabel': ["{a} · 质量 {b}%","{a} · Quality {b}%","{a}・品質{b}%"],
    'noMatch': ["没有匹配“{a}”的工作流。","No workflows match “{a}”.","「{a}」に一致するワークフローはありません。"],
    'stepCount': ["{a} 个步骤","Steps: {a}","{a}ステップ"],
    'start': ["运行","Run","実行"],
    'more': ["更多操作：{a}","More actions for {a}","{a}のその他の操作"],
    'copyFlow': ["复制流程","Duplicate workflow","ワークフローを複製"],
    'jsonFile': ["导出 JSON","Export JSON","JSONをエクスポート"],
    'manualDelete': ["删除","Delete","削除"],
    'synced': ["已同步","Synced","同期済み"],
    'limit': ["最多保存 {a} 个工作流","Save up to {a} workflows.","保存できるワークフローは{a}件までです"],
    'finalResult': ["最终结果","Final result","最終結果"],
    'copyResult': ["复制结果","Copy result","結果をコピー"],
    'downloadResult': ["下载结果","Download result","結果をダウンロード"],
    'unknownCapability': ["未注册的能力","Unknown operation","未登録の処理"],
    'mismatch': ["需要 {a}，但前序输出为 {b}","Requires {a}. Previous output: {b}.","{a}が必要です。直前の出力は{b}です"],
    'outputType': ["输出 {a}，无法衔接后续“{b}”({c})","Output {a} cannot connect to “{b}” ({c}).","出力{a}は後続の「{b}」（{c}）に接続できません"],
    'stepsMax': ["每个工作流最多包含 {a} 个步骤","Up to {a} steps per workflow.","ワークフローごとに最大{a}ステップです"],
    'maximum': ["最多 {a} 个步骤","Step limit: {a}","最大{a}ステップ"],
    'cannotAdd': ["无法添加“{a}”：{b}","Cannot add “{a}”: {b}","「{a}」を追加できません：{b}"],
    'manualInsert': ["在第 {a} 与 {b} 步之间插入节点","Insert a node between steps {a} and {b}","ステップ{a}と{b}の間にノードを挿入"],
    'step': ["第 {a} 步 · {b}","Step {a} · {b}","ステップ{a}・{b}"],
    'process': ["处理","Process","処理"],
    'color': ["选择颜色 {a}","Choose color {a}","色{a}を選択"],
    'inputLabel': ["输入：{a}","Input: {a}","入力：{a}"],
    'outputLabel': ["输出：{a}","Output: {a}","出力：{a}"],
    'cannotChange': ["无法{a}节点：{b}","Node action unavailable ({a}): {b}","ノードの操作「{a}」ができません：{b}"],
    'activate': ["启用","Enable","有効化"],
    'disable': ["停用","Disable","無効化"],
    'cannotCopy': ["无法复制该步骤：{a}","Cannot duplicate this step: {a}","このステップを複製できません：{a}"],
    'cannotRemove': ["删除后后续节点不兼容：{a}","Removing this node would break the next connection: {a}","削除すると後続ノードと接続できません：{a}"],
    'manualLocked': ["工作流正在执行，暂不调整节点顺序","The workflow is running. Reordering is temporarily disabled.","実行中はノードの順序を変更できません"],
    'lockMove': ["工作流正在运行，完成后再调整节点位置","Wait for the workflow to finish before reordering.","実行が完了してから順序を変更してください"],
    'over': ["超出上限 {a}","Over limit: {a}","上限超過 {a}"],
    'fileLimit': ["超出总大小上限","Total size limit exceeded","合計サイズの上限を超えています"],
    'queuedRest': ["其余 {a} 项已加入待执行队列；仍有 {b} 个文件格式不兼容。","Queued the remaining {a} items. Incompatible files: {b}.","残り{a}件をキューに追加しました。未対応のファイルが{b}件あります。"],
    'readyAll': ["已满足数量与大小要求，共 {a} {b}已加入待执行队列。","Count and size limits met. Queued: {a} {b}.","件数とサイズは上限内です。キューに追加：{a} {b}。"],
    'overSize': ["总大小超限","Total size exceeded","合計サイズ超過"],
    'overflow': ["超出上限（{a}/{b}）","Over limit ({a}/{b})","上限超過（{a}/{b}）"],
    'reduce': ["已选择文件超出当前工作流限制，请移除多余项。","Selected files exceed workflow limits. Remove extra files before running.","選択したファイルが上限を超えています。超過分を削除してから実行してください。"],
    'removeBad': ["有 {a} 个文件格式与当前工作流不兼容，已阻止进入待执行队列，请移除。","Incompatible files left out of the queue: {a}. Remove them to continue.","形式が未対応の{a}件はキューに追加されていません。削除してください。"],
    'unsupportedList': ["所选 {a} 个文件格式与当前工作流不兼容：{b}{c}","Selected files with incompatible formats: {a}. {b}{c}","未対応の形式が{a}件選択されています：{b}{c}"],
    'remainingFiles': ["{a} 个文件格式不符未加入队列，其余 {b} {c}已就绪。","Excluded {a} incompatible files. Ready: {b} {c}.","未対応の{a}件を除外しました。準備完了：{b} {c}。"],
    'sizeOver': ["总大小超限（{a}/{b}）","Size limit exceeded ({a}/{b})","合計サイズ超過（{a}/{b}）"],
    'notQueued': ["超限未入队（{a}/{b}）","Over limit, not queued ({a}/{b})","上限を超えたため未追加（{a}/{b}）"],
    'batchZip': ["批量运行并打包结果","Run in batches and package results","一括実行して結果を圧縮"],
    'batchQueue': ["按批量图片队列运行","Run the image queue","画像キューを一括処理"],
    'drop': ["或拖拽到此处","Or drop here","またはここにドロップ"],
    'queued': ["待执行队列 {a} / {b} {c}","Queue: {a} / {b} {c}","待機中 {a} / {b} {c}"],
    'total': ["总大小 {a} / {b}","Total size: {a} / {b}","合計サイズ {a} / {b}"],
    'clearAll': ["清空全部","Clear all","すべて消去"],
    'addMore': ["继续添加","Add more","さらに追加"],
    'fileQueue': ["待执行文件队列","File queue","処理待ちのファイル"],
    'ready': ["就绪","Ready","準備完了"],
    'removeFile': ["移除 {a}","Remove {a}","{a}を削除"],
    'removeThis': ["移除此文件","Remove this file","このファイルを削除"],
    'removeItem': ["移除","Remove","削除"],
    'rejected': ["未入队文件（{a} 项 · 含暂存合计 {b}/{c} · {d}）","Not queued: {a} (total including held files: {b}/{c} · {d})","キュー未追加 {a}件（一時保持分を含む合計 {b}/{c}・{d}）"],
    'clearRejected': ["清除未入队","Clear excluded files","未追加のファイルを消去"],
    'excluded': ["未入队或超限文件","Excluded or over-limit files","未追加・上限超過のファイル"],
    'removeRejected': ["移除未入队文件 {a}","Remove excluded file {a}","キュー外のファイル{a}を削除"],
    'removeEntry': ["移除此项","Remove this item","この項目を削除"],
    'nodeCount': ["{a} / {b} 节点","{a} / {b} nodes","{a} / {b}ノード"],
    'nodeStatus': ["第 {a} 步：{b}，状态：{c}","Step {a}: {b}, status: {c}","ステップ{a}：{b}、状態：{c}"],
    'moveStep': ["拖动调整第 {a} 步顺序","Drag to reorder step {a}","ステップ{a}をドラッグして並べ替え"],
    'move': ["拖动调整顺序","Drag to reorder","ドラッグして並べ替え"],
    'moveUp': ["上移第 {a} 步","Move step {a} up","ステップ{a}を上へ移動"],
    'manualEarlier': ["前移","Move up","前へ"],
    'moveDown': ["下移第 {a} 步","Move step {a} down","ステップ{a}を下へ移動"],
    'manualLater': ["后移","Move down","後ろへ"],
    'copy': ["复制","Copy","コピー"],
    'noNodes': ["没有找到匹配的节点能力，可以清空搜索词查看全部 12 项能力。","No matching operations. Clear your search or change categories.","一致する処理はありません。検索をクリアするかカテゴリを変更してください。"],
    'compatible': ["可衔接","Compatible","接続可能"],
    'between': ["在第 {a} 步与第 {b} 步之间插入兼容节点","Insert a compatible node between steps {a} and {b}","ステップ{a}と{b}の間に接続可能なノードを挿入"],
    'append': ["选择要追加到流程末尾的处理能力","Choose an operation to add at the end","末尾に追加する処理を選択"],
    'executing': ["正在执行：{a}（已完成 {b}/{c}）","Running {a} ({b}/{c} complete)","実行中：{a}（{b}/{c}完了）"],
    'processed': ["已完成 {a}/{b} 步","Completed {a}/{b} steps","{a}/{b}ステップ完了"],
    'failure': ["失败：{a}","Failed: {a}","失敗：{a}"],
    'error': ["未知错误","Unknown error","不明なエラー"],
    'previewImage': ["工作流图片结果预览","Workflow image preview","処理済み画像のプレビュー"],
    'resultName': ["处理结果：{a}","Result: {a}","処理結果：{a}"],
    'stepFailed': ["步骤“{a}”执行失败","Step “{a}” failed","ステップ「{a}」で失敗しました"],
    'notRun': ["工作流未能执行","Workflow failed","ワークフローを実行できませんでした"],
    'find': ["定位到失败节点","Go to failed node","失敗したノードを表示"],
    'detail': ["错误详情","Error details","エラーの詳細"],
    'textDone': ["文本处理完成","Text processed","テキスト処理が完了しました"],
    'metrics': ["{a} · {b} 字符 · {c} 行","{a} · Characters: {b} · Lines: {c}","{a}・{b}文字・{c}行"],
    'outputText': ["文本输出结果","Text output","テキスト出力"],
    'records': ["{a} 条记录","Records: {a}","{a}件の記録"],
    'jsonObject': ["JSON 对象","JSON object","JSONオブジェクト"],
    'jsonDone': ["JSON 转换完成","JSON converted","JSON変換が完了しました"],
    'outputJson': ["结构化 JSON 输出","Structured JSON output","構造化JSON出力"],
    'imageDone': ["图片处理完成","Image processed","画像処理が完了しました"],
    'bytes': ["{a} {b} {c} 字节","{a} {b} {c} bytes","{a} {b} {c}バイト"],
    'results': ["处理结果","Results","処理結果"],
    'download': ["下载 {a}","Download {a}","{a}をダウンロード"],
    'imagesDone': ["批量图片处理完成","Images processed","一括画像処理が完了しました"],
    'imageCount': ["共 {a} 张成功{b}；可直接点击下方按钮下载单张，或点击“下载结果”获取本地打包 ZIP。","Successful images: {a}{b}. Download individual images below or use Download result for a ZIP created locally.","成功 {a}枚{b}。下のボタンから個別にダウンロードするか、「結果をダウンロード」で端末内で作成したZIPを取得できます。"],
    'imageFailures': ["，{a} 张失败",", failed: {a}","、失敗 {a}枚"],
    'imageList': ["批量图片清单","Processed images","一括処理した画像"],
    'zipDone': ["ZIP 压缩包已生成","ZIP created","ZIPを作成しました"],
    'fileDone': ["文件产物已生成","File created","ファイルを作成しました"],
    'successCount': ["· 包含 {a} 项成功产物","· Successful results: {a}","・成功した出力 {a}件"],
    'finished': ["工作流已完成","Workflow complete","ワークフローが完了しました"],
    'blocked': ["存在未入队的超限或无效文件，请先移除多余文件","Remove invalid or over-limit files outside the queue before running.","キューに入っていない無効なファイルや上限超過分を削除してから実行してください。"],
    'completed': ["已完成","Completed","完了"],
    'cloudError': ["云端工作流暂时无法读取，本地草稿仍可使用：{a}","Cloud workflows unavailable. Local drafts remain available. {a}","クラウドのワークフローを読み込めません。端末の下書きは引き続き利用できます。{a}"],
    'localOnly': ["已保存到本机；当前会员不包含云端配置保存","Saved on this device. Your membership does not include cloud saving.","この端末に保存しました。現在のプランにはクラウド保存が含まれていません。"],
    'sync': ["同步工作流「{a}」","Sync workflow “{a}”","ワークフロー「{a}」を同期"],
    'pending': ["已保存到本机并加入待同步队列，联网后自动同步至云端","Saved locally and queued for cloud sync when you reconnect.","端末に保存して同期待ちに追加しました。接続後に自動同期します。"],
    'retrySave': ["已保存到本机；联网后可再次点击保存同步到云端","Saved on this device. Reconnect and select Save again to sync.","端末に保存しました。接続後に再度保存すると同期できます。"],
    'syncedCloud': ["已保存到本机并同步到云端","Saved on this device and synced to the cloud","端末に保存しクラウドと同期しました"],
    'network': ["网络暂不可达，已保存到本机并加入待同步队列，联网后自动同步","Network unavailable. Saved locally and queued for sync.","接続できないため端末に保存し、同期待ちに追加しました。"],
    'saveFailure': ["云端保存失败，本地草稿已保留：{a}","Could not save to the cloud. Your local draft was kept. {a}","クラウドに保存できませんでした。端末の下書きは保持されています。{a}"],
    'deleted': ["已删除工作流“{a}”","Deleted workflow “{a}”","ワークフロー「{a}」を削除しました"],
    'cloudDelete': ["删除云端工作流「{a}」","Delete cloud workflow “{a}”","クラウドのワークフロー「{a}」を削除"],
    'localDelete': ["本地已删除，云端删除已加入待同步队列","Deleted locally. Cloud deletion is queued.","端末から削除しました。クラウドでの削除は同期待ちです。"],
    'deleteError': ["本地已删除，但云端删除失败：{a}","Deleted locally. Could not delete from cloud: {a}","端末から削除しましたが、クラウドから削除できませんでした：{a}"],
    'copyName': ["{a} 副本","{a} copy","{a} のコピー"],
    'copiedFlow': ["已复制为新工作流","Duplicated as a new workflow","新しいワークフローとして複製しました"],
    'importName': ["{a} 导入副本","{a} (imported copy)","{a}（インポートしたコピー）"],
    'importOk': ["导入成功，权限将在运行和云端保存时重新验证","Imported. Permissions will be checked again when running or saving to the cloud.","インポートしました。実行時とクラウド保存時に権限を再確認します。"],
    'imported': ["已导入工作流“{a}”","Imported workflow “{a}”","ワークフロー「{a}」をインポートしました"],
    'sortError': ["无法调整节点顺序：{a}","Cannot reorder nodes: {a}","ノードの順序を変更できません：{a}"],
    'importError': ["导入失败：{a}","Import failed: {a}","インポートに失敗しました：{a}"],
    'copied': ["已复制","Copied","コピーしました"],
    'copyError': ["复制失败","Copy failed","コピーできませんでした"],
  };
  function wfText(id, params = {}) {
    if (host.bridge?.translate) return host.bridge.translate(workflowCopy, id, params);
    return workflowCopy[id][0].replace(/\{(\w+)\}/g, (_, key) => String(params[key]));
  }
  const STATUS_LABELS = {
    waiting: "waiting",
    running: "running",
    success: "success",
    skipped: "skipped",
    failed: "failed",
    cancelled: "cancelled",
  };
  function statusText(status) {
    return Object.hasOwn(STATUS_LABELS, status) ? wfText(STATUS_LABELS[status]) : status;
  }

  const CONFIG_SCHEMAS = Object.freeze({
    "text-encoding": {
      encoding: { type: "enum", values: ["utf-8", "gbk", "big5", "shift_jis"], default: "utf-8", get label(){ return wfText('sourceEncoding'); } },
    },
    "remove-empty-lines": {},
    "dedupe-lines": {},
    "sort-lines": {
      order: { type: "enum", values: ["asc", "desc"], default: "asc", get label(){ return wfText('sortMode'); }, labels: { get asc(){ return wfText('ascending'); }, get desc(){ return wfText('descending'); } } },
    },
    "csv-json": {},
    "json-csv": {},
    "text-split": {
      lines: { type: "integer", min: 1, max: 100000, default: 1000, get label(){ return wfText('rows'); } },
    },
    "image-resize": {
      width: { type: "integer", min: 1, max: 4096, default: 1200, get label(){ return wfText('width'); } },
      height: { type: "integer", min: 1, max: 4096, default: 1200, get label(){ return wfText('height'); } },
    },
    "image-format": {
      format: { type: "enum", values: ["image/png", "image/jpeg", "image/webp"], default: "image/webp", get label(){ return wfText('format'); }, labels: { "image/png": "PNG", "image/jpeg": "JPG", "image/webp": "WebP" } },
      quality: { type: "number", min: 0.1, max: 1, default: 0.85, get label(){ return wfText('quality'); } },
    },
    "text-watermark": {
      text: { type: "string", minLength: 1, maxLength: 100, default: "WYJ", get label(){ return wfText('markText'); } },
      color: { type: "color", default: "#ffffff", get label(){ return wfText('markColor'); } },
    },
    "exif-remove": {},
    "files-zip": {},
  });

  const CAPABILITY_REGISTRY = Object.freeze({
    "text-encoding": capability("decode", ["text-file"], ["text"], false),
    "remove-empty-lines": capability("remove", ["text"], ["text"], false),
    "dedupe-lines": capability("duplicate", ["text"], ["text"], false),
    "sort-lines": capability("sort", ["text"], ["text"], false),
    "csv-json": capability("csv", ["text"], ["json"], false),
    "json-csv": capability("json", ["json"], ["text"], false),
    "text-split": capability("split", ["text"], ["archive"], false),
    "image-resize": capability("resize", ["image", "image-list"], ["image", "image-list"], true, preserveCollectionType),
    "image-format": capability("convert", ["image", "image-list"], ["image", "image-list"], true, preserveCollectionType),
    "text-watermark": capability("watermark", ["image", "image-list"], ["image", "image-list"], true, preserveCollectionType),
    "exif-remove": capability("exif", ["image", "image-list"], ["image", "image-list"], true, preserveCollectionType),
    "files-zip": capability("zip", ["file-list", "image-list"], ["archive"], true),
  });

  const TEMPLATE_DEFINITIONS = Object.freeze([
    {
      id: "image-publish",
      get name() { return wfText('publish'); },
      get description() { return wfText('publishSteps'); },
      steps: [
        ["image-resize", { width: 1200, height: 1200 }],
        ["image-format", { format: "image/webp", quality: 0.85 }],
        ["text-watermark", { text: "WYJ", color: "#ffffff" }],
        ["exif-remove", {}],
      ],
    },
    {
      id: "image-batch",
      get name() { return wfText('batch'); },
      get description() { return wfText('batchSteps'); },
      steps: [
        ["image-resize", { width: 1200, height: 1200 }],
        ["image-format", { format: "image/webp", quality: 0.85 }],
        ["exif-remove", {}],
        ["files-zip", {}],
      ],
    },
    {
      id: "text-clean",
      get name() { return wfText('clean'); },
      get description() { return wfText('cleanSteps'); },
      steps: [
        ["text-encoding", { encoding: "utf-8" }],
        ["remove-empty-lines", {}],
        ["dedupe-lines", {}],
        ["sort-lines", { order: "asc" }],
      ],
    },
    {
      id: "csv-roundtrip",
      get name() { return wfText('normalize'); },
      get description() { return wfText('normalizeSteps'); },
      steps: [
        ["text-encoding", { encoding: "utf-8" }],
        ["csv-json", {}],
        ["json-csv", {}],
      ],
    },
  ]);

  function capability(nameId, inputTypes, outputTypes, batch, outputResolver = null) {
    return Object.freeze({
      get name() { return wfText(nameId); },
      input_types: Object.freeze([...inputTypes]),
      output_types: Object.freeze([...outputTypes]),
      batch: Boolean(batch),
      config_schema: null,
      resolve_output_type: outputResolver,
    });
  }

  function preserveCollectionType(inputType) {
    return inputType === "image-list" ? "image-list" : "image";
  }

  function isPlainObject(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return false;
    const prototype = Object.getPrototypeOf(value);
    return prototype === null || Object.getPrototypeOf(prototype) === null;
  }

  function cloneJson(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function nowIso() {
    return new Date().toISOString();
  }

  function randomId(prefix) {
    const value = root.crypto?.randomUUID?.().replace(/-/g, "") || `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
    return `${prefix}_${value.slice(0, 24).toLowerCase()}`;
  }

  function assertExactKeys(value, allowed, label) {
    if (!isPlainObject(value)) throw new Error(wfText('object', {a:label}));
    const unknown = Object.keys(value).filter((key) => !allowed.includes(key));
    if (unknown.length) throw new Error(wfText('unknownField', {a:label,b:unknown.join("、")}));
  }

  function normalizeConfig(toolId, input) {
    const schema = CONFIG_SCHEMAS[toolId];
    if (!schema) throw new Error(wfText('unknownTool', {a:toolId}));
    const source = input === undefined ? {} : input;
    assertExactKeys(source, Object.keys(schema), wfText('configuration', {a:toolId}));
    const output = {};
    for (const [key, rule] of Object.entries(schema)) {
      const raw = Object.hasOwn(source, key) ? source[key] : rule.default;
      if (rule.type === "enum") {
        if (!rule.values.includes(raw)) throw new Error(wfText('invalidValue', {a:toolId,b:key}));
        output[key] = raw;
      } else if (rule.type === "integer") {
        const value = Number(raw);
        if (!Number.isInteger(value) || value < rule.min || value > rule.max) throw new Error(wfText('outOfRange', {a:toolId,b:key}));
        output[key] = value;
      } else if (rule.type === "number") {
        const value = Number(raw);
        if (!Number.isFinite(value) || value < rule.min || value > rule.max) throw new Error(wfText('outOfRange', {a:toolId,b:key}));
        output[key] = value;
      } else if (rule.type === "string") {
        const value = String(raw ?? "");
        if (value.length < rule.minLength || value.length > rule.maxLength) throw new Error(wfText('badLength', {a:toolId,b:key}));
        output[key] = value;
      } else if (rule.type === "color") {
        const value = String(raw || "");
        if (!/^#[0-9a-f]{6}$/i.test(value)) throw new Error(wfText('badColor', {a:toolId,b:key}));
        output[key] = value.toLowerCase();
      }
    }
    return output;
  }

  function outputTypesFor(capabilityItem, inputTypes) {
    const output = new Set();
    for (const inputType of inputTypes) {
      if (!capabilityItem.input_types.includes(inputType)) continue;
      if (capabilityItem.resolve_output_type) output.add(capabilityItem.resolve_output_type(inputType));
      else capabilityItem.output_types.forEach((type) => output.add(type));
    }
    return output;
  }

  function validateStepSequence(steps) {
    let possible = null;
    for (const step of steps.filter((item) => item.enabled)) {
      const capabilityItem = CAPABILITY_REGISTRY[step.tool_id];
      const accepted = new Set(capabilityItem.input_types);
      if (possible !== null) {
        const compatibleInputs = new Set([...possible].filter((type) => accepted.has(type)));
        if (!compatibleInputs.size) throw new Error(wfText('badStep', {a:capabilityItem.name}));
        possible = outputTypesFor(capabilityItem, compatibleInputs);
      } else {
        possible = outputTypesFor(capabilityItem, accepted);
      }
    }
    return possible || new Set();
  }

  function validateWorkflow(input, options = {}) {
    if (!options.skipSize && new TextEncoder().encode(JSON.stringify(input)).length > MAX_WORKFLOW_BYTES) {
      throw new Error(wfText('tooLarge', {a:Math.round(MAX_WORKFLOW_BYTES / 1024)}));
    }
    assertExactKeys(input, ["schema_version", "id", "name", "created_at", "updated_at", "steps"], wfText('workflow'));
    if (input.schema_version !== SCHEMA_VERSION) throw new Error(wfText('version', {a:input.schema_version}));
    const id = String(input.id || "");
    if (!ID_PATTERN.test(id) || !id.startsWith("wf_")) throw new Error(wfText('id'));
    const name = String(input.name || "").trim();
    if (!name || name.length > 80) throw new Error(wfText('nameLength'));
    const createdAt = String(input.created_at || "");
    const updatedAt = String(input.updated_at || "");
    if (!Number.isFinite(Date.parse(createdAt)) || !Number.isFinite(Date.parse(updatedAt))) throw new Error(wfText('date'));
    if (!Array.isArray(input.steps) || input.steps.length > MAX_STEPS) throw new Error(wfText('stepLimit', {a:MAX_STEPS}));
    const seen = new Set();
    const steps = input.steps.map((rawStep, index) => {
      assertExactKeys(rawStep, ["id", "tool_id", "enabled", "config"], wfText('nth', {a:index + 1}));
      const stepId = String(rawStep.id || "");
      if (!ID_PATTERN.test(stepId) || !stepId.startsWith("step_")) throw new Error(wfText('stepId', {a:index + 1}));
      if (seen.has(stepId)) throw new Error(wfText('duplicateId', {a:stepId}));
      seen.add(stepId);
      const toolId = String(rawStep.tool_id || "");
      if (!CAPABILITY_REGISTRY[toolId]) throw new Error(wfText('unknownTool', {a:toolId}));
      if (typeof rawStep.enabled !== "boolean") throw new Error(wfText('enabledState', {a:index + 1}));
      return { id: stepId, tool_id: toolId, enabled: rawStep.enabled, config: normalizeConfig(toolId, rawStep.config) };
    });
    validateStepSequence(steps);
    const result = { schema_version: SCHEMA_VERSION, id, name, created_at: createdAt, updated_at: updatedAt, steps };
    if (!options.skipSize && new TextEncoder().encode(JSON.stringify(result)).length > MAX_WORKFLOW_BYTES) {
      throw new Error(wfText('tooLarge', {a:Math.round(MAX_WORKFLOW_BYTES / 1024)}));
    }
    return result;
  }

  function blankWorkflow(name = wfText('untitled')) {
    const timestamp = nowIso();
    return { schema_version: SCHEMA_VERSION, id: randomId("wf"), name, created_at: timestamp, updated_at: timestamp, steps: [] };
  }

  function workflowFromTemplate(templateId) {
    const template = TEMPLATE_DEFINITIONS.find((item) => item.id === templateId);
    if (!template) throw new Error(wfText('missingTemplate'));
    const workflow = blankWorkflow(template.name);
    workflow.steps = template.steps.map(([toolId, config]) => ({ id: randomId("step"), tool_id: toolId, enabled: true, config: normalizeConfig(toolId, config) }));
    return validateWorkflow(workflow);
  }

  return {
    SCHEMA_VERSION, MAX_WORKFLOW_BYTES, MAX_WORKFLOWS, MAX_STEPS, WORKFLOW_TOOL_ID, wfText,
    statusText, CONFIG_SCHEMAS, CAPABILITY_REGISTRY, TEMPLATE_DEFINITIONS, isPlainObject, cloneJson,
    nowIso, randomId, normalizeConfig, outputTypesFor, validateStepSequence, validateWorkflow,
    blankWorkflow, workflowFromTemplate,
  };
}
