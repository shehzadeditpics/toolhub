(() => {
'use strict';

const $ = id => document.getElementById(id);
const root = $('qr-studio');
if (!root) return;

const types = {
Website:[['url','Website URL','url']],
Text:[['text','Your Text','textarea']],
'Wi-Fi':[
['ssid','Network Name'],
['password','Password','password'],
['security','Security','select',['WPA','WEP','nopass']]
],
Contact:[
['name','Full Name'],
['phone','Phone','tel'],
['email','Email','email'],
['company','Company']
],
Email:[
['email','Email Address','email'],
['subject','Subject'],
['message','Message','textarea']
],
Phone:[['phone','Phone Number','tel']],
SMS:[['phone','Phone Number','tel'],['message','Message']],
WhatsApp:[['phone','Number with Country Code','tel'],['message','Message']],
Social:[['url','Social Profile URL','url']],
Location:[['lat','Latitude'],['lng','Longitude']],
Event:[
['title','Event Name'],
['start','Start','datetime-local'],
['end','End','datetime-local'],
['location','Location']
],
Payment:[['url','Payment Link','url']],
'App Store':[['url','App Store URL','url']]
};

const defaults = {
fg:'#0f172a',bg:'#ffffff',fg2:'#2563eb',
eye:'#0f172a',gradient:'solid',
dots:'square',corner:'square',
level:'M',size:'1024',dpi:'300',
caption:'',frame:'none',logo:''
};

const presets = [
['Classic','#0f172a','square','square'],
['Soft Blue','#2563eb','rounded','extra-rounded'],
['Dots','#334155','dots','dot'],
['Teal','#0f766e','rounded','dot'],
['Sunset','#c2410c','classy-rounded','extra-rounded'],
['Berry','#be185d','dots','extra-rounded'],
['Forest','#166534','rounded','square'],
['Indigo','#4338ca','classy','square']
];

let items = [{
type:'Website',
values:{url:'https://example.com'},
design:{...defaults}
}];

let index = 0;
let timer;
let revision = 0;

const active = () => items[index];

function status(text,error=false){
$('qr-status').textContent=text;
$('qr-status').style.color=error?'#dc2626':'#16a34a';
}

function wifiEscape(s){
return String(s||'').replace(/[\\;,":]/g,'\\$&');
}

function lineEscape(s){
return String(s||'').replace(/\\/g,'\\\\')
.replace(/\r?\n/g,'\\n')
.replace(/;/g,'\\;').replace(/,/g,'\\,');
}

function payload(item){
const v=item.values;
const required=x=>{
if(!String(x||'').trim())
throw new Error('Complete the required fields.');
return String(x).trim();
};

const phone=()=>{
const p=required(v.phone).replace(/[\s()-]/g,'');
if(!/^\+?\d{5,15}$/.test(p))
throw new Error('Enter a valid phone number.');
return p;
};

switch(item.type){
case 'Website':
case 'Social':
case 'Payment':
case 'App Store':{
const u=new URL(required(v.url));
if(!['https:','http:'].includes(u.protocol))
throw new Error('Use an HTTP or HTTPS URL.');
return u.href;
}
case 'Text':return required(v.text);
case 'Wi-Fi':
return `WIFI:T:${v.security||'WPA'};S:${wifiEscape(required(v.ssid))};P:${wifiEscape(v.password)};;`;
case 'Contact':
return [
'BEGIN:VCARD','VERSION:3.0',
'FN:'+lineEscape(required(v.name)),
'N:'+lineEscape(v.name)+';;;;',
'TEL:'+lineEscape(v.phone),
'EMAIL:'+lineEscape(v.email),
'ORG:'+lineEscape(v.company),
'END:VCARD'
].join('\r\n');
case 'Email':
return 'mailto:'+required(v.email)+
'?subject='+encodeURIComponent(v.subject||'')+
'&body='+encodeURIComponent(v.message||'');
case 'Phone':return 'tel:'+phone();
case 'SMS':
return 'SMSTO:'+phone()+':'+(v.message||'');
case 'WhatsApp':
return 'https://wa.me/'+phone().replace(/^\+/,'')+
'?text='+encodeURIComponent(v.message||'');
case 'Location':{
const lat=Number(required(v.lat));
const lng=Number(required(v.lng));
if(!Number.isFinite(lat)||!Number.isFinite(lng)||
Math.abs(lat)>90||Math.abs(lng)>180)
throw new Error('Invalid coordinates.');
return `geo:${lat},${lng}`;
}
case 'Event':{
const start=new Date(required(v.start));
const end=new Date(required(v.end));
if(!Number.isFinite(+start)||!Number.isFinite(+end)||end<=start)
throw new Error('Check event dates.');
const date=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
return [
'BEGIN:VCALENDAR','VERSION:2.0',
'PRODID:-//ToolHub//QR Studio//EN',
'BEGIN:VEVENT',
'UID:'+crypto.randomUUID()+'@toolhub',
'DTSTAMP:'+date(new Date()),
'SUMMARY:'+lineEscape(required(v.title)),
'DTSTART:'+date(start),
'DTEND:'+date(end),
'LOCATION:'+lineEscape(v.location),
'END:VEVENT','END:VCALENDAR'
].join('\r\n');
}
}
}

function fields(){
const item=active();
$('qr-fields').replaceChildren();

for(const [key,label,type='text',options] of types[item.type]){
const l=document.createElement('label');
l.textContent=label;

const el=document.createElement(
type==='textarea'?'textarea':
type==='select'?'select':'input'
);

if(el.tagName==='INPUT')el.type=type;

if(options){
options.forEach(o=>el.add(new Option(o,o)));
}

el.value=item.values[key]??options?.[0]??'';
item.values[key]=el.value;
el.maxLength=4000;

el.addEventListener('input',()=>{
item.values[key]=el.value;
schedule();
});

l.appendChild(el);
$('qr-fields').appendChild(l);
}

$('qr-types').querySelectorAll('button').forEach(b=>{
b.classList.toggle('active',b.textContent===item.type);
});
}

for(const name of Object.keys(types)){
const b=document.createElement('button');
b.className='chip';
b.textContent=name;
b.onclick=()=>{
active().type=name;
active().values={};
fields();
schedule();
};
$('qr-types').appendChild(b);
}

function options(item,size){
const data=payload(item);
const d=item.design;
const level=d.logo?'H':d.level;
const matrix=QRCode.create(data,{errorCorrectionLevel:level});
const n=matrix.modules.size;
const margin=Math.ceil(size*4/(n+8));

const dotsOptions={
type:d.dots,color:d.fg
};

if(d.gradient!=='solid'){
dotsOptions.gradient={
type:d.gradient,
rotation:Math.PI/4,
colorStops:[
{offset:0,color:d.fg},
{offset:1,color:d.fg2}
]
};
}

return {
width:size,height:size,type:'svg',
data,margin,
qrOptions:{errorCorrectionLevel:level},
dotsOptions,
cornersSquareOptions:{
type:d.corner,color:d.eye
},
cornersDotOptions:{
type:d.corner==='dot'?'dot':'square',
color:d.eye
},
backgroundOptions:{color:d.bg},
image:d.logo||undefined,
imageOptions:{
hideBackgroundDots:true,
imageSize:0.16,margin:3
}
};
}

function luminance(hex){
const c=hex.slice(1).match(/../g).map(x=>{
const v=parseInt(x,16)/255;
return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
});
return c[0]*.2126+c[1]*.7152+c[2]*.0722;
}

function contrast(a,b){
const x=luminance(a),y=luminance(b);
return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}

async function render(){
const rev=++revision;
try{
const item=active();
const d=item.design;
const data=payload(item);
const opts=options(item,280);

const qr=new QRCodeStyling(opts);
const holder=document.createElement('div');
qr.append(holder);

if(rev!==revision)return;

$('qr-preview').replaceChildren(holder);

if(d.frame!=='none'&&d.caption){
const caption=document.createElement('div');
caption.textContent=d.caption;
caption.style.cssText='text-align:center;font-weight:700;padding:8px;background:'+d.bg+';color:'+d.fg;
if(d.frame==='top')holder.prepend(caption);
else holder.append(caption);
}

const matrix=QRCode.create(data,{
errorCorrectionLevel:opts.qrOptions.errorCorrectionLevel
});

$('qr-info').textContent=
`Version ${matrix.version} · ${matrix.modules.size} × ${matrix.modules.size} modules · Correction ${opts.qrOptions.errorCorrectionLevel}`;

$('qr-count').textContent=data.length+' characters';

const colors=[d.fg,d.eye];
if(d.gradient!=='solid')colors.push(d.fg2);

const ratio=Math.min(...colors.map(c=>contrast(c,d.bg)));
const inverted=colors.some(c=>luminance(c)>luminance(d.bg));

$('qr-health').textContent=
(ratio>=7&&!inverted?'Good contrast':
ratio>=4.5&&!inverted?'Moderate contrast':
'Warning: low or inverted contrast')+
` · ${ratio.toFixed(1)}:1 · Test with a camera.`;

$('qr-health').style.color=
ratio>=4.5&&!inverted?'#16a34a':'#d97706';

status('QR code generated.');
savedCards();

}catch(e){
$('qr-preview').replaceChildren();
$('qr-info').textContent='';
$('qr-health').textContent='Enter valid content.';
status(e.message,true);
}
}

function schedule(){
clearTimeout(timer);
timer=setTimeout(render,180);
}

function sync(){
for(const key of Object.keys(defaults)){
const el=$('qr-'+key);
if(el&&key!=='logo')el.value=active().design[key];
}
fields();
schedule();
}

for(const key of Object.keys(defaults)){
const el=$('qr-'+key);
if(el&&key!=='logo'){
el.addEventListener('input',()=>{
active().design[key]=el.value;
schedule();
});
}
}

for(const [name,color,dots,corner] of presets){
const b=document.createElement('button');
b.className='preset';

const preview=document.createElement('div');
const sample=new QRCodeStyling({
width:45,height:45,type:'svg',
data:'ToolHub',
dotsOptions:{color,type:dots},
cornersSquareOptions:{color,type:corner},
backgroundOptions:{color:'#ffffff'}
});
sample.append(preview);

const label=document.createElement('span');
label.textContent=name;
b.append(preview,label);

b.onclick=()=>{
Object.assign(active().design,{
fg:color,eye:color,dots,corner,
gradient:'solid'
});
$('qr-presets').querySelectorAll('button')
.forEach(x=>x.classList.remove('active'));
b.classList.add('active');
sync();
};
$('qr-presets').appendChild(b);
}

$('qr-logo').onchange=async()=>{
try{
const file=$('qr-logo').files[0];
if(!file)return;
if(file.size>2*1024*1024)
throw new Error('Logo must be under 2 MB.');

if(!['image/png','image/jpeg','image/webp'].includes(file.type))
throw new Error('Unsupported logo format.');

const item=active();
const reader=new FileReader();

reader.onload=()=>{
item.design.logo=reader.result;
item.design.level='H';
sync();
};
reader.readAsDataURL(file);

}catch(e){status(e.message,true);}
};

$('qr-remove-logo').onclick=()=>{
active().design.logo='';
$('qr-logo').value='';
schedule();
};

$('qr-reset').onclick=()=>{
active().design={...defaults};
$('qr-logo').value='';
sync();
};

function savedCards(){
const holder=$('qr-saved');
holder.replaceChildren();

items.forEach((item,i)=>{
const b=document.createElement('button');
if(i===index)b.classList.add('active');

const thumb=document.createElement('div');
try{
new QRCodeStyling(options(item,80)).append(thumb);
}catch(e){
thumb.textContent='Empty';
}

const title=document.createElement('div');
title.textContent=`#${i+1} · ${item.type}`;

b.append(thumb,title);
b.onclick=()=>{
index=i;
$('qr-logo').value='';
sync();
};
holder.appendChild(b);
});
}

$('qr-add').onclick=()=>{
if(items.length>=30){
status('Maximum 30 QR codes per session.',true);
return;
}
items.push({
type:active().type,
values:{},
design:{...active().design}
});
index=items.length-1;
sync();
savedCards();
};

$('qr-delete').onclick=()=>{
if(items.length===1){
status('Keep at least one QR code.',true);
return;
}
items.splice(index,1);
index=Math.max(0,index-1);
sync();
savedCards();
};

function download(blob,name){
const url=URL.createObjectURL(blob);
const a=document.createElement('a');
a.href=url;
a.download=name;
document.body.appendChild(a);
a.click();
a.remove();
setTimeout(()=>URL.revokeObjectURL(url),3000);
}

async function raw(item,format){
const d=item.design;
const size=Number(d.size);
const qr=new QRCodeStyling(options(item,size));
const blob=await qr.getRawData(format);

if(!blob)throw new Error('QR export failed.');
if(d.frame==='none'||!d.caption)return blob;

const extra=Math.round(size*.12);

if(format==='svg'){
const doc=new DOMParser().parseFromString(
await blob.text(),'image/svg+xml'
);
const svg=doc.documentElement;
const ns='http://www.w3.org/2000/svg';

svg.setAttribute('width',size);
svg.setAttribute('height',size+extra);
svg.setAttribute('viewBox',`0 0 ${size} ${size+extra}`);

const group=doc.createElementNS(ns,'g');

while(svg.firstChild)
group.appendChild(svg.firstChild);

if(d.frame==='top')
group.setAttribute('transform',`translate(0 ${extra})`);

const bg=doc.createElementNS(ns,'rect');
bg.setAttribute('width',size);
bg.setAttribute('height',size+extra);
bg.setAttribute('fill',d.bg);

const text=doc.createElementNS(ns,'text');
text.setAttribute('x',size/2);
text.setAttribute('y',d.frame==='top'?extra*.68:size+extra*.68);
text.setAttribute('text-anchor','middle');
text.setAttribute('font-size',size*.045);
text.setAttribute('font-family','sans-serif');
text.setAttribute('fill',d.fg);
text.textContent=d.caption;

svg.append(bg,group,text);

return new Blob([
new XMLSerializer().serializeToString(svg)
],{type:'image/svg+xml'});
}

const bitmap=await createImageBitmap(blob);
const canvas=document.createElement('canvas');
canvas.width=size;
canvas.height=size+extra;

const ctx=canvas.getContext('2d');
ctx.fillStyle=d.bg;
ctx.fillRect(0,0,canvas.width,canvas.height);
ctx.drawImage(bitmap,0,d.frame==='top'?extra:0,size,size);
bitmap.close();

ctx.fillStyle=d.fg;
ctx.textAlign='center';
ctx.font=`bold ${Math.round(size*.045)}px sans-serif`;
ctx.fillText(d.caption,size/2,
d.frame==='top'?extra*.68:size+extra*.68,size*.9);

return new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
}

async function pdfExport(list){
const {jsPDF}=window.jspdf;
let doc;

for(const item of list){
const blob=await raw(item,'png');
const image=await createImageBitmap(blob);
const dpi=Number(item.design.dpi);
const w=image.width/dpi*25.4;
const h=image.height/dpi*25.4;
image.close();

if(!doc){
doc=new jsPDF({
unit:'mm',format:[w,h],
orientation:w>h?'landscape':'portrait'
});
}else{
doc.addPage([w,h],w>h?'landscape':'portrait');
}

doc.addImage(
new Uint8Array(await blob.arrayBuffer()),
'PNG',0,0,w,h
);
}
doc.save('toolhub-qr.pdf');
}

root.querySelectorAll('[data-export]').forEach(b=>{
b.onclick=async()=>{
b.disabled=true;
try{
const format=b.dataset.export;
const item=active();

if(format==='pdf'){
await pdfExport([item]);
}else if(format==='copy'){
const blob=await raw(item,'png');
if(!navigator.clipboard?.write||!window.ClipboardItem)
throw new Error('Clipboard unavailable. Use PNG download.');
await navigator.clipboard.write([
new ClipboardItem({'image/png':blob})
]);
status('Image copied.');
}else{
download(await raw(item,format),'toolhub-qr.'+format);
}
}catch(e){status(e.message,true);}
finally{b.disabled=false;}
};
});

async function zipExport(format){
const zip=new JSZip();

for(let i=0;i<items.length;i++){
zip.file(`qr-${i+1}.${format}`,
await raw(items[i],format));
}

download(await zip.generateAsync({type:'blob'}),
'toolhub-qr-codes.zip');
}

function bulk(id,task){
$(id).onclick=async()=>{
$(id).disabled=true;
try{
status('Preparing files...');
await task();
status('Export ready.');
}catch(e){status(e.message,true);}
finally{$(id).disabled=false;}
};
}

bulk('qr-zip',()=>zipExport('png'));
bulk('qr-svgzip',()=>zipExport('svg'));
bulk('qr-allpdf',()=>pdfExport(items));

sync();
})();
