(() => {
  const $ = id => document.getElementById(id);
  const say = t => $('fp-status').textContent = t;

  async function flattenForms(bytes) {
    const pdf = await PDFLib.PDFDocument.load(bytes);
    const form = pdf.getForm();
    const count = form.getFields().length;
    if (!count) throw new Error('No form fields found. Try "Everything to image".');
    form.flatten();
    return { data: await pdf.save(), info: count + ' fields flattened.' };
  }

  async function flattenImage(bytes) {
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
        const scale = Math.min(+$('fp-dpi').value / 72, Math.sqrt(16e6 / (size.width * size.height)));
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvas, canvasContext: canvas.getContext('2d'), viewport }).promise;
        const blob = await new Promise(res => canvas.toBlob(res, 'image/jpeg', 0.9));
        canvas.width = canvas.height = 0;
        const img = await out.embedJpg(await blob.arrayBuffer());
        out.addPage([size.width, size.height]).drawImage(img, { x: 0, y: 0, width: size.width, height: size.height });
      }
      return { data: await out.save(), info: doc.numPages + ' pages flattened.' };
    } finally {
      await task.destroy();
    }
  }

  $('fp-go').onclick = async () => {
    const file = $('fp-file').files[0];
    if (!file) return say('Select a PDF first.');
    $('fp-go').disabled = true;
    say('Working...');
    try {
      const mode = document.querySelector('input[name="fp-mode"]:checked').value;
      const bytes = await file.arrayBuffer();
      const { data, info } = await (mode === 'forms' ? flattenForms(bytes) : flattenImage(bytes));
      const url = URL.createObjectURL(new Blob([data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = file.name.replace(/\.pdf$/i, '') + '-flattened.pdf';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      say('Done! ' + info + ' Size: ' + (data.length / 1048576).toFixed(2) + ' MB');
    } catch (err) { say('Could not flatten: ' + err.message); }
    $('fp-go').disabled = false;
  };
})();
