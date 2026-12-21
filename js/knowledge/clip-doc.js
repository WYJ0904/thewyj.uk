// A self-contained OOXML file: plain paragraphs and one local PNG. No HTML, macros or remote relationships.
const bytes=s=>new TextEncoder().encode(s);
function fields(...numbers){
  const out=new Uint8Array(numbers.length*2);
  numbers.forEach((v,i)=>{out[2*i]=v;out[2*i+1]=v>>>8;});
  return out;
}
function crc32(input){
  let n=-1;
  for(const b of input){
    n^=b;
    for(let i=0;i<8;i++)n=n&1?(n>>>1)^0xedb88320:n>>>1;
  }
  return ~n;
}
function archive(entries){
  const files=[],directory=[];
  let pos=0,size=0;
  for(const [path,value] of Object.entries(entries)){
    const name=bytes(path);
    const data=typeof value==="string"?bytes(value):value;
    const n=data.length,crc=crc32(data);
    const header=fields(20,0,0,0,33,crc,crc>>>16,n,n>>>16,n,n>>>16,name.length,0);
    files.push(fields(0x4b50,0x0403),header,name,data);
    directory.push(fields(0x4b50,0x0201,20),header,fields(0,0,0,0,0,pos,pos>>>16),name);
    pos+=30+name.length+n;
    size+=46+name.length;
  }
  const count=Object.keys(entries).length;
  return [...files,...directory,fields(0x4b50,0x0605,0,0,count,count,size,size>>>16,pos,pos>>>16,0)];
}
export async function clipFile(text,image,owner,metadata) {
  const bytes=await new Blob([JSON.stringify([owner,text]),image?.blob||""]).arrayBuffer();
  const hash=await crypto.subtle.digest("SHA-256",bytes);
  const hex=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,"0")).join("");
  if(metadata)metadata.content_sha256=hex;
  const name="aeris-clip-"+hex.slice(0,32).replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/,"$1-$2-$3-$4-$5");
  if(!image)return new File([text],name+".txt",{type:"text/plain"});
  const xml=text.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
  const doc="http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const pkg="http://schemas.openxmlformats.org/package/2006/";
  const gfx="http://schemas.openxmlformats.org/drawingml/2006/";
  const type="application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  const scale=Math.min(9525,5400000/image.width,7400000/image.height);
  const extent='cx="'+Math.round(scale*image.width)+'" cy="'+Math.round(scale*image.height)+'"';
  const rel=(what,target)=>'<Relationships xmlns="'+pkg+'relationships"><Relationship Id="rId1" Type="'+doc+'/'+what+'" Target="'+target+'"/></Relationships>';
  const body=xml.split("\n").map(s=>'<w:p><w:r><w:t xml:space="preserve">'+s+'</w:t></w:r></w:p>').join("");
  const art='<w:p><w:r><w:drawing><wp:inline><wp:extent '+extent+'/>' +
    '<wp:docPr id="1" name="Clip"/><a:graphic><a:graphicData uri="'+gfx+'picture"><pic:pic>'+
    '<pic:nvPicPr><pic:cNvPr id="1" name="Clip"/><pic:cNvPicPr/></pic:nvPicPr>'+
    '<pic:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>'+
    '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext '+extent+'/></a:xfrm>'+
    '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';
  const file=archive({
    "[Content_Types].xml":'<Types xmlns="'+pkg+'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="'+type+'.main+xml"/></Types>',
    "_rels/.rels":rel("officeDocument","word/document.xml"),
    "word/_rels/document.xml.rels":rel("image","media/clip.png"),
    "word/media/clip.png":new Uint8Array(await image.blob.arrayBuffer()),
    "word/document.xml":'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="'+doc+'" xmlns:wp="'+gfx+'wordprocessingDrawing" xmlns:a="'+gfx+'main" xmlns:pic="'+gfx+'picture"><w:body>'+body+art+'</w:body></w:document>'
  });
  return new File(file,name+".docx",{type});
}

// Read dimensions before decoding. Discard metadata and re-encode pixels, including pasted images.
export async function cleanImage(file){
  if(!(file instanceof Blob)||!file.size||file.size>4194304)throw Error();
  const view=new DataView(await file.arrayBuffer());
  let width=0,height=0;
  if(file.type==="image/png"&&view.getUint32(0)===0x89504e47&&view.getUint32(4)===0x0d0a1a0a&&view.getUint32(12)===0x49484452){
    width=view.getUint32(16);height=view.getUint32(20);
  }else if(file.type==="image/jpeg"&&view.getUint16(0)===0xffd8){
    for(let p=2;p+8<view.byteLength;){
      const marker=view.getUint16(p),n=view.getUint16(p+2);
      if([0xffc0,0xffc1,0xffc2].includes(marker)){
        height=view.getUint16(p+5);width=view.getUint16(p+7);break;
      }
      if(n<2||marker===0xffda)break;
      p+=n+2;
    }
  }
  if(!width||!height||width*height>16000000||Math.max(width,height)>8192)throw Error();
  const source=await createImageBitmap(file);
  const canvas=document.createElement("canvas");
  try{
    const ratio=Math.min(1,1280/Math.max(source.width,source.height));
    canvas.width=Math.max(1,Math.round(ratio*source.width));
    canvas.height=Math.max(1,Math.round(ratio*source.height));
    canvas.getContext("2d").drawImage(source,0,0,canvas.width,canvas.height);
  }finally{source.close();}
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
  if(!blob)throw Error();
  return {blob,width:canvas.width,height:canvas.height};
}
