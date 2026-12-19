import { canvasToJpeg, pdfBytesFromJpegs } from './pdf.js?release=20261220-aeris-acceptance-84';
import { zipWordDocument } from '../core/zip.js?release=20261220-aeris-acceptance-84';

function word(lines) {
  const xml = s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const body = lines.map((s,i)=>`<w:p><w:r>${i?'':'<w:rPr><w:b/><w:sz w:val="36"/></w:rPr>'}<w:t xml:space="preserve">${xml(s)}</w:t></w:r></w:p>`).join('');
  const zip = zipWordDocument(
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}</w:body></w:document>`
  );
  return new Blob([zip],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
}

async function pdf(lines) {
  const canvas=document.createElement('canvas'), pages=[];
  canvas.width=1240;
  canvas.height=1754;
  const ctx=canvas.getContext('2d');
  let y=0;
  async function row(text,heading=false) {
    if (y>1640) { pages.push(await canvasToJpeg(canvas)); y=0; }
    if (!y) {
      ctx.fillStyle='#fff'; ctx.fillRect(0,0,1240,1754);
      ctx.fillStyle='#14766c'; ctx.font='bold 22px sans-serif';
      ctx.fillText('AERIS     /     '+(pages.length+1),88,84);
      y=162;
    }
    ctx.fillStyle='#123143';
    ctx.font=heading?'bold 44px sans-serif':'28px sans-serif';
    ctx.fillText(text,88,y,1064);
    y+=heading?84:44;
  }
  await row(lines[0],true);
  for (const line of lines.slice(1)) {
    let text='';
    for (const char of line) {
      if (ctx.measureText(text+char).width>1064) { await row(text); text=''; }
      text+=char;
    }
    await row(text);
  }
  pages.push(await canvasToJpeg(canvas));
  return new Blob([pdfBytesFromJpegs(pages)],{type:'application/pdf'});
}

export async function reportFile(format,text) {
  const lines=text.replace(/[\x00-\x09\x0b-\x1f\ufffe\uffff]/gu,'').split('\n');
  if (format==='pdf') return pdf(lines);
  if (format==='docx') return word(lines);
  // Keep generated content literal, including any Markdown links and embedded HTML.
  return new Blob(['# '+lines[0]+'\n\n'+lines.slice(1).map(line=>'    '+line).join('\n')+'\n'],{type:'text/markdown;charset=utf-8'});
}
