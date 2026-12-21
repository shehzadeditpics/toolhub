(() => {
  const $ = id => document.getElementById(id);
  let results = [], base = 'page';
  const say = t => $('pj-status').textContent = t;

  function parseRange(text, total) {
    if (!text.trim()) return Array.from({ length: total }, (_, i) => i + 1);
    const set = new Set();
    for (const part of text.split(',')) {
      const m = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
      const a = m && +m[1], b = m && +(m[2] || m[1]);
      if (!m || a < 1 || b < a || b > total) throw new Error('Wrong page range: ' + part);
      for (let p = a; p <= b; p++) set.add(p);
    }
    return [...set].sort((x, y) => x - y);
  }

  function save(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  function reset() {
    $('pj-out').querySelectorAll('img').forEach(i => URL.revokeObjectURL(i.src));
    $('pj-out').textContent = '';
    $('pj-zip').classList.add('hidden');
    results = [];
    say('');
  }
  $('pj-file').onchange = reset;

  $('pj-go').onclick = async () => {
    const file = $('pj-file').files[0];
    if (!file) return say('Select a PDF first.');
    reset();
    $('pj-go').disabled = true;
    let task;
    try {
      say('Opening...');
      const lib = await import('/js/vendor/pdf.min.mjs');
      lib.GlobalWorkerOptions.workerSrc = '/js/vendor/pdf.worker.min.mjs';
      task = lib.getDocument({ data: await file.arrayBuffer() });
      task.onPassword = (submit) => {
        const pass = prompt('This PDF needs a password:');
        if (pass === null) task.destroy(); else submit(pass);
      };
      const doc = await task.promise;
      base = file.name.replace(/\.pdf$/i, '');
      const type = $('pj-type').value, ext = type === 'jpeg' ? 'jpg' : type;
      const pages = parseRange($('pj-range').value, doc.numPages);

      for (const [i, n] of pages.entries()) {
        say('Converting ' + (i + 1) + ' of ' + pages.length + '...');
        const page = await doc.getPage(n);
        let scale = +$('pj-dpi').value / 72;
        const one = page.getViewport({ scale: 1 });
        // keep very large pages within mobile canvas limits
        scale = Math.min(scale, Math.sqrt(16e6 / (one.width * one.height)));
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvas, canvasContext: canvas.getContext('2d'), viewport }).promise;
        const blob = await new Promise(res => canvas.toBlob(res, 'image/' + type, 0.92));
        canvas.width = canvas.height = 0;
        const name = base + '-page-' + n + '.' + ext;
        results.push({ name, blob });

        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'p-1 rounded-xl border border-gray-200 dark:border-zinc-800 text-xs text-text-main dark:text-white';
        const img = document.createElement('img');
        img.src = URL.createObjectURL(blob);
        img.alt = 'Page ' + n;
        img.className = 'w-full h-32 object-contain bg-white';
        b.append(img, 'Page ' + n + ' ↓');
        b.onclick = () => save(blob, name);
        $('pj-out').append(b);
      }
      $('pj-zip').classList.remove('hidden');
      say('Done! Tap a page to download it.');
    } catch (err) { say('Could not convert: ' + err.message); }
    if (task) await task.destroy();
    $('pj-go').disabled = false;
  };

  $('pj-zip').onclick = async () => {
    const zip = new JSZip();
    results.forEach(r => zip.file(r.name, r.blob));
    save(await zip.generateAsync({ type: 'blob' }), base + '-images.zip');
  };
})();
