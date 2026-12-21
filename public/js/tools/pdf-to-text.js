(() => {
  const $ = id => document.getElementById(id);
  const say = t => $('pt-status').textContent = t;
  let base = 'text';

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

  $('pt-go').onclick = async () => {
    const file = $('pt-file').files[0];
    if (!file) return say('Select a PDF first.');
    $('pt-go').disabled = true;
    $('pt-out').value = '';
    let task;
    try {
      say('Opening...');
      const lib = await import('/js/vendor/pdf.min.mjs');
      lib.GlobalWorkerOptions.workerSrc = '/js/vendor/pdf.worker.min.mjs';
      task = lib.getDocument({ data: await file.arrayBuffer() });
      task.onPassword = submit => {
        const pass = prompt('This PDF needs a password:');
        if (pass === null) task.destroy(); else submit(pass);
      };
      const doc = await task.promise;
      base = file.name.replace(/\.pdf$/i, '');
      const pages = parseRange($('pt-range').value, doc.numPages);
      const parts = [];
      let chars = 0;

      for (const [i, n] of pages.entries()) {
        say('Reading ' + (i + 1) + ' of ' + pages.length + '...');
        const content = await (await doc.getPage(n)).getTextContent();
        const text = content.items.map(t => t.str + (t.hasEOL ? '\n' : '')).join('').trim();
        chars += text.length;
        parts.push(($('pt-marks').checked ? '--- Page ' + n + ' ---\n' : '') + text);
      }

      if (!chars) say('No text found. This looks like a scanned PDF, which needs OCR.');
      else {
        $('pt-out').value = parts.join('\n\n');
        const words = $('pt-out').value.trim().split(/\s+/).length;
        say(pages.length + ' pages, ' + words + ' words, ' + chars + ' characters');
      }
    } catch (err) { say('Could not read: ' + err.message); }
    if (task) await task.destroy();
    $('pt-go').disabled = false;
  };

  $('pt-copy').onclick = async () => {
    if (!$('pt-out').value) return say('Nothing to copy.');
    try {
      await navigator.clipboard.writeText($('pt-out').value);
      say('Copied!');
    } catch {
      $('pt-out').select();
      say('Text selected. Copy it manually.');
    }
  };

  $('pt-save').onclick = () => {
    if (!$('pt-out').value) return say('Nothing to download.');
    const url = URL.createObjectURL(new Blob([$('pt-out').value], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = base + '.txt';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };
})();
