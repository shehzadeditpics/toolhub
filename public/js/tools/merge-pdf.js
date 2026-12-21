(() => {
  const $ = id => document.getElementById(id);
  const input = $('mp-file'), drop = $('mp-drop'), list = $('mp-list'), status = $('mp-status'), btn = $('mp-merge');
  let items = [], dragged = null;
  const say = t => status.textContent = t;

  const pdfjs = import('/js/vendor/pdf.min.mjs').then(m => {
    m.GlobalWorkerOptions.workerSrc = '/js/vendor/pdf.worker.min.mjs';
    return m;
  }).catch(() => null);

  async function thumbnail(file) {
    try {
      const lib = await pdfjs;
      const task = lib.getDocument({ data: await file.arrayBuffer() });
      const page = await (await task.promise).getPage(1);
      const viewport = page.getViewport({ scale: 80 / page.getViewport({ scale: 1 }).width });
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvas, canvasContext: canvas.getContext('2d'), viewport }).promise;
      const url = canvas.toDataURL();
      await task.destroy();
      return url;
    } catch { return ''; }
  }

  // "1-3,5" -> [0,1,2,4]
  function parseRange(text, total) {
    if (!text.trim()) return [...Array(total).keys()];
    return text.split(',').flatMap(part => {
      const m = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
      const a = m && +m[1], b = m && +(m[2] || m[1]);
      if (!m || a < 1 || b < a || b > total) throw new Error('Wrong page range: ' + part);
      return Array.from({ length: b - a + 1 }, (_, i) => a - 1 + i);
    });
  }

  function move(from, to) {
    if (to < 0 || to >= items.length) return;
    items.splice(to, 0, ...items.splice(from, 1));
    render();
  }

  function render() {
    list.textContent = '';
    items.forEach((it, i) => {
      const li = document.createElement('li');
      li.draggable = true;
      li.className = 'flex gap-3 p-2 rounded-2xl border border-gray-200 dark:border-zinc-800 text-sm text-text-main dark:text-white';
      li.innerHTML = '<img alt="" class="w-14 h-20 object-contain bg-white rounded"><div class="flex-1 min-w-0"><div class="truncate"></div><div class="opacity-70"></div><input type="text" placeholder="All pages (e.g. 1-3,5)" class="w-full mt-1 px-2 py-1 rounded border border-gray-300 dark:border-zinc-700 bg-transparent"></div><div class="flex flex-col"><button type="button" aria-label="Move up" class="px-2">↑</button><button type="button" aria-label="Move down" class="px-2">↓</button><button type="button" aria-label="Remove" class="px-2">✕</button></div>';
      const [name, info] = li.querySelectorAll('div > div');
      name.textContent = it.file.name;
      info.textContent = it.pages + ' pages, ' + (it.file.size / 1048576).toFixed(2) + ' MB';
      if (it.thumb) li.querySelector('img').src = it.thumb;
      const range = li.querySelector('input');
      range.value = it.range;
      range.oninput = () => it.range = range.value;
      const [up, down, del] = li.querySelectorAll('button');
      up.onclick = () => move(i, i - 1);
      down.onclick = () => move(i, i + 1);
      del.onclick = () => { items.splice(i, 1); render(); };
      li.ondragstart = () => dragged = i;
      li.ondragover = e => e.preventDefault();
      li.ondrop = e => { e.preventDefault(); if (dragged !== null) move(dragged, i); dragged = null; };
      list.append(li);
    });
    say(items.length ? items.length + ' files selected' : '');
  }

  async function add(fileList) {
    const bad = [];
    for (const file of [...fileList]) {
      say('Reading ' + file.name + '...');
      try {
        const doc = await PDFLib.PDFDocument.load(await file.arrayBuffer());
        items.push({ file, pages: doc.getPageCount(), thumb: await thumbnail(file), range: '' });
      } catch { bad.push(file.name); }
    }
    render();
    if (bad.length) say('Skipped (locked or damaged): ' + bad.join(', '));
  }

  input.onchange = () => { add(input.files); input.value = ''; };
  drop.ondragover = e => e.preventDefault();
  drop.ondrop = e => { e.preventDefault(); add(e.dataTransfer.files); };
  $('mp-sort').onclick = () => { items.sort((a, b) => a.file.name.localeCompare(b.file.name, undefined, { numeric: true })); render(); };
  $('mp-clear').onclick = () => { items = []; render(); };

  btn.onclick = async () => {
    if (!items.length) return say('Add PDF files first.');
    btn.disabled = true;
    try {
      const out = await PDFLib.PDFDocument.create();
      for (const [i, it] of items.entries()) {
        say('Merging ' + (i + 1) + ' of ' + items.length + '...');
        const src = await PDFLib.PDFDocument.load(await it.file.arrayBuffer());
        (await out.copyPages(src, parseRange(it.range, it.pages))).forEach(p => out.addPage(p));
      }
      const url = URL.createObjectURL(new Blob([await out.save()], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = ($('mp-name').value.trim() || 'merged') + '.pdf';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      say('Done! ' + out.getPageCount() + ' pages merged.');
    } catch (e) { say(e.message); }
    btn.disabled = false;
  };
})();
