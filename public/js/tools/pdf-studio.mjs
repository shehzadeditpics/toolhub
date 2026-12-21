import * as pdfjs from '/js/vendor/pdf.min.mjs';

pdfjs.GlobalWorkerOptions.workerSrc =
'/js/vendor/pdf.worker.min.mjs';

const {PDFDocument, rgb, degrees, StandardFonts} = window.PDFLib;
const $ = id => document.getElementById(id);

const canvas = $('pdf-canvas');
const overlay = $('pdf-overlay');
const ctx = overlay.getContext('2d');

let bytes = null;
let viewer = null;
let filename = 'document.pdf';
let page = 1;
let mode = 'select';
let viewport = null;
let marks = [];
let undo = [];
let redo = [];
let drawing = null;
let busy = false;
let imageData = null;
let selected = -1;

function status(text){
 $('pdf-status').textContent = text;
}

function snapshot(){
 undo.push({bytes,marks:structuredClone(marks),page});
 if(undo.length>20)undo.shift();
 redo=[];
}

function options(data){
 return {
 data:data.slice(),
 cMapUrl:'/js/vendor/pdf-assets/cmaps/',
 cMapPacked:true,
 standardFontDataUrl:'/js/vendor/pdf-assets/standard_fonts/',
 wasmUrl:'/js/vendor/pdf-assets/wasm/',
 iccUrl:'/js/vendor/pdf-assets/iccs/',
 isEvalSupported:false
 };
}

async function refresh(){
 if(viewer)await viewer.destroy();
 viewer=await pdfjs.getDocument(options(bytes)).promise;
 page=Math.max(1,Math.min(page,viewer.numPages));
 await render();
}

async function run(fn){
 if(busy)return;
 busy=true;
 try{
 await fn();
 }catch(e){
 status('Error: '+e.message);
 alert(e.message);
 }finally{
 busy=false;
 }
}

async function openFile(file){
 if(!file)return;
 if(file.size>50*1024*1024){
 alert('Maximum file size is 50 MB.');
 return;
 }
 await run(async()=>{
 const data=new Uint8Array(await file.arrayBuffer());
 const doc=await PDFDocument.load(data);
 bytes=data;
 filename=file.name;
 page=1;
 marks=[];
 undo=[];
 redo=[];
 selected=-1;
 $('pdf-name').textContent=filename;
 $('pdf-welcome').hidden=true;
 $('pdf-workspace').hidden=false;
 await refresh();
 status('PDF loaded successfully.');
 });
}

async function render(){
 if(!viewer)return;

 const p=await viewer.getPage(page);
 const base=p.getViewport({scale:1});
 const zoom=$('pdf-zoom').value;

 let scale=zoom==='fit'
 ?Math.max(0.1,($('pdf-scroll').clientWidth-36)/base.width)
 :Number(zoom);

 scale=Math.min(scale,3000/Math.max(base.width,base.height));

 viewport=p.getViewport({scale});

 canvas.width=Math.ceil(viewport.width);
 canvas.height=Math.ceil(viewport.height);
 overlay.width=canvas.width;
 overlay.height=canvas.height;

 await p.render({
 canvas,
 canvasContext:canvas.getContext('2d'),
 viewport
 }).promise;

 $('pdf-page').value=page;
 $('pdf-page').max=viewer.numPages;
 $('pdf-count').textContent='/ '+viewer.numPages;
 $('pdf-prev').disabled=page<=1;
 $('pdf-next').disabled=page>=viewer.numPages;

 sidebar();
 redraw();
}

function sidebar(){
 const box=$('pdf-sidebar');
 box.replaceChildren();

 for(let i=1;i<=viewer.numPages;i++){
 const button=document.createElement('button');
 button.textContent='▤ Page '+i;
 button.classList.toggle('active',i===page);
 button.onclick=()=>go(i);
 box.appendChild(button);
 }
}

function go(n){
 if(!viewer)return;
 run(async()=>{
 page=Math.max(1,Math.min(n,viewer.numPages));
 selected=-1;
 await render();
 });
}

function point(e){
 const r=overlay.getBoundingClientRect();
 return {
 x:(e.clientX-r.left)/r.width,
 y:(e.clientY-r.top)/r.height
 };
}

function color(){
 return $('pdf-color').value;
}

function size(){
 return Math.max(8,Math.min(100,
 Number($('pdf-size').value)||18));
}

function paint(m){
 const w=overlay.width;
 const h=overlay.height;
 const x=m.x*w;
 const y=m.y*h;
 const mw=(m.w||0)*w;
 const mh=(m.h||0)*h;

 ctx.save();
 ctx.strokeStyle=m.color;
 ctx.fillStyle=m.color;

 if(m.type==='text'||m.type==='note'){
 ctx.font=`${m.size*viewport.scale}px Arial`;
 ctx.textBaseline='top';
 ctx.fillText(m.text,x,y);
 }

 if(m.type==='rectangle'){
 ctx.lineWidth=2;
 ctx.strokeRect(x,y,mw,mh);
 }

 if(m.type==='highlight'){
 ctx.globalAlpha=.35;
 ctx.fillStyle='#ffff00';
 ctx.fillRect(x,y,mw,mh);
 }

 if(m.type==='draw'||m.type==='signature'){
 ctx.lineWidth=m.type==='signature'?2.5:2;
 ctx.lineCap='round';
 ctx.lineJoin='round';
 ctx.beginPath();

 m.points.forEach((p,i)=>{
 if(i===0)ctx.moveTo(p.x*w,p.y*h);
 else ctx.lineTo(p.x*w,p.y*h);
 });

 ctx.stroke();
 }

 if(m.type==='image'&&m.preview){
 ctx.drawImage(m.preview,x,y,mw,mh);
 }

 ctx.restore();
}

function redraw(){
 ctx.clearRect(0,0,overlay.width,overlay.height);

 marks.forEach((m,i)=>{
 if(m.page!==page)return;
 paint(m);

 if(i===selected&&m.type!=='draw'&&m.type!=='signature'){
 ctx.save();
 ctx.strokeStyle='#2563eb';
 ctx.setLineDash([5,4]);
 ctx.strokeRect(
 m.x*overlay.width,
 m.y*overlay.height,
 (m.w||.2)*overlay.width,
 (m.h||.04)*overlay.height
 );
 ctx.restore();
 }
 });

 if(drawing)paint(drawing);
}

function setMode(value){
 mode=value;
 selected=-1;

 document.querySelectorAll('#pdf-studio [data-mode]')
 .forEach(b=>b.classList.toggle('active',b.dataset.mode===mode));

 overlay.style.cursor=mode==='select'?'default':'crosshair';
 overlay.style.touchAction=mode==='select'?'pan-x pan-y':'none';

 status(mode==='select'?'Select an annotation.':'Mode: '+mode);
 redraw();
}

document.querySelectorAll('#pdf-studio [data-mode]')
.forEach(b=>{
 b.onclick=()=>{
 setMode(b.dataset.mode);
 if(mode==='image')$('pdf-image-file').click();
 };
});

overlay.onpointerdown=e=>{
 if(!viewer||busy)return;
 const p=point(e);

 if(mode==='select'){
 selected=marks.findLastIndex(m=>
 m.page===page&&
 m.type!=='draw'&&m.type!=='signature'&&
 p.x>=m.x&&p.x<=m.x+(m.w||.2)&&
 p.y>=m.y&&p.y<=m.y+(m.h||.04)
 );
 redraw();
 return;
 }

 if(mode==='text'||mode==='note'){
 const text=prompt(mode==='note'?'Enter note':'Enter text');
 if(!text)return;

 

 snapshot();

 marks.push({
 type:mode,page,x:p.x,y:p.y,text,fontFamily:$('pdf-font').value,color:color(),size:size(),
 w:Math.min(.8,text.length*size()*.55/
 (overlay.width/viewport.scale)),
 h:size()*viewport.scale/overlay.height
 });

 redraw();
 return;
 }

 if(mode==='image'){
 if(!imageData){
 $('pdf-image-file').click();
 return;
 }

 snapshot();

 marks.push({
 type:'image',page,x:p.x,y:p.y,
 w:.25,h:.25*overlay.width/overlay.height*
 imageData.height/imageData.width,
 data:imageData.data,mime:imageData.mime
 });

 hydrate().then(redraw);
 return;
 }

 overlay.setPointerCapture(e.pointerId);

 drawing={
 type:mode,page,x:p.x,y:p.y,
 start:p,w:0,h:0,color:color(),
 size:size(),points:[p]
 };
};

overlay.onpointermove=e=>{
 if(!drawing)return;
 const p=point(e);

 if(drawing.type==='draw'||drawing.type==='signature'){
 drawing.points.push(p);
 }else{
 drawing.x=Math.min(drawing.start.x,p.x);
 drawing.y=Math.min(drawing.start.y,p.y);
 drawing.w=Math.abs(p.x-drawing.start.x);
 drawing.h=Math.abs(p.y-drawing.start.y);
 }

 redraw();
};

overlay.onpointerup=()=>{
 if(!drawing)return;
 snapshot();
 marks.push(drawing);
 drawing=null;
 redraw();
};

overlay.onpointercancel=()=>{
 drawing=null;
 redraw();
};

async function hydrate(){
 for(const m of marks){
 if(m.type!=='image')continue;
 const img=new Image();
 img.src=m.data;
 await img.decode();
 Object.defineProperty(m,'preview',{
 value:img,writable:true,configurable:true,
 enumerable:false
 });
 }
}

$('pdf-image-file').onchange=async e=>{
 const file=e.target.files[0];
 if(!file)return;

 if(file.size>5*1024*1024){
 alert('Maximum image size is 5 MB.');
 return;
 }

 const data=await new Promise(resolve=>{
 const reader=new FileReader();
 reader.onload=()=>resolve(reader.result);
 reader.readAsDataURL(file);
 });

 const img=new Image();
 img.src=data;
 await img.decode();

 imageData={
 data,mime:file.type,
 width:img.width,height:img.height
 };

 status('Tap the PDF to place your image.');
};

function pdfColor(hex){
 return rgb(
 parseInt(hex.slice(1,3),16)/255,
 parseInt(hex.slice(3,5),16)/255,
 parseInt(hex.slice(5,7),16)/255
 );
}

async function build(){
 const doc=await PDFDocument.load(bytes);
 const font=await doc.embedFont(StandardFonts.Helvetica);

 for(const m of marks){
 const p=doc.getPage(m.page-1);
 const source=await viewer.getPage(m.page);
 const v=source.getViewport({scale:1});

 const xy=(x,y)=>v.convertToPdfPoint(x*v.width,y*v.height);
 const [x,y]=xy(m.x,m.y);
 const c=pdfColor(m.color||'#111111');

 if(m.type==='text'||m.type==='note'){
 const [tx,ty]=xy(m.x,m.y+m.size/v.height);
 p.drawText(m.text,{
 x:tx,y:ty,size:m.size,font,color:c,
 rotate:degrees(source.rotate)
 });
 }

 if(m.type==='draw'||m.type==='signature'){
 for(let i=1;i<m.points.length;i++){
 const a=xy(m.points[i-1].x,m.points[i-1].y);
 const b=xy(m.points[i].x,m.points[i].y);

 p.drawLine({
 start:{x:a[0],y:a[1]},
 end:{x:b[0],y:b[1]},
 thickness:2,color:c
 });
 }
 }

 if(m.type==='rectangle'||m.type==='highlight'){
 const a=xy(m.x,m.y);
 const b=xy(m.x+m.w,m.y+m.h);

 p.drawRectangle({
 x:Math.min(a[0],b[0]),
 y:Math.min(a[1],b[1]),
 width:Math.abs(a[0]-b[0]),
 height:Math.abs(a[1]-b[1]),
 ...(m.type==='highlight'
 ?{color:rgb(1,1,0),opacity:.35}
 :{borderColor:c,borderWidth:2})
 });
 }

 if(m.type==='image'){
 const img=m.mime==='image/png'
 ?await doc.embedPng(m.data)
 :await doc.embedJpg(m.data);

 const a=xy(m.x,m.y);
 const b=xy(m.x+m.w,m.y+m.h);

 p.drawImage(img,{
 x:Math.min(a[0],b[0]),
 y:Math.min(a[1],b[1]),
 width:Math.abs(a[0]-b[0]),
 height:Math.abs(a[1]-b[1])
 });
 }
 }

 return doc;
}

function download(data,name){
 const blob=new Blob([data],{type:'application/pdf'});
 const url=URL.createObjectURL(blob);
 const a=document.createElement('a');
 a.href=url;
 a.download=name;
 a.click();
 setTimeout(()=>URL.revokeObjectURL(url),30000);
}

$('pdf-export').onclick=()=>run(async()=>{
 status('Exporting PDF...');
 const doc=await build();
 download(await doc.save(),
 filename.replace(/\.pdf$/i,'')+'-edited.pdf');
 status('PDF exported.');
});

async function changePages(fn){
 await run(async()=>{
 const doc=await build();
 const old={bytes,marks:structuredClone(marks),page};

 await fn(doc);

 const result=await doc.save();
 undo.push(old);
 if(undo.length>20)undo.shift();

 redo=[];
 bytes=result;
 marks=[];
 selected=-1;

 await refresh();
 status('Pages updated.');
 });
}

$('pdf-rotate').onclick=()=>changePages(async doc=>{
 const p=doc.getPage(page-1);
 p.setRotation(degrees((p.getRotation().angle+90)%360));
});

$('pdf-delete').onclick=()=>{
 if(viewer.numPages===1){
 alert('Cannot delete the last page.');
 return;
 }
 if(confirm('Delete this page?')){
 changePages(async doc=>doc.removePage(page-1));
 }
};

$('pdf-duplicate').onclick=()=>changePages(async doc=>{
 const [copy]=await doc.copyPages(doc,[page-1]);
 doc.insertPage(page,copy);
});

function move(direction){
 const target=page-1+direction;
 if(target<0||target>=viewer.numPages)return;

 changePages(async doc=>{
 const original=doc.getPage(page-1);
 doc.removePage(page-1);
 doc.insertPage(target,original);
 page=target+1;
 });
}

$('pdf-up').onclick=()=>move(-1);
$('pdf-down').onclick=()=>move(1);

$('pdf-extract').onclick=()=>run(async()=>{
 const source=await build();
 const output=await PDFDocument.create();
 const [p]=await output.copyPages(source,[page-1]);
 output.addPage(p);
 download(await output.save(),'page-'+page+'.pdf');
});

$('pdf-merge').onclick=()=>$('pdf-merge-file').click();

$('pdf-merge-file').onchange=e=>{
 const files=Array.from(e.target.files);
 if(!files.length)return;

 changePages(async doc=>{
 for(const file of files){
 const source=await PDFDocument.load(
 await file.arrayBuffer());
 const pages=await doc.copyPages(
 source,source.getPageIndices());
 pages.forEach(p=>doc.addPage(p));
 }
 });

 e.target.value='';
};

async function restore(from,to){
 if(!from.length)return;

 await run(async()=>{
 to.push({bytes,marks:structuredClone(marks),page});
 const state=from.pop();
 bytes=state.bytes;
 marks=state.marks;
 page=state.page;
 selected=-1;
 await hydrate();
 await refresh();
 });
}

$('pdf-undo').onclick=()=>restore(undo,redo);
$('pdf-redo').onclick=()=>restore(redo,undo);

$('pdf-search').onclick=()=>run(async()=>{
 const query=prompt('Search PDF text');
 if(!query)return;

 status('Searching...');

 for(let i=1;i<=viewer.numPages;i++){
 const p=await viewer.getPage(i);
 const content=await p.getTextContent();

 const text=content.items
 .map(x=>x.str||'').join(' ');

 if(text.toLowerCase().includes(query.toLowerCase())){
 page=i;
 await render();
 status('Text found on page '+i);
 return;
 }
 }

 status('Text not found.');
});

const remove=document.createElement('button');
remove.textContent='Delete Mark';
$('pdf-toolmenu').appendChild(remove);

remove.onclick=()=>{
 if(selected<0)return;
 snapshot();
 marks.splice(selected,1);
 selected=-1;
 redraw();
};

document.addEventListener('keydown',e=>{
 if(e.key==='Delete'&&selected>=0&&
 !['INPUT','TEXTAREA'].includes(e.target.tagName)){
 remove.click();
 }
});

$('pdf-sidebar-toggle').onclick=()=>{
 $('pdf-sidebar').hidden=!$('pdf-sidebar').hidden;
 go(page);
};

$('pdf-tools').onclick=()=>{
 $('pdf-toolmenu').hidden=!$('pdf-toolmenu').hidden;
};

$('pdf-prev').onclick=()=>go(page-1);
$('pdf-next').onclick=()=>go(page+1);
$('pdf-page').onchange=e=>go(Number(e.target.value)||1);
$('pdf-zoom').onchange=()=>go(page);

function zoomBy(direction){
 const z=$('pdf-zoom');
 z.selectedIndex=Math.max(0,
 Math.min(z.options.length-1,z.selectedIndex+direction));
 go(page);
}

$('pdf-plus').onclick=()=>zoomBy(1);
$('pdf-minus').onclick=()=>zoomBy(-1);

$('pdf-close').onclick=()=>run(async()=>{
 if(!confirm('Close this PDF? Export any changes first.'))return;
 if(viewer)await viewer.destroy();
 viewer=null;
 bytes=null;
 marks=[];
 undo=[];
 redo=[];
 $('pdf-workspace').hidden=true;
 $('pdf-welcome').hidden=false;
 $('pdf-file').value='';
});

$('pdf-drop').onclick=()=>$('pdf-file').click();

$('pdf-drop').onkeydown=e=>{
 if(e.key==='Enter'||e.key===' '){
 e.preventDefault();
 $('pdf-file').click();
 }
};

$('pdf-file').onchange=e=>openFile(e.target.files[0]);

$('pdf-drop').ondragover=e=>{
 e.preventDefault();
 $('pdf-drop').classList.add('dragover');
};

$('pdf-drop').ondragleave=()=>{
 $('pdf-drop').classList.remove('dragover');
};

$('pdf-drop').ondrop=e=>{
 e.preventDefault();
 $('pdf-drop').classList.remove('dragover');
 openFile(e.dataTransfer.files[0]);
};

setMode('select');

$('pdf-fullscreen').onclick=()=>{
 const workspace=$('pdf-workspace');
 const active=workspace.classList.toggle('pdf-fullscreen');

 document.body.style.overflow=active?'hidden':'';

 $('pdf-fullscreen').textContent=
 active?'✕ Exit Fullscreen':'⛶ Fullscreen';

 requestAnimationFrame(()=>go(page));
};

document.addEventListener('keydown',e=>{
 if(e.key==='Escape' &&
 $('pdf-workspace').classList.contains('pdf-fullscreen')){
 $('pdf-fullscreen').click();
 }
});

$('pdf-close').addEventListener('click',()=>{
 $('pdf-workspace').classList.remove('pdf-fullscreen');
 document.body.style.overflow='';
 $('pdf-fullscreen').textContent='⛶ Fullscreen';
});


// Unicode rendering V2
function studioFont(m){
 return {
  urdu:'StudioUrdu',
  arabic:'StudioArabic',
  english:'StudioEnglish'
 }[m.fontFamily] || 'StudioEnglish';
}

function unicodeMark(m){
 return (m.type==='text'||m.type==='note') &&
 (/[^\x20-\x7E]/.test(m.text) ||
 m.fontFamily==='urdu' ||
 m.fontFamily==='arabic');
}

async function textBitmap(m){
 const family=studioFont(m);
 await document.fonts.load(`${m.size}px ${family}`,m.text);

 const c=document.createElement('canvas');
 const g=c.getContext('2d');
 const scale=4;
 const font=`${m.size*scale}px ${family}, sans-serif`;

 g.font=font;
 const metrics=g.measureText(m.text);
 const pad=m.size*scale*.4;

 c.width=Math.ceil(metrics.width+pad*2);
 c.height=Math.ceil(
 Math.max(m.size*scale*2.5,
 (metrics.actualBoundingBoxAscent||0)+
 (metrics.actualBoundingBoxDescent||0)+pad*2)
 );

 g.font=font;
 g.fillStyle=m.color||'#111111';
 g.textAlign='left';
 g.direction=/[\u0600-\u06ff]/.test(m.text)?'rtl':'ltr';
 g.textBaseline='alphabetic';

 g.fillText(m.text,pad,
 pad+(metrics.actualBoundingBoxAscent||m.size*scale));

 return {canvas:c,width:c.width/scale,height:c.height/scale};
}

const originalPaintV2=paint;

paint=function(m){
 if(!unicodeMark(m)){
 originalPaintV2(m);
 return;
 }

 const family=studioFont(m);
 ctx.save();
 ctx.font=`${m.size*viewport.scale}px ${family}, sans-serif`;
 ctx.fillStyle=m.color||'#111111';
 ctx.textAlign='left';
 ctx.textBaseline='top';
 ctx.direction=/[\u0600-\u06ff]/.test(m.text)?'rtl':'ltr';
 ctx.fillText(m.text,m.x*overlay.width,m.y*overlay.height);
 ctx.restore();
};

Promise.allSettled([
 document.fonts.load('18px StudioUrdu'),
 document.fonts.load('18px StudioArabic'),
 document.fonts.load('18px StudioEnglish')
]).then(()=>{if(viewer)redraw();});

const originalBuildV2=build;

build=async function(){
 const originalMarks=marks;
 const unicode=originalMarks.filter(unicodeMark);

 marks=originalMarks.filter(m=>!unicodeMark(m));

 try{
 const doc=await originalBuildV2();

 for(const m of unicode){
 const source=await viewer.getPage(m.page);
 const v=source.getViewport({scale:1});
 const bitmap=await textBitmap(m);
 const image=await doc.embedPng(
 bitmap.canvas.toDataURL('image/png')
 );

 const [x,y]=v.convertToPdfPoint(
 m.x*v.width,
 m.y*v.height+bitmap.height
 );

 doc.getPage(m.page-1).drawImage(image,{
 x,y,
 width:bitmap.width,
 height:bitmap.height,
 rotate:degrees(source.rotate)
 });
 }

 return doc;
 }finally{
 marks=originalMarks;
 }
};

