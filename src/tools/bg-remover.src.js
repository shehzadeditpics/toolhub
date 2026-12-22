import { removeBackground } from '@imgly/background-removal';
import JSZip from 'jszip';

const $ = (id) => document.getElementById(id);
const MAX_FILES = 20, MAX_MB = 25;
const items = [];
let cur = -1, bgImg = null, raf = 0, busy = false;

const say = (t) => ($('status').textContent = t);
const loadImg = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

function addFiles(list) {
  const files = [...list].filter((f) => f.type.startsWith('image/'));
  for (const f of files) {
    if (items.length >= MAX_FILES) { say('Maximum ' + MAX_FILES + ' images.'); break; }
    if (f.size > MAX_MB * 1048576) { say(f.name + ' is larger than ' + MAX_MB + ' MB, skipped.'); continue; }
    items.push({ file: f, name: f.name.replace(/\.[^.]+$/, ''), url: URL.createObjectURL(f), img: null, cutout: null });
  }
  if (items.length && cur < 0) select(0); else renderList();
  $('stage').hidden = !items.length;
  if (items.some((x) => !x.cutout)) runAll();
}

async function select(i) {
  cur = i;
  const it = items[i];
  if (!it.img) it.img = await loadImg(it.url);
  $('orig').src = it.url;
  renderList(); draw();
}

function renderList() {
  const box = $('list'); box.innerHTML = '';
  items.forEach((it, i) => {
    const b = document.createElement('button');
    b.className = 'shrink-0 rounded-xl overflow-hidden border-2 ' + (i === cur ? 'border-purple-600' : 'border-transparent');
    b.innerHTML = '<img src="' + it.url + '" class="w-16 h-16 object-cover" alt="">' + (it.cutout ? '<span class="block text-xs">done</span>' : '');
    b.onclick = () => select(i);
    box.appendChild(b);
  });
  $('dl-all').hidden = items.filter((x) => x.cutout).length < 2;
}

function feathered(it, W, H) {
  const f = +$('feather').value;
  if (!f) return it.cutout;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.drawImage(it.img, 0, 0, W, H);
  x.globalCompositeOperation = 'destination-in';
  x.filter = 'blur(' + (f * W / 2000) + 'px)';
  x.drawImage(it.cutout, 0, 0, W, H);
  return c;
}

function compose(it, maxDim) {
  const w = it.img.naturalWidth, h = it.img.naturalHeight;
  const s = maxDim ? Math.min(1, maxDim / Math.max(w, h)) : 1;
  const W = Math.round(w * s), H = Math.round(h * s);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const mode = $('bg-mode').value;
  if (mode === 'color') { x.fillStyle = $('bg-color').value; x.fillRect(0, 0, W, H); }
  else if (mode === 'gradient') {
    const g = x.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, $('bg-color').value); g.addColorStop(1, $('bg-color2').value);
    x.fillStyle = g; x.fillRect(0, 0, W, H);
  } else if (mode === 'image' && bgImg) {
    const r = Math.max(W / bgImg.naturalWidth, H / bgImg.naturalHeight);
    const dw = bgImg.naturalWidth * r, dh = bgImg.naturalHeight * r;
    x.drawImage(bgImg, (W - dw) / 2, (H - dh) / 2, dw, dh);
  } else if (mode === 'blur') {
    x.filter = 'blur(' + ($('blur').value * W / 1000) + 'px)';
    x.drawImage(it.img, -W * 0.05, -H * 0.05, W * 1.1, H * 1.1);
    x.filter = 'none';
  }
  if (it.cutout) {
    if ($('shadow').checked) { x.shadowColor = 'rgba(0,0,0,0.45)'; x.shadowBlur = W * 0.03; x.shadowOffsetY = W * 0.015; }
    x.drawImage(feathered(it, W, H), 0, 0, W, H);
    x.shadowColor = 'transparent';
  }
  else x.drawImage(it.img, 0, 0, W, H);
  return c;
}

function draw() {
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(() => {
    const it = items[cur]; if (!it || !it.img) return;
    const c = compose(it, 1400), v = $('view');
    v.width = c.width; v.height = c.height;
    v.getContext('2d').drawImage(c, 0, 0);
  });
}

async function runAll() {
  if (busy || !items.length) return;
  busy = true; $('run').disabled = true;
  try {
    const todo = items.map((it, i) => [it, i]).filter(([it]) => !it.cutout);
    if (!todo.length) say('All images are already processed.');
    for (let n = 0; n < todo.length; n++) {
      const [it, i] = todo[n];
      say('Processing ' + (n + 1) + ' of ' + todo.length + '...');
      const blob = await removeBackground(it.file, {
        model: $('model').value,
        progress: (key, c, t) => {
          if (t) $('bar').style.width = Math.round((c / t) * 100) + '%';
          if (key.startsWith('fetch')) say('Downloading AI model (first time only)...');
        },
      });
      it.cutout = await loadImg(URL.createObjectURL(blob));
      if (!it.img) it.img = await loadImg(it.url);
      if (i === cur) draw();
    }
    $('bar').style.width = '100%';
    if (todo.length) say('Done. Everything was processed on your device.');
  } catch (e) {
    console.error(e);
    say('Something went wrong. Try the Fast model or a smaller image.');
  }
  busy = false; $('run').disabled = false; renderList(); draw();
}

function blobOf(c, type) {
  if (type === 'image/jpeg') {
    const f = document.createElement('canvas'); f.width = c.width; f.height = c.height;
    const x = f.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, f.width, f.height); x.drawImage(c, 0, 0); c = f;
  }
  return new Promise((ok) => c.toBlob(ok, type, 0.92));
}
const ext = () => ({ 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' })[$('format').value];
function save(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

$('drop').onclick = () => $('files').click();
$('drop').ondragover = (e) => e.preventDefault();
$('drop').ondrop = (e) => { e.preventDefault(); addFiles(e.dataTransfer.files); };
$('files').onchange = (e) => { addFiles(e.target.files); e.target.value = ''; };
$('run').onclick = runAll;
const setSlide = (v) => { v = Math.max(0, Math.min(100, v)); $('slider').value = v; $('orig').style.clipPath = 'inset(0 ' + (100 - v) + '% 0 0)'; $('handle').style.left = v + '%'; };
$('slider').oninput = (e) => setSlide(+e.target.value);
{ let drag = false; const mv = (e) => { const r = $('compare').getBoundingClientRect(); setSlide(((e.clientX - r.left) / r.width) * 100); };
  $('compare').onpointerdown = (e) => { drag = true; $('compare').setPointerCapture(e.pointerId); mv(e); };
  $('compare').onpointermove = (e) => { if (drag) mv(e); };
  $('compare').onpointerup = () => { drag = false; }; }
document.addEventListener('paste', (e) => { const f = [...(e.clipboardData?.files || [])]; if (f.length) addFiles(f); });
$('drop').onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('files').click(); } };
$('shadow').onchange = draw;
document.querySelectorAll('#swatches .sw').forEach((b) => (b.onclick = () => {
  document.querySelectorAll('#swatches .sw').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  if (b.dataset.c) $('bg-color').value = b.dataset.c;
  $('bg-mode').value = b.dataset.bg; $('bg-mode').onchange();
}));
$('copy').onclick = async () => {
  const it = items[cur]; if (!it) return;
  if (!it.cutout) { say('Wait for processing to finish first.'); return; }
  try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': await blobOf(compose(it), 'image/png') })]); say('Copied to clipboard.'); }
  catch (e) { say('Copy is not supported in this browser. Use Download instead.'); }
};
$('bg-file').onchange = async (e) => { const f = e.target.files[0]; if (f) { bgImg = await loadImg(URL.createObjectURL(f)); draw(); } };
$('bg-mode').onchange = () => {
  const m = $('bg-mode').value;
  $('opt-color').hidden = !(m === 'color' || m === 'gradient');
  $('wrap-color2').hidden = m !== 'gradient';
  $('opt-image').hidden = m !== 'image';
  $('opt-blur').hidden = m !== 'blur';
  draw();
};
['bg-color', 'bg-color2', 'blur', 'feather'].forEach((id) => ($(id).oninput = draw));

$('dl').onclick = async () => {
  const it = items[cur]; if (!it) return;
  if (!it.cutout) { say('Click "Remove Background" first.'); return; }
  save(await blobOf(compose(it), $('format').value), it.name + '-nobg.' + ext());
};
$('dl-all').onclick = async () => {
  const zip = new JSZip();
  for (const it of items.filter((x) => x.cutout)) zip.file(it.name + '-nobg.' + ext(), await blobOf(compose(it), $('format').value));
  save(await zip.generateAsync({ type: 'blob' }), 'background-removed.zip');
};
$('reset').onclick = () => {
  items.forEach((it) => URL.revokeObjectURL(it.url));
  items.length = 0; cur = -1; bgImg = null;
  $('stage').hidden = true; $('bar').style.width = '0%'; say(''); renderList();
};
