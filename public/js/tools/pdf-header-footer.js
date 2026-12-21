(() => {
  const $ = id => document.getElementById(id);
  const say = t => $('hf-status').textContent = t;

  // text is drawn on a canvas so Urdu and other scripts work too
  async function textImage(pdf, text, size, color) {
    const scale = 4, c = document.createElement('canvas');
    const ctx = c.getContext('2d');
    const font = size * scale + 'px sans-serif';
    ctx.font = font;
    c.width = Math.ceil(ctx.measureText(text).width) + scale * 2;
    c.height = Math.ceil(size * scale * 2);
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.direction = /[\u0590-\u08FF]/.test(text) ? 'rtl' : 'ltr';
    ctx.fillText(text, c.width / 2, c.height / 2);
    const img = await pdf.embedPng(c.toDataURL('image/png'));
    return { img, w: c.width / scale, h: c.height / scale };
  }

  // places the image as the reader sees it, even on rotated pages
  function draw(page, t, u, v) {
    const { x, y, width: w, height: h } = page.getCropBox();
    const r = ((page.getRotation().angle % 360) + 360) % 360;
    const [px, py] = r === 90 ? [x + w - v, y + u]
      : r === 180 ? [x + w - u, y + h - v]
      : r === 270 ? [x + v, y + h - u]
      : [x + u, y + v];
    page.drawImage(t.img, { x: px, y: py, width: t.w, height: t.h, rotate: PDFLib.degrees(r) });
  }

  $('hf-go').onclick = async () => {
    const file = $('hf-file').files[0];
    if (!file) return say('Select a PDF first.');
    const texts = [...$('hf-texts').querySelectorAll('input')].map(i => i.value.trim());
    if (!texts.some(Boolean)) return say('Type a header or footer.');
    $('hf-go').disabled = true;
    try {
      const pdf = await PDFLib.PDFDocument.load(await file.arrayBuffer());
      const pages = pdf.getPages();
      const size = Math.min(48, Math.max(6, +$('hf-size').value || 11));
      const margin = Math.max(0, +$('hf-margin').value || 0);
      const from = Math.max(1, parseInt($('hf-from').value, 10) || 1);
      const first = parseInt($('hf-first').value, 10) || 0;
      if (from > pages.length) throw new Error('Start page is after the last page.');
      const total = first + pages.length - from;
      const cache = new Map();

      for (let i = from - 1; i < pages.length; i++) {
        say('Page ' + (i + 1) + ' of ' + pages.length + '...');
        const page = pages[i];
        const box = page.getCropBox();
        const sideways = page.getRotation().angle % 180 !== 0;
        const W = sideways ? box.height : box.width;
        const H = sideways ? box.width : box.height;
        const values = { page: first + i - from + 1, total, date: new Date().toLocaleDateString('en-GB'), file: file.name.replace(/\.pdf$/i, '') };
        for (const [slot, raw] of texts.entries()) {
          if (!raw) continue;
          const text = raw.replace(/\{(page|total|date|file)\}/g, (_, k) => values[k]);
          if (!cache.has(text)) cache.set(text, await textImage(pdf, text, size, $('hf-color').value));
          const t = cache.get(text);
          const col = slot % 3;
          const u = col === 0 ? margin : col === 1 ? (W - t.w) / 2 : W - margin - t.w;
          draw(page, t, u, slot < 3 ? H - margin - t.h : margin);
        }
      }
      const url = URL.createObjectURL(new Blob([await pdf.save()], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = file.name.replace(/\.pdf$/i, '') + '-numbered.pdf';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      say('Done!');
    } catch (err) { say('Failed: ' + err.message); }
    $('hf-go').disabled = false;
  };
})();
