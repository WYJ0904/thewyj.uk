import { sha256Hex } from "./cloudflare-foundation.mjs";
import { normalizeKana, normalizeMeaning, normalizeWord } from "./task15-model.mjs";

export const TASK49_PACK_SCHEMA_VERSION = 1;

export const TASK49_LEVEL_TAXONOMY = Object.freeze([
  { code: "starter", language: "japanese", label: "入门基础 (Starter)", order: 1 },
  { code: "jlpt_n5", language: "japanese", label: "JLPT N5", order: 2 },
  { code: "jlpt_n4", language: "japanese", label: "JLPT N4", order: 3 },
  { code: "jlpt_n3", language: "japanese", label: "JLPT N3", order: 4 },
  { code: "jlpt_n2", language: "japanese", label: "JLPT N2", order: 5 },
  { code: "jlpt_n1", language: "japanese", label: "JLPT N1", order: 6 },
  { code: "cefr_a1", language: "english", label: "CEFR A1", order: 11 },
  { code: "cefr_a2", language: "english", label: "CEFR A2", order: 12 },
  { code: "cefr_b1", language: "english", label: "CEFR B1", order: 13 },
  { code: "cefr_b2", language: "english", label: "CEFR B2", order: 14 },
  { code: "cefr_c1", language: "english", label: "CEFR C1", order: 15 },
  { code: "cefr_c2", language: "english", label: "CEFR C2", order: 16 },
]);

const TAXONOMY_BY_CODE = new Map(TASK49_LEVEL_TAXONOMY.map((item) => [item.code, item]));

export const TASK49_EXERCISE_TYPES = Object.freeze([
  "single_choice",
  "multi_choice",
  "fill_blank",
  "vocab_match",
  "sentence_order",
  "grammar",
  "reading",
  "listening",
]);

const UNSAFE_MARKUP_RE = /<\s*script\b|javascript:|on(?:error|load|click|focus)\s*=/i;
const SAFE_ID_RE = /^[a-z0-9][a-z0-9_-]{2,79}$/;

export class CurriculumError extends Error {
  constructor(message, status = 400, code = "curriculum_invalid", retryable = false, details = null) {
    super(message);
    this.name = "CurriculumError";
    this.status = status;
    this.code = code;
    this.retryable = Boolean(retryable);
    this.details = details;
  }
}

export const STARTER_JAPANESE_PACK = Object.freeze({
  schema_version: TASK49_PACK_SCHEMA_VERSION,
  id: "jp-starter-v2",
  pack_key: "jp-starter",
  version: "1.1.0",
  version_num: 2,
  language: "japanese",
  level_code: "starter",
  level_label: "入门基础 (Starter)",
  title: "日语零基础系统入门课程内容包",
  author: "Aeris 课程教研组（原创）",
  provider: "Aeris Original Curriculum",
  source_url: "https://thewyj.uk/curriculum",
  license_type: "Aeris First-Party Original Content (CC0-1.0 Compatible)",
  license_notice: "本课程由 Aeris 原创编写，未使用任何商业教材或受版权保护题库，亦非 JLPT 官方真题。听力语音通过 Aeris 服务端授权语音合成提供。",
  commercial_allowed: true,
  attribution_required: false,
  redistribution_notes: "可在 Aeris 平台内版本化更新与维护；未经授权不得冒充 JLPT 官方考试资料。",
  published_at: "2026-12-15T00:00:00Z",
  courses: [
    {
      id: "jp-starter-core",
      language: "japanese",
      category: "foundations",
      level_code: "starter",
      level_label: "入门基础 (Starter)",
      title: "日语零基础系统入门课程",
      subtitle: "从五十音发音、日常寒暄到基础助词、动词句型与听说读练的完整入门路线",
      description: "专为零基础学习者设计的系统入门课程（入门基础 Starter 级，尚未覆盖完整 JLPT N5 全部考纲）。课程按「假名发音 → 寒暄与自我介绍 → 事物指代 → 基础动词与场所表达」4 个单元、8 个循序章节编排，并深度联动 Aeris 错题本、掌握度曲线与间隔复习。",
      target_audience: "零基础或刚接触假名的日语学习者，需要结构化入门路线与配套分级练习。",
      objectives: [
        "认读并区分 あ・か・さ行 15 个清音与常见浊音、半浊音、促音、长音及拨音",
        "掌握日常寒暄、致谢、道歉与礼貌自我介绍表达",
        "正确使用基础助词 は、の、を、で 及指示代词 これ/それ/この",
        "读懂简短日语自我介绍与生活日记段落，听懂基础日常句子",
      ],
      prerequisites: [
        "无需前置日语基础，具备基础中文阅读能力即可按单元顺序开始学习。",
      ],
      estimated_minutes: 150,
      sort_order: 1,
      units: [
        {
          id: "jp-starter-u1",
          unit_order: 1,
          title: "第一单元：五十音与基础发音",
          summary: "建立清音、浊音、促音与长音的音形对应，掌握常见假名词汇。",
          objectives: ["辨识あ行、か行、さ行与常用行假名", "区分清音、浊音/半浊音与长短音"],
          estimated_minutes: 35,
          lessons: [
            {
              id: "jp-starter-u1-l1",
              lesson_order: 1,
              title: "第 1 课：清音入门（あ行・か行・さ行）",
              summary: "掌握日语最基础的元音あいうえお，以及か行、さ行清音与核心生活词。",
              objectives: [
                "掌握 あ行 (a i u e o)、か行 (ka ki ku ke ko) 与 さ行 (sa shi su se so) 共 15 个清音的平片假名对照与读音",
                "认识「し (shi)」的特例拼读，理解平假名与片假名在日常词与外来语中的分工",
                "能够拼读并辨识 あか、かさ、いす、うみ、かき、アイス 等入门词汇",
              ],
              prerequisite_lesson_id: "",
              knowledge_ids: ["japanese:kana:seion-1", "japanese:vocabulary:kasa"],
              min_pass_accuracy: 0.6,
              estimated_minutes: 15,
              content_blocks: [
                {
                  kind: "explanation",
                  title: "清音发音规律与平片假名分工",
                  body: "日语五十音图由 5 个元音（あ・い・う・え・お）与辅音组合而成。平假名（ひらがな）用于日常本土词汇与语法助词，片假名（カタカナ）常用于外来语和拟声词。注意 さ行中的「し（シ）」读作 shi（接近“西”），而不是 si；「す（ス）」读作 su（不圆唇）。",
                },
                {
                  kind: "vocab_table",
                  title: "あ・か・さ行 15 清音平片假名完全对照表",
                  items: [
                    { term: "あ / ア", reading: "a", meaning: "あ行第 1 音（元音 a）", audio_text: "あ" },
                    { term: "い / イ", reading: "i", meaning: "あ行第 2 音（元音 i）", audio_text: "い" },
                    { term: "う / ウ", reading: "u", meaning: "あ行第 3 音（元音 u）", audio_text: "う" },
                    { term: "え / エ", reading: "e", meaning: "あ行第 4 音（元音 e）", audio_text: "え" },
                    { term: "お / オ", reading: "o", meaning: "あ行第 5 音（元音 o）", audio_text: "お" },
                    { term: "か / カ", reading: "ka", meaning: "か行第 1 音", audio_text: "か" },
                    { term: "き / キ", reading: "ki", meaning: "か行第 2 音", audio_text: "き" },
                    { term: "く / ク", reading: "ku", meaning: "か行第 3 音", audio_text: "く" },
                    { term: "け / ケ", reading: "ke", meaning: "か行第 4 音", audio_text: "け" },
                    { term: "こ / コ", reading: "ko", meaning: "か行第 5 音", audio_text: "こ" },
                    { term: "さ / サ", reading: "sa", meaning: "さ行第 1 音", audio_text: "さ" },
                    { term: "し / シ", reading: "shi", meaning: "さ行第 2 音（特例读 shi）", audio_text: "し" },
                    { term: "す / ス", reading: "su", meaning: "さ行第 3 音", audio_text: "す" },
                    { term: "せ / セ", reading: "se", meaning: "さ行第 4 音", audio_text: "せ" },
                    { term: "そ / ソ", reading: "so", meaning: "さ行第 5 音", audio_text: "そ" },
                  ],
                },
                {
                  kind: "vocab_table",
                  title: "本课入门高频词卡",
                  items: [
                    { term: "あか（赤）", reading: "あか (aka)", meaning: "红色", audio_text: "あか" },
                    { term: "かき（柿）", reading: "かき (kaki)", meaning: "柿子", audio_text: "かき" },
                    { term: "かさ（傘）", reading: "かさ (kasa)", meaning: "雨伞", audio_text: "かさ" },
                    { term: "いす（椅子）", reading: "いす (isu)", meaning: "椅子", audio_text: "いす" },
                    { term: "うみ（海）", reading: "うみ (umi)", meaning: "大海", audio_text: "うみ" },
                    { term: "アイス", reading: "あいす (aisu)", meaning: "冰淇淋（外来语：ア→あ、イ→い、ス→す）", audio_text: "アイス" },
                  ],
                },
                {
                  kind: "summary",
                  title: "本节要点小结",
                  body: "记住「あかさ」三行 15 个清音的平片假名对应关系，尤其是 し(shi) 的特殊拼读，随后完成下方 4 道分级练习即可解锁下一课。",
                },
              ],
              review_tasks: [
                "大声朗读并区分 あか（红色）与 かさ（雨伞）",
                "对照默写あ行与か行平假名、片假名",
              ],
              exercises: [
                {
                  id: "jp-u1-l1-ex1",
                  exercise_order: 1,
                  exercise_type: "single_choice",
                  difficulty: 1,
                  knowledge_id: "japanese:kana:seion-1",
                  knowledge_label: "清音 あかさ行",
                  prompt: "假名组合「かき」的正确罗马音读音是哪一项？",
                  instruction: "请选择正确的读音",
                  payload: {
                    options: [
                      { id: "a", text: "kaki" },
                      { id: "b", text: "sashi" },
                      { id: "c", text: "kika" },
                      { id: "d", text: "aki" },
                    ],
                  },
                  answer_spec: { type: "single_choice", correct_option: "a" },
                  explanation: "「か」读作 ka，「き」读作 ki，合起来是 kaki（柿子/牡蛎等常见读音）。",
                  points: 10,
                },
                {
                  id: "jp-u1-l1-ex2",
                  exercise_order: 2,
                  exercise_type: "vocab_match",
                  difficulty: 1,
                  knowledge_id: "japanese:vocabulary:kasa",
                  knowledge_label: "入门假名词汇",
                  prompt: "将左侧日语词与右侧中文释义正确配对：",
                  instruction: "为每一项选择对应的释义",
                  payload: {
                    left: [
                      { id: "l1", text: "あか" },
                      { id: "l2", text: "かさ" },
                      { id: "l3", text: "いす" },
                      { id: "l4", text: "うみ" },
                    ],
                    right: [
                      { id: "r_sea", text: "大海" },
                      { id: "r_red", text: "红色" },
                      { id: "r_chair", text: "椅子" },
                      { id: "r_umb", text: "雨伞" },
                    ],
                  },
                  answer_spec: {
                    type: "vocab_match",
                    pairs: { l1: "r_red", l2: "r_umb", l3: "r_chair", l4: "r_sea" },
                  },
                  explanation: "あか＝赤（红色），かさ＝傘（雨伞），いす＝椅子，うみ＝海（大海）。",
                  points: 15,
                },
                {
                  id: "jp-u1-l1-ex3",
                  exercise_order: 3,
                  exercise_type: "fill_blank",
                  difficulty: 2,
                  knowledge_id: "japanese:kana:seion-1",
                  knowledge_label: "清音 あかさ行",
                  prompt: "请写出片假名外来词「アイス」对应的平假名写法：",
                  instruction: "填入平假名",
                  payload: { placeholder: "请输入平假名拼写（例如 あかさ）" },
                  answer_spec: { type: "fill_blank", mode: "kana", accepted: ["あいす"] },
                  explanation: "ア→あ、イ→い、ス→す，因此「アイス」对应的平假名是「あいす」。",
                  points: 10,
                },
                {
                  id: "jp-u1-l1-ex4",
                  exercise_order: 4,
                  exercise_type: "listening",
                  difficulty: 1,
                  knowledge_id: "japanese:vocabulary:kasa",
                  knowledge_label: "入门假名词汇",
                  prompt: "点击播放听力音频，选出你听到的日语词汇含义：",
                  instruction: "听音频后选择对应含义",
                  payload: {
                    audio_text: "かさ",
                    audio_lang: "ja-JP",
                    transcript_hint: "由か行与さ行清音构成的基础名词",
                    options: [
                      { id: "a", text: "雨伞" },
                      { id: "b", text: "红色" },
                      { id: "c", text: "大海" },
                      { id: "d", text: "椅子" },
                    ],
                  },
                  answer_spec: { type: "single_choice", correct_option: "a" },
                  explanation: "音频朗读为「かさ」(kasa)，意思是「雨伞（傘）」。",
                  points: 10,
                },
              ],
            },
            {
              id: "jp-starter-u1-l2",
              lesson_order: 2,
              title: "第 2 课：浊音、半浊音、促音与长音",
              summary: "认识浊音符号（゛）、半浊音符号（゜）以及决定词义的促音「っ」和长音。",
              objectives: [
                "区分清音与浊音（が・ざ・だ・ば行）/ 半浊音（ぱ行）",
                "理解小「っ」（促音）、长音（おばさん vs おばあさん）与拨音「ん」的拍数与辨义作用",
              ],
              prerequisite_lesson_id: "jp-starter-u1-l1",
              knowledge_ids: ["japanese:kana:dakuon-long", "japanese:vocabulary:gakkou"],
              min_pass_accuracy: 0.6,
              estimated_minutes: 20,
              content_blocks: [
                {
                  kind: "explanation",
                  title: "浊音、半浊音、促音、长音与拨音规则",
                  body: "1）在 か・さ・た・は 四行右上角加两点「゛」构成浊音：がぎぐげご / ざじずぜぞ（じ读 ji，ず读 zu）/ だぢづでど（ぢ、づ现代东京音常同 じ、ず）/ ばびぶべぼ；「は」行加小圆圈「゜」构成半浊音：ぱぴぷぺぽ。2）促音「っ」表示短暂停顿一拍，转写罗马音常双写后一辅音（如 きって kitte＝邮票，がっこう gakkou＝学校）。3）长音将元音拉长一拍，词义会彻底改变：おばさん（阿姨）vs おばあさん（祖母/奶奶）。4）拨音「ん」独立占一拍（ほん hon＝书）。",
                },
                {
                  kind: "vocab_table",
                  title: "发音对比与常用词",
                  items: [
                    { term: "がっこう（学校）", reading: "がっこう (gakkou)", meaning: "学校（含浊音 が 与促音 っ、长音 こう）", audio_text: "がっこう" },
                    { term: "きって（切手）", reading: "きって (kitte)", meaning: "邮票（含促音 っ）", audio_text: "きって" },
                    { term: "おばさん", reading: "おばさん (obasan)", meaning: "阿姨 / 伯母（短音）", audio_text: "おばさん" },
                    { term: "おばあさん", reading: "おばあさん (obaasan)", meaning: "祖母 / 奶奶（长音 ああ）", audio_text: "おばあさん" },
                    { term: "ねこ（猫）", reading: "ねこ (neko)", meaning: "猫", audio_text: "ねこ" },
                    { term: "みず（水）", reading: "みず (mizu)", meaning: "水（含浊音 ず）", audio_text: "みず" },
                    { term: "ほん（本）", reading: "ほん (hon)", meaning: "书（含拨音 ん）", audio_text: "ほん" },
                  ],
                },
                {
                  kind: "summary",
                  title: "本节要点小结",
                  body: "日语的促音「っ」与长音各占一拍，不可吞音或缩短，否则容易把「おばあさん（奶奶）」听成「おばさん（阿姨）」。",
                },
              ],
              review_tasks: [
                "对比朗读 おばさん 与 おばあさん，体会一拍与两拍的区别",
                "复习 がっこう、きって、みず、ほん 四个单词",
              ],
              exercises: [
                {
                  id: "jp-u1-l2-ex1",
                  exercise_order: 1,
                  exercise_type: "multi_choice",
                  difficulty: 2,
                  knowledge_id: "japanese:kana:dakuon-long",
                  knowledge_label: "浊音与长促音",
                  prompt: "以下假名中，属于「浊音或半浊音」的有哪些？（多选）",
                  instruction: "选出所有符合条件的选项",
                  payload: {
                    options: [
                      { id: "a", text: "が (ga)" },
                      { id: "b", text: "か (ka)" },
                      { id: "c", text: "ぱ (pa)" },
                      { id: "d", text: "さ (sa)" },
                    ],
                  },
                  answer_spec: { type: "multi_choice", correct_options: ["a", "c"] },
                  explanation: "「が」是浊音（带゛），「ぱ」是半浊音（带゜）；「か」与「さ」为清音。",
                  points: 15,
                },
                {
                  id: "jp-u1-l2-ex2",
                  exercise_order: 2,
                  exercise_type: "fill_blank",
                  difficulty: 2,
                  knowledge_id: "japanese:kana:dakuon-long",
                  knowledge_label: "浊音与长促音",
                  prompt: "「切手（邮票）」的罗马音是 kitte，请写出其完整的平假名（注意促音）：",
                  instruction: "填入平假名",
                  payload: { placeholder: "请输入平假名（含小促音 っ）" },
                  answer_spec: { type: "fill_blank", mode: "kana", accepted: ["きって"] },
                  explanation: "双写辅音 tt 对应小促音「っ」，因此写作「きって」。",
                  points: 10,
                },
                {
                  id: "jp-u1-l2-ex3",
                  exercise_order: 3,
                  exercise_type: "listening",
                  difficulty: 2,
                  knowledge_id: "japanese:kana:dakuon-long",
                  knowledge_label: "浊音与长促音",
                  prompt: "听音频朗读，判断所听到的长音词汇对应哪一项含义：",
                  instruction: "点击播放后辨别长短音并选择含义",
                  payload: {
                    audio_text: "おばあさん",
                    audio_lang: "ja-JP",
                    options: [
                      { id: "a", text: "祖母 / 奶奶（含长音）" },
                      { id: "b", text: "阿姨 / 伯母（短音）" },
                      { id: "c", text: "学校（含促音与长音）" },
                      { id: "d", text: "邮票（含促音）" },
                    ],
                  },
                  answer_spec: { type: "single_choice", correct_option: "a" },
                  explanation: "音频在「ば」后有明确的一拍延长「あ」，为「おばあさん（祖母/奶奶）」。",
                  points: 10,
                },
                {
                  id: "jp-u1-l2-ex4",
                  exercise_order: 4,
                  exercise_type: "vocab_match",
                  difficulty: 1,
                  knowledge_id: "japanese:vocabulary:gakkou",
                  knowledge_label: "学校与日常词汇",
                  prompt: "将基础词汇与中文意思配对：",
                  instruction: "逐一完成匹配",
                  payload: {
                    left: [
                      { id: "l1", text: "ねこ" },
                      { id: "l2", text: "みず" },
                      { id: "l3", text: "ほん" },
                      { id: "l4", text: "がっこう" },
                    ],
                    right: [
                      { id: "r_school", text: "学校" },
                      { id: "r_book", text: "书" },
                      { id: "r_water", text: "水" },
                      { id: "r_cat", text: "猫" },
                    ],
                  },
                  answer_spec: {
                    type: "vocab_match",
                    pairs: { l1: "r_cat", l2: "r_water", l3: "r_book", l4: "r_school" },
                  },
                  explanation: "ねこ（猫）、みず（水）、ほん（本/书）、がっこう（学校）。",
                  points: 15,
                },
              ],
            },
          ],
        },
        {
          id: "jp-starter-u2",
          unit_order: 2,
          title: "第二单元：寒暄表达与自我介绍",
          summary: "学会不同时间段的日常问候、致谢道歉，并用「〜は〜です」完成自我介绍。",
          objectives: ["在合适场景使用早/午/晚问候及礼貌用语", "掌握主题助词 は 与判断句 です/ではありません"],
          estimated_minutes: 40,
          lessons: [
            {
              id: "jp-starter-u2-l1",
              lesson_order: 1,
              title: "第 3 课：每日问候与礼貌表达",
              summary: "学习日本生活中最高频的问候语、感谢与致歉表达。",
              objectives: [
                "区分 おはようございます、こんにちは、こんばんは、おやすみなさい 的适用时段",
                "掌握 ありがとうございます、すみません、さようなら 的礼貌用法",
              ],
              prerequisite_lesson_id: "jp-starter-u1-l2",
              knowledge_ids: ["japanese:expression:greetings"],
              min_pass_accuracy: 0.6,
              estimated_minutes: 15,
              content_blocks: [
                {
                  kind: "explanation",
                  title: "时间问候与敬体结尾",
                  body: "对老师、长辈或初次见面的人打招呼时，早上要说完整的「おはようございます」（仅对熟人或朋友可简说「おはよう」）。白天用「こんにちは」（注意结尾写作「は」），傍晚以后用「こんばんは」（结尾同样写作「は」），睡前或夜晚道别说「おやすみなさい」。「すみません」既可表示「对不起」，也可用于搭话时说「请问/打扰一下」；分别时常用礼貌的「さようなら」。",
                },
                {
                  kind: "vocab_table",
                  title: "日常高频寒暄与礼貌表达对照表",
                  items: [
                    { term: "おはようございます", reading: "ohayou gozaimasu", meaning: "早上好（对老师/长辈/正式场合）", audio_text: "おはようございます" },
                    { term: "こんにちは", reading: "konnichiwa", meaning: "你好（白天；结尾 は 读 wa）", audio_text: "こんにちは" },
                    { term: "こんばんは", reading: "konbanwa", meaning: "晚上好（结尾 は 读 wa）", audio_text: "こんばんは" },
                    { term: "おやすみなさい", reading: "oyasuminasai", meaning: "晚安", audio_text: "おやすみなさい" },
                    { term: "ありがとうございます", reading: "arigatou gozaimasu", meaning: "非常感谢", audio_text: "ありがとうございます" },
                    { term: "すみません", reading: "sumimasen", meaning: "对不起 / 不好意思 / 劳驾", audio_text: "すみません" },
                    { term: "さようなら", reading: "sayounara", meaning: "再见", audio_text: "さようなら" },
                  ],
                },
                {
                  kind: "dialogue",
                  title: "校园清晨情景对话",
                  lines: [
                    { speaker: "学生（李）", text: "先生、おはようございます。", reading: "せんせい、おはようございます。", translation: "老师，早上好。", audio_text: "先生、おはようございます。" },
                    { speaker: "老师（田中）", text: "おはようございます。元気ですか。", reading: "おはようございます。げんきですか。", translation: "早上好。身体好吗？", audio_text: "おはようございます。元気ですか。" },
                    { speaker: "学生（李）", text: "はい、ありがとうございます。", reading: "はい、ありがとうございます。", translation: "是的，谢谢您。", audio_text: "はい、ありがとうございます。" },
                  ],
                },
                {
                  kind: "summary",
                  title: "本节要点小结",
                  body: "记住问候语中的「は」虽然写成 は，但在「こんにちは」「こんばんは」里统一读作 wa。",
                },
              ],
              review_tasks: ["练习用「おはようございます」「ありがとうございます」跟读对话"],
              exercises: [
                {
                  id: "jp-u2-l1-ex1",
                  exercise_order: 1,
                  exercise_type: "single_choice",
                  difficulty: 1,
                  knowledge_id: "japanese:expression:greetings",
                  knowledge_label: "日常寒暄与礼貌表达",
                  prompt: "上午九点走进教室遇到老师，最得体的问候是哪一句？",
                  instruction: "选择最恰当的表达",
                  payload: {
                    options: [
                      { id: "a", text: "おはようございます" },
                      { id: "b", text: "こんばんは" },
                      { id: "c", text: "さようなら" },
                      { id: "d", text: "おやすみなさい" },
                    ],
                  },
                  answer_spec: { type: "single_choice", correct_option: "a" },
                  explanation: "上午面对老师或长辈应使用礼貌完整的「おはようございます」（早上好）。",
                  points: 10,
                },
                {
                  id: "jp-u2-l1-ex2",
                  exercise_order: 2,
                  exercise_type: "listening",
                  difficulty: 1,
                  knowledge_id: "japanese:expression:greetings",
                  knowledge_label: "日常寒暄与礼貌表达",
                  prompt: "听一段礼貌用语音频，选出其正确的中文含义：",
                  instruction: "听音频并选择含义",
                  payload: {
                    audio_text: "ありがとうございます",
                    audio_lang: "ja-JP",
                    options: [
                      { id: "a", text: "非常感谢" },
                      { id: "b", text: "晚上好" },
                      { id: "c", text: "不好意思 / 对不起" },
                      { id: "d", text: "再见" },
                    ],
                  },
                  answer_spec: { type: "single_choice", correct_option: "a" },
                  explanation: "音频为「ありがとうございます」，表示礼貌的「谢谢 / 非常感谢」。",
                  points: 10,
                },
                {
                  id: "jp-u2-l1-ex3",
                  exercise_order: 3,
                  exercise_type: "vocab_match",
                  difficulty: 1,
                  knowledge_id: "japanese:expression:greetings",
                  knowledge_label: "日常寒暄与礼貌表达",
                  prompt: "将寒暄表达与对应场景配对：",
                  instruction: "逐一完成匹配",
                  payload: {
                    left: [
                      { id: "l1", text: "こんにちは" },
                      { id: "l2", text: "こんばんは" },
                      { id: "l3", text: "すみません" },
                      { id: "l4", text: "さようなら" },
                    ],
                    right: [
                      { id: "r_bye", text: "再见" },
                      { id: "r_sorry", text: "不好意思 / 对不起" },
                      { id: "r_noon", text: "你好（白天）" },
                      { id: "r_eve", text: "晚上好" },
                    ],
                  },
                  answer_spec: {
                    type: "vocab_match",
                    pairs: { l1: "r_noon", l2: "r_eve", l3: "r_sorry", l4: "r_bye" },
                  },
                  explanation: "こんにちは＝白天你好，こんばんは＝晚上好，すみません＝抱歉/劳驾，さようなら＝再见。",
                  points: 15,
                },
                {
                  id: "jp-u2-l1-ex4",
                  exercise_order: 4,
                  exercise_type: "fill_blank",
                  difficulty: 2,
                  knowledge_id: "japanese:expression:greetings",
                  knowledge_label: "日常寒暄与礼貌表达",
                  prompt: "请用平假名写出向老师或长辈表达「非常感谢」的完整礼貌用语：",
                  instruction: "填入完整假名表达",
                  payload: { placeholder: "请输入平假名完整礼貌致谢用语" },
                  answer_spec: { type: "fill_blank", mode: "kana", accepted: ["ありがとうございます"] },
                  explanation: "「ありがとうございます」是日常最常用的敬体致谢表达。",
                  points: 10,
                },
              ],
            },
            {
              id: "jp-starter-u2-l2",
              lesson_order: 2,
              title: "第 4 课：「〜は〜です」与自我介绍",
              summary: "学习日语最核心的名词判断句结构、否定形式、疑问句以及简短自我介绍阅读。",
              objectives: [
                "掌握「名词1 は 名词2 です」句型（は 读作 wa）",
                "掌握否定「ではありません」与疑问助词「か」",
                "读懂包含姓名、身份与地点的简短自我介绍",
              ],
              prerequisite_lesson_id: "jp-starter-u2-l1",
              knowledge_ids: ["japanese:grammar:topic-wa", "japanese:vocabulary:watashi"],
              min_pass_accuracy: 0.6,
              estimated_minutes: 25,
              content_blocks: [
                {
                  kind: "explanation",
                  title: "主题助词 は 与判断句基本语序",
                  body: "「A は B です」表示「A 是 B」。助词「は」用于提示句子谈论的主题，虽然写法是 は，但作为助词时固定读作 wa。「です」用于礼貌肯定结句；否定形为「ではありません」（口语也常用「じゃありません」）；句尾加「か」即构成一般疑问句。",
                },
                {
                  kind: "vocab_table",
                  title: "例句与核心身份词",
                  items: [
                    { term: "私（わたし）", reading: "わたし (watashi)", meaning: "我", audio_text: "わたし" },
                    { term: "学生（がくせい）", reading: "がくせい (gakusei)", meaning: "学生", audio_text: "がくせい" },
                    { term: "先生（せんせい）", reading: "せんせい (sensei)", meaning: "老师", audio_text: "せんせい" },
                    { term: "東京（とうきょう）", reading: "とうきょう (toukyou)", meaning: "东京", audio_text: "とうきょう" },
                    { term: "はじめまして", reading: "hajimemashite", meaning: "初次见面", audio_text: "はじめまして" },
                    { term: "どうぞよろしくお願いします", reading: "douzo yoroshiku onegaishimasu", meaning: "请多关照", audio_text: "どうぞよろしくお願いします" },
                    { term: "私は学生です。", reading: "わたしはがくせいです。", meaning: "我是学生。", audio_text: "私は学生です。" },
                    { term: "先生ではありません。", reading: "せんせいではありません。", meaning: "（我）不是老师。", audio_text: "先生ではありません。" },
                  ],
                },
                {
                  kind: "summary",
                  title: "本节要点小结",
                  body: "日语句子通常把谓语「です / ではありません」放在句尾；助词「は」紧跟在主题名词之后，读音是 wa。",
                },
              ],
              review_tasks: ["用「私は＿＿です」套写自己的姓名或身份句子"],
              exercises: [
                {
                  id: "jp-u2-l2-ex1",
                  exercise_order: 1,
                  exercise_type: "grammar",
                  difficulty: 1,
                  knowledge_id: "japanese:grammar:topic-wa",
                  knowledge_label: "主题助词 は",
                  prompt: "填入提示句子主题的助词：私___学生です。（我是学生。）",
                  instruction: "填入一个假名助词",
                  payload: { placeholder: "填入助词" },
                  answer_spec: { type: "fill_blank", mode: "kana", accepted: ["は"] },
                  explanation: "主题助词写作「は」，读作 wa，用来提示话题「私（我）」。",
                  points: 10,
                },
                {
                  id: "jp-u2-l2-ex2",
                  exercise_order: 2,
                  exercise_type: "sentence_order",
                  difficulty: 2,
                  knowledge_id: "japanese:grammar:topic-wa",
                  knowledge_label: "主题助词 は",
                  prompt: "将词块按正确日语语序排列，组成「我是学生。」：",
                  instruction: "按顺序点击或调整词块位置",
                  payload: {
                    tiles: [
                      { id: "t3", text: "学生" },
                      { id: "t1", text: "私" },
                      { id: "t4", text: "です" },
                      { id: "t2", text: "は" },
                    ],
                  },
                  answer_spec: { type: "sentence_order", expected_ids: ["t1", "t2", "t3", "t4"] },
                  explanation: "正确语序为：私（主题）＋ は（助词）＋ 学生（名词）＋ です（结句）→「私は学生です」。",
                  points: 15,
                },
                {
                  id: "jp-u2-l2-ex3",
                  exercise_order: 3,
                  exercise_type: "single_choice",
                  difficulty: 2,
                  knowledge_id: "japanese:grammar:topic-wa",
                  knowledge_label: "主题助词 は",
                  prompt: "「田中さんは先生です。」的礼貌否定形式是哪一项？",
                  instruction: "选出正确的否定句",
                  payload: {
                    options: [
                      { id: "a", text: "田中さんは先生ではありません。" },
                      { id: "b", text: "田中さんは先生ですか。" },
                      { id: "c", text: "田中さんは先生をです。" },
                      { id: "d", text: "田中さんは先生ます。" },
                    ],
                  },
                  answer_spec: { type: "single_choice", correct_option: "a" },
                  explanation: "名词句「〜です」的正式礼貌否定式为「〜ではありません」。",
                  points: 10,
                },
                {
                  id: "jp-u2-l2-ex4",
                  exercise_order: 4,
                  exercise_type: "reading",
                  difficulty: 2,
                  knowledge_id: "japanese:vocabulary:watashi",
                  knowledge_label: "自我介绍阅读",
                  prompt: "阅读下方短文并回答问题：佐藤（さとう）目前的身份和所在城市是什么？",
                  instruction: "根据短文内容选择答案",
                  payload: {
                    passage: "はじめまして。佐藤（さとう）です。私は東京（とうきょう）の学生です。田中さんは私の先生です。どうぞよろしくお願いします。",
                    passage_translation: "初次见面，我姓佐藤。我是东京的学生。田中先生/女士是我的老师。请多关照。",
                    options: [
                      { id: "a", text: "东京的学生" },
                      { id: "b", text: "东京的老师" },
                      { id: "c", text: "大阪的医生" },
                      { id: "d", text: "老师的名字叫佐藤" },
                    ],
                  },
                  answer_spec: { type: "single_choice", correct_option: "a" },
                  explanation: "文中明确写道「私は東京の学生です」（我是东京的学生），而田中才是老师。",
                  points: 15,
                },
              ],
            },
          ],
        },
        {
          id: "jp-starter-u3",
          unit_order: 3,
          title: "第三单元：事物指代与基础词汇拓展",
          summary: "掌握指示代词「これ・それ・あれ」与连体词「この・その・あの」，并学会用助词「の」连接名词。",
          objectives: ["区分独立指代的 これ 与修饰名词的 この", "使用助词 の 表示所属与属性"],
          estimated_minutes: 35,
          lessons: [
            {
              id: "jp-starter-u3-l1",
              lesson_order: 1,
              title: "第 5 课：指示代词与所属助词「の」",
              summary: "学习谈论身边的物品、询问归属及表达「我的书」「日语词典」。",
              objectives: [
                "区分 これ（这个）/ それ（那个）/ あれ（那个较远）与 この/その/あの＋名词",
                "掌握助词「の」在名词之间的连接作用",
              ],
              prerequisite_lesson_id: "jp-starter-u2-l2",
              knowledge_ids: ["japanese:grammar:kore-kono", "japanese:vocabulary:denwa"],
              min_pass_accuracy: 0.6,
              estimated_minutes: 20,
              content_blocks: [
                {
                  kind: "explanation",
                  title: "これ系与この系的语法区别",
                  body: "「これ / それ / あれ」本身就是完整名词，后面直接接助词「は」，不能直接加其他名词（说「これは本です」，不能说「これ本です」）。「この / その / あの」后面必须紧跟一个名词，例如「この本は私のです」（这本书是我的）。助词「の」连接两个名词，表示所属、性质或范围，如「日本語の本（日语书）」「私の時計（我的手表）」。",
                },
                {
                  kind: "vocab_table",
                  title: "随身物品常用词",
                  items: [
                    { term: "本（ほん）", reading: "ほん (hon)", meaning: "书", audio_text: "ほん" },
                    { term: "電話（でんわ）", reading: "でんわ (denwa)", meaning: "电话", audio_text: "でんわ" },
                    { term: "時計（とけい）", reading: "とけい (tokei)", meaning: "手表 / 时钟", audio_text: "とけい" },
                    { term: "かばん", reading: "かばん (kaban)", meaning: "包 / 书包", audio_text: "かばん" },
                    { term: "それは日本語の本です。", reading: "それはにほんごのほんです。", meaning: "那是日语书。", audio_text: "それは日本語の本です。" },
                  ],
                },
                {
                  kind: "summary",
                  title: "本节要点小结",
                  body: "看到空格后面直接有名词（如 ___本），选「この / その / あの」；空格后直接接「は」，选「これ / それ / あれ」。",
                },
              ],
              review_tasks: ["区分「これは本です」与「この本は私のです」"],
              exercises: [
                {
                  id: "jp-u3-l1-ex1",
                  exercise_order: 1,
                  exercise_type: "grammar",
                  difficulty: 2,
                  knowledge_id: "japanese:grammar:kore-kono",
                  knowledge_label: "指示代词与助词 の",
                  prompt: "填入合适的指示词修饰后面的名词：___本は私のです。（这本书是我的。）",
                  instruction: "选择正确的指示词",
                  payload: {
                    options: [
                      { id: "a", text: "この" },
                      { id: "b", text: "これ" },
                      { id: "c", text: "それ" },
                      { id: "d", text: "あれ" },
                    ],
                  },
                  answer_spec: { type: "single_choice", correct_option: "a" },
                  explanation: "空格后面直接跟着名词「本」，必须使用连体词「この」（这个……），而不能用「これ」。",
                  points: 10,
                },
                {
                  id: "jp-u3-l1-ex2",
                  exercise_order: 2,
                  exercise_type: "sentence_order",
                  difficulty: 2,
                  knowledge_id: "japanese:grammar:kore-kono",
                  knowledge_label: "指示代词与助词 の",
                  prompt: "排列词块，表达「这是我的书。」：",
                  instruction: "排出正确的日语语序",
                  payload: {
                    tiles: [
                      { id: "t4", text: "の" },
                      { id: "t1", text: "これ" },
                      { id: "t6", text: "です" },
                      { id: "t3", text: "私" },
                      { id: "t2", text: "は" },
                      { id: "t5", text: "本" },
                    ],
                  },
                  answer_spec: { type: "sentence_order", expected_ids: ["t1", "t2", "t3", "t4", "t5", "t6"] },
                  explanation: "「これは私の本です」：これ（这个）＋ は ＋ 私（我）＋ の ＋ 本（书）＋ です。",
                  points: 15,
                },
                {
                  id: "jp-u3-l1-ex3",
                  exercise_order: 3,
                  exercise_type: "vocab_match",
                  difficulty: 1,
                  knowledge_id: "japanese:vocabulary:denwa",
                  knowledge_label: "日常物品词汇",
                  prompt: "将日语汉字词与中文意思配对：",
                  instruction: "完成所有配对",
                  payload: {
                    left: [
                      { id: "l1", text: "本（ほん）" },
                      { id: "l2", text: "電話（でんわ）" },
                      { id: "l3", text: "時計（とけい）" },
                      { id: "l4", text: "かばん" },
                    ],
                    right: [
                      { id: "r_bag", text: "包 / 书包" },
                      { id: "r_watch", text: "手表 / 时钟" },
                      { id: "r_book", text: "书" },
                      { id: "r_phone", text: "电话" },
                    ],
                  },
                  answer_spec: {
                    type: "vocab_match",
                    pairs: { l1: "r_book", l2: "r_phone", l3: "r_watch", l4: "r_bag" },
                  },
                  explanation: "本＝书，電話＝电话，時計＝手表/时钟，かばん＝包。",
                  points: 15,
                },
                {
                  id: "jp-u3-l1-ex4",
                  exercise_order: 4,
                  exercise_type: "listening",
                  difficulty: 2,
                  knowledge_id: "japanese:grammar:kore-kono",
                  knowledge_label: "指示代词与助词 の",
                  prompt: "听音频句子，判断说话人指代的是什么物品：",
                  instruction: "听音频选择正确选项",
                  payload: {
                    audio_text: "それは日本語の本です。",
                    audio_lang: "ja-JP",
                    options: [
                      { id: "a", text: "日语书" },
                      { id: "b", text: "英语词典" },
                      { id: "c", text: "黑色的手表" },
                      { id: "d", text: "老师的电话" },
                    ],
                  },
                  answer_spec: { type: "single_choice", correct_option: "a" },
                  explanation: "句子为「それは日本語の本です」（那是日语书）。",
                  points: 10,
                },
              ],
            },
            {
              id: "jp-starter-u3-l2",
              lesson_order: 2,
              title: "第 6 课：阶段复习与短文理解",
              summary: "综合复习前五课假名读音、词汇与助词 の/は/です，并完成情景短文阅读。",
              objectives: [
                "综合辨认并写出核心汉字词假名读音（如 電話→でんわ）",
                "从短文中提取人物归属与物品信息",
              ],
              prerequisite_lesson_id: "jp-starter-u3-l1",
              knowledge_ids: ["japanese:vocabulary:denwa", "japanese:grammar:kore-kono"],
              min_pass_accuracy: 0.6,
              estimated_minutes: 15,
              content_blocks: [
                {
                  kind: "explanation",
                  title: "前半程阶段语法清单",
                  body: "到目前为止，你已经掌握了：1）主题「〜は〜」；2）归属/修饰「名詞1 の 名詞2」；3）礼貌判断「〜です / 〜ではありません / 〜ですか」；4）指示词「これ・それ・あれ / この・その・あの」。接下来通过阅读和综合练习巩固这些结构。",
                },
                {
                  kind: "dialogue",
                  title: "情景短文：铃木的书包",
                  lines: [
                    { speaker: "短文", text: "これは鈴木さんのかばんです。", reading: "これはすずきさんのかばんです。", translation: "这是铃木的包。", audio_text: "これは鈴木さんのかばんです。" },
                    { speaker: "短文", text: "かばんの中に新しい本と時計があります。", reading: "かばんのなかにあたらしいほんととけいがあります。", translation: "包里面有新书和手表。", audio_text: "かばんの中に新しい本と時計があります。" },
                    { speaker: "短文", text: "本は日本語の本です。", reading: "ほんはにほんごのほんです。", translation: "书是日语书。", audio_text: "本は日本語の本です。" },
                  ],
                },
                {
                  kind: "vocab_table",
                  title: "第 6 课阶段核心词汇表",
                  items: [
                    { term: "鈴木（すずき）", reading: "すずき (suzuki)", meaning: "铃木（常见姓氏）", audio_text: "すずき" },
                    { term: "中（なか）", reading: "なか (naka)", meaning: "里面 / 内部", audio_text: "なか" },
                    { term: "新しい（あたらしい）", reading: "あたらしい (atarashii)", meaning: "新的", audio_text: "あたらしい" },
                    { term: "あります", reading: "arimasu", meaning: "有（用于无生命物品）", audio_text: "あります" },
                    { term: "高い（たかい）", reading: "たかい (takai)", meaning: "高的 / 贵的", audio_text: "たかい" },
                  ],
                },
                {
                  kind: "summary",
                  title: "本节要点小结",
                  body: "阅读时先抓「〜は」定位主角，再看「〜の〜」厘清修饰关系，最后看句尾「です / あります」确认肯定或否定。",
                },
              ],
              review_tasks: ["默写 電話、時計、新しい 的读音"],
              exercises: [
                {
                  id: "jp-u3-l2-ex1",
                  exercise_order: 1,
                  exercise_type: "reading",
                  difficulty: 2,
                  knowledge_id: "japanese:grammar:kore-kono",
                  knowledge_label: "指示代词与助词 の",
                  prompt: "阅读下方短文，选出包里面装有什么物品：",
                  instruction: "根据短文作答",
                  payload: {
                    passage: "これは鈴木（すずき）さんのかばんです。かばんの中に新しい本と時計（とけい）があります。本は日本語の本です。",
                    options: [
                      { id: "a", text: "新书和手表" },
                      { id: "b", text: "旧电话和雨伞" },
                      { id: "c", text: "苹果和牛奶" },
                      { id: "d", text: "邮票和铅笔" },
                    ],
                  },
                  answer_spec: { type: "single_choice", correct_option: "a" },
                  explanation: "文中提到「新しい本と時計があります」（有新书和手表）。",
                  points: 15,
                },
                {
                  id: "jp-u3-l2-ex2",
                  exercise_order: 2,
                  exercise_type: "multi_choice",
                  difficulty: 2,
                  knowledge_id: "japanese:grammar:kore-kono",
                  knowledge_label: "指示代词与助词 の",
                  prompt: "以下哪些句子正确使用了助词「の」来表示所属或修饰关系？（多选）",
                  instruction: "选出所有语法正确的句子",
                  payload: {
                    options: [
                      { id: "a", text: "これは私の時計です。" },
                      { id: "b", text: "それは日本の本です。" },
                      { id: "c", text: "私はの学生です。" },
                      { id: "d", text: "これの本は高いです。" },
                    ],
                  },
                  answer_spec: { type: "multi_choice", correct_options: ["a", "b"] },
                  explanation: "「の」连接两个名词（私の時計、日本の本）。不能跟在助词 は 后面（c 错），也不能接在 これ 后面（d 应为 この本）。",
                  points: 15,
                },
                {
                  id: "jp-u3-l2-ex3",
                  exercise_order: 3,
                  exercise_type: "fill_blank",
                  difficulty: 2,
                  knowledge_id: "japanese:vocabulary:denwa",
                  knowledge_label: "日常物品词汇",
                  prompt: "请写出汉字词「電話」的平假名读音：",
                  instruction: "填入平假名",
                  payload: { placeholder: "请输入「電話」的平假名读音" },
                  answer_spec: { type: "fill_blank", mode: "kana", accepted: ["でんわ"] },
                  explanation: "電＝でん、話＝わ，合起来读作「でんわ」。",
                  points: 10,
                },
                {
                  id: "jp-u3-l2-ex4",
                  exercise_order: 4,
                  exercise_type: "grammar",
                  difficulty: 2,
                  knowledge_id: "japanese:grammar:topic-wa",
                  knowledge_label: "主题助词 は",
                  prompt: "补全礼貌疑问句：あれは先生のかばん___か。（那是老师的包吗？）",
                  instruction: "填入礼貌结句词",
                  payload: { placeholder: "填入两个假名" },
                  answer_spec: { type: "fill_blank", mode: "kana", accepted: ["です"] },
                  explanation: "名词疑问句礼貌体在「です」后加「か」，即「〜ですか」。",
                  points: 10,
                },
              ],
            },
          ],
        },
        {
          id: "jp-starter-u4",
          unit_order: 4,
          title: "第四单元：基础动词、场所表达与课程总结",
          summary: "学习日常动词「〜ます」形、直接宾语助词「を」与动作场所助词「で」，完成完整入门阅读与结业总结。",
          objectives: ["掌握动词ます形与宾语助词 を", "区分动作发生场所 で 与存在场所 に"],
          estimated_minutes: 40,
          lessons: [
            {
              id: "jp-starter-u4-l1",
              lesson_order: 1,
              title: "第 7 课：动词ます形与宾语助词「を」",
              summary: "从静态名词句迈向动作表达：吃、喝、读、听、看，并用「を」标记动作对象。",
              objectives: [
                "掌握 食べます、飲みます、読みます、聞きます、見ます 等基础动词",
                "正确使用助词「を」（读作 o）连接宾语与动词",
              ],
              prerequisite_lesson_id: "jp-starter-u3-l2",
              knowledge_ids: ["japanese:grammar:object-wo", "japanese:vocabulary:taberu"],
              min_pass_accuracy: 0.6,
              estimated_minutes: 20,
              content_blocks: [
                {
                  kind: "explanation",
                  title: "宾语助词 を 与 SOV 基本语序",
                  body: "汉语习惯「主语 + 动词 + 宾语」（我喝水），而日语习惯「主语 は 宾语 を 动词ます」（私は水を飲みます）。助词「を」仅用于语法宾语，在现代日语中读作 o，不读作 wo。礼貌体肯定结尾为「〜ます」，否定为「〜ません」，过去肯定为「〜ました」。",
                },
                {
                  kind: "vocab_table",
                  title: "高频生活动作词汇",
                  items: [
                    { term: "食べます（たべます）", reading: "たべます (tabemasu)", meaning: "吃（原形：食べる）", audio_text: "ご飯を食べます。" },
                    { term: "飲みます（のみます）", reading: "のみます (nomimasu)", meaning: "喝（原形：飲む）", audio_text: "水を飲みます。" },
                    { term: "読みます（よみます）", reading: "よみます (yomimasu)", meaning: "读（原形：読む）", audio_text: "本を読みます。" },
                    { term: "聞きます（ききます）", reading: "ききます (kikimasu)", meaning: "听（原形：聞く）", audio_text: "音楽を聞きます。" },
                    { term: "見ます（みます）", reading: "みます (mimasu)", meaning: "看（原形：見る）", audio_text: "テレビを見ます。" },
                    { term: "ご飯（ごはん）", reading: "ごはん (gohan)", meaning: "米饭 / 餐食", audio_text: "ごはん" },
                    { term: "音楽（おんがく）", reading: "おんがく (ongaku)", meaning: "音乐", audio_text: "おんがく" },
                    { term: "毎日（まいにち）", reading: "まいにち (mainichi)", meaning: "每天", audio_text: "まいにち" },
                  ],
                },
                {
                  kind: "summary",
                  title: "本节要点小结",
                  body: "动词永远放在句子末尾；在动作对象（饭、水、书、音乐）后面加上助词「を」。",
                },
              ],
              review_tasks: ["说出三个「名词 + を + 动词ます」的日常句子"],
              exercises: [
                {
                  id: "jp-u4-l1-ex1",
                  exercise_order: 1,
                  exercise_type: "grammar",
                  difficulty: 1,
                  knowledge_id: "japanese:grammar:object-wo",
                  knowledge_label: "宾语助词 を",
                  prompt: "填入标记动作直接对象的助词：朝、水___飲みます。（早上喝水。）",
                  instruction: "填入一个假名助词",
                  payload: { placeholder: "填入助词" },
                  answer_spec: { type: "fill_blank", mode: "kana", accepted: ["を"] },
                  explanation: "「を」用来标记他动词（飲みます、食べます、読みます等）的直接宾语。",
                  points: 10,
                },
                {
                  id: "jp-u4-l1-ex2",
                  exercise_order: 2,
                  exercise_type: "sentence_order",
                  difficulty: 2,
                  knowledge_id: "japanese:grammar:object-wo",
                  knowledge_label: "宾语助词 を",
                  prompt: "排列词块，表达「我读书。」：",
                  instruction: "排出正确的日语语序",
                  payload: {
                    tiles: [
                      { id: "t3", text: "本" },
                      { id: "t5", text: "読みます" },
                      { id: "t1", text: "私" },
                      { id: "t4", text: "を" },
                      { id: "t2", text: "は" },
                    ],
                  },
                  answer_spec: { type: "sentence_order", expected_ids: ["t1", "t2", "t3", "t4", "t5"] },
                  explanation: "日语语序为「私は ＋ 本 ＋ を ＋ 読みます」。",
                  points: 15,
                },
                {
                  id: "jp-u4-l1-ex3",
                  exercise_order: 3,
                  exercise_type: "vocab_match",
                  difficulty: 1,
                  knowledge_id: "japanese:vocabulary:taberu",
                  knowledge_label: "常用动作动词",
                  prompt: "将基础动词ます形与中文释义配对：",
                  instruction: "完成所有配对",
                  payload: {
                    left: [
                      { id: "l1", text: "食べます" },
                      { id: "l2", text: "飲みます" },
                      { id: "l3", text: "読みます" },
                      { id: "l4", text: "聞きます" },
                    ],
                    right: [
                      { id: "r_listen", text: "听" },
                      { id: "r_read", text: "读" },
                      { id: "r_drink", text: "喝" },
                      { id: "r_eat", text: "吃" },
                    ],
                  },
                  answer_spec: {
                    type: "vocab_match",
                    pairs: { l1: "r_eat", l2: "r_drink", l3: "r_read", l4: "r_listen" },
                  },
                  explanation: "食べます（吃）、飲みます（喝）、読みます（读）、聞きます（听）。",
                  points: 15,
                },
                {
                  id: "jp-u4-l1-ex4",
                  exercise_order: 4,
                  exercise_type: "listening",
                  difficulty: 2,
                  knowledge_id: "japanese:vocabulary:taberu",
                  knowledge_label: "常用动作动词",
                  prompt: "听音频句子，选出说话人每天做的事情：",
                  instruction: "听音频并选择正确答案",
                  payload: {
                    audio_text: "毎日、音楽を聞きます。",
                    audio_lang: "ja-JP",
                    options: [
                      { id: "a", text: "每天听音乐" },
                      { id: "b", text: "每天在图书馆看书" },
                      { id: "c", text: "每天吃水果" },
                      { id: "d", text: "每天去学校" },
                    ],
                  },
                  answer_spec: { type: "single_choice", correct_option: "a" },
                  explanation: "音频为「毎日、音楽を聞きます」（每天听音乐）。",
                  points: 10,
                },
              ],
            },
            {
              id: "jp-starter-u4-l2",
              lesson_order: 2,
              title: "第 8 课：动作场所「で」与入门结业综合练习",
              summary: "掌握动作场所助词「で」，通过周末日记阅读检验全课程学习成果。",
              objectives: [
                "理解「场所 + で + 动作动词」与「に」的基本区别",
                "综合运用全课程假名、词汇与助词读懂短文并完成造句",
              ],
              prerequisite_lesson_id: "jp-starter-u4-l1",
              knowledge_ids: ["japanese:grammar:place-de", "japanese:grammar:object-wo"],
              min_pass_accuracy: 0.6,
              estimated_minutes: 20,
              content_blocks: [
                {
                  kind: "explanation",
                  title: "动作场所「で」vs 存在/移动目的地「に / へ」",
                  body: "在某个地点发生具体动作（学习、吃饭、看书）时，地点后面用「で」，例如「図書館で勉強します（在图书馆学习）」「家でご飯を食べます（在家吃饭）」。而表示人或物在某处（います / あります）或移动到某处时，则常用「に」或「へ」（例：図書館へ行きます）。",
                },
                {
                  kind: "vocab_table",
                  title: "第 8 课场所、时间与动作日记高频词",
                  items: [
                    { term: "図書館（としょかん）", reading: "としょかん (toshokan)", meaning: "图书馆", audio_text: "としょかん" },
                    { term: "勉強します（べんきょうします）", reading: "べんきょうします (benkyou shimasu)", meaning: "学习", audio_text: "べんきょうします" },
                    { term: "日曜日（にちようび）", reading: "にちようび (nichiyoubi)", meaning: "星期天", audio_text: "にちようび" },
                    { term: "家（いえ）", reading: "いえ (ie)", meaning: "家", audio_text: "いえ" },
                    { term: "友達（ともだち）", reading: "ともだち (tomodachi)", meaning: "朋友", audio_text: "ともだち" },
                    { term: "行きます / 行きました", reading: "いきます / いきました", meaning: "去 / 去了", audio_text: "行きます" },
                  ],
                },
                {
                  kind: "summary",
                  title: "课程结业总结与后续学习建议",
                  body: "恭喜你学完《日语零基础系统入门课程》全部 4 个单元 8 节内容！你已建立五十音拼读、寒暄自我介绍、事物指代及基础动词句型框架。建议接着在「错题本」中消灭易错词条，并按学习计划定期完成到期复习任务，为进入系统 N5 进阶学习打好基础。",
                },
              ],
              review_tasks: [
                "在错题本回顾本课程做错的助词与假名题目",
                "查看知识点掌握度面板，优先复习分数低于 60 的薄弱项",
              ],
              exercises: [
                {
                  id: "jp-u4-l2-ex1",
                  exercise_order: 1,
                  exercise_type: "grammar",
                  difficulty: 2,
                  knowledge_id: "japanese:grammar:place-de",
                  knowledge_label: "动作场所助词 で",
                  prompt: "填入表示动作发生场所的助词：図書館___日本語を勉強します。（在图书馆学习日语。）",
                  instruction: "选择正确的助词",
                  payload: {
                    options: [
                      { id: "a", text: "で" },
                      { id: "b", text: "を" },
                      { id: "c", text: "の" },
                      { id: "d", text: "か" },
                    ],
                  },
                  answer_spec: { type: "single_choice", correct_option: "a" },
                  explanation: "「勉強します（学习）」是在「図書館」发生的动作，因此动作场所使用助词「で」。",
                  points: 10,
                },
                {
                  id: "jp-u4-l2-ex2",
                  exercise_order: 2,
                  exercise_type: "reading",
                  difficulty: 3,
                  knowledge_id: "japanese:grammar:place-de",
                  knowledge_label: "动作场所助词 で",
                  prompt: "阅读下方日记短文：作者在哪里读了两小时日语书？",
                  instruction: "根据短文内容选择答案",
                  payload: {
                    passage: "日曜日（にちようび）、私は図書館（としょかん）へ行きました。図書館で二時間、日本語の本を読みました。それから、家で友達とご飯を食べました。",
                    passage_translation: "星期天我去了图书馆。在图书馆读了两小时日语书。之后，在家和朋友一起吃了饭。",
                    options: [
                      { id: "a", text: "图书馆（図書館）" },
                      { id: "b", text: "家里（家）" },
                      { id: "c", text: "学校教室" },
                      { id: "d", text: "车站" },
                    ],
                  },
                  answer_spec: { type: "single_choice", correct_option: "a" },
                  explanation: "第二句明确提到「図書館で二時間、日本語の本を読みました」（在图书馆读了两小时日语书）。",
                  points: 15,
                },
                {
                  id: "jp-u4-l2-ex3",
                  exercise_order: 3,
                  exercise_type: "multi_choice",
                  difficulty: 2,
                  knowledge_id: "japanese:grammar:place-de",
                  knowledge_label: "动作场所助词 で",
                  prompt: "以下哪些句子语法与助词搭配自然正确？（多选）",
                  instruction: "选出所有正确的句子",
                  payload: {
                    options: [
                      { id: "a", text: "家でご飯を食べます。" },
                      { id: "b", text: "音楽を聞きます。" },
                      { id: "c", text: "水を読みます。" },
                      { id: "d", text: "学校を勉強します。" },
                    ],
                  },
                  answer_spec: { type: "multi_choice", correct_options: ["a", "b"] },
                  explanation: "「家でご飯を食べます（在家吃饭）」「音楽を聞きます（听音乐）」自然正确。c 语义矛盾（不能读水），d 场所应使用「で」而不是「を」。",
                  points: 15,
                },
                {
                  id: "jp-u4-l2-ex4",
                  exercise_order: 4,
                  exercise_type: "sentence_order",
                  difficulty: 2,
                  knowledge_id: "japanese:grammar:place-de",
                  knowledge_label: "动作场所助词 で",
                  prompt: "排列词块，表达「在学校学习。」：",
                  instruction: "排出正确的日语语序",
                  payload: {
                    tiles: [
                      { id: "t3", text: "勉強" },
                      { id: "t1", text: "学校" },
                      { id: "t4", text: "します" },
                      { id: "t2", text: "で" },
                    ],
                  },
                  answer_spec: { type: "sentence_order", expected_ids: ["t1", "t2", "t3", "t4"] },
                  explanation: "正确语序为「学校 ＋ で ＋ 勉強 ＋ します」（在学校学习）。",
                  points: 15,
                },
              ],
            },
          ],
        },
      ],
    },
  ],
});

function assertSafeString(value, field, maxLen = 2000, { required = true } = {}) {
  if (value === undefined || value === null) {
    if (required) throw new CurriculumError(`内容包字段 ${field} 不能为空`, 400, "curriculum_pack_invalid");
    return "";
  }
  if (typeof value !== "string") {
    throw new CurriculumError(`内容包字段 ${field} 必须是字符串`, 400, "curriculum_pack_invalid");
  }
  const trimmed = value.trim();
  if (required && !trimmed) {
    throw new CurriculumError(`内容包字段 ${field} 不能为空`, 400, "curriculum_pack_invalid");
  }
  if (trimmed.length > maxLen) {
    throw new CurriculumError(`内容包字段 ${field} 超出长度限制 (${maxLen})`, 400, "curriculum_pack_invalid");
  }
  if (UNSAFE_MARKUP_RE.test(trimmed)) {
    throw new CurriculumError(`内容包字段 ${field} 包含潜在危险脚本特征，已拒绝导入`, 400, "curriculum_pack_unsafe_content");
  }
  return trimmed;
}

function assertSafeId(value, field) {
  const s = assertSafeString(value, field, 80);
  if (!SAFE_ID_RE.test(s)) {
    throw new CurriculumError(`内容包标识 ${field} 格式无效: ${s}`, 400, "curriculum_pack_invalid");
  }
  return s;
}

export async function computePackDigest(pack) {
  return sha256Hex(JSON.stringify(pack));
}

export async function validateContentPack(rawPack) {
  if (!rawPack || typeof rawPack !== "object" || Array.isArray(rawPack)) {
    throw new CurriculumError("内容包必须为 JSON 对象", 400, "curriculum_pack_invalid");
  }
  const serialized = JSON.stringify(rawPack);
  if (serialized.length > 512 * 1024) {
    throw new CurriculumError("单个课程内容包大小不能超过 512 KB", 413, "curriculum_pack_too_large");
  }
  if (Number(rawPack.schema_version) !== TASK49_PACK_SCHEMA_VERSION) {
    throw new CurriculumError("不支持的课程内容包 schema_version", 400, "curriculum_pack_invalid");
  }
  const id = assertSafeId(rawPack.id, "id");
  const packKey = assertSafeId(rawPack.pack_key, "pack_key");
  const version = assertSafeString(rawPack.version, "version", 32);
  if (!/^\d+\.\d+\.\d+(?:-[a-z0-9.]+)?$/i.test(version)) {
    throw new CurriculumError("内容包 version 需符合语义化版本格式（如 1.0.0）", 400, "curriculum_pack_invalid");
  }
  const versionNum = Number(rawPack.version_num);
  if (!Number.isSafeInteger(versionNum) || versionNum < 1) {
    throw new CurriculumError("内容包 version_num 必须是正整数", 400, "curriculum_pack_invalid");
  }
  const language = assertSafeString(rawPack.language, "language", 24);
  if (!["japanese", "english"].includes(language)) {
    throw new CurriculumError("内容包 language 仅支持 japanese 或 english", 400, "curriculum_pack_invalid");
  }
  const levelCode = assertSafeString(rawPack.level_code, "level_code", 32);
  const packTaxonomy = TAXONOMY_BY_CODE.get(levelCode);
  if (!packTaxonomy || packTaxonomy.language !== language) {
    throw new CurriculumError(`内容包 level_code 与语言不匹配或不在分类体系内: ${levelCode}`, 400, "curriculum_pack_invalid");
  }
  const title = assertSafeString(rawPack.title, "title", 140);
  const author = assertSafeString(rawPack.author, "author", 120);
  const provider = assertSafeString(rawPack.provider, "provider", 120);
  const sourceUrl = assertSafeString(rawPack.source_url ?? "", "source_url", 300, { required: false });
  if (sourceUrl && !/^https?:\/\//i.test(sourceUrl)) {
    throw new CurriculumError("source_url 必须使用 http:// 或 https://", 400, "curriculum_pack_invalid");
  }
  const licenseType = assertSafeString(rawPack.license_type, "license_type", 140);
  const licenseNotice = assertSafeString(rawPack.license_notice, "license_notice", 600);
  const redistributionNotes = assertSafeString(rawPack.redistribution_notes ?? "", "redistribution_notes", 400, { required: false });
  const publishedAt = assertSafeString(rawPack.published_at || new Date().toISOString(), "published_at", 48);

  if (!Array.isArray(rawPack.courses) || rawPack.courses.length === 0 || rawPack.courses.length > 20) {
    throw new CurriculumError("内容包至少需包含 1 门课程（最多 20 门）", 400, "curriculum_pack_invalid");
  }

  const seenCourses = new Set();
  const seenUnits = new Set();
  const seenLessons = new Set();
  const seenExercises = new Set();

  for (const course of rawPack.courses) {
    const cid = assertSafeId(course?.id, "course.id");
    if (seenCourses.has(cid)) throw new CurriculumError(`课程 ID 重复: ${cid}`, 400, "curriculum_pack_invalid");
    seenCourses.add(cid);
    const cLang = assertSafeString(course?.language || language, "course.language", 24);
    if (!["japanese", "english"].includes(cLang)) {
      throw new CurriculumError("课程语言无效", 400, "curriculum_pack_invalid");
    }
    assertSafeString(course?.category || "foundations", "course.category", 40);
    const cLevelCode = assertSafeString(course?.level_code || levelCode, "course.level_code", 32);
    const courseTaxonomy = TAXONOMY_BY_CODE.get(cLevelCode);
    if (!courseTaxonomy || courseTaxonomy.language !== cLang) {
      throw new CurriculumError(`课程 ${cid} 的 level_code 无效或与语言不匹配: ${cLevelCode}`, 400, "curriculum_pack_invalid");
    }
    assertSafeString(course?.level_label || courseTaxonomy.label, "course.level_label", 60);
    assertSafeString(course?.title, "course.title", 140);
    assertSafeString(course?.description, "course.description", 1200);
    assertSafeString(course?.target_audience, "course.target_audience", 400);
    if (!Array.isArray(course?.objectives) || !course.objectives.length) {
      throw new CurriculumError(`课程 ${cid} 缺少学习目标 objectives`, 400, "curriculum_pack_invalid");
    }
    for (const obj of course.objectives) assertSafeString(obj, "course.objective", 240);
    if (!Array.isArray(course?.units) || !course.units.length) {
      throw new CurriculumError(`课程 ${cid} 至少需包含 1 个单元`, 400, "curriculum_pack_invalid");
    }

    for (const unit of course.units) {
      const uid = assertSafeId(unit?.id, "unit.id");
      if (seenUnits.has(uid)) throw new CurriculumError(`单元 ID 重复: ${uid}`, 400, "curriculum_pack_invalid");
      seenUnits.add(uid);
      assertSafeString(unit?.title, "unit.title", 140);
      assertSafeString(unit?.summary, "unit.summary", 500);
      if (!Array.isArray(unit?.lessons) || !unit.lessons.length) {
        throw new CurriculumError(`单元 ${uid} 至少需包含 1 个章节`, 400, "curriculum_pack_invalid");
      }

      for (const lesson of unit.lessons) {
        const lid = assertSafeId(lesson?.id, "lesson.id");
        if (seenLessons.has(lid)) throw new CurriculumError(`章节 ID 重复: ${lid}`, 400, "curriculum_pack_invalid");
        seenLessons.add(lid);
        assertSafeString(lesson?.title, "lesson.title", 140);
        assertSafeString(lesson?.summary, "lesson.summary", 600);
        if (!Array.isArray(lesson?.objectives) || !lesson.objectives.length) {
          throw new CurriculumError(`章节 ${lid} 缺少学习目标`, 400, "curriculum_pack_invalid");
        }
        for (const obj of lesson.objectives) assertSafeString(obj, "lesson.objective", 240);
        if (!Array.isArray(lesson?.content_blocks) || !lesson.content_blocks.length) {
          throw new CurriculumError(`章节 ${lid} 缺少学习内容 content_blocks`, 400, "curriculum_pack_invalid");
        }
        if (JSON.stringify(lesson.content_blocks).match(UNSAFE_MARKUP_RE)) {
          throw new CurriculumError(`章节 ${lid} 包含不安全脚本内容`, 400, "curriculum_pack_unsafe_content");
        }
        if (!Array.isArray(lesson?.exercises) || !lesson.exercises.length) {
          throw new CurriculumError(`章节 ${lid} 至少需包含 1 道练习题`, 400, "curriculum_pack_invalid");
        }

        for (const ex of lesson.exercises) {
          const eid = assertSafeId(ex?.id, "exercise.id");
          if (seenExercises.has(eid)) throw new CurriculumError(`练习题 ID 重复: ${eid}`, 400, "curriculum_pack_invalid");
          seenExercises.add(eid);
          if (!TASK49_EXERCISE_TYPES.includes(ex?.exercise_type)) {
            throw new CurriculumError(`不支持的练习题型: ${ex?.exercise_type}`, 400, "curriculum_pack_invalid");
          }
          assertSafeString(ex?.knowledge_id, "exercise.knowledge_id", 120);
          assertSafeString(ex?.knowledge_label, "exercise.knowledge_label", 120);
          assertSafeString(ex?.prompt, "exercise.prompt", 600);
          assertSafeString(ex?.instruction, "exercise.instruction", 240);
          assertSafeString(ex?.explanation, "exercise.explanation", 800);
          if (!ex?.payload || typeof ex.payload !== "object") {
            throw new CurriculumError(`练习题 ${eid} 缺少 payload`, 400, "curriculum_pack_invalid");
          }
          if (!ex?.answer_spec || typeof ex.answer_spec !== "object") {
            throw new CurriculumError(`练习题 ${eid} 缺少 answer_spec`, 400, "curriculum_pack_invalid");
          }
        }
      }
    }
  }

  const contentSha256 = await computePackDigest(rawPack);
  return {
    id,
    packKey,
    version,
    versionNum,
    language,
    levelCode,
    title,
    author,
    provider,
    sourceUrl,
    licenseType,
    licenseNotice,
    commercialAllowed: rawPack.commercial_allowed !== false ? 1 : 0,
    attributionRequired: rawPack.attribution_required === true ? 1 : 0,
    redistributionNotes,
    publishedAt,
    contentSha256,
    pack: rawPack,
  };
}

export function formatExpectedAnswerSummary(exercise, answerSpec) {
  const spec = answerSpec || {};
  const payload = exercise?.payload || {};
  if (spec.type === "single_choice") {
    const opt = (payload.options || []).find((o) => o.id === spec.correct_option);
    return opt ? opt.text : String(spec.correct_option || "");
  }
  if (spec.type === "multi_choice") {
    const set = new Set(spec.correct_options || []);
    return (payload.options || []).filter((o) => set.has(o.id)).map((o) => o.text).join("；");
  }
  if (spec.type === "fill_blank") {
    return Array.isArray(spec.accepted) ? spec.accepted.join(" / ") : "";
  }
  if (spec.type === "vocab_match") {
    const leftMap = new Map((payload.left || []).map((l) => [l.id, l.text]));
    const rightMap = new Map((payload.right || []).map((r) => [r.id, r.text]));
    return Object.entries(spec.pairs || {})
      .map(([lId, rId]) => `${leftMap.get(lId) || lId} → ${rightMap.get(rId) || rId}`)
      .join("；");
  }
  if (spec.type === "sentence_order") {
    const tileMap = new Map((payload.tiles || []).map((t) => [t.id, t.text]));
    return (spec.expected_ids || []).map((id) => tileMap.get(id) || id).join(payload.word_separator === " " ? " " : "");
  }
  return "";
}

export function gradeCurriculumExercise(exerciseRow, submittedAnswer, language = "japanese") {
  const payload = typeof exerciseRow.question_payload_json === "string"
    ? JSON.parse(exerciseRow.question_payload_json)
    : (exerciseRow.payload || {});
  const spec = typeof exerciseRow.answer_spec_json === "string"
    ? JSON.parse(exerciseRow.answer_spec_json)
    : (exerciseRow.answer_spec || {});
  const type = String(spec.type || exerciseRow.exercise_type || "");

  if (submittedAnswer === undefined || submittedAnswer === null) {
    throw new CurriculumError("请先填写或选择答案后再提交", 400, "curriculum_answer_empty");
  }

  let correct = false;
  let userDisplay = "";

  if (type === "single_choice") {
    const chosen = typeof submittedAnswer === "string"
      ? submittedAnswer.trim()
      : String(submittedAnswer?.option_id || "").trim();
    if (!chosen) throw new CurriculumError("请选择一个答案选项", 400, "curriculum_answer_empty");
    const validIds = new Set((payload.options || []).map((o) => o.id));
    if (!validIds.has(chosen)) throw new CurriculumError("所选选项无效", 400, "curriculum_answer_invalid");
    correct = chosen === String(spec.correct_option);
    const chosenOpt = (payload.options || []).find((o) => o.id === chosen);
    userDisplay = chosenOpt ? chosenOpt.text : chosen;
  } else if (type === "multi_choice") {
    const rawList = Array.isArray(submittedAnswer)
      ? submittedAnswer
      : (Array.isArray(submittedAnswer?.option_ids) ? submittedAnswer.option_ids : null);
    if (!rawList || !rawList.length) throw new CurriculumError("请至少选择一个选项", 400, "curriculum_answer_empty");
    const validIds = new Set((payload.options || []).map((o) => o.id));
    const chosenSet = new Set(rawList.map((v) => String(v || "").trim()).filter(Boolean));
    for (const id of chosenSet) {
      if (!validIds.has(id)) throw new CurriculumError("多选答案包含无效选项", 400, "curriculum_answer_invalid");
    }
    const expectedSet = new Set(spec.correct_options || []);
    correct = chosenSet.size === expectedSet.size && [...expectedSet].every((id) => chosenSet.has(id));
    userDisplay = (payload.options || []).filter((o) => chosenSet.has(o.id)).map((o) => o.text).join("；");
  } else if (type === "fill_blank") {
    const rawText = typeof submittedAnswer === "string"
      ? submittedAnswer
      : String(submittedAnswer?.text || "");
    const clean = rawText.trim();
    if (!clean || clean.length > 240) throw new CurriculumError("请填写有效答案（1-240 字符）", 400, "curriculum_answer_empty");
    const mode = String(spec.mode || "kana");
    const normalizeVal = (val) => {
      if (mode === "meaning") return normalizeMeaning(val);
      if (mode === "kana") return normalizeKana(val).replace(/[\s。．.、,]+/gu, "");
      return normalizeWord(val, language);
    };
    const normSubmitted = normalizeVal(clean);
    correct = Boolean(normSubmitted) && (spec.accepted || []).some((ans) => normalizeVal(ans) === normSubmitted);
    userDisplay = clean;
  } else if (type === "vocab_match") {
    const pairs = submittedAnswer?.pairs && typeof submittedAnswer.pairs === "object" && !Array.isArray(submittedAnswer.pairs)
      ? submittedAnswer.pairs
      : (typeof submittedAnswer === "object" && !Array.isArray(submittedAnswer) ? submittedAnswer : null);
    if (!pairs) throw new CurriculumError("请完成所有词汇配对", 400, "curriculum_answer_empty");
    const expected = spec.pairs || {};
    const leftKeys = Object.keys(expected);
    if (leftKeys.some((k) => !String(pairs[k] || "").trim())) {
      throw new CurriculumError("请先完成所有词汇配对后再提交", 400, "curriculum_answer_empty");
    }
    correct = leftKeys.every((k) => String(pairs[k]) === String(expected[k]));
    const leftMap = new Map((payload.left || []).map((l) => [l.id, l.text]));
    const rightMap = new Map((payload.right || []).map((r) => [r.id, r.text]));
    userDisplay = leftKeys.map((k) => `${leftMap.get(k) || k} → ${rightMap.get(pairs[k]) || pairs[k]}`).join("；");
  } else if (type === "sentence_order") {
    const orderIds = Array.isArray(submittedAnswer)
      ? submittedAnswer
      : (Array.isArray(submittedAnswer?.tile_ids) ? submittedAnswer.tile_ids : null);
    const expectedIds = Array.isArray(spec.expected_ids) ? spec.expected_ids : [];
    if (!orderIds || orderIds.length !== expectedIds.length) {
      throw new CurriculumError("请将所有词块排入作答区后再提交", 400, "curriculum_answer_empty");
    }
    const validIds = new Set((payload.tiles || []).map((t) => t.id));
    if (orderIds.some((id) => !validIds.has(String(id)))) {
      throw new CurriculumError("词块标识无效", 400, "curriculum_answer_invalid");
    }
    correct = expectedIds.every((id, idx) => String(orderIds[idx]) === String(id));
    const tileMap = new Map((payload.tiles || []).map((t) => [t.id, t.text]));
    userDisplay = orderIds.map((id) => tileMap.get(String(id)) || id).join(payload.word_separator === " " ? " " : "");
  } else {
    throw new CurriculumError("题型评分配置无效", 500, "curriculum_grader_invalid");
  }

  return {
    correct,
    userDisplay,
    correctAnswerSummary: formatExpectedAnswerSummary({ payload }, spec),
    explanation: String(exerciseRow.explanation || ""),
    pointsAwarded: correct ? Number(exerciseRow.points || 10) : 0,
  };
}
