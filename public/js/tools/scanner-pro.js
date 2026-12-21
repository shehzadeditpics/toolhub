(() => {
'use strict';

const $ = id => document.getElementById(id);
if (!$('scanner-app')) return;

const reader = new ZXingBrowser.BrowserMultiFormatReader();

const formats = [
'AZTEC','CODABAR','CODE_39','CODE_93',
'CODE_128','DATA_MATRIX','EAN_8','EAN_13',
'ITF','MAXICODE','PDF_417','QR_CODE',
'RSS_14','RSS_EXPANDED','UPC_A','UPC_E',
'UPC_EAN_EXTENSION'
];

let controls = null;
let imageURL = '';
let current = '';
let safeURL = '';
let history = [];
let generation = 0;
let cameraRun = 0;
let starting = false;

function status(text,error=false){
$('sc-status').textContent=text;
$('sc-status').style.color=error?'#dc2626':'#16a34a';
}

function stopCamera(){
cameraRun++;
if(controls){
controls.stop();
controls=null;
}
const video=$('sc-video');
if(video.srcObject){
video.srcObject.getTracks().forEach(t=>t.stop());
video.srcObject=null;
}
}

function switchMode(camera){
generation++;
stopCamera();
$('sc-image-panel').hidden=camera;
$('sc-camera-panel').hidden=!camera;
$('sc-image-tab').classList.toggle('selected',!camera);
$('sc-camera-tab').classList.toggle('selected',camera);
status('');
}

$('sc-image-tab').onclick=()=>switchMode(false);
$('sc-camera-tab').onclick=()=>switchMode(true);

async function copy(text){
try{
if(navigator.clipboard?.writeText){
await navigator.clipboard.writeText(text);
}else{
const el=document.createElement('textarea');
el.value=text;
document.body.appendChild(el);
el.select();
const ok=document.execCommand('copy');
el.remove();
if(!ok)throw new Error();
}
status('Copied successfully.');
}catch{
status('Copy unavailable. Select the result manually.',true);
}
}

function addField(label,value){
if(!value)return;
const row=document.createElement('div');
row.className='sc-row items-center';

const text=document.createElement('span');
text.className='text-sm break-all flex-1';
text.textContent=label+': '+value;

const button=document.createElement('button');
button.className='sc-btn';
button.textContent='Copy';
button.onclick=()=>copy(value);

row.append(text,button);
$('sc-fields').appendChild(row);
}

function inspect(text){
safeURL='';
$('sc-fields').replaceChildren();
$('sc-warning').textContent='';
$('sc-open').hidden=true;

if(/^WIFI:/i.test(text)){
const fields={};
const regex=/(?:^WIFI:|;)([A-Z]+):((?:\\.|[^;])*)/g;
for(const match of text.matchAll(regex)){
fields[match[1]]=match[2].replace(/\\(.)/g,'$1');
}
addField('Network',fields.S);
addField('Security',fields.T);
addField('Password',fields.P);
return 'Wi-Fi Network';
}

if(/^BEGIN:VCARD/i.test(text)){
for(const line of text.split(/\r?\n/)){
const match=line.match(/^(FN|TEL|EMAIL|ORG)(?:;[^:]*)?:(.*)$/i);
if(match)addField(match[1],match[2]);
}
return 'Contact Card';
}

if(/^BEGIN:VCALENDAR/i.test(text)){
for(const line of text.split(/\r?\n/)){
const match=line.match(/^(SUMMARY|DTSTART|DTEND|LOCATION)(?:;[^:]*)?:(.*)$/i);
if(match)addField(match[1],match[2]);
}
return 'Calendar Event';
}

if(/^tel:/i.test(text)){
addField('Phone',text.slice(4));
return 'Phone Number';
}

if(/^mailto:/i.test(text)){
addField('Email',text.slice(7).split('?')[0]);
return 'Email';
}

if(/^geo:/i.test(text))return 'Location';
if(/^(sms|smsto):/i.test(text))return 'SMS';

try{
const url=new URL(text);
if(!['https:','http:'].includes(url.protocol)){
$('sc-warning').textContent=
'Unsupported link protocol. Displayed as text only.';
return 'Text';
}

safeURL=url.href;
addField('Destination',url.hostname);

const warnings=[];

if(url.protocol==='http:')
warnings.push('Unencrypted HTTP link');

if(url.hostname.includes('xn--'))
warnings.push('International domain: check for look-alike characters');

if(url.username||url.password)
warnings.push('Hidden username or password in URL');

if(/^\d+\.\d+\.\d+\.\d+$/.test(url.hostname)||
url.hostname.startsWith('['))
warnings.push('Raw IP address');

if(['bit.ly','tinyurl.com','t.co','is.gd','ow.ly']
.includes(url.hostname.toLowerCase()))
warnings.push('Shortened URL: final destination unknown');

$('sc-warning').textContent=warnings.length
?'⚠ '+warnings.join(' · ')
:'No basic URL warning detected. This does not guarantee safety.';

$('sc-warning').style.color=warnings.length
?'#d97706':'#16a34a';

$('sc-open').hidden=false;
return 'Website Link';

}catch{
return /^\d{8,14}$/.test(text)
?'Numeric Code':'Plain Text';
}
}

function showResult(text,format,remember=true){
current=text;
$('sc-empty').hidden=true;
$('sc-result').hidden=false;
$('sc-format').textContent=format;
$('sc-text').textContent=text;
$('sc-type').textContent=inspect(text);

if(remember){
history=history.filter(x=>x.text!==text||x.format!==format);
history.unshift({text,format});
history=history.slice(0,10);
renderHistory();
}

status('Code scanned successfully.');
}

function resultFormat(result){
const value=result.getBarcodeFormat();
return formats[value]||String(value);
}

function renderHistory(){
$('sc-history-card').hidden=!history.length;
$('sc-history').replaceChildren();

history.forEach(item=>{
const button=document.createElement('button');
button.className='sc-btn w-full text-left mt-2';
button.textContent=item.format+' — '+item.text.slice(0,80);
button.onclick=()=>showResult(item.text,item.format,false);
$('sc-history').appendChild(button);
});
}

async function scanImage(){
if(!imageURL)return;
const rev=++generation;
const url=imageURL;
status('Scanning image...');

try{
const img=new Image();
img.src=url;
await img.decode();

const scale=Math.min(1,2400/Math.max(img.width,img.height));
const canvas=document.createElement('canvas');
canvas.width=Math.max(1,Math.round(img.width*scale));
canvas.height=Math.max(1,Math.round(img.height*scale));

const ctx=canvas.getContext('2d');
ctx.fillStyle='#fff';
ctx.fillRect(0,0,canvas.width,canvas.height);
ctx.drawImage(img,0,0,canvas.width,canvas.height);

let result;

try{
result=reader.decodeFromCanvas(canvas);
}catch{
ctx.globalCompositeOperation='difference';
ctx.fillStyle='#fff';
ctx.fillRect(0,0,canvas.width,canvas.height);
ctx.globalCompositeOperation='source-over';
result=reader.decodeFromCanvas(canvas);
}

if(rev!==generation)return;
showResult(result.getText(),resultFormat(result));

}catch{
if(rev===generation)
status('No code found. Try a sharper image.',true);
}
}

function loadImage(file){
if(!file)return;
if(!file.type.startsWith('image/')){
status('Choose a supported image file.',true);
return;
}
if(file.size>15*1024*1024){
status('Maximum image size is 15 MB.',true);
return;
}

switchMode(false);
if(imageURL)URL.revokeObjectURL(imageURL);
imageURL=URL.createObjectURL(file);

$('sc-preview').src=imageURL;
$('sc-preview').hidden=false;
$('sc-drop').hidden=true;
$('sc-retry').hidden=false;
$('sc-remove').hidden=false;
scanImage();
}

$('sc-drop').onclick=()=>$('sc-file').click();
$('sc-file').onchange=e=>loadImage(e.target.files[0]);

$('sc-drop').ondragover=e=>e.preventDefault();
$('sc-drop').ondrop=e=>{
e.preventDefault();
loadImage(e.dataTransfer.files[0]);
};

document.addEventListener('paste',e=>{
const item=Array.from(e.clipboardData?.items||[])
.find(x=>x.type.startsWith('image/'));
if(item){
e.preventDefault();
loadImage(item.getAsFile());
}
});

$('sc-retry').onclick=scanImage;

$('sc-remove').onclick=()=>{
generation++;
if(imageURL)URL.revokeObjectURL(imageURL);
imageURL='';
$('sc-preview').removeAttribute('src');
$('sc-preview').hidden=true;
$('sc-drop').hidden=false;
$('sc-retry').hidden=true;
$('sc-remove').hidden=true;
$('sc-file').value='';
status('');
};

async function cameras(){
try{
const list=await ZXingBrowser.BrowserCodeReader.listVideoInputDevices();
const select=$('sc-cameras');
const previous=select.value;
select.replaceChildren(new Option('Default back camera',''));

list.forEach((device,i)=>{
select.add(new Option(device.label||`Camera ${i+1}`,device.deviceId));
});
select.value=previous;
}catch{}
}

$('sc-start').onclick=async()=>{
if(starting)return;
if(!navigator.mediaDevices?.getUserMedia){
status('Camera requires HTTPS or localhost.',true);
return;
}

stopCamera();
const run=++cameraRun;
starting=true;
$('sc-start').disabled=true;
status('Starting camera...');

try{
const id=$('sc-cameras').value;
const constraints={
audio:false,
video:id?{deviceId:{exact:id}}:
{facingMode:{ideal:'environment'}}
};

const session=await reader.decodeFromConstraints(
constraints,
$('sc-video'),
(result,error,control)=>{
if(run!==cameraRun){
control?.stop();
return;
}
if(result){
showResult(result.getText(),resultFormat(result));
control?.stop();
stopCamera();
}
}
);

if(run!==cameraRun){
session.stop();
return;
}

controls=session;
status('Point the camera at a QR code or barcode.');
await cameras();

}catch(e){
if(run===cameraRun){
stopCamera();
status('Camera error: '+e.message,true);
}
}finally{
starting=false;
$('sc-start').disabled=false;
}
};

$('sc-stop').onclick=()=>{
stopCamera();
status('Camera stopped.');
};

$('sc-copy').onclick=()=>copy(current);

$('sc-open').onclick=()=>{
if(safeURL&&confirm('Open this destination?\n'+safeURL)){
window.open(safeURL,'_blank','noopener,noreferrer');
}
};

$('sc-clear').onclick=()=>{
current='';
safeURL='';
$('sc-result').hidden=true;
$('sc-empty').hidden=false;
$('sc-text').textContent='';
$('sc-fields').replaceChildren();
status('');
};

$('sc-history-clear').onclick=()=>{
history=[];
renderHistory();
status('History cleared.');
};

window.addEventListener('pagehide',stopCamera);
document.addEventListener('visibilitychange',()=>{
if(document.hidden)stopCamera();
});

cameras();
})();
