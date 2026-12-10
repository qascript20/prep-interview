import {Document,Packer,Paragraph,TextRun,HeadingLevel,BorderStyle,AlignmentType} from 'docx';
import {jsPDF} from 'jspdf';
import {validateFormat,resumeBlocks} from '../shared/resume-formats.mjs';
const fontName=f=>f==='serif'?'Times New Roman':f==='modern'?'Calibri':'Arial';
export async function createDocx(text,recipe){
 const f=validateFormat(recipe),blocks=resumeBlocks(text,f.documentType),font=fontName(f.font);
 const children=blocks.map(b=>new Paragraph({
  ...(b.kind==='heading'?{heading:HeadingLevel.HEADING_1,keepNext:true,border:f.headingStyle==='rule'?{bottom:{color:f.accent.slice(1),style:BorderStyle.SINGLE,size:4,space:5}}:undefined}:{}),
  ...(b.kind==='bullet'?{bullet:{level:0}}:{}),
  alignment:b.kind==='name'&&f.alignment==='center'?AlignmentType.CENTER:AlignmentType.LEFT,
  spacing:{after:b.kind==='name'?180:b.kind==='heading'?100:b.kind==='space'?30:70,before:b.kind==='heading'?160:0,line:Math.round(240*f.lineHeight)},
  children:[new TextRun({text:b.text,font,size:(b.kind==='name'?24:b.kind==='heading'?f.fontSize+1:f.fontSize)*2,bold:['name','heading'].includes(b.kind),color:'000000'})]
 }));
 const doc=new Document({creator:'InterviewSpace AI',title:f.documentType==='resume'?'Resume':'Cover Letter',styles:{default:{document:{run:{font,size:f.fontSize*2,color:'000000'}}}},sections:[{properties:{page:{size:{width:11906,height:16838},margin:{top:Math.round(f.margin*56.693),bottom:Math.round(f.margin*56.693),left:Math.round(f.margin*56.693),right:Math.round(f.margin*56.693)}}},children}]});
 return new Uint8Array(await Packer.toArrayBuffer(doc));
}
function pdfText(text){const value=text.replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/[–—]/g,'-').replace(/…/g,'...').replace(/\u00a0/g,' ');if(/[^\x20-\x7E\xA0-\xFF\n\r\t]/.test(value))throw new Error('This PDF exporter supports Latin text. Download Word or UTF-8 text to preserve other characters.');return value;}
export function createPdf(text,recipe){
 const f=validateFormat(recipe),blocks=resumeBlocks(text,f.documentType),doc=new jsPDF({unit:'mm',format:'a4'}),font=f.font==='serif'?'times':'helvetica',width=210-f.margin*2,bottom=297-f.margin;let y=f.margin;
 for(const b of blocks){if(b.kind==='space'){y+=2;continue;}const size=b.kind==='name'?24:b.kind==='heading'?f.fontSize+1:f.fontSize,step=size*0.352778*f.lineHeight;doc.setFont(font,['name','heading'].includes(b.kind)?'bold':'normal');doc.setFontSize(size);const indent=b.kind==='bullet'?4:0,lines=doc.splitTextToSize(pdfText(b.text),width-indent);
  if(b.kind==='heading')y+=3;
  const needed=b.kind==='heading'?step*3:step;
  if(y+needed>bottom){doc.addPage();y=f.margin;}
  for(let i=0;i<lines.length;i++){if(y+step>bottom){doc.addPage();y=f.margin;}y+=step;doc.text(lines[i],b.kind==='name'&&f.alignment==='center'?105:f.margin+indent,y,{align:b.kind==='name'?f.alignment:'left'});if(b.kind==='bullet'&&i===0){doc.text('-',f.margin,y);}}
  if(b.kind==='heading'&&f.headingStyle==='rule'){doc.setDrawColor(f.accent);doc.setLineWidth(.25);doc.line(f.margin,y+1,210-f.margin,y+1);}y+=b.kind==='name'?4:2;
 }
 return new Uint8Array(doc.output('arraybuffer'));
}
if(typeof window!=='undefined')window.PrepResumeExport={createDocx,createPdf};
