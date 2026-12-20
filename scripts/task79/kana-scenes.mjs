import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {TASK49_LEVEL_TAXONOMY,validateContentPack} from '../../functions/_lib/task49-curriculum-pack.mjs';

const scenes=[
  {
    key:'ticket',name:'车站招牌上的シ和ツ',
    rule:'把每个片假名连同整个词一起读。手写楷体里シ的两个短笔上下排列，长笔向右上挑；ツ的短笔左右排列，长笔向左下收。印刷字体会有差异。',
    example:'タクシーのりば（たくしーのりば）是出租车乘车处。シャツです（しゃつです）是“这是衬衫”。シャ里小ャ和シ合读一拍，ツ单独一拍。',
    words:[['タクシー','たくしー','出租车'],['乗り場','のりば','乘车处'],['シャツ','しゃつ','衬衫']],
    questions:[
      ['去出租车乘车处，找哪块牌？',['タクツーのりば','タクシーのりば','シャツ'],1,'出租车的第三拍是シ，后接长音符号。'],
      ['将「しゃつ」改为片假名。',['シヤツ','シャシ','シャツ'],2,'小ゃ对应小ャ，结尾的つ写大ツ。'],
      ['同伴把シャツ拆成三拍。怎样纠正？',['シャ・ツ','シ・ヤ・ツ','シ・ャツ'],0,'拗音シャ一拍，ツ一拍；大ヤ才单独成拍。']],
    review:'遮住招牌，写出租车一词并圈出第三拍。核对タクシー中的シ，若混淆就对照シャツ首尾再写。'
  },
  {
    key:'mail',name:'邮局窗口的一拍',
    rule:'小っ放在て前，舌尖先阻住气流一拍，再发て。不要补出つ的元音。きて当中没有小っ，读完き直接读て。',
    example:'切手をください（きってをください）请给我邮票。来てください（きてください）请过来。前一句的を读作お，表示所要的东西。',
    words:[['切手','きって','邮票'],['来て','きて','来（来る的て形）'],['はがき','はがき','明信片']],
    questions:[
      ['请给我邮票。补全「＿＿をください」。',['きって','きて','はがき'],0,'きって是邮票；はがき是明信片。'],
      ['怎样给「切手」打拍？',['き・て','き・っ・て','き・つ・て'],1,'小っ占一拍但不读成つ。'],
      ['哪句请对方走过来？',['はがきをください。','きってをください。','きてください。'],2,'きて是来る的て形，后接ください表示请求。']],
    review:'同伴随机读两句请求，你记下要做的动作。独学时抄写后盖住原句回译。“请过来”不要加っ或を。'
  },
  {
    key:'cafe',name:'咖啡店里核对点单',
    rule:'片假名长音符号ー把前面的元音延长一拍。ソ的长笔一般向左下收，ン的长笔向右上挑。ン本身也占一拍。',
    example:'コーヒーとパンをください（こーひーとぱんをください）请给我咖啡和面包。と连接两样商品。ソーダです（そーだです）这是苏打水。',
    words:[['コーヒー','こーひー','咖啡'],['パン','ぱん','面包'],['ソーダ','そーだ','苏打水']],
    questions:[
      ['哪种商品有两个长音符号？',['パン','ソーダ','コーヒー'],2,'コ和ヒ各延长一拍，合计四拍。'],
      ['选出「そーだとぱん」对应的订单。',['ソーダとパン','ンーダとパン','ソーダとパソ'],0,'首字是ソ，末字是拨音ン。'],
      ['柜台写「コーヒーとパン」。少给了面包，应补哪件？',['ソーダ','パン','コーヒー'],1,'と前是咖啡，后面是面包。']],
    review:'把例句里的咖啡换成苏打水，再读写整单。核对ソーダとパンをください，尤其比较首字和パン的末字。'
  },
  {
    key:'check',name:'阶段测评 · 路线和购物单',
    rule:'先独立读下方备忘。圈出目的地和末项的两样商品，按拍写成假名，再看核对栏。小字不一定独占一拍。',
    example:'タクシーのりば → きって → ソーダとパン。末项是一张两件商品的订单。',
    words:[['タクシーのりば','たくしーのりば','出租车乘车处'],['きって','きって','邮票'],['ソーダとパン','そーだとぱん','苏打水和面包']],
    questions:[
      ['「タクシーのりば」的前四拍是什么？',['た・く・つ・ー','た・く・し・ー','た・く・し・の'],1,'シ读し，ー独占第四拍。若误选，回看车站招牌。'],
      ['把第二项「きって」写成片假名以标音，应选哪项？',['キテ','キツテ','キッテ'],2,'促音对应小ッ。复习邮局窗口，分清字形大小。'],
      ['末项「ソーダとパン」改成只买饮料。怎样开口？',['ソーダをください。','パンをください。','コーヒーをください。'],0,'备忘里的饮料是苏打水。回到咖啡店练习替换商品。']],
    review:'交换顺序复述路线，再写一张先买面包再买邮票的清单。核对パン → きって。漏拍回对应场景打拍，词义错则遮译重读。'
  }
];

const key='kana-scenes-starter',title='假名街区 · 看招牌与核订单';
const {language,label}=TASK49_LEVEL_TAXONOMY.find(x=>x.code==='starter');
const lessons=scenes.map(({key:slug,name,rule,example,words,questions,review},i)=>{
  const id=key+'-'+slug,knowledge='ja:kana:'+slug;
  return {id,title:name,lesson_order:i+1,summary:rule,objectives:[name],estimated_minutes:10,
    min_pass_accuracy:0.65,prerequisite_lesson_id:'',knowledge_ids:[knowledge],
    content_blocks:[{kind:'explanation',title:name,body:rule},{kind:'explanation',title:'场景',body:example},
      {kind:'vocab_table',title:'词语核对',items:words.map(([term,reading,meaning])=>({term,reading,meaning,audio_text:reading}))}],
    review_tasks:[review],exercises:questions.map(([prompt,choices,answer,explanation],j)=>({
      id:id+'-q'+(j+1),exercise_order:j+1,knowledge_id:knowledge,knowledge_label:name,
      exercise_type:'single_choice',instruction:'选一项',points:10,difficulty:1,prompt,explanation,
      payload:{options:choices.map((text,n)=>({id:'abc'[n],text}))},
      answer_spec:{type:'single_choice',correct_option:'abc'[answer]}}))};
});
const objectives=lessons.map(l=>l.title),description='通过出行和购物读写易混假名，辨别特殊拍。';
const unit={id:key+'-u1',title,unit_order:1,summary:description,objectives,estimated_minutes:40,lessons};
const level={language,level_code:'starter',level_label:label,title};
export const pack={...level,id:key+'-v1',pack_key:key,schema_version:1,version:'1.0.0',version_num:1,
  author:'Aeris',provider:'Aeris Original Curriculum',source_url:'https://thewyj.uk/curriculum',
  license_type:'Aeris original',commercial_allowed:true,attribution_required:false,
  license_notice:'Aeris 原创假名练习。',redistribution_notes:'供 Aeris 课程使用。',
  published_at:'2026-12-20T12:20:00+08:00',courses:[{...level,id:key+'-core',category:'graded',
    subtitle:'读写迁移',description,target_audience:label,objectives,estimated_minutes:40,sort_order:91,units:[unit]}]};

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const {contentSha256}=await validateContentPack(pack);
  const dir=resolve(import.meta.dirname,'../../.wrangler/task79-scenes');
  await mkdir(dir,{recursive:true});
  await writeFile(resolve(dir,pack.id+'.json'),JSON.stringify(pack,null,2)+'\n');
  console.log(pack.id,contentSha256);
}

