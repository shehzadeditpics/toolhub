(() => {
  const $ = id => document.getElementById(id);
  let src = null, base = '', total = 0, run = 0;
  const picked = new Set();
  const say = t => $('sp-status').textContent = t;

  function paint() {
    [...$('sp-grid').children].forEach((b, i) => {
      const on = picked.has(i);
      b.style.outline = on ? '3px solid #f0f010' : 'none';
      b.style.opacity = on ? 1 : 0.5;
      b.setAttribute('aria-pressed', on);
    });
    say(picked.size + ' of ' + total + ' pages selected');
  }

  function select(test) {
    picked.clear();
    for (let i = 0; i < total; i++) if (test(i)) picked.add(i);
    paint();
  }

  async function thumbnails(file, id) {
    try {
      const lib = await import('/js/vendor/pdf.min.mjs');
      lib.GlobalWorkerOptions.workerSrc = '/js/vendor/pdf.worker.min.mjs';
      const task = lib.getDocument({ data: await file.arrayBuffer() });
      const doc = await task.promise;
      for (let i = 0; i < total && id === run; i++) {
        const page = await doc.getPage(i + 1);
        const viewport = page.getViewport({ scale: 100 / page.getViewport({ scale: 1 }).width });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        canvas.className = 'w-full bg-white';
        await page.render({ canvas, canvasContext: canvas.getContext('2d'), viewport }).promise;
        if (id === run) $('sp-grid').children[i].prepend(canvas);
      }
      await task.destroy();
    } catch { /* page numbers still work without previews */ }
  }

  $('sp-file').onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    const id = ++run;
    $('sp-ui').classList.add('hidden');
    say('Reading...');
    try {
      src = await PDFLib.PDFDocument.load(await file.arrayBuffer());
    } catch { return say('Could not open. The file may be locked or damaged.'); }
    base = file.name.replace(/\.pdf$/i, '');
    total = src.getPageCount();
    $('sp-range').value = '';
    $('sp-grid').textContent = '';
    for (let i = 0; i < total; i++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'p-1 rounded';
      b.append(String(i + 1));
      b.onclick = () => { picked.has(i) ? picked.delete(i) : picked.add(i); paint(); };
      $('sp-grid').append(b);
    }
    $('sp-ui').classList.remove('hidden');
    select(() => true);
    thumbnails(file, id);
  };

  $('sp-all').onclick = () => select(() => true);
  $('sp-none').onclick = () => select(() => false);
  $('sp-odd').onclick = () => select(i => i % 2 === 0);
  $('sp-even').onclick = () => select(i => i % 2 === 1);
  $('sp-mode').onchange = e => $('sp-n').classList.toggle('hidden', e.target.value !== 'every');

  $('sp-range').onchange = e => {
    const set = new Set();
    for (const part of e.target.value.split(',')) {
      const m = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
      const a = m && +m[1], b = m && +(m[2] || m[1]);
      if (!m || a < 1 || b < a || b > total) return say('Wrong page range: ' + part);
      for (let p = a; p <= b; p++) set.add(p - 1);
    }
    select(i => set.has(i));
  };

  async function build(pages) {
    const out = await PDFLib.PDFDocument.create();
    (await out.copyPages(src, pages)).forEach(p => out.addPage(p));
    return out.save();
  }

  function download(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  $('sp-go').onclick = async () => {
    const pages = [...picked].sort((a, b) => a - b);
    if (!pages.length) return say('Select at least one page.');
    const mode = $('sp-mode').value;
    $('sp-go').disabled = true;
    say('Splitting...');
    try {
      if (mode === 'one') {
        download(new Blob([await build(pages)], { type: 'application/pdf' }), base + '-split.pdf');
      } else {
        const size = mode === 'each' ? 1 : Math.max(1, parseInt($('sp-n').value, 10) || 1);
        const zip = new JSZip();
        for (let i = 0; i < pages.length; i += size) {
          zip.file(base + '-part-' + (i / size + 1) + '.pdf', await build(pages.slice(i, i + size)));
        }
        download(await zip.generateAsync({ type: 'blob' }), base + '-split.zip');
      }
      say('Done!');
    } catch (err) { say('Split failed: ' + err.message); }
    $('sp-go').disabled = false;
  };
})();
