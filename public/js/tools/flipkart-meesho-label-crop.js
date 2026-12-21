(() => {
  const $ = id => document.getElementById(id);
  const say = t => $('lc-status').textContent = t;
  const keys = ['left', 'top', 'right', 'bottom'];
  // starting estimates in percent; the user adjusts them and they are remembered
  const presets = { flipkart: [29, 3, 71, 46], meesho: [0, 0, 100, 43] };

  const values = () => keys.map(k => +$('lc-' + k).value);

  function paint() {
    const [l, t, r, b] = values();
    Object.assign($('lc-box').style, { left: l + '%', top: t + '%', width: Math.max(0, r - l) + '%', height: Math.max(0, b - t) + '%' });
  }

  function load() {
    const name = $('lc-preset').value;
    let v = presets[name];
    try { v = JSON.parse(localStorage.getItem('lc-' + name)) || v; } catch { /* storage unavailable */ }
    keys.forEach((k, i) => $('lc-' + k).value = v[i]);
    paint();
  }

  keys.forEach(k => $('lc-' + k).oninput = () => {
    paint();
    try { localStorage.setItem('lc-' + $('lc-preset').value, JSON.stringify(values())); } catch { /* ignore */ }
  });
  $('lc-preset').onchange = load;
  load();

  $('lc-file').onchange = async () => {
    const file = $('lc-file').files[0];
    $('lc-wrap').classList.add('hidden');
    if (!file) return;
    let task;
    try {
      const lib = await import('/js/vendor/pdf.min.mjs');
      lib.GlobalWorkerOptions.workerSrc = '/js/vendor/pdf.worker.min.mjs';
      task = lib.getDocument({ data: await file.arrayBuffer() });
      const page = await (await task.promise).getPage(1);
      const viewport = page.getViewport({ scale: 1.5 });
      const canvas = $('lc-preview');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvas, canvasContext: canvas.getContext('2d'), viewport }).promise;
      $('lc-wrap').classList.remove('hidden');
      say('Set the red box around the label.');
    } catch (err) { say('Preview failed: ' + err.message); }
    if (task) await task.destroy();
  };

  $('lc-go').onclick = async () => {
    const files = [...$('lc-file').files];
    if (!files.length) return say('Select label PDFs first.');
    const [l, t, r, b] = values().map(v => v / 100);
    if (r <= l || b <= t) return say('Crop area is empty. Adjust the sliders.');
    $('lc-go').disabled = true;
    try {
      const out = await PDFLib.PDFDocument.create();
      for (const file of files) {
        say('Cropping ' + file.name + '...');
        const src = await PDFLib.PDFDocument.load(await file.arrayBuffer());
        for (const page of src.getPages()) {
          if (page.getRotation().angle % 360) throw new Error(file.name + ' has rotated pages, not supported.');
          const c = page.getCropBox();
          const label = await out.embedPage(page, {
            left: c.x + c.width * l, right: c.x + c.width * r,
            bottom: c.y + c.height * (1 - b), top: c.y + c.height * (1 - t)
          });
          const [W, H] = $('lc-4x6').checked ? [288, 432] : [label.width, label.height];
          const k = Math.min(W / label.width, H / label.height);
          const w = label.width * k, h = label.height * k;
          out.addPage([W, H]).drawPage(label, { x: (W - w) / 2, y: (H - h) / 2, width: w, height: h });
        }
      }
      const url = URL.createObjectURL(new Blob([await out.save()], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'labels-cropped.pdf';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      say('Done! ' + out.getPageCount() + ' labels.');
    } catch (err) { say('Failed: ' + err.message); }
    $('lc-go').disabled = false;
  };
})();
