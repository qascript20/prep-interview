export const FORMAT_VERSION=1;
const base={font:'sans',fontSize:11,lineHeight:1.25,margin:18,alignment:'left',accent:'#203A5F',headingStyle:'plain',documentType:'resume'};
export const BUILTIN_FORMATS=[
 {id:'ats',name:'ATS Essentials',description:'Plain single-column text, standard headings and restrained spacing.',...base,accent:'#000000'},
 {id:'clean',name:'Clean',description:'Airy sans-serif layout with a clear section rhythm.',...base,lineHeight:1.35,margin:21},
 {id:'classic',name:'Classic',description:'Traditional serif typography and a centred name.',...base,font:'serif',alignment:'center',accent:'#000000',margin:20},
 {id:'impactful',name:'Impactful',description:'Bold section headings and a compact, readable profile.',...base,font:'modern',headingStyle:'rule',lineHeight:1.2,accent:'#245B56'},
 {id:'managerial',name:'Managerial',description:'A spacious executive layout with a prominent name and section headings.',...base,font:'modern',fontSize:12,margin:20,headingStyle:'rule'},
 {id:'letter-simple',name:'Clean Cover Letter',description:'A single-column letter with generous paragraph spacing.',...base,documentType:'cover-letter',lineHeight:1.4,margin:22},
 {id:'letter-classic',name:'Classic Cover Letter',description:'Serif letter typography with a traditional page measure.',...base,documentType:'cover-letter',font:'serif',lineHeight:1.35,margin:23,accent:'#000000'}
].map(item=>({...item,version:FORMAT_VERSION,builtin:true}));
const fonts=new Set(['sans','serif','modern']);
export function validateFormat(value){
 if(!value||typeof value.name!=='string'||!value.name.trim()||value.name.length>60||!['resume','cover-letter'].includes(value.documentType)||!fonts.has(value.font)||![10,11,12].includes(value.fontSize)||![1.15,1.2,1.25,1.35,1.4].includes(value.lineHeight)||!Number.isInteger(value.margin)||value.margin<14||value.margin>25||!['left','center'].includes(value.alignment)||!['plain','rule'].includes(value.headingStyle)||!/^#[0-9a-fA-F]{6}$/.test(value.accent))throw new Error('Choose a name and supported font, spacing, margins, colour and alignment.');
 return {version:FORMAT_VERSION,name:value.name.trim(),documentType:value.documentType,font:value.font,fontSize:value.fontSize,lineHeight:value.lineHeight,margin:value.margin,alignment:value.alignment,headingStyle:value.headingStyle,accent:value.accent.toUpperCase()};
}
export function formatFromRequest(name,request,documentType='resume',seed=BUILTIN_FORMATS[0]){
 if(typeof request!=='string'||request.trim().length<3||request.length>400)throw new Error('Describe the font, colour, spacing or heading alignment you want in 3–400 characters.');
 if(/two.?column|2.?column|sidebar|photograph|photo|infographic|text.?box|portrait|landscape/i.test(request))throw new Error('This builder creates single-column A4 layouts. Use the font, colour, spacing, margins and alignment controls for an additional format.');
 const value={...seed,name,documentType},applied=[];const set=(key,val,label)=>{value[key]=val;applied.push(label);};
 if(/serif|times|traditional|classic/i.test(request))set('font','serif','Serif font');
 if(/sans|arial|helvetica/i.test(request))set('font','sans','Sans-serif font');
 if(/calibri|modern/i.test(request))set('font','modern','Modern font');
 if(/compact|dense|condens/i.test(request)){set('lineHeight',1.15,'Compact spacing');set('fontSize',10,'10 pt body');set('margin',16,'16 mm margins');}
 if(/spacious|airy|generous|large(?:r)? text/i.test(request)){set('lineHeight',1.4,'Spacious spacing');set('fontSize',12,'12 pt body');set('margin',22,'22 mm margins');}
 for(const [pattern,colour] of [[/navy|blue/i,'#203A5F'],[/teal|green/i,'#245B56'],[/black|monochrome/i,'#000000']])if(pattern.test(request))set('accent',colour,'Accent '+colour);
 if(/cent(?:er|re)/i.test(request))set('alignment','center','Centred name');if(/left.?align/i.test(request))set('alignment','left','Left-aligned name');
 if(/rule|divider|underline/i.test(request))set('headingStyle','rule','Section rules');if(/plain|minimal|ats/i.test(request))set('headingStyle','plain','Plain headings');
 if(!applied.length)throw new Error('Specify a supported style, such as “compact navy Arial”, or use the controls to create your format.');
 return {format:validateFormat(value),applied,notice:'Only the listed styling changes are applied. Review the preview and adjust the controls for anything else.'};
}
const headings=/^(?:(?:professional|career|executive)\s+)?(?:summary|profile|experience|employment(?: history)?|work experience|professional experience|career history|education(?: and qualifications)?|skills|technical skills|core skills|core competencies|competencies|certifications?|qualifications|achievements|key achievements|leadership|leadership experience|projects|selected projects|publications|languages|interests|volunteering|voluntary work|references)\s*:?$/i;
export const isSectionHeading=line=>headings.test(line.trim());
export function resumeBlocks(text,documentType='resume'){
 if(typeof text!=='string'||text.length>40000)throw new Error('Use up to 40,000 characters for formatting.');
 const lines=text.replace(/\r\n?/g,'\n').split('\n'),blocks=[];let first=true;
 for(const line of lines){const clean=line.trim();if(!clean){blocks.push({kind:'space',text:''});continue;}const heading=documentType==='resume'&&isSectionHeading(clean),bullet=documentType==='resume'&&/^[-*•]\s+/.test(clean);blocks.push({kind:heading?'heading':first&&documentType==='resume'?'name':bullet?'bullet':'body',text:bullet?clean.replace(/^[-*•]\s+/,''):clean});first=false;}
 return blocks;
}
export function validateSourceMetadata(value){
 if(value==null)return null;
 if(!value||!['docx','pdf','text'].includes(value.type))throw new Error('Unsupported source analysis.');
 const out={type:value.type};for(const key of ['pages','tables','textboxes','columns','images','emptyPages'])if(value[key]!=null){if(!Number.isInteger(value[key])||value[key]<0||value[key]>2000)throw new Error('Invalid source analysis.');out[key]=value[key];}
 for(const key of ['headerText','extractableText','complexOrder'])if(value[key]!=null){if(typeof value[key]!=='boolean')throw new Error('Invalid source analysis.');out[key]=value[key];}return out;
}
const stop=new Set('a an the and or to of for with in on at as is are be will must have has you your we our this that by from it using role experience skills ability strong work team required preferred years development engineer engineering candidate responsibilities requirements including excellent good knowledge'.split(' '));
export function runAtsChecks(text,jobDescription='',metadata=null,format=null){
 if(typeof text!=='string'||text.length>40000||typeof jobDescription!=='string'||jobDescription.length>10000)throw new Error('Use bounded resume and job-description text.');
 const source=validateSourceMetadata(metadata),lines=text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean),words=text.trim().split(/\s+/).filter(Boolean),checks=[];
 const add=(id,label,status,evidence,action)=>checks.push({id,label,status,evidence,action});
 add('text','Readable text',words.length>=50?'passed':'attention',words.length+' words available for text checks.',words.length>=50?'Review the extracted text for accuracy.':'Add sufficient resume content or import a text-based document.');
 const sectionNames=lines.filter(isSectionHeading),found=sectionNames.join(' ').toLowerCase();
 for(const [id,label,pattern] of [['experience','Experience section',/experience|employment|career history/],['skills','Skills section',/skills|competenc/],['education','Education or qualifications',/education|qualifications|certificat/]])add(id,label,pattern.test(found)?'passed':'attention',pattern.test(found)?'A recognised section heading was found.':'No recognised heading was found in the extracted text.','Use a clear, conventional heading if this section applies to you.');
 const bullets=lines.filter(x=>/^[-*•]\s+/.test(x)),long=bullets.filter(x=>x.split(/\s+/).length>45);
 add('bullets','Scannable experience bullets',bullets.length&&!long.length?'passed':'attention',bullets.length+' bullet lines; '+long.length+' exceed 45 words.','Use concise bullets with truthful actions, scope and outcomes.');
 const duplicates=lines.filter((x,i)=>x.length>35&&lines.findIndex(y=>y.toLowerCase()===x.toLowerCase())<i);
 add('duplicates','Repeated content',duplicates.length?'attention':'passed',duplicates.length+' repeated long lines detected.','Remove accidental repetition; preserve intentionally repeated employer or role labels.');
 const dates=lines.filter(x=>/\b(?:19|20)\d{2}\b|\bpresent\b/i.test(x));add('dates','Visible date information',dates.length?'passed':'attention',dates.length+' lines contain a year or “present”.','Use consistent, accurate dates. This check does not infer employment gaps.');
 add('symbols','Unusual extraction characters',/[\uFFFD\u0000]/.test(text)?'attention':'passed',/[\uFFFD\u0000]/.test(text)?'Replacement or null characters were detected.':'No replacement or null characters were detected.','Correct extraction errors before applying or requesting AI review.');
 if(source?.type==='docx'){
  add('columns','Document reading order',(source.columns||1)>1||source.tables||source.textboxes?'attention':'passed',`${source.columns||1} column(s), ${source.tables||0} table(s), ${source.textboxes||0} text box(es).`,'Complex layout can change extraction order. Verify the text preview; no parser compatibility is guaranteed.');
  add('headers','Header or footer content',source.headerText?'attention':'passed',source.headerText?'Header/footer text is present and has been included in the extraction.':'No header/footer text was detected.','Keep essential contact and experience information in the main document body.');
 }else if(source?.type==='pdf'){
  add('pdftext','PDF text layer',source.extractableText&&!(source.emptyPages>0)?'passed':'attention',`${source.pages||0} page(s); ${source.emptyPages||0} page(s) without extracted text.`,'Image-only text needs OCR. Verify the extracted content and its order.');
  add('columns','PDF layout order',source.complexOrder?'attention':'not_checked',source.complexOrder?'Text appears in separated horizontal regions.':'Precise document reading order cannot be proven from text extraction.','Compare the text preview with the original PDF; tables and columns may be read differently.');
 }else add('layout','Original document layout','not_checked','Only pasted text was checked.','Import DOCX or PDF to inspect available file signals; a text review cannot verify the original layout.');
 if(format)add('format','Selected export layout','passed',`${format.name}: single column, ${format.fontSize} pt body text, ${format.margin} mm margins.`,'Exports use body text rather than images of text. Check the downloaded file and the employer’s upload rules.');
 const tokens=[...new Set((jobDescription.toLowerCase().match(/(?:[a-z][a-z0-9+#.-]{1,})/g)||[]).filter(x=>x.length>2&&!stop.has(x)))].slice(0,35),hay=text.toLowerCase();
 const matches=tokens.filter(term=>new RegExp('(^|[^a-z0-9])'+term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?=$|[^a-z0-9])','i').test(hay)),missing=tokens.filter(x=>!matches.includes(x));
 add('keywords','Job-description terms',!tokens.length?'not_checked':missing.length?'attention':'passed',!tokens.length?'No job description was supplied.':matches.length+' of '+tokens.length+' selected terms appear in the resume.','This is literal term coverage, not an ATS score. Add a term only when it is supported by your actual experience.');
 return {version:1,checks,matchedTerms:matches,missingTerms:missing,limitations:'These are observable readability and extraction checks, not a vendor ATS simulation, hiring prediction or universal ATS score.'};
}
