(() => {
  const $ = id => document.getElementById(id);
  const say = t => $('cp-status').textContent = t;
  const mb = n => (n / 1048576).toFixed(2) + ' MB';

  async function rasterize(bytes, dpi, quality, gray) {
    const lib = await import('/js/vendor/pdf.min.mjs');
    lib.GlobalWorkerOptions.workerSrc = '/js/vendor/pdf.worker.min.mjs';
    const task = lib.getDocument({ data: bytes });
    try {
      const doc = await task.promise;
      const out = await PDFLib.PDFDocument.create();
      for (let n = 1; n <= doc.numPages; n++) {
        say('Page ' + n + ' of ' + doc.numPages + '...');
        const page = await doc.getPage(n);
        const size = page.getViewport({ scale: 1 });
        const scale = Math.min(dpi / 72, Math.sqrt(16e6 / (size.width * size.height)));
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');
        await page.render({ canvas, canvasContext: ctx, viewport }).promise;
        if (gray) {
          const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const p = data.data;
          for (let i = 0; i < p.length; i += 4) p[i] = p[i + 1] = p[i + 2] = p[i] * 0.299 + p[i + 1] * 0.587 + p[i + 2] * 0.114;
          ctx.putImageData(data, 0, 0);
        }
        const blob = await new Promise(res => canvas.toBlob(res, 'image/jpeg', quality));
        canvas.width = canvas.height = 0;
        const img = await out.embedJpg(await blob.arrayBuffer());
        out.addPage([size.width, size.height]).drawImage(img, { x: 0, y: 0, width: size.width, height: size.height });
      }
      return out.save();
    } finally {
      await task.destroy();
    }
  }

  $('cp-go').onclick = async () => {
    const file = $('cp-file').files[0];
    if (!file) return say('Select a PDF first.');
    $('cp-go').disabled = true;
    say('Compressing...');
    try {
      const level = $('cp-level').value;
      const bytes = await file.arrayBuffer();
      let data;
      if (level === 'safe') {
        data = await (await PDFLib.PDFDocument.load(bytes)).save({ useObjectStreams: true });
      } else {
        const [dpi, quality] = level.split(',').map(Number);
        data = await rasterize(bytes, dpi, quality, $('cp-gray').checked);
      }
      if (data.length >= file.size) {
        say('This file is already small (' + mb(file.size) + '). Try a stronger level.');
      } else {
        const url = URL.createObjectURL(new Blob([data], { type: 'application/pdf' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name.replace(/\.pdf$/i, '') + '-compressed.pdf';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
        say(mb(file.size) + ' → ' + mb(data.length) + ' (' + Math.round((1 - data.length / file.size) * 100) + '% smaller)');
      }
    } catch (err) { say('Could not compress: ' + err.message); }
    $('cp-go').disabled = false;
  };
})();
