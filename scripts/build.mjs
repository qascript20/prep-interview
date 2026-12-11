import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {readdir,cp,mkdir,readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
execFileSync('python3',['scripts/build_catalogue.py'],{stdio:'inherit'});
await writeFile('dist/flow-options.js',"'use strict';\nwindow.INTERVIEW_OPTIONS="+JSON.stringify(JSON.parse(await readFile('content/interview-studio.json','utf8')))+';\n');
await build({entryPoints:['studio/company-search.mjs'],outfile:'dist/company-search.js',bundle:true,format:'iife',platform:'browser',target:'es2022',minify:true});
await build({entryPoints:['studio/browser-speech.mjs'],outfile:'dist/browser-speech.js',bundle:true,format:'iife',platform:'browser',target:'es2022',minify:true});
await build({entryPoints:['studio/interviewer-avatar.mjs'],outfile:'dist/interviewer-avatar.js',bundle:true,format:'iife',platform:'browser',target:'es2022',minify:true});
await build({entryPoints:['studio/gemini-client.mjs'],outfile:'dist/studio-gemini-client.js',bundle:true,format:'iife',platform:'browser',target:'es2022',minify:true,legalComments:'external'});
await build({entryPoints:['studio/resume-studio.mjs'],outfile:'dist/resume-studio.js',bundle:true,format:'iife',platform:'browser',target:'es2022',minify:true});
for(const kind of ['import','export'])await build({entryPoints:['studio/resume-'+kind+'.mjs'],outfile:'dist/resume-'+kind+'-tools.js',bundle:true,format:'iife',platform:'browser',target:'es2022',minify:true,legalComments:'external'});
await cp('node_modules/pdfjs-dist/build/pdf.worker.min.mjs','dist/resume-pdf-worker.mjs');
const toolUrls={};for(const [key,file] of [['import','resume-import-tools.js'],['export','resume-export-tools.js'],['worker','resume-pdf-worker.mjs']])toolUrls[key]='/'+file+'?v='+createHash('sha256').update(await readFile('dist/'+file)).digest('hex').slice(0,10);
await writeFile('dist/resume-tools-config.js','window.RESUME_TOOLS='+JSON.stringify(toolUrls)+';');
let notices='';for(const pkg of ['docx','jspdf','pdfjs-dist','fflate']){const files=await readdir('node_modules/'+pkg);const file=files.find(x=>/^licen[cs]e(?:\.|$)/i.test(x));if(file)notices+='\n'+pkg+'\n'+await readFile('node_modules/'+pkg+'/'+file,'utf8');}await writeFile('dist/resume-tools.LICENSE.txt',notices);
let index=await readFile('dist/index.html','utf8');
for(const file of await readdir('dist',{withFileTypes:true}))if(file.isFile()&&/\.(?:js|css)$/.test(file.name)){
  const hash=createHash('sha256').update(await readFile('dist/'+file.name)).digest('hex').slice(0,10);
  const escaped=file.name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  index=index.replace(new RegExp('((?:src|href)="'+escaped+')(?:\\?v=[^"]*)?(?=")','g'),(_match,prefix)=>prefix+'?v='+hash);
}
await writeFile('dist/index.html',index);
let library=await readFile('dist/library.html','utf8');
for(const file of await readdir('dist',{withFileTypes:true}))if(file.isFile()&&/\.(?:js|css)$/.test(file.name)){const hash=createHash('sha256').update(await readFile('dist/'+file.name)).digest('hex').slice(0,10),escaped=file.name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');library=library.replace(new RegExp('((?:src|href)="'+escaped+')(?:\\?v=[^"]*)?(?=")','g'),(_m,prefix)=>prefix+'?v='+hash);}
await writeFile('dist/library.html',library);
let privacy=await readFile('dist/privacy.html','utf8');
for(const file of await readdir('dist',{withFileTypes:true}))if(file.isFile()&&/\.css$/.test(file.name)){
  const hash=createHash('sha256').update(await readFile('dist/'+file.name)).digest('hex').slice(0,10),escaped=file.name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  privacy=privacy.replace(new RegExp('((?:src|href)="'+escaped+')(?:\\?v=[^"]*)?(?=")','g'),(_m,prefix)=>prefix+'?v='+hash);
}
await writeFile('dist/privacy.html',privacy);
await mkdir('dist/client',{recursive:true});
for(const file of await readdir('dist',{withFileTypes:true}))if(!['client','server','.openai'].includes(file.name))await cp('dist/'+file.name,'dist/client/'+file.name,{recursive:true});
await build({entryPoints:['hosted/worker.mjs'],outfile:'dist/server/index.js',bundle:true,format:'esm',platform:'browser',target:'es2022',conditions:['workerd','worker','browser'],external:['node:*'],minify:true,legalComments:'external'});
await mkdir('dist/.openai',{recursive:true});
const original=JSON.parse(await readFile('.openai/hosting.json','utf8'));
const hosted={project_id:original.project_id,d1:'DB',r2:null};
await cp('drizzle','dist/.openai/drizzle',{recursive:true});
await writeFile('dist/.openai/hosting.json',JSON.stringify(hosted,null,2)+'\n');
console.log('Built Worker + client assets. Hosted configuration is prepared; the Site remains unpublished. See docs/OPERATIONS.md before deployment.');
