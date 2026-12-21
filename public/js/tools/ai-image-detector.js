(() => {
'use strict';
const $ = (id) => document.getElementById(id);
const MAX_MB = 30;
const AI_SIGNS = [
  [/midjourney/i, 'Midjourney'],
  [/dall[-\u00b7\s]?e/i, 'DALL\u00b7E'],
  [/stable[\s_-]?diffusion|\bsdxl\b/i, 'Stable Diffusion'],
  [/comfyui/i, 'ComfyUI'],
  [/automatic1111|\ba1111\b/i, 'AUTOMATIC1111'],
  [/adobe firefly|\bfirefly\b/i, 'Adobe Firefly'],
  [/novelai/i, 'NovelAI'],
  [/leonardo\.?ai/i, 'Leonardo.ai'],
  [/ideogram/i, 'Ideogram'],
  [/black forest labs|flux\.1/i, 'Flux'],
  [/made with google ai|\bimagen\b/i, 'Google AI (Imagen)'],
  [/openai|chatgpt/i, 'OpenAI'],
  [/microsoft designer|bing image creator/i, 'Microsoft image generator'],
  [/trainedAlgorithmicMedia/i, 'IPTC digital source type: AI-generated'],
  [/Steps:\s*\d+,\s*Sampler:/i, 'Stable Diffusion generation parameters'],
];
let url = null, lastReport = null, token = 0;

const say = (t) => { $('status').textContent = t; };
const frame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
const loadImg = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const dec = (u8, s = 0, e = u8.length) => {
  let o = '';
  for (let i = s; i < e; i += 8192) o += String.fromCharCode.apply(null, u8.subarray(i, Math.min(e, i + 8192)));
  return o;
};

/* ---------- metadata ---------- */
function parseExif(u8, t) {
  try {
    if (t + 8 > u8.length) return null;
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    const le = u8[t] === 0x49;
    const u16 = (o) => dv.getUint16(o, le), u32 = (o) => dv.getUint32(o, le);
    if (u16(t + 2) !== 42) return null;
    const out = {};
    const str = (e) => {
      const n = u32(e + 4), p = n <= 4 ? e + 8 : t + u32(e + 8);
      return dec(u8, p, Math.min(u8.length, p + n)).replace(/\0[\s\S]*$/, '').trim();
    };
    const num = (e) => {
      const ty = u16(e + 2);
      if (ty === 5) { const p = t + u32(e + 8); return u32(p) / (u32(p + 4) || 1); }
      if (ty === 3) return u16(e + 8);
      if (ty === 4) return u32(e + 8);
      return null;
    };
    const ifd = (off, cb) => {
      const p = t + off;
      if (p + 2 > u8.length) return;
      const n = u16(p);
      for (let i = 0; i < n; i++) { const e = p + 2 + i * 12; if (e + 12 > u8.length) break; cb(u16(e), e); }
    };
    let exifPtr = 0;
    ifd(u32(t + 4), (tag, e) => {
      if (tag === 0x010F) out.make = str(e);
      else if (tag === 0x0110) out.model = str(e);
      else if (tag === 0x0131) out.software = str(e);
      else if (tag === 0x8769) exifPtr = u32(e + 8);
    });
    if (exifPtr) ifd(exifPtr, (tag, e) => {
      if (tag === 0x829A) out.exposure = num(e);
      else if (tag === 0x829D) out.fnumber = num(e);
      else if (tag === 0x8827) out.iso = num(e);
      else if (tag === 0x9003) out.date = str(e);
    });
    return out;
  } catch (e) { return null; }
}

function readMeta(u8) {
  const m = { fmt: 'unknown', exif: null, texts: [], c2pa: false, jumb: '' };
  try {
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    if (u8[0] === 0xFF && u8[1] === 0xD8) {
      m.fmt = 'jpeg';
      let i = 2;
      while (i + 4 < u8.length) {
        if (u8[i] !== 0xFF) break;
        const mk = u8[i + 1];
        if (mk === 0xDA || mk === 0xD9) break;
        if (mk === 0xFF) { i++; continue; }
        const len = dv.getUint16(i + 2);
        if (len < 2) break;
        const s = i + 4, e = Math.min(u8.length, i + 2 + len);
        if (mk === 0xE1) {
          const head = dec(u8, s, Math.min(e, s + 32));
          if (head.startsWith('Exif\0\0')) m.exif = parseExif(u8, s + 6);
          else if (head.startsWith('http://ns.adobe.com/xap')) m.texts.push(dec(u8, s, e));
        } else if (mk === 0xEB) {
          const t = dec(u8, s, e);
          if (/jumb|c2pa/i.test(t.slice(0, 64))) { m.c2pa = true; m.jumb += t; }
        } else if (mk === 0xFE) m.texts.push(dec(u8, s, e));
        i += 2 + len;
      }
    } else if (u8[0] === 0x89 && u8[1] === 0x50) {
      m.fmt = 'png';
      let p = 8;
      while (p + 12 <= u8.length) {
        const len = dv.getUint32(p), type = dec(u8, p + 4, p + 8), s = p + 8, e = s + len;
        if (e > u8.length) break;
        if (type === 'tEXt') m.texts.push(dec(u8, s, e).replace('\0', ': '));
        else if (type === 'iTXt') m.texts.push(dec(u8, s, e));
        else if (type === 'eXIf') m.exif = parseExif(u8, s);
        else if (type === 'caBX') { m.c2pa = true; m.jumb += dec(u8, s, e); }
        p = e + 4;
      }
    } else if (dec(u8, 0, 4) === 'RIFF' && dec(u8, 8, 12) === 'WEBP') {
      m.fmt = 'webp';
      let p = 12;
      while (p + 8 <= u8.length) {
        const type = dec(u8, p, p + 4), len = dv.getUint32(p + 4, true), s = p + 8, e = s + len;
        if (e > u8.length) break;
        if (type === 'EXIF') m.exif = parseExif(u8, dec(u8, s, s + 6) === 'Exif\0\0' ? s + 6 : s);
        else if (type === 'XMP ') m.texts.push(dec(u8, s, e));
        p = e + (len & 1);
      }
    }
  } catch (e) { /* damaged metadata: ignore */ }
  return m;
}

/* ---------- forensics ---------- */
function cropCanvas(img) {
  const W = img.naturalWidth, H = img.naturalHeight;
  const cw = Math.min(W, 1024), ch = Math.min(H, 1024);
  const c = document.createElement('canvas'); c.width = cw; c.height = ch;
  c.getContext('2d').drawImage(img, (W - cw) >> 1, (H - ch) >> 1, cw, ch, 0, 0, cw, ch);
  return c;
}

function grayOf(c) {
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  const g = new Float32Array(c.width * c.height);
  for (let i = 0, j = 0; i < d.length; i += 4, j++) g[j] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  return g;
}

function noiseStats(g, W, H) {
  const res = new Float32Array(W * H);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x;
    const m = (g[i - W - 1] + g[i - W] + g[i - W + 1] + g[i - 1] + g[i] + g[i + 1] + g[i + W - 1] + g[i + W] + g[i + W + 1]) / 9;
    res[i] = g[i] - m;
  }
  const B = 32, sig = [];
  for (let by = 1; by + B < H; by += B) for (let bx = 1; bx + B < W; bx += B) {
    let s = 0, s2 = 0;
    for (let y = by; y < by + B; y++) for (let x = bx; x < bx + B; x++) { const v = res[y * W + x]; s += v; s2 += v * v; }
    const n = B * B, mean = s / n;
    sig.push(Math.sqrt(Math.max(0, s2 / n - mean * mean)));
  }
  if (!sig.length) return null;
  const mu = sig.reduce((a, b) => a + b, 0) / sig.length;
  const sd = Math.sqrt(sig.reduce((a, b) => a + (b - mu) * (b - mu), 0) / sig.length);
  return { mean: mu, cv: mu ? sd / mu : 0 };
}

function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let b = n >> 1;
    for (; j & b; b >>= 1) j ^= b;
    j ^= b;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang), h = len >> 1;
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < h; k++) {
        const a = i + k, b = a + h;
        const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        const nc = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nc;
      }
    }
  }
}

function spectrum(g, W, H, canvas) {
  const N = 256;
  if (W < N || H < N) return null;
  const ox = (W - N) >> 1, oy = (H - N) >> 1;
  let mean = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) mean += g[(oy + y) * W + ox + x];
  mean /= N * N;
  const hann = new Float64Array(N);
  for (let i = 0; i < N; i++) hann[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1));
  const re = new Float64Array(N * N), im = new Float64Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) re[y * N + x] = (g[(oy + y) * W + ox + x] - mean) * hann[x] * hann[y];
  const rr = new Float64Array(N), ii = new Float64Array(N);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) { rr[x] = re[y * N + x]; ii[x] = im[y * N + x]; }
    fft(rr, ii);
    for (let x = 0; x < N; x++) { re[y * N + x] = rr[x]; im[y * N + x] = ii[x]; }
  }
  for (let x = 0; x < N; x++) {
    for (let y = 0; y < N; y++) { rr[y] = re[y * N + x]; ii[y] = im[y * N + x]; }
    fft(rr, ii);
    for (let y = 0; y < N; y++) { re[y * N + x] = rr[y]; im[y * N + x] = ii[y]; }
  }
  const mag = new Float32Array(N * N), h = N / 2;
  let mx = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const v = Math.log(1 + Math.hypot(re[y * N + x], im[y * N + x]));
    mag[((y + h) % N) * N + ((x + h) % N)] = v;
    if (v > mx) mx = v;
  }
  // draw
  canvas.width = N; canvas.height = N;
  const cx = canvas.getContext('2d'), id = cx.createImageData(N, N);
  for (let i = 0; i < N * N; i++) { const v = Math.min(255, (mag[i] / mx) * 255 * 1.15); id.data[i * 4] = v; id.data[i * 4 + 1] = v; id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; }
  cx.putImageData(id, 0, 0);
  // peaks, detrended per radius
  const sum = new Float64Array(h + 1), cnt = new Float64Array(h + 1);
  const cells = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = x - h, dy = y - h, r = Math.round(Math.hypot(dx, dy));
    if (r < 40 || r > 124 || Math.abs(dx) < 3 || Math.abs(dy) < 3) continue;
    sum[r] += mag[y * N + x]; cnt[r]++;
    cells.push([y * N + x, r]);
  }
  let s2 = 0;
  const resid = cells.map(([i, r]) => { const d = mag[i] - sum[r] / cnt[r]; s2 += d * d; return d; });
  const sd = Math.sqrt(s2 / resid.length);
  let peaks = 0;
  resid.forEach((d) => { if (d > 5 * sd) peaks++; });
  return { peaks };
}

async function elaMap(c, canvas) {
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.9));
  const re = await loadImg(URL.createObjectURL(blob));
  const W = c.width, H = c.height;
  const t = document.createElement('canvas'); t.width = W; t.height = H;
  const tx = t.getContext('2d'); tx.drawImage(re, 0, 0);
  const a = c.getContext('2d').getImageData(0, 0, W, H).data, b = tx.getImageData(0, 0, W, H).data;
  canvas.width = W; canvas.height = H;
  const cx = canvas.getContext('2d'), out = cx.createImageData(W, H);
  for (let i = 0; i < a.length; i += 4) {
    const d = Math.min(255, ((Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2])) / 3) * 15);
    out.data[i] = d; out.data[i + 1] = d * 0.55; out.data[i + 2] = 255 - d; out.data[i + 3] = 255;
  }
  cx.putImageData(out, 0, 0);
}

/* ---------- analysis ---------- */
async function analyse(file) {
  const my = ++token;
  say('Reading metadata...');
  const u8 = new Uint8Array(await file.arrayBuffer());
  const meta = readMeta(u8);
  if (url) URL.revokeObjectURL(url);
  url = URL.createObjectURL(file);
  const img = await loadImg(url);
  $('preview').src = url;
  const W = img.naturalWidth, H = img.naturalHeight;
  const ev = [];
  let score = 50, strong = false;
  const add = (kind, text, pts = 0) => { ev.push({ kind, text, pts }); score += pts; };

  // 1) metadata
  const corpus = meta.texts.join('\n') + '\n' + meta.jumb;
  const found = [...new Set(AI_SIGNS.filter(([re]) => re.test(corpus)).map(([, n]) => n))];
  if (found.length) { strong = true; add('ai', 'Metadata mentions AI generation: ' + found.join(', ') + '.'); }
  if (meta.exif && meta.exif.software) {
    const sw = meta.exif.software;
    const hit = AI_SIGNS.find(([re]) => re.test(sw));
    if (hit) { if (!strong) { strong = true; add('ai', 'Software tag says: ' + sw + '.'); } }
    else add('info', 'Software tag: ' + sw + '.');
  }
  if (meta.c2pa && !found.length) add('info', 'Content Credentials (C2PA) found with no AI-generation claim. Shows provenance, not authenticity.', -5);
  const ex = meta.exif;
  const camera = ex && ex.make && (ex.exposure || ex.fnumber || ex.iso);
  if (camera) add('real', 'Camera EXIF present: ' + [ex.make, ex.model].filter(Boolean).join(' ') + (ex.iso ? ', ISO ' + ex.iso : '') + '. Leans real, but EXIF can be copied or faked.', -15);
  else if (!found.length) add('info', 'No camera EXIF found. Common for screenshots, edited files and social media downloads, so this alone means little.');

  // 2) dimensions
  if (W % 64 === 0 && H % 64 === 0 && Math.max(W, H) >= 512) add('weak', 'Dimensions ' + W + '\u00d7' + H + ' are multiples of 64, typical of AI generators.', 5);

  say('Running forensic checks...');
  await frame();
  const crop = cropCanvas(img);
  const g = grayOf(crop);

  // 3) noise
  const ns = noiseStats(g, crop.width, crop.height);
  if (ns) {
    if (ns.mean < 1.2) add('weak', 'Very low sensor-like noise (' + ns.mean.toFixed(2) + '). Unusually smooth, but heavy compression or denoising does this too.', 8);
    else if (ns.cv < 0.3 && ns.mean < 5) add('weak', 'Noise is unusually uniform across the image.', 5);
    else add('info', 'Noise level looks natural (' + ns.mean.toFixed(2) + ').');
  }

  // 4) spectrum
  const sp = spectrum(g, crop.width, crop.height, $('spec'));
  if (!sp) { add('info', 'Image is smaller than 256 px, frequency check skipped.'); $('spec').width = 1; }
  else if (sp.peaks >= 6) add('weak', 'Periodic peaks in the frequency spectrum (' + sp.peaks + '), a possible up-sampling artifact.', 10);
  else add('info', 'Frequency spectrum shows no strong periodic peaks.');

  // 5) ELA
  await frame();
  await elaMap(crop, $('ela'));
  add('info', 'ELA heatmap is a visual aid: bright blocks mean different compression history (edits or pasted areas). It is not scored.');

  if (my !== token) return;
  score = strong ? Math.max(score, 96) : Math.max(3, Math.min(88, score));
  score = Math.round(score);
  const verdict = strong ? 'AI-generated (metadata says so)'
    : score >= 65 ? 'Likely AI-generated'
    : score >= 52 ? 'Possibly AI-generated'
    : score >= 35 ? 'Inconclusive: no strong AI signs'
    : 'No AI signs found (camera data present)';
  $('verdict').textContent = verdict;
  $('score').textContent = score;
  $('meter').style.width = score + '%';
  const ul = $('evidence'); ul.innerHTML = '';
  const tag = { ai: ['AI sign', '#dc2626'], weak: ['Leans AI', '#d97706'], real: ['Leans real', '#16a34a'], info: ['Info', '#6b7280'] };
  ev.forEach((e) => {
    const li = document.createElement('li');
    const b = document.createElement('span');
    b.textContent = tag[e.kind][0];
    b.style.cssText = 'background:' + tag[e.kind][1] + ';color:#fff;border-radius:9999px;padding:1px 8px;margin-right:8px;font-size:12px';
    li.appendChild(b); li.appendChild(document.createTextNode(e.text));
    ul.appendChild(li);
  });
  lastReport = { file: file.name, size: file.size, format: meta.fmt, width: W, height: H, score, verdict, evidence: ev, note: 'Heuristic estimate, not proof.' };
  $('result').hidden = false;
  say('');
}

/* ---------- wiring ---------- */
function pick(f) {
  if (!f) return;
  if (!f.type.startsWith('image/')) { say('Please choose an image file.'); return; }
  if (f.size > MAX_MB * 1048576) { say('File is larger than ' + MAX_MB + ' MB.'); return; }
  $('result').hidden = true;
  analyse(f).catch((e) => { console.error(e); say('Could not analyse this image. Try JPG, PNG or WEBP.'); });
}
$('drop').onclick = () => $('file').click();
$('drop').ondragover = (e) => e.preventDefault();
$('drop').ondrop = (e) => { e.preventDefault(); pick(e.dataTransfer.files[0]); };
$('file').onchange = (e) => { pick(e.target.files[0]); e.target.value = ''; };
$('report').onclick = () => {
  if (!lastReport) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(lastReport, null, 2)], { type: 'application/json' }));
  a.download = 'ai-detection-report.json'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
$('reset').onclick = () => { token++; $('result').hidden = true; lastReport = null; say(''); };
})();
