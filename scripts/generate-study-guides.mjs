import {readFile,writeFile,mkdir,mkdtemp,rm,rename} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {loadBooks,guideIds,escapeHtml,guideRoot} from './study-guide-lib.mjs';
import {renderBook} from './study-guide-render.mjs';

const root=fileURLToPath(guideRoot), only=process.argv.indexOf('--only');
const selected=only>=0?[process.argv[only+1]]:guideIds;
const books=await loadBooks(selected);
const css=await readFile(join(root,'study-guides/print.css'),'utf8');
const renderer=await readFile(join(root,'scripts/study-guide-render.mjs'),'utf8');
const renderingSha256=createHash('sha256').update(css+renderer).digest('hex');
const output=join(root,'public/study-guides');await mkdir(output,{recursive:true});
const chromeBin=process.env.CHROME_BIN||['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium','/usr/bin/chromium-browser','/usr/bin/google-chrome'].find(existsSync);
if(!chromeBin)throw Error('Set CHROME_BIN to an installed Chrome/Chromium executable.');
const profile=await mkdtemp(join(tmpdir(),'ol-book-chrome-'));
const child=spawn(chromeBin,['--headless','--disable-gpu','--no-sandbox','--disable-extensions','--no-first-run','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let socket;const pending=new Map();let serial=0;
const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++serial;const timer=setTimeout(()=>{pending.delete(id);reject(Error('Chrome timed out: '+method));},120000);pending.set(id,{resolve,reject,timer});socket.send(JSON.stringify({id,method,params}));});
let previous={guides:[]};try{previous=JSON.parse(await readFile(join(root,'content-library/study-guides.json'),'utf8'));}catch{}
const catalog=new Map(previous.guides.map(guide=>[guide.courseId,guide]));
try{
 let port;
 for(let i=0;i<200;i++){try{port=Number((await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0]);if(port)break;}catch{}if(child.exitCode!==null)throw Error('Chrome exited before starting.');await wait(100);}
 if(!port)throw Error('Chrome debugging endpoint did not start.');
 const pages=await(await fetch('http://127.0.0.1:'+port+'/json')).json();
 socket=new WebSocket(pages.find(page=>page.type==='page').webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
 socket.onmessage=({data})=>{const message=JSON.parse(data);if(!message.id||!pending.has(message.id))return;const item=pending.get(message.id);pending.delete(message.id);clearTimeout(item.timer);message.error?item.reject(Error(message.error.message)):item.resolve(message.result);};
 await send('Page.enable');await send('Runtime.enable');
 for(const {book,metrics,sourceSha256} of books){
  const html=renderBook(book,metrics,css),htmlPath=join(root,'study-guides',book.courseId+'.html');
  await writeFile(htmlPath,html);await writeFile(join(output,book.courseId+'.html'),html);
  await send('Page.navigate',{url:pathToFileURL(htmlPath).href});
  let ready=false;
  for(let i=0;i<200;i++){const result=await send('Runtime.evaluate',{expression:"document.readyState==='complete'&&document.querySelectorAll('.chapter').length==="+metrics.chapters,returnByValue:true});if(result.result.value){ready=true;break;}await wait(50);}
  if(!ready)throw Error('Guide did not render: '+book.courseId);
  await send('Runtime.evaluate',{expression:'document.fonts.ready',awaitPromise:true});
  const layout=await send('Runtime.evaluate',{expression:"JSON.stringify({width:document.documentElement.scrollWidth,figures:[...document.querySelectorAll('.guide-diagram')].length,overflow:[...document.querySelectorAll('pre,table,svg')].filter(el=>el.scrollWidth>el.clientWidth+3).map(el=>el.tagName)})",returnByValue:true});
  const inspected=JSON.parse(layout.result.value);
  if(inspected.overflow.length)throw Error(book.courseId+': overflowing content '+inspected.overflow.join(','));
  const print=await send('Page.printToPDF',{printBackground:true,preferCSSPageSize:true,displayHeaderFooter:true,headerTemplate:`<div style="width:100%;margin:0 18mm;font-family:Arial;font-size:8px;color:#657d70;display:flex;justify-content:space-between"><span>OpenLearning</span><span>${escapeHtml(book.subject)} · ${escapeHtml(book.edition)}</span></div>`,footerTemplate:'<div style="width:100%;margin:0 18mm;font-family:Arial;font-size:8px;color:#657d70;display:flex;justify-content:space-between"><span>Original text · CC BY-SA 4.0 / Code · MIT</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>',generateTaggedPDF:true,generateDocumentOutline:true,transferMode:'ReturnAsStream'});
  const chunks=[];
  while(true){const chunk=await send('IO.read',{handle:print.stream,size:1024*1024});chunks.push(Buffer.from(chunk.data,chunk.base64Encoded?'base64':'utf8'));if(chunk.eof)break;}
  await send('IO.close',{handle:print.stream});const pdf=Buffer.concat(chunks);
  const pages=(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length;
  if(pages<20)throw Error(book.courseId+': output is unexpectedly short ('+pages+' pages).');
  const pdfPath=join(output,book.courseId+'-study-guide.pdf');await writeFile(pdfPath+'.tmp',pdf);await rename(pdfPath+'.tmp',pdfPath);
  catalog.set(book.courseId,{id:book.courseId+'-study-guide',courseId:book.courseId,title:book.title,description:book.description,href:'/study-guides/'+book.courseId+'-study-guide.pdf',htmlHref:'/study-guides/'+book.courseId+'.html',sourcePath:'study-guides/books/'+book.courseId+'.json',license:'CC-BY-SA-4.0',codeLicense:'MIT',edition:book.edition,reviewedAt:book.reviewedAt,pages,...metrics,bytes:pdf.length,sourceSha256,renderingSha256,pdfSha256:createHash('sha256').update(pdf).digest('hex')});
  console.log(book.courseId+': '+pages+' pages, '+metrics.words+' prose words, '+metrics.diagrams+' diagrams, '+metrics.exercises+' exercises, '+Math.round(pdf.length/1024)+' KiB');
 }
 await writeFile(join(root,'content-library/study-guides.json'),JSON.stringify({schemaVersion:2,reviewedAt:'2026-12-01',guides:guideIds.map(id=>catalog.get(id)).filter(Boolean)},null,2)+'\n');
}finally{
 for(const item of pending.values()){clearTimeout(item.timer);item.reject(Error('Chrome closed'));}pending.clear();socket?.close();child.kill();await wait(250);await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:150});
}
