import { displayLanguage } from '../core/locale.js?release=20261219-aeris-task62-fluid-navigation';
import { categoryCopy, toolCopy } from './catalog-locales.js?release=20261219-aeris-task62-fluid-navigation';

function localized(row, index, original) {
  const locale = displayLanguage();
  if (locale === 'zh-CN') return original;
  return row?.[index + (locale === 'ja' ? 1 : 0)] || original;
}
export const CATEGORY_DEFINITIONS = [
  { id: "text", name: "文本处理工具箱", shortName: "文本处理", description: "清理、转换、提取、编码与 JSON 处理" },
  { id: "file", name: "文件处理中心", shortName: "文件处理", description: "哈希、转换、拆分、合并、PDF 与 ZIP" },
  { id: "image", name: "图片与设计工具", shortName: "图片设计", description: "压缩、格式、尺寸、裁剪、水印与配色" },
  { id: "random", name: "随机生成器中心", shortName: "随机生成", description: "安全密码、抽签、分组、颜色、日期与骰子" },
  { id: "temporary", name: "临时工具", shortName: "临时工具", description: "临时文本、文件、剪贴板、二维码与留言房间" },
].map(({id, name, shortName, description}) => ({
  id,
  get name() { return localized(categoryCopy[id], 0, name); },
  get shortName() { return localized(categoryCopy[id], 2, shortName); },
  get description() { return localized(categoryCopy[id], 4, description); },
}));

export const ICON_PATHS = {
  text: '<path d="M4 6h16M4 12h11M4 18h14"/>',
  stats: '<path d="M5 19V11M10 19V6M15 19v-8M20 19V9M3 19h18"/>',
  dedupe: '<path d="M4 7h11M4 12h8M4 17h11"/><path d="m16 10 2 2 3-3"/>',
  trimLines: '<path d="M4 6h16M4 18h16M8 12h8"/><path d="m12 8-2 2h4l-2-2zm0 8-2-2h4l-2 2z"/>',
  space: '<path d="M4 9v6h16V9"/><path d="M9 12h6"/>',
  prefix: '<path d="M4 12h6M7 9l3 3-3 3M14 7h6M14 12h6M14 17h6"/>',
  suffix: '<path d="M4 7h6M4 12h6M4 17h6M20 12h-6m3-3-3 3 3 3"/>',
  numbered: '<path d="M10 7h10M10 12h10M10 17h10M4 7h2v3M4 16h2.5"/>',
  shuffle: '<path d="M4 7h3.5l9 10H20"/><path d="m17 14 3 3-3 3M4 17h3.5l2.5-3M14 10l2.5-3H20M17 4l3 3-3 3"/>',
  regex: '<circle cx="6.5" cy="16.5" r="1.5"/><path d="M14 5v8M10.5 7l7 4M17.5 7l-7 4M11 17h8"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5a12 12 0 0 1 0 17M12 3.5a12 12 0 0 0 0 17"/>',
  network: '<rect x="9" y="3.5" width="6" height="4.5" rx="1"/><rect x="3.5" y="16" width="6" height="4.5" rx="1"/><rect x="14.5" y="16" width="6" height="4.5" rx="1"/><path d="M12 8v4M6.5 16v-4h11v4"/>',
  jsonCheck: '<path d="M7 5c-1.3 0-2 .8-2 2v3c0 1-.6 2-1.5 2 .9 0 1.5 1 1.5 2v3c0 1.2.7 2 2 2"/><path d="M17 5c1.3 0 2 .8 2 2v3c0 1 .6 2 1.5 2-.9 0-1.5 1-1.5 2v3c0 1.2-.7 2-2 2"/><path d="m9.5 12 1.8 1.8L15 10"/>',
  jsonMin: '<path d="M9 5c-1.2 0-1.8.8-1.8 2v3c0 1-.5 2-1.4 2 .9 0 1.4 1 1.4 2v3c0 1.2.6 2 1.8 2"/><path d="M15 5c1.2 0 1.8.8 1.8 2v3c0 1 .5 2 1.4 2-.9 0-1.4 1-1.4 2v3c0 1.2-.6 2-1.8 2"/>',
  file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  fileInfo: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h5M12 11.5v5M12 9h.01"/>',
  rename: '<path d="M4 17h16M7 14l7.5-7.5 2.5 2.5L9.5 16.5H7z"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="9" r="1.8"/><path d="m4 17 5-5 4 4 2-2 5 5"/>',
  compress: '<path d="M4 10h6V4M4 4l6 6M20 14h-6v6M20 20l-6-6"/>',
  format: '<path d="M7 7h10l-2.5-2.5M17 17H7l2.5 2.5M17 7v4M7 17v-4"/>',
  rounded: '<rect x="4" y="4" width="16" height="16" rx="5.5"/>',
  avatar: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="9.5" r="2.7"/><path d="M7 18a5.5 5.5 0 0 1 10 0"/>',
  mosaic: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M10 4v16M14 4v16M4 10h16M4 14h16"/>',
  blur: '<circle cx="12" cy="12" r="8.5" stroke-dasharray="2 2.5"/><circle cx="12" cy="12" r="5" stroke-dasharray="2 2"/><circle cx="12" cy="12" r="1.8"/>',
  redact: '<rect x="3.5" y="6" width="17" height="12" rx="2"/><path d="M7 12h10M7 9h6M7 15h8"/>',
  exif: '<rect x="3.5" y="6" width="17" height="13" rx="2"/><path d="M8 6l1.5-2h5L16 6"/><circle cx="12" cy="12.5" r="3"/>',
  gps: '<path d="M12 20.5s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10z"/><circle cx="12" cy="10.5" r="2"/>',
  gradient: '<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M4 15 15 4M9 20 20 9"/>',
  swatch: '<rect x="4.5" y="4.5" width="15" height="15" rx="3"/><path d="M9 15 15 9"/>',
  random: '<path d="M4 7h3l10 10h3"/><path d="m17 14 3 3-3 3M4 17h3l3-3M14 10l3-3h3M17 4l3 3-3 3"/>',
  number: '<path d="M5 9h14M5 15h14M9 5l-1.5 14M16.5 5 15 19"/>',
  string: '<rect x="3.5" y="6" width="17" height="12" rx="2"/><path d="M7 10.5h3M7 13.5h5M14 10.5l2 1.5-2 1.5"/>',
  password: '<rect x="4.5" y="10.5" width="15" height="9.5" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><circle cx="9.5" cy="15.2" r=".8"/><circle cx="12" cy="15.2" r=".8"/><circle cx="14.5" cy="15.2" r=".8"/>',
  uuid: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M7 10h3M12 10h5M7 14h5M14 14h3"/>',
  wheel: '<circle cx="12" cy="12.5" r="8"/><path d="M12 4.5v16M4 12.5h16M6.3 6.8l11.4 11.4M17.7 6.8 6.3 18.2"/><path d="M12 2.2 10.5 4.5h3z"/>',
  weightedWheel: '<circle cx="12" cy="12.5" r="8"/><path d="M12 12.5V4.5M12 12.5l6.8 4.2M12 12.5 5 16"/><circle cx="12" cy="12.5" r="1.8"/><path d="M12 2.2 10.5 4.5h3z"/>',
  coin: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="6"/><path d="M12 8v8M10 10.2h4M10 13.2h4"/>',
  d4: '<path d="M12 3.5 3.8 18.5h16.4z"/><path d="M12 3.5v15"/>',
  d6: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1"/><circle cx="15" cy="9" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="9" cy="15" r="1"/><circle cx="15" cy="15" r="1"/>',
  d8: '<path d="M12 3 4 12l8 9 8-9z"/><path d="M4 12h16M12 3v18"/>',
  d10: '<path d="M12 3 4.5 11.5 12 21l7.5-9.5z"/><path d="M12 3 8.5 12.5 12 21M12 3l3.5 9.5L12 21M4.5 11.5l4 1h7l4-1"/>',
  d12: '<path d="M12 3.2 4.2 9l3 10.8h9.6l3-10.8z"/><path d="M12 7.2 7.8 10.4l1.6 5.2h5.2l1.6-5.2z"/>',
  d20: '<path d="M12 3 4.5 7.5v9L12 21l7.5-4.5v-9z"/><path d="M12 3 7.5 15h9L12 3zM4.5 7.5 7.5 15M19.5 7.5 16.5 15"/>',
  customDice: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8.5v7M8.5 12h7"/>',
  draw: '<rect x="4" y="8" width="16" height="12" rx="2"/><path d="M8 8V5h8v3M9 14h6"/>',
  decision: '<path d="M12 4v16M5 7h11l2.5 2.5L16 12H5zM19 13H9l-2 2 2 2h10z"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3.2 2.2"/>',
  temporary: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  bookmark: '<path d="M7 4h10v16l-5-3-5 3z"/>',
  delete: '<path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6M10 11v5m4-5v5"/>',
  json: '<path d="M8 4c-1.5 0-2 1-2 2.5v3c0 1.2-.8 2.5-2 2.5 1.2 0 2 1.3 2 2.5v3C6 19 6.5 20 8 20"/><path d="M16 4c1.5 0 2 1 2 2.5v3c0 1.2.8 2.5 2 2.5-1.2 0-2 1.3-2 2.5v3c0 1.5-.5 2.5-2 2.5"/>',
  code: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>',
  diff: '<rect x="3" y="4" width="8" height="16" rx="1.5"/><rect x="13" y="4" width="8" height="16" rx="1.5"/><path d="M6 9h2M16 9h2M17 8v2M6 14h2"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  sort: '<path d="M7 5v14M4 16l3 3 3-3M14 7h6M14 12h4M14 17h2"/>',
  extract: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  case: '<path d="M4 17 8.5 6 13 17M5.5 14h6M16 11c1.8 0 3 1 3 3v3M19 14.5h-2.2c-1 0-1.8.6-1.8 1.5s.8 1.5 1.8 1.5H19"/>',
  lang: '<path d="M4 6h10M9 4v2m3 0c-.8 4.2-3.4 7.6-7 9.5M6.5 9.5c1.5 2.4 3.8 4.5 6.5 5.8M14 19l3-8 3 8M15 16.5h4"/>',
  hash: '<path d="M5 9h14M5 15h14M10 4 8 20M16 4l-2 16"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16M15 10v10"/>',
  split: '<path d="M4 6h6v12H4zM14 6h6v12h-6zM12 4v16"/>',
  merge: '<path d="M6 4v5a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3V4M12 12v8m-3-3 3 3 3-3"/>',
  zip: '<path d="M6 3h8l4 4v14H6z"/><path d="M12 6v2M12 10v2M12 14v2M10 17h4"/>',
  pdf: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h5M8.5 15.5h7M8.5 12.5h4.5"/>',
  crop: '<path d="M6 3v13a2 2 0 0 0 2 2h13"/><path d="M3 6h13a2 2 0 0 1 2 2v13"/>',
  resize: '<path d="M15 4h5v5M20 4l-6 6M9 20H4v-5M4 20l6-6"/>',
  rotate: '<path d="M20 12a8 8 0 1 1-2.3-5.6L20 9"/><path d="M20 4v5h-5"/>',
  flip: '<path d="M12 4v16M8 8l-4 4 4 4V8zM16 8l4 4-4 4V8z"/>',
  watermark: '<path d="M4 7h16M8 7v10M16 7v10M6 17h12"/>',
  shield: '<path d="M12 3 5 6v6c0 4.5 3 7.8 7 9 4-1.2 7-4.5 7-9V6z"/><path d="m9.5 12 2 2 3.5-4"/>',
  palette: '<circle cx="12" cy="12" r="8.5"/><circle cx="9" cy="10" r="1"/><circle cx="13" cy="8.5" r="1"/><circle cx="15.5" cy="11.5" r="1"/><path d="M14 15.5a2 2 0 0 0 2 2h1.5"/>',
  key: '<circle cx="8" cy="12" r="3.5"/><path d="M11.5 12H20M17 12v3M20 12v2.5"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1"/><circle cx="15" cy="9" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="9" cy="15" r="1"/><circle cx="15" cy="15" r="1"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/>',
  users: '<circle cx="9" cy="9" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="16.5" cy="9.5" r="2.2"/><path d="M16.5 14a4 4 0 0 1 4 4"/>',
  qr: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2h-2zM18 14h2v2h-2zM16 16h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2z"/>',
  clipboard: '<rect x="6" y="4" width="12" height="16" rx="2"/><path d="M9 4h6v2.5H9zM9 11h6M9 15h4"/>',
  chat: '<path d="M4 5h16v11H8l-4 4z"/><path d="M8 10h8M8 13h5"/>',
  transfer: '<path d="M12 16V4m-4 4 4-4 4 4"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
  link: '<path d="M10 14a4 4 0 0 1 0-5.6l2.5-2.5a4 4 0 0 1 5.6 5.6L16.5 13"/><path d="M14 10a4 4 0 0 1 0 5.6L11.5 18a4 4 0 0 1-5.6-5.6L7.5 11"/>',
};

export const iconSvg = (name, className = "ui-icon") => `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICON_PATHS[name] || ICON_PATHS.text}</svg>`;

export function toolIconName(tool) {
  const id = String(tool?.id || "");
  if (id === "text-stats") return "stats";
  if (id === "dedupe-lines") return "dedupe";
  if (id === "remove-empty-lines") return "trimLines";
  if (id === "collapse-spaces") return "space";
  if (id === "line-prefix") return "prefix";
  if (id === "line-suffix") return "suffix";
  if (id === "line-numbers") return "numbered";
  if (id === "sort-lines") return "sort";
  if (id === "shuffle-lines") return "shuffle";
  if (id === "find-replace") return "search";
  if (id === "regex-replace") return "regex";
  if (id === "text-diff") return "diff";
  if (id === "extract-email") return "mail";
  if (id === "extract-url") return "globe";
  if (id === "extract-ip") return "network";
  if (id === "extract-number-date") return "extract";
  if (id === "json-validate") return "jsonCheck";
  if (id === "json-minify") return "jsonMin";
  if (id.startsWith("json-")) return "json";
  if (["base64", "url-code", "html-entities", "unicode-code"].includes(id)) return "code";
  if (["letter-case", "camel-case", "pascal-case", "snake-case", "kebab-case"].includes(id)) return "case";
  if (id === "chinese-convert") return "lang";
  if (id.startsWith("file-md5") || id.startsWith("file-sha")) return "hash";
  if (id === "file-info") return "fileInfo";
  if (id === "rename-preview") return "rename";
  if (["csv-json", "json-csv", "csv-merge"].includes(id)) return "table";
  if (id.endsWith("-split")) return "split";
  if (id.endsWith("-merge")) return "merge";
  if (id.includes("zip")) return "zip";
  if (id.includes("pdf")) return "pdf";
  if (["image-compress", "image-batch-compress"].includes(id)) return "compress";
  if (id === "image-format") return "format";
  if (id.includes("crop")) return "crop";
  if (["image-resize", "image-scale", "favicon-generator"].includes(id)) return "resize";
  if (id === "image-rotate") return "rotate";
  if (id === "image-flip") return "flip";
  if (id === "image-rounded") return "rounded";
  if (id === "image-avatar") return "avatar";
  if (id.includes("watermark")) return "watermark";
  if (id === "image-mosaic") return "mosaic";
  if (id === "image-blur") return "blur";
  if (id === "image-redact") return "redact";
  if (id === "exif-view") return "exif";
  if (id === "gps-warning") return "gps";
  if (id === "exif-remove") return "shield";
  if (["gradient-generator", "gradient-css"].includes(id)) return "gradient";
  if (["solid-image", "color-convert"].includes(id)) return "swatch";
  if (["color-extract", "random-color", "random-palette"].includes(id)) return "palette";
  if (["random-integer", "random-decimal"].includes(id)) return "number";
  if (id === "random-string") return "string";
  if (id === "random-password") return "password";
  if (id === "random-uuid") return "uuid";
  if (id === "random-wheel") return "wheel";
  if (id === "weighted-wheel") return "weightedWheel";
  if (id === "coin-flip") return "coin";
  if (id === "dice-d4") return "d4";
  if (id === "dice-d6") return "d6";
  if (id === "dice-d8") return "d8";
  if (id === "dice-d10") return "d10";
  if (id === "dice-d12") return "d12";
  if (id === "dice-d20") return "d20";
  if (id === "custom-dice") return "customDice";
  if (id === "random-draw") return "draw";
  if (id === "random-decision") return "decision";
  if (id === "random-groups") return "users";
  if (id === "random-date") return "calendar";
  if (id === "random-time") return "clock";
  if (id === "temporary-qr") return "qr";
  if (id === "temporary-clipboard") return "clipboard";
  if (id === "temporary-room") return "chat";
  if (id === "file-transfer" || id === "temporary-file") return "transfer";
  if (id === "temporary-text") return "link";
  return tool?.category || "text";
}

export const toolIconSvg = (tool, className = "ui-icon tool-tile-icon") => iconSvg(toolIconName(tool), className);

export function toolLayoutType(tool) {
  const id = String(tool?.id || "");
  if (tool?.category === "text") return "split-editor";
  if (tool?.category === "image") return "studio-preview";
  if (tool?.category === "file") return "file-pipeline";
  if (tool?.category === "random") return "compact-generator";
  if (id === "temporary-qr") return "temporary-qr";
  return "temporary-utility";
}

export const toolRows = {
  text: [
    ["text-stats", "文本统计", "统计字符、单词、行数、段落和预计阅读时间。", "字数 计数 阅读时长"],
    ["dedupe-lines", "删除重复行", "按首次出现顺序移除完全相同的行。", "去重 唯一行"],
    ["remove-empty-lines", "删除空行", "清除空白行并保留有内容的行。", "空白行 清理"],
    ["collapse-spaces", "合并多余空格", "把连续空格和制表符整理为单个空格。", "空白 压缩"],
    ["letter-case", "大小写转换", "在全大写、全小写和标题格式之间切换。", "英文 字母"],
    ["camel-case", "camelCase 转换", "把词组转换为首词小写的驼峰命名。", "驼峰 变量名"],
    ["pascal-case", "PascalCase 转换", "把词组转换为每个单词首字母大写的命名。", "大驼峰 类名"],
    ["snake-case", "snake_case 转换", "把词组转换为下划线连接的命名。", "下划线 变量名"],
    ["kebab-case", "kebab-case 转换", "把词组转换为短横线连接的命名。", "短横线 css"],
    ["line-prefix", "批量添加前缀", "在每一行开头批量加入指定内容。", "行首"],
    ["line-suffix", "批量添加后缀", "在每一行末尾批量加入指定内容。", "行尾"],
    ["line-numbers", "批量添加行号", "为每一行自动添加连续编号。", "编号 序号"],
    ["find-replace", "查找和替换", "查找普通文本并批量替换为新内容。", "替换文字"],
    ["regex-replace", "正则表达式替换", "使用正则表达式完成高级批量替换。", "regexp pattern"],
    ["sort-lines", "文本排序", "按字母、数字或倒序重新排列文本行。", "排序 行"],
    ["shuffle-lines", "文本随机排序", "随机打乱所有文本行的顺序。", "洗牌 打乱"],
    ["text-diff", "文本差异对比", "逐行标出两段文本新增、删除和相同内容。", "比较 diff"],
    ["extract-email", "提取邮箱", "从混合文本中识别并列出电子邮箱地址。", "邮件 email"],
    ["extract-url", "提取 URL", "从文本中识别并列出 HTTP 或 HTTPS 链接。", "网址 链接"],
    ["extract-ip", "提取 IP 地址", "从文本中提取格式有效的 IPv4 地址。", "ipv4 网络地址"],
    ["extract-number-date", "提取数字和日期", "提取文本中的数字及常见日期格式。", "数值 时间"],
    ["base64", "Base64 编码与解码", "在普通文本与 Base64 内容之间双向转换。", "编码 解码"],
    ["url-code", "URL 编码与解码", "编码或还原网址参数中的特殊字符。", "uri 百分号"],
    ["html-entities", "HTML 实体编码与解码", "转义或还原 HTML 中的特殊字符实体。", "网页 转义"],
    ["unicode-code", "Unicode 转换", "在可读文字与 Unicode 转义序列之间转换。", "字符 转义"],
    ["json-format", "JSON 格式化", "校验并缩进 JSON，便于阅读和排查。", "美化 pretty"],
    ["json-minify", "JSON 压缩", "移除 JSON 中不必要的空白和换行。", "紧凑 minify"],
    ["json-validate", "JSON 合法性检查", "检查 JSON 语法并定位无法解析的内容。", "校验 validate"],
    ["chinese-convert", "简繁体转换", "使用本地 OpenCC 字符词典双向转换简体与繁体。", "简体 繁体 中文"],
  ],
  file: [
    ["file-md5", "MD5 计算", "在本地计算文件的 MD5 校验值。", "哈希 hash 校验"],
    ["file-sha1", "SHA-1 计算", "在本地计算文件的 SHA-1 校验值。", "哈希 hash 校验"],
    ["file-sha256", "SHA-256 计算", "在本地计算文件的 SHA-256 校验值。", "哈希 hash 校验"],
    ["file-sha512", "SHA-512 计算", "在本地计算文件的 SHA-512 校验值。", "哈希 hash 校验"],
    ["file-info", "文件基本信息", "查看文件名、类型、大小和最后修改时间。", "属性 元数据"],
    ["csv-json", "CSV 转 JSON", "把 CSV 表格解析为结构化 JSON 数组。", "表格 数据转换"],
    ["json-csv", "JSON 转 CSV", "把对象数组转换为可下载的 CSV 表格。", "表格 数据转换"],
    ["text-encoding", "文本编码转换", "读取常见文本编码并输出 UTF-8 文件。", "utf8 字符集"],
    ["text-split", "文本文件分割", "按指定行数拆分大型文本文件。", "切分 txt"],
    ["csv-split", "CSV 文件分割", "保留表头并按数据行数拆分 CSV。", "切分 表格"],
    ["txt-merge", "TXT 文件合并", "按选择顺序合并多个 TXT 文件。", "拼接 文本"],
    ["csv-merge", "CSV 文件合并", "合并表头一致的多个 CSV 文件。", "拼接 表格"],
    ["json-array-merge", "JSON 数组合并", "把多个 JSON 数组合并为一个数组文件。", "拼接 数据"],
    ["images-pdf", "多张图片转 PDF", "按选择顺序把多张图片生成多页 PDF。", "照片 文档"],
    ["rename-preview", "批量重命名预览", "生成批量新文件名清单，不修改原文件。", "改名 文件名"],
    ["files-zip", "文件打包为 ZIP", "把选中的文件在本地打包成一个 ZIP。", "压缩包 打包"],
    ["batch-zip", "批量 ZIP 下载", "把多个文件整理打包后一次下载。", "压缩包 批量"],
  ],
  image: [
    ["image-compress", "图片压缩", "调整格式和质量以减小单张图片体积。", "压图 质量"],
    ["image-batch-compress", "批量图片压缩", "一次压缩多张图片并打包下载。", "压图 多图"],
    ["image-format", "PNG、JPG、WebP 转换", "在 PNG、JPG 和 WebP 格式之间转换。", "格式 转图"],
    ["image-resize", "图片尺寸调整", "按指定像素宽高重新生成图片。", "改尺寸 像素"],
    ["image-scale", "按百分比缩放", "按百分比等比例放大或缩小图片。", "比例 缩图"],
    ["image-crop", "图片裁剪", "按百分比坐标裁出指定矩形区域。", "剪裁 截取"],
    ["crop-square", "1:1 裁剪", "从图片中央裁出正方形区域。", "方形 头像"],
    ["crop-four-three", "4:3 裁剪", "从图片中央裁出 4:3 比例画面。", "四比三"],
    ["crop-sixteen-nine", "16:9 裁剪", "从图片中央裁出 16:9 宽屏画面。", "宽屏 十六比九"],
    ["image-rotate", "图片旋转", "把图片旋转 90、180 或 270 度。", "方向 转向"],
    ["image-flip", "图片翻转", "按水平、垂直或双向镜像翻转图片。", "镜像"],
    ["image-rounded", "图片圆角", "为图片四角添加可调透明圆角。", "圆角 半径"],
    ["image-avatar", "圆形头像", "把图片中央区域裁成透明圆形头像。", "头像 圆图"],
    ["text-watermark", "文本水印", "在图片右下角添加半透明文字水印。", "署名 版权"],
    ["image-watermark", "图片水印", "在主图右下角叠加另一张图片。", "logo 叠图"],
    ["tile-watermark", "平铺水印", "在整张图片上重复铺设文字水印。", "满屏 防盗图"],
    ["image-mosaic", "马赛克", "为指定矩形区域添加像素化马赛克。", "打码 隐私"],
    ["image-blur", "高斯模糊", "为整张图片添加可调强度模糊。", "虚化 blur"],
    ["image-redact", "黑色遮挡", "用纯黑矩形永久遮挡指定区域。", "涂黑 隐私"],
    ["image-pdf", "图片转 PDF", "把选中的图片按顺序生成 PDF 文档。", "照片 文档"],
    ["exif-view", "EXIF 信息查看", "本地查看 JPEG 的相机、时间、方向和 GPS 标签。", "元数据 相机"],
    ["exif-remove", "EXIF 信息删除", "清除图片元数据；JPEG 不重新压缩像素。", "隐私 清除"],
    ["gps-warning", "GPS 隐私提醒", "检测 JPEG 中可能泄露位置的 GPS 标签。", "定位 经纬度"],
    ["color-extract", "图片颜色提取", "从图片中提取最多八种主要颜色。", "配色 主色"],
    ["color-convert", "HEX、RGB 和 HSL 取色", "输入任一 HEX、RGB 或 HSL 颜色并互相转换。", "颜色代码"],
    ["gradient-generator", "渐变背景生成器", "生成指定尺寸、颜色和角度的渐变图片。", "背景 渐变图"],
    ["gradient-css", "CSS 渐变代码生成", "预览渐变并生成可复制的 CSS 代码。", "linear-gradient 样式"],
    ["solid-image", "纯色图片生成器", "生成指定尺寸和颜色的纯色 PNG。", "背景 色块"],
    ["favicon-generator", "Favicon 生成器", "把图片缩放为适合网页图标的 32×32 PNG。", "网站图标 ico"],
    ["multi-icon-zip", "多尺寸图标 ZIP 下载", "生成 16 到 512 像素的七种 PNG 图标。", "应用图标 icon"],
  ],
  random: [
    ["random-integer", "随机数字", "在指定最小值和最大值之间生成整数。", "整数 数字"],
    ["random-decimal", "随机小数", "在指定范围内生成随机小数。", "浮点 数字"],
    ["random-string", "随机字符串", "按指定长度和字符集生成随机文本。", "字符 token"],
    ["random-password", "安全密码生成器", "用安全随机数和可选字符类型生成高强度密码。", "口令 密钥"],
    ["random-uuid", "UUID v4 生成器", "生成符合 UUID v4 格式的随机标识符。", "guid 标识"],
    ["random-draw", "随机抽签", "从候选名单中公平抽取一个结果。", "抽奖 点名"],
    ["random-groups", "随机分组", "把名单打乱后平均分配到多个小组。", "分队 分班"],
    ["random-wheel", "随机转盘", "从多个选项中模拟转盘选出结果。", "轮盘 选择"],
    ["weighted-wheel", "带权重转盘", "按照每个选项的权重概率抽取结果。", "概率 加权"],
    ["random-date", "随机日期", "在指定起止日期之间随机选择一天。", "日历 日期"],
    ["random-time", "随机时间", "随机生成一天中的小时、分钟和秒。", "时钟"],
    ["random-color", "随机颜色", "生成一个随机 HEX 颜色值。", "取色 色值"],
    ["random-palette", "随机调色板", "一次生成多种随机颜色组成的配色表。", "色板 配色"],
    ["coin-flip", "抛硬币", "随机返回正面或反面。", "硬币 二选一"],
    ["dice-d4", "D4 骰子", "投掷一枚四面骰子。", "桌游 骰子"],
    ["dice-d6", "D6 骰子", "投掷一枚六面骰子。", "桌游 骰子"],
    ["dice-d8", "D8 骰子", "投掷一枚八面骰子。", "桌游 骰子"],
    ["dice-d10", "D10 骰子", "投掷一枚十面骰子。", "桌游 骰子"],
    ["dice-d12", "D12 骰子", "投掷一枚十二面骰子。", "桌游 骰子"],
    ["dice-d20", "D20 骰子", "投掷一枚二十面骰子。", "桌游 骰子"],
    ["custom-dice", "自定义骰子", "设置面数后投掷自定义骰子。", "随机数 面数"],
    ["random-decision", "随机决定器", "在多个方案之间随机帮你做决定。", "选择 困难"],
  ],
  temporary: [
    // Canonical File Transfer 2.0 entry: it opens the same /transfer page as
    // 我的 → 文件传输 (multipart, resume, Range, shared quota). The retired
    // `temporary-file` workbench is only kept resolvable for old links and is
    // redirected by tools.js.
    ["file-transfer", "文件传输", "大文件分片上传、断点续传与分享链接。", "传文件 下载 分享 大文件"],
    ["temporary-text", "临时文本分享", "创建带密码、过期和访问次数限制的文本链接。", "阅后即焚 分享"],
    ["temporary-file", "临时文件分享", "创建有期限和下载次数限制的文件链接。", "传文件 下载"],
    ["temporary-clipboard", "临时剪贴板", "用六位连接码在设备间临时传递文本。", "跨设备 复制"],
    ["temporary-qr", "临时二维码", "生成文本、网址、Wi-Fi、联系人或动态失效二维码。", "扫码 qr"],
    ["temporary-room", "临时留言房间", "创建限时加密房间，或通过邀请加入聊天。", "聊天室 临时聊天 留言"],
  ],
};

export const TOOLS = Object.entries(toolRows).flatMap(([category, rows]) => rows.map(([id, name, description, aliases = ""]) => ({
  id, aliases, category,
  get name() { return localized(toolCopy[id], 0, name); },
  get description() { return localized(toolCopy[id], 2, description); },
  searchTerms: [name, description, aliases, id, ...(toolCopy[id] || [])].map(normalizeSearch).filter(Boolean),
})));
export const TOOL_MAP = new Map(TOOLS.map((tool) => [tool.id, tool]));
export const CATEGORY_MAP = new Map(CATEGORY_DEFINITIONS.map((category) => [category.id, category]));

/**
 * Retired entries stay resolvable so existing links, favorites and saved
 * configurations keep working, but they are no longer offered in the toolbox
 * catalog. `temporary-file` is superseded by the Task 22 file transfer page
 * (/transfer), which provides the same sharing lifecycle with resumable
 * multipart uploads, Range downloads and quota accounting.
 */
export const RETIRED_TOOL_IDS = Object.freeze(["temporary-file"]);
const RETIRED_TOOL_SET = new Set(RETIRED_TOOL_IDS);
export const CATALOG_TOOLS = Object.freeze(TOOLS.filter((tool) => !RETIRED_TOOL_SET.has(tool.id)));
export const CATALOG_TOOL_MAP = new Map(CATALOG_TOOLS.map((tool) => [tool.id, tool]));

export function normalizeSearch(value) {
  return String(value || "")
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function boundedEditDistance(left, right, limit = 2) {
  if (Math.abs(left.length - right.length) > limit) return limit + 1;
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let leftIndex = 0; leftIndex < left.length; leftIndex += 1) {
    const current = [leftIndex + 1];
    let rowMinimum = current[0];
    for (let rightIndex = 0; rightIndex < right.length; rightIndex += 1) {
      const cost = left[leftIndex] === right[rightIndex] ? 0 : 1;
      current.push(Math.min(
        current[rightIndex] + 1,
        previous[rightIndex + 1] + 1,
        previous[rightIndex] + cost,
      ));
      rowMinimum = Math.min(rowMinimum, current[rightIndex + 1]);
    }
    if (rowMinimum > limit) return limit + 1;
    previous = current;
  }
  return previous[right.length];
}

function isSubsequence(needle, haystack) {
  if (!needle) return true;
  let index = 0;
  for (const character of haystack) {
    if (character === needle[index]) index += 1;
    if (index === needle.length) return true;
  }
  return false;
}

function isAdjacentTransposition(left, right) {
  if (left.length !== right.length) return false;
  const differences = [];
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) differences.push(index);
  }
  return differences.length === 2
    && differences[1] === differences[0] + 1
    && left[differences[0]] === right[differences[1]]
    && left[differences[1]] === right[differences[0]];
}

TOOLS.forEach((tool) => {
  const category = CATEGORY_MAP.get(tool.category);
  tool.searchTerms.push(normalizeSearch(category?.name));
  tool.searchText = tool.searchTerms.join(" ");
});

export function fuzzyToolScore(tool, query) {
  const normalizedQuery = normalizeSearch(query);
  if (!normalizedQuery) return 1;
  const queryTokens = normalizedQuery.split(" ").filter(Boolean);
  let total = tool.searchText.includes(normalizedQuery) ? 100 : 0;
  for (const token of queryTokens) {
    const compactToken = token.replace(/\s/g, "");
    let tokenScore = 0;
    for (const term of tool.searchTerms) {
      const compactTerm = term.replace(/\s/g, "");
      if (term === token) tokenScore = Math.max(tokenScore, 90);
      else if (term.startsWith(token)) tokenScore = Math.max(tokenScore, 72);
      else if (term.includes(token) || compactTerm.includes(compactToken)) tokenScore = Math.max(tokenScore, 60);
      for (const word of term.split(" ")) {
        if (compactToken.length >= 2 && word.length <= compactToken.length + 3 && isSubsequence(compactToken, word)) {
          tokenScore = Math.max(tokenScore, 38);
        }
        if (isAdjacentTransposition(compactToken, word)) tokenScore = Math.max(tokenScore, 64);
        const limit = token.length >= 6 ? 2 : 1;
        if (token.length >= 3 && boundedEditDistance(token, word, limit) <= limit) tokenScore = Math.max(tokenScore, 54);
      }
    }
    if (!tokenScore) return 0;
    total += tokenScore;
  }
  const primaryTerms = [tool.name, tool.id, tool.aliases]
    .map(normalizeSearch)
    .flatMap((term) => term.split(" "))
    .filter(Boolean);
  for (const token of queryTokens) {
    if (primaryTerms.some((term) => term.includes(token))) total += 55;
    else if (primaryTerms.some((term) => isAdjacentTransposition(token, term))) total += 72;
    else {
      const limit = token.length >= 6 ? 2 : 1;
      if (token.length >= 3 && primaryTerms.some((term) => boundedEditDistance(token, term, limit) <= limit)) {
        total += 45;
      }
    }
  }
  if (normalizeSearch(tool.name).includes(normalizedQuery)) total += 35;
  return total;
}

export function searchTools(query = "", category = "all", options = {}) {
  const source = options.includeRetired ? TOOLS : CATALOG_TOOLS;
  const candidates = source.filter((tool) => category === "all" || tool.category === category);
  if (!normalizeSearch(query)) return candidates;
  return candidates
    .map((tool) => ({ tool, score: fuzzyToolScore(tool, query) }))
    .filter((item) => item.score > 0)
    .sort((left, right) => right.score - left.score || left.tool.name.localeCompare(right.tool.name, displayLanguage()))
    .map((item) => item.tool);
}
