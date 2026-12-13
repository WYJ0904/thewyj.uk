import { categoryCopy, toolCopy } from "../../js/tools/catalog-locales.js";

const CATEGORY_BASE = Object.freeze({
  text: "文本处理工具箱",
  file: "文件处理中心",
  image: "图片与设计工具",
  random: "随机生成器中心",
  temporary: "临时工具",
});

const RETIRED_IDS = new Set(["temporary-file"]);
const CLOUD_TOOLS = new Set([
  "file-transfer",
  "temporary-text",
  "temporary-clipboard",
  "temporary-room",
]);

const CATALOG_ROWS = Object.freeze({
  text: [
    ["text-stats", "文本统计", "统计字符、单词、行数、段落和预计阅读时间。"],
    ["dedupe-lines", "删除重复行", "按首次出现顺序移除完全相同的行。"],
    ["remove-empty-lines", "删除空行", "清除空白行并保留有内容的行。"],
    ["collapse-spaces", "合并多余空格", "把连续空格和制表符整理为单个空格。"],
    ["letter-case", "大小写转换", "在全大写、全小写和标题格式之间切换。"],
    ["camel-case", "camelCase 转换", "把词组转换为首词小写的驼峰命名。"],
    ["pascal-case", "PascalCase 转换", "把词组转换为每个单词首字母大写的命名。"],
    ["snake-case", "snake_case 转换", "把词组转换为下划线连接的命名。"],
    ["kebab-case", "kebab-case 转换", "把词组转换为短横线连接的命名。"],
    ["line-prefix", "批量添加前缀", "在每一行开头批量加入指定内容。"],
    ["line-suffix", "批量添加后缀", "在每一行末尾批量加入指定内容。"],
    ["line-numbers", "批量添加行号", "为每一行自动添加连续编号。"],
    ["find-replace", "查找和替换", "查找普通文本并批量替换为新内容。"],
    ["regex-replace", "正则表达式替换", "使用正则表达式完成高级批量替换。"],
    ["sort-lines", "文本排序", "按字母、数字或倒序重新排列文本行。"],
    ["shuffle-lines", "文本随机排序", "随机打乱所有文本行的顺序。"],
    ["text-diff", "文本差异对比", "逐行标出两段文本新增、删除和相同内容。"],
    ["extract-email", "提取邮箱", "从混合文本中识别并列出电子邮箱地址。"],
    ["extract-url", "提取 URL", "从文本中识别并列出 HTTP 或 HTTPS 链接。"],
    ["extract-ip", "提取 IP 地址", "从文本中提取格式有效的 IPv4 地址。"],
    ["extract-number-date", "提取数字和日期", "提取文本中的数字及常见日期格式。"],
    ["base64", "Base64 编码与解码", "在普通文本与 Base64 内容之间双向转换。"],
    ["url-code", "URL 编码与解码", "编码或还原网址参数中的特殊字符。"],
    ["html-entities", "HTML 实体编码与解码", "转义或还原 HTML 中的特殊字符实体。"],
    ["unicode-code", "Unicode 转换", "在可读文字与 Unicode 转义序列之间转换。"],
    ["json-format", "JSON 格式化", "校验并缩进 JSON，便于阅读和排查。"],
    ["json-minify", "JSON 压缩", "移除 JSON 中不必要的空白和换行。"],
    ["json-validate", "JSON 合法性检查", "检查 JSON 语法并定位无法解析的内容。"],
    ["chinese-convert", "简繁体转换", "使用本地 OpenCC 字符词典双向转换简体与繁体。"],
  ],
  file: [
    ["file-md5", "MD5 计算", "在本地计算文件的 MD5 校验值。"],
    ["file-sha1", "SHA-1 计算", "在本地计算文件的 SHA-1 校验值。"],
    ["file-sha256", "SHA-256 计算", "在本地计算文件的 SHA-256 校验值。"],
    ["file-sha512", "SHA-512 计算", "在本地计算文件的 SHA-512 校验值。"],
    ["file-info", "文件基本信息", "查看文件名、类型、大小和最后修改时间。"],
    ["csv-json", "CSV 转 JSON", "把 CSV 表格解析为结构化 JSON 数组。"],
    ["json-csv", "JSON 转 CSV", "把对象数组转换为可下载的 CSV 表格。"],
    ["text-encoding", "文本编码转换", "读取常见文本编码并输出 UTF-8 文件。"],
    ["text-split", "文本文件分割", "按指定行数拆分大型文本文件。"],
    ["csv-split", "CSV 文件分割", "保留表头并按数据行数拆分 CSV。"],
    ["txt-merge", "TXT 文件合并", "按选择顺序合并多个 TXT 文件。"],
    ["csv-merge", "CSV 文件合并", "合并表头一致的多个 CSV 文件。"],
    ["json-array-merge", "JSON 数组合并", "把多个 JSON 数组合并为一个数组文件。"],
    ["images-pdf", "多张图片转 PDF", "按选择顺序把多张图片生成多页 PDF。"],
    ["rename-preview", "批量重命名预览", "生成批量新文件名清单，不修改原文件。"],
    ["files-zip", "文件打包为 ZIP", "把选中的文件在本地打包成一个 ZIP。"],
    ["batch-zip", "批量 ZIP 下载", "把多个文件整理打包后一次下载。"],
  ],
  image: [
    ["image-compress", "图片压缩", "调整格式和质量以减小单张图片体积。"],
    ["image-batch-compress", "批量图片压缩", "一次压缩多张图片并打包下载。"],
    ["image-format", "PNG、JPG、WebP 转换", "在 PNG、JPG 和 WebP 格式之间转换。"],
    ["image-resize", "图片尺寸调整", "按指定像素宽高重新生成图片。"],
    ["image-scale", "按百分比缩放", "按百分比等比例放大或缩小图片。"],
    ["image-crop", "图片裁剪", "按百分比坐标裁出指定矩形区域。"],
    ["crop-square", "1:1 裁剪", "从图片中央裁出正方形区域。"],
    ["crop-four-three", "4:3 裁剪", "从图片中央裁出 4:3 比例画面。"],
    ["crop-sixteen-nine", "16:9 裁剪", "从图片中央裁出 16:9 宽屏画面。"],
    ["image-rotate", "图片旋转", "把图片旋转 90、180 或 270 度。"],
    ["image-flip", "图片翻转", "按水平、垂直或双向镜像翻转图片。"],
    ["image-rounded", "图片圆角", "为图片四角添加可调透明圆角。"],
    ["image-avatar", "圆形头像", "把图片中央区域裁成透明圆形头像。"],
    ["text-watermark", "文本水印", "在图片右下角添加半透明文字水印。"],
    ["image-watermark", "图片水印", "在主图右下角叠加另一张图片。"],
    ["tile-watermark", "平铺水印", "在整张图片上重复铺设文字水印。"],
    ["image-mosaic", "马赛克", "为指定矩形区域添加像素化马赛克。"],
    ["image-blur", "高斯模糊", "为整张图片添加可调强度模糊。"],
    ["image-redact", "黑色遮挡", "用纯黑矩形永久遮挡指定区域。"],
    ["image-pdf", "图片转 PDF", "把选中的图片按顺序生成 PDF 文档。"],
    ["exif-view", "EXIF 信息查看", "本地查看 JPEG 的相机、时间、方向和 GPS 标签。"],
    ["exif-remove", "EXIF 信息删除", "清除图片元数据；JPEG 不重新压缩像素。"],
    ["gps-warning", "GPS 隐私提醒", "检测 JPEG 中可能泄露位置的 GPS 标签。"],
    ["color-extract", "图片颜色提取", "从图片中提取最多八种主要颜色。"],
    ["color-convert", "HEX、RGB 和 HSL 取色", "输入任一 HEX、RGB 或 HSL 颜色并互相转换。"],
    ["gradient-generator", "渐变背景生成器", "生成指定尺寸、颜色和角度的渐变图片。"],
    ["gradient-css", "CSS 渐变代码生成", "预览渐变并生成可复制的 CSS 代码。"],
    ["solid-image", "纯色图片生成器", "生成指定尺寸和颜色的纯色 PNG。"],
    ["favicon-generator", "Favicon 生成器", "把图片缩放为适合网页图标的 32×32 PNG。"],
    ["multi-icon-zip", "多尺寸图标 ZIP 下载", "生成 16 到 512 像素的七种 PNG 图标。"],
  ],
  random: [
    ["random-integer", "随机数字", "在指定最小值和最大值之间生成整数。"],
    ["random-decimal", "随机小数", "在指定范围内生成随机小数。"],
    ["random-string", "随机字符串", "按指定长度和字符集生成随机文本。"],
    ["random-password", "安全密码生成器", "用安全随机数和可选字符类型生成高强度密码。"],
    ["random-uuid", "UUID v4 生成器", "生成符合 UUID v4 格式的随机标识符。"],
    ["random-draw", "随机抽签", "从候选名单中公平抽取一个结果。"],
    ["random-groups", "随机分组", "把名单打乱后平均分配到多个小组。"],
    ["random-wheel", "随机转盘", "从多个选项中模拟转盘选出结果。"],
    ["weighted-wheel", "带权重转盘", "按照每个选项的权重概率抽取结果。"],
    ["random-date", "随机日期", "在指定起止日期之间随机选择一天。"],
    ["random-time", "随机时间", "随机生成一天中的小时、分钟和秒。"],
    ["random-color", "随机颜色", "生成一个随机 HEX 颜色值。"],
    ["random-palette", "随机调色板", "一次生成多种随机颜色组成的配色表。"],
    ["coin-flip", "抛硬币", "随机返回正面或反面。"],
    ["dice-d4", "D4 骰子", "投掷一枚四面骰子。"],
    ["dice-d6", "D6 骰子", "投掷一枚六面骰子。"],
    ["dice-d8", "D8 骰子", "投掷一枚八面骰子。"],
    ["dice-d10", "D10 骰子", "投掷一枚十面骰子。"],
    ["dice-d12", "D12 骰子", "投掷一枚十二面骰子。"],
    ["dice-d20", "D20 骰子", "投掷一枚二十面骰子。"],
    ["custom-dice", "自定义骰子", "设置面数后投掷自定义骰子。"],
    ["random-decision", "随机决定器", "在多个方案之间随机帮你做决定。"],
  ],
  temporary: [
    ["file-transfer", "文件传输", "大文件分片上传、断点续传与分享链接。"],
    ["temporary-text", "临时文本分享", "创建带密码、过期和访问次数限制的文本链接。"],
    ["temporary-file", "临时文件分享", "创建有期限和下载次数限制的文件链接。"],
    ["temporary-clipboard", "临时剪贴板", "用六位连接码在设备间临时传递文本。"],
    ["temporary-qr", "临时二维码", "生成文本、网址、Wi-Fi、联系人或动态失效二维码。"],
    ["temporary-room", "临时留言房间", "创建限时加密房间，或通过邀请加入聊天。"],
  ],
});

export const VALID_TOOL_CATEGORIES = Object.freeze(Object.keys(CATEGORY_BASE));

function localizedCategoryName(category, lang) {
  const base = CATEGORY_BASE[category] || category;
  if (lang === "en") return categoryCopy[category]?.[0] || base;
  if (lang === "ja") return categoryCopy[category]?.[1] || base;
  return base;
}

function localizedToolFields(id, zhName, zhDesc, lang) {
  const pair = toolCopy[id];
  if (lang === "en") {
    return {
      name: pair?.[0] || zhName,
      description: pair?.[2] || zhDesc,
    };
  }
  if (lang === "ja") {
    return {
      name: pair?.[1] || zhName,
      description: pair?.[3] || zhDesc,
    };
  }
  return { name: zhName, description: zhDesc };
}

export const PUBLIC_TOOL_CATALOG_BASE = Object.freeze(
  Object.entries(CATALOG_ROWS).flatMap(([category, rows]) =>
    rows
      .filter(([id]) => !RETIRED_IDS.has(id))
      .map(([id, zhName, zhDesc]) => Object.freeze({
        id,
        category,
        zhName,
        zhDesc,
        webPath: id === "file-transfer" ? "/transfer" : `/tools/${id}`,
        executionMode: CLOUD_TOOLS.has(id) ? "cloud" : "local",
      })),
  ),
);

export const PUBLIC_TOOL_MAP = new Map(
  PUBLIC_TOOL_CATALOG_BASE.map((item) => [item.id, item]),
);

export function serializePublicTool(item, lang = "zh-CN") {
  const { name, description } = localizedToolFields(item.id, item.zhName, item.zhDesc, lang);
  return {
    id: item.id,
    category: item.category,
    category_name: localizedCategoryName(item.category, lang),
    name,
    description,
    web_path: item.webPath,
    execution_mode: item.executionMode,
  };
}
